//! Move only files that belong to this installation. The worker keeps both
//! copies locked until the UI thread has persisted the new encrypted settings.
use crate::{installer, journal, models, worker, App};
use serde_json::{json, Value};
use sha2::{Digest, Sha256};
use std::{
    fs::{self, File, OpenOptions},
    io::{self, ErrorKind, Read, Write},
    os::windows::{
        fs::{MetadataExt, OpenOptionsExt},
        io::AsRawHandle,
    },
    path::{Path, PathBuf},
    sync::mpsc,
    time::Instant,
};
use windows_sys::Win32::{Foundation::GENERIC_READ, Storage::FileSystem::*};

pub const EVENT: u64 = u64::MAX - 4;
const SPEECH: &[u8] = b"LumaCaption-v1";
const TRANSLATION: &[u8] = b"YiFuIF-translation-v1";
const FAILED: &str = "迁移失败，请检查目录权限、可用空间和文件占用";
const CONFLICT: &str = "新目录有同名文件且内容不同，请换用其他目录";
const UNSAFE: &str = "目录重叠、包含链接或文件异常，请选择独立的本地目录";
const BACKUP_IN_APP: &str = "备份目录不能位于程序目录下，请选择程序目录外的独立文件夹";
const WAIT: &str = "请先停止翻译并等待当前文件操作结束";
const SAVING: &str = "新目录保存失败，已保留原目录";
const DONE: &str = "迁移完成，已切换目录";
const RETAINED: &str = "已切换目录，部分旧文件未能清理";
const MOVING: &str = "正在迁移并校验文件";
type Result<T> = std::result::Result<T, &'static str>;

#[derive(Copy, Clone, PartialEq, Eq)]
enum Kind {
    Models,
    Records,
    Backup,
}
impl Kind {
    fn key(self) -> &'static str {
        match self {
            Self::Models => "modelCache",
            Self::Records => "recordDir",
            Self::Backup => "backupDir",
        }
    }
    fn source(self, cfg: &Value) -> PathBuf {
        if self == Self::Models {
            models::cache(cfg)
        } else {
            journal::dir(cfg, self == Self::Backup)
        }
    }
}

fn inspect(path: &Path, dir: bool) -> Result<Option<u64>> {
    match fs::symlink_metadata(path) {
        Err(e) if e.kind() == ErrorKind::NotFound => Ok(None),
        Ok(m) if m.file_attributes() & FILE_ATTRIBUTE_REPARSE_POINT != 0 || m.is_dir() != dir => {
            Err(UNSAFE)
        }
        Ok(m) => Ok(Some(m.len())),
        Err(_) => Err(FAILED),
    }
}

pub(crate) fn check_dirs(path: &Path) -> Result<()> {
    if !path.is_absolute()
        || path
            .components()
            .any(|part| matches!(part, std::path::Component::ParentDir))
    {
        return Err(UNSAFE);
    }
    for dir in path.ancestors() {
        inspect(dir, true)?;
    }
    Ok(())
}

fn normalized(p: &Path) -> PathBuf {
    let p = p.canonicalize().unwrap_or_else(|_| p.to_owned());
    PathBuf::from(
        p.to_string_lossy()
            .trim_start_matches(r"\\?\")
            .to_lowercase(),
    )
}

fn overlaps(a: &Path, b: &Path) -> bool {
    a.starts_with(b) || b.starts_with(a)
}

struct Entry {
    source: Option<PathBuf>,
    target: PathBuf,
    bytes: u64,
    expected_hash: Option<String>,
}

#[derive(Default)]
struct Plan {
    files: Vec<Entry>,
}

impl Plan {
    fn add(&mut self, from: &Path, to: &Path) -> Result<()> {
        check_dirs(from.parent().ok_or(UNSAFE)?)?;
        if let Some(bytes) = inspect(from, false)? {
            self.files.push(Entry {
                source: Some(from.to_owned()),
                target: to.to_owned(),
                bytes,
                expected_hash: None,
            });
        }
        Ok(())
    }

    fn managed(&mut self, src: &Path, dst: &Path, spec: &Value, translation: bool) -> Result<()> {
        check_dirs(src)?;
        let (name, magic) = if translation {
            (".yifu-translation", TRANSLATION)
        } else {
            (".luma-managed", SPEECH)
        };
        let marker = src.join(name);
        if inspect(&marker, false)? != Some(magic.len() as u64)
            || fs::read(&marker).map_err(|_| FAILED)? != magic
        {
            return Ok(()); // Never claim an external model directory.
        }
        let mut names: Vec<_> = spec["files"].as_object().unwrap().keys().cloned().collect();
        if translation && spec["archive"].is_array() {
            names.push("weights.argosmodel".into());
        }
        for file in names {
            for suffix in ["", ".luma-part", ".installing"] {
                if !translation && suffix == ".installing" {
                    continue;
                }
                let part = format!("{file}{suffix}");
                self.add(&src.join(&part), &dst.join(&part))?;
            }
        }
        self.add(&marker, &dst.join(name))
    }

    fn models(&mut self, from: &Path, to: &Path, app: &Path) -> Result<()> {
        for (key, spec) in models::catalog().as_object().unwrap() {
            if key != "tiny" {
                self.managed(
                    &models::folder(from, spec),
                    &models::folder(to, spec),
                    spec,
                    false,
                )?;
            }
        }
        for spec in models::translations().as_object().unwrap().values() {
            let rel = Path::new("translations").join(spec["folder"].as_str().unwrap());
            let dest = to.join(&rel);
            let (src, legacy) = models::translation_dir(from, app, spec);
            if !legacy {
                self.managed(&src, &dest, spec, true)?;
                continue;
            }
            // Old Argos packs have no ownership marker. Require every pinned
            // file to match the embedded manifest before moving any of them.
            check_dirs(&src)?;
            if overlaps(&normalized(&src), &normalized(to)) {
                return Err(UNSAFE);
            }
            for (name, meta) in spec["files"].as_object().unwrap() {
                let file = src.join(name);
                check_dirs(file.parent().ok_or(UNSAFE)?)?;
                let bytes = inspect(&file, false)?.ok_or(UNSAFE)?;
                if Some(bytes) != meta[0].as_u64() {
                    return Err(UNSAFE);
                }
                self.files.push(Entry {
                    source: Some(file),
                    target: dest.join(name),
                    bytes,
                    expected_hash: Some(meta[1].as_str().unwrap().to_owned()),
                });
            }
            self.files.push(Entry {
                source: None,
                target: dest.join(".yifu-translation"),
                bytes: TRANSLATION.len() as u64,
                expected_hash: None,
            });
        }
        Ok(())
    }

    fn records(&mut self, from: &Path, to: &Path, backup: bool) -> Result<()> {
        if inspect(from, true)?.is_none() {
            return Ok(());
        }
        let index = journal::output_index();
        let track = !backup && index.is_dir() && check_dirs(&index).is_ok();
        let mut receipts = std::collections::HashSet::new();
        let mut custom = Vec::new();
        for item in fs::read_dir(from).map_err(|_| FAILED)? {
            let entry = item.map_err(|_| FAILED)?;
            let Ok(name) = entry.file_name().into_string() else {
                continue;
            };
            let audio = !backup && [".audio.wav", ".mic.wav"].iter()
                .any(|ext| name.strip_suffix(ext).is_some_and(journal::valid));
            if audio || record_name(&name) {
                self.add(&entry.path(), &to.join(&name))?;
                if track {
                    if let Some(session) = name.strip_suffix(".md").filter(|s| journal::valid(s)) {
                        for ext in ["txt", "srt"] {
                            let path = index.join(format!("{session}.{ext}"));
                            if matches!(inspect(&path, false), Ok(Some(130))) {
                                if let Ok(value) = fs::read_to_string(path) {
                                    if let Some((key, hash)) = value.trim_end().split_once(' ') {
                                        receipts.insert((key.to_owned(), hash.to_owned()));
                                    }
                                }
                            }
                        }
                    }
                }
            } else if track && (name.ends_with(".txt") || name.ends_with(".srt")) {
                custom.push(name);
            } else if backup && journal::valid(&name) {
                check_dirs(&entry.path())?;
                self.records(&entry.path(), &to.join(&name), false)?;
            }
        }
        if !receipts.is_empty() {
            let mut buf = vec![0; 64 * 1024];
            let keys: std::collections::HashSet<_> = receipts.iter().map(|(k, _)| k).collect();
            for name in custom {
                let key = journal::output_key(&name);
                if !keys.contains(&key) {
                    continue;
                }
                let file = from.join(&name);
                let Ok(Some(bytes)) = inspect(&file, false) else {
                    continue;
                };
                let hash = hex_hash(stream(locked(&file, false)?, io::sink(), &mut buf, |_| {})?);
                if receipts.contains(&(key, hash.clone())) {
                    self.files.push(Entry {
                        source: Some(file),
                        target: to.join(name),
                        bytes,
                        expected_hash: Some(hash),
                    });
                }
            }
        }
        Ok(())
    }
}

// Export names consist of a session stem, an optional line selector and
// a second timestamp. A user's own .md/.srt files do not qualify.
pub(crate) fn record_name(name: &str) -> bool {
    let Some((stem, ext)) = name.rsplit_once('.') else {
        return false;
    };
    if ext == "title" { return journal::valid(stem); }
    if !matches!(ext, "md" | "srt" | "vtt" | "txt") {
        return false;
    }
    if journal::valid(stem)
        || (ext == "srt" && stem.strip_suffix("-translated").is_some_and(journal::valid))
    {
        return true;
    }
    for mode in ["-both-", "-translated-", "-source-"] {
        if let Some((first, last)) = stem.split_once(mode) {
            return ext != "md" && journal::valid(first) && journal::valid(&format!("Luma-{last}"));
        }
    }
    false
}

fn plan(kind: Kind, cfg: &Value, from: &Path, to: &Path, app: &Path) -> Result<Plan> {
    check_dirs(from)?;
    check_dirs(to)?;
    if inspect(to, true)?.is_none()
        || (cfg[kind.key()].is_string() && inspect(from, true)?.is_none())
    {
        return Err(FAILED);
    }
    let (a, b) = (normalized(from), normalized(to));
    if a == b {
        return Err("已在使用此目录");
    }
    if kind == Kind::Backup && b.starts_with(normalized(app)) {
        return Err(BACKUP_IN_APP);
    }
    if overlaps(&a, &b) || installer::overlap(app, &json!({"modelCache":to})) {
        return Err(UNSAFE);
    }
    for other in [Kind::Models, Kind::Records, Kind::Backup] {
        if kind != other {
            // A legacy in-app backup may still exist even when the backup
            // writer now uses the external default. Protect both locations.
            if let Some(path) = cfg[other.key()].as_str().map(Path::new).filter(|p| p.is_absolute()) {
                if overlaps(&normalized(path), &b) {
                    return Err(UNSAFE);
                }
            }
            let other = normalized(&other.source(cfg));
            if overlaps(&other, &b) || other == a {
                return Err(UNSAFE);
            }
        }
    }
    let mut plan = Plan::default();
    if kind == Kind::Models {
        plan.models(from, to, app)?
    } else {
        plan.records(from, to, kind == Kind::Backup)?
    }
    Ok(plan)
}

// Keep the exact file handles open across the commit. A later replacement of
// a pathname must never cause the replacement file to be deleted.
fn locked(path: &Path, removable: bool) -> Result<File> {
    let file = OpenOptions::new()
        .access_mode(GENERIC_READ | if removable { DELETE } else { 0 })
        .share_mode(FILE_SHARE_READ)
        .custom_flags(FILE_FLAG_OPEN_REPARSE_POINT)
        .open(path)
        .map_err(|_| FAILED)?;
    let mut info = BY_HANDLE_FILE_INFORMATION::default();
    if unsafe { GetFileInformationByHandle(file.as_raw_handle(), &mut info) } == 0
        || info.nNumberOfLinks != 1
        || info.dwFileAttributes & (FILE_ATTRIBUTE_REPARSE_POINT | FILE_ATTRIBUTE_DIRECTORY) != 0
    {
        return Err(UNSAFE);
    }
    Ok(file)
}

fn erase(file: &File) -> bool {
    let info = FILE_DISPOSITION_INFO { DeleteFile: true };
    unsafe {
        SetFileInformationByHandle(
            file.as_raw_handle(),
            FileDispositionInfo,
            (&info as *const FILE_DISPOSITION_INFO).cast(),
            std::mem::size_of_val(&info) as u32,
        ) != 0
    }
}

struct Guard {
    source: Option<File>,
    dest: File,
    created: bool,
}
impl Drop for Guard {
    fn drop(&mut self) {
        if self.created {
            erase(&self.dest);
        }
    }
}

fn stream(
    mut input: impl Read,
    mut output: impl Write,
    buffer: &mut [u8],
    mut tick: impl FnMut(u64),
) -> Result<[u8; 32]> {
    let mut hash = Sha256::new();
    loop {
        let n = input.read(buffer).map_err(|_| FAILED)?;
        if n == 0 {
            break;
        }
        output.write_all(&buffer[..n]).map_err(|_| FAILED)?;
        hash.update(&buffer[..n]);
        tick(n as u64);
    }
    Ok(hash.finalize().into())
}

fn hex_hash(hash: [u8; 32]) -> String {
    hash.iter().map(|b| format!("{b:02x}")).collect()
}

impl Entry {
    fn stage(&self, buf: &mut [u8], mut tick: impl FnMut(u64)) -> Result<Guard> {
        let parent = self.target.parent().ok_or(UNSAFE)?;
        check_dirs(parent)?;
        fs::create_dir_all(parent).map_err(|_| FAILED)?;
        check_dirs(parent)?;
        let mut source = self.source.as_ref().map(|p| locked(p, true)).transpose()?;
        if let Some(f) = &source {
            if f.metadata().map_err(|_| FAILED)?.len() != self.bytes {
                return Err(FAILED);
            }
        }
        let existing = inspect(&self.target, false)?.is_some();
        let tmp = parent.join(format!(".yifu-transfer-{}.tmp", std::process::id()));
        let mut output = if existing {
            None
        } else {
            Some(File::create_new(&tmp).map_err(|_| FAILED)?)
        };
        let copied = (|| {
            let mut marker = TRANSLATION;
            let input: &mut dyn Read = match &mut source {
                Some(f) => f,
                None => &mut marker,
            };
            let mut discard = io::sink();
            let writer: &mut dyn Write = match &mut output {
                Some(f) => f,
                None => &mut discard,
            };
            let hash = stream(input, writer, buf, &mut tick)?;
            if let Some(expected) = &self.expected_hash {
                let actual = hex_hash(hash);
                if actual != *expected {
                    return Err(UNSAFE);
                }
            }
            if let Some(file) = output.take() {
                file.sync_all().map_err(|_| FAILED)?;
                drop(file);
                // Unlike fs::rename on Windows, never replace a file that just appeared.
                if unsafe {
                    MoveFileExW(
                        crate::wide(&tmp.to_string_lossy()).as_ptr(),
                        crate::wide(&self.target.to_string_lossy()).as_ptr(),
                        MOVEFILE_WRITE_THROUGH,
                    )
                } == 0
                {
                    return Err(FAILED);
                }
            }
            Ok(hash)
        })();
        if copied.is_err() && !existing {
            drop(output);
            let _ = fs::remove_file(&tmp);
        }
        let digest = copied?;
        let dest = locked(&self.target, !existing)?;
        let mut guard = Guard {
            source,
            dest,
            created: !existing,
        };
        if stream(&mut guard.dest, io::sink(), buf, tick)? != digest {
            return Err(CONFLICT);
        }
        Ok(guard)
    }
}

// A preset can explicitly point at a downloaded model. Follow only folders
// for which we actually copied a model file, never rewrite external paths.
fn follow_models(cfg: &mut Value, folders: &Value) {
    fn follow(obj: &mut Value, folders: &Value) {
        for key in ["modelDir", "packDir"] {
            let Some(old) = obj[key].as_str().filter(|s| !s.is_empty()) else {
                continue;
            };
            if let Some(new) = folders.get(old.to_lowercase()) {
                obj[key] = new.clone();
            }
        }
    }
    follow(cfg, folders);
    if let Some(all) = cfg["_profiles"].as_object_mut() {
        for preset in all.values_mut() {
            follow(preset, folders);
        }
    }
}
impl Plan {
    fn folders(&self) -> Value {
        let mut dirs = json!({});
        for entry in &self.files {
            if let Some(src) = &entry.source {
                if matches!(
                    src.file_name().and_then(|s| s.to_str()),
                    Some("model.bin" | "metadata.json" | ".luma-managed" | ".yifu-translation")
                ) {
                    if let (Some(a), Some(b)) = (src.parent(), entry.target.parent()) {
                        dirs[a.to_string_lossy().to_lowercase()] = json!(b);
                    }
                }
            }
        }
        dirs
    }
    fn execute(
        &self,
        to: &Path,
        mut report: impl FnMut(u64),
        commit: impl FnOnce() -> bool,
    ) -> Result<bool> {
        let (mut needed, mut total) = (0u64, 0u64);
        for e in &self.files {
            check_dirs(e.target.parent().ok_or(UNSAFE)?)?;
            match inspect(&e.target, false)? {
                Some(size) if size != e.bytes => return Err(CONFLICT),
                None => needed += e.bytes,
                _ => {}
            }
            total += e.bytes * 2;
        }
        let mut free = 0u64;
        if unsafe {
            GetDiskFreeSpaceExW(
                crate::wide(&to.to_string_lossy()).as_ptr(),
                &mut free,
                std::ptr::null_mut(),
                std::ptr::null_mut(),
            )
        } == 0
        {
            return Err(FAILED);
        }
        if needed > free {
            return Err("新目录可用空间不足，请释放空间后重试");
        }
        // Even an empty library must not be switched to an unwritable folder.
        let probe = to.join(format!(".yifu-check-{}", std::process::id()));
        drop(File::create_new(&probe).map_err(|_| FAILED)?);
        fs::remove_file(probe).map_err(|_| FAILED)?;
        let mut buf = vec![0; 1024 * 1024];
        let mut last = Instant::now();
        let mut done = 0;
        let mut held = Vec::new();
        for e in &self.files {
            held.push(e.stage(&mut buf, |n| {
                done += n;
                if last.elapsed().as_millis() >= 100 {
                    report((done * 100 / total.max(1)).min(99));
                    last = Instant::now();
                }
            })?);
        }
        if !commit() {
            return Err(SAVING);
        }
        for guard in &mut held {
            guard.created = false;
        }
        let mut clean = true;
        for guard in &held {
            if let Some(src) = &guard.source {
                clean &= erase(src);
            }
        }
        Ok(clean)
    }
}

pub struct Change {
    kind: Kind,
    destination: PathBuf,
    reply: mpsc::Sender<bool>,
    pub progress: Value,
}

fn status(kind: Kind, text: &str, busy: bool, error: bool, percent: u64) -> Value {
    json!({"kind":"migration","target":kind.key(),"text":text,"busy":busy,"error":error,"percent":percent})
}

impl App {
    pub fn change_directory(&mut self, target: &str, path: String) {
        let kind = match target {
            "modelCache" => Kind::Models,
            "records" => Kind::Records,
            "backup" => Kind::Backup,
            _ => return,
        };
        if self.job.is_some()
            || self.model_task_active()
            || self.backing_up
            || self.exporting
            || self.updates.busy
            || self.migration.is_some()
        {
            self.note(WAIT, true);
            self.post(status(kind, WAIT, false, true, 0));
            return;
        }
        let destination = PathBuf::from(path);
        let source = kind.source(&self.cfg);
        let app = worker::paths().1;
        let cfg = json!({"modelCache":self.cfg["modelCache"],"recordDir":self.cfg["recordDir"],"backupDir":self.cfg["backupDir"]});
        let bus = self.bus.clone();
        let (reply, rx) = mpsc::channel();
        let progress = status(kind, MOVING, true, false, 0);
        self.migration = Some(Change {
            kind,
            destination: destination.clone(),
            reply,
            progress: progress.clone(),
        });
        self.log("INFO", MOVING);
        self.post(progress);
        if std::thread::Builder::new()
            .name("folder-migration".into())
            .spawn(move || {
                let result = plan(kind, &cfg, &source, &destination, &app).and_then(|list| {
                    list.execute(
                        &destination,
                        |pct| {
                            bus.send(EVENT, status(kind, MOVING, true, false, pct));
                        },
                        || {
                            let folders = if kind == Kind::Models {
                                list.folders()
                            } else {
                                Value::Null
                            };
                            bus.send(EVENT, json!({"kind":"commitDirectory","folders":folders}))
                                && rx.recv() == Ok(true)
                        },
                    )
                });
                let (text, error) = match result {
                    Ok(true) => (DONE, false),
                    Ok(false) => (RETAINED, false),
                    Err(e) => (e, true),
                };
                bus.send(
                    EVENT,
                    status(kind, text, false, error, if error { 0 } else { 100 }),
                );
            })
            .is_err()
        {
            self.migration = None;
            self.post(status(kind, FAILED, false, true, 0));
            self.note(FAILED, true);
        }
    }

    pub fn migration_event(&mut self, msg: Value) {
        let Some(change) = self.migration.as_mut() else {
            return;
        };
        if msg["kind"] == "commitDirectory" {
            // Merge the path into the latest configuration, not a stale copy
            // captured before a potentially long transfer.
            let mut next = self.cfg.clone();
            next[change.kind.key()] = json!(change.destination);
            if change.kind == Kind::Models {
                follow_models(&mut next, &msg["folders"]);
            }
            let ok = worker::save(&next).is_ok();
            if ok {
                self.cfg = next;
                if change.kind == Kind::Records && self.book.root.is_some() {
                    self.book.root = Some(change.destination.clone());
                }
            }
            let _ = change.reply.send(ok);
            return;
        }
        if msg["busy"] == true {
            change.progress = msg.clone();
        } else {
            let kind = change.kind;
            self.migration = None;
            if msg["error"] != true {
                if kind == Kind::Models {
                    self.post(json!({"kind":"modelDir","target":"modelCache","path":self.cfg["modelCache"],"modelDir":self.cfg["modelDir"],"packDir":self.cfg["packDir"]}));
                    self.refresh_model_search();
                } else {
                    self.post(journal::paths(&self.cfg));
                    if kind == Kind::Records {
                        self.catalog();
                    }
                }
            }
            self.note(msg["text"].as_str().unwrap_or(FAILED), msg["error"] == true);
        }
        self.post(msg)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::sync::atomic::{AtomicUsize, Ordering};
    fn fixture(test: impl FnOnce(&Path, &Path, &Path)) {
        static ID: AtomicUsize = AtomicUsize::new(0);
        let root = Path::new(env!("CARGO_MANIFEST_DIR"))
            .join(".checks")
            .join(format!(
                "folder-test-{}-{}",
                std::process::id(),
                ID.fetch_add(1, Ordering::Relaxed)
            ));
        fs::create_dir_all(root.parent().unwrap()).unwrap();
        fs::create_dir(&root).unwrap();
        let (a, b) = (root.join("原目录"), root.join("新 目录"));
        fs::create_dir(&a).unwrap();
        fs::create_dir(&b).unwrap();
        test(&root, &a, &b);
        fs::remove_dir_all(&root).unwrap();
    }
    fn put(path: &Path, data: &[u8]) {
        fs::create_dir_all(path.parent().unwrap()).unwrap();
        fs::write(path, data).unwrap();
    }
    const NAME: &str = "Luma-2026-01-01_00-00-00-000";
    #[test]
    fn managed_models_and_download_fragments_move_together() {
        fixture(|app, from, to| {
            let spec = &models::catalog()["small"];
            let dir = models::folder(from, spec);
            let dest = models::folder(to, spec);
            let rel = Path::new("translations")
                .join(models::translations()["ja-zh"]["folder"].as_str().unwrap());
            put(&dir.join(".luma-managed"), SPEECH);
            put(&dir.join("model.bin"), b"speech");
            put(&dir.join("config.json.luma-part"), b"partial");
            put(&dir.join("my-file"), b"user");
            put(&from.join(&rel).join(".yifu-translation"), TRANSLATION);
            put(&from.join(&rel).join("model.bin"), b"translation");
            put(&from.join(&rel).join("model.bin.installing"), b"unfinished");
            let external = models::folder(from, &models::catalog()["base"]);
            put(&external.join("model.bin"), b"external");
            let p = plan(Kind::Models, &json!({}), from, to, app).unwrap();
            assert_eq!(p.files.len(), 6);
            let mut cfg =
                json!({"modelDir":dir,"packDir":external,"_profiles":{"one":{"modelDir":dir}}});
            follow_models(&mut cfg, &p.folders());
            assert_eq!(cfg["modelDir"], json!(dest));
            assert_eq!(cfg["_profiles"]["one"]["modelDir"], json!(dest));
            assert_eq!(cfg["packDir"], json!(external));
            assert!(p.execute(to, |_| {}, || true).unwrap());
            assert_eq!(fs::read(dest.join("model.bin")).unwrap(), b"speech");
            assert_eq!(
                fs::read(dest.join("config.json.luma-part")).unwrap(),
                b"partial"
            );
            assert_eq!(
                fs::read(to.join(&rel).join("model.bin.installing")).unwrap(),
                b"unfinished"
            );
            assert!(external.join("model.bin").is_file() && dir.join("my-file").is_file());
            assert!(!dir.join("model.bin").exists() && !from.join(&rel).join("model.bin").exists());
        });
    }
    #[test]
    fn rollback_preserves_source_and_identical_existing_destinations() {
        fixture(|app, a, b| {
            let md = format!("{NAME}.md");
            let srt = format!("{NAME}.srt");
            put(&a.join(&md), b"original");
            put(&a.join(&srt), b"subtitles");
            put(&b.join(&srt), b"subtitles");
            let plan = plan(Kind::Records, &json!({}), a, b, app).unwrap();
            assert_eq!(plan.execute(b, |_| {}, || false), Err(SAVING));
            assert!(!b.join(&md).exists());
            assert!(a.join(&md).exists() && a.join(&srt).exists());
            assert_eq!(fs::read(b.join(&srt)).unwrap(), b"subtitles");
            assert!(plan.execute(b, |_| {}, || true).unwrap());
            assert!(!a.join(&md).exists() && !a.join(&srt).exists());
            assert_eq!(fs::read(b.join(&md)).unwrap(), b"original");
        });
    }
    #[test]
    fn collisions_never_overwrite_even_at_same_size() {
        fixture(|app, a, b| {
            let md = format!("{NAME}.md");
            put(&a.join(&md), b"abcd");
            put(&b.join(&md), b"WXYZ");
            let p = plan(Kind::Records, &json!({}), a, b, app).unwrap();
            assert_eq!(
                p.execute(b, |_| {}, || panic!("must not commit")),
                Err(CONFLICT)
            );
            assert_eq!(fs::read(a.join(&md)).unwrap(), b"abcd");
            assert_eq!(fs::read(b.join(&md)).unwrap(), b"WXYZ");
        })
    }
    #[test]
    fn sessions_exports_and_backup_sets_only() {
        fixture(|root, a, b| {
            let app = root.join("program");
            fs::create_dir(&app).unwrap();
            let inside = app.join("Backups");
            fs::create_dir(&inside).unwrap();
            assert_eq!(plan(Kind::Backup, &json!({}), a, &inside, &app).err(), Some(BACKUP_IN_APP));
            for file in [
                format!("{NAME}.srt"),
                format!("{NAME}.txt"),
                format!("{NAME}-translated.srt"),
                format!("{NAME}-both-2026-02-01_01-02-03-456.vtt"),
                format!("{NAME}/{NAME}.md"),
            ] {
                put(&a.join(file), b"record");
            }
            put(&a.join("notes.md"), b"leave");
            put(&a.join(NAME).join("song.srt"), b"leave");
            let p = plan(Kind::Backup, &json!({}), a, b, &app).unwrap();
            assert_eq!(p.files.len(), 5);
            assert!(p.execute(b, |_| {}, || true).unwrap());
            assert!(a.join("notes.md").exists() && a.join(NAME).join("song.srt").exists());
            assert!(b.join(NAME).join(format!("{NAME}.md")).is_file());
        })
    }
    #[test]
    fn reject_overlaps_and_protected_roots() {
        fixture(|app, a, b| {
            fs::create_dir(a.join("nested")).unwrap();
            fs::create_dir(app.join("runtime")).unwrap();
            for dest in [
                a.to_owned(),
                a.join("nested"),
                app.to_owned(),
                app.join("runtime"),
            ] {
                assert!(plan(Kind::Records, &json!({}), a, &dest, app).is_err());
            }
            assert!(plan(Kind::Models, &json!({"backupDir":b}), a, b, app).is_err());
            assert!(plan(Kind::Models, &json!({}), a, b, app)
                .unwrap()
                .execute(b, |_| {}, || true)
                .unwrap());
        })
    }
    #[test]
    fn custom_outputs_need_matching_session_and_contents() {
        fixture(|app, a, b| {
            let mut log = journal::Journal::default();
            let cfg = json!({"recordDir":a,"liveTxt":true,"outputName":"我的字幕.txt","saveTranslatedSrt":true,"translatedName":"result.srt","service":"local"});
            log.push(json!({"a":"hello","b":"你好","start":0,"end":300}), &cfg)
                .unwrap();
            log.close();
            put(&a.join("personal.srt"), b"unrelated");
            let p = plan(Kind::Records, &cfg, a, b, app).unwrap();
            assert_eq!(p.files.len(), 4);
            put(&a.join("result.srt"), b"user replacement");
            let p = plan(Kind::Records, &cfg, a, b, app).unwrap();
            assert_eq!(p.files.len(), 3);
            assert!(p.execute(b, |_| {}, || true).unwrap());
            assert!(b.join("我的字幕.txt").is_file());
            assert!(a.join("result.srt").is_file() && a.join("personal.srt").is_file());
        });
    }
    #[test]
    fn reject_hardlinked_files() {
        fixture(|app, a, b| {
            let md = format!("{NAME}.md");
            put(&a.join("private"), b"leave");
            fs::hard_link(a.join("private"), a.join(&md)).unwrap();
            let p = plan(Kind::Records, &json!({}), a, b, app).unwrap();
            assert_eq!(p.execute(b, |_| {}, || panic!("link")), Err(UNSAFE));
            assert!(a.join("private").exists() && !b.join(&md).exists());
        })
    }
}
