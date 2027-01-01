"""Pinned GitHub release feed, verified downloads and isolated update staging."""
import base64
import ctypes as c
import hashlib
import json
import os
from pathlib import Path
import re
import ssl
import sys
import sysconfig
import tempfile
import time
import urllib.error
import urllib.parse
import urllib.request
import zipfile

REPOSITORY = 1503968146
API = f"https://api.github.com/repositories/{REPOSITORY}/releases"
# Portable builds include app-local cuBLAS, Deno and EJS. Keep a separate
# 2 GiB uncompressed ceiling, member allowlist and signed size checks.
MAX_SIZE = 1024**3
LITE = Path(__file__).with_name('lite.flag').is_file()
X64_FEED = sysconfig.get_platform() == 'win-amd64'
CDN = {"release-assets.githubusercontent.com", "objects.githubusercontent.com",
       "github-releases.githubusercontent.com"}


class Invalid(Exception):
    pass


class SignatureError(Invalid):
    pass


# Windows BCRYPT_ECCPUBLIC_BLOB. Trust never comes from the release feed.
PUBLISHER = "RUNTMSAAAABpzu62zQgz01bXNk0izBYmW3c8rIVOU92w6E7ib8mZt1x59cTP5xt4ywfOmbAqvKZMRISMB079NFWrXR4tGiIE"


def signed_bytes(item):
    notes_hash = hashlib.sha256(item["notes"].encode("utf8")).hexdigest()
    return (f"YiFuIF-release-v1\n{REPOSITORY}\n{item['tag']}\n{item['name']}\n"
            f"{item['size']}\n{item['digest']}\n{notes_hash}\n").encode("ascii")


def authenticate(item):
    """Verify a P-256 / SHA-256 signature (fixed-width r || s) with Windows CNG."""
    alg, key = c.c_void_p(), c.c_void_p()
    try:
        public = base64.b64decode(PUBLISHER, validate=True)
        sig = base64.b64decode(item["signature"], validate=True)
        if (len(public) != 72 or public[:8] != b"ECS1\x20\0\0\0" or len(sig) != 64
                or base64.b64encode(sig).decode("ascii") != item["signature"]):
            raise SignatureError
        digest = hashlib.sha256(signed_bytes(item)).digest()
        api = c.WinDLL("bcrypt")
        if (api.BCryptOpenAlgorithmProvider(c.byref(alg), "ECDSA_P256", None, 0)
                or api.BCryptImportKeyPair(alg, None, "ECCPUBLICBLOB", c.byref(key), public, len(public), 0)
                or api.BCryptVerifySignature(key, None, digest, 32, sig, len(sig), 0)):
            raise SignatureError
    except (KeyError, OSError, ValueError, TypeError, AttributeError, c.ArgumentError) as err:
        raise SignatureError from err
    finally:
        if key.value:
            api.BCryptDestroyKey(key)
        if alg.value:
            api.BCryptCloseAlgorithmProvider(alg, 0)


def version(tag):
    # The final release sorts after every numbered beta of the same version.
    number = r"(0|[1-9]\d{0,7})"
    match = isinstance(tag, str) and re.fullmatch(
        rf"v{number}\.{number}\.{number}(?:-beta\.([1-9]\d{{0,7}}))?", tag, re.ASCII)
    if not match or len(tag) >= 32:
        return ()
    major, minor, patch, beta = match.groups()
    return int(major), int(minor), int(patch), beta is None, int(beta or 0)


def eligible(release, current, channel="stable"):
    if not X64_FEED:
        return False
    # Ignore the pre-launch build during renumbering, including stale API caches.
    if (not isinstance(release, dict) or release.get("id") == 489741714
            or release.get("draft") is not False):
        return False
    key, installed = version(release.get("tag_name")), version(current)
    if not installed or key <= installed:
        return False
    # The flag AND the tag must agree. An unlabeled beta cannot enter stable.
    if key[3]:
        return release.get("prerelease") is False
    return channel == "beta" and release.get("prerelease") is True


def candidate(release, current, channel="stable"):
    if not eligible(release, current, channel):
        return None
    tag = release["tag_name"]
    # Display release notes as plain text only. Never accept URLs or commands from them.
    body = (release.get("body") or "").replace("\r\n", "\n").rstrip()
    if release["prerelease"] and body.startswith("<!-- yifu-full-v1:"):
        # Beta builds have no legacy clients or legacy ZIPs. Verify both
        # edition signatures with the same signed payload as a stable build.
        if (len(body) > 6000 or "yifu-signature-v1:" in body or "yifu-portable-v1:" in body):
            raise SignatureError
        return signed_editions(release, tag, body)
    notes, marker, footer = body.rpartition("\n<!-- yifu-signature-v1:")
    if not marker or len(notes) > 6000 or "yifu-signature-v1:" in notes or not footer.endswith(" -->"):
        raise SignatureError
    # Clients through v0.2.2 only read the final signature and the original
    # asset name. That signature also binds the optional portable header.
    name = f"YiFuIF-{tag[1:]}-windows-x64.zip"
    original = signed_asset(release, tag, name, notes.rstrip(), footer[:-4])
    lite = f"YiFuIF-{tag[1:]}-lite-portable-windows-x64.zip"
    lite_marker = "<!-- yifu-lite-v1:"
    lite_present = any(a.get("name")==lite for a in release["assets"])
    if (LITE or lite_present) and lite_marker not in notes:
        raise SignatureError
    portable = f"YiFuIF-{tag[1:]}-portable-windows-x64.zip"
    header = "<!-- yifu-portable-v1:"
    if not notes.startswith(header):
        if (header in notes or "yifu-full-v1:" in notes or any(a.get("name") in
                (portable, f"YiFuIF-{tag[1:]}-full-portable-windows-x64.zip") for a in release["assets"])):
            raise SignatureError
        if LITE or lite_marker in notes:
            raise SignatureError
        return original
    signature, sep, text = notes[len(header):].partition(" -->\n\n")
    if not sep or not text.strip() or header in text:
        raise SignatureError
    compact = signed_asset(release, tag, portable, text.rstrip(), signature)
    full = f"YiFuIF-{tag[1:]}-full-portable-windows-x64.zip"
    marker = "<!-- yifu-full-v1:"
    if not text.startswith(marker):
        if marker in text or any(a.get("name") == full for a in release["assets"]):
            raise SignatureError
        if LITE or lite_marker in text:
            raise SignatureError
        return compact
    return signed_editions(release, tag, text)


def signed_editions(release, tag, text):
    full = f"YiFuIF-{tag[1:]}-full-portable-windows-x64.zip"
    lite = f"YiFuIF-{tag[1:]}-lite-portable-windows-x64.zip"
    marker = "<!-- yifu-full-v1:"
    lite_marker = "<!-- yifu-lite-v1:"
    full_sig, sep, body = text[len(marker):].partition(" -->\n\n")
    if not sep or not body.strip() or marker in body:
        raise SignatureError
    complete = signed_asset(release, tag, full, body.rstrip(), full_sig)
    if not body.startswith(lite_marker):
        if (release["prerelease"] or LITE or lite_marker in body
                or any(a.get("name") == lite for a in release["assets"])):
            raise SignatureError
        return complete
    lite_sig, sep, content = body[len(lite_marker):].partition(" -->\n\n")
    if not sep or not content.strip() or lite_marker in content:
        raise SignatureError
    lightweight = signed_asset(release, tag, lite, content.rstrip(), lite_sig)
    return lightweight if LITE else complete


def signed_asset(release, tag, name, notes, signature):
    assets = [a for a in release.get("assets", []) if a.get("name") == name]
    if len(assets) != 1:
        raise Invalid
    item = assets[0]
    if (item.get("state") != "uploaded" or type(item.get("id")) is not int or item["id"] < 1
            or type(item.get("size")) is not int or not 1 <= item["size"] <= MAX_SIZE
            or not re.fullmatch("sha256:[0-9a-f]{64}", item.get("digest") or "")):
        raise Invalid
    result = dict(tag=tag, name=name, size=item["size"], digest=item["digest"][7:],
                  asset=item["id"], notes=notes, signature=signature)
    authenticate(result)
    return result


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



# Only release-owned content is staged. Models live in a separate, persistent tree.
FILES = {"YiFuIF.exe", "LICENSE", "NOTICE", "NOTICE.md", "SECURITY.md", "TERMS.md",
         "UPSTREAM.md", "LICENSES.md", "README.md", "README.zh.md", "README.en.md", "README.ja.md",
         "GUIDE.zh.md", "GUIDE.en.md", "GUIDE.ja.md", "CHANGELOG.md",
         "CHANGELOG.en.md", "CHANGELOG.ja.md"}
DIRECTORIES = {"docs", "engine", "runtime", "icons"}
REQUIRED = {"YiFuIF.exe", "engine/updates.py", "engine/run.py", "engine/models.json",
            "runtime/python.exe", "runtime/python312.dll", "runtime/Lib/encodings/__init__.py"}
TINY = {"config.json","vocabulary.txt","tokenizer.json","model.bin"}


def validate_members(files, *, portable=False):
    if not files or len(files) > 30000 or sum(e.file_size for e in files) > 2*1024**3:
        raise Invalid
    # Select one exact root per archive. Never merge two folder trees when
    # stripping the prefix for staging into an existing installation.
    root = files[0].filename.partition("/")[0]
    if root not in ("YiFuIF", "LumaCaption") or (portable and root != "YiFuIF"):
        raise Invalid
    prefix = root + "/"
    names = set()
    required = {"YiFuIF.exe", "engine/updates.py", "runtime/python.exe"}
    for e in files:
        if (e.orig_filename != e.filename or not e.filename.startswith(prefix)
                or e.flag_bits & 1 or (e.external_attr & 0x400)
                or ((e.external_attr >> 16) & 0o170000) not in (0,0o100000,0o040000)):
            raise Invalid
        if "//" in e.filename:
            raise Invalid
        parts = e.filename.rstrip("/").split("/")
        key = e.filename.rstrip("/").casefold()
        if key in names:
            raise Invalid
        for part in parts:
            if (not part or part.endswith((".", " ")) or len(part)>255
                    or re.search(r'[\x00-\x1f<>:"\\|?*~]',part)
                    or re.fullmatch(r"CON|CONIN\$|CONOUT\$|PRN|AUX|NUL|(?:COM|LPT)[0-9¹²³]",
                                    part.split(".")[0].strip(),re.I)):
                raise Invalid
        if len(parts)>1 and parts[1].casefold() in {"data","updates","gpu","extensions",".yifu-update",".yifu-previous"}:
            raise Invalid
        names.add(key)
        if not e.is_dir():
            required.discard(e.filename[len(prefix):])
    if required:
        raise Invalid
    return prefix


def stage_archive(archive, item, work, report):
    """Recheck the same open file before extracting to a fresh private directory."""
    if not X64_FEED:
        raise Invalid
    import shutil
    authenticate(item)
    with archive.open("rb") as src:
        if os.fstat(src.fileno()).st_size != item["size"] or hashlib.file_digest(src,"sha256").hexdigest()!=item["digest"]:
            raise Invalid
        src.seek(0)
        with zipfile.ZipFile(src) as z:
            entries=z.infolist()
            prefix = validate_members(entries, portable="-portable-" in item["name"])
            if "-lite-portable-" in item["name"]:
                names = {e.filename.removeprefix(prefix).lower() for e in entries}
                if "engine/lite.flag" not in names or any(
                        n.startswith('runtime/bundled/cublas-') or
                        n.endswith('.dll') and n.rsplit('/',1)[-1].startswith(('cudnn','cublas','cudart','nvrtc','nvjitlink','nvcuda'))
                        for n in names):
                    raise Invalid
            if shutil.disk_usage(work).free < sum(e.file_size for e in entries)+64*1024**2:
                raise OSError("space")
            dest=work/"next"
            dest.mkdir()
            manifest={}
            for i,e in enumerate(entries):
                if e.is_dir():
                    continue
                rel=e.filename[len(prefix):]
                parts=rel.split("/")
                if parts[0]=="models" and len(parts)==3 and parts[1]=="whisper-tiny" and parts[2] in TINY:
                    # A portable ZIP includes these for new installs. Never replace local weights.
                    continue
                if not (rel in FILES or len(parts)>1 and parts[0] in DIRECTORIES):
                    raise Invalid
                path=dest.joinpath(*parts)
                path.parent.mkdir(parents=True,exist_ok=True)
                if not path.resolve().is_relative_to(dest.resolve()):
                    raise Invalid
                sha=hashlib.sha256()
                with z.open(e) as member, path.open("xb") as out:
                    while block:=member.read(512*1024):
                        sha.update(block)
                        out.write(block)
                    if out.tell()!=e.file_size or (rel in REQUIRED and out.tell()==0):
                        raise Invalid
                    out.flush()
                    os.fsync(out.fileno())
                manifest[rel]=sha.hexdigest()
                if i%200==0:
                    report("extract",i*100//len(entries))
            if not REQUIRED.issubset(manifest):
                raise Invalid
        raw=json.dumps({"tag":item["tag"],"files":manifest},ensure_ascii=False).encode("utf8")
        with (work/"manifest.json").open("xb") as f:
            f.write(raw)
            f.flush()
            os.fsync(f.fileno())
        return hashlib.sha256(raw).hexdigest()


def report_phase(phase, percent=None):
    print(json.dumps({"phase":phase,"percent":percent}),flush=True)

def save_archive(stream, item, directory, report=None):
    authenticate(item)
    directory.mkdir(parents=True, exist_ok=True)
    target = directory / item["name"]
    checksum = hashlib.sha256()
    received = 0
    last = -1
    deadline = time.monotonic() + 900
    temp = None
    try:
        with tempfile.NamedTemporaryFile(dir=directory, suffix=".part", delete=False) as dest:
            temp = Path(dest.name)
            while chunk := stream.read(256*1024):
                received += len(chunk)
                if time.monotonic() > deadline:
                    raise TimeoutError
                if received > item["size"]:
                    raise Invalid
                checksum.update(chunk)
                dest.write(chunk)
                percent=received*100//item["size"]
                if report and percent!=last:
                    report("download",percent)
                    last=percent
        if received < item["size"]:
            raise ConnectionError("incomplete update download")
        if received != item["size"] or checksum.hexdigest() != item["digest"]:
            raise Invalid
        with zipfile.ZipFile(temp) as bundle:
            validate_members(bundle.infolist(), portable="-portable-" in item["name"])
        os.replace(temp, target)
    finally:
        if temp:
            temp.unlink(missing_ok=True)


def check(cfg):
    # v1 release signatures only identify x64 packages. Never replace a
    # native ARM64 or x86 installation with a package built for another CPU.
    if not X64_FEED:
        return {"state":"manualCpu"}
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
    channel = cfg.get("channel", "stable")
    choices = [rel for rel in releases if eligible(rel, current, channel)]
    # Beta 1 was explicitly published for manual download only. It must
    # neither enter the installer nor hide a signed stable update.
    manual = [rel for rel in choices if rel.get("id") == 502029104
              and rel["tag_name"] == "v1.0.0-beta.1"]
    if manual:
        choices = [rel for rel in choices if rel not in manual]
    if not choices:
        if cfg.get("wanted"):
            return {"state":"changed"}
        if manual:
            return {"state":"manualBeta"}
        return {"state":"current" if releases else "empty"}
    item = candidate(max(choices, key=lambda rel: version(rel["tag_name"])), current, channel)
    if wanted := cfg.get("wanted"):
        if wanted != item["digest"] or cfg.get("tag") != item["tag"]:
            return {"state":"changed"}
        install=cfg.get("install") is True
        folder=Path.cwd()/".yifu-update" if install else Path(cfg["folder"])
        if install and (not folder.is_dir() or folder.resolve()!=Path.cwd().resolve()/".yifu-update"):
            raise Invalid
        with open_api(client, API+"/assets/"+str(item["asset"]), True) as stream:
            save_archive(stream,item,folder,report_phase if install else None)
        if install:
            report_phase("verify")
            archive=folder/item["name"]
            sealed=stage_archive(archive,item,folder,report_phase)
            archive.unlink()
            return {"state":"staged","tag":item["tag"],"manifest":sealed}
        return {"state":"saved", **item}
    return {"state":"available", **item}


def run(cfg):
    try:
        return check(cfg)
    except urllib.error.HTTPError as error:
        if error.code in (401,403,404):
            return {"state":"access"}
        return {"state":"offline"}
    except SignatureError:
        return {"state":"signature"}
    except (Invalid, zipfile.BadZipFile, NotImplementedError, TypeError, KeyError, AttributeError, ValueError):
        return {"state":"invalid"}
    except (urllib.error.URLError, TimeoutError, ConnectionError):
        return {"state":"offline"}
    except OSError:
        return {"state":"storage"}
    except Exception:
        return {"state":"offline"}


if __name__ == "__main__":
    print(json.dumps(run(json.load(sys.stdin)), ensure_ascii=True))
