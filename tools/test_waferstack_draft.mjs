// Wafer Stack 전체 과정 시안(docs/design/WaferStack_전체과정_시안.html) 시험. 시안 전용(앱 코드 아님), 가짜 자료로 처음부터 끝까지 눌러 봄.
// 흐름: 1 폴더 불러오기(폴더 넣기 → 묶음, Slot 칸 마우스 = 그 Layer 묶음 강조) → 확인 창 → 여는 중 → 2 Wafer Stack(Top view 여는 움직임 5~10)
//   → 자세히 보기 새 창(값 범위 막대, 관통별, ☑ 저장 목록 → 엑셀, zip, 💾 PNG + CSV, 원래 창 따라감, 닫기, 창이 막히면 화면 위) → Layer Stack 새 창 말풍선 → 1 로 가면 새 창 닫힘.
// 실행: PARA_TEST_NODE_MODULES=/opt/node-tools/node_modules node tools/test_waferstack_draft.mjs   (PARA_WS_SHOTS=폴더 이면 화면 사진)
import {createRequire} from 'node:module';
import {mkdtemp, readFile, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';

const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright',{paths:[process.env.PARA_TEST_NODE_MODULES||process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES||process.cwd()]}));
const root=resolve(new URL('..',import.meta.url).pathname),out=await mkdtemp(join(tmpdir(),'para-ws-')),shots=process.env.PARA_WS_SHOTS;
const URL_=pathToFileURL(join(root,'docs/design/WaferStack_전체과정_시안.html')).href;
const browser=await chromium.launch();const ctx=await browser.newContext({viewport:{width:1440,height:900},acceptDownloads:true});
const errs=[];const hook=g=>{g.on('pageerror',e=>errs.push(e.message));g.on('console',m=>{if(m.type()==='error')errs.push(m.text());});};ctx.on('page',hook);
const MOTIONS_DUR={5:700,6:760,7:840,8:860,9:880,10:1050};   // 시안 MOTIONS 의 dur 과 같게
const shot=async(g,n)=>{if(shots)await g.screenshot({path:join(shots,n+'.png')});};
const p=await ctx.newPage();
try{
  // 1 단계: 처음 = 폴더 없음, 폴더 넣기
  await p.goto(URL_);await p.waitForTimeout(400);
  assert.ok(await p.isDisabled('#openStack'),'처음 = 폴더 없음, 열기 잠김');
  await p.click('[data-add="r1"]');await p.waitForTimeout(1100);
  for(let i=0;i<3;i++){await p.click('#rootsBtn');await p.click('[data-addroot]');await p.waitForTimeout(1200);}
  // Slot 칸 마우스 = Layer 마다 그 Slot 묶음 하나, 마우스를 올린 Layer 묶음만 더 강조(.me)
  await p.locator('.r.ly[data-k="RDL2"] .cel[data-s="7"]').hover();await p.waitForTimeout(200);
  const hv=await p.evaluate(()=>({me:[...document.querySelectorAll('.bx.use.me')].map(x=>x.closest('.r.ly').dataset.k),use:document.querySelectorAll('.bx.use').length,
    rdl2:info('RDL2').cov[6].b&&[info('RDL2').cov[6].b.s?.id,info('RDL2').cov[6].b.r?.id].join(',')}));
  assert.deepEqual(hv.me,['RDL2'],'마우스를 올린 Layer 묶음만 강조');assert.equal(hv.use,8,'Layer 마다 묶음 하나');assert.equal(hv.rdl2,'c6,v6','RDL2 Slot 07 = 가장 나중 묶음');
  await shot(p,'1_hover');
  // 확인 창 → 여는 중 → 2 단계
  await p.click('#openStack');assert.ok(!(await p.isHidden('#ask')),'확인할 것 남음 = 확인 창');
  await p.click('#askGo');await p.waitForTimeout(2900);
  assert.equal(await p.evaluate(()=>document.body.dataset.step),'2','2 Wafer Stack');
  assert.equal(await p.evaluate(()=>LOT.wafers.find(w=>w.slot===7).layers[LAYERS.indexOf('RDL2')].units.join(',')),'c6,v6','Stack 자료 = 1 단계 묶음');
  assert.equal(await p.evaluate(()=>MOTION),10,'처음 움직임 = 10(6 + 9, 소유자 12-06)');
  // Top view 여는 움직임 5~10(5~9 = 모션 쇼릴에서 가져옴, 10 = 6 + 9): 도는 동안 날아가는 캔버스가 보이고, 끝나면 사라지고 Top view = 누른 Layer
  for(const m of [5,6,7,8,9,10]){
    await p.evaluate(m=>{setMotion(m,false);setLayer(layer===0?1:0,true,'stack');},m);await p.waitForTimeout(MOTIONS_DUR[m]*.45);
    assert.deepEqual(await p.evaluate(()=>[!!mo,mo&&mo.kind,fcv.hidden]),[true,m,false],`움직임 ${m} 도는 중`);
    await p.waitForTimeout(MOTIONS_DUR[m]*.55+250);
    assert.deepEqual(await p.evaluate(()=>[mo,fcv.hidden,shown(performance.now()).l===layer]),[null,true,true],`움직임 ${m} 끝`);
  }
  await p.evaluate(()=>{setMotion(10,false);setLayer(NL-1);});await p.waitForTimeout(300);   // 처음 Layer(FS UBM)로 되돌림

  // 자세히 보기 = 새 창
  const [w]=await Promise.all([ctx.waitForEvent('page'),p.click('#dvBtn')]);await w.waitForTimeout(600);
  assert.equal(await w.evaluate(()=>document.body.className),'dvpop','자세히 보기 새 창');
  // 값 범위 막대: 끌기, 키, 숫자 칸 비우기
  await w.click('#dvFltTog');const n0=await p.evaluate(()=>DVL.length),bb=await w.locator('.prs').first().boundingBox();
  await w.mouse.move(bb.x+12,bb.y+bb.height/2);await w.mouse.down();await w.mouse.move(bb.x+bb.width*.4,bb.y+bb.height/2,{steps:5});await w.mouse.up();await w.waitForTimeout(250);
  const r1=await p.evaluate(()=>[DVL.length,DV.flt[Fm()].x0]);assert.ok(r1[0]<n0&&r1[1]!=='','막대 끌기 = 최소값, 리스트 줄어듦');
  assert.equal(await w.inputValue('input[data-n="x0"]'),r1[1],'숫자 칸 = 막대 값');
  await w.locator('.prs-th[data-j="1"]').first().focus();await w.keyboard.press('ArrowLeft');assert.notEqual(await p.evaluate(()=>DV.flt[Fm()].x1),'','← = 최대 한 눈금');
  await shot(w,'2_range');
  await w.click('#dvFltClr');assert.equal(await p.evaluate(()=>DVL.length),n0,'필터 지우기');await w.click('#dvFltTog');
  // 관통별 = Layer 수마다 색
  await w.click('[data-ax="carry"]');const leg=await w.evaluate(()=>[...document.querySelectorAll('#dvLeg button span')].map(s=>s.textContent));
  assert.ok(leg[0]==='이 Layer 만'&&leg.slice(1).every(t=>/^\d개 Layer 관통$/.test(t)),'관통별 범례 = Layer 수');
  // 저장 목록 ☑ → 엑셀, zip, 💾
  const cks=w.locator('#dvTb input[data-ck]');for(let i=0;i<5;i++)await cks.nth(i).click();
  assert.match(await w.textContent('#dvPkn'),/^☑ 5 \//,'☑ 5개');assert.equal(await p.evaluate(()=>sel),null,'☑ 누르기 = 줄 고르기 아님');
  await w.locator('#dvTb tr').nth(6).click();await w.locator('#dvTw').focus();await w.keyboard.press('Space');assert.match(await w.textContent('#dvPkn'),/^☑ 6 \//,'Space = ☑');
  const get=async(sel)=>{const [d]=await Promise.all([w.waitForEvent('download'),w.click(sel)]);const f=join(out,d.suggestedFilename());await d.saveAs(f);return readFile(f);};
  const xl=await get('[data-sv="xlsx"]');assert.equal(xl.subarray(0,2).toString(),'PK');assert.ok(xl.includes('xl/media/image1.jpeg'),'엑셀 사진 = 줄인 JPEG');
  await w.check('#dvXo');assert.ok((await get('[data-sv="xlsx"]')).includes('xl/media/image1.png'),'원본 이미지로 저장 = PNG 그대로');
  const zip=await get('[data-sv="zip"]');assert.ok(zip.includes('FS UBM/'),'사진 zip = Layer 폴더');
  const dls=[];w.on('download',d=>dls.push(d.suggestedFilename()));await w.click('#dvSave');await w.waitForTimeout(1000);
  assert.deepEqual(dls.map(n=>n.split('.').pop()).sort(),['csv','png'],'💾 = 지도 PNG + CSV');
  await w.fill('#dvQ','zzzz');assert.match(await w.textContent('#dvMsg'),/검색 밖 ☑ 6개는 저장하지 않음/);await w.fill('#dvQ','');
  await shot(w,'3_pick');
  // 원래 창을 따라감, 원래 창 Esc 는 새 창을 닫지 않음
  await p.keyboard.press('ArrowDown');await w.waitForTimeout(200);assert.match(await w.textContent('#dvTitle'),/^RDL1 /,'원래 창 Layer 따라감');
  await p.keyboard.press('Escape');assert.ok(await p.evaluate(()=>DV.open));
  await w.click('[data-x]');await p.waitForTimeout(150);
  assert.deepEqual(await p.evaluate(()=>[DV.open,document.querySelector('.dv .dv-box')!==null]),[false,true],'닫기 = 화면 부품이 원래 창으로');
  // 창이 막히면 화면 위
  await p.evaluate(()=>{window._o=window.open;window.open=()=>null;});await p.click('#dvBtn');await p.waitForTimeout(200);
  assert.deepEqual(await p.evaluate(()=>[DV.open,dv.hidden]),[true,false],'창이 막힘 = 화면 위');await p.keyboard.press('Escape');
  await p.evaluate(()=>{window.open=window._o;});

  // Layer Stack 새 창: 결함 누르기 = 말풍선, 1 단계로 가면 새 창 모두 닫힘
  const [sp]=await Promise.all([ctx.waitForEvent('page'),p.click('#popBtn')]);await sp.waitForTimeout(800);
  await p.evaluate(()=>select(layer,0));await sp.waitForTimeout(400);assert.equal(await sp.evaluate(()=>document.querySelector('.co').hidden),false,'새 창 말풍선');
  const [w2]=await Promise.all([ctx.waitForEvent('page'),p.click('#dvBtn')]);await w2.waitForTimeout(300);
  await p.click('.proc button[data-go="1"]');await p.waitForTimeout(300);assert.ok(sp.isClosed()&&w2.isClosed(),'1 로 가면 새 창 닫힘');
  assert.deepEqual(errs,[],'화면 오류 없음');
  console.log('Wafer Stack 시안 시험 통과');
}finally{await browser.close();await rm(out,{recursive:true,force:true});}
