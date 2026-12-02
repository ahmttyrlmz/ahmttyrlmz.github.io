import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "vendor"))
from turkish_suffix import analyze, inflect


class IntegrationTests(unittest.TestCase):
    def test_suffix_chain(self):
        self.assertEqual(inflect("kitap", "plural", "locative"), "kitaplarda")

    def test_proper_noun(self):
        self.assertEqual(inflect("İstanbul", "locative", proper=True), "İstanbul'da")

    def test_explanation(self):
        result = analyze("Ankara", ["poss_3sg", "locative"], proper=True)
        self.assertEqual(result.steps[1].before, result.steps[0].after)

    def test_invalid_suffix(self):
        with self.assertRaises(ValueError):
            inflect("ev", "unknown")


if __name__ == "__main__":
    unittest.main()
