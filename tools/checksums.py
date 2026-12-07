"""为 release/ 下四端安装包生成 SHA256.txt 与 SHA256.json。"""
from __future__ import annotations

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import ROOT, get_version, sha256, write_text  # noqa: E402

RELEASE = ROOT / "release"


def package_names(version: str) -> list[str]:
    return [
        f"VirtualChemistryLab-Windows-v{version}.zip",
        f"VirtualChemistryLab-Android-v{version}.apk",
        f"VirtualChemistryLab-PWA-v{version}.zip",
        f"VirtualChemistryLab-Offline-v{version}.html",
    ]


def build(version: str) -> list[dict]:
    missing = [name for name in package_names(version) if not (RELEASE / name).is_file()]
    if missing:
        raise SystemExit("缺少安装包: " + ", ".join(missing))
    rows = []
    for name in package_names(version):
        path = RELEASE / name
        rows.append({"file": name, "bytes": path.stat().st_size, "sha256": sha256(path)})
    text = "".join(f"{row['sha256']}  {row['file']}  ({row['bytes']} bytes)\n" for row in rows)
    write_text(RELEASE / "SHA256.txt", text)
    write_text(RELEASE / "SHA256.json", json.dumps(rows, ensure_ascii=False, indent=2) + "\n")
    return rows


def main() -> int:
    version = get_version()
    for row in build(version):
        print(f"{row['sha256']}  {row['file']}  ({row['bytes']} bytes)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
