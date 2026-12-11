"""Wafer Stack 시험 결과지(개발자 기능, 소유자 12-10, schema 3 = 12-11): Lot 마다 보정 기록 JSON + 여러 Lot 모음 zip(JSON 전부 + 요약 CSV + 결함 CSV + 읽는 법).

목적 = 여러 Lot 에서 판정이 맞는지 사람이 확인한 자료를 모아 Claude 가 읽고 규칙의 틀린 곳을 찾음.
쓰기 = 이 PC 로컬 `Wafer Stack 시험\\` 폴더만(OneDrive, 원본 폴더 아님), 덮어쓰기 없음(새 이름).
기록 = 화면이 시안 labRecord 그대로 만들고 desktop_waferstack.DesktopWaferStack 이 엔진만 가진 값(excluded, all, Q, raw, log)을 더함. 여기서는 파일만 만든다.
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
SCHEMA = 3
VERDICTS = ('맞음', '틀림', '모름')
GUIDE_NAME = '읽는법.txt'
# 열 = 시안 DEF_COLS, EX_COLS, MATCH_COLS 에서 pid, pid_same(시안 정답)를 빼고 앱 = 끝에 raw(원래 값)
DEF_COLS = ['layer', 'w', 'id', 'row', 'dieX', 'dieY', 'flip', 'raw_x', 'raw_y', 'raw_eq', 'kla_x', 'kla_y', 'cam_x', 'cam_y', 'one_x', 'one_y', 'noPos',
            'size', 'cls', 'photo', 'file', 'img', 'st', 'll', 'lo', 'dd', 'bd', 'ck', 'out', 'gap', 'pick', 'chain', 'same', 'raw']
EX_COLS = ['layer', 'w', 'row', 'dieX', 'dieY', 'flip', 'raw_x', 'raw_y', 'raw_eq', 'kla_x', 'kla_y', 'noPos', 'size', 'cls', 'file', 'raw']
MATCH_COLS = ['w', 'lo', 'up', 'dieX', 'dieY', 'dx', 'dy', 'd', 'd_corr']
CSV_COLS = ['파일','Lot','저장 시각','Layer 매칭 id','아래 Layer','위 Layer','아래 호기','위 호기','Wafer 수','상태','판정 종류','보정 초점 x','보정 초점 y','초점 결함 수','초점 Wafer 수','보정 값 x','보정 값 y','보정 방식','수동 보정 매칭 수','관통','수동 보정 전 후보','관통 판정 확인 필요','위치 없음','맵이 다름','관통 아님','위 결함 수','사람 판정','메모','사진 매칭 후보 범위','관통 판정 범위','수동 보정시 사진 매칭 후보 범위',
            '보정 값 크기','관통 매칭 수','보정 전 차이 중앙값','보정 뒤 차이 중앙값','보정 뒤 차이 최대','같은 Die 매칭 수','사진 매칭 후보 범위 안 매칭 수','버린 매칭 수','수동 보정 필요 남음','관통 판정 확인 필요 남음','관통 판정 확인 매칭 수','Die 전체 보정 초점 x','Die 전체 보정 초점 y','Die 전체 보정 초점 결함 수']

# 읽는법.txt = 시안 LAB_GUIDE 그대로(1 ~ 9절) + 10절 앱에만 있는 값
GUIDE = """Wafer Stack 시험 결과지 읽는 법 (schema 3, 12-11)

1. 파일
- {Lot}_시험_{시각}.json = Lot 하나를 [시험 기록 저장] 한 때의 전부(아래 2 ~ 8절). 같은 Lot 을 여러 번 저장하면 파일이 여럿.
- 요약.csv = Layer 매칭마다 한 줄(UTF-8 BOM). 보정 값, 보정 전후 차이, 관통 수, 사람 판정.
- 결함.csv = 모든 결함 한 줄씩(첫 열 = 파일, 나머지 = def_cols).

2. JSON 머리
- schema = 3, kind = "waferstack_lab", saved_at, app(프로그램 판, 시안 = "시안"), draft_lot(시안 예시 Lot 번호, 앱 = 없음)
- lot(Lot 폴더 경로), name(Lot 이름), device
- cfg = 이번 판정 설정 µm: cand = 사진 매칭 후보 범위(자동 보정 찾기), judge = 관통 판정 범위, chk = 수동 보정시 사진 매칭 후보 범위. cfg0 = 기본 값
- fixed = 고정 값: circ(보정 초점 원 µm), incl(초점에 넣는 거리 µm), minDef, minWaf(자동 보정 기준 = 관통 결함 수, Wafer 수), border(판정 경계 µm)
- k2c = 기본 값: Camtek x = KLA x + k2c[0], Camtek y = k2c[1] - KLA y
- die = Die 크기 µm(w, h) + cells[Die 번호] = [X, Y, 그림 왼쪽 아래 x0, y0 µm]
- wafers = [Slot, Wafer ID], 배열 차례 = Wafer 번호 w(0부터)

3. layers(아래 → 위, i = Layer 번호)
- key, skip(true = Lot 전체에 자료 없음 = 건너뜀), folder, path, kind(kla, cam_rev, cam_scan), eq(KLA, Camtek), tool(호기, 여럿 = 쉼표), tools(Wafer 마다 호기, 자료 없음 = null, '' = 모름), flip(true = 좌우 반전해 봄, FS UBM), n(쓴 결함 수 = 사진 있음), nx(사진 없어 뺀 결함 수), wafers(자료 있는 Wafer ID)
- cum = Wafer 마다 맨 아래 Layer 기준까지 더한 보정 값 µm(보정 값 없는 매칭 = 0 더함, 호기가 다르면 Wafer 마다 다름). 한 자리 좌표 = KLA 좌표 - cum[w]

4. defects = 쓴 결함 한 줄씩(사진 있는 결함만, 사진 없는 결함 = 읽을 때 뺌 → excluded), 열 = def_cols
- layer(Layer 번호), w(Wafer 번호), id(그 Layer, 그 Wafer 의 쓴 결함 안 번호, 1부터 = pairs 의 결함 번호), row(폴더 안 원래 줄 번호), dieX, dieY(장비가 적은 Die)
- flip = 좌우 반전 Layer(FS UBM): dieX, dieY, raw = 장비가 적은 값, kla, cam, one = Notch 아래 기준 세로 줄로 좌우 반전한 값(다른 Layer 와 비교, 판정에 씀)
- raw_x, raw_y, raw_eq = 장비가 적은 좌표 그대로(Die 안 µm, KLA 또는 Camtek 좌표)
- kla_x, kla_y = KLA 좌표(Camtek 이면 기본 값으로 바꿈), cam_x, cam_y = Camtek 좌표
- one_x, one_y = 한 자리 좌표 µm(Wafer 전체, 맨 아래 Layer 기준 = die x0 + kla - cum[w])
- noPos(true = 사진 이름에 Die 안 숫자 없음 = 위치 없음, 좌표 칸 null), size, cls(분류, 여럿 = 쉼표), photo(사진 있음), file, img(사진 이름, 여럿 = 공백)
- st = 판정: t 관통, c 사람이 정할 결함(ck 참고, 관통 수에서 뺌), p 위치 없음, a 맵이 다름, n 관통 아님(맨 아래 Layer = 기준이라 p 아니면 n)
- ck = c 의 종류: fix = 수동 보정 전 후보(그 Layer 매칭에 보정 값 없음), jc = 관통 판정 확인 필요(보정 뒤 judge 밖 ~ border 안 = 판정 경계, bd = true)
- out = 수동 보정 전 후보 중 기본 값 밖(Die 전체에서 찾은 보정 초점 근처)
- ll, lo = 이어진 아래 결함(Layer 번호, 결함 번호), dd = 거리 µm(관통, 관통 판정 확인 필요 = 보정한 자리에서, 수동 보정 전 후보 = 기본 값 또는 Die 전체 보정 초점에서)
- gap = 사이 Layer 에 이 Wafer 자료가 없어 그 아래 Layer 와 한 자리 좌표로 비교, pick = 사람이 고른 사진 매칭
- chain = 관통 사슬 번호(chains 의 w, chain), same = 같은 위치(같은 결함 사진 여럿, Recipe 2 두 줄)
- pid = 시안 전용 정답 번호(같은 번호 = 같은 실제 결함). 앱 = 없음
- excluded = 사진 없어 뺀 결함(자동 보정, 관통 판정, 화면에 안 씀), 열 = ex_cols(layer, w, row, dieX, dieY, flip, raw_x, raw_y, raw_eq, kla_x, kla_y, noPos, size, cls, file, pid)

5. pairs(Layer 매칭 = 자료 있는 이웃 Layer 둘, 아래 호기, 위 호기마다: 한 Layer 에 호기가 둘이면 매칭도 둘)
- id = "아래|위|아래 호기|위 호기"(호기 모름 = 빈칸), lo, up, loI, upI(Layer 번호), loTool, upTool, loFolder, upFolder, map(true = 맵이 다름), wafers(이 Layer 매칭의 Wafer ID)
- st = 판정 종류: auto(자동 보정), few(수동 보정 필요, 보정 못 함 = 기본 값 cand 안 보정 초점이 기준 미달), far(수동 보정 필요, 기본 값과 많이 다름 = cand 안 매칭 없음, Die 전체 보정 초점 G 의 매칭 2개 이상), map, none(관통 없음)
- status, text = 화면 상태: auto 자동 보정, conf 수동 보정(사람이 고른 매칭으로 보정 됨), one 수동 보정 매칭 1개(2개를 못 골라 1개로 보정, 정확하지 않음), fix 수동 보정 필요, map, none
- need = {fix: 수동 보정 필요가 남음, jc: 관통 판정 확인 필요가 남음}, why = 관통 없음 이유, reason = {fix, jc} 화면 [?] 글
- F = 보정 초점: c(같은 결함 매칭 차이가 모이는 곳 µm), from0(기본 값과의 거리), spots(관통 결함 수), wafers, defs, members(초점에 든 매칭, 열 = match_cols). few = cand 안, far = G 와 같음
- G = Die 전체에서 찾은 기본 값 밖 보정 초점(cand 밖 매칭으로, 매칭 2개 이상만). 자동 보정에 안 씀, 수동 보정 창의 '기본 값 밖' 후보와 추천
- corr = 실제로 쓴 보정 값 µm(위 - 아래), corrLen = 크기, mode = auto | one(수동 보정, 한 곳) | tie | none, applied = 수동 보정 [확인] 함
- cum = 이 Layer 매칭 첫 Wafer(w) 의 두 Layer cum
- moved = 얼만큼 보정했나: 관통 매칭(사슬 gap 빼고)의 차이 크기 before(기본 값 기준 = |d|), after(보정 값 기준 = |d - corr|) 각각 n, mean, med, p90, max
- all = 같은 Wafer, 같은 Die 의 위아래 결함 매칭 전부(열 = match_cols: w, lo, up, dieX, dieY, dx, dy, d = |d|, d_corr = |d - corr|, pid_same = 시안 정답 같음)
- inCand = all 중 기본 값에서 cand 안, Q = 수동 보정 전 후보 매칭(기본 값에서 chk 안 + G 에서 chk 안)
- cards = 사진 매칭 창의 기준 사진 {fix: 수동 보정 창, jc: 관통 판정 확인 창}: lo = 아래 결함 [w, id], rec = 추천 위 결함, cands = 후보 [위 결함 id, dx, dy, 거리, 기본 값 밖]
- picks = 수동 보정에서 고른 매칭 ["w:아래 id", 위 id | null(매칭 없음)], jpicks = 관통 판정 확인에서 정한 것, drop = 고른 매칭이 두 곳일 때 적은 쪽(매칭 없음으로 바꿈)
- count = N(위 결함 수), t, f(수동 보정 전 후보), c(관통 판정 확인 필요), p, a, n. perWafer = [w, N, t, f, c, p, a](결함 있는 Wafer 만)
- verdict = 사람 판정 {v: 맞음 | 틀림 | 모름, memo, at}

6. wstats = Wafer, Layer 마다 [w, layer, n 결함, t 관통, f 수동 보정 전 후보, c 관통 판정 확인 필요, p 위치 없음, a 맵이 다름, out 위로 이어진 결함 수]
7. chains = 2개 이상 Layer 를 잇는 관통 사슬: w, chain, ls(Layer 번호), ids(결함 번호), lk(이은 판정 t, f, c), same
8. needs = {fix, jc} 가 남은 Layer 매칭 id, log = 사람이 한 일 차례(at, act 읽기, 다시 계산, 수동 보정, 관통 판정 확인, 사람 판정 + 그 순간 Layer 매칭마다 [id, status, corr, F, count])

9. 다시 계산하는 법(확인용)
- 아래 결함 a, 위 결함 b(같은 Wafer, 같은 Die): 차이 d = b.kla - a.kla. all 의 dx, dy
- 자동 보정: d 가 cand 안인 매칭 중 circ 원에 가장 많이 든 곳 → incl 안 매칭의 중앙값(2번) = F.c. 관통 결함 minDef 개, Wafer minWaf 장 이상이면 corr = F.c
- 그 밖 = 수동 보정 필요: cand 밖 매칭으로 같은 방법 = G(매칭 2개 이상만). 후보 = 기본 값 chk 안 + G 의 chk 안. cand 안 매칭도 G 도 없으면 관통 없음
- 수동 보정: 고른 매칭 차이를 incl 로 묶어 많은 쪽의 중앙값 = corr(기본 값 안, 밖 상관없음). 같은 수 = 사람이 고름
- 보정 뒤 위 결함마다 가장 가까운 아래 결함: |d - corr| <= judge 관통, <= border 관통 판정 확인 필요(판정 경계), 그 밖 관통 아님
- 사람이 '틀림' 이라고 한 매칭 = members, all, moved 로 초점, 보정 값, 판정 중 무엇이 틀렸는지 다시 셈

10. 앱(프로그램 판)에만 있는 값, 시안과 다른 곳
- 판정 = 엔진(Camtek 좌표로 셈). 이 기록의 좌표, 차이(kla, cam, one, corr, F, G, cards, all, Q) = 화면과 같은 값 = 위 2 ~ 9절과 같은 기준(차이 = KLA 좌표 차이)
- layers 마다 maps({Wafer: 맵 Die 목록 [X, Y]}), pitch(Die 크기 µm), pitchHow(장비 값, 다른 Layer, 어림)
- raw_cols[Layer 이름] = 원래 값 열 이름(KLA = XINDEX, YINDEX, XREL, YREL, DEFECTID 등, Camtek = 장비가 적은 열). def_cols, ex_cols 끝 raw = 그 결함의 원래 값(raw_cols 차례)
- row = 그 Layer 폴더를 읽은 차례(사진 없는 결함 포함, 1부터), size = 없음(null, 크기는 raw), cls = 화면 분류(KLA = CLASSNUMBER)
- pid, pid_same(시안 정답) = 없음. draft_lot = 없음
- excluded, all, inCand, Q, raw, log = 엔진이 더함(화면이 만든 기록 + 엔진만 가진 값)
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
    """Lot 하나 결과지 JSON. record = 화면이 만든 기록(시안 labRecord) + 엔진이 더한 값(desktop_waferstack.lab_save)."""
    folder = lab_dir(out_dir)
    rec = dict(schema=SCHEMA, kind='waferstack_lab', saved_at=record.get('saved_at') or datetime.now().isoformat(timespec='seconds'), app=__version__)
    rec.update((k, v) for k, v in record.items() if k not in rec)
    rec['guide'] = GUIDE_NAME
    path = _new_file(folder, f'{safe_name}_시험_{_stamp()}', 'json')
    with open(path, 'x', encoding='utf-8') as f:
        json.dump(rec, f, ensure_ascii=False)
    _write_guide(folder)
    return dict(path=str(path), folder=str(folder), name=path.name)


def summary_rows(name, rec):
    """JSON 하나 → 요약 CSV 줄(Layer 매칭마다, 시안 [결과지 모으기] 와 같은 열). 예전 판(schema 1) 기록 = 있는 열만."""
    out = []
    cfg = rec.get('cfg') or {}
    for p in rec.get('pairs') or []:
        F, G, corr, c, v, m = (p.get(k) or {} for k in ('F', 'G', 'corr', 'count', 'verdict', 'moved'))
        fc, gc, co, need = F.get('c') or [None, None], G.get('c') or [None, None], p.get('corr') or [None, None], p.get('need') or {}
        out.append([name, rec.get('name'), rec.get('saved_at'), p.get('id'), p.get('lo'), p.get('up'), p.get('loTool'), p.get('upTool'),
                    len(p.get('wafers') or []), p.get('text'), p.get('st'), fc[0], fc[1], F.get('defs'), F.get('wafers'), co[0], co[1],
                    p.get('mode') or '', len(p.get('picks') or []), c.get('t'), c.get('f'), c.get('c'), c.get('p'), c.get('a'), c.get('n'), c.get('N'),
                    v.get('v') or '', v.get('memo') or '', cfg.get('cand'), cfg.get('judge'), cfg.get('chk'),
                    p.get('corrLen'), m.get('n'), (m.get('before') or {}).get('med'), (m.get('after') or {}).get('med'), (m.get('after') or {}).get('max'),
                    len(p.get('all') or []), p.get('inCand'), len(p.get('drop') or []), 'Y' if need.get('fix') else '', 'Y' if need.get('jc') else '',
                    len(p.get('jpicks') or []), gc[0], gc[1], G.get('defs')])
    return out


def _cell(v):
    """CSV 칸 = 시안(JS String)과 같은 글: 없음 = 빈칸, true, false, 12.0 = 12, 목록 = JSON."""
    if v is None:
        return ''
    if isinstance(v, bool):
        return 'true' if v else 'false'
    if isinstance(v, float) and v.is_integer():
        return str(int(v))
    if isinstance(v, (list, dict)):
        return json.dumps(v, ensure_ascii=False)
    return v


def _csv(rows):
    buf = io.StringIO()
    csv.writer(buf, lineterminator='\r\n').writerows([[_cell(v) for v in r] for r in rows])
    return '\ufeff' + buf.getvalue()


def pack(out_dir):
    """폴더 안 결과지 JSON 전부 + 요약.csv + 결함.csv + 읽는법.txt → 결과지모음_{시각}.zip(같은 폴더). 깨진 JSON = 건너뜀(개수 알림)."""
    folder = lab_dir(out_dir)
    files = sorted(folder.glob('*.json')) if folder.is_dir() else []
    if not files:
        raise ValueError('모을 시험 결과지가 없습니다. 먼저 [시험 기록 저장]을 누르세요')
    rows, defs, good, bad = [CSV_COLS], [['파일', *DEF_COLS]], [], []
    for p in files:
        try:
            rec = json.loads(p.read_text(encoding='utf-8'))
            if not (isinstance(rec, dict) and rec.get('kind') == 'waferstack_lab'):
                raise ValueError(p.name)
            got = summary_rows(p.name, rec)
            if rec.get('schema') == SCHEMA:
                defs += [[p.name, *d] for d in rec.get('defects') or []]
            rows += got
            good.append(p)
        except (OSError, ValueError, KeyError, TypeError, AttributeError):
            bad.append(p.name)
    if not good:
        raise ValueError('읽을 수 있는 시험 결과지가 없습니다')
    path = _new_file(folder, f'결과지모음_{_stamp()}', 'zip')
    with zipfile.ZipFile(path, 'x', zipfile.ZIP_DEFLATED) as z:
        for p in good:
            z.write(p, p.name)
        z.writestr('요약.csv', _csv(rows))
        z.writestr('결함.csv', _csv(defs))
        z.writestr(GUIDE_NAME, GUIDE)
    return dict(path=str(path), folder=str(folder), lots=len(good), skipped=bad)
