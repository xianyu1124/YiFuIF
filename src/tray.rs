use crate::{wide, PIN, QUIT, WAKE};
use std::{mem::size_of, ptr::null_mut, sync::OnceLock};
use windows_sys::{
    core::w,
    Win32::{
        Foundation::*,
        System::LibraryLoader::*,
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
        for (id, labels, state) in [
            (
                PIN,
                ["保持置顶", "Always on top", "最前面に固定"],
                if pinned { MF_CHECKED } else { 0 },
            ),
            (PASS, ["点击穿透", "Click-through", "クリック透過"], 0),
            (
                crate::LIVE,
                ["返回最新字幕", "Return to live", "最新の字幕に戻る"],
                if reviewing { 0 } else { MF_GRAYED },
            ),
        ] {
            AppendMenuW(
                menu,
                MF_STRING | state,
                id,
                wide(labels[self.locale]).as_ptr(),
            );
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
