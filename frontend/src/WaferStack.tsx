import {useEffect,useRef} from 'react';
import {mount} from './wsf/view';
import {desktop, errorText, pickFolder} from './desktop';
import {openPath} from './OpenPath';

/* Wafer Stack (TB500, 맨 위 탭, Mini 포함). 화면 = 최종 시안(docs/design/WaferStack_최종시안.html)을 그대로 옮긴 wsf/view.ts(Shadow DOM 안),
   엔진 = param_manager/desktop_waferstack.py(판정 = waferstack.py). 이어서 하기 = docs/feature/WaferStack_최종시안.md 11절. */
export function WaferStack(){
  const ref=useRef<HTMLDivElement>(null);
  useEffect(()=>mount(ref.current!,{desktop,errorText,pickFolder,openPath}),[]);
  return <div ref={ref} className="wsf-host"/>;
}
