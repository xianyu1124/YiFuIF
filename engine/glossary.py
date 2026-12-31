"""Literal per-session terminology; never interpret user patterns as regex."""
import json
import re
from typing import NamedTuple
from model_store import UserError


def parse(text):
    pairs={}
    for i,line in enumerate(text.splitlines(),1):
        if not line.strip():
            continue
        source,_,target=line.partition('=')
        source,target=source.strip(),target.strip()
        key=source.lower()
        if (not source or not target or len(source)>80 or len(target)>120 or
            not source.isprintable() or not target.isprintable() or key in pairs):
            raise UserError(f'术语词典第 {i} 行无效或重复，请使用 原词=译词')
        pairs[key]=target
    return pairs


class TermMatch(NamedTuple):
    """Original spelling and codepoint offsets for translation alignment."""
    literal: str
    offset: int

    def start(self):
        return self.offset

    def end(self):
        return self.offset + len(self.literal)


def word_char(c):
    return c.isascii() and (c.isalnum() or c=='_')


_HAN = re.compile(r'[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\U00020000-\U000323af々〆ヶ]')


def splits_compound(text, start, end):
    """Protect compounds and possible okurigana without inferring an intended verb."""
    return (end == start+1 and _HAN.match(text, start) is not None and
            ((start and _HAN.match(text, start-1) is not None) or _HAN.match(text, end) is not None
             or (end < len(text) and 'ぁ' <= text[end] <= 'ゖ')))


class Glossary:
    def __init__(self,cfg):
        self.words={}
        # Offline models support literal terms, not free-form prompt instructions.
        # Only an entire unambiguous "source=translation" line is a mapping.
        guidance=[]
        for raw in (cfg.get('translationGuide') or '').splitlines():
            line=raw.strip()
            if line.count('=')==1 and not line.startswith(('#','-','*','`','<','[')):
                try:
                    self.words.update(parse(line))
                    continue
                except UserError:
                    pass
            guidance.append(raw)
        self.guidance='\n'.join(guidance).strip()
        if cfg.get('useTerms',True):
            self.words.update(parse(cfg.get('terms','')))
        # Path-compressed character trie (Radix trie) with precomputed
        # self-containment offsets. Matching is O(len(text)) independent of
        # glossary size, avoiding per-length slicing and repeated .lower() calls.
        root={}
        for key,target in self.words.items():
            tlow=target.lower()
            offsets=[]
            if key in tlow:
                pos=tlow.find(key)
                while pos!=-1:
                    offsets.append(pos)
                    pos=tlow.find(key,pos+1)
            entry=(target,tlow,tuple(offsets))
            node=root
            klen=len(key)
            idx=0
            while idx<klen:
                ch=key[idx]
                nxt=node.get(ch)
                if nxt is None:
                    node[ch]=(key[idx+1:],entry)
                    break
                if type(nxt) is tuple:
                    old_suf,old_entry=nxt
                    branch={}
                    node[ch]=branch
                    if not old_suf:
                        branch[None]=old_entry
                    else:
                        branch[old_suf[0]]=(old_suf[1:],old_entry)
                    node=branch
                    idx+=1
                    if idx==klen:
                        node[None]=entry
                        break
                else:
                    node=nxt
                    idx+=1
                    if idx==klen:
                        node[None]=entry
                        break
        self._trie=root

    def _scan(self,text):
        """Yield (start, end, low_start, entry, low) in longest-match-first order."""
        trie=self._trie
        if not trie or not text:
            return
        low=text.lower()
        n=len(text)
        if len(low)==n:
            i=0
            while i<n:
                node=trie.get(low[i])
                if node is None:
                    i+=1
                    continue
                first=text[i]
                if i and first.isascii() and first.isalnum() and word_char(text[i-1]):
                    i+=1
                    continue
                best_end=-1
                best_entry=None
                j=i
                while True:
                    if type(node) is tuple:
                        suf,entry=node
                        end=j+1+len(suf)
                        if end<=n and (not suf or low.startswith(suf,j+1)):
                            last_ch=text[end-1]
                            if not (end<n and last_ch.isascii() and last_ch.isalnum() and word_char(text[end])):
                                best_end=end
                                best_entry=entry
                        break
                    entry=node.get(None)
                    if entry is not None:
                        end=j+1
                        last_ch=text[j]
                        if not (end<n and last_ch.isascii() and last_ch.isalnum() and word_char(text[end])):
                            best_end=end
                            best_entry=entry
                    j+=1
                    if j>=n:
                        break
                    node=node.get(low[j])
                    if node is None:
                        break
                if best_entry is not None:
                    if not splits_compound(text,i,best_end):
                        yield i,best_end,i,best_entry,low
                    i=best_end
                else:
                    i+=1
            return

        # Rare Unicode fallback when str.lower() changes codepoint count (e.g. U+0130).
        parts=[]
        orig_start=[]
        orig_end=[]
        for idx,ch in enumerate(text):
            lc=ch.lower()
            parts.append(lc)
            for _ in lc:
                orig_start.append(idx)
                orig_end.append(idx+1)
        low=''.join(parts)
        ln=len(low)
        i=0
        while i<ln:
            node=trie.get(low[i])
            if node is None:
                i+=1
                continue
            oi=orig_start[i]
            if i and orig_start[i-1]==oi:
                i+=1
                continue
            first=text[oi]
            if oi and first.isascii() and first.isalnum() and word_char(text[oi-1]):
                i+=1
                continue
            best_lend=-1
            best_oend=-1
            best_entry=None
            j=i
            while True:
                if type(node) is tuple:
                    suf,entry=node
                    lend=j+1+len(suf)
                    if lend<=ln and (not suf or low.startswith(suf,j+1)):
                        if lend==ln or orig_start[lend]!=orig_start[lend-1]:
                            oend=orig_end[lend-1]
                            last_ch=text[oend-1]
                            if not (oend<n and last_ch.isascii() and last_ch.isalnum() and word_char(text[oend])):
                                best_lend=lend
                                best_oend=oend
                                best_entry=entry
                    break
                entry=node.get(None)
                if entry is not None:
                    lend=j+1
                    if lend==ln or orig_start[lend]!=orig_start[lend-1]:
                        oend=orig_end[lend-1]
                        last_ch=text[oend-1]
                        if not (oend<n and last_ch.isascii() and last_ch.isalnum() and word_char(text[oend])):
                            best_lend=lend
                            best_oend=oend
                            best_entry=entry
                j+=1
                if j>=ln:
                    break
                node=node.get(low[j])
                if node is None:
                    break
            if best_entry is not None:
                if not splits_compound(text,oi,best_oend):
                    yield oi,best_oend,i,best_entry,low
                i=best_lend
            else:
                i+=1

    def matches(self,text):
        for start,end,_,entry,_ in self._scan(text):
            yield TermMatch(text[start:end],start),entry[0]

    def instruction(self,text):
        if not self._trie or not text:
            return ''
        hits={text[start:end]:entry[0] for start,end,_,entry,_ in self._scan(text)}
        return '\nUse these exact translations for matching terms: '+json.dumps(hits,ensure_ascii=False) if hits else ''

    def replace_output(self,text,source=None):
        """Fix untranslated source terms only. Never feed translations back as new keys."""
        if not self._trie or not text:
            return text
        allowed=None
        protected=None
        if source is not None:
            allowed={source[start:end].lower():entry[1] for start,end,_,entry,_ in self._scan(source)}
            if not allowed:
                return text
        out=None
        last=0
        ln=0
        for start,end,lstart,entry,low in self._scan(text):
            target,tlow,offsets=entry
            if allowed is not None:
                token=text[start:end].lower()
                if token not in allowed:
                    continue
                if protected is None:
                    protected=bytearray(len(low))
                    for value in set(allowed.values()):
                        pos=low.find(value)
                        while pos!=-1:
                            protected[pos:pos+len(value)]=b'\1'*len(value)
                            pos=low.find(value,pos+1)
                if all(protected[lstart:lstart+len(token)]):
                    continue
            if offsets:
                if not ln:
                    ln=len(low)
                tlen=len(tlow)
                already=False
                for pos in offsets:
                    s0=lstart-pos
                    e0=s0+tlen
                    if s0>=0 and e0<=ln and low[s0:e0]==tlow:
                        already=True
                        break
                if already:
                    continue
            if out is None:
                out=[]
            out.append(text[last:start])
            out.append(target)
            last=end
        if out is None:
            return text
        out.append(text[last:])
        return ''.join(out)

    def apply(self,text,translate=None,target='zh'):
        if not self._trie:
            return translate(text) if translate else text
        hits=list(self.matches(text))
        # Context alignment uses a small placeholder alphabet. For dense
        # sentences apply every match directly, including hits beyond 16.
        if 0<len(hits)<=16 and hasattr(translate,'with_terms'):
            result=translate.with_terms(text,hits)
            if result:
                return result
        last=0
        out=[]
        def fragment(part):
            if not translate or not any(c.isalnum() for c in part):
                return part
            return translate(part.strip())
        for m,value in hits:
            out.extend([fragment(text[last:m.start()]),value])
            last=m.end()
        if not out:
            return translate(text) if translate else text
        out.append(fragment(text[last:]))
        if not translate:
            return ''.join(out)
        joined=('' if target in ('zh','ja','yue') else ' ').join(s.strip() for s in out if s.strip())
        return re.sub(r'\s+([,.!?。！？，])',r'\1',joined)
