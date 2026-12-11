// 자동 보정, 수동 보정, 관통 판정 확인 정리(docs/design/WaferStack_자동보정안됨_정리.html)의 재료: 최종 시안을 열어 경우마다 화면 사진(JPEG) + Layer 매칭 차이 자료(data.json)
// PARA_TEST_NODE_MODULES=/opt/node-tools/node_modules node tools/waferstack_cases.mjs 폴더 → python3 tools/waferstack_cases.py 폴더
import {createRequire} from 'module';import {writeFileSync,mkdirSync} from 'fs';import {fileURLToPath,pathToFileURL} from 'url';import {dirname,join} from 'path';
const require=createRequire(process.env.PARA_TEST_NODE_MODULES+'/x');const {chromium}=require('playwright');
if(!process.argv[2])throw new Error('사진 폴더를 주세요');const OUT=join(process.argv[2],'/');mkdirSync(OUT,{recursive:true});
const URL_=pathToFileURL(join(dirname(fileURLToPath(import.meta.url)),'../docs/design/WaferStack_최종시안.html')).href;
const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1440,height:900},deviceScaleFactor:1.5});
const errs=[];const data={};
async function open(lot){const p=await ctx.newPage();p.on('pageerror',e=>errs.push(String(e.stack||e).slice(0,300)));p.on('dialog',d=>d.dismiss());
  await p.goto(`${URL_}?lot=${lot}&folders=all`);await p.waitForTimeout(400);await p.click('#openStack');await p.waitForTimeout(200);
  if(await p.isVisible('#ask'))await p.click('#askGo');await p.waitForTimeout(3300);
  await p.addStyleTag({content:'.toast{display:none!important}'});return p;}
const pad=8;
async function shot(p,name,sels){await p.waitForTimeout(350);
  const r=await p.evaluate(s=>{let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const q of s){const e=document.querySelector(q);if(!e||e.hidden)continue;const r=e.getBoundingClientRect();if(!r.width)continue;x0=Math.min(x0,r.left);y0=Math.min(y0,r.top);x1=Math.max(x1,r.right);y1=Math.max(y1,r.bottom);}return[x0,y0,x1,y1];},sels);
  if(r[0]>1e8)throw new Error('no element '+sels);
  await p.screenshot({path:OUT+name+'.jpg',type:'jpeg',quality:72,clip:{x:Math.max(0,r[0]-pad),y:Math.max(0,r[1]-pad),width:r[2]-r[0]+2*pad,height:r[3]-r[1]+2*pad}});}
async function tv(p,i,name,why=true){await p.evaluate(i=>{const q=PR[i];setWafer([...q.ws][0]);setLayer(q.b);},i);await p.waitForTimeout(300);
  if(why&&await p.$('#tvState [data-why]')){await p.click('#tvState [data-why]');await shot(p,name,['#tvState','#why-t']);await p.click('#tvState [data-why]');}
  else await shot(p,name,['#tvState']);}
// 매칭 = [차이 x, 차이 y, 같은 결함(가짜 자료의 정답) 1/0, Wafer]. F = 기본 값 300 µm 안 보정 초점(자동 보정 = 이것만), G = Die 전체에서 찾은 보정 초점(기본 값 밖, 추천만)
const pairData=p=>p.evaluate(()=>PR.map(q=>{const C=q.cls,f=x=>x?{c:x.c,spots:x.spots,wafers:x.wafers}:null;
  return{i:q.i,n:pname(q),st:C.st,ws:q.ws.size,F:f(C.F),G:f(C.G),q:(C.Q||[]).length,qOut:(C.Q||[]).filter(x=>!qIn(x)).length,
    pts:(C.all||[]).map(x=>[Math.round(x.d[0]*10)/10,Math.round(x.d[1]*10)/10,x.lo.pid===x.up.pid?1:0,x.w]),corr:curCorr(q),stat:pstat(q).t,k:pstat(q).k,cnt:counts(q),jc:jcNow(q)};}));
const tile=(p,k,id)=>p.click(`.pkc[data-k="${k}"] .tile[data-u="${id}"]`);
const cards=p=>p.evaluate(()=>PD.cards.map(c=>({id:c.rec.id,same:c.rec.pid===c.lo.pid,sameId:(candsOf(PD.p,c.lo,PD.kind).find(o=>o.u.pid===c.lo.pid)||{u:{}}).u.id})));
const pkShot=async(p,i,kind,name)=>{await p.click(`#strip${kind==='fix'?'Fix':'Jc'} [data-pk="${i}"][data-kind="${kind}"]`);await p.waitForTimeout(500);await shot(p,name,['#pkOv .dlg2']);};
const pickSame=async p=>{const cs=await cards(p);for(const [k,c] of cs.entries())await tile(p,k,c.sameId??'none');return cs;};

// ---------- Lot 2 = 수동 보정 필요 4 + 관통 판정 확인 필요 1
let p=await open(2);data.lot2=await pairData(p);
await shot(p,'l2_strips',['#stripFix','#stripJc']);
await p.click('#stripFix [data-why]');await shot(p,'l2_strip_q',['#stripFix','#why-s0']);await p.click('#stripFix [data-why]');
for(const [i,n] of [[0,'few3'],[1,'far'],[2,'few2'],[3,'border'],[4,'none'],[5,'few1']])await tv(p,i,'l2_tv_'+n);
// 수동 보정: 보정 못 함(Wafer 1장), 같은 결함 3개 고름
await pkShot(p,0,'fix','l2_pk_few3');
const s0=(await cards(p))[0].sameId;await tile(p,0,s0);await shot(p,'l2_pk_lock',['#pkOv footer']);await tile(p,0,s0);   // 1개 = [확인] 잠김, 다시 눌러 풂
await pickSame(p);await shot(p,'l2_pk_few3_pick',['#pkOv .dlg2']);
await p.click('#pkOk');await p.waitForTimeout(400);await tv(p,0,'l2_tv_few3_done',false);
// 기본 값과 많이 다름: 기본 값 밖 사진 2개 고름
await pkShot(p,1,'fix','l2_pk_far');await pickSame(p);await p.click('#pkOk');await p.waitForTimeout(400);await tv(p,1,'l2_tv_far_done',false);
// 관통 판정 확인(자동 보정 뒤 판정 경계, 가짜 자료 = 둘 다 다른 결함): 하나 = 매칭 없음, 하나 = 고르지 않음 → 알림
await pkShot(p,3,'jc','l2_pk_border');
let cs=await cards(p);await tile(p,0,'none');await p.click('#pkOk');await p.waitForTimeout(300);await shot(p,'l2_cf_unpicked',['#cfOv .dlg2']);await p.click('#cfGo');await p.waitForTimeout(300);
await tv(p,3,'l2_tv_border_done',false);
// 두 곳 같은 수(2 대 2) → 하나 선택
await p.click('#stripFix [data-pk="2"]');await p.waitForTimeout(400);cs=await cards(p);for(const [k,c] of cs.entries())await tile(p,k,c.id);
await p.click('#pkOk');await p.waitForTimeout(300);await shot(p,'l2_cf_tie',['#cfOv .dlg2']);
await p.click(`#cfX [data-tie="${await p.evaluate(()=>PD.tie.findIndex(x=>x.u.pid===x.lo.pid))}"]`);await p.waitForTimeout(300);await tv(p,2,'l2_tv_tie_done',false);
// 같은 결함 1개뿐 = 기준 사진을 모두 정하면 [매칭 1개로 보정](12-11 넷째) → Top view 점선 표
await p.click('#stripFix [data-pk="5"]');await p.waitForTimeout(400);await pickSame(p);await shot(p,'l2_pk_one',['#pkOv .dlg2']);
await p.click('#pkOk');await p.waitForTimeout(400);await tv(p,5,'l2_tv_one_done',false);
data.lot2done=await pairData(p);await shot(p,'l2_strips_done',['#stripFix','#stripJc']);await p.close();

// ---------- Lot 1 = 자동 보정, 보정 못 함(기본 값 밖 후보), 기본 값과 많이 다름(호기 둘), 맵이 다름, 위치 없음, 바로 아래 Layer 자료 없음
p=await open(1);data.lot1=await pairData(p);
await tv(p,2,'l1_tv_auto',false);await tv(p,4,'l1_tv_far',true);await tv(p,6,'l1_tv_map',false);await tv(p,3,'l1_tv_few',true);
await pkShot(p,3,'fix','l1_pk_few');await p.evaluate(()=>closePick());await p.waitForTimeout(300);
await pkShot(p,4,'fix','l1_pk_far');
for(const k of [0,1])await p.click(`.pkc[data-k="${k}"] .tile:has(em.rec)`);await shot(p,'l1_pk_far_pick',['#pkOv footer']);
await p.click('#pkOk');await p.waitForTimeout(400);await tv(p,4,'l1_tv_far_done',false);data.lot1done=await pairData(p);
await p.click('[data-stab="pair"]');await p.waitForTimeout(300);await p.evaluate(()=>document.querySelector('.lp[data-pl="4"]').scrollIntoView({block:'center'}));await shot(p,'l1_pairs',['.lp[data-pl="4"]','.lp[data-pl="5"]']);
await p.click('[data-stab="layer"]').catch(()=>{});
const sel=async(f,name,q)=>{const ok=await p.evaluate(f);if(!ok)throw new Error('no defect '+name);await p.waitForTimeout(400);if(q){await p.click(`.side [aria-controls="${q}"]`);await shot(p,name,['.side dl','#'+q]);}else await shot(p,name,['.side dl']);};
await sel(()=>{for(let w=0;w<25;w++)for(let l=0;l<NL;l++){const D=LOT.wafers[w].layers[l].D;const k=D.findIndex(d=>d.noPos);if(k>=0){setWafer(w);select(l,k);return true;}}return false;},'l1_side_nopos');
// 판정 못 함 + 이유 글(12-11 다섯째 ③) = 위 Layer 사슬 없는 결함, 머리 + 위치 + 판정 줄만(칸이 길어 화면 밖으로 잘림)
const gk=await p.evaluate(()=>{setWafer(12);const l=LAYERS.indexOf('RDL2'),T=Tr().tracks;let k=DL(l,12).findIndex((d,i)=>d.j?.nj&&!T.some(t=>t.ls.length>1&&t.ls.some((L,n)=>L===l&&t.idx[n]===i)));if(k<0)k=0;select(l,k);return k;});console.log('gap defect',gk);await p.waitForTimeout(400);await p.evaluate(()=>document.querySelector('.side .dhead').scrollIntoView({block:'start'}));
await shot(p,'l1_side_gap_before',['.side .dhead','.side dl > div:nth-child(2)']);
await sel(()=>{for(let w=0;w<25;w++){const l=PR[3].b,D=LOT.wafers[w].layers[l].D;const k=D.findIndex(d=>d.j?.st==='c'&&!d.j.bd);if(k>=0){setWafer(w);select(l,k);return true;}}return false;},'l1_side_f','why-j');
await sel(()=>{for(let w=0;w<25;w++){const l=PR[0].b,D=LOT.wafers[w].layers[l].D;const k=D.findIndex(d=>d.j?.st==='t'&&!d.j.gap);if(k>=0){setWafer(w);select(l,k);return true;}}return false;},'l1_side_t','why-j');
await p.close();
writeFileSync(OUT+'data.json',JSON.stringify(data));
console.log('errs',errs);await b.close();if(errs.length)process.exit(1);
