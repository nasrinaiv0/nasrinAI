"""Validate NasrinAI's pinned Superpowers import without running its helpers."""

import argparse
from pathlib import Path
import re
import sys


SKILLS = (
    "brainstorming",
    "diagnosing-superpowers",
    "dispatching-parallel-agents",
    "executing-plans",
    "finishing-a-development-branch",
    "receiving-code-review",
    "requesting-code-review",
    "subagent-driven-development",
    "systematic-debugging",
    "test-driven-development",
    "using-git-worktrees",
    "using-superpowers",
    "verification-before-completion",
    "writing-plans",
    "writing-skills",
)

ENTRYPOINT_FIELDS = re.compile(r"^(name|description):[ \t]*(.*)$", re.MULTILINE)


def validate_entrypoint(entrypoint: Path, skill: str) -> list[str]:
    if entrypoint.parent.is_symlink() or entrypoint.is_symlink():
        return [f"{skill}/SKILL.md must be a regular repository file"]
    try:
        text = entrypoint.read_text(encoding="utf-8")
    except (OSError, UnicodeError) as error:
        return [f"{skill}/SKILL.md cannot be read: {error}"]

    opening, _, remainder = text.partition("\n")
    header, closing, body = remainder.partition("\n---\n")
    if opening != "---" or not closing:
        return [f"{skill}/SKILL.md is missing delimited front matter"]

    fields: dict[str, list[str]] = {"name": [], "description": []}
    for key, value in ENTRYPOINT_FIELDS.findall(header):
        fields[key].append(value.strip())

    errors = []
    if fields["name"] not in ([skill], [f'"{skill}"'], [f"'{skill}'"]):
        errors.append(f"{skill}/SKILL.md must declare exactly one name matching its directory")
    descriptions = fields["description"]
    if len(descriptions) != 1 or not descriptions[0].strip("'\" \t"):
        errors.append(f"{skill}/SKILL.md must declare one nonempty description")
    if not body.strip():
        errors.append(f"{skill}/SKILL.md has no instructions")
    return errors


def validate_import(skills_dir: Path) -> list[str]:
    license_file = skills_dir / "LICENSE.superpowers"
    errors = []
    if license_file.is_symlink() or not license_file.is_file() or not license_file.stat().st_size:
        errors.append("LICENSE.superpowers is missing or empty")
    for skill in SKILLS:
        errors.extend(validate_entrypoint(skills_dir / skill / "SKILL.md", skill))
    return errors


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "skills_dir",
        nargs="?",
        type=Path,
        default=Path(__file__).resolve().parents[1] / ".agents" / "skills",
    )
    errors = validate_import(parser.parse_args().skills_dir)
    if errors:
        print("\n".join(errors), file=sys.stderr)
        return 1
    print(f"Validated {len(SKILLS)} Superpowers skill entrypoints and the license file.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
