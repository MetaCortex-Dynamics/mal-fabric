#!/usr/bin/env python3
# SPDX-License-Identifier: Apache-2.0
"""Verify First Wire v0.1.0 and replay it without touching a developer's build."""
import argparse
import hashlib
from pathlib import Path
import subprocess
import sys
import tempfile

RELEASE = Path(__file__).resolve().parent / "release"
MANIFEST_SHA256 = "89732d01e74538c0b5116e3f2a7c3226a15a780c6d0a8eb9a69cb4a4020d0eb3"


def verified_copy(directory):
    manifest = (RELEASE / "SHA256SUMS").read_bytes()
    if hashlib.sha256(manifest).hexdigest() != MANIFEST_SHA256:
        raise ValueError("SHA256SUMS differs from the published manifest")
    for line in manifest.decode("utf-8").splitlines():
        digest, name = line.split("  ", 1)
        data = (RELEASE / name).read_bytes()
        if hashlib.sha256(data).hexdigest() != digest:
            raise ValueError(f"{name} differs from the published file")
        target = directory / name
        target.parent.mkdir(exist_ok=True, parents=True)
        target.write_bytes(data)
    print("PASS release manifest and all 44 listed files", flush=True)


def replay(directory, mode):
    options = {"static": ["--static"], "simulate": [], "prove": ["--prove"]}
    subprocess.run([sys.executable, "-B", "run.py", *options[mode]],
                   cwd=directory, check=True)
    for profile in ("worker", "audit", "both"):
        for name in ("fabric.json", "routes.vh"):
            path = Path(profile) / name
            actual = (directory / "build" / path).read_text(encoding="utf-8")
            expected = (directory / "evidence" / path).read_text(encoding="utf-8")
            if actual != expected:
                raise ValueError(f"{path} differs from the reference")
    print("PASS all three graphs and reader masks")
    for source in (["evidence"] if mode == "static" else ["evidence", "build"]):
        result = subprocess.run([sys.executable, "-B", "compare.py", source],
                                cwd=directory, text=True, stdout=subprocess.PIPE, check=True)
        print(f"{source}\n{result.stdout}", end="")
        if result.stdout.splitlines() != [
            "worker 66 cycles busy",
            "both 153 cycles busy",
            "Additional waiting with audit reader: 87 cycles",
        ]:
            raise ValueError(f"unexpected first busy intervals in {source}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("mode", choices=["static", "simulate", "prove"],
                        nargs="?", default="static")
    args = parser.parse_args()
    if sys.version_info < (3, 11):
        parser.error("use Python 3.11 or later")
    try:
        with tempfile.TemporaryDirectory(prefix="first-wire-") as tmp:
            directory = Path(tmp)
            verified_copy(directory)
            replay(directory, args.mode)
    except (OSError, ValueError, subprocess.CalledProcessError) as error:
        sys.exit(f"First Wire verification failed — {error}")


if __name__ == "__main__":
    main()
