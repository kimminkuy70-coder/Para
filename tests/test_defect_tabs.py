"""Defect 분석 하위 탭(소유자 2026-12-04): 이전 화면(rev6) 탭을 뺐다. 앱 안에서 rev6 화면을 띄우던 코드(DefectHost.ts, para-skin, 빌드의 *.run.js)도 없다.
rev6 HTML 파일은 남긴다: 두 탭이 계산 함수를 빌드 때 거기서 뽑아 쓴다(frontend/rev6core.mjs). 화면 보안 정책은 그대로(img-src 에 blob: = Color 사진)."""
import re
import unittest
from pathlib import Path

FE = Path(__file__).resolve().parents[1] / 'frontend'


class DefectTabsTest(unittest.TestCase):
    def test_rev6_screen_gone(self):
        tsx = (FE / 'src/DefectAnalysis.tsx').read_text(encoding='utf-8')
        for gone in ('<iframe', 'mountDefect', '이전 화면 (rev6)', 'DefectHost'):
            self.assertNotIn(gone, tsx)
        self.assertIn('<CamtekDefectClass/>', tsx)
        self.assertFalse((FE / 'src/DefectHost.ts').exists())
        self.assertFalse(list((FE / 'dist/defect').glob('*.run.js')))
        self.assertFalse(list((FE / 'public/defect').glob('para-skin.*')))
        self.assertNotIn('defectRun', (FE / 'vite.config.ts').read_text(encoding='utf-8'))
        self.assertTrue((FE / 'public/defect/AOI_Contrast_Wizard_rev6.html').exists())   # rev6core 가 읽음

    def test_csp_unchanged_except_blob_images(self):
        for p in (FE / 'index.html', FE / 'dist/index.html'):
            csp = re.search(r'Content-Security-Policy" content="([^"]+)"', p.read_text(encoding='utf-8')).group(1)
            d = dict(x.strip().split(' ', 1) for x in csp.split(';') if x.strip())
            self.assertEqual(d['script-src'], "'self'", p)
            self.assertEqual(d['img-src'], "'self' data: blob:", p)
            self.assertEqual(d['connect-src'], "'self'", p)
            self.assertNotIn('unsafe-eval', csp)


if __name__ == '__main__':
    unittest.main()
