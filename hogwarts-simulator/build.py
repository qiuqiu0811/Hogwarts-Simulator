#!/usr/bin/env python3
"""把 index.html + css + js 打包为单个自包含 HTML（离线可用，双击即玩）"""
import re, pathlib

ROOT = pathlib.Path(__file__).parent
html = (ROOT / "index.html").read_text(encoding="utf-8")
css = (ROOT / "css" / "style.css").read_text(encoding="utf-8")
js_parts = []
for name in ["data.js", "engine.js", "phone.js", "app.js"]:
    js_parts.append(f"/* ═══ {name} ═══ */\n" + (ROOT / "js" / name).read_text(encoding="utf-8"))
js = "\n\n".join(js_parts)

# 内联 CSS
html = html.replace(
    '<link rel="stylesheet" href="css/style.css">',
    "<style>\n" + css + "\n</style>",
)
# 内联 JS
html = html.replace(
    '<script src="js/data.js"></script>\n<script src="js/engine.js"></script>\n<script src="js/phone.js"></script>\n<script src="js/app.js"></script>',
    "<script>\n" + js.replace("</script>", "<\\/script>") + "\n</script>",
)

out = ROOT / "霍格沃茨模拟器-单文件版.html"
out.write_text(html, encoding="utf-8")
print(f"✅ 已生成: {out}  ({out.stat().st_size/1024:.0f} KB)")
