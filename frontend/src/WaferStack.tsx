import {useEffect,useRef,useState} from 'react';
import {mount} from './wsf/view';
import {WsPhoto} from './wsf/photo';
import type {Pw} from './wsf/photo';
import {desktop, errorText, fetchWsPhoto, pickFolder} from './desktop';
import {openPath} from './OpenPath';
import {notify} from './ui';
import {Results,HistoryView,ReportView,type Lookup,type History,type Report} from './tb500Parts';

/* Wafer Stack (TB500, 맨 위 탭, Mini 포함). 화면 = 최종 시안(docs/design/WaferStack_최종시안.html)을 그대로 옮긴 wsf/view.ts(Shadow DOM 안),
   엔진 = param_manager/desktop_waferstack.py(판정 = waferstack.py). 이어서 하기 = docs/feature/WaferStack_최종시안.md 11절.
   1 단계 폴더 목록 아래 = TB500 Review 조회 결과 그대로(tb500Parts, <slot name="tb500">), 머리 줄 [Wafer Map 환경 설정] = #wsDevDlg(소유자 12-17). */
type TbLot={lot:string;sm:string;folder:string};
export function WaferStack(){
  const ref=useRef<HTMLDivElement>(null);
  const [pw,setPw]=useState<Pw|null>(null);   // 사진 새 창(view.ts 가 정함)
  const [tb,setTb]=useState<{lots:TbLot[];ver:number}>({lots:[],ver:0});
  const [dev,setDev]=useState(false);
  useEffect(()=>mount(ref.current!,{desktop,errorText,pickFolder,openPath,fetchWsPhoto,photo:setPw,devOpen:()=>setDev(true),
    // 넣은 Lot 폴더가 바뀔 때마다(같으면 그대로), force = 캐시를 새로 받음 = 다시 조회
    tb5:(lots:TbLot[],force?:boolean)=>setTb(o=>force||JSON.stringify(o.lots)!==JSON.stringify(lots)?{lots,ver:o.ver+1}:o)}),[]);
  return <><div ref={ref} className="wsf-host"><div slot="tb500" id="wsTb5Slot" className="tb5"><WsTb500 {...tb} host={ref}/></div></div>
    {pw&&<WsPhoto pw={pw}/>}{dev&&<WsDevDlg onClose={()=>setDev(false)}/>}</>;
}

// TB500 Review 조회 결과(같은 부품, 같은 창) = 넣은 Lot 폴더마다 ws_tb500_lookup(TB500 탭 조회 상태는 건드리지 않음)
function WsTb500({lots,ver,host}:{lots:TbLot[];ver:number;host:{current:HTMLDivElement|null}}){
  const [res,setRes]=useState<{k:string;r?:Lookup;err?:string}[]>([]);
  const [busy,setBusy]=useState(false);
  const [hist,setHist]=useState<{data:History;layer:string}>();
  const [report,setReport]=useState<Report>();
  const histRef=useRef<HTMLDialogElement>(null),repRef=useRef<HTMLDialogElement>(null);
  useEffect(()=>{
    if(!lots.length){setRes([]);return;}
    let off=false;setBusy(true);
    void (async()=>{const out:{k:string;r?:Lookup;err?:string}[]=[];
      for(const x of lots){
        try{out.push({k:x.folder,r:(await desktop.request('ws_tb500_lookup',x).promise).waferstack as Lookup});}
        catch(e){out.push({k:x.folder,err:errorText(e)});}
        if(off)return;}
      setRes(out);setBusy(false);})();
    return()=>{off=true;setBusy(false);};
  },[ver]);   // eslint-disable-line react-hooks/exhaustive-deps -- ver 가 lots 바뀜을 뜻함
  useEffect(()=>{const d=histRef.current;if(hist&&d&&!d.open)d.showModal();if(!hist&&d?.open)d.close();},[hist]);
  useEffect(()=>{const d=repRef.current;if(report&&d&&!d.open)d.showModal();if(!report&&d?.open)d.close();},[report]);
  async function get<T>(method:string,params:Record<string,unknown>){try{return (await desktop.request(method,params).promise).waferstack as T;}catch(e){notify(errorText(e),'error');return undefined;}}
  async function openHistory(r:Lookup,i:number,layer=''){const x=r.results[i];const h=await get<History>('ws_tb500_history',{lot:x.lot,sm:x.sm,folder:x.folder,code:x.code});if(h)setHist({data:h,layer});}
  async function openReport(id:number){const r=await get<Report>('ws_tb500_report',{id});if(r)setReport(r);}
  async function copy(t:string){try{await navigator.clipboard.writeText(t);notify('경로를 복사했습니다','ok');}catch{notify('복사하지 못했습니다: '+t,'error');}}
  if(!lots.length)return null;
  return <section className="ws-tb5">
    <div className="ws-tb5-h"><h3>TB500 Review 조회 결과</h3><span className="tb5-small">넣은 Lot 폴더마다, TB500 Review 조회 탭과 같은 표(Lot History, Batch Report 포함)</span><span className="tb5-grow"/>
      {busy&&<span className="tb5-small"><span className="spinner" aria-hidden="true"/> 조회 중…</span>}
      {/* 머리 줄 [⟳ TB500 캐시 받기] 와 같은 일(받은 뒤 호기 다시 채움 + 이 표 다시 조회) */}
      <button type="button" className="primary" disabled={busy} onClick={()=>host.current?.dispatchEvent(new CustomEvent('ws:tb500cache'))}>OneDrive 에서 최신 캐시 받기</button></div>
    {res.map(x=>x.r?<Results key={x.k} r={x.r} onHistory={(i,l)=>void openHistory(x.r!,i,l)} onCopy={p=>void copy(p)}/>
      :<p key={x.k} className="warn">{x.err}</p>)}
    <dialog className="tb5-win" ref={histRef} onClose={()=>setHist(undefined)} aria-label="Lot History">
      {hist&&<HistoryView h={hist.data} layer={hist.layer} setLayer={l=>setHist({...hist,layer:l})} onReport={id=>void openReport(id)} onClose={()=>setHist(undefined)}/>}
    </dialog>
    <dialog className="tb5-win" ref={repRef} onClose={()=>setReport(undefined)} aria-label="Batch Report">
      {report&&<ReportView r={report} onClose={()=>setReport(undefined)}/>}
    </dialog>
  </section>;
}

// Wafer Map 환경 설정 = 디바이스마다 Die 배치(pitch, Die 칸, Wafer 원, KLA ↔ Camtek). 스캔 폴더 분석 → 디바이스 이름 고치기 → Die 배치 미리보기 → 저장, 고르기, 지우기
type Prof={device:string;aliases?:string[];source?:string;builtin?:boolean;updatedAt?:string;eq?:string;kind?:string;slotCount?:number;pitchX:number;pitchY:number;offX?:number;offY?:number;
  cMin:number;cMax:number;rMin:number;rMax:number;centerX:number;centerY:number;diamMm:number;flatPos:number;klaToCam:number[];dies:number[][];dieCount?:number;warnings?:string[];summary?:string};
type DevList={profiles:Prof[];selected:string|null;matched:string;shareDir:string;localDir:string};
const SRC:Record<string,string>={builtin:'내장',local:'이 PC',share:'공유(OneDrive)',custom:'이 PC'};
const um=(n:number)=>(Math.round(n*10)/10).toLocaleString('en-US');
function WsDevDlg({onClose}:{onClose:()=>void}){
  const dlg=useRef<HTMLDialogElement>(null);
  const [list,setList]=useState<DevList>();
  const [insp,setInsp]=useState<Prof>();
  const [name,setName]=useState('');
  const [busy,setBusy]=useState('');
  const [ask,setAsk]=useState('');   // 지우기 = 두 번 누르기(창 없이)
  async function go<T>(method:string,params:Record<string,unknown>,label:string){
    setBusy(label);
    try{return (await desktop.request(method,params).promise).waferstack as T;}catch(e){notify(errorText(e),'error');return undefined;}finally{setBusy('');}}
  useEffect(()=>{dlg.current?.showModal();void go<DevList>('ws_dev_list',{},'list').then(r=>r&&setList(r));},[]);   // eslint-disable-line react-hooks/exhaustive-deps
  async function inspect(){const f=await pickFolder();if(!f)return;
    const r=await go<Prof>('ws_dev_inspect',{folder:f},'inspect');if(r){setInsp(r);setName(r.device);}}
  async function save(){if(!insp)return;
    const dev=name.trim(),aliases=dev===insp.device?insp.aliases:[];   // 이름을 고치면 폴더 이름에서 짐작한 별칭은 버림(엉뚱한 Lot 에 맞지 않게)
    const r=await go<DevList&{ok:boolean;exists?:Prof;profile:Prof;warnings?:string[]}>('ws_dev_save',{profile:{...insp,device:dev,aliases},overwrite:!!dup},'save');
    if(!r)return;setList(r);
    if(!r.ok){notify(`${r.exists?.device} 는 이미 저장돼 있습니다. 덮어쓰려면 [덮어쓰기] 를 누르세요`,'info');return;}   // 다른 PC 가 막 저장한 경우(목록이 옛것)
    setInsp(undefined);notify(`${r.profile.device} ${dup?'덮어씀':'저장'}${r.warnings?.length?': '+r.warnings.join(', '):''}`,r.warnings?.length?'info':'ok');}
  async function pick(device:string){const r=await go<DevList>('ws_dev_select',{device},'pick');if(r){setList(r);notify(device?`${device} 를 씁니다`:'Lot 이름으로 자동으로 고릅니다','ok');}}
  async function del(device:string){if(ask!==device){setAsk(device);return;}setAsk('');const r=await go<DevList>('ws_dev_delete',{device},'del');if(r){setList(r);notify(`${device} 를 지웠습니다`,'ok');}}
  const cur=list?.selected||'';
  const dup=list?.profiles.find(p=>p.device.toUpperCase()===name.trim().toUpperCase());   // 처음 한 번만 저장, 같은 이름 = 덮어쓰기(소유자 12-18)
  return <dialog id="wsDevDlg" ref={dlg} onClose={onClose} aria-labelledby="wsDevH">
    <header><div><h3 id="wsDevH">Wafer Map 환경 설정</h3><p className="lead">디바이스마다 Die 크기(pitch), Die 배치, KLA ↔ Camtek 좌표. 고르지 않으면 Lot 이름으로 자동으로 고릅니다.</p></div>
      <button type="button" className="x" aria-label="닫기" title="닫기 (Esc)" onClick={()=>dlg.current?.close()}>✕</button></header>
    <div className="dbody">
      <h4>저장된 디바이스 {busy==='list'&&<span className="spinner" aria-hidden="true"/>}</h4>
      {list&&<table className="devt"><thead><tr><th>디바이스</th><th>Die pitch (µm)</th><th>Die</th><th>KLA → Camtek</th><th>저장 위치</th><th/></tr></thead><tbody>
        {list.profiles.map(p=><tr key={p.device} className={cur===p.device?'on':''}><td><b>{p.device}</b>{list.matched===p.device&&<span className="tag">{cur?'Lot 이름에 맞음':'지금 씀 (자동)'}</span>}{cur===p.device&&<span className="tag on">지금 씀</span>}</td>
          <td className="num">{um(p.pitchX)} x {um(p.pitchY)}</td><td className="num">{p.dieCount??p.dies?.length}</td><td className="num">{p.klaToCam?.map(um).join(', ')}</td><td>{SRC[p.source||'']||p.source}</td>
          <td className="acts"><button type="button" className="sm" disabled={!!busy||cur===p.device} onClick={()=>void pick(p.device)}>이것 쓰기</button>{!p.builtin&&<button type="button" className="sm" disabled={!!busy} onClick={()=>void del(p.device)}>{ask===p.device?'정말 지우기':'지우기'}</button>}</td></tr>)}
      </tbody></table>}
      {cur&&<p className="sub">지금 = {cur} 고정. <button type="button" className="sm" disabled={!!busy} onClick={()=>void pick('')}>Lot 이름으로 자동</button></p>}

      <h4>스캔 폴더로 새 디바이스 <button type="button" className="sm" disabled={!!busy} onClick={()=>void inspect()}>{busy==='inspect'?'분석 중…':'스캔 폴더 고르기'}</button></h4>
      <p className="sub">KLA = KLARF 가 있는 폴더, Camtek 스캔 = Slot 폴더(ProductInfo.ini), Camtek 리뷰 = 맵 .txt 폴더. 폴더는 읽기만 합니다.</p>
      {insp&&<div className="dinsp">
        <DiePreview p={insp}/>
        <div className="dform">
          <label>디바이스 이름<input value={name} onChange={e=>setName(e.target.value)} maxLength={60} spellCheck={false}/></label>
          <dl><dt>분석</dt><dd>{insp.summary}</dd><dt>Die pitch</dt><dd>{um(insp.pitchX)} x {um(insp.pitchY)} µm</dd><dt>Die 칸</dt><dd>열 {insp.cMin} ~ {insp.cMax}, 행 {insp.rMin} ~ {insp.rMax}, Die {insp.dieCount}</dd>
            <dt>KLA → Camtek</dt><dd>x + {um(insp.klaToCam[0])}, {um(insp.klaToCam[1])} − y</dd></dl>
          {[...(insp.warnings||[]),
            ...(insp.kind==='review'?['리뷰 맵(.txt)의 XDIES, YDIES 는 Die 크기라 실제 pitch 보다 작을 수 있습니다(실제 자료 TB500 = 약 0.1 mm). 스캔 결과 폴더(KLARF, Camtek 스캔)로 분석하는 것을 권합니다.']:[]),
            ...(dup?[dup.builtin?`${dup.device} 는 내장 값이 있습니다. [덮어쓰기] 를 누르면 내장 값 대신 이 값을 모든 ${dup.device} Lot 에 씁니다.`
              :`${dup.device} 는 이미 저장돼 있습니다(${SRC[dup.source||'']||dup.source}${dup.updatedAt?', '+dup.updatedAt:''}). [덮어쓰기] 를 누르면 새 값으로 바꿉니다.`]:[])].map((w,i)=><p key={i} className="warn">{w}</p>)}
        </div></div>}
    </div>
    <footer><button type="button" onClick={()=>dlg.current?.close()}>닫기</button>{insp&&<button type="button" className="primary" disabled={!!busy||!name.trim()} onClick={()=>void save()}>{busy==='save'?'저장 중…':dup?'덮어쓰기':'저장'}</button>}</footer>
  </dialog>;
}

// Die 배치 미리보기: 칸 = Die(c, r) 자리(µm), 원 = Wafer 지름, 아래 삼각 = Notch(Flat Pos 3), 행 = 위가 작은 번호(Export 맵과 같음)
function DiePreview({p}:{p:Prof}){
  const R=p.diamMm*500,ox=p.offX||0,oy=p.offY||0,pad=R*.06;
  return <svg className="dprev" viewBox={`${p.centerX-R-pad} ${p.centerY-R-pad} ${2*(R+pad)} ${2*(R+pad)}`} role="img" aria-label={`Die 배치 미리보기, Die ${p.dies.length}개`}>
    <circle cx={p.centerX} cy={p.centerY} r={R} className="wf"/>
    {p.dies.map(([c,r])=><rect key={c+','+r} x={c*p.pitchX+ox} y={r*p.pitchY+oy} width={p.pitchX} height={p.pitchY} className="die"/>)}
    {p.flatPos===3&&<path d={`M${p.centerX-R*.04} ${p.centerY+R} L${p.centerX} ${p.centerY+R*.94} L${p.centerX+R*.04} ${p.centerY+R} Z`} className="notch"/>}
  </svg>;
}
