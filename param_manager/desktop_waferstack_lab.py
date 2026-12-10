"""Wafer Stack 시험 결과지(개발자 기능, 소유자 12-10): Lot 마다 보정 기록 JSON + 여러 Lot 모음 zip(JSON 전부 + 요약 CSV + 읽는 법).

목적 = 여러 Lot 에서 판정이 맞는지 사람이 확인한 자료를 모아 Claude 가 읽고 규칙의 틀린 곳을 찾음.
쓰기 = 이 PC 로컬 `Wafer Stack 시험\\` 폴더만(OneDrive, 원본 폴더 아님), 덮어쓰기 없음(새 이름).
기록(log), 사람 판정(verdicts)은 desktop_waferstack.DesktopWaferStack 이 메모리에 모으고 여기서는 파일만 만든다.
"""
from __future__ import annotations

import csv
import io
import json
import zipfile
from datetime import datetime
from pathlib import Path

from . import __version__

LAB_DIR = 'Wafer Stack 시험'
SCHEMA = 1
VERDICTS = ('맞음', '틀림', '모름')
GUIDE_NAME = '읽는법.txt'
ROW_COLS = ['Wafer', 'Die X', 'Die Y', 'Die 안 x(µm, Cam 좌표)', 'Die 안 y(µm, Cam 좌표)', '분류', '사진 이름', 'Recipe', '재리뷰(_Engr)', '호기', '원래 값(raw 열 차례)']
CSV_COLS = ['파일', 'Lot', '저장 시각', 'Layer 매칭 id', '아래 Layer', '위 Layer', '아래 호기', '위 호기', 'Wafer 수', '상태', '판정 종류',
            '보정 초점 x', '보정 초점 y', '초점 결함 수', '초점 Wafer 수', '보정 값 x', '보정 값 y', '보정 방식', '사진 매칭 수',
            '관통', '확인 필요', '위치 없음', '맵이 다름', '관통 아님', '위 결함 수', '사람 판정', '메모',
            '사진 매칭 후보 범위', '관통 판정 범위', '수동 보정시 사진 매칭 후보 범위']

GUIDE = """Wafer Stack 시험 결과지 읽는 법 (schema 1)

1. 파일
- {Lot}_시험_{시각}.json = Lot 하나를 [시험 기록 저장] 한 때의 전부. 같은 Lot 을 여러 번 저장하면 파일이 여럿(시각으로 구분).
- 요약.csv = 모은 JSON 의 Layer 매칭마다 한 줄(UTF-8 BOM). 열 = 파일, Lot, 저장 시각, Layer 매칭, 상태, 보정 초점, 보정 값, 관통 수, 사람 판정, 메모, 판정 설정.

2. JSON 머리
- schema, kind = "waferstack_lab", saved_at(저장 시각), app(프로그램 판), lot(Lot 폴더 경로), name(Lot 이름)
- cfg = 이번 판정 설정 µm: cand = 사진 매칭 후보 범위(자동 보정 초점 찾기 범위), judge = 관통 판정 범위, chk = 수동 보정시 사진 매칭 후보 범위. cfg0 = 기본 값
- fixed = 코드에 고정된 값: circ(보정 초점 원 µm), incl, minDef(자동 보정 최소 결함 수), minWaf(최소 Wafer 수), border
- k2c = KLA 좌표를 Cam 좌표로 바꾸는 값(x + k2c[0], k2c[1] - y)

3. layers(아래 → 위 차례)
- key(Layer 이름), folder, path, kind(kla = KLA 리뷰, cam_rev = Cam 리뷰, cam_scan = Cam 스캔), eq, files, n(결함 수), tools(호기), wafers, maps({Wafer: 맵 Die 목록}), pitch(Die 크기 µm), pitchHow
- defects[Layer] = 결함 줄 목록, 열 차례 = row_cols. 좌표는 모두 Cam 좌표(µm, Die 안). 번호(0부터) = 아래 res, pairs 의 결함 번호.
- raw_cols[Layer] = 결함 줄 마지막 열(원래 값)의 이름

4. pairs(Layer 매칭 = 아래 Layer, 위 Layer, 호기 짝마다 하나)
- id = "아래|위|아래 호기|위 호기", wafers
- st = 판정 종류: auto(자동 보정), few(관통 결함이 모자람), far(보정 초점 불분명), map(맵이 다름), none(관통 없음)
- status, text = 화면 상태(auto 자동 보정, conf 사진 매칭 보정, chk 확인 필요, map 맵이 다름, none 관통 없음)
- F = 자동 보정 초점: c(초점 좌표 = 보정 값 후보 µm), spots, wafers(초점에 모인 Wafer 수), defs(초점에 모인 결함 수)
- corr = 실제로 쓴 보정 값 µm(위 결함 좌표 - 아래 결함 좌표), mode = auto | one(사진 매칭) | tie
- picks = 사람이 고른 사진 매칭 [아래 결함 번호, 위 결함 번호 | null(매칭 없음)]
- count = N(위 결함 수), t(관통), c(확인 필요), p(위치 없음), a(맵이 다름), n(관통 아님)
- verdict = 사람 판정 {v: 맞음 | 틀림 | 모름, memo, at}(없으면 null)

5. res[위 Layer] = 위 결함마다 판정
- st = 글자 하나씩: t 관통, c 확인 필요, p 위치 없음, a 맵이 다름, n 관통 아님(맨 아래 Layer = 기준이라 p 아니면 n)
- lo = 이어진 아래 결함 번호(없으면 null), dd = 보정한 자리와 그 아래 결함의 거리 µm
- base[Layer][Wafer] = 맨 아래 Layer 기준까지 더한 보정 값, chains = 관통 사슬

6. log = 사람이 한 일 차례
- at, act(읽기 | 다시 계산 | 사진 매칭 | 사람 판정) + 그때의 값(cfg, pair, picks, verdict)
- pairs = 그 순간 Layer 매칭마다 [id, status, corr, F 초점 좌표, count]

7. 다시 계산하는 법(확인용)
- 아래 결함 a, 위 결함 b(같은 Wafer, 같은 Die): 차이 d = (b.x - a.x, b.y - a.y)
- 보정 초점 = 차이 d 가 많이 모인 곳. 보정 값 corr 로 옮긴 뒤 |d - corr| <= judge 이면 관통
- 사람이 '틀림' 이라고 한 매칭 = 초점, 보정 값, 관통 판정 중 무엇이 틀렸는지 defects 로 다시 셈
"""


def lab_dir(out_dir):
    """Wafer Stack 결과 폴더 옆(같은 로컬 뿌리) `Wafer Stack 시험`."""
    return Path(out_dir).parent / LAB_DIR


def _stamp():
    return datetime.now().strftime('%Y%m%d_%H%M%S')


def _new_file(folder, stem, ext):
    """덮어쓰기 없음: 같은 이름이 있으면 _2, _3 …"""
    folder.mkdir(parents=True, exist_ok=True)
    name, k = stem, 2
    while (folder / f'{name}.{ext}').exists():
        name, k = f'{stem}_{k}', k + 1
    return folder / f'{name}.{ext}'


def _write_guide(folder):
    p = folder / GUIDE_NAME
    if not p.is_file() or p.read_text(encoding='utf-8') != GUIDE:
        p.write_text(GUIDE, encoding='utf-8')


def save_record(out_dir, record, safe_name):
    """Lot 하나 결과지 JSON. record = 화면 결과 + defects + log + verdicts(어댑터가 만듦)."""
    folder = lab_dir(out_dir)
    rec = dict(schema=SCHEMA, kind='waferstack_lab', saved_at=datetime.now().isoformat(timespec='seconds'), app=__version__,
               guide=GUIDE_NAME, row_cols=ROW_COLS, **record)
    path = _new_file(folder, f'{safe_name}_시험_{_stamp()}', 'json')
    with open(path, 'x', encoding='utf-8') as f:
        json.dump(rec, f, ensure_ascii=False)
    _write_guide(folder)
    return dict(path=str(path), folder=str(folder), name=path.name)


def summary_rows(name, rec):
    """JSON 하나 → 요약 CSV 줄(Layer 매칭마다)."""
    out = []
    cfg = rec.get('cfg') or {}
    for p in rec.get('pairs') or []:
        F, corr, c, v = p.get('F') or {}, p.get('corr') or [None, None], p.get('count') or {}, p.get('verdict') or {}
        fc = F.get('c') or [None, None]
        out.append([name, rec.get('name'), rec.get('saved_at'), p.get('id'), p.get('lo'), p.get('up'), p.get('loTool'), p.get('upTool'),
                    len(p.get('wafers') or []), p.get('text'), p.get('st'), fc[0], fc[1], F.get('defs'), F.get('wafers'), corr[0], corr[1],
                    p.get('mode') or '', len(p.get('picks') or []), c.get('t'), c.get('c'), c.get('p'), c.get('a'), c.get('n'), c.get('N'),
                    v.get('v', ''), v.get('memo', ''), cfg.get('cand'), cfg.get('judge'), cfg.get('chk')])
    return out


def pack(out_dir):
    """폴더 안 결과지 JSON 전부 + 요약.csv + 읽는법.txt → 결과지모음_{시각}.zip(같은 폴더). 깨진 JSON = 건너뜀(개수 알림)."""
    folder = lab_dir(out_dir)
    files = sorted(folder.glob('*.json')) if folder.is_dir() else []
    if not files:
        raise ValueError('모을 시험 결과지가 없습니다. 먼저 [시험 기록 저장]을 누르세요')
    buf = io.StringIO()
    w = csv.writer(buf, lineterminator='\r\n')
    w.writerow(CSV_COLS)
    good, bad = [], []
    for p in files:
        try:
            rec = json.loads(p.read_text(encoding='utf-8'))
            if not (isinstance(rec, dict) and rec.get('kind') == 'waferstack_lab'):
                raise ValueError(p.name)
            w.writerows(summary_rows(p.name, rec))
            good.append(p)
        except (OSError, ValueError, KeyError, TypeError):
            bad.append(p.name)
    if not good:
        raise ValueError('읽을 수 있는 시험 결과지가 없습니다')
    path = _new_file(folder, f'결과지모음_{_stamp()}', 'zip')
    with zipfile.ZipFile(path, 'x', zipfile.ZIP_DEFLATED) as z:
        for p in good:
            z.write(p, p.name)
        z.writestr('요약.csv', '﻿' + buf.getvalue())
        z.writestr(GUIDE_NAME, GUIDE)
    return dict(path=str(path), folder=str(folder), lots=len(good), skipped=bad)
