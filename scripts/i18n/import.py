"""번역 결과(out/{lang}/{id}.json)를 사이트 번역 파일(content/i18n/{lang}/{id}.json)로 옮기고 index.json을 갱신한다.

usage: python3 scripts/i18n/import.py   (work/out/{lang}/{id}.json → content/i18n, 기존 번역에 합침)
"""
import glob
import json
import os
import re
import sys

S, R = sys.argv[1] if len(sys.argv) > 1 else "scripts/i18n/work", sys.argv[2] if len(sys.argv) > 2 else "."
HANGUL = re.compile(r"[가-힣]")
index = json.load(open(f"{R}/content/i18n/index.json")) if os.path.exists(f"{R}/content/i18n/index.json") else {"en": [], "ja": [], "zh": []}
problems = []

for lang in index:
    os.makedirs(f"{R}/content/i18n/{lang}", exist_ok=True)
    for f in sorted(glob.glob(f"{S}/out/{lang}/*.json")):
        pid = os.path.basename(f)[:-5]
        try:
            tr = json.load(open(f))["tr"]
        except Exception as e:  # 쓰다 만 파일
            problems.append(f"{lang}/{pid}: unreadable ({e})")
            continue
        src = json.load(open(f"{S}/src/{pid}.json"))
        segs = src["segments"]
        if len(tr) != len(segs):
            problems.append(f"{lang}/{pid}: length {len(tr)} != {len(segs)}")
            continue
        t = {}
        left = 0
        for a, b in zip(segs, tr):
            if not isinstance(b, str) or not b.strip():
                left += 1
                continue
            # 굵은 표시가 짝이 안 맞으면 굵기를 버린다
            if b.count("**") % 2:
                b = b.replace("**", "")
            if HANGUL.search(b):
                left += 1
            t[a] = b
        if left > 3:
            problems.append(f"{lang}/{pid}: {left} segments still Korean/empty")
        dest = f"{R}/content/i18n/{lang}/{pid}.json"
        old = json.load(open(dest))["t"] if os.path.exists(dest) else {}
        t = {**old, **t}
        out = {"id": pid, "title": t.get(src["title"], src["title"]), "t": t}
        json.dump(out, open(dest, "w"), ensure_ascii=False, indent=1)
        if pid not in index[lang]:
            index[lang].append(pid)

json.dump(index, open(f"{R}/content/i18n/index.json", "w"), indent=1)
print({k: len(v) for k, v in index.items()})
print("\n".join(problems) or "no problems")
