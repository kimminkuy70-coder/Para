import {useEffect,useRef,useState} from 'react';
import type {ReactNode} from 'react';
import {PopWin,ImgCanvas,MeasList,TOOLS,ls,useWinKeys,typing,noPhoto} from './KlaPhotoWin';
import {HelpQ} from './DefectParts';
import type {Sh,Tool,Src} from './KlaPhotoWin';

/* CAMTEK › Defect 분석 › Defect Map 사진 새 창(소유자 12-03 시안 v3 D10): KLA 사진 새 창(KlaPhotoWin)과 같은 틀(창 하나를 다시 씀, ‹ › ↑↓, 🔒 확대 고정, 크기 측정 M, 저장 ☑ Space).
   Camtek 은 사진 3장: 위 = Gray 프레임(노란 칸 = Crop 범위), 아래 = Color, Gray Crop. B = Defect 박스(Gray 두 장), 휠 확대 = 칸마다 따로(🔒 고정 = 칸마다 배율, 위치 기억).
   크기 측정 = Gray 프레임 또는 Color 한 장을 크게(Gray = 찍은 레시피 픽셀, Color = PixelSizeX). 보기만, 저장 없음.
   창 = 진짜 새 창(원래 창 옆, 원래 화면도 보임), 막히면 화면 오른쪽 칸(원래 화면을 가리지 않음). 사진 읽기, 그림 = 처음 창이 준 함수(item). */

/** 사진 새 창에 보이는 Defect 하나. color = Color 사진 주소, frame, crop = Gray 프레임, Gray Crop 그림(box = Defect 박스), pix = µm / 사진 픽셀(0 = 모름).
    사진 없는 Defect 도 차례에 들어감(소유자 12-04, 칸마다 '사진 없음' + whyC, whyG). wait = 그 Slot 사진을 불러오는 중(Defect 분류). */
export type CpItem={key:string;head:ReactNode;name:string;path:string;ref:ReactNode;rv?:string;checked:boolean;hasC:boolean;hasG:boolean;whyC:string;whyG:string;wait?:boolean;
  pix:{g:number;c:number};color:()=>Promise<string|null>;frame:(box:boolean)=>Promise<HTMLCanvasElement|null>;crop:(box:boolean)=>Promise<HTMLCanvasElement|null>};
type Pane='f'|'c'|'k';
const PANES:[Pane,string][]=[['f','Gray 프레임 (노란 칸 = Crop 범위)'],['c','Color'],['k','Gray Crop']];

export function CamtekPhotoWin(p:{from:Window;name:string;title?:string;n:number;k:number;item:CpItem|null;go:(k:number)=>void;onClose:()=>void;focus:number;nChk:number;onCheck:()=>void}){
  return <PopWin from={p.from} name={p.name} title={p.title??'Defect 사진, CAMTEK Wafer Map'} size={[1320,960]} bodyCls="klm-pwdoc" rootCls="klm-pwroot" float="klm-pwfloat" focus={p.focus} onClose={p.onClose}>
    {win=><View {...p} win={win}/>}</PopWin>;
}

function View({n,k,item,go,onClose,win,nChk,onCheck}:{n:number;k:number;item:CpItem|null;go:(k:number)=>void;onClose:()=>void;win:Window|null;nChk:number;onCheck:()=>void}){
  const doc=win?.document??document;
  const [img,setImg]=useState<Record<Pane,Src|null>>({f:null,c:null,k:null}),[err,setErr]=useState<Record<Pane,ReactNode>>({f:'',c:'',k:''});
  const [box,setBox]=useState(()=>ls.get('cwm.pwBox')!=='0'),[lock,setLock]=useState(()=>ls.get('cwm.pwLock')==='1'),[fit,setFit]=useState(0);
  const [rvOn,setRvOn]=useState(()=>ls.get('cwm.pwRv')!=='0');   // 소유자 12-11 ④: 오른쪽 리뷰PC 정보(처음 = 보임)
  const [mz,setMz]=useState(false),[on,setOn]=useState<'f'|'c'>('f'),[tool,setTool]=useState<Tool>('line'),[sh,setSh]=useState<Sh[]>([]),[zoomed,setZoomed]=useState(false);
  const root=useRef<HTMLDivElement>(null);
  const put=(p:Pane,v:Src|null,e:ReactNode='')=>{setImg(o=>({...o,[p]:v}));setErr(o=>({...o,[p]:e}));};

  // 사진 바뀜 = 측정 비움. Color = 파일 그대로, Gray 두 장 = 박스를 켜고 끌 때도 다시 그림
  useEffect(()=>{let stop=false;setSh([]);
    if(item?.wait){put('c',null,'이 Slot 사진 불러오는 중…');return;}
    if(!item?.hasC){put('c',null,noPhoto(item?item.whyC:''));return;}put('c',null,'');
    void item.color().then(u=>{if(stop)return;if(!u){put('c',null,'사진을 읽지 못함');return;}
      const im=new Image();im.onload=()=>{if(!stop)put('c',im);};im.onerror=()=>{if(!stop)put('c',null,'사진을 읽지 못함');};im.src=u;});
    return()=>{stop=true;};},[item?.key]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(()=>{let stop=false;
    if(item?.wait){put('f',null,'이 Slot 사진 불러오는 중…');put('k',null,'이 Slot 사진 불러오는 중…');return;}
    if(!item?.hasG){const e=noPhoto(item?item.whyG:'');put('f',null,e);put('k',null,e);return;}
    void Promise.all([item.frame(box),item.crop(box)]).then(([f,c])=>{if(stop)return;put('f',f,f?'':'사진을 읽지 못함');put('k',c,c?'':'사진을 읽지 못함');});
    return()=>{stop=true;};},[item?.key,box]); // eslint-disable-line react-hooks/exhaustive-deps
  const flipBox=(v:boolean)=>{setBox(v);ls.set('cwm.pwBox',v?'1':'0');};
  const flipLock=(v:boolean)=>{setLock(v);ls.set('cwm.pwLock',v?'1':'0');};
  const um=on==='f'?item?.pix.g??0:item?.pix.c??0;

  // 키: ↑↓ ←→ PageUp PageDown J K = 다음 Defect(지도, 리스트도 같이), Home End, Esc 0 = 창 맞춤, F L = 고정, B = Defect 박스, M = 크기 측정, Space = 저장 ☑
  useWinKeys(win,root,e=>{
    const t=e.target as HTMLElement|null;if(typing(t))return;
    if(e.altKey||e.metaKey)return;const key=e.key.length===1?e.key.toLowerCase():e.key;
    if(key===' '&&!e.ctrlKey){e.preventDefault();if(t&&t!==doc.body&&t!==root.current)t.blur?.();if(item)onCheck();return;}
    if(mz){
      if(key==='Escape'||(key==='m'&&!e.ctrlKey)){setMz(false);e.preventDefault();return;}
      if((e.ctrlKey&&key==='z')||key==='Delete'||key==='Backspace'){setSh(L=>L.slice(0,-1));e.preventDefault();return;}
      const tl=TOOLS.find(x=>x[2]===key);if(tl&&!e.ctrlKey){setTool(tl[0]);e.preventDefault();return;}
    }else if(key==='m'&&!e.ctrlKey){setMz(true);e.preventDefault();return;}
    if(e.ctrlKey)return;
    const mv=({ArrowDown:1,ArrowRight:1,PageDown:1,j:1,ArrowUp:-1,ArrowLeft:-1,PageUp:-1,k:-1} as Record<string,number>)[key];
    if(mv){if(n)go(k<0?0:Math.max(0,Math.min(n-1,k+mv)));e.preventDefault();}
    else if(key==='Home'||key==='End'){if(n)go(key==='Home'?0:n-1);e.preventDefault();}
    else if(key==='Escape'||key==='0'){if(key==='Escape'&&!win&&!zoomed&&!mz)onClose();else setFit(x=>x+1);e.preventDefault();}   // 화면 안 칸 = 창 맞춤에서 Esc 한 번 더 = 닫기
    else if(key==='f'||key==='l'){flipLock(!lock);e.preventDefault();}
    else if(key==='b'){flipBox(!box);e.preventDefault();}
  });

  const pane=(p:Pane,t:string)=><ImgCanvas key={p} img={img[p]} msg={err[p]||'사진 읽는 중…'} win={win} lock={lock} lockKey={'cwm.pwLockV.'+p} fit={fit}
    onView={(_,z)=>{if(z)setZoomed(true);}}><span className="cwm-pw-t">{t}</span></ImgCanvas>;
  useEffect(()=>{setZoomed(false);},[fit,item?.key]);
  return <div className={'klm-pw'+(mz?' mz':'')} ref={root} tabIndex={-1}>
    <div className="klm-pw-tb">
      <label className={'klm-pw-b'+(lock?' on':'')} title="다음 Defect 에도 같은 확대, 위치 (F)">
        <input type="checkbox" checked={lock} onChange={e=>flipLock(e.target.checked)}/> 🔒 확대, 위치 고정</label>
      <label className={'klm-pw-b'+(box?' on':'')} title="Gray 프레임, Gray Crop 의 Defect 박스 (B)"><input type="checkbox" checked={box} onChange={e=>flipBox(e.target.checked)}/> Defect 박스 (B)</label>
      {item?.rv!=null&&<label className={'klm-pw-b'+(rvOn?' on':'')} title="오른쪽에 리뷰PC 정보(Surface.flt 원문)"><input type="checkbox" checked={rvOn} onChange={e=>{setRvOn(e.target.checked);ls.set('cwm.pwRv',e.target.checked?'1':'0');}}/> 리뷰PC 정보</label>}
      <button type="button" className={'klm-pw-b'+(mz?' on':'')} onClick={()=>setMz(x=>!x)} title="길이, 넓이 재기 (M)">{mz?'측정 끝내기 (Esc)':'크기 측정 (M)'}</button>
      <span className="klm-pw-nav"><button type="button" aria-label="앞 사진" disabled={!n||k<=0} onClick={()=>go(Math.max(0,k-1))}>‹</button>
        <b>{k>=0?k+1:'–'} / {n}</b><button type="button" aria-label="다음 사진" disabled={!n||k>=n-1} onClick={()=>go(k<0?0:k+1)}>›</button></span>
      <div className="klm-pw-hd">{item?item.head:'고른 Defect 없음'}</div>
      {item&&<label className={'klm-pw-b klm-pw-ck'+(item.checked?' on':'')} title="저장 목록에 넣기, 빼기 (Space). 엑셀, zip 저장은 처음 창 Defect 리스트에서">
        <input type="checkbox" checked={item.checked} onChange={onCheck}/> 저장 ☑ (Space)</label>}<span className="klm-pw-n">☑ {nChk}개</span>
      <HelpQ k="pw"/>{!win&&<button type="button" className="klm-pw-b" onClick={onClose}>닫기</button>}
    </div>
    {item&&<div className="klm-pw-cap"><b>{item.name}</b><span>{item.path}</span></div>}
    <div className="klm-pw-main">
      <div className="klm-pw-l">
        {mz?<>
          <div className="klm-pw-mzbar" role="toolbar" aria-label="측정 도구">
            <span className="wme-seg">{([['f','Gray 프레임'],['c','Color']] as const).map(([p,t])=><button key={p} type="button" className={on===p?'on':''} aria-pressed={on===p} onClick={()=>{setOn(p);setSh([]);}}>{t}</button>)}</span>
            <span className="sep"/>{TOOLS.map(([t,nm,key])=><button key={t} type="button" className={tool===t?'on':''} title={`${key} 키`} onClick={()=>setTool(t)}>{nm}</button>)}
            <span className="sep"/><button type="button" title="Ctrl+Z" disabled={!sh.length} onClick={()=>setSh(L=>L.slice(0,-1))}>되돌리기</button><button type="button" disabled={!sh.length} onClick={()=>setSh([])}>모두 지우기</button></div>
          <ImgCanvas key={'mz'+on} img={img[on]} msg={err[on]||'사진 읽는 중…'} win={win} lock={false} lockKey="cwm.pwLockV.mz" fit={fit} mz tool={tool} sh={sh} setSh={setSh} um={um}/>
        </>:<div className="cwm-pw3">{PANES.map(([p,t])=>pane(p,t))}</div>}
      </div>
      {!mz&&rvOn&&item?.rv!=null&&<aside className="klm-pw-side cwm-pw-rv" aria-label="리뷰PC 정보"><h4>리뷰PC 정보</h4><RvLines text={item.rv}/></aside>}
      {mz&&<aside className="klm-pw-side">
        <h4>사진 픽셀 크기</h4>
        <div className={'klm-pw-sc'+(on==='f'?' on':'')}><p>Gray {item?.pix.g?<><b>{item.pix.g.toFixed(4)}</b> µm / px</>:'모름'}</p></div>
        <div className={'klm-pw-sc'+(on==='c'?' on':'')}><p>Color {item?.pix.c?<><b>{item.pix.c.toFixed(4)}</b> µm / px</>:'모름'}</p></div>
        <MeasList sh={sh} setSh={setSh} um={um}/>
        {item&&<><h4>장비 값</h4><p className="ref">{item.ref}</p></>}
      </aside>}
    </div>
  </div>;
}

/** 리뷰PC 정보 줄(번호 + 원문 그대로). 사진 새 창 오른쪽, Wafer Map, Defect 분류 펼치기 공통. */
export function RvLines({text}:{text:string}){
  return <pre className="klm-pre cwm-rvpre">{text.split('\n').map((l,i)=><div key={i}><i>{i+1}</i>{l}</div>)}</pre>;
}
