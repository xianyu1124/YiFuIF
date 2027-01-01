use crate::{data_dir, Bus};
use serde_json::{json, Value};
use std::{
    io::{self, BufRead, BufReader, Write},
    mem::size_of,
    os::windows::{io::AsRawHandle, process::CommandExt},
    path::PathBuf,
    process::{Command, Stdio},
    ptr::{null, null_mut},
    thread,
};
use windows_sys::Win32::{
    Foundation::*,
    System::{JobObjects::*, Threading::CREATE_NO_WINDOW},
};

pub struct Job(HANDLE, Option<std::sync::mpsc::SyncSender<Value>>);
impl Drop for Job {
    fn drop(&mut self) {
        unsafe {
            CloseHandle(self.0);
        }
    }
}
impl Job {
    pub fn review(&self, changes: Value) -> bool {
        self.1.as_ref().is_some_and(|tx| tx.try_send(changes).is_ok())
    }
    unsafe fn create() -> io::Result<Self> {
        let handle = CreateJobObjectW(null(), null());
        if handle.is_null() {
            return Err(io::Error::last_os_error());
        }
        let job = Job(handle, None);
        let mut info = JOBOBJECT_EXTENDED_LIMIT_INFORMATION::default();
        info.BasicLimitInformation.LimitFlags = JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE;
        if SetInformationJobObject(
            handle,
            JobObjectExtendedLimitInformation,
            (&info as *const JOBOBJECT_EXTENDED_LIMIT_INFORMATION).cast(),
            size_of::<JOBOBJECT_EXTENDED_LIMIT_INFORMATION>() as _,
        ) == 0
        {
            return Err(io::Error::last_os_error());
        }
        Ok(job)
    }
}

pub fn paths() -> (PathBuf, PathBuf) {
    let exe = std::env::current_exe().unwrap();
    let dir = exe.parent().unwrap();
    let py = dir.join("runtime/python.exe");
    #[cfg(test)]
    {
        let package = PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("dist/YiFuIF");
        if package.join("runtime/python.exe").is_file() {
            return (package.join("runtime/python.exe"), package);
        }
    }
    if !py.is_file() {
        if let Some(dev) = dir
            .ancestors()
            .take(3)
            .find(|path| path.ends_with("target"))
            .and_then(|t| t.parent())
        {
            if dev.join("Cargo.toml").is_file() {
                return (dev.join(".runtime/Scripts/python.exe"), dev.to_owned());
            }
        }
    }
    (py, dir.to_owned())
}

pub fn start(c: &Value, id: u64, bus: Bus, review: Value) -> io::Result<Job> {
    let mut config = worker_config(c);
    config["_review"] = review;
    crate::session::attach(&mut config);
    launch(config, id, bus)
}

// Report missing bootstrap files even when Python cannot start to run its own checks.
pub fn missing_bootstrap(app: &std::path::Path, python: &std::path::Path) -> Option<&'static str> {
    let present = |p: &std::path::Path| p.metadata().is_ok_and(|m| m.is_file() && m.len() > 0);
    if !present(python) {
        return Some("runtime/python.exe");
    }
    if python.starts_with(app.join("runtime")) {
        for name in [
            "runtime/python312.dll",
            "runtime/Lib/encodings/__init__.py",
            "runtime/vcruntime140.dll",
            #[cfg(target_pointer_width = "64")]
            "runtime/vcruntime140_1.dll",
        ] {
            if !present(&app.join(name)) {
                return Some(name);
            }
        }
    }
    [
        "engine/run.py",
        "engine/advanced.py",
        "engine/live_summary.py",
        "engine/stream_tools.py",
        "engine/stream_translator_gpt/stream_source.py",
        "engine/proxy_bridge.py",
        "engine/hardware.py",
        "engine/gpu_runtime.py",
        "engine/amd_runtime.py",
        "engine/amd_install.py",
        "engine/vulkan_runtime.py",
        "engine/vulkan_whisper.py",
        "engine/vulkan_model.py",
        "engine/models.json",
        "engine/model_store.py",
        "engine/translations.json",
        "engine/translation_store.py",
        "engine/glossary.py",
        "engine/stream_translator_gpt/audio_slicer.py",
        "engine/stream_translator_gpt/audio_getter.py",
        "engine/stream_translator_gpt/common.py",
    ]
    .into_iter()
    .find(|name| !present(&app.join(name)))
}

pub fn launch(config: Value, id: u64, bus: Bus) -> io::Result<Job> {
    let (py, dir) = paths();
    let home = data_dir();
    std::fs::create_dir_all(home.join("Temp"))?;
    std::fs::create_dir_all(home.join("Cache"))?;
    std::fs::create_dir_all(home.join("Cache/cuda"))?;
    let mut job = unsafe { Job::create()? };
    let interactive = config["_review"].is_object();
    let mut child = Command::new(py)
        .current_dir(&dir)
        .args(["-E", "-s", "-B", "-u", "-X", "utf8", "engine/run.py"])
        .args(interactive.then_some("--review-pipe"))
        .env("LUMA_HOME", &home)
        .env("YIFUIF_VERSION", env!("CARGO_PKG_VERSION"))
        .env("CUDA_CACHE_PATH", home.join("Cache/cuda"))
        .env("CUDA_MODULE_LOADING", "LAZY")
        .env("YIFU_HOST_HUB", std::env::var_os("HF_HOME").unwrap_or_default())
        .env("YIFU_HOST_CACHE", std::env::var_os("XDG_CACHE_HOME").unwrap_or_default())
        .env("HF_HOME", home.join("Cache/huggingface"))
        .env("XDG_CACHE_HOME", home.join("Cache"))
        .env("TEMP", home.join("Temp"))
        .env("TMP", home.join("Temp"))
        .env("TMPDIR", home.join("Temp"))
        .env_remove("IMAGEIO_FFMPEG_EXE")
        .env_remove("HIP_PATH")
        .env("YIFU_HOST_CUDA", std::env::var_os("CUDA_PATH").unwrap_or_default())
        .env("YIFU_HOST_CUDA_HOME", std::env::var_os("CUDA_HOME").unwrap_or_default())
        .env_remove("CUDA_PATH")
        .env_remove("CUDA_HOME")
        .env("YTDLP_NO_PLUGINS", "1")
        .env_remove("LUMA_TEST")
        .env("HF_HUB_DISABLE_IMPLICIT_TOKEN", "1")
        .env("HF_HUB_DISABLE_TELEMETRY", "1")
        .env("OMP_NUM_THREADS", "1")
        .env("OPENBLAS_NUM_THREADS", "1")
        .env("OMP_WAIT_POLICY", "PASSIVE")
        .env("KMP_BLOCKTIME", "0")
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(Stdio::null())
        .creation_flags(CREATE_NO_WINDOW)
        .spawn()?;
    if unsafe { AssignProcessToJobObject(job.0, child.as_raw_handle()) } == 0 {
        let e = io::Error::last_os_error();
        let _ = child.kill();
        let _ = child.wait();
        return Err(e);
    }
    let mut pipe = child.stdin.take().unwrap();
    let out = child.stdout.take().unwrap();
    let (tx, changes) = std::sync::mpsc::sync_channel::<Value>(4);
    if interactive {
        job.1 = Some(tx);
    }
    // Write in a separate thread so a busy decoder cannot block the desktop or stdout.
    thread::spawn(move || {
        if writeln!(pipe, "{config}").is_err() || !interactive { return; }
        drop(config);
        for change in changes {
            if writeln!(pipe, "{change}").is_err() { break; }
        }
    });
    thread::spawn(move || {
        let mut done = false;
        for line in BufReader::new(out).lines().map_while(Result::ok) {
            if let Ok(msg) = serde_json::from_str::<Value>(&line) {
                if msg["kind"] == "done" || msg["kind"] == "error" {
                    done = true
                }
                if !bus.send(id, msg) {
                    break;
                }
            }
        }
        let status = child.wait().ok().and_then(|s| s.code());
        if !done {
            bus.send(id,json!({"kind":"error","text":format!("引擎意外退出（{}），请检查运行库是否完整",status.unwrap_or(-1))}));
        }
    });
    Ok(job)
}

fn worker_config(c: &Value) -> Value {
    let mut config = c.clone();
    if c["service"] != "off" {
        if let Some(text) = crate::settings::guide(c, "translationSkill", "skill") {
            config["translationGuide"] = text;
        }
    }
    if let Some(map) = config.as_object_mut() {
        for k in [
            "_books",
            "promptLibrary",
            "summaryChoice",
            "summarySkill",
            "summaryBaseSkill",
            "translationSkill",
            "_motionDefault",
            "_skillDefaults",
            "_fontFiles",
            "uiLanguage",
            "uiTheme",
            "recordDir",
            "backupDir",
            "_profiles",
            "lastBenchmark",
            "benchmarks",
            "ytSession",
            "ytExpiry",
            "position",
            "endpointPresets",
            "onboarded",
            "obsEnabled",
            "obsPort",
            "obsBg",
        ] {
            map.remove(k);
        }
    }
    if c["source"] == "system" && c["tabAudio"] != true && c["captureAppPid"].as_u64().unwrap_or(0) > 0 {
        if let Ok(exe) = std::env::current_exe() {
            config["appExe"] = json!(exe.to_string_lossy());
        }
    } else if let Some(map) = config.as_object_mut() {
        map.remove("captureAppPid");
        if c["sceneBook"] != true || c["source"] != "system" || c["tabAudio"] == true {
            map.remove("captureAppName");
        }
    }
    if c["source"] != "system" || c["tabAudio"] == true {
        config["dualChannel"] = json!(false);
    } else if c["dualChannel"] == true && c["dualReverse"] != false {
        if let (Some(from), Some(to)) = (c["from"].as_str(), c["to"].as_str()) {
            // Pass only the opposite language pair, never the whole book archive.
            let reverse = format!("{to}-{from}");
            if let Some(book) = c["_books"].get(&reverse) {
                config["reverseBook"] = book.clone();
            }
            if c["service"] != "off" && from != "auto" && from != to {
                if let Some(guide) = c["translationSkill"]
                    .as_str()
                    .and_then(|id| crate::settings::builtin_guide(id, Some(&reverse)))
                {
                    config["reverseGuide"] = guide;
                }
            }
        }
    }
    for (enable, fields) in [
        ("sendCq", &["cqUrl", "cqToken"][..]),
        ("sendDiscord", &["discordHook"][..]),
        ("sendTelegram", &["telegramToken", "chatId"][..]),
    ] {
        if c[enable] != true {
            for key in fields {
                config.as_object_mut().unwrap().remove(*key);
            }
        }
    }
    if c["asr"] == "api" && c["inheritKey"] == true && c["asrKey"].as_str().unwrap_or("").is_empty()
    {
        config["asrKey"] = c["gptKey"].clone();
    }
    if !matches!(c["service"].as_str(), Some("gpt" | "custom" | "ollama")) {
        for key in ["extraBody", "cacheKey"] {
            config.as_object_mut().unwrap().remove(key);
        }
    }
    if c["service"] != "ollama" {
        config["ollamaEndpoint"] = Value::Null;
        config["ollamaModel"] = Value::Null;
    }
    if c["asr"] == "geminiAsr" {
        crate::settings::gemini_asr_config(c, &mut config);
    } else {
        config["geminiAsrKey"] = Value::Null;
        config["geminiAsrEndpoint"] = Value::Null;
    }
    // Keep the previous AudD choice only for existing, configured installations.
    let provider = c["songProvider"].as_str().unwrap_or_else(|| {
        if c["songLookup"] == true && c["auddKey"].as_str().is_some_and(|k| !k.is_empty()) {
            "audd"
        } else {
            "player"
        }
    });
    config["songProvider"] = json!(provider);
    // File and URL input clear the system capture's dual-channel preference above.
    let lookup = config["songLookup"] == true
        && matches!(config["source"].as_str(), Some("system" | "file" | "url"))
        && config["dualChannel"] != true;
    if lookup && provider == "player" && c["source"] == "system" {
        if let Ok(exe) = std::env::current_exe() {
            config["appExe"] = json!(exe);
        }
    }
    if !lookup || provider != "audd" {
        config.as_object_mut().unwrap().remove("auddKey");
    }
    // Never forward an inactive service's key.
    for (service, field) in [
        ("gpt", "gptKey"),
        ("gemini", "geminiKey"),
        ("custom", "customKey"),
    ] {
        if config["service"] != service {
            config[field] = Value::Null
        }
    }
    if config["asr"] != "api" {
        config["asrKey"] = Value::Null
    }
    if config["asr"] != "speech" {
        config["speechKey"] = Value::Null;
        config["speechEndpoint"] = Value::Null;
    }
    if c["source"] != "url" {
        config["url"] = Value::Null
    }
    if c["source"] != "file" {
        config["file"] = Value::Null
    }
    if c["service"] == "off" || c["useTerms"] == false {
        config["terms"] = json!("");
    }
    if c["service"] != "custom" {
        config["endpoint"] = Value::Null
    }
    config
}

pub unsafe fn pick(owner: HWND) -> Option<String> {
    pick_kind(owner, false)
}
pub unsafe fn pick_kind(owner: HWND, cookie: bool) -> Option<String> {
    let filter = if cookie {
        crate::wide("YouTube Cookies（Netscape 文本）\0*.txt;*.cookies\0\0")
    } else {
        crate::wide("视频与音频\0*.mp4;*.mkv;*.avi;*.mov;*.webm;*.flv;*.mp3;*.wav;*.flac;*.aac;*.m4a;*.ogg;*.wma;*.opus;*.ts\0全部文件\0*.*\0")
    };
    pick_filtered(owner, &filter)
}
pub unsafe fn pick_filtered(owner: HWND, filter: &[u16]) -> Option<String> {
    use windows_sys::Win32::UI::Controls::Dialogs::*;
    let mut path = vec![0u16; 32768];
    let mut ofn = OPENFILENAMEW {
        hwndOwner: owner,
        lStructSize: size_of::<OPENFILENAMEW>() as _,
        lpstrFilter: filter.as_ptr(),
        lpstrFile: path.as_mut_ptr(),
        nMaxFile: path.len() as _,
        Flags: OFN_EXPLORER | OFN_FILEMUSTEXIST | OFN_NOCHANGEDIR | OFN_PATHMUSTEXIST,
        ..Default::default()
    };
    if GetOpenFileNameW(&mut ofn) == 0 {
        return None;
    }
    Some(String::from_utf16_lossy(
        &path[..path.iter().position(|c| *c == 0)?],
    ))
}

// Bind the entire configuration (including API keys and links) to this Windows account.
pub fn protect(data: &[u8], encrypt: bool) -> io::Result<Vec<u8>> {
    use windows_sys::Win32::Security::Cryptography::*;
    unsafe {
        let input = CRYPT_INTEGER_BLOB {
            cbData: data.len() as _,
            pbData: data.as_ptr() as _,
        };
        let mut out = CRYPT_INTEGER_BLOB::default();
        let ok = if encrypt {
            CryptProtectData(
                &input,
                null(),
                null(),
                null(),
                null(),
                CRYPTPROTECT_UI_FORBIDDEN,
                &mut out,
            )
        } else {
            CryptUnprotectData(
                &input,
                null_mut(),
                null(),
                null(),
                null(),
                CRYPTPROTECT_UI_FORBIDDEN,
                &mut out,
            )
        };
        if ok == 0 {
            return Err(io::Error::last_os_error());
        }
        let bytes = std::slice::from_raw_parts(out.pbData, out.cbData as usize).to_vec();
        LocalFree(out.pbData.cast());
        Ok(bytes)
    }
}

pub fn save(c: &Value) -> io::Result<()> {
    let dir = data_dir();
    std::fs::create_dir_all(&dir)?;
    let mut persistent = c.clone();
    if let Some(map) = persistent.as_object_mut() {
        for k in ["insecureTls", "debugMode"] {
            map.remove(k);
        }
    }
    crate::installer::atomic_new(
        &dir.join("settings.dat"),
        &protect(&serde_json::to_vec(&persistent)?, true)?,
    )
}

pub fn load() -> Value {
    let current = data_dir().join("settings.dat");
    if !cfg!(test) && !current.exists() {
        if let Some(old) = std::env::var_os("LOCALAPPDATA") {
            let prev = PathBuf::from(old).join("LumaCaption/settings.dat");
            if prev.is_file() {
                let _ = std::fs::copy(prev, &current);
            }
        }
    }
    std::fs::read(current)
        .ok()
        .and_then(|bytes| protect(&bytes, false).ok())
        .and_then(|bytes| serde_json::from_slice::<Value>(&bytes).ok())
        .filter(|v| v.is_object())
        .unwrap_or(json!({}))
}

#[cfg(test)]
mod tests {
    #[test]
    fn omit_unrelated_data() {
        let cfg = serde_json::json!({"service":"local","source":"system","file":"not-sent","url":"not-sent","endpoint":"not-sent","asrKey":"not-sent","geminiKey":"not-sent","gptKey":"not-sent","customKey":"not-sent"});
        assert!(!super::worker_config(&cfg).to_string().contains("not-sent"));
    }
    #[test]
    fn isolate_and_restore_glossaries() {
        let c = serde_json::json!({"service":"local","from":"ja","to":"en","useTerms":true,"terms":"東京=Tokyo","_books":{"en-ja":{"terms":"other=別"}},"uiLanguage":"ja"});
        let bytes = super::protect(&serde_json::to_vec(&c).unwrap(), true).unwrap();
        let restored: serde_json::Value =
            serde_json::from_slice(&super::protect(&bytes, false).unwrap()).unwrap();
        assert_eq!(restored, c);
        let worker = super::worker_config(&restored);
        assert_eq!(worker["terms"], "東京=Tokyo");
        assert!(!worker.to_string().contains("other=別"));
        assert!(worker.get("uiLanguage").is_none());
    }
    #[test]
    fn large_books_survive_encryption_and_remain_direction_specific() {
        let text = (0..10000)
            .map(|i| format!("用語{i}=翻译{i}🐈\n"))
            .collect::<String>();
        let settings = serde_json::json!({"from":"ja","to":"zh","service":"local",
            "useTerms":true,"terms":text,"_books":{"zh-ja":{"terms":"翻译=翻訳"}}});
        let sealed = super::protect(&serde_json::to_vec(&settings).unwrap(), true).unwrap();
        let restored: serde_json::Value =
            serde_json::from_slice(&super::protect(&sealed, false).unwrap()).unwrap();
        let worker = super::worker_config(&restored);
        assert_eq!(worker["terms"], text);
        assert!(worker.get("_books").is_none());
        assert_eq!(restored["_books"]["zh-ja"]["terms"], "翻译=翻訳");
    }
    #[test]
    fn chat_and_asr_credential_isolation() {
        let mut c = serde_json::json!({"asr":"api","inheritKey":true,"gptKey":"one,two","service":"off","chatId":"unused","discordHook":"unused","telegramToken":"unused","cqToken":"unused","extraBody":"unused"});
        let first = super::worker_config(&c);
        assert!(!first.to_string().contains("unused"));
        assert_eq!(first["asrKey"], "one,two");
        c["asr"] = serde_json::json!("speech");
        let second = super::worker_config(&c);
        assert!(!second.to_string().contains("one,two"));
    }
    #[test]
    fn windows_secrets_roundtrip() {
        let plain = b"example-token-123456";
        let encrypted = super::protect(plain, true).unwrap();
        assert!(!encrypted.windows(plain.len()).any(|w| w == plain));
        assert_eq!(super::protect(&encrypted, false).unwrap(), plain);
    }
}
