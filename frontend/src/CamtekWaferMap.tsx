import {createContext,useContext,useEffect,useMemo,useRef,useState} from 'react';
import type {Dispatch,ReactNode,SetStateAction} from 'react';
import {desktop,defectPick,defectRoot,fsStat,fsList,fsLazy} from './desktop';
import {LoadE,HelpQ,lotTiles,useThrottle} from './DefectParts';
import type {Load,LotCnt} from './DefectParts';
import type {FsRoot} from './desktop';
import {notify,fail} from './ui';
import {openPath} from './OpenPath';
import {MACH_PAL} from './batchData';
import {Range,SearchIcon,shortPath,SavedNote} from './KlaWaferMap';
import {PopWin,ls} from './KlaPhotoWin';
import {CamtekPhotoWin,RvLines} from './CamtekPhotoWin';
import type {CpItem} from './CamtekPhotoWin';
import * as R6 from 'virtual:rev6core';
import * as CR from './camtekReview';
import './klawafermap.css';
import './camtekwafermap.css';

/* CAMTEK › Defect 분석 › Defect Map = 새 Wafer Map 화면(2026-12-03, 소유자 "KLA wafer map 처럼"). 시안 = docs/design/Camtek_WaferMap_시안_v3.html(소유자 12-03 확정).
   화면 틀, 클래스 = KLA › Wafer Map(KlaWaferMap.tsx, klawafermap.css) 그대로, Camtek 에만 있는 칸 = camtekwafermap.css(cwm-*). 계산(폴더 인식, Surface.flt, Color/Gray 연결,
   Gray 위치, Die 지도, 같은 Defect 짝)은 rev6 HTML 함수를 빌드 때 그대로 가져와 쓴다(virtual:rev6core = frontend/rev6core.mjs) — [Defect 분류] 탭과 같은 계산.
   원본은 읽기만(defect_fs 읽기 전용 통로, 고른 폴더 안만). 저장 = 로컬 결과 폴더 CAMTEK WaferMap\ 에만(엔진 cwm_save, 덮어쓰기 없음):
   💾 저장 = 보이는 지도 PNG + 보이는 Defect CSV, ☑ 목록 = 엑셀(사진 칸 안), 사진 zip(Defect 분류 새 화면과 같은 파일).
   여러 Lot(시안 B): 폴더를 여러 개 넣고 Lot = Lot 폴더(경로가 다르면 이름이 같아도 다른 Lot), 지도 = [겹쳐 보기 | 나란히 보기], die 배치가 다른 맵(맵 A, B)은 칸을 나눔.
   [반복 스캔 비교] = 지도에 ☑ 한 Lot 폴더들(폴더 생성 날짜 순 A, B, C, 4개까지)에서 같은 Slot 이름끼리, 같은 Defect 를 몇 번 잡았는지(rev6 buildVenn).
   구분(시안 A) = 점 색 [분류별 | 장비 스캔 분류별 | Lot별 | Slot별 | Recipe별], 범례 줄 = 진하게(여러 개), [나머지 숨김], wafer 줄 마우스 = 그 wafer 진하게.
   사진 새 창(시안 D) = CamtekPhotoWin(진짜 새 창, 원래 창 옆), 사진 미리 받기 = 고른 줄 둘레 PHOTO_AHEAD 개. Lot ⧉ 새 창 = 같은 화면을 새 창에 그림(다시 읽지 않음, 처음 창을 닫으면 같이 닫힘). */

/* eslint-disable @typescript-eslint/no-explicit-any */
/** wafer(Slot) 하나. key = Slot 이름(소문자, 반복 스캔 비교의 같은 Slot), sig = die 배치(맵 A, B), lk = Lot 열쇠(이 화면만), ln = 사진 연결함(Defect 분류만, false = 아직). */
export type W={s:any;scan:number;lot:string;slot:string;key:string;D:D[];ph:number;sig?:string;lk?:string;ln?:boolean};
export type Ph='cg'|'c'|'g'|'x';
/** defect 하나(rev6 defect d + 이 화면 값). X, Y = Wafer 좌표 µm(x, y), m = 맵 Die(mapDie). */
export type D={d:any;w:W;k:number;key:string;X:number;Y:number;slot:string;m:any;c:any;g:any;ph:Ph;cls:number;org:number;rcp:string;zn:string;
  ca:number;area:number;wid:number;len:number;hay:string};
/** Lot 폴더 하나(넣은 폴더 안). made = 폴더 생성 날짜(Windows 폴더 속성 ctime). */
type Lot={key:string;root:FsRoot;path:string;name:string;made:number;ws:W[];rcp:string[];sigs:string[];n:number;ph:number;ca:number|null};
type Fold={root:FsRoot;errs:string[];lots:Lot[]};
/** 리스트, 지도의 한 줄: Wafer Map = defect 하나, 반복 스캔 비교 = 같은 Defect 묶음(mask = 잡은 스캔 비트). */
type It={key:string;rep:D;mem:D[];mask:number;hit:number;dist:number};
export type Flt={r:Record<RKey,[number|null,number|null]>;ph:Set<Ph>;cls:Set<number>;org:Set<number>;rcp:Set<string>;zn:Set<string>;rg:Set<number>};
export type RKey='ca'|'area'|'wid'|'len';
type View={k:number;px:number;py:number};
type Pt={it:It;x:number;y:number};
type AxisKey='cls'|'org'|'lot'|'slot'|'rcp';
type Item={k:string;name:string;color:string};
/** 사진 미리 받기 한 장: c = Color 사진 주소, g = Gray Crop 그림(Defect 박스). null = 없음, 읽지 못함. */
type Pc={c:string|null;g:string|null};

export const RK:[RKey,string,string][]=[['ca','Contrast(실제)',''],['area','Area','µm²'],['wid','Width','µm'],['len','Length','']];
export const F0=():Flt=>({r:{ca:[null,null],area:[null,null],wid:[null,null],len:[null,null]},ph:new Set(),cls:new Set(),org:new Set(),rcp:new Set(),zn:new Set(),rg:new Set()});
export const PH:[Ph,string][]=[['cg','Color, Gray'],['c','Color 만'],['g','Gray 만'],['x','없음']];
export const PHS:Record<Ph,string>={cg:'O',c:'C',g:'G',x:'X'};
/* 구분(시안 A1, KLA 와 같은 문구): Lot별 = 지도에 Lot 이 2개 넘을 때만. 장비 스캔 분류별 색 = 리뷰 결과와 같은 색 표(같은 번호 = 같은 색, 소유자 12-03 ③). */
const AXES:[AxisKey,string][]=[['cls','분류별'],['org','장비 스캔 분류별'],['lot','Lot별'],['slot','Slot별'],['rcp','Recipe별']];
export const ROW_H=26;const TOL0=2,CMP_MAX=4,PHOTO_AHEAD=200,PHOTO_KEEP=300,GRAY='var(--grey-600)';   // 사진 미리 받기 = KLA 와 같음(고른 줄 둘레 200장, 손에 쥐는 것 300장)
export const fmt=(n:number)=>n.toLocaleString('ko-KR');const ab=(k:number)=>String.fromCharCode(65+k);
const dt=(ms:number)=>{if(!ms)return '-';const t=new Date(ms),p=(n:number)=>String(n).padStart(2,'0');return `${t.getFullYear()}-${p(t.getMonth()+1)}-${p(t.getDate())} ${p(t.getHours())}:${p(t.getMinutes())}`;};
const bits=(m:number)=>{let n=0;for(;m;m&=m-1)n++;return n;};
const sepAt=(p:string)=>Math.max(p.lastIndexOf('\\'),p.lastIndexOf('/')),baseName=(p:string)=>p.slice(sepAt(p)+1)||p,parentOf=(p:string)=>p.slice(0,Math.max(0,sepAt(p)));
const gridCols=(n:number)=>n<=2?n:n<=4?2:n<=9?3:4;
export const tick=()=>new Promise(r=>setTimeout(r,0));
/** 토큰 값(새 창 안 요소도 그 창의 스타일로). */
export function cssVar(el:Element,name:string,fallback:string){const v=el.ownerDocument.defaultView??window;return v.getComputedStyle(el).getPropertyValue(name).trim()||fallback;}
const realCol=(el:Element,c:string)=>c.startsWith('var(')?cssVar(el,c.slice(4,-1),'#5f6b7a'):c;
export const fileOf=(s:any,name:string)=>name?s.files.get(R6.lower(R6.cleanName(name)))||null:null;
export const clsN=(s:any,code:number)=>R6.codeName(code,s?.rv?.cls)||'';
/** 12-16(소유자): 분류, Zone, Recipe 글 = 이름 (숫자)(rev6 withName 과 같음). 이름이 없으면 숫자만. */
export const nn=(c:number,n?:string)=>n?`${n} (${c})`:String(c);
const fOn=(f:Flt,cmp:boolean)=>RK.some(([k])=>f.r[k][0]!=null||f.r[k][1]!=null)||[f.ph,f.cls,f.org,f.rcp,f.zn].some(x=>x.size>0)||(cmp&&f.rg.size>0);
const fCount=(f:Flt,cmp:boolean)=>RK.filter(([k])=>f.r[k][0]!=null||f.r[k][1]!=null).length+[f.ph,f.cls,f.org,f.rcp,f.zn,...(cmp?[f.rg]:[])].filter(x=>x.size).length;
/** Lot ⧉ 새 창 = 이 화면을 그 창에 그림(같은 React 상태). 새 창 안 부품은 이 창으로 크기, 키, 그림 배율을 잼. */
const WinCtx=createContext<Window>(window);

/** rev6 Slot 하나 → 화면 defect 들(Color/Gray 연결, Die, µm 값, 검색 글 — 한 번만 계산). scan = 넣은 폴더 번호. */
export function toW(s:any,scan:number):W{
  const f=R6.mapFrame(s),sig=f?.ok?`${(+f.px).toFixed(1)}x${(+f.py).toFixed(1)}|${f.cMin},${f.cMax},${f.rMin},${f.rMax}`:'';   // 맵 A, B = Die 칸 크기 또는 맵 범위가 다름(소유자 12-03 ⑤)
  const w:W={s,scan,lot:s.lotName,slot:s.slotName,key:s.slot,D:[],ph:0,sig},sp=R6.sizePix(s).pix,a2=R6.um2(s);
  for(const d of s.defects){
    d.X=d.x;d.Y=d.y;d.slot=s.slot;
    const c=R6.linkColor(d,s,R6.CTOL),g=s.geo?R6.geoHit(s.geo,d.X,d.Y,d.recipe,d.frameIdx,d.xInFrame,d.yInFrame):null;
    const co=!!(c&&fileOf(s,c.c.file)),go=!!(g&&g.frame&&fileOf(s,g.frame.file)),m=R6.mapDie(d.X,d.Y,s);
    const ph:Ph=co&&go?'cg':co?'c':go?'g':'x',org=d.orgReclassify||d.reclassify;
    const x:D={d,w,k:scan,key:`${s.id}:${d.i}`,X:d.X,Y:d.Y,slot:s.slot,m,c:co?c:null,g:go?g:null,ph,cls:d.reclassify,org,rcp:R6.rcpName(d),zn:R6.zoneLbl(d.zone,s,d.recipe),
      ca:d.Contrast,area:d.area*a2,wid:d.BlobBreadth*sp,len:d.BlobLength,hay:''};
    x.hay=[w.lot,w.slot,d.no??d.id,R6.dieTxt(m),d.reclassify,clsN(s,d.reclassify),org,clsN(s,org),x.zn,x.rcp,c?.c.file,g?.frame?.file].filter(v=>v!=null&&v!=='').join(' ').toLowerCase();
    w.D.push(x);if(ph!=='x')w.ph++;
  }
  return w;
}

/** 고른 wafer 들의 맵 틀(rev6 mapGeom 과 같은 계산, 화면 상태 없이): Die 칸(맵 번호), 칸 크기, 원 중심, Flat Pos, 복원 정보, 사진 없는 불량 Bin. */
function mapGeo(ws:W[]){
  const F=new Map<any,any>(),restored=new Set<string>(),missing=new Set<string>(),
    badBins=new Map<string,{code:string;count:number;wafers:string[]}>(),
    g={F,f0:null as any,dies:new Set<string>(),px:0,py:0,cols:0,rows:0,cx:0,cy:0,flat:new Set<number>(),
      fbCenter:null as {x:number;y:number;src:string}|null,restored:[] as string[],missing:[] as string[],badBins};
  let ax=0,ay=0,an=0;
  for(const w of ws){
    const f=R6.mapFrame(w.s);if(!f)continue;
    if(f.flat!=null)g.flat.add(f.flat);
    for(const r of (f.restored||[]))restored.add(r);
    for(const m of (f.missing||[]))missing.add(m);
    if(!f.ok){
      if(f.cx!=null&&f.cy!=null&&!g.fbCenter)g.fbCenter={x:f.cx,y:f.cy,src:f.csrc||''};
      continue;
    }
    F.set(w.s,f);
    if(!g.f0){g.f0=f;g.px=f.px;g.py=f.py;}
    g.cols=Math.max(g.cols,f.cMax-f.cMin+1);g.rows=Math.max(g.rows,f.rMax-f.rMin+1);
    if(f.cells)for(const k of f.cells){const [c,r]=k.split(',').map(Number);g.dies.add((c-f.cMin)+','+(f.rMax-r));}
    if(f.cx!=null){const [mx,my]=R6.toMap(f.cx,f.cy,f);ax+=mx;ay+=my;an++;}
  }
  if(an){g.cx=ax/an;g.cy=ay/an;}else{g.cx=g.cols*g.px/2;g.cy=g.rows*g.py/2;}
  const photoDieAll=new Set<string>();
  for(const w of ws)for(const d of w.D){if(d.m&&d.m.x!=null&&d.m.y!=null)photoDieAll.add(`${d.m.x},${d.m.y}`);}
  for(const w of ws){
    const bb:Map<string,string>|undefined=w.s?.badBinsNoPhoto;if(!bb)continue;
    for(const [k,code] of bb){
      if(photoDieAll.has(k))continue;
      const cur=badBins.get(k);
      if(!cur)badBins.set(k,{code,count:1,wafers:[w.slot]});
      else{cur.count++;if(!cur.wafers.includes(w.slot))cur.wafers.push(w.slot);}
    }
  }
  g.restored=[...restored];g.missing=[...missing];
  return g;
}
type Geo=ReturnType<typeof mapGeo>;
const posOf=(g:Geo,d:D)=>R6.toMap(d.X,d.Y,g.F.get(d.w.s)||g.f0);

/* ------------------------------------------------------------------ 그리기(화면, PNG 같은 함수) */
/** ring = 사진 없는 점을 빈 원으로(분류 아닌 색 기준), dim = 흐리게 그릴 점(범례, wafer 줄 강조 — 나머지는 위에 진하게), skip = 그리지 않을 점([나머지 숨김]). */
type Paint={g:Geo;view:View;its:It[];sel:It|null;color:(it:It)=>string;strong:(it:It)=>boolean;ring?:boolean;dim?:((it:It)=>boolean)|null;skip?:((it:It)=>boolean)|null};
function paintMap(c:CanvasRenderingContext2D,W:number,H:number,o:Paint,el:Element){
  const {g,view:v}=o,line=cssVar(el,'--line-strong','#cfd8e3'),surf=cssVar(el,'--bg-surface','#fff'),waf=cssVar(el,'--grey-50','#f7f9fb'),
    t2=cssVar(el,'--text-2','#5f6b7a'),brand=cssVar(el,'--brand','#31517c'),navy=cssVar(el,'--slate-800','#37474f');
  const P=o.its.map(it=>[posOf(g,it.rep),it] as [[number,number],It]);
  // 웨이퍼 원은 늘 다 보이게(Die 틀이 없을 때도 Wafer2Table 또는 분포 중심 사용)
  const wx=g.px?g.cx:(g.fbCenter?.x??0),wy=g.px?g.cy:(g.fbCenter?.y??0);let x0=wx-R6.WAFER_R,y0=wy-R6.WAFER_R,x1=wx+R6.WAFER_R,y1=wy+R6.WAFER_R;
  if(g.px){x0=Math.min(x0,0);y0=Math.min(y0,0);x1=Math.max(x1,g.cols*g.px);y1=Math.max(y1,g.rows*g.py);}
  for(const [[X,Y]] of P){if(X<x0)x0=X;if(Y<y0)y0=Y;if(X>x1)x1=X;if(Y>y1)y1=Y;}
  const mx=(x0+x1)/2,my=(y0+y1)/2,sc=Math.min((W-44)/Math.max(x1-x0,1),(H-44)/Math.max(y1-y0,1))*v.k,ox=W/2+v.px,oy=H/2+v.py;
  const PX=(X:number)=>ox+(X-mx)*sc,PY=(Y:number)=>oy-(Y-my)*sc;
  c.fillStyle=surf;c.fillRect(0,0,W,H);
  const R=Math.max(1,R6.WAFER_R*sc),cx=PX(wx),cy=PY(wy);
  c.beginPath();c.arc(cx,cy,R,0,Math.PI*2);c.fillStyle=waf;c.fill();c.lineWidth=1.5;c.strokeStyle=line;c.stroke();
  const live=P.filter(([,it])=>!o.skip?.(it));
  if(g.px){
    const pw=g.px*sc,ph=g.py*sc,has=new Set<string>();
    for(const [[X,Y]] of live){const k=Math.floor(X/g.px)+','+Math.floor(Y/g.py);if(g.dies.has(k))has.add(k);}
    c.lineWidth=1;c.strokeStyle=line;
    for(const k of g.dies){const [i,j]=k.split(',').map(Number),l=PX(i*g.px),t=PY((j+1)*g.py);c.fillStyle=surf;c.fillRect(l,t,pw,ph);
      if(has.has(k)){c.globalAlpha=R6.DIE_DEF_ALPHA;c.fillStyle=navy;c.fillRect(l,t,pw,ph);c.globalAlpha=1;}
      else if(g.badBins.has(k)){c.globalAlpha=.72;c.fillStyle=CR.binColorHex(g.badBins.get(k)!.code);c.fillRect(l,t,pw,ph);c.globalAlpha=1;}
      if(pw>=4)c.strokeRect(l+.5,t+.5,pw,ph);}
  }
  if(R6.flatTag(g.flat).down){const nx=cx,ny=cy+R;c.beginPath();c.moveTo(nx-7,ny+1);c.lineTo(nx,ny-9);c.lineTo(nx+7,ny+1);c.closePath();
    c.fillStyle=surf;c.fill();c.strokeStyle=line;c.stroke();c.fillStyle=t2;c.font='11px sans-serif';c.fillText('Notch',nx+11,ny-1);}
  const known=new Map<string,string>(),color=(it:It)=>{const k=o.color(it);let x=known.get(k);if(x===undefined){x=realCol(el,k);known.set(k,x);}return x;};
  const pts:Pt[]=live.map(([[X,Y],it])=>({it,x:PX(X),y:PY(Y)})),dm=o.dim;
  pts.sort((a,b)=>(dm?+dm(b.it)-+dm(a.it):0)||+o.strong(a.it)-+o.strong(b.it));
  for(const p of pts){const st=o.strong(p.it),a=dm&&dm(p.it)?.15:1;c.globalAlpha=a;c.beginPath();c.arc(p.x,p.y,st?3.6:3,0,Math.PI*2);
    if(!st&&o.ring){c.lineWidth=1.6;c.strokeStyle=color(p.it);c.stroke();}
    else{c.fillStyle=color(p.it);if(st){c.fill();c.lineWidth=1;c.strokeStyle=surf;c.stroke();}else{c.globalAlpha=a*.8;c.fill();}}}
  c.globalAlpha=1;
  const s=o.sel&&pts.find(p=>p.it===o.sel);
  if(s){c.beginPath();c.arc(s.x,s.y,9,0,Math.PI*2);c.lineWidth=2;c.strokeStyle=brand;c.stroke();}
  return {pts,sc,mx,my,ox,oy,g};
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
/** box = Defect 박스(사진 새 창 B 로 끔). */
export function cropCanvas(gray:ImageBitmap,d:D,box=true){
  const {raw,cs,x,y,left,top,hit}=cropRaw(gray,d);
  const out=document.createElement('canvas');out.width=cs.ow;out.height=cs.oh;const o=out.getContext('2d')!;o.imageSmoothingQuality='high';o.filter='grayscale(1)';o.drawImage(raw,0,0,cs.ow,cs.oh);o.filter='none';
  if(box){const fx=cs.ow/cs.cw,fy=cs.oh/cs.ch,[hw,hh]=R6.cgDefHalf(gray,d.d,hit);R6.cgDefBox(o,(x-left)*fx,(y-top)*fy,hw*fx,hh*fy,Math.max(cs.ow,cs.oh));}
  return out;
}
/** Gray 프레임 + 노란 칸(Crop 범위) + Defect 박스(box). */
export function frameCanvas(gray:ImageBitmap,d:D,box=true){
  const hit=d.g,cs=cropSize(d),cv=document.createElement('canvas');cv.width=gray.width;cv.height=gray.height;const c=cv.getContext('2d')!;c.drawImage(gray,0,0);
  const x=hit.px*gray.width/R6.hitW(hit),y=hit.py*gray.height/R6.hitH(hit);
  c.strokeStyle='#ffd23f';c.lineWidth=Math.max(2,gray.width/700);c.strokeRect(x-cs.cw/2,y-cs.ch/2,cs.cw,cs.ch);
  if(box){const [hw,hh]=R6.cgDefHalf(gray,d.d,hit);R6.cgDefBox(c,x,y,hw,hh,Math.max(gray.width,gray.height));}
  return cv;
}

/** 고른 폴더 아래 모든 파일 = 엔진 fsWalk 와 같은 결과, 같은 차례(폴더마다 파일 이름 순, 그다음 하위 폴더). 폴더마다 나열해(4개씩) 진행을 보임(소유자 12-04).
    나열 못 한 폴더 = 건너뜀(엔진과 같음). slot = Surface.flt 가 있는 폴더를 찾으면 그 상대 경로. */
async function walkTree(R:FsRoot,stop:{current:boolean},prog:(dirs:number,slot:string|null)=>void){
  const L=new Map<string,{dirs:string[];files:[string,number,number][]}>(),q:[string,number][]=[['',0]];let dirs=0,active=0;
  await new Promise<void>(res=>{const next=()=>{
    while(!stop.current&&active<4&&q.length){const [rel,dp]=q.shift()!;active++;
      fsList(R,rel).then(d=>{L.set(rel,d);dirs++;
        const hit=d.files.some(f=>{const n=f[0].toLowerCase();return n==='surface.flt'||n.endsWith('.txt');});
        prog(dirs,hit?rel:null);
        if(dp<30)for(const c of d.dirs)q.push([rel?rel+'/'+c:c,dp+1]);},()=>{dirs++;prog(dirs,null);}).finally(()=>{active--;next();});}   // 30 단계 = 링크 폴더 고리 막기(엔진과 같음)
    if(!active&&(!q.length||stop.current))res();};next();});
  const entries:{path:string;file:ReturnType<typeof fsLazy>}[]=[];let truncated=false;
  const put=(rel:string)=>{const d=L.get(rel);if(!d||truncated)return;
    for(const [n,size,mt] of d.files){if(entries.length>=2_000_000){truncated=true;return;}const r=rel?rel+'/'+n:n;entries.push({path:R.name+'/'+r,file:fsLazy(R,r,size,mt)});}
    for(const c of d.dirs)put(rel?rel+'/'+c:c);};
  put('');return {entries,truncated,dirsMap:L};
}

function matchProfileForLot(lotPath:string,profiles:any[],scans:any[]){
  const txt=[lotPath,...scans.map(s=>`${s?.lotName||''} ${s?.name||''} ${s?.product?.pitchX||''}`)].join(' ').toUpperCase();
  const sorted=[...profiles].sort((a,b)=>((a.device||'').toUpperCase()==='TB500'?1:0)-((b.device||'').toUpperCase()==='TB500'?1:0));
  for(const p of sorted){
    const keys=[p.device,...(p.aliases||[])].filter(Boolean).map((k:string)=>k.toUpperCase());
    if(keys.some((k:string)=>k.length>=2&&txt.includes(k)))return p;
  }
  return profiles.find((p:any)=>(p.device||'').toUpperCase()==='TB500')||profiles[0]||null;
}

const IMG_EXT_RE=/\.(jpe?g|png|bmp|tiff?)$/i;
const DOC_TXT_RE=/^(?:readme|설명서|filelist|focus|dicelocation|diereg|debug)/i;

/* ------------------------------------------------------------------ 화면 */
export function CamtekWaferMap(){
  const [folds,setFolds]=useState<Fold[]>([]),stop=useRef(false),seq=useRef(0);
  const [wins,setWins]=useState<{key:string;id:number;n:number}[]>([]);
  const [ld,setLd]=useState<Load|null>(null),job=useRef<()=>Load|null>(()=>null),[pathIn,setPathIn]=useState('');
  const flush=useThrottle(()=>setLd(job.current()));
  /** 폴더 하나 더하기: 스캔(Surface.flt) + 리뷰({Wafer}.txt, 사진)를 함께 읽고 형제 Wafer 및 디바이스 환경으로 복원. */
  async function addRoot(R:FsRoot){
    if(folds.some(f=>f.root.path.toLowerCase()===R.path.toLowerCase()))return notify('이미 넣은 폴더입니다.','info');
    stop.current=false;const t0=performance.now(),P={ph:0,dirs:0,found:0,done:0,n:0,nd:0,lot:0,nl:0,lots:new Map<string,LotCnt>(),news:t0};
    const lotOf=(rel:string)=>{const k=rel.includes('/')?rel.slice(0,rel.lastIndexOf('/')):'';let c=P.lots.get(k);if(!c)P.lots.set(k,c={name:k?k.slice(k.lastIndexOf('/')+1):R.name,n:0,read:0});return c;};
    const tick=()=>{P.news=performance.now();flush();};
    job.current=()=>({title:'폴더 읽는 중',t0,news:P.news,tiles:lotTiles(P.lots,P.ph===0),
      det:P.ph===0?`폴더 ${fmt(P.dirs)}개 확인, Slot ${fmt(P.found)}개 찾음`:P.ph===1?`Slot ${fmt(P.done)} / ${fmt(P.n)}, Defect ${fmt(P.nd)}개`:`Lot ${fmt(P.lot)} / ${fmt(P.nl)} 날짜 확인`,
      pct:P.ph===0?null:P.ph===1?P.done/Math.max(1,P.n)*95:95+P.lot/Math.max(1,P.nl)*5});
    setLd(job.current());setPathIn(R.path);
    try{
      const dtMod=await import('./desktop') as Record<string,any>;
      const profs:any[]=typeof dtMod.wsDevList==='function'?await dtMod.wsDevList().catch(()=>[]):[];
      const Wk=await walkTree(R,stop,(d,rel)=>{P.dirs=d;if(rel!=null){P.found++;lotOf(rel).n++;}tick();});
      const {units}=R6.planUnits(Wk.entries);
      const scanDirs=new Set(units.map((u:any)=>u.dir.replace(/\/$/,'').toLowerCase()));
      // Camtek 리뷰(.txt 맵 + 리뷰 사진) 수집 (KLA KLARF 폴더와 스캔 폴더 제외)
      const revTasks:{rel:string;wafer:string;txtRel:string|null;photos:{name:string;file:File}[]}[]=[];
      for(const [rel,dirData] of Wk.dirsMap){
        const fullKey=(rel?R.name+'/'+rel:R.name).toLowerCase();
        if([...scanDirs].some(sd=>sd===fullKey||fullKey.startsWith(sd+'/')||sd.startsWith(fullKey+'/')))continue;
        if(dirData.files.some(([n])=>n.toLowerCase().endsWith('.001')))continue;
        const txts=dirData.files.filter(([n])=>n.toLowerCase().endsWith('.txt')&&!DOC_TXT_RE.test(n));
        const seenW=new Set<string>();
        for(const [fn] of txts){
          const wName=fn.slice(0,-4),subRel=rel?rel+'/'+wName:wName,sub=Wk.dirsMap.get(subRel);
          if(sub&&sub.files.some(([sn])=>sn.toLowerCase().endsWith('.001')||(sn===wName&&!sn.includes('.'))))continue;
          seenW.add(wName);
          const photos:{name:string;file:File}[]=[];
          if(sub)for(const [sn,sz,mt] of sub.files)if(IMG_EXT_RE.test(sn))photos.push({name:sn,file:fsLazy(R,subRel+'/'+sn,sz,mt) as unknown as File});
          revTasks.push({rel,wafer:wName,txtRel:rel?rel+'/'+fn:fn,photos});
        }
        // txt 없이 리뷰 사진만 있는 하위 폴더
        const wDir=dirData.dirs.length?rel:'';
        void wDir;
        if(!txts.length&&!dirData.files.some(([n])=>n.toLowerCase().endsWith('.001'))){
          const base=rel.split('/').pop()||'';
          const hasCamPhoto=dirData.files.some(([n])=>IMG_EXT_RE.test(n)&&!!CR.parseCamtekReviewPhoto(n,base));
          if(hasCamPhoto&&!seenW.has(base)&&!dirData.files.some(([n])=>n===base&&!n.includes('.'))){
            const photos=dirData.files.filter(([n])=>IMG_EXT_RE.test(n)).map(([sn,sz,mt])=>({name:sn,file:fsLazy(R,rel?rel+'/'+sn:sn,sz,mt) as unknown as File}));
            revTasks.push({rel:rel.includes('/')?rel.slice(0,rel.lastIndexOf('/')):'',wafer:base,txtRel:null,photos});
          }
        }
      }
      const totalTasks=units.length+revTasks.length;
      if(!totalTasks)return notify(stop.current?'멈췄습니다.':'이 폴더에서 스캔 또는 리뷰 결과를 찾지 못했습니다. Lot 폴더나 그 위 폴더를 고르세요.',stop.current?'info':'error');
      const k=++seq.current,known=new Map<string,any>(),builtScans:{s:any;lotRel:string}[]=[],errs:string[]=[];
      let ui=0,ri=0;
      Object.assign(P,{ph:1,n:totalTasks});flush(true);
      if(Wk.truncated)errs.push('파일이 너무 많아 일부만 받았습니다. 더 아래 폴더를 고르세요.');
      const oneScan=async()=>{while(ui<units.length&&!stop.current){const u=units[ui++];
        try{const s=await R6.retryRead(()=>R6.buildScan(u.dir.replace(/\/$/,'')||R.name,u.files));R6.applyUnit(s,u,known);s.ents=u.files;
          for(const e of [...s.errors,...s.warns])errs.push(`${s.slotName}: ${e}`);
          if(!s.errors.length){const rel=u.dir.slice(R.name.length+1).replace(/\/$/,'');builtScans.push({s,lotRel:rel});P.nd+=s.defects.length;}}catch(e){errs.push(`${u.dir}: ${(e as Error).message}`);}
        P.done++;lotOf(u.dir.slice(R.name.length+1).replace(/\/$/,'')).read++;tick();}};
      await Promise.all(Array.from({length:Math.min(4,Math.max(1,units.length))},oneScan));

      const baseProf=matchProfileForLot(R.path,profs,builtScans.map(b=>b.s));
      const oneRev=async()=>{while(ri<revTasks.length&&!stop.current){const rt=revTasks[ri++];
        try{
          let txtText:string|null=null;
          if(rt.txtRel){const lf=Wk.dirsMap.get(rt.rel)?.files.find(([n])=>n===rt.wafer+'.txt');
            const fh=fsLazy(R,rt.txtRel,lf?.[1]||0,lf?.[2]||0) as any;
            txtText=await R6.retryRead(async()=>((typeof fh.getFile==='function'?await fh.getFile():fh) as Blob).text());
          }
          const lotDirRel=rt.rel;
          const lotPath=lotDirRel?R.name+'/'+lotDirRel:R.name;
          const lotName=lotDirRel?lotDirRel.split('/').pop()||R.name:R.name;
          const prof=matchProfileForLot(R.path+'/'+rt.rel,profs,builtScans.map(b=>b.s))||baseProf;
          const s=CR.buildCamtekReviewScan({id:++seq.current,seq:seq.current,name:rt.wafer,lotPath,lotName,waferName:rt.wafer,txtText,photos:rt.photos,profile:prof});
          if(s){builtScans.push({s,lotRel:rt.rel});P.nd+=s.defects.length;}
        }catch(e){errs.push(`${rt.wafer}: ${(e as Error).message}`);}
        P.done++;lotOf(rt.rel).read++;tick();}};
      if(revTasks.length)await Promise.all(Array.from({length:Math.min(4,revTasks.length)},oneRev));

      if(stop.current)errs.unshift('읽기를 멈췄습니다. 그때까지 읽은 Slot 만 보입니다.');
      // B안: 동일 Lot 내 정상 형제 Wafer s_DieLocation / DieLut / ExportData / Product 전파 + 디바이스 환경 폴백
      const byLotRaw=new Map<string,any[]>();
      for(const {s} of builtScans){
        const lp=s.lotPath||s.lotName;
        if(!byLotRaw.has(lp))byLotRaw.set(lp,[]);
        byLotRaw.get(lp)!.push(s);
      }
      for(const [lp,grp] of byLotRaw){
        const prof=matchProfileForLot(R.path+' '+lp,profs,grp);
        const peerWithLoc=grp.find(s=>s.dieLoc&&s.dieLoc.length)||grp.find(s=>s.dieLut&&s.dieLut.length);
        const peerProd=grp.find(s=>s.product);
        const peerBox=grp.find(s=>s.product?.exp)?.product?.exp||(peerWithLoc?R6.mapFrame(peerWithLoc):null);
        for(const s of grp){
          if(prof&&!s._profileFrame)s._profileFrame=prof;
          if(!s.product&&peerProd){s.product=peerProd.product;s.warns.push('ProductInfo.ini 누락 -> 형제 Wafer 정보로 복원');}
          if(!(s.dieLoc&&s.dieLoc.length)&&!(s.dieLut&&s.dieLut.length)&&peerWithLoc){
            s._peerDieLoc=peerWithLoc.dieLoc?.length?peerWithLoc.dieLoc:peerWithLoc.dieLut;
          }
          if(!s.product?.exp&&peerBox&&peerBox.cMin!=null){
            s._peerBox={cMin:peerBox.cMin,cMax:peerBox.cMax,rMin:peerBox.rMin,rMax:peerBox.rMax};
          }
          s._mf=undefined;
        }
      }
      const ws:W[]=builtScans.map(({s})=>toW(s,k));
      if(!ws.length)return notify(stop.current?'멈췄습니다.':'읽은 Slot 이 없습니다'+(errs[0]?`: ${errs[0]}`:'.'),stop.current?'info':'error');
      const by=new Map<string,W[]>();for(const w of ws){const p=w.s.lotPath||w.lot;if(!by.has(p))by.set(p,[]);by.get(p)!.push(w);}
      Object.assign(P,{ph:2,nl:by.size});flush(true);
      const lots:Lot[]=[],sep=R.path.includes('\\')?'\\':'/';
      for(const [lp,lw] of by){
        const rel=lp.startsWith(R.name+'/')?lp.slice(R.name.length+1):'',st=await fsStat(R,rel).catch(()=>({mtime:0,ctime:0}));
        const key=R.id+'\u0001'+lp,m=R6.CA_RE.exec(lw[0].lot);lw.sort((a,b)=>R6.natCmp(a.slot,b.slot));for(const w of lw)w.lk=key;
        lots.push({key,root:R,path:rel?R.path.replace(/[\\/]+$/,'')+sep+rel.split('/').join(sep):R.path,name:lw[0].lot,made:st.ctime||st.mtime||0,ws:lw,
          rcp:[...new Set(lw.map(w=>w.s.rv?.recipe).filter(Boolean))].sort(R6.natCmp) as string[],sigs:[...new Set(lw.map(w=>w.sig||''))],
          n:lw.reduce((a,w)=>a+w.D.length,0),ph:lw.reduce((a,w)=>a+w.ph,0),ca:m?+m[1]:null});
        P.lot++;tick();}
      lots.sort((a,b)=>R6.natCmp(a.path,b.path));
      setFolds(x=>[...x,{root:R,errs,lots}]);
      notify(`${R.name} 추가: Lot 폴더 ${lots.length}개, wafer ${fmt(ws.length)}장`,'ok');
    }catch(e){fail(e);}finally{job.current=()=>null;flush(true);}
  }
  const pickAdd=async()=>{let R:FsRoot|null;try{R=await defectPick();}catch(e){fail(e);return;}if(R)await addRoot(R);};
  const typedAdd=async()=>{const t=pathIn.trim();if(!t)return;let R:FsRoot|null;try{R=await defectRoot(t);}catch(e){fail(e);return;}
    if(!R)return notify('폴더를 찾지 못했습니다. 경로를 확인하세요.','error');await addRoot(R);};
  const remove=(r:FsRoot)=>{setFolds(x=>x.filter(f=>f.root!==r));setWins(x=>x.filter(w=>!w.key.startsWith(r.id+'\u0001')));};
  const restart=()=>{setFolds([]);setWins([]);setPathIn('');};
  const lotWin=(key:string)=>setWins(x=>{const o=x.find(w=>w.key===key);return o?x.map(w=>w===o?{...w,n:w.n+1}:w):[...x,{key,id:++seq.current,n:0}];});
  const busyLine=ld&&<LoadE ld={ld} onStop={()=>{stop.current=true;}}/>;
  const lotsAll=folds.flatMap(f=>f.lots);
  return <section className="panel wm-panel cwm">
    {!folds.length?<>
      <div className="section-heading"><div><span className="step">CAMTEK</span><h2>Wafer Map<HelpQ k="cwm"/></h2></div><span className="count">원본 읽기 전용</span></div>
      <p className="hint">스캔 결과 또는 리뷰 결과 폴더를 고르세요. Lot 폴더나 그 위 폴더 모두 가능합니다. 자세한 사용법은 제목 옆 [?] 참고하세요.</p>
      <div className="wme-pickrow">
        <label className="field">폴더 경로<input aria-label="폴더 경로" value={pathIn} disabled={!!ld} placeholder="경로를 붙여 넣거나 [📁 폴더 고르기]"
          onChange={e=>setPathIn(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();void typedAdd();}}}/></label>
        <button type="button" disabled={!!ld||!pathIn.trim()} onClick={()=>void typedAdd()}>읽기</button>
        <button type="button" className="primary" disabled={!!ld} onClick={()=>void pickAdd()}>{ld?'읽는 중…':'📁 폴더 고르기'}</button>
      </div>
      {busyLine}
    </>:<Result folds={folds} busy={!!ld} busyLine={busyLine} onAdd={()=>void pickAdd()} onRemove={remove} onRestart={restart} onLotWin={lotWin}/>}
    {wins.map(x=>{const L=lotsAll.find(l=>l.key===x.key);if(!L)return null;const close=()=>setWins(w=>w.filter(y=>y.id!==x.id));
      return <PopWin key={x.id} name={'cwm_lot_'+x.id} title={`Lot ${L.name}, CAMTEK Wafer Map`} size={[1500,1000]} bodyCls="cwm-lotdoc" rootCls="cwm-lotroot" focus={x.n} onClose={close}>
        {w=>w&&<WinCtx.Provider value={w}><section className="panel wm-panel cwm"><Result folds={folds} solo={x.key} wid={String(x.id)} busy={false} onClose={close}/></section></WinCtx.Provider>}</PopWin>;})}
  </section>;
}

type RP={folds:Fold[];solo?:string;wid?:string;busy:boolean;busyLine?:ReactNode;onAdd?:()=>void;onRemove?:(r:FsRoot)=>void;onRestart?:()=>void;onLotWin?:(key:string)=>void;onClose?:()=>void};
function Result({folds,solo,wid='',busy,busyLine,onAdd,onRemove,onRestart,onLotWin,onClose}:RP){
  const win=useContext(WinCtx),doc=win.document;
  const lotsAll=useMemo(()=>folds.flatMap(f=>f.lots),[folds]);
  const lots=useMemo(()=>solo?lotsAll.filter(L=>L.key===solo):lotsAll,[lotsAll,solo]);
  const lotBy=useMemo(()=>new Map(lotsAll.map(L=>[L.key,L])),[lotsAll]);
  /** 화면 이름: 같은 이름 Lot 폴더가 또 있으면 뒤에 (위 폴더 이름) — KLA 와 같음. */
  const lab=useMemo(()=>{const m=new Map<string,string>();for(const L of lotsAll){const tw=lotsAll.filter(x=>x.name.toLowerCase()===L.name.toLowerCase()).length;
    m.set(L.key,tw>1?`${L.name} (${baseName(parentOf(L.path))||L.root.name})`:L.name);}return(L:Lot|undefined)=>L?m.get(L.key)??L.name:'';},[lotsAll]);
  const labOf=(d:D)=>lab(lotBy.get(d.w.lk!));
  // 지도에서 뺀 Lot(hide, 처음 = 모두 보임), 펼친 Lot(openLot: null = 처음(첫 Lot), '' = 모두 접음), Lot 마다 고른 wafer(picked: s.id, 없으면 모두)
  const [hide,setHide]=useState<Set<string>>(()=>new Set()),[openLot,setOpenLot]=useState<string|null>(null),[picked,setPicked]=useState<Map<string,Set<number>>>(()=>new Map());
  const [mode,setMode]=useState<'map'|'cmp'>('map'),[lay,setLay]=useState<'over'|'grid'>('over');
  const cmp=mode==='cmp'&&!solo;
  const vis=useMemo(()=>lots.filter(L=>!hide.has(L.key)),[lots,hide]);
  /** 반복 스캔 비교 = 지도에 ☑ 한 Lot 폴더, 생성 날짜 순 A, B, C(4개까지, 소유자 12-03 ①). */
  const scansC=useMemo(()=>[...vis].sort((a,b)=>a.made-b.made||R6.natCmp(a.path,b.path)).slice(0,CMP_MAX),[vis]);
  const N=scansC.length,kIx=useMemo(()=>new Map(scansC.map((L,k)=>[L.key,k])),[scansC]),kOf=(d:D)=>kIx.get(d.w.lk!)??0;
  const [cmpOff,setCmpOff]=useState<Set<string>>(()=>new Set());   // 같은 Slot 에서 끈 것(처음 = 모두)
  const isOn=(L:Lot,w:W)=>{const p=picked.get(L.key);return !p||p.has(w.s.id);};
  const setOnOf=(L:Lot,f:(s:Set<number>)=>Set<number>)=>setPicked(m=>new Map(m).set(L.key,f(new Set(m.get(L.key)??L.ws.map(w=>w.s.id)))));
  const shownWs=useMemo(()=>cmp?scansC.flatMap(L=>L.ws.filter(w=>!cmpOff.has(w.key))):vis.flatMap(L=>L.ws.filter(w=>isOn(L,w))),[cmp,scansC,cmpOff,vis,picked]); // eslint-disable-line react-hooks/exhaustive-deps
  const slotNm=useMemo(()=>{const m=new Map<string,string>();for(const L of scansC)for(const w of L.ws)if(!m.has(w.key))m.set(w.key,w.slot);return m;},[scansC]);
  const sameSlots=useMemo(()=>[...slotNm.keys()].sort((a,b)=>R6.natCmp(slotNm.get(a)!,slotNm.get(b)!)),[slotNm]);
  const [tol,setTol]=useState(TOL0),[tolIn,setTolIn]=useState(String(TOL0)),[ca,setCa]=useState<Record<string,number|null>>({});
  const [flt,setFlt]=useState<Flt>(F0),[fOpen,setFOpen]=useState(true);
  const [qIn,setQIn]=useState(''),[q,setQ]=useState(''),qT=useRef(0);
  const [selKey,setSelKey]=useState(''),[pick,setPick]=useState(0),[view,setView]=useState<View>({k:1,px:0,py:0});
  const [hover,setHover]=useState<ReactNode>(null),[msg,setMsg]=useState<ReactNode>(null),[rvShow,setRvShow]=useState(false),[saving,setSaving]=useState(false);
  // 저장 목록(☑, KLA 와 같이 처음 비어 있음 — 소유자 12-03 ②), 엑셀 원본 사진
  const [chk,setChk]=useState<Set<string>>(()=>new Set()),[xlOrig,setXlOrig]=useState(()=>ls.get('cwm.xlOrig')==='1'),[xMsg,setXMsg]=useState<ReactNode>(null),halt=useRef(false);
  const flipChk=(it:It)=>setChk(s=>{const n=new Set(s);if(n.has(it.key))n.delete(it.key);else n.add(it.key);return n;});
  const [ax,setAx]=useState<AxisKey>('cls'),[hi,setHi]=useState<Set<string>>(()=>new Set()),[hov,setHov]=useState<string|null>(null);
  const [only,setOnly]=useState(()=>ls.get('cwm.legOnly')==='1');   // 범례 [나머지 숨김]
  const axe:AxisKey=ax==='lot'&&vis.length<2?'cls':ax;

  /** 반복 스캔 비교 = rev6 buildVenn(같은 Slot, 좌표 차이 tol µm 이내, 가까운 것부터 1:1, 생성 날짜 순으로 차례대로 묶음). */
  const venn=useMemo(()=>{if(!cmp||!N)return null;const P=new Map<Lot,D[]>(scansC.map(L=>[L,[]]));
    for(const w of shownWs)P.get(lotBy.get(w.lk!)!)?.push(...w.D);
    return R6.buildVenn(scansC,P,{tol},null);},[cmp,N,scansC,shownWs,tol,lotBy]);
  const all=useMemo<It[]>(()=>{
    if(!venn)return cmp?[]:shownWs.flatMap(w=>w.D.map(d=>({key:d.key,rep:d,mem:[d],mask:0,hit:1,dist:0})));
    return venn.cl.map(c=>{const mem=c.mem as D[],rep=mem[0];
      return {key:rep.key+':c',rep,mem,mask:c.mask,hit:bits(c.mask),dist:Math.max(0,...mem.map(m=>Math.hypot(m.X-rep.X,m.Y-rep.Y)))};});},[venn,shownWs,cmp]);
  const regName=(m:number)=>{const L=scansC.map((_,k)=>k).filter(k=>m>>k&1).map(ab).join(', '),h=bits(m);return h===N?`${L} 모두`:h===1?`${L} 만`:L;};
  const hitName=(h:number)=>h===N?`${N}번 모두`:h===1?'1번만':`${h}번`;
  const hitVar=(h:number)=>h===N?'--emerald-500':h===1?'--red-600':'--amber-500';

  /* ---------------- 분류 색(KLA 와 같은 MACH_PAL 차례, 리뷰 결과 = 장비 스캔 분류 같은 표), 이름 */
  const {clsColor,clsName}=useMemo(()=>{const nums=new Set<number>(),names:Record<number,string>={};
    for(const L of lotsAll)for(const w of L.ws)for(const d of w.D){for(const c of [d.cls,d.org])if(!(c in names)){nums.add(c);names[c]=clsN(w.s,c);}}
    const col:Record<number,string>={};[...nums].filter(isFinite).sort((a,b)=>a-b).forEach((c,i)=>{col[c]=MACH_PAL[i%MACH_PAL.length];});
    return{clsColor:col,clsName:names};},[lotsAll]);

  /* ---------------- 필터, 검색 */
  const pass=useMemo(()=>{const words=q.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return(it:It,skip:RKey|null=null)=>{const d=it.rep;return (!words.length||words.every(t=>d.hay.includes(t)||(cmp&&regName(it.mask).toLowerCase().includes(t))))
      &&RK.every(([k])=>k===skip||R6.inR(d[k],flt.r[k][0],flt.r[k][1]))&&!flt.ph.has(d.ph)&&!flt.cls.has(d.cls)&&!flt.org.has(d.org)&&!flt.rcp.has(d.rcp)&&!flt.zn.has(d.zn)
      &&(!cmp||!flt.rg.has(it.mask));};},[q,flt,cmp,scansC]); // eslint-disable-line react-hooks/exhaustive-deps
  const shown=useMemo(()=>all.filter(it=>pass(it)),[all,pass]);   // skip = 분포 그래프만
  const lord=useMemo(()=>new Map(vis.map((L,i)=>[L.key,i])),[vis]);
  const dl=useMemo(()=>[...shown].sort(cmp?(a,b)=>R6.natCmp(a.rep.slot,b.rep.slot)||kOf(a.rep)-kOf(b.rep)||a.rep.d.i-b.rep.d.i
    :(a,b)=>(lord.get(a.rep.w.lk!)??0)-(lord.get(b.rep.w.lk!)??0)||R6.natCmp(a.rep.slot,b.rep.slot)||a.rep.d.i-b.rep.d.i),[shown,cmp,lord,kIx]); // eslint-disable-line react-hooks/exhaustive-deps
  const spans=useMemo(()=>{const o={} as Record<RKey,[number,number]|null>;
    for(const [k] of RK){let lo=Infinity,hi=-Infinity;for(const it of all){const v=it.rep[k];if(!isFinite(v))continue;if(v<lo)lo=v;if(v>hi)hi=v;}o[k]=lo<hi?[lo,hi]:null;}return o;},[all]);
  const chipN=useMemo(()=>{const c={ph:{} as Record<string,number>,cls:{} as Record<number,number>,org:{} as Record<number,number>,rcp:{} as Record<string,number>,zn:{} as Record<string,number>,rg:{} as Record<number,number>};
    for(const it of all){const d=it.rep;c.ph[d.ph]=(c.ph[d.ph]||0)+1;c.cls[d.cls]=(c.cls[d.cls]||0)+1;c.org[d.org]=(c.org[d.org]||0)+1;c.rcp[d.rcp]=(c.rcp[d.rcp]||0)+1;c.zn[d.zn]=(c.zn[d.zn]||0)+1;c.rg[it.mask]=(c.rg[it.mask]||0)+1;}
    return c;},[all]);
  const stats=useMemo(()=>{const hit:Record<number,number>={};let p=0;for(const it of shown){hit[it.hit]=(hit[it.hit]||0)+1;if(it.rep.ph!=='x')p++;}return{n:shown.length,m:all.length,p,hit};},[shown,all]);
  const narrow=fOn(flt,cmp)||!!q.trim();

  /* ---------------- 구분(점 색, 범례). 항목 색: 분류 = 분류 색(늘 같음), Lot = 지도의 Lot 차례, Slot = 지금 점이 있는 wafer 차례, Recipe = 이름 차례 */
  const of=useMemo(():((it:It)=>string)=>cmp?it=>'h'+it.hit:axe==='cls'?it=>it.rep.ph!=='x'?'c'+it.rep.cls:'x':axe==='org'?it=>'o'+it.rep.org
    :axe==='lot'?it=>'l'+it.rep.w.lk:axe==='slot'?it=>'w'+it.rep.w.s.id:it=>'r'+it.rep.rcp,[cmp,axe]);
  const legN=useMemo(()=>{const m=new Map<string,number>();for(const it of shown){const k=of(it);m.set(k,(m.get(k)||0)+1);}return m;},[shown,of]);
  const rcpAll=useMemo(()=>[...new Set(all.map(it=>it.rep.rcp))].sort(R6.natCmp),[all]);
  const items=useMemo(()=>{const out:Item[]=[],P=(i:number)=>MACH_PAL[i%MACH_PAL.length],codes=Object.keys(clsColor).map(Number).sort((a,b)=>a-b);
    if(cmp)for(let h=N;h>=1;h--)out.push({k:'h'+h,name:hitName(h),color:`var(${hitVar(h)})`});
    else if(axe==='cls'){codes.forEach(c=>out.push({k:'c'+c,name:nn(c,clsName[c]),color:clsColor[c]}));out.push({k:'x',name:'사진 없음',color:GRAY});}
    else if(axe==='org')codes.forEach(c=>out.push({k:'o'+c,name:nn(c,clsName[c]),color:clsColor[c]}));
    else if(axe==='lot')vis.forEach((L,i)=>out.push({k:'l'+L.key,name:lab(L),color:P(i)}));
    else if(axe==='slot')vis.flatMap(L=>L.ws.map(w=>[L,w] as const)).filter(([,w])=>legN.get('w'+w.s.id)).forEach(([L,w],i)=>out.push({k:'w'+w.s.id,name:vis.length>1?`${lab(L)}, ${w.slot}`:w.slot,color:P(i)}));
    else rcpAll.forEach((r,i)=>out.push({k:'r'+r,name:r||'(없음)',color:P(i)}));
    return out;},[cmp,N,axe,clsColor,clsName,vis,legN,rcpAll,lab]); // eslint-disable-line react-hooks/exhaustive-deps
  const col=useMemo(()=>new Map(items.map(x=>[x.k,x.color])),[items]);
  const legItems=cmp?items:items.filter(x=>legN.get(x.k)||x.k==='x');
  const hiOn=new Set([...hi].filter(k=>legN.get(k)));
  // 범례에서 고른 것 = 진하게(나머지 흐리게), [나머지 숨김] 켜면 나머지는 지도에 안 그림. wafer 줄 마우스 = 그 wafer 진하게.
  const legLit=hiOn.size?(it:It)=>hiOn.has(of(it)):null,skip=only&&legLit?(it:It)=>!legLit(it):null;
  const lit=hov?(it:It)=>hov[0]==='i'?'i'+it.rep.w.s.id===hov:'s'+it.rep.slot===hov:skip?null:legLit;
  const flipOnly=(v:boolean)=>{setOnly(v);ls.set('cwm.legOnly',v?'1':'0');};

  // 고른 defect 가 빠지면(wafer 해제, 필터) 첫 defect(사진 있는 것 먼저)로.
  const sel=useMemo(()=>selKey?shown.find(it=>it.key===selKey)??null:null,[shown,selKey]);
  useEffect(()=>{if(sel)return;const f=dl.find(it=>it.rep.ph!=='x')??dl[0];if(f)setSelKey(f.key);},[sel,dl]);
  useEffect(()=>{setPick(sel?Math.max(0,sel.mem.findIndex(m=>m.ph!=='x')):0);},[sel?.key]); // eslint-disable-line react-hooks/exhaustive-deps
  const selD=sel?sel.mem[Math.min(pick,sel.mem.length-1)]:null;
  const choose=(it:It)=>{setSelKey(it.key);scrollTo.current=true;};

  /* ---------------- 지도 칸: 반복 스캔 비교 = 칸 하나, 나란히 보기 = Lot 마다, 겹쳐 보기 = 맵(die 배치)마다(다른 맵은 겹치지 않음). 확대 이동은 모든 칸 같이 */
  const mapLetter=useMemo(()=>{const sigs=[...new Set(lotsAll.flatMap(L=>L.sigs))].filter(Boolean);return new Map(sigs.length>1?sigs.map((s,i)=>[s,ab(i)]):[]);},[lotsAll]);
  const grid=!cmp&&lay==='grid'&&vis.length>1;
  type Cell={key:string;lots:Lot[];ws:W[];its:It[];sig:string;geo:Geo};
  const cells=useMemo(():Cell[]=>{
    const mk=(key:string,lz:Lot[],ws:W[],sig:string,its?:It[]):Cell=>{const S=new Set(ws);return{key,lots:lz,ws,sig,its:its??shown.filter(it=>S.has(it.rep.w)),geo:mapGeo(ws)};};
    if(cmp)return[mk('one',scansC,shownWs,shownWs[0]?.sig??'',shown)];
    if(grid)return vis.map(L=>mk(L.key,[L],L.ws.filter(w=>isOn(L,w)),L.sigs[0]??''));
    const by=new Map<string,{lz:Lot[];ws:W[]}>();
    for(const L of vis)for(const w of L.ws){if(!isOn(L,w))continue;const sg=w.sig??'',e=by.get(sg)??{lz:[],ws:[]};if(!e.lz.includes(L))e.lz.push(L);e.ws.push(w);by.set(sg,e);}
    if(by.size<=1){const [sg,e]=[...by][0]??['',{lz:vis,ws:[]}];return[mk('one',vis,e.ws,sg,shown)];}
    return [...by].sort((a,b)=>(mapLetter.get(a[0])??'').localeCompare(mapLetter.get(b[0])??'')).map(([sg,e])=>mk('m'+sg,e.lz,e.ws,sg));
  },[cmp,grid,vis,picked,scansC,shownWs,shown,mapLetter]); // eslint-disable-line react-hooks/exhaustive-deps
  const multi=cells.length>1,byMap=multi&&!grid;
  const strong=(it:It)=>cmp||it.rep.ph!=='x';
  const paint=(c:Cell):Paint=>({g:c.geo,view,its:c.its,sel,color:it=>col.get(of(it))||MACH_PAL[0],strong,ring:!cmp&&axe!=='cls',dim:lit&&(it=>!lit(it)),skip});
  const mapName=(sg:string)=>mapLetter.get(sg)?`맵 ${mapLetter.get(sg)}`:'';
  const mapTitle=(sg:string)=>{const [p,r]=sg.split('|');return p?`die 배치: Die ${p.replace('x',' × ')} µm, 맵 범위 Col, Row ${r}. 맵이 다르면 겹쳐 보기에서도 칸을 나눔`:'';};
  const mapTag=(sg:string)=>mapLetter.get(sg)?<span key={sg} className="klm-maptag" title={mapTitle(sg)}>{mapName(sg)}</span>:null;
  const cellHead=(c:Cell)=>grid?lab(c.lots[0]):`${mapName(c.sig)}, ${c.lots.map(lab).join(', ')}`;
  const area=useRef<HTMLDivElement>(null);

  /* ---------------- Defect 리스트(보이는 줄만 그림) */
  const list=useRef<HTMLDivElement>(null),[top,setTop]=useState(0),scrollTo=useRef(true);
  const selIdx=sel?dl.indexOf(sel):-1;
  useEffect(()=>{const el=list.current;if(!el||!scrollTo.current||selIdx<0)return;scrollTo.current=false;
    const y=selIdx*ROW_H+30;if(y<el.scrollTop+30||y>el.scrollTop+el.clientHeight-30)el.scrollTop=y-el.clientHeight/2;},[selIdx]);
  const first=Math.max(0,Math.floor(top/ROW_H)-10),last=Math.min(dl.length,first+Math.ceil(440/ROW_H)+20);
  function listKey(e:React.KeyboardEvent){
    if(e.key===' '&&e.target===e.currentTarget){e.preventDefault();if(sel)flipChk(sel);return;}
    if(e.key==='Enter'&&sel){e.preventDefault();openPhoto();return;}
    if(e.key!=='ArrowDown'&&e.key!=='ArrowUp')return;e.preventDefault();
    const to=dl[Math.max(0,Math.min(dl.length-1,selIdx+(e.key==='ArrowDown'?1:-1)))];if(to)choose(to);
  }

  /* ---------------- 사진(소유자 12-02 KLA 와 같이 "미리 로딩, 바로바로"): 뒤에서 한 장씩 받아 둠(Color = 파일 그대로, Gray = 프레임에서 Crop, Defect 박스).
     차례 = 누른 사진 → 리스트(필터, 검색 그대로)에서 고른 줄 아래 1, 위 1, 아래 2 … 최대 PHOTO_AHEAD 개. 넘치면 차례 밖의 오래 안 본 것부터 놓음. */
  const bmps=useRef(new Map<string,Promise<ImageBitmap|null>>());
  const cache=useRef(new Map<string,Pc>()),want=useRef<D[]>([]),urgent=useRef<D|null>(null);
  const waiters=useRef(new Map<string,((p:Pc)=>void)[]>()),wake=useRef<()=>void>(()=>{}),[,setPhotoTick]=useState(0);
  useEffect(()=>{
    let alive=true;
    void (async()=>{while(alive){
      const u=urgent.current,d=u&&!cache.current.has(u.key)?u:want.current.find(x=>!cache.current.has(x.key));
      if(!d){await new Promise<void>(r=>{wake.current=r;});continue;}
      const p:Pc={c:null,g:null};
      try{const cf=d.c&&fileOf(d.w.s,d.c.c.file);if(cf)p.c=URL.createObjectURL(await cf.getFile());}catch{p.c=null;}
      try{const b=await grayBmp(d,bmps.current);if(b)p.g=cropCanvas(b,d).toDataURL('image/png');}catch{p.g=null;}
      if(!alive){if(p.c)URL.revokeObjectURL(p.c);return;}
      cache.current.set(d.key,p);
      const keep=new Set(want.current.map(x=>x.key));
      for(const [ck,cp] of cache.current){if(cache.current.size<=PHOTO_KEEP)break;if(ck!==d.key&&!keep.has(ck)&&ck!==urgent.current?.key){if(cp.c)URL.revokeObjectURL(cp.c);cache.current.delete(ck);}}
      if(urgent.current===d)urgent.current=null;
      for(const f of waiters.current.get(d.key)??[])f(p);waiters.current.delete(d.key);
      setPhotoTick(t=>t+1);
    }})();
    return()=>{alive=false;wake.current();for(const p of cache.current.values())if(p.c)URL.revokeObjectURL(p.c);cache.current.clear();for(const b of bmps.current.values())void b.then(x=>x?.close());};
  },[]);
  const phD=(it:It)=>it.mem.find(m=>m.ph!=='x')??null;
  useEffect(()=>{
    const ph=dl.map(phD).filter((d):d is D=>!!d),cur=selD&&selD.ph!=='x'?selD:sel?phD(sel):null,i=cur?ph.indexOf(cur):-1,out:D[]=[];
    if(i<0)out.push(...ph.slice(0,PHOTO_AHEAD));
    else for(let k=0;out.length<PHOTO_AHEAD&&(i+k<ph.length||i-k>=0);k++){if(i+k<ph.length)out.push(ph[i+k]);if(k&&i-k>=0)out.push(ph[i-k]);}
    want.current=out;if(selD&&selD.ph!=='x')urgent.current=selD;wake.current();
  },[dl,sel,selD]); // eslint-disable-line react-hooks/exhaustive-deps
  /** 사진(받아 둔 것 = 바로, 아니면 맨 앞에 끼워 받음). */
  function photoOf(d:D):Promise<Pc>{
    const hit=cache.current.get(d.key);
    if(hit){cache.current.delete(d.key);cache.current.set(d.key,hit);return Promise.resolve(hit);}
    return new Promise(res=>{waiters.current.set(d.key,[...(waiters.current.get(d.key)??[]),res]);urgent.current=d;wake.current();});
  }
  const pc=selD?cache.current.get(selD.key):undefined;

  /* ---------------- 사진 새 창(소유자 12-03 D10): 열면 지금 고른 defect, 창에서 ↑↓ = 리스트(필터, 검색 그대로) 차례(사진 없는 줄도, 12-04), 지도, 리스트도 같이 움직임 */
  const [pw,setPw]=useState(0);
  const openPhoto=()=>setPw(t=>t+1);
  const phList=dl,phK=sel?phList.indexOf(sel):-1;
  const pwD=selD&&selD.ph!=='x'?selD:sel?phD(sel)??selD??sel.rep:null;
  const pwItem:CpItem|null=sel&&pwD?(()=>{const d=pwD,x=d.d,G=d.w.s.geo,L=lotBy.get(d.w.lk!);
    return{key:d.key,checked:chk.has(sel.key),hasC:!!d.c,hasG:!!d.g,whyC:d.c?'':R6.colorWhy(x,d.w.s,R6.CTOL)||'Color 사진 없음',whyG:d.g?'':`Gray: ${G?R6.geoWhy(G):'위치 없음'}`,
      name:R6.cleanName(d.g?.frame.file||d.c?.c.file||''),path:L?`${L.path}${L.path.includes('\\')?'\\':'/'}${d.w.slot}`:d.w.slot,
      head:<>Lot {labOf(d)}, {d.w.slot}, ID {x.no??x.id}{cmp?`, 스캔 ${ab(kOf(d))}`:''}, 리뷰 결과 <b>{nn(d.cls,clsName[d.cls])}</b>, Area {R6.fv(+d.area.toPrecision(6))} µm², Width {R6.fv(+d.wid.toPrecision(6))} µm</>,
      rv:R6.rvText(d.d),
      ref:<>Area <b>{R6.fv(+d.area.toPrecision(6))} µm²</b>, Width <b>{R6.fv(+d.wid.toPrecision(6))} µm</b>, Length {R6.fv(d.len)}, Box {x.BoxWidth} × {x.BoxHeight}, µm 환산 픽셀 {R6.sizePix(d.w.s).pix}</>,
      pix:{g:G?R6.geoPix(G,x.recipe)||0:0,c:d.c?.c.psx||G?.rcpix?.get(x.recipe)||0.4674},
      color:()=>photoOf(d).then(p=>p.c),
      frame:async(box:boolean)=>{const b=await grayBmp(d,bmps.current);return b?frameCanvas(b,d,box):null;},
      crop:async(box:boolean)=>{const b=await grayBmp(d,bmps.current);return b?cropCanvas(b,d,box):null;}};})():null;

  /* ---------------- 제목 */
  const nW=cmp?sameSlots.filter(k=>!cmpOff.has(k)).length:shownWs.length;
  const title=():[string,string]=>{
    if(cmp){if(N<2)return['반복 스캔 비교: Lot 폴더를 2개 이상 ☑ 하세요','비교할 스캔 = 왼쪽 Lot 폴더 ☑ (생성 날짜 순 A, B, C, 4개까지)'];
      const one=nW===1?slotNm.get(sameSlots.find(k=>!cmpOff.has(k))!)!:`wafer ${nW}장`;
      return[`반복 스캔 비교 ${N}개, ${one}`,`스캔 ${scansC.map((L,k)=>`${ab(k)} ${lab(L)}`).join(', ')}, 같은 Defect = 같은 Slot, ${tol} µm 이내`];}
    if(!vis.length)return['지도에 보이는 Lot 없음','왼쪽 Lot 목록에서 체크하세요'];
    if(!nW)return['선택한 wafer 없음',''];
    if(vis.length>1)return[`Lot ${vis.length}개 ${grid?'나란히':'겹쳐'} 보기${byMap?`, 맵 ${cells.length}종이라 맵마다 칸`:''}, wafer ${nW}장`,vis.map(lab).join(', ')];
    const L=vis[0];if(nW===1)return[`Lot ${lab(L)}, ${shownWs[0].slot}`,''];
    return[nW===L.ws.length?`Lot ${lab(L)} 전체, wafer ${nW}장`:`Lot ${lab(L)}, wafer ${nW}장`,''];
  };
  const [tText,tSub]=title();

  /* ---------------- 저장(보이는 지도 PNG + 보이는 defect CSV, 로컬 CAMTEK WaferMap\). 칸이 여럿 = 칸 모두 한 장 + 아래 범례 띠 */
  async function save(){
    const el=area.current;if(!el)return;const W=el.clientWidth,H=el.clientHeight;if(W<60||H<60)return;setSaving(true);
    try{
      const font=win.getComputedStyle(el).fontFamily,t1=cssVar(el,'--text-1','#1f2937'),t2=cssVar(el,'--text-2','#5f6b7a'),line=cssVar(el,'--line','#e6ebf0'),surf=cssVar(el,'--bg-surface','#fff');
      const note=!cmp&&axe!=='cls',axn=(cmp?'잡은 횟수':AXES.find(a=>a[0]===axe)![1])+(skip?', 고른 것만':'');
      const leg=legItems.filter(x=>!skip||hiOn.has(x.k)).map(x=>[realCol(el,x.color),x.name,legN.get(x.k)||0,hiOn.size>0&&!hiOn.has(x.k)] as const);
      const c=document.createElement('canvas'),g=c.getContext('2d')!;
      if(!multi){
        c.width=W*2;c.height=H*2;g.scale(2,2);paintMap(g,W,H,{...paint(cells[0]),sel:null},el);
        g.fillStyle=t1;g.font=`700 14px ${font}`;g.fillText(tText,12,22);if(tSub){g.font=`12px ${font}`;g.fillStyle=t2;g.fillText(tSub,12,40);}
        g.font=`700 12px ${font}`;g.fillStyle=t2;g.fillText(R6.flatTag(cells[0].geo.flat).txt,12,H-12);
        const lw=200,lh=26+leg.length*17+(note?17:0),lx=W-lw-10;g.fillStyle=surf;g.strokeStyle=line;g.fillRect(lx,10,lw,lh);g.strokeRect(lx+.5,10.5,lw,lh);
        g.font=`700 12px ${font}`;g.fillStyle=t1;g.fillText(`범례, ${axn}`,lx+10,27);g.font=`12px ${font}`;
        leg.forEach(([cl,txt,n,dim],k)=>{const y=44+k*17;g.globalAlpha=dim?.4:1;g.fillStyle=cl;g.beginPath();g.arc(lx+14,y-4,4.5,0,Math.PI*2);g.fill();g.fillStyle=t1;g.fillText(txt.length>21?txt.slice(0,20)+'…':txt,lx+26,y);
          g.fillStyle=t2;const s=fmt(n);g.fillText(s,lx+lw-10-g.measureText(s).width,y);});
        g.globalAlpha=1;if(note){g.fillStyle=t2;g.fillText('● 사진 있음, ○ 사진 없음',lx+10,44+leg.length*17);}
      }else{
        g.font=`12px ${font}`;const pos:[number,number][]=[];let x=12,y=48;
        for(const [,txt,n] of leg){const w=26+g.measureText(txt).width+8+g.measureText(fmt(n)).width+18;if(x+w>W-12){x=12;y+=18;}pos.push([x,y]);x+=w;}
        const band=y+(note?36:18),cols=gridCols(cells.length),rows=Math.ceil(cells.length/cols),GAP=8,HEAD=26,cw=(W-GAP*(cols-1))/cols,ch=(H-GAP*(rows-1))/rows;
        c.width=W*2;c.height=(H+band)*2;g.scale(2,2);g.fillStyle=surf;g.fillRect(0,0,W,H+band);
        cells.forEach((cl,k)=>{const cx=(k%cols)*(cw+GAP),cy=Math.floor(k/cols)*(ch+GAP);
          g.save();g.translate(cx,cy);g.beginPath();g.rect(0,0,cw,ch);g.clip();g.translate(0,HEAD);
          paintMap(g,cw,ch-HEAD,{...paint(cl),sel:null},el);g.translate(0,-HEAD);
          g.font=`12px ${font}`;const s=`wafer ${cl.ws.length}장, defect ${fmt(cl.its.length)}`,sw=g.measureText(s).width;
          g.fillStyle=surf;g.fillRect(0,0,cw,HEAD);g.fillStyle=t1;g.font=`700 13px ${font}`;let h=cellHead(cl);while(h.length>4&&g.measureText(h).width>cw-sw-28)h=h.slice(0,-2);
          g.fillText(h===cellHead(cl)?h:h+'…',8,18);g.font=`12px ${font}`;g.fillStyle=t2;g.fillText(s,cw-8-sw,18);
          g.fillText(R6.flatTag(cl.geo.flat).txt,8,ch-10);g.strokeStyle=line;g.lineWidth=1;g.strokeRect(.5,.5,cw-1,ch-1);g.restore();});
        g.translate(0,H);g.fillStyle=t1;g.font=`700 14px ${font}`;g.fillText(tText,12,22);g.font=`700 12px ${font}`;g.fillText(`범례, ${axn}`,W-12-g.measureText(`범례, ${axn}`).width,22);g.font=`12px ${font}`;
        leg.forEach(([cl,txt,n,dim],k)=>{const [lx,ly]=pos[k];g.globalAlpha=dim?.4:1;g.fillStyle=cl;g.beginPath();g.arc(lx+5,ly-4,4.5,0,Math.PI*2);g.fill();g.fillStyle=t1;g.fillText(txt,lx+16,ly);
          g.fillStyle=t2;g.fillText(fmt(n),lx+16+g.measureText(txt).width+8,ly);});
        g.globalAlpha=1;if(note){g.fillStyle=t2;g.fillText('● 사진 있음, ○ 사진 없음',12,y+22);}
      }
      const L0=cmp?scansC[0]:vis[0],name=(cmp?`${L0.name}_반복스캔${N}개_wafer${nW}장`:vis.length>1?`Lot${vis.length}개_${grid?'나란히':'겹쳐'}_${vis.map(L=>L.name).join('_')}`
        :nW===1?`${L0.name}_${shownWs[0].slot}`:`${L0.name}_wafer${nW}장`).replace(/[\\/:*?"<>|]/g,'_').slice(0,120);
      const r=(await desktop.request('cwm_save',{name,kind:'png',data:c.toDataURL('image/png').split(',')[1]}).promise).camtekmap as {stem:string;png:string;folder:string};
      const text=csvText(dl,cmp,N,d=>cmp?`${ab(kOf(d))} ${lab(lotBy.get(d.w.lk!))}`:lab(lotBy.get(d.w.lk!)));let csv='';
      for(let i=0,first=true;i<text.length||first;i+=800_000,first=false)
        csv=((await desktop.request('cwm_save',{name:r.stem,kind:'csv',data:text.slice(i,i+800_000),append:!first}).promise).camtekmap as {csv:string}).csv;
      const fn=(p:string)=>p.split(/[\\/]/).pop();
      setMsg(<>{narrow?`필터 적용 defect ${fmt(stats.n)}개, `:''}저장함: <button type="button" className="klm-link" onClick={()=>void openPath(r.folder)}>CAMTEK WaferMap</button>\<code>{fn(r.png)}</code>, <code>{fn(csv)}</code></>);
      notify(`저장했습니다: ${fn(r.png)}, ${fn(csv)}`,'ok');
    }catch(e){fail(e);}finally{setSaving(false);}
  }

  /* ---------------- ☑ 목록 저장(엑셀 = 최종 목록 열 + 사진 칸 안, zip = color/, gray/ 원본 + gray crop/). 저장 = 필터, 검색에 맞고 ☑ 인 줄(반복 스캔 비교 = 묶음의 스캔 모두).
     만드는 법 = Defect 분류 새 화면과 같음(CamtekDefectClass makeFile), 엔진이 로컬 CAMTEK WaferMap\ 에만 씀(cwm_save, 덮어쓰기 없음). */
  const picks=useMemo(()=>dl.filter(it=>chk.has(it.key)),[dl,chk]),chkOut=chk.size-picks.length;
  const setXo=(v:boolean)=>{setXlOrig(v);ls.set('cwm.xlOrig',v?'1':'0');};
  async function exportPicks(kind:'xlsx'|'zip'){
    const L:[D,number][]=[];dl.forEach((it,i)=>{if(chk.has(it.key))for(const m of it.mem)L.push([m,i+1]);});
    if(!L.length)return notify('저장 목록(☑)이 비어 있습니다. 리스트에서 줄을 ☑ 하세요.','error');
    const nm=[...new Set(L.map(([d])=>lotBy.get(d.w.lk!)?.name??d.w.lot))],name=`${nm.length>2?`Lot${nm.length}개`:nm.join('_')}_defect${picks.length}개${kind==='zip'?'_사진':''}`;
    halt.current=false;setSaving(true);const what=kind==='xlsx'?'엑셀':'zip';
    try{
      const {makeFile,sendFile}=await import('./CamtekDefectClass');   // 같은 파일 만들기(CamtekDefectClass 가 이 파일의 toW 등을 씀 — 처음 읽을 때 서로 기다리지 않게 쓸 때 가져옴)
      const made=await makeFile(kind,L,xlOrig,d=>lotBy.get(d.w.lk!)?.root,halt,k=>setXMsg(<>{what} 만드는 중 {fmt(k)} / {fmt(L.length)} <button type="button" className="wme-tb" onClick={()=>{halt.current=true;}}>■ 멈춤</button></>));
      if(!made){setXMsg(null);return;}
      setXMsg('로컬 폴더에 쓰는 중…');
      const r=await sendFile(name.replace(/[\\/:*?"<>|]/g,'_').slice(0,100),kind,made.blob,'cwm_save'),fn=r.path.split(/[\\/]/).pop();
      setXMsg(<>저장함 ({made.what}, {(made.blob.size/1048576).toFixed(1)} MB{kind==='xlsx'?(xlOrig?', 원본 사진':', 줄인 사진'):''}): <button type="button" className="klm-link" onClick={()=>void openPath(r.folder)}>CAMTEK WaferMap</button>\<code>{fn}</code></>);
      notify(`저장했습니다: ${fn}`,'ok');
    }catch(e){fail(e);setXMsg(null);}finally{setSaving(false);}
  }


  const fn=fCount(flt,cmp);
  const tag=R6.flatTag(cells[0]?.geo.flat??new Set());
  const flipSet=<K extends 'ph'|'cls'|'org'|'rcp'|'zn'|'rg'>(k:K,v:Flt[K] extends Set<infer T>?T:never)=>()=>setFlt(f=>{const s=new Set(f[k] as Set<unknown>);if(s.has(v))s.delete(v);else s.add(v);return{...f,[k]:s};});
  const chip=(key:string,isOn:boolean,label:string,n:number,flip:()=>void,dot?:string)=><label key={key} className={'klf-chip'+(isOn?'':' off')}>
    <input type="checkbox" className="klm-ck" checked={isOn} aria-label={label} onChange={flip}/>{dot&&<i className="klm-dot" style={{background:dot}}/>}<span className="nm">{label}</span><em>{fmt(n||0)}</em></label>;
  const codes=(o:Record<number,number>)=>Object.keys(o).map(Number).sort((a,b)=>a-b);
  const strs=(o:Record<string,number>)=>Object.keys(o).sort(R6.natCmp);
  const noteTxt=narrow?`${fOn(flt,cmp)&&q.trim()?'필터, 검색':fOn(flt,cmp)?'필터':'검색'}에 맞는 defect ${fmt(stats.n)} / ${fmt(stats.m)}개`:`필터 없음, defect ${fmt(stats.m)}개`;
  const recipes=[...new Set(vis.flatMap(L=>L.rcp))].join(', ');
  const errs=(solo?[]:folds).flatMap(f=>f.errs.map(e=>(folds.length>1?`${f.root.name}: `:'')+e));
  const dotOf=(it:It)=>col.get(of(it))||MACH_PAL[0];
  const hitCnt=useMemo(()=>{const m=new Map<string,Record<number,number>>();for(const it of all){const r=m.get(it.rep.slot)??{};r[it.hit]=(r[it.hit]||0)+1;m.set(it.rep.slot,r);}return m;},[all]);
  const cntHits=(h:Record<number,number>|undefined)=><span className="klm-cnt">{Array.from({length:N},(_,i)=>N-i).map(x=><span key={x}><i className="klm-dot" style={{background:`var(${hitVar(x)})`}}/>{fmt(h?.[x]||0)}</span>)}</span>;
  const cnt=(w:W)=>w.D.length?<span className="klm-cnt"><span><i className="klm-dot" style={{background:'var(--accent)'}}/>{fmt(w.ph)}</span><span><i className="klm-dot" style={{background:GRAY}}/>{fmt(w.D.length-w.ph)}</span></span>:<span className="klm-cnt">없음</span>;
  const stat=(label:string,value:ReactNode,cls='')=><span className={'klm-st'+(cls?' '+cls:'')}><i>{label}</i><b>{value}</b></span>;
  const dirBtn=(path:string,label:string)=><button type="button" className="klm-link" title={`${path}\n누르면 탐색기에서 폴더 열기`} onClick={e=>{e.stopPropagation();void openPath(path);}}>{label}</button>;
  const winBtn=(L:Lot)=>!solo&&onLotWin&&<button type="button" className="klm-win" title={`Lot ${lab(L)} 을 새 창으로 (다른 모니터로 옮겨 나란히, 다시 읽지 않음)`} aria-label={`Lot ${lab(L)} 새 창`}
    onClick={e=>{e.stopPropagation();onLotWin(L.key);}}>⧉</button>;
  const lotDot=(L:Lot)=>!cmp&&axe==='lot'&&col.get('l'+L.key)?<i className="klm-dot" style={{background:col.get('l'+L.key)}}/>:null;
  const flipLot=(key:string)=>setHide(h=>{const n=new Set(h);if(n.has(key))n.delete(key);else n.add(key);return n;});
  const LO=openLot===null?lots[0]:lots.find(L=>L.key===openLot);
  const cellRest=[...new Set(cells.flatMap(c=>c.geo.restored))];
  const lotRest=(L:Lot)=>[...new Set(L.ws.flatMap(w=>(w.s?R6.mapFrame(w.s)?.restored:[])||[]))];
  const lotMiss=(L:Lot)=>[...new Set(L.ws.flatMap(w=>(w.s?R6.mapFrame(w.s)?.missing:[])||[]))];
  const allRest=[...new Set(vis.flatMap(lotRest))];
  const badLeg=new Map<string,number>();
  for(const c of cells)for(const info of c.geo.badBins.values())badLeg.set(info.code,(badLeg.get(info.code)||0)+info.count);
  const legend=(flat:boolean)=>nW>0&&<div className={'klm-leg'+(flat?' flat':'')}>
    <div className="klm-leg-h"><b>범례, {cmp?'잡은 횟수':AXES.find(a=>a[0]===axe)![1]}</b>
      <label className={'klm-sw'+(only?' on':'')} title="켜면 범례에서 고른 항목의 점만 지도에 그립니다 (고른 항목이 없으면 모두). 끄면 나머지는 흐리게.">
        <input type="checkbox" role="switch" aria-checked={only} checked={only} onChange={e=>flipOnly(e.target.checked)}/><i aria-hidden="true"/>나머지 숨김</label></div>
    <ul className="klm-legend" aria-label="범례 (누르면 고름, 여러 개 가능, 다시 누르면 뺌)">
    {legItems.map(x=>{const n=legN.get(x.k)||0;return <li key={x.k} className={hiOn.size&&!hiOn.has(x.k)?'dim':''}><button type="button" aria-pressed={hiOn.has(x.k)} title={x.name+(hiOn.has(x.k)?', 다시 누르면 뺌':', 누르면 고름 (여러 개 가능)')}
      onClick={()=>setHi(h=>{const s=new Set(h);if(s.has(x.k))s.delete(x.k);else s.add(x.k);return s;})}><i style={{background:x.color}}/><span>{x.name}</span><em>{fmt(n)}{cmp?` (${stats.n?Math.round(n*100/stats.n):0}%)`:''}</em></button></li>;})}</ul>
    {only&&!hiOn.size&&<p className="klm-leg-note">범례 줄을 누르면 그 항목만 보입니다</p>}
    {!cmp&&axe!=='cls'&&<p className="klm-leg-note">● 사진 있음, ○ 사진 없음</p>}
    {cells.some(c=>c.geo.dies.size)&&<p className="klm-leg-note"><span className="cwm-leg-die"/>Defect 있는 Die</p>}
    {badLeg.size>0&&<p className="klm-leg-note">사진 없는 불량 Bin: {[...badLeg.entries()].sort((a,b)=>a[0].localeCompare(b[0])).map(([code,n])=>
      <span key={code} style={{marginRight:8}}><i style={{display:'inline-block',width:9,height:9,borderRadius:2,background:CR.binColorHex(code),border:'1px solid var(--line-strong)',marginRight:4,verticalAlign:-1}}/>{code} {CR.binMeaningKo(code)} ({n})</span>)}</p>}</div>;
  const paneEl=(c:Cell)=><MapPane key={c.key} {...paint(c)} setView={setView} onHover={setHover} onPick={choose}/>;
  const seg=!solo&&<span className="wme" style={{display:'inline-flex'}}><span className="wme-seg" role="tablist" aria-label="보기">
    <button type="button" role="tab" aria-selected={!cmp} className={cmp?'':'on'} onClick={()=>setMode('map')}>Wafer Map</button>
    <button type="button" role="tab" aria-selected={cmp} className={cmp?'on':''} onClick={()=>{setMode('cmp');if(vis.length<2)notify('같은 Lot 을 다시 스캔한 폴더를 2개 이상 ☑ 하세요.','info');}}>반복 스캔 비교</button></span></span>;

  return <>
    <div className="section-heading"><div><span className="step">CAMTEK</span><h2>Wafer Map{!solo&&<HelpQ k="cwm"/>}</h2></div>
      <span className="count">{solo?`새 창, Lot ${lab(lots[0])}`:`Lot 폴더 ${lotsAll.length}개, wafer ${fmt(lotsAll.reduce((a,L)=>a+L.ws.length,0))}장`}</span></div>
    {!solo?<div className="klm-roots" role="group" aria-label="불러온 폴더"><span className="klm-bar-l">불러온 폴더 {folds.length}개</span>
      {folds.map(f=><span key={f.root.id} className="klm-root"><span aria-hidden="true">📁</span><code>{dirBtn(f.root.path,shortPath(f.root.path))}</code><em>{fmt(f.lots.reduce((a,L)=>a+L.ws.length,0))}장</em>
        <button type="button" className="klm-x" aria-label={`${f.root.path} 빼기`} title="목록에서 빼기 (원본 폴더는 그대로)" disabled={busy} onClick={()=>onRemove?.(f.root)}>✕</button></span>)}
      <button type="button" className="primary klm-add" disabled={busy} onClick={onAdd}>{busy?'읽는 중…':'+ 폴더 추가'}</button>{seg}
      <button type="button" style={{marginLeft:'auto'}} disabled={busy} onClick={onRestart}>⟲ 새로 시작하기</button></div>
    :<div className="klm-roots"><span className="klm-kind rev">새 창</span><span className="hint" style={{margin:0}}>Lot {lab(lots[0])} 만 보는 창</span>
      <button type="button" style={{marginLeft:'auto'}} onClick={onClose}>창 닫기</button></div>}
    {busyLine}
    <div className="klm-sum">
      <div>{cmp?<><span className="klm-kind org">반복 스캔</span> {N}개 <span className="klm-kind rev">같은 Slot</span> {nW}장 <span className="klm-kind">허용오차</span> {tol} µm</>
        :<><span className="klm-kind org">Recipe</span> {recipes||'-'} <span className="klm-kind">µm 환산</span> {[...new Set(vis.flatMap(L=>L.ws.map(w=>R6.sizePix(w.s).pix)))].join(', ')||'-'}</>}</div>
      <div>{(errs.length>0||allRest.length>0)&&<details className="klm-bad"><summary>경고, 복원 및 읽지 못한 것 {errs.length+allRest.length}개</summary>
        {allRest.map((r,k)=><p key={'r'+k}>맵 복원: {r}</p>)}{errs.slice(0,300).map((e,k)=><p key={k}>{e}</p>)}</details>}</div>
    </div>

    {cmp&&<div className="klm-flt cwm-scans"><div className="klf-body">
      <div className="frow"><span className="fh">스캔 (생성 날짜 순)</span><div className="fb"><div className="klf-chips">
        {scansC.map((L,k)=><span key={L.key} className="klf-chip"><span className="ab" style={{background:MACH_PAL[k%MACH_PAL.length]}}>{ab(k)}</span><span className="nm" title={L.path}>{lab(L)}</span>
          <em>{dt(L.made)}</em><span className="cwm-ca">CA</span><input type="number" step="any" aria-label={`${lab(L)} Contrast AVG`} value={(L.key in ca?ca[L.key]:L.ca)??''}
            onChange={e=>{const v=e.target.value;setCa(o=>({...o,[L.key]:v===''?null:+v}));}}/></span>)}
        {!N&&<span className="hint">왼쪽 Lot 폴더를 2개 이상 ☑ 하세요</span>}</div>
        <p className="hint" style={{margin:'6px 0 0'}}>왼쪽에서 비교할 Lot 폴더를 ☑ 하세요 (4개까지).{vis.length>CMP_MAX?` 지금 ☑ ${vis.length}개 중 앞 ${CMP_MAX}개만 비교합니다.`:''}</p></div></div>
      <div className="frow"><span className="fh">같은 Defect</span><div className="fb"><label className="cwm-tol">좌표 차이 <input type="number" step="0.5" min="0" value={tolIn} aria-label="허용오차"
        onChange={e=>{setTolIn(e.target.value);const v=+e.target.value;if(e.target.value!==''&&v>=0)setTol(v);}}/> µm 이내 = 같은 Defect</label></div></div>
    </div></div>}

    <div className="klm-two" style={{['--maph' as string]:'600px'}}>
      <div className="klm-side"><div className="klm-lots">
        {lots.length>1&&<div className="klm-lots-h"><b>Lot 폴더 {lots.length}개</b><span>{cmp?`비교 ${N}개`:`지도에 ${vis.length}개`}</span>
          <button type="button" className="wme-tb" onClick={()=>setHide(new Set())}>모두 보기</button><button type="button" className="wme-tb" onClick={()=>setHide(new Set(lots.map(L=>L.key)))}>모두 끄기</button></div>}
        {cmp&&N>0&&<div className="klm-lot open cwm-same">
          <div className="klm-lot-head"><span className="klm-lot-name" style={{cursor:'default'}}><b>같은 Slot</b></span><span>스캔 {N}개, wafer {sameSlots.length}장</span></div>
          <div className="klm-tools"><button type="button" className="wme-tb" onClick={()=>setCmpOff(new Set())}>전체 선택</button>
            <button type="button" className="wme-tb" onClick={()=>setCmpOff(new Set(sameSlots))}>전체 해제</button><em>{nW}장 선택</em></div>
          <div className="klm-rows" role="listbox" aria-label="같은 Slot" aria-multiselectable="true">
            {sameSlots.map(k=>{const on=!cmpOff.has(k),nm=slotNm.get(k)!;return <div key={k} className={'klm-row'+(on?' on':'')} role="option" aria-selected={on} tabIndex={0}
              onClick={()=>setCmpOff(s=>{const n=new Set(s);if(n.has(k))n.delete(k);else n.add(k);return n;})}
              onKeyDown={e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();(e.currentTarget as HTMLDivElement).click();}}}
              onMouseEnter={()=>setHov('s'+k)} onMouseLeave={()=>setHov(h=>h==='s'+k?null:h)}>
              <input type="checkbox" className="klm-ck" checked={on} aria-label={nm} tabIndex={-1} readOnly/><span className="sn">–</span>
              <span className="klm-id"><b>{nm}</b><em>{scansC.map((L,j)=>L.ws.some(w=>w.key===k)?ab(j):'–').join(' ')}</em></span>{cntHits(hitCnt.get(k))}</div>;})}</div>
          {venn&&<Venn n={N} names={scansC.map(lab)} counts={chipN.rg} off={flt.rg} onToggle={m=>flipSet('rg',m)()}/>}
        </div>}
        {lots.map(L=>{const open=!cmp&&L===LO,onMap=!hide.has(L.key),k=kIx.get(L.key),won=L.ws.filter(w=>isOn(L,w)).length,lr=lotRest(L),lm=lotMiss(L);
          return <div key={L.key} className={'klm-lot'+(open?' open':'')+(onMap?'':' off')}>
            <div className="klm-lot-head">
              {!solo&&<input type="checkbox" className="klm-ck" checked={onMap} aria-label={`Lot ${lab(L)} ${cmp?'비교에 넣기':'지도에 보기'}`} title={cmp?'비교에 넣기':'지도에 보기'} onChange={()=>flipLot(L.key)}/>}
              <button type="button" className="klm-lot-name" aria-expanded={open} onClick={()=>{if(!cmp)setOpenLot(o=>(o===null?lots[0]?.key:o)===L.key?'':L.key);}}
                title={cmp?'반복 스캔 비교 중에는 위 같은 Slot 목록에서 고릅니다':open?'누르면 접기':'누르면 wafer 목록 펼치기'}><span className="klm-caret" aria-hidden="true"/>
                {cmp&&k!==undefined&&<span className="cwm-ab" style={{background:MACH_PAL[k%MACH_PAL.length]}}>{ab(k)}</span>}{lotDot(L)}<b>{lab(L)}</b>{L.sigs.map(mapTag)}</button>
              {winBtn(L)}</div>
            <div className="klm-lot-meta">{stat('Recipe',L.rcp.join(', ')||'-')}
              <span className="klm-st-g">{stat('wafer',won===L.ws.length?`${L.ws.length}장`:`${won} / ${L.ws.length}장`)}{stat('defect',fmt(L.n))}</span></div>
            <div className="klm-lot-dir"><span className="p"><span aria-hidden="true">📁</span>{dirBtn(L.path,shortPath(L.path,9,24))}</span><span className="at" title="Lot 폴더를 만든 날짜 (Windows 폴더 속성)">폴더 생성 {dt(L.made)}</span></div>
            {lr.length>0&&<p className="klm-lot-note warn">복원됨: {lr.join(', ')}{lm.length?` (누락: ${lm.join(', ')})`:''}</p>}
            {open&&<>
              <div className="klm-tools"><button type="button" className="wme-tb" onClick={()=>setOnOf(L,()=>new Set(L.ws.map(w=>w.s.id)))}>전체 선택</button>
                <button type="button" className="wme-tb" onClick={()=>setOnOf(L,()=>new Set())}>전체 해제</button><em>{won}장 선택</em></div>
              <div className="klm-rows" role="listbox" aria-label="wafer" aria-multiselectable="true">
                {L.ws.map(w=>{const on=isOn(L,w),flip=()=>setOnOf(L,s=>{if(s.has(w.s.id))s.delete(w.s.id);else s.add(w.s.id);return s;});
                  return <div key={w.s.id} className={'klm-row'+(on?' on':'')} role="option" aria-selected={on} tabIndex={0} title={w.s.name}
                    onClick={flip} onKeyDown={e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();flip();}}}
                    onMouseEnter={()=>setHov('i'+w.s.id)} onMouseLeave={()=>setHov(h=>h==='i'+w.s.id?null:h)}>
                    <input type="checkbox" className="klm-ck" checked={on} aria-label={w.slot} tabIndex={-1} readOnly/><span className="sn">–</span>
                    <span className="klm-id"><b>{w.slot}</b></span>{cnt(w)}</div>;})}</div>
            </>}
          </div>;})}
      </div></div>
      <div className="klm-mapcol">
        <header className="wme-head"><div className="wme-title"><h3>{tText}</h3>{tSub&&<p>{tSub}</p>}</div>
          <div className="wme-actions"><button type="button" className="primary" disabled={!nW||!dl.length&&!all.length||saving} onClick={()=>void save()}>{saving?'저장 중…':'💾 저장'}</button></div></header>
        <div className="wme-bar" role="toolbar" aria-label="지도 도구">
          {!cmp&&vis.length>1&&<><span className="klm-bar-l">보기</span><div className="wme-seg" role="radiogroup" aria-label="보기 방식">{([['over','겹쳐 보기'],['grid','나란히 보기']] as const).map(([k,t])=>
            <button key={k} type="button" role="radio" aria-checked={lay===k} className={lay===k?'on':''} onClick={()=>setLay(k)}>{t}</button>)}</div><span className="wme-sep" aria-hidden="true"/></>}
          {!cmp&&<><span className="klm-bar-l">구분</span>
            <div className="wme-seg" role="radiogroup" aria-label="구분 기준">{AXES.filter(([k])=>k!=='lot'||vis.length>1).map(([k,t])=><button key={k} type="button" role="radio" aria-checked={axe===k} className={axe===k?'on':''}
              onClick={()=>{setAx(k);setHi(new Set());}}>{t}</button>)}</div><span className="wme-sep" aria-hidden="true"/></>}
          <button type="button" className="wme-tb" title="휠 = 확대, 끌기 = 이동" onClick={()=>setView({k:1,px:0,py:0})}>⤢ 전체 보기</button>
          <span className="wme-zoom">확대 {view.k.toFixed(1)}×{multi?', 칸 모두 같이':''}</span></div>
        {byMap&&<p className="klm-bymap">Die 배치가 다른 맵 {cells.length}종은 칸을 나눠 그립니다.</p>}
        {cellRest.length>0&&<p className="klm-bymap">누락된 맵 정보 복원: {cellRest.join(', ')}</p>}
        {multi&&legend(true)}
        <div className="wme-canvas" ref={area} style={{background:'var(--bg-surface)'}}>
          {!multi?<>
            {nW>0&&<span className={'klm-tag'+(tag.ok&&!cellRest.length?'':' unk')}>{tag.txt}{cellRest.length?` (복원: ${cellRest.join(', ')})`:''}</span>}
            {mapLetter.size>0&&cells[0]?.sig&&mapLetter.get(cells[0].sig)&&<span className="klm-tag klm-tag2" title={mapTitle(cells[0].sig)}>{mapName(cells[0].sig)}</span>}
            {!nW&&<p className="klm-empty-map">{cmp?'비교할 wafer 없음':vis.length?'선택한 wafer 없음':'지도에 보이는 Lot 없음'}</p>}
            {paneEl(cells[0])}
            {legend(false)}
          </>:<div className="klm-grid" style={{gridTemplateColumns:`repeat(${gridCols(cells.length)},minmax(0,1fr))`}}>
            {cells.map(c=>{const t=R6.flatTag(c.geo.flat),L=c.lots[0],cr=c.geo.restored;return <div key={c.key} className="klm-cell">
              {grid?<div className="klm-cellh">{lotDot(L)}<b>{lab(L)}</b>{mapTag(c.sig)}<em>wafer {c.ws.length}장, defect {fmt(c.its.length)}</em>{winBtn(L)}</div>
                :<div className="klm-cellh">{mapTag(c.sig)}<span className="lots" title={c.lots.map(lab).join(', ')}>{c.lots.length>1?`Lot ${c.lots.length}개 겹침: `:''}{c.lots.map(lab).join(', ')}</span><em>wafer {c.ws.length}장, defect {fmt(c.its.length)}</em></div>}
              <div className="klm-cellm"><span className={'klm-tag'+(t.ok&&!cr.length?'':' unk')}>{t.txt}{cr.length?` (복원: ${cr.join(', ')})`:''}</span>{paneEl(c)}</div></div>;})}
          </div>}
        </div>
        <SavedNote msg={msg} close={()=>setMsg(null)}/>
        <div className="wme-status" role="status"><span className="wme-hover">{hover}</span>
          <span className="wme-counts">{!cmp&&vis.length>1?`Lot ${vis.length}개, `:''}wafer {nW}장, Defect <b>{fmt(stats.n)}</b>{narrow?` / ${fmt(stats.m)}`:''}{cmp?`, ${hitName(N)} ${fmt(stats.hit[N]||0)}`:`, 사진 ${fmt(stats.p)}`}</span></div>
      </div>
    </div>

    <DistPanel id={'cwmDist'+wid} items={all} val={itVal} pass={pass} spans={spans} flt={flt} setFlt={setFlt}/>

    <div className={'klm-flt'+(fOpen?'':' closed')} role="group" aria-label="필터">
      <div className="klf-head"><button type="button" className="klf-tog" aria-expanded={fOpen} aria-controls={'cwmFlt'+wid} onClick={()=>setFOpen(x=>!x)}>
        <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>필터{fn>0&&<em className="klf-n">{fn}</em>}</button>
        <span className="note">{!cmp&&vis.length>1?`Lot ${vis.length}개 같이, `:''}{noteTxt}</span><button type="button" className="wme-tb" onClick={()=>setFlt(F0())}>필터 지우기</button></div>
      <div className="klf-body" id={'cwmFlt'+wid} hidden={!fOpen}>
        {cmp&&<div className="frow"><span className="fh">영역 (잡은 스캔)</span><div className="fb"><div className="klf-chips">
          {Object.keys(chipN.rg).map(Number).sort((a,b)=>bits(b)-bits(a)||a-b).map(m=>chip('r'+m,!flt.rg.has(m),regName(m),chipN.rg[m],flipSet('rg',m),`var(${hitVar(bits(m))})`))}</div></div></div>}
        <div className="frow"><span className="fh">값 범위</span><div className="fb frng">{RK.map(([k,t,u])=><Range key={k} label={t} unit={u} span={spans[k]} v0={flt.r[k][0]} v1={flt.r[k][1]}
          onChange={(a,b)=>setFlt(f=>({...f,r:{...f.r,[k]:[a,b]}}))}/>)}</div></div>
        <div className="frow"><span className="fh">사진</span><div className="fb"><div className="klf-chips">{PH.map(([v,t])=>chip(v,!flt.ph.has(v),t,chipN.ph[v],flipSet('ph',v)))}</div></div></div>
        <div className="frow"><span className="fh">리뷰 결과</span><div className="fb"><div className="klf-chips">{codes(chipN.cls).map(c=>chip('c'+c,!flt.cls.has(c),nn(c,clsName[c]),chipN.cls[c],flipSet('cls',c),clsColor[c]))}</div></div></div>
        <div className="frow"><span className="fh">장비 스캔 분류</span><div className="fb"><div className="klf-chips">{codes(chipN.org).map(c=>chip('o'+c,!flt.org.has(c),nn(c,clsName[c]),chipN.org[c],flipSet('org',c),clsColor[c]))}</div></div></div>
        <div className="frow"><span className="fh">Recipe</span><div className="fb"><div className="klf-chips">{strs(chipN.rcp).map(r=>chip('p'+r,!flt.rcp.has(r),r,chipN.rcp[r],flipSet('rcp',r)))}</div></div></div>
        <div className="frow"><span className="fh">Zone</span><div className="fb"><div className="klf-chips">{strs(chipN.zn).map(z=>chip('z'+z,!flt.zn.has(z),z,chipN.zn[z],flipSet('zn',z)))}</div></div></div>
      </div>
    </div>

    <div className="klm-below">
      <div className="klm-card"><h4>Defect 리스트<em>{fmt(dl.length)}개</em></h4>
        <div className="klm-ls" role="search"><label className={'lsq'+(qIn.trim()?' on':'')}><SearchIcon/>
          <input type="search" placeholder="찾기 (Lot, Slot, ID, 분류, Zone, 사진 이름)" aria-label="Defect 검색" value={qIn}
            onChange={e=>{const v=e.target.value;setQIn(v);win.clearTimeout(qT.current);qT.current=win.setTimeout(()=>setQ(v),300);}}
            onKeyDown={e=>{if(e.key==='Enter'){win.clearTimeout(qT.current);setQ(qIn);}else if(e.key==='Escape'&&qIn){e.preventDefault();e.stopPropagation();win.clearTimeout(qT.current);setQIn('');setQ('');}}}/></label></div>
        <div className="klm-pick" role="group" aria-label="저장할 defect">
          <span className={'klm-pkn'+(picks.length?' on':'')} title="필터, 검색에 맞고 ☑ 인 defect 만 저장">☑ {fmt(picks.length)} / {fmt(dl.length)}개</span>
          <button type="button" className="wme-tb" disabled={!dl.length} onClick={()=>setChk(s=>{const n=new Set(s);for(const it of dl)n.add(it.key);return n;})}>전체 선택</button>
          <button type="button" className="wme-tb" disabled={!picks.length} onClick={()=>setChk(s=>{const n=new Set(s);for(const it of dl)n.delete(it.key);return n;})}>전체 해제</button>
          <span className="sp"/>
          <label className="klm-xo" title="켜면 엑셀에 원본 사진을 그대로 넣습니다">
            <input type="checkbox" className="klm-ck" checked={xlOrig} onChange={e=>setXo(e.target.checked)}/>원본 이미지로 저장</label>
          <button type="button" className="primary" disabled={saving||!picks.length} onClick={()=>void exportPicks('xlsx')}>📊 엑셀 저장</button>
          <button type="button" disabled={saving||!picks.some(it=>it.mem.some(m=>m.ph!=='x'))} title="☑ 한 Defect 의 사진을 zip 하나로" onClick={()=>void exportPicks('zip')}>🗂 사진 zip 저장</button></div>
        {(chkOut>0||xMsg)&&<p className="klm-xmsg" role="status">{xMsg}{chkOut>0&&<span>{xMsg?', ':''}필터, 검색 밖 ☑ {fmt(chkOut)}개는 저장하지 않음</span>}</p>}
        <div className="klm-dlist" ref={list} tabIndex={0} aria-label="defect 리스트 (Space = ☑, Enter = 사진 새 창)" onScroll={e=>setTop(e.currentTarget.scrollTop)} onKeyDown={listKey}>
          <table className="tbl"><thead><tr><th className="klm-cktd" title="☑ = 저장 목록 (Space)">☑</th>{!cmp&&vis.length>1&&<th>Lot</th>}<th>Slot</th><th>ID</th><th>die</th>{cmp&&<th>잡은 스캔</th>}<th>리뷰 결과</th><th>장비 스캔 분류</th><th>Contrast</th><th>Area (µm²)</th><th>Width (µm)</th><th>Zone</th><th style={{textAlign:'center'}}>사진</th></tr></thead>
            <tbody>{first>0&&<tr className="sp" aria-hidden="true"><td colSpan={13} style={{height:first*ROW_H}}/></tr>}
              {dl.slice(first,last).map(it=>{const d=it.rep,on=chk.has(it.key);return <tr key={it.key} className={(it===sel?'sel':'')+(on?' chk':'')} onClick={()=>{setSelKey(it.key);list.current?.focus({preventScroll:true});}}
                onDoubleClick={()=>{setSelKey(it.key);openPhoto();}}>
                <td className="klm-cktd"><input type="checkbox" className="klm-ck" checked={on} tabIndex={-1} aria-label={`ID ${d.d.no??d.d.id} 저장 목록`} onMouseDown={e=>e.preventDefault()} onClick={e=>e.stopPropagation()} onChange={()=>flipChk(it)}/></td>
                {!cmp&&vis.length>1&&<td>{labOf(d)}</td>}<td>{d.w.slot}</td><td>{d.d.no??d.d.id}</td><td>{R6.dieTxt(d.m)}</td>
                {cmp&&<td className="cwm-hit">{scansC.map((_,k)=>it.mask>>k&1?<span key={k}>{ab(k)} </span>:<i key={k}>– </i>)}</td>}
                <td title={nn(d.cls,clsName[d.cls])}><i className="klm-dot" style={{background:dotOf(it)}}/>{nn(d.cls,clsName[d.cls])}</td><td>{nn(d.org,clsName[d.org])}</td>
                <td>{R6.fv(d.ca)}</td><td>{R6.fv(+d.area.toPrecision(6))}</td><td>{R6.fv(+d.wid.toPrecision(6))}</td><td title={d.zn}>{d.d.zone}</td><td className="klm-ox" title={PH.find(p=>p[0]===d.ph)![1]}>{PHS[d.ph]}</td></tr>;})}
              {last<dl.length&&<tr className="sp" aria-hidden="true"><td colSpan={13} style={{height:(dl.length-last)*ROW_H}}/></tr>}</tbody></table>
          {!dl.length&&<p className="hint" style={{margin:10}}>맞는 defect 가 없습니다.</p>}
        </div></div>
      <div className="klm-card"><div className="klm-info">{!sel||!selD?<><h4 style={{margin:0,fontSize:14}}>사진, 사진 정보</h4><p className="hint" style={{margin:'6px 0 0'}}>점이나 리스트 줄을 누르세요.</p></>:<>
        <h4 style={{margin:'0 0 8px',fontSize:14}}>ID {selD.d.no??selD.d.id}<em>{selD.w.slot}, Lot {labOf(selD)}</em></h4>
        {cmp&&<div className="wme cwm-scansel"><span className="wme-seg">{scansC.map((L,k)=>{const i=sel.mem.findIndex(m=>kOf(m)===k);
          return <button key={k} type="button" className={kOf(selD)===k?'on':''} disabled={i<0} onClick={()=>setPick(i)}>{ab(k)} {lab(L)}</button>;})}</span></div>}
        <div className="cwm-ph2">
          {selD.c?<div className="klm-photo dark"><span>Color</span>{pc?.c?<button type="button" title="새 창으로 크게" onClick={openPhoto}><img src={pc.c} alt="Color"/></button>:pc?'읽지 못함':'읽는 중…'}</div>
            :<div className="klm-photo"><span className="cwm-ph-t">Color</span>Color 사진 없음</div>}
          {selD.g?<div className="klm-photo dark"><span>Gray Crop (Defect 박스)</span>{pc?.g?<button type="button" title="새 창으로 크게" onClick={openPhoto}><img src={pc.g} alt="Gray Crop"/></button>:pc?'읽지 못함':'읽는 중…'}</div>
            :<div className="klm-photo"><span className="cwm-ph-t">Gray Crop</span>Gray 위치 없음</div>}
        </div>
        <dl className="klm-dl2"><dt>Lot 폴더</dt><dd>{labOf(selD)}</dd><dt>Wafer</dt><dd>{selD.w.slot}</dd>
          <dt>사진</dt><dd>{selD.ph==='x'?'없음':<>{R6.cleanName(selD.c?.c.file||selD.g?.frame.file||'')} <button type="button" className="wme-tb klm-pwopen" onClick={openPhoto}>⧉ 새 창</button></>}</dd>
          <dt>die</dt><dd title={R6.dieEq(selD.m)}>{R6.dieTxt(selD.m)}</dd><dt>위치</dt><dd>{(selD.X/1000).toFixed(3)}, {(selD.Y/1000).toFixed(3)} mm</dd>
          <dt>Area</dt><dd>{R6.fv(+selD.area.toPrecision(6))} µm²</dd><dt>Width</dt><dd>{R6.fv(+selD.wid.toPrecision(6))} µm</dd><dt>Length</dt><dd>{R6.fv(selD.len)}</dd><dt>Contrast</dt><dd>{R6.fv(selD.ca)}</dd>
          <dt>리뷰 결과</dt><dd>{nn(selD.cls,clsName[selD.cls])}</dd><dt>장비 분류</dt><dd>{nn(selD.org,clsName[selD.org])}</dd><dt>Zone</dt><dd>{selD.zn}</dd><dt>Recipe</dt><dd>{selD.rcp}</dd>
          {cmp&&<><dt>잡은 스캔</dt><dd>{regName(sel.mask)}</dd><dt>거리</dt><dd>{sel.hit>1?`${sel.dist.toFixed(1)} µm`:'–'}</dd></>}
          <dt>리뷰PC</dt><dd><button type="button" className="klm-link" aria-expanded={rvShow} onClick={()=>setRvShow(v=>!v)}>{rvShow?'▾ 원문 접기':'▸ 원문 보기'}</button></dd><dt>µm 환산</dt><dd>{R6.sizePix(selD.w.s).pix}</dd></dl>
          {rvShow&&<RvLines text={R6.rvText(selD.d)}/>}</>}</div></div>
    </div>

    {pw>0&&<CamtekPhotoWin from={win} name={'cwm_photo'+(wid?'_'+wid:'')} n={phList.length} k={phK} item={pwItem} focus={pw} nChk={picks.length} onCheck={()=>{if(sel)flipChk(sel);}} onClose={()=>setPw(0)}
      go={k=>{const it=phList[k];if(it)choose(it);}}/>}
  </>;
}

/* ------------------------------------------------------------------ 지도 칸 하나. 확대, 이동(view)은 위에서 받아 모든 칸이 같이. 크기, 배율 = 그 칸이 있는 창(Lot ⧉ 새 창 = 그 창) */
function MapPane({setView,onHover,onPick,...o}:Paint&{setView:React.Dispatch<React.SetStateAction<View>>;onHover:(n:ReactNode)=>void;onPick:(it:It)=>void}){
  const win=useContext(WinCtx);
  const box=useRef<HTMLDivElement>(null),cv=useRef<HTMLCanvasElement>(null),geo=useRef<ReturnType<typeof paintMap>|null>(null),[size,setSize]=useState({w:0,h:0});
  useEffect(()=>{const el=box.current;if(!el)return;const RO=(win as unknown as {ResizeObserver:typeof ResizeObserver}).ResizeObserver??ResizeObserver;
    const ro=new RO(()=>setSize({w:el.clientWidth,h:el.clientHeight}));ro.observe(el);return()=>ro.disconnect();},[win]);
  useEffect(()=>{const c=cv.current,el=box.current;if(!c||!el||size.w<60||size.h<60)return;   // 숨김(다른 탭), 아주 좁음 = 그리지 않음(반지름 음수 예외)
    const dpr=win.devicePixelRatio||1;c.width=Math.round(size.w*dpr);c.height=Math.round(size.h*dpr);
    const g=c.getContext('2d')!;g.setTransform(dpr,0,0,dpr,0,0);geo.current=paintMap(g,size.w,size.h,o,el);});
  useEffect(()=>{const el=box.current;if(!el)return;
    const wheel=(e:WheelEvent)=>{e.preventDefault();const b=el.getBoundingClientRect(),mx=e.clientX-b.left-b.width/2,my=e.clientY-b.top-b.height/2;
      setView(v=>{const k=Math.min(80,Math.max(1,v.k*(e.deltaY<0?1.25:.8)));return k===1?{k:1,px:0,py:0}:{k,px:mx-(mx-v.px)*k/v.k,py:my-(my-v.py)*k/v.k};});};
    el.addEventListener('wheel',wheel,{passive:false});return()=>el.removeEventListener('wheel',wheel);},[setView]);
  const drag=useRef<{x:number;y:number;px:number;py:number;moved:boolean}|null>(null);
  function pmove(e:React.PointerEvent){
    const b=box.current!.getBoundingClientRect(),mx=e.clientX-b.left,my=e.clientY-b.top,dg=drag.current;
    if(dg){const dx=e.clientX-dg.x,dy=e.clientY-dg.y;if(Math.abs(dx)+Math.abs(dy)>4)dg.moved=true;if(dg.moved)setView(v=>({...v,px:dg.px+dx,py:dg.py+dy}));return;}
    const G=geo.current;if(!G){onHover(null);return;}
    const g=o.g,X=G.mx+(mx-G.ox)/G.sc,Y=G.my-(my-G.oy)/G.sc,f=g.f0;
    let die='없음',binInfo='';
    if(g.px){const i=Math.floor(X/g.px),j=Math.floor(Y/g.py),k=i+','+j;
      if(g.dies.has(k)){die=`${i}, ${j}`;const bb=g.badBins?.get(k);if(bb)binInfo=`, 사진 없는 불량 Bin ${bb.code} (${CR.binMeaningKo(bb.code)})`;}}
    const wx=f?X+f.p.offX+f.cMin*f.px:X,wy=f?f.p.offY+(f.rMax+1)*f.py-Y:-Y;
    onHover(<>die <b>{die}</b>{binInfo}, X <b>{(wx/1000).toFixed(2)}</b> mm, Y <b>{(wy/1000).toFixed(2)}</b> mm</>);
  }
  function pup(e:React.PointerEvent){
    const was=drag.current;drag.current=null;if(!was||was.moved||!geo.current)return;
    const b=box.current!.getBoundingClientRect(),mx=e.clientX-b.left,my=e.clientY-b.top;let best:Pt|null=null,bd=100;
    for(const p of geo.current.pts){const d=(p.x-mx)**2+(p.y-my)**2;if(d<=bd){bd=d;best=p;}}
    if(best)onPick(best.it);
  }
  return <div className="klm-map" ref={box} onPointerDown={e=>{drag.current={x:e.clientX,y:e.clientY,px:o.view.px,py:o.view.py,moved:false};box.current!.setPointerCapture(e.pointerId);}}
    onPointerMove={pmove} onPointerUp={pup} onPointerLeave={()=>{if(!drag.current)onHover(null);}}><canvas ref={cv} role="img" aria-label="wafer map"/></div>;
}

/* ------------------------------------------------------------------ 벤다이어그램(rev6 VENN_SHAPES — 스캔 4개까지, 그 위는 영역 칩만) */
function Venn({n,names,counts,off,onToggle}:{n:number;names:string[];counts:Record<number,number>;off:Set<number>;onToggle:(m:number)=>void}){
  const win=useContext(WinCtx);
  const cv=useRef<HTMLCanvasElement>(null),E=useRef<{cx:number;cy:number;rx:number;ry:number;r:number}[]>([]),[,setW]=useState(0);   // 크기가 바뀌면 다시 그림
  useEffect(()=>{const el=cv.current;if(!el)return;const RO=(win as unknown as {ResizeObserver:typeof ResizeObserver}).ResizeObserver??ResizeObserver;
    const ro=new RO(()=>setW(el.clientWidth));ro.observe(el);return()=>ro.disconnect();},[win]);
  const sh=R6.VENN_SHAPES[n];
  useEffect(()=>{const el=cv.current;if(!el||!sh)return;const w=el.clientWidth,H=el.clientHeight,dpr=win.devicePixelRatio||1;if(w<60||H<60)return;   // 숨김(다른 탭) = 0 → 반지름이 음수가 되어 canvas 가 예외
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
      if(m&(m-1))continue;const i=Math.log2(m);c.font='700 12px sans-serif';c.fillStyle=MACH_PAL[i%MACH_PAL.length];c.fillText(ab(i),x,y-16);}
  });
  function maskAt(x:number,y:number){let m=0;E.current.forEach((e,i)=>{if(R6.inEll(e,x,y))m|=1<<i;});return m;}
  return <div className="cwm-venn"><b>벤다이어그램</b>
    {sh?<canvas ref={cv} aria-label="반복 스캔 벤다이어그램" title={names.map((s,i)=>`${ab(i)} = ${s}`).join(', ')}
      onClick={e=>{const b=e.currentTarget.getBoundingClientRect(),m=maskAt(e.clientX-b.left,e.clientY-b.top);if(m)onToggle(m);}}/>
      :<p>스캔 {n}개: 벤다이어그램은 4개까지 그립니다. 아래 필터 '영역' 줄에서 고르세요.</p>}
    {sh&&<p>영역을 누르면 빼거나 다시 넣습니다.</p>}</div>;
}

/** 보이는 defect CSV(엑셀에서 바로 열리게 BOM). 반복 스캔 비교면 잡은 스캔 열 + 각 스캔의 같은 Defect. scanOf = 스캔 칸 글(비교 = 'A Lot', 아니면 Lot). */
function csvText(its:It[],cmp:boolean,n:number,scanOf:(d:D)=>string){
  const q=(v:unknown)=>{const s=v==null?'':String(v);return /[",\r\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s;};
  const head=['스캔','Lot','Slot','ID','resultID','WaferX','WaferY','Die (맵 X, Y)','장비Col','장비Row','리뷰결과','리뷰결과이름','장비스캔분류','장비스캔분류이름','Contrast','Area_um2','Area','Width_um','Width','Length','BoxW','BoxH','Recipe','Zone','Color이미지','Gray프레임','GrayPX','GrayPY',...(cmp?['잡은스캔','잡은횟수','거리_um']:[])];
  const lines=[head.join(',')];
  for(const it of its)for(const d of cmp?it.mem:[it.rep]){const x=d.d,s=d.w.s;
    lines.push([scanOf(d),d.w.lot,d.w.slot,x.no??x.id,x.resultID,R6.fv(d.X),R6.fv(d.Y),R6.dieTxt(d.m),d.m?.col??'',d.m?.row??'',
      d.cls,clsN(s,d.cls),d.org,clsN(s,d.org),R6.fv(d.ca),R6.fv(d.area),x.area,R6.fv(d.wid),x.BlobBreadth,R6.fv(d.len),x.BoxWidth,x.BoxHeight,d.rcp,d.zn,
      d.c?R6.cleanName(d.c.c.file):'',d.g?R6.cleanName(d.g.frame.file):'',d.g?d.g.px.toFixed(1):'',d.g?d.g.py.toFixed(1):'',
      ...(cmp?[Array.from({length:n},(_,k)=>it.mask>>k&1?ab(k):'-').join(' '),it.hit,it.dist.toFixed(2)]:[])].map(q).join(','));}
  return '\ufeff'+lines.join('\r\n')+'\r\n';
}

/* ------------------------------------------------------------------ 분포 그래프(Defect 분류, Wafer Map 같이 씀, 접힘이 처음)
   막대 = 구간마다 Defect 수(이 값 범위만 뺀 다른 필터에 맞는 것), 끌기 = 값 범위 필터. val, pass = 바뀌지 않는 함수(바뀌면 매번 다시 셈). */
const NB=40;
export const dVal=(d:D,k:RKey)=>d[k];
const itVal=(it:It,k:RKey)=>it.rep[k];
export function DistPanel<T>({id,items,val,pass,spans,flt,setFlt}:{id:string;items:T[];val:(x:T,k:RKey)=>number;pass:(x:T,skip:RKey)=>boolean;
  spans:Record<RKey,[number,number]|null>;flt:Flt;setFlt:Dispatch<SetStateAction<Flt>>}){
  const [dOpen,setDOpen]=useState(false),[met,setMet]=useState<RKey>('ca'),[logY,setLogY]=useState(true);
  const hist=useMemo(()=>{const sp=spans[met];if(!dOpen||!sp)return null;const [lo,hi]=sp,w=(hi-lo)/NB,hb=new Array<number>(NB).fill(0);
    for(const x of items){if(!pass(x,met))continue;const v=val(x,met);if(!isFinite(v))continue;hb[Math.min(NB-1,Math.max(0,Math.floor((v-lo)/w)))]++;}
    return {lo,w,hb};},[dOpen,met,items,pass,val,spans]);
  const metT=RK.find(r=>r[0]===met)!;
  return <>
    <div className={'klm-flt cdc-distp'+(dOpen?'':' closed')} role="group" aria-label="분포 그래프">
      <div className="klf-head"><button type="button" className="klf-tog" aria-expanded={dOpen} aria-controls={id} onClick={()=>setDOpen(x=>!x)}>
        <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>분포 그래프</button>
        <span className="note">{flt.r[met][0]!=null||flt.r[met][1]!=null?`${metT[1]} ${flt.r[met][0]??''} ~ ${flt.r[met][1]??''} 고름`:dOpen?'':'막대를 끌어 값 범위를 고릅니다'}</span></div>
      <div className="cdc-distb" id={id} hidden={!dOpen}>
        <div className="wme-bar" role="toolbar" aria-label="분포 도구"><span className="wme"><span className="wme-seg" role="tablist" aria-label="분포 값">
          {RK.map(([k,t,u])=><button key={k} type="button" role="tab" aria-selected={met===k} className={met===k?'on':''} onClick={()=>setMet(k)}>{t}{u?` (${u})`:''}</button>)}</span></span>
          <label className="klf-chip cdc-sm"><input type="checkbox" className="klm-ck" checked={logY} onChange={e=>setLogY(e.target.checked)}/><span className="nm">log 눈금</span></label>
          <button type="button" className="wme-tb" onClick={()=>setFlt(f=>({...f,r:{...f.r,[met]:[null,null]}}))}>범위 풀기</button></div>
        <div className="wme-canvas cdc-distc">{hist?<Dist hist={hist} label={metT[1]} log={logY} range={flt.r[met]}
          onRange={(a,b)=>setFlt(f=>({...f,r:{...f.r,[met]:[a,b]}}))}/>:<p className="hint" style={{margin:10}}>{metT[1]} 값이 없습니다.</p>}</div>
      </div>
    </div>
  </>;
}

/* ------------------------------------------------------------------ 분포 그래프(막대 = 구간 개수, 끌기 = 범위, 두 번 누르기 = 풀기) */
function Dist({hist,label,log,range,onRange}:{hist:{lo:number;w:number;hb:number[]};label:string;log:boolean;range:[number|null,number|null];onRange:(a:number|null,b:number|null)=>void}){
  const box=useRef<HTMLDivElement>(null),[W,setW]=useState(0),[tip,setTip]=useState<{x:number;y:number;t:string}|null>(null);
  const drag=useRef<{v:number;x:number}|null>(null),[br,setBr]=useState<[number,number]|null>(null);
  useEffect(()=>{const el=box.current;if(!el)return;const ro=new ResizeObserver(()=>setW(el.clientWidth));ro.observe(el);return()=>ro.disconnect();},[]);
  const H=260,pl=56,pr=16,pt=14,pb=34,iw=Math.max(1,W-pl-pr),ih=H-pt-pb,n=hist.hb.length,span=hist.w*n,mx=Math.max(1,...hist.hb);
  const Y=(v:number)=>log?(v>0?Math.log10(v+1)/Math.log10(mx+1):0):v/mx,bw=iw/n,xv=(v:number)=>pl+(v-hist.lo)/span*iw;
  const rnd=(v:number)=>+v.toPrecision(4);
  // 끌어 고른 범위 = 4자리, 아래 끝은 내림, 위 끝은 올림(반올림하면 맨 끝 값의 Defect 가 빠짐)
  const r4=(v:number,up:boolean)=>{if(!v||!isFinite(v))return v;const e=Math.pow(10,Math.floor(Math.log10(Math.abs(v)))-3);return +((up?Math.ceil(v/e):Math.floor(v/e))*e).toPrecision(4);};
  const val=(e:React.PointerEvent)=>{const r=e.currentTarget.getBoundingClientRect(),x=(e.clientX-r.left)*W/r.width;return Math.max(hist.lo,Math.min(hist.lo+span,hist.lo+(x-pl)/iw*span));};
  const [a,b]=br??range;
  // 눈금 = 정수 개수, 겹치면 한 번만(개수가 적을 때 1, 1, 0, 0 이 되지 않게), 자리 = 그 값의 실제 높이
  const grid=[...new Set(Array.from({length:5},(_,t)=>log?Math.round(Math.pow(10,Math.log10(mx+1)*t/4)-1):Math.round(mx*t/4)))].map(v=>({y:pt+ih-Y(v)*ih,v}));
  return <div className="cdc-dist" ref={box}>{W>0&&<svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${label} 분포`}
    onPointerDown={e=>{if(e.button)return;drag.current={v:val(e),x:e.clientX};e.currentTarget.setPointerCapture(e.pointerId);}}
    onPointerMove={e=>{const v=val(e),dg=drag.current;
      if(dg){if(Math.abs(e.clientX-dg.x)>3){const p=[dg.v,v].sort((x,y)=>x-y);setBr([r4(p[0],false),r4(p[1],true)]);}return;}
      const k=Math.min(n-1,Math.max(0,Math.floor((v-hist.lo)/hist.w))),r=e.currentTarget.getBoundingClientRect();
      setTip({x:Math.min(W-220,e.clientX-r.left+12),y:e.clientY-r.top-30,t:`${label} ${rnd(hist.lo+k*hist.w)} ~ ${rnd(hist.lo+(k+1)*hist.w)}: ${hist.hb[k].toLocaleString('ko-KR')}개`});}}
    onPointerUp={()=>{drag.current=null;if(br){onRange(br[0],br[1]);setBr(null);}}} onPointerLeave={()=>setTip(null)} onDoubleClick={()=>onRange(null,null)}>
    {grid.map(({y,v},t)=><g key={t}><line x1={pl} x2={W-pr} y1={y} y2={y} style={{stroke:'var(--line)'}}/><text x={pl-8} y={y+4} textAnchor="end" style={{fontSize:11,fill:'var(--text-3)'}}>{v.toLocaleString('ko-KR')}</text></g>)}
    {hist.hb.map((c,k)=>{const v0=hist.lo+k*hist.w,v1=v0+hist.w,inr=(a==null||v1>a)&&(b==null||v0<b),h=Math.max(c?1.5:0,Y(c)*ih);
      return <rect key={k} x={pl+k*bw+1} y={pt+ih-h} width={Math.max(1,bw-2)} height={h} rx={2} style={{fill:inr?'var(--brand)':'var(--grey-300)'}}/>;})}
    {Array.from({length:7},(_,t)=>{const v=hist.lo+span*t/6;return <text key={t} x={xv(v)} y={H-12} textAnchor="middle" style={{fontSize:11,fill:'var(--text-3)'}}>{rnd(v)}</text>;})}
    {(a!=null||b!=null)&&<>{(()=>{const x0=a==null?pl:xv(a),x1=b==null?W-pr:xv(b);return <rect x={x0} y={pt} width={Math.max(0,x1-x0)} height={ih} style={{fill:'var(--brand)',opacity:.06,pointerEvents:'none'}}/>;})()}
      {a!=null&&<><line x1={xv(a)} x2={xv(a)} y1={pt} y2={pt+ih} style={{stroke:'var(--brand)',strokeWidth:2}}/><text x={xv(a)+4} y={pt+12} style={{fontSize:11,fontWeight:700,fill:'var(--brand)'}}>{a}</text></>}
      {b!=null&&<><line x1={xv(b)} x2={xv(b)} y1={pt} y2={pt+ih} style={{stroke:'var(--brand)',strokeWidth:2}}/><text x={xv(b)-4} y={pt+12} textAnchor="end" style={{fontSize:11,fontWeight:700,fill:'var(--brand)'}}>{b}</text></>}</>}
    <line x1={pl} x2={W-pr} y1={pt+ih} y2={pt+ih} style={{stroke:'var(--line-strong)'}}/>
  </svg>}{tip&&!br&&<div className="cdc-tip" style={{left:tip.x,top:tip.y}}>{tip.t}</div>}</div>;
}
