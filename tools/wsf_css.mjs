// Wafer Stack 시험판: 최종 시안 CSS → 앱 CSS(frontend/src/wsf/wsf.css). 시안 <style> 을 .wsf 안으로 가둠(다른 탭에 안 번짐).
// 규칙: :root, html, body = .wsf(새 창의 body 도 class wsf), main = .wsm(앱 main 안에 있음, 여백은 앱 것), 그 밖 선택자 앞에 .wsf, @keyframes 이름 앞에 wsf-.
// 시안 CSS 를 고치면 다시: node tools/wsf_css.mjs
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const require = createRequire(path.join(root, 'frontend', 'package.json'));
const postcss = require('postcss');

const html = fs.readFileSync(path.join(root, 'docs/design/WaferStack_최종시안.html'), 'utf8');
const css = html.slice(html.indexOf('<style>') + 7, html.indexOf('</style>'));
const ast = postcss.parse(css);
const frames = new Set();
ast.walkAtRules('keyframes', r => { frames.add(r.params); r.params = 'wsf-' + r.params; });
ast.walkAtRules('font-face', r => r.remove());        // 앱이 Pretendard 를 이미 씀
const one = s => {
  s = s.trim();
  if (/^(:root|html|body)$/.test(s)) return '.wsf';
  if (/^body[.:[]/.test(s)) return '.wsf' + s.slice(4);
  if (/^body\s/.test(s)) return '.wsf ' + s.slice(5);
  if (/^main\b/.test(s)) return '.wsf .wsm' + s.slice(4);
  if (s === '*') return '.wsf, .wsf *';
  return '.wsf ' + s;
};
ast.walkRules(r => {
  if (r.parent.type === 'atrule' && r.parent.name === 'keyframes') return;
  r.selectors = r.selectors.map(one);
});
ast.walkDecls(/^animation(-name)?$/, d => {
  d.value = d.value.split(',').map(a => a.trim().split(/\s+/).map(w => frames.has(w) ? 'wsf-' + w : w).join(' ')).join(', ');
});
// 앱 main 안 = 시안 main 여백 대신 앱 여백(겹치지 않게)
ast.walkRules('.wsf .wsm', r => r.walkDecls(/^(padding|max-width|margin)$/, d => d.remove()));
const out = '/* 생성 파일: node tools/wsf_css.mjs (원본 = docs/design/WaferStack_최종시안.html 의 <style>). 손으로 고치지 말 것. */\n' + ast.toString().trim() + '\n';
fs.mkdirSync(path.join(root, 'frontend/src/wsf'), {recursive: true});
fs.writeFileSync(path.join(root, 'frontend/src/wsf/wsf.css'), out);
console.log('wsf.css', out.length, 'chars, keyframes', [...frames].join(' '));
