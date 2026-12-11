// @ts-nocheck
// Wafer Stack Status 파일(보기만) = 앱 화면 코드(view.ts) 그대로 + 엔진 대신 파일 안 자료(window.__WSF: 판정, 결함 줄, 관통, 후보 사진).
// 빌드 = vite.status.config.ts → dist/wsf-status.js, 앱이 Status 저장 때 HTML 에 넣음(view.ts statusWrite)
import {mount} from './view';

const S = window.__WSF;
const no = () => Promise.reject(new Error('Status 파일은 보기만 합니다.'));
function request(method, params) {
  if (method !== 'ws_photo') return {promise: no()};
  const p = S.ph[`${params.layer}:${params.i}`];
  return {promise: p ? Promise.resolve({waferstack: p}) : Promise.reject(new Error('Status 파일: 관통, 후보 사진만'))};
}
mount(document.getElementById('wsf'), {st: S, desktop: {request}, pickFolder: async () => null, openPath: no, errorText: e => String(e?.message || e)});
