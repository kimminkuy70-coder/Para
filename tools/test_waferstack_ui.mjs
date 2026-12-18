// Wafer Stack 시험판 화면 시험 = 최종 시안 시험(tools/test_waferstack_final.mjs) 흐름을 진짜 앱에서(로컬 서버 webserver.py + 빌드한 화면 frontend/dist + 진짜 엔진, 가짜 Lot 폴더).
// 화면 = Shadow DOM 안(Playwright 선택자는 그대로 들어감). 흐름:
//   1 단계: 처음 = 폴더 없음, 열기 잠김 → 📁 폴더 추가(고르기 창 = 가짜 pick_folder.txt) → '{번호}. {Layer}' 폴더로 Layer 마다 하나, 다른 폴더 = 확인할 것 → [이대로]
//   → 두 번 누르기 = 쓰기 → Slot 칸 = 폴더, 호기 메뉴 → 넣은 폴더 목록(빼기, 다시 넣기) → TB500 캐시 받기 → [Wafer Stack 열기]
//   2 단계: 두 띠 → Status 저장(남은 것 알림, 파일만 열어 보기만, 사진 = 관통, 후보만) → 관통 판정 확인 창(주황) → 수동 보정 창 + 두 곳 창(1 대 1, 2 대 2) → 관통 없음으로 정하기, 매칭 1개로 보정 → 오른쪽 칸(KLA 위치 줄, 관통 [?])
//   → 사진 새 창(오른쪽 칸 Layer 별 연결 차례) → 스택 새 창(말풍선 사진) → 판정 설정(다시 계산, 되돌리기) → 🧪 시험 기록 → 자세히 보기 새 창(PNG + CSV, 엑셀, zip) → [저장 안 함]
//   → 중단 되살리기 창([불러오기], [버리기]) → [저장] → 저장한 판정 설정 불러옴, 이 PC 기억 → Mini 에도 같은 탭. 원본 Lot 폴더는 끝까지 바이트 그대로.
// 화면 사진: PARA_WS_SHOTS=폴더 = 단계마다 1440 px 스크린샷.
// 실행: PARA_TEST_NODE_MODULES=/opt/node-tools/node_modules CODEX_PRIMARY_RUNTIME_PYTHON=python3 node tools/test_waferstack_ui.mjs
import {createRequire} from 'node:module';
import {mkdtemp, rm, mkdir, readdir, readFile, stat, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join, resolve, relative} from 'node:path';
import {spawn, execFileSync} from 'node:child_process';
import {createInterface} from 'node:readline';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';

const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright',{paths:[process.env.PARA_TEST_NODE_MODULES||process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES||process.cwd()]}));
const root=resolve(new URL('..',import.meta.url).pathname);
const fixture=await mkdtemp(join(tmpdir(),'para-ws-'));
const python=process.env.CODEX_PRIMARY_RUNTIME_PYTHON||'python';
execFileSync(python,[join(root,'tests/desktop_browser_fixture.py'),'init',fixture]);

// 가짜 Lot = tests/waferstack_ui_lot.py(Layer 넷: KLA 리뷰 RDL4, Camtek 리뷰 PIDS3, RDL3, PIDS5. Layer 매칭 셋 = 관통 판정 확인, 두 곳 창, 매칭 1개로 보정)
const lot=join(fixture,'conder','A2417K(KXT)');
execFileSync(python,[join(root,'tests/waferstack_ui_lot.py'),lot]);
async function treeHash(dir){const h=createHash('sha256');const walk=async d=>{for(const e of (await readdir(d,{withFileTypes:true})).sort((a,b)=>a.name<b.name?-1:1)){
  const p=join(d,e.name);if(e.isDirectory())await walk(p);else{const s=await stat(p);h.update(`${relative(dir,p)}|${s.size}|${s.mtimeMs}`);h.update(await readFile(p));}}};await walk(dir);return h.digest('hex');}
const before=await treeHash(lot);
const pick=p=>writeFile(join(fixture,'pick_folder.txt'),p);

const browser=await chromium.launch({headless:true});
const engine=spawn(python,[join(root,'tests/desktop_browser_fixture.py'),'web',fixture],{cwd:root,stdio:['pipe','pipe','pipe']});
const page=await browser.newPage({viewport:{width:1440,height:1000},deviceScaleFactor:process.env.PARA_WS_SHOTS?2:1});
const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'||m.type()==='assert')errors.push(m.type()+' '+m.text());});
const lines=createInterface({input:engine.stdout});
let appUrl;const urlReady=new Promise(res=>lines.on('line',line=>{const m=JSON.parse(line);if(m.url){appUrl=m.url;res();}}));
let stderr='';engine.stderr.on('data',d=>stderr+=d);
// 화면 사진 = 시안 시험과 같은 세 크기(보이는 부분만, {폭}_{이름}.png). 찍은 뒤 시험 크기로
const SIZES=[[1440,900],[1680,1000],[1920,1080]];
const shot=async(n,g=page)=>{const dir=process.env.PARA_WS_SHOTS;if(!dir)return;const v=g.viewportSize();
  for(const [width,height] of SIZES){await g.setViewportSize({width,height});await g.waitForTimeout(450);await g.screenshot({path:join(dir,`${width}_${n}.png`)});}
  await g.setViewportSize(v);await g.waitForTimeout(200);};
const toast=async t=>{try{await page.locator('.wsf .toast.on').filter({hasText:t}).waitFor({timeout:15000});}catch(e){throw new Error(`알림 '${t}' 없음, 지금 = '${await page.locator('.wsf .toast').innerText()}'`);}};
async function openTab(g){await g.getByText('로컬 엔진 연결됨',{exact:true}).waitFor();
  await g.locator('dialog.update-banner').getByRole('button',{name:'나중에'}).click({timeout:15000}).catch(()=>{});
  await g.getByRole('button',{name:'Wafer Stack',exact:true}).click();}
const chip=n=>page.locator(`.wsf .fc[aria-label^="${n},"]`);
const used=k=>page.locator(`.wsf .r.ly[data-k="${k}"] .fg>.fc.reg .n`).getAttribute('data-full');
try{
  await Promise.race([urlReady,new Promise((_,rej)=>setTimeout(()=>rej(new Error('web server did not start: '+stderr)),30000))]);
  const origin=new URL(appUrl).origin;
  await page.context().route('**/*',async route=>{assert.equal(new URL(route.request().url()).origin,origin,'External request must never occur');await route.continue();});
  await page.goto(appUrl);
  await openTab(page);
  assert.equal(await page.locator('#main > h1').innerText(),'Wafer Stack');

  // ① 처음 = 폴더 없음, 열기 잠김
  await page.locator('.wsf .start h2').waitFor();
  assert.ok(await page.locator('.wsf #openStack').isDisabled(),'처음 = 폴더 없음, 열기 잠김');
  assert.equal(await page.locator('.wsf #lotTxt').innerText(),'Lot 아직 없음 (폴더를 넣으면 찾음)');
  await shot('0_start');

  // ② 📁 폴더 추가 = Lot 폴더 → Layer 마다 번호 폴더 하나, ★ = 자동 제외, 같은 Layer 둘째 폴더 = 확인할 것
  await pick(lot);
  await page.locator('.wsf [data-addroot]').click();
  await toast('결과 폴더 6개를 찾아');
  assert.equal(await used('PIDS3'),'2. PIDS3');
  assert.equal(await used('RDL3'),'3. RDL3','번호 폴더 = 자동');
  assert.match(await chip('★RDL3 예전').getAttribute('class'),/\bx\b/,'★ = 자동 제외');
  assert.equal(await page.locator('.wsf .zone.ex .fc').count(),1);
  assert.equal(await page.locator('.wsf #need').innerText(),'확인할 것 1개');
  assert.equal(await page.locator('.wsf #lotTxt').innerText(),'Lot A2417K, Wafer 2장');
  assert.equal(await page.locator('.wsf #rootsTxt').innerText(),'넣은 폴더 1개, 결과 폴더 6개');
  assert.equal(await page.locator('.wsf .r.ly[data-k="RDL3"] .stt').innerText().then(t=>t.split('\n')[0]),'확인 필요');
  await shot('1_folders');
  // 마우스 정보 창 = 경로(근거 표시), 종류, 결함 수
  await chip('3. RDL3').hover();await page.locator('.wsf #ftip.on').waitFor();
  assert.match(await page.locator('.wsf #ftip .why').innerText(),/근거: 폴더 이름 RDL3 = RDL3/);
  assert.match(await page.locator('.wsf #ftip .meta').innerText(),/Camtek[\s\S]*리뷰 결과[\s\S]*Wafer 2[\s\S]*사진 5/);
  await page.mouse.move(5,5);
  // 확인할 것 남음 = [Wafer Stack 열기] 앞 확인 창(돌아가서 확인)
  await page.locator('.wsf #openStack').click();
  await page.locator('.wsf #ask:not([hidden])').waitFor();
  assert.match(await page.locator('.wsf #hAsk').innerText(),/확인할 것 1개가 남았습니다/);
  assert.match(await page.locator('.wsf #askList').innerText(),/RDL3: 폴더 2개\. 그대로 열면 3\. RDL3/);
  await page.locator('.wsf #ask [data-close]').click();
  assert.ok(await page.locator('.wsf #ask').isHidden());
  // [이대로] = 확인 끝
  await page.locator('.wsf [data-keep="RDL3"]').click();
  assert.equal(await page.locator('.wsf #need').innerText(),'✓ 확인 끝');
  // 두 번 누르기 = 그 Layer 에 쓰기(한 Layer 에 하나), 다시 번호 폴더
  await chip('3. RDL3_재리뷰').dblclick();assert.equal(await used('RDL3'),'3. RDL3_재리뷰');
  await chip('3. RDL3').dblclick();assert.equal(await used('RDL3'),'3. RDL3');
  // Slot 칸 = 그 Layer 폴더 고르기 + 이 Wafer 호기
  await page.locator('.wsf .r.ly[data-k="RDL3"] .cel[data-s="1"]').click();
  await page.locator('.wsf .menu .cap',{hasText:'RDL3 에 쓸 폴더 하나'}).waitFor();
  assert.equal(await page.locator('.wsf .menu [data-pick^="RDL3|"]').count(),3,'폴더 둘 + 안 씀');
  await page.keyboard.press('Escape');
  await page.locator('.wsf [data-tools="RDL3"]').click();
  assert.match(await page.locator('.wsf .menu').innerText(),/RDL3 호기, WAFER 마다/);
  await page.keyboard.press('Escape');
  // YLD 100(소유자 12-16 8): PIDS5 W2 = 맵 W2.txt 만(사진 폴더 없음, 불량 Bin Die 2개) = 칸 따로(자료 없음 빗금과 다름)
  const y5=page.locator('.wsf .r.ly[data-k="PIDS5"] .cel[data-s="2"]');
  assert.match(await y5.getAttribute('class'),/\br y\b/,'YLD 100 칸');
  assert.match(await y5.getAttribute('aria-label'),/wafer map만 존재 \(결함 사진 없음\)/);
  assert.equal(await page.locator('.wsf .cel.y').count(),1);
  const lg=await page.locator('.wsf .foot .legend').innerText();   // 12-17: YLD 100 → wafer map만 존재, 없음 → wafer map 없음, Wafer 칸과 폴더 칩 나눔
  assert.match(lg,/wafer map만 존재/);assert.match(lg,/wafer map 없음/);assert.doesNotMatch(lg,/YLD/);
  assert.equal(await page.locator('.wsf .foot .legend .lg').count(),2,'범례 = Wafer 칸, 폴더 두 묶음');
  await y5.hover();await page.locator('.wsf #hvl',{hasText:'wafer map만 존재 (결함 사진 없음) = PIDS5'}).waitFor();

  // ②-2 TB500 조회(폴더 화면 아래, 소유자 12-11 시험판 피드백 8): Lot 폴더 이름 '번호. Lot (S/M)' = 자동, 모르면 사람이 넣음.
  //   호기 = Layer 마다 고르기(스캔한 호기 전부) + ＋ 직접 넣기. Wafer 마다 호기가 다르면 Slot 칸 색이 다름(피드백 9)
  const tbr=page.locator('.wsf .tbres');
  assert.match(await tbr.innerText(),/Lot A2417K\s*S\/M KXT, 폴더 이름에서 \(A2417K\(KXT\)\)/);
  assert.match(await tbr.locator('tr',{hasText:'PIDS3'}).innerText(),/TB500 에 이 Layer 스캔 없음/);
  await tbr.locator('[data-loted]').click();
  await tbr.locator('[data-lotin]').fill('A2417K (KXT)');await tbr.locator('[data-lotgo]').click();
  await toast('Lot A2417K (S/M KXT): 호기를 다시 채웠습니다.');
  assert.match(await tbr.innerText(),/S\/M KXT, 사람이 넣음/);
  await tbr.locator('[data-tadd="PIDS3"]').click();await tbr.locator('[data-taddin="PIDS3"]').fill('AOI-99');await tbr.locator('[data-taddok="PIDS3"]').click();
  await toast('PIDS3 모든 Wafer: 호기 = AOI-99');
  assert.equal(await tbr.locator('[data-tsel="PIDS3"]').inputValue(),'AOI-99');
  assert.equal(await page.locator('.wsf .r.ly[data-k="PIDS3"] .cel.tc').count(),0,'호기 하나 = 색 없음');
  const s1=await page.locator('.wsf .r.ly[data-k="PIDS3"] .cel[data-s]').first().getAttribute('data-s');
  await page.locator(`.wsf .r.ly[data-k="PIDS3"] .cel[data-s="${s1}"]`).click();await page.locator(`.wsf .menu [data-tset="PIDS3||${s1}"]`).click();
  assert.equal(await page.locator('.wsf .r.ly[data-k="PIDS3"] .cel.tc').count(),1,'다른 호기 Wafer = 다른 색');
  assert.equal(await tbr.locator('[data-tsel="PIDS3"]').inputValue(),'*','Wafer 마다 다름');
  await page.locator('.wsf [data-tools="PIDS3"]').click();await page.locator('.wsf .menu [data-tset="PIDS3|@|"]').click();
  assert.equal(await page.locator('.wsf .r.ly[data-k="PIDS3"] .cel.tc').count(),0,'되돌리기');
  // ②-3 (12-17) 폴더 목록 아래 = TB500 Review 조회 결과 그대로(tb500Parts, <slot name="tb500">, 빛 DOM): 표 + Lot History 창
  const t5=page.locator('#wsTb5Slot');
  await t5.locator('.tb5-table').waitFor();
  assert.equal(await page.locator('.wsf slot[name="tb500"]').count(),1,'TB500 결과 자리 = 폴더 목록 아래');
  assert.match(await t5.locator('.ws-tb5-h').innerText(),/TB500 Review 조회 결과/);
  assert.match(await t5.locator('.tb5-table').innerText(),/A2417K/);
  await t5.scrollIntoViewIfNeeded();await shot('1c_tb500');
  await t5.locator('.tb5-table button',{hasText:'Lot History'}).first().click();
  await t5.locator('dialog.tb5-win[open]').waitFor();
  assert.match(await t5.locator('dialog.tb5-win[open]').innerText(),/A2417K, Lot History/);
  await t5.locator('dialog.tb5-win[open] .tb5-whead button',{hasText:'닫기'}).click();
  // ②-4 (12-17) [⚙ Wafer Map 환경 설정] = #wsDevDlg: 저장된 디바이스(내장 TB500), 지금 씀(자동)
  await page.locator('.wsf #devBtn').click();
  const dd=page.locator('#wsDevDlg[open]');await dd.waitFor();
  await dd.locator('.devt tr',{hasText:'TB500'}).first().waitFor();
  await shot('1d_dev');
  assert.match(await dd.locator('.devt tr',{hasText:'TB500'}).first().innerText(),/내장/);
  assert.equal(await dd.locator('.devt tr',{hasText:'TB500'}).first().locator('button',{hasText:'지우기'}).count(),0,'내장 = 지우기 없음');
  await page.keyboard.press('Escape');await dd.waitFor({state:'detached'});

  // ③ 넣은 폴더 목록: 빼기 → 처음, 다시 넣기 = 같은 폴더(이 PC 기억은 [열기] 때 남김)
  await page.locator('.wsf #rootsBtn').click();
  assert.match(await page.locator('.wsf .menu .roots').innerText(),/Lot 폴더 \(Conder Scan 밖\), 결과 폴더 6, TB500 조회 Lot A2417K/);
  await page.locator('.wsf .menu [data-root]').click();
  await page.locator('.wsf .start h2').waitFor();
  await page.locator('.wsf .menu [data-readd]').click();
  await toast('결과 폴더 6개를 찾아');

  // ④ TB500 캐시 받기(머리 줄) = TB500 조회와 같은 요청 → 알림
  await page.locator('.wsf #cacheBtn').click();
  await toast(/Camtek: .* \/ KLA: /);

  // ⑤ [Wafer Stack 열기](확인 끝 = 바로) → 2 단계. KLA 리뷰(RDL4) 사진 없는 결함 1개 = 읽을 때 뺌
  assert.equal(await page.locator('.wsf #need').innerText(),'✓ 확인 끝','폴더를 빼고 다시 넣어도 화면에서 정한 것 그대로');
  await page.locator('.wsf #openStack').click();
  const READ='Wafer 2장, Layer 4개, 결함 16개를 읽었습니다(사진 없는 결함 1개 뺌). 수동 보정 필요 2개, 관통 판정 확인 필요 1개.';
  await toast(READ);
  assert.equal(await page.locator('.wsf').getAttribute('data-step'),'2');
  assert.equal(await page.locator('.wsf #lotTxt').innerText(),'Lot A2417K, Device TB500');
  // 머리 줄 = 1440 에서 한 줄, 쓴 폴더 단추 안 잘림(소유자 12-11), 더 좁으면 단추만 … 로 줄어듦
  const bar=()=>page.locator('.wsf .fbar').evaluate(f=>{const k=[...f.children].filter(e=>e.offsetParent&&!e.classList.contains('sp'));const s=f.querySelector('#srcBtn');
    return {rows:new Set(k.map(e=>Math.round(e.getBoundingClientRect().top+e.offsetHeight/2))).size,cut:s.scrollWidth>s.clientWidth,title:s.title};});
  assert.deepEqual(await bar(),{rows:1,cut:false,title:'쓴 폴더 4개 (스캔 결과 0, 리뷰 결과 4)'},'머리 줄 1440');
  await page.setViewportSize({width:1200,height:1000});await page.waitForTimeout(300);
  assert.deepEqual({...await bar(),title:''},{rows:1,cut:true,title:''},'머리 줄 1200 = 한 줄, 쓴 폴더 단추 …');
  await page.setViewportSize({width:1440,height:1000});await page.waitForTimeout(200);
  await shot('2_stack');
  // ⑥ 2 단계 = 시안 판정 화면(엔진 판정): 빨강 띠 = 수동 보정 필요 2개, 주황 띠 = 관통 판정 확인 필요 1개(자동 보정 뒤 판정 경계)
  const txt=s=>page.locator('.wsf '+s).innerText();
  const strips=async()=>[await page.locator('.wsf #stripFix').isVisible()?await txt('#stripFix'):'',await page.locator('.wsf #stripJc').isVisible()?await txt('#stripJc'):''];
  let [sf,sj]=await strips();
  assert.match(sf,/수동 보정 필요\s*2개[\s\S]*PIDS3 ↔ RDL3[\s\S]*보정 못 함[\s\S]*RDL3 ↔ PIDS5/);
  assert.match(sj,/관통 판정 확인 필요\s*1개[\s\S]*RDL4 ↔ PIDS3[\s\S]*자동 보정 됨, 판정 경계\(50 ~ 150 µm\) 결함 2개/);
  assert.match(await txt('#tvState'),/수동 보정 필요/,'Top view = 자료 있는 맨 위 Layer(PIDS5)');
  // ⑥-2 Status 저장(시안 2830): 수동 보정 필요, 관통 판정 확인 필요 남음 = 알림 → [그대로 저장] → 로컬 TB500 WaferStack 폴더에 HTML(덮어쓰기 없음)
  await page.locator('.wsf #statBtn').click();
  assert.equal(await txt('#cfH'),'수동 보정 필요 2개, 관통 판정 확인 필요 1개가 남았습니다');
  assert.deepEqual([await txt('#cfBack'),await txt('#cfGo')],['돌아가기','그대로 저장']);
  await page.locator('.wsf #cfGo').click();
  const stT=await page.locator('.wsf .toast.on').filter({hasText:/^Status 저장: .+\.html, 수동 보정 필요 2개, 관통 판정 확인 필요 1개 남음\. 폴더 /}).innerText({timeout:30000});
  const stF=join(/폴더 (.+)$/.exec(stT)[1],/^Status 저장: (.+?\.html),/.exec(stT)[1]);
  assert.match(stF,/WaferStack_Status_A2417K_\d{8}_\d{6}\.html$/);assert.ok(!stF.startsWith(fixture+'/conder'),'원본 폴더에는 쓰지 않음');
  const stH=await readFile(stF,'utf8');
  assert.ok(stH.startsWith('<!DOCTYPE html>'));
  // 파일만 열기(엔진 없음, 밖 요청 없음): 보기만(고치는 단추 숨김), 같은 판정, 사진 = 관통(사슬 맨 아래 포함), 후보만
  const sp=await browser.newPage({viewport:{width:1440,height:1000}}),spErr=[],spReq=[];
  sp.on('pageerror',e=>spErr.push(e.message));sp.on('console',m=>{if(m.type()==='error')spErr.push(m.text());});sp.on('request',r=>spReq.push(r.url()));
  await sp.addInitScript(()=>{const f=CanvasRenderingContext2D.prototype.drawImage;window.__ph=0;CanvasRenderingContext2D.prototype.drawImage=function(im,...a){if(im instanceof HTMLImageElement)window.__ph++;return f.call(this,im,...a);};});   // 사진 그림 수
  await sp.goto(pathToFileURL(stF).href);
  const sw=sp.locator('.wsf');await sw.locator('#stripFix .qk').first().waitFor();
  assert.equal(await sw.getAttribute('data-step'),'2');assert.match(await sw.getAttribute('class'),/\bro\b/);
  assert.match(await sw.locator('#draftLab').innerText(),/^Status 파일 \(보기만\), /);
  assert.deepEqual(await sw.evaluate(w=>['statBtn','cfgBtn','backBtn','labBtn'].map(id=>getComputedStyle(w.querySelector('#'+id)).display)),['none','none','none','none'],'고치는 단추 숨김');
  assert.ok(await sw.evaluate(w=>[...w.querySelectorAll('[data-pk]')].every(b=>getComputedStyle(b).display==='none')),'[수동 보정], [관통 판정 확인] 숨김');
  assert.match(await sw.locator('#stripFix').innerText(),/수동 보정 필요\s*2개/);assert.match(await sw.locator('#stripJc').innerText(),/관통 판정 확인 필요\s*1개/);
  const phSet=await sp.evaluate(()=>{const S=window.__WSF,r=S.r,want=new Set(),low=Object.fromEntries(r.pairs.map(q=>[q.up,q.lo]));
    for(const [k,R] of Object.entries(r.res))[...R.st].forEach((s,i)=>{if(s==='t'||s==='c'||s==='f'){want.add(k+':'+i);if(R.lo[i]!=null)want.add((R.ll[i]??low[k])+':'+R.lo[i]);}});
    return{want:[...want].sort(),got:Object.keys(S.ph).sort(),all:r.layers.reduce((s,x)=>s+r.res[x.key].st.length,0)};});
  assert.deepEqual(phSet.got,phSet.want,'사진 = 관통(사슬 맨 아래 포함), 수동 보정 전 후보, 관통 판정 확인 필요만');
  assert.ok(phSet.got.length>0&&phSet.got.length<phSet.all,`사진 ${phSet.got.length} / 결함 ${phSet.all}`);
  await sw.locator('.side .tracks li[data-t]').first().click();
  await sp.waitForFunction(()=>window.__ph>0,null,{timeout:15000});   // 오른쪽 칸 사진 = 파일 안 사진
  // Status 파일 사진 새 창 = 앱과 같은 창(소유자 12-11 답), 사진 = 파일 안 사진, 창 모양 = 앱 CSS
  const [sph]=await Promise.all([sp.context().waitForEvent('page'),sw.locator('.side [data-act="win"]').click()]);
  // 관통 양상 = Layer 별 사진을 이어서 한 화면(소유자 12-11 시험판 피드백 6), [한 장씩] = 공통 창
  await sph.locator('.ws-chain-p.now').waitFor();assert.ok(await sph.locator('.ws-chain-p').count()>1,'관통 양상 칸 Layer 2개 이상');
  await sph.waitForFunction(()=>[...document.querySelectorAll('.ws-chain-img img')].length===document.querySelectorAll('.ws-chain-p').length,null,{timeout:15000});
  await sph.locator('.klm-pw-b',{hasText:'한 장씩'}).click();
  await sph.locator('.klm-pw-hd',{hasText:/^RDL4 #\d+ W1/}).waitFor();await sph.locator('.klm-pw-msg').waitFor({state:'detached'});
  assert.equal(await sph.locator('.klm-pw-tb').evaluate(e=>getComputedStyle(e).display),'flex','사진 새 창 CSS');
  await sph.close();
  assert.ok(spReq.every(u=>/^(file|data|blob):/.test(u)),'Status 파일 = 밖 요청 없음(글꼴 파일 없이 글꼴 순서만) '+spReq.filter(u=>!/^(file|data|blob):/.test(u)));
  await shot('2b_status',sp);
  assert.deepEqual(spErr,[]);await sp.close();
  const pickOpen=async(strip,name,kind)=>{await page.locator(`.wsf ${strip} .qk`).filter({hasText:name}).locator(`[data-kind="${kind}"]`).click();await page.locator('.wsf #pkOv:not([hidden])').waitFor();};
  const okOn=()=>page.locator('.wsf #pkOk:not([disabled])').waitFor();
  const blobs=()=>page.waitForFunction(()=>[...document.querySelector('#main').querySelectorAll('*')].some(e=>e.shadowRoot&&[...e.shadowRoot.querySelectorAll('#pkB img')].every(i=>i.src.startsWith('blob:'))),null,{timeout:15000});

  // ⑦ 관통 판정 확인 창(주황): 보정 값 그대로, 판정 경계 결함만, 2개 규칙 없음, 창 = DESIGN.md(모서리 20, 머리 띠 없음, 상태 표, 안내 상자, 가림막 흐림)
  assert.equal(await page.locator('.wsf #stripJc [data-jc1]').innerText(),'모두 첫 번째 사진으로','띠 줄마다 단추');
  await pickOpen('#stripJc','RDL4 ↔ PIDS3','jc');
  // 사진을 다 받은 뒤 창을 엶(소유자 12-11 시험판 피드백 4): 열리면 바로 모든 사진 = 작은 그림(blob)
  assert.ok(await page.locator('.wsf #pkB img').evaluateAll(a=>a.length>0&&a.every(i=>i.src.startsWith('blob:'))),'창 열림 = 사진 다 받음');
  assert.equal(await page.locator('.wsf #pkB .pkmore').count(),0,'기준 사진 5개 이하 = 접기 없음');
  assert.equal(await page.locator('.wsf #pkOv .dlg2').getAttribute('class'),'dlg2 jc');
  assert.equal(await txt('#pkH .kd'),'관통 판정 확인');
  assert.match(await txt('#pkHow'),/보정 값 .+ 그대로[\s\S]*판정 경계\(50 ~ 150 µm\) 결함만/);
  assert.deepEqual(await page.locator('.wsf #pkOv').evaluate(o=>{const d=o.querySelector('.dlg2');return[getComputedStyle(d).borderTopLeftRadius,getComputedStyle(d.querySelector('header')).borderTopWidth,!!o.querySelector('.dhow'),getComputedStyle(o).backdropFilter];}),
    ['20px','0px',true,'blur(2px)'],'창 = DESIGN.md 창');
  assert.equal(await page.locator('.wsf #pkB .pkc').count(),2,'판정 경계 기준 사진 2');
  assert.equal(await page.locator('.wsf #pkB .pkc .dbar').count(),2,'거리 막대');
  await okOn();assert.match(await txt('#pkSum'),/기준 사진 2개: 관통 0, 이 Layer 에서 처음 2\(고르지 않음 2개 포함\) → 확인하면 관통 결함 3개/,'0개도 [확인]');
  await blobs();
  await page.locator('.wsf .pkc[data-k="0"] .tile:has(em.rec)').click();
  await page.locator('.wsf #pkSum').filter({hasText:'확인하면 관통 결함 4개'}).waitFor();
  await shot('3_border');
  await page.locator('.wsf #pkOk').click();
  await page.locator('.wsf #cfOv:not([hidden])').waitFor();
  assert.equal(await txt('#cfH'),'고르지 않은 기준 사진 1개');
  assert.equal(await txt('#cfGo'),'매칭 없음으로 확인');
  await page.locator('.wsf #cfGo').click();
  await toast('RDL4 ↔ PIDS3: 관통 판정 확인, 관통 4개 (Lot 전체)');
  [sf,sj]=await strips();assert.equal(sj,'','주황 띠 없어짐');
  assert.match(await txt('#tvState'),/^자동 보정/,'관통 판정 확인 = 자동 보정 그대로');

  // ⑧ [수동 보정](빨강) + 두 곳 창: 기준 사진 4(같은 결함 2 (10, 5) + 같은 결함이 아닌 매칭 2 (200, −50), (195, −45))
  await pickOpen('#stripFix','PIDS3 ↔ RDL3','fix');
  assert.equal(await page.locator('.wsf #pkOv .dlg2').getAttribute('class'),'dlg2 fix');
  assert.equal(await txt('#pkH .kd'),'수동 보정');
  assert.equal(await page.locator('.wsf #pkB .pkc').count(),4,'기준 사진 4');
  await blobs();
  // 소유자 12-11 둘째 ⑦ 주의 문구, ⑥ 크게 보기 새 창(기준 사진 누름, 아무 사진 두 번 누름), 고름 = 두 창 같이, ← → = 기준 사진
  assert.match(await txt('#pkB .pkwarn'),/정확도를 높이려면[\s\S]*매칭 없음/);
  {const [mw]=await Promise.all([page.waitForEvent('popup'),page.locator('.wsf .pkc[data-k="0"] figure.ref').click()]);
   await mw.locator('.ws-match').waitFor();await mw.locator('.klm-pw-nav b',{hasText:/^1 \/ 4$/}).waitFor();
   assert.equal(await mw.locator('.ws-mc:not(.none)').count(),await page.locator('.wsf .pkc[data-k="0"] .tile:not(.none)').count(),'후보 = 창과 같은 수');
   await mw.locator('.ws-mwarn').filter({hasText:'매칭 없음'}).waitFor();
   await mw.locator('.ws-mc:not(.none)').first().click();await page.locator('.wsf .pkc[data-k="0"].done').waitFor();await mw.locator('.ws-mc.on').waitFor();
   await mw.locator('.ws-mc:not(.none)').first().click();await page.locator('.wsf .pkc[data-k="0"]:not(.done)').waitFor();
   await mw.locator('.ws-match').press('ArrowRight');await mw.locator('.klm-pw-nav b',{hasText:/^2 \/ 4$/}).waitFor();
   await page.locator('.wsf .pkc[data-k="1"] .tile:not(.none)').first().click();await mw.locator('.ws-mc.on').waitFor();
   await page.locator('.wsf .pkc[data-k="1"] .tile:not(.none)').first().click();await mw.locator('.ws-mc.on').waitFor({state:'detached'});
   if(process.env.PARA_WS_SHOTS){await mw.waitForTimeout(600);const c=await page.context().newCDPSession(mw);await writeFile(join(process.env.PARA_WS_SHOTS,'3b_match.png'),Buffer.from((await c.send('Page.captureScreenshot')).data,'base64'));}   // 7b_photo 와 같은 이유로 CDP
   await mw.close();}
  await page.waitForTimeout(800);
  {const [mw]=await Promise.all([page.waitForEvent('popup'),page.locator('.wsf .pkc[data-k="2"] .tile:not(.none) img').first().dblclick()]);
   await mw.locator('.klm-pw-nav b',{hasText:/^3 \/ 4$/}).waitFor();await mw.close();}
  await page.waitForTimeout(800);
  assert.equal(await page.locator('.wsf .pkc.done, .wsf .pkc.no').count(),0,'두 번 누름 = 고른 것 그대로');
  assert.ok(await page.locator('.wsf #pkOk').isDisabled(),'고르기 전 = 잠김');
  const card=(t,not)=>page.locator(`.wsf .pkc${not?':not(.done)':''}`).filter({hasText:`기본 값과 ${t} µm`}).first();
  await card(11).locator('.tile:has(em.rec)').click();
  await page.locator('.wsf #pkSum').filter({hasText:'2개 이상 골라야 확인'}).waitFor();
  await card(206).locator('.tile:has(em.rec)').click();
  await page.locator('.wsf #pkSum').filter({hasText:'고른 매칭이 두 곳, [확인] 때 정함'}).waitFor();
  await okOn();await page.locator('.wsf #pkOk').click();
  // 1 대 1 = 하나만 고를 수 없음(2개 이상) → 매칭 1개 더 고르기 = 안 고른 기준 사진으로
  await page.locator('.wsf #cfOv:not([hidden])').waitFor();
  assert.equal(await txt('#cfH'),'고른 매칭이 두 곳');
  assert.match(await txt('#cfP'),/2곳에 1개씩[\s\S]*한 곳에 1개뿐이라 하나만 고를 수 없음/);
  assert.equal(await txt('#cfBack'),'매칭 1개 더 고르기');assert.equal(await page.locator('.wsf #cfX [data-tie]').count(),0,'1개씩 = 하나 선택 없음');
  assert.equal(await page.locator('.wsf #cfX .tpair').count(),2,'1 대 1 도 고른 매칭 쌍 2개 보임(12-11 둘째 ⑤)');
  await shot('4_tie1');
  await page.locator('.wsf #cfBack').click();
  await page.locator('.wsf #cfOv[hidden]').waitFor({state:'attached'});
  assert.match(await page.locator('.wsf .pkc:has(.tile:focus)').getAttribute('class'),/^pkc$/,'더 고르기 = 안 고른 기준 사진으로');
  await card(11,true).locator('.tile:has(em.rec)').click();
  await card(200).locator('.tile:has(em.rec)').click();
  await page.locator('.wsf #pkSum').filter({hasText:'매칭 4개 고름'}).waitFor();
  await okOn();await page.locator('.wsf #pkOk').click();
  // 2 대 2 = 둘 중 하나 선택(다른 쪽 = 매칭 없음), 더 고를 기준 사진 없음
  await page.locator('.wsf #cfX:not([hidden])').waitFor();
  assert.equal(await page.locator('.wsf #cfX [data-tie]').count(),2);
  assert.equal(await page.locator('.wsf #cfX .tgrp').count(),2);assert.equal(await page.locator('.wsf #cfX .tpair').count(),4,'쪽마다 고른 매칭 쌍 2개씩 = 4쌍(아래, 위 사진)');
  assert.equal(await page.locator('.wsf #cfX .tpair img').count(),8);
  assert.ok(await page.locator('.wsf #cfBack').isDisabled(),'다 고름 = 더 고를 기준 사진 없음');
  assert.equal(await txt('#cfBack'),'더 고를 기준 사진 없음');
  await shot('5_tie2');
  await page.locator('.wsf #cfX [data-tie="0"]').click();
  await toast('PIDS3 ↔ RDL3: 수동 보정, 관통 2개 (Lot 전체)');
  assert.match(await txt('#tvState'),/사람이 고른 매칭 2개로 보정[\s\S]*보정 값 \(10\.0, -5\.0\) µm/,'이 쪽 선택 = 그 매칭 쪽으로 보정');

  // ⑨ 같은 결함 1개(RDL3 ↔ PIDS5): 기준 사진을 다 정하기 전 = 잠김. 모두 매칭 없음 = [관통 없음으로 정하기], 1개 = [매칭 1개로 보정] + Top view 따로 표시
  await page.locator('.wsf #pkOv').waitFor({state:'hidden'});
  await pickOpen('#stripFix','RDL3 ↔ PIDS5','fix');
  assert.equal(await page.locator('.wsf #pkB .pkc').count(),1);
  await page.locator('.wsf #pkSum').filter({hasText:'2개 이상 골라야 확인'}).waitFor();
  assert.ok(await page.locator('.wsf #pkOk').isDisabled(),'기준 사진을 다 정하기 전 = 잠김');
  await page.locator('.wsf .pkc[data-k="0"] .tile.none').click();
  await page.locator('.wsf #pkOk:not([disabled])',{hasText:'관통 없음으로 정하기'}).waitFor();
  await page.locator('.wsf #pkOk').click();
  await toast('RDL3 ↔ PIDS5: 관통 없음, 관통 0개 (Lot 전체)');
  assert.match(await txt('#tvState'),/관통 없음[\s\S]*사람이 사진으로 정함: 모두 매칭 없음/);
  assert.match(await txt('#stripFix'),/모든 Layer 매칭 판정 완료/);
  await page.locator('.wsf #tvState [data-kind="fix"]').click();await page.locator('.wsf #pkOv:not([hidden])').waitFor();
  await page.locator('.wsf .pkc[data-k="0"] .tile:has(em.rec)').click();
  await page.locator('.wsf #pkOk:not([disabled])',{hasText:'매칭 1개로 보정'}).waitFor();
  assert.match(await txt('#pkSum'),/매칭 1개 → 매칭 1개로 보정 \(정확하지 않은 보정\)/);
  await shot('6_one');
  await page.locator('.wsf #pkOk').click();
  await toast('RDL3 ↔ PIDS5: 수동 보정 (매칭 1개), 관통 1개 (Lot 전체)');
  assert.equal(await page.locator('.wsf #tvState .stl.one .stc.one').count(),1,'Top view 띠 = 매칭 1개 표시');
  assert.match(await txt('#tvState'),/매칭 1개, 정확하지 않은 보정/);
  assert.ok(await page.locator('.wsf .side .bars .stc.one').count()>=1,'Layer 리스트 칩 = 수동 보정 (매칭 1개)');
  // YLD 100 Wafer(W2) = PIDS5 자료 있음, 결함 없음(자료 없음 아님)
  await page.locator('.wsf [data-w="1"]').first().click();
  assert.match(await page.locator('.wsf .side .bars li',{hasText:'PIDS5'}).innerText(),/Camtek 리뷰, wafer map만 존재/);
  assert.equal(await page.locator('.wsf .side .bars li.no',{hasText:'PIDS5'}).count(),0,'자료 없음 아님');
  {// 사진 없는 불량 Bin(맵에만 있는 불량 Die) = Top view 개수 + 범례, Layer 별 연결 = 그 Bin
    await page.locator('.wsf .side .bars li',{hasText:'PIDS5'}).click();
    await page.locator('.wsf #topStat',{hasText:'사진 없는 불량 Bin Die 2'}).waitFor();
    assert.ok(await page.locator('.wsf #keyBb').isVisible(),'범례 = 사진 없는 불량 Bin Die');
    await page.locator('.wsf .side .tracks li[data-t]').first().click();
    assert.match(await page.locator('.wsf .side .chain li',{hasText:'PIDS5'}).innerText(),/불량 Bin 011 \(사진 없음\)/);
    await page.locator('.wsf [data-w="0"]').first().click();
    assert.ok(await page.locator('.wsf #keyBb').isHidden(),'불량 Bin 없는 Wafer = 범례 숨김');
  }

  // ⑩ 오른쪽 칸: 길게 관통한 결함 = KLA 리뷰 RDL4 → PIDS5. 위치 = 줄마다 Die, Camtek 기준, KLA 기준, 관통 [?] = 보정한 자리와 거리
  await page.locator('.wsf .side .tracks li[data-t]').first().click();
  assert.match(await txt('.side .say'),/^RDL4 → PIDS5 에서 detect$/);
  assert.match(await txt('.side .badge.ven'),/KLA/);
  assert.match(await page.locator('.wsf .side dl .w2 dd').innerHTML(),/class="pgr"><span class="pl"><b>Die<\/b>.*<span class="pl"><b>Camtek<\/b> 기준.*<span class="pl"><b>KLA<\/b> 기준/,'위치 = 줄마다');
  assert.equal(await page.locator('.wsf .side dl .w2 dd .pgr').evaluate(g=>new Set([...g.children].filter(e=>!e.classList.contains('pl')&&!e.classList.contains('fl')).map(e=>Math.round(e.getBoundingClientRect().left))).size),1,'값 시작 자리 같음(소유자 12-11 시험판 피드백 7)');
  assert.equal(await page.locator('.wsf .side .ltab [data-tl]').count(),4,'관통 Layer 넷');
  await page.locator('.wsf .side .ltab [data-tl="1"]').click();
  await page.locator('.wsf .side [aria-controls="why-j"]').click();
  assert.match(await txt('#why-j'),/보정한 자리와 \d+ µm/,'관통 [?] = 보정한 자리와 거리');
  await shot('7_sel');
  // ⑩-2 사진 새 창 = 앱 KLA, Camtek 공통 창(원래 창 옆, 시안 2224). 오른쪽 칸 = 'Layer 별 연결' 줄 차례(위 = 나중 공정, 소유자 12-11 답), ↓ = 아래 Layer(원래 창도 그 Layer),
  //   결함 없는 줄도 건너뛰지 않고 '사진 없음' + 그 줄 글, Space = ☑(자세히 보기 저장 목록)
  const [phw]=await Promise.all([page.context().waitForEvent('page'),page.locator('.wsf .side [data-act="win"]').click()]);
  await phw.locator('.klm-pw-hd',{hasText:/^PIDS3 #\d+ W1, Die \(\d+, \d+\) .+, 관통, 관통 양상 Layer \d개$/}).waitFor();
  const chainN=await phw.locator('.ws-chain-p').count();
  assert.ok(chainN>1,'관통 양상 = Layer 별 사진 한 화면');assert.match(await phw.locator('.ws-chain-p.now figcaption').innerText(),/^PIDS3 #\d+ Die/);
  assert.match(await phw.locator('.ws-chain-p figcaption').first().innerText(),/처음$/,'맨 아래 Layer 부터');
  await phw.waitForFunction(n=>document.querySelectorAll('.ws-chain-img img').length===n,chainN,{timeout:15000});
  await phw.locator('.klm-pw-b',{hasText:'한 장씩'}).click();
  await phw.locator('.klm-pw-hd',{hasText:/^PIDS3 #\d+ W1, Die \(\d+, \d+\) .+, 관통$/}).waitFor();
  assert.equal(await phw.locator('.klm-pw-nav b').innerText(),'7 / 8','Layer 별 연결 8줄 중 PIDS3');
  await phw.locator('.klm-pw-msg').waitFor({state:'detached'});
  assert.match(await phw.locator('.klm-pw-cap').innerText(),/R_TB500_LIVE_KXT-PIDS3_W1_.+\.jpg/,'사진 이름, 경로');
  if(process.env.PARA_WS_SHOTS){const c=await page.context().newCDPSession(phw);await writeFile(join(process.env.PARA_WS_SHOTS,'7b_photo.png'),Buffer.from((await c.send('Page.captureScreenshot')).data,'base64'));}   // 새 창 글꼴 받기가 시험 브라우저에서 끝나지 않아 page.screenshot 이 기다림
  await phw.keyboard.press('ArrowDown');
  await phw.locator('.klm-pw-hd',{hasText:/^RDL4 #\d+ W1/}).waitFor();
  await page.locator('.wsf .side .ltab [aria-selected="true"]',{hasText:'RDL4'}).waitFor();
  await phw.keyboard.press(' ');await phw.locator('.klm-pw-n',{hasText:'☑ 1개'}).waitFor();
  for(let i=0;i<4;i++)await phw.keyboard.press('ArrowUp');
  await phw.locator('.klm-pw-nav b',{hasText:'4 / 8'}).waitFor();
  assert.match(await phw.locator('.klm-pw-hd').innerText(),/^RDL2 W1$/);assert.match(await phw.locator('.klm-pw-msg').innerText(),/^사진 없음\s*건너뜀$/,'결함 없는 줄 = 사진 없음 + 줄 글');
  for(let i=0;i<4;i++)await phw.keyboard.press('ArrowDown');
  await phw.locator('.klm-pw-hd',{hasText:/^RDL4 /}).waitFor();await phw.keyboard.press(' ');await phw.locator('.klm-pw-n',{hasText:'☑ 0개'}).waitFor();
  await phw.close();
  // ⑪ 스택 새 창: 말풍선 = 관통 Layer 사진, 누르면 그 Layer 결함. 창을 닫으면 원래 자리
  const [pw]=await Promise.all([page.context().waitForEvent('page'),page.locator('.wsf #popBtn').click()]);
  await page.locator('.wsf .pop-ph:not([hidden])').waitFor();
  await pw.locator('body.pop #popBtn',{hasText:'⧉ 원래 창으로'}).waitFor();
  await page.locator('.wsf .side .ltab [data-tl="2"]').click();
  await pw.locator('.co-ch canvas').nth(3).waitFor();
  assert.equal(await pw.locator('.co-ch canvas').count(),4,'말풍선 = 관통 Layer 사진');
  await pw.locator('.co-ch [data-ctl="0"]').click();
  await page.locator('.wsf .side .ltab [aria-selected="true"]',{hasText:'RDL4'}).waitFor();
  await pw.close();
  await page.locator('.wsf #popBtn',{hasText:'⧉ 새 창'}).waitFor();
  assert.ok(await page.locator('.wsf .pop-ph').isHidden(),'새 창을 닫으면 원래 자리');

  assert.ok(await page.locator('.wsf #pitchBan').isHidden(),'반전 Layer 도 실제 pitch 있음 = 디바이스 설정 경고 없음');
  // ⑫ 판정 설정: 바꿈 → 띠 [다시 계산] → [↶ 되돌리기]
  await page.locator('.wsf #cfgBtn').click();await page.locator('.wsf #cf-judge').fill('30');await page.locator('.wsf #cgSave').click();
  await page.locator('.wsf #cfgBan #recalc').click();
  await toast('다시 계산 완료(관통 판정 범위 50 → 30 µm)');
  assert.equal(await txt('#tolBadge'),'관통 판정 범위 30 µm');
  await page.locator('.wsf #cfgBan #undoRecalc').click();
  await toast('되돌리기 완료');
  assert.equal(await txt('#tolBadge'),'관통 판정 범위 50 µm');
  // ⑫-2 판정 설정 [wafer map만 존재 Layer 건너뛰어 비교] = 엔진 skip_map_only(켬 → 다시 계산 → 되돌리기)
  await page.locator('.wsf #cfgBtn').click();await page.locator('.wsf #cf-skip').check();await page.locator('.wsf #cgSave').click();
  assert.match(await txt('#cfgBan'),/wafer map만 존재 Layer 건너뛰어 비교 끔 → 켬/);
  await page.locator('.wsf #cfgBan #recalc').click();
  await toast('다시 계산 완료(wafer map만 존재 Layer 건너뛰어 비교 끔 → 켬)');
  await page.locator('.wsf #cfgBtn').click();assert.ok(await page.locator('.wsf #cf-skip').isChecked(),'엔진 skipMapOnly = 켬');await page.locator('.wsf #cgOv [data-cclose]').first().click();
  await page.locator('.wsf #cfgBan #undoRecalc').click();
  await page.locator('.wsf #cfgBan').waitFor({state:'hidden'});
  // ⑬ 🧪 시험 기록: 사람 판정 → 저장(로컬 시험 폴더)
  await page.locator('.wsf #labBtn').click();
  await page.locator('.wsf #labRows [data-v="맞음"]').first().click();
  assert.equal(await txt('#labN'),'판정 1 / 3');
  await page.locator('.wsf #labSave').click();
  await page.locator('.wsf #labSaved').filter({hasText:'저장:'}).waitFor();
  assert.match(await txt('#labSaved'),/Layer 매칭 3개\), 폴더 /);
  {// 시험 기록 schema 3 = 시안 labRecord 와 같은 꼴(키 차례 그대로, pid, draft_lot 없음) + 엔진이 더한 값(excluded, all, inCand, Q, raw, maps, log)
    const [,name,folder]=(await txt('#labSaved')).match(/^저장: (\S+\.json)\(.*\), 폴더 (.+)$/);
    const rec=JSON.parse(await readFile(join(folder,name),'utf8'));
    assert.deepEqual(Object.keys(rec),['schema','kind','saved_at','app','lot','name','device','cfg','cfg0','fixed','k2c','die','wafers','layers','def_cols','defects','ex_cols','excluded',
      'wstat_cols','wstats','chains','needs','match_cols','pairs','log','raw_cols','guide'],'머리 키 = 시안 차례 + 앱 raw_cols');
    assert.equal(rec.schema,3);assert.equal(rec.device,'TB500');assert.equal(rec.layers.length,8);
    assert.deepEqual(rec.layers.map(l=>l.skip),[false,false,false,false,true,true,true,true]);
    assert.deepEqual(Object.keys(rec.layers[0]),['i','key','skip','folder','path','kind','eq','tool','tools','flip','n','nx','wafers','cum','maps','pitch','pitchHow']);
    assert.deepEqual([rec.layers[0].kind,rec.layers[0].n,rec.layers[0].nx,rec.layers[1].kind],['kla',5,1,'cam_rev']);
    assert.equal(rec.def_cols.at(-1),'raw');assert.ok(!rec.def_cols.includes('pid'));
    assert.ok(rec.defects.every(d=>d.length===rec.def_cols.length),'결함 줄 = def_cols 수');
    const D=d=>Object.fromEntries(rec.def_cols.map((c,k)=>[c,d[k]]));
    assert.equal(rec.defects.length,rec.layers.reduce((s,l)=>s+l.n,0));
    const k1=D(rec.defects[0]);
    assert.deepEqual([k1.layer,k1.raw_eq,k1.raw_x,k1.raw_y,k1.kla_x,k1.kla_y,k1.cam_x,k1.cam_y],[0,'KLA',5000,30000,5000,30000,5086.5,14815],'KLA 결함 좌표 = 장비 값, Camtek = 기본 값으로');
    assert.equal(typeof k1.row,'number');assert.equal(k1.raw[2],5000,'raw = 원래 값(XREL)');
    assert.deepEqual(rec.excluded.map(x=>x.slice(0,2)),[[0,1]],'사진 없는 결함 = RDL4 W2 하나');
    assert.ok(rec.defects.some(d=>D(d).st==='t')&&rec.defects.every(d=>(x=>'tcpan'.includes(x.st)&&(x.st==='c')===(x.ck!=null))(D(d))),'판정 st, c 의 종류 ck');
    const P=rec.pairs[0];
    assert.deepEqual(Object.keys(P),['id','lo','up','loI','upI','loTool','upTool','loFolder','upFolder','map','wafers','st','status','text','need','why','reason','F','G','corr','corrLen','mode','applied','cum','moved',
      'all','inCand','Q','cards','picks','jpicks','drop','count','perWafer','verdict'],'Layer 매칭 키 = 시안 차례');
    assert.equal(P.verdict.v,'맞음');assert.equal(P.verdict.at,rec.saved_at);
    const k=r=>r.slice(0,7).join();   // 같은 매칭 = w, 아래, 위, Die, 차이 (화면 = KLA 기준, 엔진 all = 같은 기준으로 바꿈)
    for(const p of rec.pairs)for(const m of [...(p.F?.members||[]),...(p.G?.members||[])])assert.ok(p.all.some(x=>k(x)===k(m)),`${p.id} 보정 초점 매칭이 all 에 같은 값으로`);
    assert.deepEqual(rec.pairs.map(p=>[p.status,p.moved.n===p.count.t,p.moved.after.med]),[['auto',true,0],['conf',true,0],['one',true,0]],'얼만큼 보정했나 = 관통 매칭, 보정 뒤 차이');
    assert.equal(P.inCand,P.all.filter(x=>x[7]<=rec.cfg.cand).length);
    assert.deepEqual(rec.log.map(x=>x.act).slice(0,1),['읽기']);
    await page.locator('.wsf #labPack').click();
    await page.locator('.wsf #labSaved').filter({hasText:'모음:'}).waitFor();
    const [,zn,zf]=(await txt('#labSaved')).match(/^결과지 \d+개 모음: (\S+\.zip), 폴더 (.+)$/);
    const names=JSON.parse(execFileSync(python,['-c','import json,sys,zipfile;print(json.dumps(zipfile.ZipFile(sys.argv[1]).namelist()))',join(zf,zn)]).toString());
    assert.deepEqual(names.filter(n=>!n.endsWith('.json')),['요약.csv','결함.csv','읽는법.txt'],'모음 zip');
    await shot('10_lab');
  }
  await page.locator('.wsf #labBtn').click();

  // ⑭ 자세히 보기 새 창(KLA 리뷰 RDL4): 💾 저장 = PNG + CSV, ☑ 📊 엑셀, 🗂 사진 zip = 로컬 결과 폴더에만
  const [dw]=await Promise.all([page.context().waitForEvent('page'),page.locator('.wsf #dvBtn').click()]);
  await dw.locator('body.dvpop #dvTw').waitFor();
  assert.equal(await dw.evaluate(()=>document.body.className),'wsf dvpop','자세히 보기 새 창');
  await dw.locator('#dvLayers [data-dl="0"]').click();
  await dw.locator('#dvTitle',{hasText:'RDL4'}).waitFor();
  assert.match(await dw.locator('#dvTh').innerText(),/DEFECTID/,'KLA 열');
  // 자세히 보기 Enter = 사진 새 창, ↑↓ = 보이는 리스트 차례(원래 리스트도 같이)
  await dw.locator('#dvTb tr').first().click();
  const [phd]=await Promise.all([page.context().waitForEvent('page'),dw.locator('#dvTw').press('Enter')]);
  const nDv=await dw.locator('#dvTb tr').count();
  await phd.locator('.klm-pw-nav b',{hasText:`1 / ${nDv}`}).waitFor();
  assert.match(await phd.locator('.klm-pw-hd').innerText(),/^RDL4 #\d+ W\d/);
  await phd.keyboard.press('ArrowDown');await phd.locator('.klm-pw-nav b',{hasText:`2 / ${nDv}`}).waitFor();
  await dw.locator('#dvTb tr.sel').nth(0).waitFor();assert.equal(await dw.locator('#dvTb tr').nth(1).getAttribute('class'),'sel','원래 리스트도 다음 줄');
  await phd.close();
  // 사진 정보: 사진 이름, 사진을 두 번 누르기 = 사진 새 창(따로 있던 [⧉ 새 창] 없앰, 소유자 12-11 시험판 피드백 5)
  assert.equal(await dw.locator('[data-act="win"]').count(),0,'자세히 보기 [⧉ 새 창] 없음');
  await page.waitForTimeout(800);   // 닫힌 창 알기 = 0.4초마다(PopWin)
  const [phn]=await Promise.all([page.context().waitForEvent('page'),dw.locator('.pwn[data-pw]').dblclick()]);
  await phn.locator('.klm-pw-nav b',{hasText:`2 / ${nDv}`}).waitFor();await phn.close();
  const dvSaved=async re=>{const m=dw.locator('#dvMsg').filter({hasText:re});await m.waitFor({timeout:20000});const t=await m.innerText(),f=/폴더 (.+)$/.exec(t)[1];return{t,f,stem:/저장: ([^,]+?)\.(png|xlsx|zip)/.exec(t)[1]};};
  await dw.locator('#dvSave').click();
  let sv=await dvSaved(/저장: .+\.png, .+\.csv \(Defect \d+개\), 폴더 /);
  assert.equal((await readFile(join(sv.f,sv.stem+'.png'))).subarray(1,4).toString(),'PNG');
  assert.match(await readFile(join(sv.f,sv.stem+'.csv'),'utf8'),/^﻿Lot,Wafer,Slot,Layer,자료,DEFECTID/);
  assert.ok(!sv.f.startsWith(fixture+'/conder'),'원본 폴더에는 쓰지 않음');
  await dw.locator('[data-pk="all"]').click();
  await dw.locator('[data-sv="xlsx"]').click();
  sv=await dvSaved(/저장: .+\.xlsx \(Defect \d+개, 사진 \d+장\), 폴더 /);
  const xl=await readFile(join(sv.f,sv.stem+'.xlsx'));assert.equal(xl.subarray(0,2).toString(),'PK');assert.ok(xl.includes('xl/media/image1.jpeg'),'엑셀 = 사진 칸 안');
  await dw.locator('[data-sv="zip"]').click();
  sv=await dvSaved(/저장: .+\.zip \(사진 \d+장, 사진 파일 그대로\), 폴더 /);
  const zp=await readFile(join(sv.f,sv.stem+'.zip'));assert.equal(zp.subarray(0,2).toString(),'PK');assert.ok(/RDL4\/W\d_-?\d+_-?\d+_23_\d+\.jpg/.test(zp.toString('latin1')),'zip = 사진 파일 그대로');
  await shot('8_dv');
  // ⑮ 1 로 가기 = 바꾼 것 있음 → 판정 설정 저장 창 → [저장 안 함] = 연 때(처음) 설정, 새 창 닫힘
  await page.locator('.wsf .proc button[data-go="1"]').click();
  await page.locator('.wsf #cfOv:not([hidden])').waitFor();
  assert.equal(await txt('#cfH'),'판정 설정을 저장할까요?');
  assert.equal(await txt('#cfP'),'Lot A2417K: 수동 보정 2개 Layer 매칭, 관통 판정 확인 1개 Layer 매칭. 저장 안 하면 다음에 처음 설정으로 엽니다.');
  assert.equal(await txt('#cfBack'),'저장 안 함');
  await page.locator('.wsf #cfBack').click();
  await toast('판정 설정을 저장하지 않았습니다. 다음에 처음 설정으로 엽니다.');
  assert.equal(await page.locator('.wsf').getAttribute('data-step'),'1');
  assert.ok(dw.isClosed(),'1 로 가면 자세히 보기 새 창 닫힘');
  // 고친 것 없이 다시 열기 = 다시 읽지 않음, 처음 판정
  await page.locator('.wsf #openStack').click();
  assert.equal(await page.locator('.wsf').getAttribute('data-step'),'2');
  [sf,sj]=await strips();assert.match(sf,/수동 보정 필요\s*2개/);assert.match(sj,/관통 판정 확인 필요\s*1개/);

  // ⑯ 중단 되살리기: 바꾼 채 창이 다시 열림(프로그램이 갑자기 꺼짐) → 탭을 처음 열 때 창 → [불러오기] = 그 Lot 을 다시 읽고 그 판정 설정
  const jcAll=async()=>{await pickOpen('#stripJc','RDL4 ↔ PIDS3','jc');await okOn();await page.locator('.wsf #pkOk').click();
    await page.locator('.wsf #cfGo',{hasText:'매칭 없음으로 확인'}).click();await toast('RDL4 ↔ PIDS3: 관통 판정 확인, 관통 3개 (Lot 전체)');};
  await jcAll();
  const recover=async()=>{await page.reload();await openTab(page);};
  await recover();
  await page.locator('.wsf #cfOv:not([hidden])').waitFor();
  assert.equal(await txt('#cfH'),'중단된 판정 설정이 있습니다');
  assert.match(await txt('#cfP'),/^Lot A2417K, .+: 관통 판정 확인 1개 Layer 매칭\.$/);
  assert.deepEqual([await txt('#cfBack'),await txt('#cfGo')],['버리기','불러오기']);
  await shot('9_recover');
  await page.locator('.wsf #cfGo').click();
  await toast('Wafer 2장, Layer 4개, 결함 16개를 읽었습니다(사진 없는 결함 1개 뺌). 수동 보정 필요 2개.');
  assert.equal(await page.locator('.wsf').getAttribute('data-step'),'2');
  [sf,sj]=await strips();assert.equal(sj,'','불러온 판정 설정 = 관통 판정 확인 끝');
  // [버리기] = 다음에 묻지 않음
  await recover();
  await page.locator('.wsf #cfOv:not([hidden])').waitFor();
  await page.locator('.wsf #cfBack').click();
  await toast('중단된 판정 설정을 버렸습니다.');
  await recover();
  await page.waitForTimeout(1500);
  assert.ok(await page.locator('.wsf #cfOv').isHidden(),'버린 뒤 = 묻지 않음');

  // ⑰ 다시 넣고 열기 = 처음 설정(저장 안 함) → 바꿈 → ← 폴더 고치기 = 판정 설정 저장 창 → [저장]
  await pick(lot);await page.locator('.wsf [data-addroot]').click();
  await toast('이 PC 기억');
  await page.locator('.wsf #openStack').click();
  if(await page.locator('.wsf #ask').isVisible())await page.locator('.wsf #askGo').click();
  await toast(READ);
  // 관통 판정 확인 띠 [모두 첫 번째 사진으로] = 창 없이 기준 사진마다 첫 번째 사진(가까운 순)으로 확인(소유자 12-11 시험판 피드백 2)
  await page.locator('.wsf #stripJc [data-jc1]').click();
  await toast(/^RDL4 ↔ PIDS3: 기준 사진 2개 모두 첫 번째 사진으로 관통 판정 확인, 관통 \d개 \(Lot 전체\)$/);
  [sf,sj]=await strips();assert.equal(sj,'','[모두 첫 번째 사진으로] = 주황 띠 없어짐');
  await page.locator('.wsf #backBtn').click();
  await page.locator('.wsf #cfOv:not([hidden])').waitFor();
  assert.equal(await txt('#cfH'),'판정 설정을 저장할까요?');
  assert.equal(await txt('#cfP'),'Lot A2417K: 관통 판정 확인 1개 Layer 매칭. 저장 안 하면 다음에 처음 설정으로 엽니다.');
  await page.locator('.wsf #cfGo').click();
  await toast('판정 설정을 저장했습니다');
  assert.equal(await page.locator('.wsf').getAttribute('data-step'),'1');
  // 이 PC 기억: 재리뷰 폴더로 다시 읽음 = 저장한 판정 설정을 불러옴. 폴더를 빼고 다시 넣으면 [열기] 때 고른 것 그대로
  await chip('3. RDL3_재리뷰').dblclick();
  await page.locator('.wsf #openStack').click();
  await toast(/Layer 4개, 결함 12개를 읽었습니다.* 저장한 판정 설정을 불러왔습니다\.$/);
  [sf,sj]=await strips();assert.equal(sj,'','저장한 판정 설정 = 관통 판정 확인 끝');
  await page.locator('.wsf #backBtn').click();
  assert.equal(await page.locator('.wsf').getAttribute('data-step'),'1','바꾼 것 없음 = 묻지 않음');
  await page.locator('.wsf #rootsBtn').click();await page.locator('.wsf .menu [data-root]').click();
  await page.locator('.wsf .menu [data-readd]').click();
  await toast('이 PC 기억');
  assert.equal(await used('RDL3'),'3. RDL3_재리뷰','이 PC 기억 = 지난번 고른 폴더');

  assert.equal(await treeHash(lot),before,'원본 Lot 폴더는 바이트, 시각까지 그대로');
  assert.deepEqual(errors,[]);

  // ⑥ Mini 에도 같은 탭
  const mini=await browser.newPage({viewport:{width:1280,height:900}});
  await mini.goto(appUrl+'&e=mini');
  await mini.getByText('로컬 엔진 연결됨',{exact:true}).waitFor();
  await mini.locator('dialog.update-banner').getByRole('button',{name:'나중에'}).click({timeout:15000}).catch(()=>{});
  await mini.getByRole('button',{name:'Wafer Stack',exact:true}).click();
  await mini.locator('.wsf .start h2').waitFor();
  await mini.close();
  assert.equal(stderr,'');
  console.log(JSON.stringify({passed:true}));
}finally{
  lines.close();engine.kill();
  await new Promise(r=>engine.exitCode!==null||engine.signalCode!==null?r():engine.once('exit',r));
  await browser.close();await rm(fixture,{recursive:true,force:true});
}
