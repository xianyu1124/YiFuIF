//! Windows 10 Build 20348+ / Win11 Per-App Audio Loopback (`PROCESS_LOOPBACK`) and running app enumeration.
//! Uses dynamic loading (`GetProcAddress`) for `ActivateAudioInterfaceAsync` and `RtlGetVersion`
//! so older Windows builds continue running with automatic fallback to full system audio.
use serde_json::{json, Value};
use std::{
    collections::{BTreeMap, HashSet},
    ffi::c_void,
    io::{self, Write},
    mem::size_of,
    ptr::{null, null_mut},
    sync::atomic::{AtomicU32, Ordering},
};
use windows_sys::Win32::{
    Foundation::*,
    Graphics::Dwm::{DwmGetWindowAttribute, DWMWA_CLOAKED},
    System::{
        Com::*,
        LibraryLoader::{GetModuleHandleW, GetProcAddress, LoadLibraryW},
        Threading::{
            CreateEventW, GetCurrentProcessId, OpenProcess, QueryFullProcessImageNameW,
            SetEvent, WaitForSingleObject, PROCESS_QUERY_LIMITED_INFORMATION, PROCESS_SYNCHRONIZE,
        },
    },
    UI::WindowsAndMessaging::*,
};

const MIN_PROCESS_LOOPBACK_BUILD: u32 = 20348; // Minimum documented PROCESS_LOOPBACK build

#[repr(C)]
struct Guid {
    data1: u32,
    data2: u16,
    data3: u16,
    data4: [u8; 8],
}

impl PartialEq for Guid {
    fn eq(&self, other: &Self) -> bool {
        self.data1 == other.data1
            && self.data2 == other.data2
            && self.data3 == other.data3
            && self.data4 == other.data4
    }
}

const IID_IUNKNOWN: Guid = Guid {
    data1: 0x00000000,
    data2: 0x0000,
    data3: 0x0000,
    data4: [0xC0, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x46],
};
const IID_IAGILEOBJECT: Guid = Guid {
    data1: 0x94ea2b94,
    data2: 0xe9cc,
    data3: 0x49e0,
    data4: [0xc0, 0xff, 0xee, 0x64, 0xca, 0x8f, 0x5b, 0x90],
};
const IID_IACTIVATE_HANDLER: Guid = Guid {
    data1: 0x41D949AB,
    data2: 0x9862,
    data3: 0x444A,
    data4: [0x80, 0xF6, 0xC2, 0x61, 0x33, 0x4D, 0xA5, 0xEB],
};
const IID_IAUDIOCLIENT: Guid = Guid {
    data1: 0x1CB9AD4C,
    data2: 0xDBFA,
    data3: 0x4c32,
    data4: [0xB1, 0x78, 0xC2, 0xF5, 0x68, 0xA7, 0x03, 0xB2],
};
const IID_IAUDIOCAPTURECLIENT: Guid = Guid {
    data1: 0xC8ADBD64,
    data2: 0xE71E,
    data3: 0x48a0,
    data4: [0xA4, 0xDE, 0x18, 0x5C, 0x39, 0x5C, 0xD3, 0x17],
};
const CLSID_MMDEVICE_ENUMERATOR: Guid = Guid {
    data1: 0xBCDE0395,
    data2: 0xE52F,
    data3: 0x467C,
    data4: [0x8E, 0x3D, 0xC4, 0x57, 0x92, 0x91, 0x69, 0x2E],
};
const IID_IMMDEVICE_ENUMERATOR: Guid = Guid {
    data1: 0xA95664D2,
    data2: 0x9614,
    data3: 0x4F35,
    data4: [0xA7, 0x46, 0xDE, 0x8D, 0xB6, 0x36, 0x17, 0xE6],
};
const IID_IAUDIOSESSION_MANAGER2: Guid = Guid {
    data1: 0x77AA99A0,
    data2: 0x1BD6,
    data3: 0x484F,
    data4: [0x8B, 0xC7, 0x2C, 0x65, 0x4C, 0x9A, 0x9B, 0x6F],
};
const IID_IAUDIOSESSION_CONTROL2: Guid = Guid {
    data1: 0xbfb7ff88,
    data2: 0x7239,
    data3: 0x4fc9,
    data4: [0x8f, 0xa2, 0x07, 0xc9, 0x50, 0xbe, 0x9c, 0x6d],
};

#[repr(C)]
struct RtlOsVersionInfoW {
    size: u32,
    major: u32,
    minor: u32,
    build: u32,
    platform_id: u32,
    csd_version: [u16; 128],
}

pub fn windows_build() -> u32 {
    unsafe {
        type RtlGetVersionFn = unsafe extern "system" fn(*mut RtlOsVersionInfoW) -> i32;
        let ntdll = GetModuleHandleW(windows_sys::core::w!("ntdll.dll"));
        if ntdll.is_null() {
            return 0;
        }
        let proc = GetProcAddress(ntdll, c"RtlGetVersion".as_ptr().cast());
        let Some(func) = proc else { return 0 };
        let rtl: RtlGetVersionFn = std::mem::transmute(func);
        let mut info = RtlOsVersionInfoW {
            size: size_of::<RtlOsVersionInfoW>() as u32,
            major: 0,
            minor: 0,
            build: 0,
            platform_id: 0,
            csd_version: [0; 128],
        };
        if rtl(&mut info) == 0 {
            info.build
        } else {
            0
        }
    }
}

pub fn supported() -> bool {
    windows_build() >= MIN_PROCESS_LOOPBACK_BUILD
}

// --- Best-effort active WASAPI audio session PID discovery ---
#[repr(C)]
struct IUnknownVtbl {
    query_interface: unsafe extern "system" fn(*mut c_void, *const Guid, *mut *mut c_void) -> i32,
    add_ref: unsafe extern "system" fn(*mut c_void) -> u32,
    release: unsafe extern "system" fn(*mut c_void) -> u32,
}

#[repr(C)]
struct IMMDeviceEnumeratorVtbl {
    base: IUnknownVtbl,
    enum_audio_endpoints: *const c_void,
    get_default_audio_endpoint:
        unsafe extern "system" fn(*mut c_void, u32, u32, *mut *mut c_void) -> i32,
}

#[repr(C)]
struct IMMDeviceVtbl {
    base: IUnknownVtbl,
    activate: unsafe extern "system" fn(
        *mut c_void,
        *const Guid,
        u32,
        *const c_void,
        *mut *mut c_void,
    ) -> i32,
}

#[repr(C)]
struct IAudioSessionManager2Vtbl {
    base: IUnknownVtbl,
    get_audio_session_control: *const c_void,
    get_simple_audio_volume: *const c_void,
    get_session_enumerator: unsafe extern "system" fn(*mut c_void, *mut *mut c_void) -> i32,
}

#[repr(C)]
struct IAudioSessionEnumeratorVtbl {
    base: IUnknownVtbl,
    get_count: unsafe extern "system" fn(*mut c_void, *mut i32) -> i32,
    get_session: unsafe extern "system" fn(*mut c_void, i32, *mut *mut c_void) -> i32,
}

#[repr(C)]
struct IAudioSessionControl2Vtbl {
    base: IUnknownVtbl,
    get_state: unsafe extern "system" fn(*mut c_void, *mut i32) -> i32,
    get_display_name: *const c_void,
    set_display_name: *const c_void,
    get_icon_path: *const c_void,
    set_icon_path: *const c_void,
    get_grouping_param: *const c_void,
    set_grouping_param: *const c_void,
    register_notif: *const c_void,
    unregister_notif: *const c_void,
    get_session_identifier: *const c_void,
    get_session_instance_identifier: *const c_void,
    get_process_id: unsafe extern "system" fn(*mut c_void, *mut u32) -> i32,
}

unsafe fn com_release(ptr: *mut c_void) {
    if !ptr.is_null() {
        let vtbl = *(ptr as *const *const IUnknownVtbl);
        ((*vtbl).release)(ptr);
    }
}

fn active_audio_pids() -> HashSet<u32> {
    let mut pids = HashSet::new();
    unsafe {
        let init_hr = CoInitializeEx(null(), COINIT_MULTITHREADED as u32);
        let need_uninit = init_hr == 0 || init_hr == 1;
        let mut enumerator: *mut c_void = null_mut();
        let hr = CoCreateInstance(
            (&CLSID_MMDEVICE_ENUMERATOR as *const Guid).cast(),
            null_mut(),
            CLSCTX_ALL,
            (&IID_IMMDEVICE_ENUMERATOR as *const Guid).cast(),
            &mut enumerator,
        );
        if hr == 0 && !enumerator.is_null() {
            let evtbl = *(enumerator as *const *const IMMDeviceEnumeratorVtbl);
            let mut device: *mut c_void = null_mut();
            // eRender = 0, eMultimedia = 1
            if ((*evtbl).get_default_audio_endpoint)(enumerator, 0, 1, &mut device) == 0
                && !device.is_null()
            {
                let dvtbl = *(device as *const *const IMMDeviceVtbl);
                let mut mgr: *mut c_void = null_mut();
                if ((*dvtbl).activate)(
                    device,
                    &IID_IAUDIOSESSION_MANAGER2,
                    CLSCTX_ALL,
                    null(),
                    &mut mgr,
                ) == 0
                    && !mgr.is_null()
                {
                    let mvtbl = *(mgr as *const *const IAudioSessionManager2Vtbl);
                    let mut sess_enum: *mut c_void = null_mut();
                    if ((*mvtbl).get_session_enumerator)(mgr, &mut sess_enum) == 0
                        && !sess_enum.is_null()
                    {
                        let svtbl = *(sess_enum as *const *const IAudioSessionEnumeratorVtbl);
                        let mut count = 0i32;
                        if ((*svtbl).get_count)(sess_enum, &mut count) == 0 {
                            for i in 0..count.min(128) {
                                let mut ctl: *mut c_void = null_mut();
                                if ((*svtbl).get_session)(sess_enum, i, &mut ctl) == 0
                                    && !ctl.is_null()
                                {
                                    let cvtbl = *(ctl as *const *const IUnknownVtbl);
                                    let mut ctl2: *mut c_void = null_mut();
                                    if ((*cvtbl).query_interface)(
                                        ctl,
                                        &IID_IAUDIOSESSION_CONTROL2,
                                        &mut ctl2,
                                    ) == 0
                                        && !ctl2.is_null()
                                    {
                                        let c2vtbl =
                                            *(ctl2 as *const *const IAudioSessionControl2Vtbl);
                                        let mut state = 0i32;
                                        let mut pid = 0u32;
                                        // AudioSessionStateActive = 1
                                        if ((*c2vtbl).get_state)(ctl2, &mut state) == 0
                                            && state == 1
                                            && ((*c2vtbl).get_process_id)(ctl2, &mut pid) == 0
                                            && pid != 0
                                        {
                                            pids.insert(pid);
                                        }
                                        com_release(ctl2);
                                    }
                                    com_release(ctl);
                                }
                            }
                        }
                        com_release(sess_enum);
                    }
                    com_release(mgr);
                }
                com_release(device);
            }
            com_release(enumerator);
        }
        if need_uninit {
            CoUninitialize();
        }
    }
    pids
}

fn process_exe_name(pid: u32) -> Option<String> {
    unsafe {
        let h = OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, 0, pid);
        if h.is_null() {
            return None;
        }
        let mut buf = [0u16; 512];
        let mut len = buf.len() as u32;
        let ok = QueryFullProcessImageNameW(h, 0, buf.as_mut_ptr(), &mut len);
        CloseHandle(h);
        if ok == 0 || len == 0 {
            return None;
        }
        let full = String::from_utf16_lossy(&buf[..len as usize]);
        full.rsplit(['\\', '/']).next().map(str::to_owned)
    }
}

struct EnumCtx {
    self_pid: u32,
    active_pids: HashSet<u32>,
    by_pid: BTreeMap<u32, (String, String, bool)>,
}

unsafe extern "system" fn enum_window_cb(h: HWND, lparam: LPARAM) -> i32 {
    let ctx = &mut *(lparam as *mut EnumCtx);
    if IsWindowVisible(h) == 0 || h == GetShellWindow() {
        return 1;
    }
    if GetWindowLongW(h, GWL_EXSTYLE) as u32 & WS_EX_TOOLWINDOW != 0 {
        return 1;
    }
    let mut cloaked = 0u32;
    DwmGetWindowAttribute(h, DWMWA_CLOAKED as _, (&mut cloaked as *mut u32).cast(), 4);
    if cloaked != 0 {
        return 1;
    }
    let len = GetWindowTextLengthW(h);
    if len <= 0 {
        return 1;
    }
    let mut pid = 0u32;
    GetWindowThreadProcessId(h, &mut pid);
    if pid == 0 || pid == ctx.self_pid || ctx.by_pid.contains_key(&pid) {
        return 1;
    }
    let Some(exe) = process_exe_name(pid) else {
        return 1;
    };
    let lower = exe.to_ascii_lowercase();
    if matches!(
        lower.as_str(),
        "explorer.exe"
            | "applicationframehost.exe"
            | "shellexperiencehost.exe"
            | "searchhost.exe"
            | "textinputhost.exe"
            | "startmenuexperiencehost.exe"
            | "lockapp.exe"
    ) {
        return 1;
    }
    let mut title_buf = vec![0u16; (len as usize + 1).min(256)];
    let copied = GetWindowTextW(h, title_buf.as_mut_ptr(), title_buf.len() as i32);
    if copied <= 0 {
        return 1;
    }
    let title = String::from_utf16_lossy(&title_buf[..copied as usize])
        .trim()
        .chars()
        .take(96)
        .collect::<String>();
    if title.is_empty() {
        return 1;
    }
    let active = ctx.active_pids.contains(&pid);
    ctx.by_pid.insert(pid, (exe, title, active));
    1
}

pub fn enumerate_audio_apps() -> Value {
    let build = windows_build();
    let is_supported = build >= MIN_PROCESS_LOOPBACK_BUILD;
    let active_pids = active_audio_pids();
    let self_pid = unsafe { GetCurrentProcessId() };
    let mut ctx = EnumCtx {
        self_pid,
        active_pids: active_pids.clone(),
        by_pid: BTreeMap::new(),
    };
    unsafe {
        EnumWindows(Some(enum_window_cb), &mut ctx as *mut EnumCtx as LPARAM);
    }
    // Also surface any active audio PID without a standard top-level window (e.g., tray players)
    for pid in active_pids {
        if pid == 0 || pid == self_pid || ctx.by_pid.contains_key(&pid) {
            continue;
        }
        if let Some(exe) = process_exe_name(pid) {
            let label = exe.strip_suffix(".exe").unwrap_or(&exe).to_owned();
            ctx.by_pid.insert(pid, (exe, label, true));
        }
    }
    // Group identical executables when a browser/player has an active audio session vs multiple windows
    let mut rows: Vec<(u32, String, String, bool)> = ctx
        .by_pid
        .into_iter()
        .map(|(pid, (exe, title, active))| (pid, exe, title, active))
        .collect();
    rows.sort_by(|a, b| {
        b.3.cmp(&a.3)
            .then_with(|| a.1.to_ascii_lowercase().cmp(&b.1.to_ascii_lowercase()))
            .then_with(|| a.0.cmp(&b.0))
    });
    let apps: Vec<Value> = rows
        .into_iter()
        .take(64)
        .map(|(pid, exe, title, audio_active)| {
            json!({
                "pid": pid,
                "exe": exe,
                "title": title,
                "audioActive": audio_active,
            })
        })
        .collect();
    json!({
        "kind": "audioApps",
        "supported": is_supported,
        "build": build,
        "apps": apps,
    })
}

// --- Windows 10 Build 20348+ / Win11 PROCESS_LOOPBACK CLI helper (`YiFuIF.exe --capture-pid <pid>`) ---

#[repr(C)]
struct AudioClientProcessLoopbackParams {
    target_process_id: u32,
    process_loopback_mode: u32, // 0 = INCLUDE_TARGET_PROCESS_TREE
}

#[repr(C)]
struct AudioClientActivationParams {
    activation_type: u32, // 1 = AUDIOCLIENT_ACTIVATION_TYPE_PROCESS_LOOPBACK
    process_loopback_params: AudioClientProcessLoopbackParams,
}

#[repr(C, align(8))]
struct PropVariantBlob {
    vt: u16, // VT_BLOB = 65
    w_reserved1: u16,
    w_reserved2: u16,
    w_reserved3: u16,
    cb_size: u32,
    p_blob_data: *mut u8,
}

#[repr(C, packed(1))]
#[derive(Clone, Copy)]
struct WaveFormatEx {
    w_format_tag: u16,
    n_channels: u16,
    n_samples_per_sec: u32,
    n_avg_bytes_per_sec: u32,
    n_block_align: u16,
    w_bits_per_sample: u16,
    cb_size: u16,
}

#[repr(C)]
struct IActivateHandlerVtbl {
    base: IUnknownVtbl,
    activate_completed: unsafe extern "system" fn(*mut c_void, *mut c_void) -> i32,
}

#[repr(C)]
struct IActivateOpVtbl {
    base: IUnknownVtbl,
    get_activate_result:
        unsafe extern "system" fn(*mut c_void, *mut i32, *mut *mut c_void) -> i32,
}

#[repr(C)]
struct IAudioClientVtbl {
    base: IUnknownVtbl,
    initialize: unsafe extern "system" fn(
        *mut c_void,
        u32,
        u32,
        i64,
        i64,
        *const WaveFormatEx,
        *const Guid,
    ) -> i32,
    get_buffer_size: unsafe extern "system" fn(*mut c_void, *mut u32) -> i32,
    get_stream_latency: *const c_void,
    get_current_padding: *const c_void,
    is_format_supported: *const c_void,
    get_mix_format: *const c_void,
    get_device_period: *const c_void,
    start: unsafe extern "system" fn(*mut c_void) -> i32,
    stop: unsafe extern "system" fn(*mut c_void) -> i32,
    reset: *const c_void,
    set_event_handle: unsafe extern "system" fn(*mut c_void, HANDLE) -> i32,
    get_service: unsafe extern "system" fn(*mut c_void, *const Guid, *mut *mut c_void) -> i32,
}

#[repr(C)]
struct IAudioCaptureClientVtbl {
    base: IUnknownVtbl,
    get_buffer: unsafe extern "system" fn(
        *mut c_void,
        *mut *mut u8,
        *mut u32,
        *mut u32,
        *mut u64,
        *mut u64,
    ) -> i32,
    release_buffer: unsafe extern "system" fn(*mut c_void, u32) -> i32,
    get_next_packet_size: unsafe extern "system" fn(*mut c_void, *mut u32) -> i32,
}

#[repr(C)]
struct CompletionHandler {
    vtbl: *const IActivateHandlerVtbl,
    refs: AtomicU32,
    event: HANDLE,
    activate_hr: i32,
    audio_client: *mut c_void,
}

static COMPLETION_VTBL: IActivateHandlerVtbl = IActivateHandlerVtbl {
    base: IUnknownVtbl {
        query_interface: handler_qi,
        add_ref: handler_add_ref,
        release: handler_release,
    },
    activate_completed: handler_completed,
};

unsafe extern "system" fn handler_qi(
    this: *mut c_void,
    riid: *const Guid,
    ppv: *mut *mut c_void,
) -> i32 {
    if ppv.is_null() || riid.is_null() {
        return E_POINTER;
    }
    let id = &*riid;
    if *id == IID_IUNKNOWN || *id == IID_IACTIVATE_HANDLER || *id == IID_IAGILEOBJECT {
        *ppv = this;
        handler_add_ref(this);
        0 // S_OK
    } else {
        *ppv = null_mut();
        E_NOINTERFACE
    }
}

unsafe extern "system" fn handler_add_ref(this: *mut c_void) -> u32 {
    let obj = &*(this as *const CompletionHandler);
    obj.refs.fetch_add(1, Ordering::Relaxed) + 1
}

unsafe extern "system" fn handler_release(this: *mut c_void) -> u32 {
    let obj = &*(this as *const CompletionHandler);
    let prev = obj.refs.fetch_sub(1, Ordering::AcqRel);
    if prev == 1 {
        let _ = Box::from_raw(this as *mut CompletionHandler);
    }
    prev.saturating_sub(1)
}

unsafe extern "system" fn handler_completed(this: *mut c_void, op: *mut c_void) -> i32 {
    let obj = &mut *(this as *mut CompletionHandler);
    if !op.is_null() {
        let vtbl = *(op as *const *const IActivateOpVtbl);
        let mut hr_act = E_FAIL;
        let mut unk: *mut c_void = null_mut();
        let hr = ((*vtbl).get_activate_result)(op, &mut hr_act, &mut unk);
        if hr == 0 && hr_act == 0 && !unk.is_null() {
            let uvtbl = *(unk as *const *const IUnknownVtbl);
            let mut client: *mut c_void = null_mut();
            let qhr = ((*uvtbl).query_interface)(unk, &IID_IAUDIOCLIENT, &mut client);
            com_release(unk);
            if qhr == 0 && !client.is_null() {
                obj.activate_hr = 0;
                obj.audio_client = client;
            } else {
                obj.activate_hr = qhr;
            }
        } else {
            obj.activate_hr = if hr != 0 { hr } else { hr_act };
        }
    }
    SetEvent(obj.event);
    0
}

type ActivateAudioInterfaceAsyncFn = unsafe extern "system" fn(
    *const u16,
    *const Guid,
    *mut PropVariantBlob,
    *mut c_void,
    *mut *mut c_void,
) -> i32;

const AUDCLNT_SHAREMODE_SHARED: u32 = 0;
const AUDCLNT_STREAMFLAGS_LOOPBACK: u32 = 0x0002_0000;
const AUDCLNT_STREAMFLAGS_EVENTCALLBACK: u32 = 0x0004_0000;
const AUDCLNT_STREAMFLAGS_SRC_DEFAULT_QUALITY: u32 = 0x0800_0000;
const AUDCLNT_STREAMFLAGS_AUTOCONVERTPCM: u32 = 0x8000_0000;
const AUDCLNT_BUFFERFLAGS_SILENT: u32 = 0x2;
const WAVE_FORMAT_PCM: u16 = 1;
const WAVE_FORMAT_IEEE_FLOAT: u16 = 3;

fn pcm_format(sample_rate: u32, channels: u16, bits: u16, float: bool) -> WaveFormatEx {
    let block_align = channels * (bits / 8);
    WaveFormatEx {
        w_format_tag: if float {
            WAVE_FORMAT_IEEE_FLOAT
        } else {
            WAVE_FORMAT_PCM
        },
        n_channels: channels,
        n_samples_per_sec: sample_rate,
        n_avg_bytes_per_sec: sample_rate * block_align as u32,
        n_block_align: block_align,
        w_bits_per_sample: bits,
        cb_size: 0,
    }
}

// Run in a short-lived helper, never on the capture or UI thread. Read metadata
// only for an unambiguous playing session. Do not return browser or video titles.
fn now_playing() -> windows::core::Result<Option<serde_json::Value>> {
    use windows::Media::Control::{
        GlobalSystemMediaTransportControlsSessionManager as Manager,
        GlobalSystemMediaTransportControlsSessionPlaybackStatus as Status,
    };
    let sessions = Manager::RequestAsync()?.join()?.GetSessions()?;
    let mut current = None;
    for index in 0..sessions.Size()? {
        let session = sessions.GetAt(index)?;
        if session.GetPlaybackInfo()?.PlaybackStatus()? != Status::Playing {
            continue;
        }
        if current.is_some() {
            return Ok(None);
        }
        current = Some(session);
    }
    let Some(session) = current else { return Ok(None) };
    let id = session.SourceAppUserModelId()?.to_string().to_ascii_lowercase();
    let Some(player) = ["cloudmusic", "qqmusic", "spotify", "applemusic", "foobar2000", "musicbee"]
        .into_iter()
        .find(|name| id.split(|ch: char| !ch.is_ascii_alphanumeric()).any(|s| s == *name)
            || (*name == "spotify" && id.starts_with("spotifyab.spotifymusic_")))
    else {
        return Ok(None);
    };
    let media = session.TryGetMediaPropertiesAsync()?.join()?;
    // SMTC reports a position as of LastUpdatedTime, not the instant we read it.
    // Invalid clocks must not start a lyric timeline at a guessed position.
    let rate = session.GetPlaybackInfo()?.PlaybackRate().and_then(|r| r.Value())
        .ok().filter(|r| (0.25..=4.0).contains(r)).unwrap_or(1.0);
    let position = session.GetTimelineProperties().ok().and_then(|timeline| {
        let end = timeline.EndTime().ok()?.Duration as f64 / 1e7;
        let pos = timeline.Position().ok()?.Duration as f64 / 1e7;
        let updated = timeline.LastUpdatedTime().ok()?.UniversalTime as f64 / 1e7;
        let now = std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).ok()?
            .as_secs_f64() + 11_644_473_600.0;
        let age = now - updated;
        let at = pos + age.max(0.0) * rate;
        (end > 0.0 && pos >= 0.0 && (-1.0..=3600.0).contains(&age) && at < end).then_some(at)
    });
    Ok(Some(serde_json::json!({
        "player": player, "artist": media.Artist()?.to_string(), "title": media.Title()?.to_string(),
        "position": position, "rate": rate
    })))
}

/// If launched with `--capture-pid <pid>`, streams raw PCM audio from that process tree to stdout.
pub fn dispatch_cli() -> Option<i32> {
    let mut args = std::env::args().skip(1);
    let first = args.next()?;
    if first == "--now-playing" {
        use windows::Win32::System::WinRT::{RoInitialize, RoUninitialize, RO_INIT_MULTITHREADED};
        if unsafe { RoInitialize(RO_INIT_MULTITHREADED) }.is_err() {
            return Some(1);
        }
        let result = now_playing();
        unsafe { RoUninitialize() };
        return Some(match result {
            Ok(track) => {
                let _ = serde_json::to_writer(std::io::stdout().lock(), &track);
                0
            }
            Err(_) => 1,
        });
    }
    if first != "--capture-pid" {
        return None;
    }
    let Some(pid_str) = args.next() else {
        return Some(2);
    };
    let Ok(pid) = pid_str.parse::<u32>() else {
        return Some(2);
    };
    if pid == 0 || !supported() {
        return Some(3);
    }
    Some(match run_process_capture(pid) {
        Ok(()) => 0,
        Err(_) => 4,
    })
}

fn run_process_capture(pid: u32) -> io::Result<()> {
    unsafe {
        // Watch target process liveness so capture exits cleanly if the app closes.
        let proc_watch = OpenProcess(PROCESS_SYNCHRONIZE, 0, pid);
        let init_hr = CoInitializeEx(null(), COINIT_MULTITHREADED as u32);
        let need_uninit = init_hr == 0 || init_hr == 1;
        let result = (|| -> io::Result<()> {
            let mmdev = LoadLibraryW(windows_sys::core::w!("mmdevapi.dll"));
            if mmdev.is_null() {
                return Err(io::Error::new(io::ErrorKind::Unsupported, "mmdevapi missing"));
            }
            let sym = GetProcAddress(mmdev, c"ActivateAudioInterfaceAsync".as_ptr().cast());
            let Some(sym) = sym else {
                return Err(io::Error::new(
                    io::ErrorKind::Unsupported,
                    "ActivateAudioInterfaceAsync missing",
                ));
            };
            let activate_fn: ActivateAudioInterfaceAsyncFn = std::mem::transmute(sym);
            let done_evt = CreateEventW(null(), 0, 0, null());
            if done_evt.is_null() {
                return Err(io::Error::last_os_error());
            }
            let handler_box = Box::new(CompletionHandler {
                vtbl: &COMPLETION_VTBL,
                refs: AtomicU32::new(1),
                event: done_evt,
                activate_hr: E_FAIL,
                audio_client: null_mut(),
            });
            let handler_ptr = Box::into_raw(handler_box);
            let mut params = AudioClientActivationParams {
                activation_type: 1, // AUDIOCLIENT_ACTIVATION_TYPE_PROCESS_LOOPBACK
                process_loopback_params: AudioClientProcessLoopbackParams {
                    target_process_id: pid,
                    process_loopback_mode: 0, // INCLUDE_TARGET_PROCESS_TREE
                },
            };
            let mut pv = PropVariantBlob {
                vt: 65, // VT_BLOB
                w_reserved1: 0,
                w_reserved2: 0,
                w_reserved3: 0,
                cb_size: size_of::<AudioClientActivationParams>() as u32,
                p_blob_data: (&mut params as *mut AudioClientActivationParams).cast(),
            };
            let mut op: *mut c_void = null_mut();
            let hr = activate_fn(
                windows_sys::core::w!("VAD\\Process_Loopback"),
                &IID_IAUDIOCLIENT,
                &mut pv,
                handler_ptr.cast(),
                &mut op,
            );
            if hr != 0 {
                handler_release(handler_ptr.cast());
                CloseHandle(done_evt);
                return Err(io::Error::other(format!("activate hr={hr:#x}")));
            }
            let wait = WaitForSingleObject(done_evt, 5_000);
            if !op.is_null() {
                com_release(op);
            }
            let (act_hr, client) = {
                let h = &mut *handler_ptr;
                let c = h.audio_client;
                h.audio_client = null_mut();
                (h.activate_hr, c)
            };
            handler_release(handler_ptr.cast());
            CloseHandle(done_evt);
            if wait != WAIT_OBJECT_0 || act_hr != 0 || client.is_null() {
                if !client.is_null() {
                    com_release(client);
                }
                return Err(io::Error::other("process loopback failed"));
            }

            let cvtbl = *(client as *const *const IAudioClientVtbl);
            // Try 16kHz mono float32 first (zero Python resampling!), fall back to 48kHz stereo PCM16
            let attempts = [
                (
                    pcm_format(16_000, 1, 32, true),
                    AUDCLNT_STREAMFLAGS_LOOPBACK
                        | AUDCLNT_STREAMFLAGS_EVENTCALLBACK
                        | AUDCLNT_STREAMFLAGS_AUTOCONVERTPCM
                        | AUDCLNT_STREAMFLAGS_SRC_DEFAULT_QUALITY,
                ),
                (
                    pcm_format(48_000, 2, 16, false),
                    AUDCLNT_STREAMFLAGS_LOOPBACK
                        | AUDCLNT_STREAMFLAGS_EVENTCALLBACK
                        | AUDCLNT_STREAMFLAGS_AUTOCONVERTPCM
                        | AUDCLNT_STREAMFLAGS_SRC_DEFAULT_QUALITY,
                ),
                (
                    pcm_format(48_000, 2, 16, false),
                    AUDCLNT_STREAMFLAGS_LOOPBACK | AUDCLNT_STREAMFLAGS_EVENTCALLBACK,
                ),
            ];
            let mut chosen: Option<WaveFormatEx> = None;
            for (fmt, flags) in attempts {
                // 200ms buffer in 100ns units = 2_000_000
                let ihr = ((*cvtbl).initialize)(
                    client,
                    AUDCLNT_SHAREMODE_SHARED,
                    flags,
                    2_000_000,
                    0,
                    &fmt,
                    null(),
                );
                if ihr == 0 {
                    chosen = Some(fmt);
                    break;
                }
            }
            let Some(fmt) = chosen else {
                com_release(client);
                return Err(io::Error::other("IAudioClient::Initialize failed"));
            };

            let sample_evt = CreateEventW(null(), 0, 0, null());
            if sample_evt.is_null() {
                com_release(client);
                return Err(io::Error::last_os_error());
            }
            if ((*cvtbl).set_event_handle)(client, sample_evt) != 0 {
                CloseHandle(sample_evt);
                com_release(client);
                return Err(io::Error::other("SetEventHandle failed"));
            }
            let mut capture: *mut c_void = null_mut();
            if ((*cvtbl).get_service)(client, &IID_IAUDIOCAPTURECLIENT, &mut capture) != 0
                || capture.is_null()
            {
                CloseHandle(sample_evt);
                com_release(client);
                return Err(io::Error::other("GetService failed"));
            }
            if ((*cvtbl).start)(client) != 0 {
                com_release(capture);
                CloseHandle(sample_evt);
                com_release(client);
                return Err(io::Error::other("Start failed"));
            }

            let stdout = io::stdout();
            let mut out = stdout.lock();
            let sr = { fmt.n_samples_per_sec };
            let ch = { fmt.n_channels };
            let bits = { fmt.w_bits_per_sample };
            let is_float: u32 = if { fmt.w_format_tag } == WAVE_FORMAT_IEEE_FLOAT { 1 } else { 0 };
            let block_align = { fmt.n_block_align } as usize;
            let mut header = [0u8; 16];
            header[0..4].copy_from_slice(b"YFAU");
            header[4..8].copy_from_slice(&sr.to_le_bytes());
            header[8..10].copy_from_slice(&ch.to_le_bytes());
            header[10..12].copy_from_slice(&bits.to_le_bytes());
            header[12..16].copy_from_slice(&is_float.to_le_bytes());
            out.write_all(&header)?;
            out.flush()?;

            let cap_vtbl = *(capture as *const *const IAudioCaptureClientVtbl);
            let mut silence_buf = vec![0u8; 8192];
            let loop_res = (|| -> io::Result<()> {
                loop {
                    let _ = WaitForSingleObject(sample_evt, 100);
                    if !proc_watch.is_null() && WaitForSingleObject(proc_watch, 0) == WAIT_OBJECT_0 {
                        break;
                    }
                    loop {
                        let mut packet_frames = 0u32;
                        if ((*cap_vtbl).get_next_packet_size)(capture, &mut packet_frames) != 0
                            || packet_frames == 0
                        {
                            break;
                        }
                        let mut data_ptr: *mut u8 = null_mut();
                        let mut num_frames = 0u32;
                        let mut flags = 0u32;
                        let ghr = ((*cap_vtbl).get_buffer)(
                            capture,
                            &mut data_ptr,
                            &mut num_frames,
                            &mut flags,
                            null_mut(),
                            null_mut(),
                        );
                        if ghr != 0 {
                            break;
                        }
                        let byte_len = num_frames as usize * block_align;
                        let write_res = if byte_len == 0 {
                            Ok(())
                        } else if (flags & AUDCLNT_BUFFERFLAGS_SILENT) != 0 || data_ptr.is_null() {
                            if silence_buf.len() < byte_len {
                                silence_buf.resize(byte_len, 0);
                            }
                            out.write_all(&silence_buf[..byte_len])
                        } else {
                            let slice = std::slice::from_raw_parts(data_ptr, byte_len);
                            out.write_all(slice)
                        };
                        let _ = ((*cap_vtbl).release_buffer)(capture, num_frames);
                        write_res?;
                        out.flush()?;
                    }
                }
                Ok(())
            })();

            let _ = ((*cvtbl).stop)(client);
            com_release(capture);
            CloseHandle(sample_evt);
            com_release(client);
            loop_res
        })();
        if !proc_watch.is_null() {
            CloseHandle(proc_watch);
        }
        if need_uninit {
            CoUninitialize();
        }
        result
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn wave_format_and_propvariant_layouts_match_windows_abi() {
        assert_eq!(size_of::<WaveFormatEx>(), 18);
        assert_eq!(size_of::<AudioClientActivationParams>(), 12);
        let (size, pointer) = if cfg!(target_pointer_width = "32") { (16, 12) } else { (24, 16) };
        assert_eq!(size_of::<PropVariantBlob>(), size);
        assert_eq!(std::mem::offset_of!(PropVariantBlob, cb_size), 8);
        assert_eq!(std::mem::offset_of!(PropVariantBlob, p_blob_data), pointer);
        let fmt = pcm_format(16_000, 1, 32, true);
        assert_eq!({ fmt.n_block_align }, 4);
        assert_eq!({ fmt.n_avg_bytes_per_sec }, 64_000);
    }
}
