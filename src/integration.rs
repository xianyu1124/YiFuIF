use super::*;
use std::time::{Duration, Instant};

#[test]
fn bootstrap_and_official_links_are_scoped() {
    assert!(official_page("driver")
        .unwrap()
        .starts_with("https://www.nvidia.com/"));
    assert!(official_page("https://example.org/").is_none());
    assert!(official_page("file:///outside").is_none());
    let app = data_dir().join("missing-engine");
    assert_eq!(
        worker::missing_bootstrap(&app, &app.join("runtime/python.exe")),
        Some("runtime/python.exe")
    );
    assert_eq!(
        worker::missing_bootstrap(&app, &std::env::current_exe().unwrap()),
        Some("engine/run.py")
    );
}

#[test]
#[ignore = "Uses Windows layered caption window"]
fn click_through_can_be_reversed() {
    unsafe {
        let h = window(false);
        let sub = window(true);
        let mut overlay = Overlay::new(sub, h);
        overlay.visible = true;
        overlay.lines = ["Example".into(), "示例".into(), String::new()];
        for pass in [false, true, false] {
            overlay.render(&json!({"passThrough":pass}));
            let style = GetWindowLongW(sub, GWL_EXSTYLE) as u32;
            assert_eq!(style & WS_EX_TRANSPARENT != 0, pass);
            assert_ne!(style & WS_EX_LAYERED, 0);
            assert_eq!(
                SendMessageW(sub, WM_NCHITTEST, 0, 0) == HTTRANSPARENT as isize,
                pass
            );
        }
        DestroyWindow(sub);
        DestroyWindow(h);
    }
}

#[test]
#[ignore = "Requires Windows and the compiled application icon"]
fn application_icons_follow_dpi() {
    unsafe {
        let h = window(false);
        for dpi in [96, 120, 144, 192, 96] {
            window_icons(h, dpi);
            for (kind, metric) in [(ICON_SMALL, SM_CXSMICON), (ICON_BIG, SM_CXICON)] {
                let handle = SendMessageW(h, WM_GETICON, kind as usize, 0) as HICON;
                assert!(!handle.is_null());
                let mut info = ICONINFO::default();
                assert_ne!(GetIconInfo(handle, &mut info), 0);
                let size = GetSystemMetricsForDpi(metric, dpi) as u32;
                assert_eq!((info.xHotspot, info.yHotspot), (size / 2, size / 2));
                DeleteObject(info.hbmColor);
                DeleteObject(info.hbmMask);
            }
        }
        DestroyWindow(h);
    }
}

#[test]
#[ignore = "Requires an interactive Windows session, local runtime and .checks/speech.wav"]
fn desktop_pipeline() {
    unsafe {
        SetProcessDpiAwarenessContext(DPI_AWARENESS_CONTEXT_PER_MONITOR_AWARE_V2);
        let h = window(false);
        let sub = window(true);
        let (tx, rx) = mpsc::channel();
        let bus = Bus { hwnd: h as _, tx };
        let mut ui = Some(panel(h, bus.clone(), None).unwrap());
        let start = Instant::now();
        let mut msg = MSG::default();
        let mut job = None;
        let mut seen = 0;
        let mut book = journal::Journal::default();
        let mut overlay = Overlay::new(sub, h);
        let mut cfg = json!({});
        let mut restored = false;
        'wait: loop {
            assert!(
                start.elapsed().as_secs() < 25,
                "timeout waiting for UI or caption"
            );
            while PeekMessageW(&mut msg, null_mut(), 0, 0, PM_REMOVE) != 0 {
                TranslateMessage(&msg);
                DispatchMessageW(&msg);
            }
            while let Ok((id, event)) = rx.try_recv() {
                println!("{} {:?}", id, event["kind"]);
                match (id, event["kind"].as_str().unwrap()) {
                    (0, "ready") if restored => break 'wait,
                    (0, "ready") => {
                        assert_eq!(ui.as_ref().unwrap().url().unwrap(), "about:blank");
                        let file = std::env::current_dir().unwrap().join(".checks/speech.wav");
                        assert!(file.exists());
                        let script=format!("cfg.source='file';cfg.file={};cfg.saveTranslatedSrt=true;refresh();document.querySelector('#modeHint').click();document.querySelector('#prepareModel').click()",json!(file));
                        ui.as_ref().unwrap().evaluate_script(&script).unwrap();
                    }
                    (0, "modelTask") => {
                        assert_eq!(event["task"], "prepare");
                        let c =
                            settings::accept(&json!({}), &event["config"]).expect("model settings");
                        assert_eq!(c["mode"], "tiny");
                        let config = models::config(&c, "prepare").unwrap();
                        job = Some(worker::launch(config, 2, bus.clone()).unwrap());
                    }
                    (2, "error") => panic!("{}", event["text"]),
                    (2, "done") => {
                        assert!(event["text"].as_str().unwrap().contains("试载成功"));
                        ui.as_ref()
                            .unwrap()
                            .evaluate_script("document.querySelector('#start').click()")
                            .unwrap();
                    }
                    (0, "start") => {
                        cfg = settings::accept(&json!({}), &event["config"]).unwrap();
                        assert_eq!(cfg["saveTranslatedSrt"], true);
                        assert_eq!(cfg["service"], "local");
                        assert_eq!(cfg["asr"], "local");
                        job = Some(worker::start(&cfg, 1, bus.clone()).unwrap());
                    }
                    (1, "error") => panic!("{}", event["text"]),
                    (1, "caption") => {
                        seen += 1;
                        println!("{} / {}", event["a"], event["b"]);
                        let a = event["a"].as_str().unwrap();
                        let b = event["b"].as_str().unwrap();
                        assert!(
                            !a.is_empty()
                                && b.chars().any(|c| matches!(c, '\u{4e00}'..='\u{9fff}'))
                        );
                        assert!(event["end"].as_u64().unwrap() > event["start"].as_u64().unwrap());
                        book.push(event.clone(), &cfg).unwrap();
                        let ms = event["latencyMs"].as_u64().expect("missing latency");
                        println!("Frame to caption: {ms} ms");
                        let mut pairs = book.visible(3, true, false);
                        overlay.lines = pairs.pop().unwrap();
                        assert_eq!(overlay.lines[2], format!("{ms} ms"));
                        assert_eq!(overlay.lines[0], event["a"]);
                        overlay.history = pairs;
                        overlay.visible = true;
                        overlay.render(&cfg);
                        if seen == 1 {
                            std::fs::copy(".checks/overlay.bmp", ".checks/latency.bmp").unwrap();
                        }
                        assert_ne!(IsWindowVisible(sub), 0);
                        let r = bounds(sub);
                        assert!(r.right - r.left >= 320 && r.bottom - r.top > 65);
                        assert_ne!(GetWindowLongW(sub, GWL_EXSTYLE) as u32 & WS_EX_TOPMOST, 0);
                        cfg["pin"] = json!(false);
                        overlay.render(&cfg);
                        assert_eq!(GetWindowLongW(sub, GWL_EXSTYLE) as u32 & WS_EX_TOPMOST, 0);
                        cfg["pin"] = json!(true);
                        ui.as_ref()
                            .unwrap()
                            .evaluate_script(&format!("window.receive({event})"))
                            .unwrap();
                    }
                    (1, "done") => {
                        drop(job.take());
                        overlay.visible = false;
                        overlay.render(&cfg);
                        assert!(seen > 0);
                        book.close();
                        let contents = journal::read(&cfg, &book.name).unwrap();
                        assert!(contents.contains(" --> "));
                        let translated = std::fs::read_to_string(
                            book.root
                                .as_ref()
                                .unwrap()
                                .join(format!("{}-translated.srt", book.name)),
                        )
                        .unwrap();
                        assert_eq!(translated.matches(" --> ").count(), seen);
                        assert_eq!(
                            translated
                                .lines()
                                .filter(|s| s.contains(" --> "))
                                .collect::<Vec<_>>(),
                            contents
                                .lines()
                                .filter(|s| s.contains(" --> "))
                                .collect::<Vec<_>>()
                        );
                        for row in &book.recent {
                            assert!(translated.contains(row["b"].as_str().unwrap()));
                            assert!(!translated.contains(row["a"].as_str().unwrap()));
                        }
                        println!("{}: {}", book.name, contents);
                        ui.take();
                        restored = true;
                        ui = Some(panel(h, bus.clone(), None).unwrap());
                    }
                    _ => {}
                }
            }
            std::thread::sleep(Duration::from_millis(12));
        }
        drop(ui);
        DestroyWindow(sub);
        DestroyWindow(h);
    }
}

#[test]
#[ignore = "Requires Windows Explorer notification area"]
fn tray_and_opacity() {
    unsafe {
        let h = window(false);
        let sub = window(true);
        let (tx, rx) = mpsc::channel();
        let bus = Bus { hwnd: h as _, tx };
        let mut app = App {
            h,
            ui: None,
            minimized: false,
            bus,
            job: None,
            id: 0,
            cfg: json!({"tray":true}),
            overlay: Overlay::new(sub, h),
            fonts: Default::default(),
            preview_example: None,
            status: json!({}),
            latest: None,
            pending_lines: Vec::new(),
            active: Value::Null,
            dirty: false,
            tray: tray::Tray::new(h),
            tab: "style".into(),
            book: Default::default(),
            migration: None,
            backing_up: false,
            exporting: false,
            updates: updates::State::default(),
            models: Default::default(),
            obs: None,
        };
        assert!(app.tray.added);
        // No real streams are opened. Use the fixed offline benchmark sample.
        app.cfg = json!({"asr":"local","mode":"tiny","threads":2,"accelerator":"cpu","from":"en","tray":true});
        app.receive(0, json!({"kind":"inspect"}));
        app.receive(0, json!({"kind":"modelTask","task":"benchmark","token":34}));
        let mut hw = false;
        let started = Instant::now();
        while !hw || app.benchmarking() {
            assert!(started.elapsed() < Duration::from_secs(35));
            let (id, event) = rx
                .recv_timeout(Duration::from_secs(25))
                .expect("hardware / benchmark response");
            if event["hardware"].is_object() {
                assert!(event["hardware"]["devices"]["mic"].is_array());
                hw = true;
            }
            assert_ne!(event["kind"], "error", "{:?}", event["text"]);
            app.receive(id, event);
        }
        assert_eq!(app.cfg["lastBenchmark"]["device"], "cpu");
        assert!(app.cfg["lastBenchmark"]["speed"].as_f64().unwrap() > 0.);
        app.flush();
        assert_eq!(worker::load()["benchmarks"][0], app.cfg["lastBenchmark"]);
        app.receive(0,json!({"kind":"config","config":{"pairs":3,"bg":"#ffeedc","alignA":"left","alignB":"right","motion":"wipe","autoWidth":true,"tray":true,"keepDays":14,"proxy":"http://127.0.0.1:7890","proxyMode":"manual","autoBackup":true}}));
        app.cfg["mode"] = json!("large-v3");
        app.cfg["speechKey"] = json!("never-copy");
        app.receive(0, json!({"kind":"profile","action":"save","name":"测试"}));
        app.flush();
        let restored = worker::load();
        assert_eq!(restored["_profiles"]["测试"]["mode"], "large-v3");
        assert!(restored["_profiles"]["测试"].get("speechKey").is_none());
        assert!(settings::public(&restored).get("_profiles").is_none());
        app.receive(0, json!({"kind":"profile","action":"delete","name":"测试"}));
        assert!(app.cfg["_profiles"].get("测试").is_none());
        assert_eq!(restored["keepDays"], 14);
        assert_eq!(restored["proxyMode"], "manual");
        assert_eq!(restored["pairs"], 3);
        assert_eq!(restored["alignA"], "left");
        assert_eq!(restored["motion"], "wipe");
        assert_eq!(restored["alignB"], "right");
        assert_eq!(restored["bg"], "#ffeedc");
        assert!(app.overlay.temporary && IsWindowVisible(sub) != 0);
        std::fs::copy(".checks/overlay.bmp", ".checks/align.bmp").unwrap();
        app.receive(0, json!({"kind":"tab","page":"main"}));
        assert!(!app.overlay.temporary && IsWindowVisible(sub) == 0);
        app.receive(0, json!({"kind":"tab","page":"style"}));
        app.cfg["pairs"] = json!(1);
        app.cfg["alignA"] = json!("center");
        app.cfg["alignB"] = json!("center");
        app.cfg["bg"] = json!("#e5e7eb");
        app.log("DEBUG", "测试日志 · 字幕窗初始化");
        assert!(journal::tail().last().unwrap().contains("测试日志"));
        ShowWindow(h, SW_SHOWNOACTIVATE);
        app.sync_view().unwrap();
        assert!(app.ui.is_some());
        panel_opacity(h, 25);
        let mut alpha = 0;
        assert_ne!(
            GetLayeredWindowAttributes(h, null_mut(), &mut alpha, null_mut()),
            0
        );
        assert_eq!(alpha, 191);
        panel_opacity(h, 0);
        assert_eq!(GetWindowLongW(h, GWL_EXSTYLE) as u32 & WS_EX_LAYERED, 0);
        app.show(true);
        let single = bounds(sub);
        app.cfg["translationOnly"] = json!(true);
        app.draw();
        let only = bounds(sub);
        assert!(app.overlay.lines[0].is_empty() && !app.overlay.lines[1].is_empty());
        assert!(only.bottom - only.top < single.bottom - single.top);
        std::fs::copy(".checks/overlay.bmp", ".checks/translation-only.bmp").unwrap();
        app.cfg["translationOnly"] = json!(false);
        app.overlay.lines = ["Hi".into(), "你好".into(), "12 ms".into()];
        app.paint();
        let short = bounds(sub);
        assert!(short.right - short.left < single.right - single.left);
        app.cfg["autoWidth"] = json!(false);
        app.cfg["width"] = json!(700);
        app.paint();
        let manual = bounds(sub);
        assert!(manual.right - manual.left > short.right - short.left);
        app.cfg["width"] = json!(380);
        app.overlay.lines = [
            "The trail follows the river, past the old stone bridge.".into(),
            "沿着河边的小路走，就能看到那座老石桥。".into(),
            "1245 ms".into(),
        ];
        app.cfg["motion"] = json!("fade");
        app.overlay.animate = true;
        app.paint();
        assert_eq!(app.overlay.pages, 1);
        let wrapped = bounds(sub);
        assert!(wrapped.bottom - wrapped.top > single.bottom - single.top);
        std::fs::copy(".checks/overlay.bmp", ".checks/wrapped.bmp").unwrap();
        std::thread::sleep(Duration::from_millis(210));
        app.overlay.frame();
        app.overlay.lines = ["x".repeat(400), "走".repeat(200), "120 ms".into()];
        app.cfg["sizeB"] = json!(52);
        app.paint();
        assert!(app.overlay.pages > 1);
        app.cfg["sizeB"] = json!(29);
        app.cfg["autoWidth"] = json!(true);
        app.cfg["pairs"] = json!(3);
        app.draw();
        let multi = bounds(sub);
        assert!(multi.bottom - multi.top > single.bottom - single.top);
        std::fs::copy(".checks/overlay.bmp", ".checks/multiline.bmp").unwrap();
        app.cfg["pairs"] = json!(10);
        app.cfg["sizeA"] = json!(12);
        app.cfg["sizeB"] = json!(12);
        app.cfg["boldA"] = json!(true);
        app.cfg["boldB"] = json!(false);
        app.receive(0, json!({"kind":"previewExample","index":0}));
        assert_eq!(app.overlay.history.len(), 9);
        assert!(examples()[0].contains(&app.overlay.lines[0]));
        let full = bounds(sub);
        let monitor = overlay::work(&full);
        assert!(full.top >= monitor.top && full.bottom <= monitor.bottom);
        app.cfg["pairs"] = json!(1);
        app.cfg["sizeA"] = json!(21);
        app.cfg["sizeB"] = json!(29);
        app.cfg["from"] = json!("ja");
        app.cfg["to"] = json!("zh");
        app.cfg["boldB"] = json!(true);
        app.cfg["autoWidth"] = json!(false);
        app.cfg["width"] = json!(820);
        app.draw();
        assert_eq!(app.overlay.lines[0], examples()[0][2]);
        assert_eq!(app.overlay.lines[1], examples()[0][1]);
        app.latest = Some(json!({"a":"previous","b":"历史"}));
        app.cfg["translationOnly"] = json!(true);
        app.draw();
        assert!(app.overlay.lines[0].is_empty());
        assert_eq!(app.overlay.lines[1], examples()[0][1]);
        app.latest = None;
        app.cfg["translationOnly"] = json!(false);
        app.draw();
        let plain = std::fs::read(".checks/overlay.bmp").unwrap();
        std::fs::copy(".checks/overlay.bmp", ".checks/overlay-long.bmp").unwrap();
        overlay::proc(sub, WM_MOUSEMOVE, 0, 0);
        app.paint();
        let hovered = std::fs::read(".checks/overlay.bmp").unwrap();
        assert_ne!(plain.len(), 0);
        assert!(plain != hovered);
        std::fs::copy(".checks/overlay.bmp", ".checks/overlay-pin.bmp").unwrap();
        overlay::proc(sub, 0x02a3, 0, 0);
        app.paint();
        assert!(std::fs::read(".checks/overlay.bmp").unwrap() == plain);
        overlay::proc(sub, WM_NCRBUTTONUP, 0, 0);
        let mut context = MSG::default();
        let mut menu = false;
        while PeekMessageW(&mut context, h, WAKE, WAKE, PM_REMOVE) != 0 {
            if context.wParam == OVERLAY_MENU {
                menu = true;
            }
        }
        assert!(menu);
        app.cfg["boldA"] = json!(false);
        app.cfg["boldB"] = json!(false);
        app.draw();
        assert!(std::fs::read(".checks/overlay.bmp").unwrap() != plain);
        for _ in 0..8 {
            overlay::proc(sub, WM_MOUSEWHEEL, 15usize << 16, 0);
        }
        let mut wheel = MSG::default();
        let mut delivered = false;
        while PeekMessageW(&mut wheel, h, WAKE, WAKE, PM_REMOVE) != 0 {
            if wheel.wParam == SCROLL && wheel.lParam > 0 {
                delivered = true;
            }
        }
        assert!(
            delivered,
            "the first complete detent must not wait for a timer"
        );
        overlay::proc(sub, WM_MOUSEWHEEL, 120usize << 16, 0);
        overlay::proc(sub, WM_MOUSEWHEEL, 120usize << 16, 0);
        overlay::proc(sub, WM_TIMER, overlay::WHEEL_FRAME, 0);
        assert_ne!(PeekMessageW(&mut wheel, h, WAKE, WAKE, PM_REMOVE), 0);
        assert_eq!((wheel.wParam, wheel.lParam), (SCROLL, 2));
        ShowWindow(h, SW_MINIMIZE);
        app.sync_view().unwrap();
        assert_eq!(IsWindowVisible(h), 0);
        assert_ne!(IsWindowVisible(sub), 0);
        assert!(app.ui.is_some() && app.minimized);
        assert!(tray::dispatch(h, WM_APP + 28, NIN_SELECT_TEST));
        let mut msg = MSG::default();
        let mut opened = false;
        while PeekMessageW(&mut msg, h, WAKE, WAKE, PM_REMOVE) != 0 {
            if msg.wParam == tray::OPEN {
                restore(h);
                opened = true;
            }
        }
        assert!(opened);
        app.sync_view().unwrap();
        assert!(app.ui.is_some() && !app.minimized && IsWindowVisible(h) != 0 && IsIconic(h) == 0);
        app.cfg["tray"] = json!(false);
        ShowWindow(h, SW_MINIMIZE);
        app.sync_view().unwrap();
        assert_ne!(IsWindowVisible(h), 0);
        assert!(app.ui.is_some());
        drop(app);
        DestroyWindow(sub);
        DestroyWindow(h);
    }
}
const NIN_SELECT_TEST: isize = 1024;

#[test]
#[ignore = "Requires packaged worker"]
fn kill_on_stop() {
    use windows_sys::Win32::System::Threading::{
        OpenProcess, WaitForSingleObject, PROCESS_SYNCHRONIZE,
    };
    let (tx, _rx) = mpsc::channel();
    let config = json!({"source":"file","file":std::env::current_dir().unwrap().join(".checks/speech.wav"),
        "service":"local","from":"en","to":"zh","pace":"normal","asr":"local","mode":"tiny"});
    unsafe {
        let h = window(false);
        let job = worker::start(&config, 1, Bus { hwnd: h as _, tx }).unwrap();
        let process = OpenProcess(PROCESS_SYNCHRONIZE, 0, job.pid());
        assert!(!process.is_null());
        std::thread::sleep(Duration::from_millis(850));
        assert_eq!(WaitForSingleObject(process, 0), WAIT_TIMEOUT);
        drop(job);
        assert_eq!(WaitForSingleObject(process, 2500), WAIT_OBJECT_0);
        CloseHandle(process);
        DestroyWindow(h);
    }
}
