fn main() {
    println!("cargo:rerun-if-changed=ui/Luma.ico");
    println!("cargo:rerun-if-changed=ui/icon.svg");
    let mut res = tauri_winres::WindowsResource::new();
    res.set_icon_with_id("ui/Luma.ico", "101")
        .set("OriginalFilename", "YiFuIF.exe")
        .set("InternalName", "YiFuIF")
        .set("ProductName", "译浮if")
        .set("CompanyName", "xianyu1124")
        .set("LegalCopyright", "© 2026 YiFuIF contributors")
        .set("FileDescription", "译浮if · 双语实时字幕");
    res.compile().unwrap();
}
