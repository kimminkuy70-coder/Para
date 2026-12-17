import {useEffect,useRef,useState} from 'react';
import {mount} from './wsf/view';
import {WsPhoto} from './wsf/photo';
import type {Pw} from './wsf/photo';
import {desktop, errorText, fetchWsPhoto, pickFolder} from './desktop';
import {openPath} from './OpenPath';

/* Wafer Stack (TB500, 맨 위 탭, Mini 포함). 화면 = 최종 시안(docs/design/WaferStack_최종시안.html)을 그대로 옮긴 wsf/view.ts(Shadow DOM 안),
   엔진 = param_manager/desktop_waferstack.py(판정 = waferstack.py). 이어서 하기 = docs/feature/WaferStack_최종시안.md 11절. */
export function WaferStack(){
  const ref=useRef<HTMLDivElement>(null);
  const [pw,setPw]=useState<Pw|null>(null);   // 사진 새 창(view.ts 가 정함)
  useEffect(()=>mount(ref.current!,{desktop,errorText,pickFolder,openPath,fetchWsPhoto,photo:setPw}),[]);
  return <><div ref={ref} className="wsf-host"/>{pw&&<WsPhoto pw={pw}/>}</>;
}
