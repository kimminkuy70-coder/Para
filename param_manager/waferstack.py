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


def kla_to_cam(xrel, yrel):
    return (xrel + KLA_TO_CAM[0], KLA_TO_CAM[1] - yrel)


def cam_to_kla(x, y):
    return (x - KLA_TO_CAM[0], KLA_TO_CAM[1] - y)


def map_read(path):
    """맵 {Wafer}.txt → (Die 칸 {(X, Y)}(왼쪽 0, 아래 0, `___` = Die 없음), YLD 100). 못 읽으면 None.
    YLD 100 = Die 가 모두 좋은 Bin(머리 BCEQU, 없으면 000) = Camtek 리뷰는 사진 폴더 없음(소유자 12-16, Lot 요약 csv OAY YLD 와 같음)."""
    try:
        m = wafermap.parse_txt(path)
    except (OSError, ValueError):
        return None
    rows, n = m['rows'], m['row_count']
    good = m['meta'].get('BCEQU') or '000'
    dies = {(c, n - 1 - r) for r, row in enumerate(rows) for c, t in enumerate(row) if t != '___'}
    return dies, bool(dies) and all(t == good for row in rows for t in row if t != '___')


def map_dies(path):
    r = map_read(path)
    return None if r is None else r[0]


def _y100_maps(folder, tree, dirs, skip):
    """dirs 안 맵 {Wafer}.txt 중 YLD 100 → {Wafer: (상대 폴더, 이름, Die 칸)}. skip = 사진이 있는 Wafer(맵만 보면 됨)."""
    out = {}
    for rel in sorted(dirs):
        for n, _, _ in tree.get(rel, ()):
            w = n[:-4]
            if not n.lower().endswith('.txt') or not w or w in skip or w in out:
                continue
            r = map_read(os.path.join(folder, rel, n))
            if r and r[1]:
                out[w] = (rel, n, r[0])
    return out


def _add_y100(folder, tree, wafer_dirs, wafers):
    """맵만 있고 Wafer 폴더(사진, KLARF) 없는 Wafer = YLD 100(결함 없음), 자료 없음과 다름(소유자 12-16, Camtek, KLA 같음).
    wafers 에 더함, Slot 차례(Camtek 만인 Lot) = 맵 파일이 생긴 시각. → 더한 수."""
    got = _y100_maps(folder, tree, _map_dirs(tree, wafer_dirs), set(wafers))
    for w, (rel, n, _) in got.items():
        wafers[w] = dict(slot=None, born=_born(os.path.join(folder, rel, n)), y100=True)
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
    """Surface.flt → [(x, y, id, recipe, reclassify, area, BlobBreadth, BlobLength)] (rev6 FLT_FIELDS: x@8, y@16, id@40, recipe@62, reclassify@0, area@80, BlobBreadth@88, BlobLength@96, 크기 = 픽셀)."""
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
        area, wd, ln = struct.unpack_from('<ddd', b, o + 80)
        out.append((x, y, did, b[o + 62], rc, area, wd, ln))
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


def kla_head(path):
    """KLARF 머리만 → (WaferID, Slot | None). 결함 목록은 읽지 않음."""
    with open(path, 'rb') as f:
        b = f.read(KLA_HEAD)
    end = b.find(b'DefectList')
    b = b[:end] if end >= 0 else b
    w, sl = HEAD_WAFER.search(b), HEAD_SLOT.search(b)
    return (w.group(1).decode('latin-1').strip() if w else ''), (int(sl.group(1)) if sl else None)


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

    KLA = KLARF(.pass 있으면 리뷰), Camtek 스캔 = Slot 폴더에 Surface.flt, Camtek 리뷰 = 사진 이름. tree 는 읽기(read_layer)가 다시 씀.
    """
    tree = _walk(folder, cancel)
    low = {rel: {n.lower() for n, _, _ in fs} for rel, fs in tree.items()}
    wafers, eq, sk = {}, '', ''

    def add(w, rel, slot=None):
        if w and w not in wafers:
            wafers[w] = dict(slot=slot, born=_born(os.path.join(folder, rel)), rel=rel)
    scan = sorted(rel for rel, names in low.items() if 'surface.flt' in names)
    if scan:
        eq, sk = 'Camtek', 'scan'
        for rel in scan:
            add(os.path.basename(rel) or os.path.basename(os.path.normpath(folder)), rel)
    else:
        klarfs = _klarfs(folder, tree)
        if klarfs:
            eq = 'KLA'
            sk = 'review' if any(n.endswith('.pass') for names in low.values() for n in names) else 'scan'
            for rel, n in klarfs:
                try:
                    w, sl = kla_head(os.path.join(folder, rel, n))
                except OSError:
                    continue
                add(w or os.path.basename(rel) or os.path.splitext(n)[0], rel, sl)
            # KLA 는 YLD 100 Wafer 도 KLARF(결함 목록 빈 것) + .pass 폴더가 있음(실제 자료 12-16): 사진 없고 맵이 모두 좋은 Bin = YLD 100
            for w, (rel, n, _) in _y100_maps(folder, tree, _map_dirs(tree, [r for r, _ in klarfs]), set()).items():
                x = wafers.get(w)
                if x is None:            # 맵만 있음(KLARF 없음)
                    wafers[w] = dict(slot=None, born=_born(os.path.join(folder, rel, n)), y100=True)
                elif not any(q.endswith(IMAGE_EXT) for q in low.get(x['rel'], ())):
                    x['y100'] = True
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


def slots_of(surveys):
    """Wafer → Slot(12-10 넷째 4): KLA = KLARF Slot(Camtek = 같은 Wafer ID), Lot 이 모두 Camtek = 폴더 생성 차례(먼저 = 25, 빠진 Wafer = 다른 Layer 차례로 빈칸 맞춤).
    → ({Wafer: Slot | None}, 'kla' | 'born')."""
    if any(v['eq'] == 'KLA' for v in surveys):
        out = {}
        for v in surveys:
            for w, x in v['wafers'].items():
                if v['eq'] == 'KLA' and x['slot'] is not None and out.get(w) is None:
                    out[w] = x['slot']
                out.setdefault(w, None)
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


def read_layer(folder, cancel=None, tree=None, flip=False):
    """Layer 폴더 하나 → {kind, eq, defects, excluded, maps, sig, files, bad, pitch, flip, y100}. kind = cam_scan | kla | cam_rev | empty. y100 = 결함 없는 Wafer(맵 YLD 100).

    pitch = Die 크기 (x, y) µm(Camtek 스캔 = ProductInfo XDieIndex, YDieIndex, KLA = KLARF DiePitch), Camtek 리뷰 = None.
    사진 없는 결함 = Lot 에서 뺌(Q5): defects = 사진 있는 결함만, excluded = 뺀 결함(시험 기록). tree = survey 가 읽은 목록(없으면 다시 읽음).
    flip = 좌우 반전해 봄(FS UBM): Die X = 맵 가로 범위 안에서 반전, Die 안 x = Die 크기 − x, raw 그대로.
    """
    out = _read(folder, cancel, tree)
    out['y100'] = sorted(out.get('y100', set()) - {d['w'] for d in out['defects']})   # YLD 100 = 맵이 모두 좋은 Bin 이고 결함(사진 없는 것도) 없는 Wafer
    for n, d in enumerate(out['defects'], 1):
        d['row'] = n                       # 읽은 차례(그 Layer 폴더, 사진 없는 결함 포함, 1부터) = 시험 기록 row
    out['flip'] = bool(flip)
    if flip:
        _mirror(out)
    out['excluded'] = [d for d in out['defects'] if not d['photo']]
    out['defects'] = [d for d in out['defects'] if d['photo']]
    return out


def _mirror(L):
    """Notch 아래 기준 세로 줄로 좌우 반전(시안 MIR, mir): 맵 가로 범위(없으면 결함 Die 범위)의 가운데, Die 안 x = Die 크기 − x."""
    xs = [x for m in L['maps'].values() for x, _ in m] or [d['die'][0] for d in L['defects']]
    if not xs:
        return
    s = min(xs) + max(xs)
    L['maps'] = {w: {(s - x, y) for x, y in m} for w, m in L['maps'].items()}
    if L['pitch'] is None and any(d['pos'] for d in L['defects']):
        L['bad'].append(dict(path='', why='Die 크기를 몰라 Die 안 좌표는 반전 못 함 (Die 번호만 반전)'))
    for d in L['defects']:
        d['raw0'] = (d['die'], d['pos'])     # 반전 전 = 장비가 적은 Die, Die 안 좌표(시험 기록 excluded)
        d['die'] = (s - d['die'][0], d['die'][1])
        if d['pos'] is not None and L['pitch']:
            if L['eq'] == 'KLA':                 # KLA = 장비 값(XREL)을 반전한 뒤 Camtek 좌표로
                d['pos'] = kla_to_cam(L['pitch'][0] - d['raw']['XREL'], d['raw']['YREL'])
            else:
                d['pos'] = (L['pitch'][0] - d['pos'][0], d['pos'][1])


def _under(r, q):
    return q == '' or r == q or r.startswith(q + os.sep)


def _read(folder, cancel=None, tree=None):
    tree = tree if tree is not None else _walk(folder, cancel)
    sig = signature(tree)
    nfiles = sum(len(v) for v in tree.values())
    low = {rel: {n.lower(): n for n, _, _ in fs} for rel, fs in tree.items()}
    bad, defects, maps, pitch, y100 = [], [], {}, None, set()

    def add_map(wafer, rel_dirs):
        for rel in rel_dirs:
            n = low.get(rel, {}).get(wafer.lower() + '.txt')
            if n:
                r = map_read(os.path.join(folder, rel, n))
                if r is not None:
                    maps[wafer] = r[0]
                    if r[1]:
                        y100.add(wafer)
                    return

    scan_dirs = [rel for rel, names in low.items() if 'surface.flt' in names]
    if scan_dirs:
        for rel in sorted(scan_dirs):
            wafer = os.path.basename(rel) or os.path.basename(os.path.normpath(folder))
            # Color 사진 찾는 곳 = 이 Slot 폴더와 그 아래(다른 Slot 폴더 안은 뺌)
            subs = {r: low[r] for r in low if _under(r, rel) and not any(q != rel and _under(q, rel) and _under(r, q) for q in scan_dirs)}
            try:
                got, pt = _cam_scan(folder, rel, low[rel], wafer, subs, low.get(os.path.dirname(rel)) if rel else None)
                defects += got
                pitch = pitch or pt
            except (OSError, ValueError) as exc:
                bad.append(dict(path=rel, why=str(exc)))
            add_map(wafer, [rel, os.path.dirname(rel)])
        return dict(kind='cam_scan', eq='Camtek', defects=defects, maps=maps, sig=sig, files=nfiles, bad=bad, pitch=pitch, y100=y100)

    klarfs = _klarfs(folder, tree, bad)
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
        for w, (_, _, dies) in _y100_maps(folder, tree, _map_dirs(tree, [r for r, _ in klarfs]), set(seen)).items():
            maps[w] = dies
            y100.add(w)
        return dict(kind='kla', eq='KLA', defects=defects, maps=maps, sig=sig, files=nfiles, bad=bad, pitch=pitch, y100=y100)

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
            if o:                                 # 같은 자리 여러 분류 = 결함 하나, 분류 쉼표, 사진 한 장(12-06)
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
    for w, (_, _, dies) in _y100_maps(folder, tree, _map_dirs(tree, photo_dirs), {os.path.basename(r) for r in photo_dirs}).items():
        maps[w] = dies
        y100.add(w)
    return dict(kind='cam_rev' if defects or y100 else 'empty', eq='Camtek', defects=defects, maps=maps, sig=sig, files=nfiles, bad=bad, pitch=None, y100=y100)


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


def _cam_scan(folder, rel, names, wafer, dirs=None, up=None):
    """Surface.flt 결함 + Color 사진(좌표 CTOL 안 가장 가까운 것). dirs = Slot 폴더와 그 아래 폴더 {상대 경로: {소문자: 이름}}, up = 위 폴더 {소문자: 이름}."""
    ini = _ini(os.path.join(folder, rel, names['productinfo.ini'])) if 'productinfo.ini' in names else {}
    try:
        xd, yd = float(ini['xdieindex']), float(ini['ydieindex'])
        cmin, rmax = int(float(ini['cmin'])), int(float(ini['rmax']))
    except (KeyError, ValueError) as exc:
        raise ValueError('ProductInfo.ini 의 XDieIndex, YDieIndex, cMin, rMax 를 읽지 못함') from exc
    rows = surface_rows(os.path.join(folder, rel, names['surface.flt']))
    cls_names = _cls_names(folder, rel, names, up)
    # 크기 µm = 값 × 픽셀(rev6 sizePix: RecipesInfo.ini 첫 레시피 Scan2DPixelSize, Slot 폴더 또는 그 위). 못 읽으면 rev6 기본 0.7708
    px = PIX0
    for r, nm in ((rel, names), (os.path.dirname(rel), up or {})):
        try:
            v = float(_ini(os.path.join(folder, r, nm['recipesinfo.ini'])).get('scan2dpixelsize', '')) if 'recipesinfo.ini' in nm else 0
        except ValueError:
            v = 0
        if v > 0:
            px = v
            break
    # shortcut: Color 사진 = 결함 좌표와 Fault 좌표가 CTOL 안일 때만(rev6 의 일정한 어긋남 추정, Index 규칙 없음), 실제 Slot 에서 사진이 많이 빠지면 rev6 colorModel 을 옮길 것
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
    out, same = [], {}
    for k, (x, y, did, recipe, rc, area, wd, ln) in enumerate(rows):
        col, row = math.floor(x / xd), math.floor(y / yd)
        o = same.get((x, y))
        if o:                                     # 위치가 완전히 같을 때만 결함 하나(2C)
            o['rec'] = f"{o['rec']}, {recipe}"
            continue
        d = _defect(wafer, (col - cmin, rmax - row), (x - col * xd, y - row * yd), cls_label(rc, cls_names), photo(x, y), 'Camtek', f'{wafer}|flt:{k}',
                    dict(X=col - cmin, Y=rmax - row, x=x - col * xd, y=y - row * yd, id=did, BlobBreadth=wd, BlobLength=ln, area=area, px=px), rec=str(recipe))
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
        more = {c: num(c) for c in ('XSIZE', 'YSIZE', 'INTENSITY', 'CHANNELID', 'CLUSTERNUMBER', 'CLASSNUMBER')}   # 자세히 보기 열, 필터
        if xi is None or yi is None:
            continue
        img = d['image'] if d['IMAGECOUNT'] > 0 and d['image'] else ''
        photo = os.path.join(rel, img) if img and (img in here or img.lower() in low) else ''
        cn = num('CLASSNUMBER')
        cls = h['classes'].get(cn, str(cn) if cn is not None else '')
        pos = kla_to_cam(xr, yr) if xr is not None and yr is not None else None
        out.append(_defect(wafer, (int(xi) - mx, int(yi) - my), pos, cls, photo, tool, f'{wafer}|{n}|{did}',
                           dict(XINDEX=int(xi), YINDEX=int(yi), XREL=xr, YREL=yr, DEFECTID=did, **more)))
    return dict(wafer=wafer, defects=out, plan={(p[0] - mx, p[1] - my) for p in plan}, mtime=os.path.getmtime(path),
                pitch=tuple(h['pitch']) if h['pitch'] and min(h['pitch']) > 0 else None)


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
    """보정 초점: 25 µm 원 안 결함 자리가 가장 많은 매칭 → 50 µm 안 가운데 값 두 번. 없으면 None. m = 보정 초점에 모인 매칭."""
    if not R:
        return None
    grid = {}
    for k, x in enumerate(R):
        grid.setdefault((math.floor(x['d'][0] / CIRC), math.floor(x['d'][1] / CIRC)), []).append(k)

    def near(c, r):
        gx, gy, n = math.floor(c[0] / CIRC), math.floor(c[1] / CIRC), math.ceil(r / CIRC)
        ks = [k for i in range(gx - n, gx + n + 1) for j in range(gy - n, gy + n + 1) for k in grid.get((i, j), ())]
        return [R[k] for k in sorted(ks) if dist(R[k]['d'], c) <= r]     # 차례 = R 차례(시안과 같은 가운데 값, 같은 동점)
    best, bn = None, 0
    for a in R:
        n = len({_spot(b) for b in near(a['d'], CIRC)})
        if n > bn:
            bn, best = n, a['d']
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


def analyze(layers, cfg, picks=None, order=None):
    """Lot 하나 판정(시안 buildLot + rejudge). layers = [{key, defects, maps, has?}](아래 → 위, 자료 있는 Layer 만 = Lot 전체에 자료 없는 Layer 는 건너뜀).

    picks = {Layer 매칭 id: {'fix': {아래 결함 key: 위 결함 key | None}, 'jc': {…}, 'done': 수동 보정 [확인] 함}}.
    order = Wafer 차례(Slot 차례), 없으면 이름 차례.
    Layer 매칭 = 자료 있는 이웃 Layer 둘 × 호기 짝(12-09: 같은 호기 = 보정 초점 하나, 호기가 다르면 짝마다 따로).
    → {pairs, res: {Layer: {번호: {st, lo, ll, dd, bd?, out?, y?, gap?, nj?}}}, base: {Layer: {Wafer: (x, y)}}, chains, cfg, cls: {Layer 매칭 id: classify 결과}}
    base = 맨 아래 Layer 기준까지 더한 보정 값(Wafer 마다, 보정 값 없는 Layer 매칭 = 0 더함).
    """
    cfg, picks = check_cfg(cfg), picks or {}
    keys = [L['key'] for L in layers]
    has = [_has(L) for L in layers]
    y1 = [set(L.get('y100') or ()) for L in layers]
    order = list(order) if order else sorted(set().union(*has)) if has else []
    oi = {w: k for k, w in enumerate(order)}
    byw = []
    for L in layers:
        m = {}
        for i, d in enumerate(L['defects']):
            m.setdefault(d['w'], []).append(i)
        byw.append(m)
    PR = []
    for a in range(len(layers) - 1):
        b = a + 1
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
        p['applied'] = bool(got.get('done'))           # 수동 보정 [확인] 함(시안 DONE). 보정 값은 수동 보정 필요일 때만
        p['corr'], p['mode'], p['drop'] = None, None, []
        if p['applied'] and is_man(C):
            dof = {(x['lo'], x['up']): x for x in C['all']}
            plan = pick_plan([dof[(i, j)] for i, j in p['pick'].items() if j is not None and (i, j) in dof])
            p['mode'], p['corr'] = plan['mode'], plan['corr']
            for x in plan.get('drop') or ():
                p['pick'][x['lo']] = None
                p['drop'].append(x['lo'])
        p['cur'] = C['F']['c'] if C['st'] == 'auto' else p['corr'] if p['applied'] and is_man(C) else None
    # 판정: Layer 매칭마다 → 여러 Layer 한 자리(맨 아래 Layer 기준 + 보정 값 더하기) → 건너뛴 비교, 판정 못 함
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

    def grp(b, w):
        Gs = [p for p in PR if p['b'] == b]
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
            if k:
                g = grp(k, w)
                v = g['cur'] if g else None
                if v is not None:
                    c[0] += v[0]
                    c[1] += v[1]
            base[keys[k]][w] = (c[0], c[1])
    # 바로 아래 Layer 에 이 Wafer 결함이 없음 = 그 아래 결함 있는 Layer 와 한 자리 좌표로 비교(사이 Layer 매칭이 모두 보정 값 있을 때만)
    # shortcut: 같은 Die 끼리만 비교(시안 = Die 칸 자리로 옆 Die 도), Die 경계 50 µm 안 결함이 실제로 나오면 Die 크기로 한 자리 좌표를 만들 것
    for p in PR:
        a, b = p['a'], p['b']
        for w in sorted(p['ws'], key=lambda w: oi.get(w, 1e9)):
            if byw[a].get(w) or not byw[b].get(w):
                continue
            if not any(byw[k].get(w) for k in range(a + 1)) and any(w in y1[k] for k in range(a + 1)):
                continue        # 아래 Layer 가 YLD 100(결함 없음) = 자료 있음, 이 Layer 에서 처음(판정 못 함 아님)
            k, miss = a, (None if p['cur'] is not None else p)
            while not miss and k > 0 and not byw[k].get(w):
                q = grp(k, w)
                if q is None or q['cur'] is None:
                    miss = q or p
                k -= 1
            if miss or not byw[k].get(w):
                for j in byw[b][w]:
                    r = res[keys[b]][j]
                    if layers[b]['defects'][j]['pos'] is not None and r['st'] == 'n':
                        r['nj'] = miss['id'] if miss else '-'     # '-' = 아래 Layer 에 이 Wafer 자료 없음
                continue

            def B(L, d):
                c = base[keys[L]][w]
                return (d['pos'][0] - c[0], d['pos'][1] - c[1])
            for j in byw[b][w]:
                u = layers[b]['defects'][j]
                if u['pos'] is None:
                    continue
                best, bd = None, cfg['judge']
                for i in byw[k][w]:
                    d = layers[k]['defects'][i]
                    if d['pos'] is None or d['die'] != u['die']:
                        continue
                    q = dist(B(b, u), B(k, d))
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
    return dict(pairs=out, res=res, base=base, chains=chains(keys, links), cfg=cfg, cls={p['id']: p['C'] for p in PR})   # cls = 시험 기록(all, Q)


def _focus_out(F, lo, up):
    if not F:
        return None
    return dict(c=list(F['c']), spots=F['spots'], wafers=F['wafers'], defs=F['defs'], n=F['n'],
                members=[[lo[x['lo']]['key'], up[x['up']]['key']] for x in F['m']])


def _cards(p, layers, res, cfg, kind):
    """사진 매칭 창 기준 사진: fix = 후보 Q 의 아래 결함(추천 = 가장 가까운 위 결함), jc = 관통 판정 확인 필요 결함의 아래 결함.
    후보 = 같은 Wafer, 같은 Die 위 결함 중 수동 보정시 사진 매칭 후보 범위 안, 가까운 순(fix = 기본 값 또는 보정 초점에서, jc = 보정한 자리에서)."""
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
    out = []
    for i, rec in by.values():
        L = lo[i]
        cs = []
        for j, u in enumerate(up):
            if u['w'] != L['w'] or u['die'] != L['die'] or u['pos'] is None or L['pos'] is None:
                continue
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


def plan_preview(layers, cfg, picks, pid, kind, sel):
    """사진 매칭 창 [확인] 전(시안 refreshPick): 이 창에서 고른 것 sel = {아래 key: 위 key | None} → 보정 값, 두 곳, 적은 쪽, 확인하면 관통 수, 막는 까닭.

    fix: 2개 이상 = [확인]. 못 고르면 기준 사진을 모두 정했을 때만 1개 = 매칭 1개로 보정, 0개 = 관통 없음. 기본 값 밖 사진 1개만 = 막음(12-11 다섯째).
    jc: 보정 값 그대로, 고르지 않은 기준 사진 = 매칭 없음.
    → {mode, corr, n(고른 매칭 수), tie(곳마다 아래 key), drop(아래 key), t(확인하면 관통 수, 이 Layer 매칭), un(고르지 않은 기준 사진 수), ok, block(막는 까닭: 'few' | 'out1' | 'tie' | ''),
       win(확인하면 저장할 매칭 {아래 key: 위 key | None}, 적은 쪽 = None)}
    """
    cfg = check_cfg(cfg)
    cur = analyze(layers, cfg, picks)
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
        trial = {**picks, pid: dict(fix=dict(win), done=True)}
    else:
        pl = dict(mode='keep', corr=p['corr'])
        old = picks.get(pid) or {}
        trial = {**picks, pid: {**old, 'jc': win}}
    for x in pl.get('drop') or ():
        win[lo[x['lo']]['key']] = None
    t = None
    if block in ('', 'tie') and pl['mode'] != 'tie':
        after = analyze(layers, cfg, trial)
        q = next(x for x in after['pairs'] if x['id'] == pid)
        t = q['count']['t']
    r = dict(mode=pl['mode'], corr=list(pl['corr']) if pl.get('corr') is not None else None, n=yes, un=un, ok=not block, block=block, t=t, win=win)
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
           'plan_preview']
