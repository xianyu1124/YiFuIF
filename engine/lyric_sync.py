"""Timed lyric files and bounded, local-only alignment of a known song."""
import bisect
from itertools import chain
import json
import os
from pathlib import Path
import re
import unicodedata

STAMP = re.compile(r'\[(\d{1,3}):([0-5]\d)(?:[.:](\d{1,3}))?\]')
OFFSET = re.compile(r'^\s*\[offset:\s*([+-]?\d{1,7})\s*\]', re.I | re.M)
WORD = re.compile(r'<\d{1,3}:[0-5]\d(?:[.:]\d{1,3})?>')
LIMIT = 1024 * 1024


def parse_lrc(text, target="zh"):
    """Preserve repeated lines, paired translations and millisecond offsets."""
    if not isinstance(text, str) or len(text) > LIMIT:
        return []
    offset = OFFSET.search(text)
    shift = int(offset[1]) if offset else 0
    lines = {}
    for raw in text.splitlines()[:3000]:
        if not raw or len(raw) > 4096 or '[' not in raw:
            continue
        content = ' '.join(WORD.sub('', STAMP.sub('', raw)).strip('\ufeff').split())
        if not content or len(content) > 500 or content == '//' or not content.isprintable():
            continue
        for mins, seconds, fraction in STAMP.findall(raw)[:10]:
            ms = (int(mins)*60 + int(seconds))*1000 + int((fraction or '0').ljust(3, '0')) - shift
            if ms < -1000 or ms > 86400000 or len(lines) >= 6000:
                continue
            group = lines.setdefault(max(0, ms), [])
            if content not in group and len(group) < 3:
                group.append(content)
    return [(ms/1000, group[0], next((x for x in group[1:] if matches_target(x, target)),
                                   group[1] if len(group)>1 else ''))
            for ms, group in sorted(lines.items())]


def chinese(text):
    return bool(re.search(r'[\u3400-\u9fff]', text)) and not re.search(r'[\u3040-\u30ff\uac00-\ud7af]', text)


# A Latin script alone can mean romaji or another language. Use common
# English words on the original sheet, never on the paired translation.
_EN_WORDS = frozenset("""
the you your yours you're you've you'll my me we our us i i'm i've i'll i'd he she his her they their them
it's this that these those with for from of and but or to on in is are am was were be been have has had do
don't doesn't didn't will would could should can can't not never when what where who why how there here then
that's let's we're all just still through under out into if now want make know love heart time light
night day world sky rain stars dreams forever away again feel see find stay come tonight home hello goodbye
sunshine before morning after waiting walk running every little thing believe always because please take
""".split())


def _latin_words(text):
    text = unicodedata.normalize('NFKC', text).casefold().replace('’', "'")
    if any(c.isalpha() and not c.isascii() for c in text):
        return set()
    return set(re.findall(r"[a-z]+(?:'[a-z]+)?", text))


def _english(words):
    hits = words & _EN_WORDS
    # Short words such as "to" and "me" are also common in romanized Japanese.
    return len(hits) >= 2 or any(len(word) >= 3 for word in hits)


def matches_target(text, target, explicit=False):
    if target == 'zh':
        return chinese(text)
    if target == 'en':
        words = _latin_words(text)
        return bool(words) and (explicit or _english(words))
    return False


def combine(lines, translation='', target='zh', explicit=False):
    """A separate translation must have a unique nearby timestamp, never just a matching index."""
    pairs = parse_lrc(translation, target) if target in ('zh','en') else []
    times = [row[0] for row in pairs]
    out = []
    for i, (t, original, paired) in enumerate(lines):
        dst = paired if matches_target(paired, target) else ''
        if times:
            ix = bisect.bisect_left(times, t)
            # Two candidates can both sit on the same side of the cue.
            # Accept an exact timestamp or a single unambiguous neighbour.
            left = bisect.bisect_left(times, t-.32)
            right = bisect.bisect_right(times, t+.32)
            exact = ix < len(times) and times[ix] == t
            if exact or right-left == 1:
                j = ix if exact else left
                distance = abs(times[j]-t)
                if all(abs(times[j]-lines[k][0]) > distance for k in (i-1, i+1) if 0 <= k < len(lines)):
                    if matches_target(pairs[j][1], target, explicit):
                        dst = pairs[j][1]
        out.append((t, original, dst if dst != original else ''))
    return out


def _read(path):
    try:
        if path.is_symlink() or not path.is_file() or path.stat().st_size > LIMIT:
            return ''
        with path.open('rb') as file:
            raw = file.read(LIMIT + 1)
        if len(raw) <= LIMIT:
            return raw.decode('utf-16' if raw.startswith((b'\xff\xfe', b'\xfe\xff')) else 'utf-8-sig')
    except (OSError, UnicodeError, ValueError):
        pass
    return ''


def _name(value):
    return ' '.join(unicodedata.normalize('NFKC', value).casefold().split())


def from_file(path, target):
    # Accept plain exported data, never execute a provider client or open embedded URLs.
    raw = _read(path)
    translation = ''
    if path.suffix.casefold() == '.json':
        try:
            doc = json.loads(raw)
            if isinstance(doc.get('data'), dict):
                doc = doc['data']
            def value(key):
                item = doc.get(key)
                return item.get('lyric') if isinstance(item, dict) else item
            raw = value('lrc') or value('lyric')
            translation = value('tlyric') or value('trans')
        except (ValueError, AttributeError, RecursionError):
            return []
    rows = combine(parse_lrc(raw, target), translation, target)
    if target in ('zh', 'en') and (not translation or target == 'en'):
        companion = _read(path.with_suffix('.'+target+'.lrc'))
        if companion:
            # A language-labelled local file can also fill holes in a JSON export.
            extra = combine(rows, companion, target, explicit=True)
            rows = [(t, text, dst or extra[i][2]) for i,(t,text,dst) in enumerate(rows)]
    return rows


def duration(path):
    """Bound the last lyric when the local container provides a duration."""
    try:
        import av
        with av.open(str(path), options={'protocol_whitelist': 'file'}) as media:
            if media.duration and media.duration > 0:
                return media.duration / av.time_base
    except (ImportError, ValueError, OSError, AttributeError, RuntimeError, TypeError):
        pass
    return None


def local_lines(artist, title, target, synced=None):
    # Match directory entries, not paths built from remote metadata.
    folder = Path(os.environ.get('LUMA_HOME') or Path(__file__).resolve().parents[1]/'Data')/'Lyrics'
    names = {_name(artist+' - '+title), _name(title+' - '+artist)}
    if synced is not None:
        if not synced or target not in ('zh','en'):
            return combine(synced, target=target)
        names = {name+'.'+target for name in names}
    try:
        options = []
        for index, path in enumerate(folder.iterdir()):
            if index >= 5000:
                break
            if path.suffix.lower() in ('.lrc', '.json') and _name(path.stem) in names:
                options.append(path)
        if synced is not None:
            matches = [path for path in options if path.suffix.lower() == '.lrc']
            return combine(synced, _read(matches[0]) if len(matches) == 1 else '', target, explicit=True)
        for path in sorted(options, key=lambda p: p.suffix.lower() != '.lrc'):
            lines = from_file(path, target)
            if lines:
                return lines
    except OSError:
        pass
    return combine(synced, target=target) if synced is not None else []


def normalize(text):
    return ''.join(c for c in _name(text) if c.isalnum())


class Timeline:
    """Map the captured sample clock to song seconds. All state changes run on the capture thread."""
    def __init__(self, lines, lead):
        self.lines = lines
        self.times = [row[0] for row in lines]
        words = [_latin_words(text) for _,text,_ in lines]
        latin = sum(bool(row) for row in words)
        evidence = set().union(*(row & _EN_WORDS for row in words))
        self.english_sheet = (len(evidence) >= 3 and latin >= .85 * len(lines)
                              and sum(_english(row) for row in words) >= .4 * len(lines))
        # A short line may contain no language markers at all. Only extend
        # a run to adjacent Latin lines, never across a different script.
        strong = {i for i,row in enumerate(words) if _english(row)}
        self.english_lines = strong | {i for i,row in enumerate(words) if row and (
            self.english_sheet or (i-1 in strong and i+1 in strong)
            or (i-2 in strong and i-1 in strong) or (i+1 in strong and i+2 in strong))}
        self.lead = lead
        self.at = self.ref = 0.
        self.rate = 1.
        self.ready = False
        self.last = -1
        self.candidate = self.voice = None
        self.keys = {}
        for i, (_, text, _) in enumerate(lines):
            key = normalize(text)
            if (8 if key.isascii() else 5) <= len(key) <= 120 and len(set(key)) >= 4:
                self.keys.setdefault(key, []).append(i)
        # A probe window may end halfway through a line. Only a distinctive
        # exact beginning is useful for measuring its onset.
        self.prefixes = {}
        for key, indices in self.keys.items():
            size = 13 if key.isascii() else 8
            if len(key) > size and key[:size] not in self.keys:
                self.prefixes.setdefault(key[:size], []).extend(indices)

    def position(self, now):
        return self.ref + (now - self.at) * self.rate

    def set_time(self, now, position, rate=1., player=False):
        if position is None:
            return
        if self.ready:
            delta = position - self.position(now)
            if abs(delta) < (1.5 if player else 2.5):
                position = self.position(now) + delta * (.75 if player else .35)
            elif delta < -2 and player:
                self.last = -1  # intentional seek
            if abs(delta) >= 2.5:
                self.voice = self.candidate = None
        self.at, self.ref, self.rate, self.ready = now, position, rate, True

    def follow(self, words):
        # Timestamps come from the local recognizer. Ignore partial words, short
        # coincidences and ambiguous repeats outside an already synchronized chorus.
        text, stamps = '', []
        for word, start, confidence in words:
            part = normalize(word) if confidence >= .42 else '#'
            text += part
            stamps.extend([start]*len(part))
        matches = []
        for key, indices in chain(self.keys.items(), self.prefixes.items()):
            at = text.rfind(key)
            if at < 0:
                continue
            stamp = stamps[at]
            if len(indices) == 1:
                i = indices[0]
            elif self.ready:
                close = [i for i in indices if abs(self.times[i]-self.position(stamp)) < 2.]
                if len(close) != 1:
                    continue
                i = close[0]
            else:
                continue
            matches.append((stamp, len(key), i))
        if not matches:
            return False
        stamp, length, i = max(matches)
        pos = self.times[i]
        if self.voice and (stamp <= self.voice[0]+.5 or i == self.voice[1]):
            return False
        delta = pos - self.position(stamp)
        if (not self.ready and length < 8) or (self.ready and abs(delta) > 3.):
            old = self.candidate
            self.candidate = (stamp, pos)
            if not old or stamp-old[0] < 1 or stamp-old[0] > 18 or pos <= old[1] or abs(pos-old[1]-(stamp-old[0])) > 1.6:
                return False
            if self.ready and delta < -3.:
                self.last = -1
            self.voice = None
        self.candidate = None
        if self.voice:
            gap = stamp-self.voice[0]
            ratio = (pos-self.times[self.voice[1]])/gap
            if 2.5 <= gap <= 22 and .82 <= ratio <= 1.18:
                self.rate = self.rate*.5 + ratio*.5
        self.voice = (stamp, i)
        self.at, self.ref = stamp, pos - (.2*delta if self.ready and abs(delta)<1.5 else 0.)
        self.ready = True
        return True

    def next_line(self, now):
        if not self.ready:
            return None
        # Advance in wall seconds even for a different cover tempo.
        position = self.position(now + self.lead)
        i = bisect.bisect_right(self.times, position)-1
        if i <= self.last:
            return None
        self.last = i
        start, text, translated = self.lines[i]
        end = min(start+8., self.times[i+1] if i+1 < len(self.times) else start+5.)
        # Seeking or late recognition near a line break must not flash the
        # tail of the previous line. Keep naturally short, on-time cues.
        if position >= end-.06 or (position-start > .25 and (end-position)/self.rate < .40):
            return None
        # Exports retain the sung time. A late lock cannot predate capture
        # or backfill part of the recording from before a seek.
        return (max(now, now + self.lead + (start-position)/self.rate),
                now + self.lead + (end-position)/self.rate, text, translated)


class VocalProbe:
    """Local singing pass, using Tiny or a temporarily borrowed recognizer."""
    model = None
    language = None
    probability = 0.

    def words(self, audio, start, language):
        if self.model is None:
            from faster_whisper import WhisperModel
            path = Path(__file__).resolve().parents[1]/'models'/'whisper-tiny'
            if not (path/'model.bin').is_file() or not (path/'tokenizer.json').is_file():
                raise FileNotFoundError('whisper-tiny')
            self.model = WhisperModel(str(path), device='cpu', compute_type='int8', cpu_threads=1,
                                      local_files_only=True)
        parts, info = self.model.transcribe(audio, language=language if language not in ('auto','yue') else None,
                                         no_speech_threshold=.82, no_repeat_ngram_size=6,
                                         word_timestamps=True, beam_size=1, temperature=0,
                                         condition_on_previous_text=False, max_new_tokens=92)
        self.language = getattr(info, 'language', None)
        self.probability = getattr(info, 'language_probability', 0.) or 0.
        return [(word.word, start+word.start, word.probability) for part in parts
                if part.avg_logprob >= -1.35 and part.no_speech_prob < .82 for word in part.words or ()]
