// Wafer Stack 시험판 화면 시험 = 최종 시안 시험(tools/test_waferstack_final.mjs) 흐름을 진짜 앱에서(로컬 서버 webserver.py + 빌드한 화면 frontend/dist + 진짜 엔진, 가짜 Lot 폴더).
// 화면 = Shadow DOM 안(Playwright 선택자는 그대로 들어감). 지금(시험판 차례 3, 1 단계) 흐름:
//   처음 = 폴더 없음, 열기 잠김 → 📁 폴더 추가(고르기 창 = 가짜 pick_folder.txt) → '{번호}. {Layer}' 폴더로 Layer 마다 하나, 다른 폴더 = 확인할 것 → [이대로]
//   → 두 번 누르기 = 쓰기, 안 쓰기 → Slot 칸 = 폴더, 호기 메뉴 → 넣은 폴더 목록(빼기, 다시 넣기 = 이 PC 기억) → TB500 캐시 받기 → [Wafer Stack 열기] → 2 단계 → ← 폴더 고치기 → Mini 에도 같은 탭.
//   원본 Lot 폴더는 끝까지 바이트 그대로.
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

const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright',{paths:[process.env.PARA_TEST_NODE_MODULES||process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES||process.cwd()]}));
const root=resolve(new URL('..',import.meta.url).pathname);
const fixture=await mkdtemp(join(tmpdir(),'para-ws-'));
const python=process.env.CODEX_PRIMARY_RUNTIME_PYTHON||'python';
execFileSync(python,[join(root,'tests/desktop_browser_fixture.py'),'init',fixture]);

// 가짜 Lot: PIDS3(아래) ↔ RDL3(위), 둘 다 Camtek 리뷰(사진 이름 = Wafer, Die, Die 안 µm, 분류). 같은 결함 2개(W1, W2, 차이 (10, 5)).
// '3. RDL3_재리뷰' = 같은 Layer 의 둘째 폴더(확인할 것), '★RDL3 예전' = 자동 제외
const lot=join(fixture,'conder','A2417K(KXT)');
const jpeg=Buffer.from(execFileSync(python,['-c','import base64,sys;sys.path.insert(0,sys.argv[1]);import colorgray_fixture as c;print(base64.b64encode(c.COLOR_JPEG).decode())',join(root,'tests')]).toString().trim(),'base64');
const photo=(L,w,X,Y,x,y,c)=>join(lot,L,w,`R_TB500_LIVE_KXT-${L.replace(/^\d+\. |^★/,'').split(/[ _]/)[0]}_${w}_${X}_${Y}_${x.toFixed(3)}_${y.toFixed(3)}_${c}.jpg`);
for(const [L,w,X,Y,x,y,c] of [['2. PIDS3','W1',1,1,100,100,'Particle'],['2. PIDS3','W2',2,2,200,200,'Residue'],
  ['3. RDL3','W1',1,1,110,105,'Bump'],['3. RDL3','W2',2,2,210,205,'Bump'],['3. RDL3','W1',3,3,500,500,'New'],
  ['3. RDL3_재리뷰','W1',1,1,110,105,'Bump'],['★RDL3 예전','W1',1,1,110,105,'Bump']]){
  await mkdir(join(lot,L,w),{recursive:true});await writeFile(photo(L,w,X,Y,x,y,c),jpeg);}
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
const shot=async n=>{if(process.env.PARA_WS_SHOTS)await page.screenshot({path:join(process.env.PARA_WS_SHOTS,n+'.png'),fullPage:true});};
const toast=async t=>{try{await page.locator('.wsf .toast.on').filter({hasText:t}).waitFor({timeout:15000});}catch(e){throw new Error(`알림 '${t}' 없음, 지금 = '${await page.locator('.wsf .toast').innerText()}'`);}};
const chip=n=>page.locator(`.wsf .fc[aria-label^="${n},"]`);
const used=k=>page.locator(`.wsf .r.ly[data-k="${k}"] .fg>.fc.reg .n`).getAttribute('data-full');
try{
  await Promise.race([urlReady,new Promise((_,rej)=>setTimeout(()=>rej(new Error('web server did not start: '+stderr)),30000))]);
  const origin=new URL(appUrl).origin;
  await page.route('**/*',async route=>{assert.equal(new URL(route.request().url()).origin,origin,'External request must never occur');await route.continue();});
  await page.goto(appUrl);
  await page.getByText('로컬 엔진 연결됨',{exact:true}).waitFor();
  await page.locator('dialog.update-banner').getByRole('button',{name:'나중에'}).click({timeout:15000}).catch(()=>{});
  await page.getByRole('button',{name:'Wafer Stack',exact:true}).click();
  assert.equal(await page.locator('#main > h1').innerText(),'Wafer Stack');

  // ① 처음 = 폴더 없음, 열기 잠김
  await page.locator('.wsf .start h2').waitFor();
  assert.ok(await page.locator('.wsf #openStack').isDisabled(),'처음 = 폴더 없음, 열기 잠김');
  assert.equal(await page.locator('.wsf #lotTxt').innerText(),'Lot 아직 없음 (폴더를 넣으면 찾음)');
  await shot('0_start');

  // ② 📁 폴더 추가 = Lot 폴더 → Layer 마다 번호 폴더 하나, ★ = 자동 제외, 같은 Layer 둘째 폴더 = 확인할 것
  await pick(lot);
  await page.locator('.wsf [data-addroot]').click();
  await toast('결과 폴더 4개를 찾아');
  assert.equal(await used('PIDS3'),'2. PIDS3');
  assert.equal(await used('RDL3'),'3. RDL3','번호 폴더 = 자동');
  assert.match(await chip('★RDL3 예전').getAttribute('class'),/\bx\b/,'★ = 자동 제외');
  assert.equal(await page.locator('.wsf .zone.ex .fc').count(),1);
  assert.equal(await page.locator('.wsf #need').innerText(),'확인할 것 1개');
  assert.equal(await page.locator('.wsf #lotTxt').innerText(),'Lot A2417K, Wafer 2장');
  assert.equal(await page.locator('.wsf #rootsTxt').innerText(),'넣은 폴더 1개, 결과 폴더 4개');
  assert.equal(await page.locator('.wsf .r.ly[data-k="RDL3"] .stt').innerText().then(t=>t.split('\n')[0]),'확인 필요');
  await shot('1_folders');
  // 마우스 정보 창 = 경로(근거 표시), 종류, 결함 수
  await chip('3. RDL3').hover();await page.locator('.wsf #ftip.on').waitFor();
  assert.match(await page.locator('.wsf #ftip .why').innerText(),/근거: 폴더 이름 RDL3 = RDL3/);
  assert.match(await page.locator('.wsf #ftip .meta').innerText(),/Camtek[\s\S]*리뷰 결과[\s\S]*Wafer 2[\s\S]*사진 3/);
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

  // ③ 넣은 폴더 목록: 빼기 → 처음, 다시 넣기 = 같은 폴더(이 PC 기억은 [열기] 때 남김)
  await page.locator('.wsf #rootsBtn').click();
  assert.match(await page.locator('.wsf .menu .roots').innerText(),/Lot 폴더 \(Conder Scan 밖\), 결과 폴더 4, 호기 조회 안 함/);
  await page.locator('.wsf .menu [data-root]').click();
  await page.locator('.wsf .start h2').waitFor();
  await page.locator('.wsf .menu [data-readd]').click();
  await toast('결과 폴더 4개를 찾아');

  // ④ TB500 캐시 받기(머리 줄) = TB500 조회와 같은 요청 → 알림
  await page.locator('.wsf #cacheBtn').click();
  await toast(/Camtek: .* \/ KLA: /);

  // ⑤ [Wafer Stack 열기](확인 끝 = 바로) → 2 단계
  assert.equal(await page.locator('.wsf #need').innerText(),'✓ 확인 끝','폴더를 빼고 다시 넣어도 화면에서 정한 것 그대로');
  await page.locator('.wsf #openStack').click();
  await toast('Layer 2개, 결함 5개를 읽었습니다');
  assert.equal(await page.locator('.wsf').getAttribute('data-step'),'2');
  assert.equal(await page.locator('.wsf #lotTxt').innerText(),'Lot A2417K, Device TB500');
  await shot('2_stack');
  // ⑥ 2 단계 = 시안 판정 화면(엔진 판정): 같은 결함 2개 = 보정 못 함 → 위 띠 수동 보정 필요
  const txt=s=>page.locator('.wsf '+s).innerText();
  assert.match(await txt('#stripFix'),/수동 보정 필요\s*1개[\s\S]*PIDS3 ↔ RDL3[\s\S]*보정 못 함/);
  assert.match(await txt('#tvState'),/수동 보정 필요/,'Top view = 자료 있는 맨 위 Layer(RDL3)');
  // 사진 매칭 창: 기준 사진 2, 사진 = 엔진 ws_photo(빈 그림 → 사진 파일)
  await page.locator('.wsf #stripFix [data-kind="fix"]').click();
  await page.locator('.wsf #pkOv:not([hidden])').waitFor();
  assert.equal(await page.locator('.wsf #pkB .pkc').count(),2,'기준 사진 2');
  await page.waitForFunction(()=>[...document.querySelector('#main').querySelectorAll('*')].some(e=>e.shadowRoot&&[...e.shadowRoot.querySelectorAll('#pkB img')].every(i=>i.src.startsWith('blob:'))),null,{timeout:15000});
  assert.ok(await page.locator('.wsf #pkOk').isDisabled(),'고르기 전 = 잠김');
  await page.locator('.wsf .pkc[data-k="0"] .tile:has(em.rec)').click();
  await page.locator('.wsf #pkSum').filter({hasText:'2개 이상 골라야 확인'}).waitFor();
  await page.locator('.wsf .pkc[data-k="1"] .tile:has(em.rec)').click();
  await page.locator('.wsf #pkOk:not([disabled])').waitFor();
  assert.match(await txt('#pkSum'),/매칭 2개 고름[\s\S]*확인하면 관통 결함 2개/);
  await shot('3_pick');
  await page.locator('.wsf #pkOk').click();
  await toast('PIDS3 ↔ RDL3: 수동 보정, 관통 2개');
  assert.match(await txt('#stripFix'),/모든 Layer 매칭 판정 완료/);
  // 판정 설정: 바꿈 → 띠 [다시 계산] → [↶ 되돌리기]
  await page.locator('.wsf #cfgBtn').click();await page.locator('.wsf #cf-judge').fill('30');await page.locator('.wsf #cgSave').click();
  await page.locator('.wsf #cfgBan #recalc').click();
  await toast('다시 계산 완료(관통 판정 범위 50 → 30 µm)');
  assert.equal(await txt('#tolBadge'),'관통 판정 범위 30 µm');
  await page.locator('.wsf #cfgBan #undoRecalc').click();
  await toast('되돌리기 완료');
  assert.equal(await txt('#tolBadge'),'관통 판정 범위 50 µm');
  // 🧪 시험 기록: 사람 판정 → 저장(로컬 시험 폴더)
  await page.locator('.wsf #labBtn').click();
  await page.locator('.wsf #labRows [data-v="맞음"]').click();
  assert.equal(await txt('#labN'),'판정 1 / 1');
  await page.locator('.wsf #labSave').click();
  await page.locator('.wsf #labSaved').filter({hasText:'저장:'}).waitFor();
  assert.match(await txt('#labSaved'),/Layer 매칭 1개\), 폴더 /);
  await page.locator('.wsf #labBtn').click();
  // ← 폴더 고치기 = 바꾼 것(수동 보정)이 있으면 판정 설정 저장 창(소유자 12-11 답 4) → [저장]
  await page.locator('.wsf #backBtn').click();
  await page.locator('.wsf #cfOv:not([hidden])').waitFor();
  assert.equal(await txt('#cfH'),'판정 설정을 저장할까요?');
  assert.match(await txt('#cfP'),/^Lot A2417K: .+\. 저장 안 하면 다음에 처음 설정으로 엽니다\.$/);
  assert.equal(await txt('#cfBack'),'저장 안 함');
  await page.locator('.wsf #cfGo').click();
  await toast('판정 설정을 저장했습니다');
  // 1 단계 그대로, 고친 것 없이 다시 열기 = 다시 읽지 않음
  assert.equal(await page.locator('.wsf').getAttribute('data-step'),'1');
  assert.equal(await used('RDL3'),'3. RDL3');
  await page.locator('.wsf #openStack').click();
  assert.equal(await page.locator('.wsf').getAttribute('data-step'),'2');
  // 이 PC 기억: 폴더를 빼고 다시 넣으면 [열기] 때 고른 것 그대로(재리뷰 폴더를 쓴 상태로 열어 기억)
  await page.locator('.wsf #backBtn').click();
  await chip('3. RDL3_재리뷰').dblclick();
  await page.locator('.wsf #openStack').click();
  await toast('Layer 2개, 결함 3개를 읽었습니다');
  await page.locator('.wsf #backBtn').click();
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
