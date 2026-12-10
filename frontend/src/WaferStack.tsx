import {Fragment,useEffect,useMemo,useRef,useState} from 'react';
import type {ReactNode} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {createPortal} from 'react-dom';
import * as R6 from 'virtual:rev6core';
import type {XlPic} from 'virtual:rev6core';
import {PopWin,PhotoView} from './KlaPhotoWin';
import type {PwItem} from './KlaPhotoWin';
import {origPic} from './CamtekDefectClass';
import {Range} from './KlaWaferMap';
import {MACH_PAL} from './batchData';
import {LayerStack,Fly,useStack,stackOf,DISK,SR,SHORT,tok} from './WaferStackStack';
import type {Stack,FlyInfo} from './WaferStackStack';
import {desktop,errorText,pickFolder} from './desktop';
import {notify} from './ui';
import {openPath} from './OpenPath';
import {LabPanel,LabToggle,labStored} from './WaferStackLab';
import './defectparts.css';
import './waferstack.css';

/* Wafer Stack (TB500, 맨 위 탭 TB500 Review 조회 옆, Mini 포함 1A). 엔진 = param_manager/desktop_waferstack.py(계산 = waferstack.py).
   겉모습 = 시안(docs/design/WaferStack_전체과정_시안.html 1 폴더 불러오기, docs/feature/WaferStack_자동보정.html 의 화면 = 2 Wafer Stack 세 칸),
   합치기 계획 = docs/feature/WaferStack_계획.md 8절. CSS = waferstack.css(토큰만).
   차례: 1 Lot 폴더 → Layer 마다 폴더 하나(이 PC 기억) → [Wafer Stack 열기] → 2 확인 필요 카드, Layer 리스트 | Layer 매칭 리스트, Top view, 사진 리스트
   → 사진 매칭 → 관통 사슬 → [Status 저장]. */

type Folder={name:string;layer:string;kind:string;star:boolean};
type Open={lot:string;name:string;folders:Folder[];choice:Record<string,string>;stages:string[];remembered:boolean|null};
type Layer={key:string;folder:string;path:string;kind:string;eq:string;files:number;n:number;bad:string[];nbad:number;tools:string[];wafers:string[];maps:Record<string,[number,number][]>;
  pitch:[number,number]|null;pitchHow:string};   // Die 크기 µm(장비 값 | 다른 Layer | 어림)
type Card={lo:number;cands:[number,number][]};
type Count={N:number;t:number;c:number;p:number;a:number;n:number};
type Pair={id:string;lo:string;up:string;loTool:string;upTool:string;wafers:string[];st:string;far:boolean;status:string;text:string;why:string;
  F:{c:[number,number];spots:number;wafers:number;defs:number}|null;corr:[number,number]|null;mode:string|null;applied:boolean;
  picks:[number,number|null][];spot:[number,number];cards:Card[];count:Count;need:boolean};
type Res={st:string;lo:(number|null)[];dd:(number|null)[]};
type Chain={root:[string,number];steps:{layer:string;defects:number[];dashed:boolean}[]};
type Cfg={cand:number;judge:number;chk:number};
type Result={lot:string;name:string;layers:Layer[];skipped:string[];pairs:Pair[];res:Record<string,Res>;
  base:Record<string,Record<string,[number|null,number|null]>>;chains:Chain[];cfg:Cfg;cfg0:Cfg;
  fixed:{circ:number;incl:number;minDef:number;minWaf:number;border:number};msg:string;changed:string[];k2c:[number,number]};
// 결함 줄 = [Wafer, Die X, Die Y, Cam x, Cam y, 분류, 사진 이름, Recipe, 재리뷰(_Engr), 호기, 원래 값]
type Row=[string,number,number,number|null,number|null,string,string,unknown,number,string,unknown[]];
type Rows=Record<string,{raw:string[];rows:Row[]}>;
type Pick=Record<number,number|null|undefined>;   // 기준 사진(아래 결함 번호) → 위 결함 번호 | null(매칭 없음) | undefined(안 고름)

const ST:Record<string,string>={t:'관통',c:'확인 필요',p:'위치 없음',a:'맵이 다름',n:'관통 아님'};
const KIND:Record<string,string>={base:'1차',rescan:'재스캔',rereview:'재리뷰',skip:'Skip'};
const LKIND:Record<string,string>={kla:'KLA',cam_scan:'Cam 스캔',cam_rev:'Cam 리뷰',empty:'자료 없음'};
const CFG:[keyof Cfg,string,string][]=[
  ['cand','사진 매칭 후보 범위','자동 보정: 기본 값으로 옮긴 뒤 같은 Die 매칭 중 이 거리 안만 보정 초점 찾기에 씀. 안에 매칭 없음 = Die 전체에서 다시 찾음'],
  ['judge','관통 판정 범위','보정한 자리에서 같은 Wafer, 같은 Die 의 가장 가까운 아래 Layer 결함이 이 안 = 관통'],
  ['chk','수동 보정시 사진 매칭 후보 범위','자동 보정 안 된 Layer 매칭: 기본 값 자리에서 이 안 = 확인 필요, 사진 매칭 창의 후보 사진']];
const num=(v:number|null|undefined,d=1)=>v===null||v===undefined?'-':v.toLocaleString('ko-KR',{maximumFractionDigits:d,minimumFractionDigits:d});
const xy=(p:[number|null,number|null]|null|undefined)=>p?`(${num(p[0])}, ${num(p[1])})`:'-';
const keyOf=(L:string,i:number)=>L+'#'+i;
const cnt=(s:string,c:string)=>{let n=0;for(const x of s)if(x===c)n++;return n;};

// 사진: 엔진 'wsphoto' 자리는 하나라 차례대로 받음, Lot 을 다시 읽으면 비움
const photos=new Map<string,string>();
let photoQ:Promise<unknown>=Promise.resolve();
function getPhoto(layer:string,i:number):Promise<string>{
  const k=keyOf(layer,i),got=photos.get(k);
  if(got!==undefined)return Promise.resolve(got);
  const p=photoQ.then(async()=>{
    const r=(await desktop.request('ws_photo',{layer,i}).promise).waferstack as {mime:string;data:string};
    const s=`data:${r.mime};base64,${r.data}`;photos.set(k,s);return s;});
  photoQ=p.catch(()=>undefined);
  return p;
}
/** 사진 한 장. thumb = 리스트 작은 칸(보일 때만 받음), 아니면 사진 매칭 창 칸 */
function Photo({layer,i,name,thumb,now}:{layer:string;i:number;name:string;thumb?:boolean;now?:boolean}){
  const [src,setSrc]=useState(photos.get(keyOf(layer,i)));
  const [err,setErr]=useState('');
  const [seen,setSeen]=useState(!thumb||!!now);   // now = 새 창 안(IntersectionObserver 가 원래 창 화면만 봄)
  const box=useRef<HTMLElement>(null);
  useEffect(()=>{if(seen||!box.current)return;
    const io=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting)){setSeen(true);io.disconnect();}},{rootMargin:'200px'});
    io.observe(box.current);return()=>io.disconnect();},[seen]);
  useEffect(()=>{if(!name||src||!seen)return;let live=true;
    getPhoto(layer,i).then(s=>{if(live)setSrc(s);},e=>{if(live)setErr(errorText(e));});return()=>{live=false;};},[layer,i,name,src,seen]);
  if(!name)return <span className={'ws-nophoto'+(thumb?' thumb':'')}>사진 없음</span>;
  return <figure ref={box} className={'ws-photo'+(thumb?' thumb':'')} title={name}>{src?<img src={src} alt={name}/>:<span className="ws-ph">{err||'…'}</span>}
    {!thumb&&<figcaption>{name}</figcaption>}</figure>;
}
/** [?] 누르면 이유 글(작업자 화면은 한 줄, 경우 이름 = 여기, 12-08) */
function Why({text}:{text:string}){
  const [open,setOpen]=useState(false),ref=useRef<HTMLSpanElement>(null);
  useEffect(()=>{const doc=ref.current?.ownerDocument;if(!open||!doc)return;
    const out=(e:Event)=>{if(!ref.current?.contains(e.target as Node))setOpen(false);};
    const esc=(e:KeyboardEvent)=>{if(e.key==='Escape'){e.stopPropagation();setOpen(false);}};
    doc.addEventListener('pointerdown',out);doc.addEventListener('keydown',esc,true);
    return()=>{doc.removeEventListener('pointerdown',out);doc.removeEventListener('keydown',esc,true);};},[open]);
  if(!text)return null;
  return <span className="hp-wrap" ref={ref}><button type="button" className="hp-q" aria-label="이유" aria-expanded={open}
    onClick={e=>{e.stopPropagation();setOpen(o=>!o);}}>?</button>{open&&<div className="hp-pop ws-why" role="note">{text}</div>}</span>;
}

function defectText(R:Rows,L:string,i:number){
  const r=R[L]?.rows[i];if(!r)return `${L} #${i+1}`;
  return `${L} #${i+1} Die (${r[1]}, ${r[2]}) ${r[5]||''}`.trim();
}
function rawText(R:Rows,L:string,r:Row){return R[L].raw.map((n,k)=>`${n} ${r[10][k]??''}`).join(', ');}
const keyPair=(k:string):[string,number]=>{const i=k.lastIndexOf('#');return [k.slice(0,i),+k.slice(i+1)];};
const stamp=()=>{const d=new Date(),p=(n:number)=>String(n).padStart(2,'0');return `${d.getFullYear()}${p(d.getMonth()+1)}${p(d.getDate())}_${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;};
const n2=(v:number|null)=>v===null?'':+v.toFixed(2);
/** 결함 좌표 두 장비(Q 기능 문서 3절): 엔진 pos = Cam 기준(µm, Die 안), KLA = k2c 로 되돌림. kla = 찍은 장비가 KLA */
function coords(r:Result,L:string,u:Row){
  const kla=r.layers.find(x=>x.key===L)?.kind==='kla',[ox,oy]=r.k2c,cx=u[3],cy=u[4];
  return {kla,cx,cy,kx:cx===null?null:cx-ox,ky:cy===null?null:oy-cy};
}
const HEAD=['#','Layer','Wafer','Die X','Die Y','Cam x (µm)','Cam y (µm)','KLA x (µm)','KLA y (µm)','찍은 장비','분류','판정','아래 결함','보정 뒤 거리 (µm)','사진 파일'];
/** 결함 한 줄(엑셀, CSV 같은 열) */
function rowVals(r:Result,rows:Rows,L:string,j:number):unknown[]{
  const u=rows[L].rows[j],c=coords(r,L,u),R=r.res[L],k=r.layers.findIndex(x=>x.key===L),lower=r.layers[k-1]?.key,i=R?.lo[j];
  return [j+1,L,u[0],u[1],u[2],n2(c.cx),n2(c.cy),n2(c.kx),n2(c.ky),c.kla?'KLA':'Cam',u[5],k===0?'기준 Layer':ST[R.st[j]],
    k>0&&i!==null&&i!==undefined&&lower?defectText(rows,lower,i):'',k>0?R.dd[j]??'':'',u[6]];
}
function csvBlob(r:Result,rows:Rows,list:[string,number][]){
  const q=(v:unknown)=>{const t=v===null||v===undefined?'':String(v);return /[",\r\n]/.test(t)?'"'+t.replace(/"/g,'""')+'"':t;};
  return new Blob(['\ufeff'+[HEAD,...list.map(([L,j])=>rowVals(r,rows,L,j))].map(x=>x.map(q).join(',')).join('\r\n')],{type:'text/csv'});
}
/** 엔진 ws_photo 의 data: 주소 → Blob(화면 CSP 가 data: 를 fetch 로 못 받을 수 있어 직접 풂) */
function dataBlob(u:string){
  const c=u.indexOf(','),b=atob(u.slice(c+1)),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);
  return new Blob([a],{type:u.slice(5,u.indexOf(';'))});
}
/** ☑ 결함 → 엑셀(열 = CSV + 원래 값 + 사진 칸 안, rev6 xlsxBlob). 원본 = 사진 파일 바이트 그대로(Cam 탭 [원본 이미지로 저장] 과 같음) */
async function makeXlsx(r:Result,rows:Rows,sel:[string,number][],orig:boolean,tick:(n:number)=>void){
  const cols:[string,number][]=[...HEAD.map(h=>[h,h==='사진 파일'?260:h==='아래 결함'?180:h==='분류'?140:h==='#'?50:90] as [string,number]),['원래 값',240],['사진',330]];
  const out:unknown[][]=[],pics:(XlPic&{row:number;col:number})[]=[];
  for(const [L,j] of sel){const u=rows[L].rows[j];let pic:XlPic|null=null;
    if(u[6])try{const b=dataBlob(await getPhoto(L,j));if(orig)pic=await origPic(b);else{const bm=await createImageBitmap(b);pic=await R6.xlJpeg(bm,960,720);bm.close();}}catch{pic=null;}
    out.push([...rowVals(r,rows,L,j),rawText(rows,L,u),pic?null:'(사진 없음)']);if(pic)pics.push({...pic,row:out.length,col:cols.length-1});tick(out.length);}
  return R6.xlsxBlob('Wafer Stack',cols,out,pics);
}
/** ☑ 결함 사진 → zip(Layer 폴더마다 사진 파일 그대로 + 목록.csv), 사진 없는 결함은 목록에만 */
async function makeZip(r:Result,rows:Rows,sel:[string,number][],tick:(n:number)=>void){
  const files:[string,Uint8Array][]=[],names=new Set<string>();let k=0;
  for(const [L,j] of sel){const u=rows[L].rows[j];tick(++k);if(!u[6])continue;
    const base=`${L}/${u[6].split(/[\\/]/).pop()}`;let nm=base,i=2;while(names.has(nm.toLowerCase()))nm=base.replace(/(\.[^./]*)?$/,`_${i++}$1`);
    try{files.push([nm,new Uint8Array(await dataBlob(await getPhoto(L,j)).arrayBuffer())]);names.add(nm.toLowerCase());}catch{/* 못 받은 사진 = 빼고 계속 */}}
  if(!files.length)return null;
  files.push(['목록.csv',new Uint8Array(await csvBlob(r,rows,sel).arrayBuffer())]);
  return R6.zipStore(files,'application/zip');
}
/** 보이는 Top view(SVG) → PNG 1100 px + 위 띠(제목, 범례). 색 = 화면 CSS 계산 값을 그대로 옮김 */
async function svgPng(svg:SVGSVGElement,title:string,leg:[string,string][]){
  const hot=[...svg.querySelectorAll('.hot')];hot.forEach(e=>e.classList.remove('hot'));   // 화면에서 고른 표시는 그림에 넣지 않음
  const c=svg.cloneNode(true) as SVGSVGElement,src=[svg,...svg.querySelectorAll('*')],dst=[c,...c.querySelectorAll('*')];
  src.forEach((e,i)=>{const d=dst[i] as SVGElement;if(d.tagName==='title'){d.remove();return;}const t=getComputedStyle(e);
    d.setAttribute('style',`fill:${t.fill};stroke:${t.stroke};stroke-width:${t.strokeWidth};stroke-dasharray:${t.strokeDasharray};vector-effect:${t.getPropertyValue('vector-effect')};font:${t.font}`);});
  hot.forEach(e=>e.classList.add('hot'));
  c.setAttribute('width',String(PNG_M));c.setAttribute('height',String(PNG_M));
  const img=new Image();img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(c));await img.decode();
  return framePng(getComputedStyle(svg),title,leg,(g,x,y,m)=>g.drawImage(img,x,y,m,m));
}
const PNG_M=1100-48;
/** 지도 그림 → PNG 1100 px + 위 띠(제목, 범례) */
async function framePng(cs:CSSStyleDeclaration,title:string,leg:[string,string][],draw:(g:CanvasRenderingContext2D,x:number,y:number,m:number)=>void){
  const S=1100,TOP=72,PAD=24,M=S-2*PAD,cv=document.createElement('canvas'),g=cv.getContext('2d')!;
  cv.width=S;cv.height=TOP+M+PAD;
  g.fillStyle=cs.getPropertyValue('--bg-surface')||'white';g.fillRect(0,0,cv.width,cv.height);
  draw(g,PAD,TOP,M);g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.textAlign='left';g.textBaseline='alphabetic';
  g.fillStyle=cs.getPropertyValue('--text-1');g.font='bold 22px sans-serif';g.fillText(title,20,32);
  let x=20;g.font='15px sans-serif';
  for(const [col,txt] of leg){g.fillStyle=col;g.beginPath();g.arc(x+7,55,7,0,7);g.fill();g.fillStyle=cs.getPropertyValue('--text-2');g.fillText(txt,x+20,60);x+=g.measureText(txt).width+48;}
  return await new Promise<Blob>((ok,no)=>cv.toBlob(b=>b?ok(b):no(new Error('PNG 를 만들지 못함')),'image/png'));
}
type Saved={stem:string;path:string;folder:string};
/** 화면이 만든 파일 → 엔진 ws_save 조각(처음 = 새 이름, 다음 = 덧붙임) → 로컬 Wafer Stack 폴더, 덮어쓰기 없음 */
async function wsSend(name:string,kind:string,data:Blob|Uint8Array,tick?:(pct:number)=>void):Promise<Saved>{
  const u=data instanceof Uint8Array?data:new Uint8Array(await data.arrayBuffer()),CH=2_000_000;let r:Saved|null=null;
  for(let o=0;o<u.length||!r;o+=CH){tick?.(Math.min(100,Math.round((o+CH)/Math.max(1,u.length)*100)));
    const part=u.subarray(o,o+CH);let bin='';for(let k=0;k<part.length;k+=0x8000)bin+=String.fromCharCode(...part.subarray(k,k+0x8000));
    r=(await desktop.request('ws_save',{name:r?r.stem:name,kind,data:btoa(bin),append:!!r}).promise).waferstack as Saved;}
  return r;
}

export function WaferStack(){
  const [path,setPath]=useState('');
  const [open,setOpen]=useState<Open>();
  const [busy,setBusy]=useState('');
  const [progress,setProgress]=useState('');
  const [res,setRes]=useState<Result>();
  const [rows,setRows]=useState<Rows>({});
  const [step,setStep]=useState<1|2>(1);
  const [lab,setLab]=useState(labStored);   // 시험 기록 칸(개발자 기능과 따로, 소유자 12-10)
  const [readFor,setReadFor]=useState('');                 // 읽은 때의 폴더 고름(1 에서 고친 것이 없으면 다시 읽지 않음)
  const [cfg,setCfg]=useState<Record<keyof Cfg,string>>({cand:'',judge:'',chk:''});
  const [cfgOpen,setCfgOpen]=useState(false);
  const [tab,setTab]=useState<'stack'|'layers'|'pairs'>('pairs');
  const [fly,setFly]=useState<FlyInfo|null>(null);           // 움직임 10(누른 판 → Top view)
  const [stkPop,setStkPop]=useState(false);                   // Layer Stack ⧉ 새 창
  const [dvOpen,setDvOpen]=useState(false);                   // 자세히 보기 새 창
  const [dvFocus,setDvFocus]=useState(0);
  const [selLayer,setSelLayer]=useState('');
  const [selPair,setSelPair]=useState('');
  const [wafer,setWafer]=useState('');
  const [die,setDie]=useState<[number,number]|null>(null);
  const [pickFor,setPickFor]=useState<Pair>();
  const [saved,setSaved]=useState<Saved>();
  const [chk,setChk]=useState<Set<string>>(()=>new Set());   // ☑ 저장 목록(Layer#번호), 처음 = 비어 있음(KLA, Cam 탭과 같음)
  const [orig,setOrig]=useState(false);                       // 엑셀 [원본 이미지로 저장]
  const [flt,setFlt]=useState('');                            // 사진 리스트 거르기(판정)
  const [hot,setHot]=useState('');                            // 고른 결함 = 지도 점 강조
  const [pw,setPw]=useState<{list:[string,number][];k:number}|null>(null);   // 사진 새 창(리스트 차례)
  const [pwFocus,setPwFocus]=useState(0);

  async function call<T>(method:string,params:Record<string,unknown>,label=''):Promise<T|undefined>{
    if(label){setBusy(label);setProgress('');}
    try{return (await desktop.request(method,params,v=>{if(v.message)setProgress(v.message);}).promise).waferstack as T;}
    catch(e){notify(errorText(e),'error');return undefined;}
    finally{if(label){setBusy('');setProgress('');}}
  }
  async function openLot(p:string){
    const o=await call<Open>('ws_open',{path:p},'open');if(!o)return;
    setOpen(o);setPath(o.lot);setRes(undefined);setRows({});setSaved(undefined);setStep(1);setReadFor('');
  }
  async function pickLot(){const p=await pickFolder();if(p)await openLot(p);}
  async function choose(layer:string,folder:string|null){
    const o=await call<Open>('ws_choose',{layer,folder});if(o)setOpen(o);
  }
  async function pickOther(layer:string){const p=await pickFolder();if(p)await choose(layer,p);}
  async function fetchRows(r:Result){
    const out:Rows={};
    for(const L of r.layers){
      const all:Row[]=[];let raw:string[]=[];
      for(let start=0;;){
        const g=await call<{total:number;rows:Row[];raw:string[]}>('ws_layer',{key:L.key,start});if(!g)return;
        all.push(...g.rows);raw=g.raw;start+=g.rows.length;
        if(!g.rows.length||start>=g.total)break;
      }
      out[L.key]={raw,rows:all};
    }
    setRows(out);
  }
  function show(r:Result){
    setRes(r);setCfg({cand:String(r.cfg.cand),judge:String(r.cfg.judge),chk:String(r.cfg.chk)});
    if(!r.pairs.some(p=>p.id===selPair)){const p=r.pairs.find(x=>x.need)||r.pairs[0];setSelPair(p?.id||'');setSelLayer(p?.up||r.layers[0]?.key||'');setWafer('');setDie(null);}
  }
  const choiceSig=open?JSON.stringify(open.choice):'';
  async function openStack(){
    if(res&&readFor===choiceSig){setStep(2);return;}       // 1 에서 고친 것이 없으면 바로 2(다시 읽지 않음)
    photos.clear();setSaved(undefined);setChk(new Set());setPw(null);setHot('');
    const r=await call<Result>('ws_load',{},'load');if(!r)return;
    show(r);setReadFor(choiceSig);setStep(2);setTab(r.pairs.some(p=>p.need)?'pairs':'stack');await fetchRows(r);   // Q3: 확인 필요가 있으면 처음 = Layer 매칭 리스트
    if(r.changed.length)notify(`자료 바뀜: ${r.changed.join(', ')}. 고른 사진 매칭은 그대로 두고 다시 판정했습니다`,'info');
  }
  async function stop(){await call('ws_stop',{});setProgress('멈추는 중… (지금 읽는 폴더가 끝나면 멈춥니다)');}
  async function judge(reset=false){
    const c:Record<string,number>={};
    if(!reset)for(const [k] of CFG){const v=Number(cfg[k]);if(!Number.isFinite(v)||v<=0){notify('판정 설정에 숫자를 넣으세요','error');return;}c[k]=v;}
    const before=res?.pairs.reduce((a,p)=>a+p.count.t,0)||0;
    const r=await call<Result>('ws_judge',{cfg:c},'judge');if(!r)return;
    show(r);notify(`다시 계산: 관통 ${before} → ${r.pairs.reduce((a,p)=>a+p.count.t,0)}`,'ok');
  }

  const pair=res?.pairs.find(p=>p.id===selPair);
  const cfgChanged=!!res&&CFG.some(([k])=>Number(cfg[k])!==res.cfg[k]);
  const need=res?res.pairs.reduce((a,p)=>a+p.count.c,0):0;
  const needPairs=res?res.pairs.filter(p=>p.need):[];
  const nWafer=res?new Set(res.layers.flatMap(L=>L.wafers)).size:0;

  async function save(){
    if(!res)return;
    if(need&&!window.confirm(`확인 필요 ${need}개가 남아 있습니다. 그대로 저장할까요?`))return;   // 6C: 남아도 저장
    setBusy('save');
    try{
      // 6E: 사진 = 관통, 확인 필요 결함(위 결함 + 이어진 아래 결함)만 넣고 나머지는 이름만
      const want:[string,number][]=[];
      for(const p of res.pairs){const R:Res=res.res[p.up];
        for(let j=0;j<R.st.length;j++)if((R.st[j]==='t'||R.st[j]==='c')&&p.wafers.includes(rows[p.up]?.rows[j]?.[0])){
          if(rows[p.up].rows[j][6])want.push([p.up,j]);const i=R.lo[j];if(i!==null&&rows[p.lo]?.rows[i]?.[6])want.push([p.lo,i]);}}
      const uniq=[...new Map(want.map(w=>[keyOf(...w),w])).values()];
      const pic:Record<string,string>={};
      for(let n=0;n<uniq.length;n++){setProgress(`사진 넣는 중 ${n+1} / ${uniq.length}`);
        try{pic[keyOf(...uniq[n])]=await getPhoto(...uniq[n]);}catch{/* 못 받은 사진 = 이름만 */}}
      setProgress('HTML 만드는 중');
      const css=[...document.styleSheets].flatMap(s=>{try{return [...s.cssRules].map(r=>r.cssText);}catch{return [];}}).join('\n');
      const body=renderToStaticMarkup(<StatusDoc r={res} rows={rows} pic={pic}/>);
      const html=`<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>${res.name} Wafer Stack Status</title><style>${css}</style></head><body class="ws-print">${body}</body></html>`;
      const out=await wsSend(`${res.name}_WaferStack_Status`,'html',new TextEncoder().encode(html),p=>setProgress(`저장 중 ${p}%`));
      setSaved(out);notify('Status 저장: '+out.path,'ok');
    }catch(e){notify(errorText(e),'error');}
    finally{setBusy('');setProgress('');}
  }
  async function run(label:string,job:()=>Promise<void>){
    setBusy(label);try{await job();}catch(e){notify(errorText(e),'error');}finally{setBusy('');setProgress('');}
  }
  /** ☑ 결함 → 엑셀 또는 사진 zip(Q4, 소유자 12-09) */
  async function saveSel(kind:'xlsx'|'zip'){
    if(!res)return;const sel=[...chk].map(keyPair).filter(([L,j])=>rows[L]?.rows[j]);
    await run(kind,async()=>{
      const blob=kind==='xlsx'?await makeXlsx(res,rows,sel,orig,n=>setProgress(`엑셀 만드는 중 ${n} / ${sel.length}`))
        :await makeZip(res,rows,sel,n=>setProgress(`사진 모으는 중 ${n} / ${sel.length}`));
      if(!blob){notify('☑ 결함에 사진이 없습니다','error');return;}
      const out=await wsSend(`${res.name}_WaferStack_${kind==='xlsx'?'목록':'사진'}_${stamp()}`,kind,blob,p=>setProgress(`저장 중 ${p}%`));
      setSaved(out);notify(`${kind==='xlsx'?'엑셀':'사진 zip'} 저장: ${out.path}`,'ok');});
  }
  /** 💾 = 보이는 Top view PNG + 사진 리스트에 보이는 결함 CSV(같은 이름) */
  async function saveView(svg:SVGSVGElement,leg:[string,string][],what:string,list:[string,number][]){
    if(!res)return;
    await run('view',async()=>{
      const a=await wsSend(`${res.name}_${what}`,'png',await svgPng(svg,`${res.name}, ${what.replace(/_/g,' ')}`,leg));
      await wsSend(a.stem,'csv',csvBlob(res,rows,list));
      setSaved(a);notify(`Top view 저장: ${a.stem}.png, ${a.stem}.csv`,'ok');});
  }
  const flip=(k:string)=>setChk(o=>{const n=new Set(o);if(n.has(k))n.delete(k);else n.add(k);return n;});
  const setMany=(keys:string[],on:boolean)=>setChk(o=>{const n=new Set(o);for(const k of keys)if(on)n.add(k);else n.delete(k);return n;});
  function openPhoto(list:[string,number][],k:number){setPw({list,k});setPwFocus(x=>x+1);setHot(keyOf(...list[k]));}
  function pwItem(L:string,j:number):PwItem{
    const u=rows[L].rows[j],Ly=res!.layers.find(x=>x.key===L)!,s=res!.res[L]?.st[j]||'n',sep=Ly.path.includes('\\')?'\\':'/';
    return {key:keyOf(L,j),head:<><b>{L} #{j+1}</b> {u[0]}, Die ({u[1]}, {u[2]}) {u[5]}, {res!.layers[0]?.key===L?'기준 Layer':ST[s]}</>,
      name:u[6]?u[6].split(/[\\/]/).pop()!:'',path:u[6]?Ly.path.replace(/[\\/]+$/,'')+sep+u[6].replace(/[\\/]/g,sep):'',ref:rawText(rows,L,u),
      load:()=>getPhoto(L,j),checked:chk.has(keyOf(L,j)),why:u[6]?undefined:Ly.kind==='cam_scan'?'Cam 스캔 결과에는 사진이 없음':'사진 파일 없음'};
  }
  /** 관통 사슬 줄 = 그 사슬 위 Layer 의 Top view, 그 Wafer, 그 Die */
  function goChain(c:Chain){
    const top=c.steps[1],root=rows[c.root[0]]?.rows[c.root[1]];if(!res||!top||!root)return;
    const p=res.pairs.find(x=>x.lo===c.steps[0].layer&&x.up===top.layer&&x.wafers.includes(root[0]))||res.pairs.find(x=>x.up===top.layer);if(!p)return;
    setSelPair(p.id);setSelLayer(p.up);setWafer(root[0]);setDie([root[1],root[2]]);setFlt('');setHot(keyOf(top.layer,top.defects[0]));
  }
  function selectLayer(k:string){
    setSelLayer(k);
    const p=res?.pairs.find(x=>x.up===k)||res?.pairs.find(x=>x.lo===k);
    if(p&&p.id!==selPair){setSelPair(p.id);setWafer(p.wafers.includes(curW)?curW:'');setDie(null);}   // 같은 Wafer 그대로(Stack 에서 Layer 만 바꿈)
  }
  const pairOf=(k:string)=>res?.pairs.find(x=>x.up===k)||res?.pairs.find(x=>x.lo===k);
  /** 움직임 10 이 내려앉을 Top view(svg data-key = 위 Layer|Wafer) */
  function flyTo(k:string){const p=pairOf(k);return p?p.up+'|'+(p.wafers.includes(curW)?curW:p.wafers[0]):'';}
  function stackDefect(L:string,j:number){
    if(j<0){setHot('');return;}
    setHot(keyOf(L,j));if(L!==pair?.up&&L!==pair?.lo)selectLayer(L);
  }
  /** 한눈에 보기 Wafer 누르기 = 그 Wafer 가 있는 Layer 매칭(지금 것 먼저)의 Top view, Stack */
  function goWafer(w:string){const p=pair?.wafers.includes(w)?pair:res?.pairs.find(x=>x.wafers.includes(w));if(!p)return;
    if(p.id!==selPair){setSelPair(p.id);setSelLayer(p.up);}setWafer(w);setDie(null);}
  function stepWafer(d:number){if(!pair)return;const w=pair.wafers[pair.wafers.indexOf(curW)+d];if(w){setWafer(w);setDie(null);}}
  const chainTxt=(L:string,j:number)=>{const ci=S?.chainOf.get(keyOf(L,j));if(ci===undefined||!S)return '이 Layer 에만 있음';const c=S.chains[ci];return `관통 ${S.keys[c.from]} → ${S.keys[c.to]}, ${c.to-c.from+1}개 Layer`;};
  const tipFor=(L:string,j:number)=>{const u=rows[L]?.rows[j];if(!u||!res)return '';const bottom=res.layers[0]?.key===L;
    return `${L} #${j+1}, Die (${u[1]}, ${u[2]}) ${u[5]||''}\n${S?.chainOf.has(keyOf(L,j))?chainTxt(L,j):bottom?'기준 Layer, 이 Layer 에만 있음':ST[res.res[L]?.st[j]||'n']}`;};
  /** 새 창 말풍선(시안 coHtml) */
  const coFor=(L:string,j:number,close:()=>void)=>{const u=rows[L]?.rows[j],Ly=res?.layers.find(x=>x.key===L);if(!u||!Ly||!res)return null;const c=coords(res,L,u);
    return <><div className="ws-co-h"><b>Defect #{j+1}</b><span className="ws-badge">{L}</span><span className="ws-badge">{SHORT[Ly.kind]||Ly.kind}</span><span className="ws-sp"/>
      <button type="button" className="ws-co-x" aria-label="말풍선 닫기, 선택 해제" onClick={close}>✕</button></div>
      <div className="ws-co-m">{u[6]&&<Photo layer={L} i={j} name={u[6]} thumb now/>}<dl>
        <dt>좌표</dt><dd>{xy(c.kla?[c.kx,c.ky]:[c.cx,c.cy])} µm</dd><dt>Die</dt><dd>({u[1]}, {u[2]})</dd><dt>분류</dt><dd>{u[5]||'-'}</dd>
        <dt>판정</dt><dd>{res.layers[0]?.key===L?'기준 Layer':ST[res.res[L]?.st[j]||'n']}</dd><dt>관통</dt><dd>{chainTxt(L,j).replace(/^관통 /,'')}</dd></dl></div>
      <p className="ws-co-f">{u[6]||'사진 없음'}</p></>;};
  async function saveDetail(png:Blob,list:[string,number][]){
    if(!res)return;
    await run('view',async()=>{const a=await wsSend(`${res.name}_${selLayer}_${curW}_자세히`,'png',png);await wsSend(a.stem,'csv',csvBlob(res,rows,list));
      setSaved(a);notify(`자세히 보기 저장: ${a.stem}.png, ${a.stem}.csv`,'ok');});
  }
  function selectPair(id:string){const p=res?.pairs.find(x=>x.id===id);setSelPair(id);setSelLayer(p?.up||'');setWafer('');setDie(null);}

  const reading=busy==='load';
  const curW=pair?(wafer&&pair.wafers.includes(wafer)?wafer:pair.wafers[0]):'';
  const visAll=pair&&res&&rows[pair.up]?rows[pair.up].rows.flatMap((u,j)=>u[0]===curW&&(!die||(u[1]===die[0]&&u[2]===die[1]))?[j]:[]):[];
  const vis=flt&&pair&&res?visAll.filter(j=>res.res[pair.up].st[j]===flt):visAll;
  const tableL=tab==='layers'?selLayer:pair?.up||selLayer;
  const S=useStack(res,rows,curW);
  return <section className="ws">
    <div className="ws-card ws-head">
      <nav className="ws-steps" aria-label="과정">
        <button type="button" className={'ws-stp'+(step===1?' on':'')} aria-current={step===1?'step':undefined} disabled={!!busy} onClick={()=>setStep(1)}><i>1</i>폴더 불러오기</button>
        <span className="ws-chev" aria-hidden="true">›</span>
        <button type="button" className={'ws-stp'+(step===2?' on':'')} aria-current={step===2?'step':undefined} disabled={!!busy||!open} onClick={()=>void openStack()}><i>2</i>Wafer Stack</button>
      </nav>
      {open&&<span className="ws-lotinfo">Lot <b>{open.name}</b>{res&&step===2&&<>, Wafer {nWafer}장</>}</span>}
      <span className="ws-sp"/>
      <LabToggle on={lab} set={setLab}/>
      {step===1&&open&&<button type="button" className="primary" disabled={!!busy||!Object.keys(open.choice).length} onClick={()=>void openStack()}>
        {reading?'읽는 중…':'Wafer Stack 열기 →'}</button>}
      {step===2&&res&&<div className="ws-actions">
        {need>0?<span className="warn ws-need">확인 필요 {need}개</span>:<span className="ws-need ok">확인 필요 없음</span>}
        <span className="ws-badge">관통 판정 범위 {num(res.cfg.judge,0)} µm</span>
        <button type="button" className="ws-tb" disabled={!!busy} onClick={()=>setCfgOpen(true)}>⚙ 판정 설정</button>
        <button type="button" className="ws-tb" disabled={!!busy} onClick={()=>void save()}>{busy==='save'?'저장 중…':'Status 저장'}</button>
        <button type="button" className="ws-tb" disabled={!!busy} onClick={()=>setStep(1)}>← 폴더 고치기</button>
      </div>}
    </div>
    {saved&&step===2&&<p className="ws-ban ok">저장: <span className="ws-path">{saved.path}</span> <button type="button" className="ws-tb" onClick={()=>void openPath(saved.folder)}>폴더 열기</button></p>}
    {busy&&busy!=='load'&&progress&&<p className="ws-ban" role="status"><span className="spinner" aria-hidden="true"/> {progress}</p>}

    {step===1&&<div className="ws-card ws-step1">
      <div className="ws-lot">
        <label className="ws-lotfield">Lot 폴더 <input aria-label="Lot 폴더" value={path} spellCheck={false} placeholder="Conder Scan 폴더 안 Lot 폴더"
          onChange={e=>setPath(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&path.trim())void openLot(path);}}/></label>
        <button type="button" className="ws-tb" disabled={!!busy} onClick={()=>void pickLot()}>📁 폴더 고르기</button>
        <button type="button" className="ws-tb" disabled={!!busy||!path.trim()} onClick={()=>void openLot(path)}>열기</button>
      </div>
      {!open&&<p className="ws-empty">Conder Scan 폴더 안 Lot 폴더를 고르면 Layer 마다 폴더를 채웁니다. 원본 폴더는 읽기만 합니다.</p>}
      {open&&<FolderRows open={open} res={res} busy={!!busy} onChoose={(k,f)=>void choose(k,f)} onOther={k=>void pickOther(k)}/>}
      {reading&&<div className="ws-load" role="status" aria-label="Wafer Stack 여는 중">
        <span className="ld-pulse" aria-hidden="true"/><b>Wafer Stack 여는 중</b><span className="ws-load-msg">{progress||'고른 폴더를 차례로 읽는 중…'}</span>
        <span className="ws-sp"/><button type="button" className="ws-tb" onClick={()=>void stop()}>■ 멈춤</button></div>}
    </div>}

    {step===2&&res&&<>
      {res.changed.length>0&&<p className="ws-ban">자료 바뀜: {res.changed.join(', ')} (고른 폴더의 파일이 지난번과 다름, 다시 판정함)</p>}
      {res.skipped.length>0&&<p className="ws-ban mut">자료 없는 Layer = 건너뜀: {res.skipped.join(', ')}</p>}
      {res.layers.length<2&&<p className="ws-ban">결함이 있는 Layer 가 둘 이상이어야 판정합니다.</p>}
      {cfgChanged&&!cfgOpen&&<div className="ws-ban" role="status">판정 설정 바뀜: {CFG.filter(([k])=>Number(cfg[k])!==res.cfg[k]).map(([k,nm])=>`${nm} ${res.cfg[k]} → ${cfg[k]} µm`).join(', ')}. 화면 = 이전 설정 결과
        <button type="button" className="ws-tb ws-go" disabled={!!busy} onClick={()=>void judge()}>다시 계산</button>
        <button type="button" className="ws-tb" disabled={!!busy} onClick={()=>show(res)}>바꾸기 취소</button></div>}

      {needPairs.length>0?<div className="ws-strip" aria-label="확인 필요">
        <div className="ws-strip-h">확인 필요<br/>{needPairs.length}개</div>
        {needPairs.map(p=><div key={p.id} className={'ws-qk'+(p.id===selPair?' sel':'')} onClick={()=>selectPair(p.id)}>
          <b className="q">{p.lo} ↔ {p.up}{p.loTool!==p.upTool||res.pairs.filter(x=>x.lo===p.lo&&x.up===p.up).length>1?<span className="ws-hn"> {p.loTool} → {p.upTool}</span>:null}</b>
          <span className="w">{p.status==='chk'?res.msg:`판정 경계 ${p.count.c}개 = 사진으로 확인`}</span>
          <span className="bs"><button type="button" className="ws-amb" onClick={e=>{e.stopPropagation();setPickFor(p);}}>사진 매칭 ({p.cards.length})</button>
            <Why text={p.why}/>{p.count.c>0&&<span className="ws-hn">안 하면 {p.count.c}개 = 확인 필요, 관통 수에서 뺌</span>}</span>
        </div>)}
      </div>:<p className="ws-strip done">확인 필요 없음: 모든 Layer 매칭 보정 끝</p>}

      <div className={'ws-main'+(tab==='stack'&&!stkPop?' stk':'')}>
        <div className="ws-card ws-left">
          <div className="ws-tabs" role="tablist">
            <button type="button" role="tab" aria-selected={tab==='stack'} onClick={()=>setTab('stack')}>Layer Stack</button>
            <button type="button" role="tab" aria-selected={tab==='layers'} onClick={()=>setTab('layers')}>Layer 리스트</button>
            <button type="button" role="tab" aria-selected={tab==='pairs'} onClick={()=>setTab('pairs')}>Layer 매칭 리스트</button>
          </div>
          {tab==='stack'?(stkPop?<div className="ws-stkph"><p className="ws-empty">Layer Stack 이 새 창에 있습니다.</p>
              <button type="button" className="ws-tb" onClick={()=>setStkPop(false)}>⧉ 원래 창으로</button></div>
            :S&&<LayerStack S={S} wafer={curW} sel={selLayer} hot={hot} tip={tipFor} flyTo={flyTo} onPop={()=>setStkPop(true)}
              onLayer={(k,f)=>{selectLayer(k);if(f)setFly(f);}} onDefect={stackDefect} onWafer={stepWafer}/>)
            :tab==='layers'?<LayerList r={res} sel={selLayer} onSel={selectLayer}/>:<PairList r={res} sel={selPair} onSel={selectPair}/>}
        </div>
        {pair&&rows[pair.up]?<PairView r={res} rows={rows} p={pair} wafer={curW} hot={hot} busy={!!busy} flying={!!fly} onDetail={()=>{setDvOpen(true);setDvFocus(x=>x+1);}}
          setWafer={w=>{setWafer(w);setDie(null);}} die={die} setDie={setDie} onPick={()=>setPickFor(pair)}
          onSave={(svg,leg)=>void saveView(svg,leg,`${pair.up}_${curW}_TopView`,vis.map(j=>[pair.up,j]))}/>
          :<div className="ws-card ws-center"><p className="ws-empty">{res.pairs.length?'결함 목록 받는 중…':'Layer 매칭 없음'}</p></div>}
        {pair&&rows[pair.up]?<PhotoList r={res} rows={rows} p={pair} wafer={curW} die={die} all={visAll} list={vis} f={flt} setF={setFlt} hot={hot}
          onOpen={k=>openPhoto(vis.map(j=>[pair.up,j]),k)}/>
          :<div className="ws-card ws-right"/>}
      </div>

      <div className="ws-card"><Overview r={res} rows={rows} cur={curW} onGo={goWafer}/></div>
      <div className="ws-card"><ChainList r={res} rows={rows} onGo={goChain}/></div>
      <LabPanel on={lab} lot={res.lot} pairs={res.pairs} busy={!!busy}/>
      {tableL&&rows[tableL]&&<div className="ws-card"><DefectTable r={res} rows={rows} L={tableL} chk={chk} onChk={setMany} onFlip={flip} hot={hot} onOpen={openPhoto}
        tools={<span className="ws-save"><b>☑ 전체 {chk.size}개</b>
          <label className="ws-opt"><input type="checkbox" checked={orig} onChange={e=>setOrig(e.target.checked)}/> 원본 이미지로 저장</label>
          <button type="button" className="ws-tb" disabled={!!busy||!chk.size} onClick={()=>void saveSel('xlsx')}>{busy==='xlsx'?'저장 중…':'📊 엑셀 저장'}</button>
          <button type="button" className="ws-tb" disabled={!!busy||!chk.size} onClick={()=>void saveSel('zip')}>{busy==='zip'?'저장 중…':'🗂 사진 zip 저장'}</button></span>}/></div>}
    </>}
    {pw&&res&&<PopWin name="ws_photo" title="Defect 사진, Wafer Stack" size={[1320,940]} bodyCls="klm-pwdoc" rootCls="klm-pwroot" float="klm-pwfloat" focus={pwFocus} onClose={()=>setPw(null)}>
      {win=><PhotoView n={pw.list.length} k={pw.k} item={pw.list[pw.k]&&rows[pw.list[pw.k][0]]?pwItem(...pw.list[pw.k]):null} win={win} nChk={chk.size}
        go={k=>{setPw({...pw,k});setHot(keyOf(...pw.list[k]));}} onClose={()=>setPw(null)} onCheck={()=>flip(keyOf(...pw.list[pw.k]))}/>}</PopWin>}

    {step===2&&res&&S&&stkPop&&<PopWin name="ws_stack" title={`Layer Stack, ${res.name}`} size={[900,1000]} bodyCls="ws-popdoc" rootCls="ws ws-stkpop" onClose={()=>setStkPop(false)}>
      {win=><LayerStack S={S} wafer={curW} sel={selLayer} hot={hot} tip={tipFor} win={win} co={coFor} popped onPop={()=>setStkPop(false)}
        onLayer={k=>selectLayer(k)} onDefect={stackDefect} onWafer={stepWafer}/>}</PopWin>}
    {step===2&&res&&S&&dvOpen&&pair&&rows[selLayer]&&<PopWin name="ws_detail" title={`자세히 보기, ${res.name}`} size={[1440,940]} bodyCls="ws-popdoc" rootCls="ws ws-dvpop" float="ws-dvfloat"
      focus={dvFocus} onClose={()=>setDvOpen(false)}>
      {win=><DetailWin r={res} rows={rows} S={S} L={selLayer} wafer={curW} wafers={pair.wafers} hot={hot} chk={chk} busy={busy} orig={orig} win={win} setOrig={setOrig}
        onLayer={selectLayer} onWafer={w=>{setWafer(w);setDie(null);}} onHot={setHot} onFlip={flip} onMany={setMany} onSaveSel={k=>void saveSel(k)}
        onOpen={openPhoto} onSave={(png,list)=>void saveDetail(png,list)} onClose={()=>setDvOpen(false)}/>}</PopWin>}
    {fly&&createPortal(<Fly f={fly} target={()=>document.querySelector<SVGSVGElement>('.ws svg.ws-map')} onDone={()=>setFly(null)}/>,document.body)}
    {cfgOpen&&res&&<CfgDialog r={res} cfg={cfg} setCfg={setCfg} onClose={()=>setCfgOpen(false)}/>}
    {pickFor&&res&&rows[pickFor.lo]&&<PickDialog p={pickFor} rows={rows} msg={res.msg} onClose={()=>setPickFor(undefined)}
      onDone={r=>{show(r);setPickFor(undefined);}}/>}
  </section>;
}

/** 1 폴더 불러오기: Layer 마다 한 줄(위 = 위 Layer, 시안 1 단계 꼴). 묶음, Slot 칸은 없음(정함 2A, 소유자 Q2) */
function FolderRows({open,res,busy,onChoose,onOther}:{open:Open;res?:Result;busy:boolean;onChoose:(k:string,f:string|null)=>void;onOther:(k:string)=>void}){
  const stages=[...open.stages].reverse();
  return <div className="ws-frows" role="table" aria-label="Layer 마다 폴더">
    <div className="ws-frow h" role="row"><span role="columnheader">Layer</span><span role="columnheader">폴더 {open.remembered&&<em className="ws-hn">(이 PC 에 기억한 선택)</em>}</span><span role="columnheader">읽은 자료</span></div>
    {stages.map(k=>{const cur=open.choice[k]||'';const f=open.folders.find(x=>x.name===cur);const abs=cur&&!f;
      const L=res?.layers.find(x=>x.key===k);
      return <div key={k} className={'ws-frow'+(cur?'':' off')} role="row">
        <span className="ws-fl" role="cell"><b>{k}</b></span>
        <span className="ws-fsel" role="cell">
          <select aria-label={k+' 폴더'} value={cur} disabled={busy} onChange={e=>onChoose(k,e.target.value||null)}>
            <option value="">(없음 = 자료 없음)</option>
            {abs&&<option value={cur}>{cur}</option>}
            {open.folders.map(x=><option key={x.name} value={x.name}>{x.star?'★ ':''}{x.name}{x.layer&&x.layer!==k?` (${x.layer})`:''}{x.kind&&KIND[x.kind]?` [${KIND[x.kind]}]`:''}</option>)}
          </select>
          {f?.kind&&KIND[f.kind]&&<span className="ws-tag">{KIND[f.kind]}</span>}{abs&&<span className="ws-tag ext" title={cur}>Lot 밖 폴더</span>}
          <button type="button" className="ws-tb" disabled={busy} onClick={()=>onOther(k)} title="Lot 폴더 밖 장비 스캔 폴더(KLA .001, Camtek Scanresult)">다른 폴더…</button>
        </span>
        <span className="ws-fst" role="cell">{!cur?<span className="ws-dot off"/>:null}{!cur?'쓰지 않음':L?<><span className={'ws-dot '+L.kind}/>{LKIND[L.kind]||L.kind}, Wafer {L.wafers.length}, 결함 {L.n.toLocaleString()}</>:res?<><span className="ws-dot"/>다시 읽음</>:<><span className="ws-dot"/>읽기 전</>}</span>
      </div>;})}
  </div>;
}

/** 왼쪽 Layer 리스트(시안 'LAYER 별 관통 / 전체'): 막대 = 관통, 확인 필요, 나머지. 위 = 위 Layer */
function LayerList({r,sel,onSel,doc}:{r:Result;sel:string;onSel:(k:string)=>void;doc?:boolean}){
  const max=Math.max(1,...r.layers.map(L=>L.n));
  return <div className="ws-layers">
    <p className="ws-cap">Layer 별 관통 / 전체, Lot 전체</p>
    <ul>{[...r.layers].reverse().map((L,k)=>{const s=r.res[L.key]?.st||'',t=cnt(s,'t'),c=cnt(s,'c'),bottom=k===r.layers.length-1;
      const amap=r.pairs.some(p=>p.up===L.key&&p.status==='map');
      return <li key={L.key}><button type="button" className="ws-ly" aria-pressed={sel===L.key} disabled={doc} onClick={()=>onSel(L.key)}>
        <b>{L.key}</b><span className="ven">{LKIND[L.kind]||L.kind}</span>
        <span className="ws-hbar" style={{width:`${Math.max(8,L.n/max*100)}%`}}>{!bottom&&<><i className="t" style={{flexGrow:t}}/><i className="c" style={{flexGrow:c}}/></>}<i className="r" style={{flexGrow:bottom?1:Math.max(0,L.n-t-c)}}/></span>
        <em>{bottom?'-':t} / {L.n}</em>
        {(amap||c>0||L.nbad>0)&&<span className="ws-lychips">{amap&&<span className="ws-chip map">맵이 다름</span>}{c>0&&<span className="ws-chip chk">확인 필요 {c}</span>}
          {L.nbad>0&&<span className="ws-chip none" title={L.bad.join('\n')}>못 읽은 이름 {L.nbad}</span>}</span>}
      </button></li>;})}</ul>
    <div className="ws-lpleg"><span><i className="ws-sq t"/>아래 Layer 에서 관통</span><span><i className="ws-sq c"/>확인 필요 (관통 수에서 뺌)</span><span><i className="ws-sq r"/>이 Layer 에서 처음</span>
      {!doc&&<span>맨 아래 = 기준 Layer. 누르면 그 Layer 의 Top view</span>}</div>
  </div>;
}

/** 왼쪽 Layer 매칭 리스트: 아래 → 위, 호기 짝마다 한 줄, 상태 칩 = 색 */
function PairList({r,sel,onSel,doc}:{r:Result;sel?:string;onSel?:(id:string)=>void;doc?:boolean}){
  return <div className="ws-pairs" role="list" aria-label="Layer 매칭 리스트">{[...r.pairs].reverse().map(p=>{const c=p.count,N=Math.max(1,c.N);
    return <div key={p.id} role="listitem" className={'ws-lp ws-st-'+p.status+(sel===p.id?' sel':'')} onClick={()=>onSel?.(p.id)}>
      <b className="nm">{p.lo} → {p.up}</b><span className={'ws-chip '+p.status}>{p.text}{p.far&&' (Die 전체)'}</span>
      <span className="eq">{p.loTool} → {p.upTool}, Wafer {p.wafers.length}{p.corr&&<>, 보정 값 {xy(p.corr)} µm</>}</span>
      <span className="nums"><span className="ws-hbar"><i className="t" style={{width:`${c.t/N*100}%`}}/><i className="c" style={{width:`${c.c/N*100}%`}}/></span>
        <span>관통 <b>{c.t}</b>{c.c>0&&<>, 확인 필요 <b>{c.c}</b></>}{c.p>0&&<>, 위치 없음 <b>{c.p}</b></>}{c.a>0&&<>, 맵이 다름 <b>{c.a}</b></>} / {c.N}</span></span>
      {doc&&p.why&&<span className="ws-hn">{p.why}</span>}
    </div>;})}</div>;
}

/** 가운데 Top view: 고른 Layer 매칭의 위 Layer, Wafer 하나. 휠 = 확대, 끌기 = 옮기기, 같은 위치 결함 = 점선 원(누르면 그 Die) */
function PairView({r,rows,p,wafer,setWafer,die,setDie,hot,busy,flying,onPick,onSave,onDetail}:{r:Result;rows:Rows;p:Pair;wafer:string;setWafer:(w:string)=>void;die:[number,number]|null;
  setDie:(d:[number,number]|null)=>void;hot:string;busy:boolean;flying?:boolean;onPick:()=>void;onSave:(svg:SVGSVGElement,leg:[string,string][])=>void;onDetail:()=>void}){
  const R=r.res[p.up],U=rows[p.up].rows,D=rows[p.lo]?.rows||[];
  const items=useMemo(()=>U.map((u,j)=>({u,j})).filter(({u})=>u[0]===wafer),[U,wafer]);
  const lo=r.layers.find(L=>L.key===p.lo),up=r.layers.find(L=>L.key===p.up);
  const cells=useMemo(()=>{
    const m=new Map<string,{X:number;Y:number;st:string;t:number;c:number;n:number}>();
    const cell=(X:number,Y:number)=>{const k=X+','+Y;let c=m.get(k);if(!c){c={X,Y,st:'e',t:0,c:0,n:0};m.set(k,c);}return c;};
    for(const [X,Y] of [...(lo?.maps[wafer]||[]),...(up?.maps[wafer]||[])])cell(X,Y);
    for(const d of D)if(d[0]===wafer){const c=cell(d[1],d[2]);if(c.st==='e')c.st='lo';}
    for(const {u,j} of items){const c=cell(u[1],u[2]),s=R.st[j];
      if(s==='t'){c.t++;c.st='t';}else if(s==='c'){c.c++;if(c.st!=='t')c.st='c';}else{c.n++;if(c.st==='e'||c.st==='lo')c.st='n';}}
    return [...m.values()];
  },[lo,up,D,items,R,wafer]);
  // Die 칸 = Die 크기 비율, 결함 점 = Die 안 µm(y = Die 위 끝부터 아래로, 엔진 Cam 좌표)
  const pt=up?.pitch,k=pt?Math.max(...pt):1,CW=pt?34*pt[0]/k:34,CH=pt?34*pt[1]/k:34;
  const xs=cells.map(c=>c.X),ys=cells.map(c=>c.Y),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
  const W=(x1-x0+1)*CW,H=(y1-y0+1)*CH,rad=Math.hypot(W,H)/2+6;
  const clamp=(v:number)=>Math.min(.97,Math.max(.03,v));
  const at=(X:number,Y:number,x:number,y:number):[number,number]=>pt?[(X-x0+clamp(x/pt[0]))*CW,(y1-Y+clamp(y/pt[1]))*CH]:[0,0];
  const pts=useMemo(()=>pt?items.filter(({u,j})=>u[3]!==null&&u[4]!==null&&R.st[j]!=='p').sort((a,b)=>'nact'.indexOf(R.st[a.j])-'nact'.indexOf(R.st[b.j])):[],[pt,items,R]);
  // 같은 위치 = 같은 Die, 관통 판정 범위 안 결함 둘 이상
  const groups=useMemo(()=>{const out:{X:number;Y:number;x:number;y:number;n:number;r:number}[]=[];
    for(const {u} of pts){const g=out.find(o=>o.X===u[1]&&o.Y===u[2]&&Math.hypot(o.x-u[3]!,o.y-u[4]!)<=r.cfg.judge);
      if(g){g.n++;g.r=Math.max(g.r,Math.hypot(g.x-u[3]!,g.y-u[4]!));}else out.push({X:u[1],Y:u[2],x:u[3]!,y:u[4]!,n:1,r:0});}
    return out.filter(g=>g.n>1);},[pts,r.cfg.judge]);
  const full=useMemo(()=>[-rad+W/2,-rad+H/2,rad*2,rad*2],[rad,W,H]);
  const [vb,setVb]=useState<number[]|null>(null);
  useEffect(()=>setVb(null),[wafer,p.id]);
  const v=vb||full;
  const svg=useRef<SVGSVGElement>(null),leg=useRef<HTMLDivElement>(null),[dispW,setDispW]=useState(560);
  const live=useRef({v,full});live.current={v,full};
  const drag=useRef<{x:number;y:number;v:number[];moved:boolean}|null>(null);
  const has=cells.length>0;
  useEffect(()=>{const s=svg.current;if(!s)return;
    const ro=new ResizeObserver(()=>setDispW(s.clientWidth||560));ro.observe(s);
    const wheel=(e:WheelEvent)=>{e.preventDefault();const m=s.getScreenCTM();if(!m)return;
      const {v,full:F}=live.current,q=new DOMPoint(e.clientX,e.clientY).matrixTransform(m.inverse());
      const nw=Math.min(F[2],Math.max(F[2]/400,v[2]*Math.exp(e.deltaY*.0015))),f=nw/v[2];
      setVb(nw>=F[2]*.999?null:[q.x-(q.x-v[0])*f,q.y-(q.y-v[1])*f,nw,v[3]*f]);};
    s.addEventListener('wheel',wheel,{passive:false});return()=>{ro.disconnect();s.removeEventListener('wheel',wheel);};},[has]);
  const upx=v[2]/dispW,dotT=5*upx,dotN=3.2*upx,judgeU=pt?r.cfg.judge/pt[0]*CW:0;
  const base=r.base[p.up]?.[wafer];
  const wi=p.wafers.indexOf(wafer);
  const ws=items.map(({j})=>R.st[j]).join('');
  function save(){const s=svg.current;if(!s)return;const cs=getComputedStyle(s);
    onSave(s,[['--ws-t','관통'],['--ws-c','확인 필요'],['--ws-n','이 Layer 에서 처음']].map(([c,t])=>[cs.getPropertyValue(c).trim(),t] as [string,string]));}
  return <div className="ws-card ws-center ws-pair">
    <div className="ws-tvh"><h4>{p.up} Top view</h4><span className="ws-badge">{p.lo} ↔ {p.up}, {LKIND[up?.kind||'']||p.upTool}</span>
      <span className="ws-wnav"><button type="button" className="ws-tb" aria-label="이전 Wafer" disabled={wi<=0} onClick={()=>setWafer(p.wafers[wi-1])}>‹</button>
        <select aria-label="Wafer" value={wafer} onChange={e=>setWafer(e.target.value)}>{p.wafers.map(w=><option key={w}>{w}</option>)}</select>
        <span className="ws-hn">{wi+1} / {p.wafers.length}</span>
        <button type="button" className="ws-tb" aria-label="다음 Wafer" disabled={wi>=p.wafers.length-1} onClick={()=>setWafer(p.wafers[wi+1])}>›</button>
        <button type="button" className="ws-tb" disabled={busy||!has} title="보이는 Top view PNG + 사진 리스트에 보이는 결함 CSV" onClick={save}>💾 저장</button>
        <button type="button" className="ws-tb" title="새 창: 구분, 범례, 필터, 리스트, 사진 정보" onClick={onDetail}>🔍 자세히 보기</button></span></div>
    <p className={'ws-stl '+p.status}><b>{p.text}</b>
      {p.status==='auto'&&p.F&&<span>보정 초점: 관통 결함 {p.F.defs}개, Wafer {p.F.wafers}장{p.far&&', Die 전체에서 찾음'}</span>}
      {p.status==='conf'&&<span>사람이 고른 사진 매칭 {p.picks.filter(x=>x[1]!==null).length}개</span>}
      {p.status==='chk'&&<span>{r.msg}</span>}
      {p.corr&&<span className="v">보정 값 {xy(p.corr)} µm</span>}
      {p.cards.length>0&&<button type="button" className="ws-amb" onClick={onPick}>사진 매칭 ({p.cards.length})</button>}<Why text={p.why}/></p>
    <p className="ws-cnt">이 Wafer: 결함 <b>{items.length}</b>, 관통 <b>{cnt(ws,'t')}</b>{cnt(ws,'c')>0&&<>, 확인 필요 <b>{cnt(ws,'c')}</b></>}{cnt(ws,'p')>0&&<>, 위치 없음 <b>{cnt(ws,'p')}</b></>}
      <span className="ws-hn"> 맨 아래 Layer 기준 보정 값 {xy(base)} µm</span></p>
    <div className="ws-leg" ref={leg}><span><i className="ws-mk t"/>관통 (아래 Layer 부터)</span><span><i className="ws-mk c"/>확인 필요</span><span><i className="ws-mk n"/>이 Layer 에서 처음</span>
      <span><i className="ws-mk g"/>같은 위치 결함 (누르면 그 Die)</span><span><i className="ws-mk lo"/>아래 Layer 결함만</span></div>
    {has&&<div className={'ws-mapbox'+(flying?' ws-hide':'')}><svg ref={svg} className={'ws-map'+(vb?' zoom':'')} role="img" aria-label="Wafer Map" viewBox={v.join(' ')} data-key={p.up+'|'+wafer}
      onPointerDown={e=>{if(vb&&e.button===0)drag.current={x:e.clientX,y:e.clientY,v,moved:false};}}
      onPointerMove={e=>{const d=drag.current;if(!d||!(e.buttons&1))return;const dx=e.clientX-d.x,dy=e.clientY-d.y;
        if(!d.moved){if(Math.hypot(dx,dy)<4)return;d.moved=true;e.currentTarget.setPointerCapture(e.pointerId);}
        const q=d.v[2]/dispW;setVb([d.v[0]-dx*q,d.v[1]-dy*q,d.v[2],d.v[3]]);}}
      onPointerUp={()=>{setTimeout(()=>{drag.current=null;},0);}}
      onClickCapture={e=>{if(drag.current?.moved)e.stopPropagation();}}>
      <circle className="ws-wafer" cx={W/2} cy={H/2} r={rad-2}/>
      <path className="ws-notch" d={`M${W/2-7} ${H/2+rad-2} L${W/2} ${H/2+rad-11} L${W/2+7} ${H/2+rad-2}`}/>
      {cells.map(c=><rect key={c.X+','+c.Y} x={(c.X-x0)*CW} y={(y1-c.Y)*CH} width={CW} height={CH} className={'ws-die '+(c.st==='lo'?'lo':pt?'':c.st)+(die&&die[0]===c.X&&die[1]===c.Y?' on':'')}
        onClick={()=>setDie(die&&die[0]===c.X&&die[1]===c.Y?null:[c.X,c.Y])}>
        <title>{`Die (${c.X}, ${c.Y}) 관통 ${c.t}, 확인 필요 ${c.c}, 이 Layer 에서 처음 ${c.n}`}</title></rect>)}
      {pt&&judgeU/upx>4&&pts.map(({u,j})=>{const s=R.st[j],i=R.lo[j],d=i!==null&&i!==undefined?D[i]:null;
        if((s!=='t'&&s!=='c')||!d||d[3]===null||d[4]===null)return null;const [cx,cy]=at(u[1],u[2],d[3]+(p.corr?.[0]||0),d[4]+(p.corr?.[1]||0));
        return <circle key={'r'+j} className="ws-ring" cx={cx} cy={cy} r={judgeU}><title>{`${p.lo} #${i!+1} 보정 자리, 관통 판정 범위 ${r.cfg.judge} µm`}</title></circle>;})}
      {pt&&groups.map((g,n)=>{const [cx,cy]=at(g.X,g.Y,g.x,g.y),rr=Math.max(g.r/pt[0]*CW+dotT*1.6,dotT*2.2);
        return <g key={'g'+n} className="ws-grp" onClick={()=>setDie([g.X,g.Y])}><circle cx={cx} cy={cy} r={rr}/>
          <text x={cx+rr} y={cy-rr} fontSize={11*upx}>{g.n}</text><title>{`같은 위치 결함 ${g.n}개, Die (${g.X}, ${g.Y})`}</title></g>;})}
      {pt&&pts.map(({u,j})=>{const s=R.st[j],[cx,cy]=at(u[1],u[2],u[3]!,u[4]!);
        return <circle key={j} className={'ws-pt '+s+(hot===keyOf(p.up,j)?' hot':'')} r={s==='t'||s==='c'?dotT:dotN} cx={cx} cy={cy}/>;})}
    </svg></div>}
    <p className="ws-hn ws-foot">{die?<>Die ({die[0]}, {die[1]}) 만 보는 중 <button type="button" className="linklike" onClick={()=>setDie(null)}>모두 보기</button></>:'Die 를 누르면 그 Die 결함만'}
      {vb?<>. <button type="button" className="linklike" onClick={()=>setVb(null)}>⤢ 전체 보기</button></>:'. 휠 = 확대, 끌기 = 옮기기'}
      {cnt(ws,'p')>0&&<>. 위치 없음 {cnt(ws,'p')}개 = 지도에 없음(사진 리스트에만)</>}
      {pt?<>. Die 크기 {num(pt[0],0)} × {num(pt[1],0)} µm{up?.pitchHow!=='장비 값'&&` (${up?.pitchHow})`}</>:'. Die 크기 모름 = Die 칸만 색칠'}</p>
  </div>;
}

/* ------------------------------------------------------------------ 자세히 보기 새 창(시안 openDv: KLA, Cam Wafer Map 탭과 같은 부품 = 구분 + 범례, 필터, 리스트, 사진 정보) */
const PEN=['#7a8798','#d0652a','#b8402a','#93263b','#6d1f4f','#4b1d5e','#2e1a5a','#1b1442'];   // 관통 Layer 수(시안 PEN): 1 = 이 Layer 만(회색), 2 부터 진해짐
type Axe='pen'|'cls'|'st';
type Rg=[number|null,number|null];
type DvF={x:Rg;y:Rg;d:Rg;ph:Set<string>;st:Set<string>;cls:Set<string>};   // Set = 끈 칩
const DVF0=():DvF=>({x:[null,null],y:[null,null],d:[null,null],ph:new Set(),st:new Set(),cls:new Set()});
const inRg=(v:number|null|undefined,[a,b]:Rg)=>(a===null&&b===null)||(v!==null&&v!==undefined&&(a===null||v>=a)&&(b===null||v<=b));
const spanOf=(vs:(number|null|undefined)[]):[number,number]|null=>{let a=Infinity,b=-Infinity;for(const v of vs)if(v!==null&&v!==undefined){if(v<a)a=v;if(v>b)b=v;}return b>a?[a,b]:null;};
const STC:Record<string,string>={b:'var(--grey-500)',t:'var(--ws-t)',c:'var(--ws-c)',n:'var(--grey-500)',p:'var(--ws-p)',a:'var(--slate-800)'};
const DV_MAX=1500;

function DetailWin({r,rows,S,L,wafer,wafers,hot,chk,busy,orig,win,setOrig,onLayer,onWafer,onHot,onFlip,onMany,onSaveSel,onOpen,onSave,onClose}:{r:Result;rows:Rows;S:Stack;L:string;
  wafer:string;wafers:string[];hot:string;chk:Set<string>;busy:string;orig:boolean;win:Window|null;setOrig:(v:boolean)=>void;onLayer:(k:string)=>void;onWafer:(w:string)=>void;
  onHot:(k:string)=>void;onFlip:(k:string)=>void;onMany:(keys:string[],on:boolean)=>void;onSaveSel:(k:'xlsx'|'zip')=>void;onOpen:(list:[string,number][],k:number)=>void;
  onSave:(png:Blob,list:[string,number][])=>void;onClose:()=>void}){
  const [axe,setAxe]=useState<Axe>('pen');
  const [hi,setHi]=useState<Set<string>>(()=>new Set());
  const [q,setQ]=useState('');
  const [f,setF]=useState<DvF>(DVF0);
  const [fOpen,setFOpen]=useState(false);
  const [view,setView]=useState({k:1,px:0,py:0});
  const [hov,setHov]=useState(-1);
  const [box,setBox]=useState<[number,number]>([0,0]);
  const cv=useRef<HTMLCanvasElement>(null),wrap=useRef<HTMLDivElement>(null),tw=useRef<HTMLDivElement>(null);
  const l=S.keys.indexOf(L),pl=S.plates[l],U=rows[L]?.rows||[],R=r.res[L],bottom=l===0,Ly=r.layers[l];
  useEffect(()=>{setHi(new Set());setHov(-1);},[L,wafer,axe]);
  useEffect(()=>{setView({k:1,px:0,py:0});setF(DVF0());},[L]);
  const all=U.flatMap((u,j)=>u[0]===wafer?[j]:[]);
  const stOf=(j:number)=>bottom?'b':R?.st[j]||'n';
  const tlen=(j:number)=>{const ci=S.chainOf.get(keyOf(L,j));return ci===undefined?1:S.chains[ci].to-S.chains[ci].from+1;};
  const chainTxt=(j:number)=>{const ci=S.chainOf.get(keyOf(L,j));if(ci===undefined)return '이 Layer 에만 있음';const c=S.chains[ci];return `${S.keys[c.from]} → ${S.keys[c.to]}, ${c.to-c.from+1}개 Layer`;};
  const classes=[...new Set(all.map(j=>U[j][5]||'-'))].sort();
  const keyAx=(j:number)=>axe==='pen'?'n'+Math.min(PEN.length,tlen(j)):axe==='cls'?'c'+(U[j][5]||'-'):'s'+stOf(j);
  const colAx=(k:string)=>k[0]==='n'?PEN[+k.slice(1)-1]:k[0]==='c'?MACH_PAL[Math.max(0,classes.indexOf(k.slice(1)))%MACH_PAL.length]:STC[k.slice(1)]||STC.n;
  const nameAx=(k:string)=>k[0]==='n'?(k==='n1'?'이 Layer 만':`${k.slice(1)}개 Layer 관통`):k[0]==='c'?k.slice(1):k==='sb'?'기준 Layer':ST[k.slice(1)];
  const words=q.toLowerCase().split(/\s+/).filter(Boolean);
  const text=(j:number)=>{const u=U[j];return `#${j+1} die ${u[1]}, ${u[2]} ${u[5]} ${u[6]} ${bottom?'기준 layer':ST[stOf(j)]} ${u[9]} ${chainTxt(j)} ${rawText(rows,L,u)}`.toLowerCase();};
  const list=all.filter(j=>{const u=U[j];
    if(!inRg(u[3],f.x)||!inRg(u[4],f.y)||(!bottom&&!inRg(R?.dd[j],f.d)))return false;
    if(f.ph.has(u[6]?'o':'x')||f.st.has(stOf(j))||f.cls.has(u[5]||'-'))return false;
    return !words.length||words.every(w=>text(j).includes(w));});
  const cnt=new Map<string,number>();for(const j of list){const k=keyAx(j);cnt.set(k,(cnt.get(k)||0)+1);}
  const ord=(k:string)=>k[0]==='n'?+k.slice(1):k[0]==='s'?'sbtcnpa'.indexOf(k)+0:classes.indexOf(k.slice(1));
  const leg=[...cnt.keys()].sort((a,b)=>ord(a)-ord(b));
  const nF=[f.x,f.y,f.d].filter(g=>g[0]!==null||g[1]!==null).length+[f.ph,f.st,f.cls].filter(s=>s.size).length;
  const selJ=hot&&hot.slice(0,hot.lastIndexOf('#'))===L?+hot.slice(hot.lastIndexOf('#')+1):-1;
  const keys=list.map(j=>keyOf(L,j)),nOn=keys.filter(k=>chk.has(k)).length;
  const W0=win||window;

  // 지도 그리기(화면, 💾 PNG 같음). 점 = 앱 Wafer Map 탭 규칙: 사진 있음 = 3.6 px 채움 + 흰 테두리, 없음 = 3 px(분류별은 채움, 다른 구분은 고리), 범례를 누르면 나머지 흐리게
  function paint(g:CanvasRenderingContext2D,W:number,H:number,dpr:number,o:[number,number],v:{k:number;px:number;py:number},save:boolean){
    const el=cv.current!,T=(n:string,fb:string)=>tok(el,n,fb),res=(s:string)=>s.startsWith('var(')?T(s.slice(4,-1),'#888'):s;
    const sc=(Math.min(W,H)-40)/(2*SR)*v.k,cx=W/2+v.px,cy=H/2+v.py;
    g.setTransform(dpr,0,0,dpr,dpr*o[0],dpr*o[1]);if(!save)g.clearRect(0,0,W,H);
    g.save();g.setTransform(dpr*sc,0,0,dpr*sc,dpr*(o[0]+cx),dpr*(o[1]+cy));
    const strong=T('--line-strong','#c5ced6');
    g.fillStyle=T('--bg-sunken','#f1f4f6');g.fill(DISK);g.lineWidth=1.5/sc;g.strokeStyle=strong;g.stroke(DISK);
    if(pl?.has){g.beginPath();for(const d of pl.dies)g.rect(...d);g.fillStyle='#fff';g.fill();g.lineWidth=1/sc;g.stroke();}
    for(const j of list){const pt=pl?.at.get(j);if(!pt)continue;const k=keyAx(j),col=res(colAx(k)),ph=!!U[j][6],a=hi.size&&!hi.has(k)?.15:1;
      g.globalAlpha=a;g.beginPath();g.arc(pt.u,pt.w,(ph?3.6:3)/sc,0,7);
      if(!ph&&axe!=='cls'){g.lineWidth=1.6/sc;g.strokeStyle=col;g.stroke();}
      else{g.fillStyle=col;if(ph){g.fill();g.lineWidth=1/sc;g.strokeStyle='#fff';g.stroke();}else{g.globalAlpha=a*.8;g.fill();}}}
    g.globalAlpha=1;
    const ring=(j:number,rr:number,w:number,col:string)=>{const pt=pl?.at.get(j);if(!pt)return;g.beginPath();g.arc(pt.u,pt.w,rr/sc,0,7);g.lineWidth=w/sc;g.strokeStyle=col;g.stroke();};
    if(!save){if(hov>=0)ring(hov,7,1.5,T('--text-2','#5b6672'));if(selJ>=0)ring(selJ,9,2,T('--brand','#1b345f'));}
    g.restore();
    g.fillStyle=T('--text-2','#5b6672');g.font='400 12px Pretendard, "Malgun Gothic", sans-serif';g.textAlign='left';g.textBaseline='middle';g.fillText('Notch',cx+10,cy+SR*sc-4);
    if(!all.length){g.textAlign='center';g.font='700 14px Pretendard, "Malgun Gothic", sans-serif';g.fillText(`${L} 자료 없음`,cx,cy);}
  }
  useEffect(()=>{const w=wrap.current;if(!w)return;const RO=(W0 as typeof window).ResizeObserver,ro=new RO(()=>setBox([w.clientWidth,w.clientHeight]));ro.observe(w);return()=>ro.disconnect();},[W0]);
  useEffect(()=>{const c=cv.current;if(!c||box[0]<50||box[1]<50)return;const d=W0.devicePixelRatio||1;
    if(c.width!==Math.round(box[0]*d)||c.height!==Math.round(box[1]*d)){c.width=Math.round(box[0]*d);c.height=Math.round(box[1]*d);}
    paint(c.getContext('2d')!,box[0],box[1],d,[0,0],view,false);});
  const at=(e:{clientX:number;clientY:number})=>{const c=cv.current!,b=c.getBoundingClientRect(),sc=(Math.min(b.width,b.height)-40)/(2*SR)*view.k,
    x=(e.clientX-b.left-b.width/2-view.px)/sc,y=(e.clientY-b.top-b.height/2-view.py)/sc;let best=-1,bd=(9/sc)**2;
    for(const j of list){const pt=pl?.at.get(j);if(!pt)continue;const d=(pt.u-x)**2+(pt.w-y)**2;if(d<bd){bd=d;best=j;}}return best;};
  const drag=useRef<{x:number;y:number;px:number;py:number;moved:boolean}|null>(null),vr=useRef(view);vr.current=view;
  useEffect(()=>{const c=cv.current;if(!c)return;
    const wheel=(e:WheelEvent)=>{e.preventDefault();const b=c.getBoundingClientRect(),v=vr.current,k1=Math.min(40,Math.max(1,v.k*Math.pow(1.2,-e.deltaY/100))),mx=e.clientX-b.left-b.width/2,my=e.clientY-b.top-b.height/2;
      setView(k1===1?{k:1,px:0,py:0}:{k:k1,px:mx-(mx-v.px)*k1/v.k,py:my-(my-v.py)*k1/v.k});};
    c.addEventListener('wheel',wheel,{passive:false});return()=>c.removeEventListener('wheel',wheel);},[]);
  // 키(새 창 안): ↑↓ = 리스트 차례로 결함, Enter = 사진 새 창, Space = ☑, Esc = 닫기
  const kr=useRef<(e:KeyboardEvent)=>void>(()=>{});
  kr.current=e=>{const t=e.target as HTMLElement;if(t&&(t.tagName==='INPUT'||t.tagName==='SELECT'))return;
    const at0=list.indexOf(selJ);
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){if(!list.length)return;const n=at0<0?(e.key==='ArrowDown'?0:list.length-1):Math.min(list.length-1,Math.max(0,at0+(e.key==='ArrowDown'?1:-1)));onHot(keyOf(L,list[n]));}
    else if(e.key==='Enter'&&at0>=0)onOpen(list.map(j=>[L,j]),at0);
    else if(e.key===' '&&selJ>=0)onFlip(keyOf(L,selJ));
    else if(e.key==='Escape')onClose();else return;
    e.preventDefault();};
  useEffect(()=>{if(!win)return;const h=(e:KeyboardEvent)=>kr.current(e);win.document.addEventListener('keydown',h);return()=>win.document.removeEventListener('keydown',h);},[win]);
  useEffect(()=>{tw.current?.querySelector('tr.on')?.scrollIntoView({block:'nearest'});},[hot]);
  async function save(){const c=cv.current;if(!c)return;const cs=W0.getComputedStyle(c),m=Math.min(box[0],box[1])||1;
    const png=await framePng(cs,`${r.name}, ${L}, ${wafer} 자세히 보기`,leg.map(k=>{const s=colAx(k);return[s.startsWith('var(')?tok(c,s.slice(4,-1),'#888'):s,nameAx(k)] as [string,string];}),
      (g,x,y,M)=>paint(g,M,M,1,[x,y],{k:view.k,px:view.px*M/m,py:view.py*M/m},true));
    onSave(png,list.map(j=>[L,j]));}
  const u=selJ>=0?U[selJ]:null,cc=u?coords(r,L,u):null;
  const chip=(g:'ph'|'st'|'cls',val:string,label:string,n:number,col?:string)=><button type="button" key={g+val} className="ws-dvchip" aria-pressed={!f[g].has(val)}
    onClick={()=>setF(o=>{const s=new Set(o[g]);if(s.has(val))s.delete(val);else s.add(val);return {...o,[g]:s};})}>{col&&<i style={{background:col}}/>}{label} <em>{n}</em></button>;
  const count=(fn:(j:number)=>string)=>{const m=new Map<string,number>();for(const j of all){const k=fn(j);m.set(k,(m.get(k)||0)+1);}return m;};
  const cPh=count(j=>U[j][6]?'o':'x'),cSt=count(stOf),cCl=count(j=>U[j][5]||'-');
  return <div className="ws-dv">
    <div className="ws-dvh">
      <h3>{L} 자세히 보기</h3><span className="ws-hn">Lot {r.name}, {wafer}, {SHORT[Ly?.kind||'']||Ly?.kind}</span>
      <div className="ws-tabs ws-dvly" role="tablist" aria-label="Layer">{S.keys.map((k,i)=><button type="button" role="tab" key={k} aria-selected={k===L} onClick={()=>onLayer(k)}>
        {k}<small>{S.plates[i].has?SHORT[r.layers[i].kind]||r.layers[i].kind:'없음'}</small></button>)}</div>
      <span className="ws-wnav"><button type="button" className="ws-tb" aria-label="이전 Wafer" disabled={wafers.indexOf(wafer)<=0} onClick={()=>onWafer(wafers[wafers.indexOf(wafer)-1])}>‹</button>
        <select aria-label="Wafer" value={wafer} onChange={e=>onWafer(e.target.value)}>{wafers.map(w=><option key={w}>{w}</option>)}</select>
        <button type="button" className="ws-tb" aria-label="다음 Wafer" disabled={wafers.indexOf(wafer)>=wafers.length-1} onClick={()=>onWafer(wafers[wafers.indexOf(wafer)+1])}>›</button></span>
      <span className="ws-sp"/><button type="button" className="ws-tb" onClick={onClose}>✕ 닫기</button>
    </div>
    <div className="ws-dvg">
      <div className="ws-card ws-dvmap">
        <div className="ws-dvax" role="radiogroup" aria-label="구분">{([['pen','관통별'],['cls','분류별'],['st','판정별']] as [Axe,string][]).map(([k,t])=>
          <button type="button" role="radio" key={k} aria-checked={axe===k} onClick={()=>setAxe(k)}>{t}</button>)}</div>
        <div ref={wrap} className="ws-dvcv"><canvas ref={cv} role="img" aria-label={`${L} ${wafer} Wafer Map`}
          onPointerDown={e=>{drag.current={x:e.clientX,y:e.clientY,px:view.px,py:view.py,moved:false};e.currentTarget.setPointerCapture(e.pointerId);}}
          onPointerMove={e=>{const d=drag.current;if(d){const dx=e.clientX-d.x,dy=e.clientY-d.y;if(Math.hypot(dx,dy)>4)d.moved=true;if(d.moved&&view.k>1){setView({...view,px:d.px+dx,py:d.py+dy});return;}}
            const j=at(e);if(j!==hov)setHov(j);}}
          onPointerUp={e=>{const d=drag.current;drag.current=null;if(d&&!d.moved){const j=at(e);onHot(j>=0?keyOf(L,j):'');}}}
          onPointerLeave={()=>setHov(-1)}/></div>
        <div className="ws-dvleg"><p className="ws-cap">{axe==='pen'?'관통한 Layer 수':axe==='cls'?'분류':'판정'}, 누르면 진하게</p>
          {leg.map(k=><button type="button" key={k} aria-pressed={hi.has(k)} onClick={()=>setHi(o=>{const s=new Set(o);if(s.has(k))s.delete(k);else s.add(k);return s;})}>
            <i style={{background:colAx(k)}}/><span>{nameAx(k)}</span><em>{cnt.get(k)}</em></button>)}
          {!leg.length&&<p className="ws-empty">맞는 결함 없음</p>}</div>
        <p className="ws-hn ws-dvfoot">{hov>=0?`#${hov+1}, Die (${U[hov][1]}, ${U[hov][2]}) ${U[hov][5]}, ${bottom?'기준 Layer':ST[stOf(hov)]}`:'휠 = 확대, 끌기 = 옮기기, 점 누르기 = 고르기'}
          <span className="ws-sp"/>확대 {view.k.toFixed(1)}× {view.k>1&&<button type="button" className="linklike" onClick={()=>setView({k:1,px:0,py:0})}>⤢ 전체 보기</button>}</p>
      </div>
      <div className="ws-card ws-dvlist">
        <div className="ws-dvq"><input type="search" aria-label="결함 찾기" placeholder="찾기: 번호, die, 분류, 사진 이름 (여러 단어 = 모두)" value={q} onChange={e=>setQ(e.target.value)}/>
          <button type="button" className="ws-tb" aria-expanded={fOpen} onClick={()=>setFOpen(!fOpen)}>필터{nF>0&&<b className="ws-dvn"> {nF}</b>}</button>
          {nF>0&&<button type="button" className="ws-tb" onClick={()=>setF(DVF0())}>필터 지우기</button>}</div>
        {fOpen&&<div className="ws-dvflt">
          <Range label="Die 안 x" unit="µm" span={spanOf(all.map(j=>U[j][3]))} v0={f.x[0]} v1={f.x[1]} onChange={(a,b)=>setF(o=>({...o,x:[a,b]}))}/>
          <Range label="Die 안 y" unit="µm" span={spanOf(all.map(j=>U[j][4]))} v0={f.y[0]} v1={f.y[1]} onChange={(a,b)=>setF(o=>({...o,y:[a,b]}))}/>
          {!bottom&&<Range label="보정 뒤 거리" unit="µm" span={spanOf(all.map(j=>R?.dd[j]))} v0={f.d[0]} v1={f.d[1]} onChange={(a,b)=>setF(o=>({...o,d:[a,b]}))}/>}
          <div className="ws-dvrow"><b>사진</b>{[['o','O'],['x','X']].filter(([v])=>cPh.get(v)).map(([v,t])=>chip('ph',v,t,cPh.get(v)!))}</div>
          {!bottom&&<div className="ws-dvrow"><b>판정</b>{[...'tcnpa'].filter(s=>cSt.get(s)).map(s=>chip('st',s,ST[s],cSt.get(s)!,STC[s]))}</div>}
          <div className="ws-dvrow"><b>분류</b>{classes.map((c,i)=>chip('cls',c,c,cCl.get(c)!,MACH_PAL[i%MACH_PAL.length]))}</div>
        </div>}
        <div className="ws-tvh"><span className="ws-hn">Defect <b>{list.length.toLocaleString()}</b>{list.length<all.length&&<> / {all.length.toLocaleString()}</>}, 사진 {list.filter(j=>U[j][6]).length.toLocaleString()}</span>
          <span className="ws-ckbar"><button type="button" className="ws-tb" disabled={!list.length} onClick={()=>onMany(keys,true)}>보이는 것 모두 ☑</button>
            <button type="button" className="ws-tb" disabled={!nOn} onClick={()=>onMany(keys,false)}>☑ 해제</button></span></div>
        <div ref={tw} className="table-scroll ws-dvtw"><table className="ws-table"><thead><tr><th title="☑ = 저장 목록 (Space)">☑</th><th>#</th><th>Die</th><th>x, y (µm)</th><th>분류</th>
          {!bottom&&<th>판정</th>}<th>관통</th><th>사진</th></tr></thead>
          <tbody>{list.slice(0,DV_MAX).map((j,k)=>{const u=U[j],key=keyOf(L,j);
            return <tr key={j} className={'ws-click'+(j===selJ?' on':'')} onClick={()=>onHot(key)} onDoubleClick={()=>onOpen(list.map(x=>[L,x]),k)}>
              <td onClick={e=>e.stopPropagation()}><input type="checkbox" aria-label={`${L} #${j+1} 저장`} checked={chk.has(key)} onChange={()=>onFlip(key)}/></td>
              <td><i className="ws-dvdot" style={{background:colAx(keyAx(j))}}/>{j+1}</td><td>({u[1]}, {u[2]})</td><td>{xy([u[3],u[4]])}</td><td>{u[5]}</td>
              {!bottom&&<td><span className={'ws-chip st-'+stOf(j)}>{ST[stOf(j)]}</span></td>}<td>{tlen(j)>1?chainTxt(j):'-'}</td><td>{u[6]?'O':'X'}</td></tr>;})}
            {!list.length&&<tr><td colSpan={8} className="ws-empty">{all.length?'맞는 결함이 없습니다':'이 Wafer 의 이 Layer 는 자료가 없습니다'}</td></tr>}</tbody></table></div>
        {list.length>DV_MAX&&<p className="ws-hn">앞 {DV_MAX.toLocaleString()}줄만 보임(찾기, 필터로 줄이세요). ☑ 단추와 저장은 거른 것 전부</p>}
        <div className="ws-save ws-dvsave"><b>☑ 전체 {chk.size}개</b>
          <label className="ws-opt"><input type="checkbox" checked={orig} onChange={e=>setOrig(e.target.checked)}/> 원본 이미지로 저장</label>
          <button type="button" className="ws-tb" disabled={!!busy||!chk.size} onClick={()=>onSaveSel('xlsx')}>{busy==='xlsx'?'저장 중…':'📊 엑셀 저장'}</button>
          <button type="button" className="ws-tb" disabled={!!busy||!chk.size} onClick={()=>onSaveSel('zip')}>{busy==='zip'?'저장 중…':'🗂 사진 zip 저장'}</button>
          <button type="button" className="ws-tb" disabled={!!busy||!all.length} title="보이는 지도 PNG + 보이는 결함 CSV" onClick={()=>void save()}>{busy==='view'?'저장 중…':'💾 저장'}</button></div>
      </div>
      <div className="ws-card ws-dvinfo">{u&&cc?<>
        <h4>Defect #{selJ+1} <span className="ws-hn">{wafer}, {L}</span></h4>
        <Photo key={L+selJ} layer={L} i={selJ} name={u[6]} now/>
        <dl className="ws-dvdl"><dt>Lot</dt><dd>{r.name}</dd><dt>Layer</dt><dd>{L}, {SHORT[Ly.kind]||Ly.kind}</dd><dt>Die</dt><dd>({u[1]}, {u[2]})</dd>
          <dt>Cam x, y</dt><dd>{xy([cc.cx,cc.cy])} µm{cc.kla&&<em> 환산</em>}</dd><dt>KLA x, y</dt><dd>{xy([cc.kx,cc.ky])} µm{!cc.kla&&<em> 환산</em>}</dd>
          <dt>분류</dt><dd>{u[5]||'-'}</dd>{!bottom&&<><dt>판정</dt><dd>{ST[stOf(selJ)]}{R?.dd[selJ]!==null&&R?.dd[selJ]!==undefined&&`, 보정 뒤 ${num(R.dd[selJ])} µm`}</dd></>}
          <dt>관통</dt><dd>{chainTxt(selJ)}</dd><dt>호기</dt><dd>{u[9]||'-'}</dd><dt>원래 값</dt><dd className="ws-raw">{rawText(rows,L,u)}</dd></dl>
        {u[6]&&<button type="button" className="ws-tb" onClick={()=>{const k=list.indexOf(selJ);if(k>=0)onOpen(list.map(x=>[L,x]),k);else onOpen([[L,selJ]],0);}}>⧉ 사진 새 창</button>}
      </>:<><h4>사진, 사진 정보</h4><p className="ws-empty">{all.length?'지도의 점이나 리스트 줄을 누르세요. ↑↓ = 차례로, Enter = 사진 새 창':'이 Wafer 의 이 Layer 는 자료가 없습니다'}</p></>}</div>
    </div>
  </div>;
}

/** 오른쪽 사진 리스트: 위 Layer 결함(이 Wafer, 고른 Die), 거르기 칩. 누르면 사진 새 창(↑↓ = 이 리스트 차례) */
function PhotoList({r,rows,p,wafer,die,all,list,f,setF,hot,onOpen}:{r:Result;rows:Rows;p:Pair;wafer:string;die:[number,number]|null;all:number[];list:number[];
  f:string;setF:(f:string)=>void;hot:string;onOpen:(k:number)=>void}){
  const R=r.res[p.up],U=rows[p.up].rows;
  const chainAt=useMemo(()=>{const m=new Map<string,Chain>();for(const c of r.chains)for(const st of c.steps)for(const i of st.defects)m.set(keyOf(st.layer,i),c);return m;},[r]);
  const [tabOf,setTabOf]=useState<Record<string,string>>({});   // 결함마다 고른 Layer 탭(없으면 이 Layer)
  return <div className="ws-card ws-right ws-plist">
    <div className="ws-tvh"><h4>사진 리스트</h4><span className="ws-hn">{p.up}, {wafer}{die&&<>, Die ({die[0]}, {die[1]})</>}</span></div>
    <div className="ws-fchips" role="group" aria-label="거르기">
      <button type="button" aria-pressed={!f} onClick={()=>setF('')}>전체 {all.length}</button>
      {[...'tcpan'].filter(s=>all.some(j=>R.st[j]===s)).map(s=><button type="button" key={s} aria-pressed={f===s} onClick={()=>setF(f===s?'':s)}>{ST[s]} {all.filter(j=>R.st[j]===s).length}</button>)}
    </div>
    <ul className="ws-pl">{list.map((j,k)=>{const u=U[j],s=R.st[j],i=R.lo[j];
      return <li key={j} className={'ws-pi ws-'+s+(hot===keyOf(p.up,j)?' on':'')} onClick={()=>onOpen(k)} title="사진 새 창">
        <Photo layer={p.up} i={j} name={u[6]} thumb/>
        <div><b>#{j+1}</b> <span className={'ws-chip st-'+s}>{ST[s]}</span>{u[8]?<span className="ws-chip none">재리뷰</span>:null}
          <div className="ws-pi-d">Die ({u[1]}, {u[2]}) {u[5]}</div>
          <div className="ws-hn">{(s==='t'||s==='c')&&i!==null&&i!==undefined?<>아래 {p.lo} #{i+1}, {R.dd[j]===null?'사진 매칭으로 고름':`보정 뒤 ${num(R.dd[j])} µm`}</>:s==='n'?'이 Layer 에서 처음':s==='p'?'Die 안 위치를 못 읽음':'맵이 달라 판정 안 함'}</div></div>
        {(()=>{const own=keyOf(p.up,j),c=chainAt.get(own);if(!c)return null;   // 관통 사슬 = Layer 탭마다 그 Layer 의 같은 결함 사진
          const tabs=c.steps.flatMap(st=>st.defects.map(d=>({L:st.layer,d,k:keyOf(st.layer,d)}))),cur=tabs.find(t=>t.k===tabOf[own])||tabs.find(t=>t.k===own)||tabs[0],cu=rows[cur.L]?.rows[cur.d];
          return <div className="ws-pitabs" onClick={e=>e.stopPropagation()}>
            <div role="tablist" aria-label={`#${j+1} 관통 Layer`}>{tabs.map(t=><button type="button" role="tab" key={t.k} aria-selected={t.k===cur.k}
              onClick={()=>setTabOf(o=>({...o,[own]:t.k}))}>{t.L} #{t.d+1}</button>)}</div>
            {cu&&<div className="ws-pitab"><Photo layer={cur.L} i={cur.d} name={cu[6]} thumb/><span className="ws-hn">{cur.L}, Die ({cu[1]}, {cu[2]}) {cu[5]}{cur.k===own?', 이 결함':''}</span></div>}
          </div>;})()}
      </li>;})}
      {!list.length&&<li className="ws-empty">결함 없음</li>}</ul>
  </div>;
}

/** 결함 표: ☑ 열(저장 목록), 좌표 두 장비(찍은 장비 값 = 진하게, 바꾼 값 = 흐리게 '환산'), 줄 누르기 = 사진 새 창 */
function DefectTable({r,rows,L,all,chk,onChk,onFlip,hot,onOpen,tools}:{r:Result;rows:Rows;L:string;all?:boolean;chk?:Set<string>;onChk?:(keys:string[],on:boolean)=>void;
  onFlip?:(k:string)=>void;hot?:string;onOpen?:(list:[string,number][],k:number)=>void;tools?:ReactNode}){
  const R=r.res[L],Ly=r.layers.find(x=>x.key===L),bottom=r.layers[0]?.key===L,lower=r.layers[r.layers.findIndex(x=>x.key===L)-1]?.key;
  const [w,setW]=useState('');
  const list=rows[L].rows.flatMap((u,j)=>!w||u[0]===w?[j]:[]),order=list.map(j=>[L,j] as [string,number]),keys=list.map(j=>keyOf(L,j));
  const nOn=chk?keys.filter(k=>chk.has(k)).length:0,show=all?list:list.slice(0,2000);
  const xyc=(own:boolean,a:number|null,b:number|null)=><td className={own?'ws-own':'ws-conv'}>{xy([a,b])}{!own&&a!==null&&<em> 환산</em>}</td>;
  return <div className="ws-defects"><div className="ws-tvh"><h4>{L} 결함 {rows[L].rows.length.toLocaleString()}개</h4><span className="ws-badge">{LKIND[Ly?.kind||'']||Ly?.kind}</span>
    <label className="ws-hn">Wafer <select aria-label="Wafer 거르기" value={w} onChange={e=>setW(e.target.value)}><option value="">전체</option>
      {Ly?.wafers.map(x=><option key={x}>{x}</option>)}</select></label>
    {chk&&<span className="ws-ckbar"><button type="button" className="ws-tb" onClick={()=>onChk?.(keys,true)}>보이는 것 모두 ☑</button>
      <button type="button" className="ws-tb" disabled={!nOn} onClick={()=>onChk?.(keys,false)}>☑ 해제</button><span className="ws-hn">이 표 ☑ {nOn} / {keys.length}</span></span>}
    {tools}</div>
    <div className="table-scroll ws-tscroll"><table className="ws-table"><thead><tr>{chk&&<th>☑</th>}<th>#</th><th>Wafer</th><th>Die</th><th>Cam x, y (µm)</th><th>KLA x, y (µm)</th><th>원래 값</th><th>분류</th>
      <th>Recipe</th><th>재리뷰</th><th>호기</th><th>사진</th>{!bottom&&<><th>판정</th><th>아래 결함</th></>}</tr></thead>
      <tbody>{show.map((j,k)=>{const u=rows[L].rows[j],c=coords(r,L,u),key=keyOf(L,j);
        return <tr key={j} className={'ws-'+(R?.st[j]||'')+(hot===key?' on':'')+(onOpen?' ws-click':'')} onClick={()=>onOpen?.(order,k)}>
        {chk&&<td onClick={e=>e.stopPropagation()}><input type="checkbox" aria-label={`${L} #${j+1} 저장`} checked={chk.has(key)} onChange={()=>onFlip?.(key)}/></td>}
        <td>{j+1}</td><td>{u[0]}</td><td>({u[1]}, {u[2]})</td>{xyc(!c.kla,c.cx,c.cy)}{xyc(c.kla,c.kx,c.ky)}<td className="ws-raw">{rawText(rows,L,u)}</td><td>{u[5]}</td>
        <td>{u[7]===null||u[7]===undefined?'':String(u[7])}</td><td>{u[8]?'Engr':''}</td><td>{u[9]}</td><td className="ws-raw">{u[6]||'-'}</td>
        {!bottom&&<><td><span className={'ws-chip st-'+R.st[j]}>{ST[R.st[j]]}</span></td><td>{R.lo[j]!==null&&lower?defectText(rows,lower,R.lo[j]!):''}</td></>}</tr>;})}</tbody></table></div>
    {!all&&list.length>2000&&<p className="ws-hn">앞 2,000줄만 보임(Wafer 를 고르면 줄어듦), ☑ 단추는 거른 줄 전부</p>}
  </div>;
}

/** 관통 한눈에 보기(소유자 12-10 'Wafer 격자 겹쳐 보기'): Wafer 마다 작은 맵 하나, 모든 Layer 결함 = 맨 아래 Layer 자리(3D Stack 과 같은 stackOf),
    점 색 = 관통 Layer 수(PEN, 1 = 이 Layer 에만), 확인 필요 고리가 든 결함 = 노란 테. 누르면 그 Wafer 의 Stack, Top view */
function Overview({r,rows,cur,onGo}:{r:Result;rows:Rows;cur:string;onGo:(w:string)=>void}){
  const [only,setOnly]=useState(false);
  const all=useMemo(()=>{
    const ws=[...new Set(r.layers.flatMap(L=>(rows[L.key]?.rows||[]).map(u=>u[0])))].sort((a,b)=>a.localeCompare(b,'ko',{numeric:true}));
    return ws.map(w=>{const S=stackOf(r,rows,w),dies=S.plates.reduce((a,p)=>p.dies.length>a.length?p.dies:a,S.plates[0]?.dies||[]);
      const pts:{u:number;w:number;k:number;c:boolean}[]=[];
      S.plates.forEach(pl=>{for(const q of pl.pts){const ci=S.chainOf.get(keyOf(pl.key,q.j)),c=ci===undefined?null:S.chains[ci];pts.push({u:q.u,w:q.w,k:c?c.to-c.from+1:1,c:q.s==='c'});}});
      pts.sort((a,b)=>a.k-b.k);
      const deep=S.chains.reduce((m,c)=>Math.max(m,c.to-c.from+1),0),nc=pts.filter(q=>q.c).length;
      return {w,dies:dies.map(d=>`M${d[0].toFixed(1)} ${d[1].toFixed(1)}h${d[2].toFixed(1)}v${d[3].toFixed(1)}h${(-d[2]).toFixed(1)}z`).join(''),pts,n:S.chains.length,deep,nc};});
  },[r,rows]);
  if(!all.length)return null;
  const ks=[...new Set(all.flatMap(a=>a.pts.map(q=>q.k)))].sort((a,b)=>a-b);
  const dot=(q:{u:number;w:number},rr:number)=>`M${(q.u-rr).toFixed(1)} ${q.w.toFixed(1)}a${rr} ${rr} 0 1 0 ${2*rr} 0a${rr} ${rr} 0 1 0 ${-2*rr} 0`;
  return <div className="ws-ov"><div className="ws-ovh"><h3>관통 한눈에 보기 <span className="ws-hn">(Wafer {all.length}장, 모든 Layer 결함을 맨 아래 Layer 자리로 겹침, 누르면 그 Wafer)</span></h3>
      <span className="ws-sp"/><label className="ws-opt"><input type="checkbox" checked={only} onChange={e=>setOnly(e.target.checked)}/> 관통만 보기</label></div>
    <div className="ws-ovleg">{ks.map(k=><span key={k}><i style={{background:PEN[Math.min(k,PEN.length)-1]}}/>{k===1?'이 Layer 에만':`${k}개 Layer 관통`}</span>)}
      <span><i className="c"/>확인 필요 고리</span></div>
    <div className="ws-ovg">{all.map(a=><button type="button" key={a.w} className={'ws-ovw'+(a.w===cur?' on':'')} aria-pressed={a.w===cur} onClick={()=>onGo(a.w)}
        title={`${a.w}: 관통 사슬 ${a.n}개${a.deep?`, 가장 깊은 ${a.deep}개 Layer`:''}${a.nc?`, 확인 필요 ${a.nc}개`:''}`}>
      <svg viewBox={`${-SR} ${-SR} ${2*SR} ${2*SR}`} role="img" aria-label={`${a.w} 관통 맵`}>
        <path className="ws-ovwf" d={`M0 ${SR-1}A${SR-1} ${SR-1} 0 1 1 .1 ${SR-1}z`}/><path className="ws-ovdie" d={a.dies}/>
        <path className="ws-ovnotch" d={`M-7 ${SR-1}L0 ${SR-10}L7 ${SR-1}`}/>
        {ks.filter(k=>!only||k>1).map(k=><path key={k} fill={PEN[Math.min(k,PEN.length)-1]} d={a.pts.filter(q=>q.k===k).map(q=>dot(q,k>1?3:1.8)).join('')}/>)}
        <path className="ws-ovc" d={a.pts.filter(q=>q.c&&(!only||q.k>1)).map(q=>dot(q,5)).join('')}/>
      </svg>
      <span className="ws-ovcap"><b>{a.w}</b><span className="ws-hn">관통 {a.n}{a.deep>2&&`, 최대 ${a.deep}층`}{a.nc>0&&`, 확인 ${a.nc}`}</span></span></button>)}</div></div>;
}

function ChainList({r,rows,pic,onGo}:{r:Result;rows:Rows;pic?:Record<string,string>;onGo?:(c:Chain)=>void}){
  const [open,setOpen]=useState<number|null>(null);
  if(!r.chains.length)return <p className="ws-empty">관통 사슬 없음</p>;
  return <div className="ws-chains"><h3>관통 사슬 {r.chains.length}개 <span className="ws-hn">(아래 Layer 부터, 점선 = 확인 필요 고리{onGo&&', 누르면 그 Top view'})</span></h3>
    <table className="ws-table"><thead><tr><th>Wafer</th><th>Die</th><th>층</th><th>사슬</th>{!pic&&<th></th>}</tr></thead><tbody>
      {r.chains.map((c,n)=>{const root=rows[c.root[0]]?.rows[c.root[1]];
        return <Fragment key={n}><tr className={(c.steps.some(s=>s.dashed)?'ws-dashed':'')+(onGo?' ws-click':'')} onClick={()=>onGo?.(c)}>
          <td>{root?.[0]}</td><td>{root?`(${root[1]}, ${root[2]})`:''}</td><td>{c.steps.length}</td>
          <td className="ws-chain">{c.steps.map((s,k)=><span key={k} className={s.dashed?'dash':''}>{k>0&&<i aria-hidden="true">{s.dashed?' ┄ ':' → '}</i>}<b>{s.layer}</b> {s.defects.map(i=>'#'+(i+1)).join(', ')}{s.dashed&&' (확인 필요)'}</span>)}</td>
          {!pic&&<td><button type="button" className="linklike" onClick={e=>{e.stopPropagation();setOpen(open===n?null:n);}}>{open===n?'사진 닫기':'사진'}</button></td>}</tr>
          {(pic||open===n)&&<tr className="ws-chainrow"><td colSpan={5}><div className="ws-chainphotos">{c.steps.flatMap(s=>s.defects.map(i=>{const name=rows[s.layer]?.rows[i]?.[6]||'';
            return <div key={s.layer+i}><b>{s.layer} #{i+1}</b>{pic?(pic[keyOf(s.layer,i)]?<figure className="ws-photo"><img src={pic[keyOf(s.layer,i)]} alt={name}/></figure>:null)
              :<Photo layer={s.layer} i={i} name={name}/>}{pic&&<div className="ws-hn">{name||'사진 없음'}</div>}</div>;}))}</div></td></tr>}
        </Fragment>;})}
    </tbody></table></div>;
}

/** 모달 창 틀: showModal, Esc = 닫기 */
function useModal(onClose:()=>void){
  const ref=useRef<HTMLDialogElement>(null);
  useEffect(()=>{const d=ref.current;if(d&&!d.open)d.showModal();
    const esc=(e:Event)=>{e.preventDefault();onClose();};d?.addEventListener('cancel',esc);return()=>d?.removeEventListener('cancel',esc);},[onClose]);
  return ref;
}

/** 판정 설정 창(12-09 넷째 = 3줄). 저장 = 화면 칸만 바꿈 → 머리 아래 알림 줄 [다시 계산] [바꾸기 취소] */
function CfgDialog({r,cfg,setCfg,onClose}:{r:Result;cfg:Record<keyof Cfg,string>;setCfg:(c:Record<keyof Cfg,string>)=>void;onClose:()=>void}){
  const [v,setV]=useState(cfg);
  const ref=useModal(onClose);
  const bad=CFG.some(([k])=>!(Number(v[k])>0));
  return <dialog ref={ref} className="ws-dlg" aria-label="판정 설정">
    <div className="ws-dlg-h"><h3>판정 설정</h3><span className="ws-hn">줄 차례 = 계산 차례. 사람이 고른 사진 매칭은 다시 계산해도 그대로</span></div>
    <div className="ws-dlg-b">{CFG.map(([k,nm,mean])=><label key={k} className="ws-cfgrow"><span className="nm">{nm}</span><span className="ws-hn">{mean}</span>
      <span className="in"><input type="number" min={1} max={5000} aria-label={nm} value={v[k]} onChange={e=>setV({...v,[k]:e.target.value})}/> µm <em className="ws-hn">기본 {r.cfg0[k]}</em></span></label>)}
      <p className="ws-hn">안에서 고정: 보정 초점 원 {r.fixed.circ} µm, 보정 초점 범위 {r.fixed.incl} µm, 자동 보정 기준 결함 {r.fixed.minDef}개 + Wafer {r.fixed.minWaf}장, 판정 경계 {r.fixed.border} µm</p></div>
    <div className="ws-dlg-f"><button type="button" className="ws-tb" onClick={()=>setV({cand:String(r.cfg0.cand),judge:String(r.cfg0.judge),chk:String(r.cfg0.chk)})}>기본 값으로</button>
      <span className="ws-sp"/><button type="button" className="ws-tb" onClick={onClose}>취소</button>
      <button type="button" className="ws-tb ws-go" disabled={bad} onClick={()=>{setCfg(v);onClose();}}>저장</button></div>
  </dialog>;
}

/* 사진 매칭 창(4절, 6절): 기준 사진(아래 결함)마다 같은 Die 위 결함 후보(가까운 순) + '매칭 없음', 미리 고르지 않음.
   [확인] = 안 고른 기준 사진 → 매칭 없음 확인, 자동 보정 안 된 Layer 매칭에서 매칭 1개 → 경고(2개 필요), 두 곳 같은 수 → 하나 더 고르기 또는 한 곳 고름. */
function PickDialog({p,rows,msg,onClose,onDone}:{p:Pair;rows:Rows;msg:string;onClose:()=>void;onDone:(r:Result)=>void}){
  const [pick,setPick]=useState<Pick>(()=>Object.fromEntries(p.picks.filter(([i])=>p.cards.some(c=>c.lo===i))));
  const [ask,setAsk]=useState<{kind:'none'|'one'|'tie';n?:number;tie?:number[][]}>();
  const [busy,setBusy]=useState(false);
  const ref=useModal(onClose);
  const manual=p.st!=='auto';
  const left=p.cards.filter(c=>pick[c.lo]===undefined).length;
  const matched=p.cards.filter(c=>typeof pick[c.lo]==='number').length;
  async function req<T>(method:string,picks:Pick){
    const list=p.cards.map(c=>[c.lo,typeof picks[c.lo]==='number'?picks[c.lo]:null]);
    return (await desktop.request(method,{pair:p.id,picks:list}).promise).waferstack as T;
  }
  async function submit(step:'none'|'one'|'tie'|'apply',picks=pick){
    try{
      if(step==='none'&&left){setAsk({kind:'none',n:left});return;}
      if((step==='none'||step==='one')&&manual&&matched===1){setAsk({kind:'one'});return;}
      setBusy(true);
      const plan=await req<{mode:string;tie?:number[][];drop?:number[]}>('ws_plan',picks);
      if(plan.mode==='tie'){setAsk({kind:'tie',tie:plan.tie});return;}
      const r=await req<Result>('ws_apply',picks);
      if(plan.drop?.length)notify(`고른 매칭 중 적은 쪽 ${plan.drop.length}개 = 매칭 없음 처리`,'info');
      onDone(r);
    }catch(e){notify(errorText(e),'error');}
    finally{setBusy(false);}
  }
  function keepTie(g:number[]){   // 한 곳 고름 = 다른 곳 매칭은 매칭 없음
    const all=new Set(ask?.tie?.flat());const next={...pick};for(const i of all)if(!g.includes(i))next[i]=null;
    setPick(next);setAsk(undefined);void submit('apply',next);
  }
  return <dialog ref={ref} className="ws-dlg ws-pick" aria-label="사진 매칭">
    <div className="ws-dlg-h"><h3>사진 매칭: {p.lo} → {p.up} <span className="ws-hn">{p.loTool} → {p.upTool}</span></h3>
      <span className="ws-hn">{manual?msg:'판정 경계(확인 필요) 결함의 매칭을 사진으로 고르세요.'} 기준 사진 {p.cards.length}개, 고름 {p.cards.length-left}개(매칭 {matched}개)</span></div>
    <div className="ws-dlg-b">{p.cards.map(c=>{const b=rows[p.lo].rows[c.lo];const got=pick[c.lo];
      return <div key={c.lo} className={'ws-card2'+(got===undefined?'':' done')}>
        <div className="ws-base"><b>기준 {p.lo} #{c.lo+1}</b><span className="ws-hn">{b[0]} Die ({b[1]}, {b[2]}) {b[5]}</span><Photo layer={p.lo} i={c.lo} name={b[6]}/></div>
        <div className="ws-cands">{c.cands.map(([j,dd],k)=>{const u=rows[p.up].rows[j];
          return <label key={j} className={'ws-cand'+(got===j?' sel':'')}><input type="radio" name={'c'+c.lo} checked={got===j} onChange={()=>setPick({...pick,[c.lo]:j})}/>
            <span className="ws-cand-h">{p.up} #{j+1} {u[5]} <span className="ws-hn">{num(dd)} µm</span>{k===0&&<span className="ws-chip auto"> 추천</span>}</span><Photo layer={p.up} i={j} name={u[6]}/></label>;})}
          <label className={'ws-cand none'+(got===null?' sel':'')}><input type="radio" name={'c'+c.lo} checked={got===null} onChange={()=>setPick({...pick,[c.lo]:null})}/>매칭 없음</label>
        </div></div>;})}</div>
    {ask?<div className="ws-ask ws-dlg-f" role="alertdialog">
      {ask.kind==='none'&&<><p>고르지 않은 기준 사진 {ask.n}개 = 매칭 없음 처리</p><span className="ws-sp"/>
        <button type="button" className="ws-tb" onClick={()=>setAsk(undefined)}>돌아가기</button>
        <button type="button" className="ws-tb ws-go" onClick={()=>{const next={...pick};for(const c of p.cards)if(next[c.lo]===undefined)next[c.lo]=null;setPick(next);setAsk(undefined);void submit('one',next);}}>매칭 없음으로 확인</button></>}
      {ask.kind==='one'&&<><p>매칭 1개 (2개 필요). 사진 매칭 2개를 고르면 보정 값이 더 확실합니다.</p><span className="ws-sp"/>
        <button type="button" className="ws-tb" onClick={()=>setAsk(undefined)}>돌아가기</button>
        <button type="button" className="ws-tb ws-go" onClick={()=>{setAsk(undefined);void submit('tie');}}>1개로 진행</button></>}
      {ask.kind==='tie'&&<><p>고른 매칭이 두 곳으로 나뉨(같은 수). 매칭을 하나 더 고르거나 한 곳을 고르세요.</p><span className="ws-sp"/>
        <button type="button" className="ws-tb" onClick={()=>setAsk(undefined)}>매칭 1개 더 고르기</button>
        {ask.tie?.map((g,k)=><button type="button" className="ws-tb" key={k} onClick={()=>keepTie(g)}>{g.map(i=>`${p.lo} #${i+1}`).join(', ')} 쪽</button>)}</>}
    </div>
    :<div className="ws-pickbar ws-dlg-f"><span className="ws-sp"/><button type="button" className="ws-tb" onClick={onClose}>취소</button>
      <button type="button" className="ws-tb ws-go" disabled={busy} onClick={()=>void submit('none')}>확인</button></div>}
  </dialog>;
}

/* Status 저장(6A, 6B, 6E): 화면과 같은 부품, 같은 클래스(앱 CSS 를 그대로 넣음), 단추 없음. */
function StatusDoc({r,rows,pic}:{r:Result;rows:Rows;pic:Record<string,string>}){
  return <section className="ws ws-status">
    <div className="ws-card ws-head"><h2>Wafer Stack Status: {r.name}</h2><span className="ws-sp"/>
      <span className="ws-hn">{r.lot}, 저장 {new Date().toLocaleString('ko-KR')}</span></div>
    <p className="ws-ban mut">판정 설정: {CFG.map(([k,nm])=>`${nm} ${r.cfg[k]} µm`).join(', ')}{r.skipped.length>0&&<>. 자료 없는 Layer = 건너뜀: {r.skipped.join(', ')}</>}</p>
    <div className="ws-doc2"><div className="ws-card"><LayerList r={r} sel="" onSel={()=>undefined} doc/></div><div className="ws-card"><PairList r={r} doc/></div></div>
    <div className="ws-card"><ChainList r={r} rows={rows} pic={pic}/></div>
    {r.layers.map(L=>rows[L.key]&&<div key={L.key} className="ws-card"><DefectTable r={r} rows={rows} L={L.key} all/></div>)}
  </section>;
}
