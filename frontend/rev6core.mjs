// Camtek Wafer Map(CAMTEK › Defect 분석 › Defect Map, 2026-12-03~): rev6 HTML 의 계산 함수를 빌드 때 뽑아 새 화면(src/CamtekWaferMap.tsx)이 import 한다.
// 계산 원본은 하나(rev6 HTML) — [Defect 분류] 탭(rev6 그대로)과 새 Defect Map 이 같은 계산을 쓴다. 손으로 옮기지 않는다(어긋남 방지).
// 방법: rev6 <script> 를 구문 분석 → EXPORTS 에서 시작해 참조하는 최상위 선언(function, const, let)만 모아(원래 순서) ES 모듈로.
// 화면 상태(S, $, BUSY …)를 쓰는 선언이 딸려 오면 빌드를 멈춘다(FORBID) — 그런 함수는 새 화면이 따로 만든다.
import {readFileSync} from 'node:fs';
import {parseAst} from 'vite';

export const REV6 = new URL('./public/defect/AOI_Contrast_Wizard_rev6.html', import.meta.url);
export const EXPORTS = ['planUnits', 'applyUnit', 'buildScan', 'natCmp', 'lower', 'cleanName', 'CA_RE',
  'mapFrame', 'mapDie', 'toMap', 'flatTag', 'parseDieLutXml', 'WAFER_R', 'DIE_DEF_ALPHA', 'dieTxt', 'dieEq',
  'linkColor', 'colorWhy', 'CTOL', 'geoHit', 'geoWhy', 'geoPix', 'cgCropSize', 'hitW', 'hitH', 'cgDefHalf', 'cgDefBox', 'boxK',
  'sizePix', 'um2', 'rvText', 'codeName', 'zoneLbl', 'rcpName', 'DEFECT_DESC',
  'matchBySlot', 'buildVenn', 'VENN_SHAPES', 'inEll', 'exv', 'fv', 'inR',
  'rvInfo', 'rawNum', 'ST5', 'xlCols', 'xlJpeg', 'cropPng', 'xlsxBlob', 'zipStore'];
const FORBID = new Set(['S', '$', '$$', 'BUSY', 'PARA', 'C5', 'PW', 'LS', 'UM', 'GLC']);

export function rev6Core(html = readFileSync(REV6, 'utf8')) {
  const src = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]).join('\n;\n');
  const ast = parseAst(src), decl = new Map();
  for (const n of ast.body) {
    if (n.type === 'FunctionDeclaration' || n.type === 'ClassDeclaration') decl.set(n.id.name, n);
    else if (n.type === 'VariableDeclaration') for (const d of n.declarations) if (d.id.type === 'Identifier') decl.set(d.id.name, n);
  }
  // 이름만 본다(지역 변수가 최상위 이름과 같으면 더 가져옴 — 빠지는 일은 없음)
  const refs = node => {
    const out = new Set(), walk = x => {
      if (!x || typeof x !== 'object') return;
      if (Array.isArray(x)) { x.forEach(walk); return; }
      if (x.type === 'Identifier') out.add(x.name);
      for (const k in x) if (k !== 'type' && k !== 'start' && k !== 'end') walk(x[k]);
    };
    walk(node); return out;
  };
  const need = new Set(), stack = [...EXPORTS];
  while (stack.length) {
    const k = stack.pop(); if (need.has(k)) continue;
    const n = decl.get(k); if (!n) throw new Error(`rev6core: rev6 HTML 에 '${k}' 선언이 없음`);
    if (FORBID.has(k)) throw new Error(`rev6core: 화면 상태 '${k}' 가 딸려 옴 — 그 함수는 새 화면에서 따로 만들 것`);
    need.add(k);
    for (const r of refs(n)) if (decl.has(r) && !need.has(r)) stack.push(r);
  }
  const nodes = [...new Set([...need].map(k => decl.get(k)))].sort((a, b) => a.start - b.start);
  return `// 자동 생성(frontend/rev6core.mjs) — 원본 = frontend/public/defect/AOI_Contrast_Wizard_rev6.html. 고치지 말 것\n`
    + nodes.map(n => src.slice(n.start, n.end)).join('\n') + `\nexport {${EXPORTS.join(', ')}};\n`;
}

/** vite 플러그인: import ... from 'virtual:rev6core' */
export function rev6CorePlugin() {
  const id = 'virtual:rev6core', rid = '\0' + id;
  return {
    name: 'para-rev6core',
    resolveId: s => (s === id ? rid : null),
    load(s) { if (s !== rid) return null; this.addWatchFile(REV6.pathname); return rev6Core(); },
  };
}
