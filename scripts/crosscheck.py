#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Node 엔진과 Python 독립 계산을 맞대는 교차검증.

같은 대장 CSV를 두 번 읽는다 — 한 번은 assets/breachline.js(브라우저가 쓰는 엔진),
한 번은 이 파일 안의 단순 계산(정규식·집합만). 수치가 하나라도 다르면 종료코드 1.

사용법: python3 scripts/crosscheck.py
"""
from __future__ import annotations

import csv
import datetime
import re
import io
import json
import pathlib
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parents[1]
NODE = pathlib.Path("/workspace/.node/node-v22.23.5-linux-x64/bin/node")
if not NODE.exists():
    NODE = pathlib.Path("node")

ITEMS = ["통지항목", "통지규모", "통지경위", "통지대책", "통지구제", "통지연락처"]


def when(s: str):
    s = (s or "").strip()
    if not s:
        return None
    m = re.search(r"(\d{4})\s*[.\-/년]\s*(\d{1,2})\s*[.\-/월]\s*(\d{1,2})", s)
    if m:
        y, mo, d = int(m.group(1)), int(m.group(2)), int(m.group(3))
    else:
        m = re.search(r"(\d{1,2})\s*[.\-/]\s*(\d{1,2})", s)
        if not m:
            return None
        y, mo, d = 2026, int(m.group(1)), int(m.group(2))
    try:
        dt = datetime.datetime(y, mo, d)
    except ValueError:
        return None
    t = re.search(r"(\d{1,2}):(\d{2})", s)
    if t:
        dt = dt.replace(hour=min(23, int(t.group(1))), minute=min(59, int(t.group(2))))
    return dt


def yes(s: str) -> bool:
    return (s or "").strip().lower() in {"y", "yes", "예", "○", "o", "true", "1", "있음", "해당"}


def python_side(path: pathlib.Path) -> dict:
    rows = list(csv.DictReader(io.StringIO(path.read_text(encoding="utf-8"))))
    def people(r):
        v = "".join(ch for ch in r["대상인원"] if ch.isdigit())
        return int(v) if v else None
    def hours(r):
        a, n = when(r["인지일시"]), when(r["통지일시"])
        if not a or not n:
            return None
        return (n - a).total_seconds() / 3600
    def required(r):
        p = people(r)
        return bool((p is not None and p >= 1000) or yes(r["고유식별"]) or yes(r["민감정보"]) or yes(r["불법접근"]))
    late = 0
    no_notice = 0
    items_short = 0
    report_missing = 0
    seen = set()
    dup = 0
    for r in rows:
        h = hours(r)
        if r["인지일시"] and not r["통지일시"]:
            no_notice += 1
        if h is not None and h > 72:
            late += 1
        if r["통지일시"] and sum(1 for k in ITEMS if yes(r[k])) < 6:
            items_short += 1
        if required(r) and not r["신고일시"]:
            report_missing += 1
        if r["사고번호"]:
            if r["사고번호"] in seen:
                dup += 1
            seen.add(r["사고번호"])
    return {
        "rows": len(rows),
        "people": sum(people(r) or 0 for r in rows),
        "required": sum(1 for r in rows if required(r)),
        "late_notice": late,
        "no_notice": no_notice,
        "items_short": items_short,
        "report_missing": report_missing,
        "id_dup": dup,
        "onTime": sum(1 for r in rows if hours(r) is not None and 0 <= hours(r) <= 72),
    }


def node_side(path: pathlib.Path) -> dict:
    script = ROOT / "_crosscheck.mjs"
    script.write_text(
        "import { readFileSync } from 'fs';\n"
        "import { analyze } from './assets/breachline.js';\n"
        f"const r = analyze(readFileSync({json.dumps(str(path))}, 'utf8'));\n"
        "const by = Object.fromEntries(r.findings.map(f => [f.code, f.rows.length]));\n"
        "console.log(JSON.stringify({rows:r.stats.rows, people:r.stats.people, required:r.stats.required, onTime:r.stats.onTime, ...by, score:r.score, grade:r.grade}));\n",
        encoding="utf-8",
    )
    try:
        out = subprocess.run([str(NODE), str(script)], cwd=ROOT, capture_output=True, text=True, timeout=120)
        return json.loads(out.stdout.strip().splitlines()[-1])
    finally:
        script.unlink(missing_ok=True)


def main() -> int:
    failures = []
    keys = ["rows", "people", "required", "onTime", "late_notice", "no_notice",
            "items_short", "report_missing", "id_dup"]
    for name in ("sample-busy-ko.csv", "sample-clean-ko.csv"):
        path = ROOT / "data" / name
        py = python_side(path)
        js = node_side(path)
        for k in keys:
            a = py[k]
            b = js.get(k, 0)
            ok = a == b
            print(f"  {'✓' if ok else '✗'} {name:22s} {k:16s} py={a} js={b}")
            if not ok:
                failures.append(f"{name}:{k}")
        print(f"    {name} → {js['score']} {js['grade']}")
    print(f"\n{len(failures)} mismatches")
    return 0 if not failures else 1


if __name__ == "__main__":
    sys.exit(main())
