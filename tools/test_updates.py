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


def archive(extra=None):
    b = io.BytesIO()
    with zipfile.ZipFile(b,"w") as z:
        for f in ("YiFuIF.exe", "runtime/python.exe", "engine/updates.py"):
            z.writestr("LumaCaption/"+f, b"fixture")
        if extra:
            z.writestr(extra,b"x")
    return b.getvalue()


def fixture(data, tag="v0.2.0"):
    return dict(tag_name=tag, draft=False, prerelease=False, body="## zh\n测试\n## en\nTest\n## ja\nテスト",
                assets=[dict(name="YiFuIF-"+tag[1:]+"-windows-x64.zip", id=20, size=len(data),
                state="uploaded", digest="sha256:"+hashlib.sha256(data).hexdigest())])


class TestUpdates(unittest.TestCase):
    def setUp(self):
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
