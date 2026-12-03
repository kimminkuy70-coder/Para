import {useEffect,useMemo,useRef,useState} from 'react';
import type {ReactNode} from 'react';
import {createPortal} from 'react-dom';
import {desktop,defectPick,fsWalk} from './desktop';
import type {FsRoot} from './desktop';
import {notify,fail} from './ui';
import {openPath} from './OpenPath';
import {MACH_PAL} from './batchData';
import {Range,SearchIcon} from './KlaWaferMap';
import {toW,grayBmp,cropCanvas,cropRaw,frameCanvas,fileOf,clsN,RK,F0,PH,PHS,ROW_H,fmt} from './CamtekWaferMap';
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
type Fold={root:FsRoot;k:number;n:number;done:number;nd:number;errs:string[]};
type Lot={key:string;name:string;k:number;ws:W[];n:number};
type Viewer={title:string;sub:string;body:ReactNode};
type Sort={k:''|RKey;dir:1|-1};
type PK='c'|'g'|'f'|'go'|'fo';
type Pics={err:string[]}&Partial<Record<PK,XlPic|null>>;
const ST:Record<Ph,'ok'|'color'|'gray'|'none'>={cg:'ok',c:'color',g:'gray',x:'none'};
const PAGE=24,NB=40,CHUNK=2_250_000;   // CHUNK = 한 번에 엔진에 보내는 바이트(base64 3 MB, 4 MB IPC 안)
const stamp=()=>{const d=new Date(),z=(n:number)=>String(n).padStart(2,'0');return `${d.getFullYear()}${z(d.getMonth()+1)}${z(d.getDate())}_${z(d.getHours())}${z(d.getMinutes())}${z(d.getSeconds())}`;};
const b64=(u:Uint8Array)=>{let s='';for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode(...u.subarray(i,i+0x8000));return btoa(s);};
const clsTxt=(s:any,c:number)=>clsN(s,c)||`#${c}`;
type Bmps=Map<string,Promise<ImageBitmap|null>>;
const dropBmps=(m:Bmps)=>{for(const p of m.values())void p.then(b=>b?.close());m.clear();};

/** 원본 사진 바이트 그대로(JPEG, PNG), 그 밖의 형식만 같은 픽셀 PNG — rev6 xlOrig 와 같음. */
async function origPic(f:Blob):Promise<XlPic>{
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

/* ------------------------------------------------------------------ 화면 */
export function CamtekDefectClass(){
  const [folds,setFolds]=useState<Fold[]>([]),wsRef=useRef<W[]>([]),[ver,setVer]=useState(0);
  const [busy,setBusy]=useState(false),stop=useRef(false),t0=useRef(0);
  /** 폴더 하나 더하기: 고르기(Windows 창) → 파일 목록(이름만, 엔진이 한 번에) → Slot 마다 rev6 buildScan(4개씩 동시에). 읽히는 대로 화면에 더함. */
  async function addFolder(){
    let R:FsRoot|null;try{R=await defectPick();}catch(e){fail(e);return;}if(!R)return;
    if(folds.some(f=>f.root.path.toLowerCase()===R!.path.toLowerCase()))return notify('이미 고른 폴더입니다.','info');
    stop.current=false;t0.current=performance.now();setBusy(true);
    const f:Fold={root:R,k:folds.length,n:0,done:0,nd:0,errs:[]};setFolds(x=>[...x,f]);
    try{
      const Wk=await fsWalk(R),{units}=R6.planUnits(Wk.entries);f.n=units.length;
      if(Wk.truncated)f.errs.push('파일이 너무 많아 일부만 받았습니다. 더 아래 폴더를 고르세요.');
      if(!units.length){setFolds(x=>x.filter(y=>y!==f));notify('고른 폴더에 Surface.flt 가 없습니다. 레시피, Setup, Lot 폴더나 그 위 폴더를 고르세요.','error');return;}
      const known=new Map<string,any>();let i=0,last=0;
      const flush=(force:boolean)=>{const t=performance.now();if(!force&&t-last<500)return;last=t;setVer(v=>v+1);setFolds(x=>[...x]);};
      const one=async()=>{while(i<units.length&&!stop.current){const u=units[i++];
        try{const s=await R6.buildScan(u.dir.replace(/\/$/,'')||R!.name,u.files);R6.applyUnit(s,u,known);s.ents=u.files;   // ents = 전체 경로(엑셀)용, 새 메모리 아님
          for(const e of [...s.errors,...s.warns])f.errs.push(`${s.slotName}: ${e}`);
          if(!s.errors.length){const w=toW(s,f.k);wsRef.current.push(w);f.nd+=w.D.length;}}
        catch(e){f.errs.push(`${u.dir}: ${(e as Error).message}`);}
        f.done++;flush(false);}};
      await Promise.all(Array.from({length:Math.min(4,units.length)},one));   // rev6 5-1 과 같은 4개씩
      if(stop.current)f.errs.unshift('읽기를 멈췄습니다. 그때까지 읽은 Slot 만 보입니다.');
      flush(true);
    }catch(e){if(!f.done)setFolds(x=>x.filter(y=>y!==f));fail(e);}finally{setBusy(false);}
  }
  const ws=useMemo(()=>wsRef.current.slice(),[ver]); // eslint-disable-line react-hooks/exhaustive-deps
  const cur=folds[folds.length-1],sec=Math.round((performance.now()-t0.current)/1000);
  const prog=busy&&cur&&<div className="cdc-prog" role="status">
    <span>⏳ <b>읽는 중</b></span>
    <span>{cur.n?<>Slot {fmt(cur.done)} / {fmt(cur.n)} ({cur.root.name}), Defect {fmt(cur.nd)}개 읽음, {sec}초</>:'폴더 목록 만드는 중 (이름만)…'}</span>
    <button type="button" className="wme-tb" onClick={()=>{stop.current=true;}}>■ 멈춤</button>
    <div className="bar"><i style={{width:cur.n?`${(cur.done/cur.n*100).toFixed(1)}%`:'0%'}}/></div>
    <ol><li className={cur.n?'done':'now'}>① Slot 찾기 (엔진이 한 번에, 이름만)</li><li className={cur.n?'now':''}>② Slot 마다 Surface.flt, 매칭 파일 읽기 (4개씩)</li><li>다 읽기 전에도 필터, 리스트를 쓸 수 있습니다</li></ol>
  </div>;
  const pickBtn=(label:string,cls='')=><button type="button" className={cls} disabled={busy} onClick={()=>void addFolder()}>{label}</button>;
  return <section className="panel wm-panel cdc">
    {!folds.length?<>
      <div className="section-heading"><div><span className="step">CAMTEK</span><h2>Defect 분류</h2></div><span className="count">원본 읽기 전용</span></div>
      <p className="hint">레시피, Setup, Lot 폴더를 고릅니다. 하위 폴더에서 Surface.flt 가 있는 Slot 폴더를 모두 찾습니다. 폴더 이름 = Wafer ID, 그 위 폴더 = Lot. 폴더는 여러 개 더할 수 있습니다.</p>
      <div className="wme-pickrow">
        <label className="field">폴더 경로<input aria-label="폴더 경로" readOnly value="" placeholder="[📁 폴더 고르기] 로 고릅니다 (고른 폴더 안만 읽음)"/></label>
        {pickBtn(busy?'읽는 중…':'📁 폴더 고르기','primary')}
      </div>
    </>:<Result ws={ws} folds={folds} prog={prog} addBtn={pickBtn('＋ 폴더 추가','wme-tb')}
      onRestart={()=>{if(busy)return;wsRef.current=[];setFolds([]);setVer(v=>v+1);}}/>}
  </section>;
}

function Result({ws,folds,prog,addBtn,onRestart}:{ws:W[];folds:Fold[];prog:ReactNode;addBtn:ReactNode;onRestart:()=>void}){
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
    &&RK.every(([k])=>k===skip||R6.inR(d[k],flt.r[k][0],flt.r[k][1]))&&!flt.ph.has(d.ph)&&!flt.cls.has(d.cls)&&!flt.org.has(d.org)&&!flt.rcp.has(d.rcp)&&!flt.zn.has(d.zn),[words,flt]);
  const shown=useMemo(()=>all.filter(d=>passBut(d,null)),[all,passBut]);
  const [sort,setSort]=useState<Sort>({k:'ca',dir:-1});
  const dl=useMemo(()=>{const k=sort.k;if(!k)return shown;const dir=sort.dir;
    return [...shown].sort((a,b)=>{const x=a[k],y=b[k];return (Number.isNaN(x)?1:0)-(Number.isNaN(y)?1:0)||((x-y)*dir)||0;});},[shown,sort]);
  const spans=useMemo(()=>{const o={} as Record<RKey,[number,number]|null>;
    for(const [k] of RK){let lo=Infinity,hi=-Infinity;for(const d of all){const v=d[k];if(!isFinite(v))continue;if(v<lo)lo=v;if(v>hi)hi=v;}o[k]=lo<hi?[lo,hi]:null;}return o;},[all]);
  const chipN=useMemo(()=>{const c={ph:{} as Record<string,number>,cls:{} as Record<number,number>,org:{} as Record<number,number>,rcp:{} as Record<string,number>,zn:{} as Record<string,number>};
    for(const d of all){c.ph[d.ph]=(c.ph[d.ph]||0)+1;c.cls[d.cls]=(c.cls[d.cls]||0)+1;c.org[d.org]=(c.org[d.org]||0)+1;c.rcp[d.rcp]=(c.rcp[d.rcp]||0)+1;c.zn[d.zn]=(c.zn[d.zn]||0)+1;}return c;},[all]);
  const lotM=useMemo(()=>{const m=new Map<string,number>();for(const d of shown){const k=d.w.scan+'|'+(d.w.s.lotPath||d.w.lot);m.set(k,(m.get(k)||0)+1);}return m;},[shown]);
  const {clsColor,clsName}=useMemo(()=>{const nums=new Set<number>(),names:Record<number,string>={};
    for(const w of ws)for(const d of w.D)for(const c of [d.cls,d.org])if(!(c in names)){nums.add(c);names[c]=clsN(w.s,c);}
    const col:Record<number,string>={};[...nums].filter(isFinite).sort((a,b)=>a-b).forEach((c,i)=>{col[c]=MACH_PAL[i%MACH_PAL.length];});
    return{clsColor:col,clsName:names};},[ws]);
  const fOnN=RK.filter(([k])=>flt.r[k][0]!=null||flt.r[k][1]!=null).length+[flt.ph,flt.cls,flt.org,flt.rcp,flt.zn].filter(x=>x.size).length;
  const narrow=fOnN>0||words.length>0;

  /* ---------------- 최종 목록 ☑(필터, 검색에 맞고 ☑ 인 줄만 저장 — rev6 v14.1.8 규칙) */
  const [pk,setPk]=useState<Map<string,boolean>>(new Map()),[pkDef,setPkDef]=useState(true);
  const pkOn=(d:D)=>pk.get(d.key)??pkDef;
  const pkN=useMemo(()=>dl.reduce((a,d)=>a+((pk.get(d.key)??pkDef)?1:0),0),[dl,pk,pkDef]);
  const setPkAll=(v:boolean)=>setPk(m=>{const n=new Map(m);for(const d of dl)n.set(d.key,v);return n;});
  const flipPk=(d:D)=>setPk(m=>new Map(m).set(d.key,!(m.get(d.key)??pkDef)));

  /* ---------------- 고른 Defect, 리스트(보이는 줄만 그림), 사진 격자 */
  const [sel,setSel]=useState<D|null>(null),[mode,setMode]=useState<'list'|'grid'>('list'),[page,setPage]=useState(0);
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
    if(e.key==='Enter'&&sel){e.preventDefault();void openBig(sel);return;}
    if(e.key!=='ArrowDown'&&e.key!=='ArrowUp')return;e.preventDefault();
    const to=dl[Math.max(0,Math.min(dl.length-1,selIdx+(e.key==='ArrowDown'?1:-1)))];if(to){scrollTo.current=true;setSel(to);}
  }

  /* ---------------- 사진: Color = 파일 그대로, Gray = 프레임에서 Crop(Defect 박스). 고른 Defect, 보이는 격자 쪽만 읽음. */
  const bmps=useRef<Bmps>(new Map()),[ph,setPh]=useState<{key:string;color:string|null;gray:string|null;busy:boolean}>({key:'',color:null,gray:null,busy:false});
  useEffect(()=>{if(!sel)return;let alive=true,url:string|null=null;const d=sel,key=d.key;setPh({key,color:null,gray:null,busy:true});
    void (async()=>{const cf=d.c&&fileOf(d.w.s,d.c.c.file);
      try{if(cf)url=URL.createObjectURL(await cf.getFile());}catch{url=null;}
      let gray:string|null=null;const b=await grayBmp(d,bmps.current);if(b)gray=cropCanvas(b,d).toDataURL('image/png');
      if(alive)setPh({key,color:url,gray,busy:false});else if(url)URL.revokeObjectURL(url);})();
    return()=>{alive=false;if(url)URL.revokeObjectURL(url);};},[sel]);
  const [thumbs,setThumbs]=useState<Map<string,{c:string|null;g:string|null}>>(new Map());
  const pageItems=useMemo(()=>mode==='grid'?dl.slice(pg*PAGE,pg*PAGE+PAGE):[],[mode,dl,pg]);
  useEffect(()=>{if(!pageItems.length)return;let alive=true;const urls:string[]=[],gc:Bmps=new Map();setThumbs(new Map());
    void (async()=>{for(const d of pageItems){if(!alive)break;let c:string|null=null,g:string|null=null;
        const cf=d.c&&fileOf(d.w.s,d.c.c.file);try{if(cf){c=URL.createObjectURL(await cf.getFile());urls.push(c);}}catch{c=null;}
        const b=await grayBmp(d,gc);if(b)g=cropCanvas(b,d).toDataURL('image/jpeg',.85);if(gc.size>4)dropBmps(gc);
        if(alive)setThumbs(m=>new Map(m).set(d.key,{c,g}));}
      dropBmps(gc);})();
    return()=>{alive=false;urls.forEach(u=>URL.revokeObjectURL(u));};},[pageItems]);
  useEffect(()=>()=>dropBmps(bmps.current),[]);
  const [vw,setVw]=useState<Viewer|null>(null);
  async function openBig(d:D){
    const b=await grayBmp(d,bmps.current),cf=d.c&&fileOf(d.w.s,d.c.c.file),gray=b?frameCanvas(b,d).toDataURL('image/jpeg',.92):null;
    const color=cf?URL.createObjectURL(await cf.getFile()):null;
    setVw({title:R6.cleanName(d.g?.frame.file||d.c?.c.file||''),sub:`${d.w.s.name}, ID ${d.d.no??d.d.id}`,body:<div className="klm-photo klm-ph-view cwm-big">
      {gray?<img src={gray} alt="Gray 프레임"/>:<p>Gray: {d.w.s.geo?R6.geoWhy(d.w.s.geo):'위치 없음'}</p>}{color?<img src={color} alt="Color" onLoad={()=>URL.revokeObjectURL(color)}/>:<p>Color: {R6.colorWhy(d.d,d.w.s,R6.CTOL)}</p>}
      <p className="hint">위 = Gray 프레임 (노란 칸 = Crop 범위, 빨간 칸 = Defect 박스), 아래 = Color.</p></div>});
  }
  const rvOpen=(d:D)=>setVw({title:'리뷰PC 정보',sub:`${d.w.s.name}, ID ${d.d.no??d.d.id}`,body:<pre className="klm-pre">{R6.rvText(d.d).split('\n').map((l,i)=><div key={i}><i>{i+1}</i>{l}</div>)}</pre>});
  const closeRef=useRef<HTMLButtonElement>(null);
  useEffect(()=>{if(!vw)return;closeRef.current?.focus({preventScroll:true});
    const k=(e:KeyboardEvent)=>{if(e.key==='Escape'){e.preventDefault();setVw(null);}};document.addEventListener('keydown',k);return()=>document.removeEventListener('keydown',k);},[vw]);

  /* ---------------- 분포 그래프(접힘이 처음): 막대 = 구간마다 Defect 수(이 값 범위만 뺀 다른 필터에 맞는 것), 끌기 = 값 범위 필터 */
  const [dOpen,setDOpen]=useState(false),[met,setMet]=useState<RKey>('ca'),[logY,setLogY]=useState(true);
  const hist=useMemo(()=>{const sp=spans[met];if(!dOpen||!sp)return null;const [lo,hi]=sp,w=(hi-lo)/NB,hb=new Array<number>(NB).fill(0);
    for(const d of all){if(!passBut(d,met))continue;const v=d[met];if(!isFinite(v))continue;hb[Math.min(NB-1,Math.max(0,Math.floor((v-lo)/w)))]++;}
    return {lo,w,hb};},[dOpen,met,all,passBut,spans]);
  const metT=RK.find(r=>r[0]===met)!;

  /* ---------------- 저장(최종 목록 엑셀, 사진 zip — 로컬 CAMTEK Defect분류\) */
  const [orig,setOrig]=useState(false),[run,setRun]=useState<{t:string;done:number;n:number}|null>(null),halt=useRef(false),[msg,setMsg]=useState<ReactNode>(null);
  const rootOf=(d:D)=>folds[d.w.scan]?.root;
  async function save(kind:'xlsx'|'zip'){
    const L:[D,number][]=[];dl.forEach((d,i)=>{if(pkOn(d))L.push([d,i+1]);});
    if(!L.length)return notify('최종 목록(☑)이 비어 있습니다. 리스트에서 줄을 ☑ 하세요.','error');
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
  const dot=(d:D)=>d.ph!=='x'?clsColor[d.cls]||MACH_PAL[0]:'var(--grey-600)';
  const tiles=pageItems;

  return <>
    <div className="section-heading"><div><span className="step">CAMTEK</span><h2>Defect 분류</h2></div><span className="count">Lot {fmt(lots.length)}개, Defect {fmt(nDef)}개</span></div>
    <div className="wme-listbar"><p className="hint" style={{margin:0}}>폴더 {folds.length}개 {folds.map(f=><code key={f.root.id} title={f.root.path}>{f.root.name}</code>)}</p>
      <span style={{marginLeft:'auto'}}>{addBtn}</span><button type="button" onClick={onRestart}>⟲ 새로 시작하기</button></div>
    {prog}
    <div className="klm-sum cdc-sum">
      <div>{si('폴더',`${folds.length}개`,'org')}{si('Recipe',strs(chipN.rcp).join(', ')||'-','rev')}{si('µm 환산',pix.join(', ')||'-')}</div>
      <div>{si('Lot',`${fmt(lots.length)}개`)}{si('Slot',`${fmt(nSlot)}개`)}{si('Defect',`${fmt(nDef)}개`)}
        {errs.length>0&&<details className="klm-bad"><summary>경고, 읽지 못한 것 {errs.length}개</summary>{errs.slice(0,300).map((e,k)=><p key={k}>{e}</p>)}</details>}</div>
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
          <input type="search" placeholder="찾기: Lot, Slot, ID, 분류, Zone, 사진 이름 (여러 단어 = 모두 포함)" aria-label="Defect 검색" value={qIn}
            onChange={e=>{const v=e.target.value;setQIn(v);clearTimeout(qT.current);qT.current=window.setTimeout(()=>setQ(v),all.length>100000?700:300);}}
            onKeyDown={e=>{if(e.key==='Enter'){clearTimeout(qT.current);setQ(qIn);}else if(e.key==='Escape'&&qIn){e.preventDefault();e.stopPropagation();clearTimeout(qT.current);setQIn('');setQ('');}}}/></label></div>
        {mode==='list'?<div className="cdc-lb"><div className="klm-dlist" ref={list} tabIndex={0} aria-label="defect 리스트 (↑↓ = 고르기, Space = ☑, Enter = 크게 보기)"
          onScroll={e=>setTop(e.currentTarget.scrollTop)} onKeyDown={listKey}>
          <table className="tbl"><thead><tr><th>☑</th><th className={'cdc-th'+(sort.k?'':' on')} title="원래 순서 (Lot, Slot, ID)" onClick={()=>setSort({k:'',dir:1})}>Lot</th><th>Slot</th><th>ID</th><th>리뷰 결과</th><th>장비 스캔 분류</th>
            {th('ca','Contrast')}{th('area','Area (µm²)')}{th('wid','Width (µm)')}{th('len','Length')}<th>Zone</th><th>Recipe</th><th style={{textAlign:'center'}}>사진</th></tr></thead>
            <tbody>{first>0&&<tr className="sp" aria-hidden="true"><td colSpan={13} style={{height:first*ROW_H}}/></tr>}
              {dl.slice(first,last).map(d=><tr key={d.key} className={(d===sel?'sel':'')+(pkOn(d)?'':' off')} onClick={()=>setSel(d)} onDoubleClick={()=>void openBig(d)}>
                <td><input type="checkbox" className="klm-ck" checked={pkOn(d)} aria-label="최종 목록" onClick={e=>e.stopPropagation()} onChange={()=>flipPk(d)}/></td>
                <td>{d.w.lot}</td><td>{d.w.slot}</td><td>{d.d.no??d.d.id}</td>
                <td title={`${d.cls} ${clsName[d.cls]??''}`}><i className="klm-dot" style={{background:dot(d)}}/>{d.cls}</td><td title={clsName[d.org]}>{d.org}</td>
                <td>{R6.fv(d.ca)}</td><td>{R6.fv(+d.area.toPrecision(6))}</td><td>{R6.fv(+d.wid.toPrecision(6))}</td><td>{R6.fv(d.len)}</td><td title={d.zn}>{d.d.zone}</td><td>{d.rcp}</td>
                <td className="klm-ox" title={PH.find(p=>p[0]===d.ph)![1]}>{PHS[d.ph]}</td></tr>)}
              {last<dl.length&&<tr className="sp" aria-hidden="true"><td colSpan={13} style={{height:(dl.length-last)*ROW_H}}/></tr>}</tbody></table>
          {!dl.length&&<p className="hint" style={{margin:10}}>맞는 Defect 가 없습니다.</p>}
        </div></div>
        :<div className="cdc-gb"><div className="cdc-pager"><button type="button" className="wme-tb" aria-label="앞 쪽" disabled={pg<=0} onClick={()=>setPage(pg-1)}>◀</button>
            <span>{fmt(pg+1)} / {fmt(np)} 쪽</span><button type="button" className="wme-tb" aria-label="다음 쪽" disabled={pg>=np-1} onClick={()=>setPage(pg+1)}>▶</button>
            <span>한 쪽 = {PAGE}개, 사진은 이 쪽만 읽음. 칸 누름 = 크게 보기</span></div>
          <div className="cdc-grid">{tiles.map(d=>{const t=thumbs.get(d.key),img=(ok:boolean,src:string|null|undefined,a:string,why:string)=>!ok?<span>{why}</span>:src?<img src={src} alt={a}/>:<span className="wait">⏳</span>;
            return <div key={d.key} className={'cdc-tile'+(d===sel?' sel':'')+(pkOn(d)?'':' off')} onClick={()=>{setSel(d);void openBig(d);}}>
              <input type="checkbox" className="klm-ck" checked={pkOn(d)} aria-label="최종 목록" onClick={e=>e.stopPropagation()} onChange={()=>flipPk(d)}/>
              <div className="ph">{img(!!d.c,t?.c,'Color','Color 없음')}{img(!!d.g,t?.g,'Gray Crop','Gray 없음')}</div>
              <div className="cap"><i className="klm-dot" style={{background:dot(d)}}/><b>{d.w.lot}/{d.w.slot}</b> ID {d.d.no??d.d.id}, C {R6.fv(d.ca)}</div></div>;})}
            {!dl.length&&<p className="hint" style={{margin:10}}>맞는 Defect 가 없습니다.</p>}</div></div>}
      </div>
      <div className="klm-card cdc-info"><div className="klm-info">{!sel?<><h4 style={{margin:0,fontSize:14}}>사진, 사진 정보</h4><p className="hint" style={{margin:'6px 0 0'}}>리스트 줄을 누르세요. 사진은 누른 Defect 만 읽습니다.</p></>:<>
        <h4 style={{margin:'0 0 8px',fontSize:14}}>ID {sel.d.no??sel.d.id}<em>{sel.w.slot}, Lot {sel.w.lot}</em></h4>
        <div className="cwm-ph2">
          {sel.c?<div className="klm-photo dark"><span>Color</span>{ph.key===sel.key&&ph.color?<button type="button" title="크게 보기" onClick={()=>void openBig(sel)}><img src={ph.color} alt="Color"/></button>:ph.busy?'읽는 중…':'읽지 못함'}</div>
            :<div className="klm-photo"><span className="cwm-ph-t">Color</span>Color 사진 없음</div>}
          {sel.g?<div className="klm-photo dark"><span>Gray Crop (Defect 박스)</span>{ph.key===sel.key&&ph.gray?<button type="button" title="크게 보기" onClick={()=>void openBig(sel)}><img src={ph.gray} alt="Gray Crop"/></button>:ph.busy?'읽는 중…':'읽지 못함'}</div>
            :<div className="klm-photo"><span className="cwm-ph-t">Gray Crop</span>Gray 위치 없음</div>}
        </div>
        <div className="cdc-act"><button type="button" disabled={sel.ph==='x'} onClick={()=>void openBig(sel)}>🗗 크게 보기</button><button type="button" onClick={()=>rvOpen(sel)}>리뷰PC 원문</button></div>
        <dl className="klm-dl2"><dt>☑ 최종 목록</dt><dd>{pkOn(sel)?'☑ 들어감':'☐ 빠짐'} (Space)</dd><dt>Contrast</dt><dd>{R6.fv(sel.ca)}</dd>
          <dt>Area</dt><dd>{R6.fv(+sel.area.toPrecision(6))} µm²</dd><dt>Width</dt><dd>{R6.fv(+sel.wid.toPrecision(6))} µm</dd><dt>Length</dt><dd>{R6.fv(sel.len)}</dd><dt>Zone</dt><dd>{sel.zn}</dd>
          <dt>리뷰 결과</dt><dd>{sel.cls} {clsName[sel.cls]??''}</dd><dt>장비 분류</dt><dd>{sel.org} {clsName[sel.org]??''}</dd><dt>Recipe</dt><dd>{sel.rcp}</dd>
          <dt>die</dt><dd title={R6.dieEq(sel.m)}>{R6.dieTxt(sel.m)}</dd><dt>Color</dt><dd>{sel.c?R6.cleanName(sel.c.c.file):'없음'}</dd><dt>Gray 프레임</dt><dd>{sel.g?R6.cleanName(sel.g.frame.file):'없음'}</dd>
          <dt>폴더</dt><dd>{sel.w.s.name}</dd><dt>µm 환산</dt><dd>{R6.sizePix(sel.w.s).pix}</dd></dl></>}</div></div>
    </div>

    <div className={'klm-flt cdc-distp'+(dOpen?'':' closed')} role="group" aria-label="분포 그래프">
      <div className="klf-head"><button type="button" className="klf-tog" aria-expanded={dOpen} aria-controls="cdcDist" onClick={()=>setDOpen(x=>!x)}>
        <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>분포 그래프</button>
        <span className="note">{dOpen?'막대 = 구간마다 Defect 수 (이 값 범위를 뺀 다른 필터에 맞는 것), 진한 막대 = 고른 범위'
          :flt.r[met][0]!=null||flt.r[met][1]!=null?`${metT[1]} ${flt.r[met][0]??''} ~ ${flt.r[met][1]??''} 고름, 펴면 Contrast, Area, Width, Length 의 구간별 개수`
          :'펴면 Contrast, Area, Width, Length 의 구간별 개수. 막대를 끌면 값 범위 필터가 됩니다'}</span></div>
      <div className="cdc-distb" id="cdcDist" hidden={!dOpen}>
        <div className="wme-bar" role="toolbar" aria-label="분포 도구"><span className="wme"><span className="wme-seg" role="tablist" aria-label="분포 값">
          {RK.map(([k,t,u])=><button key={k} type="button" role="tab" aria-selected={met===k} className={met===k?'on':''} onClick={()=>setMet(k)}>{t}{u?` (${u})`:''}</button>)}</span></span>
          <label className="klf-chip cdc-sm"><input type="checkbox" className="klm-ck" checked={logY} onChange={e=>setLogY(e.target.checked)}/><span className="nm">log 눈금</span></label>
          <button type="button" className="wme-tb" onClick={()=>setFlt(f=>({...f,r:{...f.r,[met]:[null,null]}}))}>범위 풀기</button><span className="wme-zoom">끌기 = 범위 고르기, 두 번 누르기 = 풀기</span></div>
        <div className="wme-canvas cdc-distc">{hist?<Dist hist={hist} label={metT[1]} log={logY} range={flt.r[met]}
          onRange={(a,b)=>setFlt(f=>({...f,r:{...f.r,[met]:[a,b]}}))}/>:<p className="hint" style={{margin:10}}>{metT[1]} 값이 없습니다.</p>}</div>
      </div>
    </div>

    <div className={'klm-flt'+(fOpen?'':' closed')} role="group" aria-label="필터">
      <div className="klf-head"><button type="button" className="klf-tog" aria-expanded={fOpen} aria-controls="cdcFlt" onClick={()=>setFOpen(x=>!x)}>
        <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>필터{fOnN>0&&<em className="klf-n">{fOnN}</em>}</button>
        <span className="note">{noteTxt}</span><button type="button" className="wme-tb" onClick={()=>setFlt(F0())}>필터 지우기</button></div>
      <div className="klf-body" id="cdcFlt" hidden={!fOpen}>
        <div className="frow"><span className="fh">값 범위</span><div className="fb frng">{RK.map(([k,t,u])=><Range key={k} label={t} unit={u} span={spans[k]} v0={flt.r[k][0]} v1={flt.r[k][1]}
          onChange={(a,b)=>setFlt(f=>({...f,r:{...f.r,[k]:[a,b]}}))}/>)}</div></div>
        <div className="frow"><span className="fh">사진</span><div className="fb"><div className="klf-chips">{PH.map(([v,t])=>chip(v,!flt.ph.has(v),t,chipN.ph[v],flipSet('ph',v)))}</div></div></div>
        <div className="frow"><span className="fh">리뷰 결과 (reclassify)</span><div className="fb"><div className="klf-chips">{codes(chipN.cls).map(c=>chip('c'+c,!flt.cls.has(c),`${c} ${clsName[c]??''}`.trim(),chipN.cls[c],flipSet('cls',c),clsColor[c]))}</div></div></div>
        <div className="frow"><span className="fh">장비 스캔 분류 (orgReclassify)</span><div className="fb"><div className="klf-chips">{codes(chipN.org).map(c=>chip('o'+c,!flt.org.has(c),`${c} ${clsName[c]??''}`.trim(),chipN.org[c],flipSet('org',c)))}</div></div></div>
        <div className="frow"><span className="fh">Recipe</span><div className="fb"><div className="klf-chips">{strs(chipN.rcp).map(r=>chip('p'+r,!flt.rcp.has(r),r,chipN.rcp[r],flipSet('rcp',r)))}</div></div></div>
        <div className="frow"><span className="fh">Zone</span><div className="fb"><div className="klf-chips">{strs(chipN.zn).map(z=>chip('z'+z,!flt.zn.has(z),z,chipN.zn[z],flipSet('zn',z)))}</div></div></div>
      </div>
    </div>

    <div className="klm-flt cdc-fin" role="group" aria-label="최종 목록"><div className="klf-body">
      <div className="frow"><span className="fh">최종 목록</span><div className="fb">
        <span className="klm-kind org">☑ {fmt(pkN)} / {fmt(dl.length)}개</span><button type="button" className="wme-tb" onClick={()=>setPkAll(true)}>전체 선택</button>
        <button type="button" className="wme-tb" onClick={()=>setPkAll(false)}>전체 해제</button>
        <label className="klf-chip cdc-sm"><input type="checkbox" className="klm-ck" checked={pkDef} onChange={e=>setPkDef(e.target.checked)}/><span className="nm">처음엔 모두 ☑</span></label>
        <span className="sp"/>
        <button type="button" className="primary" disabled={!!run} onClick={()=>void save('xlsx')}>💾 엑셀 저장 (사진 포함)</button>
        <label className="klf-chip cdc-sm"><input type="checkbox" className="klm-ck" checked={orig} onChange={e=>setOrig(e.target.checked)}/><span className="nm">원본 이미지로 저장</span></label>
        <button type="button" disabled={!!run} onClick={()=>void save('zip')}>🗂 사진 zip</button></div></div>
      {(run||msg)&&<div className="frow"><span className="fh">저장</span><div className="fb">
        {run?<span className="cdc-run" role="status">{run.t} {fmt(run.done)} / {fmt(run.n)}<span className="rb"><i style={{width:`${(run.done/Math.max(1,run.n)*100).toFixed(1)}%`}}/></span>
          <button type="button" className="wme-tb" onClick={()=>{halt.current=true;}}>■ 멈춤</button></span>:<span className="cdc-note" role="status">{msg}</span>}</div></div>}
      <p className="cdc-note" style={{margin:'4px 0 0'}}>저장 = 필터, 검색에 맞고 ☑ 인 Defect 만, 로컬 결과 폴더 CAMTEK Defect분류 (원본 폴더에는 쓰지 않음). 엑셀 열 = 이전 화면 5-3 최종 목록과 같음.</p>
    </div></div>

    {vw&&createPortal(<div className="wm-viewer" role="dialog" aria-modal="true" aria-label={vw.title} onClick={e=>{if(e.target===e.currentTarget)setVw(null);}}><div className="wm-viewer-box klm-vw">
      <div className="wme-dlg-h"><div><h3>{vw.title}<span className="klm-ro">읽기 전용</span></h3><p>{vw.sub}</p></div><button type="button" className="wme-x" ref={closeRef} aria-label="닫기" onClick={()=>setVw(null)}>✕</button></div>
      <div className="wme-dlg-b">{vw.body}</div>
      <div className="wme-dlg-f"><button type="button" onClick={()=>setVw(null)}>닫기</button></div></div></div>,document.body)}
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
  const val=(e:React.PointerEvent)=>{const r=e.currentTarget.getBoundingClientRect(),x=(e.clientX-r.left)*W/r.width;return Math.max(hist.lo,Math.min(hist.lo+span,hist.lo+(x-pl)/iw*span));};
  const [a,b]=br??range;
  // 눈금 = 정수 개수, 겹치면 한 번만(개수가 적을 때 1, 1, 0, 0 이 되지 않게), 자리 = 그 값의 실제 높이
  const grid=[...new Set(Array.from({length:5},(_,t)=>log?Math.round(Math.pow(10,Math.log10(mx+1)*t/4)-1):Math.round(mx*t/4)))].map(v=>({y:pt+ih-Y(v)*ih,v}));
  return <div className="cdc-dist" ref={box}>{W>0&&<svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${label} 분포`}
    onPointerDown={e=>{if(e.button)return;drag.current={v:val(e),x:e.clientX};e.currentTarget.setPointerCapture(e.pointerId);}}
    onPointerMove={e=>{const v=val(e),dg=drag.current;
      if(dg){if(Math.abs(e.clientX-dg.x)>3){const p=[dg.v,v].sort((x,y)=>x-y);setBr([rnd(p[0]),rnd(p[1])]);}return;}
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
