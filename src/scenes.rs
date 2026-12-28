//! Preview backgrounds. Only send raster bytes to the local WebView, never the
//! user's filesystem path. A panel message cannot request an arbitrary file.
use super::Bus;
use base64::{engine::general_purpose::STANDARD, Engine};
use serde_json::json;
use std::{
    fs,
    io::Read,
    path::{Path, PathBuf},
};
use windows_sys::Win32::UI::WindowsAndMessaging::{SystemParametersInfoW, SPI_GETDESKWALLPAPER};

pub const EVENT: u64 = u64::MAX - 5;
const MAX_FILE: u64 = 16 * 1024 * 1024;

fn desktop() -> Option<PathBuf> {
    let mut path = [0u16; 260];
    let ok = unsafe {
        SystemParametersInfoW(
            SPI_GETDESKWALLPAPER,
            path.len() as u32,
            path.as_mut_ptr().cast(),
            0,
        )
    };
    let end = path.iter().position(|&v| v == 0)?;
    if ok == 0 || end < 4 || path[1] != b':' as u16 {
        return None;
    }
    Some(PathBuf::from(String::from_utf16(&path[..end]).ok()?))
}

fn read_image(path: &Path) -> Option<String> {
    let info = fs::metadata(path).ok()?;
    if !info.is_file() || info.len() > MAX_FILE {
        return None;
    }
    let mut bytes = Vec::with_capacity(info.len() as usize);
    fs::File::open(path)
        .ok()?
        .take(MAX_FILE)
        .read_to_end(&mut bytes)
        .ok()?;
    let mime = match bytes.as_slice() {
        [0xff, 0xd8, 0xff, ..] => "jpeg",
        [137, 80, 78, 71, 13, 10, 26, 10, ..] => "png",
        [b'B', b'M', ..] => "bmp",
        [b'R', b'I', b'F', b'F', _, _, _, _, b'W', b'E', b'B', b'P', ..] => "webp",
        _ => return None,
    };
    Some(format!("data:image/{mime};base64,{}", STANDARD.encode(bytes)))
}

fn scene(name: &str) -> Option<String> {
    match name {
        "desktop" => desktop().as_deref().and_then(read_image).or_else(|| {
            let path = PathBuf::from(std::env::var_os("APPDATA")?)
                .join(r"Microsoft\Windows\Themes\TranscodedWallpaper");
            read_image(&path)
        }),
        "lake" | "dawn" => {
            let root = PathBuf::from(std::env::var_os("SystemRoot")?).join(r"Web\Wallpaper\ThemeC");
            let files = if name == "lake" {
                ["img29.jpg", "img28.jpg"]
            } else {
                ["img30.jpg", "img31.jpg"]
            };
            files.iter().find_map(|file| read_image(&root.join(file)))
        }
        _ => None,
    }
}

pub fn request(bus: &Bus, name: &str) {
    if !matches!(name, "lake" | "dawn" | "desktop") {
        return;
    }
    let name = name.to_owned();
    let bus = bus.clone();
    std::thread::spawn(move || {
        let image = scene(&name);
        bus.send(EVENT, json!({"kind":"sceneImage", "name":name, "image":image}));
    });
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn scene_names_are_closed() {
        assert!(scene("../config").is_none());
        assert!(scene("file:///C:/Windows/win.ini").is_none());
        assert!(read_image(Path::new("Cargo.toml")).is_none());
    }
}
