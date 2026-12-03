"""Web UI adapter for CAMTEK › Defect 분석 › Defect Map (새 Wafer Map 화면 frontend/src/CamtekWaferMap.tsx, 2026-12-03~).

화면이 원본 폴더를 읽는 길은 Defect 분석과 같은 읽기 전용 통로(defect_fs, /api/fs/*)다. 엔진 일은 저장 하나:
  cwm_save(name, kind='png', data)          → 로컬 결과 폴더 `CAMTEK WaferMap\\` 에 `<stem>_map.png` (stem = name, 있으면 name_2 …)
  cwm_save(name=stem, kind='csv', data, append) → 같은 stem 의 `<stem>_defects.csv` (글이 길면 화면이 나눠 보냄: 처음 append=False)

안전(원본 절대 훼손 금지): 쓰는 곳은 엔진이 정한 로컬 결과 폴더뿐(OneDrive, 네트워크 거부 = batchreport_store.local_root),
앞서 저장한 파일은 덮어쓰지 않는다(png = 새 stem, csv 첫 조각 = 새 파일만).
"""
from __future__ import annotations

import base64
import binascii
from pathlib import Path

from . import batchreport_store, wafermap
from .desktop_wafermap import clean_name, MAX_OUTPUT

OUT_DIR = 'CAMTEK WaferMap'
MAX_CSV = 1_000_000            # 한 조각 글자 수(4 MB IPC 안)


class DesktopCamtekMap:
    def __init__(self, config=None):
        self.config = config

    def _out(self):
        local = Path(self.config.local_state()['root']) if self.config else Path.cwd()
        return batchreport_store.local_root(local, []) / OUT_DIR

    def save(self, params):
        kind = params.get('kind')
        if kind not in ('png', 'csv') or set(params) - {'name', 'kind', 'data', 'append'}:
            raise ValueError('저장할 내용을 확인하세요')
        name, data, append = clean_name(params.get('name')), params.get('data'), params.get('append', False)
        if type(append) is not bool:
            raise ValueError('저장할 내용을 확인하세요')
        out = self._out()
        if kind == 'png':
            if not isinstance(data, str) or len(data) > MAX_OUTPUT * 4 // 3 + 8:
                raise ValueError('지도 그림을 확인하세요')
            try:
                png = base64.b64decode(data, validate=True)
            except (binascii.Error, ValueError) as exc:
                raise ValueError('지도 그림을 확인하세요') from exc
            if not wafermap.png_size(png):
                raise ValueError('PNG 그림이 아닙니다')
            out.mkdir(parents=True, exist_ok=True)
            stem, k = name, 2
            while (out / f'{stem}_map.png').exists() or (out / f'{stem}_defects.csv').exists():
                stem, k = f'{name}_{k}', k + 1          # 앞서 저장한 것을 덮어쓰지 않음
            (out / f'{stem}_map.png').write_bytes(png)
            return dict(stem=stem, png=str(out / f'{stem}_map.png'), folder=str(out))
        if not isinstance(data, str) or len(data) > MAX_CSV:
            raise ValueError('CSV 글을 확인하세요')
        path = out / f'{name}_defects.csv'
        if not (out / f'{name}_map.png').is_file():
            raise ValueError('지도 그림을 먼저 저장하세요')
        with open(path, 'a' if append else 'x', encoding='utf-8', newline='') as f:   # 'x' = 있으면 실패(덮어쓰기 없음)
            f.write(data)
        return dict(csv=str(path), folder=str(out))
