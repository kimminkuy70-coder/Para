"""KLA Wafer Map — KLA 스캔 결과(.001 = KLARF 1.2) 읽기(헤드리스, **읽기 전용**).

소유자 결정 = docs/feature/이어서_하기.md '소유자 결정'(2026-12-01 ~ 12-02). 출발점 = tools/klarf_probe.py(같은 토큰 읽기).

- KLARF 찾기 = 파일 첫 글자가 'FileVersion'(확장자로 찾지 않음 — 리뷰 폴더 KLARF 는 확장자가 없다).
  'Record FileRecord' 로 시작하면 KLARF 1.8(문법이 다름) = '읽지 못한 파일'.
- 구분: 원본 = 이름이 '.001' 로 끝남, 리뷰 = 이름 = WaferID 이고 폴더 이름 = WaferID, 그 밖 = 알 수 없음(그리기는 같게).
- 한 줄 = DefectRecordSpec 열 이름대로(IMAGECOUNT 다음 IMAGELIST = 첫 수 k + 2k 개). 사진 = 바로 앞 TiffFileName,
  사진 있음 = IMAGECOUNT > 0 이고 그 이름의 파일이 같은 폴더에 있음(소유자 6번).
- 폴더, 파일은 **읽기만** 한다(scandir, open 'rb' 만). 쓰기, 이름 바꾸기, 지우기 코드는 이 파일에 두지 않는다
  (tests/test_klamap.py 가 확인). 저장(지도 PNG, defect CSV)은 desktop_klamap 이 로컬 결과 폴더에만 한다.
"""
from __future__ import annotations

import csv
import io
import os
import re

TOKEN = re.compile(r'"[^"]*"|;|[^\s;]+')
MAX_KLARF = 64 * 1024 * 1024      # 한 파일 한도(실제 = 수 KB ~ 수백 KB)
MAX_WALK = 2_000_000              # 걸어 볼 항목 한도(defect_fs 와 같음)
MAX_PHOTO = 2_800_000             # 사진 한 장(base64 로 4 MB IPC 안)
# KLARF 가 될 수 없는 것은 열지 않고 건너뜀(사진, .pass, Thumbs.db — 폴더 대부분이 사진이라 네트워크 폴더에서 빠르게).
SKIP_EXT = {
    '.jpg', '.jpeg', '.png', '.bmp', '.gif', '.tif', '.tiff', '.pass', '.db',
    '.txt', '.csv', '.xlsx', '.xls', '.ini', '.dat', '.flt', '.md', '.log',
    '.zip', '.htm', '.html', '.xml', '.json', '.pdf',
}
# 화면에 보내는 defect 열(차례 = 화면 KlaWaferMap.tsx Row): ROW_COLS + 사진 이름 + 사진 있음 + ROW_MORE
ROW_COLS = ('DEFECTID', 'X', 'Y', 'XREL', 'YREL', 'XINDEX', 'YINDEX', 'XSIZE', 'YSIZE',
            'CLASSNUMBER', 'CLUSTERNUMBER', 'CHANNELID', 'INTENSITY')
ROW_MORE = ('DEFECTAREA', 'DSIZE')


class KlarfError(ValueError):
    pass


def sniff(path) -> str:
    """'1.2' = KLARF 1.2 후보, '1.8' = KLARF 1.8(지원 안 함), '' = KLARF 아님."""
    try:
        with open(path, 'rb') as f:
            head = f.read(32)
    except OSError:
        return ''
    if head.startswith(b'FileVersion'):
        return '1.2'
    if head.startswith(b'Record FileRecord'):
        return '1.8'
    return ''


def read_text(path) -> str:
    size = os.path.getsize(path)
    if size > MAX_KLARF:
        raise KlarfError(f'파일이 너무 큽니다 ({size:,} byte)')
    with open(path, 'rb') as f:
        return f.read().decode('latin-1')


def _unq(s):
    return s[1:-1].strip() if len(s) >= 2 and s[0] == '"' and s[-1] == '"' else s


def _num(s):
    try:
        v = float(s)
    except (TypeError, ValueError):
        return None
    return int(v) if v.is_integer() and abs(v) < 2 ** 53 else v


def parse(text: str) -> dict:
    """KLARF 1.2 글 → {'hdr': {키: [토큰]}, 'spec': [열], 'defects': [{열: 글자}, …], 'summary': [..]}.

    defect 마다 'IMAGECOUNT'(int), 'IMAGELIST'(글자 목록), 'image'(사진 이름 또는 None).
    """
    t = TOKEN.findall(text)
    i, hdr, spec, defects, tiff, summary = 0, {}, [], [], None, None

    def to_semicolon(j):
        while j < len(t) and t[j] != ';':
            j += 1
        return j

    while i < len(t):
        k = t[i]
        i += 1
        if k == 'DefectRecordSpec':
            n = int(t[i])
            spec = t[i + 1:i + 1 + n]
            i = to_semicolon(i + 1 + n) + 1
        elif k == 'TiffFileName':
            tiff = _unq(t[i]) if i < len(t) else None
            i = to_semicolon(i) + 1
        elif k == 'DefectList':
            if 'IMAGECOUNT' not in spec or spec[-1] != 'IMAGELIST':
                raise KlarfError('DefectRecordSpec 에 IMAGECOUNT, IMAGELIST 가 없습니다')
            nfix = spec.index('IMAGECOUNT')
            while i < len(t) and t[i] != ';':
                if t[i] == 'TiffFileName':        # 목록 안에 끼어 있는 사진 이름(목록을 끊고 다시 여는 파일도 위에서 읽음)
                    tiff = _unq(t[i + 1]) if i + 1 < len(t) else None
                    i = to_semicolon(i + 1) + 1
                    continue
                row = t[i:i + nfix + 2]
                if len(row) < nfix + 2 or ';' in row:
                    raise KlarfError(f'DefectList 줄을 읽지 못했습니다 (defect {len(defects) + 1})')
                d = dict(zip(spec[:nfix], row[:nfix]))
                try:
                    count, n_img = int(row[nfix]), int(row[nfix + 1])
                except ValueError as exc:
                    raise KlarfError(f'IMAGECOUNT 를 읽지 못했습니다 (defect {len(defects) + 1})') from exc
                d['IMAGECOUNT'] = count
                d['IMAGELIST'] = t[i + nfix + 1:i + nfix + 2 + 2 * n_img]   # 파일 글자 그대로(첫 수 k 포함)
                i += nfix + 2 + 2 * n_img
                d['image'] = tiff if count > 0 else None
                defects.append(d)
            i += 1
        elif k == 'SummaryList':
            j = to_semicolon(i)
            summary = t[i:j]
            i = j + 1
        elif k == 'EndOfFile':
            break
        elif k == ';':
            continue
        else:
            j = to_semicolon(i)
            hdr[k] = t[i:j]
            i = j + 1
    ver = hdr.get('FileVersion', [])
    if ver[:2] != ['1', '2']:
        raise KlarfError(f"KLARF 1.2 가 아님 (FileVersion {' '.join(ver) or '없음'})")
    if not spec:
        raise KlarfError('DefectRecordSpec 이 없습니다')
    return {'hdr': hdr, 'spec': spec, 'defects': defects, 'summary': summary}


def header(k: dict) -> dict:
    """지도, 목록에 쓰는 머리 값(없으면 None)."""
    h = k['hdr']

    def one(key, n=0):
        v = h.get(key)
        return _unq(v[n]) if v and len(v) > n else None

    def pair(key):
        v = h.get(key) or []
        a, b = (_num(v[0]) if len(v) > 0 else None), (_num(v[1]) if len(v) > 1 else None)
        return [a, b] if a is not None and b is not None else None

    tp = h.get('SampleTestPlan') or ['0']
    plan = []
    try:
        for j in range(int(tp[0])):
            plan.append([int(tp[1 + 2 * j]), int(tp[2 + 2 * j])])
    except (ValueError, IndexError):
        plan = []
    cl = h.get('ClassLookup') or ['0']
    classes = {}
    try:
        for j in range(int(cl[0])):
            classes[int(cl[1 + 2 * j])] = _unq(cl[2 + 2 * j])
    except (ValueError, IndexError):
        pass
    size = h.get('SampleSize') or []
    slot = one('Slot')
    station_toks = [v.strip().strip('"').strip("'") for v in (h.get('InspectionStationID') or []) if v.strip().strip('"').strip("'")]
    station = station_toks[-1] if station_toks else ''
    return dict(ts=stamp(' '.join(h.get('ResultTimestamp') or [])), lot=one('LotID') or '', wafer=one('WaferID') or '', device=one('DeviceID') or '', step=one('StepID') or '',
                station=station,
                slot=int(slot) if slot and slot.isdigit() else None,
                orient=(one('OrientationMarkLocation') or '').upper(), mirrored=(one('CoordinatesMirrored') or '').upper(),
                pitch=pair('DiePitch'), center=pair('SampleCenterLocation'), origin=pair('DieOrigin') or [0, 0],
                diameter=_num(size[1]) if len(size) > 1 else None, plan=plan, classes=classes)


def kind(path, wafer: str) -> str:
    """'org' = 이름이 .001 로 끝남, 'rev' = 이름 = WaferID 이고 폴더 이름 = WaferID (OCR 단축 포함), 'unk' = 그 밖."""
    name = os.path.basename(str(path))
    if name.lower().endswith('.001'):
        return 'org'
    parent = os.path.basename(os.path.dirname(os.path.abspath(str(path))))
    if wafer and name == wafer and parent == wafer:
        return 'rev'
    if '.' not in name and parent and len(name) >= 6 and len(parent) >= 6:
        if name == parent or name in parent or parent in name:
            if not wafer or wafer in name or name in wafer or wafer in parent or parent in wafer:
                return 'rev'
    return 'unk'


def rows(k: dict, here: set) -> list:
    """화면용 defect 줄: ROW_COLS 값(숫자) + 사진 이름('' = 없음) + 사진 있음(1 = 폴더에 그 파일이 있음)."""
    low = {n.lower() for n in here}
    out = []
    for d in k['defects']:
        img = d['image'] if d['IMAGECOUNT'] > 0 and d['image'] else ''
        ok = 1 if img and (img in here or img.lower() in low) else 0
        out.append([_num(d.get(c)) for c in ROW_COLS] + [img, ok] + [_num(d.get(c)) for c in ROW_MORE])
    return out


def stamp(t: str) -> str:
    """ResultTimestamp 'MM-DD-YY HH:MM:SS' → 'YYYY-MM-DD HH:MM'(목록에 보이는 스캔 시각). 다른 꼴은 글자 그대로."""
    m = re.fullmatch(r'(\d{1,2})-(\d{1,2})-(\d{2}|\d{4})\s+(\d{1,2}):(\d{2})(?::\d{2})?', t.strip())
    if not m:
        return t.strip()
    mo, d, y, hh, mm = m.groups()
    return f"{('20' + y) if len(y) == 2 else y}-{int(mo):02d}-{int(d):02d} {int(hh):02d}:{mm}"


def place(path, kind_: str, root) -> tuple:
    """(Lot 폴더, Layer 폴더) — 소유자 12-03 '넣은 폴더 아래만 읽음, 이름이 같다고 합치지 않음'. 경로 글자만 본다(폴더를 열지 않음).

    리뷰 = 파일이 WaferID 폴더 안 → Layer 폴더 = WaferID 폴더를 든 폴더, Lot 폴더 = 그 위. 원본, 알 수 없음 = Lot 폴더 = 파일이 든 폴더의 위, Layer 없음('').
    넣은 폴더(root)보다 위로는 올라가지 않는다(올라가면 root).
    """
    root = os.path.normpath(str(root))
    rk = os.path.normcase(root)

    def inside(p):
        k = os.path.normcase(p)
        return k == rk or k.startswith(rk.rstrip(os.sep) + os.sep)

    def up(p):
        q = os.path.dirname(p)
        return q if q != p and inside(q) else root

    top = os.path.dirname(os.path.normpath(str(path)))
    if kind_ == 'rev':
        layer = up(top) if os.path.normcase(top) != rk else root
        return (root if os.path.normcase(layer) == rk else up(layer)), layer
    return (root if os.path.normcase(top) == rk else up(top)), ''


def walk(root, cancel=None, progress=None):
    """root 아래 KLARF 후보 → ([(경로, '1.2'|'1.8')], {폴더: 파일 이름 set}). 폴더, 파일 이름 차례로(같은 결과)."""
    found, names, seen = [], {}, 0
    for top, dirs, files in os.walk(str(root), followlinks=False):
        if cancel is not None and cancel():
            break
        dirs.sort()
        seen += len(dirs) + len(files)
        if seen > MAX_WALK:
            raise ValueError(f'항목이 너무 많습니다 ({MAX_WALK:,}개 넘음). 더 아래 폴더를 고르세요.')
        names[top] = set(files)
        for n in sorted(files):
            if os.path.splitext(n)[1].lower() in SKIP_EXT:
                continue
            p = os.path.join(top, n)
            v = sniff(p)
            if v:
                found.append((p, v))
        if progress:
            progress(len(found), top)
    return found, names


def csv_text(items) -> str:
    """저장 CSV(엑셀에서 바로 열리게 BOM). items = [(wafer 정보 dict, KLARF dict, [defect 줄 번호])].

    열 = Lot, Slot, WaferID, 구분, 파일 + DefectRecordSpec 열 그대로(값 = 파일 글자 그대로) + TiffFileName, 사진(O/X).
    """
    spec = []
    for _, k, _ in items:
        for c in k['spec']:
            if c not in spec:
                spec.append(c)
    buf = io.StringIO()
    w = csv.writer(buf, lineterminator='\r\n')
    w.writerow(['Lot', 'Slot', 'WaferID', '구분', '파일', *spec, 'TiffFileName', '사진'])
    names = {'org': '원본', 'rev': '리뷰', 'unk': '알 수 없음'}
    for info, k, picks in items:
        for n in picks:
            d = k['defects'][n]
            vals = [' '.join(d.get(c)) if c == 'IMAGELIST' else (str(d['IMAGECOUNT']) if c == 'IMAGECOUNT' else d.get(c, ''))
                    for c in spec]
            w.writerow([info['lot'], info['slot'] if info['slot'] is not None else '', info['wafer'], names[info['kind']],
                        info['path'], *vals, d['image'] or '', 'O' if info['photo_ok'][n] else 'X'])
    return '﻿' + buf.getvalue()
