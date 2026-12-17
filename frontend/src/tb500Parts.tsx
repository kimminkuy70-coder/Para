import {Fragment,type CSSProperties} from 'react';
import {openPath} from './OpenPath';
import {MACH_PAL} from './batchData';
import {CopyButton} from './CopyButton';

/* TB500 Review 조회 결과 부품(Tb500.tsx 에서 그대로 옮김, 디자인 바꾸지 말 것): 결과 표, Lot History 창, Batch Report 창.
   쓰는 곳 = TB500 Review 조회 탭(Tb500.tsx), Wafer Stack 1 단계 폴더 목록 아래(WaferStack.tsx, 소유자 12-17). */

type Stage={key:string;aoi:string;aoi_name:string;rev:string;rev_name:string};
type Scan={total:number;n:{P:number;E:number;A:number;S:number};outcome:string};
type Hit={vendor:'Camtek'|'KLA';machine:string;at:string;layer:string;id?:number;sm?:string;file?:string;scan?:Scan;lot?:string;slots?:number;path?:string;review?:boolean;job?:string};
type VerdictSum={name:string;state:string;wafers:number;counts:Record<string,number>};
type Sub={name:string;kind:string;star:boolean;path:string;stage:Stage|null;status:string;txt:{count:number;partial:boolean}|null;
  equipment:string;hits:Hit[];total:number;machines:number;verdicts:VerdictSum[]};
type LotResult={lot:string;folder:string;sm:string;code:string;missing:boolean;subs:Sub[];layers:{key:string;status:string}[];error:string};
export type Lookup={conder:string;lots:number;done:number;stopped:boolean;results:LotResult[];elapsed:number;
  summary:{lots:number;missing:number;layers:number;done:number;need:number;skip:number};
  cache:{camtek_reports:number;camtek_machines:number;camtek_bad:number;kla_lots:number;kla_machines:number;kla_at:string;kla_error:string}};
export type State={conder:string;default_conder:string;is_default:boolean;imported:{camtek:string;kla:string;at:string};
  camtek:{files:number;size:number;reports?:number;machines?:string[];error?:boolean};kla:{present:boolean;size:number;error?:boolean}};
export type Update={camtek:{status:string;name?:string;exported_at?:string;message?:string};kla:{status:string;name?:string;exported_at?:string;message?:string};state:State};
type HRow={vendor:'Camtek'|'KLA';id?:number;machine:string;at:string;layer:string;what:string;sm?:string;scan?:Scan;src:string};
type Wafer={key:string;slot:number|null;wid:string;items:{pos:number;k:string;t:string}[];verdict:string};
type Group={name:string;layer:string;scans:number[];wafers:Wafer[];counts:Record<string,number>;state:string};
export type History={lot:string;folder:string;sm:string;code:string;rows:HRow[];groups:Group[];layers:string[]};
export type Report={id:number;machine:string;at:string;file:string;scan:Scan;meta:string[][];cols:string[];vals:string[][];cells:[number|null,string][]};

const LAYERS=['RDL4','PIDS3','RDL3','PIDS5','RDL2','PIDS7','RDL1','FS UBM'];
const STATUS:Record<string,[string,string]>={rereview:['재리뷰 결과','done'],done:['재리뷰 완료','done'],need:['재리뷰 필요','need'],skip:['Skip','skip']};
const KIND:Record<string,string>={rescan:'재스캔',rereview:'재리뷰',skip:'Skip'};
const VERDICTS=['한 번에 Pass','재스캔 Pass','중복 Pass','Pass 없음'];
const STATE_CLS:Record<string,string>={'한 번에 완료':'all','재스캔으로 완료':'part','Pass하지 못한 wafer 존재':'none'};
const VC:Record<string,string>={'한 번에 Pass':'vok','재스캔 Pass':'vre','중복 Pass':'vdup','Pass 없음':'vno'};
const MPAL=MACH_PAL;   // 호기 색 = Batch Report 와 같은 호기 색표(DESIGN.md 1절 예외, 소유자 12-01)
// RDL = 슬레이트 · PI(PIDS · FS UBM) = 에메랄드, LAYERS 순서대로 진한 것부터(소유자 12-01)
// RDL(slate) 4색 = slate-900, 800, 700, 600: 흰 글자 대비 4.5 이상(종전 slate-500 = 4.37, 소유자 12-02 Q2, 한 단계씩 진하게)
const LPAL=['#263238','#0b5e46','#37474f','#047857','#455a64','#10b981','#546e7a','#a7e0cb'];   // PI(emerald) 4색 = 800, 700, 500, 200 (소유자 12-02 후보 A: emerald-600 은 어느 글자로도 대비 미달)
const layerColor=(k:string)=>{const i=LAYERS.indexOf(k);return i<0?'#5f6b7a':LPAL[i%LPAL.length];};
const layerInk=(c:string)=>c==='#10b981'||c==='#a7e0cb'?'#04231a':'#fff';   // 에메랄드-500 위 흰 글자는 대비 2.5:1(DESIGN.md) → on-emerald
function machColors(list:string[]){const m=new Map<string,string>();[...new Set(list)].sort((a,b)=>a.localeCompare(b,'ko',{numeric:true})).forEach((x,i)=>m.set(x,MPAL[i%MPAL.length]));return m;}
// Job 은 '_' · '@' 뒤에서만 줄을 바꿈(글자 중간에서 끊기지 않게, 소유자 12-01)
const jobWrap=(s:string)=>s.split(/(?<=[_@])/).flatMap((p,i)=>i?[<wbr key={i}/>,p]:[p]);
const short=(s:string)=>String(s||'').slice(5,16);
export const toDate=(s:string)=>{const m=String(s||'').match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?)?/);return m?new Date(+m[1],+m[2]-1,+m[3],+(m[4]||0),+(m[5]||0),+(m[6]||0)):null;};
function dur(a:string,b:string){const A=toDate(a),B=toDate(b);if(!A||!B)return '';let m=Math.max(0,Math.round((B.getTime()-A.getTime())/60000));if(m<60)return m+'분';
  const h=Math.floor(m/60);m%=60;if(h<24)return h+'시간'+(m?' '+m+'분':'');const d=Math.floor(h/24);return d+'일'+(h%24?' '+(h%24)+'시간':'');}
const scanKind=(c:Scan)=>c.outcome==='정상'?'all':c.outcome==='작업자 중단'?'stop':c.n.P?'part':'none';
const scanCount=(c:Scan)=>'Pass '+c.n.P+(c.n.E?', Error '+c.n.E:'')+(c.n.A?', 중단 '+c.n.A:'')+(c.n.S?', 스캔 안 한 슬롯 '+c.n.S:'');
const svCount=(c:Scan)=>c.n.P+'P'+(c.n.E?' '+c.n.E+'E':'')+(c.n.A?' '+c.n.A+'중단':'');

function ScanBadge({scan}:{scan?:Scan}){
  if(!scan)return null;
  return <><span className={'tb5-scan '+scanKind(scan)}>{scan.outcome}</span> <span className="tb5-small">{scanCount(scan)}</span></>;
}
// 첫 열 Lot 이름 복사 = `TB500.INT1179 "KAM"`(Lot · Conder 폴더 이름 괄호 안 S/M, 소유자 12-01). S/M 이 없으면 Lot 만.
const lotCopy=(lot:string,sm:string)=>sm?`${lot} "${sm}"`:lot;
function LotCell({lot,sm}:{lot:string;sm:string}){
  return <>{lot}<div className="tb5-copy"><CopyButton text={lotCopy(lot,sm)} label={'Lot 이름 복사: '+lotCopy(lot,sm)}/></div></>;
}
function Equip({e}:{e:string}){
  if(!e)return null;
  return e==='Unknown'?<span className="tb5-equip unknown">모름</span>:<span className={'tb5-equip '+(e==='KLA'?'kla':'camtek')}>{e}</span>;
}
function VerdictLine({v}:{v:{state:string;counts:Record<string,number>;wafers:number}}){
  // 'wafer 25' · '재스캔 Pass 3' 처럼 항목마다 한 덩어리(가운데서 줄이 안 바뀌게, 소유자 12-01)
  return <span className="tb5-vsum"><span className={'tb5-scan '+STATE_CLS[v.state]}>{v.state}</span> <span className="tb5-nw">wafer {v.wafers}</span>{VERDICTS.filter(x=>v.counts[x]).map(x=><Fragment key={x}>, <span className="tb5-nw">{x} {v.counts[x]}</span></Fragment>)}</span>;
}

export function Results({r,onHistory,onCopy}:{r:Lookup;onHistory:(i:number,layer?:string)=>void;onCopy:(p:string)=>void}){
  const s=r.summary;
  return <div className="tb5-result">
    <p className="tb5-sum">Lot {s.lots}개, 못 찾은 Lot {s.missing}개, Layer {s.layers}개(재리뷰 완료 {s.done}, <b className="tb5-need">재리뷰 필요 {s.need}</b>, Skip {s.skip})
      {r.stopped&&<b className="warn">, 중단함({r.done}/{r.lots})</b>}
      <span className="tb5-small">, 캐시: Camtek Batch Report {r.cache.camtek_reports.toLocaleString()}개(호기 {r.cache.camtek_machines}대), KLA Lot 폴더 {r.cache.kla_lots.toLocaleString()}개, {r.elapsed}초</span></p>
    {r.cache.kla_error&&<p className="warn">KLA 캐시를 읽지 못해 KLA 없이 조회했습니다: {r.cache.kla_error}</p>}
    {r.cache.camtek_bad>0&&<p className="warn">Camtek 캐시 파일 {r.cache.camtek_bad}개를 읽지 못해 빼고 조회했습니다.</p>}
    <div className="table-scroll tb5-scroll"><table className="tb5-table"><thead><tr><th>입력 Lot</th><th>Conder Scan Lot 폴더, S/M</th><th>하위 폴더 (실제 이름)</th><th>Layer</th>
      <th>공정번호 (AOI, Review)</th><th>재리뷰</th><th>장비</th><th>호기, 스캔 시각</th><th>경로</th></tr></thead>
      <tbody>{r.results.map((lot,ri)=>{
        if(lot.missing)return <tr key={ri} className="tb5-lotstart"><td className="tb5-lot"><LotCell lot={lot.lot} sm=""/></td><td colSpan={8} className="tb5-missing">Conder Scan 에서 Lot 폴더를 찾지 못했습니다</td></tr>;
        const head=<><b>{lot.folder}</b><span className="tb5-small tb5-sub">S/M {lot.sm||'없음'}</span>
          <button type="button" className="tb5-mini" onClick={()=>onHistory(ri)}>Lot History</button></>;
        if(!lot.subs.length)return <tr key={ri} className="tb5-lotstart"><td className="tb5-lot"><LotCell lot={lot.lot} sm={lot.sm}/></td><td>{head}</td><td colSpan={7} className="tb5-small">{lot.error||'하위 폴더 없음'}</td></tr>;
        const lmc=machColors(lot.subs.flatMap(S=>S.hits.map(h=>h.machine)));   // 이 Lot 표의 호기 색(호기 이름순)
        return lot.subs.map((S,si)=><tr key={ri+':'+si} className={(si===0?'tb5-lotstart ':'')+(S.status==='need'?'tb5-rowneed':'')}>
          {si===0&&<><td rowSpan={lot.subs.length} className="tb5-lot"><LotCell lot={lot.lot} sm={lot.sm}/></td><td rowSpan={lot.subs.length} className="tb5-head">{head}</td></>}
          <td className="tb5-sname">{S.name}{KIND[S.kind]&&S.stage&&<> <span className={'tb5-kind k-'+S.kind}>{KIND[S.kind]}</span></>}</td>
          <td className="tb5-layer">{S.stage?.key||''}</td>
          <td>{S.stage&&<><span className="tb5-proc aoi">{S.stage.aoi} {S.stage.aoi_name}</span> <span className="tb5-proc review">{S.stage.rev} {S.stage.rev_name}</span></>}</td>
          <td>{S.status&&<span className={'tb5-st '+STATUS[S.status][1]}>{STATUS[S.status][0]}</span>}
            {S.status==='rereview'&&S.txt&&<span className="tb5-small tb5-sub">맵(.txt) {S.txt.partial?'많음 — 세지 않음':S.txt.count+'개'}</span>}</td>
          <td>{(S.status==='need'||S.status==='done')&&<Equip e={S.equipment}/>}</td>
          <td className="tb5-hits">{(S.status==='need'||S.status==='done')&&(S.total?<>
            {S.machines>1&&<span className="tb5-st skip tb5-mini-st">여러 호기 {S.machines}대</span>}
            {S.verdicts.map(v=><VerdictLine key={v.name} v={v}/>)}
            {S.hits.map((h,i)=><span key={i} className="tb5-hit"><span className="tb5-hhd"><b><i className="tb5-hdot" style={{background:lmc.get(h.machine)}}/>{h.machine}</b><span className="tb5-hat" title={h.at}>{h.at?h.at.slice(0,10):'시각 모름'}</span></span>
              {h.job&&<span className="tb5-hjob" title={h.job}>{jobWrap(h.job)}</span>}
              <span className="tb5-hft">{h.vendor==='Camtek'?<ScanBadge scan={h.scan}/>:<span className="tb5-small">KLA {h.review?'Review':'AOI'}, 슬롯 {h.slots}개</span>}</span></span>)}
            <button type="button" className="tb5-mini" onClick={()=>onHistory(ri,S.stage?.key)}>{S.total>S.hits.length?`외 ${S.total-S.hits.length}건, `:''}Lot History</button></>
            :<span className="tb5-small">캐시에 없음</span>)}</td>
          <td className="tb5-acts">{!S.star&&<><button type="button" className="tb5-mini" title={S.path} onClick={()=>onCopy(S.path)}>경로 복사</button>{' '}
            <button type="button" className="tb5-mini" title={S.path} onClick={()=>void openPath(S.path)}>폴더 열기</button></>}</td>
        </tr>);})}</tbody></table></div>
  </div>;
}

export function HistoryView({h,layer,setLayer,onReport,onClose}:{h:History;layer:string;setLayer:(l:string)=>void;onReport:(id:number)=>void;onClose:()=>void}){
  const rows=layer?h.rows.filter(x=>x.layer===layer):h.rows;
  const mc=machColors(h.rows.map(x=>x.machine));
  const ms=[...new Set(rows.map(x=>x.machine))];
  let moves=0;rows.forEach((x,i)=>{if(i&&rows[i-1].machine!==x.machine)moves++;});
  const num=new Map<number,number>();rows.forEach((x,i)=>{if(x.id!==undefined)num.set(x.id,i+1);});
  const groups=h.groups.filter(g=>!layer||g.layer===layer);
  const shortAt=(id:number)=>{const x=h.rows.find(y=>y.id===id);return x?short(x.at):'';};
  const machineOf=(id:number)=>h.rows.find(y=>y.id===id)?.machine||'';
  return <>
    <div className="tb5-whead"><h3>{h.lot}, Lot History</h3><span className="tb5-small">{h.folder}, S/M {h.sm||'없음'}</span><span className="tb5-grow"/><button type="button" onClick={onClose}>닫기</button></div>
    <div className="tb5-wbody">
      <div className="tb5-chips" role="group" aria-label="Layer 고르기">
        <button type="button" className={'tb5-chip'+(layer?'':' on')} onClick={()=>setLayer('')}>전체 {h.rows.length}</button>
        {h.layers.map(k=><button type="button" key={k} className={'tb5-chip'+(layer===k?' on':'')} style={{'--c':layerColor(k)} as CSSProperties} onClick={()=>setLayer(k)}>{k} {h.rows.filter(x=>x.layer===k).length}</button>)}</div>
      <div className="tb5-kpi"><div><b>{rows.length}</b><span>스캔</span></div><div><b>{ms.length}</b><span>호기, {ms.join(', ')||'—'}</span></div>
        <div><b>{moves}</b><span>호기 이동</span></div><div><b className="sm">{rows.length?short(rows[0].at)+' ~ '+short(rows[rows.length-1].at):'—'}</b><span>기간</span></div></div>
      {!rows.length?<div className="empty-state"><p>캐시에서 이 Lot 의 스캔을 찾지 못했습니다.</p></div>:<>
        <h4 className="tb5-hsec">① 시간순 요약 <small>스캔마다 한 칸 — 위 = Layer, 가운데 = 호기, 장비, 아래 = 스캔 시각. 칸 사이 = 간격, 호기 이동.</small></h4>
        <TimeSvg rows={rows} mc={mc}/>
        <h4 className="tb5-hsec">② 시간순 기록</h4>
        <ol className="tb5-hlist">{rows.map((x,i)=>{const p=i?rows[i-1]:null,mv=!!p&&p.machine!==x.machine;return [
          p&&<li key={'g'+i} className={'tb5-gap'+(mv?' moved':'')}>↓ {dur(p.at,x.at)} 뒤{p.layer!==x.layer?`, Layer 바뀜(${p.layer} → ${x.layer})`:', 다시 스캔'}{mv&&<b>, 호기 이동 {p.machine} → {x.machine}</b>}</li>,
          <li key={'r'+i} className="tb5-hrow"><span className="tb5-hn">{i+1}</span><span className="tb5-ht">{x.at||'시각 모름'}</span>
            <span className="tb5-mchip" style={{'--c':mc.get(x.machine)} as CSSProperties}>{x.machine}</span>
            <span className="tb5-lchip" style={{'--c':layerColor(x.layer),'--tc':layerInk(layerColor(x.layer))} as CSSProperties}>{x.layer}</span><Equip e={x.vendor}/>
            <div className="tb5-hw">{x.what} <ScanBadge scan={x.scan}/>{x.id!==undefined?<button type="button" className="tb5-mini tb5-mono" title="Batch Report 보기" onClick={()=>onReport(x.id!)}>{x.src}</button>
              :<span className="tb5-mono">{x.src}</span>}</div></li>];})}</ol>
        {groups.length>0&&<><h4 className="tb5-hsec">③ wafer 판정 (Camtek) <small>같은 Layer 의 Batch Report 를 wafer(슬롯)마다 모아 판정(AOI Manager 와 같은 규칙). 칸 번호 = ② 의 번호. 스캔 안 한 슬롯(Skipped)은 세지 않음.</small></h4>
          {groups.map(g=><details key={g.name} className="tb5-vgrp"><summary><b>{g.name}</b> <VerdictLine v={{state:g.state,counts:g.counts,wafers:g.wafers.length}}/> <span className="tb5-small">슬롯별 표</span></summary>
            <div className="table-scroll"><table className="tb5-vtab"><thead><tr><th>슬롯</th><th>Wafer ID</th>{g.scans.map(id=><th key={id}>{num.get(id)||''}. {machineOf(id)}<br/>{shortAt(id)}</th>)}<th>판정</th></tr></thead>
              <tbody>{g.wafers.map(w=><tr key={w.key}><td>{w.slot??'?'}</td><td className="tb5-mono">{w.wid}</td>
                {g.scans.map((id,pos)=>{const it=w.items.filter(x=>x.pos===pos);if(!it.length)return <td key={id} className="vs"/>;const x=it[it.length-1];
                  return x.k==='P'?<td key={id} className="vp">Pass</td>:<td key={id} className={x.k==='A'?'va':'ve'} title={x.t}>{x.t}</td>;})}
                <td className={VC[w.verdict]}>{w.verdict}</td></tr>)}</tbody></table></div></details>)}</>}
      </>}
      <p className="tb5-small">Camtek = 캐시의 Batch Report 중 S/M 코드 {h.code||'?'} 인 것, KLA = {h.lot}@공정번호 폴더. 같은 S/M 코드를 다른 Lot 이 다시 쓰면 섞일 수 있습니다.</p>
    </div></>;
}

function TimeSvg({rows,mc}:{rows:HRow[];mc:Map<string,string>}){
  const step=128,L=24,W=Math.max(640,L*2+rows.length*step),H=164;
  return <div className="tb5-svscroll"><svg width={W} height={H} role="img" aria-label="시간순 요약">{rows.map((x,i)=>{const cx=L+i*step+step/2,lc=layerColor(x.layer),c=mc.get(x.machine)||'#5f6b7a',p=i?rows[i-1]:null;
    return <g key={i}>
      {p&&<text x={cx-step/2} y={14} textAnchor="middle" className="sv-gap">{dur(p.at,x.at)}</text>}
      {p&&p.machine!==x.machine&&<><text x={cx-step/2} y={72} textAnchor="middle" className="sv-mv">⇄</text><text x={cx-step/2} y={86} textAnchor="middle" className="sv-mv sm">호기 이동</text></>}
      <title>{`${i+1}. ${x.at}, ${x.machine}, ${x.layer}, ${x.vendor}\n${x.what}`}</title>
      <rect x={cx-30} y={24} width={60} height={22} rx={6} fill={lc}/><text x={cx} y={39} textAnchor="middle" className="sv-lay" fill={layerInk(lc)}>{x.layer}</text>
      <rect x={cx-34} y={50} width={68} height={58} rx={6} fill={c} opacity={.16} stroke={c}/>
      <text x={cx} y={68} textAnchor="middle" className="sv-m" fill={c}>{x.machine}</text><text x={cx} y={84} textAnchor="middle" className="sv-v">{x.vendor}</text>
      {x.scan&&<text x={cx} y={100} textAnchor="middle" className={'sv-pass '+scanKind(x.scan)}>{svCount(x.scan)}</text>}
      <text x={cx} y={124} textAnchor="middle" className="sv-t">{short(x.at).slice(0,5)}</text><text x={cx} y={138} textAnchor="middle" className="sv-t">{short(x.at).slice(6)}</text>
      <text x={cx} y={156} textAnchor="middle" className="sv-n">{i+1}</text></g>;})}</svg></div>;
}

export function ReportView({r,onClose}:{r:Report;onClose:()=>void}){
  const KC:Record<string,string>={P:'vp',E:'ve',A:'va',S:'vs'};
  const pf=r.cols.findIndex(k=>/^(pass\/fail|status|state)$/i.test(k));
  return <>
    <div className="tb5-whead"><h3 className="tb5-mono">{r.file}</h3><span className="tb5-grow"/><button type="button" onClick={onClose}>닫기</button></div>
    <div className="tb5-wbody">
      <p><b>{r.machine}</b>, {r.at||'시각 모름'} <ScanBadge scan={r.scan}/></p>
      <table className="tb5-vtab tb5-meta"><tbody>{r.meta.map((p,i)=><tr key={i}><th>{p[0]}</th><td>{p[1]}</td></tr>)}</tbody></table>
      <h4 className="tb5-hsec">Wafer 표 <small>{r.vals.length}행, 표 위가 먼저 스캔한 wafer, 슬롯 = 25행 표면 행 위치(1행 = 25번), 아니면 Wafer ID</small></h4>
      <div className="table-scroll"><table className="tb5-vtab tb5-wafers"><thead><tr><th>슬롯</th>{r.cols.map(k=><th key={k}>{k}</th>)}</tr></thead>
        <tbody>{r.vals.map((v,i)=><tr key={i}><td>{r.cells[i]?.[0]??'?'}</td>{v.map((x,j)=><td key={j} className={j===pf?KC[r.cells[i]?.[1]||'']:undefined} title={j===pf?x:undefined}>{x}</td>)}</tr>)}</tbody></table></div>
      <p className="tb5-small">원본 Batch Report 파일이 아니라 캐시에서 다시 그린 표입니다. 값은 원문 그대로입니다.</p>
    </div></>;
}
