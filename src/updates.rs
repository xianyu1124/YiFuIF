use crate::{data_dir, installer, journal, worker, App, Bus};
use serde_json::{json, Value};
use std::{
    fs,
    io::{self, BufRead, BufReader, Read, Write},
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
    pub(super) busy: bool,
    phase: Value,
    pub(super) restarting: bool,
    checked: Option<Instant>,
    previous: Value,
    pruning: bool,
    maintenance: Option<Instant>,
    auto_check: bool,
}

fn execute(config: Value, bus: &Bus) -> io::Result<Value> {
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
    let stdout = child.stdout.take().ok_or(io::ErrorKind::BrokenPipe)?;
    let mut result = Value::Null;
    let read = (|| -> io::Result<()> {
        for line in BufReader::new(stdout.take(256 * 1024)).lines() {
            let item: Value = serde_json::from_str(&line?)?;
            if item["phase"].is_string() {
                bus.send(EVENT, item);
            } else {
                result = item;
            }
        }
        Ok(())
    })();
    if read.is_err() {
        let _ = child.kill();
    }
    let status = child.wait()?;
    if !status.success() || !result["state"].is_string() {
        return Err(io::ErrorKind::InvalidData.into());
    }
    read?;
    Ok(result)
}

fn prepare(mut config: Value, bus: &Bus) -> Value {
    if !config["snapshot"].is_string() {
        bus.send(EVENT, json!({"phase":"backup"}));
        let backup_cfg = config
            .as_object_mut()
            .and_then(|m| m.remove("_backupCfg"))
            .unwrap_or_else(|| json!({}));
        match journal::backup_before_update(&backup_cfg, VERSION) {
            Ok(_) => {
                journal::log("INFO", "更新前数据快照已保存");
            }
            Err(_) => return json!({"state":"backupFailed"}),
        }
    }
    let preparing = match installer::begin(config["snapshot"].is_string()) {
        Ok(guard) => guard,
        Err(e) if e.kind() == io::ErrorKind::InvalidData => return json!({"state":"localConflict"}),
        Err(_) => return json!({"state":"storage"}),
    };
    let tag = config["tag"].as_str().unwrap_or_default().to_string();
    let mut answer = if let Some(expected) = config["snapshot"].as_str() {
        match installer::prepare_previous(config["days"].as_u64().unwrap_or(7), expected) {
            Ok((version, seal)) if version == tag => {
                json!({"state":"staged","manifest":seal,"tag":tag})
            }
            Err(e)
                if matches!(
                    e.kind(),
                    io::ErrorKind::StorageFull | io::ErrorKind::PermissionDenied
                ) =>
            {
                json!({"state":"storage"})
            }
            _ => json!({"state":"noBackup"}),
        }
    } else {
        execute(config, bus).unwrap_or_else(|_| json!({"state":"runtime"}))
    };
    if answer["state"] == "staged" && answer["tag"] == tag {
        bus.send(EVENT, json!({"phase":"inspect"}));
        if let Some(seal) = answer["manifest"]
            .as_str()
            .filter(|s| s.len() == 64 && s.bytes().all(|c| c.is_ascii_hexdigit()))
        {
            if installer::launch(seal, &tag).is_ok() {
                return answer;
            }
        }
        answer = json!({"state":"inspectFailed"});
    }
    drop(preparing);
    installer::discard();
    answer
}

fn channel(prefs: &Value) -> &'static str {
    if prefs["channel"] == "beta" {
        "beta"
    } else {
        "stable"
    }
}
fn retention(prefs: &Value) -> u64 {
    prefs["retentionDays"]
        .as_u64()
        .filter(|n| (1..=365).contains(n))
        .unwrap_or(7)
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
            previous: installer::previous(retention(&prefs)),
            prefs,
            result: if installer::is_rollback() {
                json!({"state":"rollback"})
            } else {
                Value::Null
            },
            ..Default::default()
        }
    }
    pub(super) fn trial_pending(&self) -> bool {
        installer::in_trial() && self.result.is_null()
    }
    fn save(&mut self, prefs: Value) -> io::Result<()> {
        installer::atomic_new(
            &data_dir().join("updates.dat"),
            &worker::protect(&serde_json::to_vec(&prefs)?, true)?,
        )?;
        self.prefs = prefs;
        Ok(())
    }
    fn view(&self) -> Value {
        json!({"kind":"updates","current":VERSION,"auto":self.prefs["auto"]!=false,
            "autoInstall":self.prefs["autoInstall"]==true,"channel":channel(&self.prefs),
            "result":self.result,"previous":self.previous,"retentionDays":retention(&self.prefs),
            "dismissed":self.prefs["seen"],"busy":self.busy,"progress":self.phase})
    }
}

impl App {
    fn update_blocked(&self) -> bool {
        self.job.is_some()
            || self.model_task_active()
            || self.backing_up
            || self.exporting
            || self.migration.is_some()
    }
    pub fn update_result(&mut self, mut result: Value) {
        if result["maintenance"].is_boolean() {
            self.updates.pruning = false;
            if result["maintenance"] == false {
                self.log("WARN", "上一个版本未清理，请检查备份完整性和磁盘权限");
            }
            self.updates.previous = installer::previous(retention(&self.updates.prefs));
            self.post(self.updates.view());
            return;
        }
        if result["phase"].is_string() {
            self.updates.phase = result;
            self.post(self.updates.view());
            return;
        }
        if result["state"] == "staged" {
            unsafe { self.flush() };
            if self.update_blocked() || installer::overlaps_user_data(&self.cfg) {
                installer::cancel();
                result = json!({"state":"inUse"})
            } else if self.dirty
                || installer::allow(result["manifest"].as_str().unwrap_or_default()).is_err()
            {
                installer::cancel();
                result = json!({"state":"storage"})
            } else {
                self.updates.restarting = true;
                self.updates.phase = json!({"phase":"restart"});
                self.post(self.updates.view());
                self.book.close();
                self.log("INFO", "更新已校验，即将重启");
                unsafe {
                    windows_sys::Win32::UI::WindowsAndMessaging::PostMessageW(
                        self.h,
                        crate::WAKE,
                        crate::QUIT,
                        0,
                    );
                }
                return;
            }
        }
        self.updates.busy = false;
        self.updates.phase = Value::Null;
        if matches!(
            result["state"].as_str(),
            Some(
                "invalid"
                    | "localConflict"
                    | "inspectFailed"
                    | "signature"
                    | "noBackup"
                    | "backupFailed"
                    | "recoveryPending"
                    | "offline"
                    | "storage"
                    | "runtime"
                    | "changed"
                    | "inUse"
                    | "access"
            )
        ) {
            self.log("WARN", &format!("更新未完成 · {}", result["state"]));
        }
        let auto_checked = std::mem::take(&mut self.updates.auto_check);
        let outcome = match result["state"].as_str() {
            Some("installed") => Some(("INFO", "更新成功，软件已重新启动")),
            Some("reverted") => Some(("INFO", "手动回滚完成，软件已重新启动")),
            Some("recoveryPending") => Some(("WARN", "请关闭程序后重新启动以完成恢复")),
            _ => None,
        };
        if outcome.is_some() || result["state"] == "noBackup" {
            self.updates.previous = installer::previous(retention(&self.updates.prefs));
            self.updates.checked = Some(Instant::now());
        }
        self.updates.result = result;
        self.post(self.updates.view());
        if let Some((level, message)) = outcome {
            self.log(level, message);
            self.post(json!({"kind":"updateOutcome"}))
        } else if auto_checked
            && self.updates.result["state"] == "available"
            && self.updates.prefs["auto"] != false
            && self.updates.prefs["autoInstall"] == true
            && !self.update_blocked()
            && !self.updates.pruning
            && !installer::overlaps_user_data(&self.cfg)
        {
            self.log("INFO", "检测到新版本，自动备份并开始自动更新");
            self.update_action(&json!({"action":"install"}));
        }
    }
    pub fn update_on_ready(&mut self) {
        self.update_action(&json!({"action":"view"}));
        if installer::in_trial() && self.updates.result.is_null() {
            self.updates.busy = true;
            self.updates.phase = json!({"phase":"startup"});
            self.post(self.updates.view());
            self.post(json!({"kind":"updateTrial"}));
        } else if self.updates.result["state"] == "rollback" {
            self.updates.checked = Some(Instant::now());
            self.log("WARN", "更新失败，已自动恢复之前的程序文件");
            self.post(json!({"kind":"updateOutcome"}));
        } else {
            self.poll_updates();
        }
    }
    fn maintain_previous(&mut self) {
        let days = retention(&self.updates.prefs);
        self.updates.maintenance = Some(Instant::now());
        self.updates.previous = installer::previous(days);
        if self.updates.previous["expired"] == true
            && !self.updates.pruning
            && !installer::overlaps_user_data(&self.cfg)
        {
            self.updates.pruning = true;
            let bus = self.bus.clone();
            std::thread::spawn(move || {
                bus.send(
                    EVENT,
                    json!({"maintenance":installer::expire(days).is_ok()}),
                );
            });
        }
        self.post(self.updates.view());
    }
    pub fn poll_updates(&mut self) {
        if self.migration.is_some() {
            return;
        }
        if !cfg!(test)
            && !self.updates.busy
            && self
                .updates
                .maintenance
                .is_none_or(|t| t.elapsed() >= Duration::from_secs(60))
        {
            self.maintain_previous();
        }
        if !cfg!(test)
            && self.updates.prefs["auto"] != false
            && !self.updates.busy
            && self
                .updates
                .checked
                .is_none_or(|when| when.elapsed() >= Duration::from_secs(6 * 3600))
        {
            self.updates.auto_check = true;
            self.update_action(&json!({"action":"check"}));
        }
    }
    pub fn update_action(&mut self, msg: &Value) {
        let action = msg["action"].as_str().unwrap_or("");
        if action == "healthy" && installer::in_trial() {
            installer::acknowledge(self.bus.clone());
            return;
        }
        if action == "view" {
            self.post(self.updates.view());
            return;
        }
        if self.updates.busy {
            if action == "channel" {
                self.post(self.updates.view());
            }
            return;
        }
        let mut prefs = self.updates.prefs.clone();
        let mut config = json!({"current":VERSION,"channel":channel(&prefs),"proxyMode":self.cfg["proxyMode"],
            "proxy":self.cfg["proxy"],"folder":data_dir().join("Updates")});
        match action {
            "check" => {}
            "channel" => {
                let Some(next @ ("stable" | "beta")) = msg["channel"].as_str() else {
                    self.post(self.updates.view());
                    return;
                };
                if next == channel(&prefs) {
                    self.post(self.updates.view());
                    return;
                }
                prefs["channel"] = json!(next);
                prefs["seen"] = Value::Null;
                if self.updates.save(prefs).is_err() {
                    self.update_result(json!({"state":"storage"}));
                    return;
                }
                self.updates.auto_check = false;
                self.updates.result = Value::Null;
                self.updates.checked = None;
                if self.updates.prefs["auto"] == false {
                    self.post(self.updates.view());
                    return;
                }
                // Refresh the selection without treating this as a scheduled install.
                config["channel"] = json!(next);
            }
            "retention" => {
                let Some(days) = msg["days"].as_u64().filter(|v| (1..=365).contains(v)) else {
                    self.post(self.updates.view());
                    return;
                };
                if self.updates.pruning {
                    self.post(self.updates.view());
                    return;
                }
                let previous = installer::previous(days);
                if previous["expired"] == true && previous["id"] != msg["confirm"] {
                    self.post(self.updates.view());
                    self.post(json!({"kind":"confirmExpiry","days":days,"id":previous["id"]}));
                    return;
                }
                prefs["retentionDays"] = json!(days);
                if self.updates.save(prefs).is_err() {
                    self.update_result(json!({"state":"storage"}));
                    return;
                }
                self.maintain_previous();
                return;
            }
            "rollback" | "install" | "download"
                if action == "rollback" || self.updates.result["state"] == "available" =>
            {
                if action != "rollback"
                    && channel(&prefs) != "beta"
                    && self.updates.result["tag"]
                        .as_str()
                        .is_some_and(|s| s.contains('-'))
                {
                    self.update_result(json!({"state":"changed"}));
                    return;
                }
                if action != "download" {
                    if self.updates.pruning {
                        self.post(json!({"kind":"updateBlocked","reason":"noBackup"}));
                        return;
                    }
                    if action == "rollback" {
                        let days = retention(&prefs);
                        let previous = installer::previous(days);
                        if !previous["id"].is_string()
                            || previous["id"] != msg["id"]
                            || previous["expired"] != false
                        {
                            self.update_result(json!({"state":"noBackup"}));
                            return;
                        }
                        config["snapshot"] = previous["id"].clone();
                        config["tag"] = previous["tag"].clone();
                        config["days"] = json!(days);
                    }
                    if installer::overlaps_user_data(&self.cfg) {
                        self.post(json!({"kind":"updateBlocked","reason":"overlap"}));
                        return;
                    }
                    if self.update_blocked() {
                        self.post(json!({"kind":"updateBlocked"}));
                        return;
                    }
                    unsafe { self.flush() };
                    if self.dirty {
                        self.update_result(json!({"state":"storage"}));
                        return;
                    }
                    config["install"] = json!(true);
                    if action == "install" {
                        let p = journal::paths(&self.cfg);
                        config["_backupCfg"] =
                            json!({"recordDir": p["records"], "backupDir": p["backups"]});
                    }
                }
                if action != "rollback" {
                    config["wanted"] = self.updates.result["digest"].clone();
                    config["tag"] = self.updates.result["tag"].clone();
                }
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
            "auto" | "autoInstall" | "dismiss" => {
                match action {
                    "auto" if msg["enabled"].is_boolean() => {
                        prefs["auto"] = msg["enabled"].clone();
                        if msg["enabled"] == false {
                            prefs["autoInstall"] = json!(false);
                        }
                    }
                    "autoInstall" if msg["enabled"].is_boolean() => {
                        prefs["autoInstall"] = msg["enabled"].clone();
                        if msg["enabled"] == true {
                            prefs["auto"] = json!(true);
                        }
                    }
                    "dismiss" => prefs["seen"] = self.updates.result["tag"].clone(),
                    _ => return,
                }
                if self.updates.save(prefs).is_err() {
                    self.update_result(json!({"state":"storage"}));
                    return;
                }
                if (action != "auto" && action != "autoInstall") || msg["enabled"] != true {
                    self.post(self.updates.view());
                    return;
                }
                if action == "autoInstall" {
                    self.updates.auto_check = true;
                }
            }
            _ => return,
        }
        self.updates.checked = Some(Instant::now());
        self.updates.busy = true;
        self.updates.phase = json!({"phase":action});
        self.post(self.updates.view());
        let bus = self.bus.clone();
        std::thread::spawn(move || {
            let answer = if config["install"] == true {
                prepare(config, &bus)
            } else {
                execute(config, &bus).unwrap_or_else(|_| json!({"state":"runtime"}))
            };
            bus.send(EVENT, answer);
        });
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn retention_bounds() {
        for days in [
            json!(-1),
            json!(0),
            json!(366),
            json!(null),
            json!("7"),
            json!(1.5),
        ] {
            assert_eq!(retention(&json!({"retentionDays":days})), 7);
        }
        for days in [1, 14, 365] {
            assert_eq!(retention(&json!({"retentionDays":days})), days);
        }
    }
    #[test]
    fn automatic_install_requires_explicit_consent() {
        let mut state = State::default();
        assert_eq!(state.view()["autoInstall"], false);
        state.prefs = json!({"auto":true});
        assert_eq!(state.view()["autoInstall"], false);
        state.prefs["autoInstall"] = json!(true);
        assert_eq!(state.view()["autoInstall"], true);
    }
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
