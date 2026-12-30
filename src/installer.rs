//! Installer runs as a copy of the current (trusted) executable. The UI never
//! supplies a path, version or command line. Only the packaged files below move.
use crate::{worker, Bus};
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use std::{
    collections::{BTreeMap, BTreeSet},
    fs::{self, File},
    io::{self, Write},
    os::windows::{fs::MetadataExt, process::CommandExt},
    path::{Path, PathBuf},
    process::{self, Command, Stdio},
    sync::atomic::{AtomicBool, Ordering},
    thread,
    time::{Duration, Instant},
};
use windows_sys::Win32::{
    Foundation::{CloseHandle, WAIT_OBJECT_0},
    System::Threading::{OpenProcess, WaitForSingleObject, PROCESS_SYNCHRONIZE},
};

const WORK: &str = ".yifu-update";
const DIRS: [&str; 4] = ["engine", "runtime", "docs", "icons"];
const PROGRAM: &str = "YiFuIF.exe";
const LEGACY: &str = "LumaCaption.exe";
const OWNER: &[u8] = b"YiFuIF portable update 1\n";
const HIDDEN: u32 = 0x08000000;
const TICK: Duration = Duration::from_millis(100);
const POLL: Duration = Duration::from_millis(50);
static ACKNOWLEDGED: AtomicBool = AtomicBool::new(false);
type Result<T> = io::Result<T>;

#[derive(Serialize, Deserialize)]
struct Manifest {
    tag: String,
    files: BTreeMap<String, String>,
}
#[derive(Serialize, Deserialize)]
struct Entry {
    name: String,
    existed: bool,
}
fn allowed(name: &str) -> bool {
    DIRS.contains(&name)
        || matches!(
            name,
            PROGRAM
                | LEGACY
                | "LICENSE"
                | "NOTICE"
                | "NOTICE.md"
                | "SECURITY.md"
                | "TERMS.md"
                | "UPSTREAM.md"
                | "LICENSES.md"
                | "README.md"
                | "README.zh.md"
                | "README.en.md"
                | "README.ja.md"
                | "GUIDE.zh.md"
                | "GUIDE.en.md"
                | "GUIDE.ja.md"
                | "CHANGELOG.md"
                | "CHANGELOG.en.md"
                | "CHANGELOG.ja.md"
        )
}
fn ensure(ok: bool) -> Result<()> {
    if ok {
        Ok(())
    } else {
        Err(io::ErrorKind::InvalidData.into())
    }
}
fn plain(p: &Path, folder: bool) -> Result<()> {
    let m = p.symlink_metadata()?;
    ensure(m.file_attributes() & 0x400 == 0 && if folder { m.is_dir() } else { m.is_file() })
}
fn write_new(p: &Path, content: &[u8]) -> Result<()> {
    let mut file = File::create_new(p)?;
    file.write_all(content)?;
    file.sync_all()
}
fn copy_durable(from: &Path, to: &Path) -> Result<()> {
    let mut input = File::open(from)?;
    let mut output = File::create_new(to)?;
    io::copy(&mut input, &mut output)?;
    output.sync_all()
}
fn write_through(from: &Path, to: &Path) -> Result<()> {
    use std::os::windows::ffi::OsStrExt;
    use windows_sys::Win32::Storage::FileSystem::{
        MoveFileExW, MOVEFILE_REPLACE_EXISTING, MOVEFILE_WRITE_THROUGH,
    };
    let wide = |p: &Path| {
        p.as_os_str()
            .encode_wide()
            .chain(Some(0))
            .collect::<Vec<_>>()
    };
    let (a, b) = (wide(from), wide(to));
    if unsafe {
        MoveFileExW(
            a.as_ptr(),
            b.as_ptr(),
            MOVEFILE_REPLACE_EXISTING | MOVEFILE_WRITE_THROUGH,
        )
    } == 0
    {
        return Err(io::Error::last_os_error());
    }
    Ok(())
}
fn marked(w: &Path, name: &str) -> bool {
    let file = w.join(name);
    plain(&file, false).is_ok() && fs::read(file).is_ok_and(|v| v == b"ok")
}
pub(crate) fn atomic_new(path: &Path, bytes: &[u8]) -> Result<()> {
    let tmp = path.with_extension("pending");
    if tmp.try_exists()? {
        plain(&tmp, false)?;
        fs::remove_file(&tmp)?;
    }
    write_new(&tmp, bytes)?;
    retry_move(&tmp, path)
}
fn mark(w: &Path, name: &str) -> Result<()> {
    atomic_new(&w.join(name), b"ok")
}
fn journaled(w: &Path) -> bool {
    w.join("plan").exists() || w.join("plan.backup").exists()
}
fn maintenance(root: &Path) -> Result<File> {
    lock_file(&root.join(".yifu-maintenance.lock"))
}
fn maintenance_wait(root: &Path, timeout: Duration) -> Result<File> {
    let start = Instant::now();
    loop {
        match maintenance(root) {
            Err(e) if e.kind() == io::ErrorKind::WouldBlock && start.elapsed() < timeout => {
                thread::sleep(TICK);
            }
            other => return other,
        }
    }
}
fn create_work(w: &Path) -> Result<()> {
    fs::create_dir(w)?;
    write_new(&w.join("owner"), OWNER)
}

// A snapshot is local to this Windows account. The signed remote archive is
// never used for rollback. DPAPI binds the version, time and manifest hash.
const PREVIOUS: &str = ".yifu-previous";
const VERSION: &str = concat!("v", env!("CARGO_PKG_VERSION"));
#[derive(Serialize, Deserialize)]
struct Receipt {
    tag: String,
    created: u64,
    digest: String,
}
fn now() -> u64 {
    std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .unwrap_or_default()
        .as_secs()
}
impl Receipt {
    fn expires(&self, days: u64) -> u64 {
        self.created.saturating_add(days.clamp(1, 365) * 86400)
    }
}
fn receipt(folder: &Path) -> Result<Receipt> {
    owned(folder)?;
    let path = folder.join("snapshot");
    plain(&path, false)?;
    ensure(path.metadata()?.len() < 4096)?;
    // DPAPI returns ERROR_INVALID_PARAMETER for a truncated blob on some
    // Windows builds and ERROR_INVALID_DATA for a malformed one on others.
    let bytes = worker::protect(&fs::read(path)?, false).map_err(|e| match e.raw_os_error() {
        Some(13 | 87) => io::ErrorKind::InvalidData.into(),
        _ => e,
    })?;
    let record: Receipt = serde_json::from_slice(&bytes)?;
    ensure(record.tag.starts_with('v') && record.tag.len() < 32 && record.digest.len() == 64)?;
    Ok(record)
}
fn collect_files(dir: &Path, base: &Path, files: &mut BTreeMap<String, String>) -> Result<()> {
    plain(dir, true)?;
    for e in fs::read_dir(dir)? {
        let path = e?.path();
        if dir == base {
            let name = path
                .file_name()
                .and_then(|s| s.to_str())
                .ok_or(io::ErrorKind::InvalidData)?;
            ensure(allowed(name))?;
            plain(&path, DIRS.contains(&name))?;
        }
        if path.is_dir() {
            collect_files(&path, base, files)?;
        } else {
            let name = path
                .strip_prefix(base)
                .ok()
                .and_then(Path::to_str)
                .ok_or(io::ErrorKind::InvalidData)?
                .replace('\\', "/");
            ensure(files.insert(name, sha_file(&path)?).is_none())?;
        }
    }
    Ok(())
}
fn snapshot(w: &Path) -> Result<()> {
    let old = w.join("old");
    let mut files = BTreeMap::new();
    collect_files(&old, &old, &mut files)?;
    ensure(files.contains_key(PROGRAM))?;
    let save = w.join("save");
    fs::create_dir(&save)?;
    write_new(&save.join("owner"), OWNER)?;
    let raw = serde_json::to_vec(&Manifest {
        tag: VERSION.to_owned(),
        files,
    })?;
    ensure(raw.len() < 16 * 1024 * 1024)?;
    write_new(&save.join("manifest.json"), &raw)?;
    let record = Receipt {
        tag: VERSION.to_owned(),
        created: now(),
        digest: format!("{:x}", Sha256::digest(&raw)),
    };
    let protected = worker::protect(&serde_json::to_vec(&record)?, true)?;
    write_new(&save.join("snapshot"), &protected)?;
    write_new(
        &w.join("snapshot.id"),
        format!("{:x}", Sha256::digest(&protected)).as_bytes(),
    )
}
fn checked_manifest(folder: &Path, record: &Receipt) -> Result<Vec<u8>> {
    for item in fs::read_dir(folder)? {
        let name = item?.file_name();
        ensure(matches!(
            name.to_str(),
            Some("owner" | "manifest.json" | "snapshot" | "files")
        ))?;
    }
    let file = folder.join("manifest.json");
    plain(&file, false)?;
    ensure(file.metadata()?.len() < 16 * 1024 * 1024)?;
    let bytes = fs::read(file)?;
    ensure(format!("{:x}", Sha256::digest(&bytes)) == record.digest)?;
    let mut meta: Manifest = serde_json::from_slice(&bytes)?;
    ensure(meta.tag == record.tag && meta.files.contains_key(PROGRAM))?;
    let base = folder.join("files");
    inspect(&base, &base, &mut meta.files)?;
    ensure(meta.files.is_empty())?;
    Ok(bytes)
}
// Idempotent after each rename. The old snapshot is retired only after the
// replacement has booted. Until then the current transaction still owns "old".
fn finalize(root: &Path, w: &Path) -> Result<()> {
    ensure(marked(w, "committed"))?;
    if marked(w, "finished") {
        return Ok(());
    }
    let previous = root.join(PREVIOUS);
    let save = w.join("save");
    let id = fs::read_to_string(w.join("snapshot.id"))?;
    if save.try_exists()? {
        receipt(&save)?;
        ensure(sha_file(&save.join("snapshot"))? == id)?;
        if w.join("old").try_exists()? {
            plain(&w.join("old"), true)?;
            retry_move(&w.join("old"), &save.join("files"))?;
        }
        plain(&save.join("files"), true)?;
        if previous.try_exists()? {
            receipt(&previous)?;
            retry_move(&previous, &w.join("retired"))?;
        }
        retry_move(&save, &previous)?;
    }
    receipt(&previous)?;
    ensure(sha_file(&previous.join("snapshot"))? == id)?;
    plain(&previous.join("files"), true)?;
    mark(w, "finished")
}
fn copy_checked_tree(from: &Path, to: &Path) -> Result<()> {
    plain(from, true)?;
    fs::create_dir(to)?;
    for entry in fs::read_dir(from)? {
        let entry = entry?;
        let src = entry.path();
        let dest = to.join(entry.file_name());
        if src.is_dir() {
            copy_checked_tree(&src, &dest)?;
        } else {
            plain(&src, false)?;
            copy_durable(&src, &dest)?;
        }
    }
    Ok(())
}
pub fn prepare_previous(days: u64, expected: &str) -> Result<(String, String)> {
    let root = packaged()?;
    let prev = root.join(PREVIOUS);
    let w = root.join(WORK);
    owned(&w)?;
    let record = receipt(&prev)?;
    ensure(record.digest == expected && now() < record.expires(days))?;
    let raw = checked_manifest(&prev, &record)?;
    copy_checked_tree(&prev.join("files"), &w.join("next"))?;
    write_new(&w.join("manifest.json"), &raw)?;
    mark(&w, "manual")?;
    Ok((record.tag, record.digest))
}
pub fn previous(days: u64) -> serde_json::Value {
    use serde_json::{json, Value};
    let Ok(root) = packaged() else {
        return Value::Null;
    };
    let dir = root.join(PREVIOUS);
    if !dir.exists() {
        return Value::Null;
    }
    match receipt(&dir) {
        Ok(record) => {
            json!({"tag":record.tag,"expires":record.expires(days),"created":record.created,
            "expired":now()>=record.expires(days),"id":record.digest})
        }
        Err(_) => json!({"invalid":true}),
    }
}
pub fn expire(days: u64) -> Result<()> {
    expire_at(&packaged()?, days, now())
}
fn expire_at(root: &Path, days: u64, timestamp: u64) -> Result<()> {
    let prev = root.join(PREVIOUS);
    let w = root.join(WORK);
    let _guard = maintenance(root)?;
    ensure(!w.try_exists()?)?;
    let record = receipt(&prev)?;
    ensure(timestamp >= record.expires(days))?;
    // Only delete an intact snapshot. Never recursively remove a foreign folder.
    checked_manifest(&prev, &record)?;
    create_work(&w)?;
    retry_move(&prev, &w.join("retired"))?;
    clean(&w)
}

fn owned(w: &Path) -> Result<()> {
    plain(w, true)?;
    plain(&w.join("owner"), false)?;
    ensure(fs::read(w.join("owner"))? == OWNER)
}
fn packaged() -> Result<PathBuf> {
    let exe = std::env::current_exe()?;
    let root = exe
        .parent()
        .ok_or(io::ErrorKind::InvalidInput)?
        .to_path_buf();
    let name = exe
        .file_name()
        .and_then(|n| n.to_str())
        .ok_or(io::ErrorKind::InvalidInput)?;
    ensure(name.eq_ignore_ascii_case(PROGRAM) || name.eq_ignore_ascii_case(LEGACY))?;
    ensure(worker::paths().1 == root)?;
    plain(&root, true)?;
    plain(&root.join(PROGRAM), false)?;
    Ok(root)
}
fn lock(w: &Path) -> Result<File> {
    lock_file(&w.join("lock"))
}
fn lock_file(path: &Path) -> Result<File> {
    if path.try_exists()? {
        plain(path, false)?
    }
    let f = File::options()
        .read(true)
        .write(true)
        .create(true)
        .truncate(false)
        .open(path)?;
    f.try_lock().map_err(|_| io::ErrorKind::WouldBlock)?;
    Ok(f)
}
// The four application directories are swapped as units. Decline an install
// when a user points a model, recording or backup folder inside any of them.
pub(crate) fn overlap(root: &Path, cfg: &serde_json::Value) -> bool {
    let normalize = |p: &Path| {
        p.canonicalize()
            .unwrap_or_else(|_| p.to_owned())
            .to_string_lossy()
            .trim_start_matches(r"\\?\")
            .to_lowercase()
    };
    let mut dirs = DIRS.to_vec();
    dirs.extend([WORK, PREVIOUS]);
    let protected: Vec<_> = dirs
        .iter()
        .map(|d| PathBuf::from(normalize(&root.join(d))))
        .collect();
    let points_inside = |v: &serde_json::Value| {
        [
            "recordDir",
            "backupDir",
            "modelCache",
            "modelDir",
            "packDir",
        ]
        .iter()
        .any(|key| {
            let Some(path) = v[*key].as_str().filter(|s| !s.is_empty()) else {
                return false;
            };
            let dest = PathBuf::from(normalize(&root.join(path)));
            protected.iter().any(|dir| dest.starts_with(dir))
        })
    };
    points_inside(cfg)
        || cfg["_profiles"]
            .as_object()
            .is_some_and(|all| all.values().any(points_inside))
}
pub fn overlaps_user_data(cfg: &serde_json::Value) -> bool {
    packaged().is_ok_and(|root| overlap(&root, cfg))
}
pub fn cancel() {
    if let Ok(root) = packaged() {
        let _ = write_new(&root.join(WORK).join("cancel"), b"cancel");
    }
}
// Reclaim the large trees while the helper owns the lock. In particular a
// rollback must not depend on the restored UI staying open during cleanup.
fn prune(w: &Path) -> Result<()> {
    owned(w)?;
    for name in ["next", "old"] {
        let p = w.join(name);
        if p.try_exists()? {
            plain(&p, true)?;
            fs::remove_dir_all(p)?;
        }
    }
    Ok(())
}
fn clean(w: &Path) -> Result<()> {
    if !w.try_exists()? {
        return Ok(());
    }
    plain(w, true)?;
    if fs::read_dir(w)?.next().is_none() {
        return fs::remove_dir(w);
    }
    owned(w)?;
    let preparing = lock_file(&w.join("preparing"))?;
    let guard = lock(w)?;
    ensure(!journaled(w) || marked(w, "finished") || marked(w, "restored"))?;
    prune(w)?;
    // Never follow a reparse point, or delete an unrelated directory with a similar name.
    for name in ["installer.exe", "recover.exe"] {
        let path = w.join(name);
        if path.try_exists()? {
            plain(&path, false)?;
            fs::remove_file(path)?;
        }
    }
    // Keep completion records and ownership until the heavy trees and both
    // journal copies are gone. A crash during cleanup can only resume cleanup.
    for name in ["retired", "save"] {
        let path = w.join(name);
        if path.try_exists()? {
            plain(&path, true)?;
            fs::remove_dir_all(path)?;
        }
    }
    for name in ["plan", "plan.backup", "committed"] {
        let path = w.join(name);
        if path.try_exists()? {
            plain(&path, false)?;
            fs::remove_file(path)?;
        }
    }
    drop(guard);
    drop(preparing);
    for entry in fs::read_dir(w)? {
        let path = entry?.path();
        if path != w.join("owner") {
            plain(&path, false)?;
            fs::remove_file(path)?;
        }
    }
    fs::remove_file(w.join("owner"))?;
    fs::remove_dir(w)
}
// A previous rollback copy is not an input to a forward update. Keep a
// damaged, app-owned copy outside the tree that finalize() can retire.
// Never replay it, expire it, or move an unowned directory or junction.
fn preserve_invalid_previous(root: &Path) -> Result<()> {
    let previous = root.join(PREVIOUS);
    if !previous.try_exists()? {
        return Ok(());
    }
    owned(&previous)?;
    let Err(e) = receipt(&previous).and_then(|record| checked_manifest(&previous, &record)) else {
        return Ok(());
    };
    if !matches!(
        e.kind(),
        io::ErrorKind::InvalidData | io::ErrorKind::NotFound | io::ErrorKind::UnexpectedEof
    ) {
        return Err(e);
    }
    owned(&previous)?;
    let saved = root.join(format!(".yifu-preserved-{}-{}", now(), process::id()));
    fs::create_dir(&saved)?;
    retry_move(&previous, &saved.join("backup"))?;
    crate::journal::log(
        "WARN",
        "旧回滚备份未通过校验，已单独保留在 .yifu-preserved-* 目录",
    );
    Ok(())
}
pub fn begin(manual: bool) -> Result<File> {
    let root = packaged()?;
    let work = root.join(WORK);
    let _guard = maintenance_wait(&root, Duration::from_secs(10))?;
    clean(&work)?;
    if !manual {
        preserve_invalid_previous(&root)?;
    }
    create_work(&work)?;
    lock_file(&work.join("preparing"))
}
pub fn discard() {
    if let Ok(root) = packaged() {
        if let Ok(_guard) = maintenance(&root) {
            let _ = clean(&root.join(WORK));
        }
    }
}
fn sha_file(path: &Path) -> Result<String> {
    plain(path, false)?;
    let mut digest = Sha256::new();
    io::copy(&mut File::open(path)?, &mut digest)?;
    Ok(format!("{:x}", digest.finalize()))
}
fn inspect(dir: &Path, base: &Path, expected: &mut BTreeMap<String, String>) -> Result<()> {
    plain(dir, true)?;
    for entry in fs::read_dir(dir)? {
        let p = entry?.path();
        if p.is_dir() {
            inspect(&p, base, expected)?;
        } else {
            let key = p
                .strip_prefix(base)
                .map_err(|_| io::ErrorKind::InvalidInput)?
                .to_string_lossy()
                .replace('\\', "/");
            let digest = expected.remove(&key).ok_or(io::ErrorKind::InvalidData)?;
            ensure(sha_file(&p)? == digest)?;
        }
    }
    Ok(())
}
fn plan(root: &Path, w: &Path, seal: &str, tag: &str) -> Result<Vec<Entry>> {
    let next = w.join("next");
    let p = w.join("manifest.json");
    plain(&p, false)?;
    ensure(p.metadata()?.len() < 16 * 1024 * 1024)?;
    let data = fs::read(&p)?;
    ensure(format!("{:x}", Sha256::digest(&data)) == seal)?;
    let mut manifest: Manifest = serde_json::from_slice(&data)?;
    ensure(manifest.tag == tag && manifest.files.contains_key(PROGRAM))?;
    inspect(&next, &next, &mut manifest.files)?;
    ensure(
        manifest.files.is_empty()
            && worker::missing_bootstrap(&next, &next.join("runtime/python.exe")).is_none(),
    )?;
    if next.join(LEGACY).try_exists()? {
        ensure(marked(w, "manual") && root.join(LEGACY).try_exists()?)?;
    } else if root.join(LEGACY).try_exists()? {
        copy_durable(&next.join(PROGRAM), &next.join(LEGACY))?;
    }
    let mut items = Vec::new();
    for e in fs::read_dir(next)? {
        let e = e?;
        let name = e
            .file_name()
            .into_string()
            .map_err(|_| io::ErrorKind::InvalidData)?;
        ensure(allowed(&name))?;
        let folder = DIRS.contains(&name.as_str());
        plain(&e.path(), folder)?;
        let live = root.join(&name);
        let existed = live.try_exists()?;
        if existed {
            plain(&live, folder)?;
        }
        items.push(Entry { name, existed });
    }
    items.sort_by_key(|item| item.name == PROGRAM);
    Ok(items)
}
fn retry_move(from: &Path, to: &Path) -> Result<()> {
    for _ in 0..25 {
        match write_through(from, to) {
            Err(e) if matches!(e.raw_os_error(), Some(5 | 32 | 33)) => thread::sleep(TICK),
            result => return result,
        }
    }
    write_through(from, to)
}
fn swap(root: &Path, w: &Path, items: &[Entry]) -> Result<()> {
    let old = w.join("old");
    fs::create_dir(&old)?;
    let data = serde_json::to_vec(items)?;
    let sealed = worker::protect(&data, true)?;
    atomic_new(&w.join("plan.backup"), &sealed)?;
    atomic_new(&w.join("plan"), &sealed)?;
    for item in items {
        ensure(allowed(&item.name))?;
        let live = root.join(&item.name);
        let backup = old.join(&item.name);
        if item.existed {
            if item.name == PROGRAM || item.name == LEGACY {
                // Do not leave a missing launcher if power fails during replacement.
                let tmp = w.join("launcher.copy");
                copy_durable(&live, &tmp)?;
                retry_move(&tmp, &backup)?;
                ensure(sha_file(&live)? == sha_file(&backup)?)?;
            } else {
                retry_move(&live, &backup)?;
            }
        } else {
            ensure(!live.try_exists()?)?;
        }
        retry_move(&w.join("next").join(&item.name), &live)?;
    }
    Ok(())
}
fn restore(root: &Path, w: &Path) -> Result<()> {
    owned(w)?;
    plain(&w.join("old"), true)?;
    plain(&w.join("next"), true)?;
    ensure(!marked(w, "committed"))?;
    let read_plan = |name: &str| -> Result<Vec<Entry>> {
        let path = w.join(name);
        plain(&path, false)?;
        ensure(path.metadata()?.len() < 8192)?;
        let bytes = worker::protect(&fs::read(path)?, false)?;
        Ok(serde_json::from_slice(&bytes)?)
    };
    let items = read_plan("plan").or_else(|_| read_plan("plan.backup"))?;
    ensure(!items.is_empty())?;
    let mut seen = BTreeSet::new();
    for item in &items {
        ensure(allowed(&item.name) && seen.insert(&item.name))?;
    }
    for item in items.iter().rev() {
        let live = root.join(&item.name);
        let backup = w.join("old").join(&item.name);
        let staged = w.join("next").join(&item.name);
        if item.existed && !backup.try_exists()? {
            plain(&live, DIRS.contains(&item.name.as_str()))?;
            continue;
        }
        if item.existed && (item.name == PROGRAM || item.name == LEGACY) {
            plain(&backup, false)?;
            // Replace in one operation, even if recovery itself was interrupted.
            retry_move(&backup, &live)?;
            continue;
        }
        if live.try_exists()? && !staged.try_exists()? {
            retry_move(&live, &staged)?;
        }
        if item.existed {
            plain(&backup, DIRS.contains(&item.name.as_str()))?;
            if !live.try_exists()? {
                retry_move(&backup, &live)?;
            }
        }
    }
    mark(w, "restored")
}

fn engine_check(root: &Path) -> Result<()> {
    let mut child = Command::new(root.join("runtime/python.exe"))
        .current_dir(root)
        .args([
            "-I",
            "-B",
            "-X",
            "utf8",
            "-c",
            "import sys;sys.path.insert(0,'engine');import run,updates,ctranslate2,faster_whisper",
        ])
        .creation_flags(HIDDEN)
        .stdin(Stdio::null())
        .stdout(Stdio::null())
        .stderr(Stdio::null())
        .spawn()?;
    let start = Instant::now();
    while start.elapsed() < Duration::from_secs(40) {
        if let Some(status) = child.try_wait()? {
            return ensure(status.success());
        }
        thread::sleep(TICK);
    }
    let _ = child.kill();
    let _ = child.wait();
    Err(io::ErrorKind::TimedOut.into())
}
fn trial(root: &Path, w: &Path, tag: &str) -> Result<()> {
    engine_check(root)?;
    let mut child = Command::new(root.join(PROGRAM))
        .current_dir(root)
        .arg("--yifu-trial")
        .spawn()?;
    let status = (|| {
        let start = Instant::now();
        let expected = format!("{}:{tag}", child.id());
        while start.elapsed() < Duration::from_secs(40) {
            ensure(child.try_wait()?.is_none())?;
            if let Ok(text) = fs::read_to_string(w.join("healthy")) {
                if text.is_empty() {
                    thread::sleep(TICK);
                    continue;
                }
                ensure(text == expected)?;
                // Catch a process that exits immediately after creating its first window.
                for _ in 0..25 {
                    thread::sleep(TICK);
                    ensure(child.try_wait()?.is_none())?;
                }
                return mark(w, "committed");
            }
            thread::sleep(TICK);
        }
        Err(io::ErrorKind::TimedOut.into())
    })();
    if status.is_err() {
        // Only this helper's uncommitted child can be stopped. Never stop a user's existing session.
        let _ = child.kill();
        let _ = child.wait();
    }
    status
}

fn helper(pid: u32, seal: &str, tag: &str) -> Result<()> {
    let exe = std::env::current_exe()?;
    let w = exe.parent().ok_or(io::ErrorKind::InvalidInput)?;
    let root = w.parent().ok_or(io::ErrorKind::InvalidInput)?;
    ensure(
        exe.parent() == Some(w)
            && exe
                .file_name()
                .and_then(|n| n.to_str())
                .is_some_and(|n| n.eq_ignore_ascii_case("installer.exe"))
            && w == root.join(WORK),
    )?;
    owned(w)?;
    let _lock = lock(w)?;
    ensure(!w.join("plan").try_exists()? && !w.join("go").try_exists()?)?;
    let items = plan(root, w, seal, tag)?;
    let parent = unsafe { OpenProcess(PROCESS_SYNCHRONIZE, 0, pid) };
    ensure(!parent.is_null())?;
    write_new(&w.join("waiting"), b"ok")?;
    let start = Instant::now();
    let closed = loop {
        let status = unsafe { WaitForSingleObject(parent, 200) };
        if status == WAIT_OBJECT_0
            || start.elapsed() > Duration::from_secs(60)
            || w.join("cancel").exists()
        {
            break status;
        }
    };
    unsafe { CloseHandle(parent) };
    if closed != WAIT_OBJECT_0
        || w.join("cancel").exists()
        || !fs::read(w.join("go")).is_ok_and(|data| data == seal.as_bytes())
    {
        // No change has started. A new request can clean up the staging area.
        let _ = fs::remove_file(w.join("waiting"));
        return Ok(());
    }
    let outcome = swap(root, w, &items)
        .and_then(|_| snapshot(w))
        .and_then(|_| trial(root, w, tag));
    if let Err(err) = outcome {
        if journaled(w) {
            restore(root, w)?;
        }
        // Keep the journal and the previous files if restoration itself failed.
        let _ = prune(w);
        drop(_lock);
        Command::new(root.join(PROGRAM))
            .current_dir(root)
            .arg("--yifu-rollback")
            .spawn()?;
        return Err(err);
    }
    finalize(root, w)?;
    Ok(())
}
pub fn launch(seal: &str, tag: &str) -> Result<()> {
    let root = packaged()?;
    let w = root.join(WORK);
    owned(&w)?;
    let helper = w.join("installer.exe");
    let source = std::env::current_exe()?;
    ensure(!helper.try_exists()?)?;
    copy_durable(&source, &helper)?;
    ensure(sha_file(&source)? == sha_file(&helper)?)?;
    let mut child = Command::new(&helper)
        .current_dir(&root)
        .arg("--yifu-apply")
        .arg(process::id().to_string())
        .arg(seal)
        .arg(tag)
        .stdin(Stdio::null())
        .stdout(Stdio::null())
        .stderr(Stdio::null())
        .creation_flags(HIDDEN)
        .spawn()?;
    let start = Instant::now();
    while start.elapsed() < Duration::from_secs(100) {
        ensure(child.try_wait()?.is_none())?;
        if fs::read(w.join("waiting")).is_ok_and(|s| s == b"ok") {
            return Ok(());
        }
        thread::sleep(TICK)
    }
    let _ = child.kill();
    let _ = child.wait();
    Err(io::ErrorKind::TimedOut.into())
}
pub fn allow(seal: &str) -> Result<()> {
    let w = packaged()?.join(WORK);
    ensure(w.join("waiting").is_file())?;
    atomic_new(&w.join("go"), seal.as_bytes())
}
fn mode() -> Option<String> {
    std::env::args().nth(1)
}
pub fn in_trial() -> bool {
    mode().as_deref() == Some("--yifu-trial")
}
fn write_healthy(w: &Path, identity: &str) -> Result<()> {
    let path = w.join("healthy");
    if path.try_exists()? {
        plain(&path, false)?;
        ensure(fs::read_to_string(&path)? == identity)?;
        return Ok(());
    }
    atomic_new(&path, identity.as_bytes())
}
// Wait for the installer helper to commit and finalize `.yifu-previous`, then
// report completion immediately without blocking the UI on deleting retired trees.
fn resolve_trial(w: &Path, commit_wait: Duration, finalize_wait: Duration) -> (&'static str, bool) {
    let start = Instant::now();
    loop {
        if !w.exists() {
            return ("installed", false);
        }
        if marked(w, "committed") || marked(w, "finished") {
            break;
        }
        if start.elapsed() >= commit_wait {
            return ("recoveryPending", false);
        }
        thread::sleep(POLL);
    }
    let manual = marked(w, "manual");
    let fin_start = Instant::now();
    let mut finalized = !w.exists() || marked(w, "finished");
    while !finalized && fin_start.elapsed() < finalize_wait {
        if !w.exists() || marked(w, "finished") {
            finalized = true;
            break;
        }
        if let Some(root) = w.parent() {
            if let Ok(_guard) = maintenance(root) {
                if !w.exists() || marked(w, "finished") {
                    finalized = true;
                    break;
                }
                if let Ok(_lock) = lock(w) {
                    if finalize(root, w).is_ok() || marked(w, "finished") {
                        finalized = true;
                        break;
                    }
                }
            }
        }
        thread::sleep(POLL);
    }
    if !finalized && w.exists() {
        ("recoveryPending", false)
    } else if manual {
        ("reverted", w.exists())
    } else {
        ("installed", w.exists())
    }
}
pub fn acknowledge(bus: Bus) {
    if !in_trial() || ACKNOWLEDGED.swap(true, Ordering::AcqRel) {
        return;
    }
    let fail = |reason: &str| {
        crate::journal::log("WARN", reason);
        bus.send(
            crate::updates::EVENT,
            serde_json::json!({"state":"recoveryPending"}),
        );
    };
    let root = match packaged() {
        Ok(root) => root,
        Err(err) => {
            fail(&format!("更新启动校验未通过（安装路径 · {:?}）", err.kind()));
            return;
        }
    };
    let w = root.join(WORK);
    if !w.exists() {
        bus.send(
            crate::updates::EVENT,
            serde_json::json!({"state":"installed"}),
        );
        return;
    }
    if owned(&w).is_err() {
        fail("更新启动校验未通过（工作目录归属异常）");
        return;
    }
    if marked(&w, "finished") {
        let state = if marked(&w, "manual") {
            "reverted"
        } else {
            "installed"
        };
        let cleanup_dir = w.clone();
        thread::spawn(move || clean_later(cleanup_dir));
        bus.send(crate::updates::EVENT, serde_json::json!({"state":state}));
        return;
    }
    if !w.join("plan").is_file() {
        fail("更新启动校验未通过（缺少事务计划）");
        return;
    }
    let identity = format!("{}:v{}", process::id(), env!("CARGO_PKG_VERSION"));
    if let Err(err) = write_healthy(&w, &identity) {
        fail(&format!("更新启动校验写入状态失败 · {:?}", err.kind()));
        return;
    }
    thread::spawn(move || {
        let (state, cleanup) = resolve_trial(&w, Duration::from_secs(45), Duration::from_secs(15));
        if cleanup {
            let cleanup_dir = w.clone();
            thread::spawn(move || clean_later(cleanup_dir));
        }
        bus.send(crate::updates::EVENT, serde_json::json!({"state":state}));
    });
}
fn clean_later(w: PathBuf) {
    for _ in 0..300 {
        if let Some(root) = w.parent() {
            if let Ok(_guard) = maintenance(root) {
                if !w.exists() {
                    return;
                }
                if marked(&w, "committed") && !marked(&w, "finished") {
                    if let Ok(_lock) = lock(&w) {
                        let _ = finalize(root, &w);
                    }
                }
                if !marked(&w, "finished") && !marked(&w, "restored") && !marked(&w, "committed") {
                    return;
                }
                if clean(&w).is_ok() {
                    return;
                }
            }
        }
        thread::sleep(TICK);
    }
}
pub fn is_rollback() -> bool {
    mode().as_deref() == Some("--yifu-rollback")
}

// A running Windows image may be locked for replacement. Recover from a
// verified copy of the current executable once this launcher has exited.
fn recover(parent: u32) -> Result<()> {
    let exe = std::env::current_exe()?;
    let w = exe.parent().ok_or(io::ErrorKind::InvalidInput)?;
    let root = w.parent().ok_or(io::ErrorKind::InvalidInput)?;
    ensure(
        exe.parent() == Some(w)
            && exe
                .file_name()
                .and_then(|n| n.to_str())
                .is_some_and(|n| n.eq_ignore_ascii_case("recover.exe"))
            && w == root.join(WORK),
    )?;
    owned(w)?;
    let _guard = maintenance(root)?;
    let _lock = lock(w)?;
    ensure(journaled(w) && !marked(w, "committed") && !marked(w, "restored"))?;
    let handle = unsafe { OpenProcess(PROCESS_SYNCHRONIZE, 0, parent) };
    if !handle.is_null() {
        let status = unsafe { WaitForSingleObject(handle, 30000) };
        unsafe { CloseHandle(handle) };
        ensure(status == WAIT_OBJECT_0)?;
    }
    restore(root, w)?;
    drop(_lock);
    drop(_guard);
    Command::new(root.join(PROGRAM))
        .current_dir(root)
        .arg("--yifu-rollback")
        .spawn()?;
    Ok(())
}
fn start_recovery(root: &Path, w: &Path) -> Result<()> {
    let source = std::env::current_exe()?;
    let path = w.join("recover.exe");
    let tmp = w.join("recover.new");
    if tmp.try_exists()? {
        plain(&tmp, false)?;
        fs::remove_file(&tmp)?;
    }
    copy_durable(&source, &tmp)?;
    ensure(sha_file(&source)? == sha_file(&tmp)?)?;
    retry_move(&tmp, &path)?;
    Command::new(&path)
        .current_dir(root)
        .arg("--yifu-recover")
        .arg(process::id().to_string())
        .creation_flags(HIDDEN)
        .spawn()?;
    Ok(())
}

// Recover an interrupted replacement on the next normal launch. A live helper
// owns the transaction lock, so a second launch cannot race the swap.
pub fn dispatch() -> Result<bool> {
    if mode().as_deref() == Some("--yifu-recover") {
        let pid = std::env::args()
            .nth(2)
            .and_then(|s| s.parse().ok())
            .ok_or(io::ErrorKind::InvalidInput)?;
        recover(pid)?;
        return Ok(true);
    }
    if mode().as_deref() == Some("--yifu-apply") {
        let mut args = std::env::args().skip(2);
        let parent = args
            .next()
            .and_then(|id| id.parse().ok())
            .ok_or(io::ErrorKind::InvalidInput)?;
        let seal = args.next().ok_or(io::ErrorKind::InvalidInput)?;
        let tag = args.next().ok_or(io::ErrorKind::InvalidInput)?;
        helper(parent, &seal, &tag)?;
        return Ok(true);
    }
    let Ok(root) = packaged() else {
        return Ok(false);
    };
    let w = root.join(WORK);
    if !w.try_exists()? {
        return Ok(false);
    }
    if let Err(err) = owned(&w) {
        // A foreign folder must never be removed. If there is a journal,
        // do not start potentially half-installed components either.
        if journaled(&w) {
            return Err(err);
        }
        return Ok(false);
    }
    if in_trial() {
        return Ok(false);
    }
    if marked(&w, "committed") || marked(&w, "restored") {
        if marked(&w, "committed") && !marked(&w, "finished") {
            let Ok(_lock) = lock(&w) else { return Ok(true) };
            // A locked backup volume must not prevent a healthy app from opening.
            if finalize(&root, &w).is_err() {
                crate::journal::log("WARN", "上次更新已启动，旧版备份尚未整理完成，将重试");
            }
        }
        thread::spawn(move || clean_later(w));
        return Ok(false);
    }
    if journaled(&w) || w.join("waiting").exists() {
        let Ok(guard) = lock(&w) else { return Ok(true) };
        if journaled(&w) {
            drop(guard);
            start_recovery(&root, &w)?;
            return Ok(true);
        }
    }
    // The app may have lost power during download, extraction or expiry,
    // before any live file moved. Never clean an active staging job.
    thread::spawn(move || {
        if let Ok(_guard) = maintenance(&root) {
            if !journaled(&w) && owned(&w).is_ok() {
                let _ = clean(&w);
            }
        }
    });
    Ok(false)
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;
    fn sandbox(case: &str, run: impl FnOnce(&Path, &Path)) {
        let root = std::env::temp_dir().join(format!(
            "yifu-{}-{}-{}",
            case,
            process::id(),
            std::time::SystemTime::now()
                .duration_since(std::time::UNIX_EPOCH)
                .unwrap()
                .as_nanos()
        ));
        fs::create_dir(&root).unwrap();
        let w = root.join(WORK);
        fs::create_dir(&w).unwrap();
        write_new(&w.join("owner"), OWNER).unwrap();
        fs::create_dir(w.join("next")).unwrap();
        run(&root, &w);
        fs::remove_dir_all(&root).unwrap();
    }
    fn prepare_swap(root: &Path, w: &Path, old: &[u8], new: &[u8]) {
        fs::write(root.join(PROGRAM), old).unwrap();
        fs::write(w.join("next").join(PROGRAM), new).unwrap();
        swap(
            root,
            w,
            &[Entry {
                name: PROGRAM.into(),
                existed: true,
            }],
        )
        .unwrap();
        snapshot(w).unwrap();
    }
    #[test]
    fn interrupted_commit_rotates_exactly_one_snapshot() {
        for cut in 0..=3 {
            sandbox("rotation", |root, w| {
                prepare_swap(root, w, b"first", b"second");
                mark(w, "committed").unwrap();
                finalize(root, w).unwrap();
                clean(w).unwrap();
                create_work(w).unwrap();
                fs::create_dir(w.join("next")).unwrap();
                prepare_swap(root, w, b"second", b"third");
                mark(w, "committed").unwrap();
                let previous = root.join(PREVIOUS);
                if cut >= 1 {
                    retry_move(&w.join("old"), &w.join("save/files")).unwrap();
                }
                if cut >= 2 {
                    retry_move(&previous, &w.join("retired")).unwrap();
                }
                if cut >= 3 {
                    retry_move(&w.join("save"), &previous).unwrap();
                }
                assert!(clean(w).is_err());
                assert!(restore(root, w).is_err());
                finalize(root, w).unwrap();
                finalize(root, w).unwrap();
                clean(w).unwrap();
                checked_manifest(&previous, &receipt(&previous).unwrap()).unwrap();
                assert_eq!(
                    fs::read(previous.join("files").join(PROGRAM)).unwrap(),
                    b"second"
                );
                assert_eq!(fs::read(root.join(PROGRAM)).unwrap(), b"third");
            });
        }
    }
    #[test]
    fn torn_markers_and_one_bad_journal_recover_even_if_interrupted_again() {
        sandbox("torn", |root, w| {
            prepare_swap(root, w, b"trusted", b"trial");
            fs::write(w.join("plan"), []).unwrap();
            fs::write(w.join("committed"), []).unwrap();
            fs::write(w.join("restored.pending"), b"o").unwrap();
            assert!(!marked(w, "committed"));
            assert!(clean(w).is_err());
            restore(root, w).unwrap();
            fs::remove_file(w.join("restored")).unwrap();
            restore(root, w).unwrap();
            assert_eq!(fs::read(root.join(PROGRAM)).unwrap(), b"trusted");
            clean(w).unwrap();
        });
    }
    #[test]
    fn two_damaged_journals_fail_closed_without_pruning() {
        sandbox("journals", |root, w| {
            prepare_swap(root, w, b"original", b"new");
            for name in ["plan", "plan.backup"] {
                fs::write(w.join(name), b"invalid").unwrap();
            }
            assert!(restore(root, w).is_err());
            assert!(clean(w).is_err());
            assert_eq!(fs::read(w.join("old").join(PROGRAM)).unwrap(), b"original");
        });
    }
    #[test]
    fn snapshots_expire_only_after_deadline_and_without_an_active_transaction() {
        sandbox("expiry", |root, w| {
            prepare_swap(root, w, b"original", b"new");
            mark(w, "committed").unwrap();
            finalize(root, w).unwrap();
            let prev = root.join(PREVIOUS);
            let saved = receipt(&prev).unwrap();
            assert_eq!(saved.expires(7), saved.created + 7 * 86400);
            assert!(expire_at(root, 7, saved.expires(7)).is_err());
            clean(w).unwrap();
            assert!(expire_at(root, 7, saved.expires(7) - 1).is_err());
            expire_at(root, 7, saved.expires(7)).unwrap();
            assert!(!prev.exists() && !w.exists());
            assert_eq!(fs::read(root.join(PROGRAM)).unwrap(), b"new");
        });
    }
    #[test]
    fn altered_backup_cannot_be_replayed_or_automatically_deleted() {
        sandbox("tamper", |root, w| {
            prepare_swap(root, w, b"original", b"new");
            mark(w, "committed").unwrap();
            finalize(root, w).unwrap();
            clean(w).unwrap();
            let prev = root.join(PREVIOUS);
            let record = receipt(&prev).unwrap();
            let unrelated = prev.join("custom-data");
            fs::write(&unrelated, b"user").unwrap();
            assert!(expire_at(root, 1, record.expires(2)).is_err());
            assert_eq!(fs::read(&unrelated).unwrap(), b"user");
            fs::remove_file(&unrelated).unwrap();
            fs::write(prev.join("files").join(PROGRAM), b"modified").unwrap();
            assert!(checked_manifest(&prev, &record).is_err());
            assert!(expire_at(root, 1, record.expires(2)).is_err());
            fs::write(prev.join("manifest.json"), b"{}").unwrap();
            assert!(checked_manifest(&prev, &record).is_err());
            fs::write(prev.join("snapshot"), b"{}").unwrap();
            assert!(receipt(&prev).is_err());
            assert!(prev.is_dir());
        });
    }
    #[test]
    fn staging_lock_blocks_abandoned_work_cleanup() {
        sandbox("active", |_, w| {
            let guard = lock_file(&w.join("preparing")).unwrap();
            assert!(clean(w).is_err());
            drop(guard);
            clean(w).unwrap();
        });
    }
    #[test]
    fn partial_swap_restores_program_and_does_not_touch_data() {
        sandbox("partial", |root, w| {
            for p in ["Data", "GPU", "models", "extensions", "engine"] {
                fs::create_dir(root.join(p)).unwrap();
                fs::write(root.join(p).join("user-file"), b"keep").unwrap();
            }
            fs::write(root.join(PROGRAM), b"old exe").unwrap();
            fs::create_dir(w.join("next/engine")).unwrap();
            fs::write(w.join("next/engine/update.py"), b"new module").unwrap();
            fs::write(w.join("next/NOTICE"), b"new document").unwrap();
            // Simulate a staged executable disappearing after preflight.
            let list = [
                Entry {
                    name: "engine".into(),
                    existed: true,
                },
                Entry {
                    name: "NOTICE".into(),
                    existed: false,
                },
                Entry {
                    name: PROGRAM.into(),
                    existed: true,
                },
            ];
            assert!(swap(root, w, &list).is_err());
            assert!(root.join("engine/update.py").exists());
            assert!(clean(w).is_err());
            restore(root, w).unwrap();
            assert!(!root.join("NOTICE").exists());
            assert_eq!(fs::read(root.join(PROGRAM)).unwrap(), b"old exe");
            for p in ["Data", "GPU", "models", "extensions", "engine"] {
                assert_eq!(fs::read(root.join(p).join("user-file")).unwrap(), b"keep");
            }
            clean(w).unwrap();
        })
    }
    #[test]
    fn journal_rejects_user_paths_before_any_mutation() {
        sandbox("scope", |root, w| {
            fs::create_dir(w.join("old")).unwrap();
            fs::write(root.join("NOTICE"), b"keep").unwrap();
            let invalid =
                json!([{"name":"Data","existed":false},{"name":"NOTICE","existed":false}]);
            fs::write(
                w.join("plan"),
                worker::protect(&serde_json::to_vec(&invalid).unwrap(), true).unwrap(),
            )
            .unwrap();
            assert!(restore(root, w).is_err());
            assert_eq!(fs::read(root.join("NOTICE")).unwrap(), b"keep");
            assert!(!allowed("../test") && !allowed("models") && !allowed("GPU"));
            assert!(clean(w).is_err());
        })
    }
    #[test]
    fn interrupted_swap_recovers_existing_and_new_files() {
        sandbox("interruption", |root, w| {
            fs::write(root.join(PROGRAM), b"old").unwrap();
            fs::write(w.join("next").join(PROGRAM), b"new").unwrap();
            fs::write(w.join("next/LICENSE"), b"new").unwrap();
            let list = [
                Entry {
                    name: "LICENSE".into(),
                    existed: false,
                },
                Entry {
                    name: PROGRAM.into(),
                    existed: true,
                },
            ];
            swap(root, w, &list).unwrap();
            assert_eq!(fs::read(root.join(PROGRAM)).unwrap(), b"new");
            assert!(clean(w).is_err());
            restore(root, w).unwrap();
            assert_eq!(fs::read(root.join(PROGRAM)).unwrap(), b"old");
            assert!(!root.join("LICENSE").exists());
        })
    }
    #[test]
    fn custom_storage_conflicts_block_replacement() {
        sandbox("overlap", |root, _| {
            assert!(!overlap(
                root,
                &json!({"modelCache":root.join("models"),"recordDir":root.join("Data/Records")})
            ));
            assert!(overlap(
                root,
                &json!({"recordDir":root.join("docs/subtitles")})
            ));
            assert!(overlap(
                root,
                &json!({"_profiles":{"one":{"packDir":root.join("Engine/local")}}})
            ));
            assert!(!overlap(
                root,
                &json!({"modelDir":root.join("engine-models")})
            ));
        })
    }
    #[test]
    fn manifest_rejects_modified_and_unlisted_files() {
        sandbox("hash", |_, w| {
            let dir = w.join("next");
            let path = dir.join(PROGRAM);
            fs::write(&path, b"verified").unwrap();
            let expected = BTreeMap::from([(PROGRAM.to_string(), sha_file(&path).unwrap())]);
            inspect(&dir, &dir, &mut expected.clone()).unwrap();
            fs::write(&path, b"changed").unwrap();
            assert!(inspect(&dir, &dir, &mut expected.clone()).is_err());
            fs::write(&path, b"verified").unwrap();
            fs::write(dir.join("unknown.dll"), b"unknown").unwrap();
            assert!(inspect(&dir, &dir, &mut expected.clone()).is_err());
        })
    }
    #[test]
    fn write_healthy_is_atomic_and_idempotent() {
        sandbox("healthy", |_, w| {
            write_healthy(w, "42:v0.4.0").unwrap();
            assert_eq!(fs::read_to_string(w.join("healthy")).unwrap(), "42:v0.4.0");
            assert!(!w.join("healthy.pending").exists());
            write_healthy(w, "42:v0.4.0").unwrap();
            assert!(write_healthy(w, "99:v0.4.0").is_err());
        })
    }
    #[test]
    fn resolve_trial_does_not_block_on_cleanup_or_helper_lock() {
        sandbox("resolve-fast", |root, w| {
            prepare_swap(root, w, b"old", b"new");
            mark(w, "committed").unwrap();
            finalize(root, w).unwrap();
            // Simulate helper still exiting or AV scanning retired files.
            fs::create_dir(w.join("retired")).unwrap();
            fs::write(w.join("retired/payload.bin"), b"heavy").unwrap();
            let _held = lock(w).unwrap();
            let started = Instant::now();
            assert_eq!(
                resolve_trial(w, Duration::from_secs(2), Duration::from_secs(2)),
                ("installed", true)
            );
            assert!(started.elapsed() < Duration::from_secs(1));
            mark(w, "manual").unwrap();
            assert_eq!(
                resolve_trial(w, Duration::from_secs(2), Duration::from_secs(2)),
                ("reverted", true)
            );
        });
        sandbox("resolve-finalize", |root, w| {
            prepare_swap(root, w, b"old", b"new");
            mark(w, "committed").unwrap();
            assert_eq!(
                resolve_trial(w, Duration::from_secs(1), Duration::from_secs(2)),
                ("installed", true)
            );
            assert!(marked(w, "finished"));
            assert!(root.join(PREVIOUS).join("files").join(PROGRAM).is_file());
        });
        sandbox("resolve-timeout", |_, w| {
            assert_eq!(
                resolve_trial(w, Duration::from_millis(80), Duration::from_millis(80)),
                ("recoveryPending", false)
            );
        });
    }
}
