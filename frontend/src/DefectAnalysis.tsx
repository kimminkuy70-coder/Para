import {useState} from 'react';
import {ColorGray} from './ColorGray';
import {CamtekWaferMap} from './CamtekWaferMap';
import {CamtekDefectClass} from './CamtekDefectClass';

/* v14 Defect 분석 탭: 하위 탭 3개 [Color-Gray 매칭 | Defect 분류 | Wafer Map]. 하위 탭을 옮겨도 작업은 그대로 남는다(숨기기만).
   Defect 분류 = CamtekDefectClass.tsx, Wafer Map = CamtekWaferMap.tsx. 계산 = rev6 HTML(frontend/public/defect/)의 함수를 빌드 때 뽑아 씀(rev6core.mjs).
   이전 화면(rev6, 앱 안 Shadow DOM)은 소유자 2026-12-04 "그냥 빼기"로 뺐다(흑백 GL 측정도 같이 없어짐). */
type Sub = 'cg' | 'big' | 'basic';
const TABS: [Sub, string, string][] = [
  ['cg', 'Color-Gray 매칭', 'Lot, Wafer 폴더 또는 최종 목록 CSV → 사진, Excel'],
  ['big', 'Defect 분류', 'Contrast, 분류로 걸러 사진 조사, 저장 목록'],
  ['basic', 'Wafer Map', '여러 Lot 지도, 반복 스캔 비교, 분포 그래프, 사진'],   // 소유자 2026-12-04: Defect Map → Wafer Map(id 그대로)
];

export function DefectAnalysis() {
  const [sub, setSub] = useState<Sub>('cg');
  const [opened, setOpened] = useState<Sub[]>(['cg']);
  const go = (s: Sub) => { setSub(s); setOpened(v => v.includes(s) ? v : [...v, s]); };
  return <>
    <div className="defect-tabs" role="tablist" aria-label="Defect 분석">{TABS.map(([id, label, note]) =>
      <button key={id} role="tab" aria-selected={sub === id} className={sub === id ? 'active' : ''} title={note} onClick={() => go(id)}>{label}</button>)}
    </div>
    {opened.includes('cg') && <div hidden={sub !== 'cg'}><ColorGray/></div>}
    {opened.includes('big') && <div hidden={sub !== 'big'}><CamtekDefectClass/></div>}
    {opened.includes('basic') && <div hidden={sub !== 'basic'}><CamtekWaferMap/></div>}
  </>;
}
