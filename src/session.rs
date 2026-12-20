// Optional import of an explicitly selected YouTube-only Netscape cookie file.
// No browser data stores, browser APIs or plaintext cache are used.
use crate::{data_dir, worker};
use serde_json::{json, Value};
use std::{
    fs, io,
    path::Path,
    time::{SystemTime, UNIX_EPOCH},
};
pub fn epoch() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default()
        .as_secs()
}
fn youtube(domain: &str) -> bool {
    let domain = domain.to_ascii_lowercase();
    domain == "youtube.com" || domain.ends_with(".youtube.com")
}
pub fn eligible(url: &str) -> bool {
    let Some(rest) = url.trim().strip_prefix("https://") else {
        return false;
    };
    let host = rest.split(['/', '?', '#']).next().unwrap_or("");
    host == "youtu.be" || youtube(host)
}
fn selected(text: &str, at: u64) -> Option<String> {
    let mut rows = text.trim_start_matches('\u{feff}').lines();
    if !matches!(
        rows.next(),
        Some("# Netscape HTTP Cookie File" | "# HTTP Cookie File")
    ) {
        return None;
    }
    let mut clean = String::from("# Netscape HTTP Cookie File\n");
    let mut count = 0;
    for row in rows {
        let row = row.strip_prefix("#HttpOnly_").unwrap_or(row);
        if row.starts_with('#') || row.trim().is_empty() {
            continue;
        }
        let v: Vec<_> = row.split('\t').collect();
        if v.len() != 7
            || !youtube(v[0])
            || !v[2].starts_with('/')
            || !v[0]
                .chars()
                .all(|c| c.is_ascii_alphanumeric() || matches!(c, '-' | '.'))
            || v[5].is_empty()
            || v[6].is_empty()
            || v.iter().any(|s| s.chars().any(char::is_control))
        {
            continue;
        }
        let exp = if v[4].is_empty() {
            0
        } else {
            v[4].parse::<u64>().ok()?
        };
        if exp > 0 && exp <= at {
            continue;
        }
        let sub = if v[0].starts_with('.') {
            "TRUE"
        } else {
            "FALSE"
        };
        clean.push_str(&format!(
            "{}\t{}\t{}\tTRUE\t{}\t{}\t{}\n",
            v[0], sub, v[2], exp, v[5], v[6]
        ));
        count += 1;
    }
    (count > 0).then_some(clean)
}
fn path() -> std::path::PathBuf {
    data_dir().join("youtube.dat")
}
pub fn clear() -> io::Result<()> {
    match fs::remove_file(path()) {
        Err(e) if e.kind() == io::ErrorKind::NotFound => Ok(()),
        r => r,
    }
}
pub fn days(cfg: &Value) -> u64 {
    cfg["keepDays"].as_u64().unwrap_or(7).clamp(1, 365)
}
pub fn import(p: &Path) -> io::Result<()> {
    let meta = p.metadata()?;
    if !meta.is_file() || meta.len() > 2_097_152 {
        return Err(io::ErrorKind::InvalidInput.into());
    }
    let at = epoch();
    let body = selected(&fs::read_to_string(p)?, at).ok_or(io::ErrorKind::InvalidData)?;
    let data = json!({"created":at,"body":body});
    let tmp = data_dir().join("youtube.new");
    fs::create_dir_all(data_dir())?;
    fs::write(&tmp, worker::protect(&serde_json::to_vec(&data)?, true)?)?;
    fs::rename(tmp, path())
}
fn load(cfg: &Value) -> Option<(u64, String)> {
    let bytes = fs::read(path()).ok()?;
    let data: Value = serde_json::from_slice(&worker::protect(&bytes, false).ok()?).ok()?;
    let expires = data["created"].as_u64()?.checked_add(86400 * days(cfg))?;
    let at = epoch();
    let filtered = selected(data["body"].as_str()?, at);
    if expires <= at || filtered.is_none() {
        let _ = clear();
        return None;
    }
    Some((expires, filtered?))
}
pub fn info(cfg: &Value) -> Value {
    json!({"kind":"session","expires":load(cfg).map(|x|x.0)})
}
pub fn attach(cfg: &mut Value) {
    if cfg["source"] == "url"
        && cfg["useSession"] == true
        && eligible(cfg["url"].as_str().unwrap_or(""))
    {
        if let Some((expires, body)) = load(cfg) {
            cfg["ytSession"] = json!(body);
            cfg["ytExpiry"] = json!(expires);
        }
    }
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn scoped_membership() {
        let demo="# Netscape HTTP Cookie File\n.youtube.com\tTRUE\t/\tTRUE\t0\ttest\tplaceholder\n.other.test\tTRUE\t/\tTRUE\t0\tunused\tother\n.youtube.com\tTRUE\t/\tTRUE\t50\told\tunused\n";
        let result = selected(demo, 100).unwrap();
        assert!(!result.contains("unused") && result.contains("placeholder"));
        assert!(eligible("https://www.youtube.com/watch?v=test"));
        assert!(!eligible("https://youtube.com.example.org/"));
        assert!(!eligible("http://www.youtube.com/"));
        assert!(selected("wrong", 0).is_none());
        assert_eq!(days(&json!({"keepDays":1111})), 365);
    }
}
