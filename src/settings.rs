use serde_json::{json, Value};
// Keep the WebView's ordinary IPC envelope small. A large glossary is sent
// once in ordered chunks and reused by subsequent controls in this panel.
const MAX_TERMS_BYTES: usize = 8 * 1024 * 1024;

#[derive(Default)]
pub struct TermBuffer {
    revision: Option<u64>,
    text: String,
}

impl TermBuffer {
    pub fn decode(&mut self, body: &str) -> Option<Value> {
        if body.len() > 256 * 1024 {
            return None;
        }
        let mut msg: Value = serde_json::from_str(body).ok()?;
        if msg["kind"] == "termChunk" {
            let part = msg["text"].as_str()?;
            let revision = msg["revision"].as_u64()?;
            let offset = msg["offset"].as_u64()?;
            if offset == 0 {
                self.text.clear();
                self.revision = Some(revision);
            }
            if self.revision != Some(revision)
                || offset != self.text.len() as u64
                || self.text.len() + part.len() > MAX_TERMS_BYTES
            {
                self.revision = None;
                self.text.clear();
                return None;
            }
            self.text.push_str(part);
            return None;
        }
        let terms = &msg["config"]["terms"];
        if terms.is_object() {
            if terms["revision"].as_u64()? != self.revision?
                || terms["bytes"].as_u64()? != self.text.len() as u64
            {
                return None;
            }
            msg["config"]["terms"] = Value::String(self.text.clone());
        }
        Some(msg)
    }
}

pub const KEYS: [&str; 11] = [
    "auddKey",
    "gptKey",
    "geminiKey",
    "customKey",
    "asrKey",
    "geminiAsrKey",
    "speechKey",
    "cqToken",
    "discordHook",
    "telegramToken",
    "chatId",
];

// The shared Google credential always travels with its original endpoint.
// Any separate ASR endpoint, even on the same host, requires its own key.
pub fn gemini_asr_config(c: &Value, dst: &mut Value) {
    if c["inheritGeminiKey"] == true
        && c["geminiAsrKey"].as_str().unwrap_or("").trim().is_empty()
        && c["geminiAsrEndpoint"].as_str().unwrap_or("").trim().is_empty()
    {
        dst["geminiAsrKey"] = c["geminiKey"].clone();
        dst["geminiAsrEndpoint"] = c["geminiEndpoint"].clone();
    }
}

// Zero is automatic. Clamp older explicit settings when the source gets smaller.
pub fn reading_size(cfg: &Value) -> u64 {
    let source = cfg["sizeA"].as_u64().unwrap_or(20).clamp(12, 52);
    match cfg["readingSize"].as_u64().unwrap_or(0) {
        0 => 0,
        n => n.clamp(6, source.min(48)),
    }
}

fn fit_reading(cfg: &mut Value) {
    if cfg.get("readingSize").is_some() {
        cfg["readingSize"] = json!(reading_size(cfg));
    }
}

pub fn migrate(cfg: &mut Value) {
    fit_reading(cfg);
    // Upgrade the old empty library once. Never reinstate a disabled Skill.
    if cfg["_skillDefaults"] != true {
        if cfg["promptLibrary"].as_array().is_none_or(Vec::is_empty) {
            for (key, id) in [("translationSkill", "if-live"), ("summarySkill", "if-notes")] {
                if cfg[key].as_str().unwrap_or_default().is_empty() {
                    cfg[key] = json!(id);
                }
            }
            if let Some(profiles) = cfg.get_mut("_profiles").and_then(Value::as_object_mut) {
                for profile in profiles.values_mut().filter(|p| p.is_object()) {
                    if profile["translationSkill"].as_str().unwrap_or_default().is_empty() {
                        profile["translationSkill"] = json!("if-live");
                    }
                }
            }
        }
        cfg["_skillDefaults"] = json!(true);
    }
    // The retired folder picker was separate from the built-in offline models.
    // Keep folder metadata intact and never switch a saved offline choice to a network service.
    if cfg["service"] == "pack" {
        cfg["service"] = json!("local");
    }
    if let Some(profiles) = cfg.get_mut("_profiles").and_then(Value::as_object_mut) {
        for profile in profiles.values_mut() {
            if profile["service"] == "pack" {
                profile["service"] = json!("local");
            }
        }
    }
    // Older builds persisted their default even when the slider was never touched.
    if cfg["_motionDefault"].is_null()
        && (cfg["motionMs"] == 420 || (cfg["motion"] == "wipe" && cfg["motionMs"] == 560))
    {
        cfg["motionMs"] = json!(500);
    }
    // Ignore legacy paths. Only the app's verified CUDA package is loaded.
    if let Some(map) = cfg.as_object_mut() {
        map.remove("gpuDir");
    }
    if cfg["colorB"] == "#00594e" && cfg["uiLanguage"].is_null() {
        cfg["colorB"] = json!("#18549c");
    }
    if cfg.get("bg").is_none() {
        // Older releases used white/mint on ink. Keep deliberate font colors.
        let old = cfg["colorA"]
            .as_str()
            .unwrap_or("#ffffff")
            .eq_ignore_ascii_case("#ffffff")
            && cfg["colorB"]
                .as_str()
                .unwrap_or("#99f6e4")
                .eq_ignore_ascii_case("#99f6e4");
        if old {
            cfg["colorA"] = json!("#25313c");
            cfg["colorB"] = json!("#18549c");
        }
        cfg["bg"] = json!(if old { "#e5e7eb" } else { "#09151e" });
    }
    if cfg["autoWidth"].is_null() {
        cfg["autoWidth"] = json!(cfg["width"].as_i64().unwrap_or(820) == 820);
    }
    if cfg["autoBackup"].is_null() {
        cfg["autoBackup"] = json!(true);
    }
    if cfg["onboarded"].is_null()
        && cfg.as_object().is_some_and(|m| {
            m.contains_key("mode")
                || m.contains_key("from")
                || m.contains_key("source")
                || m.contains_key("service")
        })
    {
        cfg["onboarded"] = json!(true);
    }
    if cfg["backupDir"]
        .as_str()
        .is_some_and(|p| crate::journal::inside_app_dir(std::path::Path::new(p)))
    {
        if let Some(map) = cfg.as_object_mut() {
            map.remove("backupDir");
        }
    }
}

// Only the currently selected dictionary crosses the worker boundary. Earlier
// releases saved one global glossary, which we keep under its last direction.
pub fn dictionaries(cfg: &Value) -> Value {
    let mut books = cfg["_books"].as_object().cloned().unwrap_or_default();
    if cfg["sceneBook"] == true { return Value::Object(books); }
    let from = cfg["from"].as_str().unwrap_or("en");
    let to = cfg["to"].as_str().unwrap_or("zh");
    let language =
        |s: &str| (2..=3).contains(&s.len()) && s.bytes().all(|b| b.is_ascii_lowercase());
    if (from == "auto" || language(from)) && language(to) {
        let pair = format!("{from}-{to}");
        let terms = cfg["terms"].as_str().unwrap_or("");
        let enabled = cfg["useTerms"] != false;
        if !terms.is_empty() || !enabled {
            books.insert(pair, json!({"terms":terms,"useTerms":enabled}));
        } else {
            books.remove(&pair);
        }
    }
    Value::Object(books)
}

pub fn public(cfg: &Value) -> Value {
    if !cfg.is_object() {
        return Value::Null;
    }
    let mut result = cfg.clone();
    result.as_object_mut().unwrap().remove("_profiles");
    result.as_object_mut().unwrap().remove("_motionDefault");
    result.as_object_mut().unwrap().remove("_skillDefaults");
    result.as_object_mut().unwrap().remove("_books");
    result.as_object_mut().unwrap().remove("_fontFiles");
    for k in KEYS {
        // null means that the host holds a key. The WebView cannot read it back.
        result[k] = if cfg[k].as_str().is_some_and(|s| !s.is_empty()) {
            Value::Null
        } else {
            json!("")
        };
    }
    result
}

fn valid_reference(id: &str) -> bool {
    id.len() <= 48 && id.bytes().all(|b| b.is_ascii_alphanumeric() || b == b'-')
}

pub fn builtin_skill(id: &str) -> Option<&'static Value> {
    static SKILLS: std::sync::OnceLock<Vec<Value>> = std::sync::OnceLock::new();
    SKILLS
        .get_or_init(|| serde_json::from_str(include_str!("../ui/skills.json")).unwrap())
        .iter()
        .find(|row| row["id"] == id)
}

fn valid_library(v: &Value) -> bool {
    let Some(rows) = v.as_array() else { return false };
    let mut ids = std::collections::HashSet::new();
    rows.len() <= 48 && v.to_string().len() <= 96 * 1024 && rows.iter().all(|row| {
        row["id"].as_str().is_some_and(|s| !s.is_empty() && valid_reference(s) && builtin_skill(s).is_none() && ids.insert(s))
            && matches!(row["kind"].as_str(), Some("skill" | "preset"))
            && row["name"].as_str().is_some_and(|s| !s.trim().is_empty() && s.len() <= 180 && !s.chars().any(char::is_control))
            && row["body"].as_str().is_some_and(|s| !s.trim().is_empty() && s.len() <= 49152 && !s.contains('\0'))
            && row["skill"].as_str().is_some_and(valid_reference)
            && row.as_object().is_some_and(|obj| obj.len() == 5)
    })
}

pub fn builtin_guide(id: &str, route: Option<&str>) -> Option<Value> {
    let row = builtin_skill(id)?;
    let mut text = row["body"].as_str()?.to_owned();
    if let Some(target) = route.and_then(|key| key.strip_prefix("auto-")) {
        // The engine sends only terms present in the current cue to the model.
        // For auto-detect, index the source languages for this target locally.
        for source in ["ja", "zh", "en", "ko"] {
            if let Some(pairs) = row["terms"][format!("{source}-{target}")].as_str() {
                text.push('\n');
                text.push_str(pairs);
            }
        }
    } else if let Some(pairs) = route.and_then(|key| row["terms"][key].as_str()) {
        text.push('\n');
        text.push_str(pairs);
    }
    Some(Value::String(text))
}

// Only the selected Markdown text is needed in the worker, never the complete library.
pub fn guide(cfg: &Value, key: &str, kind: &str) -> Option<Value> {
    if kind == "skill" {
        let route = (key == "translationSkill").then(|| {
            format!(
                "{}-{}",
                cfg["from"].as_str().unwrap_or(""),
                cfg["to"].as_str().unwrap_or("")
            )
        });
        if let Some(text) = builtin_guide(cfg[key].as_str()?, route.as_deref()) {
            return Some(text);
        }
    }
    cfg["promptLibrary"].as_array()?.iter()
        .find(|p| p["kind"] == kind && p["id"] == cfg[key])
        .map(|p| p["body"].clone())
}

pub fn accept(prev: &Value, raw: &Value) -> Option<Value> {
    let mut cfg = json!({});
    for field in [
        "recordDir",
        "backupDir",
        "modelDir",
        "lastBenchmark",
        "benchmarks",
        "modelCache",
        "searchDirs",
        "packDir",
        "packFrom",
        "packTo",
        "_profiles",
        "_fontFiles",
    ] {
        if !prev[field].is_null() {
            cfg[field] = prev[field].clone();
        }
    }
    cfg["_books"] = dictionaries(prev);
    cfg["_motionDefault"] = json!(500);
    cfg["_skillDefaults"] = json!(true);
    for (k, v) in raw.as_object()? {
        let key = k.as_str();
        if KEYS.contains(&key) && v.is_null() {
            fn norm_gemini(s: &str) -> &str {
                let t = s.trim().trim_end_matches('/');
                if t.is_empty() {
                    "https://generativelanguage.googleapis.com/v1beta"
                } else {
                    t
                }
            }
            if (key == "geminiKey"
                && norm_gemini(prev["geminiEndpoint"].as_str().unwrap_or(""))
                    != norm_gemini(raw["geminiEndpoint"].as_str().unwrap_or("")))
                || (key == "cqToken" && prev["cqUrl"] != raw["cqUrl"])
                || (key == "customKey" && prev["endpoint"] != raw["endpoint"])
                || (key == "geminiAsrKey"
                    && prev["geminiAsrEndpoint"] != raw["geminiAsrEndpoint"])
                || (key == "speechKey" && prev["speechEndpoint"] != raw["speechEndpoint"])
            {
                cfg[key] = json!("");
            } else {
                cfg[key] = prev[key].as_str().unwrap_or("").into()
            }
            continue;
        }
        let valid = match key {
            "uiLanguage" => matches!(v.as_str(), Some("zh" | "en" | "ja")),
            "uiTheme" => matches!(v.as_str(), Some("sky" | "forest" | "amber" | "dark")),
            "activeAsrPreset" => v
                .as_str()
                .is_some_and(|s| s.chars().count() <= 48 && !s.chars().any(char::is_control)),
            "asrPresets" => v.as_array().is_some_and(|items| {
                items.len() <= 24
                    && items.iter().all(|item| {
                        item.is_object()
                            && item["name"].as_str().is_some_and(|s| {
                                !s.trim().is_empty()
                                    && s.chars().count() <= 48
                                    && !s.chars().any(char::is_control)
                            })
                            && item["lang"].as_str().is_some_and(|s| {
                                s.is_empty()
                                    || s == "auto"
                                    || ((2..=3).contains(&s.len())
                                        && s.bytes().all(|b| b.is_ascii_lowercase()))
                            })
                            && item["threads"].as_u64().is_some_and(|n| n <= 16)
                            && item["beam"].as_u64().is_some_and(|n| (1..=5).contains(&n))
                            && item["keywords"].as_str().is_some_and(|s| {
                                s.len() <= 1200 && !s.chars().any(char::is_control)
                            })
                            && item.get("asrParallel").is_none_or(|v| {
                                v.as_u64().is_some_and(|n| (1..=10).contains(&n))
                            })
                            && item.get("asrTimeout").is_none_or(|v| {
                                v.as_u64().is_some_and(|n| n <= 300)
                            })
                            && item["asrContext"].is_boolean()
                            && item["languageFilter"].is_boolean()
                            && item["filterSymbols"].is_boolean()
                            && item["filterEmoji"].is_boolean()
                            && item["filterRepetition"].is_boolean()
                            && item["filterChain"].as_str().is_some_and(|s| {
                                s.len() <= 240 && !s.chars().any(char::is_control)
                            })
                    })
            }),
            "endpointPresets" => v.as_array().is_some_and(|items| {
                items.len() <= 24
                    && items.iter().all(|item| {
                        item.is_object()
                            && item["name"].as_str().is_some_and(|s| {
                                !s.trim().is_empty()
                                    && s.len() <= 64
                                    && !s.chars().any(char::is_control)
                            })
                            && item["url"].as_str().is_some_and(|s| {
                                !s.trim().is_empty()
                                    && s.len() <= 2048
                                    && !s.chars().any(char::is_control)
                            })
                            && matches!(
                                item["kind"].as_str(),
                                Some("custom" | "speech" | "gemini")
                            )
                    })
            }),
            "powerMode" => matches!(v.as_str(), Some("auto" | "quiet" | "standard")),
            "accelerator" => matches!(v.as_str(), Some("auto" | "cpu" | "cuda" | "amd" | "vulkan")),
            "systemDevice" | "micDevice" => v.as_str().is_some_and(|v| {
                v.is_empty() || (v.len() == 64 && v.bytes().all(|b| b.is_ascii_hexdigit()))
            }),
            "terms" => v.as_str().is_some_and(|v| {
                v.len() <= MAX_TERMS_BYTES && !v.chars().any(|c| c.is_control() && c != '\n')
            }),
            "boldA" | "boldB" | "useTerms" | "translationOnly" | "sourceOnly" | "gpuInt8"
            | "passThrough" => {
                v.is_boolean()
            }
            "mode" => v
                .as_str()
                .is_some_and(|m| m == "folder" || crate::models::catalog().get(m)
                    .is_some_and(|spec| spec.get("role").is_none())),
            "asr" => matches!(
                v.as_str(),
                Some("local" | "api" | "geminiAsr" | "speech" | "native" | "simul" | "hf")
            ),
            "service" => matches!(
                v.as_str(),
                Some("local" | "ollama" | "gpt" | "custom" | "gemini" | "off")
            ),
            "obsBg" => matches!(v.as_str(), Some("transparent" | "card" | "dark" | "light")),
            "obsPort" => v.as_u64().is_some_and(|n| (1024..=65535).contains(&n)),
            "idleDimSec" => matches!(v.as_u64(), Some(0|10|15|30|45|60)),
            "idleHideSec" => matches!(v.as_u64(), Some(0|30|45|60|90|120)),
            "idleOpacity" => v.as_u64().is_some_and(|n| (10..=90).contains(&n)),
            "readingMode" => matches!(v.as_str(),Some("off"|"kana"|"romaji")),
            "readingSize" => v.as_u64().is_some_and(|n| n == 0 || (6..=48).contains(&n)),
            "readingColor" if v == "" => true,
            "sceneBook" | "tabAudio" => v.is_boolean(),
            "captureAppPid" => v.as_u64().is_some_and(|n| n <= u32::MAX as u64),
            "songProvider" => matches!(v.as_str(), Some("player" | "trial" | "audd" | "sidecar" | "cover")),
            "coverOnline" => v.is_boolean(),
            "lyricLeadMs" => v.as_u64().is_some_and(|ms| ms <= 1500),
            "lyricAlign" | "lyricTranslate" | "lyricOnline" | "playerLyricOnline" => v.is_boolean(),
            "promptLibrary" => valid_library(v),
            "summaryChoice" | "summarySkill" | "summaryBaseSkill" | "translationSkill" => {
                v.as_str().is_some_and(valid_reference)
            }
            "useCorrections" | "replayAudio" | "strictSpeech" | "fileRealtime" | "musicMarker" | "songLookup" | "songLyrics" => v.is_boolean(),
            "onboarded" | "obsEnabled" | "dualChannel" | "dualReverse" | "multiSpeaker" | "asyncSpeakers"
            | "maskedAsr" | "separateOverlap" | "voiceReference" | "trackQuality" | "targetSpeaker" | "multiStage"
            | "secondDiarization" => v.is_boolean(),
            "jaZhModel" | "zhJaModel" => matches!(v.as_str(), Some("opus" | "m2m" | "nllb")),
            "minAudio" | "maxAudio" | "targetAudio" | "silence" | "prefix" | "vad"
            | "deviceInterval" | "manifestInterval" => {
                v.as_f64().is_some_and(|x| (0.0..=60.0).contains(&x))
            }
            "dynamicSilence" | "dynamicVad" | "sendTelegram" | "sendDiscord" | "sendCq"
            | "outputTime" | "liveTxt" | "saveTranslatedSrt" | "inheritKey" | "inheritGeminiKey" | "simulFaster"
            | "insecureTls" | "debugMode" | "reuseLocal" => v.is_boolean(),
            "extraBody" => v.as_str().is_some_and(|s| s.len() <= 8192),
            "filterChain" | "outputName" | "translatedName" => v
                .as_str()
                .is_some_and(|s| s.len() <= 240 && !s.chars().any(char::is_control)),
            "threads" => v.as_u64().is_some_and(|n| n <= 16),
            "beam" => v.as_u64().is_some_and(|n| (1..=5).contains(&n)),
            "historySize" => v.as_u64().is_some_and(|n| n <= 100),
            "retryLimit" => v.as_u64().is_some_and(|n| (1..=5).contains(&n)),
            "timeout" | "asrTimeout" => v.as_u64().is_some_and(|n| n <= 300),
            "asrParallel" | "translationParallel" => {
                v.as_u64().is_some_and(|n| (1..=10).contains(&n))
            }
            "temperature" => v
                .as_f64()
                .is_some_and(|n| n == -1. || (0.0..=2.).contains(&n)),
            "topP" => v.as_f64().is_some_and(|n| n == -1. || (n > 0. && n <= 1.)),
            "topK" => v
                .as_i64()
                .is_some_and(|n| n == -1 || (1..=1000).contains(&n)),
            "filterSymbols" | "asrContext" | "filterEmoji" | "filterRepetition"
            | "languageFilter" | "retry" | "jsonResult" | "textCpu" => v.is_boolean(),
            "cornerRadius" => v.as_u64().is_some_and(|n| n <= 24),
            "previewZoom" => v.as_u64().is_some_and(|n| (1..=200).contains(&n)),
            "motionMs" => v.as_u64().is_some_and(|n| (120..=1200).contains(&n)),
            "previewScene" => matches!(
                v.as_str(),
                Some("lake" | "dawn" | "desktop" | "coast" | "light" | "dark")
            ),
            "recentInk" => v.as_array().is_some_and(|colors| {
                colors.len() <= 5 && colors.iter().all(|c| c.as_str().is_some_and(|s| {
                    s.len() == 7 && s.starts_with('#') && s[1..].bytes().all(|b| b.is_ascii_hexdigit())
                }))
            }),
            "anchorX" | "anchorY" => v.as_u64().is_some_and(|n| n <= 1000),
            "anchored" | "lineShadow" | "lessMotion" => v.is_boolean(),
            "motion" => matches!(v.as_str(), Some("fade" | "wipe" | "rise" | "center" | "off")),
            "alignA" | "alignB" => matches!(v.as_str(), Some("left" | "center" | "right")),
            "bg" | "colorA" | "colorB" | "readingColor" => v.as_str().is_some_and(|s| {
                s.len() == 7 && s.starts_with('#') && s[1..].bytes().all(|b| b.is_ascii_hexdigit())
            }),
            "streamReconnect" | "showLatency" | "autoWidth" | "useSession" | "autoBackup" | "pin" | "snap" | "tray" => {
                v.is_boolean()
            }
            "pairs" => v.as_u64().is_some_and(|n| (1..=10).contains(&n)),
            "keepDays" => v.as_u64().is_some_and(|n| (1..=365).contains(&n)),
            "opacity" | "panelFade" | "width" | "sizeA" | "sizeB" => {
                v.as_i64().is_some_and(|n| (0..=1800).contains(&n))
            }
            "cqToken" | "discordHook" | "telegramToken" | "chatId" | "cqUrl" | "geminiEndpoint"
            | "ollamaEndpoint" | "ollamaModel" | "captureAppName"
            | "reasoning" | "verbosity" | "serviceTier" | "cacheKey" | "streamFormat"
            | "hfModel" | "whisperModel" | "proxy" | "proxyMode" | "source" | "keywords"
            | "instruction" | "pace" | "from" | "to" | "auddKey" | "speechKey" | "speechEndpoint"
            | "speechModel" | "fontA" | "fontB" | "gptModel" | "geminiModel" | "customModel"
            | "asrModel" | "file" | "url" | "endpoint" | "gptKey" | "geminiKey" | "customKey"
            | "geminiAsrKey" | "geminiAsrModel" | "geminiAsrEndpoint" | "asrKey" => v.as_str().is_some_and(|s| {
                s.len()
                    <= match key {
                        "file" => 32768,
                        "url" => 16384,
                        "endpoint" | "speechEndpoint" | "geminiEndpoint" | "ollamaEndpoint"
                        | "geminiAsrEndpoint" | "cqUrl" => 2048,
                        "keywords" => 1200,
                        "instruction" => 4000,
                        "captureAppName" => 128,
                        k if KEYS.contains(&k) => 4096,
                        _ => 256,
                    }
                    && !s.chars().any(char::is_control)
            }),
            _ => continue,
        };
        if !valid {
            return None;
        }
        cfg[key] = v.clone();
    }
    if let (Some(dim),Some(hide)) = (cfg["idleDimSec"].as_u64(),cfg["idleHideSec"].as_u64()) {
        if hide > 0 && hide <= dim { return None; }
    }
    fit_reading(&mut cfg);
    // A partial settings update may contain only the newly enabled mode.
    if cfg["sourceOnly"] == true && (cfg["translationOnly"] != true || prev["sourceOnly"] != true) {
        cfg["translationOnly"] = json!(false);
    } else if cfg["translationOnly"] == true {
        cfg["sourceOnly"] = json!(false);
    }
    // The selected book is already held in terms. Keep only other directions
    // in the archive so a large book is never saved twice.
    // A scene temporarily replaces the active dictionary. Keep its normal
    // counterpart across config writes and application restarts.
    if cfg["sceneBook"] == true { return Some(cfg); }
    if let (Some(from), Some(to)) = (cfg["from"].as_str(), cfg["to"].as_str()) {
        let pair = format!("{from}-{to}");
        if let Some(books) = cfg["_books"].as_object_mut() {
            books.remove(&pair);
        }
    }
    Some(cfg)
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn speaker_model_is_optional_and_never_a_whisper_choice() {
        let cfg = accept(&json!({}), &json!({"mode":"small","multiSpeaker":true})).unwrap();
        assert_eq!(cfg["multiSpeaker"], true);
        assert!(accept(&cfg, &json!({"mode":"nemotron3"})).is_none());
        assert!(accept(&cfg, &json!({"mode":"nemotron35"})).is_none());
        assert!(accept(&cfg, &json!({"mode":"trelis"})).is_none());
        assert!(accept(&cfg, &json!({"separateOverlap":1})).is_none());
        for flag in ["voiceReference", "trackQuality", "targetSpeaker", "multiStage", "secondDiarization"] {
            assert!(accept(&cfg, &json!({(flag):1})).is_none());
            assert_eq!(accept(&cfg, &json!({(flag):true})).unwrap()[flag], true);
        }
        assert_eq!(accept(&cfg, &json!({"separateOverlap":true})).unwrap()["separateOverlap"], true);
        assert!(accept(&cfg, &json!({"maskedAsr":"true"})).is_none());
        assert_eq!(accept(&cfg, &json!({"maskedAsr":true})).unwrap()["maskedAsr"], true);
        assert!(accept(&cfg, &json!({"multiSpeaker":"yes"})).is_none());
    }
    #[test]
    fn direct_model_selection() {
        let choice = json!({"jaZhModel":"m2m","zhJaModel":"nllb"});
        let cfg = accept(&json!({}), &choice).unwrap();
        assert_eq!(cfg["jaZhModel"], "m2m");
        assert_eq!(cfg["zhJaModel"], "nllb");
        assert!(accept(&cfg, &json!({"jaZhModel":"../file"})).is_none());
    }
    #[test]
    fn separate_dictionaries() {
        let old = json!({"from":"en","to":"ja","terms":"cat=猫","useTerms":false});
        let next=accept(&old,&json!({"from":"ja","to":"en","uiLanguage":"ja","terms":"猫=kitty","_books":{"fake":1}})).unwrap();
        let books = dictionaries(&next);
        assert_eq!(books["en-ja"]["terms"], "cat=猫");
        assert_eq!(books["en-ja"]["useTerms"], false);
        assert_eq!(books["ja-en"]["terms"], "猫=kitty");
        assert!(books.get("fake").is_none());
        assert!(!public(&next).to_string().contains("cat=猫"));
        assert!(accept(&next, &json!({"uiLanguage":"xx"})).is_none());
        for theme in ["sky", "forest", "amber", "dark"] {
            assert_eq!(accept(&next, &json!({"uiTheme": theme})).unwrap()["uiTheme"], theme);
        }
        assert!(accept(&next, &json!({"uiTheme": "neon"})).is_none());
        let src_only = accept(&next, &json!({"sourceOnly": true, "translationOnly": true})).unwrap();
        assert_eq!(src_only["sourceOnly"], true);
        assert_eq!(src_only["translationOnly"], false);
        let tr_only = accept(&src_only, &json!({"translationOnly": true})).unwrap();
        assert_eq!(tr_only["translationOnly"], true);
        assert_eq!(tr_only["sourceOnly"], false);
        let cleared = accept(&next, &json!({"from":"ja","to":"en","terms":""})).unwrap();
        assert!(dictionaries(&cleared).get("ja-en").is_none());
    }
    #[test]
    fn adapt_legacy_appearance() {
        let mut old = json!({"colorA":"#ffffff","colorB":"#99f6e4","width":820});
        migrate(&mut old);
        assert_eq!(old["bg"], "#e5e7eb");
        assert_eq!(old["autoWidth"], true);
        let mut custom = json!({"colorA":"#443322","width":600});
        migrate(&mut custom);
        assert_eq!(custom["colorA"], "#443322");
        assert_eq!(custom["bg"], "#09151e");
        assert_eq!(custom["autoWidth"], false);
        assert!(accept(&custom, &json!({"alignA":"start","bg":"#zzz"})).is_none());
    }
    #[test]
    fn chat_secrets_are_bound_and_masked() {
        let before = json!({"cqUrl":"https://one.test","cqToken":"old","discordHook":"private","chatId":"123","telegramToken":"test","geminiKey":"private","geminiEndpoint":"https://example.org"});
        let mut masked = public(&before);
        for key in [
            "cqToken",
            "discordHook",
            "telegramToken",
            "chatId",
            "geminiKey",
        ] {
            assert!(masked[key].is_null());
        }
        masked["cqUrl"] = json!("https://another.test");
        masked["geminiEndpoint"] = json!("https://other.test");
        let next = accept(&before, &masked).unwrap();
        assert_eq!(next["cqToken"], "");
        assert_eq!(next["geminiKey"], "");
        assert_eq!(next["telegramToken"], "test");
        assert_eq!(next["chatId"], "123");
        // Switching between empty and the official Google AI Studio default keeps geminiKey.
        let official = json!({"geminiKey":"private","geminiEndpoint":""});
        let mut official_masked = public(&official);
        official_masked["geminiEndpoint"] = json!("https://generativelanguage.googleapis.com/v1beta");
        let kept = accept(&official, &official_masked).unwrap();
        assert_eq!(kept["geminiKey"], "private");
    }
    #[test]
    fn credentials_are_write_only() {
        let cfg = json!({"gptKey":"secret","asrKey":"api","customKey":"custom","endpoint":"https://example.org/v1"});
        let mut ui = public(&cfg);
        assert!(!ui.to_string().contains("secret"));
        assert_eq!(accept(&cfg, &ui).unwrap()["customKey"], "custom");
        ui["endpoint"] = json!("https://example.net/v1");
        ui["asrKey"] = json!("");
        let saved = accept(&cfg, &ui).unwrap();
        assert_eq!(saved["customKey"], "");
        assert_eq!(saved["asrKey"], "");
        assert_eq!(saved["gptKey"], "secret");
    }
    #[test]
    fn speech_key_bound_to_address() {
        let prev = json!({"speechKey":"private","speechEndpoint":"http://127.0.0.1:8000/v1","modelDir":"chosen","_profiles":{"test":{"mode":"base"}}});
        let mut ui = public(&prev);
        assert_eq!(ui["speechKey"], Value::Null);
        assert_eq!(accept(&prev, &ui).unwrap()["speechKey"], "private");
        ui["speechEndpoint"] = json!("https://example.org/v1");
        ui["modelDir"] = json!("untrusted");
        let next = accept(&prev, &ui).unwrap();
        assert_eq!(next["speechKey"], "");
        assert_eq!(next["modelDir"], "chosen");
        assert_eq!(next["_profiles"], prev["_profiles"]);
    }
    #[test]
    fn remove_old_gpu_search_paths() {
        let mut c = json!({"gpuDir":"external","mode":"small"});
        migrate(&mut c);
        assert!(c.get("gpuDir").is_none());
        assert_eq!(c["mode"], "small");
        let v = accept(&c, &json!({"gpuInt8":true,"gpuDir":"new-path"})).unwrap();
        assert_eq!(v["gpuInt8"], true);
        assert!(v.get("gpuDir").is_none());
    }
    #[test]
    fn large_dictionary_chunks_require_exact_offsets_and_complete_length() {
        let mut panel = TermBuffer::default();
        let terms = (0..10000)
            .map(|n| format!("用語{n}=词条{n}🐈\n"))
            .collect::<String>();
        assert!(terms.len() > 96 * 1024);
        let request = json!({"kind":"config","config":{"from":"ja","to":"zh",
            "terms":{"revision":1,"bytes":terms.len()}}})
        .to_string();
        assert!(panel.decode(&request).is_none());
        let mut offset = 0;
        for n in (0..10000).step_by(500) {
            let part = (n..n + 500)
                .map(|i| format!("用語{i}=词条{i}🐈\n"))
                .collect::<String>();
            let chunk = json!({"kind":"termChunk","revision":1,"offset":offset,"text":part});
            assert!(panel.decode(&chunk.to_string()).is_none());
            offset += part.len();
        }
        let message = panel.decode(&request).unwrap();
        let first = accept(&json!({}), &message["config"]).unwrap();
        let reverse = accept(&first, &json!({"from":"zh","to":"ja","terms":"猫=ねこ"})).unwrap();
        assert_eq!(dictionaries(&reverse)["ja-zh"]["terms"], terms);
        let back = accept(&reverse, &panel.decode(&request).unwrap()["config"]).unwrap();
        assert_eq!(back["terms"], terms);
        assert_eq!(dictionaries(&back)["zh-ja"]["terms"], "猫=ねこ");
        assert!(back["_books"].get("ja-zh").is_none());
        assert!(panel
            .decode(r#"{"kind":"termChunk","revision":1,"offset":77,"text":"gap"}"#)
            .is_none());
        assert!(panel.decode(&request).is_none());
        assert!(panel
            .decode(&json!({"kind":"config","config":{"terms":terms}}).to_string())
            .is_none());
        assert!(accept(&json!({}), &json!({"terms":"a".repeat(MAX_TERMS_BYTES+1)})).is_none());
    }
    #[test]
    fn overlay_styles_and_private_font_locations() {
        let prior = json!({"_fontFiles":{"Sample":{"path":"private-path"}}});
        let result = accept(
            &prior,
            &json!({"fontA":"Sample","boldA":true,"boldB":false,"pairs":10,"_fontFiles":{}}),
        )
        .unwrap();
        assert_eq!(result["pairs"], 10);
        assert_eq!(result["boldB"], false);
        assert_eq!(result["_fontFiles"], prior["_fontFiles"]);
        assert!(public(&result).get("_fontFiles").is_none());
        for invalid in [
            json!({"pairs":11}),
            json!({"pairs":0}),
            json!({"boldA":"false"}),
        ] {
            assert!(accept(&prior, &invalid).is_none());
        }
    }
    #[test]
    fn idle_settings_preserve_order_and_allow_independent_opt_out() {
        for (dim, hide) in [(30,60), (60,90), (0,30), (15,0), (0,0)] {
            let values = json!({"idleDimSec":dim,"idleHideSec":hide,"idleOpacity":45});
            let saved = accept(&json!({}), &values).unwrap();
            for k in ["idleDimSec","idleHideSec","idleOpacity"] {
                assert_eq!(saved[k], values[k]);
            }
        }
        for invalid in [
            json!({"idleDimSec":45,"idleHideSec":30}), json!({"idleDimSec":60,"idleHideSec":60}),
            json!({"idleOpacity":0}), json!({"idleOpacity":101}), json!({"idleHideSec":-1})
        ] {
            assert!(accept(&json!({}), &invalid).is_none());
        }
    }

    #[test]
    fn studio_appearance_round_trip() {
        let mut legacy = json!({"sizeA":12,"readingSize":48,"readingColor":"#ffc022"});
        migrate(&mut legacy);
        assert_eq!(legacy["readingSize"],12);
        assert_eq!(legacy["readingColor"],"#ffc022");
        for (base, requested, expected) in [(12,6,6),(20,48,20),(52,48,48),(15,0,0)] {
            let saved = accept(&legacy,&json!({"sizeA":base,"readingSize":requested})).unwrap();
            assert_eq!(saved["readingSize"],expected);
        }
        assert!(accept(&json!({}), &json!({"readingSize":0,"readingColor":""})).is_some());
        let style = json!({"anchored":true,"anchorX":0,"anchorY":1000,
            "readingMode":"kana","readingSize":16,"readingColor":"#fed012",
            "lessMotion":false,"lineShadow":true,"cornerRadius":24,
            "recentInk":["#1e8eb0","#098765"],"motionMs":680,"previewZoom":125,"previewScene":"lake"});
        let saved = accept(&json!({}), &style).unwrap();
        let exposed = public(&saved);
        for (key, value) in style.as_object().unwrap() {
            assert_eq!(&exposed[key], value);
        }
        for invalid in [
            json!({"anchored":"false"}),
            json!({"readingSize":5}),
            json!({"readingSize":49}),
            json!({"readingColor":"#aabbc!"}),
            json!({"lineShadow":0}),
            json!({"cornerRadius":25}),
            json!({"recentInk":["#123456","#765432","#123456","#654321","#111111","#000000"]}),
            json!({"recentInk":["bad"]}),
            json!({"motionMs":1201}),
            json!({"previewZoom":0}),
            json!({"previewZoom":201}),
            json!({"previewScene":"file:///bad"}),
            json!({"anchorX":-1}),
            json!({"anchorY":1001}),
            json!({"lessMotion":"yes"}),
        ] {
            assert!(accept(&saved, &invalid).is_none());
        }
    }
    #[test]
    fn bound_messages() {
        for bad in [
            json!({"sizeA":"48"}),
            json!({"mode":"../test"}),
            json!({"threads":18}),
            json!({"timeout":301}),
            json!({"asrTimeout":-1}),
            json!({"asrParallel":0}),
            json!({"translationParallel":11}),
            json!({"temperature":3.0}),
            json!({"keywords":"a\rb"}),
            json!({"historySize":-1}),
            json!({"motion":"unrecognized"}),
            json!({"gptKey":"a\nb"}),
            json!({"url":"x".repeat(16385)}),
        ] {
            assert!(accept(&json!({}), &bad).is_none())
        }
    }
    #[test]
    fn endpoint_presets() {
        let cfg = accept(
            &json!({}),
            &json!({
                "endpointPresets": [
                    {"name": "DeepSeek", "url": "https://api.deepseek.com/v1", "kind": "custom"}
                ],
                "activeAsrPreset": "日语直播",
                "asrPresets": [{
                    "name": "日语直播",
                    "lang": "ja",
                    "threads": 4,
                    "beam": 3,
                    "keywords": "ホロライブ",
                    "asrContext": true,
                    "languageFilter": true,
                    "filterSymbols": false,
                    "filterEmoji": true,
                    "filterRepetition": true,
                    "filterChain": ""
                }]
            }),
        )
        .unwrap();
        assert_eq!(cfg["endpointPresets"].as_array().unwrap().len(), 1);
        assert_eq!(cfg["asrPresets"].as_array().unwrap().len(), 1);
        assert_eq!(cfg["activeAsrPreset"], "日语直播");
        assert!(accept(
            &json!({}),
            &json!({"asrPresets": [{"name": "", "lang": "ja", "threads": 0, "beam": 1, "keywords": "", "asrContext": false, "languageFilter": true, "filterSymbols": false, "filterEmoji": false, "filterRepetition": false, "filterChain": ""}]})
        )
        .is_none());
        assert!(accept(
            &json!({}),
            &json!({"asrPresets": [{"name": "Bad", "lang": "../x", "threads": 0, "beam": 1, "keywords": "", "asrContext": false, "languageFilter": true, "filterSymbols": false, "filterEmoji": false, "filterRepetition": false, "filterChain": ""}]})
        )
        .is_none());
        assert!(accept(
            &json!({}),
            &json!({"endpointPresets": [{"name": "", "url": "https://a.test", "kind": "custom"}]})
        )
        .is_none());
    }
    #[test]
    fn v050_settings_validation_and_migration() {
        let mut legacy = json!({"mode": "small", "from": "ja"});
        migrate(&mut legacy);
        assert_eq!(legacy["onboarded"], true);
        let mut fresh = json!({});
        migrate(&mut fresh);
        assert!(fresh["onboarded"].is_null());
        let cfg = accept(
            &json!({}),
            &json!({
                "onboarded": true,
                "obsEnabled": true,
                "obsPort": 18765,
                "obsBg": "transparent",
                "captureAppPid": 4321,
                "captureAppName": "chrome.exe",
                "dualChannel": true,
                "dualReverse": true,
                "service": "ollama",
                "ollamaEndpoint": "http://127.0.0.1:11434/v1",
                "ollamaModel": "qwen2.5:3b"
            }),
        )
        .unwrap();
        assert_eq!(cfg["obsPort"], 18765);
        assert_eq!(cfg["service"], "ollama");
        assert_eq!(cfg["dualChannel"], true);
        assert!(accept(&json!({}), &json!({"obsPort": 80})).is_none());
        assert!(accept(&json!({}), &json!({"obsPort": 70000})).is_none());
        assert!(accept(&json!({}), &json!({"obsBg": "neon"})).is_none());
    }
}
