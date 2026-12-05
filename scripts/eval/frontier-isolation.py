"""Trusted Linux launcher for the fixed local evaluator, not arbitrary code."""
import os
import re
import resource
import shutil
import stat
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
ENV = {"PATH": "/usr/bin:/usr/local/bin:/bin", "LANG": "C.UTF-8"}
SOURCES = (
    "src/ai/logic.js", "src/knowledge/quality-benchmark.js",
    "src/knowledge/heldout-evaluation.js", "scripts/eval/frontier-lab.js",
    "scripts/eval/frontier-local-core.js", "scripts/eval/frontier-sandbox-entry.js",
)

def command(*args):
    return subprocess.check_output(args, cwd=ROOT, env=ENV, text=True).strip()

def stage_binary(root, source, target):
    binary = Path(source).resolve(strict=True)
    paths = [(binary, target)]
    for line in command("ldd", str(binary)).splitlines():
        if "not found" in line:
            raise RuntimeError("missing runtime library")
        match = re.search(r"(/\S+)\s+\(", line)
        if match:
            library = match.group(1)
            paths.append((Path(library).resolve(strict=True), library))
    for src, dest in paths:
        path = root / dest.lstrip("/")
        path.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(src, path)
        path.chmod(0o555)

def enter(root, revision):
    if os.getpid() != 1:
        raise RuntimeError("PID namespace required before mount")
    subprocess.run(["mount", "--bind", root, root], check=True, env=ENV)
    output = str(Path(root) / "out")
    subprocess.run(["mount", "--bind", output, output], check=True, env=ENV)
    subprocess.run(["mount", "-o", "remount,bind,ro", root], check=True, env=ENV)
    resource.setrlimit(resource.RLIMIT_FSIZE, (16 * 1024 * 1024,) * 2)
    resource.setrlimit(resource.RLIMIT_CORE, (0, 0))
    os.chdir(root)
    os.execve("/usr/bin/chroot", ["chroot", root, "/usr/bin/setpriv",
        "--bounding-set=-all", "--inh-caps=-all", "--ambient-caps=-all",
        "--no-new-privs", "--", "/usr/local/bin/node", "--max-old-space-size=128",
        "/app/scripts/eval/frontier-sandbox-entry.js", revision], ENV)

def launch(args):
    probe = args == ["--probe"]
    if not probe and len(args) != 2:
        raise SystemExit("usage: run-frontier-isolated.sh MANIFEST OUTPUT | --probe")
    revision = command("git", "rev-parse", "HEAD")
    if not re.fullmatch(r"[a-f0-9]{40}", revision):
        raise RuntimeError("invalid revision")
    if not probe:
        manifest = Path(args[0]).resolve(strict=True)
        output = Path(args[1]).absolute()
        output = output.parent.resolve(strict=True) / output.name
        if ROOT in manifest.parents or ROOT in output.parents or output == ROOT:
            raise ValueError("private input and output must stay outside repository")
        if not manifest.is_file() or manifest.stat().st_size > 512000 or output.exists() or output.is_symlink():
            raise ValueError("invalid private input or output")
    with tempfile.TemporaryDirectory(prefix="frontier-jail-") as tmp:
        root = Path(tmp)
        for folder in ("app", "input", "out"):
            (root / folder).mkdir()
        (root / "app/package.json").write_text('{"type":"module"}')
        for name in SOURCES:
            dest = root / "app" / name
            dest.parent.mkdir(parents=True, exist_ok=True)
            if not probe:
                committed = subprocess.check_output(["git", "show", revision + ":" + name], cwd=ROOT, env=ENV)
                if committed != (ROOT / name).read_bytes():
                    raise RuntimeError("evaluator source differs from recorded revision")
                dest.write_bytes(committed)
            else:
                shutil.copyfile(ROOT / name, dest)
        if probe:
            (root / "input/manifest.json").write_text("{}")
        else:
            shutil.copyfile(manifest, root / "input/manifest.json")
        stage_binary(root, shutil.which("node", path=ENV["PATH"]), "/usr/local/bin/node")
        stage_binary(root, "/usr/bin/setpriv", "/usr/bin/setpriv")
        subprocess.run(["unshare", "--user", "--map-root-user", "--mount", "--propagation", "private",
            "--pid", "--fork", "--kill-child=SIGKILL", "--net", "--ipc", "--uts", "--",
            "/usr/bin/python3", str(Path(__file__).resolve()), "--enter", tmp,
            "--probe" if probe else revision], env=ENV, check=True, timeout=130, close_fds=True, stdin=subprocess.DEVNULL)
        if not probe:
            result = root / "out/result"
            if not stat.S_ISDIR(result.lstat().st_mode):
                raise RuntimeError("nonregular result directory")
            names = ("public-key.pem", "reports.json", "index.html")
            for name in names:
                if not stat.S_ISREG((result / name).lstat().st_mode):
                    raise RuntimeError("nonregular output")
            output.mkdir(mode=0o700)
            for name in names:
                with (output / name).open("xb") as dest:
                    dest.write((result / name).read_bytes())
                (output / name).chmod(0o600)

if __name__ == "__main__":
    if len(sys.argv) == 4 and sys.argv[1] == "--enter":
        enter(sys.argv[2], sys.argv[3])
    else:
        launch(sys.argv[1:])
