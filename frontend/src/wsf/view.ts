// @ts-nocheck
// Wafer Stack 시험판 화면 = 최종 시안(docs/design/WaferStack_최종시안.html) 스크립트를 그대로 옮김(글, 모양, 동작 = 시안).
// 다른 곳 = 가짜 자료 자리만 엔진 요청(desktop_waferstack.py ws_*), 시안 막대와 selfTest 없음. 시안 줄 번호 = 주석 '시안 nnnn'.
// 그림 = Shadow DOM 안(앱 CSS 가 안 번짐, 시안 CSS = wsf.css 생성 파일). 시안을 고치면 여기도 같이.
import {desktop, errorText, pickFolder} from '../desktop';
import {openPath} from '../OpenPath';
import css from './wsf.css?inline';
import {MARKUP} from './markup';

export function mount(host: HTMLElement): () => void {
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
const tbOf = u => {const k = isL(A[u.id]) ? A[u.id] : u.auto; return ROOT[u.root]?.conder ? ((S1.scans[u.root] || {})[k] || []).filter(x => x.vendor === u.ven) : [];};
function autoTool(u, s) {
  const all = tbOf(u), wid = WID[s - 1], byW = wid ? all.filter(x => x.wids.includes(wid)) : [];
  const h = (byW.length ? byW : all.filter(x => x.slots.includes(s))).sort((a, b) => a.at < b.at ? 1 : -1);
  if (h.length) return {t: h[0].machine, src: `TB500 ${shortAt(h[0].at)}` + (h.length > 1 ? `, 같은 Wafer ${h.slice(1).map(x => shortAt(x.at) + ' ' + x.machine).join(', ')} 스캔도 있음 = 최신` : '')};
  const ms = [...new Set(all.map(x => x.machine))];
  return ms.length === 1 ? {t: ms[0], src: 'TB500, 이 Wafer 없음 = 폴더 호기 하나'} : {t: '', src: ROOT[u.root]?.conder ? 'TB500 에 없음' : 'TB500 조회 안 함 (Conder Scan Lot 폴더 아님)'};
}
const toolOf = (u, s) => {const o = TOOLSET[u.id]; return o && s in o ? o[s] : autoTool(u, s).t;};
const toolSrc = (u, s) => {const o = TOOLSET[u.id]; return o && s in o ? '사람이 정함' : autoTool(u, s).src;};
const tn = t => t || '호기 모름';
function toolSum(u) {const ts = [...new Set(u.slots.map(s => toolOf(u, s)))]; return ts.map(tn).join(', ');}
const toolChoices = u => [...new Set(U0.filter(x => x.ven === u.ven).flatMap(x => tbOf(x).map(h => h.machine)).concat(u.slots.map(s => toolOf(u, s))).filter(Boolean))].sort().concat(['']);
const rangeTxt = a => {const o = []; for (const v of a) {const l = o[o.length - 1]; l && v === l[1] + 1 ? l[1] = v : o.push([v, v]);} return o.map(([a, b]) => a === b ? two(a) : `${two(a)} ~ ${two(b)}`).join(', ');};
// ws_load 에 보낼 호기 {Layer: {Wafer ID: 호기}}: Slot 있는 Wafer = 화면 값(사람이 고친 것 포함), Slot 없는 Wafer = Wafer ID 로 TB500
function toolsFor(k, u) {
  const out = {}, slot = Object.fromEntries(ALL.filter(s => WID[s - 1]).map(s => [WID[s - 1], s]));
  for (const w of u.wafers) {
    const s = slot[w];
    if (s) out[w] = toolOf(u, s);
    else {const h = tbOf(u).filter(x => x.wids.includes(w)).sort((a, b) => a.at < b.at ? 1 : -1); out[w] = h[0]?.machine || '';}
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
const cellK = (c, u) => c.has ? (u.kind === 'scan' ? 's' : 'r') : 'none';
const cellTxt = (c, f) => c.has ? f.u.name : f.u ? `${f.u.name} 에 이 Wafer 없음` : '쓰는 폴더 없음';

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
      ${f.cov.map((x, i) => {const tl = x.has ? toolOf(f.u, x.s) : null, pv = i && f.cov[i - 1].has ? toolOf(f.u, x.s - 1) : tl;
        return `<span class="cel ${cellK(x, f.u)}${hvS === x.s ? ' hv' : ''}${x.has && pv !== tl ? ' tb' : ''}" data-s="${x.s}" role="button" tabindex="${cf.k === l.k && cf.s === x.s ? 0 : -1}" aria-haspopup="menu" aria-label="${l.k} Slot ${two(x.s)}, ${esc(cellTxt(x, f))}${x.has ? ', ' + tn(tl) : ''}"></span>`;}).join('')}
      <span class="stt ${c}">${t}${f.u ? `<button type="button" class="tlb${f.u.slots.some(s => !toolOf(f.u, s)) ? ' unk' : ''}" data-tools="${l.k}" aria-haspopup="menu" title="Wafer 마다 호기 (옵션)">${esc(toolSum(f.u))} ▾</button>` : ''}</span></div>`;}).join('');
  return `<div class="mgrid" id="grid">${hd}${rows}</div><p class="slsrc">${SLOTSRC}. 호기 = ${ROOTS.some(r => r.conder) ? 'Conder Scan Lot 폴더 → TB500 조회로 Wafer 마다 채움(같은 Wafer 두 번 = 최신)' : '정하지 않음'}, 상태 칸 아래 ▾ = 고치기(옵션), 모름 = 폴더 하나 = 호기 하나</p>`;
}
function footHtml() {
  return `<div class="foot"><span class="hvl" id="hvl">${hvLine()}</span>
    <span class="legend"><span><i style="background:var(--slate-700)"></i>스캔 결과</span><span><i style="box-shadow:inset 0 0 0 1.5px var(--slate-700)"></i>리뷰 결과</span>
      <span><i style="background:repeating-linear-gradient(135deg,var(--grey-100) 0 3px,#fff 3px 6px);box-shadow:inset 0 0 0 1px var(--line)"></i>없음</span>
      <span class="fc reg" aria-hidden="true"><span class="n">쓰는 폴더</span><span class="ck">✓</span></span><span class="fc off" aria-hidden="true"><span class="n">다른 후보</span></span></span></div>`;
}
function hvLine() {
  if (!hvS) return 'Wafer에 마우스를 올리면 해당 Wafer의 자료가 나옵니다.';
  const s = hvS, miss = L.filter(l => !info(l.k).cov[s - 1].has).map(l => l.k);
  const hu = hvK && info(hvK).u, ht = hu && hu.slots.includes(s) ? `, ${hvK} 호기 ${tn(toolOf(hu, s))} (${toolSrc(hu, s)})` : '';
  return `Slot ${two(s)}  ${WID[s - 1]}: 진한 칩 = Layer 마다 쓰는 폴더 하나${hvK ? `, 초록 = 마우스를 올린 ${hvK}` : ''}${ht}, 칸을 누르면 그 Layer 의 폴더, 호기 바꾸기${miss.length ? '. 자료 없음 = ' + miss.join(', ') : ''}`;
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
  return `<p class="cap">${k} 호기, WAFER 마다 (${esc(u.name)})</p><div class="tgs">${G.map(g => `<div class="tg"><b>${esc(tn(g.t))}</b><span>Slot ${rangeTxt(g.s)} (${g.s.length}장)</span><small>${esc(g.src)}</small></div>`).join('')}</div>` +
    `<p class="cap">이 Layer 모두</p>${toolBtns(u, k, 0)}` + (TOOLSET[u.id] ? `<div class="mf"><button type="button" class="sm" data-tset="${k}|@|">${ROOT[u.root].conder ? 'TB500 조회 값으로 되돌리기' : '사람이 정한 호기 지우기'}</button></div>` : '') +
    `<p class="sub tsrc">Wafer 하나만 = Slot 칸 누르기. 모름 = 이 폴더 = 호기 하나로 봄. 자동 보정 = 호기가 다르면 따로</p>`;}
function setTool(k, t, s) {const u = info(k).u; if (!u) return;
  if (t === '@') delete TOOLSET[u.id]; else {const o = TOOLSET[u.id] || (TOOLSET[u.id] = {}); for (const x of s ? [s] : u.slots) o[x] = t;}
  render(); toast(t === '@' ? `${k}: 호기 = ${ROOT[u.root].conder ? 'TB500 조회 값' : '모름'}` : `${k}${s ? ` Slot ${two(s)}` : ' 모든 Wafer'}: 호기 = ${tn(t)}`);}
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
  work.innerHTML = (loading ? loadHtml() : '') + (has ? stripHtml(cs, need) + gridHtml(cs, need) + footHtml() + trayHtml(need) : startHtml());
  if (loading) showLoad();
  if (!has) return;
  fitNames(); markUse(hvS);
  if (f) work.querySelector(`.r.ly [data-f="${f}"],.zone [data-f="${f}"]`)?.focus({preventScroll: true});
  if (fc) work.querySelector(`.r.ly[data-k="${cf.k}"] .cel[data-s="${cf.s}"]`)?.focus({preventScroll: true});
}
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
});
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
  ftip.innerHTML = `<div class="path"></div><div class="meta"><span class="badge">${u.ven}</span>${kindB(u)}<span>Wafer ${u.slots.length}</span><span>${esc(toolSum(u))}</span><span>${u.kind === 'scan' ? '결함 ' : '사진 '}${u.def == null ? '-' : fmt(u.def)}</span><span>${u.at}</span></div>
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
  return `<p class="cap">넣은 폴더 (누르면 탐색기로 열기)</p><div class="roots">${rows.map(r => `<div class="rt${r.off ? ' off' : ''}"><div><button type="button" class="p" data-open="${esc(r.p)}">📂 ${esc(r.p)}</button><span class="sub">${esc(r.say)}, 결과 폴더 ${r.n}, ${r.conder ? 'Conder Scan Lot 폴더 = TB500 조회로 호기' : '호기 조회 안 함'}</span></div>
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
  else if (b.hasAttribute('data-back')) show(1);
  else if (b.dataset.tset !== undefined) {const [k, t, s] = b.dataset.tset.split('|'), at = menuAt; setTool(k, t, +s || 0);
    if (at?.dataset.tools) {const nb = work.querySelector(`[data-tools="${k}"]`); if (nb) {menuAt = nb; menu.innerHTML = toolMenu(k);}} else closeMenu();}
  else if (b.dataset.pick !== undefined) {const [k, id] = b.dataset.pick.split('|'); closeMenu(); setUse(k, id);
    work.querySelector(`.r.ly[data-k="${k}"] .cel[data-s="${cf.s}"]`)?.focus({preventScroll: true});}});
on(document, 'pointerdown', e => {const t = tgt(e); if (!menu.hidden && !menu.contains(t) && !menuAt?.contains(t)) closeMenu();});
on(sr, 'keydown', e => {if (e.key !== 'Escape') return;
  const done = () => e.stopImmediatePropagation();   // 2 단계 키(선택 해제 등)까지 가지 않게
  if (reading) {stopRead(); done();} else if (!$('ask').hidden) {closeAsk(); done();}
  else if (!$('help').hidden) {$('help').hidden = true; $('helpBtn').focus(); done();} else if (!menu.hidden) {const a = menuAt; closeMenu(); a.focus(); done();} else hideTip();});
on($('helpBtn'), 'click', () => {$('help').hidden = false; $('help').querySelector('[data-close]').focus();});
on($('help'), 'click', e => {if (e.target === $('help') || e.target.closest('[data-close]')) {$('help').hidden = true; $('helpBtn').focus();}});
let rzT = 0; on(window, 'resize', () => {closeMenu(); clearTimeout(rzT); rzT = setTimeout(fitNames, 80);});
// TB500 캐시 받기(소유자 12-11 답 3, 머리 줄 C) = TB500 Review 조회와 같은 요청 → 스캔 목록 다시 → 호기 다시 채움
let caching = false;
on($('cacheBtn'), 'click', async () => {
  if (caching || loading) return;
  caching = true; const b = $('cacheBtn'), t0 = b.textContent; b.disabled = true; b.textContent = '⟳ 받는 중';
  try {
    const r = (await desktop.request('tb500_cache_update', {}, v => {if (v.message) b.title = v.message;}).promise).tb500;
    const line = (lab, x) => lab + ': ' + (x.status === 'imported' ? `${x.name} 받음` : x.status === 'latest' ? `이미 최신(${x.name})` : x.message || x.status);
    if (U0.length) {takeS1(await call('ws_rescan')); render();}
    toast(line('Camtek', r.camtek) + ' / ' + line('KLA', r.kla) + (U0.length ? '. 호기를 다시 채웠습니다.' : ''));
  } catch (e) {fail(e);}
  finally {caching = false; b.disabled = false; b.textContent = t0; b.title = 'TB500 Review 조회의 [OneDrive 에서 최신 캐시 받기]와 같음. 받은 뒤 Wafer 마다 호기를 다시 채움';}
});

// ##################################################################### 과정: 1 폴더 불러오기 ↔ 2 Wafer Stack (시안 3012)
let step = 1, builtSig = '', reading = null, LOT = null;
const sig = () => JSON.stringify([A, USE, [...TOUCH].sort(), ROOTS.map(r => r.id), TOOLSET]);   // 1 단계에서 바뀐 것이 있으면 다시 읽음
const LOTNAME = () => LOT ? LOT.name : parts((ROOTS.find(r => r.lot) || ROOTS[0])?.p || '').pop().split('(')[0].trim() || '';
function lotLine() {const n = new Set(U0.flatMap(u => u.wafers)).size;
  $('lotTxt').innerHTML = step === 2 ? `Lot <b>${esc(LOTNAME())}</b>, Device TB500` : live().length ? `Lot <b>${esc(LOTNAME())}</b>, Wafer ${n}장` : 'Lot 아직 없음 (폴더를 넣으면 찾음)';}
function show(n) {
  closeMenu(); hideTip();
  step = n; W.dataset.step = n; $('s1').hidden = n !== 1; $('s2').hidden = n !== 2;
  for (const b of sr.querySelectorAll('.proc button')) {const g = +b.dataset.go; g === n ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current'); b.classList.toggle('done', g === 1 && n === 2);}
  lotLine();
  if (n === 1) render(); else show2();
  scrollTo(0, 0);
}
// 2 단계 화면 = 다음 차례(시험판 차례 3 의 2 단계)에 옮김. 지금 = 읽은 요약만
function show2() {
  let p = $('s2tmp');
  if (!p) {p = document.createElement('p'); p.id = 's2tmp'; p.className = 'note'; $('s2').prepend(p);}
  p.textContent = LOT ? `읽음: Layer ${LOT.layers.length}개(${LOT.layers.map(l => l.key).join(', ')}), Layer 매칭 ${LOT.pairs.length}개. 2 단계 화면은 시험판 다음 차례에 옮깁니다.` : '';
}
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
  reading = null; $('prog').hidden = true;
  LOT = r; builtSig = sig(); show(2);
  const n = r.layers.reduce((s, l) => s + l.n, 0), x = r.layers.reduce((s, l) => s + l.nx, 0);
  toast(`Wafer ${r.order.length}장, Layer ${r.layers.length}개, 결함 ${fmt(n)}개를 읽었습니다(사진 없는 결함 ${fmt(x)}개 뺌).`);
}
function stopRead() {reading = null; $('prog').hidden = true; void desktop.request('ws_stop', {}).promise.catch(() => {}); $('openStack').focus(); toast('읽기를 멈췄습니다. 1 폴더 불러오기 그대로입니다.');}
on($('progStop'), 'click', stopRead);
on(sr.querySelector('.proc'), 'click', e => {const b = e.target.closest('[data-go]'); if (b) +b.dataset.go === 1 ? show(1) : openStack();});
on($('backBtn'), 'click', () => show(1));
on($('openStack'), 'click', () => openStack());
// 탭을 다시 열면 이름 줄임을 다시(숨은 동안 폭 0)
on(window, 'para:tab', () => requestAnimationFrame(fitNames));

// ===================================================================== 처음 (시안 3081)
reset();
show(1);
return () => {offs.forEach(f => f()); clearTimeout(toastT); clearTimeout(tipT); clearTimeout(rzT);};
}
