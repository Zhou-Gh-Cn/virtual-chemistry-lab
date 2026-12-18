#!/usr/bin/env python3
"""版本同步、变更日志与旧版归档。

用法：
  python tools/release.py check [--quiet]
  python tools/release.py bump patch --note "修复 ..."
  python tools/release.py archive [--version 1.0.2] [--force]
"""

from __future__ import annotations

import argparse
import datetime as dt
import hashlib
import re
import shutil
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import (  # noqa: E402
    ROOT,
    VERSION_FILE,
    get_version,
    read_json,
    read_text,
    sha256,
    version_tuple,
    write_json,
    write_text,
)

CHANGELOG = ROOT / "CHANGELOG.md"
README = ROOT / "README.md"


def web_file(name: str) -> Path:
    """本地构建在 web/，GitHub 仓库把静态站点放在根目录。"""
    web = ROOT / "web" / name
    return web if web.exists() else ROOT / name


WEB_INDEX = web_file("index.html")
WEB_SW = web_file("sw.js")
ROOT_PACKAGE = ROOT / "package.json"
ROOT_LOCK = ROOT / "package-lock.json"
WIN_DIR = ROOT / "release" / "_build" / "windows-src"
WIN_PACKAGE = WIN_DIR / "package.json"
WIN_LOCK = WIN_DIR / "package-lock.json"
ANDROID_MANIFEST = ROOT / "android" / "app" / "src" / "main" / "AndroidManifest.xml"
ANDROID_GRADLE = ROOT / "android" / "app" / "build.gradle.kts"
RELEASE_DIR = ROOT / "release"
ARCHIVE_DIR = RELEASE_DIR / "archive"
PACKAGE_README = RELEASE_DIR / "README-四种应用包.txt"


def next_version(current: str, part: str) -> str:
    major, minor, patch = version_tuple(current)
    if part == "major":
        return f"{major + 1}.0.0"
    if part == "minor":
        return f"{major}.{minor + 1}.0"
    return f"{major}.{minor}.{patch + 1}"


def set_json_version(path: Path, new: str) -> bool:
    if not path.exists():
        return False
    data = read_json(path)
    changed = False
    if data.get("version") != new:
        data["version"] = new
        changed = True
    packages = data.get("packages")
    if isinstance(packages, dict) and isinstance(packages.get(""), dict):
        if packages[""].get("version") != new:
            packages[""]["version"] = new
            changed = True
    if not changed:
        return False
    write_json(path, data)
    return True


def sync_version(new: str, bump_android_code: bool = False) -> list[str]:
    changed: list[str] = []
    if read_text(VERSION_FILE).strip() != new:
        write_text(VERSION_FILE, new)
        changed.append("VERSION")

    for path, label in (
        (ROOT_PACKAGE, "package.json"),
        (ROOT_LOCK, "package-lock.json"),
        (WIN_PACKAGE, "windows-src/package.json"),
        (WIN_LOCK, "windows-src/package-lock.json"),
    ):
        if set_json_version(path, new):
            changed.append(label)

    html = read_text(WEB_INDEX)
    html2 = re.sub(
        r'(<meta name="app-version" content=")[^"]+(")',
        rf"\g<1>{new}\g<2>",
        html,
    )
    html2 = re.sub(
        r'(<span class="version-pill"[^>]*>v)[^<]+(</span>)',
        rf"\g<1>{new}\g<2>",
        html2,
    )
    if html2 != html:
        write_text(WEB_INDEX, html2)
        changed.append("web/index.html")

    if ANDROID_MANIFEST.exists():
        manifest = read_text(ANDROID_MANIFEST)
        if "android:versionName=" in manifest:
            manifest2 = re.sub(r'android:versionName="[^"]+"', f'android:versionName="{new}"', manifest)
            if bump_android_code:
                match = re.search(r'android:versionCode="(\d+)"', manifest2)
                if not match:
                    raise SystemExit("AndroidManifest.xml 中没有找到 versionCode")
                manifest2 = manifest2.replace(
                    f'android:versionCode="{match.group(1)}"',
                    f'android:versionCode="{int(match.group(1)) + 1}"',
                )
            if manifest2 != manifest:
                write_text(ANDROID_MANIFEST, manifest2)
                changed.append("AndroidManifest.xml")

    readme = read_text(README)
    readme2 = re.sub(r"当前版本：\*\*v\d+\.\d+\.\d+\*\*", f"当前版本：**v{new}**", readme)
    readme2 = re.sub(r"releases/tag/v\d+\.\d+\.\d+", f"releases/tag/v{new}", readme2)
    if readme2 != readme:
        write_text(README, readme2)
        changed.append("README.md")

    if PACKAGE_README.exists():
        package_readme = read_text(PACKAGE_README)
        package_readme2 = re.sub(
            r"(发布包说明（v)\d+\.\d+\.\d+(）)",
            rf"\g<1>{new}\g<2>",
            package_readme,
        )
        package_readme2 = re.sub(
            r"(四端安装包（均为 v)\d+\.\d+\.\d+(）)",
            rf"\g<1>{new}\g<2>",
            package_readme2,
        )
        package_readme2 = re.sub(
            r"(VirtualChemistryLab-(?:Windows|Android|PWA|Offline)-v)\d+\.\d+\.\d+",
            rf"\g<1>{new}",
            package_readme2,
        )
        package_readme2 = re.sub(
            r"(releases/tag/v)\d+\.\d+\.\d+",
            rf"\g<1>{new}",
            package_readme2,
        )
        if package_readme2 != package_readme:
            write_text(PACKAGE_README, package_readme2)
            changed.append("release/README-四种应用包.txt")
    return changed


def changelog_has(version: str) -> bool:
    return bool(re.search(rf"^## \[{re.escape(version)}\]", read_text(CHANGELOG), re.MULTILINE))


def add_changelog(version: str, note: str) -> None:
    if changelog_has(version):
        raise SystemExit(f"CHANGELOG.md 已存在 {version} 条目")
    text = read_text(CHANGELOG)
    anchor = re.search(r"^## \[", text, re.MULTILINE)
    if not anchor:
        raise SystemExit("CHANGELOG.md 中没有版本条目锚点")
    today = dt.date.today().isoformat()
    entry = f"## [{version}] - {today}\n\n### 变更\n\n- {note.strip()}\n\n"
    write_text(CHANGELOG, text[: anchor.start()] + entry + text[anchor.start() :])


def asset_refs(html: str) -> list[tuple[str, str | None]]:
    return re.findall(r'(?:href|src)="(\./(?:css|js)/[^"?]+)(?:\?v=([^"]+))?"', html)


def cmd_check(args: argparse.Namespace) -> int:
    errors: list[str] = []
    try:
        version = get_version()
    except SystemExit as exc:
        errors.append(str(exc))
        version = ""

    def expect(label: str, actual: str) -> None:
        if actual != version:
            errors.append(f"{label}: {actual!r} != {version!r}")

    if version:
        expect("package.json", str(read_json(ROOT_PACKAGE).get("version", "")))
        if ROOT_LOCK.exists():
            expect("package-lock.json", str(read_json(ROOT_LOCK).get("version", "")))

        if WIN_PACKAGE.exists():
            expect("windows-src/package.json", str(read_json(WIN_PACKAGE).get("version", "")))
        elif not args.quiet:
            print("SKIP: windows-src/package.json 不在当前环境")

        html = read_text(WEB_INDEX)
        match = re.search(r'<meta name="app-version" content="([^"]+)"', html)
        expect("web/index.html meta", match.group(1) if match else "")
        match = re.search(r'<span class="version-pill"[^>]*>v([^<]+)</span>', html)
        expect("web/index.html 徽标", match.group(1) if match else "")

        if ANDROID_MANIFEST.exists():
            manifest = read_text(ANDROID_MANIFEST)
            match = re.search(r'android:versionName="([^"]+)"', manifest)
            if match:
                expect("AndroidManifest versionName", match.group(1))
            elif ANDROID_GRADLE.exists() and 'rootProject.file("../VERSION")' in read_text(ANDROID_GRADLE):
                if not args.quiet:
                    print("OK: Android 版本由 ../VERSION 注入")
            else:
                expect("AndroidManifest versionName", "")
        elif not args.quiet:
            print("SKIP: AndroidManifest.xml 不在当前环境")

        match = re.search(r"当前版本：\*\*v([^*]+)\*\*", read_text(README))
        expect("README 当前版本", match.group(1) if match else "")

        if PACKAGE_README.exists():
            package_readme = read_text(PACKAGE_README)
            match = re.search(r"发布包说明（v([^）]+)）", package_readme)
            expect("发布包说明标题", match.group(1) if match else "")
            for asset_version in re.findall(
                r"VirtualChemistryLab-(?:Windows|Android|PWA|Offline)-v(\d+\.\d+\.\d+)",
                package_readme,
            ):
                expect("发布包说明资产", asset_version)
            for link_version in re.findall(r"releases/tag/v(\d+\.\d+\.\d+)", package_readme):
                expect("发布包说明 Release 链接", link_version)

        if not changelog_has(version):
            errors.append(f"CHANGELOG.md 缺少 [{version}] 条目")

        sw = read_text(WEB_SW)
        if not re.search(r"virtual-chemistry-lab-v[0-9A-Za-z_.-]+", sw):
            errors.append("web/sw.js 缺少缓存版本")

        for ref, digest in asset_refs(html):
            path = WEB_INDEX.parent / ref
            if not path.is_file():
                errors.append(f"资源不存在: {ref}")
            if not digest:
                errors.append(f"资源缺少指纹: {ref}")
            elif path.is_file():
                actual = hashlib.sha1(path.read_bytes()).hexdigest()[:8]
                if digest != actual:
                    errors.append(f"资源指纹不匹配: {ref} ({digest} != {actual})")

    if errors:
        print("VERSION CHECK: FAIL")
        for error in errors:
            print(" -", error)
        return 1
    print(f"VERSION CHECK: PASS ({version})")
    return 0


def cmd_bump(args: argparse.Namespace) -> int:
    old = get_version()
    new = next_version(old, args.part)
    if changelog_has(new):
        raise SystemExit(f"CHANGELOG.md 已经包含 {new}，拒绝重复 bump")
    add_changelog(new, args.note)
    changed = sync_version(new, bump_android_code=True)
    print(f"BUMP: {old} -> {new}")
    print("CHANGED:", ", ".join(["CHANGELOG.md"] + changed))
    print("NEXT: npm run build && python tools/build-offline.py，再重建四端安装包。")
    return 0


def cmd_archive(args: argparse.Namespace) -> int:
    version = args.version or get_version()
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

    lines = [f"{sha256(path)}  {path.name}" for path in sorted(copied)]
    write_text(dest / "SHA256.txt", "\n".join(lines) + "\n")
    meta = {
        "version": version,
        "archived_at": dt.datetime.now().astimezone().isoformat(timespec="seconds"),
        "files": [
            {"name": path.name, "bytes": path.stat().st_size, "sha256": sha256(path)}
            for path in sorted(copied)
        ],
    }
    write_json(dest / "archive.json", meta)
    print(f"ARCHIVED: {version} -> {dest} ({len(copied)} files)")
    return 0


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description="虚拟化学实验室版本与发布工具")
    sub = parser.add_subparsers(dest="command", required=True)

    p_check = sub.add_parser("check", help="检查版本号、资源指纹与变更日志是否一致")
    p_check.add_argument("--quiet", action="store_true", help="跳过可选文件的提示")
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
