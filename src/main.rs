#![windows_subsystem = "windows"]
mod audio_capture;
mod fonts;
mod installer;
mod journal;
mod menu;
mod migration;
mod models;
mod obs;
mod overlay;
mod pronunciation;
mod review;
mod recording;
mod session;
mod settings;
mod tray;
mod updates;
mod worker;
mod scenes;

use overlay::{bounds, Overlay};
use raw_window_handle::{
    HandleError, HasWindowHandle, RawWindowHandle, Win32WindowHandle, WindowHandle,
};
use serde_json::{json, Value};
use std::{
    num::NonZeroIsize,
    path::PathBuf,
    ptr::null_mut,
    sync::mpsc::{self, Sender},
};
use windows_sys::{
    core::w,
    Win32::{
        Foundation::*,
        Graphics::{Dwm::*, Gdi::*},
        System::LibraryLoader::*,
        UI::{HiDpi::*, Input::KeyboardAndMouse::ReleaseCapture, WindowsAndMessaging::*},
    },
};
use wry::{MemoryUsageLevel, WebView, WebViewBuilder, WebViewBuilderExtWindows, WebViewExtWindows};

const WAKE: u32 = WM_APP + 27;
const PIN: usize = 1;
const MOVED: usize = 2;
const VIEW: usize = 3;
const QUIT: usize = 4;
const ASK_CLOSE: usize = 26;
const SAVE: usize = 61;
const NEXT_PAGE: usize = 62;
const MEMORY: usize = 20;
const RESTORE: usize = 21;
const SCROLL: usize = 22;
const OVERLAY_MENU: usize = 23;
const PIN_HOVER: usize = 24;
const LIVE: usize = 25;

fn examples() -> &'static [[String; 4]] {
    static SAMPLES: std::sync::OnceLock<Vec<[String; 4]>> = std::sync::OnceLock::new();
    SAMPLES.get_or_init(|| serde_json::from_str(include_str!("../ui/examples.json")).unwrap())
}
const STARTUP: usize = 63;
const FIRST_CAPTION: usize = 83;
const RECORD_STOP: usize = 84;
const EXPIRY: usize = 64;
const GUARD: usize = 65;
const OVERLAY_IDLE: usize = 68;

// Repeated drafts and latency-only updates are not new subtitle output.
fn new_overlay_output(cfg: &Value, msg: &Value, prior: Option<&Value>) -> bool {
    if msg["discard"] == true {
        return false;
    }
    let only_b = cfg["translationOnly"] == true && cfg["service"] != "off";
    let changed = |key: &str| {
        msg[key].as_str().is_some_and(|text| !text.trim().is_empty())
            && prior.is_none_or(|row| row[key] != msg[key])
    };
    let single = msg["singleLyric"] == true || msg["a"].as_str().is_some_and(|a| a.starts_with('🎵'));
    ((!only_b || single) && changed("a"))
        || ((only_b || cfg["sourceOnly"] != true) && changed("b"))
}

// Both deadlines refer to the same output, even after a delayed WM_TIMER.
fn idle_schedule(cfg: &Value, elapsed: u64) -> (bool, bool, Option<u32>) {
    let dim = cfg["idleDimSec"].as_u64().unwrap_or(30).min(60) * 1000;
    let hide = cfg["idleHideSec"].as_u64().unwrap_or(60).min(120) * 1000;
    if hide > 0 && elapsed >= hide {
        return (false, true, None);
    }
    let next = [dim, hide].into_iter().filter(|&t| t > elapsed).min();
    (dim > 0 && elapsed >= dim, false, next.map(|t| (t - elapsed) as u32))
}

const EXPORT_ID: u64 = u64::MAX - 2;
const SKILL_DROP_ID: u64 = u64::MAX - 6;
const WEBVIEW_URL: &str = "https://developer.microsoft.com/en-us/microsoft-edge/webview2/";
fn official_page(page: &str) -> Option<&'static str> {
    match page{
        "amdDriver"=>Some("https://www.amd.com/en/support/download/drivers.html"),
        "driver"=>Some("https://www.nvidia.com/en-us/drivers/"),
        "cublas"=>Some("https://developer.download.nvidia.com/compute/cuda/redist/libcublas/windows-x86_64/libcublas-windows-x86_64-12.8.4.1-archive.zip"),
        "cuda"=>Some("https://developer.nvidia.com/cuda-12-8-1-download-archive"),
        "vc"=>Some("https://learn.microsoft.com/en-us/cpp/windows/latest-supported-vc-redist?view=msvc-170"),
        "cookiesChrome"=>Some("https://chromewebstore.google.com/detail/get-cookiestxt-locally/cclelndahbckbenkjhflpdbgdldlbecc"),
        "cookiesFirefox"=>Some("https://addons.mozilla.org/firefox/addon/get-cookies-txt-locally/"),
        "cookiesGithub"=>Some("https://github.com/kairi003/Get-cookies.txt-LOCALLY"),
        "repository"=>Some("https://github.com/xianyu1124/YiFuIF"),
        "credits"=>Some("https://github.com/xianyu1124/YiFuIF/blob/main/NOTICE.md"),
        "ollama"=>Some("https://ollama.com/"),
        _=>None,
    }
}
// Group 101 is the sole icon resource in build.rs. Load it from our module.
const APP_ICON: *const u16 = 101usize as *const u16;
static PANEL_READY: std::sync::atomic::AtomicBool = std::sync::atomic::AtomicBool::new(false);
static BOOT_THEME: std::sync::atomic::AtomicU8 = std::sync::atomic::AtomicU8::new(0);

fn theme_index(theme: Option<&str>) -> u8 {
    match theme {
        Some("forest") => 1,
        Some("amber") => 2,
        Some("dark") => 3,
        _ => 0,
    }
}
fn theme_name(idx: u8) -> &'static str {
    match idx {
        1 => "forest",
        2 => "amber",
        3 => "dark",
        _ => "sky",
    }
}
type Rgb = (u8, u8, u8);

// Background, accent, ink and track for the initial native frame.
fn theme_surface(idx: u8) -> (Rgb, Rgb, Rgb, Rgb) {
    match idx {
        1 => ((242, 243, 239), (17, 115, 90), (24, 32, 28), (220, 224, 217)),
        2 => ((245, 242, 237), (201, 82, 16), (34, 27, 21), (227, 219, 208)),
        3 => ((18, 21, 27), (57, 122, 252), (241, 244, 251), (66, 75, 93)),
        _ => ((246, 248, 251), (36, 102, 237), (23, 33, 51), (224, 229, 237)),
    }
}
fn rgb_colorref((r, g, b): Rgb) -> u32 {
    (r as u32) | ((g as u32) << 8) | ((b as u32) << 16)
}
unsafe fn paint_boot_surface(h: HWND, dc: HDC) {
    let mut rc = RECT::default();
    GetClientRect(h, &mut rc);
    let (bg, accent, ink, track) =
        theme_surface(BOOT_THEME.load(std::sync::atomic::Ordering::Relaxed));
    let bg_brush = CreateSolidBrush(rgb_colorref(bg));
    FillRect(dc, &rc, bg_brush);
    DeleteObject(bg_brush as _);
    if PANEL_READY.load(std::sync::atomic::Ordering::Acquire) {
        return;
    }
    let dpi = GetDpiForWindow(h).max(96) as i32;
    let px = |n: i32| (n * dpi + 48) / 96;
    let cx = (rc.left + rc.right) / 2;
    let cy = (rc.top + rc.bottom) / 2;
    let icon_sz = px(56);
    let icon = LoadImageW(
        GetModuleHandleW(null_mut()),
        APP_ICON,
        IMAGE_ICON,
        icon_sz,
        icon_sz,
        LR_DEFAULTCOLOR,
    );
    if !icon.is_null() {
        DrawIconEx(
            dc,
            cx - icon_sz / 2,
            cy - px(62),
            icon as _,
            icon_sz,
            icon_sz,
            0,
            null_mut(),
            DI_NORMAL,
        );
        DestroyIcon(icon as _);
    }
    let face = wide("Microsoft YaHei UI");
    let mut lf = LOGFONTW {
        lfHeight: -px(20),
        lfWeight: 700,
        lfCharSet: DEFAULT_CHARSET as _,
        lfOutPrecision: OUT_DEFAULT_PRECIS as _,
        lfClipPrecision: CLIP_DEFAULT_PRECIS as _,
        lfQuality: CLEARTYPE_NATURAL_QUALITY as _,
        lfPitchAndFamily: (DEFAULT_PITCH | FF_DONTCARE) as _,
        ..Default::default()
    };
    let n = face.len().min(lf.lfFaceName.len());
    lf.lfFaceName[..n].copy_from_slice(&face[..n]);
    let font = CreateFontIndirectW(&lf);
    let prev = SelectObject(dc, font as _);
    SetBkMode(dc, TRANSPARENT as _);
    SetTextColor(dc, rgb_colorref(ink));
    let mut title_rc = RECT {
        left: rc.left,
        top: cy + px(4),
        right: rc.right,
        bottom: cy + px(34),
    };
    DrawTextW(
        dc,
        w!("译浮if"),
        -1,
        &mut title_rc,
        DT_SINGLELINE | DT_CENTER | DT_VCENTER,
    );
    SelectObject(dc, prev);
    DeleteObject(font as _);

    // Crisp minimal loading bar matching #bootSplash before WebView2 paints
    let bar_w = px(196);
    let bar_h = px(4).max(3);
    let bar_l = cx - bar_w / 2;
    let bar_t = cy + px(42);
    let track_brush = CreateSolidBrush(rgb_colorref(track));
    let accent_brush = CreateSolidBrush(rgb_colorref(accent));
    let prev_pen = SelectObject(dc, GetStockObject(NULL_PEN));
    let prev_brush = SelectObject(dc, track_brush as _);
    RoundRect(dc, bar_l, bar_t, bar_l + bar_w, bar_t + bar_h, bar_h, bar_h);
    SelectObject(dc, accent_brush as _);
    RoundRect(
        dc,
        bar_l,
        bar_t,
        bar_l + (bar_w * 22 / 100),
        bar_t + bar_h,
        bar_h,
        bar_h,
    );
    SelectObject(dc, prev_brush);
    SelectObject(dc, prev_pen);
    DeleteObject(track_brush as _);
    DeleteObject(accent_brush as _);
}

unsafe fn apply_window_theme(h: HWND, theme: Option<&str>) {
    BOOT_THEME.store(theme_index(theme), std::sync::atomic::Ordering::Relaxed);
    if h.is_null() {
        return;
    }
    let dark: i32 = if theme == Some("dark") { 1 } else { 0 };
    let _ = DwmSetWindowAttribute(
        h,
        DWMWA_USE_IMMERSIVE_DARK_MODE as _,
        (&dark as *const i32).cast(),
        4,
    );
    let caption_bgr: u32 = match theme {
        Some("dark") => 0x0026_1e1a,   // #1a1e26
        Some("forest") => 0x00f7_fafa, // #fafaf7
        Some("amber") => 0x00f7_fafc,  // #fcfaf7
        _ => 0x00ff_ffff,              // #ffffff
    };
    let _ = DwmSetWindowAttribute(
        h,
        DWMWA_CAPTION_COLOR as _,
        (&caption_bgr as *const u32).cast(),
        4,
    );
}
unsafe fn panel_opacity(h: HWND, fade: i64) {
    let style = GetWindowLongW(h, GWL_EXSTYLE) as u32;
    let alpha = ((100 - fade.clamp(0, 40)) * 255 / 100) as u8;
    if alpha < 255 {
        if style & WS_EX_LAYERED == 0 {
            SetWindowLongW(h, GWL_EXSTYLE, (style | WS_EX_LAYERED) as _);
        }
        SetLayeredWindowAttributes(h, 0, alpha, LWA_ALPHA);
    } else if style & WS_EX_LAYERED != 0 {
        SetLayeredWindowAttributes(h, 0, 255, LWA_ALPHA);
        SetWindowLongW(h, GWL_EXSTYLE, (style & !WS_EX_LAYERED) as _);
        RedrawWindow(
            h,
            null_mut(),
            null_mut(),
            RDW_INVALIDATE | RDW_ALLCHILDREN | RDW_FRAME | RDW_ERASE,
        );
    }
}
unsafe fn restore(h: HWND) {
    if IsIconic(h) != 0 {
        ShowWindow(h, SW_RESTORE);
    } else if IsWindowVisible(h) == 0 {
        ShowWindow(h, SW_SHOW);
    }
    SetForegroundWindow(h);
    PostMessageW(h, WAKE, VIEW, 0);
}

fn wide(s: &str) -> Vec<u16> {
    s.encode_utf16().chain([0]).collect()
}
fn data_dir() -> PathBuf {
    static ROOT: std::sync::OnceLock<PathBuf> = std::sync::OnceLock::new();
    ROOT.get_or_init(|| {
        let mut path = std::env::current_exe()
            .unwrap()
            .parent()
            .unwrap()
            .join("Data");
        if cfg!(test) {
            path = PathBuf::from(env!("CARGO_MANIFEST_DIR")).join(".checks/profile-v3");
        }
        if std::fs::create_dir_all(&path).is_err()
            || std::fs::File::create_new(path.join(format!(".write-{}", std::process::id())))
                .is_err()
        {
            path = PathBuf::from(std::env::var_os("LOCALAPPDATA").unwrap_or_default())
                .join("LumaCaption");
            let _ = std::fs::create_dir_all(&path);
        } else {
            let _ = std::fs::remove_file(path.join(format!(".write-{}", std::process::id())));
        }
        path
    })
    .clone()
}
struct Host(HWND);
impl HasWindowHandle for Host {
    fn window_handle(&self) -> Result<WindowHandle<'_>, HandleError> {
        let raw =
            Win32WindowHandle::new(NonZeroIsize::new(self.0 as _).ok_or(HandleError::Unavailable)?);
        Ok(unsafe { WindowHandle::borrow_raw(RawWindowHandle::Win32(raw)) })
    }
}
#[derive(Clone)]
struct Bus {
    hwnd: usize,
    tx: Sender<(u64, Value)>,
}
impl Bus {
    fn send(&self, id: u64, data: Value) -> bool {
        self.tx.send((id, data)).is_ok()
            && unsafe { PostMessageW(self.hwnd as HWND, WAKE, 0, 0) != 0 }
    }
}

// An about:blank WebView cannot enumerate a dropped folder through the DOM.
// Accept only a real OS drop, never a path supplied by the web content.
fn read_dropped_skill(paths: &[PathBuf]) -> Option<Value> {
    use std::io::Read;
    use std::os::windows::fs::{MetadataExt, OpenOptionsExt};
    use windows_sys::Win32::Storage::FileSystem::{
        FILE_ATTRIBUTE_REPARSE_POINT, FILE_FLAG_OPEN_REPARSE_POINT,
    };

    let [path] = paths else { return None };
    let file = if models::local_search_folder(path) {
        path.join("SKILL.md")
    } else {
        if !models::local_search_folder(path.parent()?) {
            return None;
        }
        path.clone()
    };
    let name = file.file_name()?.to_str()?;
    if name.contains(':') || !matches!(file.extension()?.to_str()?.to_ascii_lowercase().as_str(), "md" | "txt") {
        return None;
    }
    let handle = std::fs::File::options()
        .read(true)
        .custom_flags(FILE_FLAG_OPEN_REPARSE_POINT)
        .open(&file).ok()?;
    let info = handle.metadata().ok()?;
    if !info.is_file() || info.file_attributes() & FILE_ATTRIBUTE_REPARSE_POINT != 0 {
        return None;
    }
    let mut body = String::new();
    if info.len() > 49152 || handle.take(49153).read_to_string(&mut body).is_err() || body.len() > 49152 {
        return Some(json!({"name": name, "body": ""}));
    }
    Some(json!({"name": name, "body": body}))
}

fn panel(h: HWND, bus: Bus, theme: Option<&str>) -> wry::Result<WebView> {
    use base64::{engine::general_purpose::STANDARD, Engine};
    let terms = std::cell::RefCell::new(settings::TermBuffer::default());
    let mut context = wry::WebContext::new(Some(data_dir().join("WebView")));
    let idx = theme_index(theme);
    let ((r, g, b), _, _, _) = theme_surface(idx);
    let html_tag = format!("<html lang=\"zh-CN\" data-theme=\"{}\">", theme_name(idx));
    let pending = std::rc::Rc::new(std::cell::RefCell::new(None));
    let drops = pending.clone();
    let drop_bus = bus.clone();
    let serial = std::cell::Cell::new(0u64);
    WebViewBuilder::new_with_web_context(&mut context)
        .with_drag_drop_handler(move |event| {
            let event = match event {
                wry::DragDropEvent::Enter { .. } => json!({"kind":"skillDrag","active":true}),
                wry::DragDropEvent::Leave => json!({"kind":"skillDrag","active":false}),
                wry::DragDropEvent::Drop { paths, .. } => {
                    let id = serial.get().wrapping_add(1);
                    serial.set(id);
                    *drops.borrow_mut() = Some((id, paths));
                    json!({"kind":"skillDrop","id":id})
                }
                _ => return false,
            };
            drop_bus.send(SKILL_DROP_ID, event);
            true
        })
        .with_default_context_menus(false)
        // Keep the large offline wallpaper out of WebView2's size-limited
        // NavigateToString payload. Install it before the first panel refresh.
        .with_initialization_script(format!(
            "document.addEventListener('DOMContentLoaded',()=>document.documentElement.style.setProperty('--coast','url(data:image/webp;base64,{})'),{{once:true}})",
            STANDARD.encode(include_bytes!("../ui/coast.webp"))
        ))
        .with_html(
            include_str!("../ui/index.html")
                .replacen("<html lang=\"zh-CN\">", &html_tag, 1)
                .replace("/*STYLE*/", include_str!("../ui/style.css"))
                .replace("/*SURFACE*/", include_str!("../ui/studio.css"))
                .replace("url(data:image/webp;base64,__COAST__)", "none")
                .replace("/*STUDIO*/", include_str!("../ui/studio.js"))
                .replace("<!--ICON-->", include_str!("../ui/icon.svg"))
                .replace("/*LANGUAGE*/", include_str!("../ui/locale.js"))
                .replace("/*EXAMPLES*/", include_str!("../ui/examples.json"))
                .replace("/*BUILTIN_SKILLS*/", include_str!("../ui/skills.json"))
                .replace("/*READINGS*/", include_str!("../ui/readings.json"))
                .replace("/*APP*/", include_str!("../ui/app.js")),
        )
        .with_background_color((r, g, b, 255))
        .with_incognito(true)
        .with_navigation_handler({
            // WebView2's NavigateToString can report a data URL for the initial navigation.
            let first = std::cell::Cell::new(true);
            move |url| {
                first.replace(false) && (url == "about:blank" || url.starts_with("data:text/html"))
            }
        })
        .with_new_window_req_handler(|_, _| wry::NewWindowResponse::Deny)
        .with_download_started_handler(|_, _| false)
        .with_ipc_handler(move |request| {
            if request.uri() != "about:blank" {
                return;
            }
            if let Some(data) = terms.borrow_mut().decode(request.body()) {
                if data["kind"] == "resolveSkillDrop" {
                    // Acknowledge each drop once. Do not read files dropped on unrelated pages.
                    let mut slot = pending.borrow_mut();
                    if slot.as_ref().map(|(id, _)| *id) != data["id"].as_u64() {
                        return;
                    }
                    if let Some((id, paths)) = slot.take().filter(|_| data["accept"] == true) {
                        let reply = bus.clone();
                        std::thread::spawn(move || {
                            let file = read_dropped_skill(&paths);
                            reply.send(SKILL_DROP_ID, json!({"kind":"skillFile","id":id,"file":file}));
                        });
                    }
                    return;
                }
                if matches!(
                    data["kind"].as_str(),
                    Some(
                        "ready"
                            | "updates"
                            | "toggle"
                            | "config"
                            | "file"
                            | "start"
                            | "stop"
                            | "switch"
                            | "center"
                            | "minimize"
                            | "quit"
                            | "tab"
                            | "paths"
                            | "showDir"
                            | "chooseDir"
                            | "backup"
                            | "history"
                            | "scroll"
                            | "previewExample"
                            | "previewLayout"
                            | "scene"
                            | "previewMotion"
                            | "fonts"
                            | "pickFont"
                            | "importSession"
                            | "clearSession"
                            | "youtube"
                            | "browserPlay"
                            | "logs"
                            | "inspect"
                            | "setupHelp"
                            | "export"
                            | "removeModel"
                            | "removalAnswer"
                            | "modelTask"
                            | "modelCancel"
                            | "modelScan"
                            | "profile"
                            | "audioApps"
                            | "openLyrics"
                            | "obsPreview"
                            | "obsLan"
                            | "reviewEdit" | "reviewClip" | "clearReplay" | "endRecording"
                            | "editRecord"
                            | "saveSummary"
                    )
                ) {
                    bus.send(0, data);
                }
            }
        })
        .build(&Host(h))
}

unsafe fn window_icons(h: HWND, dpi: u32) {
    for (kind, cx, cy) in [
        (ICON_BIG, SM_CXICON, SM_CYICON),
        (ICON_SMALL, SM_CXSMICON, SM_CYSMICON),
    ] {
        let icon = if dpi == 0 {
            null_mut()
        } else {
            LoadImageW(
                GetModuleHandleW(null_mut()),
                APP_ICON,
                IMAGE_ICON,
                GetSystemMetricsForDpi(cx, dpi),
                GetSystemMetricsForDpi(cy, dpi),
                LR_DEFAULTCOLOR,
            )
        };
        if dpi == 0 || !icon.is_null() {
            let old = SendMessageW(h, WM_SETICON, kind as usize, icon as isize) as HICON;
            if !old.is_null() && old != icon {
                DestroyIcon(old);
            }
        }
    }
}

unsafe extern "system" fn proc(h: HWND, msg: u32, w: WPARAM, l: LPARAM) -> LRESULT {
    if tray::dispatch(h, msg, l) {
        return 0;
    }
    match msg {
        WM_ERASEBKGND => {
            paint_boot_surface(h, w as HDC);
            1
        }
        WM_PAINT => {
            let mut ps = PAINTSTRUCT::default();
            let dc = BeginPaint(h, &mut ps);
            if !dc.is_null() {
                paint_boot_surface(h, dc);
            }
            EndPaint(h, &ps);
            0
        }
        WM_NCDESTROY => {
            window_icons(h, 0);
            DefWindowProcW(h, msg, w, l)
        }
        WM_ACTIVATE => {
            PostMessageW(h, WAKE, if w as u16 == 0 { MEMORY } else { RESTORE }, 0);
            DefWindowProcW(h, msg, w, l)
        }
        WM_CLOSE => {
            PostMessageW(h, WAKE, ASK_CLOSE, 0);
            0
        }
        WM_SIZE => {
            PostMessageW(h, WAKE, VIEW, 0);
            0
        }
        WM_EXITSIZEMOVE => {
            PostMessageW(h, WAKE, VIEW, 0);
            0
        }
        WM_DPICHANGED => {
            window_icons(h, (w as u16 as u32).max(96));
            let r = &*(l as *const RECT);
            SetWindowPos(
                h,
                null_mut(),
                r.left,
                r.top,
                r.right - r.left,
                r.bottom - r.top,
                SWP_NOACTIVATE | SWP_NOZORDER,
            );
            0
        }
        WM_GETMINMAXINFO => {
            let mm = &mut *(l as *mut MINMAXINFO);
            let dpi = GetDpiForWindow(h).max(96) as i32;
            let mut rect = RECT::default();
            if GetWindowRect(h, &mut rect) == 0 || rect.right <= rect.left {
                rect = RECT::default();
            }
            let mon = overlay::work(&rect);
            let max_w = (mon.right - mon.left).max(480);
            let max_h = (mon.bottom - mon.top).max(480);
            mm.ptMinTrackSize = POINT {
                // Leave room for both columns and the non-client frame. The
                // monitor work area still takes precedence on small screens.
                x: (944 * dpi / 96).min(max_w),
                y: (690 * dpi / 96).min(max_h),
            };
            0
        }
        _ => DefWindowProcW(h, msg, w, l),
    }
}

unsafe fn window(overlay: bool) -> HWND {
    let class = if overlay {
        w!("LumaCaption.Overlay")
    } else {
        w!("LumaCaption.Control")
    };
    let instance = GetModuleHandleW(null_mut());
    let wc = WNDCLASSW {
        lpfnWndProc: Some(if overlay { overlay::proc } else { proc }),
        hInstance: instance,
        lpszClassName: class,
        hCursor: LoadCursorW(null_mut(), IDC_ARROW),
        hIcon: LoadIconW(instance, APP_ICON),
        hbrBackground: null_mut(),
        ..Default::default()
    };
    RegisterClassW(&wc);
    let monitor = overlay::work(&RECT::default());
    let dpi = GetDpiForSystem() as i32;
    let width = (1240 * dpi / 96).min(monitor.right - monitor.left);
    let height = (848 * dpi / 96).min(monitor.bottom - monitor.top - 16);
    let (ex, style) = if overlay {
        (
            WS_EX_LAYERED | WS_EX_TOOLWINDOW | WS_EX_NOACTIVATE,
            WS_POPUP,
        )
    } else {
        (WS_EX_APPWINDOW, WS_OVERLAPPEDWINDOW | WS_CLIPCHILDREN)
    };
    let title = w!("译浮if");
    let h = CreateWindowExW(
        ex,
        class,
        title,
        style,
        (monitor.right + monitor.left - width) / 2,
        (monitor.bottom + monitor.top - height) / 2,
        width,
        height,
        null_mut(),
        null_mut(),
        instance,
        null_mut(),
    );
    if !overlay && !h.is_null() {
        window_icons(h, GetDpiForWindow(h).max(96));
        apply_window_theme(
            h,
            Some(theme_name(BOOT_THEME.load(std::sync::atomic::Ordering::Relaxed))),
        );
    }
    h
}

struct App {
    h: HWND,
    ui: Option<WebView>,
    minimized: bool,
    bus: Bus,
    job: Option<worker::Job>,
    first_caption: Option<std::time::Instant>,
    first_stage: u8,
    id: u64,
    cfg: Value,
    overlay: Overlay,
    fonts: fonts::Library,
    preview_example: Option<usize>,
    removal_id: u64,
    pending_removal: Option<(Value, String)>,
    status: Value,
    latest: Option<Value>,
    pending_lines: Vec<Value>,
    dirty: bool,
    active: Value,
    song_activity: bool,
    idle_since: Option<std::time::Instant>,
    tray: tray::Tray,
    tab: String,
    book: journal::Journal,
    review: review::Review,
    migration: Option<migration::Change>,
    backing_up: bool,
    exporting: bool,
    updates: updates::State,
    models: models::State,
    obs: Option<obs::ObsServer>,
}
impl App {
    fn sync_obs(&mut self) {
        let enabled = self.cfg["obsEnabled"] == true;
        let port = self.cfg["obsPort"].as_u64().unwrap_or(18765).clamp(1024, 65535) as u16;
        if !enabled {
            if self.obs.take().is_some() {
                self.log("INFO", "已关闭 OBS 透明字幕源服务");
            }
            self.post(json!({"kind":"obsState","running":false,"port":port,"url":format!("http://127.0.0.1:{port}/overlay")}));
            return;
        }
        if let Some(server) = &self.obs {
            if server.port() == port {
                server.update_style(&self.cfg);
                self.post(json!({"kind":"obsState","running":true,"port":port,"url":server.url(),"lan":server.lan_status()}));
                return;
            }
        }
        self.obs = None;
        match obs::ObsServer::start(port, &self.cfg) {
            Ok(server) => {
                let url = server.url();
                self.log("INFO", &format!("OBS 透明字幕源已启动 · {url}"));
                self.obs = Some(server);
                self.post(json!({"kind":"obsState","running":true,"port":port,"url":url}));
            }
            Err(err) => {
                self.log("ERROR", &format!("OBS 字幕源启动失败 · {err}"));
                self.post(json!({"kind":"obsState","running":false,"port":port,"url":format!("http://127.0.0.1:{port}/overlay"),"error":err}));
            }
        }
    }
    fn post(&self, msg: Value) {
        if let Some(ui) = &self.ui {
            if !matches!(ui.url().as_deref(), Ok("about:blank")) {
                return;
            }
            let _ = ui.evaluate_script(&format!("window.receive?.({msg})"));
        }
    }
    fn log(&self, level: &str, text: &str) {
        let line = journal::log(level, text);
        self.post(json!({"kind":"log","line":line}))
    }
    fn note(&self, text: &str, error: bool) {
        self.log(if error { "ERROR" } else { "INFO" }, text);
        self.post(json!({"kind":"notice","text":text,"error":error}))
    }
    fn catalog(&self) {
        let items = journal::catalog(&self.cfg);
        let titles = journal::titles(&self.cfg, &items);
        self.post(
            json!({"kind":"catalog","items":items,"titles":titles,"current":self.book.name,
                "audio":recording::info(&self.cfg, &self.book.name)}),
        );
    }
    unsafe fn disarm_overlay_idle(&mut self) {
        KillTimer(self.h, OVERLAY_IDLE);
        self.idle_since = None;
        self.overlay.idle_dimmed = false;
        self.overlay.idle_hidden = false;
    }
    fn overlay_can_idle(&self) -> bool {
        self.overlay.visible && !self.overlay.idle_hidden
            && self.book.offset == 0 && !self.song_activity
    }
    unsafe fn tick_overlay_idle(&mut self) {
        KillTimer(self.h, OVERLAY_IDLE);
        let Some(since) = self.idle_since else { return };
        if !self.overlay_can_idle() { return; }
        let (dim, hidden, next) = idle_schedule(&self.cfg, since.elapsed().as_millis() as u64);
        if (dim || hidden) && (overlay::is_hovered() || self.tray.menu_open()) {
            SetTimer(self.h, OVERLAY_IDLE, 1000, None);
            return;
        }
        if hidden || self.overlay.idle_dimmed != dim {
            self.overlay.idle_dimmed = dim;
            self.overlay.idle_hidden = hidden;
            self.paint();
            if hidden {
                self.idle_since = None;
                self.post(json!({"kind":"visible","show":false}));
            }
        }
        if let Some(ms) = next {
            SetTimer(self.h, OVERLAY_IDLE, ms, None);
        }
    }
    unsafe fn wake_overlay(&mut self) {
        let was_hidden = self.overlay.idle_hidden;
        self.disarm_overlay_idle();
        if self.overlay_can_idle() {
            if let Some(ms) = idle_schedule(&self.cfg, 0).2 {
                self.idle_since = Some(std::time::Instant::now());
                SetTimer(self.h, OVERLAY_IDLE, ms, None);
            }
        }
        if was_hidden && self.overlay.visible {
            self.post(json!({"kind":"visible","show":true}));
        }
    }
    unsafe fn scroll(&mut self, step: i32) {
        let before = self.book.offset;
        self.book.scroll(step);
        if self.book.offset == before {
            return;
        }
        if self.book.offset > 0 {
            self.disarm_overlay_idle();
        } else {
            self.wake_overlay();
        }
        if before == 0 && self.overlay.visible {
            let r = bounds(self.overlay.hwnd);
            self.overlay.review_width = Some(r.right - r.left);
        }
        if self.overlay.visible {
            self.draw()
        } else {
            self.show(true)
        }
        self.post(json!({"kind":"offset","value":self.book.offset}));
    }
    fn status(&mut self, text: &str, error: bool) {
        self.log(if error { "ERROR" } else { "INFO" }, text);
        self.status =
            json!({"kind":"state","running":self.job.is_some(),"text":text,"error":error});
        self.post(self.status.clone());
    }
    fn advance_start(&mut self, stage: u8, text: &str) {
        if self.first_caption.is_some() && stage > self.first_stage {
            self.first_stage = stage;
            self.status(text, false);
        }
    }
    fn report_wait(&self) {
        let Some(start) = self.first_caption else { return };
        let seconds = start.elapsed().as_secs();
        // Give useful feedback even when Python is blocked in a native
        // driver call. Keep silent sessions from filling the log.
        if seconds < 32 || seconds % 60 < 4 {
            let step = match self.first_stage {
                1 | 2 if self.active["source"] == "mic" => "等待语音，请检查麦克风和输入音量",
                1 | 2 if self.active["source"] == "system" => "等待语音，请检查播放设备和应用音量",
                1 | 2 => "等待可识别的语音",
                3 => "等待首句识别完成",
                4 => "等待首句翻译完成",
                _ => self.status["text"].as_str().unwrap_or("正在加载引擎…"),
            };
            self.log("INFO", &format!("已等待 {seconds} 秒 · {step}"));
            self.post(json!({"kind":"startupWait","seconds":seconds,"text":step}));
        }
    }
    unsafe fn save_later(&mut self) {
        self.dirty = true;
        SetTimer(self.h, SAVE, 350, None);
    }
    unsafe fn flush(&mut self) {
        KillTimer(self.h, SAVE);
        if self.dirty {
            self.cfg["position"] = json!(self.overlay.pos);
            self.cfg["anchorSize"] = json!(self.overlay.anchor_size);
            if worker::save(&self.cfg).is_err() {
                self.note("设置无法写入，请检查当前账户的目录权限", true);
            } else {
                self.dirty = false;
            }
        }
    }
    unsafe fn draw(&mut self) {
        KillTimer(self.h, NEXT_PAGE);
        self.overlay.history.clear();
        self.overlay.draft_tails.clear();
        let count = self.cfg["pairs"]
            .as_u64()
            .unwrap_or(1)
            .clamp(1, examples().len() as u64) as usize;
        let only_b = self.cfg["translationOnly"] == true && self.cfg["service"] != "off";
        let only_a = self.cfg["sourceOnly"] == true && !only_b;
        let latency = self.cfg["showLatency"] != false;
        if self.book.offset == 0 {
            self.overlay.review_width = None;
        }
        let demo = self.job.is_none() && self.preview_example.is_some();
        let ui_lang = self.cfg["uiLanguage"].as_str();
        let mut rows = if demo {
            vec![]
        } else {
            self.book
                .visible_localized(count, latency, only_b, only_a, ui_lang)
        };
        if !demo && self.book.offset == 0 {
            for msg in &self.pending_lines {
                if only_b && msg["singleLyric"] != true && !msg["b"].as_str().is_some_and(|b| !b.is_empty()) {
                    continue;
                }
                let mut line = journal::display_localized(msg, latency, only_b, only_a, ui_lang);
                if line[1].is_empty() && msg["singleLyric"] != true && !only_a && self.active["service"] != "off" {
                    line[1] = "\u{200b}".into();
                }
                let tail = if !only_b && msg["draft"] == true {
                    let stable = msg["stableChars"].as_u64().unwrap_or(0) as usize;
                    let text = msg["a"].as_str().unwrap_or_default();
                    text.char_indices().nth(stable).map_or(0, |(at, _)| text.len()-at)
                } else {
                    0
                };
                self.overlay.draft_tails.push(tail);
                rows.push(line);
            }
            rows.drain(..rows.len().saturating_sub(count));
        }
        if let Some(line) = rows.pop() {
            self.overlay.lines = line;
            self.overlay.history = rows;
        } else if let Some(msg) = self.latest.as_ref().filter(|_| !demo) {
            self.overlay.lines = journal::display_localized(msg, latency, only_b, only_a, ui_lang);
        } else if self.job.is_some() && self.tab != "style" {
            self.overlay.lines = Default::default();
        } else {
            let samples = examples();
            let last = self.preview_example.unwrap_or(samples.len() - 1);
            let column = |language: &Value, default| match language.as_str() {
                Some("ko") => 3,
                Some("ja") => 2usize,
                Some("zh") => 1,
                Some("en") => 0,
                _ => default,
            };
            let from = column(&self.cfg["from"], 0);
            let to = column(&self.cfg["to"], 1);
            let pair = |sample: &[String; 4]| {
                [
                    sample[from].to_string(),
                    sample[to].to_string(),
                    if latency {
                        "281 ms".into()
                    } else {
                        String::new()
                    },
                ]
            };
            self.overlay.history = (1..count)
                .rev()
                .map(|n| pair(&samples[(last + samples.len() - n) % samples.len()]))
                .collect();
            self.overlay.lines = pair(&samples[last]);
            self.overlay.readings.clear();
            if from == 2 {
                static MARKS: std::sync::OnceLock<Value> = std::sync::OnceLock::new();
                let marks = MARKS.get_or_init(|| serde_json::from_str(include_str!("../ui/readings.json")).unwrap());
                let mode = self.cfg["readingMode"].as_str().unwrap_or("off");
                for (i,sample) in samples.iter().enumerate() {
                    if let Some(row) = marks[mode][i].as_array() {
                        self.overlay.readings.push_back((sample[2].clone(), row.clone()));
                    }
                }
            }
        }
        if (demo || self.latest.is_none()) && (self.cfg["service"] == "off" || only_a) {
            self.overlay.lines[1].clear();
            for row in &mut self.overlay.history {
                row[1].clear();
            }
        }
        if (demo || self.latest.is_none()) && only_b {
            self.overlay.lines[0].clear();
            for row in &mut self.overlay.history {
                row[0].clear();
            }
        }
        self.overlay.page = 0;
        self.paint();
    }
    unsafe fn paint(&mut self) {
        let auto_preview = self.overlay.temporary;
        self.overlay.render(&self.cfg);
        if auto_preview && !self.overlay.visible {
            self.post(json!({"kind":"visible","show":false}));
        }
        if self.overlay.visible && self.overlay.page + 1 < self.overlay.pages {
            SetTimer(self.h, NEXT_PAGE, 4200, None);
        }
    }
    unsafe fn show(&mut self, visible: bool) {
        self.overlay.visible = visible;
        if visible {
            self.wake_overlay();
        } else {
            self.disarm_overlay_idle();
        }
        self.draw();
        self.post(json!({"kind":"visible","show":self.overlay.visible}));
    }
    unsafe fn stop_listening(&mut self) {
        // Give the writers time to commit the last partial block. Never wait
        // for disk I/O on the UI thread, even if a device has disappeared.
        if self.active["recording"] == true && self.active["stopping"] != true
            && self.job.as_ref().is_some_and(|j| j.review(json!({"endRecording":true})))
            && SetTimer(self.h, RECORD_STOP, 450, None) != 0
        {
            self.active["stopping"] = json!(true);
            return;
        }
        self.finish("已停止", false)
    }
    unsafe fn finish(&mut self, text: &str, error: bool) {
        self.overlay.readings.clear();
        KillTimer(self.h, RECORD_STOP);
        KillTimer(self.h, STARTUP);
        KillTimer(self.h, FIRST_CAPTION);
        self.first_caption = None;
        self.song_activity = false;
        self.disarm_overlay_idle();
        self.book.close();
        self.pending_lines.clear();
        self.id += 1;
        self.job = None;
        self.overlay.temporary = false;
        let recorded = self.active["recording"] == true;
        self.active = Value::Null;
        self.tray.update(false);
        self.show(false);
        self.status(text, error);
        if self.tab == "records" || recorded {
            self.catalog();
        }
    }
    unsafe fn sync_view(&mut self) -> Result<(), String> {
        if IsIconic(self.h) != 0 {
            self.flush();
            if self.cfg["tray"] != false && self.tray.added && IsWindowVisible(self.h) != 0 {
                ShowWindow(self.h, SW_HIDE);
            }
            if self.overlay.temporary {
                self.overlay.temporary = false;
                self.show(false);
            }
            // Keep the document, form state and compositor alive across tray restores.
            if self.minimized {
                return Ok(());
            }
            self.minimized = true;
            self.post(json!({"kind":"panelVisibility", "hidden":true}));
            if let Some(view) = &self.ui {
                let _ = view.set_visible(false);
                let _ = view.set_memory_usage_level(MemoryUsageLevel::Low);
            }
        } else if let Some(view) = &self.ui {
            if self.minimized && IsWindowVisible(self.h) != 0 {
                self.minimized = false;
                let _ = view.set_memory_usage_level(MemoryUsageLevel::Normal);
                let _ = view.set_visible(true);
                self.post(json!({"kind":"panelVisibility", "hidden":false}));
            }
        } else if IsWindowVisible(self.h) != 0 {
            self.minimized = false;
            self.ui = Some(
                panel(self.h, self.bus.clone(), self.cfg["uiTheme"].as_str()).map_err(|e| {
                    format!("无法打开控制面板，请检查 Microsoft Edge WebView2 运行时。\n{e}")
                })?,
            );
        }
        Ok(())
    }
    fn sync_readings(&mut self) {
        if self.cfg["useCorrections"] == false {
            self.overlay.pronunciations.clear();
        } else {
            self.overlay.pronunciations.clone_from(&self.review.readings);
        }
    }
    fn sync_review(&self) {
        if let Some(job) = &self.job {
            if !job.review(self.review.payload(&self.cfg, &self.active)) {
                self.post(json!({"kind":"notice","error":false,"text":"设置已保存，下次听译生效。"}));
            }
        }
    }
    unsafe fn receive(&mut self, id: u64, mut msg: Value) {
        if id != 0 && id == self.id && msg["kind"] == "caption" {
            self.review.receive(&mut msg, self.cfg["replayAudio"] != false);
        }
        if self.updates.restarting {
            return;
        }
        let kind = msg["kind"].as_str().unwrap_or_default();
        if id == scenes::EVENT || id == SKILL_DROP_ID || id == recording::EVENT {
            self.post(msg);
            return;
        }
        if id == migration::EVENT {
            self.migration_event(msg);
            return;
        }
        if id == updates::EVENT {
            self.update_result(msg);
            return;
        }
        if id == EXPORT_ID {
            self.exporting = false;
            self.post(msg);
            return;
        }
        if id == u64::MAX {
            self.backing_up = false;
            self.note(
                msg["text"].as_str().unwrap_or("备份失败"),
                msg["error"] == true,
            );
            self.post(json!({"kind":"backupDone"}));
            return;
        }
        if id >= models::TASK {
            self.model_event(id, msg);
            return;
        }
        if id != 0 {
            if id != self.id {
                return;
            }
            let text = msg["text"].as_str().unwrap_or("");
            if matches!(kind, "partial" | "caption") {
                if let (Some(a),Some(marks)) = (msg["a"].as_str(),msg["reading"].as_array()) {
                    let cache = &mut self.overlay.readings;
                    if cache.len() >= 128 { cache.pop_front(); }
                    cache.push_back((a.to_owned(),marks.clone()));
                }
            }
            match kind {
                "partial" if msg["seq"].is_u64() => {
                    KillTimer(self.h, STARTUP);
                    let previous = self.pending_lines.iter().position(|row| row["seq"] == msg["seq"]);
                    let output = new_overlay_output(&self.cfg, &msg, previous.map(|i| &self.pending_lines[i]));
                    let translated = msg["singleLyric"] == true || msg["b"].as_str().is_some_and(|s| !s.is_empty());
                    let had_translation = previous.is_some_and(|i| {
                        self.pending_lines[i]["singleLyric"] == true
                            || self.pending_lines[i]["b"].as_str().is_some_and(|s| !s.is_empty())
                    });
                    let only_b = self.cfg["translationOnly"] == true && self.cfg["service"] != "off";
                    let fresh = msg["discard"] != true && (previous.is_none() || (only_b && !had_translation));
                    if let Some(i) = previous {
                        if msg["discard"] == true {
                            self.pending_lines.remove(i);
                        } else {
                            self.pending_lines[i] = msg.clone();
                        }
                    } else if msg["discard"] != true {
                        // Bound orphaned partials if a provider stops finalizing rows.
                        // Final captions are still recorded even after leaving this cache.
                        if self.pending_lines.len() >= 128 {
                            self.pending_lines.remove(0);
                        }
                        self.pending_lines.push(msg.clone());
                    }
                    if self.book.offset == 0 && (!only_b || translated || had_translation) {
                        if output {
                            self.wake_overlay();
                        }
                        self.overlay.animate = fresh;
                        self.overlay.roll = fresh;
                        self.overlay.complete = !fresh && translated && !had_translation
                            && self.cfg["sourceOnly"] != true
                            && self.pending_lines.last().is_some_and(|r| r["seq"] == msg["seq"]);
                        self.draw();
                    }
                    if let Some(obs) = &self.obs {
                        obs.push_partial(&pronunciation::for_obs(&msg, &self.cfg, &self.overlay.pronunciations));
                    }
                    self.post(msg);
                }
                "caption" => {
                    if let Some(start) = self.first_caption.take() {
                        KillTimer(self.h, FIRST_CAPTION);
                        self.log("INFO", &format!("启动至首条完整字幕 · {} ms", start.elapsed().as_millis()));
                        self.status("正在识别", false);
                    }
                    let prior = self.pending_lines.iter().find(|row| row["seq"] == msg["seq"]);
                    let output = new_overlay_output(&self.cfg, &msg, prior);
                    let shown = prior.is_some_and(|row| {
                        row["singleLyric"] == true || row["b"].as_str().is_some_and(|s| !s.is_empty())
                    });
                    let before = self.pending_lines.len();
                    self.pending_lines.retain(|row| row["seq"] != msg["seq"]);
                    let fresh =
                        before == self.pending_lines.len() || (self.cfg["translationOnly"] == true && !shown);
                    KillTimer(self.h, STARTUP);
                    if let Err(reason) = self.book.push(msg.clone(), &self.active) {
                        self.note(&reason, true);
                    }
                    self.latest = Some(msg.clone());
                    if let Some(obs) = &self.obs {
                        obs.push_caption(&pronunciation::for_obs(&msg, &self.cfg, &self.overlay.pronunciations));
                    }
                    if self.book.offset == 0 {
                        if output {
                            self.wake_overlay();
                        }
                        self.overlay.animate = fresh;
                        self.overlay.roll = fresh;
                        let source_only =
                            self.cfg["sourceOnly"] == true && self.cfg["translationOnly"] != true;
                        self.overlay.complete =
                            !fresh && !shown && !source_only && self.pending_lines.is_empty();
                        self.draw();
                    }
                    if let Some(warning) = msg["warn"].as_str().filter(|w| !w.is_empty()) {
                        self.log("WARN", warning);
                    }
                    self.log(
                        "DEBUG",
                        &format!(
                            "字幕段 {}–{} ms · ASR {} ms · total {} ms",
                            msg["start"], msg["end"], msg["asrMs"], msg["latencyMs"]
                        ),
                    );
                    self.post(json!({"kind":"offset","value":self.book.offset}));
                    self.post(msg)
                }
                "recordStatus" if self.active["recording"] == true => {
                    msg["session"] = json!(self.book.name);
                    if msg["finished"] == true {
                        if self.active["stopping"] == true {
                            self.finish("已停止", false);
                            return;
                        }
                        self.active["recording"] = json!(false);
                        self.catalog();
                    }
                    self.post(msg);
                }
                "songActivity" => {
                    let on = msg["active"] == true;
                    if self.song_activity != on {
                        self.song_activity = on;
                        // Clear auto-hide only. A manually hidden overlay stays hidden.
                        let repaint = self.overlay.visible
                            && (self.overlay.idle_dimmed || self.overlay.idle_hidden);
                        self.wake_overlay();
                        if repaint {
                            self.paint();
                        }
                    }
                }
                "performance" | "songStatus" => self.post(msg),
                "inputReady" => {
                    if let Some(isolated) = msg["processOnly"].as_bool() {
                        self.active["isolatedReplay"] = json!(isolated);
                        self.post(json!({"kind":"reviewInput","isolated":isolated}));
                    }
                    KillTimer(self.h, STARTUP);
                    if msg["frames"] == true {
                        self.advance_start(2, "已收到音频，等待语音…");
                    } else {
                        self.advance_start(1, "设备已打开，等待音频…");
                    }
                }
                "speechReady" => self.advance_start(3, "已检测到语音，正在识别…"),
                "translating" => self.advance_start(4, "已识别原文，正在翻译…"),
                "debugPrompt" if self.active["debugMode"] == true => {
                    self.post(json!({"kind":"debugPrompt","text":text}));
                }
                "diagnostic" => {
                    self.log("DEBUG", text);
                    if let Some(value) = msg["backend"].as_str() {
                        self.active["backend"] = json!(value);
                        self.post(json!({"kind":"actualBackend","value":value}))
                    }
                }
                "progress" => self.status(text, false),
                "error" => self.finish(text, true),
                "done" => self.finish(text, false),
                _ => (),
            }
            return;
        }
        if self.migration.is_some()
            && matches!(
                kind,
                "start"
                    | "switch"
                    | "modelTask"
                    | "removeModel"
                    | "backup"
                    | "export"
                    | "chooseDir"
                    | "updates"
            )
        {
            self.note("请等待目录迁移完成", true);
            if kind == "backup" {
                self.post(json!({"kind":"backupDone"}));
            }
            return;
        }
        if let Some(c) = msg.get("config") {
            let Some(next) = settings::accept(&self.cfg, c) else {
                self.post(json!({"kind":"notice","text":"输入内容过长或格式错误，请检查设置"}));
                return;
            };
            if next["panelFade"] != self.cfg["panelFade"] {
                panel_opacity(self.h, next["panelFade"].as_i64().unwrap_or(0));
            }
            if self.tab == "style" && kind == "config" && self.cfg["motion"] != next["motion"] {
                self.overlay.clear_leading();
                self.overlay.roll = false;
            }
            let changed = [
                "cornerRadius",
                "readingMode",
                "readingSize",
                "readingColor",
                "idleDimSec",
                "idleHideSec",
                "idleOpacity",
                "motionMs",
                "lineShadow",
                "lessMotion",
                "anchored",
                "anchorX",
                "anchorY",
                "opacity",
                "width",
                "sizeA",
                "sizeB",
                "colorA",
                "colorB",
                "fontA",
                "fontB",
                "boldA",
                "boldB",
                "pin",
                "snap",
                "passThrough",
                "pairs",
                "service",
                "from",
                "to",
                "uiLanguage",
                "bg",
                "motion",
                "showLatency",
                "translationOnly",
                "sourceOnly",
                "alignA",
                "alignB",
                "autoWidth",
                "obsEnabled",
                "obsPort",
                "obsBg",
            ]
            .iter()
            .any(|&k| next[k] != self.cfg[k]);
            let obs_changed = next["obsEnabled"] != self.cfg["obsEnabled"]
                || next["obsPort"] != self.cfg["obsPort"]
                || next["obsBg"] != self.cfg["obsBg"]
                || changed;
            if self.cfg["keepDays"] != next["keepDays"] {
                self.post(session::info(&next));
            }
            if next["uiLanguage"] != self.cfg["uiLanguage"] {
                self.tray
                    .language(next["uiLanguage"].as_str(), self.job.is_some());
            }
            if next["uiTheme"] != self.cfg["uiTheme"] {
                apply_window_theme(self.h, next["uiTheme"].as_str());
                self.tray.theme(next["uiTheme"].as_str());
            }
            let font_changed =
                next["fontA"] != self.cfg["fontA"] || next["fontB"] != self.cfg["fontB"];
            let review_changed = next["useCorrections"] != self.cfg["useCorrections"]
                || next["replayAudio"] != self.cfg["replayAudio"];
            if next["replayAudio"] == false && self.cfg["replayAudio"] != false {
                let cleared = self.review.clear();
                self.post(cleared);
            }
            self.cfg = next;
            if review_changed {
                self.sync_readings();
                self.sync_review();
                if self.overlay.visible && !self.overlay.idle_hidden { self.paint(); }
            }
            if font_changed {
                self.sync_fonts(false)
            }
            if obs_changed {
                self.sync_obs();
            }
            self.save_later();
            if kind == "config" && !changed {
                return;
            }
        }
        match kind {
            "updates" => self.update_action(&msg),
            "ready" => {
                PANEL_READY.store(true, std::sync::atomic::Ordering::Release);
                KillTimer(self.h, GUARD);
                self.post(json!({"kind":"init","nativeLayout":true,"config":settings::public(&self.cfg),"books":settings::dictionaries(&self.cfg),"show":self.overlay.visible && !self.overlay.idle_hidden,"state":self.status,"latest":self.latest,"active":self.active,"tab":self.tab,"recent":self.book.recent,"offset":self.book.offset}));
                self.post(self.review.list());
                self.sync_fonts(true);
                if let Some(change) = &self.migration {
                    self.post(change.progress.clone());
                } else {
                    self.update_on_ready();
                }
                self.profile_names();
                self.scan_models();
                self.post(journal::paths(&self.cfg));
                self.post(session::info(&self.cfg));
                self.sync_obs();
                self.post(json!({"kind":"logs","lines":journal::tail()}));
                self.post(json!({"kind":"bootDone"}));
                self.log("DEBUG", "控制面板已就绪");
                if self.tab == "records" {
                    self.catalog()
                }
            }
            "scene" => scenes::request(&self.bus, msg["name"].as_str().unwrap_or("")),
            "previewLayout" => {
                if let Some(layout) = self.overlay.preview_layout(&msg) {
                    self.post(layout);
                }
            }
            "previewMotion" => {
                if self.tab == "style" && (!self.overlay.visible || self.overlay.idle_hidden) {
                    if !self.overlay.visible {
                        self.overlay.temporary = true;
                    }
                    self.overlay.clear_leading();
                    self.overlay.roll = false;
                    self.overlay.animate = true;
                    self.show(true);
                } else if self.overlay.visible {
                    self.wake_overlay();
                    self.overlay.clear_leading();
                    self.overlay.roll = false;
                    self.overlay.animate = true;
                    self.draw();
                }
            }
            "tab" => {
                if let Some(t @ ("style" | "main" | "engine" | "records" | "dictionary")) = msg["page"].as_str() {
                    if t != "style" && self.overlay.temporary {
                        self.overlay.temporary = false;
                        self.show(false);
                    }
                    let leave_demo = !matches!(t, "style" | "main") && self.preview_example.is_some();
                    if leave_demo {
                        self.preview_example = None;
                    }
                    self.tab = t.into();
                    if leave_demo && self.overlay.visible {
                        self.draw()
                    }
                    if self.job.is_some() && self.latest.is_none() && self.overlay.visible {
                        self.draw();
                    }
                    if t == "records" {
                        self.catalog()
                    }
                }
            }
            "modelScan" => self.scan_models(),
            "audioApps" => self.post(audio_capture::enumerate_audio_apps()),
            "obsLan" => {
                let reply = match &mut self.obs {
                    Some(server) => server.lan_action(&msg),
                    None => json!({"kind":"obsLan","addresses":[],"error":"offline"}),
                };
                self.post(reply);
            }
            "obsPreview" => {
                if let Some(server) = &self.obs {
                    let url = server.url();
                    if !journal::open(self.h, &url) {
                        self.note("无法打开本地 OBS 字幕预览页", true);
                    }
                } else {
                    self.note("请先开启 OBS 透明浏览器源", true);
                }
            }
            "saveSummary" => {
                let name = msg["name"].as_str().unwrap_or("");
                let body = msg["markdown"].as_str().unwrap_or("");
                match journal::save_summary(&self.cfg, name, body) {
                    Ok(file) => {
                        self.post(json!({"kind":"summarySaved","file":file,"dir":journal::dir(&self.cfg,false)}));
                    }
                    Err(_) => self.note("无法保存摘要文件，请检查记录目录权限", true),
                }
            }
            "inspect" => self.inspect(msg["quick"] == true),
            "setupHelp" => {
                let page = msg["page"].as_str().unwrap_or("");
                let target = if page == "app" {
                    Some(worker::paths().1.to_string_lossy().into_owned())
                } else {
                    official_page(page).map(str::to_owned)
                };
                if let Some(url) = target {
                    if !journal::open(self.h, &url) {
                        self.note("无法打开帮助页面或程序目录", true)
                    }
                }
            }
            "removeModel" => self.remove_model(&msg, None),
            "removalAnswer" => self.removal_answer(&msg),
            "modelTask" => self.model_action(&msg, None),
            "modelCancel" => self.cancel_model("操作已取消"),
            "profile" => self.profile(&msg),
            "paths" => self.post(journal::paths(&self.cfg)),
            "openLyrics" => {
                let dir = data_dir().join("Lyrics");
                if std::fs::create_dir_all(&dir).is_err() || !journal::open(self.h, &dir.to_string_lossy()) {
                    self.note("无法打开歌词目录", true);
                }
            }
            "logs" => self.post(json!({"kind":"logs","lines":journal::tail()})),
            "reviewEdit" => {
                let result = self.review.edit(&msg);
                if result.is_ok() {
                    if msg["scope"] == "reading" {
                        self.sync_readings();
                        if self.overlay.visible && !self.overlay.idle_hidden { self.paint(); }
                    } else {
                        self.sync_review();
                    }
                    self.post(self.review.list());
                }
                self.post(json!({"kind":"reviewResult","error":result.err()}));
            }
            "clearReplay" if msg["confirmed"] == true => {
                let cleared = self.review.clear();
                self.post(cleared);
            }
            "endRecording" if self.active["recording"] == true => {
                if !self.job.as_ref().is_some_and(|j| j.review(json!({"endRecording":true}))) {
                    self.note("录音未停止，请重试或停止听译。", true);
                }
            }
            "reviewClip" => {
                let blocked = self.job.is_some() && (self.active["source"] == "mic"
                    || (self.active["source"] == "system" && self.active["isolatedReplay"] != true));
                if msg.get("session").is_some() {
                    recording::request(&self.cfg, &msg, blocked, self.bus.clone());
                } else {
                    self.post(self.review.replay(&msg,blocked));
                }
            }
            "editRecord" => {
                let name = msg["name"].as_str().unwrap_or("");
                let current = self.book.name == name;
                if self.migration.is_some() || self.exporting || (current && self.job.is_some())
                    || self.book.edit_record(&self.cfg, &msg).is_err()
                {
                    self.post(json!({"kind":"recordResult","error":true}));
                } else {
                    self.catalog();
                    if current {
                        self.review.prune(&self.book.recent);
                        self.latest = self.book.recent.back().cloned();
                        self.draw();
                    }
                    self.post(json!({"kind":"recordResult","name":name,"action":msg["action"],
                        "recent":if current {json!(self.book.recent)} else {Value::Null},"offset":self.book.offset}));
                }
            }
            "history" => {
                let name = msg["name"].as_str().unwrap_or("");
                if name.is_empty() {
                    self.catalog()
                } else if let Ok(body) = journal::read(&self.cfg, name) {
                    self.post(json!({"kind":"archive","name":name,"body":body,
                        "audio":recording::info(&self.cfg, name)}));
                } else {
                    self.note("无法读取该记录，或文件超过 8 MiB，请在保存目录查看", true)
                }
            }
            "export" if !self.exporting => {
                let selected = msg["name"].as_str().unwrap_or("");
                let name = if selected.is_empty() {
                    self.book.name.clone()
                } else {
                    selected.to_owned()
                };
                let root = if selected.is_empty() {
                    self.book.root.clone()
                } else {
                    None
                };
                let settings =
                    json!({"recordDir":root.unwrap_or_else(||journal::dir(&self.cfg,false))});
                let format = msg["format"].as_str().unwrap_or("").to_owned();
                let lines = msg["lines"].as_str().unwrap_or("").to_owned();
                let bus = self.bus.clone();
                self.exporting = true;
                std::thread::spawn(move || {
                    let file = journal::export(&settings, &name, &format, &lines).ok();
                    bus.send(
                        EXPORT_ID,
                        json!({"kind":"exported","file":file,"dir":settings["recordDir"]}),
                    );
                });
            }
            "scroll" => self.scroll(msg["step"].as_i64().unwrap_or(0).clamp(-1, 1) as i32),
            "showDir" => {
                let dir = match msg["target"].as_str() {
                    Some("logs") => journal::logs(),
                    Some("modelCache") => models::cache(&self.cfg),
                    Some("backup") => journal::dir(&self.cfg, true),
                    _ => journal::dir(&self.cfg, false),
                };
                if std::fs::create_dir_all(&dir).is_err()
                    || !journal::open(self.h, &dir.to_string_lossy())
                {
                    self.note("无法打开目录", true)
                }
            }
            "chooseDir" => {
                if let Some(target @ ("searchDirs" | "forgetSearch" | "refreshSearch")) = msg["target"].as_str() {
                    self.search_locations(target, &msg);
                    return;
                }
                if let Some(path) = journal::choose(self.h) {
                    match msg["target"].as_str() {
                        Some(target @ ("modelDir" | "packDir")) => self.model_dir(target, path),
                        Some(target @ ("modelCache" | "records" | "backup")) => {
                            self.change_directory(target, path)
                        }
                        _ => {}
                    }
                }
            }
            "backup" if !self.backing_up => {
                self.backing_up = true;
                let cfg = journal::paths(&self.cfg);
                let bus = self.bus.clone();
                std::thread::spawn(move || {
                    let chosen = json!({"recordDir":cfg["records"],"backupDir":cfg["backups"]});
                    let event = match journal::backup(&chosen) {
                        Ok(n) => json!({"text":format!("已备份 {n} 组字幕记录")}),
                        Err(_) => json!({"text":"备份失败，请检查目录权限和剩余空间","error":true}),
                    };
                    bus.send(u64::MAX, event);
                });
            }
            "browserPlay" => {
                let url = self.cfg["url"].as_str().unwrap_or("").trim();
                if !session::eligible(url)
                    || url.contains(['"', '\\'])
                    || url.chars().any(char::is_whitespace)
                {
                    self.note("请先填写有效的 HTTPS YouTube 网址", true)
                } else if journal::open(self.h, url) {
                    self.cfg["source"] = json!("system");
                    self.save_later();
                    self.post(json!({"kind":"browserOpened"}));
                    self.note(
                        if self.job.is_some() {
                            "已打开网页，点击应用切换使用电脑声音"
                        } else {
                            "请在网页中播放，再点击开始翻译"
                        },
                        false,
                    );
                } else {
                    self.note("无法打开默认浏览器", true)
                }
            }
            "youtube" => {
                if !journal::open(self.h, "https://www.youtube.com/") {
                    self.note("无法打开默认浏览器", true)
                }
            }
            "importSession" => {
                if let Some(path) = worker::pick_kind(self.h, true) {
                    match session::import(
                        std::path::Path::new(&path),
                        if msg["forLink"] == true {
                            self.cfg["url"].as_str().unwrap_or("")
                        } else {
                            ""
                        },
                    ) {
                        Ok(()) => {
                            self.cfg["useSession"] = json!(true);
                            self.save_later();
                            self.post(json!({"kind":"useSession","enabled":true}));
                            self.note("已加密保存网站会话，网站仍可能要求重新登录", false)
                        }
                        Err(_) => self.note(
                            "未找到有效的对应域名会话，请选择本人账号的 Netscape 格式文件",
                            true,
                        ),
                    }
                    self.post(session::info(&self.cfg))
                }
            }
            "clearSession" => {
                if session::clear().is_ok() {
                    self.cfg["useSession"] = json!(false);
                    self.save_later();
                    self.post(json!({"kind":"useSession","enabled":false}));
                    self.note("已清除本地会话，正在运行的任务请停止后重新开始", false);
                } else {
                    self.note("会话清除失败", true)
                }
                self.post(session::info(&self.cfg))
            }
            "config" => {
                if self.tab == "style" && (!self.overlay.visible || self.overlay.idle_hidden) {
                    if !self.overlay.visible {
                        self.overlay.temporary = true;
                    }
                    self.show(true);
                } else {
                    if self.overlay.visible && !self.overlay.idle_hidden {
                        self.wake_overlay();
                    }
                    self.draw()
                }
            }
            "fonts" => self.send_fonts(),
            "pickFont" => self.pick_font(&msg),
            "previewExample"
                if self.job.is_none() && matches!(self.tab.as_str(), "style" | "main") =>
            {
                self.preview_example = msg["index"]
                    .as_u64()
                    .filter(|n| *n < examples().len() as u64)
                    .map(|n| n as usize);
                if self.tab == "main" && !self.overlay.visible {
                    return;
                }
                if !self.overlay.visible {
                    self.overlay.temporary = true;
                }
                self.overlay.clear_leading();
                self.overlay.roll = false;
                self.overlay.animate = true;
                self.show(true)
            }
            "toggle" => {
                self.overlay.temporary = false;
                let next = !self.overlay.visible || self.overlay.idle_hidden;
                self.show(next)
            }
            "center" => {
                self.cfg["anchored"] = json!(false);
                self.overlay.temporary = false;
                self.overlay.pos = None;
                self.overlay.anchor_size = None;
                self.save_later();
                self.show(true)
            }
            "file" => {
                if let Some(path) = worker::pick(self.h) {
                    self.post(json!({"kind":"file","path":path}));
                }
            }
            "start" | "switch" if self.benchmarking() => {
                self.note("安装或测速中，请等待完成或取消后再开始", true)
            }
            "start" | "switch" if self.job.is_none() || kind == "switch" => {
                self.preview_example = None;
                let destinations = [
                    ("sendCq", "CQHTTP"),
                    ("sendDiscord", "Discord"),
                    ("sendTelegram", "Telegram"),
                ]
                .into_iter()
                .filter_map(|(key, label)| (self.cfg[key] == true).then_some(label))
                .collect::<Vec<_>>();
                if !destinations.is_empty() || self.cfg["insecureTls"] == true {
                    let mut notice = String::new();
                    if !destinations.is_empty() {
                        notice.push_str(&format!(
                            "本次识别的字幕将发送至 {}。请确认接收方和内容授权。\n",
                            destinations.join(", ")
                        ))
                    }
                    if self.cfg["insecureTls"] == true {
                        notice
                            .push_str("已关闭在线模型接口的 TLS 证书校验，密钥和内容可能泄露。\n");
                    }
                    notice.push_str("继续启动吗？");
                    if MessageBoxW(
                        self.h,
                        wide(&notice).as_ptr(),
                        wide("译浮if").as_ptr(),
                        MB_YESNO | MB_ICONWARNING | MB_DEFBUTTON2,
                    ) != IDYES
                    {
                        return;
                    }
                }
                KillTimer(self.h, RECORD_STOP);
                self.job = None;
                self.id += 1;
                self.latest = None;
                self.overlay.readings.clear();
                self.pending_lines.clear();
                self.overlay.temporary = false;
                self.book.start();
                let cleared = self.review.clear();
                self.post(cleared);
                if let Some(obs) = &self.obs {
                    obs.clear();
                }
                let mut review = self.review.payload(&self.cfg, &self.cfg);
                let record = msg["record"] == true &&
                    matches!(self.cfg["source"].as_str(), Some("mic" | "system" | "url"));
                if record {
                    if let Err(warning) = self.book.prepare(&self.cfg) {
                        if self.book.name.is_empty() {
                            self.finish(&warning, true);
                            return;
                        }
                        self.note(&warning, true);
                    }
                    review["recordBase"] = json!(journal::dir(&self.cfg, false).join(&self.book.name));
                }
                self.post(json!({"kind":"newSession","record":record,"name":self.book.name}));
                self.first_caption = Some(std::time::Instant::now());
                self.first_stage = 0;
                self.log("INFO", "创建隔离引擎并初始化音频输入");
                match worker::start(&self.cfg, self.id, self.bus.clone(), review) {
                    Ok(job) => {
                        self.job = Some(job);
                        let timeout =
                            if (self.cfg["source"] == "system" && self.cfg["tabAudio"] == true)
                                || matches!(self.cfg["asr"].as_str(), Some("native" | "simul" | "hf"))
                                || (self.cfg["asr"] == "local" && self.cfg["mode"] != "tiny")
                            {
                                600_000
                            } else if self.cfg["service"] == "ollama"
                                || (self.cfg["source"] == "url"
                                    && self.cfg["streamReconnect"] != false)
                            {
                                240_000
                            } else {
                                60_000
                            };
                        SetTimer(self.h, STARTUP, timeout, None);
                        SetTimer(self.h, FIRST_CAPTION, 4000, None);
                        self.tray.update(true);
                        self.active = settings::public(&self.cfg);
                        self.active["recording"] = json!(record);
                        if record { self.active["recordSession"] = json!(self.book.name); }
                        self.post(json!({"kind":"active","config":self.active}));
                        self.status("正在加载引擎…", false);
                        self.show(true);
                    }
                    Err(e) => self.finish(
                        &format!("引擎未启动，请保留 runtime 和 engine 文件夹。{e}"),
                        true,
                    ),
                }
            }
            "quit" => {
                PostMessageW(self.h, WAKE, QUIT, 0);
            }
            "stop" => self.stop_listening(),
            "minimize" => {
                ShowWindow(self.h, SW_MINIMIZE);
            }
            "drag" => {
                ReleaseCapture();
                SendMessageW(self.h, WM_NCLBUTTONDOWN, HTCAPTION as _, 0);
            }
            _ => (),
        }
    }
}

unsafe fn run() -> Result<(), String> {
    SetProcessDpiAwarenessContext(DPI_AWARENESS_CONTEXT_PER_MONITOR_AWARE_V2);
    let prev = FindWindowW(w!("LumaCaption.Control"), std::ptr::null());
    if !prev.is_null() {
        restore(prev);
        return Ok(());
    }
    let mut cfg = worker::load();
    let fresh_install = cfg.as_object().is_some_and(|m| m.is_empty());
    settings::migrate(&mut cfg);
    if fresh_install {
        cfg["onboarded"] = json!(false);
        cfg["colorA"] = json!("#ffffff");
        cfg["colorB"] = json!("#ffffff");
        cfg["bg"] = json!("#060d18");
        cfg["opacity"] = json!(32);
        cfg["sizeA"] = json!(20);
        cfg["sizeB"] = json!(28);
        cfg["showLatency"] = json!(false);
        cfg["cornerRadius"] = json!(8);
        cfg["lineShadow"] = json!(true);
    } else {
        // Preserve the old automatic text shadow and corner treatment on upgrade.
        if cfg["lineShadow"].is_null() {
            cfg["lineShadow"] = json!(cfg["opacity"].as_i64().unwrap_or(76) < 59);
        }
        if cfg["cornerRadius"].is_null() {
            cfg["cornerRadius"] = json!(16);
        }
    }
    BOOT_THEME.store(
        theme_index(cfg["uiTheme"].as_str()),
        std::sync::atomic::Ordering::Relaxed,
    );
    let h = window(false);
    let sub = window(true);
    if h.is_null() || sub.is_null() {
        return Err("Windows 无法创建字幕窗口".into());
    }
    let (tx, rx) = mpsc::channel();
    let bus = Bus { hwnd: h as _, tx };
    let mut overlay = Overlay::new(sub, h);
    overlay.pos = serde_json::from_value(cfg["position"].clone()).ok();
    overlay.anchor_size = serde_json::from_value(cfg["anchorSize"].clone()).ok();
    let mut app = App {
        h,
        ui: None,
        minimized: false,
        bus,
        job: None,
        first_caption: None,
        first_stage: 0,
        id: 0,
        cfg,
        overlay,
        fonts: Default::default(),
        preview_example: None,
        removal_id: 0,
        pending_removal: None,
        dirty: false,
        latest: None,
        pending_lines: Vec::new(),
        active: Value::Null,
        song_activity: false,
        idle_since: None,
        tray: tray::Tray::new(h),
        tab: "main".to_owned(),
        book: Default::default(),
        review: review::Review::load(),
        migration: None,
        backing_up: false,
        exporting: false,
        updates: updates::State::load(),
        models: Default::default(),
        obs: None,
        status: json!({"kind":"state","text":"就绪","error":false,"running":false}),
    };
    app.sync_readings();
    app.tray.language(app.cfg["uiLanguage"].as_str(), false);
    app.tray.theme(app.cfg["uiTheme"].as_str());
    apply_window_theme(h, app.cfg["uiTheme"].as_str());
    SetTimer(h, EXPIRY, 60000, None);
    SetTimer(h, GUARD, 25000, None);
    panel_opacity(h, app.cfg["panelFade"].as_i64().unwrap_or(0));
    ShowWindow(h, SW_SHOW);
    if installer::in_trial() {
        SetForegroundWindow(h);
    }
    UpdateWindow(h);
    PostMessageW(h, WAKE, VIEW, 0);
    let mut msg = MSG::default();
    while app.overlay.next_message(&mut msg) {
        if msg.hwnd == h && msg.message == WAKE {
            match msg.wParam {
                SCROLL => app.scroll(msg.lParam as i32),
                LIVE => app.scroll(0),
                OVERLAY_MENU => {
                    if app.overlay.visible && !app.overlay.idle_hidden {
                        app.wake_overlay();
                        app.paint();
                    }
                    app.tray
                        .subtitle_menu(app.cfg["pin"] != false, app.book.offset > 0)
                }
                PIN_HOVER if app.overlay.visible => {
                    if app.overlay.idle_dimmed && overlay::is_hovered() {
                        app.wake_overlay();
                    }
                    app.paint();
                }
                PIN => {
                    app.cfg["pin"] = json!(app.cfg["pin"] == false);
                    if app.overlay.visible && !app.overlay.idle_hidden {
                        app.wake_overlay();
                    }
                    app.draw();
                    app.save_later();
                    app.post(json!({"kind":"pin","pin":app.cfg["pin"]}));
                }
                MOVED => {
                    let r = bounds(sub);
                    // Dragging the overlay directly takes priority over preview positioning.
                    if msg.lParam == 0 && app.cfg["anchored"] == true {
                        app.cfg["anchored"] = json!(false);
                        app.post(json!({"kind":"overlayMoved"}));
                    }
                    app.overlay.pos = Some((r.left, r.top));
                    app.overlay.anchor_size = Some((r.right - r.left, r.bottom - r.top));
                    if app.overlay.visible && !app.overlay.idle_hidden {
                        app.wake_overlay();
                    }
                    app.save_later();
                    app.draw();
                }
                MEMORY | RESTORE => {
                    if let Some(ui) = &app.ui {
                        let _ = ui.set_memory_usage_level(
                            if msg.wParam == MEMORY
                                && !app.updates.busy
                                && !app.updates.trial_pending()
                            {
                                MemoryUsageLevel::Low
                            } else {
                                MemoryUsageLevel::Normal
                            },
                        );
                    }
                }
                tray::RECOVER => {
                    app.tray.added = false;
                    app.tray.update(app.job.is_some());
                    if !app.tray.added && IsWindowVisible(h) == 0 {
                        restore(h);
                    }
                }
                tray::OPEN => restore(h),
                tray::MENU => app.tray.popup(
                    app.job.is_some(),
                    app.overlay.visible && !app.overlay.idle_hidden,
                    app.cfg["pin"] != false,
                    app.cfg["passThrough"] == true,
                ),
                tray::PASS => {
                    let enabled = app.cfg["passThrough"] != true;
                    app.cfg["passThrough"] = json!(enabled);
                    app.draw();
                    app.save_later();
                    app.post(json!({"kind":"passThrough","enabled":enabled}));
                }
                tray::STOP if app.job.is_some() => app.stop_listening(),
                tray::SHOW => {
                    app.overlay.temporary = false;
                    let next = !app.overlay.visible || app.overlay.idle_hidden;
                    app.show(next)
                }
                VIEW => {
                    app.sync_view()?;
                    if app.overlay.temporary && app.overlay.pos.is_none() {
                        app.draw()
                    }
                }
                ASK_CLOSE
                    if PANEL_READY.load(std::sync::atomic::Ordering::Acquire)
                        && app.ui.is_some() =>
                {
                    restore(h);
                    app.sync_view()?;
                    app.post(json!({"kind":"askClose"}));
                }
                ASK_CLOSE | QUIT if app.migration.is_some() => {
                    restore(h);
                    app.note("请等待目录迁移完成", true);
                }
                ASK_CLOSE | QUIT => break,
                _ => (),
            }
            // Native moving / file-picker loops can consume individual posted notifications.
            while let Ok((id, data)) = rx.try_recv() {
                app.receive(id, data)
            }
        } else if msg.hwnd == h && msg.message == WM_TIMER && msg.wParam == models::PROBE_TIMER {
            app.probe_done(&Value::Null);
        } else if msg.hwnd == h && msg.message == WM_TIMER && msg.wParam == models::TIMER {
            app.cancel_model("模型操作超时，请检查网络与代理")
        } else if msg.hwnd == h && msg.message == WM_TIMER && msg.wParam == FIRST_CAPTION {
            app.report_wait();
        } else if msg.hwnd == h && msg.message == WM_TIMER && msg.wParam == RECORD_STOP {
            KillTimer(h, RECORD_STOP);
            if app.active["stopping"] == true { app.finish("已停止", false); }
        } else if msg.hwnd == h && msg.message == WM_TIMER && msg.wParam == STARTUP {
            KillTimer(h, STARTUP);
            if app.job.is_some() {
                app.finish("音频引擎启动超时，请检查模型、设备或代理连接", true)
            }
        } else if msg.hwnd == h && msg.message == WM_TIMER && msg.wParam == GUARD {
            KillTimer(h, GUARD);
            if !PANEL_READY.load(std::sync::atomic::Ordering::Acquire) {
                app.note("控制面板初始化超时，请检查 WebView2 运行时", true);
            }
        } else if msg.hwnd == h && msg.message == WM_TIMER && msg.wParam == EXPIRY {
            app.poll_updates();
            if data_dir().join("youtube.dat").is_file() {
                app.post(session::info(&app.cfg));
            }
        } else if msg.hwnd == h && msg.message == WM_TIMER && msg.wParam == SAVE {
            app.flush();
        } else if msg.hwnd == h && msg.message == WM_TIMER && msg.wParam == overlay::FRAME {
            app.overlay.frame();
        } else if msg.hwnd == h && msg.message == WM_TIMER && msg.wParam == NEXT_PAGE {
            KillTimer(h, NEXT_PAGE);
            if app.overlay.page + 1 < app.overlay.pages {
                app.overlay.page += 1;
                app.paint();
            }
        } else if msg.hwnd == h && msg.message == WM_TIMER && msg.wParam == OVERLAY_IDLE {
            app.tick_overlay_idle();
        } else {
            TranslateMessage(&msg);
            DispatchMessageW(&msg);
        }
    }
    app.flush();
    drop(app);
    DestroyWindow(sub);
    DestroyWindow(h);
    Ok(())
}

fn main() {
    if let Some(code) = audio_capture::dispatch_cli() {
        std::process::exit(code);
    }
    match installer::dispatch() {
        Ok(false) => {}
        Ok(true) => return,
        Err(e) => {
            journal::log("ERROR", &format!("更新助手未完成 · {:?}", e.kind()));
            return;
        }
    }
    let home = data_dir();
    let _ = std::fs::create_dir_all(home.join("Temp"));
    std::env::set_var("TEMP", home.join("Temp"));
    std::env::set_var("TMP", home.join("Temp"));
    journal::log("INFO", concat!("启动译浮if ", env!("CARGO_PKG_VERSION")));
    std::panic::set_hook(Box::new(|info| {
        let place = info
            .location()
            .map(|l| format!("{}:{}", l.file(), l.line()))
            .unwrap_or_default();
        journal::log("ERROR", &format!("程序内部错误 {place}"));
    }));
    std::thread::spawn(|| {
        std::thread::sleep(std::time::Duration::from_secs(25));
        if !PANEL_READY.load(std::sync::atomic::Ordering::Acquire) {
            journal::log("ERROR", "启动超过 25 秒，WebView2 尚未就绪");
        }
    });
    unsafe {
        // Wry registers OLE drop targets while creating the WebView. Initializing
        // COM alone is insufficient, and OLE must outlive the panel and its targets.
        use windows::Win32::System::Ole::{OleInitialize, OleUninitialize};
        let result = match OleInitialize(None) {
            Ok(()) => {
                let result = run();
                OleUninitialize();
                result
            }
            Err(error) => Err(format!("Windows OLE 初始化失败 · {error}")),
        };
        if let Err(e) = result {
            journal::log("ERROR", "创建窗口或初始化 WebView2 失败");
            if e.contains("WebView2") {
                let help=format!("{e}\n\n是否打开微软官方下载页，安装或修复 WebView2 Evergreen Runtime 后重新启动？");
                if MessageBoxW(
                    null_mut(),
                    wide(&help).as_ptr(),
                    w!("译浮if"),
                    MB_ICONWARNING | MB_YESNO,
                ) == IDYES
                {
                    journal::open(null_mut(), WEBVIEW_URL);
                }
            } else {
                MessageBoxW(null_mut(), wide(&e).as_ptr(), w!("译浮if"), MB_ICONERROR);
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::official_page;

    #[test]
    fn only_new_visible_subtitles_restart_idle() {
        use serde_json::json;
        use super::new_overlay_output as output;
        let both = json!({});
        let draft = json!({"a":"妹","b":""});
        let done = json!({"a":"妹","b":"妹妹"});
        assert!(!output(&both, &json!({"a":" "}), None));
        assert!(!output(&both, &json!({"a":"妹","discard":true}), None));
        assert!(output(&both, &draft, None));
        assert!(!output(&both, &draft, Some(&draft)));
        assert!(output(&both, &done, Some(&draft)));
        assert!(!output(&json!({"sourceOnly":true}), &done, Some(&draft)));
        assert!(!output(&json!({"translationOnly":true}), &draft, None));
        assert!(output(&json!({"translationOnly":true}), &done, Some(&draft)));
    }

    #[test]
    fn overlay_idle_uses_absolute_silence_deadlines() {
        let cfg = serde_json::json!({});
        assert_eq!(super::idle_schedule(&cfg, 0), (false,false,Some(30000)));
        assert_eq!(super::idle_schedule(&cfg, 29999), (false,false,Some(1)));
        assert_eq!(super::idle_schedule(&cfg, 30000), (true,false,Some(30000)));
        assert_eq!(super::idle_schedule(&cfg, 41110), (true,false,Some(18890)));
        assert_eq!(super::idle_schedule(&cfg, 60000), (false,true,None));
        let cfg = serde_json::json!({"idleDimSec":0,"idleHideSec":45});
        assert_eq!(super::idle_schedule(&cfg, 32000), (false,false,Some(13000)));
        let cfg = serde_json::json!({"idleDimSec":15,"idleHideSec":0});
        assert_eq!(super::idle_schedule(&cfg, 75000), (true,false,None));
        let cfg = serde_json::json!({"idleDimSec":0,"idleHideSec":0});
        assert_eq!(super::idle_schedule(&cfg, 0), (false,false,None));
    }

    #[test]
    fn official_help_pages_stay_allowlisted_https() {
        for key in [
            "driver",
            "cublas",
            "cuda",
            "vc",
            "cookiesChrome",
            "cookiesFirefox",
            "cookiesGithub",
            "repository",
            "credits",
        ] {
            let url = official_page(key).expect("expected allowlisted URL");
            assert!(url.starts_with("https://"), "non-HTTPS URL for {key}");
        }
        assert!(official_page("javascript:alert(1)").is_none());
        assert!(official_page("").is_none());
    }
}
