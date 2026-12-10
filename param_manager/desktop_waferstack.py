"""Web UI adapter for 맨 위 탭 'Wafer Stack'(TB500, 화면 frontend/src/WaferStack.tsx). 계산 = waferstack.py.

  ws_open(path)              → Lot 폴더(Conder Scan 폴더 안) 바로 아래 폴더 + Layer 마다 고른 폴더(이 PC 기억 2D, 없으면 기본 규칙)
  ws_choose(layer, folder)   → 그 Layer 폴더 바꾸기: Lot 폴더 안 폴더 이름, 다른 폴더 전체 경로(장비 스캔 폴더), None = 뺌. 이 PC 에 기억
  ws_load()                  → 고른 폴더를 모두 읽고 판정(작업 스레드, [멈춤] = ws_stop). 결과 = 요약 + 판정, 결함 줄은 ws_layer
  ws_layer(key)              → 그 Layer 결함 줄(4 MB IPC 안에 나눠 받음)
  ws_judge(cfg)              → 판정 설정 3줄을 바꿔 다시 계산([다시 계산], 사람이 고른 사진 매칭은 그대로)
  ws_plan(pair, picks)       → 사진 매칭 창 [확인] 전: 고른 매칭으로 보정 값, 두 곳(tie), 적은 쪽(drop)
  ws_apply(pair, picks)      → 고른 사진 매칭 저장(이 PC 에 Lot 마다 기억, 6D) + 다시 판정
  ws_photo(layer, i)         → 그 결함 사진 바이트(base64), 고른 Layer 폴더 안 파일만
  ws_verdict(pair, v, memo)  → 시험(개발자 기능): Layer 매칭 사람 판정 맞음, 틀림, 모름(None = 지움) + 메모
  ws_lab_save()              → 시험 결과지 JSON(Lot 하나 = 파일 하나, 읽기 뒤 한 일 기록 포함) → 로컬 `Wafer Stack 시험\\`(desktop_waferstack_lab)
  ws_lab_pack()              → 그 폴더 결과지 전부 + 요약 CSV + 읽는 법 → zip(Claude 에게 줄 때)
  ws_save(name, kind, data, append) → Status HTML, ☑ 결함 xlsx, 사진 zip, Top view png + csv(화면이 만든 파일을 조각으로) → 로컬 결과 폴더 `Wafer Stack\\`, 덮어쓰기 없음(6A, 6B, Q4)

안전: 원본(Lot 폴더, 장비 스캔 폴더, 사진)은 **읽기만**(waferstack.py, 여기서는 open 'rb' 만).
쓰기 = 이 PC 로컬 Cache 의 기억 파일 하나(waferstack.json: 고른 폴더, 고른 사진 매칭, 자료 서명) + 로컬 결과 폴더의 HTML 뿐.
"""
from __future__ import annotations

import base64
import binascii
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


def _brief(p):
    """기록 한 줄의 Layer 매칭 요약: [id, status, 보정 값, 보정 초점, 관통 수 등]."""
    return [p['id'], p['status'], p['corr'], p['F']['c'] if p['F'] else None, p['count']]


class DesktopWaferStack:
    def __init__(self, config=None):
        self.config = config
        self.lot = None            # Lot 폴더 경로
        self.folders = []          # Lot 폴더 바로 아래 폴더
        self.choice = {}           # Layer → 폴더 이름 또는 전체 경로
        self.layers = []           # 읽은 Layer(아래 → 위): {key, folder, path, kind, eq, defects, maps, sig, files, bad}
        self.cfg = dict(ws.CFG0)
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
            lots[k] = {'choice': {}, 'picks': {}, 'sigs': {}}
            while len(lots) > MAX_LOTS:
                lots.pop(next(iter(lots)))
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
        self.lot, self.folders = path, ws.lot_folders(path)
        m = self._lot_memo()
        names = {f['name'] for f in self.folders}
        if m and m.get('choice'):
            self.choice = {k: v for k, v in m['choice'].items() if k in ORDER and (v in names or os.path.isabs(v))}
            remembered = True
        else:
            self.choice, remembered = ws.default_choice(self.folders), False
        self.layers, self.out, self.lab_log, self.verdicts = [], None, [], {}
        return self._folder_state(remembered)

    def _folder_state(self, remembered=None):
        return dict(lot=self.lot, name=os.path.basename(self.lot or ''), folders=self.folders, choice=self.choice,
                    stages=[s['key'] for s in STAGES], remembered=remembered)

    def choose(self, params):
        if not self.lot:
            raise ValueError('Lot 폴더를 먼저 고르세요')
        layer, folder = params.get('layer'), params.get('folder')
        if layer not in ORDER:
            raise ValueError('Layer 를 확인하세요')
        if folder is None:
            self.choice.pop(layer, None)
        elif isinstance(folder, str) and (folder in {f['name'] for f in self.folders} or (os.path.isabs(folder) and os.path.isdir(folder))):
            self.choice[layer] = folder
        else:
            raise ValueError('폴더를 확인하세요')
        m = self._lot_memo(create=True)
        m['choice'] = dict(self.choice)
        self._write_memo()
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
            try:
                r = ws.read_layer(self._path(folder), self.cancel.is_set)
            except InterruptedError:
                raise ValueError('멈춤') from None
            r.update(key=k, folder=folder, path=self._path(folder))
            if r['defects']:
                layers.append(r)               # 자료가 아예 없는 Layer = 건너뜀(5B)
            old = m['sigs'].get(k)
            if old and old.get('folder') == folder and old.get('sig') != r['sig']:
                changed.append(k)
            m['sigs'][k] = dict(folder=folder, sig=r['sig'])
        self._write_memo()
        self.layers = layers
        self.skipped = [k for k in keys if k not in {L['key'] for L in layers}]
        r = self._result(changed=changed)
        self._log('읽기', folders=dict(self.choice), changed=changed)
        return r

    def _result(self, changed=None):
        m = self._lot_memo() or {}
        self.out = ws.analyze(self.layers, self.cfg, m.get('picks') or {})
        idx = {L['key']: {d['key']: i for i, d in enumerate(L['defects'])} for L in self.layers}
        pairs = []
        for p in self.out['pairs']:
            q = dict(p)
            q['picks'] = [[idx[p['lo']][a], idx[p['up']][b] if b is not None else None] for a, b in p['picks'].items()]
            pairs.append(q)
        res = {}
        for k, R in self.out['res'].items():
            n = len(next(L for L in self.layers if L['key'] == k)['defects'])
            st, lo, dd = ['n'] * n, [None] * n, [None] * n
            for j, (s, i, d) in R.items():
                st[j], lo[j], dd[j] = s, i, None if d is None else round(d, 1)
            if k == self.layers[0]['key']:
                st = ['p' if d['pos'] is None else 'n' for d in self.layers[0]['defects']]
            res[k] = dict(st=''.join(st), lo=lo, dd=dd)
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
        layers = [dict(key=L['key'], folder=L['folder'], path=L['path'], kind=L['kind'], eq=L['eq'], files=L['files'], n=len(L['defects']),
                       bad=L['bad'][:50], nbad=len(L['bad']), tools=sorted({d['tool'] for d in L['defects']}),
                       wafers=sorted({d['w'] for d in L['defects']}), maps={w: sorted(v) for w, v in L['maps'].items()},
                       **dict(zip(('pitch', 'pitchHow'), pitch(L))))
                  for L in self.layers]
        base = {k: {w: [_r(v[0]), _r(v[1])] for w, v in b.items()} for k, b in self.out['base'].items()}
        return dict(lot=self.lot, name=os.path.basename(self.lot), layers=layers, skipped=getattr(self, 'skipped', []), pairs=pairs, res=res,
                    base=base, chains=[dict(root=list(c['root']), steps=c['steps']) for c in self.out['chains']], cfg=self.out['cfg'],
                    cfg0=ws.CFG0, fixed=dict(circ=ws.CIRC, incl=ws.INCL, minDef=ws.MIN_DEF, minWaf=ws.MIN_WAF, border=ws.BORDER),
                    msg=ws.MSG, changed=changed or [], k2c=list(ws.KLA_TO_CAM))   # k2c = 화면이 KLA, Cam 좌표를 둘 다 보임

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
        self.cfg = ws.check_cfg(params.get('cfg') or {})
        r = self._result()
        self._log('다시 계산', cfg=dict(self.cfg))
        return r

    def _picks(self, params):
        self._need_layers()
        pid, picks = params.get('pair'), params.get('picks')
        p = next((x for x in self.out['pairs'] if x['id'] == pid), None) if self.out else None
        if p is None or not isinstance(picks, list):
            raise ValueError('Layer 매칭을 확인하세요')
        lo = next(L for L in self.layers if L['key'] == p['lo'])['defects']
        up = next(L for L in self.layers if L['key'] == p['up'])['defects']
        out = {}
        for item in picks:
            if not (isinstance(item, list) and len(item) == 2 and type(item[0]) is int and 0 <= item[0] < len(lo)
                    and (item[1] is None or (type(item[1]) is int and 0 <= item[1] < len(up)))):
                raise ValueError('고른 매칭을 확인하세요')
            out[lo[item[0]]['key']] = up[item[1]]['key'] if item[1] is not None else None
        return pid, out, lo

    def plan(self, params):
        pid, picks, lo = self._picks(params)
        r = ws.plan_preview(self.layers, pid, picks)
        ix = {d['key']: i for i, d in enumerate(lo)}
        if 'tie' in r:
            r['tie'] = [[ix[x] for x in g] for g in r['tie']]       # 곳마다 아래 결함 번호(같은 수, 화면이 한 곳을 고름)
        if 'drop' in r:
            r['drop'] = [ix[x] for x in r['drop']]
        return r

    def apply(self, params):
        pid, picks, _ = self._picks(params)
        if ws.plan_preview(self.layers, pid, picks)['mode'] == 'tie':
            raise ValueError('고른 매칭이 두 곳(같은 수)입니다. 매칭을 하나 더 고르거나 둘 중 하나를 고르세요')
        m = self._lot_memo(create=True)
        m['picks'][pid] = picks
        self._write_memo()
        r = self._result()
        self._log('사진 매칭', pair=pid, picks=params['picks'])
        return r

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
