// @ts-nocheck
// Wafer Stack Status 파일(보기만) = 앱 화면 코드(view.ts) 그대로 + 엔진 대신 파일 안 자료(window.__WSF: 판정, 결함 줄, 관통, 후보 사진).
// 빌드 = vite.status.config.ts → dist/wsf-status.js, 앱이 Status 저장 때 HTML 에 넣음(view.ts statusWrite).
// 사진 새 창 = 앱과 같은 창(소유자 12-11 답), 창 글꼴 모양 = 앱 CSS(글꼴 파일은 빼고 글꼴 순서만).
import {useState} from 'react';
import {createRoot} from 'react-dom/client';
import {mount} from './view';
import {WsPhoto} from './photo';
import app from '../styles.css?inline';
import kla from '../klawafermap.css?inline';
import parts from '../defectparts.css?inline';

const S = window.__WSF;
const st = document.createElement('style');
st.textContent = (app + kla + parts).replace(/@font-face\{[^}]*\}/g, '');
document.head.append(st);
const no = () => Promise.reject(new Error('Status 파일은 보기만 합니다.'));
function request(method, params) {
  if (method !== 'ws_photo') return {promise: no()};
  const p = S.ph[`${params.layer}:${params.i}`];
  return {promise: p ? Promise.resolve({waferstack: p}) : Promise.reject(new Error('Status 파일: 관통, 후보 사진만'))};
}
let show = null;
function Photo() {const [pw, setPw] = useState(null); show = setPw; return pw ? <WsPhoto pw={pw}/> : null;}
const box = document.createElement('div');
document.body.append(box);
createRoot(box).render(<Photo/>);
mount(document.getElementById('wsf'), {st: S, desktop: {request}, pickFolder: async () => null, openPath: no, errorText: e => String(e?.message || e), photo: pw => show?.(pw)});
