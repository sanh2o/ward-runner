#!/usr/bin/env python3
"""Build Ward Runner.

Creates two files from source/:
  ../site/index.html  - single self-contained file (double-click to play)
  dev_index.html                      - loads css/ and js/ separately (handy while editing)

Usage:  python3 build_single_html.py
"""
from pathlib import Path

HERE = Path(__file__).resolve().parent
OUT = HERE.parent / "site" / "index.html"
DEV = HERE / "dev_index.html"

template = (HERE / "index_template.html").read_text(encoding="utf-8")
css_files = sorted((HERE / "css").glob("*.css"))
js_files = sorted((HERE / "js").glob("*.js"))

css_inline = "\n".join(f"<style>\n/* {p.name} */\n{p.read_text(encoding='utf-8')}\n</style>" for p in css_files)
js_inline = "\n".join(f"<script>\n/* {p.name} */\n{p.read_text(encoding='utf-8')}\n</script>" for p in js_files)
OUT.write_text(template.replace("<!-- @CSS -->", css_inline).replace("<!-- @JS -->", js_inline), encoding="utf-8")

css_links = "\n".join(f'<link rel="stylesheet" href="css/{p.name}">' for p in css_files)
js_links = "\n".join(f'<script src="js/{p.name}"></script>' for p in js_files)
DEV.write_text(template.replace("<!-- @CSS -->", css_links).replace("<!-- @JS -->", js_links), encoding="utf-8")

print(f"Built {OUT.name} ({OUT.stat().st_size / 1024:.1f} KB) from {len(js_files)} JS + {len(css_files)} CSS files")
print(f"Built {DEV.relative_to(HERE.parent)}")
