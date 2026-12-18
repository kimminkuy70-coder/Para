// @ts-nocheck
// Wafer Stack 시험판 화면 = 최종 시안(docs/design/WaferStack_최종시안.html) 스크립트를 그대로 옮김(글, 모양, 동작 = 시안).
// 다른 곳 = 가짜 자료 자리만 엔진 요청(desktop_waferstack.py ws_*), 시안 막대와 selfTest 없음. 시안 줄 번호 = 주석 '시안 nnnn'.
// 그림 = Shadow DOM 안(앱 CSS 가 안 번짐, 시안 CSS = wsf.css 생성 파일). 시안을 고치면 여기도 같이.
import css from './wsf.css?inline';
import {MARKUP} from './markup';
import {cgDefBox} from 'virtual:rev6core';

// io = 엔진 연결(앱 = WaferStack.tsx 의 desktop, Status 파일 = status.ts 가 안에 넣은 자료). io.st = Status 파일 자료(보기만)
export function mount(host: HTMLElement, io): () => void {
const {desktop, errorText, pickFolder, openPath, st: ST} = io;
const sr = host.shadowRoot || host.attachShadow({mode: 'open'});
sr.innerHTML = `<style>${css}</style><div class="wsf" data-step="1">${MARKUP}</div>`;
const W = sr.querySelector('.wsf');
const offs = [];
const on = (t, ev, f, o) => {t.addEventListener(ev, f, o); offs.push(() => t.removeEventListener(ev, f, o));};
const tgt = e => e.composedPath()[0];   // document 에서 받은 사건 = Shadow DOM 안 진짜 대상

// ===================================================================== 같이 쓰는 것 (시안 912)
let dvw = null;   // 자세히 보기 새 창. $ 는 그 창으로 옮긴 요소도 찾음
const $ = id => sr.getElementById(id) || (dvw && !dvw.closed ? dvw.document.getElementById(id) : null);
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const two = n => String(n).padStart(2, '0');
const fmt = n => n.toLocaleString('en-US');
let toastT = 0;
function toast(m) {const t = sr.querySelector('.toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 3400);}
const RM = matchMedia('(prefers-reduced-motion: reduce)');   // 앱 = PC 설정 '애니메이션 줄이기'를 따름(시안 1589 주석)
// 엔진 요청: 답 = waferstack, 진행 글 = prog(글)
async function call(method, params = {}, prog) {
  const r = await desktop.request(method, params, v => {if (v.message && prog) prog(v.message);}).promise;
  return r.waferstack;
}
const fail = e => toast(errorText(e));

// ##################################################################### 1 폴더 불러오기 (시안 921)
// TB500 Layer (desktop_tb500.STAGES 차례 = 아래 → 위)
const L = [['RDL4', '6305', '6412'], ['PIDS3', '6311', '6321'], ['RDL3', '6312', '6322'], ['PIDS5', '6313', '6323'], ['RDL2', '6314', '6324'], ['PIDS7', '6315', '6325'], ['RDL1', '6316', '6326'], ['FS UBM', '6317', '6327']]
  .map(([k, aoi, rev], i) => ({k, aoi, rev, i}));
const TOP = L.slice().reverse();   // 화면 위 = 나중 공정
const ALL = Array.from({length: 25}, (_, i) => i + 1);
const FLIP = new Set(['FS UBM']);

// 넣은 폴더와 찾은 결과 폴더 = 엔진 ws_add(시안 ROOTS, U0 꼴). GONE = 뺀 폴더(목록에 '다시 넣기')
let S1 = null, ROOTS = [], ROOT = {}, U0 = [], WID = Array(25).fill(''), SLOTSRC = '', GONE = [];
const KD = {ks: '파일 이름 .001 (KLARF) = KLA 스캔', kr: 'KLARF + .pass = KLA 리뷰', cs: 'Slot 폴더에 Surface.flt = Camtek 스캔', cr: '사진 이름(Wafer, Die, Die 안 µm, 분류) = Camtek 리뷰', '': '장비 결과 파일 없음'};
const shortAt = t => {const m = /^\d{4}-(\d\d-\d\d)[ T](\d\d:\d\d)/.exec(t || ''); return m ? `${m[1]} ${m[2]}` : t || '';};
function takeS1(s) {
  S1 = s;
  ROOTS = s.roots; ROOT = Object.fromEntries(ROOTS.map(r => [r.id, r]));
  GONE = GONE.filter(g => !ROOT[g.id]);
  U0 = s.folders.map(f => ({...f, at: shortAt(f.at), ven: f.ven || '-', slots: f.slots}));
  WID = ALL.map(s => S1.wid[s] || '');
  SLOTSRC = s.slotHow === 'kla' || U0.some(u => u.ven === 'KLA') ? 'Slot = KLA Slot 폴더 이름 (그 안 Wafer ID), Camtek = 같은 Wafer ID'
    : 'Slot = Camtek 만: Wafer 폴더가 먼저 생긴 Wafer = Slot 25, 다음 = 24 … Layer 마다 빠진 Wafer = 다른 Layer 차례로 빈칸 자리 맞춤';
  for (const u of U0) if (!(u.id in A)) A[u.id] = u.ex ? 'x' : u.auto;
}

// 호기(시안 980): Wafer 마다. Conder Scan Lot 폴더 = TB500 조회 스캔(엔진 scans = 넣은 폴더마다 Layer 마다), Wafer ID 가 맞는 최신 → Slot 이 맞는 최신
const TOOLSET = {};   // 사람이 정한 호기 {폴더: {Slot: 호기}}, '' = 모름
const tbOf = u => {const k = isL(A[u.id]) ? A[u.id] : u.auto; return ROOT[u.root]?.tb ? ((S1.scans[u.root] || {})[k] || []).filter(x => x.vendor === u.ven) : [];};
const latest = u => tbOf(u).slice().sort((a, b) => a.at < b.at ? 1 : -1)[0];   // 이 Layer 가장 최근 스캔(소유자 12-11 시험판 피드백 8)
function autoTool(u, s) {
  const all = tbOf(u), wid = WID[s - 1], byW = wid ? all.filter(x => x.wids.includes(wid)) : [];
  const h = (byW.length ? byW : all.filter(x => x.slots.includes(s))).sort((a, b) => a.at < b.at ? 1 : -1);
  if (h.length) return {t: h[0].machine, src: `TB500 ${shortAt(h[0].at)}` + (h.length > 1 ? `, 같은 Wafer ${h.slice(1).map(x => shortAt(x.at) + ' ' + x.machine).join(', ')} 스캔도 있음 = 최신` : '')};
  const n = latest(u);
  return n ? {t: n.machine, src: `TB500, 이 Wafer 없음 = 이 Layer 가장 최근 스캔 ${shortAt(n.at)}`} : {t: '', src: ROOT[u.root]?.tb ? 'TB500 에 이 Layer 스캔 없음' : 'TB500 조회 안 함 (Lot 이름 모름)'};
}
const toolOf = (u, s) => {const o = TOOLSET[u.id]; return o && s in o ? o[s] : autoTool(u, s).t;};
const toolSrc = (u, s) => {const o = TOOLSET[u.id]; return o && s in o ? '사람이 정함' : autoTool(u, s).src;};
const tn = t => t || '호기 모름';
function toolSum(u) {const ts = [...new Set(u.slots.map(s => toolOf(u, s)))]; return ts.map(tn).join(', ');}
// Layer 안 호기 색(소유자 12-11 시험판 피드백 9): Wafer 가 가장 많은 호기 = 기본 색, 다른 호기 = 다른 색(칸, ▾ 단추에 같은 색)
const TOOL_PAL = ['#e07b39', '#7b5ea7', '#2a9d8f', '#c44e7a', '#1f77b4', '#b8860b'];
function toolCols(u) {const n = new Map(); for (const s of u.slots) {const t = toolOf(u, s); n.set(t, (n.get(t) || 0) + 1);}
  const ts = [...n].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).map(x => x[0]);
  return new Map(ts.map((t, i) => [t, i ? TOOL_PAL[(i - 1) % TOOL_PAL.length] : '']));}
const toolSumHtml = (u, tc) => [...tc].map(([t, c]) => `<span class="tsw"><i style="background:${c || 'var(--slate-700)'}"></i>${esc(tn(t))}</span>`).join('');
const TOOLX = new Set();   // 사람이 [＋] 로 넣은 호기
const toolChoices = u => [...new Set(U0.filter(x => x.ven === u.ven).flatMap(x => tbOf(x).map(h => h.machine)).concat(u.slots.map(s => toolOf(u, s)), [...TOOLX]).filter(Boolean))].sort().concat(['']);
const rangeTxt = a => {const o = []; for (const v of a) {const l = o[o.length - 1]; l && v === l[1] + 1 ? l[1] = v : o.push([v, v]);} return o.map(([a, b]) => a === b ? two(a) : `${two(a)} ~ ${two(b)}`).join(', ');};
// ws_load 에 보낼 호기 {Layer: {Wafer ID: 호기}}: Slot 있는 Wafer = 화면 값(사람이 고친 것 포함), Slot 없는 Wafer = Wafer ID 로 TB500
function toolsFor(k, u) {
  const out = {}, slot = Object.fromEntries(ALL.filter(s => WID[s - 1]).map(s => [WID[s - 1], s]));
  for (const w of u.wafers) {
    const s = slot[w];
    if (s) out[w] = toolOf(u, s);
    else {const h = tbOf(u).filter(x => x.wids.includes(w)).sort((a, b) => a.at < b.at ? 1 : -1); out[w] = (h[0] || latest(u))?.machine || '';}
  }
  return out;
}

// ===================================================================== 상태 (시안 1009)
let A = {}, USE = {}, TOUCH = new Set(), hvS = 0, hvK = '', loading = null, cf = {k: '', s: 1};
const live = () => U0;
const byId = id => U0.find(u => u.id === id);
const isL = k => !!k && k !== 'x';
const byAt = (a, b) => a.atx - b.atx;
const numbered = u => /^\d+\.\s/.test(u.name);
const inL = k => live().filter(u => A[u.id] === k).sort((a, b) => (numbered(a) ? 0 : 1) - (numbered(b) ? 0 : 1) || byAt(a, b));
function autoUse(k) {const us = inL(k).filter(u => u.conf === 'sure'); return (us.find(numbered) || us.slice().sort(byAt).pop())?.id || '';}
const useOf = k => {const u = byId(USE[k]); return u && A[u.id] === k ? u : null;};
// 시안과 다른 곳(작게): 뺀 폴더(목록에 없음)를 쓰던 Layer = 그 폴더를 그대로 기억(다시 넣으면 다시 씀). 시안 = 비움([이대로] 한 Layer 가 빈 채로 남음)
function fixUse() {for (const l of L) {if (USE[l.k] && byId(USE[l.k]) && !useOf(l.k)) USE[l.k] = ''; if (!useOf(l.k) && !TOUCH.has(l.k)) USE[l.k] = autoUse(l.k) || (byId(USE[l.k]) ? '' : USE[l.k] || '');}}
function reset() {A = {}; USE = {}; TOUCH = new Set(); loading = null; hvS = 0; hvK = ''; for (const k in TOOLSET) delete TOOLSET[k];}
const remember = () => ({A: {...A}, USE: {...USE}, TOUCH: [...TOUCH], TOOLSET: JSON.parse(JSON.stringify(TOOLSET))});
function checks() {
  const out = [];
  for (const l of TOP) {const us = inL(l.k); if (us.length > 1 && !TOUCH.has(l.k)) out.push({t: 'two', k: l.k, us, u: useOf(l.k)});}
  for (const u of live()) if (isL(A[u.id]) && u.conf === 'check' && useOf(A[u.id]) === u && !TOUCH.has(u.id)) out.push({t: 'conf', u, k: A[u.id]});
  for (const u of live()) if (A[u.id] === '') out.push({t: 'none', u});
  return out;
}
const needIds = () => {const s = new Set(); for (const c of checks()) c.t === 'two' ? c.us.filter(u => u !== c.u).forEach(u => s.add(u.id)) : s.add(c.u.id); return s;};
function info(k) {const us = inL(k), u = useOf(k);
  return {us, u, cov: ALL.map(s => ({s, has: !!u && u.slots.includes(s), cands: us.filter(x => x.slots.includes(s))}))};}
function lstate(k, cs) {const f = info(k);
  if (!f.us.length) return ['no', '비어 있음'];
  if (cs.some(c => c.k === k)) return ['chk', '확인 필요'];
  if (!f.u) return ['no', '안 씀, 건너뜀'];
  const n = f.u.slots.length;
  return f.u.kind === 'scan' ? ['ok', n < 25 ? `스캔 결과 ${n}/25` : '스캔 결과'] : ['lim', n < 25 ? `리뷰 결과 ${n}/25` : '리뷰 결과'];}
const isY = (u, s) => !!u && (u.ys || []).includes(s);   // YLD 100 = 맵만, 결함 없음(사진 없음), 자료 없음과 다름(소유자 12-16 8)
const cellK = (c, u) => c.has ? (u.kind === 'scan' ? 's' : 'r') + (isY(u, c.s) ? ' y' : '') : 'none';
const cellTxt = (c, f) => c.has ? f.u.name + (isY(f.u, c.s) ? ', wafer map만 존재 (결함 사진 없음)' : '') : f.u ? `${f.u.name} 에 이 Wafer 없음` : '쓰는 폴더 없음';

// ===================================================================== 조각 (시안 1047)
const kindB = u => u.kind === 'scan' ? '<span class="badge scan">스캔 결과</span>' : '<span class="badge rev">리뷰 결과</span>';
const kindT = u => u.kind === 'scan' ? '스캔 결과' : '리뷰 결과';
const sep = p => p.includes('\\') ? '\\' : '/', parts = p => p.split(/[\\/]/);   // 앱 = Windows 경로(시험 = Linux 경로)
const segN = u => parts(ROOT[u.root].p).length + u.rel.length;
function pathHtml(u, from = 0) {   // from = 앞에서 줄일 폴더 수(…\ 로 바꿈). 근거 p = -1 = 넣은 폴더 이름(결과 폴더 = 넣은 폴더 하나)
  const P = ROOT[u.root].p, rs = parts(P).map(esc), rel = u.rel.map(p => esc(p));
  for (const e of u.ev) {if (!e.tok) continue; const t = esc(e.tok), cls = e.t === 'lot' ? 'lot' : !e.to ? 'nt' : e.to !== u.auto ? 'bad' : '';
    const i = e.p < 0 ? -1 : e.p, arr = i < 0 ? rs : rel, j = i < 0 ? rs.length - 1 : i;
    if (arr[j] !== undefined) arr[j] = arr[j].replace(t, `\u0000${cls}\u0001${t}\u0002`);}
  const segs = [...rs, ...rel]; segs[segs.length - 1] = `<b>${segs[segs.length - 1]}</b>`;
  return (from ? ['…', ...segs.slice(from)] : segs).join(sep(P)).replace(/\u0000([a-z]*)\u0001([^\u0002]*)\u0002/g, '<mark class="$1">$2</mark>');
}
function whyU(u) {
  if (A[u.id] === 'x') return TOUCH.has(u.id) ? '사람이 제외' : '자동 제외: ' + u.ex;
  if (!u.ev.some(e => e.to)) return 'Layer 근거 없음';
  const bad = u.ev.filter(e => e.to && e.to !== u.auto), ok = u.ev.filter(e => e.to === u.auto);
  return '근거: ' + ok.map(e => `${e.lab} ${e.tok.trim()}`).join(', ') + ' = ' + u.auto + (bad.length ? '. 다름: ' + bad.map(e => `${e.lab} ${e.tok.trim()} = ${e.to}`).join(', ') : '');
}
function stateOf(u, need) {const k = A[u.id];
  if (k === 'x') return ['', '제외']; if (k === '') return ['chk', '정하지 않음, Layer 줄로 끌어 넣기'];
  if (useOf(k) === u) return ['reg', `${k} 에 씀`];
  if (need.has(u.id)) return ['chk', `${k} 후보, 확인 필요(안 씀)`];
  return ['', `${k} 후보, 안 씀`];}
function chip(u, need) {
  const k = A[u.id], use = isL(k) && useOf(k) === u, cls = use ? ' reg' : need.has(u.id) ? ' chk' : k === 'x' ? ' x' : isL(k) ? ' off' : '';
  return `<div role="button" tabindex="0" class="fc${cls}" draggable="true" data-f="${u.id}" aria-label="${esc(u.name)}, ${u.ven} ${kindT(u)}, ${esc(stateOf(u, need)[1])}"><span class="k${u.kind === 'scan' ? '' : ' rv'}"></span><span class="n" data-full="${esc(u.name)}">${esc(u.name)}</span>${use ? '<span class="ck" aria-hidden="true">✓</span>' : ''}</div>`;
}

// ===================================================================== 그리기 (시안 1073)
function stripHtml(cs, need) {
  if (!cs.length) return `<div class="strip done">✓ 확인할 것 없음. Layer 마다 폴더 하나(✓)를 씁니다. 다른 폴더를 두 번 누르거나 끌어 놓으면 바꿉니다.</div>`;
  return `<div class="strip"><div class="h">확인할 것<br>${cs.length}개</div>${cs.map(c => {
    if (c.t === 'two') {const o = c.us.filter(u => u !== c.u);
      return `<div class="qk"><span class="q">${c.k} 폴더 ${c.us.length}개</span><span class="w">Layer 마다 폴더 하나만 씀. 지금 = ${c.u ? esc(c.u.name) : '없음'}</span>
        <div class="bs"><button type="button" class="sm pri" data-keep="${c.k}">이대로</button>${o.map(u => `<button type="button" class="sm" data-use="${u.id}">${esc(u.name)} 쓰기</button>`).join('')}</div></div>`;}
    if (c.t === 'conf') {const bad = c.u.ev.filter(e => e.to && e.to !== c.u.auto);
      return `<div class="qk"><span class="q">${esc(c.u.name)} 은 어느 Layer?</span><span class="w">근거가 다름: ${bad.map(e => `${e.lab} ${e.tok.trim()} = ${e.to}`).join(', ')}</span>
        <div class="bs"><button type="button" class="sm pri" data-ok="${c.u.id}">${c.k} 에 씀</button><span class="hn">다른 Layer 면 줄로 끌어 옮기기</span></div></div>`;}
    return `<div class="qk"><span class="q">${esc(c.u.name)} 은 어느 Layer?</span><span class="w">Layer 근거 없음. ${c.u.ven} ${kindT(c.u)}, Wafer ${c.u.slots.length}</span>
      <div class="bs">${chip(c.u, need)}<span class="hn">Layer 줄로 끌어 넣기</span></div></div>`;}).join('')}</div>`;
}
function gridHtml(cs, need) {
  if (!TOP.some(l => l.k === cf.k)) cf.k = TOP[0].k;
  const hd = `<div class="r hd" aria-hidden="true"><span></span><span></span>${ALL.map(s => `<span class="vid${hvS === s ? ' on' : ''}">${esc(WID[s - 1])}</span>`).join('')}<span></span></div>
    <div class="r sl" aria-hidden="true"><span class="t">Layer</span><span class="t">폴더 (✓ = 쓰는 폴더 하나, 두 번 누르기 = 바꾸기)</span>${ALL.map(s => `<span>${two(s)}</span>`).join('')}<span class="t">Slot</span></div>`;
  const rows = TOP.map(l => {const f = info(l.k), [c, t] = lstate(l.k, cs);
    return `<div class="r ly${c === 'chk' ? ' chk' : ''}" data-k="${l.k}"><div class="nm"><b>${l.k}</b><small>${f.u ? f.u.ven : '-'}${FLIP.has(l.k) ? '<br>좌우 반전' : ''}</small></div>
      <div class="fg">${f.us.map(u => chip(u, need)).join('') || '<span class="empty">폴더를 여기로 끌어 놓기</span>'}</div>
      ${(tc => f.cov.map((x, i) => {const tl = x.has ? toolOf(f.u, x.s) : null, pv = i && f.cov[i - 1].has ? toolOf(f.u, x.s - 1) : tl, col = x.has && tc.get(tl);
        return `<span class="cel ${cellK(x, f.u)}${hvS === x.s ? ' hv' : ''}${x.has && pv !== tl ? ' tb' : ''}${col ? ' tc' : ''}"${col ? ` style="--tc:${col}"` : ''} data-s="${x.s}" role="button" tabindex="${cf.k === l.k && cf.s === x.s ? 0 : -1}" aria-haspopup="menu" aria-label="${l.k} Slot ${two(x.s)}, ${esc(cellTxt(x, f))}${x.has ? ', ' + tn(tl) : ''}"></span>`;}).join(''))(f.u ? toolCols(f.u) : new Map())}
      <span class="stt ${c}">${t}${f.u ? `<button type="button" class="tlb${f.u.slots.some(s => !toolOf(f.u, s)) ? ' unk' : ''}" data-tools="${l.k}" aria-haspopup="menu" title="Wafer 마다 호기 (옵션): ${esc(toolSum(f.u))}">${toolSumHtml(f.u, toolCols(f.u))} ▾</button>` : ''}</span></div>`;}).join('');
  return `<div class="mgrid" id="grid">${hd}${rows}</div><p class="slsrc">${SLOTSRC}. 호기 = ${ROOTS.some(r => r.tb) ? 'Lot 폴더 이름 → TB500 조회로 Wafer 마다 채움(같은 Wafer 두 번 = 최신, 이 Wafer 스캔 없음 = 이 Layer 가장 최근 스캔)' : '정하지 않음'}, 아래 TB500 조회 또는 상태 칸 아래 ▾ = 고치기(옵션), 모름 = 폴더 하나 = 호기 하나</p>`;
}
function footHtml() {
  return `<div class="foot"><span class="hvl" id="hvl">${hvLine()}</span>
    <span class="legend"><span class="lg" role="group" aria-label="Wafer 칸"><span class="lt">Wafer</span><span><i style="background:var(--slate-700)"></i>스캔 결과</span><span><i style="box-shadow:inset 0 0 0 1.5px var(--slate-700)"></i>리뷰 결과</span>
      <span title="맵 파일 (.txt) 만 있고 결함 사진 없음 (Camtek, KLA)"><i class="ym"></i>wafer map만 존재</span>
      <span><i style="background:repeating-linear-gradient(135deg,var(--grey-100) 0 3px,#fff 3px 6px);box-shadow:inset 0 0 0 1px var(--line)"></i>wafer map 없음</span></span>
      <span class="lg" role="group" aria-label="폴더"><span class="lt">폴더</span><span class="fc reg" aria-hidden="true"><span class="n">쓰는 폴더</span><span class="ck">✓</span></span><span class="fc off" aria-hidden="true"><span class="n">다른 후보</span></span></span></span></div>`;
}
function hvLine() {
  if (!hvS) return 'Wafer에 마우스를 올리면 해당 Wafer의 자료가 나옵니다.';
  const s = hvS, miss = L.filter(l => !info(l.k).cov[s - 1].has).map(l => l.k), yl = L.filter(l => isY(info(l.k).u, s)).map(l => l.k);
  const hu = hvK && info(hvK).u, ht = hu && hu.slots.includes(s) ? `, ${hvK} 호기 ${tn(toolOf(hu, s))} (${toolSrc(hu, s)})` : '';
  return `Slot ${two(s)}  ${WID[s - 1]}: 진한 칩 = Layer 마다 쓰는 폴더 하나${hvK ? `, 초록 = 마우스를 올린 ${hvK}` : ''}${ht}, 칸을 누르면 그 Layer 의 폴더, 호기 바꾸기${yl.length ? '. wafer map만 존재 (결함 사진 없음) = ' + yl.join(', ') : ''}${miss.length ? '. 자료 없음 = ' + miss.join(', ') : ''}`;
}
function markUse(s) {   // 이 Wafer 를 가진 쓰는 폴더만 진하게, 마우스를 올린 칸의 Layer(hvK) 폴더는 더 강조
  work.classList.toggle('hvw', !!s); work.classList.toggle('hvk', !!(s && hvK)); work.querySelectorAll('.fg>.fc.use,.r.ly.hk').forEach(x => x.classList.remove('use', 'me', 'hk'));
  if (!s) return;
  for (const l of L) {const f = info(l.k); if (f.cov[s - 1].has) work.querySelector(`.r.ly[data-k="${l.k}"] .fg>[data-f="${f.u.id}"]`)?.classList.add('use', ...(l.k === hvK ? ['me'] : []));}
  if (hvK) work.querySelector(`.r.ly[data-k="${hvK}"]`)?.classList.add('hk');
}
// Slot 칸 누르기 = 그 Layer 에 쓸 폴더 하나 고르기(Layer 마다 하나라 Wafer 마다 따로 고르지 않음)
function slotMenu(k, s) {const f = info(k);
  return `<p class="cap">${k} 에 쓸 폴더 하나 (SLOT ${two(s)}, ${esc(WID[s - 1])})</p>` + (f.us.length ? `<div class="picks" role="menu">${f.us.map(u =>
    `<button type="button" role="menuitemradio" aria-checked="${u === f.u}" class="pk${u === f.u ? ' on' : ''}" data-pick="${k}|${u.id}"><span class="bt"><span class="nm">${esc(u.name)}</span>${kindB(u)}</span><small>${u.ven}, Wafer ${u.slots.length}${u.slots.includes(s) ? '' : `, Slot ${two(s)} 없음`}, ${u.at}${numbered(u) ? ', 번호 폴더(자동)' : ''}</small></button>`).join('')}</div>`
    + (f.u ? `<div class="mf"><button type="button" class="sm" data-pick="${k}|">이 Layer 안 씀 (건너뜀)</button></div>` : '')
    + (f.u && f.u.slots.includes(s) ? `<p class="cap">이 Wafer 호기 (SLOT ${two(s)}, 옵션)</p>${toolBtns(f.u, k, s)}<p class="sub tsrc">${esc(toolSrc(f.u, s))}</p>` : '')
    : '<p class="sub" style="margin:4px 2px">이 Layer 에 놓인 폴더가 없습니다.</p>');}
const toolBtns = (u, k, s) => {const cur = s ? toolOf(u, s) : null; return `<div class="tls">${toolChoices(u).map(t => `<button type="button" class="sm${t === cur ? ' on' : ''}" aria-pressed="${t === cur}" data-tset="${k}|${esc(t)}|${s || ''}">${esc(tn(t))}</button>`).join('')}</div>`;};
// 상태 칸 아래 ▾ = 이 Layer 호기(Wafer 마다 묶어 보임) + 모두 바꾸기
function toolMenu(k) {const u = info(k).u, G = [];
  for (const s of u.slots) {const t = toolOf(u, s), src = toolSrc(u, s), g = G.find(g => g.t === t && g.src === src); g ? g.s.push(s) : G.push({t, src, s: [s]});}
  const tc = toolCols(u);
  return `<p class="cap">${k} 호기, WAFER 마다 (${esc(u.name)})</p><div class="tgs">${G.map(g => `<div class="tg"><b>${toolSumHtml(u, new Map([[g.t, tc.get(g.t)]]))}</b><span>Slot ${rangeTxt(g.s)} (${g.s.length}장)</span><small>${esc(g.src)}</small></div>`).join('')}</div>` +
    `<p class="cap">이 Layer 모두</p>${toolBtns(u, k, 0)}` + (TOOLSET[u.id] ? `<div class="mf"><button type="button" class="sm" data-tset="${k}|@|">${ROOT[u.root].tb ? 'TB500 조회 값으로 되돌리기' : '사람이 정한 호기 지우기'}</button></div>` : '') +
    `<p class="sub tsrc">Wafer 하나만 = Slot 칸 누르기. 모름 = 이 폴더 = 호기 하나로 봄. 자동 보정 = 호기가 다르면 따로</p>`;}
function setTool(k, t, s) {const u = info(k).u; if (!u) return;
  if (t === '@') delete TOOLSET[u.id]; else {const o = TOOLSET[u.id] || (TOOLSET[u.id] = {}); for (const x of s ? [s] : u.slots) o[x] = t;}
  render(); toast(t === '@' ? `${k}: 호기 = ${ROOT[u.root].tb ? 'TB500 조회 값' : '모름'}` : `${k}${s ? ` Slot ${two(s)}` : ' 모든 Wafer'}: 호기 = ${tn(t)}`);}
function trayHtml(need) {
  const none = live().filter(u => A[u.id] === ''), ex = live().filter(u => A[u.id] === 'x');
  return `<div class="tray"><div class="zone none" data-z="" aria-label="정하지 않음"><span class="lab">정하지 않음 ${none.length}</span>${none.map(u => chip(u, need)).join('') || '<span class="empty">없음</span>'}</div>
    <div class="zone ex" data-z="x" aria-label="제외"><span class="lab">제외 ${ex.length}</span>${ex.map(u => chip(u, need)).join('') || '<span class="empty">여기로 끌어 놓으면 제외</span>'}</div></div>`;
}
const work = $('work');
function render() {
  fixUse();
  const cs = checks(), need = needIds(), ae = sr.activeElement, f = ae?.dataset?.f, fc = ae?.matches?.('.r.ly .cel'), has = live().length > 0;
  $('rootsTxt').textContent = `넣은 폴더 ${ROOTS.length}개, 결과 폴더 ${live().length}개`;
  $('need').className = 'need s1-only' + (cs.length ? '' : ' ok'); $('need').textContent = !has ? '' : cs.length ? `확인할 것 ${cs.length}개` : '✓ 확인 끝';
  $('openStack').disabled = !has; lotLine();
  work.classList.toggle('busy', !!loading);
  work.innerHTML = (loading ? loadHtml() : '') + (has ? stripHtml(cs, need) + gridHtml(cs, need) + footHtml() + trayHtml(need) + tbHtml() + '<slot name="tb500"></slot>' : startHtml());
  io.tb5?.(ROOTS.filter(r => r.tb).map(r => ({lot: r.tb.lot, sm: r.tb.sm || '', folder: r.p})));
  if (loading) showLoad();
  if (!has) return;
  fitNames(); markUse(hvS);
  if (f) work.querySelector(`.r.ly [data-f="${f}"],.zone [data-f="${f}"]`)?.focus({preventScroll: true});
  if (fc) work.querySelector(`.r.ly[data-k="${cf.k}"] .cel[data-s="${cf.s}"]`)?.focus({preventScroll: true});
  if (tbFocus) {work.querySelector(tbFocus)?.focus({preventScroll: true}); tbFocus = '';}
}
// TB500 조회 결과(소유자 12-11 시험판 피드백 8, TB500 Review 조회와 같은 방법 = Lot 이름 + S/M 으로 로컬 캐시): 넣은 Lot 폴더 이름 '번호. Lot (S/M)' 에서 Lot,
// 모르면 사람이 넣음. Layer 마다 스캔 = 최근 순, 호기 = Wafer 마다 가장 최근 스캔(autoTool), 고르기(스캔한 호기 전부) + [＋] 직접 넣기
let ADDK = '', LOTED = '', tbFocus = '';
const LOTIN = {};   // 적는 중인 Lot 이름(다시 그려도 남게)
function tbHtml() {
  const how = {folder: '폴더 이름에서', parent: '위 폴더 이름에서', user: '사람이 넣음'};
  const lots = ROOTS.map(r => {const t = r.tb, nm = esc(parts(r.p).pop());
    if (t && LOTED !== r.id) return `<div class="tbl"><b>Lot ${esc(t.lot)}</b><span>S/M ${esc(t.sm || '모름')}, ${how[t.how]} (${nm})</span><button type="button" class="sm" data-loted="${r.id}">Lot 이름 바꾸기</button></div>`;
    return `<div class="tbl ask"><b>${t ? 'Lot 이름 바꾸기' : 'Lot 이름을 모릅니다'}</b><span>${nm}${t ? '' : `: 폴더 이름이 '번호. Lot (S/M)' 꼴이 아님`}</span>
      <input type="text" data-lotin="${r.id}" value="${esc(LOTIN[r.id] ?? (t ? `${t.lot}${t.sm ? ` (${t.sm})` : ''}` : ''))}" placeholder="Lot 이름 (S/M), 예: TB500.INT052 (KXM)" aria-label="${nm} Lot 이름" maxlength="200">
      <button type="button" class="sm pri" data-lotgo="${r.id}">조회</button>${t ? `<button type="button" class="sm" data-lotno="${r.id}">취소</button>` : ''}</div>`;}).join('');
  const rows = TOP.map(l => {const u = info(l.k).u;
    if (!u) return `<tr><th>${l.k}</th><td colspan="3" class="na">쓰는 폴더 없음</td></tr>`;
    const sc = tbOf(u).slice().sort((a, b) => a.at < b.at ? 1 : -1), ts = [...new Set(u.slots.map(s => toolOf(u, s)))], one = ts.length === 1 ? ts[0] : null;
    const scans = sc.length ? sc.map((x, i) => `<span class="tsc${i ? '' : ' new'}"><b>${esc(x.machine)}</b> ${shortAt(x.at)}, Wafer ${x.wids.length || x.slots.length}</span>`).join('')
      : `<span class="na">${ROOT[u.root]?.tb ? 'TB500 에 이 Layer 스캔 없음' : 'Lot 이름 모름 = 조회 안 함'}</span>`;
    const pick = `<select data-tsel="${l.k}" aria-label="${l.k} 호기">${one == null ? `<option value="*" selected>Wafer 마다 다름 (${esc(ts.map(tn).join(', '))})</option>` : ''}${toolChoices(u).map(t => `<option value="${esc(t)}"${t === one ? ' selected' : ''}>${esc(tn(t))}</option>`).join('')}</select>`;
    const add = ADDK === l.k ? `<input type="text" class="tadd" data-taddin="${l.k}" placeholder="호기 이름" aria-label="${l.k} 호기 직접 넣기" maxlength="40"><button type="button" class="sm pri" data-taddok="${l.k}">넣기</button>`
      : `<button type="button" class="sm" data-tadd="${l.k}" title="호기 직접 넣기" aria-label="${l.k} 호기 직접 넣기">＋</button>`;
    return `<tr><th>${l.k}</th><td>${u.ven} ${kindT(u)}</td><td class="scs">${scans}</td><td class="tpk">${pick}${add}</td></tr>`;}).join('');
  return `<section class="tbres" aria-label="TB500 조회"><h3>TB500 조회 <small>Lot 이름, S/M 으로 Camtek, KLA 캐시를 봄 (TB500 Review 조회와 같음). 호기 = Wafer 마다 가장 최근 스캔</small></h3>${lots}
    <table class="tbt"><thead><tr><th>Layer</th><th>쓰는 폴더</th><th>TB500 스캔 (최근 순)</th><th>호기 (이 Layer 모든 Wafer)</th></tr></thead><tbody>${rows}</tbody></table></section>`;
}
async function lotGo(id) {const v = (LOTIN[id] ?? work.querySelector(`[data-lotin="${id}"]`)?.value ?? '').trim();
  if (!v) {toast('Lot 이름을 넣으세요. 예: TB500.INT052 (KXM)'); return;}
  try {takeS1(await call('ws_lot', {root: id, lot: v})); delete LOTIN[id]; LOTED = ''; render();
    const t = ROOT[id]?.tb; toast(t ? `Lot ${t.lot}${t.sm ? ` (S/M ${t.sm})` : ', S/M 모름 = Camtek 조회 안 함'}: 호기를 다시 채웠습니다.` : 'Lot 이름을 지웠습니다.');}
  catch (e) {fail(e);}}
function toolAdd(k) {const el = work.querySelector(`[data-taddin="${k}"]`), v = el?.value.trim() || '';
  if (!v) {ADDK = ''; render(); return;}
  TOOLX.add(v); ADDK = ''; tbFocus = `[data-tsel="${k}"]`; setTool(k, v, 0);}
// 이름 = 칸 폭에 맞춰 가운데를 줄임(앞 45 %, 뒤 55 %). 전체 이름은 마우스 정보 창에.
const MC = document.createElement('canvas').getContext('2d');
function fitName(s, px, font) {MC.font = font; if (MC.measureText(s).width <= px) return s;
  for (let n = s.length - 1; n > 2; n--) {const h = Math.ceil(n * .45), t = s.slice(0, h) + '…' + s.slice(s.length - (n - h)); if (MC.measureText(t).width <= px) return t;}
  return s.slice(0, 2) + '…';}
function fitNames() {for (const el of work.querySelectorAll('.fc .n[data-full]')) {const w = el.clientWidth; if (w) el.textContent = fitName(el.dataset.full, w, getComputedStyle(el).font);}}
// 처음(폴더 없음) = 폴더 추가
function startHtml() {
  return `<div class="start"><h2>Conder Scan 의 TB500 Lot 폴더를 넣으세요</h2>
    <p class="sub">그 아래 '{번호}. {Layer}' 폴더로 Layer 마다 폴더 하나를 먼저 채웁니다. 폴더 이름과 파일 이름만 보고(파일은 열지 않음) 맞추고, 넣은 폴더에는 쓰지 않습니다. ★ 폴더, Skip 폴더는 자동 제외.</p>
    <button type="button" class="pri big" data-addroot>📁 폴더 추가</button></div>`;
}
const loadHtml = () => `<div class="load" role="status"><span>📂 <b id="ldName"></b> 읽는 중</span><span class="pb"><b id="ldBar"></b></span><em id="ldTxt"></em><span class="sp"></span><em>폴더 이름, 파일 이름만 봅니다</em></div>`;
function showLoad() {if (!loading || !$('ldName')) return; $('ldName').textContent = loading.p; $('ldBar').style.width = loading.f * 100 + '%'; $('ldTxt').textContent = loading.t;}
// 폴더 넣기 = 폴더 고르기 창(여러 번 넣을 수 있음) → 엔진이 그 아래를 걸어 결과 폴더 찾기(파일 이름만, 결과 폴더 수 = KLARF 끝, Surface.flt 크기)
async function addPath(p) {
  if (loading || !p) return;
  closeMenu();
  const me = loading = {p, f: 0, t: '폴더 확인 중'};
  render();
  let s;
  try {
    s = await call('ws_add', {path: p}, m => {const x = /^(.*) \((\d+)\/(\d+)\)$/.exec(m); if (loading !== me) return; loading.t = x ? x[1] : m; loading.f = x ? x[2] / x[3] : 0; showLoad();});
  } catch (e) {if (loading === me) {loading = null; render();} fail(e); return;}
  if (loading !== me) return;
  loading = null;
  const before = new Set(U0.map(u => u.id));
  takeS1(s);
  const root = ROOTS.find(r => r.p.toLowerCase() === p.toLowerCase()) || ROOTS[ROOTS.length - 1], us = U0.filter(u => u.root === root?.id && !before.has(u.id));
  const mem = s.mem;
  if (mem) {A = {...A, ...mem.A}; USE = {...USE, ...mem.USE}; for (const k of mem.TOUCH || []) TOUCH.add(k); Object.assign(TOOLSET, JSON.parse(JSON.stringify(mem.TOOLSET || {})));}
  render();
  toast(mem ? '이 PC 기억: 지난번에 이 Lot 에 고른 폴더, 호기를 그대로 씁니다. 바꾸면 다시 기억합니다.'
    : `폴더 1개를 넣었습니다. 결과 폴더 ${us.length}개를 찾아 Layer 마다 폴더 하나를 맞췄습니다.` +
     (root?.conder ? ` Conder Scan Lot 폴더 = TB500 조회로 Wafer 마다 호기를 채웠습니다.` : root?.lot ? ` Conder Scan 밖 Lot 폴더 = 호기 모름(폴더 하나 = 호기 하나).` : ` 스캔 결과 폴더 1개 = 호기 모름(폴더 하나 = 호기 하나).`));
}
async function addNext() {const p = await pickFolder(); if (p) await addPath(p);}
async function dropRoot(id) {
  const r = ROOT[id]; if (!r) return;
  try {const s = await call('ws_drop', {root: id}); GONE.push({id: r.id, p: r.p, say: r.say, conder: r.conder, n: U0.filter(u => u.root === id).length}); takeS1(s); render(); menu.innerHTML = rootsMenu();}
  catch (e) {fail(e);}
}
function openMenu(b, html) {
  if (menuAt === b) {closeMenu(); return;}
  menu.innerHTML = html; menu.hidden = false; menuAt = b; const r = b.getBoundingClientRect();
  menu.style.left = Math.max(12, Math.min(innerWidth - menu.offsetWidth - 12, r.left)) + 'px'; menu.style.top = (r.bottom + 6) + 'px';
}

// ===================================================================== 옮기기, 쓰는 폴더 바꾸기 (시안 1199)
function moveTo(id, k, quiet) {const u = byId(id), from = A[id]; if (from === k) return;
  A[id] = k; TOUCH.add(id);
  if (isL(k)) {USE[k] = id; TOUCH.add(k);}
  if (isL(from) && USE[from] === id) {USE[from] = ''; TOUCH.delete(from);}   // 떠난 Layer = 다시 자동
  render(); flash(id); if (!quiet) toast(`${u.name} → ${k === 'x' ? '제외' : k || '정하지 않음'}${isL(k) ? ' (이 Layer 에 씀)' : ''}`);}
function setUse(k, id, quiet) {const u = byId(id); USE[k] = id || ''; TOUCH.add(k); render(); if (id) flash(id);
  if (!quiet) toast(id ? `${k}: ${u.name} 을 씁니다(Layer 마다 폴더 하나).` : `${k}: 쓰는 폴더 없음. Stack 에서 이 Layer 를 건너뜁니다.`);}
function toggleUse(id) {const u = byId(id), k = A[id];
  if (!isL(k)) {toast(`${u.name}: 먼저 Layer 줄로 끌어 넣으세요.`); return;}
  setUse(k, useOf(k) === u ? '' : id);}
function flash(id) {const el = work.querySelector(`.r.ly [data-f="${id}"],.zone [data-f="${id}"]`); if (el) {el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop');}}

let dragId = null;
on(work, 'dragstart', e => {const b = e.target.closest?.('[data-f]'); if (!b) return; dragId = b.dataset.f; hideTip();
  e.dataTransfer.setData('text/plain', dragId); e.dataTransfer.effectAllowed = 'move';
  requestAnimationFrame(() => {W.classList.add('drag'); b.classList.add('ghost');});});
const dropOf = t => t.closest?.('.r.ly,.zone');
on(work, 'dragover', e => {const d = dropOf(e.target); if (!d || !dragId) return; e.preventDefault(); e.dataTransfer.dropEffect = 'move';
  if (!d.classList.contains('over')) {work.querySelectorAll('.over').forEach(x => x.classList.remove('over')); d.classList.add('over');}});
on(work, 'dragleave', e => {const d = dropOf(e.target); if (d && !d.contains(e.relatedTarget)) d.classList.remove('over');});
on(work, 'drop', e => {const d = dropOf(e.target); if (!d || !dragId) return; e.preventDefault(); const id = dragId; endDrag();
  const k = d.dataset.k ?? d.dataset.z; if (A[id] === k && isL(k)) {setUse(k, id); return;}   // 같은 줄 = 이 폴더 쓰기
  moveTo(id, k);});
on(work, 'dragend', endDrag);
function endDrag() {dragId = null; W.classList.remove('drag'); work.querySelectorAll('.over,.ghost').forEach(x => x.classList.remove('over', 'ghost'));}

on(work, 'dblclick', e => {const b = e.target.closest('[data-f]'); if (b) toggleUse(b.dataset.f);});
on(work, 'click', e => {let b;
  if (e.target.closest('[data-addroot]')) {void addNext(); return;}
  if ((b = e.target.closest('[data-keep]'))) {const k = b.dataset.keep; TOUCH.add(k); render(); toast(`${k}: ${useOf(k)?.name || '쓰는 폴더 없음'} 그대로 씁니다.`); return;}
  if ((b = e.target.closest('[data-use]'))) {const u = byId(b.dataset.use); setUse(A[u.id], u.id); return;}
  if ((b = e.target.closest('[data-ok]'))) {TOUCH.add(b.dataset.ok); render(); flash(b.dataset.ok); return;}
  if ((b = e.target.closest('.r.ly .cel'))) {openMenu(b, slotMenu(b.closest('.r.ly').dataset.k, +b.dataset.s)); return;}
  if ((b = e.target.closest('[data-tools]'))) {openMenu(b, toolMenu(b.dataset.tools)); return;}
  if ((b = e.target.closest('[data-lotgo]'))) {void lotGo(b.dataset.lotgo); return;}
  if ((b = e.target.closest('[data-loted]'))) {LOTED = b.dataset.loted; tbFocus = `[data-lotin="${LOTED}"]`; render(); return;}
  if ((b = e.target.closest('[data-lotno]'))) {delete LOTIN[b.dataset.lotno]; LOTED = ''; render(); return;}
  if ((b = e.target.closest('[data-tadd]'))) {ADDK = b.dataset.tadd; tbFocus = `[data-taddin="${ADDK}"]`; render(); return;}
  if ((b = e.target.closest('[data-taddok]'))) {toolAdd(b.dataset.taddok); return;}
});
on(work, 'input', e => {const el = e.target.closest?.('[data-lotin]'); if (el) LOTIN[el.dataset.lotin] = el.value;});
on(work, 'change', e => {const el = e.target.closest?.('[data-tsel]'); if (el && el.value !== '*') {tbFocus = `[data-tsel="${el.dataset.tsel}"]`; setTool(el.dataset.tsel, el.value, 0);}});
on(work, 'keydown', e => {const el = e.target.closest?.('[data-lotin],[data-taddin]'); if (!el) return;
  if (e.key === 'Enter') {e.preventDefault(); el.dataset.lotin ? void lotGo(el.dataset.lotin) : toolAdd(el.dataset.taddin);}
  else if (e.key === 'Escape' && el.dataset.taddin) {e.preventDefault(); e.stopPropagation(); ADDK = ''; render();}});
on(work, 'keydown', e => {const c = e.target.closest?.('.r.ly .cel'); if (!c) return;
  const ks = TOP.map(l => l.k), k = c.closest('.r.ly').dataset.k, s = +c.dataset.s, mv = {ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0]}[e.key];
  if (mv) {e.preventDefault(); const nk = ks[Math.min(ks.length - 1, Math.max(0, ks.indexOf(k) + mv[0]))], ns = Math.min(25, Math.max(1, s + mv[1]));
    c.tabIndex = -1; const n = work.querySelector(`.r.ly[data-k="${nk}"] .cel[data-s="${ns}"]`); n.tabIndex = 0; n.focus();}
  else if (e.key === 'Enter' || e.key === ' ') {e.preventDefault(); openMenu(c, slotMenu(k, s)); menu.querySelector('[aria-checked=true],button')?.focus();}
});
on(work, 'focusin', e => {const c = e.target.closest?.('.r.ly .cel'); if (c) {cf = {k: c.closest('.r.ly').dataset.k, s: +c.dataset.s}; setHv(cf.s, cf.k);}});
on(work, 'keydown', e => {const b = e.target.closest?.('[data-f]'); if (!b) return; const id = b.dataset.f;
  if (e.key === 'Enter') {e.preventDefault(); toggleUse(id);}
  else if (e.key === 'Delete' || e.key === 'Backspace') {e.preventDefault(); moveTo(id, 'x');}
  else if (e.altKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {e.preventDefault();
    const i = TOP.findIndex(l => l.k === A[id]), u = byId(id);
    const n = i < 0 ? TOP.findIndex(l => l.k === (u.auto || TOP[0].k)) : Math.min(TOP.length - 1, Math.max(0, i + (e.key === 'ArrowDown' ? 1 : -1)));
    moveTo(id, TOP[n].k);}
});

// ===================================================================== 마우스 정보 창 (시안 1253)
const ftip = $('ftip'); let tipT = 0, tipFor = null;
function showTip(b) {const u = byId(b.dataset.f), need = needIds(), [c, st] = stateOf(u, need); tipFor = b;
  ftip.innerHTML = `<div class="path"></div><div class="meta"><span class="badge">${u.ven}</span>${kindB(u)}<span>Wafer ${u.slots.length}${u.ys && u.ys.length ? ` (wafer map만 존재 ${u.ys.length})` : ''}</span><span>${esc(toolSum(u))}</span><span>${u.kind === 'scan' ? '결함 ' : '사진 '}${u.def == null ? '-' : fmt(u.def)}</span><span>${u.at}</span></div>
    <div class="st ${c}">${esc(st)}</div><div class="why">${esc(whyU(u))}. 종류: ${esc(KD[u.kd] || KD[''])}${u.err ? '. 읽기 오류: ' + esc(u.err) : ''}</div>
    <div class="how">두 번 누르기 = 이 Layer 에 이 폴더 쓰기(다시 = 안 씀). 끌어서 다른 Layer, 제외로 옮기기. Layer 마다 폴더 하나만 씁니다</div>`;
  const pe = ftip.querySelector('.path');   // 한 줄: 넘치면 앞 폴더부터 … 로
  for (let i = 0; i < segN(u); i++) {pe.innerHTML = pathHtml(u, i); if (pe.scrollWidth <= pe.clientWidth) break;}
  const r = b.getBoundingClientRect(), w = ftip.offsetWidth, h = ftip.offsetHeight;
  let x = Math.min(innerWidth - w - 10, Math.max(10, r.left)), y = r.bottom + 6; if (y + h > innerHeight - 10) y = r.top - h - 6;
  ftip.style.left = x + 'px'; ftip.style.top = y + 'px'; ftip.classList.add('on');}
function hideTip() {clearTimeout(tipT); tipFor = null; ftip.classList.remove('on');}
on(work, 'pointerover', e => {
  const b = e.target.closest('[data-f]');
  if (b && b !== tipFor && !dragId) {clearTimeout(tipT); tipT = setTimeout(() => showTip(b), 250);}
  else if (!b && tipFor) hideTip();
  const c = e.target.closest('.cel'); setHv(c ? +c.dataset.s : 0, c?.closest('.r.ly')?.dataset.k || '');});
function setHv(s, k = '') {if (!s) k = ''; if (s === hvS && k === hvK) return; hvS = s; hvK = k;
  work.querySelectorAll('.cel.hv').forEach(x => x.classList.remove('hv')); work.querySelectorAll('.r.hd .vid.on').forEach(x => x.classList.remove('on'));
  if (s) {work.querySelectorAll(`.cel[data-s="${s}"]`).forEach(x => x.classList.add('hv')); work.querySelectorAll('.r.hd .vid')[s - 1]?.classList.add('on');}
  markUse(s); const h = $('hvl'); if (h) h.textContent = hvLine();}
on(work, 'pointerleave', () => {hideTip(); if (!work.contains(sr.activeElement) || !sr.activeElement.matches('.cel')) setHv(0);});
on(work, 'pointerdown', hideTip);
on(work, 'focusin', e => {const b = e.target.closest?.('[data-f]'); if (b && e.target.matches(':focus-visible')) showTip(b);});
on(work, 'focusout', e => {hideTip(); if (e.target.matches?.('.cel') && !e.relatedTarget?.matches?.('.cel')) setHv(0);});
on(window, 'scroll', hideTip, true);

// ===================================================================== 폴더 목록, 도움말, 그 밖 (시안 1280)
const menu = $('menu'); let menuAt = null;
function rootsMenu() {
  const rows = [...ROOTS.map(r => ({...r, n: U0.filter(u => u.root === r.id).length, off: false})), ...GONE.map(g => ({...g, off: true}))];
  return `<p class="cap">넣은 폴더 (누르면 탐색기로 열기)</p><div class="roots">${rows.map(r => `<div class="rt${r.off ? ' off' : ''}"><div><button type="button" class="p" data-open="${esc(r.p)}">📂 ${esc(r.p)}</button><span class="sub">${esc(r.say)}, 결과 폴더 ${r.n}, ${r.tb ? `TB500 조회 Lot ${esc(r.tb.lot)}` : 'Lot 이름 모름 = 호기 조회 안 함'}</span></div>
  <button type="button" class="sm" ${r.off ? `data-readd="${esc(r.p)}"` : `data-root="${r.id}"`}>${r.off ? '다시 넣기' : '빼기'}</button></div>`).join('') || '<p class="sub" style="margin:4px 2px">넣은 폴더가 없습니다.</p>'}</div>
  <div class="mf"><button type="button" class="sm" data-addroot>＋ 폴더 추가</button></div>`;
}
function closeMenu() {menu.hidden = true; menuAt = null;}
on($('rootsBtn'), 'click', e => openMenu(e.currentTarget, rootsMenu()));
on(menu, 'click', e => {const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.open) {void openPath(b.dataset.open); return;}
  if (b.dataset.root) {void dropRoot(b.dataset.root);}
  else if (b.dataset.readd) {void addPath(b.dataset.readd);}
  else if (b.hasAttribute('data-addroot')) void addNext();   // 폴더 고르기 창(여러 번 넣을 수 있음)
  else if (b.hasAttribute('data-back')) {closeMenu(); askKeep(() => show(1));}
  else if (b.dataset.tset !== undefined) {const [k, t, s] = b.dataset.tset.split('|'), at = menuAt; setTool(k, t, +s || 0);
    if (at?.dataset.tools) {const nb = work.querySelector(`[data-tools="${k}"]`); if (nb) {menuAt = nb; menu.innerHTML = toolMenu(k);}} else closeMenu();}
  else if (b.dataset.pick !== undefined) {const [k, id] = b.dataset.pick.split('|'); closeMenu(); setUse(k, id);
    work.querySelector(`.r.ly[data-k="${k}"] .cel[data-s="${cf.s}"]`)?.focus({preventScroll: true});}});
on(document, 'pointerdown', e => {const t = tgt(e); if (!menu.hidden && !menu.contains(t) && !menuAt?.contains(t)) closeMenu();});
on(sr, 'keydown', e => {if (e.key !== 'Escape') return;
  const done = () => e.stopImmediatePropagation();   // 2 단계 키(선택 해제 등)까지 가지 않게
  if (pkLoad) {stopPkLoad(); done();} else if (reading) {stopRead(); done();} else if (!$('ask').hidden) {closeAsk(); done();}
  else if (!$('help').hidden) {$('help').hidden = true; $('helpBtn').focus(); done();} else if (!menu.hidden) {const a = menuAt; closeMenu(); a.focus(); done();} else hideTip();});
on($('helpBtn'), 'click', () => {$('help').hidden = false; $('help').querySelector('[data-close]').focus();});
on($('help'), 'click', e => {if (e.target === $('help') || e.target.closest('[data-close]')) {$('help').hidden = true; $('helpBtn').focus();}});
let rzT = 0; on(window, 'resize', () => {closeMenu(); clearTimeout(rzT); rzT = setTimeout(fitNames, 80);});
// TB500 캐시 받기(소유자 12-11 답 3, 머리 줄 C) = TB500 Review 조회와 같은 요청 → 스캔 목록 다시 → 호기 다시 채움
on($('devBtn'), 'click', () => io.devOpen?.());
if (!io.devOpen) $('devBtn').hidden = true;
on(host, 'ws:tb500cache', () => $('cacheBtn').click());   // 아래 TB500 결과의 [최신 캐시 받기] = 이 단추와 같은 일
let caching = false;
on($('cacheBtn'), 'click', async () => {
  if (caching || loading) return;
  caching = true; const b = $('cacheBtn'), t0 = b.textContent; b.disabled = true; b.textContent = '⟳ 받는 중';
  try {
    const r = (await desktop.request('tb500_cache_update', {}, v => {if (v.message) b.title = v.message;}).promise).tb500;
    const line = (lab, x) => lab + ': ' + (x.status === 'imported' ? `${x.name} 받음` : x.status === 'latest' ? `이미 최신(${x.name})` : x.message || x.status);
    if (U0.length) {takeS1(await call('ws_rescan')); render();}
    io.tb5?.(ROOTS.filter(x => x.tb).map(x => ({lot: x.tb.lot, sm: x.tb.sm || '', folder: x.p})), true);
    toast(line('Camtek', r.camtek) + ' / ' + line('KLA', r.kla) + (U0.length ? '. 호기를 다시 채웠습니다.' : ''));
  } catch (e) {fail(e);}
  finally {caching = false; b.disabled = false; b.textContent = t0; b.title = 'TB500 Review 조회의 [OneDrive 에서 최신 캐시 받기]와 같음. 받은 뒤 Wafer 마다 호기를 다시 채움';}
});

let step = 1, builtSig = '', reading = null, LOT = null;   // 과정(아래) 상태, 2 단계 그리기가 먼저 씀

// ##################################################################### 2 Wafer Stack (시안 1305). 시안 줄 = 그대로, 가짜 자료 자리 = 엔진(ws_layer, ws_plan, ws_apply, ws_judge, ws_photo, ws_save)
// ===================================================================== TB500 맵(Die 칸), 좌표
const TB500={device:'TB500',diameter:300,edge:3,die:{w:37.248,h:44.905},layers:L.map(l=>[l.k,l.aoi])};
const LAYERS=TB500.layers.map(l=>l[0]),NL=LAYERS.length;let WR=TB500.diameter/2;   // WR, MM = 디바이스 지름(mkDie)
let DX=37248,DY=44905,DIE=[],DIES=[],DIX=new Map(),K2=[86.5,44815];   // Die 칸, 크기 = Lot 마다 엔진 맵(mkDie)
// 좌표: 엔진 = Camtek 기준(KLA = kla_to_cam), 화면 = 시안처럼 KLA 기준. Camtek x = KLA x + 86.5, Camtek y = 44,815 − KLA y(엔진 k2c)
const K2C=([x,y])=>[x+K2[0],K2[1]-y],C2K=([x,y])=>[x-K2[0],K2[1]-y];
const KCW=v=>v&&[v[0],-v[1]];   // 엔진 차이(위 − 아래, Camtek 기준) → KLA 기준(y 뒤집힘)
// 좌우 반전 Layer = 엔진이 반전해 줌(Die, Die 안 좌표). 글의 좌표 = 장비가 적은 값(d.raw)
const dieXY=d=>{const r=d.raw||d;return[r.X,r.Y];};
const sl=s=>s==null?'없음':two(s);   // Slot 모름(Camtek 만, 빈칸 자리를 못 맞춤) = 없음
const chList=()=>[...new Set(Wf().layers[layer].D.map(d=>d.ch).filter(c=>c!=null))].sort((a,b)=>a-b);   // KLA 채널 = 자료에 있는 것(시안 = 1 ~ 4)
const chCol=c=>{const n=MACH_PAL.length;return MACH_PAL[(((c-1)%n)+n)%n];};
const KCN={};   // KLA 분류 번호 → 이름(CLASSLOOKUP, 없으면 빈칸)
let EIX={},WIX={},KEYS={K:[],CS:[],CR:[]};   // EIX[Layer 번호][엔진 결함 번호] = 결함, WIX[Wafer ID] = 화면 Wafer 번호, KEYS = 분류 차례(색)
const FONT=ST?'':`@font-face{font-family:'Pretendard';src:url('${location.origin}/fonts/PretendardVariable.woff2') format('woff2');font-weight:45 920;font-display:swap}`;
const popHead=()=>`<meta charset="utf-8"><style>${FONT}${css}</style>`;   // 새 창 = 같은 CSS(body = .wsf)
const um=v=>(Math.round(v*10)/10).toLocaleString('en-US',{minimumFractionDigits:1,maximumFractionDigits:1});
// 위치 = 줄마다 Die, Camtek 기준, KLA 기준(소유자 12-10 넷째 12). 둘 다 보정 전: 적은 장비 값 그대로, 다른 장비 = 기본 값으로 바꾼 값(흐리게)
// 줄 = 이름 칸 + 값 칸(값이 시작하는 자리를 맞춤, 소유자 12-11 시험판 피드백 7)
function posHtml(d,ven){if(!d)return'';const [X,Y]=dieXY(d),r=(a,b)=>`<span class="pl">${a}</span><span>${b}</span>`,fl=d.raw?`<span class="cv fl">지도 = 좌우 반전해 봄 (Notch 아래 기준)</span>`:'';
  if(d.noPos)return`<span class="pgr">${r('<b>Die</b>',`(${X}, ${Y})`)}<span class="na fl">위치 없음 (사진 이름에 Die 안 숫자 없음)</span></span>`;
  const k=(d.raw||d).pos,me=ven==='KLA',v=(a,on)=>on?`<span class="nw">${um(a[0])}, ${um(a[1])} µm</span>`:`<span class="cv nw" title="기본 값으로 바꾼 값, 보정 전">${um(a[0])}, ${um(a[1])} µm</span>`;
  return`<span class="pgr">${r('<b>Die</b>',`(${X}, ${Y})`)}${r('<b>Camtek</b> 기준',v(K2C(k),!me))}${r('<b>KLA</b> 기준',v(k,me))}${fl}</span>`;}
const posTxt=(d,ven)=>{if(!d)return'';const [X,Y]=dieXY(d);if(d.noPos)return`Die (${X}, ${Y}), 위치 없음`;const k=(d.raw||d).pos,p=ven==='KLA'?k:K2C(k);return`Die (${X}, ${Y}), ${ven==='KLA'?'KLA':'Camtek'} 기준 ${um(p[0])}, ${um(p[1])} µm`;};

const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),hyp=(x,y)=>Math.hypot(x,y);
const med=a=>{const s=a.slice().sort((x,y)=>x-y),m=s.length>>1;return s.length%2?s[m]:(s[m-1]+s[m])/2;};

// ===================================================================== 판정 설정(⚙ 창). 설정에서 뺀 숫자 = 안에서 고정(12-09)
let CFG0={cand:300,judge:50,chk:300,skip:false},FIX={circ:25,incl:50,minDef:3,minWaf:2,border:150};   // border = 판정 경계(4D, 엔진 BORDER)
let CFG={...CFG0},PEND=null,banOff=false;const CFGH=[];   // CFGH = 다시 계산 전 설정 차례(↶ 되돌리기 = 마지막 것부터, 12-11 셋째)
let MSG='같은 결함 사진 2개 매칭 → 자동 보정';

// ===================================================================== Layer 매칭 = 자료 있는 이웃 Layer 둘(Lot 전체에 자료 없는 Layer = 건너뜀)
let T=[],LP=[],PR=[],CUM=[];
const DL=(l,w)=>LOT.wafers[w].layers[l].D;
const KEY=d=>d.w+':'+d.die;
// Status 파일 = 관통(사슬 맨 아래 포함), 수동 보정 전 후보, 관통 판정 확인 필요 사진만(시안 1442)
const phKeep=d=>d.j?.st==='t'||d.j?.st==='c'||(t=>t&&t.tracks[t.tid[d.l][d.i]]?.ls.length>1)(T[d.w]);
const RO=!!ST,phOk=d=>!RO||phKeep(d);
const dOf=(lo,u)=>[u.pos[0]-lo.pos[0],u.pos[1]-lo.pos[1]];
const isMan=p=>p.cls.st==='few'||p.cls.st==='far';   // 수동 보정 필요(사진 매칭으로 보정 값을 구하는 Layer 매칭)
const curCorr=p=>p?p.corr:null;   // 지금 보정 값 = 엔진(자동 보정 = 보정 초점, 수동 보정 = 고른 매칭)
const pname=p=>`${LAYERS[p.a]} ↔ ${LAYERS[p.b]}${p.many?` (${tn(p.ta)} → ${tn(p.tb)})`:''}`;
function pstat(p){if(!p)return{k:'none',t:'맨 아래'};const st=p.cls.st;
  if(st==='map')return{k:'map',t:'맵이 다름'};
  // 수동 보정 매칭 1개 = 2개를 못 골라 기준 사진을 모두 정하고 1개로 보정(소유자 12-11 넷째, 정확하지 않은 보정 = 따로 표시), 0개 = 관통 없음(사람이 정함)
  if(p.applied&&isMan(p)){const n=[...p.pick.values()].filter(u=>u!=='none').length;return n>1?{k:'conf',t:'수동 보정'}:n?{k:'one',t:'수동 보정 (매칭 1개)'}:{k:'none',t:'관통 없음'};}
  if(st==='auto')return{k:'auto',t:'자동 보정'};
  if(isMan(p))return{k:'fix',t:'수동 보정 필요'};
  return{k:'none',t:'관통 없음'};}
// 사람이 할 일(소유자 12-11 이름): 수동 보정 필요 = 자동 보정 안 됨(보정 못 함, 기본 값과 많이 다름), 관통 판정 확인 필요 = 보정은 됐는데 판정 경계 결함이 남음
const fixes=()=>PR.filter(p=>isMan(p)&&!p.applied),jcs=()=>PR.filter(p=>curCorr(p)&&counts(p).c>0);
const needs=()=>PR.filter(p=>fixes().includes(p)||jcs().includes(p));
const jcNow=p=>!!curCorr(p)&&counts(p).c>0;
// 이 Layer 가 위인 Layer 매칭 중 Wafer w 의 것(호기 짝마다). 두 Layer 모두 자료 있는 Wafer = 그 호기 짝, 한쪽만 = 아는 호기가 같은 짝 중 Wafer 가 많은 것
function grpOf(b,w){const G=PR.filter(p=>p.b===b);if(!G.length)return null;const g=G.find(p=>p.ws.has(w));if(g)return g;
  const x=LOT.wafers[w].layers,a=G[0].a,m=G.filter(p=>(!x[a].fm||p.ta===x[a].tool)&&(!x[b].fm||p.tb===x[b].tool));
  return(m.length?m:G).reduce((p,q)=>q.ws.size>p.ws.size?q:p);}
const pairOf=(l,w=wafer)=>grpOf(l,w);
// 위 결함 수: t 관통, f 수동 보정 전 후보, c 관통 판정 확인 필요, p 위치 없음, a 맵이 다름
function counts(p,w){const o={N:0,t:0,f:0,c:0,p:0,a:0};if(!p)return o;
  for(const k of p.ws){if(w!=null&&k!==w)continue;for(const u of DL(p.b,k)){o.N++;const s=u.j?.st==='c'&&!u.j.bd?'f':u.j?.st;if(s in o)o[s]++;}}return o;}
const gTxt=G=>`Die 전체에서 찾은 기본 값 밖 보정 초점(기본 값과 ${dtx(hyp(...G.c))}, 관통 결함 ${G.spots}개, Wafer ${G.wafers}장)`;
function reason(p,kind){const C=p.cls,m=`자동 보정 기준(${FIX.minDef}개, Wafer ${FIX.minWaf}장) 미달`;
  if((kind||(manNow(p)?'fix':'jc'))==='fix'){
    if(C.st==='few')return`기본 값 ${CFG.cand} µm 안 보정 초점: 관통 결함 ${C.F.spots}개, Wafer ${C.F.wafers}장 → ${m}.${C.G?` ${gTxt(C.G)}도 후보에 넣음(추천만).`:''}`;
    if(C.st==='far')return`기본 값 ${CFG.cand} µm 안 매칭 없음. ${gTxt(C.G)} → 기본 값 밖이라 자동 보정 안 함, 사람이 사진으로 정함.`;}
  const c=counts(p).c;return c?`보정 뒤 가장 가까운 아래 결함이 관통 판정 범위(${CFG.judge} µm) 밖 ~ ${FIX.border} µm 안: ${c}개 → 그 결함만 사진으로 관통 판정 확인`:'';}
const manNow=p=>isMan(p)&&!p.applied;
const qTitle=(p,kind)=>(kind||(manNow(p)?'fix':'jc'))==='fix'?({few:'보정 못 함',far:'기본 값과 많이 다름'})[p.cls.st]:'판정 경계';
const dtx=v=>v>=1000?`${(v/1000).toFixed(1)} mm`:`${Math.round(v)} µm`;
const lkey=d=>`${d.w}:${d.id}`;

// ===================================================================== 읽은 Lot = 엔진 결함 줄(ws_layer) + 판정(_result). 시안 buildLot, rejudge 자리
async function rowsOf(k){const rows=[];let raw=[],total=1;   // 한 번에 4만 줄까지(엔진 MAX_ROWS) = total 까지 되풀이
  while(rows.length<total){const r=await call('ws_layer',{key:k,start:rows.length});total=r.total;raw=r.raw;if(!r.rows.length)break;for(const x of r.rows)rows.push(x);}
  return{rows,raw};}
// Die 칸 = 모든 Layer 맵(.txt) 합 + 결함 Die, 크기 = 장비 값 Layer → 다른 Layer → 37,248 × 44,905 µm. 가운데 = Die 칸 가운데
function mkDie(r,R){
  // 디바이스 = 엔진이 Lot 에 맞춘 Wafer Map 환경 설정(없으면 TB500): 이름, 지름, Die 크기. Die 크기 = 장비 값 Layer → 저장된 디바이스 → 다른 Layer → TB500
  const P=r.deviceProfile||{},ly=r.layers,pl=ly.find(x=>x.pitchHow==='장비 값'&&x.pitch),pp=r.deviceHit&&P.pitchX>0&&P.pitchY>0?[P.pitchX,P.pitchY]:null,pa=ly.find(x=>x.pitch);
  [DX,DY]=pl?pl.pitch:pp||(pa?pa.pitch:[37248,44905]);K2=r.k2c||[86.5,44815];
  TB500.device=P.device||'TB500';TB500.diameter=P.diamMm>0?P.diamMm:300;WR=TB500.diameter/2;MM=SD/TB500.diameter;
  const cells=new Set();for(const x of ly)for(const m of Object.values(x.maps||{}))for(const [X,Y] of m)cells.add(X+','+Y);
  const nomap=!cells.size;for(const x of ly)for(const q of R[x.key].rows)cells.add(q[1]+','+q[2]);
  let X0=Infinity,X1=-Infinity,Y0=Infinity,Y1=-Infinity;
  for(const k of cells){const [X,Y]=k.split(',').map(Number);if(X<X0)X0=X;if(X>X1)X1=X;if(Y<Y0)Y0=Y;if(Y>Y1)Y1=Y;}
  if(!cells.size){X0=X1=Y0=Y1=0;cells.add('0,0');}
  const cx=(X0+X1+1)/2,cy=(Y0+Y1+1)/2;
  // shortcut: 맵 .txt 가 하나도 없으면 결함 Die 범위만 채움(웨이퍼 원 안, 가장자리 3 mm 뺌), 맵이 오면 그 맵 그대로
  const rin=(WR-TB500.edge)*1000;
  if(nomap)for(let X=X0;X<=X1;X++)for(let Y=Y0;Y<=Y1;Y++){const x0=(X-cx)*DX,y0=(Y-cy)*DY;if([[x0,y0],[x0+DX,y0],[x0,y0+DY],[x0+DX,y0+DY]].every(([a,b])=>Math.hypot(a,b)<=rin))cells.add(X+','+Y);}
  DIE=[...cells].map(k=>k.split(',').map(Number)).sort((a,b)=>a[1]-b[1]||a[0]-b[0]).map(([X,Y],i)=>({i,X,Y,x0:(X-cx)*DX,y0:(Y-cy)*DY}));
  DIX=new Map(DIE.map(d=>[d.X+','+d.Y,d.i]));DIES=DIE.map(d=>[d.x0/1000,d.y0/1000]);TB500.die={w:DX/1000,h:DY/1000};mkDieP();
}
function buildLot(r,R){
  mkDie(r,R);for(const k in KCN)delete KCN[k];
  const lay=Object.fromEntries(r.layers.map(x=>[x.key,x]));WIX=Object.fromEntries(r.order.map((id,w)=>[id,w]));EIX={};
  const empty=()=>({vendor:'',fm:'',kind:'',units:[],D:[],X:0,u:null,tool:'',flip:false,y:false,bb:new Map()});
  const wafers=r.order.map(id=>({slot:r.slots[id]??null,id,layers:LAYERS.map(empty)})),ks={K:new Set(),CS:new Set(),CR:new Set()};
  LAYERS.forEach((k,l)=>{const x=lay[k];EIX[l]=[];if(!x)return;
    const fm=x.eq==='KLA'?'K':x.sk==='scan'?'CS':'CR',u={name:x.folder,kind:x.sk,ven:x.eq,path:x.path},{rows,raw}=R[k],pm=x.pitchHow==='장비 값',r1=a=>Math.round(a*10)/10;
    let s=0;if(x.flip){let a=Infinity,b=-Infinity;const see=v=>{if(v<a)a=v;if(v>b)b=v;};for(const m of Object.values(x.maps||{}))for(const [X] of m)see(X);if(a===Infinity)for(const q of rows)see(q[1]);s=a+b;}
    const per=new Map();
    rows.forEach((q,ei)=>{const [wid,X,Y,cx,cy,cls,ph,rec,engr,tool,rv,row,g]=q,w=WIX[wid];if(w==null)return;
      const noPos=cx==null||cy==null,v=n=>rv[raw.indexOf(n)];
      const d={l,w,ei,i:0,id:0,row,X,Y,die:DIX.get(X+','+Y),pos:noPos?[NaN,NaN]:C2K([cx,cy]),noPos,photo:true,file:ph,img:[ph],src:x.folder,rec,engr:!!engr,tool,x:NaN,y:NaN,j:null,g:g||null};   // g = 흑백 프레임만(엔진 gray)
      if(fm==='K'){const cn=v('CLASSNUMBER')??0;Object.assign(d,{did:v('DEFECTID'),xs:v('XSIZE'),ys:v('YSIZE'),it:v('INTENSITY'),ch:v('CHANNELID'),clu:v('CLUSTERNUMBER')||0,cls:cn});
        if(!(cn in KCN)||!KCN[cn])KCN[cn]=String(cls)!==String(cn)?String(cls):'';ks.K.add(cn);}
      else if(fm==='CS'){const px=v('px')||0;Object.assign(d,{file:'Surface.flt',wd:r1((v('BlobBreadth')||0)*px),ln:r1((v('BlobLength')||0)*px),ar:r1((v('area')||0)*px*px),cls:String(cls)});ks.CS.add(d.cls);}
      else{d.cls=String(cls);ks.CR.add(d.cls.split(', ')[0]);}
      if(x.flip)d.raw={X:s-X,Y,pos:noPos?[NaN,NaN]:!pm?d.pos:fm==='K'?[v('XREL'),v('YREL')]:C2K([v('x'),v('y')])};   // 엔진 반전 전 = 장비가 적은 값
      EIX[l][ei]=d;(per.get(w)||per.set(w,[]).get(w)).push(d);});
    for(const D of per.values())D.forEach((d,k)=>{d.i=k;d.id=k+1;});
    for(const [wid,tool] of Object.entries(x.has||{})){const w=WIX[wid];if(w!=null)wafers[w].layers[l]={vendor:x.eq,fm,kind:x.sk,units:[u],D:per.get(w)||[],X:(x.nxw||{})[wid]||0,u,tool,flip:!!x.flip,y:(x.y100||[]).includes(wid),
      bb:new Map(Object.entries((x.badBins||{})[wid]||{}).map(([k,b])=>[DIX.get(k),String(b)]).filter(q=>q[0]!=null))};}});
  FM.K.keys=KEYS.K=[...ks.K].sort((a,b)=>a-b);FM.CS.keys=KEYS.CS=[...ks.CS].sort();FM.CR.keys=KEYS.CR=[...ks.CR].sort();
  LOT={lot:r.name,device:TB500.device,wafers,r,R};
  LP=LAYERS.map((_,l)=>l).filter(l=>wafers.some(x=>x.layers[l].fm));
  CFGH.length=0;PEND=null;banOff=false;LAB.vd={};LAB.key='';phReset();pwClose();
  wafer=Math.max(0,Math.min(wafer,wafers.length-1));if(!LP.includes(layer))layer=LP.length?LP[LP.length-1]:NL-1;   // 자료 없는 Layer 로 열지 않음(시안 = 모든 Layer 자료 있음)
  judgeLot(r);renderPitchBan(r);
  sel=null;hiTrack=-1;hovS=null;mo=null;qt=null;maps.ready=false;DV.key='';DV.chk.clear();
  buildSlots();
}
// 판정 = 엔진(_result). Layer 매칭(PR), 결함마다 j, 맨 아래 Layer 까지 더한 보정 값(CUM = 엔진 base), 관통 사슬(trackW = 시안)
let JV=0;   // 판정 차례(자세히 보기 리스트를 다시 만들지 정함)
function judgeLot(r){
  JV++;LOT.r=r;CFG={...r.cfg,skip:!!r.skipMapOnly};CFG0={...r.cfg0,skip:false};FIX={...r.fixed};MSG=r.msg;
  const li=k=>LAYERS.indexOf(k),E=(l,i)=>i==null||l<0?null:EIX[l]?.[i]||null;
  const foc=(F,a,b)=>F&&{c:KCW(F.c),spots:F.spots,wafers:F.wafers,defs:F.defs,n:F.n,m:(F.members||[]).map(([i,j])=>({lo:E(a,i),up:E(b,j)})).filter(x=>x.lo&&x.up)};
  const pk=(m,a,b)=>new Map((m||[]).map(([i,j])=>[E(a,i),j==null?'none':E(b,j)]).filter(([lo,u])=>lo&&u));
  const unit=l=>LOT.wafers.find(w=>w.layers[l].u)?.layers[l].u||{name:LAYERS[l],kind:'',ven:''};
  PR=r.pairs.map((q,i)=>{const a=li(q.lo),b=li(q.up);
    const card=c=>({lo:E(a,c.lo),rec:E(b,c.rec),cs:c.cands.map(([j,dd,out])=>({u:E(b,j),dd,out:!!out})).filter(o=>o.u)});
    const srt=A=>A.filter(c=>c.lo).sort((x,y)=>x.lo.w-y.lo.w||x.lo.die-y.lo.die||x.lo.id-y.lo.id);
    return{i,id:q.id,a,b,ua:unit(a),ub:unit(b),ta:q.loTool,tb:q.upTool,ws:new Set(q.wafers.map(w=>WIX[w]).filter(w=>w!=null)),many:q.many,map:q.map,
      cls:{st:q.st,F:foc(q.F,a,b),G:foc(q.G,a,b),why:q.why,Q:q.nQ?{length:q.nQ}:null},pick:pk(q.picks,a,b),jpick:pk(q.jpicks,a,b),applied:q.applied,
      corr:KCW(q.corr),mode:q.mode,drop:q.drop.map(i=>E(a,i)).filter(Boolean),cards:{fix:srt(q.cards.fix.map(card)),jc:srt(q.cards.jc.map(card))}};});
  for(const l of LAYERS.keys())for(const d of EIX[l]||[])if(d)d.j=null;
  for(const [k,R] of Object.entries(r.res)){const l=li(k);if(l<0)continue;const lo0=PR.find(p=>p.b===l)?.a??-1;
    for(let i=0;i<R.st.length;i++){const d=EIX[l][i];if(!d)continue;const s=R.st[i],x=R.x[i]||{},j={st:s==='f'?'c':s};   // 엔진 f = 수동 보정 전 후보 = 시안 c(bd 없음)
      if(s==='c')j.bd=true;
      if(R.lo[i]!=null){const ll=R.ll[i]!=null?li(R.ll[i]):lo0,lo=E(ll,R.lo[i]);if(lo){j.lo=lo;j.ll=ll;}}
      if(R.dd[i]!=null)j.dd=R.dd[i];
      if(x.y)j.y=true;if(x.gap)j.gap=true;if(x.out)j.out=true;
      if(x.nj){const q=x.nj==='-'?null:PR.find(p=>p.id===x.nj);j.nj=q?`바로 아래 Layer 에 이 Wafer 자료 없음, 사이 Layer 매칭 ${pname(q)} 보정 값 없음 (그 Layer 매칭을 보정하면 판정)`:'아래 Layer 에 이 Wafer 자료 없음';}
      d.j=j;}}
  for(const l of LAYERS.keys())for(const d of EIX[l]||[])if(d&&!d.j)d.j={st:d.noPos?'p':'n'};
  const NW=LOT.wafers.length;CUM=LAYERS.map((k,l)=>LOT.wafers.map(w=>KCW(r.base?.[k]?.[w.id])||[0,0]));
  const B=d=>[DIE[d.die].x0+d.pos[0]-CUM[d.l][d.w][0],DIE[d.die].y0+d.pos[1]-CUM[d.l][d.w][1]];
  for(let w=0;w<NW;w++)for(const l of LP)for(const d of DL(l,w))if(!d.noPos){const [x,y]=B(d);d.x=x/1000;d.y=y/1000;}
  T=LOT.wafers.map((_,w)=>trackW(w));
}

// 관통 사슬: ls = Layer, idx = 그 Layer 의 결함, lk = 아래와 이은 판정(t 관통, f 수동 보정 전 후보, c 관통 판정 확인 필요). 같은 위치(사진 여럿, Recipe 2) = 같은 사슬, 점 없음
const stK=j=>j?.st==='c'&&!j.bd?'f':j?.st;
function trackW(w){
  const lay=LOT.wafers[w].layers,tid=lay.map(x=>new Int32Array(x.D.length).fill(-1)),tracks=[],same=lay.map(x=>new Uint8Array(x.D.length));
  for(let l=0;l<NL;l++)lay[l].D.forEach((d,k)=>{const j=d.j;
    if(j&&j.lo&&(j.st==='t'||j.st==='c')){const t=tid[j.ll][j.lo.i];if(t>=0){const T=tracks[t],e=T.ls[T.ls.length-1];
      if(e===l){tid[l][k]=t;same[l][k]=1;T.same++;return;}
      if(e===j.ll){T.ls.push(l);T.idx.push(k);T.lk.push(stK(j));T.to=l;tid[l][k]=t;return;}}}
    tid[l][k]=tracks.push({from:l,to:l,ls:[l],idx:[k],lk:[],same:0})-1;});
  const stats=lay.map(({D,X},l)=>{const s={n:D.length,inn:0,fx:0,jc:0,np:0,a:0,out:null,x:X||0};for(const d of D){const t=stK(d.j);if(t==='t')s.inn++;else if(t==='f')s.fx++;else if(t==='c')s.jc++;else if(t==='p')s.np++;else if(t==='a')s.a++;}return s;});
  LP.forEach((l,k)=>{const up=LP[k+1];if(up==null)return;const lo=new Set();for(const d of lay[up].D)if(d.j?.st==='t'&&d.j.ll===l)lo.add(d.j.lo);stats[l].out=lay[l].D.length?lo.size:null;});
  const long=tracks.map((t,i)=>({t,i})).filter(o=>o.t.ls.length>1).sort((a,b)=>b.t.ls.length-a.t.ls.length||a.t.from-b.t.from);
  return{tid,same,tracks,stats,long,total:stats.reduce((s,v)=>s+v.n,0),carried:stats.reduce((s,v)=>s+v.inn,0),fx:stats.reduce((s,v)=>s+v.fx,0),jc:stats.reduce((s,v)=>s+v.jc,0),np:stats.reduce((s,v)=>s+v.np,0),x:stats.reduce((s,v)=>s+v.x,0)};
}
// 같은 위치 묶음 = 같은 아래 결함 + 같은 판정(관통, 수동 보정 전 후보, 관통 판정 확인 필요), 2개 이상
function groupOf(d){const j=d.j;if(!j||!j.lo||(j.st!=='t'&&j.st!=='c'))return null;const g=DL(d.l,d.w).filter(v=>v.j&&v.j.lo===j.lo&&v.j.st===j.st);return g.length>1?g:null;}

// ===================================================================== 움직임: 스프링 + 시간 곡선, rAF 고리 하나, 움직일 것이 없으면 쉰다
// 시안 전용: PC 의 '애니메이션 줄이기'(Windows 애니메이션 효과 끔)가 켜져 있어도 움직임을 보여 줌(소유자 12-05 '움직임이 안 됨'). 앱은 이 설정을 따름
const RMQ=RM,SPR=[];
const sp=(v,k=260,c=24,m=3)=>{const s={v,t:v,u:0,k,c,at:0,m};SPR.push(s);return s;};   // m = 다시 그릴 칸(1 스택, 2 Top view)
// CSS cubic-bezier 와 같은 곡선(시간 0~1 → 진행 0~1)
const bez=(x1,y1,x2,y2)=>{const co=(p1,p2)=>{const c=3*p1,b=3*(p2-p1)-c;return[1-c-b,b,c];},[ax,bx,cx]=co(x1,x2),[ay,by,cy]=co(y1,y2);
  return t=>{if(t<=0)return 0;if(t>=1)return 1;let u=t;for(let i=0;i<8;i++){const x=((ax*u+bx)*u+cx)*u-t,d=(3*ax*u+2*bx)*u+cx;if(Math.abs(x)<1e-6||!d)break;u=Math.min(1,Math.max(0,u-x/d));}return((ay*u+by)*u+cy)*u;};};
let raf=0,lastT=0,rafWin=window,need=3;
const RW=()=>pop&&!pop.closed&&document.visibilityState==='hidden'?pop:window;   // 원래 창을 내려 두어도 새 창 스택은 움직이게
function kick(m=3){need|=m;if(!raf){lastT=0;rafWin=RW();raf=rafWin.requestAnimationFrame(tick);}}
function tick(){
  if(!inPop()&&!W.offsetWidth){raf=0;need=3;return;}   // 탭이 숨음(KEEP) = 쉼, 다시 보이면 para:tab 에서 kick
  const t=performance.now(),dt=lastT?Math.min(.034,Math.max(0,(t-lastT)/1000)):1/60;lastT=t;let live=false,m=need;need=0;   // 두 창의 rAF 시각은 기준이 달라 이 창 시계를 씀
  for(const s of SPR){
    if(s.v===s.t&&!s.u)continue;
    if(t<s.at){live=true;continue;}
    m|=s.m;
    if(RM.matches){s.v=s.t;s.u=0;continue;}
    for(let n=0;n<2;n++){const a=s.k*(s.t-s.v)-s.c*s.u;s.u+=a*dt/2;s.v+=s.u*dt/2;}
    if(Math.abs(s.t-s.v)<.004&&Math.abs(s.u)<.004){s.v=s.t;s.u=0;}else live=true;
  }
  if((m&1)&&flip.v>0)m|=2;   // 기울어진 Top view = 스택 각도를 따라감(view)
  if(paintFly(t)){live=true;m=3;}   // 날아가는 판이 끝나는 그림과 Top view 가 같은 틀에 그려져야 끊김이 없음(먼저)
  if(m&1)paintStack();if(m&2||qt)paintTop(t);
  if(qt)live=true;
  if(live){rafWin=RW();raf=rafWin.requestAnimationFrame(tick);}else raf=0;
}

// ===================================================================== 상태
const cssv=getComputedStyle(W),tok=n=>cssv.getPropertyValue(n).trim();
const C={chk:tok('--chk'),fix:tok('--fix'),carry:tok('--map-carry'),nw:tok('--map-new'),line:tok('--line'),strong:tok('--line-strong'),sunk:tok('--bg-sunken'),t1:tok('--text-1'),t2:tok('--text-2'),t3:tok('--text-3'),brand:tok('--brand'),edge:tok('--slate-100'),wash:'rgba(238,242,244,.62)',gray:tok('--grey-600'),bb:tok('--map-bad')};
const MACH_PAL=['#1f77b4','#2a9d8f','#e07b39','#7b5ea7','#3a7d44','#c44e7a','#5b8fc7','#b8860b','#17859b','#8c564b'];   // 앱 batchData.MACH_PAL 앞쪽(분류 색)
let wafer=0,layer=NL-1,hov=-1,inStage=false,sel=null,hiTrack=-1;   // sel = {l, k(-1 = 이 Layer 에 없음), t(트랙), x, y}
const Wf=()=>LOT.wafers[wafer],Tr=()=>T[wafer];
const pct=(a,b)=>b?(a/b*100).toFixed(1)+'%':'-';

// ===================================================================== 스택(캔버스 하나, 맵 그림은 웨이퍼를 바꿀 때만 다시 그림)
// 구도 = 돌리기(sYaw), 기울기(sTilt), 확대(sZoom), 이동(sPx, sPy). 모두 스프링이라 끌다 놓아도 부드럽게 멈춤
const A0=62*Math.PI/180,B0=-45*Math.PI/180,K0=Math.cos(A0),V0=Math.sin(A0),AMIN=4*Math.PI/180,AMAX=86*Math.PI/180;
const VW=400,SD=210,SR=SD/2,SS=2,G0=20,EX=64;
let VH=470,G1=0;   // 칸이 세로로 길면 VH 를 늘려 빈자리 없이(400 × 470 ~ 760)
const gap1=()=>Math.min(56,(VH-56-SD*K0-EX*V0)/(NL-1)/V0);G1=gap1();
const stage=sr.querySelector('.stage'),scv=stage.querySelector('canvas'),sctx=scv.getContext('2d'),stip=stage.querySelector('.tip');
const zs=LAYERS.map((_,l)=>sp(l*G0,260,24,1)),drop=LAYERS.map(()=>sp(0,220,22,1));
const sYaw=sp(B0,300,30,1),sTilt=sp(A0,300,30,1),sZoom=sp(1,300,30,1),sPx=sp(0,300,30,1),sPy=sp(0,300,30,1);
let locked=false;   // 고정: 스택에서 다른 Layer 를 눌러도 바뀌지 않음(↑↓ 키, 오른쪽 목록, 결함 두 번 누르기로 바꾸면 고정이 따라감)
let pop=null,hovS=null;   // pop = 스택 새 창, hovS = 마우스 아래 결함 {l, k}
const inPop=()=>!!pop&&!pop.closed&&scv.ownerDocument===pop.document;
const wrap=a=>a-2*Math.PI*Math.round(a/(2*Math.PI));
const cam=t=>{const g=s=>t?s.t:s.v,A=g(sTilt),B=g(sYaw);return{K:Math.cos(A),V:Math.sin(A),B,cb:Math.cos(B),sb:Math.sin(B),S:g(sZoom),ox:VW/2+g(sPx),oy:VH/2+g(sPy)};};
const maps=LAYERS.map(()=>{const c=document.createElement('canvas');c.width=c.height=SD*SS;return c;});
let MM=SD/TB500.diameter,DIEP=new Path2D(),DIEM=new Path2D();   // DIEP = 스택 판(px), DIEM = mm(+y 위)
function mkDieP(){DIEP=new Path2D();DIEM=new Path2D();for(const [x,y] of DIES){DIEP.rect(x*MM,-(y+TB500.die.h)*MM,TB500.die.w*MM,TB500.die.h*MM);DIEM.rect(x,y,TB500.die.w,TB500.die.h);}}   // Die 배치 = Lot 마다(mkDie)
// Notch = 아래(TB500 고정, 판 좌표 +w 쪽). 판 = 원에서 Notch 자리만 V 로 파냄, 테두리도 같은 모양
const NA=.06,ND=9,DISK=new Path2D(),RIM=[];
DISK.arc(0,0,SR-.5,Math.PI/2+NA,Math.PI/2-NA+2*Math.PI);DISK.lineTo(0,SR-ND);DISK.closePath();
for(let i=0;i<=72;i++){const a=Math.PI/2+NA+(2*Math.PI-2*NA)*i/72;RIM.push([SR*Math.cos(a),SR*Math.sin(a)]);}
RIM.push([0,SR-ND]);
const PTS=[[C.nw,'n',1.3],[C.fix,'f',1.8],[C.chk,'c',1.8],[C.carry,'t',2.1]];
// 관통 사슬 맨 아래 결함 = 바로 위와 관통으로 이어지면 관통 색(소유자 12-11 시험판 피드백 1)
const chainLo=d=>{const t=T[d.w],id=t?.tid[d.l]?.[d.i];return id>=0&&t.tracks[id].from===d.l&&t.tracks[id].idx[0]===d.i&&t.tracks[id].lk[0]==='t';};
const stOf=d=>{const k=stK(d.j);return k==='t'||k==='c'||k==='f'?k:chainLo(d)?'t':'n';};   // f = 수동 보정 전 후보, c = 관통 판정 확인 필요
// s = 점, 선을 가늘게(확대해도 점이 화면에서 너무 커지지 않게)
const ptPaths=(l,s)=>PTS.map(([col,st,r])=>{r/=s;const p=new Path2D();
  Wf().layers[l].D.forEach(d=>{if(!d.noPos&&stOf(d)===st){p.moveTo(d.x*MM+r,-d.y*MM);p.arc(d.x*MM,-d.y*MM,r,0,7);}});return[col,p];});
const bbP=L=>{if(!L.bb.size)return null;if(!L.bbP){L.bbP=new Path2D();for(const i of L.bb.keys()){const [x,y]=DIES[i];L.bbP.rect(x,y,TB500.die.w,TB500.die.h);}}return L.bbP;};
const bbAt=(L,x,y)=>{for(const [i,b] of L.bb){const [x0,y0]=DIES[i];if(x>=x0&&x<x0+TB500.die.w&&y>=y0&&y<y0+TB500.die.h)return[i,b];}return null;};
const bbTip=(i,b)=>`<b>사진 없는 불량 Bin</b><br>Die (${DIE[i].X}, ${DIE[i].Y}), Bin ${esc(b)}<br>wafer map 에만 있음, 결함 사진 없음`;
function face(c,s,ps,L){c.save();c.clip(DISK);c.fillStyle='#fff';c.fill(DISK);const b=bbP(L);if(b){c.save();c.scale(MM,-MM);c.fillStyle=C.bb;c.fill(b);c.restore();}c.lineWidth=.7/s;c.strokeStyle=C.line;c.stroke(DIEP);for(const [col,p] of ps){c.fillStyle=col;c.fill(p);}c.restore();}
function noData(c){c.save();c.clip(DISK);c.fillStyle=C.sunk;c.fill(DISK);c.setLineDash([3,3]);c.lineWidth=.7;c.strokeStyle=C.strong;c.stroke(DIEP);c.restore();}   // 이 Wafer 자료가 없는 Layer = 빈 판
function drawMaps(){
  for(let l=0;l<NL;l++){const c=maps[l].getContext('2d');c.setTransform(SS,0,0,SS,SR*SS,SR*SS);c.clearRect(-SR,-SR,SD,SD);Wf().layers[l].fm?face(c,1,ptPaths(l,1),Wf().layers[l]):noData(c);}
  crisp.key='';
}
// 확대하면 고른 Layer 만 벡터로 다시 그림(선명하게). 경로는 확대 단계가 바뀔 때만 다시 만듦
let crisp={key:'',s:1,p:null};
function crispFace(c,l,S){
  const b=Math.round(Math.log2(S)*2),key=`${wafer},${l},${b}`;
  if(crisp.key!==key){const s=Math.sqrt(2**(b/2));crisp={key,s,p:ptPaths(l,s)};}
  face(c,crisp.s,crisp.p,Wf().layers[l]);
}
const isOpen=()=>locked||inStage||hov>=0||hiTrack>=0;   // 오른쪽 칸 줄에 마우스를 올려도 펼침
const zTarget=()=>{const c=locked||hov<0?layer:hov,o=isOpen();return LAYERS.map((_,l)=>o?l*G1+(l>c?EX:0):l*G0+(l>layer?14:0));};
function layoutStack(){zTarget().forEach((v,l)=>zs[l].t=v);kick();}
// 판 위 점(u, w) → 스택 좌표(가운데 0, 확대 전). y = 그 Layer 판 가운데 높이
const proj=(v,u,w,y)=>[u*v.cb-w*v.sb,(u*v.sb+w*v.cb)*v.K+y];
let mvGap=0;   // 움직임 10: 누른 판 위 Layer 들이 올라가 벌어진 간격(스택 z). paintFly 가 틀마다 시간으로 정함
const yOf=(v,l)=>8+zs[NL-1].v*v.V/2-zs[l].v*v.V-drop[l].v-(mvGap&&mo&&l>mo.l?mvGap*v.V:0),al=l=>Math.max(0,1-drop[l].v/48);
const ptOf=(v,l,d)=>proj(v,d.x*MM,-d.y*MM,yOf(v,l));
function rimPath(v,y){const p=new Path2D();RIM.forEach(([u,w],i)=>{const [x,yy]=proj(v,u,w,y);i?p.lineTo(x,yy):p.moveTo(x,yy);});p.closePath();return p;}
function ell(c,y,r,K){c.beginPath();c.ellipse(0,y,r,r*K,0,0,7);}
// 움직임 1, 2 = 누른 판이 스택을 떠나 Top view 로 감: 그동안 스택의 그 판은 흐리게, 끝나 갈 때 돌아옴
function ghost(l){if(!mo||mo.kind===3||mo.kind===6||mo.kind===7||l!==mo.l)return 1;const p=(performance.now()-mo.t0)/mo.dur;if(mo.kind===10)return Math.min(1,Math.max(0,(p-.6)/.3));   // 10 = 빠져나간 자리는 비었다가 간격이 닫히며 돌아옴
  return p<.7?.2:.2+.8*Math.min(1,(p-.7)/.3);}
function paintStack(){
  if(!LOT)return;   // 2 단계를 열기 전
  const c=sctx,dpr=scv.width/VW,v=cam(),{K,V,S}=v,cur=hov>=0?hov:layer,tr=Tr(),open=isOpen();
  const fs=Math.min(1,VW/(scv.clientWidth||VW)),u=fs/S;   // 새 창에서 캔버스가 커져도 글자, 선, 점은 카드와 같은 화면 크기
  c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,VW,VH);
  c.setTransform(dpr*S,0,0,dpr*S,dpr*v.ox,dpr*v.oy);                                 // 이제부터 스택 좌표
  ell(c,yOf(v,0)+drop[0].v+14*V,SR*1.04,K);c.fillStyle='rgba(38,50,56,.07)';c.fill();  // 바닥 그림자(한 색)
  const sharp=dpr*S>SS*1.2;   // 기억해 둔 그림(SS 배)보다 크게 보이면 고른 Layer 는 벡터로
  // 펼치면 고른 Layer 만 진하고 맨 나중에 그림 = 돌리거나 확대해도 다른 Layer 에 가려지지 않음
  const drawLayer=l=>{
    const y=yOf(v,l),a=al(l)*ghost(l),dim=open&&l!==cur;if(a<=0)return null;
    c.globalAlpha=a*(dim?.14:1);
    ell(c,y+4.5*V,SR,K);c.fillStyle=C.edge;c.fill();                                   // 두께
    c.save();c.transform(1,0,0,K,0,y);c.rotate(v.B);
    if(l===cur&&sharp&&Wf().layers[l].fm)crispFace(c,l,S);else c.drawImage(maps[l],-SR,-SR,SD,SD);
    c.restore();
    const rim=rimPath(v,y);
    c.globalAlpha=a*(dim?.45:1);                                                       // 연한 Layer 도 테두리는 보여 자리를 알 수 있게
    c.lineWidth=(l===layer?2:1)*u;c.strokeStyle=l===layer?C.brand:C.strong;c.stroke(rim);
    if(!open&&sel&&l!==layer){c.globalAlpha=a;c.fillStyle=C.wash;c.fill(rim);}
    return rim;
  };
  // 관통 결함 = 선. 고른 결함이 있으면 그 선만, Layer 를 보면 그 Layer 를 지나는 선만 진하게
  const hot=t=>hiTrack>=0?t===hiTrack:sel?t===sel.t:open?tr.tracks[t].from<=cur&&tr.tracks[t].to>=cur:true;
  const focus=hiTrack>=0||!!sel||open,enter=Math.min(...drop.map(s=>Math.max(0,1-s.v/48)));   // 웨이퍼를 바꿀 때 Layer 가 다 내려앉은 뒤 선이 나타남
  const nr=4.5*u,ring=(q,x,y)=>{q.moveTo(x+nr,y);q.ellipse(x,y,nr,Math.max(nr*K,.8*u),0,0,7);};
  const P={cold:new Path2D(),hot:new Path2D(),dcold:new Path2D(),dhot:new Path2D(),fcold:new Path2D(),fhot:new Path2D(),nodes:new Path2D(),top:new Path2D()};
  for(const {t,i} of tr.long){const on=focus&&hot(i);let q=null;
    t.idx.forEach((k,n)=>{const l=t.ls[n],[x,y]=ptOf(v,l,Wf().layers[l].D[k]);if(q){const z=t.lk[n-1],p=z==='c'?(on?P.dhot:P.dcold):z==='f'?(on?P.fhot:P.fcold):(on?P.hot:P.cold);p.moveTo(q[0],q[1]);p.lineTo(x,y);}q=[x,y];if(on)ring(open&&l===cur?P.top:P.nodes,x,y);});}
  // 관통 판정 확인 필요로 이은 곳 = 주황 점선, 수동 보정 전 후보 = 빨강 점선(관통 수에는 넣지 않음)
  const nodes=()=>{c.globalAlpha=enter;c.strokeStyle=C.carry;c.lineWidth=1.4*u;c.stroke(P.nodes);};   // lines() 뒤 색, 흐림이 남지 않게
  const lines=a=>{for(const [s,h,col,dash] of [[P.cold,P.hot,C.carry,0],[P.dcold,P.dhot,C.chk,1],[P.fcold,P.fhot,C.fix,1]]){c.setLineDash(dash?[3*u,2.5*u]:[]);c.strokeStyle=col;c.globalAlpha=(focus?.16:.7)*enter*a;c.lineWidth=1.1*u;c.stroke(s);c.globalAlpha=enter*a;c.lineWidth=1.8*u;c.stroke(h);}c.setLineDash([]);};
  if(open){
    LAYERS.forEach((_,l)=>l!==cur&&drawLayer(l));
    lines(1);nodes();
    const rim=drawLayer(cur);
    // 고른 Layer 판 위로 선을 연하게 한 번 더 = 선이 판을 뚫고 이어져 보이고, 판의 그림도 그대로 읽힘
    if(rim){c.save();c.clip(rim);lines(.42);c.restore();}
    c.globalAlpha=enter;c.strokeStyle=C.carry;c.lineWidth=1.4*u;c.stroke(P.top);
  }else{LAYERS.forEach((_,l)=>drawLayer(l));lines(1);nodes();}
  if(hovS){const [x,y]=ptOf(v,hovS.l,Wf().layers[hovS.l].D[hovS.k]);c.globalAlpha=1;c.beginPath();c.ellipse(x,y,8*u,Math.max(8*u*K,2*u),0,0,7);c.lineWidth=1.6*u;c.strokeStyle=C.t1;c.stroke();}
  // 글자 = 화면 크기 그대로(확대, 새 창과 상관없이)
  c.setTransform(dpr,0,0,dpr,0,0);c.textBaseline='middle';
  const F=(w,px)=>`${w} ${px*fs}px Pretendard, "Malgun Gothic", sans-serif`;
  for(let l=0;l<NL;l++){const a=al(l);if(a<=0||!(open||l===layer))continue;
    const y=v.oy+S*yOf(v,l);c.globalAlpha=a;
    c.textAlign='right';c.fillStyle=l===cur||l===layer?C.t1:C.t2;c.font=F(l===layer?700:400,13);
    c.fillText(LAYERS[l],v.ox-S*SR-12*fs,y);
    c.textAlign='left';c.fillStyle=C.t2;c.font=F(700,11);
    {const x=Wf().layers[l];c.fillText(`${LP.includes(l)?kindShort(x):'건너뜀'}${x.fm?`  ${tr.stats[l].inn}/${tr.stats[l].n}`:''}${locked&&l===layer?'  고정':''}`,v.ox+S*SR+10*fs,y);}
  }
  // Notch 글자: 고른 Layer 판 안쪽, V 바로 옆(돌리면 같이 돎). 바깥에 쓰면 오른쪽 Layer 글자와 겹침
  const nl=open?cur:layer;
  if(al(nl)>0){const [nx,ny]=proj(v,0,SR-ND,yOf(v,nl)),dx=-v.sb,dy=v.cb*K,n=Math.hypot(dx,dy)||1;
    c.globalAlpha=al(nl);c.textAlign='center';c.fillStyle=C.t2;c.font=F(700,10);
    c.fillText('Notch',v.ox+S*nx-dx/n*22*fs,v.oy+S*ny-dy/n*9*fs);}
  c.globalAlpha=1;
  placeCo();
}
// 새 창 말풍선 = 고른 결함에서 선을 이어 정보(소유자 12-05). 스택을 돌리거나 확대해도 선이 결함을 따라감
const co=document.createElement('div');co.className='co';co.hidden=true;
co.innerHTML='<svg class="co-ln" aria-hidden="true"><line pathLength="1"/><circle r="5"/></svg><div class="co-b" role="status"></div>';stage.append(co);
let coKey='',coSide=1;
const coSame=h=>!co.hidden&&!!sel&&h.l===sel.l&&h.k===sel.k;   // 말풍선이 열린 결함은 마우스 정보 창을 띄우지 않음
function coHtml(){
  const w=Wf(),x=w.layers[sel.l],d=x.D[sel.k],t=Tr().tracks[sel.t],f=FM[x.fm],row=(a,b)=>`<dt>${a}</dt><dd>${b}</dd>`;
  return`<div class="co-h"><b>Defect #${d.id}</b><span class="badge">${LAYERS[sel.l]}</span><span class="badge ven">${kindShort(x)}</span><span class="sp"></span><button type="button" class="co-x" aria-label="말풍선 닫기, 선택 해제">✕</button></div>
    <div class="co-m">${d.photo?'<span class="co-ph"></span>':''}<dl>${row('위치',posHtml(d,x.vendor))}${x.fm!=='CR'?row('크기',f.sz(d)):''}${row('분류',esc(f.kn(f.cls(d))))}
      ${chainTxt(t,d)?row('관통',chainTxt(t,d)):''}</dl></div>${t.ls.length>1?`<div class="co-ch" role="group" aria-label="관통 Layer 사진, 누르면 그 Layer 결함">${t.ls.map((l,n)=>`<button type="button" class="co-t${l===sel.l?' on':''}" data-ctl="${n}" aria-pressed="${l===sel.l}"><span data-cth="${l}"></span><span>${LAYERS[l]}</span></button>`).join('')}</div>`:''}
    <p class="co-f">${esc(d.src)}${d.rv?', 리뷰 '+esc(d.rv.join(', ')):''}</p>`;
}
function placeCo(){
  if(!(inPop()&&sel&&sel.k>=0&&isFinite(sel.x)&&al(sel.l)>0)){if(!co.hidden){co.hidden=true;co.classList.remove('in');coKey='';}return;}
  const r=stage.getBoundingClientRect(),[px,py]=scrOf(sel.l,sel.k),ax=px-r.left,ay=py-r.top,b=co.lastChild,key=`${wafer}:${sel.l}:${sel.k}`;
  if(key!==coKey){coKey=key;b.innerHTML=coHtml();coSide=ax>r.width/2?1:-1;co.hidden=false;
    const w=Wf().layers[sel.l],d=w.D[sel.k],ph=b.querySelector('.co-ph');if(ph)ph.replaceWith(photoCanvas(FM[w.fm].ph,d,sel.l,96));
    const tc=Tr().tracks[sel.t];b.querySelectorAll('[data-cth]').forEach(e=>{const l=+e.dataset.cth,x=Wf().layers[l];e.replaceWith(photoCanvas(FM[x.fm].ph,x.D[tc.idx[tc.ls.indexOf(l)]],l,52));});
    co.classList.remove('in');void co.offsetWidth;co.classList.add('in');}   // 새 결함 = 선이 뻗고 말풍선이 나옴
  const bw=b.offsetWidth,bh=b.offsetHeight,m=10,cl=(v,a,z)=>Math.max(a,Math.min(z,v));
  const x=cl(coSide>0?ax+56:ax-56-bw,m,r.width-bw-m),y=cl(ay-bh-48>m?ay-bh-48:ay+48,m,r.height-bh-m);
  b.style.left=x+'px';b.style.top=y+'px';b.style.transformOrigin=`${cl(ax-x,0,bw)}px ${cl(ay-y,0,bh)}px`;
  const ln=co.querySelector('line'),ci=co.querySelector('circle');
  ln.setAttribute('x1',ax);ln.setAttribute('y1',ay);ln.setAttribute('x2',cl(ax,x,x+bw));ln.setAttribute('y2',cl(ay,y,y+bh));
  ci.setAttribute('cx',ax);ci.setAttribute('cy',ay);
}
co.addEventListener('click',e=>{if(e.target.closest('.co-x')){setSel(null);return;}const b=e.target.closest('[data-ctl]');if(b&&sel){const t=Tr().tracks[sel.t],n=+b.dataset.ctl;select(t.ls[n],t.idx[n]);}});
// 마우스가 어느 Layer 위인지 = 움직임이 끝난 자리(목표)로 판단: 움직이는 중에 Layer 가 바뀌며 떨리지 않게
function layerAt(e){
  const r=scv.getBoundingClientRect(),v=cam(true),zt=zTarget(),base=8+zt[NL-1]*v.V/2,
    x=((e.clientX-r.left)*VW/r.width-v.ox)/v.S,y=((e.clientY-r.top)*VH/r.height-v.oy)/v.S;
  const hit=l=>{const dy=(y-base+zt[l]*v.V)/v.K;return x*x+dy*dy<=SR*SR;};
  if(locked&&hit(layer))return layer;   // 고정 중에는 고른 Layer 가 맨 위에 그려짐
  for(let l=NL-1;l>=0;l--)if(hit(l))return l;
  return -1;
}
// 결함의 화면 자리(지금 그려진 자리). 캔버스 자리는 한 번만 잼
function scrFn(){const r=scv.getBoundingClientRect(),q=r.width/VW,v=cam();return(l,k)=>{const [x,y]=ptOf(v,l,Wf().layers[l].D[k]);return[r.left+(v.ox+v.S*x)*q,r.top+(v.oy+v.S*y)*q];};}
const scrOf=(l,k)=>scrFn()(l,k);
// 마우스 아래 결함(화면 rad px 안): 펼친 Layer 의 결함 먼저, 없으면 그 Layer 를 지나는 관통 결함의 다른 Layer 자리
function defAtStack(e,rad){
  const cur=hov>=0?hov:layer,at=scrFn();let best=null,bd=rad*rad;
  const test=(l,k)=>{if(al(l)<1)return;const [x,y]=at(l,k),d=(x-e.clientX)**2+(y-e.clientY)**2;if(d<bd){bd=d;best={l,k};}};
  Wf().layers[cur].D.forEach((_,k)=>test(cur,k));
  if(!best)for(const {t} of Tr().long)if(t.from<=cur&&t.to>=cur)t.idx.forEach((k,n)=>t.ls[n]!==cur&&test(t.ls[n],k));
  return best;
}
const tipHtml=(l,k,withL)=>{const x=Wf().layers[l],d=x.D[k],t=Tr().tracks[Tr().tid[l][k]],g=groupOf(d);
  return `<b>#${d.id}</b> ${withL?LAYERS[l]+', ':''}${kindShort(x)}<br>${posHtml(d,x.vendor)}<br>`+
    `${[d.j?.st==='n'&&t.ls.length<2?'':jName(d,t),t.ls.length>1?`${LAYERS[t.from]} → ${LAYERS[t.to]} ${t.ls.length}개 Layer`:''].filter(Boolean).join(', ')}${g?`<br>같은 위치 ${g.length}개`:''}`+(withL?'<br>두 번 누르기 = Top view 에서 이 결함과 사진':'');};
function placeTip(el,box,e,html){
  const r=box.getBoundingClientRect();el.innerHTML=html;
  const tx=Math.min(e.clientX-r.left+14,r.width-el.offsetWidth-8),ty=e.clientY-r.top+16;
  el.style.left=Math.max(4,tx)+'px';el.style.top=(ty+el.offsetHeight>r.height?ty-el.offsetHeight-28:ty)+'px';el.classList.add('on');
}
const lockBtn=$('lockBtn');
function setLock(on){locked=on;hov=-1;lockBtn.setAttribute('aria-pressed',on);layoutStack();
  if(!inPop())toast(on?`${LAYERS[layer]} 고정. 스택에서 다른 Layer 를 눌러도 바뀌지 않습니다. ↑↓ 키, 오른쪽 목록으로 바꾸면 고정이 따라갑니다. 풀기 = [고정], ${LAYERS[layer]} 두 번 누르기, Esc.`:'고정을 풀었습니다. 스택에서 Layer 를 누르면 바뀝니다.');}
let hintT=0;
function lockHint(){const n=performance.now();if(n-hintT<4000)return;hintT=n;
  toast(`${LAYERS[layer]} 고정 중이라 바뀌지 않습니다. [고정] 을 누르거나 ${LAYERS[layer]} 를 두 번 누르면 풉니다.`);}
function resetStack(){sYaw.v=B0+wrap(sYaw.v-B0);sYaw.t=B0;sTilt.t=A0;sZoom.t=1;sPx.t=sPy.t=0;kick();}   // 여러 바퀴 돌았어도 가까운 쪽으로 돌아옴
lockBtn.addEventListener('click',()=>setLock(!locked));
$('stackFit').addEventListener('click',resetStack);
const hideStip=()=>{stip.classList.remove('on');scv.style.cursor='';if(hovS){hovS=null;kick(1);}};
let leaveT=0,sdrag=null,lastTap=null;
scv.addEventListener('pointerenter',()=>{clearTimeout(leaveT);inStage=true;layoutStack();});
scv.addEventListener('contextmenu',e=>e.preventDefault());   // 오른쪽 끌기 = 이동
scv.addEventListener('pointerdown',e=>{sdrag={x:e.clientX,y:e.clientY,b:sYaw.t,a:sTilt.t,px:sPx.t,py:sPy.t,pan:e.shiftKey||e.button>0,moved:false};scv.setPointerCapture(e.pointerId);});
scv.addEventListener('pointermove',e=>{
  if(sdrag){const dx=e.clientX-sdrag.x,dy=e.clientY-sdrag.y;
    if(!sdrag.moved&&Math.hypot(dx,dy)>4){sdrag.moved=true;scv.classList.add('grab');hideStip();}
    if(sdrag.moved){const k=VW/scv.getBoundingClientRect().width;
      if(sdrag.pan){sPx.t=sdrag.px+dx*k;sPy.t=sdrag.py+dy*k;}
      else{sYaw.t=sdrag.b-dx*k*.012;   // 잡고 끄는 쪽으로 돎(앞쪽이 마우스를 따라감)
       sTilt.t=Math.min(AMAX,Math.max(AMIN,sdrag.a-dy*k*.008));}
      kick(1);return;}}
  const rad=inPop()?8:6;
  // 결함 위에서 조금 움직이는 동안은 그 결함을 잡고 있음(읽는 동안 펼친 모양이 바뀌지 않게)
  if(hovS){const [x,y]=scrOf(hovS.l,hovS.k);if((x-e.clientX)**2+(y-e.clientY)**2<(rad+5)**2){coSame(hovS)?stip.classList.remove('on'):placeTip(stip,stage,e,tipHtml(hovS.l,hovS.k,true));return;}}
  let l=-1;
  if(!locked){l=layerAt(e);if(l!==hov&&l>=0){hov=l;layoutStack();}}
  const h=defAtStack(e,rad);
  if(h){if(!hovS||h.l!==hovS.l||h.k!==hovS.k){hovS=h;kick(1);}coSame(h)?stip.classList.remove('on'):placeTip(stip,stage,e,tipHtml(h.l,h.k,true));scv.style.cursor='pointer';return;}
  hideStip();
  scv.style.cursor=!locked&&l>=0&&l!==layer?'pointer':'';
});
// 누르기와 두 번 누르기를 직접 가름(끌기와 섞이지 않게). 한 번 = 바로 실행(기다리지 않음), 두 번째에 두 번 누르기 일을 더함
scv.addEventListener('pointerup',e=>{const was=sdrag;sdrag=null;scv.classList.remove('grab');
  if(!was||was.moved||was.pan)return;
  const now=performance.now(),tap={t:now,x:e.clientX,y:e.clientY,h:hovS,l:layerAt(e)};
  const dbl=!!lastTap&&now-lastTap.t<350&&Math.hypot(tap.x-lastTap.x,tap.y-lastTap.y)<10,first=lastTap;
  lastTap=dbl?null:tap;
  dbl?stackDbl(first):stackClick(tap);
});
function stackClick(p){
  if(inPop()){if(p.h){stip.classList.remove('on');select(p.h.l,p.h.k);return;}if(sel)setSel(null);}   // 새 창 = 결함 한 번 누르기 = 말풍선, 빈 곳 = 닫기
  const l=p.h?p.h.l:p.l;if(l<0)return;
  if(locked){if(l!==layer)lockHint();return;}
  if(l!==layer)setLayer(l,true,inPop()?'quiet':'stack');
}
function stackDbl(p){
  if(p.h){select(p.h.l,p.h.k);return;}   // 결함 = 고정보다 먼저. 고정 중이어도 결함을 고르면 그 Layer 로(고정은 따라감)
  if(p.l<0)return;
  if(locked){if(p.l===layer)setLock(false);else lockHint();return;}
  setLock(true);                         // 첫 번째 누르기가 이미 그 Layer 를 열었음
}
// 터치는 누른 뒤 바로 pointerleave 가 오므로 마우스만 닫음. 0.25초 늦게 닫아 경계에서 깜빡이지 않게
scv.addEventListener('pointerleave',e=>{hideStip();if(e.pointerType!=='mouse'||sdrag)return;leaveT=setTimeout(()=>{inStage=false;hov=-1;layoutStack();},250);});
scv.addEventListener('wheel',e=>{e.preventDefault();const r=scv.getBoundingClientRect(),k=VW/r.width,k0=sZoom.t,k1=Math.min(12,Math.max(.6,k0*Math.pow(1.2,-e.deltaY/100))),
  mx=(e.clientX-r.left)*k-VW/2,my=(e.clientY-r.top)*k-VH/2;
  sPx.t=mx-(mx-sPx.t)*k1/k0;sPy.t=my-(my-sPy.t)*k1/k0;sZoom.t=k1;kick(1);},{passive:false});
// 캔버스 = 칸 안에서 가장 크게(가운데), 세로가 길면 VH 를 늘림
function fitStage(){
  const W=stage.clientWidth,H=stage.clientHeight;
  VH=Math.round(Math.min(760,Math.max(470,VW*H/Math.max(1,W))));G1=gap1();zTarget().forEach((v,l)=>{zs[l].v=zs[l].t=v;});
  const w=Math.min(W,H*VW/VH),h=w*VH/VW,d=scv.ownerDocument.defaultView.devicePixelRatio||1;
  Object.assign(scv.style,{width:w+'px',height:h+'px',left:(W-w)/2+'px',top:(H-h)/2+'px'});
  scv.width=Math.round(w*d);scv.height=Math.round(h*d);paintStack();
}
let ro=null,popN=0;   // popN = 새 창 이름 번호(닫히는 옛 창을 다시 잡지 않게)
function observeStage(w){ro?.disconnect();ro=new w.ResizeObserver(fitStage);ro.observe(stage);}   // 창마다 자기 ResizeObserver
observeStage(window);offs.push(()=>ro?.disconnect());

// ===================================================================== 스택 새 창 = 같은 스택을 새 창으로 옮겨 그림(다시 읽지 않음, 앱의 Lot ⧉ 새 창과 같은 방식)
const stackCard=sr.querySelector('.stack-card'),sbody=stackCard.querySelector('.stack-body'),ph=stackCard.querySelector('.pop-ph'),popBtn=$('popBtn');
function openPop(){
  if(inPop()){pop.focus();return;}
  const sw=screen.availWidth,sl=screen.availLeft||0,w=Math.min(900,sw),h=Math.min(1000,screen.availHeight-40);
  let x=screenX+outerWidth;                     // 원래 창 오른쪽, 자리가 없으면 왼쪽, 그래도 없으면 화면 오른쪽 끝
  if(x+w>sl+sw)x=screenX-w;
  if(x<sl)x=sl+sw-w;
  const st=screen.availTop||0,y=Math.max(st,Math.min(screenY,st+screen.availHeight-h-40));   // 창 아래가 화면 밖으로 나가지 않게
  pop=window.open('','waferStack'+(++popN),`popup,width=${w},height=${h},left=${x},top=${y}`);
  if(!pop){toast('새 창이 막혔습니다. 이 페이지의 팝업을 허용해 주세요.');return;}
  const d=pop.document;d.documentElement.lang='ko';d.title=`Layer Stack, ${Wf().id}`;
  d.head.innerHTML=popHead();
  d.body.className='wsf pop';d.body.replaceChildren(sbody);
  ph.hidden=false;popBtn.textContent='⧉ 원래 창으로';
  d.addEventListener('keydown',onKey);{const p=pop;p.addEventListener('pagehide',()=>{if(sbody.ownerDocument===p.document)closePop();});}   // 닫히는 옛 창 = 새로 연 창을 건드리지 않음
  observeStage(pop);d.fonts.load('700 13px Pretendard').then(()=>paintStack(),()=>{});   // 창을 닫아 글꼴 받기가 끊김 = 할 일 없음
}
function closePop(){
  if(sbody.ownerDocument===document)return;
  stackCard.insertBefore(sbody,ph);ph.hidden=true;popBtn.textContent='⧉ 새 창';hideStip();
  if(rafWin!==window){raf=0;}   // 새 창에 걸어 둔 다음 그림 요청은 창과 같이 사라짐
  observeStage(window);
}
popBtn.addEventListener('click',()=>{if(inPop()){closePop();pop.close();}else openPop();});
ph.querySelector('button').addEventListener('click',()=>{closePop();pop?.close();});
on(window,'pagehide',()=>{if(pop&&!pop.closed)pop.close();});

// ===================================================================== Top view
const topv=sr.querySelector('.topv'),tcv=topv.querySelector('canvas'),tctx=tcv.getContext('2d'),tip=topv.querySelector('.tip');
const flip=sp(1,170,20,2),zoom=sp(1,300,30,2),panX=sp(0,300,30,2),panY=sp(0,300,30,2);   // flip = 웨이퍼를 바꿀 때 기울어진 자리에서 정면으로
let tW=0,tH=0,hovD=-1,qt=null;   // qt = 짧고 조용히 바뀌는 중 {from, t0}
function view(){const f=flip.v,k=zoom.v,sc=(Math.min(tW,tH)-56)/TB500.diameter*k*(1-.3*f);return{f,sc,K:Math.cos(sTilt.v*f),B:wrap(sYaw.v)*f,cx:tW/2+panX.v,cy:tH/2+panY.v};}
// 웨이퍼 한 장(좌표 = mm, +y 위). px = 화면 1 px 의 mm, k = 점 크기 배율. Top view, 날아가는 판이 같은 그림을 씀(끝에서 바뀌는 순간이 없게)
function drawWafer(c,l,px,k=1){
  const D=Wf().layers[l].D;
  c.beginPath();c.arc(0,0,WR,-Math.PI/2+.03,3*Math.PI/2-.03);c.lineTo(0,-WR+5);c.closePath();             // Notch 아래
  c.fillStyle=C.sunk;c.fill();c.lineWidth=1.5*px;c.strokeStyle=C.strong;c.stroke();
  c.fillStyle='#fff';c.fill(DIEM);const b=bbP(Wf().layers[l]);if(b){c.fillStyle=C.bb;c.fill(b);}c.lineWidth=px;c.strokeStyle=C.strong;c.stroke(DIEM);
  // 점 = 판정: 처음(회색), 관통 판정 확인 필요(주황 원), 수동 보정 전 후보(빨강 점선 원), 관통(채움 + 흰 테두리). 위치 없음 = 그리지 않음(지도 밖, 개수만)
  const P=[new Path2D(),new Path2D(),new Path2D(),new Path2D()],r=[2.6,3.3,3.6,3.6].map(v=>v*k*px);
  for(const d of D){if(d.noPos)continue;const s=stOf(d),i=s==='t'?2:s==='c'?1:s==='f'?3:0;P[i].moveTo(d.x+r[i],d.y);P[i].arc(d.x,d.y,r[i],0,7);}
  c.fillStyle=C.nw;c.fill(P[0]);
  c.fillStyle='#fff';c.fill(P[1]);c.lineWidth=1.6*px*Math.min(1,k);c.strokeStyle=C.chk;c.stroke(P[1]);
  c.fill(P[3]);c.save();c.setLineDash([1.6*px*Math.min(1,k),1.2*px*Math.min(1,k)]);c.lineWidth=1.6*px*Math.min(1,k);c.strokeStyle=C.fix;c.stroke(P[3]);c.restore();
  c.fillStyle=C.carry;c.fill(P[2]);c.lineWidth=px*Math.min(1,k);c.strokeStyle='#fff';c.stroke(P[2]);
  // 같은 위치(같은 아래 결함 + 같은 판정) = 점선 원
  const G=new Map();for(const d of D){if(d.noPos)continue;const g=groupOf(d);if(g)G.set(g[0],g);}
  if(G.size){c.save();c.setLineDash([3*px,2.5*px]);c.lineWidth=1.2*px;c.strokeStyle=C.t2;
    for(const g of G.values()){const cx=g.reduce((s,d)=>s+d.x,0)/g.length,cy=g.reduce((s,d)=>s+d.y,0)/g.length,rr=Math.max(10*px,...g.map(d=>Math.hypot(d.x-cx,d.y-cy)+6*px));c.beginPath();c.arc(cx,cy,rr,0,7);c.stroke();}
    c.restore();}
}
// 고른 결함 = 앱 Wafer Map 탭과 같은 고리(반지름 9 px, 굵기 2, --brand, 움직임 없음). 이 Layer 의 그 자리에 결함이 없으면 점선
function drawSel(c,px,a=1){if(!sel||a<=0)return;c.save();c.globalAlpha*=a;
  // 관통 판정 범위 원(실제 크기) = 이어진 아래 결함 둘레, 없으면 고른 자리 둘레. 크게 확대해야 보임
  const d=sel.k>=0?Wf().layers[sel.l].D[sel.k]:null,lo=d?.j?.lo,o=lo&&isFinite(lo.x)?lo:sel,jr=CFG.judge/1000;
  if(isFinite(o.x)&&jr/px>=3){c.beginPath();c.arc(o.x,o.y,jr,0,7);c.setLineDash([4*px,3*px]);c.lineWidth=1.2*px;c.strokeStyle=C.t2;c.stroke();c.setLineDash([]);
    if(lo){c.beginPath();c.moveTo(o.x-4*px,o.y);c.lineTo(o.x+4*px,o.y);c.moveTo(o.x,o.y-4*px);c.lineTo(o.x,o.y+4*px);c.stroke();}}
  if(isFinite(sel.x)){c.beginPath();c.arc(sel.x,sel.y,9*px,0,7);c.lineWidth=2*px;c.strokeStyle=C.brand;if(sel.k<0)c.setLineDash([4*px,3*px]);c.stroke();}
  c.restore();}
// 짧고 조용히(↑↓ 키, 오른쪽 목록): 지난 Layer 가 0.09초에 사라지고 새 Layer 가 0.15초에 살짝 커지며 나타남
const QD=240,QO=.375;
function shown(now){
  if(mo){const p=(now-mo.t0)/mo.dur;if(mo.kind===7)return{l:mo.prev,a:1,s:1};return p<.18?{l:mo.prev,a:1-p/.18,s:1}:{l:layer,a:0,s:1};}   // 날아오는 동안 Top view 는 비워 둠
  if(!qt)return{l:layer,a:1,s:1};
  const p=(now-qt.t0)/QD;
  if(p>=1){qt=null;return{l:layer,a:1,s:1};}
  if(p<QO)return{l:qt.from,a:1-p/QO,s:1};
  const e=1-(1-(p-QO)/(1-QO))**3;return{l:layer,a:e,s:.97+.03*e};
}
function paintTop(now=performance.now()){
  if(tW<80||!LOT)return;   // 크기를 재기 전, 2 단계를 열기 전
  const c=tctx,dpr=tcv.width/(tW||1),v=view(),q=shown(now);
  c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,tW,tH);
  const a=Math.max(0,1-.7*v.f)*q.a;if(a<=0)return;
  c.globalAlpha=a;
  const s=v.sc*q.s,px=1/s;
  c.save();c.setTransform(dpr*s,0,0,dpr*s*v.K,dpr*v.cx,dpr*v.cy);c.rotate(v.B);c.scale(1,-1);   // 이제부터 mm, +y 위
  drawWafer(c,q.l,px);
  if(q.l===layer){
    if(hovD>=0){const d=Wf().layers[layer].D[hovD];c.beginPath();c.arc(d.x,d.y,7*px,0,7);c.lineWidth=1.5*px;c.strokeStyle=C.t2;c.stroke();}
    drawSel(c,px);
  }
  c.restore();
  if(v.f<.05){c.fillStyle=C.t2;c.font='400 12px Pretendard, "Malgun Gothic", sans-serif';c.textAlign='left';c.textBaseline='middle';c.fillText('Notch',v.cx+10,v.cy+WR*s-4);}
  if(!Wf().layers[q.l].fm&&v.f<.05){c.fillStyle=C.t2;c.textAlign='center';c.font='700 14px Pretendard, "Malgun Gothic", sans-serif';c.fillText(`${LAYERS[q.l]} ${LP.includes(q.l)?'자료 없음':'건너뜀'}`,v.cx,v.cy-10);c.font='400 12px Pretendard, "Malgun Gothic", sans-serif';c.fillText(LP.includes(q.l)?'쓰는 폴더에 이 Wafer 가 없습니다':'Lot 전체에 자료 없음, 관통 사슬은 건너뜀',v.cx,v.cy+12);}
  c.globalAlpha=1;
}
const toMm=e=>{const r=tcv.getBoundingClientRect(),v=view();return[(e.clientX-r.left-v.cx)/v.sc,-(e.clientY-r.top-v.cy)/v.sc,v.sc];};
function defAt(e){
  if(flip.v>.05||mo||qt)return -1;
  const [x,y,sc]=toMm(e),D=Wf().layers[layer].D;let best=-1,bd=(9/sc)**2;
  D.forEach((d,k)=>{const q=(d.x-x)**2+(d.y-y)**2;if(q<bd){bd=q;best=k;}});
  return best;
}
let drag=null;
tcv.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY,px:panX.t,py:panY.t,moved:false};tcv.setPointerCapture(e.pointerId);});
tcv.addEventListener('pointermove',e=>{
  if(drag){const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.hypot(dx,dy)>4)drag.moved=true;
    if(drag.moved){tcv.classList.add('grab');panX.v=panX.t=drag.px+dx;panY.v=panY.t=drag.py+dy;tip.classList.remove('on');kick(2);return;}}
  const k=defAt(e);if(k!==hovD){hovD=k;kick(2);}
  if(k<0){const q=flip.v<=.05&&!mo&&!qt?bbAt(Wf().layers[layer],...toMm(e)):null;q?placeTip(tip,topv,e,bbTip(...q)):tip.classList.remove('on');return;}
  placeTip(tip,topv,e,tipHtml(layer,k));
});
tcv.addEventListener('pointerup',e=>{const was=drag;drag=null;tcv.classList.remove('grab');if(was&&!was.moved){const k=defAt(e);k>=0?select(layer,k):setSel(null);}});
tcv.addEventListener('pointerleave',()=>{if(hovD>=0){hovD=-1;kick(2);}tip.classList.remove('on');});
tcv.addEventListener('wheel',e=>{e.preventDefault();const r=tcv.getBoundingClientRect(),k0=zoom.t,k1=Math.min(400,Math.max(1,k0*Math.pow(1.2,-e.deltaY/100))),
  mx=e.clientX-r.left-tW/2,my=e.clientY-r.top-tH/2;
  panX.t=mx-(mx-panX.t)*k1/k0;panY.t=my-(my-panY.t)*k1/k0;zoom.t=k1;if(k1===1){panX.t=panY.t=0;}kick();},{passive:false});
$('fitBtn').addEventListener('click',()=>{zoom.t=1;panX.t=panY.t=0;kick();});
const tvRO=new ResizeObserver(()=>{const d=devicePixelRatio||1;tW=topv.clientWidth;tH=topv.clientHeight;tcv.width=Math.round(tW*d);tcv.height=Math.round(tH*d);paintTop();});tvRO.observe(topv);offs.push(()=>tvRO.disconnect());

// ===================================================================== 스택 → Top view 움직임 9가지(시안 비교, 위 막대에서 고름. 앱에는 하나만 옮김). 5~9 = 모션 쇼릴에서 가져옴(아래 '움직임 5~9')
// 모두 Top view 와 같은 벡터 그림(drawWafer)을 그대로 옮겨 그림: v4 의 흐린 비트맵 확대, 끝의 겹쳐 바뀌기(crossfade)를 없앰
const EMPH=bez(.2,0,0,1),INOUT=bez(.65,0,.35,1);
const MOTIONS={
  1:{dur:520,say:'누른 판이 그대로 Top view 자리로 옮겨 가며 커지고 정면이 됩니다(누른 것이 곧 열린 것). 스택의 그 판은 떠난 동안 흐려졌다 돌아옵니다.',
     ref:[['Material, container transform','https://material.io/design/motion/the-motion-system.html'],['motion.dev, App Store','https://motion.dev/examples/react-app-store']]},
  2:{dur:760,say:'판이 날아가며 세로 축으로 반 바퀴 돌아(옆면이 되었다가) 정면으로 내려앉습니다.',
     ref:[['Codrops, 3D Grid Effect','https://tympanus.net/codrops/2014/03/27/3d-grid-effect/']]},
  3:{dur:560,say:'스택 전체가 누른 판부터 차례로 Top view 로 옮겨 가고, 누른 판만 남고 나머지는 그 밑에 겹치며 사라집니다.',
     ref:[['Codrops, Stack to Content','https://tympanus.net/codrops/2022/05/11/stack-to-content-layout-transition/']]},
  4:{dur:QD,say:'날아가지 않고 Top view 만 0.24초 동안 바뀝니다(지난 Layer 가 사라지고 새 Layer 가 살짝 커지며 나타남). ↑↓ 키, 오른쪽 목록으로 바꿀 때는 늘 이 움직임입니다.',
     ref:[['Material, fade through','https://material.io/design/motion/the-motion-system.html']]},
  5:{dur:700,say:'누른 판이 스택에서 살짝 떠오른 뒤 한 바퀴 돌며 Top view 자리로 날아가 정면으로 내려앉습니다(스프링, 넘치지 않음). 빠를 때는 움직이는 쪽으로 흐려집니다.',
     ref:[['모션 쇼릴 6~8초(떠오름), 12~14초(돌며 내려앉음)','WaferStack_모션_쇼릴.html']]},
  6:{dur:760,say:'날아가지 않고 Top view 에서 새로 그립니다: Notch 에서 테두리가 한 바퀴 그려지고, 가운데부터 die 가 차오른 뒤 결함 점이 가운데부터 나타납니다.',
     ref:[['모션 쇼릴 4~6초(글자 O 가 웨이퍼 테두리, die, 결함)','WaferStack_모션_쇼릴.html']]},
  7:{dur:840,say:'누른 판 가운데의 점이 가로선으로 늘어나 Top view 위로 옮겨 가고, 선이 위에서 아래로 훑으며 새 Layer 를 드러냅니다(선 아래는 지난 Layer).',
     ref:[['모션 쇼릴 0~2초(점이 스캔 선으로, 커서가 글자를 드러냄)','WaferStack_모션_쇼릴.html']]},
  8:{dur:860,say:'누른 판이 옆으로 누워 얇은 막대가 되고, 막대가 Top view 가운데로 옮겨 가며 길어진 뒤 정면으로 펴집니다.',
     ref:[['모션 쇼릴 8~10초(옆으로 누운 판 = 막대)','WaferStack_모션_쇼릴.html']]},
  9:{dur:880,say:'누른 판이 테두리부터 오므라들어 초록 점이 되고, 점이 곡선을 그리며 Top view 가운데로 옮겨 간 뒤 테두리가 되어 웨이퍼로 퍼집니다.',
     ref:[['모션 쇼릴 14~15초(한 점으로 모임, 처음 점)','WaferStack_모션_쇼릴.html']]},
  10:{dur:350,say:'6 + 9(소유자 12-06): 실제로 쌓인 웨이퍼처럼 누른 판 위가 올라가 간격이 벌어지고, 판이 빠져나와 Top view 가운데로 날아가며 점점 느려지면서 줄어 구가 되고, 살짝 눌렸다가 팍 튀어나와 웨이퍼로 펴집니다(조금 넘쳤다 자리잡음). 이어서 가운데부터 die, 결함 점. 웨이퍼 색만.',
     ref:[['모션 쇼릴 14~15초(한 점으로 모임) + 4~6초(웨이퍼, die, 결함)','WaferStack_모션_쇼릴.html']]},
};
let MOTION=10,mo=null;   // mo = 날아가는 중 {kind, l, prev, t0, dur, A, B, from[], k0}
const fcv=document.createElement('canvas'),fctx=fcv.getContext('2d');
fcv.className='fly';fcv.hidden=true;fcv.setAttribute('aria-hidden','true');W.append(fcv);
function startMotion(l,prev){
  mo=null;
  if(RM.matches||tW<80||MOTION===4||inPop()){qt=RM.matches?null:{from:prev,t0:performance.now()};kick();return;}
  qt=null;zoom.v=zoom.t=1;panX.v=panX.t=panY.v=panY.t=0;flip.v=flip.t=0;flip.u=0;   // 날아온 판과 Top view 가 같은 자리, 같은 크기로 만나게
  const r=scv.getBoundingClientRect(),q=r.width/VW,v=cam();
  mo={kind:MOTION,l,prev,t0:performance.now(),dur:MOTIONS[MOTION].dur,A:sTilt.v,B:wrap(sYaw.v),k0:2.1*v.S*q/3.6,
    from:LAYERS.map((_,i)=>({x:r.left+v.ox*q,y:r.top+(v.oy+v.S*yOf(v,i))*q,r:SR*v.S*q}))};
  const d=devicePixelRatio||1;fcv.width=Math.round(innerWidth*d);fcv.height=Math.round(innerHeight*d);fcv.hidden=false;kick();
}
// 판 하나를 화면 자리(x, y, 반지름 r), 기울기 K, 돌림 B, 가로 배율 fx 로
function diskAt(c,d,l,o){const s=o.r/WR;if(s<=0||o.a<=0)return;c.save();c.globalAlpha=o.a;c.setTransform(d*s*o.fx,0,0,d*s*o.K,d*o.x,d*o.y);c.rotate(o.B);c.scale(1,-1);
  drawWafer(c,l,1/s,o.k);if(l===layer)drawSel(c,1/s,o.sel||0);c.restore();}
function paintFly(now){
  const c=fctx;
  if(!mo){mvGap=0;if(!fcv.hidden){fcv.width=fcv.height=0;fcv.hidden=true;}return false;}
  const d=fcv.width/innerWidth,tr=tcv.getBoundingClientRect(),to={x:tr.left+tW/2,y:tr.top+tH/2,r:(Math.min(tW,tH)-56)/2};
  c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,fcv.width,fcv.height);
  const pose=(i,t,ease)=>{const e=ease(t),m=(a,b)=>a+(b-a)*e,f=mo.from[i];return{e,x:m(f.x,to.x),y:m(f.y,to.y),r:m(f.r,to.r),K:Math.cos(mo.A*(1-e)),B:mo.B*(1-e),k:m(mo.k0,1)};};
  let alive=false;
  if(mo.kind===3){
    // 먼 Layer 부터 그리고 누른 판을 맨 위에. 누른 판이 먼저 떠나고 나머지가 35 ms 씩 늦게 따라옴
    const order=LAYERS.map((_,i)=>i).sort((a,b)=>Math.abs(b-mo.l)-Math.abs(a-mo.l));
    for(const i of order){const t=Math.min(1,(now-mo.t0-Math.abs(i-mo.l)*35)/mo.dur);if(t<1)alive=true;if(t<=0)continue;
      const p=pose(i,t,EMPH),o=i-mo.l;
      if(i===mo.l)diskAt(c,d,i,{...p,fx:1,a:1,sel:t>.8?(t-.8)/.2:0});
      else diskAt(c,d,i,{...p,y:p.y-o*10*p.e,r:p.r*(1-.06*p.e),fx:1,a:Math.min(1,t/.12)*(1-p.e)*.9});}
  }else if(FLY[mo.kind]){const t=Math.min(1,(now-mo.t0)/mo.dur);alive=t<1;
    if(t>0)FLY[mo.kind](c,d,t,to,tr);c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.lineCap='butt';
  }else{
    const t=Math.min(1,(now-mo.t0)/mo.dur);alive=t<1;
    if(mo.kind===1){const p=pose(mo.l,t,EMPH);diskAt(c,d,mo.l,{...p,fx:1,a:1,sel:t>.8?(t-.8)/.2:0});}
    else{const p=pose(mo.l,t,INOUT),fx=Math.max(.02,Math.abs(Math.cos(Math.PI*p.e)));   // 반 바퀴: 옆면(가운데)에서 그림이 바뀌지 않게 |cos|
      diskAt(c,d,mo.l,{...p,r:p.r*(1+.08*Math.sin(Math.PI*p.e)),fx,a:1,sel:t>.85?(t-.85)/.15:0});}
  }
  if(!alive){mo=null;fcv.width=fcv.height=0;fcv.hidden=true;return false;}
  return true;
}

// ===================================================================== 움직임 5~9: 모션 쇼릴(WaferStack_모션_쇼릴.html, 12-06)에서 가져옴
// 모두 시간 t(0~1) 하나로 모양을 계산(앞 그림을 기억하지 않음). 끝 그림 = Top view 와 같은 그림(drawWafer), 같은 자리, 같은 크기
const mvO=t=>t>=1?1:1-2**(-10*t),mvI=t=>t<=0?0:2**(10*t-10),
  mvIO=t=>t<=0?0:t>=1?1:t<.5?2**(20*t-10)/2:(2-2**(10-20*t))/2,
  mvS=t=>t>=1?1:(1-(1+9*t)*Math.exp(-9*t))/(1-10*Math.exp(-9)),   // 임계 감쇠 스프링(넘치지 않고 멈춤)
  mvC=t=>t<.5?4*t**3:1-(2-2*t)**3/2,mvQ=t=>t<.5?2*t*t:1-2*(1-t)**2,mvB=t=>t>=1?1:1-Math.exp(-10*t)*Math.cos(11*t),mvP=(t,a,b)=>Math.min(1,Math.max(0,(t-a)/(b-a))),lerp=(a,b,e)=>a+(b-a)*e;
// 빠를 때 흐림 = 바로 앞 순간 3개를 옅게 겹침(움직이는 쪽으로 번짐, 멈추면 한 자리에 겹쳐 안 보임)
function smear(t,draw){for(let j=3;j>=1;j--){const u=t-j*5/mo.dur;if(u>0)draw(u,.18);}draw(t,1);}
const MVC=tok('--accent');   // 스캔 선, 점 = 강조 초록(쇼릴의 라임 자리)
const selIn=(u,a,from=.85)=>a===1&&u>from?(u-from)/(1-from):0;
// 5 돌며 내려앉기 = 떠오름(쇼릴 6~8초) + 돌며 정면으로 내려앉음(12~14초)
function fly5(c,d,t,to){const f=mo.from[mo.l];
  smear(t,(u,a)=>{const up=mvO(mvP(u,0,.24)),e=mvS(mvP(u,.16,1));
    diskAt(c,d,mo.l,{x:lerp(f.x,to.x,e),y:lerp(f.y-40*up,to.y,e),r:lerp(f.r*(1+.05*up),to.r,e),K:Math.cos(mo.A*(1-e)),
      B:lerp(mo.B,2*Math.PI,e),k:lerp(mo.k0,1,e),fx:1,a,sel:selIn(u,a)});});}
// 6 테두리부터 = 쇼릴 4~6초(테두리 한 바퀴, die 가 가운데부터, 결함 점이 스프링으로)
const B6={o:[.1,.5],f:[.3,.7],die:[.28,.2,.3],dot:[.5,.22,.25]},B10={die:[.63,.14,.14],dot:[.73,.12,.12]};   // [시작, 길이, 가장자리가 늦는 정도], o, f 없음 = 처음부터 다 있음
function drawBuild(c,l,px,t,P=B6){
  const D=Wf().layers[l].D,{w,h}=TB500.die,o=P.o?mvIO(mvP(t,...P.o)):1,fr=P.f?WR*mvO(mvP(t,...P.f)):WR;
  const disk=()=>{c.beginPath();c.arc(0,0,WR,-Math.PI/2+.03,3*Math.PI/2-.03);c.lineTo(0,-WR+5);c.closePath();};
  if(fr>0){c.save();disk();c.clip();c.beginPath();c.arc(0,0,fr,0,7);c.fillStyle=C.sunk;c.fill();c.restore();}   // 안쪽 = 가운데부터 차오름
  if(o>0){disk();c.setLineDash([o*(2*Math.PI*WR+20),1e4]);c.lineWidth=1.5*px;c.strokeStyle=C.strong;c.stroke();c.setLineDash([]);}   // 테두리 = Notch 에서 한 바퀴
  c.beginPath();for(const [x,y] of DIES){const q=P.die[2]*Math.hypot(x+w/2,y+h/2)/WR,g=mvO(mvP(t,P.die[0]+q,P.die[0]+P.die[1]+q));if(g>0)c.rect(x+w/2*(1-g),y+h/2*(1-g),w*g,h*g);}   // die = 제자리에서 커짐
  c.fillStyle='#fff';c.fill();c.lineWidth=px;c.strokeStyle=C.strong;c.stroke();
  [[C.nw,false,2.6],[C.carry,true,3.6]].forEach(([col,car,r])=>{const p=new Path2D();
    D.forEach(dd=>{if(dd.noPos||(stOf(dd)==='t')!==car)return;const q=P.dot[2]*Math.hypot(dd.x,dd.y)/WR,g=mvS(mvP(t,P.dot[0]+q,P.dot[0]+P.dot[1]+q));if(g<=0)return;const rr=r*px*g;p.moveTo(dd.x+rr,dd.y);p.arc(dd.x,dd.y,rr,0,7);});
    c.fillStyle=col;c.fill(p);if(car){c.lineWidth=px;c.strokeStyle='#fff';c.stroke(p);}});
}
function fly6(c,d,t,to){const s=to.r/WR;c.save();c.setTransform(d*s,0,0,d*s,d*to.x,d*to.y);c.scale(1,-1);drawBuild(c,mo.l,1/s,t);if(t>.9)drawSel(c,1/s,(t-.9)/.1);c.restore();}
// 7 스캔 선 = 쇼릴 0~2초(점 → 가로선, 선이 지나간 곳만 드러남)
function fly7(c,d,t,to,tr){const f=mo.from[mo.l],top=to.y-to.r-8,bot=to.y+to.r+8;
  const at=u=>{const a=mvO(mvP(u,0,.14)),b=mvIO(mvP(u,.08,.34)),s=mvC(mvP(u,.34,.88)),z=mvI(mvP(u,.88,1));   // 훑기 = 부드러운 곡선(위에서 멈춰 있지 않게)
    return{x:lerp(f.x,to.x,b),y:b<1?lerp(f.y,top,b):lerp(top,bot,s),w:lerp(f.r*a,to.r+12,b)*(1-z),z};};
  const L=at(t);
  if(t>=.34){c.save();c.setTransform(d,0,0,d,0,0);c.beginPath();c.rect(tr.left,tr.top,tr.width,Math.max(0,L.y-tr.top));c.clip();   // 선 위 = 새 Layer
    diskAt(c,d,mo.l,{x:to.x,y:to.y,r:to.r,K:1,B:0,k:1,fx:1,a:1,sel:1});c.restore();}
  const b=at(Math.max(0,t-16/mo.dur));c.setTransform(d,0,0,d,0,0);c.fillStyle=MVC;   // 빠를 때 흐림 = 한 틀 전 자리까지 옅은 띠(움직이는 쪽으로)
  c.globalAlpha=.16;c.beginPath();c.moveTo(b.x-b.w,b.y);c.lineTo(b.x+b.w,b.y);c.lineTo(L.x+L.w,L.y);c.lineTo(L.x-L.w,L.y);c.closePath();c.fill();c.globalAlpha=1;
  c.beginPath();c.moveTo(L.x-L.w,L.y);c.lineTo(L.x+L.w,L.y);c.lineCap='round';c.lineWidth=2.5*(1-L.z);c.strokeStyle=MVC;c.stroke();
}
// 8 눕혔다 펴기 = 쇼릴 8~10초(옆으로 누운 판 = 막대)
function fly8(c,d,t,to){const f=mo.from[mo.l];
  smear(t,(u,a)=>{const e=mvIO(mvP(u,0,.3)),b=mvIO(mvP(u,.28,.6)),o=1-(1-mvP(u,.58,1))**3;   // 펴기 = 천천히 끝나게(펴지는 것이 보이게)
    const K=Math.max(.012,o>0?Math.sin(o*Math.PI/2):Math.cos(lerp(mo.A,Math.PI/2,e))),x=lerp(f.x,to.x,b),y=lerp(f.y,to.y,b),r=lerp(f.r,to.r,b);
    diskAt(c,d,mo.l,{x,y,r,K,B:mo.B*(1-e),k:lerp(mo.k0,1,b),fx:1,a,sel:selIn(u,a)});
    const bar=Math.max(0,1-K/.12)*a;   // 거의 옆면 = 두께 8 px 막대(테두리 초록)로 보이게
    if(bar>0){c.setTransform(d,0,0,d,0,0);c.globalAlpha=bar;c.beginPath();c.roundRect(x-r,y-4,2*r,8,4);c.fillStyle=C.sunk;c.fill();c.lineWidth=1.5;c.strokeStyle=MVC;c.stroke();c.globalAlpha=1;}});}
// 9 점으로 모아 = 쇼릴 14~15초(한 점으로 모임) + 처음 점. 점 = 테두리(초록)가 굵어지며 오므라든 것, 다시 테두리가 되어 퍼짐
function fly9(c,d,t,to){const f=mo.from[mo.l],D0=7,K0=Math.cos(mo.A);
  const at=u=>{const k1=mvIO(mvP(u,0,.28)),m=mvIO(mvP(u,.26,.58)),g=mvO(mvP(u,.58,1)),q=1-m,mx=(f.x+to.x)/2,my=Math.min(f.y,to.y)-120;   // 길 = 위로 굽은 곡선
    const x=q*q*f.x+2*q*m*mx+m*m*to.x,y=q*q*f.y+2*q*m*my+m*m*to.y;
    if(g>0){const r=lerp(D0/2,to.r,g);return{x,y,r,lw:D0*(1-g),K:1,B:0,k:r/to.r,m};}
    const r=lerp(f.r,D0/2,k1);return{x,y,r,lw:D0*k1,K:lerp(K0,1,k1),B:mo.B*(1-k1),k:mo.k0*r/f.r,m};};
  const p=at(t);c.setTransform(d,0,0,d,0,0);
  if(p.m>0&&p.m<1){const b=at(Math.max(0,t-16/mo.dur));c.beginPath();c.moveTo(b.x,b.y);c.lineTo(p.x,p.y);c.lineCap='round';c.lineWidth=2*D0;c.strokeStyle=MVC;c.stroke();return;}   // 빠를수록 길게 늘어난 점
  diskAt(c,d,mo.l,{x:p.x,y:p.y,r:p.r,K:p.K,B:p.B,k:p.k,fx:1,a:1,sel:selIn(t,1,.9)});
  if(p.lw>.05){c.setTransform(d,0,0,d,0,0);c.beginPath();c.ellipse(p.x,p.y,p.r,p.r*p.K,0,0,7);c.lineWidth=p.lw;c.strokeStyle=MVC;c.stroke();}
}
// 10 줄였다 그리기 = 6 + 9(소유자 12-06): 실제로 쌓인 웨이퍼처럼 위 Layer 들이 올라가 간격이 벌어지고, 누른 판이 옆으로 빠져나와
//   Top view 가운데로 날아가며 줄어 구가 되고, 멈추지 않고 그 자리에서 다시 커져 웨이퍼로 펴진 뒤 6 처럼 die, 결함. 웨이퍼 색만
function fly10(c,d,t,to){const f=mo.from[mo.l],R0=18;
  mvGap=40*mvC(mvP(t,0,.2))*(1-mvC(mvP(t,.55,.85)));   // 간격: 열림 0~0.14초, 닫힘 0.39~0.6초
  const m=1-(1-mvP(t,.1,.58))**3,sh=m,pr=mvC(mvP(t,.5,.58)),gr=t>.58?mvB(mvP(t,.58,1)):0;   // 쫀득: 갈수록 느려지며 구 → 살짝 눌림 → 팍 튀어나와 조금 넘쳤다 자리잡음(사이에 멈춤 없음)
  const q=1-m,cx=lerp(f.x,to.x,.45),x=q*q*f.x+2*q*m*cx+m*m*to.x,y=q*q*f.y+2*q*m*f.y+m*m*to.y;   // 처음엔 옆으로 빠져나옴
  const r=gr>0?lerp(R0*.86,to.r,gr):lerp(f.r,R0,sh)*(1-.14*pr),K=gr>0?1:lerp(Math.cos(mo.A),1,sh),sc=r/WR,px=1/sc,ball=gr>0?Math.min(1,Math.max(0,(64-r)/(64-R0))):mvP(sh,.7,.97);   // 느려지며 차츰 구가 됨, 튀어나오면 바로 웨이퍼
  c.save();c.setTransform(d*sc,0,0,d*sc*K,d*x,d*y);c.rotate(gr>0?0:mo.B*(1-sh));c.scale(1,-1);
  if(t>.58){drawBuild(c,mo.l,px,t,B10);if(t>.92)drawSel(c,px,(t-.92)/.08);}
  else{c.beginPath();c.arc(0,0,WR,-Math.PI/2+.03,3*Math.PI/2-.03);c.lineTo(0,-WR+5);c.closePath();c.fillStyle=C.sunk;c.fill();c.lineWidth=1.5*px;c.strokeStyle=C.strong;c.stroke();
    const al=Math.min(1,Math.max(0,(r-R0)/(f.r-R0)))**1.5;if(al>0){c.globalAlpha=al;drawWafer(c,mo.l,px,mo.k0*r/f.r);c.globalAlpha=1;}}   // 작아질수록 die, 결함이 옅어짐
  c.restore();
  if(ball>0){c.setTransform(d,0,0,d,0,0);c.globalAlpha=ball;   // 구 = 왼쪽 위가 밝고 가장자리가 어두운 무늬(웨이퍼 색)
    const g=c.createRadialGradient(x-r*.35,y-r*K*.4,r*.08,x,y,r);g.addColorStop(0,'#fff');g.addColorStop(.5,C.sunk);g.addColorStop(1,C.strong);
    c.beginPath();c.ellipse(x,y,r,r*K,0,0,7);c.fillStyle=g;c.fill();c.lineWidth=1;c.strokeStyle=C.strong;c.stroke();c.globalAlpha=1;}
}
const FLY={5:fly5,6:fly6,7:fly7,8:fly8,9:fly9,10:fly10};

// ===================================================================== 사진 = 엔진 ws_photo(작업 자리 하나 = 한 장씩, 새로 부른 것 먼저). 손에 쥐는 사진 = 300장(Wafer Map 탭 PHOTO_KEEP 과 같음), 시안 2111 가짜 사진 자리
const PH=new Map(),PQ=[],PW=360,PHH=313,PHN=6;let phGen=0,phRun=0,phAC=new AbortController();
const b64u8=s=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u;};
// 앱 = io.fetchWsPhoto(HTTP 바이트), Status 파일 = 파일 안 자료(ws_photo 자리)
const wsPhoto=io.fetchWsPhoto||(async(layer,i)=>{const r=await call('ws_photo',{layer,i});return new File([b64u8(r.data)],r.name,{type:r.mime});});
function phDrop(k){const e=PH.get(k);PH.delete(k);e?.p.then(v=>{if(v)URL.revokeObjectURL(v.url);});}
function phReset(){phGen++;phAC.abort();phAC=new AbortController();PQ.length=0;for(const k of [...PH.keys()])phDrop(k);thReset();}
// 사진 매칭 창 사진 = 작게 만든 그림(큰 사진을 창마다 다시 풀지 않아 렉 없게, 소유자 12-11 시험판 피드백 4). 2000장까지 기억
const TH=new Map();
function thReset(){for(const e of TH.values())e.then(u=>{if(u)URL.revokeObjectURL(u);});TH.clear();}
function thumb(d,W){const k=`${d.l}:${d.ei}:${W}`;let e=TH.get(k);if(e){TH.delete(k);TH.set(k,e);return e;}
  e=phGet(d).then(async v=>{if(!v)return null;try{const b=await createImageBitmap(v.blob),s=Math.min(1,W*2.5/b.width),c=document.createElement('canvas');
    c.width=Math.max(1,Math.round(b.width*s));c.height=Math.max(1,Math.round(b.height*s));c.getContext('2d').drawImage(b,0,0,c.width,c.height);b.close();
    const o=await new Promise(r=>c.toBlob(r,'image/jpeg',.9));return o?URL.createObjectURL(o):null;}catch{return null;}});
  e.then(u=>{if(!u&&TH.get(k)===e)TH.delete(k);});   // 못 읽음 = 다음에 다시
  TH.set(k,e);if(TH.size>2000){const [k0,e0]=TH.entries().next().value;TH.delete(k0);e0.then(u=>{if(u)URL.revokeObjectURL(u);});}
  return e;}
// → {url(blob:), blob, mime, name} | null(못 읽음 = 다음에 다시)
function phGet(d){const k=d.l+':'+d.ei;let e=PH.get(k);
  if(e){PH.delete(k);PH.set(k,e);return e.p;}
  e={p:new Promise(res=>PQ.push({d,k,res,g:phGen}))};PH.set(k,e);if(PH.size>300)phDrop(PH.keys().next().value);
  phPump();return e.p;}
function phPump(){while(phRun<PHN&&PQ.length){phRun++;void phOne(PQ.pop()).finally(()=>{phRun--;phPump();});}}
async function phOne(q){if(q.g!==phGen){q.res(null);return;}
  let v=null;try{let blob=await wsPhoto(LAYERS[q.d.l],q.d.ei,phAC.signal);if(q.d.g&&!RO)blob=await grayCrop(blob,q.d);v={url:URL.createObjectURL(blob),blob,mime:blob.type,name:blob.name};}catch{v=null;}
  if(q.g!==phGen){if(v)URL.revokeObjectURL(v.url);q.res(null);return;}
  if(!v&&PH.has(q.k))PH.delete(q.k);q.res(v);}
// 흑백 프레임만(Color 없음, 소유자 12-18) = Gray Crop(Defect 박스): Camtek Wafer Map cropCanvas 와 같은 그림. 엔진 g = [px, py, 프레임 W, H, Color 시야 cw, ch, Gray 픽셀 µm, Defect 박스 µm 가로, 세로].
// Color 시야만큼 잘라(밖 = 검정) Color 크기 1380 × 1036 으로 늘림, 흑백, Defect 박스. Status 파일 = 자른 그림을 넣어 둠(다시 자르지 않음, RO)
async function grayCrop(blob,d){const [px,py,W,H,cw0,ch0,gp,bw,bh]=d.g,b=await createImageBitmap(blob);
  try{const sx=b.width/W,sy=b.height/H,x=px*sx,y=py*sy,cw=Math.max(1,Math.round(cw0*sx)),ch=Math.max(1,Math.round(ch0*sy)),left=Math.round(x-cw/2),top=Math.round(y-ch/2),ow=1380,oh=1036;   // 사진 픽셀 = 프레임 픽셀 × sx(실제 프레임 = 같은 크기)
    const raw=document.createElement('canvas');raw.width=cw;raw.height=ch;const r=raw.getContext('2d');r.fillStyle='#000';r.fillRect(0,0,cw,ch);
    const sl=Math.max(0,left),st=Math.max(0,top),sr2=Math.min(b.width,left+cw),sb=Math.min(b.height,top+ch);
    if(sr2>sl&&sb>st)r.drawImage(b,sl,st,sr2-sl,sb-st,sl-left,st-top,sr2-sl,sb-st);
    const c=document.createElement('canvas');c.width=ow;c.height=oh;const o=c.getContext('2d');o.imageSmoothingQuality='high';o.filter='grayscale(1)';o.drawImage(raw,0,0,ow,oh);o.filter='none';
    const fx=ow/cw,fy=oh/ch,hw=Math.max(1,bw/gp*sx)/2,hh=Math.max(1,bh/gp*sy)/2;cgDefBox(o,(x-left)*fx,(y-top)*fy,hw*fx,hh*fy,Math.max(ow,oh));
    const out=await new Promise(res=>c.toBlob(res,'image/jpeg',.92));if(!out)throw new Error('Gray Crop');
    return new File([out],String(blob.name||'gray').replace(/\.[^.]+$/,'')+'_crop.jpg',{type:'image/jpeg'});}
  finally{b.close();}}
const phImg=d=>phGet(d).then(v=>v&&new Promise(res=>{const im=new Image();im.onload=()=>res(im);im.onerror=()=>res(null);im.src=v.url;}));
// 캔버스 = 먼저 '사진 읽는 중', 사진이 오면 그 자리에 그림(비율 유지)
function photoCanvas(kind,d,l,w){const c=document.createElement('canvas');c.width=w*2;c.height=Math.round(w*2*PHH/PW);const g=c.getContext('2d');
  const say=t=>{g.fillStyle='#eef2f4';g.fillRect(0,0,c.width,c.height);g.fillStyle='#5f6b7a';g.font=`600 ${Math.max(11,Math.round(w/9))}px Pretendard, sans-serif`;g.fillText(t,8,c.height/2);};
  say('사진 읽는 중');
  if(phOk(d))phImg(d).then(im=>{if(!im){say('사진을 읽지 못함');return;}const k=Math.min(c.width/im.naturalWidth,c.height/im.naturalHeight),iw=im.naturalWidth*k,ih=im.naturalHeight*k;
    g.fillStyle='#eef2f4';g.fillRect(0,0,c.width,c.height);g.drawImage(im,(c.width-iw)/2,(c.height-ih)/2,iw,ih);});
  return c;}
const FM={
  K:{ven:'KLA',ph:'kla',phN:'리뷰 사진',noPh:'사진 없음, .001 에만 있는 결함',cls:d=>d.cls,keys:[],kn:c=>`${c} ${KCN[c]}`,
    axes:[['cls','분류별'],['ch','채널별'],['clu','클러스터별'],['carry','관통별']],chips:['cls','clu','ch'],
    rng:[['x','크기 X (XSIZE)','µm',d=>d.xs],['y','크기 Y (YSIZE)','µm',d=>d.ys],['i','INTENSITY','',d=>d.it]],
    th:['DEFECTID','Die','Die 안 µm (KLA)','분류','크기 (µm)','INTENSITY','채널','클러스터','사진','관통'],
    td:(d,die,dot)=>[d.did??d.id,die,inUm(d,'KLA'),dot+`${d.cls} ${KCN[d.cls]}`,`${d.xs} × ${d.ys}`,d.it,d.ch,d.clu||'<span class="na">없음</span>'],
    sz:d=>`${d.xs} × ${d.ys} µm`,words:d=>[d.cls,KCN[d.cls],d.ch,d.it,d.file]},
  CS:{ven:'Camtek',ph:'cam',phN:'Color 사진',noPh:'사진 없음, Surface.flt 에만 있는 결함',cls:d=>d.cls,keys:[],kn:c=>c,
    axes:[['cls','분류별'],['carry','관통별']],chips:['cls'],
    rng:[['x','Width','µm',d=>d.wd],['y','Length','µm',d=>d.ln],['i','Area','µm²',d=>d.ar]],
    th:['번호','Recipe','Die','Die 안 µm (Camtek)','분류 (장비 스캔)','Width × Length (µm)','Area (µm²)','사진','관통'],
    td:(d,die,dot)=>[d.id,d.rec,die,inUm(d,'Camtek'),dot+d.cls,`${d.wd} × ${d.ln}`,fmt(d.ar)],
    sz:d=>`${d.wd} × ${d.ln} µm`,words:d=>[d.cls,d.X,d.Y]},
  CR:{ven:'Camtek',ph:'cam',phN:'리뷰 사진',noPh:'',cls:d=>d.cls.split(', ')[0],keys:[],kn:c=>c,
    axes:[['cls','분류별'],['carry','관통별']],chips:['cls'],rng:[],
    th:['번호','Die','Die 안 µm (Camtek)','분류 (사진 이름)','사진','관통'],
    td:(d,die,dot)=>[d.id,die,inUm(d,'Camtek'),dot+esc(d.cls)],
    sz:d=>d.cls,words:d=>[d.cls]},
  '':{ven:'',ph:'cam',phN:'',noPh:'',cls:()=>'',keys:[],kn:c=>c,axes:[['carry','관통별']],chips:[],rng:[],th:['자료'],td:()=>[],sz:()=>'',words:()=>[]},
};
const Fm=()=>Wf().layers[layer].fm,FF=()=>FM[Fm()];
const inUm=(d,ven)=>d.noPos?'<span class="na">위치 없음</span>':(p=>`${um(p[0])}, ${um(p[1])}`)(ven==='KLA'?d.pos:K2C(d.pos));
const kindTxt=x=>x.fm?`${x.vendor} ${x.kind==='scan'?'스캔 결과':'리뷰 결과'}`:'자료 없음';
const kindShort=x=>x.fm?`${x.vendor==='KLA'?'KLA':'Camtek'} ${x.kind==='scan'?'스캔':'리뷰'}`:'자료 없음';
const phName=(fm,d)=>d&&d.rv?'리뷰 사진':FM[fm].phN||'사진';
const useTxt=x=>x.units.map(u=>{return`${u.name} (${u.kind==='scan'?'스캔 결과':'리뷰 결과'})`;}).join(', ')||'자료 없음';

// ===================================================================== 오른쪽 칸
const side=sr.querySelector('.side');
let sideTab='lay';   // 고른 결함 없을 때 탭 [Layer | Layer 매칭](12-07 둘째)
function renderSide(){
  const w=Wf(),tr=Tr();
  if(!sel){
    const m=Math.max(1,...tr.stats.map(s=>s.n)),longest=tr.long[0]?tr.long[0].t.ls.length:1;
    const has=w.layers.filter(x=>x.fm),nS=has.filter(x=>x.kind==='scan').length;
    const tabs=`<div class="seg stab" role="tablist" aria-label="Layer, Layer 매칭"><button type="button" role="tab" data-stab="lay" aria-selected="${sideTab==='lay'}">Layer</button><button type="button" role="tab" data-stab="pair" aria-selected="${sideTab==='pair'}">Layer 매칭</button></div>`;
    const lay=`<p class="cap">LAYER 관통 / 전체 DEFECT</p><ul class="bars">`+tr.stats.map((s,l)=>({s,l})).reverse().map(({s,l},i)=>{const x=w.layers[l],p=pairOf(l),ps=p&&pstat(p),sk=!LP.includes(l);
        const chip=sk?'<span class="stc none">건너뜀</span>':ps?`<span class="chips">${stc(ps)}${jcNow(p)?'<span class="stc jc">관통 판정 확인</span>':''}</span>`:'';
        return`<li data-l="${l}" class="${l===layer?'now':''}${x.fm?'':' no'}" title="${esc(useTxt(x))}"><b>${LAYERS[l]}</b><span class="ven">${sk?'건너뜀':kindShort(x)+(x.y?', wafer map만 존재':'')}</span>`+
        `<span class="bar"><i style="--i:${i};width:${s.inn/m*100}%"></i><i class="f" style="--i:${i};width:${s.fx/m*100}%"></i><i class="c" style="--i:${i};width:${s.jc/m*100}%"></i><i style="--i:${i};width:${(s.n-s.inn-s.fx-s.jc)/m*100}%"></i></span><em>${x.fm?(p?s.inn:'–')+' / '+s.n:'-'}</em>${chip}</li>`;}).join('')+`</ul>`+
      `<div class="key lkey"><span><i class="sq" style="--c:var(--map-carry)"></i>아래 Layer 에서 관통</span><span><i class="sq" style="--c:var(--fix)"></i>수동 보정 전 후보</span><span><i class="sq" style="--c:var(--chk)"></i>관통 판정 확인 필요</span><span><i class="sq" style="--c:var(--grey-300)"></i>이 Layer 에서 처음</span></div>`;
    const pair=`<p class="cap">LAYER 매칭 (아래 ↔ 위), LOT 전체</p><div class="lps">`+PR.slice().reverse().map(p=>{const s=pstat(p),c=counts(p),same=p.ua.ven===p.ub.ven;
        return`<button type="button" class="lp" data-pl="${p.i}" aria-pressed="${p.b===layer}"><span class="nm">${pname(p)}</span><span class="chips">${stc(s)}${jcNow(p)?`<span class="stc jc">관통 판정 확인 ${c.c}</span>`:''}</span><span class="eq">${p.ua.ven} ${tn(p.ta)} ↔ ${p.ub.ven} ${tn(p.tb)}${same?', 기본 값 0':''}</span>`+
        `<span class="nums">${s.k==='map'?`<span>판정 안 함, 결함 ${c.N}</span>`:`<span class="bar">${c.t?`<i style="width:${100*c.t/c.N}%"></i>`:''}${c.f?`<i class="f" style="width:${100*c.f/c.N}%"></i>`:''}${c.c?`<i class="c" style="width:${100*c.c/c.N}%"></i>`:''}<i style="width:${100*(c.N-c.t-c.f-c.c)/c.N}%"></i></span><span>관통 <b>${c.t}</b> / ${c.N}${c.f?`, 수동 보정 전 후보 ${c.f}`:''}${c.c?`, 관통 판정 확인 필요 ${c.c}`:''}</span>`}</span></button>`;}).join('')+
      `</div><div class="key lkey"><span>${stc({k:'auto',t:'자동 보정'})} 보정 초점으로 프로그램이 보정</span><span>${stc({k:'conf',t:'수동 보정'})} 사람이 고른 매칭으로 보정</span><span>${stc({k:'one',t:'수동 보정 (매칭 1개)'})} 매칭 1개로 보정, 정확하지 않음</span><span>${stc({k:'fix',t:'수동 보정 필요'})} 자동 보정 안 됨, 사람이 사진 2개로 보정</span><span>${stc({k:'jc',t:'관통 판정 확인'})} 보정 뒤 판정 경계 결함, 사람이 확인</span><span>${stc({k:'none',t:'관통 없음'})} ${stc({k:'map',t:'맵이 다름'})} 판정 안 함</span></div>`;
    side.innerHTML=`<div style="--i:0"><h3 class="wid" style="font-size:16px">${w.id}</h3><p class="sub">Lot ${LOT.lot}, Slot ${sl(w.slot)}</p></div>`+
      `<dl style="--i:1"><div><dt>자료 있는 Layer</dt><dd>${has.length} / ${NL} (스캔 결과 ${nS}, 리뷰 결과 ${has.length-nS})</dd></div><div><dt>결함, 전 Layer</dt><dd>${fmt(tr.total)}개</dd></div>`+
      `<div><dt>관통 결함</dt><dd>${fmt(tr.carried)}개, ${pct(tr.carried,tr.total)}</dd></div>${tr.fx?`<div><dt>수동 보정 전 후보</dt><dd>${fmt(tr.fx)}개, 관통 수에서 뺌</dd></div>`:''}${tr.jc?`<div><dt>관통 판정 확인 필요</dt><dd>${fmt(tr.jc)}개, 관통 수에서 뺌</dd></div>`:''}${tr.np?`<div><dt>위치 없음</dt><dd>${fmt(tr.np)}개, 지도 밖</dd></div>`:''}<div><dt>가장 긴 관통</dt><dd>${longest}개 Layer</dd></div></dl>`+
      `<div style="--i:2">${tabs}<div role="tabpanel" class="stp">${sideTab==='lay'?lay:pair}</div></div>`+
      `<div style="--i:3"><p class="cap">길게 관통한 결함</p>`+(tr.long.length?`<ul class="tracks">`+tr.long.slice(0,6).map(({t,i})=>{const d=w.layers[t.from].D[t.idx[0]];
        return`<li data-t="${i}"${t.lk.includes('f')?' class="fx"':t.lk.includes('c')?' class="chk"':''}><i></i><span><b>${LAYERS[t.from]} → ${LAYERS[t.to]}</b></span><em>${t.ls.length}개 Layer, Die (${dieXY(d).join(', ')})</em></li>`;}).join('')+`</ul>`
        :`<p class="empty">관통 결함이 없습니다.</p>`)+`</div>`+
      `<div style="--i:4"><p class="cap">이 WAFER 에 쓴 폴더 (1 단계, Layer 마다 하나)</p><ul class="uses">`+LAYERS.map((_,l)=>l).reverse().map(l=>{const x=w.layers[l],t=esc(LP.includes(l)?useTxt(x):'건너뜀, Lot 전체에 자료 없음');
        return`<li class="${x.fm?'':'no'}"><b>${LAYERS[l]}</b><span title="${t}">${t}</span></li>`;}).join('')+`</ul></div>`;
    return;
  }
  const t=tr.tracks[sel.t],x=w.layers[sel.l],fm=x.fm,d=sel.k>=0?x.D[sel.k]:null,j=d?.j,lo=j?.lo||null,ll=j?.ll,g=d?groupOf(d):null;
  const say=!d?`<b>${LAYERS[sel.l]}</b> 에는 이 자리 결함이 없습니다${fm?(x.y?'(wafer map만 존재, 이 Wafer 결함 없음)':''):'(이 Wafer 자료 없음)'}.`
    :j?.st==='c'&&!j.bd?`<b>수동 보정 전 후보</b>: 이 Layer 매칭은 자동 보정이 안 됐습니다. 아래 <b>${LAYERS[ll]}</b> #${lo.id} 와 같은 결함인지 [수동 보정] 에서 정합니다. 관통 수에서 뺍니다.`
    :j?.st==='c'?`<b>관통 판정 확인 필요</b>: 보정한 자리에서 아래 <b>${LAYERS[ll]}</b> #${lo.id} 까지 ${dtx(j.dd)}(판정 경계). 같은 결함인지 [관통 판정 확인] 에서 정합니다. 관통 수에서 뺍니다.`
    :t.ls.length>1?`<b>${LAYERS[t.from]}</b> → <b>${LAYERS[t.to]}</b> 에서 detect${lkTxt(t)?` (${lkTxt(t).slice(2)})`:''}`
    :d.noPos?'<b>위치 없음</b>: 사진 이름에 Die 안 숫자가 없어 지도에 그리지 않고 판정하지 않습니다.'
    :j?.st==='a'?'<b>맵이 다름</b>: 아래 Layer 와 맵이 달라 판정하지 않습니다.'
    :`<b>${LAYERS[t.from]}</b> 에서 detect`;
  const fig=(dd,l,cap)=>{const f=FM[w.layers[l].fm];return`<figure>${dd&&dd.photo&&phOk(dd)?`<span data-ph="${f.ph}" data-l="${l}" data-k="${dd===d?'me':'below'}"></span>`:`<div class="none">${dd?(dd.photo?'Status 파일: 관통, 후보 사진만':f.noPh):cap[1]}</div>`}<figcaption>${cap[0]}</figcaption></figure>`;};
  const row=(a,b,na)=>`<div><dt>${a}</dt><dd${na?' class="na"':''}>${b}</dd></div>`;
  const jw=d&&j?[(j.st==='t'||j.st==='c')&&j.dd!=null?`${j.st==='t'||j.bd||j.y||j.gap?'보정한 자리와':j.out?'Die 전체에서 찾은 보정 초점과':'기본 값과'} ${dtx(j.dd)}`:'',j.y?'사람이 고른 매칭':'',j.gap?'바로 아래 Layer 에 이 Wafer 자료 없음':''].filter(Boolean).join(', '):'';
  const jt=d&&j?jName(d,t)+(jw?qPop('why-j',jw,'판정 거리 보기'):''):'';
  side.innerHTML=`<div class="dhead" style="--i:0"><h3>${d?'Defect #'+d.id:'이 자리'}</h3><span class="badge">${LAYERS[sel.l]}</span><span class="badge ven">${kindTxt(x)}</span><span class="sp"></span><button type="button" data-act="clear">선택 해제</button></div>`+
    `<p class="say" style="--i:1">${say}</p>`+
    `<dl style="--i:2">`+(d?`<div class="w2"><dt>위치</dt><dd>${posHtml(d,x.vendor)}</dd></div>`+row('판정',jt+(j?.nj?`<br><span class="hn">${j.nj}</span>`:''))+(g?row('같은 위치',`${g.length}개 (${g.map(v=>'#'+v.id).join(', ')}), 점선 원`):'')+
      (fm==='K'?row('크기',FM.K.sz(d))+row('분류',`${d.cls} ${KCN[d.cls]}`)+row('파일',`<span style="font:12px var(--font-mono)">${esc(d.file)}</span>`)
      :fm==='CS'?row('Recipe',`Recipe ${d.rec}`)+row('크기',`${d.wd} × ${d.ln} µm, ${fmt(d.ar)} µm²`)+row('분류 (장비 스캔)',d.cls)
      :row('분류 (사진 이름)',esc(d.cls))+row('크기','없음, Camtek 리뷰 결과에 없음',1))+row('폴더',esc(d.src)):'')+`</dl>`+
    (t.ls.length>1?`<div class="seg ltab" role="tablist" aria-label="관통 Layer, 누르면 그 Layer 사진" style="--i:3">${t.ls.map((l,n)=>`<button type="button" role="tab" data-tl="${n}" aria-selected="${l===sel.l}">${LAYERS[l]}</button>`).join('')}</div>`:'')+
    `<div class="photo" style="--i:3"><div class="tb"><span>${d&&d.img.length?d.img.join(', '):'사진 없음'}</span><span class="sp"></span><button type="button" data-act="win">⧉ 사진 새 창</button></div>`+
    `<div class="row">${fig(d,sel.l,[d?phName(fm,d):'이 Layer',fm?(x.y?'wafer map만 존재, 이 Layer 에는 결함 없음':'이 Layer 에는 결함 없음'):'이 Wafer 자료 없음'])}`+
    `${lo?fig(lo,ll,[`아래 Layer, ${LAYERS[ll]}${j.st==='c'?` (${JT[stK(j)]})`:''}`,'']):`<figure><div class="none">${sel.l===LP[0]?'맨 아래 Layer':'아래 Layer 에 없음'}</div><figcaption>아래 Layer</figcaption></figure>`}</div></div>`+
    `<div style="--i:4"><p class="cap">LAYER 별 연결 (위 = 나중 공정, 누르면 그 Layer 의 이 결함)</p><ul class="chain">`+
    LAYERS.map((_,l)=>l).reverse().map((l,i)=>{const n=t.ls.indexOf(l),inn=n>=0,bdie=t.ls.length?w.layers[t.ls[0]].D[t.idx[0]]?.die:null,bb=!inn&&bdie!=null?w.layers[l].bb.get(bdie):null,mid=!inn&&l>t.from&&l<t.to,dd=inn?w.layers[l].D[t.idx[n]]:null,
        k=mid?t.ls.findIndex((v,q)=>v<l&&t.ls[q+1]>l):-1,up=inn&&n<t.ls.length-1?t.lk[n]:mid?t.lk[k]:null,dn=inn&&n>0?t.lk[n-1]:mid?t.lk[k]:null;
      const cls=[inn?'in':'',inn&&!n&&t.ls.length>1?'first':'',up?'up':'',dn?'down':'',up==='c'?'cu':'',dn==='c'?'cd':'',up==='f'?'fu':'',dn==='f'?'fd':'',mid?'sk':'',l===sel.l?'now':''].join(' ');
      const st0=mid?(LP.includes(l)?(w.layers[l].y?'wafer map만 존재, 건너뜀':'이 Wafer 자료 없음, 건너뜀'):'건너뜀'):!inn?(LP.includes(l)?(w.layers[l].fm?(w.layers[l].y?'wafer map만 존재':'없음'):'자료 없음'):'건너뜀'):!n?(t.ls.length>1?'처음':'있음'):dn==='c'?'관통 판정 확인 필요':dn==='f'?'수동 보정 전 후보':'관통',
        st=bb==null?st0:mid?`${st0}, 불량 Bin ${esc(bb)}`:`불량 Bin ${esc(bb)} (사진 없음)`;
      return`<li data-l="${l}" class="${cls}" style="--i:${i}"><span class="node"><i></i></span>${dd?(dd.photo&&phOk(dd)?`<span class="th" data-th="${l}"></span>`:'<span class="th none">사진<br>없음</span>'):'<span class="th none">없음</span>'}`+
        `<span><b>${LAYERS[l]}</b><small>${LP.includes(l)?kindShort(w.layers[l]):'건너뜀'}${dd?', #'+dd.id+', '+FM[w.layers[l].fm].sz(dd):''}</small></span><span class="st${dn==='c'&&inn?' chk':dn==='f'&&inn?' fx':''}">${st}</span></li>`;}).join('')+`</ul></div>`;
  side.querySelectorAll('[data-ph]').forEach(e=>e.replaceWith(photoCanvas(e.dataset.ph,e.dataset.k==='me'?d:lo,+e.dataset.l,160)));
  side.querySelectorAll('[data-th]').forEach(e=>{const l=+e.dataset.th;e.append(photoCanvas(FM[w.layers[l].fm].ph,w.layers[l].D[t.idx[t.ls.indexOf(l)]],l,52));});
}
side.addEventListener('click',e=>{
  const a=e.target.closest('[data-act]');
  if(a){if(a.dataset.act==='clear')setSel(null);else pwSide();return;}
  const sb=e.target.closest('[data-stab]');if(sb){sideTab=sb.dataset.stab;renderSide();side.querySelector(`[data-stab="${sideTab}"]`).focus();return;}
  const lp=e.target.closest('[data-pl]');if(lp){setLayer(PR[+lp.dataset.pl].b);return;}
  const tb=e.target.closest('[data-tl]');if(tb&&sel){const t=Tr().tracks[sel.t],n=+tb.dataset.tl;select(t.ls[n],t.idx[n]);return;}
  const li=e.target.closest('li[data-l]');
  if(li){const l=+li.dataset.l;
    // Layer 별 연결 줄 = 그 Layer 의 이 결함을 고름(Top view 고리 + 사진). 관통하지 않은 Layer 는 그 자리만(점선 고리)
    if(sel){const t=Tr().tracks[sel.t],n=t.ls.indexOf(l);if(n>=0){select(l,t.idx[n]);return;}}
    setLayer(l);return;}
  const tl=e.target.closest('li[data-t]');if(tl){const t=Tr().tracks[+tl.dataset.t];select(t.from,t.idx[0]);}
});
side.addEventListener('pointerover',e=>{const li=e.target.closest('li[data-l]'),tl=e.target.closest('li[data-t]');
  const h=li?+li.dataset.l:-1,ht=tl?+tl.dataset.t:-1;if(h!==hov||ht!==hiTrack){hov=locked?-1:h;hiTrack=ht;layoutStack();}});
side.addEventListener('pointerleave',()=>{hov=-1;hiTrack=-1;layoutStack();});

// ===================================================================== 바꾸기
function refresh(){renderTopHead();renderSide();syncSlots();layoutStack();dvSync();renderJudge();}
function select(l,k,how='quiet'){
  if(l!==layer)setLayer(l,false,how);
  const d=Wf().layers[l].D[k];sel={l,k,t:Tr().tid[l][k],x:d.x,y:d.y};refresh();
}
function setSel(s){sel=s;refresh();}
// how = 'stack'(스택을 누름 = 고른 움직임), 'quiet'(키, 목록 = 짧고 조용히)
function setLayer(l,keep=true,how='quiet'){
  if(l<0||l>=NL||l===layer&&how!=='stack')return;
  const prev=layer;
  if(how==='stack')startMotion(l,prev);
  else{mo=null;qt=RM.matches?null:{from:prev,t0:performance.now()};}
  layer=l;hovD=-1;
  if(sel&&keep){const t=Tr().tracks[sel.t],inn=t.ls.includes(l);
    sel=inn?(()=>{const k=t.idx[t.ls.indexOf(l)],d=Wf().layers[l].D[k];return{l,k,t:sel.t,x:d.x,y:d.y};})():{...sel,l,k:-1};}
  else if(!keep)sel=null;
  refresh();
}
function setWafer(w){
  if(w<0||w>=LOT.wafers.length||w===wafer&&maps.ready)return;
  const dir=w>wafer?1:-1;wafer=w;sel=null;hiTrack=-1;hovD=-1;hovS=null;mo=null;qt=null;maps.ready=true;drawMaps();
  drop.forEach((s,l)=>{s.v=48;s.u=0;s.t=0;s.at=performance.now()+(dir>0?l:NL-1-l)*45;});   // Layer 가 차례로 내려앉음
  flip.v=1;flip.t=0;zoom.t=1;panX.t=panY.t=0;
  $('waferBadge').textContent=`${Wf().id}, Slot ${sl(Wf().slot)}`;
  refresh();
}
function renderTopHead(){
  const s=Tr().stats[layer],x=Wf().layers[layer],p=pairOf(layer);
  $('topTitle').textContent=`${LAYERS[layer]} Top view`;
  $('topVen').textContent=`${kindTxt(x)}, 공정 ${TB500.layers[layer][1]}${x.fm?', '+tn(x.tool):''}${x.y?', wafer map만 존재 (결함 사진 없음)':''}`;
  const wn=[!LP.includes(layer)?'건너뜀':x.kind==='review'?'리뷰한 결함만':'',x.flip?'좌우 반전해 봄 (Notch 아래 기준)':''].filter(Boolean).join(', ');$('topWarn').textContent=wn;$('topWarn').hidden=!wn;
  $('topStat').innerHTML=`결함 <b>${s.n}</b>, 관통 <b>${p?s.inn+' ('+pct(s.inn,s.n)+')':'-'}</b>${s.fx?`, 수동 보정 전 후보 <b>${s.fx}</b>`:''}${s.jc?`, 관통 판정 확인 필요 <b>${s.jc}</b>`:''}${s.np?`, 위치 없음 <b>${s.np}</b>`:''}${s.x?`, 사진 없어 뺌 <b>${s.x}</b>`:''}${x.bb.size?`, 사진 없는 불량 Bin Die <b>${x.bb.size}</b>`:''}, 위로 관통 <b>${s.out===null?'-':s.out}</b>`;
  $('keyBb').hidden=!x.bb.size;
  renderState();
}

// ===================================================================== Slot 칸 = 위 막대 + 펼침(소유자 12-04 결정 C). Lot 이름 + 12~13 글자 Wafer ID
let maxT=1;
const scStrip=$('scStrip'),scPop=$('scPop'),scOpen=$('scOpen');
const keepIn=(box,el,top=0)=>{if(!box||!el)return;const b=box.getBoundingClientRect(),r=el.getBoundingClientRect();if(r.top<b.top+top)box.scrollTop+=r.top-b.top-top;else if(r.bottom>b.bottom)box.scrollTop+=r.bottom-b.bottom;};
const label=i=>`Slot ${sl(LOT.wafers[i].slot)}, ${LOT.wafers[i].id}, 결함 ${T[i].total}개 중 ${T[i].carried}개 관통`;
const mini=(i,w)=>`<span class="mini" style="width:${w}px" aria-hidden="true"><i style="width:${T[i].carried/maxT*100}%"></i><i style="width:${(T[i].total-T[i].carried)/maxT*100}%"></i></span>`;
function buildSlots(){
  const W=LOT.wafers;maxT=Math.max(1,...T.map(t=>t.total));
  $('scLot').textContent=LOT.lot;
  const miss=i=>W[i].layers.filter(x=>!x.fm).length;   // 자료 없는 Layer 수
  scStrip.innerHTML=W.map((w,i)=>`<button type="button" data-w="${i}" aria-pressed="false" aria-label="${label(i)}" title="${w.id}, Slot ${sl(w.slot)}, 관통 ${T[i].carried} / ${T[i].total}${miss(i)?', 자료 없는 Layer '+miss(i):''}"><b style="height:${T[i].carried/maxT*36}px"></b><b style="height:${(T[i].total-T[i].carried)/maxT*36}px"></b></button>`).join('');
  scPop.innerHTML=W.map((w,i)=>`<button type="button" class="sc-card" data-w="${i}" aria-pressed="false" aria-label="${label(i)}"><span class="wid">${w.id}</span><small>Slot ${sl(w.slot)}</small>${mini(i,140)}<small>결함 ${T[i].total}</small><small>${miss(i)?'자료 없는 Layer '+miss(i):'관통 '+T[i].carried}</small></button>`).join('');
}
function syncSlots(){
  for(const b of sr.querySelectorAll('#scStrip button,.sc-card'))b.setAttribute('aria-pressed',+b.dataset.w===wafer);
  const w=Wf(),tr=Tr();
  $('scId').textContent=w.id;
  $('scSub').textContent=`Slot ${sl(w.slot)} / ${LOT.wafers.length}, 결함 ${fmt(tr.total)}, 관통 ${fmt(tr.carried)}`;
}
function setScPop(open){scPop.hidden=!open;scOpen.setAttribute('aria-expanded',open);if(open)scPop.querySelector('[aria-pressed=true]')?.focus();}
on(document,'click',ev=>{const e={target:tgt(ev)};if(!e.target.closest)return;
  if(!LOT)return;
  const b=e.target.closest('#scStrip button,.sc-card');if(b){setWafer(+b.dataset.w);if(b.classList.contains('sc-card'))setScPop(false);return;}
  const n=e.target.closest('.sc-nav');if(n){setWafer(wafer+ +n.dataset.d);return;}
  if(e.target.closest('#scOpen')){setScPop(scPop.hidden);return;}
  if(!scPop.hidden&&!e.target.closest('#scPop'))setScPop(false);
});


// ===================================================================== 자세히 보기(KLA, Camtek Wafer Map 탭과 같은 부품: 구분 + 범례, 필터, Defect 리스트, 사진 + 사진 정보)
const dv=sr.querySelector('.dv'),dvBtn=$('dvBtn');
const dmap=dv.querySelector('.dv-mapw'),dcv=dmap.querySelector('canvas'),dctx=dcv.getContext('2d'),dtip=dmap.querySelector('.tip');
const F0=()=>({x0:'',x1:'',y0:'',y1:'',i0:'',i1:'',ph:new Set(),cls:new Set(),clu:new Set(),ch:new Set()});   // Set = 끈 칩
const DV={open:false,key:'',axe:'cls',hi:new Set(),q:'',fOpen:false,flt:{K:F0(),CS:F0(),CR:F0(),'':F0()},k:1,px:0,py:0,hov:-1,ret:null,sp:{},chk:new Set(),busy:false,halt:false,say:'',leg:[]};   // chk = 저장 목록(☑) '웨이퍼:Layer:번호', 처음 비어 있음(Wafer Map 탭과 같음)
const dvb=dv.querySelector('.dv-box');   // 새 창으로 옮겨 가는 부분(창이 막히면 이 화면 위 .dv 안에 그대로)
const PEN=['#7a8798','#d0652a','#b8402a','#93263b','#6d1f4f','#4b1d5e','#2e1a5a','#1b1442'];   // 관통 Layer 수: 1 = 이 Layer 만(회색), 2 부터 진해짐(흰 die 위 3:1 이상)
const tlen=i=>Tr().tracks[Tr().tid[layer][i]].ls.length;
let DVL=[];   // 필터, 검색에 맞는 결함 번호
const CR_NOTE='Camtek 리뷰 결과: 폴더에는 Defect 사진만 있고 리뷰한 결함만 있습니다. Die, Die 안 µm, 분류는 사진 이름에서 읽습니다(Die 안 숫자가 없으면 위치 없음). 크기, INTENSITY, 채널, 클러스터 값은 없어 필터와 열에서 뺍니다.';
const clsCol=c=>MACH_PAL[Math.max(0,FF().keys.indexOf(c))%MACH_PAL.length];
const trackTxt=(l,i)=>{const t=Tr().tracks[Tr().tid[l][i]],j=Wf().layers[l].D[i].j;return j?.st==='c'?JT[stK(j)]:t.ls.length>1?`${LAYERS[t.from]} → ${LAYERS[t.to]}, ${t.ls.length}개`:j?.st==='p'?'위치 없음':'';};
const grayK=d=>Fm()==='K'&&!d.photo;   // 앱 KLA Wafer Map 규칙: 사진 없음 = 회색
function dvKey(d,i){switch(DV.axe){case'cls':return grayK(d)?'x':'c'+FF().cls(d);case'ch':return'h'+d.ch;case'clu':return d.clu?'in':'out';default:return'n'+tlen(i);}}
function dvCol(d,i){switch(DV.axe){case'cls':return grayK(d)?C.gray:clsCol(FF().cls(d));case'ch':return chCol(d.ch);case'clu':return MACH_PAL[d.clu?0:1];default:return PEN[Math.min(PEN.length,tlen(i))-1];}}
function legItems(){
  const f=FF();
  if(DV.axe==='cls')return[...f.keys.map(c=>({k:'c'+c,name:f.kn(c),col:clsCol(c)}))];
  if(DV.axe==='ch')return chList().map(c=>({k:'h'+c,name:`채널 ${c}`,col:chCol(c)}));
  if(DV.axe==='clu')return[{k:'in',name:'클러스터 O',col:MACH_PAL[0]},{k:'out',name:'클러스터 X',col:MACH_PAL[1]}];
  return LAYERS.map((_,j)=>({k:'n'+(j+1),name:j?`${j+1}개 Layer 관통`:'이 Layer 만',col:PEN[Math.min(PEN.length-1,j)]}));   // 관통별 = 관통한 Layer 수(위, 아래 모두 셈)
}
const dvText=(d,i)=>[d.id,...dieXY(d),...FF().words(d),...d.img,d.src,...(d.rv||[]),trackTxt(layer,i)].join(' ').toLowerCase();
function dvPass(d,i){
  const f=DV.flt[Fm()],fm=FF(),num=(x,a,b)=>(a===''||x>=+a)&&(b===''||x<=+b);
  for(const [k,,,get] of fm.rng)if(!num(get(d),f[k+'0'],f[k+'1']))return false;
  if(fm.chips.includes('ph')&&f.ph.has(d.photo?'o':'x'))return false;
  if(fm.chips.includes('clu')&&(f.clu.has(d.clu?'o':'x')||f.ch.has(String(d.ch))))return false;
  if(f.cls.has(String(fm.cls(d))))return false;
  const ws=DV.q.toLowerCase().split(/\s+/).filter(Boolean);
  return !ws.length||ws.every(w=>dvText(d,i).includes(w));
}
const fltN=()=>{const f=DV.flt[Fm()];return['x0','x1','y0','y1','i0','i1'].filter(k=>f[k]!=='').length+['ph','cls','clu','ch'].filter(k=>f[k].size).length;};
function renderDvAll(){
  const w=Wf(),x=w.layers[layer],f=FF();
  if(!f.axes.some(([k])=>k===DV.axe))DV.axe=f.axes[0][0];
  $('dvTitle').textContent=`${LAYERS[layer]} 자세히 보기`;
  $('dvSub').textContent=`Lot ${LOT.lot}, ${w.id}, Slot ${sl(w.slot)}, ${kindTxt(x)}, 공정 ${TB500.layers[layer][1]}`;
  $('dvLayers').innerHTML=LAYERS.map((n,l)=>{const y=w.layers[l];return`<button type="button" role="tab" aria-selected="${l===layer}" data-dl="${l}">${n}<small>${y.fm?(y.vendor==='KLA'?'KLA':'Camtek')+(y.kind==='review'?' 리뷰':''):'없음'}</small></button>`;}).join('');
  const note=!x.fm?`이 Wafer 의 ${LAYERS[layer]} 는 등록한 폴더에 자료가 없습니다. 1 폴더 불러오기에서 이 Layer 줄의 칸을 확인하세요.`
    :x.fm==='CR'?CR_NOTE:x.kind==='review'?'리뷰 결과만 등록: 리뷰한 결함만 있어 아래, 위 Layer 와 관통이 적게 나올 수 있습니다(계획 4-2).':'';
  $('dvNote').textContent=note;$('dvNote').hidden=!note;
  $('dvAxes').innerHTML=f.axes.map(([k,t])=>`<button type="button" role="radio" aria-checked="${DV.axe===k}" data-ax="${k}">${t}</button>`).join('');
  $('dvTh').innerHTML=`<tr><th class="ck" title="☑ = 저장 목록 (Space)">☑</th>${f.th.map(t=>`<th>${t}</th>`).join('')}</tr>`;
  if(dvw&&!dvw.closed)dvw.document.title=`자세히 보기, ${LAYERS[layer]}, ${w.id}`;
  renderDvFlt();renderDvData();
}
function renderDvFlt(){
  const fm=Fm(),f=DV.flt[fm],F_=FF(),D=Wf().layers[layer].D,n=fltN();
  $('dvFltN').textContent=n;$('dvFltN').hidden=!n;$('dvFb').hidden=!DV.fOpen;$('dvFltTog').setAttribute('aria-expanded',DV.fOpen);
  $('dvFltSay').textContent={K:'값 범위, 사진, 분류, 클러스터, 채널',CS:'값 범위, 사진, 분류',CR:'Camtek 리뷰 결과 = 분류만(사진 글자)','':'자료 없음'}[fm];
  const cnt=fn=>{const m={};D.forEach(d=>{const k=String(fn(d));m[k]=(m[k]||0)+1;});return m;};
  const chips=(g,list,fn,col)=>{const m=cnt(fn);return list.filter(([val])=>m[val]).map(([val,t])=>`<button type="button" class="chip" data-g="${g}" data-v="${val}" aria-pressed="${!f[g].has(val)}">${col?`<i style="--c:${col(val)}"></i>`:''}${t} <em>${m[val]}</em></button>`).join('');};
  const frow=(t,b,col)=>`<div class="frow"><span class="fh">${t}</span><div class="fb${col?' col':''}">${b}</div></div>`;
  let h='';
  DV.sp={};for(const [k,,,get] of F_.rng){let a=Infinity,b=-Infinity;for(const d of D){const v=get(d);if(!Number.isFinite(v))continue;if(v<a)a=v;if(v>b)b=v;}DV.sp[k]=b>a?[a,b]:null;}   // 막대 양 끝 = 이 Layer 값의 가장 작은 값, 큰 값
  if(F_.rng.length)h+=`<div class="frow full"><span class="fh">값 범위</span><div class="fb col">${F_.rng.map(r=>rngHtml(r,f)).join('')}</div></div>`;
  if(F_.chips.includes('ph'))h+=frow(fm==='K'?'사진 (IMAGECOUNT)':'사진 (Color, 리뷰)',chips('ph',[['o','O'],['x','X']],d=>d.photo?'o':'x'));
  if(F_.keys.length)h+=frow({K:'분류 (CLASSNUMBER)',CS:'분류 (장비 스캔)',CR:'분류 (사진 글자)'}[fm],chips('cls',F_.keys.map(c=>[String(c),F_.kn(c)]),d=>F_.cls(d),c=>clsCol(fm==='K'?+c:c)));
  if(F_.chips.includes('clu')){
    h+=frow('클러스터 (CLUSTER NUMBER)',chips('clu',[['o','O'],['x','X']],d=>d.clu?'o':'x'));
    h+=frow('채널 (CHANNEL ID)',chips('ch',chList().map(c=>[String(c),String(c)]),d=>d.ch));
  }
  if(fm==='CR')h+=`<p class="sub fnote">Camtek 리뷰 결과 폴더에는 크기, INTENSITY, 채널, 클러스터 값이 없어 그 필터는 두지 않습니다. die, 좌표, 사진 이름은 위 찾기 칸으로 거릅니다.</p>`;
  if(!fm)h+=`<p class="sub fnote">이 Wafer 의 이 Layer 는 자료가 없습니다.</p>`;
  $('dvFb').innerHTML=h;F_.rng.forEach(([k])=>rngPaint(k));
}
// 값 범위 막대(Wafer Map 탭 Range 와 같은 동작): 막대를 누르거나 끌기 = 가까운 끝을 옮김(눈금 = 범위 ÷ 200 근처 1, 2, 5), 끝까지 = 그쪽 제한 없음, ← → = 한 눈금, Home End, 숫자 칸 = 그대로
const nice=sp=>{const e=10**Math.floor(Math.log10(sp/200));return[1,2,5,10].map(m=>m*e).find(x=>sp/x<=200)||sp;};
const nv=v=>Math.abs(v)>=1000?fmt(Math.round(v)):String(+v.toFixed(2));
function rngHtml([k,t,u],f){const sp=DV.sp[k];
  return`<div class="rng" role="group" aria-label="${t}" data-rk="${k}"><b>${t}</b><span class="prs${sp?'':' off'}" data-rk="${k}">${sp?`<span class="prs-lo">${nv(sp[0])}</span><span class="prs-hi">${nv(sp[1])}</span>`:''}<i class="prs-fill"></i>`+
    [0,1].map(j=>`<span class="prs-th" tabindex="${sp?0:-1}" role="slider" data-j="${j}" aria-label="${t} ${j?'최대':'최소'} 막대"><i></i></span>`).join('')+
    `</span><input type="number" step="any" data-n="${k}0" value="${f[k+'0']}" placeholder="최소" aria-label="${t} 최소"> ~ <input type="number" step="any" data-n="${k}1" value="${f[k+'1']}" placeholder="최대" aria-label="${t} 최대"><span class="prs-u">${u}</span></div>`;}
function rngPaint(k){const g=dvb.querySelector(`.rng[data-rk="${k}"]`);if(!g)return;const sp=DV.sp[k],f=DV.flt[Fm()],a=f[k+'0'],b=f[k+'1'];
  g.classList.toggle('on',a!==''||b!=='');if(!sp)return;
  const fr=v=>Math.min(1,Math.max(0,(v-sp[0])/(sp[1]-sp[0]))),p0=a===''?0:fr(+a),p1=b===''?1:fr(+b),at=p=>`calc(${p*100}% + ${10-20*p}px)`,fill=g.querySelector('.prs-fill');
  fill.style.left=p0?at(p0):'0px';fill.style.right=p1<1?at(1-p1):'0px';
  g.querySelectorAll('.prs-th').forEach((th,j)=>{const v=j?b:a;th.style.left=at(j?p1:p0);th.setAttribute('aria-valuemin',sp[0]);th.setAttribute('aria-valuemax',sp[1]);th.setAttribute('aria-valuenow',v===''?sp[j]:+v);});}
let rngT=0,rdrag=null;
function rngGo(){clearTimeout(rngT);const c=fltN();$('dvFltN').textContent=c;$('dvFltN').hidden=!c;renderDvData();}
function rngSet(k,j,fr,now){const sp=DV.sp[k];if(!sp)return;const f=DV.flt[Fm()],st=nice(sp[1]-sp[0]),dec=Math.max(0,-Math.floor(Math.log10(st)));
  let v=(j===0&&fr<=.001)||(j===1&&fr>=.999)?'':+(sp[0]+Math.round(Math.min(1,Math.max(0,fr))*(sp[1]-sp[0])/st)*st).toFixed(dec);
  const o=f[k+(j?'0':'1')];if(v!==''&&o!=='')v=j?Math.max(v,+o):Math.min(v,+o);
  f[k+j]=String(v);const inp=dvb.querySelector(`input[data-n="${k}${j}"]`);if(inp)inp.value=f[k+j];rngPaint(k);
  clearTimeout(rngT);if(now)rngGo();else rngT=setTimeout(rngGo,200);}
const rngAt=(p,x)=>{const r=p.getBoundingClientRect();return r.width>20?(x-r.left-10)/(r.width-20):0;};
dvb.addEventListener('pointerdown',e=>{const p=e.target.closest('.prs');if(!p||e.button||p.classList.contains('off'))return;e.preventDefault();
  const k=p.dataset.rk,sp=DV.sp[k],f=DV.flt[Fm()],fr=rngAt(p,e.clientX),pv=j=>f[k+j]===''?j:(+f[k+j]-sp[0])/(sp[1]-sp[0]);
  rdrag={k,p,j:Math.abs(fr-pv(0))<=Math.abs(fr-pv(1))?0:1};p.setPointerCapture(e.pointerId);p.querySelectorAll('.prs-th')[rdrag.j].focus({preventScroll:true});rngSet(k,rdrag.j,fr);});
dvb.addEventListener('pointermove',e=>{if(rdrag)rngSet(rdrag.k,rdrag.j,rngAt(rdrag.p,e.clientX));});
dvb.addEventListener('pointerup',()=>{if(rdrag){rdrag=null;rngGo();}});
dvb.addEventListener('keydown',e=>{const th=e.target.closest?.('.prs-th');if(!th)return;const k=th.parentElement.dataset.rk,j=+th.dataset.j,sp=DV.sp[k];if(!sp)return;
  const st=nice(sp[1]-sp[0]),v0=DV.flt[Fm()][k+j],cur=v0===''?sp[j]:+v0;let v;
  if(e.key==='ArrowLeft'||e.key==='ArrowDown')v=cur-st;else if(e.key==='ArrowRight'||e.key==='ArrowUp')v=cur+st;else if(e.key==='Home')v=sp[0];else if(e.key==='End')v=sp[1];else return;
  e.preventDefault();e.stopPropagation();rngSet(k,j,(v-sp[0])/(sp[1]-sp[0]),true);});
function renderDvData(){
  const D=Wf().layers[layer].D,f=FF();
  DVL=[];D.forEach((d,i)=>{if(dvPass(d,i))DVL.push(i);});
  const items=legItems(),cnt={};for(const i of DVL){const k=dvKey(D[i],i);cnt[k]=(cnt[k]||0)+1;}
  DV.leg=items.filter(x=>cnt[x.k]).map(x=>({...x,n:cnt[x.k]}));
  $('dvLeg').innerHTML=`<p class="cap">${f.axes.find(a=>a[0]===DV.axe)[1].toUpperCase()}, 누르면 진하게</p>`+items.filter(x=>cnt[x.k]).map(x=>`<button type="button" data-k="${x.k}" aria-pressed="${DV.hi.has(x.k)}"><i style="--c:${x.col}"></i><span>${x.name}</span><em>${cnt[x.k]}</em></button>`).join('');
  $('dvN').textContent=DVL.length===D.length?`${fmt(D.length)}개`:`${fmt(DVL.length)} / ${fmt(D.length)}개`;
  $('dvCnt').innerHTML=`Defect <b>${fmt(DVL.length)}</b>${DVL.length<D.length?` / ${fmt(D.length)}`:''}, 사진 ${fmt(DVL.filter(i=>D[i].photo).length)}`;
  $('dvTb').innerHTML=DVL.map(i=>{const d=D[i],[ci,cj]=dieXY(d),sl=sel&&sel.k===i?' class="sel"':'',tr=trackTxt(layer,i)||'<span class="na">-</span>',dot=`<i class="dot" style="--c:${dvCol(d,i)}"></i>`;
    return`<tr data-i="${i}"${sl}><td class="ck"><input type="checkbox" data-ck="${i}" tabindex="-1"${DV.chk.has(ckKey(i))?' checked':''} aria-label="${d.id} 저장 목록"></td>${f.td(d,`${ci}, ${cj}`,dot).map(v=>`<td>${v}</td>`).join('')}<td class="ox"${d.g?' title="Gray 만, Color 사진 없음"':''}>${d.g?'G':d.photo?'O':'X'}</td><td>${tr}</td></tr>`;}).join('')||
    `<tr><td colspan="10" class="na" style="padding:12px">${D.length?'맞는 Defect 가 없습니다.':'이 Wafer 의 이 Layer 는 자료가 없습니다.'}</td></tr>`;
  keepIn($('dvTw'),$('dvTb').querySelector('tr.sel'),30);
  renderPick();renderDvInfo();paintDv();
}
function renderDvInfo(){
  const w=Wf(),x=w.layers[layer],fm=x.fm,el=$('dvInfo'),d=sel&&sel.k>=0?x.D[sel.k]:null;
  if(!d){el.innerHTML=`<h4>사진, 사진 정보</h4><p class="sub">${!fm?'이 Wafer 의 이 Layer 는 자료가 없습니다.':sel?`${LAYERS[layer]} 에는 고른 자리에 결함이 없습니다(지도의 점선 고리).`:'점이나 리스트 줄을 누르세요.'}</p>`;return;}
  const pr=(a,b,na,w2)=>`<dt>${a}</dt><dd class="${na?'na ':''}${w2?'w2':''}">${b}</dd>`,tr=trackTxt(layer,sel.k)||'이 Layer 에만 있음';
  const body=pr('위치',posHtml(d,x.vendor),0,1)+(fm==='K'?pr('크기',FM.K.sz(d))+pr('INTENSITY',d.it)+pr('채널',d.ch)+pr('분류',`${d.cls} ${KCN[d.cls]}`)+pr('클러스터',d.clu||'없음',!d.clu)
    :fm==='CS'?pr('Recipe',d.rec)+pr('분류 (장비 스캔)',d.cls)+pr('크기',FM.CS.sz(d))+pr('Area',`${fmt(d.ar)} µm²`)
    :pr('분류 (사진 이름)',esc(d.cls))+pr('크기, INTENSITY','없음, Camtek 리뷰 결과에 없음',1,1));
  el.innerHTML=`<h4>${fm==='K'?'DEFECTID':'Defect'} ${d.id}<em>${w.id}, ${LAYERS[layer]}</em></h4><div class="in"><div class="ph${d.photo?' has':''}" id="dvPh"${d.photo?' data-pw title="두 번 누르면 사진 새 창"':''}>${d.photo?'':FM[fm].noPh}</div><dl>`+
    pr('Lot',LOT.lot)+pr('Wafer',`${w.id}, Slot ${sl(w.slot)}`)+pr('Layer',`${LAYERS[layer]}, 공정 ${TB500.layers[layer][1]}, ${kindTxt(x)}`,0,1)+pr('사진',d.photo?`${d.g?'Gray Crop (Defect 박스), Color 사진 없음, Gray 프레임 ':''}<span class="pwn" data-pw title="두 번 누르면 사진 새 창">${esc(d.img[d.img.length-1])}</span>`:'없음',!d.photo,1)+
    body+pr('폴더',esc(d.src),0,1)+(d.rv?pr('리뷰 결과',esc(d.rv.join(', ')),0,1):'')+pr('관통',tr,0,1)+`</dl></div>`;
  if(d.photo)$('dvPh').append(photoCanvas(FM[fm].ph,d,layer,220));
}
function paintDv(){
  if(!DV.open)return;
  const W=dmap.clientWidth,H=dmap.clientHeight;if(W<50||H<50)return;
  const dpr=dcv.ownerDocument.defaultView.devicePixelRatio||1;if(dcv.width!==Math.round(W*dpr)||dcv.height!==Math.round(H*dpr)){dcv.width=Math.round(W*dpr);dcv.height=Math.round(H*dpr);}
  const c=dctx,sc=(Math.min(W,H)-40)/TB500.diameter*DV.k,cx=W/2+DV.px,cy=H/2+DV.py,px=1/sc,D=Wf().layers[layer].D;
  c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,W,H);
  c.save();c.setTransform(dpr*sc,0,0,-dpr*sc,dpr*cx,dpr*cy);
  c.beginPath();c.arc(0,0,WR,-Math.PI/2+.03,3*Math.PI/2-.03);c.lineTo(0,-WR+5);c.closePath();c.fillStyle=C.sunk;c.fill();c.lineWidth=1.5*px;c.strokeStyle=C.strong;c.stroke();
  c.fillStyle='#fff';c.fill(DIEM);const b=bbP(Wf().layers[layer]);if(b){c.fillStyle=C.bb;c.fill(b);}c.lineWidth=px;c.strokeStyle=C.strong;c.stroke(DIEM);
  // 점 = 앱 Wafer Map 탭 규칙: 사진 있음 = 3.6 px 채움 + 흰 테두리, 사진 없음 = 3 px(분류별은 회색 채움, 다른 구분은 고리). 범례를 누르면 나머지 흐리게
  const lit=DV.hi.size?k=>DV.hi.has(k):null;
  for(const i of DVL){const d=D[i];if(d.noPos)continue;const col=dvCol(d,i),st=d.photo,a=lit&&!lit(dvKey(d,i))?.15:1;
    c.globalAlpha=a;c.beginPath();c.arc(d.x,d.y,(st?3.6:3)*px,0,7);
    if(!st&&DV.axe!=='cls'){c.lineWidth=1.6*px;c.strokeStyle=col;c.stroke();}
    else{c.fillStyle=col;if(st){c.fill();c.lineWidth=px;c.strokeStyle='#fff';c.stroke();}else{c.globalAlpha=a*.8;c.fill();}}}
  c.globalAlpha=1;
  if(DV.hov>=0){const d=D[DV.hov];c.beginPath();c.arc(d.x,d.y,7*px,0,7);c.lineWidth=1.5*px;c.strokeStyle=C.t2;c.stroke();}
  drawSel(c,px);
  c.restore();
  c.fillStyle=C.t2;c.font='400 12px Pretendard, "Malgun Gothic", sans-serif';c.textAlign='left';c.textBaseline='middle';c.fillText('Notch',cx+10,cy+WR*sc-4);
  if(!D.length&&!Wf().layers[layer].y){c.textAlign='center';c.font='700 14px Pretendard, "Malgun Gothic", sans-serif';c.fillText(`${LAYERS[layer]} 자료 없음`,cx,cy);}   // wafer map만 존재 = 지도 위 글 없음(소유자 12-18, 오류처럼 보임)
  $('dvZoom').textContent=`확대 ${DV.k.toFixed(1)}×`;
}
function dvAt(e){const r=dcv.getBoundingClientRect(),W=r.width,H=r.height,sc=(Math.min(W,H)-40)/TB500.diameter*DV.k,x=(e.clientX-r.left-W/2-DV.px)/sc,y=-(e.clientY-r.top-H/2-DV.py)/sc,D=Wf().layers[layer].D;
  let best=-1,bd=(9/sc)**2;for(const i of DVL){const q=(D[i].x-x)**2+(D[i].y-y)**2;if(q<bd){bd=q;best=i;}}return best;}
let ddrag=null;
dcv.addEventListener('pointerdown',e=>{ddrag={x:e.clientX,y:e.clientY,px:DV.px,py:DV.py,moved:false};dcv.setPointerCapture(e.pointerId);});
dcv.addEventListener('pointermove',e=>{
  if(ddrag){const dx=e.clientX-ddrag.x,dy=e.clientY-ddrag.y;if(Math.hypot(dx,dy)>4)ddrag.moved=true;
    if(ddrag.moved){dcv.classList.add('grab');DV.px=ddrag.px+dx;DV.py=ddrag.py+dy;dtip.classList.remove('on');paintDv();return;}}
  const i=dvAt(e);if(i!==DV.hov){DV.hov=i;paintDv();}
  $('dvHover').textContent=i>=0?`#${Wf().layers[layer].D[i].id}, Die ${dieXY(Wf().layers[layer].D[i]).join(', ')}`:'';
  if(i<0){const r=dcv.getBoundingClientRect(),sc=(Math.min(r.width,r.height)-40)/TB500.diameter*DV.k,q=bbAt(Wf().layers[layer],(e.clientX-r.left-r.width/2-DV.px)/sc,-(e.clientY-r.top-r.height/2-DV.py)/sc);
    q?placeTip(dtip,dmap,e,bbTip(...q)):dtip.classList.remove('on');return;}
  placeTip(dtip,dmap,e,tipHtml(layer,i));
});
dcv.addEventListener('pointerup',e=>{const was=ddrag;ddrag=null;dcv.classList.remove('grab');if(was&&!was.moved){const i=dvAt(e);i>=0?select(layer,i):setSel(null);}});
dcv.addEventListener('pointerleave',()=>{if(DV.hov>=0){DV.hov=-1;paintDv();}dtip.classList.remove('on');$('dvHover').textContent='';});
dcv.addEventListener('wheel',e=>{e.preventDefault();const r=dcv.getBoundingClientRect(),k0=DV.k,k1=Math.min(40,Math.max(1,k0*Math.pow(1.2,-e.deltaY/100))),mx=e.clientX-r.left-r.width/2,my=e.clientY-r.top-r.height/2;
  DV.px=mx-(mx-DV.px)*k1/k0;DV.py=my-(my-DV.py)*k1/k0;DV.k=k1;if(k1===1)DV.px=DV.py=0;paintDv();},{passive:false});
let dvRO=null;
function dvObserve(w){dvRO?.disconnect();dvRO=new w.ResizeObserver(()=>paintDv());dvRO.observe(dmap);}   // 창마다 자기 ResizeObserver
dvObserve(window);offs.push(()=>dvRO?.disconnect());
// 자세히 보기 사진, 사진 이름 두 번 누르기 = 사진 새 창(따로 둔 [⧉ 새 창] 대신, 소유자 12-11 시험판 피드백 5)
dvb.addEventListener('dblclick',e=>{if(e.target.closest('[data-pw]')){e.preventDefault();e.target.ownerDocument.getSelection()?.removeAllRanges();pwDv();}});
dv.addEventListener('click',e=>{if(e.target===dv)closeDv();});   // 새 창이 막혀 이 화면 위에 열었을 때 바깥 누르기
dvb.addEventListener('click',e=>{
  if(e.target.closest('[data-x]')){closeDv();return;}
  const ck=e.target.closest('input[data-ck]');if(ck){flipChk(+ck.dataset.ck,ck.checked);return;}
  const pv=e.target.closest('[data-pk],[data-sv],[data-halt],#dvSave');
  if(pv){if(pv.dataset.pk)pickAll(pv.dataset.pk==='all');else if(pv.dataset.sv)saveList(pv.dataset.sv);else if(pv.dataset.halt!=null)DV.halt=true;else saveView();return;}
  const t=e.target.closest('[data-dl],[data-ax],.dv-leg button,.chip,tr[data-i],[data-act],#dvFltTog,#dvFltClr,#dvFit');if(!t)return;
  if(t.dataset.dl){setLayer(+t.dataset.dl);return;}
  if(t.dataset.ax){DV.axe=t.dataset.ax;DV.hi.clear();renderDvAll();return;}
  if(t.dataset.k){DV.hi.has(t.dataset.k)?DV.hi.delete(t.dataset.k):DV.hi.add(t.dataset.k);renderDvData();return;}
  if(t.classList.contains('chip')){const s=DV.flt[Fm()][t.dataset.g],v=t.dataset.v;s.has(v)?s.delete(v):s.add(v);renderDvFlt();renderDvData();dvb.querySelector(`.chip[data-g="${t.dataset.g}"][data-v="${v}"]`)?.focus();return;}
  if(t.dataset.i){select(layer,+t.dataset.i);return;}
  if(t.dataset.act){pwDv();return;}
  if(t.id==='dvFltTog'){DV.fOpen=!DV.fOpen;renderDvFlt();return;}
  if(t.id==='dvFltClr'){DV.flt[Fm()]=F0();renderDvFlt();renderDvData();return;}
  if(t.id==='dvFit'){DV.k=1;DV.px=DV.py=0;paintDv();}
});
dvb.addEventListener('input',e=>{const n=e.target.dataset.n;if(n){DV.flt[Fm()][n]=e.target.value.trim();rngPaint(n.slice(0,-1));const c=fltN();$('dvFltN').textContent=c;$('dvFltN').hidden=!c;renderDvData();}
  else if(e.target.id==='dvQ'){DV.q=e.target.value;renderDvData();}});
function dvStep(dir){if(!DVL.length)return;const at=sel&&sel.k>=0?DVL.indexOf(sel.k):-1,n=at<0?(dir>0?0:DVL.length-1):Math.min(DVL.length-1,Math.max(0,at+dir));select(layer,DVL[n]);}
function dvSync(){if(!DV.open)return;const key=wafer+':'+layer;if(DV.key!==key){DV.key=key;DV.ver=JV;DV.hi.clear();DV.hov=-1;renderDvAll();}else if(DV.ver!==JV){DV.ver=JV;renderDvData();}
  else{for(const r of $('dvTb').querySelectorAll('tr[data-i]'))r.classList.toggle('sel',!!sel&&sel.k===+r.dataset.i);keepIn($('dvTw'),$('dvTb').querySelector('tr.sel'),30);renderDvInfo();paintDv();}}
// 자세히 보기 = 새 창(원래 창 옆, 스택 새 창과 같은 방식: 같은 화면을 옮겨 그림, 다시 읽지 않음). 원래 창에서 Wafer, Layer, 결함을 바꾸면 따라감. 창이 막히면 이 화면 위에
function openDv(){
  if(DV.open){if(dvw&&!dvw.closed)dvw.focus();return;}
  DV.open=true;DV.key=wafer+':'+layer;DV.ret=sr.activeElement;DV.k=1;DV.px=DV.py=0;DV.hov=-1;DV.say='';
  const sw=screen.availWidth,sl=screen.availLeft||0,st=screen.availTop||0,w=Math.min(1440,sw),h=Math.min(940,screen.availHeight-40);
  let x=screenX+outerWidth;if(x+w>sl+sw)x=screenX-w;if(x<sl)x=sl+sw-w;
  const y=Math.max(st,Math.min(screenY,st+screen.availHeight-h-40));
  dvw=window.open('','waferStackDv'+(++popN),`popup,width=${w},height=${h},left=${x},top=${y}`);
  if(dvw){const d=dvw.document;d.documentElement.lang='ko';
    d.head.innerHTML=popHead();
    d.body.className='wsf dvpop';d.body.replaceChildren(dvb);d.addEventListener('keydown',onKey);{const w=dvw;w.addEventListener('pagehide',()=>{if(dvw===w)closeDv();});}dvObserve(dvw);
    d.fonts.load('700 13px Pretendard').then(()=>paintDv(),()=>{});
  }else{toast('새 창이 막혀 이 화면 위에 엽니다. 이 페이지의 팝업을 허용하면 새 창으로 열립니다.');dv.hidden=false;document.documentElement.style.overflow='hidden';}
  renderDvAll();(dvw?$('dvTw'):dvb.querySelector('[data-x]')).focus();
}
function closeDv(){
  if(!DV.open)return;DV.open=false;DV.halt=true;dtip.classList.remove('on');
  if(dvb.ownerDocument!==document){dv.append(dvb);dvObserve(window);}
  const w=dvw;dvw=null;if(w&&!w.closed)w.close();
  dv.hidden=true;document.documentElement.style.overflow='';(DV.ret||dvBtn).focus?.();
}
on(window,'pagehide',()=>{if(dvw&&!dvw.closed)dvw.close();});


// ===================================================================== 저장(Wafer Map 탭과 같음): 💾 저장 = 보이는 지도 PNG + 보이는 Defect CSV, ☑ 저장 목록 = 📊 엑셀(사진이 칸 안), 🗂 사진 zip
// 앱 = 로컬 결과 폴더 TB500 WaferStack\ 에만(덮어쓰기 없음, 원본 폴더에는 쓰지 않음). 시안 = 브라우저 다운로드 폴더
// ===================================================================== 사진 새 창 = 앱 KLA, Camtek 공통 창(KlaPhotoWin PopWin + PhotoView, WaferStack.tsx 가 그림, 원래 창 옆, 막히면 화면 오른쪽 칸).
// 시안 2224 '앱에서는 사진 새 창(KLA, Camtek 공통)이 원래 창 옆에 열립니다'. ↑↓ = 연 리스트 차례, 사진 없는 줄도 건너뛰지 않고 '사진 없음' + 이유, Space = ☑(자세히 보기 저장 목록)
let PWIN=null,pwFocus=0;   // {list:[{d,l,w,why}], k, at:'dv'|'side'}
const pwKey=d=>`${d.w}:${d.l}:${d.i}`;
function pwItem(o){const {d,l,w}=o,x=LOT.wafers[w].layers[l],f=FM[x.fm],wid=LOT.wafers[w].id;
  if(!d)return{key:`${w}:${l}:-`,b:`${LAYERS[l]}`,t:wid,name:'',path:'',ref:'',checked:false,why:o.why,load:()=>Promise.resolve(null)};
  const rw=LOT.R[LAYERS[l]],rv=rw?.rows[d.ei]?.[10]||[],u=x.u||{},sep=(u.path||'').includes('\\')?'\\':'/',nm=d.photo?d.img[d.img.length-1]||'':'';   // Camtek 스캔 file = Surface.flt, 사진 이름 = img
  return{key:pwKey(d),b:`${LAYERS[l]} #${d.id}`,t:`${wid}, Die (${d.X}, ${d.Y}) ${f.cls(d)}, ${jName(d,T[w].tracks[T[w].tid[l][d.i]])}${d.g?', Gray Crop (Defect 박스), Color 사진 없음':''}`,
    name:nm,path:nm&&u.path?u.path.replace(/[\\/]+$/,'')+sep+nm.replace(/[\\/]/g,sep):'',ref:(rw?.raw||[]).map((n,k)=>`${n} ${rv[k]??''}`).join(', '),
    checked:DV.chk.has(pwKey(d)),why:!nm?(f.noPh||'사진 파일 없음'):!phOk(d)?'Status 파일: 관통, 후보 사진만':undefined,load:()=>phGet(d).then(v=>v?v.url:null)};}
function pwShow(){
  if(!PWIN){io.photo(null);return;}
  io.photo({n:PWIN.list.length,k:PWIN.k,item:pwItem(PWIN.list[PWIN.k]),chain:pwChain(PWIN.list[PWIN.k]),nChk:DV.chk.size,focus:pwFocus,
    go:k=>{if(!PWIN||k<0||k>=PWIN.list.length)return;PWIN.k=k;const o=PWIN.list[k];if(o.d&&o.w===wafer&&(PWIN.at==='side'||o.l===layer))select(o.l,o.d.i);pwShow();},
    check:()=>{const d=PWIN&&PWIN.list[PWIN.k].d;if(!d)return;const k=pwKey(d);DV.chk.has(k)?DV.chk.delete(k):DV.chk.add(k);if(DV.open&&d.w===wafer&&d.l===layer)renderDvData();pwShow();},
    close:pwClose});}
// 관통 양상(사슬 Layer 2개 이상) = Layer 별 사진을 아래 Layer 부터 이어서 한 화면(소유자 12-11 시험판 피드백 6), 칸 누름 = 그 사진(연 리스트에 있을 때)
function pwChain(o){const d=o.d;if(!d)return undefined;const t=T[d.w],id=t?.tid[d.l]?.[d.i],tr=id>=0?t.tracks[id]:null;if(!tr||tr.ls.length<2)return undefined;
  return tr.ls.map((l,n)=>{const v=LOT.wafers[d.w].layers[l].D[tr.idx[n]],it=pwItem({d:v,l,w:d.w}),k=PWIN.list.findIndex(x=>x.d===v);
    return{key:it.key,b:it.b,t:`Die (${v.X}, ${v.Y}), ${n?JT[tr.lk[n-1]]||'':'처음'}`,why:it.why,now:v===d,k,load:it.load};});}
function pwOpen(list,k,at){if(!list.length)return;PWIN={list,k:Math.max(0,k),at};pwFocus++;pwShow();}
function pwClose(){if(!PWIN)return;PWIN=null;pwShow();}
// 자세히 보기 = 보이는 Defect 리스트 차례(필터, 검색 뒤 DVL)
function pwDv(){if(!sel||sel.k<0)return;const D=Wf().layers[layer].D;pwOpen(DVL.map(i=>({d:D[i],l:layer,w:wafer})),DVL.indexOf(sel.k),'dv');}
// 오른쪽 칸 = 'Layer 별 연결' 줄 차례(위 = 나중 공정, 소유자 12-11 답). 결함 없는 줄 = 그 줄 글(건너뜀, 이 Layer 에는 결함 없음, 이 Wafer 자료 없음)
function pwSide(){if(!sel)return;const w=Wf(),t=Tr().tracks[sel.t];if(!t)return;const ls=LAYERS.map((_,l)=>l).reverse();
  pwOpen(ls.map(l=>{const n=t.ls.indexOf(l);if(l===sel.l&&sel.k>=0)return{d:w.layers[l].D[sel.k],l,w:wafer};if(n>=0)return{d:w.layers[l].D[t.idx[n]],l,w:wafer};
    const mid=l>t.from&&l<t.to;return{d:null,l,w:wafer,why:mid?(LP.includes(l)?(w.layers[l].y?'wafer map만 존재, 건너뜀':'이 Wafer 자료 없음, 건너뜀'):'건너뜀'):LP.includes(l)?(w.layers[l].fm?(w.layers[l].y?'wafer map만 존재, 이 Layer 에는 결함 없음':'이 Layer 에는 결함 없음'):'이 Wafer 자료 없음'):'건너뜀'};}),ls.indexOf(sel.l),'side');}
const ckKey=i=>`${wafer}:${layer}:${i}`;
function dvSay(m){DV.say=m;showMsg();}
function showMsg(){const pre=`${wafer}:${layer}:`,on=new Set(DVL.map(i=>pre+i)),out=[...DV.chk].filter(k=>k.startsWith(pre)&&!on.has(k)).length,el=$('dvMsg');
  const t=[DV.say,out?`필터, 검색 밖 ☑ ${fmt(out)}개는 저장하지 않음`:''].filter(Boolean);el.hidden=!t.length;el.innerHTML=t.join(', ');}
function renderPick(){const D=Wf().layers[layer].D,L=DVL.filter(i=>DV.chk.has(ckKey(i))),b=$('dvPkn');
  b.textContent=`☑ ${fmt(L.length)} / ${fmt(DVL.length)}개`;b.classList.toggle('on',L.length>0);
  dvb.querySelector('[data-pk=all]').disabled=!DVL.length;dvb.querySelector('[data-pk=none]').disabled=!L.length;
  dvb.querySelector('[data-sv=xlsx]').disabled=DV.busy||!L.length;dvb.querySelector('[data-sv=zip]').disabled=DV.busy||!L.some(i=>D[i].photo);$('dvSave').disabled=DV.busy||!Fm();showMsg();}
function flipChk(i,on){const k=ckKey(i);on?DV.chk.add(k):DV.chk.delete(k);renderPick();}
function pickAll(on){for(const i of DVL)on?DV.chk.add(ckKey(i)):DV.chk.delete(ckKey(i));renderDvData();}
const stamp=()=>{const d=new Date();return`${d.getFullYear()}${two(d.getMonth()+1)}${two(d.getDate())}_${two(d.getHours())}${two(d.getMinutes())}${two(d.getSeconds())}`;};
const baseName=()=>`WaferStack_${LOT.lot}_${Wf().id}_${LAYERS[layer]}_${stamp()}`.replace(/[\\/:*?"<>|\s]/g,'_');
// 저장 = 엔진 ws_save(로컬 결과 폴더 TB500 WaferStack 에만, 덮어쓰기 없음, 원본 폴더에는 쓰지 않음). 2 MB 조각으로 이어 씀 → {stem, path, folder}
const u8b64=u=>{let s='';for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return btoa(s);};
async function saveOut(blob,name,kind){
  if(RO){const a=document.createElement('a'),url=URL.createObjectURL(blob);a.href=url;a.download=`${name}.${kind}`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);return{stem:name,folder:'다운로드 폴더'};}   // Status 파일 = 브라우저 다운로드(시안과 같음)
  const u=new Uint8Array(await blob.arrayBuffer()),N=2000000;let r=null;
  for(let i=0;i===0||i<u.length;i+=N){const q=await call('ws_save',{name:r?r.stem:name,kind,data:u8b64(u.subarray(i,i+N)),append:!!r});if(!r)r=q;}
  return r;}
// 엑셀 사진: 원본 = 사진 파일 그대로(jpeg, png 밖 = 같은 픽셀 PNG), 끔 = 240 폭 JPEG(Wafer Map 탭과 같음). 못 읽음 = null
async function picOf(d,orig){const v=await phGet(d),im=v&&await new Promise(res=>{const i=new Image();i.onload=()=>res(i);i.onerror=()=>res(null);i.src=v.url;});if(!im)return null;
  if(orig&&(v.mime==='image/jpeg'||v.mime==='image/png'))return{data:new Uint8Array(await v.blob.arrayBuffer()),w:im.naturalWidth,h:im.naturalHeight,ext:v.mime.slice(6)};
  const c=document.createElement('canvas');c.width=orig?im.naturalWidth:240;c.height=orig?im.naturalHeight:Math.round(240*im.naturalHeight/im.naturalWidth);c.getContext('2d').drawImage(im,0,0,c.width,c.height);
  return orig?{data:await toBytes(c,'image/png'),w:c.width,h:c.height,ext:'png'}:{data:await toBytes(c,'image/jpeg',.88),w:c.width,h:c.height,ext:'jpeg'};}
const toBytes=(c,type,q)=>new Promise(r=>c.toBlob(b=>r(b),type,q)).then(async b=>new Uint8Array(await b.arrayBuffer()));
const tags=v=>String(v).replace(/<[^>]+>/g,'');
function rowVals(i){const w=Wf(),x=w.layers[layer],d=x.D[i],[ci,cj]=dieXY(d);   // CSV, 엑셀 같은 줄 = 리스트 열 + 앞뒤 정보
  return[LOT.lot,w.id,sl(w.slot),LAYERS[layer],kindTxt(x),...FF().td(d,`${ci}, ${cj}`,'').map(tags),d.g?'G':d.photo?'O':'X',d.photo?d.img.join(', '):'',trackTxt(layer,i)||'이 Layer 만',d.src];}
const rowHead=()=>['Lot','Wafer','Slot','Layer','자료',...FF().th.slice(0,-2),'사진','사진 파일','관통','폴더'];
async function saveView(){
  if(DV.busy||!Fm())return;const name=baseName();
  const h=DV.hov;DV.hov=-1;paintDv();   // 마우스 고리는 빼고 보이는 그대로(고른 결함 고리는 둠)
  const W=dcv.width,H=dcv.height,k=W/dmap.clientWidth,c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');
  g.fillStyle='#fff';g.fillRect(0,0,W,H);g.drawImage(dcv,0,0);DV.hov=h;paintDv();
  g.scale(k,k);g.font='700 13px Pretendard, "Malgun Gothic", sans-serif';g.textBaseline='middle';g.fillStyle=C.t1;
  g.fillText(`Lot ${LOT.lot}, ${Wf().id}, ${LAYERS[layer]}, ${kindTxt(Wf().layers[layer])}, Defect ${fmt(DVL.length)}`,12,16);
  const leg=DV.leg,cap=FF().axes.find(a=>a[0]===DV.axe)[1],lw=190,lx=W/k-lw-10;g.fillStyle='rgba(255,255,255,.94)';g.strokeStyle=C.line;g.fillRect(lx,8,lw,24+leg.length*18);g.strokeRect(lx,8,lw,24+leg.length*18);
  g.font='700 11px Pretendard, "Malgun Gothic", sans-serif';g.fillStyle=C.t2;g.fillText(cap,lx+8,20);g.font='400 12px Pretendard, "Malgun Gothic", sans-serif';
  leg.forEach((x,j)=>{const yy=38+j*18,a=DV.hi.size&&!DV.hi.has(x.k)?.35:1;g.globalAlpha=a;g.fillStyle=x.col;g.beginPath();g.arc(lx+13,yy,4.5,0,7);g.fill();g.fillStyle=C.t1;g.textAlign='left';g.fillText(x.name,lx+24,yy);g.textAlign='right';g.fillText(fmt(x.n),lx+lw-8,yy);g.globalAlpha=1;});
  const q=v=>{const t=String(v??'');return/[",\r\n]/.test(t)?'"'+t.replace(/"/g,'""')+'"':t;};
  const csv='\ufeff'+[rowHead(),...DVL.map(rowVals)].map(r=>r.map(q).join(',')).join('\r\n');
  DV.busy=true;renderPick();
  try{const a=await saveOut(new Blob([await toBytes(c,'image/png')]),name,'png'),b=await saveOut(new Blob([csv]),name,'csv');
    dvSay(`저장: ${esc(a.stem)}.png, ${esc(b.stem)}.csv (Defect ${fmt(DVL.length)}개), 폴더 ${esc(a.folder)}`);}
  catch(e){dvSay(esc(errorText(e)));}finally{DV.busy=false;if(DV.open)renderPick();}
}
async function saveList(kind){
  if(DV.busy)return;const x=Wf().layers[layer],f=FF(),L=DVL.filter(i=>DV.chk.has(ckKey(i)));
  if(!L.length){dvSay('저장 목록(☑)이 비어 있습니다. 리스트에서 줄을 ☑ 하세요.');return;}
  const orig=$('dvXo').checked,name=baseName(),what=kind==='xlsx'?'엑셀':'사진 zip';DV.busy=true;DV.halt=false;renderPick();
  const tick=k=>dvSay(`${what} 만드는 중 ${fmt(k)} / ${fmt(L.length)} <button type="button" class="sm" data-halt>■ 멈춤</button>`);
  const pic=d=>picOf(d,orig);   // 원본 = 사진 파일 그대로, 끔 = 줄여 JPEG(Wafer Map 탭과 같음)
  try{
    let blob,say,k=0;
    if(kind==='xlsx'){const head=rowHead(),cols=[...head.map(t=>[t,t==='폴더'?240:t==='사진 파일'||t==='관통'?170:Math.max(70,t.length*9+20)]),['사진',260]],rows=[],pics=[];
      for(const i of L){if(DV.halt)break;const d=x.D[i];rows.push([...rowVals(i),d.photo?null:'(사진 없음)']);if(d.photo){const q=await pic(d);if(q)pics.push({row:rows.length,col:head.length,...q});else rows[rows.length-1][head.length]='(사진을 읽지 못함)';}if(++k%20===0){tick(k);await new Promise(r=>setTimeout(r));}}
      if(!DV.halt){blob=xlsxBlob('저장 목록',cols,rows,pics);say=`Defect ${fmt(rows.length)}개, 사진 ${fmt(pics.length)}장`;}
    }else{const files=[],names=new Set();
      for(const i of L){if(DV.halt)break;const d=x.D[i];if(d.photo){const e=await phGet(d);if(e){const nm=e.name,dot=nm.lastIndexOf('.'),st=dot>0?nm.slice(0,dot):nm,ex=dot>0?nm.slice(dot):'';let p=`${LAYERS[layer]}/${nm}`,j=2;
          while(names.has(p.toLowerCase()))p=`${LAYERS[layer]}/${st}_${j++}${ex}`;names.add(p.toLowerCase());files.push([p,new Uint8Array(await e.blob.arrayBuffer())]);}}
        if(++k%20===0){tick(k);await new Promise(r=>setTimeout(r));}}
      if(!DV.halt){if(!files.length){dvSay('☑ Defect 에 사진이 없습니다.');return;}blob=zipStore(files,'application/zip');say=`사진 ${fmt(files.length)}장, 사진 파일 그대로`;}
    }
    if(DV.halt||!blob){dvSay('멈췄습니다. 저장하지 않았습니다.');return;}
    const r=await saveOut(blob,name,kind);dvSay(`저장: ${esc(r.stem)}.${kind} (${say}), 폴더 ${esc(r.folder)}`);
  }catch(e){dvSay(esc(errorText(e)));}finally{DV.busy=false;if(DV.open)renderPick();}
}
// xlsx, zip 만들기 = rev6 xlsxBlob, zipStore 와 같음(외부 라이브러리 없음, 저장 방식 zip). cols = [[제목, 폭 px]], pics = [{row(1부터), col(0부터), data, w, h, ext}]
const XL_IMG_H=180;
const xmlEsc=v=>String(v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const xlCol=n=>{let s='';n++;while(n){const m=(n-1)%26;s=String.fromCharCode(65+m)+s;n=(n-1-m)/26;}return s;};
function xlsxBlob(sheet,cols,rows,pics){const NS='http://schemas.openxmlformats.org/spreadsheetml/2006/main',RN='http://schemas.openxmlformats.org/officeDocument/2006/relationships',X='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
  const imgRow=new Set(pics.map(p=>p.row)),last=xlCol(cols.length-1)+(rows.length+1),E=9525;
  const cell=(v,r,c,st)=>{const ref=xlCol(c)+r;if(v==null||v==='')return`<c r="${ref}" s="${st}"/>`;
    return typeof v==='number'&&Number.isFinite(v)?`<c r="${ref}" s="${st}"><v>${v}</v></c>`:`<c r="${ref}" s="${st}" t="inlineStr"><is><t xml:space="preserve">${xmlEsc(v)}</t></is></c>`;};
  const sd=[`<row r="1" ht="33" customHeight="1">${cols.map((c,j)=>cell(c[0],1,j,1)).join('')}</row>`];
  rows.forEach((R,k)=>{const r=k+2;sd.push(`<row r="${r}"${imgRow.has(k+1)?` ht="${(XL_IMG_H+10)*0.75}" customHeight="1"`:''}>${R.map((v,j)=>cell(v,r,j,2)).join('')}</row>`);});
  const ws=X+`<worksheet xmlns="${NS}" xmlns:r="${RN}"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>`
    +`<sheetFormatPr defaultRowHeight="15"/><cols>${cols.map((c,j)=>`<col min="${j+1}" max="${j+1}" width="${Math.max(4,(c[1]-5)/7).toFixed(2)}" customWidth="1"/>`).join('')}</cols>`
    +`<sheetData>${sd.join('')}</sheetData><autoFilter ref="A1:${last}"/><drawing r:id="rId1"/></worksheet>`;
  const anc=pics.map((p,k)=>{const bw=cols[p.col][1]-10,f=Math.min(bw/p.w,XL_IMG_H/p.h),cx=Math.round(p.w*f*E),cy=Math.round(p.h*f*E);
    return`<xdr:oneCellAnchor><xdr:from><xdr:col>${p.col}</xdr:col><xdr:colOff>${5*E}</xdr:colOff><xdr:row>${p.row}</xdr:row><xdr:rowOff>${5*E}</xdr:rowOff></xdr:from><xdr:ext cx="${cx}" cy="${cy}"/>`
      +`<xdr:pic><xdr:nvPicPr><xdr:cNvPr id="${k+2}" name="사진 ${k+1}"/><xdr:cNvPicPr><a:picLocks noChangeAspect="1"/></xdr:cNvPicPr></xdr:nvPicPr>`
      +`<xdr:blipFill><a:blip r:embed="rId${k+1}"/><a:stretch><a:fillRect/></a:stretch></xdr:blipFill>`
      +`<xdr:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></xdr:spPr></xdr:pic><xdr:clientData/></xdr:oneCellAnchor>`;}).join('');
  return zipStore([
    ['[Content_Types].xml',X+`<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="jpeg" ContentType="image/jpeg"/><Default Extension="png" ContentType="image/png"/>`
      +`<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`
      +`<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/><Override PartName="/xl/drawings/drawing1.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/></Types>`],
    ['_rels/.rels',X+`<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${RN}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ['xl/workbook.xml',X+`<workbook xmlns="${NS}" xmlns:r="${RN}"><sheets><sheet name="${xmlEsc(sheet)}" sheetId="1" r:id="rId1"/></sheets>`
      +`<definedNames><definedName name="_xlnm._FilterDatabase" localSheetId="0" hidden="1">'${xmlEsc(sheet)}'!$A$1:$${xlCol(cols.length-1)}$${rows.length+1}</definedName></definedNames></workbook>`],
    ['xl/_rels/workbook.xml.rels',X+`<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${RN}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${RN}/styles" Target="styles.xml"/></Relationships>`],
    ['xl/styles.xml',X+`<styleSheet xmlns="${NS}"><fonts count="2"><font><sz val="10"/><name val="맑은 고딕"/></font><font><b/><sz val="10"/><name val="맑은 고딕"/></font></fonts>`
      +`<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFD9E1F2"/><bgColor indexed="64"/></patternFill></fill></fills>`
      +`<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>`
      +`<cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>`
      +`<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`],
    ['xl/worksheets/sheet1.xml',ws],
    ['xl/worksheets/_rels/sheet1.xml.rels',X+`<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${RN}/drawing" Target="../drawings/drawing1.xml"/></Relationships>`],
    ['xl/drawings/drawing1.xml',X+`<xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="${RN}">${anc}</xdr:wsDr>`],
    ['xl/drawings/_rels/drawing1.xml.rels',X+`<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${pics.map((p,k)=>`<Relationship Id="rId${k+1}" Type="${RN}/image" Target="../media/image${k+1}.${p.ext}"/>`).join('')}</Relationships>`],
    ...pics.map((p,k)=>[`xl/media/image${k+1}.${p.ext}`,p.data])],'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');}
const CRC_T=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;t[n]=c>>>0;}return t;})();
function crc32(b){let c=0xffffffff;for(let i=0;i<b.length;i++)c=CRC_T[(c^b[i])&255]^(c>>>8);return(c^0xffffffff)>>>0;}
function zipStore(files,type){const te=new TextEncoder(),parts=[],cen=[];let off=0;const d=new Date(),dt=((d.getFullYear()-1980)<<9)|((d.getMonth()+1)<<5)|d.getDate(),tm=(d.getHours()<<11)|(d.getMinutes()<<5)|(d.getSeconds()>>1);
  for(const [name,body] of files){const nm=te.encode(name),data=typeof body==='string'?te.encode(body):body,crc=crc32(data),h=new DataView(new ArrayBuffer(30));
    h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(6,0x0800,true);h.setUint16(8,0,true);h.setUint16(10,tm,true);h.setUint16(12,dt,true);h.setUint32(14,crc,true);h.setUint32(18,data.length,true);h.setUint32(22,data.length,true);h.setUint16(26,nm.length,true);h.setUint16(28,0,true);
    parts.push(h.buffer,nm,data);const c=new DataView(new ArrayBuffer(46));
    c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);c.setUint16(6,20,true);c.setUint16(8,0x0800,true);c.setUint16(10,0,true);c.setUint16(12,tm,true);c.setUint16(14,dt,true);c.setUint32(16,crc,true);c.setUint32(20,data.length,true);c.setUint32(24,data.length,true);
    c.setUint16(28,nm.length,true);c.setUint32(42,off,true);cen.push(c.buffer,nm);off+=30+nm.length+data.length;}
  const cl=cen.reduce((a,b)=>a+(b.byteLength!=null?b.byteLength:b.length),0),e=new DataView(new ArrayBuffer(22));
  e.setUint32(0,0x06054b50,true);e.setUint16(8,files.length,true);e.setUint16(10,files.length,true);e.setUint32(12,cl,true);e.setUint32(16,off,true);
  return new Blob([...parts,...cen,e.buffer],{type});}
dvBtn.addEventListener('click',openDv);


// ===================================================================== 판정 화면(소유자 12-07 ~ 12-11 정함): 두 띠(수동 보정 필요, 관통 판정 확인 필요), Top view 보정 띠, 사진 매칭 창 두 모양, 판정 설정 창, Status 저장, 시험 기록
const JT={t:'관통',f:'수동 보정 전 후보',c:'관통 판정 확인 필요',n:'이 Layer 에서 처음',p:'위치 없음',a:'맵이 다름, 판정 안 함'};
// 관통 사슬에 든 결함 = 맨 아래도 '관통'(소유자 12-10 넷째 13, 18). 사슬 없이 처음인 결함 = 글 없음
const jName=(d,t)=>d?.j?.st==='n'&&t&&t.ls.length>1?'관통':d?.j?.nj?'판정 못 함':JT[stK(d?.j)]||'';
const lkTxt=t=>`${t.lk.includes('f')?', 수동 보정 전 후보 포함':''}${t.lk.includes('c')?', 관통 판정 확인 필요 포함':''}`;
const chainTxt=(t,d)=>t.ls.length>1?`${LAYERS[t.from]} → ${LAYERS[t.to]}, ${t.ls.length}개 Layer${lkTxt(t)}`:d?.j?.st==='n'?'':JT[stK(d?.j)]||'';
// [?] = 누르면 설명이 열림(같은 줄 아래). 판정의 거리 같은 설명용
const qPop=(id,h,lab)=>`<button type="button" class="qbtn" data-why aria-expanded="false" aria-controls="${id}" aria-label="${lab}">?</button><span class="whyp" id="${id}" hidden>${h}</span>`;
// 작업자 글 = MSG 하나. 자동 보정 안 된 이유 = [?] 를 눌러야 보임(12-08)
const kOf=p=>manNow(p)?'fix':'jc',whyLab=k=>k==='fix'?'자동 보정 안 된 이유 보기':'관통 판정 확인 이유 보기';
const whyQ=(id,h,lab=whyLab('fix'))=>qPop(id,h,lab);
const whyTxt=(p,k=kOf(p))=>`<b>${k==='fix'?'자동 보정 안 된 이유':'관통 판정 확인 이유'} = ${qTitle(p,k)}</b>: ${reason(p,k)}`;
const pid=p=>`${LAYERS[p.a]}|${LAYERS[p.b]}|${p.ta}|${p.tb}`;
const stc=s=>`<span class="stc ${s.k}">${s.t}</span>`;
// 위 띠 둘(소유자 12-11): 위 = 수동 보정 필요(빨강, Layer 매칭 전체의 보정 값을 사람이 정함), 아래 = 관통 판정 확인 필요(주황, 보정 값 그대로, 판정 경계 결함만)
function renderJudge(){
  if(!LOT)return;const F=fixes(),J=jcs(),a=$('stripFix'),b=$('stripJc');
  $('tolBadge').textContent=`관통 판정 범위 ${CFG.judge} µm`;
  const hn=p=>`<span class="hn">${p.many?`Wafer ${p.ws.size}장`:`${tn(p.ta)} → ${tn(p.tb)}`}</span>`;
  if(!F.length&&!J.length){a.className='strip done';a.textContent='수동 보정 필요 없음, 관통 판정 확인 필요 없음. 모든 Layer 매칭 판정 완료.';a.hidden=false;b.hidden=true;}
  else{a.hidden=!F.length;b.hidden=!J.length;
    a.className='strip fix';a.innerHTML=`<div class="h">수동 보정 필요<br>${F.length}개</div>`+F.map(p=>{const f=counts(p).f;
      return`<div class="qk"><div class="q">${pname(p)} ${hn(p)}</div><div class="w"><b>${qTitle(p,'fix')}</b>: ${MSG}</div><div class="bs"><button type="button" class="sm red" data-pk="${p.i}" data-kind="fix">수동 보정</button>${whyQ('why-s'+p.i,whyTxt(p,'fix'),whyLab('fix'))}<span class="hn">${f?`안 하면 후보 ${f}개 = 관통 수에서 뺌`:'안 하면 관통 없음'}</span></div></div>`;}).join('');
    b.className='strip jc';b.innerHTML=`<div class="h">관통 판정 확인 필요<br>${J.length}개</div>`+J.map(p=>{const c=counts(p).c;
      return`<div class="qk"><div class="q">${pname(p)} ${hn(p)}</div><div class="w">${pstat(p).t} 됨, 판정 경계(${CFG.judge} ~ ${FIX.border} µm) 결함 ${c}개</div><div class="bs"><button type="button" class="sm amb" data-pk="${p.i}" data-kind="jc">관통 판정 확인</button><button type="button" class="sm" data-jc1="${p.i}" title="기준 사진마다 창의 첫 번째 사진(가장 가까운 위 결함)을 골라 바로 확인">모두 첫 번째 사진으로</button>${whyQ('why-j'+p.i,whyTxt(p,'jc'),whyLab('jc'))}<span class="hn">안 하면 ${c}개 = 관통 수에서 뺌</span></div></div>`;}).join('');}
  renderBan();renderLab();
}
// Top view 보정 띠 = 지금 Layer 와 바로 아래 Layer 의 Layer 매칭
function renderState(){
  const el=$('tvState'),l=layer,p=pairOf(l);
  if(!LP.includes(l)){el.innerHTML='<div class="stl none"><b>건너뜀</b><span>Lot 전체에 자료 없음. 관통 사슬 = 이 Layer 를 건너 아래, 위 Layer 를 이음</span></div>';return;}
  if(!p){el.innerHTML='<div class="stl none"><b>맨 아래 Layer</b><span>기준 좌표. 아래 Layer 없음, 모든 결함 = 이 Layer 에서 처음</span></div>';return;}
  const C=p.cls,s=pstat(p),cv=v=>`(${um(v[0])}, ${um(v[1])}) µm`,eq=`${LAYERS[p.a]} ↔ ${LAYERS[p.b]}, ${tn(p.ta)} ↔ ${tn(p.tb)}${p.many?` (Wafer ${p.ws.size}장)`:''}${p.ua.ven===p.ub.ven?', 기본 값 0':''}`;
  // 첫 말 = 보정 상태(자동 보정, 수동 보정, 수동 보정 필요), 보정이 됐고 판정 경계 결함이 남으면 뒤에 주황 '관통 판정 확인 필요 n개'
  const jc=jcNow(p)?`<span class="jcb"><span class="stc jc">관통 판정 확인 필요 ${counts(p).c}개</span>${whyQ('why-t',whyTxt(p,'jc'),whyLab('jc'))}<button type="button" class="sm amb" data-pk="${p.i}" data-kind="jc">관통 판정 확인</button></span>`:'';
  const redo=`<button type="button" class="sm" data-pk="${p.i}" data-kind="fix">수동 보정 다시</button>`;
  el.innerHTML=manNow(p)?`<div class="stl fix"><b>수동 보정 필요</b><span>${eq}. ${qTitle(p,'fix')}: ${MSG}</span>${whyQ('why-t',whyTxt(p,'fix'),whyLab('fix'))}<span class="sp"></span><button type="button" class="sm red" data-pk="${p.i}" data-kind="fix">수동 보정</button></div>`
    :s.k==='auto'?`<div class="stl auto"><b>자동 보정</b><span>${eq}. 보정 초점: 관통 결함 ${C.F.spots}개, Wafer ${C.F.wafers}장</span><span class="v">보정 값 ${cv(C.F.c)}, 기본 값 기준</span>${jc?'<span class="sp"></span>'+jc:''}</div>`
    :s.k==='conf'||s.k==='one'?`<div class="stl conf${s.k==='one'?' one':''}"><b>수동 보정</b>${s.k==='one'?'<span class="stc one">매칭 1개, 정확하지 않은 보정</span>':''}<span>${eq}. 사람이 고른 매칭 ${[...p.pick.values()].filter(u=>u!=='none').length}개로 보정${s.k==='one'?'(2개 이상보다 정확하지 않음, 같은 결함을 더 찾으면 [수동 보정 다시])':''}</span>${p.corr?`<span class="v">보정 값 ${cv(p.corr)}, 기본 값 기준</span>`:''}<span class="sp"></span>${jc}${redo}</div>`
    :s.k==='map'?`<div class="stl map"><b>맵이 다름</b><span>${eq}. 맵 .txt 의 Die 칸 크기, 범위가 달라 판정 안 함. 관통 사슬 = 여기서 끊김</span></div>`
    :`<div class="stl none"><b>관통 없음</b><span>${eq}. ${p.applied?'사람이 사진으로 정함: 모두 매칭 없음':esc(C.why||'')}</span>${p.applied?`<span class="sp"></span>${redo}`:''}</div>`;
}
on(sr,'click',e=>{const b=e.target.closest('[data-why]');if(!b)return;const p=$(b.getAttribute('aria-controls')),open=p.hidden;p.hidden=!open;b.setAttribute('aria-expanded',String(open));});
on(sr,'click',e=>{const b=e.target.closest('[data-pk]');if(b&&LOT)void openPickLoaded(PR[+b.dataset.pk],b,b.dataset.kind);});
on(sr,'click',e=>{const b=e.target.closest('[data-jc1]');if(b&&LOT)void jcFirst(PR[+b.dataset.jc1],b);});
// 관통 판정 확인 알림마다 [모두 첫 번째 사진으로] = 기준 사진마다 창의 첫 사진(보정한 자리에서 가장 가까운 위 결함)을 골라 바로 확인(소유자 12-11 시험판 피드백 2)
async function jcFirst(p,b){if(applying||!p)return;applying=true;b.disabled=true;
  const picks=p.cards.jc.map(c=>[c.lo.ei,c.cs[0]?c.cs[0].u.ei:null]);let r;
  try{r=await call('ws_apply',{pair:p.id,kind:'jc',picks});}catch(e){fail(e);return;}finally{applying=false;if(b.isConnected)b.disabled=false;}
  judgeLot(r);relot();const np=PR.find(q=>q.id===p.id)||p;setLayer(np.b);
  toast(`${pname(np)}: 기준 사진 ${picks.length}개 모두 첫 번째 사진으로 관통 판정 확인, 관통 ${counts(np).t}개 (Lot 전체)`);}
// 판정을 바꾼 뒤(사진 매칭, 다시 계산): 사슬, 지도, 숫자를 다시
function relot(){JV++;sel=null;hiTrack=-1;hovS=null;buildSlots();if(maps.ready)drawMaps();refresh();}

// ---------- 사진 매칭 창 두 모양(소유자 12-11): 수동 보정(빨강 머리, 보정 값을 정함, 2개 넘게 골라야 [확인]) / 관통 판정 확인(주황 머리, 보정 값 그대로, 판정 경계 결함만)
// 기준 사진(아래)마다 같은 결함인 위 사진 하나, 없으면 '매칭 없음'. 고르지 않은 기준 사진: 수동 보정 = 보정 값으로 판정(12-11), 관통 판정 확인 = 매칭 없음
const PD={p:null,kind:'fix',cards:[],pick:new Map(),opener:null,more:null,tie:null,go:null,back:null,plan:null,last:null,tdrop:[]};   // plan = 엔진 ws_plan(창에서 고를 때마다), back = 왼쪽 단추(판정 설정 저장 창)
function diePic(d,W){const H=Math.round(W*.8),c=document.createElement('canvas');c.width=W*2;c.height=H*2;const g=c.getContext('2d');g.scale(2,2);
  g.fillStyle='#f4f6f7';g.fillRect(0,0,W,H);g.strokeStyle=C.strong;g.strokeRect(6.5,6.5,W-13,H-13);
  g.fillStyle=C.carry;g.beginPath();g.arc(6+d.pos[0]/DX*(W-12),H-6-d.pos[1]/DY*(H-12),3.5,0,7);g.fill();
  g.fillStyle=C.t2;g.font='600 10px Pretendard, sans-serif';g.fillText('사진 없음, Die 안 자리',9,17);return c.toDataURL();}
// 사진 매칭 창 img = 먼저 빈 그림, 사진이 오면 그 사진(못 읽으면 Die 안 자리 그림). 시안 phUrl 자리
const BLANK='data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
const phSrc=(d,W)=>`src="${BLANK}" data-pi="${d.l}:${d.ei}:${W}"`;
function fillImgs(root){root.querySelectorAll('img[data-pi]').forEach(im=>{const [l,ei,W]=im.dataset.pi.split(':').map(Number),d=EIX[l]?.[ei];im.removeAttribute('data-pi');if(!d)return;
  thumb(d,W).then(u=>{im.src=u||diePic(d,W);});});}
// 관통 판정 확인: 거리 막대(0, 관통 판정 범위, 판정 경계 자리 표시, 끝 = 판정 경계 + 50 µm)
const dbar=dd=>{const E=FIX.border+50,x=v=>Math.min(100,v/E*100).toFixed(1);
  return`<span class="dbar" aria-hidden="true"><i class="z" style="width:${x(CFG.judge)}%"></i><i class="k" style="left:${x(CFG.judge)}%"></i><i class="k" style="left:${x(FIX.border)}%"></i><b style="left:${x(dd)}%"></b></span>`;};
const pkWhere=o=>PD.kind==='jc'?`보정한 자리와 ${dtx(o.dd)}`:o.out?`보정 초점과 ${dtx(o.dd)}`:`기본 값과 ${dtx(o.dd)}`;
function cardHTML(cd,k){const p=PD.p,jc=PD.kind==='jc',lo=cd.lo,cs=cd.cs,va=p.ua.ven,vb=p.ub.ven,[X,Y]=dieXY(lo),nOut=cs.filter(o=>o.out).length,where=pkWhere;
  const tile=(o,r)=>`<button type="button" class="tile${o.out?' out':''}" data-u="${o.u.id}" aria-pressed="false" title="두 번 누르면 크게 보기 (새 창)"><img alt="위 ${LAYERS[p.b]} #${o.u.id} 사진" ${phSrc(o.u,124)}><span class="tn">${r}. #${o.u.id}${o.u===cd.rec?' <em class="rec">추천</em>':''}<span class="ck">✓</span></span>`+
    `${jc?'':`<span class="io${o.out?' out':''}">기본 값 ${o.out?'밖':'안'}</span>`}<span class="s">${where(o)}</span>${jc?dbar(o.dd):''}</button>`;
  return`<div class="pkc" data-k="${k}"><div class="pkh"><b>Slot ${sl(LOT.wafers[lo.w].slot)}</b><span>${esc(LOT.wafers[lo.w].id)}, Die (${X}, ${Y})</span><p class="pv"></p></div>
  <div class="pkb"><figure class="ref" title="누르면 크게 보기 (새 창)"><img alt="기준: 아래 ${LAYERS[p.a]} #${lo.id} 사진" ${phSrc(lo,160)}><figcaption><b>기준 사진</b>: 아래 ${LAYERS[p.a]} (${va}) #${lo.id}<br><span class="sub">${posTxt(lo,va)}</span></figcaption></figure>
  <div><p class="chl">같은 Die 의 위 ${LAYERS[p.b]} (${vb}) 사진 ${cs.length}장${jc?`, 보정한 자리에서 ${CFG.chk} µm 안`:nOut?`(기본 값 안 ${cs.length-nOut}, 기본 값 밖 ${nOut}), 기본 값 또는 Die 전체 보정 초점에서 ${CFG.chk} µm 안`:`, 기본 값에서 ${CFG.chk} µm 안`}, 가까운 순: 같은 결함 하나 선택</p><div class="chs">${cs.map((o,r)=>tile(o,r+1)).join('')}<button type="button" class="tile none" data-u="none" aria-pressed="false">매칭 없음</button></div></div></div></div>`;}
const cv2=v=>`(${um(v[0])}, ${um(v[1])}) µm`;
// 사람이 정하는 창 = DESIGN.md 창(열기 = 14px 아래, 97% 에서 360ms, 닫기 = 160ms 사라짐, 12-11 셋째). 닫히는 중 = 닫힌 것으로 봄
const ovOpen=el=>!el.hidden&&!el.classList.contains('closing');
function ovShow(el){clearTimeout(el._t);el.classList.remove('closing');el.hidden=false;}
function ovHide(el){if(!ovOpen(el))return;if(RMQ.matches){el.hidden=true;return;}el.classList.add('closing');el._t=setTimeout(()=>{el.hidden=true;el.classList.remove('closing');},160);}
const PK_WARN='정확도를 높이려면 같은 결함이 맞는 매칭은 고르고, 같은 결함이 아닌 것은 \'매칭 없음\'을 골라 주세요(고르지 않음과 다름).';   // 소유자 12-11 둘째 ⑦
const PK_TOP=5;   // 관통 판정 확인 창 = 기준 사진 위 5개만 펼침, 나머지는 접음(소유자 12-11 시험판 피드백 3)
// 창을 열기 전에 기준 사진, 위 사진을 모두 받아 작게 만듦(진행 창, ■ 멈춤 = 창 안 엶). 다 받은 뒤 엶(소유자 12-11 시험판 피드백 4)
let pkLoad=null;
async function openPickLoaded(p,opener,kind=kOf(p)){if(!p||pkLoad)return;
  const need=[];for(const c of p.cards[kind]||[]){need.push([c.lo,160]);for(const o of c.cs)need.push([o.u,124]);}
  const ps=need.filter(([d])=>phOk(d)).map(([d,W])=>thumb(d,W)),N=ps.length,me={stop:false};let n=0;
  const slow=setTimeout(()=>{if(pkLoad!==me)return;$('hProg').textContent=`${jcLab(kind)} 사진 받는 중`;$('progSay').textContent=`${pname(p)}: 기준 사진, 위 사진을 모두 받은 뒤 창을 엽니다.`;
    $('progList').innerHTML='';$('progBar').style.width=n/N*100+'%';$('progTxt').textContent=`사진 ${n} / ${N}`;$('prog').hidden=false;$('progStop').focus();},150);
  pkLoad=me;ps.forEach(q=>q.then(()=>{n++;if(pkLoad===me&&!$('prog').hidden){$('progBar').style.width=n/N*100+'%';$('progTxt').textContent=`사진 ${n} / ${N}`;}}));
  await Promise.all(ps);clearTimeout(slow);if(pkLoad!==me)return;pkLoad=null;$('prog').hidden=true;$('hProg').textContent='Wafer Stack 여는 중';$('progSay').textContent='';
  if(!me.stop&&LOT)openPick(p,opener,kind);}
const jcLab=k=>k==='jc'?'관통 판정 확인':'수동 보정';
function stopPkLoad(){if(!pkLoad)return;pkLoad.stop=true;pkLoad=null;$('prog').hidden=true;$('hProg').textContent='Wafer Stack 여는 중';$('progSay').textContent='';toast('사진 받기를 멈췄습니다. 창을 열지 않았습니다.');}
function openPick(p,opener,kind=kOf(p)){if(!p)return;
  const jc=kind==='jc',old=jc?p.jpick:p.pick,G=p.cls.G;
  PD.p=p;PD.kind=kind;PD.tdrop=[];PD.plan=null;PD.last=null;PD.opener=opener||sr.activeElement;PD.cards=p.cards[kind];PD.pick=new Map([...old].filter(([lo])=>PD.cards.some(c=>c.lo===lo)));
  $('pkOv').querySelector('.dlg2').className=`dlg2 ${kind}`;
  $('pkH').innerHTML=`<span class="kd">${jc?'관통 판정 확인':'수동 보정'}</span>${pname(p)}`;
  $('pkHow').innerHTML=jc?`<b>보정 값 ${cv2(curCorr(p))} 그대로</b>(${pstat(p).t}). 판정 경계(${CFG.judge} ~ ${FIX.border} µm) 결함만 같은 결함인지 정함.${whyQ('why-d',whyTxt(p,'jc'),whyLab('jc'))}`
      :`<b>${MSG}</b>${whyQ('why-d',whyTxt(p,'fix'),whyLab('fix'))}`;
  const how=[`기준 사진(아래 ${LAYERS[p.a]})마다 같은 결함인 위 ${LAYERS[p.b]} 사진 하나 선택, 없으면 '매칭 없음'.`,
    '기준 사진 누름, 또는 아무 사진 두 번 누름 = <b>크게 보기 새 창</b>(기준 사진과 후보, ← → = 앞, 다음 기준 사진, 새 창에서 고르면 여기도 같이).',
    ...(jc?['고르지 않은 기준 사진 = 매칭 없음 처리.']:['고른 매칭(기본 값 안, 밖 어느 쪽이든)으로 보정 값 계산, <b>2개 이상</b> 골라야 [확인].',
      '2개를 못 고르면 기준 사진을 모두 정한 뒤: 1개 = <b>매칭 1개로 보정</b>(정확하지 않은 보정, Top view 에 따로 표시), 0개 = <b>관통 없음으로 정하기</b>.',
      ...(G?[`<span class="io out">기본 값 밖</span> = Die 전체에서 찾은 보정 초점(기본 값과 ${dtx(hyp(...G.c))}, <b>매칭 ${G.m.length}개, Wafer ${G.wafers}장</b>) 근처, 추천만. 기본 값 밖 사진 1개만으로는 매칭 1개로 보정 안 됨.`]:[]),
      '고르지 않은 기준 사진 = 보정 값으로 판정(관통, 관통 판정 확인 필요, 이 Layer 에서 처음).'])];
  $('pkB').innerHTML=(jc?'':`<p class="pkwarn" role="note"><b>주의</b>${PK_WARN}</p>`)+`<ul class="dhow">${how.map(t=>`<li>${t}</li>`).join('')}</ul><p class="grp">기준 사진 ${PD.cards.length}개<span>Wafer ${new Set(PD.cards.map(c=>c.lo.w)).size}장, ${tn(p.ta)} → ${tn(p.tb)}</span></p>`+(jc&&PD.cards.length>PK_TOP?PD.cards.slice(0,PK_TOP).map(cardHTML).join('')+`<button type="button" class="sm pkmore" aria-expanded="false">나머지 기준 사진 ${PD.cards.length-PK_TOP}개 펼치기 ▾</button><div class="pkrest" hidden>${PD.cards.slice(PK_TOP).map((c,i)=>cardHTML(c,i+PK_TOP)).join('')}</div>`
    :PD.cards.map(cardHTML).join('')||'<p class="sub">기준 사진이 없습니다(후보 범위 안 매칭 없음).</p>');
  fillImgs($('pkB'));ovShow($('pkOv'));$('pkB').scrollTop=0;document.body.style.overflow='hidden';refreshPick();$('pkB').querySelector('.tile')?.focus({preventScroll:true});}
// 고를 때마다 엔진이 보정 값, 두 곳, 적은 쪽, 확인하면 관통 수를 계산(ws_plan). 글, 단추 = 시안 refreshPick
let pkSeq=0;
const pkList=()=>[...PD.pick].map(([lo,u])=>[lo.ei,u==='none'?null:u.ei]);
function refreshPick(){const p=PD.p,man=PD.kind==='fix',un=PD.cards.filter(c=>!PD.pick.has(c.lo)).length;
  $('pkB').querySelectorAll('.pkc').forEach(el=>{const cd=PD.cards[+el.dataset.k],u=PD.pick.get(cd.lo),pv=el.querySelector('.pv');
    el.querySelectorAll('.tile').forEach(t=>t.setAttribute('aria-pressed',u!=null&&(t.dataset.u==='none'?u==='none':u!=='none'&&+t.dataset.u===u.id)));
    el.classList.toggle('done',!!u&&u!=='none');el.classList.toggle('no',u==='none');pv.className=`pv ${u==null?(man?'un':'wn'):u==='none'?'no':'ok'}`;
    pv.innerHTML=u==null?(man?'선택 안 함 = 보정 값으로 판정':'<span class="w">선택 안 함 = 매칭 없음 처리</span>'):u==='none'?(man?'매칭 없음':'매칭 없음 = 이 Layer 에서 처음'):`<b>선택: 위 #${u.id}</b>${man?'':' = 관통'}`;});
  $('pkOk').disabled=true;const me=++pkSeq;
  PD.plan=call('ws_plan',{pair:p.id,kind:PD.kind,picks:pkList()});
  PD.plan.then(r=>{if(me===pkSeq&&PD.p===p)showPlan(r,un);},e=>{if(me===pkSeq)$('pkSum').textContent=errorText(e);});
  if(MWIN)mwShow();}
// 수동 보정: 2개 이상 = [확인]. 못 고르면 기준 사진을 모두 정했을 때만 1개 = 매칭 1개로 보정, 0개 = 관통 없음(12-11 넷째). 기본 값 밖 사진 1개만 = 막음(12-11 다섯째 A)
function showPlan(r,un){const man=PD.kind==='fix',y=r.n,few=man&&y<2,out1=man&&r.block==='out1',ok=r.block!=='few'&&!out1,t=r.t,corr=KCW(r.corr),drop=r.drop||[];PD.last=r;
  $('pkOk').disabled=!ok;$('pkOk').textContent=few&&ok?(y?'매칭 1개로 보정':'관통 없음으로 정하기'):'확인';
  $('pkOk').title=ok?'':out1?'기본 값 밖 사진 1개만으로는 보정 안 됨: 같은 결함 1개 더 고르기, 또는 모두 매칭 없음':'같은 결함 매칭을 2개 이상 골라야 확인. 못 고르면 기준 사진을 모두 정하기(1개 = 매칭 1개로 보정, 0개 = 관통 없음)';
  if(man)$('pkSum').innerHTML=(!few?`<b>매칭 ${y}개 고름</b>`:out1&&!un?`<b class="w">기본 값 밖 사진 1개만으로는 보정 안 됨: 같은 결함 1개 더 고르기, 또는 모두 매칭 없음</b>`:ok?`<b class="w">${y?'매칭 1개 → 매칭 1개로 보정 (정확하지 않은 보정)':'모두 매칭 없음 → 관통 없음으로 정함'}</b>`:`<b class="w">매칭 ${y}개 고름 (2개 이상 골라야 확인, 못 고르면 기준 사진을 모두 정하기)</b>`)+`, 기준 사진 ${PD.cards.length}개 중 ${PD.cards.length-un}개 정함`+
    (r.mode==='one'&&corr?` → 보정 값 (${fmt(corr[0])}, ${fmt(corr[1])}) µm`:r.mode==='tie'?` → <span class="w">고른 매칭이 두 곳, [확인] 때 정함</span>`:'')+
    (drop.length?`, <span class="w">적은 쪽 ${drop.length}개 = 매칭 없음</span>`:'')+
    (ok&&t!=null?` → <b>${t?`확인하면 관통 결함 ${t}개`:'확인하면 관통 없음'}</b> (Lot 전체)`:'')+(un?`<br>고르지 않은 기준 사진 ${un}개 = 보정 값으로 판정`:'');
  else{const yes=[...PD.pick.values()].filter(u=>u!=='none').length,no=PD.cards.length-yes;
    $('pkSum').innerHTML=`기준 사진 ${PD.cards.length}개: <b>관통 ${yes}</b>, 이 Layer 에서 처음 ${no}${un?`(고르지 않음 ${un}개 포함)`:''} → 확인하면 관통 결함 <b>${t??0}개</b> (Lot 전체), 보정 값 그대로`;}}
function closePick(){if(!ovOpen($('pkOv')))return;mwClose();ovHide($('pkOv'));document.body.style.overflow='';if(PD.opener?.isConnected)PD.opener.focus();}
$('pkB').addEventListener('click',e=>{const mo=e.target.closest('.pkmore');if(mo){const r=$('pkB').querySelector('.pkrest'),open=r.hidden;r.hidden=!open;mo.setAttribute('aria-expanded',String(open));
    mo.textContent=open?'나머지 기준 사진 접기 ▴':`나머지 기준 사진 ${PD.cards.length-PK_TOP}개 펼치기 ▾`;return;}
  const rf=e.target.closest('figure.ref');if(rf){mwOpen(+rf.closest('.pkc').dataset.k);return;}
  const b=e.target.closest('.tile');if(!b)return;const cd=PD.cards[+b.closest('.pkc').dataset.k],v=b.dataset.u==='none'?'none':DL(PD.p.b,cd.lo.w)[+b.dataset.u-1],cur=PD.pick.get(cd.lo);
  cur===v?PD.pick.delete(cd.lo):PD.pick.set(cd.lo,v);refreshPick();});
// 사진 매칭 크게 보기 새 창(소유자 12-11 둘째 ⑥): 기준 사진 누름, 아무 사진 두 번 누름 = 그 기준 사진과 후보를 크게(사진 새 창 자리 하나를 같이 씀).
// 새 창에서 후보 누름 = 고름(이 창과 같이, 다시 누르면 뺌), ← → = 앞, 다음 기준 사진(이 창도 그 기준 사진으로 감)
let MWIN=null;   // {k = 기준 사진 차례}
$('pkB').addEventListener('dblclick',e=>{const c=e.target.closest('.pkc');if(!c||!e.target.closest('img'))return;e.preventDefault();mwOpen(+c.dataset.k);});
const mwPanel=(d,b,t)=>({key:`${d.l}:${d.ei}`,b,t,why:!d.photo?'사진 파일 없음':!phOk(d)?'Status 파일: 관통, 후보 사진만':undefined,now:false,k:-1,load:()=>phGet(d).then(v=>v?v.url:null)});
function mwOpen(k){if(!PD.cards[k])return;MWIN={k};PWIN=null;pwFocus++;mwShow();}
function mwClose(){if(!MWIN)return;MWIN=null;io.photo(null);}
function mwPick(id){const cd=PD.cards[MWIN?.k];if(!cd)return;const v=id==='none'?'none':DL(PD.p.b,cd.lo.w)[+id-1],cur=PD.pick.get(cd.lo);
  cur===v?PD.pick.delete(cd.lo):PD.pick.set(cd.lo,v);refreshPick();}
function mwShow(){if(!MWIN)return;const p=PD.p,man=PD.kind==='fix',k=MWIN.k,cd=PD.cards[k];if(!cd){mwClose();return;}
  const lo=cd.lo,u=PD.pick.get(lo),va=p.ua.ven,vb=p.ub.ven,wf=LOT.wafers[lo.w],ref=mwPanel(lo,`기준 사진: 아래 ${LAYERS[p.a]} (${va}) #${lo.id}`,posTxt(lo,va));
  const el=$('pkB').querySelector(`.pkc[data-k="${k}"]`);if(el&&el.getClientRects().length)el.scrollIntoView({block:'nearest'});
  io.photo({n:PD.cards.length,k,nChk:0,focus:pwFocus,item:{...ref,name:'',path:'',ref:'',checked:false},check:()=>{},close:mwClose,
    go:j=>{if(!MWIN||j<0||j>=PD.cards.length)return;MWIN.k=j;mwShow();},
    match:{kind:man?'수동 보정':'관통 판정 확인',head:`Slot ${sl(wf.slot)}, ${wf.id}, Die (${dieXY(lo).join(', ')})`,ref,warn:man?PK_WARN:'',
      sub:`같은 Die 의 위 ${LAYERS[p.b]} (${vb}) 사진 ${cd.cs.length}장, 가까운 순: 같은 결함 하나 선택`,
      state:u==null?(man?'선택 안 함 = 보정 값으로 판정':'선택 안 함 = 매칭 없음 처리'):u==='none'?'매칭 없음':`선택: 위 #${u.id}`,st:u==null?'un':u==='none'?'no':'ok',none:u==='none',
      cands:cd.cs.map((o,r)=>({...mwPanel(o.u,`${r+1}. 위 ${LAYERS[p.b]} #${o.u.id}`,pkWhere(o)),id:String(o.u.id),rec:o.u===cd.rec,io:man?`기본 값 ${o.out?'밖':'안'}`:'',out:!!o.out,
        on:u!=null&&u!=='none'&&u.id===o.u.id})),pick:mwPick}});}
// 확인 = 엔진 ws_apply(2개 이상 규칙, 두 곳, 기본 값 밖 1개를 엔진이 다시 확인) → 엔진 판정으로 다시 그림. 알림 = 시안 applyPick
let applying=false;
async function applyPick(){if(applying)return;const p=PD.p,man=PD.kind==='fix',last=PD.last;applying=true;$('pkOk').disabled=true;$('cfGo').disabled=true;
  let r;try{r=await call('ws_apply',{pair:p.id,kind:PD.kind,picks:pkList()});}
  catch(e){fail(e);if(ovOpen($('pkOv')))refreshPick();return;}
  finally{applying=false;$('cfGo').disabled=false;}
  judgeLot(r);const np=PR.find(q=>q.id===p.id)||p;
  closeCf();closePick();relot();setLayer(np.b);
  const c=counts(np),more=jcNow(np)?`, 관통 판정 확인 필요 ${c.c}개 남음`:'',nd=(last?.drop||[]).length;
  toast(!man?`${pname(np)}: 관통 판정 확인, 관통 ${c.t}개 (Lot 전체)`:nd?`${pname(np)}: 고른 매칭이 두 곳 → 많은 곳으로 보정, 적은 쪽 ${nd}개 = 매칭 없음${more}`:`${pname(np)}: ${pstat(np).t}, 관통 ${c.t}개 (Lot 전체)${more}`);}
// 확인 창 하나(사진 매칭, Status 저장이 같이 씀): back = 왼쪽 단추 글, go = 오른쪽 단추 글(없으면 숨김), onGo
function cfShow(h,p,back,go,onGo){$('cfH').textContent=h;$('cfP').textContent=p;$('cfX').innerHTML='';$('cfX').hidden=true;$('cfOv').querySelector('.dlg2').classList.remove('tie');PD.go=onGo||applyPick;PD.more=null;PD.back=null;
  $('cfBack').textContent=back;$('cfBack').disabled=false;$('cfGo').hidden=!go;if(go)$('cfGo').textContent=go;ovShow($('cfOv'));$('cfBack').focus();}
function closeCf(back){ovHide($('cfOv'));if(back&&ovOpen($('pkOv')))$('pkOk').focus();}
// 고른 매칭이 두 곳, 같은 수(12-09): [매칭 1개 더 고르기] = 안 고른 기준 사진으로, 또는 둘 중 하나 = 다른 쪽은 매칭 없음
// 한 곳에 1개씩뿐이면(1 대 1) 하나만 고를 수 없음 = 2개 이상 규칙(12-11), 매칭 1개 더 고르기만
function showTie(pl){const free=PD.cards.filter(c=>!PD.pick.has(c.lo)),one=pl.n<2;
  cfShow('고른 매칭이 두 곳',`고른 매칭이 서로 50 µm 넘게 떨어진 ${pl.tie.length}곳에 ${pl.n}개씩 = 한 보정 값으로 못 맞춤. 매칭 1개 더 고르기 (많은 쪽으로 보정)${one?`. 한 곳에 1개뿐이라 하나만 고를 수 없음(2개 이상 필요)${free.length?'':'. 더 고를 기준 사진이 없어 [돌아가기] = 같은 결함이 아닌 것을 매칭 없음으로(남은 1개 = 매칭 1개로 보정)'}.`:', 또는 같은 결함이 맞는 쪽 선택 (다른 쪽 = 매칭 없음).'}`,free.length?'매칭 1개 더 고르기':one?'돌아가기':'더 고를 기준 사진 없음',null);
  $('cfBack').disabled=!free.length&&!one;PD.more=free[0]||null;   // 1 대 1 이고 더 고를 것 없음 = [돌아가기]
  // 소유자 12-11 둘째 ⑤: 쪽마다 고른 매칭 쌍(아래 기준 사진 → 위 사진)을 모두 보임, 1 대 1 도 보임(고르기 단추만 없음)
  const pr=x=>`<figure class="tpair"><span class="tpi"><img alt="기준: 아래 ${LAYERS[PD.p.a]} #${x.lo.id}" ${phSrc(x.lo,110)}><i aria-hidden="true">→</i><img alt="위 ${LAYERS[PD.p.b]} #${x.u.id}" ${phSrc(x.u,110)}></span>`+
    `<figcaption>Slot ${sl(LOT.wafers[x.lo.w].slot)}, Die (${dieXY(x.lo).join(', ')})<br>아래 #${x.lo.id} → 위 #${x.u.id}, 기본 값 ${hyp(...x.d)<=CFG.chk?'안':'밖'}</figcaption></figure>`;
  $('cfX').innerHTML=pl.tg.map((g,k)=>`<div class="tgrp"><p class="tgh"><b>${String.fromCharCode(65+k)} 쪽</b>고른 매칭 ${g.length}개</p><div class="tps">${g.map(pr).join('')}</div>`+
    `${one?'':`<button type="button" class="tsel" data-tie="${k}">${String.fromCharCode(65+k)} 쪽 선택</button>`}</div>`).join('');
  $('cfOv').querySelector('.dlg2').classList.add('tie');fillImgs($('cfX'));$('cfX').hidden=false;PD.tie=pl.tie;PD.tg=pl.tg;(free.length||one?$('cfBack'):$('cfX').querySelector('button')).focus();}
// 이 쪽 선택 = 다른 쪽에 든 매칭 모두 매칭 없음
$('cfX').addEventListener('click',e=>{const b=e.target.closest('[data-tie]');if(!b)return;const k=+b.dataset.tie;PD.tg.forEach((g,i)=>{if(i!==k)for(const x of g){PD.pick.set(x.lo,'none');PD.tdrop.push(x);}});applyPick();});
$('pkOk').addEventListener('click',async()=>{if(!PD.plan||applying)return;let r;try{r=await PD.plan;}catch(e){fail(e);return;}
  const un=PD.cards.filter(c=>!PD.pick.has(c.lo)).length;
  if(PD.kind==='jc'){un?cfShow(`고르지 않은 기준 사진 ${un}개`,'고르지 않은 기준 사진 = 매칭 없음(이 Layer 에서 처음) 처리. [돌아가기] = 다시 고르기.','돌아가기','매칭 없음으로 확인'):applyPick();return;}   // 관통 판정 확인 = 2개 규칙 없음
  if(r.block==='few'||r.block==='out1')return;   // 수동 보정 = 2개 이상(소유자 12-11), 못 고르면 기준 사진을 모두 정해야 넘어감(단추도 잠김)
  if(r.mode==='tie'){const tg=r.tie.map(g=>g.map(i=>{const lo=EIX[PD.p.a][i],u=PD.pick.get(lo);return{lo,u,d:u&&u!=='none'?dOf(lo,u):[0,0]};}).filter(x=>x.lo&&x.u&&x.u!=='none'));
    showTie({tie:tg.map(g=>g[0]),tg,n:r.tn});return;}
  applyPick();});
$('cfBack').addEventListener('click',()=>{if(PD.back){const f=PD.back;PD.back=null;closeCf();f();return;}const c=PD.more;PD.more=null;closeCf(!c);if(!c)return;
  const el=$('pkB').querySelector(`.pkc[data-k="${PD.cards.indexOf(c)}"]`);el.scrollIntoView({block:'center'});el.querySelector('.tile').focus();});
$('cfGo').addEventListener('click',()=>PD.go());
$('pkOv').addEventListener('click',e=>{if(e.target===$('pkOv')||e.target.closest('[data-close]'))closePick();});
// Esc = 맨 위 창 닫기(확인 창 → 사진 매칭 창 → 판정 설정 창)
on(document,'keydown',e=>{if(e.key!=='Escape'||!host.getClientRects().length)return;const o=['cfOv','pkOv','cgOv'].find(id=>ovOpen($(id)));if(!o)return;
  e.preventDefault();e.stopImmediatePropagation();o==='cfOv'?closeCf(true):o==='pkOv'?closePick():closeCfg();},true);

// ---------- 판정 설정 창(⚙) + [다시 계산]. 이름 = 12-09, 설정에서 뺀 숫자 = FIX
const CFL=[
  {k:'cand',nm:'사진 매칭 후보 범위',u:'µm',mean:'자동 보정: 기본 값으로 바꾼 좌표에서 같은 Die 매칭 중 이 거리 안만 보정 초점 찾기에 씀. 자동 보정 안 됨 = 수동 보정 필요(Die 전체에서 찾은 보정 초점 = 추천만)',why:'세 자료: 같은 결함 최대 104 µm, 다른 결함 최소 735 µm',
    h:'바깥 매칭 = 자동 보정에 안 씀. 크게 = 기본 값이 많이 틀려도 자동 보정, 같은 결함이 아닌 매칭도 늚. 작게 = 기본 값이 조금만 틀려도 수동 보정 필요.'},
  {k:'judge',nm:'관통 판정 범위',u:'µm',mean:'보정한 자리에서 같은 Wafer, 같은 Die 의 가장 가까운 아래 Layer 결함이 이 안 = 관통',why:'세 자료: 같은 결함 1 ~ 43 µm, 다음 결함 4.1 mm 이상',
    h:'넓게 = 큰 결함도 잡음, 우연히 가까운 결함까지 들 수 있음. 좁게 = 사진 자리가 결함 가운데가 아닌 큰 결함을 놓칠 수 있음.'},
  {k:'chk',nm:'수동 보정시 사진 매칭 후보 범위',u:'µm',mean:'수동 보정 필요 Layer 매칭: 기본 값(또는 Die 전체에서 찾은 보정 초점)에서 이 안 = 수동 보정 전 후보, 사진 매칭 창의 후보 사진',why:'세 자료: 진짜 매칭 28개 모두 기본 값에서 75 µm 안, 가까운 순 첫째',
    h:'수동 보정 전 후보 = 사람이 사진 매칭으로 정하기 전, 관통 수에서 뺌. 사진 매칭 창은 이 안 사진만 가까운 순으로 띄움.'},
  {k:'skip',b:1,nm:'wafer map만 존재 Layer 건너뛰어 비교',u:'',mean:'결함이 하나도 없고 wafer map만 있는 Layer 를 빼고, 그 아래 Layer 와 위 Layer 를 바로 매칭',why:'끔(기본) = 지금까지와 같은 판정',
    h:'끔 = wafer map만 존재 Layer 도 Layer 매칭에 넣음(그 Layer 에 결함이 없어 관통이 거기서 끊김). 켬 = 그 Layer 를 건너뛰어 아래 결함이 위 Layer 까지 이어지는지 봄.'}];
function figSvg(k){const cx=150,cy=104,ring=(r,col,dash,fill='none')=>`<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" stroke="${col}" stroke-width="1.8" stroke-dasharray="${dash}"/>`,
    dot=(x,y,f,s='none',r=4.5)=>`<circle cx="${cx+x}" cy="${cy-y}" r="${r}" fill="${f}" stroke="${s}" stroke-width="2"/>`,
    tx=(x,y,s,col='var(--text-2)',a='start',b=0)=>`<text x="${x}" y="${y}" fill="${col}" font-size="12" text-anchor="${a}" font-weight="${b?700:400}">${s}</text>`,
    org=`<path d="M${cx-6} ${cy}h12M${cx} ${cy-6}v12" stroke="var(--text-1)" stroke-width="2"/>`+tx(cx+9,cy-8,'기본 값','var(--text-3)');
  const g=k==='cand'?ring(70,'var(--text-3)','5 4','rgba(122,135,152,.08)')+[[30,25],[-36,16],[22,-40]].map(([x,y])=>dot(x,y,'var(--grey-300)')).join('')+[[-11,-6],[-7,-9],[-14,-3]].map(([x,y])=>dot(x,y,'var(--map-carry)')).join('')
      +[[100,40],[-112,-60],[116,-34]].map(([x,y])=>dot(x,y,'#fff','var(--text-3)')).join('')+org+tx(8,18,'원 안 = 보정 초점 찾기에 씀','var(--emerald-700)','start',1)+tx(292,196,'밖 = 다른 결함으로 봄','var(--text-3)','end')
    :k==='judge'?ring(56,'var(--brand)','5 4')+dot(0,0,'var(--text-1)','none',5.5)+dot(15,-11,'var(--map-carry)')+dot(-104,-40,'var(--map-new)')+tx(8,18,'● 아래 Layer 결함, 원 = 관통 판정 범위','var(--text-1)','start',1)
      +tx(8,36,'원 안 위 Layer 결함 = 관통','var(--map-carry)','start',1)+tx(292,196,'밖 = 이 Layer 에서 처음','var(--text-3)','end')
    :ring(70,'var(--fix)','6 4','rgba(194,65,12,.06)')+[[22,-30],[-38,14],[10,42]].map(([x,y])=>`<circle cx="${cx+x}" cy="${cy-y}" r="4.5" fill="#fff" stroke="var(--fix)" stroke-width="2" stroke-dasharray="2.5 2"/>`).join('')+[[110,-30],[-114,48]].map(([x,y])=>dot(x,y,'var(--grey-300)')).join('')+org
      +tx(8,18,'원 안 = 수동 보정 전 후보, 사진 매칭 창의 후보','var(--red-700)','start',1)+tx(292,196,'관통 수에서 뺌','var(--text-3)','end');
  return`<svg viewBox="0 0 300 204" role="img" aria-label="설명 그림">${g}</svg>`;}
let cgOpener=null;
const onOff=v=>v?'켬':'끔';
function openCfg(){cgOpener=sr.activeElement;const v=PEND||CFG,h=CFGH[CFGH.length-1];$('cgErr').textContent='';
  $('cgUndo').disabled=!h;$('cgUndo').title=h?`되돌리면: ${cfgDiff(CFG,h.cfg).join(', ')}`:'다시 계산한 적 없음';
  $('cgB').innerHTML=(h?`<p class="cfh">다시 계산 ${CFGH.length}번. 마지막 = ${cfgDiff(h.cfg,CFG).join(', ')} (${hm(h.at)}). [↶ 되돌리기] = 그 전 설정으로 다시 계산</p>`:'')+CFL.map(f=>`<div class="cfr"><span class="nm"><span id="cl-${f.k}">${f.nm}</span><button type="button" class="qbtn" data-why aria-expanded="false" aria-controls="hp-${f.k}" aria-label="${f.nm} 설명 보기">?</button></span><span class="mean">${f.mean}</span>`+
    (f.b?`<span class="in"><input type="checkbox" id="cf-${f.k}" aria-labelledby="cl-${f.k}"${v[f.k]?' checked':''}><span class="hn">기본 ${onOff(CFG0[f.k])}</span></span>`
      :`<span class="in"><input type="number" id="cf-${f.k}" aria-labelledby="cl-${f.k}" min="1" step="any" value="${v[f.k]}"><span>${f.u}</span><span class="hn">기본 ${CFG0[f.k]}</span></span>`)+`<span class="why">근거: ${f.why}</span>`+
    `<div class="hlp" id="hp-${f.k}" hidden>${f.b?'':figSvg(f.k)}<p>${f.h}</p></div></div>`).join('');
  markChg();ovShow($('cgOv'));document.body.style.overflow='hidden';$('cf-'+CFL[0].k).focus();}
const cfVal=f=>{const el=$('cf-'+f.k);return f.b?el.checked:Number(el.value);};
function markChg(){for(const f of CFL){const el=$('cf-'+f.k);el.classList.toggle('chg',cfVal(f)!==CFG[f.k]);el.removeAttribute('aria-invalid');}}
function closeCfg(){ovHide($('cgOv'));document.body.style.overflow='';if(cgOpener?.isConnected)cgOpener.focus();}
$('cgB').addEventListener('input',markChg);
$('cgDef').addEventListener('click',()=>{for(const f of CFL){const el=$('cf-'+f.k);if(f.b)el.checked=CFG0[f.k];else el.value=CFG0[f.k];}markChg();});
$('cgOv').addEventListener('click',e=>{if(e.target===$('cgOv')||e.target.closest('[data-cclose]'))closeCfg();});
$('cfgBtn').addEventListener('click',openCfg);
const cfgDiff=(a,b)=>CFL.filter(f=>a[f.k]!==b[f.k]).map(f=>f.b?`${f.nm} ${onOff(a[f.k])} → ${onOff(b[f.k])}`:`${f.nm} ${a[f.k]} → ${b[f.k]} ${f.u}`);
$('cgSave').addEventListener('click',()=>{const n={...CFG};
  for(const f of CFL){const el=$('cf-'+f.k),v=cfVal(f);if(f.b){n[f.k]=v;continue;}if(!Number.isFinite(v)||v<=0){$('cgErr').textContent=`${f.nm}: 0 보다 큰 숫자 필요`;el.setAttribute('aria-invalid','true');el.focus();return;}n[f.k]=v;}
  PEND=cfgDiff(CFG,n).length?n:null;closeCfg();renderBan();});
$('cgUndo').addEventListener('click',()=>{closeCfg();undoCfg();});
// 띠 = 바꾼 설정(저장 뒤, 다시 계산 전 = [다시 계산] [바꾸기 취소]) 또는 마지막 다시 계산(= [↶ 되돌리기], ✕ = 띠만 닫기)
const hm=t=>t.toLocaleTimeString('ko-KR',{hour:'2-digit',minute:'2-digit'});
function renderBan(){const b=$('cfgBan'),h=CFGH[CFGH.length-1];
  if(PEND){b.className='ban';b.innerHTML=`<b>판정 설정 바뀜</b><span>${cfgDiff(CFG,PEND).join(', ')}</span><span class="sub">지금 화면 = 이전 설정 결과</span><span class="sp"></span><button type="button" class="sm amb" id="recalc">다시 계산</button><button type="button" class="sm" id="undoCfg">바꾸기 취소</button>`;b.hidden=false;return;}
  if(!h||banOff){b.hidden=true;return;}
  b.className='ban done';b.innerHTML=`<b>판정 설정 바꿈</b><span>${cfgDiff(h.cfg,CFG).join(', ')}, 다시 계산함 (${hm(h.at)})</span><span class="sp"></span><button type="button" class="sm" id="undoRecalc">↶ 되돌리기</button><button type="button" class="x" id="banX" aria-label="띠 닫기">✕</button>`;b.hidden=false;}
const totals=()=>{let t=0,f=0,c=0;for(const p of PR){const k=counts(p);t+=k.t;f+=k.f;c+=k.c;}return{t,f,c,qf:fixes().length,qj:jcs().length};};
// 다시 계산, 되돌리기 = 엔진 ws_judge(설정만 다름, 사람이 고른 사진 매칭은 그대로). 성공했을 때만 차례(CFGH)를 바꿈
let cfgBusy=false;
async function applyCfg(n,act){if(cfgBusy)return false;cfgBusy=true;const a=totals(),d=cfgDiff(CFG,n);
  try{judgeLot(await call('ws_judge',{cfg:n,act,skip_map_only:!!n.skip}));}catch(e){fail(e);return false;}finally{cfgBusy=false;}
  PEND=null;relot();const b=totals();renderBan();
  toast(`${act} 완료(${d.join(', ')}): 관통 결함 ${a.t} → ${b.t}개, 수동 보정 필요 Layer 매칭 ${a.qf} → ${b.qf}개(후보 ${a.f} → ${b.f}), 관통 판정 확인 필요 ${a.qj} → ${b.qj}개(결함 ${a.c} → ${b.c}). 사람이 고른 사진 매칭 = 그대로`);return true;}
async function recalc(){if(!PEND)return;const h={cfg:{...CFG},at:new Date()};if(await applyCfg(PEND,'다시 계산')){CFGH.push(h);banOff=false;renderBan();}$('cfgBtn').focus();}
async function undoCfg(){const h=CFGH[CFGH.length-1];if(!h)return;if(await applyCfg(h.cfg,'되돌리기')){CFGH.pop();banOff=false;renderBan();}$('cfgBtn').focus();}
// 반전 Layer 를 실제 Die 크기(pitch) 없이 그림 = 디바이스 설정을 권함(소유자 12-18). 저장 또는 [이것 쓰기] 뒤 [다시 읽기] = 그 값으로 반전
function renderPitchBan(r){const b=$('pitchBan'),ks=r.layers.filter(x=>x.flipGuess).map(x=>x.key);
  if(!ks.length){b.hidden=true;return;}
  b.innerHTML=`<b>디바이스 설정 필요</b><span>${ks.map(esc).join(', ')}: 좌우 반전 Layer 인데 실제 Die 크기(pitch)를 읽을 Layer 도, 저장된 디바이스 설정도 없어 리뷰 맵 Die 크기로 반전함. 이 Layer 결함의 Die 안 x 가 Die 사이 간격만큼 어긋날 수 있음</span><span class="sub">스캔 폴더로 디바이스를 저장하거나 [이것 쓰기]로 고른 뒤 [다시 읽기]</span><span class="sp"></span>${io.devOpen?'<button type="button" class="sm amb" id="pbDev">⚙ Wafer Map 환경 설정</button>':''}<button type="button" class="sm" id="pbRead">다시 읽기</button>`;b.hidden=false;}
$('pitchBan').addEventListener('click',e=>{const id=e.target.closest('button')?.id;if(id==='pbDev')io.devOpen?.();
  else if(id==='pbRead'&&!loading&&!reading)askKeep(()=>{const us=usedUnits();if(us.length)void readStack(us);});});
$('cfgBan').addEventListener('click',e=>{const id=e.target.closest('button')?.id;if(id==='recalc')recalc();else if(id==='undoRecalc')undoCfg();
  else if(id==='undoCfg'||id==='banX'){if(id==='banX')banOff=true;else PEND=null;renderBan();$('cfgBtn').focus();}});

// ---------- Status 저장 = 프로그램 화면과 같은 HTML(보기만). 수동 보정 필요, 관통 판정 확인 필요가 남아도 저장(알림), 사진 = 관통, 후보만
const leftTxt=()=>[fixes().length?`수동 보정 필요 ${fixes().length}개`:'',jcs().length?`관통 판정 확인 필요 ${jcs().length}개`:''].filter(Boolean).join(', ');
function statusSave(force){
  const n=needs();
  if(n.length&&!force){cfShow(`${leftTxt()}가 남았습니다`,`${n.map(pname).join(', ')}: 그대로 저장하면 그 결함 = 관통 수에서 뺀 채로 저장됩니다(수동 보정 전 후보, 관통 판정 확인 필요). 사진 매칭으로 정한 뒤 다시 저장할 수 있습니다.`,'돌아가기','그대로 저장',()=>{closeCf();statusSave(true);});return;}
  void statusWrite(n);}
// 파일 = 화면 코드(빌드가 만든 wsf-status.js, 엔진 연결 대신 안에 넣은 자료) + 엔진 판정(LOT.r) + 결함 줄(LOT.R) + 사진(관통, 후보만). 앱 = 로컬 TB500 WaferStack 폴더(덮어쓰기 없음)
let svBusy=false;
async function statusWrite(n){if(svBusy)return;svBusy=true;
  try{const ds=[];for(const w of LOT.wafers)for(const x of w.layers)for(const d of x.D)if(d.photo&&phKeep(d))ds.push(d);
    const ph={};let k=0;
    for(const d of ds){toast(`Status 저장 중: 사진 ${fmt(++k)} / ${fmt(ds.length)}`);const v=await phGet(d);if(v)ph[LAYERS[d.l]+':'+d.ei]={data:u8b64(new Uint8Array(await v.blob.arrayBuffer())),mime:v.mime,name:v.name};}
    const js=await fetch('/wsf-status.js',{cache:'no-store'}).then(r=>{if(!r.ok)throw new Error('화면 파일(wsf-status.js)을 읽지 못했습니다');return r.text();}).then(t=>t.replace(/<(!--|\/?script)/gi,'\\x3C$1'));   // 화면 코드 안 글(그림 틀 주석, 이 줄) = HTML 을 끊지 않게(글 안 \x3C = <)
    const st={r:LOT.r,R:LOT.R,ph,wafer,layer,at:new Date().toLocaleString('ko-KR')};
    const html=`<!DOCTYPE html>\n<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Wafer Stack Status ${esc(LOT.lot)}</title>`+
      `<style>html,body{margin:0}</style></head><body><div id="wsf"></div><script>window.__WSF=${JSON.stringify(st).replace(/</g,'\\u003c')};<\/script>\n<script>${js}<\/script></body></html>`;
    const r=await saveOut(new Blob([html]),`WaferStack_Status_${LOT.lot}_${stamp()}`.replace(/[\\/:*?"<>|\s]/g,'_'),'html');
    toast(`Status 저장: ${r.stem}.html${n.length?`, ${leftTxt()} 남음`:''}. 폴더 ${r.folder}`);}
  catch(e){fail(e);}finally{svBusy=false;}}
$('statBtn').addEventListener('click',()=>statusSave(false));

// ---------- 🧪 시험 기록(#92, 시험 기록 기능 유지): Layer 매칭마다 사람 판정 + 메모 → 엔진(ws_verdict), [🧪 시험 기록 저장] = labRecord(schema 3) → ws_lab_save(Lot JSON), [결과지 모으기] = ws_lab_pack. 시안 2841
const LAB={on:(()=>{try{return localStorage.getItem('para.ws.lab')==='1';}catch{return false;}})(),vd:{},key:''},memoT={};
const labCnt=()=>`판정 ${PR.filter(p=>LAB.vd[p.id]?.v).length} / ${PR.length}`;
function renderLab(){
  $('labBtn').textContent='🧪 시험 기록';$('labBtn').setAttribute('aria-pressed',LAB.on);$('labCard').hidden=!LAB.on||RO;
  $('labN').textContent=labCnt();
  const key=PR.map(p=>p.id+pstat(p).t).join();if(key===LAB.key)return;LAB.key=key;
  $('labRows').innerHTML=PR.map(p=>{const id=p.id,v=LAB.vd[id]||{v:null,memo:''},nm=`${LAYERS[p.a]} → ${LAYERS[p.b]}${p.many?` (${tn(p.ta)} → ${tn(p.tb)})`:''}`;
    return`<div class="lrow" role="listitem" data-id="${esc(id)}"><span class="nm">${nm} <span class="hn">${tn(p.ta)} → ${tn(p.tb)}, ${pstat(p).t}</span></span>`+
      `<span class="vs" role="group" aria-label="${nm} 판정">${['맞음','틀림','모름'].map(x=>`<button type="button" class="sm" data-v="${x}" aria-pressed="${v.v===x}">${x}</button>`).join('')}</span>`+
      `<input aria-label="${nm} 메모" placeholder="메모" maxlength="2000" value="${esc(v.memo)}"></div>`;}).join('');}
const labSend=id=>{const v=LAB.vd[id]||{v:null,memo:''};return call('ws_verdict',{pair:id,v:v.v,memo:v.memo}).catch(fail);};
$('labRows').addEventListener('click',e=>{const b=e.target.closest('[data-v]');if(!b)return;const id=b.closest('.lrow').dataset.id,v=LAB.vd[id]||(LAB.vd[id]={v:null,memo:''});
  v.v=v.v===b.dataset.v?null:b.dataset.v;b.parentNode.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x.dataset.v===v.v));
  void labSend(id);$('labN').textContent=labCnt();});
$('labRows').addEventListener('input',e=>{const r=e.target.closest('.lrow');if(!r)return;const id=r.dataset.id;(LAB.vd[id]||(LAB.vd[id]={v:null,memo:''})).memo=e.target.value;
  clearTimeout(memoT[id]);memoT[id]=setTimeout(()=>{delete memoT[id];void labSend(id);},600);});
$('labBtn').addEventListener('click',()=>{LAB.on=!LAB.on;try{localStorage.setItem('para.ws.lab',LAB.on?'1':'0');}catch{/* 저장 불가: 이번만 */}renderLab();if(LAB.on)$('labCard').scrollIntoView({block:'nearest',behavior:'smooth'});});
const labFlush=()=>Promise.all(Object.keys(memoT).map(id=>{clearTimeout(memoT[id]);delete memoT[id];return labSend(id);}));   // 적는 중인 메모 먼저 보냄
// 시험 기록 schema 3 = 시안 labRecord 그대로(시안 2856, 결함마다 좌표 전부 + 판정, Layer 매칭마다 보정 초점, 보정 전후 차이, 기준 사진과 후보, 사슬).
// 엔진만 가진 값 = ws_lab_save 가 더함(사진 없어 뺀 결함 excluded, 같은 Die 매칭 전부 all, inCand, Q, 원래 값 raw, maps, pitch, 한 일 log). pid(시안 정답) = 없음
const r1=v=>v==null||!Number.isFinite(v)?null:Math.round(v*10)/10,xy=a=>a?[r1(a[0]),r1(a[1])]:null;
const sumOf=a=>{if(!a.length)return null;const s=a.slice().sort((x,y)=>x-y);return{n:s.length,mean:r1(s.reduce((x,y)=>x+y,0)/s.length),med:r1(med(s)),p90:r1(s[Math.min(s.length-1,Math.floor(s.length*.9))]),max:r1(s[s.length-1])};};
const DEF_COLS=['layer','w','id','row','dieX','dieY','flip','raw_x','raw_y','raw_eq','kla_x','kla_y','cam_x','cam_y','one_x','one_y','noPos','size','cls','photo','file','img','st','ll','lo','dd','bd','ck','out','gap','pick','chain','same'];
function labRecord(){const ref=d=>d?[d.w,d.id]:null,NW=LOT.wafers.length;
  const defects=[];
  for(const l of LP)for(let w=0;w<NW;w++){const tw=T[w];for(const d of DL(l,w)){const j=d.j||{},kla=d.pos,cam=K2C(d.pos),ven=LOT.wafers[w].layers[l].vendor,[X,Y]=dieXY(d),c=DIE[d.die],np=d.noPos;
    const rk=(d.raw||d).pos;defects.push([l,w,d.id,d.row,X,Y,!!d.raw,...(np?[null,null]:xy(ven==='KLA'?rk:K2C(rk))),ven==='KLA'?'KLA':'Camtek',...(np?[null,null,null,null,null,null]:[...xy(kla),...xy(cam),r1(c.x0+kla[0]-CUM[l][w][0]),r1(c.y0+kla[1]-CUM[l][w][1])]),
      np,r1(d.size),d.cls??'',d.photo,d.file,(d.img||[]).join(' '),j.st||null,j.ll??null,j.lo?j.lo.id:null,r1(j.dd),!!j.bd,j.st==='c'?(j.bd?'jc':'fix'):null,!!j.out,!!j.gap,!!j.y,tw.tid[l][d.i]>=0&&tw.tracks[tw.tid[l][d.i]].ls.length>1?tw.tid[l][d.i]:null,!!tw.same[l][d.i]]);}}
  return{lot:LOT.r.lot,name:LOT.lot,device:LOT.device,
    cfg:{...CFG},cfg0:CFG0,fixed:FIX,k2c:K2,
    die:{w:DX,h:DY,cols:['X','Y','x0','y0'],cells:DIE.map(d=>[d.X,d.Y,d.x0,d.y0])},
    wafers:LOT.wafers.map(w=>[w.slot,w.id]),
    layers:LAYERS.map((k,l)=>{const x=LOT.r.layers.find(y=>y.key===k),on=LP.includes(l),ys=LOT.wafers.map(w=>w.layers[l]);return{i:l,key:k,skip:!on,folder:x?.folder||'',path:x?.path||'',kind:x?.kind||'',eq:x?.eq||'',
      tool:[...new Set(ys.filter(y=>y.fm).map(y=>tn(y.tool)))].join(', '),tools:ys.map(y=>y.fm?y.tool:null),flip:FLIP.has(k),
      n:ys.reduce((s,y)=>s+y.D.length,0),nx:ys.reduce((s,y)=>s+y.X,0),wafers:LOT.wafers.filter((_,w)=>ys[w].fm).map(w=>w.id),cum:on?CUM[l].map(xy):null};}),
    def_cols:DEF_COLS,defects,ex_cols:null,excluded:null,
    wstat_cols:['w','layer','n','t','f','c','p','a','out'],wstats:T.flatMap((t,w)=>LP.map(l=>{const s=t.stats[l];return[w,l,s.n,s.inn,s.fx,s.jc,s.np,s.a,s.out];})),
    chains:T.flatMap((t,w)=>t.long.map(({t:x,i})=>({w,chain:i,ls:x.ls,ids:x.idx.map((k,n)=>DL(x.ls[n],w)[k].id),lk:x.lk,same:x.same}))),
    needs:{fix:fixes().map(p=>p.id),jc:jcs().map(p=>p.id)},
    match_cols:null,
    pairs:PR.map(p=>{const C=p.cls,F=C.F,G=C.G,corr=curCorr(p),c=counts(p),v=LAB.vd[p.id];
      const crd=k=>p.cards[k].map(cd=>({lo:ref(cd.lo),rec:ref(cd.rec),cands:cd.cs.map(o=>[o.u.id,...xy(dOf(cd.lo,o.u)),r1(o.dd),o.out])}));
      const mrow=x=>{const d=dOf(x.lo,x.up),e=DIE[x.lo.die];return[x.lo.w,x.lo.id,x.up.id,e.X,e.Y,r1(d[0]),r1(d[1]),r1(hyp(...d)),corr?r1(dist(d,corr)):null];};
      const tt=[];for(const w of p.ws)for(const u of DL(p.b,w))if(u.j?.st==='t'&&u.j.ll===p.a&&!u.j.gap){const d=dOf(u.j.lo,u);tt.push([hyp(...d),corr?dist(d,corr):hyp(...d)]);}
      return{id:p.id,lo:LAYERS[p.a],up:LAYERS[p.b],loI:p.a,upI:p.b,loTool:p.ta,upTool:p.tb,loFolder:p.ua.path||'',upFolder:p.ub.path||'',map:p.map,
        wafers:[...p.ws].map(w=>LOT.wafers[w].id),
        st:C.st,status:pstat(p).k,text:pstat(p).t,need:{fix:fixes().includes(p),jc:jcs().includes(p)},why:C.why||'',reason:{fix:isMan(p)?reason(p,'fix'):'',jc:reason(p,'jc')},
        F:F?{c:xy(F.c),from0:r1(hyp(...F.c)),spots:F.spots,wafers:F.wafers,defs:F.m.length,members:F.m.map(mrow)}:null,
        G:G?{c:xy(G.c),from0:r1(hyp(...G.c)),spots:G.spots,wafers:G.wafers,defs:G.m.length,members:G.m.map(mrow)}:null,
        corr:xy(corr),corrLen:corr?r1(hyp(...corr)):null,mode:p.applied&&isMan(p)?p.mode:C.st==='auto'?'auto':null,applied:p.applied,
        cum:(w=>({w,lo:xy(CUM[p.a][w]),up:xy(CUM[p.b][w])}))([...p.ws][0]??0),
        moved:{n:tt.length,before:sumOf(tt.map(x=>x[0])),after:sumOf(tt.map(x=>x[1]))},
        all:null,inCand:null,Q:null,
        cards:{fix:isMan(p)?crd('fix'):[],jc:crd('jc')},
        picks:[...p.pick].map(([lo,u])=>[lkey(lo),u==='none'?null:u.id]),jpicks:[...p.jpick].map(([lo,u])=>[lkey(lo),u==='none'?null:u.id]),drop:p.drop.map(lkey),
        count:{N:c.N,t:c.t,f:c.f,c:c.c,p:c.p,a:c.a,n:c.N-c.t-c.f-c.c-c.p-c.a},
        perWafer:Array.from({length:NW},(_,w)=>{const k=counts(p,w);return[w,k.N,k.t,k.f,k.c,k.p,k.a];}).filter(r=>r[1]),
        verdict:v&&(v.v||v.memo)?{...v}:null};}),
    log:null};}
$('labSave').addEventListener('click',async()=>{await labFlush();
  try{const rec={schema:3,kind:'waferstack_lab',...labRecord()},u=new TextEncoder().encode(JSON.stringify(rec)),N=2000000;let r=null;
    for(let i=0;i===0||i<u.length;i+=N)r=await call('ws_lab_save',{data:u8b64(u.subarray(i,i+N)),append:i>0,done:i+N>=u.length});   // 조각 = 4 MB IPC 안
    $('labSaved').hidden=false;
    $('labSaved').textContent=`저장: ${r.name}(결함 ${fmt(rec.defects.length)}개, Layer 매칭 ${rec.pairs.length}개), 폴더 ${r.folder}`;}catch(e){fail(e);}});
$('labPack').addEventListener('click',async()=>{try{const r=await call('ws_lab_pack');$('labSaved').hidden=false;
    $('labSaved').textContent=`결과지 ${r.lots}개 모음: ${parts(r.path).pop()}, 폴더 ${r.folder}${r.skipped?.length?`, 못 읽은 파일 ${r.skipped.length}개`:''}`;}catch(e){fail(e);}});

// ===================================================================== 키
function onKey(ev){const e={key:ev.key,target:tgt(ev),currentTarget:ev.currentTarget,preventDefault:()=>ev.preventDefault()};
  if(ev.currentTarget===document&&!host.getClientRects().length)return;   // 다른 탭을 보는 중
  if(step!==2&&!inPop())return;   // 1 단계에서는 Stack 키를 쓰지 않음
  const inField=e.target.closest&&e.target.closest('input,textarea,select');
  if(DV.open&&e.currentTarget===dvb.ownerDocument){   // 자세히 보기 창 안의 키(창이 막혀 이 화면 위에 열었으면 이 화면 키)
    const onBtn=e.target.closest&&e.target.closest('button,a,label,[role=slider]');
    if(e.key==='Escape'){if(inField&&e.target.value){return;}e.preventDefault();closeDv();}
    else if(!inField&&(e.key==='ArrowUp'||e.key==='ArrowDown')){e.preventDefault();dvStep(e.key==='ArrowDown'?1:-1);}
    else if(!inField&&!onBtn&&e.key===' '&&sel&&sel.k>=0){e.preventDefault();flipChk(sel.k,!DV.chk.has(ckKey(sel.k)));renderDvData();}   // Space = ☑(Wafer Map 탭과 같음)
    else if(!inField&&!onBtn&&e.key==='Enter'&&sel&&sel.k>=0){e.preventDefault();pwDv();}   // Enter = 사진 새 창
    return;
  }
  if(inField)return;
  if(e.key==='Escape'&&!scPop.hidden){setScPop(false);scOpen.focus();return;}
  if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();setLayer(layer+(e.key==='ArrowUp'?1:-1));}
  else if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();setWafer(wafer+(e.key==='ArrowRight'?1:-1));}
  else if(e.key==='Escape'){if(sel)setSel(null);else if(locked)setLock(false);else{zoom.t=1;panX.t=panY.t=0;resetStack();}}
}
on(document,'keydown',onKey);


// ##################################################################### 과정: 1 폴더 불러오기 ↔ 2 Wafer Stack (시안 3012)
const sig = () => JSON.stringify([A, USE, [...TOUCH].sort(), ROOTS.map(r => r.id), TOOLSET]);   // 1 단계에서 바뀐 것이 있으면 다시 읽음
const LOTNAME = () => LOT ? LOT.lot : parts((ROOTS.find(r => r.lot) || ROOTS[0])?.p || '').pop().split('(')[0].trim() || '';
function lotLine() {const n = new Set(U0.flatMap(u => u.wafers)).size;
  $('lotTxt').innerHTML = step === 2 ? `Lot <b>${esc(LOTNAME())}</b>, Device ${esc(LOT?.device||'TB500')}` : live().length ? `Lot <b>${esc(LOTNAME())}</b>, Wafer ${n}장` : 'Lot 아직 없음 (폴더를 넣으면 찾음)';}
function show(n) {
  closeMenu(); hideTip();
  if (n === 1 && LOT) {if (inPop()) {closePop(); pop.close();} if (DV.open) closeDv(); setScPop(false); hideStip(); pwClose();}
  step = n; W.dataset.step = n; $('s1').hidden = n !== 1; $('s2').hidden = n !== 2;
  for (const b of sr.querySelectorAll('.proc button')) {const g = +b.dataset.go; g === n ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current'); b.classList.toggle('done', g === 1 && n === 2);}
  lotLine();
  if (n === 1) render(); else {srcLine(); refresh();}
  scrollTo(0, 0);
}
function srcLine() {const k = LOT.r.layers.filter(x => x.sk === 'scan').length; $('srcTxt').textContent = $('srcBtn').title = `쓴 폴더 ${LOT.r.layers.length}개 (스캔 결과 ${k}, 리뷰 결과 ${LOT.r.layers.length - k})`;}
function srcMenu() {
  const rows = LAYERS.map((_, l) => l).reverse().map(l => {const m = new Map(); for (const w of LOT.wafers) for (const u of w.layers[l].units) m.set(u, (m.get(u) || 0) + 1);
    const fs = [...m].map(([u, n]) => `<span class="f">${esc(u.name)}${kindB(u)}<span class="sub">Wafer ${n}</span></span>`).join('');
    return `<div class="rt"><b>${LAYERS[l]}</b><div class="fs">${fs || '<span class="na">자료 없음</span>'}</div></div>`;}).join('');
  return `<p class="cap">STACK 에 쓴 폴더 (위 = 나중 공정)</p><div class="srcs">${rows}</div><div class="mf"><button type="button" class="sm" data-back>← 1 폴더 불러오기에서 고치기</button></div>`;
}
on($('srcBtn'), 'click', e => openMenu(e.currentTarget, srcMenu()));
const usedUnits = () => L.map(l => useOf(l.k)).filter(Boolean);   // Layer 마다 쓰는 폴더 하나
function openStack(force) {
  if (loading || reading) return;
  if (LOT && builtSig === sig()) {show(2); return;}   // 고친 것이 없으면 다시 읽지 않음
  if (!live().length) {toast('먼저 폴더를 넣으세요.'); return;}
  const n = checks().length;
  if (n && !force) {askOpen(); return;}
  const us = usedUnits();
  if (!us.length) {toast('Stack 에 쓸 폴더가 없습니다. 폴더를 Layer 줄에 끌어 놓으세요.'); return;}
  void readStack(us);
}
function askOpen() {
  const cs = checks(); $('askN').textContent = cs.length;
  $('askList').innerHTML = cs.map(c => `<li>${c.t === 'conf' ? `${esc(c.u.name)}: 근거가 다름. 그대로 열면 ${c.k} 에 씀`
    : c.t === 'two' ? `${c.k}: 폴더 ${c.us.length}개. 그대로 열면 ${c.u ? esc(c.u.name) : '이 Layer 안 씀'}` : `${esc(c.u.name)}: Layer 근거 없음. 그대로 열면 쓰지 않음`}</li>`).join('');
  $('ask').hidden = false; $('askGo').focus();
}
function closeAsk() {$('ask').hidden = true; $('openStack').focus();}
on($('ask'), 'click', e => {if (e.target === $('ask') || e.target.closest('[data-close]')) closeAsk();});
on($('askGo'), 'click', () => {$('ask').hidden = true; openStack(true);});
// 쓰는 폴더만 읽음(엔진 작업 스레드, 읽기 전용). 진행 = 엔진 글 '{Layer} 읽는 중 (n / N)'
async function readStack(us) {
  const order = us.slice().sort((a, b) => L.findIndex(l => l.k === A[b.id]) - L.findIndex(l => l.k === A[a.id]) || byAt(a, b)), sc = us.filter(u => u.kind === 'scan').length;
  $('progSay').textContent = `Layer 마다 쓰는 폴더 ${us.length}개만 읽습니다(스캔 결과 ${sc}, 리뷰 결과 ${us.length - sc}). 넣은 폴더에는 쓰지 않습니다.`;
  $('progList').innerHTML = order.map(u => `<li><span class="i"></span><span>${esc(u.name)}<small>${A[u.id]}</small></span><span class="m">${u.ven} ${kindT(u)}, Wafer ${u.slots.length}</span></li>`).join('');
  $('prog').hidden = false; $('progStop').focus();
  const me = reading = {}, ks = order.map(u => A[u.id]);
  const mark = (k, n, N) => {
    const lo = L.findIndex(l => l.k === k);
    [...$('progList').children].forEach((li, j) => {const i = L.findIndex(l => l.k === ks[j]), st = i < lo ? 'ok' : i === lo ? 'on' : ''; li.className = st; li.firstChild.textContent = st === 'ok' ? '✓' : st === 'on' ? '…' : '';});
    $('progBar').style.width = (n - 1) / N * 100 + '%'; $('progTxt').textContent = `폴더 ${n} / ${N}`;
  };
  mark(ks[ks.length - 1], 1, us.length);
  const use = Object.fromEntries(us.map(u => [A[u.id], u.id])), tools = Object.fromEntries(us.map(u => [A[u.id], toolsFor(A[u.id], u)]));
  let r;
  try {r = await call('ws_load', {use, tools, mem: remember()}, m => {const x = /^(.+) 읽는 중 \((\d+) \/ (\d+)\)$/.exec(m); if (x && reading === me) mark(x[1], +x[2], +x[3]);});}
  catch (e) {if (reading !== me) return; reading = null; $('prog').hidden = true; $('openStack').focus(); toast(String(e?.message || e).includes('멈춤') ? '읽기를 멈췄습니다. 1 폴더 불러오기 그대로입니다.' : errorText(e)); return;}
  if (reading !== me) return;
  await finishRead(r, me);
}
// 엔진이 읽은 뒤: Layer 마다 결함 줄을 받아 그림(시안 readStack 끝). 저장한 판정 설정으로 열었으면 알림(답 4)
async function finishRead(r, me) {
  const R = {};
  try {for (const x of r.layers) {R[x.key] = await rowsOf(x.key); if (reading !== me) return;}}
  catch (e) {if (reading !== me) return; reading = null; $('prog').hidden = true; fail(e); return;}
  reading = null; $('prog').hidden = true;
  if (!r.order.length) {LOT = null; toast('읽은 결함이 없습니다. 1 폴더 불러오기 그대로입니다.'); show(1); return;}
  buildLot(r, R); builtSig = sig(); setWafer(wafer); show(2);   // 판 그림, 배지 먼저(refresh 가 막혀도 빈 판이 아니게)
  toast(`Wafer ${LOT.wafers.length}장, Layer ${LP.length}개, 결함 ${fmt(T.reduce((s, t) => s + t.total, 0))}개를 읽었습니다(사진 없는 결함 ${fmt(T.reduce((s, t) => s + t.x, 0))}개 뺌).${needs().length ? ` ${leftTxt()}.` : ''}${r.keep?.loaded ? ' 저장한 판정 설정을 불러왔습니다.' : ''}`);
}
// 판정 설정 저장 창(소유자 12-11 답 4): 바꾼 것이 있으면 [← 폴더 고치기], 다른 Lot 전에 물음. 저장 안 함 = 다음에 처음 설정
function askKeep(then) {
  const d = LOT?.r?.keep?.dirty || [];
  if (!d.length) {then(); return;}
  cfShow('판정 설정을 저장할까요?', `Lot ${LOT.lot}: ${d.join(', ')}. 저장 안 하면 다음에 처음 설정으로 엽니다.`, '저장 안 함', '저장', () => {closeCf(); void keepSet(true, then);});
  PD.back = () => void keepSet(false, then);
}
async function keepSet(save, then) {
  let k; try {k = await call('ws_keep', {save});} catch (e) {fail(e); return;}
  CFGH.length = 0; PEND = null; banOff = false;
  if (k.result) {judgeLot(k.result); relot();} else LOT.r.keep = {...LOT.r.keep, saved: k.saved, dirty: []};
  renderBan(); toast(save ? `Lot ${LOT.lot} 판정 설정을 저장했습니다.` : '판정 설정을 저장하지 않았습니다. 다음에 처음 설정으로 엽니다.'); then();
}
// 중단 되살리기(답 4): 탭을 처음 열 때 물음. 불러오기 = 그 Lot 을 같은 폴더로 다시 읽고 그 판정 설정으로
async function recoverAsk() {
  let g; try {g = (await call('ws_recover', {act: 'get'})).recover;} catch {return;}
  if (!g) return;
  cfShow('중단된 판정 설정이 있습니다', `Lot ${g.name}, ${shortAt(g.at)}: ${(g.dirty || []).join(', ')}.`, '버리기', '불러오기', () => {closeCf(); void recoverLoad();});
  PD.back = () => {void call('ws_recover', {act: 'drop'}).then(() => toast('중단된 판정 설정을 버렸습니다.'), fail);};
}
async function recoverLoad() {
  if (loading || reading) return;
  $('progSay').textContent = '중단된 판정 설정: 그 Lot 폴더를 다시 넣고 그때 쓴 폴더를 읽습니다. 넣은 폴더에는 쓰지 않습니다.';
  $('progList').innerHTML = ''; $('progBar').style.width = '0%'; $('progTxt').textContent = '';
  $('prog').hidden = false; $('progStop').focus();
  const me = reading = {};
  let r;
  try {r = await call('ws_recover', {act: 'load'}, m => {const x = /^(.+) 읽는 중 \((\d+) \/ (\d+)\)$/.exec(m); if (x && reading === me) {$('progBar').style.width = (+x[2] - 1) / +x[3] * 100 + '%'; $('progTxt').textContent = `${x[1]} 읽는 중, 폴더 ${x[2]} / ${x[3]}`;}});}
  catch (e) {if (reading !== me) return; reading = null; $('prog').hidden = true; fail(e); return;}
  if (reading !== me) return;
  if (!r.step1) {reading = null; $('prog').hidden = true; toast('중단된 판정 설정이 없습니다.'); return;}
  reset(); GONE = []; takeS1(r.step1);   // 엔진이 넣은 폴더를 그때 것으로 바꿈 = 1 단계도 처음부터
  const mem = r.step1.mem;
  if (mem) {A = {...A, ...mem.A}; USE = {...USE, ...mem.USE}; for (const k of mem.TOUCH || []) TOUCH.add(k); Object.assign(TOOLSET, JSON.parse(JSON.stringify(mem.TOOLSET || {})));}
  await finishRead(r.result, me);
}

function stopRead() {reading = null; $('prog').hidden = true; void desktop.request('ws_stop', {}).promise.catch(() => {}); $('openStack').focus(); toast('읽기를 멈췄습니다. 1 폴더 불러오기 그대로입니다.');}
on($('progStop'), 'click', () => pkLoad ? stopPkLoad() : stopRead());
on(sr.querySelector('.proc'), 'click', e => {const b = e.target.closest('[data-go]'); if (b) +b.dataset.go === 1 ? (step === 2 ? askKeep(() => show(1)) : show(1)) : openStack();});
on($('backBtn'), 'click', () => askKeep(() => show(1)));
on($('openStack'), 'click', () => openStack());
// 탭을 다시 열면 이름 줄임을 다시(숨은 동안 폭 0)
on(window, 'para:tab', () => requestAnimationFrame(() => {fitNames(); kick();}));

// ===================================================================== 처음 (시안 3081)
reset();
if (ST) {   // Status 파일(보기만) = 저장한 때 그대로 2 단계(시안 3089)
  W.classList.add('ro'); W.style.minHeight = '100vh'; W.querySelector('.wsm').style.cssText = 'max-width:1880px;margin:0 auto;padding:12px 24px 8px';   // 앱 main 여백 대신 시안 main 여백
  W.querySelector('.wsm').insertAdjacentHTML('afterbegin', `<div class="draft" role="note"><span class="lab big" id="draftLab">Status 파일 (보기만), ${esc(ST.at)}</span></div>`);
  wafer = ST.wafer; layer = ST.layer; buildLot(ST.r, ST.R); setWafer(wafer); show(2);
} else {show(1); void recoverAsk();}
return () => {offs.forEach(f => f()); clearTimeout(toastT); clearTimeout(tipT); clearTimeout(rzT); if (raf) rafWin.cancelAnimationFrame(raf); raf = 0;
  if (pop && !pop.closed) pop.close(); if (dvw && !dvw.closed) dvw.close(); phReset(); pwClose();};
}
