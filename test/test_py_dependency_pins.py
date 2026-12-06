import json
from pathlib import Path
import subprocess
import sys
import unittest

from scripts.check_dependency_pins import MAX_BYTES, audit


class DependencyPinTest(unittest.TestCase):
    def test_pinned_requirements(self):
        self.assertEqual(audit(b"pandas==2.2.3\n# comment\nrequests==2.32.5 # note\n", "requirements")["status"], "no_direct_pin_findings")

    def test_ranges_and_duplicate_normalization(self):
        report = audit(b"pandas>=2.2,<4\nfoo_bar==1.0\nfoo-bar==2.0\n", "requirements")
        self.assertEqual([f["kind"] for f in report["findings"]], ["not_exactly_pinned", "duplicate_declaration"])

    def test_stdlib_and_unsupported_redaction(self):
        report = audit(b"typing==1.0\n-r private.txt\nfoo @ https://example.invalid/secret-value\nfoo==1.2; python_version > '3'\n", "requirements")
        self.assertIn("stdlib_name_collision", [f["kind"] for f in report["findings"]])
        self.assertEqual(sum(f["kind"] == "unsupported_spec" for f in report["findings"]), 3)
        self.assertNotIn("duplicate_declaration", [f["kind"] for f in report["findings"]])
        self.assertNotIn("secret-value", json.dumps(report))
        self.assertNotIn("private.txt", json.dumps(report))

    def test_invalid_lexical_pins_require_review(self):
        self.assertEqual(len(audit(b"x==1...\ny==1.2.*\n", "requirements")["findings"]), 2)

    def test_npm_ranges_and_peers(self):
        report = audit(b'{"dependencies":{"a":"1.2.3","b":"^1.0.0"},"peerDependencies":{"a":"^1"},"devDependencies":{"a":"1.2.3"}}', "npm")
        self.assertEqual([f["kind"] for f in report["findings"]], ["not_exactly_pinned", "duplicate_declaration"])
        self.assertEqual(report["entries_checked"], 3)

    def test_invalid_inputs(self):
        for raw, kind in ((b"\xff", "requirements"), (b"x" * (MAX_BYTES + 1), "npm"), (b'{"dependencies":{"x":"1","x":"2"}}', "npm"), (b'{"dependencies":[]}', "npm"), (b"[]", "npm")):
            with self.subTest(raw=raw[:20]), self.assertRaises(ValueError):
                audit(raw, kind)

    def test_cli_exit_codes(self):
        script = Path(__file__).resolve().parents[1] / "scripts/check_dependency_pins.py"
        for raw, code in ((b"x==1.2\n", 0), (b"x>=1.2\n", 1), (b"\xff", 2)):
            result = subprocess.run([sys.executable, "-I", str(script), "requirements"], input=raw, capture_output=True, check=False)
            self.assertEqual(result.returncode, code)
            self.assertIn("status", json.loads(result.stdout))


if __name__ == "__main__":
    unittest.main()
