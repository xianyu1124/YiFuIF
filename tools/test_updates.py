"""Offline integration tests. All release data is synthetic."""
import hashlib
import io
import json
from pathlib import Path
import sys
import tempfile
import unittest
from unittest.mock import patch, Mock
import urllib.error
import zipfile

sys.path.insert(0, str(Path(__file__).resolve().parents[1]/"engine"))
import updates as u
import base64
import ctypes as c


def checked(status):
    if status:
        raise RuntimeError(f"Test CNG operation failed ({status:#x})")


class FixtureKey:
    """Ephemeral test identity. No access to keys on disk or release tooling."""
    def __init__(self):
        self.api = c.WinDLL("bcrypt")
        self.alg, self.key = c.c_void_p(), c.c_void_p()
        checked(self.api.BCryptOpenAlgorithmProvider(c.byref(self.alg), "ECDSA_P256", None, 0))
        checked(self.api.BCryptGenerateKeyPair(self.alg, c.byref(self.key), 256, 0))
        checked(self.api.BCryptFinalizeKeyPair(self.key, 0))
        count = c.c_uint32()
        public = c.create_string_buffer(72)
        checked(self.api.BCryptExportKey(self.key, None, "ECCPUBLICBLOB", public, 72, c.byref(count), 0))
        self.public = public.raw

    def sign(self, payload):
        count = c.c_uint32()
        signature = c.create_string_buffer(64)
        checked(self.api.BCryptSignHash(self.key, None, hashlib.sha256(payload).digest(),
                                        32, signature, 64, c.byref(count), 0))
        return base64.b64encode(signature.raw).decode("ascii")

    def close(self):
        self.api.BCryptDestroyKey(self.key)
        self.api.BCryptCloseAlgorithmProvider(self.alg, 0)


def setUpModule():
    global fixture_key
    fixture_key = FixtureKey()
    unittest.addModuleCleanup(fixture_key.close)


def archive(extra=None):
    b = io.BytesIO()
    with zipfile.ZipFile(b,"w") as z:
        for f in ("YiFuIF.exe", "runtime/python.exe", "engine/updates.py"):
            z.writestr("LumaCaption/"+f, b"fixture")
        if extra:
            z.writestr(extra,b"x")
    return b.getvalue()


def fixture(data, tag="v0.2.0"):
    release = dict(tag_name=tag, draft=False, prerelease=False, body="## zh\n测试\n## en\nTest\n## ja\nテスト",
                assets=[dict(name="YiFuIF-"+tag[1:]+"-windows-x64.zip", id=20, size=len(data),
                state="uploaded", digest="sha256:"+hashlib.sha256(data).hexdigest())])


    asset=release["assets"][0]
    fields=dict(tag=tag, name=asset["name"], size=asset["size"],digest=asset["digest"][7:],notes=release["body"])
    sig=fixture_key.sign(u.signed_bytes(fields))
    release["body"]+="\n\n<!-- yifu-signature-v1:"+sig+" -->"
    return release


class TestUpdates(unittest.TestCase):
    def test_signature_required_and_bound_to_publisher_and_metadata(self):
        body=self.release["body"]
        for value in ["",body[:-5],body.replace("Test","Edited"),body+body]:
            self.assertEqual(self.run_feed([dict(self.release,body=value)])["state"],"signature")
        item=u.candidate(self.release,"v0.1.0")
        for key,value in dict(tag="v0.3.0",size=1,digest="0"*64,name="other.zip",signature="").items():
            with self.assertRaises(u.SignatureError):
                u.save_archive(io.BytesIO(self.data),dict(item,**{key:value}),self.root)
        other = FixtureKey()
        self.addCleanup(other.close)
        public = other.public
        with patch.object(u,"PUBLISHER",base64.b64encode(public)):
            self.assertEqual(self.run_feed([self.release])["state"],"signature")
        self.assertFalse(list(self.root.iterdir()))

    def test_signed_latest_over_unsigned_history(self):
        self.assertEqual(self.run_feed([dict(self.release,body="old"),fixture(self.data,"v1.0.0")])["state"],"available")
        self.assertEqual(self.run_feed([self.release,dict(fixture(self.data,"v1.0.0"),body="")])["state"],"signature")

    def setUp(self):
        key=patch.object(u,"PUBLISHER",base64.b64encode(fixture_key.public))
        key.start()
        self.addCleanup(key.stop)
        self.tmp=tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root=Path(self.tmp.name)
        self.data=archive()
        self.release=fixture(self.data)
        self.config=dict(current="v0.1.0", folder=str(self.root), proxyMode="direct")

    def run_feed(self, releases, download=None):
        streams=[io.BytesIO(json.dumps(releases).encode())]
        if download is not None:
            streams.append(io.BytesIO(download))
        with patch.object(u,"open_api",side_effect=streams) as api:
            result=u.run(self.config)
            self.assertEqual(api.call_count,len(streams))
        return result

    def test_stable_versions(self):
        self.assertGreater(u.version("v1.10.0"),u.version("v1.9.9"))
        for tag in ["v0.1.0","v0.0.9","v0.2.0-beta.1","v../new","v01.99.9"]:
            self.assertIsNone(u.candidate(fixture(self.data,tag),"v0.1.0"))
        for key in ("draft","prerelease"):
            self.assertIsNone(u.candidate(dict(self.release,**{key:True}),"v0.1.0"))
        self.assertEqual(self.run_feed([])["state"],"empty")

    def test_ignore_prelaunch_release_by_id_not_version(self):
        stale = dict(fixture(self.data,"v0.9.0"), id=489741714)
        self.assertEqual(self.run_feed([stale])["state"], "current")
        self.assertEqual(self.run_feed([stale,self.release])["tag"], "v0.2.0")
        self.assertEqual(self.run_feed([dict(stale,id=600000000)])["tag"], "v0.9.0")

    def test_fresh_confirmation_then_download(self):
        item=self.run_feed([self.release,fixture(self.data,"v1.0.0")])
        self.assertEqual(item["tag"],"v1.0.0")
        self.assertFalse(list(self.root.iterdir()))
        self.config.update(wanted=item["digest"],tag=item["tag"])
        self.assertEqual(self.run_feed([self.release])["state"],"changed")
        saved=self.run_feed([fixture(self.data,"v1.0.0")],self.data)
        self.assertEqual(saved["state"],"saved")
        self.assertEqual((self.root/saved["name"]).read_bytes(),self.data)

    def test_bad_bytes_do_not_replace_known_file(self):
        item=u.candidate(self.release, "v0.1.0")
        path=self.root/item["name"]
        path.write_bytes(b"known")
        for data in [self.data[:-1],self.data+b"x",b"x"*len(self.data)]:
            with self.assertRaises(u.Invalid):
                u.save_archive(io.BytesIO(data),item,self.root)
            self.assertEqual(path.read_bytes(),b"known")
            self.assertEqual(list(self.root.iterdir()),[path])

    def test_bad_archive_layout(self):
        for member in ["other/file", "LumaCaption/../escape", "LumaCaption/Data/settings.dat",
                       "LumaCaption/GPU/foo", "LumaCaption/YiFuIF.exe:x", "LumaCaption/name\\x"]:
            data=archive(member).replace(b"name/x", b"name\\x")
            with self.assertRaises(u.Invalid):
                u.save_archive(io.BytesIO(data),u.candidate(fixture(data),"v0.1.0"),self.root)
        self.assertFalse(list(self.root.iterdir()))

    def staged_zip(self, extra=None, root="LumaCaption"):
        out=io.BytesIO()
        with zipfile.ZipFile(out,"w") as z:
            for name in sorted(u.REQUIRED):
                z.writestr(root+"/"+name,b"content")
            z.writestr(root+"/models/whisper-tiny/config.json",b"bundled")
            if extra:
                z.writestr(root+"/"+extra,b"blocked")
        data=out.getvalue()
        path=self.root/"download"
        path.write_bytes(data)
        return path,u.candidate(fixture(data),"v0.1.0")

    def test_install_verifies_again_and_does_not_stage_models(self):
        path,item=self.staged_zip()
        stamp=u.stage_archive(path,item,self.root,lambda *_:None)
        raw=(self.root/"manifest.json").read_bytes()
        self.assertEqual(hashlib.sha256(raw).hexdigest(),stamp)
        manifest=json.loads(raw)
        self.assertEqual(set(manifest["files"]),u.REQUIRED)
        self.assertFalse((self.root/"next/models").exists())
        for name,digest in manifest["files"].items():
            self.assertEqual(digest,hashlib.sha256((self.root/"next"/name).read_bytes()).hexdigest())

    def portable_feed(self, data, full=False, lite=False):
        release=fixture(self.data)
        tag=release["tag_name"]
        asset=dict(name=f"YiFuIF-{tag[1:]}-portable-windows-x64.zip",id=21,size=len(data),
                   state="uploaded",digest="sha256:"+hashlib.sha256(data).hexdigest())
        release["assets"].append(asset)
        def sign(file, text):
            item=dict(name=file["name"],size=file["size"],tag=tag,digest=file["digest"][7:],notes=text)
            return fixture_key.sign(u.signed_bytes(item))
        text=release["body"].split("\n\n<!--")[0]
        if lite:
            lite_asset=dict(asset,id=23,name=f"YiFuIF-{tag[1:]}-lite-portable-windows-x64.zip")
            release['assets'].append(lite_asset)
            text="<!-- yifu-lite-v1:"+sign(lite_asset,text)+" -->\n\n"+text
        if full:
            full_asset=dict(asset,id=22,name=f"YiFuIF-{tag[1:]}-full-portable-windows-x64.zip")
            release['assets'].append(full_asset)
            text="<!-- yifu-full-v1:"+sign(full_asset,text)+" -->\n\n"+text
        header="<!-- yifu-portable-v1:"+sign(asset,text)+" -->\n\n"+text
        release["body"]=header+"\n\n<!-- yifu-signature-v1:"+sign(release["assets"][0],header)+" -->"
        return release

    def test_full_portable_is_bound_to_both_older_updaters(self):
        release=self.portable_feed(self.data,full=True)
        item=u.candidate(release,"v0.1.0")
        self.assertEqual(item['asset'],22)
        self.assertNotIn('<!--',item['notes'])
        for i in range(3):
            assets=list(release['assets'])
            assets[i]=dict(assets[i],digest="sha256:"+"0"*64)
            with self.assertRaises(u.SignatureError):
                u.candidate(dict(release,assets=assets),"v0.1.0")
        with self.assertRaises(u.Invalid):
            u.candidate(dict(release,assets=release['assets'][:-1]),"v0.1.0")
        with self.assertRaises(u.SignatureError):
            u.candidate(dict(self.portable_feed(self.data),assets=release['assets']),"v0.1.0")

    def test_repository_history_is_preserved_but_not_shipped(self):
        with patch.object(sys, "path", [str(Path(__file__).resolve().parent), *sys.path]):
            import release_notes as notes
        with patch.object(notes,'ROOT',self.root):
            for name in notes.LOGS:
                path=self.root/name
                path.write_text('<p>Guide</p>\n\n'+notes.HEADING+'0.1.0**\n\n- old\n\n<p align="center">Links</p>',encoding='utf8')
            v=notes.package.APP_VERSION
            for content in ('new','edited'):
                rows=[(v,[content]*3)]
                notes.sync(rows,True)
                notes.sync(rows,False)
            for name in notes.LOGS:
                path=self.root/name
                text=path.read_text('utf8')
                self.assertEqual(text.count(notes.HEADING),2)
                self.assertIn('- old',text)
                shipped=notes.package.document_bytes(path).decode()
                self.assertIn('edited',shipped)
                self.assertIn('Links',shipped)
                self.assertNotIn('0.1.0',shipped)
                self.assertNotIn('- old',shipped)

    def test_lite_selection_and_integrity(self):
        release=self.portable_feed(self.data,full=True,lite=True)
        self.assertEqual(u.candidate(release,"v0.1.0")['asset'],22)
        with patch.object(u,'LITE',True):
            item=u.candidate(release,"v0.1.0")
            self.assertEqual(item['asset'],23)
            self.assertNotIn('<!--',item['notes'])
            with self.assertRaises(u.Invalid):
                u.candidate(self.portable_feed(self.data,full=True),"v0.1.0")
            with self.assertRaises(u.Invalid):
                u.candidate(self.portable_feed(self.data),"v0.1.0")
            for index in range(4):
                assets=list(release['assets'])
                assets[index]=dict(assets[index],digest="sha256:"+"0"*64)
                with self.assertRaises(u.SignatureError):
                    u.candidate(dict(release,assets=assets),"v0.1.0")
            with self.assertRaises(u.Invalid):
                u.candidate(dict(release,assets=release['assets']+[release['assets'][2]]),"v0.1.0")

    def test_packager_uses_one_branded_root_and_launcher(self):
        with patch.object(sys, "path", [str(Path(__file__).resolve().parent), *sys.path]):
            import package
        self.assertEqual(package.OUT.name, "YiFuIF")
        self.assertEqual(package.PROGRAM, "YiFuIF.exe")
        out=self.root/"arbitrary-build-folder"
        names=package.bundle.manifest()
        payload={'runtime/bundled/'+path for path in names}
        for name in (*u.REQUIRED,*payload,"LumaCaption.exe","Data/settings.dat","StreamTools/current.json",
                     "GPU/local.dll","runtime/bundled/YouTube/cache.txt"):
            path=out/name
            path.parent.mkdir(parents=True,exist_ok=True)
            path.write_bytes(b"test")
        with patch.object(package, "OUT", out), patch("builtins.print"):
            with self.assertRaises(RuntimeError):
                package.archive()
            fake={key:hashlib.sha256(b'test').hexdigest() for key in names}
            with patch.object(package.bundle,'manifest',return_value=fake):
                package.archive()
        with zipfile.ZipFile(self.root/"YiFuIF.zip") as z:
            self.assertEqual(set(z.namelist()),{"YiFuIF/"+name for name in set(u.REQUIRED)|payload})
            self.assertEqual(u.validate_members(z.infolist(),portable=True),"YiFuIF/")

        payload={p for p in payload if 'YouTube/' in p}
        dll=out/'runtime/Lib/site-packages/ctranslate2/cudnn64_9.dll'
        dll.parent.mkdir(parents=True)
        dll.write_bytes(b'test')
        fake={key:hashlib.sha256(b'test').hexdigest() for key in names if key.startswith('YouTube/')}
        with patch.object(package, "OUT", out), patch("builtins.print"), patch.object(package.bundle,'manifest',return_value=fake):
            package.archive(True)
        with zipfile.ZipFile(self.root/package.portable_name(package.APP_VERSION,True)) as z:
            self.assertEqual(set(z.namelist()),{"YiFuIF/"+name for name in set(u.REQUIRED)|payload|{'engine/lite.flag'}})

    def test_signed_portable_download_and_install(self):
        path,_=self.staged_zip(root="YiFuIF")
        data=path.read_bytes()
        release=self.portable_feed(data)
        item=u.candidate(release,"v0.1.0")
        self.assertEqual(item["name"],"YiFuIF-0.2.0-portable-windows-x64.zip")
        self.assertNotIn("<!--",item["notes"])
        u.save_archive(io.BytesIO(data),item,self.root)
        u.stage_archive(self.root/item["name"],item,self.root,lambda *_:None)
        self.assertEqual(set(json.loads((self.root/"manifest.json").read_bytes())["files"]),u.REQUIRED)
        self.assertTrue((self.root/"next/YiFuIF.exe").is_file())
        for subdir in ("models","YiFuIF","LumaCaption","Data"):
            self.assertFalse((self.root/"next"/subdir).exists())

    def test_portable_no_unsigned_or_ambiguous_fallback(self):
        release=self.portable_feed(self.data)
        for assets in [release["assets"][:1],release["assets"][1:],release["assets"]*2]:
            with self.assertRaises(u.Invalid):
                u.candidate(dict(release,assets=assets),"v0.1.0")
        for i in (0,1):
            assets=list(release["assets"])
            assets[i]=dict(assets[i],digest="sha256:"+"0"*64)
            with self.assertRaises(u.SignatureError):
                u.candidate(dict(release,assets=assets),"v0.1.0")
        with self.assertRaises(u.SignatureError):
            u.candidate(dict(self.release,assets=release["assets"]),"v0.1.0")
        item=u.candidate(release,"v0.1.0")
        with self.assertRaises(u.Invalid):
            u.save_archive(io.BytesIO(self.data),item,self.root)
        self.assertFalse((self.root/item["name"]).exists())

    def test_exactly_one_supported_application_folder(self):
        for root in ("YiFuIF","LumaCaption"):
            entries=[zipfile.ZipInfo(root+"/"+path) for path in u.REQUIRED]
            self.assertEqual(u.validate_members(entries),root+"/")
            other="YiFuIF" if root=="LumaCaption" else "LumaCaption"
            for bad in [other+"/docs/extra",root+"2/docs/extra",root+"/../other",
                        root+"//bad",root+"/Data/settings.dat",root+"/YIFUIF.exe"]:
                with self.subTest(bad=bad), self.assertRaises(u.Invalid):
                    u.validate_members(entries+[zipfile.ZipInfo(bad)])
        for root in ("yifuif","YiFuIF-old","other"):
            with self.assertRaises(u.Invalid):
                u.validate_members([zipfile.ZipInfo(root+"/"+path) for path in u.REQUIRED])

    def test_install_detects_changed_archive_before_extracting(self):
        path,item=self.staged_zip()
        path.write_bytes(b"x"*item["size"])
        with self.assertRaises(u.Invalid):
            u.stage_archive(path,item,self.root,lambda *_:None)
        self.assertFalse((self.root/"next").exists())

    def test_no_staging_into_user_folders_or_reserved_paths(self):
        for idx,bad in enumerate(["Data/records.srt","GPU/library.dll","Extensions/file",
            "engine/../Data/new","engine/CON.txt","runtime/file:stream","models/extra/file",
            "docs/test. ","extra.exe","engine/test~1.txt","engine/UPDATES.py"]):
            path,item=self.staged_zip(bad)
            folder=self.root/str(idx)
            folder.mkdir()
            with self.assertRaises(u.Invalid):
                u.stage_archive(path,item,folder,lambda *_:None)
            self.assertFalse((folder/"manifest.json").exists())

    def test_stage_rejects_links_and_case_collisions(self):
        e=zipfile.ZipInfo("LumaCaption/docs/link")
        e.external_attr=0o120777<<16
        path,_=self.staged_zip()
        with zipfile.ZipFile(path) as z:
            members=z.infolist()
        with self.assertRaises(u.Invalid):u.validate_members(members+[e])
        with self.assertRaises(u.Invalid):u.validate_members(members+[zipfile.ZipInfo("LumaCaption/YIFUIF.exe")])

    def test_full_build_size_and_runtime_paths(self):
        self.assertGreaterEqual(u.MAX_SIZE, 850*1024**2)
        with zipfile.ZipFile(io.BytesIO(archive())) as z:
            entries=z.infolist()
        for name in ('cuBLAS-12.8.4.1/cublas64_12.dll','YouTube/deno.exe'):
            entries.append(zipfile.ZipInfo('LumaCaption/runtime/bundled/'+name))
        self.assertEqual(u.validate_members(entries),'LumaCaption/')
        entries[-1].file_size=2*1024**3
        with self.assertRaises(u.Invalid):
            u.validate_members(entries)

    def test_missing_or_ambiguous_digest(self):
        for change in [dict(size=u.MAX_SIZE+1),dict(digest=None),dict(id=False),dict(state="new")]:
            release=fixture(self.data)
            release["assets"][0].update(change)
            self.assertEqual(self.run_feed([release])["state"],"invalid")
        self.release["assets"]*=2
        self.assertEqual(self.run_feed([self.release])["state"],"invalid")

    def test_public_requests_never_include_authorization(self):
        def moved(url):
            return urllib.error.HTTPError(u.API,302,"",{"Location":url},None)
        client=Mock()
        client.open.side_effect=[moved("https://release-assets.githubusercontent.com/file"),io.BytesIO(self.data)]
        u.open_api(client,u.API+"/assets/2",True)
        sent=[call.args[0] for call in client.open.call_args_list]
        self.assertNotIn("Authorization",sent[0].headers)
        self.assertNotIn("Authorization",sent[1].headers)
        for url in ["http://objects.githubusercontent.com/file","https://example.org/file"]:
            client.open.side_effect=moved(url)
            with self.assertRaises(u.Invalid):
                u.open_api(client,u.API+"/assets/2",True)

    def test_access_error_and_offline(self):
        for status,expected in [(401,"access"),(403,"access"),(404,"access"),(500,"offline")]:
            with patch.object(u,"open_api",side_effect=urllib.error.HTTPError(u.API,status,"",{},None)):
                self.assertEqual(u.run(self.config),dict(state=expected))

    def test_proxy_validation(self):
        for proxy in ["","file:///etc","https://host","http://a@host:9"]:
            with self.assertRaises(u.Invalid):
                u.network(dict(proxyMode="manual",proxy=proxy))


if __name__=="__main__":
    unittest.main()
