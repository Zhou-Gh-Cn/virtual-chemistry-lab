from pathlib import Path
import re

root = Path(__file__).resolve().parents[1]
web = root / "web"
html = (web / "index.html").read_text(encoding="utf-8")

# PWA-only references are removed from the standalone file.
html = re.sub(r"\s*<!-- PWA -->.*?<!-- /PWA -->", "", html, flags=re.S)
html = re.sub(r"\s*<!-- PWA-SW -->.*?<!-- /PWA-SW -->", "", html, flags=re.S)

# Collect stylesheets in their original order and inline them.
css_paths = []
def take_css(match):
    href = match.group(1).split("?")[0]
    css_paths.append(href)
    return ""
html = re.sub(r'<link[^>]+rel="stylesheet"[^>]+href="([^"]+)"[^>]*>', take_css, html)

# Collect scripts in their original order and inline them.
js_paths = []
def take_js(match):
    src = match.group(1).split("?")[0]
    js_paths.append(src)
    return ""
html = re.sub(r'<script[^>]+src="([^"]+)"[^>]*>\s*</script>', take_js, html)

style_text = []
for href in css_paths:
    p = (web / href).resolve()
    if not p.exists():
        raise SystemExit(f"missing CSS: {p}")
    text = p.read_text(encoding="utf-8").replace("</style", "<\\/style")
    style_text.append(f"/* {href} */\n{text}")
html = html.replace("</head>", "<style>\n" + "\n\n".join(style_text) + "\n</style>\n</head>", 1)

script_text = []
for src in js_paths:
    p = (web / src).resolve()
    if not p.exists():
        raise SystemExit(f"missing JS: {p}")
    text = p.read_text(encoding="utf-8").replace("</script", "<\\/script")
    script_text.append(f"/* {src} */\n{text}")
html = html.replace("</body>", "\n".join(f"<script>\n{t}\n</script>" for t in script_text) + "\n</body>", 1)

out = root / "release" / "虚拟化学实验室-离线版.html"
out.parent.mkdir(parents=True, exist_ok=True)
out.write_text(html, encoding="utf-8")
print(f"wrote {out} ({out.stat().st_size:,} bytes)")
print(f"css: {css_paths}")
print(f"js: {js_paths}")
print("external http refs:", len(re.findall(r"https?://", html)))
