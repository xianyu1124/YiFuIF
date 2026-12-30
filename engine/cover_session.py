"""Local singing probes and dynamic cue scheduling, independent of session recording."""
import bisect
from queue import Full, Empty, SimpleQueue
import threading
import time

import numpy as np
from cover_match import CoverClock, Phrase
from cover_search import Library
from lyric_sync import VocalProbe
from stream_translator_gpt.common import TranslationTask


class CoverSession:
    def __init__(self, owner, cfg, fetch, fallback):
        self.owner = owner
        self.library = Library(owner.target, cfg.get('coverOnline') is True, fetch, fallback)
        self.library.trace = self.trace
        self.library.first_sheet = lambda elapsed: owner.emit('performance', sheetMs=elapsed)
        self.probe = VocalProbe()
        self.probes = self.sent = 0
        self.probe_cost = 0
        mode = '联网短句' if self.library.online else '仅本地'
        self.trace(f'启动 · {mode} · 提前 {round(owner.lead*1000)} ms')
        self.answers = SimpleQueue()
        self.prefetch = None
        self.pending = False
        self.state = None
        self.reset()

    def trace(self, message):
        self.owner.emit('diagnostic', text='[歌回] '+message)

    def reset(self):
        self.next_probe = 0
        self.try_english = False
        self.english_sheet = False
        self.follow_probes = 0
        self.probes = 0
        self.announced = None
        self.next_retry = 0
        self.cache = {}
        self.status('listening')

    def status(self, state):
        song = self.owner.song
        title = song[1] if song else ''
        timeline = self.owner.timeline
        rate = round(100*timeline.rate) if timeline and timeline.ready else 0
        status = (state, title, rate)
        if self.state != status:
            if not self.state or self.state[0] != state:
                labels = {'listening':'等待唱词','query':'查询中','network':'联网异常',
                          'missing':'本地目录为空','tracking':'已定位','holding':'等待重新定位',
                          'pending':'候选冲突','error':'识别异常'}
                self.trace('状态 · '+labels.get(state,'等待'))
            self.state = status
            self.owner.emit('songStatus', state=state, title=title, rate=rate)

    def transcribe(self, task, model):
        # Only the consumer thread may borrow the current Whisper session.
        # Never dispatch an internal probe to an ASR provider or a recorder.
        if task.generation != self.owner.generation:
            self.pending = False
            return
        try:
            started = time.monotonic()
            probe = self.probe
            if hasattr(model, 'release_segment') and hasattr(model, 'transcribe'):
                probe = VocalProbe()
                model.release_segment()
                probe.model = model
            try:
                # A Japanese streamer can sing in English. Language detection
                # belongs to the song, never to the conversation settings.
                # Keep a single decoder pass per probe. A weak language vote
                # over an instrumental intro can bounce between languages.
                # Try English on the NEXT window, returning to auto on the
                # following one. A forced language is never matching evidence.
                following = bool(getattr(task,'current',None))
                if following:
                    self.follow_probes += 1
                english = (following and self.english_sheet and self.follow_probes % 3
                           and not getattr(task,'recheck',False)) or (not following and self.try_english)
                words = probe.words(task.audio, task.time_range[0], 'en' if english else 'auto')
                task.detected = probe.language
                task.language_score = round(probe.probability*100)
                task.english_pass = bool(english)
                if task.generation == self.owner.generation:
                    self.try_english = (not following and not english
                        and task.detected not in (None,'en') and task.language_score < 72
                        and (task.language_score < 48 or task.detected not in ('ja','zh','ko')
                             or not words))
            finally:
                if probe is not self.probe:
                    model.release_segment()
            task.elapsed = round((time.monotonic()-started)*1000)
            self.probe_cost = task.elapsed/1000
            task.borrowed = probe is not self.probe
            threading.Thread(target=self.resolve, args=(task, words), daemon=True).start()
        except Exception as exc:
            self.trace(f'唱词识别失败 · {type(exc).__name__}')
            self.answers.put((task.generation, None, [], 'error'))
            self.pending = False

    def resolve(self, task, words):
        try:
            gen = task.generation
            active = lambda: gen == self.owner.generation
            if not active():
                return
            if words is None:
                result = self.library.match(gen,Phrase([]),task.time_range[1],task.current,active,retry=True)
                self.answers.put((gen, *result))
                return
            if active():
                self.library.load()
                reference = self.library.references.match(task.audio)
                if reference:
                    song, position = reference
                    self.answers.put((gen, song, [], 'tracking', (task.time_range[0],position)))
                elif active():
                    phrase = Phrase(words)
                    self.probes += 1
                    if getattr(task,'english_pass',False) and not task.current and self.probes<=8:
                        self.trace(f'英语复核 · 可反查 {len(phrase.queries)} 段')
                    if self.probes <= 3 or self.probes % 4 == 0:
                        engine = '当前模型' if getattr(task,'borrowed',False) else '本地 Tiny'
                        elapsed = getattr(task,'elapsed',0)
                        code = getattr(task, 'detected', '') or 'auto'
                        confidence = getattr(task,'language_score',0)
                        status = 'en 复核' if getattr(task,'english_pass',False) else f'{code} {confidence}%'
                        self.trace(f'唱词检测 {self.probes} · {engine} · 语种 {status} · {len(phrase.key)} 字 · 可反查 {len(phrase.queries)} 段 · {elapsed} ms')
                    result = self.library.match(gen, phrase, task.time_range[1], task.current, active,
                                                recheck=getattr(task, 'recheck', False))
                    self.answers.put((gen, *result, None, phrase))
        except Exception as exc:
            self.trace(f'歌词匹配失败 · {type(exc).__name__}')
            self.answers.put((task.generation, None, [], 'error'))
        finally:
            self.pending = False

    def warm(self, clock, now):
        if not self.prefetch or not self.owner.auto_translate or not clock.ready or clock.hold:
            return
        i = bisect.bisect_right(clock.times, clock.position(now+self.owner.lead))
        self.cache = {j:f for j,f in self.cache.items() if i-1 <= j <= i+1}
        for j in range(i, min(i+2, len(clock.lines))):
            t, text, dst = clock.lines[j]
            if not dst and j not in self.cache and t-clock.position(now) < 12:
                try:
                    self.cache[j] = self.prefetch(text)
                except RuntimeError:
                    self.prefetch = None
                    break

    def translation(self, index):
        job = self.cache.pop(index, None)
        if job and job.done() and not job.cancelled() and not job.exception():
            return job.result() or ''
        return ''

    def tick(self, stamp, now):
        owner = self.owner
        try:
            gen, song, hits, state, *ref = self.answers.get_nowait()
        except Empty:
            gen = None
        if gen == owner.generation:
            if song:
                if (not owner.timeline or owner.song != (song.artist, song.title)
                        or not owner.timeline.ready and owner.timeline.song.lines is not song.lines):
                    owner.song = (song.artist, song.title)
                    owner.timeline = CoverClock(song, owner.lead)
                    # Only bias alignment for predominantly Latin lyrics
                    # with common English words. Keep checking for medleys.
                    self.follow_probes = 0
                    english_words = {'the','you','your','are','with','this','that','and','my','me','to','of'}
                    terms = {w.strip(',.!?').casefold() for _,line,_ in song.lines for w in line.split()}
                    self.english_sheet = (len(terms & english_words)>=3 and bool(song.body)
                                          and sum(c.isascii() for c in song.body)>.95*len(song.body))
                    paired = sum(bool(line[2]) for line in song.lines)
                    self.trace(f'确认歌名 · 时间轴 {len(song.lines)} 句 · 已有对译 {paired} 句')
                    self.cache = {}
                    if self.announced != song.work:
                        self.announced = song.work
                        text = '🎵 '+song.title+(' · '+song.artist if song.artist else '')
                        owner.enqueue(stamp, text, now+2.5)
                clock = owner.timeline
                previous = clock.position(now) if clock.ready else None
                suspect = clock.suspect
                if ref and ref[0] is not None:
                    clock.reference(*ref[0], 1., now)
                    changed = True
                else:
                    changed = clock.update(hits, now)
                if changed:
                    state = 'tracking'
                    offset = round(1000*(clock.position(now)-previous)) if previous is not None else 0
                    self.trace(f'动态校准 · 锚点 {len(clock.anchors)} · 速度 {clock.rate:.3f} · 修正 {offset:+d} ms')
                if clock.suspect and clock.suspect != suspect:
                    self.trace('单句位置冲突 · '+('暂停等待复核' if clock.hold else '继续跟随并复核'))
            if len(ref) == 2 and owner.timeline and owner.timeline.verify_fragment(ref[1], now):
                state = 'tracking'
                if owner.timeline.ready and self.probes % 4 == 0:
                    self.trace('唱词片段与当前位置一致 · 保持原速度')
            if owner.timeline and (owner.timeline.hold or not owner.timeline.ready) and state not in ('error','network'):
                state = 'holding'
            self.status(state)
        clock = owner.timeline
        if clock:
            # Keep the clock advancing between ASR passes and across brief dips.
            clock.continuous = owner.active
            held = clock.hold
            owner.schedule(stamp, now)
            if clock.hold:
                if not held:
                    self.trace('跟随超时 · 保留定位等待复核')
                self.status('holding')
            self.warm(clock, now)
            if clock.checked_at is not None and now-clock.checked_at > clock.follow_limit()+15:
                owner.timeline = owner.song = clock = None
                self.cache = {}
                self.status('listening')
        if self.library.loaded and not self.library.songs and not self.library.online:
            self.status('missing')
            return
        # Consume text replies as soon as they arrive. No new Whisper pass
        # and no second HTTP request is needed to confirm the original lines.
        if (not self.pending and now >= self.next_retry and not self.library.replies.empty()
                and (not clock or not clock.ready or clock.hold)):
            self.pending = True
            self.next_retry = now+.12
            task = TranslationTask(None, (now,now))
            task.generation = owner.generation
            task.current = None
            threading.Thread(target=self.resolve, args=(task, None), daemon=True).start()
            return
        if self.pending or now < self.next_probe or len(owner.history) < 125 or owner.quiet > 2:
            return
        audio = np.concatenate(owner.history)
        task = TranslationTask(audio, (now-len(audio)/16000, now))
        task.music = 'coverProbe'
        task.generation = owner.generation
        task.current = clock.song if clock and clock.ready and not clock.hold else None
        task.recheck = bool(task.current and clock.checked_at is not None and now-clock.checked_at >= 14)
        self.pending = True
        try:
            owner.tasks.put_nowait(task)
            # Search more often before lock on fast hardware, keeping slow
            # machines and steady-state playback at their normal cadence.
            interval = 3.6 if task.current and not task.recheck else 2.1
            self.next_probe = now+max(interval, min(5., self.probe_cost*3))
        except Full:
            self.pending = False
            self.next_probe = now+.5
