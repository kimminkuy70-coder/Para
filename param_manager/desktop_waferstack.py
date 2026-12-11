"""Web UI adapter for 맨 위 탭 'Wafer Stack'(TB500, 화면 frontend/src/WaferStack.tsx). 계산 = waferstack.py.

  ws_open(path)              → Lot 폴더(Conder Scan 폴더 안) 바로 아래 폴더 + Layer 마다 고른 폴더(이 PC 기억 2D, 없으면 기본 규칙).
                               판정 설정 = 그 Lot 에 사람이 저장한 것, 없으면 처음 설정(12-11 답 4)
                               폴더마다 둘러보기(waferstack.survey: 장비, 스캔 결과, 리뷰 결과, Wafer, Slot), Wafer 마다 호기(Conder Scan Lot 폴더 = TB500 조회 로컬 캐시)
  ws_choose(layer, folder)   → 그 Layer 폴더 바꾸기: Lot 폴더 안 폴더 이름, 다른 폴더 전체 경로(장비 스캔 폴더), None = 뺌. 이 PC 에 기억
  ws_tool(layer, wafer, tool)→ 사람이 정한 호기(옵션, wafer None = 그 Layer 모두, tool None = 지움(자동), '' = 모름). Lot 을 열어 둔 동안만
  ws_retool()                → TB500 캐시를 받은 뒤(tb500_cache_update) 호기 다시 채움
  ws_load()                  → 고른 폴더를 모두 읽고 판정(작업 스레드, [멈춤] = ws_stop). 결과 = 요약 + 판정, 결함 줄은 ws_layer
  ws_layer(key)              → 그 Layer 결함 줄(4 MB IPC 안에 나눠 받음)
  ws_judge(cfg, act)         → 판정 설정 3줄로 다시 계산(act = 다시 계산, 되돌리기. 되돌리기 차례는 화면이 쥠, 사람이 고른 사진 매칭은 그대로)
  ws_plan(pair, kind, picks) → 사진 매칭 창 [확인] 전(kind = fix 수동 보정, jc 관통 판정 확인): 보정 값, 두 곳(tie), 적은 쪽(drop), 막는 까닭
  ws_apply(pair, kind, picks)→ 고른 사진 매칭으로 다시 판정(엔진이 2개 이상 규칙, 두 곳, 기본 값 밖 1개를 다시 확인)
  ws_keep(save)              → 판정 설정(숫자 3개 + 고른 사진 매칭) 그 Lot 에 저장 또는 저장 안 함(= 연 때 설정으로). [← 폴더 고치기], 다른 Lot 전에
  ws_recover(act)            → 중단된 판정 설정(저장도, 저장 안 함도 안 하고 끝난 것): get = 있는지, load = 그 Lot 을 그 폴더로 다시 열고 그 설정, drop = 버림
  ws_photo(layer, i)         → 그 결함 사진 바이트(base64), 고른 Layer 폴더 안 파일만
  ws_verdict(pair, v, memo)  → 시험(개발자 기능): Layer 매칭 사람 판정 맞음, 틀림, 모름(None = 지움) + 메모
  ws_lab_save()              → 시험 결과지 JSON(Lot 하나 = 파일 하나, 읽기 뒤 한 일 기록 포함) → 로컬 `Wafer Stack 시험\\`(desktop_waferstack_lab)
  ws_lab_pack()              → 그 폴더 결과지 전부 + 요약 CSV + 읽는 법 → zip(Claude 에게 줄 때)
  ws_save(name, kind, data, append) → Status HTML, ☑ 결함 xlsx, 사진 zip, Top view png + csv(화면이 만든 파일을 조각으로) → 로컬 결과 폴더 `Wafer Stack\\`, 덮어쓰기 없음(6A, 6B, Q4)

안전: 원본(Lot 폴더, 장비 스캔 폴더, 사진)은 **읽기만**(waferstack.py, 여기서는 open 'rb' 만).
쓰기 = 이 PC 로컬 Cache 의 기억 파일 하나(waferstack.json: 고른 폴더, 자료 서명, 사람이 저장한 판정 설정, 중단 되살리기) + 로컬 결과 폴더의 파일 뿐.
"""
from __future__ import annotations

import base64
import binascii
import copy
import json
import os
import threading
from pathlib import Path

from . import atomicfile, batchreport_store, desktop_progress, localdirs, waferstack as ws
from . import desktop_waferstack_lab as lab
from datetime import datetime
from .desktop_tb500 import ORDER, STAGES
from .desktop_wafermap import clean_name

OUT_DIR = 'Wafer Stack'
MEMO_FILE = 'waferstack.json'
MAX_LOTS = 300                 # 기억하는 Lot 수(오래된 것부터 지움)
MAX_PHOTO = 2_800_000          # 사진 한 장(base64 로 4 MB IPC 안)
MAX_PART = 3_000_000           # 저장 조각 글자 수
MAX_ROWS = 40_000              # ws_layer 한 번에 결함 줄 수
CFG_NAME = {'cand': '사진 매칭 후보 범위', 'judge': '관통 판정 범위', 'chk': '수동 보정시 사진 매칭 후보 범위'}
BLOCK = {'few': '수동 보정 = 매칭 2개 이상. 못 고르면 기준 사진을 모두 정하세요(매칭, 매칭 없음)',
         'out1': '기본 값 밖 사진 1개만으로는 보정하지 않습니다. 매칭을 더 고르거나 매칭 없음으로 정하세요',
         'tie': '고른 매칭이 두 곳(같은 수)입니다. 매칭을 하나 더 고르거나 둘 중 하나를 고르세요'}


def _key(p):
    return os.path.normcase(os.path.normpath(os.path.abspath(str(p))))


def _r(v):
    return None if v is None else round(v, 3)


def _rows(defects):
    out = []
    for d in defects:
        p = d['pos'] or (None, None)
        out.append([d['w'], d['die'][0], d['die'][1], _r(p[0]), _r(p[1]), d['cls'], os.path.basename(d['photo']) if d['photo'] else '', d['rec'], 1 if d['engr'] else 0,
                    d['tool'], [_r(v) if isinstance(v, float) else v for v in d['raw'].values()]])
    return out


def _picks_ok(picks):
    """기억 파일의 고른 사진 매칭 꼴: {Layer 매칭 id: {fix: {key: key | None}, jc: {…}, done: bool}}. 꼴이 다르면 버림(원본에는 영향 없음)."""
    if not isinstance(picks, dict):
        return {}
    out = {}
    for pid, v in picks.items():
        if isinstance(pid, str) and isinstance(v, dict):
            m = {k: {a: b for a, b in (v.get(k) or {}).items() if isinstance(a, str) and (b is None or isinstance(b, str))}
                 for k in ('fix', 'jc') if isinstance(v.get(k) or {}, dict)}
            out[pid] = dict(fix=m.get('fix', {}), jc=m.get('jc', {}), done=v.get('done') is True)
    return out


def _brief(p):
    """기록 한 줄의 Layer 매칭 요약: [id, status, 보정 값, 보정 초점, 관통 수 등]."""
    return [p['id'], p['status'], p['corr'], p['F']['c'] if p['F'] else None, p['count']]


class DesktopWaferStack:
    def __init__(self, config=None, tb500=None):
        self.config = config
        self.tb500 = tb500         # TB500 조회(desktop_tb500): Conder Scan 폴더, 로컬 캐시의 스캔마다 호기
        self.surveys = {}          # 폴더 경로 키 → waferstack.survey
        self.scans = {}            # Layer → TB500 스캔 목록(None = 조회 안 함)
        self.toolset = {}          # 사람이 정한 호기 {Layer: {Wafer: 호기 | ''}}
        self.slots, self.slot_how, self.conder = {}, '', False
        self.lot = None            # Lot 폴더 경로
        self.folders = []          # Lot 폴더 바로 아래 폴더
        self.choice = {}           # Layer → 폴더 이름 또는 전체 경로
        self.layers = []           # 읽은 Layer(아래 → 위): {key, folder, path, kind, eq, defects, maps, sig, files, bad}
        self.cfg = dict(ws.CFG0)
        self.picks = {}            # 고른 사진 매칭(위 _picks_ok 꼴)
        self.start = (dict(ws.CFG0), {})   # 연 때 판정 설정 = 저장한 것 또는 처음 설정(바꾼 것 = 이것과 다른 것)
        self.saved_loaded = False  # 저장한 판정 설정으로 열었음(첫 읽기 뒤 화면 알림)
        self.out = None
        self.cancel = threading.Event()
        self._memo = None
        self.lab_log = []          # 시험 결과지: 읽기 뒤 사람이 한 일(Lot 을 열면 비움)
        self.verdicts = {}         # 시험 결과지: Layer 매칭 id → {v, memo, at}

    # ------------------------------------------------------------ 기억(이 PC 로컬 Cache)
    def _memo_path(self):
        local = self.config.local_state()['root'] if self.config else None
        return Path(localdirs.cache_dir(str(local))) / MEMO_FILE if local else None

    @property
    def memo(self):
        if self._memo is None:
            self._memo, p = {'schema': 1, 'lots': {}}, self._memo_path()
            try:
                data = json.loads(p.read_text(encoding='utf-8')) if p and p.is_file() else {}
                if isinstance(data, dict) and isinstance(data.get('lots'), dict):
                    self._memo = data
            except (OSError, ValueError):
                pass               # 깨진 기억 = 처음부터(원본에는 영향 없음)
        return self._memo

    def _lot_memo(self, create=False):
        lots = self.memo['lots']
        k = _key(self.lot) if self.lot else None
        if k and create and k not in lots:
            lots[k] = {'choice': {}, 'sigs': {}}
            while len(lots) > MAX_LOTS:
                lots.pop(next(iter(lots)))
        if k and create:
            lots[k].pop('picks', None)     # 예전 판(고른 매칭 저절로 기억)의 것 = 버림(12-11 답 4: 사람이 저장한 것만)
        return lots.get(k) if k else None

    def _write_memo(self):
        p = self._memo_path()
        if p:
            p.parent.mkdir(parents=True, exist_ok=True)
            atomicfile.write_json(str(p), self.memo)

    # ------------------------------------------------------------ 1, 2 폴더 고르기
    def open(self, params):
        path = params.get('path')
        if not isinstance(path, str) or not path.strip() or len(path) > 4096:
            raise ValueError('Lot 폴더를 고르세요')
        path = os.path.normpath(path.strip())
        if not os.path.isdir(path):
            raise ValueError(f'폴더가 없습니다: {path}')
        self.cancel.clear()
        self.lot, self.folders = path, ws.lot_folders(path)
        self.surveys, self.toolset = {}, {}
        for n, f in enumerate(self.folders):
            desktop_progress.report(f'폴더 둘러보는 중 ({n + 1} / {len(self.folders)}) {f["name"]}')
            self._survey(self._path(f['name']))
        self.conder = bool(self.tb500 and any(f['layer'] for f in self.folders) and self.tb500.allows(path))
        m = self._lot_memo()
        names = {f['name'] for f in self.folders}
        if m and m.get('choice'):
            self.choice = {k: v for k, v in m['choice'].items() if k in ORDER and (v in names or os.path.isabs(v))}
            remembered = True
        else:
            self.choice, remembered = ws.default_choice(self.folders), False
        saved = (m or {}).get('saved') or {}
        try:
            cfg = ws.check_cfg(saved.get('cfg') or {})
        except ValueError:
            cfg = dict(ws.CFG0)
        self.cfg, self.picks = cfg, _picks_ok(saved.get('picks'))
        self.start = (dict(self.cfg), copy.deepcopy(self.picks))
        self.saved_loaded = bool(saved)
        self.layers, self.out, self.lab_log, self.verdicts = [], None, [], {}
        for k, v in self.choice.items():
            if os.path.isabs(v):
                self._survey(v)
        self._tb500()
        return self._folder_state(remembered)

    # ------------------------------------------------------------ 둘러보기, Slot, 호기(12-10 넷째)
    def _survey(self, path):
        k = _key(path)
        if k not in self.surveys:
            try:
                self.surveys[k] = ws.survey(path, self.cancel.is_set)
            except (OSError, ValueError) as exc:
                self.surveys[k] = dict(eq='', sk='', wafers={}, at=None, files=0, tree=None, sig='', err=str(exc))
        return self.surveys[k]

    def _tb500(self):
        """Layer 마다 TB500 스캔(Conder Scan Lot 폴더만) + Slot."""
        self.scans = {}
        for k in self.choice:
            try:
                self.scans[k] = self.tb500.layer_scans(self.lot, k) if self.conder else None
            except (OSError, ValueError):
                self.scans[k] = None
        self.slots, self.slot_how = ws.slots_of([self._survey(self._path(v)) for v in self.choice.values()])

    def _auto_tool(self, k, eq, w):
        """(호기, 근거): 그 Wafer 를 덮는 최신 스캔(같은 Wafer 두 번 = 최신), 없으면 폴더 호기가 하나면 그것, 아니면 모름(시안 autoTool)."""
        scans = self.scans.get(k)
        if scans is None or os.path.isabs(self.choice.get(k, '')):
            return '', 'TB500 조회 안 함 (Conder Scan Lot 폴더 아님)'
        mine = [x for x in scans if x['vendor'] == eq]
        slot = self.slots.get(w)
        hit = sorted([x for x in mine if w in x['wids']] or [x for x in mine if slot is not None and slot in x['slots']],
                     key=lambda x: x['at'], reverse=True)
        if hit:
            more = ', '.join(f"{x['at']} {x['machine']}" for x in hit[1:])
            return hit[0]['machine'], f"TB500 {hit[0]['at']}" + (f', 같은 Wafer {more} 스캔도 있음 = 최신' if more else '')
        ms = {x['machine'] for x in mine}
        if len(ms) == 1:
            return ms.pop(), 'TB500, 이 Wafer 없음 = 폴더 호기 하나'
        return '', 'TB500 에 없음'

    def _tools(self, k):
        """그 Layer 에 쓰는 폴더의 Wafer 마다 [호기('' = 모름), 근거]."""
        v = self._survey(self._path(self.choice[k]))
        own = self.toolset.get(k, {})
        return {w: [own[w], '사람이 정함'] if w in own else list(self._auto_tool(k, v['eq'], w)) for w in v['wafers']}

    def tool(self, params):
        if not self.lot:
            raise ValueError('Lot 폴더를 먼저 고르세요')
        k, w, t = params.get('layer'), params.get('wafer'), params.get('tool')
        if k not in self.choice:
            raise ValueError('Layer 를 확인하세요')
        ws_ = self._survey(self._path(self.choice[k]))['wafers']
        if (w is not None and w not in ws_) or not (t is None or (isinstance(t, str) and len(t) <= 100)):
            raise ValueError('호기를 확인하세요')
        own = self.toolset.setdefault(k, {})
        for x in ([w] if w is not None else list(ws_)):
            if t is None:
                own.pop(x, None)
            else:
                own[x] = t.strip()
        if any(L['key'] == k for L in self.layers):
            self._has()
            r = self._result()
            self._log('호기', layer=k, wafer=w, tool=t)
            return r
        return self._folder_state(True)

    def retool(self, params):
        if not self.lot:
            raise ValueError('Lot 폴더를 먼저 고르세요')
        self._tb500()
        if self.layers:
            self._has()
            r = self._result()
            self._log('호기 다시 채움')
            return r
        return self._folder_state(True)

    def _has(self):
        for L in self.layers:
            L['has'] = {w: v[0] for w, v in self._tools(L['key']).items()}
            for d in L['defects'] + L['excluded']:
                d['tool'] = L['has'].get(d['w'], '')

    def _order(self):
        return sorted({w for L in self.layers for w in L['has']}, key=lambda w: (self.slots.get(w) is None, self.slots.get(w) or 0, w))

    def _folder_state(self, remembered=None):
        def info(name, path):
            v = self._survey(path)
            return dict(eq=v['eq'], sk=v['sk'], wafers=len(v['wafers']), files=v['files'], at=v['at'], err=v.get('err', ''),
                        slots=sorted({self.slots.get(w) for w in v['wafers']} - {None}))
        folders = [dict(f, **info(f['name'], self._path(f['name']))) for f in self.folders]
        other = [dict(name=os.path.basename(v), path=v, layer=k, kind='base', star=False, **info(v, v)) for k, v in self.choice.items() if os.path.isabs(v)]
        return dict(lot=self.lot, name=os.path.basename(self.lot or ''), folders=folders, other=other, choice=self.choice,
                    stages=[s['key'] for s in STAGES], remembered=remembered, keep=self._keep(), conder=self.conder,
                    slots={str(sl): w for w, sl in self.slots.items() if sl is not None}, slotHow=self.slot_how,
                    tools={k: self._tools(k) for k in self.choice}, flip=sorted(ws.FLIP))

    # ------------------------------------------------------------ 판정 설정 저장(12-11 답 4: 사람이 저장하지 않으면 처음 설정)
    def _saved(self):
        return bool((self._lot_memo() or {}).get('saved'))

    def dirty(self, cfg=None, picks=None, start=None):
        """연 때 설정과 바꾼 것(창에 보이는 글)."""
        cfg, picks = cfg or self.cfg, self.picks if picks is None else picks
        c0, p0 = start or self.start
        out = [f'{CFG_NAME[k]} {c0[k]:g} → {cfg[k]:g} µm' for k in ws.CFG0 if cfg[k] != c0[k]]
        for kind, nm in (('fix', '수동 보정'), ('jc', '관통 판정 확인')):
            n = sum(1 for pid in set(picks) | set(p0)
                    if ((picks.get(pid) or {}).get(kind) or {}) != ((p0.get(pid) or {}).get(kind) or {})
                    or (kind == 'fix' and bool((picks.get(pid) or {}).get('done')) != bool((p0.get(pid) or {}).get('done'))))
            if n:
                out.append(f'{nm} {n}개 Layer 매칭')
        return out

    def _keep(self):
        return dict(saved=self._saved(), dirty=self.dirty() if self.lot else [], loaded=False)

    def _changed(self):
        """판정 설정이 바뀔 때마다: 바꾼 것이 있으면 중단 되살리기 기억(갑자기 끝나도 다음에 물음), 없으면 지움."""
        d = self.dirty()
        if d:
            self.memo['recover'] = dict(lot=self.lot, choice=dict(self.choice), cfg=dict(self.cfg), picks=copy.deepcopy(self.picks),
                                        dirty=d, at=datetime.now().isoformat(timespec='seconds'))
        elif self.memo.pop('recover', None) is None:
            return
        self._write_memo()

    def keep(self, params):
        """[저장] = 숫자 3개 + 고른 사진 매칭을 그 Lot 에 저장(처음 설정과 같으면 지움). [저장 안 함] = 연 때 설정으로 되돌림."""
        if not self.lot:
            raise ValueError('Lot 폴더를 먼저 고르세요')
        save = params.get('save')
        if type(save) is not bool:
            raise ValueError('저장할지 고르세요')
        d = self.dirty()
        if save:
            m = self._lot_memo(create=True)
            if self.cfg == ws.CFG0 and not self.picks:
                m.pop('saved', None)
            else:
                m['saved'] = dict(cfg=dict(self.cfg), picks=copy.deepcopy(self.picks), at=datetime.now().isoformat(timespec='seconds'))
            self.start = (dict(self.cfg), copy.deepcopy(self.picks))
        else:
            self.cfg, self.picks = dict(self.start[0]), copy.deepcopy(self.start[1])
        self.memo.pop('recover', None)
        self._write_memo()
        if self.layers:
            self._log('판정 설정 저장' if save else '판정 설정 저장 안 함', dirty=d)
        return dict(saved=self._saved(), dirty=[])

    def recover(self, params):
        """중단된 판정 설정: get = {lot, name, at, dirty} 또는 None, load = 그 Lot 을 그 폴더로 열고 그 설정(화면이 이어서 ws_load), drop = 버림."""
        act, r = params.get('act'), self.memo.get('recover')
        if act not in ('get', 'load', 'drop'):
            raise ValueError('act = get, load, drop')
        if not isinstance(r, dict) or not isinstance(r.get('lot'), str):
            r = None
        if act == 'get':
            return dict(recover=r and dict(lot=r['lot'], name=os.path.basename(r['lot']), at=r.get('at'), dirty=r.get('dirty') or []))
        if act == 'drop' or r is None:
            if self.memo.pop('recover', None) is not None:
                self._write_memo()
            return dict(recover=None)
        st = self.open(dict(path=r['lot']))
        names = {f['name'] for f in self.folders}
        ch = r.get('choice') if isinstance(r.get('choice'), dict) else {}
        self.choice = {k: v for k, v in ch.items() if k in ORDER and isinstance(v, str) and (v in names or (os.path.isabs(v) and os.path.isdir(v)))} or self.choice
        try:
            self.cfg = ws.check_cfg(r.get('cfg') or {})
        except ValueError:
            pass
        self.picks, self.saved_loaded = _picks_ok(r.get('picks')), False
        st.update(choice=self.choice, keep=self._keep())
        return st

    def choose(self, params):
        if not self.lot:
            raise ValueError('Lot 폴더를 먼저 고르세요')
        layer, folder = params.get('layer'), params.get('folder')
        self.cancel.clear()
        if layer not in ORDER:
            raise ValueError('Layer 를 확인하세요')
        if folder is None:
            self.choice.pop(layer, None)
        elif isinstance(folder, str) and (folder in {f['name'] for f in self.folders} or (os.path.isabs(folder) and os.path.isdir(folder))):
            self.choice[layer] = folder
            self._survey(self._path(folder))
        else:
            raise ValueError('폴더를 확인하세요')
        self.toolset.pop(layer, None)
        m = self._lot_memo(create=True)
        m['choice'] = dict(self.choice)
        self._write_memo()
        self._tb500()
        return self._folder_state(True)

    def _path(self, folder):
        return folder if os.path.isabs(folder) else os.path.join(self.lot, folder)

    # ------------------------------------------------------------ 읽기 + 판정
    def stop(self):
        self.cancel.set()
        return dict(stopping=True)

    def load(self, params):
        if not self.lot:
            raise ValueError('Lot 폴더를 먼저 고르세요')
        self.cancel.clear()
        keys = sorted(self.choice, key=ORDER.get)
        layers, changed = [], []
        m = self._lot_memo(create=True)
        for n, k in enumerate(keys):
            desktop_progress.report(f'{k} 읽는 중 ({n + 1} / {len(keys)})')
            folder = self.choice[k]
            v = self._survey(self._path(folder))
            try:
                # 폴더 목록 = 둘러볼 때 읽은 것을 첫 읽기에 한 번 씀(네트워크 목록 두 번 안 읽음), 다음 읽기는 새로
                r = ws.read_layer(self._path(folder), self.cancel.is_set, tree=v.pop('tree', None), flip=k in ws.FLIP)
            except InterruptedError:
                raise ValueError('멈춤') from None
            r.update(key=k, folder=folder, path=self._path(folder), sk=v['sk'])
            if r['defects'] or r['excluded']:
                layers.append(r)               # 자료가 아예 없는 Layer = 건너뜀(5B)
            old = m['sigs'].get(k)
            if old and old.get('folder') == folder and old.get('sig') != r['sig']:
                changed.append(k)
            m['sigs'][k] = dict(folder=folder, sig=r['sig'])
        self._write_memo()
        self.layers = layers
        self._has()
        self.skipped = [k for k in keys if k not in {L['key'] for L in layers}]
        r = self._result(changed=changed)
        r['keep']['loaded'], self.saved_loaded = self.saved_loaded, False
        self._log('읽기', folders=dict(self.choice), changed=changed, cfg=dict(self.cfg), dirty=r['keep']['dirty'])
        return r

    def _ix(self):
        return {L['key']: {d['key']: i for i, d in enumerate(L['defects'])} for L in self.layers}

    def _result(self, changed=None):
        self.out = ws.analyze(self.layers, self.cfg, self.picks, order=self._order())
        idx = self._ix()
        pairs = []
        for p in self.out['pairs']:
            lo, up = idx[p['lo']], idx[p['up']]
            two = lambda m: [[lo[a], up[b] if b is not None else None] for a, b in m.items()]
            q = dict(p, picks=two(p['picks']), jpicks=two(p['jpicks']), drop=[lo[a] for a in p['drop']])
            for f in ('F', 'G'):
                if p[f]:
                    q[f] = dict(p[f], members=[[lo[a], up[b]] for a, b in p[f]['members']])
            pairs.append(q)
        res = {}
        for k, R in self.out['res'].items():
            n = len(R)
            res[k] = dict(st=''.join(R[i]['st'] for i in range(n)), lo=[R[i].get('lo') for i in range(n)], ll=[R[i].get('ll') for i in range(n)],
                          dd=[None if R[i].get('dd') is None else round(R[i]['dd'], 1) for i in range(n)],
                          x={i: {f: R[i][f] for f in ('y', 'gap', 'nj', 'out') if R[i].get(f)} for i in range(n)
                             if any(R[i].get(f) for f in ('y', 'gap', 'nj', 'out'))})   # y 고른 매칭, gap 건너뛴 비교, nj 판정 못 함(그 Layer 매칭 id), out 기본 값 밖 후보
        known = next((L['pitch'] for L in self.layers if L.get('pitch')), None)
        # 어림 = 모든 Layer 의 Die 안 좌표 가장 큰 값 하나(Layer 마다 따로 어림하면 Die 크기가 달라 Top view, Stack 에서 위아래 점이 어긋남)
        ps = [d['pos'] for L in self.layers for d in L['defects'] if d['pos'] is not None]
        guess = [_r(max(p[0] for p in ps)), _r(max(p[1] for p in ps))] if ps else None

        def pitch(L):
            """Die 크기 µm(Die 안 점 그리기): 이 Layer 장비 값 → 같은 Lot 다른 Layer → 모든 Layer Die 안 좌표 가장 큰 값(어림)."""
            if L.get('pitch'):
                return [_r(v) for v in L['pitch']], '장비 값'
            if known:
                return [_r(v) for v in known], '다른 Layer'
            return guess, '어림'
        layers = [dict(key=L['key'], folder=L['folder'], path=L['path'], kind=L['kind'], eq=L['eq'], sk=L['sk'], files=L['files'], n=len(L['defects']),
                       nx=len(L['excluded']), flip=L['flip'], bad=L['bad'][:50], nbad=len(L['bad']), tools=sorted(set(L['has'].values())),
                       has=L['has'], wafers=sorted({d['w'] for d in L['defects']}), maps={w: sorted(v) for w, v in L['maps'].items()},
                       **dict(zip(('pitch', 'pitchHow'), pitch(L))))
                  for L in self.layers]
        base = {k: {w: [_r(v[0]), _r(v[1])] for w, v in b.items()} for k, b in self.out['base'].items()}
        order = self._order()
        return dict(lot=self.lot, name=os.path.basename(self.lot), layers=layers, skipped=getattr(self, 'skipped', []), pairs=pairs, res=res,
                    order=order, slots={w: self.slots.get(w) for w in order}, slotHow=self.slot_how, conder=self.conder,
                    base=base, chains=[dict(root=list(c['root']), steps=c['steps']) for c in self.out['chains']], cfg=self.out['cfg'],
                    cfg0=ws.CFG0, fixed=dict(circ=ws.CIRC, incl=ws.INCL, minDef=ws.MIN_DEF, minWaf=ws.MIN_WAF, border=ws.BORDER),
                    msg=ws.MSG, changed=changed or [], k2c=list(ws.KLA_TO_CAM), keep=self._keep())   # k2c = 화면이 KLA, Camtek 좌표를 둘 다 보임

    def _need_layers(self):
        if not self.layers:
            raise ValueError('먼저 [읽기]를 누르세요')

    def layer(self, params):
        """결함 줄: [Wafer, X, Y, x, y, 분류, 사진 파일 이름(없음 = ''), Recipe, 재리뷰, 호기, 원래 값(KLA = XINDEX, YINDEX, XREL, YREL, DEFECTID / Cam = X, Y, x, y, id)]."""
        self._need_layers()
        L = next((x for x in self.layers if x['key'] == params.get('key')), None)
        if L is None:
            raise ValueError('Layer 를 확인하세요')
        start = params.get('start', 0)
        if type(start) is not int or start < 0:
            raise ValueError('시작 줄을 확인하세요')
        return dict(key=L['key'], start=start, total=len(L['defects']), rows=_rows(L['defects'][start:start + MAX_ROWS]),
                    raw=list(L['defects'][0]['raw']) if L['defects'] else [])

    def judge(self, params):
        self._need_layers()
        act = params.get('act', '다시 계산')
        if act not in ('다시 계산', '되돌리기'):
            raise ValueError('act = 다시 계산, 되돌리기')
        self.cfg = ws.check_cfg(params.get('cfg') or {})
        r = self._result()
        self._changed()
        self._log(act, cfg=dict(self.cfg))
        return r

    def _picks(self, params):
        """[[아래 번호, 위 번호 | None]] → {아래 key: 위 key | None}."""
        self._need_layers()
        pid, kind, picks = params.get('pair'), params.get('kind'), params.get('picks')
        p = next((x for x in self.out['pairs'] if x['id'] == pid), None) if self.out else None
        if p is None or kind not in ('fix', 'jc') or not isinstance(picks, list):
            raise ValueError('Layer 매칭을 확인하세요')
        lo = next(L for L in self.layers if L['key'] == p['lo'])['defects']
        up = next(L for L in self.layers if L['key'] == p['up'])['defects']
        out = {}
        for item in picks:
            if not (isinstance(item, list) and len(item) == 2 and type(item[0]) is int and 0 <= item[0] < len(lo)
                    and (item[1] is None or (type(item[1]) is int and 0 <= item[1] < len(up)))):
                raise ValueError('고른 매칭을 확인하세요')
            out[lo[item[0]]['key']] = up[item[1]]['key'] if item[1] is not None else None
        return p, kind, out

    def _plan(self, params):
        p, kind, sel = self._picks(params)
        return p, kind, ws.plan_preview(self.layers, self.cfg, self.picks, p['id'], kind, sel)

    def plan(self, params):
        p, kind, r = self._plan(params)
        ix = self._ix()
        lo, up = ix[p['lo']], ix[p['up']]
        r['win'] = [[lo[a], up[b] if b is not None else None] for a, b in r['win'].items()]
        if 'tie' in r:
            r['tie'] = [[lo[x] for x in g] for g in r['tie']]       # 곳마다 아래 결함 번호(같은 수, 화면이 한 곳을 고르거나 1개 더)
        if 'drop' in r:
            r['drop'] = [lo[x] for x in r['drop']]
        return r

    def apply(self, params):
        p, kind, r = self._plan(params)
        if r['block'] or r['mode'] == 'tie':
            raise ValueError(BLOCK[r['block'] or 'tie'])          # 화면 단추가 잠겨도 엔진이 다시 막음(2개 이상, 두 곳, 기본 값 밖 1개)
        pid = p['id']
        if kind == 'fix':
            self.picks[pid] = dict(fix=r['win'], jc={}, done=True)   # 보정 값이 바뀌면 전에 정한 관통 판정 확인은 버림(시안)
        else:
            self.picks[pid] = dict(self.picks.get(pid) or dict(fix={}, done=False), jc=r['win'])
        out = self._result()
        self._changed()
        self._log('수동 보정' if kind == 'fix' else '관통 판정 확인', pair=pid, picks=params['picks'], drop=r.get('drop') or [])
        return out

    # ------------------------------------------------------------ 시험 결과지(개발자 기능, 12-10)
    def _log(self, act, **kw):
        self.lab_log.append(dict(at=datetime.now().isoformat(timespec='seconds'), act=act, **kw,
                                 pairs=[_brief(p) for p in self.out['pairs']] if self.out else []))

    def verdict(self, params):
        self._need_layers()
        pid, v, memo = params.get('pair'), params.get('v'), params.get('memo', '')
        if not any(p['id'] == pid for p in self.out['pairs']):
            raise ValueError('Layer 매칭을 확인하세요')
        if (v is not None and v not in lab.VERDICTS) or not isinstance(memo, str) or len(memo) > 2000:
            raise ValueError('판정을 확인하세요')
        if v is None and not memo:
            self.verdicts.pop(pid, None)
        else:
            self.verdicts[pid] = dict(v=v, memo=memo, at=datetime.now().isoformat(timespec='seconds'))
        self._log('사람 판정', pair=pid, verdict=self.verdicts.get(pid))
        return dict(verdicts=self.verdicts)

    def lab_save(self, params):
        self._need_layers()
        r = self._result()
        for p in r['pairs']:
            p.pop('cards', None)                     # 사진 매칭 창 후보 = 화면용
            p['verdict'] = self.verdicts.get(p['id'])
        r.pop('msg', None)
        r.pop('changed', None)
        r.update(defects={L['key']: _rows(L['defects']) for L in self.layers},
                 raw_cols={L['key']: list(L['defects'][0]['raw']) if L['defects'] else [] for L in self.layers}, log=self.lab_log)
        return lab.save_record(self._out_dir(), r, clean_name(r['name']))

    def lab_pack(self, params):
        return lab.pack(self._out_dir())

    def photo(self, params):
        self._need_layers()
        L = next((x for x in self.layers if x['key'] == params.get('layer')), None)
        i = params.get('i')
        if L is None or type(i) is not int or not 0 <= i < len(L['defects']) or not L['defects'][i]['photo']:
            raise ValueError('사진을 확인하세요')
        p = os.path.normpath(os.path.join(L['path'], L['defects'][i]['photo']))
        if not _key(p).startswith(_key(L['path']).rstrip(os.sep) + os.sep):
            raise ValueError('사진을 확인하세요')
        size = os.path.getsize(p)
        if size > MAX_PHOTO:
            raise ValueError(f'사진이 너무 큽니다 ({size:,} byte)')
        with open(p, 'rb') as f:
            data = f.read()
        ext = os.path.splitext(p)[1].lower().lstrip('.')
        mime = {'jpg': 'jpeg', 'jpeg': 'jpeg', 'png': 'png', 'bmp': 'bmp', 'gif': 'gif'}.get(ext, 'jpeg')
        return dict(mime=f'image/{mime}', data=base64.b64encode(data).decode('ascii'), name=os.path.basename(p))

    # ------------------------------------------------------------ 6 Status 저장
    def _out_dir(self):
        local = Path(self.config.local_state()['root']) if self.config else Path.cwd()
        return batchreport_store.local_root(local, []) / OUT_DIR

    # 저장 종류 → 첫 조각의 머리(이 꼴이 아니면 거부). csv = 글이라 머리 검사 없음
    SAVE_HEAD = {'html': b'<!doctype html', 'xlsx': b'PK\x03\x04', 'zip': b'PK\x03\x04', 'png': b'\x89PNG\r\n\x1a\n', 'csv': b''}

    def save(self, params):
        """Status HTML, ☑ 결함 엑셀(xlsx), 사진 zip, 보이는 Top view PNG + 결함 CSV. 처음 = 새 파일(덮어쓰기 없음), 다음 조각 = 같은 이름 뒤에 붙임."""
        kind = params.get('kind', 'html')
        if set(params) - {'name', 'kind', 'data', 'append'} or kind not in self.SAVE_HEAD:
            raise ValueError('저장할 내용을 확인하세요')
        name, data, append = clean_name(params.get('name')), params.get('data'), params.get('append', False)
        if not isinstance(data, str) or len(data) > MAX_PART or type(append) is not bool:
            raise ValueError('저장할 내용을 확인하세요')
        try:
            raw = base64.b64decode(data, validate=True)
        except (binascii.Error, ValueError) as exc:
            raise ValueError('저장할 내용을 확인하세요') from exc
        out = self._out_dir()
        if append:
            path = out / f'{name}.{kind}'
            if not path.is_file():
                raise ValueError('파일의 첫 조각을 먼저 저장하세요')
            with open(path, 'ab') as f:
                f.write(raw)
            return dict(stem=name, path=str(path), folder=str(out))
        head = raw.lstrip().lower() if kind == 'html' else raw
        if not head.startswith(self.SAVE_HEAD[kind]):
            raise ValueError(f'{kind} 파일이 아닙니다')
        out.mkdir(parents=True, exist_ok=True)
        stem, k = name, 2
        while (out / f'{stem}.{kind}').exists():
            stem, k = f'{name}_{k}', k + 1          # 앞서 저장한 것을 덮어쓰지 않음
        with open(out / f'{stem}.{kind}', 'xb') as f:
            f.write(raw)
        return dict(stem=stem, path=str(out / f'{stem}.{kind}'), folder=str(out))
