// Explicit Netscape import bound to one HTTPS host or YouTube.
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
fn checked_host(url: &str) -> Option<String> {
    let url = url.trim();
    if url.contains(['\\', '"']) || url.chars().any(|c| c.is_whitespace() || c.is_control()) {
        return None;
    }
    let host = url
        .strip_prefix("https://")?
        .split(['/', '?', '#'])
        .next()?
        .to_ascii_lowercase();
    if host.len() > 253
        || !host.contains('.')
        || host.split('.').any(|p| {
            p.is_empty()
                || p.len() > 63
                || p.starts_with('-')
                || p.ends_with('-')
                || !p.bytes().all(|c| c.is_ascii_alphanumeric() || c == b'-')
        })
    {
        return None;
    }
    Some(host)
}
pub fn eligible(url: &str) -> bool {
    checked_host(url).is_some_and(|host| host == "youtu.be" || youtube(&host))
}
fn scope(url: &str) -> Option<String> {
    let host = checked_host(url)?;
    Some(if host == "youtu.be" || youtube(&host) {
        "youtube.com".into()
    } else {
        host
    })
}
fn selected(text: &str, at: u64, host: &str) -> Option<String> {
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
            || !(if host == "youtube.com" {
                youtube(v[0])
            } else {
                v[0].trim_start_matches('.').eq_ignore_ascii_case(host)
            })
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
            if host == "youtube.com" { v[0] } else { host },
            if host == "youtube.com" { sub } else { "FALSE" },
            v[2],
            exp,
            v[5],
            v[6]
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
pub fn import_text(text: &str, url: &str) -> io::Result<String> {
    if text.len() > 2_097_152 {
        return Err(io::ErrorKind::InvalidInput.into());
    }
    let host = if url.is_empty() {
        "youtube.com".into()
    } else {
        scope(url).ok_or(io::ErrorKind::InvalidInput)?
    };
    let at = epoch();
    let body = selected(text, at, &host).ok_or(io::ErrorKind::InvalidData)?;
    let data = json!({"created":at,"body":body,"host":host});
    let tmp = data_dir().join("youtube.new");
    fs::create_dir_all(data_dir())?;
    fs::write(&tmp, worker::protect(&serde_json::to_vec(&data)?, true)?)?;
    fs::rename(tmp, path())?;
    Ok(host)
}
pub fn import(p: &Path, url: &str) -> io::Result<()> {
    let meta = p.metadata()?;
    if !meta.is_file() || meta.len() > 2_097_152 {
        return Err(io::ErrorKind::InvalidInput.into());
    }
    import_text(&fs::read_to_string(p)?, url).map(|_| ())
}
fn load(cfg: &Value) -> Option<(u64, String, String)> {
    let bytes = fs::read(path()).ok()?;
    let data: Value = serde_json::from_slice(&worker::protect(&bytes, false).ok()?).ok()?;
    let expires = data["created"].as_u64()?.checked_add(86400 * days(cfg))?;
    let at = epoch();
    let host = data["host"].as_str().unwrap_or("youtube.com");
    let filtered = selected(data["body"].as_str()?, at, host);
    if expires <= at || filtered.is_none() {
        let _ = clear();
        return None;
    }
    Some((expires, filtered?, host.into()))
}
pub fn info(cfg: &Value) -> Value {
    let state = load(cfg);
    json!({"kind":"session","expires":state.as_ref().map(|x|x.0),"host":state.map(|x|x.2)})
}
pub fn attach(cfg: &mut Value) {
    if cfg["source"] == "url"
        && cfg["useSession"] == true
        && scope(cfg["url"].as_str().unwrap_or("")).is_some()
    {
        if let Some((expires, body, host)) = load(cfg) {
            if scope(cfg["url"].as_str().unwrap_or("")).as_deref() != Some(&host) {
                return;
            }
            cfg["sessionHost"] = json!(host);
            cfg["ytSession"] = json!(body);
            cfg["ytExpiry"] = json!(expires);
        }
    }
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn explicit_session_host() {
        let rows="# Netscape HTTP Cookie File\n.chat.test\tTRUE\t/\tTRUE\t0\ttest\taccepted\n.other.test\tTRUE\t/\tTRUE\t0\tprivate\n";
        let host = scope("https://chat.test/path").unwrap();
        let filtered = selected(rows, 0, &host).unwrap();
        assert!(!filtered.contains("private"));
        assert!(filtered.contains("chat.test\tFALSE"));
        assert!(scope("https://chat.test@elsewhere.com").is_none());
        assert!(scope("http://chat.test").is_none());
    }
    #[test]
    fn scoped_membership() {
        assert!(!eligible("https://user@www.youtube.com/"));
        assert!(!eligible("https://.youtube.com/"));
        assert!(eligible("https://WWW.YouTube.com/watch"));
        let demo="# Netscape HTTP Cookie File\n.youtube.com\tTRUE\t/\tTRUE\t0\ttest\tplaceholder\n.other.test\tTRUE\t/\tTRUE\t0\tunused\tother\n.youtube.com\tTRUE\t/\tTRUE\t50\told\tunused\n";
        let result = selected(demo, 100, "youtube.com").unwrap();
        assert!(!result.contains("unused") && result.contains("placeholder"));
        assert!(eligible("https://www.youtube.com/watch?v=test"));
        assert!(!eligible("https://youtube.com.example.org/"));
        assert!(!eligible("http://www.youtube.com/"));
        assert!(selected("wrong", 0, "youtube.com").is_none());
        assert_eq!(days(&json!({"keepDays":1111})), 365);
    }
}
