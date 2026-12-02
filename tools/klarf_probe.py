"""KLA 스캔 결과(.001 = KLARF 1.2) 확인 도구 — 개발용(배포 안 함, 읽기만).

KLA Wafer Map 기능(브랜치 kla_wafermap, docs/feature/이어서_하기.md '자료 조사 결과')을 만들기 전에
실제 자료가 문서의 규칙과 맞는지 다시 확인할 때 쓴다. 파일 · 폴더를 읽기만 하고 아무것도 쓰지 않는다.

    python -I tools/klarf_probe.py <파일 또는 폴더> [...]

- 폴더는 아래를 모두 걸어 KLARF 를 찾는다(첫 줄이 'FileVersion' 인 파일 — 리뷰 폴더 KLARF 는 확장자가 없다).
- 파일마다: 원본 / 리뷰 구분, defect 수(= SummaryList NDEFECT 인지), 사진 있는 defect(IMAGECOUNT > 0) 와 그 사진이
  같은 폴더에 있는지, 좌표 식 · die 번호 · 사진 이름 규칙 확인, 사진 없는 defect 와 가장 가까운 사진 defect 거리,
  리뷰 layer 폴더의 <WaferID>.txt 지도가 있으면 KLARF 와 칸마다 대조.
- 실제 자료(구글 드라이브)는 저장소에 넣지 않는다 — 이 도구는 자료를 읽기만 한다.
"""
from __future__ import annotations

import collections
import math
import os
import re
import sys

TOKEN = re.compile(r'"[^"]*"|;|[^\s;]+')


def is_klarf(path: str) -> bool:
    try:
        with open(path, 'rb') as f:
            return f.read(11) == b'FileVersion'
    except OSError:
        return False


def parse(path: str) -> dict:
    """KLARF 1.2 → {'hdr': {키: [값]}, 'spec': [열], 'defects': [dict], 'summary': [..]}.

    줄바꿈이 아니라 토큰으로 읽는다. DefectList 한 줄 = 앞 열들 → IMAGECOUNT → IMAGELIST(첫 수 k, 뒤 2k개).
    사진 있는 defect 의 사진 = 바로 앞 TiffFileName. 그 아래 이어지는 사진 없는 줄은 그 사진과 관계없다(쓴 차례일 뿐).
    """
    with open(path, encoding='latin-1') as f:
        t = TOKEN.findall(f.read())
    i, hdr, spec, defects, tiff, summary = 0, {}, [], [], None, None

    def skip_to_semicolon(j):
        while j < len(t) and t[j] != ';':
            j += 1
        return j + 1

    while i < len(t):
        k = t[i]
        i += 1
        if k == 'DefectRecordSpec':
            n = int(t[i])
            spec = t[i + 1:i + 1 + n]
            i = skip_to_semicolon(i + 1 + n)
        elif k == 'TiffFileName':
            tiff = t[i]
            i = skip_to_semicolon(i + 1)
        elif k == 'DefectList':
            nfix = spec.index('IMAGECOUNT')
            while i < len(t) and t[i] != ';':
                d = dict(zip(spec[:nfix], t[i:i + nfix]))
                i += nfix
                d['IMAGECOUNT'] = int(t[i])
                n_img = int(t[i + 1])
                d['IMAGELIST'] = t[i + 2:i + 2 + 2 * n_img]
                i += 2 + 2 * n_img
                d['image'] = tiff if d['IMAGECOUNT'] > 0 else None
                defects.append(d)
            i += 1
        elif k == 'SummaryList':
            summary = t[i:i + 5]
            i = skip_to_semicolon(i)
        elif k == 'EndOfFile':
            break
        else:
            j = i
            i = skip_to_semicolon(i)
            hdr[k] = t[j:i - 1]
    return {'hdr': hdr, 'spec': spec, 'defects': defects, 'summary': summary}


def kind(path: str, wafer: str) -> str:
    """원본 = '<Device>_<Lot>_<Wafer>.001', 리뷰 = 파일 이름 = WaferID(확장자 없음) · 폴더 이름 = WaferID."""
    name = os.path.basename(path)
    if name.lower().endswith('.001'):
        return '원본'
    if name == wafer and os.path.basename(os.path.dirname(os.path.abspath(path))) == wafer:
        return '리뷰'
    return '알 수 없음'


def check(path: str) -> list[str]:
    k = parse(path)
    h, ds = k['hdr'], k['defects']
    out, problems = [], []
    f = lambda key, n=0: float(h[key][n])  # noqa: E731
    wafer = h.get('WaferID', ['?'])[0].strip('"')
    px, py = f('DiePitch', 0), f('DiePitch', 1)
    cx, cy = f('SampleCenterLocation', 0), f('SampleCenterLocation', 1)
    ox, oy = (f('DieOrigin', 0), f('DieOrigin', 1)) if 'DieOrigin' in h else (0.0, 0.0)
    tp = h.get('SampleTestPlan', ['0'])
    plan = {(int(tp[1 + 2 * j]), int(tp[2 + 2 * j])) for j in range(int(tp[0]))}
    folder = os.path.dirname(os.path.abspath(path))
    try:
        here = set(os.listdir(folder))
    except OSError:
        here = set()

    imaged = [d for d in ds if d['IMAGECOUNT'] > 0]
    present = [d for d in imaged if d['image'] in here]
    for d in ds:
        xi, yi = int(d['XINDEX']), int(d['YINDEX'])
        ex = xi * px + float(d['XREL']) - cx + ox
        ey = yi * py + float(d['YREL']) - cy + oy
        if abs(ex - float(d['X'])) > 0.01 or abs(ey - float(d['Y'])) > 0.01:
            problems.append(f"좌표 식 안 맞음 #{d['DEFECTID']}")
        if (xi, yi) not in plan:
            problems.append(f"die ({xi},{yi}) 가 SampleTestPlan 에 없음 #{d['DEFECTID']}")
        if d['IMAGECOUNT'] and d['image'] != f"{wafer}_{xi}_{yi}_{d['CLASSNUMBER']}_{d['DEFECTID']}.jpg":
            problems.append(f"사진 이름 규칙 다름 #{d['DEFECTID']} {d['image']}")
    nd = k['summary'][1] if k['summary'] else '?'
    if str(len(ds)) != nd:
        problems.append(f'defect 수 {len(ds)} ≠ NDEFECT {nd}')

    out.append(f"{path}\n  구분={kind(path, wafer)} Slot={h.get('Slot', ['?'])[0]} Step={h.get('StepID', ['?'])[0]} "
               f"die={len(plan)} pitch={px:g}×{py:g}µm 중심=({cx:g},{cy:g}) Notch={h.get('OrientationMarkLocation', ['?'])[0]}")
    out.append(f"  defect={len(ds)} 사진있음={len(imaged)}(폴더에 있음 {len(present)}) 사진없음={len(ds) - len(imaged)} "
               f"cluster={dict(collections.Counter(d['CLUSTERNUMBER'] for d in ds))} "
               f"분류(사진)={dict(collections.Counter(d['CLASSNUMBER'] for d in imaged))} "
               f"분류(사진없음)={dict(collections.Counter(d['CLASSNUMBER'] for d in ds if not d['IMAGECOUNT']))}")
    no_img = [d for d in ds if not d['IMAGECOUNT']]
    if imaged and no_img:
        dist = sorted(min(math.hypot(float(d['X']) - float(e['X']), float(d['Y']) - float(e['Y'])) for e in imaged)
                      for d in no_img)
        out.append(f"  사진없는 defect ↔ 가장 가까운 사진 defect µm: 최소 {dist[0]:.1f} · 가운데 {dist[len(dist) // 2]:.1f} · 최대 {dist[-1]:.1f}")

    txt = os.path.join(os.path.dirname(folder), wafer + '.txt')  # 리뷰: layer 폴더의 <WaferID>.txt
    if os.path.exists(txt):
        with open(txt, encoding='latin-1') as fh:
            rows = [ln.split(':', 1)[1].split() for ln in fh.read().splitlines() if ln.startswith('RowData:')]
        xs = sorted({x for x, _ in plan})
        ys = sorted({y for _, y in plan}, reverse=True)  # 맨 위 줄 = 가장 큰 Y
        by_die = collections.defaultdict(set)
        for d in ds:
            by_die[(int(d['XINDEX']), int(d['YINDEX']))].add(int(d['CLASSNUMBER']))
        bad = 0
        for r, row in enumerate(rows):
            for c, v in enumerate(row):
                die = (xs[c], ys[r]) if r < len(ys) and c < len(xs) else None
                if v == '___':
                    bad += die in plan
                elif die not in plan or (int(v) == 0) != (not by_die.get(die)) or (int(v) and int(v) not in by_die[die]):
                    bad += 1
        out.append(f"  리뷰 지도 {os.path.basename(txt)}: {len(rows)}×{len(rows[0]) if rows else 0} 칸, KLARF 와 다른 칸 {bad}")
    out.append('  확인: ' + ('문제 없음' if not problems else f'{len(problems)}건 — ' + ' / '.join(problems[:5])))
    return out


def main(args: list[str]) -> int:
    if not args:
        print(__doc__)
        return 2
    files = []
    for a in args:
        if os.path.isdir(a):
            for root, _dirs, names in os.walk(a):
                files += [os.path.join(root, n) for n in sorted(names) if is_klarf(os.path.join(root, n))]
        elif is_klarf(a):
            files.append(a)
        else:
            print(f'KLARF 아님(첫 줄 FileVersion 없음): {a}')
    for p in files:
        print('\n'.join(check(p)))
    print(f'KLARF {len(files)}개')
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
