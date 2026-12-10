# Wafer Stack 최종 시안 (12-10~, 이어서 하기 = 이 문서)

## 0. 소유자 지시 (2026-12-10)

"시험 기록 기능은 유지한 채 지금 디자인과 기능을 싹 갈아엎는다. 가장 마지막에 수정한 디자인 시안 + 가장 마지막에 결정된 기능, 이 둘을 합쳐 최종 예시 시안을 HTML 로.
디자인 기준 = 가장 마지막에 수정한 디자인 시안. 애매한 것은 그림을 넣어 질문하고 진행. 마지막 시험판 zip 은 내가 시안을 정했는데도 마음대로 구현한 것이 많다.
다른 세션에서도 그대로 이어서 할 수 있게."

**지킬 것**
- 시안(디자인 기준)에 있는 것은 그대로 옮긴다. 시안과 다르게 하고 싶으면 먼저 그림을 넣어 묻는다(혼자 정하고 '정함'이라 적지 않는다).
- 질문 = HTML 그림 페이지(`docs/design/WaferStack_최종시안_질문*.html`) + 대화 질문(그림 미리보기). 답은 이 문서 2절에 적는다.
- 보이는 글, 문서, 커밋 글에 중간점 금지(쉼표). 화면 글 '관통', Camtek 줄임 'Cam'. 실제 자료(폴더, 사진)는 저장소에 넣지 않는다(가짜 자료만).
- 🧪 시험 기록(#92) 기능은 그대로 둔다(모양만 기준 시안에 맞춤).

## 1. 브랜치와 자료

- 작업 브랜치 = `claude/pensive-lovelace-auvaje`. 바탕 = `claude/project-thread-yo6nfo` `8dcb8bb`(마지막 시험판 빌드 = #92 시험 기록 + #94 관통 한눈에 보기 + 디자인 2 차).
  push 는 이 브랜치만. 다른 브랜치로 합치기, PR, 판 올림, 릴리스 = 소유자가 말할 때만.
  ```
  git fetch origin claude/pensive-lovelace-auvaje && git checkout -B claude/pensive-lovelace-auvaje origin/claude/pensive-lovelace-auvaje
  cd frontend && npm ci && cd ..
  ```
- 기준 자료
  - A 디자인 시안 = `docs/design/WaferStack_전체과정_시안.html`(디자인 세션, 마지막 수정 12-07 `6d8af44`). 코드 지도 = `WaferStack_계획.md` 7절 '시안 코드 지도'. 시험 = `tools/test_waferstack_draft.mjs`.
  - B 화면 시안 = `docs/feature/WaferStack_자동보정.html` 의 '프로그램 화면'(`#appRoot`, 기능 세션, 마지막 수정 12-09 `7cc6a74`, A 의 틀과 색으로 만듦): 확인 필요 카드, [Layer 리스트 | Layer 매칭 리스트], 사진 매칭 창 `openPick`, 판정 설정 창, 확인 창 `cfShow`, `showTie`.
  - 정한 기능 = `docs/feature/WaferStack_정할것.html`(12-09 다섯째, 6 단계 모두 정함) + `WaferStack_계획.md` 8절(12-09 Q1 ~ Q6, Q4 = 엑셀, 사진 zip 저장 있음) + `WaferStack_기능.md` 4-2절(12-10 시험 기록) + PR #94(12-10 관통 한눈에 보기 = Wafer 격자, 사진 관통 Layer 탭).
  - 지금 앱(시험판) = `frontend/src/WaferStack.tsx`, `WaferStackStack.tsx`, `WaferStackLab.tsx`, `waferstack.css`, `waferstacklab.css`, 엔진 `param_manager/waferstack.py`, `desktop_waferstack.py`, `desktop_waferstack_lab.py`.

## 2. 질문과 답

질문 페이지 = `docs/design/WaferStack_최종시안_질문.html`(그림 A-1 ~ C-2, 시험판이 시안과 다른 곳 표, Q1 ~ Q4 와이어프레임, 질문 없이 넣을 것 목록).

| # | 질문 | 추천 | 소유자 답 |
|---|---|---|---|
| Q1 | 디자인 기준 시안 = A(전체과정, 12-07) 또는 B(자동보정 화면, 12-09) | A, A 에 없는 부품만 B 모양을 A 크기와 색으로 | A 전체과정(추천) (12-10) |
| Q2 | 1 폴더 불러오기: A = Layer 마다 결과 폴더 여럿 + 묶음, 정함 2A, 2B = Layer 마다 폴더 하나 | A 겉모습 + Layer 마다 폴더 칩 하나만 ✓(나머지 흐림), Slot 칸 = 그 폴더 Wafer, 묶음 없음 | A 겉모습 + 폴더 하나(추천) (12-10) |
| Q3 | 2 단계 세 칸: Layer 매칭 리스트와 사진 자리 | A 세 칸 그대로, 정보 칸에 [Layer | Layer 매칭] 탭, 결함 누르면 정보 칸 = 사진 + 관통 Layer 탭 | A 세 칸 그대로(추천) (12-10) |
| Q4 | 세 칸 아래(관통 한눈에 보기, 관통 사슬 표, 결함 표 + 저장) | A 대로 비움: 관통 사슬 = 정보 칸 목록, 결함 표와 저장 = 자세히 보기 새 창, 관통 한눈에 보기 = Lot 줄 'Wafer 고르기 ▾' 펼침 | A 대로 비움(추천) (12-10) |

## 3. 시험판이 시안 A 와 다른 곳 (소유자 지적 '마음대로 구현')

| 시안 A | 시험판 |
|---|---|
| 1 단계: 폴더 끌어 넣기, Layer 줄 폴더 칩, Wafer Slot 칸, 확인할 것 카드, 정하지 않음, 제외 줄 | 경로 칸 + 고르기 칸 표 |
| 2 단계 Lot 줄(Wafer ‹ ›, Wafer 마다 관통 막대, Wafer 고르기 ▾) | 없음, Top view 머리의 W 고르기 칸 |
| 오른쪽 정보 칸(Wafer 요약, LAYER 별 관통 / 전체, 길게 관통한 결함), 결함 누르면 사진 + 관통 Layer | 사진 리스트 |
| 왼쪽 = Layer Stack 하나 | 탭 셋 [Layer Stack, Layer 리스트, Layer 매칭 리스트] |
| 결함 리스트, ☑ 엑셀, 사진 zip, 💾 = 자세히 보기 새 창 안 | 세 칸 아래 결함 표 + 저장 단추, Top view 머리 💾 |
| 세 칸 아래 없음 | 카드 셋(관통 한눈에 보기, 관통 사슬, 결함 표) |

## 3-2. 최종 시안이 A 와 다른 곳 (정한 기능을 넣느라 바꾼 곳, 소유자 확인 기다림)

A 에 자리가 없는 부품은 B 모양을 A 토큰으로 옮김. 아래는 '정함'이 아니라 소유자 확인 전.

| 곳 | A | 최종 시안 | 이유 |
|---|---|---|---|
| 머리 줄 오른쪽(2 단계) | 배지 '같은 자리 0.10 mm 안', 'TB500 Die 배치 임시값' | 배지 '관통 판정 범위 50 µm' + [⚙ 판정 설정] [💾 Status 저장] [🧪 시험 기록] [← 폴더 고치기] | 설정 이름 12-09, Die 칸 = 맵 .txt(임시값 아님), 판정 설정, Status 저장, 시험 기록 단추 자리가 A 에 없음. 1440 폭에서 한 줄 |
| 머리 줄 아래 | 없음 | 확인 필요 띠(B 의 확인 필요 카드, 다 정하면 초록 '확인 필요 없음') | 확인 필요 Layer 매칭 → 사진 매칭 창 여는 곳 |
| Top view | 범례 2개 | 범례 4개(관통, 확인 필요 = 주황 빈 점, 이 Layer 에서 처음, 같은 위치 = 점선 원) + 보정 띠(자동 보정, 사진 매칭 보정, 확인 필요, 맵이 다름, 관통 없음, 건너뜀) | 12-07, 12-09 정함. 크게 확대(최대 400 배, A 는 40 배)하면 고른 결함의 관통 판정 범위 원(실제 크기) |
| 오른쪽 칸 좌표 | TB500 mm | Die 번호 + Die 안 µm(적은 장비 = 굵게, 다른 장비 환산 = 흐리게) | 12-09 |
| 세 칸 아래 | 시안 할 일 카드 | 🧪 시험 기록 칸(켤 때만, Layer 매칭마다 맞음, 틀림, 모름 + 메모, 저장 JSON, 결과지 zip) | 시험 기록 유지 |
| 시안 막대 | Top view 여는 움직임 1 ~ 10 고르기 | 없음(움직임 = 10 고정) | 12-06 소유자가 10 으로 정함 |
| 1 단계 '확인할 것 n개' | 2 단계에서도 보임(A 코드 버그: class 를 덮어써 s1-only 빠짐) | 1 단계에서만 | A 마크업 뜻대로 |
| Status 파일 | 없음 | 이 화면과 같은 HTML(보기만: 고치는 단추 숨김), 글꼴 파일 없이 글꼴 순서만, 사진 = 관통, 확인 필요만 | 12-09, 결과 HTML 규칙 |

## 4. 다음 할 일 (차례)

1. ~~Q1 ~ Q4 답을 2절에 적음~~(12-10 끝, 넷 다 추천). 새로 애매한 것이 나오면 같은 방식(그림 페이지 + 질문)으로 다시 물음.
2. ~~최종 예시 시안~~(12-10 끝) = `docs/design/WaferStack_최종시안.html` 한 파일(가짜 자료, 눌러 볼 수 있음). 만드는 법 = 기준 시안 파일을 복사해서 고침(새로 짜지 않음):
   - 1 단계 = Q2 답. 2 단계 = Q3, Q4 답. 기준 시안에 없는 부품 = B 에서 옮겨 기준 시안 토큰(`--emerald-*`, `--grey-*`, `--amber-*`)으로.
   - 정한 기능(질문 페이지 '질문 없이 넣을 것' 목록 전부)을 화면 글과 동작으로 넣음. 계산은 B 의 `focus`, `classify`, `judge`, `pickPlan` 을 옮김(시안 A 의 mm 좌표 `track`, `klaToMm` 은 안 씀).
   - 🧪 시험 기록 칸 = 기능 그대로(#92 화면: 단추로 켬, Layer 매칭마다 맞음, 틀림, 모름 + 메모, 저장, 모으기).
3. ~~시험~~(12-10 끝, 통과) = `tools/test_waferstack_final.mjs`(시안 시험과 같은 방식: 처음부터 끝까지 눌러 봄, 오류 0, `PARA_WS_SHOTS=폴더` 화면 사진 1440 × 900, 1680 × 1000, 1920 × 1080) + `python3 tests/test_no_middle_dot.py`.
4. **지금 여기**: 소유자에게 시안 파일 + 화면 사진을 보냄, 3-2절 확인 + 고칠 것 받아 고침 → 확정. 고치는 법 = 시안 HTML 을 바로 고침(7절 코드 지도), 고친 뒤 시험 다시.
5. 확정 뒤에만 앱을 시안대로 다시 짬(엔진 `ws_*` 판정은 그대로 쓰고, 화면 파일을 시안 그대로). 이 단계 계획은 확정 뒤 이 문서 5절에 적음.

## 5. 기록

- 12-10: 바탕을 마지막 시험판 브랜치(`yo6nfo` `8dcb8bb`)로 맞춤. 시안 A, B, 시험판 화면 사진을 찍어 다른 곳을 정리하고 질문 페이지 + Q1 ~ Q4(답 기다림). 시험: `test_waferstack_draft.mjs` 통과, `test_waferstack_ui.mjs` 통과(바탕 그대로).
- 12-10: Q1 ~ Q4 답 = 넷 다 추천(A 기준, A 겉모습 + Layer 마다 폴더 하나, A 세 칸 그대로 + 정보 칸 [Layer | Layer 매칭] 탭, 세 칸 아래 비움). 다음 = 4절 2(최종 시안 만들기).

- 12-10: 최종 시안 만듦 = A 파일 복사 + 고침(1 단계 = Layer 마다 폴더 하나, 2 단계 = B 의 판정, 사진 매칭 창, 판정 설정 창, 확인 창 + 오른쪽 칸 탭 + Status 저장 + 시험 기록). 가짜 자료: PIDS5 ↔ RDL2 = 확인 필요(같은 결함 2 + 우연한 매칭 1), RDL2 ↔ PIDS7 = 기본 값과 많이 다름(자동 보정), PIDS7 ↔ RDL1 = 맵이 다름, PIDS5 Slot 13 없음, 위치 없음, 같은 위치 묶음, Recipe 2 쌍. 시안 안 `selfTest()`(기본 예시 폴더로 열 때 한 번, console.assert) 통과, `test_waferstack_final.mjs` 통과(1440, 1680, 1920 화면 사진), `test_no_middle_dot.py` 통과. A 와 다른 곳 = 3-2절.

## 6. 다른 세션에서 이어서 하기 (이 글을 새 세션 첫 메시지로)

```
Para 저장소 Wafer Stack 최종 시안 작업을 이어서 해.
브랜치: claude/pensive-lovelace-auvaje (git fetch origin claude/pensive-lovelace-auvaje && git checkout -B claude/pensive-lovelace-auvaje origin/claude/pensive-lovelace-auvaje, 그다음 cd frontend && npm ci)
먼저 읽을 것: docs/feature/WaferStack_최종시안.md 전부(0절 지킬 것, 2절 질문과 답, 3-2절 A 와 다른 곳, 4절 다음 할 일, 7절 코드 지도), 그다음 docs/design/WaferStack_최종시안.html 을 브라우저로 열어 봄.
시험: PARA_TEST_NODE_MODULES=/opt/node-tools/node_modules node tools/test_waferstack_final.mjs (PARA_WS_SHOTS=폴더 = 화면 사진), python3 tests/test_no_middle_dot.py
규칙: 디자인 기준 시안에 있는 것은 그대로 옮기고, 다르게 하고 싶거나 애매하면 그림(HTML 페이지 + 질문 미리보기)을 넣어 나에게 먼저 물어봐. 시험 기록(🧪) 기능은 유지.
작업이 끝날 때마다 이 문서 2절(답), 4절(차례), 5절(기록)을 고치고 커밋, push(이 브랜치만).
```

## 7. 최종 시안 코드 지도 (`docs/design/WaferStack_최종시안.html`, 한 파일, 라이브러리 없음)

- CSS = A 그대로 + 끝에 최종 시안 층(`button.amb` 부터 `body.ro` 까지: 확인 필요 띠 `.strip`, 보정 띠 `.tvs .stl`, 상태 칩 `.stc`, 탭 `.stab .ltab`, 사진 매칭 창 `.dlg2 .pkc .tile`, 판정 설정 `.cfr .hlp`, 시험 기록 `.labc .lrow`, 보기만 `body.ro`). A 의 `.pk`(Slot 메뉴), `.nm`(Layer 이름), `.chip`, `.dlg` 와 이름이 겹치지 않게 함.
- 스크립트 첫 줄 `PAGE0` = 처음 HTML(Status 저장이 씀).
- '1 폴더 불러오기' 절 = Layer `L`, 가짜 폴더 `ROOTS` `U0`(f1 ~ f8 번호 폴더, g1 재리뷰, g2 ★, g3 Skip, x1 근거 없음), 상태 `A` `USE` `TOUCH` `gone` `MEM`, `autoUse` `useOf` `checks` `info(k)` = {us, u, cov}.
- '2 Wafer Stack' 절 = `TB500`(Die 37.248 × 44.905 mm), 맵 Die 칸 `DIE`, 좌표 `K2C` `dieXY` `posHtml`, 가짜 결함 `TRUE`(`seeded(20261211)`, 바꾸면 `selfTest` 로 확인), `fmtD`(KLA, Cam 스캔, Cam 리뷰 줄), `layerOf`.
  판정 = `CFG0` `FIX` `CFG` `PEND` `MSG`, `pairsOf` `focusOf` `classify`(auto, few, far, map, none) `judge`(t, c, n, p, a) `pickPlan`(one, tie, none) `curCorr` `pstat` `needs` `counts`, `buildLot` `rejudge`(맨 아래 Layer 기준 + 보정 값 더하기 `CUM`) `trackW`(사슬 `{ls, idx, lk, same}`) `groupOf` `selfTest`.
- 스택, Top view, 움직임, 사진, 자세히 보기 = A 그대로(사슬, 점 색만 판정으로: `stOf` `ptPaths` `drawWafer` `drawSel`).
- '오른쪽 칸' 절 = `renderSide`(고른 결함 없음 = Wafer 요약 + [Layer | Layer 매칭] 탭 `sideTab`, 고름 = 위치, 판정, 사진, 관통 Layer 탭 + 사슬 목록).
- '판정 화면' 절 = 확인 필요 띠 `renderJudge`, 보정 띠 `renderState`, 사진 매칭 창 `openPick` `cardHTML` `applyPick`(이 PC 기억 `PICKS` `DONE`), 확인 창 `cfShow` `showTie`, 판정 설정 `CFL` `figSvg` `openCfg` `recalc`, Status 저장 `statusSave`(파일 안 `window.__STATUS` → '처음' 절이 보기만으로 엶), 시험 기록 `LAB` `renderLab` `labRecord` `labSave` `labPack`.

