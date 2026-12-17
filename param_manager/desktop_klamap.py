"""Web UI adapter for KLA › Wafer Map (`klm_*`, 화면 frontend/src/KlaWaferMap.tsx).

여러 폴더(소유자 12-03 시안 확정): 엔진 메모리의 세션 하나 = 넣은 폴더 여러 개 + 그 아래 .001 전부.
  klm_add(root)           → 폴더 하나 더 넣기(작업 스레드, [중단] = klm_stop = 넣지 않음). 넣은 폴더의 상위 폴더 = 하나로 합침,
                            넣은 폴더 안 폴더 = 거부. 이미 읽은 파일은 다시 읽지 않음. 결과 = 세션 전체 + added, merged, root
  klm_remove(root)        → 넣은 폴더 하나 빼기(그 아래 wafer 모두)
  klm_clear()             → 모두 빼기
  klm_state()             → 세션 전체 {roots, wafers, bad, fixes, cancelled}
  klm_fix(set)            → 확인 필요 결정 기억/지우기(이 PC 로컬 Cache JSON 하나, 원본 폴더, OneDrive 에는 쓰지 않음)
  klm_wafer(id)           → 그 wafer 의 지도 머리 + defect 줄(메모리에서)
  klm_raw(kind, id)       → 원문 줄(읽기 전용 창, 중복 비교), kind = 'wafer' | 'bad'
  klm_photo(id, name)     → 그 defect 사진 바이트(base64), 이름은 그 wafer 의 TiffFileName 중 하나만
  klm_save(name, png, picks) → 로컬 결과 폴더 `KLA WaferMap\\` 에 `<name>_map.png` + `<name>_defects.csv`
  klm_put(id, n, data)    → 엑셀에 넣을 줄인 사진(화면이 canvas 로 만듦, 추가 패키지 금지라 엔진은 사진을 줄이지 못함) 잠시 보관
  klm_export(kind, name, picks, orig, labels) → ☑ defect 를 로컬 `KLA WaferMap\\` 의 새 파일 하나로(xlsx = 정보 + 사진 칸, zip = 사진 파일 그대로)
  klm_stop()              → 폴더 걷기 멈춤

wafer 번호(id) = 세션 안 번호, 폴더를 빼도 다른 wafer 번호는 그대로. key = 파일 서명(경로, 크기, 수정 시각) = 확인 필요 결정을 기억하는 열쇠
(파일이 바뀌면 결정이 맞지 않음 = 다시 물음).

안전(소유자 2026-12-02 "원본 파일 절대 훼손 금지"): 넣은 폴더, .001, 사진은 **읽기만**(klamap.py, 여기서도 open 'rb', scandir 만).
쓰기 = klm_save, klm_export(로컬 결과 폴더, 넣은 폴더 안, OneDrive, 네트워크 거부 = batchreport_store.local_root) + klm_fix(로컬 Cache).
폴더 열기(탐색기)는 넣은 폴더 안만(`allows`, desktop_open), 파일 내용은 화면의 읽기 전용 창으로만 보여 준다.
세션 바꾸기(add, remove, clear)는 새 dict, list 를 만들어 한 번에 바꾼다(입력 줄의 klm_wafer, klm_photo 가 작업 스레드와 겹쳐도 안전).
"""
from __future__ import annotations

import base64
import binascii
import json
import os
import re
import tempfile
import threading
import time
import zipfile
from pathlib import Path

from . import atomicfile, batchreport_store, colorgray, desktop_progress, klamap, localdirs, wafermap
from .commonality import folder_created
from .desktop_wafermap import clean_name, MAX_OUTPUT

OUT_DIR = 'KLA WaferMap'
FIX_FILE = 'kla_wafermap_fixes.json'
MAX_RAW = 3_000_000           # 원문 글자 한도(4 MB IPC 안), 넘으면 앞부분만
MAX_PICKS = 2_000_000
MAX_EXPORT = 200_000          # 엑셀, zip 한 번에 defect 수
MAX_FILE = 64 * 1024 * 1024   # 저장에 넣을 사진 한 장(원본 그대로)
MAX_STAGED = 512 * 1024 * 1024
MAX_FIXES = 200_000
FIX_KINDS = {'wf': {'dir': str}, 'slot': {'slot': int}, 'keep': {}, 'split': {}, 'rot': {}, 'flat': {},
             'name': {'name': str}, 'use': {'key': str}, 'drop': {}}
KIND_NAME = {'org': '원본', 'rev': '리뷰', 'unk': '알 수 없음'}
# 엑셀 열(제목, 폭 px) — 값 = .001 값 그대로(소유자 12-03 시안 11번)
XL_COLS = [('Lot 폴더', 110), ('LotID', 90), ('Layer (StepID)', 100), ('구분', 56), ('Slot', 44), ('WaferID', 110), ('DEFECTID', 70),
           ('XINDEX', 56), ('YINDEX', 56), ('X (µm)', 90), ('Y (µm)', 90), ('XREL (µm)', 80), ('YREL (µm)', 80), ('XSIZE (µm)', 72),
           ('YSIZE (µm)', 72), ('DEFECTAREA (µm²)', 100), ('DSIZE (µm)', 72), ('CLASSNUMBER', 84), ('분류 이름', 110),
           ('CLUSTERNUMBER', 100), ('CHANNELID', 72), ('INTENSITY', 72), ('OrientationMarkLocation', 100), ('사진 파일', 220),
           ('사진', 260), ('.001 파일', 360)]
XL_VALS = ('DEFECTID', 'XINDEX', 'YINDEX', 'X', 'Y', 'XREL', 'YREL', 'XSIZE', 'YSIZE', 'DEFECTAREA', 'DSIZE', 'CLASSNUMBER')
XL_PHOTO = [c for c, _ in XL_COLS].index('사진')
IMG_H = 200                   # 사진 줄 높이(px)
SHRINK_W = 640                # 화면이 줄이는 사진 폭(klm_put 이 받는 것)


def _key(p):
    return os.path.normcase(os.path.normpath(os.path.abspath(str(p))))


def _under(p, root) -> bool:
    a, r = _key(p), _key(root)
    return a == r or a.startswith(r.rstrip(os.sep) + os.sep)


def _file_safe(t: str) -> str:
    return re.sub(r'[\\/:*?"<>|\x00-\x1f]', '_', t).strip().rstrip('.') or '_'


class DesktopKlaMap:
    roots: list = []          # 넣은 폴더 — DesktopOpen 이 폴더 열기, 탐색기에서 선택만 허용(파일 내용은 안 엶)

    def __init__(self, config=None):
        self.config = config
        self.root_list = []   # 넣은 폴더(넣은 차례)
        self.wafers = {}      # id → {info, klarf, header, rows, photo_ok}
        self.order = []       # id 차례(넣은 차례)
        self.bad = []         # [{path, folder, file, why, src}]
        self.seq = 0
        self.born = {}        # Lot 폴더 → 만든 날짜(폴더 속성, 한 번만 읽음)
        self._fixes = None    # 확인 필요 결정(처음 쓸 때 로컬 파일에서)
        self.staged = {}      # (id, n) → 줄인 사진 JPEG(klm_put)
        self.cancel = threading.Event()

    @staticmethod
    def allows(path) -> bool:
        """글자 비교만(장비 공유를 다시 열지 않음): 넣은 폴더 자체 또는 그 아래."""
        return any(_under(path, r) for r in DesktopKlaMap.roots)

    # ------------------------------------------------------------ helpers
    def _w(self, params):
        i = params.get('id')
        if type(i) is not int or i not in self.wafers:
            raise ValueError('wafer 번호를 확인하세요')
        return self.wafers[i]

    def _local(self):
        return Path(self.config.local_state()['root']) if self.config else None

    def _fix_path(self):
        local = self._local()
        return Path(localdirs.cache_dir(str(local))) / FIX_FILE if local else None

    @property
    def fixes(self) -> dict:
        if self._fixes is None:
            self._fixes, p = {}, self._fix_path()
            try:
                data = json.loads(p.read_text(encoding='utf-8')) if p and p.is_file() else {}
                if isinstance(data, dict) and isinstance(data.get('fixes'), dict):
                    self._fixes = data['fixes']
            except (OSError, ValueError):
                pass              # 깨진 기억 = 다시 물음(원본에는 영향 없음)
        return self._fixes

    def _place(self, info, root):
        """넣은 폴더(root) 기준 Lot, Layer 폴더와 그 밖 위치 글자를 다시 매김(상위 폴더를 넣어 합칠 때도)."""
        lot_dir, layer_dir = klamap.place(info['path'], info['kind'], root)
        if lot_dir not in self.born:
            self.born[lot_dir] = folder_created(lot_dir)
        return dict(info, src=root, folder=self._rel_to(root, info['dir']), lotDir=lot_dir, layerDir=layer_dir,
                    layer=os.path.basename(layer_dir), lotAt=self.born[lot_dir])

    @staticmethod
    def _rel_to(root, top):
        try:
            r = os.path.relpath(top, str(root))
        except ValueError:
            return top
        return '' if r == '.' else r

    def state(self, **extra):
        return dict(roots=list(self.root_list), wafers=[self.wafers[i]['info'] for i in self.order], bad=list(self.bad),
                    fixes=dict(self.fixes), **{'cancelled': False, **extra})

    def _commit(self, roots, wafers, order, bad):
        self.root_list, self.wafers, self.order, self.bad = roots, wafers, order, bad
        DesktopKlaMap.roots[:] = roots
        self.staged = {k: v for k, v in self.staged.items() if k[0] in wafers}

    # ------------------------------------------------------------ 폴더 넣기, 빼기
    def add(self, params):
        root = params.get('root')
        if set(params) - {'root'} or not isinstance(root, str) or not root.strip() or len(root) > 1024 or '\0' in root:
            raise ValueError('폴더를 확인하세요')
        path = os.path.normpath(os.path.abspath(root.strip()))
        if not os.path.isdir(path):
            raise ValueError('폴더를 찾을 수 없습니다. 장비 공유는 탐색기로 먼저 연결하세요.')
        for r in self.root_list:
            if _key(r) == _key(path):
                raise ValueError(f'이미 추가한 폴더입니다: {r}')
            if _under(path, r):
                raise ValueError(f'이미 추가한 폴더 안입니다: {r}')
        merged = [r for r in self.root_list if _under(r, path)]
        self.cancel.clear()
        found, names = klamap.walk(path, self.cancel.is_set,
                                   lambda n, top: desktop_progress.report(f'.001 찾는 중, {n}개 ({os.path.basename(top) or top})'))
        have = {_key(w['info']['path']) for w in self.wafers.values()} | {_key(b['path']) for b in self.bad}
        new_w, new_bad = [], []
        for k, (p, ver) in enumerate(found):
            if self.cancel.is_set():
                break
            if k % 10 == 0:
                desktop_progress.report(f'.001 읽는 중, {k + 1} / {len(found)}')
            if _key(p) in have:
                continue
            top, name = os.path.split(p)
            try:
                if ver != '1.2':
                    raise klamap.KlarfError(f'KLARF {ver} 는 지원하지 않습니다 (KLARF 1.2 만)')
                kl = klamap.parse(klamap.read_text(p))
                st = os.stat(p)
            except (OSError, ValueError) as exc:
                new_bad.append(dict(path=p, folder=top, file=name, why=str(exc), src=path))
                continue
            h = klamap.header(kl)
            rows = klamap.rows(kl, names.get(top, set()))
            info = dict(key=f'{_key(p)}|{st.st_size}|{int(st.st_mtime)}', ts=h['ts'], orient=h['orient'], mirrored=h['mirrored'],
                        path=p, dir=top, file=name, kind=klamap.kind(p, h['wafer']), lot=h['lot'], wafer=h['wafer'], slot=h['slot'],
                        device=h['device'], step=h['step'], station=h.get('station', ''),
                        map=dict(pitch=h['pitch'], center=h['center'], dies=len(h['plan'])) if h['pitch'] and h['center'] else None,
                        n=len(rows), photos=sum(r[14] for r in rows), size=st.st_size)
            new_w.append(dict(info=info, klarf=kl, header=h, rows=rows, photo_ok=[r[14] for r in rows]))
        if self.cancel.is_set():
            return self.state(cancelled=True, added=0, merged=[], root=path)     # 중단 = 넣지 않음
        if not found:
            raise ValueError(f'.001 을 찾지 못했습니다: {path}')
        wafers = {}
        for i in self.order:                  # 합친 폴더 아래 wafer = 새 넣은 폴더 기준으로 다시 매김
            w = self.wafers[i]
            wafers[i] = dict(w, info=self._place(w['info'], path)) if w['info']['src'] in merged else w
        order = list(self.order)
        for w in new_w:
            i, self.seq = self.seq, self.seq + 1
            wafers[i] = dict(w, info=self._place(dict(w['info'], id=i), path))
            order.append(i)
        bad = [dict(b, src=path) if b['src'] in merged else b for b in self.bad] + new_bad
        self._commit([r for r in self.root_list if r not in merged] + [path], wafers, order, bad)
        return self.state(added=len(new_w), merged=merged, root=path)

    def remove(self, params):
        root = params.get('root')
        if set(params) != {'root'} or root not in self.root_list:
            raise ValueError('뺄 폴더를 확인하세요')
        keep = [i for i in self.order if self.wafers[i]['info']['src'] != root]
        self._commit([r for r in self.root_list if r != root], {i: self.wafers[i] for i in keep}, keep,
                     [b for b in self.bad if b['src'] != root])
        return self.state()

    def clear(self, params=None):
        self._commit([], {}, [], [])
        return self.state()

    def fix(self, params):
        """확인 필요 결정: set = {열쇠: 결정 또는 null(지움)}. 결정 꼴 = 화면 KlaWaferMap.tsx Fix."""
        got = params.get('set')
        if set(params) != {'set'} or not isinstance(got, dict) or len(got) > 10_000:
            raise ValueError('정한 것을 확인하세요')
        for k, v in got.items():
            if not isinstance(k, str) or not k or len(k) > 20_000 or '\0' in k:
                raise ValueError('정한 것을 확인하세요')
            if v is None:
                continue
            spec = FIX_KINDS.get(v.get('t')) if isinstance(v, dict) else None
            if spec is None or set(v) != {'t', *spec} or any(type(v[f]) is not t for f, t in spec.items()):
                raise ValueError('정한 것을 확인하세요')
            if v['t'] == 'slot' and not 0 <= v['slot'] <= 999 or v['t'] in ('wf', 'name', 'use') and \
                    not 0 < len(v[next(iter(spec))].strip()) <= 4096:
                raise ValueError('정한 것을 확인하세요')
        fixes = dict(self.fixes)
        for k, v in got.items():
            if v is None:
                fixes.pop(k, None)
            else:
                fixes[k] = v
        if len(fixes) > MAX_FIXES:
            raise ValueError('정한 것이 너무 많습니다')
        p = self._fix_path()
        if p:
            p.parent.mkdir(parents=True, exist_ok=True)
            atomicfile.write_json(str(p), {'schema': 1, 'fixes': fixes})
        self._fixes = fixes
        return self.state()

    # ------------------------------------------------------------ 한 wafer
    def wafer(self, params):
        if set(params) != {'id'}:
            raise ValueError('wafer 를 확인하세요')
        w = self._w(params)
        return dict(id=params['id'], header=w['header'], rows=w['rows'], cols=list(klamap.ROW_COLS))

    def raw(self, params):
        if set(params) != {'kind', 'id'} or params.get('kind') not in ('wafer', 'bad'):
            raise ValueError('원문 요청을 확인하세요')
        if params['kind'] == 'wafer':
            p = self._w(params)['info']['path']
        else:
            i, bad = params.get('id'), self.bad
            if type(i) is not int or not 0 <= i < len(bad):
                raise ValueError('파일 번호를 확인하세요')
            p = bad[i]['path']
        with open(p, 'rb') as f:
            data = f.read(MAX_RAW + 1)
        text = data[:MAX_RAW].decode('latin-1')
        return dict(path=p, name=os.path.basename(p), lines=text.splitlines(), truncated=len(data) > MAX_RAW)

    @staticmethod
    def _photo_path(w, name):
        """그 wafer 의 사진 이름 하나 → 폴더 안 파일 경로(대소문자 다르면 폴더 목록에서). 없으면 None."""
        if not name or name != os.path.basename(name) or name in ('.', '..') or not any(r[13] == name for r in w['rows']):
            raise ValueError('이 wafer 의 사진이 아닙니다')
        top = w['info']['dir']
        p = os.path.join(top, name)
        if os.path.isfile(p):
            return p
        low = {n.lower(): n for n in os.listdir(top)}
        return os.path.join(top, low[name.lower()]) if name.lower() in low else None

    def photo(self, params):
        if set(params) != {'id', 'name'} or not isinstance(params.get('name'), str):
            raise ValueError('사진을 확인하세요')
        w, name = self._w(params), params['name']
        p = self._photo_path(w, name)
        if not p:
            raise ValueError('사진 파일이 폴더에 없습니다')
        size = os.path.getsize(p)
        if size > klamap.MAX_PHOTO:
            raise ValueError(f'사진이 너무 커서 보여 줄 수 없습니다 ({size:,} byte)')
        with open(p, 'rb') as f:
            data = f.read()
        return dict(name=name, path=p, data=base64.b64encode(data).decode('ascii'))

    # ------------------------------------------------------------ 저장(로컬 결과 폴더만)
    def _out(self):
        local = self._local() or Path.cwd()
        return batchreport_store.local_root(local, list(self.root_list)) / OUT_DIR

    def _picks(self, picks, limit):
        if not isinstance(picks, list) or len(picks) > limit:
            raise ValueError('저장할 defect 를 확인하세요')
        out = []
        for p in picks:
            if not (isinstance(p, list) and len(p) == 2 and all(type(x) is int for x in p)):
                raise ValueError('저장할 defect 를 확인하세요')
            w = self._w({'id': p[0]})
            if not 0 <= p[1] < len(w['rows']):
                raise ValueError('저장할 defect 를 확인하세요')
            out.append((p[0], p[1]))
        return out

    def save(self, params):
        if set(params) != {'name', 'png', 'picks'}:
            raise ValueError('저장할 내용을 확인하세요')
        name = clean_name(params.get('name'))
        data = params.get('png')
        if not isinstance(data, str) or len(data) > MAX_OUTPUT * 4 // 3 + 8:
            raise ValueError('지도 그림을 확인하세요')
        try:
            png = base64.b64decode(data, validate=True)
        except (binascii.Error, ValueError) as exc:
            raise ValueError('지도 그림을 확인하세요') from exc
        if not wafermap.png_size(png):
            raise ValueError('PNG 그림이 아닙니다')
        chosen = {}
        for i, n in self._picks(params.get('picks'), MAX_PICKS):
            chosen.setdefault(i, []).append(n)
        items = [(dict(self.wafers[i]['info'], photo_ok=self.wafers[i]['photo_ok']), self.wafers[i]['klarf'], sorted(set(n)))
                 for i, n in chosen.items()]
        out = self._out()
        out.mkdir(parents=True, exist_ok=True)
        stem, k = name, 2
        while (out / f'{stem}_map.png').exists() or (out / f'{stem}_defects.csv').exists():
            stem, k = f'{name}_{k}', k + 1          # 앞서 저장한 것을 덮어쓰지 않음
        png_path, csv_path = out / f'{stem}_map.png', out / f'{stem}_defects.csv'
        png_path.write_bytes(png)
        csv_path.write_text(klamap.csv_text(items), encoding='utf-8', newline='')
        return dict(png=str(png_path), csv=str(csv_path), folder=str(out), defects=sum(len(x[2]) for x in items))

    def put(self, params):
        """엑셀용 줄인 사진 하나(화면이 만든 JPEG, 폭 SHRINK_W 이하). klm_export 가 쓰고 비움."""
        if set(params) != {'id', 'n', 'data'} or type(params.get('n')) is not int or not isinstance(params.get('data'), str):
            raise ValueError('사진을 확인하세요')
        w = self._w(params)
        if not 0 <= params['n'] < len(w['rows']) or len(params['data']) > MAX_OUTPUT * 4 // 3 + 8:
            raise ValueError('사진을 확인하세요')
        try:
            data = base64.b64decode(params['data'], validate=True)
        except (binascii.Error, ValueError) as exc:
            raise ValueError('사진을 확인하세요') from exc
        size = colorgray.jpeg_size(data)
        if not size or size[0] > SHRINK_W:
            raise ValueError('줄인 JPEG 사진이 아닙니다')
        if sum(map(len, self.staged.values())) + len(data) > MAX_STAGED:
            raise ValueError('사진이 너무 많습니다. 원본 이미지 저장을 켜거나 나눠 저장하세요.')
        self.staged[(params['id'], params['n'])] = data
        return dict(staged=len(self.staged))

    def _read_photo(self, w, name):
        p = self._photo_path(w, name)
        if not p or os.path.getsize(p) > MAX_FILE:
            return None
        with open(p, 'rb') as f:
            return f.read()

    def export(self, params):
        """☑ defect → 로컬 `KLA WaferMap\\<name>_<시각>.xlsx|zip` 새 파일 하나(앞 파일을 덮어쓰지 않음)."""
        try:
            return self._export(params)
        finally:
            self.staged = {}

    def _export(self, params):
        if set(params) - {'kind', 'name', 'picks', 'orig', 'labels'} or params.get('kind') not in ('xlsx', 'zip') \
                or not isinstance(params.get('orig', False), bool):
            raise ValueError('저장할 내용을 확인하세요')
        kind, orig, name = params['kind'], params.get('orig', False), clean_name(params.get('name'))
        labels = params.get('labels') or {}
        if not isinstance(labels, dict) or any(
                not (isinstance(v, list) and len(v) == 3 and isinstance(v[0], str) and isinstance(v[1], str)
                     and (v[2] is None or type(v[2]) is int)) for v in labels.values()):
            raise ValueError('저장할 내용을 확인하세요')
        picks = self._picks(params.get('picks'), MAX_EXPORT)
        if not picks:
            raise ValueError('저장할 defect 를 고르세요')
        items = []
        for i, n in picks:
            w = self.wafers[i]
            info = w['info']
            lab = labels.get(str(i))
            lot, layer, slot = lab if lab else (os.path.basename(info['lotDir']),
                                                info['layer'] if info['kind'] == 'rev' else info['step'], info['slot'])
            items.append((i, n, w, lot, layer, slot))
        out = self._out()
        out.mkdir(parents=True, exist_ok=True)
        stem = f'{name}_{time.strftime("%Y%m%d_%H%M%S")}'
        target, k = out / f'{stem}.{kind}', 2
        while target.exists():
            target, k = out / f'{stem}_{k}.{kind}', k + 1
        fd, tmp = tempfile.mkstemp(prefix='.klm_', suffix='.tmp', dir=str(out))
        os.close(fd)
        try:
            photos, miss = (self._zip if kind == 'zip' else self._xlsx)(tmp, items, orig)
            os.replace(tmp, target)
        finally:
            if os.path.exists(tmp):
                os.unlink(tmp)
        return dict(path=str(target), folder=str(out), photos=photos, miss=miss)

    def _zip(self, tmp, items, orig):
        seen, photos, miss = set(), 0, 0
        with zipfile.ZipFile(tmp, 'w', zipfile.ZIP_STORED) as z:    # JPEG 는 이미 압축됨 = 그대로 넣음
            for k, (i, n, w, lot, layer, slot) in enumerate(items):
                if k % 20 == 0:
                    desktop_progress.report(f'사진 모으는 중, {k + 1} / {len(items)}')
                img = w['rows'][n][13]
                if not img:
                    continue
                arc = _file_safe(f"{lot}_{layer}_S{'-' if slot is None else f'{slot:02d}'}_{w['info']['wafer']}") + '/' + img
                if arc in seen:
                    continue
                data = self._read_photo(w, img) if w['photo_ok'][n] else None
                if data is None:
                    miss += 1
                    continue
                seen.add(arc)
                z.writestr(arc, data)
                photos += 1
        if not photos:
            raise ValueError('저장할 사진 파일이 없습니다')
        return photos, miss

    def _xlsx(self, tmp, items, orig):
        from openpyxl import Workbook
        from openpyxl.styles import Alignment, Font, PatternFill
        from openpyxl.utils import get_column_letter
        JpegImage = colorgray._jpeg_image_class()
        wb = Workbook()
        ws = wb.active
        ws.title = 'Defect'
        head_font, head_fill = Font(name='맑은 고딕', size=10, bold=True), PatternFill('solid', fgColor='FFD9E1F2')
        body_font, top = Font(name='맑은 고딕', size=10), Alignment(vertical='top', wrap_text=True)
        for j, (title, px) in enumerate(XL_COLS, 1):
            c = ws.cell(row=1, column=j, value=title)
            c.font, c.fill, c.alignment = head_font, head_fill, Alignment(vertical='center', wrap_text=True)
            ws.column_dimensions[get_column_letter(j)].width = max(4, (px - 5) / 7)
        ws.row_dimensions[1].height = 30
        ws.freeze_panes = 'A2'
        photos = miss = 0
        for k, (i, n, w, lot, layer, slot) in enumerate(items):
            if k % 20 == 0:
                desktop_progress.report(f'엑셀 만드는 중, {k + 1} / {len(items)}')
            info, h, d = w['info'], w['header'], w['klarf']['defects'][n]
            v = {c: klamap._num(d.get(c)) for c in XL_VALS}
            img, r = w['rows'][n][13], k + 2
            vals = [lot, info['lot'], layer, KIND_NAME[info['kind']], slot, info['wafer'], v['DEFECTID'], v['XINDEX'], v['YINDEX'],
                    v['X'], v['Y'], v['XREL'], v['YREL'], v['XSIZE'], v['YSIZE'], v['DEFECTAREA'], v['DSIZE'], v['CLASSNUMBER'],
                    h['classes'].get(v['CLASSNUMBER'], '') if isinstance(v['CLASSNUMBER'], int) else '',
                    klamap._num(d.get('CLUSTERNUMBER')), klamap._num(d.get('CHANNELID')), klamap._num(d.get('INTENSITY')),
                    info['orient'], img, None, info['path']]
            data, why = None, ' (폴더에 없음)'
            if img and w['photo_ok'][n]:
                data = (None if orig else self.staged.get((i, n))) or self._read_photo(w, img)
                size = colorgray.jpeg_size(data) if data else None
                why = why if data is None else ' (JPEG 가 아니라 넣지 못함)'
                if size:
                    f = min((XL_COLS[XL_PHOTO][1] - 10) / size[0], IMG_H / size[1])
                    pic = JpegImage(data, max(1, round(size[0] * f)), max(1, round(size[1] * f)))
                    pic.anchor = f'{get_column_letter(XL_PHOTO + 1)}{r}'
                    ws.add_image(pic)
                    ws.row_dimensions[r].height = (IMG_H + 10) * .75
                    photos += 1
                else:
                    data = None
            if img and data is None:
                miss += 1
                vals[XL_PHOTO - 1] = img + why
            for j, val in enumerate(vals, 1):
                c = ws.cell(row=r, column=j, value=val)
                c.font, c.alignment = body_font, top
        ws.auto_filter.ref = f'A1:{get_column_letter(len(XL_COLS))}{len(items) + 1}'
        wb.save(tmp)
        return photos, miss

    def stop(self, params=None):
        self.cancel.set()
        return dict(cancelling=True)
