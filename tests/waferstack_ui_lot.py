"""Wafer Stack 화면 시험용 가짜 Lot 폴더(실제 자료 아님, 값은 모두 지어낸 것). tools/test_waferstack_ui.mjs 가 부름.

    python tests/waferstack_ui_lot.py <Lot 폴더>

Wafer W1(Slot 1), W2(Slot 2). Layer 넷, Layer 매칭 셋이 화면 창을 하나씩 엶:
  1. RDL4  = KLA 리뷰(KLARF + .pass + 사진, 사진 없는 결함 1개 = 읽을 때 뺌)
  2. PIDS3 = Camtek 리뷰. RDL4 ↔ PIDS3 = 자동 보정(같은 결함 3개, Wafer 2장, 차이 (−21.5, 26.25)) + 판정 경계 2개(보정 자리와 100, 90 µm) = 관통 판정 확인 필요
  3. RDL3  = Camtek 리뷰. PIDS3 ↔ RDL3 = 보정 못 함(같은 결함 2개 (10, 5) + 같은 결함이 아닌 매칭 2개 (200, −50), (195, −45)) = 수동 보정, 두 곳 창
  4. PIDS5 = Camtek 리뷰. RDL3 ↔ PIDS5 = 같은 결함 1개 = 관통 없음으로 정하기, 매칭 1개로 보정.
     W2 = 맵 W2.txt 만(사진 폴더 없음) = wafer map만 존재(결함 없음, 자료 없음과 다름). 불량 Bin 011 Die 2개 = RDL4 결함 3, 4 의 Die(사진 없는 불량 Bin)
  3. RDL3_재리뷰 = 같은 Layer 둘째 폴더(확인할 것), ★RDL3 예전 = 자동 제외.
"""
from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import klarf_fixture as K  # noqa: E402
from colorgray_fixture import COLOR_JPEG  # noqa: E402

MX, MY = -min(i for i, _ in K.PLAN), -min(j for _, j in K.PLAN)     # KLA 번호 → 맵 번호(왼쪽 0, 아래 0)
AUTO, BORDER = (-21.5, 26.25), {4: (100.0, 0.0), 5: (-90.0, 0.0)}


def cam(L, w, X, Y, x, y, c):
    f = L / w / f"R_TB500_LIVE_KXT-{L.name.split('. ')[-1].split('_')[0]}_{w}_{X}_{Y}_{x:.3f}_{y:.3f}_{c}.jpg"
    f.parent.mkdir(parents=True, exist_ok=True)
    f.write_bytes(COLOR_JPEG)
    return x, y


def yld100_map(wafer, bad=()):
    """KLA Die 배치(K.PLAN)와 같은 맵, 좋은 Bin 000, bad = 불량 Bin 011 Die(맵 번호)."""
    dies = {(i + MX, j + MY) for i, j in K.PLAN}
    nc, nr = max(x for x, _ in dies) + 1, max(y for _, y in dies) + 1
    bin_of = lambda c, y: '___' if (c, y) not in dies else '011' if (c, y) in bad else '000'
    rows = [' '.join(bin_of(c, nr - 1 - r) for c in range(nc)) for r in range(nr)]
    return f'DEVICE:DEV\nLOT:A2417K\nWAFER:{wafer}\nROWCT:{nr}\nCOLCT:{nc}\nBCEQU:000\n' + ''.join(f'RowData:{r}\n' for r in rows)


def make(lot: Path):
    # RDL4 (KLA): 번호, Wafer, KLA Die, XREL, YREL. 5 = 판정 경계(W1), 6 = 사진 없음
    kla = [(1, 'W1', 0, 0, 5000.0, 30000.0), (2, 'W1', 1, 0, 9000.0, 12000.0), (3, 'W2', 0, 1, 15000.0, 20000.0),
           (4, 'W2', 1, 1, 20000.0, 10000.0), (5, 'W1', -1, 0, 12000.0, 22000.0), (6, 'W2', 0, 0, 3000.0, 3000.0)]
    for w, slot in (('W1', 1), ('W2', 2)):
        ds = [K.defect(k, i, j, xr, yr, 23, photo=k != 6) for k, ww, i, j, xr, yr in kla if ww == w]
        K.write(lot / '1. RDL4' / w, w, 'A2417K', w, slot, ds, station='K2')
    P = {}
    for k, w, i, j, xr, yr in kla[:5]:
        dx, dy = AUTO[0] + BORDER.get(k, (0, 0))[0], AUTO[1] + BORDER.get(k, (0, 0))[1]
        P[k] = (w, i + MX, j + MY) + cam(lot / '2. PIDS3', w, i + MX, j + MY, xr + 86.5 + dx, 44815.0 - yr + dy, 'Particle')
    R = {}
    for k, (dx, dy) in {1: (10, 5), 3: (10, 5), 2: (200, -50), 4: (195, -45)}.items():
        w, X, Y, x, y = P[k]
        R[k] = (w, X, Y) + cam(lot / '3. RDL3', w, X, Y, x + dx, y + dy, 'Bump')
    cam(lot / '3. RDL3', 'W1', 2, 2, 500.0, 500.0, 'New')                          # 아래 Layer 에 없음 = 이 Layer 에서 처음
    w, X, Y, x, y = R[1]
    cam(lot / '3. RDL3_재리뷰', w, X, Y, x, y, 'Bump')
    cam(lot / '★RDL3 예전', w, X, Y, x, y, 'Bump')
    cam(lot / '4. PIDS5', w, X, Y, x + 20, y + 20, 'Residue')
    bad = [(i + MX, j + MY) for k, w, i, j, _, _ in kla if k in (3, 4)]
    (lot / '4. PIDS5' / 'W2.txt').write_text(yld100_map('W2', bad), encoding='utf-8')


if __name__ == '__main__':
    make(Path(sys.argv[1]))
