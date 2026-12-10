import {useEffect,useMemo,useRef,useState} from 'react';
import type {ReactNode} from 'react';
import {createPortal} from 'react-dom';
import {desktop,defectPick,defectRoot,fsWalk,fsFile,fsList,fsLazy} from './desktop';
import {LoadE,HelpQ,lotTiles,useThrottle} from './DefectParts';
import type {Load,LotCnt} from './DefectParts';
import type {FsRoot,LazyFile} from './desktop';
import {notify,fail} from './ui';
import {openPath} from './OpenPath';
import {MACH_PAL} from './batchData';
import {Range,SearchIcon} from './KlaWaferMap';
import {toW,grayBmp,cropCanvas,cropRaw,frameCanvas,fileOf,clsN,RK,F0,PH,PHS,ROW_H,fmt,DistPanel,dVal} from './CamtekWaferMap';
import {CamtekPhotoWin} from './CamtekPhotoWin';
import type {CpItem} from './CamtekPhotoWin';
import type {W,D,Flt,RKey,Ph} from './CamtekWaferMap';
import * as R6 from 'virtual:rev6core';
import type {XlPic} from 'virtual:rev6core';
import './klawafermap.css';
import './camtekwafermap.css';
import './camtekdefectclass.css';

/* CAMTEK › Defect 분석 › Defect 분류 = 새 화면(2026-12-03, 소유자 "Defect 분류도 camtek_wafermap_design 브랜치에", 뼈대).
   시안 = docs/design/Camtek_Defect분류_시안_v2.html. 틀, 클래스 = KLA › Wafer Map, Defect Map(CamtekWaferMap.tsx) 그대로 + cdc-*(camtekdefectclass.css).
   계산 = rev6 HTML 함수(virtual:rev6core) + Defect Map 의 toW(같은 Color/Gray 연결, Gray 위치, µm 값). 원본은 읽기만(defect_fs 읽기 전용 통로, 고른 폴더 안만).
   한 화면: 위 = Lot 목록 | Defect 리스트 [리스트 | 사진 격자] | 사진 정보, 그 아래 = 분포 그래프(접힘) → 필터 → 최종 목록.
   저장 = 로컬 결과 폴더 CAMTEK Defect분류\ 에 최종 목록 엑셀(rev6 5-3 과 같은 열, 사진이 칸 안) + 사진 zip(엔진 cdc_save, 덮어쓰기 없음).
   옛 rev6 화면은 소유자 확인 뒤 지움 — 그때까지 DefectAnalysis 의 [이전 화면 (rev6)]. */

/* eslint-disable @typescript-eslint/no-explicit-any */
type Fold={root:FsRoot;k:number;errs:string[]};
type Lot={key:string;name:string;k:number;ws:W[];n:number};
type Viewer={title:string;sub:string;body:ReactNode};
type Sort={k:''|RKey;dir:1|-1};
type PK='c'|'g'|'f'|'go'|'fo';
type Pics={err:string[]}&Partial<Record<PK,XlPic|null>>;
const ST:Record<Ph,'ok'|'color'|'gray'|'none'>={cg:'ok',c:'color',g:'gray',x:'none'};
const PAGE=24,CHUNK=2_250_000;   // CHUNK = 한 번에 엔진에 보내는 바이트(base64 3 MB, 4 MB IPC 안)
const stamp=()=>{const d=new Date(),z=(n:number)=>String(n).padStart(2,'0');return `${d.getFullYear()}${z(d.getMonth()+1)}${z(d.getDate())}_${z(d.getHours())}${z(d.getMinutes())}${z(d.getSeconds())}`;};
const b64=(u:Uint8Array)=>{let s='';for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode(...u.subarray(i,i+0x8000));return btoa(s);};
const clsTxt=(s:any,c:number)=>clsN(s,c)||`#${c}`;
type Bmps=Map<string,Promise<ImageBitmap|null>>;
const dropBmps=(m:Bmps)=>{for(const p of m.values())void p.then(b=>b?.close());m.clear();};

/** 원본 사진 바이트 그대로(JPEG, PNG), 그 밖의 형식만 같은 픽셀 PNG — rev6 xlOrig 와 같음. */
export async function origPic(f:Blob):Promise<XlPic>{
  const data=new Uint8Array(await f.arrayBuffer()),bm=await createImageBitmap(f),w=bm.width,h=bm.height;
  const ext=data[0]===0xff&&data[1]===0xd8?'jpeg':data[0]===0x89&&data[1]===0x50&&data[2]===0x4e&&data[3]===0x47?'png':'';
  if(ext){bm.close();return {data,w,h,ext,orig:true};}
  const cv=document.createElement('canvas');cv.width=w;cv.height=h;cv.getContext('2d')!.drawImage(bm,0,0);bm.close();
  return {...await R6.cropPng(cv),orig:true};
}
/** 한 Defect 의 엑셀 사진(rev6 xlPhotos 와 같은 크기): Color, Gray Crop(Defect 박스), Gray 프레임(+ 노란 Crop 범위), 원본이면 Color 원본 + 흑백 원본 2장. */
async function xlPhotos(d:D,orig:boolean,gc:Bmps):Promise<Pics>{
  const o:Pics={err:[]},cf=d.c&&fileOf(d.w.s,d.c.c.file);
  if(cf){try{const f=await cf.getFile();if(orig)o.c=await origPic(f);else{const b=await createImageBitmap(f);o.c=await R6.xlJpeg(b,960,720);b.close();}}
    catch{o.err.push(`Color 파일 못 읽음: ${R6.cleanName(d.c.c.file)}`);}}
  else o.err.push(R6.colorWhy(d.d,d.w.s,R6.CTOL)||'Color 사진 없음');
  if(d.g){const b=await grayBmp(d,gc);
    if(b){o.g=await R6.xlJpeg(cropCanvas(b,d),960,720);o.f=await R6.xlJpeg(frameCanvas(b,d),1800,600);
      if(orig){o.go=await R6.cropPng(cropRaw(b,d).raw);const gf=fileOf(d.w.s,d.g.frame.file);try{o.fo=gf?await origPic(await gf.getFile()):null;}catch{o.fo=null;}}}
    else o.err.push(`Gray 파일 못 읽음: ${R6.cleanName(d.g.frame.file)}`);}
  else o.err.push(`Gray: ${d.w.s.geo?R6.geoWhy(d.w.s.geo):'위치 없음'}`);
  return o;
}
/** 화면이 만든 파일을 조각으로 엔진에 보냄(처음 = 새 이름, 다음 = 덧붙임). cdc_save = CAMTEK Defect분류\, cwm_save = CAMTEK WaferMap\. */
export async function sendFile(name:string,kind:'xlsx'|'zip',blob:Blob,method:'cdc_save'|'cwm_save'='cdc_save'){
  const u=new Uint8Array(await blob.arrayBuffer());let r:{stem:string;path:string;folder:string}|null=null;
  for(let i=0;i<u.length||!r;i+=CHUNK)
    r=(await desktop.request(method,{name:r?r.stem:name,kind,data:b64(u.subarray(i,i+CHUNK)),append:!!r}).promise).camtekmap as {stem:string;path:string;folder:string};
  return r;
}

/** 사진 파일의 전체 경로(고른 폴더 + 상대 경로). */
function fullPath(d:D,name:string,root:FsRoot|undefined){if(!name)return '';const ents=d.w.s.ents as {path:string}[]|undefined,lo=R6.lower(name);
  const e=ents?.find(x=>R6.lower(x.path.slice(x.path.lastIndexOf('/')+1))===lo);if(!e||!root)return name;
  const sep=root.path.includes('\\')?'\\':'/';return root.path.replace(/[\\/]+$/,'')+sep+e.path.split('/').slice(1).join(sep);}
/** rev6 xlRow0 과 같은 값(열 제목으로 짝지음 — 열 차례는 rev6 XL_COLS, Para colorgray.FINAL_COLS 와 같음). 흑백 GL, ROI 값은 GL 측정을 만든 뒤. */
function xlRow(cols:[string,number,string?][],d:D,o:Pics,no:number,root:FsRoot|undefined){
  const s=d.w.s,x=d.d,cn=d.c?R6.cleanName(d.c.c.file):'',gn=d.g?R6.cleanName(d.g.frame.file):'',n=(v:number)=>Number.isFinite(v)?+v.toFixed(3):'',v=R6.rvInfo(x);
  const V:Record<string,unknown>={'5-1 #':no,Lot:d.w.lot,Slot:d.w.slot,ID:x.no??x.id,'장비 스캔 분류':clsTxt(s,d.org),'리뷰 결과':clsTxt(s,d.cls),Recipe:d.rcp,'Contrast(실제)':n(d.ca),
    '상태':R6.ST5[ST[d.ph]],'Area µm²':n(d.area),Width:n(x.BlobBreadth),Length:n(x.BlobLength),'Box W×H':`${(+x.BoxWidth).toFixed(1)}×${(+x.BoxHeight).toFixed(1)}`,'Wafer X':n(d.X),'Wafer Y':n(d.Y),
    'Die (장비 Col, Row)':d.m?.col!=null?`${d.m.col}, ${d.m.row}`:'-','Die (맵 X, Y)':d.m?.x!=null?`${d.m.x}, ${d.m.y}`:'-',
    'Color 파일':cn,'Color 전체 경로':fullPath(d,cn,root),'Gray 파일':gn,'Gray 전체 경로':fullPath(d,gn,root),'사진 없음 이유':o.err.join(', '),'Lot 경로':s.lotPath||'',
    Zone:R6.rawNum(v.zoneNo),Region:v.region,'판정 비트':R6.rawNum(v.typeNo),'분류 코드':R6.rawNum(v.clsNo),'Zone 이름':v.zoneName,'판정 종류':v.typeName};
  return cols.map(([t,,k])=>k?(o[k as PK]?null:k==='go'||k==='fo'?'(원본 없음)':k==='c'?'(Color 사진 없음)':'(Gray 사진 없음)'):V[t]??'');
}
/** ☑ Defect([defect, 줄 번호]) → 엑셀(rev6 5-3 과 같은 열, 사진이 칸 안) 또는 사진 zip. Defect 분류, Defect Map 이 같이 씀. null = 멈춤(저장 안 함). */
export async function makeFile(kind:'xlsx'|'zip',L:[D,number][],orig:boolean,rootOf:(d:D)=>FsRoot|undefined,halt:{current:boolean},tick:(k:number)=>void):Promise<{blob:Blob;what:string}|null>{
  const gc:Bmps=new Map();
  try{
    let blob:Blob,what:string;
    if(kind==='xlsx'){const cols=R6.xlCols(orig),rows:unknown[][]=[],pics:(XlPic&{row:number;col:number})[]=[];
      for(const [d,no] of L){if(halt.current)break;const o=await xlPhotos(d,orig,gc);if(gc.size>4)dropBmps(gc);
        const ri=rows.length+1;rows.push(xlRow(cols,d,o,no,rootOf(d)));cols.forEach(([,,k],ci)=>{const p=k&&o[k as PK];if(p)pics.push({row:ri,col:ci,...p});});tick(rows.length);}
      if(halt.current){notify('멈췄습니다. 저장하지 않았습니다.','info');return null;}
      blob=R6.xlsxBlob('최종 목록',cols,rows,pics);what=`Defect ${fmt(rows.length)}개, 사진 ${fmt(pics.length)}장`;
    }else{
      // rev6 c5SaveZip 과 같은 모양: color/, gray/ = 원본 파일 그대로(같은 원본은 한 번), gray crop/ = 흑백 원본을 Crop 범위로 자른 PNG(Defect 마다, 이름 겹치면 _2)
      const files:[string,Uint8Array][]=[],seen=new Set<string>(),names=new Set<string>(),cnt={c:0,g:0,k:0};let k=0;
      const put=(dir:string,nm:string,key:string|null,data:Uint8Array)=>{if(key){if(seen.has(dir+'\0'+key))return false;seen.add(dir+'\0'+key);}
        const dot=nm.lastIndexOf('.'),st=dot>0?nm.slice(0,dot):nm,ext=dot>0?nm.slice(dot):'';let p=dir+nm,i=2;
        while(names.has(p.toLowerCase()))p=`${dir}${st}_${i++}${ext}`;names.add(p.toLowerCase());files.push([p,data]);return true;};
      for(const [d] of L){if(halt.current)break;const s=d.w.s;
        const cf=d.c&&fileOf(s,d.c.c.file);if(cf){try{const cn=R6.cleanName(d.c.c.file);if(put('color/',cn,s.id+'|'+cn,new Uint8Array(await (await cf.getFile()).arrayBuffer())))cnt.c++;}catch{/* 못 읽은 원본 = 빼고 계속 */}}
        if(d.g){const gn=R6.cleanName(d.g.frame.file),gf=fileOf(s,d.g.frame.file);
          if(gf&&!seen.has('gray/\0'+s.id+'|'+gn)){try{if(put('gray/',gn,s.id+'|'+gn,new Uint8Array(await (await gf.getFile()).arrayBuffer())))cnt.g++;}catch{/* 위와 같음 */}}
          const b=await grayBmp(d,gc);if(b){put('gray crop/',gn+'.png',null,(await R6.cropPng(cropRaw(b,d).raw)).data);cnt.k++;}if(gc.size>4)dropBmps(gc);}
        tick(++k);}
      if(halt.current){notify('멈췄습니다. 저장하지 않았습니다.','info');return null;}
      if(!files.length){notify('☑ Defect 에 읽을 수 있는 사진이 없습니다.','error');return null;}
      blob=R6.zipStore(files,'application/zip');what=`color ${fmt(cnt.c)}, gray ${fmt(cnt.g)}, gray crop ${fmt(cnt.k)}장`;
    }
    return {blob,what};
  }finally{dropBmps(gc);}
}

/* ------------------------------------------------------------------ 읽기(① 폴더 읽기, ③ 사진 연결) */
type Lst={dirs:string[];files:[string,number,number][]};
type Ent={path:string;file:LazyFile};
type Slot={rel:string;flt:LazyFile};
/** Slot 하나의 읽기 자리: rel = 고른 폴더 안 상대 경로, light = ① 에서 읽은 작은 파일(③ 에서도 먼저 — 두 번 같은 값), lists = ① 에서 나열한 폴더, nested = 이 Slot 아래 다른 Slot. */
type Src={R:FsRoot;rel:string;light:Ent[];lists:Map<string,Lst>;nested:string[]};
const CI='ColorImageGrabingInfo.ini',IMG=/\.(jpe?g|png|bmp)$/i;
/** ① 에서 읽는 작은 파일 = rev6 buildScan 이 읽는 것 중 매칭 파일(Color, Gray 목록, 변환), s_FrameData, 사진을 뺀 것. 나머지는 ③ 사진 연결 때. */
const LIGHT=['Surface.flt.md','ProductInfo.ini','RecipesInfo.ini','Wafer2Table.ini','s_DieLocation.dat','s_DieLocation.dat.md','WaferInfo.ini','Params_WaferInfo.ini','Zones.ini','EquipmentClassifications.ini','ManReClassify.ini'];
const join=(a:string,b:string)=>a?a+'/'+b:b;
const upOf=(rel:string)=>{const o:string[]=[];for(let p=rel;p;){p=p.includes('/')?p.slice(0,p.lastIndexOf('/')):'';o.push(p);}return o;};   // 위쪽 폴더, 가까운 것부터 고른 폴더('')까지
const inList=(L:Lst|undefined,n:string)=>L?.files.find(f=>f[0].toLowerCase()===n.toLowerCase());
/** ① Slot 찾기 = rev6 walkFast 와 같은 규칙: 폴더마다 이름으로 Surface.flt, 매칭 파일을 묻고 둘 다 있으면 Slot(안을 나열하지 않음 — 사진 수천 장이어도 빠름),
    아니면 나열해 아래로(7단계까지, 나열 오류는 1초, 3초 뒤 다시). 4개씩 동시에. */
async function findSlots(R:FsRoot,stop:{current:boolean},prog:(dirs:number,slot:string|null)=>void){
  const q:[string,number][]=[['',0]],slots:Slot[]=[],lists=new Map<string,Lst>(),errs:string[]=[];let dirs=0,active=0;
  const visit=async(rel:string,depth:number)=>{dirs++;prog(dirs,null);
    const flt=await fsFile(R,join(rel,'Surface.flt'));
    if(flt){slots.push({rel,flt});prog(dirs,rel);if(await fsFile(R,join(rel,CI)))return;}
    if(depth>=7)return;
    let L:Lst|null=null;for(let k=0;!L&&!stop.current;k++){try{L=await fsList(R,rel);}catch(e){if(k>=2)throw e;await new Promise(z=>setTimeout(z,k?3000:1000));}}
    if(!L)return;lists.set(rel,L);const f2=inList(L,'Surface.flt');
    if(!flt&&f2){slots.push({rel,flt:fsLazy(R,join(rel,f2[0]),f2[1],f2[2])});prog(dirs,rel);}
    if((flt||f2)&&inList(L,CI))return;   // 매칭 파일이 목록에는 있음 → 이 폴더가 Slot, 아래는 안 봄
    for(const d of L.dirs)q.push([join(rel,d),depth+1]);};
  await new Promise<void>(res=>{const next=()=>{
      while(!stop.current&&active<4&&q.length){const [rel,d]=q.shift()!;active++;visit(rel,d).catch(e=>errs.push(`${rel||R.name}: ${(e as Error).message}`)).then(()=>{active--;next();});}
      if(!active&&(!q.length||stop.current))res();};next();});
  slots.sort((a,b)=>R6.natCmp(a.rel,b.rel));return {slots,lists,errs,dirs};
}
/** Slot 하나의 작은 파일: Slot 안(나열했으면 그 목록, 아니면 이름으로 묻기) → Surface.flt.md 만 Slot 하위 폴더(4단계, rev6 findLikeStep1) → 위쪽 폴더(① 에서 나열해 둠, 가까운 것부터). */
async function lightOf(R:FsRoot,sl:Slot,lists:Map<string,Lst>):Promise<Ent[]>{
  const ent=(r:string,f:LazyFile):Ent=>({path:R.name+'/'+r,file:f}),fromList=(d:string,n:string)=>{const f=inList(lists.get(d),n);return f?ent(join(d,f[0]),fsLazy(R,join(d,f[0]),f[1],f[2])):null;};
  const list=async(d:string)=>{let L=lists.get(d);if(!L){try{L=await fsList(R,d);}catch{return null;}lists.set(d,L);}return L;};
  const sub=async(d:string,n:string,depth:number):Promise<Ent|null>=>{if(depth>=4)return null;for(const c of (await list(d))?.dirs||[]){const r=join(d,c);
      if(!lists.has(r)){const f=await fsFile(R,join(r,n));if(f)return ent(join(r,n),f);}else{const e=fromList(r,n);if(e)return e;}
      const e=await sub(r,n,depth+1);if(e)return e;}return null;};
  const got=await Promise.all(LIGHT.map(async n=>{
    let e=lists.has(sl.rel)?fromList(sl.rel,n):await fsFile(R,join(sl.rel,n)).then(f=>f&&ent(join(sl.rel,n),f));
    if(!e&&n==='Surface.flt.md')e=await sub(sl.rel,n,0);
    for(const u of upOf(sl.rel)){if(e)break;e=fromList(u,n);}
    return e;}));
  return [ent(join(sl.rel,'Surface.flt'),sl.flt),...got.filter((e):e is Ent=>!!e)];
}
/** ③ 사진 연결 = Slot 하나를 다 읽음: 그 Slot 폴더 아래 파일 목록(사진 이름 = 실제 있는지 확인) + 매칭 파일 + 위쪽 폴더 파일(사진 빼고) → rev6 buildScan → 같은 Defect 줄에 Color, Gray, 사진 O/X.
    D 는 그대로 두고 값만 바꿈(고른 줄, ☑ 이 그대로). 돌려줌 = 경고. */
async function linkOne(w:W):Promise<string[]>{
  const s=w.s,src:Src=s.src,{R,rel}=src;
  const Wk=await fsWalk(R,rel),own=Wk.entries.filter(e=>!src.nested.some(n=>e.path.startsWith(R.name+'/'+n+'/')));
  // 위쪽 폴더 = 가까운 것부터(같은 이름이 여러 곳이면 가까운 것, rev6 이전 화면 5-1 과 같음)
  const up=upOf(rel).flatMap(u=>(src.lists.get(u)?.files||[]).filter(f=>!IMG.test(f[0])).map(f=>({path:R.name+'/'+join(u,f[0]),file:fsLazy(R,join(u,f[0]),f[1],f[2])})));
  const ents=[...src.light,...own,...up],s2=await R6.buildScan(s.name,ents);
  if(s2.errors.length)throw new Error(s2.errors.join(', '));
  Object.assign(s2,{id:s.id,seq:s.seq,lotPath:s.lotPath,lotName:s.lotName,slotName:s.slotName,slot:s.slot,step:s.step,contrast:s.contrast,tool:s.tool,src,ents});
  const w2=toW(s2,w.scan);
  if(w2.D.length===w.D.length)w2.D.forEach((n,i)=>Object.assign(w.D[i],n,{w}));else w.D=w2.D.map(n=>Object.assign(n,{w}));
  w.s=s2;w.ph=w2.ph;w.ln=true;
  return [...s2.warns,...(Wk.truncated?['파일이 너무 많아 일부만 받았습니다']:[])];
}

/* ------------------------------------------------------------------ 화면 */
const parentOf=(rel:string)=>rel.includes('/')?rel.slice(0,rel.lastIndexOf('/')):'';
export function CamtekDefectClass(){
  const [folds,setFolds]=useState<Fold[]>([]),fr=useRef(folds),wsRef=useRef<W[]>([]),[ver,setVer]=useState(0);fr.current=folds;
  const [ld,setLd]=useState<Load|null>(null),job=useRef<()=>Load|null>(()=>null),stop=useRef(false),[pathIn,setPathIn]=useState('');
  const flush=useThrottle(()=>{setLd(job.current());setVer(v=>v+1);setFolds(x=>[...x]);});
  /** ① 폴더 하나 더하기: Slot 찾기(이름으로 묻기) → Slot 마다 Surface.flt + 작은 정보 파일만(4개씩). 읽히는 대로 화면에 더함. 사진은 ③ 에서. */
  async function addRoot(root:FsRoot){
    if(folds.some(f=>f.root.path.toLowerCase()===root.path.toLowerCase()))return notify('이미 고른 폴더입니다.','info');
    stop.current=false;const t0=performance.now(),P={read:false,dirs:0,found:0,done:0,n:0,nd:0,lots:new Map<string,LotCnt>(),news:t0};
    const lotOf=(rel:string)=>{const k=parentOf(rel);let c=P.lots.get(k);if(!c)P.lots.set(k,c={name:k?k.slice(k.lastIndexOf('/')+1):root.name,n:0,read:0});return c;};
    job.current=()=>({title:'폴더 읽는 중',det:P.read?`Slot ${fmt(P.done)} / ${fmt(P.n)}, Defect ${fmt(P.nd)}개`:`폴더 ${fmt(P.dirs)}개 확인, Slot ${fmt(P.found)}개 찾음`,
      pct:P.read?P.done/Math.max(1,P.n)*100:null,tiles:lotTiles(P.lots,!P.read),t0,news:P.news});
    setLd(job.current());setPathIn(root.path);
    const f:Fold={root,k:folds.length,errs:[]};setFolds(x=>[...x,f]);let any=false;
    try{
      const {slots,lists,errs}=await findSlots(root,stop,(d,rel)=>{P.dirs=d;if(rel!=null){P.found++;lotOf(rel).n++;}P.news=performance.now();flush();});f.errs.push(...errs);
      const {units}=R6.planUnits(slots.map(sl=>({path:root.name+'/'+join(sl.rel,'Surface.flt'),file:null}))),byRel=new Map(slots.map(sl=>[sl.rel,sl]));
      Object.assign(P,{read:true,n:units.length,done:0});flush(true);
      const known=new Map<string,any>();let i=0;
      const one=async()=>{while(i<units.length&&!stop.current){const u=units[i++],rel=u.dir.slice(root.name.length+1).replace(/\/$/,''),sl=byRel.get(rel)!;
        try{const light=await lightOf(root,sl,lists),s=await R6.buildScan(u.dir.replace(/\/$/,'')||root.name,light);R6.applyUnit(s,u,known);
          s.ents=light;s.src={R:root,rel,light,lists,nested:slots.filter(o=>o.rel!==rel&&o.rel.startsWith(rel?rel+'/':'')).map(o=>o.rel)} satisfies Src;
          for(const e of s.errors)f.errs.push(`${s.slotName}: ${e}`);   // 경고(매칭 파일 없음 등)는 사진 불러오기 때 — 그때 다 읽음
          if(!s.errors.length){const w=toW(s,f.k);w.ln=false;wsRef.current.push(w);P.nd+=w.D.length;any=true;}}
        catch(e){f.errs.push(`${u.dir}: ${(e as Error).message}`);}
        P.done++;lotOf(rel).read++;P.news=performance.now();flush();}};
      await Promise.all(Array.from({length:Math.min(4,units.length)},one));   // rev6 5-1 과 같은 4개씩
      if(!any){setFolds(x=>x.filter(y=>y!==f));
        notify(stop.current?'멈췄습니다.':'이 폴더에서 스캔 결과를 찾지 못했습니다. Lot 폴더나 그 위 폴더를 고르세요.',stop.current?'info':'error');}
      else if(stop.current)f.errs.unshift('읽기를 멈췄습니다. 그때까지 읽은 Slot 만 보입니다.');
    }catch(e){if(!any)setFolds(x=>x.filter(y=>y!==f));fail(e);}finally{job.current=()=>null;flush(true);}
  }
  const pickAdd=async()=>{let R:FsRoot|null;try{R=await defectPick();}catch(e){fail(e);return;}if(R)await addRoot(R);};
  const typedAdd=async()=>{const t=pathIn.trim();if(!t)return;let R:FsRoot|null;try{R=await defectRoot(t);}catch(e){fail(e);return;}
    if(!R)return notify('폴더를 찾지 못했습니다. 경로를 확인하세요.','error');await addRoot(R);};
  /** ③ 사진 불러오기: 고른 Slot 들(4개씩, 같은 Slot 을 두 번 읽지 않음). bar = 읽는 중 표시 + 멈춤([📷 사진 불러오기], 저장 전), 아니면 줄 하나(그 Slot 만, 조용히). true = 모두 불러옴. */
  const inflight=useRef(new Map<W,Promise<void>>());
  const linkW=(w:W)=>{let p=inflight.current.get(w);
    if(!p){const errs=fr.current[w.scan]?.errs??[];
      p=linkOne(w).then(ws=>{for(const e of ws)errs.push(`${w.slot}: ${e}`);},e=>{errs.push(`${w.slot}: 사진을 불러오지 못함, ${(e as Error).message}`);}).finally(()=>inflight.current.delete(w));
      inflight.current.set(w,p);}
    return p;};
  async function link(ws:W[],bar:boolean){
    ws=ws.filter(w=>!w.ln);if(!ws.length)return true;
    const t0=performance.now(),P={done:0,ph:0,news:t0,st:new Map<W,''|'now'|'done'>()};let i=0;
    if(bar){stop.current=false;
      job.current=()=>({title:'사진 불러오는 중',det:`Slot ${fmt(P.done)} / ${fmt(ws.length)}, 사진 ${fmt(P.ph)}장 확인`,pct:P.done/ws.length*100,t0,news:P.news,
        tiles:ws.map(w=>{const st=P.st.get(w)??'';return {key:String(w.s.id),name:`${w.lot} ${w.slot}`,sub:st==='done'?'사진 확인':st==='now'?'찾는 중':'대기',pct:-1,st};})});
      setLd(job.current());}
    const one=async()=>{while(i<ws.length&&!(bar&&stop.current)){const w=ws[i++];P.st.set(w,'now');if(bar)flush();await linkW(w);
      P.st.set(w,'done');P.done++;for(const d of w.D)P.ph+=(d.c?1:0)+(d.g?1:0);P.news=performance.now();if(bar)flush();}};
    try{await Promise.all(Array.from({length:Math.min(4,ws.length)},one));}
    finally{if(bar){job.current=()=>null;flush(true);}else setVer(v=>v+1);}
    return ws.every(w=>w.ln);
  }
  const ws=useMemo(()=>wsRef.current.slice(),[ver]); // eslint-disable-line react-hooks/exhaustive-deps
  const prog=ld&&<LoadE ld={ld} onStop={()=>{stop.current=true;}}/>;
  return <section className="panel wm-panel cdc">
    {!ws.length?<>
      <div className="section-heading"><div><span className="step">CAMTEK</span><h2>Defect 분류<HelpQ k="cdc"/></h2></div><span className="count">원본 읽기 전용</span></div>
      <p className="hint">스캔 결과 폴더를 고르세요. Lot 폴더나 그 위 폴더 모두 가능합니다. 자세한 사용법은 제목 옆 [?] 참고하세요.</p>
      <div className="wme-pickrow">
        <label className="field">폴더 경로<input aria-label="폴더 경로" value={pathIn} disabled={!!ld} placeholder="경로를 붙여 넣거나 [📁 폴더 고르기]"
          onChange={e=>setPathIn(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();void typedAdd();}}}/></label>
        <button type="button" disabled={!!ld||!pathIn.trim()} onClick={()=>void typedAdd()}>읽기</button>
        <button type="button" className="primary" disabled={!!ld} onClick={()=>void pickAdd()}>{ld?'읽는 중…':'📁 폴더 고르기'}</button>
      </div>
      {prog}
    </>:<Result ws={ws} folds={folds} prog={prog} busy={!!ld} onLink={link} addBtn={<button type="button" className="wme-tb" disabled={!!ld} onClick={()=>void pickAdd()}>＋ 폴더 추가</button>}
      onRestart={()=>{if(ld)return;wsRef.current=[];setFolds([]);setPathIn('');setVer(v=>v+1);}}/>}
  </section>;
}

function Result({ws,folds,prog,busy,onLink,addBtn,onRestart}:{ws:W[];folds:Fold[];prog:ReactNode;busy:boolean;onLink:(ws:W[],bar:boolean)=>Promise<boolean>;addBtn:ReactNode;onRestart:()=>void}){
  /* ---------------- Lot(폴더마다, Lot 경로가 같으면 같은 Lot) */
  const lots=useMemo(()=>{const m=new Map<string,Lot>();
    for(const w of ws){const key=w.scan+'|'+(w.s.lotPath||w.lot);let L=m.get(key);if(!L)m.set(key,L={key,name:w.lot,k:w.scan,ws:[],n:0});L.ws.push(w);L.n+=w.D.length;}
    const out=[...m.values()];for(const L of out)L.ws.sort((a,b)=>R6.natCmp(a.slot,b.slot));
    return out.sort((a,b)=>a.k-b.k||R6.natCmp(a.name,b.name));},[ws]);
  const [lotOff,setLotOff]=useState<Set<string>>(()=>new Set()),[lotQ,setLotQ]=useState(''),[lotSort,setLotSort]=useState<'n'|'m'>('n');
  const onWs=useMemo(()=>lots.filter(L=>!lotOff.has(L.key)).flatMap(L=>L.ws),[lots,lotOff]);
  const all=useMemo(()=>onWs.flatMap(w=>w.D),[onWs]);

  /* ---------------- 필터, 검색 */
  const [flt,setFlt]=useState<Flt>(F0),[fOpen,setFOpen]=useState(true);
  const [qIn,setQIn]=useState(''),[q,setQ]=useState(''),qT=useRef(0);
  const words=useMemo(()=>q.trim().toLowerCase().split(/\s+/).filter(Boolean),[q]);
  /** skip = 분포 그래프가 보는 값(그 값 범위는 빼고 센다). */
  const passBut=useMemo(()=>(d:D,skip:RKey|null)=>(!words.length||words.every(t=>d.hay.includes(t)))
    &&RK.every(([k])=>k===skip||R6.inR(d[k],flt.r[k][0],flt.r[k][1]))&&(d.w.ln?!flt.ph.has(d.ph):!flt.ph.size)&&!flt.cls.has(d.cls)&&!flt.org.has(d.org)&&!flt.rcp.has(d.rcp)&&!flt.zn.has(d.zn),[words,flt]);
  const shown=useMemo(()=>all.filter(d=>passBut(d,null)),[all,passBut]);
  const [sort,setSort]=useState<Sort>({k:'ca',dir:-1});
  const dl=useMemo(()=>{const k=sort.k;if(!k)return shown;const dir=sort.dir;
    return [...shown].sort((a,b)=>{const x=a[k],y=b[k];return (Number.isNaN(x)?1:0)-(Number.isNaN(y)?1:0)||((x-y)*dir)||0;});},[shown,sort]);
  const spans=useMemo(()=>{const o={} as Record<RKey,[number,number]|null>;
    for(const [k] of RK){let lo=Infinity,hi=-Infinity;for(const d of all){const v=d[k];if(!isFinite(v))continue;if(v<lo)lo=v;if(v>hi)hi=v;}o[k]=lo<hi?[lo,hi]:null;}return o;},[all]);
  const chipN=useMemo(()=>{const c={un:0,ph:{} as Record<string,number>,cls:{} as Record<number,number>,org:{} as Record<number,number>,rcp:{} as Record<string,number>,zn:{} as Record<string,number>};
    for(const d of all){if(d.w.ln)c.ph[d.ph]=(c.ph[d.ph]||0)+1;else c.un++;c.cls[d.cls]=(c.cls[d.cls]||0)+1;c.org[d.org]=(c.org[d.org]||0)+1;c.rcp[d.rcp]=(c.rcp[d.rcp]||0)+1;c.zn[d.zn]=(c.zn[d.zn]||0)+1;}return c;},[all]);
  const lotM=useMemo(()=>{const m=new Map<string,number>();for(const d of shown){const k=d.w.scan+'|'+(d.w.s.lotPath||d.w.lot);m.set(k,(m.get(k)||0)+1);}return m;},[shown]);
  const {clsColor,clsName}=useMemo(()=>{const nums=new Set<number>(),names:Record<number,string>={};
    for(const w of ws)for(const d of w.D)for(const c of [d.cls,d.org])if(!(c in names)){nums.add(c);names[c]=clsN(w.s,c);}
    const col:Record<number,string>={};[...nums].filter(isFinite).sort((a,b)=>a-b).forEach((c,i)=>{col[c]=MACH_PAL[i%MACH_PAL.length];});
    return{clsColor:col,clsName:names};},[ws]);
  /** ③ 사진 연결할 것 = 필터, 검색에 맞는 Defect 중 사진 연결 전 Slot 의 것(그 Slot 만 읽음). */
  const need=useMemo(()=>{const m=new Set<W>();let n=0;for(const d of shown)if(!d.w.ln){m.add(d.w);n++;}return {ws:[...m],n};},[shown]);
  const nLn=ws.filter(w=>w.ln).length;
  const fOnN=RK.filter(([k])=>flt.r[k][0]!=null||flt.r[k][1]!=null).length+[flt.ph,flt.cls,flt.org,flt.rcp,flt.zn].filter(x=>x.size).length;
  const narrow=fOnN>0||words.length>0;

  /* ---------------- 저장 목록 ☑(처음 = 모두 ☐, Wafer Map 과 같음, 소유자 12-04. 필터, 검색에 맞고 ☑ 인 줄만 저장) */
  const [pk,setPk]=useState<Set<string>>(()=>new Set());
  const pkOn=(d:D)=>pk.has(d.key);
  const pkN=useMemo(()=>dl.reduce((a,d)=>a+(pk.has(d.key)?1:0),0),[dl,pk]);
  const setPkAll=(v:boolean)=>setPk(m=>{const n=new Set(m);for(const d of dl)if(v)n.add(d.key);else n.delete(d.key);return n;});
  const flipPk=(d:D)=>setPk(m=>{const n=new Set(m);if(n.has(d.key))n.delete(d.key);else n.add(d.key);return n;});

  /* ---------------- 고른 Defect, 리스트(보이는 줄만 그림), 사진 격자 */
  const [sel,setSel]=useState<D|null>(null),[mode,setMode]=useState<'list'|'grid'>('list'),[page,setPage]=useState(0),asked=useRef<D|null>(null);
  const pick=(d:D)=>{asked.current=d;if(d===sel&&!d.w.ln)showOne(d);setSel(d);};   // 이미 고른 줄(처음 저절로 고른 줄)을 누름 = 그 Slot 사진 연결
  useEffect(()=>{if(sel&&shown.includes(sel))return;setSel(dl[0]??null);},[shown,dl,sel]);
  const list=useRef<HTMLDivElement>(null),[top,setTop]=useState(0),[vh,setVh]=useState(440),scrollTo=useRef(false);
  useEffect(()=>{const el=list.current;if(!el)return;const ro=new ResizeObserver(()=>setVh(el.clientHeight||440));ro.observe(el);return()=>ro.disconnect();},[mode]);
  const selIdx=sel?dl.indexOf(sel):-1;
  useEffect(()=>{const el=list.current;if(!el||!scrollTo.current||selIdx<0)return;scrollTo.current=false;
    const y=selIdx*ROW_H+30;if(y<el.scrollTop+30||y>el.scrollTop+el.clientHeight-30)el.scrollTop=y-el.clientHeight/2;},[selIdx]);
  const first=Math.max(0,Math.floor(top/ROW_H)-10),last=Math.min(dl.length,first+Math.ceil(vh/ROW_H)+20);
  const np=Math.max(1,Math.ceil(dl.length/PAGE)),pg=Math.min(page,np-1);
  function listKey(e:React.KeyboardEvent){
    if(e.key===' '&&sel){e.preventDefault();flipPk(sel);return;}
    if(e.key==='Enter'&&sel){e.preventDefault();openPhoto(sel);return;}
    if(e.key!=='ArrowDown'&&e.key!=='ArrowUp')return;e.preventDefault();
    const to=dl[Math.max(0,Math.min(dl.length-1,selIdx+(e.key==='ArrowDown'?1:-1)))];if(to){scrollTo.current=true;pick(to);}
  }

  /* ---------------- 사진: Color = 파일 그대로, Gray = 프레임에서 Crop(Defect 박스). 고른 Defect, 보이는 격자 쪽만 읽음. */
  const bmps=useRef<Bmps>(new Map()),[ph,setPh]=useState<{key:string;color:string|null;gray:string|null;busy:boolean}>({key:'',color:null,gray:null,busy:false});
  /** 줄 하나 = 그 Slot 만 사진 연결(③ 과 같은 길, 진행 막대 없이). */
  const showOne=(d:D)=>{asked.current=d;setPh({key:d.key,color:null,gray:null,busy:true});
    void onLink([d.w],false).then(ok=>{if(!ok)setPh(p=>p.key===d.key?{...p,busy:false}:p);});};
  const selLn=!!sel?.w.ln;
  useEffect(()=>{if(!sel)return;let alive=true,url:string|null=null;const d=sel,key=d.key;
    if(!d.w.ln){if(asked.current===d)showOne(d);else setPh({key,color:null,gray:null,busy:false});return;}
    setPh({key,color:null,gray:null,busy:true});
    void (async()=>{const cf=d.c&&fileOf(d.w.s,d.c.c.file);
      try{if(cf)url=URL.createObjectURL(await cf.getFile());}catch{url=null;}
      let gray:string|null=null;const b=await grayBmp(d,bmps.current);if(b)gray=cropCanvas(b,d).toDataURL('image/png');
      if(alive)setPh({key,color:url,gray,busy:false});else if(url)URL.revokeObjectURL(url);})();
    return()=>{alive=false;if(url)URL.revokeObjectURL(url);};},[sel,selLn]); // eslint-disable-line react-hooks/exhaustive-deps
  const [thumbs,setThumbs]=useState<Map<string,{c:string|null;g:string|null}>>(new Map());
  const pageItems=useMemo(()=>mode==='grid'?dl.slice(pg*PAGE,pg*PAGE+PAGE):[],[mode,dl,pg]);
  useEffect(()=>{if(!pageItems.length)return;let alive=true;const urls:string[]=[],gc:Bmps=new Map();setThumbs(new Map());
    void (async()=>{for(const d of pageItems){if(!alive)break;if(!d.w.ln)continue;let c:string|null=null,g:string|null=null;
        const cf=d.c&&fileOf(d.w.s,d.c.c.file);try{if(cf){c=URL.createObjectURL(await cf.getFile());urls.push(c);}}catch{c=null;}
        const b=await grayBmp(d,gc);if(b)g=cropCanvas(b,d).toDataURL('image/jpeg',.85);if(gc.size>4)dropBmps(gc);
        if(alive)setThumbs(m=>new Map(m).set(d.key,{c,g}));}
      dropBmps(gc);})();
    return()=>{alive=false;urls.forEach(u=>URL.revokeObjectURL(u));};},[pageItems]);
  useEffect(()=>()=>dropBmps(bmps.current),[]);
  const [vw,setVw]=useState<Viewer|null>(null);
  /* ---------------- 사진 새 창(소유자 12-04 = Wafer Map 탭의 CamtekPhotoWin 그대로): ↑↓ = 리스트 차례(사진 없는 줄도), 사진 불러오기 전 Slot = 그 자리에서 그 Slot 만 */
  const [pw,setPw]=useState(0),pwUrl=useRef('');
  const openPhoto=(d:D)=>{pick(d);setPw(t=>t+1);};
  useEffect(()=>()=>{if(pwUrl.current)URL.revokeObjectURL(pwUrl.current);},[]);
  const pwItem:CpItem|null=sel?(()=>{const d=sel,x=d.d,G=d.w.s.geo,wait=!d.w.ln;
    return{key:d.key+(wait?'~':''),wait,checked:pkOn(d),hasC:!!d.c,hasG:!!d.g,whyC:d.c?'':R6.colorWhy(x,d.w.s,R6.CTOL)||'Color 사진 없음',whyG:d.g?'':`Gray: ${G?R6.geoWhy(G):'위치 없음'}`,
      name:R6.cleanName(d.g?.frame.file||d.c?.c.file||'')||`ID ${x.no??x.id}`,path:d.w.s.name,
      head:<>Lot {d.w.lot}, {d.w.slot}, ID {x.no??x.id}, 리뷰 결과 <b>{d.cls} {clsName[d.cls]??''}</b>, Area {R6.fv(+d.area.toPrecision(6))} µm², Width {R6.fv(+d.wid.toPrecision(6))} µm</>,
      ref:<>Area <b>{R6.fv(+d.area.toPrecision(6))} µm²</b>, Width <b>{R6.fv(+d.wid.toPrecision(6))} µm</b>, Length {R6.fv(d.len)}, Box {x.BoxWidth} × {x.BoxHeight}, µm 환산 픽셀 {R6.sizePix(d.w.s).pix}</>,
      pix:{g:G?R6.geoPix(G,x.recipe)||0:0,c:d.c?.c.psx||G?.rcpix?.get(x.recipe)||0.4674},
      color:async()=>{const cf=d.c&&fileOf(d.w.s,d.c.c.file);if(!cf)return null;
        try{const u=URL.createObjectURL(await cf.getFile());if(pwUrl.current)URL.revokeObjectURL(pwUrl.current);pwUrl.current=u;return u;}catch{return null;}},
      frame:async(box:boolean)=>{const b=await grayBmp(d,bmps.current);return b?frameCanvas(b,d,box):null;},
      crop:async(box:boolean)=>{const b=await grayBmp(d,bmps.current);return b?cropCanvas(b,d,box):null;}};})():null;
  const rvOpen=(d:D)=>setVw({title:'리뷰PC 정보',sub:`${d.w.s.name}, ID ${d.d.no??d.d.id}`,body:<pre className="klm-pre">{R6.rvText(d.d).split('\n').map((l,i)=><div key={i}><i>{i+1}</i>{l}</div>)}</pre>});
  const closeRef=useRef<HTMLButtonElement>(null);
  useEffect(()=>{if(!vw)return;closeRef.current?.focus({preventScroll:true});
    const k=(e:KeyboardEvent)=>{if(e.key==='Escape'){e.preventDefault();setVw(null);}};document.addEventListener('keydown',k);return()=>document.removeEventListener('keydown',k);},[vw]);

  /* ---------------- 저장(최종 목록 엑셀, 사진 zip — 로컬 CAMTEK Defect분류\) */
  const [orig,setOrig]=useState(false),[run,setRun]=useState<{t:string;done:number;n:number}|null>(null),halt=useRef(false),[msg,setMsg]=useState<ReactNode>(null);
  const rootOf=(d:D)=>folds[d.w.scan]?.root;
  async function save(kind:'xlsx'|'zip'){
    const L:[D,number][]=[];dl.forEach((d,i)=>{if(pkOn(d))L.push([d,i+1]);});
    if(!L.length)return notify('저장 목록(☑)이 비어 있습니다. 리스트에서 줄을 ☑ 하세요.','error');
    const un=[...new Set(L.filter(([d])=>!d.w.ln).map(([d])=>d.w))];   // 사진 불러오기 전 Slot = 저장 전에 불러옴(사진, 사진 없음 이유가 맞게)
    if(un.length&&!await onLink(un,true))return notify('사진 불러오기를 멈춰 저장하지 않았습니다.','info');
    halt.current=false;setRun({t:kind==='xlsx'?'엑셀 만드는 중':'zip 만드는 중',done:0,n:L.length});setMsg(null);
    try{
      const made=await makeFile(kind,L,orig,rootOf,halt,k=>setRun(r=>r&&{...r,done:k}));if(!made)return;const {blob,what}=made;
      setRun(r=>r&&{...r,t:'로컬 폴더에 쓰는 중'});
      const r=await sendFile(kind==='xlsx'?`최종목록_${stamp()}`:`최종목록_사진_${stamp()}`,kind,blob),fn=r.path.split(/[\\/]/).pop();
      setMsg(<>저장함 ({what}, {(blob.size/1048576).toFixed(1)} MB): <button type="button" className="klm-link" onClick={()=>void openPath(r.folder)}>CAMTEK Defect분류</button>\<code>{fn}</code></>);
      notify(`저장했습니다: ${fn}`,'ok');
    }catch(e){fail(e);}finally{setRun(null);}
  }

  /* ---------------- 그리기 */
  const flipSet=<K extends 'ph'|'cls'|'org'|'rcp'|'zn'>(k:K,v:Flt[K] extends Set<infer T>?T:never)=>()=>setFlt(f=>{const s=new Set(f[k] as Set<unknown>);if(s.has(v))s.delete(v);else s.add(v);return{...f,[k]:s};});
  const chip=(key:string,isOn:boolean,label:string,n:number,flip:()=>void,dot?:string)=><label key={key} className={'klf-chip'+(isOn?'':' off')}>
    <input type="checkbox" className="klm-ck" checked={isOn} aria-label={label} onChange={flip}/>{dot&&<i className="klm-dot" style={{background:dot}}/>}<span className="nm">{label}</span><em>{fmt(n||0)}</em></label>;
  const codes=(o:Record<number,number>)=>Object.keys(o).map(Number).sort((a,b)=>a-b);
  const strs=(o:Record<string,number>)=>Object.keys(o).sort(R6.natCmp);
  const noteTxt=narrow?`${fOnN&&words.length?'필터, 검색':fOnN?'필터':'검색'}에 맞는 Defect ${fmt(shown.length)} / ${fmt(all.length)}개`:`필터 없음, Defect ${fmt(all.length)}개`;
  const errs=folds.flatMap(f=>f.errs.map(e=>(folds.length>1?`${f.root.name}: `:'')+e));
  const nSlot=ws.length,nDef=lots.reduce((a,L)=>a+L.n,0);
  const pix=[...new Set(ws.map(w=>R6.sizePix(w.s).pix))];
  const si=(t:string,v:ReactNode,kind='')=><span className="cdc-si"><span className={'klm-kind'+(kind?' '+kind:'')}>{t}</span>{v}</span>;
  const lotRows=useMemo(()=>{const lq=lotQ.trim().toLowerCase();let L=lots.filter(x=>!lq||x.name.toLowerCase().includes(lq));
    if(lotSort==='m')L=[...L].sort((a,b)=>(lotM.get(b.key)||0)-(lotM.get(a.key)||0));return L;},[lots,lotQ,lotSort,lotM]);
  const th=(k:RKey,t:string)=><th className={'cdc-th'+(sort.k===k?' on':'')} aria-sort={sort.k===k?(sort.dir<0?'descending':'ascending'):'none'}
    onClick={()=>setSort(s=>s.k===k?{k,dir:s.dir===1?-1:1}:{k,dir:-1})}>{t}{sort.k===k?(sort.dir<0?' ↓':' ↑'):''}</th>;
  const dot=(d:D)=>d.ph!=='x'||!d.w.ln?clsColor[d.cls]||MACH_PAL[0]:'var(--grey-600)';
  const tiles=pageItems;

  return <>
    <div className="section-heading"><div><span className="step">CAMTEK</span><h2>Defect 분류<HelpQ k="cdc"/></h2></div><span className="count">Lot {fmt(lots.length)}개, Defect {fmt(nDef)}개</span></div>
    <div className="wme-listbar"><p className="hint" style={{margin:0}}>폴더 {folds.length}개 {folds.map(f=><code key={f.root.id} title={f.root.path}>{f.root.name}</code>)}</p>
      <span style={{marginLeft:'auto'}}>{addBtn}</span><button type="button" onClick={onRestart}>⟲ 새로 시작하기</button></div>
    {prog}
    <div className="klm-sum cdc-sum">
      <div>{si('Recipe',strs(chipN.rcp).join(', ')||'-','rev')}{si('µm 환산',pix.join(', ')||'-')}</div>
      <div>{si('Lot',`${fmt(lots.length)}개`)}{si('Slot',`${fmt(nSlot)}개`)}{si('Defect',`${fmt(nDef)}개`)}{si('사진',`Slot ${fmt(nLn)} / ${fmt(nSlot)} 불러옴`,'rev')}
        {errs.length>0&&<details className="klm-bad"><summary>읽지 못한 것 {errs.length}개</summary>{errs.slice(0,300).map((e,k)=><p key={k}>{e}</p>)}</details>}</div>
    </div>

    <div className="cdc-link" role="group" aria-label="사진 불러오기"><span className="klm-kind org">필터에 맞는 Defect {fmt(shown.length)}개</span>
      {need.n?<><button type="button" className="primary" disabled={busy} onClick={()=>void onLink(need.ws,true)}>📷 {nLn?'나머지 사진 불러오기':'사진 불러오기'} ({fmt(need.n)}개)</button>
        <span className="cdc-note">필터링 후 필요한 사진만 불러오세요.</span></>
        :<span className="cdc-note">사진을 모두 불러왔습니다.</span>}
    </div>
    <div className={'cdc-top'+(mode==='grid'?' wide':'')}>
      <div className="klm-lot cdc-lots">
        <div className="klm-lot-head"><b>Lot {fmt(lots.length)}개</b><span>Slot {fmt(nSlot)}개, Defect {fmt(nDef)}</span></div>
        <div className="klm-tools"><input type="search" placeholder="Lot 찾기" aria-label="Lot 찾기" value={lotQ} onChange={e=>setLotQ(e.target.value)}/>
          <select aria-label="Lot 정렬" value={lotSort} onChange={e=>setLotSort(e.target.value as 'n'|'m')}><option value="n">이름 순</option><option value="m">맞는 Defect 많은 순</option></select></div>
        <div className="klm-tools" style={{marginTop:0}}><button type="button" className="wme-tb" onClick={()=>setLotOff(new Set())}>전체 선택</button>
          <button type="button" className="wme-tb" onClick={()=>setLotOff(new Set(lots.map(L=>L.key)))}>전체 해제</button><em>{fmt(lots.length-lotOff.size)}개 선택</em></div>
        <div className="klm-rows" role="listbox" aria-label="Lot" aria-multiselectable="true">
          {lotRows.map((L,i)=>{const on=!lotOff.has(L.key),grp=lotSort==='n'&&folds.length>1&&(i===0||lotRows[i-1].k!==L.k);
            return [grp&&<div key={'g'+L.k} className="cdc-grp">📁 {folds[L.k]?.root.name} (Lot {lots.filter(x=>x.k===L.k).length}개)</div>,
              <div key={L.key} className={'klm-row'+(on?' on':'')} role="option" aria-selected={on} tabIndex={0}
                onClick={()=>setLotOff(s=>{const n=new Set(s);if(n.has(L.key))n.delete(L.key);else n.add(L.key);return n;})}
                onKeyDown={e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();(e.currentTarget as HTMLDivElement).click();}}}>
                <input type="checkbox" className="klm-ck" checked={on} aria-label={L.name} tabIndex={-1} readOnly/>
                <span className="klm-id" style={{display:'block'}}><b>{L.name}</b><small>Slot {L.ws.length}개</small></span>
                <span className="klm-cnt">{on?<><b>{fmt(lotM.get(L.key)||0)}</b> <i>/ {fmt(L.n)}</i></>:<i>{fmt(L.n)}</i>}</span></div>];})}
        </div>
      </div>
      <div className="klm-card cdc-dl"><h4 className="cdc-h4">Defect 리스트<em>{fmt(dl.length)}개</em>
          <span className="wme cdc-view"><span className="wme-seg" role="tablist" aria-label="보기">
            <button type="button" role="tab" aria-selected={mode==='list'} className={mode==='list'?'on':''} onClick={()=>setMode('list')}>리스트</button>
            <button type="button" role="tab" aria-selected={mode==='grid'} className={mode==='grid'?'on':''} onClick={()=>setMode('grid')}>사진 격자</button></span></span></h4>
        <div className="klm-ls" role="search"><label className={'lsq'+(qIn.trim()?' on':'')}><SearchIcon/>
          <input type="search" placeholder="찾기 (Lot, Slot, ID, 분류, Zone, 사진 이름)" aria-label="Defect 검색" value={qIn}
            onChange={e=>{const v=e.target.value;setQIn(v);clearTimeout(qT.current);qT.current=window.setTimeout(()=>setQ(v),all.length>100000?700:300);}}
            onKeyDown={e=>{if(e.key==='Enter'){clearTimeout(qT.current);setQ(qIn);}else if(e.key==='Escape'&&qIn){e.preventDefault();e.stopPropagation();clearTimeout(qT.current);setQIn('');setQ('');}}}/></label></div>
        {mode==='list'?<div className="cdc-lb"><div className="klm-dlist" ref={list} tabIndex={0} aria-label="defect 리스트 (↑↓ = 고르기, Space = ☑, Enter = 사진 새 창)"
          onScroll={e=>setTop(e.currentTarget.scrollTop)} onKeyDown={listKey}>
          <table className="tbl"><thead><tr><th>☑</th><th className={'cdc-th'+(sort.k?'':' on')} title="원래 순서 (Lot, Slot, ID)" onClick={()=>setSort({k:'',dir:1})}>Lot</th><th>Slot</th><th>ID</th><th>리뷰 결과</th><th>장비 스캔 분류</th>
            {th('ca','Contrast')}{th('area','Area (µm²)')}{th('wid','Width (µm)')}{th('len','Length')}<th>Zone</th><th>Recipe</th><th style={{textAlign:'center'}}>사진</th></tr></thead>
            <tbody>{first>0&&<tr className="sp" aria-hidden="true"><td colSpan={13} style={{height:first*ROW_H}}/></tr>}
              {dl.slice(first,last).map(d=><tr key={d.key} className={d===sel?'sel':''} onClick={()=>pick(d)} onDoubleClick={()=>openPhoto(d)}>
                <td><input type="checkbox" className="klm-ck" checked={pkOn(d)} aria-label="저장 목록" onClick={e=>e.stopPropagation()} onChange={()=>flipPk(d)}/></td>
                <td>{d.w.lot}</td><td>{d.w.slot}</td><td>{d.d.no??d.d.id}</td>
                <td title={`${d.cls} ${clsName[d.cls]??''}`}><i className="klm-dot" style={{background:dot(d)}}/>{d.cls}</td><td title={clsName[d.org]}>{d.org}</td>
                <td>{R6.fv(d.ca)}</td><td>{R6.fv(+d.area.toPrecision(6))}</td><td>{R6.fv(+d.wid.toPrecision(6))}</td><td>{R6.fv(d.len)}</td><td title={d.zn}>{d.d.zone}</td><td>{d.rcp}</td>
                <td className="klm-ox" title={d.w.ln?PH.find(p=>p[0]===d.ph)![1]:'사진 불러오기 전'}>{d.w.ln?PHS[d.ph]:'-'}</td></tr>)}
              {last<dl.length&&<tr className="sp" aria-hidden="true"><td colSpan={13} style={{height:(dl.length-last)*ROW_H}}/></tr>}</tbody></table>
          {!dl.length&&<p className="hint" style={{margin:10}}>맞는 Defect 가 없습니다.</p>}
        </div></div>
        :<div className="cdc-gb"><div className="cdc-pager"><button type="button" className="wme-tb" aria-label="앞 쪽" disabled={pg<=0} onClick={()=>setPage(pg-1)}>◀</button>
            <span>{fmt(pg+1)} / {fmt(np)} 쪽</span><button type="button" className="wme-tb" aria-label="다음 쪽" disabled={pg>=np-1} onClick={()=>setPage(pg+1)}>▶</button></div>
          <div className="cdc-grid">{tiles.map(d=>{const t=thumbs.get(d.key),img=(ok:boolean,src:string|null|undefined,a:string,why:string)=>!ok?<span>{why}</span>:src?<img src={src} alt={a}/>:<span className="wait">⏳</span>;
            return <div key={d.key} className={'cdc-tile'+(d===sel?' sel':'')} onClick={()=>openPhoto(d)}>
              <input type="checkbox" className="klm-ck" checked={pkOn(d)} aria-label="저장 목록" onClick={e=>e.stopPropagation()} onChange={()=>flipPk(d)}/>
              <div className="ph">{d.w.ln?<>{img(!!d.c,t?.c,'Color','Color 없음')}{img(!!d.g,t?.g,'Gray Crop','Gray 없음')}</>:<span>사진 불러오기 전</span>}</div>
              <div className="cap"><i className="klm-dot" style={{background:dot(d)}}/><b>{d.w.lot}/{d.w.slot}</b> ID {d.d.no??d.d.id}, C {R6.fv(d.ca)}</div></div>;})}
            {!dl.length&&<p className="hint" style={{margin:10}}>맞는 Defect 가 없습니다.</p>}</div></div>}
      </div>
      <div className="klm-card cdc-info"><div className="klm-info">{!sel?<><h4 style={{margin:0,fontSize:14}}>사진, 사진 정보</h4><p className="hint" style={{margin:'6px 0 0'}}>리스트 줄을 누르면 사진이 보입니다.</p></>:<>
        <h4 style={{margin:'0 0 8px',fontSize:14}}>ID {sel.d.no??sel.d.id}<em>{sel.w.slot}, Lot {sel.w.lot}</em></h4>
        {!sel.w.ln?<div className="cwm-ph2"><div className="klm-photo"><span className="cwm-ph-t">사진</span>
            {ph.key===sel.key&&ph.busy?<span><span className="spinner" aria-hidden="true"/> 사진 불러오는 중…</span>:<button type="button" className="wme-tb" onClick={()=>showOne(sel)}>📷 이 Slot 사진 불러오기</button>}</div></div>
        :<div className="cwm-ph2">
          {sel.c?<div className="klm-photo dark"><span>Color</span>{ph.key===sel.key&&ph.color?<button type="button" title="새 창으로 크게" onClick={()=>openPhoto(sel)}><img src={ph.color} alt="Color"/></button>:ph.busy?'읽는 중…':'읽지 못함'}</div>
            :<div className="klm-photo"><span className="cwm-ph-t">Color</span>사진 없음</div>}
          {sel.g?<div className="klm-photo dark"><span>Gray Crop (Defect 박스)</span>{ph.key===sel.key&&ph.gray?<button type="button" title="새 창으로 크게" onClick={()=>openPhoto(sel)}><img src={ph.gray} alt="Gray Crop"/></button>:ph.busy?'읽는 중…':'읽지 못함'}</div>
            :<div className="klm-photo"><span className="cwm-ph-t">Gray Crop</span>사진 없음</div>}
        </div>}
        <div className="cdc-act"><button type="button" onClick={()=>openPhoto(sel)}>⧉ 새 창</button><button type="button" onClick={()=>rvOpen(sel)}>리뷰PC 원문</button></div>
        <dl className="klm-dl2"><dt>저장 목록</dt><dd>{pkOn(sel)?'들어감':'안 들어감 (Space = 넣기)'}</dd><dt>Contrast</dt><dd>{R6.fv(sel.ca)}</dd>
          <dt>Area</dt><dd>{R6.fv(+sel.area.toPrecision(6))} µm²</dd><dt>Width</dt><dd>{R6.fv(+sel.wid.toPrecision(6))} µm</dd><dt>Length</dt><dd>{R6.fv(sel.len)}</dd><dt>Zone</dt><dd>{sel.zn}</dd>
          <dt>리뷰 결과</dt><dd>{sel.cls} {clsName[sel.cls]??''}</dd><dt>장비 분류</dt><dd>{sel.org} {clsName[sel.org]??''}</dd><dt>Recipe</dt><dd>{sel.rcp}</dd>
          <dt>die</dt><dd title={R6.dieEq(sel.m)}>{R6.dieTxt(sel.m)}</dd><dt>Color</dt><dd>{!sel.w.ln?'불러오기 전':sel.c?R6.cleanName(sel.c.c.file):'없음'}</dd><dt>Gray 프레임</dt><dd>{!sel.w.ln?'불러오기 전':sel.g?R6.cleanName(sel.g.frame.file):'없음'}</dd>
          <dt>폴더</dt><dd>{sel.w.s.name}</dd><dt>µm 환산</dt><dd>{R6.sizePix(sel.w.s).pix}</dd></dl></>}</div></div>
    </div>

    <DistPanel id="cdcDist" items={all} val={dVal} pass={passBut} spans={spans} flt={flt} setFlt={setFlt}/>

    <div className={'klm-flt'+(fOpen?'':' closed')} role="group" aria-label="필터">
      <div className="klf-head"><button type="button" className="klf-tog" aria-expanded={fOpen} aria-controls="cdcFlt" onClick={()=>setFOpen(x=>!x)}>
        <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>필터{fOnN>0&&<em className="klf-n">{fOnN}</em>}</button>
        <span className="note">{noteTxt}</span><button type="button" className="wme-tb" onClick={()=>setFlt(F0())}>필터 지우기</button></div>
      <div className="klf-body" id="cdcFlt" hidden={!fOpen}>
        <div className="frow"><span className="fh">값 범위</span><div className="fb frng">{RK.map(([k,t,u])=><Range key={k} label={t} unit={u} span={spans[k]} v0={flt.r[k][0]} v1={flt.r[k][1]}
          onChange={(a,b)=>setFlt(f=>({...f,r:{...f.r,[k]:[a,b]}}))}/>)}</div></div>
        <div className="frow"><span className="fh">사진</span><div className="fb">{nLn>0&&<div className="klf-chips">{PH.map(([v,t])=>chip(v,!flt.ph.has(v),t,chipN.ph[v],flipSet('ph',v)))}</div>}
          {chipN.un>0&&<span className="cdc-note">{nLn?`사진을 아직 안 불러온 Defect ${fmt(chipN.un)}개는 사진 필터를 쓰면 빠집니다`:'사진을 불러온 뒤 고를 수 있습니다'}</span>}</div></div>
        <div className="frow"><span className="fh">리뷰 결과</span><div className="fb"><div className="klf-chips">{codes(chipN.cls).map(c=>chip('c'+c,!flt.cls.has(c),`${c} ${clsName[c]??''}`.trim(),chipN.cls[c],flipSet('cls',c),clsColor[c]))}</div></div></div>
        <div className="frow"><span className="fh">장비 스캔 분류</span><div className="fb"><div className="klf-chips">{codes(chipN.org).map(c=>chip('o'+c,!flt.org.has(c),`${c} ${clsName[c]??''}`.trim(),chipN.org[c],flipSet('org',c)))}</div></div></div>
        <div className="frow"><span className="fh">Recipe</span><div className="fb"><div className="klf-chips">{strs(chipN.rcp).map(r=>chip('p'+r,!flt.rcp.has(r),r,chipN.rcp[r],flipSet('rcp',r)))}</div></div></div>
        <div className="frow"><span className="fh">Zone</span><div className="fb"><div className="klf-chips">{strs(chipN.zn).map(z=>chip('z'+z,!flt.zn.has(z),z,chipN.zn[z],flipSet('zn',z)))}</div></div></div>
      </div>
    </div>

    <div className="klm-flt cdc-fin" role="group" aria-label="저장 목록"><div className="klf-body">
      <div className="frow"><span className="fh">저장 목록</span><div className="fb">
        <span className={'klm-kind'+(pkN?' org':'')}>☑ {fmt(pkN)} / {fmt(dl.length)}개</span><button type="button" className="wme-tb" onClick={()=>setPkAll(true)}>전체 선택</button>
        <button type="button" className="wme-tb" onClick={()=>setPkAll(false)}>전체 해제</button>
        <span className="sp"/>
        <button type="button" className="primary" disabled={!!run} onClick={()=>void save('xlsx')}>📊 엑셀 저장</button>
        <label className="klf-chip cdc-sm" title="켜면 엑셀에 원본 사진을 그대로 넣습니다"><input type="checkbox" className="klm-ck" checked={orig} onChange={e=>setOrig(e.target.checked)}/><span className="nm">원본 이미지로 저장</span></label>
        <button type="button" disabled={!!run} title="☑ 한 Defect 의 사진을 zip 하나로" onClick={()=>void save('zip')}>🗂 사진 zip 저장</button></div></div>
      {(run||msg)&&<div className="frow"><span className="fh">저장</span><div className="fb">
        {run?<span className="cdc-run" role="status">{run.t} {fmt(run.done)} / {fmt(run.n)}<span className="rb"><i style={{width:`${(run.done/Math.max(1,run.n)*100).toFixed(1)}%`}}/></span>
          <button type="button" className="wme-tb" onClick={()=>{halt.current=true;}}>■ 멈춤</button></span>:<span className="cdc-note" role="status">{msg}</span>}</div></div>}
    </div></div>

    {pw>0&&<CamtekPhotoWin from={window} name="cdc_photo" title="Defect 사진, CAMTEK Defect 분류" n={dl.length} k={selIdx} item={pwItem} focus={pw} nChk={pkN}
      onCheck={()=>{if(sel)flipPk(sel);}} onClose={()=>setPw(0)} go={k=>{const to=dl[k];if(to){scrollTo.current=true;pick(to);}}}/>}
    {vw&&createPortal(<div className="wm-viewer" role="dialog" aria-modal="true" aria-label={vw.title} onClick={e=>{if(e.target===e.currentTarget)setVw(null);}}><div className="wm-viewer-box klm-vw">
      <div className="wme-dlg-h"><div><h3>{vw.title}<span className="klm-ro">읽기 전용</span></h3><p>{vw.sub}</p></div><button type="button" className="wme-x" ref={closeRef} aria-label="닫기" onClick={()=>setVw(null)}>✕</button></div>
      <div className="wme-dlg-b">{vw.body}</div>
      <div className="wme-dlg-f"><button type="button" onClick={()=>setVw(null)}>닫기</button></div></div></div>,document.body)}
  </>;
}
