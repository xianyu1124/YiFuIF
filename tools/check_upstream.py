"""Check a manually reviewed parity table against a local upstream checkout, without importing it."""
import ast
from collections import Counter
from pathlib import Path
import re
import subprocess
import sys

root=Path(__file__).resolve().parents[1]
base=Path(sys.argv[1] if len(sys.argv)>1 else root/'upstream')
report=(root/'UPSTREAM.md').read_text(encoding='utf-8')
revision=subprocess.check_output(['git','-C',str(base),'rev-parse','HEAD'],text=True).strip()
def parse(name):
    return ast.parse((base/name).read_text(encoding='utf-8')).body

fields=next(n for n in parse("stream_translator_gpt/main.py") if isinstance(n,ast.ClassDef) and n.name=="Config")
expected=[]
for field in fields.body:
    if not isinstance(field,ast.AnnAssign):
        continue
    if isinstance(field.value,ast.Call) and any(k.arg=="init" and ast.literal_eval(k.value) is False for k in field.value.keywords):
        continue
    key=field.target.id
    expected.append('URL' if key=='url' else '--'+key.replace('_','-'))
web=next(ast.literal_eval(n.value) for n in parse("webui/webui.py") if isinstance(n,ast.Assign) and isinstance(n.targets[0],ast.Name) and n.targets[0].id=="INPUT_KEYS")
rows=[line.split('|') for line in report.splitlines() if line.startswith('| '+chr(96))]
seen=[r[1].strip(' '+chr(96)) for r in rows]
marks=Counter(r[2].strip() for r in rows)
mapped=re.findall(r'\x60([a-z_]+)\x60',' '.join(r[-2] for r in rows))
if chr(96)+'extra_cli_args'+chr(96) in report:
    mapped.append('extra_cli_args')
for names,actual in [(expected,seen),(web,mapped)]:
    before,after=Counter(names),Counter(actual)
    if before!=after:
        sys.exit(f"Missing: {before-after}. Unexpected: {after-before}")
if revision not in report or any(f"{n} 项{state}" not in report for state,n in marks.items()):
    sys.exit("Review upstream revision or coverage count")
print(revision, "CLI",len(seen),"WebUI",len(web),dict(marks))
