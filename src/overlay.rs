use crate::{wide, MOVED, PIN, WAKE};
#[path = "caption.rs"]
mod caption;
pub const FRAME: usize = 71;
use std::time::Instant;
use windows_sys::Win32::System::Threading::{
    CreateWaitableTimerExW, SetWaitableTimer, CREATE_WAITABLE_TIMER_HIGH_RESOLUTION,
    TIMER_ALL_ACCESS, INFINITE,
};

use serde_json::Value;
use std::{cell::Cell, mem::size_of, ptr::null_mut};
use windows_sys::Win32::{
    Foundation::*,
    Graphics::{Dwm::*, Gdi::*},
    UI::{
        HiDpi::*,
        Input::KeyboardAndMouse::{
            GetAsyncKeyState, GetCapture, GetKeyState, ReleaseCapture, SetCapture, TrackMouseEvent,
            TME_LEAVE, TRACKMOUSEEVENT, VK_LBUTTON, VK_RBUTTON, VK_SHIFT,
        },
        WindowsAndMessaging::*,
    },
};

fn dim_alpha(cfg: &Value) -> u8 {
    ((cfg["idleOpacity"].as_u64().unwrap_or(50).clamp(10, 90) * 255 + 50) / 100) as u8
}

// One short-lived, auto-reset timer. Schedule against a fixed epoch so a
// delayed paint skips missed deadlines instead of queuing stale frames.
struct FrameClock {
    timer: HANDLE,
    epoch: Instant,
    period: u64,
}
impl FrameClock {
    unsafe fn new() -> Option<Self> {
        let timer = CreateWaitableTimerExW(
            std::ptr::null(),
            std::ptr::null(),
            CREATE_WAITABLE_TIMER_HIGH_RESOLUTION,
            TIMER_ALL_ACCESS,
        );
        if timer.is_null() {
            return None;
        }
        let mut info = DWM_TIMING_INFO {
            cbSize: size_of::<DWM_TIMING_INFO>() as u32,
            ..Default::default()
        };
        let hz = if DwmGetCompositionTimingInfo(null_mut(), &mut info) == 0
            && info.rateRefresh.uiDenominator != 0
            && info.rateRefresh.uiNumerator != 0
        {
            info.rateRefresh.uiNumerator as f64 / info.rateRefresh.uiDenominator as f64
        } else {
            60.
        };
        let clock = Self {
            timer,
            epoch: Instant::now(),
            period: (10_000_000. / hz.clamp(30., 120.)).round() as u64,
        };
        clock.arm().then_some(clock)
    }
    unsafe fn arm(&self) -> bool {
        let ticks = (self.epoch.elapsed().as_nanos() / 100) as u64;
        let due = -((self.period - ticks % self.period) as i64);
        SetWaitableTimer(self.timer, &due, 0, None, std::ptr::null(), 0) != 0
    }
}
impl Drop for FrameClock {
    fn drop(&mut self) {
        unsafe {
            CloseHandle(self.timer);
        }
    }
}

thread_local! {
    static DRAG: Cell<Option<Drag>> = const { Cell::new(None) };
    static HOT: Cell<bool> = const { Cell::new(false) };
    static PRESS: Cell<bool> = const { Cell::new(false) };
    static WHEEL: Cell<Wheel> = const {Cell::new(Wheel{remainder:0, steps:0, scheduled:false})};
    #[cfg(test)] static ENUMS:Cell<u32> = const{Cell::new(0)};
    static OWNER: Cell<HWND> = const { Cell::new(null_mut()) };
    static MAGNET: Cell<bool> = const { Cell::new(true) };
}

pub unsafe fn bounds(hwnd: HWND) -> RECT {
    let mut r = RECT::default();
    GetWindowRect(hwnd, &mut r);
    r
}
pub unsafe fn work(r: &RECT) -> RECT {
    let mut mi = MONITORINFO {
        cbSize: size_of::<MONITORINFO>() as u32,
        ..Default::default()
    };
    GetMonitorInfoW(MonitorFromRect(r, MONITOR_DEFAULTTONEAREST), &mut mi);
    mi.rcWork
}
#[derive(Default)]
struct Candidates {
    skip: HWND,
    windows: Vec<RECT>,
}

unsafe extern "system" fn collect(h: HWND, data: LPARAM) -> i32 {
    let c = &mut *(data as *mut Candidates);
    if h == c.skip
        || IsWindowVisible(h) == 0
        || IsIconic(h) != 0
        || h == GetShellWindow()
        || GetWindowLongW(h, GWL_EXSTYLE) as u32 & WS_EX_TOOLWINDOW != 0
    {
        return 1;
    }
    let mut cloaked = 0u32;
    DwmGetWindowAttribute(h, DWMWA_CLOAKED as _, (&mut cloaked as *mut u32).cast(), 4);
    if cloaked != 0 {
        return 1;
    }
    let mut r = bounds(h);
    DwmGetWindowAttribute(
        h,
        DWMWA_EXTENDED_FRAME_BOUNDS as _,
        (&mut r as *mut RECT).cast(),
        size_of::<RECT>() as _,
    );
    if r.right - r.left >= 160 && r.bottom - r.top >= 90 {
        c.windows.push(r);
    }
    1
}

fn snap(r: &mut RECT, monitor: RECT, targets: &[RECT], d: i32) {
    let w = r.right - r.left;
    let h = r.bottom - r.top;
    let mut x = None;
    let mut y = None;
    let closest = |slot: &mut Option<i32>, delta: i32| {
        if delta.abs() <= d && delta.abs() < slot.unwrap_or(d + 1).abs() {
            *slot = Some(delta)
        }
    };
    closest(&mut x, monitor.left - r.left);
    closest(&mut x, monitor.right - r.right);
    closest(&mut y, monitor.top - r.top);
    closest(&mut y, monitor.bottom - r.bottom);
    for t in targets {
        if t.top <= r.bottom + d && t.bottom >= r.top - d {
            for delta in [
                t.left - r.right,
                t.right - r.left,
                t.left - r.left,
                t.right - r.right,
            ] {
                closest(&mut x, delta);
            }
        }
        if t.left <= r.right + d && t.right >= r.left - d {
            for delta in [
                t.top - r.bottom,
                t.bottom - r.top,
                t.top - r.top,
                t.bottom - r.bottom,
            ] {
                closest(&mut y, delta);
            }
        }
    }
    r.left += x.unwrap_or(0);
    r.top += y.unwrap_or(0);
    r.right = r.left + w;
    r.bottom = r.top + h;
}

pub(super) const WHEEL_FRAME: usize = 81;
const WHEEL_RESET: usize = 82;
const DRAG_CHECK: usize = 83;
const MOUSE_LEAVE: u32 = 0x02a3;

#[derive(Clone, Copy, Default)]
struct Wheel {
    remainder: i32,
    steps: i32,
    scheduled: bool,
}
impl Wheel {
    fn push(&mut self, delta: i32) {
        // A precision touchpad can send many small fractions of a detent.
        if self.remainder.signum() != delta.signum() {
            self.remainder = 0
        }
        let sum = self.remainder + delta;
        self.remainder = sum % 120;
        self.steps = (self.steps + sum / 120).clamp(-2000, 2000);
    }
    fn drain(&mut self) -> i32 {
        self.scheduled = false;
        std::mem::take(&mut self.steps)
    }
}
unsafe fn flush_wheel(hwnd: HWND) {
    KillTimer(hwnd, WHEEL_FRAME);
    let mut wheel = WHEEL.get();
    let steps = wheel.drain();
    WHEEL.set(wheel);
    if steps != 0 {
        PostMessageW(OWNER.get(), WAKE, crate::SCROLL, steps as isize);
    }
}
unsafe fn reset_wheel(hwnd: HWND) {
    KillTimer(hwnd, WHEEL_FRAME);
    KillTimer(hwnd, WHEEL_RESET);
    WHEEL.set(Wheel::default());
}
unsafe fn snap_on_release(hwnd: HWND) {
    if !MAGNET.get() || GetKeyState(VK_SHIFT as i32) < 0 {
        return;
    }
    let mut c = Candidates {
        skip: hwnd,
        windows: Vec::with_capacity(24),
    };
    EnumWindows(Some(collect), (&mut c as *mut Candidates) as _);
    #[cfg(test)]
    ENUMS.set(ENUMS.get() + 1);
    let before = bounds(hwnd);
    let mut r = before;
    snap(
        &mut r,
        work(&before),
        &c.windows,
        (GetDpiForWindow(hwnd) * 10 / 96) as i32,
    );
    if (r.left, r.top) != (before.left, before.top) {
        SetWindowPos(
            hwnd,
            null_mut(),
            r.left,
            r.top,
            0,
            0,
            SWP_NOSIZE | SWP_NOZORDER | SWP_NOACTIVATE,
        );
    }
}

// DefWindowProc runs a nested move loop for HTCAPTION. Keep our normal
// message pump alive so incoming translations and fades continue during a drag.
#[derive(Clone, Copy)]
struct Drag {
    dx: i32,
    dy: i32,
    last: (i32, i32),
    moved: bool,
}
impl Drag {
    fn begin(r: RECT, cursor: POINT) -> Self {
        Self {
            dx: cursor.x - r.left,
            dy: cursor.y - r.top,
            last: (r.left, r.top),
            moved: false,
        }
    }
    fn position(&mut self, cursor: POINT) -> Option<(i32, i32)> {
        let next = (cursor.x - self.dx, cursor.y - self.dy);
        if self.last == next {
            return None;
        }
        self.last = next;
        self.moved = true;
        Some(next)
    }
}
unsafe fn drag_to(hwnd: HWND, cursor: POINT) {
    if let Some(mut drag) = DRAG.get() {
        if let Some((x, y)) = drag.position(cursor) {
            DRAG.set(Some(drag));
            SetWindowPos(
                hwnd,
                null_mut(),
                x,
                y,
                0,
                0,
                SWP_NOSIZE | SWP_NOZORDER | SWP_NOACTIVATE,
            );
        }
    }
}
unsafe fn end_drag(hwnd: HWND, snap: bool) {
    let Some(drag) = DRAG.take() else { return };
    KillTimer(hwnd, DRAG_CHECK);
    if GetCapture() == hwnd {
        ReleaseCapture();
    }
    if drag.moved {
        if snap {
            snap_on_release(hwnd);
        }
        PostMessageW(OWNER.get(), WAKE, MOVED, 0);
    }
}

pub unsafe extern "system" fn proc(hwnd: HWND, msg: u32, wp: WPARAM, lp: LPARAM) -> LRESULT {
    match msg {
        WM_MOUSEWHEEL => {
            let mut wheel = WHEEL.get();
            wheel.push((wp >> 16) as i16 as i32);
            // Respond to the first full detent now. Batch only the remaining
            // events in a burst, instead of adding a timer tick to every step.
            if wheel.steps != 0 && !wheel.scheduled {
                let steps = wheel.drain();
                PostMessageW(OWNER.get(), WAKE, crate::SCROLL, steps as isize);
                wheel.scheduled = SetTimer(hwnd, WHEEL_FRAME, 16, None) != 0;
            }
            WHEEL.set(wheel);
            SetTimer(hwnd, WHEEL_RESET, 320, None);
            0
        }
        WM_TIMER if wp == WHEEL_FRAME => {
            flush_wheel(hwnd);
            0
        }
        WM_TIMER if wp == WHEEL_RESET => {
            flush_wheel(hwnd);
            reset_wheel(hwnd);
            0
        }
        WM_NCRBUTTONUP | WM_RBUTTONUP => {
            reset_wheel(hwnd);
            PostMessageW(OWNER.get(), WAKE, crate::OVERLAY_MENU, 0);
            0
        }
        WM_NCHITTEST => {
            if GetWindowLongW(hwnd, GWL_EXSTYLE) as u32 & WS_EX_TRANSPARENT != 0 {
                return HTTRANSPARENT as _;
            }
            let r = bounds(hwnd);
            let s = (GetDpiForWindow(hwnd) * 36 / 96) as i32;
            let x = lp as i16 as i32;
            let y = (lp >> 16) as i16 as i32;
            if x >= r.right - s && y < r.top + s {
                HTCLIENT as _
            } else {
                HTCAPTION as _
            }
        }
        WM_SETCURSOR if lp as u16 as u32 == HTCLIENT => {
            SetCursor(LoadCursorW(null_mut(), IDC_HAND));
            1
        }
        WM_NCLBUTTONDOWN if wp == HTCAPTION as usize => {
            let cursor = POINT {
                x: lp as i16 as i32,
                y: (lp >> 16) as i16 as i32,
            };
            SetCapture(hwnd);
            if GetCapture() != hwnd {
                return DefWindowProcW(hwnd, msg, wp, lp);
            }
            PRESS.set(false);
            DRAG.set(Some(Drag::begin(bounds(hwnd), cursor)));
            // WS_EX_NOACTIVATE can limit capture to the visible part of a
            // background window. Recover a missed move or button release.
            SetTimer(hwnd, DRAG_CHECK, 16, None);
            0
        }
        WM_TIMER if wp == DRAG_CHECK && DRAG.get().is_some() => {
            let button = if GetSystemMetrics(SM_SWAPBUTTON) != 0 {
                VK_RBUTTON
            } else {
                VK_LBUTTON
            };
            if GetAsyncKeyState(button as i32) >= 0 {
                end_drag(hwnd, true);
            } else {
                let mut cursor = POINT::default();
                if GetCursorPos(&mut cursor) != 0 {
                    drag_to(hwnd, cursor);
                }
            }
            0
        }
        WM_MOUSEMOVE if DRAG.get().is_some() => {
            let mut cursor = POINT::default();
            if GetCursorPos(&mut cursor) != 0 {
                drag_to(hwnd, cursor);
            }
            0
        }
        WM_LBUTTONUP | WM_NCLBUTTONUP if DRAG.get().is_some() => {
            end_drag(hwnd, true);
            0
        }
        WM_CANCELMODE | WM_CAPTURECHANGED if DRAG.get().is_some() => {
            end_drag(hwnd, false);
            0
        }
        WM_MOUSEMOVE => {
            if !HOT.get() {
                let mut track = TRACKMOUSEEVENT {
                    cbSize: size_of::<TRACKMOUSEEVENT>() as u32,
                    dwFlags: TME_LEAVE,
                    hwndTrack: hwnd,
                    dwHoverTime: 0,
                };
                if TrackMouseEvent(&mut track) != 0 {
                    HOT.set(true);
                    PostMessageW(OWNER.get(), WAKE, crate::PIN_HOVER, 0);
                }
            }
            0
        }
        MOUSE_LEAVE => {
            PRESS.set(false);
            if HOT.replace(false) {
                PostMessageW(OWNER.get(), WAKE, crate::PIN_HOVER, 0);
            }
            0
        }
        WM_LBUTTONDOWN => {
            PRESS.set(true);
            0
        }
        WM_LBUTTONUP => {
            if PRESS.replace(false) {
                PostMessageW(OWNER.get(), WAKE, PIN, 0);
            }
            0
        }
        // Keep native keyboard moves and the system fallback working too.
        WM_MOVING => 1,
        WM_EXITSIZEMOVE => {
            snap_on_release(hwnd);
            PostMessageW(OWNER.get(), WAKE, MOVED, 0);
            0
        }
        WM_DPICHANGED | WM_DISPLAYCHANGE => {
            // A display change is not a manual drag. Keep the relative anchor.
            PostMessageW(OWNER.get(), WAKE, MOVED, 1);
            0
        }
        WM_MOUSEACTIVATE => MA_NOACTIVATE as _,
        WM_CLOSE => 0,
        _ => DefWindowProcW(hwnd, msg, wp, lp),
    }
}

pub fn is_hovered() -> bool {
    HOT.get() || DRAG.get().is_some()
}

pub struct Overlay {
    pub hwnd: HWND,
    pub visible: bool,
    pub temporary: bool,
    pub idle_dimmed: bool,
    idle_alpha: u8,
    pub idle_hidden: bool,
    pub animate: bool,
    pub roll: bool,
    pub complete: bool,
    leading: Option<caption::Leading>,
    effect: Option<caption::Transition>,
    clock: Option<FrameClock>,
    pub anchor_size: Option<(i32, i32)>,
    pub lines: [String; 3],
    pub draft_tails: Vec<usize>,
    pub readings: std::collections::VecDeque<(String, Vec<Value>)>,
    pub pronunciations: Vec<crate::pronunciation::Pronunciation>,
    pub history: Vec<[String; 3]>,
    pub review_width: Option<i32>,
    pub page: usize,
    pub pages: usize,
    pub pos: Option<(i32, i32)>,
}

fn rgb(s: &Value, fallback: u32) -> u32 {
    s.as_str()
        .and_then(|s| s.strip_prefix('#'))
        .filter(|s| s.len() == 6)
        .and_then(|s| u32::from_str_radix(s, 16).ok())
        .unwrap_or(fallback)
}

// A grayscale GDI mask keeps glyphs opaque while the surface itself is translucent.
fn over(bg: u32, fg: u32, alpha: u32) -> u32 {
    let inv = 255 - alpha;
    let chan = |n: u32| ((((bg >> n) & 255) * inv + ((fg >> n) & 255) * alpha + 127) / 255) << n;
    chan(0) | chan(8) | chan(16) | ((alpha + (bg >> 24) * inv / 255) << 24)
}

fn alignment(c: &Value) -> u32 {
    match c.as_str() {
        Some("left") => DT_LEFT,
        Some("right") => DT_RIGHT,
        _ => DT_CENTER,
    }
}

unsafe fn font(face: &str, px: i32, weight: i32) -> HFONT {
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
unsafe fn longest<'a>(
    dc: HDC,
    lines: impl Iterator<Item = &'a String>,
    face: &str,
    size: i32,
    weight: i32,
) -> i32 {
    let f = font(face, size, weight);
    let prev = SelectObject(dc, f);
    let mut width = 0;
    for line in lines.filter(|s| !s.is_empty() && s.as_str() != "\u{200b}") {
        let chars = wide(line);
        let mut measured = SIZE::default();
        GetTextExtentPoint32W(dc, chars.as_ptr(), (chars.len() - 1) as _, &mut measured);
        width = width.max(measured.cx);
    }
    SelectObject(dc, prev);
    DeleteObject(f);
    width
}
// Vector pushpin, anti-aliased at the current display scale.
fn pin(pixels: &mut [u32], stride: i32, scale: f32, pinned: bool, light: bool) {
    let side = ((36.0 * scale) as i32)
        .min(stride)
        .min(pixels.len() as i32 / stride);
    for row in 0..side {
        for col in 0..side {
            let mut cov = 0;
            for dx in 0..3 {
                for dy in 0..3 {
                    let u = (col as f32 + (dx as f32 + 0.5) / 3.) / scale - 17.;
                    let v = (row as f32 + (dy as f32 + 0.5) / 3.) / scale - 19.;
                    let (x, y) = if pinned {
                        (u, v)
                    } else {
                        ((u + v) * 0.707, (v - u) * 0.707)
                    };
                    let body = |a: f32, b: f32| {
                        (-7.0..=2.).contains(&b)
                            && a.abs() <= 3.8 - 0.08 * b + 1.05 * (b + 1.).max(0.)
                    };
                    if (body(x, y) && (pinned || !body(x * 1.48, (y + 2.5) * 1.55 - 2.5)))
                        || (x.abs() < 0.88 && (1.0..8.).contains(&y))
                        || (x.abs() < 5.6 && (-8.0..-6.3).contains(&y))
                    {
                        cov += 1
                    }
                }
            }
            let i = (row * stride + stride - side + col) as usize;
            let dx = (col as f32 + 0.5) / scale - 17.;
            let dy = (row as f32 + 0.5) / scale - 19.;
            let edge = (14.0 - (dx * dx + dy * dy).sqrt()).clamp(0., 1.);
            let chip = over(
                pixels[i],
                if light { 0xffffff } else { 0x102643 },
                (edge * 208.) as u32,
            );
            pixels[i] = over(
                chip,
                if light {
                    if pinned {
                        0x1e62b8
                    } else {
                        0x46525c
                    }
                } else if pinned {
                    0x95ccff
                } else {
                    0xf2f7fa
                },
                cov * 255 / 9,
            );
        }
    }
}

// Only auto-open a temporary preview when it leaves the controls fully accessible.
// The panel's scaled live preview remains available on a maximized or compact desktop.
fn preview_slot(m: RECT, host: RECT, w: i32, h: i32, gap: i32) -> Option<(i32, i32)> {
    let x = (m.left + m.right - w) / 2;
    let y = ((host.top + host.bottom - h) / 2).clamp(m.top, (m.bottom - h).max(m.top));
    if host.bottom + gap + h <= m.bottom {
        Some((x, host.bottom + gap))
    } else if host.top - gap - h >= m.top {
        Some((x, host.top - h - gap))
    } else if host.right + w + gap <= m.right {
        Some((host.right + gap, y))
    } else if host.left - w - gap >= m.left {
        Some((host.left - w - gap, y))
    } else {
        None
    }
}

// Both surfaces lay out in monitor pixels. The panel scales this finished
// frame as one unit, so a narrower preview cannot change the line breaks.
struct Layout<'a> {
    w: i32, h: i32, a: i32, b: i32, sa: i32, sb: i32, gap: i32, between: i32,
    inset: i32, right: i32, ms_size: i32, pages: usize,
    rows: Vec<(caption::Pair<'a>, &'a str, Option<caption::Ruby<'a>>)>,
}

unsafe fn measure<'a>(
    dc: HDC, c: &Value, (scale, m, locked_width): (f32, RECT, Option<i32>), page: usize,
    lines: impl DoubleEndedIterator<Item = &'a [String; 3]> + Clone,
    readings: &'a std::collections::VecDeque<(String, Vec<Value>)>,
    overrides: &'a [crate::pronunciation::Pronunciation],
) -> Option<Layout<'a>> {
    let px = |n: i32| (n as f32 * scale).round() as i32;
    let val = |name: &str, def: i64, min: i64, max: i64| {
        c[name].as_i64().unwrap_or(def).clamp(min, max) as i32
    };
    let (a, b) = (px(val("sizeA", 21, 12, 52)), px(val("sizeB", 29, 12, 52)));
    let gap = px(12);
    let screen = m.right - m.left;
    if screen < px(160) || m.bottom - m.top < px(100) {
        return None;
    }
    let face = |key: &str| c[key].as_str().unwrap_or("Microsoft YaHei UI");
    let weight_a = if c["boldA"] == true { 700 } else { 400 };
    let weight_b = if c["boldB"] != false { 700 } else { 400 };
    let pairs = || lines.clone();
    let ms_size = px(12);
    let ms_width = longest(dc, pairs().map(|p| &p[2]), "Segoe UI", ms_size, 500);
    let gutter = if ms_width > 0 {
        px(52).max(ms_width + px(15))
    } else {
        px(24)
    };
    let right = px(26);
    let annotate = matches!(c["readingMode"].as_str(), Some("kana" | "romaji"))
        && matches!(c["from"].as_str(), Some("ja" | "auto"))
        && pairs().any(|p| p[0].chars().any(|ch| matches!(ch,'ぁ'..='ヿ'|'一'..='鿿')));
    // Zero keeps the pre-1.0 reading size, including half pixels at odd DPI.
    let reading_size = px(crate::settings::reading_size(c) as i32).min(a);
    let fixed = if c["autoWidth"] == false {
        Some(px(val("width", 820, 360, 1800)).min(screen))
    } else {
        locked_width.map(|v| v.clamp(px(160), screen))
    };
    let limit = fixed.unwrap_or_else(|| (screen - px(24)).min(screen * 9 / 10).max(px(160)));
    let inset_for = |w| gutter.min((w - px(60)) / 2);
    let resolution = 2;
    let mut rubies: Vec<_> = if annotate {
        let available = (limit - inset_for(limit) - right - px(3)) * resolution;
        pairs().map(|p| caption::Ruby::measure(dc, &p[0], readings,
            (face("fontA"), a, weight_a, reading_size), available, overrides, c)).collect()
    } else { Vec::new() };
    let w = fixed.unwrap_or_else(|| {
        let wa = longest(dc, pairs().map(|p| &p[0]), face("fontA"), a, weight_a);
        let wa = rubies.iter().flatten().map(|r| r.natural()).fold(wa,i32::max);
        let wb = longest(dc, pairs().map(|p| &p[1]), face("fontB"), b, weight_b);
        // Quantize in small increments to avoid jitter between similar phrases.
        let step = px(12).max(1);
        let natural = (wa.max(wb) + gutter + right + px(12) + step - 1) / step * step;
        natural.max(px(320)).min(limit)
    });
    let inset = inset_for(w);
    let available = w - inset - right - px(3);
    // Bound the scratch allocation by the caption area, not the screen height.
    let extra = if annotate {
        let band = if reading_size == 0 { (a*3+4)/5 } else { (reading_size*6+4)/5 };
        band + px(2)
    } else { 0 };
    let (sa, sb, between) = (a * 3 / 2 + extra, b * 3 / 2, px(3));
    let cap = m.bottom - m.top - px(48);
    let mut rows = Vec::new();
    let mut h = px(28);
    let mut pages = 1;
    for pair in lines.rev() {
        let mut ruby = rubies.pop().flatten();
        let source = if let Some(plan) = &mut ruby {
            plan.wrap(available*resolution)
        } else {
            caption::wrap(dc,&pair[0],available*resolution,face("fontA"),a*resolution,weight_a)
        };
        let mut row = caption::Pair(
            source,
            caption::wrap(
                dc,
                &pair[1],
                available * resolution,
                face("fontB"),
                b * resolution,
                weight_b,
            ),
        );
        if rows.is_empty() {
            pages = row.pages(sa, sb, between, cap);
            if pages > 1 {
                row.select(page.min(pages - 1), pages);
            }
        } else if h + gap + row.height(sa, sb, between) > m.bottom - m.top - px(20) {
            break;
        }
        if !rows.is_empty() {
            h += gap;
        }
        h += row.height(sa, sb, between);
        rows.push((row, pair[2].as_str(),ruby));
        if pages > 1 {
            break;
        }
    }
    if rows.is_empty() || h > m.bottom - m.top {
        return None;
    }
    let ms_size = ms_size.min(ms_size * (inset - px(13)) / ms_width.max(1)).max(1);
    Some(Layout { w, h, a, b, sa, sb, gap, between, inset, right, ms_size, pages, rows })
}

impl Overlay {
    unsafe fn target(&self) -> RECT {
        if DRAG.get().is_some() {
            bounds(self.hwnd)
        } else if let Some((x, y)) = self.pos {
            RECT { left: x, top: y, right: x + 1, bottom: y + 1 }
        } else {
            bounds(OWNER.get())
        }
    }
    pub unsafe fn preview_layout(&self, msg: &Value) -> Option<Value> {
        use serde_json::json;
        let id = msg["id"].as_u64()?;
        let lines = msg["lines"].as_array()?;
        if lines.is_empty() || lines.len() > 10 {
            return None;
        }
        let lines: Vec<[String; 3]> = serde_json::from_value(msg["lines"].clone()).ok()?;
        let c = &msg["style"];
        let mut marks = std::collections::VecDeque::new();
        if let Some(notes) = msg["annotations"].as_array() {
            for (line, items) in lines.iter().zip(notes) {
                if let Some(items) = items.as_array().filter(|items| !items.is_empty() && items.len()<=512) {
                    marks.push_back((line[0].clone(),items.clone()));
                }
            }
        }
        let readings = if msg["annotations"].is_array() { &marks } else { &self.readings };
        let scale = GetDpiForWindow(self.hwnd).max(96) as f32 / 96.;
        let target = self.target();
        let monitor = work(&target);
        let locked = if DRAG.get().is_some() { Some(target.right - target.left) } else { self.review_width };
        let dc = CreateCompatibleDC(null_mut());
        if dc.is_null() {
            return None;
        }
        let mut frames = Vec::new();
        let mut end = lines.len();
        let mut page = 0;
        while end > 0 {
            let Some(frame) = measure(dc, c, (scale, monitor, locked), page, lines[..end].iter(),
                readings, &self.pronunciations) else {
                break;
            };
            let start = end - frame.rows.len();
            let rows: Vec<_> = frame.rows.iter().rev()
                .map(|(r, _,_)| [&r.0, &r.1]).collect();
            let ruby: Vec<_> = frame.rows.iter().rev()
                .map(|(row,_,plan)| plan.as_ref().map(|r|r.preview(&row.0))).collect();
            frames.push(json!({
                "start":start, "rows":rows, "ruby":ruby, "w":frame.w, "h":frame.h,
                "a":frame.a, "b":frame.b, "sa":frame.sa, "sb":frame.sb,
                "gap":frame.gap, "between":frame.between, "ms":frame.ms_size,
                "inset":frame.inset, "right":frame.right
            }));
            page += 1;
            if page == frame.pages {
                end = start;
                page = 0;
            }
        }
        DeleteDC(dc);
        Some(json!({"kind":"previewLayout", "id":id, "scale":scale, "frames":frames}))
    }

    pub unsafe fn new(hwnd: HWND, owner: HWND) -> Self {
        OWNER.set(owner);
        DRAG.set(None);
        HOT.set(false);
        PRESS.set(false);
        WHEEL.set(Wheel::default());
        Self {
            hwnd,
            visible: false,
            temporary: false,
            idle_dimmed: false,
            idle_alpha: 128,
            idle_hidden: false,
            animate: false,
            roll: false,
            complete: false,
            leading: None,
            effect: None,
            clock: None,
            anchor_size: None,
            lines: Default::default(),
            draft_tails: Vec::new(),
            readings: Default::default(),
            pronunciations: Vec::new(),
            history: Vec::new(),
            pos: None,
            review_width: None,
            page: 0,
            pages: 1,
        }
    }
    pub fn clear_leading(&mut self) {
        self.leading = None;
    }
    // While animating, wait for either user input or a frame. During idle
    // periods the normal blocking message pump has no animation wakeups.
    pub unsafe fn next_message(&mut self, msg: &mut MSG) -> bool {
        while let Some(clock) = &self.clock {
            match MsgWaitForMultipleObjectsEx(
                1,
                &clock.timer,
                INFINITE,
                QS_ALLINPUT,
                MWMO_INPUTAVAILABLE,
            ) {
                WAIT_OBJECT_0 => {
                    self.frame();
                    if self.clock.as_ref().is_some_and(|c| !c.arm()) {
                        self.finish_animation();
                    }
                }
                x if x == WAIT_OBJECT_0 + 1 => {
                    if PeekMessageW(msg, null_mut(), 0, 0, PM_REMOVE) != 0 {
                        return msg.message != WM_QUIT;
                    }
                }
                _ => self.finish_animation(),
            }
        }
        GetMessageW(msg, null_mut(), 0, 0) > 0
    }
    unsafe fn finish_animation(&mut self) {
        self.clock = None;
        if let Some(mut effect) = self.effect.take() {
            effect.frame(1200);
            let alpha = if self.idle_dimmed {
                self.idle_alpha
            } else {
                255
            };
            caption::present(
                self.hwnd,
                effect.surface.dc,
                effect.surface.size,
                std::ptr::null(),
                alpha,
            );
        }
    }
    pub unsafe fn frame(&mut self) {
        if let Some(effect) = self.effect.as_mut() {
            let done = effect.frame(effect.start.elapsed().as_millis().min(1500) as u32);
            let alpha = if self.idle_dimmed { self.idle_alpha } else { 255 };
            caption::present(
                self.hwnd,
                effect.surface.dc,
                effect.surface.size,
                std::ptr::null(),
                alpha,
            );
            if done {
                self.effect = None;
                self.clock = None;
                KillTimer(OWNER.get(), FRAME);
            }
        }
    }
    pub unsafe fn render(&mut self, c: &Value) {
        self.idle_alpha = dim_alpha(c);
        let previous = self.effect.take();
        let clock = self.clock.take();
        if previous.is_some() && clock.is_none() {
            KillTimer(OWNER.get(), FRAME);
        }
        let motion = c["motion"] != "off" && c["lessMotion"] != true && caption::motion_enabled();
        let animate = std::mem::take(&mut self.animate) && motion;
        let roll = std::mem::take(&mut self.roll);
        let complete = std::mem::take(&mut self.complete) && motion;
        MAGNET.set(c["snap"] != false);
        let pass = c["passThrough"] == true;
        let style = GetWindowLongW(self.hwnd, GWL_EXSTYLE) as u32;
        let changed = if pass {
            style | WS_EX_TRANSPARENT
        } else {
            style & !WS_EX_TRANSPARENT
        };
        if style != changed {
            SetWindowLongW(self.hwnd, GWL_EXSTYLE, changed as i32);
        }
        let hidden = !self.visible || self.idle_hidden;
        if hidden || pass {
            end_drag(self.hwnd, false);
            HOT.set(false);
            PRESS.set(false);
            reset_wheel(self.hwnd);
        }
        if hidden {
            self.leading = None;
            ShowWindow(self.hwnd, SW_HIDE);
            return;
        }
        let scale = GetDpiForWindow(self.hwnd).max(96) as f32 / 96.;
        let px = |n: i32| (n as f32 * scale).round() as i32;
        let val = |name: &str, def: i64, min: i64, max: i64| {
            c[name].as_i64().unwrap_or(def).clamp(min, max) as i32
        };
        let target = self.target();
        let dragging = DRAG.get().is_some();
        let m = work(&target);

        let dc = CreateCompatibleDC(null_mut());
        if dc.is_null() {
            return;
        }
        let face = |key: &str| c[key].as_str().unwrap_or("Microsoft YaHei UI");
        let weight_a = if c["boldA"] == true { 700 } else { 400 };
        let weight_b = if c["boldB"] != false { 700 } else { 400 };
        let locked_width = if dragging {
            Some(target.right - target.left)
        } else {
            self.review_width
        };
        let lines = self.history.iter().chain(std::iter::once(&self.lines));
        let Some(Layout { w, h, a, b, sa, sb, gap, between, inset, right, ms_size, pages, rows }) =
            measure(dc, c, (scale, m, locked_width), self.page, lines, &self.readings, &self.pronunciations)
        else {
            DeleteDC(dc);
            return;
        };
        self.pages = pages;
        let (mut x, mut y) = self
            .pos
            .unwrap_or(((m.left + m.right - w) / 2, m.bottom - h - px(52)));
        if c["anchored"] == true && !self.temporary && !dragging {
            let dx = (m.right - m.left - w).max(0);
            let dy = (m.bottom - m.top - h).max(0);
            x = m.left + (dx * val("anchorX", 500, 0, 1000) + 500) / 1000;
            y = m.top + (dy * val("anchorY", 930, 0, 1000) + 500) / 1000;
        } else if self.pos.is_some() {
            if let Some((ow, oh)) = self.anchor_size {
                if (x + ow - m.right).abs() <= px(2) {
                    x = m.right - w
                }
                if (y + oh - m.bottom).abs() <= px(2) {
                    y = m.bottom - h
                }
            }
        } else if self.temporary && IsWindowVisible(OWNER.get()) != 0 {
            if let Some(slot) = preview_slot(m, bounds(OWNER.get()), w, h, px(12)) {
                (x, y) = slot;
            } else {
                DeleteDC(dc);
                self.visible = false;
                self.temporary = false;
                self.leading = None;
                ShowWindow(self.hwnd, SW_HIDE);
                return;
            }
        }
        // A caption can arrive between two mouse messages. Don't restore
        // the saved position or re-anchor until the pointer is released.
        let dst = if dragging {
            POINT {
                x: target.left,
                y: target.top,
            }
        } else {
            POINT {
                x: x.clamp(m.left, (m.right - w).max(m.left)),
                y: y.clamp(m.top, (m.bottom - h).max(m.top)),
            }
        };
        let info = BITMAPINFO {
            bmiHeader: BITMAPINFOHEADER {
                biWidth: w,
                biHeight: -h,
                biSize: size_of::<BITMAPINFOHEADER>() as _,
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
        // Rasterise the coverage mask at twice the display resolution. Bound
        // the temporary bitmap for large multi-monitor / high-DPI windows.
        let mut hi = info;
        hi.bmiHeader.biWidth = w * 2;
        hi.bmiHeader.biHeight = -h * 2;
        let mut mask = null_mut();
        let scratch = if i64::from(w) * i64::from(h) <= 2_500_000 {
            CreateDIBSection(dc, &hi, DIB_RGB_COLORS, &mut mask, null_mut(), 0)
        } else {
            null_mut()
        };
        let factor = if scratch.is_null() { 1 } else { 2 };
        let old = SelectObject(dc, if factor == 1 { bmp } else { scratch });
        if factor == 2 {
            std::ptr::write_bytes(mask.cast::<u32>(), 0, (w * h * 4) as usize);
        }
        std::ptr::write_bytes(ptr.cast::<u32>(), 0, (w * h) as usize);
        SetBkMode(dc, TRANSPARENT as _);
        SetTextColor(dc, 0xffffff);
        let rect = |top, bottom| RECT {
            left: inset,
            right: w - right,
            top,
            bottom,
        };

        let mut top = px(14);
        let mut split = Vec::new();
        let mut newest = top;
        let mut second = top;
        for (index, (row, ms, ruby)) in rows.iter().enumerate().rev() {
            if split.len() == 1 {
                second = top;
            }
            newest = top;
            let mid = top + sa * row.0.len() as i32;
            let bottom = top + row.height(sa, sb, between);
            let source = std::iter::once(&self.lines).chain(self.history.iter().rev()).nth(index);
            let boundary = self.draft_tails.iter().rev().nth(index).and_then(|&tail| {
                let text = &source?[0];
                (tail > 0 && tail <= text.len()).then(|| text.as_ptr() as usize + text.len() - tail)
            });
            let extra = sa - a * 3 / 2;
            if let Some(plan) = ruby {
                plan.draw((dc, factor), &row.0,(face("fontA"),a,weight_a),
                    rect(top,mid),sa,alignment(&c["alignA"]));
            } else {
                caption::draw((dc, factor), &row.0,(face("fontA"),a,weight_a),
                    rect(top+extra/2,mid),sa,alignment(&c["alignA"]),boundary);
            }
            caption::draw(
                (dc, factor),
                &row.1,
                (face("fontB"), b, weight_b),
                rect(if row.0.is_empty() { mid } else { mid + between }, bottom),
                sb,
                alignment(&c["alignB"]),
                None,
            );
            if !ms.is_empty() {
                let size = ms_size;
                // Keep the number centered on the first visible line, even when it wraps.
                let step = if row.0.is_empty() { sb } else { sa };
                caption::draw(
                    (dc, factor),
                    &[*ms],
                    ("Segoe UI", size, 500),
                    RECT {
                        left: px(6),
                        right: inset - px(5),
                        top,
                        bottom: top + step,
                    },
                    step,
                    DT_CENTER,
                    None,
                );
            }
            split.push((mid, bottom, top));
            top = bottom + gap;
        }
        GdiFlush();
        if factor == 2 {
            SelectObject(dc, bmp);
            let src = std::slice::from_raw_parts(mask.cast::<u32>(), (w * h * 4) as usize);
            let dst = std::slice::from_raw_parts_mut(ptr.cast::<u32>(), (w * h) as usize);
            caption::reduce_mask(src, dst, w as usize);
            DeleteObject(scratch);
        }
        let buf = std::slice::from_raw_parts_mut(ptr.cast::<u32>(), (w * h) as usize);
        // Alpha=1 keeps hit-testing available on visually clear areas of a layered HWND.
        let alpha = (val("opacity", 76, 0, 100) * 255 / 100).max(1) as u32;
        let (color_a, color_b) = (rgb(&c["colorA"], 0x25313c), rgb(&c["colorB"], 0x18549c));
        let radius = px(val("cornerRadius", 16, 0, 24)).min(w / 2).min(h / 2);
        let surface = rgb(&c["bg"], 0xe5e7eb);
        let light =
            ((surface >> 16) * 299 + ((surface >> 8) & 255) * 587 + (surface & 255) * 114) > 140000;
        let bg = over(0, surface, alpha);
        // The mask only has 256 possible coverages. Reuse the four
        // premultiplied palettes across all glyphs, including history rows.
        let ms_color = if light { 0x365474 } else { 0xc2dcfc };
        let palette = |fg| -> [u32; 256] { std::array::from_fn(|n| over(bg, fg, n as u32)) };
        let (original, translation, latency) =
            (palette(color_a), palette(color_b), palette(ms_color));
        let color_reading = rgb(&c["readingColor"], color_a);
        let reading = palette(color_reading);
        let reading_band = sa - a * 3 / 2;
        // Read the original coverage one logical pixel above each glyph before
        // overwriting the mask. This also works for fully opaque backgrounds.
        let shadow = c["lineShadow"].as_bool().unwrap_or(alpha < 150);
        let shadow_y = px(1);
        let stride = w as usize;
        for j in (0..h).rev() {
            let (above, rest) = buf.split_at_mut(j as usize * stride);
            let line = &mut rest[..stride];
            // Select once per scanline so multi-line annotations share the
            // same antialiasing and shadows as the original, without another bitmap.
            let (ink, colors) = match split.iter().find(|&&(_, end, top)| j >= top && j < end) {
                Some(&(mid, _, _)) if j >= mid => (color_b, &translation),
                Some(&(_, _, top)) if reading_band > 0 && (j - top) % sa < reading_band =>
                    (color_reading, &reading),
                _ => (color_a, &original),
            };
            let dy = (radius - j.min(h - j - 1)).max(0);
            // Rounded corners have variable background alpha. Only those
            // short edge spans require per-pixel blending.
            let edge = if dy > 0 { radius.min(w / 2) } else { 0 } as usize;
            for i in 0..edge {
                let dx = radius - i as i32;
                let coverage =
                    (radius as f32 + 0.5 - ((dx * dx + dy * dy) as f32).sqrt()).clamp(0., 1.);
                let corner = over(0, surface, (alpha as f32 * coverage) as u32);
                for x in [i, line.len() - 1 - i] {
                    let fg = if x < inset as usize { ms_color } else { ink };
                    line[x] = over(corner, fg, line[x] & 255);
                }
            }
            let end = line.len() - edge;
            let mid = (inset as usize).clamp(edge, end);
            if shadow && j >= shadow_y {
                let offset = (j - shadow_y) as usize * stride;
                let source = &above[offset..offset + stride];
                for x in edge..end {
                    let coverage = line[x] & 255;
                    let shade = source[x] & 255;
                    line[x] = if shade == 0 || coverage == 255 {
                        let table = if x < mid { &latency } else { colors };
                        table[coverage as usize]
                    } else {
                        let fg = if x < mid { ms_color } else { ink };
                        let shaded = over(bg, 0x061327, shade * 168 / 255);
                        over(shaded, fg, coverage)
                    };
                }
                continue;
            }
            for pixel in &mut line[edge..mid] {
                *pixel = latency[(*pixel & 255) as usize];
            }
            for pixel in &mut line[mid..end] {
                *pixel = colors[(*pixel & 255) as usize];
            }
        }
        let pinned = c["pin"] != false;
        if !pass && HOT.get() {
            pin(buf, w, scale, pinned, light);
        }
        #[cfg(test)]
        if std::path::Path::new(".checks").is_dir() && !self.lines[1].is_empty() {
            let mut bytes = vec![66, 77];
            for n in [
                54u32 + buf.len() as u32 * 4,
                0,
                54,
                40,
                w as u32,
                (-h) as u32,
                0x200001,
                0,
                0,
                0,
                0,
                0,
                0,
            ] {
                bytes.extend(n.to_le_bytes())
            }
            for color in buf.iter() {
                // Flatten the test capture onto white for BMP viewers without alpha support.
                let white = 255 - (color >> 24);
                bytes.extend((color + white * 0x01010101).to_le_bytes())
            }
            let _ = std::fs::write(".checks/overlay.bmp", bytes);
        }
        let size = SIZE { cx: w, cy: h };
        let surface = caption::Surface {
            dc,
            bitmap: bmp,
            old,
            data: ptr.cast(),
            size,
        };
        let outgoing = self
            .leading
            .take()
            .filter(|old| animate && roll && rows.len() > 1 && old.rows >= rows.len() && !dragging);
        if rows.len() > 1 && motion && !dragging {
            self.leading = Some(caption::Leading::capture(
                buf,
                w,
                h,
                px(14),
                second,
                rows.len(),
            ));
        }
        let constant_alpha = if self.idle_dimmed {
            self.idle_alpha
        } else {
            255
        };
        if animate || complete {
            self.clock = clock.or_else(|| FrameClock::new());
        }
        if (animate || complete)
            && (self.clock.is_some() || SetTimer(OWNER.get(), FRAME, 16, None) != 0)
        {
            let mut fx = caption::Transition::new(
                surface,
                bg,
                if complete {
                    split.last().map_or(newest, |p| p.0)
                } else {
                    newest
                },
                inset,
                right,
                c["motion"].as_str().unwrap_or("fade"),
                val("motionMs", 500, 120, 1200) as u32,
            );
            if let Some(old) = outgoing {
                fx.roll(old, px(14), newest - gap);
            }
            // The translation can arrive a few milliseconds after the source.
            // Keep both the reveal and the scrolling history on their old clock.
            if let Some(old) = previous.filter(|_| complete && !dragging) {
                fx.continue_source(old, newest, inset, right, px(14), gap);
            }
            fx.frame(0);
            self.effect = Some(fx);
        } else {
            caption::present(self.hwnd, dc, size, &dst, constant_alpha);
            drop(surface);
        }
        if self.effect.is_some() {
            caption::present(self.hwnd, dc, size, &dst, constant_alpha);
        }
        let is_top = GetWindowLongW(self.hwnd, GWL_EXSTYLE) as u32 & WS_EX_TOPMOST != 0;
        if is_top != pinned {
            SetWindowPos(
                self.hwnd,
                if pinned { HWND_TOPMOST } else { HWND_NOTOPMOST },
                0,
                0,
                0,
                0,
                SWP_NOSIZE | SWP_NOMOVE | SWP_NOACTIVATE,
            );
        }
        if IsWindowVisible(self.hwnd) == 0 {
            ShowWindow(self.hwnd, SW_SHOWNOACTIVATE);
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    #[ignore = "Requires an interactive Windows desktop"]
    fn drag_defers_snap_until_release() {
        unsafe {
            let h = crate::window(true);
            let before = ENUMS.get();
            let mut r = RECT {
                left: 120,
                top: 100,
                right: 800,
                bottom: 200,
            };
            proc(h, WM_ENTERSIZEMOVE, 0, 0);
            let start = std::time::Instant::now();
            for n in 0..1000 {
                r.left = 100 + n % 200;
                r.right = r.left + 640;
                proc(h, WM_MOVING, 0, (&mut r as *mut RECT) as _);
                assert_eq!(r.right - r.left, 640);
            }
            println!("1000 drag messages: {:?}", start.elapsed());
            assert_eq!(ENUMS.get(), before);
            assert_eq!(r.left, 299);
            proc(h, WM_EXITSIZEMOVE, 0, 0);
            if GetKeyState(VK_SHIFT as i32) >= 0 {
                assert_eq!(ENUMS.get(), before + 1);
            }
            DestroyWindow(h);
        }
    }
    #[test]
    #[ignore = "Requires an interactive Windows desktop"]
    fn studio_preview_uses_the_real_frame() {
        unsafe {
            let owner = crate::window(false);
            let h = crate::window(true);
            let mut overlay = Overlay::new(h, owner);
            overlay.visible = true;
            let samples = crate::examples();
            let mut lines: Vec<[String; 3]> = samples.iter().rev().take(5)
                .map(|s| [s[2].clone(), s[1].clone(), "281 ms".into()]).collect();
            lines.reverse();
            overlay.history = lines[..4].to_vec();
            overlay.lines = lines[4].clone();
            for (auto, width, a, b) in [(true,820,20,20), (false,360,28,36), (false,820,16,23), (false,1800,52,48)] {
                let cfg = serde_json::json!({
                    "motion":"off","pin":false,"autoWidth":auto,"width":width,
                    "sizeA":a,"sizeB":b,"boldA":true,"boldB":true,"cornerRadius":20
                });
                overlay.render(&cfg);
                let r = bounds(h);
                let response = overlay.preview_layout(&serde_json::json!({
                    "id":1,"lines":lines,"style":cfg
                })).unwrap();
                let frame = &response["frames"][0];
                assert_eq!(frame["w"], r.right-r.left);
                assert_eq!(frame["h"], r.bottom-r.top);
                let dpi = response["scale"].as_f64().unwrap();
                assert_eq!(frame["a"], (a as f64*dpi).round() as i32);
                assert_eq!(frame["b"], (b as f64*dpi).round() as i32);
                assert_eq!(frame["gap"], (12.*dpi).round() as i32);
                assert_eq!(frame["between"], (3.*dpi).round() as i32);
                assert_eq!(frame["sa"], frame["a"].as_i64().unwrap()*3/2);
                assert_eq!(frame["sb"], frame["b"].as_i64().unwrap()*3/2);
            }
            DestroyWindow(h);
            DestroyWindow(owner);
        }
    }
    #[test]
    #[ignore = "Requires an interactive Windows desktop"]
    fn studio_positions_follow_caption_size() {
        unsafe {
            let owner = crate::window(false);
            let h = crate::window(true);
            let mut overlay = Overlay::new(h, owner);
            overlay.visible = true;
            overlay.lines = ["海沿いを走るこの電車が好き。".into(), "我喜欢这趟沿海行驶的电车。".into(), String::new()];
            let m = work(&bounds(owner));
            for (x, y, size, radius, opacity) in [(0, 0, 16, 0, 0), (500, 500, 28, 8, 32), (1000, 930, 42, 22, 100)] {
                let cfg = serde_json::json!({
                    "pin":false, "snap":false, "motion":"off", "anchored":true,
                    "anchorX":x, "anchorY":y, "sizeB":size, "cornerRadius":radius,
                    "lineShadow":true, "opacity":opacity, "bg":"#060d18",
                    "colorA":"#ffffff", "colorB":"#ffffff", "autoWidth":true
                });
                overlay.render(&cfg);
                let r = bounds(h);
                let dx = m.right - m.left - (r.right - r.left);
                let dy = m.bottom - m.top - (r.bottom - r.top);
                assert_eq!(r.left, m.left + (dx * x + 500) / 1000);
                assert_eq!(r.top, m.top + (dy * y + 500) / 1000);
            }
            DestroyWindow(h);
            DestroyWindow(owner);
        }
    }
    #[test]
    #[ignore = "Requires an interactive Windows desktop"]
    fn caption_paint_during_drag_stays_with_pointer() {
        unsafe {
            let owner = crate::window(false);
            let h = crate::window(true);
            let mut overlay = Overlay::new(h, owner);
            overlay.visible = true;
            overlay.pos = Some((80, 70));
            overlay.lines = ["こんにちは".into(), "你好".into(), "125 ms".into()];
            let cfg = serde_json::json!({"pin":false,"snap":false,"motion":"off"});
            overlay.render(&cfg);
            let r = bounds(h);
            let pt = ((r.top + 20) << 16) | ((r.left + 15) & 0xffff);
            proc(h, WM_NCLBUTTONDOWN, HTCAPTION as _, pt as _);
            assert!(DRAG.get().is_some());
            assert_eq!(GetCapture(), h);
            drag_to(h, POINT { x: 225, y: 120 });
            overlay.lines[0] = "新しい字幕が表示されても、位置が変わりません。".into();
            overlay.render(&cfg);
            let moved = bounds(h);
            assert_eq!((moved.left, moved.top), (210, 100));
            assert_eq!(moved.right - moved.left, r.right - r.left);
            proc(h, WM_LBUTTONUP, 0, 0);
            assert!(DRAG.get().is_none());
            assert_ne!(GetCapture(), h);
            proc(h, WM_NCLBUTTONDOWN, HTCAPTION as _, pt as _);
            proc(h, WM_CANCELMODE, 0, 0);
            assert!(DRAG.get().is_none());
            assert_ne!(GetCapture(), h);
            DestroyWindow(h);
            DestroyWindow(owner);
        }
    }
    #[test]
    fn drag_keeps_cursor_offset_across_monitors() {
        let mut drag = Drag::begin(
            RECT {
                left: -600,
                top: 40,
                right: 80,
                bottom: 230,
            },
            POINT { x: -500, y: 80 },
        );
        assert_eq!(drag.position(POINT { x: -500, y: 80 }), None);
        assert!(!drag.moved);
        assert_eq!(drag.position(POINT { x: 120, y: -24 }), Some((20, -64)));
        assert!(drag.moved);
        assert_eq!(drag.position(POINT { x: 120, y: -24 }), None);
    }
    #[test]
    fn precise_wheel_accumulates_and_batches() {
        let mut wheel = Wheel::default();
        for _ in 0..7 {
            wheel.push(15);
        }
        assert_eq!(wheel.drain(), 0);
        wheel.push(15);
        wheel.push(240);
        assert_eq!(wheel.drain(), 3);
        wheel.push(100);
        wheel.push(-60);
        assert_eq!(wheel.drain(), 0);
        wheel.push(-60);
        assert_eq!(wheel.drain(), -1);
        wheel.push(120);
        wheel.push(-120);
        assert_eq!(wheel.drain(), 0);
    }
    #[test]
    fn snap_negative_monitor_and_window() {
        let screen = RECT {
            left: -1920,
            top: 0,
            right: 0,
            bottom: 1080,
        };
        let target = RECT {
            left: -1280,
            top: 40,
            right: -200,
            bottom: 740,
        };
        let mut r = RECT {
            left: -1906,
            top: 744,
            right: -1306,
            bottom: 844,
        };
        snap(&mut r, screen, &[target], 16);
        assert_eq!((r.left, r.top, r.right, r.bottom), (-1920, 744, -1320, 844));
        let mut r = RECT {
            left: -800,
            top: 754,
            right: -190,
            bottom: 854,
        };
        snap(&mut r, screen, &[target], 16);
        assert_eq!((r.right, r.top), (-200, 740));
    }
    #[test]
    fn preview_respects_control_bounds() {
        let screen = RECT {
            left: 0,
            top: 0,
            right: 1600,
            bottom: 900,
        };
        let host = RECT {
            left: 200,
            top: 100,
            right: 1000,
            bottom: 800,
        };
        assert_eq!(preview_slot(screen, host, 430, 350, 12), Some((1012, 275)));
        assert!(preview_slot(screen, host, 700, 350, 12).is_none());
        assert!(preview_slot(screen, screen, 350, 100, 12).is_none());
    }
    #[test]
    fn separate_alpha() {
        assert_eq!(dim_alpha(&serde_json::json!({})), 128);
        assert_eq!(dim_alpha(&serde_json::json!({"opacity":0,"idleOpacity":40})), 102);
        let bg = over(0, 0x101010, 128);
        assert_eq!(bg, 0x80080808);
        assert_eq!(over(bg, 0xabcdef, 255), 0xffabcdef);
    }
}
