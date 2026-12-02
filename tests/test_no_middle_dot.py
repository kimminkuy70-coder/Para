"""보이는 글에 중간점을 쓰지 않는다(소유자 2026-12-02 "앞으로도 중간점은 절대 쓰지 마").

화면, 알림, 도움말, 결과 HTML, 엑셀에 나가는 글(프로그램 소스의 문자열과 화면 글)만 본다. 주석과 docstring 은 보지 않는다.
예외 하나 = 레시피 이름 구분 기호(`Job` 과 `Recipe(s)` 사이, 레시피를 찾는 이름표라 그대로, 소유자 12-02).
고치기: python3 tools/middle_dot.py --fix <파일> / node tools/middle_dot.cjs --fix <파일> (띄어 쓴 것 = 쉼표, 붙어 쓴 것 = 하이픈).
"""
import shutil
import subprocess
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
FE = ROOT / 'frontend'
PY = sorted((ROOT / 'param_manager').glob('*.py')) + [ROOT / 'Camtek_AOI_manager.pyw', ROOT / 'tools/build_install.py']
JS = (sorted((FE / 'src').glob('*.ts')) + sorted((FE / 'src').glob('*.tsx'))
      + [FE / 'public/defect/para-skin.js', FE / 'public/defect/AOI_Contrast_Wizard_rev6.html', FE / 'index.html'])


class NoMiddleDotTest(unittest.TestCase):
    def test_python_strings(self):
        r = subprocess.run([sys.executable, str(ROOT / 'tools/middle_dot.py'), *map(str, PY)], capture_output=True, text=True, encoding='utf-8')
        self.assertEqual(r.returncode, 0, r.stdout[-3000:] + r.stderr[-1000:])

    @unittest.skipUnless(shutil.which('node') and (FE / 'node_modules/typescript').is_dir(), 'node 또는 frontend/node_modules/typescript 없음')
    def test_frontend_strings(self):
        r = subprocess.run(['node', str(ROOT / 'tools/middle_dot.cjs'), *map(str, JS)], capture_output=True, text=True, encoding='utf-8')
        self.assertEqual(r.returncode, 0, r.stdout[-3000:] + r.stderr[-1000:])


if __name__ == '__main__':
    unittest.main()
