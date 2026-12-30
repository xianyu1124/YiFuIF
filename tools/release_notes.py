"""Keep GitHub changelogs and the in-app release notes aligned. No network access."""
from pathlib import Path
import argparse
import hashlib
import json
import re
import shutil
import tomllib
import zipfile

if __package__:
    from . import package
else:
    import package

ROOT = Path(__file__).resolve().parents[1]


HEADING = '## <img src="docs/assets/readme/spark.svg" width="30" align="absmiddle" alt=""> **v'
LOGS = ('CHANGELOG.md','CHANGELOG.en.md','CHANGELOG.ja.md')


def history():
    app = (ROOT/"ui/app.js").read_text("utf8")
    version,*translations = json.loads(app.split("const currentRelease=",1)[1].split(";\n",1)[0])
    current = tomllib.loads((ROOT/"Cargo.toml").read_text("utf8"))["package"]["version"]
    if (version!=current.partition("-")[0] or not re.fullmatch(r"\d+\.\d+\.\d+(?:-beta\.[1-9]\d*)?",current)
            or len(translations)!=len(LOGS)):
        raise ValueError("Check Cargo version and release languages")
    notes=[]
    for lines in translations:
        if not isinstance(lines,list) or not lines or not all(isinstance(s,str) and s.strip() and "\n" not in s for s in lines):
            raise ValueError("A translation is missing")
        notes.append("\n".join("- "+s for s in lines))
    return [(version,notes)]


def sync(rows, write):
    # Replace only the matching first entry. A version bump prepends one
    # entry and retains every existing heading, translation and link.
    (version,notes),=rows
    updates=[]
    archives=[]
    for name,body in zip(LOGS,notes):
        path=ROOT/name
        text=path.read_text("utf8")
        headings=list(re.finditer('^'+re.escape(HEADING)+r'(\d+\.\d+\.\d+)\*\*$',text,re.M))
        if not headings or len(headings)!=text.count('## <img '):
            raise ValueError(f"Check headings in {name}")
        versions=[h[1] for h in headings]
        start=headings[0].start()
        same=versions[0]==version
        end=(headings[1].start() if len(headings)>1 else text.rindex('<p align="center">')) if same else start
        older=versions[1:] if same else versions
        archives.append(older)
        order=[tuple(map(int,v.split('.'))) for v in [version,*older]]
        if sorted(set(order),reverse=True)!=order:
            raise ValueError(f"Check release order in {name}")
        entry=f"{HEADING}{version}**\n\n{body}\n\n"
        if text[start:end]!=entry:
            if not write:
                raise ValueError(f"{name} differs. Run tools/release_notes.py --sync")
            updates.append((path,text[:start]+entry+text[end:]))
    if any(v!=archives[0] for v in archives):
        raise ValueError("Repository changelogs have different release histories")
    for path,text in updates:
        path.write_text(text,"utf8",newline="\n")


def prepare(rows):
    _,notes=rows[0]
    version=package.APP_VERSION
    directory=ROOT/"dist"
    build=directory/(package.PRODUCT+".zip")
    target=directory/package.portable_name(version)
    prefix=package.PRODUCT+"/"
    with zipfile.ZipFile(build) as z:
        if z.testzip():
            raise ValueError("Damaged ZIP")
        names=set()
        for entry in z.infolist():
            path=entry.filename
            rel=path.removeprefix(prefix)
            key=rel.casefold()
            if (path==rel or entry.orig_filename!=path or "\\" in rel or key in names
                    or {"",".",".."} & set(rel.split("/"))
                    or key.split("/",1)[0] in {"data","updates","gpu","logs","streamtools",".yifu-previous",".yifu-update"}
                    or ("/" not in rel and key.endswith(".exe") and rel!=package.PROGRAM)):
                raise ValueError("Unexpected member: "+path)
            names.add(key)
        for path in ("CHANGELOG.md","CHANGELOG.en.md","CHANGELOG.ja.md","README.md","engine/updates.py"):
            if z.read(prefix+path).replace(b"\r\n",b"\n") != package.document_bytes(ROOT/path).replace(b"\r\n",b"\n"):
                raise ValueError("Stale file: "+path)
        if ("v"+version).encode() not in z.read(prefix+package.PROGRAM):
            raise ValueError("Rebuild the app first")
        if prefix+"runtime/python.exe" not in z.namelist():
            raise ValueError("Missing runtime")
    text="\n\n".join("## "+lang+"\n\n"+value for lang,value in zip(("zh","en","ja"),notes))+"\n"
    (directory/f"release-v{version}.md").write_text(text,encoding="utf8")
    shutil.copyfile(build,target)
    with target.open("rb") as f:
        print(hashlib.file_digest(f,"sha256").hexdigest(),target.name)


if __name__=="__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("--sync", action="store_true",help="Sync only the current entry in all three changelogs")
    parser.add_argument("--prepare",action="store_true",help="Prepare local release files without publishing")
    args=parser.parse_args()
    changes=history()
    sync(changes,args.sync)
    if args.prepare:
        prepare(changes)
    print("Current release and repository history checked in three languages")
