use crate::{data_dir, worker, App};
use serde_json::{json, Value};
use std::{
    path::{Path, PathBuf},
    sync::OnceLock,
};
use windows_sys::Win32::UI::WindowsAndMessaging::{KillTimer, SetTimer};

pub const TIMER: usize = 66;
pub const TASK: u64 = 1 << 63;

pub fn catalog() -> &'static Value {
    static SPEC: OnceLock<Value> = OnceLock::new();
    SPEC.get_or_init(|| serde_json::from_str(include_str!("../engine/models.json")).unwrap())
}

pub fn cache(cfg: &Value) -> PathBuf {
    cfg["modelCache"]
        .as_str()
        .filter(|path| !path.is_empty())
        .map(PathBuf::from)
        .unwrap_or_else(|| data_dir().join("models"))
}

pub(crate) fn folder(root: &Path, spec: &Value) -> PathBuf {
    root.join(format!(
        "models--{}",
        spec["repo"].as_str().unwrap().replace('/', "--")
    ))
    .join("snapshots")
    .join(spec["revision"].as_str().unwrap())
}

const SEARCH_LIMIT: usize = 8;

pub(crate) fn local_search_folder(path: &Path) -> bool {
    use std::path::{Component, Prefix};
    let Some(Component::Prefix(prefix)) = path.components().next() else { return false };
    let Prefix::Disk(drive) = prefix.kind() else { return false };
    if !path.is_absolute() || path.components().any(|p| matches!(p, Component::ParentDir)) {
        return false;
    }
    let root = [drive as u16, 58, 92, 0];
    // Only local removable, fixed and RAM drives. Reject junctions in parents too.
    let kind = unsafe { windows_sys::Win32::Storage::FileSystem::GetDriveTypeW(root.as_ptr()) };
    matches!(kind, 2 | 3 | 6) && path.ancestors().collect::<Vec<_>>().into_iter().rev().all(|p| regular(p, true))
}

unsafe fn pick_search_folders(owner: windows_sys::Win32::Foundation::HWND) -> windows::core::Result<Vec<String>> {
    use windows::Win32::{
        Foundation::HWND,
        System::Com::{CoCreateInstance, CoTaskMemFree, CLSCTX_INPROC_SERVER},
        UI::Shell::{FileOpenDialog, IFileOpenDialog, FOS_ALLOWMULTISELECT, FOS_FORCEFILESYSTEM,
                    FOS_NOCHANGEDIR, FOS_DONTADDTORECENT, FOS_PICKFOLDERS, FOS_PATHMUSTEXIST,
                    SIGDN_FILESYSPATH},
    };
    let dialog: IFileOpenDialog = match CoCreateInstance(&FileOpenDialog, None, CLSCTX_INPROC_SERVER) {
        Ok(dialog) => dialog,
        Err(_) => return Ok(crate::journal::choose(owner).into_iter().collect()),
    };
    dialog.SetOptions(dialog.GetOptions()? | FOS_PICKFOLDERS | FOS_ALLOWMULTISELECT
                      | FOS_FORCEFILESYSTEM | FOS_NOCHANGEDIR | FOS_DONTADDTORECENT | FOS_PATHMUSTEXIST)?;
    if let Err(err) = dialog.Show(Some(HWND(owner))) {
        if err.code() == windows::core::HRESULT::from_win32(1223) {
            return Ok(Vec::new());
        }
        return Err(err);
    }
    let items = dialog.GetResults()?;
    let mut folders = Vec::new();
    for index in 0..items.GetCount()?.min(SEARCH_LIMIT as u32 + 1) {
        let value = items.GetItemAt(index)?.GetDisplayName(SIGDN_FILESYSPATH)?;
        let path = value.to_string();
        CoTaskMemFree(Some(value.0.cast()));
        folders.push(path?);
    }
    Ok(folders)
}

fn merge_search_folders(dirs: &[Value], selected: &[String]) -> Result<Vec<Value>, &'static str> {
    // Search order decides which model is used. Only brand-new roots take
    // priority. Reselecting a folder must not promote it above other roots.
    let key = |name: &str| PathBuf::from(name.to_lowercase());
    let mut seen: std::collections::HashSet<_> = dirs.iter().filter_map(Value::as_str).map(key).collect();
    let mut added: Vec<_> = selected.iter()
        .filter(|name| seen.insert(key(name)))
        .map(|name| json!(name))
        .collect();
    if added.len() + dirs.len() > SEARCH_LIMIT {
        return Err("最多添加 8 个本地目录");
    }
    added.extend_from_slice(dirs);
    Ok(added)
}

fn regular(path: &Path, dir: bool) -> bool {
    use std::os::windows::fs::MetadataExt;
    path.symlink_metadata()
        .is_ok_and(|m| m.is_dir() == dir && m.file_attributes() & 0x400 == 0)
}

// Only paths from the compiled model manifest are eligible. Never traverse
// external snapshots, junctions or arbitrary names provided by the WebView.
fn owned(root: &Path, dir: &Path) -> bool {
    let mark = dir.join(".luma-managed");
    dir.starts_with(root)
        && dir
            .ancestors()
            .filter(|p| p.starts_with(root))
            .all(|p| regular(p, true))
        && regular(&mark, false)
        && mark.metadata().is_ok_and(|m| m.len() == 14)
        && std::fs::read(mark).is_ok_and(|v| v == b"LumaCaption-v1")
}

fn entries(dir: &Path, spec: &Value, partial: bool) -> Vec<PathBuf> {
    spec["files"]
        .as_object()
        .unwrap()
        .keys()
        .map(|k| {
            dir.join(if partial {
                format!("{k}.luma-part")
            } else {
                k.clone()
            })
        })
        .collect()
}

fn usage(dir: &Path, spec: &Value, partial: bool) -> u64 {
    entries(dir, spec, partial)
        .iter()
        .filter_map(|p| p.symlink_metadata().ok())
        .filter(|m| m.is_file())
        .map(|m| m.len())
        .sum()
}

fn clean(root: &Path, mode: &str, partial: bool) -> std::io::Result<()> {
    let spec = &catalog()[mode];
    if mode == "tiny" || spec.is_null() {
        return Err(std::io::ErrorKind::PermissionDenied.into());
    }
    let dir = folder(root, spec);
    if !owned(root, &dir) {
        return Err(std::io::ErrorKind::PermissionDenied.into());
    }
    let targets = entries(&dir, spec, partial);
    for p in &targets {
        if p.symlink_metadata().is_ok() && !regular(p, false) {
            return Err(std::io::ErrorKind::PermissionDenied.into());
        }
    }
    for p in targets {
        if !owned(root, &dir) {
            return Err(std::io::ErrorKind::PermissionDenied.into());
        }
        if regular(&p, false) {
            std::fs::remove_file(p)?
        }
    }
    Ok(())
}

pub(crate) fn translations() -> &'static Value {
    static SPEC: OnceLock<Value> = OnceLock::new();
    SPEC.get_or_init(|| serde_json::from_str(include_str!("../engine/translations.json")).unwrap())
}

pub(crate) fn translation_dir(root: &Path, app: &Path, spec: &Value) -> (PathBuf, bool) {
    let name = spec["folder"].as_str().unwrap();
    let old = app.join("models").join(name);
    if spec["archive"].is_array()
        && spec["files"]
            .as_object()
            .unwrap()
            .keys()
            .any(|n| old.join(n).exists())
    {
        return (old, true);
    }
    (root.join("translations").join(name), false)
}

fn translation_inventory(root: &Path, app: &Path) -> Value {
    let mut list = json!({});
    for (key, spec) in translations().as_object().unwrap() {
        let (dir, old) = translation_dir(root, app, spec);
        let base = if old { app } else { root };
        let safe = dir
            .ancestors()
            .take_while(|p| p.starts_with(base))
            .all(|p| regular(p, true));
        let mark = dir.join(".yifu-translation");
        let managed = safe
            && (old
                || (regular(&mark, false)
                    && mark.metadata().is_ok_and(|m| m.len() == 21)
                    && std::fs::read(&mark).is_ok_and(|v| v == b"YiFuIF-translation-v1")));
        let file_size = |path: &Path| {
            if safe && regular(path, false) && path.parent().is_some_and(|p| regular(p, true)) {
                path.metadata().map_or(0, |m| m.len())
            } else {
                0
            }
        };
        let mut installed = 0;
        let mut total = 0;
        let mut partial = 0;
        let mut ready = managed;
        for (name, record) in spec["files"].as_object().unwrap() {
            let size = record[0].as_u64().unwrap();
            total += size;
            let current = file_size(&dir.join(name));
            ready &= current == size;
            installed += current;
            if !old {
                for suffix in [".luma-part", ".installing"] {
                    partial += file_size(&dir.join(format!("{name}{suffix}")));
                }
            }
        }
        if !old && spec["archive"].is_array() {
            partial += file_size(&dir.join("weights.argosmodel"))
                + file_size(&dir.join("weights.argosmodel.luma-part"));
        }
        let download = spec["archive"]
            .get(0)
            .and_then(Value::as_u64)
            .unwrap_or(total);
        list[key] = json!({"ready":ready,"managed":managed,"legacy":old,"bytes":installed+partial,"partial":partial,
            "size":total,"download":download});
    }
    list
}

fn scan(cfg: &Value) -> Value {
    let root = cache(cfg);
    let mut items = json!({});
    let mut free = 0u64;
    if let Some(parent) = root.ancestors().find(|p| p.is_dir()) {
        unsafe {
            windows_sys::Win32::Storage::FileSystem::GetDiskFreeSpaceExW(
                crate::wide(&parent.to_string_lossy()).as_ptr(),
                &mut free,
                std::ptr::null_mut(),
                std::ptr::null_mut(),
            );
        }
    }
    for (id, spec) in catalog().as_object().unwrap() {
        let dir = if id == "tiny" {
            worker::paths().1.join("models/whisper-tiny")
        } else {
            folder(&root, spec)
        };
        let mut size = 0;
        let mut ready = true;
        for (name, record) in spec["files"].as_object().unwrap() {
            let bytes = record[0].as_u64().unwrap();
            size += bytes;
            ready &= dir
                .join(name)
                .metadata()
                .is_ok_and(|m| m.is_file() && m.len() == bytes);
        }
        let bytes = usage(&dir, spec, false);
        let partial = usage(&dir, spec, true);
        let managed = id != "tiny" && owned(&root, &dir);
        items[id] =
            json!({"size":size,"ready":ready,"bytes":bytes,"partial":partial,"managed":managed});
    }
    let pairs = translation_inventory(&root, &worker::paths().1);
    let tse = worker::paths().1.join("Extensions/TSE");
    items["trelis"]["targetSpeaker"] = json!(["enroll.onnx", "step.onnx", "voxceleb_resnet34_LM.onnx"]
        .iter().all(|name| tse.join(name).is_file()));
    let ext = worker::paths().1.join("Extensions/Trelis");
    items["trelis"]["runtime"] = json!(["separator.py", "audiovae.py", "torch/__init__.py",
        "safetensors/__init__.py", "transformers/__init__.py"].iter().all(|p| ext.join(p).is_file()));
    json!({"kind":"modelScan","items":items,"translations":pairs,"cache":root,"free":free,
        "searchDirs":cfg["searchDirs"],"reuseLocal":cfg["reuseLocal"]!=false})
}

const PROBE: u64 = u64::MAX - 1;
pub const PROBE_TIMER: usize = 67;
impl App {
    pub unsafe fn inspect(&mut self, quick: bool) {
        if self.models.probe.is_some() {
            return;
        }
        let (python, app) = worker::paths();
        if let Some(name) = worker::missing_bootstrap(&app, &python) {
            self.log("ERROR", &format!("缺少启动组件 · {name}"));
            self.post(json!({"kind":"hardware","error":true,"missingFile":name}));
            return;
        }
        if quick && !self.models.last_probe.is_null() {
            self.post(json!({"kind":"hardware","info":self.models.last_probe}));
            return;
        }
        let mut spec = json!({"_task":"inspect","quick":quick});
        for key in ["modelCache", "modelDir", "packDir", "searchDirs", "reuseLocal"] {
            if !self.cfg[key].is_null() {
                spec[key] = self.cfg[key].clone();
            }
        }
        match worker::launch(spec, PROBE, self.bus.clone()) {
            Ok(job) => {
                self.models.probe = Some(job);
                SetTimer(self.h, PROBE_TIMER, 25000, None);
            }
            Err(_) => self.probe_done(&Value::Null),
        }
    }
    pub unsafe fn probe_done(&mut self, info: &Value) {
        KillTimer(self.h, PROBE_TIMER);
        self.models.probe = None;
        if std::mem::take(&mut self.models.rescan) {
            self.inspect(true);
            return;
        }
        self.models.last_probe = info.clone();
        if !info.is_object() {
            self.log("WARN", "环境检测未完成，请检查运行库或重新解压完整程序");
        } else if let Some(reason) = info["gpu"]["reason"].as_str() {
            self.log("DEBUG", &format!("运行环境 · {reason}"));
        }
        self.post(json!({"kind":"hardware","info":info,"error":!info.is_object()}));
    }
    // Never trust a flag on the original request. Bind the answer to a single
    // pending action and recheck ownership, size, path and job state on reply.
    fn ask_removal(&mut self, action: Value, text: String) {
        self.removal_id += 1;
        self.post(json!({"kind":"confirmRemoval","id":self.removal_id,"text":text}));
        self.pending_removal = Some((action, text));
    }
    pub unsafe fn removal_answer(&mut self, msg: &Value) {
        if msg["id"].as_u64() != Some(self.removal_id) {
            return;
        }
        let Some((action, text)) = self.pending_removal.take() else { return };
        if msg["accept"] != true || self.migration.is_some() {
            if action["task"] == "removeTranslation" {
                self.post(json!({"kind":"modelStatus","task":"removeTranslation",
                    "busy":false,"cancelled":true,"text":"已取消"}));
            }
            return;
        }
        if action["task"] == "removeTranslation" {
            self.model_action(&action, Some(&text));
        } else {
            self.remove_model(&action, Some(&text));
        }
    }
    pub unsafe fn remove_model(&mut self, msg: &Value, approved: Option<&str>) {
        let mode = msg["mode"].as_str().unwrap_or("");
        let spec = &catalog()[mode];
        let partial = msg["partial"] == true;
        if spec.is_null() || mode == "tiny" {
            return;
        }
        if self.models.job.is_some()
            || (self.job.is_some()
                && self.active["asr"] == "local"
                && (self.active["mode"] == mode || self.active["mode"] == "folder"
                    || (mode == "nemotron3" && self.active["multiSpeaker"] == true)
                    || (mode == "trelis" && self.active["multiSpeaker"] == true
                        && self.active["separateOverlap"] == true)
                    || (mode == "nemotron35" && self.active["multiSpeaker"] == true
                        && self.active["maskedAsr"] == true)))
        {
            self.note("请先停止使用该模型的任务或等待模型操作结束", true);
            return;
        }
        let root = cache(&self.cfg);
        let dir = folder(&root, spec);
        let size = usage(&dir, spec, partial);
        if size == 0 || !owned(&root, &dir) {
            self.note("该模型不属于译浮if管理的缓存，未执行删除", true);
            return;
        }
        let mb = size as f64 / 1e6;
        let path = dir.display();
        let text = match self.cfg["uiLanguage"].as_str() {
            Some("en") => {
                let what = if partial {
                    "incomplete download"
                } else {
                    "speech model"
                };
                format!("Delete the {mode} {what} ({mb:.1} MB)?\n\n{path}\n\nThis cannot be undone. You can download it again.")
            }
            Some("ja") => {
                let what = if partial {
                    "未完了のダウンロード"
                } else {
                    "認識モデル"
                };
                format!("{mode} の{what}（約 {mb:.1} MB）を削除しますか？\n\n{path}\n\n元に戻せません。再ダウンロードは可能です。")
            }
            _ => {
                let what = if partial {
                    "未完成的下载"
                } else {
                    "识别模型文件"
                };
                format!("删除 {mode} 的{what}（约 {mb:.1} MB）？\n\n{path}\n\n此操作不可撤销。需要时可重新下载。")
            }
        };
        if approved != Some(&text) {
            self.ask_removal(json!({"mode":mode, "partial":partial}), text);
            return;
        }
        match clean(&root, mode, partial) {
            Ok(()) => self.note("已清理所选缓存文件", false),
            Err(_) => self.note("未能完整清理，请检查路径、权限或文件占用", true),
        }
        self.refresh_model_search();
    }
}

// Isolate model maintenance from the caption worker. No audio, source URL,
// session, prompt, inactive keys or profile data are needed for these jobs.
pub(super) fn config(c: &Value, task: &str) -> Option<Value> {
    let keys: &[&str] = match task {
        "formats" if c["source"] == "url" => &["source", "url", "useSession"],
        "asrInstall" if matches!(c["asr"].as_str(), Some("native" | "hf" | "simul")) => &[
            "asr",
            "whisperModel",
            "hfModel",
            "simulFaster",
            "modelCache",
            "from",
        ],
        "streamCheck" | "streamInfo" | "streamInstall" | "streamUpdate" | "streamRemove"
        | "streamReset" | "vulkanRemove" | "amdRemove" | "asrRemove" => &[],
        "gpuInstall" | "amdInstall" | "vulkanInstall" | "coreRepair"
        | "downloadModel" | "prepareTranslation" | "removeTranslation" => &["modelCache"],
        "prepare" | "benchmark" if c["asr"] == "local" => &[
            "mode",
            "modelDir",
            "modelCache",
            "threads",
            "from",
            "accelerator",
            "gpuInt8",
            "beam",
        ],
        "pack" if c["service"] == "pack" => &["packDir", "from", "to", "mode", "asr", "service"],
        "speech" if c["asr"] == "speech" => &["speechKey", "speechEndpoint"],
        "asr" if c["asr"] == "api" => &["asrKey"],
        "geminiAsr" if c["asr"] == "geminiAsr" => &["geminiAsrKey", "geminiAsrEndpoint"],
        "custom" if c["service"] == "custom" => &["customKey", "endpoint"],
        "ollama" if c["service"] == "ollama" => &["ollamaEndpoint"],
        "gpt" if c["service"] == "gpt" => &["gptKey"],
        "gemini" if c["service"] == "gemini" => &["geminiKey", "geminiEndpoint"],
        "summarize" => &["service", "uiLanguage", "timeout"],
        "revise" => &["service", "from", "to", "timeout", "instruction", "strictSpeech",
            "useTerms", "terms", "jaZhModel", "zhJaModel", "modelCache", "searchDirs",
            "reuseLocal", "packDir", "packFrom", "packTo", "temperature", "topP", "topK"],
        _ => return None,
    };
    let mut cfg = json!({"_task":task});
    for k in keys
        .iter()
        .copied()
        .chain(["proxyMode", "proxy"].into_iter().filter(|_| {
            !matches!(
                task,
                "benchmark" | "vulkanRemove" | "amdRemove" | "asrRemove" | "removeTranslation" | "streamInfo" | "streamRemove" | "streamReset"
            )
        }))
    {
        if !c[k].is_null() {
            cfg[k] = c[k].clone()
        }
    }
    if matches!(task, "gpuInstall" | "amdInstall" | "vulkanInstall" | "coreRepair"
        | "prepare" | "downloadModel" | "benchmark" | "prepareTranslation" | "asrInstall") {
        for key in ["searchDirs", "reuseLocal"] {
            if !c[key].is_null() {
                cfg[key] = c[key].clone();
            }
        }
    }
    // A model listed by hardware inspection must be discoverable by the
    // download task too. Only pass local, user-selected model directories.
    if c["reuseLocal"] != false && matches!(task, "prepare" | "downloadModel" | "prepareTranslation") {
        for key in ["modelDir", "packDir"] {
            if let Some(path) = c[key].as_str() {
                if matches!(Path::new(path).components().next(),
                    Some(std::path::Component::Prefix(p)) if matches!(p.kind(), std::path::Prefix::Disk(_)))
                    && Path::new(path).is_absolute()
                {
                    cfg[key] = c[key].clone();
                }
            }
        }
    }
    if task == "formats" {
        crate::session::attach(&mut cfg);
    }
    if task == "geminiAsr" {
        crate::settings::gemini_asr_config(c, &mut cfg);
    }
    if task == "asr"
        && c["inheritKey"] == true
        && c["asrKey"].as_str().unwrap_or("").is_empty()
        && c["gptKey"].is_string()
    {
        cfg["asrKey"] = c["gptKey"].clone();
    }
    if matches!(
        task,
        "speech"
            | "asr"
            | "geminiAsr"
            | "gpt"
            | "custom"
            | "ollama"
            | "gemini"
            | "summarize"
            | "revise"
            | "prepare"
            | "downloadModel"
            | "prepareTranslation"
    ) && c["insecureTls"] == true
    {
        cfg["insecureTls"] = json!(true);
    }
    if task == "revise" {
        let fields: &[&str] = match c["service"].as_str()? {
            "local" | "pack" | "ollama" => &["ollamaEndpoint", "ollamaModel"],
            "gemini" => &["geminiKey", "geminiEndpoint", "geminiModel"],
            "gpt" => &["gptKey", "gptModel"],
            "custom" => &["customKey", "endpoint", "customModel"],
            _ => return None,
        };
        for &key in fields {
            if let Some(value) = c.get(key) { cfg[key] = value.clone(); }
        }
        if let Some(guide) = crate::settings::guide(c, "translationSkill", "skill") {
            cfg["translationGuide"] = guide;
        }
    }
    if task == "summarize" {
        let non_empty = |k: &str| c[k].as_str().is_some_and(|s| !s.trim().is_empty());
        let preferred = c["service"].as_str().unwrap_or("local");
        let provider = match preferred {
            "ollama" => Some("ollama"),
            "gemini" if non_empty("geminiKey") => Some("gemini"),
            "gpt" if non_empty("gptKey") => Some("gpt"),
            "custom" if non_empty("endpoint") && non_empty("customModel") => Some("custom"),
            // Never select an inactive cloud key for an offline session.
            "local" | "off" | "pack" => Some("ollama"),
            _ => None,
        }?;
        for (key, kind, field) in [
            ("summaryChoice", "preset", "summaryGuide"),
            ("summarySkill", "skill", "summarySkillText"),
        ] {
            if let Some(text) = crate::settings::guide(c, key, kind) {
                cfg[field] = text;
            }
        }
        cfg["summaryProvider"] = json!(provider);
        cfg["summaryLocalOnly"] = json!(matches!(preferred, "local" | "off" | "pack"));
        let extra: &[&str] = match provider {
            "ollama" => &["ollamaEndpoint", "ollamaModel"],
            "gemini" => &["geminiKey", "geminiEndpoint", "geminiModel"],
            "gpt" => &["gptKey", "gptModel"],
            "custom" => &["customKey", "endpoint", "customModel"],
            _ => &[],
        };
        for k in extra {
            if !c[k].is_null() {
                cfg[*k] = c[*k].clone();
            }
        }
    }
    Some(cfg)
}

#[derive(Default)]
pub struct State {
    probe: Option<worker::Job>,
    rescan: bool,
    last_probe: Value,
    job: Option<worker::Job>,
    id: u64,
    latest: Value,
    milestones: Milestones,
}

// Forward every measurement to the UI, but keep disk writes bounded on fast links.
#[derive(Default)]
struct Milestones {
    last: Option<(u64, std::time::Instant)>,
}

impl Milestones {
    fn record(&mut self, bytes: u64, total: u64) -> bool {
        if total == 0 || bytes > total {
            return false;
        }
        let bucket = bytes.saturating_mul(10) / total;
        if let Some((prev, at)) = self.last {
            if bucket == prev && at.elapsed().as_secs() < 30 {
                return false;
            }
        }
        self.last = Some((bucket, std::time::Instant::now()));
        true
    }
}

fn speech_download(mode: &Value) -> Option<&str> {
    mode.as_str()
        .filter(|&id| id != "tiny" && catalog().get(id).is_some())
}

fn model_label(task: &str, input: &Value) -> Option<String> {
    match task {
        "downloadModel" | "prepare" => input["mode"]
            .as_str()
            .filter(|&id| id == "folder" || catalog().get(id).is_some())
            .map(str::to_owned),
        "prepareTranslation" => input["pair"]
            .as_str()
            .filter(|&id| translations().get(id).is_some())
            .map(str::to_owned),
        "asrInstall" => Some("ASR".to_owned()),
        _ => None,
    }
}

fn language_pair(dir: &Path) -> Option<(String, String)> {
    let file = dir.join("metadata.json");
    if file.metadata().ok()?.len() > 65536
        || !dir.join("sentencepiece.model").is_file()
        || !dir.join("model/model.bin").is_file()
    {
        return None;
    }
    let meta: Value = serde_json::from_slice(&std::fs::read(file).ok()?).ok()?;
    if meta["target_prefix"]
        .as_str()
        .is_some_and(|s| !s.is_empty())
    {
        return None;
    }
    let code = |k: &str| {
        meta[k]
            .as_str()
            .filter(|s| {
                matches!(
                    *s,
                    "en" | "zh"
                        | "ja"
                        | "ko"
                        | "fr"
                        | "de"
                        | "es"
                        | "ru"
                        | "it"
                        | "pt"
                        | "th"
                        | "vi"
                        | "id"
                )
            })
            .map(str::to_owned)
    };
    Some((code("from_code")?, code("to_code")?))
}

impl App {
    pub fn scan_models(&self) {
        self.post(scan(&self.cfg));
        if self.models.job.is_some() {
            self.post(self.models.latest.clone())
        }
    }

    pub unsafe fn model_event(&mut self, id: u64, msg: Value) {
        if id == PROBE {
            if matches!(msg["kind"].as_str(), Some("error" | "done")) {
                self.probe_done(&msg["hardware"])
            }
            return;
        }
        if id != self.models.id || self.models.job.is_none() {
            return;
        }
        if msg["kind"] == "diagnostic" {
            self.log("DEBUG", msg["text"].as_str().unwrap_or(""));
            return;
        }
        let busy = msg["kind"] == "progress";
        let cancelled = msg["kind"] == "cancelled";
        let error = msg["kind"] == "error";
        let mut status = self.models.latest.clone();
        status["busy"] = json!(busy);
        status["error"] = json!(error);
        status["text"] = msg["text"].clone();
        status["cancelled"] = json!(cancelled);
        let label = status["target"].as_str().map(str::to_owned);
        let text = msg["text"].as_str().unwrap_or("模型操作结束");
        let mut log_event = !busy || label.is_some();
        if busy {
            SetTimer(self.h, TIMER, 600_000, None);
            if let (Some(bytes), Some(total)) = (msg["received"].as_u64(), msg["total"].as_u64()) {
                if total > 0 && bytes <= total {
                    status["received"] = json!(bytes);
                    status["total"] = json!(total);
                    log_event = self.models.milestones.record(bytes, total);
                }
            } else if status["task"] == "asrInstall" && text.contains('%') {
                // Optional extensions may report per-file percentages without byte counts.
                log_event = text
                    .split('%')
                    .next()
                    .and_then(|s| s.split_whitespace().last())
                    .and_then(|v| v.parse::<u64>().ok())
                    .is_some_and(|pct| self.models.milestones.record(pct, 100));
            }
        } else {
            KillTimer(self.h, TIMER);
            self.models.job = None;
            if matches!(
                self.models.latest["task"].as_str(),
                Some("gpuInstall" | "amdInstall" | "vulkanInstall" | "vulkanRemove" | "amdRemove" | "asrRemove" | "coreRepair" | "asrInstall")
            ) {
                self.models.last_probe = Value::Null;
            }
            self.post(scan(&self.cfg));
        }
        if log_event {
            let entry = match label {
                Some(id) if text.contains(&id) => format!("[Model] {text}"),
                Some(id) => format!("[Model] {id} · {text}"),
                None => text.to_owned(),
            };
            self.log(if error { "ERROR" } else { "INFO" }, &entry);
        }
        if let Some(stats) = msg.get("benchmark") {
            status["benchmark"] = stats.clone();
            self.cfg["lastBenchmark"] = stats.clone();
            let mut recent = vec![stats.clone()];
            if let Some(prev) = self.cfg["benchmarks"].as_array() {
                recent.extend(
                    prev.iter()
                        .filter(|v| {
                            v["device"] != stats["device"]
                                || v["mode"] != stats["mode"]
                                || v["precision"] != stats["precision"]
                                || v["beam"] != stats["beam"]
                                || v["threads"] != stats["threads"]
                        })
                        .take(3)
                        .cloned(),
                );
            }
            self.cfg["benchmarks"] = json!(recent);
            status["benchmarks"] = self.cfg["benchmarks"].clone();
            self.save_later();
        }
        if let Some(info) = msg.get("streamTools") {
            status["streamTools"] = info.clone();
        }
        self.models.latest = status.clone();
        if let Some(items) = msg.get("formats") {
            status["formats"] = items.clone();
        }
        if let Some(items) = msg.get("models") {
            status["models"] = items.clone()
        }
        if let Some(text) = msg["revision"].as_str().filter(|s| s.chars().count() <= 8192) {
            status["revision"] = json!(text);
        }
        if let Some(summary) = msg.get("summary") {
            status["summary"] = summary.clone()
        }
        self.post(status)
    }

    pub unsafe fn cancel_model(&mut self, reason: &str) {
        let kind = if reason == "操作已取消" {
            "cancelled"
        } else {
            "error"
        };
        self.model_event(self.models.id, json!({"kind":kind,"text":reason}))
    }

    pub(super) fn model_task_active(&self) -> bool {
        self.models.job.is_some()
    }
    pub fn benchmarking(&self) -> bool {
        self.models.job.is_some()
            && matches!(
                self.models.latest["task"].as_str(),
                Some(
                    "benchmark"
                        | "gpuInstall"
                        | "amdInstall"
                        | "vulkanInstall"
                        | "vulkanRemove" | "amdRemove" | "asrRemove"
                        | "streamUpdate"
                        | "streamInstall"
                        | "streamRemove"
                        | "streamReset"
                        | "coreRepair"
                        | "asrInstall"
                        | "downloadModel"
                        | "prepareTranslation"
                        | "removeTranslation"
                )
            )
    }
    fn translation_question(&self, key: &str) -> Option<String> {
        let root = cache(&self.cfg);
        let app = worker::paths().1;
        let inventory = translation_inventory(&root, &app);
        let item = &inventory[key];
        if item["managed"] != true || item["bytes"] == 0 {
            return None;
        }
        let dir = translation_dir(&root, &app, &translations()[key]).0;
        let mb = item["bytes"].as_u64().unwrap_or_default() as f64 / 1e6;
        let path = dir.display();
        let pair = match key {
            "m2m" => "M2M100 418M (JA ↔ ZH)".to_owned(),
            "nllb" => "NLLB 600M (JA ↔ ZH)".to_owned(),
            _ => key.replace('-', " → ").to_uppercase(),
        };
        let question=match self.cfg["uiLanguage"].as_str(){
            Some("en")=>format!("Delete the {pair} translation model and partial downloads ({mb:.1} MB)?\n\n{path}\n\nYour glossaries and subtitles will be kept."),
            Some("ja")=>format!("{pair} の翻訳モデルと未完了ファイル（{mb:.1} MB）を削除しますか？\n\n{path}\n\n用語集と字幕は残ります。"),
            _=>format!("删除 {pair} 翻译模型和下载分片（{mb:.1} MB）？\n\n{path}\n\n词典与字幕记录会保留。")
        };
        Some(question)
    }
    pub unsafe fn model_action(&mut self, msg: &Value, approved: Option<&str>) {
        let task = msg["task"].as_str().unwrap_or_default();
        if matches!(
            task,
            "benchmark"
                | "gpuInstall"
                | "amdInstall"
                | "vulkanInstall"
                | "vulkanRemove" | "amdRemove" | "asrRemove"
                | "streamUpdate"
                | "streamInstall"
                | "streamRemove"
                | "streamReset"
                | "coreRepair"
                | "asrInstall"
                | "downloadModel"
                | "prepareTranslation"
                | "removeTranslation"
        ) && self.job.is_some()
        {
            self.post(
                json!({"kind":"modelStatus","busy":false,"error":true,"text":"请先停止翻译再安装或测速"}),
            );
            return;
        }
        if self.models.job.is_some() {
            self.post(self.models.latest.clone());
            return;
        }
        let Some(mut input) = config(&self.cfg, task) else {
            if task == "revise" {
                self.post(json!({"kind":"modelStatus","task":task,"busy":false,"error":true,
                    "token":msg["token"],"text":"请先选择翻译服务"}));
            }
            if task == "summarize" {
                self.post(json!({
                    "kind": "modelStatus",
                    "task": "summarize",
                    "busy": false,
                    "error": true,
                    "token": msg["token"],
                    "text": "请先在「翻译服务」中配置 Ollama 本地大模型或在线大模型密钥，再生成 AI 摘要"
                }));
            }
            return;
        };
        if task == "revise" {
            let source = msg["sourceText"].as_str().unwrap_or("").trim();
            let draft = msg["draftText"].as_str().unwrap_or("").trim();
            let polish = msg["polish"] == true;
            if source.is_empty() || (polish && draft.is_empty())
                || source.chars().count() > 8192 || draft.chars().count() > 8192
            {
                self.post(json!({"kind":"modelStatus","task":task,"busy":false,"error":true,
                    "token":msg["token"],"text":"请检查原文和译文"}));
                return;
            }
            input["sourceText"] = json!(source);
            if polish { input["draftText"] = json!(draft); }
        }
        if task == "summarize" {
            let selected = msg["name"].as_str().unwrap_or("");
            let transcript = if selected.is_empty() {
                self.book.recent_transcript()
            } else {
                crate::journal::read(&self.cfg, selected).unwrap_or_default()
            };
            if transcript.trim().is_empty() {
                self.post(json!({
                    "kind": "modelStatus",
                    "task": "summarize",
                    "busy": false,
                    "error": true,
                    "token": msg["token"],
                    "text": "当前没有可用于总结的字幕记录"
                }));
                return;
            }
            let style = msg["style"].as_str().unwrap_or("meeting");
            if matches!(style, "stream" | "anime" | "vtuber" | "game") {
                input["summaryStyle"] = json!(style);
                input["transcript"] = json!(crate::journal::stream_excerpt(&transcript, !selected.is_empty()));
                if let Some(topic) = msg["topic"].as_str() {
                    input["summaryTopic"] = json!(topic.chars().take(100).collect::<String>());
                }
                // Only with explicit opt-in. The worker selects literal matches
                // locally, and never forwards the whole book or other directions.
                if msg["includeTerms"] == true && self.cfg["useTerms"] != false {
                    input["terms"] = self.cfg["terms"].clone();
                }
            } else {
                input["transcript"] = json!(transcript.chars().take(36000).collect::<String>());
                if style == "study" {
                    input["summaryStyle"] = json!(style);
                }
            }
        }
        // Only native dialogs can supply an offline import path. Do not accept
        // arbitrary path strings or URLs from UI messages or profiles.
        if task == "gpuInstall" {
            if let Some(kind @ ("folder" | "zip" | "local")) = msg["candidate"].as_str() {
                input["localOnly"] = json!(true);
                if kind != "local" {
                    let path = if kind == "folder" {
                        crate::journal::choose(self.h)
                    } else {
                        worker::pick_filtered(self.h, &crate::wide("NVIDIA cuBLAS ZIP\0*.zip\0\0"))
                    };
                    let Some(path) = path else {
                        self.post(json!({"kind":"modelStatus","task":task,"busy":false,
                            "cancelled":true,"text":"已取消","token":msg["token"]}));
                        return;
                    };
                    input["cudaSource"] = json!(path);
                }
            }
        }
        if task == "downloadModel" {
            let Some(id) = speech_download(&msg["mode"]) else {
                self.post(json!({"kind":"modelStatus","busy":false,"error":true,
                    "text":"不支持此识别模型，请重新选择","task":task}));
                return;
            };
            input["mode"] = json!(id);
        }
        if input["insecureTls"] == true {
            use windows_sys::Win32::UI::WindowsAndMessaging::{
                MessageBoxW, IDYES, MB_DEFBUTTON2, MB_ICONWARNING, MB_YESNO,
            };
            if MessageBoxW(
                self.h,
                crate::wide("已关闭当前模型连接的 TLS 证书校验，密钥或内容可能泄露。是否继续？")
                    .as_ptr(),
                crate::wide("译浮if").as_ptr(),
                MB_YESNO | MB_ICONWARNING | MB_DEFBUTTON2,
            ) != IDYES
            {
                self.post(json!({"kind":"modelStatus","busy":false,"text":"已取消","task":task}));
                return;
            }
        }
        if matches!(task, "prepareTranslation" | "removeTranslation") {
            let key = msg["pair"].as_str().unwrap_or("");
            if translations().get(key).is_none() {
                self.post(json!({"kind":"modelStatus","busy":false,"error":true,"text":"未知翻译模型","task":task}));
                return;
            }
            if task == "removeTranslation" {
                let Some(question) = self.translation_question(key) else {
                    self.post(json!({"kind":"modelStatus","busy":false,"error":true,"text":"该模型不属于译浮if管理的缓存，未执行删除","task":task}));
                    return;
                };
                if approved != Some(&question) {
                    self.ask_removal(json!({"task":task,"pair":key,"token":msg["token"]}), question);
                    return;
                }
            }
            input["pair"] = json!(key);
        }
        if task == "prepare" && matches!(msg["candidate"].as_str(), Some("base" | "small")) {
            input["mode"] = msg["candidate"].clone();
            input["accelerator"] = json!("auto");
        }
        self.models.id = (self.models.id + 1) | TASK;
        self.models.latest = json!({"kind":"modelStatus","busy":true,"task":task,"text":"正在准备…","token":msg["token"]});
        self.models.milestones = Milestones::default();
        if let Some(id) = model_label(task, &input) {
            self.models.latest["target"] = json!(id);
            self.log("INFO", &format!("[Model] {id} · 开始检查与准备模型"));
        }
        match worker::launch(input, self.models.id, self.bus.clone()) {
            Ok(job) => {
                self.models.job = Some(job);
                SetTimer(
                    self.h,
                    TIMER,
                    if matches!(
                        task,
                        "prepare"
                            | "benchmark"
                            | "gpuInstall"
                            | "amdInstall"
                            | "vulkanInstall"
                            | "vulkanRemove" | "amdRemove" | "asrRemove"
                            | "streamUpdate"
                            | "streamInstall"
                            | "streamRemove"
                            | "streamReset"
                            | "coreRepair"
                            | "asrInstall"
                            | "downloadModel"
                            | "prepareTranslation"
                            | "removeTranslation"
                    ) {
                        if matches!(task, "asrInstall" | "amdInstall" | "vulkanInstall") {
                            3_600_000
                        } else {
                            600_000
                        }
                    } else if matches!(task,"summarize"|"revise") {
                        190_000
                    } else {
                        45_000
                    },
                    None,
                );
            }
            Err(_) => {
                self.models.latest["busy"] = json!(false);
                self.models.latest["error"] = json!(true);
                let reason = "模型管理进程无法启动，请检查运行库";
                self.models.latest["text"] = json!(reason);
                if let Some(id) = self.models.latest["target"].as_str() {
                    self.log("ERROR", &format!("[Model] {id} · {reason}"));
                } else {
                    self.log("ERROR", reason);
                }
            }
        }
        self.post(self.models.latest.clone())
    }

    /// Search roots are chosen in a native dialog. Forgetting one never touches disk.
    pub unsafe fn search_locations(&mut self, target: &str, msg: &Value) {
        if self.models.job.is_some() || self.models.probe.is_some() || self.job.is_some() || self.migration.is_some() {
            self.note("请等待本次检测完成", true);
            return;
        }
        let mut dirs = self.cfg["searchDirs"].as_array().cloned().unwrap_or_default();
        if target == "searchDirs" {
            let Ok(paths) = pick_search_folders(self.h) else {
                self.note("请选择普通本地文件夹", true);
                return;
            };
            if paths.is_empty() { return; }
            if paths.len() > SEARCH_LIMIT {
                self.note("最多添加 8 个本地目录", true);
                return;
            }
            if paths.iter().any(|p| !local_search_folder(Path::new(p))) {
                self.note("请选择普通本地文件夹", true);
                return;
            }
            let next = match merge_search_folders(&dirs, &paths) {
                Ok(next) => next,
                Err(msg) => { self.note(msg, true); return; }
            };
            if next == dirs {
                if self.cfg["reuseLocal"] != false {
                    self.note("所选目录已在列表中", false);
                    return;
                }
                self.note("目录已存在，已重新启用本地查找", false);
            } else if next.len() < dirs.len() + paths.len() {
                self.note("已添加新目录，跳过重复项", false);
            }
            dirs = next;
            self.cfg["reuseLocal"] = json!(true);
        } else if target == "forgetSearch" {
            let Some(index) = msg["index"].as_u64().filter(|i| *i < dirs.len() as u64) else { return };
            if dirs[index as usize] != msg["path"] { self.scan_models(); return; }
            dirs.remove(index as usize);
        }
        self.cfg["searchDirs"] = Value::Array(dirs);
        self.save_later();
        self.refresh_model_search();
    }

    pub fn refresh_model_search(&mut self) {
        self.models.last_probe = Value::Null;
        self.post(json!({"kind":"searchRefresh"}));
        self.scan_models();
        if self.models.probe.is_some() {
            // Discard a result for the previous directory before it reaches the UI.
            self.models.rescan = true;
        } else {
            unsafe { self.inspect(true) };
        }
    }

    pub unsafe fn model_dir(&mut self, target: &str, path: String) {
        if !matches!(target, "packDir" | "modelDir") {
            return;
        }
        if target == "packDir" {
            let Some((from, to)) = language_pair(Path::new(&path)) else {
                self.note("请选择支持的单语对 Argos 目录，包含 metadata.json、sentencepiece.model 和 model 文件夹",true);
                return;
            };
            self.cfg["packFrom"] = json!(from);
            self.cfg["packTo"] = json!(to);
        }
        self.cfg[target] = json!(path);
        self.save_later();
        self.post(json!({"kind":"modelDir","target":target,"path":path,"from":self.cfg["packFrom"],"to":self.cfg["packTo"]}));
        self.refresh_model_search();
    }
}

// Presets reference the current provider credentials, never copy a secret.
// Directory selections remain under native control.
const FIELDS: &[&str] = &[
    "minAudio",
    "maxAudio",
    "targetAudio",
    "silence",
    "prefix",
    "vad",
    "dynamicSilence",
    "dynamicVad",
    "deviceInterval",
    "manifestInterval",
    "streamReconnect",
    "streamFormat",
    "reasoning",
    "verbosity",
    "serviceTier",
    "whisperModel",
    "hfModel",
    "simulFaster",
    "ollamaEndpoint",
    "ollamaModel",
    "dualChannel",
    "dualReverse",
    "multiSpeaker",
    "asyncSpeakers",
    "maskedAsr",
    "separateOverlap",
    "voiceReference",
    "trackQuality",
    "targetSpeaker",
    "multiStage",
    "secondDiarization",
    "jaZhModel",
    "zhJaModel",
    "textCpu",
    "powerMode",
    "asr",
    "accelerator",
    "gpuInt8",
    "mode",
    "service",
    "from",
    "to",
    "pace",
    "threads",
    "beam",
    "keywords",
    "asrContext",
    "filterEmoji",
    "filterSymbols",
    "filterChain",
    "filterRepetition",
    "languageFilter",
    "instruction",
    "translationSkill",
    "strictSpeech",
    "fileRealtime",
    "historySize",
    "asrTimeout",
    "asrParallel",
    "translationParallel",
    "timeout",
    "temperature",
    "topP",
    "topK",
    "retry",
    "retryLimit",
    "jsonResult",
];

fn snapshot(c: &Value) -> Value {
    let mut result = json!({});
    for &k in FIELDS {
        if !c[k].is_null() {
            result[k] = c[k].clone()
        }
    }
    let extra = match c["asr"].as_str() {
        Some("api") => &["asrModel", "inheritKey"][..],
        Some("geminiAsr") => &["geminiAsrModel", "geminiAsrEndpoint", "inheritGeminiKey"],
        Some("speech") => &["speechEndpoint", "speechModel"],
        Some("local") if c["mode"] == "folder" => &["modelDir"],
        _ => &[],
    };
    let translation = match c["service"].as_str() {
        Some("pack") => &["packDir", "packFrom", "packTo"][..],
        Some("custom") => &["endpoint", "customModel"],
        Some("ollama") => &["ollamaEndpoint", "ollamaModel"],
        Some("gpt") => &["gptModel"],
        Some("gemini") => &["geminiModel", "geminiEndpoint"],
        _ => &[],
    };
    for &k in extra.iter().chain(translation) {
        if !c[k].is_null() {
            result[k] = c[k].clone();
        }
    }
    result
}

const ASR_PRESET_FIELDS: &[&str] = &[
    "asrParallel", "asrTimeout", "threads", "beam", "keywords",
    "asrContext", "languageFilter", "filterSymbols", "filterEmoji",
    "filterRepetition", "filterChain",
];

// A manually saved recognition preset also appears in the joint scheme
// picker. Existing language-only parameter sets stay independent.
const SCENE_FIELDS: &[&str] = &[
    "source", "systemDevice", "micDevice", "tabAudio", "captureAppName",
    "useTerms", "terms", "readingMode", "musicMarker", "useCorrections",
];

fn scene_snapshot(c: &Value) -> Value {
    let mut data = snapshot(c);
    for &k in SCENE_FIELDS {
        if let Some(value) = c.get(k) { data[k] = value.clone(); }
    }
    data
}

fn profile_config(cfg: &Value, name: &str) -> Option<Value> {
    let profile = cfg["_profiles"].get(name)?;
    let mut values = if profile["_scene"] == true { scene_snapshot(profile) } else { snapshot(profile) };
    // Older schemes predate Skills and the two new listening options.
    // Never carry a different scheme's instructions into them.
    for (key, default) in [
        ("translationSkill", json!("")),
        ("strictSpeech", json!(true)),
        ("fileRealtime", json!(true)),
        ("asyncSpeakers", json!(false)),
    ] {
        if values[key].is_null() && !cfg[key].is_null() {
            values[key] = default;
        }
    }
    if let Some(id) = values["translationSkill"].as_str().filter(|id| !id.is_empty()) {
        if crate::settings::builtin_skill(id).is_none() && !cfg["promptLibrary"].as_array().is_some_and(|rows|
            rows.iter().any(|row| row["id"] == id && row["kind"] == "skill")) {
            values["translationSkill"] = json!("");
        }
    }
    if profile["_asrPreset"] == true {
        if let Some(item) = cfg["asrPresets"].as_array().and_then(|items| {
            items.iter().find(|item| item["name"] == name)
        }) {
            for &k in ASR_PRESET_FIELDS {
                if let Some(v) = item.get(k) {
                    values[k] = v.clone();
                }
            }
        }
    }
    Some(values)
}

fn ordered_profiles(cfg: &Value) -> Vec<String> {
    let mut names: Vec<_> = cfg["_profiles"].as_object().into_iter()
        .flat_map(|o| o.keys().cloned()).collect();
    names.sort_by_key(|name| cfg["_profiles"][name]["_order"].as_u64().unwrap_or(u64::MAX));
    names
}

// Only the selected model identifiers belong in the manager. Keep endpoints,
// prompts, credentials and parent directories out of the list response.
fn profile_models(profile: &Value) -> Value {
    let mut models = json!({});
    let mut keys = vec!["asr", "service"];
    match profile["asr"].as_str() {
        Some("local") => {
            keys.extend(["mode", "multiSpeaker", "maskedAsr"]);
            if profile["mode"] == "folder" {
                keys.push("modelDir");
            }
        }
        Some("native" | "simul") => keys.push("whisperModel"),
        Some("api") => keys.push("asrModel"),
        Some("speech") => keys.push("speechModel"),
        Some("geminiAsr") => keys.push("geminiAsrModel"),
        Some("hf") => keys.push("hfModel"),
        _ => (),
    }
    match profile["service"].as_str() {
        Some("local") => keys.extend(["from", "to", "jaZhModel", "zhJaModel"]),
        Some("pack") => keys.push("packDir"),
        Some("custom") => keys.push("customModel"),
        Some("ollama") => keys.push("ollamaModel"),
        Some("gpt") => keys.push("gptModel"),
        Some("gemini") => keys.push("geminiModel"),
        _ => (),
    }
    for key in keys {
        match &profile[key] {
            Value::String(path) if matches!(key, "modelDir" | "packDir") => {
                if let Some(base) = path.rsplit(['/', '\\']).find(|p| !p.is_empty()) {
                    models[key] = json!(base);
                }
            }
            value @ (Value::String(_) | Value::Bool(_)) => models[key] = value.clone(),
            _ => (),
        }
    }
    models
}

fn profile_list(cfg: &Value, preferred: Option<&str>) -> Value {
    let names = ordered_profiles(cfg);
    let linked: Vec<_> = names.iter()
        .filter(|name| cfg["_profiles"][*name]["_asrPreset"] == true).collect();
    let scenes: Vec<_> = names.iter().filter(|name| cfg["_profiles"][*name]["_scene"] == true).collect();
    let current = snapshot(cfg);
    let scene = scene_snapshot(cfg);
    let matched = preferred.into_iter().chain(names.iter().map(String::as_str))
        .find(|name| {
            let is_scene = cfg["_profiles"][*name]["_scene"] == true;
            (is_scene == (cfg["sceneBook"] == true) || preferred == Some(*name))
                && profile_config(cfg, name).as_ref() == Some(if is_scene { &scene } else { &current })
        });
    let selected = preferred.or(matched).unwrap_or_default();
    let fields = if cfg["_profiles"][selected]["_scene"] == true { &scene } else { &current };
    let models: serde_json::Map<String, Value> = names.iter()
        .map(|name| (name.clone(), profile_models(&cfg["_profiles"][name])))
        .collect();
    json!({"kind":"profileNames","names":names,"models":models,"linked":linked,"matched":matched,
        "scenes":scenes,"fields":fields.as_object().unwrap().keys().collect::<Vec<_>>()})
}

fn valid_profile_name(name: &str, linked: bool) -> bool {
    !name.is_empty() && name.chars().count() <= if linked { 48 } else { 24 }
        && !name.chars().any(char::is_control)
}

// Keep the order in the private profile records, outside the engine config.
// Renaming or reordering must never capture uncommitted model changes.
fn edit_profile(cfg: &mut Value, msg: &Value) -> Result<Value, &'static str> {
    let name = msg["name"].as_str().unwrap_or("").trim();
    let action = msg["action"].as_str().unwrap_or("");
    let linked = cfg["_profiles"][name]["_asrPreset"] == true;
    let parameter_save = action == "saveAsr";
    if !valid_profile_name(name, parameter_save || linked) {
        return Err("请检查方案名称");
    }
    let mut names = ordered_profiles(cfg);
    let index = names.iter().position(|n| n == name);
    let mut selected = name;
    match action {
        "save" | "saveAsr" | "update" => {
            if action == "update" {
                if index.is_none() { return Err("找不到该方案"); }
            } else if index.is_some() && !(parameter_save && linked) {
                return Err("方案已存在，请换一个名字");
            }
            if parameter_save && !cfg["asrPresets"].as_array().is_some_and(|list| {
                list.iter().any(|item| item["name"] == name)
            }) {
                return Err("找不到该方案");
            }
            if index.is_none() {
                let count = names.iter().filter(|n| {
                    (cfg["_profiles"][*n]["_asrPreset"] == true) == parameter_save
                }).count();
                if count >= if parameter_save { 24 } else { 12 } {
                    return Err(if parameter_save { "最多保存 24 套识别方案" } else { "最多保存 12 套方案" });
                }
                names.push(name.to_owned());
            }
            let scene = (action == "save" && msg["scene"] == true)
                || (action == "update" && cfg["_profiles"][name]["_scene"] == true);
            let mut data = if scene {
                if cfg["terms"].as_str().is_some_and(|t| t.len() > 512 * 1024) {
                    return Err("场景词典超过 512 KiB，可改存普通方案");
                }
                let mut data = scene_snapshot(cfg);
                data["_scene"] = json!(true);
                data
            } else { snapshot(cfg) };
            if parameter_save || linked {
                data["_asrPreset"] = json!(true);
                if action == "update" {
                    if let Some(item) = cfg["asrPresets"].as_array_mut().and_then(|list| {
                        list.iter_mut().find(|p| p["name"] == name)
                    }) {
                        for &key in ASR_PRESET_FIELDS {
                            if let Some(value) = data.get(key) { item[key] = value.clone(); }
                        }
                    }
                }
            }
            cfg["_profiles"][name] = data;
        }
        "rename" => {
            let pos = index.ok_or("找不到该方案")?;
            let new = msg["newName"].as_str().unwrap_or("").trim();
            if !valid_profile_name(new, linked) { return Err("请检查方案名称"); }
            if cfg["_profiles"].get(new).is_some() || cfg["asrPresets"].as_array()
                .is_some_and(|list| list.iter().any(|item| item["name"] == new)) {
                return Err("方案已存在，请换一个名字");
            }
            let profiles = cfg["_profiles"].as_object_mut().ok_or("找不到该方案")?;
            let old = profiles.remove(name).ok_or("找不到该方案")?;
            profiles.insert(new.to_owned(), old);
            names[pos] = new.to_owned();
            selected = new;
        }
        "move" => {
            let pos = index.ok_or("找不到该方案")?;
            let target = msg["index"].as_u64().filter(|&i| i < names.len() as u64)
                .ok_or("请检查方案顺序")? as usize;
            let item = names.remove(pos);
            names.insert(target, item);
        }
        "delete" => {
            names.remove(index.ok_or("找不到该方案")?);
            cfg["_profiles"].as_object_mut().ok_or("找不到该方案")?.remove(name);
            selected = "";
        }
        _ => return Err("找不到该方案"),
    }
    if linked && matches!(action, "rename" | "delete") {
        if let Some(list) = cfg["asrPresets"].as_array_mut() {
            if action == "delete" {
                list.retain(|p| p["name"] != name);
            } else if let Some(item) = list.iter_mut().find(|p| p["name"] == name) {
                item["name"] = json!(selected);
            }
        }
        if cfg["activeAsrPreset"] == name { cfg["activeAsrPreset"] = json!(selected); }
    }
    for (position, key) in names.iter().enumerate() {
        cfg["_profiles"][key]["_order"] = json!(position);
    }
    let mut result = profile_list(cfg, Some(selected));
    result["change"] = json!({"action":action,"previous":name,"name":selected,"linked":linked});
    Ok(result)
}

impl App {
    pub fn profile_names(&self) {
        self.post(profile_list(&self.cfg, None));
    }
    pub unsafe fn profile(&mut self, msg: &Value) {
        if msg["action"] == "load" {
            let name = msg["name"].as_str().unwrap_or("").trim();
            if let Some(config) = profile_config(&self.cfg, name) {
                let linked = self.cfg["_profiles"][name]["_asrPreset"] == true;
                for field in ["modelDir", "packDir", "packFrom", "packTo"] {
                    if let Some(v) = config.get(field) {
                        self.cfg[field] = v.clone()
                    }
                }
                self.post(json!({"kind":"profileLoaded","scene":self.cfg["_profiles"][name]["_scene"]==true,"config":config,"name":name,"linked":linked}));
            }
            return;
        }
        match edit_profile(&mut self.cfg, msg) {
            Ok(result) => {
                self.save_later();
                self.post(result);
                match msg["action"].as_str() {
                    Some("move") => (),
                    Some("rename") => self.note("方案已重命名", false),
                    Some("delete") => self.note("方案已移除", false),
                    _ => self.note("已保存识别与翻译方案", false),
                }
            }
            Err(reason) => self.note(reason, true),
        }
    }
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn scheme_manager_updates_only_the_target_and_persists_the_order() {
        let mut cfg = json!({"asr":"local","mode":"tiny","service":"local","from":"ja","to":"zh",
            "asrPresets":[{"name":"直播","lang":"ja","beam":1}],"activeAsrPreset":"直播","beam":1});
        edit_profile(&mut cfg, &json!({"action":"saveAsr","name":"直播"})).unwrap();
        cfg["service"] = json!("gpt");
        cfg["gptKey"] = json!("private");
        cfg["gptModel"] = json!("test");
        cfg["mode"] = json!("small");
        edit_profile(&mut cfg, &json!({"action":"save","name":"A"})).unwrap();
        assert_eq!(ordered_profiles(&cfg), ["直播","A"]);
        let old = cfg.clone();
        for bad in [json!({"action":"rename","name":"直播","newName":" A "}),
                    json!({"action":"update","name":"unknown"}),
                    json!({"action":"move","name":"A","index":2})] {
            assert!(edit_profile(&mut cfg,&bad).is_err());
            assert_eq!(cfg,old);
        }
        edit_profile(&mut cfg, &json!({"action":"rename","name":"直播","newName":"直播专用"})).unwrap();
        assert_eq!(cfg["asrPresets"][0]["name"],"直播专用");
        assert_eq!(cfg["activeAsrPreset"],"直播专用");
        assert_eq!(profile_config(&cfg,"直播专用").unwrap()["mode"],"tiny");
        edit_profile(&mut cfg, &json!({"action":"move","name":"A","index":0})).unwrap();
        cfg["beam"] = json!(4);
        cfg["mode"] = json!("base");
        edit_profile(&mut cfg, &json!({"action":"update","name":"直播专用"})).unwrap();
        let restored: Value = serde_json::from_str(&cfg.to_string()).unwrap();
        assert_eq!(ordered_profiles(&restored), ["A","直播专用"]);
        let saved = profile_config(&restored,"直播专用").unwrap();
        assert_eq!(saved["gptModel"],"test");
        assert_eq!(saved["beam"],4);
        assert_eq!(saved["mode"],"base");
        assert!(!restored["_profiles"].to_string().contains("private"));
        assert_eq!(profile_config(&restored,"A"),profile_config(&old,"A"));
        edit_profile(&mut cfg,&json!({"action":"delete","name":"直播专用"})).unwrap();
        assert_eq!(ordered_profiles(&cfg),["A"]);
        assert_eq!(cfg["asrPresets"],json!([]));
        assert_eq!(cfg["activeAsrPreset"],"");
    }
    #[test]
    fn cleanup_is_scoped_to_owned_manifest_files() {
        let scratch = crate::data_dir().join(format!(
            "cleanup-{}-{}",
            std::process::id(),
            std::time::SystemTime::now()
                .duration_since(std::time::UNIX_EPOCH)
                .unwrap()
                .as_nanos()
        ));
        let dir = folder(&scratch, &catalog()["base"]);
        std::fs::create_dir_all(&dir).unwrap();
        let file = dir.join("model.bin");
        let part = dir.join("model.bin.luma-part");
        let other = dir.join("user-notes.txt");
        for p in [&file, &part, &other] {
            std::fs::write(p, b"test").unwrap()
        }
        assert!(clean(&scratch, "base", false).is_err());
        assert!(file.exists());
        std::fs::write(dir.join(".luma-managed"), b"LumaCaption-v1").unwrap();
        for rejected in ["tiny", "folder", "../", ""] {
            assert!(clean(&scratch, rejected, false).is_err())
        }
        clean(&scratch, "base", true).unwrap();
        assert!(!part.exists() && file.exists() && other.exists());
        clean(&scratch, "base", false).unwrap();
        assert!(!file.exists() && other.exists());
        std::fs::remove_file(other).unwrap();
        std::fs::remove_file(dir.join(".luma-managed")).unwrap();
        for d in dir.ancestors().take(4) {
            std::fs::remove_dir(d).unwrap()
        }
    }
    #[test]
    fn installer_cannot_select_urls_or_receive_secrets() {
        let c = json!({"file":"private","url":"private","service":"custom","terms":"private","endpoint":"private","gpuDir":"private","ytSession":"private","asrKey":"private","customKey":"private","proxyMode":"direct"});
        assert_eq!(
            config(&c, "gpuInstall").unwrap(),
            json!({"_task":"gpuInstall","proxyMode":"direct"})
        );
        for task in ["streamInstall", "streamCheck", "streamUpdate"] {
            assert_eq!(
                config(&c, task).unwrap(),
                json!({"_task":task,"proxyMode":"direct"})
            );
        }
        for task in ["streamInfo", "streamRemove", "streamReset", "amdRemove", "asrRemove", "vulkanRemove"] {
            assert_eq!(config(&c, task).unwrap(), json!({"_task":task}));
        }
        assert!(config(&c, "arbitrary").is_none());
    }
    #[test]
    fn library_download_is_catalog_only_and_independent_of_active_provider() {
        let c = json!({"asr":"api","mode":"tiny","asrKey":"private","url":"private",
            "from":"en","terms":"test","modelDir":"private","proxyMode":"system","modelCache":"models"});
        assert_eq!(
            config(&c, "downloadModel").unwrap(),
            json!({"_task":"downloadModel","proxyMode":"system","modelCache":"models"})
        );
        for mode in ["tiny", "folder", "", "../small", "https://example.invalid"] {
            assert!(speech_download(&json!(mode)).is_none());
        }
        for id in catalog()
            .as_object()
            .unwrap()
            .keys()
            .filter(|k| k.as_str() != "tiny")
        {
            assert_eq!(speech_download(&json!(id)), Some(id.as_str()));
        }
    }

    #[test]
    fn download_log_milestones_are_bounded() {
        let mut log = Milestones::default();
        assert!(!log.record(1, 0));
        assert!(!log.record(2, 1));
        assert_eq!((0..=20000).filter(|n| log.record(*n, 20000)).count(), 11);
        assert!(!log.record(20000, 20000));
    }

    #[test]
    fn reuse_selected_directories_only_for_local_model_lookup() {
        let mut cfg = json!({"modelDir":"E:/old/models","packDir":"E:/models/translations",
            "searchDirs":["D:/speech"],"reuseLocal":true,"asr":"local","customKey":"secret"});
        for task in ["downloadModel", "prepareTranslation", "prepare"] {
            let request = config(&cfg, task).unwrap();
            assert_eq!(request["modelDir"], cfg["modelDir"]);
            assert_eq!(request["packDir"], cfg["packDir"]);
            assert!(request["customKey"].is_null());
        }
        assert!(config(&cfg, "removeTranslation").unwrap()["modelDir"].is_null());
        cfg["reuseLocal"] = json!(false);
        assert!(config(&cfg, "downloadModel").unwrap()["packDir"].is_null());
    }

    #[test]
    fn translation_task_limits() {
        let cfg = json!({"modelCache":"E:/models","proxy":"http://localhost:8080","proxyMode":"manual","from":"ja","to":"zh","packDir":"external","customKey":"private","terms":"sensitive","pair":"untrusted"});
        let dl = config(&cfg, "prepareTranslation").unwrap();
        assert_eq!(
            dl,
            json!({"modelCache":"E:/models","proxy":"http://localhost:8080","proxyMode":"manual","_task":"prepareTranslation"})
        );
        assert_eq!(
            config(&cfg, "removeTranslation").unwrap(),
            json!({"modelCache":"E:/models","_task":"removeTranslation"})
        );
        assert_eq!(translations().as_object().unwrap().len(), 7);
        assert_eq!(
            snapshot(&json!({"jaZhModel":"nllb","zhJaModel":"opus"}))["jaZhModel"],
            "nllb"
        );
        assert!(translations().get("../ja-zh").is_none());
    }

    #[test]
    fn benchmark_is_private() {
        let conf = json!({"asr":"local","mode":"tiny","accelerator":"auto","terms":"private","proxy":"private","file":"private","gptKey":"private","asrKey":"private","ytSession":"private"});
        let cfg = config(&conf, "benchmark").unwrap();
        assert!(!cfg.to_string().contains("private"));
        assert_eq!(cfg["accelerator"], "auto");
    }
    #[test]
    fn manager_lists_saved_models_without_private_settings() {
        let mut cfg = json!({"_profiles":{
            "local":{"asr":"local","mode":"folder","modelDir":"D:\\private\\whisper-v3\\",
                "service":"pack","packDir":"private/models/en-zh/","instruction":"private"},
            "cloud":{"asr":"speech","speechModel":"Whisper","speechEndpoint":"private",
                "service":"gpt","gptModel":"chat","gptKey":"private","ollamaModel":"private"},
            "legacy":{"asr":"local","mode":"tiny"}
        }});
        let before = cfg.clone();
        let menu = profile_list(&cfg, None);
        assert_eq!(cfg, before);
        assert_eq!(menu["models"]["local"]["modelDir"], "whisper-v3");
        assert_eq!(menu["models"]["local"]["packDir"], "en-zh");
        assert_eq!(menu["models"]["cloud"]["speechModel"], "Whisper");
        assert_eq!(menu["models"]["cloud"]["gptModel"], "chat");
        assert!(menu["models"]["legacy"].get("service").is_none());
        assert!(!menu.to_string().contains("private"));
        cfg["asr"] = json!("native");
        cfg["whisperModel"] = json!("small");
        cfg["service"] = json!("off");
        let updated = edit_profile(&mut cfg, &json!({"action":"update","name":"cloud"})).unwrap();
        assert_eq!(updated["models"]["cloud"]["service"], "off");
        assert_eq!(updated["models"]["cloud"]["whisperModel"], "small");
        let renamed = edit_profile(&mut cfg, &json!({"action":"rename","name":"cloud","newName":"other"})).unwrap();
        assert_eq!(renamed["models"]["other"], updated["models"]["cloud"]);
        assert!(renamed["models"].get("cloud").is_none());
    }
    #[test]
    fn paired_schemes_restore_models_together_and_keep_credentials_private() {
        let mut cfg = json!({
            "asr":"native", "whisperModel":"small", "service":"ollama",
            "ollamaModel":"dialogue", "ollamaEndpoint":"http://localhost:11434/v1",
            "from":"ja", "to":"zh", "previewZoom":125, "beam":2, "keywords":"game",
            "asrPresets":[{"name":"直播专用","beam":4,"keywords":"updated"}],
            "gptKey":"private", "geminiKey":"private", "customKey":"private"
        });
        let mut live = snapshot(&cfg);
        live["_asrPreset"] = json!(true);
        cfg["_profiles"]["直播专用"] = live;
        cfg["asr"] = json!("api");
        cfg["asrModel"] = json!("voice");
        cfg["service"] = json!("gemini");
        cfg["geminiEndpoint"] = json!("https://example.test/v1");
        cfg["geminiModel"] = json!("meeting");
        cfg["_profiles"]["会议"] = snapshot(&cfg);
        let saved = profile_config(&cfg, "直播专用").unwrap();
        assert_eq!(saved["asr"], "native");
        assert_eq!(saved["whisperModel"], "small");
        assert_eq!(saved["service"], "ollama");
        assert_eq!(saved["ollamaModel"], "dialogue");
        assert_eq!(saved["beam"], 4);
        assert_eq!(saved["keywords"], "updated");
        let other = profile_config(&cfg, "会议").unwrap();
        assert_eq!(other["asrModel"], "voice");
        assert_eq!(other["geminiModel"], "meeting");
        assert_eq!(other["geminiEndpoint"], "https://example.test/v1");
        assert!(other.get("previewZoom").is_none());
        assert!(!cfg["_profiles"].to_string().contains("private"));
        let menu = profile_list(&cfg,None);
        assert_eq!(menu["matched"], "会议");
        assert_eq!(menu["linked"], json!(["直播专用"]));
        assert_eq!(menu["models"]["直播专用"]["ollamaModel"], "dialogue");
        assert_eq!(menu["models"]["会议"]["asrModel"], "voice");
        assert!(!menu["models"].to_string().contains("http"));
        cfg["service"] = json!("local");
        cfg["jaZhModel"] = json!("m2m");
        assert_eq!(snapshot(&cfg)["jaZhModel"], "m2m");
        assert_eq!(profile_list(&cfg,None)["matched"], Value::Null);
    }
    #[test]
    fn isolate_tasks_and_snapshots() {
        let c = json!({"asr":"api","service":"custom","asrKey":"sensitive","customKey":"wanted","url":"private","speechKey":"sensitive","_profiles":{"a":{}}});
        let t = config(&c, "custom").unwrap();
        assert_eq!(t["customKey"], "wanted");
        assert!(!t.to_string().contains("sensitive"));
        assert!(config(&c, "speech").is_none());
        assert_eq!(snapshot(&c), json!({"asr":"api","service":"custom"}));
        assert!(crate::settings::public(&c).get("_profiles").is_none());
    }
}
