import {useEffect,useRef,useState} from 'react';
import type {ReactNode} from 'react';
import './defectparts.css';

/* CAMTEK › Defect 분석 두 탭(Defect 분류, Wafer Map)과 사진 새 창이 같이 쓰는 부품(소유자 12-04 최종 시안 = docs/design/Camtek_DefectWaferMap_정리_시안.html).
   LoadE = 읽는 중 표시 후보 E: 제목 + 지금 단계 + %, 지난 시간, 남은 시간, [■ 멈춤], 1초 넘게 새 소식이 없으면 '폴더 응답을 기다리는 중',
   아래 = Lot(사진 불러오기 = Slot) 칸, 3줄까지 보이고 그 안에서 지금 읽는 칸을 따라감.
   HelpQ = 제목 옆 [?] 하나에 모은 사용법. */

export type LoadTile={key:string;name:string;sub:string;pct:number;st:''|'now'|'done'};   // pct < 0 = 막대 없음
export type Load={title:string;det:string;pct:number|null;tiles:LoadTile[];t0:number;news:number};   // pct null = 얼마나 남았는지 모름(줄무늬 막대), news = 마지막 소식 시각
const mmss=(s:number)=>`${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,'0')}`;

export function LoadE({ld,onStop}:{ld:Load;onStop:()=>void}){
  const [now,setNow]=useState(()=>performance.now()),[stopping,setStopping]=useState(false),grid=useRef<HTMLDivElement>(null);
  useEffect(()=>{const t=setInterval(()=>setNow(performance.now()),500);return()=>clearInterval(t);},[]);
  const nowKey=ld.tiles.find(t=>t.st==='now')?.key;
  useEffect(()=>{const g=grid.current;if(!g||g.scrollHeight<=g.clientHeight)return;
    const el=g.querySelector<HTMLElement>('.ld-e-tile.now')??(ld.pct==null?g.lastElementChild as HTMLElement|null:null);if(!el)return;
    if(el.offsetTop<g.scrollTop||el.offsetTop+el.offsetHeight>g.scrollTop+g.clientHeight)g.scrollTop=el.offsetTop-8;},[nowKey,ld.tiles.length,ld.pct]);
  const t=Math.max(now,ld.news),sec=(t-ld.t0)/1000,idle=(now-ld.news)/1000,p=ld.pct;
  const eta=p!=null&&p>=2&&p<100&&sec>=2?Math.ceil(sec*(100-p)/p):null;
  return <div className="ld-e" role="status" aria-label={ld.title}>
    <div className="ld-e-h"><span className="ld-pulse" aria-hidden="true"/><b>{stopping?'멈추는 중…':ld.title}</b><span className="ld-num">{ld.det}</span>
      {idle>=1&&!stopping&&<span className="ld-warn">⏳ 폴더 응답을 기다리는 중 {Math.floor(idle)}초</span>}<span className="sp"/>
      <span className="ld-t">지난 시간 <span className="ld-num">{mmss(sec)}</span>{eta!=null&&<>, 약 <span className="ld-num">{eta}</span>초 남음</>}</span>
      {p!=null&&<b className="ld-num ld-pct">{Math.floor(p)}%</b>}
      <button type="button" className="wme-tb" disabled={stopping} onClick={()=>{setStopping(true);onStop();}}>■ 멈춤</button></div>
    <div className={'ld-bar'+(p==null?' ind':'')}><i style={{width:`${p??0}%`}}/></div>
    {ld.tiles.length>0&&<div className="ld-e-grid" ref={grid}>{ld.tiles.map(x=><div key={x.key} className={'ld-e-tile'+(x.st?' '+x.st:'')}>
      <b>{x.name}</b><span className="ld-num">{x.sub}</span>{x.pct>=0&&<div className="ld-bar"><i style={{width:`${x.pct}%`}}/></div>}</div>)}</div>}
  </div>;
}

/** Lot 칸: 찾는 중 = 'Slot n개 찾음', 읽는 중 = 'Slot r / n'(다 읽음 = ✓). */
export type LotCnt={name:string;n:number;read:number};
export function lotTiles(g:Map<string,LotCnt>,find:boolean):LoadTile[]{
  return [...g].map(([key,x])=>({key,name:x.name,sub:find?`Slot ${x.n}개 찾음`:`Slot ${x.read} / ${x.n}`,pct:find?0:x.read/x.n*100,
    st:find?'':x.read>=x.n?'done':x.read>0?'now':''}));
}
/** 진행 소식을 모아 0.4초에 한 번 그림(마지막 소식도 늦게라도 그림). */
export function useThrottle(draw:()=>void){
  const last=useRef(0),timer=useRef(0),fn=useRef(draw);fn.current=draw;
  useEffect(()=>()=>clearTimeout(timer.current),[]);
  return (force=false)=>{const t=performance.now();clearTimeout(timer.current);
    if(force||t-last.current>=400){last.current=t;fn.current();}else timer.current=window.setTimeout(()=>{last.current=performance.now();fn.current();},400-(t-last.current));};
}

const k_=(...k:string[])=><>{k.map((x,i)=><kbd key={i}>{x}</kbd>)}</>;
const HELP:Record<'cdc'|'cwm'|'pw'|'pwk',ReactNode>={
  cdc:<><h5>순서</h5><ol>
      <li>폴더 고르기: Lot 폴더나 그 위 폴더. [＋ 폴더 추가] 로 더 넣음. 경로를 붙여 넣고 {k_('Enter')} 도 됨</li>
      <li>필터, 찾기로 Defect 줄이기</li>
      <li>[📷 사진 불러오기]: 필터에 맞는 Defect 가 있는 Slot 만 사진을 불러옴. 줄을 누르면 그 Slot 은 바로</li>
      <li>저장할 Defect 를 ☑ (처음에는 모두 ☐) 하고 [📊 엑셀 저장], [🗂 사진 zip 저장]</li></ol>
    <h5>리스트</h5><ul><li>{k_('↑','↓')} 고르기, {k_('Space')} ☑, {k_('Enter')} 사진 새 창</li></ul>
    <h5>분포 그래프</h5><ul><li>막대를 끌면 값 범위 필터, 두 번 누르면 풀기</li></ul>
    <h5>저장</h5><ul><li>필터, 찾기에 맞고 ☑ 인 Defect 만</li><li>이 PC 의 CAMTEK Defect분류 폴더에 저장 (원본 폴더는 바꾸지 않음)</li></ul></>,
  cwm:<><h5>폴더</h5><ul><li>Lot 폴더나 그 위 폴더</li><li>[+ 폴더 추가] 로 다른 호기, 다른 위치도</li><li>경로를 붙여 넣고 {k_('Enter')} 도 됨</li></ul>
    <h5>지도</h5><ul><li>휠 = 확대, 끌기 = 이동, [⤢ 전체 보기]</li><li>범례 줄 누르기 = 그 항목 진하게 (여러 개, 다시 누르면 뺌)</li><li>⧉ = 그 Lot 을 새 창으로</li></ul>
    <h5>반복 스캔 비교</h5><ul><li>같은 Lot 을 다시 스캔한 폴더를 2개 이상 ☑ (4개까지)</li><li>좌표 차이가 정한 µm 안이면 같은 Defect</li></ul>
    <h5>저장</h5><ul><li>[💾 저장] = 보이는 지도 그림 + 목록 CSV</li><li>[📊 엑셀 저장], [🗂 사진 zip 저장] = ☑ 한 Defect</li></ul></>,
  pw:pwHelp(true),pwk:pwHelp(false)};
/** 사진 새 창 사용법(box = Defect 박스 B 가 있는 Camtek 창, KLA 창은 없음). */
function pwHelp(box:boolean){
  return <><h5>넘기기</h5><ul><li>{k_('↑','↓','←','→')} 다음 Defect (리스트도 같이). 사진 없는 Defect 도 차례에 들어감</li><li>{k_('Space')} 저장 ☑</li></ul>
    <h5>보기</h5><ul><li>휠 = 확대, 끌기 = 옮기기, 누르기 = 2배, {k_('Shift')} 또는 오른쪽 누르기 = 절반</li><li>{k_('Esc')} 또는 {k_('0')} = 창 맞춤, {k_('F')} = 확대, 위치 고정{box&&<>, {k_('B')} = Defect 박스</>}</li></ul>
    <h5>크기 측정 {k_('M')}</h5><ul><li>{k_('1')} 직선, {k_('2')} 원, {k_('3')} 사각형, {k_('4')} 옮기기, 점 끌기 = 고치기</li><li>{k_('Ctrl')}+{k_('Z')} 되돌리기, {k_('Esc')} 끝. 보기만, 저장 없음</li></ul></>;
}

/** 제목 옆 [?]: 누르면 사용법, 밖을 누르거나 Esc = 닫기(사진 새 창 = 그 창의 문서에서). */
export function HelpQ({k}:{k:keyof typeof HELP}){
  const [open,setOpen]=useState(false),ref=useRef<HTMLSpanElement>(null);
  useEffect(()=>{const doc=ref.current?.ownerDocument;if(!open||!doc)return;
    const out=(e:Event)=>{if(!ref.current?.contains(e.target as Node))setOpen(false);};
    const esc=(e:KeyboardEvent)=>{if(e.key==='Escape'){e.stopPropagation();e.preventDefault();setOpen(false);}};
    doc.addEventListener('pointerdown',out);doc.addEventListener('keydown',esc,true);
    return()=>{doc.removeEventListener('pointerdown',out);doc.removeEventListener('keydown',esc,true);};},[open]);
  return <span className="hp-wrap" ref={ref}><button type="button" className="hp-q" aria-label="사용법" aria-expanded={open} onClick={()=>setOpen(o=>!o)}>?</button>
    {open&&<div className="hp-pop" role="note">{HELP[k]}</div>}</span>;
}
