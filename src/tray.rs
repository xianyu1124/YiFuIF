use crate::{menu, wide, PIN, QUIT, WAKE};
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
    theme: usize,
    menu: menu::PopupMenu,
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
            theme: 0,
            menu: menu::PopupMenu::new(h),
        };
        this.update(false);
        this
    }
    pub fn menu_open(&self) -> bool {
        self.menu.is_open()
    }
    pub fn theme(&mut self, theme: Option<&str>) {
        self.theme = match theme {
            Some("forest") => 1,
            Some("amber") => 2,
            Some("dark") => 3,
            _ => 0,
        };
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
        // NOTIFYICONDATAW is packed on i686. Build the UTF-16 text on aligned storage.
        let mut text = [0u16; 128];
        text[..tip.len()].copy_from_slice(&tip);
        self.data.szTip = text;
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
        let l = self.locale;
        let items = vec![
            menu::Item::action(PIN, "\u{e718}", ["保持置顶", "Always on top", "最前面に固定"][l])
                .checked(pinned),
            menu::Item::action(PASS, "\u{e962}", ["点击穿透", "Click-through", "クリック透過"][l]),
            menu::Item::action(
                crate::LIVE,
                "\u{e74b}",
                ["返回最新字幕", "Return to live", "最新の字幕に戻る"][l],
            )
            .disabled(!reviewing),
            menu::Item::separator(),
            menu::Item::action(SHOW, "\u{e7b3}", ["隐藏字幕窗", "Hide subtitles", "字幕を隠す"][l]),
            menu::Item::action(OPEN, "\u{e8a7}", ["打开译浮if", "Open 译浮if", "译浮if を開く"][l]),
        ];
        self.menu.open(items, l, self.theme, false);
    }
    pub unsafe fn popup(&self, running: bool, shown: bool, pinned: bool, pass: bool) {
        let l = self.locale;
        let mut items = vec![
            menu::Item::action(OPEN, "\u{e8a7}", ["打开译浮if", "Open 译浮if", "译浮if を開く"][l]),
            menu::Item::action(
                SHOW,
                "\u{e7b3}",
                if shown {
                    ["隐藏字幕窗", "Hide subtitles", "字幕を隠す"][l]
                } else {
                    ["显示字幕窗", "Show subtitles", "字幕を表示"][l]
                },
            ),
            menu::Item::action(PIN, "\u{e718}", ["字幕置顶", "Always on top", "最前面に固定"][l])
                .checked(pinned),
            menu::Item::action(
                PASS,
                "\u{e962}",
                [
                    "字幕点击穿透",
                    "Click-through subtitles",
                    "字幕をクリック透過",
                ][l],
            )
            .checked(pass),
        ];
        if running {
            items.push(menu::Item::action(
                STOP,
                "\u{e71a}",
                ["停止翻译", "Stop", "停止"][l],
            ));
        }
        items.push(menu::Item::separator());
        items.push(
            menu::Item::action(QUIT, "\u{e7e8}", ["退出译浮if", "Quit 译浮if", "译浮if を終了"][l])
                .danger(),
        );
        self.menu.open(items, l, self.theme, true);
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
