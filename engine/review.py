"""Private per-direction correction rules and short-lived cue audio."""
import base64
import json
import os
import re
import threading
from typing import NamedTuple
from glossary import splits_compound


def _join(parts, language):
    cjk = language in ('zh', 'ja', 'yue')
    out = ''
    for part in parts:
        if not part:
            continue
        if out:
            if out[-1] not in '。！？!?….,，、:：;；」』”':
                out += '。' if cjk else '.'
            if not cjk:
                out += ' '
        out += part
    return out


class Frame(NamedTuple):
    """Translate one contiguous gap, then put back confirmed translations."""
    query: str
    before: str
    after: str
    language: str

    def complete(self, result):
        # Never present an incomplete translation as the whole caption.
        return _join((self.before, result.strip(), self.after), self.language) if result and result.strip() else ''


class Rules:
    def __init__(self, entries):
        self.sentences = {}
        words = {}
        for row in entries:
            key = row['heard']
            if row['phrase']:
                words[key] = row['source']
            else:
                self.sentences[key] = row['source'], row['target']
        # Escape literal terms, prefer the longest, and never reprocess a replacement.
        self.words = words
        def literal(term):
            word = r'[a-zA-Z0-9_]'
            left = f'(?<!{word})' if re.fullmatch(word, term[0]) else ''
            right = f'(?!{word})' if re.fullmatch(word, term[-1]) else ''
            return left + re.escape(term) + right
        self.pattern = re.compile('|'.join(literal(w) for w in sorted(words, key=len, reverse=True))) if words else None

    def _sentence(self, text):
        if text in self.sentences:
            return self.sentences[text]
        # A declarative stop is often absent in Whisper output. Do not
        # conflate a question, an exclamation or an ellipsis with a statement.
        stem = text.rstrip('。．.')
        if len(stem) < 3 or len(text)-len(stem) > 1:
            return None
        hits = [self.sentences[k] for k in (stem, stem+'。', stem+'．', stem+'.') if k in self.sentences]
        if len(hits) != 1:
            return None
        source, target = hits[0]
        if stem != text and source[-1] not in '。．.!?！？':
            source += text[-1]
        return source, target

    def _words(self, text):
        if self.pattern:
            # Bound the output even for thousands of one-character matches.
            parts, end, size = [], 0, len(text)
            for hit in self.pattern.finditer(text):
                if splits_compound(text,hit.start(),hit.end()):
                    continue
                sub = self.words[hit[0]]
                size += len(sub) - len(hit[0])
                if size > 8192:
                    return text
                parts.extend((text[end:hit.start()], sub))
                end = hit.end()
            if parts:
                return ''.join(parts)+text[end:]
        return text

    def resolve(self, text, language, words=True):
        correct = self._words if words else str
        if not self.sentences:
            return correct(text), '', None
        hit = self._sentence(text)
        if hit:
            return hit[0], hit[1], None
        # A turn can contain another speaker's question and a saved answer.
        # Only split at explicit sentence ends, never a substring, decimal,
        # abbreviation, pause comma or an approximate text similarity.
        parts = re.split(r'(?<=[。！？!?])(?![。！？!?」』”])', text)
        if len(parts) <= 1 or len(parts) > 16:
            return correct(text), '', None
        pieces = []
        found = False
        for raw in parts:
            part = raw.strip()
            if not part:
                continue
            hit = self._sentence(part)
            source, fixed = hit or (correct(part), '')
            found |= hit is not None
            pieces.append((raw[:len(raw)-len(raw.lstrip())]+source, fixed))
        if not found:
            return correct(text), '', None
        source = ''.join(s for s, _ in pieces)
        if len(source) > 8192 or sum(len(t) for _, t in pieces) > 8192:
            return correct(text), '', None
        missing = [i for i, (_, t) in enumerate(pieces) if not t]
        if not missing:
            return source, _join((t for _, t in pieces), language), None
        first, last = missing[0], missing[-1]
        # One caption must never multiply online requests. If a correction is
        # surrounded by two different untranslated spans, translate in context.
        if first == 0 and last == len(pieces)-1:
            return source, '', None
        query = ''.join(s for s, _ in pieces[first:last+1]).strip()
        before = _join((t for _, t in pieces[:first]), language)
        after = _join((t for _, t in pieces[last+1:]), language)
        return source, '', Frame(query, before, after, language)

    def match(self, text):
        return self.resolve(text, 'en')[:2]


class Review:
    def __init__(self, cfg, changes=None, end_recording=None):
        self.route = cfg['from'] + '-' + cfg['to']
        self.reverse = cfg['to'] + '-' + cfg['from']
        self.end_recording = end_recording
        self.load(cfg.pop('_review', {}))
        if changes is not None:
            threading.Thread(target=self.listen, args=(changes,), daemon=True).start()

    def load(self, payload):
        rows = payload.get('rows', [])
        groups = {}
        for row in rows:
            if row['route'] in (self.route, self.reverse):
                groups.setdefault(row['route'], []).append(row)
        self.routes = {key: Rules(group) for key, group in groups.items()}
        self.audio = payload.get('audio') is True

    def listen(self, messages):
        try:
            for message in messages:
                if message.get('endRecording') is True:
                    if self.end_recording:
                        self.end_recording()
                    continue
                self.load(message)
        except (ValueError, TypeError, KeyError, IndexError, OSError):
            # Retain the previous snapshot if the control pipe is interrupted.
            return

    def apply(self, text, reverse=False):
        return self.resolve(text, reverse)[:2]

    def resolve(self, text, reverse=False, *, words=True):
        route = self.reverse if reverse else self.route
        rules = self.routes.get(route)
        return rules.resolve(text, route.split('-')[1], words) if rules else (text, '', None)


def pipe_messages():
    # Avoid holding a CRT descriptor lock during a blocking read. Native ML
    # libraries can inspect stdin when their DLLs are first initialized.
    if os.name == 'nt':
        import ctypes as c
        import msvcrt
        handle = c.c_void_p(msvcrt.get_osfhandle(0))
        import time
        available = c.c_uint32()
        peek = c.WinDLL('kernel32').PeekNamedPipe
        def receive():
            while peek(handle, None, 0, None, c.byref(available), None):
                if available.value:
                    return os.read(0, min(available.value, 65536))
                time.sleep(.08)
            return b''
    else:
        def receive():
            return os.read(0, 65536)
    pending = bytearray()
    while True:
        chunk = receive()
        if not chunk:
            return
        pending.extend(chunk)
        while b'\n' in pending:
            raw, _, pending = pending.partition(b'\n')
            yield json.loads(raw)
        if len(pending) > 64 * 1024 * 1024:
            return


def capture(task, audio=None):
    """Keep the time-aligned PCM only until the final caption is sent to the host."""
    import numpy as np
    if audio is None:
        audio = task.audio
    if audio is None or getattr(task, 'clip', None):
        return
    start, end = task.time_range
    length = min(round((end-start)*16000), 61*16000)
    if length <= 0 or len(audio) == 0:
        return
    # Trim the ASR context from the previous sentence.
    samples = np.asarray(audio, dtype=np.float32).reshape(-1)[-length:]
    task.clip = (np.clip(samples, -1, 1)*32767).astype('<i2').tobytes()


def metadata(task, review, reverse):
    info = dict(route=review.reverse if reverse else review.route)
    if getattr(task, 'corrected', False):
        info.update(heard=task.heard, corrected=True)
    if review.audio and getattr(task, 'clip', None):
        info['pcm16'] = base64.b64encode(task.clip).decode('ascii')
        task.clip = None
    return info
