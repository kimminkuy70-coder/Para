// 최종 시안(docs/design/WaferStack_최종시안.html)의 가짜 Lot 과 시안 판정 결과를 tests/waferstack_draft_lots.json 으로 뽑음.
// 엔진 시험(tests/test_waferstack.py DraftTests)이 같은 결함 목록으로 엔진 판정을 돌려 시안과 같은지 봄. 가짜 자료만(실제 자료 아님).
// 실행: PARA_TEST_NODE_MODULES=/opt/node-tools/node_modules node tools/waferstack_draft_dump.mjs   (시안을 고치면 다시 뽑음)
import {createRequire} from 'node:module';
import {writeFile} from 'node:fs/promises';
import {join, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright',{paths:[process.env.PARA_TEST_NODE_MODULES||'/opt/node-tools/node_modules']}));
const root=resolve(new URL('..',import.meta.url).pathname);
const URL_=pathToFileURL(join(root,'docs/design/WaferStack_최종시안.html')).href;
const browser=await chromium.launch();

// 시안 안에서 돌림: 입력(Layer, Wafer 마다 결함) + 기대(Layer 매칭 상태, 결함마다 판정)
function grab(){
  const K=(l,w,d)=>`${WID[w]}|${d.id}`,r1=v=>v==null?null:Math.round(v*10)/10,xy=v=>v?[r1(v[0]),r1(v[1])]:null;
  const mapId=l=>{const u=info(LAYERS[l]).u,ra=LAYERS.indexOf(u.real||u.auto);return MAPS[ra<0?l:ra];};
  const layers=LP.map(l=>({key:LAYERS[l],map:mapId(l),wafers:WID.map((_,w)=>{const x=LOT.wafers[w].layers[l];
    return x.fm?{tool:x.tool,D:x.D.map(d=>{const X=DIE[d.die].X,Y=DIE[d.die].Y;return[d.id,X,Y,d.noPos?null:r1(d.pos[0]),d.noPos?null:r1(d.pos[1])];})}:null;})}));
  const card=c=>[K(c.lo.l,c.lo.w,c.lo),c.rec?K(c.rec.l,c.rec.w,c.rec):null];
  const pairs=PR.map(p=>({lo:LAYERS[p.a],up:LAYERS[p.b],loTool:p.ta,upTool:p.tb,wafers:[...p.ws].sort((a,b)=>a-b).map(w=>WID[w]),st:p.cls.st,k:pstat(p).k,
    F:p.cls.F?{c:xy(p.cls.F.c),spots:p.cls.F.spots,wafers:p.cls.F.wafers}:null,G:p.cls.G?{c:xy(p.cls.G.c),spots:p.cls.G.spots,wafers:p.cls.G.wafers,n:p.cls.G.m.length}:null,
    Q:p.cls.Q?p.cls.Q.length:null,corr:xy(curCorr(p)),count:counts(p),
    fix:isMan(p)?cardsOf(p,'fix').map(card):null,jc:curCorr(p)?cardsOf(p,'jc').map(card):null}));
  // 결함 판정(Layer 마다, 결함 차례 = layers 의 Wafer 차례, 그 안 D 차례): s = 결함마다 글자 하나(t f c p a n),
  // x = {차례: [아래 Layer, 아래 결함 key, gap, nj, out]} (이어진 것, 표시가 있는 것만)
  const res=LP.map(l=>{let s='';const x={};let n=0;for(let w=0;w<WID.length;w++)for(const d of DL(l,w)){const j=d.j||{};s+=stK(j)||'n';
    if(j.lo||j.gap||j.nj||j.out)x[n]=[j.lo?LAYERS[j.ll]:null,j.lo?K(j.ll,w,j.lo):null,j.gap?1:0,j.nj?1:0,j.out?1:0];n++;}
    return{key:LAYERS[l],s,x};});
  // 결함 [번호, Die X, Die Y, x, y] = 보이는 값(FS UBM = 좌우 반전 뒤, 반전은 읽기 차례)
  return{lot:LOTNAME,order:[...WID],layers,expect:{pairs,res,base:LP.map(l=>WID.map((_,w)=>xy(CUM[l][w])))}};
}
// 사람이 고름 → 시안 applyPick 과 같은 차례(수동 보정 = pick + pickPlan + drop, 관통 판정 확인 = jpick)
function pickFix(i,which){const p=PR[i],cs=cardsOf(p,'fix');let m;
  if(which==='same'){const Q=p.cls.Q.filter(qIn).filter(x=>x.up.pid===x.lo.pid),u=new Map();for(const x of Q)if(!u.has(x.lo))u.set(x.lo,x.up);m=u;}
  else m=new Map(cs.map(c=>[c.lo,c.rec]));
  p.pick=m;const pl=pickPlan(p.pick);for(const x of pl.drop||[])p.pick.set(x.lo,'none');p.corr=pl.corr;p.mode=pl.mode;p.applied=true;DONE.add(pkey(p));p.jpick=new Map();rejudge();
  return{pair:i,kind:'fix',picks:[...p.pick].map(([lo,u])=>[`${WID[lo.w]}|${lo.id}`,u==='none'?null:`${WID[u.w]}|${u.id}`])};}
function pickJc(i){const p=PR[i],cs=cardsOf(p,'jc');p.jpick=new Map(cs.map((c,k)=>[c.lo,k?'none':c.rec]));rejudge();
  return{pair:i,kind:'jc',picks:[...p.jpick].map(([lo,u])=>[`${WID[lo.w]}|${lo.id}`,u==='none'?null:`${WID[u.w]}|${u.id}`])};}

async function lot(q,steps){
  const p=await browser.newPage({viewport:{width:1440,height:900}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.goto(URL_+q);await p.waitForTimeout(300);
  if(!q)await p.click('[data-add="r1"]'),await p.waitForTimeout(1300);
  await p.click('#openStack');await p.waitForTimeout(200);if(await p.isVisible('#ask'))await p.click('#askGo');await p.waitForTimeout(3300);
  await p.evaluate(`window.__grab=${grab};window.__fix=${pickFix};window.__jc=${pickJc}`);
  const out=[{name:'base',...await p.evaluate(()=>window.__grab())}];
  for(const [name,kind,i,which] of steps){const pk=await p.evaluate(([k,i,w])=>k==='fix'?window.__fix(i,w):window.__jc(i),[kind,i,which]);
    const g=await p.evaluate(()=>window.__grab());out.push({name,picks:[pk],expect:g.expect});}
  if(errs.length)throw new Error(errs.join('\n'));
  await p.close();return out;
}
const lots=[
  {lot:'A2417K',runs:await lot('',[['pids5_rdl2_same','fix',3,'same']])},
  {lot:'B1093M',runs:await lot('?lot=2&folders=all',[['rdl1_fsubm_one','fix',5,'rec'],['rdl2_pids7_jc','jc',3]])},
  {lot:'C5502P',runs:await lot('?lot=3&folders=all',[])},
];
await browser.close();
// 둘째 차례부터 = 같은 Lot 의 입력 그대로, 기대 + 고른 것만(파일 작게). 고른 것은 앞 차례 것을 이어 씀
for(const L of lots){const b=L.runs[0];L.order=b.order;L.layers=b.layers;L.runs=L.runs.map(r=>({name:r.name,picks:r.picks||[],expect:r.expect}));}
const f=join(root,'tests/waferstack_draft_lots.json');
await writeFile(f,JSON.stringify({note:'최종 시안 가짜 Lot 과 시안 판정(tools/waferstack_draft_dump.mjs 가 만듦, 손으로 고치지 말 것)',lots}));
console.log('ok',f);
