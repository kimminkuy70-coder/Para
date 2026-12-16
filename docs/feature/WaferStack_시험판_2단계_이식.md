# Wafer Stack 시험판 차례 3: 2 단계 화면 옮기기 (이어서 하기, 12-11 열째)

이 글 = `WaferStack_최종시안.md` 11절 차례 3 중 **2 단계 화면**(세 칸, 두 띠, 사람이 정하는 창, 자세히 보기)을 옮기는 중간 기록.
세션이 끊겨도 다음 세션이 그대로 이어서 하게 정함, 줄 범위, 엔진 연결을 모두 적음.

## 1. 어디까지 했나

- 엔진: `ws_keep(save=False)` 가 연 때 판정 결과(`result`)도 줌(커밋 cc8bb40).
- **화면 2 단계 옮김 끝(12-11 열째)**: 아래 2절 줄 범위를 `frontend/src/wsf/view.ts` 에 끼움(한 번만 쓴 스크립트 = 지움). 3절 설계대로 엔진 연결.
  `tsc` 로 모르는 이름 없음 확인, `tools/test_waferstack_ui.mjs` 에 2 단계(위 띠, 사진 매칭 창 + 실제 사진, 수동 보정, 판정 설정 다시 계산과 되돌리기, 시험 기록 저장, 판정 설정 저장 창) 넣고 통과.
- **남은 창 시험 끝(12-11 열한째)**: 앱 시험 가짜 Lot = `tests/waferstack_ui_lot.py`(KLA 리뷰 RDL4, Camtek 리뷰 PIDS3, RDL3, PIDS5). 관통 판정 확인 창, 두 곳 창(1 대 1, 2 대 2), 관통 없음으로 정하기, 매칭 1개로 보정, 오른쪽 칸(KLA 위치 줄, 관통 [?]),
  스택 새 창(말풍선 사진), 자세히 보기 새 창(PNG + CSV, 엑셀, zip 파일 확인), [저장 안 함], 중단 되살리기([불러오기], [버리기]), 저장한 판정 설정 불러옴 = `tools/test_waferstack_ui.mjs` 통과. 고친 것 = 새 창을 닫을 때 글꼴 받기 끊김 오류.
  `#popBtn` 은 스택과 같이 새 창으로 감(시안과 같음), 원래 창에는 `.pop-ph`.
- **Status 저장 HTML 끝(12-11 열두째)**: 3절 'Status 파일' 설계대로. 앱 시험 = 남은 것 알림 → [그대로 저장] → 로컬 TB500 WaferStack 폴더 HTML → 파일만 열기(보기만, 고치는 단추 숨김, 같은 띠, 사진 = 관통(사슬 맨 아래 포함), 후보만, 밖 요청 없음, 오류 없음) 통과.
- **사진 새 창 끝(12-11 열셋째)**: 3절 '사진 새 창' 설계대로. 앱 시험 = 오른쪽 칸(Layer 별 연결 차례, ↓ = 원래 창도 그 Layer, 결함 없는 줄 = 사진 없음 + 줄 글, Space = ☑), 자세히 보기 Enter(리스트 차례, 원래 리스트도 다음 줄), Status 파일(파일 안 사진, 앱 CSS) 통과.
- **시험 기록 schema 3 끝(12-11 열넷째)**: 3절 '시험 기록' 설계대로. 엔진 시험(화면 꼴 기록을 조각으로 → 엔진이 더한 값, 모음 zip, 시안과 같은 열과 읽는법) + 앱 시험(저장한 JSON 의 키 차례 = 시안, 화면 보정 초점 매칭 = 엔진 all 같은 값, 모음 zip 파일 셋) 통과.
- **전부 시험 끝(12-11 열다섯째)**: 엔진 시험, 앱 시험, 시안 시험, 맨 위 탭과 Mini 시험 통과. 앱 시험 화면 사진 = 세 크기(1440, 1680, 1920, `PARA_WS_SHOTS`), 시안 사진과 나란히 본 결과 = 1440 폭 머리 줄 [← 폴더 고치기] 줄바꿈 하나만 다름(최종시안.md 5절, 소유자에게 물음).
- **1440 머리 줄 한 줄(12-11 열여섯째, 소유자)**: 앱만 2 단계 머리 줄 줄바꿈 없음(`wsf.css`), 좁으면 쓴 폴더 단추만 … , 앱 시험에 1440, 1200 확인 넣음. 그다음 시험판 zip.
- **시험판 피드백 9가지(12-11 열일곱째, 소유자)**: 최종시안.md 5절 기록. 사진 새 창 관통 양상 한 화면 = `frontend/src/wsf/photo.tsx`(`ChainView`, 자료 = view.ts `pwChain`), CSS = `klawafermap.css` 끝(`.ws-chain*`, 새 창에도 들어감). TB500 조회 칸 = view.ts `tbHtml` + 엔진 `ws_lot`.
- **시험판 2차 피드백 8가지 + KLA YLD 100(12-16, 소유자)**: 최종시안.md 5절 기록. 매칭 크게 보기 새 창 = `photo.tsx` `MatchView`(자료 = view.ts `mwOpen` `mwShow` `mwPick`), CSS = `klawafermap.css` 끝(`.ws-m*`). YLD 100 = 엔진 `waferstack.py` `map_read` + 1 단계 `ys`, Layer `y100`.
- 이제 고칠 곳 = `view.ts` 를 바로 고침(시안 줄 = 주석 '시안 nnnn').

## 2. 시안 줄 범위 (`docs/design/WaferStack_최종시안.html`)

| 줄 | 내용 | 할 일 |
|---|---|---|
| 1305 ~ 1320 | TB500 상수, 가짜 Die, K2C, MIR, dieXY | 바꿈(a_head) |
| 1321 ~ 1327 | um, posHtml, posTxt | 그대로 |
| 1331 ~ 1332 | dist, hyp, med | 그대로 |
| 1333 ~ 1408 | 가짜 자료 | 뺌 |
| 1410 ~ 1413 | CFG0, FIX, CFG, MSG | const → let(엔진 값) |
| 1415 ~ 1419 | T, LP, PR, CUM, DL, KEY | LOT 만 뺌(view.ts 과정 절에 있음) |
| 1420 ~ 1455 | 매칭, 보정 초점, 판정 계산 | 뺌(엔진) |
| 1456, 1465, 1468 ~ 1496 | dOf, isMan, pname ~ dtx | 그대로 |
| 1467 | curCorr | `p?p.corr:null` |
| 1500 ~ 1536 | buildLot, rejudge | 바꿈(b_lot) |
| 1537 ~ 1552 | stK, trackW, groupOf | 그대로, trackW `X?.length` → `X` |
| 1553 ~ 1585 | selfTest | 뺌 |
| 1587 ~ 2110 | 움직임, 상태, 스택, 스택 새 창, Top view | 그대로 + 고침(아래 4절) |
| 2111 ~ 2133 | 가짜 사진 | 바꿈(c_photo) |
| 2134 ~ 2302 | FM, 오른쪽 칸, Slot 칸 | 그대로 + 고침 |
| 2303 ~ 2511 | 자세히 보기 | 그대로 + 고침 |
| 2512 ~ 2619 | 저장, xlsxBlob, zipStore | download 자리 = d_save |
| 2620 ~ 2669 | 판정 화면, PD | 그대로 + 고침 |
| 2670 ~ 2679, 2684 | near, candsOf, cardsOf, phUrl | 뺌(엔진 cards), e_phsrc |
| 2700 ~ 2713 | openPick | 그대로 + 고침 |
| 2714 ~ 2736 | fullPick ~ refreshPick | f_pick |
| 2741 ~ 2749 | applyPick | g_apply |
| 2750 ~ 2774 | 확인 창, Esc | 그대로 + pkOk = h_ok |
| 2776 ~ 2819 | 판정 설정 창, 띠 | 그대로 |
| 2820 ~ 2826 | applyCfg, recalc, undoCfg | i_cfg(엔진 ws_judge) |
| 2830 ~ 2839 | Status 저장 | 남은 것 확인 창까지 그대로, 저장 = statusWrite(3절 Status 파일) |
| 2841 ~ 2984 | 시험 기록 | k_lab(엔진 ws_verdict, ws_lab_save, ws_lab_pack) |
| 2985 ~ 2990 | 시안 Lot 막대 | 뺌 |
| 2991 ~ 3009 | 키 | 그대로 + 다른 탭이면 안 받음 |
| 3012 ~ 3079 | 과정 | view.ts 과정 절에 합침 |

## 3. 엔진 연결 설계 (정함)

- 좌표: 엔진 = Camtek 기준, 화면 = 시안 KLA 기준. `K2C=([x,y])=>[x+K2[0],K2[1]-y]`, `C2K=([x,y])=>[x-K2[0],K2[1]-y]`, 엔진 차이(F.c, G.c, corr, plan corr) = `KCW=v=>v&&[v[0],-v[1]]`. `K2 = r.k2c`.
- Die 칸 `mkDie(r,R)`: 크기 = '장비 값' Layer → 아무 pitch → 37248 × 44905. 칸 = 모든 Layer 맵 합 + 결함 Die. 맵이 하나도 없으면 결함 Die 범위를 채우고 네 모서리가 147000 µm 안인 것(shortcut 주석). Y, X 차례, 가운데 = Die 칸 가운데. `DIES`, `TB500.die`, `mkDieP()`.
- 결함 줄 = `ws_layer {key,start}` 를 total 까지 되풀이. 줄 = `[Wafer ID, X, Y, x, y(Camtek µm, null = 위치 없음), 분류, 사진 이름, Recipe, 재리뷰, 호기, 원래 값[]]`, 원래 값 열 이름 = 답의 `raw`.
- 결함 D = `{l,w,ei,i,id,X,Y,die,pos(KLA 기준),noPos,photo:true,file,img:[사진],src(폴더),rec,engr,tool,x,y,j}`. KLA 더함 `did,xs,ys,it,ch,clu,cls=CLASSNUMBER`, `KCN[번호]=이름`. Camtek 스캔 `wd,ln,ar = BlobBreadth, BlobLength, area × px(px²)`, file 'Surface.flt'. 반전 Layer = 엔진이 이미 반전(die, pos), 화면 `raw = {X: s − X, Y, pos: KLA = [XREL, YREL], Camtek = C2K(원래 x, y)}`(pitch 가 '장비 값' 아닐 때 pos 는 반전 안 됨 = pos 그대로), s = 맵 x 가장 작은 값 + 가장 큰 값.
- Wafer = `r.order`(Slot = `r.slots`, 없음 = '없음'), Layer 칸 = `{vendor,fm,kind,units:[{name,kind,ven,path}],D,X(nxw 수),u,tool(has),flip}`.
- 판정 `judgeLot(r)`: CFG, CFG0, FIX, MSG = 엔진. PR = `r.pairs` → `{i,id,a,b,ua,ub,ta,tb,ws,many,map,cls:{st,F,G(c = KCW, m = members),why,Q},pick,jpick(Map 아래 D → 위 D | 'none'),applied,corr(KCW),mode,drop,cards:{fix,jc}}`.
  결함 j = `res[key]`: st f → `{st:'c'}`, c → `{st:'c',bd:true}`, lo, ll(없으면 그 Layer 매칭의 아래 Layer), dd, y, gap, out, nj('-' = '아래 Layer 에 이 Wafer 자료 없음', 매칭 id = '바로 아래 Layer 에 이 Wafer 자료 없음, 사이 Layer 매칭 {이름} 보정 값 없음 (그 Layer 매칭을 보정하면 판정)').
  CUM = 엔진 `base` 를 KCW. 그 뒤 시안 B() 로 d.x, d.y, `T = trackW`.
- 사진 = `ws_photo`(작업 자리 하나 = 한 장씩, 새로 부른 것 먼저, 300장 기억, Blob URL, 버릴 때 revoke). `photoCanvas` = 처음 '사진 읽는 중', 오면 그림(비율 유지), 못 읽으면 '사진을 읽지 못함'(새 글, 최종시안.md 3-2절 차이에 적을 것). 사진 매칭 창 img = 빈 그림 + `data-pi` → `fillImgs`.
- 사진 매칭 창: 기준 사진 = 엔진 `cards[kind]`(lo, rec = 추천 위 번호, cands = [위, 거리, 기본 값 밖]). 고를 때마다 `ws_plan {pair,kind,picks:[[아래 번호, 위 번호|null]]}` → 시안과 같은 글(`r.n`, `r.block` few/out1/tie, `r.t`, `r.drop`, `KCW(r.corr)`). [확인] = 마지막 plan 을 기다림 → tie = `r.tie` 로 showTie → `ws_apply` → `judgeLot` → 시안처럼 닫고 relot, setLayer, 알림.
- 판정 설정: [다시 계산], [↶ 되돌리기] = `ws_judge {cfg,act}`, 성공했을 때만 CFGH 넣고 뺌.
- 저장(자세히 보기): `ws_save` 2,000,000 byte 조각(첫 조각 append false, 다음 = 받은 stem 으로 append true). PNG + CSV, 엑셀(원본 체크 = 사진 파일 그대로, jpeg/png 밖 = PNG, 끔 = 240 폭 JPEG), zip(사진 파일 그대로, 이름 겹치면 `_2`). 알림 = 저장한 이름 + 로컬 폴더.
- Status 파일(12-11 열두째): `mount(host, io)` = 엔진 연결을 밖에서 받음(앱 = `WaferStack.tsx` 가 desktop, pickFolder, openPath, errorText). 화면 코드 하나 = `frontend/src/wsf/status.ts` → 빌드 둘째(`vite.status.config.ts`, `npm run build` 안) `dist/wsf-status.js`.
  [💾 Status 저장] = 남은 것 알림(시안) → 사진(관통, 사슬 맨 아래, 후보 = `phKeep`, 시안 1442 규칙)을 `ws_photo` 로 받아 base64 → `/wsf-status.js` 를 읽어(`<!--`, `<script` = `\x3C`) HTML 하나
  (`window.__WSF = {r: 엔진 판정, R: 결함 줄, ph, wafer, layer, at}`) → `ws_save` kind html(로컬 TB500 WaferStack, 덮어쓰기 없음) → 알림 'Status 저장: {이름}.html[, 남은 것 남음]. 폴더 {폴더}'.
  파일을 열면 status.ts 가 `io.st` 로 mount: 엔진 = ws_photo 만(파일 안 사진), 시안처럼 `.wsf.ro`(고치는 단추 숨김), 맨 위 `.draft` 'Status 파일 (보기만), {시각}'(시안 3091), main 여백 = 시안 main, 글꼴 파일 없이 글꼴 순서만, 자세히 보기 저장 = 브라우저 다운로드(시안과 같음), 중단 되살리기 안 물음.
- 사진 새 창(12-11 열셋째, 시안 2224 '앱에서는 사진 새 창(KLA, Camtek 공통)이 원래 창 옆에 열립니다'): 앱 공통 창 `KlaPhotoWin` `PopWin` + `PhotoView` 를 `frontend/src/wsf/photo.tsx` `WsPhoto` 가 그림(앱 = `WaferStack.tsx`, Status 파일 = `status.tsx`).
  무엇을 보일지 = view.ts `pwOpen(list, k, at)` → `pwShow` → `io.photo({n, k, item, nChk, focus, go, check, close})`(null = 닫음). 줄 = `{d, l, w, why}`, 머리 = '{Layer} #{번호} {Wafer}, Die (X, Y) {분류}, {판정}', 사진 이름과 경로 = 그 Layer 폴더 + 사진 이름, 장비 값 = 원래 값 열.
  **소유자 12-11 답(그림으로 물음)**: 오른쪽 칸 [⧉ 사진 새 창] = 'Layer 별 연결' 줄 차례(위 = 나중 공정, 8줄 전부, 결함 없는 줄 = '사진 없음' + 그 줄 글), Status 파일 = 앱과 같은 창(파일 안 사진, 관통, 후보 밖 = '사진 없음, Status 파일: 관통, 후보 사진만').
  자세히 보기 Enter, [⧉ 새 창] = 보이는 리스트(DVL) 차례. ↑↓ = 원래 창도 그 결함을 고름, Space = ☑(자세히 보기 저장 목록 `DV.chk`). 닫힘 = 1 로 감, 다른 Lot, 탭 정리.
  Status 파일 화면 코드에 React, 앱 CSS(`styles.css`, `klawafermap.css`, `defectparts.css`, 글꼴 파일 줄은 뺌)가 들어가 약 0.66 MB(+ 사진).
- 시험 도구 주의: 새 창(about:blank) 글꼴 받기가 시험 브라우저에서 끝나지 않아 `page.screenshot` 이 기다림 → 사진 새 창 사진 = CDP `Page.captureScreenshot`. 공통 `PopWin` 은 창 제목을 머리를 비울 때 지움(KLA 도 같음, 고치지 않음).
- 시험 기록: `LAB.vd` = 화면, 바꿀 때 `ws_verdict`(메모 600 ms 뒤), [🧪 시험 기록 저장] = 밀린 메모 보낸 뒤 `labRecord()` → `ws_lab_save`, [결과지 모으기] = `ws_lab_pack`.
  schema 3(12-11 열넷째): `labRecord` = 시안 그대로(view.ts, 화면이 쥔 시안 꼴 자료로: 결함마다 좌표 전부 + 판정, Die 칸, cum, 사슬, wstats, Layer 매칭 F, G members, moved, cards, picks, need, reason). 시안에서 바꾼 것 = Wafer 수 25 → Lot 의 Wafer 수, `toolSum(u)` → Wafer 마다 호기, 폴더 = 엔진 Layer 폴더, pid 없음.
  화면에 없는 값 = 엔진이 더함(`desktop_waferstack.lab_save` `_lab_more`): 결함 줄 끝 raw(원래 값) + `raw_cols`, `excluded`(사진 없어 뺀 결함, 반전 전 값 = 엔진 `raw0`), Layer 매칭 `all`, `inCand`, `Q`(엔진 classify, Camtek 차이 (x, y) → KLA (x, −y)), layers `maps`, `pitch`, `pitchHow`, `log`, `saved_at`, `app`, 사람 판정 `at` = 저장 시각. 자리는 화면이 null 로 잡아 두어 키 차례 = 시안.
  보냄 = JSON 을 2,000,000 byte 조각 base64(`ws_lab_save {data, append, done}`, 한 기록 400 MB 까지). 엔진 `read_layer` 결함 `row` = 그 Layer 폴더 읽은 차례(사진 없는 결함 포함), 결함 줄(`ws_layer`) 끝 열에 실음.
  파일 = `desktop_waferstack_lab.py`(SCHEMA 3, `GUIDE` = 시안 `LAB_GUIDE` 1 ~ 9절 그대로 + 10절 앱에만 있는 값, `CSV_COLS` = 시안 45열, 모음 zip = JSON + 요약.csv + 결함.csv + 읽는법.txt, 칸 글 = 시안 JS 와 같게 true, false, 12). 예전 판(schema 1) 기록 = 요약만.
- 판정 설정 저장 창(답 4): [← 폴더 고치기], 과정 1 단추, 폴더 목록 '1 폴더 불러오기에서 고치기' 전에 `r.keep.dirty` 가 있으면 cfShow('판정 설정을 저장할까요?', 'Lot {이름}: {바꾼 것}. 저장 안 하면 다음에 처음 설정으로 엽니다.', '저장 안 함', '저장'). 왼쪽 단추 = `PD.back`. `ws_keep` 뒤 result 가 오면 judgeLot.
- 중단 되살리기(답 4): mount 끝에 `ws_recover get` → 있으면 cfShow('중단된 판정 설정이 있습니다', 'Lot {이름}, {시각}: {바꾼 것}.', '버리기', '불러오기'). 불러오기 = 진행 창 + `ws_recover load` → takeS1 → finishRead.
- `finishRead(r)`: Layer 마다 rowsOf → 결함 없음 = 알림 '읽은 결함이 없습니다. 1 폴더 불러오기 그대로입니다.' → buildLot, show(2), setWafer, 시안 알림 + `r.keep.loaded` 면 ' 저장한 판정 설정을 불러왔습니다.'
- show(n): n = 1 이면 스택 새 창, 자세히 보기 닫고 Slot 창, 말풍선 숨김. n = 2 = srcLine, refresh. 정리 함수 = rAF 취소, 새 창 닫기, ResizeObserver 끊기.

## 4. 시안 줄 그대로 옮길 때 고칠 것 (Shadow DOM)

- `document.getElementById(` → `$(`, `document.querySelector(All)` → `sr.`, `document.activeElement` → `sr.activeElement`, `document.addEventListener` → `on(document|sr, …)`(document 사건 대상 = `tgt(e)`), `addEventListener('pagehide'` → `on(window,'pagehide'`.
- 새 창 머리 = `<style>` + Pretendard @font-face(주소 = location.origin) + wsf.css, body class = `wsf pop`, `wsf dvpop`.
- `document.body.append(fcv)` → `W.append(fcv)`, console.assert 두 줄 뺌, `RMQ=RM`, `tok` = getComputedStyle(W).
- Top view, 스택, 자세히 보기 ResizeObserver = 정리 때 끊기. `two(slot)` → `sl(slot)`. 채널 `[1,2,3,4]` → 자료에 있는 채널. FM keys = Lot 마다(KEYS).
- 키(onKey) = 다른 탭을 보는 중(host 크기 0)이면 안 받음.

## 5. 남은 차례 (이 글 뒤)

1. ~~옮기기, 모르는 이름 확인, 빌드, 앱 시험 2 단계 기본 흐름~~(12-11 열째).
2. ~~1절 '아직 시험 안 한 것'을 앱 시험에 넣고 고침~~(12-11 열한째). 모르는 이름 다시 볼 때 = `@ts-nocheck` 를 잠깐 빼고 `npx tsc --noEmit -p .` 에서 TS2304, TS2448 만 봄.
3. ~~Status 저장 HTML~~(12-11 열두째).
4. ~~사진 새 창~~(12-11 열셋째).
5. ~~최종시안.md 11절 차례 4 시험 기록 schema 3~~(12-11 열넷째).
6. ~~최종시안.md 11절 차례 5 전부 시험~~(12-11 열다섯째).
7. ~~1440 머리 줄 한 줄, 시험판 zip~~(12-11 열여섯째).
8. ~~시험판 피드백 9가지, 시험판 zip 다시~~(12-11 열일곱째).
9. ~~시험판 2차 피드백 8가지 + KLA YLD 100, 시험판 zip 다시~~(12-16).
10. ~~12-16 ③ 필터 이름(이름 (숫자), Zone = Zones 폴더 ZoneID)~~(12-16 둘째, 최종시안.md 5절, Camtek 화면 + rev6 함수, Wafer Stack 화면은 안 바뀜, 시험판 zip 은 아직).
11. 다음 = 소유자가 고친 시험판을 써 보고 말하는 것(최종시안.md 11절 차례 7), 새 시험판 zip = 소유자가 말할 때.
