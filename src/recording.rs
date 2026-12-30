//! Random-access playback of the two local WAV tracks written by engine/recording.py.
use crate::{journal, Bus};
use base64::{engine::general_purpose::STANDARD, Engine};
use serde_json::{json, Value};
use std::fs::{File, OpenOptions};
use std::io::{self, Read, Seek, SeekFrom};
use std::path::Path;
use std::sync::atomic::{AtomicUsize, Ordering};

pub const EVENT: u64 = u64::MAX - 7;
const BLOCK: usize = 256;
const SAMPLES: u64 = 505;
const HEADER: u64 = 60;
const STEP: [i32; 89] = [
    7,8,9,10,11,12,13,14,16,17,19,21,23,25,28,31,34,37,41,45,50,55,60,66,73,
    80,88,97,107,118,130,143,157,173,190,209,230,253,279,307,337,371,408,449,494,
    544,598,658,724,796,876,963,1060,1166,1282,1411,1552,1707,1878,2066,2272,2499,
    2749,3024,3327,3660,4026,4428,4871,5358,5894,6484,7132,7845,8630,9493,10442,
    11487,12635,13899,15289,16818,18500,20350,22385,24623,27086,29794,32767,
];

fn bad() -> io::Error { io::ErrorKind::InvalidData.into() }

struct Track {
    file: File,
    samples: u64,
}

impl Track {
    fn open(root: &Path, name: &str, lane: &str) -> io::Result<Self> {
        if !journal::valid(name) { return Err(bad()); }
        let ext = match lane {
            "main" => "audio.wav", "mic" => "mic.wav", _ => return Err(bad()),
        };
        let mut opts = OpenOptions::new();
        #[cfg(windows)]
        {
            use std::os::windows::fs::OpenOptionsExt;
            opts.custom_flags(0x00200000); // FILE_FLAG_OPEN_REPARSE_POINT
        }
        let mut file = opts.read(true).open(root.join(format!("{name}.{ext}")))?;
        let meta = file.metadata()?;
        if !meta.is_file() { return Err(bad()); }
        let mut h = [0u8; HEADER as usize];
        file.read_exact(&mut h)?;
        if &h[..4] != b"RIFF" || &h[8..16] != b"WAVEfmt " ||
            h[16..28] != [20,0,0,0,17,0,1,0,128,62,0,0] ||
            h[32..40] != [0,1,4,0,2,0,249,1] || &h[40..48] != b"fact\x04\0\0\0" ||
            &h[52..56] != b"data" {
            return Err(bad());
        }
        // A stop or crash can interrupt a write. Never read a partial block.
        let field = |i| u32::from_le_bytes(h[i..i+4].try_into().unwrap()) as u64;
        let blocks = field(56).min(meta.len().saturating_sub(HEADER)) / BLOCK as u64;
        let samples = field(48).min(blocks * SAMPLES);
        if samples == 0 { return Err(bad()); }
        Ok(Self { file, samples })
    }

    fn clip(mut self, start: u64, end: u64) -> io::Result<Vec<u8>> {
        if start >= end || end - start > 61000 || start >= self.samples.div_ceil(16) {
            return Err(bad());
        }
        let first = start * 16;
        let last = (end * 16).min(self.samples);
        let mut pos = first / SAMPLES * SAMPLES;
        self.file.seek(SeekFrom::Start(HEADER + pos / SAMPLES * BLOCK as u64))?;
        let mut pcm = Vec::with_capacity(((last-first)*2) as usize);
        let mut block = [0; BLOCK];
        while pos < last {
            self.file.read_exact(&mut block)?;
            let mut pred = i16::from_le_bytes([block[0],block[1]]) as i32;
            let mut index = block[2] as i32;
            if index > 88 || block[3] != 0 { return Err(bad()); }
            for i in 0..SAMPLES as usize {
                if i > 0 {
                    let pair = block[4 + (i-1)/2];
                    let code = if i % 2 == 1 { pair & 15 } else { pair >> 4 };
                    let value = (code & 7) as usize;
                    let step = STEP[index as usize];
                    // IMA rounds each bit separately, including at low levels.
                    let mut diff = step >> 3;
                    if value & 4 != 0 { diff += step; }
                    if value & 2 != 0 { diff += step >> 1; }
                    if value & 1 != 0 { diff += step >> 2; }
                    pred = (pred + if code & 8 == 0 {diff} else {-diff}).clamp(-32768,32767);
                    index = (index + [-1,-1,-1,-1,2,4,6,8][value]).clamp(0,88);
                }
                if pos >= first { pcm.extend_from_slice(&(pred as i16).to_le_bytes()); }
                pos += 1;
                if pos >= last { break; }
            }
        }
        Ok(pcm)
    }
}

pub fn info(cfg: &Value, name: &str) -> Value {
    let root = journal::dir(cfg, false);
    let ms = |lane| Track::open(&root, name, lane).map(|t| t.samples / 16).unwrap_or(0);
    json!({"main":ms("main"),"mic":ms("mic")})
}

pub fn request(cfg: &Value, msg: &Value, blocked: bool, bus: Bus) {
    static READERS: AtomicUsize = AtomicUsize::new(0);
    let key = msg["id"].as_str().filter(|s| s.len() <= 96).unwrap_or("");
    let mut reply = json!({"kind":"reviewClip","id":key,"ticket":msg["ticket"].as_u64(),
        "pcm":null,"blocked":blocked});
    let name = msg["session"].as_str().unwrap_or("");
    if blocked || !journal::valid(name) {
        bus.send(EVENT, reply);
        return;
    }
    if READERS.fetch_add(1, Ordering::Relaxed) >= 3 {
        READERS.fetch_sub(1, Ordering::Relaxed);
        bus.send(EVENT, reply);
        return;
    }
    let root = journal::dir(cfg, false);
    let name = name.to_string();
    let mic = msg["lane"] == "mic";
    let start = msg["start"].as_u64().unwrap_or(u64::MAX);
    let end = msg["end"].as_u64().unwrap_or(0);
    std::thread::spawn(move || {
        let track = Track::open(&root, &name, if mic {"mic"} else {"main"});
        if let Ok(pcm) = track.and_then(|t| t.clip(start, end)) {
            reply["pcm"] = Value::String(STANDARD.encode(pcm));
        }
        READERS.fetch_sub(1, Ordering::Relaxed);
        bus.send(EVENT, reply);
    });
}
