// Wafer Stack 화면 시험(기능만, 디자인 없음) — 진짜 로컬 서버(webserver.py) + 빌드한 화면(frontend/dist) + 진짜 엔진, 가짜 Lot 폴더(Camtek 리뷰 사진 이름만).
// 흐름: Lot 폴더 → Layer 마다 폴더(기본 규칙) → [읽기] → Layer 매칭 '확인 필요'(관통 결함 2개 = 자동 보정 기준 미달) → [?] 이유
//   → 사진 매칭 창(안 고름 알림, 매칭 1개 경고, 2개 = 사진 매칭 보정) → 관통 사슬 → 판정 설정 [다시 계산] → [Status 저장](로컬 Wafer Stack\, 사진 = 관통만)
//   → Mini 에도 같은 탭. 원본 Lot 폴더는 끝까지 바이트 그대로.
// 실행: PARA_TEST_NODE_MODULES=/opt/node-tools/node_modules CODEX_PRIMARY_RUNTIME_PYTHON=python3 node tools/test_waferstack_ui.mjs
import {createRequire} from 'node:module';
import {mkdtemp, rm, mkdir, readdir, readFile, stat, writeFile} from 'node:fs/promises';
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
const photo=(L,w,X,Y,x,y,c)=>join(lot,L,w,`R_TB500_LIVE_KXT-${L.split('. ')[1]}_${w}_${X}_${Y}_${x.toFixed(3)}_${y.toFixed(3)}_${c}.jpg`);
for(const [L,w,X,Y,x,y,c] of [['2. PIDS3','W1',1,1,100,100,'Particle'],['2. PIDS3','W2',2,2,200,200,'Residue'],
  ['3. RDL3','W1',1,1,110,105,'Bump'],['3. RDL3','W2',2,2,210,205,'Bump'],['3. RDL3','W1',3,3,500,500,'New']]){
  await mkdir(join(lot,L,w),{recursive:true});await writeFile(photo(L,w,X,Y,x,y,c),'jpg '+c);}
await mkdir(join(lot,'3. RDL3_재리뷰'));
async function treeHash(dir){const h=createHash('sha256');const walk=async d=>{for(const e of (await readdir(d,{withFileTypes:true})).sort((a,b)=>a.name<b.name?-1:1)){
  const p=join(d,e.name);if(e.isDirectory())await walk(p);else{const s=await stat(p);h.update(`${relative(dir,p)}|${s.size}|${s.mtimeMs}`);h.update(await readFile(p));}}};await walk(dir);return h.digest('hex');}
const before=await treeHash(lot);
async function find(dir,name){for(const e of await readdir(dir,{withFileTypes:true})){const p=join(dir,e.name);
  if(e.isDirectory()){if(e.name===name)return p;const f=await find(p,name);if(f)return f;}}return null;}

const browser=await chromium.launch({headless:true});
const engine=spawn(python,[join(root,'tests/desktop_browser_fixture.py'),'web',fixture],{cwd:root,stdio:['pipe','pipe','pipe']});
const page=await browser.newPage({viewport:{width:1440,height:1000}});
const errors=[];page.on('pageerror',e=>errors.push(e.message));
const lines=createInterface({input:engine.stdout});
let appUrl;const urlReady=new Promise(res=>lines.on('line',line=>{const m=JSON.parse(line);if(m.url){appUrl=m.url;res();}}));
let stderr='';engine.stderr.on('data',d=>stderr+=d);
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

  // ② 읽기 → Layer 매칭 = 확인 필요(관통 결함 2개), 작업자 글 + [?] 이유
  await ws.getByRole('button',{name:'읽기',exact:true}).click();
  const pr=ws.locator('table.ws-pairs tbody tr');
  await pr.first().waitFor();
  assert.match(await row(pr.first()),/^PIDS3 → RDL3 Cam → Cam 2 확인 필요 같은 결함 사진 2개 매칭 → 자동 보정 ?\[\?\] - 0 2 1 사진 매칭 \(2\)$/);
  await pr.first().getByRole('button',{name:'[?]'}).click();
  assert.match(await ws.locator('.ws-why').innerText(),/관통 결함 2개, Wafer 2장 → 자동 보정 기준\(3개, Wafer 2장\) 미달/);
  assert.match(await ws.locator('.ws-actions').innerText(),/확인 필요 2개/);

  // ③ 사진 매칭 창: 안 고름 → 알림, 1개 → 경고(2개 필요), 2개 → 사진 매칭 보정
  await pr.first().getByRole('button',{name:'사진 매칭 (2)'}).click();
  const dlg=page.getByRole('dialog',{name:'사진 매칭'});
  await dlg.locator('figure.ws-photo img').first().waitFor();        // 사진 = 엔진이 Layer 폴더에서 읽어 줌
  assert.equal(await dlg.locator('.ws-card').count(),2);
  const cards=dlg.locator('.ws-card');
  await cards.nth(0).locator('label.ws-cand',{hasText:'추천'}).locator('input').check();
  await dlg.getByRole('button',{name:'확인',exact:true}).click();
  await dlg.getByText('고르지 않은 기준 사진 1개 = 매칭 없음 처리').waitFor();
  await dlg.getByRole('button',{name:'매칭 없음으로 확인'}).click();
  await dlg.getByText('매칭 1개 (2개 필요)',{exact:false}).waitFor();
  await dlg.getByRole('button',{name:'돌아가기'}).click();
  await cards.nth(1).locator('label.ws-cand',{hasText:'추천'}).locator('input').check();
  await dlg.getByRole('button',{name:'확인',exact:true}).click();
  await dlg.waitFor({state:'detached'});
  await ws.locator('table.ws-pairs tbody tr',{hasText:'사진 매칭 보정'}).waitFor();
  assert.match(await row(pr.first()),/^PIDS3 → RDL3 Cam → Cam 2 사진 매칭 보정 \(10\.0, 5\.0\) 2 1$/);
  assert.equal(await ws.locator('.ws-actions .warn').count(),0,'확인 필요 없음');

  // ④ 지도 + 결함 표, 관통 사슬 2개
  assert.equal(await ws.locator('svg.ws-map rect').count(),2);          // W1 = Die (1,1), (3,3)
  assert.match((await ws.locator('.ws-pair table tbody').innerText()).replace(/\s+/g,' '),/관통 PIDS3 #1 Die \(1, 1\) Particle/);
  assert.match(await ws.locator('.ws-chains h3').innerText(),/관통 사슬 2개/);

  // ⑤ 판정 설정 [다시 계산](사람이 고른 사진 매칭은 그대로)
  await ws.getByLabel(/관통 판정 범위/).fill('40');
  await ws.getByRole('button',{name:'다시 계산',exact:true}).click();
  await page.locator('.toast').filter({hasText:'다시 계산: 관통 2 → 2'}).waitFor();

  // ⑥ Layer 리스트 탭
  await ws.getByRole('tab',{name:'Layer 리스트'}).click();
  assert.deepEqual((await ws.locator('table.ws-layers tbody tr').allInnerTexts()).map(x=>x.replace(/\s+/g,' ').trim()),
    ['PIDS3 Cam 리뷰 2. PIDS3 Cam 2 2 0 0','RDL3 Cam 리뷰 3. RDL3 Cam 2 3 2 0']);

  // ⑦ Status 저장 = 로컬 Wafer Stack\ HTML, 사진 = 관통 결함만(6E), 덮어쓰기 없음
  await ws.getByRole('button',{name:'Status 저장',exact:true}).click();
  await page.locator('.toast').filter({hasText:'Status 저장:'}).waitFor();
  await ws.getByRole('button',{name:'Status 저장',exact:true}).click();
  await page.locator('.toast').filter({hasText:'_2.html'}).waitFor();
  const out=await find(join(fixture,'local'),'Wafer Stack');
  assert.ok(out,'로컬 결과 폴더 Wafer Stack');
  const files=(await readdir(out)).sort();
  assert.deepEqual(files,['1. TB500.INT1 (KXT)_WaferStack_Status.html','1. TB500.INT1 (KXT)_WaferStack_Status_2.html']);
  const html=await readFile(join(out,files[0]),'utf8');
  assert.match(html,/^<!doctype html>/);
  assert.match(html,/Wafer Stack Status: 1\. TB500\.INT1 \(KXT\)/);
  assert.equal((html.match(/<img /g)||[]).length,4,'관통 사슬 2개 x 두 Layer 사진');
  assert.ok(html.includes('R_TB500_LIVE_KXT-RDL3_W1_3_3_500.000_500.000_New.jpg'),'관통 아닌 결함 = 이름만');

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
