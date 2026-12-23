//! Custom DPI-aware layered popup menu unified with YiFuIF's visual design.
//! Uses 2x supersampled anti-aliased rendering with per-pixel alpha and zero OS shadow ghosting.
use crate::{wide, WAKE};
use std::{
    cell::RefCell,
    mem::size_of,
    ptr::null_mut,
    sync::Once,
    time::{Duration, Instant},
};
use windows_sys::{
    core::w,
    Win32::{
        Foundation::*,
        Graphics::Gdi::*,
        System::LibraryLoader::GetModuleHandleW,
        UI::{
            HiDpi::GetDpiForWindow,
            Input::KeyboardAndMouse::{
                GetAsyncKeyState, TrackMouseEvent, TME_LEAVE, TRACKMOUSEEVENT, VK_DOWN, VK_END,
                VK_ESCAPE, VK_HOME, VK_LBUTTON, VK_RBUTTON, VK_RETURN, VK_SPACE, VK_UP,
            },
            WindowsAndMessaging::*,
        },
    },
};

const WM_MOUSELEAVE_MSG: u32 = 0x02A3;
const ANIM_TIMER: usize = 91;
const WATCH_TIMER: usize = 92;
const ANIM_MS: u32 = 100;
const TRAY_DEBOUNCE_MS: u64 = 180;

// Exact YiFuIF palette matching ui/style.css (:root)
const CARD_BG: u32 = 0xffffff;
const CARD_BORDER: u32 = 0xc2d8f2;
const SHADOW_RGB: u32 = 0x123664;
const INK: u32 = 0x192f50;
const ICON_NORMAL: u32 = 0x3b679b;
const TEAL: u32 = 0x2064bb;
const HOVER_TEXT: u32 = 0x164c94;
const HOVER_BG: u32 = 0xe6f1ff;
const HOVER_BORDER: u32 = 0xc5dffb;
const PRESS_BG: u32 = 0xd4e8ff;
const PRESS_BORDER: u32 = 0x9ec5f4;
const DANGER_TEXT: u32 = 0x4b5c72;
const DANGER_ICON: u32 = 0x9e4b56;
const DANGER_HOVER_BG: u32 = 0xfff0f2;
const DANGER_HOVER_BORDER: u32 = 0xf2c5cc;
const DANGER_PRESS_BG: u32 = 0xfde0e4;
const DANGER_RED: u32 = 0xb92935;
const DISABLED_TEXT: u32 = 0x9cb0c5;
const SEPARATOR_COLOR: u32 = 0xe1ecf8;

#[derive(Clone)]
pub struct Item {
    pub id: usize,
    pub icon: &'static str,
    pub label: String,
    pub checked: bool,
    pub disabled: bool,
    pub danger: bool,
    pub separator: bool,
}

impl Item {
    pub fn action(id: usize, icon: &'static str, label: &str) -> Self {
        Self {
            id,
            icon,
            label: label.to_owned(),
            checked: false,
            disabled: false,
            danger: false,
            separator: false,
        }
    }
    pub fn separator() -> Self {
        Self {
            id: 0,
            icon: "",
            label: String::new(),
            checked: false,
            disabled: true,
            danger: false,
            separator: true,
        }
    }
    pub fn checked(mut self, value: bool) -> Self {
        self.checked = value;
        self
    }
    pub fn disabled(mut self, value: bool) -> Self {
        self.disabled = value;
        self
    }
    pub fn danger(mut self) -> Self {
        self.danger = true;
        self
    }
    fn interactive(&self) -> bool {
        !self.separator && !self.disabled
    }
}

struct RowBox {
    top: i32,
    bottom: i32,
}

struct Surface {
    dc: HDC,
    bitmap: HBITMAP,
    old: HGDIOBJ,
    size: SIZE,
}

impl Drop for Surface {
    fn drop(&mut self) {
        unsafe {
            if !self.dc.is_null() {
                SelectObject(self.dc, self.old);
                DeleteObject(self.bitmap);
                DeleteDC(self.dc);
            }
        }
    }
}

struct State {
    hwnd: HWND,
    owner: HWND,
    open: bool,
    from_tray: bool,
    last_from_tray: bool,
    closed_at: Option<Instant>,
    locale: usize,
    scale: f32,
    pad: i32,
    card_w: i32,
    card_h: i32,
    icon_end: i32,
    check_start: i32,
    dst: POINT,
    slide_dy: i32,
    anim_start: Option<Instant>,
    items: Vec<Item>,
    rows: Vec<RowBox>,
    hovered: Option<usize>,
    pressed: Option<usize>,
    tracking: bool,
    surface: Option<Surface>,
}

thread_local! {
    static STATE: RefCell<Option<State>> = const { RefCell::new(None) };
}

fn over(bg: u32, fg: u32, alpha: u32) -> u32 {
    if alpha == 0 {
        return bg;
    }
    let inv = 255 - alpha;
    let chan = |n: u32| ((((bg >> n) & 255) * inv + ((fg >> n) & 255) * alpha + 127) / 255) << n;
    chan(0) | chan(8) | chan(16) | ((alpha + (bg >> 24) * inv / 255) << 24)
}

fn mix_rgb(a: u32, b: u32, t: f32) -> u32 {
    let k = (t.clamp(0.0, 1.0) * 255.0).round() as u32;
    let inv = 255 - k;
    let ch = |n: u32| ((((a >> n) & 255) * inv + ((b >> n) & 255) * k + 127) / 255) << n;
    ch(0) | ch(8) | ch(16)
}

fn sd_round_rect(x: f32, y: f32, hw: f32, hh: f32, r: f32) -> f32 {
    let qx = x.abs() - (hw - r);
    let qy = y.abs() - (hh - r);
    qx.max(0.0).hypot(qy.max(0.0)) + qx.max(qy).min(0.0) - r
}

unsafe fn motion_enabled() -> bool {
    let mut enabled: i32 = 1;
    SystemParametersInfoW(
        SPI_GETCLIENTAREAANIMATION,
        0,
        (&mut enabled as *mut i32).cast(),
        0,
    );
    enabled != 0
}

unsafe fn make_font(face: &str, px: i32, weight: i32) -> HFONT {
    CreateFontW(
        -px,
        0,
        0,
        0,
        weight,
        0,
        0,
        0,
        DEFAULT_CHARSET as _,
        OUT_TT_ONLY_PRECIS as _,
        0,
        ANTIALIASED_QUALITY as _,
        0,
        wide(face).as_ptr(),
    )
}

fn reduce_mask(src: &[u32], dst: &mut [u32], w: usize) {
    for (rows, out) in src.chunks_exact(w * 4).zip(dst.chunks_exact_mut(w)) {
        let (a, b) = rows.split_at(w * 2);
        for ((a, b), v) in a.chunks_exact(2).zip(b.chunks_exact(2)).zip(out) {
            *v = ((a[0] & 255) + (a[1] & 255) + (b[0] & 255) + (b[1] & 255) + 2) / 4;
        }
    }
}

impl State {
    fn px(&self, n: f32) -> i32 {
        (n * self.scale).round() as i32
    }

    fn hit_test(&self, x: i32, y: i32) -> Option<usize> {
        let cx = x - self.pad;
        let cy = y - self.pad;
        let inset = self.px(6.0);
        if cx < inset || cx >= self.card_w - inset {
            return None;
        }
        for (i, row) in self.rows.iter().enumerate() {
            if cy >= row.top && cy < row.bottom && self.items[i].interactive() {
                return Some(i);
            }
        }
        None
    }

    fn current_anim(&self) -> (i32, u8, bool) {
        let Some(start) = self.anim_start else {
            return (self.dst.y, 255, true);
        };
        let elapsed = start.elapsed().as_millis() as f32;
        let t = (elapsed / ANIM_MS as f32).clamp(0.0, 1.0);
        let ease = 1.0 - (1.0 - t).powi(3);
        let y = self.dst.y + ((self.slide_dy as f32) * (1.0 - ease)).round() as i32;
        let alpha = (115.0 + 140.0 * ease).round().clamp(0.0, 255.0) as u8;
        (y, alpha, t >= 1.0)
    }

    unsafe fn present(&self, y: i32, alpha: u8) {
        let Some(surface) = self.surface.as_ref() else {
            return;
        };
        let dst = POINT { x: self.dst.x, y };
        let blend = BLENDFUNCTION {
            BlendOp: AC_SRC_OVER as _,
            BlendFlags: 0,
            SourceConstantAlpha: alpha,
            AlphaFormat: AC_SRC_ALPHA as _,
        };
        UpdateLayeredWindow(
            self.hwnd,
            null_mut(),
            &dst,
            &surface.size,
            surface.dc,
            &POINT::default(),
            0,
            &blend,
            ULW_ALPHA,
        );
    }

    unsafe fn redraw(&mut self) {
        let w = self.card_w + self.pad * 2;
        let h = self.card_h + self.pad * 2;
        if w <= 0 || h <= 0 {
            return;
        }
        let dc = CreateCompatibleDC(null_mut());
        if dc.is_null() {
            return;
        }
        let info = BITMAPINFO {
            bmiHeader: BITMAPINFOHEADER {
                biSize: size_of::<BITMAPINFOHEADER>() as _,
                biWidth: w,
                biHeight: -h,
                biPlanes: 1,
                biBitCount: 32,
                ..Default::default()
            },
            ..Default::default()
        };
        let mut ptr = null_mut();
        let bmp = CreateDIBSection(dc, &info, DIB_RGB_COLORS, &mut ptr, null_mut(), 0);
        if bmp.is_null() {
            DeleteDC(dc);
            return;
        }
        let old = SelectObject(dc, bmp);
        let buf = std::slice::from_raw_parts_mut(ptr.cast::<u32>(), (w * h) as usize);
        buf.fill(0);

        // 1. Render card background, crisp anti-aliased border, and single-pass soft ambient shadow.
        let pad_f = self.pad as f32;
        let cw_f = self.card_w as f32;
        let ch_f = self.card_h as f32;
        let cx_mid = pad_f + cw_f * 0.5;
        let cy_mid = pad_f + ch_f * 0.5;
        let hw = cw_f * 0.5;
        let hh = ch_f * 0.5;
        let radius = (13.0 * self.scale).min(hw).min(hh);
        let shadow_dy = 3.5 * self.scale;
        let shadow_blur = (self.pad as f32 - 1.0).max(4.0);

        for y in 0..h {
            let py = y as f32 + 0.5 - cy_mid;
            let row = &mut buf[(y * w) as usize..((y + 1) * w) as usize];
            for x in 0..w {
                let px = x as f32 + 0.5 - cx_mid;
                let d_card = sd_round_rect(px, py, hw, hh, radius);
                let mut pixel = 0u32;
                if d_card > -1.0 {
                    let d_shadow = sd_round_rect(px, py - shadow_dy, hw - 0.5, hh - 0.5, radius);
                    if d_shadow < shadow_blur {
                        let t = (1.0 - d_shadow.max(0.0) / shadow_blur).clamp(0.0, 1.0);
                        let sa = (44.0 * t * t * t).round() as u32;
                        pixel = over(0, SHADOW_RGB, sa);
                    }
                }
                if d_card < 0.75 {
                    let edge_cov = (0.5 - d_card).clamp(0.0, 1.0);
                    let border_mix = ((d_card + 1.15) / 1.15).clamp(0.0, 1.0);
                    let surface_rgb = mix_rgb(CARD_BG, CARD_BORDER, border_mix);
                    let a = (edge_cov * 253.0).round() as u32;
                    pixel = over(pixel, surface_rgb, a);
                }
                row[x as usize] = pixel;
            }
        }

        // 2. Render hover / pressed rounded pill and crisp horizontal separators.
        let pill_inset = self.px(6.0);
        let pill_r = 9.0 * self.scale;
        for (i, item) in self.items.iter().enumerate() {
            let rb = &self.rows[i];
            if item.separator {
                let sy = self.pad + (rb.top + rb.bottom) / 2;
                let sep_inset = self.px(12.0);
                let x0 = (self.pad + sep_inset).max(0);
                let x1 = (self.pad + self.card_w - sep_inset).min(w);
                if sy >= 0 && sy < h && x0 < x1 {
                    let line = &mut buf[(sy * w) as usize..((sy + 1) * w) as usize];
                    for px in &mut line[x0 as usize..x1 as usize] {
                        *px = over(*px, SEPARATOR_COLOR, 255);
                    }
                }
                continue;
            }
            let is_pressed = self.pressed == Some(i);
            let is_hovered = self.hovered == Some(i);
            if !item.interactive() || (!is_hovered && !is_pressed) {
                continue;
            }
            let (fill_rgb, border_rgb) = if item.danger {
                if is_pressed {
                    (DANGER_PRESS_BG, DANGER_HOVER_BORDER)
                } else {
                    (DANGER_HOVER_BG, DANGER_HOVER_BORDER)
                }
            } else if is_pressed {
                (PRESS_BG, PRESS_BORDER)
            } else {
                (HOVER_BG, HOVER_BORDER)
            };
            let px0 = self.pad + pill_inset;
            let px1 = self.pad + self.card_w - pill_inset;
            let py0 = self.pad + rb.top;
            let py1 = self.pad + rb.bottom;
            let phw = (px1 - px0) as f32 * 0.5;
            let phh = (py1 - py0) as f32 * 0.5;
            let pcx = px0 as f32 + phw;
            let pcy = py0 as f32 + phh;
            for y in py0.max(0)..py1.min(h) {
                let dy = y as f32 + 0.5 - pcy;
                let row = &mut buf[(y * w) as usize..((y + 1) * w) as usize];
                for x in px0.max(0)..px1.min(w) {
                    let dx = x as f32 + 0.5 - pcx;
                    let d = sd_round_rect(dx, dy, phw, phh, pill_r);
                    if d < 0.75 {
                        let edge_cov = (0.5 - d).clamp(0.0, 1.0);
                        let border_mix = ((d + 1.0) / 1.0).clamp(0.0, 1.0) * 0.85;
                        let pill_rgb = mix_rgb(fill_rgb, border_rgb, border_mix);
                        let cov = (edge_cov * 255.0).round() as u32;
                        row[x as usize] = over(row[x as usize], pill_rgb, cov);
                    }
                }
            }
        }

        // 3. Rasterise icons, labels and checkmarks onto a 2x supersampled mask for razor-sharp text.
        let cw = self.card_w;
        let ch = self.card_h;
        let hi_info = BITMAPINFO {
            bmiHeader: BITMAPINFOHEADER {
                biSize: size_of::<BITMAPINFOHEADER>() as _,
                biWidth: cw * 2,
                biHeight: -ch * 2,
                biPlanes: 1,
                biBitCount: 32,
                ..Default::default()
            },
            ..Default::default()
        };
        let mut mask_ptr = null_mut();
        let mask_dc = CreateCompatibleDC(null_mut());
        let mask_bmp = if !mask_dc.is_null() {
            CreateDIBSection(mask_dc, &hi_info, DIB_RGB_COLORS, &mut mask_ptr, null_mut(), 0)
        } else {
            null_mut()
        };
        if !mask_bmp.is_null() {
            let old_mask = SelectObject(mask_dc, mask_bmp);
            std::ptr::write_bytes(mask_ptr.cast::<u32>(), 0, (cw * ch * 4) as usize);
            SetBkMode(mask_dc, TRANSPARENT as _);
            SetTextColor(mask_dc, 0xffffff);

            let face = ["Microsoft YaHei UI", "Segoe UI", "Yu Gothic UI"][self.locale.min(2)];
            let icon_font = make_font("Segoe MDL2 Assets", self.px(15.0) * 2, 400);
            let check_font = make_font("Segoe MDL2 Assets", self.px(13.0) * 2, 700);
            let regular_font = make_font(face, self.px(13.5) * 2, 500);
            let strong_font = make_font(face, self.px(13.5) * 2, 600);

            let icon_x = self.px(16.0) * 2;
            let label_x = self.px(42.0) * 2;
            let label_r = (self.check_start - self.px(6.0)) * 2;
            let check_l = self.check_start * 2;
            let check_r = (self.card_w - self.px(14.0)) * 2;

            for (i, item) in self.items.iter().enumerate() {
                if item.separator {
                    continue;
                }
                let rb = &self.rows[i];
                let top2 = rb.top * 2;
                let bot2 = rb.bottom * 2;
                if !item.icon.is_empty() {
                    SelectObject(mask_dc, icon_font);
                    let mut r = RECT {
                        left: icon_x,
                        top: top2,
                        right: label_x - self.px(4.0) * 2,
                        bottom: bot2,
                    };
                    DrawTextW(
                        mask_dc,
                        wide(item.icon).as_ptr(),
                        -1,
                        &mut r,
                        DT_SINGLELINE | DT_NOPREFIX | DT_VCENTER | DT_CENTER,
                    );
                }
                SelectObject(
                    mask_dc,
                    if item.checked {
                        strong_font
                    } else {
                        regular_font
                    },
                );
                let mut r = RECT {
                    left: label_x,
                    top: top2,
                    right: label_r,
                    bottom: bot2,
                };
                DrawTextW(
                    mask_dc,
                    wide(&item.label).as_ptr(),
                    -1,
                    &mut r,
                    DT_SINGLELINE | DT_NOPREFIX | DT_VCENTER | DT_END_ELLIPSIS,
                );
                if item.checked {
                    SelectObject(mask_dc, check_font);
                    let mut cr = RECT {
                        left: check_l,
                        top: top2,
                        right: check_r,
                        bottom: bot2,
                    };
                    DrawTextW(
                        mask_dc,
                        wide("\u{e73e}").as_ptr(),
                        -1,
                        &mut cr,
                        DT_SINGLELINE | DT_NOPREFIX | DT_VCENTER | DT_CENTER,
                    );
                }
            }
            GdiFlush();
            SelectObject(mask_dc, old_mask);
            DeleteObject(icon_font);
            DeleteObject(check_font);
            DeleteObject(regular_font);
            DeleteObject(strong_font);

            let hi = std::slice::from_raw_parts(mask_ptr.cast::<u32>(), (cw * ch * 4) as usize);
            let mut cov = vec![0u32; (cw * ch) as usize];
            reduce_mask(hi, &mut cov, cw as usize);
            DeleteObject(mask_bmp);
            DeleteDC(mask_dc);

            for (i, item) in self.items.iter().enumerate() {
                if item.separator {
                    continue;
                }
                let rb = &self.rows[i];
                let hot = self.hovered == Some(i) || self.pressed == Some(i);
                let (icon_rgb, text_rgb, check_rgb) = if item.disabled {
                    (DISABLED_TEXT, DISABLED_TEXT, DISABLED_TEXT)
                } else if item.danger {
                    if hot {
                        (DANGER_RED, DANGER_RED, DANGER_RED)
                    } else {
                        (DANGER_ICON, DANGER_TEXT, DANGER_RED)
                    }
                } else if hot {
                    (TEAL, HOVER_TEXT, TEAL)
                } else if item.checked {
                    (TEAL, INK, TEAL)
                } else {
                    (ICON_NORMAL, INK, TEAL)
                };
                for cy in rb.top.max(0)..rb.bottom.min(ch) {
                    let src_row = &cov[(cy * cw) as usize..((cy + 1) * cw) as usize];
                    let dst_row = &mut buf[((cy + self.pad) * w) as usize
                        ..((cy + self.pad + 1) * w) as usize];
                    for cx in 0..cw {
                        let a = src_row[cx as usize];
                        if a == 0 {
                            continue;
                        }
                        let fg = if cx < self.icon_end {
                            icon_rgb
                        } else if cx >= self.check_start {
                            check_rgb
                        } else {
                            text_rgb
                        };
                        let dx = (cx + self.pad) as usize;
                        dst_row[dx] = over(dst_row[dx], fg, a);
                    }
                }
            }
        } else if !mask_dc.is_null() {
            DeleteDC(mask_dc);
        }

        self.surface = Some(Surface {
            dc,
            bitmap: bmp,
            old,
            size: SIZE { cx: w, cy: h },
        });
        let (y, alpha, _) = self.current_anim();
        self.present(y, alpha);
    }

    fn step_hover(&mut self, dir: i32) {
        let interactive: Vec<usize> = self
            .items
            .iter()
            .enumerate()
            .filter_map(|(i, it)| it.interactive().then_some(i))
            .collect();
        if interactive.is_empty() {
            return;
        }
        let next = match self.hovered.and_then(|cur| interactive.iter().position(|&x| x == cur)) {
            Some(pos) => {
                let len = interactive.len() as isize;
                interactive[((pos as isize + dir as isize).rem_euclid(len)) as usize]
            }
            None => {
                if dir < 0 {
                    *interactive.last().unwrap()
                } else {
                    interactive[0]
                }
            }
        };
        self.hovered = Some(next);
    }
}

/// Close the popup safely: update & drop the RefCell borrow BEFORE calling ShowWindow/KillTimer,
/// because ShowWindow(SW_HIDE) synchronously dispatches WM_ACTIVATE(WA_INACTIVE) & WM_KILLFOCUS
/// back into menu_proc on the same stack frame.
unsafe fn close_menu(record_debounce: bool) {
    let hwnd = STATE.with(|cell| {
        let Ok(mut borrow) = cell.try_borrow_mut() else {
            return null_mut();
        };
        let Some(s) = borrow.as_mut() else {
            return null_mut();
        };
        if !s.open {
            return null_mut();
        }
        s.open = false;
        s.anim_start = None;
        s.hovered = None;
        s.pressed = None;
        s.tracking = false;
        s.surface = None;
        if record_debounce {
            s.last_from_tray = s.from_tray;
            s.closed_at = Some(Instant::now());
        } else {
            s.closed_at = None;
        }
        s.hwnd
    });
    if !hwnd.is_null() {
        KillTimer(hwnd, ANIM_TIMER);
        KillTimer(hwnd, WATCH_TIMER);
        ShowWindow(hwnd, SW_HIDE);
    }
}

unsafe fn redraw_menu() {
    STATE.with(|cell| {
        if let Ok(mut borrow) = cell.try_borrow_mut() {
            if let Some(s) = borrow.as_mut() {
                if s.open {
                    s.redraw();
                }
            }
        }
    });
}

unsafe extern "system" fn menu_proc(hwnd: HWND, msg: u32, wp: WPARAM, lp: LPARAM) -> LRESULT {
    match msg {
        WM_ERASEBKGND => 1,
        WM_TIMER if wp == ANIM_TIMER => {
            let kill = STATE.with(|cell| {
                let Ok(mut borrow) = cell.try_borrow_mut() else {
                    return false;
                };
                let Some(s) = borrow.as_mut() else {
                    return true;
                };
                if !s.open {
                    return true;
                }
                let (y, alpha, done) = s.current_anim();
                s.present(y, alpha);
                if done {
                    s.anim_start = None;
                }
                done
            });
            if kill {
                KillTimer(hwnd, ANIM_TIMER);
            }
            0
        }
        WM_TIMER if wp == WATCH_TIMER => {
            enum WatchAction {
                None,
                Kill,
                Close(bool),
            }
            let action = STATE.with(|cell| {
                let Ok(borrow) = cell.try_borrow() else {
                    return WatchAction::None;
                };
                let Some(s) = borrow.as_ref() else {
                    return WatchAction::Kill;
                };
                if !s.open || GetForegroundWindow() == hwnd {
                    return WatchAction::Kill;
                }
                if GetAsyncKeyState(VK_ESCAPE as i32) < 0 {
                    return WatchAction::Close(false);
                }
                let down = GetAsyncKeyState(VK_LBUTTON as i32) < 0
                    || GetAsyncKeyState(VK_RBUTTON as i32) < 0;
                if down {
                    let mut p = POINT::default();
                    if GetCursorPos(&mut p) != 0 {
                        let cx = p.x - s.dst.x - s.pad;
                        let cy = p.y - s.dst.y - s.pad;
                        if cx < 0 || cy < 0 || cx >= s.card_w || cy >= s.card_h {
                            return WatchAction::Close(true);
                        }
                    }
                }
                WatchAction::None
            });
            match action {
                WatchAction::None => {}
                WatchAction::Kill => {
                    KillTimer(hwnd, WATCH_TIMER);
                }
                WatchAction::Close(debounce) => close_menu(debounce),
            }
            0
        }
        WM_MOUSEMOVE => {
            let x = lp as i16 as i32;
            let y = (lp >> 16) as i16 as i32;
            let (need_track, need_redraw) = STATE.with(|cell| {
                let Ok(mut borrow) = cell.try_borrow_mut() else {
                    return (false, false);
                };
                let Some(s) = borrow.as_mut() else {
                    return (false, false);
                };
                if !s.open {
                    return (false, false);
                }
                let need_track = !s.tracking;
                let hit = s.hit_test(x, y);
                let changed = hit != s.hovered;
                if changed {
                    s.hovered = hit;
                }
                (need_track, changed)
            });
            if need_track {
                let mut track = TRACKMOUSEEVENT {
                    cbSize: size_of::<TRACKMOUSEEVENT>() as u32,
                    dwFlags: TME_LEAVE,
                    hwndTrack: hwnd,
                    dwHoverTime: 0,
                };
                if TrackMouseEvent(&mut track) != 0 {
                    STATE.with(|cell| {
                        if let Ok(mut borrow) = cell.try_borrow_mut() {
                            if let Some(s) = borrow.as_mut() {
                                s.tracking = true;
                            }
                        }
                    });
                }
            }
            if need_redraw {
                redraw_menu();
            }
            0
        }
        WM_MOUSELEAVE_MSG => {
            let need_redraw = STATE.with(|cell| {
                let Ok(mut borrow) = cell.try_borrow_mut() else {
                    return false;
                };
                let Some(s) = borrow.as_mut() else {
                    return false;
                };
                s.tracking = false;
                if s.hovered.is_some() || s.pressed.is_some() {
                    s.hovered = None;
                    s.pressed = None;
                    return s.open;
                }
                false
            });
            if need_redraw {
                redraw_menu();
            }
            0
        }
        WM_SETCURSOR => {
            let hand = STATE.with(|cell| {
                cell.try_borrow()
                    .ok()
                    .and_then(|b| b.as_ref().map(|s| s.open && s.hovered.is_some()))
                    .unwrap_or(false)
            });
            SetCursor(LoadCursorW(
                null_mut(),
                if hand { IDC_HAND } else { IDC_ARROW },
            ));
            1
        }
        WM_LBUTTONDOWN => {
            let x = lp as i16 as i32;
            let y = (lp >> 16) as i16 as i32;
            let need_redraw = STATE.with(|cell| {
                let Ok(mut borrow) = cell.try_borrow_mut() else {
                    return false;
                };
                let Some(s) = borrow.as_mut() else {
                    return false;
                };
                if !s.open {
                    return false;
                }
                let hit = s.hit_test(x, y);
                if hit != s.pressed || hit != s.hovered {
                    s.hovered = hit;
                    s.pressed = hit;
                    return true;
                }
                false
            });
            if need_redraw {
                redraw_menu();
            }
            0
        }
        WM_LBUTTONUP => {
            let x = lp as i16 as i32;
            let y = (lp >> 16) as i16 as i32;
            let (chosen, need_redraw) = STATE.with(|cell| {
                let Ok(mut borrow) = cell.try_borrow_mut() else {
                    return (None, false);
                };
                let Some(s) = borrow.as_mut() else {
                    return (None, false);
                };
                if !s.open {
                    return (None, false);
                }
                let hit = s.hit_test(x, y);
                if let Some(i) = hit.filter(|&i| s.pressed == Some(i)) {
                    return (Some((s.owner, s.items[i].id)), false);
                }
                if s.pressed.is_some() {
                    s.pressed = None;
                    return (None, true);
                }
                (None, false)
            });
            if let Some((owner, id)) = chosen {
                close_menu(false);
                PostMessageW(owner, WAKE, id, 0);
            } else if need_redraw {
                redraw_menu();
            }
            0
        }
        WM_KEYDOWN => {
            enum KeyAction {
                None,
                Close,
                Redraw,
                Activate(HWND, usize),
            }
            let vk = wp as u16;
            let action = STATE.with(|cell| {
                let Ok(mut borrow) = cell.try_borrow_mut() else {
                    return KeyAction::None;
                };
                let Some(s) = borrow.as_mut() else {
                    return KeyAction::None;
                };
                if !s.open {
                    return KeyAction::None;
                }
                match vk {
                    VK_ESCAPE => KeyAction::Close,
                    VK_DOWN => {
                        s.step_hover(1);
                        KeyAction::Redraw
                    }
                    VK_UP => {
                        s.step_hover(-1);
                        KeyAction::Redraw
                    }
                    VK_HOME => {
                        s.hovered = s.items.iter().position(|it| it.interactive());
                        KeyAction::Redraw
                    }
                    VK_END => {
                        s.hovered = s.items.iter().rposition(|it| it.interactive());
                        KeyAction::Redraw
                    }
                    VK_RETURN | VK_SPACE => {
                        if let Some(i) = s.hovered.filter(|&i| s.items[i].interactive()) {
                            KeyAction::Activate(s.owner, s.items[i].id)
                        } else {
                            KeyAction::None
                        }
                    }
                    _ => KeyAction::None,
                }
            });
            match action {
                KeyAction::None => {}
                KeyAction::Close => close_menu(false),
                KeyAction::Redraw => redraw_menu(),
                KeyAction::Activate(owner, id) => {
                    close_menu(false);
                    PostMessageW(owner, WAKE, id, 0);
                }
            }
            0
        }
        WM_ACTIVATE if (wp as u32 & 0xffff) == WA_INACTIVE => {
            close_menu(true);
            0
        }
        WM_KILLFOCUS | WM_CANCELMODE => {
            close_menu(true);
            0
        }
        WM_CLOSE => 0,
        _ => DefWindowProcW(hwnd, msg, wp, lp),
    }
}

pub struct PopupMenu {
    hwnd: HWND,
}

impl PopupMenu {
    pub unsafe fn new(owner: HWND) -> Self {
        static REGISTER: Once = Once::new();
        let module = GetModuleHandleW(null_mut());
        let class = w!("YiFuIF.Menu");
        REGISTER.call_once(|| {
            let wc = WNDCLASSEXW {
                cbSize: size_of::<WNDCLASSEXW>() as u32,
                lpfnWndProc: Some(menu_proc),
                hInstance: module,
                hCursor: LoadCursorW(null_mut(), IDC_ARROW),
                lpszClassName: class,
                ..Default::default()
            };
            RegisterClassExW(&wc);
        });
        // No CS_DROPSHADOW: shadow is drawn cleanly inside our own premultiplied alpha buffer,
        // preventing OS fade-out ghosting over layered/WebView windows.
        let hwnd = CreateWindowExW(
            WS_EX_LAYERED | WS_EX_TOOLWINDOW | WS_EX_TOPMOST,
            class,
            w!(""),
            WS_POPUP,
            0,
            0,
            1,
            1,
            null_mut(),
            null_mut(),
            module,
            null_mut(),
        );
        STATE.with(|cell| {
            if let Ok(mut borrow) = cell.try_borrow_mut() {
                *borrow = Some(State {
                    hwnd,
                    owner,
                    open: false,
                    from_tray: false,
                    last_from_tray: false,
                    closed_at: None,
                    locale: 0,
                    scale: 1.0,
                    pad: 14,
                    card_w: 200,
                    card_h: 120,
                    icon_end: 38,
                    check_start: 168,
                    dst: POINT::default(),
                    slide_dy: 0,
                    anim_start: None,
                    items: Vec::new(),
                    rows: Vec::new(),
                    hovered: None,
                    pressed: None,
                    tracking: false,
                    surface: None,
                });
            }
        });
        Self { hwnd }
    }

    pub fn is_open(&self) -> bool {
        STATE.with(|cell| {
            cell.try_borrow()
                .ok()
                .and_then(|b| b.as_ref().map(|s| s.open))
                .unwrap_or(false)
        })
    }

    pub unsafe fn open(&self, items: Vec<Item>, locale: usize, from_tray: bool) {
        if self.hwnd.is_null() || items.is_empty() {
            return;
        }
        let mut cursor = POINT::default();
        GetCursorPos(&mut cursor);

        // Toggle closed cleanly if the user re-clicked the tray icon while open or just dismissed.
        enum PreOpen {
            Skip,
            CloseAndSkip,
            CloseAndOpen,
            Open,
        }
        let pre = STATE.with(|cell| {
            let Ok(mut borrow) = cell.try_borrow_mut() else {
                return PreOpen::Skip;
            };
            let Some(s) = borrow.as_mut() else {
                return PreOpen::Skip;
            };
            if from_tray && s.open && s.from_tray {
                return PreOpen::CloseAndSkip;
            }
            if from_tray
                && s.last_from_tray
                && s.closed_at
                    .is_some_and(|t| t.elapsed() < Duration::from_millis(TRAY_DEBOUNCE_MS))
            {
                s.closed_at = None;
                return PreOpen::Skip;
            }
            if s.open {
                PreOpen::CloseAndOpen
            } else {
                PreOpen::Open
            }
        });
        match pre {
            PreOpen::Skip => return,
            PreOpen::CloseAndSkip => {
                close_menu(false);
                return;
            }
            PreOpen::CloseAndOpen => close_menu(false),
            PreOpen::Open => {}
        }

        // Place hidden window on cursor's monitor first so GetDpiForWindow returns exact monitor DPI.
        SetWindowPos(
            self.hwnd,
            HWND_TOPMOST,
            cursor.x,
            cursor.y,
            1,
            1,
            SWP_NOACTIVATE | SWP_NOREDRAW,
        );
        let scale = GetDpiForWindow(self.hwnd).max(96) as f32 / 96.0;
        let px = |n: f32| (n * scale).round() as i32;

        // Measure widest item label accurately for zh / en / ja.
        let face = ["Microsoft YaHei UI", "Segoe UI", "Yu Gothic UI"][locale.min(2)];
        let mut max_text = px(108.0);
        let measure_dc = CreateCompatibleDC(null_mut());
        if !measure_dc.is_null() {
            let f = make_font(face, px(13.5), 600);
            let old = SelectObject(measure_dc, f);
            for item in &items {
                if item.separator {
                    continue;
                }
                let chars = wide(&item.label);
                let mut sz = SIZE::default();
                GetTextExtentPoint32W(measure_dc, chars.as_ptr(), (chars.len() - 1) as _, &mut sz);
                max_text = max_text.max(sz.cx);
            }
            SelectObject(measure_dc, old);
            DeleteObject(f);
            DeleteDC(measure_dc);
        }

        let card_pad_y = px(6.0);
        let row_h = px(36.0);
        let sep_h = px(11.0);
        let row_gap = px(2.0);
        let mut y = card_pad_y;
        let mut rows = Vec::with_capacity(items.len());
        for (i, item) in items.iter().enumerate() {
            let h = if item.separator { sep_h } else { row_h };
            rows.push(RowBox { top: y, bottom: y + h });
            y += h;
            if i + 1 < items.len() && !item.separator && !items[i + 1].separator {
                y += row_gap;
            }
        }
        let card_h = y + card_pad_y;
        let card_w = (px(42.0) + max_text + px(42.0)).clamp(px(184.0), px(310.0));
        let pad = px(14.0);
        let icon_end = px(38.0);
        let check_start = card_w - px(34.0);

        // Compute monitor work area so the menu never clips off-screen or overlaps the taskbar.
        let mut mi = MONITORINFO {
            cbSize: size_of::<MONITORINFO>() as u32,
            ..Default::default()
        };
        GetMonitorInfoW(MonitorFromPoint(cursor, MONITOR_DEFAULTTONEAREST), &mut mi);
        let work = mi.rcWork;
        let margin = px(8.0);

        let mut card_x = cursor.x;
        let mut card_y = cursor.y;
        let mut open_up = false;

        if from_tray {
            // Tray icon sits along taskbar; prefer opening upward cleanly above work area edge.
            if cursor.y >= (work.top + work.bottom) / 2 {
                card_y = (cursor.y - card_h - px(6.0)).min(work.bottom - card_h - margin);
                open_up = true;
            } else {
                card_y = (cursor.y + px(6.0)).max(work.top + margin);
            }
            if card_x + card_w > work.right - margin {
                card_x = work.right - card_w - margin;
            }
        } else {
            if card_x + card_w > work.right - margin {
                card_x = cursor.x - card_w;
            }
            if card_y + card_h > work.bottom - margin {
                card_y = cursor.y - card_h;
                open_up = true;
            }
        }
        card_x = card_x.clamp(work.left + margin, (work.right - card_w - margin).max(work.left));
        card_y = card_y.clamp(work.top + margin, (work.bottom - card_h - margin).max(work.top));

        let dst = POINT {
            x: card_x - pad,
            y: card_y - pad,
        };
        let animate = motion_enabled();
        let slide_dy = if animate {
            if open_up { px(5.0) } else { -px(5.0) }
        } else {
            0
        };

        STATE.with(|cell| {
            let Ok(mut borrow) = cell.try_borrow_mut() else {
                return;
            };
            let Some(s) = borrow.as_mut() else { return };
            s.open = true;
            s.from_tray = from_tray;
            s.locale = locale;
            s.scale = scale;
            s.pad = pad;
            s.card_w = card_w;
            s.card_h = card_h;
            s.icon_end = icon_end;
            s.check_start = check_start;
            s.dst = dst;
            s.slide_dy = slide_dy;
            s.anim_start = animate.then(Instant::now);
            s.items = items;
            s.rows = rows;
            s.hovered = None;
            s.pressed = None;
            s.tracking = false;
            s.redraw();
        });

        ShowWindow(self.hwnd, SW_SHOW);
        SetForegroundWindow(self.hwnd);
        SetWindowPos(
            self.hwnd,
            HWND_TOPMOST,
            0,
            0,
            0,
            0,
            SWP_NOMOVE | SWP_NOSIZE | SWP_SHOWWINDOW,
        );
        if GetForegroundWindow() != self.hwnd {
            // Fallback dismiss guard if another elevated/fullscreen window kept foreground focus.
            SetTimer(self.hwnd, WATCH_TIMER, 32, None);
        }
        if animate {
            SetTimer(self.hwnd, ANIM_TIMER, 16, None);
        }
    }
}

impl Drop for PopupMenu {
    fn drop(&mut self) {
        unsafe {
            close_menu(false);
            STATE.with(|cell| {
                if let Ok(mut borrow) = cell.try_borrow_mut() {
                    *borrow = None;
                }
            });
            if !self.hwnd.is_null() {
                DestroyWindow(self.hwnd);
            }
        }
    }
}
