import {Fragment,useEffect,useMemo,useState} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {desktop,errorText,pickFolder} from './desktop';
import {notify} from './ui';
import {openPath} from './OpenPath';

/* Wafer Stack (TB500, 맨 위 탭 TB500 Review 조회 옆, Mini 포함 1A). 엔진 = param_manager/desktop_waferstack.py(계산 = waferstack.py).
   이 파일 = 기능만 도는 화면(소유자 12-09 "기능구현에만 집중, 세부 디자인은 다른 세션"). 겉모습 = 디자인 세션이 시안 v5 + 자동보정 화면 시안으로
   (기록 = docs/feature/WaferStack_기능.md '디자인 세션에 넘김'). 클래스 ws-* = 디자인 세션이 꾸밀 자리, 지금은 CSS 없음(지도 색만 임시 인라인).
   차례: Lot 폴더 → Layer 마다 폴더 하나(이 PC 기억) → [읽기] → Layer 리스트 | Layer 매칭 리스트 → 사진 매칭 → 관통 사슬 → [Status 저장]. */

type Folder={name:string;layer:string;kind:string;star:boolean};
type Open={lot:string;name:string;folders:Folder[];choice:Record<string,string>;stages:string[];remembered:boolean|null};
type Layer={key:string;folder:string;path:string;kind:string;eq:string;files:number;n:number;bad:string[];nbad:number;tools:string[];wafers:string[];maps:Record<string,[number,number][]>};
type Card={lo:number;cands:[number,number][]};
type Count={N:number;t:number;c:number;p:number;a:number;n:number};
type Pair={id:string;lo:string;up:string;loTool:string;upTool:string;wafers:string[];st:string;far:boolean;status:string;text:string;why:string;
  F:{c:[number,number];spots:number;wafers:number;defs:number}|null;corr:[number,number]|null;mode:string|null;applied:boolean;
  picks:[number,number|null][];spot:[number,number];cards:Card[];count:Count;need:boolean};
type Res={st:string;lo:(number|null)[];dd:(number|null)[]};
type Chain={root:[string,number];steps:{layer:string;defects:number[];dashed:boolean}[]};
type Cfg={cand:number;judge:number;chk:number};
type Result={lot:string;name:string;layers:Layer[];skipped:string[];pairs:Pair[];res:Record<string,Res>;
  base:Record<string,Record<string,[number|null,number|null]>>;chains:Chain[];cfg:Cfg;cfg0:Cfg;
  fixed:{circ:number;incl:number;minDef:number;minWaf:number;border:number};msg:string;changed:string[]};
// 결함 줄 = [Wafer, Die X, Die Y, Cam x, Cam y, 분류, 사진 이름, Recipe, 재리뷰(_Engr), 호기, 원래 값]
type Row=[string,number,number,number|null,number|null,string,string,unknown,number,string,unknown[]];
type Rows=Record<string,{raw:string[];rows:Row[]}>;
type Pick=Record<number,number|null|undefined>;   // 기준 사진(아래 결함 번호) → 위 결함 번호 | null(매칭 없음) | undefined(안 고름)

const ST:Record<string,string>={t:'관통',c:'확인 필요',p:'위치 없음',a:'맵이 다름',n:'관통 아님'};
const KIND:Record<string,string>={base:'1차',rescan:'재스캔',rereview:'재리뷰',skip:'Skip'};
const LKIND:Record<string,string>={kla:'KLA',cam_scan:'Cam 스캔',cam_rev:'Cam 리뷰',empty:'자료 없음'};
const CFG:[keyof Cfg,string,string][]=[
  ['cand','사진 매칭 후보 범위','자동 보정: 기본 값으로 옮긴 뒤 같은 Die 매칭 중 이 거리 안만 보정 초점 찾기에 씀. 안에 매칭 없음 = Die 전체에서 다시 찾음'],
  ['judge','관통 판정 범위','보정한 자리에서 같은 Wafer, 같은 Die 의 가장 가까운 아래 Layer 결함이 이 안 = 관통'],
  ['chk','수동 보정시 사진 매칭 후보 범위','자동 보정 안 된 Layer 매칭: 기본 값 자리에서 이 안 = 확인 필요, 사진 매칭 창의 후보 사진']];
const DIE_FILL:Record<string,string>={t:'#c62828',c:'#f9a825',n:'#90a4ae',lo:'#d7dde2',e:'#ffffff'};   // 임시 색(디자인 세션이 바꿈)
const num=(v:number|null|undefined,d=1)=>v===null||v===undefined?'-':v.toLocaleString('ko-KR',{maximumFractionDigits:d,minimumFractionDigits:d});
const xy=(p:[number|null,number|null]|null|undefined)=>p?`(${num(p[0])}, ${num(p[1])})`:'-';
const keyOf=(L:string,i:number)=>L+'#'+i;

// 사진: 엔진 'wsphoto' 자리는 하나라 차례대로 받음, Lot 을 다시 읽으면 비움
const photos=new Map<string,string>();
let photoQ:Promise<unknown>=Promise.resolve();
function getPhoto(layer:string,i:number):Promise<string>{
  const k=keyOf(layer,i),got=photos.get(k);
  if(got!==undefined)return Promise.resolve(got);
  const p=photoQ.then(async()=>{
    const r=(await desktop.request('ws_photo',{layer,i}).promise).waferstack as {mime:string;data:string};
    const s=`data:${r.mime};base64,${r.data}`;photos.set(k,s);return s;});
  photoQ=p.catch(()=>undefined);
  return p;
}
function Photo({layer,i,name}:{layer:string;i:number;name:string}){
  const [src,setSrc]=useState(photos.get(keyOf(layer,i)));
  const [err,setErr]=useState('');
  useEffect(()=>{if(!name||src)return;let live=true;
    getPhoto(layer,i).then(s=>{if(live)setSrc(s);},e=>{if(live)setErr(errorText(e));});return()=>{live=false;};},[layer,i,name,src]);
  if(!name)return <span className="ws-nophoto">사진 없음</span>;
  return <figure className="ws-photo">{src?<img src={src} alt={name} style={{maxWidth:240,maxHeight:200}}/>:<span>{err||'사진 불러오는 중…'}</span>}<figcaption>{name}</figcaption></figure>;
}

function defectText(R:Rows,L:string,i:number){
  const r=R[L]?.rows[i];if(!r)return `${L} #${i+1}`;
  return `${L} #${i+1} Die (${r[1]}, ${r[2]}) ${r[5]||''}`.trim();
}
function rawText(R:Rows,L:string,r:Row){return R[L].raw.map((n,k)=>`${n} ${r[10][k]??''}`).join(', ');}

export function WaferStack(){
  const [path,setPath]=useState('');
  const [open,setOpen]=useState<Open>();
  const [busy,setBusy]=useState('');
  const [progress,setProgress]=useState('');
  const [res,setRes]=useState<Result>();
  const [rows,setRows]=useState<Rows>({});
  const [cfg,setCfg]=useState<Record<keyof Cfg,string>>({cand:'',judge:'',chk:''});
  const [tab,setTab]=useState<'layers'|'pairs'>('pairs');
  const [selLayer,setSelLayer]=useState('');
  const [selPair,setSelPair]=useState('');
  const [wafer,setWafer]=useState('');
  const [die,setDie]=useState<[number,number]|null>(null);
  const [why,setWhy]=useState('');
  const [pickFor,setPickFor]=useState<Pair>();
  const [saved,setSaved]=useState<{path:string;folder:string}>();

  async function call<T>(method:string,params:Record<string,unknown>,label=''):Promise<T|undefined>{
    if(label){setBusy(label);setProgress('');}
    try{return (await desktop.request(method,params,v=>{if(v.message)setProgress(v.message);}).promise).waferstack as T;}
    catch(e){notify(errorText(e),'error');return undefined;}
    finally{if(label){setBusy('');setProgress('');}}
  }
  async function openLot(p:string){
    const o=await call<Open>('ws_open',{path:p},'open');if(!o)return;
    setOpen(o);setPath(o.lot);setRes(undefined);setRows({});setSaved(undefined);
  }
  async function pickLot(){const p=await pickFolder();if(p)await openLot(p);}
  async function choose(layer:string,folder:string|null){
    const o=await call<Open>('ws_choose',{layer,folder});if(o){setOpen(o);setRes(undefined);}
  }
  async function pickOther(layer:string){const p=await pickFolder();if(p)await choose(layer,p);}
  async function fetchRows(r:Result){
    const out:Rows={};
    for(const L of r.layers){
      const all:Row[]=[];let raw:string[]=[];
      for(let start=0;;){
        const g=await call<{total:number;rows:Row[];raw:string[]}>('ws_layer',{key:L.key,start});if(!g)return;
        all.push(...g.rows);raw=g.raw;start+=g.rows.length;
        if(!g.rows.length||start>=g.total)break;
      }
      out[L.key]={raw,rows:all};
    }
    setRows(out);
  }
  function show(r:Result){
    setRes(r);setCfg({cand:String(r.cfg.cand),judge:String(r.cfg.judge),chk:String(r.cfg.chk)});
    if(!r.pairs.some(p=>p.id===selPair)){setSelPair(r.pairs[0]?.id||'');setWafer('');setDie(null);}
  }
  async function load(){
    photos.clear();setSaved(undefined);
    const r=await call<Result>('ws_load',{},'load');if(!r)return;
    show(r);setSelLayer(r.layers[0]?.key||'');await fetchRows(r);
    if(r.changed.length)notify(`자료 바뀜: ${r.changed.join(', ')}. 고른 사진 매칭은 그대로 두고 다시 판정했습니다`,'info');
  }
  async function stop(){await call('ws_stop',{});setProgress('멈추는 중… (지금 읽는 폴더가 끝나면 멈춥니다)');}
  async function judge(reset=false){
    const c:Record<string,number>={};
    if(!reset)for(const [k] of CFG){const v=Number(cfg[k]);if(!Number.isFinite(v)){notify('판정 설정에 숫자를 넣으세요','error');return;}c[k]=v;}
    const before=res?.pairs.reduce((a,p)=>a+p.count.t,0)||0;
    const r=await call<Result>('ws_judge',{cfg:c},'judge');if(!r)return;
    show(r);notify(`다시 계산: 관통 ${before} → ${r.pairs.reduce((a,p)=>a+p.count.t,0)}`,'ok');
  }

  const pair=res?.pairs.find(p=>p.id===selPair);
  const cfgChanged=!!res&&CFG.some(([k])=>Number(cfg[k])!==res.cfg[k]);
  const need=res?res.pairs.reduce((a,p)=>a+p.count.c,0):0;

  async function save(){
    if(!res)return;
    if(need&&!window.confirm(`확인 필요 ${need}개가 남아 있습니다. 그대로 저장할까요?`))return;   // 6C: 남아도 저장
    setBusy('save');
    try{
      // 6E: 사진 = 관통, 확인 필요 결함(위 결함 + 이어진 아래 결함)만 넣고 나머지는 이름만
      const want:[string,number][]=[];
      for(const p of res.pairs){const R:Res=res.res[p.up];
        for(let j=0;j<R.st.length;j++)if((R.st[j]==='t'||R.st[j]==='c')&&p.wafers.includes(rows[p.up]?.rows[j]?.[0])){
          if(rows[p.up].rows[j][6])want.push([p.up,j]);const i=R.lo[j];if(i!==null&&rows[p.lo]?.rows[i]?.[6])want.push([p.lo,i]);}}
      const uniq=[...new Map(want.map(w=>[keyOf(...w),w])).values()];
      const pic:Record<string,string>={};
      for(let n=0;n<uniq.length;n++){setProgress(`사진 넣는 중 ${n+1} / ${uniq.length}`);
        try{pic[keyOf(...uniq[n])]=await getPhoto(...uniq[n]);}catch{/* 못 받은 사진 = 이름만 */}}
      setProgress('HTML 만드는 중');
      const css=[...document.styleSheets].flatMap(s=>{try{return [...s.cssRules].map(r=>r.cssText);}catch{return [];}}).join('\n');
      const body=renderToStaticMarkup(<StatusDoc r={res} rows={rows} pic={pic}/>);
      const html=`<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>${res.name} Wafer Stack Status</title><style>${css}</style></head><body>${body}</body></html>`;
      const bytes=new TextEncoder().encode(html),CH=2_000_000;
      let stem=`${res.name}_WaferStack_Status`,out:{stem:string;path:string;folder:string}|undefined;
      for(let o=0;o<bytes.length;o+=CH){
        setProgress(`저장 중 ${Math.min(100,Math.round((o+CH)/bytes.length*100))}%`);
        const part=bytes.subarray(o,o+CH);let bin='';for(let k=0;k<part.length;k+=0x8000)bin+=String.fromCharCode(...part.subarray(k,k+0x8000));
        out=(await desktop.request('ws_save',{name:stem,data:btoa(bin),append:o>0}).promise).waferstack as typeof out;
        stem=out!.stem;
      }
      if(out){setSaved(out);notify('Status 저장: '+out.path,'ok');}
    }catch(e){notify(errorText(e),'error');}
    finally{setBusy('');setProgress('');}
  }

  return <section className="panel ws">
    <div className="section-heading"><div><span className="step">TB500</span><h2>Wafer Stack</h2></div></div>
    <p className="hint">Conder Scan 폴더 안 Lot 폴더를 고르면 Layer 마다 결함이 위 Layer 까지 같은 자리인지(관통) 판정합니다. 원본 폴더는 읽기만 합니다.</p>

    <div className="ws-lot">
      <label className="field">Lot 폴더 <input aria-label="Lot 폴더" value={path} spellCheck={false} onChange={e=>setPath(e.target.value)}
        onKeyDown={e=>{if(e.key==='Enter'&&path.trim())void openLot(path);}}/></label>
      <button type="button" disabled={!!busy} onClick={()=>void pickLot()}>폴더 고르기</button>
      <button type="button" disabled={!!busy||!path.trim()} onClick={()=>void openLot(path)}>열기</button>
    </div>

    {open&&<div className="ws-folders">
      <h3>Layer 마다 폴더 {open.remembered&&<span className="hint">(이 PC 에 기억한 선택)</span>}</h3>
      <table className="ws-table"><thead><tr><th>Layer</th><th>폴더</th><th></th></tr></thead><tbody>
        {open.stages.map(k=>{const cur=open.choice[k]||'';const abs=cur&&!open.folders.some(f=>f.name===cur);
          return <tr key={k}><td>{k}</td><td><select aria-label={k+' 폴더'} value={cur} disabled={!!busy} onChange={e=>void choose(k,e.target.value||null)}>
            <option value="">(없음)</option>
            {abs&&<option value={cur}>{cur}</option>}
            {open.folders.map(f=><option key={f.name} value={f.name}>{f.name}{f.layer&&f.layer!==k?` (${f.layer})`:''}{f.kind&&KIND[f.kind]?` [${KIND[f.kind]}]`:''}</option>)}
          </select></td><td><button type="button" disabled={!!busy} onClick={()=>void pickOther(k)} title="Lot 폴더 밖 장비 스캔 폴더 등">다른 폴더…</button></td></tr>;})}
      </tbody></table>
      <div className="ws-run">
        <button type="button" className="primary" disabled={!!busy||!Object.keys(open.choice).length} onClick={()=>void load()}>{busy==='load'?'읽는 중…':'읽기'}</button>
        <button type="button" disabled={busy!=='load'} onClick={()=>void stop()}>멈춤</button>
        {busy&&<span className="hint"><span className="spinner" aria-hidden="true"/> {progress||'처리 중…'}</span>}
      </div>
    </div>}

    {res&&<div className="ws-result">
      {res.changed.length>0&&<p className="warn">자료 바뀜: {res.changed.join(', ')} (고른 폴더의 파일이 지난번과 다름, 다시 판정함)</p>}
      {res.skipped.length>0&&<p className="hint">자료 없는 Layer = 건너뜀: {res.skipped.join(', ')}</p>}
      {res.layers.length<2&&<p className="warn">결함이 있는 Layer 가 둘 이상이어야 판정합니다.</p>}

      <div className="ws-cfg"><h3>판정 설정</h3>
        {CFG.map(([k,nm,mean])=><label key={k} className="field" title={mean}>{nm} (µm) <input type="number" min={1} max={5000} value={cfg[k]} onChange={e=>setCfg({...cfg,[k]:e.target.value})}/>
          <span className="hint">기본 {res.cfg0[k]}</span></label>)}
        <button type="button" className={cfgChanged?'primary':''} disabled={!!busy||!cfgChanged} onClick={()=>void judge()}>다시 계산</button>
        <button type="button" disabled={!!busy} onClick={()=>void judge(true)}>기본 값으로</button>
        <p className="hint">안에서 고정: 보정 초점 원 {res.fixed.circ} µm, 보정 초점 범위 {res.fixed.incl} µm, 자동 보정 기준 결함 {res.fixed.minDef}개 + Wafer {res.fixed.minWaf}장, 판정 경계 {res.fixed.border} µm</p>
      </div>

      <div className="ws-actions">
        <button type="button" className="primary" disabled={!!busy} onClick={()=>void save()}>{busy==='save'?'저장 중…':'Status 저장'}</button>
        {need>0&&<span className="warn">확인 필요 {need}개</span>}
        {saved&&<><span className="hint">{saved.path}</span><button type="button" onClick={()=>void openPath(saved.folder)}>폴더 열기</button></>}
      </div>

      <div className="subtabs" role="tablist">
        <button type="button" role="tab" aria-selected={tab==='layers'} className={tab==='layers'?'active':''} onClick={()=>setTab('layers')}>Layer 리스트</button>
        <button type="button" role="tab" aria-selected={tab==='pairs'} className={tab==='pairs'?'active':''} onClick={()=>setTab('pairs')}>Layer 매칭 리스트</button>
      </div>

      {tab==='layers'?<LayerList r={res} sel={selLayer} onSel={setSelLayer}/>
        :<PairList r={res} sel={selPair} onSel={id=>{setSelPair(id);setWafer('');setDie(null);}} onWhy={setWhy} onPick={setPickFor}/>}
      {why&&<p className="ws-why" role="note">{why} <button type="button" className="linklike" onClick={()=>setWhy('')}>닫기</button></p>}

      {tab==='layers'&&selLayer&&rows[selLayer]&&<DefectTable r={res} rows={rows} L={selLayer}/>}
      {tab==='pairs'&&pair&&rows[pair.up]&&<PairView r={res} rows={rows} p={pair} wafer={wafer||pair.wafers[0]} setWafer={w=>{setWafer(w);setDie(null);}} die={die} setDie={setDie}/>}

      <ChainList r={res} rows={rows}/>
    </div>}

    {pickFor&&res&&rows[pickFor.lo]&&<PickDialog p={pickFor} rows={rows} msg={res.msg} onClose={()=>setPickFor(undefined)}
      onDone={r=>{show(r);setPickFor(undefined);}}/>}
  </section>;
}

function LayerList({r,sel,onSel}:{r:Result;sel:string;onSel:(k:string)=>void}){
  return <table className="ws-table ws-layers"><thead><tr><th>Layer</th><th>장비</th><th>폴더</th><th>호기</th><th>Wafer</th><th>결함</th><th>관통</th><th>확인 필요</th><th>못 읽은 이름</th></tr></thead>
    <tbody>{r.layers.map(L=>{const s=r.res[L.key]?.st||'';
      return <tr key={L.key} className={sel===L.key?'sel':''} onClick={()=>onSel(L.key)}>
        <td><b>{L.key}</b></td><td>{LKIND[L.kind]||L.kind}</td><td title={L.path}>{L.folder}</td><td>{L.tools.join(', ')}</td><td>{L.wafers.length}</td>
        <td>{L.n}</td><td>{[...s].filter(x=>x==='t').length}</td><td>{[...s].filter(x=>x==='c').length}</td><td title={L.bad.join('\n')}>{L.nbad||''}</td></tr>;})}
    </tbody></table>;
}

function PairList({r,sel,onSel,onWhy,onPick,doc}:{r:Result;sel?:string;onSel?:(id:string)=>void;onWhy?:(s:string)=>void;onPick?:(p:Pair)=>void;doc?:boolean}){
  return <table className="ws-table ws-pairs"><thead><tr><th>Layer 매칭</th><th>호기</th><th>Wafer</th><th>상태</th><th>보정 값 (µm)</th>
    <th>관통</th><th>확인 필요</th><th>관통 아님</th><th>위치 없음</th><th>맵이 다름</th>{!doc&&<th></th>}</tr></thead>
    <tbody>{r.pairs.map(p=><tr key={p.id} className={'ws-st-'+p.status+(sel===p.id?' sel':'')} onClick={()=>onSel?.(p.id)}>
      <td><b>{p.lo} → {p.up}</b></td><td>{p.loTool} → {p.upTool}</td><td>{p.wafers.length}</td>
      <td>{p.text}{p.far&&' (Die 전체)'}{(p.status==='chk'||(p.why&&p.status!=='conf'))&&<div className="ws-msg">{p.status==='chk'&&r.msg}
        {p.why&&!doc&&<button type="button" className="linklike" title={p.why} onClick={e=>{e.stopPropagation();onWhy?.(p.why);}}> [?]</button>}
        {p.why&&doc&&<span className="hint"> ({p.why})</span>}</div>}</td>
      <td>{xy(p.corr)}</td><td>{p.count.t}</td><td>{p.count.c||''}</td><td>{p.count.n||''}</td><td>{p.count.p||''}</td><td>{p.count.a||''}</td>
      {!doc&&<td>{p.cards.length>0&&<button type="button" className={p.need?'primary':''} onClick={e=>{e.stopPropagation();onPick?.(p);}}>사진 매칭 ({p.cards.length})</button>}</td>}
    </tr>)}</tbody></table>;
}

function PairView({r,rows,p,wafer,setWafer,die,setDie}:{r:Result;rows:Rows;p:Pair;wafer:string;setWafer:(w:string)=>void;die:[number,number]|null;setDie:(d:[number,number]|null)=>void}){
  const R=r.res[p.up],U=rows[p.up].rows,D=rows[p.lo]?.rows||[];
  const items=useMemo(()=>U.map((u,j)=>({u,j})).filter(({u})=>u[0]===wafer),[U,wafer]);
  const lo=r.layers.find(L=>L.key===p.lo),up=r.layers.find(L=>L.key===p.up);
  const cells=useMemo(()=>{
    const m=new Map<string,{X:number;Y:number;st:string;t:number;c:number;n:number}>();
    const cell=(X:number,Y:number)=>{const k=X+','+Y;let c=m.get(k);if(!c){c={X,Y,st:'e',t:0,c:0,n:0};m.set(k,c);}return c;};
    for(const [X,Y] of [...(lo?.maps[wafer]||[]),...(up?.maps[wafer]||[])])cell(X,Y);
    for(const d of D)if(d[0]===wafer){const c=cell(d[1],d[2]);if(c.st==='e')c.st='lo';}
    for(const {u,j} of items){const c=cell(u[1],u[2]),s=R.st[j];
      if(s==='t'){c.t++;c.st='t';}else if(s==='c'){c.c++;if(c.st!=='t')c.st='c';}else{c.n++;if(c.st==='e'||c.st==='lo')c.st='n';}}
    return [...m.values()];
  },[lo,up,D,items,R,wafer]);
  const S=14,xs=cells.map(c=>c.X),ys=cells.map(c=>c.Y),x0=Math.min(...xs),x1=Math.max(...xs),y1=Math.max(...ys),y0=Math.min(...ys);
  const shown=die?items.filter(({u})=>u[1]===die[0]&&u[2]===die[1]):items;
  const base=r.base[p.up]?.[wafer];
  return <div className="ws-pair">
    <h3>{p.lo} → {p.up} ({p.loTool} → {p.upTool})</h3>
    <label className="field">Wafer <select aria-label="Wafer" value={wafer} onChange={e=>setWafer(e.target.value)}>{p.wafers.map(w=><option key={w}>{w}</option>)}</select></label>
    <span className="hint"> 보정 값 {xy(p.corr)}, 맨 아래 Layer 기준 보정 값(이 Wafer) {xy(base)}</span>
    {cells.length>0&&<svg className="ws-map" role="img" aria-label="Wafer Map" width={(x1-x0+1)*S+2} height={(y1-y0+1)*S+2}>
      {cells.map(c=><rect key={c.X+','+c.Y} x={(c.X-x0)*S+1} y={(y1-c.Y)*S+1} width={S-1} height={S-1} fill={DIE_FILL[c.st]} stroke="#9aa5b1"
        strokeWidth={die&&die[0]===c.X&&die[1]===c.Y?2:0.5} onClick={()=>setDie(die&&die[0]===c.X&&die[1]===c.Y?null:[c.X,c.Y])}>
        <title>{`Die (${c.X}, ${c.Y}) 관통 ${c.t}, 확인 필요 ${c.c}, 관통 아님 ${c.n}`}</title></rect>)}
    </svg>}
    {die&&<p className="hint">Die ({die[0]}, {die[1]}) 만 <button type="button" className="linklike" onClick={()=>setDie(null)}>모두 보기</button></p>}
    <div className="table-scroll"><table className="ws-table"><thead><tr><th>#</th><th>Die</th><th>Cam x, y</th><th>원래 값</th><th>분류</th><th>판정</th><th>아래 결함</th><th>거리 µm</th></tr></thead>
      <tbody>{shown.map(({u,j})=>{const s=R.st[j],i=R.lo[j];
        return <tr key={j} className={'ws-'+s}><td>{j+1}</td><td>({u[1]}, {u[2]})</td><td>{xy([u[3],u[4]])}</td><td>{rawText(rows,p.up,u)}</td><td>{u[5]}</td>
          <td>{ST[s]}</td><td>{i!==null&&i!==undefined?defectText(rows,p.lo,i):''}</td><td>{num(R.dd[j])}</td></tr>;})}</tbody></table></div>
  </div>;
}

function DefectTable({r,rows,L,all}:{r:Result;rows:Rows;L:string;all?:boolean}){
  const R=r.res[L],bottom=r.layers[0]?.key===L,lower=r.layers[r.layers.findIndex(x=>x.key===L)-1]?.key;
  const [w,setW]=useState('');
  const list=rows[L].rows.map((u,j)=>({u,j})).filter(({u})=>!w||u[0]===w);
  return <div className="ws-defects"><h3>{L} 결함 {rows[L].rows.length}개</h3>
    <label className="field">Wafer <select aria-label="Wafer 거르기" value={w} onChange={e=>setW(e.target.value)}><option value="">전체</option>
      {r.layers.find(x=>x.key===L)?.wafers.map(x=><option key={x}>{x}</option>)}</select></label>
    <div className="table-scroll"><table className="ws-table"><thead><tr><th>#</th><th>Wafer</th><th>Die</th><th>Cam x, y</th><th>원래 값</th><th>분류</th>
      <th>Recipe</th><th>재리뷰</th><th>호기</th><th>사진</th>{!bottom&&<><th>판정</th><th>아래 결함</th></>}</tr></thead>
      <tbody>{(all?list:list.slice(0,2000)).map(({u,j})=><tr key={j} className={'ws-'+(R?.st[j]||'')}>
        <td>{j+1}</td><td>{u[0]}</td><td>({u[1]}, {u[2]})</td><td>{xy([u[3],u[4]])}</td><td>{rawText(rows,L,u)}</td><td>{u[5]}</td>
        <td>{u[7]===null||u[7]===undefined?'':String(u[7])}</td><td>{u[8]?'Engr':''}</td><td>{u[9]}</td><td>{u[6]||'-'}</td>
        {!bottom&&<><td>{ST[R.st[j]]}</td><td>{R.lo[j]!==null&&lower?defectText(rows,lower,R.lo[j]!):''}</td></>}</tr>)}</tbody></table></div>
    {!all&&list.length>2000&&<p className="hint">앞 2,000줄만 보임(Wafer 를 고르면 줄어듦)</p>}
  </div>;
}

function ChainList({r,rows,pic}:{r:Result;rows:Rows;pic?:Record<string,string>}){
  const [open,setOpen]=useState<number|null>(null);
  if(!r.chains.length)return <p className="hint">관통 사슬 없음</p>;
  return <div className="ws-chains"><h3>관통 사슬 {r.chains.length}개 <span className="hint">(아래 Layer 부터, 점선 = 확인 필요 고리)</span></h3>
    <table className="ws-table"><thead><tr><th>Wafer</th><th>Die</th><th>사슬</th>{!pic&&<th></th>}</tr></thead><tbody>
      {r.chains.map((c,n)=>{const root=rows[c.root[0]]?.rows[c.root[1]];
        return <Fragment key={n}><tr className={c.steps.some(s=>s.dashed)?'ws-dashed':''}>
          <td>{root?.[0]}</td><td>{root?`(${root[1]}, ${root[2]})`:''}</td>
          <td>{c.steps.map((s,k)=><span key={k}>{k>0&&(s.dashed?' ┄ ':' → ')}{s.layer} {s.defects.map(i=>'#'+(i+1)).join(', ')}{s.dashed&&' (확인 필요)'}</span>)}</td>
          {!pic&&<td><button type="button" className="linklike" onClick={()=>setOpen(open===n?null:n)}>{open===n?'사진 닫기':'사진'}</button></td>}</tr>
          {(pic||open===n)&&<tr><td colSpan={4}><div className="ws-chainphotos">{c.steps.flatMap(s=>s.defects.map(i=>{const name=rows[s.layer]?.rows[i]?.[6]||'';
            return <div key={s.layer+i}><b>{s.layer} #{i+1}</b>{pic?(pic[keyOf(s.layer,i)]?<img src={pic[keyOf(s.layer,i)]} alt={name} style={{maxWidth:240,maxHeight:200}}/>:null)
              :<Photo layer={s.layer} i={i} name={name}/>}{pic&&<div>{name||'사진 없음'}</div>}</div>;}))}</div></td></tr>}
        </Fragment>;})}
    </tbody></table></div>;
}

/* 사진 매칭 창(4절, 6절): 기준 사진(아래 결함)마다 같은 Die 위 결함 후보(가까운 순) + '매칭 없음', 미리 고르지 않음.
   [확인] = 안 고른 기준 사진 → 매칭 없음 확인, 자동 보정 안 된 Layer 매칭에서 매칭 1개 → 경고(2개 필요), 두 곳 같은 수 → 하나 더 고르기 또는 한 곳 고름. */
function PickDialog({p,rows,msg,onClose,onDone}:{p:Pair;rows:Rows;msg:string;onClose:()=>void;onDone:(r:Result)=>void}){
  const [pick,setPick]=useState<Pick>(()=>Object.fromEntries(p.picks.filter(([i])=>p.cards.some(c=>c.lo===i))));
  const [ask,setAsk]=useState<{kind:'none'|'one'|'tie';n?:number;tie?:number[][]}>();
  const [busy,setBusy]=useState(false);
  const manual=p.st!=='auto';
  const left=p.cards.filter(c=>pick[c.lo]===undefined).length;
  const matched=p.cards.filter(c=>typeof pick[c.lo]==='number').length;
  async function req<T>(method:string,picks:Pick){
    const list=p.cards.map(c=>[c.lo,typeof picks[c.lo]==='number'?picks[c.lo]:null]);
    return (await desktop.request(method,{pair:p.id,picks:list}).promise).waferstack as T;
  }
  async function submit(step:'none'|'one'|'tie'|'apply',picks=pick){
    try{
      if(step==='none'&&left){setAsk({kind:'none',n:left});return;}
      if((step==='none'||step==='one')&&manual&&matched===1){setAsk({kind:'one'});return;}
      setBusy(true);
      const plan=await req<{mode:string;tie?:number[][];drop?:number[]}>('ws_plan',picks);
      if(plan.mode==='tie'){setAsk({kind:'tie',tie:plan.tie});return;}
      const r=await req<Result>('ws_apply',picks);
      if(plan.drop?.length)notify(`고른 매칭 중 적은 쪽 ${plan.drop.length}개 = 매칭 없음 처리`,'info');
      onDone(r);
    }catch(e){notify(errorText(e),'error');}
    finally{setBusy(false);}
  }
  function keepTie(g:number[]){   // 한 곳 고름 = 다른 곳 매칭은 매칭 없음
    const all=new Set(ask?.tie?.flat());const next={...pick};for(const i of all)if(!g.includes(i))next[i]=null;
    setPick(next);setAsk(undefined);void submit('apply',next);
  }
  return <dialog open className="ws-pick" aria-label="사진 매칭">
    <h3>사진 매칭: {p.lo} → {p.up} ({p.loTool} → {p.upTool})</h3>
    <p className="hint">{manual?msg:'판정 경계(확인 필요) 결함의 매칭을 사진으로 고르세요.'} 기준 사진 {p.cards.length}개, 고름 {p.cards.length-left}개(매칭 {matched}개)</p>
    {p.cards.map(c=>{const b=rows[p.lo].rows[c.lo];
      return <div key={c.lo} className="ws-card">
        <div className="ws-base"><b>기준 {p.lo} #{c.lo+1}</b> {b[0]} Die ({b[1]}, {b[2]}) {b[5]}<Photo layer={p.lo} i={c.lo} name={b[6]}/></div>
        <div className="ws-cands">{c.cands.map(([j,dd])=>{const u=rows[p.up].rows[j];
          return <label key={j} className={'ws-cand'+(pick[c.lo]===j?' sel':'')}><input type="radio" name={'c'+c.lo} checked={pick[c.lo]===j} onChange={()=>setPick({...pick,[c.lo]:j})}/>
            {p.up} #{j+1} {u[5]} ({num(dd)} µm){j===c.cands[0]?.[0]&&' 추천'}<Photo layer={p.up} i={j} name={u[6]}/></label>;})}
          <label className={'ws-cand'+(pick[c.lo]===null?' sel':'')}><input type="radio" name={'c'+c.lo} checked={pick[c.lo]===null} onChange={()=>setPick({...pick,[c.lo]:null})}/>매칭 없음</label>
        </div></div>;})}
    {ask?<div className="ws-ask" role="alertdialog">
      {ask.kind==='none'&&<><p>고르지 않은 기준 사진 {ask.n}개 = 매칭 없음 처리</p>
        <button type="button" onClick={()=>setAsk(undefined)}>돌아가기</button>
        <button type="button" className="primary" onClick={()=>{const next={...pick};for(const c of p.cards)if(next[c.lo]===undefined)next[c.lo]=null;setPick(next);setAsk(undefined);void submit('one',next);}}>매칭 없음으로 확인</button></>}
      {ask.kind==='one'&&<><p>매칭 1개 (2개 필요). 사진 매칭 2개를 고르면 보정 값이 더 확실합니다.</p>
        <button type="button" onClick={()=>setAsk(undefined)}>돌아가기</button>
        <button type="button" className="primary" onClick={()=>{setAsk(undefined);void submit('tie');}}>1개로 진행</button></>}
      {ask.kind==='tie'&&<><p>고른 매칭이 두 곳으로 나뉨(같은 수). 매칭을 하나 더 고르거나 한 곳을 고르세요.</p>
        <button type="button" onClick={()=>setAsk(undefined)}>매칭 1개 더 고르기</button>
        {ask.tie?.map((g,k)=><button type="button" key={k} onClick={()=>keepTie(g)}>{g.map(i=>`${p.lo} #${i+1}`).join(', ')} 쪽</button>)}</>}
    </div>
    :<div className="ws-pickbar"><button type="button" onClick={onClose}>취소</button>
      <button type="button" className="primary" disabled={busy} onClick={()=>void submit('none')}>확인</button></div>}
  </dialog>;
}

/* Status 저장(6A, 6B, 6E): 화면과 같은 부품, 같은 클래스(앱 CSS 를 그대로 넣음), 단추 없음. */
function StatusDoc({r,rows,pic}:{r:Result;rows:Rows;pic:Record<string,string>}){
  return <section className="panel ws ws-status">
    <div className="section-heading"><div><span className="step">TB500</span><h2>Wafer Stack Status: {r.name}</h2></div></div>
    <p className="hint">{r.lot}, 저장 {new Date().toLocaleString('ko-KR')}. 판정 설정: {CFG.map(([k,nm])=>`${nm} ${r.cfg[k]} µm`).join(', ')}</p>
    {r.skipped.length>0&&<p className="hint">자료 없는 Layer = 건너뜀: {r.skipped.join(', ')}</p>}
    <LayerList r={r} sel="" onSel={()=>undefined}/>
    <PairList r={r} doc/>
    <ChainList r={r} rows={rows} pic={pic}/>
    {r.layers.map(L=>rows[L.key]&&<DefectTable key={L.key} r={r} rows={rows} L={L.key} all/>)}
  </section>;
}
