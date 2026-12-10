"""Wafer Stack(TB500) 엔진 시험 — 가짜 자료만(실제 Lot, 사진은 저장소에 넣지 않음).

판정 시험은 docs/feature/WaferStack_자동보정.html 화면 시안의 자체 시험(farCls 세 경우, 고른 매칭 가르기)과 같은 경우를 본다.
"""
import base64
import math
import os
import re
import struct
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
sys.path.insert(0, str(Path(__file__).resolve().parent))
from param_manager import waferstack as ws  # noqa: E402
from klarf_fixture import defect as kdef, klarf_text  # noqa: E402

CFG = dict(ws.CFG0)


def D(w, die, pos, key, tool='T', cls=''):
    return dict(w=w, die=die, pos=pos, cls=cls, photo='', tool=tool, key=key, raw={}, rec=None, engr=False)


def touch(p, text=''):
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(text, encoding='utf-8')


MAP = 'DEVICE:DEV\nROWCT:3\nCOLCT:3\nRowData:___ 000 ___\nRowData:000 000 000\nRowData:___ 000 ___\n'


class NameTest(unittest.TestCase):
    def test_camtek_photo(self):
        f = ws.camtek_photo
        a = f('R_TB500_LIVE_PI2_KXT-PIDS7_W001_2_0_27775.34_19512.97_Foreign Material.jpg', 'W001')
        self.assertEqual((a['X'], a['Y'], a['x'], a['y'], a['cls'], a['engr']), (2, 0, 27775.34, 19512.97, 'Foreign Material', False))
        b = f('R_TB500_LIVE_PI3_0126_KXT-PIDS5_W001_3_1_Over Sized Bump_25901.8_37697.3.jpg', 'W001')
        self.assertEqual((b['X'], b['Y'], b['cls'], b['x']), (3, 1, 'Over Sized Bump', 25901.8))
        c = f('R_TB500 LIVE_FS_KXT_W001_-1_4_Undersized Bump_Engr_10.5_20.25.jpg', 'W001')     # Job 안 빈칸, 음수 Die, 재리뷰
        self.assertEqual((c['X'], c['Y'], c['cls'], c['engr'], c['y']), (-1, 4, 'Undersized Bump', True, 20.25))
        d = f('JOB_SM_W001_1_2_Particle.jpg', 'W001')                                         # Die 안 숫자 없음 = 위치 없음
        self.assertEqual((d['X'], d['Y'], d['x'], d['cls']), (1, 2, None, 'Particle'))
        self.assertIsNone(f('W001_-3_-1_23_4.jpg', 'W001'))                                    # KLA 사진(소수 없음, 분류 칸 없음)
        e = f('JOB_SM_OTHER_5_6_1.5_2.5_X.jpg', 'W001')                                       # 이름에 Wafer 없음 = 첫 정수 둘
        self.assertEqual((e['X'], e['Y'], e['x']), (5, 6, 1.5))

    def test_kla_conversion(self):
        x, y = ws.kla_to_cam(100.0, 44000.0)
        self.assertEqual((x, y), (186.5, 815.0))
        self.assertEqual(ws.cam_to_kla(x, y), (100.0, 44000.0))


class FolderTest(unittest.TestCase):
    def test_lot_folders_and_default(self):
        with tempfile.TemporaryDirectory() as t:
            for n in ['1. RDL4', '2. PIDS3', '2. PIDS3_재리뷰', '3. RDL3 Skip', '★ SPLIT', 'BUMP DATA', '4. PIDS5_재리뷰']:
                (Path(t) / n).mkdir()
            fs = ws.lot_folders(t)
            self.assertEqual([f['name'] for f in fs][:2], ['1. RDL4', '2. PIDS3'])
            ch = ws.default_choice(fs)
            self.assertEqual(ch, {'RDL4': '1. RDL4', 'PIDS3': '2. PIDS3', 'PIDS5': '4. PIDS5_재리뷰'})   # 1차 먼저, Skip, ★ 빼고

    def test_read_camtek_review(self):
        with tempfile.TemporaryDirectory() as t:
            L = Path(t) / '2. PIDS3'
            w = 'W001'
            touch(L / f'{w}.txt', MAP)
            for n in [f'J_S_{w}_1_1_100.5_200.5_Over Sized Bump.jpg', f'J_S_{w}_1_1_100.5_200.5_Undersized Bump.jpg',
                      f'J_S_{w}_0_1_300.0_400.0_Foreign Material.jpg', f'J_S_{w}_2_1_Particle.jpg', 'Thumbs.db']:
                touch(L / w / n)
            r = ws.read_layer(str(L))
            self.assertEqual((r['kind'], r['pitch']), ('cam_rev', None))   # Die 크기 = 리뷰 사진에는 없음
            self.assertEqual(len(r['defects']), 3)                      # 같은 자리 두 분류 = 결함 하나
            one = next(d for d in r['defects'] if d['die'] == (1, 1))
            self.assertEqual((one['cls'], one['pos']), ('Over Sized Bump, Undersized Bump', (100.5, 200.5)))
            self.assertIsNone(next(d for d in r['defects'] if d['die'] == (2, 1))['pos'])
            self.assertEqual(r['maps'][w], {(1, 0), (0, 1), (1, 1), (2, 1), (1, 2)})
            touch(L / w / f'J_S_{w}_2_2_1.0_1.0_A.jpg')
            self.assertNotEqual(ws.read_layer(str(L))['sig'], r['sig'])  # 자료 바뀜(6D)

    def test_read_kla_review(self):
        with tempfile.TemporaryDirectory() as t:
            L = Path(t) / '1. RDL4'
            w = 'W001'
            ds = [kdef(1, 0, 0, 100.0, 44000.0, 23, photo=True), kdef(2, -1, 1, 5000.0, 6000.0, 3)]
            touch(L / w / w, klarf_text('LOT', w, 1, ds, station='K2'))
            touch(L / w / f'{w}.pass')
            touch(L / w / f'{w}_0_0_23_1.jpg')
            r = ws.read_layer(str(L))
            self.assertEqual((r['kind'], r['eq'], len(r['defects'])), ('kla', 'KLA', 2))
            a = r['defects'][0]
            mx = -min(i for i, _ in __import__('klarf_fixture').PLAN)
            my = -min(j for _, j in __import__('klarf_fixture').PLAN)
            self.assertEqual(a['die'], (0 + mx, 0 + my))                 # 맵 번호 = 번호 − 가장 작은 번호(SampleTestPlan)
            self.assertEqual(a['pos'], (186.5, 815.0))                   # 기본 값으로 바꿈
            self.assertEqual((a['tool'], a['cls'], a['photo']), ('K2', 'Re-passivation Defect', os.path.join(w, f'{w}_0_0_23_1.jpg')))
            self.assertEqual(r['defects'][1]['photo'], '')
            self.assertIn(w, r['maps'])
            K = __import__('klarf_fixture')
            self.assertEqual(r['pitch'], (K.PX, K.PY))                     # Die 크기 = DiePitch

    def test_read_camtek_scan(self):
        with tempfile.TemporaryDirectory() as t:
            Wd = Path(t) / 'scan' / 'W001'
            touch(Wd / 'ProductInfo.ini', '[Geometric]\nXDieIndex=1000.0\nYDieIndex=2000.0\n[ExportData]\ncMin=2\nrMax=6\n')

            def rec(x, y, did, recipe):
                b = bytearray(152)
                struct.pack_into('<h', b, 0, 7)
                struct.pack_into('<dd', b, 8, x, y)
                struct.pack_into('<i', b, 40, did)
                b[62] = recipe
                return bytes(b)
            (Wd / 'Surface.flt').write_bytes(rec(2500.0, 9100.0, 1, 1) + rec(2500.4, 9100.0, 2, 2) + rec(2500.0, 9100.0, 3, 2))
            r = ws.read_layer(str(Wd.parent))
            self.assertEqual((r['kind'], r['pitch']), ('cam_scan', (1000.0, 2000.0)))   # Die 크기 = XDieIndex, YDieIndex
            self.assertEqual(len(r['defects']), 2)                       # Recipe 1, 2 두 줄 따로, 위치가 완전히 같을 때만 하나
            a = r['defects'][0]
            self.assertEqual((a['die'], a['rec'], a['cls']), ((0, 2), '1, 2', '7'))   # Col 2 − cMin 2, rMax 6 − Row 4
            self.assertAlmostEqual(a['pos'][0], 500.0)
            self.assertAlmostEqual(a['pos'][1], 1100.0)


def far_pair(w, die, d):
    return dict(lo=w * 10 + die, up=w * 10 + die, w=w, die=die, d=d)


class JudgeTest(unittest.TestCase):
    def test_far_cls(self):
        far = [far_pair(0, 0, (900, 900)), far_pair(1, 1, (905, 896)), far_pair(2, 2, (898, 903)), far_pair(3, 3, (-2000, 40))]
        self.assertEqual(ws.classify(far, CFG)['st'], 'auto')                  # 300 µm 밖, 3개, Wafer 3장 = 자동 보정
        self.assertTrue(ws.classify(far, CFG)['far'])
        self.assertEqual(ws.far_cls(far[1:], CFG)['st'], 'far')               # 2개 = 알림 + 사진 매칭
        self.assertEqual(ws.far_cls(far[3:], CFG)['st'], 'none')              # 1개 = 관통 없음
        self.assertEqual(ws.classify([], CFG)['st'], 'none')
        self.assertEqual(ws.classify(far, CFG, map_diff=True)['st'], 'map')

    def test_focus_counts_same_spot_once(self):
        R = [far_pair(0, 0, (10, 10)), dict(far_pair(0, 0, (11, 9)), lo=99), far_pair(0, 0, (9, 12))]   # 같은 Wafer, Die = 1개
        F = ws.focus(R)
        self.assertEqual((F['spots'], F['wafers']), (1, 1))
        self.assertEqual(ws.classify(R, CFG)['st'], 'few')

    def test_pick_plan(self):
        A = [dict(lo=1, up=1, w=0, d=(-20, 25)), dict(lo=2, up=2, w=1, d=(-22, 27))]
        B = [dict(lo=3, up=3, w=2, d=(300, -200))]
        self.assertEqual(ws.pick_plan([])['mode'], 'none')
        one = ws.pick_plan(A)
        self.assertEqual(one['mode'], 'one')
        self.assertEqual(one['corr'], (-21, 26))
        tie = ws.pick_plan([A[0], B[0]])                                       # 다른 Wafer 라도 1 : 1 = 같은 수
        self.assertEqual((tie['mode'], len(tie['tie'])), ('tie', 2))
        many = ws.pick_plan(A + B)                                             # 2 : 1 = 많은 쪽, 적은 쪽 = 매칭 없음
        self.assertEqual((many['mode'], [x['lo'] for x in many['drop']]), ('one', [3]))

    def test_cfg(self):
        self.assertEqual(ws.check_cfg({'judge': 80})['judge'], 80.0)
        for bad in ({'judge': 0}, {'cand': 'x'}, {'chk': True}):
            with self.assertRaises(ValueError):
                ws.check_cfg(bad)


def lot():
    """아래 RDL4(KLA, Wafer W1 ~ W3 = K1, W4 = K2) → PIDS3(Cam) → RDL3(KLA K3, W1 맵이 다름)."""
    off = (-20.0, 25.0)
    lo, up, top = [], [], []
    thru = [('W1', (1, 1), (5000, 6000)), ('W2', (2, 2), (8000, 9000)), ('W3', (0, 1), (12000, 3000)), ('W1', (2, 1), (30000, 40000))]
    for k, (w, die, p) in enumerate(thru):
        lo.append(D(w, die, p, f'lo{k}', 'K1'))
        up.append(D(w, die, (p[0] + off[0] + k % 2, p[1] + off[1] - k % 2), f'up{k}', 'Cam'))
    up.append(D('W2', (2, 2), (8000 + off[0] + 0.5, 9000 + off[1] + 0.5), 'twin', 'Cam'))          # 같은 자리 위 결함 둘(5C)
    lo.append(D('W1', (0, 0), (20000, 20000), 'loB', 'K1'))
    up.append(D('W1', (0, 0), (20000 + off[0] + 90, 20000 + off[1]), 'border', 'Cam'))              # 보정 뒤 90 µm = 확인 필요(4D)
    up.append(D('W3', (2, 2), (1000, 1000), 'new', 'Cam'))                                         # 아래 없음 = 처음
    up.append(D('W3', (2, 2), None, 'nopos', 'Cam'))                                               # 위치 없음
    lo.append(D('W4', (1, 1), (7000, 7000), 'loK2', 'K2'))
    up.append(D('W4', (1, 1), (7000 + 40, 7000 - 30), 'upK2', 'Cam'))                               # K2 짝 = 1개뿐 = 보정 못 함
    top.append(D('W1', (1, 1), (5000 + off[0], 6000 + off[1]), 'top1', 'K3'))
    top.append(D('W2', (2, 2), (8000 + off[0], 9000 + off[1]), 'top2', 'K3'))
    m1, m2 = {(0, 0), (1, 1)}, {(0, 0), (1, 1), (2, 2)}
    return [dict(key='RDL4', defects=lo, maps={}), dict(key='PIDS3', defects=up, maps={'W1': m1}),
            dict(key='RDL3', defects=top, maps={'W1': m2})]


class AnalyzeTest(unittest.TestCase):
    def test_lot(self):
        L = lot()
        out = ws.analyze(L, None)
        P = {p['id']: p for p in out['pairs']}
        self.assertEqual(sorted(P), ['PIDS3|RDL3|Cam|K3', 'RDL4|PIDS3|K1|Cam', 'RDL4|PIDS3|K2|Cam'])   # 호기 짝마다 따로
        a = P['RDL4|PIDS3|K1|Cam']
        self.assertEqual((a['st'], a['text']), ('auto', '자동 보정'))
        self.assertLess(math.dist(a['corr'], (-20, 25)), 2)
        r = out['res']['PIDS3']
        st = {L[1]['defects'][j]['key']: v[0] for j, v in r.items()}
        self.assertEqual([st[f'up{k}'] for k in range(4)], ['t'] * 4)
        self.assertEqual((st['twin'], st['border'], st['new'], st['nopos']), ('t', 'c', 'n', 'p'))
        self.assertTrue(a['need'] and [c['lo'] for c in a['cards']] == [4])  # 판정 경계 결함의 기준 사진 = loB
        b = P['RDL4|PIDS3|K2|Cam']
        self.assertEqual((b['st'], b['status'], st['upK2']), ('few', 'chk', 'c'))
        self.assertIn('보정 못 함', b['why'])
        self.assertEqual(P['PIDS3|RDL3|Cam|K3']['st'], 'map')                     # W1 맵이 다름 = 판정 안 함
        self.assertEqual({v[0] for v in out['res']['RDL3'].values()}, {'a'})
        # 맨 아래 기준 + 보정 값 더하기(3A): RDL3 = PIDS3 의 보정 + 0
        self.assertLess(math.dist(out['base']['PIDS3']['W1'], (-20, 25)), 2)
        self.assertEqual(out['base']['RDL3']['W1'], out['base']['PIDS3']['W1'])
        self.assertEqual(out['base']['PIDS3']['W4'], (0.0, 0.0))
        twin = [c for c in out['chains'] if c['root'] == ('RDL4', 1)][0]           # 같은 자리 위 결함 둘 = 같은 아래 결함과 이음
        self.assertEqual(twin['steps'][1]['defects'], [1, 4])
        dashed = [c for c in out['chains'] if c['root'] == ('RDL4', 4)][0]
        self.assertTrue(dashed['steps'][1]['dashed'])                              # 확인 필요가 낀 사슬 = 점선

    def test_picks(self):
        L = lot()
        pid = 'RDL4|PIDS3|K2|Cam'
        pv = ws.plan_preview(L, pid, {'loK2': 'upK2'})
        self.assertEqual((pv['mode'], pv['n']), ('one', 1))
        out = ws.analyze(L, None, {pid: {'loK2': 'upK2'}})
        b = next(p for p in out['pairs'] if p['id'] == pid)
        self.assertEqual((b['status'], b['applied'], b['corr'], b['need']), ('conf', True, [40, -30], False))
        none = ws.analyze(L, None, {pid: {'loK2': None}})
        self.assertEqual(next(p for p in none['pairs'] if p['id'] == pid)['status'], 'none')   # 모두 매칭 없음 = 관통 없음
        stale = ws.analyze(L, None, {pid: {'gone': 'upK2'}})                                     # 자료 바뀌어 없는 결함 = 버림
        self.assertEqual(next(p for p in stale['pairs'] if p['id'] == pid)['picks'], {})
        self.assertEqual(ws.analyze(L, {'judge': 100})['cfg']['judge'], 100.0)
        wide = ws.analyze(L, {'judge': 100})
        st = {L[1]['defects'][j]['key']: v[0] for j, v in wide['res']['PIDS3'].items()}
        self.assertEqual(st['border'], 't')                                          # 관통 판정 범위를 넓히면 관통

    def test_read_only_source(self):
        src = (Path(__file__).resolve().parents[1] / 'param_manager' / 'waferstack.py').read_text(encoding='utf-8')
        for bad in [r"open\([^)]*['\"][wax+]", r'\.write_(text|bytes)', r'os\.(remove|unlink|rename|replace|makedirs|mkdir)',
                    r'shutil\.', r'\.unlink\(', r'\.rename\(']:
            self.assertIsNone(re.search(bad, src), bad)


class FakeConfig:
    def __init__(self, root):
        self.root = root

    def local_state(self):
        return {'root': self.root}


def fake_lot(t):
    """Lot 폴더: 1. RDL4 (KLA 리뷰, K1), 2. PIDS3 (Camtek 리뷰), 2. PIDS3_재리뷰, ★ SPLIT. 같은 결함 4개, Wafer 3장."""
    lot = Path(t) / 'LOT (S-M)'
    pk = __import__('klarf_fixture')
    mx, my = -min(i for i, _ in pk.PLAN), -min(j for _, j in pk.PLAN)
    spots = {'W1': [(0, 0, 5000.0, 30000.0), (1, 0, 9000.0, 12000.0)], 'W2': [(0, 1, 15000.0, 20000.0)], 'W3': [(-1, 0, 25000.0, 8000.0)]}
    for w, sp in spots.items():
        ds = [kdef(k + 1, i, j, xr, yr, 23, photo=True) for k, (i, j, xr, yr) in enumerate(sp)]
        touch(lot / '1. RDL4' / w / w, klarf_text('LOT', w, 1, ds, station='K1'))
        touch(lot / '1. RDL4' / w / f'{w}.pass')
        for k, (i, j, xr, yr) in enumerate(sp):
            touch(lot / '1. RDL4' / w / f'{w}_{i}_{j}_23_{k + 1}.jpg', 'kla photo')
            x, y = ws.kla_to_cam(xr, yr)
            touch(lot / '2. PIDS3' / w / f'R_TB500_LIVE_PI4_KXT-PIDS3_{w}_{i + mx}_{j + my}_{x - 21.5:.3f}_{y + 26.25:.3f}_Foreign Material.jpg', 'cam')
    touch(lot / '2. PIDS3' / 'W3' / f'R_TB500_LIVE_PI4_KXT-PIDS3_W3_0_0_100.000_100.000_Particle.jpg')
    (lot / '2. PIDS3_재리뷰').mkdir()
    (lot / '★ SPLIT').mkdir()
    return lot


class AdapterTest(unittest.TestCase):
    def setUp(self):
        from param_manager.desktop_ipc import Session
        from param_manager.desktop_waferstack import DesktopWaferStack
        import io
        self.t = tempfile.TemporaryDirectory()
        self.addCleanup(self.t.cleanup)
        self.local = Path(self.t.name) / 'local'
        self.local.mkdir()
        self.lot = fake_lot(self.t.name)
        self.out = io.BytesIO()
        self.s = Session(self.out)
        self.addCleanup(self.s.close)
        self.s.waferstack = DesktopWaferStack(FakeConfig(str(self.local)))
        self.rid = 0

    def run_ipc(self, method, params):
        import json
        self.rid += 1
        self.s.handle(dict(version=1, id=self.rid, method=method, params=params))
        for worker in list(self.s.workers):
            worker.join(20)
        ev = [json.loads(x) for x in self.out.getvalue().splitlines()]
        last = [e for e in ev if e['id'] == self.rid][-1]
        self.assertEqual(last['event'], 'completed', last)
        return last['waferstack']

    def test_flow(self):
        o = self.run_ipc('ws_open', {'path': str(self.lot)})
        self.assertEqual(o['choice'], {'RDL4': '1. RDL4', 'PIDS3': '2. PIDS3'})
        self.assertFalse(o['remembered'])
        r = self.run_ipc('ws_load', {})
        self.assertEqual([L['kind'] for L in r['layers']], ['kla', 'cam_rev'])
        self.assertEqual([L['pitchHow'] for L in r['layers']], ['장비 값', '다른 Layer'])   # Cam 리뷰 = KLA Die 크기를 빌림
        self.assertEqual(r['layers'][1]['pitch'], r['layers'][0]['pitch'])
        p = r['pairs'][0]
        self.assertEqual((p['id'], p['st']), ('RDL4|PIDS3|K1|Cam', 'auto'))
        self.assertLess(math.dist(p['corr'], (-21.5, 26.25)), 1)
        self.assertEqual(r['res']['PIDS3']['st'].count('t'), 4)
        self.assertEqual(len(r['chains']), 4)
        rows = self.run_ipc('ws_layer', {'key': 'RDL4'})
        self.assertEqual((rows['total'], rows['raw']), (4, ['XINDEX', 'YINDEX', 'XREL', 'YREL', 'DEFECTID']))
        self.assertTrue(rows['rows'][0][6].endswith('.jpg'))                    # 사진 파일 이름(Status 저장 = 관통, 확인 필요 밖은 이름만, 6E)
        ph = self.run_ipc('ws_photo', {'layer': 'RDL4', 'i': 0})
        self.assertEqual(__import__('base64').b64decode(ph['data']), b'kla photo')
        j = self.run_ipc('ws_judge', {'cfg': {'cand': 10}})                     # 기본 값 10 µm 안 매칭 없음 → Die 전체에서 찾아 자동 보정(4B)
        self.assertTrue(j['pairs'][0]['far'])
        self.assertEqual((j['res']['PIDS3']['st'].count('t'), j['cfg']['cand']), (4, 10.0))
        # 사진 매칭: 보정 못 함 Layer 매칭을 만들려고 같은 결함 하나만 남김 → 고른 매칭 기억
        self.run_ipc('ws_judge', {'cfg': {}})
        pv = self.run_ipc('ws_plan', {'pair': 'RDL4|PIDS3|K1|Cam', 'picks': [[0, 0], [1, 1]]})
        self.assertEqual(pv['mode'], 'one')
        tie = self.run_ipc('ws_plan', {'pair': 'RDL4|PIDS3|K1|Cam', 'picks': [[0, 0], [1, 0]]})   # 맞는 매칭 1 + 엉뚱한 매칭 1 = 두 곳 같은 수
        self.assertEqual((tie['mode'], sorted(tie['tie'])), ('tie', [[0], [1]]))
        a = self.run_ipc('ws_apply', {'pair': 'RDL4|PIDS3|K1|Cam', 'picks': [[0, 0], [2, None]]})
        self.assertEqual(a['pairs'][0]['picks'], [[0, 0], [2, None]])
        # 다시 열면: 고른 폴더, 고른 매칭 그대로(2D, 6D). 자료가 바뀌면 changed
        self.run_ipc('ws_choose', {'layer': 'PIDS3', 'folder': '2. PIDS3_재리뷰'})
        self.run_ipc('ws_choose', {'layer': 'PIDS3', 'folder': '2. PIDS3'})
        o2 = self.run_ipc('ws_open', {'path': str(self.lot)})
        self.assertTrue(o2['remembered'])
        touch(self.lot / '2. PIDS3' / 'W1' / 'R_TB500_LIVE_PI4_KXT-PIDS3_W1_2_2_1.000_1.000_New.jpg')
        r2 = self.run_ipc('ws_load', {})
        self.assertEqual(r2['changed'], ['PIDS3'])
        self.assertEqual(r2['pairs'][0]['picks'], [[0, 1], [2, None]])            # 새 사진이 앞에 들어와도 같은 사진(key)을 따라감
        # 저장: 로컬 결과 폴더, 덮어쓰기 없음, 조각 이어 쓰기
        b64 = lambda t: __import__('base64').b64encode(t.encode()).decode()
        s1 = self.run_ipc('ws_save', {'name': 'LOT_Status', 'data': b64('<!DOCTYPE html><p>a')})
        self.run_ipc('ws_save', {'name': s1['stem'], 'data': b64('b</p>'), 'append': True})
        s2 = self.run_ipc('ws_save', {'name': 'LOT_Status', 'data': b64('<!DOCTYPE html>')})
        self.assertNotEqual(s1['path'], s2['path'])
        self.assertEqual(Path(s1['path']).read_text(), '<!DOCTYPE html><p>ab</p>')
        self.assertTrue(Path(s1['path']).is_relative_to(self.local))
        for kind, data in [('xlsx', b'PK\x03\x04x'), ('zip', b'PK\x03\x04z'), ('png', b'\x89PNG\r\n\x1a\np'), ('csv', '\ufeffa,b'.encode())]:   # Q4 저장
            s = self.run_ipc('ws_save', {'name': 'LOT_x', 'kind': kind, 'data': base64.b64encode(data).decode()})
            self.assertEqual((Path(s['path']).suffix, Path(s['path']).read_bytes()), ('.' + kind, data))
        self.assertTrue((self.local / 'Cache' / 'waferstack.json').is_file() or any(self.local.rglob('waferstack.json')))

    def test_lab_record(self):
        """시험 결과지(개발자 기능): 기록, 사람 판정 → Lot JSON → 여러 Lot 모음 zip(JSON + 요약 CSV + 읽는 법), 로컬만, 덮어쓰기 없음."""
        import json
        import zipfile
        pid = 'RDL4|PIDS3|K1|Cam'
        self.run_ipc('ws_open', {'path': str(self.lot)})
        self.run_ipc('ws_load', {})
        self.run_ipc('ws_judge', {'cfg': {'judge': 40}})
        self.run_ipc('ws_apply', {'pair': pid, 'picks': [[0, 0], [1, 1]]})
        v = self.run_ipc('ws_verdict', {'pair': pid, 'v': '틀림', 'memo': '초점이 한 Die 어긋남'})
        self.assertEqual(v['verdicts'][pid]['v'], '틀림')
        a = self.run_ipc('ws_lab_save', {})
        b = self.run_ipc('ws_lab_save', {})
        self.assertNotEqual(a['path'], b['path'])
        self.assertTrue(Path(a['path']).is_relative_to(self.local) and Path(a['folder']).name == 'Wafer Stack 시험')
        rec = json.loads(Path(a['path']).read_text(encoding='utf-8'))
        self.assertEqual((rec['kind'], rec['schema'], rec['cfg']['judge']), ('waferstack_lab', 1, 40.0))
        self.assertEqual([e['act'] for e in rec['log']], ['읽기', '다시 계산', '사진 매칭', '사람 판정'])
        self.assertEqual(rec['log'][0]['pairs'][0][0], pid)
        self.assertEqual(len(rec['defects']['RDL4']), 4)
        self.assertEqual(len(rec['row_cols']), len(rec['defects']['RDL4'][0]))
        self.assertEqual(rec['pairs'][0]['verdict']['memo'], '초점이 한 Die 어긋남')
        self.assertNotIn('cards', rec['pairs'][0])
        (Path(a['folder']) / 'broken.json').write_text('{', encoding='utf-8')
        z = self.run_ipc('ws_lab_pack', {})
        self.assertEqual((z['lots'], z['skipped']), (2, ['broken.json']))
        with zipfile.ZipFile(z['path']) as f:
            names = f.namelist()
            csv_text = f.read('요약.csv').decode('utf-8-sig')
        self.assertIn('읽는법.txt', names)
        self.assertEqual(sum(n.endswith('.json') for n in names), 2)
        lines = csv_text.strip().splitlines()
        self.assertEqual(len(lines), 3)                                        # 머리 + Lot 2 개 x Layer 매칭 1
        self.assertIn('틀림', lines[1])
        self.assertNotIn('\u00b7', csv_text + rec['guide'])
        # 다른 Lot 을 열면 기록, 판정 비움
        self.run_ipc('ws_open', {'path': str(self.lot)})
        self.assertEqual((self.s.waferstack.lab_log, self.s.waferstack.verdicts), ([], {}))

    def test_lab_bad_requests(self):
        import json
        for method, params in [('ws_lab_save', {}), ('ws_verdict', {'pair': 'x', 'v': '맞음'}), ('ws_lab_pack', {})]:
            self.rid += 1
            self.s.handle(dict(version=1, id=self.rid, method=method, params=params))
            ev = [json.loads(x) for x in self.out.getvalue().splitlines()]
            self.assertEqual([e for e in ev if e['id'] == self.rid][-1]['event'], 'error', method)
        self.run_ipc('ws_open', {'path': str(self.lot)})
        self.run_ipc('ws_load', {})
        for params in [{'pair': 'RDL4|PIDS3|K1|Cam', 'v': '좋음'}, {'pair': 'nope', 'v': '맞음'}, {'pair': 'RDL4|PIDS3|K1|Cam', 'v': '맞음', 'memo': 'x' * 2001}]:
            self.rid += 1
            self.s.handle(dict(version=1, id=self.rid, method='ws_verdict', params=params))
            ev = [json.loads(x) for x in self.out.getvalue().splitlines()]
            self.assertEqual([e for e in ev if e['id'] == self.rid][-1]['event'], 'error', params)

    def test_bad_requests(self):
        import json
        for method, params in [('ws_load', {}), ('ws_open', {'path': str(self.lot / 'nope')}), ('ws_choose', {'layer': 'X', 'folder': None}),
                               ('ws_photo', {'layer': 'RDL4', 'i': 0}), ('ws_save', {'name': 'x', 'data': 'PGh0bWw+'}), ('ws_save', {'name': 'x', 'kind': 'xlsx', 'data': 'PGh0bWw+'}),
                               ('ws_save', {'name': 'x', 'kind': 'exe', 'data': 'TVo='}),
                               ('ws_open', {'path': str(self.lot), 'extra': 1})]:
            self.rid += 1
            self.s.handle(dict(version=1, id=self.rid, method=method, params=params))
            for worker in list(self.s.workers):
                worker.join(20)
            ev = [json.loads(x) for x in self.out.getvalue().splitlines()]
            self.assertEqual([e for e in ev if e['id'] == self.rid][-1]['event'], 'error', method)

    def test_adapter_writes_only_local(self):
        src = (Path(__file__).resolve().parents[1] / 'param_manager' / 'desktop_waferstack.py').read_text(encoding='utf-8')
        self.assertEqual(len(re.findall(r"open\([^)]*'(?:ab|xb|w|a)'", src)), 2)     # 저장 두 곳(첫 조각, 이어 쓰기)
        self.assertIsNone(re.search(r'os\.(remove|unlink|rename|replace)|shutil\.', src))


if __name__ == '__main__':
    unittest.main()
