"""Read a pinned GitHub release feed. Never execute or extract a remote payload."""
import hashlib
import json
import os
from pathlib import Path
import re
import ssl
import sys
import tempfile
import time
import urllib.error
import urllib.parse
import urllib.request
import zipfile

REPOSITORY = 1503968146
API = f"https://api.github.com/repositories/{REPOSITORY}/releases"
MAX_SIZE = 600 * 1024**2
CDN = {"release-assets.githubusercontent.com", "objects.githubusercontent.com",
       "github-releases.githubusercontent.com"}


class Invalid(Exception):
    pass


def version(tag):
    if isinstance(tag, str) and re.fullmatch(r"v(?:0|[1-9]\d{0,7})(?:\.(?:0|[1-9]\d{0,7})){2}", tag, re.ASCII):
        return tuple(map(int, tag[1:].split(".")))
    return ()


def candidate(release, current):
    # Ignore the pre-launch build during renumbering, including stale API caches.
    if release.get("id") == 489741714:
        return None
    tag = release.get("tag_name")
    if (release.get("draft") is not False or release.get("prerelease") is not False
            or version(tag) <= version(current)):
        return None
    name = f"YiFuIF-{tag[1:]}-windows-x64.zip"
    assets = [a for a in release.get("assets", []) if a.get("name") == name]
    if len(assets) != 1:
        raise Invalid
    item = assets[0]
    if (item.get("state") != "uploaded" or type(item.get("id")) is not int or item["id"] < 1
            or type(item.get("size")) is not int or not 1 <= item["size"] <= MAX_SIZE
            or not re.fullmatch("sha256:[0-9a-f]{64}", item.get("digest") or "")):
        raise Invalid
    # Display release notes as plain text only. Never accept URLs or commands from them.
    notes = (release.get("body") or "")[:6000]
    return dict(tag=tag, name=name, size=item["size"], digest=item["digest"][7:],
                asset=item["id"], notes=notes)


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def open_api(client, url, asset=False):
    headers = {"User-Agent": "YiFuIF-update", "Accept": "application/octet-stream" if asset
               else "application/vnd.github+json"}
    try:
        return client.open(urllib.request.Request(url, headers=headers), timeout=18)
    except urllib.error.HTTPError as exc:
        if not asset or exc.code not in (301, 302, 303, 307, 308):
            raise
        location = exc.headers.get("Location", "")
        exc.close()
    parsed = urllib.parse.urlsplit(location)
    if parsed.scheme != "https" or parsed.netloc not in CDN:
        raise Invalid
    # Use a fresh request. Never forward a GitHub credential to the CDN.
    return client.open(urllib.request.Request(location, headers={"User-Agent":"YiFuIF-update"}), timeout=35)


def network(cfg):
    mode = cfg.get("proxyMode")
    proxy = None
    if mode == "manual":
        address = cfg.get("proxy", "").strip()
        parts = urllib.parse.urlsplit(address)
        if (parts.scheme not in ("http","https","socks4","socks4a","socks5","socks5h")
                or not parts.hostname or not parts.port or parts.path not in ("","/")
                or parts.query or parts.fragment or "@" in parts.netloc
                or any(c.isspace() or c=="\\" for c in address)):
            raise Invalid
        if parts.scheme != "http":
            sys.path.insert(0, str(Path(__file__).resolve().parent))
            import proxy_bridge
            address = proxy_bridge.start(parts)
        proxy = {"https":address}
    elif mode == "direct":
        proxy = {}
    return urllib.request.build_opener(NoRedirect(), urllib.request.ProxyHandler(proxy),
        urllib.request.HTTPSHandler(context=ssl.create_default_context()))


def save_archive(stream, item, directory):
    directory.mkdir(parents=True, exist_ok=True)
    target = directory / item["name"]
    checksum = hashlib.sha256()
    received = 0
    deadline = time.monotonic() + 900
    temp = None
    try:
        with tempfile.NamedTemporaryFile(dir=directory, suffix=".part", delete=False) as dest:
            temp = Path(dest.name)
            while chunk := stream.read(256*1024):
                received += len(chunk)
                if received > item["size"] or time.monotonic() > deadline:
                    raise Invalid
                checksum.update(chunk)
                dest.write(chunk)
        if received != item["size"] or checksum.hexdigest() != item["digest"]:
            raise Invalid
        with zipfile.ZipFile(temp) as bundle:
            files = bundle.infolist()
            names = set()
            if not files or len(files)>30000 or sum(f.file_size for f in files)>2*1024**3:
                raise Invalid
            for entry in files:
                parts = entry.filename.rstrip("/").split("/")
                key = entry.filename.rstrip("/").casefold()
                if (entry.orig_filename != entry.filename or not entry.filename.startswith("LumaCaption/") or key in names
                        or any(p in ("", ".", "..") or p.endswith((".", " ")) or ":" in p
                               or "\\" in p for p in parts)
                        or ((entry.external_attr >> 16) & 0o170000) == 0o120000
                        or (len(parts)>1 and parts[1].casefold() in {"data","gpu","updates"})):
                    raise Invalid
                names.add(key)
            if not {"lumacaption/yifuif.exe", "lumacaption/engine/updates.py",
                    "lumacaption/runtime/python.exe"} <= names:
                raise Invalid
        os.replace(temp, target)
    finally:
        if temp:
            temp.unlink(missing_ok=True)


def check(cfg):
    current = cfg["current"]
    if not version(current):
        raise Invalid
    client = network(cfg)
    with open_api(client, API+"?per_page=30") as response:
        data = response.read(2_000_001)
        if len(data) > 2_000_000:
            raise Invalid
        releases = json.loads(data)
    if not isinstance(releases, list):
        raise Invalid
    choices = [candidate(release,current) for release in releases
               if isinstance(release,dict) and not release.get("draft") and not release.get("prerelease")
               and version(release.get("tag_name")) > version(current)]
    choices = [item for item in choices if item is not None]
    if not choices:
        return {"state":"current" if releases else "empty"}
    item = max(choices, key=lambda x:version(x["tag"]))
    if wanted := cfg.get("wanted"):
        if wanted != item["digest"] or cfg.get("tag") != item["tag"]:
            return {"state":"changed"}
        with open_api(client, API+"/assets/"+str(item["asset"]), True) as stream:
            save_archive(stream, item, Path(cfg["folder"]))
        return {"state":"saved", **item}
    return {"state":"available", **item}


def run(cfg):
    try:
        return check(cfg)
    except urllib.error.HTTPError as error:
        if error.code in (401,403,404):
            return {"state":"access"}
        return {"state":"offline"}
    except (Invalid, zipfile.BadZipFile, TypeError, KeyError, AttributeError, ValueError):
        return {"state":"invalid"}
    except (PermissionError, FileNotFoundError):
        return {"state":"storage"}
    except Exception:
        return {"state":"offline"}


if __name__ == "__main__":
    print(json.dumps(run(json.load(sys.stdin)), ensure_ascii=True))
