"""Web UI adapter for 맨 위 탭 'Wafer Stack'(TB500, 화면 frontend/src/WaferStack.tsx). 계산 = waferstack.py.

  ws_add(path)               → 넣은 폴더 하나(작업 스레드): 바로 아래에 Layer 폴더가 있으면 Lot 폴더 = 바로 아래 폴더마다 결과 폴더, 아니면 그 폴더 하나.
                               결과 폴더마다 둘러보기(waferstack.survey: 장비, 스캔 결과, 리뷰 결과, Wafer, Slot) + 이름의 Layer 근거(evidence) + 결함 수.
                               Conder Scan Lot 폴더 = Layer 마다 TB500 조회 로컬 캐시의 스캔(화면이 Wafer 마다 호기를 채움). 그 Lot 1 단계 기억(mem)이 있으면 같이
  ws_drop(root)              → 넣은 폴더 빼기
  ws_rescan()                → TB500 캐시를 받은 뒤(tb500_cache_update) 스캔 다시 읽음
  ws_lot(root, lot)          → 폴더 이름으로 Lot 을 모를 때 사람이 넣은 Lot 이름으로 TB500 조회(12-11 시험판 피드백 8)
  ws_load(use, tools, mem)   → Layer 마다 쓰는 결과 폴더 하나를 읽고 판정(작업 스레드, [멈춤] = ws_stop). 판정 설정 = 그 Lot 에 저장한 것, 없으면 처음 설정(12-11 답 4)
                               tools = Wafer 마다 호기(화면이 정함), mem = 1 단계 기억(놓을 곳, 쓰는 폴더, 호기 고침, 그 Lot 에 이 PC 기억). 결과 = 요약 + 판정, 결함 줄은 ws_layer
  ws_layer(key)              → 그 Layer 결함 줄(4 MB IPC 안에 나눠 받음)
  ws_judge(cfg, act)         → 판정 설정 3줄로 다시 계산(act = 다시 계산, 되돌리기. 되돌리기 차례는 화면이 쥠, 사람이 고른 사진 매칭은 그대로)
  ws_plan(pair, kind, picks) → 사진 매칭 창 [확인] 전(kind = fix 수동 보정, jc 관통 판정 확인): 보정 값, 두 곳(tie), 적은 쪽(drop), 막는 까닭
  ws_apply(pair, kind, picks)→ 고른 사진 매칭으로 다시 판정(엔진이 2개 이상 규칙, 두 곳, 기본 값 밖 1개를 다시 확인)
  ws_keep(save)              → 판정 설정(숫자 3개 + 고른 사진 매칭) 그 Lot 에 저장 또는 저장 안 함(= 연 때 설정으로, + result). [← 폴더 고치기], 다른 Lot 전에
  ws_recover(act)            → 중단된 판정 설정(저장도, 저장 안 함도 안 하고 끝난 것): get = 있는지, load = 그 폴더를 다시 넣고 읽어 그 설정으로({step1, result}), drop = 버림
  ws_photo(layer, i)         → 그 결함 사진 바이트(base64), 고른 Layer 폴더 안 파일만
  ws_verdict(pair, v, memo)  → 시험(개발자 기능): Layer 매칭 사람 판정 맞음, 틀림, 모름(None = 지움) + 메모
  ws_lab_save(data, append, done) → 시험 결과지 JSON schema 3(Lot 하나 = 파일 하나): 화면이 만든 기록(시안 labRecord)을 조각으로 받아
                               엔진만 가진 값(사진 없어 뺀 결함, 같은 Die 매칭 전부, 원래 값, 맵, 한 일 기록)을 더함 → 로컬 `Wafer Stack 시험\\`(desktop_waferstack_lab)
  ws_lab_pack()              → 그 폴더 결과지 전부 + 요약 CSV + 결함 CSV + 읽는 법 → zip(Claude 에게 줄 때)
  ws_save(name, kind, data, append) → Status HTML, ☑ 결함 xlsx, 사진 zip, Top view png + csv(화면이 만든 파일을 조각으로) → 로컬 결과 폴더 `Wafer Stack\\`, 덮어쓰기 없음(6A, 6B, Q4)

안전: 원본(Lot 폴더, 장비 스캔 폴더, 사진)은 **읽기만**(waferstack.py, 여기서는 open 'rb' 만).
쓰기 = 이 PC 로컬 Cache 의 기억 파일 하나(waferstack.json: 1 단계 기억, 자료 서명, 사람이 저장한 판정 설정, 중단 되살리기) + 로컬 결과 폴더의 파일 뿐.
"""
from __future__ import annotations

import base64
import binascii
import copy
import hashlib
import json
import math
import os
import threading
from collections import Counter
from pathlib import Path

from . import atomicfile, batchreport_store, desktop_progress, localdirs, wafermap_profiles, waferstack as ws
from . import desktop_waferstack_lab as lab
from datetime import datetime
from .desktop_tb500 import ORDER, STAGES, lot_of_folder
from .desktop_wafermap import clean_name

OUT_DIR = 'Wafer Stack'
MEMO_FILE = 'waferstack.json'
MAX_LOTS = 300                 # 기억하는 Lot 수(오래된 것부터 지움)
MAX_PHOTO = 2_800_000          # 사진 한 장(base64 로 4 MB IPC 안)
MAX_PART = 3_000_000           # 저장 조각 글자 수
MAX_ROWS = 40_000              # ws_layer 한 번에 결함 줄 수
MAX_LAYER_BYTES = 2_400_000    # ws_layer JSON 4 MB IPC 안전 한도
MAX_LAB = 400_000_000          # 시험 기록 JSON 하나(화면이 조각으로 보냄)
CFG_NAME = {'cand': '사진 매칭 후보 범위', 'judge': '관통 판정 범위', 'chk': '수동 보정시 사진 매칭 후보 범위'}
BLOCK = {'few': '수동 보정 = 매칭 2개 이상. 못 고르면 기준 사진을 모두 정하세요(매칭, 매칭 없음)',
         'out1': '기본 값 밖 사진 1개만으로는 보정하지 않습니다. 매칭을 더 고르거나 매칭 없음으로 정하세요',
         'tie': '고른 매칭이 두 곳(같은 수)입니다. 매칭을 하나 더 고르거나 둘 중 하나를 고르세요'}
_ALLOWED_ROOTS: set[str] = set()


def _key(p):
    return os.path.normcase(os.path.normpath(os.path.abspath(str(p))))


def _r(v):
    return None if v is None else round(v, 3)


def _rows(defects):
    out = []
    for d in defects:
        p = d['pos'] or (None, None)
        out.append([d['w'], d['die'][0], d['die'][1], _r(p[0]), _r(p[1]), d['cls'], os.path.basename(d['photo']) if d['photo'] else '', d['rec'], 1 if d['engr'] else 0,
                    d['tool'], _raw(d), d.get('row'), d.get('gray')])   # gray = 흑백 프레임만(Color 없음): [px, py, W, H, cw, ch, gp], 화면이 Gray Crop 으로 자름
    return out


def _raw(d):
    return [_r(v) if isinstance(v, float) else v for v in d['raw'].values()]


def _r1(v):
    return None if v is None else round(v, 1)


def _ids(defects):
    """결함마다 그 Wafer 안 번호(1부터, 화면 d.id = 시험 기록 id)."""
    n, out = Counter(), []
    for d in defects:
        n[d['w']] += 1
        out.append(n[d['w']])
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


def _hid(path):
    """폴더 id(화면 data-f, 이 PC 기억에 같은 id): 경로 키 sha1 앞 10자."""
    return hashlib.sha1(_key(path).encode('utf-8', 'surrogatepass')).hexdigest()[:10]


def _at(t):
    return datetime.fromtimestamp(t).strftime('%Y-%m-%d %H:%M') if t else ''


def _lot_name(path):
    """Lot 이름 = 폴더 이름의 괄호 앞(A2417K(CCP) = A2417K)."""
    return os.path.basename(os.path.normpath(path or '')).split('(')[0].strip()


def _brief(p):
    """기록 한 줄의 Layer 매칭 요약: [id, status, 보정 값, 보정 초점, 관통 수 등]."""
    return [p['id'], p['status'], p['corr'], p['F']['c'] if p['F'] else None, p['count']]


class DesktopWaferStack:
    @classmethod
    def allows(cls, path) -> bool:
        try:
            target = os.path.normcase(os.path.realpath(str(path)))
        except OSError:
            return False
        return any(target == r or target.startswith(r.rstrip(os.sep) + os.sep) for r in _ALLOWED_ROOTS)

    def __init__(self, config=None, tb500=None):
        self.config = config
        self.tb500 = tb500         # TB500 조회(desktop_tb500): Conder Scan 폴더, 로컬 캐시의 스캔마다 호기
        self.surveys = {}          # 폴더 경로 키 → waferstack.survey
        self.roots = []            # 넣은 폴더(차례): {id, p, lot, conder, say, kids, tb}(tb = TB500 조회 Lot {lot, sm, how} | None)
        self.lot_names = {}        # 사람이 넣은 Lot 이름(폴더 경로 키 → tb), 같은 폴더를 다시 넣으면 그대로
        self.found = {}            # 결과 폴더 id → {id, root, path, rel, name, ev, auto, conf, ex, def_}
        self.scans = {}            # 넣은 폴더 id → {Layer: TB500 스캔 목록}(Lot 이름을 아는 폴더만)
        self.slots, self.slot_how = {}, ''
        self.lot, self.lot_conder = None, False   # 읽은 Lot(판정 설정 저장 단위) = 쓰는 폴더가 든 첫 Lot 폴더
        self.use = {}              # 읽은 Layer → 결과 폴더 경로
        self.recover_mem = {}      # 중단 되살리기에 같이 적는 것(넣은 폴더, 호기, 1 단계 기억)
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
        self._lab_buf = None       # 시험 결과지: 화면이 보내는 중인 조각
        self._profiles = wafermap_profiles.ProfileStore(self._cfg_dict)
        self._device = None
        self._skip_map_only = False
        self._layer_cache = {}
        self._ocr_remap = {}
        self._ocr_merged = []
        self._active_profile, self._profile_hit, self._prof_pitch = None, False, None
        self._active_k2c = list(ws.KLA_TO_CAM)

    def _cfg_dict(self):
        if not self.config:
            return {}
        out = {}
        try:
            raw = self.config.read() if hasattr(self.config, 'read') else {}
            if isinstance(raw, dict):
                out.update(raw)
        except Exception:
            pass
        try:
            loc = self.config.local_state()
            if isinstance(loc, dict) and loc.get('root'):
                out['local_dir'] = str(loc['root'])
        except Exception:
            pass
        return out

    def _match_profile(self, lot_text='', layers=None):
        prof = self._profiles.match_for_lot(lot_text, layers, self._device, fallback_tb500=True)
        return prof or wafermap_profiles.builtin_tb500()

    # ------------------------------------------------------------ 디바이스별 Wafer Map 환경 + TB500 직접 조회
    def dev_list(self, params=None):
        profs = self._profiles.list_profiles()
        share_dir, local_dir = self._profiles.dirs()
        lot_txt = (self.lot or '') + ' ' + ' '.join(r.get('p', '') for r in self.roots)
        matched = self._match_profile(lot_txt, self.layers)
        return dict(profiles=profs, selected=self._device, matched=matched['device'], shareDir=share_dir, localDir=local_dir)

    def dev_inspect(self, params):
        folder = (params or {}).get('folder')
        if not isinstance(folder, str) or not folder.strip():
            raise ValueError('분석할 스캔 폴더를 고르세요')
        return wafermap_profiles.inspect_scan_folder(folder.strip())

    def dev_save(self, params):
        data = (params or {}).get('profile') or params
        res = self._profiles.save_profile(data, overwrite=(params or {}).get('overwrite') is True)
        if not res.get('ok'):
            return dict(res, **self.dev_list())          # 이미 있음 = 아무것도 안 바꿈, 화면이 덮어쓰기를 물음
        self._layer_cache.clear()
        self._device = res['profile']['device']
        return dict(res, **self.dev_list())

    def dev_delete(self, params):
        dev = (params or {}).get('device')
        res = self._profiles.delete_profile(dev)
        if self._device and self._device.upper() == str(dev or '').strip().upper():
            self._device = None
        self._layer_cache.clear()
        return dict(res, **self.dev_list())

    def dev_select(self, params):
        dev = (params or {}).get('device')
        self._device = wafermap_profiles.clean_device_name(dev) or None
        return self.dev_list()

    def tb500_lookup(self, params):
        if not self.tb500:
            raise ValueError('TB500 조회가 연결되지 않았습니다')
        p = params or {}
        return self.tb500.lookup_direct(lot=p.get('lot', ''), folder_path=p.get('folder'), sm=p.get('sm', ''))

    def tb500_history(self, params):
        if not self.tb500:
            raise ValueError('TB500 조회가 연결되지 않았습니다')
        p = params or {}
        return self.tb500.history_for(p.get('lot', ''), sm=p.get('sm', ''), folder=p.get('folder', ''), code=p.get('code', ''))

    def tb500_report(self, params):
        if not self.tb500:
            raise ValueError('TB500 조회가 연결되지 않았습니다')
        return self.tb500.report_by_id((params or {}).get('id'))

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
            lots[k] = {'sigs': {}}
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

    # ------------------------------------------------------------ 1 폴더 불러오기(시안 1 단계: 넣은 폴더 여럿 → 결과 폴더, Layer 근거)
    def add(self, params):
        """넣은 폴더 하나(같은 폴더 = 다시 둘러봄): 바로 아래에 Layer 폴더가 있으면 Lot 폴더 = 바로 아래 폴더마다 결과 폴더, 아니면 그 폴더 하나."""
        path = params.get('path')
        if not isinstance(path, str) or not path.strip() or len(path) > 4096:
            raise ValueError('폴더를 고르세요')
        path = os.path.normpath(path.strip())
        if not os.path.isdir(path):
            raise ValueError(f'폴더가 없습니다: {path}')
        _ALLOWED_ROOTS.add(os.path.normcase(os.path.realpath(path)))
        self.cancel.clear()
        lot, found = ws.result_folders(path)
        rid, kids, nf = 'r' + _hid(path), [], 0
        for n, (fp, rel) in enumerate(found):
            self.surveys.pop(_key(fp), None)
            desktop_progress.report(f'폴더 {n + 1}개 확인, 결과 폴더 {nf}개 찾음 ({n + 1}/{len(found)})')
            v = self._survey(fp)
            name = rel[-1] if rel else os.path.basename(path) or path
            ev = ws.evidence(name, 0 if rel else -1)
            if lot and not v['eq'] and not ev:
                continue           # Lot 폴더 안 자료도 Layer 근거도 없는 폴더(보고서 등) = 안 보임
            auto, conf, ex = ws.layer_guess(name, ev)
            fid = 'f' + _hid(fp)
            self.found[fid] = dict(id=fid, root=rid, path=fp, rel=rel, name=name, ev=ev, auto=auto, conf=conf, ex=ex, def_=ws.defect_count(fp, v))
            kids.append(fid)
            nf += v['eq'] != ''
        conder = bool(lot and self.tb500 and self.tb500.allows(path))
        kind = {'scan': '스캔 결과 폴더', 'review': '리뷰 결과 폴더'}.get(self._survey(path)['sk'] if not lot else '', '결과 폴더')
        say = ('Conder Scan 의 Lot 폴더' if conder else 'Lot 폴더 (Conder Scan 밖)') if lot else kind + ('' if self.tb500 and self.tb500.allows(path) else ' (Conder Scan 밖)')
        old = next((r for r in self.roots if r['id'] == rid), None)
        for f in (old or {}).get('kids', []):
            if f not in kids:
                self.found.pop(f, None)
        root = dict(id=rid, p=path, lot=lot, conder=conder, say=say, kids=kids, tb=self._tb(path, lot))
        self.roots = [root if r['id'] == rid else r for r in self.roots] if old else self.roots + [root]
        self._scans(root)
        m = self.memo['lots'].get(_key(path)) if lot else None
        return self._step1(mem=(m or {}).get('step1'))

    def drop(self, params):
        """넣은 폴더 빼기(그 결과 폴더도). 다시 넣기 = ws_add."""
        rid = params.get('root')
        root = next((r for r in self.roots if r['id'] == rid), None)
        if not root:
            raise ValueError('넣은 폴더를 확인하세요')
        for f in root['kids']:
            self.found.pop(f, None)
        self.roots.remove(root)
        self.scans.pop(rid, None)
        return self._step1()

    def rescan(self, params):
        """TB500 캐시를 받은 뒤(tb500_cache_update): Conder Scan Lot 폴더의 Layer 마다 스캔을 다시 읽음."""
        for r in self.roots:
            self._scans(r)
        return self._step1()

    def _tb(self, path, lot):
        """TB500 조회 Lot(12-11 시험판 피드백 8): 사람이 넣은 것 → 넣은 폴더 이름(Lot 폴더) → 위 폴더 이름(결과 폴더 하나). `49. TB500.INT052 (KXM)` = 번호. Lot (S/M)."""
        if _key(path) in self.lot_names:
            return self.lot_names[_key(path)]
        for how, p in (('folder', path),) if lot else (('folder', path), ('parent', os.path.dirname(path))):
            got = lot_of_folder(os.path.basename(os.path.normpath(p)))
            if got:
                return dict(lot=got[0], sm=got[1], how=how)
        return None

    def set_lot(self, params):
        """사람이 넣은 Lot 이름(폴더 이름으로 모를 때): `Lot (S/M)` 또는 Lot 만(S/M = Conder Scan 의 Lot 폴더 이름에서). 빈 글 = 지움."""
        rid, lot = params.get('root'), params.get('lot')
        root = next((r for r in self.roots if r['id'] == rid), None)
        if root is None or not isinstance(lot, str) or len(lot) > 200 or '\0' in lot:
            raise ValueError('넣은 폴더와 Lot 이름을 확인하세요')
        k = _key(root['p'])
        if lot.strip():
            name, sm = self.tb500.lot_sm(lot) if self.tb500 else (lot.strip(), '')
            self.lot_names[k] = dict(lot=name, sm=sm, how='user')
        else:
            self.lot_names.pop(k, None)
        root['tb'] = self._tb(root['p'], root['lot'])
        self._scans(root)
        return self._step1()

    def _scans(self, root):
        """Lot 이름을 아는 폴더 = Layer 마다 TB500 조회 스캔 [{vendor, machine, at, wids, slots}](화면이 Wafer 마다 호기를 채움, 시안 autoTool). Conder Scan 밖도(12-11 시험판 피드백 8)."""
        self.scans.pop(root['id'], None)
        tb = root.get('tb')
        if tb and self.tb500:
            keys = [s['key'] for s in STAGES]
            try:
                if hasattr(self.tb500, 'scans_of_lot'):
                    got = self.tb500.scans_of_lot(tb['lot'], tb['sm'])     # 캐시 1회 로드로 Layer 전부
                else:
                    got = {k: self.tb500.scans_of(tb['lot'], tb['sm'], k) for k in keys}
            except (OSError, ValueError):
                got = {}
            self.scans[root['id']] = {k: [dict(x, wids=sorted(x['wids']), slots=sorted(x['slots'])) for x in got.get(k) or []] for k in keys}

    def _survey(self, path):
        k = _key(path)
        if k not in self.surveys:
            try:
                self.surveys[k] = ws.survey(path, self.cancel.is_set)
            except InterruptedError:
                raise ValueError('멈춤') from None
            except (OSError, ValueError) as exc:
                self.surveys[k] = dict(eq='', sk='', wafers={}, at=None, files=0, tree=None, sig='', err=str(exc))
        return self.surveys[k]

    def _live(self):
        return [self.found[f] for r in self.roots for f in r['kids'] if f in self.found]

    def _step1(self, mem=None):
        """1 단계 화면 자료(시안 ROOTS, U0, WID, TB 꼴). 놓을 곳, 쓰는 폴더, 호기 고치기 = 화면이 쥠(ws_load 때 보냄)."""
        live = self._live()
        surveys = [self._survey(u['path']) for u in live]
        self._ocr_remap, self._ocr_merged = ws.merge_ocr_wafers(surveys)
        self.slots, self.slot_how = ws.slots_of(surveys)
        rm = self._ocr_remap
        folders = []
        for u, v in zip(live, surveys):
            kd = ('k' if v['eq'] == 'KLA' else 'c') + ('s' if v['sk'] == 'scan' else 'r') if v['eq'] else ''
            ws_ = v['wafers']
            folders.append(dict(id=u['id'], root=u['root'], rel=u['rel'], name=u['name'], ev=u['ev'], auto=u['auto'], conf=u['conf'], ex=u['ex'],
                                ven=v['eq'], kind=v['sk'], kd=kd, wafers=sorted({rm.get(w, w) for w in ws_}),
                                slots=sorted({self.slots.get(rm.get(w, w)) for w in ws_} - {None}),
                                ys=sorted({self.slots.get(rm.get(w, w)) for w, x in ws_.items() if x.get('y100')} - {None}),   # wafer map만 존재 Slot(사진 없음)
                                badBinWafers=sorted({rm.get(w, w) for w, x in ws_.items() if x.get('bad_bins')}),
                                stations={rm.get(w, w): x['station'] for w, x in ws_.items() if x.get('station')},
                                at=_at(v['at']), atx=v['at'] or 0, files=v['files'], err=v.get('err', ''), **{'def': u['def_']}))
        try:
            device = self.dev_list()
        except (OSError, ValueError):
            device = None
        return dict(roots=[{k: r.get(k) for k in ('id', 'p', 'lot', 'conder', 'say', 'tb')} for r in self.roots], folders=folders,
                    wid={str(s): w for w, s in self.slots.items() if s}, slotHow=self.slot_how, scans=self.scans, mem=mem,
                    stages=[dict(k=s['key'], aoi=s['aoi'], rev=s['rev']) for s in STAGES], flip=sorted(ws.FLIP), keep=self._keep(),
                    ocrMerged=self._ocr_merged, device=device)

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
            self.memo['recover'] = dict(lot=self.lot, use=dict(self.use), cfg=dict(self.cfg), picks=copy.deepcopy(self.picks),
                                        dirty=d, at=datetime.now().isoformat(timespec='seconds'), **self.recover_mem)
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
        out = dict(saved=self._saved(), dirty=[])
        if self.layers:
            self._log('판정 설정 저장' if save else '판정 설정 저장 안 함', dirty=d)
            if not save:
                out['result'] = self._result()          # 화면이 연 때 판정으로 다시 그림(같은 폴더로 다시 열면 읽지 않음)
        return out

    def recover(self, params):
        """중단된 판정 설정: get = {lot, name, at, dirty} 또는 None, load = 그 폴더를 다시 넣고 읽어 그 설정으로({step1, result}), drop = 버림."""
        act, r = params.get('act'), self.memo.get('recover')
        if act not in ('get', 'load', 'drop'):
            raise ValueError('act = get, load, drop')
        if not isinstance(r, dict) or not isinstance(r.get('lot'), str) or not isinstance(r.get('use'), dict):
            r = None
        if act == 'get':
            return dict(recover=r and dict(lot=r['lot'], name=_lot_name(r['lot']), at=r.get('at'), dirty=r.get('dirty') or []))
        if act == 'drop' or r is None:
            if self.memo.pop('recover', None) is not None:
                self._write_memo()
            return dict(recover=None)
        self.roots, self.found, self.scans = [], {}, {}
        for p, tb in (r.get('names') or {}).items():          # 사람이 넣은 Lot 이름도 되살림
            if isinstance(p, str) and isinstance(tb, dict) and isinstance(tb.get('lot'), str) and isinstance(tb.get('sm'), str):
                self.lot_names[_key(p)] = dict(lot=tb['lot'], sm=tb['sm'], how='user')
        for p in r.get('roots') or []:
            if isinstance(p, str) and os.path.isdir(p):
                self.add(dict(path=p))
        by = {_key(u['path']): u['id'] for u in self._live()}
        use = {k: by.get(_key(v)) for k, v in r['use'].items() if isinstance(v, str)}
        pend = (r.get('cfg'), r.get('picks'))
        step1 = self._step1(mem=r.get('mem'))
        res = self.load(dict(use={k: v for k, v in use.items() if v}, tools=r.get('tools') or {}, mem=r.get('mem')), pend=pend)
        return dict(step1=step1, result=res)

    # ------------------------------------------------------------ 읽기 + 판정
    def stop(self):
        self.cancel.set()
        return dict(stopping=True)

    def load(self, params, pend=None):
        """ws_load(use {Layer: 결과 폴더 id}, tools {Layer: {Wafer: 호기 | ''}}, mem 1 단계 기억): 고른 폴더를 읽고 판정.
        판정 설정 = 그 Lot 에 사람이 저장한 것, 없으면 처음 설정(12-11 답 4). Lot = 쓰는 폴더가 든 첫 Lot 폴더(없으면 첫 넣은 폴더)."""
        use, tools, mem = params.get('use'), params.get('tools') or {}, params.get('mem')
        if not isinstance(use, dict) or not use:
            raise ValueError('Layer 마다 쓰는 폴더를 고르세요')
        for k, f in use.items():
            if k not in ORDER or f not in self.found or self.found[f] not in self._live():
                raise ValueError('쓰는 폴더를 확인하세요')
        if not isinstance(tools, dict) or any(k not in ORDER or not isinstance(v, dict) or any(not isinstance(t, str) or len(t) > 100 for t in v.values())
                                              for k, v in tools.items()):
            raise ValueError('호기를 확인하세요')
        if mem is not None and (not isinstance(mem, dict) or len(json.dumps(mem)) > 500_000):
            raise ValueError('1 단계 기억을 확인하세요')
        if 'skip_map_only' in params:
            if type(params['skip_map_only']) is not bool:
                raise ValueError('wafer map만 존재 Layer 건너뛰기 설정을 확인하세요')
            self._skip_map_only = params['skip_map_only']
        self.cancel.clear()
        roots = {r['id']: r for r in self.roots}
        used = [roots[self.found[f]['root']] for f in use.values()]
        lot = next((r for r in self.roots if r['lot'] and r in used), None) or used[0]
        self.lot, self.lot_conder = lot['p'], lot['conder']
        m = self._lot_memo(create=True)
        if mem is not None and lot['lot']:
            m['step1'] = mem
        saved = m.get('saved') or {}
        cfg, picks = pend if pend else (saved.get('cfg'), saved.get('picks'))
        try:
            self.cfg = ws.check_cfg(cfg or {})
        except ValueError:
            self.cfg = dict(ws.CFG0)
        self.picks = _picks_ok(picks)
        self.start = (ws.check_cfg(saved.get('cfg') or {}) if saved.get('cfg') else dict(ws.CFG0), _picks_ok(saved.get('picks')))
        self.saved_loaded = bool(saved) and not pend
        self.use = {k: self.found[f]['path'] for k, f in use.items()}
        self.recover_mem = dict(roots=[r['p'] for r in self.roots], tools=tools, mem=mem,
                                names={r['p']: self.lot_names[_key(r['p'])] for r in self.roots if _key(r['p']) in self.lot_names})
        keys = sorted(self.use, key=ORDER.get)
        lot_txt = f"{lot['p']} {_lot_name(lot['p'])} " + ' '.join(self.use.values())
        hit = self._profiles.match_for_lot(lot_txt, None, self._device, fallback_tb500=False)
        prof = hit or wafermap_profiles.builtin_tb500()
        k2c = tuple(hit['klaToCam']) if hit and len(hit.get('klaToCam') or ()) == 2 else None
        prof_pitch = (hit['pitchX'], hit['pitchY']) if hit and (hit.get('pitchX') or 0) > 0 and (hit.get('pitchY') or 0) > 0 else None
        self._active_profile, self._profile_hit, self._prof_pitch = prof, bool(hit), prof_pitch
        self._active_k2c = list(k2c) if k2c else list(ws.KLA_TO_CAM)
        remap = dict(self._ocr_remap)
        remap.update(ws.merge_ocr_wafers([self._survey(p) for p in self.use.values()])[0])
        rkey = tuple(sorted(remap.items()))
        pkey = (prof['device'], prof.get('updatedAt')) if hit else None
        got, changed, live_pitch = {}, [], None
        read_order = [k for k in keys if k not in ws.FLIP] + [k for k in keys if k in ws.FLIP]
        for n, k in enumerate(read_order):
            desktop_progress.report(f'{k} 읽는 중 ({n + 1} / {len(keys)})')
            path = self.use[k]
            v = self._survey(path)
            flip = k in ws.FLIP
            fb = (live_pitch or prof_pitch) if flip else prof_pitch
            try:
                # 폴더 목록 = 둘러볼 때 읽은 것을 첫 읽기에 한 번 씀(네트워크 목록 두 번 안 읽음), 다음 읽기는 새로(바뀐 자료 알림 6D)
                tree = v.pop('tree', None)
                if tree is None:
                    tree = ws._walk(path, self.cancel.is_set)
                ck = (_key(path), ws.signature(tree), flip, fb, k2c, pkey, rkey)
                if ck in self._layer_cache:
                    r = copy.deepcopy(self._layer_cache[ck])          # 같은 자료 = 다시 해석하지 않음(목록만 새로 읽음)
                else:
                    r = ws.read_layer(path, self.cancel.is_set, tree=tree, flip=flip, pitch_fallback=fb, k2c=k2c,
                                      profile=hit, wafer_remap=remap or None)
                    self._layer_cache[ck] = copy.deepcopy(r)
                    while len(self._layer_cache) > 32:
                        self._layer_cache.pop(next(iter(self._layer_cache)))
            except InterruptedError:
                raise ValueError('멈춤') from None
            if not flip and r.get('pitch'):
                live_pitch = live_pitch or tuple(r['pitch'])
            stn = r.get('stations') or {}
            if k in tools:                     # 화면이 정한 호기(빈 값 = 모름) 그대로
                own = tools[k] or {}
                has = {remap.get(w, w): own.get(remap.get(w, w)) or own.get(w) or '' for w in v['wafers']}
            else:                              # 화면이 안 보냄 = KLARF 호기(STATION) 또는 모름
                has = {remap.get(w, w): stn.get(remap.get(w, w), '') for w in v['wafers']}
            r.update(key=k, folder=os.path.basename(path), path=path, sk=v['sk'], has=has)
            for d in r['defects'] + r['excluded']:
                d['tool'] = r['has'].get(d['w'], '')
            got[k] = r
            old = m.setdefault('sigs', {}).get(k)
            if old and old.get('folder') == path and old.get('sig') != r['sig']:
                changed.append(k)
            m['sigs'][k] = dict(folder=path, sig=r['sig'])
        # 자료가 아예 없는 Layer = 건너뜀(5B), wafer map만 존재 Layer = 자료 있음(결함 없음)
        layers = [got[k] for k in keys if got[k]['defects'] or got[k]['excluded'] or got[k]['y100']]
        changed = [k for k in keys if k in changed]
        self._write_memo()
        self.layers, self.out, self.lab_log, self.verdicts, self._lab_buf = layers, None, [], {}, None
        self.skipped = [k for k in keys if k not in {L['key'] for L in layers}]
        r = self._result(changed=changed)
        r['keep']['loaded'], self.saved_loaded = self.saved_loaded, False
        self._changed()
        self._log('읽기', folders=dict(self.use), changed=changed, cfg=dict(self.cfg), dirty=r['keep']['dirty'])
        return r

    def _order(self):
        return sorted({w for L in self.layers for w in L['has']}, key=lambda w: (self.slots.get(w) is None, self.slots.get(w) or 0, w))

    def _ix(self):
        return {L['key']: {d['key']: i for i, d in enumerate(L['defects'])} for L in self.layers}

    def _result(self, changed=None):
        self.out = ws.analyze(self.layers, self.cfg, self.picks, order=self._order(), skip_map_only=self._skip_map_only)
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
            if self._profile_hit and self._prof_pitch:
                return [_r(v) for v in self._prof_pitch], '디바이스 환경'
            return guess, '어림'
        layers = [dict(key=L['key'], folder=L['folder'], path=L['path'], kind=L['kind'], eq=L['eq'], sk=L['sk'], files=L['files'], n=len(L['defects']),
                       nx=len(L['excluded']), flip=L['flip'], bad=L['bad'][:50], nbad=len(L['bad']), tools=sorted(set(L['has'].values())),
                       has=L['has'], y100=L['y100'], wafers=sorted({d['w'] for d in L['defects']}), maps={w: sorted(v) for w, v in L['maps'].items()},
                       nxw=dict(Counter(d['w'] for d in L['excluded'])),      # Wafer 마다 사진 없어 뺀 결함 수(Top view 머리)
                       badBins=L.get('bad_bins') or {},                       # 사진 없는 불량 Bin Die(Wafer → {"X,Y": Bin})
                       stations=L.get('stations') or {},
                       flipGuess=bool(L.get('flip_guess')),                   # 반전 Layer 를 실제 pitch 없이 그림 = 디바이스 설정 경고
                       **dict(zip(('pitch', 'pitchHow'), pitch(L))))
                  for L in self.layers]
        base = {k: {w: [_r(v[0]), _r(v[1])] for w, v in b.items()} for k, b in self.out['base'].items()}
        order = self._order()
        return dict(lot=self.lot, name=_lot_name(self.lot), layers=layers, skipped=getattr(self, 'skipped', []), pairs=pairs, res=res,
                    order=order, slots={w: self.slots.get(w) for w in order}, slotHow=self.slot_how, conder=self.lot_conder,
                    base=base, chains=[dict(root=list(c['root']), steps=c['steps']) for c in self.out['chains']], cfg=self.out['cfg'],
                    cfg0=ws.CFG0, fixed=dict(circ=ws.CIRC, incl=ws.INCL, minDef=ws.MIN_DEF, minWaf=ws.MIN_WAF, border=ws.BORDER),
                    msg=ws.MSG, changed=changed or [], k2c=list(self._active_k2c), keep=self._keep(),   # k2c = 화면이 KLA, Camtek 좌표를 둘 다 보임
                    skipMapOnly=self._skip_map_only, ocrMerged=self._ocr_merged,
                    deviceProfile=self._active_profile, deviceHit=self._profile_hit)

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
        rows, size = [], 0
        for row in _rows(L['defects'][start:start + MAX_ROWS]):
            n = len(json.dumps(row, ensure_ascii=False).encode('utf-8')) + 1
            if rows and size + n > MAX_LAYER_BYTES:
                break                      # 나머지 = 화면이 다음 start 로 받음(4 MB IPC 안)
            rows.append(row)
            size += n
        return dict(key=L['key'], start=start, total=len(L['defects']), rows=rows,
                    raw=list(L['defects'][0]['raw']) if L['defects'] else [])

    def judge(self, params):
        self._need_layers()
        act = params.get('act', '다시 계산')
        if act not in ('다시 계산', '되돌리기'):
            raise ValueError('act = 다시 계산, 되돌리기')
        if 'skip_map_only' in params:
            if type(params['skip_map_only']) is not bool:
                raise ValueError('wafer map만 존재 Layer 건너뛰기 설정을 확인하세요')
            self._skip_map_only = params['skip_map_only']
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
        return p, kind, ws.plan_preview(self.layers, self.cfg, self.picks, p['id'], kind, sel, cur=self.out, skip_map_only=self._skip_map_only)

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
        """화면이 만든 시험 기록(시안 labRecord, schema 3)을 조각으로 받음: data = base64 조각, append = 이어 붙임, done = 끝 조각.
        끝 조각 = 엔진만 가진 값을 더해 저장(_lab_more). 화면 값(판정, 좌표)은 그대로 둠."""
        self._need_layers()
        data, append, done = params.get('data'), params.get('append', False), params.get('done', True)
        if set(params) - {'data', 'append', 'done'} or not isinstance(data, str) or len(data) > MAX_PART or type(append) is not bool or type(done) is not bool:
            raise ValueError('시험 기록을 확인하세요')
        if append and self._lab_buf is None:
            raise ValueError('시험 기록의 첫 조각을 먼저 보내세요')
        try:
            raw = base64.b64decode(data, validate=True)
        except (binascii.Error, ValueError) as exc:
            raise ValueError('시험 기록을 확인하세요') from exc
        buf = self._lab_buf if append else bytearray()
        buf += raw
        self._lab_buf = None
        if len(buf) > MAX_LAB:
            raise ValueError('시험 기록이 너무 큽니다')
        if not done:
            self._lab_buf = buf
            return dict(more=len(buf))
        try:
            rec = json.loads(buf.decode('utf-8'))
        except (UnicodeDecodeError, ValueError) as exc:
            raise ValueError('시험 기록을 확인하세요') from exc
        if not (isinstance(rec, dict) and rec.get('schema') == lab.SCHEMA and rec.get('kind') == 'waferstack_lab'
                and all(isinstance(rec.get(k), list) for k in ('defects', 'pairs', 'layers', 'def_cols'))):
            raise ValueError('시험 기록을 확인하세요')
        self._lab_more(rec)
        return lab.save_record(self._out_dir(), rec, clean_name(_lot_name(self.lot)))

    def _lab_more(self, rec):
        """엔진만 가진 값: 결함 raw(원래 값), excluded(사진 없어 뺀 결함), Layer 매칭 all, inCand, Q(같은 Die 매칭 전부, 후보), layers maps, pitch, log.
        좌표 = 화면과 같은 KLA 기준(엔진 Camtek 차이 (x, y) = KLA (x, -y)). 결함 번호 = 그 Layer, 그 Wafer 안 차례(화면 d.id)."""
        r = self._result()
        oi = {w: k for k, w in enumerate(r['order'])}
        lay = {L['key']: L for L in self.layers}
        ids = {k: _ids(L['defects']) for k, L in lay.items()}
        num = {k: ORDER[k] for k in lay}
        by = {(num[k], oi[d['w']], ids[k][i]): d for k, L in lay.items() for i, d in enumerate(L['defects'])}
        c = {n: rec['def_cols'].index(n) for n in ('layer', 'w', 'id')}
        rec['def_cols'] = rec['def_cols'] + ['raw']
        for row in rec['defects']:
            d = by.get((row[c['layer']], row[c['w']], row[c['id']])) if isinstance(row, list) else None
            if d is None:
                raise ValueError('시험 기록을 확인하세요')
            row.append(_raw(d))
        rec['raw_cols'] = {k: list(L['defects'][0]['raw']) if L['defects'] else list(L['excluded'][0]['raw']) if L['excluded'] else [] for k, L in lay.items()}
        rec['ex_cols'], rec['excluded'] = lab.EX_COLS, []
        for k, L in lay.items():
            for d in L['excluded']:
                die, pos = d.get('raw0') or (d['die'], d['pos'])
                kla = None if d['pos'] is None else ws.cam_to_kla(*d['pos'])
                raw = None if pos is None else ws.cam_to_kla(*pos) if L['eq'] == 'KLA' else pos
                rec['excluded'].append([num[k], oi.get(d['w']), d.get('row'), die[0], die[1], bool(L['flip']), *(_r1(v) for v in raw or (None, None)),
                                        'KLA' if L['eq'] == 'KLA' else 'Camtek', *(_r1(v) for v in kla or (None, None)), d['pos'] is None, None, d['cls'] or '',
                                        os.path.basename(d['photo']) if d['photo'] else '', _raw(d)])
        rec['match_cols'] = lab.MATCH_COLS
        pout = {p['id']: p for p in self.out['pairs']}
        for p in rec['pairs']:
            q, C = pout.get(p.get('id')), self.out['cls'].get(p.get('id'))
            if q is None:
                raise ValueError('시험 기록을 확인하세요')
            corr, lo, up = q['corr'], ids[q['lo']], ids[q['up']]

            def mrow(x):
                dx, dy = x['d']
                return [oi.get(x['w']), lo[x['lo']], up[x['up']], x['die'][0], x['die'][1], _r1(dx), _r1(-dy), _r1(math.hypot(dx, dy)),
                        _r1(ws.dist(x['d'], corr)) if corr else None]
            p['all'] = [mrow(x) for x in C['all']]
            p['inCand'] = sum(1 for x in C['all'] if math.hypot(*x['d']) <= self.cfg['cand'])
            p['Q'] = [mrow(x) for x in C.get('Q') or ()]
        for L in rec['layers']:
            x = next((y for y in r['layers'] if y['key'] == L.get('key')), None)
            if x:
                L.update(maps=x['maps'], pitch=x['pitch'], pitchHow=x['pitchHow'])
        rec['log'] = self.lab_log
        at = datetime.now().isoformat(timespec='seconds')
        rec['saved_at'] = at
        for p in rec['pairs']:
            if isinstance(p.get('verdict'), dict):
                p['verdict']['at'] = at

    def lab_pack(self, params):
        return lab.pack(self._out_dir())

    def photo_bytes(self, layer_key, i):
        """그 결함 사진 (bytes, mime, 파일 이름): 고른 Layer 폴더 안 파일만 읽기(HTTP /api/ws/photo, ws_photo 같이 씀)."""
        self._need_layers()
        L = next((x for x in self.layers if x['key'] == layer_key), None)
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
        return data, f'image/{mime}', os.path.basename(p)

    def photo(self, params):
        data, mime, name = self.photo_bytes(params.get('layer'), params.get('i'))
        return dict(mime=mime, data=base64.b64encode(data).decode('ascii'), name=name)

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
