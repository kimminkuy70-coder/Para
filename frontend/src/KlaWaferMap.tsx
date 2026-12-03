import {useEffect,useMemo,useRef,useState} from 'react';
import type {ReactNode} from 'react';
import {createPortal} from 'react-dom';
import {desktop,errorText,pickFolder} from './desktop';
import {notify,fail} from './ui';
import {openPath} from './OpenPath';
import {MACH_PAL} from './batchData';
import './klawafermap.css';

/* KLA › Wafer Map (2026-12-02, 소유자 시안 v18 = 후보 A 그대로, 결정 = docs/feature/이어서_하기.md).
   KLA 스캔 결과(.001 = KLARF 1.2) 폴더를 고르면 하위 폴더의 .001 을 모두 읽어(원본, 리뷰 자동 구분) Lot 하나를 카세트(slot 25 → 1)로 보여 주고,
   고른 wafer 의 defect 를 지도 하나에 겹쳐 그린다. 사진 있음(IMAGECOUNT > 0 + 폴더에 사진) = 분류 색 점, 아니면 회색 점.
   원본은 읽기만(엔진 klamap.py): 폴더 이름 = 탐색기, 파일 이름 = 이 화면 안 읽기 전용 창. 저장 = 로컬 결과 폴더 KLA WaferMap\ 에 PNG + CSV.
   창은 body 로 띄운다(main .panel 의 rise 애니메이션이 남긴 transform 이 fixed 창을 카드 안에 가둠). */

type Kind='org'|'rev'|'unk';
type WInfo={id:number;path:string;dir:string;folder:string;file:string;kind:Kind;lot:string;wafer:string;slot:number|null;
  device:string;step:string;layer:string;n:number;photos:number;size:number};
type Bad={path:string;folder:string;file:string;why:string};
type Scan={root:string;wafers:WInfo[];bad:Bad[];cancelled:boolean};
type Hdr={lot:string;wafer:string;slot:number|null;orient:string;mirrored:string;pitch:[number,number]|null;center:[number,number]|null;
  origin:[number,number];diameter:number|null;plan:[number,number][];classes:Record<string,string>};
type Row=[number|null,number|null,number|null,number|null,number|null,number|null,number|null,number|null,number|null,number|null,number|null,number|null,number|null,string,number];
/** defect 하나. x, y = 웨이퍼 중심 기준 mm(파일 X, Y ÷ 1000), xr, yr = die 안 µm, photo = 사진 있음(색 점). */
type D={ix:number;n:number;id:number;x:number;y:number;xr:number;yr:number;i:number;j:number;xs:number;ys:number;cls:number;clu:number;ch:number;it:number;img:string;photo:boolean;hay:string};
type WData={h:Hdr;D:D[]};
type Raw={path:string;name:string;lines:string[];truncated:boolean};
type Flt={x0:number|null;x1:number|null;y0:number|null;y1:number|null;i0:number|null;i1:number|null;chOff:Set<number>;clsOff:Set<number>;cluOff:Set<string>;phOff:Set<string>};
type View={k:number;px:number;py:number};
type Pt={d:D;x:number;y:number};
type Viewer={name:string;path:string;body:ReactNode};

const F0=():Flt=>({x0:null,x1:null,y0:null,y1:null,i0:null,i1:null,chOff:new Set(),clsOff:new Set(),cluOff:new Set(),phOff:new Set()});
type FKey='x'|'y'|'i';
const FK:[FKey,string,string,(d:D)=>number][]=[['x','크기 X (XSIZE)','µm',d=>d.xs],['y','크기 Y (YSIZE)','µm',d=>d.ys],['i','INTENSITY','',d=>d.it]];
/* 구분(소유자 12-02 ①, 문구 = 소유자 12-03 선택 '구분 [분류별 | Slot별 | …]'): 점 색, 범례 = 고른 기준. 범례 줄 누르기 = 진하게(③, 여러 개 겹쳐 고름, 고른 줄을 다시 누르면 뺌), wafer 줄에 마우스 = 그 wafer 진하게. */
type AxisKey='cls'|'slot'|'ch'|'clu';
const AXES:[AxisKey,string][]=[['cls','분류별'],['slot','Slot별'],['ch','채널별'],['clu','클러스터별']];
type Item={k:string;name:string;color:string};
const ROW_H=26,PHOTO_AHEAD=200,PHOTO_KEEP=300;   // 사진 미리 받기: 고른 줄 둘레 200장, 손에 쥐는 것 300장까지(한 장 약 0.3 MB)
const two=(n:number)=>String(n).padStart(2,'0'),fmt=(n:number)=>n.toLocaleString('ko-KR');
const nv=(v:number)=>Number.isInteger(v)?fmt(v):String(+v.toFixed(2));
const num=(v:number|null)=>v??NaN;
const kindTag=(k:Kind)=>k==='org'?<span className="klm-kind org">원본</span>:k==='rev'?<span className="klm-kind rev">리뷰</span>:<span className="klm-kind unk">알 수 없음</span>;
const slotName=(w:WInfo)=>w.kind!=='rev'&&w.slot!==null?`Slot ${w.slot}, ${w.wafer}`:w.wafer;
const fOn=(f:Flt)=>FK.some(([k])=>f[`${k}0`]!=null||f[`${k}1`]!=null)||f.chOff.size>0||f.clsOff.size>0||f.cluOff.size>0||f.phOff.size>0;
const fCount=(f:Flt)=>FK.filter(([k])=>f[`${k}0`]!=null||f[`${k}1`]!=null).length+[f.phOff,f.clsOff,f.cluOff,f.chOff].filter(x=>x.size).length;

/** 카세트: cells[0] = slot size … slot 1(빈 slot = null), 같은 slot 의 둘째 파일부터 = dups(새 wafer 로 넣지 않음), slot 없는 파일 = rest. */
function cassette(ws:WInfo[]){
  const size=Math.max(25,...ws.map(w=>w.slot||0)),cells:(number|null)[]=Array(size).fill(null),dups:number[][]=Array.from({length:size},()=>[]),rest:number[]=[];
  for(const w of ws){const i=w.slot?size-w.slot:-1;if(i<0)rest.push(w.id);else if(cells[i]===null)cells[i]=w.id;else dups[i].push(w.id);}
  return {size,cells,dups,rest,placed:cells.filter((x):x is number=>x!==null)};
}

/* 9번(Notch 방향, 좌우 반전): 그림만 돌린다(점 정보, CSV = 파일 값 그대로). DOWN, NO 만 확인됨 — 나머지 '미확인'. */
const ORIENT=['DOWN','UP','LEFT','RIGHT'];
function notchTag(h:Hdr|null):[string,boolean]{
  if(!h||!ORIENT.includes(h.orient))return['Notch 미확인',true];
  const base=h.orient==='DOWN'?'Notch ↓':`Notch ${h.orient==='UP'?'위':h.orient==='LEFT'?'왼쪽':'오른쪽'} → 돌려 그림, 미확인`;
  return h.mirrored==='YES'?[base+', 좌우 반전, 미확인',true]:[base,h.orient!=='DOWN'];
}
/** 파일 좌표(mm) → 그림 좌표(mm, 위 = +y). 반전 뒤 돌림(UP 180°, LEFT 반시계 90°, RIGHT 시계 90°). */
function fwd(h:Hdr,x:number,y:number):[number,number]{
  if(h.mirrored==='YES')x=-x;
  return h.orient==='UP'?[-x,-y]:h.orient==='LEFT'?[-y,x]:h.orient==='RIGHT'?[y,-x]:[x,y];
}
function inv(h:Hdr,x:number,y:number):[number,number]{
  let a=x,b=y;
  if(h.orient==='UP'){a=-x;b=-y;}else if(h.orient==='LEFT'){a=y;b=-x;}else if(h.orient==='RIGHT'){a=-y;b=x;}
  return[h.mirrored==='YES'?-a:a,b];
}

/* ------------------------------------------------------------------ 그리기(화면, PNG 같은 함수) */
/** ring = 사진 없는 점을 빈 원으로(분류 아닌 색 기준), dim = 흐리게 그릴 점(범례, wafer 줄 강조 — 나머지는 위에 진하게). */
type Paint={base:Hdr|null;heads:Map<number,Hdr>;view:View;D:D[];sel:D|null;color:(d:D)=>string;ring?:boolean;dim?:((d:D)=>boolean)|null};
function cssVar(el:Element,name:string,fallback:string){return getComputedStyle(el).getPropertyValue(name).trim()||fallback;}
function paintMap(g:CanvasRenderingContext2D,W:number,H:number,o:Paint,el:Element){
  const v=o.view,dia=o.base?.diameter||300,R=dia/2,sc=(Math.min(W,H)-44)/dia*v.k,cx=W/2+v.px,cy=H/2+v.py;
  const line=cssVar(el,'--line-strong','#cfd8e3'),surf=cssVar(el,'--bg-surface','#fff'),waf=cssVar(el,'--grey-50','#f7f9fb'),t2=cssVar(el,'--text-2','#5f6b7a'),brand=cssVar(el,'--brand','#31517c');
  g.fillStyle=surf;g.fillRect(0,0,W,H);
  g.beginPath();g.arc(cx,cy,R*sc,0,Math.PI*2);g.fillStyle=waf;g.fill();g.lineWidth=1.5;g.strokeStyle=line;g.stroke();
  const b=o.base;
  if(b?.pitch&&b.center){
    const [PX,PY]=b.pitch,[CX,CY]=b.center,[OX,OY]=b.origin;g.lineWidth=1;g.fillStyle=surf;g.strokeStyle=line;
    for(const [i,j] of b.plan){
      const x0=(i*PX-CX+OX)/1000,y0=(j*PY-CY+OY)/1000,[ax,ay]=fwd(b,x0,y0),[bx,by]=fwd(b,x0+PX/1000,y0+PY/1000);
      const l=cx+Math.min(ax,bx)*sc,t=cy-Math.max(ay,by)*sc,w=Math.abs(bx-ax)*sc,h=Math.abs(by-ay)*sc;
      g.fillRect(l,t,w,h);g.strokeRect(l+.5,t+.5,w,h);
    }
  }
  if(b&&ORIENT.includes(b.orient)){
    const nx=cx,ny=cy+R*sc;g.beginPath();g.moveTo(nx-7,ny+1);g.lineTo(nx,ny-9);g.lineTo(nx+7,ny+1);g.closePath();
    g.fillStyle=surf;g.fill();g.strokeStyle=line;g.stroke();g.fillStyle=t2;g.font='11px sans-serif';g.fillText('Notch',nx+11,ny-1);
  }
  const pts:Pt[]=[];
  for(const d of o.D){const h=o.heads.get(d.ix);if(!h||!isFinite(d.x)||!isFinite(d.y))continue;const [x,y]=fwd(h,d.x,d.y);pts.push({d,x:cx+x*sc,y:cy-y*sc});}
  const dm=o.dim;
  pts.sort((a,c)=>(dm?+dm(c.d)-+dm(a.d):0)||+a.d.photo-+c.d.photo);
  for(const p of pts){
    const a=dm&&dm(p.d)?.15:1;g.globalAlpha=a;
    g.beginPath();g.arc(p.x,p.y,p.d.photo?3.6:3,0,Math.PI*2);
    if(!p.d.photo&&o.ring){g.lineWidth=1.6;g.strokeStyle=o.color(p.d);g.stroke();}
    else{g.fillStyle=o.color(p.d);if(p.d.photo){g.fill();g.lineWidth=1;g.strokeStyle=surf;g.stroke();}else{g.globalAlpha=a*.8;g.fill();}}
  }
  g.globalAlpha=1;
  const s=o.sel&&pts.find(p=>p.d===o.sel);
  if(s){g.beginPath();g.arc(s.x,s.y,9,0,Math.PI*2);g.lineWidth=2;g.strokeStyle=brand;g.stroke();}
  return {pts,sc,cx,cy,R};
}

/* ------------------------------------------------------------------ 원문 비교(중복 창) */
/** 원문 줄 → 머리(키 = 값 글자) + defect(DEFECTID → DefectRecordSpec 열 이름대로, IMAGELIST = 나머지, 사진 = 바로 앞 TiffFileName). */
function parseRaw(L:string[]){
  const toks:{t:string;l:number}[]=[];const re=/"[^"]*"|;|[^\s;]+/g;
  L.forEach((s,l)=>{for(const m of s.matchAll(re))toks.push({t:m[0],l});});
  const hdr=new Map<string,{v:string;l:number}>(),recs=new Map<string,{r:Record<string,string>;l:number;tl:number}>();
  let i=0,spec:string[]=[],tiff='',tl=-1;
  const semi=(j:number)=>{while(j<toks.length&&toks[j].t!==';')j++;return j;};
  while(i<toks.length){
    const k=toks[i].t,l=toks[i].l;i++;
    if(k===';')continue;
    if(k==='TiffFileName'){const j=semi(i);tiff=toks.slice(i,j).map(x=>x.t).join(' ');tl=l;i=j+1;continue;}
    if(k==='DefectList'&&spec.includes('IMAGECOUNT')){
      const nfix=spec.indexOf('IMAGECOUNT');
      while(i<toks.length&&toks[i].t!==';'){
        if(toks[i].t==='TiffFileName'){const j=semi(i+1);tiff=toks.slice(i+1,j).map(x=>x.t).join(' ');tl=toks[i].l;i=j+1;continue;}
        const row=toks.slice(i,i+nfix+2);if(row.length<nfix+2||row.some(x=>x.t===';'))break;
        const n=parseInt(row[nfix+1].t)||0,r:Record<string,string>={};spec.slice(0,nfix).forEach((c,q)=>{r[c]=row[q].t;});
        r.IMAGECOUNT=row[nfix].t;r.IMAGELIST=toks.slice(i+nfix+1,i+nfix+2+2*n).map(x=>x.t).join(' ');
        const img=+r.IMAGECOUNT>0;r.TiffFileName=img?tiff:'';
        recs.set(r.DEFECTID??String(recs.size+1),{r,l:row[0].l,tl:img?tl:-1});i+=nfix+2+2*n;
      }
      i++;continue;
    }
    const j=semi(i),val=toks.slice(i,j).map(x=>x.t).join(' ');
    if(k==='DefectRecordSpec')spec=toks.slice(i+1,j).map(x=>x.t);
    hdr.set(hdr.has(k)?`${k} (${l+1})`:k,{v:val,l});i=j+1;
  }
  return{hdr,recs};
}
/** 줄 비교(LCS): [A 줄, B 줄, ''|'chg'|'del'|'add']. 같은 앞뒤는 빼고 계산. */
function lineDiff(A:string[],B:string[]){
  let p=0;while(p<A.length&&p<B.length&&A[p]===B[p])p++;
  let s=0;while(s<A.length-p&&s<B.length-p&&A[A.length-1-s]===B[B.length-1-s])s++;
  const a=A.slice(p,A.length-s),b=B.slice(p,B.length-s),n=a.length,m=b.length,out:[number|null,number|null,string][]=[];
  for(let q=0;q<p;q++)out.push([q,q,'']);
  let da:number[]=[],db:number[]=[];
  const flush=()=>{for(let q=0;q<Math.max(da.length,db.length);q++){const x=da[q]??null,y=db[q]??null;out.push([x,y,x!==null&&y!==null?'chg':x!==null?'del':'add']);}da=[];db=[];};
  if(n*m>4_000_000){
    // shortcut: 다른 부분이 아주 크면(약 2,000 줄 × 2,000 줄 넘음) 줄 짝 맞추기 없이 차례대로 나란히, 그런 파일이 나오면 Myers diff 로
    for(let q=0;q<n;q++)da.push(p+q);for(let q=0;q<m;q++)db.push(p+q);flush();
  }else{
    const T=Array.from({length:n+1},()=>new Uint32Array(m+1));
    for(let i=n-1;i>=0;i--)for(let j=m-1;j>=0;j--)T[i][j]=a[i]===b[j]?T[i+1][j+1]+1:Math.max(T[i+1][j],T[i][j+1]);
    let i=0,j=0;
    while(i<n&&j<m){if(a[i]===b[j]){flush();out.push([p+i,p+j,'']);i++;j++;}else if(T[i+1][j]>=T[i][j+1])da.push(p+i++);else db.push(p+j++);}
    while(i<n)da.push(p+i++);while(j<m)db.push(p+j++);flush();
  }
  for(let q=0;q<s;q++)out.push([A.length-s+q,B.length-s+q,'']);
  return out;
}

/* ------------------------------------------------------------------ 값 범위 막대(Defect 대규모 탭 mountRange 와 같은 동작) */
const nice=(sp:number)=>{const e=Math.pow(10,Math.floor(Math.log10(sp/200)));return[1,2,5,10].map(m=>m*e).find(x=>sp/x<=200)||sp;};
function Range({label,unit,span,v0,v1,onChange}:{label:string;unit:string;span:[number,number]|null;v0:number|null;v1:number|null;onChange:(a:number|null,b:number|null)=>void}){
  const [a,setA]=useState(v0),[b,setB]=useState(v1),track=useRef<HTMLSpanElement>(null),drag=useRef<0|1|null>(null),timer=useRef(0);
  useEffect(()=>{if(drag.current===null){setA(v0);setB(v1);}},[v0,v1]);
  const sp=span,fr=(v:number)=>sp?Math.min(1,Math.max(0,(v-sp[0])/(sp[1]-sp[0]))):0,p0=a!=null?fr(a):0,p1=b!=null?fr(b):1,L=(p:number)=>`calc(${p*100}% + ${10-20*p}px)`;
  const commit=(x:number|null,y:number|null,now=false)=>{clearTimeout(timer.current);if(now)onChange(x,y);else timer.current=window.setTimeout(()=>onChange(x,y),200);};
  function setVal(j:0|1,f:number,now=false){
    if(!sp)return;const st=nice(sp[1]-sp[0]),dec=Math.max(0,-Math.floor(Math.log10(st)));
    let v:number|null=(j===0&&f<=0.001)||(j===1&&f>=0.999)?null:+(sp[0]+Math.round(Math.min(1,Math.max(0,f))*(sp[1]-sp[0])/st)*st).toFixed(dec);
    const o=j?a:b;if(v!=null&&o!=null)v=j?Math.max(v,o):Math.min(v,o);
    const na=j===0?v:a,nb=j===1?v:b;setA(na);setB(nb);commit(na,nb,now);
  }
  const at=(x:number)=>{const r=track.current!.getBoundingClientRect();return r.width>20?(x-r.left-10)/(r.width-20):0;};
  function down(e:React.PointerEvent){
    if(!sp||e.button)return;e.preventDefault();const f=at(e.clientX),pv=(j:0|1)=>{const v=j?b:a;return v!=null?(v-sp[0])/(sp[1]-sp[0]):j;};
    drag.current=Math.abs(f-pv(0))<=Math.abs(f-pv(1))?0:1;track.current!.setPointerCapture(e.pointerId);setVal(drag.current,f);
  }
  function key(e:React.KeyboardEvent,j:0|1){
    if(!sp)return;const st=nice(sp[1]-sp[0]),cur=(j?b:a)??sp[j];let v:number;
    if(e.key==='ArrowLeft'||e.key==='ArrowDown')v=cur-st;else if(e.key==='ArrowRight'||e.key==='ArrowUp')v=cur+st;else if(e.key==='Home')v=sp[0];else if(e.key==='End')v=sp[1];else return;
    e.preventDefault();setVal(j,(v-sp[0])/(sp[1]-sp[0]),true);
  }
  const typed=(j:0|1,t:string)=>{const v=t.trim()===''||!isFinite(+t)?null:+t;const na=j===0?v:a,nb=j===1?v:b;setA(na);setB(nb);commit(na,nb);};
  return <label className={'klf-rng'+(a!=null||b!=null?' on':'')}><b>{label}</b>
    <span ref={track} className={'prs'+(sp?'':' off')} onPointerDown={down}
      onPointerMove={e=>{if(drag.current!==null)setVal(drag.current,at(e.clientX));}}
      onPointerUp={()=>{if(drag.current===null)return;drag.current=null;commit(a,b,true);}}>
      {sp&&<><span className="prs-lo">{nv(sp[0])}</span><span className="prs-hi">{nv(sp[1])}</span></>}
      <i className="prs-fill" style={{left:p0?L(p0):'0px',right:p1<1?L(1-p1):'0px'}}/>
      {([0,1] as const).map(j=><span key={j} className="prs-th" tabIndex={0} role="slider" aria-label={`${label} ${j?'최대':'최소'} 막대`}
        aria-valuemin={sp?.[0]} aria-valuemax={sp?.[1]} aria-valuenow={(j?b:a)??sp?.[j]} style={{left:L(j?p1:p0)}} onKeyDown={e=>key(e,j)}><i/></span>)}
    </span>
    <input type="number" step="any" placeholder="최소" aria-label={`${label} 최소`} value={a??''} onChange={e=>typed(0,e.target.value)}/> ~{' '}
    <input type="number" step="any" placeholder="최대" aria-label={`${label} 최대`} value={b??''} onChange={e=>typed(1,e.target.value)}/>
    <span className="prs-u">{unit}</span></label>;
}

const SearchIcon=()=><svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="6.8" cy="6.8" r="4.6" fill="none" stroke="currentColor" strokeWidth="1.8"/><path d="M10.3 10.3 14.2 14.2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/></svg>;

/* ------------------------------------------------------------------ 화면 */
export function KlaWaferMap(){
  const [screen,setScreen]=useState<'pick'|'wafer'>('pick');
  const [root,setRoot]=useState(''),[busy,setBusy]=useState(false),[scan,setScan]=useState<Scan>();
  async function doScan(){
    if(!root.trim())return notify('폴더 경로를 입력하세요.','error');
    setBusy(true);
    try{const r=(await desktop.request('klm_scan',{root:root.trim()}).promise).klamap as Scan;
      if(r.wafers.length){setScan(r);setScreen('wafer');if(r.cancelled)notify('찾기를 멈췄습니다. 그때까지 찾은 .001 만 보입니다.','info');}
      else notify(r.bad.length?`.001 을 읽지 못했습니다 (${r.bad.length}개): ${r.bad[0].why}`:'.001 을 찾지 못했습니다.','error');
    }catch(e){fail(e);}finally{setBusy(false);}
  }
  return <section className="panel wm-panel">
    {screen==='pick'&&<>
      <div className="section-heading"><div><span className="step">KLA</span><h2>Wafer Map</h2></div><span className="count">원본 읽기 전용</span></div>
      <p className="hint">하위 폴더의 .001 을 모두 찾습니다.</p>
      <div className="wme-pickrow">
        <label className="field">폴더 경로<input aria-label="폴더 경로" value={root} onChange={e=>setRoot(e.target.value)} onKeyDown={e=>{if(e.key==='Enter')void doScan();}} placeholder="예: E:\KLA_DATA\2026-07-13\LOT01"/></label>
        <button type="button" disabled={busy} onClick={()=>void pickFolder().then(p=>{if(p)setRoot(p);})}>📁 찾아보기…</button>
        <button type="button" className="primary" disabled={busy||!root.trim()} onClick={()=>void doScan()}>{busy?'찾는 중…':'Wafer 찾기'}</button>
      </div>
      {busy&&<p className="hint" role="status"><span className="spinner" aria-hidden="true"/> 하위 폴더에서 .001 을 찾는 중입니다.{' '}
        <button type="button" onClick={()=>void desktop.request('klm_stop').promise.catch(()=>undefined)}>찾기 멈춤</button></p>}
    </>}
    {screen==='wafer'&&scan&&<LotView key={scan.root+scan.wafers.length} scan={scan} onRestart={()=>{setScan(undefined);setScreen('pick');}}/>}
  </section>;
}

function LotView({scan,onRestart}:{scan:Scan;onRestart:()=>void}){
  const byId=useMemo(()=>new Map(scan.wafers.map(w=>[w.id,w])),[scan]);
  const lots=useMemo(()=>{const m=new Map<string,WInfo[]>();for(const w of scan.wafers){const k=w.lot||'(Lot 없음)';if(!m.has(k))m.set(k,[]);m.get(k)!.push(w);}return m;},[scan]);
  const [lot,setLot]=useState(()=>[...lots.keys()][0]);
  const ws=lots.get(lot)||[];
  const C=useMemo(()=>cassette(ws),[ws]);
  const order=useMemo(()=>[...C.placed,...C.rest],[C]);
  const [on,setOn]=useState<Set<number>>(()=>new Set(C.placed));
  const [cur,setCur]=useState<number|null>(null),kb=useRef(false),rowRefs=useRef(new Map<number,HTMLDivElement>());
  const [data,setData]=useState<Map<number,WData>>(new Map()),loading=useRef(new Set<number>());
  const [flt,setFlt]=useState<Flt>(F0),[fOpen,setFOpen]=useState(true);
  const [qIn,setQIn]=useState(''),[q,setQ]=useState(''),qT=useRef(0);
  const [sel,setSel]=useState<D|null>(null),[view,setView]=useState<View>({k:1,px:0,py:0});
  const [hover,setHover]=useState<ReactNode>(null),[msg,setMsg]=useState<ReactNode>(null);
  const [cmp,setCmp]=useState<{slot:number;b:number}|null>(null),[vw,setVw]=useState<Viewer|null>(null);
  const [saving,setSaving]=useState(false);
  const [ax,setAx]=useState<AxisKey>('cls'),[hi,setHi]=useState<Set<string>>(()=>new Set()),[hov,setHov]=useState<number|null>(null);

  useEffect(()=>{setOn(new Set(C.placed));setCur(null);setSel(null);setView({k:1,px:0,py:0});setHi(new Set());},[lot]); // eslint-disable-line react-hooks/exhaustive-deps

  // 고른 wafer 의 defect 를 엔진 메모리에서 하나씩 받음(한 번 받은 것은 다시 받지 않음).
  useEffect(()=>{
    let stop=false;
    void (async()=>{for(const ix of on){
      if(stop||data.has(ix)||loading.current.has(ix))continue;loading.current.add(ix);
      try{const r=(await desktop.request('klm_wafer',{id:ix}).promise).klamap as {header:Hdr;rows:Row[]};const w=byId.get(ix)!;
        const D=r.rows.map((x,n)=>{const d:D={ix,n,id:num(x[0]),x:num(x[1])/1000,y:num(x[2])/1000,xr:num(x[3]),yr:num(x[4]),i:num(x[5]),j:num(x[6]),xs:num(x[7]),ys:num(x[8]),
          cls:num(x[9]),clu:num(x[10]),ch:num(x[11]),it:num(x[12]),img:x[13],photo:!!x[14],hay:''};
          d.hay=`${w.slot??''} ${w.wafer} ${d.id} ${d.i}, ${d.j} ${d.cls} ${r.header.classes[d.cls]??''} ${d.xs} ${d.ys} ${d.it} ${d.ch} ${d.clu} ${d.photo?'O '+d.img:'X'}`.toLowerCase();return d;});
        setData(m=>new Map(m).set(ix,{h:r.header,D}));
      }catch(e){fail(e);}finally{loading.current.delete(ix);}
    }})();
    return()=>{stop=true;};
  },[on,data,byId]);

  const heads=useMemo(()=>{const m=new Map<number,Hdr>();for(const [k,v] of data)m.set(k,v.h);return m;},[data]);
  const shownIds=useMemo(()=>[...on].sort((a,b)=>a-b),[on]);
  const all=useMemo(()=>shownIds.flatMap(ix=>data.get(ix)?.D??[]),[shownIds,data]);
  const waiting=shownIds.some(ix=>!data.has(ix));
  // 분류 색 = Lot 안 분류 번호 차례대로(같은 Lot 이면 wafer 를 바꿔도 같은 색), 이름 = ClassLookup.
  const {clsColor,clsName}=useMemo(()=>{const nums=new Set<number>(),names:Record<number,string>={};
    for(const ix of ws.map(w=>w.id)){const v=data.get(ix);if(!v)continue;for(const [k,n] of Object.entries(v.h.classes)){nums.add(+k);names[+k]??=n;}for(const d of v.D)nums.add(d.cls);}
    const col:Record<number,string>={};[...nums].filter(isFinite).sort((a,b)=>a-b).forEach((c,i)=>{col[c]=MACH_PAL[i%MACH_PAL.length];});
    return{clsColor:col,clsName:names};},[ws,data]);
  const gray='var(--grey-600)';

  const pass=useMemo(()=>{const words=q.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return(d:D)=>(!words.length||words.every(t=>d.hay.includes(t)))&&!flt.phOff.has(d.photo?'o':'x')
      &&FK.every(([k,,,f])=>{const v=f(d),a=flt[`${k}0`],b=flt[`${k}1`];return(a==null||v>=a)&&(b==null||v<=b);})
      &&!flt.chOff.has(d.ch)&&!flt.clsOff.has(d.cls)&&!flt.cluOff.has(d.clu>0?'in':'out');},[q,flt]);
  const shown=useMemo(()=>all.filter(pass),[all,pass]);
  const dl=useMemo(()=>[...shown].sort((a,b)=>(byId.get(b.ix)!.slot??-1)-(byId.get(a.ix)!.slot??-1)||a.ix-b.ix||a.id-b.id),[shown,byId]);
  const stats=useMemo(()=>{let p=0;for(const d of shown)if(d.photo)p++;return{n:shown.length,m:all.length,p};},[shown,all]);
  const spans=useMemo(()=>{const o:Record<FKey,[number,number]|null>={x:null,y:null,i:null};
    for(const [k,,,f] of FK){let lo=Infinity,hi=-Infinity;for(const d of all){const v=f(d);if(!isFinite(v))continue;if(v<lo)lo=v;if(v>hi)hi=v;}o[k]=lo<hi?[lo,hi]:null;}return o;},[all]);
  const chipN=useMemo(()=>{const c={ch:{} as Record<number,number>,cls:{} as Record<number,number>,clu:{in:0,out:0} as Record<string,number>,ph:{o:0,x:0} as Record<string,number>};
    for(const d of all){c.ch[d.ch]=(c.ch[d.ch]||0)+1;c.cls[d.cls]=(c.cls[d.cls]||0)+1;c.clu[d.clu>0?'in':'out']++;c.ph[d.photo?'o':'x']++;}return c;},[all]);
  const narrow=fOn(flt)||!!q.trim();
  const channels=useMemo(()=>[...new Set([1,2,3,4,...Object.keys(chipN.ch).map(Number)])].filter(isFinite).sort((a,b)=>a-b),[chipN]);
  // 항목 색: 분류 = Lot 분류 색(늘 같음), Slot = 지금 지도에 점이 있는 wafer 차례(카세트 25 → 1, 16장까지 다른 색), 채널 = 채널 번호 차례, 클러스터 = O, X.
  const of=useMemo(():((d:D)=>string)=>ax==='cls'?d=>d.photo?'c'+d.cls:'x':ax==='slot'?d=>'w'+d.ix:ax==='ch'?d=>'h'+d.ch:d=>d.clu>0?'in':'out',[ax]);
  const legN=useMemo(()=>{const m=new Map<string,number>();for(const d of shown){const k=of(d);m.set(k,(m.get(k)||0)+1);}return m;},[shown,of]);
  const items=useMemo(()=>{const items:Item[]=[],P=(i:number)=>MACH_PAL[i%MACH_PAL.length];
    if(ax==='cls'){Object.keys(clsColor).map(Number).sort((a,b)=>a-b).forEach(c=>items.push({k:'c'+c,name:`${c} ${clsName[c]??''}`.trim(),color:clsColor[c]}));items.push({k:'x',name:'사진 없음',color:gray});}
    else if(ax==='slot')order.filter(ix=>legN.get('w'+ix)).forEach((ix,i)=>{const w=byId.get(ix)!;items.push({k:'w'+ix,name:w.kind!=='rev'&&w.slot!==null?`${two(w.slot)} ${w.wafer}`:w.wafer,color:P(i)});});
    else if(ax==='ch')channels.forEach((c,i)=>items.push({k:'h'+c,name:`채널 ${c}`,color:P(i)}));
    else items.push({k:'in',name:'클러스터 O',color:P(0)},{k:'out',name:'클러스터 X',color:P(1)});
    return items;},[ax,clsColor,clsName,order,byId,channels,legN]);
  const col=useMemo(()=>new Map(items.map(x=>[x.k,x.color])),[items]);
  const legItems=items.filter(x=>legN.get(x.k)||x.k==='x');
  const hiOn=new Set([...hi].filter(k=>legN.get(k)));   // 고른 항목 중 지금 점이 있는 것
  const lit=hov!==null&&on.has(hov)?(d:D)=>d.ix===hov:hiOn.size?(d:D)=>hiOn.has(of(d)):null;

  // 선택한 defect 가 빠지면(wafer 해제, 필터) 첫 defect(사진 + 클러스터 → 사진 → 아무것) 로.
  useEffect(()=>{
    if(sel&&on.has(sel.ix)&&data.get(sel.ix)?.D[sel.n]===sel&&pass(sel))return;
    let next:D|null=null;
    for(const ok of [(d:D)=>d.photo&&d.clu>0,(d:D)=>d.photo,()=>true]){next=shown.find(ok)??null;if(next)break;}
    setSel(next);
  },[shown,sel,on,data,pass]);

  function toggle(ix:number){setOn(s=>{const n=new Set(s);if(n.has(ix))n.delete(ix);else n.add(ix);return n;});setCur(ix);kb.current=true;}
  useEffect(()=>{if(kb.current&&cur!==null){kb.current=false;rowRefs.current.get(cur)?.focus({preventScroll:true});}},[cur,on]);
  function rowKey(e:React.KeyboardEvent,ix:number){
    if(e.target!==e.currentTarget)return;
    if(e.key===' '||e.key==='Enter'){e.preventDefault();toggle(ix);return;}
    const k=order.indexOf(ix),to=e.key==='ArrowDown'?order[k+1]:e.key==='ArrowUp'?order[k-1]:undefined;
    if(to===undefined)return;e.preventDefault();kb.current=true;setCur(to);
  }

  /* ---------------- 지도 */
  const box=useRef<HTMLDivElement>(null),cv=useRef<HTMLCanvasElement>(null),geo=useRef<ReturnType<typeof paintMap>|null>(null);
  const [size,setSize]=useState({w:0,h:0});
  useEffect(()=>{const el=box.current;if(!el)return;const ro=new ResizeObserver(()=>setSize({w:el.clientWidth,h:el.clientHeight}));ro.observe(el);return()=>ro.disconnect();},[]);
  const base=shownIds.map(ix=>heads.get(ix)).find(Boolean)??null;
  const realCol=(c:string)=>c.startsWith('var(')?cssVar(box.current!,c.slice(4,-1),'#5f6b7a'):c;
  const paintOpts=():Paint=>({base,heads,view,D:shown,sel,color:d=>realCol(col.get(of(d))||MACH_PAL[0]),ring:ax!=='cls',dim:lit&&(d=>!lit(d))});
  useEffect(()=>{
    const c=cv.current,el=box.current;if(!c||!el||!size.w||!size.h)return;
    const dpr=window.devicePixelRatio||1;c.width=Math.round(size.w*dpr);c.height=Math.round(size.h*dpr);
    const g=c.getContext('2d')!;g.setTransform(dpr,0,0,dpr,0,0);geo.current=paintMap(g,size.w,size.h,paintOpts(),el);
  });
  useEffect(()=>{const el=box.current;if(!el)return;
    const wheel=(e:WheelEvent)=>{e.preventDefault();const b=el.getBoundingClientRect(),mx=e.clientX-b.left-b.width/2,my=e.clientY-b.top-b.height/2;
      setView(v=>{const k=Math.min(80,Math.max(1,v.k*(e.deltaY<0?1.25:.8)));return k===1?{k:1,px:0,py:0}:{k,px:mx-(mx-v.px)*k/v.k,py:my-(my-v.py)*k/v.k};});};
    el.addEventListener('wheel',wheel,{passive:false});return()=>el.removeEventListener('wheel',wheel);},[]);
  const drag=useRef<{x:number;y:number;px:number;py:number;moved:boolean}|null>(null);
  function pmove(e:React.PointerEvent){
    const b=box.current!.getBoundingClientRect(),mx=e.clientX-b.left,my=e.clientY-b.top,dg=drag.current;
    if(dg){const dx=e.clientX-dg.x,dy=e.clientY-dg.y;if(Math.abs(dx)+Math.abs(dy)>4)dg.moved=true;if(dg.moved)setView(v=>({...v,px:dg.px+dx,py:dg.py+dy}));return;}
    const g=geo.current;if(!g||!base){setHover(null);return;}
    const rx=(mx-g.cx)/g.sc,ry=-(my-g.cy)/g.sc;if(Math.hypot(rx,ry)>g.R){setHover(null);return;}
    const [x,y]=inv(base,rx,ry);let die='없음';
    if(base.pitch&&base.center){const i=Math.floor((x*1000+base.center[0]-base.origin[0])/base.pitch[0]),j=Math.floor((y*1000+base.center[1]-base.origin[1])/base.pitch[1]);
      if(base.plan.some(([a,c])=>a===i&&c===j))die=`${i}, ${j}`;}
    setHover(<>die <b>{die}</b>, X <b>{x.toFixed(2)}</b> mm, Y <b>{y.toFixed(2)}</b> mm</>);
  }
  function pup(e:React.PointerEvent){
    const was=drag.current;drag.current=null;if(!was||was.moved||!geo.current)return;
    const b=box.current!.getBoundingClientRect(),mx=e.clientX-b.left,my=e.clientY-b.top;let best:Pt|null=null,bd=100;
    for(const p of geo.current.pts){const d=(p.x-mx)**2+(p.y-my)**2;if(d<=bd){bd=d;best=p;}}
    if(best){setSel(best.d);scrollTo.current=true;}
  }

  /* ---------------- Defect 리스트(보이는 줄만 그림) */
  const list=useRef<HTMLDivElement>(null),[top,setTop]=useState(0),scrollTo=useRef(true);
  const selIdx=sel?dl.indexOf(sel):-1;
  useEffect(()=>{const el=list.current;if(!el||!scrollTo.current||selIdx<0)return;scrollTo.current=false;
    const y=selIdx*ROW_H+30;if(y<el.scrollTop+30||y>el.scrollTop+el.clientHeight-30)el.scrollTop=y-el.clientHeight/2;},[selIdx]);
  const first=Math.max(0,Math.floor(top/ROW_H)-10),last=Math.min(dl.length,first+Math.ceil(440/ROW_H)+20);
  function listKey(e:React.KeyboardEvent){
    if(e.key!=='ArrowDown'&&e.key!=='ArrowUp')return;e.preventDefault();
    const to=dl[Math.max(0,Math.min(dl.length-1,selIdx+(e.key==='ArrowDown'?1:-1)))];if(to){scrollTo.current=true;setSel(to);}
  }

  /* ---------------- 사진(소유자 12-02 "미리 로딩, 바로바로"): 뒤에서 한 장씩(엔진 klm_photo = 작업 스레드, 자리 하나라 동시에 하나만) 받아 둠.
     차례 = 누른 사진 → 리스트(필터, 검색 그대로)에서 고른 줄 아래 1, 위 1, 아래 2 … 최대 PHOTO_AHEAD 장. 넘치면 차례 밖의 오래 안 본 것부터 놓음. */
  const cache=useRef(new Map<string,string>()),failed=useRef(new Set<string>()),want=useRef<D[]>([]),urgent=useRef<D|null>(null);
  const waiters=useRef(new Map<string,((u:string|null)=>void)[]>()),wake=useRef<()=>void>(()=>{});
  const [,setPhotoTick]=useState(0);
  const pkey=(d:D)=>`${d.ix}:${d.img}`;
  useEffect(()=>{
    let alive=true;
    void (async()=>{while(alive){
      const u=urgent.current,d=u&&!cache.current.has(pkey(u))&&!failed.current.has(pkey(u))?u:want.current.find(x=>!cache.current.has(pkey(x))&&!failed.current.has(pkey(x)));
      if(!d){await new Promise<void>(r=>{wake.current=r;});continue;}
      const k=pkey(d);let url:string|null=null;
      try{const r=(await desktop.request('klm_photo',{id:d.ix,name:d.img}).promise).klamap as {data:string};
        const ext=d.img.toLowerCase().split('.').pop();
        url=URL.createObjectURL(new Blob([Uint8Array.from(atob(r.data),c=>c.charCodeAt(0))],{type:ext==='png'?'image/png':ext==='bmp'?'image/bmp':'image/jpeg'}));
        if(!alive){URL.revokeObjectURL(url);return;}
        cache.current.set(k,url);
        const keep=new Set(want.current.map(pkey));
        for(const [ck,cu] of cache.current){if(cache.current.size<=PHOTO_KEEP)break;if(ck!==k&&!keep.has(ck)){URL.revokeObjectURL(cu);cache.current.delete(ck);}}
      }catch(e){if(!alive)return;failed.current.add(k);if(d===urgent.current)notify(errorText(e),'error');}
      if(urgent.current===d)urgent.current=null;
      for(const f of waiters.current.get(k)??[])f(url);waiters.current.delete(k);
      setPhotoTick(t=>t+1);
    }})();
    return()=>{alive=false;wake.current();for(const u of cache.current.values())URL.revokeObjectURL(u);cache.current.clear();};
  },[]);
  useEffect(()=>{
    const ph=dl.filter(d=>d.photo),i=sel?ph.indexOf(sel):-1,out:D[]=[];
    if(i<0)out.push(...ph.slice(0,PHOTO_AHEAD));
    else for(let k=0;out.length<PHOTO_AHEAD&&(i+k<ph.length||i-k>=0);k++){if(i+k<ph.length)out.push(ph[i+k]);if(k&&i-k>=0)out.push(ph[i-k]);}
    want.current=out;if(sel?.photo)urgent.current=sel;wake.current();
  },[dl,sel]);
  /** 사진 주소(받아 둔 것 = 바로, 아니면 맨 앞에 끼워 받음). null = 읽지 못함. */
  function photoUrl(d:D):Promise<string|null>{
    const k=pkey(d),hit=cache.current.get(k);
    if(hit){cache.current.delete(k);cache.current.set(k,hit);return Promise.resolve(hit);}
    if(failed.current.has(k))return Promise.resolve(null);
    return new Promise(res=>{waiters.current.set(k,[...(waiters.current.get(k)??[]),res]);urgent.current=d;wake.current();});
  }
  const selPhoto=sel?.photo?cache.current.get(pkey(sel)):undefined,selFailed=!!sel&&failed.current.has(pkey(sel));

  /* ---------------- 열기(폴더 = 탐색기, 파일 = 읽기 전용 창) */
  const dirBtn=(path:string,label:string)=><button type="button" className="klm-link" title="탐색기에서 폴더 열기" onClick={e=>{e.stopPropagation();void openPath(path);}}>{label}</button>;
  const pre=(L:string[])=><pre className="klm-pre">{L.map((l,i)=><div key={i}><i>{i+1}</i>{l}</div>)}</pre>;
  async function openKlarf(w:WInfo){
    try{const r=(await desktop.request('klm_raw',{kind:'wafer',id:w.id}).promise).klamap as Raw;
      setVw({name:w.file,path:w.path,body:<>{r.truncated&&<p className="hint">파일이 커서 앞부분만 보입니다.</p>}{pre(r.lines)}</>});}catch(e){fail(e);}
  }
  async function openBad(k:number){
    const b=scan.bad[k];
    try{const r=(await desktop.request('klm_raw',{kind:'bad',id:k}).promise).klamap as Raw;
      setVw({name:b.file,path:b.path,body:<><p className="klm-verdict diff">{b.why}</p>{pre(r.lines)}</>});}catch(e){fail(e);}
  }
  async function openPhoto(d:D){
    const w=byId.get(d.ix)!;
    const src=await photoUrl(d);if(!src)return;
    setVw({name:d.img,path:w.dir+'\\'+d.img,body:<div className="klm-photo klm-ph-view"><img src={src} alt={d.img}/></div>});
  }
  const fileBtn=(label:string,open:()=>void)=><button type="button" className="klm-link" title="읽기 전용으로 열기" onClick={e=>{e.stopPropagation();open();}}>{label}</button>;
  const pathOf=(w:WInfo)=><>{dirBtn(w.dir,w.folder||w.dir)}\{fileBtn(w.file,()=>void openKlarf(w))}</>;

  /* ---------------- 저장(보이는 지도 PNG + 보이는 defect CSV, 로컬 KLA WaferMap\) */
  const title=():[string,ReactNode,WInfo|null]=>{
    const n=shownIds.length;if(!n)return['선택한 wafer 없음',null,null];
    if(n===1){const w=byId.get(shownIds[0])!;return[slotName(w),null,w];}
    const allOn=C.placed.length===n&&C.placed.every(i=>on.has(i)),sl=shownIds.map(i=>byId.get(i)!.slot).filter((s):s is number=>s!==null).sort((a,b)=>b-a);
    return[allOn?`Lot ${lot} 전체, wafer ${n}장`:`Lot ${lot}, wafer ${n}장`,allOn?null:sl.length>8?`slot ${sl.slice(0,8).join(', ')} 외 ${sl.length-8}장`:sl.length?`slot ${sl.join(', ')}`:null,null];
  };
  const [tText,tSub,tOne]=title();
  async function save(){
    const el=box.current;if(!el||!size.w)return;setSaving(true);
    try{
      const W=size.w,H=size.h,c=document.createElement('canvas');c.width=W*2;c.height=H*2;const g=c.getContext('2d')!;g.scale(2,2);
      paintMap(g,W,H,{...paintOpts(),sel:null},el);
      const font=getComputedStyle(el).fontFamily,t1=cssVar(el,'--text-1','#1f2937'),t2=cssVar(el,'--text-2','#5f6b7a'),line=cssVar(el,'--line','#e6ebf0'),surf=cssVar(el,'--bg-surface','#fff');
      g.fillStyle=t1;g.font=`700 14px ${font}`;g.fillText(tText,12,22);
      const [nt]=notchTag(base);g.font=`700 12px ${font}`;g.fillStyle=t2;g.fillText(nt,12,H-12);
      const leg=legItems.map(x=>[realCol(x.color),x.name,legN.get(x.k)||0,hiOn.size>0&&!hiOn.has(x.k)] as const),note=ax!=='cls';
      const lw=190,lh=26+leg.length*17+(note?17:0),lx=W-lw-10;g.fillStyle=surf;g.strokeStyle=line;g.fillRect(lx,10,lw,lh);g.strokeRect(lx+.5,10.5,lw,lh);
      g.font=`700 12px ${font}`;g.fillStyle=t1;g.fillText(`범례, ${AXES.find(a=>a[0]===ax)![1]}`,lx+10,27);g.font=`12px ${font}`;
      leg.forEach(([col,txt,n,dim],k)=>{const y=44+k*17;g.globalAlpha=dim?.4:1;g.fillStyle=col;g.beginPath();g.arc(lx+14,y-4,4.5,0,Math.PI*2);g.fill();g.fillStyle=t1;g.fillText(txt.length>20?txt.slice(0,19)+'…':txt,lx+26,y);
        g.fillStyle=t2;const s=fmt(n);g.fillText(s,lx+lw-10-g.measureText(s).width,y);});
      g.globalAlpha=1;if(note){g.fillStyle=t2;g.fillText('● 사진 있음, ○ 사진 없음',lx+10,44+leg.length*17);}
      const png=c.toDataURL('image/png').split(',')[1],w=tOne;
      const name=w?`${w.lot}_S${w.slot??'-'}_${w.wafer}`:`${lot}_wafer${shownIds.length}장`;
      const r=(await desktop.request('klm_save',{name:name.replace(/[\\/:*?"<>|]/g,'_'),png,picks:shown.map(d=>[d.ix,d.n])}).promise).klamap as {png:string;csv:string;folder:string};
      const fn=(p:string)=>p.split(/[\\/]/).pop();
      setMsg(<>{narrow?`필터 적용 defect ${fmt(stats.n)}개, `:''}저장함: {dirBtn(r.folder,'KLA WaferMap')}\<code>{fn(r.png)}</code>, <code>{fn(r.csv)}</code></>);
      notify(`저장했습니다: ${fn(r.png)}, ${fn(r.csv)}`,'ok');
    }catch(e){fail(e);}finally{setSaving(false);}
  }

  /* ---------------- 창 닫기(Esc), 처음 초점 = ✕ */
  const closeRef=useRef<HTMLButtonElement>(null),dupRet=useRef<number|null>(null);
  useEffect(()=>{if(!vw&&!cmp)return;closeRef.current?.focus({preventScroll:true});
    const k=(e:KeyboardEvent)=>{if(e.key!=='Escape')return;e.preventDefault();if(vw)setVw(null);else closeCmp();};
    document.addEventListener('keydown',k);return()=>document.removeEventListener('keydown',k);}); // eslint-disable-line react-hooks/exhaustive-deps
  function closeCmp(){const s=dupRet.current;setCmp(null);requestAnimationFrame(()=>{if(s!==null)document.querySelector<HTMLButtonElement>(`.klm-dup[data-dup="${s}"]`)?.focus({preventScroll:true});});}

  const kinds=(k:Kind)=>order.filter(ix=>byId.get(ix)!.kind===k).length;
  const dupN=C.dups.reduce((a,d)=>a+d.length,0);
  const sub=[...new Set(ws.map(w=>w.kind==='rev'?`리뷰, ${w.layer}`:w.kind==='org'?'원본':'알 수 없음'))].join(', ');
  const total=C.placed.reduce((a,ix)=>a+byId.get(ix)!.n,0);
  const [nt,nunk]=notchTag(base);
  const fn=fCount(flt);
  const cnt=(w:WInfo)=>w.n?<span className="klm-cnt"><span><i className="klm-dot" style={{background:'var(--accent)'}}/>{fmt(w.photos)}</span><span><i className="klm-dot" style={{background:gray}}/>{fmt(w.n-w.photos)}</span></span>:<span className="klm-cnt">없음</span>;
  const row=(ix:number,sn:string,i:number)=>{const w=byId.get(ix)!,nd=i>=0?C.dups[i].length:0;
    return <div key={ix} ref={el=>{if(el)rowRefs.current.set(ix,el);else rowRefs.current.delete(ix);}} className={'klm-row'+(on.has(ix)?' on':'')+(ix===cur?' cur':'')}
      role="option" aria-selected={on.has(ix)} tabIndex={ix===(cur??order[0])?0:-1} title={(w.folder?w.folder+'\\':'')+w.file} onClick={()=>toggle(ix)} onKeyDown={e=>rowKey(e,ix)} onMouseEnter={()=>setHov(ix)} onMouseLeave={()=>setHov(h=>h===ix?null:h)}>
      <input type="checkbox" className="klm-ck" checked={on.has(ix)} aria-label={w.wafer} tabIndex={-1} onClick={e=>e.stopPropagation()} onChange={()=>toggle(ix)}/>
      <span className="sn">{sn}</span>
      <span className="klm-id"><b>{w.wafer}</b>{nd>0&&<button type="button" className="klm-dup" data-dup={i} title={`같은 slot 의 .001 이 ${nd+1}개, 눌러서 비교`}
        onClick={e=>{e.stopPropagation();dupRet.current=i;setCmp({slot:i,b:0});}}>중복</button>}</span>{cnt(w)}</div>;};
  const chip=(key:string,on:boolean,label:string,n:number,flip:()=>void,dot?:string)=><label key={key} className={'klf-chip'+(on?'':' off')}>
    <input type="checkbox" className="klm-ck" checked={on} aria-label={label} onChange={flip}/>{dot&&<i className="klm-dot" style={{background:dot}}/>}<span className="nm">{label}</span><em>{fmt(n||0)}</em></label>;
  const flip=<T,>(k:'chOff'|'clsOff'|'cluOff'|'phOff',v:T)=>()=>setFlt(f=>{const s=new Set(f[k] as Set<T>);if(s.has(v))s.delete(v);else s.add(v);return{...f,[k]:s};});
  const noteTxt=narrow?`${fOn(flt)&&q.trim()?'필터, 검색':fOn(flt)?'필터':'검색'}에 맞는 defect ${fmt(stats.n)} / ${fmt(stats.m)}개`:`필터 없음, defect ${fmt(stats.m)}개`;
  const selW=sel?byId.get(sel.ix)!:null;

  return <>
    <div className="section-heading"><div><span className="step">KLA</span><h2>Wafer Map</h2></div><span className="count">wafer {fmt(order.length)}장</span></div>
    <div className="wme-listbar"><p className="hint" style={{margin:0}}>폴더 <code>{dirBtn(scan.root,scan.root)}</code></p>
      <button type="button" style={{marginLeft:'auto'}} onClick={onRestart}>⟲ 새로 시작하기</button></div>
    <div className="klm-sum">
      <div>{kindTag('org')} {kinds('org')}장 {kindTag('rev')} {kinds('rev')}장 {kinds('unk')>0&&<>{kindTag('unk')} {kinds('unk')}장</>} {dupN>0&&<><span className="klm-kind unk">중복</span> {dupN}개</>}</div>
      <div>{scan.bad.length>0&&<details className="klm-bad"><summary>읽지 못한 파일 {scan.bad.length}개</summary>
        {scan.bad.map((b,k)=><p key={k}><code>{dirBtn(b.folder,b.folder.slice(scan.root.length).replace(/^[\\/]/,'')||b.folder)}\{fileBtn(b.file,()=>void openBad(k))}</code>: {b.why}</p>)}</details>}</div>
    </div>
    <div className="klm-two" style={{['--maph' as string]:'600px'}}>
      <div className="klm-lot">
        <div className="klm-lot-head">{lots.size>1?<select aria-label="Lot" value={lot} onChange={e=>setLot(e.target.value)}>{[...lots.keys()].map(k=><option key={k} value={k}>Lot {k}</option>)}</select>:<b>Lot {lot}</b>}
          <span>{sub}, wafer {C.placed.length}장, defect {fmt(total)}</span></div>
        <div className="klm-tools"><button type="button" className="wme-tb" onClick={()=>setOn(new Set(C.placed))}>전체 선택</button>
          <button type="button" className="wme-tb" onClick={()=>setOn(new Set())}>전체 해제</button><em>{on.size}장 선택</em></div>
        <div className="klm-rows" role="listbox" aria-label="wafer" aria-multiselectable="true">
          {C.cells.map((ix,i)=>ix===null?<div key={'e'+i} className="klm-row empty" aria-label={`slot ${two(C.size-i)} 없음`}/>:row(ix,two(C.size-i),i))}
          {C.rest.map(ix=>row(ix,'–',-1))}</div>
      </div>
      <div className="klm-mapcol">
        <header className="wme-head"><div className="wme-title"><h3>{tText}</h3>{tOne?<p>{pathOf(tOne)}</p>:tSub?<p>{tSub}</p>:null}</div>
          <div className="wme-actions"><button type="button" className="primary" disabled={!on.size||saving||waiting} onClick={()=>void save()}>{saving?'저장 중…':'💾 저장'}</button></div></header>
        <div className="wme-bar" role="toolbar" aria-label="지도 도구"><span className="klm-bar-l">구분</span>
          <div className="wme-seg" role="radiogroup" aria-label="구분 기준">{AXES.map(([k,t])=><button key={k} type="button" role="radio" aria-checked={ax===k} className={ax===k?'on':''}
            onClick={()=>{setAx(k);setHi(new Set());}}>{t}</button>)}</div><span className="wme-sep" aria-hidden="true"/>
          <button type="button" className="wme-tb" title="휠 = 확대, 끌기 = 이동" onClick={()=>setView({k:1,px:0,py:0})}>⤢ 전체 보기</button>
          <span className="wme-zoom">확대 {view.k.toFixed(1)}×</span></div>
        <div className="wme-canvas" style={{background:'var(--bg-surface)'}}>
          <span className={'klm-tag'+(nunk?' unk':'')}>{nt}</span>
          {!on.size?<p className="klm-empty-map">선택한 wafer 없음</p>:waiting&&!all.length?<p className="klm-empty-map">wafer 읽는 중…</p>:null}
          <div className="klm-map" ref={box} onPointerDown={e=>{drag.current={x:e.clientX,y:e.clientY,px:view.px,py:view.py,moved:false};box.current!.setPointerCapture(e.pointerId);}}
            onPointerMove={pmove} onPointerUp={pup} onPointerLeave={()=>{if(!drag.current)setHover(null);}}><canvas ref={cv} role="img" aria-label="wafer map"/></div>
          {on.size>0&&<div className="klm-leg"><b>범례, {AXES.find(a=>a[0]===ax)![1]}</b><ul className="klm-legend" aria-label="범례 (누르면 진하게, 여러 개 가능, 다시 누르면 뺌)">
            {legItems.map(x=><li key={x.k} className={hiOn.size&&!hiOn.has(x.k)?'dim':''}><button type="button" aria-pressed={hiOn.has(x.k)} title={x.name+(hiOn.has(x.k)?', 다시 누르면 뺌':', 누르면 진하게 (여러 개 가능)')}
              onClick={()=>setHi(h=>{const n=new Set(h);if(n.has(x.k))n.delete(x.k);else n.add(x.k);return n;})}><i style={{background:x.color}}/><span>{x.name}</span><em>{fmt(legN.get(x.k)||0)}</em></button></li>)}</ul>
            {ax!=='cls'&&<p className="klm-leg-note">● 사진 있음, ○ 사진 없음</p>}</div>}
        </div>
        <div className="wme-status" role="status"><span className="wme-hover">{msg??hover}</span>
          <span className="wme-counts">wafer {on.size}장, Defect <b>{fmt(stats.n)}</b>{narrow?` / ${fmt(stats.m)}`:''}, 사진 {fmt(stats.p)}</span></div>
      </div>
    </div>

    <div className={'klm-flt'+(fOpen?'':' closed')} role="group" aria-label="필터">
      <div className="klf-head"><button type="button" className="klf-tog" aria-expanded={fOpen} aria-controls="klfBody" onClick={()=>setFOpen(x=>!x)}>
        <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>필터{fn>0&&<em className="klf-n">{fn}</em>}</button>
        <span className="note">{noteTxt}</span><button type="button" className="wme-tb" onClick={()=>setFlt(F0())}>필터 지우기</button></div>
      <div className="klf-body" id="klfBody" hidden={!fOpen}>
        <div className="frow"><span className="fh">값 범위</span><div className="fb frng">{FK.map(([k,t,u])=><Range key={k} label={t} unit={u} span={spans[k]} v0={flt[`${k}0`]} v1={flt[`${k}1`]}
          onChange={(a,b)=>setFlt(f=>({...f,[`${k}0`]:a,[`${k}1`]:b}))}/>)}</div></div>
        <div className="frow"><span className="fh">사진 (IMAGECOUNT)</span><div className="fb"><div className="klf-chips">{([['o','O'],['x','X']] as const).map(([v,t])=>chip(v,!flt.phOff.has(v),t,chipN.ph[v],flip('phOff',v)))}</div></div></div>
        <div className="frow"><span className="fh">분류 (CLASSNUMBER)</span><div className="fb"><div className="klf-chips">{Object.keys(chipN.cls).map(Number).sort((a,b)=>a-b).map(c=>chip('c'+c,!flt.clsOff.has(c),`${c} ${clsName[c]??''}`.trim(),chipN.cls[c],flip('clsOff',c),clsColor[c]))}
          {!Object.keys(chipN.cls).length&&<span className="hint">선택한 wafer 없음</span>}</div></div></div>
        <div className="frow"><span className="fh">클러스터 (CLUSTER NUMBER)</span><div className="fb"><div className="klf-chips">{([['in','O'],['out','X']] as const).map(([v,t])=>chip(v,!flt.cluOff.has(v),t,chipN.clu[v],flip('cluOff',v)))}</div></div></div>
        <div className="frow"><span className="fh">채널 (CHANNEL ID)</span><div className="fb"><div className="klf-chips">{channels.map(c=>chip('h'+c,!flt.chOff.has(c),String(c),chipN.ch[c],flip('chOff',c)))}</div></div></div>
      </div>
    </div>

    <div className="klm-below">
      <div className="klm-card"><h4>Defect 리스트<em>{fmt(dl.length)}개</em></h4>
        <div className="klm-ls" role="search"><label className={'lsq'+(qIn.trim()?' on':'')}><SearchIcon/>
          <input type="search" placeholder="찾기: Slot, DEFECTID, 분류, 사진 이름 … (여러 단어 = 모두 포함)" aria-label="Defect 검색" value={qIn}
            onChange={e=>{const v=e.target.value;setQIn(v);clearTimeout(qT.current);qT.current=window.setTimeout(()=>setQ(v),300);}}
            onKeyDown={e=>{if(e.key==='Enter'){clearTimeout(qT.current);setQ(qIn);}else if(e.key==='Escape'&&qIn){e.preventDefault();e.stopPropagation();clearTimeout(qT.current);setQIn('');setQ('');}}}/></label></div>
        <div className="klm-dlist" ref={list} tabIndex={0} aria-label="defect 리스트" onScroll={e=>setTop(e.currentTarget.scrollTop)} onKeyDown={listKey}>
          <table className="tbl"><thead><tr><th>Slot</th><th>DEFECTID</th><th>die</th><th>분류</th><th>크기 (µm)</th><th>INTENSITY</th><th>채널</th><th style={{textAlign:'center'}}>사진</th></tr></thead>
            <tbody>{first>0&&<tr className="sp" aria-hidden="true"><td colSpan={8} style={{height:first*ROW_H}}/></tr>}
              {dl.slice(first,last).map(d=>{const w=byId.get(d.ix)!;return <tr key={d.ix+':'+d.n} className={d===sel?'sel':''} onClick={()=>setSel(d)}>
                <td>{w.slot??'–'}</td><td>{d.id}</td><td>{d.i}, {d.j}</td><td title={`${d.cls} ${clsName[d.cls]??''}`}><i className="klm-dot" style={{background:d.photo?clsColor[d.cls]:gray}}/>{d.cls}</td>
                <td>{d.xs} × {d.ys}</td><td>{d.it}</td><td>{d.ch}</td><td className="klm-ox">{d.photo?'O':'X'}</td></tr>;})}
              {last<dl.length&&<tr className="sp" aria-hidden="true"><td colSpan={8} style={{height:(dl.length-last)*ROW_H}}/></tr>}</tbody></table>
          {!dl.length&&<p className="hint" style={{margin:10}}>{waiting?'wafer 읽는 중…':'맞는 defect 가 없습니다.'}</p>}
        </div></div>
      <div className="klm-card"><div className="klm-info">{!sel||!selW?<><h4 style={{margin:0,fontSize:14}}>사진, 사진 정보</h4><p className="hint" style={{margin:'6px 0 0'}}>점이나 리스트 줄을 누르세요.</p></>:<>
        <h4 style={{margin:'0 0 8px',fontSize:14}}>DEFECTID {sel.id}<em>{slotName(selW)}</em></h4>
        <div className="klm-photo klm-ph-big">{sel.photo?(selPhoto?<button type="button" title="크게 보기" onClick={()=>void openPhoto(sel)}><img src={selPhoto} alt={sel.img}/></button>:selFailed?'사진을 읽지 못함':'사진 읽는 중…')
          :sel.img?'사진 파일이 폴더에 없음':'사진 없음, .001 에만 있는 defect'}</div>
        <dl className="klm-dl2"><dt>Wafer</dt><dd>{slotName(selW)}</dd><dt>사진</dt><dd>{sel.img?(sel.photo?fileBtn(sel.img,()=>void openPhoto(sel)):<>{sel.img} (폴더에 없음)</>):'없음'}</dd>
          <dt>die</dt><dd>{sel.i}, {sel.j}</dd><dt>위치</dt><dd>{sel.x.toFixed(3)}, {sel.y.toFixed(3)} mm</dd><dt>die 안</dt><dd>{sel.xr.toFixed(1)}, {sel.yr.toFixed(1)} µm</dd>
          <dt>크기</dt><dd>{sel.xs} × {sel.ys} µm</dd><dt>INTENSITY</dt><dd>{sel.it}</dd><dt>채널</dt><dd>{sel.ch}</dd>
          <dt>분류</dt><dd>{sel.cls} {clsName[sel.cls]??''}{!sel.photo&&selW.kind==='rev'?' (클러스터 값)':''}</dd><dt>클러스터</dt><dd>{sel.clu||'없음'}</dd></dl></>}</div></div>
    </div>

    {cmp&&createPortal(<Compare byId={byId} a={C.cells[cmp.slot]!} bs={C.dups[cmp.slot]} b={cmp.b} onB={b=>setCmp({...cmp,b})} onClose={closeCmp} closeRef={closeRef}
      pathOf={pathOf}/>,document.body)}
    {vw&&createPortal(<div className="wm-viewer" role="dialog" aria-modal="true" aria-label="원문 보기" onClick={e=>{if(e.target===e.currentTarget)setVw(null);}}><div className="wm-viewer-box klm-vw">
      <div className="wme-dlg-h"><div><h3>{vw.name}<span className="klm-ro">읽기 전용</span></h3><p>{vw.path}</p></div><button type="button" className="wme-x" ref={closeRef} aria-label="닫기" onClick={()=>setVw(null)}>✕</button></div>
      <div className="wme-dlg-b">{vw.body}</div>
      <div className="wme-dlg-f"><button type="button" onClick={()=>void openPath(vw.path,true)}>📂 폴더에서 보기</button><button type="button" onClick={()=>setVw(null)}>닫기</button></div></div></div>,document.body)}
  </>;
}

/* ------------------------------------------------------------------ [중복] 비교 창(위 = 차이점, 아래 = 원문 A, B 나란히) */
function Compare({byId,a,bs,b,onB,onClose,closeRef,pathOf}:{byId:Map<number,WInfo>;a:number;bs:number[];b:number;onB:(b:number)=>void;onClose:()=>void;
  closeRef:React.RefObject<HTMLButtonElement|null>;pathOf:(w:WInfo)=>ReactNode}){
  const A=byId.get(a)!,B=byId.get(bs[b]??bs[0])!;
  const [raw,setRaw]=useState<{a:string[];b:string[]}|null>(null),[flash,setFlash]=useState(-1),rawBox=useRef<HTMLDivElement>(null);
  useEffect(()=>{let stop=false;setRaw(null);
    void Promise.all([A.id,B.id].map(id=>desktop.request('klm_raw',{kind:'wafer',id}).promise.then(r=>(r.klamap as Raw).lines)))
      .then(([x,y])=>{if(!stop)setRaw({a:x,b:y});}).catch(e=>{if(!stop)fail(e);});return()=>{stop=true;};},[A.id,B.id]);
  const res=useMemo(()=>{if(!raw)return null;
    const pa=parseRaw(raw.a),pb=parseRaw(raw.b),diffs:[string,string,string,number,number][]=[];
    for(const k of new Set([...pa.hdr.keys(),...pb.hdr.keys()])){const x=pa.hdr.get(k),y=pb.hdr.get(k);if(x?.v!==y?.v)diffs.push([k,x?.v??'없음',y?.v??'없음',x?.l??-1,y?.l??-1]);}
    let same=0,chg=0,oA=0,oB=0;
    for(const [id,x] of pa.recs){const y=pb.recs.get(id);if(!y){oA++;diffs.push([`DEFECTID ${id}`,'있음','없음',x.l,-1]);continue;}let c=false;
      for(const k of new Set([...Object.keys(x.r),...Object.keys(y.r)]))if(k!=='DEFECTID'&&x.r[k]!==y.r[k]){c=true;const tf=k==='TiffFileName';diffs.push([`DEFECTID ${id}, ${k}`,x.r[k]||'없음',y.r[k]||'없음',tf?x.tl:x.l,tf?y.tl:y.l]);}
      if(c)chg++;else same++;}
    for(const [id,y] of pb.recs)if(!pa.recs.has(id)){oB++;diffs.push([`DEFECTID ${id}`,'없음','있음',-1,y.l]);}
    const ident=raw.a.join('\n')===raw.b.join('\n'),dsame=!chg&&!oA&&!oB;
    const verdict:[string,string]=ident?['두 파일 내용이 같습니다','']:dsame?['defect 는 같고, 헤더만 다릅니다','']:[`defect 가 다릅니다: 같음 ${same}, 값 다름 ${chg}, A 에만 ${oA}, B 에만 ${oB}`,'diff'];
    const LD=lineDiff(raw.a,raw.b),rowA:number[]=[],rowB:number[]=[];LD.forEach(([i,j],r)=>{if(i!==null)rowA[i]=r;if(j!==null)rowB[j]=r;});
    return{diffs,verdict,LD,rowA,rowB,na:pa.recs.size,nb:pb.recs.size};},[raw]);
  function jump(r:number){const tr=rawBox.current?.querySelector<HTMLTableRowElement>(`tr[data-r="${r}"]`);if(!tr)return;tr.scrollIntoView({block:'center'});setFlash(r);window.setTimeout(()=>setFlash(f=>f===r?-1:f),1400);}
  const jumpBtn=(la:number,lb:number)=>{if(!res)return null;const r=la>=0?res.rowA[la]:res.rowB[lb];if(r===undefined)return null;
    return <button type="button" className="klm-jump" onClick={()=>jump(r)}>{[la>=0?'A '+(la+1):'',lb>=0?'B '+(lb+1):''].filter(Boolean).join(', ')}</button>;};
  return <div className="wm-viewer" role="dialog" aria-modal="true" aria-label="중복 파일 비교" onClick={e=>{if(e.target===e.currentTarget)onClose();}}><div className="wm-viewer-box klm-cmp">
    <div className="wme-dlg-h"><div><h3>중복 파일 비교, {slotName(A)}</h3><p>A = 지도에 쓰는 파일, B = 같은 slot 의 다른 파일</p></div>
      <button type="button" className="wme-x" ref={closeRef} aria-label="닫기" onClick={onClose}>✕</button></div>
    <div className="wme-dlg-b">
      {!res?<p className="hint" role="status"><span className="spinner" aria-hidden="true"/> 두 파일을 읽는 중입니다.</p>:<>
      <section><h4>차이점</h4><p className={'klm-verdict '+res.verdict[1]}>{res.verdict[0]}</p>
        <div className="klm-cmp-two"><table className="tbl" aria-label="파일"><thead><tr><th/><th>A</th><th>B{bs.length>1&&<>{' '}<select aria-label="B 파일" value={b} onChange={e=>onB(+e.target.value)}>
          {bs.map((ix,k)=><option key={ix} value={k}>{byId.get(ix)!.folder||byId.get(ix)!.file}</option>)}</select></>}</th></tr></thead><tbody>
          <tr><th>파일</th><td><code>{pathOf(A)}</code></td><td><code>{pathOf(B)}</code></td></tr>
          <tr><th>구분</th><td>{kindTag(A.kind)}</td><td>{kindTag(B.kind)}</td></tr>
          <tr><th>크기</th><td>{fmt(A.size)} byte</td><td>{fmt(B.size)} byte</td></tr>
          <tr><th>defect</th><td>{res.na}, 사진 {A.photos}</td><td>{res.nb}, 사진 {B.photos}</td></tr></tbody></table>
          {res.diffs.length?<table className="tbl klm-diff" aria-label="차이"><thead><tr><th>변수</th><th>A</th><th>B</th><th>원문 줄</th></tr></thead><tbody>
            {res.diffs.map((r,k)=><tr key={k}><td>{r[0]}</td><td>{r[1]}</td><td>{r[2]}</td><td>{jumpBtn(r[3],r[4])}</td></tr>)}</tbody></table>:<p className="hint">차이 없음</p>}</div></section>
      <section><h4>원문</h4><div className="klm-raw-key"><span><i style={{background:'var(--amber-50)'}}/>다름</span><span><i style={{background:'var(--red-50)'}}/>A 에만</span><span><i style={{background:'var(--accent-weak)'}}/>B 에만</span></div>
        <div className="klm-raw" ref={rawBox}><table><colgroup><col style={{width:44}}/><col/><col style={{width:44}}/><col/></colgroup>
          <thead><tr><th/><th>A, {A.file}</th><th/><th>B, {B.file}</th></tr></thead>
          <tbody>{res.LD.map(([i,j,t],r)=><tr key={r} data-r={r} className={t+(flash===r?' flash':'')}><td className="n">{i!==null?i+1:''}</td><td>{i!==null?raw!.a[i]:''}</td>
            <td className="n">{j!==null?j+1:''}</td><td>{j!==null?raw!.b[j]:''}</td></tr>)}</tbody></table></div></section></>}
    </div>
    <div className="wme-dlg-f"><button type="button" onClick={onClose}>닫기</button></div></div></div>;
}
