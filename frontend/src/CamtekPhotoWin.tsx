import {useEffect,useRef,useState} from 'react';
import type {ReactNode} from 'react';
import {PopWin,ImgCanvas,MeasList,TOOLS,ls,useWinKeys,typing} from './KlaPhotoWin';
import type {Sh,Tool,Src} from './KlaPhotoWin';

/* CAMTEK › Defect 분석 › Defect Map 사진 새 창(소유자 12-03 시안 v3 D10): KLA 사진 새 창(KlaPhotoWin)과 같은 틀(창 하나를 다시 씀, ‹ › ↑↓, 🔒 확대 고정, 크기 측정 M, 저장 ☑ Space).
   Camtek 은 사진 3장: 위 = Gray 프레임(노란 칸 = Crop 범위), 아래 = Color, Gray Crop. B = Defect 박스(Gray 두 장), 휠 확대 = 칸마다 따로(🔒 고정 = 칸마다 배율, 위치 기억).
   크기 측정 = Gray 프레임 또는 Color 한 장을 크게(Gray = 찍은 레시피 픽셀, Color = PixelSizeX). 보기만, 저장 없음.
   창 = 진짜 새 창(원래 창 옆, 원래 화면도 보임), 막히면 화면 오른쪽 칸(원래 화면을 가리지 않음). 사진 읽기, 그림 = 처음 창이 준 함수(item). */

/** 사진 새 창에 보이는 Defect 하나. color = Color 사진 주소, frame, crop = Gray 프레임, Gray Crop 그림(box = Defect 박스), pix = µm / 사진 픽셀(0 = 모름). */
export type CpItem={key:string;head:ReactNode;name:string;path:string;ref:ReactNode;checked:boolean;hasC:boolean;hasG:boolean;whyC:string;whyG:string;
  pix:{g:number;c:number};color:()=>Promise<string|null>;frame:(box:boolean)=>Promise<HTMLCanvasElement|null>;crop:(box:boolean)=>Promise<HTMLCanvasElement|null>};
type Pane='f'|'c'|'k';
const PANES:[Pane,string][]=[['f','Gray 프레임 (노란 칸 = Crop 범위)'],['c','Color'],['k','Gray Crop']];

export function CamtekPhotoWin(p:{from:Window;name:string;n:number;k:number;item:CpItem|null;go:(k:number)=>void;onClose:()=>void;focus:number;nChk:number;onCheck:()=>void}){
  return <PopWin from={p.from} name={p.name} title="Defect 사진, CAMTEK Defect Map" size={[1320,960]} bodyCls="klm-pwdoc" rootCls="klm-pwroot" float="klm-pwfloat" focus={p.focus} onClose={p.onClose}>
    {win=><View {...p} win={win}/>}</PopWin>;
}

function View({n,k,item,go,onClose,win,nChk,onCheck}:{n:number;k:number;item:CpItem|null;go:(k:number)=>void;onClose:()=>void;win:Window|null;nChk:number;onCheck:()=>void}){
  const doc=win?.document??document;
  const [img,setImg]=useState<Record<Pane,Src|null>>({f:null,c:null,k:null}),[err,setErr]=useState<Record<Pane,string>>({f:'',c:'',k:''});
  const [box,setBox]=useState(()=>ls.get('cwm.pwBox')!=='0'),[lock,setLock]=useState(()=>ls.get('cwm.pwLock')==='1'),[fit,setFit]=useState(0);
  const [mz,setMz]=useState(false),[on,setOn]=useState<'f'|'c'>('f'),[tool,setTool]=useState<Tool>('line'),[sh,setSh]=useState<Sh[]>([]),[zoomed,setZoomed]=useState(false);
  const root=useRef<HTMLDivElement>(null);
  const put=(p:Pane,v:Src|null,e='')=>{setImg(o=>({...o,[p]:v}));setErr(o=>({...o,[p]:e}));};

  // 사진 바뀜 = 측정 비움. Color = 파일 그대로, Gray 두 장 = 박스를 켜고 끌 때도 다시 그림
  useEffect(()=>{let stop=false;setSh([]);
    if(!item?.hasC){put('c',null,item?item.whyC:'사진 없음');return;}put('c',null,'');
    void item.color().then(u=>{if(stop)return;if(!u){put('c',null,'사진을 읽지 못함');return;}
      const im=new Image();im.onload=()=>{if(!stop)put('c',im);};im.onerror=()=>{if(!stop)put('c',null,'사진을 읽지 못함');};im.src=u;});
    return()=>{stop=true;};},[item?.key]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(()=>{let stop=false;
    if(!item?.hasG){const e=item?item.whyG:'사진 없음';put('f',null,e);put('k',null,e);return;}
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
      <label className={'klm-pw-b'+(lock?' on':'')} title="켜면 칸마다 지금 확대 배율과 보는 곳을 다음 Defect 에도 그대로 씁니다 (F). 끄면 Defect 를 바꿀 때 창 맞춤.">
        <input type="checkbox" checked={lock} onChange={e=>flipLock(e.target.checked)}/> 🔒 확대, 위치 고정</label>
      <label className={'klm-pw-b'+(box?' on':'')} title="Gray 프레임, Gray Crop 의 Defect 박스 (B)"><input type="checkbox" checked={box} onChange={e=>flipBox(e.target.checked)}/> Defect 박스 (B)</label>
      <button type="button" className={'klm-pw-b'+(mz?' on':'')} onClick={()=>setMz(x=>!x)} title="Gray 프레임 또는 Color 를 사진 픽셀로 크게 띄워 직선, 원, 사각형으로 길이와 넓이를 잽니다 (M). 보기만, 저장 없음">{mz?'측정 끝내기 (Esc)':'크기 측정 (M)'}</button>
      <span className="klm-pw-nav"><button type="button" aria-label="앞 사진" disabled={!n||k<=0} onClick={()=>go(Math.max(0,k-1))}>‹</button>
        <b>{k>=0?k+1:'–'} / {n}</b><button type="button" aria-label="다음 사진" disabled={!n||k>=n-1} onClick={()=>go(k<0?0:k+1)}>›</button></span>
      <div className="klm-pw-hd">{item?item.head:'이 defect 는 사진 없음 (↓ = 사진 있는 defect)'}</div>
      {item&&<label className={'klm-pw-b klm-pw-ck'+(item.checked?' on':'')} title="저장 목록에 넣기, 빼기 (Space). 엑셀, zip 저장은 처음 창 Defect 리스트에서">
        <input type="checkbox" checked={item.checked} onChange={onCheck}/> 저장 ☑ (Space)</label>}<span className="klm-pw-n">☑ {nChk}개</span>
      {!win&&<button type="button" className="klm-pw-b" onClick={onClose}>닫기</button>}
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
      {mz&&<aside className="klm-pw-side">
        <h4>사진 픽셀 크기</h4>
        <div className={'klm-pw-sc'+(on==='f'?' on':'')}><p>Gray = 찍은 레시피 픽셀 {item?.pix.g?<><b>{item.pix.g.toFixed(4)}</b> µm / px</>:'모름'}</p></div>
        <div className={'klm-pw-sc'+(on==='c'?' on':'')}><p>Color = PixelSizeX {item?.pix.c?<><b>{item.pix.c.toFixed(4)}</b> µm / px</>:'모름'}</p></div>
        <MeasList sh={sh} setSh={setSh} um={um}/>
        {item&&<><h4>참고, 장비 값 (Surface.flt)</h4><p className="ref">{item.ref}</p></>}
        <p className="hp">휠 = 확대 (사진 픽셀의 64배까지, 12배부터 픽셀 격자), 오른쪽 끌기 또는 [옮기기] = 사진 옮기기, 네모 점 끌기 = 고치기, 1 2 3 4 = 도구, Ctrl+Z = 되돌리기, 0 = 사진 전체, ↑↓ = 다음 Defect (측정 비움), Esc = 측정 끝</p>
      </aside>}
    </div>
    {!mz&&<p className="klm-pw-help">↑↓ ←→ = 다음 Defect (지도, 리스트도 같이), Space = 저장 ☑, 누르기 = 2배, Shift 또는 오른쪽 누르기 = 절반, 휠 = 그 사진 확대, 끌기 = 옮기기, Esc 또는 0 = 창 맞춤, F = 확대, 위치 고정, B = Defect 박스, M = 크기 측정</p>}
  </div>;
}
