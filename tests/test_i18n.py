"""日本語・英語の辞書の抜けを調べる。実行: python3 -m unittest discover tests"""
import html
import json
import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
EN = json.loads((ROOT / "static/i18n/en.json").read_text())
JA = json.loads((ROOT / "static/i18n/ja.json").read_text())
INDEX = (ROOT / "static/index.html").read_text()
MAIN = (ROOT / "main.py").read_text()
JAPANESE = re.compile(r"[ぁ-んァ-ヶ一-龠]")


def placeholders(entry):
    values = entry.values() if isinstance(entry, dict) else [entry]
    return {name for v in values for name in re.findall(r"\{(\w+)\}", v)}


def used_keys():
    keys = set(re.findall(r'data-i18n(?:-placeholder|-title|-alt)?="([^"]+)"', INDEX))
    # t('a.b') と t(cond ? 'a.b' : 'a.c')、setCountText(el, 'a.b', n)
    for args in re.findall(r"(?<![\w.])(?:I18N\.)?t\(([^()]*?)(?:,\s*\{|\))", INDEX):
        keys |= set(re.findall(r"'([a-z]+\.\w+)'", args))
    keys |= set(re.findall(r"setCountText\(\w+, '([^']+)'", INDEX))
    # 組み立てる鍵
    keys |= {f"status.{s}" for s in ("pending", "running", "done", "error", "cancelled")}
    job_types = re.findall(r"createJob\('(\w+)'", INDEX)
    keys |= {f"jobType.{t}" for t in job_types if t != "image_"}
    keys |= {f"jobType.image_{op}" for op in ("resize", "convert", "compress", "crop")}
    keys |= {f"error.{c}" for c in re.findall(r'ApiError\(\d+, "(\w+)"', MAIN)}
    return keys


class DictionaryTest(unittest.TestCase):
    def test_same_keys(self):
        self.assertEqual(sorted(EN), sorted(JA))

    def test_same_placeholders(self):
        for key in EN:
            with self.subTest(key=key):
                self.assertEqual(placeholders(EN[key]), placeholders(JA[key]))

    def test_plural_forms(self):
        for key, entry in EN.items():
            if isinstance(entry, dict):
                with self.subTest(key=key):
                    self.assertEqual(set(entry), {"one", "other"})
                    self.assertIn("other", JA[key])

    def test_used_keys_exist(self):
        self.assertEqual(sorted(used_keys() - set(EN)), [])

    def test_no_unused_keys(self):
        # 定数の表を経由して引く鍵もあるので、引用符付きで現れれば使っているとみなす
        quoted = set(re.findall(r"['\"]([a-z]+\.\w+)['\"]", INDEX))
        self.assertEqual(sorted(set(EN) - used_keys() - quoted), [])


class MarkupTest(unittest.TestCase):
    def test_default_text_is_english(self):
        # HTML に書いた文言は辞書が読めないときに出るので、en.json と一致させる
        for key, text in re.findall(r'data-i18n="([^"]+)">([^<]*)<', INDEX):
            with self.subTest(key=key):
                if "${" in text or "{tool}" in str(EN[key]):
                    continue
                self.assertEqual(html.unescape(text.strip()), EN[key])

    def test_no_hardcoded_japanese(self):
        body = re.sub(r"<!--.*?-->|/\*.*?\*/", "", INDEX, flags=re.S)
        body = re.sub(r"(^|\s)//[^\n]*", r"\1", body)
        body = body.replace('lang="ja">日本語<', "")
        self.assertEqual([line.strip() for line in body.splitlines() if JAPANESE.search(line)], [])


if __name__ == "__main__":
    unittest.main()
