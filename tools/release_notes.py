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


def history():
    app = (ROOT/"ui/app.js").read_text("utf8")
    rows = json.loads(app.split("const releaseHistory=",1)[1].split(";\n",1)[0])
    current = tomllib.loads((ROOT/"Cargo.toml").read_text("utf8"))["package"]["version"]
    versions = [entry[0] for entry in rows]
    if not all(re.fullmatch(r"\d+\.\d+\.\d+",v) for v in versions):
        raise ValueError("Use stable versions only")
    if current != versions[0] or sorted(set(versions), key=lambda v:tuple(map(int,v.split('.'))), reverse=True) != versions:
        raise ValueError("Check Cargo version and release order")
    result=[]
    for version,zh,en,ja in rows:
        notes=[]
        for value in (zh,en,ja):
            lines = value if isinstance(value,list) else [value]
            if not lines or not all(isinstance(s,str) and s.strip() and "\n" not in s for s in lines):
                raise ValueError("A translation is missing")
            notes.append("\n".join("- "+s for s in lines))
        result.append((version,notes))
    return result


def sync(rows, write):
    for idx,suffix in enumerate(("",".en",".ja")):
        path=ROOT/f"CHANGELOG{suffix}.md"
        text=path.read_text("utf8")
        start=text.index("## <img ")
        end=text.rindex('<p align="center">')
        content="".join('## <img src="docs/assets/readme/spark.svg" width="30" align="absmiddle" alt=""> '
                        +f"**v{version}**\n\n{notes[idx]}\n\n" for version,notes in rows)
        if text[start:end]!=content:
            if not write:
                raise ValueError(f"{path.name} differs. Run tools/release_notes.py --sync")
            path.write_text(text[:start]+content+text[end:],"utf8",newline="\n")


def prepare(rows):
    version,notes=rows[0]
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
            if z.read(prefix+path).replace(b"\r\n",b"\n") != (ROOT/path).read_bytes().replace(b"\r\n",b"\n"):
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
    parser.add_argument("--sync", action="store_true",help="Regenerate the three changelogs")
    parser.add_argument("--prepare",action="store_true",help="Prepare local release files without publishing")
    args=parser.parse_args()
    changes=history()
    sync(changes,args.sync)
    if args.prepare:
        prepare(changes)
    print(len(changes),"versions checked in three languages")
