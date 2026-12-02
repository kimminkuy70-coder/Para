"""디자인 토큰 값 일치(작업 3, 소유자 2026-12-02 '가볍게').

같은 팔레트가 세 곳에 이름을 달리해 복사돼 있다: 앱 styles.css(:root), Defect 칸 para-skin.css(밝은 테마 body.pskin),
저장 결과 HTML report_theme.py(body.app-rpt). 한 곳만 고치면 어긋나므로, 세 곳의 색 변수가 DESIGN.md 머리말 값과 같은지 본다.
색을 일부러 바꿀 때는 DESIGN.md 와 세 파일을 같이 고치고, 새 변수를 만들면 아래 대응표에 더한다.
"""
import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

# 다른 이름의 변수 → DESIGN.md 토큰 이름(값으로 짝지음)
SKIN = {  # para-skin.css 밝은 테마
    '--bg': 'grey-100', '--panel': 'white', '--ink': 'grey-900', '--sub': 'grey-600', '--line': 'grey-200', '--navy': 'slate-800',
    '--acc': 'emerald-500', '--chip': 'grey-100', '--okbg': 'emerald-50', '--ok': 'emerald-800', '--warnbg': 'amber-50', '--warn': 'amber-800',
    '--errbg': 'red-50', '--err': 'red-700', '--pri': 'emerald-500', '--pri2': 'emerald-600', '--onpri': 'on-emerald', '--hov': 'fill-hover',
    '--th': 'grey-50', '--thk': 'grey-700', '--hl': 'grey-50', '--sel': 'emerald-50', '--chipon': 'emerald-50', '--dot': 'grey-100',
    '--faint': 'grey-400', '--band': 'grey-50', '--lbl': 'grey-600', '--bd2': 'grey-300', '--btn2': 'fill', '--slate50': 'slate-50',
    '--emerald700': 'emerald-700', '--slate900': 'slate-900',
}
STATE = {'--keep': 'emerald-500', '--new': 'amber-500', '--gone': 'red-600'}   # Defect 상태 색(소유자 12-01 결정 ⑳)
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

    def test_defect_skin(self):
        css = (ROOT / 'frontend/public/defect/para-skin.css').read_text(encoding='utf-8')
        light = re.search(r':root:not\(\[data-theme="dark"\]\) body\.pskin\{([^}]*)\}', css).group(1)
        self.check('para-skin.css 밝은 테마', block_vars(light), SKIN)
        state = re.search(r':root\{(--keep[^}]*)\}', css).group(1)
        self.check('para-skin.css 상태 색', block_vars(state), STATE)

    def test_report_theme(self):
        src = (ROOT / 'param_manager/report_theme.py').read_text(encoding='utf-8')
        body = re.search(r'body\.app-rpt\{([^}]*)\}', src).group(1)
        self.check('report_theme.py 결과 HTML', block_vars(body), REPORT, skip=SHADOW)

    def test_dist_matches_skin(self):
        a = (ROOT / 'frontend/public/defect/para-skin.css').read_bytes()
        self.assertEqual(a, (ROOT / 'frontend/dist/defect/para-skin.css').read_bytes(), 'para-skin.css 를 고치면 npm run build 로 dist 도')


if __name__ == '__main__':
    unittest.main()
