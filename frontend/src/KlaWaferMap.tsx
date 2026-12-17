import {useEffect,useMemo,useRef,useState} from 'react';
import type {ReactNode} from 'react';
import {createPortal} from 'react-dom';
import {desktop,errorText,pickFolders} from './desktop';
import {notify,fail} from './ui';
import {openPath} from './OpenPath';
import {MACH_PAL} from './batchData';
import {PhotoWin} from './KlaPhotoWin';
import type {PwItem} from './KlaPhotoWin';
import './klawafermap.css';

/* KLA › Wafer Map (2026-12-02, 소유자 시안 v18 = 후보 A 그대로, 결정 = docs/feature/이어서_하기.md).
   KLA 스캔 결과(.001 = KLARF 1.2) 폴더를 고르면 하위 폴더의 .001 을 모두 읽어(원본, 리뷰 자동 구분) Lot 하나를 카세트(slot 25 → 1)로 보여 주고,
   고른 wafer 의 defect 를 지도 하나에 겹쳐 그린다. 사진 있음(IMAGECOUNT > 0 + 폴더에 사진) = 분류 색 점, 아니면 회색 점.
   원본은 읽기만(엔진 klamap.py): 폴더 이름 = 탐색기, 파일 이름 = 이 화면 안 읽기 전용 창. 저장 = 로컬 결과 폴더 KLA WaferMap\ 에 PNG + CSV.
   창은 body 로 띄운다(main .panel 의 rise 애니메이션이 남긴 transform 이 fixed 창을 카드 안에 가둠).
   여러 Lot(소유자 12-03 시안 A2 + A3 + A1): 폴더를 여러 개 넣고(+ 폴더 추가, 고르기 창 여러 개, 상위 폴더 하나 = 아래 모두) 지도 = [겹쳐 보기 | 나란히 보기], Lot 마다 ⧉ 새 창.
   Lot = 폴더(소유자 12-03 "넣은 폴더 아래만 읽음, 이름이나 Layer 가 같다고 합치지 않음"): 엔진이 wafer 마다 Lot 폴더, Layer 폴더 경로를 준다(lotDir, layerDir, 넣은 폴더보다 위로 안 감).
   같은 경로 = 같은 Lot, 경로가 다르면 이름(LotID)이 같아도 다른 Lot. 폴더를 나누지도 않는다(폴더 안 LotID 가 여럿이면 알림만). die 배치가 다른 맵 = 맵 A, B 표시, 겹쳐 보기도 맵마다 칸. */

type Kind='org'|'rev'|'unk';
/** lot = .001 LotID(정보), lotDir = Lot 폴더, layerDir = Layer 폴더(리뷰만, 원본 = ''), lotAt = Lot 폴더 만든 날짜, map = die 배치(.001 머리). */
/** key = 파일 서명(경로, 크기, 수정 시각, 확인 필요 결정을 기억하는 열쇠), ts = ResultTimestamp, orient, mirrored = .001 값 그대로. */
type WInfo={id:number;key:string;ts:string;orient:string;mirrored:string;path:string;dir:string;folder:string;file:string;kind:Kind;lot:string;wafer:string;slot:number|null;
  device:string;step:string;station?:string;layer:string;lotDir:string;layerDir:string;lotAt:string;map:{pitch:[number,number];center:[number,number];dies:number}|null;
  n:number;photos:number;size:number;src:string};
type Bad={path:string;folder:string;file:string;why:string;src:string};
/** 엔진 세션 전체: 넣은 폴더(roots), 그 아래 .001 전부(id = 세션 안 번호, 폴더를 빼도 다른 번호는 그대로). */
type Scan={roots:string[];wafers:WInfo[];bad:Bad[];cancelled:boolean;fixes?:Record<string,Fix>};
/* 확인 필요(소유자 12-03 "defect 이 엉뚱한 곳에 갈 수 있으면 오류 메시지 + 사람이 직접 지정"): 결정 = 엔진이 이 PC 에만 기억(klm_fix, 키 = 파일 서명), 원본 폴더에는 쓰지 않음.
   A 중복 = 지도에 사용할 파일 고르기(고를 때까지 그 slot 안 그림, [제외] = 그 slot 모두 뺌), C LotID 섞임, D 폴더 이름 바뀜, E Slot 없음, G Notch DOWN 아님 = 고를 때까지 제외, F Lot 폴더 안 보임 = 이름만(빼지 않음). */
type Fix={t:'wf';dir:string}|{t:'slot';slot:number}|{t:'keep'}|{t:'split'}|{t:'rot'}|{t:'flat'}|{t:'name';name:string}|{t:'use';key:string}|{t:'drop'};
type FixSet=Record<string,Fix|null>;
type IssT='A'|'C'|'D'|'E'|'F'|'G';
/** id = 묶음 하나, keys = 결정을 적을 키(묶음 안 파일마다), fix = 모두 같은 결정이면 그 결정(아니면 null = 확인 필요), lot = 그 Lot 폴더. */
type Issue={t:IssT;id:string;keys:string[];fix:Fix|null;lot:string;ws:WInfo[];lotId?:string};
/** 확인 필요 결정을 적용한 wafer. pend = [중복] 고르기 전, flat = Notch 원본 방향 그대로, rot = Notch 아래로 맞춤(직접 지정), lotName = 사람이 정한 Lot 이름. */
type EW=WInfo&{pend?:boolean;flat?:boolean;rot?:boolean;lotName?:string};
type Added=Scan&{added:number;merged:string[];root:string};
type Hdr={fix?:string;lot:string;wafer:string;slot:number|null;orient:string;mirrored:string;pitch:[number,number]|null;center:[number,number]|null;
  origin:[number,number];diameter:number|null;plan:[number,number][];classes:Record<string,string>};
type Row=[number|null,number|null,number|null,number|null,number|null,number|null,number|null,number|null,number|null,number|null,number|null,number|null,number|null,string,number,number|null,number|null];
/** defect 하나. x, y = 웨이퍼 중심 기준 mm(파일 X, Y ÷ 1000), xr, yr = die 안 µm, photo = 사진 있음(색 점). */
type D={ix:number;n:number;id:number;x:number;y:number;xr:number;yr:number;i:number;j:number;xs:number;ys:number;area:number;ds:number;cls:number;clu:number;ch:number;it:number;img:string;photo:boolean;hay:string};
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
type AxisKey='cls'|'lot'|'slot'|'ch'|'clu';
const AXES:[AxisKey,string][]=[['cls','분류별'],['lot','Lot별'],['slot','Slot별'],['ch','채널별'],['clu','클러스터별']];   // Lot별 = 지도에 Lot 이 2개 넘을 때만
type Item={k:string;name:string;color:string};
const ROW_H=26,PHOTO_AHEAD=200,PHOTO_KEEP=300;   // 사진 미리 받기: 고른 줄 둘레 200장, 손에 쥐는 것 300장까지(한 장 약 0.3 MB)
const two=(n:number)=>String(n).padStart(2,'0'),fmt=(n:number)=>n.toLocaleString('ko-KR');
const nv=(v:number)=>Number.isInteger(v)?fmt(v):String(+v.toFixed(2));
const num=(v:number|null)=>v??NaN;
const dk=(d:{ix:number;n:number})=>d.ix+':'+d.n;
const kindTag=(k:Kind)=>k==='org'?<span className="klm-kind org">원본</span>:k==='rev'?<span className="klm-kind rev">리뷰</span>:<span className="klm-kind unk">알 수 없음</span>;
const slotName=(w:WInfo)=>w.kind!=='rev'&&w.slot!==null?`Slot ${w.slot}, ${w.wafer}`:w.wafer;
const fOn=(f:Flt)=>FK.some(([k])=>f[`${k}0`]!=null||f[`${k}1`]!=null)||f.chOff.size>0||f.clsOff.size>0||f.cluOff.size>0||f.phOff.size>0;
const fCount=(f:Flt)=>FK.filter(([k])=>f[`${k}0`]!=null||f[`${k}1`]!=null).length+[f.phOff,f.clsOff,f.cluOff,f.chOff].filter(x=>x.size).length;

/** Lot 묶음 = 폴더 그대로(엔진 lotDir, layerDir). Layer = 리뷰는 Layer 폴더(같은 Lot 폴더 안), 원본은 Layer 폴더가 없어 Lot 폴더 하나 = 탭 하나(StepID 는 이름표만).
    [중복] = 같은 Layer 폴더(원본 = 같은 Lot 폴더) 안 같은 slot 만. */
type Cas=ReturnType<typeof cassette>;
type Grp={key:string;lotKey:string;lotLabel:string;layer:string;dir:string;org:boolean;kinds:Kind[];ws:EW[];C:Cas;all:Set<number>;order:number[];n:number;map:string};
/** label = 화면 이름(이름이 같은 Lot 폴더가 또 있으면 뒤에 (위 폴더 이름)), ids = 폴더 안 .001 LotID, twin = 같은 이름 Lot 폴더 수. */
type LotG={key:string;name:string;label:string;at:string;ids:string[];layers:Grp[];kinds:Kind[];maps:string[];twin:number;typed:boolean};
const sepAt=(p:string)=>Math.max(p.lastIndexOf('\\'),p.lastIndexOf('/'));   // Windows = \, 시험(리눅스) = /
const baseName=(p:string)=>p.slice(sepAt(p)+1)||p;
const mapSig=(w:WInfo)=>w.map?`${w.map.pitch.map(v=>v.toFixed(1)).join('x')}|${w.map.center.map(v=>v.toFixed(1)).join(',')}|${w.map.dies}`:'';
/** 긴 경로 줄이기(소유자 12-03 ⑦): 드라이브 또는 \\서버 + … + 끝 폴더 2개, 아주 긴 폴더 이름은 가운데를 …(전체 = 마우스 title, 누르면 탐색기). */
export function shortPath(p:string,mid=22,last=36){
  const unc=p.startsWith('\\\\'),parts=(unc?p.slice(2):p).split('\\'),head=(unc?'\\\\':'')+parts[0],rest=parts.slice(1);
  const cut=(t:string,m:number)=>t.length>m?t.slice(0,Math.ceil(m/2)-1)+'…'+t.slice(-Math.floor(m/2)):t;
  const tail=rest.length>3?['…',...rest.slice(-2)]:rest;
  return [head,...tail.map((t,i)=>cut(t,i===tail.length-1?last:mid))].join('\\');
}
const parentOf=(p:string)=>p.slice(0,sepAt(p));
const under=(p:string,r:string)=>{const a=p.toLowerCase(),b=r.toLowerCase();return a===b||a.startsWith(b+'\\')||a.startsWith(b+'/');};
function groupLots(wafers:EW[]):LotG[]{
  const m=new Map<string,Map<string,EW[]>>();
  for(const w of wafers){const k=w.layerDir||'\t'+w.kind;if(!m.has(w.lotDir))m.set(w.lotDir,new Map());const g=m.get(w.lotDir)!;if(!g.has(k))g.set(k,[]);g.get(k)!.push(w);}
  const lots=[...m].map(([lk,g]):LotG=>{
    const layers=[...g].map(([k,ws]):Grp=>{const C=cassette(ws),org=!ws[0].layerDir,steps=[...new Set(ws.map(w=>w.step).filter(Boolean))];
      return{key:lk+'\n'+k,lotKey:lk,lotLabel:'',layer:org?steps.join(', ')||'원본':baseName(k),dir:org?lk:k,org,kinds:[...new Set(ws.map(w=>w.kind))],ws,C,all:new Set(C.placed),
        order:[...C.placed,...C.rest],n:C.placed.reduce((a,ix)=>a+ws.find(w=>w.id===ix)!.n,0),map:mapSig(ws[0])};})
      .sort((a,b)=>+b.org-+a.org||a.layer.localeCompare(b.layer,'ko',{numeric:true}));
    const ws=layers.flatMap(x=>x.ws);
    const nm=ws.find(w=>w.lotName)?.lotName;
    return{key:lk,name:nm??baseName(lk),label:nm??baseName(lk),at:ws[0].lotAt,ids:[...new Set(ws.map(w=>w.lot).filter(Boolean))].sort(),layers,
      kinds:[...new Set(layers.flatMap(x=>x.kinds))],maps:[...new Set(layers.map(x=>x.map).filter(Boolean))],twin:1,typed:!!nm&&!lk.includes('\u0001')};
  }).sort((a,b)=>a.key.localeCompare(b.key,'ko',{numeric:true}));
  for(const L of lots){const tw=lots.filter(x=>x.name.toLowerCase()===L.name.toLowerCase());L.twin=tw.length;
    // 같은 이름 = 뒤에 (위 폴더 이름), 사람이 이름을 정한 카드 = (그 폴더 이름), LotID 로 분리한 카드 = (나온 폴더 이름에서 분리)
    const real=L.key.split('\u0001')[0];
    if(tw.length>1)L.label=`${L.name} (${real!==L.key?baseName(real)+'에서 분리':L.typed?baseName(L.key):baseName(parentOf(L.key))||L.key})`;
    for(const g of L.layers)g.lotLabel=L.label;}
  return lots;
}
const layerName=(w:WInfo)=>w.layerDir?baseName(w.layerDir):w.step||'원본';
/** 확인 필요 결정 적용(차례 = D 폴더, E Slot → G Notch → C LotID → F 이름 → A 중복). ws = 지도, 목록에 쓰는 wafer, iss = 결정할 것 모두(결정한 것 포함). */
function settle(scan:Scan):{ws:EW[];iss:Issue[]}{
  const F=scan.fixes??{},get=(k:string):Fix|null=>F[k]??null,iss:Issue[]=[];
  const same=(keys:string[])=>{const f=get(keys[0]);return f&&keys.every(k=>JSON.stringify(get(k))===JSON.stringify(f))?f:null;};
  const groups=<T,>(xs:T[],key:(x:T)=>string|null)=>{const m=new Map<string,T[]>();for(const x of xs){const k=key(x);if(k===null)continue;const a=m.get(k);if(a)a.push(x);else m.set(k,[x]);}return m;};
  let ws:EW[]=[];
  for(const w0 of scan.wafers){let w:EW={...w0};
    if(w.kind==='unk'){const k='wf:'+w.key,f=get(k);iss.push({t:'D',id:k,keys:[k],fix:f,lot:w.lotDir,ws:[w0]});
      if(f?.t!=='wf')continue;
      // 사람이 고른 폴더 = WaferID 폴더, 그 위 = Layer, 그 위 = Lot(넣은 폴더보다 위로는 안 감)
      // 옆 폴더에 같은 WaferID 원본 .001 이 있음(원본 Lot 안 백업 복사본) = 그 원본과 같은 Lot 자리, 같은 slot [중복] 에서 고름
      const o=scan.wafers.find(v=>v.kind==='org'&&v.wafer===w.wafer&&parentOf(v.dir)===parentOf(w.dir));
      const cl=(p:string)=>under(p,w.src)?p:w.src,layer=cl(parentOf(f.dir));
      w=o?{...w,kind:'org',layerDir:o.layerDir,layer:o.layer,lotDir:o.lotDir}:{...w,layerDir:layer,layer:baseName(layer),lotDir:layer===w.src?w.src:cl(parentOf(layer))};}
    if(w.slot===null){const k='slot:'+w.key,f=get(k);iss.push({t:'E',id:k,keys:[k],fix:f,lot:w.lotDir,ws:[w0]});if(f?.t!=='slot')continue;w.slot=f.slot;}
    ws.push(w);}
  const out=new Set<EW>();
  for(const g of groups(ws,w=>w.orient!=='DOWN'||w.mirrored==='YES'?[w.lotDir,w.layerDir,w.orient,w.mirrored].join('\n'):null).values()){
    const keys=g.map(w=>'notch:'+w.key);iss.push({t:'G',id:'notch:'+keys.join('\n'),keys,fix:same(keys),lot:g[0].lotDir,ws:g});
    for(const w of g){const f=get('notch:'+w.key);if(f?.t==='rot')w.rot=true;else if(f?.t==='flat')w.flat=true;else out.add(w);}}
  for(const [ld,L] of groups(ws.filter(w=>!out.has(w)),w=>w.lotDir)){
    const ids=[...new Set(L.map(w=>w.lot).filter(Boolean))];if(ids.length<2)continue;
    const f0=get('name:'+ld),nm=(f0?.t==='name'?f0.name:baseName(ld)).toLowerCase(),hit=ids.filter(x=>x.toLowerCase()===nm);
    for(const id of hit.length?ids.filter(x=>!hit.includes(x)):ids){const g=L.filter(w=>w.lot===id),keys=g.map(w=>'lot:'+w.key);
      iss.push({t:'C',id:'lot:'+ld+'\n'+id,keys,fix:same(keys),lot:ld,ws:g,lotId:id});
      for(const w of g){const f=get('lot:'+w.key);if(f?.t==='split'){w.lotDir=ld+'\u0001'+id;w.lotName=id;}else if(f?.t!=='keep')out.add(w);}}}
  ws=ws.filter(w=>!out.has(w));
  // F: 넣은 폴더가 Layer 폴더 이하라 Lot 폴더가 안 보임(위 폴더를 넣으면 다시 묶이고 이 이름은 안 씀)
  for(const [ld,L] of groups(ws,w=>w.lotDir.includes('\u0001')?null:w.lotDir)){
    if(!L.some(w=>w.layerDir?w.layerDir===ld:w.dir===ld))continue;
    const k='name:'+ld,f=get(k);iss.push({t:'F',id:k,keys:[k],fix:f,lot:ld,ws:L});if(f?.t==='name')for(const w of L)w.lotName=f.name;else if(f?.t==='drop')for(const w of L)out.add(w);}
  ws=ws.filter(w=>!out.has(w));
  const first=new Set<EW>(),gone=new Set<EW>();
  for(const g of groups(ws,w=>w.slot===null?null:[w.lotDir,w.layerDir||'\t'+w.kind,w.slot].join('\n')).values()){
    if(g.length<2)continue;const id='dup:'+g.map(w=>w.key).sort().join('\n'),f=get(id),use=f?.t==='use'?g.find(w=>w.key===f.key):undefined;
    iss.push({t:'A',id,keys:[id],fix:use||f?.t==='drop'?f:null,lot:g[0].lotDir,ws:g});
    if(use)first.add(use);else if(f?.t==='drop')for(const w of g)gone.add(w);else for(const w of g)w.pend=true;}
  return{ws:[...first,...ws.filter(w=>!first.has(w)&&!gone.has(w))],iss};
}
/** 결정 글. */
function fixText(it:Issue):string{
  const f=it.fix;if(!f)return'';
  switch(f.t){case 'drop':return'제외';case 'keep':return`${baseName(it.lot)} 에 포함`;case 'split':return`${it.lotId} 로 분리`;case 'rot':return'Notch 아래로 맞춤';case 'flat':return'원본 방향 그대로';
    case 'use':{const w=it.ws.find(x=>x.key===f.key);return w?baseName(w.dir):'?';}case 'wf':return`${baseName(f.dir)} (Layer ${baseName(parentOf(f.dir))})`;
    case 'slot':return`Slot ${f.slot}`;case 'name':return f.name;}
}
/** 나란히 보기 칸 수: 2 = 1줄, 3 ~ 4 = 2 × 2, 5 ~ 9 = 3 열, 그 위 = 4 열. */
const gridCols=(n:number)=>n<=2?n:n<=4?2:n<=9?3:4;
/** ⧉ 새 창: 같은 프로그램 화면을 새 창으로(엔진 세션은 같음, 주소 #klm=Lot 폴더). 창 크기, 위치는 사람이 옮김(다른 모니터 가능). */
function lotWindow(key:string){
  const u=new URL(location.href);u.hash='klm='+encodeURIComponent(key);
  if(!window.open(u.href,'klm:'+key,'popup,width=1480,height=960'))notify('새 창을 열지 못했습니다. 창 열기를 막는 설정이 있는지 확인하세요.','error');
}

/** 카세트: cells[0] = slot size … slot 1(빈 slot = null), 같은 slot 의 둘째 파일부터 = dups(새 wafer 로 넣지 않음), slot 없는 파일 = rest. */
function cassette(ws:EW[]){
  const size=Math.max(25,...ws.map(w=>w.slot||0)),cells:(number|null)[]=Array(size).fill(null),dups:number[][]=Array.from({length:size},()=>[]),rest:number[]=[];
  for(const w of ws){const i=w.slot?size-w.slot:-1;if(i<0)rest.push(w.id);else if(cells[i]===null)cells[i]=w.id;else dups[i].push(w.id);}
  const pend=new Set(ws.filter(w=>w.pend).map(w=>w.id));
  return {size,cells,dups,rest,pend,placed:cells.filter((x):x is number=>x!==null&&!pend.has(x))};
}

/* 9번(Notch 방향, 좌우 반전): 그림만 돌린다(점 정보, CSV = 파일 값 그대로). DOWN, NO 만 확인됨 — 나머지 '미확인'. */
const ORIENT=['DOWN','UP','LEFT','RIGHT'];
function notchTag(h:Hdr|null):[string,boolean]{
  if(h?.fix)return[h.fix,false];
  if(!h||!ORIENT.includes(h.orient))return['Notch 미확인',true];
  const base=h.orient==='DOWN'?'Notch ↓':`Notch ${h.orient==='UP'?'위':h.orient==='LEFT'?'왼쪽':'오른쪽'} → 아래로 맞춤, 미확인`;
  return h.mirrored==='YES'?[base+', 좌우 반전, 미확인',true]:[base,h.orient!=='DOWN'];
}
/** .001 원본 값(소유자 12-03): OrientationMarkLocation, CoordinatesMirrored 그대로. 칸 안 wafer 마다 다르면 값마다 장수. */
function notchRaw(hs:Hdr[]):string{
  if(!hs.length)return'';
  const one=(f:(h:Hdr)=>string)=>{const m=new Map<string,number>();for(const h of hs){const v=f(h)||'없음';m.set(v,(m.get(v)||0)+1);}
    return m.size>1?[...m].map(([v,n])=>`${v} ${n}장`).join(', '):[...m.keys()][0];};
  return `.001 OrientationMarkLocation ${one(h=>h.orient)}, CoordinatesMirrored ${one(h=>h.mirrored)}`;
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
type Paint={base:Hdr|null;heads:Map<number,Hdr>;view:View;D:D[];sel:D|null;color:(d:D)=>string;ring?:boolean;dim?:((d:D)=>boolean)|null;skip?:((d:D)=>boolean)|null};
function cssVar(el:Element,name:string,fallback:string){return getComputedStyle(el).getPropertyValue(name).trim()||fallback;}
const realCol=(el:Element,c:string)=>c.startsWith('var(')?cssVar(el,c.slice(4,-1),'#5f6b7a'):c;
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
  const known=new Map<string,string>(),color=(d:D)=>{const c=o.color(d);let v=known.get(c);if(v===undefined){v=realCol(el,c);known.set(c,v);}return v;};
  const pts:Pt[]=[];
  for(const d of o.D){const h=o.heads.get(d.ix);if(!h||!isFinite(d.x)||!isFinite(d.y)||o.skip?.(d))continue;const [x,y]=fwd(h,d.x,d.y);pts.push({d,x:cx+x*sc,y:cy-y*sc});}
  const dm=o.dim;
  pts.sort((a,c)=>(dm?+dm(c.d)-+dm(a.d):0)||+a.d.photo-+c.d.photo);
  for(const p of pts){
    const a=dm&&dm(p.d)?.15:1;g.globalAlpha=a;
    g.beginPath();g.arc(p.x,p.y,p.d.photo?3.6:3,0,Math.PI*2);
    if(!p.d.photo&&o.ring){g.lineWidth=1.6;g.strokeStyle=color(p.d);g.stroke();}
    else{g.fillStyle=color(p.d);if(p.d.photo){g.fill();g.lineWidth=1;g.strokeStyle=surf;g.stroke();}else{g.globalAlpha=a*.8;g.fill();}}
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
export function Range({label,unit,span,v0,v1,onChange}:{label:string;unit:string;span:[number,number]|null;v0:number|null;v1:number|null;onChange:(a:number|null,b:number|null)=>void}){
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

export const SearchIcon=()=><svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="6.8" cy="6.8" r="4.6" fill="none" stroke="currentColor" strokeWidth="1.8"/><path d="M10.3 10.3 14.2 14.2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/></svg>;

/* ------------------------------------------------------------------ 화면 */
/** solo = ⧉ 새 창(그 Lot 만, 폴더 넣기 빼기는 처음 창에서), onClose = 새 창 닫기. */
export function KlaWaferMap({solo,onClose}:{solo?:string;onClose?:()=>void}={}){
  const [root,setRoot]=useState(''),[busy,setBusy]=useState(false),[scan,setScan]=useState<Scan>();
  // 두 창(처음 창, ⧉ 새 창)이 같은 엔진 세션을 봄: 창으로 돌아올 때 다시 받아 다른 창에서 고친 것을 맞춤.
  useEffect(()=>{const get=(first=false)=>void(solo?desktop.connect():Promise.resolve()).then(()=>desktop.request('klm_state').promise)
      .then(r=>{const s=r.klamap as Scan;if(solo||s.wafers.length)setScan(s);}).catch(e=>{if(first)fail(e);});
    if(solo)get(true);const f=()=>get();window.addEventListener('focus',f);return()=>window.removeEventListener('focus',f);},[solo]);
  /** 폴더를 차례로 하나씩 넣음(고르기 창에서 여러 개 = 여러 번). 이미 넣은 폴더 안 = 엔진이 거절, 넣은 폴더를 품은 상위 폴더 = 엔진이 합침. */
  async function add(paths:string[]){
    setBusy(true);let lots=new Set(scan?.wafers.map(w=>w.lotDir));
    try{for(const p of paths){
      try{const r=(await desktop.request('klm_add',{root:p.trim()}).promise).klamap as Added;setScan(r);
        if(r.cancelled){notify(`찾기를 멈췄습니다. ${r.root} 는 넣지 않았습니다.`,'info');break;}
        const fresh=[...new Set(r.wafers.filter(w=>w.src===r.root).map(w=>w.lotDir))].filter(l=>!lots.has(l));lots=new Set(r.wafers.map(w=>w.lotDir));
        notify(`${r.root} 추가: wafer ${fmt(r.added)}장`+(fresh.length?`, Lot 폴더 ${fresh.length}개 (${fresh.map(baseName).join(', ')})`:'')
          +(r.merged.length?`. 먼저 넣은 ${r.merged.join(', ')} 는 이 폴더 안이라 한 폴더로 합쳐 Lot 폴더를 다시 읽음`:''),'ok');
      }catch(e){fail(e);}
    }}finally{setBusy(false);setRoot('');}
  }
  const browse=()=>void pickFolders().then(ps=>{if(ps?.length)void add(ps);});
  async function remove(r:string){try{setScan((await desktop.request('klm_remove',{root:r}).promise).klamap as Scan);}catch(e){fail(e);}}
  async function restart(){try{await desktop.request('klm_clear').promise;}catch(e){fail(e);}setScan(undefined);}
  async function fix(set:FixSet){try{setScan((await desktop.request('klm_fix',{set}).promise).klamap as Scan);}catch(e){fail(e);}}
  const stop=<button type="button" onClick={()=>void desktop.request('klm_stop').promise.catch(()=>undefined)}>찾기 멈춤</button>;
  return <section className="panel wm-panel">
    {!scan?.wafers.length&&!solo&&<>
      <div className="section-heading"><div><span className="step">KLA</span><h2>Wafer Map</h2></div><span className="count">원본 읽기 전용</span></div>
      <p className="hint">폴더를 여러 개 넣을 수 있습니다. 하위 폴더의 .001 을 모두 찾습니다.</p>
      <div className="wme-pickrow">
        <label className="field">폴더 경로<input aria-label="폴더 경로" value={root} onChange={e=>setRoot(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&root.trim())void add([root]);}} placeholder="예: E:\KLA_DATA\2026-07-13\LOT01"/></label>
        <button type="button" disabled={busy} onClick={browse}>📁 찾아보기…</button>
        <button type="button" className="primary" disabled={busy||!root.trim()} onClick={()=>void add([root])}>{busy?'찾는 중…':'Wafer 찾기'}</button>
      </div>
      <ul className="klm-ways"><li><b>여러 폴더 한 번에</b> = 찾아보기 창에서 Ctrl 또는 Shift 를 누른 채 폴더를 여러 개 고름</li>
        <li><b>상위 폴더 하나</b> = 그 아래 Lot 폴더, Layer 폴더를 모두 찾음</li><li><b>더 넣기</b> = 지도 화면의 [+ 폴더 추가] (다른 드라이브, 다른 위치도)</li></ul>
      {busy&&<p className="hint" role="status"><span className="spinner" aria-hidden="true"/> 하위 폴더에서 .001 을 찾는 중입니다. {stop}</p>}
    </>}
    {!!scan?.wafers.length&&<LotView scan={scan} solo={solo} busy={busy} stop={stop} onBrowse={browse} onRemove={r=>void remove(r)} onRestart={()=>void restart()} onFix={x=>void fix(x)} onClose={onClose}/>}
    {solo&&scan&&!settle(scan).ws.some(w=>w.lotDir===solo)&&<p className="hint">Lot 폴더 {solo} 가 처음 창에서 빠졌거나 다시 읽혔습니다. 이 창을 닫으세요.</p>}
  </section>;
}

type Cell={key:string;gs:Grp[];ixs:number[];sig:string;base:Hdr|null;D:D[]};
function LotView({scan,solo,busy,stop,onBrowse,onRemove,onRestart,onFix,onClose}:{scan:Scan;solo?:string;busy:boolean;stop:ReactNode;onBrowse:()=>void;onRemove:(r:string)=>void;onRestart:()=>void;onFix:(x:FixSet)=>void;onClose?:()=>void}){
  const {ws:eff,iss}=useMemo(()=>settle(scan),[scan]);
  const byId=useMemo(()=>new Map(eff.map(w=>[w.id,w])),[eff]);
  const lotsAll=useMemo(()=>groupLots(eff),[eff]);
  // 확인 필요: 묶음마다 Lot 카드(그 Lot 이 지도에 없으면 = 파일 경로를 품은 가장 긴 Lot 폴더, 그것도 없으면 위 [확인 필요] 단추만)
  const issLot=useMemo(()=>{const keys=lotsAll.map(L=>L.key);return(it:Issue)=>keys.includes(it.lot)?it.lot:keys.filter(k=>!k.includes('\u0001')&&under(it.ws[0].path,k)).sort((a,b)=>b.length-a.length)[0]??'';},[lotsAll]);
  const pendN=iss.filter(x=>!x.fix).length,needOf=(key:string)=>iss.filter(x=>!x.fix&&issLot(x)===key).length;
  const [fixOpen,setFixOpen]=useState<string|null|false>(false),seenRoots=useRef('');   // false = 닫힘, null = 모두, 글 = 그 Lot 만
  // 폴더를 넣어 확인할 것이 생기면 바로 창(처음 창만, 나머지 wafer 는 지도에)
  useEffect(()=>{const prev=seenRoots.current.split('\n');seenRoots.current=scan.roots.join('\n');
    if(!solo&&pendN>0&&scan.roots.some(r=>!prev.includes(r)))setFixOpen(null);},[scan.roots,pendN,solo]);
  const lots=useMemo(()=>solo?lotsAll.filter(L=>L.key===solo):lotsAll,[lotsAll,solo]);
  // 맵 A, B: die 배치(DiePitch, 중심, die 수)가 2종 넘을 때만 글자를 붙임
  const mapLetter=useMemo(()=>{const sigs=[...new Set(lotsAll.flatMap(L=>L.layers.flatMap(g=>g.ws.map(mapSig))))].filter(Boolean);
    return new Map(sigs.length>1?sigs.map((x,i)=>[x,String.fromCharCode(65+i)]):[]);},[lotsAll]);
  const gOfIx=useMemo(()=>{const m=new Map<number,Grp>();for(const L of lotsAll)for(const g of L.layers)for(const w of g.ws)m.set(w.id,g);return m;},[lotsAll]);
  // Lot 마다: 고른 Layer 탭(act), 지도에서 뺀 Lot(hide, 처음 = 모두 보임), 펼친 Lot(openLot: null = 처음(첫 Lot), '' = 모두 접음), Layer 마다 고른 wafer(picked, 처음 = 모두).
  const [act,setAct]=useState<Record<string,string>>({}),[hide,setHide]=useState<Set<string>>(()=>new Set());
  const [openLot,setOpenLot]=useState<string|null>(null),[picked,setPicked]=useState<Map<string,Set<number>>>(()=>new Map());
  const [mode,setMode]=useState<'over'|'grid'>('over');
  const grp=(L:LotG)=>L.layers.find(g=>g.key===act[L.key])??L.layers[0];
  const vis=useMemo(()=>lots.filter(L=>!hide.has(L.key)).map(L=>L.layers.find(g=>g.key===act[L.key])??L.layers[0]),[lots,hide,act]);
  const onOf=(g:Grp)=>{const p=picked.get(g.key);return p?new Set([...p].filter(x=>g.all.has(x))):g.all;};
  const LO=openLot===null?lots[0]:lots.find(L=>L.key===openLot),eg=LO?grp(LO):null;
  const C=eg?.C??cassette([]),order=eg?.order??[],on=eg?onOf(eg):new Set<number>();
  const onAll=useMemo(()=>{const s=new Set<number>();for(const g of vis)for(const ix of onOf(g))s.add(ix);return s;},[vis,picked]); // eslint-disable-line react-hooks/exhaustive-deps
  const grid=mode==='grid'&&vis.length>1;
  const [cur,setCur]=useState<number|null>(null),kb=useRef(false),rowRefs=useRef(new Map<number,HTMLDivElement>());
  const [data,setData]=useState<Map<number,WData>>(new Map()),loading=useRef(new Set<number>());
  const [flt,setFlt]=useState<Flt>(F0),[fOpen,setFOpen]=useState(true);
  const [qIn,setQIn]=useState(''),[q,setQ]=useState(''),qT=useRef(0);
  const [sel,setSel]=useState<D|null>(null),[view,setView]=useState<View>({k:1,px:0,py:0});
  const [hover,setHover]=useState<ReactNode>(null),[msg,setMsg]=useState<ReactNode>(null);
  const [cmp,setCmp]=useState<{slot:number;b:number}|null>(null),[vw,setVw]=useState<Viewer|null>(null),[pw,setPw]=useState(0);   // pw = 사진 새 창(0 = 닫힘, 늘면 앞으로)
  const [saving,setSaving]=useState(false);
  // 저장 목록(소유자 12-03): Defect 리스트 ☑ (Space, 사진 새 창도), 엑셀 = 고른 defect 정보 + 사진, zip = 고른 defect 의 사진 원본 파일. 원본은 읽기만.
  const [chk,setChk]=useState<Set<string>>(()=>new Set()),[xlOrig,setXlOrig]=useState(()=>{try{return localStorage.getItem('klm.xlOrig')==='1';}catch{return false;}});
  const [xMsg,setXMsg]=useState<ReactNode>(null);
  const flipChk=(d:D)=>setChk(s=>{const n=new Set(s),k=dk(d);if(n.has(k))n.delete(k);else n.add(k);return n;});
  const [ax,setAx]=useState<AxisKey>('cls'),[hi,setHi]=useState<Set<string>>(()=>new Set()),[hov,setHov]=useState<number|null>(null);
  const [only,setOnly]=useState(()=>{try{return localStorage.getItem('klm.legOnly')==='1';}catch{return false;}});   // 범례 [나머지 숨김](소유자 12-03 ③)
  const axe:AxisKey=ax==='lot'&&vis.length<2?'cls':ax;

  useEffect(()=>{setCur(null);},[eg?.key]);
  function setOnOf(g:Grp,f:(s:Set<number>)=>Set<number>){setPicked(m=>new Map(m).set(g.key,f(new Set(m.get(g.key)??g.all))));}
  const flipLot=(key:string)=>setHide(h=>{const n=new Set(h);if(n.has(key))n.delete(key);else n.add(key);return n;});

  // 지도에 보이는 wafer 의 defect 를 엔진 메모리에서 하나씩 받음(한 번 받은 것은 다시 받지 않음).
  useEffect(()=>{
    let stop=false;
    void (async()=>{for(const ix of onAll){
      if(stop||data.has(ix)||loading.current.has(ix)||!byId.has(ix))continue;loading.current.add(ix);
      try{const r=(await desktop.request('klm_wafer',{id:ix}).promise).klamap as {header:Hdr;rows:Row[]};const w=byId.get(ix)!;
        const D=r.rows.map((x,n)=>{const d:D={ix,n,id:num(x[0]),x:num(x[1])/1000,y:num(x[2])/1000,xr:num(x[3]),yr:num(x[4]),i:num(x[5]),j:num(x[6]),xs:num(x[7]),ys:num(x[8]),
          area:num(x[15]??null),ds:num(x[16]??null),cls:num(x[9]),clu:num(x[10]),ch:num(x[11]),it:num(x[12]),img:x[13],photo:!!x[14],hay:''};
          d.hay=`${baseName(w.lotDir)} ${w.lot} ${layerName(w)} ${w.slot??''} ${w.wafer} ${d.id} ${d.i}, ${d.j} ${d.cls} ${r.header.classes[d.cls]??''} ${d.xs} ${d.ys} ${d.it} ${d.ch} ${d.clu} ${d.photo?'O '+d.img:'X'}`.toLowerCase();return d;});
        setData(m=>new Map(m).set(ix,{h:r.header,D}));
      }catch(e){fail(e);}finally{loading.current.delete(ix);}
    }})();
    return()=>{stop=true;};
  },[onAll,data,byId]);

  const heads=useMemo(()=>{const m=new Map<number,Hdr>();for(const [k,v] of data){const w=byId.get(k);
    m.set(k,w?.flat?{...v.h,orient:'DOWN',mirrored:'NO',fix:'Notch 원본 방향 그대로 (직접 지정)'}:w?.rot?{...v.h,fix:notchTag(v.h)[0].replace(/, 미확인/g,'')+' (직접 지정)'}:v.h);}return m;},[data,byId]);
  const visIx=useMemo(()=>vis.map(g=>[...onOf(g)].filter(ix=>byId.has(ix)).sort((a,b)=>a-b)),[vis,picked,byId]); // eslint-disable-line react-hooks/exhaustive-deps
  const all=useMemo(()=>visIx.flat().flatMap(ix=>data.get(ix)?.D??[]),[visIx,data]);
  const waiting=[...onAll].some(ix=>!data.has(ix));
  // 분류 색 = 지도에 보이는 Lot 들의 분류 번호 차례대로(wafer, Lot 을 바꿔도 같은 번호 = 같은 색), 이름 = ClassLookup.
  const {clsColor,clsName}=useMemo(()=>{const nums=new Set<number>(),names:Record<number,string>={};
    for(const g of vis)for(const w of g.ws){const v=data.get(w.id);if(!v)continue;for(const [k,n] of Object.entries(v.h.classes)){nums.add(+k);names[+k]??=n;}for(const d of v.D)nums.add(d.cls);}
    const col:Record<number,string>={};[...nums].filter(isFinite).sort((a,b)=>a-b).forEach((c,i)=>{col[c]=MACH_PAL[i%MACH_PAL.length];});
    return{clsColor:col,clsName:names};},[vis,data]);
  const gray='var(--grey-600)';

  const pass=useMemo(()=>{const words=q.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return(d:D)=>(!words.length||words.every(t=>d.hay.includes(t)))&&!flt.phOff.has(d.photo?'o':'x')
      &&FK.every(([k,,,f])=>{const v=f(d),a=flt[`${k}0`],b=flt[`${k}1`];return(a==null||v>=a)&&(b==null||v<=b);})
      &&!flt.chOff.has(d.ch)&&!flt.clsOff.has(d.cls)&&!flt.cluOff.has(d.clu>0?'in':'out');},[q,flt]);
  const shown=useMemo(()=>all.filter(pass),[all,pass]);
  const vord=useMemo(()=>new Map(vis.map((g,i)=>[g.key,i])),[vis]);
  const dl=useMemo(()=>[...shown].sort((a,b)=>vord.get(gOfIx.get(a.ix)!.key)!-vord.get(gOfIx.get(b.ix)!.key)!||(byId.get(b.ix)!.slot??-1)-(byId.get(a.ix)!.slot??-1)||a.ix-b.ix||a.id-b.id),[shown,byId,vord,gOfIx]);
  const stats=useMemo(()=>{let p=0;for(const d of shown)if(d.photo)p++;return{n:shown.length,m:all.length,p};},[shown,all]);
  const spans=useMemo(()=>{const o:Record<FKey,[number,number]|null>={x:null,y:null,i:null};
    for(const [k,,,f] of FK){let lo=Infinity,hi=-Infinity;for(const d of all){const v=f(d);if(!isFinite(v))continue;if(v<lo)lo=v;if(v>hi)hi=v;}o[k]=lo<hi?[lo,hi]:null;}return o;},[all]);
  const chipN=useMemo(()=>{const c={ch:{} as Record<number,number>,cls:{} as Record<number,number>,clu:{in:0,out:0} as Record<string,number>,ph:{o:0,x:0} as Record<string,number>};
    for(const d of all){c.ch[d.ch]=(c.ch[d.ch]||0)+1;c.cls[d.cls]=(c.cls[d.cls]||0)+1;c.clu[d.clu>0?'in':'out']++;c.ph[d.photo?'o':'x']++;}return c;},[all]);
  const narrow=fOn(flt)||!!q.trim();
  const channels=useMemo(()=>[...new Set([1,2,3,4,...Object.keys(chipN.ch).map(Number)])].filter(isFinite).sort((a,b)=>a-b),[chipN]);
  // 항목 색: 분류 = 분류 색(늘 같음), Lot = 지도의 Lot 차례, Slot = 지금 지도에 점이 있는 wafer 차례(Lot 차례 → 카세트 25 → 1), 채널 = 채널 번호 차례, 클러스터 = O, X.
  const of=useMemo(():((d:D)=>string)=>axe==='cls'?d=>d.photo?'c'+d.cls:'x':axe==='lot'?d=>'l'+gOfIx.get(d.ix)!.key:axe==='slot'?d=>'w'+d.ix:axe==='ch'?d=>'h'+d.ch:d=>d.clu>0?'in':'out',[axe,gOfIx]);
  const legN=useMemo(()=>{const m=new Map<string,number>();for(const d of shown){const k=of(d);m.set(k,(m.get(k)||0)+1);}return m;},[shown,of]);
  const items=useMemo(()=>{const items:Item[]=[],P=(i:number)=>MACH_PAL[i%MACH_PAL.length];
    if(axe==='cls'){Object.keys(clsColor).map(Number).sort((a,b)=>a-b).forEach(c=>items.push({k:'c'+c,name:`${c} ${clsName[c]??''}`.trim(),color:clsColor[c]}));items.push({k:'x',name:'사진 없음',color:gray});}
    else if(axe==='lot')vis.forEach((g,i)=>items.push({k:'l'+g.key,name:`${g.lotLabel}, ${g.layer}`,color:P(i)}));
    else if(axe==='slot')vis.flatMap(g=>g.order).filter(ix=>legN.get('w'+ix)).forEach((ix,i)=>{const w=byId.get(ix)!,s=w.kind!=='rev'&&w.slot!==null?`${two(w.slot)} ${w.wafer}`:w.wafer;
      items.push({k:'w'+ix,name:vis.length>1?`${gOfIx.get(ix)!.lotLabel}, ${s}`:s,color:P(i)});});
    else if(axe==='ch')channels.forEach((c,i)=>items.push({k:'h'+c,name:`채널 ${c}`,color:P(i)}));
    else items.push({k:'in',name:'클러스터 O',color:P(0)},{k:'out',name:'클러스터 X',color:P(1)});
    return items;},[axe,clsColor,clsName,vis,byId,channels,legN,gOfIx]);
  const col=useMemo(()=>new Map(items.map(x=>[x.k,x.color])),[items]);
  const legItems=items.filter(x=>legN.get(x.k)||x.k==='x');
  const hiOn=new Set([...hi].filter(k=>legN.get(k)));   // 고른 항목 중 지금 점이 있는 것
  // 범례에서 고른 것 = 진하게(나머지 흐리게), [나머지 숨김] 켜면 나머지는 지도에 안 그림. wafer 줄 마우스 = 그 wafer 진하게.
  const legLit=hiOn.size?(d:D)=>hiOn.has(of(d)):null,skip=only&&legLit?(d:D)=>!legLit(d):null;
  const lit=hov!==null&&onAll.has(hov)?(d:D)=>d.ix===hov:skip?null:legLit;

  // 선택한 defect 가 빠지면(wafer 해제, Lot 끄기, 필터) 첫 defect(사진 + 클러스터 → 사진 → 아무것) 로.
  useEffect(()=>{
    if(sel&&onAll.has(sel.ix)&&data.get(sel.ix)?.D[sel.n]===sel&&pass(sel))return;
    let next:D|null=null;
    for(const ok of [(d:D)=>d.photo&&d.clu>0,(d:D)=>d.photo,()=>true]){next=dl.find(ok)??null;if(next)break;}
    setSel(next);
  },[dl,sel,onAll,data,pass]);

  function toggle(ix:number){if(!eg)return;setOnOf(eg,s=>{if(s.has(ix))s.delete(ix);else s.add(ix);return s;});setCur(ix);kb.current=true;}
  useEffect(()=>{if(kb.current&&cur!==null){kb.current=false;rowRefs.current.get(cur)?.focus({preventScroll:true});}},[cur,picked]);
  function rowKey(e:React.KeyboardEvent,ix:number){
    if(e.target!==e.currentTarget)return;
    if(e.key===' '||e.key==='Enter'){e.preventDefault();toggle(ix);return;}
    const k=order.indexOf(ix),to=e.key==='ArrowDown'?order[k+1]:e.key==='ArrowUp'?order[k-1]:undefined;
    if(to===undefined)return;e.preventDefault();kb.current=true;setCur(to);
  }

  /* ---------------- 지도(겹쳐 보기 = 칸 하나, 나란히 보기 = Lot 마다 칸, 확대 이동은 모든 칸 같이) */
  const area=useRef<HTMLDivElement>(null);
  const baseOf=(ixs:number[])=>ixs.map(ix=>heads.get(ix)).find(Boolean)??null;
  const rawOf=(ixs:number[])=>notchRaw(ixs.map(ix=>data.get(ix)?.h).filter((h):h is Hdr=>!!h));
  /** 칸 안 wafer 의 Notch 처리(겹쳐 보기에서 돌려 그린 wafer 가 섞이면 모두 적음). */
  const tagOf=(ixs:number[]):[string,boolean]=>{const m=new Map<string,boolean>();for(const ix of ixs){const h=heads.get(ix);if(h){const [t,u]=notchTag(h);m.set(t,u);}}
    return m.size?[[...m.keys()].join(', '),[...m.values()].some(Boolean)]:notchTag(null);};
  const base=baseOf(visIx.flat());
  /* 칸: 나란히 보기 = Lot 마다, 겹쳐 보기 = 맵(die 배치)마다(소유자 12-03 ② "맵이 다른 Lot 은 구분" — 다른 맵은 겹치지 않음, 같은 맵끼리 겹침). 칸 하나면 머리 없음. */
  const cells:Cell[]=useMemo(()=>{
    if(grid)return vis.map((g,k)=>{const s=new Set(visIx[k]);return{key:g.key,gs:[g],ixs:visIx[k],sig:g.map,base:baseOf(visIx[k]),D:shown.filter(d=>s.has(d.ix))};});
    const by=new Map<string,{gs:Grp[];ixs:number[]}>();
    vis.forEach((g,k)=>{for(const ix of visIx[k]){const sg=mapSig(byId.get(ix)!),e=by.get(sg)??{gs:[],ixs:[]};if(!e.gs.includes(g))e.gs.push(g);e.ixs.push(ix);by.set(sg,e);}});
    if(by.size<=1)return[{key:'one',gs:vis,ixs:visIx.flat(),sig:[...by.keys()][0]??'',base,D:shown}];
    return [...by].sort((a,b)=>(mapLetter.get(a[0])??'').localeCompare(mapLetter.get(b[0])??'')).map(([sg,e])=>{const s=new Set(e.ixs);return{key:'m'+sg,gs:e.gs,ixs:e.ixs,sig:sg,base:baseOf(e.ixs),D:shown.filter(d=>s.has(d.ix))};});
  },[grid,vis,visIx,shown,base,byId,mapLetter,heads]); // eslint-disable-line react-hooks/exhaustive-deps
  const multi=cells.length>1,byMap=multi&&!grid;
  const paint=(b:Hdr|null,D:D[]):Paint=>({base:b,heads,view,D,sel,color:d=>col.get(of(d))||MACH_PAL[0],ring:axe!=='cls',dim:lit&&(d=>!lit(d)),skip});
  const mapName=(sg:string)=>mapLetter.get(sg)?`맵 ${mapLetter.get(sg)}`:'';
  const mapTitle=(sg:string)=>{const w=scan.wafers.find(x=>mapSig(x)===sg)?.map;return w?`die 배치: die ${fmt(w.dies)}개, DiePitch ${(w.pitch[0]/1000).toFixed(3)} × ${(w.pitch[1]/1000).toFixed(3)} mm. 맵이 다르면 겹쳐 보기에서도 칸을 나눔`:'';};
  const mapTag=(sg:string)=>mapLetter.get(sg)?<span key={sg} className="klm-maptag" title={mapTitle(sg)}>{mapName(sg)}</span>:null;
  const cellHead=(c:Cell)=>grid?`${c.gs[0].lotLabel}, ${c.gs[0].layer}`:`${mapName(c.sig)}, ${c.gs.map(g=>`${g.lotLabel} ${g.layer}`).join(', ')}`;
  const pick=(d:D)=>{setSel(d);scrollTo.current=true;};

  /* ---------------- Defect 리스트(보이는 줄만 그림) */
  const list=useRef<HTMLDivElement>(null),[top,setTop]=useState(0),scrollTo=useRef(true);
  const selIdx=sel?dl.indexOf(sel):-1;
  useEffect(()=>{const el=list.current;if(!el||!scrollTo.current||selIdx<0)return;scrollTo.current=false;
    const y=selIdx*ROW_H+30;if(y<el.scrollTop+30||y>el.scrollTop+el.clientHeight-30)el.scrollTop=y-el.clientHeight/2;},[selIdx]);
  const first=Math.max(0,Math.floor(top/ROW_H)-10),last=Math.min(dl.length,first+Math.ceil(440/ROW_H)+20);
  function listKey(e:React.KeyboardEvent){
    if(e.key===' '&&e.target===e.currentTarget){e.preventDefault();if(sel)flipChk(sel);return;}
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
  const dirBtn=(path:string,label:string,full=false)=><button type="button" className="klm-link" title={full?`${path}\n누르면 탐색기에서 폴더 열기`:'탐색기에서 폴더 열기'} onClick={e=>{e.stopPropagation();void openPath(path);}}>{label}</button>;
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
  /** 사진 새 창(소유자 12-03 ④): 열면 지금 고른 defect, 창에서 ↑↓ = 리스트(필터, 검색 그대로)의 사진 있는 줄 차례, 지도, 리스트도 같이 움직임. */
  const selW=sel?byId.get(sel.ix)??null:null;
  function openPhoto(d:D){setSel(d);scrollTo.current=true;setPw(t=>t+1);}
  const phList=dl,phK=sel?phList.indexOf(sel):-1;   // 사진 없는 줄도 차례에 들어감(소유자 12-04)
  const pwItem:PwItem|null=sel&&selW?{key:pkey(sel),name:sel.img||`DEFECTID ${sel.id}`,path:selW.dir+(sel.img?'\\'+sel.img:''),load:()=>photoUrl(sel),checked:chk.has(dk(sel)),
    why:sel.photo?undefined:sel.img?`사진 파일이 폴더에 없음 (${sel.img})`:'.001 에 리뷰 사진이 없는 Defect',
    head:<>{gOfIx.get(sel.ix)?.lotLabel}, {gOfIx.get(sel.ix)?.layer}, {slotName(selW)}, DEFECTID {sel.id}, 분류 <b>{sel.cls} {clsName[sel.cls]??''}</b>, 크기 {sel.xs} × {sel.ys} µm</>,
    ref:<>XSIZE × YSIZE <b>{sel.xs} × {sel.ys} µm</b>{isFinite(sel.area)&&<>, DEFECTAREA <b>{sel.area} µm²</b></>}{isFinite(sel.ds)&&<>, DSIZE <b>{sel.ds} µm</b></>}</>}:null;
  const fileBtn=(label:string,open:()=>void)=><button type="button" className="klm-link" title="읽기 전용으로 열기" onClick={e=>{e.stopPropagation();open();}}>{label}</button>;
  const pathOf=(w:WInfo)=><>{dirBtn(w.dir,w.folder||w.dir)}\{fileBtn(w.file,()=>void openKlarf(w))}</>;

  /* ---------------- 제목 */
  const lotName=(g:Grp)=>`Lot ${g.lotLabel}, ${g.layer}`;
  const title=():[string,ReactNode,WInfo|null]=>{
    if(!vis.length)return['지도에 보이는 Lot 없음','왼쪽 Lot 목록에서 체크하세요',null];
    const n=onAll.size;if(!n)return['선택한 wafer 없음',null,null];
    if(vis.length>1)return[`Lot ${vis.length}개 ${grid?'나란히':'겹쳐'} 보기${byMap?`, 맵 ${cells.length}종이라 맵마다 칸`:''}, wafer ${n}장`,vis.map(g=>`${g.lotLabel} ${g.layer}`).join(', '),null];
    const g=vis[0],ids=visIx[0];
    if(n===1){const w=byId.get(ids[0])!;return[slotName(w),null,w];}
    const allOn=g.C.placed.length===n&&g.C.placed.every(i=>onAll.has(i)),sl=ids.map(i=>byId.get(i)!.slot).filter((s):s is number=>s!==null).sort((a,b)=>b-a);
    return[allOn?`${lotName(g)} 전체, wafer ${n}장`:`${lotName(g)}, wafer ${n}장`,allOn?null:sl.length>8?`slot ${sl.slice(0,8).join(', ')} 외 ${sl.length-8}장`:sl.length?`slot ${sl.join(', ')}`:null,null];
  };
  const [tText,tSub,tOne]=title();

  /* ---------------- 저장(보이는 지도 PNG + 보이는 defect CSV, 로컬 KLA WaferMap\). 나란히 보기 = 칸 모두 한 장 + 아래 범례 띠 */
  async function save(){
    const el=area.current;if(!el)return;const W=el.clientWidth,H=el.clientHeight;if(!W||!H)return;setSaving(true);
    try{
      const font=getComputedStyle(el).fontFamily,t1=cssVar(el,'--text-1','#1f2937'),t2=cssVar(el,'--text-2','#5f6b7a'),line=cssVar(el,'--line','#e6ebf0'),surf=cssVar(el,'--bg-surface','#fff');
      const leg=legItems.filter(x=>!skip||hiOn.has(x.k)).map(x=>[realCol(el,x.color),x.name,legN.get(x.k)||0,hiOn.size>0&&!hiOn.has(x.k)] as const),note=axe!=='cls',axn=AXES.find(a=>a[0]===axe)![1]+(skip?', 고른 것만':'');
      const c=document.createElement('canvas'),g=c.getContext('2d')!;
      if(!multi){
        c.width=W*2;c.height=H*2;g.scale(2,2);paintMap(g,W,H,{...paint(base,shown),sel:null},el);
        g.fillStyle=t1;g.font=`700 14px ${font}`;g.fillText(tText,12,22);
        const [nt]=tagOf(cells[0].ixs);g.font=`700 12px ${font}`;g.fillStyle=t2;g.fillText(nt,12,H-28);g.font=`12px ${font}`;g.fillText(rawOf(cells[0].ixs),12,H-12);
        const lw=190,lh=26+leg.length*17+(note?17:0),lx=W-lw-10;g.fillStyle=surf;g.strokeStyle=line;g.fillRect(lx,10,lw,lh);g.strokeRect(lx+.5,10.5,lw,lh);
        g.font=`700 12px ${font}`;g.fillStyle=t1;g.fillText(`범례, ${axn}`,lx+10,27);g.font=`12px ${font}`;
        leg.forEach(([col,txt,n,dim],k)=>{const y=44+k*17;g.globalAlpha=dim?.4:1;g.fillStyle=col;g.beginPath();g.arc(lx+14,y-4,4.5,0,Math.PI*2);g.fill();g.fillStyle=t1;g.fillText(txt.length>20?txt.slice(0,19)+'…':txt,lx+26,y);
          g.fillStyle=t2;const s=fmt(n);g.fillText(s,lx+lw-10-g.measureText(s).width,y);});
        g.globalAlpha=1;if(note){g.fillStyle=t2;g.fillText('● 사진 있음, ○ 사진 없음',lx+10,44+leg.length*17);}
      }else{
        // 범례 띠: 제목 한 줄 + 항목을 왼쪽부터 흘려 놓음
        g.font=`12px ${font}`;const pos:[number,number][]=[];let x=12,y=48;
        for(const [,txt,n] of leg){const w=26+g.measureText(txt).width+8+g.measureText(fmt(n)).width+18;if(x+w>W-12){x=12;y+=18;}pos.push([x,y]);x+=w;}
        const band=y+(note?36:18),cols=gridCols(cells.length),rows=Math.ceil(cells.length/cols),GAP=8,HEAD=26,cw=(W-GAP*(cols-1))/cols,ch=(H-GAP*(rows-1))/rows;
        c.width=W*2;c.height=(H+band)*2;g.scale(2,2);g.fillStyle=surf;g.fillRect(0,0,W,H+band);
        cells.forEach((cl,k)=>{const cx=(k%cols)*(cw+GAP),cy=Math.floor(k/cols)*(ch+GAP);
          g.save();g.translate(cx,cy);g.beginPath();g.rect(0,0,cw,ch);g.clip();g.translate(0,HEAD);
          paintMap(g,cw,ch-HEAD,{...paint(cl.base,cl.D),sel:null},el);g.translate(0,-HEAD);
          g.font=`12px ${font}`;const s=`wafer ${cl.ixs.length}장, defect ${fmt(cl.D.length)}`,sw=g.measureText(s).width;
          g.fillStyle=surf;g.fillRect(0,0,cw,HEAD);g.fillStyle=t1;g.font=`700 13px ${font}`;let h=cellHead(cl);while(h.length>4&&g.measureText(h).width>cw-sw-28)h=h.slice(0,-2);
          g.fillText(h===cellHead(cl)?h:h+'…',8,18);g.font=`12px ${font}`;g.fillStyle=t2;g.fillText(s,cw-8-sw,18);
          g.fillText(tagOf(cl.ixs)[0],8,ch-24);g.fillText(rawOf(cl.ixs),8,ch-10);g.strokeStyle=line;g.lineWidth=1;g.strokeRect(.5,.5,cw-1,ch-1);g.restore();});
        g.translate(0,H);g.fillStyle=t1;g.font=`700 14px ${font}`;g.fillText(tText,12,22);g.font=`700 12px ${font}`;g.fillText(`범례, ${axn}`,W-12-g.measureText(`범례, ${axn}`).width,22);g.font=`12px ${font}`;
        leg.forEach(([col,txt,n,dim],k)=>{const [lx,ly]=pos[k];g.globalAlpha=dim?.4:1;g.fillStyle=col;g.beginPath();g.arc(lx+5,ly-4,4.5,0,Math.PI*2);g.fill();g.fillStyle=t1;g.fillText(txt,lx+16,ly);
          g.fillStyle=t2;g.fillText(fmt(n),lx+16+g.measureText(txt).width+8,ly);});
        g.globalAlpha=1;if(note){g.fillStyle=t2;g.fillText('● 사진 있음, ○ 사진 없음',12,y+22);}
      }
      const png=c.toDataURL('image/png').split(',')[1],w=tOne,g0=vis[0];
      const name=w?`${gOfIx.get(w.id)!.lotLabel}_${layerName(w)}_S${w.slot??'-'}_${w.wafer}`:vis.length>1?`Lot${vis.length}개_${grid?'나란히':'겹쳐'}_${vis.map(x=>x.lotLabel).join('_')}`:`${g0.lotLabel}_${g0.layer}_wafer${onAll.size}장`;
      const r=(await desktop.request('klm_save',{name:name.replace(/[\\/:*?"<>|]/g,'_').slice(0,120),png,picks:shown.map(d=>[d.ix,d.n])}).promise).klamap as {png:string;csv:string;folder:string};
      const fn=(p:string)=>p.split(/[\\/]/).pop();
      setMsg(<>{narrow?`필터 적용 defect ${fmt(stats.n)}개, `:''}저장함: {dirBtn(r.folder,'KLA WaferMap')}\<code>{fn(r.png)}</code>, <code>{fn(r.csv)}</code></>);
      notify(`저장했습니다: ${fn(r.png)}, ${fn(r.csv)}`,'ok');
    }catch(e){fail(e);}finally{setSaving(false);}
  }

  /* ---------------- 고른 defect 저장(엑셀 = 정보 + 사진, zip = 사진 원본 파일 그대로). 저장 = 필터, 검색에 맞고 ☑ 인 줄(5-3 최종 목록과 같은 규칙), 엔진이 로컬 KLA WaferMap\ 에만 씀 */
  const picks=useMemo(()=>dl.filter(d=>chk.has(dk(d))),[dl,chk]),chkOut=chk.size-picks.length;
  const setXo=(on:boolean)=>{setXlOrig(on);try{localStorage.setItem('klm.xlOrig',on?'1':'0');}catch{/* 이번만 */}};
  /** 엑셀용 줄인 사진(폭 640 px 이하 JPEG, base64). 사진은 리스트 사진과 같은 길(photoUrl)로 받음. */
  async function shrinkJpeg(d:D):Promise<string|null>{
    const u=await photoUrl(d);if(!u)return null;
    const im=new Image();im.src=u;await im.decode();
    const k=Math.min(1,640/im.naturalWidth),c=document.createElement('canvas');c.width=Math.max(1,Math.floor(im.naturalWidth*k));c.height=Math.max(1,Math.floor(im.naturalHeight*k));
    c.getContext('2d')!.drawImage(im,0,0,c.width,c.height);return c.toDataURL('image/jpeg',0.85).split(',')[1]??null;
  }
  async function exportPicks(kind:'xlsx'|'zip'){
    const P=kind==='zip'?picks.filter(d=>d.photo):picks;if(!P.length)return;
    const L=[...new Set(P.map(d=>gOfIx.get(d.ix)!.lotLabel))],name=`${L.length>2?`Lot${L.length}개`:L.join('_')}_defect${P.length}개${kind==='zip'?'_사진':''}`;
    setSaving(true);setXMsg(null);
    try{if(kind==='xlsx'&&!xlOrig){const ph=P.filter(d=>d.photo);   // 엔진은 Pillow 가 없어 못 줄임: 화면이 줄여 klm_put, 못 줄인 사진 = 엔진이 원본을 넣음
        for(let k=0;k<ph.length;k++){setXMsg(`사진 줄이는 중 ${fmt(k+1)} / ${fmt(ph.length)}`);
          const data=await shrinkJpeg(ph[k]).catch(()=>null);
          if(data)await desktop.request('klm_put',{id:ph[k].ix,n:ph[k].n,data}).promise.catch(()=>undefined);}
        setXMsg('엑셀 만드는 중');}
      const r=(await desktop.request('klm_export',{kind,name:name.replace(/[\\/:*?"<>|]/g,'_').slice(0,100),picks:P.map(d=>[d.ix,d.n]),orig:kind==='xlsx'&&xlOrig,labels:Object.fromEntries([...new Set(P.map(d=>d.ix))].map(ix=>{const w=byId.get(ix)!;return[ix,[gOfIx.get(ix)!.lotLabel,layerName(w),w.slot]];}))}).promise).klamap as {path:string;folder:string;photos:number;miss:number};
      const fn=r.path.split(/[\\/]/).pop();
      setXMsg(<>저장함: {dirBtn(r.folder,'KLA WaferMap')}\<code>{fn}</code>, defect {fmt(P.length)}개, 사진 {fmt(r.photos)}장{kind==='xlsx'?(xlOrig?' (원본)':' (줄인 사진)'):' (원본 파일 그대로)'}{r.miss?`, 읽지 못한 사진 ${r.miss}장`:''}</>);
      notify(`저장했습니다: ${fn}`,'ok');
    }catch(e){fail(e);}finally{setSaving(false);}
  }

  /* ---------------- 창 닫기(Esc), 처음 초점 = ✕ */
  const closeRef=useRef<HTMLButtonElement>(null),fixClose=useRef<HTMLButtonElement>(null),dupRet=useRef<number|null>(null);
  const topWin=vw?'vw':cmp?'cmp':fixOpen!==false?'fix':'';
  useEffect(()=>{if(topWin)(topWin==='fix'?fixClose:closeRef).current?.focus({preventScroll:true});},[topWin]);
  useEffect(()=>{if(!topWin)return;
    const k=(e:KeyboardEvent)=>{if(e.key!=='Escape')return;e.preventDefault();if(topWin==='vw')setVw(null);else if(topWin==='cmp')closeCmp();else setFixOpen(false);};
    document.addEventListener('keydown',k);return()=>document.removeEventListener('keydown',k);}); // eslint-disable-line react-hooks/exhaustive-deps
  function closeCmp(){const s=dupRet.current;setCmp(null);requestAnimationFrame(()=>{if(s!==null)document.querySelector<HTMLButtonElement>(`.klm-dup[data-dup="${s}"]`)?.focus({preventScroll:true});});}

  const mine=solo?scan.wafers.filter(w=>w.lotDir===solo):scan.wafers;
  const kinds=(k:Kind)=>mine.filter(w=>w.kind===k).length;
  const dupN=lots.reduce((a,L)=>a+L.layers.reduce((b,g)=>b+g.C.dups.reduce((c,d)=>c+d.length,0),0),0);
  const fn=fCount(flt);
  const cnt=(w:WInfo)=>w.n?<span className="klm-cnt"><span><i className="klm-dot" style={{background:'var(--accent)'}}/>{fmt(w.photos)}</span><span><i className="klm-dot" style={{background:gray}}/>{fmt(w.n-w.photos)}</span></span>:<span className="klm-cnt">없음</span>;
  const openCmp=(i:number)=>{dupRet.current=i;setCmp({slot:i,b:0});};
  const row=(ix:number,sn:string,i:number)=>{const w=byId.get(ix)!,nd=i>=0?C.dups[i].length:0,pd=C.pend.has(ix);
    return <div key={ix} ref={el=>{if(el)rowRefs.current.set(ix,el);else rowRefs.current.delete(ix);}} className={'klm-row'+(on.has(ix)?' on':'')+(ix===cur?' cur':'')+(pd?' pend':'')}
      role="option" aria-selected={on.has(ix)} tabIndex={ix===(cur??order[0])?0:-1} title={pd?`같은 slot 에 .001 ${nd+1}개, 지도에 사용할 파일을 고를 때까지 그리지 않음`:(w.folder?w.folder+'\\':'')+w.file}
      onClick={()=>pd?openCmp(i):toggle(ix)} onKeyDown={e=>{if(pd&&e.target===e.currentTarget&&(e.key===' '||e.key==='Enter')){e.preventDefault();openCmp(i);}else rowKey(e,ix);}}
      onMouseEnter={()=>setHov(ix)} onMouseLeave={()=>setHov(h=>h===ix?null:h)}>
      <input type="checkbox" className="klm-ck" checked={on.has(ix)} disabled={pd} aria-label={w.wafer} tabIndex={-1} onClick={e=>e.stopPropagation()} onChange={()=>toggle(ix)}/>
      <span className="sn">{sn}</span>
      <span className="klm-id"><b>{w.wafer}</b>{w.station&&<em title="호기">{w.station}</em>}{nd>0&&<button type="button" className={'klm-dup'+(pd?' pend':'')} data-dup={i} title={pd?'지도에 사용할 파일 고르기 (비교 창)':`같은 ${eg?.org?'Lot':'Layer'} 폴더 안 같은 slot 에 .001 이 ${nd+1}개, 눌러서 비교`}
        onClick={e=>{e.stopPropagation();openCmp(i);}}>{pd?'중복, 고르기':'중복'}</button>}</span>{pd?<span className="klm-cnt">그리지 않음</span>:cnt(w)}</div>;};
  const chip=(key:string,on:boolean,label:string,n:number,flip:()=>void,dot?:string)=><label key={key} className={'klf-chip'+(on?'':' off')}>
    <input type="checkbox" className="klm-ck" checked={on} aria-label={label} onChange={flip}/>{dot&&<i className="klm-dot" style={{background:dot}}/>}<span className="nm">{label}</span><em>{fmt(n||0)}</em></label>;
  const flip=<T,>(k:'chOff'|'clsOff'|'cluOff'|'phOff',v:T)=>()=>setFlt(f=>{const s=new Set(f[k] as Set<T>);if(s.has(v))s.delete(v);else s.add(v);return{...f,[k]:s};});
  const noteTxt=narrow?`${fOn(flt)&&q.trim()?'필터, 검색':fOn(flt)?'필터':'검색'}에 맞는 defect ${fmt(stats.n)} / ${fmt(stats.m)}개`:`필터 없음, defect ${fmt(stats.m)}개`;
  const winBtn=(key:string,label:string)=>!solo&&<button type="button" className="klm-win" title={`Lot ${label} 을 새 창으로 (다른 모니터로 옮겨 나란히)`} aria-label={`Lot ${label} 새 창`}
    onClick={e=>{e.stopPropagation();lotWindow(key);}}>⧉</button>;
  const kindTags=(ks:Kind[])=><>{ks.map(k=><span key={k}>{kindTag(k)}</span>)}</>;
  const lotDot=(g:Grp)=>axe==='lot'&&col.get('l'+g.key)?<i className="klm-dot" style={{background:col.get('l'+g.key)}}/>:null;
  const rootN=(r:string)=>scan.wafers.filter(w=>w.src===r).length;
  const [nt,nunk]=tagOf(cells[0]?.ixs??[]);
  const flipOnly=(on:boolean)=>{setOnly(on);try{localStorage.setItem('klm.legOnly',on?'1':'0');}catch{/* 이번만 */}};
  const legend=(flat:boolean)=>onAll.size>0&&<div className={'klm-leg'+(flat?' flat':'')}>
    <div className="klm-leg-h"><b>범례, {AXES.find(a=>a[0]===axe)![1]}</b>
      <label className={'klm-sw'+(only?' on':'')} title="켜면 범례에서 고른 항목의 점만 지도에 그립니다 (고른 항목이 없으면 모두). 끄면 나머지는 흐리게.">
        <input type="checkbox" role="switch" aria-checked={only} checked={only} onChange={e=>flipOnly(e.target.checked)}/><i aria-hidden="true"/>나머지 숨김</label></div>
    <ul className="klm-legend" aria-label="범례 (누르면 고름, 여러 개 가능, 다시 누르면 뺌)">
    {legItems.map(x=><li key={x.k} className={hiOn.size&&!hiOn.has(x.k)?'dim':''}><button type="button" aria-pressed={hiOn.has(x.k)} title={x.name+(hiOn.has(x.k)?', 다시 누르면 뺌':', 누르면 고름 (여러 개 가능)')}
      onClick={()=>setHi(h=>{const n=new Set(h);if(n.has(x.k))n.delete(x.k);else n.add(x.k);return n;})}><i style={{background:x.color}}/><span>{x.name}</span><em>{fmt(legN.get(x.k)||0)}</em></button></li>)}</ul>
    {only&&!hiOn.size&&<p className="klm-leg-note">범례 줄을 누르면 그 항목만 보입니다</p>}
    {axe!=='cls'&&<p className="klm-leg-note">● 사진 있음, ○ 사진 없음</p>}</div>;
  const paneEl=(c:Cell)=><MapPane key={c.key} {...paint(c.base,c.D)} setView={setView} onHover={setHover} onPick={pick}/>;
  const stat=(label:string,value:ReactNode,cls='')=><span className={'klm-st'+(cls?' '+cls:'')}><i>{label}</i><b>{value}</b></span>;

  return <>
    <div className="section-heading"><div><span className="step">KLA</span><h2>Wafer Map</h2></div>
      <span className="count">{solo?`새 창, Lot ${lots[0]?.label??baseName(solo)}`:`Lot 폴더 ${lots.length}개, wafer ${fmt(scan.wafers.length)}장`}</span></div>
    {!solo?<div className="klm-roots" role="group" aria-label="불러온 폴더"><span className="klm-bar-l">불러온 폴더 {scan.roots.length}개</span>
      {scan.roots.map(r=><span key={r} className="klm-root"><span aria-hidden="true">📁</span><code>{dirBtn(r,shortPath(r),true)}</code><em>{fmt(rootN(r))}장</em>
        <button type="button" className="klm-x" aria-label={`${r} 빼기`} title="목록에서 빼기 (원본 폴더는 그대로)" onClick={()=>onRemove(r)}>✕</button></span>)}
      <button type="button" className="primary klm-add" disabled={busy} onClick={onBrowse}>{busy?'찾는 중…':'+ 폴더 추가'}</button>{busy&&stop}
      {pendN>0?<button type="button" className="klm-need" onClick={()=>setFixOpen(null)}>확인 필요 {pendN}</button>
        :iss.length>0&&<button type="button" className="wme-tb" title="확인 필요 창에서 정한 것 보기, 바꾸기" onClick={()=>setFixOpen(null)}>확인한 것 {iss.length}개</button>}
      <button type="button" style={{marginLeft:'auto'}} onClick={onRestart}>⟲ 새로 시작하기</button></div>
    :<div className="klm-roots"><span className="klm-kind rev">새 창</span><span className="hint" style={{margin:0}}>Lot {lots[0]?.label??baseName(solo)} 만 보입니다. 폴더 넣기, 빼기는 처음 창에서 합니다.</span>
      <button type="button" style={{marginLeft:'auto'}} onClick={()=>onClose?onClose():window.close()}>창 닫기</button></div>}
    <div className="klm-sum">
      <div>{kindTag('org')} {kinds('org')}장 {kindTag('rev')} {kinds('rev')}장 {kinds('unk')>0&&<>{kindTag('unk')} {kinds('unk')}장</>} {dupN>0&&<><span className="klm-kind unk">중복</span> {dupN}개</>}</div>
      <div>{!solo&&scan.bad.length>0&&<details className="klm-bad"><summary>읽지 못한 파일 {scan.bad.length}개</summary>
        {scan.bad.map((b,k)=><p key={k}><code>{dirBtn(b.folder,b.folder.slice(b.src.length).replace(/^[\\/]/,'')||b.folder)}\{fileBtn(b.file,()=>void openBad(k))}</code>: {b.why}</p>)}</details>}</div>
    </div>
    <div className="klm-two" style={{['--maph' as string]:'600px'}}>
      <div className="klm-side"><div className="klm-lots">
        {lots.length>1&&<div className="klm-lots-h"><b>Lot 폴더 {lots.length}개</b><span>지도에 {vis.length}개</span>
          <button type="button" className="wme-tb" onClick={()=>setHide(new Set())}>모두 보기</button><button type="button" className="wme-tb" onClick={()=>setHide(new Set(lots.map(L=>L.key)))}>모두 끄기</button></div>}
        {lots.map(L=>{const g=grp(L),open=L===LO,onMap=!hide.has(L.key),gon=onOf(g),many=L.layers.length>1,lab=g.org?'StepID':'Layer';
          const wv=gon.size!==g.C.placed.length?`${gon.size} / ${g.C.placed.length}장`:`${g.C.placed.length}장`;
          return <div key={L.key} className={'klm-lot'+(open?' open':'')+(onMap?'':' off')}>
            <div className="klm-lot-head">
              {!solo&&<input type="checkbox" className="klm-ck" checked={onMap} aria-label={`Lot ${L.label} 지도에 보기`} title="지도에 보기" onChange={()=>flipLot(L.key)}/>}
              <button type="button" className="klm-lot-name" aria-expanded={open} onClick={()=>setOpenLot(o=>(o===null?lots[0]?.key:o)===L.key?'':L.key)}
                title={open?'누르면 접기':'누르면 wafer 목록 펼치기'}><span className="klm-caret" aria-hidden="true"/>
                {lotDot(g)}<b>{L.label}</b>{kindTags(L.kinds)}{L.maps.map(mapTag)}</button>
              {needOf(L.key)>0&&<button type="button" className="klm-need sm" onClick={()=>setFixOpen(L.key)}>확인 필요 {needOf(L.key)}</button>}
              {winBtn(L.key,L.label)}</div>
            <div className="klm-lot-meta">
              {many&&stat(lab,`${L.layers.length}개`)}
              <span className="klm-st-g" title={many?`지도에 보이는 ${lab} = ${g.layer}. 아래 숫자는 이 ${lab} 것`:undefined}>
                {stat(many?'지도에':lab,g.layer,'now')}{stat('wafer',wv)}{stat('defect',fmt(g.n))}</span></div>
            <div className="klm-lot-dir"><span className="p"><span aria-hidden="true">📁</span>{dirBtn(L.key.split('\u0001')[0],shortPath(L.key.split('\u0001')[0],9,24),true)}</span><span className="at" title="Lot 폴더를 만든 날짜 (Windows 폴더 속성)">폴더 생성 {L.at}</span></div>
            {L.typed&&<p className="klm-lot-note">Lot 이름 = 직접 적음 (폴더 {baseName(L.key)})</p>}
            {L.key.includes('\u0001')&&<p className="klm-lot-note">폴더 {baseName(L.key.split('\u0001')[0])} 안 LotID {L.name} wafer 만 따로 (직접 지정)</p>}
            {L.ids.length>1?<p className="klm-lot-note">.001 LotID {L.ids.length}개, {L.label} 에 포함: {L.ids.join(', ')}</p>
              :L.ids[0]&&L.ids[0].toLowerCase()!==L.name.toLowerCase()?<p className="klm-lot-note">.001 LotID = {L.ids[0]}</p>:null}
            {open&&<>
              {many&&<div className="klm-layers-w"><span className="klm-layers-l">{lab} 고르기, 지도에 1개</span>
                <div className="klm-layers" role="tablist" aria-label={`Lot ${L.label} ${lab}`}>{L.layers.map(x=><button key={x.key} type="button" role="tab" aria-selected={x===g}
                  className={x===g?'on':''} title={`${x.dir}, wafer ${x.C.placed.length}장`}
                  onClick={()=>setAct(a=>({...a,[L.key]:x.key}))}>{x===g&&<span className="ck" aria-hidden="true">✓</span>}{x.layer}{L.kinds.length>1&&<i className={'klm-k '+x.kinds[0]}>{x.org?'원본':'리뷰'}</i>}{x.map!==L.maps[0]&&mapTag(x.map)}<em>{x.C.placed.length}</em></button>)}</div></div>}
              <div className="klm-tools"><button type="button" className="wme-tb" onClick={()=>setOnOf(g,()=>new Set(g.C.placed))}>전체 선택</button>
                <button type="button" className="wme-tb" onClick={()=>setOnOf(g,()=>new Set())}>전체 해제</button><em>{gon.size}장 선택</em></div>
              <div className="klm-rows" role="listbox" aria-label="wafer" aria-multiselectable="true">
                {C.cells.map((ix,i)=>ix===null?<div key={'e'+i} className="klm-row empty" aria-label={`slot ${two(C.size-i)} 없음`}/>:row(ix,two(C.size-i),i))}
                {C.rest.map(ix=>row(ix,'–',-1))}</div>
            </>}
          </div>;})}
      </div></div>
      <div className="klm-mapcol">
        <header className="wme-head"><div className="wme-title"><h3>{tText}</h3>{tOne?<p>{pathOf(tOne)}</p>:tSub?<p>{tSub}</p>:null}</div>
          <div className="wme-actions"><button type="button" className="primary" disabled={!onAll.size||saving||waiting} onClick={()=>void save()}>{saving?'저장 중…':'💾 저장'}</button></div></header>
        <div className="wme-bar" role="toolbar" aria-label="지도 도구">
          {vis.length>1&&<><span className="klm-bar-l">보기</span><div className="wme-seg" role="radiogroup" aria-label="보기 방식">{([['over','겹쳐 보기'],['grid','나란히 보기']] as const).map(([k,t])=>
            <button key={k} type="button" role="radio" aria-checked={mode===k} className={mode===k?'on':''} onClick={()=>setMode(k)}>{t}</button>)}</div><span className="wme-sep" aria-hidden="true"/></>}
          <span className="klm-bar-l">구분</span>
          <div className="wme-seg" role="radiogroup" aria-label="구분 기준">{AXES.filter(([k])=>k!=='lot'||vis.length>1).map(([k,t])=><button key={k} type="button" role="radio" aria-checked={axe===k} className={axe===k?'on':''}
            onClick={()=>{setAx(k);setHi(new Set());}}>{t}</button>)}</div><span className="wme-sep" aria-hidden="true"/>
          <button type="button" className="wme-tb" title="휠 = 확대, 끌기 = 이동" onClick={()=>setView({k:1,px:0,py:0})}>⤢ 전체 보기</button>
          <span className="wme-zoom">확대 {view.k.toFixed(1)}×{multi?', 칸 모두 같이':''}</span></div>
        {byMap&&<p className="klm-bymap">die 배치가 다른 맵 {cells.length}종: 다른 맵은 겹치지 않고 맵마다 칸 (같은 맵끼리는 겹침)</p>}
        {multi&&legend(true)}
        <div className="wme-canvas" ref={area} style={{background:'var(--bg-surface)'}}>
          {!multi?<>
            {onAll.size>0&&<span className={'klm-tag'+(nunk?' unk':'')}>{nt}<small>{rawOf(cells[0].ixs)}</small></span>}
            {mapLetter.size>0&&cells[0]?.sig&&<span className="klm-tag klm-tag2" title={mapTitle(cells[0].sig)}>{mapName(cells[0].sig)}</span>}
            {!onAll.size?<p className="klm-empty-map">{vis.length?'선택한 wafer 없음':'지도에 보이는 Lot 없음'}</p>:waiting&&!all.length?<p className="klm-empty-map">wafer 읽는 중…</p>:null}
            {paneEl(cells[0])}
            {legend(false)}
          </>:<div className="klm-grid" style={{gridTemplateColumns:`repeat(${gridCols(cells.length)},minmax(0,1fr))`}}>
            {cells.map(c=>{const [t,u]=tagOf(c.ixs),g=c.gs[0];return <div key={c.key} className="klm-cell">
              {grid?<div className="klm-cellh">{lotDot(g)}<b>{g.lotLabel}</b><span>{g.layer}</span>{mapTag(c.sig)}<em>wafer {c.ixs.length}장, defect {fmt(c.D.length)}</em>{winBtn(g.lotKey,g.lotLabel)}</div>
                :<div className="klm-cellh">{mapTag(c.sig)}<span className="lots" title={c.gs.map(x=>`${x.lotLabel} ${x.layer}`).join(', ')}>{c.gs.length>1?`Lot ${c.gs.length}개 겹침: `:''}{c.gs.map(x=>`${x.lotLabel} ${x.layer}`).join(', ')}</span><em>wafer {c.ixs.length}장, defect {fmt(c.D.length)}</em></div>}
              <div className="klm-cellm"><span className={'klm-tag'+(u?' unk':'')}>{t}<small>{rawOf(c.ixs)}</small></span>{paneEl(c)}</div></div>;})}
          </div>}
        </div>
        <SavedNote msg={msg} close={()=>setMsg(null)}/>
        <div className="wme-status" role="status"><span className="wme-hover">{hover}</span>
          <span className="wme-counts">{vis.length>1?`Lot ${vis.length}개, `:''}wafer {onAll.size}장, Defect <b>{fmt(stats.n)}</b>{narrow?` / ${fmt(stats.m)}`:''}, 사진 {fmt(stats.p)}</span></div>
      </div>
    </div>

    <div className={'klm-flt'+(fOpen?'':' closed')} role="group" aria-label="필터">
      <div className="klf-head"><button type="button" className="klf-tog" aria-expanded={fOpen} aria-controls="klfBody" onClick={()=>setFOpen(x=>!x)}>
        <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>필터{fn>0&&<em className="klf-n">{fn}</em>}</button>
        <span className="note">{vis.length>1?`Lot ${vis.length}개 같이, `:''}{noteTxt}</span><button type="button" className="wme-tb" onClick={()=>setFlt(F0())}>필터 지우기</button></div>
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
          <input type="search" placeholder="찾기: Lot, Layer, Slot, DEFECTID, 분류, 사진 이름 … (여러 단어 = 모두 포함)" aria-label="Defect 검색" value={qIn}
            onChange={e=>{const v=e.target.value;setQIn(v);clearTimeout(qT.current);qT.current=window.setTimeout(()=>setQ(v),300);}}
            onKeyDown={e=>{if(e.key==='Enter'){clearTimeout(qT.current);setQ(qIn);}else if(e.key==='Escape'&&qIn){e.preventDefault();e.stopPropagation();clearTimeout(qT.current);setQIn('');setQ('');}}}/></label></div>
        <div className="klm-pick" role="group" aria-label="저장할 defect">
          <span className={'klm-pkn'+(picks.length?' on':'')} title="필터, 검색에 맞고 ☑ 인 defect 만 저장">☑ {fmt(picks.length)} / {fmt(dl.length)}개</span>
          <button type="button" className="wme-tb" disabled={!dl.length} onClick={()=>setChk(s=>{const n=new Set(s);for(const d of dl)n.add(dk(d));return n;})}>전체 선택</button>
          <button type="button" className="wme-tb" disabled={!picks.length} onClick={()=>setChk(s=>{const n=new Set(s);for(const d of dl)n.delete(dk(d));return n;})}>전체 해제</button>
          <span className="sp"/>
          <label className="klm-xo" title="켜면 엑셀 사진 칸에 사진 파일을 그대로 넣습니다 (사진 1장 약 0.3 MB). 끄면 줄인 사진 (폭 640 px). 원본 파일은 읽기만 합니다">
            <input type="checkbox" className="klm-ck" checked={xlOrig} onChange={e=>setXo(e.target.checked)}/>원본 이미지 저장</label>
          <button type="button" className="primary" disabled={saving||!picks.length} onClick={()=>void exportPicks('xlsx')}>📊 엑셀 저장</button>
          <button type="button" disabled={saving||!picks.some(d=>d.photo)} title="☑ 한 defect 의 사진 파일을 그대로 묶어 zip 하나로 (wafer 마다 폴더)" onClick={()=>void exportPicks('zip')}>🗂 사진 zip 저장</button></div>
        {(chkOut>0||xMsg)&&<p className="klm-xmsg" role="status">{xMsg}{chkOut>0&&<span>{xMsg?', ':''}필터, 검색 밖 ☑ {fmt(chkOut)}개는 저장하지 않음</span>}</p>}
        <div className="klm-dlist" ref={list} tabIndex={0} aria-label="defect 리스트 (Space = ☑)" onScroll={e=>setTop(e.currentTarget.scrollTop)} onKeyDown={listKey}>
          <table className="tbl"><thead><tr><th className="klm-cktd" title="☑ = 저장 목록 (Space)">☑</th>{vis.length>1&&<th>Lot, Layer</th>}<th>Slot</th><th>DEFECTID</th><th>die</th><th>분류</th><th>크기 (µm)</th><th>INTENSITY</th><th>채널</th><th style={{textAlign:'center'}}>사진</th></tr></thead>
            <tbody>{first>0&&<tr className="sp" aria-hidden="true"><td colSpan={11} style={{height:first*ROW_H}}/></tr>}
              {dl.slice(first,last).map(d=>{const w=byId.get(d.ix)!,on=chk.has(dk(d));return <tr key={d.ix+':'+d.n} className={(d===sel?'sel':'')+(on?' chk':'')} onClick={()=>{setSel(d);list.current?.focus({preventScroll:true});}}>
                <td className="klm-cktd"><input type="checkbox" className="klm-ck" checked={on} tabIndex={-1} aria-label={`DEFECTID ${d.id} 저장 목록`} onMouseDown={e=>e.preventDefault()} onChange={()=>flipChk(d)}/></td>
                {vis.length>1&&<td>{gOfIx.get(w.id)?.lotLabel}, {layerName(w)}</td>}<td>{w.slot??'–'}</td><td>{d.id}</td><td>{d.i}, {d.j}</td><td title={`${d.cls} ${clsName[d.cls]??''}`}><i className="klm-dot" style={{background:d.photo?clsColor[d.cls]:gray}}/>{d.cls}</td>
                <td>{d.xs} × {d.ys}</td><td>{d.it}</td><td>{d.ch}</td><td className="klm-ox">{d.photo?'O':'X'}</td></tr>;})}
              {last<dl.length&&<tr className="sp" aria-hidden="true"><td colSpan={11}style={{height:(dl.length-last)*ROW_H}}/></tr>}</tbody></table>
          {!dl.length&&<p className="hint" style={{margin:10}}>{waiting?'wafer 읽는 중…':'맞는 defect 가 없습니다.'}</p>}
        </div></div>
      <div className="klm-card"><div className="klm-info">{!sel||!selW?<><h4 style={{margin:0,fontSize:14}}>사진, 사진 정보</h4><p className="hint" style={{margin:'6px 0 0'}}>점이나 리스트 줄을 누르세요.</p></>:<>
        <h4 style={{margin:'0 0 8px',fontSize:14}}>DEFECTID {sel.id}<em>{slotName(selW)}</em></h4>
        <div className="klm-photo klm-ph-big">{sel.photo?(selPhoto?<button type="button" title="새 창으로 크게 (↑↓ = 다음 사진, 확대 고정, 크기 측정)" onClick={()=>openPhoto(sel)}><img src={selPhoto} alt={sel.img}/></button>:selFailed?'사진을 읽지 못함':'사진 읽는 중…')
          :sel.img?'사진 파일이 폴더에 없음':'사진 없음, .001 에만 있는 defect'}</div>
        <dl className="klm-dl2"><dt>Lot 폴더</dt><dd>{gOfIx.get(selW.id)?.lotLabel}, {layerName(selW)} ({selW.kind==='org'?'원본':selW.kind==='rev'?'리뷰':'알 수 없음'})</dd><dt>LotID</dt><dd>{selW.lot||'없음'}</dd><dt>Wafer</dt><dd>{slotName(selW)}</dd>
          <dt>사진</dt><dd>{sel.img?(sel.photo?<>{fileBtn(sel.img,()=>openPhoto(sel))} <button type="button" className="wme-tb klm-pwopen" onClick={()=>openPhoto(sel)}>⧉ 새 창</button></>:<>{sel.img} (폴더에 없음)</>):'없음'}</dd>
          <dt>die</dt><dd>{sel.i}, {sel.j}</dd><dt>위치</dt><dd>{sel.x.toFixed(3)}, {sel.y.toFixed(3)} mm</dd><dt>die 안</dt><dd>{sel.xr.toFixed(1)}, {sel.yr.toFixed(1)} µm</dd>
          <dt>크기</dt><dd>{sel.xs} × {sel.ys} µm{isFinite(sel.area)?`, 넓이 ${sel.area} µm²`:''}</dd><dt>INTENSITY</dt><dd>{sel.it}</dd><dt>채널</dt><dd>{sel.ch}</dd>
          <dt>분류</dt><dd>{sel.cls} {clsName[sel.cls]??''}{!sel.photo&&selW.kind==='rev'?' (클러스터 값)':''}</dd><dt>클러스터</dt><dd>{sel.clu||'없음'}</dd></dl></>}</div></div>
    </div>

    {cmp&&eg&&C.cells[cmp.slot]!=null&&createPortal(<Compare byId={byId} a={C.cells[cmp.slot]!} bs={C.dups[cmp.slot]} b={cmp.b} onB={b=>setCmp({...cmp,b})} onClose={closeCmp} closeRef={closeRef}
      pathOf={pathOf} dup={iss.find(x=>x.t==='A'&&x.ws.some(w=>w.id===C.cells[cmp.slot]))} onFix={onFix}/>,document.body)}
    {fixOpen!==false&&createPortal(<FixWin key={String(fixOpen)} scan={scan} iss={iss} lot={fixOpen} lots={lotsAll} issLot={issLot} onFix={onFix} onClose={()=>setFixOpen(false)} closeRef={fixClose}/>,document.body)}
    {pw>0&&<PhotoWin n={phList.length} k={phK} item={pwItem} focus={pw} nChk={picks.length} onCheck={()=>{if(sel)flipChk(sel);}} onClose={()=>setPw(0)} go={k=>{const d=phList[k];if(d){scrollTo.current=true;setSel(d);}}}/>}
    {vw&&createPortal(<div className="wm-viewer" role="dialog" aria-modal="true" aria-label="원문 보기" onClick={e=>{if(e.target===e.currentTarget)setVw(null);}}><div className="wm-viewer-box klm-vw">
      <div className="wme-dlg-h"><div><h3>{vw.name}<span className="klm-ro">읽기 전용</span></h3><p>{vw.path}</p></div><button type="button" className="wme-x" ref={closeRef} aria-label="닫기" onClick={()=>setVw(null)}>✕</button></div>
      <div className="wme-dlg-b">{vw.body}</div>
      <div className="wme-dlg-f"><button type="button" onClick={()=>void openPath(vw.path,true)}>📂 폴더에서 보기</button><button type="button" onClick={()=>setVw(null)}>닫기</button></div></div></div>,document.body)}
  </>;
}

/* ------------------------------------------------------------------ 지도 칸 하나(겹쳐 보기 = 1개, 나란히 보기 = Lot 마다). 확대, 이동(view)은 위에서 받아 모든 칸이 같이 */
function MapPane({setView,onHover,onPick,...o}:Paint&{setView:React.Dispatch<React.SetStateAction<View>>;onHover:(n:ReactNode)=>void;onPick:(d:D)=>void}){
  const box=useRef<HTMLDivElement>(null),cv=useRef<HTMLCanvasElement>(null),geo=useRef<ReturnType<typeof paintMap>|null>(null);
  const [size,setSize]=useState({w:0,h:0});
  useEffect(()=>{const el=box.current;if(!el)return;const ro=new ResizeObserver(()=>setSize({w:el.clientWidth,h:el.clientHeight}));ro.observe(el);return()=>ro.disconnect();},[]);
  useEffect(()=>{
    const c=cv.current,el=box.current;if(!c||!el||!size.w||!size.h)return;
    const dpr=window.devicePixelRatio||1;c.width=Math.round(size.w*dpr);c.height=Math.round(size.h*dpr);
    const g=c.getContext('2d')!;g.setTransform(dpr,0,0,dpr,0,0);geo.current=paintMap(g,size.w,size.h,o,el);
  });
  useEffect(()=>{const el=box.current;if(!el)return;
    const wheel=(e:WheelEvent)=>{e.preventDefault();const b=el.getBoundingClientRect(),mx=e.clientX-b.left-b.width/2,my=e.clientY-b.top-b.height/2;
      setView(v=>{const k=Math.min(80,Math.max(1,v.k*(e.deltaY<0?1.25:.8)));return k===1?{k:1,px:0,py:0}:{k,px:mx-(mx-v.px)*k/v.k,py:my-(my-v.py)*k/v.k};});};
    el.addEventListener('wheel',wheel,{passive:false});return()=>el.removeEventListener('wheel',wheel);},[setView]);
  const drag=useRef<{x:number;y:number;px:number;py:number;moved:boolean}|null>(null);
  function pmove(e:React.PointerEvent){
    const b=box.current!.getBoundingClientRect(),mx=e.clientX-b.left,my=e.clientY-b.top,dg=drag.current;
    if(dg){const dx=e.clientX-dg.x,dy=e.clientY-dg.y;if(Math.abs(dx)+Math.abs(dy)>4)dg.moved=true;if(dg.moved)setView(v=>({...v,px:dg.px+dx,py:dg.py+dy}));return;}
    const g=geo.current,base=o.base;if(!g||!base){onHover(null);return;}
    const rx=(mx-g.cx)/g.sc,ry=-(my-g.cy)/g.sc;if(Math.hypot(rx,ry)>g.R){onHover(null);return;}
    const [x,y]=inv(base,rx,ry);let die='없음';
    if(base.pitch&&base.center){const i=Math.floor((x*1000+base.center[0]-base.origin[0])/base.pitch[0]),j=Math.floor((y*1000+base.center[1]-base.origin[1])/base.pitch[1]);
      if(base.plan.some(([a,c])=>a===i&&c===j))die=`${i}, ${j}`;}
    onHover(<>die <b>{die}</b>, X <b>{x.toFixed(2)}</b> mm, Y <b>{y.toFixed(2)}</b> mm</>);
  }
  function pup(e:React.PointerEvent){
    const was=drag.current;drag.current=null;if(!was||was.moved||!geo.current)return;
    const b=box.current!.getBoundingClientRect(),mx=e.clientX-b.left,my=e.clientY-b.top;let best:Pt|null=null,bd=100;
    for(const p of geo.current.pts){const d=(p.x-mx)**2+(p.y-my)**2;if(d<=bd){bd=d;best=p;}}
    if(best)onPick(best.d);
  }
  return <div className="klm-map" ref={box} onPointerDown={e=>{drag.current={x:e.clientX,y:e.clientY,px:o.view.px,py:o.view.py,moved:false};box.current!.setPointerCapture(e.pointerId);}}
    onPointerMove={pmove} onPointerUp={pup} onPointerLeave={()=>{if(!drag.current)onHover(null);}}><canvas ref={cv} role="img" aria-label="wafer map"/></div>;
}

/* ------------------------------------------------------------------ [중복] 비교 창(위 = 차이점, 아래 = 원문 A, B 나란히) */
function Compare({byId,a,bs,b,onB,onClose,closeRef,pathOf,dup,onFix}:{byId:Map<number,WInfo>;a:number;bs:number[];b:number;onB:(b:number)=>void;onClose:()=>void;
  closeRef:React.RefObject<HTMLButtonElement|null>;pathOf:(w:WInfo)=>ReactNode;dup?:Issue;onFix:(x:FixSet)=>void}){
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
    <div className="wme-dlg-h"><div><h3>중복 파일 비교, {slotName(A)}</h3><p>{dup&&!dup.fix?'A, B = 같은 slot 의 .001, 고를 때까지 지도에 그리지 않음':'A = 지도에 사용하는 파일, B = 같은 slot 의 다른 파일'}</p></div>
      <button type="button" className="wme-x" ref={closeRef} aria-label="닫기" onClick={onClose}>✕</button></div>
    <div className="wme-dlg-b">
      {dup&&<section className={'klm-dsec'+(dup.fix?'':' need')}><h4>지도에 사용할 파일{!dup.fix&&<em className="klm-needtag">확인 필요</em>}</h4><DupPick it={dup} onFix={onFix}/></section>}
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

/* ------------------------------------------------------------------ [중복] 지도에 사용할 파일 고르기(확인 필요 창, 비교 창 같은 칸). 열 = 폴더, ResultTimestamp, defect 수 */
function DupPick({it,onFix}:{it:Issue;onFix:(x:FixSet)=>void}){
  const use=it.fix?.t==='use'?it.fix.key:'';
  return <div className="klm-dpick" role="radiogroup" aria-label="지도에 사용할 파일">{it.ws.map(w=><label key={w.key} className={use===w.key?'on':''}>
    <input type="radio" name={it.id} checked={use===w.key} onChange={()=>onFix({[it.id]:{t:'use',key:w.key}})}/>
    <span className="nm" title={w.path}>{baseName(w.dir)}</span><span title="ResultTimestamp">{w.ts}</span><em>defect {fmt(w.n)}</em></label>)}</div>;
}

/* ------------------------------------------------------------------ 확인 필요 창(소유자 12-03 후보 3): 왼쪽 = 넣은 폴더 아래 인식한 폴더 모두(문제 줄 빨강),
   오른쪽 = 문제 하나(정하면 다음 문제로). 폴더를 넣으면 바로, Lot 카드, 불러온 폴더 줄의 [확인 필요 n] 으로 다시. 결정 = 엔진이 이 PC 에 기억, 원본 폴더에는 쓰지 않음. */
const TORD:IssT[]=['D','A','C','E','F','G'];
/** 트리에서 wafer 가 놓이는 폴더: 리뷰 = Layer 폴더, 원본 = Lot 폴더(slot 폴더를 든 폴더), 알 수 없음 = 파일이 든 폴더. */
const grpDir=(w:WInfo)=>w.layerDir||(w.kind==='unk'?w.dir:w.lotDir);
/** 문제가 달리는 폴더: 그 파일들이 놓인 폴더(C 는 모두 한 폴더일 때, 아니면 Lot 폴더), F = Lot 카드 폴더, D = 파일이 든 폴더. */
const issDir=(it:Issue)=>{const g=grpDir(it.ws[0]);return it.t==='F'||it.t==='C'&&it.ws.some(w=>grpDir(w)!==g)?it.lot.split('\u0001')[0]:it.t==='D'?it.ws[0].dir:g;};
type TNode={dir:string;n:number;kids:TNode[]};
/** 넣은 폴더(roots)마다 그 아래 폴더 트리, n = 그 폴더에 놓인 .001 수. extra = 문제가 달린 폴더(트리에 꼭 넣음). */
function folderTree(roots:string[],ws:WInfo[],extra:string[]):TNode[]{
  const m=new Map<string,TNode>(),get=(d:string)=>{let x=m.get(d);if(!x)m.set(d,x={dir:d,n:0,kids:[]});return x;},same=(a:string,b:string)=>a.toLowerCase()===b.toLowerCase();
  const add=(d:string)=>{const r=roots.find(r=>under(d,r));if(!r)return null;let x=get(d);
    for(let p=d;!same(p,r);){const y=get(parentOf(p));if(!y.kids.includes(x))y.kids.push(x);x=y;p=y.dir;}return get(d);};
  for(const w of ws){const x=add(grpDir(w));if(x)x.n++;}
  for(const d of extra)add(d);
  const sort=(x:TNode):TNode=>{x.kids.sort((a,b)=>a.dir.localeCompare(b.dir,'ko',{numeric:true}));x.kids.forEach(sort);return x;};
  return roots.filter(r=>m.has(r)).map(r=>sort(m.get(r)!));
}
const ISS:Record<IssT,string>={A:'[중복] 같은 slot 파일 여러 개',C:'LotID 가 폴더 이름과 다름',D:'폴더 이름이 WaferID 와 다름',E:'Slot 번호 없음',F:'Lot 폴더가 안 보임',G:'Notch 가 DOWN 아님'};
/** 트리 줄의 빨간 표시(정하기 전, 종류마다 하나). */
function chipText(t:IssT,xs:Issue[]):string{
  switch(t){case 'A':return'[중복] slot '+xs.map(x=>x.ws[0].slot).join(', ');case 'C':return xs.map(x=>`LotID ${x.lotId} ${x.ws.length}장`).join(', ');
    case 'D':return'폴더 이름 다름';case 'E':return`Slot 없음 ${xs.length}장`;case 'F':return'Lot 이름 없음';
    case 'G':return'Notch '+[...new Set(xs.map(x=>x.ws[0].orient+(x.ws[0].mirrored==='YES'?' 반전':'')))].join(', ');}
}
const waferList=(ws:WInfo[])=>{const a=ws.map(w=>w.wafer);return a.length>6?`${a.slice(0,3).join(', ')} … ${a.slice(-2).join(', ')}`:a.join(', ');};
/** D: 폴더 이름이 WaferID 와 다름(소유자 12-03 "RDL2 안 같은 위치 폴더들을 띄우고 WaferID 를 보여 줘야 사람이 고름").
    같은 위치 폴더(이 파일이 든 폴더의 위 폴더 안) 모두 + 그 .001 WaferID. 고를 수 있는 것 = 이 파일, 같은 slot 파일(넣으면 [중복] 이 될 것).
    고르면 이 폴더 = WaferID 폴더(위 = Layer), 같은 slot 이 여럿이면 고른 파일을 지도에 사용([중복] 도 함께 정함). */
function SibPick({it,all,pick,onPick}:{it:Issue;all:WInfo[];pick:string;onPick:(x:WInfo,g:WInfo[])=>void}){
  const w=it.ws[0],up=parentOf(w.dir).toLowerCase(),wid=w.wafer.toLowerCase();
  const sib=all.filter(x=>parentOf(x.dir).toLowerCase()===up).sort((a,b)=>baseName(a.dir).localeCompare(baseName(b.dir),'ko',{numeric:true}));
  const g=sib.filter(x=>x.key===w.key||w.slot!==null&&x.slot===w.slot),rest=sib.filter(x=>!g.includes(x));
  const row=(x:WInfo,can:boolean)=><label key={x.key} className={(can?'can':'off')+(pick===x.key?' on':'')} title={x.path}>
    {can?<input type="radio" name={it.id} checked={pick===x.key} onChange={()=>onPick(x,g)}/>:<span/>}
    <span className={'nm'+(x.key===w.key?' bad':'')}>{baseName(x.dir)}</span><span>{x.wafer}</span><span className="ts">{x.ts}</span>
    <em>{x.wafer.toLowerCase()===wid?'WaferID 존재':''}</em></label>;
  return <div className="klm-sib" role="radiogroup" aria-label="같은 위치 폴더">
    <div className="hd"><span/><span>{baseName(parentOf(w.dir))} 안 폴더</span><span>WaferID</span><span>스캔 시각</span><span/></div>
    {g.map(x=>row(x,true))}{rest.length>0&&<div className="sep">같은 위치 다른 폴더 {rest.length}개</div>}{rest.map(x=>row(x,false))}</div>;
}
function FixWin({scan,iss,lot,lots,issLot,onFix,onClose,closeRef}:{scan:Scan;iss:Issue[];lot:string|null;lots:LotG[];issLot:(it:Issue)=>string;onFix:(x:FixSet)=>void;onClose:()=>void;
  closeRef:React.RefObject<HTMLButtonElement|null>}){
  const tree=useMemo(()=>folderTree(scan.roots,scan.wafers,iss.map(issDir)),[scan,iss]);
  const order=useMemo(()=>{const ix=new Map<string,number>(),walk=(x:TNode)=>{ix.set(x.dir,ix.size);x.kids.forEach(walk);};tree.forEach(walk);
    return[...iss].sort((a,b)=>(ix.get(issDir(a))??1e9)-(ix.get(issDir(b))??1e9)||TORD.indexOf(a.t)-TORD.indexOf(b.t));},[tree,iss]);
  const at=useMemo(()=>{const m=new Map<string,Issue[]>();for(const x of order){const d=issDir(x);m.set(d,[...(m.get(d)??[]),x]);}return m;},[order]);
  const [cur,setCur]=useState<string|null>(()=>(order.find(x=>!x.fix&&(lot===null||issLot(x)===lot))??order.find(x=>!x.fix))?.id??null);
  const [txt,setTxt]=useState<Record<string,string>>({}),done=useRef<Issue|null>(null);
  // 정하면 다음 문제로: 방금 정한 파일로 [중복] 이 생기면 그것, 아니면 아래쪽 첫 미결정, 없으면 위에서부터, 다 정했으면 정한 것 목록
  useEffect(()=>{const d=done.current;if(!d)return;done.current=null;
    const P=order.filter(x=>!x.fix),keys=new Set(d.ws.map(w=>w.key)),k=order.findIndex(x=>x.id===d.id);
    setCur((P.find(x=>x.ws.some(w=>keys.has(w.key)))??P.find(x=>order.indexOf(x)>k)??P[0])?.id??null);},[order]);
  const it=order.find(x=>x.id===cur)??null,need=order.filter(x=>!x.fix).length,pos=it?order.indexOf(it):-1;
  const set=(x:Issue,f:Fix)=>{done.current=x;onFix(Object.fromEntries(x.keys.map(k=>[k,f])));};
  const cardOf=(d:string)=>lots.filter(L=>L.key.split('\u0001')[0]===d).map(L=>L.label);
  // D 를 정했으면 지도에 사용하는 파일 = 같은 slot [중복] 에서 고른 것, 없으면 이 파일
  const dPick=(x:Issue)=>{if(x.fix?.t!=='wf')return'';const a=order.find(y=>y.t==='A'&&y.ws.some(v=>v.key===x.ws[0].key));return a?.fix?.t==='use'?a.fix.key:x.ws[0].key;};
  const txtOf=(x:Issue)=>{if(x.t!=='D'||x.fix?.t!=='wf')return fixText(x);const v=scan.wafers.find(y=>y.key===dPick(x));return`${v?baseName(v.dir):'?'} 사용`;};
  const pickSib=(x:Issue,v:WInfo,g:WInfo[])=>{done.current=x;const f:FixSet={[x.keys[0]]:{t:'wf',dir:x.ws[0].dir}};
    if(g.length>1)f['dup:'+g.map(y=>y.key).sort().join('\n')]={t:'use',key:v.key};onFix(f);};
  const btn=(x:Issue,f:Fix,t:string)=>{const on=!!x.fix&&JSON.stringify(x.fix)===JSON.stringify(f);return <button key={t} type="button" className={on?'on':''} aria-pressed={on} onClick={()=>set(x,f)}>{t}</button>;};
  function row(x:TNode,root:boolean):ReactNode{
    const xs=at.get(x.dir)??[],P=xs.filter(y=>!y.fix),D=xs.filter(y=>y.fix),cs=cardOf(x.dir),go=()=>setCur((P[0]??xs[0]).id);
    return <li key={x.dir}><div className={'klm-tr'+(P.length?' bad':'')+(it&&xs.includes(it)?' sel':'')} role={xs.length?'button':undefined} tabIndex={xs.length?0:undefined}
      onClick={xs.length?go:undefined} onKeyDown={xs.length?e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();go();}}:undefined}>
      <span aria-hidden="true">{root?'📂':'📁'}</span>
      <span className="nm" title={x.dir}>{root?<code>{shortPath(x.dir)}</code>:baseName(x.dir)}{root&&<em className="klm-tg">넣은 폴더</em>}{cs.length>0&&<small>카드 {cs.join(', ')}</small>}</span>
      <span className="rt">{x.n>0&&<span className="cnt">{fmt(x.n)}장</span>}
        {TORD.filter(t=>P.some(y=>y.t===t)).map(t=><span key={t} className="klm-chip">! {chipText(t,P.filter(y=>y.t===t))}</span>)}
        {D.length>0&&<span className="dn">✓ {D.length>2?`${D.length}개 정함`:D.map(txtOf).join(', ')}</span>}
        {!xs.length&&x.n>0&&<span className="okm" aria-label="문제 없음">✓</span>}</span></div>
      {x.kids.length>0&&<ul>{x.kids.map(k=>row(k,false))}</ul>}</li>;
  }
  function act(x:Issue):ReactNode{
    switch(x.t){
      case 'A':return<><DupPick it={x} onFix={f=>{done.current=x;onFix(f);}}/><div className="act">{btn(x,{t:'drop'},'제외')}</div></>;
      case 'D':return<><SibPick it={x} all={scan.wafers} pick={dPick(x)} onPick={(v,g)=>pickSib(x,v,g)}/><div className="act">{btn(x,{t:'drop'},'제외')}</div></>;
      case 'C':return<div className="act">{btn(x,{t:'keep'},`${baseName(x.lot)} 에 포함`)}{btn(x,{t:'split'},`${x.lotId} 로 분리`)}{btn(x,{t:'drop'},'제외')}</div>;
      case 'G':return<div className="act">{btn(x,{t:'rot'},'Notch 아래로 맞춤')}{btn(x,{t:'flat'},'원본 방향 그대로')}{btn(x,{t:'drop'},'제외')}</div>;
      case 'E':case 'F':{const isE=x.t==='E',f=x.fix,v=txt[x.id]??(f?.t==='slot'?String(f.slot):f?.t==='name'?f.name:''),n=Math.round(+v);
        const ok=isE?/^\d+$/.test(v.trim())&&n>=1&&n<=99:!!v.trim()&&!/[\\/:*?"<>|]/.test(v),go=()=>{if(ok)set(x,isE?{t:'slot',slot:n}:{t:'name',name:v.trim()});};
        return<div className="act"><input aria-label={isE?'Slot 번호':'Lot 이름'} className={isE?'n':''} inputMode={isE?'numeric':undefined} placeholder={isE?'Slot':'Lot 이름'} value={v}
          onChange={e=>setTxt(t=>({...t,[x.id]:e.target.value}))} onKeyDown={e=>{if(e.key==='Enter')go();}}/>
          <button type="button" className="primary" disabled={!ok} onClick={go}>확인</button>{btn(x,{t:'drop'},'제외')}</div>;}
    }
  }
  function what(x:Issue):ReactNode{
    const w=x.ws[0];
    switch(x.t){
      case 'A':return<>slot <b>{w.slot}</b> 파일 {x.ws.length}개 중 지도에 사용할 파일 고르기</>;
      case 'C':return<>LotID <b>{x.lotId}</b> {x.ws.length}장: {waferList(x.ws)}</>;
      case 'D':return<>WaferID <b>{w.wafer}</b> 가 든 폴더 중 지도에 사용할 폴더 고르기</>;
      case 'E':return<>WaferID <b>{w.wafer}</b>, Slot 번호 적기</>;
      case 'F':return<>{x.ws.length}장, Lot 이름 적기</>;
      case 'G':return<><b>{w.orient}</b>{w.mirrored==='YES'?', 좌우 반전':''}, {x.ws.length}장: {waferList(x.ws)}</>;
    }
  }
  return <div className="wm-viewer" role="dialog" aria-modal="true" aria-label="확인 필요" onClick={e=>{if(e.target===e.currentTarget)onClose();}}><div className="wm-viewer-box klm-fix">
    <div className="wme-dlg-h"><div><h3>확인 필요{need>0?<em className="klm-needtag">{need}</em>:order.length>0&&<em className="klm-needtag ok">모두 정함</em>}</h3>
      <p>정하기 전 파일은 지도에 그리지 않습니다. 정한 것은 이 PC 에 기억합니다.</p></div>
      <button type="button" className="wme-x" ref={closeRef} aria-label="닫기" onClick={onClose}>✕</button></div>
    <div className="wme-dlg-b"><div className="klm-fx">
      <ul className="klm-ft" aria-label="인식한 폴더">{tree.map(x=>row(x,true))}</ul>
      <section className="klm-fp" aria-live="polite">{it?<>
        <div className="k">문제 {pos+1} / {order.length}</div><h4>{ISS[it.t]}</h4><code className="path" title={issDir(it)}>{issDir(it)}</code>
        {it.fix&&<div className="dec">✓ 정함: {txtOf(it)}</div>}
        <p>{what(it)}</p>{act(it)}
        <div className="nav"><button type="button" disabled={pos<1} onClick={()=>setCur(order[pos-1].id)}>← 이전</button>
          <button type="button" disabled={pos>=order.length-1} onClick={()=>setCur(order[pos+1].id)}>다음 →</button></div></>
      :order.length?<><h4>모두 정했습니다</h4><div className="sum">{order.map(x=><div key={x.id}><span><b>{ISS[x.t]}</b><code className="path">{issDir(x)}</code></span>
          <span className="dn">✓ {txtOf(x)}</span><button type="button" onClick={()=>setCur(x.id)}>바꾸기</button></div>)}</div></>
      :<p className="hint">확인할 것이 없습니다.</p>}</section>
    </div></div>
    <div className="wme-dlg-f"><button type="button" className="primary" onClick={onClose}>닫기</button></div></div></div>;
}

/** 소유자 12-11: 저장 결과 = 상태 줄과 따로(상태 줄은 늘 마우스 자리 Die 위치), ✕ = 닫기. Camtek Wafer Map 도 씀. */
export function SavedNote({msg,close}:{msg:ReactNode;close:()=>void}){
  return msg?<div className="wm-saved" role="status"><span className="wm-saved-ic" aria-hidden="true">✓</span><span className="wm-saved-tx">{msg}</span><button type="button" className="wm-saved-x" title="닫기" aria-label="저장 알림 닫기" onClick={close}>✕</button></div>:null;
}
