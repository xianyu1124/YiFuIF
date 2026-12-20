"""Literal per-session terminology; never interpret user patterns as regex."""
import json
import re
from model_store import UserError


def parse(text):
    pairs={}
    for i,line in enumerate(text.splitlines(),1):
        if not line.strip():
            continue
        source,_,target=line.partition('=')
        source,target=source.strip(),target.strip()
        if (not source or not target or len(source)>80 or len(target)>120 or
            not source.isprintable() or not target.isprintable() or source.lower() in pairs or len(pairs)>=120):
            raise UserError(f'术语词典第 {i} 行无效或重复，请使用 原词=译词')
        pairs[source.lower()]=target
    return pairs


def pattern(key):
    # Keep an English word intact but allow CJK terms without whitespace.
    return (r'(?<![a-z0-9_])' if key[0].isascii() and key[0].isalnum() else '') + re.escape(key) + (
            r'(?![a-z0-9_])' if key[-1].isascii() and key[-1].isalnum() else '')


class Glossary:
    def __init__(self,cfg):
        self.words=parse(cfg.get('terms','')) if cfg.get('useTerms',True) else {}
        self.regex=(re.compile('|'.join(map(pattern,sorted(self.words,key=len,reverse=True))),re.I)
                    if self.words else None)

    def matches(self,text):
        if self.regex:
            for m in self.regex.finditer(text):
                value=self.words.get(m[0].lower())
                if value:
                    yield m,value

    def instruction(self,text):
        hits=dict((m[0],v) for m,v in self.matches(text))
        return '\nUse these exact translations for matching terms: '+json.dumps(hits,ensure_ascii=False) if hits else ''

    def apply(self,text,translate=None,target='zh'):
        if not self.regex:
            return translate(text) if translate else text
        hits=list(self.matches(text))[:16]
        if hits and hasattr(translate,'with_terms'):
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
