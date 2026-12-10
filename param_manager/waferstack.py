"""Wafer Stack (TB500) — 화면 없는 계산: 폴더 읽기 + 관통 판정. **읽기 전용**.

규칙 = docs/feature/WaferStack_정할것.html(소유자 12-09, 6단계 모두 정함), 판정 = docs/feature/WaferStack_자동보정.html
화면 시안의 focus, classify, farCls, judge, pickPlan 을 옮긴 것(같은 이름, 같은 차례).

1 폴더 고르기: Lot 폴더(Conder Scan 폴더 안) 바로 아래 '{번호}. {Layer}' 폴더 = Layer. Layer 마다 폴더 하나(2A, 2B),
  기본 = 1차(기본) 폴더 → 재스캔 → 재리뷰, ★ 와 Skip 은 자동으로 넣지 않음. 사람이 다른 폴더(장비 스캔 폴더)로 바꿀 수 있음.
2 Layer 폴더 읽기(파일 이름으로 가름): Surface.flt = Camtek 스캔, KLARF(.001 원본, 확장자 없는 리뷰) = KLA, 소수 둘 사진 이름 = Camtek 리뷰.
  결함마다 Wafer, Die 번호(맵 번호 = 왼쪽 0, 아래 0), Die 안 µm(Camtek 꼴 = Die 왼쪽 위 원점, y 아래로).
  KLA 값은 기본 값으로 바꿔 둠: Camtek x = XREL + 86.5, Camtek y = 44,815 − YREL(소유자 엑셀 16쌍, 같은 장비끼리 = 0).
  Camtek 스캔 Recipe 1, 2 두 줄 = 따로(2E), 위치가 완전히 같을 때만 하나(2C). Camtek 리뷰 같은 자리 여러 분류 = 결함 하나 + 분류 쉼표(12-06).
3 Layer 매칭(이웃 두 Layer, 호기 짝마다 따로) → classify: 자동 보정(auto), 보정 못 함(few), 기본 값과 많이 다름(far), 관통 없음(none), 맵이 다름(map).
4 사진 매칭(pick_plan): 고른 매칭 2개 → 보정 값, 두 곳이면 많은 쪽, 같은 수면 'tie'(화면이 물음).
5 judge: 보정 자리에서 같은 Wafer, 같은 Die 가장 가까운 아래 결함이 관통 판정 범위 안 = 관통('t'),
  판정 경계(보정 뒤 관통 판정 범위 ~ 150 µm) = 확인 필요('c', 4D), 위치 없음('p'), 맵이 다름 = 판정 안 함('a'), 나머지 = 처음('n').
  chains: 아래 Layer 부터 위로 이은 관통 사슬(같은 자리 위 결함 여럿 = 같은 아래 결함과 이음, 5C).

파일은 scandir, open 'rb' 만 쓴다. 쓰기, 이름 바꾸기, 지우기 코드는 이 파일에 두지 않는다(tests/test_waferstack.py 가 확인).
"""
from __future__ import annotations

import hashlib
import math
import os
import re
import struct
from statistics import median

from . import klamap, wafermap
from .desktop_tb500 import ORDER, STAGES, is_star, kind_of, stage_of

# 판정 설정 창 3줄(4C, 12-09 넷째) = 바꿀 수 있음
CFG0 = {'cand': 300.0, 'judge': 50.0, 'chk': 300.0}
CFG_LIMIT = (1.0, 5000.0)
# 설정에서 뺀 숫자(3B, 12-09) = 안에서 고정: 보정 초점 원 25, 보정 초점 범위 50, 자동 보정 기준 3개 + Wafer 2장
CIRC, INCL, MIN_DEF, MIN_WAF = 25.0, 50.0, 3, 2
BORDER = 150.0                     # 판정 경계: 보정 뒤 가장 가까운 아래 결함이 관통 판정 범위 ~ 이 거리 = 확인 필요(4D)
KLA_TO_CAM = (86.5, 44815.0)       # Camtek x = XREL + 86.5, Camtek y = 44,815 − YREL (µm)
MSG = '같은 결함 사진 2개 매칭 → 자동 보정'

IMAGE_EXT = ('.jpg', '.jpeg', '.png', '.bmp', '.gif', '.tif', '.tiff')
MAX_ENTRIES = 200_000              # 한 Layer 폴더에서 볼 항목 수
MAX_FLT = 256 * 1024 * 1024
FLT_REC = (152, 136)               # Surface.flt 레코드 크기 후보(rev6 기본 152, Para #74 136). Surface.flt.md 는 보지 않음
DEC = re.compile(r'^-?\d+\.\d+$')
INT = re.compile(r'^-?\d+$')


# ---------------------------------------------------------------------------
#  1 폴더 고르기
# ---------------------------------------------------------------------------
def lot_folders(lot_path):
    """Lot 폴더 바로 아래 폴더 → [{name, layer, kind, star}] (이름 차례). layer = STAGES key 또는 ''."""
    out = []
    with os.scandir(lot_path) as it:
        for e in it:
            try:
                if not e.is_dir(follow_symlinks=False) or e.is_symlink():
                    continue
            except OSError:
                continue
            s = stage_of(e.name)
            out.append(dict(name=e.name, layer=s['key'] if s else '', kind=kind_of(e.name), star=is_star(e.name)))
    out.sort(key=lambda f: (ORDER.get(f['layer'], 99), f['name']))
    return out


DEFAULT_KIND = ('base', 'rescan', 'rereview')     # 기본 = 1차 → 재스캔 → 재리뷰, Skip 과 ★ 은 넣지 않음


def default_choice(folders):
    """Layer 마다 폴더 하나(2A, 2B): {layer: 폴더 이름}. 고를 것이 없으면 그 Layer 는 빠짐."""
    out = {}
    for k in DEFAULT_KIND:
        for f in folders:
            if f['layer'] and not f['star'] and f['kind'] == k and f['layer'] not in out:
                out[f['layer']] = f['name']
    return out


# ---------------------------------------------------------------------------
#  2 이름 읽기
# ---------------------------------------------------------------------------
def camtek_photo(name, wafer):
    """Camtek 리뷰 사진 이름 → {X, Y, x, y, cls, engr} 또는 None(Camtek 꼴 아님).

    `{Job}_{S/M}_{Wafer}_{X}_{Y}_` 뒤에 소수 둘(Die 안 µm)과 분류 글이 어느 차례로든, 재리뷰는 `_Engr`.
    x, y = None 이면 위치 없음(Die 안 숫자 둘이 없음, P6).
    """
    base = re.sub(r'\.[^.]+$', '', str(name))
    at = base.find('_' + wafer + '_') if wafer else -1
    if at >= 0:
        tail = base[at + len(wafer) + 2:]
    else:                                   # Wafer 가 이름에 없으면 첫 정수 둘 앞에서 자름
        m = re.search(r'_(-?\d+)_(-?\d+)_', base)
        if not m:
            return None
        tail = base[m.start() + 1:]
    tok = tail.split('_')
    if len(tok) < 3 or not INT.match(tok[0]) or not INT.match(tok[1]):
        return None
    rest = tok[2:]
    if all(INT.match(t) for t in rest):        # 정수만 = KLA 사진 꼴(`{Wafer}_{XINDEX}_{YINDEX}_{분류}_{DEFECTID}`)
        return None
    nums = [t for t in rest if DEC.match(t)]
    words = [t for t in rest if not DEC.match(t)]
    engr = any(w.lower() == 'engr' for w in words)
    cls = '_'.join(w for w in words if w.lower() != 'engr').strip()
    xy = (float(nums[0]), float(nums[1])) if len(nums) >= 2 else (None, None)
    return dict(X=int(tok[0]), Y=int(tok[1]), x=xy[0], y=xy[1], cls=cls, engr=engr)


def kla_to_cam(xrel, yrel):
    return (xrel + KLA_TO_CAM[0], KLA_TO_CAM[1] - yrel)


def cam_to_kla(x, y):
    return (x - KLA_TO_CAM[0], KLA_TO_CAM[1] - y)


def map_dies(path):
    """맵 {Wafer}.txt → Die 칸 {(X, Y)}(왼쪽 0, 아래 0, `___` = Die 없음). 못 읽으면 None."""
    try:
        m = wafermap.parse_txt(path)
    except (OSError, ValueError):
        return None
    rows, n = m['rows'], m['row_count']
    return {(c, n - 1 - r) for r, row in enumerate(rows) for c, t in enumerate(row) if t != '___'}


def _ini(path):
    """INI → {소문자 키: 값}(섹션 무시, 앞에 나온 것)."""
    out = {}
    try:
        with open(path, 'rb') as f:
            text = f.read(2_000_000).decode('latin-1')
    except OSError:
        return out
    for line in text.splitlines():
        k, s, v = line.partition('=')
        if s and not line.lstrip().startswith((';', '#', '[')):
            out.setdefault(k.strip().lower(), v.strip())
    return out


def surface_rows(path):
    """Surface.flt → [(x, y, id, recipe, reclassify)] (rev6 FLT_FIELDS 의 앞 칸: x@8, y@16, id@40, recipe@62, reclassify@0)."""
    size = os.path.getsize(path)
    if size > MAX_FLT:
        raise ValueError(f'Surface.flt 가 너무 큽니다 ({size:,} byte)')
    # shortcut: Surface.flt.md 의 칸 정의는 보지 않음(크기로 152, 136 만 가름), 다른 칸 차례의 장비가 나오면 rev6 fltLayout 처럼 md 를 읽을 것
    rec = next((r for r in FLT_REC if size and size % r == 0), None)
    if rec is None:
        raise ValueError(f'Surface.flt 레코드 크기를 모름 ({size:,} byte)')
    with open(path, 'rb') as f:
        b = f.read()
    out = []
    for i in range(size // rec):
        o = i * rec
        rc, = struct.unpack_from('<h', b, o)
        x, y = struct.unpack_from('<dd', b, o + 8)
        did, = struct.unpack_from('<i', b, o + 40)
        out.append((x, y, did, b[o + 62], rc))
    return out


# ---------------------------------------------------------------------------
#  2 Layer 폴더 읽기
# ---------------------------------------------------------------------------
def _walk(folder, cancel=None):
    """폴더 아래 {상대 폴더: [(파일 이름, 크기, 수정 ns)]}. 링크는 따라가지 않음."""
    out, seen, stack = {}, 0, ['']
    while stack:
        if cancel is not None and cancel():
            raise InterruptedError()
        rel = stack.pop()
        files = []
        try:
            it = os.scandir(os.path.join(folder, rel) if rel else folder)
        except OSError:
            continue
        with it:
            for e in it:
                seen += 1
                if seen > MAX_ENTRIES:
                    raise ValueError(f'항목이 너무 많습니다 ({MAX_ENTRIES:,}개 넘음). Layer 폴더를 확인하세요.')
                try:
                    if e.is_dir(follow_symlinks=False) and not e.is_symlink():
                        stack.append(os.path.join(rel, e.name) if rel else e.name)
                    elif e.is_file(follow_symlinks=False):
                        st = e.stat(follow_symlinks=False)
                        files.append((e.name, st.st_size, st.st_mtime_ns))
                except OSError:
                    continue
        out[rel] = sorted(files)
    return out


def signature(tree):
    h = hashlib.sha1()
    for rel in sorted(tree):
        for n, s, t in tree[rel]:
            h.update(f'{rel}/{n}\t{s}\t{t}\n'.encode('utf-8', 'surrogatepass'))
    return h.hexdigest()


def _defect(w, die, pos, cls, photo, tool, key, raw, rec=None, engr=False):
    return dict(w=w, die=die, pos=pos, cls=cls, photo=photo, tool=tool, key=key, raw=raw, rec=rec, engr=engr)


def read_layer(folder, cancel=None):
    """Layer 폴더 하나 → {kind, eq, defects, maps, sig, files, bad, pitch}. kind = cam_scan | kla | cam_rev | empty.

    pitch = Die 크기 (x, y) µm(Cam 스캔 = ProductInfo XDieIndex, YDieIndex, KLA = KLARF DiePitch), Cam 리뷰 = None.
    """
    tree = _walk(folder, cancel)
    sig = signature(tree)
    nfiles = sum(len(v) for v in tree.values())
    low = {rel: {n.lower(): n for n, _, _ in fs} for rel, fs in tree.items()}
    bad, defects, maps, pitch = [], [], {}, None

    def add_map(wafer, rel_dirs):
        for rel in rel_dirs:
            n = low.get(rel, {}).get(wafer.lower() + '.txt')
            if n:
                dies = map_dies(os.path.join(folder, rel, n))
                if dies is not None:
                    maps[wafer] = dies
                    return

    scan_dirs = [rel for rel, names in low.items() if 'surface.flt' in names]
    if scan_dirs:
        for rel in sorted(scan_dirs):
            wafer = os.path.basename(rel) or os.path.basename(os.path.normpath(folder))
            try:
                got, pt = _cam_scan(folder, rel, low[rel], wafer)
                defects += got
                pitch = pitch or pt
            except (OSError, ValueError) as exc:
                bad.append(dict(path=rel, why=str(exc)))
            add_map(wafer, [rel, os.path.dirname(rel)])
        return dict(kind='cam_scan', eq='Cam', defects=defects, maps=maps, sig=sig, files=nfiles, bad=bad, pitch=pitch)

    klarfs = []
    for rel, fs in sorted(tree.items()):
        for n, _, _ in fs:
            if os.path.splitext(n)[1].lower() in klamap.SKIP_EXT or n.lower().endswith('.txt'):
                continue
            p = os.path.join(folder, rel, n)
            v = klamap.sniff(p)
            if v == '1.2':
                klarfs.append((rel, n))
            elif v == '1.8':
                bad.append(dict(path=os.path.join(rel, n), why='KLARF 1.8 (읽지 못함)'))
    if klarfs:
        seen = {}
        for rel, n in klarfs:
            try:
                got = _kla(folder, rel, n, set(x for x, _, _ in tree[rel]))
            except (OSError, ValueError) as exc:
                bad.append(dict(path=os.path.join(rel, n), why=str(exc)))
                continue
            wafer = got['wafer']
            if wafer in seen:            # 같은 Wafer KLARF 둘 = 수정 시각이 나중 것
                bad.append(dict(path=os.path.join(rel, n), why=f'같은 Wafer {wafer} 의 KLARF 가 또 있음 (나중 파일만 씀)'))
                if got['mtime'] <= seen[wafer]['mtime']:
                    continue
                defects = [d for d in defects if d['w'] != wafer]
            seen[wafer] = got
            pitch = pitch or got['pitch']
            defects += got['defects']
            add_map(wafer, [rel, os.path.dirname(rel)])
            if wafer not in maps and got['plan']:
                maps[wafer] = got['plan']
        return dict(kind='kla', eq='KLA', defects=defects, maps=maps, sig=sig, files=nfiles, bad=bad, pitch=pitch)

    for rel, fs in sorted(tree.items()):
        wafer = os.path.basename(rel)
        if not wafer:
            continue
        here = {}
        for n, _, _ in fs:
            if not n.lower().endswith(IMAGE_EXT):
                continue
            p = camtek_photo(n, wafer)
            if p is None:
                continue
            k = (p['X'], p['Y'], p['x'], p['y']) if p['x'] is not None else (p['X'], p['Y'], n)
            o = here.get(k)
            if o:                                 # 같은 자리 여러 분류 = 결함 하나, 분류 쉼표, 사진 한 장(12-06)
                if p['cls'] and p['cls'] not in o['cls'].split(', '):
                    o['cls'] = f"{o['cls']}, {p['cls']}" if o['cls'] else p['cls']
                o['engr'] = o['engr'] or p['engr']
                continue
            pos = (p['x'], p['y']) if p['x'] is not None else None
            here[k] = _defect(wafer, (p['X'], p['Y']), pos, p['cls'], os.path.join(rel, n), 'Cam', f'{wafer}|{n}',
                              dict(X=p['X'], Y=p['Y'], x=p['x'], y=p['y']), engr=p['engr'])
        if here:
            defects += list(here.values())
            add_map(wafer, [os.path.dirname(rel), rel])
    return dict(kind='cam_rev' if defects else 'empty', eq='Cam', defects=defects, maps=maps, sig=sig, files=nfiles, bad=bad, pitch=None)


def _cam_scan(folder, rel, names, wafer):
    ini = _ini(os.path.join(folder, rel, names['productinfo.ini'])) if 'productinfo.ini' in names else {}
    try:
        xd, yd = float(ini['xdieindex']), float(ini['ydieindex'])
        cmin, rmax = int(float(ini['cmin'])), int(float(ini['rmax']))
    except (KeyError, ValueError) as exc:
        raise ValueError('ProductInfo.ini 의 XDieIndex, YDieIndex, cMin, rMax 를 읽지 못함') from exc
    rows = surface_rows(os.path.join(folder, rel, names['surface.flt']))
    out, same = [], {}
    for k, (x, y, did, recipe, rc) in enumerate(rows):
        col, row = math.floor(x / xd), math.floor(y / yd)
        o = same.get((x, y))
        if o:                                     # 위치가 완전히 같을 때만 결함 하나(2C)
            o['rec'] = f"{o['rec']}, {recipe}"
            continue
        d = _defect(wafer, (col - cmin, rmax - row), (x - col * xd, y - row * yd), str(rc), '', 'Cam', f'{wafer}|flt:{k}',
                    dict(X=col - cmin, Y=rmax - row, x=x - col * xd, y=y - row * yd, id=did), rec=str(recipe))
        same[(x, y)] = d
        out.append(d)
    return out, (xd, yd)


def _kla(folder, rel, n, here):
    path = os.path.join(folder, rel, n)
    k = klamap.parse(klamap.read_text(path))
    h = klamap.header(k)
    wafer = h['wafer'] or os.path.basename(rel) or os.path.splitext(n)[0]
    station = k['hdr'].get('InspectionStationID') or []
    tool = klamap._unq(station[-1]) if station else 'KLA'
    plan = h['plan']
    mx = min((p[0] for p in plan), default=0)
    my = min((p[1] for p in plan), default=0)
    low = {x.lower() for x in here}
    out = []
    for d in k['defects']:
        def num(c):
            v = klamap._num(d.get(c))
            return v if isinstance(v, (int, float)) else None
        xi, yi, xr, yr, did = num('XINDEX'), num('YINDEX'), num('XREL'), num('YREL'), num('DEFECTID')
        if xi is None or yi is None:
            continue
        img = d['image'] if d['IMAGECOUNT'] > 0 and d['image'] else ''
        photo = os.path.join(rel, img) if img and (img in here or img.lower() in low) else ''
        cn = num('CLASSNUMBER')
        cls = h['classes'].get(cn, str(cn) if cn is not None else '')
        pos = kla_to_cam(xr, yr) if xr is not None and yr is not None else None
        out.append(_defect(wafer, (int(xi) - mx, int(yi) - my), pos, cls, photo, tool, f'{wafer}|{n}|{did}',
                           dict(XINDEX=int(xi), YINDEX=int(yi), XREL=xr, YREL=yr, DEFECTID=did)))
    return dict(wafer=wafer, defects=out, plan={(p[0] - mx, p[1] - my) for p in plan}, mtime=os.path.getmtime(path),
                pitch=tuple(h['pitch']) if h['pitch'] and min(h['pitch']) > 0 else None)


# ---------------------------------------------------------------------------
#  3 Layer 매칭 + 보정 초점 (화면 시안 pairsOf, focus, farCls, classify 그대로)
# ---------------------------------------------------------------------------
def dist(a, b):
    return math.hypot(a[0] - b[0], a[1] - b[1])


def pairs_of(lo, up, wafers):
    """같은 Wafer, 같은 Die 의 (아래 결함 번호, 위 결함 번호, 위 − 아래). 위치 없음은 뺌. lo, up = 결함 목록."""
    by = {}
    for i, d in enumerate(lo):
        if d['pos'] is not None and d['w'] in wafers:
            by.setdefault((d['w'], d['die']), []).append(i)
    out = []
    for j, u in enumerate(up):
        if u['pos'] is None or u['w'] not in wafers:
            continue
        for i in by.get((u['w'], u['die']), ()):
            p = lo[i]['pos']
            out.append(dict(lo=i, up=j, w=u['w'], die=u['die'], d=(u['pos'][0] - p[0], u['pos'][1] - p[1])))
    return out


def _spot(x):
    return (x['w'], x['die'])        # 같은 위치(같은 Wafer, 같은 Die) 아래 결함 = 1개로 셈(P2)


def focus(R):
    """보정 초점: 25 µm 원 안 결함 자리가 가장 많은 매칭 → 50 µm 안 가운데 값 두 번. 없으면 None."""
    if not R:
        return None
    grid = {}
    for k, x in enumerate(R):
        grid.setdefault((math.floor(x['d'][0] / CIRC), math.floor(x['d'][1] / CIRC)), []).append(k)

    def near(c, r):
        gx, gy, n = math.floor(c[0] / CIRC), math.floor(c[1] / CIRC), math.ceil(r / CIRC)
        for i in range(gx - n, gx + n + 1):
            for j in range(gy - n, gy + n + 1):
                for k in grid.get((i, j), ()):
                    if dist(R[k]['d'], c) <= r:
                        yield R[k]
    best, bn = None, 0
    for a in R:
        n = len({_spot(b) for b in near(a['d'], CIRC)})
        if n > bn:
            bn, best = n, a['d']
    c = best
    for _ in range(2):
        m = list(near(c, INCL))
        if not m:
            break
        c = (median(b['d'][0] for b in m), median(b['d'][1] for b in m))
    m = list(near(c, INCL))
    return dict(c=c, spots=len({_spot(b) for b in m}), wafers=len({b['w'] for b in m}), defs=len({b['up'] for b in m}))


def enough(F):
    return bool(F) and F['spots'] >= MIN_DEF and F['wafers'] >= MIN_WAF


def far_cls(all_, cfg):
    """300 µm 안 매칭 없음(4B): Die 전체에서 모인 곳이 기준을 넘으면 자동 보정, 매칭 2개 이상 모였으면 알림 + 사진 매칭, 아니면 관통 없음."""
    F = focus(all_)
    if enough(F):
        return dict(st='auto', far=True, F=F, R=all_, all=all_)
    if F and F['spots'] >= 2:
        return dict(st='far', F=F, R=[], all=all_, Q=[x for x in all_ if dist(x['d'], F['c']) <= cfg['chk']])
    return dict(st='none', why=f"기본 값 {cfg['cand']:g} µm 안 매칭 없음", all=all_)


def classify(all_, cfg, map_diff=False):
    if map_diff:
        return dict(st='map', all=[])
    if not all_:
        return dict(st='none', why='같은 Die 에 위아래 결함 없음', all=all_)
    R = [x for x in all_ if math.hypot(*x['d']) <= cfg['cand']]
    if not R:
        return far_cls(all_, cfg)
    F = focus(R)
    if not enough(F):
        Q = [x for x in R if math.hypot(*x['d']) <= cfg['chk']]
        if Q:
            return dict(st='few', F=F, R=R, all=all_, Q=Q)
        return dict(st='none', why=f"관통 결함 부족, 기본 값 {cfg['chk']:g} µm 안 매칭 없음", all=all_)
    return dict(st='auto', F=F, R=R, all=all_)


def reason(C, cfg):
    """자동 보정 안 된 이유([?] 안 글, 12-08)."""
    F = C.get('F')
    if C['st'] == 'few':
        return f"보정 못 함: 관통 결함 {F['spots']}개, Wafer {F['wafers']}장 → 자동 보정 기준({MIN_DEF}개, Wafer {MIN_WAF}장) 미달"
    if C['st'] == 'far':
        return (f"기본 값과 많이 다름: 기본 값 {cfg['cand']:g} µm 안 매칭 없음. Die 전체에서 모인 곳(기본 값과 {math.hypot(*F['c']):,.0f} µm): "
                f"관통 결함 {F['spots']}개, Wafer {F['wafers']}장 → 자동 보정 기준({MIN_DEF}개, Wafer {MIN_WAF}장) 미달")
    return C.get('why', '')


# ---------------------------------------------------------------------------
#  4 사진 매칭 + 5 관통 판정
# ---------------------------------------------------------------------------
def pick_plan(v):
    """고른 매칭 v = [{lo, up, w, d}] → 보정 값. 보정 초점 범위(50 µm)로 묶어 많은 곳 하나(Wafer 관계없이, 12-09 넷째).

    {'mode': 'none'} | {'mode': 'one', 'corr', 'drop': [적은 쪽 매칭]} | {'mode': 'tie', 'tie': [곳마다 첫 매칭], 'groups': [곳마다 매칭 목록]}.
    """
    if not v:
        return dict(mode='none', corr=None)

    def mc(g):
        return (median(x['d'][0] for x in g), median(x['d'][1] for x in g))
    G = []
    for x in v:
        g = next((g for g in G if dist(x['d'], mc(g)) <= INCL), None)
        if g is None:
            G.append([x])
        else:
            g.append(x)
    G.sort(key=len, reverse=True)
    if len(G) > 1 and len(G[0]) == len(G[1]):
        top = [g for g in G if len(g) == len(G[0])]
        return dict(mode='tie', corr=None, tie=[g[0] for g in top], groups=top)
    return dict(mode='one', corr=mc(G[0]), drop=[x for g in G[1:] for x in g])


def judge(C, ups, corr, picks, cfg):
    """위 결함마다 (st, 아래 번호, 거리). picks = {아래 번호: 위 번호 | None(매칭 없음)}, 고른 매칭 = 늘 관통."""
    res = {j: ('p' if u['pos'] is None else 'a' if C['st'] == 'map' else 'n', None, None) for j, u in ups}
    if C['st'] == 'map':
        return res
    done, forced = set(), set()
    for lo, up in (picks or {}).items():
        done.add(lo)
        if up is not None and up in res:
            res[up] = ('t', lo, None)
            forced.add(up)
    if corr is not None:
        best, edge = {}, max(BORDER, cfg['judge'])
        for x in C['all']:
            if x['lo'] in done or x['up'] in forced:
                continue
            dd = dist(x['d'], corr)
            o = best.get(x['up'])
            if dd <= edge and (o is None or dd < o[1]):
                best[x['up']] = (x['lo'], dd)
        for j, (lo, dd) in best.items():
            res[j] = ('t' if dd <= cfg['judge'] else 'c', lo, dd)   # 관통, 판정 경계 = 확인 필요(4D)
        return res
    Q = C.get('Q') if C['st'] != 'far' else None
    for x in Q or ():
        if x['lo'] in done:
            continue
        st, _, od = res[x['up']]
        h = math.hypot(*x['d'])
        if st == 'n' or (st == 'c' and h < od):
            res[x['up']] = ('c', x['lo'], h)
    return res


def chains(layers, links):
    """관통 사슬(5B, 5C). layers = 차례대로 Layer key, links = {(Layer, 위 번호): (아래 Layer, 아래 번호, 점선)}.

    → [{w, die, root: (Layer, 번호), steps: [{layer, defects: [번호], dashed}]}], 두 Layer 이상만.
    """
    ups = {}
    for (L, j), (Ll, i, dashed) in links.items():
        ups.setdefault((Ll, i), []).append((L, j, dashed))
    roots = {(Ll, i) for (Ll, i, _) in links.values()} - set(links)
    out = []
    for root in sorted(roots, key=lambda r: (layers.index(r[0]), r[1])):
        steps, frontier = [dict(layer=root[0], defects=[root[1]], dashed=False)], [root]
        while frontier:
            nxt, dashed = [], False
            for node in frontier:
                for L, j, d in ups.get(node, ()):
                    nxt.append((L, j))
                    dashed = dashed or d
            if not nxt:
                break
            by = {}
            for L, j in nxt:
                by.setdefault(L, []).append(j)
            for L in sorted(by, key=layers.index):
                steps.append(dict(layer=L, defects=sorted(by[L]), dashed=dashed))
            frontier = nxt
        out.append(dict(root=root, steps=steps))
    return out


def _tool(defs, w=None):
    c = {}
    for d in defs:
        if w is None or d['w'] == w:
            c[d['tool']] = c.get(d['tool'], 0) + 1
    return max(c, key=lambda k: (c[k], k)) if c else None


def pair_id(lo, up, lt, ut):
    return f'{lo}|{up}|{lt}|{ut}'


def status(C, applied, picked):
    if C['st'] == 'map':
        return 'map', '맵이 다름'
    if applied and C['st'] in ('few', 'far'):
        return ('conf', '사진 매칭 보정') if picked else ('none', '관통 없음')
    if C['st'] == 'auto':
        return 'auto', '자동 보정'
    if C['st'] in ('few', 'far'):
        return 'chk', '확인 필요'
    return 'none', '관통 없음'


def analyze(layers, cfg, picks=None):
    """Lot 하나 판정. layers = [{key, defects, maps}](아래 → 위, 결함 목록이 있는 Layer 만 = 자료 없는 Layer 는 건너뜀, 5B).

    picks = {Layer 매칭 id: {아래 결함 key: 위 결함 key | None}}(사람이 고른 사진 매칭, 6D 로 기억).
    → {pairs: [...], res: {Layer: {번호: (st, 아래 번호, 거리)}}, base: {Layer: {Wafer: (x, y)}}, chains: [...]}
    base = 맨 아래 Layer 기준까지 더한 보정 값(3A: 보정 값 없는 Layer 매칭 = 0 더함).
    """
    cfg, picks = check_cfg(cfg), picks or {}
    keys = [L['key'] for L in layers]
    res = {L['key']: {} for L in layers}
    base = {keys[0]: {}} if keys else {}
    out, links = [], {}
    for k in range(len(layers) - 1):
        lo, up = layers[k], layers[k + 1]
        lmain = _tool(lo['defects'])
        groups = {}
        for w in sorted({d['w'] for d in up['defects']}):
            groups.setdefault((_tool(lo['defects'], w) or lmain or '-', _tool(up['defects'], w)), []).append(w)
        base[up['key']] = {}
        lkey = {d['key']: i for i, d in enumerate(lo['defects'])}
        ukey = {d['key']: j for j, d in enumerate(up['defects'])}
        for (lt, ut), wl in sorted(groups.items()):
            ws = set(wl)
            pid = pair_id(lo['key'], up['key'], lt, ut)
            mdiff = any(w in lo['maps'] and w in up['maps'] and lo['maps'][w] != up['maps'][w] for w in ws)
            C = classify(pairs_of(lo['defects'], up['defects'], ws), cfg, mdiff)
            got = picks.get(pid)
            applied = got is not None and C['st'] != 'map'
            pk = {}
            for lk, uk in (got or {}).items():
                if lk in lkey and (uk is None or uk in ukey) and lo['defects'][lkey[lk]]['w'] in ws:
                    pk[lkey[lk]] = ukey[uk] if uk is not None else None
            corr, mode = None, None
            if C['st'] == 'auto':
                corr, mode = C['F']['c'], 'auto'
            elif applied and C['st'] in ('few', 'far'):
                v = [dict(lo=i, up=j, w=lo['defects'][i]['w'], d=_d(lo['defects'][i], up['defects'][j])) for i, j in pk.items() if j is not None]
                plan = pick_plan(v)
                mode = plan['mode']
                if mode == 'one':
                    corr = plan['corr']
                    for x in plan['drop']:
                        pk[x['lo']] = None
            ups = [(j, u) for j, u in enumerate(up['defects']) if u['w'] in ws]
            R = judge(C, ups, corr, pk if applied else None, cfg)
            res[up['key']].update(R)
            for w in ws:
                b = base[lo['key']].get(w, (0.0, 0.0))
                base[up['key']][w] = (b[0] + corr[0], b[1] + corr[1]) if corr is not None else b
            for j, (st, i, _) in R.items():
                if st in ('t', 'c') and i is not None:
                    links[(up['key'], j)] = (lo['key'], i, st == 'c')
            spot = corr if corr is not None else C['F']['c'] if C['st'] == 'far' else (0.0, 0.0)
            if not applied and C['st'] in ('few', 'far'):
                los = sorted({x['lo'] for x in C['Q']})
            else:
                los = sorted({i for st, i, _ in R.values() if st == 'c' and i is not None})
            cards = [dict(lo=i, cands=_cands(lo['defects'][i], up['defects'], ws, spot, cfg)) for i in los]
            cnt = {'N': len(ups), 't': 0, 'c': 0, 'p': 0, 'a': 0, 'n': 0}
            for st, _, _ in R.values():
                cnt[st] += 1
            sk, st_txt = status(C, applied, any(j is not None for j in pk.values()))
            F = C.get('F')
            out.append(dict(id=pid, lo=lo['key'], up=up['key'], loTool=lt, upTool=ut, wafers=sorted(ws), st=C['st'], far=bool(C.get('far')),
                            status=sk, text=st_txt, why=reason(C, cfg) if C['st'] in ('few', 'far', 'none') else '',
                            F=dict(c=list(F['c']), spots=F['spots'], wafers=F['wafers'], defs=F['defs']) if F else None,
                            corr=list(corr) if corr is not None else None, mode=mode, applied=applied,
                            picks={lo['defects'][i]['key']: (up['defects'][j]['key'] if j is not None else None) for i, j in pk.items()},
                            spot=list(spot), cards=cards, count=cnt, need=bool(cards) and (cnt['c'] > 0 or not applied)))
    return dict(pairs=out, res=res, base=base, chains=chains(keys, links), cfg=cfg)


def _d(lo, up):
    return (up['pos'][0] - lo['pos'][0], up['pos'][1] - lo['pos'][1])


def _cands(lo, ups, ws, spot, cfg):
    """사진 매칭 창 후보: 같은 Wafer, 같은 Die 위 결함 중 예상 자리에서 수동 보정시 사진 매칭 후보 범위 안, 가까운 순(4C)."""
    if lo['pos'] is None:
        return []
    out = []
    for j, u in enumerate(ups):
        if u['w'] == lo['w'] and u['die'] == lo['die'] and u['pos'] is not None and u['w'] in ws:
            dd = dist(_d(lo, u), spot)
            if dd <= cfg['chk']:
                out.append((dd, j))
    return [[j, round(dd, 1)] for dd, j in sorted(out)]


def plan_preview(layers, pid, picks):
    """사진 매칭 창 [확인] 전: 고른 매칭(키) → pick_plan 결과(mode, corr, tie = 곳마다 아래 key 목록, drop = 아래 key 목록)."""
    lo_key, up_key = pid.split('|')[:2]
    L = {x['key']: x for x in layers}
    if lo_key not in L or up_key not in L:
        raise ValueError('Layer 매칭을 찾지 못했습니다')
    lo, up = L[lo_key]['defects'], L[up_key]['defects']
    lk = {d['key']: i for i, d in enumerate(lo)}
    uk = {d['key']: j for j, d in enumerate(up)}
    v = []
    for a, b in (picks or {}).items():
        if a in lk and b is not None and b in uk and lo[lk[a]]['pos'] is not None and up[uk[b]]['pos'] is not None:
            v.append(dict(lo=lk[a], up=uk[b], w=lo[lk[a]]['w'], d=_d(lo[lk[a]], up[uk[b]])))
    p = pick_plan(v)
    keyed = dict(mode=p['mode'], corr=list(p['corr']) if p.get('corr') else None, n=len(v))
    if p['mode'] == 'tie':
        keyed['tie'] = [[lo[x['lo']]['key'] for x in g] for g in p['groups']]
    if p['mode'] == 'one':
        keyed['drop'] = [lo[x['lo']]['key'] for x in p['drop']]
    return keyed


def check_cfg(cfg):
    out = dict(CFG0)
    for k in CFG0:
        if cfg and k in cfg:
            v = cfg[k]
            if not isinstance(v, (int, float)) or isinstance(v, bool) or not (CFG_LIMIT[0] <= v <= CFG_LIMIT[1]):
                raise ValueError(f'판정 설정 {k} = {CFG_LIMIT[0]:g} ~ {CFG_LIMIT[1]:g} µm')
            out[k] = float(v)
    return out


__all__ = ['CFG0', 'MSG', 'STAGES', 'lot_folders', 'default_choice', 'camtek_photo', 'read_layer', 'pairs_of', 'focus', 'enough',
           'far_cls', 'classify', 'reason', 'pick_plan', 'judge', 'chains', 'check_cfg', 'kla_to_cam', 'cam_to_kla', 'analyze',
           'plan_preview']
