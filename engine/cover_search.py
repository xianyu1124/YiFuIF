"""In-memory lyric catalogue. Only the opt-in text resolver talks to a provider."""
from collections import deque, OrderedDict
from concurrent.futures import ThreadPoolExecutor, as_completed
from itertools import islice
import os
from pathlib import Path
from queue import SimpleQueue, Empty
import threading
import time
from urllib.parse import urlencode

from cover_match import Song, evidence, norm
from cover_reference import ReferenceBank
from lyric_sync import combine, from_file, local_lines, parse_lrc


def local_songs(target):
    root = Path(os.environ.get('LUMA_HOME') or Path(__file__).resolve().parents[1]/'Data')/'Lyrics'
    total = 0
    try:
        for path in islice(root.iterdir(), 2000):
            if path.suffix.lower() not in ('.lrc', '.json') or path.name.lower().endswith(('.zh.lrc', '.en.lrc')):
                continue
            artist, _, title = path.stem.rpartition(' - ')
            if not norm(title):
                continue
            rows = from_file(path, target)
            if len(rows) >= 2:
                yield Song(artist.strip(), title.strip(), rows), path
                total += len(rows)
                if total >= 24000:
                    break
    except OSError:
        return


def search_text(query, target, fetch, fallback, active, cache=None):
    """The search response is untrusted. Use numeric IDs on a fixed text-only endpoint."""
    api = 'https://music.163.com/api/'
    result = fetch(api+'cloudsearch/pc?'+urlencode(dict(s=query, type=1006, limit=6, offset=0)))
    if result.get('code') != 200:
        raise ValueError('search unavailable')
    seen, candidates = set(), {}
    for item in (result.get('result') or {}).get('songs', [])[:6]:
        if not active() or len(seen) >= 3:
            break
        if not isinstance(item, dict):
            continue
        artists = item.get('ar') or item.get('artists') or []
        artist = artists[0].get('name') if artists and isinstance(artists[0], dict) else None
        title, ident = item.get('name'), item.get('id')
        if type(ident) is not int or not 0 < ident < 10**16 or not all(
                isinstance(v, str) and 0 < len(v) <= 160 and v.isprintable() and norm(v)
                for v in (artist, title)):
            continue
        identity = norm(artist), norm(title)
        if identity in seen or ident in candidates:
            continue
        seen.add(identity)
        candidates[ident] = artist, title

    def download(ident):
        artist, title = candidates[ident]
        url = api+'song/lyric?'+urlencode(dict(id=ident, lv=-1, kv=-1, tv=-1))
        if not active():
            return None
        data = fetch(url)
        rows = parse_lrc((data.get('lrc') or {}).get('lyric'), target)
        if 2 <= len(rows) <= 1000:
            translated = (data.get('tlyric') or {}).get('lyric')
            paired = combine(rows, translated, target)
            if target == 'en' and any(not row[2] for row in paired):
                paired = local_lines(artist, title, target, synced=paired)
            return Song(artist, title, paired)

    # Only the coordinator writes to this session's cache. Publish each useful
    # reply immediately, independently of the slowest candidate.
    found, failure, missing = False, None, []
    with ThreadPoolExecutor(max_workers=3, thread_name_prefix='lyric') as pool:
        jobs = {}
        for ident in candidates:
            if not active():
                return
            if cache is not None and ident in cache:
                cache.move_to_end(ident)
                found = True
                yield cache[ident]
            else:
                jobs[pool.submit(download, ident)] = ident
        for future in as_completed(jobs):
            if not active():
                return
            ident = jobs[future]
            try:
                song = future.result()
            except Exception as exc:
                failure = exc
                continue
            if song is None:
                missing.append(ident)
                continue
            if cache is not None:
                cache[ident] = song
                if len(cache) > 24:
                    cache.popitem(last=False)
            found = True
            yield song
    if not found and missing and active():
        # At most one exact-title fallback, only if no usable sheet arrived.
        artist, title = candidates[next(i for i in candidates if i in missing)]
        rows = fallback(artist, title)
        if rows and 2 <= len(rows) <= 1000:
            yield Song(artist, title, local_lines(artist, title, target, synced=rows))
            return
    if not found and failure is not None:
        raise failure


class Library:
    """Match consecutive windows locally even while a remote text lookup is in flight."""
    def __init__(self, target, online, fetch, fallback):
        self.target, self.online = target, online
        self.fetch, self.fallback = fetch, fallback
        self.songs = {}
        self.references = ReferenceBank()
        self.remote = deque()
        self.cache = OrderedDict()
        self.support = {}
        self.replies = SimpleQueue()
        self.trace = lambda message: None
        self.first_sheet = lambda elapsed: None
        self.recent = deque(maxlen=8)
        self.asked = deque(maxlen=12)
        self.next_query = 0
        self.thread = None
        self.inflight = []
        self.last_started = 0.
        self.cache_lock = threading.Lock()
        self.network_error = False
        self.failures = 0
        self.loaded = False
        self.generation = self.confirmed = None
        self.last_report = -10

    def load(self):
        if not self.loaded:
            for song, path in local_songs(self.target):
                if song.identity not in self.songs:
                    self.songs[song.identity] = song
                    self.references.add(song, path)
            self.loaded = True
            self.trace(f'本地索引 · 歌词 {len(self.songs)} 首 · 伴奏 {len(self.references.entries)} 份')

    def ask(self, phrases, active):
        now = time.monotonic()
        if not self.online or now < self.next_query or not active():
            return
        # One slow candidate must not block a distinct, later line. Keep
        # the usual query cadence, with at most two overlapping searches.
        self.inflight = [t for t in self.inflight if t.is_alive()]
        if len(self.inflight) >= 2 or (self.inflight and now-self.last_started < 2):
            return
        options = {}
        for phrase in reversed(phrases):
            for q in phrase.queries:
                key = norm(q)
                if key and key not in self.asked:
                    options.setdefault(key, q)
        if not options:
            return
        key = next((k for k in options if not any(
            k in prev or prev in k for prev in self.asked)), None)
        if key is None:
            if self.inflight:
                return
            key = next(iter(options))
        query = options[key]
        self.asked.append(key)
        self.last_started = now
        # Spend the first two attempts on distinct phrases without skipping
        # a whole probe interval, then back off to the usual request rate.
        self.next_query = time.monotonic()+(2 if len(self.asked)<3 else 4)
        self.network_error = False
        generation = self.generation
        def request():
            started = time.monotonic()
            count = paired = 0
            self.trace(f'联网反查 · 短句 {len(norm(query))} 字')
            try:
                with self.cache_lock:
                    cache = self.cache.copy()
                for song in search_text(query, self.target, self.fetch, self.fallback, active, cache):
                    if not active():
                        return
                    count += 1
                    paired += int(any(line[2] for line in song.lines))
                    with self.cache_lock:
                        for ident, result in cache.items():
                            if result is song:
                                self.cache[ident] = song
                                self.cache.move_to_end(ident)
                                if len(self.cache)>24:
                                    self.cache.popitem(last=False)
                                break
                    self.replies.put((generation,song,key))
                    if count == 1:
                        elapsed = round((time.monotonic()-started)*1000)
                        self.trace(f'首份时间轴 · {elapsed} ms')
                        if active() and self.thread is threading.current_thread():
                            self.first_sheet(elapsed)
                if active():
                    if generation == self.generation and self.thread is threading.current_thread():
                        self.failures = 0
                    elapsed = round((time.monotonic()-started)*1000)
                    self.trace(f'反查完成 · 时间轴 {count} 份 · 含对译 {paired} 份 · {elapsed} ms')
            except Exception as exc:
                if active():
                    # The exception message/URL may contain the search phrase.
                    elapsed = round((time.monotonic()-started)*1000)
                    self.trace(f'反查请求异常 · {type(exc).__name__} · 已取得 {count} 份 · {elapsed} ms')
                    if not count and self.thread is threading.current_thread():
                        self.replies.put((generation,None,key))
        self.thread = threading.Thread(target=request, daemon=True)
        self.inflight.append(self.thread)
        self.thread.start()

    def busy(self):
        return any(t.is_alive() for t in self.inflight)

    def match(self, generation, phrase, now, current, active, *, retry=False, recheck=False):
        self.load()
        if generation != self.generation:
            self.recent.clear()
            self.asked.clear()
            self.next_query = self.failures = 0
            self.support.clear()
            self.network_error = False
            self.generation = generation
            self.confirmed = None
        while True:
            try:
                source, song, snippet = self.replies.get_nowait()
                if source != generation:
                    continue
            except Empty:
                break
            if song is None:
                if snippet in self.asked:
                    self.asked.remove(snippet)
                self.network_error = True
                self.failures = min(4, self.failures+1)
                self.next_query = time.monotonic()+min(12, 2**self.failures)
                continue
            if len(snippet) >= 6 and snippet in song.body:
                support = self.support.setdefault(song.identity,deque(maxlen=5))
                if not any(q in snippet or snippet in q for q,_ in support):
                    support.append((snippet,now))
            if song.identity not in self.songs:
                if len(self.remote) >= 24:
                    if current and self.remote[0] == current.identity:
                        self.remote.rotate(-1)
                    expired = self.remote.popleft()
                    self.songs.pop(expired,None)
                    self.support.pop(expired,None)
                self.remote.append(song.identity)
                self.songs[song.identity] = song
        if phrase.key:
            self.recent.append(phrase)
        phrases = [p for p in self.recent if p.stamps[-1] >= now-20]
        if current:
            hits = phrase.hits(current)
            if not recheck or any(h.score >= .75 for h in hits):
                return current, hits, 'tracking'
        if not self.songs and not self.online:
            return None, [], 'missing'
        # A single matching line is not enough for an online result. It was
        # used as the search query, so it is not independent confirmation.
        ranked, titles = [], {}
        weak = 0
        for song in self.songs.values():
            hits = [h for p in phrases for h in p.hits(song) if now-22 <= h.stamp <= now+.3]
            if not hits:
                continue
            score, path = evidence(song, hits)
            remote = song.identity in self.remote
            known = song.work == self.confirmed
            changing = self.confirmed is not None and not known
            # A medley may change songs without a quiet gap. Require three
            # aligned distinct lines before replacing a previously confirmed work.
            if changing and len(path) < 3:
                weak += 1
                continue
            if not changing and not current and score <= 1:
                clear = [h for h in hits if h.score >= .81 and len(h.key) >= 5]
                if any(a.key != b.key and len(a.key)+len(b.key) >= 12
                       and 0 < b.index-a.index <= 3 and 1 <= b.stamp-a.stamp <= 20
                       for a in clear for b in clear):
                    titles.setdefault(song.work, song)
            # Two independently searched phrases must both occur in the
            # sheet. Overlapping fragments of the same line count once.
            matched_rows = set()
            for q,stamp in self.support.get(song.identity, ()):
                if now-stamp <= 42:
                    row = next((i for i,key in enumerate(song.keys) if q in key), None)
                    if row is not None:
                        matched_rows.add(row)
            corroborated = len(matched_rows) >= 2
            if corroborated and not changing and not current:
                titles.setdefault(song.work,song)
            if not score or (remote and not known and not corroborated and score <= 1):
                weak += 1
                continue
            if max(h.stamp for h in path or hits) < now-18:
                continue
            fit = 0
            if len(path) >= 2:
                a,b = path[-2:]
                gap = song.lines[b.index][0]-song.lines[a.index][0]
                fit = max(0, 1-abs(gap-(b.stamp-a.stamp)))
            translated = sum(bool(r[2]) for r in song.lines)/len(song.lines)
            boost = (.2 if known else 0) + (.22 if corroborated else 0)
            ranked.append((score + boost, song, hits, fit+translated, path))
        ranked.sort(key=lambda r: r[0], reverse=True)
        if ranked:
            top = ranked[0][0]
            close = [row for row in ranked if row[0] >= top-.14]
            first = close[0][1]
            if all(first.work == r[1].work or (first.identity in self.remote
                   and r[1].identity in self.remote and first.same_work(r[1])) for r in close):
                _, chosen, matched, _, path = max(close, key=lambda r: (len(r[4]), r[3], -len(r[1].title)))
                if current and (current.same_work(chosen) or len(path) < 3):
                    return current, phrase.hits(current), 'tracking'
                self.confirmed = chosen.work
                if not current and path:
                    self.trace(f'唱词复核 · 对齐 {len(path)} 句 · 同曲版本 {len(close)} 份')
                return chosen, matched, 'tracking' if path else 'holding'
        if current:
            if recheck and not retry and phrase.queries:
                self.ask([phrase], active)
            return current, [], 'tracking'
        if not ranked and titles:
            song = min(titles.values(),key=lambda s:len(s.title))
            if all(song.work == s.work or (s.identity in self.remote and
                   song.identity in self.remote and song.same_work(s)) for s in titles.values()):
                self.confirmed = song.work
                return song, [], 'holding'
        # Tied or insufficient candidates must not suppress future searches.
        if not retry:
            self.ask([p for p in phrases if p.stamps[-1] >= now-10], active)
        if ranked or titles or weak:
            if self.last_report+10 <= now:
                self.last_report = now
                works = len({r[1].work for r in ranked})
                self.trace(f'等待补证 · 可选 {len(ranked)} · 曲名组 {works} · 证据不足 {weak}')
            if not self.busy() and not self.network_error:
                return None, [], 'pending'
        state = 'query' if self.busy() else 'network' if self.network_error else 'listening'
        return None, [], state
