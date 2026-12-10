import {useEffect,useState} from 'react';
import {desktop,errorText} from './desktop';
import {notify} from './ui';
import {openPath} from './OpenPath';
import './waferstacklab.css';

/* Wafer Stack 시험 결과지(화면 위 [🧪 시험 기록] 단추로 켬, 소유자 12-10 "버튼 따로"). 엔진 = desktop_waferstack.py ws_verdict, ws_lab_save, ws_lab_pack(파일 = desktop_waferstack_lab.py).
   Layer 매칭마다 사람 판정(맞음, 틀림, 모름) + 메모 → [시험 기록 저장] = Lot 하나 JSON(읽기 뒤 한 일 기록 포함, 엔진이 모음)
   → [결과지 모으기] = 로컬 `Wafer Stack 시험\` 의 JSON 전부 + 요약 CSV + 읽는 법 zip(Claude 에게 줌). */

type LabPair={id:string;lo:string;up:string;loTool:string;upTool:string;text:string};
type Verdict={v:string|null;memo:string};
type Saved={path:string;folder:string};
const VS=['맞음','틀림','모름'];

async function req<T>(method:string,params:Record<string,unknown>){return (await desktop.request(method,params).promise).waferstack as T;}

const KEY='para.ws.lab';   // 이 PC 화면 설정, 엔진에 보내지 않음
export function labStored(){try{return localStorage.getItem(KEY)==='1';}catch{return false;}}
export function LabToggle({on,set}:{on:boolean;set:(on:boolean)=>void}){
  return <button type="button" className={'ws-tb ws-labtg'+(on?' on':'')} aria-pressed={on} title="Lot 마다 보정 기록과 판정을 저장하는 시험 기록 칸을 켜고 끕니다"
    onClick={()=>{try{localStorage.setItem(KEY,on?'0':'1');}catch{/* 저장 불가: 이번 실행만 */}set(!on);}}>🧪 시험 기록 {on?'켜짐':'꺼짐'}</button>;
}

export function LabPanel({on,lot,pairs,busy}:{on:boolean;lot:string;pairs:LabPair[];busy:boolean}){
  const [vd,setVd]=useState<Record<string,Verdict>>({});
  const [saved,setSaved]=useState<Saved>();
  const [work,setWork]=useState('');
  useEffect(()=>{setVd({});setSaved(undefined);},[lot]);   // 엔진도 Lot 을 열면 판정을 비움
  if(!on)return null;
  async function put(id:string,next:Verdict){
    setVd(o=>({...o,[id]:next}));
    try{await req('ws_verdict',{pair:id,v:next.v,memo:next.memo});}catch(e){notify(errorText(e),'error');}
  }
  async function act(kind:'save'|'pack'){
    setWork(kind);
    try{
      if(kind==='save'){const r=await req<Saved>('ws_lab_save',{});setSaved(r);notify('시험 기록 저장: '+r.path,'ok');}
      else{const r=await req<Saved&{lots:number;skipped:string[]}>('ws_lab_pack',{});setSaved(r);
        notify(`결과지 ${r.lots}개 모음: ${r.path}${r.skipped.length?`, 못 읽음 ${r.skipped.length}개`:''}`,'ok');}
    }catch(e){notify(errorText(e),'error');}
    finally{setWork('');}
  }
  const n=Object.values(vd).filter(x=>x.v).length;
  return <div className="ws-card ws-lab" aria-label="시험 기록">
    <div className="ws-lab-h"><b>🧪 시험 기록</b><span className="ws-hn">판정 {n} / {pairs.length}</span><span className="ws-sp"/>
      <button type="button" className="ws-tb" disabled={busy||!!work} onClick={()=>void act('save')}>{work==='save'?'저장 중…':'🧪 시험 기록 저장'}</button>
      <button type="button" className="ws-tb" disabled={busy||!!work} onClick={()=>void act('pack')}>{work==='pack'?'모으는 중…':'📦 결과지 모으기'}</button></div>
    <div className="ws-lab-rows" role="list">{pairs.map(p=>{const v=vd[p.id]||{v:null,memo:''};
      return <div key={p.id} role="listitem" className="ws-lab-row">
        <span className="nm">{p.lo} → {p.up} <span className="ws-hn">{p.loTool} → {p.upTool}, {p.text}</span></span>
        <span className="vs" role="group" aria-label={`${p.lo} → ${p.up} 판정`}>{VS.map(x=><button key={x} type="button" className="ws-tb" aria-pressed={v.v===x}
          onClick={()=>void put(p.id,{...v,v:v.v===x?null:x})}>{x}</button>)}</span>
        <input aria-label={`${p.lo} → ${p.up} 메모`} placeholder="메모" value={v.memo} maxLength={2000}
          onChange={e=>setVd(o=>({...o,[p.id]:{...v,memo:e.target.value}}))} onBlur={e=>void put(p.id,{...v,memo:e.target.value})}/>
      </div>;})}</div>
    {saved&&<p className="ws-ban ok">저장: <span className="ws-path">{saved.path}</span> <button type="button" className="ws-tb" onClick={()=>void openPath(saved.folder)}>폴더 열기</button></p>}
  </div>;
}
