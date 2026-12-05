from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

from scripts.validate_superpowers_skills import validate_entrypoint, validate_import


class SuperpowersIntegrityTests(unittest.TestCase):
    def test_vendored_superpowers_import(self):
        repository = Path(__file__).resolve().parents[1]
        errors = validate_import(repository / ".agents" / "skills")
        self.assertEqual(errors, [], "\n".join(errors))

    def setUp(self):
        scratch = TemporaryDirectory()
        self.addCleanup(scratch.cleanup)
        self.root = Path(scratch.name)
        self.entry = self.root / "example" / "SKILL.md"
        self.entry.parent.mkdir()

    def check_entry(self, text):
        self.entry.write_text(text, encoding="utf-8")
        return validate_entrypoint(self.entry, "example")

    def test_accepts_a_skill_with_a_quoted_description(self):
        self.assertEqual(self.check_entry('---\nname: example\ndescription: "Use this."\n---\nRun it.\n'), [])

    def test_rejects_a_duplicate_or_wrong_name(self):
        for names in ("name: other", "name: example\nname: example"):
            with self.subTest(names=names):
                errors = self.check_entry(f"---\n{names}\ndescription: Use this.\n---\nRun it.\n")
                self.assertTrue(any("name matching" in error for error in errors))

    def test_rejects_empty_description_and_missing_body(self):
        errors = self.check_entry('---\nname: example\ndescription: ""\n---\n')
        self.assertTrue(any("nonempty description" in error for error in errors))
        self.assertTrue(any("no instructions" in error for error in errors))

    def test_reports_missing_entrypoints_and_license(self):
        errors = validate_import(self.root)
        self.assertTrue(any("LICENSE.superpowers" in error for error in errors))
        self.assertTrue(any("brainstorming/SKILL.md cannot be read" in error for error in errors))


if __name__ == "__main__":
    unittest.main()
