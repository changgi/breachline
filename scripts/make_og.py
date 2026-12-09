#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Breachline 아이콘·공유 카드(og.png 1200×630)를 만든다. 화면과 같은 팔레트, Pillow 만 사용."""
from __future__ import annotations

import pathlib

from PIL import Image, ImageDraw, ImageFont

ROOT = pathlib.Path(__file__).resolve().parents[1]
ASSETS = ROOT / "assets"

FONT_SANS = ["/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Regular.otf", "/usr/share/fonts/truetype/nanum/NanumGothic.ttf"]
FONT_SANS_B = ["/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Bold.otf", "/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Regular.otf", "/usr/share/fonts/truetype/nanum/NanumGothicBold.ttf"]
FONT_SERIF_B = ["/usr/share/fonts/pickle-hwp/NotoSerifCJKkr-Bold.otf", "/usr/share/fonts/pickle-hwp/NotoSerifCJKkr-Regular.otf", "/usr/share/fonts/truetype/nanum/NanumMyeongjoBold.ttf"]
FONT_MONO = ["/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf"]

PAPER = (238, 240, 233)
CARD = (255, 253, 248)
INK = (26, 34, 48)
MUT = (76, 85, 100)
FAINT = (92, 90, 76)
RULE = (211, 214, 202)
TEAL = (31, 81, 72)
ALERT = (165, 56, 42)
AMBER = (122, 90, 10)


def _font(paths, size):
    for p in paths:
        if pathlib.Path(p).exists():
            try:
                return ImageFont.truetype(p, size)
            except OSError:
                continue
    return ImageFont.load_default()


sans = lambda s: _font(FONT_SANS, s)
sans_b = lambda s: _font(FONT_SANS_B, s)
serif_b = lambda s: _font(FONT_SERIF_B, s)
mono = lambda s: _font(FONT_MONO, s)


def rounded(draw, box, radius, fill, outline=None, width=1):
    draw.rounded_rectangle(box, radius=radius, fill=fill, outline=outline, width=width)


def icon(size, path):
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    rounded(d, (0, 0, size - 1, size - 1), max(6, size // 7), TEAL)
    pad = size * 0.24
    d.arc((pad, pad, size - pad, size - pad), start=-90, end=250, fill=(246, 251, 248), width=max(2, size // 16))
    d.line((size / 2, size / 2, size / 2, pad + size * 0.06), fill=(246, 251, 248), width=max(2, size // 20))
    d.ellipse((size * 0.46, size * 0.46, size * 0.54, size * 0.54), fill=ALERT)
    img.save(path)
    return img


def main():
    ASSETS.mkdir(parents=True, exist_ok=True)
    icon(512, ASSETS / "icon-512.png")
    icon(192, ASSETS / "icon-192.png")
    icon(180, ASSETS / "apple-touch-icon.png")
    icon(32, ASSETS / "favicon-32.png")
    svg = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img" aria-label="Breachline">
  <rect width="64" height="64" rx="14" fill="#1f5148"/>
  <circle cx="32" cy="32" r="17" fill="none" stroke="#f6fbf8" stroke-width="4" stroke-dasharray="80 27" transform="rotate(-90 32 32)"/>
  <path d="M32 32 L32 20" stroke="#f6fbf8" stroke-width="4" stroke-linecap="round"/>
  <circle cx="32" cy="32" r="4" fill="#a5382a"/>
</svg>
"""
    (ASSETS / "favicon.svg").write_text(svg, encoding="utf-8")

    W, H = 1200, 630
    img = Image.new("RGB", (W, H), PAPER)
    d = ImageDraw.Draw(img)
    for y in range(H):
        if y % 4 == 0:
            d.line((0, y, W, y), fill=(232, 235, 227), width=1)
    d.rectangle((0, 0, W, 78), fill=(246, 248, 242))
    d.line((0, 78, W, 78), fill=RULE, width=2)
    rounded(d, (64, 22, 104, 56), 8, TEAL)
    d.text((84, 39), "72h", font=mono(13), fill=(246, 251, 248), anchor="mm")
    d.text((118, 26), "Breachline", font=serif_b(30), fill=INK)
    d.text((300, 34), "유출 통보·신고 판정", font=sans(17), fill=FAINT)
    d.text((W - 64, 38), "changgi.github.io/breachline", font=mono(15), fill=FAINT, anchor="ra")

    d.text((64, 140), "알게 된 때부터", font=serif_b(56), fill=INK)
    d.text((64, 208), "72시간이 시작된다", font=serif_b(56), fill=TEAL)
    d.text((66, 300), "통지 시한·통지 6항목·신고 대상과 기한을 견주어, 이 대장이", font=sans(22), fill=MUT)
    d.text((66, 336), "통보를 설명할 수 있는지 가립니다.", font=sans(22), fill=MUT)

    x0, y0, x1, y1 = 700, 126, 1136, 516
    rounded(d, (x0, y0, x1, y1), 18, CARD, RULE, 2)
    rounded(d, (x0 + 1, y0 + 1, x1 - 1, y0 + 46), 16, (238, 235, 226))
    d.rectangle((x0 + 1, y0 + 30, x1 - 1, y0 + 47), fill=(238, 235, 226))
    d.text((x0 + 20, y0 + 15), "대장 · 한빛기록원 2026-11", font=sans_b(15), fill=INK)
    d.text((x0 + 20, y0 + 74), "C", font=serif_b(56), fill=ALERT)
    d.text((x0 + 74, y0 + 88), "62.0", font=serif_b(44), fill=ALERT)
    d.text((x0 + 178, y0 + 96), "/ 100", font=mono(18), fill=FAINT)
    rows = [
        ("시한", "15.0 / 30", ALERT),
        ("통지 내용", "18.0 / 25", AMBER),
        ("신고", "15.0 / 25", ALERT),
        ("기록", "14.0 / 20", AMBER),
    ]
    for i, (k, v, col) in enumerate(rows):
        ry = y0 + 186 + i * 58
        d.text((x0 + 24, ry), k, font=sans(18), fill=MUT)
        d.text((x1 - 24, ry - 3), v, font=sans_b(21), fill=col, anchor="ra")
        d.line((x0 + 24, ry + 38, x1 - 24, ry + 38), fill=(231, 228, 216), width=1)

    d.text((64, 470), "72h", font=serif_b(40), fill=TEAL)
    d.text((64, 520), "통지·신고 기한", font=sans(16), fill=MUT)
    d.text((196, 470), "6", font=serif_b(40), fill=TEAL)
    d.text((196, 520), "통지 항목", font=sans(16), fill=MUT)
    d.text((328, 470), "0", font=serif_b(40), fill=TEAL)
    d.text((328, 520), "전송", font=sans(16), fill=MUT)

    d.line((64, 580, W - 64, 580), fill=RULE, width=2)
    d.text((64, 594), "인지 → 72시간 통지 → 6항목 → 신고 대상 판정 — 개인정보 보호법 제34조 · 시행령 제39·40조", font=sans(15), fill=FAINT)
    img.save(ROOT / "og.png")
    print("icons + og.png")


if __name__ == "__main__":
    main()
