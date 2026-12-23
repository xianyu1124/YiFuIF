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
        if (not source or not target or len(source)>80 or len(target)>120 or
            not source.isprintable() or not target.isprintable() or source.lower() in pairs):
            raise UserError(f'术语词典第 {i} 行无效或重复，请使用 原词=译词')
        pairs[source.lower()]=target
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


class Glossary:
    def __init__(self,cfg):
        self.words=parse(cfg.get('terms','')) if cfg.get('useTerms',True) else {}
        # Only test lengths found under the current initial. This avoids
        # compiling one growing regex and scanning every term per subtitle.
        lengths={}
        for word in self.words:
            lengths.setdefault(word[0],set()).add(len(word))
        self.lengths={c:sorted(sizes,reverse=True) for c,sizes in lengths.items()}

    def matches(self,text):
        i=0
        while i<len(text):
            first=text[i]
            if i and first.isascii() and first.isalnum() and word_char(text[i-1]):
                i+=1
                continue
            for size in self.lengths.get(first.lower()[0],()):
                end=i+size
                if end>len(text):
                    continue
                last=text[end-1]
                if end<len(text) and last.isascii() and last.isalnum() and word_char(text[end]):
                    continue
                literal=text[i:end]
                value=self.words.get(literal.lower())
                if value is not None:
                    yield TermMatch(literal,i),value
                    i=end
                    break
            else:
                i+=1

    def instruction(self,text):
        hits=dict((m[0],v) for m,v in self.matches(text))
        return '\nUse these exact translations for matching terms: '+json.dumps(hits,ensure_ascii=False) if hits else ''

    def replace_output(self,text):
        """Replace matching terms in translated output without double-expanding self-containing targets."""
        if not self.words or not text:
            return text
        low=text.lower()
        out=[]
        last=0
        for m,value in self.matches(text):
            vlow=value.lower()
            ml=m.literal.lower()
            already=False
            if ml in vlow:
                pos=vlow.find(ml)
                while pos!=-1:
                    start=m.start()-pos
                    end=start+len(value)
                    if start>=0 and end<=len(low) and low[start:end]==vlow:
                        already=True
                        break
                    pos=vlow.find(ml,pos+1)
            if already:
                continue
            out.append(text[last:m.start()])
            out.append(value)
            last=m.end()
        if not out:
            return text
        out.append(text[last:])
        return ''.join(out)

    def apply(self,text,translate=None,target='zh'):
        if not self.words:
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
