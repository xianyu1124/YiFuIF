//! Local correction memory and a bounded, session-only audio buffer.
use crate::{data_dir, installer, pronunciation::Pronunciation, worker};
use base64::{engine::general_purpose::STANDARD, Engine};
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use std::collections::{HashSet, VecDeque};

const BYTES_PER_MS: usize = 32; // 16 kHz mono, signed PCM16
const CACHE: usize = 300_000 * BYTES_PER_MS;
const MAX_ROWS: usize = 500;
const MAX_FILE: usize = 2 * 1024 * 1024;

#[derive(Clone, Serialize, Deserialize, PartialEq)]
#[serde(deny_unknown_fields)]
struct Rule {
    route: String,
    heard: String,
    source: String,
    target: String,
    phrase: bool,
}

impl Rule {
    fn valid(&self) -> bool {
        let language =
            |s: &str| (2..=8).contains(&s.len()) && s.bytes().all(|b| b.is_ascii_lowercase());
        self.route
            .split_once('-')
            .is_some_and(|(a, b)| language(a) && language(b))
            && [&self.heard, &self.source, &self.target]
                .into_iter()
                .all(|s| {
                    s.trim() == s && s.chars().count() <= 2048 && !s.chars().any(char::is_control)
                })
            && !self.heard.is_empty()
            && !self.source.is_empty()
            && !self.heard.starts_with('🎵')
            && !self.source.starts_with('🎵')
            && (self.heard != self.source || !self.target.is_empty())
            && (!self.phrase
                || (self.target.is_empty()
                    && self.heard.chars().count() <= 80
                    && self.source.chars().count() <= 120))
    }

    fn same_key(&self, other: &Self) -> bool {
        self.route == other.route && self.phrase == other.phrase && self.heard == other.heard
    }
}

#[derive(Default)]
pub struct Review {
    rows: Vec<Rule>,
    load_failed: bool,
    pub readings: Vec<Pronunciation>,
    readings_failed: bool,
    clips: VecDeque<(u64, Vec<u8>)>,
    serial: u64,
    bytes: usize,
}

impl Review {
    pub fn load() -> Self {
        // Separate files keep the original correction library readable by older builds.
        let (rows, load_failed) = load_rules("corrections.dat", Rule::valid);
        let (readings, readings_failed) = load_rules("pronunciations.dat", Pronunciation::valid);
        Self { rows, load_failed, readings, readings_failed, ..Self::default() }
    }

    pub fn list(&self) -> Value {
        json!({"kind":"reviewList", "rows":self.rows, "unavailable":self.load_failed,
            "readings":self.readings, "readingsUnavailable":self.readings_failed, "floor":self.floor()})
    }

    pub fn payload(&self, prefs: &Value, active: &Value) -> Value {
        let a = active["from"].as_str().unwrap_or("");
        let b = active["to"].as_str().unwrap_or("");
        let route = format!("{a}-{b}");
        let reverse = format!("{b}-{a}");
        let dual = active["dualChannel"] == true && active["dualReverse"] != false;
        let rows: Vec<_> = self
            .rows
            .iter()
            .filter(|r| {
                prefs["useCorrections"] != false && (r.route == route || dual && r.route == reverse)
            })
            .collect();
        json!({"rows":rows,"audio":prefs["replayAudio"] != false})
    }

    pub fn edit(&mut self, msg: &Value) -> Result<(), &'static str> {
        match msg["scope"].as_str() {
            Some("reading") if !self.readings_failed => edit_rules(&mut self.readings,
                "pronunciations.dat", msg, Pronunciation::valid, Pronunciation::same_key),
            None | Some("text") if !self.load_failed => edit_rules(&mut self.rows,
                "corrections.dat", msg, Rule::valid, Rule::same_key),
            _ => Err("unavailable"),
        }
    }

    fn floor(&self) -> u64 {
        self.clips
            .front()
            .map(|row| row.0)
            .unwrap_or(self.serial + 1)
    }

    // Remove PCM before the event reaches history, OBS, the webview or the log.
    pub fn receive(&mut self, msg: &mut Value, enabled: bool) {
        let Some(map) = msg.as_object_mut() else {
            return;
        };
        let raw = map.remove("pcm16");
        for key in ["replayId", "replayMs", "replayFloor"] {
            map.remove(key);
        }
        if !enabled {
            return;
        }
        let Some(encoded) = raw
            .as_ref()
            .and_then(Value::as_str)
            .filter(|s| s.len() <= 2_610_000)
        else {
            return;
        };
        let Ok(data) = STANDARD.decode(encoded) else {
            return;
        };
        if data.is_empty() || data.len() % 2 != 0 || data.len() > 61_000 * BYTES_PER_MS {
            return;
        }
        self.serial += 1;
        self.bytes += data.len();
        map.insert("replayId".into(), json!(self.serial));
        map.insert("replayMs".into(), json!(data.len() / BYTES_PER_MS));
        self.clips.push_back((self.serial, data));
        while self.bytes > CACHE || self.clips.len() > 2000 {
            if let Some((_, old)) = self.clips.pop_front() {
                self.bytes -= old.len();
            }
        }
        map.insert("replayFloor".into(), json!(self.floor()));
    }

    pub fn replay(&self, msg: &Value, blocked: bool) -> Value {
        let id = msg["id"].as_u64().unwrap_or(0);
        let ticket = msg["ticket"].as_u64().unwrap_or(0);
        let pcm = if blocked {
            None
        } else {
            self.clips
                .iter()
                .find(|r| r.0 == id)
                .map(|r| STANDARD.encode(&r.1))
        };
        json!({"kind":"reviewClip","id":id,"ticket":ticket,"pcm":pcm,"blocked":blocked})
    }

    pub fn prune(&mut self, recent: &VecDeque<Value>) {
        let ids: HashSet<_> = recent
            .iter()
            .filter_map(|r| r["replayId"].as_u64())
            .collect();
        self.clips.retain(|r| ids.contains(&r.0));
        self.bytes = self.clips.iter().map(|r| r.1.len()).sum();
    }

    pub fn clear(&mut self) -> Value {
        self.clips.clear();
        self.bytes = 0;
        json!({"kind":"reviewCleared","floor":self.floor()})
    }
}

fn load_rules<T: serde::de::DeserializeOwned>(name: &str, valid: fn(&T) -> bool) -> (Vec<T>, bool) {
    let path = data_dir().join(name);
    if path.try_exists().is_ok_and(|yes| !yes) {
        return (Vec::new(), false);
    }
    let rows = std::fs::read(&path)
        .ok()
        .filter(|buf| buf.len() <= MAX_FILE + 16384)
        .and_then(|buf| worker::protect(&buf, false).ok())
        .and_then(|buf| serde_json::from_slice::<Vec<T>>(&buf).ok())
        .filter(|rows| rows.len() <= MAX_ROWS && rows.iter().all(valid));
    match rows {
        Some(rows) => (rows, false),
        None => (Vec::new(), true),
    }
}

// Compare the displayed row before replacing it. Never silently evict a correction.
fn edit_rules<T: Clone + PartialEq + Serialize + serde::de::DeserializeOwned>(
    saved: &mut Vec<T>, name: &str, msg: &Value, valid: fn(&T) -> bool, same_key: fn(&T, &T) -> bool,
) -> Result<(), &'static str> {
    let mut rows = saved.clone();
    if !msg["before"].is_null() {
        let old: T = serde_json::from_value(msg["before"].clone()).map_err(|_| "invalid")?;
        let index = rows.iter().position(|row| row == &old).ok_or("changed")?;
        rows.remove(index);
    }
    match msg["action"].as_str() {
        Some("remove") if msg["confirmed"] == true && !msg["before"].is_null() => (),
        Some("save") => {
            let row: T =
                serde_json::from_value(msg["entry"].clone()).map_err(|_| "invalid")?;
            if !valid(&row) {
                return Err("invalid");
            }
            if rows.iter().any(|r| same_key(r, &row)) {
                return Err("duplicate");
            }
            rows.insert(0, row);
        }
        _ => return Err("invalid"),
    }
    let raw = serde_json::to_vec(&rows).map_err(|_| "invalid")?;
    if rows.len() > MAX_ROWS || raw.len() > MAX_FILE {
        return Err("full");
    }
    let sealed = worker::protect(&raw, true).map_err(|_| "save")?;
    installer::atomic_new(&data_dir().join(name), &sealed).map_err(|_| "save")?;
    *saved = rows;
    Ok(())
}
