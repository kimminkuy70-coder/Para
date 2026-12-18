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

from . import colorgray, klamap, manreclassify, wafermap
from .desktop_tb500 import ORDER, PROC, STAGES, is_star, kind_of, stage_of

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
# Camtek 스캔 Color 사진 이름 = '{FaultX}.{FaultY}.c.{…}.jpeg'(rev6 CNAME_RE), Color 정보 파일, 이어 붙이는 거리(rev6 CTOL)
CNAME = re.compile(r'^(-?\d+(?:\.\d+)?)\.(-?\d+(?:\.\d+)?)\.c\.[^\\/]*\.(?:jpe?g|png|bmp)$', re.I)
COLOR_INFO = 'colorimagegrabinginfo.ini'
CTOL = 5.0
PIX0 = 0.7708                      # Camtek 스캔 크기 픽셀 µm(RecipesInfo.ini 가 없을 때, rev6 기본)
# 흑백 프레임(Color 사진 없는 결함, 소유자 12-18 = Camtek Wafer Map 과 같이 Gray Crop 으로 봄): 프레임 목록, rev6 GEO_W, GEO_H, GEO_PIX, cgCropSize 기본 Color 크기, 픽셀
GRAY_LIST = 'scanresultimagelist.txt'
GEO0 = (3168, 1024, 0.7698455822)
COLOR0 = (1380, 1036, 0.4674)
FLIP = {'FS UBM'}                  # 뒤집어 스캔한 Layer = Notch 아래 기준 좌우 반전해 봄(12-10 넷째 8, 장비 값 raw 는 그대로)
KLA_HEAD = 256 * 1024              # 둘러보기 = KLARF 머리(DefectList 앞)만 읽음
HEAD_WAFER = re.compile(rb'WaferID\s+"([^"]*)"')
HEAD_SLOT = re.compile(rb'(?:^|[;\s])Slot\s+(\d+)')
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


def kla_to_cam(xrel, yrel, k2c=None):
    kx, ky = k2c if k2c is not None else KLA_TO_CAM
    return (xrel + kx, ky - yrel)


def cam_to_kla(x, y, k2c=None):
    kx, ky = k2c if k2c is not None else KLA_TO_CAM
    return (x - kx, ky - y)


def map_read_detail(path):
    """맵 {Wafer}.txt -> (Die 칸 {(X, Y)}, all_good, bad_bins {'X,Y': code}, meta). 못 읽으면 None."""
    try:
        m = wafermap.parse_txt(path)
    except (OSError, ValueError):
        return None
    rows, n = m['rows'], m['row_count']
    if not rows or not n:
        return None
    meta = m.get('meta') or {}
    good = (meta.get('BCEQU') or '000').strip() or '000'
    dies, bad_bins = set(), {}
    for r, row in enumerate(rows):
        y = n - 1 - r
        for c, t in enumerate(row):
            if t == '___':
                continue
            dies.add((c, y))
            if t != good:
                bad_bins[f'{c},{y}'] = t
    return dies, bool(dies) and not bad_bins, bad_bins, meta


def map_read(path):
    """맵 {Wafer}.txt -> (Die 칸 {(X, Y)}(왼쪽 0, 아래 0, `___` = Die 없음), all_good). 못 읽으면 None."""
    r = map_read_detail(path)
    return None if r is None else (r[0], r[1])


def map_dies(path):
    r = map_read(path)
    return None if r is None else r[0]


def _y100_maps(folder, tree, dirs, skip):
    """dirs 안 유효한 맵 {Wafer}.txt -> {Wafer: (상대 폴더, 이름, Die 칸, all_good, bad_bins, meta)}. skip = 사진/KLARF가 있는 Wafer."""
    out = {}
    for rel in sorted(dirs):
        for n, _, _ in tree.get(rel, ()):
            w = n[:-4]
            if not n.lower().endswith('.txt') or not w or w in skip or w in out:
                continue
            r = map_read_detail(os.path.join(folder, rel, n))
            if r and r[0]:
                out[w] = (rel, n, r[0], r[1], r[2], r[3])
    return out


def _add_y100(folder, tree, wafer_dirs, wafers):
    """사진/KLARF 없이 유효한 .txt 맵만 있는 Wafer = wafer map만 존재(자료 없음과 다름).
    wafers 에 더함, Slot 차례 = 맵 파일이 생긴 시각. -> 더한 수."""
    got = _y100_maps(folder, tree, _map_dirs(tree, wafer_dirs), set(wafers))
    for w, (rel, n, _, all_good, bad_bins, _meta) in got.items():
        wafers[w] = dict(slot=None, born=_born(os.path.join(folder, rel, n)), y100=True, all_good=all_good, bad_bins=bad_bins)
    return len(got)


def _map_dirs(tree, wafer_dirs):
    """리뷰 맵을 찾는 폴더 = Wafer 폴더(사진, KLARF)의 위 폴더(Layer 폴더), Wafer 폴더가 없으면 넣은 폴더와 바로 아래 폴더."""
    if wafer_dirs:
        return {os.path.dirname(r) for r in wafer_dirs}
    return {r for r in tree if os.sep not in r}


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
    """Surface.flt → [(x, y, id, recipe, reclassify, area, BlobBreadth, BlobLength, BoxWidth, BoxHeight)]
    (rev6 FLT_FIELDS: x@8, y@16, id@40, recipe@62, reclassify@0, BoxWidth@64, BoxHeight@72, area@80, BlobBreadth@88, BlobLength@96, 크기 = 픽셀)."""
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
        bw, bh, area, wd, ln = struct.unpack_from('<ddddd', b, o + 64)
        out.append((x, y, did, b[o + 62], rc, area, wd, ln, bw, bh))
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


def _born(path):
    """폴더가 생긴 시각(Windows = 만든 시각, 그 밖 = 바뀐 시각). Camtek 만인 Lot 의 Slot 차례(12-10 넷째 4)."""
    try:
        st = os.stat(path)
    except OSError:
        return math.inf
    return getattr(st, 'st_birthtime', None) or st.st_ctime


_HEAD_STATION = re.compile(rb'(?im)^\s*InspectionStationID\s+([^\r\n;]+);')


def _parse_station(raw_bytes: bytes) -> str:
    m = _HEAD_STATION.search(raw_bytes)
    if not m:
        return ''
    toks = [t.strip().strip('"').strip("'") for t in m.group(1).decode('latin-1', 'replace').split()]
    toks = [t for t in toks if t]
    return toks[-1] if toks else ''


def kla_head_detail(path):
    """KLARF 머리만 -> (WaferID, Slot | None, Station). 결함 목록은 읽지 않음."""
    with open(path, 'rb') as f:
        b = f.read(KLA_HEAD)
    end = b.find(b'DefectList')
    b = b[:end] if end >= 0 else b
    w, sl = HEAD_WAFER.search(b), HEAD_SLOT.search(b)
    return (w.group(1).decode('latin-1').strip() if w else ''), (int(sl.group(1)) if sl else None), _parse_station(b)


def kla_head(path):
    """KLARF 머리만 -> (WaferID, Slot | None). 결함 목록은 읽지 않음."""
    w, sl, _ = kla_head_detail(path)
    return w, sl


def _klarfs(folder, tree, bad=None):
    out = []
    for rel, fs in sorted(tree.items()):
        for n, _, _ in fs:
            if os.path.splitext(n)[1].lower() in klamap.SKIP_EXT or n.lower().endswith('.txt'):
                continue
            v = klamap.sniff(os.path.join(folder, rel, n))
            if v == '1.2':
                out.append((rel, n))
            elif v == '1.8' and bad is not None:
                bad.append(dict(path=os.path.join(rel, n), why='KLARF 1.8 (읽지 못함)'))
    return out


def survey(folder, cancel=None):
    """1 단계 둘러보기(파일 이름 + KLARF 머리만): {eq KLA | Camtek | '', sk scan | review | '', wafers {Wafer: {slot, born}}, at, files, tree, sig}.

    KLA = .001 이면 스캔(.pass 가 같이 있어도 scan), 그 외 .pass/Wafer폴더면 리뷰. Camtek 스캔 = Surface.flt, Camtek 리뷰 = 사진 이름/.txt.
    """
    tree = _walk(folder, cancel)
    low = {rel: {n.lower() for n, _, _ in fs} for rel, fs in tree.items()}
    wafers, eq, sk = {}, '', ''

    def add(w, rel, slot=None, station=''):
        if w and w not in wafers:
            wafers[w] = dict(slot=slot, born=_born(os.path.join(folder, rel)), rel=rel, station=station or '')
        elif w and station and not wafers[w].get('station'):
            wafers[w]['station'] = station

    scan = sorted(rel for rel, names in low.items() if 'surface.flt' in names)
    if scan:
        eq, sk = 'Camtek', 'scan'
        for rel in scan:
            add(os.path.basename(rel) or os.path.basename(os.path.normpath(folder)), rel)
    else:
        klarfs = _klarfs(folder, tree)
        if klarfs:
            eq = 'KLA'
            has_org = any(n.lower().endswith('.001') for _, n in klarfs)
            has_pass = any(n.endswith('.pass') for names in low.values() for n in names)
            sk = 'scan' if has_org else ('review' if has_pass else 'scan')
            for rel, n in klarfs:
                try:
                    w, sl, stn = kla_head_detail(os.path.join(folder, rel, n))
                except OSError:
                    continue
                add(w or os.path.basename(rel) or os.path.splitext(n)[0], rel, sl, stn)
            for w, (rel, n, _, all_good, bad_bins, _meta) in _y100_maps(folder, tree, _map_dirs(tree, [r for r, _ in klarfs]), set()).items():
                x = wafers.get(w)
                if x is None:
                    wafers[w] = dict(slot=None, born=_born(os.path.join(folder, rel, n)), y100=True, all_good=all_good, bad_bins=bad_bins)
                elif not any(q.endswith(IMAGE_EXT) for q in low.get(x['rel'], ())):
                    x['y100'] = True
                    x['all_good'] = all_good
                    x['bad_bins'] = bad_bins
        else:
            for rel, fs in sorted(tree.items()):
                w = os.path.basename(rel)
                if w and any(n.lower().endswith(IMAGE_EXT) and camtek_photo(n, w) for n, _, _ in fs):
                    eq, sk = 'Camtek', 'review'
                    add(w, rel)
            if _add_y100(folder, tree, [wafers[x]['rel'] for x in wafers], wafers):
                eq, sk = 'Camtek', 'review'
    at = max((t for fs in tree.values() for _, _, t in fs), default=0)
    return dict(eq=eq, sk=sk, wafers=wafers, at=at / 1e9 if at else None, files=sum(len(v) for v in tree.values()), tree=tree, sig=signature(tree))


def slot_order(seqs):
    """차례 여러 개(Layer 마다 Wafer 폴더 생성 차례, 빠진 Wafer 있음) → 하나로 합친 차례(시안 slotOrder)."""
    ids = list(dict.fromkeys(x for q in seqs for x in q))
    pre, pos = {i: set() for i in ids}, {i: math.inf for i in ids}
    for q in seqs:
        for k, i in enumerate(q):
            if k:
                pre[i].add(q[k - 1])
            pos[i] = min(pos[i], k)
    out, done = [], set()
    while len(out) < len(ids):
        ok = sorted((i for i in ids if i not in done and pre[i] <= done), key=lambda i: pos[i])
        c = ok[0] if ok else next(i for i in ids if i not in done)
        out.append(c)
        done.add(c)
    return out


def _edit_le_1(a: str, b: str) -> bool:
    if a == b:
        return True
    la, lb = len(a), len(b)
    if abs(la - lb) > 1:
        return False
    if la == lb:
        return sum(1 for x, y in zip(a, b) if x != y) <= 1
    if la > lb:
        a, b = b, a
        la, lb = lb, la
    i = j = diff = 0
    while i < la and j < lb:
        if a[i] == b[j]:
            i += 1
            j += 1
        else:
            diff += 1
            if diff > 1:
                return False
            j += 1
    return True


def _ocr_similar(a: str, b: str) -> bool:
    if a == b or len(a) < 6 or len(b) < 6:
        return False
    if a in b or b in a:
        return True
    return _edit_le_1(a, b)


def merge_ocr_wafers(surveys):
    """같은 Slot 에 OCR 단축/오인식(길이 6자 이상, 부분문자열 또는 편집거리 <= 1) Wafer ID 를 대표 ID 로 통합.
    -> (remap {별칭: 대표}, merged_info [{'from', 'to', 'slot'}]).
    """
    freq = {}
    by_slot = {}
    for v in surveys:
        for w, x in (v.get('wafers') or {}).items():
            freq[w] = freq.get(w, 0) + 1
            sl = x.get('slot')
            if v.get('eq') == 'KLA' and sl is not None:
                by_slot.setdefault(sl, []).append(w)
    remap, info = {}, []
    for sl in sorted(by_slot):
        ids = list(dict.fromkeys(by_slot[sl]))
        if len(ids) < 2:
            continue
        ids.sort(key=lambda w: (-len(w), -freq.get(w, 0), w))
        canon = ids[0]
        for w in ids[1:]:
            if _ocr_similar(w, canon):
                remap[w] = canon
                info.append({'from': w, 'to': canon, 'slot': sl})
    return remap, info


def slots_of(surveys):
    """Wafer → Slot(12-10 넷째 4): KLA = KLARF Slot(OCR 단축 ID 통합 포함), Lot 이 모두 Camtek = 폴더 생성 차례.
    → ({Wafer: Slot | None}, 'kla' | 'born')."""
    if any(v['eq'] == 'KLA' for v in surveys):
        remap, _ = merge_ocr_wafers(surveys)
        out = {}
        for v in surveys:
            for w, x in v['wafers'].items():
                cw = remap.get(w, w)
                if v['eq'] == 'KLA' and x['slot'] is not None and out.get(cw) is None:
                    out[cw] = x['slot']
                if cw != w and x['slot'] is not None and out.get(w) is None:
                    out[w] = x['slot']
                out.setdefault(cw, None)
                out.setdefault(w, out.get(cw))
        return out, 'kla'
    seqs = [sorted(v['wafers'], key=lambda w: (v['wafers'][w]['born'], w)) for v in surveys if v['wafers']]
    return {w: 25 - i if i < 25 else None for i, w in enumerate(slot_order(seqs))}, 'born'


PROC_NO = re.compile(r'(?<!\d)(6\d{3})(?!\d)')
CORE = re.compile(r'RDL|PIDS|PI|FS', re.I)
KLA_TAIL = 16 * 1024


def evidence(name, p=0):
    """폴더 이름의 Layer 근거(시안 ev): [{lab, p, tok, to, t}] 이름 차례. to = Layer, None = 표시만(종류, ★). 이름만 봄."""
    out = []
    for s in STAGES:
        for rx in s['keys']:
            for m in rx.finditer(name):
                tok, i = m.group(0), m.start()
                c = CORE.search(tok)
                if c:
                    tok, i = tok[c.start():], i + c.start()
                out.append((i, dict(lab='폴더 이름', p=p, tok=tok, to=s['key'])))   # 겹친 표기(FS UBM, FS) = 앞, 긴 것 하나
    for m in PROC_NO.finditer(name):
        if m.group(1) in PROC:
            out.append((m.start(), dict(lab='공정번호', p=p, tok=m.group(1), to=PROC[m.group(1)]['key'])))
    head, k = name.split('(')[0], kind_of(name)
    if k != 'base':
        tok = {'rereview': '재리뷰', 'rescan': '재스캔'}.get(k) or re.search('skip', head, re.I).group(0)
        out.append((head.find(tok), dict(lab='종류', p=p, tok=tok, to=None, t='note')))
    if is_star(name):
        out.append((name.find('★'), dict(lab='★', p=p, tok='★', to=None, t='note')))
    seen, ev, end = set(), [], -1
    for i, e in sorted(out, key=lambda x: (x[0], -len(x[1]['tok']))):
        if i >= end and (e['tok'], e['to']) not in seen:
            seen.add((e['tok'], e['to']))
            ev.append(e)
            end = i + len(e['tok'])
    return ev


def layer_guess(name, ev):
    """(auto Layer, conf sure | check | none | ex, ex 까닭): 근거가 가장 많은 Layer(같으면 앞), ★, Skip = 자동 제외(시안)."""
    to = [e['to'] for e in ev if e['to']]
    best = max(dict.fromkeys(to), key=to.count) if to else ''
    ex = '★ 폴더 = 리뷰 대상 아님' if is_star(name) else 'Skip 폴더' if kind_of(name) == 'skip' else ''
    return best, 'ex' if ex else 'none' if not best else 'check' if len(set(to)) > 1 else 'sure', ex


def _kla_count(path):
    """KLARF 끝 SummaryList 의 NDEFECT(결함 목록은 읽지 않음). 못 찾으면 None."""
    with open(path, 'rb') as f:
        f.seek(0, os.SEEK_END)
        f.seek(max(0, f.tell() - KLA_TAIL))
        b = f.read().decode('latin-1')
    spec, i = re.search(r'SummarySpec\s+\d+\s+([^;]*);', b), b.find('SummaryList')
    if not spec or i < 0:
        return None
    cols, vals = spec.group(1).split(), b[i + 11:].split(';')[0].split()
    return int(vals[cols.index('NDEFECT')]) if 'NDEFECT' in cols and len(vals) > cols.index('NDEFECT') and vals[cols.index('NDEFECT')].isdigit() else None


def defect_count(folder, v):
    """1 단계 마우스 정보 창 '결함 n'(스캔) 또는 '사진 n'(리뷰): 파일 이름, 크기, KLARF 끝만. 모르면 None."""
    tree = v.get('tree') or {}
    if v['sk'] != 'scan':
        return sum(1 for fs in tree.values() for n, _, _ in fs if n.lower().endswith(IMAGE_EXT))
    if v['eq'] == 'Camtek':     # shortcut: Surface.flt 크기 ÷ 레코드 크기(152, 나누어지지 않으면 136), 머리말 있는 판이면 다시 볼 것
        return sum(z // (FLT_REC[0] if z % FLT_REC[0] == 0 or z % FLT_REC[1] else FLT_REC[1]) for fs in tree.values() for n, z, _ in fs if n.lower() == 'surface.flt')
    n = 0
    for rel, name in _klarfs(folder, tree):
        try:
            c = _kla_count(os.path.join(folder, rel, name))
        except OSError:
            c = None
        if c is None:
            return None
        n += c
    return n


def result_folders(root):
    """넣은 폴더 → [(경로, rel)]: 바로 아래 폴더에 Layer 표기가 있으면 Lot 폴더 = 바로 아래 폴더마다(rel = [이름]), 아니면 그 폴더 하나(rel = [])."""
    kids = lot_folders(root)
    if any(f['layer'] for f in kids):
        return True, [(os.path.join(root, f['name']), [f['name']]) for f in kids]
    return False, [(root, [])]


def _defect(w, die, pos, cls, photo, tool, key, raw, rec=None, engr=False):
    return dict(w=w, die=die, pos=pos, cls=cls, photo=photo, tool=tool, key=key, raw=raw, rec=rec, engr=engr)


def read_layer(folder, cancel=None, tree=None, flip=False, pitch_fallback=None, k2c=None, profile=None, wafer_remap=None):
    """Layer 폴더 하나 -> {kind, eq, defects, excluded, maps, sig, files, bad, pitch, flip, y100, bad_bins, stations}.
    flip = 좌우 반전해 봄(FS UBM): Die X = 맵 가로 범위 안에서 반전, Die 안 x = Die 크기 - x, raw 그대로.
    """
    out = _read(folder, cancel, tree, k2c=k2c, profile=profile)
    if wafer_remap:
        for d in out['defects']:
            d['w'] = wafer_remap.get(d['w'], d['w'])
        new_maps, new_y1, new_ag, new_bb, new_st = {}, set(), set(), {}, {}
        for w, m in out.get('maps', {}).items():
            cw = wafer_remap.get(w, w)
            new_maps[cw] = new_maps.get(cw) or m
        for w in out.get('y100', set()):
            new_y1.add(wafer_remap.get(w, w))
        for w in out.get('all_good', set()):
            new_ag.add(wafer_remap.get(w, w))
        for w, bb in out.get('bad_bins', {}).items():
            cw = wafer_remap.get(w, w)
            new_bb.setdefault(cw, {}).update(bb)
        for w, st in out.get('stations', {}).items():
            cw = wafer_remap.get(w, w)
            if st and cw not in new_st:
                new_st[cw] = st
        out['maps'], out['y100'], out['all_good'], out['bad_bins'], out['stations'] = new_maps, new_y1, new_ag, new_bb, new_st

    out['y100'] = sorted(out.get('y100', set()) - {d['w'] for d in out['defects']})
    if pitch_fallback:
        out['pitch_fallback'] = tuple(pitch_fallback)
    for n, d in enumerate(out['defects'], 1):
        d['row'] = n
    out['flip'] = bool(flip)
    if flip:
        _mirror(out, k2c=k2c)
    out['excluded'] = [d for d in out['defects'] if not d['photo']]
    out['defects'] = [d for d in out['defects'] if d['photo']]
    photo_dies = {(d['w'], d['die']) for d in out['defects'] if d['die'] is not None}
    for w in list(out.get('bad_bins', ())):
        bb = out['bad_bins'][w]
        for k in list(bb):
            ps = k.split(',')
            if len(ps) == 2 and (w, (int(ps[0]), int(ps[1]))) in photo_dies:
                del bb[k]
        if not bb:
            del out['bad_bins'][w]
    return out


def _mirror(L, k2c=None):
    """Notch 아래 기준 세로 줄로 좌우 반전: 맵 가로 범위 가운데, Die 안 x = Die 크기 - x."""
    xs = [x for m in L['maps'].values() for x, _ in m] or [d['die'][0] for d in L['defects']]
    if not xs:
        return
    s = min(xs) + max(xs)
    L['maps'] = {w: {(s - x, y) for x, y in m} for w, m in L['maps'].items()}
    if L.get('bad_bins'):
        mir_bb = {}
        for w, bb in L['bad_bins'].items():
            nb = {}
            for k, code in bb.items():
                ps = k.split(',')
                nb[f'{s - int(ps[0])},{ps[1]}'] = code
            mir_bb[w] = nb
        L['bad_bins'] = mir_bb
    eff_pitch = L['pitch'] or L.get('pitch_fallback') or L.get('txt_pitch')
    # 실제 pitch(이 Layer, 다른 Layer, 디바이스 설정) 없이 반전 = 맵 Die 크기 또는 반전 못 함 → 화면이 디바이스 설정을 권함(소유자 12-18)
    L['flip_guess'] = not (L['pitch'] or L.get('pitch_fallback')) and any(d['pos'] for d in L['defects'])
    if eff_pitch is None and any(d['pos'] for d in L['defects']):
        L['bad'].append(dict(path='', why='Die 크기를 몰라 Die 안 좌표는 반전 못 함 (Die 번호만 반전)'))
    for d in L['defects']:
        d['raw0'] = (d['die'], d['pos'])
        d['die'] = (s - d['die'][0], d['die'][1])
        if d['pos'] is not None and eff_pitch:
            if L['eq'] == 'KLA':
                if d.get('mirrored') == 'YES':
                    continue
                d['pos'] = kla_to_cam(eff_pitch[0] - d['raw']['XREL'], d['raw']['YREL'], k2c)
            else:
                d['pos'] = (eff_pitch[0] - d['pos'][0], d['pos'][1])


def _under(r, q):
    return q == '' or r == q or r.startswith(q + os.sep)


def _txt_pitch_of(meta):
    if not meta:
        return None
    dutms = str(meta.get('DUTMS') or '').strip().lower()
    for kx, ky in (('XDIES', 'YDIES'), ('DIEPITCHX', 'DIEPITCHY'), ('DIESIZEX', 'DIESIZEY')):
        vx_s, vy_s = str(meta.get(kx) or '').strip(), str(meta.get(ky) or '').strip()
        if vx_s and vy_s:
            try:
                vx, vy = float(vx_s), float(vy_s)
            except ValueError:
                continue
            if dutms == 'mm' or (0 < vx < 500 and 0 < vy < 500):
                vx *= 1000.0
                vy *= 1000.0
            if vx > 0 and vy > 0:
                return (vx, vy)
    return None


def _dieloc_cells(folder, rel, names, xd, yd, ox=0.0, oy=0.0):
    dn = names.get('s_dielocation.dat')
    if not dn:
        return None
    p = os.path.join(folder, rel, dn)
    try:
        with open(p, 'rb') as f:
            buf = f.read(MAX_FLT)
    except OSError:
        return None
    md_name = names.get('s_dielocation.dat.md')
    rec, o_x, o_y = 128, 8, 16
    if md_name:
        try:
            with open(os.path.join(folder, rel, md_name), 'rb') as mf:
                md_txt = mf.read(65536).decode('utf-8', 'replace')
            rm = re.search(r'RecordSize[^>]*\bSize="(\d+)"', md_txt)
            if rm:
                rec = max(16, int(rm.group(1)))
            for tag in re.finditer(r'<Field\b[^>]*>', md_txt):
                chunk = tag.group(0)
                nm = re.search(r'\bName="([^"]+)"', chunk)
                of = re.search(r'\bOffset="(\d+)"', chunk)
                if nm and of:
                    if nm.group(1) == 'x':
                        o_x = int(of.group(1))
                    elif nm.group(1) == 'y':
                        o_y = int(of.group(1))
        except OSError:
            pass
    if not buf or rec <= 0 or len(buf) % rec != 0 or o_x + 8 > rec or o_y + 8 > rec:
        return None
    cells = set()
    for i in range(len(buf) // rec):
        base = i * rec
        x = struct.unpack_from('<d', buf, base + o_x)[0]
        y = struct.unpack_from('<d', buf, base + o_y)[0]
        if math.isfinite(x) and math.isfinite(y):
            cells.add((math.floor((x - ox) / xd), math.floor((y - oy) / yd)))
    return cells or None


def _dielut_cells(folder, rel, names):
    dn = names.get('dielut.dat')
    if not dn:
        return None
    try:
        with open(os.path.join(folder, rel, dn), 'rb') as f:
            txt = f.read(2_000_000).decode('utf-8', 'replace')
    except OSError:
        return None
    cells = set()
    for tag in re.finditer(r'<DieLutData\b[^>]*>', txt):
        chunk = tag.group(0)
        cm = re.search(r'\bCol="(-?\d+)"', chunk)
        rm = re.search(r'\bRow="(-?\d+)"', chunk)
        if cm and rm:
            cells.add((int(cm.group(1)), int(rm.group(1))))
    return cells or None


def _read(folder, cancel=None, tree=None, k2c=None, profile=None):
    tree = tree if tree is not None else _walk(folder, cancel)
    sig = signature(tree)
    nfiles = sum(len(v) for v in tree.values())
    low = {rel: {n.lower(): n for n, _, _ in fs} for rel, fs in tree.items()}
    bad, defects, maps, pitch, y100 = [], [], {}, None, set()
    all_good, bad_bins, stations, txt_pitch = set(), {}, {}, None
    ini_cache = {}

    def add_map(wafer, rel_dirs):
        nonlocal txt_pitch
        for rel in rel_dirs:
            n = low.get(rel, {}).get(wafer.lower() + '.txt')
            if n:
                r = map_read_detail(os.path.join(folder, rel, n))
                if r is not None:
                    dies, is_good, bb, meta = r
                    maps[wafer] = dies
                    if is_good:
                        all_good.add(wafer)
                    if bb:
                        bad_bins[wafer] = bb
                    if dies:
                        y100.add(wafer)
                    txt_pitch = txt_pitch or _txt_pitch_of(meta)
                    return

    scan_dirs = [rel for rel, names in low.items() if 'surface.flt' in names]
    if scan_dirs:
        for rel in sorted(scan_dirs):
            wafer = os.path.basename(rel) or os.path.basename(os.path.normpath(folder))
            subs = {r: low[r] for r in low if _under(r, rel) and not any(q != rel and _under(q, rel) and _under(r, q) for q in scan_dirs)}
            cam_map = None
            try:
                got, pt, cam_map = _cam_scan(folder, rel, low[rel], wafer, subs, low.get(os.path.dirname(rel)) if rel else None, ini_cache=ini_cache, profile=profile)
                defects += got
                pitch = pitch or pt
            except (OSError, ValueError) as exc:
                bad.append(dict(path=rel, why=str(exc)))
            add_map(wafer, [rel, os.path.dirname(rel)])
            if wafer not in maps and cam_map:
                maps[wafer] = cam_map
        return dict(kind='cam_scan', eq='Camtek', defects=defects, maps=maps, sig=sig, files=nfiles, bad=bad,
                    pitch=pitch, y100=y100, all_good=all_good, bad_bins=bad_bins, stations=stations, txt_pitch=txt_pitch)

    klarfs = _klarfs(folder, tree, bad)
    if klarfs:
        seen = {}
        for rel, n in klarfs:
            try:
                got = _kla(folder, rel, n, set(x for x, _, _ in tree[rel]), k2c=k2c)
            except (OSError, ValueError) as exc:
                bad.append(dict(path=os.path.join(rel, n), why=str(exc)))
                continue
            wafer = got['wafer']
            if wafer in seen:
                bad.append(dict(path=os.path.join(rel, n), why=f'같은 Wafer {wafer} 의 KLARF 가 또 있음 (나중 파일만 씀)'))
                if got['mtime'] <= seen[wafer]['mtime']:
                    continue
                defects = [d for d in defects if d['w'] != wafer]
            seen[wafer] = got
            if got.get('station'):
                stations[wafer] = got['station']
            pitch = pitch or got['pitch']
            defects += got['defects']
            add_map(wafer, [rel, os.path.dirname(rel)])
            if wafer not in maps and got['plan']:
                maps[wafer] = got['plan']
        for w, (_, _, dies, is_good, bb, meta) in _y100_maps(folder, tree, _map_dirs(tree, [r for r, _ in klarfs]), set(seen)).items():
            maps[w] = dies
            y100.add(w)
            if is_good:
                all_good.add(w)
            if bb:
                bad_bins[w] = bb
            txt_pitch = txt_pitch or _txt_pitch_of(meta)
        return dict(kind='kla', eq='KLA', defects=defects, maps=maps, sig=sig, files=nfiles, bad=bad,
                    pitch=pitch, y100=y100, all_good=all_good, bad_bins=bad_bins, stations=stations, txt_pitch=txt_pitch)

    photo_dirs = []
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
            if o:
                if p['cls'] and p['cls'] not in o['cls'].split(', '):
                    o['cls'] = f"{o['cls']}, {p['cls']}" if o['cls'] else p['cls']
                o['engr'] = o['engr'] or p['engr']
                continue
            pos = (p['x'], p['y']) if p['x'] is not None else None
            here[k] = _defect(wafer, (p['X'], p['Y']), pos, p['cls'], os.path.join(rel, n), 'Camtek', f'{wafer}|{n}',
                              dict(X=p['X'], Y=p['Y'], x=p['x'], y=p['y']), engr=p['engr'])
        if here:
            defects += list(here.values())
            photo_dirs.append(rel)
            add_map(wafer, [os.path.dirname(rel), rel])
    for w, (_, _, dies, is_good, bb, meta) in _y100_maps(folder, tree, _map_dirs(tree, photo_dirs), {os.path.basename(r) for r in photo_dirs}).items():
        maps[w] = dies
        y100.add(w)
        if is_good:
            all_good.add(w)
        if bb:
            bad_bins[w] = bb
        txt_pitch = txt_pitch or _txt_pitch_of(meta)
    return dict(kind='cam_rev' if defects or y100 else 'empty', eq='Camtek', defects=defects, maps=maps, sig=sig, files=nfiles, bad=bad,
                pitch=None, y100=y100, all_good=all_good, bad_bins=bad_bins, stations=stations, txt_pitch=txt_pitch)


def _colors(folder, dirs):
    """Camtek 스캔 Slot 의 Color 사진 → [(FaultX, FaultY, 상대 경로)]: Color 정보 파일(ColorImageGrabingInfo.ini) 항목 중 폴더에 있는 사진 + 사진 이름의 좌표(rev6 cgColorsFromNames)."""
    out, seen = [], set()
    for rel, names in sorted(dirs.items()):
        if COLOR_INFO in names:
            try:
                rows = colorgray.parse_colors(os.path.join(folder, rel, names[COLOR_INFO]))
            except OSError:
                rows = []
            for c in rows:
                n = names.get(str(c.get('file', '')).lower())
                try:
                    x, y = colorgray.fault_xy(c)
                except (TypeError, ValueError):
                    continue
                if n and (rel, n) not in seen:
                    seen.add((rel, n))
                    out.append((x, y, os.path.join(rel, n)))
        for k, n in names.items():
            m = CNAME.match(n)
            if m and (rel, n) not in seen:
                seen.add((rel, n))
                out.append((float(m.group(1)) + .5, float(m.group(2)) + .5, os.path.join(rel, n)))
    return out


def _cls_names(folder, rel, names, up):
    """리뷰 결과 코드 → 이름: Slot(없으면 위 폴더)의 ManReClassify.ini, 못 읽거나 없는 코드는 wafermap.DEFECT_CODES(rev6 codeName 과 같은 차례)."""
    out = dict(wafermap.DEFECT_CODES)
    for r, nm in ((rel, names), (os.path.dirname(rel), up or {})):
        if 'manreclassify.ini' in nm:
            try:
                rows = manreclassify.read_rows(os.path.join(folder, r, nm['manreclassify.ini']))
            except (OSError, ValueError, UnicodeError):
                continue
            for row in rows:
                if row.code.lstrip('-').isdigit() and row.desc.strip():
                    out[int(row.code)] = row.desc.strip()
            break
    return out


def cls_label(rc, cls_names):
    """'이름 (코드)', 이름이 없으면 코드만. 음수 = 리뷰에서 결함으로 남긴 것(소유자 12-16 가: 부호 그대로, 이름 = 절댓값 코드)."""
    n = cls_names.get(abs(rc))
    return f'{n} ({rc})' if n else str(rc)


def _cached_ini(cache, folder, rel, fname):
    key = (rel, fname)
    if key in cache:
        return cache[key]
    v = _ini(os.path.join(folder, rel, fname))
    cache[key] = v
    return v


def _tf_size(inv, off):
    """rev6 tfSize: 프레임 좌표 = 가운데 → 프레임 (W, H) 픽셀. 값이 이상하면(예: offset 0) None."""
    (a, b), (c, d) = inv
    w, h = -2 * (a * off[0] + b * off[1]), -2 * (c * off[0] + d * off[1])
    W, H = round(w), round(h)
    return (W, H) if 64 <= W <= 20000 and 64 <= H <= 20000 and abs(w - W) < 2 and abs(h - H) < 2 else None


def _grays(folder, rel, dirs, up):
    """Color 사진 없는 결함의 흑백 프레임(rev6 geoLoad, geoChoose, cgCropSize 와 같은 계산).
    → find(x, y, recipe) = (프레임 상대 경로, [px, py, W, H, cw, ch, gp]) | None.
    px, py = 프레임 안 픽셀, W, H = 프레임 크기, cw, ch = Color 시야(잘라 낼 Gray 픽셀), gp = Gray 픽셀 µm. _cam_scan 이 Defect 박스 µm 를 더함.
    shortcut: 장비 프레임 기록(s_FrameData), 좌표 기준 고르기(colorgray.COORD_MODES)는 보지 않음(실제 Slot = 그대로 맞음), 안 맞는 장비가 나오면 rev6 geoHit 처럼 넣을 것."""
    files, frames, tfs = {}, [], {}
    for r, nm in sorted(dirs.items()):
        for low, real in nm.items():
            files.setdefault(low, os.path.join(r, real))
        if not frames and GRAY_LIST in nm:
            try:
                frames = colorgray.parse_frames(os.path.join(folder, r, nm[GRAY_LIST]))
            except OSError:
                frames = []
        if not tfs:
            tfs = colorgray.transform_files(os.path.join(folder, r), nm)
    frames = [f for f in frames if str(f['file']).lower() in files]
    if not frames or not tfs:
        return None
    rinfo = {}
    for r, nm in ((rel, dirs.get(rel) or {}), (os.path.dirname(rel), up or {})):
        if 'recipesinfo.ini' in nm:
            try:
                rows = colorgray.parse_colors(os.path.join(folder, r, nm['recipesinfo.ini']))
            except OSError:
                rows = []
            for row in rows:
                m = re.match(r'(?i)^recipe-?(\d+)$', str(row.get('file', '')).strip())
                if m:
                    kv = {k.lower(): v for k, v in row.items()}
                    rinfo[int(m.group(1))] = tuple(_num(kv.get(k)) for k in ('scan2dpixelsize', 'colorpixelsize'))
            break
    memo = {}

    def geo(recipe):
        if recipe not in memo:
            try:
                inv, off = colorgray.parse_transform(colorgray.transform_for(tfs, recipe))
            except (OSError, ValueError):
                memo[recipe] = None
                return None
            det = abs(inv[0][0] * inv[1][1] - inv[0][1] * inv[1][0])
            sp, cp = rinfo.get(recipe, (None, None))
            gp = 1 / math.sqrt(det) if det > 0 and 0.05 < 1 / math.sqrt(det) < 20 else sp if sp and 0.05 < sp < 20 else GEO0[2]
            cp = cp if cp and 0.02 < cp < 20 else COLOR0[2]
            memo[recipe] = (inv, off, _tf_size(inv, off) or GEO0[:2], gp, max(1, round(COLOR0[0] * cp / gp)), max(1, round(COLOR0[1] * cp / gp)))
        return memo[recipe]

    def find(x, y, recipe):
        g = geo(recipe)
        if g is None:
            return None
        inv, off, (W, H), gp, cw, ch = g
        f, px, py, _ = colorgray.choose_frame({'RecipeNumber': recipe}, frames, inv, off, (x, y), (W, H))
        return None if f is None else (files[str(f['file']).lower()], [round(px, 1), round(py, 1), W, H, cw, ch, round(gp, 6)])
    return find


def _num(v):
    try:
        return float(v)
    except (TypeError, ValueError):
        return None


def _cam_scan(folder, rel, names, wafer, dirs=None, up=None, ini_cache=None, profile=None):
    """Surface.flt 결함 + Color 사진(좌표 CTOL 안 가장 가까운 것). ExportData 누락 시 s_DieLocation.dat -> DieLut.dat -> profile 로 복원."""
    ic = ini_cache if ini_cache is not None else {}
    ini = _cached_ini(ic, folder, rel, names['productinfo.ini']) if 'productinfo.ini' in names else {}
    try:
        xd = float(ini.get('xdieindex') or (profile and profile.get('pitchX')) or 0)
        yd = float(ini.get('ydieindex') or (profile and profile.get('pitchY')) or 0)
        if not (xd > 0 and yd > 0):
            raise ValueError('XDieIndex/YDieIndex 없음')
    except (TypeError, ValueError) as exc:
        raise ValueError('ProductInfo.ini 의 XDieIndex, YDieIndex 를 읽지 못함') from exc

    ox = float(ini.get('offset x') or ini.get('offsetx') or 0.0)
    oy = float(ini.get('offset y') or ini.get('offsety') or 0.0)
    die_cells = _dieloc_cells(folder, rel, names, xd, yd, ox, oy) or _dielut_cells(folder, rel, names)

    cmin = rmax = None
    try:
        cmin, rmax = int(float(ini['cmin'])), int(float(ini['rmax']))
    except (KeyError, ValueError):
        if die_cells:
            cmin = min(c for c, _ in die_cells)
            rmax = max(r for _, r in die_cells)
        elif profile and profile.get('cMin') is not None and profile.get('rMax') is not None:
            cmin = int(profile['cMin'])
            rmax = int(profile['rMax'])
        else:
            raise ValueError('ProductInfo.ini 의 cMin, rMax 및 DieLocation/DieLut 를 읽지 못함')

    rows = surface_rows(os.path.join(folder, rel, names['surface.flt']))
    if 'manreclassify.ini' in names:
        cls_names = _cls_names(folder, rel, names, up)
    elif up and 'manreclassify.ini' in up:
        ck = ('__cls__', os.path.dirname(rel))
        if ck not in ic:
            ic[ck] = _cls_names(folder, rel, names, up)
        cls_names = ic[ck]
    else:
        cls_names = _cls_names(folder, rel, names, up)

    px = PIX0
    for r, nm in ((rel, names), (os.path.dirname(rel), up or {})):
        if 'recipesinfo.ini' in nm:
            ri = _cached_ini(ic, folder, r, nm['recipesinfo.ini'])
            try:
                v = float(ri.get('scan2dpixelsize', ''))
            except ValueError:
                v = 0
            if v > 0:
                px = v
                break

    grid = {}
    for c in _colors(folder, dirs or {rel: names}):
        grid.setdefault((math.floor(c[0] / 10), math.floor(c[1] / 10)), []).append(c)

    def photo(x, y):
        best, bd = '', CTOL
        gx, gy = math.floor(x / 10), math.floor(y / 10)
        for i in (-1, 0, 1):
            for j in (-1, 0, 1):
                for cx, cy, n in grid.get((gx + i, gy + j), ()):
                    q = math.hypot(cx - x, cy - y)
                    if q <= bd:
                        best, bd = n, q
        return best

    gray = None if all(photo(x, y) for x, y, *_ in rows) else _grays(folder, rel, dirs or {rel: names}, up)
    out, same = [], {}
    for k, (x, y, did, recipe, rc, area, wd, ln, bw, bh) in enumerate(rows):
        col, row = math.floor((x - ox) / xd), math.floor((y - oy) / yd)
        o = same.get((x, y))
        if o:
            o['rec'] = f"{o['rec']}, {recipe}"
            continue
        ph, g = photo(x, y), None
        if not ph and gray:                # Color 없음 = 흑백 프레임 안이면 사진 있음(Gray Crop), 둘 다 없을 때만 뺌
            ph, g = gray(x, y, recipe) or ('', None)
        d = _defect(wafer, (col - cmin, rmax - row), (x - ox - col * xd, y - oy - row * yd), cls_label(rc, cls_names), ph, 'Camtek', f'{wafer}|flt:{k}',
                    dict(X=col - cmin, Y=rmax - row, x=x - ox - col * xd, y=y - oy - row * yd, id=did, BlobBreadth=wd, BlobLength=ln, area=area, px=px), rec=str(recipe))
        if g:                              # + Defect 박스 µm(BoxWidth, BoxHeight × Slot 픽셀, 값이 없으면 4 픽셀 = rev6 cgDefHalf)
            d['gray'] = g + [round((bw or 4) * px, 3), round((bh or 4) * px, 3)]
        same[(x, y)] = d
        out.append(d)
    cam_map = {(c - cmin, rmax - r) for c, r in die_cells} if die_cells else None
    return out, (xd, yd), cam_map


def _kla(folder, rel, n, here, k2c=None):
    path = os.path.join(folder, rel, n)
    k = klamap.parse(klamap.read_text(path))
    h = klamap.header(k)
    wafer = h['wafer'] or os.path.basename(rel) or os.path.splitext(n)[0]
    tool = h.get('station') or 'KLA'
    if not h.get('station'):
        station = k['hdr'].get('InspectionStationID') or []
        tool = klamap._unq(station[-1]) if station else 'KLA'
    mirrored = (h.get('mirrored') or '').upper()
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
        more = {c: num(c) for c in ('XSIZE', 'YSIZE', 'INTENSITY', 'CHANNELID', 'CLUSTERNUMBER', 'CLASSNUMBER')}
        if xi is None or yi is None:
            continue
        img = d['image'] if d['IMAGECOUNT'] > 0 and d['image'] else ''
        photo = os.path.join(rel, img) if img and (img in here or img.lower() in low) else ''
        cn = num('CLASSNUMBER')
        cls = h['classes'].get(cn, str(cn) if cn is not None else '')
        pos = kla_to_cam(xr, yr, k2c) if xr is not None and yr is not None else None
        df = _defect(wafer, (int(xi) - mx, int(yi) - my), pos, cls, photo, tool, f'{wafer}|{n}|{did}',
                     dict(XINDEX=int(xi), YINDEX=int(yi), XREL=xr, YREL=yr, DEFECTID=did, **more))
        if mirrored == 'YES':
            df['mirrored'] = 'YES'
        out.append(df)
    return dict(wafer=wafer, station=tool, mirrored=mirrored, defects=out, plan={(p[0] - mx, p[1] - my) for p in plan},
                mtime=os.path.getmtime(path), pitch=tuple(h['pitch']) if h['pitch'] and min(h['pitch']) > 0 else None)


# ---------------------------------------------------------------------------
#  3 Layer 매칭 + 보정 초점 (최종 시안 docs/design/WaferStack_최종시안.html 의 pairsOf, focusOf, classify 그대로)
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
    """보정 초점: 25 µm 원 안 결함 자리가 가장 많은 매칭 -> 50 µm 안 가운데 값 두 번. 없으면 None. m = 보정 초점에 모인 매칭."""
    if not R:
        return None
    grid = {}
    for k, x in enumerate(R):
        grid.setdefault((math.floor(x['d'][0] / CIRC), math.floor(x['d'][1] / CIRC)), []).append(k)
    cell_spots = {cell: {_spot(R[k]) for k in ks} for cell, ks in grid.items()}

    def near(c, r):
        gx, gy, n = math.floor(c[0] / CIRC), math.floor(c[1] / CIRC), math.ceil(r / CIRC)
        ks = [k for i in range(gx - n, gx + n + 1) for j in range(gy - n, gy + n + 1) for k in grid.get((i, j), ())]
        return [R[k] for k in sorted(ks) if dist(R[k]['d'], c) <= r]     # 차례 = R 차례(시안과 같은 가운데 값, 같은 동점)

    best, bn = None, 0
    seen_cands = set()
    for a in R:
        d0 = a['d']
        if d0 in seen_cands:
            continue
        seen_cands.add(d0)
        gx, gy = math.floor(d0[0] / CIRC), math.floor(d0[1] / CIRC)
        ub = sum(len(cell_spots.get((i, j), ())) for i in (gx - 1, gx, gx + 1) for j in (gy - 1, gy, gy + 1))
        if ub <= bn:
            continue
        spots = set()
        for i in (gx - 1, gx, gx + 1):
            for j in (gy - 1, gy, gy + 1):
                for k in grid.get((i, j), ()):
                    sp = _spot(R[k])
                    if sp not in spots and dist(R[k]['d'], d0) <= CIRC:
                        spots.add(sp)
        n = len(spots)
        if n > bn:
            bn, best = n, d0
    c = best
    for _ in range(2):
        m = near(c, INCL)
        if not m:
            break
        c = (median(b['d'][0] for b in m), median(b['d'][1] for b in m))
    m = near(c, INCL)
    return dict(c=c, m=m, spots=len({_spot(b) for b in m}), wafers=len({b['w'] for b in m}), defs=len({b['up'] for b in m}), n=len(m))


def enough(F):
    return bool(F) and F['spots'] >= MIN_DEF and F['wafers'] >= MIN_WAF


def classify(all_, cfg, map_diff=False):
    """auto = 기본 값에서 사진 매칭 후보 범위(cand) 안 보정 초점이 자동 보정 기준을 넘음. 그 밖 = 수동 보정 필요(소유자 12-11):
    few(보정 못 함), far(기본 값과 많이 다름) + 후보 Q = 기본 값에서 chk 안(기본 값 안) + Die 전체에서 찾은 기본 값 밖 보정 초점 G(매칭 2개 이상) 근처.
    G 는 기준을 넘어도 자동 보정 안 함(추천만). map = 맵이 다름, none = 관통 없음(why)."""
    if map_diff:
        return dict(st='map', all=[])
    if not all_:
        return dict(st='none', why='같은 Die 에 위아래 결함 매칭 없음', all=all_)
    R = [x for x in all_ if math.hypot(*x['d']) <= cfg['cand']]
    F = focus(R) if R else None
    if enough(F):
        return dict(st='auto', F=F, all=all_)
    G0 = focus([x for x in all_ if math.hypot(*x['d']) > cfg['cand']])
    G = G0 if G0 and G0['spots'] >= 2 else None
    Q = [x for x in all_ if math.hypot(*x['d']) <= cfg['chk'] or (G and dist(x['d'], G['c']) <= cfg['chk'])]
    if R:
        return dict(st='few', F=F, G=G, all=all_, Q=Q) if Q else dict(st='none', why=f"관통 결함 부족, 기본 값 {cfg['chk']:g} µm 안 매칭 없음", all=all_)
    if G:
        return dict(st='far', F=G, G=G, all=all_, Q=Q)
    return dict(st='none', why=f"기본 값 {cfg['cand']:g} µm 안 매칭 없음, Die 전체에서도 매칭 2개 이상인 보정 초점 없음", all=all_)


def is_man(C):
    return C['st'] in ('few', 'far')      # 수동 보정 필요(사진 매칭으로 보정 값을 구하는 Layer 매칭)


def q_dist(C, d):
    """수동 보정 전 후보의 거리 = 기본 값에서, 또는 Die 전체에서 찾은 보정 초점에서(가까운 쪽)."""
    return min(math.hypot(*d), dist(d, C['G']['c']) if C.get('G') else math.inf)


# ---------------------------------------------------------------------------
#  4 사진 매칭 + 5 관통 판정
# ---------------------------------------------------------------------------
def pick_plan(v):
    """고른 매칭 v = [{lo, up, w, d}] → 보정 값. 보정 초점 범위(50 µm)로 묶어 많은 곳 하나(Wafer 관계없이, 12-09 넷째).

    {'mode': 'none'} | {'mode': 'one', 'corr', 'drop': [적은 쪽 매칭]} | {'mode': 'tie', 'n': 곳마다 수, 'tie': [곳마다 첫 매칭], 'groups': [곳마다 매칭 목록]}.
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
        return dict(mode='tie', corr=None, n=len(G[0]), tie=[g[0] for g in top], groups=top)
    return dict(mode='one', corr=mc(G[0]), drop=[x for g in G[1:] for x in g])


def judge(C, ups, corr, picks, cfg):
    """위 결함마다 {st, lo, dd, …}. st: t 관통, f 수동 보정 전 후보, c 관통 판정 확인 필요, p 위치 없음, a 맵이 다름, n 이 Layer 에서 처음.

    picks = {아래 번호: 위 번호 | None(매칭 없음)} = 고른 매칭(늘 관통, y), 매칭 없음 = 그 기준 결함은 판정 안 함, 고르지 않은 기준 결함 = 보정 값으로 판정.
    보정 값 있음: 가장 가까운 아래 결함이 관통 판정 범위 안 = t, 그 밖 ~ 판정 경계 = c(그 결함만 사진 매칭).
    보정 값 없음(수동 보정 필요): 후보 Q 의 위 결함 = f(관통 수에서 뺌), out = 기본 값 밖 후보.
    """
    res = {j: dict(st='p' if u['pos'] is None else 'a' if C['st'] == 'map' else 'n') for j, u in ups}
    if C['st'] == 'map':
        return res
    dof = {(x['lo'], x['up']): x['d'] for x in C['all']}
    done = set()
    for lo, up in (picks or {}).items():
        done.add(lo)
        if up is not None and up in res and (lo, up) in dof:
            res[up] = dict(st='t', lo=lo, dd=dist(dof[(lo, up)], corr or (0.0, 0.0)), y=True)
    if corr is not None:
        best, edge = {}, max(BORDER, cfg['judge'])
        for x in C['all']:
            if x['lo'] in done or res[x['up']].get('y'):
                continue
            dd = dist(x['d'], corr)
            o = best.get(x['up'])
            if dd <= edge and (o is None or dd < o[1]):
                best[x['up']] = (x['lo'], dd)
        for j, (lo, dd) in best.items():
            res[j] = dict(st='t' if dd <= cfg['judge'] else 'c', lo=lo, dd=dd)
        return res
    for x in C.get('Q') or ():
        if x['lo'] in done:
            continue
        o = res[x['up']]
        if o['st'] == 't':
            continue
        h = q_dist(C, x['d'])
        if o['st'] == 'n' or (o['st'] == 'f' and h < o['dd']):
            res[x['up']] = dict(st='f', lo=x['lo'], dd=h, out=math.hypot(*x['d']) > cfg['chk'])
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


def status(C, applied, nyes):
    """화면 상태(시안 pstat): conf 수동 보정, one 수동 보정 (매칭 1개), auto, fix 수동 보정 필요, map, none."""
    if C['st'] == 'map':
        return 'map', '맵이 다름'
    if applied and is_man(C):
        return ('conf', '수동 보정') if nyes > 1 else ('one', '수동 보정 (매칭 1개)') if nyes else ('none', '관통 없음')
    if C['st'] == 'auto':
        return 'auto', '자동 보정'
    if is_man(C):
        return 'fix', '수동 보정 필요'
    return 'none', '관통 없음'


def _d(lo, up):
    return (up['pos'][0] - lo['pos'][0], up['pos'][1] - lo['pos'][1])


def _has(L):
    """그 Layer 폴더에 자료가 있는 Wafer → 호기. 읽기가 주면(has) 그것, 아니면 결함이 있는 Wafer 와 결함의 호기."""
    if L.get('has') is not None:
        return dict(L['has'])
    out = {w: _tool(L['defects'], w) for w in sorted({d['w'] for d in L['defects']})}
    for w in L.get('y100') or ():
        out.setdefault(w, '')
    return out


def analyze(layers, cfg, picks=None, order=None, skip_map_only=False):
    """Lot 하나 판정(시안 buildLot + rejudge). layers = [{key, defects, maps, has?}](아래 -> 위, 자료 있는 Layer 만).
    skip_map_only=True 면 결함 사진 없이 wafer map만 있는 중간 Layer 를 건너뛰고 이웃 결함 Layer 를 직접 비교한다.
    """
    cfg, picks = check_cfg(cfg), picks or {}
    keys = [L['key'] for L in layers]
    has = [_has(L) for L in layers]
    y1 = [set(L.get('y100') or ()) for L in layers]
    order = list(order) if order else sorted(set().union(*has)) if has else []
    oi = {w: k for k, w in enumerate(order)}
    byw, byw_die = [], []
    for L in layers:
        m, md = {}, {}
        for i, d in enumerate(L['defects']):
            m.setdefault(d['w'], []).append(i)
            if d['pos'] is not None:
                md.setdefault((d['w'], d['die']), []).append(i)
        byw.append(m)
        byw_die.append(md)

    work_idx = [i for i, L in enumerate(layers) if not (skip_map_only and not L['defects'] and L.get('y100'))]
    work_pos = {li: idx_p for idx_p, li in enumerate(work_idx)}
    PR = []
    for m_idx in range(len(work_idx) - 1):
        a, b = work_idx[m_idx], work_idx[m_idx + 1]
        G = {}
        for w in order:
            if w in has[a] and w in has[b]:
                G.setdefault((has[a][w] or '', has[b][w] or ''), []).append(w)
        for w in order:
            if w not in has[a] and w in has[b]:
                tb = has[b][w] or ''
                ks = sorted((q for q in G if q[1] == tb), key=lambda q: -len(G[q])) or sorted(G, key=lambda q: -len(G[q]))
                G.setdefault(ks[0] if ks else ('', tb), []).append(w)
        if not G:
            G[(_tool(layers[a]['defects']) or '', _tool(layers[b]['defects']) or '')] = []
        for (ta, tb), ws in sorted(G.items(), key=lambda kv: min((oi.get(w, 1e9) for w in kv[1]), default=math.inf)):
            PR.append(dict(a=a, b=b, ta=ta, tb=tb, ws=set(ws), many=len(G) > 1))
    lk = [{d['key']: i for i, d in enumerate(L['defects'])} for L in layers]
    for p in PR:
        lo, up = layers[p['a']], layers[p['b']]
        p['id'] = pair_id(lo['key'], up['key'], p['ta'], p['tb'])
        p['map'] = any(w in lo['maps'] and w in up['maps'] and lo['maps'][w] != up['maps'][w] for w in p['ws'])
        C = p['C'] = classify(pairs_of(lo['defects'], up['defects'], p['ws']), cfg, p['map'])
        got = picks.get(p['id']) or {}

        def idx(m):
            out = {}
            for a_, b_ in (m or {}).items():
                i = lk[p['a']].get(a_)
                if i is not None and lo['defects'][i]['w'] in p['ws'] and (b_ is None or b_ in lk[p['b']]):
                    out[i] = lk[p['b']][b_] if b_ is not None else None
            return out
        p['pick'], p['jpick'] = idx(got.get('fix')), idx(got.get('jc'))
        p['applied'] = bool(got.get('done'))
        p['corr'], p['mode'], p['drop'] = None, None, []
        if p['applied'] and is_man(C):
            dof = {(x['lo'], x['up']): x for x in C['all']}
            plan = pick_plan([dof[(i, j)] for i, j in p['pick'].items() if j is not None and (i, j) in dof])
            p['mode'], p['corr'] = plan['mode'], plan['corr']
            for x in plan.get('drop') or ():
                p['pick'][x['lo']] = None
                p['drop'].append(x['lo'])
        p['cur'] = C['F']['c'] if C['st'] == 'auto' else p['corr'] if p['applied'] and is_man(C) else None
    res = {L['key']: {i: dict(st='p' if d['pos'] is None else 'n') for i, d in enumerate(L['defects'])} for L in layers}
    for p in PR:
        up = layers[p['b']]
        ups = [(j, up['defects'][j]) for w in p['ws'] for j in byw[p['b']].get(w, ())]
        pk = {**p['pick'], **p['jpick']} if p['applied'] else p['jpick']
        R = judge(p['C'], ups, p['cur'], pk or None, cfg)
        for j, r in R.items():
            if 'lo' in r:
                r['ll'] = keys[p['a']]
        res[keys[p['b']]].update(R)

    by_b = {}
    for p in PR:
        by_b.setdefault(p['b'], []).append(p)

    def grp(b, w):
        Gs = by_b.get(b)
        if not Gs:
            return None
        g = next((p for p in Gs if w in p['ws']), None)
        if g:
            return g
        a = Gs[0]['a']
        m = [p for p in Gs if (w not in has[a] or p['ta'] == (has[a][w] or '')) and (w not in has[b] or p['tb'] == (has[b][w] or ''))]
        return max(m or Gs, key=lambda p: len(p['ws']))

    base = {k: {} for k in keys}
    for w in order:
        c = [0.0, 0.0]
        for k in range(len(keys)):
            if k in by_b:
                g = grp(k, w)
                v = g['cur'] if g else None
                if v is not None:
                    c[0] += v[0]
                    c[1] += v[1]
            base[keys[k]][w] = (c[0], c[1])

    for p in PR:
        a, b = p['a'], p['b']
        a_wpos = work_pos[a]
        for w in sorted(p['ws'], key=lambda w: oi.get(w, 1e9)):
            if byw[a].get(w) or not byw[b].get(w):
                continue
            if (not skip_map_only and w in y1[a]) or (not any(byw[k_i].get(w) for k_i in range(b)) and any(w in y1[k_i] for k_i in range(b))):
                continue        # 아래 Layer 가 wafer map만 존재(결함 없음) = 자료 있음, 이 Layer 에서 처음(판정 못 함 아님)
            k_pos, miss = a_wpos, (None if p['cur'] is not None else p)
            while not miss and k_pos > 0 and not byw[work_idx[k_pos]].get(w):
                q = grp(work_idx[k_pos], w)
                if q is None or q['cur'] is None:
                    miss = q or p
                k_pos -= 1
            k = work_idx[k_pos]
            if miss or not byw[k].get(w):
                for j in byw[b][w]:
                    r = res[keys[b]][j]
                    if layers[b]['defects'][j]['pos'] is not None and r['st'] == 'n':
                        r['nj'] = miss['id'] if miss else '-'
                continue

            cb = base[keys[b]][w]
            ck = base[keys[k]][w]
            cand_lo = byw_die[k]
            for j in byw[b][w]:
                u = layers[b]['defects'][j]
                if u['pos'] is None:
                    continue
                bu = (u['pos'][0] - cb[0], u['pos'][1] - cb[1])
                best, bd = None, cfg['judge']
                for i in cand_lo.get((w, u['die']), ()):
                    d = layers[k]['defects'][i]
                    q = dist(bu, (d['pos'][0] - ck[0], d['pos'][1] - ck[1]))
                    if q <= bd:
                        bd, best = q, i
                if best is not None:
                    res[keys[b]][j] = dict(st='t', lo=best, ll=keys[k], dd=bd, gap=True)
    links = {}
    for b, k in enumerate(keys):
        for j, r in res[k].items():
            if r['st'] in ('t', 'f', 'c') and r.get('lo') is not None:
                links[(k, j)] = (r['ll'], r['lo'], r['st'] != 't')
    out = [_pair_out(p, layers, res, cfg, oi) for p in PR]
    return dict(pairs=out, res=res, base=base, chains=chains(keys, links), cfg=cfg, cls={p['id']: p['C'] for p in PR})


def _focus_out(F, lo, up):
    if not F:
        return None
    return dict(c=list(F['c']), spots=F['spots'], wafers=F['wafers'], defs=F['defs'], n=F['n'],
                members=[[lo[x['lo']]['key'], up[x['up']]['key']] for x in F['m']])


def _cards(p, layers, res, cfg, kind):
    """사진 매칭 창 기준 사진: fix = 후보 Q 의 아래 결함, jc = 관통 판정 확인 필요 결함의 아래 결함.
    (w, die) 색인으로 O(|lo| + |up|) 조회.
    """
    C, lo, up = p['C'], layers[p['a']]['defects'], layers[p['b']]['defects']
    by = {}
    if kind == 'fix':
        for x in C.get('Q') or ():
            o = by.get(x['lo'])
            if o is None or q_dist(C, x['d']) < q_dist(C, _d(lo[o[0]], up[o[1]])):
                by[x['lo']] = (x['lo'], x['up'])
    else:
        ll = layers[p['a']]['key']
        for j, r in res[layers[p['b']]['key']].items():
            if up[j]['w'] in p['ws'] and r['st'] == 'c' and r.get('ll') == ll and r.get('lo') is not None and r['lo'] not in by:
                by[r['lo']] = (r['lo'], j)
    up_wd = {}
    for j, u in enumerate(up):
        if u['pos'] is not None and u['w'] in p['ws']:
            up_wd.setdefault((u['w'], u['die']), []).append((j, u))
    out = []
    for i, rec in by.values():
        L = lo[i]
        cs = []
        if L['pos'] is not None:
            for j, u in up_wd.get((L['w'], L['die']), ()):
                d = _d(L, u)
                dd = dist(d, p['cur']) if kind == 'jc' else q_dist(C, d)
                if dd <= cfg['chk']:
                    cs.append((dd, j, kind != 'jc' and math.hypot(*d) > cfg['chk']))
        cs.sort(key=lambda t: t[0])
        out.append(dict(lo=i, rec=rec, cands=[[j, round(dd, 1), out_] for dd, j, out_ in cs]))
    return out


def _pair_out(p, layers, res, cfg, oi):
    C, lo, up = p['C'], layers[p['a']], layers[p['b']]
    cnt = {'N': 0, 't': 0, 'f': 0, 'c': 0, 'p': 0, 'a': 0, 'n': 0}
    for j, d in enumerate(up['defects']):
        if d['w'] in p['ws']:
            cnt['N'] += 1
            cnt[res[up['key']][j]['st']] += 1
    nyes = sum(1 for j in p['pick'].values() if j is not None)
    man = is_man(C)
    sk, st_txt = status(C, p['applied'], nyes)
    cards = dict(fix=_cards(p, layers, res, cfg, 'fix') if man else [], jc=_cards(p, layers, res, cfg, 'jc') if p['cur'] is not None else [])
    L, U = lo['defects'], up['defects']
    keyed = lambda m: {L[i]['key']: (U[j]['key'] if j is not None else None) for i, j in m.items()}
    return dict(id=p['id'], lo=lo['key'], up=up['key'], loTool=p['ta'], upTool=p['tb'], wafers=sorted(p['ws'], key=lambda w: oi.get(w, 1e9)), many=p['many'],
                map=p['map'], st=C['st'], status=sk, text=st_txt, why=C.get('why', ''),
                F=_focus_out(C.get('F'), L, U), G=_focus_out(C.get('G'), L, U), nQ=len(C.get('Q') or ()),
                corr=list(p['cur']) if p['cur'] is not None else None, mode='auto' if C['st'] == 'auto' else p['mode'],
                applied=p['applied'], picks=keyed(p['pick']), jpicks=keyed(p['jpick']), drop=[L[i]['key'] for i in p['drop']],
                count=cnt, cards=cards, need=dict(fix=man and not p['applied'], jc=p['cur'] is not None and cnt['c'] > 0))


def plan_preview(layers, cfg, picks, pid, kind, sel, cur=None, skip_map_only=False):
    """사진 매칭 창 [확인] 전: 이 창에서 고른 sel -> 보정 값, 관통 수 등 반환. cur 을 넘기면 재분석을 건너뛴다."""
    cfg = check_cfg(cfg)
    if cur is None:
        cur = analyze(layers, cfg, picks, skip_map_only=skip_map_only)
    p = next((x for x in cur['pairs'] if x['id'] == pid), None)
    if p is None or kind not in ('fix', 'jc') or (kind == 'fix' and p['st'] not in ('few', 'far')) or (kind == 'jc' and p['corr'] is None):
        raise ValueError('Layer 매칭을 확인하세요')
    L = {x['key']: x for x in layers}
    lo, up = L[p['lo']]['defects'], L[p['up']]['defects']
    lk = {d['key']: i for i, d in enumerate(lo)}
    uk = {d['key']: j for j, d in enumerate(up)}
    card_keys = {lo[c['lo']]['key'] for c in p['cards'][kind]}
    sel = {a: b for a, b in (sel or {}).items() if a in card_keys and (b is None or b in uk)}
    un = len(card_keys - set(sel))
    if kind == 'fix':
        win = dict(sel)
    else:
        win = {**(p['jpicks'] or {}), **{k: None for k in card_keys}, **sel}
    v = [dict(lo=lk[a], up=uk[b], w=lo[lk[a]]['w'], d=_d(lo[lk[a]], up[uk[b]])) for a, b in win.items()
         if b is not None and lo[lk[a]]['pos'] is not None and up[uk[b]]['pos'] is not None]
    yes = len(v)
    block = ''
    if kind == 'fix':
        pl = pick_plan(v)
        out1 = yes == 1 and math.hypot(*v[0]['d']) > cfg['chk']
        if yes < 2 and un:
            block = 'few'
        elif out1:
            block = 'out1'
        elif pl['mode'] == 'tie':
            block = 'tie'
        trial = {**(picks or {}), pid: dict(fix=dict(win), done=True)}
    else:
        pl = dict(mode='keep', corr=p['corr'])
        old = (picks or {}).get(pid) or {}
        trial = {**(picks or {}), pid: {**old, 'jc': win}}
    for x in pl.get('drop') or ():
        win[lo[x['lo']]['key']] = None
    t = None
    if block in ('', 'tie') and pl['mode'] != 'tie':
        C = (cur.get('cls') or {}).get(pid)
        ws_set = set(p['wafers'])
        lo_w = {d['w'] for d in lo if d['w'] in ws_set}
        up_w = {d['w'] for d in up if d['w'] in ws_set}
        p_lo_idx = next((idx_i for idx_i, x in enumerate(layers) if x['key'] == p['lo']), 0)
        needs_gap = kind == 'fix' and p_lo_idx > 0 and any(w not in lo_w for w in up_w)
        if C is not None and not needs_gap:
            ups = [(j, d) for j, d in enumerate(up) if d['w'] in ws_set]
            win_idx = {lk[a_]: (uk[b_] if b_ is not None else None) for a_, b_ in win.items() if a_ in lk and (b_ is None or b_ in uk)}
            if kind == 'fix':
                pk_after = win_idx
            else:
                fix_idx = {lk[a_]: (uk[b_] if b_ is not None else None) for a_, b_ in (p.get('picks') or {}).items() if a_ in lk and (b_ is None or b_ in uk)}
                pk_after = {**fix_idx, **win_idx} if p.get('applied') else win_idx
            corr_after = tuple(pl['corr']) if pl['corr'] is not None else None
            r_after = judge(C, ups, corr_after, pk_after or None, cfg)
            t = sum(1 for r_v in r_after.values() if r_v['st'] == 't')
        else:
            after = analyze(layers, cfg, trial, skip_map_only=skip_map_only)
            q = next(x for x in after['pairs'] if x['id'] == pid)
            t = q['count']['t']
    r = dict(mode=pl['mode'], corr=list(pl['corr']) if pl['corr'] is not None else None, n=yes, un=un, ok=not block, block=block, t=t, win=win)
    if pl['mode'] == 'tie':
        r['tie'] = [[lo[x['lo']]['key'] for x in g] for g in pl['groups']]
        r['tn'] = pl['n']
    if pl.get('drop'):
        r['drop'] = [lo[x['lo']]['key'] for x in pl['drop']]
    return r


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
           'classify', 'is_man', 'q_dist', 'pick_plan', 'judge', 'chains', 'status', 'check_cfg', 'kla_to_cam', 'cam_to_kla', 'analyze',
           'plan_preview', 'merge_ocr_wafers', 'map_read_detail', 'kla_head_detail']
