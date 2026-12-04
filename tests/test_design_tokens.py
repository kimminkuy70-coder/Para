"""디자인 토큰 값 일치(작업 3, 소유자 2026-12-02 '가볍게').

같은 팔레트가 두 곳에 이름을 달리해 복사돼 있다: 앱 styles.css(:root), 저장 결과 HTML report_theme.py(body.app-rpt).
(12-04 이전 화면(rev6)을 빼면서 para-skin.css 는 없앰.) 한 곳만 고치면 어긋나므로, 두 곳의 색 변수가 DESIGN.md 머리말 값과 같은지 본다.
색을 일부러 바꿀 때는 DESIGN.md 와 두 파일을 같이 고치고, 새 변수를 만들면 아래 대응표에 더한다.
"""
import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

# 다른 이름의 변수 → DESIGN.md 토큰 이름(값으로 짝지음)
REPORT = {  # report_theme.py 결과 HTML
    '--ink': 'grey-900', '--soft': 'grey-600', '--faint': 'grey-400', '--line': 'grey-200', '--line2': 'grey-100', '--bg': 'grey-100',
    '--paper': 'white', '--navy': 'slate-800', '--teal': 'emerald-800', '--amber': 'amber-800', '--rust': 'red-700', '--slate': 'grey-600',
    '--lime': 'emerald-500', '--acc2': 'emerald-600', '--blue': 'slate-700', '--band': 'grey-50', '--navy-bg': 'slate-50',
    '--teal-bg': 'emerald-50', '--amber-bg': 'amber-50', '--rust-bg': 'red-50', '--slate-bg': 'grey-50',
}
SHADOW = ('--sh1', '--sh2', '--sh3')   # 그림자는 색 토큰이 아니라 대응표 밖


def design_tokens():
    head = re.match(r'---\n(.*?)\n---', (ROOT / 'DESIGN.md').read_text(encoding='utf-8'), re.S).group(1)
    tok = dict(re.findall(r'^\s{2}([a-z0-9-]+):\s+"(#[0-9a-fA-F]{6}|rgba\([^)]*\))"', head, re.M))
    tok['white'] = tok.get('white', '#ffffff')
    return {k: v.lower() for k, v in tok.items()}


def norm(v):
    v = v.strip().lower()
    return '#ffffff' if v == '#fff' else v


def block_vars(text):
    return {k: norm(v) for k, v in re.findall(r'(--[a-z0-9-]+):([^;}]+)', text)}


class DesignTokenTest(unittest.TestCase):
    def setUp(self):
        self.tok = design_tokens()
        self.assertIn('emerald-500', self.tok)
        self.assertIn('fill-hover', self.tok)

    def check(self, where, got, table, skip=()):
        for name, val in got.items():
            if name in skip:
                continue
            self.assertIn(name, table, f'{where}: 새 변수 {name} — 이 시험의 대응표에 넣을 것')
            self.assertEqual(val, self.tok[table[name]], f'{where}: {name} 는 DESIGN.md {table[name]} 와 같아야 함')
        for name in table:
            self.assertIn(name, got, f'{where}: {name} 가 없음')

    def test_app_palette(self):
        css = (ROOT / 'frontend/src/styles.css').read_text(encoding='utf-8')
        i = css.index(':root{')
        got = {k: norm(v) for k, v in re.findall(r'--([a-z0-9-]+):(#[0-9a-fA-F]{3,6})\b', css[i:css.index('}', i)])}
        for name, val in self.tok.items():
            if val.startswith('#') and name != 'white':
                self.assertEqual(got.get(name), val, f'styles.css --{name} 는 DESIGN.md 와 같아야 함')

    def test_report_theme(self):
        src = (ROOT / 'param_manager/report_theme.py').read_text(encoding='utf-8')
        body = re.search(r'body\.app-rpt\{([^}]*)\}', src).group(1)
        self.check('report_theme.py 결과 HTML', block_vars(body), REPORT, skip=SHADOW)


if __name__ == '__main__':
    unittest.main()
