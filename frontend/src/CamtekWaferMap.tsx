import {useEffect,useMemo,useRef,useState} from 'react';
import type {ReactNode} from 'react';
import {createPortal} from 'react-dom';
import {desktop,defectPick,fsStat,fsWalk} from './desktop';
import type {FsRoot} from './desktop';
import {notify,fail} from './ui';
import {openPath} from './OpenPath';
import {MACH_PAL} from './batchData';
import {Range,SearchIcon} from './KlaWaferMap';
import * as R6 from 'virtual:rev6core';
import './klawafermap.css';
import './camtekwafermap.css';

/* CAMTEK › Defect 분석 › Defect Map = 새 Wafer Map 화면(2026-12-03, 소유자 "KLA wafer map 처럼, 지금은 뼈대").
   시안 = docs/design/Camtek_WaferMap_시안_v2.html. 화면 틀, 클래스 = KLA › Wafer Map(KlaWaferMap.tsx, klawafermap.css) 그대로,
   Camtek 에만 있는 칸 = camtekwafermap.css(cwm-*). 계산(폴더 인식, Surface.flt, Color/Gray 연결, Gray 위치, Die 지도, 같은 Defect 짝)은
   rev6 HTML 함수를 빌드 때 그대로 가져와 쓴다(virtual:rev6core = frontend/rev6core.mjs) — [Defect 분류] 탭과 같은 계산.
   원본은 읽기만(defect_fs 읽기 전용 통로, 고른 폴더 안만). 저장 = 로컬 결과 폴더 CAMTEK WaferMap\ 에 PNG + CSV(엔진 cwm_save).
   모드: [Wafer Map] = 스캔 하나의 Lot, [반복 스캔 비교] = 같은 Lot 을 여러 번 스캔한 폴더들(폴더 생성 날짜 순 A, B, C)에서 같은 Defect 를 몇 번 잡았는지. */

/* eslint-disable @typescript-eslint/no-explicit-any */
export type W={s:any;scan:number;lot:string;slot:string;key:string;D:D[];ph:number};
export type Ph='cg'|'c'|'g'|'x';
/** defect 하나(rev6 defect d + 이 화면 값). X, Y = Wafer 좌표 µm(x, y), m = 맵 Die(mapDie). */
export type D={d:any;w:W;k:number;key:string;X:number;Y:number;slot:string;m:any;c:any;g:any;ph:Ph;cls:number;org:number;rcp:string;zn:string;
  ca:number;area:number;wid:number;len:number;hay:string};
type Scan={root:FsRoot;made:number;ca:number|null;ws:W[];sum:string;errs:string[]};
/** 리스트, 지도의 한 줄: Wafer Map = defect 하나, 반복 스캔 비교 = 같은 Defect 묶음(mask = 잡은 스캔 비트). */
type It={key:string;rep:D;mem:D[];mask:number;hit:number;dist:number};
export type Flt={r:Record<RKey,[number|null,number|null]>;ph:Set<Ph>;cls:Set<number>;org:Set<number>;rcp:Set<string>;zn:Set<string>;rg:Set<number>};
export type RKey='ca'|'area'|'wid'|'len';
type View={k:number;px:number;py:number};
type Pt={it:It;x:number;y:number};
type Viewer={title:string;sub:string;body:ReactNode};

export const RK:[RKey,string,string][]=[['ca','Contrast(실제)',''],['area','Area','µm²'],['wid','Width','µm'],['len','Length','']];
export const F0=():Flt=>({r:{ca:[null,null],area:[null,null],wid:[null,null],len:[null,null]},ph:new Set(),cls:new Set(),org:new Set(),rcp:new Set(),zn:new Set(),rg:new Set()});
export const PH:[Ph,string][]=[['cg','Color, Gray'],['c','Color 만'],['g','Gray 만'],['x','없음']];
export const PHS:Record<Ph,string>={cg:'O',c:'C',g:'G',x:'X'};
export const ROW_H=26;const TOL0=2;
export const fmt=(n:number)=>n.toLocaleString('ko-KR');const ab=(k:number)=>String.fromCharCode(65+k);
const dt=(ms:number)=>{if(!ms)return '-';const t=new Date(ms),p=(n:number)=>String(n).padStart(2,'0');return `${t.getFullYear()}-${p(t.getMonth()+1)}-${p(t.getDate())} ${p(t.getHours())}:${p(t.getMinutes())}`;};
const bits=(m:number)=>{let n=0;for(;m;m&=m-1)n++;return n;};
export const tick=()=>new Promise(r=>setTimeout(r,0));
export function cssVar(el:Element,name:string,fallback:string){return getComputedStyle(el).getPropertyValue(name).trim()||fallback;}
export const fileOf=(s:any,name:string)=>name?s.files.get(R6.lower(R6.cleanName(name)))||null:null;
export const clsN=(s:any,code:number)=>R6.codeName(code,s?.rv?.cls)||'';
const fOn=(f:Flt,cmp:boolean)=>RK.some(([k])=>f.r[k][0]!=null||f.r[k][1]!=null)||[f.ph,f.cls,f.org,f.rcp,f.zn].some(x=>x.size>0)||(cmp&&f.rg.size>0);
const fCount=(f:Flt,cmp:boolean)=>RK.filter(([k])=>f.r[k][0]!=null||f.r[k][1]!=null).length+[f.ph,f.cls,f.org,f.rcp,f.zn,...(cmp?[f.rg]:[])].filter(x=>x.size).length;

/** rev6 Slot 하나 → 화면 defect 들(Color/Gray 연결, Die, µm 값, 검색 글 — 한 번만 계산). */
export function toW(s:any,scan:number):W{
  const w:W={s,scan,lot:s.lotName,slot:s.slotName,key:s.slot,D:[],ph:0},sp=R6.sizePix(s).pix,a2=R6.um2(s);
  for(const d of s.defects){
    d.X=d.x;d.Y=d.y;d.slot=s.slot;
    const c=R6.linkColor(d,s,R6.CTOL),g=s.geo?R6.geoHit(s.geo,d.X,d.Y,d.recipe,d.frameIdx,d.xInFrame,d.yInFrame):null;
    const co=!!(c&&fileOf(s,c.c.file)),go=!!(g&&g.frame&&fileOf(s,g.frame.file)),m=R6.mapDie(d.X,d.Y,s);
    const ph:Ph=co&&go?'cg':co?'c':go?'g':'x',org=d.orgReclassify||d.reclassify;
    const x:D={d,w,k:scan,key:`${scan}:${s.id}:${d.i}`,X:d.X,Y:d.Y,slot:s.slot,m,c:co?c:null,g:go?g:null,ph,cls:d.reclassify,org,rcp:R6.rcpName(d),zn:R6.zoneLbl(d.zone,s),
      ca:d.Contrast,area:d.area*a2,wid:d.BlobBreadth*sp,len:d.BlobLength,hay:''};
    x.hay=[w.lot,w.slot,d.no??d.id,R6.dieTxt(m),d.reclassify,clsN(s,d.reclassify),org,clsN(s,org),x.zn,x.rcp,c?.c.file,g?.frame?.file].filter(v=>v!=null&&v!=='').join(' ').toLowerCase();
    w.D.push(x);if(ph!=='x')w.ph++;
  }
  return w;
}

/** 고른 wafer 들의 맵 틀(rev6 mapGeom 과 같은 계산, 화면 상태 없이): Die 칸(맵 번호), 칸 크기, 원 중심, Flat Pos. */
function mapGeo(ws:W[]){
  const F=new Map<any,any>(),g={F,f0:null as any,dies:new Set<string>(),px:0,py:0,cols:0,rows:0,cx:0,cy:0,flat:new Set<number>()};
  let ax=0,ay=0,an=0;
  for(const w of ws){const f=R6.mapFrame(w.s);if(!f)continue;if(f.flat!=null)g.flat.add(f.flat);if(!f.ok)continue;F.set(w.s,f);
    if(!g.f0){g.f0=f;g.px=f.px;g.py=f.py;}
    g.cols=Math.max(g.cols,f.cMax-f.cMin+1);g.rows=Math.max(g.rows,f.rMax-f.rMin+1);
    if(f.cells)for(const k of f.cells){const [c,r]=k.split(',').map(Number);g.dies.add((c-f.cMin)+','+(f.rMax-r));}
    if(f.cx!=null){const [mx,my]=R6.toMap(f.cx,f.cy,f);ax+=mx;ay+=my;an++;}}
  if(an){g.cx=ax/an;g.cy=ay/an;}else{g.cx=g.cols*g.px/2;g.cy=g.rows*g.py/2;}
  return g;
}
type Geo=ReturnType<typeof mapGeo>;
const posOf=(g:Geo,d:D)=>R6.toMap(d.X,d.Y,g.F.get(d.w.s)||g.f0);

/* ------------------------------------------------------------------ 그리기(화면, PNG 같은 함수) */
type Paint={g:Geo;view:View;its:It[];sel:It|null;color:(it:It)=>string;strong:(it:It)=>boolean};
function paintMap(c:CanvasRenderingContext2D,W:number,H:number,o:Paint,el:Element){
  const {g,view:v}=o,line=cssVar(el,'--line-strong','#cfd8e3'),surf=cssVar(el,'--bg-surface','#fff'),waf=cssVar(el,'--grey-50','#f7f9fb'),
    t2=cssVar(el,'--text-2','#5f6b7a'),brand=cssVar(el,'--brand','#31517c'),navy=cssVar(el,'--slate-800','#37474f');
  const P=o.its.map(it=>[posOf(g,it.rep),it] as [[number,number],It]);
  let x0:number,y0:number,x1:number,y1:number;
  // 웨이퍼 원은 늘 다 보이게(Die 틀이 없으면 원 중심 = 장비 좌표 0, 0)
  const wx=g.px?g.cx:0,wy=g.px?g.cy:0;x0=wx-R6.WAFER_R;y0=wy-R6.WAFER_R;x1=wx+R6.WAFER_R;y1=wy+R6.WAFER_R;
  if(g.px){x0=Math.min(x0,0);y0=Math.min(y0,0);x1=Math.max(x1,g.cols*g.px);y1=Math.max(y1,g.rows*g.py);}
  for(const [[X,Y]] of P){if(X<x0)x0=X;if(Y<y0)y0=Y;if(X>x1)x1=X;if(Y>y1)y1=Y;}
  const mx=(x0+x1)/2,my=(y0+y1)/2,sc=Math.min((W-44)/Math.max(x1-x0,1),(H-44)/Math.max(y1-y0,1))*v.k,ox=W/2+v.px,oy=H/2+v.py;
  const PX=(X:number)=>ox+(X-mx)*sc,PY=(Y:number)=>oy-(Y-my)*sc;
  c.fillStyle=surf;c.fillRect(0,0,W,H);
  const R=R6.WAFER_R*sc,cx=PX(wx),cy=PY(wy);
  c.beginPath();c.arc(cx,cy,R,0,Math.PI*2);c.fillStyle=waf;c.fill();c.lineWidth=1.5;c.strokeStyle=line;c.stroke();
  if(g.px){
    const pw=g.px*sc,ph=g.py*sc,has=new Set<string>();
    for(const [[X,Y]] of P){const k=Math.floor(X/g.px)+','+Math.floor(Y/g.py);if(g.dies.has(k))has.add(k);}
    c.lineWidth=1;c.strokeStyle=line;
    for(const k of g.dies){const [i,j]=k.split(',').map(Number),l=PX(i*g.px),t=PY((j+1)*g.py);c.fillStyle=surf;c.fillRect(l,t,pw,ph);
      if(has.has(k)){c.globalAlpha=R6.DIE_DEF_ALPHA;c.fillStyle=navy;c.fillRect(l,t,pw,ph);c.globalAlpha=1;}
      if(pw>=4)c.strokeRect(l+.5,t+.5,pw,ph);}
  }
  if(R6.flatTag(g.flat).down){const nx=cx,ny=cy+R;c.beginPath();c.moveTo(nx-7,ny+1);c.lineTo(nx,ny-9);c.lineTo(nx+7,ny+1);c.closePath();
    c.fillStyle=surf;c.fill();c.strokeStyle=line;c.stroke();c.fillStyle=t2;c.font='11px sans-serif';c.fillText('Notch',nx+11,ny-1);}
  const pts:Pt[]=P.map(([[X,Y],it])=>({it,x:PX(X),y:PY(Y)}));
  pts.sort((a,b)=>+o.strong(a.it)-+o.strong(b.it));
  for(const p of pts){const st=o.strong(p.it);c.beginPath();c.arc(p.x,p.y,st?3.6:3,0,Math.PI*2);c.fillStyle=o.color(p.it);
    if(st){c.fill();c.lineWidth=1;c.strokeStyle=surf;c.stroke();}else{c.globalAlpha=.8;c.fill();c.globalAlpha=1;}}
  const s=o.sel&&pts.find(p=>p.it===o.sel);
  if(s){c.beginPath();c.arc(s.x,s.y,9,0,Math.PI*2);c.lineWidth=2;c.strokeStyle=brand;c.stroke();}
  return {pts,sc,mx,my,ox,oy};
}

/* ------------------------------------------------------------------ 사진(rev6 cgCropCanvas, cgFrameCanvas 와 같은 그림, 측정 원 없음) */
export async function grayBmp(d:D,cache:Map<string,Promise<ImageBitmap|null>>){
  const f=d.g&&fileOf(d.w.s,d.g.frame.file);if(!f)return null;const k=d.w.scan+'|'+d.w.s.id+'|'+d.g.frame.file;
  let p=cache.get(k);if(!p){p=(f.getFile() as Promise<Blob>).then((b:Blob)=>createImageBitmap(b)).catch(()=>null);cache.set(k,p);
    if(cache.size>24){const [k0,p0]=cache.entries().next().value!;cache.delete(k0);void p0.then(b=>b?.close());}}
  return p;
}
function cropSize(d:D){const c=d.c?.c,G=d.w.s.geo,raw=c?Object.fromEntries([['ImageSizeX',c.w],['ImageSizeY',c.h],['PixelSizeX',c.psx],['PixelSizeY',c.psy]].filter(e=>e[1]!=null)):{};
  return R6.cgCropSize(raw,R6.geoPix(G,d.d.recipe),G?.rcpix?.get(d.d.recipe))||R6.cgCropSize({})!;}
/** Gray 원본 픽셀을 Crop 범위만큼 그대로(늘림, 흑백 필터, Defect 박스 없음, 프레임 밖 = 검정) — rev6 cgCropCanvas 의 raw. 엑셀 '원본', zip 'gray crop/' 도 이것. */
export function cropRaw(gray:ImageBitmap,d:D){
  const hit=d.g,cs=cropSize(d),x=hit.px*gray.width/R6.hitW(hit),y=hit.py*gray.height/R6.hitH(hit),left=Math.round(x-cs.cw/2),top=Math.round(y-cs.ch/2);
  const raw=document.createElement('canvas');raw.width=cs.cw;raw.height=cs.ch;const r=raw.getContext('2d')!;r.fillStyle='#000';r.fillRect(0,0,cs.cw,cs.ch);
  const sl=Math.max(0,left),st=Math.max(0,top),sr=Math.min(gray.width,left+cs.cw),sb=Math.min(gray.height,top+cs.ch);
  if(sr>sl&&sb>st)r.drawImage(gray,sl,st,sr-sl,sb-st,sl-left,st-top,sr-sl,sb-st);
  return {raw,cs,x,y,left,top,hit};
}
export function cropCanvas(gray:ImageBitmap,d:D){
  const {raw,cs,x,y,left,top,hit}=cropRaw(gray,d);
  const out=document.createElement('canvas');out.width=cs.ow;out.height=cs.oh;const o=out.getContext('2d')!;o.imageSmoothingQuality='high';o.filter='grayscale(1)';o.drawImage(raw,0,0,cs.ow,cs.oh);o.filter='none';
  const fx=cs.ow/cs.cw,fy=cs.oh/cs.ch,[hw,hh]=R6.cgDefHalf(gray,d.d,hit);R6.cgDefBox(o,(x-left)*fx,(y-top)*fy,hw*fx,hh*fy,Math.max(cs.ow,cs.oh));
  return out;
}
export function frameCanvas(gray:ImageBitmap,d:D){
  const hit=d.g,cs=cropSize(d),cv=document.createElement('canvas');cv.width=gray.width;cv.height=gray.height;const c=cv.getContext('2d')!;c.drawImage(gray,0,0);
  const x=hit.px*gray.width/R6.hitW(hit),y=hit.py*gray.height/R6.hitH(hit);
  c.strokeStyle='#ffd23f';c.lineWidth=Math.max(2,gray.width/700);c.strokeRect(x-cs.cw/2,y-cs.ch/2,cs.cw,cs.ch);
  const [hw,hh]=R6.cgDefHalf(gray,d.d,hit);R6.cgDefBox(c,x,y,hw,hh,Math.max(gray.width,gray.height));
  return cv;
}

/* ------------------------------------------------------------------ 화면 */
export function CamtekWaferMap(){
  const [scans,setScans]=useState<Scan[]>([]),[busy,setBusy]=useState(''),stop=useRef(false);
  /** 폴더 하나 = 스캔 하나: 고르기(Windows 창) → 파일 목록(이름만) → Slot 마다 rev6 buildScan. */
  async function addScan(){
    let R:FsRoot|null;try{R=await defectPick();}catch(e){fail(e);return;}if(!R)return;
    if(scans.some(s=>s.root.path.toLowerCase()===R!.path.toLowerCase()))return notify('이미 고른 폴더입니다.','info');
    stop.current=false;setBusy('폴더 목록 만드는 중 (이름만)…');
    try{
      const [st,Wk]=await Promise.all([fsStat(R).catch(()=>({mtime:0,ctime:0})),fsWalk(R)]);
      const {units,sum}=R6.planUnits(Wk.entries);
      if(!units.length)return notify('고른 폴더에 Surface.flt 가 없습니다. Lot 폴더나 그 위 폴더를 고르세요.','error');
      const k=scans.length,known=new Map<string,any>(),ws:W[]=[],errs:string[]=[];
      if(Wk.truncated)errs.push('파일이 너무 많아 일부만 받았습니다. 더 아래 폴더를 고르세요.');
      for(let i=0;i<units.length&&!stop.current;i++){const u=units[i];setBusy(`Slot ${i+1} / ${units.length} 읽는 중: ${u.dir.replace(/\/$/,'')}`);await tick();
        try{const s=await R6.buildScan(u.dir.replace(/\/$/,'')||R!.name,u.files);R6.applyUnit(s,u,known);
          for(const e of s.errors)errs.push(`${s.slotName}: ${e}`);for(const e of s.warns)errs.push(`${s.slotName}: ${e}`);
          if(!s.errors.length)ws.push(toW(s,k));}catch(e){errs.push(`${u.dir}: ${(e as Error).message}`);}}
      if(stop.current)errs.unshift('읽기를 멈췄습니다. 그때까지 읽은 Slot 만 보입니다.');
      if(!ws.length)return notify('읽은 Slot 이 없습니다'+(errs[0]?`: ${errs[0]}`:'.'),'error');
      const m=R6.CA_RE.exec(R.name)||R6.CA_RE.exec(ws[0].lot);
      const sc:Scan={root:R,made:st.ctime||st.mtime||0,ca:m?+m[1]:null,ws,sum,errs};
      setScans(x=>reindex([...x,sc]));
    }catch(e){fail(e);}finally{setBusy('');}
  }
  /** 생성 날짜 순으로 놓고(A, B, C) 각 wafer, defect 의 스캔 번호를 다시 매김. */
  function reindex(list:Scan[]){
    const out=[...list].sort((a,b)=>a.made-b.made);
    out.forEach((s,k)=>{for(const w of s.ws){w.scan=k;for(const d of w.D){d.k=k;d.key=`${k}:${w.s.id}:${d.d.i}`;}}});
    return out;
  }
  const pickBtn=(label:string,cls='')=><button type="button" className={cls} disabled={!!busy} onClick={()=>void addScan()}>{label}</button>;
  const busyLine=busy&&<p className="hint" role="status"><span className="spinner" aria-hidden="true"/> {busy}{' '}
    <button type="button" onClick={()=>{stop.current=true;}}>읽기 멈춤</button></p>;
  return <section className="panel wm-panel cwm">
    {!scans.length?<>
      <div className="section-heading"><div><span className="step">CAMTEK</span><h2>Wafer Map</h2></div><span className="count">원본 읽기 전용</span></div>
      <p className="hint">하위 폴더에서 Surface.flt 가 있는 Slot 폴더를 모두 찾습니다. 폴더 이름 = Wafer ID, 그 위 폴더 = Lot.</p>
      <div className="wme-pickrow">
        <label className="field">폴더 경로<input aria-label="폴더 경로" readOnly value="" placeholder="[📁 폴더 고르기] 로 고릅니다 (고른 폴더 안만 읽음)"/></label>
        {pickBtn(busy?'읽는 중…':'📁 폴더 고르기','primary')}
      </div>
      {busyLine}
    </>:<Result scans={scans} busyLine={busyLine} addBtn={pickBtn('＋ 스캔 폴더 추가','wme-tb')}
      onCa={(k,v)=>setScans(x=>x.map((s,i)=>i===k?{...s,ca:v}:s))}
      onDrop={k=>setScans(x=>reindex(x.filter((_,i)=>i!==k)))} onRestart={()=>setScans([])}/>}
  </section>;
}

function Result({scans,busyLine,addBtn,onCa,onDrop,onRestart}:{scans:Scan[];busyLine:ReactNode;addBtn:ReactNode;onCa:(k:number,v:number|null)=>void;onDrop:(k:number)=>void;onRestart:()=>void}){
  const [mode,setMode]=useState<'map'|'cmp'>('map');
  const cmp=mode==='cmp'&&scans.length>1;
  const [base,setBase]=useState(0),sc=scans[Math.min(base,scans.length-1)];
  const lots=useMemo(()=>{const m=new Map<string,W[]>();for(const w of sc.ws){if(!m.has(w.lot))m.set(w.lot,[]);m.get(w.lot)!.push(w);}
    for(const l of m.values())l.sort((a,b)=>R6.natCmp(a.slot,b.slot));return m;},[sc]);
  const [lot,setLot]=useState(()=>[...lots.keys()][0]);
  const lotWs=lots.get(lot)??[...lots.values()][0]??[];
  useEffect(()=>{if(!lots.has(lot))setLot([...lots.keys()][0]);},[lots,lot]);
  /** 왼쪽 줄 = Wafer Map: 그 Lot 의 Slot, 반복 스캔 비교: 모든 스캔의 Slot(이름이 같으면 같은 wafer). */
  const rows=useMemo(()=>{
    if(!cmp)return lotWs.map(w=>({key:w.key,name:w.slot,ws:[w]}));
    const m=new Map<string,{key:string;name:string;ws:W[]}>();
    for(const s of scans)for(const w of s.ws){if(!m.has(w.key))m.set(w.key,{key:w.key,name:w.slot,ws:[]});m.get(w.key)!.ws.push(w);}
    return [...m.values()].sort((a,b)=>R6.natCmp(a.name,b.name));},[cmp,scans,lotWs]);
  const [on,setOn]=useState<Set<string>>(()=>new Set(rows.map(r=>r.key)));
  const rowKeys=rows.map(r=>r.key).join('\n');
  useEffect(()=>{setOn(new Set(rows.map(r=>r.key)));},[rowKeys]); // eslint-disable-line react-hooks/exhaustive-deps
  const [tol,setTol]=useState(TOL0),[tolIn,setTolIn]=useState(String(TOL0));
  const [flt,setFlt]=useState<Flt>(F0),[fOpen,setFOpen]=useState(true);
  const [qIn,setQIn]=useState(''),[q,setQ]=useState(''),qT=useRef(0);
  const [sel,setSel]=useState<It|null>(null),[pick,setPick]=useState(0),[view,setView]=useState<View>({k:1,px:0,py:0});
  const [pk,setPk]=useState<Map<string,boolean>>(new Map());
  const [hover,setHover]=useState<ReactNode>(null),[msg,setMsg]=useState<ReactNode>(null),[vw,setVw]=useState<Viewer|null>(null),[saving,setSaving]=useState(false);

  const shownWs=useMemo(()=>rows.filter(r=>on.has(r.key)).flatMap(r=>r.ws),[rows,on]);
  /** 반복 스캔 비교 = rev6 buildVenn(같은 Slot, 좌표 차이 tol µm 이내, 가까운 것부터 1:1, 생성 날짜 순으로 차례대로 묶음). */
  const venn=useMemo(()=>{if(!cmp)return null;const P=new Map<Scan,D[]>(scans.map(s=>[s,[]]));
    for(const w of shownWs)P.get(scans[w.scan])!.push(...w.D);
    return R6.buildVenn(scans,P,{tol},null);},[cmp,scans,shownWs,tol]);
  const all=useMemo<It[]>(()=>{
    if(!venn)return shownWs.flatMap(w=>w.D.map(d=>({key:d.key,rep:d,mem:[d],mask:0,hit:1,dist:0})));
    return venn.cl.map(c=>{const mem=c.mem as D[],rep=mem[0];
      return {key:rep.key+':c',rep,mem,mask:c.mask,hit:bits(c.mask),dist:Math.max(0,...mem.map(m=>Math.hypot(m.X-rep.X,m.Y-rep.Y)))};});},[venn,shownWs]);
  const N=scans.length;
  const regName=(m:number)=>{const L=scans.map((_,k)=>k).filter(k=>m>>k&1).map(ab).join(', '),h=bits(m);return h===N?`${L} 모두`:h===1?`${L} 만`:L;};
  const hitName=(h:number)=>h===N?`${N}번 모두`:h===1?'1번만':`${h}번`;
  const hitVar=(h:number)=>h===N?'--emerald-500':h===1?'--red-600':'--amber-500';

  /* ---------------- 분류 색(KLA 와 같은 MACH_PAL 차례), 이름 */
  const {clsColor,clsName}=useMemo(()=>{const nums=new Set<number>(),names:Record<number,string>={};
    for(const s of scans)for(const w of s.ws)for(const d of w.D){for(const c of [d.cls,d.org])if(!(c in names)){nums.add(c);names[c]=clsN(w.s,c);}}
    const col:Record<number,string>={};[...nums].filter(isFinite).sort((a,b)=>a-b).forEach((c,i)=>{col[c]=MACH_PAL[i%MACH_PAL.length];});
    return{clsColor:col,clsName:names};},[scans]);
  const box=useRef<HTMLDivElement>(null);
  const css=(n:string)=>box.current?cssVar(box.current,n,'#5f6b7a'):'#5f6b7a';
  const dotColor=(it:It)=>cmp?`var(${hitVar(it.hit)})`:it.rep.ph!=='x'?clsColor[it.rep.cls]||MACH_PAL[0]:'var(--grey-600)';

  /* ---------------- 필터, 검색 */
  const pass=useMemo(()=>{const words=q.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return(it:It)=>{const d=it.rep;return (!words.length||words.every(t=>d.hay.includes(t)||(cmp&&regName(it.mask).toLowerCase().includes(t))))
      &&RK.every(([k])=>R6.inR(d[k],flt.r[k][0],flt.r[k][1]))&&!flt.ph.has(d.ph)&&!flt.cls.has(d.cls)&&!flt.org.has(d.org)&&!flt.rcp.has(d.rcp)&&!flt.zn.has(d.zn)
      &&(!cmp||!flt.rg.has(it.mask));};},[q,flt,cmp,scans]); // eslint-disable-line react-hooks/exhaustive-deps
  const shown=useMemo(()=>all.filter(pass),[all,pass]);
  const dl=useMemo(()=>[...shown].sort((a,b)=>R6.natCmp(a.rep.slot,b.rep.slot)||a.rep.k-b.rep.k||a.rep.d.i-b.rep.d.i),[shown]);
  const spans=useMemo(()=>{const o={} as Record<RKey,[number,number]|null>;
    for(const [k] of RK){let lo=Infinity,hi=-Infinity;for(const it of all){const v=it.rep[k];if(!isFinite(v))continue;if(v<lo)lo=v;if(v>hi)hi=v;}o[k]=lo<hi?[lo,hi]:null;}return o;},[all]);
  const chipN=useMemo(()=>{const c={ph:{} as Record<string,number>,cls:{} as Record<number,number>,org:{} as Record<number,number>,rcp:{} as Record<string,number>,zn:{} as Record<string,number>,rg:{} as Record<number,number>,hit:{} as Record<number,number>};
    for(const it of all){const d=it.rep;c.ph[d.ph]=(c.ph[d.ph]||0)+1;c.cls[d.cls]=(c.cls[d.cls]||0)+1;c.org[d.org]=(c.org[d.org]||0)+1;c.rcp[d.rcp]=(c.rcp[d.rcp]||0)+1;c.zn[d.zn]=(c.zn[d.zn]||0)+1;c.rg[it.mask]=(c.rg[it.mask]||0)+1;}
    return c;},[all]);
  const stats=useMemo(()=>{const by:Record<number,number>={},hit:Record<number,number>={};let p=0;
    for(const it of shown){hit[it.hit]=(hit[it.hit]||0)+1;if(it.rep.ph!=='x'){p++;by[it.rep.cls]=(by[it.rep.cls]||0)+1;}}return{n:shown.length,m:all.length,p,by,hit};},[shown,all]);
  const narrow=fOn(flt,cmp)||!!q.trim();
  const pkOn=(it:It)=>pk.get(it.key)??true;
  const pkN=dl.reduce((a,it)=>a+(pkOn(it)?1:0),0);
  const setPkAll=(v:boolean)=>setPk(m=>{const n=new Map(m);for(const it of dl)n.set(it.key,v);return n;});

  // 고른 defect 가 빠지면(wafer 해제, 필터) 첫 defect(사진 있는 것 먼저)로.
  useEffect(()=>{if(sel&&shown.includes(sel))return;setSel(shown.find(it=>it.rep.ph!=='x')??shown[0]??null);},[shown,sel]);
  useEffect(()=>{setPick(sel?Math.max(0,sel.mem.findIndex(m=>m.ph!=='x')):0);},[sel]);
  const selD=sel?sel.mem[Math.min(pick,sel.mem.length-1)]:null;

  /* ---------------- 지도 */
  const cv=useRef<HTMLCanvasElement>(null),geoRef=useRef<ReturnType<typeof paintMap>|null>(null),[size,setSize]=useState({w:0,h:0});
  useEffect(()=>{const el=box.current;if(!el)return;const ro=new ResizeObserver(()=>setSize({w:el.clientWidth,h:el.clientHeight}));ro.observe(el);return()=>ro.disconnect();},[]);
  const geo=useMemo(()=>mapGeo(shownWs),[shownWs]);
  const paintOpts=():Paint=>({g:geo,view,its:shown,sel,strong:it=>cmp||it.rep.ph!=='x',
    color:it=>cmp?css(hitVar(it.hit)):it.rep.ph!=='x'?clsColor[it.rep.cls]||MACH_PAL[0]:css('--grey-600')});
  useEffect(()=>{const c=cv.current,el=box.current;if(!c||!el||size.w<60||size.h<60)return;   // 숨김(다른 탭), 아주 좁음 = 그리지 않음(반지름 음수 예외)
    const dpr=window.devicePixelRatio||1;c.width=Math.round(size.w*dpr);c.height=Math.round(size.h*dpr);
    const g=c.getContext('2d')!;g.setTransform(dpr,0,0,dpr,0,0);geoRef.current=paintMap(g,size.w,size.h,paintOpts(),el);});
  useEffect(()=>{const el=box.current;if(!el)return;
    const wheel=(e:WheelEvent)=>{e.preventDefault();const b=el.getBoundingClientRect(),mx=e.clientX-b.left-b.width/2,my=e.clientY-b.top-b.height/2;
      setView(v=>{const k=Math.min(80,Math.max(1,v.k*(e.deltaY<0?1.25:.8)));return k===1?{k:1,px:0,py:0}:{k,px:mx-(mx-v.px)*k/v.k,py:my-(my-v.py)*k/v.k};});};
    el.addEventListener('wheel',wheel,{passive:false});return()=>el.removeEventListener('wheel',wheel);},[]);
  const drag=useRef<{x:number;y:number;px:number;py:number;moved:boolean}|null>(null);
  function pmove(e:React.PointerEvent){
    const b=box.current!.getBoundingClientRect(),mx=e.clientX-b.left,my=e.clientY-b.top,dg=drag.current;
    if(dg){const dx=e.clientX-dg.x,dy=e.clientY-dg.y;if(Math.abs(dx)+Math.abs(dy)>4)dg.moved=true;if(dg.moved)setView(v=>({...v,px:dg.px+dx,py:dg.py+dy}));return;}
    const G=geoRef.current;if(!G){setHover(null);return;}
    const X=G.mx+(mx-G.ox)/G.sc,Y=G.my-(my-G.oy)/G.sc,f=geo.f0;
    let die='없음';if(geo.px){const i=Math.floor(X/geo.px),j=Math.floor(Y/geo.py);if(geo.dies.has(i+','+j))die=`${i}, ${j}`;}
    const wx=f?X+f.p.offX+f.cMin*f.px:X,wy=f?f.p.offY+(f.rMax+1)*f.py-Y:-Y;
    setHover(<>die <b>{die}</b>, X <b>{(wx/1000).toFixed(2)}</b> mm, Y <b>{(wy/1000).toFixed(2)}</b> mm</>);
  }
  function pup(e:React.PointerEvent){
    const was=drag.current;drag.current=null;if(!was||was.moved||!geoRef.current)return;
    const b=box.current!.getBoundingClientRect(),mx=e.clientX-b.left,my=e.clientY-b.top;let best:Pt|null=null,bd=100;
    for(const p of geoRef.current.pts){const d=(p.x-mx)**2+(p.y-my)**2;if(d<=bd){bd=d;best=p;}}
    if(best){setSel(best.it);scrollTo.current=true;}
  }

  /* ---------------- Defect 리스트(보이는 줄만 그림) */
  const list=useRef<HTMLDivElement>(null),[top,setTop]=useState(0),scrollTo=useRef(true);
  const selIdx=sel?dl.indexOf(sel):-1;
  useEffect(()=>{const el=list.current;if(!el||!scrollTo.current||selIdx<0)return;scrollTo.current=false;
    const y=selIdx*ROW_H+30;if(y<el.scrollTop+30||y>el.scrollTop+el.clientHeight-30)el.scrollTop=y-el.clientHeight/2;},[selIdx]);
  const first=Math.max(0,Math.floor(top/ROW_H)-10),last=Math.min(dl.length,first+Math.ceil(440/ROW_H)+20);
  function listKey(e:React.KeyboardEvent){
    if(e.key===' '&&sel){e.preventDefault();setPk(m=>new Map(m).set(sel.key,!pkOn(sel)));return;}
    if(e.key!=='ArrowDown'&&e.key!=='ArrowUp')return;e.preventDefault();
    const to=dl[Math.max(0,Math.min(dl.length-1,selIdx+(e.key==='ArrowDown'?1:-1)))];if(to){scrollTo.current=true;setSel(to);}
  }

  /* ---------------- 사진: Color = 파일 그대로, Gray = 프레임에서 Crop(Defect 박스). 고른 defect 만 읽음(미리 받기는 다음 단계). */
  const bmps=useRef(new Map<string,Promise<ImageBitmap|null>>()),[ph,setPh]=useState<{key:string;color:string|null;gray:string|null;busy:boolean}>({key:'',color:null,gray:null,busy:false});
  useEffect(()=>{if(!selD)return;let alive=true,url:string|null=null;const key=selD.key;setPh({key,color:null,gray:null,busy:true});
    void (async()=>{
      const cf=selD.c&&fileOf(selD.w.s,selD.c.c.file);
      try{if(cf)url=URL.createObjectURL(await cf.getFile());}catch{url=null;}
      let gray:string|null=null;const b=await grayBmp(selD,bmps.current);if(b)gray=cropCanvas(b,selD).toDataURL('image/png');
      if(alive)setPh({key,color:url,gray,busy:false});else if(url)URL.revokeObjectURL(url);
    })();
    return()=>{alive=false;if(url)URL.revokeObjectURL(url);};},[selD]);
  useEffect(()=>()=>{for(const p of bmps.current.values())void p.then(b=>b?.close());},[]);
  async function openBig(d:D){
    const b=await grayBmp(d,bmps.current),cf=d.c&&fileOf(d.w.s,d.c.c.file),gray=b?frameCanvas(b,d).toDataURL('image/jpeg',.92):null;
    const color=cf?URL.createObjectURL(await cf.getFile()):null;
    setVw({title:R6.cleanName(d.g?.frame.file||d.c?.c.file||''),sub:`${d.w.s.name}, ID ${d.d.no??d.d.id}`,body:<div className="klm-photo klm-ph-view cwm-big">
      {gray?<img src={gray} alt="Gray 프레임"/>:<p>Gray: {d.w.s.geo?R6.geoWhy(d.w.s.geo):'위치 없음'}</p>}{color?<img src={color} alt="Color" onLoad={()=>URL.revokeObjectURL(color)}/>:<p>Color: {R6.colorWhy(d.d,d.w.s,R6.CTOL)}</p>}
      <p className="hint">위 = Gray 프레임 (노란 칸 = Crop 범위, 빨간 칸 = Defect 박스), 아래 = Color.</p></div>});
  }
  const rvOpen=(d:D)=>setVw({title:'리뷰PC 정보',sub:`${d.w.s.name}, ID ${d.d.no??d.d.id}`,body:<pre className="klm-pre">{R6.rvText(d.d).split('\n').map((l,i)=><div key={i}><i>{i+1}</i>{l}</div>)}</pre>});

  /* ---------------- 저장(보이는 지도 PNG + ☑ defect CSV, 로컬 CAMTEK WaferMap\) */
  const allOn=rows.length===on.size;
  const tText=!on.size?'선택한 wafer 없음':on.size===1?`${cmp?'':`Lot ${lot}, `}${rows.find(r=>on.has(r.key))!.name}`:cmp?`wafer ${on.size}장`:allOn?`Lot ${lot} 전체, wafer ${on.size}장`:`Lot ${lot}, wafer ${on.size}장`;
  const tSub=cmp?`스캔 ${scans.map((_,k)=>ab(k)).join(', ')} 비교, 같은 Defect = 같은 Slot, ${tol} µm 이내`:'';
  const legend=():[string,string,number][]=>cmp?Array.from({length:N},(_,i)=>N-i).map(h=>[css(hitVar(h)),hitName(h),stats.hit[h]||0])
    :[...Object.keys(stats.by).map(Number).sort((a,b)=>a-b).map(c=>[clsColor[c]||MACH_PAL[0],`${c} ${clsName[c]??''}`.trim(),stats.by[c]] as [string,string,number]),[css('--grey-600'),'사진 없음',stats.n-stats.p]];
  async function save(){
    const el=box.current;if(!el||size.w<60||size.h<60)return;setSaving(true);
    try{
      const W=size.w,H=size.h,c=document.createElement('canvas');c.width=W*2;c.height=H*2;const g=c.getContext('2d')!;g.scale(2,2);
      paintMap(g,W,H,{...paintOpts(),sel:null},el);
      const font=getComputedStyle(el).fontFamily,t1=css('--text-1'),t2=css('--text-2'),line=css('--line'),surf=css('--bg-surface');
      g.fillStyle=t1;g.font=`700 14px ${font}`;g.fillText(tText,12,22);if(tSub){g.font=`12px ${font}`;g.fillStyle=t2;g.fillText(tSub,12,40);}
      g.font=`700 12px ${font}`;g.fillStyle=t2;g.fillText(R6.flatTag(geo.flat).txt,12,H-12);
      const leg=legend(),lw=190,lh=26+leg.length*17,lx=W-lw-10;g.fillStyle=surf;g.strokeStyle=line;g.fillRect(lx,10,lw,lh);g.strokeRect(lx+.5,10.5,lw,lh);
      g.font=`700 12px ${font}`;g.fillStyle=t1;g.fillText(cmp?'잡은 횟수':'범례',lx+10,27);g.font=`12px ${font}`;
      leg.forEach(([col,txt,n],k)=>{const y=44+k*17;g.fillStyle=col;g.beginPath();g.arc(lx+14,y-4,4.5,0,Math.PI*2);g.fill();g.fillStyle=t1;g.fillText(txt.length>20?txt.slice(0,19)+'…':txt,lx+26,y);
        g.fillStyle=t2;const s=fmt(n);g.fillText(s,lx+lw-10-g.measureText(s).width,y);});
      const name=(cmp?`${lot}_반복스캔${N}개_wafer${on.size}장`:`${lot}_wafer${on.size}장`).replace(/[\\/:*?"<>|]/g,'_');
      const r=(await desktop.request('cwm_save',{name,kind:'png',data:c.toDataURL('image/png').split(',')[1]}).promise).camtekmap as {stem:string;png:string;folder:string};
      const text=csvText(dl.filter(pkOn),cmp,scans);let csv='';
      for(let i=0,first=true;i<text.length||first;i+=800_000,first=false)
        csv=((await desktop.request('cwm_save',{name:r.stem,kind:'csv',data:text.slice(i,i+800_000),append:!first}).promise).camtekmap as {csv:string}).csv;
      const fn=(p:string)=>p.split(/[\\/]/).pop();
      setMsg(<>{narrow?`필터 적용 defect ${fmt(stats.n)}개, `:''}저장함 (☑ {fmt(pkN)}개): <button type="button" className="klm-link" onClick={()=>void openPath(r.folder)}>CAMTEK WaferMap</button>\<code>{fn(r.png)}</code>, <code>{fn(csv)}</code></>);
      notify(`저장했습니다: ${fn(r.png)}, ${fn(csv)}`,'ok');
    }catch(e){fail(e);}finally{setSaving(false);}
  }

  /* ---------------- 창 닫기(Esc) */
  const closeRef=useRef<HTMLButtonElement>(null);
  useEffect(()=>{if(!vw)return;closeRef.current?.focus({preventScroll:true});
    const k=(e:KeyboardEvent)=>{if(e.key==='Escape'){e.preventDefault();setVw(null);}};document.addEventListener('keydown',k);return()=>document.removeEventListener('keydown',k);},[vw]);

  const fn=fCount(flt,cmp);
  const tag=R6.flatTag(geo.flat);
  const flipSet=<K extends 'ph'|'cls'|'org'|'rcp'|'zn'|'rg'>(k:K,v:Flt[K] extends Set<infer T>?T:never)=>()=>setFlt(f=>{const s=new Set(f[k] as Set<unknown>);if(s.has(v))s.delete(v);else s.add(v);return{...f,[k]:s};});
  const chip=(key:string,isOn:boolean,label:string,n:number,flip:()=>void,dot?:string)=><label key={key} className={'klf-chip'+(isOn?'':' off')}>
    <input type="checkbox" className="klm-ck" checked={isOn} aria-label={label} onChange={flip}/>{dot&&<i className="klm-dot" style={{background:dot}}/>}<span className="nm">{label}</span><em>{fmt(n||0)}</em></label>;
  const codes=(o:Record<number,number>)=>Object.keys(o).map(Number).sort((a,b)=>a-b);
  const strs=(o:Record<string,number>)=>Object.keys(o).sort(R6.natCmp);
  const noteTxt=narrow?`${fOn(flt,cmp)&&q.trim()?'필터, 검색':fOn(flt,cmp)?'필터':'검색'}에 맞는 defect ${fmt(stats.n)} / ${fmt(stats.m)}개`:`필터 없음, defect ${fmt(stats.m)}개`;
  const recipes=[...new Set(lotWs.map(w=>w.s.rv?.recipe).filter(Boolean))].join(', ');
  const errs=scans.flatMap((s,k)=>s.errs.map(e=>(N>1?`${ab(k)} `:'')+e));
  const cnt=(ws:W[])=>{if(cmp){const h:Record<number,number>={};for(const it of all)if(ws.some(w=>w.key===it.rep.slot))h[it.hit]=(h[it.hit]||0)+1;
      return <span className="klm-cnt">{Array.from({length:N},(_,i)=>N-i).map(x=><span key={x}><i className="klm-dot" style={{background:`var(${hitVar(x)})`}}/>{fmt(h[x]||0)}</span>)}</span>;}
    const w=ws[0];return w.D.length?<span className="klm-cnt"><span><i className="klm-dot" style={{background:'var(--accent)'}}/>{fmt(w.ph)}</span><span><i className="klm-dot" style={{background:'var(--grey-600)'}}/>{fmt(w.D.length-w.ph)}</span></span>:<span className="klm-cnt">없음</span>;};
  const total=rows.reduce((a,r)=>a+r.ws.reduce((b,w)=>b+w.D.length,0),0);

  return <>
    <div className="section-heading"><div><span className="step">CAMTEK</span><h2>Wafer Map</h2></div><span className="count">wafer {fmt(rows.length)}장</span></div>
    <div className="wme-listbar"><p className="hint" style={{margin:0}}>{cmp?<>스캔 {N}개</>:<>폴더 <code>{sc.root.path}</code></>}</p>
      <span className="wme" style={{marginLeft:'auto',display:'inline-flex'}}><span className="wme-seg" role="tablist" aria-label="보기">
        <button type="button" role="tab" aria-selected={!cmp} className={cmp?'':'on'} onClick={()=>setMode('map')}>Wafer Map</button>
        <button type="button" role="tab" aria-selected={cmp} className={cmp?'on':''} onClick={()=>{setMode('cmp');if(N<2)notify('반복 스캔 비교는 스캔 폴더가 2개 이상 필요합니다. [＋ 스캔 폴더 추가] 로 더 고르세요.','info');}}>반복 스캔 비교</button></span></span>
      <button type="button" onClick={onRestart}>⟲ 새로 시작하기</button></div>
    {busyLine}
    <div className="klm-sum">
      <div>{cmp?<><span className="klm-kind org">반복 스캔</span> {N}개 <span className="klm-kind rev">같은 Slot</span> {rows.length}장 <span className="klm-kind">허용오차</span> {tol} µm</>
        :<><span className="klm-kind org">Recipe</span> {recipes||'-'} <span className="klm-kind">생성</span> {dt(sc.made)}</>}</div>
      <div>{errs.length>0&&<details className="klm-bad"><summary>경고, 읽지 못한 것 {errs.length}개</summary>{errs.map((e,k)=><p key={k}>{e}</p>)}</details>}</div>
    </div>

    {(mode==='cmp'||N>1)&&<div className="klm-flt cwm-scans"><div className="klf-body">
      <div className="frow"><span className="fh">스캔 (생성 날짜 순)</span><div className="fb"><div className="klf-chips">
        {scans.map((s,k)=><span key={s.root.id} className="klf-chip"><span className="ab" style={{background:MACH_PAL[k%MACH_PAL.length]}}>{ab(k)}</span><span className="nm" title={s.root.path}>{s.root.name}</span>
          <em>{dt(s.made)}</em><span className="cwm-ca">CA</span><input type="number" step="any" aria-label={`${s.root.name} Contrast AVG`} value={s.ca??''} onChange={e=>onCa(k,e.target.value===''?null:+e.target.value)}/>
          {!cmp&&N>1&&<button type="button" className={'wme-tb'+(k===base?' on':'')} title="Wafer Map 에 이 스캔" onClick={()=>setBase(k)}>보기</button>}
          <button type="button" className="wme-tb cwm-x" title="빼기" aria-label={`${s.root.name} 빼기`} onClick={()=>{if(N===1)onRestart();else{onDrop(k);setBase(0);}}}>✕</button></span>)}
        {addBtn}</div></div></div>
      {cmp&&<div className="frow"><span className="fh">같은 Defect</span><div className="fb"><label className="cwm-tol">같은 Slot, 좌표 차이 <input type="number" step="0.5" min="0" value={tolIn} aria-label="허용오차"
        onChange={e=>{setTolIn(e.target.value);const v=+e.target.value;if(e.target.value!==''&&v>=0)setTol(v);}}/> µm 이내 (가까운 것부터 1:1)</label></div></div>}
    </div></div>}

    <div className="klm-two" style={{['--maph' as string]:'600px'}}>
      <div className="klm-lot">
        <div className="klm-lot-head">{!cmp&&lots.size>1?<select aria-label="Lot" value={lot} onChange={e=>setLot(e.target.value)}>{[...lots.keys()].map(k=><option key={k} value={k}>Lot {k}</option>)}</select>:<b>{cmp?'같은 Slot':`Lot ${lot}`}</b>}
          <span>{cmp?`스캔 ${N}개, `:''}wafer {rows.length}장, defect {fmt(total)}</span></div>
        <div className="klm-tools"><button type="button" className="wme-tb" onClick={()=>setOn(new Set(rows.map(r=>r.key)))}>전체 선택</button>
          <button type="button" className="wme-tb" onClick={()=>setOn(new Set())}>전체 해제</button><em>{on.size}장 선택</em></div>
        <div className="klm-rows" role="listbox" aria-label="wafer" aria-multiselectable="true">
          {rows.map(r=><div key={r.key} className={'klm-row'+(on.has(r.key)?' on':'')} role="option" aria-selected={on.has(r.key)} tabIndex={0}
            onClick={()=>setOn(s=>{const n=new Set(s);if(n.has(r.key))n.delete(r.key);else n.add(r.key);return n;})}
            onKeyDown={e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();(e.currentTarget as HTMLDivElement).click();}}}>
            <input type="checkbox" className="klm-ck" checked={on.has(r.key)} aria-label={r.name} tabIndex={-1} readOnly/>
            <span className="sn">–</span><span className="klm-id"><b>{r.name}</b>{cmp&&r.ws.length<N&&<span className="klm-kind unk" title="이 Slot 이 없는 스캔이 있음">{r.ws.map(w=>ab(w.scan)).join('')}</span>}</span>{cnt(r.ws)}</div>)}</div>
        {cmp&&venn&&<Venn n={N} names={scans.map(s=>s.root.name)} counts={chipN.rg} off={flt.rg} onToggle={m=>flipSet('rg',m)()}/>}
      </div>
      <div className="klm-mapcol">
        <header className="wme-head"><div className="wme-title"><h3>{tText}</h3>{tSub&&<p>{tSub}</p>}</div>
          <div className="wme-actions"><button type="button" className="primary" disabled={!on.size||saving} onClick={()=>void save()}>{saving?'저장 중…':'💾 저장'}</button></div></header>
        <div className="wme-bar" role="toolbar" aria-label="지도 도구"><button type="button" className="wme-tb" title="휠 = 확대, 끌기 = 이동" onClick={()=>setView({k:1,px:0,py:0})}>⤢ 전체 보기</button>
          <span className="wme-zoom">확대 {view.k.toFixed(1)}×</span></div>
        <div className="wme-canvas" style={{background:'var(--bg-surface)'}}>
          <span className={'klm-tag'+(tag.ok?'':' unk')}>{tag.txt}</span>
          {!on.size&&<p className="klm-empty-map">선택한 wafer 없음</p>}
          <div className="klm-map" ref={box} onPointerDown={e=>{drag.current={x:e.clientX,y:e.clientY,px:view.px,py:view.py,moved:false};box.current!.setPointerCapture(e.pointerId);}}
            onPointerMove={pmove} onPointerUp={pup} onPointerLeave={()=>{if(!drag.current)setHover(null);}}><canvas ref={cv} role="img" aria-label="wafer map"/></div>
          {on.size>0&&<div className="klm-leg"><b>{cmp?'잡은 횟수':'범례'}</b><ul className="klm-legend">
            {cmp?Array.from({length:N},(_,i)=>N-i).map(h=>{const n=stats.hit[h]||0;return <li key={h}><i style={{background:`var(${hitVar(h)})`}}/><span>{hitName(h)}</span><em>{fmt(n)} ({stats.n?Math.round(n*100/stats.n):0}%)</em></li>;})
              :<>{codes(stats.by).map(c=><li key={c}><i style={{background:clsColor[c]}}/><span title={`${c} ${clsName[c]??''}`}>{c} {clsName[c]??''}</span><em>{fmt(stats.by[c])}</em></li>)}
                <li><i style={{background:'var(--grey-600)'}}/><span>사진 없음</span><em>{fmt(stats.n-stats.p)}</em></li>
                {geo.dies.size>0&&<li><i className="cwm-die"/><span>Defect 있는 Die</span><em/></li>}</>}</ul></div>}
        </div>
        <div className="wme-status" role="status"><span className="wme-hover">{msg??hover}</span>
          <span className="wme-counts">wafer {on.size}장, Defect <b>{fmt(stats.n)}</b>{narrow?` / ${fmt(stats.m)}`:''}{cmp?`, ${hitName(N)} ${fmt(stats.hit[N]||0)}`:`, 사진 ${fmt(stats.p)}`}</span></div>
      </div>
    </div>

    <div className={'klm-flt'+(fOpen?'':' closed')} role="group" aria-label="필터">
      <div className="klf-head"><button type="button" className="klf-tog" aria-expanded={fOpen} aria-controls="cwmFlt" onClick={()=>setFOpen(x=>!x)}>
        <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>필터{fn>0&&<em className="klf-n">{fn}</em>}</button>
        <span className="note">{noteTxt}</span><button type="button" className="wme-tb" onClick={()=>setFlt(F0())}>필터 지우기</button></div>
      <div className="klf-body" id="cwmFlt" hidden={!fOpen}>
        {cmp&&<div className="frow"><span className="fh">영역 (잡은 스캔)</span><div className="fb"><div className="klf-chips">
          {Object.keys(chipN.rg).map(Number).sort((a,b)=>bits(b)-bits(a)||a-b).map(m=>chip('r'+m,!flt.rg.has(m),regName(m),chipN.rg[m],flipSet('rg',m),`var(${hitVar(bits(m))})`))}</div></div></div>}
        <div className="frow"><span className="fh">값 범위</span><div className="fb frng">{RK.map(([k,t,u])=><Range key={k} label={t} unit={u} span={spans[k]} v0={flt.r[k][0]} v1={flt.r[k][1]}
          onChange={(a,b)=>setFlt(f=>({...f,r:{...f.r,[k]:[a,b]}}))}/>)}</div></div>
        <div className="frow"><span className="fh">사진</span><div className="fb"><div className="klf-chips">{PH.map(([v,t])=>chip(v,!flt.ph.has(v),t,chipN.ph[v],flipSet('ph',v)))}</div></div></div>
        <div className="frow"><span className="fh">리뷰 결과 (reclassify)</span><div className="fb"><div className="klf-chips">{codes(chipN.cls).map(c=>chip('c'+c,!flt.cls.has(c),`${c} ${clsName[c]??''}`.trim(),chipN.cls[c],flipSet('cls',c),cmp?undefined:clsColor[c]))}</div></div></div>
        <div className="frow"><span className="fh">장비 스캔 분류 (orgReclassify)</span><div className="fb"><div className="klf-chips">{codes(chipN.org).map(c=>chip('o'+c,!flt.org.has(c),`${c} ${clsName[c]??''}`.trim(),chipN.org[c],flipSet('org',c)))}</div></div></div>
        <div className="frow"><span className="fh">Recipe</span><div className="fb"><div className="klf-chips">{strs(chipN.rcp).map(r=>chip('p'+r,!flt.rcp.has(r),r,chipN.rcp[r],flipSet('rcp',r)))}</div></div></div>
        <div className="frow"><span className="fh">Zone</span><div className="fb"><div className="klf-chips">{strs(chipN.zn).map(z=>chip('z'+z,!flt.zn.has(z),z,chipN.zn[z],flipSet('zn',z)))}</div></div></div>
      </div>
    </div>

    <div className="klm-below">
      <div className="klm-card"><h4>Defect 리스트<em>{fmt(dl.length)}개</em></h4>
        <div className="klm-ls" role="search"><label className={'lsq'+(qIn.trim()?' on':'')}><SearchIcon/>
          <input type="search" placeholder="찾기: Slot, ID, 분류, Zone, 사진 이름 … (여러 단어 = 모두 포함)" aria-label="Defect 검색" value={qIn}
            onChange={e=>{const v=e.target.value;setQIn(v);clearTimeout(qT.current);qT.current=window.setTimeout(()=>setQ(v),300);}}
            onKeyDown={e=>{if(e.key==='Enter'){clearTimeout(qT.current);setQ(qIn);}else if(e.key==='Escape'&&qIn){e.preventDefault();e.stopPropagation();clearTimeout(qT.current);setQIn('');setQ('');}}}/></label></div>
        <div className="klm-tools cwm-pk"><span className="klm-kind org">☑ {fmt(pkN)} / {fmt(dl.length)}개</span><button type="button" className="wme-tb" onClick={()=>setPkAll(true)}>전체 선택</button>
          <button type="button" className="wme-tb" onClick={()=>setPkAll(false)}>전체 해제</button><em>☑ = 저장할 최종 목록 (CSV), Space = ☑ 바꾸기</em></div>
        <div className="klm-dlist" ref={list} tabIndex={0} aria-label="defect 리스트" onScroll={e=>setTop(e.currentTarget.scrollTop)} onKeyDown={listKey}>
          <table className="tbl"><thead><tr><th>☑</th><th>Slot</th><th>ID</th><th>die</th>{cmp&&<th>잡은 스캔</th>}<th>리뷰 결과</th><th>장비 스캔 분류</th><th>Contrast</th><th>Area (µm²)</th><th>Width (µm)</th><th>Zone</th><th style={{textAlign:'center'}}>사진</th></tr></thead>
            <tbody>{first>0&&<tr className="sp" aria-hidden="true"><td colSpan={12} style={{height:first*ROW_H}}/></tr>}
              {dl.slice(first,last).map(it=>{const d=it.rep;return <tr key={it.key} className={it===sel?'sel':''} onClick={()=>setSel(it)}>
                <td><input type="checkbox" className="klm-ck" checked={pkOn(it)} aria-label="최종 목록" onClick={e=>e.stopPropagation()} onChange={()=>setPk(m=>new Map(m).set(it.key,!pkOn(it)))}/></td>
                <td>{d.w.slot}</td><td>{d.d.no??d.d.id}</td><td>{R6.dieTxt(d.m)}</td>
                {cmp&&<td className="cwm-hit">{scans.map((_,k)=>it.mask>>k&1?<span key={k}>{ab(k)} </span>:<i key={k}>– </i>)}</td>}
                <td title={`${d.cls} ${clsName[d.cls]??''}`}><i className="klm-dot" style={{background:dotColor(it)}}/>{d.cls}</td><td title={clsName[d.org]}>{d.org}</td>
                <td>{R6.fv(d.ca)}</td><td>{R6.fv(+d.area.toPrecision(6))}</td><td>{R6.fv(+d.wid.toPrecision(6))}</td><td title={d.zn}>{d.d.zone}</td><td className="klm-ox" title={PH.find(p=>p[0]===d.ph)![1]}>{PHS[d.ph]}</td></tr>;})}
              {last<dl.length&&<tr className="sp" aria-hidden="true"><td colSpan={12} style={{height:(dl.length-last)*ROW_H}}/></tr>}</tbody></table>
          {!dl.length&&<p className="hint" style={{margin:10}}>맞는 defect 가 없습니다.</p>}
        </div></div>
      <div className="klm-card"><div className="klm-info">{!sel||!selD?<><h4 style={{margin:0,fontSize:14}}>사진, 사진 정보</h4><p className="hint" style={{margin:'6px 0 0'}}>점이나 리스트 줄을 누르세요.</p></>:<>
        <h4 style={{margin:'0 0 8px',fontSize:14}}>ID {selD.d.no??selD.d.id}<em>{selD.w.slot}, Lot {selD.w.lot}</em></h4>
        {cmp&&<div className="wme cwm-scansel"><span className="wme-seg">{scans.map((s,k)=>{const i=sel.mem.findIndex(m=>m.k===k);
          return <button key={k} type="button" className={selD.k===k?'on':''} disabled={i<0} onClick={()=>setPick(i)}>{ab(k)} {s.root.name}</button>;})}</span></div>}
        <div className="cwm-ph2">
          {selD.c?<div className="klm-photo dark"><span>Color</span>{ph.key===selD.key&&ph.color?<button type="button" title="크게 보기" onClick={()=>void openBig(selD)}><img src={ph.color} alt="Color"/></button>:ph.busy?'읽는 중…':'읽지 못함'}</div>
            :<div className="klm-photo"><span className="cwm-ph-t">Color</span>Color 사진 없음</div>}
          {selD.g?<div className="klm-photo dark"><span>Gray Crop (Defect 박스)</span>{ph.key===selD.key&&ph.gray?<button type="button" title="크게 보기" onClick={()=>void openBig(selD)}><img src={ph.gray} alt="Gray Crop"/></button>:ph.busy?'읽는 중…':'읽지 못함'}</div>
            :<div className="klm-photo"><span className="cwm-ph-t">Gray Crop</span>Gray 위치 없음</div>}
        </div>
        <dl className="klm-dl2"><dt>Wafer</dt><dd>{selD.w.slot}</dd>
          <dt>사진</dt><dd>{selD.ph==='x'?'없음':<button type="button" className="klm-link" onClick={()=>void openBig(selD)}>{R6.cleanName(selD.c?.c.file||selD.g?.frame.file||'')}</button>}</dd>
          <dt>die</dt><dd title={R6.dieEq(selD.m)}>{R6.dieTxt(selD.m)}</dd><dt>위치</dt><dd>{(selD.X/1000).toFixed(3)}, {(selD.Y/1000).toFixed(3)} mm</dd>
          <dt>Area</dt><dd>{R6.fv(+selD.area.toPrecision(6))} µm²</dd><dt>Width</dt><dd>{R6.fv(+selD.wid.toPrecision(6))} µm</dd><dt>Length</dt><dd>{R6.fv(selD.len)}</dd><dt>Contrast</dt><dd>{R6.fv(selD.ca)}</dd>
          <dt>리뷰 결과</dt><dd>{selD.cls} {clsName[selD.cls]??''}</dd><dt>장비 분류</dt><dd>{selD.org} {clsName[selD.org]??''}</dd><dt>Zone</dt><dd>{selD.zn}</dd><dt>Recipe</dt><dd>{selD.rcp}</dd>
          {cmp&&<><dt>잡은 스캔</dt><dd>{regName(sel.mask)}</dd><dt>거리</dt><dd>{sel.hit>1?`${sel.dist.toFixed(1)} µm`:'–'}</dd></>}
          <dt>리뷰PC</dt><dd><button type="button" className="klm-link" onClick={()=>rvOpen(selD)}>원문 보기</button></dd><dt>µm 환산</dt><dd>{R6.sizePix(selD.w.s).pix}</dd></dl></>}</div></div>
    </div>

    {vw&&createPortal(<div className="wm-viewer" role="dialog" aria-modal="true" aria-label={vw.title} onClick={e=>{if(e.target===e.currentTarget)setVw(null);}}><div className="wm-viewer-box klm-vw">
      <div className="wme-dlg-h"><div><h3>{vw.title}<span className="klm-ro">읽기 전용</span></h3><p>{vw.sub}</p></div><button type="button" className="wme-x" ref={closeRef} aria-label="닫기" onClick={()=>setVw(null)}>✕</button></div>
      <div className="wme-dlg-b">{vw.body}</div>
      <div className="wme-dlg-f"><button type="button" onClick={()=>setVw(null)}>닫기</button></div></div></div>,document.body)}
  </>;
}

/* ------------------------------------------------------------------ 벤다이어그램(rev6 VENN_SHAPES — 스캔 4개까지, 그 위는 영역 칩만) */
function Venn({n,names,counts,off,onToggle}:{n:number;names:string[];counts:Record<number,number>;off:Set<number>;onToggle:(m:number)=>void}){
  const cv=useRef<HTMLCanvasElement>(null),E=useRef<{cx:number;cy:number;rx:number;ry:number;r:number}[]>([]),[,setW]=useState(0);   // 크기가 바뀌면 다시 그림
  useEffect(()=>{const el=cv.current;if(!el)return;const ro=new ResizeObserver(()=>setW(el.clientWidth));ro.observe(el);return()=>ro.disconnect();},[]);
  const sh=R6.VENN_SHAPES[n];
  useEffect(()=>{const el=cv.current;if(!el||!sh)return;const w=el.clientWidth,H=el.clientHeight,dpr=window.devicePixelRatio||1;if(w<60||H<60)return;   // 숨김(다른 탭) = 0 → 반지름이 음수가 되어 canvas 가 예외
    el.width=Math.round(w*dpr);el.height=Math.round(H*dpr);
    const c=el.getContext('2d')!;c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,w,H);
    let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;for(const [cx,cy,rx,ry] of sh){const e=Math.max(rx,ry);x0=Math.min(x0,cx-e);x1=Math.max(x1,cx+e);y0=Math.min(y0,cy-e);y1=Math.max(y1,cy+e);}
    const pad=18,k=Math.min((w-2*pad)/(x1-x0),(H-2*pad)/(y1-y0)),ox=w/2-(x0+x1)/2*k,oy=H/2+(y0+y1)/2*k;
    E.current=sh.map(([cx,cy,rx,ry,rot])=>({cx:ox+cx*k,cy:oy-cy*k,rx:rx*k,ry:ry*k,r:-rot}));
    const t1=cssVar(el,'--text-1','#1f2937'),t3=cssVar(el,'--text-3','#94a3b8');
    E.current.forEach((e,i)=>{const col=MACH_PAL[i%MACH_PAL.length];c.save();c.translate(e.cx,e.cy);c.rotate(e.r);c.beginPath();c.ellipse(0,0,e.rx,e.ry,0,0,Math.PI*2);c.restore();
      c.globalAlpha=.13;c.fillStyle=col;c.fill();c.globalAlpha=1;c.strokeStyle=col;c.lineWidth=1.6;c.stroke();});
    // 영역 글 자리 = 그 영역 안 표본 점들의 가운데(4 px 격자)
    const acc=new Map<number,[number,number,number]>();
    for(let y=0;y<H;y+=4)for(let x=0;x<w;x+=4){const m=maskAt(x,y);if(!m)continue;const a=acc.get(m)||[0,0,0];a[0]+=x;a[1]+=y;a[2]++;acc.set(m,a);}
    c.textAlign='center';c.textBaseline='middle';
    for(const [m,[sx,sy,cnt]] of acc){const x=sx/cnt,y=sy/cnt;c.font='700 13px sans-serif';c.fillStyle=off.has(m)?t3:t1;c.fillText(fmt(counts[m]||0),x,y);
      if(m&(m-1))continue;const i=Math.log2(m);c.font='700 12px sans-serif';c.fillStyle=MACH_PAL[i%MACH_PAL.length];c.fillText(String.fromCharCode(65+i),x,y-16);}
  });
  function maskAt(x:number,y:number){let m=0;E.current.forEach((e,i)=>{if(R6.inEll(e,x,y))m|=1<<i;});return m;}
  return <div className="cwm-venn"><b>벤다이어그램</b>
    {sh?<canvas ref={cv} aria-label="반복 스캔 벤다이어그램" title={names.map((s,i)=>`${String.fromCharCode(65+i)} = ${s}`).join(', ')}
      onClick={e=>{const b=e.currentTarget.getBoundingClientRect(),m=maskAt(e.clientX-b.left,e.clientY-b.top);if(m)onToggle(m);}}/>
      :<p>스캔 {n}개: 벤다이어그램은 4개까지 그립니다. 아래 필터 '영역' 줄에서 고르세요.</p>}
    {sh&&<p>영역을 누르면 그 영역만 빼거나 다시 넣습니다 (아래 필터 '영역' 줄과 같음).</p>}</div>;
}

/** ☑ defect CSV(엑셀에서 바로 열리게 BOM). 반복 스캔 비교면 잡은 스캔 열 + 각 스캔의 같은 Defect. */
function csvText(its:It[],cmp:boolean,scans:Scan[]){
  const q=(v:unknown)=>{const s=v==null?'':String(v);return /[",\r\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s;};
  const head=['스캔','Lot','Slot','ID','resultID','WaferX','WaferY','Die (맵 X, Y)','장비Col','장비Row','리뷰결과','리뷰결과이름','장비스캔분류','장비스캔분류이름','Contrast','Area_um2','Area','Width_um','Width','Length','BoxW','BoxH','Recipe','Zone','Color이미지','Gray프레임','GrayPX','GrayPY',...(cmp?['잡은스캔','잡은횟수','거리_um']:[])];
  const lines=[head.join(',')];
  for(const it of its)for(const d of cmp?it.mem:[it.rep]){const x=d.d,s=d.w.s;
    lines.push([String.fromCharCode(65+d.k)+' '+scans[d.k].root.name,d.w.lot,d.w.slot,x.no??x.id,x.resultID,R6.fv(d.X),R6.fv(d.Y),R6.dieTxt(d.m),d.m?.col??'',d.m?.row??'',
      d.cls,clsN(s,d.cls),d.org,clsN(s,d.org),R6.fv(d.ca),R6.fv(d.area),x.area,R6.fv(d.wid),x.BlobBreadth,R6.fv(d.len),x.BoxWidth,x.BoxHeight,d.rcp,d.zn,
      d.c?R6.cleanName(d.c.c.file):'',d.g?R6.cleanName(d.g.frame.file):'',d.g?d.g.px.toFixed(1):'',d.g?d.g.py.toFixed(1):'',
      ...(cmp?[scans.map((_,k)=>it.mask>>k&1?String.fromCharCode(65+k):'-').join(' '),it.hit,it.dist.toFixed(2)]:[])].map(q).join(','));}
  return '﻿'+lines.join('\r\n')+'\r\n';
}
