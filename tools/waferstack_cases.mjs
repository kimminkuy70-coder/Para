// 자동 보정 안 되는 경우 정리(docs/design/WaferStack_자동보정안됨_정리.html)의 재료: 최종 시안을 열어 경우마다 화면 사진(JPEG) + Layer 매칭 차이 자료(data.json)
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
const pairData=p=>p.evaluate(()=>PR.map(q=>({i:q.i,n:pname(q),st:q.cls.st,far:!!q.cls.far,ws:q.ws.size,c:q.cls.F?q.cls.F.c:null,spots:q.cls.F?.spots??0,wafers:q.cls.F?.wafers??0,
  pts:(q.cls.all||[]).map(x=>[Math.round(x.d[0]*10)/10,Math.round(x.d[1]*10)/10,x.lo.pid===x.up.pid?1:0,x.w]),corr:curCorr(q),stat:pstat(q).t,cnt:counts(q)})));
const tile=(p,k,id)=>p.click(`.pkc[data-k="${k}"] .tile[data-u="${id}"]`);
const cards=p=>p.evaluate(()=>PD.cards.map(c=>({id:c.rec.id,same:c.rec.pid===c.lo.pid})));
const pkShot=async(p,i,name)=>{await p.click(`#strip2 [data-pk="${i}"]`);await p.waitForTimeout(500);await shot(p,name,['#pkOv .dlg2']);};

// ---------- Lot 2 = 자동 보정 안 되는 경우
let p=await open(2);data.lot2=await pairData(p);
await shot(p,'l2_strip',['#strip2']);
await p.click('#strip2 [data-why]');await shot(p,'l2_strip_q',['#strip2','#why-s0']);await p.click('#strip2 [data-why]');
for(const [i,n] of [[0,'few3'],[1,'far'],[2,'few2'],[3,'border'],[4,'none'],[5,'few1']])await tv(p,i,'l2_tv_'+n);
// 사진 매칭 창
await pkShot(p,0,'l2_pk_few3');
let cs=await cards(p);for(const [k,c] of cs.entries())await tile(p,k,c.same?c.id:'none');await shot(p,'l2_pk_few3_pick',['#pkOv .dlg2']);
await p.click('#pkOk');await p.waitForTimeout(400);await tv(p,0,'l2_tv_few3_done',false);
await pkShot(p,1,'l2_pk_far');await p.evaluate(()=>closePick());await p.waitForTimeout(300);
await pkShot(p,3,'l2_pk_border');
cs=await cards(p);await tile(p,0,cs[0].id);await p.click('#pkOk');await p.waitForTimeout(300);await shot(p,'l2_cf_unpicked',['#cfOv .dlg2']);await p.click('#cfGo');await p.waitForTimeout(300);
await tv(p,3,'l2_tv_border_done',false);
// 두 곳 같은 수
await p.click('#strip2 [data-pk="2"]');await p.waitForTimeout(400);cs=await cards(p);for(const [k,c] of cs.entries())await tile(p,k,c.id);
await p.click('#pkOk');await p.waitForTimeout(300);await shot(p,'l2_cf_tie',['#cfOv .dlg2']);
await p.click(`#cfX [data-tie="${await p.evaluate(()=>PD.tie.findIndex(x=>x.u.pid===x.lo.pid))}"]`);await p.waitForTimeout(300);await tv(p,2,'l2_tv_tie_done',false);
// 매칭 1개
await p.click('#strip2 [data-pk="5"]');await p.waitForTimeout(400);cs=await cards(p);for(const [k,c] of cs.entries())await tile(p,k,c.same?c.id:'none');
await p.click('#pkOk');await p.waitForTimeout(300);await shot(p,'l2_cf_one',['#cfOv .dlg2']);await p.click('#cfGo');await p.waitForTimeout(300);
data.lot2done=await pairData(p);await p.close();
// 모두 매칭 없음 (Lot 2 를 다시 열어 PIDS5 ↔ RDL2)
p=await open(2);await p.click('#strip2 [data-pk="2"]');await p.waitForTimeout(400);cs=await cards(p);for(const k of cs.keys())await tile(p,k,'none');
await p.click('#pkOk');await p.waitForTimeout(400);await tv(p,2,'l2_tv_allnone',false);await p.close();

// ---------- Lot 1 = 기본(자동 보정 되는 것, 기본 값과 많이 다름 → 자동 보정, 호기 짝, 맵이 다름, 위치 없음, 사이 Layer 없음)
p=await open(1);data.lot1=await pairData(p);
await tv(p,0,'l1_tv_auto',false);await tv(p,4,'l1_tv_farauto',false);await tv(p,6,'l1_tv_map',false);await tv(p,3,'l1_tv_few',true);
await p.click('[data-stab="pair"]');await p.waitForTimeout(300);await p.evaluate(()=>document.querySelector('.lp[data-pl="4"]').scrollIntoView({block:'center'}));await shot(p,'l1_pairs',['.lp[data-pl="4"]','.lp[data-pl="5"]']);
await p.click('[data-stab="layer"]').catch(()=>{});
const sel=async(f,name,q)=>{const ok=await p.evaluate(f);if(!ok)throw new Error('no defect '+name);await p.waitForTimeout(400);if(q){await p.click(`.side [aria-controls="${q}"]`);await shot(p,name,['.side dl','#'+q]);}else await shot(p,name,['.side dl']);};
await sel(()=>{for(let w=0;w<25;w++)for(let l=0;l<NL;l++){const D=LOT.wafers[w].layers[l].D;const k=D.findIndex(d=>d.noPos);if(k>=0){setWafer(w);select(l,k);return true;}}return false;},'l1_side_nopos');
await sel(()=>{const l=LAYERS.indexOf('RDL2');setWafer(12);select(l,0);return true;},'l1_side_gap_before');
await sel(()=>{for(let w=0;w<25;w++){const l=PR[3].b,D=LOT.wafers[w].layers[l].D;const k=D.findIndex(d=>d.j?.st==='c');if(k>=0){setWafer(w);select(l,k);return true;}}return false;},'l1_side_chk','why-j');
await sel(()=>{for(let w=0;w<25;w++){const l=PR[0].b,D=LOT.wafers[w].layers[l].D;const k=D.findIndex(d=>d.j?.st==='t'&&!d.j.gap);if(k>=0){setWafer(w);select(l,k);return true;}}return false;},'l1_side_t','why-j');
await p.close();
writeFileSync(OUT+'data.json',JSON.stringify(data));
console.log('errs',errs);await b.close();
