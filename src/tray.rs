use crate::{wide, PIN, QUIT, WAKE};
use std::{mem::size_of, ptr::null_mut, sync::OnceLock};
use windows_sys::{
    core::w,
    Win32::{
        Foundation::*,
        Graphics::Gdi::*,
        System::LibraryLoader::*,
        UI::{
            Controls::{
                DRAWITEMSTRUCT, MEASUREITEMSTRUCT, ODS_CHECKED, ODS_DISABLED, ODS_GRAYED,
                ODS_SELECTED, ODT_MENU,
            },
            HiDpi::GetDpiForWindow,
        },
        UI::{Shell::*, WindowsAndMessaging::*},
    },
};

const CALLBACK: u32 = WM_APP + 28;
pub const OPEN: usize = 10;
pub const MENU: usize = 11;
pub const SHOW: usize = 12;
pub const STOP: usize = 13;
pub const RECOVER: usize = 14;
pub const PASS: usize = 15;
static RESTART: OnceLock<u32> = OnceLock::new();

pub unsafe fn dispatch(h: HWND, message: u32, lp: LPARAM) -> bool {
    let action = if message == CALLBACK {
        match (lp as u32) & 0xffff {
            NIN_SELECT | 1025 => OPEN, // NIN_KEYSELECT
            WM_LBUTTONUP if (lp as u32) >> 16 == 0 => OPEN,
            WM_CONTEXTMENU => MENU,
            WM_RBUTTONUP if (lp as u32) >> 16 == 0 => MENU,
            _ => return true,
        }
    } else if message != 0 && RESTART.get() == Some(&message) {
        RECOVER
    } else {
        return false;
    };
    PostMessageW(h, WAKE, action, 0);
    true
}

pub struct Tray {
    data: NOTIFYICONDATAW,
    pub added: bool,
    v4: bool,
    locale: usize,
}
impl Tray {
    pub unsafe fn new(h: HWND) -> Self {
        RESTART.get_or_init(|| RegisterWindowMessageW(w!("TaskbarCreated")));
        let icon = LoadImageW(
            GetModuleHandleW(null_mut()),
            crate::APP_ICON,
            IMAGE_ICON,
            GetSystemMetrics(SM_CXSMICON),
            GetSystemMetrics(SM_CYSMICON),
            LR_DEFAULTCOLOR,
        );
        let data = NOTIFYICONDATAW {
            cbSize: size_of::<NOTIFYICONDATAW>() as u32,
            hWnd: h,
            uID: 1,
            uFlags: NIF_ICON | NIF_MESSAGE | NIF_TIP | NIF_SHOWTIP,
            uCallbackMessage: CALLBACK,
            hIcon: icon,
            ..Default::default()
        };
        let mut this = Self {
            data,
            added: false,
            v4: false,
            locale: 0,
        };
        this.update(false);
        this
    }
    pub unsafe fn language(&mut self, language: Option<&str>, running: bool) {
        self.locale = match language {
            Some("en") => 1,
            Some("ja") => 2,
            _ => 0,
        };
        self.update(running)
    }
    pub unsafe fn update(&mut self, running: bool) {
        if self.data.hIcon.is_null() {
            return;
        }
        let tip = wide(if running {
            [
                "译浮if · 正在处理音频",
                "译浮if · Processing audio",
                "译浮if · 音声処理中",
            ][self.locale]
        } else {
            [
                "译浮if · 点击打开控制面板",
                "译浮if · Open panel",
                "译浮if · パネルを開く",
            ][self.locale]
        });
        self.data.szTip[..tip.len()].copy_from_slice(&tip);
        if self.added && Shell_NotifyIconW(NIM_MODIFY, &self.data) != 0 {
            return;
        }
        self.added = Shell_NotifyIconW(NIM_ADD, &self.data) != 0;
        if self.added {
            self.data.Anonymous.uVersion = NOTIFYICON_VERSION_4;
            self.v4 = Shell_NotifyIconW(NIM_SETVERSION, &self.data) != 0;
        }
    }
    pub unsafe fn subtitle_menu(&self, pinned: bool, reviewing: bool) {
        let menu = CreatePopupMenu();
        if menu.is_null() {
            return;
        }
        for (i, (id, state)) in [
            (PIN, if pinned { MF_CHECKED } else { 0 }),
            (PASS, 0),
            (crate::LIVE, if reviewing { 0 } else { MF_GRAYED }),
            (OPEN, 0),
        ]
        .into_iter()
        .enumerate()
        {
            // Store compact indices, never pointers to temporary strings.
            let tag = MENU_BASE + i * 3 + self.locale;
            AppendMenuW(menu, MF_OWNERDRAW | state, id, tag as *const u16);
        }
        self.show_menu(menu, false)
    }
    pub unsafe fn popup(&self, running: bool, shown: bool, pinned: bool, pass: bool) {
        let menu = CreatePopupMenu();
        if menu.is_null() {
            return;
        }
        let item = |id: usize, label: &str, flags: u32| {
            AppendMenuW(menu, MF_STRING | flags, id, wide(label).as_ptr());
        };
        item(
            OPEN,
            ["打开译浮if", "Open 译浮if", "译浮if を開く"][self.locale],
            0,
        );
        item(
            SHOW,
            if shown {
                ["隐藏字幕窗", "Hide subtitles", "字幕を隠す"][self.locale]
            } else {
                ["显示字幕窗", "Show subtitles", "字幕を表示"][self.locale]
            },
            0,
        );
        item(
            PIN,
            ["字幕置顶", "Always on top", "最前面に固定"][self.locale],
            if pinned { MF_CHECKED } else { 0 },
        );
        item(
            PASS,
            [
                "字幕点击穿透",
                "Click-through subtitles",
                "字幕をクリック透過",
            ][self.locale],
            if pass { MF_CHECKED } else { 0 },
        );
        if running {
            item(STOP, ["停止翻译", "Stop", "停止"][self.locale], 0)
        }
        AppendMenuW(menu, MF_SEPARATOR, 0, null_mut());
        item(
            QUIT,
            ["退出译浮if", "Quit 译浮if", "译浮if を終了"][self.locale],
            0,
        );
        self.show_menu(menu, true)
    }
    unsafe fn show_menu(&self, menu: HMENU, from_tray: bool) {
        let h = self.data.hWnd;
        let mut p = POINT::default();
        GetCursorPos(&mut p);
        SetForegroundWindow(h);
        let id = TrackPopupMenu(
            menu,
            TPM_RIGHTBUTTON | TPM_RETURNCMD | TPM_NONOTIFY,
            p.x,
            p.y,
            0,
            h,
            null_mut(),
        );
        DestroyMenu(menu);
        PostMessageW(h, WM_NULL, 0, 0);
        if id > 0 {
            PostMessageW(h, WAKE, id as _, 0);
        } else if from_tray && self.v4 {
            Shell_NotifyIconW(NIM_SETFOCUS, &self.data);
        }
    }
}
impl Drop for Tray {
    fn drop(&mut self) {
        unsafe {
            if self.added {
                Shell_NotifyIconW(NIM_DELETE, &self.data);
            }
            if !self.data.hIcon.is_null() {
                DestroyIcon(self.data.hIcon);
            }
        }
    }
}

const MENU_BASE: usize = 0x594600;
const ITEMS: [(&str, [&str; 3]); 4] = [
    ("\u{e718}", ["保持置顶", "Always on top", "最前面に固定"]),
    ("\u{e962}", ["点击穿透", "Click-through", "クリック透過"]),
    (
        "\u{e74b}",
        ["返回最新字幕", "Return to live", "最新の字幕に戻る"],
    ),
    ("\u{e713}", ["打开译浮if", "Open 译浮if", "译浮if を開く"]),
];
pub unsafe fn draw_menu(hwnd: HWND, msg: u32, lp: LPARAM) -> bool {
    if lp == 0 {
        return false;
    }
    let valid = |data: usize| (MENU_BASE..MENU_BASE + ITEMS.len() * 3).contains(&data);
    let dpi = GetDpiForWindow(hwnd).max(96) as i32;
    let px = |n: i32| (n * dpi + 48) / 96;
    if msg == WM_MEASUREITEM {
        let m = &mut *(lp as *mut MEASUREITEMSTRUCT);
        if m.CtlType != ODT_MENU || !valid(m.itemData) {
            return false;
        }
        m.itemWidth = px(192) as u32;
        m.itemHeight = px(40) as u32;
        return true;
    }
    let d = &*(lp as *const DRAWITEMSTRUCT);
    if d.CtlType != ODT_MENU || !valid(d.itemData) {
        return false;
    }
    let index = d.itemData - MENU_BASE;
    let (glyph, labels) = ITEMS[index / 3];
    let dc = d.hDC;
    let saved = SaveDC(dc);
    let off = d.itemState & (ODS_DISABLED | ODS_GRAYED) != 0;
    let hot = !off && d.itemState & ODS_SELECTED != 0;
    let checked = d.itemState & ODS_CHECKED != 0;
    let brush = CreateSolidBrush(if hot { 0xffeddd } else { 0xfffbf7 });
    FillRect(dc, &d.rcItem, brush);
    DeleteObject(brush);
    SetBkMode(dc, TRANSPARENT as _);
    let draw = |text: &str, left: i32, end: i32, icon: bool| {
        let face = if icon {
            "Segoe MDL2 Assets"
        } else {
            ["Microsoft YaHei UI", "Segoe UI", "Yu Gothic UI"][index % 3]
        };
        let font = CreateFontW(
            -px(if icon { 16 } else { 14 }),
            0,
            0,
            0,
            if checked && !icon { 600 } else { 400 },
            0,
            0,
            0,
            DEFAULT_CHARSET as _,
            0,
            0,
            CLEARTYPE_QUALITY as _,
            0,
            wide(face).as_ptr(),
        );
        let prev = SelectObject(dc, font);
        SetTextColor(
            dc,
            if off {
                0xb6a18b
            } else if icon || hot || checked {
                0xac591d
            } else {
                0x603e20
            },
        );
        let mut r = d.rcItem;
        r.left += px(left);
        r.right -= px(end);
        DrawTextW(
            dc,
            wide(text).as_ptr(),
            -1,
            &mut r,
            DT_SINGLELINE | DT_NOPREFIX | DT_VCENTER | DT_END_ELLIPSIS,
        );
        SelectObject(dc, prev);
        DeleteObject(font);
    };
    draw(glyph, 14, 0, true);
    draw(labels[index % 3], 42, 34, false);
    if checked {
        draw("\u{e73e}", 174, 2, true)
    }
    RestoreDC(dc, saved);
    true
}
