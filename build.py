#!/usr/bin/env python3
"""Build index.html and sw.js.

index.src.html is the source of truth. Icons in icons/*.svg are inlined with the
{{icon:name}} placeholder, and {{mark}} receives the product mark. sw.js is generated
from sw.template.js with the list of files to precache and a cache name derived from
their content, so every change ships as a new cache version.
"""
import hashlib
import json
import os
import re

R = os.path.dirname(os.path.abspath(__file__))


def read(path):
    with open(os.path.join(R, path), encoding="utf-8") as f:
        return f.read()


def read_bytes(path):
    with open(os.path.join(R, path), "rb") as f:
        return f.read()


def write(path, text):
    with open(os.path.join(R, path), "w", encoding="utf-8") as f:
        f.write(text)


def icon(name):
    try:
        svg = read(f"icons/{name}.svg").strip()
    except FileNotFoundError:
        raise SystemExit(f"Missing icon: icons/{name}.svg")
    svg = re.sub(r'\s(?:class|width|height)="[^"]*"', "", svg, count=3)
    return svg.replace(
        "<svg ",
        '<svg class="ic" aria-hidden="true" focusable="false" ',
        1,
    )


def build_index():
    src = read("index.src.html")
    src = src.replace("{{mark}}", read("icons/geekcanvas-icon.svg").strip())
    src = re.sub(r"\{\{icon:([\w-]+)\}\}", lambda m: icon(m.group(1)), src)
    if "{{" in src:
        raise SystemExit("Unresolved placeholder left in index.src.html")
    write("index.html", src)


def precache_files():
    out = ["./", "index.html", "manifest.webmanifest"]
    for folder, exts in (("css", (".css",)), ("js", (".js",)), ("assets", (".svg", ".png", ".jpg", ".webp")),
                         ("icons", (".svg", ".png")), ("fonts", (".woff2",))):
        for dp, _, names in os.walk(os.path.join(R, folder)):
            for n in sorted(names):
                if n.endswith(exts):
                    out.append(os.path.relpath(os.path.join(dp, n), R).replace(os.sep, "/"))
    return out


def build_sw():
    files = precache_files()
    h = hashlib.sha1()
    for f in files:
        if f != "./":
            h.update(f.encode())
            h.update(read_bytes(f))
    sw = read("sw.template.js").replace("__CACHE__", "geekcanvas-" + h.hexdigest()[:10])
    write("sw.js", sw.replace("__FILES__", json.dumps(files, indent=2)))
    return len(files)


if __name__ == "__main__":
    build_index()
    print(f"index.html written \u00b7 sw.js written ({build_sw()} files)")
