#!/usr/bin/env python3
"""무당 캐릭터 컷아웃 — 원본(2분할: 왼쪽=회색 배경 캐릭터, 오른쪽=글자 깨진 버전)의
왼쪽 절반만 잘라 단색 회색 배경을 투명하게 지웁니다.

방식
 1) 왼쪽 절반(1024px)만 크롭
 2) 가장자리에서 이어진 '회색 배경' 성분만 flood fill(연결 성분)로 제거 → 캐릭터 안쪽의
    은빛 방울·회색 옷자락은 지워지지 않습니다.
 3) 경계는 가우시안으로 부드럽게 알파를 만들고, 반투명 띠에서는 배경색을 빼는
    언프리멀티플라이(C = (C - (1-a)*bg)/a)로 회색 테두리(halo)를 없앱니다.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage

ROOT = Path(__file__).resolve().parents[1]


def cutout(src: Path, dst: Path, half_crop=1024, tol=26.0, erode=1, sigma=0.9):
    im = Image.open(src).convert("RGB")
    w, h = im.size
    im = im.crop((0, 0, min(half_crop, w // 2), h))
    a = np.asarray(im).astype(np.float32)

    # 배경색: 테두리 픽셀의 중앙값
    border = np.concatenate([
        a[0, :, :], a[-1, :, :], a[:, 0, :], a[:, -1, :]
    ])
    bg = np.median(border, axis=0)

    dist = np.sqrt(((a - bg) ** 2).sum(axis=2))
    bgmask = dist < tol

    # 테두리에 닿은 회색 성분만 배경으로 인정
    lab, n = ndimage.label(bgmask, structure=np.ones((3, 3)))
    edge_labels = set(lab[0, :].tolist()) | set(lab[-1, :].tolist()) | \
                  set(lab[:, 0].tolist()) | set(lab[:, -1].tolist())
    edge_labels.discard(0)
    outer = np.isin(lab, list(edge_labels))

    fg = (~outer).astype(np.float32)

    # 구멍(캐릭터 안쪽에 갇힌 회색)도 채웁니다
    filled = ndimage.binary_fill_holes(fg > 0.5)
    fg = np.where(filled & (fg > 0.5), 1.0, fg)

    # 테두리 1px 깎고 부드럽게 → 회색 띠 제거
    if erode:
        fg = ndimage.binary_erosion(fg > 0.5, iterations=erode, structure=np.ones((3, 3))).astype(np.float32)
    alpha = ndimage.gaussian_filter(fg, sigma=sigma)
    alpha = np.clip((alpha - 0.12) / 0.86, 0.0, 1.0)

    # 반투명 띠의 색 복원(회색 테두리 제거)
    band = (alpha > 0.02) & (alpha < 0.995)
    A = alpha[..., None]
    rgb = a.copy()
    denom = np.clip(A, 0.08, 1.0)
    unmixed = (a - (1.0 - A) * bg) / denom
    rgb[band] = np.clip(unmixed[band], 0, 255)

    out = np.dstack([rgb, alpha * 255.0]).astype(np.uint8)
    img = Image.fromarray(out, "RGBA")

    # 캐릭터 경계로 잘라 여백 제거
    bbox = img.getbbox()
    if bbox:
        pad = 4
        img = img.crop((max(bbox[0] - pad, 0), max(bbox[1] - pad, 0),
                        min(bbox[2] + pad, img.width), min(bbox[3] + pad, img.height)))

    # 표시 크기에 맞춰 축소(레티나 여유 2배)
    target_h = 900
    if img.height > target_h:
        ratio = target_h / img.height
        img = img.resize((round(img.width * ratio), target_h), Image.LANCZOS)

    dst.parent.mkdir(parents=True, exist_ok=True)
    img.save(dst, "WEBP", quality=88, method=6)
    print(dst, img.size, f"{dst.stat().st_size/1024:.0f}KB", "bg=", bg)
    return dst


if __name__ == "__main__":
    pairs = [
        ("attachments/2026-12-05/23980-8ff9d252b3ae41d0bee71ca7e556fad1.jpg", "work/k-lotto-fortune/assets/mudang-male.webp"),
        ("attachments/2026-12-05/23979-60f42f5927464c0cb6125d9bb1ded1c0.jpg", "work/k-lotto-fortune/assets/mudang-female.webp"),
    ]
    base = ROOT.parents[1]  # /workspace
    for src, dst in pairs:
        cutout(base / src, base / dst)
