"""Query OSV for public, pinned Rust and Python packages only (no source or user data)."""
from pathlib import Path
import datetime, json, subprocess, tomllib
from urllib.parse import urlsplit
ROOT=Path(__file__).resolve().parents[1]
def versions():
    cargo=tomllib.loads((ROOT/'Cargo.lock').read_text(encoding='utf-8'))
    for p in cargo['package']:
        if p.get('source','').startswith('registry+https://github.com/rust-lang/crates.io-index'):
            yield 'crates.io',p['name'],p['version']
    for line in (ROOT/'engine/requirements.txt').read_text().splitlines():
        name, version=line.split('==')
        yield 'PyPI',name,version
    # Audit the optional CPU add-on too, including shared packages at different pins.
    for spec in json.loads((ROOT/'engine/asr_wheels.json').read_bytes()):
        path=Path(urlsplit(spec['url']).path).name
        if path.endswith('.whl'):
            name,version,*_=path.split('-')
        elif path.endswith('.tar.gz'):
            name,version=path.removesuffix('.tar.gz').rsplit('-',1)
        else:
            raise ValueError('Unsupported package archive')
        yield 'PyPI',name.replace('_','-'),version

if __name__=='__main__':
    queries=[{'package':{'name':name,'ecosystem':ecosystem},'version':version}
             for ecosystem,name,version in versions()]
    hits = []
    for i in range(0,len(queries),120):
        batch=queries[i:i+120]
        proc=subprocess.run(['curl.exe','-fsS','--retry','2','--max-time','25','-H','Content-Type: application/json',
                             '--data-binary','@-','https://api.osv.dev/v1/querybatch'],
                             input=json.dumps({'queries':batch}).encode(),stdout=subprocess.PIPE,check=True)
        results=json.loads(proc.stdout)['results']
        if len(results)!=len(batch):
            raise RuntimeError("Incomplete OSV results")
        for q,r in zip(batch,results):
            if r.get('vulns'):
                hits.append({**q,'advisories':r['vulns']})
    report={'utc':datetime.datetime.now(datetime.timezone.utc).isoformat(),'total':len(queries),
            'rust':sum(q['package']['ecosystem']=='crates.io' for q in queries),'hits':hits}
    print(json.dumps(report,indent=2))
    (ROOT/'.checks').mkdir(exist_ok=True)
    (ROOT/'.checks/osv.json').write_text(json.dumps(report,indent=2))
    if hits:
        raise SystemExit(1)
