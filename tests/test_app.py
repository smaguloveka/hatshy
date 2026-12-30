"""Сервер и интерфейс: страницы открываются, вся статика на месте, внешних адресов нет. Модели и LLM не нужны."""
import json
import re
import unittest
from pathlib import Path

from fastapi.testclient import TestClient

from app.main import app

ROOT = Path(__file__).resolve().parent.parent
STATIC = ROOT / "app" / "static"


class AppTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.cm = TestClient(app)
        cls.client = cls.cm.__enter__()

    @classmethod
    def tearDownClass(cls):
        cls.cm.__exit__(None, None, None)

    def test_pages_and_assets(self):
        for page in ("/", "/m"):
            r = self.client.get(page)
            self.assertEqual(r.status_code, 200)
            assets = re.findall(r'(?:src|href)="([^"]+)"', r.text)
            self.assertTrue(assets)
            for url in assets:
                with self.subTest(page=page, url=url):
                    self.assertTrue(url.startswith("/"), "внешний адрес на странице")
                    self.assertEqual(self.client.get(url).status_code, 200)

    def test_font_files_exist(self):
        for url in re.findall(r"url\((/[^)]+)\)", (STATIC / "fonts.css").read_text()):
            self.assertEqual(self.client.get(url).status_code, 200, url)

    def test_state_and_setup(self):
        state = self.client.get("/api/state").json()
        self.assertEqual(state["meetings"], [])
        self.assertEqual(state["settings"]["consent_audio"], (STATIC / "consent.mp3").is_file())
        setup = self.client.get("/api/setup")  # работает и до скачивания моделей
        self.assertEqual(setup.status_code, 200)
        self.assertFalse(setup.json()["onboarded"])

    def test_live_meeting_lifecycle(self):
        mid = self.client.post("/api/live/start", json={"title": "Проверка", "source": "mic"}).json()["id"]
        self.assertEqual(self.client.get(f"/api/meetings/{mid}").json()["title"], "Проверка")
        self.assertTrue(self.client.delete(f"/api/meetings/{mid}").json()["ok"])
        self.assertEqual(self.client.get(f"/api/meetings/{mid}").status_code, 404)


class DataTest(unittest.TestCase):
    def test_translations_have_same_keys(self):
        d = json.loads((STATIC / "i18n.json").read_text())
        self.assertEqual(set(d["kk"]), set(d["en"]))

    def test_mock_and_gold_agree(self):
        """Демо-протокол и эталон описывают одну и ту же вымышленную встречу."""
        demo = json.loads((STATIC / "mock" / "meeting_1.json").read_text())
        gold = [t for t in json.loads((ROOT / "eval" / "gold.json").read_text())["tasks"] if t["meeting"] == 1]
        self.assertEqual([(t["owner"], t["due"] or "") for t in demo["tasks"]],
                         [(t["assignee"], t["deadline_iso"]) for t in gold])
        for t in demo["tasks"]:
            self.assertIn(t["quote"], demo["segments"][t["seg_idx"]]["x"])


if __name__ == "__main__":
    unittest.main()
