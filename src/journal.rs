use crate::{data_dir, wide};
use serde_json::{json, Value};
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
pub fn dir(cfg: &Value, backup: bool) -> PathBuf {
    cfg[if backup { "backupDir" } else { "recordDir" }]
        .as_str()
        .map(PathBuf::from)
        .filter(|p| p.is_absolute())
        .unwrap_or_else(|| data_dir().join(if backup { "Backups" } else { "Records" }))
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
        let (a, b) = (clean("a"), clean("b"));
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
impl Journal {
    pub fn start(&mut self) {
        *self = Self::default();
    }
    pub fn close(&mut self) {
        self.files = None;
        self.mirror = None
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
        let mut warning = None;
        if self.files.is_none() {
            self.name = stem();
            let primary = dir(cfg, false);
            self.root = Some(primary.clone());
            self.files = Pair::new(&primary, &self.name, cfg).ok();
            if self.files.is_none() {
                self.failed = true;
                return Err("无法创建字幕文件，请检查保存目录和磁盘空间".into());
            }
            let backup = dir(cfg, true);
            if cfg["autoBackup"] == true && backup != primary {
                self.mirror = Pair::new(&backup, &self.name, cfg).ok();
                if self.mirror.is_none() {
                    warning = Some("备份目录不可写，已保留主文件")
                }
            }
        }
        let row = self.recent.back().unwrap();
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
    pub fn visible(&self, count: usize, latency: bool, only: bool) -> Vec<[String; 2]> {
        let end = self.recent.len().saturating_sub(self.offset);
        self.recent
            .range(end.saturating_sub(count)..end)
            .map(|e| display(e, latency, only))
            .collect()
    }
}
pub fn display(row: &Value, show: bool, only: bool) -> [String; 2] {
    let a = row["a"].as_str().unwrap_or_default();
    let b = row["b"].as_str().unwrap_or_default();
    let prefix = |text: &str| match row["latencyMs"].as_u64() {
        Some(ms) if show => format!("[{ms} ms] {text}"),
        _ => text.to_owned(),
    };
    if only {
        [
            String::new(),
            prefix(if b.is_empty() {
                "译文暂不可用"
            } else {
                b
            }),
        ]
    } else {
        [prefix(a), b.to_owned()]
    }
}
fn valid(name: &str) -> bool {
    name.starts_with("Luma-")
        && name.len() == 28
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
#[cfg(test)]
mod tests {
    use super::*;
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
        assert_eq!(j.visible(2, true, false)[1][0], "[20 ms] line 2");
        j.scroll(0);
        assert_eq!(j.visible(3, true, false).len(), 3);
        assert_eq!(
            display(
                &json!({"a":"original","b":"翻译","latencyMs":42}),
                true,
                true
            ),
            ["", "[42 ms] 翻译"]
        );
        assert_eq!(
            display(&json!({"a":"original","b":""}), false, true),
            ["", "译文暂不可用"]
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
}
