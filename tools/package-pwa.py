"""把 web/ 目录打包成可部署到静态站点的 PWA zip。"""
from __future__ import annotations

import argparse
import sys
import zipfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import ROOT, get_version  # noqa: E402


def build(version: str, web: Path = ROOT / "web") -> list[Path]:
    release = ROOT / "release"
    release.mkdir(parents=True, exist_ok=True)
    out = release / f"VirtualChemistryLab-PWA-v{version}.zip"
    alias = release / "虚拟化学实验室-PWA.zip"
    files = sorted(path for path in web.rglob("*") if path.is_file())
    with zipfile.ZipFile(out, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=9) as archive:
        for path in files:
            archive.write(path, path.relative_to(web).as_posix())
    alias.write_bytes(out.read_bytes())
    return [out, alias]


def main() -> int:
    parser = argparse.ArgumentParser(description="打包 PWA 静态站点")
    parser.add_argument("--version", default=None)
    args = parser.parse_args()
    version = args.version or get_version()
    paths = build(version)
    for path in paths:
        print(f"PWA ZIP: {path} ({path.stat().st_size / 1024:.1f} KB)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
