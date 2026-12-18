"""디바이스 프로파일(wafermap_profiles) 시험. 자료는 모두 가짜 숫자, 가짜 이름(ABC, XYZ)."""
import json
import os
import struct
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from param_manager import wafermap_profiles as wp  # noqa: E402


def store(d):
    return wp.ProfileStore(share_dir=os.path.join(d, 's'), local_dir=os.path.join(d, 'l'))


class ParseTest(unittest.TestCase):
    def test_clean_device_name(self):
        self.assertEqual(wp.clean_device_name(' AB/C: '), 'AB_C_')
        self.assertEqual(wp.clean_device_name('..'), '')
        self.assertEqual(wp.clean_device_name('a..b'), '')
        self.assertEqual(wp.clean_device_name(None), '')

    def test_dielut_dedup_sorted(self):
        xml = '<DieLutData Col="3" Row="1"/><DieLutData Row="0" Col="5"/><DieLutData Col="3" Row="1"/>'
        self.assertEqual(wp.parse_dielut_xml(xml), [[5, 0], [3, 1]])

    def test_w2t_center(self):
        # 표 = 웨이퍼 + (1000, 2000) 이동, 역변환한 웨이퍼 원점 = (-1000, -2000)
        txt = 'Wafer2Table_X= 1 0 1000\nWafer2Table_Y= 0 1 2000\n'
        self.assertEqual(wp._parse_w2t(txt), (-1000.0, -2000.0))
        self.assertIsNone(wp._parse_w2t('Wafer2Table_X= 1 0 0\nWafer2Table_Y= 0 1 0\n'))   # 정렬 전 항등
        self.assertIsNone(wp._parse_w2t('Wafer2Table_X= 1 0\n'))

    def test_dieloc_records(self):
        rec = b''.join(struct.pack('<8xdd', x, y) + bytes(128 - 24) for x, y in ((1.5, 2.5), (3.0, 4.0)))
        self.assertEqual(wp._parse_dieloc(rec), [(1.5, 2.5), (3.0, 4.0)])
        self.assertEqual(wp._parse_dieloc(rec[:-1]), [])   # 크기가 맞지 않으면 버림


class StoreTest(unittest.TestCase):
    def test_match_for_lot(self):
        with tempfile.TemporaryDirectory() as d:
            st = store(d)
            st.save_profile(dict(wp.builtin_tb500(), device='ABC', aliases=['XYZ'], pitchX=5000.0, pitchY=6000.0))
            self.assertEqual(st.match_for_lot('L1', [{'folder': 'r_ABC_x'}])['device'], 'ABC')
            self.assertEqual(st.match_for_lot('L1', [{'device': 'xyz'}])['device'], 'ABC')     # 다른 이름
            self.assertEqual(st.match_for_lot('ABCD1', [])['device'], 'TB500')                # 이름 일부만 = 아님
            self.assertIsNone(st.match_for_lot('ABCD1', [], fallback_tb500=False))
            self.assertEqual(st.match_for_lot('r_ABC', [], selected_device='TB500')['device'], 'TB500')

    def test_share_newer_wins_and_delete(self):
        with tempfile.TemporaryDirectory() as d:
            st = store(d)
            self.assertTrue(st.save_profile(dict(wp.builtin_tb500(), device='ABC', aliases=[]))['ok'])
            sp = os.path.join(d, 's', 'ABC.json')
            obj = json.loads(Path(sp).read_text(encoding='utf-8'))
            obj.update(pitchX=1234.0, updatedAt='2999-01-01 00:00:00')
            Path(sp).write_text(json.dumps(obj), encoding='utf-8')
            self.assertEqual(st.get_profile('ABC')['pitchX'], 1234.0)
            self.assertEqual(len(st.delete_profile('ABC')['removed']), 2)
            self.assertIsNone(st.get_profile('ABC'))
            with self.assertRaises(ValueError):
                st.delete_profile('TB500')      # 내장은 못 지움
            self.assertTrue(st.get_profile('TB500')['builtin'])

    def test_bad_pitch_refused(self):
        with tempfile.TemporaryDirectory() as d:
            with self.assertRaises(ValueError):
                store(d).save_profile(dict(wp.builtin_tb500(), device='ABC', pitchX=0))


if __name__ == '__main__':
    unittest.main()
