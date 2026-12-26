//! Windows font families and private, opt-in TTF/OTF files.
use crate::{worker, App};
use base64::prelude::*;
use serde_json::{json, Value};
use sha2::{Digest, Sha256};
use std::{
    collections::{BTreeMap, BTreeSet},
    io::Read,
    path::Path,
    ptr::null,
};
use windows_sys::Win32::{Foundation::*, Graphics::Gdi::*};

const LIMIT: u64 = 32 * 1024 * 1024;
fn valid(name: &str) -> bool {
    !name.is_empty()
        && !name.starts_with('@')
        && name.encode_utf16().count() < 32
        && !name.chars().any(char::is_control)
}
unsafe extern "system" fn collect(
    font: *const LOGFONTW,
    _: *const TEXTMETRICW,
    _: u32,
    data: LPARAM,
) -> i32 {
    let face = &(*font).lfFaceName;
    let name =
        String::from_utf16_lossy(&face[..face.iter().position(|&x| x == 0).unwrap_or(face.len())]);
    if valid(&name) {
        (*(data as *mut BTreeSet<String>)).insert(name);
    }
    1
}
fn installed() -> BTreeSet<String> {
    let mut names = BTreeSet::<String>::new();
    unsafe {
        let dc = CreateCompatibleDC(std::ptr::null_mut());
        if !dc.is_null() {
            let filter = LOGFONTW {
                lfCharSet: DEFAULT_CHARSET,
                ..Default::default()
            };
            EnumFontFamiliesExW(
                dc,
                &filter,
                Some(collect),
                (&mut names as *mut BTreeSet<String>) as _,
                0,
            );
            DeleteDC(dc);
        }
    }
    names
}
fn read_font(path: &Path) -> Option<(String, Vec<u8>, String)> {
    use std::os::windows::fs::MetadataExt;
    let ext = path.extension()?.to_str()?.to_ascii_lowercase();
    if !matches!(ext.as_str(), "ttf" | "otf")
        || !path.is_absolute()
        || path.to_string_lossy().starts_with(r"\\")
    {
        return None;
    }
    let meta = path.symlink_metadata().ok()?;
    if !meta.is_file() || meta.file_attributes() & 0x400 != 0 || meta.len() > LIMIT {
        return None;
    }
    let mut bytes = Vec::with_capacity(meta.len() as usize);
    std::fs::File::open(path)
        .ok()?
        .take(LIMIT + 1)
        .read_to_end(&mut bytes)
        .ok()?;
    if bytes.len() as u64 != meta.len() || bytes.starts_with(b"ttcf") {
        return None;
    }
    use read_fonts::{types::NameId, FontRef, TableProvider};
    let face = FontRef::new(&bytes).ok()?;
    face.head().ok()?;
    face.hhea().ok()?;
    face.maxp().ok()?;
    let names = face.name().ok()?;
    let name = names
        .name_record()
        .iter()
        .filter(|n| n.name_id() == NameId::FAMILY_NAME && matches!(n.platform_id(), 0 | 3))
        .filter_map(|n| {
            let text = n.string(names.string_data()).ok()?;
            // Windows family names fit in LF_FACESIZE, including the terminator.
            let name: String = text.chars().take(32).collect();
            valid(&name).then_some((n.language_id() != 0x409, name))
        })
        .min_by_key(|(rank, _)| *rank)?
        .1;
    let digest = format!("{:x}", Sha256::digest(&bytes));
    Some((name, bytes, digest))
}

struct Handle(HANDLE);
impl Drop for Handle {
    fn drop(&mut self) {
        unsafe {
            RemoveFontMemResourceEx(self.0);
        }
    }
}
fn register(bytes: &[u8]) -> Option<Handle> {
    let mut count = 0u32;
    let h = unsafe {
        AddFontMemResourceEx(
            bytes.as_ptr().cast(),
            bytes.len() as u32,
            null(),
            &raw mut count,
        )
    };
    if h.is_null() {
        None
    } else {
        Some(Handle(h))
    }
}

#[derive(Default)]
pub struct Library {
    active: BTreeMap<String, Handle>,
}
impl App {
    pub(super) fn send_fonts(&self) {
        let custom = self.cfg["_fontFiles"]
            .as_object()
            .map(|m| m.keys().collect::<Vec<_>>())
            .unwrap_or_default();
        self.post(json!({"kind":"fontList","items":installed(),"custom":custom}));
    }
    pub(super) unsafe fn pick_font(&mut self, msg: &Value) {
        let Some(key @ ("fontA" | "fontB")) = msg["key"].as_str() else {
            return;
        };
        let Some(path) =
            worker::pick_filtered(self.h, &crate::wide("TrueType / OpenType\0*.ttf;*.otf\0\0"))
        else {
            return;
        };
        let Some((name, bytes, digest)) = read_font(Path::new(&path)) else {
            self.note("请选择有效的本地 TTF 或 OTF 字体文件（最多 32 MiB）", true);
            return;
        };
        let Some(handle) = register(&bytes) else {
            self.note("无法加载此字体，请选择其他字体", true);
            return;
        };
        self.fonts.active.insert(name.clone(), handle);
        self.cfg["_fontFiles"][&name] = json!({"path":path,"hash":digest});
        self.save_later();
        if self.cfg[key] == name && self.overlay.visible {
            self.draw();
        }
        self.preview_font(&name, &bytes);
        self.post(json!({"kind":"fontSelected","key":key,"name":name}));
    }
    // The WebView runs in another process. Mirror only selected font bytes,
    // never a file path, and bound the size of each script handed to WebView2.
    fn preview_font(&self, name: &str, bytes: &[u8]) {
        for (i, chunk) in bytes.chunks(192 * 1024).enumerate() {
            self.post(json!({"kind":"fontData","name":name,"offset":i*192*1024,
                "length":bytes.len(),"data":BASE64_STANDARD.encode(chunk)}));
        }
    }
    pub(super) fn sync_fonts(&mut self, reload: bool) {
        let selected = ["fontA", "fontB"]
            .iter()
            .filter_map(|k| self.cfg[*k].as_str().map(str::to_owned))
            .collect::<BTreeSet<_>>();
        self.fonts.active.retain(|name, _| selected.contains(name));
        if reload {
            self.fonts.active.clear();
        }
        for name in selected {
            if self.fonts.active.contains_key(&name) {
                continue;
            }
            let file = &self.cfg["_fontFiles"][&name];
            let Some(path) = file["path"].as_str() else {
                continue;
            };
            if let Some((_, bytes, _)) = read_font(Path::new(path))
                .filter(|(n, _, hash)| *n == name && file["hash"] == *hash)
            {
                if let Some(handle) = register(&bytes) {
                    self.fonts.active.insert(name.clone(), handle);
                    self.preview_font(&name, &bytes);
                    continue;
                }
            }
            self.note("自定义字体已移动或更改，请重新选择字体文件", true);
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn system_and_private_fonts() {
        assert!(!installed().is_empty());
        assert!(!valid("@Vertical") && !valid("a\nb") && !valid(&"X".repeat(32)));
        assert!(read_font(Path::new("bad.ttf")).is_none());
        let path =
            std::path::PathBuf::from(std::env::var_os("WINDIR").unwrap()).join("Fonts/arial.ttf");
        if path.is_file() {
            let (name, data, hash) = read_font(&path).unwrap();
            assert!(!name.is_empty() && hash.len() == 64);
            assert!(register(&data).is_some());
        }
    }
}
