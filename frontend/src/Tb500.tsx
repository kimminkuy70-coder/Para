import {useEffect,useMemo,useRef,useState} from 'react';
import {desktop,errorText,pickFolder} from './desktop';
import {notify} from './ui';
import {Results,HistoryView,ReportView,toDate,type Lookup,type History,type Report,type State,type Update} from './tb500Parts';

/* TB500 Review 조회 (v14.4.2, 소유자 2026-11-23) — 맨 위 탭(KLA 와 설정 사이, AOI Manager Mini 에도).
   리뷰 전용 HTML(TB500_Review.html, 브랜치 version_TB500_review — 앱이 없는 PC 용으로 유지)의 조회를 앱 안으로 옮겼다.
   엔진 = param_manager/desktop_tb500.py: Conder Scan 폴더는 이름만 읽고(쓰기 없음), Camtek · KLA 는 이 PC 의 로컬 캐시.
   HTML 의 브라우저 허용 창 · 폴더 연결(IndexedDB) · 내 PC 캐시 폴더가 없다 — 파일은 엔진이 직접 읽는다.
   [OneDrive 에서 최신 캐시 받기] = 기존 Batch Report · KLA [OneDrive 에서 불러오기]를 한 번에(tb500_cache_update). */

const TAB='TB500 Review 조회';
const STALE_HOURS=24;
const parseLots=(text:string)=>{const seen=new Set<string>(),out:string[]=[];for(const x of text.split(/[\n\r\t,;]+/).map(s=>s.trim()).filter(Boolean)){if(!seen.has(x.toLowerCase())){seen.add(x.toLowerCase());out.push(x);}}return out;};
const mb=(n:number)=>(n/1048576).toFixed(1)+'MB';
const hoursSince=(s:string)=>{const d=toDate(s);return d?(Date.now()-d.getTime())/3600000:Infinity;};

export function Tb500(){
  const [state,setState]=useState<State>();
  const [stateError,setStateError]=useState('');
  const [busy,setBusy]=useState('');           // 'lookup' | 'cache' | 'conder'
  const [progress,setProgress]=useState('');
  const [text,setText]=useState('');
  const [result,setResult]=useState<Lookup>();
  const [hist,setHist]=useState<{data:History;layer:string}>();
  const [report,setReport]=useState<Report>();
  const [conderInput,setConderInput]=useState('');
  const histRef=useRef<HTMLDialogElement>(null);
  const repRef=useRef<HTMLDialogElement>(null);

  async function call<T>(method:string,params:Record<string,unknown>,label?:string):Promise<T|undefined>{
    if(label){setBusy(label);setProgress('');}
    try{return (await desktop.request(method,params,v=>{if(v.message)setProgress(v.message);}).promise).tb500 as T;}
    catch(e){notify(errorText(e),'error');return undefined;}
    finally{if(label){setBusy('');setProgress('');}}
  }
  async function loadState(){
    try{const s=(await desktop.request('tb500_state',{}).promise).tb500 as State;setState(s);setConderInput(s.conder);setStateError('');}
    catch(e){setStateError(errorText(e));}
  }
  useEffect(()=>{void loadState();
    // 다른 탭(Batch Report · KLA)에서 캐시를 불러왔을 수 있어 이 탭을 다시 열 때 상태를 새로 읽는다.
    const on=(e:Event)=>{if((e as CustomEvent<string>).detail===TAB)void loadState();};
    window.addEventListener('para:tab',on);return()=>window.removeEventListener('para:tab',on);},[]);
  useEffect(()=>{const d=histRef.current;if(hist&&d&&!d.open)d.showModal();if(!hist&&d?.open)d.close();},[hist]);
  useEffect(()=>{const d=repRef.current;if(report&&d&&!d.open)d.showModal();if(!report&&d?.open)d.close();},[report]);

  async function updateCache(){
    const r=await call<Update>('tb500_cache_update',{},'cache');if(!r)return;
    setState(r.state);
    const line=(label:string,x:Update['camtek'])=>label+': '+(x.status==='imported'?`${x.name} 받음`:x.status==='latest'?`이미 최신(${x.name})`:x.message||x.status);
    const bad=[r.camtek,r.kla].some(x=>x.status==='error'||x.status==='wait');
    notify(line('Camtek',r.camtek)+' / '+line('KLA',r.kla),bad?'error':'ok');
  }
  async function setConder(path:string){
    const r=await call<State>('tb500_set_conder',{path},'conder');
    if(r){setState(r);setConderInput(r.conder);setResult(undefined);notify(r.is_default?'Conder Scan 폴더를 기본 경로로 되돌렸습니다':'Conder Scan 폴더를 바꿨습니다','ok');}
  }
  async function pickConder(){const p=await pickFolder();if(p)await setConder(p);}
  const lots=useMemo(()=>parseLots(text),[text]);
  async function run(){
    if(!lots.length){notify('조회할 Lot 을 입력하세요','error');return;}
    setHist(undefined);setReport(undefined);
    const r=await call<Lookup>('tb500_lookup',{lots},'lookup');if(!r)return;
    setResult(r);
    notify(r.stopped?`조회를 중단했습니다: Lot ${r.lots}개 중 ${r.done}개까지 조회, 끝난 Lot 만 표에 보입니다`
      :`조회 완료: Lot ${r.lots}개, 재리뷰 필요 Layer ${r.summary.need}개`,r.stopped?'info':'ok');
  }
  async function stop(){await call('tb500_stop',{});setProgress('중단하는 중… (지금 읽는 폴더가 끝나면 멈춥니다)');}
  async function openHistory(i:number,layer=''){const h=await call<History>('tb500_history',{lot:i});if(h)setHist({data:h,layer});}
  async function openReport(id:number){const r=await call<Report>('tb500_report',{id});if(r)setReport(r);}
  async function copy(t:string){try{await navigator.clipboard.writeText(t);notify('경로를 복사했습니다','ok');}catch{notify('복사하지 못했습니다: '+t,'error');}}

  const age=state?.imported.at?hoursSince(state.imported.at):Infinity;
  const camtekText=!state?'…':state.camtek.error?'읽지 못함':state.camtek.files?`캐시 파일 ${state.camtek.files}개, ${mb(state.camtek.size)}`
    +(state.camtek.reports!==undefined?`, Batch Report ${state.camtek.reports.toLocaleString()}개, 호기 ${state.camtek.machines?.length||0}대`:''):'없음';
  const klaText=!state?'…':state.kla.error?'읽지 못함':state.kla.present?`색인 ${mb(state.kla.size)}`:'없음';

  return <section className="panel tb5">
    <div className="section-heading"><div><span className="step">TB500</span><h2>TB500 Review 조회</h2></div></div>
    <p className="hint">Conder Scan 폴더는 <b>이름만 읽고</b> 아무것도 쓰지 않습니다. 호기, 스캔 시각은 이 PC 의 Camtek(Batch Report), KLA 캐시에서 찾습니다.
      브라우저 허용 창 없이 프로그램이 직접 읽습니다.</p>
    {stateError&&<p className="warn">{stateError} <button className="linklike" onClick={()=>void loadState()}>다시 시도</button></p>}

    <div className="tb5-setup" data-tour="tb500:setup">
      <div className="tb5-box">
        <h4>Conder Scan 폴더 <span className="tb5-small">Lot 폴더들이 바로 아래에 있는 폴더, 읽기만</span></h4>
        <div className="tb5-row"><input aria-label="Conder Scan 폴더" value={conderInput} onChange={e=>setConderInput(e.target.value)} spellCheck={false}
          onKeyDown={e=>{if(e.key==='Enter'&&conderInput.trim()!==state?.conder)void setConder(conderInput);}}/>
          <button type="button" disabled={!!busy} onClick={()=>void pickConder()}>폴더 고르기</button>
          {conderInput.trim()!==(state?.conder||'')&&<button type="button" className="primary" disabled={!!busy} onClick={()=>void setConder(conderInput)}>저장</button>}
          {state&&!state.is_default&&<button type="button" disabled={!!busy} onClick={()=>void setConder('')} title={state.default_conder}>기본 경로로</button>}</div>
        <p className="tb5-small">{state?.is_default?'기본 경로입니다. ':''}파일 탐색기에서 이 폴더가 열리면 조회할 수 있습니다(네트워크 드라이브 연결 불필요).</p>
      </div>
      <div className="tb5-box">
        <h4>캐시 <span className="tb5-small">개발자가 OneDrive 캐시공유 폴더에 올린 것</span></h4>
        <p className="tb5-line"><b>Camtek</b> {camtekText}{state?.imported.camtek&&<span className="tb5-small">, 받은 zip {state.imported.camtek}</span>}</p>
        <p className="tb5-line"><b>KLA</b> {klaText}{state?.imported.kla&&<span className="tb5-small">, 받은 zip {state.imported.kla}</span>}</p>
        <div className="tb5-row"><button type="button" className="primary" data-tour="tb500:cache" disabled={!!busy} onClick={()=>void updateCache()}>
          {busy==='cache'?'받는 중…':'OneDrive 에서 최신 캐시 받기'}</button>
          <span className="tb5-small">Camtek, KLA 각각 가장 최근 zip, 크기와 SHA-256 이 맞을 때만, 받은 것과 같으면 건너뜀</span></div>
        {state&&(state.imported.at?age>=STALE_HOURS&&<p className="tb5-banner">캐시를 받은 지 {Math.floor(age/24)}일 {Math.floor(age%24)}시간 지났습니다({state.imported.at}). [OneDrive 에서 최신 캐시 받기]를 누르세요.</p>
          :<p className="tb5-banner">OneDrive 에서 캐시를 아직 받지 않았습니다 — [OneDrive 에서 최신 캐시 받기]를 누르세요(개발자 PC 처럼 직접 만든 캐시가 있으면 그대로 써도 됩니다).</p>)}
      </div>
    </div>

    <div className="tb5-input">
      <label className="field">Lot 목록 <span className="tb5-small">Excel 셀을 그대로 붙여 넣기, 줄바꿈, 탭, 쉼표로 나눔, 같은 Lot 은 한 번만, Ctrl+Enter = 조회</span>
        <textarea aria-label="Lot 목록" value={text} placeholder={'TB500.INT1041\nTB500.INT948'} onChange={e=>setText(e.target.value)}
          onKeyDown={e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)&&!busy)void run();}}/></label>
      <div className="tb5-row"><button type="button" className="primary" data-tour="tb500:run" disabled={!!busy||!lots.length} onClick={()=>void run()}>{busy==='lookup'?'조회 중…':`조회${lots.length?` (${lots.length})`:''}`}</button>
        <button type="button" disabled={busy!=='lookup'} onClick={()=>void stop()}>중단</button>
        <button type="button" disabled={!!busy} onClick={()=>{setText('');setResult(undefined);}}>초기화</button>
        {busy&&<span className="tb5-small"><span className="spinner" aria-hidden="true"/> {progress||'처리 중…'}</span>}</div>
    </div>

    {result&&<Results r={result} onHistory={(i,l)=>void openHistory(i,l)} onCopy={p=>void copy(p)}/>}

    <dialog className="tb5-win" ref={histRef} onClose={()=>setHist(undefined)} aria-label="Lot History">
      {hist&&<HistoryView h={hist.data} layer={hist.layer} setLayer={l=>setHist({...hist,layer:l})} onReport={id=>void openReport(id)} onClose={()=>setHist(undefined)}/>}
    </dialog>
    <dialog className="tb5-win" ref={repRef} onClose={()=>setReport(undefined)} aria-label="Batch Report">
      {report&&<ReportView r={report} onClose={()=>setReport(undefined)}/>}
    </dialog>
  </section>;
}
