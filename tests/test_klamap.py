"""KLA › Wafer Map: .001(KLARF 1.2) 읽기, 원본/리뷰 구분, 사진 판정, 저장 위치, 원본 무변경, 쓰기 코드 없음(가짜 자료)."""
import ast
import base64
import csv
import hashlib
import io
import os
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
sys.path.insert(0, str(ROOT / 'vendor'))
sys.path.insert(0, str(Path(__file__).resolve().parent))

from param_manager import klamap  # noqa: E402
from param_manager.desktop_klamap import DesktopKlaMap  # noqa: E402
from param_manager.desktop_open import DesktopOpen  # noqa: E402
import klarf_fixture  # noqa: E402

PNG = base64.b64encode(b'\x89PNG\r\n\x1a\n' + b'\0\0\0\rIHDR' + (4).to_bytes(4, 'big') * 2 + b'\x08\x06\0\0\0' + b'\0' * 20).decode()


def tree_hash(root):
    h = hashlib.sha256()
    for top, dirs, files in sorted(os.walk(root)):
        dirs.sort()
        for n in sorted(files):
            p = os.path.join(top, n)
            st = os.stat(p)
            h.update(f'{os.path.relpath(p, root)}|{st.st_size}|{st.st_mtime_ns}'.encode())
            h.update(Path(p).read_bytes())
    return h.hexdigest()


class Config:
    def __init__(self, local):
        self.local = local

    def local_state(self):
        return {'root': self.local}


class KlaMapTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.src = Path(self.tmp.name) / 'src'
        self.local = Path(self.tmp.name) / 'local'
        self.local.mkdir()
        self.fx = klarf_fixture.make_tree(self.src)
        self.before = tree_hash(self.src)
        DesktopKlaMap.roots.clear()
        self.km = DesktopKlaMap(Config(str(self.local)))

    def tearDown(self):
        DesktopKlaMap.roots.clear()
        self.tmp.cleanup()

    def test_parse_header_rows(self):
        k = klamap.parse(klamap.read_text(self.fx['a']))
        h = klamap.header(k)
        self.assertEqual((h['lot'], h['wafer'], h['slot'], h['orient'], h['mirrored'], h['diameter']), ('LOTA', 'LOTA-01', 1, 'DOWN', 'NO', 300))
        self.assertEqual(h['classes'][23], 'Re-passivation Defect')       # 이름 앞뒤 탭 없앰
        self.assertEqual(len(h['plan']), len(klarf_fixture.PLAN))
        self.assertEqual(len(k['defects']), 5)
        self.assertEqual(k['defects'][1]['IMAGELIST'], ['1', '1', '0'])    # 파일 글자 그대로(첫 수 포함)
        rows = klamap.rows(k, set(os.listdir(Path(self.fx['a']).parent)))
        self.assertEqual([r[-1] for r in rows], [1, 1, 0, 0, 0])           # 3번은 사진 이름은 있지만 폴더에 없음 = 회색
        self.assertEqual(rows[2][-2], 'LOTA-01_-1_1_23_3.jpg')
        # 좌표 식: X = XINDEX × DiePitchX + XREL − SampleCenterX
        x = k['defects'][1]
        self.assertAlmostEqual(float(x['X']), 1 * klarf_fixture.PX + 5000 - klarf_fixture.CX, places=1)
        with self.assertRaises(ValueError):
            klamap.parse('FileVersion 1 8;\nDefectRecordSpec 2 DEFECTID X;\nEndOfFile;')

    def test_kind_and_sniff(self):
        self.assertEqual(klamap.kind(self.fx['a'], 'LOTA-01'), 'org')
        self.assertEqual(klamap.kind(self.fx['review'], '00RVW105XYB5'), 'rev')
        self.assertEqual(klamap.kind(self.fx['dup'], 'LOTA-01'), 'unk')
        self.assertEqual(klamap.sniff(self.fx['old']), '1.8')
        self.assertEqual(klamap.sniff(self.fx['review']), '1.2')

    def test_scan_and_views(self):
        r = self.km.scan({'root': str(self.src)})
        ws = {(w['wafer'], w['kind']): w for w in r['wafers']}
        self.assertEqual(set(ws), {('LOTA-01', 'org'), ('LOTA-02', 'org'), ('LOTA-01', 'unk'), ('00RVW105XYB5', 'rev')})
        self.assertEqual(ws[('LOTA-01', 'org')]['n'], 5)
        self.assertEqual(ws[('LOTA-01', 'org')]['photos'], 2)
        self.assertEqual(ws[('00RVW105XYB5', 'rev')]['layer'], 'RDL3')
        self.assertEqual(len(r['bad']), 1)
        self.assertIn('1.8', r['bad'][0]['why'])
        # 같은 slot 1 = 먼저 찾은 원본이 앞(화면 카세트 A), 다른 파일은 뒤(중복)
        order = [w['wafer'] + w['kind'] for w in r['wafers'] if w['lot'] == 'LOTA']
        self.assertLess(order.index('LOTA-01org'), order.index('LOTA-01unk'))
        rev = ws[('00RVW105XYB5', 'rev')]
        v = self.km.wafer({'id': rev['id']})
        self.assertEqual(v['header']['orient'], 'UP')
        self.assertEqual(len(v['rows']), 12)
        raw = self.km.raw({'kind': 'wafer', 'id': rev['id']})
        self.assertTrue(raw['lines'][0].startswith('FileVersion 1 2'))
        bad = self.km.raw({'kind': 'bad', 'id': 0})
        self.assertEqual(bad['lines'][0], 'Record FileRecord')
        name = v['rows'][0][-2]
        ph = self.km.photo({'id': rev['id'], 'name': name})
        self.assertEqual(base64.b64decode(ph['data'])[:2], b'\xff\xd8')
        for wrong in ('..', '../x.jpg', 'Thumbs.db', '00RVW105XYB5', 'other.jpg'):
            with self.assertRaises(ValueError):
                self.km.photo({'id': rev['id'], 'name': wrong})
        self.assertEqual(tree_hash(self.src), self.before, '원본 폴더는 바뀌지 않음')

    def test_save_local_only(self):
        r = self.km.scan({'root': str(self.src)})
        a = next(w for w in r['wafers'] if w['wafer'] == 'LOTA-01' and w['kind'] == 'org')
        out = self.km.save({'name': 'LOTA_S1_LOTA-01', 'png': PNG, 'picks': [[a['id'], 0], [a['id'], 2]]})
        self.assertTrue(out['png'].startswith(str(self.local)))
        self.assertEqual(Path(out['png']).parent.name, 'KLA WaferMap')
        text = Path(out['csv']).read_text(encoding='utf-8-sig')
        rows = list(csv.reader(io.StringIO(text)))
        self.assertEqual(rows[0][:5], ['Lot', 'Slot', 'WaferID', '구분', '파일'])
        self.assertEqual([x[rows[0].index('DEFECTID')] for x in rows[1:]], ['1', '3'])
        self.assertEqual(rows[1][rows[0].index('IMAGELIST')], '1 1 0')
        self.assertEqual([x[-1] for x in rows[1:]], ['O', 'X'])          # 3번 = 사진 파일 없음
        again = self.km.save({'name': 'LOTA_S1_LOTA-01', 'png': PNG, 'picks': [[a['id'], 0]]})
        self.assertNotEqual(again['png'], out['png'])                     # 앞서 저장한 것을 덮어쓰지 않음
        for bad in ({'name': '../x', 'png': PNG, 'picks': []}, {'name': 'x', 'png': 'AAAA', 'picks': []},
                    {'name': 'x', 'png': PNG, 'picks': [[99, 0]]}, {'name': 'x', 'png': PNG, 'picks': [[a['id'], 99]]}):
            with self.assertRaises(ValueError):
                self.km.save(bad)
        # 결과 폴더를 원본 폴더 안으로 하면 거부(batchreport_store.local_root)
        inside = DesktopKlaMap(Config(str(self.src / 'org')))
        inside.scan({'root': str(self.src)})
        with self.assertRaises(ValueError):
            inside.save({'name': 'x', 'png': PNG, 'picks': []})
        self.assertEqual(tree_hash(self.src), self.before, '원본 폴더는 바뀌지 않음')

    def test_open_rules(self):
        cfg = Path(self.tmp.name) / 'cfg.json'
        cfg.write_text('{}', encoding='utf-8')
        op = DesktopOpen(cfg)
        folder = str(Path(self.fx['a']).parent)
        with self.assertRaises(ValueError):
            op.resolve(folder)                       # 아직 고른 폴더 아님
        self.km.scan({'root': str(self.src)})
        self.assertEqual(str(op.resolve(folder)), folder)                     # 폴더 = 탐색기
        self.assertEqual(str(op.resolve(self.fx['a'], reveal=True)), self.fx['a'])   # 파일 = 탐색기에서 선택만
        with self.assertRaises(ValueError):
            op.resolve(self.fx['a'])                 # 파일 내용 열기는 안 됨(.001)
        jpg = next(Path(folder).glob('*.jpg'))
        with self.assertRaises(ValueError):
            op.resolve(str(jpg))                     # 사진도 외부 프로그램으로 안 엶(화면 안 창만)
        with self.assertRaises(ValueError):
            op.resolve(str(self.src.parent))         # 고른 폴더 밖

    def test_no_write_code_in_reader(self):
        """klamap.py(원본을 읽는 쪽)에는 쓰기, 지우기, 옮기기 코드가 없다. desktop_klamap 의 쓰기는 save 하나."""
        bad_calls = {'write', 'write_text', 'write_bytes', 'unlink', 'remove', 'rename', 'replace', 'rmdir', 'rmtree', 'mkdir',
                     'makedirs', 'move', 'copy', 'copy2', 'copyfile', 'chmod', 'touch', 'truncate', 'symlink_to'}
        tree = ast.parse((ROOT / 'param_manager' / 'klamap.py').read_text(encoding='utf-8'))
        for n in ast.walk(tree):
            if isinstance(n, ast.Call):
                f = n.func
                name = f.attr if isinstance(f, ast.Attribute) else getattr(f, 'id', '')
                if name == 'open':
                    mode = n.args[1].value if len(n.args) > 1 and isinstance(n.args[1], ast.Constant) else 'r'
                    self.assertEqual(mode, 'rb', f'open 은 읽기만 (줄 {n.lineno})')
                elif name == 'writerow' or name == 'writer':
                    continue                         # csv 는 메모리(StringIO)에만
                else:
                    self.assertNotIn(name, bad_calls, f'쓰기 코드 (줄 {n.lineno})')
        adapter = ast.parse((ROOT / 'param_manager' / 'desktop_klamap.py').read_text(encoding='utf-8'))
        writers = []
        for fn in ast.walk(adapter):
            if isinstance(fn, ast.FunctionDef):
                for n in ast.walk(fn):
                    if isinstance(n, ast.Call) and isinstance(n.func, ast.Attribute) and n.func.attr in bad_calls:
                        writers.append(fn.name)
                    if isinstance(n, ast.Call) and getattr(n.func, 'id', '') == 'open':
                        self.assertEqual(n.args[1].value, 'rb')
        self.assertEqual(set(writers), {'save'})


if __name__ == '__main__':
    unittest.main()
