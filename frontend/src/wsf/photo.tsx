import {useEffect,useRef,useState} from 'react';
import {PopWin,PhotoView,useWinKeys,typing,noPhoto} from '../KlaPhotoWin';

/* Wafer Stack 사진 새 창 = 앱 KLA, Camtek 공통 창(PopWin + PhotoView, 원래 창 옆, 막히면 화면 오른쪽 칸). 무엇을 보일지 = view.ts(pwShow).
   앱 = WaferStack.tsx, Status 파일 = status.tsx 가 그림.
   관통 양상(사슬 Layer 2개 이상) = Layer 별 사진을 이어서 한 화면(소유자 12-11 시험판 피드백 6), [한 장씩] = 공통 창 그대로. */
export type PwPanel={key:string;b:string;t:string;why?:string;now:boolean;k:number;load:()=>Promise<string|null>};
/** 사진 매칭 크게 보기(소유자 12-11 둘째 ⑥): 기준 사진 + 후보를 크게, 후보 누름 = 고름(사진 매칭 창과 같이), ← → = 앞, 다음 기준 사진. n, k = 기준 사진 수, 차례 */
export type PwCand=PwPanel&{id:string;rec:boolean;io:string;out:boolean;on:boolean};
export type PwMatch={kind:string;head:string;sub:string;warn:string;state:string;st:string;none:boolean;ref:PwPanel;cands:PwCand[];pick:(id:string)=>void};
export type Pw={n:number;k:number;nChk:number;focus:number;go:(k:number)=>void;check:()=>void;close:()=>void;chain?:PwPanel[];match?:PwMatch;
  item:{key:string;b:string;t:string;name:string;path:string;ref:string;checked:boolean;why?:string;load:()=>Promise<string|null>}};
export function WsPhoto({pw}:{pw:Pw}){
  const [one,setOne]=useState(false),many=!!pw.chain&&pw.chain.length>1;
  return <PopWin name="ws_photo" title={pw.match?'사진 매칭 크게 보기, Wafer Stack':'Defect 사진, Wafer Stack'} size={[1320,940]} bodyCls="klm-pwdoc" rootCls="klm-pwroot" float="klm-pwfloat" focus={pw.focus} onClose={pw.close}>
    {win=>pw.match?<MatchView pw={pw} win={win}/>:many&&!one?<ChainView pw={pw} win={win} single={()=>setOne(true)}/>
      :<div className="ws-pwwrap">{many&&<div className="ws-pwbar">관통 양상 Layer {pw.chain!.length}개<button type="button" className="klm-pw-b" onClick={()=>setOne(false)}>관통 양상 한 화면</button></div>}
        <PhotoView n={pw.n} k={pw.k} item={{...pw.item,head:<><b>{pw.item.b}</b> {pw.item.t}</>}} win={win} nChk={pw.nChk} go={pw.go} onClose={pw.close} onCheck={pw.check}/></div>}</PopWin>;
}
function ChainView({pw,win,single}:{pw:Pw;win:Window|null;single:()=>void}){
  const root=useRef<HTMLDivElement>(null),c=pw.chain!;
  useWinKeys(win,root,e=>{
    if(typing(e.target)||e.altKey||e.metaKey||e.ctrlKey)return;
    if(e.key===' '){e.preventDefault();pw.check();return;}
    const mv=({ArrowDown:1,ArrowRight:1,PageDown:1,ArrowUp:-1,ArrowLeft:-1,PageUp:-1} as Record<string,number>)[e.key];
    if(mv){e.preventDefault();pw.go(Math.max(0,Math.min(pw.n-1,pw.k+mv)));}
    else if(e.key==='Escape'&&!win){e.preventDefault();pw.close();}
  });
  return <div className="klm-pw ws-chain" ref={root} tabIndex={-1}>
    <div className="klm-pw-tb">
      <button type="button" className="klm-pw-b" onClick={single} title="공통 창(확대, 크기 측정)">한 장씩</button>
      <span className="klm-pw-nav"><button type="button" aria-label="앞 사진" disabled={pw.k<=0} onClick={()=>pw.go(pw.k-1)}>‹</button>
        <b>{pw.k+1} / {pw.n}</b><button type="button" aria-label="다음 사진" disabled={pw.k>=pw.n-1} onClick={()=>pw.go(pw.k+1)}>›</button></span>
      <div className="klm-pw-hd"><b>{pw.item.b}</b> {pw.item.t}, 관통 양상 Layer {c.length}개</div>
      <label className={'klm-pw-b klm-pw-ck'+(pw.item.checked?' on':'')} title="저장 목록에 넣기, 빼기 (Space)"><input type="checkbox" checked={pw.item.checked} onChange={pw.check}/> 저장 ☑ (Space)</label>
      <span className="klm-pw-n">☑ {pw.nChk}개</span>{!win&&<button type="button" className="klm-pw-b" onClick={pw.close}>닫기</button>}
    </div>
    <div className="ws-chain-row" style={{gridTemplateColumns:`repeat(${Math.min(c.length,4)},minmax(0,1fr))`}}>
      {c.map((p,i)=><Panel key={p.key} p={p} last={i===c.length-1} pick={()=>{if(p.k>=0)pw.go(p.k);}} big={()=>{if(p.k>=0)pw.go(p.k);single();}}/>)}
    </div>
  </div>;
}
function PanelImg({p}:{p:PwPanel}){
  const [u,setU]=useState<string|null|undefined>(undefined);
  useEffect(()=>{let stop=false;setU(undefined);if(p.why!=null){setU(null);return;}void p.load().then(x=>{if(!stop)setU(x);});return()=>{stop=true;};},[p.key]); // eslint-disable-line react-hooks/exhaustive-deps
  return <div className="ws-chain-img">{u?<img src={u} alt={p.b}/>:<span>{u===null?(p.why!=null?noPhoto(p.why):'사진을 읽지 못함'):'사진 읽는 중…'}</span>}</div>;
}
function Panel({p,last,pick,big}:{p:PwPanel;last:boolean;pick:()=>void;big:()=>void}){
  return <figure className={'ws-chain-p'+(p.now?' now':'')+(last?'':' ar')} onClick={pick} onDoubleClick={big} title="두 번 누르면 이 사진 한 장으로(확대, 크기 측정)">
    <figcaption><b>{p.b}</b> {p.t}</figcaption><PanelImg p={p}/></figure>;
}
function MatchView({pw,win}:{pw:Pw;win:Window|null}){
  const root=useRef<HTMLDivElement>(null),m=pw.match!;
  useWinKeys(win,root,e=>{
    if(typing(e.target)||e.altKey||e.metaKey||e.ctrlKey)return;
    const mv=({ArrowRight:1,PageDown:1,ArrowLeft:-1,PageUp:-1} as Record<string,number>)[e.key];
    if(mv){e.preventDefault();pw.go(Math.max(0,Math.min(pw.n-1,pw.k+mv)));}
    else if(e.key==='Escape'&&!win){e.preventDefault();pw.close();}
  });
  return <div className="klm-pw ws-match" ref={root} tabIndex={-1}>
    <div className="klm-pw-tb">
      <span className={'ws-mkind'+(m.warn?'':' jc')}>{m.kind}</span>
      <span className="klm-pw-nav"><button type="button" aria-label="앞 기준 사진" disabled={pw.k<=0} onClick={()=>pw.go(pw.k-1)}>‹</button>
        <b>{pw.k+1} / {pw.n}</b><button type="button" aria-label="다음 기준 사진" disabled={pw.k>=pw.n-1} onClick={()=>pw.go(pw.k+1)}>›</button></span>
      <div className="klm-pw-hd"><b>기준 사진 {pw.k+1}</b> {m.head}<span className="ws-mkeys">← → = 앞, 다음 기준 사진</span></div>
      <span className={'ws-mstate '+m.st} role="status">{m.state}</span>
      {!win&&<button type="button" className="klm-pw-b" onClick={pw.close}>닫기</button>}
    </div>
    {m.warn&&<p className="ws-mwarn"><b>주의</b>{m.warn}</p>}
    <div className="ws-match-row">
      <figure className="ws-mref"><figcaption><b>{m.ref.b}</b><span>{m.ref.t}</span></figcaption><PanelImg p={m.ref}/></figure>
      <div className="ws-mcs"><p className="ws-msub">{m.sub}</p>
        <div className="ws-mgrid">{m.cands.map(c=><button key={c.key} type="button" className={'ws-mc'+(c.on?' on':'')+(c.out?' out':'')} aria-pressed={c.on} onClick={()=>m.pick(c.id)}>
          <span className="ws-mch"><b>{c.b}</b>{c.rec&&<em className="rec">추천</em>}{c.io&&<i className={'io'+(c.out?' out':'')}>{c.io}</i>}<span className="ck" aria-hidden="true">✓</span></span>
          <PanelImg p={c}/><span className="ws-mct">{c.t}</span></button>)}
          <button type="button" className={'ws-mc none'+(m.none?' on':'')} aria-pressed={m.none} onClick={()=>m.pick('none')}>매칭 없음</button></div></div>
    </div>
  </div>;
}
