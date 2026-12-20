use crate::{data_dir, journal, worker, App};
use serde_json::{json, Value};
use std::{
    fs,
    io::{self, Write},
    os::windows::process::CommandExt,
    process::{Command, Stdio},
    time::{Duration, Instant},
};

pub const EVENT: u64 = u64::MAX - 3;
const VERSION: &str = concat!("v", env!("CARGO_PKG_VERSION"));

#[derive(Default)]
pub struct State {
    prefs: Value,
    result: Value,
    busy: bool,
    checked: Option<Instant>,
}

fn execute(config: Value) -> io::Result<Value> {
    let (python, root) = worker::paths();
    let mut child = Command::new(python)
        .current_dir(root)
        .args(["-I", "-B", "-X", "utf8", "engine/updates.py"])
        .creation_flags(0x08000000)
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(Stdio::null())
        .spawn()?;
    if let Some(mut stdin) = child.stdin.take() {
        stdin.write_all(&serde_json::to_vec(&config)?)?;
    }
    let response = child.wait_with_output()?;
    if !response.status.success() || response.stdout.len() > 128 * 1024 {
        return Err(io::ErrorKind::InvalidData.into());
    }
    Ok(serde_json::from_slice(&response.stdout)?)
}

impl State {
    pub fn load() -> Self {
        let prefs = fs::read(data_dir().join("updates.dat"))
            .ok()
            .and_then(|b| worker::protect(&b, false).ok())
            .and_then(|b| serde_json::from_slice::<Value>(&b).ok())
            .filter(Value::is_object)
            .unwrap_or(json!({}));
        State {
            prefs,
            ..Default::default()
        }
    }
    fn save(&mut self, prefs: Value) -> io::Result<()> {
        let tmp = data_dir().join("updates.new");
        fs::write(&tmp, worker::protect(&serde_json::to_vec(&prefs)?, true)?)?;
        fs::rename(tmp, data_dir().join("updates.dat"))?;
        self.prefs = prefs;
        Ok(())
    }
    fn view(&self) -> Value {
        json!({"kind":"updates","current":VERSION,"auto":self.prefs["auto"]!=false,
            "result":self.result,
            "dismissed":self.prefs["seen"],"busy":self.busy})
    }
}

impl App {
    pub fn update_result(&mut self, result: Value) {
        self.updates.busy = false;
        self.updates.result = result;
        self.post(self.updates.view());
    }
    pub fn poll_updates(&mut self) {
        if !cfg!(test)
            && self.updates.prefs["auto"] != false
            && self
                .updates
                .checked
                .is_none_or(|when| when.elapsed() >= Duration::from_secs(6 * 3600))
        {
            self.update_action(&json!({"action":"check"}));
        }
    }
    pub fn update_action(&mut self, msg: &Value) {
        let action = msg["action"].as_str().unwrap_or("");
        if action == "view" {
            self.post(self.updates.view());
            return;
        }
        if self.updates.busy {
            return;
        }
        let mut prefs = self.updates.prefs.clone();
        let mut config = json!({"current":VERSION,"proxyMode":self.cfg["proxyMode"],
            "proxy":self.cfg["proxy"],"folder":data_dir().join("Updates")});
        match action {
            "check" => {}
            "download" if self.updates.result["state"] == "available" => {
                config["wanted"] = self.updates.result["digest"].clone();
                config["tag"] = self.updates.result["tag"].clone();
            }
            "folder" => {
                let path = data_dir().join("Updates");
                if path.is_dir() {
                    unsafe {
                        journal::open(self.h, &path.to_string_lossy());
                    }
                }
                return;
            }
            "auto" | "dismiss" => {
                match action {
                    "auto" if msg["enabled"].is_boolean() => prefs["auto"] = msg["enabled"].clone(),
                    "dismiss" => prefs["seen"] = self.updates.result["tag"].clone(),
                    _ => return,
                }
                if self.updates.save(prefs).is_err() {
                    self.update_result(json!({"state":"storage"}));
                    return;
                }
                if action != "auto" || msg["enabled"] != true {
                    self.post(self.updates.view());
                    return;
                }
            }
            _ => return,
        }
        self.updates.checked = Some(Instant::now());
        self.updates.busy = true;
        self.post(self.updates.view());
        let bus = self.bus.clone();
        std::thread::spawn(move || {
            let answer = execute(config).unwrap_or_else(|_| json!({"state":"runtime"}));
            bus.send(EVENT, answer);
        });
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn view_exposes_preferences_but_no_other_settings() {
        let state = State {
            prefs: json!({"auto":false,"private":"not-for-the-panel"}),
            ..Default::default()
        };
        assert_eq!(state.view()["auto"], false);
        assert_eq!(state.view()["current"], VERSION);
        assert!(!state.view().to_string().contains("not-for-the-panel"));
    }
}
