use crate::{data_dir, wide};
use serde_json::{json, Value};
use sha2::{Digest, Sha256};
use std::{
    collections::VecDeque,
    fs::{self, File, OpenOptions},
    io::{self, Write},
    path::{Path, PathBuf},
    ptr::null_mut,
    sync::{Mutex, OnceLock},
};
use windows_sys::Win32::{
    Foundation::*,
    System::{Com::CoTaskMemFree, SystemInformation::GetLocalTime},
    UI::{Shell::*, WindowsAndMessaging::SW_SHOWNORMAL},
};

pub fn now() -> String {
    let mut t = SYSTEMTIME::default();
    unsafe { GetLocalTime(&mut t) }
    format!(
        "{:04}-{:02}-{:02} {:02}:{:02}:{:02}.{:03}",
        t.wYear, t.wMonth, t.wDay, t.wHour, t.wMinute, t.wSecond, t.wMilliseconds
    )
}
fn stem() -> String {
    format!("Luma-{}", now().replace(' ', "_").replace([':', '.'], "-"))
}
pub fn stamp(ms: u64) -> String {
    format!(
        "{:02}:{:02}:{:02},{:03}",
        ms / 3600000,
        ms / 60000 % 60,
        ms / 1000 % 60,
        ms % 1000
    )
}
fn normalize_path(path: &Path) -> PathBuf {
    let mut existing = path.to_path_buf();
    let mut tail = Vec::new();
    while !existing.exists() {
        let Some(name) = existing.file_name() else {
            break;
        };
        tail.push(name.to_os_string());
        let Some(parent) = existing.parent() else {
            break;
        };
        existing = parent.to_path_buf();
    }
    let mut base = existing.canonicalize().unwrap_or(existing);
    for part in tail.into_iter().rev() {
        base.push(part);
    }
    PathBuf::from(
        base.to_string_lossy()
            .trim_start_matches(r"\\?\")
            .to_lowercase(),
    )
}
pub(crate) fn is_inside(path: &Path, root: &Path) -> bool {
    normalize_path(path).starts_with(normalize_path(root))
}
pub fn inside_app_dir(path: &Path) -> bool {
    let app = crate::worker::paths().1;
    #[cfg(test)]
    if is_inside(path, &data_dir()) {
        return false;
    }
    is_inside(path, &app)
}
pub fn default_backup_dir() -> PathBuf {
    #[cfg(test)]
    {
        data_dir().join("Backups")
    }
    #[cfg(not(test))]
    {
        let app = crate::worker::paths().1;
        for candidate in [
            app.parent().filter(|p| p.parent().is_some() && !p.to_string_lossy().to_ascii_lowercase().starts_with("c:"))
                .map(|p| p.join("YiFuIF-Backups")),
            std::env::var_os("LOCALAPPDATA").map(|p| PathBuf::from(p).join("YiFuIF").join("Backups")),
            std::env::var_os("USERPROFILE")
                .map(|p| PathBuf::from(p).join("Documents").join("YiFuIF").join("Backups")),
            std::env::var_os("APPDATA").map(|p| PathBuf::from(p).join("YiFuIF").join("Backups")),
            app.parent().map(|p| p.join("YiFuIF-Backups")),
        ]
        .into_iter()
        .flatten()
        {
            if candidate.is_absolute() && !is_inside(&candidate, &app) {
                return candidate;
            }
        }
        PathBuf::from(r"C:\YiFuIF-Backups")
    }
}
pub fn dir(cfg: &Value, backup: bool) -> PathBuf {
    if backup {
        cfg["backupDir"]
            .as_str()
            .map(PathBuf::from)
            .filter(|p| p.is_absolute() && !inside_app_dir(p))
            .unwrap_or_else(default_backup_dir)
    } else {
        cfg["recordDir"]
            .as_str()
            .map(PathBuf::from)
            .filter(|p| p.is_absolute())
            .unwrap_or_else(|| data_dir().join("Records"))
    }
}
pub fn paths(cfg: &Value) -> Value {
    json!({"kind":"paths","data":data_dir(),"records":dir(cfg,false),"backups":dir(cfg,true)})
}
pub unsafe fn choose(owner: HWND) -> Option<String> {
    let title = wide("选择本地文件夹");
    let mut name = [0u16; 260];
    let info = BROWSEINFOW {
        hwndOwner: owner,
        pszDisplayName: name.as_mut_ptr(),
        lpszTitle: title.as_ptr(),
        ulFlags: BIF_RETURNONLYFSDIRS | BIF_NEWDIALOGSTYLE,
        ..Default::default()
    };
    let pidl = SHBrowseForFolderW(&info);
    if pidl.is_null() {
        return None;
    }
    let ok = SHGetPathFromIDListW(pidl, name.as_mut_ptr());
    CoTaskMemFree(pidl.cast());
    if ok == 0 {
        return None;
    }
    let value = String::from_utf16_lossy(&name[..name.iter().position(|c| *c == 0)?]);
    Path::new(&value).is_dir().then_some(value)
}
pub unsafe fn open(owner: HWND, path: &str) -> bool {
    let op = wide("open");
    let value = wide(path);
    (ShellExecuteW(
        owner,
        op.as_ptr(),
        value.as_ptr(),
        null_mut(),
        null_mut(),
        SW_SHOWNORMAL,
    ) as isize)
        > 32
}

static LINES: OnceLock<Mutex<VecDeque<String>>> = OnceLock::new();
pub fn logs() -> PathBuf {
    data_dir().join("Logs")
}
pub fn tail() -> Vec<String> {
    LINES
        .get_or_init(|| {
            let text = fs::read_to_string(logs().join("app.log")).unwrap_or_default();
            let mut recent: Vec<_> = text.lines().rev().take(120).map(str::to_string).collect();
            recent.reverse();
            Mutex::new(recent.into())
        })
        .lock()
        .unwrap_or_else(|e| e.into_inner())
        .iter()
        .cloned()
        .collect()
}
pub fn log(level: &str, safe: &str) -> String {
    let line = format!(
        "{}  {:5}  {}",
        now(),
        level,
        safe.replace(['\n', '\r'], " ")
            .chars()
            .take(360)
            .collect::<String>()
    );
    if LINES.get().is_none() {
        let _ = tail();
    }
    let mut store = LINES
        .get()
        .unwrap()
        .lock()
        .unwrap_or_else(|e| e.into_inner());
    if store.len() >= 300 {
        store.pop_front();
    }
    store.push_back(line.clone());
    let dir = logs();
    let path = dir.join("app.log");
    let _ = fs::create_dir_all(&dir);
    if path
        .metadata()
        .map(|m| m.len() > 1_048_576)
        .unwrap_or(false)
    {
        let _ = fs::rename(&path, dir.join("app.previous.log"));
    }
    if let Ok(mut f) = OpenOptions::new().create(true).append(true).open(path) {
        let _ = writeln!(f, "{line}");
    }
    line
}

#[derive(Default)]
pub struct Journal {
    pub recent: VecDeque<Value>,
    pub offset: usize,
    files: Option<Pair>,
    mirror: Option<Pair>,
    live_txt: Option<LiveFile>,
    translated_srt: Option<LiveFile>,
    translated_seq: usize,
    translated_failed: bool,
    pub name: String,
    pub root: Option<PathBuf>,
    seq: usize,
    failed: bool,
}
struct Pair {
    md: File,
    srt: File,
}
impl Pair {
    // The Windows clock can return identical millisecond timestamps. Keep
    // existing files intact and use one shared stem for all session outputs.
    fn unique(path: &Path, stamp: &str, cfg: &Value) -> io::Result<(String, Self)> {
        for serial in 0..=999 {
            let name = if serial == 0 {
                stamp.to_owned()
            } else {
                format!("{:.28}-{serial:03}", stamp)
            };
            if ["srt", "audio.wav", "mic.wav"].iter().any(|ext|
                path.join(format!("{name}.{ext}")).symlink_metadata().is_ok()) {
                continue;
            }
            match Self::new(path, &name, cfg) {
                Ok(pair) => return Ok((name, pair)),
                Err(err) if err.kind() == io::ErrorKind::AlreadyExists => continue,
                Err(err) => return Err(err),
            }
        }
        Err(io::ErrorKind::AlreadyExists.into())
    }
    fn new(path: &Path, name: &str, cfg: &Value) -> io::Result<Self> {
        fs::create_dir_all(path)?;
        let mut md = File::create_new(path.join(format!("{name}.md")))?;
        let srt = File::create_new(path.join(format!("{name}.srt")))?;
        let note = match cfg["uiLanguage"].as_str() {
            Some("en") => "Timestamps are relative to the start of this input, in milliseconds.",
            Some("ja") => "時刻は入力開始を基準とし、ミリ秒単位で記録します。",
            _ => "时间轴以本次输入起点为零，单位精确到毫秒。",
        };
        writeln!(md, "# 译浮if · {}\n\n{note}\n", now())?;
        Ok(Self { md, srt })
    }
    fn append(&mut self, n: usize, item: &Value) -> io::Result<()> {
        let clean = |k: &str| {
            item[k]
                .as_str()
                .unwrap_or("")
                .replace(['\n', '\r', '\0'], " ")
        };
        let spk = speaker_prefix(item["speaker"].as_str(), None);
        let (raw_a, b) = (clean("a"), clean("b"));
        let a = if spk.is_empty() || raw_a.is_empty() {
            raw_a
        } else {
            format!("{spk}{raw_a}")
        };
        let start = item["start"].as_u64().unwrap_or(0);
        let end = item["end"].as_u64().unwrap_or(0).max(start + 1);
        let timing = format!("{} --> {}", stamp(start), stamp(end));
        let mut body = a;
        if !b.is_empty() {
            body.push_str("\r\n");
            body.push_str(&b)
        }
        self.srt
            .write_all(format!("{n}\r\n{timing}\r\n{body}\r\n\r\n").as_bytes())?;
        // Indented Markdown code keeps subtitle text literal, including links and HTML.
        writeln!(
            self.md,
            "## {n} · \x60{timing}\x60\n\n    {}\n",
            body.replace("\r\n", "\n    ")
        )?;
        Ok(())
    }
}
// A user-defined "result.srt" is indistinguishable from an unrelated file
// by name alone. Keep only hashes, scoped to the matching journal session.
struct LiveFile {
    file: File,
    receipt: Option<(String, String, Sha256)>,
}

impl Write for LiveFile {
    fn write(&mut self, buf: &[u8]) -> io::Result<usize> {
        let written = self.file.write(buf)?;
        if let Some((_, _, hash)) = &mut self.receipt {
            hash.update(&buf[..written]);
        }
        Ok(written)
    }
    fn flush(&mut self) -> io::Result<()> {
        self.file.flush()
    }
}

pub(crate) fn output_index() -> PathBuf {
    let index = data_dir().join("OutputIndex");
    // Parallel fixtures can emit the same millisecond session ID in distinct
    // record roots. Give each test a private receipt namespace.
    #[cfg(test)]
    let index = index.join(format!("{}-{:?}", std::process::id(), std::thread::current().id()));
    index
}

pub(crate) fn output_key(name: &str) -> String {
    format!("{:x}", Sha256::digest(name.as_bytes()))
}

impl Drop for LiveFile {
    fn drop(&mut self) {
        let Some((id, key, hash)) = self.receipt.take() else {
            return;
        };
        if !self.file.metadata().is_ok_and(|m| m.len() > 0) {
            return;
        }
        let dir = output_index();
        if fs::create_dir_all(&dir).is_ok() && !dir.is_symlink() {
            if let Ok(mut f) = File::create_new(dir.join(id)) {
                let _ = writeln!(f, "{} {:x}", key, hash.finalize());
            }
        }
    }
}

fn live_file(dir: &Path, name: &str, session: &str, ext: &str) -> io::Result<LiveFile> {
    let name = name.trim();
    let base = match name.rsplit_once('.') {
        Some((stem, suffix)) if suffix.eq_ignore_ascii_case(ext) => stem,
        _ => name,
    };
    let base = if base.is_empty() { session } else { base };
    if !matches!(ext, "txt" | "srt")
        || (ext == "srt" && valid(base))
        || base.len() > 240
        || base.starts_with('.')
        || base.ends_with([' ', '.'])
        || base.contains(['/', '\\', ':', '*', '?', '"', '<', '>', '|'])
        || base.chars().any(char::is_control)
    {
        return Err(io::ErrorKind::InvalidInput.into());
    }
    let first = base
        .split('.')
        .next()
        .unwrap_or("")
        .trim()
        .to_ascii_uppercase();
    if matches!(first.as_str(), "CON" | "AUX" | "PRN" | "NUL")
        || first.starts_with("LPT")
        || first.starts_with("COM") && first.len() == 4
    {
        return Err(io::ErrorKind::InvalidInput.into());
    }
    let mut filename = format!("{base}.{ext}");
    let file = match File::create_new(dir.join(&filename)) {
        Err(e) if e.kind() == io::ErrorKind::AlreadyExists => {
            filename = format!("{base}-{session}.{ext}");
            File::create_new(dir.join(&filename))
        }
        result => result,
    }?;
    let receipt = (!name.is_empty()).then(|| {
        let session = session.strip_suffix("-translated").unwrap_or(session);
        (
            format!("{session}.{ext}"),
            output_key(&filename),
            Sha256::new(),
        )
    });
    Ok(LiveFile { file, receipt })
}

impl Journal {
    pub fn start(&mut self) {
        *self = Self::default();
    }
    pub fn close(&mut self) {
        self.files = None;
        self.live_txt = None;
        self.translated_srt = None;
        self.mirror = None
    }
    // Reserve a stable session name even if the first sound is silence.
    pub fn prepare(&mut self, cfg: &Value) -> Result<(), String> {
        let mut warning = None;
        if self.files.is_none() {
            let primary = dir(cfg, false);
            self.root = Some(primary.clone());
            let (name, files) = Pair::unique(&primary, &stem(), cfg).map_err(|_| {
                self.failed = true;
                "无法创建字幕文件，请检查保存目录和磁盘空间".to_string()
            })?;
            self.name = name;
            self.files = Some(files);
            if cfg["liveTxt"] == true {
                self.live_txt = live_file(
                    &primary,
                    cfg["outputName"].as_str().unwrap_or(""),
                    &self.name,
                    "txt",
                )
                .ok();
                if self.live_txt.is_none() {
                    warning = Some("实时 TXT 创建失败，请检查文件名与保存目录")
                }
            }
            let backup = dir(cfg, true);
            if cfg["autoBackup"] != false && backup != primary {
                self.mirror = Pair::unique(&backup, &self.name, cfg).ok().map(|(_, files)| files);
                if self.mirror.is_none() {
                    warning = Some("备份目录不可写，已保留主文件")
                }
            }
        }
        warning.map_or(Ok(()), |s| Err(s.into()))
    }
    pub fn push(&mut self, item: Value, cfg: &Value) -> Result<(), String> {
        self.seq += 1;
        if self.recent.len() >= 2000 {
            self.recent.pop_front();
        }
        self.recent.push_back(item);
        if self.offset > 0 {
            self.offset = (self.offset + 1).min(self.recent.len() - 1)
        }
        if self.failed {
            return Ok(());
        }
        let issue = self.prepare(cfg).err();
        if self.failed { return Err(issue.unwrap_or_default()); }
        let mut warning = issue.as_deref();
        let row = self.recent.back().unwrap();
        // Keep the bilingual archive intact. Only successful translations receive a cue number.
        if cfg["saveTranslatedSrt"] == true && cfg["service"] != "off" && !self.translated_failed {
            if let Some(text) = row["b"].as_str().map(str::trim).filter(|s| !s.is_empty()) {
                let written = (|| -> io::Result<()> {
                    if self.translated_srt.is_none() {
                        let name = cfg["translatedName"].as_str().unwrap_or("");
                        self.translated_srt = Some(live_file(
                            self.root.as_deref().unwrap(),
                            name,
                            &format!("{}-translated", self.name),
                            "srt",
                        )?);
                    }
                    let start = row["start"].as_u64().unwrap_or(0);
                    let end = row["end"]
                        .as_u64()
                        .unwrap_or(0)
                        .max(start.saturating_add(1));
                    let cue = format!(
                        "{}\r\n{} --> {}\r\n{}{}\r\n\r\n",
                        self.translated_seq + 1,
                        stamp(start),
                        stamp(end),
                        speaker_prefix(row["speaker"].as_str().filter(|s| anonymous(s)), None),
                        text.replace(['\n', '\r', '\0'], " ")
                    );
                    self.translated_srt
                        .as_mut()
                        .unwrap()
                        .write_all(cue.as_bytes())
                })();
                if written.is_err() {
                    self.translated_srt = None;
                    self.translated_failed = true;
                    warning = Some("译文 SRT 保存失败，请检查文件名、目录与剩余空间");
                } else {
                    self.translated_seq += 1;
                }
            }
        }
        if let Some(file) = &mut self.live_txt {
            let only_b = cfg["translationOnly"] == true && cfg["service"] != "off";
            let only_a = cfg["sourceOnly"] == true && !only_b;
            let mut lines = Vec::new();
            let original = row["a"].as_str().unwrap_or("");
            if !only_b || row["singleLyric"] == true
                || (original.starts_with('🎵') && row["b"].as_str().unwrap_or("").is_empty())
            {
                lines.push(original.to_string());
            }
            if !only_a {
                if let Some(dst) = row["b"].as_str().filter(|s| !s.is_empty()) {
                    lines.push(dst.to_string())
                }
            }
            if !lines.is_empty() {
                if let Some(tag) = row["speaker"].as_str().filter(|s| anonymous(s)) {
                    lines[0].insert_str(0, &format!("[{tag}] "));
                }
                if cfg["outputTime"] != false {
                    let time = |k: &str| stamp(row[k].as_u64().unwrap_or(0)).replace(',', ".");
                    lines.insert(0, format!("{} --> {}", time("start"), time("end")));
                }
                if writeln!(file, "{}\n", lines.join("\n")).is_err() {
                    warning = Some("实时 TXT 写入失败");
                    self.live_txt = None;
                }
            }
        }
        if self.files.as_mut().unwrap().append(self.seq, row).is_err() {
            self.failed = true;
            warning = Some("字幕写入失败，请检查目录和磁盘剩余空间")
        }
        if self
            .mirror
            .as_mut()
            .is_some_and(|pair| pair.append(self.seq, row).is_err())
        {
            self.mirror = None;
            warning = Some("自动备份写入失败，请检查备份目录")
        }
        warning.map_or(Ok(()), |s| Err(s.into()))
    }
    pub fn scroll(&mut self, step: i32) {
        if step == 0 {
            self.offset = 0
        } else {
            self.offset = self
                .offset
                .saturating_add_signed(step as isize)
                .min(self.recent.len().saturating_sub(1))
        }
    }
    #[cfg(test)]
    pub fn visible(&self, count: usize, latency: bool, only: bool) -> Vec<[String; 3]> {
        self.visible_mode(count, latency, only, false)
    }
    #[cfg(test)]
    pub fn visible_mode(
        &self,
        count: usize,
        latency: bool,
        only_b: bool,
        only_a: bool,
    ) -> Vec<[String; 3]> {
        self.visible_localized(count, latency, only_b, only_a, None)
    }
    pub fn visible_localized(
        &self,
        count: usize,
        latency: bool,
        only_b: bool,
        only_a: bool,
        ui_lang: Option<&str>,
    ) -> Vec<[String; 3]> {
        let end = self.recent.len().saturating_sub(self.offset);
        self.recent
            .range(end.saturating_sub(count)..end)
            .map(|e| display_localized(e, latency, only_b, only_a, ui_lang))
            .collect()
    }
    pub fn recent_transcript(&self) -> String {
        let mut out = String::new();
        for item in &self.recent {
            let start = item["start"].as_u64().unwrap_or(0);
            let ts = format!(
                "{:02}:{:02}:{:02}",
                start / 3600000,
                start / 60000 % 60,
                start / 1000 % 60
            );
            let spk = speaker_prefix(item["speaker"].as_str(), None);
            let a = item["a"].as_str().unwrap_or("").trim();
            let b = item["b"].as_str().unwrap_or("").trim();
            if a.is_empty() && b.is_empty() {
                continue;
            }
            if b.is_empty() {
                out.push_str(&format!("[{ts}] {spk}{a}\n"));
            } else {
                out.push_str(&format!("[{ts}] {spk}{a} | {b}\n"));
            }
        }
        out
    }
}
fn anonymous(tag: &str) -> bool {
    matches!(tag.strip_suffix('+').unwrap_or(tag).as_bytes(), [b'A'..=b'H' | b'?'])
}

pub fn speaker_prefix(speaker: Option<&str>, ui_lang: Option<&str>) -> String {
    match (speaker, ui_lang) {
        (Some(id), _) if anonymous(id) => return format!("[{id}] "),
        (Some("remote"), Some("en")) => "[Remote] ",
        (Some("local"), Some("en")) => "[Me] ",
        (Some("remote"), Some("ja")) => "[相手] ",
        (Some("local"), Some("ja")) => "[自分] ",
        (Some("remote"), _) => "[对方] ",
        (Some("local"), _) => "[我] ",
        _ => "",
    }.to_owned()
}
// Original, translation and latency are separate display columns. Never decorate the transcript.
#[cfg(test)]
pub fn display(row: &Value, show: bool, only: bool) -> [String; 3] {
    display_mode(row, show, only, false)
}
#[cfg(test)]
pub fn display_mode(row: &Value, show: bool, only_b: bool, only_a: bool) -> [String; 3] {
    display_localized(row, show, only_b, only_a, None)
}
pub fn display_localized(
    row: &Value,
    show: bool,
    only_b: bool,
    only_a: bool,
    ui_lang: Option<&str>,
) -> [String; 3] {
    let spk = speaker_prefix(row["speaker"].as_str(), ui_lang);
    let a = row["a"].as_str().unwrap_or_default();
    let b = row["b"].as_str().unwrap_or_default();
    let latency = match row["latencyMs"].as_u64() {
        Some(ms) if show && row["lyric"] != true && !a.starts_with('🎵') && ms <= u32::MAX as u64 => format!("{ms} ms"),
        _ => String::new(),
    };
    let line_a = if only_b {
        String::new()
    } else if !spk.is_empty() && !a.is_empty() {
        format!("{spk}{a}")
    } else {
        a.to_owned()
    };
    let line_b = if only_a {
        String::new()
    } else if only_b && b.is_empty() && (a.starts_with('🎵') || row["singleLyric"] == true) {
        a.to_owned()
    } else if only_b && b.is_empty() {
        "译文暂不可用".to_owned()
    } else if only_b && !spk.is_empty() {
        format!("{spk}{b}")
    } else {
        b.to_owned()
    };
    [line_a, line_b, latency]
}
pub(crate) fn valid(name: &str) -> bool {
    name.starts_with("Luma-")
        && (name.len() == 28
            || (name.len() == 32
                && name.as_bytes()[28] == b'-'
                && name.as_bytes()[29..].iter().all(u8::is_ascii_digit)))
        && name[5..]
            .chars()
            .all(|c| c.is_ascii_digit() || c == '_' || c == '-')
}
pub fn catalog(cfg: &Value) -> Vec<String> {
    let mut list: Vec<_> = fs::read_dir(dir(cfg, false))
        .into_iter()
        .flatten()
        .flatten()
        .filter(|e| e.file_type().is_ok_and(|t| t.is_file()))
        .filter_map(|e| {
            let name = e.file_name().into_string().ok()?;
            name.strip_suffix(".srt")
                .filter(|n| valid(n))
                .map(str::to_owned)
        })
        .collect();
    list.sort_unstable_by(|a, b| b.cmp(a));
    list
}
pub fn read(cfg: &Value, name: &str) -> io::Result<String> {
    if !valid(name) {
        return Err(io::ErrorKind::InvalidInput.into());
    }
    let path = dir(cfg, false).join(format!("{name}.srt"));
    let m = path.symlink_metadata()?;
    if !m.file_type().is_file() || m.len() > 8 * 1024 * 1024 {
        return Err(io::ErrorKind::InvalidData.into());
    }
    fs::read_to_string(path)
}
// Friendly titles are metadata, never paths. Do not change the stable session ID
// used by backups, exports, and the rolling display.
pub fn titles(cfg: &Value, items: &[String]) -> Value {
    let mut labels = json!({});
    let root = dir(cfg, false);
    for name in items {
        let p = root.join(format!("{name}.title"));
        if p.symlink_metadata().is_ok_and(|m| m.is_file() && m.len() <= 320) {
            if let Ok(s) = fs::read_to_string(p) {
                if !s.is_empty() && !s.chars().any(char::is_control) {
                    labels[name] = json!(s);
                }
            }
        }
    }
    labels
}

// Stage both files before touching the originals. A completed edit keeps the
// prior pair under a separate revision. Failed moves are rolled back together.
fn revise(root: &Path, name: &str, changes: &[(&str, Option<String>)]) -> io::Result<()> {
    let vault = root.join("RecordHistory");
    if !vault.try_exists()? { fs::create_dir(&vault)?; }
    let meta = vault.symlink_metadata()?;
    if !meta.is_dir() { return Err(io::ErrorKind::InvalidInput.into()); }
    #[cfg(windows)]
    if std::os::windows::fs::MetadataExt::file_attributes(&meta) & 0x400 != 0 {
        return Err(io::ErrorKind::InvalidInput.into());
    }
    let revision = vault.join(format!("{name}-{}", std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH).unwrap_or_default().as_nanos()));
    fs::create_dir(&revision)?;
    let mut moves = Vec::new();
    for (ext, text) in changes {
        let filename = format!("{name}.{ext}");
        let path = root.join(&filename);
        if path.try_exists()? {
            if !path.symlink_metadata()?.is_file() { return Err(io::ErrorKind::InvalidInput.into()); }
            moves.push((path.clone(), revision.join(&filename)));
        }
        if let Some(body) = text {
            let staged = revision.join(format!("{filename}.pending"));
            let mut file = File::create_new(&staged)?;
            file.write_all(body.as_bytes())?;
            file.sync_all()?;
            moves.push((staged, path));
        }
    }
    for (i, (src, dst)) in moves.iter().enumerate() {
        if let Err(err) = fs::rename(src, dst) {
            for (a,b) in moves[..i].iter().rev() { let _ = fs::rename(b,a); }
            return Err(err);
        }
    }
    Ok(())
}

impl Journal {
    pub fn edit_record(&mut self, cfg: &Value, msg: &Value) -> io::Result<()> {
        let bad = || io::Error::from(io::ErrorKind::InvalidInput);
        let name = msg["name"].as_str().filter(|n| valid(n)).ok_or_else(bad)?;
        let current = self.name == name;
        let root = dir(cfg, false);
        if current && (self.files.is_some() || self.root.as_ref() != Some(&root)) { return Err(bad()); }
        let source = read(cfg, name)?;
        let action = msg["action"].as_str().ok_or_else(bad)?;
        if action == "title" {
            let title = msg["title"].as_str().ok_or_else(bad)?.trim();
            if title.len() > 320 || title.chars().any(char::is_control) { return Err(bad()); }
            return revise(&root, name, &[("title", (!title.is_empty()).then(|| title.to_owned()))]);
        }
        if action == "remove" && msg["confirmed"] == true {
            revise(&root, name, &[("srt",None), ("md",None), ("title",None), ("audio.wav",None), ("mic.wav",None)])?;
            if current { self.start(); }
            return Ok(());
        }
        let deleting = action == "removeCue" && msg["confirmed"] == true;
        if !deleting && action != "cue" { return Err(bad()); }
        let clean = |field: &str| -> io::Result<String> {
            let text = msg[field].as_str().ok_or_else(bad)?.trim();
            if text.len() > 32768 || text.contains(['\r','\n','\0']) { return Err(bad()); }
            Ok(text.to_owned())
        };
        let (a,b) = (clean("a")?,clean("b")?);
        if !deleting && a.is_empty() { return Err(bad()); }
        let raw = source.replace('\r',"");
        let blocks: Vec<_> = raw.trim().split("\n\n").filter(|b| !b.trim().is_empty()).collect();
        if deleting && blocks.len() <= 1 { return Err(bad()); }
        let index = msg["index"].as_u64().ok_or_else(bad)? as usize;
        let live = current && msg["live"] == true;
        let pos = if live {
            if self.seq != blocks.len() || index >= self.recent.len() { return Err(bad()); }
            self.seq - self.recent.len() + index
        } else { index };
        if pos >= blocks.len() { return Err(bad()); }
        let mut srt=String::new();
        let mut md=format!("# 译浮if · {name}\n\n");
        let mut number=0;
        for (i,block) in blocks.iter().enumerate() {
            let mut lines=block.lines();
            let _id=lines.next().ok_or_else(bad)?;
            let timing=lines.next().ok_or_else(bad)?;
            let (start,end)=timing.split_once(" --> ").ok_or_else(bad)?;
            if !timecode(start) || !timecode(end) { return Err(bad()); }
            let mut text=lines.collect::<Vec<_>>().join("\r\n");
            if i==pos {
                let expected = if live {
                    let row=&self.recent[index];
                    format!("{} --> {}",stamp(row["start"].as_u64().unwrap_or(0)),stamp(row["end"].as_u64().unwrap_or(0)))
                } else { msg["timing"].as_str().unwrap_or("").replace('→',"-->") };
                let old=msg["before"].as_str().ok_or_else(bad)?;
                let original=if live {format!("{}{old}",speaker_prefix(self.recent[index]["speaker"].as_str(),None))} else {old.to_owned()};
                if expected!=timing || original!=text { return Err(bad()); }
                if deleting { continue; }
                let prefix=if live {speaker_prefix(self.recent[index]["speaker"].as_str(),None)} else {String::new()};
                text=format!("{prefix}{a}");
                if !b.is_empty(){text.push_str("\r\n");text.push_str(&b);}
            }
            number+=1;
            srt.push_str(&format!("{number}\r\n{timing}\r\n{text}\r\n\r\n"));
            md.push_str(&format!("## {number} · `{timing}`\n\n    {}\n\n",text.replace("\r\n","\n    ")));
        }
        if srt.len()>8*1024*1024 {return Err(bad());}
        revise(&root,name,&[("srt",Some(srt)),("md",Some(md))])?;
        if current {
            if let Some(k)=pos.checked_sub(self.seq.saturating_sub(self.recent.len())) {
                if deleting { self.recent.remove(k); }
                else if let Some(item)=self.recent.get_mut(k) {
                    // Further edits must still match the original ASR text.
                    if item["heard"].is_null() { item["heard"]=item["a"].clone(); }
                    item["a"]=json!(a);item["b"]=json!(b);
                    if !live { item["speaker"]=Value::Null; }
                }
            }
            self.seq=number;
            self.offset=self.offset.min(self.recent.len().saturating_sub(1));
        }
        Ok(())
    }
}

/// Normalize history SRT to the same time anchors as the rolling transcript.
/// Sample whole cues across very long streams, including the ending.
pub fn stream_excerpt(text: &str, archived: bool) -> String {
    const LIMIT: usize = 36_000;
    let normalized;
    let cues = if archived {
        let mut out = String::new();
        for block in text.replace("\r\n", "\n").split("\n\n") {
            let mut lines = block.trim().lines();
            if lines.next().and_then(|n| n.parse::<usize>().ok()).is_none() {
                continue;
            }
            let Some((start, end)) = lines.next().and_then(|s| s.split_once(" --> ")) else {
                continue;
            };
            if timecode(start) && timecode(end) {
                let body = lines.collect::<Vec<_>>().join(" | ");
                if !body.is_empty() {
                    out.push_str(&format!("[{}] {body}\n", &start[..start.len()-4]));
                }
            }
        }
        normalized = out;
        normalized.as_str()
    } else {
        text
    };
    if cues.chars().count() <= LIMIT {
        return cues.to_owned();
    }
    let rows: Vec<_> = cues.lines().filter(|s| !s.is_empty()).collect();
    let mut out = String::new();
    // Bound each range independently. Never splice half a timestamp into
    // another cue or allow a large opening monologue to consume the budget.
    let windows = rows.len().min(48);
    for i in 0..windows {
        let chunk = &rows[i*rows.len()/windows..(i+1)*rows.len()/windows];
        let mut remaining = LIMIT / windows;
        let mut sample = Vec::new();
        let tail = i+1 == windows;
        for j in 0..chunk.len() {
            let row = chunk[if tail { chunk.len()-1-j } else { j }];
            let len = row.chars().count()+1;
            if len <= remaining {
                sample.push(row.to_owned());
                remaining -= len;
            } else if sample.is_empty() {
                sample.push(row.chars().take(remaining-1).collect());
                break;
            }
            if remaining < 12 {
                break;
            }
        }
        if tail {
            sample.reverse();
        }
        for row in sample {
            out.push_str(&row);
            out.push('\n');
        }
    }
    out
}

fn timecode(value: &str) -> bool {
    let Some((h, rest)) = value.split_once(':') else {
        return false;
    };
    h.len() >= 2
        && h.len() <= 10
        && h.bytes().all(|b| b.is_ascii_digit())
        && rest.len() == 9
        && rest.bytes().enumerate().all(|(i, b)| match i {
            2 => b == b':',
            5 => b == b',',
            0 | 3 => matches!(b, b'0'..=b'5'),
            _ => b.is_ascii_digit(),
        })
}

// Read the complete session, including entries older than the UI's rolling buffer.
// Only the native catalog's session names can supply an input or output path.
pub fn export(cfg: &Value, name: &str, format: &str, lines: &str) -> io::Result<String> {
    if !matches!(format, "vtt" | "txt" | "srt")
        || !matches!(lines, "both" | "source" | "translated")
    {
        return Err(io::ErrorKind::InvalidInput.into());
    }
    let body = read(cfg, name)?.replace("\r\n", "\n");
    let mut out = if format == "vtt" {
        "WEBVTT\n\n".to_string()
    } else {
        String::new()
    };
    let mut count = 0;
    for block in body.split("\n\n") {
        let mut parts = block.lines();
        let Some(seq) = parts.next() else { continue };
        let timing = parts.next().unwrap_or("");
        let Some((a, b)) = timing.split_once(" --> ") else {
            continue;
        };
        if seq.parse::<usize>().is_err() || !timecode(a) || !timecode(b) {
            continue;
        }
        let src = parts.next().unwrap_or("");
        let dst = parts.collect::<Vec<_>>().join(" ");
        let text = match lines {
            "source" => src.to_owned(),
            "translated" if !dst.is_empty() => {
                // A bilingual SRT stores the anonymous label on its source line.
                match src.strip_prefix('[').and_then(|s| s.split_once("] ")) {
                    Some((id, _)) if anonymous(id) => format!("[{id}] {dst}"),
                    _ => dst,
                }
            }
            "translated" => dst,
            _ if !dst.is_empty() => format!("{src}\n{dst}"),
            _ => src.to_owned(),
        };
        if text.trim().is_empty() {
            continue;
        }
        count += 1;
        match format {
            "srt" => out.push_str(&format!("{count}\n{timing}\n{text}\n\n")),
            "vtt" => {
                let escaped = text
                    .replace('&', "&amp;")
                    .replace('<', "&lt;")
                    .replace('>', "&gt;");
                out.push_str(&format!("{}\n{escaped}\n\n", timing.replace(',', ".")))
            }
            _ => out.push_str(&format!("{text}\n")),
        }
    }
    if count == 0 {
        return Err(io::ErrorKind::InvalidData.into());
    }
    let file = format!(
        "{name}-{lines}-{}.{format}",
        stem().trim_start_matches("Luma-")
    );
    File::create_new(dir(cfg, false).join(&file))?
        .write_all(out.replace('\n', "\r\n").as_bytes())?;
    Ok(file)
}
pub fn save_summary(cfg: &Value, name: &str, markdown: &str) -> io::Result<String> {
    let body = markdown.trim();
    if body.is_empty() || body.len() > 2 * 1024 * 1024 {
        return Err(io::ErrorKind::InvalidInput.into());
    }
    let root = dir(cfg, false);
    fs::create_dir_all(&root)?;
    let prefix = if valid(name) {
        name.to_owned()
    } else {
        stem()
    };
    let file = format!(
        "{prefix}-summary-{}.md",
        stem().trim_start_matches("Luma-")
    );
    let mut f = File::create_new(root.join(&file))?;
    f.write_all(body.as_bytes())?;
    f.write_all(b"\n")?;
    f.sync_all()?;
    Ok(file)
}
pub fn backup(cfg: &Value) -> io::Result<usize> {
    let names = catalog(cfg);
    if names.is_empty() {
        return Ok(0);
    }
    let from = dir(cfg, false);
    let dest = dir(cfg, true).join(stem());
    fs::create_dir_all(&dest)?;
    for n in &names {
        for ext in ["md", "srt"] {
            let name = format!("{n}.{ext}");
            let src = from.join(&name);
            if src
                .symlink_metadata()
                .is_ok_and(|m| m.file_type().is_file())
            {
                fs::copy(&src, dest.join(name))?;
            }
        }
    }
    Ok(names.len())
}
// Snapshot only application-owned files. Reject links and existing destinations.
fn snapshot_file(src: &Path, dest: &Path) -> io::Result<()> {
    use std::os::windows::fs::MetadataExt;
    use windows_sys::Win32::Storage::FileSystem::FILE_ATTRIBUTE_REPARSE_POINT;
    let meta = fs::symlink_metadata(src)?;
    if !meta.is_file() || meta.file_attributes() & FILE_ATTRIBUTE_REPARSE_POINT != 0 {
        return Err(io::ErrorKind::InvalidInput.into());
    }
    let mut input = File::open(src)?;
    let mut output = File::create_new(dest)?;
    if io::copy(&mut input, &mut output)? != meta.len() {
        return Err(io::ErrorKind::InvalidData.into());
    }
    output.sync_all()
}

pub fn backup_before_update(cfg: &Value, version: &str) -> io::Result<PathBuf> {
    let tag: String = version.chars()
        .filter(|c| c.is_ascii_alphanumeric() || matches!(c, '.' | '-' | '_')).collect();
    let folder_name = format!("PreUpdate-{}-{}",
        if tag.is_empty() { "app" } else { &tag },
        now().replace(' ', "_").replace([':', '.'], "-"));
    let base = dir(cfg, true);
    let records = dir(cfg, false);
    let home = data_dir();
    for folder in [&base, &records, &home] {
        crate::migration::check_dirs(folder).map_err(|_| io::ErrorKind::InvalidInput)?;
    }
    fs::create_dir_all(&base)?;
    let dest = base.join(folder_name);
    fs::create_dir(&dest)?;
    let rec_dest = dest.join("Records");
    fs::create_dir(&rec_dest)?;
    let mut count = 0;
    // Do not use the best-effort history list: an unreadable folder must
    // stop an update rather than being mistaken for an empty archive.
    if records.try_exists()? {
        for item in fs::read_dir(&records)? {
            let item = item?;
            let name = item.file_name();
            if !name.to_str().is_some_and(crate::migration::record_name) {
                continue;
            }
            snapshot_file(&item.path(), &rec_dest.join(&name))?;
            if item.path().extension().is_some_and(|e| e == "srt")
                && item.path().file_stem().and_then(|s| s.to_str()).is_some_and(valid)
            {
                count += 1;
            }
        }
    }
    // The website login has a separate expiry policy. Never archive a session.
    let data_dest = dest.join("Data");
    fs::create_dir(&data_dest)?;
    for name in ["settings.dat", "updates.dat"] {
        let src = home.join(name);
        if src.try_exists()? {
            snapshot_file(&src, &data_dest.join(name))?;
        }
    }
    let meta = json!({"version":version,"created":now(),"records":count});
    let mut marker = File::create_new(dest.join("backup-meta.json"))?;
    marker.write_all(&serde_json::to_vec_pretty(&meta)?)?;
    marker.sync_all()?;
    Ok(dest)
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn speaker_labels_survive_overlay_and_translated_exports() {
        let path = data_dir().join("voices").join(stem());
        let cfg = json!({"recordDir":path,"saveTranslatedSrt":true,"translatedName":"labels.srt",
            "service":"local","translationOnly":true,"outputTime":false,"liveTxt":true});
        let row = json!({"speaker":"C+","a":"Hello","b":"你好","start":500,"end":1700});
        assert_eq!(display(&row, false, false)[0], "[C+] Hello");
        assert_eq!(display(&row, false, true)[1], "[C+] 你好");
        assert_eq!(speaker_prefix(Some("?"), None), "[?] ");
        assert_eq!(speaker_prefix(Some("I"), None), "");
        let mut log = Journal::default();
        log.push(row, &cfg).unwrap();
        log.close();
        assert!(read(&cfg, &log.name).unwrap().contains("[C+] Hello"));
        for format in ["txt", "srt", "vtt"] {
            let file = export(&cfg, &log.name, format, "translated").unwrap();
            assert!(fs::read_to_string(path.join(file)).unwrap().contains("[C+] 你好"));
        }
        assert!(fs::read_to_string(path.join("labels.srt")).unwrap().contains("[C+] 你好"));
    }
    #[test]
    fn simultaneous_sessions_are_distinct_and_readable() {
        let path = data_dir().join("clock-collisions").join(stem());
        let cfg = json!({"recordDir":path});
        let stamp = "Luma-2026-01-01_00-00-00-000";
        let mut names = Vec::new();
        for word in ["one", "two", "three"] {
            let (name, mut pair) = Pair::unique(&path, stamp, &cfg).unwrap();
            pair.append(1, &json!({"a":word,"b":"test","start":0,"end":250}))
                .unwrap();
            drop(pair);
            names.push(name);
        }
        assert_eq!(catalog(&cfg).len(), 3);
        assert_eq!(names[1], format!("{stamp}-001"));
        for (name, word) in names.iter().zip(["one", "two", "three"]) {
            assert!(read(&cfg, name).unwrap().contains(word));
            assert!(fs::read_to_string(path.join(format!("{name}.md")))
                .unwrap()
                .contains(word));
        }
        assert!(!valid(&format!("{stamp}-../")));
    }
    #[test]
    fn live_text_file_is_scoped_and_unique() {
        let path = data_dir().join("live-tests").join(stem());
        let cfg = json!({"recordDir":path,"liveTxt":true,"outputName":"caption.txt","outputTime":false,"translationOnly":true,"service":"local"});
        let item = json!({"a":"hello","b":"你好","start":100,"end":500});
        let mut journal = Journal::default();
        journal.push(item.clone(), &cfg).unwrap();
        journal.close();
        let original = fs::read_to_string(path.join("caption.txt")).unwrap();
        assert_eq!(original.trim(), "你好");
        assert!(live_file(&path, "../escape", "tmp", "txt").is_err());
        let mut second = Journal::default();
        second.push(item, &cfg).unwrap();
        second.close();
        assert_eq!(
            original,
            fs::read_to_string(path.join("caption.txt")).unwrap()
        );
        assert!(path.join(format!("caption-{}.txt", second.name)).exists());
    }
    #[test]
    fn translated_srt_is_independent_and_keeps_the_source_timeline() {
        let path = data_dir().join("translated").join(stem());
        let cfg = json!({"recordDir":path,"saveTranslatedSrt":true,"translatedName":"result.SRT",
            "service":"local","translationOnly":false,"outputTime":false,"liveTxt":true});
        let mut log = Journal::default();
        log.push(json!({"a":"omitted","b":"","start":500,"end":700}), &cfg)
            .unwrap();
        assert!(!path.join("result.srt").exists());
        log.push(
            json!({"a":"A","b":"你好","start":1250,"end":2100,"latencyMs":100}),
            &cfg,
        )
        .unwrap();
        log.push(json!({"a":"B","b":"再见","start":4000,"end":4100}), &cfg)
            .unwrap();
        log.close();
        let expected="1\r\n00:00:01,250 --> 00:00:02,100\r\n你好\r\n\r\n2\r\n00:00:04,000 --> 00:00:04,100\r\n再见\r\n\r\n";
        assert_eq!(
            fs::read_to_string(path.join("result.srt")).unwrap(),
            expected
        );
        assert!(fs::read_to_string(path.join(format!("{}.srt", log.name)))
            .unwrap()
            .contains("A\r\n你好"));
        assert_eq!(catalog(&cfg), vec![log.name.clone()]);
        assert!(live_file(&path, "../escape.srt", "sample", "srt").is_err());
        assert!(live_file(&path, "CON.srt", "sample", "srt").is_err());
        assert!(live_file(&path, &log.name, "sample", "srt").is_err());
        live_file(&path, "result.srt", "copy", "srt").unwrap();
        assert!(path.join("result-copy.srt").exists());
        assert_eq!(
            fs::read_to_string(path.join("result.srt")).unwrap(),
            expected
        );
    }
    #[test]
    fn derived_subtitles_keep_times_and_scope() {
        let cfg = json!({"recordDir":data_dir().join("export-tests").join(stem())});
        let mut journal = Journal::default();
        journal
            .push(
                json!({"a":"A <b> & C","b":"译文","start":1250,"end":3200}),
                &cfg,
            )
            .unwrap();
        journal
            .push(json!({"a":"Other","b":"","start":3490,"end":4600}), &cfg)
            .unwrap();
        journal.close();
        let name = &journal.name;
        let load = |format, lines| {
            fs::read_to_string(dir(&cfg, false).join(export(&cfg, name, format, lines).unwrap()))
                .unwrap()
        };
        let web = load("vtt", "both");
        assert!(web.starts_with("WEBVTT\r\n\r\n00:00:01.250 --> 00:00:03.200"));
        assert!(web.contains("A &lt;b&gt; &amp; C\r\n译文"));
        assert_eq!(load("txt", "source"), "A <b> & C\r\nOther\r\n");
        assert_eq!(
            load("srt", "translated"),
            "1\r\n00:00:01,250 --> 00:00:03,200\r\n译文\r\n\r\n"
        );
        assert!(export(&cfg, name, "exe", "both").is_err());
        assert!(export(&cfg, "../escape", "txt", "both").is_err());
        assert_eq!(catalog(&cfg), vec![name.clone()]);
    }
    #[test]
    fn timeline_and_history() {
        let root = data_dir().join(stem());
        let cfg = json!({"recordDir":root.join("中文 路径"),"backupDir":root.join("备份"),"autoBackup":true});
        let mut j = Journal::default();
        for i in 1..4 {
            j.push(
                json!({"a":format!("line {i}"),"latencyMs":i*10,"b":"测试","start":1000*i,"end":1000*i+712}),
                &cfg,
            )
            .unwrap();
        }
        j.scroll(1);
        j.push(
            json!({"a":"latest","b":"最新","start":4020,"end":4551}),
            &cfg,
        )
        .unwrap();
        assert_eq!(j.visible(2, false, false)[1][0], "line 2");
        assert_eq!(j.visible(2, true, false)[1], ["line 2", "测试", "20 ms"]);
        j.scroll(0);
        assert_eq!(j.visible(3, true, false).len(), 3);
        assert_eq!(
            display(
                &json!({"a":"original","b":"翻译","latencyMs":42}),
                true,
                true
            ),
            ["", "翻译", "42 ms"]
        );
        assert_eq!(
            display_mode(
                &json!({"a":"original","b":"翻译","latencyMs":42}),
                true,
                false,
                true
            ),
            ["original", "", "42 ms"]
        );
        assert_eq!(
            display(&json!({"a":"original","b":""}), false, true),
            ["", "译文暂不可用", ""]
        );
        j.close();
        assert_eq!(catalog(&cfg), vec![j.name.clone()]);
        let srt = read(&cfg, &j.name).unwrap();
        assert!(!srt.contains(" ms]"));
        assert!(srt.contains("00:00:04,020 --> 00:00:04,551\r\nlatest\r\n最新"));
        assert_eq!(
            srt,
            fs::read_to_string(dir(&cfg, true).join(format!("{}.srt", j.name))).unwrap()
        );
        assert!(
            fs::read_to_string(dir(&cfg, false).join(format!("{}.md", j.name)))
                .unwrap()
                .contains("00:00:04,020")
        );
        assert_eq!(backup(&cfg).unwrap(), 1);
        assert!(read(&cfg, "../secret").is_err());
        assert_eq!(stamp(3661245), "01:01:01,245");
    }
    #[test]
    fn concurrent_mirrors_do_not_overwrite_the_first_session() {
        let path = data_dir().join("mirror-test").join(stem());
        let name = stem();
        let mut sessions = std::collections::HashSet::new();
        for key in [name.clone(), name.clone(), format!("{name}-001")] {
            let (saved, _) = Pair::unique(&path, &key, &json!({})).unwrap();
            assert!(valid(&saved) && sessions.insert(saved));
        }
        assert_eq!(sessions.len(), 3);
    }
    #[test]
    fn pre_update_backup_and_app_dir_guard() {
        let root = data_dir().join("pre-update-test").join(stem());
        let app = root.join("YiFuIF");
        let rec = root.join("Records");
        let bak = root.join("ExternalBackups");
        fs::create_dir_all(&app).unwrap();
        fs::create_dir_all(&rec).unwrap();
        fs::create_dir_all(&bak).unwrap();
        assert!(is_inside(&app.join("Backups"), &app));
        assert!(is_inside(&app.join("Data").join("Backups"), &app));
        assert!(!is_inside(&bak, &app));
        let cfg = json!({"recordDir": rec, "backupDir": bak, "autoBackup": true});
        let mut j = Journal::default();
        j.push(json!({"a":"hi","b":"你好","start":0,"end":500}), &cfg).unwrap();
        j.close();
        fs::write(rec.join("unrelated.md"), b"private").unwrap();
        let translated = format!("{}-translated.srt", j.name);
        fs::write(rec.join(&translated), b"caption").unwrap();
        let snapshot = backup_before_update(&cfg, env!("CARGO_PKG_VERSION")).unwrap();
        assert!(snapshot.join("Records").join(translated).is_file());
        assert!(!snapshot.join("Records/unrelated.md").exists());
        assert!(!snapshot.join("Data/youtube.dat").exists());
        assert!(backup_before_update(&json!({"recordDir":rec.join("unrelated.md"),"backupDir":bak}),"test").is_err());
        assert!(snapshot.starts_with(&bak));
        assert!(snapshot.join("backup-meta.json").is_file());
        assert!(snapshot.join("Records").join(format!("{}.srt", j.name)).is_file());
    }
}
