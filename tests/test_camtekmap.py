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
