#!/usr/bin/env python3
"""Downloads the public bang list again and writes all-bangs.js. The extension itself never downloads it."""
import json
import re
import urllib.request
from pathlib import Path

SOURCE = "https://raw.githubusercontent.com/kagisearch/bangs/main/data/bangs.json"
HEADER = """\
// The public bang list from https://github.com/kagisearch/bangs (MIT License, Copyright (c) 2024 Kagi Search).
// Written by update-bangs.py. Change bangs on the extension's page (!bangs in the address bar), not here.
const ALL_BANGS = """

with urllib.request.urlopen(SOURCE, timeout=30) as response:
    source = json.load(response)

names, aliases = {}, {}
for bang in source:
    address = bang["u"]
    # Bangs with "x" need a regular expression. Addresses without a host are searches on Kagi.
    if bang.get("x") or "{{{s}}}" not in address or not re.match(r"https://[^/@\s]+/", address):
        continue
    address = address.replace("{{{s}}}", "%s")
    names.setdefault(bang["t"].lower(), address)
    for alias in bang.get("ts", []):
        aliases.setdefault(alias.lower(), address)

bangs = dict(sorted({**aliases, **names}.items()))
text = json.dumps(bangs, ensure_ascii=False, separators=(",", ":"), indent=0)
Path(__file__).with_name("all-bangs.js").write_text(f"{HEADER}{text};\n", encoding="utf-8")
print(f"{len(bangs)} bangs")
