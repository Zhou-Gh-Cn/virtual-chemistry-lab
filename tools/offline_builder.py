"""把 web/ 目录打包成单文件离线 HTML。

build-offline.py 与 build_single.py 共用这一份实现，避免两套正则最终生成
不同内容。输出文件名始终来自 VERSION，不再手写版本号。
"""
from __future__ import annotations

import argparse
import html as html_lib
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import ROOT, get_version, read_text, write_text  # noqa: E402

WEB = ROOT / "web"
LICENSE_FILES = ("LICENSE", "NOTICE", "THIRD_PARTY_NOTICES.md", "COPYRIGHT_AUDIT.md", "DISCLAIMER.md")


def _read_asset(web: Path, relative: str) -> str:
    path = (web / relative).resolve()
    try:
        path.relative_to(web.resolve())
    except ValueError as exc:
        raise SystemExit(f"资源路径越界: {relative}") from exc
    if not path.is_file():
        raise SystemExit(f"缺少资源: {path}")
    return read_text(path)


def _strip_pwa(html: str) -> str:
    html = re.sub(r"\s*<!-- PWA -->.*?<!-- /PWA -->", "", html, flags=re.S)
    html = re.sub(r"\s*<!-- PWA-SW -->.*?<!-- /PWA-SW -->", "", html, flags=re.S)
    html = re.sub(r'\s*<link\s+rel="(?:prefetch|preload)"[^>]*>\s*', "\n", html)
    html = re.sub(r'\s*<link\s+rel="manifest"[^>]*>\s*', "\n", html)
    # 单文件离线包不携带 icons/ 目录，移除会指向缺失文件的图标引用。
    html = re.sub(r'\s*<link\s+rel="(?:icon|apple-touch-icon|mask-icon)"[^>]*>\s*', "\n", html)
    # 单文件里没有 models/ 目录；关闭 GLB 加载，让运行时直接用源码模型。
    html = re.sub(
        r'<meta\s+name="vcl-glb-assets"[^>]*>',
        '<meta name="vcl-glb-assets" content="0">',
        html,
    )
    return html


def inline_index(web: Path = WEB, *, strip_pwa: bool = True) -> str:
    html = read_text(web / "index.html")
    if strip_pwa:
        html = _strip_pwa(html)

    def css_repl(match: re.Match[str]) -> str:
        href = match.group(1).split("?")[0]
        css = _read_asset(web, href).replace("</style", r"<\/style")
        return f"<style>\n/* {href} */\n{css}\n</style>"

    html = re.sub(
        r'<link[^>]+rel="stylesheet"[^>]+href="(\./[^"]+)"[^>]*>',
        css_repl,
        html,
    )

    def js_repl(match: re.Match[str]) -> str:
        src = match.group(1).split("?")[0]
        js = _read_asset(web, src).replace("</script", r"<\/script")
        return f"<script>\n/* {src} */\n{js}\n</script>"

    html = re.sub(
        r'<script[^>]+src="(\./[^"]+)"[^>]*>\s*</script>',
        js_repl,
        html,
    )

    remaining = re.findall(r'(?:src|href)="(\./(?:css|js)/[^"]+)"', html)
    if remaining:
        raise SystemExit(f"仍有未内联的本地资源: {remaining}")
    return html


def _license_block() -> str:
    """单文件离线版无法携带 licenses/ 目录，把声明直接嵌进 HTML。"""
    parts = [
        '<details id="offline-licenses" class="offline-licenses" style="margin:24px auto;max-width:920px;padding:12px 16px;'
        'border:1px solid #d9dee6;border-radius:12px;background:#f7f9fc;color:#333;'
        'font:13px/1.7 -apple-system,BlinkMacSystemFont,\'Segoe UI\',sans-serif">',
        "<summary style=\"cursor:pointer;font-weight:600\">开源许可与免责声明</summary>",
        '<p style="margin:10px 0;color:#555">本文件包含项目 MIT 许可证、第三方组件声明、'
        '版权审计与完整免责声明。虚拟实验不能替代真实实验安全培训。</p>',
    ]
    for name in LICENSE_FILES:
        path = ROOT / "licenses" / name
        if not path.is_file():
            continue
        text = path.read_text(encoding="utf-8", errors="replace")
        parts.append(f'<h3 style="margin:18px 0 6px;font-size:14px">{html_lib.escape(name)}</h3>')
        parts.append(f'<pre style="white-space:pre-wrap;word-break:break-word;max-height:360px;'
                     f'overflow:auto;background:#fff;border:1px solid #e5e9f0;border-radius:8px;'
                     f'padding:12px;font:12px/1.65 ui-monospace,SFMono-Regular,Consolas,monospace">'
                     f'{html_lib.escape(text)}</pre>')
    parts.append("</details>")
    return "\n".join(parts)


def build(
    *,
    web: Path = WEB,
    version: str | None = None,
    out: Path | None = None,
    alias: Path | None = None,
    make_alias: bool = True,
    strip_pwa: bool = True,
) -> list[Path]:
    version = version or get_version()
    html = inline_index(web, strip_pwa=strip_pwa)
    block = _license_block()
    if block:
        for name in LICENSE_FILES:
            html = html.replace(f'href="./licenses/{name}"', 'href="#offline-licenses"')
        idx = html.lower().rfind("</body>")
        if idx >= 0:
            html = html[:idx] + block + "\n" + html[idx:]
        else:
            html += "\n" + block
    release = ROOT / "release"
    out = out or release / f"VirtualChemistryLab-Offline-v{version}.html"
    alias = (alias or release / "虚拟化学实验室-离线版.html") if make_alias else None
    out.parent.mkdir(parents=True, exist_ok=True)
    write_text(out, html)
    if alias:
        write_text(alias, html)
    return [path for path in (out, alias) if path]


def main() -> int:
    parser = argparse.ArgumentParser(description="生成单文件离线版虚拟化学实验室")
    parser.add_argument("--web", type=Path, default=WEB, help="web 目录")
    parser.add_argument("--version", help="输出文件名版本；默认读取 VERSION")
    parser.add_argument("--out", type=Path, help="输出文件")
    parser.add_argument("--no-alias", action="store_true", help="不生成中文别名文件")
    args = parser.parse_args()

    version = args.version or get_version()
    paths = build(
        web=args.web,
        version=version,
        out=args.out,
        make_alias=not args.no_alias,
    )
    for path in paths:
        print(f"OFFLINE HTML: {path} ({path.stat().st_size / 1024:.1f} KB)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
