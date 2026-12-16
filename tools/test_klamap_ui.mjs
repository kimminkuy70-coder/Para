// KLA › Wafer Map 화면 시험 — 진짜 로컬 서버(webserver.py) + 빌드한 화면(frontend/dist) + 진짜 엔진, 가짜 .001(tests/klarf_fixture.py).
// 흐름: 폴더 → Lot 상자(카세트, 중복, 읽지 못한 파일) → 지도(범례, Notch) → 줄 누르기(더하기 선택, 다시 누르면 해제) → 필터, 검색 → 리스트 ↔ 사진
//   → 읽기 전용 창 → [중복] 비교 창 → 저장(로컬 KLA WaferMap\) → 리뷰 폴더(Notch UP = 미확인) → Mini 에도 같은 탭. 원본 폴더는 끝까지 바이트 그대로.
// 실행: PARA_TEST_NODE_MODULES=/opt/node-tools/node_modules CODEX_PRIMARY_RUNTIME_PYTHON=python3 node tools/test_klamap_ui.mjs
// PARA_KLM_SHOTS=폴더 이면 화면 사진(1440, 1100 폭).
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
const fixture=await mkdtemp(join(tmpdir(),'para-klm-'));
const python=process.env.CODEX_PRIMARY_RUNTIME_PYTHON||'python';
execFileSync(python,[join(root,'tests/desktop_browser_fixture.py'),'init',fixture]);
const src=join(fixture,'kla_src');await mkdir(src);
const fx=JSON.parse(execFileSync(python,[join(root,'tests/klarf_fixture.py'),src]).toString());
async function treeHash(dir){const h=createHash('sha256');const walk=async d=>{for(const e of (await readdir(d,{withFileTypes:true})).sort((a,b)=>a.name<b.name?-1:1)){
  const p=join(d,e.name);if(e.isDirectory())await walk(p);else{const s=await stat(p);h.update(`${relative(dir,p)}|${s.size}|${s.mtimeMs}`);h.update(await readFile(p));}}};await walk(dir);return h.digest('hex');}
let before=await treeHash(src);

const browser=await chromium.launch({headless:true});
const engine=spawn(python,[join(root,'tests/desktop_browser_fixture.py'),'web',fixture],{cwd:root,stdio:['pipe','pipe','pipe']});
const page=await browser.newPage({viewport:{width:1440,height:1000}});
const errors=[];page.on('pageerror',e=>errors.push(e.message));
const lines=createInterface({input:engine.stdout});
let appUrl;const urlReady=new Promise(res=>lines.on('line',line=>{const m=JSON.parse(line);if(m.url){appUrl=m.url;res();}}));
let stderr='';engine.stderr.on('data',d=>stderr+=d);
const shotDir=process.env.PARA_KLM_SHOTS;
async function shot(name){if(!shotDir)return;await mkdir(shotDir,{recursive:true});
  for(const w of [1440,1100]){await page.setViewportSize({width:w,height:1000});await page.waitForTimeout(200);
    await page.screenshot({path:join(shotDir,`${name}_${w}.png`),fullPage:true});}
  await page.setViewportSize({width:1440,height:1000});await page.waitForTimeout(150);}
const counts=()=>page.locator('.wme-counts').innerText();
const txt=async l=>(await l.textContent()).replace(/\s+/g,' ').trim();
const itx=async l=>(await l.innerText()).replace(/\s+/g,' ').trim();
try{
  await Promise.race([urlReady,new Promise((_,rej)=>setTimeout(()=>rej(new Error('web server did not start: '+stderr)),30000))]);
  const origin=new URL(appUrl).origin;
  await page.route('**/*',async route=>{assert.equal(new URL(route.request().url()).origin,origin,'External request must never occur');await route.continue();});
  await page.goto(appUrl);
  await page.getByText('로컬 엔진 연결됨',{exact:true}).waitFor();
  // 실제 리뷰 사진 크기(1808 × 1572, 위 아래 검은 띠)의 가짜 JPEG 로 slot 1 사진을 바꿔 둠(화면 Chromium 으로 만듦 — Pillow 없음)
  {const b64=await page.evaluate(()=>{const c=document.createElement('canvas');c.width=1808;c.height=1572;const g=c.getContext('2d');g.fillStyle='#c96';g.fillRect(0,0,1808,1572);
     g.fillStyle='#000';g.fillRect(0,0,1808,110);g.fillRect(0,1460,1808,112);return c.toDataURL('image/jpeg',.8).split(',')[1];});
   const dir=fx.a.replace(/[\\/][^\\/]+$/,'');for(const n of await readdir(dir))if(n.endsWith('.jpg'))await writeFile(join(dir,n),Buffer.from(b64,'base64'));}
  before=await treeHash(src);   // 사진을 바꾼 뒤를 원본으로(이 뒤로는 프로그램이 원본을 안 바꾸는지 확인)
  await page.locator('dialog.update-banner').getByRole('button',{name:'나중에'}).click({timeout:15000}).catch(()=>{});
  await page.getByRole('button',{name:'KLA',exact:true}).click();
  assert.deepEqual(await page.locator('.navigation button').allInnerTexts(),['자재 찾기','Wafer Map']);
  assert.equal(await page.locator('#main > h1').innerText(),'자재 찾기');
  await page.locator('.navigation').getByRole('button',{name:'Wafer Map',exact:true}).click();
  assert.equal(await page.locator('#main > h1').innerText(),'Wafer Map');

  // ① 폴더
  await page.getByText('하위 폴더의 .001 을 모두 찾습니다.').waitFor();
  await shot('1_folder');
  await page.getByLabel('폴더 경로').fill(fx.org);
  await page.getByRole('button',{name:'Wafer 찾기',exact:true}).click();
  // ①-1 확인 필요 창(폴더를 넣으면 바로): backup 폴더의 알 수 없는 파일 = 폴더 이름이 WaferID 와 다름(D) → 고르면 같은 slot [중복](A) 도 함께 정함
  {const fix=page.getByRole('dialog',{name:'확인 필요'}),pn=fix.locator('.klm-fp'),h4=()=>pn.locator('h4').innerText();
   await fix.waitFor();
   assert.match(await h4(),/폴더 이름이 WaferID 와 다름/);
   assert.equal(await fix.locator('.wme-dlg-h .klm-needtag').innerText(),'1');
   const sib=pn.locator('.klm-sib');
   assert.deepEqual(await sib.locator('label.can .nm').allInnerTexts(),['2026-07-13-11-05_1','backup'],'고를 수 있는 것 = WaferID LOTA-01 이 든 폴더');
   assert.equal(await sib.locator('em',{hasText:'WaferID 존재'}).count(),2);
   assert.equal(await pn.locator('.act button',{hasText:'제외'}).count(),1);
   await shot('0_fix');
   await sib.locator('label.can',{hasText:'2026-07-13-11-05_1'}).click();
   await pn.locator('h4').filter({hasText:'모두 정했습니다'}).waitFor();
   assert.match(await pn.locator('.sum').innerText(),/2026-07-13-11-05_1 사용/);
   // [바꾸기] = 그 문제로 돌아감, [중복] = 지도에 사용할 파일(D 에서 고른 원본 파일이 골라져 있음)
   await pn.locator('.sum>div',{hasText:'[중복]'}).getByRole('button',{name:'바꾸기'}).click();
   assert.match(await h4(),/\[중복\]/);
   assert.equal(await pn.locator('.act button',{hasText:'제외'}).count(),1,'[중복] 에도 제외');
   assert.equal(await pn.getByRole('radiogroup',{name:'지도에 사용할 파일'}).locator('label.on .nm').innerText(),'2026-07-13-11-05_1');
   await fix.locator('.wme-dlg-f').getByRole('button',{name:'닫기'}).click();
   await fix.waitFor({state:'detached'});}
  const rows=page.locator('.klm-rows');await rows.waitFor();

  // ② Lot 상자: slot 25 → 1, 빈 slot = 점선 줄, slot 1 의 둘째 파일 = [중복](새 줄 아님), 처음 = 전체 선택
  assert.equal(await rows.locator('.klm-row').count(),25);
  assert.equal(await rows.locator('.klm-row.empty').count(),23);
  assert.deepEqual(await rows.locator('.klm-row:not(.empty) b').allInnerTexts(),['LOTA-02','LOTA-01']);
  assert.equal(await rows.locator('.klm-dup').count(),1);
  // 가장 넓은 줄(12글자 Wafer ID + [중복] + 사진 수 세 자리)도 줄임표 없이 — 줄을 복제해 재고 바로 뺌
  assert.ok(await rows.evaluate(box=>{const r=box.querySelector('.klm-dup').closest('.klm-row').cloneNode(true);r.querySelector('b').textContent='00RWW180XYA4';
    r.querySelectorAll('.klm-cnt>span').forEach((s,k)=>{s.lastChild.textContent=k?'529':'50';});box.appendChild(r);const b=r.querySelector('b'),ok=b.scrollWidth<=b.clientWidth&&r.scrollWidth<=r.clientWidth;r.remove();return ok;}),'가장 넓은 wafer 줄');
  assert.match(await itx(page.locator('.klm-lot-head')),/^LOTA 원본/);
  assert.match(await itx(page.locator('.klm-lot')),/wafer 2장 defect 5/);
  assert.match(await itx(page.locator('.klm-sum')),/원본 2장 리뷰 0장 알 수 없음 1장 중복 1개/);
  assert.match(await itx(page.locator('.klm-roots')),/불러온 폴더 1개 .* 3장 .*확인한 것 2개/);
  assert.match(await page.locator('.klm-bad summary').innerText(),/읽지 못한 파일 1개/);
  assert.equal(await page.locator('.klm-tools em').innerText(),'2장 선택');
  await page.locator('.wme-title h3').filter({hasText:'Lot LOTA, RDL3 전체, wafer 2장'}).waitFor();
  await page.waitForFunction(()=>/Defect\s*5/.test(document.querySelector('.wme-counts')?.textContent||''));
  assert.match(await counts(),/wafer 2장, Defect 5, 사진 2/);
  // 범례 = 분류 색 점(사진 있는 것) + 사진 없음, 지도 왼쪽 아래 Notch
  assert.deepEqual(await page.locator('.klm-legend li span').allInnerTexts(),['3 Metal Residue','23 Re-passivation Defect','사진 없음']);
  assert.deepEqual(await page.locator('.klm-legend li em').allInnerTexts(),['1','1','3']);
  assert.equal(await page.locator('.klm-tag').innerText(),'Notch ↓\n.001 OrientationMarkLocation DOWN, CoordinatesMirrored NO');
  // 구분(12-02 ①③, 문구 12-03): Slot = 범례가 slot 별(카세트 차례), 범례 줄 누르기 = 진하게(여러 개 겹쳐 고름, 나머지 줄 흐리게), 고른 줄을 다시 누르면 뺌, 기준을 바꾸면 모두 풀림
  {const axis=page.getByRole('radiogroup',{name:'구분 기준'});
   assert.equal(await axis.getByRole('radio',{checked:true}).innerText(),'분류별');
   await axis.getByRole('radio',{name:'Slot별',exact:true}).click();
   assert.equal(await page.locator('.klm-leg-h > b').innerText(),'범례, Slot별');
   assert.deepEqual(await page.locator('.klm-legend li span').allInnerTexts(),['01 LOTA-01']);   // 점이 있는 wafer 만(가짜 자료 defect 5개 = 모두 slot 1)
   assert.deepEqual(await page.locator('.klm-legend li em').allInnerTexts(),['5']);
   await page.locator('.klm-leg-note').filter({hasText:'● 사진 있음, ○ 사진 없음'}).waitFor();
   await axis.getByRole('radio',{name:'분류별',exact:true}).click();
   assert.equal(await page.locator('.klm-leg-note',{hasText:'● 사진 있음'}).count(),0);
   const b1=page.locator('.klm-legend button',{hasText:'3 Metal Residue'});
   const b2=page.locator('.klm-legend button',{hasText:'23 Re-passivation'}),pressed=()=>page.locator('.klm-legend button[aria-pressed="true"] span').allInnerTexts(),dim=()=>page.locator('.klm-legend li.dim').count();
   await b1.click();assert.deepEqual(await pressed(),['3 Metal Residue']);assert.equal(await dim(),2);
   await b2.click();assert.deepEqual(await pressed(),['3 Metal Residue','23 Re-passivation Defect']);assert.equal(await dim(),1);
   await b1.click();assert.deepEqual(await pressed(),['23 Re-passivation Defect']);assert.equal(await dim(),2);
   await b2.click();assert.deepEqual(await pressed(),[]);assert.equal(await dim(),0);
   await b1.click();await axis.getByRole('radio',{name:'채널별',exact:true}).click();await axis.getByRole('radio',{name:'분류별',exact:true}).click();
   assert.equal(await page.locator('.klm-legend li.dim').count(),0,'기준을 바꾸면 강조 풀림');}
  // 지도에 점이 그려졌는지(canvas 가운데 근처 픽셀이 바탕색만이 아님)
  assert.ok(await page.locator('.klm-map canvas').evaluate(c=>{const g=c.getContext('2d'),d=g.getImageData(0,0,c.width,c.height).data;const s=new Set();for(let i=0;i<d.length;i+=4*97)s.add(d[i]+','+d[i+1]+','+d[i+2]);return s.size>4;}),'지도 그림');
  await shot('2_lot');

  // ③ 줄 누르기 = 해제(다시 누르면 더함), 키보드 ↑↓ 이동, Space
  await rows.locator('.klm-row',{hasText:'LOTA-02'}).locator('.sn').click();
  assert.equal(await page.locator('.klm-tools em').innerText(),'1장 선택');
  assert.match(await page.locator('.wme-title h3').innerText(),/^Slot 1, LOTA-01$/);
  await page.locator('.wme-title p').getByRole('button',{name:'DEV_LOTA_LOTA-01.001'}).waitFor();
  await rows.locator('.klm-row',{hasText:'LOTA-02'}).locator('.sn').click();
  assert.equal(await page.locator('.klm-tools em').innerText(),'2장 선택');
  await page.locator('.klm-tools').getByRole('button',{name:'전체 해제'}).click();
  assert.equal(await page.locator('.klm-tools em').innerText(),'0장 선택');
  await page.locator('.klm-empty-map').filter({hasText:'선택한 wafer 없음'}).waitFor();
  assert.equal(await page.locator('.klm-leg').count(),0);
  await rows.locator('.klm-row',{hasText:'LOTA-02'}).focus();
  await page.keyboard.press('ArrowDown');await page.keyboard.press('Space');
  assert.equal(await page.locator('.klm-tools em').innerText(),'1장 선택');
  assert.equal(await rows.locator('.klm-row.on b').innerText(),'LOTA-01');
  await page.locator('.klm-tools').getByRole('button',{name:'전체 선택'}).click();

  // ④ 리스트: slot 큰 것부터, 같은 wafer 는 DEFECTID 순, 사진 O/X, 줄 누르기 = 오른쪽 사진 + 정보, ↑↓ 이동
  const list=page.locator('.klm-dlist');
  await list.locator('tbody tr:not(.sp)').first().waitFor();
  assert.deepEqual(await list.locator('tbody tr:not(.sp) td:nth-child(3)').allInnerTexts(),['1','2','3','4','5']);
  assert.deepEqual(await list.locator('tbody tr:not(.sp) td.klm-ox').allInnerTexts(),['O','O','X','X','X']);
  await list.locator('tbody tr:not(.sp)').nth(1).click();
  await page.locator('.klm-info h4').filter({hasText:'DEFECTID 2'}).waitFor();
  await page.locator('.klm-info .klm-photo img').waitFor();
  await list.press('ArrowDown');
  await page.locator('.klm-info h4').filter({hasText:'DEFECTID 3'}).waitFor();
  assert.match(await page.locator('.klm-info .klm-photo').innerText(),/사진 파일이 폴더에 없음/);
  assert.match(await page.locator('.klm-info dl').innerText(),/LOTA-01_-1_1_23_3\.jpg \(폴더에 없음\)/);
  // 지도 점 누르기 = 그 defect(1번: die 0, 0)
  await shot('3_list');
  // 사진 = 칸 안에 전체(1808 × 1572 가 잘리지 않음), 미리 받아 둔 다음 사진은 '읽는 중' 없이 바로
  await list.locator('tbody tr:not(.sp)').nth(0).click();await page.locator('.klm-info .klm-photo img').waitFor();
  {const r=await page.evaluate(()=>{const b=document.querySelector('.klm-info .klm-photo').getBoundingClientRect(),i=document.querySelector('.klm-info .klm-photo img');const ib=i.getBoundingClientRect();
     const s=Math.min(ib.width/i.naturalWidth,ib.height/i.naturalHeight);return{bh:b.height,iw:ib.width,ih:ib.height,bw:b.width,shown:[i.naturalWidth*s,i.naturalHeight*s]};});
   assert.equal(r.bh,300,'사진 칸 높이');assert.ok(r.iw<=r.bw+1&&r.ih<=r.bh+1,'사진이 칸 밖으로 넘치지 않음 '+JSON.stringify(r));assert.ok(r.shown[1]<=r.bh&&r.shown[0]<=r.bw,'사진 전체가 보임');}
  await page.waitForFunction(()=>true);await page.waitForTimeout(500);   // 다음 사진(2번)을 뒤에서 받을 시간
  await list.press('ArrowDown');await page.locator('.klm-info h4').filter({hasText:'DEFECTID 2'}).waitFor();
  assert.equal(await page.locator('.klm-info .klm-photo img').count(),1,'미리 받은 사진은 바로 보임');
  // 큰 창 = 사진 새 창(하나를 다시 씀): 리스트 차례 n / 줄 수(사진 없는 줄도, 소유자 12-04), ↑ = 앞 사진(처음 창 리스트도 같이 움직임), 창을 닫아도 처음 창 그대로
  {const [pw]=await Promise.all([page.waitForEvent('popup'),page.locator('.klm-info .klm-photo button').click()]);
   await pw.locator('.klm-pw canvas').waitFor();
   await pw.waitForFunction(()=>getComputedStyle(document.body).backgroundColor!=='rgba(0, 0, 0, 0)',null,{timeout:10000});   // 새 창에도 원래 화면 CSS, 토큰(서체는 보지 않음: route 를 건 시험에서는 빈 새 창의 요청이 멈춤, route 없이는 받아짐 12-03 확인)
   const nRow=await page.locator('.klm-dlist tbody tr:not(.sp)').count();
   await pw.locator('.klm-pw-nav b').filter({hasText:`2 / ${nRow}`}).waitFor();
   await pw.locator('.klm-pw-cap b').filter({hasText:'LOTA-01_1_-1_23_2.jpg'}).waitFor();
   await pw.locator('.klm-pw-msg').waitFor({state:'detached'});
   await pw.keyboard.press('ArrowUp');
   await pw.locator('.klm-pw-nav b').filter({hasText:`1 / ${nRow}`}).waitFor();
   await page.locator('.klm-info h4').filter({hasText:'DEFECTID 1'}).waitFor();
   await pw.close();}
  await page.waitForTimeout(600);
  assert.equal(await page.locator('.klm-pwfloat').count(),0,'사진 창을 닫으면 화면 안 창도 없음');
  // [⤢ 전체 보기] = 휠로 확대한 지도를 처음 크기로
  await page.locator('.klm-map').scrollIntoViewIfNeeded();
  {const mb=await page.locator('.klm-map').boundingBox();await page.mouse.move(mb.x+mb.width/2,mb.y+mb.height/2);await page.mouse.wheel(0,-300);}
  await page.locator('.wme-zoom').filter({hasNotText:'1.0×'}).waitFor();
  await page.getByRole('button',{name:'⤢ 전체 보기'}).click();
  assert.equal(await page.locator('.wme-zoom').innerText(),'확대 1.0×');

  // ⑤ 필터: 사진 X 끔 → O 만, 크기 X 최소, 분류 칩, 클러스터, 채널, [필터 지우기], 검색(여러 단어 = 모두 포함, Esc = 지움)
  const flt=page.getByRole('group',{name:'필터'});
  await flt.getByRole('checkbox',{name:'X',exact:true}).first().uncheck();
  assert.match(await counts(),/Defect 2 \/ 5/);
  assert.match(await flt.locator('.note').innerText(),/필터에 맞는 defect 2 \/ 5개/);
  assert.equal(await flt.locator('.klf-n').innerText(),'1');
  await flt.getByRole('button',{name:'필터 지우기'}).click();
  await flt.getByRole('spinbutton',{name:'크기 X (XSIZE) 최소'}).fill('1');
  await page.waitForFunction(()=>/Defect\s*3\s*\/\s*5/.test(document.querySelector('.wme-counts')?.textContent||''));
  assert.deepEqual(await flt.locator('.klf-rng').first().locator('.prs-lo, .prs-hi').allInnerTexts(),['0.33','6']);
  await flt.getByRole('checkbox',{name:'23 Re-passivation Defect'}).uncheck();
  await page.waitForFunction(()=>/Defect\s*1\s*\/\s*5/.test(document.querySelector('.wme-counts')?.textContent||''));
  await flt.getByRole('button',{name:'필터 지우기'}).click();
  await page.waitForFunction(()=>/Defect\s*5,/.test(document.querySelector('.wme-counts')?.textContent||''));
  await flt.locator('.klf-tog').click();
  assert.equal(await flt.locator('.klf-body').isHidden(),true);
  await flt.locator('.klf-tog').click();
  const q=page.getByLabel('Defect 검색');
  await q.fill('LOTA-01 jpg');await q.press('Enter');
  await page.waitForFunction(()=>/Defect\s*2\s*\/\s*5/.test(document.querySelector('.wme-counts')?.textContent||''));
  await q.press('Escape');
  await page.waitForFunction(()=>/Defect\s*5,/.test(document.querySelector('.wme-counts')?.textContent||''));
  assert.equal(await q.inputValue(),'');

  // ⑥ 읽기 전용 창: 파일 이름 = 원문(줄 번호), 읽지 못한 파일 = 이유 + 원문, Esc 닫기
  await page.locator('.klm-bad summary').click();
  await page.locator('.klm-bad').getByRole('button',{name:'LOTA-03.001'}).click();
  const vw=page.getByRole('dialog',{name:'원문 보기'});
  await vw.getByText('KLARF 1.8 는 지원하지 않습니다 (KLARF 1.2 만)').waitFor();
  await vw.getByText('읽기 전용').waitFor();
  assert.equal(await txt(vw.locator('.klm-pre div').first()),'1Record FileRecord');
  const box=await vw.boundingBox(),v=page.viewportSize();
  assert.deepEqual([box.x,box.y,box.width,box.height],[0,0,v.width,v.height],'창 = 화면 전체(카드 안에 갇히지 않음)');
  await page.keyboard.press('Escape');
  await vw.waitFor({state:'detached'});

  // ⑦ [중복] 비교 창: 판정, 차이 표(변수 | A | B | 원문 줄), 원문 나란히, 원문 줄 이동
  await rows.locator('.klm-dup').click();
  const cmp=page.getByRole('dialog',{name:'중복 파일 비교'});
  await cmp.locator('.klm-verdict').waitFor();
  assert.match(await cmp.locator('.klm-verdict').innerText(),/^defect 가 다릅니다: 같음 3, 값 다름 1, A 에만 1, B 에만 0$/);
  const diff=cmp.getByRole('table',{name:'차이'});
  assert.deepEqual((await diff.locator('tbody tr').allInnerTexts()).slice(0,2).map(t=>t.split('\t').slice(0,3)),[['FileTimestamp','07-13-26 11:05:00','07-14-26 09:02:11'],['ResultTimestamp','07-13-26 11:05:00','07-14-26 09:02:11']]);
  const drow=async k=>(await diff.locator('tbody tr').filter({has:page.locator('td:first-child',{hasText:new RegExp('^'+k+'$')})}).innerText()).split('\t').slice(0,3);
  assert.deepEqual(await drow('DEFECTID 2, CLASSNUMBER'),['DEFECTID 2, CLASSNUMBER','23','3']);
  assert.deepEqual(await drow('DEFECTID 2, TiffFileName'),['DEFECTID 2, TiffFileName','LOTA-01_1_-1_23_2.jpg','LOTA-01_1_-1_3_2.jpg']);
  assert.deepEqual(await drow('DEFECTID 5'),['DEFECTID 5','있음','없음']);
  await diff.locator('tbody tr').first().locator('.klm-jump').click();
  await cmp.locator('.klm-raw tr.flash').waitFor();
  assert.ok(await cmp.locator('.klm-raw tr.chg').count()>0);
  await shot('4_compare');
  await cmp.getByRole('button',{name:'닫기'}).last().click();
  await cmp.waitFor({state:'detached'});

  // ⑧ 저장: 로컬 결과 폴더 KLA WaferMap\ 에 PNG + CSV, 필터 적용
  await flt.getByRole('checkbox',{name:'X',exact:true}).first().uncheck();
  await page.getByRole('button',{name:'💾 저장'}).click();
  await page.locator('.wm-saved').filter({hasText:'저장함'}).waitFor();
  // 소유자 12-11 ②: 저장 뒤에도 지도 위 마우스 = 상태 줄에 die 위치(저장 알림은 따로 띠, ✕ 로 닫음)
  {const bx=await page.getByRole('img',{name:'wafer map'}).first().boundingBox();await page.mouse.move(bx.x+bx.width/2,bx.y+bx.height/2);
   await page.locator('.wme-hover').filter({hasText:'die'}).waitFor();assert.equal(await page.locator('.wm-saved').count(),1,'저장 알림은 그대로');}
  const outDir=await (async()=>{const found=[];const walk=async d=>{for(const e of await readdir(d,{withFileTypes:true})){const p=join(d,e.name);if(e.isDirectory()){if(e.name==='KLA WaferMap')found.push(p);else await walk(p);}}};
    await walk(fixture);assert.equal(found.length,1,'KLA WaferMap 폴더');return found[0];})();
  assert.ok(!relative(src,outDir).match(/^[^.]/)||relative(src,outDir).startsWith('..'),'결과 폴더는 원본 밖');
  const out=await readdir(outDir);
  assert.deepEqual(out.sort(),['LOTA_RDL3_wafer2장_defects.csv','LOTA_RDL3_wafer2장_map.png']);
  await flt.getByRole('button',{name:'필터 지우기'}).click();

  // ⑧-2 ☑ 저장: 엑셀(정보 + 사진, 사진 = 화면이 줄인 JPEG 폭 640 이하, [원본 이미지 저장] = 원본 바이트), zip(사진 파일 그대로) — 로컬 KLA WaferMap\ 새 파일
  {const sv=page.getByRole('group',{name:'저장할 defect'});
   await sv.getByRole('button',{name:'전체 선택'}).click();
   const media=f=>JSON.parse(execFileSync(python,['-c',`import sys,json,zipfile;sys.path.insert(0,sys.argv[2]);from param_manager.colorgray import jpeg_size
z=zipfile.ZipFile(sys.argv[1]);print(json.dumps([[n,list(jpeg_size(z.read(n)) or [0,0]),len(z.read(n))] for n in sorted(z.namelist()) if n.startswith('xl/media/') or n.endswith('.jpg')]))`,f,root]).toString());
   const newest=async ext=>{const n=(await readdir(outDir)).filter(x=>x.endsWith(ext)).sort();return join(outDir,n[n.length-1]);};
   const orig=await readFile(join(fx.a.replace(/[\\/][^\\/]+$/,''),'LOTA-01_0_0_3_1.jpg'));
   await sv.getByRole('button',{name:'📊 엑셀 저장'}).click();
   await page.locator('.klm-xmsg').filter({hasText:'저장함'}).waitFor();
   assert.match(await page.locator('.klm-xmsg').innerText(),/defect 5개, 사진 2장 \(줄인 사진\)/);
   const x1=media(await newest('.xlsx'));assert.equal(x1.length,2);assert.ok(x1.every(([,sz,len])=>sz[0]<=640&&sz[0]>0&&len<orig.length),'엑셀 사진 = 줄인 것 '+JSON.stringify(x1));
   assert.match(await newest('.xlsx'),/LOTA_defect5개_\d{8}_\d{6}\.xlsx$/);
   await sv.getByRole('checkbox',{name:'원본 이미지 저장'}).check();
   await sv.getByRole('button',{name:'📊 엑셀 저장'}).click();
   await page.locator('.klm-xmsg').filter({hasText:'(원본)'}).waitFor();
   assert.ok(media(await newest('.xlsx')).every(([,sz,len])=>sz[0]===1808&&len===orig.length),'원본 이미지 저장 = 원본 바이트');
   await sv.getByRole('checkbox',{name:'원본 이미지 저장'}).uncheck();
   await sv.getByRole('button',{name:'🗂 사진 zip 저장'}).click();
   await page.locator('.klm-xmsg').filter({hasText:'원본 파일 그대로'}).waitFor();
   const zp=media(await newest('.zip'));
   assert.deepEqual(zp.map(r=>r[0]),['LOTA_RDL3_S01_LOTA-01/LOTA-01_0_0_3_1.jpg','LOTA_RDL3_S01_LOTA-01/LOTA-01_1_-1_23_2.jpg']);
   assert.ok(zp.every(r=>r[2]===orig.length));
   assert.equal((await readdir(outDir)).filter(n=>/\.tmp|~/.test(n)).length,0,'임시 파일 없음');}

  // ⑨ Lot ⧉ 새 창 = 같은 화면이 그 Lot 만(탭, 업데이트 확인 없음, 같은 엔진 세션)
  {const [solo]=await Promise.all([page.waitForEvent('popup'),page.getByRole('button',{name:/^Lot LOTA 새 창$/}).click()]);
   const se=[];solo.on('pageerror',e=>se.push(e.message));
   await solo.locator('.section-heading .count').filter({hasText:'새 창, Lot LOTA'}).waitFor();
   assert.equal(await solo.locator('.vendor-tabs').count(),0);
   assert.equal(await solo.locator('.klm-roots').filter({hasText:'처음 창에서'}).count(),1);
   assert.equal(await solo.locator('.klm-rows .klm-row:not(.empty)').count(),2);
   assert.match(await solo.title(),/^LOTA - /);
   await solo.close();assert.deepEqual(se,[]);}

  // ⑩ 폴더 더 넣기(+ 폴더 추가 = 고르기 창, 여러 개): 리뷰 폴더 = Notch UP 확인 필요(G) → [Notch 아래로 맞춤] = 지도 태그 '직접 지정'
  await writeFile(join(fixture,'pick_folders.txt'),fx.rev+'\n');
  await page.getByRole('button',{name:'+ 폴더 추가'}).click();
  {const fix=page.getByRole('dialog',{name:'확인 필요'}),pn=fix.locator('.klm-fp');await fix.waitFor();
   assert.match(await pn.locator('h4').innerText(),/Notch/);
   assert.match(await itx(pn),/UP, 1장/);
   await shot('6_notch');
   await pn.locator('.act button',{hasText:'Notch 아래로 맞춤'}).click();
   await pn.locator('h4').filter({hasText:'모두 정했습니다'}).waitFor();
   await fix.locator('.wme-dlg-f').getByRole('button',{name:'닫기'}).click();await fix.waitFor({state:'detached'});}
  assert.equal(await page.locator('.klm-lot').count(),2);
  assert.match(await itx(page.locator('.klm-roots')),/불러온 폴더 2개/);
  const revLot=page.locator('.klm-lot',{has:page.locator('.klm-lot-head',{hasText:'rev'})});
  await page.waitForFunction(()=>/Defect\s*17/.test(document.querySelector('.wme-counts')?.textContent||''));   // 두 Lot 겹쳐 보기 = 5 + 12
  await page.getByRole('checkbox',{name:'Lot LOTA 지도에 보기'}).uncheck();
  await page.waitForFunction(()=>/Defect\s*12/.test(document.querySelector('.wme-counts')?.textContent||''));
  await revLot.locator('.klm-lot-name').click();
  assert.match(await page.locator('.klm-tag').first().innerText(),/직접 지정/);
  assert.match(await page.locator('.klm-tag').first().innerText(),/OrientationMarkLocation UP/);
  assert.ok(await revLot.locator('.klm-row b').first().evaluate(b=>b.scrollWidth<=b.clientWidth),'12글자 Wafer ID 가 다 보임');
  await shot('5_review');
  // 빼기 = 목록에서만(원본 폴더 그대로), 정한 것은 이 PC 에 기억 → 다시 넣어도 확인 필요 창 없음
  await page.getByRole('button',{name:`${fx.rev} 빼기`}).click();
  await page.waitForFunction(()=>document.querySelectorAll('.klm-lot').length===1);
  await page.getByRole('button',{name:'+ 폴더 추가'}).click();
  await page.waitForFunction(()=>document.querySelectorAll('.klm-lot').length===2);
  await page.waitForTimeout(500);
  assert.equal(await page.getByRole('dialog',{name:'확인 필요'}).count(),0,'정한 것 = 기억');

  assert.equal(await treeHash(src),before,'원본 폴더는 바이트, 시각까지 그대로');
  assert.deepEqual(errors,[]);

  // ⑪ Mini 에도 같은 탭
  const mini=await browser.newPage({viewport:{width:1280,height:900}});
  await mini.goto(appUrl+'&e=mini');
  await mini.getByText('로컬 엔진 연결됨',{exact:true}).waitFor();
  await mini.locator('dialog.update-banner').getByRole('button',{name:'나중에'}).click({timeout:15000}).catch(()=>{});
  await mini.getByRole('button',{name:'KLA',exact:true}).click();
  assert.deepEqual(await mini.locator('.navigation button').allInnerTexts(),['자재 찾기','Wafer Map']);
  await mini.locator('.navigation').getByRole('button',{name:'Wafer Map',exact:true}).click();
  await mini.getByRole('button',{name:'Wafer 찾기',exact:true}).waitFor();
  await mini.close();
  assert.equal(stderr,'');
  console.log(JSON.stringify({passed:true}));
}finally{
  lines.close();engine.kill();
  await new Promise(r=>engine.exitCode!==null||engine.signalCode!==null?r():engine.once('exit',r));
  await browser.close();await rm(fixture,{recursive:true,force:true});
}
