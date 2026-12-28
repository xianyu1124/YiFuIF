"""Compare real-time Trelis runs. No raw speech or transcripts in the report."""
import argparse
from collections import Counter
import json
import math
from pathlib import Path

from bench_speakers import ordered_matches
from score_overlap import intersect, normalized, summary


def support(rows, cast, mics):
    """Text proxies only. Keep the commentator assignment fixed for the full clip."""
    expected = ''.join(normalized(r[3]) for r in cast)
    def speaker(r):
        return (r.get('speaker') or '?').rstrip('+')
    def similarity(k):
        said = ''.join(normalized(r['a']) for r in rows if speaker(r)==k)
        hits = ordered_matches(expected,said)
        return 2*hits/max(1,len(expected)+len(said)), hits
    names = sorted({speaker(r) for r in rows}-{'?'})
    narrator = max(names,key=similarity,default=None)
    stats = dict(checkable=0, unsupported=0, wrongSide=0, totalChars=0,
                 unsupportedChars=0)
    for row in rows:
        text = normalized(row['a'])
        if len(text)<4 or not row.get('speaker','').endswith('+'):
            continue
        interval = (row['start']/1000-.3,row['end']/1000+.3)
        def nearby(items):
            return ''.join(normalized(r[3]) for r in items if intersect(r,interval)>0)
        groups = [nearby(cast)] + [nearby(r for r in mics if r[2]==k) for k in (0,1)]
        if not any(groups):
            continue
        stats['checkable'] += 1
        stats['totalChars'] += len(text)
        if 4*max(ordered_matches(g,text) for g in groups) < len(text):
            stats['unsupported'] += 1
            stats['unsupportedChars'] += len(text)
        # A four-character phrase from the other side, absent on this side.
        # Adjacent rows and homophones can still bias this indicator.
        if narrator and speaker(row)!='?' and groups[0] and any(groups[1:]):
            mine,other = ([groups[0]],groups[1:]) if speaker(row)==narrator else (groups[1:],[groups[0]])
            spans = [text[i:i+4] for i in range(len(text)-3)]
            stats['wrongSide'] += any(any(s in g for g in other) and
                                      all(s not in g for g in mine) for s in spans)
    return stats


def stats(samples):
    values = sorted(samples)
    if not values:
        return None
    return dict(n=len(values),p50=values[math.ceil(.5*len(values))-1],
                p95=values[math.ceil(.95*len(values))-1])


def matching_latency(folder,variants):
    """Only compare surviving overlapping captions at the same speaker and times."""
    common = []
    for clip,suffix in variants:
        def times(tag):
            path = folder/f'{clip}-{tag}.results.json'
            rows = json.loads(path.read_text('utf8'))['rows']
            return {(r['start'],r['end'],r['speaker']):r['latencyMs']
                    for r in rows if r.get('speaker','').endswith('+')}
        old,new = times('large-v3-trelis'),times(suffix)
        common.extend((old[key],new[key]) for key in old.keys() & new.keys())
    return dict(original=stats(x for x,y in common),current=stats(y for x,y in common),
                deltaMs=stats(y-x for x,y in common))


def comparison(folder, variants):
    items, delays, overlap, compute = [], [], [], []
    drops = Counter()
    for clip,suffix in variants:
        path = folder/f'{clip}-{suffix}.results.json'
        data = json.loads(path.read_text('utf8'))
        rows = data['rows']
        if any(data['summary'].get(k) for k in ('failed','referenceFailed','qualityFailed')):
            raise ValueError('Fallback during benchmark: '+path.name)
        info = summary(folder,path)
        cast = json.loads((folder/(clip+'.json')).read_text('utf8'))['speakerOnly']
        mics = json.loads((folder/(clip+'.players.json')).read_text('utf8'))
        info['support'] = support(rows,cast,mics)
        items.append(info)
        delays.extend(r['latencyMs'] for r in rows)
        overlap.extend(r['latencyMs'] for r in rows if r.get('speaker','').endswith('+'))
        compute.extend(r['separationMs'] for r in data.get('splits',[]))
        drops.update(c['qualityDrop'] for c in data.get('checks',[]) if c.get('qualityDrop'))
    voices = [v for s in items for k,v in s['paired']['voices'].items() if k!='cast']
    def total(key):
        return sum(s.get(key,0) for s in items)
    def peak(key):
        return max(s[key] for s in items)
    return dict(clips=items, pooled=dict(
        **{k:total(k) for k in ('segments','translated','parallelPairs','shorterContained','matchedCharacters',
           'referenceCharacters','separated','splitCalls','referenceSlots','trackSlots','qualityDrops')},
        playerMatches=sum(v['matched'] for v in voices),playerChars=sum(v['ref'] for v in voices),
        **{k:sum(s['paired'][k] for s in items) for k in ('eventsHalf','eventsAllChars','interruptions')},
        **{k:sum(s['support'][k] for s in items) for k in items[0]['support']},
        qualityReasons=dict(drops), latencyMs=stats(delays),overlapMs=stats(overlap),
        separationComputeMs=stats(compute),ramMiB=peak('ramMiB'),
        boardPeakMiB=max((s['boardPeakMiB'] for s in items if s.get('boardPeakMiB') is not None),default=None),
        boardDeltaMiB=max((s['boardPeakMiB']-s['boardBeforeMiB'] for s in items
                          if s.get('boardPeakMiB') and s.get('boardBeforeMiB')),default=None)))


def report(folder,previous=None):
    result = {}
    games = ['jaMatch','jaMatchFF']
    for suffix in ['large-v3-multi','nemotron35-masked','large-v3-trelis','large-v3-trelis-ref',
                   'large-v3-trelis-check','large-v3-trelis-both']:
        base = previous if previous and suffix in ('large-v3-multi','nemotron35-masked') else folder
        variants = [(clip,suffix) for clip in games]
        if all((base/f'{c}-{s}.results.json').exists() for c,s in variants):
            result[suffix] = comparison(base,variants)
            if suffix.startswith('large-v3-trelis-') and 'large-v3-trelis' in result:
                result[suffix]['matchedOverlapMs'] = matching_latency(base,variants)
    result['controls'] = []
    for clip in ('jaCross4','jaMatchFx','jaCast3','jaGame','jaMatchClean'):
        for suffix in ['large-v3-trelis','large-v3-trelis-both']:
            path = folder/f'{clip}-{suffix}.results.json'
            if not path.exists() and previous and suffix=='large-v3-trelis':
                path = previous/path.name
            if path.exists() and (folder/f'{clip}-large-v3-trelis-both.results.json').exists():
                control=summary(path.parent,path)
                if any(control.get(k) for k in ('failed','referenceFailed','qualityFailed')):
                    raise ValueError('Fallback during benchmark: '+path.name)
                result['controls'].append(control)
    return result


if __name__=='__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('folder',type=Path)
    parser.add_argument('--previous',type=Path,help='Previous non-Trelis and control runs of the same files')
    args = parser.parse_args()
    print(json.dumps(report(args.folder,args.previous),ensure_ascii=False,indent=2))
