# Wafer Stack 최종 시안 (12-10~, 이어서 하기 = 이 문서)

## 0. 소유자 지시 (2026-12-10)

"시험 기록 기능은 유지한 채 지금 디자인과 기능을 싹 갈아엎는다. 가장 마지막에 수정한 디자인 시안 + 가장 마지막에 결정된 기능, 이 둘을 합쳐 최종 예시 시안을 HTML 로.
디자인 기준 = 가장 마지막에 수정한 디자인 시안. 애매한 것은 그림을 넣어 질문하고 진행. 마지막 시험판 zip 은 내가 시안을 정했는데도 마음대로 구현한 것이 많다.
다른 세션에서도 그대로 이어서 할 수 있게."

12-10 둘째: "자동 보정 매칭이 안 되는 여러 경우가 보이는 예시 HTML. 시험 기록 = Lot 을 불러왔을 때 각종 좌표, 자동 보정으로 얼만큼 보정했는지 등
취합하고 확인할 수 있는 정보를 모두 저장" → 시안 막대 [Lot 1 기본 | Lot 2 자동 보정 안 되는 경우](8절), 시험 기록 schema 2(9절).

12-10 셋째: "기능 수정해, 사진이 없는 거는 아예 제외해 버려, 다시 HTML 시안 만들어" → Q5(2절).

12-10 넷째(18가지, 모두 넣음, 5절 기록): ① Camtek 을 Cam 으로 줄이지 않음 ② 폴더 고를 때 TB500 조회 결과로 호기(옵션, 안 정하면 폴더 하나 = 호기 하나) + ⑦ Conder Scan Lot 폴더 알아보기(스캔 결과 폴더와 구분)
③ 자동 보정 안 된 이유를 경우마다 화면, 그림, 원리, 왜 사진 매칭인지 정리(= `docs/design/WaferStack_자동보정안됨_정리.html`, 소유자가 직접 눌러 보고 피드백 예정)
④ Camtek 만이면 Slot = Wafer 폴더가 먼저 생긴 것 = 25, 빠진 Wafer = 다른 Layer 차례로 빈칸 맞춤 ⑤ '전체 보기' → '처음 구도' ⑥ Layer Stack 새 창 말풍선 = 관통이면 다른 Layer 사진도
⑧ FS UBM = Notch 아래 기준 좌우 반전해 봄(flip 스캔) ⑨ 'RDL2 에만 있습니다…' → 'RDL2 에서 detect' ⑩ 'RDL2 에서 처음 나와 PIDS7 까지…' → 'RDL2 → PIDS7 에서 detect'
⑪ 판정 '관통, 보정한 자리와 10 µm' → '관통 [?]'(누르면 거리) ⑫ 위치 = 줄마다 **Die**, **Camtek** 기준, **KLA** 기준(보정 전 실제 좌표) ⑬ 관통 사슬 맨 아래 판정 '이 Layer 에서 처음' → '관통'
⑭ Top view 확인 필요 [?] 가 지도를 줄이지 않게 ⑮ '결함을 누르면 사진과…' 글 삭제 ⑯ 'LAYER 별 관통 / 전체, 이 WAFER' → 'LAYER 관통 / 전체 DEFECT' ⑰ '확인 필요 (관통 수에서 뺌)' → '확인 필요'
⑱ Layer Stack 지도 마우스 글: 사슬 = '관통', 사슬 없이 처음 = 글 없음.

12-11: "판정 경계(50 ~ 150 µm)는 보정 못 했을 때 사진 매칭과 구분지어 봐야 할 것 같은데 그에 맞게 디자인도 다르게. 지금은 자동 보정을 못 한 건지 한 건지 구분이 안 돼. 계획 세워봐" → 10절(이름, 색, 띠 = 소유자 정함).

**지킬 것**
- 시안(디자인 기준)에 있는 것은 그대로 옮긴다. 시안과 다르게 하고 싶으면 먼저 그림을 넣어 묻는다(혼자 정하고 '정함'이라 적지 않는다).
- 질문 = HTML 그림 페이지(`docs/design/WaferStack_최종시안_질문*.html`) + 대화 질문(그림 미리보기). 답은 이 문서 2절에 적는다.
- 보이는 글, 문서, 커밋 글에 중간점 금지(쉼표). 화면 글 '관통', Camtek 은 줄이지 않음(12-10 넷째, 종전 'Cam' 규칙 없앰). 실제 자료(폴더, 사진)는 저장소에 넣지 않는다(가짜 자료만).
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
| Q5 | 사진 없는 결함(KLA 스캔 약 16%, Cam 스캔 약 40%)을 어디서 뺄까 | Lot 에서 통째로 뺌 | **Lot 에서 통째로 뺌(추천)** (12-10 셋째): 읽을 때 없는 것으로 = Top view 점, 자동 보정, 관통 판정, 관통 수, 사진 매칭 모두에서 빠짐. Top view 숫자 줄 '사진 없어 뺌 n', 읽기 알림 '사진 없는 결함 n개 뺌'. 시험 기록에는 뺀 결함도 `excluded` 로 남김. 자세히 보기의 사진 O/X 거르기, '사진 없음' 범례 없앰 |
| Q6 | (12-10 넷째 ②) 한 Layer 폴더 안 Wafer 가 여러 호기일 수 있나 | Wafer 마다 호기 | **Wafer 마다(1번)**: TB500 조회 캐시에 Wafer ID 가 있으니 그것으로 자동 채움, 같은 Wafer 를 두 번 스캔했으면 최신 호기. 시안 = Conder Scan Lot 폴더면 TB500 조회(가짜 `TB`)로 Wafer 마다 채움, 1 단계 상태 칸 아래 호기 ▾ = 고치기(이 Layer 모두, Wafer 하나 = Slot 메뉴), 모르면 폴더 하나 = 호기 하나. 자동 보정 = 호기 짝마다 따로(Layer 매칭이 호기 짝마다 나뉨). 혼자 정한 것: FS UBM 반전 = 지도, 매칭, 판정에 쓰고 위치 글은 장비가 적은 값 그대로 + '좌우 반전해 봄', 모든 Layer 에 없는 Wafer = Slot 알 수 없음(Camtek 만, 문서에만) |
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
| 시안 막대 | Top view 여는 움직임 1 ~ 10 고르기 | 움직임 없음(10 고정) + 예시 Lot 고르기 [Lot 1 기본 \| Lot 2 자동 보정 안 되는 경우](주소 `?lot=2&folders=all`) | 12-06 소유자가 10 으로 정함, 12-10 둘째 지시(시안 전용, 앱에 옮기지 않음) |
| 1 단계 '확인할 것 n개' | 2 단계에서도 보임(A 코드 버그: class 를 덮어써 s1-only 빠짐) | 1 단계에서만 | A 마크업 뜻대로 |
| 1 단계 호기(12-10 넷째) | 없음 | 상태 칸 아래 호기 ▾(TB500 조회, 고치기), 호기가 바뀌는 Slot 칸 = 왼쪽 선, 칸 아래 설명 줄(Slot, 호기 규칙), Slot 메뉴 '이 Wafer 호기' | 소유자 지시, 모양은 혼자 정함 |
| FS UBM(12-10 넷째) | 없음 | 1 단계 Layer 이름 아래 '좌우 반전', Top view 배지 '좌우 반전해 봄 (Notch 아래 기준)' | 소유자 지시, 모양은 혼자 정함 |
| 새 창 말풍선(12-10 넷째) | 사진 하나 | 관통이면 관통 Layer 사진 줄(누르면 그 Layer 결함) | 소유자 지시 |
| Status 파일 | 없음 | 이 화면과 같은 HTML(보기만: 고치는 단추 숨김), 글꼴 파일 없이 글꼴 순서만, 사진 = 관통, 확인 필요만 | 12-09, 결과 HTML 규칙 |

## 4. 다음 할 일 (차례)

1. ~~Q1 ~ Q4 답을 2절에 적음~~(12-10 끝, 넷 다 추천). 새로 애매한 것이 나오면 같은 방식(그림 페이지 + 질문)으로 다시 물음.
2. ~~최종 예시 시안~~(12-10 끝) = `docs/design/WaferStack_최종시안.html` 한 파일(가짜 자료, 눌러 볼 수 있음). 만드는 법 = 기준 시안 파일을 복사해서 고침(새로 짜지 않음):
   - 1 단계 = Q2 답. 2 단계 = Q3, Q4 답. 기준 시안에 없는 부품 = B 에서 옮겨 기준 시안 토큰(`--emerald-*`, `--grey-*`, `--amber-*`)으로.
   - 정한 기능(질문 페이지 '질문 없이 넣을 것' 목록 전부)을 화면 글과 동작으로 넣음. 계산은 B 의 `focus`, `classify`, `judge`, `pickPlan` 을 옮김(시안 A 의 mm 좌표 `track`, `klaToMm` 은 안 씀).
   - 🧪 시험 기록 칸 = 기능 그대로(#92 화면: 단추로 켬, Layer 매칭마다 맞음, 틀림, 모름 + 메모, 저장, 모으기).
3. ~~시험~~(12-10 끝, 통과) = `tools/test_waferstack_final.mjs`(시안 시험과 같은 방식: 처음부터 끝까지 눌러 봄, 오류 0, `PARA_WS_SHOTS=폴더` 화면 사진 1440 × 900, 1680 × 1000, 1920 × 1080) + `python3 tests/test_no_middle_dot.py`.
4. **지금 여기(12-11)**: 10절 계획대로 시안 고치기(소유자 '진행' 기다림). 그 전 상태 = 12-10 넷째 18가지 넣음 + 자동 보정 안 되는 경우 정리(`docs/design/WaferStack_자동보정안됨_정리.html`) 보냄. 소유자가 시안을 직접 눌러 보고 피드백 → 고침 → 확정.
   정리 문서 8절 '피드백 때 볼 곳'(사이 Layer 보정 값 없어 판정 못 한 Wafer 의 이유 글 없음 등)도 답 받기. 시안을 고치면 정리 문서도 다시 만듦(`tools/waferstack_cases.mjs` → `tools/waferstack_cases.py`).
   전에 고칠 것 받는 법 = 3-2절 확인 + 고칠 것 받아 고침 → 확정. 고치는 법 = 시안 HTML 을 바로 고침(7절 코드 지도), 고친 뒤 시험 다시.
5. 확정 뒤에만 앱을 시안대로 다시 짬(엔진 `ws_*` 판정은 그대로 쓰고, 화면 파일을 시안 그대로). 이 단계 계획은 확정 뒤 이 문서 5절에 적음.
   시험 기록은 앱도 schema 2 로(9절): 앱을 지금 바로 고칠지, 시안 확정 뒤에 같이 할지 = 소유자 답 기다림(12-10 둘째 보고에서 물음).

## 5. 기록

- 12-11: 소유자 질문 '판정 경계 = 사람이 사진 매칭?' 답(그렇다, 그 결함만, 보정 값 그대로, 2개 규칙 없음) → 소유자 지적 '자동 보정을 한 건지 못 한 건지 구분 안 됨' → 10절 계획, 이름, 색, 띠 정함.

- 12-10: 바탕을 마지막 시험판 브랜치(`yo6nfo` `8dcb8bb`)로 맞춤. 시안 A, B, 시험판 화면 사진을 찍어 다른 곳을 정리하고 질문 페이지 + Q1 ~ Q4(답 기다림). 시험: `test_waferstack_draft.mjs` 통과, `test_waferstack_ui.mjs` 통과(바탕 그대로).
- 12-10: Q1 ~ Q4 답 = 넷 다 추천(A 기준, A 겉모습 + Layer 마다 폴더 하나, A 세 칸 그대로 + 정보 칸 [Layer | Layer 매칭] 탭, 세 칸 아래 비움). 다음 = 4절 2(최종 시안 만들기).

- 12-10: 최종 시안 만듦 = A 파일 복사 + 고침(1 단계 = Layer 마다 폴더 하나, 2 단계 = B 의 판정, 사진 매칭 창, 판정 설정 창, 확인 창 + 오른쪽 칸 탭 + Status 저장 + 시험 기록). 가짜 자료: PIDS5 ↔ RDL2 = 확인 필요(같은 결함 2 + 우연한 매칭 1), RDL2 ↔ PIDS7 = 기본 값과 많이 다름(자동 보정), PIDS7 ↔ RDL1 = 맵이 다름, PIDS5 Slot 13 없음, 위치 없음, 같은 위치 묶음, Recipe 2 쌍. 시안 안 `selfTest()`(기본 예시 폴더로 열 때 한 번, console.assert) 통과, `test_waferstack_final.mjs` 통과(1440, 1680, 1920 화면 사진), `test_no_middle_dot.py` 통과. A 와 다른 곳 = 3-2절.

- 12-10 둘째: 예시 Lot 2(자동 보정 안 되는 경우 모음, 8절) + 판정 경계(4D, 보정 뒤 50 ~ 150 µm = 그 결함만 확인 필요 → 사진 매칭, 2개 규칙 없음) + 시험 기록 schema 2(9절, 좌표 전부, 보정 전후 차이, 결함.csv). 시안 `selfTest` 두 Lot 통과, `test_waferstack_final.mjs` 에 Lot 2 흐름과 schema 2 검사 넣고 통과.

- 12-10 셋째: Q5 = 사진 없는 결함은 Lot 에서 통째로 뺌(`layerOf` 가 `D` = 사진 있음, `X` = 뺀 것으로 나눔, 번호 id = D 안 차례, row = 원래 줄 번호). 가짜 경우로 넣은 결함과 그 아래 결함 = 늘 사진 있음(`SPEC` `keepPh`). 두 Lot `selfTest` 통과, 시험 통과.

- 12-10 넷째: 소유자 18가지(0절) 넣음. 호기 = Wafer 마다(Q6): 가짜 TB500 조회 `TB`(Conder Scan 폴더 = `conder:true` 뿌리만), `autoTool`(그 Slot 을 덮는 최신 스캔, 없으면 폴더에 호기가 하나면 그것), 사람이 고친 것 `TOOLSET`, `toolOf` `toolSum` `tn`('호기 모름').
  Layer 매칭 `PR` = (이웃 Layer 짝, 아래 호기, 위 호기) 묶음마다, `ws` = 그 묶음 Wafer, `grpOf(b,w)`, 보정 값 누적 `CUM[l][w]` = Wafer 마다. Lot 1 PIDS7 = AOI-21 12장 + AOI-16 13장(가짜 추가 어긋남 `XO` 70, −50 µm) → RDL2 ↔ PIDS7 두 줄, PIDS7 ↔ RDL1 두 줄(맵이 다름).
  FS UBM 반전 = `FLIP`, `MIR`(Die c' = 7 − c), 장비가 적은 값 = `d.raw`, 보이는 값 = 반전. Camtek 만 = 예시 Lot 3(C5502P, PIDS3, PIDS5 리뷰, PIDS7 스캔, PIDS5 Slot 13, PIDS7 Slot 20 없음), `slotOrder`(Layer 마다 폴더 생성 차례를 합침, 먼저 = 25), `SLOTSRC`.
  글: `jName`(사슬이면 '관통'), `qPop`(판정 [?]), `posHtml` 줄마다, 마우스 글 처음 = 없음. 새 창 말풍선 사슬 사진 `.co-ch`. 시험 `test_waferstack_final.mjs` 에 호기, Lot 3, 반전, 글, 말풍선, Top view [?] 크기 넣고 통과, `test_no_middle_dot.py` 통과.
  자동 보정 안 되는 경우 정리 = `docs/design/WaferStack_자동보정안됨_정리.html`(경우 10가지 + 사진 매칭 결과 6가지, 그림 = 시안의 같은 Die 짝 차이, 화면 사진 = 시안).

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
- 예시 Lot = `SC`(주소 `?lot=2`, `?lot=3`, Status 파일 = 저장한 때 Lot), `LOTNAME`(A2417K, B1093M, C5502P). Lot 3 = Camtek 만(f2, f4 리뷰, f6 스캔, seed 5).
- 호기 = `TB`(가짜 TB500 조회, Conder 뿌리만) `autoTool` `TOOLSET` `toolOf` `toolSrc` `toolSum` `tn` `toolMenu` `setTool`, Slot = `slotOrder` `SLOTSRC`(Camtek 만), 반전 = `FLIP` `MIR` `mir`, 가짜 호기 어긋남 `XO`. Lot 2 = 폴더 f3(RDL3) 없음, `OFF` `MAPS` `KEEP` `BAD` 와 넣는 결함이 `SC` 마다 다름(`if(SC===1){…}else{…}`), seed = Lot 1 `20261211`, Lot 2 `3`(바꾸면 `selfTest` 로 확인).
- 스크립트 첫 줄 `PAGE0` = 처음 HTML(Status 저장이 씀).
- '1 폴더 불러오기' 절 = Layer `L`, 가짜 폴더 `ROOTS` `U0`(f1 ~ f8 번호 폴더, g1 재리뷰, g2 ★, g3 Skip, x1 근거 없음), 상태 `A` `USE` `TOUCH` `gone` `MEM`, `autoUse` `useOf` `checks` `info(k)` = {us, u, cov}.
- '2 Wafer Stack' 절 = `TB500`(Die 37.248 × 44.905 mm), 맵 Die 칸 `DIE`, 좌표 `K2C` `dieXY` `posHtml`, 가짜 결함 `TRUE`(`seeded(20261211)`, 바꾸면 `selfTest` 로 확인), `fmtD`(KLA, Cam 스캔, Cam 리뷰 줄), `layerOf`(사진 없는 결함 = `X` 로 빼고 `D` = 사진 있는 결함만, Q5).
  판정 = `CFG0` `FIX`(border = 판정 경계 150 µm) `CFG` `PEND` `MSG`, `PR`(호기 짝마다 `ws`, `many`) `grpOf` `pairOf` `pairsOf` `focusOf` `classify`(auto, few, far, map, none) `judge`(t, c, n, p, a, 보정 값이 있으면 judge 밖 ~ border 안 = c `bd`) `pickPlan`(one, tie, none) `isMan`(few, far = 사진 매칭으로 보정 값) `curCorr` `pstat` `needs` `counts` `reason` `qTitle`, `buildLot` `rejudge`(맨 아래 Layer 기준 + 보정 값 더하기 `CUM`) `trackW`(사슬 `{ls, idx, lk, same}`) `groupOf` `selfTest`.
- 스택, Top view, 움직임, 사진, 자세히 보기 = A 그대로(사슬, 점 색만 판정으로: `stOf` `ptPaths` `drawWafer` `drawSel`).
- '오른쪽 칸' 절 = `renderSide`(고른 결함 없음 = Wafer 요약 + [Layer | Layer 매칭] 탭 `sideTab`, 고름 = 위치, 판정, 사진, 관통 Layer 탭 + 사슬 목록).
- '판정 화면' 절 = 확인 필요 띠 `renderJudge`, 보정 띠 `renderState`, 사진 매칭 창 `openPick` `cardsOf`(Q 매칭 + 판정 경계 카드 `bd`) `cardHTML` `mergedPick`(전에 고른 것 + 이 창) `applyPick`(이 PC 기억 `PICKS` `DONE`, 버린 매칭 `DROP`), 확인 창 `cfShow` `showTie`, 판정 설정 `CFL` `figSvg` `openCfg` `recalc`, Status 저장 `statusSave`(파일 안 `window.__STATUS` → '처음' 절이 보기만으로 엶), 시험 기록 `LAB` `renderLab` `labRecord`(schema 2, `DEF_COLS` `MATCH_COLS`) `LAB_GUIDE`(읽는법.txt) `labSave` `labPack`(JSON + 요약.csv + 결함.csv + 읽는법.txt), 예시 Lot 고르기 `#lotPick`.


## 8. 예시 Lot 2 = 자동 보정 안 되는 경우 (12-10 둘째, 시안 막대 [Lot 2])

정한 표 = `WaferStack_자동보정.html` '자동 보정 안 되는 경우', `WaferStack_정할것.html` 4절. 가짜 자료로 경우마다 Layer 매칭 하나.

| Layer 매칭 | 경우 | 화면 | 사진 매칭 |
|---|---|---|---|
| RDL4 ↔ PIDS3 | 보정 못 함: 같은 결함 3개, 모두 Wafer 1장(기준 = Wafer 2장) | 확인 필요 | 기준 사진 = 기본 값 자리에서 300 µm 안, 2개 이상 고르면 사진 매칭 보정 |
| RDL3 | 폴더 없음 = Lot 전체에 자료 없음 | 건너뜀(PIDS3 ↔ PIDS5 로 이음) | - |
| PIDS3 ↔ PIDS5 | 기본 값과 많이 다름: 300 µm 안 매칭 없음, Die 전체에서 모인 곳(약 0.75 mm) = 2개, Wafer 2장(기준 미달) | 확인 필요, 안 하면 관통 없음 | 기준 사진 = 모인 곳 자리에서 300 µm 안 |
| PIDS5 ↔ RDL2 | 보정 못 함 + 고른 매칭이 두 곳, 같은 수(같은 결함 2 + 다른 결함끼리 같은 차이 2) | 확인 필요 | 다 고르면 '고른 매칭이 두 곳' 창 = [매칭 1개 더 고르기] 또는 하나 선택 |
| RDL2 ↔ PIDS7 | 자동 보정 + 판정 경계 2개(보정 뒤 약 90 µm) | 확인 필요(판정 경계 2개 = 사진으로 확인) | 그 결함만, 2개 규칙 없음, 고르지 않음 = 매칭 없음 알림 |
| PIDS7 ↔ RDL1 | 같은 Die 에 같은 결함 없음 | 관통 없음 | - |
| RDL1 ↔ FS UBM | 보정 못 함: 같은 결함 1개 | 확인 필요 | 1개 = 경고 뒤 진행 |
| PIDS3, PIDS5 | 위치 없음(사진 이름에 Die 안 숫자 없음) | 판정에서 뺌 | - |

예시 Lot 3(12-10 넷째, `?lot=3`) = Camtek 만: PIDS3 리뷰, PIDS5 리뷰(Slot 13 없음), PIDS7 스캔(Slot 20 없음) → Slot = 폴더 생성 차례, 빈칸 자리 맞춤, Layer 매칭 둘 다 자동 보정.

경우마다 화면, 원리 그림, 왜 사진 매칭인지 = `docs/design/WaferStack_자동보정안됨_정리.html`(12-10 넷째).

Lot 1 에 있는 경우 = 맵이 다름(PIDS7 ↔ RDL1, 호기 짝 둘), 호기 짝이 나뉨(RDL2 ↔ PIDS7 = AOI-21, AOI-16 따로 자동 보정), 기본 값과 많이 다름 + 기준 넘음 = 자동 보정(RDL2 ↔ PIDS7), 보정 못 함 + 우연한 매칭 1(PIDS5 ↔ RDL2).

## 9. 시험 기록 schema 2 (12-10 둘째, 앱에도 옮길 것)

- 내용 = 시안 `LAB_GUIDE`(결과지 zip 의 `읽는법.txt`)가 정본. 한 줄 요약:
  defects = 쓴 결함(사진 있음)만, excluded = 사진 없어 뺀 결함(Q5, 좌표와 원래 줄 번호 row), 결함마다 좌표 전부(적힌 값 `raw`, KLA, Cam, 한 자리 `one` = 맨 아래 Layer 기준) + 판정(st, 아래 결함, 거리 dd, 판정 경계 bd, 건너뛴 비교 gap, 사람이 고름, 사슬),
  Layer 마다 보정 값 누적 `cum`, Layer 매칭마다 같은 Die 매칭 전부 `all`, 보정 초점에 모인 매칭 `F.members`, 보정 값 `corr` `corrLen`,
  얼만큼 보정했나 `moved`(관통 매칭의 차이 크기 보정 전 = |d|, 보정 뒤 = |d - corr| 의 n, mean, med, p90, max), 사진 매칭 기준 사진과 후보 `cards`, 고른 것 `picks`, 버린 것 `drop`,
  Wafer 마다 수 `perWafer` `wstats`, 사슬 `chains`, 확인 필요 `needs`, 한 일 `log`.
  12-10 넷째 더함: 결함 `flip`(좌우 반전해 본 Layer, raw = 장비가 적은 값), Layer `tool`(요약) `tools`(Wafer 마다) `flip`, `cum` = Wafer 마다 배열, Layer 매칭 `loTool` `upTool` `wafers`(그 호기 짝 Wafer ID), `raw_eq` = 'Camtek'. zip = JSON + 요약.csv(열 추가: 보정 값 크기, 보정 전후 중앙값, 최대, 매칭 수) + 결함.csv + 읽는법.txt.
- 앱 = `param_manager/desktop_waferstack_lab.py`(schema 1, `GUIDE`, `CSV_COLS`, `summary_rows`) + 어댑터가 만드는 record. schema 2 로 바꿀 때: 앱에만 있는 값(`maps`, `pitch`, `raw_cols`, 원래 값 열)은 그대로 두고 위 값을 더함, `pid`(시안 정답)는 없음.

## 10. 수동 보정 필요, 관통 판정 확인 필요 나누기 (12-11 계획)

**소유자 정함(12-11)**
- 이름: 자동 보정이 안 된 Layer 매칭 = **수동 보정 필요**. 보정(자동이든 수동이든)은 끝났는데 관통 판정을 사람이 확인해야 할 때(판정 경계 50 ~ 150 µm) = **관통 판정 확인 필요**. 둘을 같이 부르던 '확인 필요'는 화면에서 없앰.
- 색: 수동 보정 필요 = 빨강(DESIGN.md `red-50` 바탕, `red-700` 글), 관통 판정 확인 필요 = 주황(지금 `amber-50`, `amber-800`).
- 위 띠 = 두 띠(위 = 수동 보정 필요, 아래 = 관통 판정 확인 필요).

**나누는 원칙**

| | 수동 보정 필요 | 관통 판정 확인 필요 |
|---|---|---|
| 단위 | Layer 매칭 전체(보정 값 없음) | 결함 하나씩(보정 값 있음) |
| 경우 | 보정 못 함(기준 미달, 보정 초점 불분명), 기본 값과 많이 다름(모인 곳 기준 미달) | 보정 뒤 가장 가까운 아래 결함이 50 µm 밖 ~ 150 µm 안 |
| 사진 매칭 결과 | 보정 값을 정하고 그 Layer 매칭 전체 다시 판정 | 그 결함만 관통 또는 이 Layer 에서 처음, 보정 값 그대로 |
| 2개 규칙 | 있음(1개 = 경고 창) | 없음 |
| 안 하면 | 후보 결함 = 관통 수에서 뺌(기본 값과 많이 다름 = 관통 없음 그대로) | 그 결함 = 관통 수에서 뺌 |

차례 = 보정 → 관통 판정. 한 Layer 매칭이 두 띠에 같이 있을 수 없음(판정 경계는 보정 값이 있어야 생김). 수동 보정 뒤 경계 결함이 남으면 그 Layer 매칭은 아래 띠로 옮김.

**바꿀 곳(7절 코드 지도 기준, 시안 `ui.js` `side.js` `data.js` 조각)**
1. 위 띠(`ui.js` 띠 그리기) → 두 띠. 카드 머리 = Layer 매칭 + 호기, 둘째 줄 = 이유(수동 보정 필요) 또는 '자동 보정 됨, 50 ~ 150 µm 결함 n개'(관통 판정 확인 필요). 단추 글 제안 = [사진으로 보정], [관통 판정 확인].
2. 오른쪽 Layer 리스트, Layer 매칭 리스트: 보정 칩을 늘 보임(자동 보정, 사진 매칭 보정, 수동 보정 필요), 경계 결함이 있으면 옆에 주황 칩 '관통 판정 확인 n'. 범례 줄 고침.
3. Top view 상태 줄: 첫 말 = 보정 상태(예 '자동 보정 됨, 관통 판정 확인 필요 2개', '수동 보정 필요: 관통 결함 3개, Wafer 1장 → 자동 보정 기준 미달').
4. 사진 매칭 창 두 모양: 수동 보정 창 = 빨강 머리 띠, 아래 줄 = 고른 수(2개 필수) + 보정 값 미리보기. 관통 판정 확인 창 = 주황 머리 띠, 머리에 지금 보정 값(자동 또는 사진 매칭), 결함마다 거리 막대(0, 50, 150 µm 위 자리), 아래 줄 = 관통 n, 이 Layer 에서 처음 m.
5. 지도 점, 범례: 결함 판정 c 를 둘로(그 Layer 매칭에 보정 값 없음 = '수동 보정 전 후보', 있음 = '관통 판정 확인 필요'). 모양과 색 둘 다 다르게(제안 = 빨강 점선 원, 주황 원), 색만으로 가르지 않음.
6. 글: 오른쪽 결함 칸 판정 글, 사슬 글('확인 필요 포함'), 숫자 칸, Layer 막대 색, 판정 설정 창 설명, 다시 계산 알림, 읽기 알림, Status 저장 알림('수동 보정 필요 n개, 관통 판정 확인 필요 m개가 남았습니다').
7. 시험 기록(9절): `needs` 를 종류로(`fix` = 수동 보정 필요, `jc` = 관통 판정 확인 필요), 결함 판정 c 에 종류, 요약.csv '확인 필요' 열 둘로, 읽는법 글.
8. 시험 `tools/test_waferstack_final.mjs`, 정리 문서 다시 만듦(5-1 ~ 5-5 글과 그림 범례), 이 문서 3-2, 7, 8, 9절, 기능 문서 4-1절(앱에 넘길 것) 한 줄.

**확인 받을 것(제안)**: 단추 글 [사진으로 보정], [관통 판정 확인], 지도 점 모양(빨강 점선 원, 주황 원).

