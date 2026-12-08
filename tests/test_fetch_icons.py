import importlib.util
import tempfile
import unittest
import urllib.error
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
spec = importlib.util.spec_from_file_location("fetch_icons", ROOT / "scripts" / "fetch-icons.py")
fetch_icons = importlib.util.module_from_spec(spec)
spec.loader.exec_module(fetch_icons)


class FakeResponse:
    def __init__(self, data):
        self.data = data

    def read(self):
        return self.data

    def __enter__(self):
        return self

    def __exit__(self, *a):
        return False


class FetchIconsTest(unittest.TestCase):
    def test_missing_files_skips_existing_and_duplicates(self):
        with tempfile.TemporaryDirectory() as d:
            (Path(d) / "Have.png").write_bytes(b"x")
            tiles = [
                {"wikiFiles": ["Have.png", "A.png"]},
                {"wikiFiles": ["A.png", "B.png"]},
                {"id": "no-icons"},
            ]
            self.assertEqual(fetch_icons.missing_files(tiles, Path(d)), ["A.png", "B.png"])

    def test_wiki_url(self):
        self.assertEqual(
            fetch_icons.wiki_url("Dragon_warhammer.png"),
            "https://oldschool.runescape.wiki/images/Dragon_warhammer.png",
        )
        self.assertEqual(
            fetch_icons.wiki_url("Tumeken's shadow.png"),
            "https://oldschool.runescape.wiki/images/Tumeken%27s_shadow.png",
        )

    def test_fetch_all(self):
        requests, sleeps = [], []

        def opener(req, timeout=None):
            requests.append(req)
            if req.full_url.endswith("Missing.png"):
                raise urllib.error.HTTPError(req.full_url, 404, "Not Found", {}, None)
            return FakeResponse(b"PNGDATA")

        with tempfile.TemporaryDirectory() as d:
            out = Path(d)
            fetched, failed = fetch_icons.fetch_all(
                ["A.png", "Missing.png", "B.png"], out, opener=opener, sleep=sleeps.append
            )
            self.assertEqual(fetched, ["A.png", "B.png"])
            self.assertEqual(failed, ["Missing.png"])
            self.assertEqual((out / "A.png").read_bytes(), b"PNGDATA")
            self.assertFalse((out / "Missing.png").exists())
            self.assertEqual(list(out.iterdir()).__len__(), 2)
        self.assertEqual(sleeps, [1.0, 1.0])
        for r in requests:
            self.assertEqual(r.get_header("User-agent"), fetch_icons.USER_AGENT)


if __name__ == "__main__":
    unittest.main()
