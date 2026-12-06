#!/usr/bin/env python3
"""版本同步、变更日志与旧版归档。

用法：
  python tools/release.py check
  python tools/release.py bump patch --note "修复 ..."
  python tools/release.py archive
  python tools/release.py archive --version 1.0.2
"""

from __future__ import annotations

import argparse
import datetime as dt
import hashlib
import json
import re
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
VERSION_FILE = ROOT / "VERSION"
CHANGELOG = ROOT / "CHANGELOG.md"
README = ROOT / "README.md"


def first_existing(*paths: Path) -> Path:
    for path in paths:
        if path.exists():
            return path
    return paths[0]


WEB_INDEX = first_existing(ROOT / "web" / "index.html", ROOT / "index.html")
WEB_SW = first_existing(ROOT / "web" / "sw.js", ROOT / "sw.js")
ROOT_PACKAGE = ROOT / "package.json"
WIN_PACKAGE = ROOT / "release" / "_build" / "windows-src" / "package.json"
ANDROID_MANIFEST = (
    ROOT / "release" / "_build" / "android-src" / "app" / "src" / "main"
    / "AndroidManifest.xml"
)
RELEASE_DIR = ROOT / "release"
ARCHIVE_DIR = RELEASE_DIR / "archive"


def read(path: Path) -> str:
    return path.read_text(encoding="utf-8")


def write(path: Path, text: str) -> None:
    path.write_text(text, encoding="utf-8", newline="")


def version_tuple(value: str) -> tuple[int, int, int]:
    m = re.fullmatch(r"(\d+)\.(\d+)\.(\d+)", value.strip())
    if not m:
        raise SystemExit(f"版本号格式不正确：{value!r}")
    return tuple(int(x) for x in m.groups())


def next_version(current: str, part: str) -> str:
    major, minor, patch = version_tuple(current)
    if part == "major":
        return f"{major + 1}.0.0"
    if part == "minor":
        return f"{major}.{minor + 1}.0"
    return f"{major}.{minor}.{patch + 1}"


def sync_version(new: str, bump_android_code: bool = False) -> list[str]:
    changed: list[str] = []

    old = read(VERSION_FILE).strip()
    if old != new:
        write(VERSION_FILE, new)
        changed.append("VERSION")

    packages = [(ROOT_PACKAGE, "package.json")]
    if WIN_PACKAGE.exists():
        packages.append((WIN_PACKAGE, "windows-src/package.json"))
    for path, label in packages:
        data = json.loads(read(path))
        if data.get("version") != new:
            data["version"] = new
            write(path, json.dumps(data, ensure_ascii=False, indent=2) + "\n")
            changed.append(label)

    html = read(WEB_INDEX)
    html2 = re.sub(r'(<meta name="app-version" content=")[^"]+(")', rf"\g<1>{new}\g<2>", html)
    html2 = re.sub(r'(<span class="version-pill"[^>]*>v)[^<]+(</span>)', rf"\g<1>{new}\g<2>", html2)
    if html2 != html:
        write(WEB_INDEX, html2)
        changed.append("web/index.html")

    sw = read(WEB_SW)
    m = re.search(r"virtual-chemistry-lab-v(\d+)", sw)
    if not m:
        raise SystemExit("web/sw.js 中没有找到缓存版本")
    if bump_android_code:
        cache_new = f"virtual-chemistry-lab-v{int(m.group(1)) + 1}"
        sw2 = sw.replace(m.group(0), cache_new)
        if sw2 != sw:
            write(WEB_SW, sw2)
            changed.append("web/sw.js")

    manifest = read(ANDROID_MANIFEST) if ANDROID_MANIFEST.exists() else ""
    if manifest:
        manifest2 = re.sub(r'android:versionName="[^"]+"', f'android:versionName="{new}"', manifest)
        if bump_android_code:
            code_m = re.search(r'android:versionCode="(\d+)"', manifest2)
            if not code_m:
                raise SystemExit("AndroidManifest.xml 中没有找到 versionCode")
            manifest2 = manifest2.replace(
                f'android:versionCode="{code_m.group(1)}"',
                f'android:versionCode="{int(code_m.group(1)) + 1}"',
            )
        if manifest2 != manifest:
            write(ANDROID_MANIFEST, manifest2)
            changed.append("AndroidManifest.xml")

    readme = read(README)
    readme2 = re.sub(r"当前版本：\*\*v\d+\.\d+\.\d+\*\*", f"当前版本：**v{new}**", readme)
    readme2 = re.sub(r"releases/tag/v\d+\.\d+\.\d+", f"releases/tag/v{new}", readme2)
    if readme2 != readme:
        write(README, readme2)
        changed.append("README.md")

    return changed


def changelog_has(version: str) -> bool:
    return bool(re.search(rf"^## \[{re.escape(version)}\]", read(CHANGELOG), re.MULTILINE))


def add_changelog(version: str, note: str) -> None:
    if changelog_has(version):
        raise SystemExit(f"CHANGELOG.md 已存在 {version} 条目")
    text = read(CHANGELOG)
    m = re.search(r"^## \[", text, re.MULTILINE)
    if not m:
        raise SystemExit("CHANGELOG.md 中没有版本条目锚点")
    today = dt.date.today().isoformat()
    entry = f"## [{version}] - {today}\n\n### 变更\n\n- {note.strip()}\n\n"
    text = text[: m.start()] + entry + text[m.start() :]
    write(CHANGELOG, text)


def cmd_check(_: argparse.Namespace) -> int:
    errors: list[str] = []
    version = read(VERSION_FILE).strip()
    try:
        version_tuple(version)
    except SystemExit as exc:
        errors.append(str(exc))

    def expect(label: str, actual: str) -> None:
        if actual != version:
            errors.append(f"{label}: {actual!r} != {version!r}")

    expect("package.json", json.loads(read(ROOT_PACKAGE)).get("version", ""))
    if WIN_PACKAGE.exists():
        expect("windows-src/package.json", json.loads(read(WIN_PACKAGE)).get("version", ""))
    elif not getattr(_, "quiet", False):
        print("SKIP: windows-src/package.json 不在当前环境")
    m = re.search(r'<meta name="app-version" content="([^"]+)"', read(WEB_INDEX))
    expect("web/index.html meta", m.group(1) if m else "")
    m = re.search(r'<span class="version-pill"[^>]*>v([^<]+)</span>', read(WEB_INDEX))
    expect("web/index.html 徽标", m.group(1) if m else "")
    if ANDROID_MANIFEST.exists():
        m = re.search(r'android:versionName="([^"]+)"', read(ANDROID_MANIFEST))
        expect("AndroidManifest versionName", m.group(1) if m else "")
    elif not getattr(_, "quiet", False):
        print("SKIP: AndroidManifest.xml 不在当前环境")
    m = re.search(r"当前版本：\*\*v([^*]+)\*\*", read(README))
    expect("README 当前版本", m.group(1) if m else "")

    if not changelog_has(version):
        errors.append(f"CHANGELOG.md 缺少 [{version}] 条目")
    if f"virtual-chemistry-lab-v" not in read(WEB_SW):
        errors.append("web/sw.js 缺少缓存版本")

    if errors:
        print("VERSION CHECK: FAIL")
        for err in errors:
            print(" -", err)
        return 1
    print(f"VERSION CHECK: PASS ({version})")
    return 0


def cmd_bump(args: argparse.Namespace) -> int:
    old = read(VERSION_FILE).strip()
    new = next_version(old, args.part)
    if changelog_has(new):
        raise SystemExit(f"CHANGELOG.md 已经包含 {new}，拒绝重复 bump")
    add_changelog(new, args.note)
    changed = sync_version(new, bump_android_code=True)
    print(f"BUMP: {old} -> {new}")
    print("CHANGED:", ", ".join(["CHANGELOG.md"] + changed))
    print("NEXT: 重新构建四种安装包，校验 contents，然后提交并创建 GitHub Release。")
    return 0


def file_sha256(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as fh:
        for chunk in iter(lambda: fh.read(1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()


def cmd_archive(args: argparse.Namespace) -> int:
    version = args.version or read(VERSION_FILE).strip()
    version_tuple(version)
    dest = ARCHIVE_DIR / f"v{version}"
    if dest.exists() and not args.force:
        raise SystemExit(f"归档已存在：{dest}（加 --force 覆盖）")
    if dest.exists():
        shutil.rmtree(dest)
    dest.mkdir(parents=True)

    patterns = ("*.zip", "*.apk", "*.html", "README-四种应用包.txt", "SHA256.txt", "SHA256.json")
    copied: list[Path] = []
    for pattern in patterns:
        for src in sorted(RELEASE_DIR.glob(pattern)):
            if src.is_file():
                shutil.copy2(src, dest / src.name)
                copied.append(dest / src.name)

    lines = []
    for path in sorted(copied):
        lines.append(f"{file_sha256(path)}  {path.name}")
    write(dest / "SHA256.txt", "\n".join(lines) + "\n")
    meta = {
        "version": version,
        "archived_at": dt.datetime.now().astimezone().isoformat(timespec="seconds"),
        "files": [{"name": p.name, "bytes": p.stat().st_size, "sha256": file_sha256(p)} for p in sorted(copied)],
    }
    write(dest / "archive.json", json.dumps(meta, ensure_ascii=False, indent=2) + "\n")
    print(f"ARCHIVED: {version} -> {dest} ({len(copied)} files)")
    return 0


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description="虚拟化学实验室版本与发布工具")
    sub = parser.add_subparsers(dest="command", required=True)

    p_check = sub.add_parser("check", help="检查版本号与变更日志是否一致")
    p_check.set_defaults(func=cmd_check)

    p_bump = sub.add_parser("bump", help="升版本并写入变更日志")
    p_bump.add_argument("part", choices=("patch", "minor", "major"))
    p_bump.add_argument("--note", required=True, help="本次改动的一句话说明")
    p_bump.set_defaults(func=cmd_bump)

    p_archive = sub.add_parser("archive", help="把当前 release 安装包归档到 release/archive")
    p_archive.add_argument("--version", help="归档版本；默认读取 VERSION")
    p_archive.add_argument("--force", action="store_true", help="覆盖已有归档")
    p_archive.set_defaults(func=cmd_archive)
    return parser


def main() -> int:
    args = build_parser().parse_args()
    return args.func(args)


if __name__ == "__main__":
    sys.exit(main())
