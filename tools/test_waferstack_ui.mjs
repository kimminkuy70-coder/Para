// Wafer Stack 화면 시험(시안 겉모습, 계획 8절) — 진짜 로컬 서버(webserver.py) + 빌드한 화면(frontend/dist) + 진짜 엔진, 가짜 Lot 폴더(Camtek 리뷰 사진 이름만).
// 흐름: Lot 폴더 → Layer 마다 폴더(기본 규칙) → [Wafer Stack 열기] → 확인 필요 카드(관통 결함 2개 = 자동 보정 기준 미달) → [?] 이유
//   → 사진 매칭 창(안 고름 알림, 매칭 1개 경고, 2개 = 사진 매칭 보정) → Top view, 사진 리스트, 관통 사슬 → 판정 설정 창 [다시 계산] → Layer 리스트 → [Status 저장](로컬 Wafer Stack\, 사진 = 관통만)
//   → Mini 에도 같은 탭. 원본 Lot 폴더는 끝까지 바이트 그대로.
// 화면 사진: PARA_WS_SHOTS=폴더 = 단계마다 1440 px 스크린샷.
// 실행: PARA_TEST_NODE_MODULES=/opt/node-tools/node_modules CODEX_PRIMARY_RUNTIME_PYTHON=python3 node tools/test_waferstack_ui.mjs
import {createRequire} from 'node:module';
import {mkdtemp, rm, mkdir, readdir, readFile, stat, writeFile, copyFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join, resolve, relative} from 'node:path';
import {spawn, execFileSync} from 'node:child_process';
import {createInterface} from 'node:readline';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';

const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright',{paths:[process.env.PARA_TEST_NODE_MODULES||process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES||process.cwd()]}));
const root=resolve(new URL('..',import.meta.url).pathname);
const fixture=await mkdtemp(join(tmpdir(),'para-ws-'));
const python=process.env.CODEX_PRIMARY_RUNTIME_PYTHON||'python';
execFileSync(python,[join(root,'tests/desktop_browser_fixture.py'),'init',fixture]);

// 가짜 Lot: PIDS3(아래) ↔ RDL3(위), 둘 다 Camtek 리뷰(같은 장비 = 기본 값 0). 같은 결함 2개(W1, W2, 차이 (10, 5)) = 자동 보정 기준(3개) 미달 → 확인 필요.
const lot=join(fixture,'conder','1. TB500.INT1 (KXT)');
const jpeg=Buffer.from(execFileSync(python,['-c','import base64,sys;sys.path.insert(0,sys.argv[1]);import colorgray_fixture as c;print(base64.b64encode(c.COLOR_JPEG).decode())',join(root,'tests')]).toString().trim(),'base64');   // 진짜 작은 JPEG(엑셀 사진 칸 시험)
const photo=(L,w,X,Y,x,y,c)=>join(lot,L,w,`R_TB500_LIVE_KXT-${L.split('. ')[1]}_${w}_${X}_${Y}_${x.toFixed(3)}_${y.toFixed(3)}_${c}.jpg`);
for(const [L,w,X,Y,x,y,c] of [['2. PIDS3','W1',1,1,100,100,'Particle'],['2. PIDS3','W2',2,2,200,200,'Residue'],
  ['3. RDL3','W1',1,1,110,105,'Bump'],['3. RDL3','W2',2,2,210,205,'Bump'],['3. RDL3','W1',3,3,500,500,'New']]){
  await mkdir(join(lot,L,w),{recursive:true});await writeFile(photo(L,w,X,Y,x,y,c),jpeg);}
await mkdir(join(lot,'3. RDL3_재리뷰'));
async function treeHash(dir){const h=createHash('sha256');const walk=async d=>{for(const e of (await readdir(d,{withFileTypes:true})).sort((a,b)=>a.name<b.name?-1:1)){
  const p=join(d,e.name);if(e.isDirectory())await walk(p);else{const s=await stat(p);h.update(`${relative(dir,p)}|${s.size}|${s.mtimeMs}`);h.update(await readFile(p));}}};await walk(dir);return h.digest('hex');}
const before=await treeHash(lot);
async function find(dir,name){for(const e of await readdir(dir,{withFileTypes:true})){const p=join(dir,e.name);
  if(e.isDirectory()){if(e.name===name)return p;const f=await find(p,name);if(f)return f;}}return null;}

const browser=await chromium.launch({headless:true});
const engine=spawn(python,[join(root,'tests/desktop_browser_fixture.py'),'web',fixture],{cwd:root,stdio:['pipe','pipe','pipe']});
const page=await browser.newPage({viewport:{width:1440,height:1000},deviceScaleFactor:process.env.PARA_WS_SHOTS?2:1});
const errors=[];page.on('pageerror',e=>errors.push(e.message));
const lines=createInterface({input:engine.stdout});
let appUrl;const urlReady=new Promise(res=>lines.on('line',line=>{const m=JSON.parse(line);if(m.url){appUrl=m.url;res();}}));
let stderr='';engine.stderr.on('data',d=>stderr+=d);
const shot=async n=>{if(process.env.PARA_WS_SHOTS)await page.screenshot({path:join(process.env.PARA_WS_SHOTS,n+'.png'),fullPage:true});};
const row=async l=>(await l.innerText()).replace(/\s+/g,' ').trim();
try{
  await Promise.race([urlReady,new Promise((_,rej)=>setTimeout(()=>rej(new Error('web server did not start: '+stderr)),30000))]);
  const origin=new URL(appUrl).origin;
  await page.route('**/*',async route=>{assert.equal(new URL(route.request().url()).origin,origin,'External request must never occur');await route.continue();});
  await page.goto(appUrl);
  await page.getByText('로컬 엔진 연결됨',{exact:true}).waitFor();
  await page.locator('dialog.update-banner').getByRole('button',{name:'나중에'}).click({timeout:15000}).catch(()=>{});
  await page.getByRole('button',{name:'Wafer Stack',exact:true}).click();
  assert.equal(await page.locator('#main > h1').innerText(),'Wafer Stack');
  const ws=page.locator('section.ws');

  // ① Lot 폴더 → Layer 마다 폴더(기본 = 1차, 재리뷰 폴더는 고를 수 있음)
  await ws.getByLabel('Lot 폴더').fill(lot);
  await ws.getByRole('button',{name:'열기',exact:true}).click();
  await ws.getByLabel('PIDS3 폴더').waitFor();
  assert.equal(await ws.getByLabel('PIDS3 폴더').inputValue(),'2. PIDS3');
  assert.equal(await ws.getByLabel('RDL3 폴더').inputValue(),'3. RDL3');
  assert.equal(await ws.getByLabel('RDL4 폴더').inputValue(),'');
  assert.match((await ws.getByLabel('RDL3 폴더').locator('option').allInnerTexts()).join('|'),/3\. RDL3_재리뷰 \[재리뷰\]/);

  await shot('1_folders');
  // ② [Wafer Stack 열기] → 확인 필요 카드(관통 결함 2개 = 자동 보정 기준 미달), 작업자 글 + [?] 이유
  await ws.getByRole('button',{name:'Wafer Stack 열기 →',exact:true}).click();
  const qk=ws.locator('.ws-strip .ws-qk');
  await qk.first().waitFor();
  assert.equal(await qk.count(),1);
  assert.match(await row(qk.first()),/^PIDS3 ↔ RDL3 같은 결함 사진 2개 매칭 → 자동 보정 사진 매칭 \(2\) \? 안 하면 2개 = 확인 필요, 관통 수에서 뺌$/);
  await qk.first().getByRole('button',{name:'이유'}).click();
  assert.match(await ws.locator('.ws-why').innerText(),/관통 결함 2개, Wafer 2장 → 자동 보정 기준\(3개, Wafer 2장\) 미달/);
  assert.match(await ws.locator('.ws-actions').innerText(),/확인 필요 2개/);
  assert.match(await row(ws.locator('.ws-lp').first()),/^PIDS3 → RDL3 확인 필요 Cam → Cam, Wafer 2 관통 0, 확인 필요 2 \/ 3$/);

  assert.equal(await ws.getByRole('tab',{name:'Layer 매칭 리스트'}).getAttribute('aria-selected'),'true','확인 필요가 있으면 처음 = Layer 매칭 리스트(Q3)');
  await shot('2_stack');
  // ③ 사진 매칭 창: 안 고름 → 알림, 1개 → 경고(2개 필요), 2개 → 사진 매칭 보정
  await qk.first().getByRole('button',{name:'사진 매칭 (2)'}).click();
  const dlg=page.getByRole('dialog',{name:'사진 매칭'});
  await dlg.locator('figure.ws-photo img').first().waitFor();        // 사진 = 엔진이 Layer 폴더에서 읽어 줌
  const cards=dlg.locator('.ws-card2');
  assert.equal(await cards.count(),2);
  await cards.nth(0).locator('label.ws-cand',{hasText:'추천'}).locator('input').check();
  await shot('3_pick');
  await dlg.getByRole('button',{name:'확인',exact:true}).click();
  await dlg.getByText('고르지 않은 기준 사진 1개 = 매칭 없음 처리').waitFor();
  await dlg.getByRole('button',{name:'매칭 없음으로 확인'}).click();
  await dlg.getByText('매칭 1개 (2개 필요)',{exact:false}).waitFor();
  await dlg.getByRole('button',{name:'돌아가기'}).click();
  await cards.nth(1).locator('label.ws-cand',{hasText:'추천'}).locator('input').check();
  await dlg.getByRole('button',{name:'확인',exact:true}).click();
  await dlg.waitFor({state:'detached'});
  await ws.locator('.ws-lp',{hasText:'사진 매칭 보정'}).waitFor();
  assert.match(await row(ws.locator('.ws-lp').first()),/^PIDS3 → RDL3 사진 매칭 보정 Cam → Cam, Wafer 2, 보정 값 \(10\.0, 5\.0\) µm 관통 2 \/ 3$/);
  assert.equal(await ws.locator('.ws-actions .warn').count(),0,'확인 필요 없음');
  assert.equal(await ws.locator('.ws-strip.done').innerText(),'확인 필요 없음: 모든 Layer 매칭 보정 끝');

  await shot('4_matched');
  // ④ Top view(W1 = Die (1,1), (3,3)) + 사진 리스트, 관통 사슬 2개
  assert.equal(await ws.locator('svg.ws-map rect').count(),2);
  assert.equal(await ws.locator('svg.ws-map circle.ws-pt').count(),2);         // Die 안 결함 점(Die 크기 = Cam 리뷰뿐이라 어림)
  assert.match(await ws.locator('.ws-foot').innerText(),/Die 크기 500 × 500 µm \(어림\)$/);
  assert.match(await row(ws.locator('.ws-stl')),/^사진 매칭 보정 사람이 고른 사진 매칭 2개 보정 값 \(10\.0, 5\.0\) µm/);
  assert.match(await row(ws.locator('.ws-plist')),/관통 Die \(1, 1\) Bump 아래 PIDS3 #1, 사진 매칭으로 고름/);
  await ws.locator('.ws-plist').getByRole('button',{name:/^관통 1$/}).click();
  // 관통 결함 = Layer 탭(아래 PIDS3, 이 RDL3), 탭 = 그 Layer 사진
  const ptabs=ws.locator('.ws-pl li').first().locator('.ws-pitabs [role=tab]');
  assert.deepEqual(await ptabs.allInnerTexts(),['PIDS3 #1','RDL3 #1']);
  assert.equal(await ptabs.nth(1).getAttribute('aria-selected'),'true');
  await ptabs.nth(0).click();
  assert.match(await ws.locator('.ws-pl li .ws-pitab').first().innerText(),/^PIDS3, Die \(1, 1\) Particle$/);
  await ws.locator('.ws-pl li .ws-pitab img').first().waitFor();
  assert.equal(await ws.locator('.ws-pl li').count(),1);
  // 사진 리스트 줄 = 사진 새 창(KLA, Cam 탭과 같은 창)
  const [pop]=await Promise.all([page.waitForEvent('popup'),ws.locator('.ws-pl li > div > b').first().click()]);
  await pop.locator('.klm-pw canvas').waitFor();                          // 엔진이 준 사진
  assert.match(await pop.locator('.klm-pw-nav b').first().innerText(),/^1 \/ 1$/);
  await pop.close();
  // 💾 = 보이는 Top view PNG + 보이는 결함 CSV(같은 이름)
  await ws.getByRole('button',{name:'💾 저장'}).click();
  await page.locator('.toast').filter({hasText:'Top view 저장:'}).waitFor();
  assert.match(await ws.locator('.ws-chains h3').innerText(),/관통 사슬 2개/);
  // 관통 한눈에 보기 = Wafer 마다 작은 맵(모든 Layer 겹침), 누르면 그 Wafer 의 Top view
  assert.equal(await ws.locator('.ws-ovw').count(),2);
  assert.match(await row(ws.locator('.ws-ovleg')),/2개 Layer 관통/);
  assert.match(await row(ws.locator('.ws-ovw').nth(1)),/^W2 관통 1$/);
  await ws.locator('.ws-ovw').nth(1).click();
  assert.equal(await ws.locator('.ws-wnav select').inputValue(),'W2');
  await ws.locator('.ws-ovw').nth(0).click();
  assert.equal(await ws.locator('.ws-wnav select').inputValue(),'W1');

  // ④-1 (2 차) Layer Stack 탭 = 3D → Layer 누르기 = 움직임 10(누른 판이 Top view 로 날아감) → ⧉ 새 창(고른 결함 말풍선) → 🔍 자세히 보기 새 창
  const popShot=async(pg,n)=>{                                            // 새 창 = CDP 로 찍음(Playwright 는 about:blank 창의 글꼴을 끝없이 기다림)
    if(!process.env.PARA_WS_SHOTS)return;
    await pg.waitForTimeout(1200);                                       // 판이 내려앉은 뒤
    const c=await pg.context().newCDPSession(pg);
    await writeFile(join(process.env.PARA_WS_SHOTS,n+'.png'),Buffer.from((await c.send('Page.captureScreenshot',{format:'png'})).data,'base64'));
  };
  await ws.getByRole('tab',{name:'Layer Stack'}).click();
  const stage=ws.locator('.ws-stage');
  await stage.locator('canvas[aria-label="Layer Stack, W1, RDL3"]').waitFor();
  assert.equal(await ws.locator('.ws-main.stk').count(),1,'Stack 탭 = 왼쪽 칸 넓게');
  assert.equal(await ws.getByRole('button',{name:'RDL3 Top view'}).isDisabled(),true,'지금 Layer');
  await ws.getByRole('button',{name:'PIDS3 Top view'}).dispatchEvent('click');   // 판 누르기와 같은 일(화면 밖 단추 = 키보드, 화면 읽기)
  await page.locator('canvas.ws-fly').waitFor({state:'attached'});
  assert.equal(await ws.locator('.ws-mapbox.ws-hide').count(),1,'움직이는 동안 Top view 숨김');
  await page.locator('canvas.ws-fly').waitFor({state:'detached'});
  assert.equal(await ws.locator('.ws-mapbox.ws-hide').count(),0);
  await stage.locator('canvas[aria-label="Layer Stack, W1, PIDS3"]').waitFor();
  await shot('4b_stack');
  const [sw]=await Promise.all([page.waitForEvent('popup'),ws.getByRole('button',{name:'⧉ 새 창'}).click()]);
  sw.on('pageerror',e=>errors.push('stack: '+e.message));
  await sw.locator('.ws-stage canvas').waitFor();
  await ws.getByText('Layer Stack 이 새 창에 있습니다.').waitFor();
  const [pw2]=await Promise.all([page.waitForEvent('popup'),ws.locator('.ws-pl li > div > b').first().click()]);   // 결함 고르기(사진 새 창도 열림)
  await pw2.close();
  await sw.locator('.ws-co-b').waitFor();
  assert.match(await row(sw.locator('.ws-co-b')),/^Defect #1 RDL3 Cam 리뷰 ✕ .*Die \(1, 1\) 분류 Bump 판정 관통 관통 PIDS3 → RDL3, 2개 Layer/);
  await popShot(sw,'4c_stackpop');
  await Promise.all([sw.waitForEvent('close'),sw.getByRole('button',{name:'⧉ 원래 창으로'}).click()]);
  await stage.locator('canvas').waitFor();
  const [dv]=await Promise.all([page.waitForEvent('popup'),ws.getByRole('button',{name:'🔍 자세히 보기'}).click()]);
  dv.on('pageerror',e=>errors.push('detail: '+e.message));
  const dvr=dv.locator('.ws-dv');
  assert.equal(await dvr.locator('h3').innerText(),'PIDS3 자세히 보기');
  await dvr.getByRole('tab',{name:/^RDL3/}).click();                       // 원래 창도 같이 바뀜
  await dvr.locator('h3',{hasText:'RDL3 자세히 보기'}).waitFor();
  await stage.locator('canvas[aria-label="Layer Stack, W1, RDL3"]').waitFor();
  assert.equal(await dvr.locator('tbody tr').count(),2,'W1 의 RDL3 결함 2개');
  assert.deepEqual((await dvr.locator('.ws-dvleg button').allInnerTexts()).map(x=>x.replace(/\s+/g,' ').trim()),['이 Layer 만 1','2개 Layer 관통 1']);
  await dvr.getByRole('radio',{name:'분류별'}).click();
  assert.deepEqual((await dvr.locator('.ws-dvleg button').allInnerTexts()).map(x=>x.replace(/\s+/g,' ').trim()),['Bump 1','New 1']);
  await dvr.getByLabel('결함 찾기').fill('new');
  assert.equal(await dvr.locator('tbody tr').count(),1);
  await dvr.getByLabel('결함 찾기').fill('');
  await dvr.locator('tbody tr').first().click();
  await dvr.locator('.ws-dvinfo h4',{hasText:'Defect #1'}).waitFor();
  await dvr.locator('.ws-dvinfo figure.ws-photo img').waitFor();
  await dv.keyboard.press('ArrowDown');
  await dvr.locator('.ws-dvinfo h4',{hasText:'Defect #2'}).waitFor();
  await dvr.getByLabel('RDL3 #1 저장').check();
  await ws.locator('.ws-save b',{hasText:'☑ 전체 1개'}).waitFor();         // ☑ = 원래 창 결함 표와 같은 저장 목록
  await dvr.getByLabel('RDL3 #1 저장').uncheck();
  await popShot(dv,'4d_detail');
  await dvr.getByRole('button',{name:'💾 저장'}).click();
  await page.locator('.toast').filter({hasText:'자세히 보기 저장:'}).waitFor();
  await Promise.all([dv.waitForEvent('close'),dvr.getByRole('button',{name:'✕ 닫기'}).click()]);

  // ⑤ 판정 설정 창 → 알림 줄 [다시 계산](사람이 고른 사진 매칭은 그대로)
  await ws.getByRole('button',{name:'⚙ 판정 설정'}).click();
  const cfgDlg=page.getByRole('dialog',{name:'판정 설정'});
  await shot('5_cfg');
  await cfgDlg.getByLabel(/관통 판정 범위/).fill('40');
  await cfgDlg.getByRole('button',{name:'저장',exact:true}).click();
  await ws.getByText('판정 설정 바뀜: 관통 판정 범위 50 → 40 µm',{exact:false}).waitFor();
  await shot('6_cfgban');
  await ws.getByRole('button',{name:'다시 계산',exact:true}).click();
  await page.locator('.toast').filter({hasText:'다시 계산: 관통 2 → 2'}).waitFor();
  assert.match(await ws.locator('.ws-actions .ws-badge').innerText(),/관통 판정 범위 40 µm/);

  // ⑥ Layer 리스트 탭(위 = 위 Layer) + 그 Layer 결함 표
  await ws.getByRole('tab',{name:'Layer 리스트'}).click();
  assert.deepEqual((await ws.locator('button.ws-ly').allInnerTexts()).map(x=>x.replace(/\s+/g,' ').trim()),
    ['RDL3 Cam 리뷰 2 / 3','PIDS3 Cam 리뷰 - / 2']);
  await shot('7_layers');
  assert.match(await ws.locator('.ws-defects h4').innerText(),/RDL3 결함 3개/);
  assert.match(await ws.locator('.ws-defects td.ws-conv').first().innerText(),/환산$/,'찍은 장비 아닌 좌표 = 환산');
  // ☑ 결함 → 📊 엑셀 저장(사진 칸 안), [원본 이미지로 저장], 🗂 사진 zip 저장(Q4)
  const xl=ws.getByRole('button',{name:'📊 엑셀 저장'});
  assert.equal(await xl.isDisabled(),true,'☑ 없으면 저장 못 함');
  await ws.getByLabel('RDL3 #1 저장').check();
  await ws.getByLabel('RDL3 #3 저장').check();
  await xl.click();
  await page.locator('.toast').filter({hasText:'엑셀 저장:'}).waitFor();
  const was=await ws.locator('.ws-ban.ok .ws-path').innerText();
  await ws.getByLabel('원본 이미지로 저장').check();
  await xl.click();
  await page.waitForFunction(w=>{const e=document.querySelector('.ws-ban.ok .ws-path');return !!e&&e.textContent!==w;},was);
  await ws.getByRole('button',{name:'🗂 사진 zip 저장'}).click();
  await page.locator('.toast').filter({hasText:'사진 zip 저장:'}).waitFor();

  // ⑥-1 [← 폴더 고치기] → 고친 것 없이 [Wafer Stack 열기] = 다시 읽지 않음(사진 매칭 보정 그대로)
  await ws.getByRole('button',{name:'← 폴더 고치기'}).click();
  assert.match(await row(ws.locator('.ws-frow').filter({has:page.getByLabel('RDL3 폴더')})),/Cam 리뷰, Wafer 2, 결함 3/);
  await ws.getByRole('button',{name:'Wafer Stack 열기 →',exact:true}).click();
  await ws.locator('.ws-strip.done').waitFor();

  // ⑦ Status 저장 = 로컬 Wafer Stack\ HTML, 사진 = 관통 결함만(6E), 덮어쓰기 없음
  await ws.getByRole('button',{name:'Status 저장',exact:true}).click();
  await page.locator('.toast').filter({hasText:'Status 저장:'}).waitFor();
  await ws.getByRole('button',{name:'Status 저장',exact:true}).click();
  await page.locator('.toast').filter({hasText:'_2.html'}).waitFor();
  const out=await find(join(fixture,'local'),'Wafer Stack');
  assert.ok(out,'로컬 결과 폴더 Wafer Stack');
  const all=(await readdir(out)).sort(),files=all.filter(f=>f.endsWith('.html'));
  assert.deepEqual(all.filter(f=>/_TopView\.(png|csv)$/.test(f)),['1. TB500.INT1 (KXT)_RDL3_W1_TopView.csv','1. TB500.INT1 (KXT)_RDL3_W1_TopView.png']);
  assert.ok((await readFile(join(out,'1. TB500.INT1 (KXT)_RDL3_W1_TopView.png'))).subarray(1,4).toString()==='PNG');
  assert.deepEqual(all.filter(f=>/_자세히\.(png|csv)$/.test(f)),['1. TB500.INT1 (KXT)_RDL3_W1_자세히.csv','1. TB500.INT1 (KXT)_RDL3_W1_자세히.png']);
  const dvCsv=(await readFile(join(out,'1. TB500.INT1 (KXT)_RDL3_W1_자세히.csv'),'utf8')).split('\r\n');
  assert.deepEqual([dvCsv[0].slice(0,14),dvCsv.length,dvCsv[1].slice(0,10)],['\uFEFF#,Layer,Wafer',3,'1,RDL3,W1,'],'보이는 결함 2개');
  assert.match(await readFile(join(out,'1. TB500.INT1 (KXT)_RDL3_W1_TopView.csv'),'utf8'),/^\uFEFF#,Layer,Wafer/);
  if(process.env.PARA_WS_SHOTS)await copyFile(join(out,'1. TB500.INT1 (KXT)_RDL3_W1_TopView.png'),join(process.env.PARA_WS_SHOTS,'8_topview_saved.png'));
  const xls=all.filter(f=>/_WaferStack_목록_.*\.xlsx$/.test(f)),zips=all.filter(f=>/_WaferStack_사진_.*\.zip$/.test(f));
  assert.equal(xls.length,2,'엑셀 두 번 = 두 파일');assert.equal(zips.length,1);
  for(const f of xls){const b=(await readFile(join(out,f))).toString('latin1');
    assert.equal((b.match(/xl\/media\/image\d+\.(jpe?g|png)/g)||[]).filter((x,i,a)=>a.indexOf(x)===i).length,2,f+' = ☑ 2개 사진 칸');}
  for(const f of [...xls,...zips])assert.equal((await readFile(join(out,f))).subarray(0,4).toString('hex'),'504b0304');
  const zb=(await readFile(join(out,zips[0]))).toString('latin1');
  assert.ok(zb.includes('RDL3/')&&zb.includes(Buffer.from('목록.csv').toString('latin1')),'zip = Layer 폴더 + 목록.csv');
  assert.deepEqual(files,['1. TB500.INT1 (KXT)_WaferStack_Status.html','1. TB500.INT1 (KXT)_WaferStack_Status_2.html']);
  const html=await readFile(join(out,files[0]),'utf8');
  if(process.env.PARA_WS_SHOTS)await copyFile(join(out,files[0]),join(process.env.PARA_WS_SHOTS,'9_status.html'));
  assert.match(html,/^<!doctype html>/);
  assert.match(html,/Wafer Stack Status: 1\. TB500\.INT1 \(KXT\)/);
  assert.equal((html.match(/<img /g)||[]).length,4,'관통 사슬 2개 x 두 Layer 사진');
  assert.ok(html.includes('R_TB500_LIVE_KXT-RDL3_W1_3_3_500.000_500.000_New.jpg'),'관통 아닌 결함 = 이름만');

  // ⑦-2 시험 기록(개발자 기능만): 판정 + 메모 → JSON, 결과지 모으기 = zip(JSON + 요약.csv + 읽는법.txt), 로컬 Wafer Stack 시험\
  assert.equal(await ws.locator('.ws-lab').count(),0,'개발자 기능 꺼짐 = 시험 기록 없음');
  await page.getByRole('button',{name:'설정',exact:true}).click();
  await page.getByRole('tab',{name:'정보'}).click();
  await page.getByLabel('개발자 기능',{exact:true}).check();
  await page.getByRole('button',{name:'Wafer Stack',exact:true}).click();
  const lab=ws.locator('.ws-lab');
  const lp=lab.getByRole('listitem').first();
  await lp.getByRole('button',{name:'틀림',exact:true}).click();
  await lp.getByRole('textbox').fill('초점 확인');
  await lab.getByRole('button',{name:'🧪 시험 기록 저장'}).click();
  await page.locator('.toast').filter({hasText:'시험 기록 저장:'}).waitFor();
  await lab.getByRole('button',{name:'📦 결과지 모으기'}).click();
  await page.locator('.toast').filter({hasText:'결과지 1개 모음:'}).waitFor();
  const labDir=await find(join(fixture,'local'),'Wafer Stack 시험');
  const lf=(await readdir(labDir)).sort();
  assert.equal(lf.filter(f=>f.endsWith('.json')).length,1);assert.equal(lf.filter(f=>/^결과지모음_.*\.zip$/.test(f)).length,1);assert.ok(lf.includes('읽는법.txt'));
  const rec=JSON.parse(await readFile(join(labDir,lf.find(f=>f.endsWith('.json'))),'utf8'));
  assert.equal(rec.kind,'waferstack_lab');
  assert.ok(rec.pairs.some(p=>p.verdict&&p.verdict.v==='틀림'&&p.verdict.memo==='초점 확인'),'판정 + 메모(칸을 떠나기 전에도 저장)');
  assert.deepEqual([...new Set(rec.log.map(e=>e.act))].includes('사람 판정'),true);
  await page.getByRole('button',{name:'설정',exact:true}).click();
  await page.getByRole('tab',{name:'정보'}).click();
  await page.getByLabel('개발자 기능',{exact:true}).uncheck();
  await page.getByRole('button',{name:'Wafer Stack',exact:true}).click();

  assert.equal(await treeHash(lot),before,'원본 Lot 폴더는 바이트, 시각까지 그대로');
  assert.deepEqual(errors,[]);

  // ⑧ Mini 에도 같은 탭
  const mini=await browser.newPage({viewport:{width:1280,height:900}});
  await mini.goto(appUrl+'&e=mini');
  await mini.getByText('로컬 엔진 연결됨',{exact:true}).waitFor();
  await mini.locator('dialog.update-banner').getByRole('button',{name:'나중에'}).click({timeout:15000}).catch(()=>{});
  await mini.getByRole('button',{name:'Wafer Stack',exact:true}).click();
  await mini.getByLabel('Lot 폴더').waitFor();
  await mini.close();
  assert.equal(stderr,'');
  console.log(JSON.stringify({passed:true}));
}finally{
  lines.close();engine.kill();
  await new Promise(r=>engine.exitCode!==null||engine.signalCode!==null?r():engine.once('exit',r));
  await browser.close();await rm(fixture,{recursive:true,force:true});
}
