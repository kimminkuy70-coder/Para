"""Wafer Stack(TB500) 엔진 시험 — 가짜 자료만(실제 Lot, 사진은 저장소에 넣지 않음).

판정 시험은 docs/feature/WaferStack_자동보정.html 화면 시안의 자체 시험(farCls 세 경우, 고른 매칭 가르기)과 같은 경우를 본다.
"""
import base64
import json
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

    def test_camtek_review_yld100(self):
        """맵만 있고 사진 폴더 없는 Wafer = wafer map만 존재(결함 사진 없음, 자료 있음). 나쁜 Bin 이 있으면 그 Die = 사진 없는 불량 Bin(12-17 소유자: Bin 색으로 표시)."""
        bad = 'DEVICE:DEV\nROWCT:3\nCOLCT:3\nBCEQU:000\nRowData:___ 000 ___\nRowData:000 031 000\nRowData:___ 000 ___\n'
        with tempfile.TemporaryDirectory() as t:
            L = Path(t) / '2. PIDS3'
            touch(L / 'W001.txt', MAP)
            touch(L / 'W001' / 'J_S_W001_1_1_100.5_200.5_Particle.jpg')
            touch(L / 'W002.txt', MAP.replace('ROWCT', 'BCEQU:000\nROWCT'))   # 사진 폴더 없음 + 모두 좋은 Bin
            touch(L / 'W003.txt', bad)                                       # 사진 폴더 없음 + 나쁜 Bin = wafer map만 존재 + 불량 Bin Die
            touch(L / 'Lot@6327.csv', 'Wafer ID,OAY YLD\nW002,100%\n')
            v = ws.survey(str(L))
            self.assertEqual((v['eq'], v['sk'], sorted(v['wafers'])), ('Camtek', 'review', ['W001', 'W002', 'W003']))
            self.assertTrue(v['wafers']['W002']['y100'])
            self.assertTrue(v['wafers']['W003']['y100'])
            self.assertEqual(v['wafers']['W003']['bad_bins'], {'1,1': '031'})
            self.assertFalse(v['wafers']['W001'].get('y100'))
            r = ws.read_layer(str(L))
            self.assertEqual((r['kind'], r['y100'], sorted(r['maps'])), ('cam_rev', ['W002', 'W003'], ['W001', 'W002', 'W003']))
            self.assertEqual(r['bad_bins'], {'W003': {'1,1': '031'}})
            only = Path(t) / '3. RDL3'                                       # 모든 Wafer 가 wafer map만 존재 = 사진 폴더 하나도 없어도 Camtek 리뷰
            touch(only / 'W002.txt', MAP)
            self.assertEqual((ws.survey(str(only))['sk'], ws.read_layer(str(only))['y100']), ('review', ['W002']))
        # 판정: 아래 Layer 가 YLD 100 = 위 결함은 이 Layer 에서 처음(판정 못 함 아님), 아래 자료 없음 = 판정 못 함
        lo = dict(key='PIDS3', defects=[D('W1', (0, 0), (10, 10), 'a')], maps={}, y100=['W2'])
        up = dict(key='RDL3', defects=[D('W2', (0, 0), (50, 50), 'b'), D('W3', (0, 0), (50, 50), 'c')], maps={})
        R = ws.analyze([lo, up], None)['res']['RDL3']
        self.assertEqual((R[0]['st'], 'nj' in R[0]), ('n', False))
        self.assertEqual(R[1]['st'], 'n')
        self.assertIn('nj', R[1])

    def test_read_kla_review(self):
        with tempfile.TemporaryDirectory() as t:
            L = Path(t) / '1. RDL4'
            w = 'W001'
            ds = [kdef(1, 0, 0, 100.0, 44000.0, 23, photo=True), kdef(2, -1, 1, 5000.0, 6000.0, 3)]
            touch(L / w / w, klarf_text('LOT', w, 1, ds, station='K2'))
            touch(L / w / f'{w}.pass')
            touch(L / w / f'{w}_0_0_23_1.jpg')
            r = ws.read_layer(str(L))
            self.assertEqual((r['kind'], r['eq'], len(r['defects']), len(r['excluded'])), ('kla', 'KLA', 1, 1))   # 사진 없는 결함 = 뺌(Q5)
            a = r['defects'][0]
            mx = -min(i for i, _ in __import__('klarf_fixture').PLAN)
            my = -min(j for _, j in __import__('klarf_fixture').PLAN)
            self.assertEqual(a['die'], (0 + mx, 0 + my))                 # 맵 번호 = 번호 − 가장 작은 번호(SampleTestPlan)
            self.assertEqual(a['pos'], (186.5, 815.0))                   # 기본 값으로 바꿈
            self.assertEqual((a['tool'], a['cls'], a['photo']), ('K2', 'Re-passivation Defect', os.path.join(w, f'{w}_0_0_23_1.jpg')))
            self.assertEqual((r['excluded'][0]['photo'], r['excluded'][0]['raw']['DEFECTID']), ('', 2))
            self.assertIn(w, r['maps'])
            K = __import__('klarf_fixture')
            self.assertEqual(r['pitch'], (K.PX, K.PY))                     # Die 크기 = DiePitch
            # wafer map만 존재 = Layer 폴더에 맵 W002.txt 만(KLARF, 사진 폴더 없음) = 결함 사진 없음, 나쁜 Bin 맵도 wafer map만 존재 + 불량 Bin Die(12-17)
            touch(L / 'W002.txt', MAP)
            touch(L / 'W003.txt', MAP.replace('RowData:000 000 000', 'RowData:000 031 000'))
            v = ws.survey(str(L))
            self.assertEqual((v['eq'], sorted(v['wafers']), v['wafers']['W002'].get('y100')), ('KLA', ['W001', 'W002', 'W003'], True))
            self.assertEqual(v['wafers']['W003'].get('bad_bins'), {'1,1': '031'})
            self.assertEqual(ws.read_layer(str(L))['y100'], ['W002', 'W003'])
            # 실제 KLA 리뷰(12-16): YLD 100 Wafer 도 KLARF(결함 목록 빈 것) + .pass 폴더가 있고 사진 없음 = YLD 100, 사진 있는 Wafer 는 맵이 모두 좋아도 아님
            touch(L / 'W004' / 'W004', klarf_text('LOT', 'W004', 4, []))
            touch(L / 'W004' / 'W004.pass')
            touch(L / 'W004.txt', MAP)
            touch(L / 'W001.txt', MAP)
            v = ws.survey(str(L))
            self.assertEqual((v['wafers']['W004']['slot'], v['wafers']['W004'].get('y100'), v['wafers']['W001'].get('y100')), (4, True, None))
            self.assertEqual(ws.read_layer(str(L))['y100'], ['W002', 'W003', 'W004'])

    def test_read_camtek_scan(self):
        with tempfile.TemporaryDirectory() as t:
            Wd = Path(t) / 'scan' / 'W001'
            touch(Wd / 'ProductInfo.ini', '[Geometric]\nXDieIndex=1000.0\nYDieIndex=2000.0\n[ExportData]\ncMin=2\nrMax=6\n')

            def rec(x, y, did, recipe):
                b = bytearray(152)
                struct.pack_into('<h', b, 0, 7)
                struct.pack_into('<dd', b, 8, x, y)
                struct.pack_into('<i', b, 40, did)
                struct.pack_into('<ddd', b, 80, 40.0, 4.0, 10.0)             # area, BlobBreadth, BlobLength(픽셀)
                b[62] = recipe
                return bytes(b)
            (Wd / 'Surface.flt').write_bytes(rec(2500.0, 9100.0, 1, 1) + rec(2500.4, 9100.0, 2, 2) + rec(2500.0, 9100.0, 3, 2)
                                             + rec(6000.0, 9100.0, 4, 1) + rec(8000.0, 9100.0, 5, 1))
            touch(Wd / '2500.9100.c.0.1.jpeg')                           # Color 사진 이름 = Fault 좌표(정수)
            touch(Wd / 'RecipesInfo.ini', '[Recipe-1]\nName=PI\nScan2DPixelSize=0.5\n[Recipe-2]\nScan2DPixelSize=2\n')   # 크기 픽셀 = 첫 레시피
            touch(Wd / 'Color' / 'ColorImageGrabingInfo.ini', '[c2.jpg]\nFaultX=6001\nFaultY=9100\n[gone.jpg]\nFaultX=8000\nFaultY=9100\n')
            touch(Wd / 'Color' / 'c2.jpg')                               # gone.jpg = 폴더에 없음 = 사진 없음
            r = ws.read_layer(str(Wd.parent))
            self.assertEqual((r['kind'], r['eq'], r['pitch']), ('cam_scan', 'Camtek', (1000.0, 2000.0)))   # Die 크기 = XDieIndex, YDieIndex
            self.assertEqual(len(r['defects']), 3)                       # Recipe 1, 2 두 줄 따로, 위치가 완전히 같을 때만 하나
            self.assertEqual([d['photo'] for d in r['defects']], [os.path.join('W001', '2500.9100.c.0.1.jpeg')] * 2 + [os.path.join('W001', 'Color', 'c2.jpg')])
            self.assertEqual([d['raw']['id'] for d in r['excluded']], [5])     # 사진 없는 결함 = 뺌(Q5)
            a = r['defects'][0]
            self.assertEqual((a['die'], a['rec'], a['cls']), ((0, 2), '1, 2', 'Irregular Bump (7)'))   # Col 2 − cMin 2, rMax 6 − Row 4, 리뷰 결과 = 이름 (코드)
            self.assertEqual((a['raw']['BlobBreadth'], a['raw']['BlobLength'], a['raw']['area'], a['raw']['px']), (4.0, 10.0, 40.0, 0.5))
            self.assertAlmostEqual(a['pos'][0], 500.0)
            self.assertAlmostEqual(a['pos'][1], 1100.0)
            v = ws.survey(str(Wd.parent))
            self.assertEqual((v['eq'], v['sk'], list(v['wafers'])), ('Camtek', 'scan', ['W001']))
            self.assertEqual(len(ws.read_layer(str(Wd.parent), tree=v['tree'])['defects']), 3)   # 둘러본 목록을 다시 씀

    def test_read_camtek_scan_gray_only(self):
        """Color 사진 없음 = 흑백 프레임 안이면 사진 있음(Gray Crop, Camtek Wafer Map 과 같이), 둘 다 없을 때만 뺌(소유자 12-18)."""
        with tempfile.TemporaryDirectory() as t:
            Wd = Path(t) / 'scan' / 'W001'
            touch(Wd / 'ProductInfo.ini', '[Geometric]\nXDieIndex=1000.0\nYDieIndex=2000.0\n[ExportData]\ncMin=0\nrMax=9\n')

            def rec(x, y, did):
                b = bytearray(152)
                struct.pack_into('<dd', b, 8, x, y)
                struct.pack_into('<dd', b, 64, 6.0, 0.0)                   # BoxWidth 6 픽셀, BoxHeight 없음 = 4 픽셀
                struct.pack_into('<i', b, 40, did)
                b[62] = 1
                return bytes(b)
            (Wd / 'Surface.flt').write_bytes(rec(1100.0, 9100.0, 1) + rec(50000.0, 9100.0, 2) + rec(3000.0, 9100.0, 3))
            touch(Wd / '3000.9100.c.0.1.jpeg')                           # 3번 = Color 있음 = 그대로 Color
            # 프레임 좌표 = 가운데, 변환 = 0.5 µm 픽셀, offset = 프레임 1600 × 1024 픽셀(rev6 tfSize)
            touch(Wd / 'ScanResultImageList.txt', 'Version=1\n1000.9000.t.jpeg,1000,9000\n5000.9000.t.jpeg,50000,9000\n')
            touch(Wd / '1000.9000.t.jpeg')                               # 5000.9000 = 폴더에 없음 = 2번은 둘 다 없음
            touch(Wd / 'frameToChuckPlane.ini', 'Scan_X=0.5 0 -400\nScan_Y=0 0.5 -256\n')
            touch(Wd / 'RecipesInfo.ini', '[Recipe-1]\nScan2DPixelSize=0.5\nColorPixelSize=0.25\n')
            r = ws.read_layer(str(Wd.parent))
            self.assertEqual([d['raw']['id'] for d in r['defects']], [1, 3])
            self.assertEqual([d['raw']['id'] for d in r['excluded']], [2])
            g, c = r['defects']
            self.assertEqual(g['photo'], os.path.join('W001', '1000.9000.t.jpeg'))
            # 프레임 안 픽셀, 프레임 크기, Color 시야(1380 × 1036 × 0.25 / 0.5), Gray 픽셀, Defect 박스 µm(6, 4 픽셀 × Slot 픽셀 0.5)
            self.assertEqual(g['gray'], [1000.0, 712.0, 1600, 1024, 690, 518, 0.5, 3.0, 2.0])
            self.assertNotIn('gray', c)
            self.assertEqual(c['photo'], os.path.join('W001', '3000.9100.c.0.1.jpeg'))
            (Wd / 'frameToChuckPlane.ini').unlink()                      # 변환 파일 없음 = 흑백 자리 모름 = 뺌
            self.assertEqual([d['raw']['id'] for d in ws.read_layer(str(Wd.parent))['excluded']], [1, 2])

    def test_survey_slots(self):
        """둘러보기(이름 + KLARF 머리만), Slot: KLA = KLARF Slot, Camtek = 같은 Wafer ID, Camtek 만 = 폴더 생성 차례(먼저 = 25)."""
        with tempfile.TemporaryDirectory() as t:
            K = Path(t) / '1. RDL4'
            for w, sl in (('W1', 7), ('W2', 9)):
                touch(K / w / w, klarf_text('LOT', w, sl, [kdef(1, 0, 0, 100.0, 200.0, 23, photo=True)]))
            v = ws.survey(str(K))
            self.assertEqual((v['eq'], v['sk'], {w: x['slot'] for w, x in v['wafers'].items()}), ('KLA', 'scan', {'W1': 7, 'W2': 9}))
            touch(K / 'W1' / 'W1.pass')
            self.assertEqual(ws.survey(str(K))['sk'], 'review')            # KLARF + .pass = 리뷰
            C = Path(t) / '2. PIDS3'
            for w in ('W2', 'W1', 'W3'):
                touch(C / w / f'J_SM_{w}_1_1_10.5_20.5_X.jpg')
            c = ws.survey(str(C))
            self.assertEqual((c['eq'], c['sk'], sorted(c['wafers'])), ('Camtek', 'review', ['W1', 'W2', 'W3']))
            self.assertEqual(ws.slots_of([v, c]), ({'W1': 7, 'W2': 9, 'W3': None}, 'kla'))
            # Camtek 만: Layer 마다 생성 차례, 빠진 Wafer = 다른 Layer 차례로 빈칸 맞춤
            a = dict(eq='Camtek', wafers={w: dict(slot=None, born=i) for i, w in enumerate(['A', 'B', 'D'])})
            b = dict(eq='Camtek', wafers={w: dict(slot=None, born=i) for i, w in enumerate(['A', 'C', 'D'])})
            self.assertEqual(ws.slots_of([a, b]), ({'A': 25, 'B': 24, 'C': 23, 'D': 22}, 'born'))
            self.assertEqual(ws.slot_order([['a', 'b', 'd'], ['a', 'c', 'd'], ['b', 'c']]), ['a', 'b', 'c', 'd'])
            self.assertEqual(ws.survey(str(Path(t) / '없음'))['eq'], '')

    def test_flip(self):
        """FS UBM = Notch 아래 기준 좌우 반전해 봄: Die X = 맵 가로 범위 안에서, Die 안 x = Die 크기 − XREL, 장비 값 raw 그대로."""
        KF = __import__('klarf_fixture')
        with tempfile.TemporaryDirectory() as t:
            L = Path(t) / '8. FS UBM'
            touch(L / 'W1' / 'W1', klarf_text('LOT', 'W1', 1, [kdef(1, 0, 0, 100.0, 44000.0, 23, photo=True)]))
            touch(L / 'W1' / 'W1_0_0_23_1.jpg')
            a, b = ws.read_layer(str(L)), ws.read_layer(str(L), flip=True)
            xs = [x for x, _ in a['maps']['W1']]
            da, db = a['defects'][0], b['defects'][0]
            self.assertEqual((b['flip'], db['die'], db['raw']), (True, (min(xs) + max(xs) - da['die'][0], da['die'][1]), da['raw']))
            self.assertEqual(db['pos'], ws.kla_to_cam(KF.PX - 100.0, 44000.0))
            self.assertEqual(b['maps']['W1'], {(min(xs) + max(xs) - x, y) for x, y in a['maps']['W1']})
            self.assertEqual((db['raw0'], db['row'], 'raw0' in da), ((da['die'], da['pos']), 1, False))   # 시험 기록: 반전 전 값, 읽은 차례
            self.assertFalse(b['flip_guess'])                                    # KLA = 이 Layer pitch 있음
        # Camtek 리뷰 반전 Layer: pitch 없음 + 대신 쓸 값 없음 = 맵 Die 크기로 반전, 디바이스 설정 경고(12-18)
        cam = lambda **k: dict(dict(maps={'W1': {(0, 0), (4, 0)}}, defects=[dict(die=(1, 0), pos=(10.0, 5.0))], pitch=None, eq='Camtek', bad=[]), **k)
        R = cam(txt_pitch=(900.0, 800.0)); ws._mirror(R)
        self.assertEqual((R['flip_guess'], R['defects'][0]['die'], R['defects'][0]['pos']), (True, (3, 0), (890.0, 5.0)))
        R = cam(txt_pitch=(900.0, 800.0), pitch_fallback=(1000.0, 800.0)); ws._mirror(R)
        self.assertEqual((R['flip_guess'], R['defects'][0]['pos']), (False, (990.0, 5.0)))


def far_pair(w, die, d):
    return dict(lo=w * 10 + die, up=w * 10 + die, w=w, die=die, d=d)


class JudgeTest(unittest.TestCase):
    def test_far(self):
        far = [far_pair(0, 0, (900, 900)), far_pair(1, 1, (905, 896)), far_pair(2, 2, (898, 903)), far_pair(3, 3, (-2000, 40))]
        C = ws.classify(far, CFG)                                              # 300 µm 밖, 3개, Wafer 3장 = 기준을 넘어도 수동 보정 필요 + 추천(12-11)
        self.assertEqual((C['st'], ws.enough(C['G']), len(C['Q'])), ('far', True, 3))
        self.assertEqual(ws.classify(far[1:], CFG)['st'], 'far')              # 2개 = 수동 보정 필요
        self.assertEqual(ws.classify(far[3:], CFG)['st'], 'none')             # 1개 = 관통 없음
        few = ws.classify([far_pair(0, 0, (10, 10)), far_pair(1, 1, (900, 900)), far_pair(2, 2, (903, 897))], CFG)
        self.assertEqual((few['st'], len(few['Q'])), ('few', 3))               # 보정 못 함 + Die 전체 보정 초점(2개) 근처도 후보(12-11 둘째 A)
        j = ws.judge(few, [(k, D('W', 0, (0, 0), str(k))) for k in (0, 11, 22)], None, None, CFG)
        self.assertEqual([(j[k]['st'], j[k]['out']) for k in (0, 11, 22)], [('f', False), ('f', True), ('f', True)])   # 기본 값 밖 후보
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
        st = {L[1]['defects'][j]['key']: v['st'] for j, v in r.items()}
        self.assertEqual([st[f'up{k}'] for k in range(4)], ['t'] * 4)
        self.assertEqual((st['twin'], st['border'], st['new'], st['nopos']), ('t', 'c', 'n', 'p'))
        self.assertEqual((a['need'], [c['lo'] for c in a['cards']['jc']]), ({'fix': False, 'jc': True}, [4]))  # 판정 경계 결함의 기준 사진 = loB
        b = P['RDL4|PIDS3|K2|Cam']
        self.assertEqual((b['st'], b['status'], b['text'], st['upK2']), ('few', 'fix', '수동 보정 필요', 'f'))
        self.assertEqual((b['need'], len(b['cards']['fix'])), ({'fix': True, 'jc': False}, 1))
        self.assertEqual(P['PIDS3|RDL3|Cam|K3']['st'], 'map')                     # W1 맵이 다름 = 판정 안 함
        self.assertEqual({v['st'] for v in out['res']['RDL3'].values()}, {'a'})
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
        pv = ws.plan_preview(L, None, {}, pid, 'fix', {'loK2': 'upK2'})
        self.assertEqual((pv['mode'], pv['n'], pv['ok'], pv['t']), ('one', 1, True, 1))    # 기준 사진 1개 다 정함 = 매칭 1개로 보정
        self.assertEqual(ws.plan_preview(L, None, {}, pid, 'fix', {})['block'], 'few')       # 다 정하기 전 = 막음
        out = ws.analyze(L, None, {pid: {'fix': {'loK2': 'upK2'}, 'done': True}})
        b = next(p for p in out['pairs'] if p['id'] == pid)
        self.assertEqual((b['status'], b['text'], b['applied'], b['corr'], b['need']['fix']), ('one', '수동 보정 (매칭 1개)', True, [40, -30], False))
        none = ws.analyze(L, None, {pid: {'fix': {'loK2': None}, 'done': True}})
        self.assertEqual(next(p for p in none['pairs'] if p['id'] == pid)['status'], 'none')   # 모두 매칭 없음 = 관통 없음
        stale = ws.analyze(L, None, {pid: {'fix': {'gone': 'upK2'}, 'done': True}})              # 자료 바뀌어 없는 결함 = 버림
        self.assertEqual(next(p for p in stale['pairs'] if p['id'] == pid)['picks'], {})
        self.assertEqual(ws.analyze(L, {'judge': 100})['cfg']['judge'], 100.0)
        wide = ws.analyze(L, {'judge': 100})
        st = {L[1]['defects'][j]['key']: v['st'] for j, v in wide['res']['PIDS3'].items()}
        self.assertEqual(st['border'], 't')                                          # 관통 판정 범위를 넓히면 관통

    def test_out1_blocked(self):
        """기본 값 밖 사진 1개만 = 매칭 1개로 보정 안 됨(소유자 12-11 다섯째 A)."""
        lo = [D('W1', (0, 0), (1000, 1000), 'a'), D('W2', (0, 0), (1000, 1000), 'b')]
        up = [D('W1', (0, 0), (1900, 1900), 'A'), D('W2', (0, 0), (1903, 1897), 'B')]
        L = [dict(key='L1', defects=lo, maps={}), dict(key='L2', defects=up, maps={})]
        p = ws.analyze(L, None)['pairs'][0]
        self.assertEqual((p['st'], p['G']['n'], [c[2] for c in p['cards']['fix'][0]['cands']]), ('far', 2, [True]))
        pv = ws.plan_preview(L, None, {}, p['id'], 'fix', {'a': 'A', 'b': None})
        self.assertEqual((pv['ok'], pv['block']), (False, 'out1'))
        self.assertTrue(ws.plan_preview(L, None, {}, p['id'], 'fix', {'a': 'A', 'b': 'B'})['ok'])   # 2개 = 수동 보정

    def test_read_only_source(self):
        src = (Path(__file__).resolve().parents[1] / 'param_manager' / 'waferstack.py').read_text(encoding='utf-8')
        for bad in [r"open\([^)]*['\"][wax+]", r'\.write_(text|bytes)', r'os\.(remove|unlink|rename|replace|makedirs|mkdir)',
                    r'shutil\.', r'\.unlink\(', r'\.rename\(']:
            self.assertIsNone(re.search(bad, src), bad)


def draft_layers(L):
    """tests/waferstack_draft_lots.json 의 Lot 하나 → 엔진 Layer(결함 key = 'Wafer|번호', has = 그 Layer 폴더에 자료 있는 Wafer → 호기)."""
    out = []
    for l in L['layers']:
        defs, has = [], {}
        for w, x in zip(L['order'], l['wafers']):
            if x is None:
                continue
            has[w] = x['tool']
            for i, X, Y, px, py in x['D']:
                defs.append(dict(w=w, die=(X, Y), pos=None if px is None else (px, py), key=f'{w}|{i}', tool=x['tool']))
        out.append(dict(key=l['key'], defects=defs, maps={w: l['map'] for w in has}, has=has))
    return out


class DraftTest(unittest.TestCase):
    """최종 시안(docs/design/WaferStack_최종시안.html) 가짜 Lot 1, 2, 3 = 시안 판정과 같은지(tools/waferstack_draft_dump.mjs 가 뽑은 것).

    Layer 매칭마다 상태, 수, 보정 초점(F, G), 보정 값, 후보 수, 기준 사진, 결함마다 판정 글자, 이은 아래 결함, 건너뛴 비교, 판정 못 함, 기본 값 밖, 보정 값 누적."""

    def test_same_as_draft(self):
        data = json.loads((Path(__file__).resolve().parent / 'waferstack_draft_lots.json').read_text(encoding='utf-8'))
        near = lambda a, b, t: (a is None and b is None) or (a is not None and b is not None and math.dist(a, b) <= t)
        seen = set()
        for L in data['lots']:
            layers, picks = draft_layers(L), {}
            first = ws.analyze(layers, None, {}, L['order'])
            for r in L['runs']:
                for pk in r['picks']:
                    pid, m = first['pairs'][pk['pair']]['id'], dict(map(tuple, pk['picks']))
                    picks[pid] = dict(fix=m, done=True) if pk['kind'] == 'fix' else {**picks.get(pid, {}), 'jc': m}
                out, E, by = ws.analyze(layers, None, picks, L['order']), r['expect'], {x['key']: x for x in layers}
                with self.subTest(lot=L['lot'], run=r['name']):
                    self.assertEqual(len(out['pairs']), len(E['pairs']))
                    for p, e in zip(out['pairs'], E['pairs']):
                        seen.add(p['status'])
                        self.assertEqual((p['lo'], p['up'], p['loTool'], p['upTool'], p['wafers'], p['st'], p['status']),
                                         (e['lo'], e['up'], e['loTool'], e['upTool'], e['wafers'], e['st'], e['k']), p['id'])
                        self.assertEqual({k: p['count'][k] for k in e['count']}, e['count'], p['id'])
                        self.assertEqual(p['nQ'], e['Q'] or 0, p['id'])
                        for k in ('F', 'G'):
                            self.assertTrue(near(p[k] and p[k]['c'], e[k] and e[k]['c'], 0.2), (p['id'], k))
                        if e['G']:
                            self.assertEqual(p['G']['n'], e['G']['n'], p['id'])
                        self.assertTrue(near(p['corr'], e['corr'], 0.2), p['id'])
                        lo, up = by[p['lo']]['defects'], by[p['up']]['defects']
                        for kind in ('fix', 'jc'):
                            got = sorted([lo[c['lo']]['key'], up[c['rec']]['key']] for c in p['cards'][kind])
                            self.assertEqual(got, sorted(e[kind] or []), (p['id'], kind))
                    for rl in E['res']:
                        R = out['res'][rl['key']]
                        self.assertEqual(''.join(R[i]['st'] for i in range(len(R))), rl['s'], rl['key'])
                        marked = {i for i, x in R.items() if x.get('lo') is not None or x.get('gap') or 'nj' in x or x.get('out')}
                        self.assertEqual(marked, {int(i) for i in rl['x']}, rl['key'])
                        for i, (ll, lok, gap, nj, o) in rl['x'].items():
                            x = R[int(i)]
                            self.assertEqual((x.get('ll'), by[x['ll']]['defects'][x['lo']]['key'] if x.get('lo') is not None else None,
                                              int(bool(x.get('gap'))), int('nj' in x), int(bool(x.get('out')))), (ll, lok, gap, nj, o), (rl['key'], i))
                    for l, row in zip(L['layers'], E['base']):
                        for w, v in zip(L['order'], row):
                            self.assertTrue(v is None or near(out['base'][l['key']][w], v, 0.5), (l['key'], w))
        self.assertEqual(seen, {'auto', 'fix', 'conf', 'one', 'map', 'none'})     # 상태 여섯 가지 모두 나옴


class FakeConfig:
    def __init__(self, root):
        self.root = root

    def local_state(self):
        return {'root': self.root}


PID = 'RDL4|PIDS3|AOI-K6|AOI-21'      # 호기 = TB500 조회 로컬 캐시(KLA = 슬롯 폴더, Camtek = Batch Report Wafer ID)


def fake_lot(t):
    """Conder Scan 안 Lot 폴더: 1. RDL4 (KLA 리뷰, Slot 1 ~ 3), 2. PIDS3 (Camtek 리뷰), 2. PIDS3_재리뷰, ★ SPLIT. 같은 결함 4개, Wafer 3장."""
    lot = Path(t) / 'conder' / 'LOT1 (KXT)'
    pk = __import__('klarf_fixture')
    mx, my = -min(i for i, _ in pk.PLAN), -min(j for _, j in pk.PLAN)
    spots = {'W1': [(0, 0, 5000.0, 30000.0), (1, 0, 9000.0, 12000.0)], 'W2': [(0, 1, 15000.0, 20000.0)], 'W3': [(-1, 0, 25000.0, 8000.0)]}
    for w, sp in spots.items():
        ds = [kdef(k + 1, i, j, xr, yr, 23, photo=True) for k, (i, j, xr, yr) in enumerate(sp)]
        touch(lot / '1. RDL4' / w / w, klarf_text('LOT1', w, int(w[1]), ds, station='K1'))
        touch(lot / '1. RDL4' / w / f'{w}.pass')
        for k, (i, j, xr, yr) in enumerate(sp):
            touch(lot / '1. RDL4' / w / f'{w}_{i}_{j}_23_{k + 1}.jpg', 'kla photo')
            x, y = ws.kla_to_cam(xr, yr)
            touch(lot / '2. PIDS3' / w / f'R_TB500_LIVE_PI4_KXT-PIDS3_{w}_{i + mx}_{j + my}_{x - 21.5:.3f}_{y + 26.25:.3f}_Foreign Material.jpg', 'cam')
    touch(lot / '2. PIDS3' / 'W3' / f'R_TB500_LIVE_PI4_KXT-PIDS3_W3_0_0_100.000_100.000_Particle.jpg')
    (lot / '2. PIDS3_재리뷰').mkdir()
    (lot / '★ SPLIT').mkdir()
    return lot


def tb500_caches(local, camtek=None):
    """TB500 조회 로컬 캐시(가짜): Camtek Batch Report(S/M KXT, Job 의 Layer PIDS3) + KLA 색인(LOT1@6305 = RDL4 스캔, 슬롯 1 ~ 3)."""
    from test_tb500 import report
    from param_manager.desktop_kla import KLA_CACHE_DIR, KLA_CACHE_FILE
    base = Path(local) / '배치분석' / '누적'
    base.mkdir(parents=True, exist_ok=True)
    for name, (machine, reports) in (camtek or {'AOI-21_a.json': ('AOI-21', [report('TB500_PIDS3', 'S1', 'KXT', '26-Nov-21', '10:05:00', 3, ids=['W1', 'W2', 'W3'])])}).items():
        (base / name).write_text(json.dumps({'schema': 1, 'machine': machine, 'folder': 'P:\\' + machine, 'entries': dict(reports)}), encoding='utf-8')
    kla = Path(local) / KLA_CACHE_DIR
    kla.mkdir(parents=True, exist_ok=True)
    (kla / KLA_CACHE_FILE).write_text(json.dumps({'schema': 1, 'updated_at': '2026-11-21 08:00:00', 'sources': [{'machine': 'AOI-K6', 'path': 'P:\\AOI-K6', 'backup': False, 'dates': {
        '2026-11-20': {'mtime': 1, 'read_at': '2026-11-21 08:00:00', 'lots': {'LOT1@6305_RAW': [f'2026-11-20-08-4{i}_{i}' for i in (1, 2, 3)]}}}}]}), encoding='utf-8')


class LabDraftTest(unittest.TestCase):
    def test_same_as_draft(self):
        """시험 기록 schema 3 = 시안 그대로(9절): 읽는법.txt 1 ~ 9절 = 시안 LAB_GUIDE, 요약.csv 열 = 시안 CSV_COLS, 결함 열 = 시안 DEF_COLS 등에서 pid(시안 정답) 빼고 끝에 raw(앱 = 원래 값)."""
        from param_manager import desktop_waferstack_lab as lab
        root = Path(__file__).resolve().parents[1]
        h = (root / 'docs' / 'design' / 'WaferStack_최종시안.html').read_text(encoding='utf-8')
        v = (root / 'frontend' / 'src' / 'wsf' / 'view.ts').read_text(encoding='utf-8')
        cols = lambda src, n: json.loads(re.search(rf"const {n}=(\[.*?\]);", src, re.S).group(1).replace("'", '"'))
        self.assertTrue(lab.GUIDE.startswith(re.search(r"const LAB_GUIDE=`(.*?)`;", h, re.S).group(1)))
        self.assertEqual(lab.CSV_COLS, cols(h, 'CSV_COLS'))
        self.assertEqual(lab.DEF_COLS, [c for c in cols(h, 'DEF_COLS') if c != 'pid'] + ['raw'])
        self.assertEqual(lab.EX_COLS, [c for c in cols(h, 'EX_COLS') if c != 'pid'] + ['raw'])
        self.assertEqual(lab.MATCH_COLS, [c for c in cols(h, 'MATCH_COLS') if c != 'pid_same'])
        self.assertEqual(cols(v, 'DEF_COLS'), lab.DEF_COLS[:-1])               # 화면이 만드는 결함 줄, raw = 엔진이 더함
        self.assertNotIn('·', lab.GUIDE + ''.join(lab.CSV_COLS))


class AdapterTest(unittest.TestCase):
    def setUp(self):
        from param_manager.desktop_ipc import Session
        from param_manager.desktop_tb500 import DesktopTb500, _CACHE
        from param_manager.desktop_waferstack import DesktopWaferStack
        import io
        _CACHE.clear()
        self.t = tempfile.TemporaryDirectory()
        self.addCleanup(self.t.cleanup)
        self.local = Path(self.t.name) / 'local'
        self.local.mkdir()
        self.lot = fake_lot(self.t.name)
        tb500_caches(self.local)
        cfg = Path(self.t.name) / 'config.json'
        cfg.write_text(json.dumps({'local_dir': str(self.local), 'save_dir': str(Path(self.t.name) / 'docs'), 'tb500_conder': str(self.lot.parent)}), encoding='utf-8')
        self.tb500 = DesktopTb500(cfg)
        self.out = io.BytesIO()
        self.s = Session(self.out)
        self.addCleanup(self.s.close)
        self.s.waferstack = DesktopWaferStack(FakeConfig(str(self.local)), self.tb500)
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

    def ipc_error(self, method, params):
        self.rid += 1
        self.s.handle(dict(version=1, id=self.rid, method=method, params=params))
        for worker in list(self.s.workers):
            worker.join(20)
        ev = [json.loads(x) for x in self.out.getvalue().splitlines()]
        return [e for e in ev if e['id'] == self.rid][-1]['event']

    TOOLS = {'RDL4': {w: 'AOI-K6' for w in ('W1', 'W2', 'W3')}, 'PIDS3': {w: 'AOI-21' for w in ('W1', 'W2', 'W3')}}

    def open_lot(self, path=None, tools=None, mem=None):
        """화면처럼: 폴더 넣기(ws_add) → Layer 마다 번호 폴더 → 읽기(ws_load)."""
        st = self.run_ipc('ws_add', {'path': str(path or self.lot)})
        f = {x['name']: x['id'] for x in st['folders'] if x['root'] == st['roots'][-1]['id']}
        self.use = {'RDL4': f['1. RDL4'], 'PIDS3': f['2. PIDS3']}
        return st, self.run_ipc('ws_load', {'use': self.use, 'tools': self.TOOLS if tools is None else tools, 'mem': mem})

    def reload(self, **kw):
        return self.run_ipc('ws_load', dict({'use': self.use, 'tools': self.TOOLS}, **kw))

    def test_add(self):
        """1 단계(시안): 넣은 폴더 = Lot 폴더(바로 아래 폴더마다 결과 폴더) 또는 결과 폴더 하나, Layer 근거, 자동 제외, Slot, TB500 스캔, 1 단계 기억."""
        st = self.run_ipc('ws_add', {'path': str(self.lot)})
        r = st['roots'][0]
        self.assertEqual((r['lot'], r['conder'], r['say'], r['p']), (True, True, 'Conder Scan 의 Lot 폴더', str(self.lot)))
        f = {x['name']: x for x in st['folders']}
        self.assertEqual(sorted(f), ['1. RDL4', '2. PIDS3', '2. PIDS3_재리뷰', '★ SPLIT'])
        self.assertEqual([(f[n]['ven'], f[n]['kind'], f[n]['kd'], f[n]['slots'], f[n]['auto'], f[n]['conf']) for n in ('1. RDL4', '2. PIDS3')],
                         [('KLA', 'review', 'kr', [1, 2, 3], 'RDL4', 'sure'), ('Camtek', 'review', 'cr', [1, 2, 3], 'PIDS3', 'sure')])
        self.assertEqual((f['★ SPLIT']['conf'], f['★ SPLIT']['ex'], f['2. PIDS3_재리뷰']['ev'][1]['tok']), ('ex', '★ 폴더 = 리뷰 대상 아님', '재리뷰'))
        self.assertEqual((f['1. RDL4']['def'], f['2. PIDS3']['def'], f['1. RDL4']['rel']), (4, 5, ['1. RDL4']))   # 리뷰 = 사진 수
        self.assertEqual((st['wid'], st['slotHow'], st['mem']), ({'1': 'W1', '2': 'W2', '3': 'W3'}, 'kla', None))
        sc = st['scans'][r['id']]
        self.assertEqual(([(x['vendor'], x['machine'], x['wids']) for x in sc['PIDS3']], [x['machine'] for x in sc['RDL4']], sc['RDL3']),
                         ([('Camtek', 'AOI-21', ['W1', 'W2', 'W3'])], ['AOI-K6'], []))
        # 같은 폴더 다시 넣기 = 다시 둘러봄(넣은 폴더 하나), 결과 폴더 하나 넣기(Conder Scan 밖) = 그 폴더 = 결과 폴더, 호기 조회 안 함
        import shutil
        one = Path(self.t.name) / 'elsewhere' / 'RDL4 6305'
        shutil.copytree(self.lot / '1. RDL4', one)
        st = self.run_ipc('ws_add', {'path': str(self.lot)})
        st = self.run_ipc('ws_add', {'path': str(one)})
        self.assertEqual([(x['lot'], x['conder'], x['say']) for x in st['roots']], [(True, True, 'Conder Scan 의 Lot 폴더'), (False, False, '리뷰 결과 폴더 (Conder Scan 밖)')])
        u = [x for x in st['folders'] if x['root'] == st['roots'][1]['id']][0]
        self.assertEqual((u['rel'], u['name'], [(e['lab'], e['to'], e['p']) for e in u['ev']], u['auto']),
                         ([], 'RDL4 6305', [('폴더 이름', 'RDL4', -1), ('공정번호', 'RDL4', -1)], 'RDL4'))
        self.assertNotIn(st['roots'][1]['id'], st['scans'])
        # 1 단계 기억 = 그 Lot 에(읽을 때), 같은 Lot 을 다시 넣으면 같이 옴. 빼기
        mem = {'A': {u['id']: 'RDL4'}, 'USE': {'RDL4': u['id']}, 'TOUCH': ['RDL4'], 'TOOLSET': {}}
        self.run_ipc('ws_load', {'use': {'RDL4': u['id']}, 'tools': {}, 'mem': mem})
        self.assertIsNone(self.run_ipc('ws_add', {'path': str(self.lot)})['mem'])          # 기억 = Lot 폴더만(쓰는 폴더가 든)
        f = {x['name']: x['id'] for x in st['folders']}
        self.run_ipc('ws_load', {'use': {'RDL4': f['1. RDL4'], 'PIDS3': f['2. PIDS3']}, 'tools': {}, 'mem': mem})
        self.assertEqual(self.run_ipc('ws_add', {'path': str(self.lot)})['mem'], mem)
        st = self.run_ipc('ws_drop', {'root': st['roots'][1]['id']})
        self.assertEqual((len(st['roots']), len(st['folders'])), (1, 4))
        for bad in [('ws_drop', {'root': 'nope'}), ('ws_add', {'path': str(self.lot / 'nope')}), ('ws_load', {'use': {'RDL4': 'nope'}}),
                    ('ws_load', {'use': {'XX': f['1. RDL4']}}), ('ws_load', {'use': {'RDL4': f['1. RDL4']}, 'tools': {'RDL4': {'W1': 3}}})]:
            self.assertEqual(self.ipc_error(*bad), 'error', bad)

    def test_keep_recover(self):
        """판정 설정(12-11 답 4): 사람이 저장하지 않으면 처음 설정. 저장 = 그 Lot 만. 저장도 저장 안 함도 안 하고 끝나면 다음에 되살릴지 물음."""
        from param_manager.desktop_waferstack import DesktopWaferStack
        import shutil
        pid = PID
        fix = {'pair': pid, 'kind': 'fix', 'picks': [[0, 0], [1, 1], [2, 2], [3, 4]]}
        self.open_lot()
        self.assertIsNone(self.run_ipc('ws_recover', {'act': 'get'})['recover'])
        self.run_ipc('ws_judge', {'cfg': {'cand': 10}})
        self.run_ipc('ws_apply', fix)
        # 갑자기 끝남(창 닫기 포함) = 새 엔진이 같은 로컬 기억을 봄
        self.s.waferstack = DesktopWaferStack(FakeConfig(str(self.local)), self.tb500)
        g = self.run_ipc('ws_recover', {'act': 'get'})['recover']
        self.assertEqual((g['name'], g['dirty']), ('LOT1', ['사진 매칭 후보 범위 300 → 10 µm', '수동 보정 1개 Layer 매칭']))
        o = self.run_ipc('ws_recover', {'act': 'load'})
        r = o['result']
        self.assertEqual((len(o['step1']['roots']), sorted(L['key'] for L in r['layers'])), (1, ['PIDS3', 'RDL4']))
        self.assertEqual((r['pairs'][0]['status'], r['pairs'][0]['id'], r['cfg']['cand'], r['keep']['loaded'], r['keep']['dirty'][0]),
                         ('conf', PID, 10.0, False, '사진 매칭 후보 범위 300 → 10 µm'))
        # [← 폴더 고치기] → 저장 안 함 = 연 때 설정(처음 설정), 되살리기 지움
        k = self.run_ipc('ws_keep', {'save': False})
        self.assertEqual((k['saved'], k['dirty'], k['result']['pairs'][0]['status'], k['result']['cfg']['cand']), (False, [], 'auto', 300.0))
        self.assertIsNone(self.run_ipc('ws_recover', {'act': 'get'})['recover'])
        self.assertEqual(self.reload()['pairs'][0]['status'], 'auto')
        # 저장 = 그 Lot 만: 다시 열면 저장한 설정 + 알림(loaded), 다른 Lot = 처음 설정
        self.run_ipc('ws_judge', {'cfg': {'cand': 10}})
        self.run_ipc('ws_apply', fix)
        self.assertEqual(self.run_ipc('ws_keep', {'save': True}), {'saved': True, 'dirty': []})
        self.assertIsNone(self.run_ipc('ws_recover', {'act': 'get'})['recover'])
        _, r = self.open_lot()
        self.assertEqual((r['pairs'][0]['status'], r['keep']['loaded'], r['keep']['dirty'], r['keep']['saved']), ('conf', True, [], True))
        touch(self.lot / '2. PIDS3' / 'W1' / 'R_TB500_LIVE_PI4_KXT-PIDS3_W1_2_2_1.000_1.000_New.jpg')
        self.run_ipc('ws_add', {'path': str(self.lot)})
        r = self.reload()
        self.assertEqual((r['pairs'][0]['picks'][0], r['keep']['loaded'], r['changed']), ([0, 1], True, ['PIDS3']))   # 새 사진이 앞에 들어와도 같은 사진(key)을 따라감
        other = Path(self.t.name) / 'conder' / 'LOT2 (KXT)'
        shutil.copytree(self.lot, other)
        self.run_ipc('ws_drop', {'root': self.run_ipc('ws_add', {'path': str(self.lot)})['roots'][0]['id']})
        _, r = self.open_lot(other)
        self.assertEqual((r['keep']['saved'], r['cfg'], r['name']), (False, {'cand': 300.0, 'judge': 50.0, 'chk': 300.0}, 'LOT2'))
        # 처음 설정으로 되돌려 저장 = 저장 지움
        self.run_ipc('ws_judge', {'cfg': {'cand': 10}})
        self.assertTrue(self.run_ipc('ws_keep', {'save': True})['saved'])
        self.run_ipc('ws_judge', {'cfg': {}, 'act': '되돌리기'})
        self.assertFalse(self.run_ipc('ws_keep', {'save': True})['saved'])
        # 저장한 Lot 에서 바꾸고 저장 안 함 = 저장한 설정 그대로
        self.open_lot()
        self.run_ipc('ws_judge', {'cfg': {'judge': 40}})
        self.assertEqual(self.run_ipc('ws_keep', {'save': False})['saved'], True)
        self.assertEqual(self.reload()['cfg']['judge'], 50.0)
        # 버리기
        self.run_ipc('ws_judge', {'cfg': {'judge': 40}})
        self.assertIsNotNone(self.run_ipc('ws_recover', {'act': 'get'})['recover'])
        self.assertIsNone(self.run_ipc('ws_recover', {'act': 'drop'})['recover'])
        self.assertIsNone(self.run_ipc('ws_recover', {'act': 'get'})['recover'])
        for bad in [('ws_keep', {'save': 1}), ('ws_recover', {'act': 'x'}), ('ws_judge', {'cfg': {}, 'act': 'x'}),
                    ('ws_plan', {'pair': pid, 'kind': 'x', 'picks': []})]:
            self.assertEqual(self.ipc_error(*bad), 'error', bad)

    def test_tools(self):
        """호기 = Wafer 마다(12-10 넷째 2, 7): 화면이 TB500 스캔으로 채워 보냄(같은 Wafer 두 번 = 최신 = 화면), 한 Layer 에 호기 둘 = Layer 매칭 둘, 캐시 받은 뒤 스캔 다시."""
        from test_tb500 import report
        from param_manager.desktop_tb500 import _CACHE
        tb500_caches(self.local, {'AOI-21_a.json': ('AOI-21', [report('TB500_PIDS3', 'S1', 'KXT', '26-Nov-21', '10:05:00', 3, ids=['W1', 'W2', 'W3'])]),
                                  'AOI-16_b.json': ('AOI-16', [report('TB500_PIDS3', 'S1', 'KXT', '26-Nov-22', '09:00:00', 1, ids=['W3'])])})
        _CACHE.clear()
        tools = {'RDL4': self.TOOLS['RDL4'], 'PIDS3': {'W1': 'AOI-21', 'W2': 'AOI-21', 'W3': 'AOI-16'}}
        st, r = self.open_lot(tools=tools)
        sc = st['scans'][st['roots'][0]['id']]['PIDS3']
        self.assertEqual(sorted((x['machine'], x['at'], x['wids']) for x in sc), [('AOI-16', '2026-11-22 09:00:00', ['W3']), ('AOI-21', '2026-11-21 10:05:00', ['W1', 'W2', 'W3'])])
        self.assertEqual([(p['id'], p['wafers']) for p in r['pairs']], [(PID, ['W1', 'W2']), ('RDL4|PIDS3|AOI-K6|AOI-16', ['W3'])])
        self.assertEqual(r['layers'][1]['has'], {'W1': 'AOI-21', 'W2': 'AOI-21', 'W3': 'AOI-16'})
        r = self.reload(tools={'RDL4': {}, 'PIDS3': {}})        # 모름 = 폴더 하나 = 호기 하나
        self.assertEqual([p['id'] for p in r['pairs']], ['RDL4|PIDS3||'])
        # 캐시를 새로 받은 뒤(tb500_cache_update) = 스캔 다시
        (self.local / '배치분석' / '누적' / 'AOI-16_b.json').unlink()
        _CACHE.clear()
        st = self.run_ipc('ws_rescan', {})
        self.assertEqual([x['machine'] for x in st['scans'][st['roots'][0]['id']]['PIDS3']], ['AOI-21'])
        # Conder Scan 밖 Lot 폴더도 폴더 이름(번호. Lot (S/M))으로 조회(12-11 시험판 피드백 8)
        import shutil
        other = Path(self.t.name) / 'elsewhere' / '49. LOT1 (KXT)'
        shutil.copytree(self.lot, other)
        st = self.run_ipc('ws_add', {'path': str(other)})
        r1 = st['roots'][1]
        self.assertEqual((r1['conder'], r1['say'], r1['tb']), (False, 'Lot 폴더 (Conder Scan 밖)', {'lot': 'LOT1', 'sm': 'KXT', 'how': 'folder'}))
        self.assertEqual(([x['machine'] for x in st['scans'][r1['id']]['PIDS3']], [x['machine'] for x in st['scans'][r1['id']]['RDL4']]), (['AOI-21'], ['AOI-K6']))
        st = self.run_ipc('ws_add', {'path': str(other / '2. PIDS3')})      # 결과 폴더 하나 = 위 폴더 이름
        self.assertEqual(st['roots'][2]['tb'], {'lot': 'LOT1', 'sm': 'KXT', 'how': 'parent'})
        # 이름으로 모름 = 사람이 넣은 Lot 이름(ws_lot): Lot (S/M), Lot 만 = Conder Scan 의 Lot 폴더 이름에서 S/M, 빈 글 = 지움
        odd = Path(self.t.name) / 'elsewhere' / 'copy'
        shutil.copytree(self.lot, odd)
        st = self.run_ipc('ws_add', {'path': str(odd)})
        r3 = st['roots'][3]
        self.assertEqual((r3['tb'], r3['id'] in st['scans']), (None, False))
        st = self.run_ipc('ws_lot', {'root': r3['id'], 'lot': ' LOT1 (KXT) '})
        self.assertEqual((st['roots'][3]['tb'], [x['machine'] for x in st['scans'][r3['id']]['PIDS3']]), ({'lot': 'LOT1', 'sm': 'KXT', 'how': 'user'}, ['AOI-21']))
        self.assertEqual(self.run_ipc('ws_lot', {'root': r3['id'], 'lot': 'LOT1'})['roots'][3]['tb'], {'lot': 'LOT1', 'sm': 'KXT', 'how': 'user'})
        self.assertEqual(self.run_ipc('ws_add', {'path': str(odd)})['roots'][3]['tb']['how'], 'user')   # 다시 넣어도 그대로
        st = self.run_ipc('ws_lot', {'root': r3['id'], 'lot': ''})
        self.assertEqual((st['roots'][3]['tb'], r3['id'] in st['scans']), (None, False))
        self.assertEqual(self.ipc_error('ws_lot', {'root': 'x', 'lot': 'LOT1'}), 'error')
        from param_manager.desktop_tb500 import lot_of_folder
        self.assertEqual([lot_of_folder(n) for n in ('49. TB500.INT052 (KXM)', 'A2417K(KXT)', '2. PIDS3 (재리뷰)', '1. RDL4', 'TB500.INT052')],
                         [('TB500.INT052', 'KXM'), ('A2417K', 'KXT'), None, None, None])

    def test_flow(self):
        st, r = self.open_lot()
        self.assertEqual([L['kind'] for L in r['layers']], ['kla', 'cam_rev'])
        self.assertEqual((r['conder'], r['slots'], r['slotHow'], r['name']), (True, {'W1': 1, 'W2': 2, 'W3': 3}, 'kla', 'LOT1'))
        self.assertEqual([L['pitchHow'] for L in r['layers']], ['장비 값', '다른 Layer'])   # Cam 리뷰 = KLA Die 크기를 빌림
        self.assertEqual(r['layers'][1]['pitch'], r['layers'][0]['pitch'])
        p = r['pairs'][0]
        self.assertEqual((p['id'], p['st'], r['order']), (PID, 'auto', ['W1', 'W2', 'W3']))
        self.assertEqual((r['layers'][1]['nx'], r['layers'][1]['nxw'], r['keep']), (0, {}, {'saved': False, 'dirty': [], 'loaded': False}))
        self.assertLess(math.dist(p['corr'], (-21.5, 26.25)), 1)
        self.assertEqual(r['res']['PIDS3']['st'].count('t'), 4)
        self.assertEqual(len(r['chains']), 4)
        rows = self.run_ipc('ws_layer', {'key': 'RDL4'})
        self.assertEqual((rows['total'], rows['raw'][:5]), (4, ['XINDEX', 'YINDEX', 'XREL', 'YREL', 'DEFECTID']))
        self.assertEqual(rows['raw'][5:], ['XSIZE', 'YSIZE', 'INTENSITY', 'CHANNELID', 'CLUSTERNUMBER', 'CLASSNUMBER'])   # 자세히 보기 열
        self.assertTrue(rows['rows'][0][6].endswith('.jpg'))                    # 사진 파일 이름(Status 저장 = 관통, 확인 필요 밖은 이름만, 6E)
        self.assertEqual(rows['rows'][0][9], 'AOI-K6')                           # 호기 = 화면이 보낸 것
        ph = self.run_ipc('ws_photo', {'layer': 'RDL4', 'i': 0})
        self.assertEqual(__import__('base64').b64decode(ph['data']), b'kla photo')
        j = self.run_ipc('ws_judge', {'cfg': {'cand': 10}})                     # 기본 값 10 µm 안 매칭 없음 → Die 전체 보정 초점 = 추천만, 수동 보정 필요
        p = j['pairs'][0]
        self.assertEqual((p['st'], p['status'], p['nQ'], j['cfg']['cand']), ('far', 'fix', 4, 10.0))
        self.assertEqual([(c['lo'], c['rec']) for c in p['cards']['fix']], [(0, 0), (1, 1), (2, 2), (3, 4)])
        self.assertEqual(j['res']['PIDS3']['st'], 'fffnf')                        # 수동 보정 전 후보 = 관통 수에서 뺌
        self.assertEqual(j['keep']['dirty'], ['사진 매칭 후보 범위 300 → 10 µm'])
        # 사진 매칭 창: 2개 이상, 두 곳, 기본 값 밖 1개(12-11)
        pid = PID
        pv = self.run_ipc('ws_plan', {'pair': pid, 'kind': 'fix', 'picks': [[0, 0], [1, 1]]})
        self.assertEqual((pv['mode'], pv['ok'], pv['un'], pv['t']), ('one', True, 2, 4))
        self.assertLess(math.dist(pv['corr'], (-21.5, 26.25)), 1)
        tie = self.run_ipc('ws_plan', {'pair': pid, 'kind': 'fix', 'picks': [[0, 0], [1, 0]]})   # 맞는 매칭 1 + 엉뚱한 매칭 1 = 두 곳 같은 수
        self.assertEqual((tie['mode'], tie['block'], sorted(tie['tie'])), ('tie', 'tie', [[0], [1]]))
        self.assertEqual(self.ipc_error('ws_apply', {'pair': pid, 'kind': 'fix', 'picks': [[0, 0], [1, 0]]}), 'error')
        few = self.run_ipc('ws_plan', {'pair': pid, 'kind': 'fix', 'picks': [[0, 0], [2, None]]})
        self.assertEqual((few['block'], few['ok']), ('few', False))
        self.assertEqual(self.ipc_error('ws_apply', {'pair': pid, 'kind': 'fix', 'picks': [[0, 0], [2, None]]}), 'error')   # 화면 단추가 잠겨도 엔진이 막음
        one = self.run_ipc('ws_apply', {'pair': pid, 'kind': 'fix', 'picks': [[0, 0], [1, None], [2, None], [3, None]]})   # 기준 사진을 모두 정함 = 매칭 1개로 보정
        p = one['pairs'][0]
        self.assertEqual((p['status'], p['text'], p['applied']), ('one', '수동 보정 (매칭 1개)', True))
        self.assertEqual(p['picks'], [[0, 0], [1, None], [2, None], [3, None]])
        a = self.run_ipc('ws_apply', {'pair': pid, 'kind': 'fix', 'picks': [[0, 0], [1, 1], [2, 2], [3, 4]]})
        self.assertEqual((a['pairs'][0]['status'], a['res']['PIDS3']['st'], a['res']['PIDS3']['x']['0']), ('conf', 'tttnt', {'y': True}))
        self.assertEqual(a['keep']['dirty'], ['사진 매칭 후보 범위 300 → 10 µm', '수동 보정 1개 Layer 매칭'])
        # 저장: 로컬 결과 폴더, 덮어쓰기 없음, 조각 이어 쓰기
        b64 = lambda t: __import__('base64').b64encode(t.encode()).decode()
        s1 = self.run_ipc('ws_save', {'name': 'LOT_Status', 'data': b64('<!DOCTYPE html><p>a')})
        self.run_ipc('ws_save', {'name': s1['stem'], 'data': b64('b</p>'), 'append': True})
        s2 = self.run_ipc('ws_save', {'name': 'LOT_Status', 'data': b64('<!DOCTYPE html>')})
        self.assertNotEqual(s1['path'], s2['path'])
        self.assertEqual(Path(s1['path']).read_text(), '<!DOCTYPE html><p>ab</p>')
        self.assertTrue(Path(s1['path']).is_relative_to(self.local))
        for kind, data in [('xlsx', b'PK\x03\x04x'), ('zip', b'PK\x03\x04z'), ('png', b'\x89PNG\r\n\x1a\np'), ('csv', '﻿a,b'.encode())]:   # Q4 저장
            s = self.run_ipc('ws_save', {'name': 'LOT_x', 'kind': kind, 'data': base64.b64encode(data).decode()})
            self.assertEqual((Path(s['path']).suffix, Path(s['path']).read_bytes()), ('.' + kind, data))
        self.assertTrue((self.local / 'Cache' / 'waferstack.json').is_file() or any(self.local.rglob('waferstack.json')))

    def lab_send(self, rec, parts=2):
        """화면처럼: 시험 기록 JSON 을 base64 조각으로(ws_lab_save data, append, done)."""
        raw = json.dumps(rec, ensure_ascii=False).encode('utf-8')
        n = -(-len(raw) // parts)
        for k in range(parts):
            r = self.run_ipc('ws_lab_save', {'data': base64.b64encode(raw[k * n:(k + 1) * n]).decode(), 'append': k > 0, 'done': k == parts - 1})
        return r

    def view_record(self, r, verdict=None):
        """화면 labRecord(시안) 꼴의 최소 기록: 결함 줄 = [layer, w, id], Layer 매칭 = id + 엔진이 채울 자리."""
        order = {w: k for k, w in enumerate(r['order'])}
        defects = []
        for L in r['layers']:
            rows = self.run_ipc('ws_layer', {'key': L['key']})['rows']
            seen = {}
            for q in rows:
                seen[q[0]] = seen.get(q[0], 0) + 1
                defects.append([ws.ORDER[L['key']], order[q[0]], seen[q[0]]])
        return dict(schema=3, kind='waferstack_lab', lot=r['lot'], name=r['name'], device='TB500', layers=[dict(i=ws.ORDER[L['key']], key=L['key']) for L in r['layers']],
                    def_cols=['layer', 'w', 'id'], defects=defects, ex_cols=None, excluded=None, match_cols=None,
                    pairs=[dict(id=p['id'], all=None, inCand=None, Q=None, verdict=verdict) for p in r['pairs']], log=None)

    def test_lab_record(self):
        """시험 결과지 schema 3(시안 labRecord): 화면 기록 + 엔진만 가진 값(사진 없어 뺀 결함, 같은 Die 매칭 전부, 원래 값, 맵, 한 일) → Lot JSON
        → 여러 Lot 모음 zip(JSON + 요약.csv + 결함.csv + 읽는법.txt), 로컬만, 덮어쓰기 없음."""
        import zipfile
        from param_manager import desktop_waferstack_lab as lab
        from param_manager import __version__
        k1 = [kdef(1, 0, 0, 5000.0, 30000.0, 23, photo=True), kdef(2, 1, 0, 9000.0, 12000.0, 23, photo=True), kdef(3, 0, 0, 7000.0, 31000.0, 23)]
        touch(self.lot / '1. RDL4' / 'W1' / 'W1', klarf_text('LOT1', 'W1', 1, k1, station='K1'))   # 3번 = 사진 없음 = 뺀 결함(Q5)
        pid = PID
        self.open_lot()
        self.run_ipc('ws_judge', {'cfg': {'judge': 40, 'cand': 10}})
        r = self.run_ipc('ws_apply', {'pair': pid, 'kind': 'fix', 'picks': [[0, 0], [1, 1]]})
        self.run_ipc('ws_verdict', {'pair': pid, 'v': '틀림', 'memo': '초점이 한 Die 어긋남'})
        rec0 = self.view_record(r, {'v': '틀림', 'memo': '초점이 한 Die 어긋남'})
        a = self.lab_send(rec0, parts=3)
        b = self.lab_send(rec0, parts=1)
        self.assertNotEqual(a['path'], b['path'])
        self.assertTrue(Path(a['path']).is_relative_to(self.local) and Path(a['folder']).name == 'Wafer Stack 시험')
        rec = json.loads(Path(a['path']).read_text(encoding='utf-8'))
        self.assertEqual((rec['kind'], rec['schema'], rec['app'], rec['guide'], list(rec)[:4]), ('waferstack_lab', 3, __version__, '읽는법.txt', ['schema', 'kind', 'saved_at', 'app']))
        self.assertEqual([e['act'] for e in rec['log']], ['읽기', '다시 계산', '수동 보정', '사람 판정'])
        self.assertEqual(rec['log'][0]['pairs'][0][0], pid)
        # 결함 줄 끝 = 원래 값(raw_cols 차례)
        self.assertEqual(rec['def_cols'], ['layer', 'w', 'id', 'raw'])
        self.assertEqual(rec['raw_cols']['RDL4'][:5], ['XINDEX', 'YINDEX', 'XREL', 'YREL', 'DEFECTID'])
        self.assertEqual([d[3][2:4] for d in rec['defects'][:2]], [[5000.0, 30000.0], [9000.0, 12000.0]])
        # 사진 없어 뺀 결함 = 엔진이 더함(장비가 적은 좌표 그대로, KLA)
        self.assertEqual(rec['ex_cols'], lab.EX_COLS)
        self.assertEqual(len(rec['excluded']), 1)
        x = dict(zip(lab.EX_COLS, rec['excluded'][0]))
        self.assertEqual((x['layer'], x['w'], x['raw_x'], x['raw_y'], x['raw_eq'], x['kla_x'], x['kla_y'], x['noPos'], x['flip'], x['file']),
                         (0, 0, 7000.0, 31000.0, 'KLA', 7000.0, 31000.0, False, False, ''))
        self.assertEqual((x['raw'][2:5], type(x['row'])), ([7000.0, 31000.0, 3], int))
        # Layer 매칭: 같은 Die 매칭 전부(KLA 기준 차이 = 화면과 같음), 후보, 사람 판정 시각 = 저장 시각
        p = rec['pairs'][0]
        self.assertEqual((rec['match_cols'], list(p)), (lab.MATCH_COLS, ['id', 'all', 'inCand', 'Q', 'verdict']))
        self.assertEqual(len(p['Q']), 4)
        close = [m for m in p['all'] if m[7] < 40]
        self.assertEqual(len(close), 4)
        for m in close:
            self.assertAlmostEqual(m[5], -21.5, delta=0.11)
            self.assertAlmostEqual(m[6], -26.25, delta=0.11)                   # 엔진 Camtek 차이 +26.25 = KLA 기준 -26.25
        self.assertEqual(p['inCand'], sum(1 for m in p['all'] if m[7] <= 10))
        self.assertEqual(p['verdict'], {'v': '틀림', 'memo': '초점이 한 Die 어긋남', 'at': rec['saved_at']})
        self.assertEqual((rec['layers'][0]['pitchHow'], sorted(rec['layers'][0]['maps'])), ('장비 값', ['W1', 'W2', 'W3']))
        # 모음 zip: 예전 판(schema 1) 기록 = 요약만, 깨진 JSON = 건너뜀
        (Path(a['folder']) / 'broken.json').write_text('{', encoding='utf-8')
        (Path(a['folder']) / 'old.json').write_text(json.dumps({'kind': 'waferstack_lab', 'schema': 1, 'name': 'OLD', 'pairs': [{'id': 'x', 'count': {'t': 1}}]}), encoding='utf-8')
        z = self.run_ipc('ws_lab_pack', {})
        self.assertEqual((z['lots'], z['skipped']), (3, ['broken.json']))
        with zipfile.ZipFile(z['path']) as f:
            names = f.namelist()
            summ, defs, guide = (f.read(n).decode('utf-8-sig') for n in ('요약.csv', '결함.csv', '읽는법.txt'))
        self.assertEqual(sum(n.endswith('.json') for n in names), 3)
        lines = summ.strip().splitlines()
        self.assertEqual(lines[0].split(','), lab.CSV_COLS)
        self.assertEqual(len(lines), 4)                                        # 머리 + Lot 2 개 x Layer 매칭 1 + 예전 판 1
        self.assertIn('틀림', summ)
        self.assertEqual(defs.splitlines()[0].split(','), ['파일', *lab.DEF_COLS])
        self.assertEqual(len(defs.strip().splitlines()), 1 + 2 * len(rec['defects']))
        self.assertEqual(guide, lab.GUIDE)
        self.assertNotIn('·', summ + defs + guide)
        # 다시 읽으면 기록, 판정 비움
        self.reload()
        self.assertEqual([e['act'] for e in self.s.waferstack.lab_log], ['읽기'])
        self.assertEqual(self.s.waferstack.verdicts, {})

    def test_lab_bad_requests(self):
        for method, params in [('ws_lab_save', {}), ('ws_verdict', {'pair': 'x', 'v': '맞음'}), ('ws_lab_pack', {})]:
            self.assertEqual(self.ipc_error(method, params), 'error', method)
        _, r = self.open_lot()
        for params in [{'pair': PID, 'v': '좋음'}, {'pair': 'nope', 'v': '맞음'}, {'pair': PID, 'v': '맞음', 'memo': 'x' * 2001}]:
            self.assertEqual(self.ipc_error('ws_verdict', params), 'error', params)
        b64 = lambda o: base64.b64encode(json.dumps(o).encode()).decode()
        good = self.view_record(r)
        for params in [{}, {'data': 'not base64!'}, {'data': b64(good), 'append': True}, {'data': b64(good), 'x': 1},           # 첫 조각 없이 이어 붙임, 모르는 값
                       {'data': b64(dict(good, schema=1))}, {'data': b64(dict(good, pairs=[{'id': 'nope'}]))},                     # 예전 판, 없는 Layer 매칭
                       {'data': b64(dict(good, defects=[[0, 0, 99]]))}, {'data': base64.b64encode(b'{').decode()}]:               # 없는 결함, 깨진 JSON
            self.assertEqual(self.ipc_error('ws_lab_save', params), 'error', params)
        self.assertEqual(self.ipc_error('ws_lab_pack', {}), 'error')            # 저장한 것이 없음

    def test_bad_requests(self):
        import json
        for method, params in [('ws_load', {}), ('ws_add', {'path': str(self.lot / 'nope')}), ('ws_drop', {'root': 'r1'}),
                               ('ws_photo', {'layer': 'RDL4', 'i': 0}), ('ws_save', {'name': 'x', 'data': 'PGh0bWw+'}), ('ws_save', {'name': 'x', 'kind': 'xlsx', 'data': 'PGh0bWw+'}),
                               ('ws_save', {'name': 'x', 'kind': 'exe', 'data': 'TVo='}),
                               ('ws_add', {'path': str(self.lot), 'extra': 1})]:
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



class ProfileSaveTest(unittest.TestCase):
    """디바이스 설정 = 처음 한 번만 저장, 같은 이름은 사람이 덮어쓰기를 골라야 바뀜(소유자 12-18)."""

    def test_save_once_then_overwrite(self):
        from param_manager import wafermap_profiles as wp
        with tempfile.TemporaryDirectory() as d:
            st = wp.ProfileStore(share_dir=os.path.join(d, 's'), local_dir=os.path.join(d, 'l'))
            first = dict(wp.builtin_tb500(), device='ABC', aliases=[])
            self.assertTrue(st.save_profile(first)['ok'])
            second = dict(first, pitchX=1000.0)
            r = st.save_profile(second)
            self.assertFalse(r['ok'])
            self.assertEqual(r['exists']['device'], 'ABC')
            self.assertNotEqual(st.get_profile('abc')['pitchX'], 1000.0)     # 묻지 않고는 안 바뀜
            self.assertTrue(st.save_profile(second, overwrite=True)['ok'])
            self.assertEqual(st.get_profile('ABC')['pitchX'], 1000.0)
            self.assertFalse(st.save_profile(dict(second, device='TB500'))['ok'])   # 내장 TB500 도 같은 규칙
            self.assertTrue(st.get_profile('TB500').get('builtin'))
            self.assertTrue(st.save_profile(dict(second, device='TB500'), overwrite=True)['ok'])
            self.assertEqual(st.get_profile('TB500')['pitchX'], 1000.0)


if __name__ == '__main__':
    unittest.main()
