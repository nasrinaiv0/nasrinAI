import json
from pathlib import Path
import subprocess
import sys
import unittest

from scripts.check_change_scope import MAX_BYTES, evaluate


class ChangeScopeTest(unittest.TestCase):
    def test_exact_paths(self):
        self.assertEqual(evaluate(b"docs/a.md\0src/a.py\0", ["src/a.py", "docs/a.md"])["status"], "within_scope")

    def test_sibling_prefix_and_case_are_not_allowed(self):
        result = evaluate(b"src/a.py.bak\0src/A.py\0", ["src/a.py"])
        self.assertEqual(result["unexpected_paths"], ["src/A.py", "src/a.py.bak"])

    def test_rename_requires_both_paths(self):
        self.assertEqual(evaluate(b"old.py\0new.py\0", ["new.py"])["unexpected_paths"], ["old.py"])

    def test_empty_and_duplicate_paths(self):
        self.assertEqual(evaluate(b"", ["a"])["changed_count"], 0)
        self.assertEqual(evaluate(b"a\0a\0", ["a"])["changed_count"], 1)

    def test_invalid_input(self):
        for raw in (b"a", b"../a\0", b"/a\0", b"a\\b\0", b"a\n\0", b"\xff\0", b"\0", b"a\0\0", b"x" * (MAX_BYTES + 1)):
            with self.subTest(raw=raw[:20]), self.assertRaises(ValueError):
                evaluate(raw, ["a"])
        for allow in ([], ["src/../a"], ["/a"], ["a//b"], ["C:a"]):
            with self.subTest(allow=allow), self.assertRaises(ValueError):
                evaluate(b"a\0", allow)

    def test_cli_exit_codes(self):
        script = Path(__file__).resolve().parents[1] / "scripts/check_change_scope.py"
        for raw, code in ((b"a\0", 0), (b"b\0", 1), (b"a", 2)):
            result = subprocess.run([sys.executable, "-I", str(script), "--allow", "a"], input=raw, capture_output=True, check=False)
            self.assertEqual(result.returncode, code)
            self.assertIn("status", json.loads(result.stdout))


if __name__ == "__main__":
    unittest.main()
