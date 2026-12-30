"""Local lyric matching and alignment on the capture sample clock."""
from bisect import bisect_right
from collections import Counter, defaultdict
from dataclasses import dataclass
from difflib import SequenceMatcher
import re
from statistics import median
import unicodedata

from lyric_sync import Timeline


def norm(text):
    # Fold width, case and kana. Keep word order and kanji, drop punctuation.
    return ''.join(chr(ord(c)-96) if 'ァ' <= c <= 'ヶ' else c
                   for c in unicodedata.normalize('NFKC', text).casefold() if c.isalnum())


def distinct(key):
    return (len(key) >= (8 if key.isascii() else 5) and len(set(key)) >= 4
            and key not in {'ご視聴ありがとう', 'ご視聴ありがとうございました',
                            'thankyouforwatching', '字幕視聴ありがとうございました'}
            and not re.search(r'(.{1,6})\1\1', key))


def work_title(title):
    # Providers append guest performers / edition names to the same work.
    text = unicodedata.normalize('NFKC', title)
    text = re.sub(r'\s*[\(\[]?(?:feat(?:uring)?\.?|ft\.?|with)\s+.+$', '', text, flags=re.I)
    text = re.sub(r'\s*[\(\[](?:live|cover|acoustic|remaster|version|原唱|翻唱|伴奏|弾き語り|カバー)[^\]\)]*[\]\)]$', '', text, flags=re.I)
    return norm(text) or norm(title)


def short_line(key):
    return len(key) == 4 and not key.isascii() and len(set(key)) >= 3 and '#' not in key


def grams(key):
    return {key[i:i+2] for i in range(len(key)-1)}


@dataclass(frozen=True)
class Hit:
    stamp: float
    index: int
    score: float
    key: str
    strong: bool


class Phrase:
    def __init__(self, words):
        self.key = ''
        self.stamps = []
        self.confidence = []
        self.queries = []
        run = []
        def flush():
            if not run:
                return
            text = ''.join(t for t,_ in run).strip(' 、，,。！？!?;.')
            key = norm(text)
            # Whisper can join two or more Japanese lines in a single breath.
            # Search a short, distinctive clause rather than the entire segment.
            if distinct(key) and sum(v for _,v in run)/len(run) >= .65:
                if re.search(r'[\u3040-\u30ff\u3400-\u9fff]', text):
                    short = re.sub(r'\s+', '', text)
                    if len(key) >= 6:
                        for chunk in (short[:10], short[-9:]):
                            if distinct(norm(chunk)) and chunk not in self.queries:
                                self.queries.append(chunk)
                elif len(key) >= (12 if key.isascii() else 7):
                    # Avoid a partial final word. Timestamps occasionally
                    # arrive as bare English words without leading spaces.
                    snippet = text if len(text)<=36 else text[:37].rsplit(' ',1)[0]
                    if len(snippet)<=36 and len(norm(snippet)) >= (12 if key.isascii() else 7) and distinct(norm(snippet)):
                        self.queries.append(snippet)
            run.clear()
        last = None
        for token, stamp, confidence in words[:140]:
            if last is not None and stamp-last > 1.15:
                flush()
            last = stamp
            key = norm(token)
            boundary = re.search(r'[、，,。！？!?;.]', token)
            if not key:
                if boundary:
                    flush()
                continue
            if confidence < .40 or re.search(r'[\d@:/\\#]', token):
                flush()
            else:
                if (run and re.fullmatch(r'[A-Za-z]+[,.!?]?',token)
                        and re.search(r'[A-Za-z]$',run[-1][0])):
                    token = ' '+token
                run.append((token,confidence))
                if boundary or sum(len(t) for t,_ in run) >= 25:
                    flush()
            self.key += key if confidence >= .28 else '#' * len(key)
            self.stamps.extend([stamp]*len(key))
            self.confidence.extend([confidence]*len(key))
        flush()
        # Preserve word boundaries and contractions. A long English Whisper
        # segment often crosses a line break or contains one uncertain word.
        alternatives = []
        for q in self.queries:
            if not norm(q).isascii():
                continue
            tokens = re.findall(r"[A-Za-z]+(?:['’][A-Za-z]+)*", q)
            for width in (5,4,3):
                for start in range(len(tokens)-width+1):
                    chunk = ' '.join(tokens[start:start+width])
                    key = norm(chunk)
                    if (12 <= len(key) <= 26 and distinct(key)
                            and len(set(t.lower() for t in tokens[start:start+width])) >= 3
                            and key not in ('thanksforwatching','thankyouforwatching')):
                        alternatives.append(chunk)
        self.queries.sort(key=lambda q: len(norm(q)), reverse=True)
        alternatives.sort(key=lambda q: abs(len(norm(q))-18))
        self.queries = list(dict.fromkeys(self.queries+alternatives))[:10]
        self.grams = grams(self.key)
        self._hits = {}

    def hits(self, song):
        # A phrase survives several probes and several parallel sheet replies.
        # Reuse comparisons for its short lifetime, including negative results.
        if song not in self._hits:
            self._hits[song] = song.hits(self)
        return self._hits[song]


class Song:
    def __init__(self, artist, title, lines):
        self.artist, self.title, self.lines = artist, title, lines
        self.identity = norm(artist), norm(title)
        self.work = work_title(title)
        self.keys = [norm(r[1])[:120] for r in lines]
        self.body = ''.join(self.keys)
        self.index = defaultdict(list)
        for i, key in enumerate(self.keys):
            if distinct(key) or short_line(key):
                for gram in grams(key):
                    self.index[gram].append(i)

    def same_work(self, other):
        if self.work == other.work:
            return True
        # A live edition may split the same lyrics into different rows.
        # Require broad agreement across the sheet, never just one refrain.
        shorter, longer = sorted((self.body,other.body), key=len)
        if len(shorter) < 90 or len(shorter) < len(longer)*.42:
            return False
        chunks = set(shorter[i:i+8] for i in range(0,len(shorter)-7,5))
        return len(chunks) >= 14 and sum(c in longer for c in chunks) >= len(chunks)*.72

    def hits(self, phrase):
        votes = Counter(i for g in phrase.grams for i in self.index.get(g, ()))
        found = []
        for i, shared in votes.most_common(24):
            key = self.keys[i]
            if shared < max(2 if not key.isascii() else 3, min(4, len(key)//3)):
                continue
            start = phrase.key.rfind(key)
            length = len(key)
            if start < 0:
                # A rolling window can end halfway through an LRC row.
                # Only use a fragment as a clock anchor if its onset is heard.
                match = SequenceMatcher(None,key,phrase.key,autojunk=False).find_longest_match()
                start = match.b-match.a
                if match.a == 0 and match.size >= (13 if key.isascii() else 6):
                    length = match.size
                else:
                    if start < 0 or match.size < (5 if key.isascii() else 3):
                        continue
                    length = min(length,len(phrase.key)-start)
                    if length < .7*len(key) and length < (16 if key.isascii() else 9):
                        continue
            segment = phrase.key[start:start+length]
            if not (distinct(segment) or short_line(segment)):
                continue
            ratio = SequenceMatcher(None, key[:length], segment, autojunk=False).ratio()
            if ratio < (.98 if length < 5 else .79) or segment.count('#') > length*.18:
                continue
            conf = sum(phrase.confidence[start:start+length])/length
            if conf < (.70 if length < 5 else .48) or phrase.stamps[start] == phrase.stamps[start+length-1] and conf < .78:
                continue
            strong = ratio >= .94 and conf >= .69 and length >= (16 if key.isascii() else 9)
            found.append(Hit(phrase.stamps[start], i, ratio * (.6+.4*conf), key, strong))
        return found


def evidence(song, hits, predicted=None):
    """Require a unique long lyric or two distinct, chronologically consistent lines."""
    best = {}
    for h in hits:
        if h.index not in best or best[h.index].score < h.score:
            best[h.index] = h
    ranked = sorted(best.values(), key=lambda h: h.stamp)
    paths = []
    chains = {}
    for j, h in enumerate(ranked):
        t = song.lines[h.index][0]
        if h.strong:
            paths.append((h.score, [h]))
        for old in ranked[:j]:
            dt = h.stamp-old.stamp
            gap = t-song.lines[old.index][0]
            if not (old.key != h.key and old.index < h.index and 1.0 <= dt <= 20
                    and .68*dt-.55 <= gap <= 1.34*dt+.55):
                continue
            # Count distinct sung lines, not multiple overlapping ASR windows.
            if len(old.key)+len(h.key) >= 11 and max(old.score,h.score) >= .80:
                pair = (h.score+old.score, [old,h])
                paths.append(pair)
                if pair[0] > chains.get(h.index,(0,))[0]:
                    chains[h.index] = pair
            if old.index in chains:
                prior, chain = chains[old.index]
                if all(a.key != h.key for a in chain):
                    extended = (prior+h.score, chain+[h])
                    paths.append(extended)
                    if extended[0] > chains.get(h.index,(0,))[0]:
                        chains[h.index] = extended
    if not paths:
        return 0, []
    paths.sort(key=lambda x: (x[0], x[1][-1].stamp), reverse=True)
    score, path = paths[0]
    if predicted is not None:
        nearby = [p for s,p in paths if s >= score-.12 and
                  abs(song.lines[p[-1].index][0]-predicted(p[-1].stamp)) < 2.0]
        if nearby:
            return score, nearby[0]
    # Repeated choruses prove a title, not which occurrence is playing.
    last = path[-1]
    if any(s >= score-.12 and p[-1].key == last.key and p[-1].index != last.index
           for s,p in paths[1:]):
        return score, []
    return score, path


class CoverClock(Timeline):
    """Conservative relock for changed tempos, skipped verses and reprises."""
    def __init__(self, song, lead):
        super().__init__(song.lines, lead)
        self.song = song
        self.anchors = []
        self.history = []
        self.suspect = None
        self.confirmed = None
        self.checked_at = None
        self.break_credit = 0.
        self.continuous = False
        self.hold = False

    def verified(self, stamp, now):
        self.confirmed = stamp
        self.checked_at = now
        # A written rest offers no line on which to recheck the clock.
        # Credit only gaps on the current sheet, once per verification.
        self.break_credit = 0.
        start = self.position(now)
        prior = start
        for i in range(bisect_right(self.times, start), len(self.times)):
            if prior-start >= 45*self.rate:
                break
            gap = (self.times[i]-prior)/self.rate
            self.break_credit = max(self.break_credit, min(15., gap-12.))
            prior = self.times[i]

    def follow_limit(self):
        # Onsets place lyrics on the audio clock. The verification receipt
        # starts the confidence window; time spent looking up a sheet must
        # not consume it. Only extend while music is actually being detected.
        if self.continuous:
            return 45+self.break_credit if len(self.anchors) >= 2 else 30
        return 22

    def reference(self, at, position, rate, now):
        self.history.clear()
        if self.ready and abs(position-self.position(at)) > 1.5:
            self.anchors.clear()
            self.last = -1
        self.set_time(at, position, rate, True)
        self.verified(now, now)
        self.hold = False
        self.suspect = None

    def verify_fragment(self, phrase, now):
        """A known mid-line fragment can confirm continuity, never set an onset."""
        if (not self.ready or not phrase.key or self.confirmed is None
                or now-self.checked_at > self.follow_limit()+15):
            return False
        start = self.position(phrase.stamps[0])
        end = self.position(phrase.stamps[-1])
        for i, t in enumerate(self.times):
            if t > end+1.4:
                break
            stop = min(t+8, self.times[i+1] if i+1 < len(self.times) else t+5)
            if stop < start-1.4:
                continue
            match = SequenceMatcher(None,self.song.keys[i],phrase.key,autojunk=False).find_longest_match()
            token = phrase.key[match.b:match.b+match.size]
            if (match.size < (11 if token.isascii() else 5) or '#' in token or not distinct(token)
                    or sum(phrase.confidence[match.b:match.b+match.size]) < match.size*.66):
                continue
            stamp = phrase.stamps[match.b]
            if self.suspect and stamp <= self.suspect.stamp+.5:
                continue
            if (stamp > self.confirmed+.5 and now-stamp < 10
                    and t-1.4 <= self.position(stamp) <= stop+.5):
                self.suspect = None
                self.verified(stamp, now)
                self.hold = False
                return True
        return False

    def stabilize(self, hit):
        # Fit the slope and phase together. A single imprecise word onset
        # must not move every cue until the next successful recognition.
        self.history = [a for a in self.history[-11:] if hit.stamp-a.stamp <= 65]
        self.history.append(hit)
        if len(self.history) < 3:
            return
        slopes = [(self.times[b.index]-self.times[a.index])/(b.stamp-a.stamp)
                  for j,b in enumerate(self.history) for a in self.history[:j]
                  if b.stamp-a.stamp >= 7.5]
        if len(slopes) < 2:
            return
        rate = median(slopes)
        if not .76 <= rate <= 1.26:
            return
        def fit(speed):
            projected = [self.times[a.index]+speed*(hit.stamp-a.stamp) for a in self.history]
            center = median(projected)
            return center, median(abs(v-center) for v in projected)

        center, error = fit(rate)
        if abs(rate-1.) < .025:
            normal, spread = fit(1.)
            if spread <= error+.12:
                center, error, rate = normal, spread, 1.
        if error > .55:
            return
        # Let a real tempo change take over once two independent onsets
        # disagree with the longer fit in the same direction.
        prev = self.history[-2]
        prior = self.times[prev.index]+rate*(hit.stamp-prev.stamp)-center
        delta = self.times[hit.index]-center
        if abs(prior) > .8 and abs(delta) > .8 and prior*delta > 0:
            self.history = self.history[-2:]
            return
        self.ref, self.rate = center, rate

    def update(self, hits, now):
        latest = self.anchors[-1].stamp if self.anchors else -1
        fresh = [h for h in hits if h.stamp > latest+.55 and now-h.stamp <= 23]
        if not fresh:
            return False
        if not self.ready:
            _, path = evidence(self.song, fresh)
            if not path:
                return False
            if len(path) >= 2:
                first, second = path[0], path[-1]
                duration = second.stamp-first.stamp
                speed = (self.times[second.index]-self.times[first.index])/duration
                if duration >= 7.5 and .76 <= speed <= 1.26:
                    # Two noisy onsets alone should not set the tempo.
                    self.rate = speed if abs(speed-1.)*duration >= 2.3 else 1.
        else:
            path = []
            for stamp in sorted(set(h.stamp for h in fresh)):
                group = [h for h in fresh if h.stamp == stamp]
                # Use the last known verse to distinguish repeated choruses.
                tolerance = 3.5 if self.hold and not self.suspect else 2.4
                nearby = [h for h in group if abs(self.times[h.index]-self.position(stamp)) < tolerance]
                if nearby:
                    path.append(min(nearby,key=lambda h:abs(self.times[h.index]-self.position(stamp))))
                elif len(group) == 1 and group[0].score >= .78 and len(group[0].key) >= 6:
                    path.append(group[0])
        changed = False
        for h in path:
            t = self.times[h.index]
            if self.anchors and (h.stamp <= self.anchors[-1].stamp+.55 or
                                 h.index == self.anchors[-1].index and h.stamp-self.anchors[-1].stamp < 5):
                continue
            delta = t-self.position(h.stamp)
            if self.ready and abs(delta) >= (3.5 if self.hold and not self.suspect else 2.4):
                previous = self.suspect
                if previous and h.stamp <= previous.stamp+.5:
                    continue
                self.suspect = h
                if not previous or h.stamp-previous.stamp > 20 or previous.key == h.key:
                    # A repeated line may only be timestamped once in a
                    # partial sheet. Keep an established, live clock running
                    # while waiting for a second independent jump anchor.
                    if not self.continuous or len(self.anchors) < 2:
                        self.hold = True
                    continue
                gap = h.stamp-previous.stamp
                ratio = (t-self.times[previous.index])/gap
                if not .65 <= ratio <= 1.38:
                    continue
                self.anchors = [previous]
                self.history = [previous]
                self.rate = 1.
                self.ready = False
                self.last = -1
            self.suspect = None
            self.hold = False
            self.anchors = [a for a in self.anchors[-5:] if h.stamp-a.stamp <= 25]
            # A word timestamp can be off by a few hundred ms. Extrapolating
            # that error over an instrumental break creates spurious drift.
            ratios = [(t-self.times[a.index])/(h.stamp-a.stamp) for a in self.anchors
                      if 7.5 <= h.stamp-a.stamp <= 25]
            ratios = [v for v in ratios if .76 <= v <= 1.26]
            if ratios:
                speed = median(ratios)
                if abs(speed-1.) < .022:
                    speed = 1.
                weight = .8 if len(ratios) > 1 else .38
                self.rate += weight*(speed-self.rate)
            self.ref = t-(.23*delta if self.ready and abs(delta)<1.4 else 0.)
            self.at = h.stamp
            self.ready = True
            self.anchors.append(h)
            self.stabilize(h)
            self.verified(h.stamp, now)
            changed = True
        return changed

    def next_line(self, now):
        # Avoid displaying the previous song indefinitely during a live medley.
        if self.checked_at is not None and now-self.checked_at > self.follow_limit():
            self.hold = True
        if self.hold:
            return None
        return super().next_line(now)
