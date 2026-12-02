"""Web UI adapter for KLA › Wafer Map (`klm_*`, 화면 frontend/src/KlaWaferMap.tsx).

  klm_scan(root)          → root 아래 KLARF(.001) 전부: wafer 목록(Lot, Slot, 구분, defect 수, 사진 수) + 읽지 못한 파일
  klm_wafer(id)           → 그 wafer 의 지도 머리(DiePitch, 중심, SampleTestPlan, Notch, 분류 이름) + defect 줄(메모리에서)
  klm_raw(kind, id)       → 원문 줄(읽기 전용 창, 중복 비교) — kind = 'wafer' | 'bad'
  klm_photo(id, name)     → 그 defect 사진 바이트(base64), 이름은 그 wafer 의 TiffFileName 중 하나만
  klm_save(name, png, picks) → 로컬 결과 폴더 `KLA WaferMap\\` 에 `<name>_map.png` + `<name>_defects.csv`
  klm_stop()              → 폴더 걷기 멈춤

안전(소유자 2026-12-02 "원본 파일 절대 훼손 금지"): 고른 폴더, .001, 사진은 **읽기만**(klamap.py). 쓰기는 klm_save 하나,
그 위치는 엔진이 정한 로컬 결과 폴더뿐(고른 폴더 안, OneDrive, 네트워크 거부 = batchreport_store.local_root).
폴더 열기(탐색기)는 고른 폴더 안만(`allows`, desktop_open), 파일 내용은 화면의 읽기 전용 창으로만 보여 준다.
"""
from __future__ import annotations

import base64
import binascii
import os
import threading
from pathlib import Path

from . import batchreport_store, desktop_progress, klamap, wafermap
from .desktop_wafermap import clean_name, MAX_OUTPUT

OUT_DIR = 'KLA WaferMap'
MAX_RAW = 3_000_000           # 원문 글자 한도(4 MB IPC 안) — 넘으면 앞부분만
MAX_PICKS = 2_000_000


def _key(p):
    return os.path.normcase(os.path.normpath(os.path.abspath(str(p))))


class DesktopKlaMap:
    roots: list = []          # 고른 원본 폴더 — DesktopOpen 이 폴더 열기, 탐색기에서 선택만 허용(파일 내용은 안 엶)

    def __init__(self, config=None):
        self.config = config
        self.root = None
        self.wafers = []      # [{info, klarf, here, photo_ok}]
        self.bad = []         # [{path, folder, file, why}]
        self.cancel = threading.Event()

    @staticmethod
    def allows(path) -> bool:
        """글자 비교만(장비 공유를 다시 열지 않음): 고른 폴더 자체 또는 그 아래."""
        me = _key(path)
        return any(me == r or me.startswith(r.rstrip(os.sep) + os.sep) for r in map(_key, DesktopKlaMap.roots))

    # ------------------------------------------------------------ helpers
    def _w(self, params):
        i = params.get('id')
        if type(i) is not int or not 0 <= i < len(self.wafers):
            raise ValueError('wafer 번호를 확인하세요')
        return self.wafers[i]

    # ------------------------------------------------------------ steps
    def scan(self, params):
        root = params.get('root')
        if set(params) - {'root'} or not isinstance(root, str) or not root.strip() or len(root) > 1024 or '\0' in root:
            raise ValueError('폴더를 확인하세요')
        path = Path(root.strip())
        if not path.is_dir():
            raise ValueError('폴더를 찾을 수 없습니다. 장비 공유는 탐색기로 먼저 연결하세요.')
        self.cancel.clear()
        found, names = klamap.walk(path, self.cancel.is_set,
                                   lambda n, top: desktop_progress.report(f'.001 찾는 중, {n}개 ({os.path.basename(top) or top})'))
        wafers, bad = [], []
        for k, (p, ver) in enumerate(found):
            if self.cancel.is_set():
                break
            if k % 10 == 0:
                desktop_progress.report(f'.001 읽는 중, {k + 1} / {len(found)}')
            top, name = os.path.split(p)
            try:
                if ver != '1.2':
                    raise klamap.KlarfError(f'KLARF {ver} 는 지원하지 않습니다 (KLARF 1.2 만)')
                kl = klamap.parse(klamap.read_text(p))
            except (OSError, ValueError) as exc:
                bad.append(dict(path=p, folder=top, file=name, why=str(exc)))
                continue
            h = klamap.header(kl)
            here = names.get(top, set())
            rows = klamap.rows(kl, here)
            info = dict(id=len(wafers), path=p, dir=top, folder=self._rel_to(path, top), file=name,
                        kind=klamap.kind(p, h['wafer']), lot=h['lot'], wafer=h['wafer'], slot=h['slot'], device=h['device'],
                        step=h['step'], layer=os.path.basename(os.path.dirname(top)),
                        n=len(rows), photos=sum(r[-1] for r in rows), size=os.path.getsize(p))
            wafers.append(dict(info=info, klarf=kl, header=h, rows=rows, photo_ok=[r[-1] for r in rows]))
        self.root, self.wafers, self.bad = path, wafers, bad
        if str(path) not in DesktopKlaMap.roots:
            DesktopKlaMap.roots.append(str(path))
        return dict(root=str(path), wafers=[w['info'] for w in wafers], bad=bad, cancelled=self.cancel.is_set())

    @staticmethod
    def _rel_to(root, top):
        try:
            r = os.path.relpath(top, str(root))
        except ValueError:
            return top
        return '' if r == '.' else r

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
            i = params.get('id')
            if type(i) is not int or not 0 <= i < len(self.bad):
                raise ValueError('파일 번호를 확인하세요')
            p = self.bad[i]['path']
        with open(p, 'rb') as f:
            data = f.read(MAX_RAW + 1)
        text = data[:MAX_RAW].decode('latin-1')
        return dict(path=p, name=os.path.basename(p), lines=text.splitlines(), truncated=len(data) > MAX_RAW)

    def photo(self, params):
        if set(params) != {'id', 'name'} or not isinstance(params.get('name'), str):
            raise ValueError('사진을 확인하세요')
        w, name = self._w(params), params['name']
        if not name or name != os.path.basename(name) or name in ('.', '..') \
                or not any(r[-2] == name for r in w['rows']):
            raise ValueError('이 wafer 의 사진이 아닙니다')
        p = os.path.join(w['info']['dir'], name)
        if not os.path.isfile(p):
            low = {n.lower(): n for n in os.listdir(w['info']['dir'])}
            if name.lower() not in low:
                raise ValueError('사진 파일이 폴더에 없습니다')
            p = os.path.join(w['info']['dir'], low[name.lower()])
        size = os.path.getsize(p)
        if size > klamap.MAX_PHOTO:
            raise ValueError(f'사진이 너무 커서 보여 줄 수 없습니다 ({size:,} byte)')
        with open(p, 'rb') as f:
            data = f.read()
        return dict(name=name, path=p, data=base64.b64encode(data).decode('ascii'))

    def _out(self):
        local = Path(self.config.local_state()['root']) if self.config else Path.cwd()
        base = batchreport_store.local_root(local, [str(self.root)] if self.root else [])
        return base / OUT_DIR

    def save(self, params):
        if set(params) != {'name', 'png', 'picks'}:
            raise ValueError('저장할 내용을 확인하세요')
        name = clean_name(params.get('name'))
        data, picks = params.get('png'), params.get('picks')
        if not isinstance(data, str) or len(data) > MAX_OUTPUT * 4 // 3 + 8:
            raise ValueError('지도 그림을 확인하세요')
        try:
            png = base64.b64decode(data, validate=True)
        except (binascii.Error, ValueError) as exc:
            raise ValueError('지도 그림을 확인하세요') from exc
        if not wafermap.png_size(png):
            raise ValueError('PNG 그림이 아닙니다')
        if not isinstance(picks, list) or len(picks) > MAX_PICKS:
            raise ValueError('저장할 defect 를 확인하세요')
        chosen = {}
        for p in picks:
            if not (isinstance(p, list) and len(p) == 2 and all(type(x) is int for x in p)):
                raise ValueError('저장할 defect 를 확인하세요')
            w = self._w({'id': p[0]})
            if not 0 <= p[1] < len(w['rows']):
                raise ValueError('저장할 defect 를 확인하세요')
            chosen.setdefault(p[0], []).append(p[1])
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

    def stop(self, params=None):
        self.cancel.set()
        return dict(cancelling=True)
