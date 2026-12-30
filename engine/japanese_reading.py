"""Optional local readings. Never modify the transcript, the prompt or the SRT."""
from functools import lru_cache
import re
import threading

_KANJI = re.compile(r'[一-鿿々ヶ]')
_KANA = re.compile(r'[ぁ-ヿ]')
_BASE = dict(zip(
    'あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわゐゑをん'
    'がぎぐげござじずぜぞだぢづでどばびぶべぼぱぴぷぺぽゔぁぃぅぇぉゃゅょゎ',
    ('a i u e o ka ki ku ke ko sa shi su se so ta chi tsu te to na ni nu ne no '
     'ha hi fu he ho ma mi mu me mo ya yu yo ra ri ru re ro wa i e o n '
     'ga gi gu ge go za ji zu ze zo da ji zu de do ba bi bu be bo pa pi pu pe po '
     'vu a i u e o ya yu yo wa').split(),strict=True))
_PAIRS = {c+y:stem+v for c,stem in zip('きぎしじちぢにひびぴみり','ky gy sh j ch j ny hy by py my ry'.split())
          for y,v in zip('ゃゅょ','auo')}
_PAIRS.update(dict(zip('ふぁ ふぃ ふぇ ふぉ しぇ じぇ ちぇ てぃ でぃ うぃ うぇ うぉ つぁ つぃ つぇ つぉ ゔぁ ゔぃ ゔぇ ゔぉ とぅ どぅ'.split(),
                       'fa fi fe fo she je che ti di wi we wo tsa tsi tse tso va vi ve vo tu du'.split())))


def hira(s):
    return ''.join(chr(ord(c)-96) if 'ァ' <= c <= 'ヶ' else c for c in s)


def latin(s):
    out = ''
    double = False
    i = 0
    while i < len(s):
        c = s[i]
        if c == 'っ':
            double = True
        elif c == 'ー' and out and out[-1] in 'aeiou':
            out += out[-1]
        else:
            part = _PAIRS.get(s[i:i+2])
            if part:
                i += 1
            else:
                part = _BASE.get(c,c)
            if double and part[0] not in 'aeioun':
                out += 't' if part.startswith('ch') else part[0]
            if c == 'ん' and s[i+1:i+2] in set('あいうえおやゆよ'):
                part = "n'"
            double = False
            out += part
        i += 1
    return out


def annotate(word, reading, mode, particle=False):
    if mode == 'romaji':
        return latin({'は':'わ','へ':'え','を':'お'}.get(word,reading) if particle else reading)
    # Leave kana prefixes/suffixes below the baseline, including okurigana.
    if not _KANJI.search(word):
        return ''
    base = hira(word)
    while base and reading and base[-1] == reading[-1]:
        base, reading = base[:-1], reading[:-1]
    while base and reading and base[0] == reading[0]:
        base, reading = base[1:], reading[1:]
    return reading


class Reader:
    def __init__(self, mode, notify):
        self.mode = mode
        self.notify = notify
        self.tokenizer = None
        self.lock = threading.Lock()
        self.cached = lru_cache(maxsize=128)(self._read)
        threading.Thread(target=self._init,daemon=True).start()

    def _init(self):
        try:
            from janome.tokenizer import Tokenizer
            self.tokenizer = Tokenizer(mmap=True)
        except Exception:
            self.notify('日语注音词典加载失败，已保留原文')

    def __call__(self, text):
        if (not self.tokenizer or not text or len(text)>512 or text.startswith('🎵')
                or not (_KANJI.search(text) or _KANA.search(text))):
            return []
        try:
            with self.lock:
                return self.cached(text)
        except Exception:
            return []

    def _read(self, text):
        marks = []
        start = 0
        for token in self.tokenizer.tokenize(text):
            word = token.surface
            pos = text.find(word,start)
            if pos < 0:
                break
            start = pos+len(word)
            raw = token.reading
            if not raw or raw == '*':
                if not _KANA.search(word) or _KANJI.search(word):
                    continue
                raw = word
            if not _KANA.search(raw):
                continue
            sound = annotate(word,hira(raw),self.mode,token.part_of_speech.startswith('助詞,'))
            if not sound or len(sound)>64:
                continue
            if self.mode == 'kana':
                first = _KANJI.search(word).start()
                last = len(word)-_KANJI.search(word[::-1]).start()
                pos, word = pos+first, word[first:last]
            marks.append([pos,word,sound])
        return marks
