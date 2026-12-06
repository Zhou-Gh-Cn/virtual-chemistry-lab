from pathlib import Path
import re

root = Path(__file__).resolve().parent.parent
html_path = root / "虚拟化学实验室.html"
web = root / "web"
out_css = web / "css"
out_js = web / "js"
out_css.mkdir(parents=True, exist_ok=True)
out_js.mkdir(parents=True, exist_ok=True)

html = html_path.read_text(encoding="utf-8")
styles = list(re.finditer(r"<style([^>]*)>(.*?)</style>", html, re.S))
scripts = list(re.finditer(r"<script([^>]*)>(.*?)</script>", html, re.S))
if len(styles) != 2 or len(scripts) != 2:
    raise SystemExit(f"expected 2 style and 2 script blocks, got {len(styles)} / {len(scripts)}")

css_main = styles[0].group(2)
css_theme = styles[1].group(2)
app_js = scripts[0].group(2)
scene_js = scripts[1].group(2)

# Split the original stylesheet at its top-level section comments. This keeps
# the cascade order and makes each visual layer independently editable.
markers = ["顶栏", "主区", "试剂架", "实验台", "实验桌面", "右侧", "提示 & 说明", "响应式"]
positions = []
for name in markers:
    m = re.search(r"/\* -{6,} " + re.escape(name) + r" -{6,} \*/", css_main)
    if not m:
        raise SystemExit(f"CSS marker not found: {name}")
    positions.append((name, m.start()))
pos = dict(positions)
def span(a, b=None):
    start = pos[a]
    end = pos[b] if b else len(css_main)
    return css_main[start:end].strip() + "\n"

files = {
    "base.css": css_main[:pos["顶栏"]].strip() + "\n",
    "layout.css": span("顶栏", "试剂架"),
    "shelf.css": span("试剂架", "实验台"),
    "bench.css": span("实验台", "右侧"),
    "panels.css": span("右侧", "响应式"),
    "responsive.css": span("响应式"),
}
for name, content in files.items():
    (out_css / name).write_text(content, encoding="utf-8")
(out_css / "theme.css").write_text(css_theme.strip() + "\n", encoding="utf-8")

(out_js / "app.js").write_text(app_js.strip() + "\n", encoding="utf-8")
(out_js / "stage3d.bundle.js").write_text(scene_js.strip() + "\n", encoding="utf-8")

links = "\n".join(
    f'<link rel="stylesheet" href="./css/{name}">' for name in
    ["base.css", "layout.css", "shelf.css", "bench.css", "panels.css", "responsive.css", "theme.css"]
)
html = html[:styles[0].start()] + links + html[styles[0].end():]
# Remove the theme block after the first replacement shifted indices: replace exact text.
html = html.replace(styles[1].group(0), "", 1)
html = html.replace(scripts[0].group(0), '<script src="./js/app.js"></script>', 1)
html = html.replace(scripts[1].group(0), '<script src="./js/stage3d.bundle.js"></script>', 1)
(web / "index.html").write_text(html, encoding="utf-8")

print("web/index.html", len(html.encode("utf-8")))
for name in sorted(files) + ["theme.css"]:
    print("css/" + name, len((out_css / name).read_bytes()))
print("js/app.js", len((out_js / "app.js").read_bytes()))
print("js/stage3d.bundle.js", len((out_js / "stage3d.bundle.js").read_bytes()))
