"""가짜 KLA 스캔 결과(.001 = KLARF 1.2) 폴더 — KLA Wafer Map 시험용(실제 자료 아님, 값은 모두 지어낸 것).

    python tests/klarf_fixture.py <폴더>     → 그 폴더 아래 org/ (원본 Lot) 와 rev/ (리뷰 layer) 를 만든다.

원본 Lot LOTA: slot 1(defect 5, 사진 3 중 1장은 폴더에 없음), slot 2(defect 0), 같은 slot 1 의 다른 파일(알 수 없음 = 중복, 분류 하나 다름, defect 하나 없음),
KLARF 1.8 파일 하나(읽지 못한 파일). 리뷰 layer RDL3: LOTB 의 slot 5 wafer(클러스터 defect 12개, 사진 4장), Notch UP(미확인).
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from colorgray_fixture import COLOR_JPEG  # noqa: E402

PX, PY, CX, CY = 37247.9, 44905.3, 18623.95, 0.0
PLAN = [(i, j) for i in range(-3, 4) for j in range(-3, 3)
        if max(((i + a) * PX - CX) ** 2 + ((j + b) * PY - CY) ** 2 for a in (0, 1) for b in (0, 1)) <= 150000 ** 2]
CLASSES = {0: 'Unclassified', 3: 'Metal Residue', 23: 'Re-passivation Defect'}


def defect(did, i, j, xr, yr, cls, clu=0, photo=False, ch=1, it=1500, xs=1.2, ys=0.8):
    return dict(id=did, i=i, j=j, xr=xr, yr=yr, cls=cls, clu=clu, photo=photo, ch=ch, it=it, xs=xs, ys=ys)


def klarf_text(lot, wafer, slot, defects, orient='DOWN', mirrored='NO', stamp='07-13-26 11:05:00', station='Tool', blocks=False):
    """blocks=False: TiffFileName 줄이 DefectList 안에 끼어 있음, True: 사진마다 목록을 ';' 로 끊고 TiffFileName 뒤 DefectList 를 다시 엶."""
    L = ['FileVersion 1 2;', f'FileTimestamp {stamp};', f'InspectionStationID "KLA" "LDS CIRCL" "{station}";', 'SampleType WAFER;',
         f'ResultTimestamp {stamp};', f'LotID "{lot}";', 'SampleSize 1 300;', 'DeviceID "DEV";', 'StepID "RDL3";',
         f'OrientationMarkLocation {orient};', f'DiePitch {PX:.7e} {PY:.7e};', 'DieOrigin 0.000000e+00 0.000000e+00;',
         f'WaferID "{wafer}";', f'Slot {slot};', f'SampleCenterLocation {CX:.6e} {CY:.6e};', f'CoordinatesMirrored {mirrored};']
    L.append(f'ClassLookup {len(CLASSES)}')
    L += [f' {c} "\t{n}\t"' + (';' if k == len(CLASSES) - 1 else '') for k, (c, n) in enumerate(CLASSES.items())]
    L.append(f'SampleTestPlan {len(PLAN)}')
    L += [f' {i} {j}' + (';' if k == len(PLAN) - 1 else '') for k, (i, j) in enumerate(PLAN)]
    L.append('DefectRecordSpec 22 DEFECTID X Y XREL YREL XINDEX YINDEX XSIZE YSIZE DEFECTAREA DSIZE CLASSNUMBER TEST '
             'CLUSTERNUMBER ROUGHBINNUMBER FINEBINNUMBER CHANNELID MACROSIGCLASS INTENSITY MACROSIGID IMAGECOUNT IMAGELIST;')
    if not (blocks and defects and defects[0]['photo']):
        L.append('DefectList')
    for k, d in enumerate(defects):
        if d['photo']:
            if blocks and k:
                L[-1] += ';'
            L.append(f"TiffFileName {wafer}_{d['i']}_{d['j']}_{d['cls']}_{d['id']}.jpg;")
            if blocks:
                L.append('DefectList')
        x, y = d['i'] * PX + d['xr'] - CX, d['j'] * PY + d['yr'] - CY
        L.append(f" {d['id']} {x:.2f} {y:.2f} {d['xr']:.2f} {d['yr']:.2f} {d['i']} {d['j']} {d['xs']} {d['ys']} "
                 f"{d['xs'] * d['ys']:.3f} {max(d['xs'], d['ys'])} {d['cls']} 3 {d['clu']} 0 {d['ch']} {d['ch']} 0 {d['it']} 0 "
                 + ('1 1 1 0' if d['photo'] else '0 0') + (';' if k == len(defects) - 1 else ''))
    if not defects:
        L.append(';')
    L += ['SummarySpec 5 TESTNO NDEFECT DEFDENSITY NDIE NDEFDIE;', 'SummaryList',
          f" 1 {len(defects)} 0.0100 {len(PLAN)} {len({(d['i'], d['j']) for d in defects})};", 'EndOfFile;']
    return '\r\n'.join(L) + '\r\n'


def write(folder: Path, name: str, lot, wafer, slot, defects, photos=True, skip_photo=(), **kw):
    folder.mkdir(parents=True, exist_ok=True)
    p = folder / name
    p.write_bytes(klarf_text(lot, wafer, slot, defects, **kw).encode('latin-1'))
    if photos:
        for d in defects:
            if d['photo'] and d['id'] not in skip_photo:
                (folder / f"{wafer}_{d['i']}_{d['j']}_{d['cls']}_{d['id']}.jpg").write_bytes(COLOR_JPEG)
    (folder / (name.rsplit('.', 1)[0] if name.endswith('.001') else name)).with_suffix('.pass').write_text('[REVIEWED]\nStatus = 1\n')
    return p


def make_tree(root) -> dict:
    root = Path(root)
    lot = root / 'org' / 'LOTA'
    d1 = [defect(1, 0, 0, 1000, 2000, 3, photo=True, ch=1, it=900, xs=0.5, ys=0.4),
          defect(2, 1, -1, 5000, 6000, 23, photo=True, ch=2, it=2500, xs=3.0, ys=2.0),
          defect(3, -1, 1, 7000, 8000, 23, photo=True, ch=3, it=3700, xs=6.0, ys=5.5),
          defect(4, 0, 0, 1010, 2010, 0, ch=1, it=464, xs=0.33, ys=0.33),
          defect(5, 2, 0, 3000, 3000, 0, ch=4, it=1800)]
    a = write(lot / '2026-07-13-11-05_1', 'DEV_LOTA_LOTA-01.001', 'LOTA', 'LOTA-01', 1, d1, skip_photo={3})
    b = write(lot / '2026-07-13-11-08_2', 'DEV_LOTA_LOTA-02.001', 'LOTA', 'LOTA-02', 2, [])
    dup = [dict(d, cls=3) if d['id'] == 2 else d for d in d1 if d['id'] != 5]     # 같은 slot 1: 2번 분류 다름, 5번 없음
    c = write(lot / 'backup', 'LOTA-01_copy.klarf', 'LOTA', 'LOTA-01', 1, dup, stamp='07-14-26 09:02:11')
    old = lot / 'old'
    old.mkdir(parents=True, exist_ok=True)
    (old / 'LOTA-03.001').write_text('Record FileRecord\r\n{\r\n  Field FileVersion 2 {1, 8}\r\n}\r\n')
    rev = root / 'rev' / 'RDL3'
    d5 = [defect(k, 0, -1, 1000 + 20 * k, 1500 + 15 * k, 23, clu=1, photo=k <= 4, ch=1 + k % 4, it=500 + 100 * k, xs=round(0.4 + k / 10, 2), ys=0.5)
          for k in range(1, 13)]
    r = write(rev / '00RVW105XYB5', '00RVW105XYB5', 'LOTB', '00RVW105XYB5', 5, d5, orient='UP', station='K3', blocks=True)
    (rev / '00RVW105XYB5' / 'Thumbs.db').write_bytes(b'\0' * 16)
    return dict(org=str(lot), rev=str(rev.parent), root=str(root), a=str(a), b=str(b), dup=str(c), old=str(old / 'LOTA-03.001'), review=str(r))


if __name__ == '__main__':
    print(json.dumps(make_tree(sys.argv[1]), ensure_ascii=False))
