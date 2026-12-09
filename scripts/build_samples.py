#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Breachline 표본 두 벌 — 손볼 곳이 많은 달 / 잘 관리된 달.

같은 사고를 한국어·영어 머리글과 값으로 두 번 쓴다(판정은 언어와 무관하게 같다).
기관·담당자·사고번호는 모두 가상(한빛기록원)이며 실제 개인정보는 넣지 않는다.

실행: python3 scripts/build_samples.py
"""
from __future__ import annotations

import csv
import io
import json
import pathlib

ROOT = pathlib.Path(__file__).resolve().parents[1]
DATA = ROOT / "data"

HEAD_KO = ("사고번호,인지일시,유출시점,유출항목,고유식별,민감정보,불법접근,대상인원,통지일시,통지방법,"
           "통지항목,통지규모,통지경위,통지대책,통지구제,통지연락처,게시일수,신고일시,신고기관,담당부서,담당자,조치")
HEAD_EN = ("Case,Aware,Leak,Data,Unique ID,Sensitive,Intrusion,People,Notified,Method,"
           "N item,N scale,N cause,N action,N remedy,N contact,Post days,Reported,Agency,Department,Owner,Action")

ITEMS = {
    "성명·연락처": "name and phone",
    "연락처·이메일": "phone and email",
    "주민등록번호·계좌번호": "resident number and account",
    "주민등록번호": "resident number",
    "계좌번호": "account number",
    "연락처": "phone number",
    "성명": "name",
}
METHOD = {"전자": "Electronic", "서면": "Letter", "전화": "Phone", "공고": "Public notice", "개인정보 보호 홈페이지": "Privacy page"}
AGENCY = {"한국인터넷진흥원": "KISA", "개인정보보호위원회": "PIPC"}
DEPT = {"개인정보보호팀": "Privacy office", "정보보안팀": "Security team", "": ""}
OWNER = {"보호팀 담당": "Privacy officer", "보안팀 담당": "Security officer", "": ""}
ACTION = {
    "수신자 회수·삭제 요청": "Recalled and deleted at the recipient",
    "비밀번호 변경·접속 차단": "Password reset and access blocked",
    "유출 계정 차단·삭제 요청": "Account blocked and deletion requested",
    "게시 공고·피해 상담 안내": "Public notice and helpline",
    "발송 취소·회수 확인": "Dispatch cancelled and recalled",
    "접근 권한 회수": "Access rights revoked",
    "": "",
}
Y, N = "예", "아니오"

# (id, aware, leak, data, uid, sensitive, intrusion, people, notice, method,
#  n1..n6, post, report, agency, dept, owner, action)
BUSY = [
    ("B-2026-110", "2026-11-03 09:10", "2026-11-02 23:40", "성명·연락처", N, N, N, "320", "2026-11-04 15:00", "전자",
     Y, Y, Y, Y, Y, Y, "0", "", "", "개인정보보호팀", "보호팀 담당", "수신자 회수·삭제 요청"),
    ("B-2026-111", "2026-11-06 08:00", "2026-11-05 17:20", "연락처·이메일", N, N, Y, "1,240", "2026-11-10 10:00", "전자",
     Y, Y, Y, Y, Y, N, "0", "2026-11-11 09:00", "한국인터넷진흥원", "정보보안팀", "보안팀 담당", "비밀번호 변경·접속 차단"),
    ("B-2026-112", "2026-11-12 14:30", "2026-11-11", "주민등록번호·계좌번호", Y, N, N, "88", "", "전자",
     Y, Y, Y, Y, Y, Y, "0", "", "", "개인정보보호팀", "보호팀 담당", "유출 계정 차단·삭제 요청"),
    ("B-2026-113", "2026-11-18 10:00", "2026-11-17", "성명", N, N, N, "45", "2026-11-18 09:00", "전자",
     Y, Y, Y, Y, Y, Y, "0", "", "", "개인정보보호팀", "보호팀 담당", "발송 취소·회수 확인"),
    ("B-2026-114", "2026-11-22 16:00", "2026-11-21", "연락처", N, N, N, "3,600", "2026-11-23 09:00", "공고",
     Y, Y, Y, Y, Y, Y, "45", "2026-11-24 10:00", "한국인터넷진흥원", "정보보안팀", "보안팀 담당", "게시 공고·피해 상담 안내"),
    ("B-2026-111", "2026-11-25 09:00", "2026-11-24", "성명", N, N, N, "7", "2026-11-26 10:00", "서면",
     Y, Y, Y, Y, Y, Y, "0", "", "", "개인정보보호팀", "보호팀 담당", "접근 권한 회수"),
    ("B-2026-115", "2026-11-27 11:00", "2026-11-28 09:00", "성명", N, N, N, "12", "2026-11-27 17:00", "전자",
     Y, Y, Y, Y, Y, Y, "0", "", "", "개인정보보호팀", "보호팀 담당", "접근 권한 회수"),
]

CLEAN = [
    ("B-2026-101", "2026-10-05 09:00", "2026-10-04 18:00", "성명·연락처", N, N, N, "320", "2026-10-06 11:00", "전자",
     Y, Y, Y, Y, Y, Y, "0", "", "", "개인정보보호팀", "보호팀 담당", "수신자 회수·삭제 요청"),
    ("B-2026-102", "2026-10-12 14:00", "2026-10-11", "주민등록번호", Y, N, N, "88", "2026-10-13 09:30", "서면",
     Y, Y, Y, Y, Y, Y, "0", "2026-10-14 10:00", "한국인터넷진흥원", "개인정보보호팀", "보호팀 담당", "유출 계정 차단·삭제 요청"),
    ("B-2026-103", "2026-10-20 10:00", "2026-10-19", "계좌번호", N, N, N, "1,450", "2026-10-21 08:00", "전자",
     Y, Y, Y, Y, Y, Y, "0", "2026-10-22 09:00", "한국인터넷진흥원", "정보보안팀", "보안팀 담당", "비밀번호 변경·접속 차단"),
    ("B-2026-104", "2026-11-02 16:00", "2026-11-01", "연락처", N, N, N, "45", "2026-11-03 10:00", "전화",
     Y, Y, Y, Y, Y, Y, "0", "", "", "개인정보보호팀", "보호팀 담당", "발송 취소·회수 확인"),
    ("B-2026-105", "2026-11-10 09:30", "2026-11-09", "성명", N, N, N, "12", "2026-11-10 15:00", "서면",
     Y, Y, Y, Y, Y, Y, "0", "", "", "개인정보보호팀", "보호팀 담당", "접근 권한 회수"),
]


def write_csv(path: pathlib.Path, head: str, rows, en: bool) -> None:
    buf = io.StringIO()
    w = csv.writer(buf, lineterminator="\n")
    w.writerow(head.split(","))
    for r in rows:
        if en:
            r = list(r)
            r[3] = ITEMS.get(r[3], r[3])
            for i in (4, 5, 6):
                r[i] = {"예": "Yes", "아니오": "No"}.get(r[i], r[i])
            for i in range(10, 16):
                r[i] = {"예": "Yes", "아니오": "No"}.get(r[i], r[i])
            r[9] = METHOD.get(r[9], r[9])
            r[18] = AGENCY.get(r[18], r[18])
            r[19] = DEPT.get(r[19], r[19])
            r[20] = OWNER.get(r[20], r[20])
            r[21] = ACTION.get(r[21], r[21])
        w.writerow(r)
    path.write_text(buf.getvalue(), encoding="utf-8")


def main() -> None:
    write_csv(DATA / "sample-busy-ko.csv", HEAD_KO, BUSY, False)
    write_csv(DATA / "sample-busy-en.csv", HEAD_EN, BUSY, True)
    write_csv(DATA / "sample-clean-ko.csv", HEAD_KO, CLEAN, False)
    write_csv(DATA / "sample-clean-en.csv", HEAD_EN, CLEAN, True)

    out = ["// 표본 — build_samples.py가 만든다. 기관·사람·사고번호는 모두 가상.", "export const samples = {"]
    for kind in ("busy", "clean"):
        out.append(f"  {kind}: {{")
        for lang in ("ko", "en"):
            text = (DATA / f"sample-{kind}-{lang}.csv").read_text(encoding="utf-8")
            out.append(f"    {lang}: {json.dumps(text, ensure_ascii=False)},")
        out.append("  },")
    out += [
        "};",
        "",
        "export function sample(kind) {",
        "  const lang = document.documentElement.lang === 'en' ? 'en' : 'ko';",
        "  return samples[kind][lang];",
        "}",
    ]
    (DATA / "samples.js").write_text("\n".join(out) + "\n", encoding="utf-8")
    print("wrote 4 csv + samples.js")


if __name__ == "__main__":
    main()
