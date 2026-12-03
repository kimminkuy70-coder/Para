"""CAMTEK › Defect 분석 › Defect Map(새 Wafer Map 화면): 저장(cwm_save) = 로컬 결과 폴더만, 덮어쓰기 없음, 잘못된 값 거부.
폴더 읽기는 defect_fs 읽기 전용 통로(test_defect_fs.py), 계산은 rev6 HTML 함수(빌드 때 frontend/rev6core.mjs), 화면 = tools/test_desktop_ui.mjs."""
import base64
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
sys.path.insert(0, str(ROOT / 'vendor'))

from param_manager import defect_fs, desktop_ipc  # noqa: E402
from param_manager.desktop_camtekmap import DesktopCamtekMap  # noqa: E402

PNG = base64.b64encode(b'\x89PNG\r\n\x1a\n' + b'\0\0\0\rIHDR' + (4).to_bytes(4, 'big') * 2 + b'\x08\x06\0\0\0' + b'\0' * 20).decode()


class Config:
    def __init__(self, local):
        self.local = local

    def local_state(self):
        return {'root': self.local}


class CamtekMapSaveTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.local = Path(self.tmp.name) / 'local'
        self.local.mkdir()
        self.cm = DesktopCamtekMap(Config(str(self.local)))

    def tearDown(self):
        self.tmp.cleanup()

    def test_png_then_csv_chunks(self):
        r = self.cm.save({'name': 'LOT_A_wafer1장', 'kind': 'png', 'data': PNG})
        self.assertEqual(Path(r['png']), self.local / 'CAMTEK WaferMap' / 'LOT_A_wafer1장_map.png')
        self.cm.save({'name': r['stem'], 'kind': 'csv', 'data': '\ufeffa,b\r\n'})
        c = self.cm.save({'name': r['stem'], 'kind': 'csv', 'data': '1,2\r\n', 'append': True})
        self.assertEqual(Path(c['csv']).read_bytes().decode('utf-8-sig'), 'a,b\r\n1,2\r\n')
        # 같은 이름으로 다시 저장 = 새 이름(앞서 저장한 것을 덮어쓰지 않음), csv 첫 조각도 있는 파일이면 거부
        again = self.cm.save({'name': 'LOT_A_wafer1장', 'kind': 'png', 'data': PNG})
        self.assertEqual(again['stem'], 'LOT_A_wafer1장_2')
        with self.assertRaises(FileExistsError):
            self.cm.save({'name': r['stem'], 'kind': 'csv', 'data': 'x'})

    def test_bad_input(self):
        for bad in ({'name': '../x', 'kind': 'png', 'data': PNG}, {'name': 'x', 'kind': 'png', 'data': 'AAAA'},
                    {'name': 'x', 'kind': 'png', 'data': '%%%'}, {'name': 'x', 'kind': 'exe', 'data': PNG},
                    {'name': 'x', 'kind': 'png', 'data': PNG, 'path': 'C:/'}, {'name': 'x', 'kind': 'csv', 'data': 'a', 'append': 'yes'},
                    {'name': 'none', 'kind': 'csv', 'data': 'a'}, {'name': 'x', 'kind': 'csv', 'data': 'a' * 1_000_001}):
            with self.assertRaises(ValueError, msg=str(bad)[:80]):
                self.cm.save(bad)
        self.assertEqual(list(self.local.rglob('*.csv')), [])

    def test_defect_class_file_chunks(self):
        # Defect 분류 최종 목록: 첫 조각 = 새 파일(zip 머리 확인), 다음 = 덧붙임, 같은 이름 = name_2(덮어쓰기 없음)
        b64 = lambda b: base64.b64encode(b).decode()
        r = self.cm.save_file({'name': '최종목록_1', 'kind': 'xlsx', 'data': b64(b'PK\x03\x04abc')})
        self.cm.save_file({'name': r['stem'], 'kind': 'xlsx', 'data': b64(b'def'), 'append': True})
        self.assertEqual(Path(r['path']), self.local / 'CAMTEK Defect분류' / '최종목록_1.xlsx')
        self.assertEqual(Path(r['path']).read_bytes(), b'PK\x03\x04abcdef')
        self.assertEqual(self.cm.save_file({'name': '최종목록_1', 'kind': 'xlsx', 'data': b64(b'PK\x03\x04')})['stem'], '최종목록_1_2')
        z = self.cm.save_file({'name': '사진', 'kind': 'zip', 'data': b64(b'PK\x03\x04')})
        self.assertTrue(z['path'].endswith('사진.zip'))
        for bad in ({'name': 'x', 'kind': 'xlsx', 'data': b64(b'MZ')}, {'name': '../x', 'kind': 'zip', 'data': b64(b'PK\x03\x04')},
                    {'name': 'x', 'kind': 'exe', 'data': b64(b'PK\x03\x04')}, {'name': 'none', 'kind': 'zip', 'data': b64(b'x'), 'append': True},
                    {'name': 'x', 'kind': 'zip', 'data': '%%%'}, {'name': 'x', 'kind': 'zip', 'data': 'A' * 3_000_004}):
            with self.assertRaises(ValueError, msg=str(bad)[:80]):
                self.cm.save_file(bad)

    def test_wafer_map_pick_file(self):
        # Defect Map ☑ 목록 엑셀, 사진 zip(cwm_save kind xlsx, zip) = CAMTEK WaferMap 폴더, Defect 분류와 같은 규칙
        b64 = lambda b: base64.b64encode(b).decode()
        r = self.cm.save({'name': 'LOT_A_defect2개', 'kind': 'xlsx', 'data': b64(b'PK\x03\x04ab')})
        self.cm.save({'name': r['stem'], 'kind': 'xlsx', 'data': b64(b'cd'), 'append': True})
        self.assertEqual(Path(r['path']), self.local / 'CAMTEK WaferMap' / 'LOT_A_defect2개.xlsx')
        self.assertEqual(Path(r['path']).read_bytes(), b'PK\x03\x04abcd')
        self.assertEqual(self.cm.save({'name': 'LOT_A_defect2개', 'kind': 'xlsx', 'data': b64(b'PK\x03\x04')})['stem'], 'LOT_A_defect2개_2')
        with self.assertRaises(ValueError):
            self.cm.save({'name': 'x', 'kind': 'zip', 'data': b64(b'MZ')})
        self.assertFalse((self.local / 'CAMTEK Defect분류').exists())

    def test_result_folder_must_be_local(self):
        with self.assertRaises(ValueError):
            DesktopCamtekMap(Config('//server/share/local')).save({'name': 'x', 'kind': 'png', 'data': PNG})

    def test_ipc_and_scan_order_time(self):
        self.assertIn('cwm_save', desktop_ipc.METHODS)
        st = defect_fs.stat(self.local)          # 반복 스캔 순서 = 폴더 생성 날짜(ctime, Windows = 만든 시각)
        self.assertIsInstance(st['ctime'], int)
        self.assertGreater(st['ctime'], 0)


if __name__ == '__main__':
    unittest.main()
