"""Offline exact-path scope preflight for a NUL-delimited Git change list."""
import argparse
import json
import sys

MAX_BYTES = 1_048_576
MAX_PATHS = 10_000


def valid_path(path):
    return (isinstance(path, str) and 0 < len(path) <= 4096
            and "\\" not in path and ":" not in path
            and path.isprintable()
            and all(part not in ("", ".", "..") for part in path.split("/")))


def evaluate(raw, allowed):
    if (not isinstance(raw, bytes) or len(raw) > MAX_BYTES
            or not allowed or len(allowed) > MAX_PATHS
            or not all(valid_path(path) for path in allowed)):
        raise ValueError("invalid or oversized scope input")
    if raw and not raw.endswith(b"\0"):
        raise ValueError("expected NUL-delimited Git paths")
    try:
        paths = raw[:-1].decode("utf-8", errors="strict").split("\0") if raw else []
    except UnicodeError:
        raise ValueError("unsupported path encoding") from None
    if len(paths) > MAX_PATHS or not all(valid_path(path) for path in paths):
        raise ValueError("invalid or oversized changed path list")
    changes = set(paths)
    unexpected = sorted(changes.difference(allowed))
    return {"status": "review_required" if unexpected else "within_scope",
            "changed_count": len(changes), "unexpected_paths": unexpected}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--allow", action="append", required=True, metavar="PATH")
    args = parser.parse_args()
    try:
        result = evaluate(sys.stdin.buffer.read(MAX_BYTES + 1), args.allow)
    except ValueError as error:
        print(json.dumps({"status": "invalid_input", "reason": str(error)}))
        return 2
    print(json.dumps(result, ensure_ascii=True, sort_keys=True))
    return 1 if result["unexpected_paths"] else 0


if __name__ == "__main__":
    raise SystemExit(main())
