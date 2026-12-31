//! OBS browser source. Loopback stays available when optional LAN sharing is stopped.
#[path = "obs_lan.rs"]
mod lan;
use serde_json::{json, Value};
use std::{
    collections::VecDeque,
    io::{BufRead, BufReader, Read, Write},
    net::{SocketAddr, TcpListener, TcpStream},
    sync::{
        atomic::{AtomicBool, Ordering},
        mpsc::{self, SyncSender},
        Arc, Mutex,
    },
    thread,
    time::{Duration, Instant},
};

const MAX_RECENT: usize = 10;
const MAX_CLIENTS: usize = 16;

struct Shared {
    style: Value,
    lines: VecDeque<Value>,
    pending: VecDeque<Value>,
    clients: Vec<(std::sync::Weak<AtomicBool>, SyncSender<String>)>,
}

impl Shared {
    fn snapshot(&self) -> Value {
        json!({
            "style": self.style,
            "lines": self.lines,
            "draft": self.pending.back(),
            "pending": self.pending,
        })
    }

    fn broadcast(&mut self, event: &str, payload: &Value) {
        let frame = format!("event: {event}\ndata: {payload}\n\n");
        self.clients
            .retain(|(_, tx)| tx.try_send(frame.clone()).is_ok());
    }
}

pub struct ObsServer {
    port: u16,
    running: Arc<AtomicBool>,
    shared: Arc<Mutex<Shared>>,
    addr: SocketAddr,
    lan: Option<LanListener>,
}

struct LanListener {
    network: lan::Network,
    running: Arc<AtomicBool>,
    thread: thread::JoinHandle<()>,
    key: Arc<str>,
}

impl ObsServer {
    fn stop_lan(&mut self) {
        if let Some(lan) = self.lan.take() {
            lan.running.store(false, Ordering::Release);
            lan.thread.thread().unpark();
            if let Ok(mut s) = self.shared.lock() {
                s.clients.retain(|(owner, _)| {
                    owner
                        .upgrade()
                        .is_some_and(|flag| flag.load(Ordering::Acquire))
                });
            }
            let _ = lan.thread.join();
        }
    }

    fn share(&mut self, network: lan::Network, key: Arc<str>) -> std::io::Result<()> {
        let listener = TcpListener::bind((network.ip, self.port))?;
        listener.set_nonblocking(true)?;
        let running = Arc::new(AtomicBool::new(true));
        let flag = running.clone();
        let state = self.shared.clone();
        let access = key.clone();
        // Only the optional LAN socket polls. It can be stopped even when
        // its adapter has disappeared and a wake-up connection would fail.
        let thread = thread::Builder::new().spawn(move || {
            while flag.load(Ordering::Acquire) {
                match listener.accept() {
                    Ok((stream, peer))
                        if network.allows(peer.ip())
                            && Arc::strong_count(&flag) < MAX_CLIENTS + 2 + 4 =>
                    {
                        let (s, f, k) = (state.clone(), flag.clone(), access.clone());
                        let _ = thread::Builder::new()
                            .spawn(move || handle_client(stream, s, f, Some(k)));
                    }
                    Ok(_) => (),
                    Err(_) => thread::park_timeout(Duration::from_millis(125)),
                }
            }
        })?;
        self.lan = Some(LanListener {
            network,
            running,
            thread,
            key,
        });
        Ok(())
    }

    pub fn lan_status(&self) -> Value {
        if let Some(lan) = &self.lan {
            json!({"ip":lan.network.ip, "url":format!("http://{}:{}/s/{}/overlay",lan.network.ip,self.port,lan.key)})
        } else {
            Value::Null
        }
    }

    pub fn lan_action(&mut self, msg: &Value) -> Value {
        let networks = lan::networks();
        let mut error = "";
        let action = msg["action"].as_str().unwrap_or("");
        if self
            .lan
            .as_ref()
            .is_some_and(|l| !networks.contains(&l.network))
        {
            self.stop_lan();
            error = "address";
        }
        match action {
            "stop" => self.stop_lan(),
            "start" | "renew" => {
                self.stop_lan();
                if let Some(net) = networks.iter().find(|n| msg["ip"] == n.ip.to_string()) {
                    let path = crate::data_dir().join("obs-link.dat");
                    error = match lan::link_key(&path, action == "renew") {
                        Ok(key) if self.share(*net, Arc::from(key.as_str())).is_ok() => "",
                        Ok(_) => "bind",
                        Err(_) => "key",
                    };
                } else {
                    error = "address"
                }
            }
            _ => (),
        }
        json!({"kind":"obsLan","lan":self.lan_status(),"error":error,
               "addresses":networks.iter().map(|n|n.ip).collect::<Vec<_>>()})
    }
}

pub fn style_snapshot(cfg: &Value) -> Value {
    json!({
        "bg": cfg["bg"].as_str().unwrap_or("#e5e7eb"),
        "obsBg": cfg["obsBg"].as_str().unwrap_or("transparent"),
        "opacity": cfg["opacity"].as_i64().unwrap_or(76),
        "colorA": cfg["colorA"].as_str().unwrap_or("#ffffff"),
        "readingMode": cfg["readingMode"].as_str().unwrap_or("off"),
        "readingSize": crate::settings::reading_size(cfg),
        "readingColor": cfg["readingColor"].as_str().unwrap_or(""),
        "colorB": cfg["colorB"].as_str().unwrap_or("#9bd6ff"),
        "sizeA": cfg["sizeA"].as_i64().unwrap_or(24),
        "sizeB": cfg["sizeB"].as_i64().unwrap_or(32),
        "boldA": cfg["boldA"].as_bool().unwrap_or(false),
        "boldB": cfg["boldB"].as_bool().unwrap_or(true),
        "fontA": cfg["fontA"].as_str().unwrap_or("Microsoft YaHei UI"),
        "fontB": cfg["fontB"].as_str().unwrap_or("Microsoft YaHei UI"),
        "alignA": cfg["alignA"].as_str().unwrap_or("center"),
        "alignB": cfg["alignB"].as_str().unwrap_or("center"),
        "pairs": cfg["pairs"].as_u64().unwrap_or(2).clamp(1, 10),
        "motion": if cfg["lessMotion"] == true { "off" } else { cfg["motion"].as_str().unwrap_or("fade") },
        "motionMs": cfg["motionMs"].as_u64().unwrap_or(500).clamp(120, 1200),
        "showLatency": cfg["showLatency"].as_bool().unwrap_or(false),
        "translationOnly": cfg["translationOnly"] == true && cfg["service"] != "off",
        "sourceOnly": cfg["sourceOnly"] == true && !(cfg["translationOnly"] == true && cfg["service"] != "off"),
        "uiLanguage": cfg["uiLanguage"].as_str().unwrap_or("zh"),
    })
}

impl ObsServer {
    pub fn start(port: u16, cfg: &Value) -> Result<Self, String> {
        let listener = TcpListener::bind(("127.0.0.1", port))
            .map_err(|e| format!("端口 {port} 已被占用或不可用：{e}"))?;
        let addr = listener
            .local_addr()
            .map_err(|e| format!("无法获取本地监听地址：{e}"))?;
        // Drop wakes this blocking accept with a loopback connection.
        let actual_port = addr.port();
        let running = Arc::new(AtomicBool::new(true));
        let shared = Arc::new(Mutex::new(Shared {
            style: style_snapshot(cfg),
            lines: VecDeque::with_capacity(MAX_RECENT),
            pending: VecDeque::with_capacity(MAX_RECENT),
            clients: Vec::new(),
        }));
        let flag = running.clone();
        let state = shared.clone();
        thread::spawn(move || {
            while flag.load(Ordering::Acquire) {
                match listener.accept() {
                    Ok((stream, _)) => {
                        if !flag.load(Ordering::Acquire) {
                            break;
                        }
                        // Each request holds one flag reference until it exits.
                        // Reserve a few slots for overlay reloads and /state.json.
                        if Arc::strong_count(&flag) >= MAX_CLIENTS + 2 + 8 {
                            continue;
                        }
                        let s = state.clone();
                        let f = flag.clone();
                        let _ =
                            thread::Builder::new().spawn(move || handle_client(stream, s, f, None));
                    }
                    Err(_) => {
                        if !flag.load(Ordering::Acquire) {
                            break;
                        }
                        thread::sleep(Duration::from_millis(120));
                    }
                }
            }
        });
        Ok(Self {
            port: actual_port,
            running,
            shared,
            addr,
            lan: None,
        })
    }

    pub fn port(&self) -> u16 {
        self.port
    }

    pub fn url(&self) -> String {
        format!("http://127.0.0.1:{}/overlay", self.port)
    }

    pub fn update_style(&self, cfg: &Value) {
        if let Ok(mut s) = self.shared.lock() {
            let next = style_snapshot(cfg);
            if s.style != next {
                s.style = next.clone();
                s.broadcast("style", &next);
            }
        }
    }

    pub fn push_partial(&self, msg: &Value) {
        if let Ok(mut s) = self.shared.lock() {
            let existing = s.pending.iter().position(|row| row["seq"] == msg["seq"]);
            if msg["discard"] == true {
                if let Some(i) = existing {
                    s.pending.remove(i);
                    s.broadcast("discard", &msg["seq"]);
                }
                return;
            }
            let payload = json!({
                "seq": msg["seq"],
                "a": msg["a"].as_str().unwrap_or(""),
                "b": msg["b"].as_str().unwrap_or(""),
                "singleLyric": msg["singleLyric"] == true,
                "lyric": msg["lyric"] == true,
                "stableChars": msg["stableChars"],
                "reading": msg["reading"],
                "speaker": msg["speaker"],
                "latencyMs": msg["latencyMs"],
                "draft": msg["draft"] == true,
            });
            if let Some(i) = existing {
                s.pending[i] = payload.clone();
            } else {
                if s.pending.len() >= MAX_RECENT {
                    s.pending.pop_front();
                }
                s.pending.push_back(payload.clone());
            }
            s.broadcast("partial", &payload);
        }
    }

    pub fn push_caption(&self, msg: &Value) {
        if let Ok(mut s) = self.shared.lock() {
            s.pending.retain(|row| row["seq"] != msg["seq"]);
            let row = json!({
                "seq": msg["seq"],
                "a": msg["a"].as_str().unwrap_or(""),
                "b": msg["b"].as_str().unwrap_or(""),
                "singleLyric": msg["singleLyric"] == true,
                "lyric": msg["lyric"] == true,
                "reading": msg["reading"],
                "speaker": msg["speaker"],
                "latencyMs": msg["latencyMs"],
                "start": msg["start"],
                "end": msg["end"],
            });
            if s.lines.len() >= MAX_RECENT {
                s.lines.pop_front();
            }
            s.lines.push_back(row.clone());
            s.broadcast("caption", &row);
        }
    }

    pub fn clear(&self) {
        if let Ok(mut s) = self.shared.lock() {
            s.lines.clear();
            s.pending.clear();
            s.broadcast("clear", &json!({}));
        }
    }
}

impl Drop for ObsServer {
    fn drop(&mut self) {
        self.stop_lan();
        self.running.store(false, Ordering::Release);
        if let Ok(mut s) = self.shared.lock() {
            s.clients.clear();
        }
        let _ = TcpStream::connect_timeout(&self.addr, Duration::from_millis(80));
    }
}

fn handle_client(
    mut stream: TcpStream,
    shared: Arc<Mutex<Shared>>,
    running: Arc<AtomicBool>,
    access: Option<Arc<str>>,
) {
    let _ = stream.set_nonblocking(false);
    let _ = stream.set_read_timeout(Some(Duration::from_secs(4)));
    let _ = stream.set_write_timeout(Some(Duration::from_secs(4)));
    let mut request_line = String::new();
    {
        // Bound both the header count and the total number of bytes read.
        let mut reader = BufReader::new((&stream).take(16 * 1024));
        let Ok(addr) = stream.local_addr() else {
            return;
        };
        let expected_host = addr.to_string();
        let expected_origin = format!("http://{expected_host}");
        if reader.read_line(&mut request_line).is_err() || !request_line.ends_with('\n') {
            return;
        }
        let mut valid_host = false;
        let mut complete = false;
        let deadline = Instant::now() + Duration::from_secs(4);
        for _ in 0..64 {
            if Instant::now() >= deadline {
                return;
            }
            let mut hdr = String::new();
            match reader.read_line(&mut hdr) {
                Ok(0) | Err(_) => return,
                Ok(_) if hdr == "\r\n" || hdr == "\n" => {
                    complete = true;
                    break;
                }
                Ok(_) => {}
            }
            let Some((key, value)) = hdr.split_once(':') else {
                return;
            };
            let value = value.trim();
            match key.to_ascii_lowercase().as_str() {
                "host" if !valid_host && value == expected_host => valid_host = true,
                "host" => return,
                "origin" if value != expected_origin => return,
                "sec-fetch-site" if !matches!(value, "none" | "same-origin") => return,
                _ => {}
            }
        }
        if !valid_host || !complete || !running.load(Ordering::Acquire) {
            return;
        }
    }
    let mut parts = request_line.split_whitespace();
    let method = parts.next().unwrap_or("");
    let raw_target = parts.next().unwrap_or("/");
    if method != "GET" && method != "HEAD" {
        let _ = write_response(
            &mut stream,
            "405 Method Not Allowed",
            "text/plain",
            b"Method Not Allowed",
            method == "HEAD",
        );
        return;
    }
    let path = raw_target.split('?').next().unwrap_or("/");
    // Require the key for the HTML and the event stream. No bare LAN
    // endpoints, directory traversal, redirects, or alternate state API.
    let path = if let Some(key) = access {
        let route = path.strip_prefix("/s/").and_then(|x| x.split_once('/'));
        match route {
            Some((token, "overlay")) if token == key.as_ref() => "/overlay",
            Some((token, "events")) if token == key.as_ref() => "/events",
            _ => "",
        }
    } else {
        path
    };
    match path {
        "/" | "/overlay" => {
            let _ = write_response(
                &mut stream,
                "200 OK",
                "text/html; charset=utf-8",
                OVERLAY_HTML.as_bytes(),
                method == "HEAD",
            );
        }
        "/state.json" => {
            let body = shared
                .lock()
                .map(|s| s.snapshot().to_string())
                .unwrap_or_else(|_| "{}".into());
            let _ = write_response(
                &mut stream,
                "200 OK",
                "application/json; charset=utf-8",
                body.as_bytes(),
                method == "HEAD",
            );
        }
        "/events" => {
            if method == "HEAD" {
                let _ = write_response(
                    &mut stream,
                    "200 OK",
                    "text/event-stream; charset=utf-8",
                    b"",
                    true,
                );
                return;
            }
            stream_events(stream, shared, running);
        }
        _ => {
            let _ = write_response(
                &mut stream,
                "404 Not Found",
                "text/plain; charset=utf-8",
                b"Not Found",
                method == "HEAD",
            );
        }
    }
}

fn write_response(
    stream: &mut TcpStream,
    status: &str,
    content_type: &str,
    body: &[u8],
    head_only: bool,
) -> std::io::Result<()> {
    let header = format!(
        "HTTP/1.1 {status}\r\nContent-Type: {content_type}\r\nContent-Length: {}\r\nCache-Control: no-store\r\nReferrer-Policy: no-referrer\r\nX-Content-Type-Options: nosniff\r\nCross-Origin-Resource-Policy: same-origin\r\nContent-Security-Policy: default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'\r\nConnection: close\r\n\r\n",
        body.len()
    );
    stream.write_all(header.as_bytes())?;
    if !head_only {
        stream.write_all(body)?;
    }
    stream.flush()
}

fn stream_events(mut stream: TcpStream, shared: Arc<Mutex<Shared>>, running: Arc<AtomicBool>) {
    let (tx, rx) = mpsc::sync_channel::<String>(32);
    let init_payload = {
        let Ok(mut s) = shared.lock() else { return };
        if !running.load(Ordering::Acquire) {
            return;
        }
        if s.clients.len() >= MAX_CLIENTS {
            let Some(index) = s
                .clients
                .iter()
                .position(|(owner, _)| owner.ptr_eq(&Arc::downgrade(&running)))
            else {
                return;
            };
            s.clients.remove(index);
        }
        s.clients.push((Arc::downgrade(&running), tx));
        s.snapshot()
    };
    let head = concat!(
        "HTTP/1.1 200 OK\r\n",
        "Content-Type: text/event-stream; charset=utf-8\r\n",
        "Cache-Control: no-cache\r\n",
        "Connection: keep-alive\r\n",
        "Cross-Origin-Resource-Policy: same-origin\r\n",
        "X-Accel-Buffering: no\r\n\r\n"
    );
    if stream.write_all(head.as_bytes()).is_err() {
        return;
    }
    let init_frame = format!("event: init\ndata: {init_payload}\n\n");
    if stream.write_all(init_frame.as_bytes()).is_err() || stream.flush().is_err() {
        return;
    }
    while running.load(Ordering::Acquire) {
        match rx.recv_timeout(Duration::from_secs(15)) {
            Ok(frame) => {
                if stream.write_all(frame.as_bytes()).is_err() || stream.flush().is_err() {
                    break;
                }
            }
            Err(mpsc::RecvTimeoutError::Timeout) => {
                if stream.write_all(b": keepalive\n\n").is_err() || stream.flush().is_err() {
                    break;
                }
            }
            Err(mpsc::RecvTimeoutError::Disconnected) => break,
        }
    }
}

const OVERLAY_HTML: &str = r##"<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>YiFuIF OBS Caption Overlay</title>
<style>
*{box-sizing:border-box}
html,body{margin:0;padding:0;width:100%;height:100%;background:transparent!important;overflow:hidden;font-family:"Microsoft YaHei UI","Segoe UI","Yu Gothic UI",sans-serif}
.yifu-stage{position:fixed;inset:0;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;padding:18px 28px;pointer-events:none;transition:opacity .45s ease}
.yifu-stage.is-idle{opacity:0}
.yifu-box{width:100%;max-width:100%;display:flex;flex-direction:column;gap:8px;border-radius:14px;padding:10px 18px;transition:background-color .2s ease}
.yifu-box.bg-transparent{background:transparent!important;padding:4px 8px}
.yifu-box.bg-dark{background:rgba(9,21,30,.78);backdrop-filter:blur(8px)}
.yifu-box.bg-light{background:rgba(245,248,252,.84);backdrop-filter:blur(8px)}
.yifu-box{flex:none}
.yifu-pair{display:grid;grid-template-columns:minmax(0,1fr);row-gap:3px;min-width:0;flex:none}
.yifu-meta{display:flex;align-items:center;gap:7px;flex-wrap:wrap;align-self:center}
.yifu-pair.has-meta{grid-template-columns:min(126px,26%) minmax(0,1fr);column-gap:8px}
.has-meta .yifu-source,.has-meta .yifu-translation{grid-column:2}
.yifu-box.dense{gap:6px}
.dense .yifu-pair{row-gap:1px}
.dense .yifu-source,.dense .yifu-translation{line-height:1.25}
@media(max-width:520px){
 .yifu-stage{padding-inline:8px}
 .yifu-pair.has-meta{grid-template-columns:70px minmax(0,1fr)}
 .yifu-meta{gap:2px}
}
.yifu-speaker{display:inline-flex;align-items:center;padding:2px 9px;border-radius:999px;font-size:12px;font-weight:700;letter-spacing:.02em;line-height:1.4}
.yifu-speaker.remote{background:rgba(29,95,209,.88);color:#fff}
.yifu-speaker.voice{background:rgba(30,67,122,.94);color:#fff}
.yifu-speaker.local{background:rgba(17,115,90,.88);color:#fff}
.yifu-ms{font-size:12px;font-weight:600;white-space:nowrap;opacity:.9;font-variant-numeric:tabular-nums;color:#dbeafe}
.bg-transparent .yifu-ms{text-shadow:0 1px 3px #000}
.bg-light .yifu-ms{color:#213248}
.yifu-source,.yifu-translation{overflow-wrap:anywhere;line-height:1.38}
.bg-transparent .yifu-source,.bg-transparent .yifu-translation{
  text-shadow:0 2px 6px rgba(0,0,0,.92),0 0 2px rgba(0,0,0,.95),1px 1px 0 rgba(0,0,0,.85),-1px -1px 0 rgba(0,0,0,.85)
}
.yifu-source .tentative{opacity:.73}
.yifu-source ruby{ruby-align:center}
.yifu-source rt{padding:0 .1em .1em;line-height:1.2;white-space:nowrap;font-weight:500}
@keyframes yifu-fade{from{opacity:0}to{opacity:1}}
@keyframes yifu-rise{from{opacity:0;transform:translateY(9px)}to{opacity:1;transform:translateY(0)}}
@keyframes yifu-wipe{from{clip-path:inset(0 100% 0 0)}to{clip-path:inset(0)}}
@keyframes yifu-center{from{clip-path:inset(0 50%)}to{clip-path:inset(0)}}
@media(prefers-reduced-motion:no-preference){
 .yifu-pair.is-new:last-child{animation-duration:var(--duration,500ms);animation-timing-function:cubic-bezier(.33,.67,.67,1);animation-fill-mode:both}
 .motion-fade .yifu-pair.is-new:last-child{animation-name:yifu-fade}
 .motion-rise .yifu-pair.is-new:last-child{animation-name:yifu-rise}
 .motion-wipe .yifu-pair.is-new:last-child{animation-name:yifu-wipe;animation-timing-function:linear}
 .motion-center .yifu-pair.is-new:last-child{animation-name:yifu-center}
}
</style>
</head>
<body>
<div class="yifu-stage" id="stage">
  <div class="yifu-box bg-transparent" id="box" aria-live="polite"></div>
</div>
<script>
"use strict";
const q=new URLSearchParams(location.search);
const stage=document.getElementById("stage");
const box=document.getElementById("box");
let style={bg:"#09151e",obsBg:"transparent",opacity:78,colorA:"#ffffff",colorB:"#9bd6ff",sizeA:24,sizeB:34,boldA:false,boldB:true,fontA:"Microsoft YaHei UI",fontB:"Microsoft YaHei UI",alignA:"center",alignB:"center",pairs:2,motion:"fade",showLatency:false,translationOnly:false,sourceOnly:false,uiLanguage:"zh"};
let lines=[],pending=[],idleTimer=0;
const speakerNames={
 zh:{remote:"对方",local:"我"},
 en:{remote:"Remote",local:"Me"},
 ja:{remote:"相手",local:"自分"}
};
function resetIdle(){
 stage.classList.remove("is-idle");
 if(idleTimer)clearTimeout(idleTimer);
 const sec=Number(q.get("fade")||0);
 if(sec>0)idleTimer=setTimeout(()=>stage.classList.add("is-idle"),sec*1000);
}
function hexAlpha(hex,pct){
 const a=Math.round(Math.max(0,Math.min(100,pct))*2.55).toString(16).padStart(2,"0");
 return (hex||"#09151e")+a;
}
let rowNodes=new WeakMap(), lastVisible=null;
function render(){
 const bgMode=q.get("bg")||style.obsBg||"transparent";
 const modeOverride=q.get("mode");
 const onlyB=modeOverride?modeOverride==="translated":!!style.translationOnly;
 const onlyA=modeOverride?modeOverride==="source":!!style.sourceOnly;
 const alignOverride=q.get("align");
 const alignA=alignOverride||style.alignA||"center";
 const alignB=alignOverride||style.alignB||"center";
 const maxPairs=Math.max(1,Math.min(10,Number(q.get("lines"))||Number(style.pairs)||2));
 const showMs=q.has("ms")?q.get("ms")==="1":!!style.showLatency;
 const showSpeaker=q.get("speaker")!=="0";
 const motion=q.get("motion")||style.motion||"fade";
 box.style.setProperty("--duration",(style.motionMs||500)+"ms");
 box.className="yifu-box bg-"+(["transparent","card","dark","light"].includes(bgMode)?bgMode:"transparent")+" motion-"+motion;
 box.classList.toggle("dense",maxPairs>=7);
 if(bgMode==="card"){
  box.style.background=hexAlpha(style.bg,style.opacity);
 }else{
  box.style.background="";
 }
 const list=lines.slice(-maxPairs);
 list.push(...pending.filter(row=>!onlyB||row.b||row.singleLyric));
 const visible=list.slice(-maxPairs);
 const lang=speakerNames[style.uiLanguage]||speakerNames.zh;
 const next=[];
 for(const row of visible){
  const cached=rowNodes.get(row);
  if(cached){next.push(cached);continue}
  const pair=document.createElement("div");
  const animate=row===visible[visible.length-1]&&row.seq!==lastVisible;
  pair.className="yifu-pair yifu-align-"+alignB+(row.draft?" is-draft":"")+(animate?" is-new":"");
  const voice=/^[A-H?]\+?$/.test(row.speaker||"");
  const hasSpk=showSpeaker&&(voice||row.speaker==="remote"||row.speaker==="local");
  const hasMs=showMs&&!row.lyric&&!row.a?.startsWith("🎵")&&Number.isFinite(row.latencyMs);
  if(hasSpk||hasMs){
   pair.classList.add("has-meta");
   const meta=document.createElement("div");meta.className="yifu-meta";
   if(hasSpk){
    const badge=document.createElement("span");
    badge.className="yifu-speaker "+(voice?"voice":row.speaker);
    badge.textContent=voice?row.speaker:lang[row.speaker];
    meta.append(badge);
   }
   if(hasMs){
    const ms=document.createElement("span");
    ms.className="yifu-ms";
    ms.textContent=row.latencyMs+" ms";
    meta.append(ms);
   }
   pair.append(meta);
  }
  const transparent=bgMode==="transparent";
  const a=onlyB?"":(row.a||"");
  const b=onlyA?"":(row.b||(onlyB&&(row.singleLyric||row.a?.startsWith("🎵"))?row.a:""));
  if(a){
   const el=document.createElement("div");el.className="yifu-source";
   if(row.draft&&Number.isInteger(row.stableChars)){
    const chars=Array.from(a);
    el.textContent=chars.slice(0,row.stableChars).join("");
    const tail=document.createElement("span");
    tail.className="tentative";tail.textContent=chars.slice(row.stableChars).join("");
    el.append(tail);
   }else if((style.readingMode==="kana"||style.readingMode==="romaji")&&Array.isArray(row.reading)){
    const chars=Array.from(a);
    let prev=0;
    for(const mark of row.reading){
     if(!Array.isArray(mark))continue;
     const [at,base,sound]=mark;
     if(!Number.isInteger(at)||at<prev||typeof base!=="string"||!base||typeof sound!=="string")continue;
     const end=at+Array.from(base).length;
     if(chars.slice(at,end).join("")!==base)continue;
     const rb=document.createElement("ruby"),rt=document.createElement("rt");
     rt.textContent=sound;
     rt.style.fontSize=style.readingSize?Math.min(style.readingSize,style.sizeA||24)+"px":"50%";
     if(style.readingColor)rt.style.color=style.readingColor;
     rb.append(base,rt);el.append(chars.slice(prev,at).join(""),rb);prev=end
    }
    el.append(chars.slice(prev).join(""))
   }else el.textContent=a;
   el.style.color=transparent&&style.colorA==="#25313c"?"#f8fafc":style.colorA;
   el.style.fontSize=(style.sizeA||24)+"px";
   el.style.fontWeight=style.boldA?"700":"500";
   el.style.fontFamily=JSON.stringify(style.fontA||"Microsoft YaHei UI")+",sans-serif";
   el.style.textAlign=alignA;
   pair.append(el);
  }
  if(b){
   const el=document.createElement("div");el.className="yifu-translation";
   el.textContent=b;
   el.style.color=transparent&&style.colorB==="#18549c"?"#9bd6ff":style.colorB;
   el.style.fontSize=(style.sizeB||32)+"px";
   el.style.fontWeight=style.boldB?"700":"500";
   el.style.fontFamily=JSON.stringify(style.fontB||"Microsoft YaHei UI")+",sans-serif";
   el.style.textAlign=alignB;
   pair.append(el);
  }
  if(a||b){rowNodes.set(row,pair);next.push(pair)}
 }
 lastVisible=visible.length?visible[visible.length-1].seq:null;
 // Preserve unchanged caption nodes and their layout when a draft changes.
 for(const el of Array.from(box.children))if(!next.includes(el))el.remove();
 next.forEach((node,i)=>{
  const at=box.children[i];
  if(at!==node)box.insertBefore(node,at||null);
 });
 // Keep the newest complete pairs when the browser source is too short.
 // Measure once per caption update, without a frame loop or a timer.
 const room=stage.clientHeight-2*stage.clientTop-36;
 let excess=box.offsetHeight-room;
 if(excess>0&&next.length>1){
  const gap=parseFloat(getComputedStyle(box).rowGap)||0;
  let trim=0;
  while(excess>0&&trim<next.length-1)excess-=next[trim++].offsetHeight+gap;
  for(let i=0;i<trim;i++)next[i].remove();
 }
}
window.addEventListener("resize",render);
function connect(){
 const es=new EventSource(new URL("events",location.href));
 es.addEventListener("init",e=>{
  try{
   const d=JSON.parse(e.data);
   if(d.style)style={...style,...d.style};
   lines=Array.isArray(d.lines)?d.lines:[];
   pending=d.pending||(d.draft?[d.draft]:[]);
   render();if(lines.length||pending.length)resetIdle();
  }catch{}
 });
 es.addEventListener("style",e=>{
  try{style={...style,...JSON.parse(e.data)};rowNodes=new WeakMap();render()}catch{}
 });
 es.addEventListener("partial",e=>{
  try{
   const row=JSON.parse(e.data);
   const i=pending.findIndex(r=>r.seq===row.seq);
   const hadTranslation=i>=0&&pending[i].b;
   if(i>=0)pending[i]=row;
   else{pending.push(row);if(pending.length>10)pending.shift()}
   if(!style.translationOnly||row.b||row.singleLyric||hadTranslation||q.has("mode")){render();resetIdle()}
  }catch{}
 });
 es.addEventListener("discard",e=>{
  try{
   const seq=JSON.parse(e.data);
   pending=pending.filter(r=>r.seq!==seq);
   render();
  }catch{}
 });
 es.addEventListener("caption",e=>{
  try{
   const row=JSON.parse(e.data);
   pending=pending.filter(r=>r.seq!==row.seq);
   lines.push(row);
   if(lines.length>10)lines.shift();
   render();resetIdle();
  }catch{}
 });
 es.addEventListener("clear",()=>{lines=[];pending=[];render()});
 es.onerror=()=>{es.close();setTimeout(connect,2000)};
}
connect();
</script>
</body>
</html>
"##;

#[cfg(test)]
mod tests {
    use super::*;
    use std::io::Read;

    fn http_get(port: u16, path: &str) -> String {
        let mut stream = TcpStream::connect(("127.0.0.1", port)).unwrap();
        stream
            .set_read_timeout(Some(Duration::from_secs(3)))
            .unwrap();
        write!(
            stream,
            "GET {path} HTTP/1.1\r\nHost: 127.0.0.1:{port}\r\nConnection: close\r\n\r\n"
        )
        .unwrap();
        let mut resp = String::new();
        let _ = stream.read_to_string(&mut resp);
        resp
    }

    #[test]
    fn lan_routes_require_the_link_and_do_not_publish_state() {
        let server = ObsServer::start(0, &json!({})).unwrap();
        assert!(server.lan_status().is_null());
        server.push_caption(&json!({"seq":0,"a":"private"}));
        let request = |path: &str| {
            let listener = TcpListener::bind(("127.0.0.1", 0)).unwrap();
            let port = listener.local_addr().unwrap().port();
            let shared = server.shared.clone();
            let running = server.running.clone();
            let task = thread::spawn(move || {
                let (stream, _) = listener.accept().unwrap();
                handle_client(stream, shared, running, Some(Arc::from("sample")));
            });
            let body = http_get(port, path);
            task.join().unwrap();
            body
        };
        for path in [
            "/",
            "/overlay",
            "/events",
            "/state.json",
            "/s/sample/state.json",
            "/s/other/events",
            "/s/other/overlay",
        ] {
            let resp = request(path);
            assert!(resp.starts_with("HTTP/1.1 404"));
            assert!(!resp.contains("private"));
        }
        let html = request("/s/sample/overlay?mode=translated");
        assert!(html.starts_with("HTTP/1.1 200"));
        assert!(html.contains("Referrer-Policy: no-referrer"));
        assert!(html.contains("new URL(\"events\",location.href)"));
    }

    #[test]
    fn obs_serves_overlay_state_and_live_sse() {
        let cfg = json!({"bg":"#09151e","obsBg":"transparent","pairs":2,"uiLanguage":"en"});
        let server = ObsServer::start(0, &cfg).unwrap();
        let port = server.port();
        assert!(port > 0);
        let html = http_get(port, "/overlay");
        assert!(html.starts_with("HTTP/1.1 200 OK"));
        assert!(html.contains("YiFuIF OBS Caption Overlay"));
        assert!(http_get(port, "/unknown").starts_with("HTTP/1.1 404"));

        // Connect SSE listener and verify live caption delivery
        let mut sse = TcpStream::connect(("127.0.0.1", port)).unwrap();
        sse.set_read_timeout(Some(Duration::from_secs(3))).unwrap();
        write!(
            sse,
            "GET /events HTTP/1.1\r\nHost: 127.0.0.1:{port}\r\n\r\n"
        )
        .unwrap();
        let mut reader = BufReader::new(sse);
        let mut init_seen = false;
        for _ in 0..20 {
            let mut line = String::new();
            if reader.read_line(&mut line).unwrap_or(0) == 0 {
                break;
            }
            if line.starts_with("event: init") {
                init_seen = true;
                break;
            }
        }
        assert!(init_seen);
        server.push_caption(
            &json!({"seq":1,"a":"Hello","b":"你好","speaker":"remote","latencyMs":120}),
        );
        let mut caption_seen = false;
        for _ in 0..20 {
            let mut line = String::new();
            if reader.read_line(&mut line).unwrap_or(0) == 0 {
                break;
            }
            if line.contains("\"b\":\"你好\"") {
                caption_seen = true;
                break;
            }
        }
        assert!(caption_seen);
        let state = http_get(port, "/state.json");
        assert!(state.contains("\"a\":\"Hello\""));
        server.update_style(&json!({"readingMode":"kana","readingSize":18,"readingColor":"#ffd15a"}));
        let source = json!({"seq":2,"a":"電車","reading":[[0,"電車","でんしゃ"]]});
        server.push_partial(&source);
        let state = http_get(port, "/state.json");
        assert!(state.contains("\"readingSize\":18"));
        assert!(state.contains("\"readingColor\":\"#ffd15a\""));
        assert!(state.contains("でんしゃ"));
        server.push_caption(&source);
        assert!(http_get(port, "/state.json").contains("でんしゃ"));
        drop(server);
    }
}
