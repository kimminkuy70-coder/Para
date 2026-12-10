// Wafer Stack 최종 시안(docs/design/WaferStack_최종시안.html) 시험. 시안 전용(앱 코드 아님), 가짜 자료로 처음부터 끝까지 눌러 봄.
// 흐름: 1 폴더 불러오기(Lot 폴더 넣기 → '{번호}. {Layer}' 폴더로 Layer 마다 하나, 두 번 누르기 = 쓰기) → 확인 창 → 2 Wafer Stack
//   → 시안 자체 검사(selfTest) → Status 저장(확인 필요 남음 = 알림 뒤 저장, 보기만 파일) → 사진 매칭 창(1개 = 경고, 두 곳 = 매칭 1개 더 고르기, 확인)
//   + 예시 Lot 2(?lot=2) = 자동 보정 안 되는 경우: 판정 경계, Wafer 1장, 기본 값과 많이 다름, 두 곳 같은 수, 매칭 1개 → 시험 기록 schema 2 검사.
//   + 12-10 넷째: Wafer 마다 호기(TB500 조회, 고치기, 호기 짝마다 Layer 매칭), FS UBM 좌우 반전, 글(Camtek 그대로, detect, 관통 [?], 위치 줄), Top view [?] = 지도 크기 그대로,
//     새 창 말풍선 = 관통 Layer 사진, 예시 Lot 3(?lot=3) = Camtek 만: Slot = Wafer 폴더 생성 차례.
//   → 판정 설정 창([?] 그림, 잘못된 값, 저장 → 다시 계산) → 오른쪽 칸 Layer 매칭 탭 → 🧪 시험 기록(판정, 저장 JSON, 결과지 zip) → 자세히 보기 새 창 → 1 로 갔다 오면 고른 매칭 기억.
// 실행: PARA_TEST_NODE_MODULES=/opt/node-tools/node_modules node tools/test_waferstack_final.mjs   (PARA_WS_SHOTS=폴더 이면 1440, 1680, 1920 폭 화면 사진)
import {createRequire} from 'node:module';
import {mkdtemp, readFile, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';

const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright',{paths:[process.env.PARA_TEST_NODE_MODULES||process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES||process.cwd()]}));
const root=resolve(new URL('..',import.meta.url).pathname),out=await mkdtemp(join(tmpdir(),'para-wsf-')),shots=process.env.PARA_WS_SHOTS;
const URL_=pathToFileURL(join(root,'docs/design/WaferStack_최종시안.html')).href;
const browser=await chromium.launch();
const errs=[];const hook=g=>{g.on('pageerror',e=>errs.push(e.message));g.on('console',m=>{if(m.type()==='error'||m.type()==='assert')errs.push(m.type()+' '+m.text());});};

async function run(W,H,first){
  const ctx=await browser.newContext({viewport:{width:W,height:H},acceptDownloads:true,deviceScaleFactor:shots?2:1});ctx.on('page',hook);
  const shot=async(g,n)=>{if(shots)await g.screenshot({path:join(shots,`${W}_${n}.png`)});};
  const save=async(g,click)=>{const [d]=await Promise.all([g.waitForEvent('download'),click()]);const f=join(out,`${W}_${d.suggestedFilename()}`);await d.saveAs(f);return f;};
  const p=await ctx.newPage();
  await p.goto(URL_);await p.waitForTimeout(400);
  // ---------- 1 단계: 처음 = 폴더 없음 → Lot 폴더 넣기 = Layer 마다 번호 폴더 하나
  assert.ok(await p.isDisabled('#openStack'),'처음 = 폴더 없음, 열기 잠김');
  await p.click('[data-add="r1"]');await p.waitForTimeout(1200);
  const use=()=>p.evaluate(()=>L.map(l=>USE[l.k]));
  assert.deepEqual(await use(),['f1','f2','f3','f4','f5','f6','f7','f8'],'Layer 마다 번호 폴더');
  assert.deepEqual(await p.evaluate(()=>['g2','g3'].map(id=>A[id])),['x','x'],'★, Skip = 자동 제외');
  if(first){   // 두 번 누르기 = 그 Layer 에 쓰기(한 Layer 에 하나)
    await p.dblclick('[data-f="g1"]');assert.equal((await use())[4],'g1','두 번 누르기 = RDL2 에 재리뷰 폴더 쓰기');
    await p.dblclick('[data-f="f5"]');assert.equal((await use())[4],'f5','다시 번호 폴더');
  }
  await p.click('#rootsBtn');await p.click('.menu [data-addroot], [data-addroot]');await p.waitForTimeout(1200);   // 둘째 폴더 = Layer 근거 없음
  assert.equal(await p.evaluate(()=>A.x1),'','근거 없음 = 정하지 않음');
  // 호기 = Conder Scan Lot 폴더 → TB500 조회로 Wafer 마다(같은 Wafer 두 번 = 최신), 스캔 결과 폴더 = 모름
  assert.deepEqual(await p.evaluate(()=>[toolSum(info('PIDS7').u),toolSum(info('RDL2').u),toolSum(byId('x1')),toolOf(info('PIDS7').u,13)]),['AOI-21, AOI-16','KLA-4','호기 모름','AOI-16'],'Wafer 마다 호기');
  if(first){await p.click('[data-tools="PIDS7"]');await p.click('.menu [data-tset="PIDS7|AOI-21|"]');assert.equal(await p.evaluate(()=>toolSum(info('PIDS7').u)),'AOI-21','이 Layer 모두 = 사람이 정함');
    await p.click('.menu [data-tset="PIDS7|@|"]');assert.equal(await p.evaluate(()=>toolSum(info('PIDS7').u)),'AOI-21, AOI-16','TB500 조회 값으로 되돌리기');await p.keyboard.press('Escape');}
  await shot(p,'1_folders');
  await p.click('#openStack');assert.ok(!(await p.isHidden('#ask')),'확인할 것 남음 = 확인 창');
  await p.click('#askGo');await p.waitForTimeout(3200);
  assert.equal(await p.evaluate(()=>document.body.dataset.step),'2','2 Wafer Stack');
  const st=await p.evaluate(()=>({lp:LP.length,pr:PR.map(q=>pstat(q).k).join(),need:needs().length,hn:document.querySelector('.fbar').getBoundingClientRect().height}));
  assert.deepEqual([st.lp,st.pr,st.need],[8,'auto,auto,auto,chk,auto,auto,map,map,auto',1],'Layer 매칭 상태(PIDS7 호기 둘 = 매칭 둘), 확인 필요 1개');
  assert.ok(await p.evaluate(()=>!/\bCam\b/.test(document.body.innerText)&&PR[5].ws.size===13&&PR[5].tb==='AOI-16'&&dist(PR[4].cls.F.c,PR[5].cls.F.c)>50),'Camtek 그대로, 호기 짝마다 보정 값 따로');
  // Top view 확인 필요 [?] = 떠 있는 칸, 지도 크기 그대로
  const tvh=()=>p.evaluate(()=>[$('tvState').offsetHeight,document.querySelector('.top .tv,#topCv,.top canvas')?.getBoundingClientRect().height??0]);
  await p.evaluate(()=>setLayer(4));await p.waitForTimeout(400);const h0=await tvh();await p.click('#tvState [data-why]');await p.waitForTimeout(200);
  assert.ok(!(await p.isHidden('#why-t')),'[?] = 이유');assert.deepEqual(await tvh(),h0,'[?] 를 열어도 지도 크기 그대로');await p.click('#tvState [data-why]');
  assert.ok(st.hn<80,`머리 줄 한 줄 (${st.hn}px)`);
  assert.ok(await p.evaluate(()=>LOT.wafers.every(w=>w.layers.every(x=>x.D.every(d=>d.photo))))&&/사진 없어 뺌/.test(await p.textContent('#topStat')),'사진 없는 결함 = Lot 에서 뺌, Top view 숫자 줄에 뺀 수');
  await shot(p,'2_stack');

  // ---------- Status 저장: 확인 필요 남음 = 알림 → 그대로 저장
  await p.click('#statBtn');assert.match(await p.textContent('#cfH'),/확인 필요 1개가 남았습니다/);
  const sf=await save(p,()=>p.click('#cfGo'));
  const sp=await ctx.newPage();await sp.goto(pathToFileURL(sf).href);await sp.waitForTimeout(1500);
  const sv=await sp.evaluate(()=>({ro:document.body.classList.contains('ro'),step:document.body.dataset.step,need:needs().length,stat:getComputedStyle($('statBtn')).display,ph:Wf().layers[layer].D.filter(d=>d.photo).every(d=>phOk(d)===(d.j?.st==='t'||d.j?.st==='c'||Tr().tracks[Tr().tid[d.l][d.i]].ls.length>1))}));
  assert.deepEqual(sv,{ro:true,step:'2',need:1,stat:'none',ph:true},'Status 파일 = 보기만, 같은 판정, 사진 = 관통(사슬 맨 아래 포함), 확인 필요만');
  if(first)await shot(sp,'3_status');
  await sp.close();

  // ---------- 사진 매칭 창: 기준 사진 3개(같은 결함 2 + 우연한 매칭 1)
  await p.click('#strip2 [data-pk]');assert.ok(!(await p.isHidden('#pkOv')),'사진 매칭 창');
  const cards=await p.evaluate(()=>PD.cards.map(c=>({id:c.rec.id,same:c.rec.pid===c.lo.pid})));
  assert.deepEqual(cards.map(c=>c.same).sort(),[false,true,true],'같은 결함 2 + 우연한 매칭 1');
  const A=cards.map((c,k)=>[k,c]).filter(([,c])=>c.same).map(([k])=>k),B=cards.findIndex(c=>!c.same);
  const tile=k=>p.click(`.pkc[data-k="${k}"] .tile[data-u="${cards[k].id}"]`);
  await tile(A[0]);await shot(p,'4_pick');
  await p.click('#pkOk');assert.match(await p.textContent('#cfH'),/매칭 1개/,'1개 = 경고');await p.click('#cfBack');
  await tile(B);await p.click('#pkOk');assert.match(await p.textContent('#cfH'),/두 곳/,'두 곳 = 매칭 1개 더 고르기 또는 하나 선택');
  await p.click('#cfBack');await p.waitForTimeout(150);
  assert.equal(await p.evaluate(()=>document.activeElement.closest('.pkc')?.dataset.k),String(A[1]),'더 고르기 = 안 고른 기준 사진으로');
  await tile(A[1]);await p.click('#pkOk');await p.waitForTimeout(300);
  const after=await p.evaluate(()=>{const q=PR.find(x=>pstat(x).k==='conf');return q&&{c:counts(q),need:needs().length,drop:[...q.pick.values()].filter(u=>u==='none').length};});
  assert.ok(after&&after.c.t>=2&&after.c.c===0&&after.need===0&&after.drop===1,'확인 = 많은 곳으로 보정, 적은 쪽 = 매칭 없음 '+JSON.stringify(after));

  // ---------- 판정 설정 창 → 다시 계산
  await p.click('#cfgBtn');await p.click('[aria-controls="hp-judge"]');assert.ok(!(await p.isHidden('#hp-judge')),'[?] = 그림 설명');
  if(first)await shot(p,'5_cfg');
  await p.fill('#cf-judge','0');await p.click('#cgSave');assert.match(await p.textContent('#cgErr'),/0 보다 큰 숫자/);
  await p.fill('#cf-judge','30');await p.click('#cgSave');assert.ok(!(await p.isHidden('#cfgBan')),'바뀜 띠');
  assert.equal(await p.evaluate(()=>CFG.judge),50,'저장만 = 아직 이전 설정');
  await p.click('#recalc');assert.equal(await p.textContent('#tolBadge'),'관통 판정 범위 30 µm','다시 계산');
  await p.click('#cfgBtn');await p.click('#cgDef');await p.click('#cgSave');await p.click('#recalc');assert.equal(await p.evaluate(()=>CFG.judge),50,'기본 값으로');

  // ---------- 오른쪽 칸: Layer 매칭 탭, 결함 고르기 = 관통 사슬
  await p.click('[data-stab="pair"]');assert.equal(await p.locator('.lp[data-pl]').count(),9,'Layer 매칭 9개(호기 짝마다)');
  await p.evaluate(()=>{for(let l=NL-1;l>0;l--){const k=Wf().layers[l].D.findIndex(d=>d.j?.st==='t'&&!d.noPos);if(k>=0){setLayer(l);select(l,k);return;}}throw new Error('관통 결함 없음');});await p.waitForTimeout(500);
  assert.ok(await p.locator('.side .chain li').count()>=2,'관통 사슬');
  const sd=await p.evaluate(()=>({say:document.querySelector('.side .say').textContent,pos:document.querySelector('.side dl .w2 dd').innerHTML,j:document.querySelector('.side dl').textContent}));
  assert.match(sd.say,/→ .+ 에서 detect/,'관통 = 아래 → 위 에서 detect');assert.ok(/<b>Die<\/b>.*<br><b>Camtek<\/b> 기준.*<br><b>KLA<\/b> 기준/.test(sd.pos),'위치 = 줄마다 Die, Camtek 기준, KLA 기준');
  await p.click('.side [aria-controls="why-j"]');assert.match(await p.textContent('#why-j'),/보정한 자리와 \d+ µm/,'관통 [?] = 보정한 자리와 거리');
  assert.ok(await p.evaluate(()=>{const tr=Tr();const t=tr.tracks.find(t=>t.ls.length>1&&Wf().layers[t.ls[0]].D[t.idx[0]].j?.st==='n');if(!t)return false;select(t.ls[0],t.idx[0]);return true;}),'사슬 맨 아래가 새로 나온 결함인 사슬');await p.waitForTimeout(300);
  assert.match(await p.textContent('.side dl'),/판정관통/,'사슬 맨 아래 = 판정 관통');
  assert.ok(await p.evaluate(()=>{const tr=Tr();for(let l=0;l<NL;l++){const k=Wf().layers[l].D.findIndex((d,i)=>d.j?.st==='n'&&tr.tracks[tr.tid[l][i]].ls.length===1);if(k>=0){const h=tipHtml(l,k,true);return!/처음|관통/.test(h.split('µm').pop());}}return false;})
    &&await p.evaluate(()=>{const t=Tr().long[0].t;return/관통/.test(tipHtml(t.ls[0],t.idx[0],true));}),'마우스 정보: 사슬 = 관통, 사슬 없이 처음 = 글 없음');
  // FS UBM = 좌우 반전해 봄, 글 = 장비가 적은 값
  assert.ok(await p.evaluate(()=>{const d=DL(7,wafer).find(d=>!d.noPos);return!!d.raw&&d.raw.die===MIR[d.die]&&/좌우 반전/.test(posHtml(d,'KLA'));}),'FS UBM 좌우 반전');
  // 새 창 = 관통이면 말풍선에 관통 Layer 사진
  const [pw]=await Promise.all([ctx.waitForEvent('page'),p.click('#popBtn')]);await pw.waitForTimeout(800);
  const cn=await p.evaluate(()=>{const t=Tr().long[0].t;select(t.ls[1],t.idx[1]);return t.ls.length;});await pw.waitForTimeout(800);
  assert.equal(await pw.locator('.co-ch canvas').count(),cn,'말풍선 = 관통 Layer 사진');
  await pw.click('.co-ch [data-ctl="0"]');await pw.waitForTimeout(300);assert.equal(await p.evaluate(()=>sel.l),await p.evaluate(()=>Tr().tracks[sel.t].ls[0]),'사진 누르기 = 그 Layer 결함');
  if(first)await shot(pw,'6b_pop');
  await pw.close();await p.waitForTimeout(200);
  await shot(p,'6_sel');

  // ---------- 🧪 시험 기록
  await p.evaluate(()=>{try{localStorage.removeItem('para.ws.lab');}catch{}});
  if(await p.getAttribute('#labBtn','aria-pressed')!=='true')await p.click('#labBtn');
  assert.ok(!(await p.isHidden('#labCard')),'시험 기록 칸');
  await p.locator('#labRows [data-v="맞음"]').first().click();
  const lj=JSON.parse(await readFile(await save(p,()=>p.click('#labSave')),'utf8'));
  assert.equal(lj.schema,2);assert.equal(lj.name,'A2417K');assert.ok(lj.pairs.some(q=>q.verdict?.v==='맞음'),'판정 저장');
  labCheck(lj);const cp=lj.pairs.find(q=>q.status==='conf');assert.ok(cp.picks.length===3&&cp.drop.length===1&&cp.moved.n>=2,'사진 매칭 보정 기록 '+JSON.stringify({picks:cp.picks,drop:cp.drop,moved:cp.moved}));
  const zip=await readFile(await save(p,()=>p.click('#labPack')));assert.equal(zip.subarray(0,2).toString(),'PK','결과지 zip');
  assert.ok(['요약.csv','결함.csv','읽는법.txt'].every(n=>zip.includes(n)),'zip = JSON + 요약.csv + 결함.csv + 읽는법.txt');
  await shot(p,'7_lab');await p.click('#labBtn');

  // ---------- 자세히 보기 새 창, 1 단계로 갔다 오면 고른 매칭 기억
  const [w]=await Promise.all([ctx.waitForEvent('page'),p.click('#dvBtn')]);await w.waitForTimeout(600);
  assert.equal(await w.evaluate(()=>document.body.className),'dvpop','자세히 보기 새 창');
  await p.click('.proc button[data-go="1"]');await p.waitForTimeout(300);assert.ok(w.isClosed(),'1 로 가면 새 창 닫힘');
  await p.click('#openStack');if(await p.isVisible('#ask'))await p.click('#askGo');await p.waitForTimeout(3200);
  assert.equal(await p.evaluate(()=>needs().length),0,'고른 사진 매칭 = 이 PC 에 기억');
  await ctx.close();
}
// 시험 기록 schema 2 = 좌표 전부 + 보정 전후 차이(소유자 12-10)
function labCheck(j){
  const C=j.def_cols,ix=n=>C.indexOf(n);
  assert.ok(j.defects.length>1000&&['raw_x','kla_x','cam_x','one_x','st','dd','chain','pid'].every(n=>ix(n)>=0),'결함 줄 = 좌표 전부');
  const d=j.defects.find(r=>!r[ix('noPos')]&&r[ix('raw_eq')]==='Camtek');assert.ok(d&&Math.abs(d[ix('cam_x')]-d[ix('kla_x')]-86.5)<0.11&&d[ix('raw_x')]===d[ix('cam_x')],'Camtek 결함 = 적힌 값 = Camtek 좌표');
  const f=j.defects.find(r=>r[ix('flip')]&&!r[ix('noPos')]);assert.ok(f&&Math.abs(f[ix('raw_x')]+f[ix('kla_x')]-37248)<0.11,'좌우 반전 Layer = 적힌 값 x + 반전한 x = Die 폭');
  assert.ok(j.layers.every(l=>l.skip||(Array.isArray(l.cum)&&l.cum.length===25&&Array.isArray(l.tools)))&&j.wafers.length===25&&j.die.cells.length>0,'Layer 보정 값 누적(Wafer 마다), 호기, Wafer, Die');
  assert.ok(j.defects.every(r=>r[ix('photo')]===true)&&j.excluded.length>0&&j.excluded.length===j.layers.reduce((s,l)=>s+(l.nx||0),0)&&ix('row')>=0,'사진 없는 결함 = 판정에서 뺌, 뺀 목록만 기록');
  for(const q of j.pairs){assert.ok(Array.isArray(q.all)&&'moved' in q&&'cards' in q&&q.count.N>=0,'Layer 매칭 기록 '+q.id);
    if(q.st==='auto'){assert.ok(q.F.members.length>=3&&q.corr&&q.moved.n>0&&q.moved.after.med<=q.moved.before.med+1,'자동 보정 = 모인 매칭, 보정 전후 '+q.id);}}
  assert.ok(j.chains.length>0&&j.wstats.length>0&&j.log.length>0,'사슬, Wafer 수, 한 일');
}
// 예시 Lot 2 = 자동 보정 안 되는 경우 모음
async function run2(W,H){
  const ctx=await browser.newContext({viewport:{width:W,height:H},acceptDownloads:true,deviceScaleFactor:shots?2:1});ctx.on('page',hook);
  const shot=async(g,n)=>{if(shots){await g.waitForTimeout(450);await g.screenshot({path:join(shots,`${W}_${n}.png`)});}};   // 창 열림 움직임 뒤
  const save=async(g,click)=>{const [d]=await Promise.all([g.waitForEvent('download'),click()]);const f=join(out,`${W}_lot2_${d.suggestedFilename()}`);await d.saveAs(f);return f;};
  const p=await ctx.newPage();await p.goto(URL_+'?lot=2&folders=all');await p.waitForTimeout(400);
  assert.equal(await p.getAttribute('#lotPick [data-lot="2"]','aria-checked'),'true','예시 Lot 2 고름');
  await p.click('#openStack');await p.waitForTimeout(200);if(await p.isVisible('#ask'))await p.click('#askGo');await p.waitForTimeout(3200);
  const st=await p.evaluate(()=>({lp:LP.join(),pr:PR.map(q=>pstat(q).k).join(),need:needs().length,n:document.querySelectorAll('#strip2 [data-pk]').length,lot:$('lotTxt').textContent}));
  assert.deepEqual(st,{lp:'0,1,3,4,5,6,7',pr:'chk,chk,chk,auto,none,chk',need:5,n:5,lot:'Lot B1093M, Device TB500'},'경우 6개, 확인 필요 5개');
  await shot(p,'8_lot2');
  const cards=()=>p.evaluate(()=>PD.cards.map(c=>({id:c.rec.id,same:c.rec.pid===c.lo.pid,bd:!!c.bd})));
  const tile=(k,id)=>p.click(`.pkc[data-k="${k}"] .tile[data-u="${id}"]`);
  const pickSame=async()=>{const cs=await cards();for(const [k,c] of cs.entries())await tile(k,c.same?c.id:'none');return cs;};
  // 판정 경계: 자동 보정 뒤 약 90 µm = 그 결함만, 2개 규칙 없음
  await p.click('#strip2 [data-pk="3"]');assert.match(await p.textContent('#pkHow'),/판정 경계/);
  let cs=await cards();assert.ok(cs.length===2&&cs.every(c=>c.bd&&!c.same),'판정 경계 기준 사진 2개');
  await shot(p,'9_border');
  await tile(0,cs[0].id);await p.click('#pkOk');assert.match(await p.textContent('#cfH'),/고르지 않은 기준 사진 1개/);await p.click('#cfGo');await p.waitForTimeout(300);
  let q=await p.evaluate(()=>({k:pstat(PR[3]).k,c:counts(PR[3]).c,need:needs().includes(PR[3]),corr:curCorr(PR[3])===PR[3].cls.F.c}));
  assert.deepEqual(q,{k:'auto',c:0,need:false,corr:true},'판정 경계 확인 = 자동 보정 그대로, 확인 필요 0');
  // 보정 못 함(Wafer 1장): 같은 결함 3개 고름 → 사진 매칭 보정
  await p.click('#strip2 [data-pk="0"]');assert.match(await p.textContent('#pkHow'),/Wafer 1장/);await shot(p,'12_one');
  cs=await pickSame();assert.equal(cs.filter(c=>c.same).length,3);await p.click('#pkOk');await p.waitForTimeout(300);
  assert.equal(await p.evaluate(()=>pstat(PR[0]).k+counts(PR[0]).t),'conf3','Wafer 1장 = 사진 매칭으로 보정');
  // 기본 값과 많이 다름(모인 곳 기준 미달): 모인 곳 자리 기준, 2개 고름 → 보정 값 약 0.75 mm
  await p.click('#strip2 [data-pk="1"]');assert.match(await p.textContent('#pkHow'),/기본 값과 많이 다름/);assert.match(await p.textContent('#pkB'),/모인 곳 자리와/);await shot(p,'13_far');
  cs=await pickSame();await p.click('#pkOk');await p.waitForTimeout(300);
  assert.ok(await p.evaluate(()=>pstat(PR[1]).k==='conf'&&hyp(...PR[1].corr)>600),'기본 값과 많이 다름 = 사진 매칭 보정');
  // 고른 매칭이 두 곳, 같은 수 → 하나 고르기 창
  await p.click('#strip2 [data-pk="2"]');cs=await cards();for(const [k,c] of cs.entries())await tile(k,c.id);
  await p.click('#pkOk');assert.match(await p.textContent('#cfH'),/두 곳/);assert.ok(await p.isDisabled('#cfBack'),'다 고름 = 더 고를 기준 사진 없음');await shot(p,'10_tie');
  await p.click(`#cfX [data-tie="${await p.evaluate(()=>PD.tie.findIndex(x=>x.u.pid===x.lo.pid))}"]`);await p.waitForTimeout(300);
  assert.equal(await p.evaluate(()=>pstat(PR[2]).k+counts(PR[2]).t+DROP.get(pkey(PR[2])).length),'conf21','하나 선택 = 그 매칭 쪽으로 보정, 다른 쪽 = 매칭 없음');
  // 매칭 1개 = 경고 뒤 진행
  await p.click('#strip2 [data-pk="5"]');await pickSame();await p.click('#pkOk');assert.match(await p.textContent('#cfH'),/매칭 1개/);await p.click('#cfGo');await p.waitForTimeout(300);
  assert.deepEqual(await p.evaluate(()=>[pstat(PR[5]).k,needs().length]),['conf',0],'확인 필요 모두 정함');
  await shot(p,'11_done');
  // 시험 기록 schema 2
  if(await p.getAttribute('#labBtn','aria-pressed')!=='true')await p.click('#labBtn');
  const lj=JSON.parse(await readFile(await save(p,()=>p.click('#labSave')),'utf8'));await shot(p,'14_lab');
  assert.equal(lj.name,'B1093M');assert.ok(lj.layers[2].skip&&lj.layers[2].cum===null,'RDL3 건너뜀');labCheck(lj);
  assert.ok(lj.pairs[1].corrLen>600&&lj.pairs[1].mode==='one'&&lj.pairs[3].picks.length===2,'보정 값, 판정 경계 고른 것');
  assert.ok(lj.layers[7].cum[0][0]>600,'위 Layer 보정 값 누적');
  await ctx.close();
}
// 예시 Lot 3 = Camtek 만: Slot = Wafer 폴더 생성 차례(먼저 = 25), 빠진 Wafer = 다른 Layer 차례로 빈칸
async function run3(W,H){
  const ctx=await browser.newContext({viewport:{width:W,height:H},deviceScaleFactor:shots?2:1});ctx.on('page',hook);
  const p=await ctx.newPage();await p.goto(URL_+'?lot=3&folders=all');await p.waitForTimeout(400);
  const s1=await p.evaluate(()=>({src:document.querySelector('.slsrc').textContent,n13:document.querySelector('.r.ly[data-k="PIDS5"] .cel[data-s="13"]').classList.contains('none'),n20:document.querySelector('.r.ly[data-k="PIDS7"] .cel[data-s="20"]').classList.contains('none'),lot:$('lotTxt').textContent}));
  assert.ok(/먼저 생긴 Wafer = Slot 25/.test(s1.src)&&s1.n13&&s1.n20&&/C5502P/.test(s1.lot),'Camtek 만 = 폴더 생성 차례, 빈칸 자리 '+JSON.stringify(s1));
  if(shots){await p.screenshot({path:join(shots,`${W}_15_lot3.png`)});}
  await p.click('#openStack');await p.waitForTimeout(200);if(await p.isVisible('#ask'))await p.click('#askGo');await p.waitForTimeout(3200);
  assert.deepEqual(await p.evaluate(()=>[LP.join(),PR.map(q=>pstat(q).k).join(),needs().length]),['1,3,5','auto,auto',0],'Camtek 만 = 자동 보정');
  await ctx.close();
}
try{
  await run(1440,900,true);await run2(1440,900);await run3(1440,900);
  if(shots){await run(1680,1000,false);await run(1920,1080,false);}
  assert.deepEqual(errs,[],'화면 오류 없음');
  console.log('Wafer Stack 최종 시안 시험 통과');
}finally{await browser.close();await rm(out,{recursive:true,force:true});}
