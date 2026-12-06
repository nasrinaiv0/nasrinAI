"""Offline direct-dependency pin triage; not a resolver, lock or CVE scanner."""
import argparse
import json
import re
import sys

MAX_BYTES = 1_048_576
MAX_ENTRIES = 10_000
PY_ENTRY = re.compile(r"([A-Za-z0-9][A-Za-z0-9._-]*)(?:\[[A-Za-z0-9_,. -]+\])?\s*(.*)")
PY_EXACT = re.compile(r"==\s*[0-9]+(?:\.[0-9]+)*(?:(?:a|b|rc)[0-9]+)?(?:\.post[0-9]+)?(?:\.dev[0-9]+)?(?:\+[A-Za-z0-9]+(?:[._-][A-Za-z0-9]+)*)?", re.I)
NPM_NAME = re.compile(r"(?:@[a-z0-9._-]+/)?[a-z0-9][a-z0-9._-]*")
NPM_EXACT = re.compile(r"(?:0|[1-9][0-9]*)\.(?:0|[1-9][0-9]*)\.(?:0|[1-9][0-9]*)(?:-[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?(?:\+[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?")
SECTIONS = ("dependencies", "devDependencies", "optionalDependencies", "peerDependencies")


def normalize(name):
    return re.sub(r"[-_.]+", "-", name).lower()


def unique_object(pairs):
    result = {}
    for key, value in pairs:
        if key in result:
            raise ValueError("duplicate JSON key")
        result[key] = value
    return result


def audit(raw, kind):
    if not isinstance(raw, bytes) or len(raw) > MAX_BYTES:
        raise ValueError("invalid or oversized manifest")
    try:
        text = raw.decode("utf-8", errors="strict")
    except UnicodeError:
        raise ValueError("invalid manifest encoding") from None
    findings = []
    seen = set()
    count = 0

    def inspect(name, locator, exact, unsupported=False):
        nonlocal count
        count += 1
        if count > MAX_ENTRIES:
            raise ValueError("too many dependency entries")
        if name is not None:
            if name in seen:
                findings.append({"kind": "duplicate_declaration", "location": locator, "package": name})
            seen.add(name)
        if unsupported or not exact:
            findings.append({"kind": "unsupported_spec" if unsupported else "not_exactly_pinned", "location": locator, "package": name})

    if kind == "requirements":
        stdlib = {normalize(name) for name in sys.stdlib_module_names}
        for number, line in enumerate(text.splitlines(), 1):
            line = re.split(r"\s+#", line.strip(), maxsplit=1)[0]
            if not line or line.startswith("#"):
                continue
            match = PY_ENTRY.fullmatch(line)
            if not match or line.endswith("\\") or "://" in line or "@" in line or ";" in line:
                inspect(None, number, False, True)
                continue
            name, spec = match.groups()
            name = normalize(name)
            if name in stdlib:
                findings.append({"kind": "stdlib_name_collision", "location": number, "package": name})
            unsupported = bool(spec and not re.match(r"^(?:===|==|!=|~=|<=|>=|<|>)", spec))
            inspect(name, number, bool(PY_EXACT.fullmatch(spec)), unsupported)
    elif kind == "npm":
        try:
            manifest = json.loads(text, object_pairs_hook=unique_object)
        except (ValueError, RecursionError):
            raise ValueError("invalid or duplicate-key JSON manifest") from None
        if not isinstance(manifest, dict):
            raise ValueError("expected JSON object")
        for section in SECTIONS:
            entries = manifest.get(section, {})
            if not isinstance(entries, dict):
                raise ValueError("invalid dependency section")
            for name, spec in entries.items():
                if not NPM_NAME.fullmatch(name) or not isinstance(spec, str):
                    inspect(None, section, False, True)
                    continue
                # A peer range is a compatibility declaration, not an install pin.
                if section == "peerDependencies":
                    continue
                inspect(name, section, bool(NPM_EXACT.fullmatch(spec)), ":" in spec or "/" in spec)
    else:
        raise ValueError("unsupported manifest kind")
    return {"status": "review_required" if findings else "no_direct_pin_findings", "entries_checked": count, "findings": findings}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("kind", choices=("requirements", "npm"))
    args = parser.parse_args()
    try:
        result = audit(sys.stdin.buffer.read(MAX_BYTES + 1), args.kind)
    except ValueError as error:
        print(json.dumps({"status": "invalid_input", "reason": str(error)}))
        return 2
    print(json.dumps(result, ensure_ascii=True, sort_keys=True))
    return 1 if result["findings"] else 0


if __name__ == "__main__":
    raise SystemExit(main())
