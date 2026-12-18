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

12-11 둘째: "지금까지 내용 반영해서 WaferStack_자동보정안됨_정리.html 반영하고 최종 시안 html 만들어서 나한테 줘. 크게 자동보정, 수동보정, 보정 이후 매칭 이렇게 사람이 정하는 케이스가 3가지인거 같은데 맞는지 확인하고 애매한 부분 질문부터해"
→ 질문 답(10절 '12-11 둘째 정함'): 기본 값과 많이 다름 = 늘 수동 보정 필요 + 추천, 보정 못 함 = Die 전체 후보도(기본 값 안, 밖 구분 표시, 어느 쪽을 골라도 보정 값), 정리 문서 = 네 묶음, 단추 [수동 보정],
고르지 않은 기준 사진 = 보정 값으로 판정, 수동 보정은 매칭 2개 이상 골라야 [확인]. 시안, 정리 문서(제목 '자동 보정, 수동 보정, 관통 판정 확인 정리') 고침.

12-11 셋째: "판정 설정에 대해 되돌리기 기능 구현하고 사람이 작업해야하는 창 열때 디자인 디자인테마 기준으로 다시 개선해" → 10절 '12-11 셋째'(되돌리기 = [다시 계산] 전 설정으로, 창 = `DESIGN.md` 10절 '창' + 8-1 움직임).

12-11 넷째: 셋째 결과 "나머지는 ok"(창 머리 색 띠 → 상태 표, 되돌리기 = 바로 다시 계산 확정). 지난 질문 둘: ① "A 추천대로 하되, 1개만 골랐으면 그거 기준으로 보정하고 top view에 따로 표시를 해줘 정확한 보정을 한게 아니니까" → 10절 '12-11 넷째'. ② "이거는 사진으로 보여줘 무슨말이야" → 그림 페이지 `docs/design/WaferStack_질문_기본값밖후보.html`.

12-11 다섯째: "A 추천대로 해 최종 시안 완성하고 시험판 만들 준비 계획 세워" + "다른 세션에서 이어서 할 수 있게 셋팅해놔 프롬프트 같이 주고" → ② = A(10절 '12-11 다섯째'), ③ 판정 못 함 이유 글, **시안 확정**, 시험판 계획 = 11절, 새 세션 첫 메시지 = 6절.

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

## 3-2. 최종 시안이 A 와 다른 곳 (정한 기능을 넣느라 바꾼 곳)

A 에 자리가 없는 부품은 B 모양을 A 토큰으로 옮김. 12-11 다섯째 소유자 '최종 시안 완성' = 시안 확정, 앱에도 이 표대로 옮김. 앱에서 보고 고칠 것이 나오면 그때 그림으로 물음.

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
| 사람이 정하는 창(12-11 셋째) | 창 `.dlg` 모서리 14, 가림막 35%, 열기 = 위에서 4px 200ms | 모서리 20, 가림막 42% + 2px 흐림, 열기 = 14px 아래 97% 에서 360ms, 닫기 160ms, Esc = 닫기, 사진 매칭 창 종류 = 제목 앞 상태 표(종전 머리 띠 색), 안내 상자, 카드 상태 표, 알림 = 창이 열려 있으면 오른쪽 위 | 소유자 지시 '디자인 테마 기준', 모양 = `DESIGN.md` 10절 '창', 8-1, 혼자 정함(소유자 확인 기다림) |

## 4. 다음 할 일 (차례)

1. ~~Q1 ~ Q4 답을 2절에 적음~~(12-10 끝, 넷 다 추천). 새로 애매한 것이 나오면 같은 방식(그림 페이지 + 질문)으로 다시 물음.
2. ~~최종 예시 시안~~(12-10 끝) = `docs/design/WaferStack_최종시안.html` 한 파일(가짜 자료, 눌러 볼 수 있음). 만드는 법 = 기준 시안 파일을 복사해서 고침(새로 짜지 않음):
   - 1 단계 = Q2 답. 2 단계 = Q3, Q4 답. 기준 시안에 없는 부품 = B 에서 옮겨 기준 시안 토큰(`--emerald-*`, `--grey-*`, `--amber-*`)으로.
   - 정한 기능(질문 페이지 '질문 없이 넣을 것' 목록 전부)을 화면 글과 동작으로 넣음. 계산은 B 의 `focus`, `classify`, `judge`, `pickPlan` 을 옮김(시안 A 의 mm 좌표 `track`, `klaToMm` 은 안 씀).
   - 🧪 시험 기록 칸 = 기능 그대로(#92 화면: 단추로 켬, Layer 매칭마다 맞음, 틀림, 모름 + 메모, 저장, 모으기).
3. ~~시험~~(12-10 끝, 통과) = `tools/test_waferstack_final.mjs`(시안 시험과 같은 방식: 처음부터 끝까지 눌러 봄, 오류 0, `PARA_WS_SHOTS=폴더` 화면 사진 1440 × 900, 1680 × 1000, 1920 × 1080) + `python3 tests/test_no_middle_dot.py`.
4. (12-11 넷째 끝) ① 같은 결함 0 ~ 1개 = 기준 사진을 모두 정하면 [매칭 1개로 보정] 또는 [관통 없음으로 정하기](10절 '12-11 넷째')를 시안에 넣음. ② 기본 값 밖 후보 = 그림 페이지 `docs/design/WaferStack_질문_기본값밖후보.html` 로 다시 물음(추천 A = 후보 그대로 + 창 안내 줄에 매칭 수, Wafer 수 + 기본 값 밖 사진 1개만으로는 매칭 1개 보정 안 됨). 답 받아 넣으면 정리 문서 '피드백 때 볼 곳'에서 뺌.
   (12-11 셋째 끝) 판정 설정 되돌리기 + 사람이 정하는 창 디자인(10절 '12-11 셋째')을 시안에 넣음, 소유자 ok(12-11 넷째).
   (12-11 둘째 끝) 10절 계획 + 12-11 둘째 답을 시안에 넣음, 정리 문서를 네 묶음으로 다시 만듦(`docs/design/WaferStack_자동보정안됨_정리.html`). 소유자가 시안을 직접 눌러 보고 피드백 → 고침 → 확정.
   정리 문서 '피드백 때 볼 곳' 답 받기: ~~① 같은 결함 0 ~ 1개인 Layer 매칭(Lot 2 RDL1 ↔ FS UBM)은 2개를 못 골라 수동 보정 필요로 남음 = '관통 없음으로 정하기' 길이 필요한지~~(12-11 넷째 답 = 매칭 1개로 보정 + 따로 표시) ② 기본 값 밖 추천이 틀릴 수 있음(Die 전체 보정 초점 = 매칭 2개면 찾음, Lot 1 PIDS5 ↔ RDL2 = 11.4 mm, Wafer 1장) = 기본 값 밖 후보에 기준(Wafer 2장 등)을 둘지 ③ 사이 Layer 보정 값 없어 판정 못 한 Wafer 의 이유 글 없음. 시안을 고치면 정리 문서도 다시 만듦(`tools/waferstack_cases.mjs` → `tools/waferstack_cases.py`).
   전에 고칠 것 받는 법 = 3-2절 확인 + 고칠 것 받아 고침 → 확정. 고치는 법 = 시안 HTML 을 바로 고침(7절 코드 지도), 고친 뒤 시험 다시.
5. ~~시안 확정~~(12-11 다섯째): ② = A, ③ 판정 못 함 이유 글 넣음, 정리 문서 '피드백 때 볼 곳' → '남은 한계'(실제 자료로 볼 것 하나).
6. **지금 여기 = 시험판(11절)**: ~~11절 '물을 것' 다섯 개~~(12-11 답, 11절 '답'). 11절 차례대로: ~~1 엔진 판정(+ 답 4 판정 설정 저장, 중단 되살리기 엔진 쪽)~~(12-11 여섯째 끝) → ~~2 엔진 읽기~~(12-11 일곱째 끝) → ~~3 화면~~(12-11 열셋째 끝) → ~~4 시험 기록 schema 3~~(12-11 열넷째 끝) → ~~5 전부 시험~~(12-11 열다섯째 끝) → ~~1440 머리 줄 한 줄, 시험판 zip~~(12-11 열여섯째, 소유자 "한줄에 들어가도록해, 작업 끝나면 시험판 .zip 줘") → ~~시험판 피드백 9가지~~(12-11 열일곱째, 5절 기록, 시험판 zip 다시) → ~~시험판 2차 피드백 8가지 + KLA YLD 100~~(12-16, 5절 기록, 시험판 zip 다시, 3번 = 조사 결과만 보고) → ~~소유자 3번 답(필터 Zone, Recipe, 리뷰 결과 이름)~~(12-16 둘째 구현, 5절 기록) → ~~시험판 zip~~(12-16 셋째, 브랜치 `ccr-95657e8e-ygnqub`) → ~~Camtek 리뷰 결과 이름(리스트 이름 (숫자), Slot 파일 이름 먼저)~~(12-16 넷째, 5절) → ~~음수 리뷰 결과 코드~~(12-16 다섯째, 답 가, 5절) → ~~시험판 zip~~(12-16 다섯째) → ~~고친 시험판으로 소유자가 써 봄~~ → **Wafer Stack 및 Camtek/KLA Wafer Map 개편(12-17 ~): Phase 1, 2, Drive 중간 점검, Phase 3 끝(12-17 넷째), Phase 4, 5 끝(12-18 셋째, 넷째, 시험판 zip), Camtek 스캔 흑백만 결함 = Gray Crop(12-18 다섯째, 시험판 zip), 다음 = 소유자가 시험판을 써 봄(6절)**.
   화면 = `frontend/src/wsf/view.ts`(시안 스크립트를 그대로 옮김, Shadow DOM, 1 단계 + 2 단계).

## 5. 기록

- 12-11 아홉째(시험판 차례 3, 화면 1 단계): 시안 1 단계를 앱으로 옮김. `frontend/src/wsf/` = `markup.ts`(시안 body 그대로, 시안 막대와 가짜 안내 뺌, main = `.wsm`), `wsf.css`(생성 파일 = `node tools/wsf_css.mjs`, 시안 `<style>` 을 `.wsf` 안으로, @keyframes 이름 앞 `wsf-`, @font-face 뺌), `view.ts`(시안 스크립트, 가짜 ROOTS U0 TB 자리 = `ws_add` 결과, 호기 = 시안 `autoTool` 을 엔진 `scans` 로).
  화면을 Shadow DOM 안에 그림(앱 `styles.css` 의 button, input, h3, th 같은 전역 규칙이 시안 모양을 바꾸지 않게, Playwright 선택자는 그대로 들어감). `WaferStack.tsx` = 붙이는 껍데기 하나, 옛 화면(`WaferStackStack.tsx` `WaferStackLab.tsx` `waferstack.css` `waferstacklab.css`) 지움.
  1 단계 동작: 📁 폴더 추가 = 고르기 창 → `ws_add`(진행 = 엔진 글 '(i/N)'), 넣은 폴더 목록 = 탐색기로 열기(`open_path`, Conder Scan 안만), 빼기 = `ws_drop`, 다시 넣기 = 같은 경로로 `ws_add`, 머리 줄 `⟳ TB500 캐시 받기`(답 3 C) = `tb500_cache_update` → `ws_rescan` → 알림 'Camtek: … / KLA: …',
  [Wafer Stack 열기] = `ws_load`(진행 창 = 엔진 글 '{Layer} 읽는 중 (n / N)', ■ 멈춤 = `ws_stop`), 이 PC 기억 = 그 Lot 폴더를 다시 넣으면 알림 '이 PC 기억'.
  시안과 다른 곳(작게): 처음 화면의 시안 예시 폴더 목록 없음(고르기 창만), 경로 구분 = 넣은 경로 그대로(시험 = Linux), 뺀 폴더를 쓰던 Layer = 그 폴더를 기억(다시 넣으면 다시 씀, 시안 = 비워서 [이대로] 한 Layer 가 빈 채로 남음), 결함 수 모름 = '-', 장비 결과 파일 없는 폴더 = 장비 '-'.
  시험 `tools/test_waferstack_ui.mjs` 를 새로(처음, 폴더 추가, 번호 폴더, ★ 제외, 확인할 것, 확인 창, [이대로], 두 번 누르기, Slot 칸 메뉴, 호기 메뉴, 빼기, 다시 넣기, 캐시 받기, 열기, 폴더 고치기, 이 PC 기억, Mini, 원본 그대로) 통과.
- 12-11 여덟째(시험판 차례 3 시작, 1 단계 엔진 요청): 시안 1 단계 자료 꼴대로 엔진 요청을 바꿈. `ws_add(path)` = 폴더 하나 넣기(Lot 폴더 = 그 아래 결과 폴더 전부, 그 밖 = 그 폴더 하나), 결과 = 시안 `ROOTS` `U0` 꼴(roots, folders{ev 근거, auto 추천 Layer, conf, ex 제외 까닭, def 결함 수, slots, at}, wid, slotHow, scans = Layer 마다 TB500 스캔 목록, mem = 그 Lot 의 1 단계 기억), `ws_drop(root)`, `ws_rescan()` = 캐시를 받은 뒤 스캔 목록 다시.
  `ws_load(use, tools, mem)` = Layer 마다 폴더 하나 + 화면이 정한 호기(시안 `autoTool` 은 화면이 함, 사람이 고친 호기도 같이 보냄) + 1 단계 기억. 근거 = `waferstack.evidence`(폴더 이름 공정 이름, 공정번호, 종류, ★), 추천 = `layer_guess`, 결함 수 = `defect_count`(Camtek 스캔 = Surface.flt 크기, KLA = KLARF 끝 16 KB). 없앤 요청 = `ws_open` `ws_choose` `ws_tool` `ws_retool`.
  화면 옮기는 법 정함(11절 9 와 다름, 작게): 시안 스크립트를 React 로 다시 짜지 않고 `frontend/src/wsf/` 에 그대로 옮겨(가짜 자료 자리만 엔진 요청으로) 탭 안에 붙임, CSS = 시안 CSS 를 `.wsf` 안으로 가둠. 까닭 = 글, 모양, 동작이 시안과 같게(다시 짜면 어긋남). 시험 `tests/test_waferstack.py` 25개 통과.
- 12-11 일곱째(시험판 차례 2): 엔진 읽기를 시안대로(`param_manager/waferstack.py`). `survey(folder)` = 파일 이름 + KLARF 머리(Wafer ID, Slot, 256 KB 까지)만 읽어 1 단계 폴더 칩 자료(eq, sk, wafers{slot, born}), 고른 폴더의 목록은 `ws_load` 에서 한 번 다시 씀(열 때와 읽을 때 사이에 바뀐 파일은 다시 나열).
  `read_layer` = 사진 없는 결함을 `excluded` 로 뺌(Q5), FS UBM = `FLIP` 좌우 반전(맵 X 범위 안 Die X, Die 안 위치 = pitch − x, KLA 원래 값 `raw` 그대로, pitch 를 모르면 경고 줄), Camtek 스캔 Color 사진 연결 = ColorImageGrabingInfo.ini + 이름 `{X}.{Y}.c.…` 꼴, 5 µm 안 가장 가까운 것(Slot 폴더와 그 아래만, 다른 Slot 폴더 안 봄).
  Slot = KLA 는 KLARF `Slot`, Camtek 만인 Lot = Layer 마다 폴더 생성 차례를 합침(먼저 = 25, `slot_order`). 장비 이름 'Cam' → 'Camtek'(화면 글 규칙).
  호기 = Wafer 마다: `desktop_tb500.layer_scans(Lot 폴더, Layer)` = TB500 조회 로컬 캐시(Camtek = Batch Report Wafer ID, Lot 코드 + Job 의 Layer 표기, KLA = `{Lot}@{AOI 공정}` Slot 폴더 번호)에서 그 Layer 스캔 목록, 어댑터 `_auto_tool` = Wafer ID 가 맞는 최신 스캔 → Slot 이 맞는 최신 스캔 → 폴더 호기 하나 → 모름.
  Conder Scan Lot 폴더가 아니면(고른 폴더가 Conder 밖 = 스캔 결과 폴더) TB500 조회 안 함. 사람이 고침 = `ws_tool(layer, wafer, tool)`(Lot 을 열어 둔 동안만, 판정 설정 저장에 안 들어감), 캐시를 받은 뒤 = `ws_retool`(화면이 `tb500_cache_update` 뒤 부름). Layer 매칭 = 호기 짝(`has`), Layer 차례 = Slot 차례. `ws_choose` 도 작업 스레드(폴더를 나열함).
  정한 것(시안에 없음, 작게): Camtek 짝 = Wafer ID 먼저 그다음 Slot, KLA 호기 = AOI 공정 스캔만, KLA 가 있는 Lot 에서 KLA 에 없는 Camtek Wafer = Slot 없음(맨 끝), Color 사진 = 바로 좌표만(rev6 `colorModel` 의 offset, Index 는 안 옮김, 코드 `shortcut:` 글).
  시험 `tests/test_waferstack.py` 24개 통과(새 `test_survey_slots` `test_flip` `test_tools`, 가짜 Conder Scan Lot 폴더 + 가짜 TB500 캐시), `test_tb500.py` `test_desktop_ipc.py` `test_no_middle_dot.py` 통과, `test_waferstack_ui.mjs` = 옛 화면이라 실패(차례 3).
- 12-11 여섯째(시험판 차례 1): 11절 '물을 것' 답 받음(11절 '답'). 엔진 판정을 시안대로 바꿈(`param_manager/waferstack.py`): `far_cls`, `reason` 없앰, `classify`(자동 보정 = F 만, G = 늘 수동 보정 필요 + 추천, few 에 G 근처 후보 `Q`), `is_man` `q_dist` `status`(시안 `pstat` 여섯 상태), `judge`(st t f c p a n, `y` 고른 매칭, `out` 기본 값 밖 후보),
  `analyze(layers, cfg, picks, order)`(Layer 매칭 = 호기 짝, picks = {fix, jc, done}, Wafer 마다 보정 값 누적 `base`, 건너뛴 비교 `gap`, 판정 못 함 `nj`), `plan_preview(…, kind, sel)`(막는 까닭 few, out1, tie + 확인하면 관통 수 `t` + 저장할 매칭 `win`).
  시험 = 시안 세 Lot 의 결함 좌표와 정답을 뽑는 `tools/waferstack_draft_dump.mjs` → `tests/waferstack_draft_lots.json`(가짜 자료) → `DraftTest`(Layer 매칭 상태, 관통 수, F, G, 보정 값, 사진 매칭 창 기준 사진, 결함마다 판정 글자, 사슬, 건너뛴 비교, 판정 못 함, 기본 값 밖, base 가 시안과 같음, 수동 보정 세 경우 포함).
  어댑터(`desktop_waferstack.py`) = 새 결과 꼴(`res` = st 글자 줄 + lo, ll, dd + 드문 x{y, gap, nj, out}, Layer 매칭 picks, jpicks, drop = 번호), `ws_plan`, `ws_apply` 에 `kind`(fix, jc), 엔진이 막는 까닭을 다시 확인, `ws_judge` 에 `act`(다시 계산, 되돌리기; 되돌리기 차례는 화면이 쥠).
  답 4: 고른 사진 매칭 저절로 기억 없앰, `ws_keep(save)` = 그 Lot 에 숫자 3개 + 고른 사진 매칭 저장 / 저장 안 함 = 연 때 설정으로, `ws_recover(act)` = 중단 되살리기(get, load, drop; 판정 설정이 바뀔 때마다 기억 파일 `recover` 에 적고 저장, 저장 안 함이면 지움), 결과마다 `keep{saved, dirty(바꾼 것 글), loaded(저장한 것을 불러옴, 첫 읽기만)}`.
  정한 것 하나(시안에 없음): 저장한 Lot 에서 바꾸고 [저장 안 함] = 저장한 설정 그대로(처음 설정으로 지우지 않음). 창 글은 화면 차례 때 '저장 안 하면 다음에 저장한 판정 설정으로 엽니다.'(`keep.saved`)로 나눔.
  시안과 다른 곳(작게): 사진 매칭 창 '확인하면 관통 n개' = 건너뛴 비교까지 센 Lot 판정(시안 = 그 Layer 매칭 판정만), 건너뛴 비교 = 같은 Die 끼리만(코드 `shortcut:` 글). 시험 `tests/test_waferstack.py` 21개 통과(새 `test_keep_recover`), `test_no_middle_dot.py` 통과, `test_waferstack_ui.mjs` = 옛 화면이라 실패(차례 3).

- 12-11 다섯째: ② = A: 사진 매칭 창 안내 상자(`#pkB .dhow`)에 기본 값 밖 줄 = Die 전체 보정 초점 `G` 의 매칭 수, Wafer 수 + '기본 값 밖 사진 1개만으로는 매칭 1개로 보정 안 됨'. `oneOut()` = 고른 매칭이 1개이고 그것이 기본 값 밖(`CFG.chk` 밖)이면 [확인] 잠김 + 아래 줄 '기본 값 밖 사진 1개만으로는 보정 안 됨: 같은 결함 1개 더 고르기, 또는 모두 매칭 없음'.
  ③ = `rejudge` 가 바로 아래 Layer 에 그 Wafer 자료가 없어 건너뛸 때 사이 Layer 매칭에 보정 값이 없으면 결함 판정에 `nj`(이유 글)를 붙이고 판정 안 함. `jName` = '판정 못 함'(위 Layer 와 사슬이면 '관통'), 오른쪽 결함 칸 판정 줄 아래 이유 글, 숫자 = 이 Layer 에서 처음과 같이 셈. 사이 Layer 매칭을 보정하면 이유 글 없어짐.
  시험 = Lot 1 RDL2 Slot 13(PIDS5 ↔ RDL2 보정 값 없음 → 판정 못 함, PR3 보정 뒤 없어짐), Lot 1 PIDS5 ↔ RDL2 안내 줄 '매칭 2개, Wafer 1장', 기본 값 밖 사진 1개만 = 잠김. 정리 문서 2-3(A), 4-5(판정 못 함 그림), 묶음 2 표 한 줄, '피드백 때 볼 곳' → '남은 한계'. 시안 확정, 11절 시험판 계획, 6절 새 세션 글.
- 12-11 넷째: 수동 보정 2개를 못 고를 때(소유자 ① 답): `refreshPick` = 기준 사진을 모두 정하면(`un` 0) [확인] 글이 바뀜(1개 = '매칭 1개로 보정', 0개 = '관통 없음으로 정하기'), `#pkOk` 클릭 = `yesN()<2&&un` 만 막음, 보정 값 = `pickPlan`(1개 = 그 매칭 차이). `pstat` 새 상태 `one`('수동 보정 (매칭 1개)'), Top view 띠 = `.stl.conf.one`(점선 테두리) + `.stc.one` '매칭 1개, 정확하지 않은 보정', Layer, Layer 매칭 칩 + 범례 = 점선 표, 0개 = '관통 없음, 사람이 사진으로 정함: 모두 매칭 없음'. 시험 기록 status `one`(읽는법 글 고침), 스키마 그대로.
  시험 = Lot 2 RDL1 ↔ FS UBM(기준 사진 1개): 다 정하기 전 잠김 → 매칭 없음 = 관통 없음 → [수동 보정 다시] → 1개 = 그 매칭 차이로 보정, 띠와 칩 점선, 기록 status one. 정리 문서 2-1, 묶음 2 표 고침, ① 을 '피드백 때 볼 곳'에서 뺌.
  ② 그림 페이지 = `docs/design/WaferStack_질문_기본값밖후보.html`(만든 법 = 정리 문서 만드는 법 앞부분 css, scatter 를 그대로 씀, 사진 = 시안 카드 확대; 만든 스크립트는 저장소에 넣지 않음, 답 뒤 버림).
- 12-11 셋째: 판정 설정 되돌리기 = `CFGH`(다시 계산 전 설정 차례, data.js) + `applyCfg`(다시 계산, 되돌리기 같은 계산) `recalc` `undoCfg`. 띠 `#cfgBan` 두 모양: 저장 뒤 = [다시 계산] [바꾸기 취소](주황), 다시 계산 뒤 = '판정 설정 바꿈: 무엇 → 무엇, 다시 계산함 (시각)' + [↶ 되돌리기] + ✕(정보 색 `.ban.done`, `banOff`).
  판정 설정 창 = 아래 [↶ 되돌리기](`#cgUndo`, 다시 계산 전 = 잠김, 마우스 글 = 되돌리면 바뀌는 것) + 몸 맨 위 '다시 계산 n번. 마지막 = …' 줄(`.cfh`), 틀린 칸 = `aria-invalid` 빨강. 되돌리면 그 전 결과와 같음(사람이 고른 사진 매칭 그대로, 시험이 확인), 시험 기록 한 일에 '되돌리기'.
  창 모양 = `DESIGN.md` 10절 '창' + 8-1: 모서리 20(`--r-xl`), 가림막 `--scrim` + 2px 흐림, 열기 = 14px 아래 97% 에서 360ms(`sheet`), 닫기 = 160ms(`ovShow` `ovHide` `ovOpen`, 닫히는 중 = 누름 통과, 움직임 줄이기 = 바로), Esc = 맨 위 창 닫기, 닫기 = ✕(32 투명 단추), 아래 단추 38(보조 = 회색 채움, 투명 `.ln`),
  사진 매칭 창 = 제목 앞 상태 표 `.kd`(빨강 수동 보정, 주황 관통 판정 확인, 종전 5px 머리 띠 + 머리 바탕 없앰) + 제목 아래 한 줄(`#pkHow` = MSG 또는 보정 값 그대로 + [?]), 규칙 = 몸 맨 위 안내 상자 `.dhow`(정보 색 + i 동그라미, 줄마다 하나), 카드 = 모서리 14 + 머리 오른쪽 상태 표 `.pv`(ok 초록, no 회색 남색, un 회색, wn 주황),
  후보 칸 = 고르면 accent-weak + 테두리 + 사진 위 체크 동그라미, '매칭 없음' 칸 = 점선. 판정 설정 줄 = 카드, 숫자 칸 = 38 입력 칸(바뀜 호박, 초점 초록). 창이 열려 있으면 알림 = 오른쪽 위(창 [확인] 을 가리지 않게).
  시험 = `test_waferstack_final.mjs`(창 모양, 카드 상태 표, 띠 되돌리기, 창 되돌리기, ✕, Esc, 틀린 칸) 통과, `test_no_middle_dot.py` 통과.
- 12-11 둘째: 소유자 질문 4개 답(10절 '12-11 둘째 정함') + 새 질문(고르지 않은 기준 사진) 답 → 시안 고침: `classify` = 자동 보정은 기본 값 300 µm 안 보정 초점 F 만(Die 전체 보정 초점 G 는 기준을 넘어도 far = 수동 보정 필요 + 추천),
  few 에 G(매칭 2개 이상) 근처 후보 더함(`Q`, `qIn`, `qDist`), judge 에서 보정 값 없는 Q = 수동 보정 전 후보(c, bd 없음, `stK` = 'f'). 화면 = 두 띠 `#stripFix`(빨강, [수동 보정]) `#stripJc`(주황, [관통 판정 확인]), 보정 띠 첫 말, 오른쪽 칸 칩, 지도 빨강 점선 원, 사진 매칭 창 두 모양(`.dlg2.fix`, `.dlg2.jc`, 기본 값 안, 밖 표 `.io`, 거리 막대 `.dbar`),
  수동 보정 = 2개 이상 골라야 [확인](0, 1개 = 잠김, 1개 경고 창 없앰), 고르지 않은 기준 사진 = 보정 값으로 판정, 두 곳 1 대 1 = [매칭 1개 더 고르기]만(더 고를 것 없으면 [돌아가기]), 관통 판정 확인 고른 것 = `p.jpick`(따로 기억 `PICKS` 키 + '|jc', 수동 보정을 다시 하면 버림), 이 쪽 선택으로 버린 매칭도 `DROP`.
  시험 기록 schema 3(9절). 시안 `selfTest` 세 Lot 통과, `test_waferstack_final.mjs` 고쳐 통과(1440, 1680, 1920), `test_no_middle_dot.py` 통과. 정리 문서 = 네 묶음(자동 보정, 수동 보정 필요, 관통 판정 확인 필요, 사람 할 일 없음) + 0절 답, 만든 말('모인 곳', '짝', '우연한 매칭', '기본 값 자리', '둘레') 없앰.
  가짜 자료에 '수동 보정 뒤 관통 판정 확인 필요' 예는 없음(글로만 설명).- 12-11: 소유자 질문 '판정 경계 = 사람이 사진 매칭?' 답(그렇다, 그 결함만, 보정 값 그대로, 2개 규칙 없음) → 소유자 지적 '자동 보정을 한 건지 못 한 건지 구분 안 됨' → 10절 계획, 이름, 색, 띠 정함.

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

- 12-11 열째(시험판 차례 3, 2 단계): 시안 2 단계 스크립트(세 칸, 두 띠, 사람이 정하는 창, 자세히 보기, 저장)를 `view.ts` 로 옮김. 가짜 자료와 판정 계산 자리 = 엔진(`ws_layer` 결함 줄, `_result` 판정, `ws_plan` 고를 때마다, `ws_apply`, `ws_judge`, `ws_photo` 사진, `ws_save` 저장, `ws_verdict`, `ws_lab_save`, `ws_lab_pack`). 설계, 줄 범위 = `WaferStack_시험판_2단계_이식.md`.
  시안과 다른 곳(작게): 사진 = 엔진에서 한 장씩 받아 오므로 캔버스에 먼저 '사진 읽는 중', 못 읽으면 '사진을 읽지 못함'(새 글). KLA 채널 = 자료에 있는 채널(시안 = 1 ~ 4). Slot 모름 = '없음'. 자료 없는 Layer 로 열지 않음(시안 = 모든 Layer 자료 있음). 사진 새 창, Status 저장 = 알림 '… 시험판 다음 차례에 옮깁니다.'(다음 단위).
  판정 설정 저장 창(답 4) = [← 폴더 고치기], 과정 1, '1 폴더 불러오기에서 고치기' 전에 바꾼 것이 있으면 물음, 중단 되살리기 창 = 탭을 처음 열 때. 엔진: `ws_keep(save=False)` 가 연 때 판정 결과도 줌. 앱 시험 2 단계 기본 흐름 통과, 엔진 시험 25개, 시안 시험, 중간점 시험 통과.

- 12-11 열한째(시험판 차례 3, 남은 창 시험): 앱 시험 가짜 Lot = `tests/waferstack_ui_lot.py`(Layer 넷: KLA 리뷰 RDL4 + Camtek 리뷰 PIDS3, RDL3, PIDS5, Wafer 2장, 사진 없는 KLA 결함 1개). Layer 매칭 셋 = 자동 보정 + 판정 경계 2개(관통 판정 확인), 보정 못 함 4장(두 곳 1 대 1, 2 대 2), 같은 결함 1개(관통 없음으로 정하기, 매칭 1개로 보정).
  `tools/test_waferstack_ui.mjs` 에 시안 시험과 같은 단추, 같은 글로 넣고 통과: 관통 판정 확인 창(주황, 창 모양 DESIGN.md), 두 곳 창, 매칭 1개로 보정, 오른쪽 칸 KLA 위치 줄과 관통 [?], 스택 새 창 말풍선 사진, 자세히 보기 새 창(KLA 열, PNG + CSV, 엑셀, zip = 로컬 결과 폴더), [저장 안 함], 중단 되살리기([불러오기], [버리기]), 저장한 판정 설정 불러옴.
  고친 것(view.ts): 새 창(스택, 자세히 보기)을 닫을 때 글꼴 받기가 끊겨 화면 오류 'A network error occurred.' → 끊김은 할 일 없음으로 받음. 다음 = Status 저장 HTML(이식 문서 5절 3).
- 12-11 열두째(시험판 차례 3, Status 저장 HTML): 시안처럼 남은 것 알림 → [그대로 저장] → 같은 화면 HTML(보기만) 하나 = 로컬 TB500 WaferStack 폴더(덮어쓰기 없음). 파일 = 앱 화면 코드(`frontend/src/wsf/status.ts` → 빌드 둘째 `dist/wsf-status.js`) + 엔진 판정 + 결함 줄 + 사진(관통, 사슬 맨 아래, 후보만, 시안 1442 규칙).
  파일을 열면 시안 Status 파일과 같게: 2 단계, 고치는 단추 숨김(`.wsf.ro`), 맨 위 'Status 파일 (보기만), {시각}', 글꼴 파일 없이 글꼴 순서만, 밖 요청 없음, 자세히 보기 저장 = 브라우저 다운로드. view.ts = `mount(host, io)`(엔진 연결을 밖에서 받음). 앱 시험에 넣고 통과(파일 안 사진 = 계산한 관통, 후보 목록과 같은지까지). 다음 = 사진 새 창.
- 12-11 열셋째(시험판 차례 3, 사진 새 창): 시안 '앱에서는 사진 새 창(KLA, Camtek 공통)이 원래 창 옆에 열립니다' = 앱 공통 창(`KlaPhotoWin` PopWin + PhotoView). 정해지지 않은 두 곳을 그림으로 물어 답 받음(소유자 12-11):
  오른쪽 칸 [⧉ 사진 새 창] ↑↓ = 'Layer 별 연결' 줄 차례(같은 결함이 Layer 를 지나는 모습, 결함 없는 줄도 '사진 없음' + 이유), Status 파일 = 앱과 같은 사진 새 창(파일 안 사진만). 자세히 보기 Enter, [⧉ 새 창] = 리스트 차례.
  Status 파일 화면 코드 = React + 앱 CSS 를 넣어 약 0.66 MB(+ 사진). 앱 시험에 넣고 통과. 차례 3 끝, 다음 = 차례 4 시험 기록 schema 3.
- 12-11 열넷째(시험판 차례 4, 시험 기록 schema 3): 화면이 시안 `labRecord` 그대로 기록을 만들고(view.ts, 화면이 쥔 시안 꼴 자료), 화면에 없는 값은 엔진이 더함(사진 없어 뺀 결함, 같은 Die 매칭 전부 all, 후보 Q, 원래 값 raw, 맵, Die 크기, 한 일 log).
  `읽는법.txt` = 시안 `LAB_GUIDE` 1 ~ 9절 그대로 + 10절 '앱에만 있는 값, 시안과 다른 곳'(좌표 기준 = 화면과 같은 KLA 기준, maps, pitch, raw, row = 읽은 차례, size 없음, pid 없음). 요약.csv 열 = 시안 45열, 결함.csv 더함.
  엔진 시험(시안과 같은 열과 읽는법인지 시안 파일과 대조, 조각 받기, 나쁜 요청) + 앱 시험(저장한 JSON 키 차례 = 시안, 화면 보정 초점 매칭 = 엔진 all 같은 값, 모음 zip) 통과. 다음 = 차례 5 전부 시험.
- 12-11 열다섯째(시험판 차례 5, 전부 시험): tests/test_waferstack.py 26개, tests/test_desktop_ipc.py, tests/test_no_middle_dot.py, tests/test_deploy_files.py, tools/test_waferstack_final.mjs, tools/test_waferstack_ui.mjs, tools/test_desktop_ui.mjs(맨 위 탭, Mini, 창 4개) 통과, dist 빌드 커밋됨.
  tools/test_desktop_ui.mjs 는 첫 번에 양식 만들기 '양식에 넣을 하위 레시피' 기다리기에서 한 번 멈춤(시험 주석에 적힌 12-03 부터 있던 흔들림, Wafer Stack 과 관계없음), 다시 돌려 통과.
  화면 사진 = 앱 시험 `PARA_WS_SHOTS=폴더` 가 1440 x 900, 1680 x 1000, 1920 x 1080 세 크기로 `{폭}_{이름}.png`(보이는 부분, 시안 시험과 같은 꼴). 시안 사진과 나란히 본 결과: 칸 배치, 띠, 창 모양, 글 = 같음(다른 것은 가짜 Lot 이 달라서 생긴 글과 수).
  다른 곳 하나 = 1440 폭에서 맨 위 머리 줄 [← 폴더 고치기] 가 다음 줄로 내려감(앱 화면 틀 여백이 시안 페이지보다 한쪽 8 px 넓어 줄이 16 px 좁음, 시안은 20 px 남아 한 줄). 1680, 1920 은 한 줄. 고칠지 소유자에게 물음(고치지 않음).
- 12-11 열여섯째(소유자 "한줄에 들어가도록해", "작업 끝나면 시험판 .zip 줘"): 2 단계 머리 줄 = 늘 한 줄(앱만, `wsf.css` `.wsf[data-step="2"] .fbar` 줄바꿈 없음, 칸 사이 14 → 10 px, 더 좁으면 쓴 폴더 단추만 … 로 줄고 전체 글은 마우스 title).
  앱 시험 = 1440 에서 한 줄 + 쓴 폴더 단추 안 잘림, 1200 에서 한 줄 + 단추 … . 시험 전부 다시 통과(tools/test_desktop_ui.mjs 이번엔 한 번에 통과). 시험판 zip = 11절 차례 6 방법(워크플로 v14.yml 을 이 브랜치로 수동 실행).

- 12-11 열일곱째(소유자 시험판 피드백 9가지, "다시 시험판 .zip 만들어"): 화면 `view.ts`, `photo.tsx`, `wsf.css`, `klawafermap.css` 끝, 엔진 `desktop_tb500.py`, `desktop_waferstack.py`.
  ① 관통 사슬 맨 아래 Layer 결함도 관통 색(사슬 첫 연결이 관통일 때만, 수는 그대로 = 관통 수에는 위 Layer 만). ② 주황 띠 줄마다 [모두 첫 번째 사진으로] = 창 없이 기준 사진마다 첫 번째(가까운 순) 사진으로 관통 판정 확인(`ws_apply` jc).
  ③ 관통 판정 확인 창 기준 사진 5개만 보이고 나머지는 [나머지 기준 사진 n개 펼치기 ▾](수동 보정 창은 그대로). ④ 사진 매칭 창 = 사진을 모두 받아 작은 그림(JPEG)으로 만든 뒤 엶(0.15초 넘으면 '사진 받는 중' 진행 창 + [■ 멈춤]), 창 안 사진 = 그 작은 그림.
  ⑤ 자세히 보기 사진 정보 [⧉ 새 창] 없앰, 사진이나 사진 파일 이름 두 번 누르기 = 사진 새 창(오른쪽 칸 [⧉ 사진 새 창]은 그대로). ⑥ 사진 새 창 = 관통 양상(사슬 Layer 2개 이상)이면 Layer 별 사진을 아래 Layer 부터 이어서 한 화면(칸 = Layer #번호, Die, 아래와 이은 판정, 지금 결함 초록 테두리), [한 장씩] = 공통 창(확대, 크기 측정), Status 파일도 같음.
  ⑦ 오른쪽 칸, 자세히 보기 위치 = Die, Camtek 기준, KLA 기준 이름 칸 폭을 맞춰 값 시작 자리 같음(`.pgr` 격자). ⑧ 1 단계 아래 'TB500 조회' 칸: Lot 폴더 이름 '번호. Lot (S/M)'(예 `49. TB500.INT052 (KXM)`)을 알아보고 Conder Scan 밖이어도 조회(위 폴더 이름도 봄),
  모르면 Lot 이름 입력 칸([조회], S/M 없으면 Conder Scan 에서 Lot 폴더를 찾아 S/M), Layer 마다 TB500 스캔(최근 순)과 호기 고르기(스캔한 호기 전부) + ＋ 직접 넣기, Wafer 에 스캔이 없으면 그 Layer 가장 최근 스캔 호기로 채움(`ws_lot`, 사람이 넣은 Lot 이름 = 그 Lot 을 연 동안 + 중단 되살리기).
  ⑨ 1 단계 Slot 칸 = 그 Layer 에서 Wafer 가 가장 많은 호기는 기본 색, 다른 호기는 다른 색(호기 메뉴, 호기 단추에 색 견본). 앱 시험에 ①~⑨ 확인 넣음(③ 접기는 가짜 Lot 기준 사진이 2개라 '접기 없음'만), 시험 전부 통과, 시험판 zip 다시.
  `wsf.css` = 생성 파일이지만 앱에만 있는 층을 손으로 더함(위 `/* 앱만 */` 묶음과 끝 묶음) = `tools/wsf_css.mjs` 를 다시 돌리면 지워지니 다시 붙일 것.

- 12-16(소유자 시험판 2차 피드백 8가지 + "Kla도 마찬가지니까 yld100인거 맵파일 보고 진행하게끔 수정해", "구글드라이브에 있는 파일보고 검증하면 돼", "시험판 .zip 제공해"):
  ① 맨 위 줄 [⏻ 종료](`AppUpdate.tsx` `ExitButton`, 소유자 고름) = 창 '프로그램을 완전히 종료할까요?'(알림 영역 상주, 자동 분석 및 취합도 멈춤, 하던 작업은 저장 후 종료) [취소] [완전 종료]. 창 ✕ 는 그대로.
  ② KLA › Wafer Map 저장 뒤 Die 에 마우스를 대도 위치가 안 나오던 것 고침, 저장 경로 알림 = 따로 칸(`SavedNote`, 닫기), 아래 줄은 마우스 위치만.
  ③ 필터 Zone, Recipe, 리뷰 결과 숫자 뜻 = **조사만 하고 결과를 소유자에게 보고, 답 받고 진행**(소유자 "결과 보고하고 피드백받고 진행해"). 구글 드라이브 실제 Slot 폴더 조사: 리뷰 결과, 장비 스캔 분류 = ManReClassify.ini [General] `코드=이름,…`(앱 고정 표 `DEFECT_DESC` 와 22, 23, 40, 88, 91, 92, 93 이름이 다름),
  Zone = Zones.ini [ALGName](Recipe 2 결함 = Recipe2-Zones.ini, 앱이 안 읽음, Zone 63 = 어느 파일에도 없음), Recipe = 한 레시피면 WaferInfo Name(지금도 '0 (x20)'), 여러 레시피면 RecipesInfo.ini [Recipe-N] Name(지금 '1', '2' 만). 제안 = 어디서나 '번호 (이름)', 이름 = 그 Slot 의 파일 먼저, 없으면 고정 표.
  ④ 리뷰PC 원문 = Camtek 사진 새 창 오른쪽 칸(펼치기, 기억 `cwm.pwRv`), 화면 안 [리뷰PC 원문 보기] = 새 창 대신 펼치기(Camtek Wafer Map, Defect 분류, `RvLines`).
  ⑤ 수동 보정 '둘 중 하나' 창 = 고른 사진 매칭 쌍을 모두 보여 줌(`.tgrp` `.tpair`). ⑥ 수동 보정 기준 사진 누르기, 또는 아무 사진 두 번 누르기 = 매칭 크게 보기 새 창(`photo.tsx` `MatchView`, view.ts `mwOpen`: 기준 사진 + 그 후보들 크게, ← → = 다른 기준 사진, 고르면 원래 창과 같이 바뀜). 후보 칸 한 번 누르기 = 고르기 그대로.
  ⑦ 수동 보정 창 주의 글(`PK_WARN` `.pkwarn`) '정확도를 높이려면 같은 결함이 맞는 매칭은 고르고, 같은 결함이 아닌 것은 '매칭 없음'을 골라 주세요(고르지 않음과 다름).'
  ⑧ **YLD 100(Camtek, KLA 리뷰)**: Layer 폴더의 맵 `{Wafer}.txt` 의 Die 가 모두 좋은 Bin(머리 BCEQU, 없으면 000) = YLD 100 = 결함 없음(사진 없음), 자료 없음과 다름. 1 단계 Slot 칸 연한 초록 + 범례 'YLD 100 (결함 없음)', 2 단계 글(지도 가운데, Layer 막대, 사진 새 창 이유),
  판정 = 아래 Layer 가 YLD 100 이면 위 결함은 '이 Layer 에서 처음'('판정 못 함, 아래 Layer 자료 없음' 아님). 나쁜 Bin 이 있는 맵만 있고 사진 없음 = 자료 없음 그대로. 엔진 `waferstack.py`(`map_read`, `_y100_maps`, `_add_y100`, `survey`, `_read`, `read_layer`, `analyze`), `desktop_waferstack.py`(1 단계 `ys`, Layer `y100`).
  실제 자료 모양(구글 드라이브, 저장소에 안 넣음): 리뷰 Layer 폴더 = 모든 Wafer 의 맵 `{Wafer}.txt` + Lot CSV(OAY YLD) + Wafer 폴더. Camtek = 결함 있는 Wafer 만 사진 폴더, KLA = 모든 Wafer 에 KLARF + .pass 폴더(YLD 100 = 결함 목록 빈 KLARF, 사진 없음). 맵에 YLD 줄은 없고 모두 BCEQU = CSV OAY YLD 100% 와 같음.
  검증(스크래치 폴더에 실제 이름, 맵, KLARF 로 다시 만들어 엔진 실행): TB500.INT055@6327 FS UBM Camtek 리뷰(맵 25, 사진 13) = YLD 100 18개 = CSV 100% 18개, 나쁜 Bin 7개(사진 폴더 있음, ★ SPLIT 아래 1개 포함)는 아님.
  TB500.INT055@6412 RDL4 KLA 재리뷰(실제 KLARF 셋) = 7083, 7089(빈 KLARF, 맵 모두 000) YLD 100 + Slot 13, 7, 7073(결함 2)은 아님. 두 Layer 를 같이 판정 = 7089(아래 RDL4 YLD 100)의 FS UBM 결함 = 이 Layer 에서 처음. 이 검증으로 KLA 1 단계(survey)도 고침 = KLARF 있고 사진 없고 맵이 모두 좋은 Bin = YLD 100.
  한계: 맵만 있는 Wafer(KLARF 없음) = Slot 모름(25칸에 안 나옴, 실제 KLA 자료에는 없음), Camtek 만인 Lot 의 YLD 100 Wafer Slot 차례 = 맵 파일 생긴 시각, 모든 Wafer 가 YLD 100 이라 맵만 있는 폴더 = Camtek 리뷰로 봄.
  시험: tests/test_waferstack.py 27개(`test_camtek_review_yld100`, KLA YLD 100), 앱 시험 가짜 Lot 에 PIDS5 YLD 100 맵(`tests/waferstack_ui_lot.py`) + 1 단계, 2 단계 확인, 매칭 크게 보기 창, 둘 중 하나 쌍, KLA Wafer Map 저장 알림, Camtek 원문 펼치기(test_klamap_ui, test_desktop_ui) 통과. 시험판 zip 다시.

- 12-16 둘째(소유자 3번 답 "Zone 63은 scanarea.ini를 확인해봐", "이름 (숫자)으로 표기해", 그리고 "작업 마무리하고 다른 세션에서 이어서 할 수 있게 정리해"):
  확인(구글 드라이브 실제 Slot): Zone 번호 = Slot 의 `Zones` 폴더 `*.ini` [General] `ZoneID`(Scan Area = 63, Zones.ini [ALGName] 에는 0 으로 적혀 있음), Recipe 2 이상 = `Recipe2-Zones` 폴더 + `Recipe2-Zones.ini`
  (같은 ZoneID 파일이 둘 = `PI_Opening.ini` Surface, `PI Opening.ini` Genesis V12 → Recipe2-Zones.ini 에 있는 이름), 여러 레시피 Slot 의 Surface.flt recipe = 1, 2(RecipesInfo.ini [Recipe-1] PI_Bubble, [Recipe-2] PI), 한 레시피 = 0(WaferInfo Name).
  구현(Camtek Wafer Map, Defect 분류 공통, rev6 HTML 함수를 고침 = `virtual:rev6core`): `withName` = **이름 (숫자)**(분류, Zone, Recipe, 판정 비트, 리뷰PC 정보 글 전부), `rvLoad(s,text,own)` = Zones, RecipeN-Zones 폴더 `*.ini` 를 읽어 `zoneMaps`(ZoneID → 이름, 알고리즘 = TypeName),
  `zoneOf(s,z,k)`(Recipe 2 이상 = 그 레시피 표), `zoneLbl(z,s,k)`, `rcpLbl(k,s)`(0 = WaferInfo 이름, 1 이상 = RecipesInfo 이름) = rcpName, rcp5 같이. 화면 `nn(c,이름)`(CamtekWaferMap.tsx) = 필터 칩, 범례, 머리 글, 정보 칸, 줄 title. 목록 칸은 숫자 그대로(좁음).
  Defect 분류 ① 읽기(`lightOf`) = RecipesInfo 의 레시피 수만큼 `Zones`, `RecipeN-Zones` 폴더를 나열해 `*.ini` 를 더함(Slot 1개에 나열 1 ~ 2번 더). 분류 이름 차례는 그대로(고정 표 `DEFECT_DESC` 먼저, 소유자 11-25 결정, 바꾸려면 `codeName`).
  실제 자료 확인(스크래치, 저장소에 안 넣음): 여러 레시피 Slot = 'PI_Bubble (1) / PI Opening (1) / Genesis V12' 13개, 'PI (2) / PI Opening (1)' 198개, `zoneLbl(63)` = 'Scan Area (63)'.
  시험: tests/test_recipe_count_filter.py(글 'PI (0)', 'Pad (2)'), tools/test_desktop_ui.mjs(범례 'Accept (0)') 고침, rev6 관련 Python 시험 전부, test_waferstack, test_no_middle_dot, test_desktop_ui 통과. 시험판 zip 은 만들지 않음(소유자가 말할 때).

- 12-16 셋째(새 세션, 소유자 "시험판 작업 이어서 진행해" → 새 시험판 zip 고름): 코드 바꾸지 않음. `claude/pensive-lovelace-auvaje` `09c4dde` 를 세션 브랜치 `ccr-95657e8e-ygnqub` 로 가져옴(fast-forward), 시험 전부 다시 통과(test_waferstack 27, test_desktop_ipc, test_no_middle_dot, test_waferstack_ui, test_waferstack_final, test_desktop_ui, test_klamap_ui, `npm run build` = dist 같음).
- 12-16 넷째(소유자 "리스트에도 이름 (숫자)로 보여주고 Slot 파일 이름 우선으로 해, -숫자로 인식하는거 같은데 확인해봐 보고부터해"): ① Camtek Wafer Map, Defect 분류 리스트의 '리뷰 결과', '장비 스캔 분류' 칸 = `nn(코드, 이름)`(종전 숫자만). ② rev6 `codeName` = Slot 의 ManReClassify.ini 이름 먼저 → DEFECT_DESC → null(`parseManRe` 는 빈 이름을 '' 로 둠, 종전 `#코드`). 실제 Slot 파일과 표가 다른 코드 = 22 Scratch, 23 Repassivation Defect, 40 Coplanarity Defect, 91 IC - Metal Defect, 92 IC - Passivation Defect, 93 IC - Other, 94 Other. 시험 `tests/test_defect_codes.py` `test_slot_file_name_first`.
  ③ **음수 코드(고치지 않음, 보고만)**: 실제 Surface.flt(VT_I2, 부호 있는 16비트로 바르게 읽음)의 reclassify 에 -9, -7, -31 이 있음. 리뷰를 끝낸 Slot 두 개에서 음수 Defect 수 = 리뷰 뒤 ScanLog.ini DefectsNum(11 = 11, 7 = 7, 리뷰 전 Scanlog.Org = 194, 123), 나머지 = 0(Accept), orgReclassify = 장비 분류(28, 29). 곧 음수 = 리뷰에서 결함으로 남긴 것, 이름 = 절댓값 코드(-9 = Over Sized Bump). 지금 화면 = '-9' 이름 없음, 9 와 다른 칩과 색, rev6 `#-9`, Wafer Stack(Camtek 리뷰만) cls = '-9'. 어떻게 보일지 소유자 답 기다림.
- 12-16 다섯째(소유자 "-는 리뷰 유무를 보여주는거니까 가 방향으로 해, 시험판 .zip"): 음수 = 이름 붙이고 부호 그대로(`Over Sized Bump (-9)`, 9 와 따로 셈). rev6 `codeName` = 절댓값 코드로 이름을 찾음(Slot 파일 → 표). Wafer Stack(Camtek Surface.flt 만) 엔진 `waferstack._cls_names`(Slot, 없으면 위 폴더 ManReClassify.ini → wafermap.DEFECT_CODES) + `cls_label` = 리뷰 결과 '이름 (코드)'(종전 코드만, 시험 `test_read_camtek_scan` 기대값도 'Irregular Bump (7)'). 시험 `tests/test_defect_codes.py`(음수, Wafer Stack 이름), 전부 통과(test_waferstack_ui 는 첫 번에 창 타이밍으로 한 번 실패, 다시 돌려 통과, test_desktop_ui 도 Color-Gray 칸에서 한 번 시간 넘김, 다시 돌려 통과). 시험판 zip 다시 = run 49754750087(`2549353`, 산출물 `AOI_Manager_v14.4.7_디자인시험판_1216_install`).
  시험판 zip = 워크플로 `v14.yml` 을 `ccr-95657e8e-ygnqub` 로 수동 실행(run 49730339225), 아티팩트 `AOI_Manager_v14.4.7_디자인시험판_1216_install`. 실제 자료로 볼 것(11절 차례 7)은 구글 드라이브 도구가 한 번에 파일 5개씩만 나열해 Lot 전체를 다시 만들기 어려움 = 소유자가 시험판으로 봄.

- 12-17 (Wafer Stack 및 Camtek/KLA Wafer Map 개편 중간 저장, 다른 세션 인수인계):
  Phase 1 완료: `param_manager/wafermap_profiles.py`(디바이스별 Wafer Map 환경 프로파일 분석, OneDrive `WaferMap환경/{device}.json` 저장 및 로컬 미러, 자동 매칭), `param_manager/klamap.py` 및 `param_manager/desktop_klamap.py`(SKIP_EXT 확장, KLARF station 추출, OCR 리뷰 매칭), `frontend/rev6core.mjs` 및 `frontend/public/defect/AOI_Contrast_Wizard_rev6.html`(맵 쉬프트 버그 B안 복원 계층, `(0,0)` 및 `>200mm` w2t 가드, 복원 안내, 스캔별 frame), `frontend/src/CamtekDefectClass.tsx`(음수 코드 `-` 보존), `frontend/src/camtekReview.ts` 및 `frontend/src/CamtekWaferMap.tsx`(Camtek 스캔/리뷰 일원화 방안 A, 사진 없는 불량 Bin Die 색칠 및 툴팁, 복원 안내), `frontend/src/KlaWaferMap.tsx`(station 배지).
  Phase 2 백엔드 완료: `param_manager/waferstack.py`(디바이스별 `kla_to_cam`, 불량 Bin 포함 맵 인식 `wafer map만 존재`, `merge_ocr_wafers` OCR Wafer ID 자동 통합, 사진 있는 Die의 `bad_bins` 제외, 반전 Layer `pitch_fallback`, `focus()` 3x3 가지치기, `analyze()` `skip_map_only` 건너뛰기 비교, 고속 `plan_preview()`), `param_manager/desktop_open.py`(`DesktopWaferStack.allows`), `param_manager/desktop_tb500.py`(`scans_of_lot` 1회 캐시 조회, 상태 비저장 `lookup_direct`/`history_for`/`report_by_id`), `param_manager/desktop_waferstack.py`(`dev_*`, `tb500_*`, `_step1` OCR 통합 및 호기 전달, `load` Layer 캐시 및 디바이스 프로파일 적용, `layer` 2.4MB 청크, `photo_bytes()`, `save()` 외 쓰기 `open()` 0개 유지), `param_manager/webserver.py`(`GET /api/ws/photo`), `param_manager/desktop_ipc.py`(`ws_dev_*`, `ws_tb500_*`, `skip_map_only`, `ws_photo_provider`), `tests/test_waferstack.py`(`wafer map만 존재` 스펙 반영).
  검증: `tests/test_waferstack.py`, `tests/test_tb500.py`, `tests/test_desktop_ipc.py`, `tests/test_klamap.py`, `tests/test_camtekmap.py`, `tests/test_defect_codes.py`, `tests/test_deploy_files.py`, `tests/test_no_middle_dot.py`(Python) 통과. `tests/test_wafer_map_basis.py`의 `test_dist_matches_public` 1건만 `frontend/dist` 미빌드(Phase 5에서 `npm run build` 예정)로 남아 있음.
  남은 작업: Phase 2 마무리(`frontend/src/desktop.ts` `fetchWsPhoto`), Phase 3(1단계 원래 디자인 유지 + `#devBtn`/`#wsDevDlg` 디바이스 설정 + 폴더 아래 `TB500 Review 조회` 결과/Lot History/Report 원본 디자인 그대로 배치 + `.tb5-proc` 넘침 수정 + 문구/범례 수정), Phase 4(2단계 원래 디자인 유지 + 다중 디바이스 `mkDie` + 사진 없는 불량 Bin 표시 + `skip_map_only` 토글 + 5개 UI 버그 수정 + 프런트엔드 렉 최적화), Phase 5(`npm ci && npx tsc --noEmit && npm run build` 및 `dist` 커밋 + 익명화 테스트 추가 + 전체 Python/Playwright 시험 + Drive 실데이터 임시공간 회귀 검증 + `v14.yml` 시험판 `.zip` 빌드 및 다운로드 링크 전달).

- 12-17 둘째 (Phase 2 마무리, 세션 브랜치 `ccr-d22a07c3-a3uugt` = `cc2bedb` 위): `frontend/src/desktop.ts` `fetchWsPhoto(layer, i, signal)` = `GET /api/ws/photo` 바이트 그대로 + 파일 이름(머리 `X-Para-Name`), 503(엔진 연결 전) = `ws_photo` IPC, 답 = `File`(이름 = 사진 zip 안 이름). `diagQuiet` 에 `ws_layer`, `ws_photo`.
  화면 사진 = `io.fetchWsPhoto`(`WaferStack.tsx` 가 넘김, Status 파일 = 넘기지 않아 파일 안 자료 그대로). 6병렬, AbortController 는 Phase 4.
  Phase 1 고침: `CamtekWaferMap.tsx` 가 `R6.retryRead` 를 불렀는데 `virtual:rev6core` 에 없음(화면 상태 `BUSY` 를 써서 뽑을 수 없음) = Slot 마다 오류, Camtek Wafer Map 이 아무것도 못 읽었음 → 바로 읽기(앱 읽기 = 엔진 HTTP, DOMException 이 아니라 rev6 다시 읽기는 원래 안 돌았음). `camtekReview.ts` `DEFECT_DESC` 타입(`npx tsc --noEmit` 0).
  시험: `tests/test_defect_fs.py` `test_ws_photo_route`(토큰 403, 엔진 전 503, 바이트, 이름 머리, 없음 404, 틀린 값 400), `tools/test_desktop_ui.mjs` Camtek Wafer Map 빈 화면 글(Phase 1 에서 '스캔 결과 또는 리뷰 결과 폴더를 고르세요' 로 바뀜). `npm run build`(dist 커밋).
  통과: test_waferstack, test_desktop_ipc, test_defect_fs, test_tb500, test_klamap, test_camtekmap, test_defect_codes, test_deploy_files, test_no_middle_dot, test_wafer_map_basis, test_waferstack_ui(두 번), test_desktop_ui, test_klamap_ui. 창 타이밍으로 한 번씩 실패한 것(test_waferstack_ui 수동 보정 창, test_desktop_ui 즉시 확인 알림)은 다시 돌려 통과.

- 12-17 셋째 (Phase 3 전 실제 자료 중간 점검, 소유자 "Drive 점검 먼저, 다른 AI 도 검증하게 status 상세하게"): 자세히 = **`docs/feature/WaferStack_Drive검증_status.md`**(접근 방법과 한계, 쓴 자료와 자리 채움, 숫자, 확인 안 한 것), 다시 돌리기 = `tools/waferstack_drive_check.py`. 엔진 고친 것 없음.
  Drive = 이 세션 MCP 도구로 읽기만, 나열 한 번 5 ~ 10개, 사진은 받으면 대화에 들어가 1장만 → Lot 하나의 RDL4 재리뷰(KLA), FS UBM(Camtek 리뷰) 두 Layer 의 맵, KLARF, CSV + 다른 Lot 의 Camtek 스캔 Slot 하나(프로파일 파일 4개)만.
  결과: 맵 25, 25, FS UBM `y100` 18 = CSV YLD 100% 18, 맵 불량 Bin Die 46 / 46, 11 / 11 모두 사진 Die(남은 bad_bins 0), 두 Layer `analyze` = 위 결함 13개 모두 관통 없음, `inspect_scan_folder` 세 갈래 모두 30 Die.
  발견(고치지 않음): 리뷰 `.txt` 분석 pitch = XDIES(Die 크기, 107.9 µm 작음), klaToCam 0, `TB500` 이름으로 저장하면 내장 TB500 을 덮음(Phase 3 설정창에서 정할 것), 반전 Layer 에 다른 pitch 가 없으면 Die 안 x 107.9 µm 어긋남(TB500 이 아닌 디바이스 + 프로파일 없음 + 다른 Layer 모두 Camtek 리뷰일 때).

- 12-17 넷째 (Phase 3 = 1단계 화면, 디바이스 설정창, TB500 조회 결과 원본 디자인): `frontend/src/tb500Parts.tsx` = `Tb500.tsx` 의 `Results`, `HistoryView`, `ReportView`(타입, 도우미 포함)를 글자 그대로 옮김, `Tb500.tsx` 는 import 만(화면 같음).
  1단계 폴더 목록 아래 = `<slot name="tb500">`(`view.ts` `render()`), 빛 DOM `#wsTb5Slot.tb5` 에 `WsTb500`(`WaferStack.tsx`): Lot 마다 `ws_tb500_lookup` → 원본 `Results`(폴더 열기, Lot History = `ws_tb500_history`, Report = `ws_tb500_report`, 창 = `dialog.tb5-win`), [OneDrive 에서 최신 캐시 받기] = 이벤트 `ws:tb500cache` → 1단계 `cacheBtn`, 캐시를 받으면 다시 조회(`io.tb5(…, true)`).
  [⚙ Wafer Map 환경 설정](`#devBtn`, Status 파일 = 숨김) → `#wsDevDlg`(`DESIGN.md` 창 규칙: 모서리 20, 흐린 가림막, 열기 360 ms, Esc): 저장된 디바이스 표(지금 씀 (자동), Lot 이름에 맞음, [이것 쓰기] = `ws_dev_select`, [Lot 이름으로 자동], [지우기] 두 번 누름 = `ws_dev_delete`, 내장은 못 지움), 스캔 폴더 고르기 → `ws_dev_inspect` → Die 배치 미리보기(SVG) + 디바이스 이름 칸 → [저장] = `ws_dev_save`.
  발견 (c) = 이름이 `TB500` 이면 '저장하면 내장 TB500 대신 이것을 모든 TB500 Lot 에 씀' 경고만(막지 않음, 소유자 정할 것), 리뷰 `.txt` 폴더 = 'XDIES, YDIES 는 Die 크기' 경고.
  글: `YLD 100` 모두 → `wafer map만 존재`(초록 칸, 1단계, 2단계 글과 그림), 범례 = 두 묶음(Wafer: 스캔 결과, 리뷰 결과, wafer map만 존재, wafer map 없음 | 폴더: 쓰는 폴더, 다른 후보). `.tb5 .tb5-proc` 폭 100 px → 최소 100 px(공정 번호 넘침).
  시험: `tools/test_waferstack_ui.mjs`(글 바꿈, 범례 두 묶음, ②-3 TB500 결과 표 + Lot History 창, ②-4 설정창 내장 TB500 + Esc, 스크린샷 `1c_tb500`, `1d_dev`). `npx tsc --noEmit` 0, `npm run build`(dist 커밋).
  통과: test_no_middle_dot, test_waferstack, test_desktop_ipc, test_tb500, test_wafer_map_basis, test_deploy_files, test_waferstack_ui, test_desktop_ui, test_klamap_ui. 창 타이밍으로 한 번씩 실패한 것(test_waferstack_ui 스크린샷 차례, test_desktop_ui TimeoutError)은 다시 돌려 통과.

- 12-18 (소유자 "디바이스 설정 값 저장은 최초 1회만, 다시 덮어씌워 새로 저장 가능하게", "다른 AI 가 보게 push"): `wafermap_profiles.ProfileStore.save_profile(data, overwrite=False)` = 같은 디바이스 이름(대소문자 무시, 내장 TB500 포함)이 있으면 저장하지 않고 `{ok: False, exists}`, `overwrite=True` 일 때만 바꿈. `ws_dev_save` 에 `overwrite`(`desktop_ipc` 허용 값), 어댑터는 이미 있으면 아무것도 안 바꾸고 목록만 돌려줌.
  설정창(`WaferStack.tsx` `WsDevDlg`): 이름이 목록에 있으면 단추 [저장] → [덮어쓰기] + 안내 줄(저장 위치, 저장 시각, 내장 TB500 이면 '내장 값 대신 모든 TB500 Lot 에'), 종전 TB500 경고 줄은 이것으로 바뀜. 다른 PC 가 막 저장해 목록이 옛것이면 엔진이 거절 → 목록 새로 받아 [덮어쓰기] 로 바뀜. 발견 (c) 끝.
  발견 (e) 소유자 질문 "항상 그만큼 어긋나냐" = 아니오, status 문서 5절 (e) 에 경우와 크기 적음(그 경우에만 그 Layer 결함 모두 같은 양). 고치지 않음.
  시험: `tests/test_waferstack.py` `ProfileSaveTest`(처음 저장, 묻지 않고 안 바뀜, 덮어쓰기, 내장 TB500 같은 규칙). 통과: test_waferstack, test_desktop_ipc, test_no_middle_dot, test_deploy_files, test_wafer_map_basis, test_waferstack_ui, `npx tsc --noEmit`, `npm run build`.
  push = `ccr-d22a07c3-a3uugt` + `ccr-95657e8e-ygnqub`(같은 커밋, 빨리 감기).
- 12-18 둘째 (소유자 "경고 띄우고 디바이스 설정하게해, 진행 상황 저장해서 push"): 발견 (e) 경고. 엔진 `waferstack._mirror` 가 실제 pitch(이 Layer `pitch`, 다른 Layer 또는 디바이스 설정 `pitch_fallback`) 없이 반전하면 Layer 에 `flip_guess`, 어댑터 결과 Layer `flipGuess`.
  화면 `wsf/markup.ts` `#pitchBan`(`.ban`, `#cfgBan` 아래) + `view.ts` `renderPitchBan`(buildLot 에서): '디바이스 설정 필요', 그 Layer 이름, 어긋날 수 있다는 글, [⚙ Wafer Map 환경 설정](`io.devOpen`) [다시 읽기](`askKeep` → `readStack(usedUnits())`, 프로파일이 바뀌면 Layer 캐시 키 `pkey`, `fb` 가 달라 새로 읽음). 반전 값은 그대로(경고만).
  시험: `test_waferstack.py` `test_flip`(KLA = 경고 없음, Camtek 리뷰 pitch 없음 = `flip_guess` + 맵 Die 크기로 반전, `pitch_fallback` 있음 = 경고 없음), `test_waferstack_ui.mjs`(시험 자료 = 실제 pitch 있음 = `#pitchBan` 숨김). 경고가 뜨는 화면은 시험 자료가 없어 눌러 보지 않음.
  통과: test_waferstack, test_desktop_ipc, test_no_middle_dot, test_deploy_files, test_waferstack_ui, `npx tsc --noEmit`, `npm run build`.
- 12-18 셋째 (Phase 4, 브랜치 `ccr-fd0f48ce-xpxny2` = `ccr-95657e8e-ygnqub` 에서 빨리 감기): 2단계 디자인 그대로, 아래만 고침.
  버그 5개: 1 `.wsf.ro [data-jc1]` 숨김(`wsf.css`). 2 `paintStack` 마디 고리 = `lines()` 가 남긴 색, 흐림 위에 그려 빨강, 흐림 = 고리 전에 `nodes()` 가 관통 색, 흐림 다시 정함.
  3 2단계 첫 화면 회색 판, `#waferBadge` 빈 칸 = 시험 자료로는 다시 나지 않음. `setWafer` 를 `show(2)` 보다 먼저(판 그림, 배지 먼저, refresh 가 막혀도 빈 판 아님, 앱 읽기와 Status 둘 다). 원인 확인 못 함.
  4 [자세히 보기], 스택 [⧉ 새 창] = 창 이름이 늘 같아 닫히는 옛 창을 다시 잡고, 옛 창 `pagehide` 가 새 창을 닫음 → 창 이름에 번호(`popN`), `pagehide` 는 그 창일 때만 닫음. 5 Layer 별 연결 '여기만' → '있음'.
  다중 디바이스(`mkDie`): 이름, 지름, Die 크기 = 엔진 `deviceProfile`(Lot 에 맞춘 Wafer Map 환경 설정, 없으면 TB500). Die 크기 차례 = 장비 값 Layer → 저장된 디바이스(`deviceHit`) → 다른 Layer → TB500. `WR`, `MM` = 지름에 따라, 맵 없을 때 채우는 원 = 지름 / 2 − 3 mm. Lot 줄 'Device 이름' = 그 디바이스.
  사진 없는 불량 Bin(엔진 `badBins`, 반전 Layer 는 엔진이 반전): Layer 마다 `bb` = Map(Die → Bin), 색 `--map-bad`(= `--grey-300`) 로 스택 판(`face`), Top view(`drawWafer`), 자세히 보기(`paintDv`) 에 Die 채움. 결함 없는 자리에 마우스 = 툴팁 'Die (X, Y), Bin 코드'(Top view, 자세히 보기).
  `#topStat` 끝에 '사진 없는 불량 Bin Die n', 범례 `#keyBb`(있을 때만), Layer 별 연결 = 결함 없는 Layer 인데 같은 Die 가 불량 Bin 이면 '불량 Bin 코드 (사진 없음)'.
  판정 설정 창 넷째 줄 = 체크 [wafer map만 존재 Layer 건너뛰어 비교](`CFL` `skip`, `ws_judge` `skip_map_only`, 엔진 `skipMapOnly` 를 화면이 읽음). 숫자 셋과 같이 바뀜 표시, 띠, [다시 계산], [↶ 되돌리기], 시험 기록 `cfg.skip`. 엔진 세션 값이라 Lot 마다 저장하지는 않음.
  렉: 그리기 = 스택(1), Top view(2) 따로(`kick(m)`, 스프링마다 `m`, 기울어진 Top view 는 스택 각도를 따라 같이), 탭이 숨으면 고리 쉼(`para:tab` 에서 다시). 사진 = 6장 같이(`PHN`) + Lot 을 바꾸면 `AbortController` 로 끊음, Blob URL 은 종전대로 놓음.
  Die 칸 경로 `DIEM` = Lot 마다 한 번(Top view, 자세히 보기가 그릴 때마다 만들던 것). 날아가는 판 캔버스 = 끝나면 0 × 0. 자세히 보기 = 고른 결함만 바뀌면 리스트를 다시 만들지 않음(`JV` = 판정 차례).
  안 한 것: `GRP_MAP`(grpOf 는 그릴 때 몇 번만 부름, 느린 곳 아님), `#dvTb` 가상 스크롤(위 고침으로 리스트를 다시 만드는 일이 Wafer, Layer, 거르기 바꿀 때만 남음, 키보드 이동과 얽혀 큼).
  시험: 가짜 Lot `tests/waferstack_ui_lot.py` PIDS5 W2 맵에 불량 Bin 011 Die 2개, `tools/test_waferstack_ui.mjs` = 불량 Bin 개수, 범례, Layer 별 연결 글 + 판정 설정 체크 켬 → 다시 계산 → 되돌리기. 툴팁은 눌러 보지 않음(사진으로만 봄).
  통과: `npx tsc --noEmit`, `npm run build`, test_no_middle_dot, test_waferstack, test_desktop_ipc, test_deploy_files, test_wafer_map_basis, test_waferstack_ui, test_desktop_ui.
- 12-18 넷째 (Phase 5, 같은 브랜치): 소유자 답 = 사진 없는 불량 Bin 은 맵 Bin 코드로만(흰 Die = 맵이 Good, 맵 없는 Layer 와 사진 없어 뺀 결함 자리는 원래대로 흰색이 맞음), **wafer map만 존재 Layer 는 지도 위에 글을 쓰지 않음**(소유자 "오류난 거 같잖아").
  고침: Top view 가운데 '{Layer} wafer map만 존재, 결함 없음 (맵 파일, 사진 없음)', 자세히 보기 가운데 '{Layer} wafer map만 존재, 결함 없음' 지움(`view.ts`). 머리 줄(`#topVen`), Layer 별 연결, 칸 글의 'wafer map만 존재' 는 그대로. '자료 없음', '건너뜀' 지도 글도 그대로.
  시험 더함: `tests/test_wafermap_profiles.py`(가짜 숫자, 가짜 이름 ABC: 이름 정리, DieLut, Wafer2Table 역변환, DieLocation 레코드, Lot 에 디바이스 맞추기(다른 이름, 이름 일부는 아님, 고른 것 먼저), 공유 쪽 새것이 이김, 지우기(내장 TB500 은 못 지움), pitch 0 거부).
  통과: `npm ci`, `npx tsc --noEmit`, `npm run build`, unittest discover 503개(건너뜀 1), 시험 파일 97개 하나씩 전부, test_waferstack_ui, test_desktop_ui, test_klamap_ui.
  Drive 실제 자료 회귀(status 문서 9절): 다시 받아 `tools/waferstack_drive_check.py` = 4절 숫자와 모두 같음, 발견 (e) 107.9 µm 도 같음, 앱 화면으로 열어 봄(Wafer 25, Layer 2, 결함 82, 관통 없음, 화면 오류 0, Lot 폴더 바이트 그대로). 받은 자료는 끝나고 지움.
  시험판 zip = `v14.yml` 을 이 브랜치로 실행(결과 링크는 소유자에게 보고).
- 12-18 다섯째 (같은 브랜치, 소유자 "Camtek wafer map 은 흑백 이미지만 있어도 디펙과 사진 정보가 보여야 함, wafer stack 에도 동일하게", 보고 뒤 "그렇게 고쳐서 진행해"):
  조사 = Camtek Wafer Map 은 바뀌지 않음(12-04 이후 `fileOf`, `geoHit`, `linkColor`, `cropCanvas` 변화 없음), 흑백만 Slot 도 Defect, Gray Crop 이 보임(가짜 Slot, Drive 실제 Slot). Wafer Stack 엔진은 처음부터 Color 사진만 찾아 Color 없는 결함을 '사진 없는 결함' 으로 뺐음.
  고침(엔진): `waferstack._cam_scan` = Color 없음 → `_grays`(rev6 `geoChoose`, `tfSize`, `tfPix`, `cgCropSize` 와 같은 계산: `ScanResultImageList.txt` 프레임 가운데 좌표 + `frameToChuckPlane.ini`, 레시피마다 프레임 크기, Gray 픽셀, `RecipesInfo.ini` ColorPixelSize) 프레임 안이면 사진 = 그 Gray 프레임 + `gray` = [px, py, W, H, cw, ch, gp, Defect 박스 µm 가로, 세로](`surface_rows` 가 BoxWidth, BoxHeight 도 읽음). Color, Gray 둘 다 없을 때만 뺌. 관통 판정, 수동 보정 매칭 = 다른 사진 결함과 같음. `colorgray.choose_frame(size=)`, 어댑터 `ws_layer` 줄 끝에 `gray`.
  고침(화면 `view.ts`): `grayCrop` = 사진을 받을 때 Camtek Wafer Map `cropCanvas` 와 같은 그림(Color 시야만큼 잘라 1380 × 1036, 흑백, Defect 박스 = rev6 `cgDefBox` 를 `virtual:rev6core` 에서, `vite.status.config.ts` 에도 플러그인) → 자세히 보기, 사진 새 창, 사진 매칭 창, 엑셀, 사진 zip, Status 파일(자른 그림을 넣어 둠) 모두 Gray Crop. 글 = 자세히 보기 사진 'Gray Crop (Defect 박스), Color 사진 없음, Gray 프레임 {이름}', 리스트 사진 칸 'G', 사진 새 창 머리 끝 ', Gray Crop (Defect 박스), Color 사진 없음'.
  같이 고침: 사진 새 창이 Camtek 스캔 결함 사진 이름을 `Surface.flt` 로 보고 '사진 없음' 칸을 그리던 것(이름 = 사진 이름, 코드로 확인, 시험 Lot 은 Camtek 리뷰라 못 잡았음).
  안 한 것(shortcut, 주석): 장비 프레임 기록(s_FrameData), 좌표 기준 고르기(`colorgray.COORD_MODES`)는 안 봄, 실제 Slot = 그대로 맞음.
  시험 = `tests/test_waferstack.py` `test_read_camtek_scan_gray_only`(가짜). 통과 = `npx tsc --noEmit`, `npm run build`, unittest discover 504(건너뜀 1), 시험 파일 하나씩 전부, test_waferstack_ui, test_klamap_ui, test_desktop_ui. Drive 실제 Slot(status 문서 10절) = 흑백만으로 결함 5개 모두 남음(전 = 5개 모두 뺌), 실제 프레임 1장으로 앱 화면 = Defect 박스가 프레임 안 이상한 bump 위. 받은 자료는 끝나고 지움.

## 6. 다른 세션에서 이어서 하기 (이 글을 새 세션 첫 메시지로, 12-18 다섯째 고침)

```
Para 저장소에서 진행하던 Wafer Stack 및 Camtek/KLA Wafer Map 개편 작업을 이어서 해 줘. Phase 1 ~ 5 와 시험판 .zip 은 끝났고, 다음은 내가 시험판을 써 보고 주는 피드백이야. 고칠 때마다 나한테 보고해.

브랜치: 가장 새로운 작업 = `ccr-fd0f48ce-xpxny2`(12-18 다섯째, Camtek 스캔 흑백만 결함). `ccr-95657e8e-ygnqub` 도 같은 커밋이면 그것, 아니면 `ccr-fd0f48ce-xpxny2`.
  받기 = `git fetch origin ccr-fd0f48ce-xpxny2 && git checkout -B <이 세션 작업 브랜치> origin/ccr-fd0f48ce-xpxny2`, 그다음 `cd frontend && npm ci`.
  push = 이 세션 작업 브랜치 + `ccr-95657e8e-ygnqub`(소유자 12-18 "다른 AI 가 수정 내용을 보게 push", 빨리 감기만, 강제 push 금지).
먼저 읽을 것: `CLAUDE.md` 맨 위 v14 절, `DESIGN.md`, `docs/feature/WaferStack_최종시안.md` 5절 맨 아래(12-17 ~ 12-18 다섯째), `docs/feature/WaferStack_Drive검증_status.md`.

[끝난 것 (커밋, push 완료)]
- Phase 1 (`cc2bedb`): `param_manager/wafermap_profiles.py`(디바이스 프로파일: 내장 TB500 + 저장한 것, 같은 이름이면 저장한 것이 이김), `param_manager/klamap.py`, `param_manager/desktop_klamap.py`, `frontend/rev6core.mjs`, rev6 HTML, `CamtekDefectClass.tsx`, `camtekReview.ts`, `CamtekWaferMap.tsx`, `KlaWaferMap.tsx`
- Phase 2 (`cc2bedb` 백엔드, `c86cb2c` 마무리): `waferstack.py`, `desktop_waferstack.py`, `desktop_tb500.py`, `desktop_open.py`, `webserver.py` `GET /api/ws/photo`, `desktop_ipc.py`(`ws_dev_list`, `ws_dev_inspect`, `ws_dev_save`, `ws_dev_delete`, `ws_dev_select`, `ws_tb500_lookup`, `ws_tb500_history`, `ws_tb500_report`, 판정 설정 `skip_map_only`), `desktop.ts` `fetchWsPhoto(layer, i, signal)`(HTTP 바이트, 503 = `ws_photo` IPC), Camtek Wafer Map 읽기 고침(`R6.retryRead` 없음)
- Drive 실데이터 중간 점검 (`bf94da4`): `docs/feature/WaferStack_Drive검증_status.md`(방법, 한계, 숫자, 확인 안 한 것, 발견 (a) ~ (e)), 다시 돌리기 `tools/waferstack_drive_check.py`. 엔진 안 고침.
- Phase 3 (`1ecdbee`, 5절 12-17 넷째): `frontend/src/tb500Parts.tsx`(TB500 결과 표, Lot History, Report 를 두 화면이 같이 씀), 1단계 폴더 목록 아래 TB500 조회 결과(`<slot name="tb500">`, `#wsTb5Slot`), [⚙ Wafer Map 환경 설정](`#devBtn` → `#wsDevDlg`), `YLD 100` → `wafer map만 존재`, 범례 두 묶음, `.tb5-proc` 넘침
- 디바이스 설정 저장 = 처음 한 번, 같은 이름은 [덮어쓰기](5절 12-18).
- 발견 (e) 경고 = 2단계 띠 '디바이스 설정 필요' + [⚙ Wafer Map 환경 설정] [다시 읽기](5절 12-18 둘째).
- Phase 4 (5절 12-18 셋째): 버그 5개, 다중 디바이스 `mkDie`, 사진 없는 불량 Bin 색칠과 툴팁, 판정 설정 [wafer map만 존재 Layer 건너뛰어 비교], 렉(그리기 나눔, 사진 6장 같이 + 끊기, Die 경로 한 번, 자세히 보기 리스트). 안 한 것 = `GRP_MAP`, `#dvTb` 가상 스크롤(이유 5절).
- Phase 5 (5절 12-18 넷째): wafer map만 존재 Layer 지도 위 글 없앰(소유자), `tests/test_wafermap_profiles.py`, 전체 시험, Drive 실제 자료 회귀(status 문서 9절, 숫자 같음, 받은 자료 지움), 시험판 zip(`v14.yml`).
- 흑백만 결함 (5절 12-18 다섯째): Camtek 스캔 Color 사진 없는 결함 = Gray 프레임 안이면 남김(Gray Crop, Defect 박스, Camtek Wafer Map 과 같은 계산), 관통 판정, 수동 보정 매칭에 들어감, 둘 다 없을 때만 뺌. Drive 실제 Slot 확인(status 문서 10절), 시험판 zip.

[소유자가 정할 것 (12-17 넷째 보고에 적음, 아직 답 없음)]
- 발견 (a), (b), (d) = status 문서 5절(리뷰 `.txt` pitch = XDIES, 리뷰 경로 klaToCam 0, slotCount 폴더 차례).

[이어서 할 남은 작업]
1. 소유자가 시험판 zip 을 써 보고 주는 피드백을 고침(고칠 때마다 `npx tsc --noEmit`, `npm run build`, 고친 곳 시험, 5절 기록, push).
2. 소유자가 정할 것(위)에 답이 오면 그대로.
3. 시험판 zip 다시 만들 때: `gh workflow run` 은 이 환경에서 막힘 → `gh api -X POST repos/kimminkuy70-coder/Para/actions/workflows/v14.yml/dispatches -f ref=<작업 브랜치>`(`version_v14` 가 아니면 zip 이름 = `디자인시험판_월일`, Release 안 만듦) → `gh api "repos/kimminkuy70-coder/Para/actions/runs?branch=<작업 브랜치>"` 로 성공 확인 → artifact 링크 전달.
4. Drive 실제 자료로 다시 볼 때 = status 문서 6절, 9절(받기, 돌리기, 화면 열어 보기, 끝나면 지움).

[시험할 때 알아 둘 것]
- Python 시험 = `PYTHONPATH=vendor python3 tests/<이름>.py`. 화면 시험 = `PARA_TEST_NODE_MODULES=/opt/node-tools/node_modules CODEX_PRIMARY_RUNTIME_PYTHON=python3 node tools/<이름>.mjs`, Wafer Stack 화면 사진 = `PARA_WS_SHOTS=<폴더>`(1440 폭, 배율 2).
- 창 타이밍으로 한 번씩 실패함(test_waferstack_ui 수동 보정 창, 스크린샷 차례, test_desktop_ui TimeoutError, 즉시 확인 알림) → 다시 돌려 통과하면 됨.
- `tools/test_desktop_ui.mjs` 는 `docs/screenshots/*.png` 를 다시 씀 → 커밋 전에 `git checkout -- docs/screenshots`.
- 실제 Lot 이름처럼 보이는 `A2417K` 는 저장소의 가짜 시험 자료(`tests/waferstack_ui_lot.py` 등)라 써도 됨.

[절대 가드레일]
- 이 세션 작업 브랜치와 `ccr-95657e8e-ygnqub` 외 다른 브랜치(`main`, `version_v14`, `version_rev1` 등) 수정/push/병합 금지, `__version__` 변경 금지
- 실제 Drive 파일, 이미지, 실제 Lot/Wafer/S-M/고객 ID 절대 저장소 커밋 금지
- 화면, 문서, 주석, 커밋 메시지에 중간점(U+00B7) 금지, 화면 문구에 GitHub 표기 금지, `DESIGN.md` 토큰 준수
- `param_manager/desktop_waferstack.py`의 쓰기 `open()`은 `save()`의 2개(`'ab'`, `'xb'`)만 유지 (`test_adapter_writes_only_local` 준수)
- 장비/스캔/Conder/리뷰 폴더는 절대 읽기 전용 유지
```

## 7. 최종 시안 코드 지도 (`docs/design/WaferStack_최종시안.html`, 한 파일, 라이브러리 없음)

- CSS = A 그대로 + 끝에 최종 시안 층(`button.amb` 부터 `body.ro` 까지: 두 띠 `.strip.fix`(빨강) `.strip.jc`(주황), 보정 띠 `.tvs .stl`, 상태 칩 `.stc`, 탭 `.stab .ltab`, 사진 매칭 창 `.dlg2 .pkc .tile`, 판정 설정 `.cfr .hlp`, 시험 기록 `.labc .lrow`, 보기만 `body.ro`). A 의 `.pk`(Slot 메뉴), `.nm`(Layer 이름), `.chip`, `.dlg` 와 이름이 겹치지 않게 함.
- 예시 Lot = `SC`(주소 `?lot=2`, `?lot=3`, Status 파일 = 저장한 때 Lot), `LOTNAME`(A2417K, B1093M, C5502P). Lot 3 = Camtek 만(f2, f4 리뷰, f6 스캔, seed 5).
- 호기 = `TB`(가짜 TB500 조회, Conder 뿌리만) `autoTool` `TOOLSET` `toolOf` `toolSrc` `toolSum` `tn` `toolMenu` `setTool`, Slot = `slotOrder` `SLOTSRC`(Camtek 만), 반전 = `FLIP` `MIR` `mir`, 가짜 호기 어긋남 `XO`. Lot 2 = 폴더 f3(RDL3) 없음, `OFF` `MAPS` `KEEP` `BAD` 와 넣는 결함이 `SC` 마다 다름(`if(SC===1){…}else{…}`), seed = Lot 1 `20261211`, Lot 2 `3`(바꾸면 `selfTest` 로 확인).
- 스크립트 첫 줄 `PAGE0` = 처음 HTML(Status 저장이 씀).
- '1 폴더 불러오기' 절 = Layer `L`, 가짜 폴더 `ROOTS` `U0`(f1 ~ f8 번호 폴더, g1 재리뷰, g2 ★, g3 Skip, x1 근거 없음), 상태 `A` `USE` `TOUCH` `gone` `MEM`, `autoUse` `useOf` `checks` `info(k)` = {us, u, cov}.
- '2 Wafer Stack' 절 = `TB500`(Die 37.248 × 44.905 mm), 맵 Die 칸 `DIE`, 좌표 `K2C` `dieXY` `posHtml`, 가짜 결함 `TRUE`(`seeded(20261211)`, 바꾸면 `selfTest` 로 확인), `fmtD`(KLA, Cam 스캔, Cam 리뷰 줄), `layerOf`(사진 없는 결함 = `X` 로 빼고 `D` = 사진 있는 결함만, Q5).
  판정 = `CFG0` `FIX`(border = 판정 경계 150 µm) `CFG` `PEND` `MSG`, `PR`(호기 짝마다 `ws`, `many`) `grpOf` `pairOf` `pairsOf` `focusOf` `classify`(auto = 기본 값 300 µm 안 보정 초점 F 만, few, far = 수동 보정 필요, 후보 `Q`, Die 전체 보정 초점 `G`, map, none) `judge`(t, c, n, p, a, 보정 값 없음 = Q 가 c(수동 보정 전 후보, `stK` 'f'), 보정 값이 있으면 judge 밖 ~ border 안 = c `bd`) `pickPlan`(one, tie, none) `isMan`(few, far = 수동 보정으로 보정 값) `curCorr` `pstat`(auto, conf = 수동 보정, fix = 수동 보정 필요) `fixes` `jcs` `needs` `jpOf` `counts`(f, c) `reason` `qTitle`, `buildLot` `rejudge`(맨 아래 Layer 기준 + 보정 값 더하기 `CUM`) `trackW`(사슬 `{ls, idx, lk, same}`) `groupOf` `selfTest`.
- 스택, Top view, 움직임, 사진, 자세히 보기 = A 그대로(사슬, 점 색만 판정으로: `stOf` `ptPaths` `drawWafer` `drawSel`).
- '오른쪽 칸' 절 = `renderSide`(고른 결함 없음 = Wafer 요약 + [Layer | Layer 매칭] 탭 `sideTab`, 고름 = 위치, 판정, 사진, 관통 Layer 탭 + 사슬 목록).
- '판정 화면' 절 = 두 띠 `renderJudge`(`#stripFix` `#stripJc`), 보정 띠 `renderState`, 사진 매칭 창 두 모양 `openPick(p, opener, kind)`(kind = fix 수동 보정, jc 관통 판정 확인) `cardsOf`(fix = Q, jc = 판정 경계 `bd`) `candsOf`(기본 값 안, 밖 `out`) `cardHTML` `winPick`(fix = 이 창만, jc = 전에 정한 것 + 이 창) `applyPick`(이 PC 기억 `PICKS` `DONE`, 버린 매칭 `DROP`), 확인 창 `cfShow` `showTie`, 창 열기, 닫기 `ovShow` `ovHide` `ovOpen` + Esc, 판정 설정 `CFL` `figSvg` `openCfg` `recalc` `undoCfg` `applyCfg` `renderBan`(되돌리기 차례 `CFGH`), Status 저장 `statusSave`(파일 안 `window.__STATUS` → '처음' 절이 보기만으로 엶), 시험 기록 `LAB` `renderLab` `labRecord`(schema 3, `DEF_COLS` `MATCH_COLS`) `LAB_GUIDE`(읽는법.txt) `labSave` `labPack`(JSON + 요약.csv + 결함.csv + 읽는법.txt), 예시 Lot 고르기 `#lotPick`.


## 8. 예시 Lot 2 = 자동 보정 안 되는 경우 (12-10 둘째, 시안 막대 [Lot 2])

정한 표 = `WaferStack_자동보정.html` '자동 보정 안 되는 경우', `WaferStack_정할것.html` 4절. 가짜 자료로 경우마다 Layer 매칭 하나.

| Layer 매칭 | 경우 | 화면 | 사진 매칭 |
|---|---|---|---|
| RDL4 ↔ PIDS3 | 보정 못 함: 같은 결함 3개, 모두 Wafer 1장(기준 = Wafer 2장) | 수동 보정 필요 | 기준 사진 = 기본 값에서 300 µm 안, 2개 이상 고르면 수동 보정 |
| RDL3 | 폴더 없음 = Lot 전체에 자료 없음 | 건너뜀(PIDS3 ↔ PIDS5 로 이음) | - |
| PIDS3 ↔ PIDS5 | 기본 값과 많이 다름: 300 µm 안 매칭 없음, Die 전체 보정 초점(약 0.75 mm) = 2개, Wafer 2장 | 수동 보정 필요(추천 = 기본 값 밖) | 기준 사진 = Die 전체 보정 초점에서 300 µm 안 |
| PIDS5 ↔ RDL2 | 보정 못 함 + 고른 매칭이 두 곳, 같은 수(같은 결함 2 + 다른 결함끼리 같은 차이 2) | 수동 보정 필요 | 다 고르면 '고른 매칭이 두 곳' 창 = [매칭 1개 더 고르기] 또는 이 쪽 선택 |
| RDL2 ↔ PIDS7 | 자동 보정 + 판정 경계 2개(보정 뒤 약 90 µm, 둘 다 다른 결함) | 자동 보정 + 관통 판정 확인 필요 | 그 결함만, 2개 규칙 없음, 고르지 않음 = 매칭 없음 알림 |
| PIDS7 ↔ RDL1 | 같은 Die 에 같은 결함 없음 | 관통 없음 | - |
| RDL1 ↔ FS UBM | 보정 못 함: 같은 결함 1개 | 수동 보정 필요 | 기준 사진을 모두 정하면 1개 = [매칭 1개로 보정](점선 표), 0개 = [관통 없음으로 정하기](12-11 넷째) |
| PIDS3, PIDS5 | 위치 없음(사진 이름에 Die 안 숫자 없음) | 판정에서 뺌 | - |

예시 Lot 3(12-10 넷째, `?lot=3`) = Camtek 만: PIDS3 리뷰, PIDS5 리뷰(Slot 13 없음), PIDS7 스캔(Slot 20 없음) → Slot = 폴더 생성 차례, 빈칸 자리 맞춤, Layer 매칭 둘 다 자동 보정.

경우마다 화면, 원리 그림, 왜 사진 매칭인지 = `docs/design/WaferStack_자동보정안됨_정리.html`(12-10 넷째).

Lot 1 에 있는 경우 = 맵이 다름(PIDS7 ↔ RDL1, 호기 둘), 호기가 나뉨(RDL2 ↔ PIDS7 = AOI-21, AOI-16 따로), 기본 값과 많이 다름 + 기준 넘음 = 12-11 둘째부터 수동 보정 필요 + 추천(RDL2 ↔ PIDS7 두 줄, 종전 자동 보정),
보정 못 함 + 같은 결함이 아닌 매칭 1 + 기본 값 밖 후보 2(PIDS5 ↔ RDL2, Die 전체 보정 초점 11.4 mm = 다른 결함 2개가 마침 한 자리).

## 9. 시험 기록 schema 3 (12-10 둘째 schema 2, 12-11 둘째 schema 3, 앱에도 옮길 것)

- 내용 = 시안 `LAB_GUIDE`(결과지 zip 의 `읽는법.txt`)가 정본. 한 줄 요약:
  defects = 쓴 결함(사진 있음)만, excluded = 사진 없어 뺀 결함(Q5, 좌표와 원래 줄 번호 row), 결함마다 좌표 전부(적힌 값 `raw`, KLA, Cam, 한 자리 `one` = 맨 아래 Layer 기준) + 판정(st, 아래 결함, 거리 dd, 판정 경계 bd, 건너뛴 비교 gap, 사람이 고름, 사슬),
  Layer 마다 보정 값 누적 `cum`, Layer 매칭마다 같은 Die 매칭 전부 `all`, 보정 초점에 모인 매칭 `F.members`, 보정 값 `corr` `corrLen`,
  얼만큼 보정했나 `moved`(관통 매칭의 차이 크기 보정 전 = |d|, 보정 뒤 = |d - corr| 의 n, mean, med, p90, max), 사진 매칭 기준 사진과 후보 `cards`, 고른 것 `picks`, 버린 것 `drop`,
  Wafer 마다 수 `perWafer` `wstats`, 사슬 `chains`, 확인 필요 `needs`, 한 일 `log`.
  12-10 넷째 더함: 결함 `flip`(좌우 반전해 본 Layer, raw = 장비가 적은 값), Layer `tool`(요약) `tools`(Wafer 마다) `flip`, `cum` = Wafer 마다 배열, Layer 매칭 `loTool` `upTool` `wafers`(그 호기 짝 Wafer ID), `raw_eq` = 'Camtek'. zip = JSON + 요약.csv(열 추가: 보정 값 크기, 보정 전후 중앙값, 최대, 매칭 수) + 결함.csv + 읽는법.txt.
  12-11 둘째(schema 3): 결함 `ck`(c 의 종류: fix = 수동 보정 전 후보, jc = 관통 판정 확인 필요) `out`(기본 값 밖 후보), `wstat_cols` 에 f, Layer 매칭 `G`(Die 전체 보정 초점) `need{fix, jc}` `reason{fix, jc}` `cards{fix, jc}`(후보에 out) `jpicks`(관통 판정 확인에서 정한 것), `far` 없앰, `count` `perWafer` 에 f, `needs{fix, jc}`, 요약.csv 열 추가(수동 보정 전 후보, 관통 판정 확인 필요, 남음 둘, 관통 판정 확인 매칭 수, Die 전체 보정 초점 x, y, 결함 수).
- 앱 = ~~schema 1~~ → **schema 3 끝(12-11 열넷째)**: 화면 `view.ts` `labRecord`(시안 그대로) + 엔진이 더한 값(`desktop_waferstack.lab_save`) → `param_manager/desktop_waferstack_lab.py`(`GUIDE` = 시안 `LAB_GUIDE` + 10절 앱에만 있는 값, `CSV_COLS`, `DEF_COLS` 끝 raw, 모음 zip + 결함.csv). 앱에만 있는 값(`maps`, `pitch`, `raw_cols`, 원래 값 열) 그대로, `pid` 없음.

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

**확인 받을 것(제안)**: 단추 글 [사진으로 보정], [관통 판정 확인], 지도 점 모양(빨강 점선 원, 주황 원). → 12-11 둘째 답 = 제안대로, 단 빨강 띠 단추 = **[수동 보정]**.

**12-11 둘째 정함(소유자 답, 시안에 넣음)**
- 사람이 정하는 것 = 두 단계: ① 보정(자동 보정 또는 수동 보정 필요 → [수동 보정]) ② 관통 판정(자동, 판정 경계가 남으면 관통 판정 확인 필요 → [관통 판정 확인]). ②는 자동 보정 뒤에도 수동 보정 뒤에도. + 사람 할 일 없음(관통 없음, 맵이 다름, 위치 없음, 호기가 나뉨, 바로 아래 Layer 자료 없음).
- **기본 값과 많이 다름(Die 전체 보정 초점) = 늘 수동 보정 필요 + 추천**: 자동 보정 기준을 넘어도 자동 보정 안 함. 자동 보정 = 기본 값 300 µm 안 보정 초점만.
- **보정 못 함 = Die 전체 후보도(소유자 A)**: Die 전체에서 매칭 2개 이상인 보정 초점이 있으면 그 300 µm 안도 후보. 기본 값 안, 밖은 표시를 다르게('기본 값 안' 흰 표 / '기본 값 밖' 진한 표 + 점선 칸, 거리 글 '기본 값과' / '보정 초점과'). 어느 쪽을 골라도 고른 매칭으로 보정 값(확인 = 시안 `selfTest`: 기본 값 밖 2개만 = Die 전체 보정 초점 근처로 보정, 안 2 + 밖 1 = 많은 곳, 밖 1 = 매칭 없음).
- **수동 보정 = 2개 이상 골라야 [확인]**(소유자 A + "최소 2개"): 0, 1개 = 단추 잠김, 종전 1개 경고 창 없앰. 두 곳 1 대 1 = [매칭 1개 더 고르기]만.
- **고르지 않은 기준 사진 = 보정 값으로 판정**(소유자 A): 기본 값과 많이 다름은 기준 사진이 수십 개(Lot 1 = 32, 50)라 모두 고를 수 없음. '매칭 없음'을 직접 고른 것만 매칭 없음. 관통 판정 확인 창은 종전대로(고르지 않음 = 알림 뒤 매칭 없음).
- 지도 점: 수동 보정 전 후보 = 빨강 점선 원, 관통 판정 확인 필요 = 주황 원. 칩: 자동 보정(초록), 수동 보정(회색 남색, 사람이 정한 뒤), 수동 보정 필요(빨강) + 주황 '관통 판정 확인 n'.
- 정리 문서 = 네 묶음, 제목 '자동 보정, 수동 보정, 관통 판정 확인 정리'(파일 이름 그대로).
- 표의 '2개 규칙: 있음(1개 = 경고 창)' → 있음(2개 이상 골라야 [확인]). '기본 값과 많이 다름(모인 곳 기준 미달)' → 기본 값과 많이 다름(Die 전체 보정 초점, 기준과 관계없이).


**12-11 셋째(소유자 지시, 시안에 넣음, 모양 = 소유자 확인 기다림)**
- **판정 설정 되돌리기** = [다시 계산]한 설정을 그 전 설정으로 다시 계산. 여러 번 다시 계산했으면 마지막 것부터 하나씩(`CFGH`). 사람이 고른 사진 매칭(수동 보정, 관통 판정 확인)은 그대로라 되돌리면 그 전 결과와 같음.
  누르는 곳 = 다시 계산 뒤 머리 줄 아래 띠 [↶ 되돌리기](✕ = 띠만 닫기), 판정 설정 창 아래 [↶ 되돌리기](다시 계산 전 = 잠김). 저장만 하고 다시 계산 전 = 종전 [바꾸기 취소]. Status 파일 = 띠 없음(보기만).
- **사람이 정하는 창**([수동 보정], [관통 판정 확인] 사진 매칭 창, 확인 창, 판정 설정 창) = `DESIGN.md` 10절 '창'(모서리 20, sh-3, 안 여백 24, 제목 20/700, 아래 오른쪽 [보조] [주], 가림막 + 2px 흐림) + 8-1(열기 360ms, 닫기 160ms) + 12절(색 띠, 장식 선 쓰지 않음 → 머리 띠 색 대신 상태 표, 상태 = 바탕 + 글 + 점).
  12-11 둘째 '빨강 머리 띠, 주황 머리 띠'(10절 바꿀 곳 4) → 제목 앞 빨강, 주황 상태 표로 바꿈. 시안 A 의 창(도움말, 확인할 것)은 모서리와 열기 움직임만 같이 바뀜.

**12-11 넷째(소유자 ① 답, 시안에 넣음)**
- 수동 보정에서 2개를 못 고를 때(같은 결함 0 ~ 1개): 기준 사진을 **모두 정해야**(사진 또는 매칭 없음) 넘어감. 대충 건너뛰기를 막음.
  - 1개 = **[매칭 1개로 보정]**: 그 매칭 차이 = 보정 값(2개 이상 규칙의 예외). 정확한 보정이 아니라 **Top view 띠에 따로 표시**(점선 테두리 + '매칭 1개, 정확하지 않은 보정'), 오른쪽 칸 칩 = 점선 '수동 보정 (매칭 1개)'. 판정 경계 결함이 남으면 관통 판정 확인 필요로.
  - 0개 = **[관통 없음으로 정하기]**: 이 Layer 매칭 = 관통 없음(사람이 사진으로 정함), 후보 = 이 Layer 에서 처음.
  - 기준 사진을 다 정하기 전 = [확인] 잠김(종전 그대로). 두 곳 1개씩이고 더 고를 기준 사진이 없으면 [돌아가기] = 한쪽을 매칭 없음으로 → 남은 1개 = 매칭 1개로 보정.
- ② 기본 값 밖 후보 = 그림 페이지로 다시 물음(답 = 12-11 다섯째 A, 아래). 1개 보정이 생겨 '틀린 추천 사진 1개만 고르면 11.4 mm 보정'도 가능해짐 → 추천 A 에 '기본 값 밖 사진 1개만으로는 매칭 1개 보정 안 됨'을 넣음.

**12-11 다섯째(소유자 ② 답 = A, 시안에 넣음)**
- 기본 값 밖 후보는 그대로 둠. 사진 매칭 창 안내 상자에 그 보정 초점이 얼마나 약한지 보임: '기본 값 밖 = Die 전체에서 찾은 보정 초점(기본 값과 거리, **매칭 n개, Wafer m장**) 근처, 추천만. 기본 값 밖 사진 1개만으로는 매칭 1개로 보정 안 됨.'
- 기본 값 밖 사진 1개만 고르고 나머지 = 매칭 없음 → [확인] 잠김(같은 결함이 아닌 매칭 2개가 마침 한 자리에 모일 수 있음, Lot 1 PIDS5 ↔ RDL2 = 11.4 mm, Wafer 1장). 같은 결함 1개 더 고르기(2개 = 수동 보정), 또는 모두 매칭 없음(관통 없음).
- 기본 값 안 사진 1개 = 종전 그대로 [매칭 1개로 보정].
- ③(정리 문서 피드백 목록) = 판정 못 함 이유 글: 바로 아래 Layer 에 그 Wafer 자료가 없어 건너뛸 때, 사이 Layer 매칭에 보정 값이 없으면 판정하지 않고 '판정 못 함' + 이유('바로 아래 Layer 에 이 Wafer 자료 없음, 사이 Layer 매칭 PIDS5 ↔ RDL2 보정 값 없음 (그 Layer 매칭을 보정하면 판정)'). 소유자에게 따로 묻지 않음(정리 문서 피드백 목록에 있던 것, 글만 더함).

## 11. 시험판 계획 (12-11 다섯째, 시안 확정 뒤)

목표 = 최종 시안(`docs/design/WaferStack_최종시안.html`)을 앱 맨 위 탭 'Wafer Stack'(Mini 포함)으로 옮긴 시험판 zip. 시안에 있는 것 = 그대로(글, 모양, 동작), 다르게 하고 싶으면 먼저 그림으로 물음(0절 지킬 것).

**바탕**
- 앱 파일은 이 브랜치에 있는 마지막 시험판(`8dcb8bb`, #92 시험 기록 + #94 관통 한눈에 보기 + 디자인 2 차) 그대로. 기능 세션 브랜치 `claude/focused-heisenberg-s8f00a`(`251a4b4`, 12-09)는 그보다 옛것이라 쓰지 않음. 그쪽 기능 문서 4-1절 '디자인에 넘길 것'은 이 시안이 대신함.
- 지금 앱 파일: 엔진 `param_manager/waferstack.py`(판정 = `focus` `classify` `is_man` `q_dist` `judge` `pick_plan` `status` `chains` `analyze` `plan_preview`, 12-11 여섯째 시안대로), `desktop_waferstack.py`(`ws_add` `ws_drop` `ws_rescan` `ws_load` `ws_layer` `ws_judge` `ws_plan` `ws_apply` `ws_keep` `ws_recover` `ws_photo` `ws_save` `ws_stop` `ws_verdict`, 호기 = `desktop_tb500.layer_scans`), `desktop_waferstack_lab.py`(`ws_lab_save` `ws_lab_pack`, schema 1), 화면 `frontend/src/WaferStack.tsx`(껍데기) + `frontend/src/wsf/`(`view.ts` 시안 스크립트, `markup.ts`, `wsf.css` = `tools/wsf_css.mjs` 생성), 시험 `tests/test_waferstack.py` `tools/test_waferstack_ui.mjs`.

**옮길 것: 엔진(판정, 읽기)**
1. 자동 보정 = 기본 값 300 µm 안 보정 초점만. 지금 `far_cls` 는 Die 전체 보정 초점이 기준을 넘으면 자동 보정(`st='auto', far=True`) → 시안 = 늘 수동 보정 필요 + 추천(Die 전체 보정 초점 `G`). 보정 못 함에 `G`(매칭 2개 이상) 근처 후보도 더함, 후보마다 기본 값 안, 밖(`out`). 시안 = `classify` `qIn` `qDist`.
2. 판정: 보정 값 없는 후보 = 수동 보정 전 후보(c, 종류 fix), 판정 경계 = 관통 판정 확인 필요(c, 종류 jc). 고르지 않은 기준 사진 = 보정 값으로 판정, '매칭 없음'을 고른 것만 매칭 없음. 관통 판정 확인에서 고른 것 = 따로(`jpick`, 수동 보정을 다시 하면 버림). 시안 = `judge` `stK` `rejudge`.
3. 수동 보정: 2개 이상 = 지금 `pick_plan` 그대로, 1개 = 그 매칭 차이로 보정(상태 one, '수동 보정 (매칭 1개)'), 0개 = 관통 없음(사람이 정함), 기본 값 밖 사진 1개만 = 막음, 기준 사진을 다 정하기 전 = 막음(엔진도 검사). 시안 = `pickPlan` `pstat` `oneOut`.
4. 판정 못 함(`nj`): 3절 아래 ③ 규칙. 시안 = `rejudge` 앞부분.
5. 읽기: 사진 없는 결함 = 읽을 때 뺌(Q5, `excluded`), 호기 = Wafer 마다(TB500 조회 캐시, 같은 Wafer 두 번이면 최신, 사람이 고침, 모르면 폴더 하나 = 호기 하나), Layer 매칭 = 호기 짝마다, FS UBM = 좌우 반전해 봄(장비 값 `raw` 그대로 둠), Camtek 만 = Slot = 폴더 생성 차례, Conder Scan Lot 폴더 알아보기(스캔 결과 폴더와 구분). 시안 = `layerOf` `autoTool` `toolOf` `FLIP` `MIR` `slotOrder`.
6. 판정 설정 되돌리기 = 다시 계산 전 설정 차례(시안 `CFGH` `applyCfg` `undoCfg`), 되돌리면 그 전 결과와 같음(사람이 고른 사진 매칭 그대로).
7. ~~시험 기록 schema 3(9절): `desktop_waferstack_lab.py` 의 앱에만 있는 값(`maps`, `pitch`, `raw_cols`, 원래 값 열)은 그대로 두고 시안 `LAB_GUIDE` 값을 더함, `pid`(시안 정답)는 없음.~~(12-11 열넷째)

**옮길 것: 화면**
8. 3절 표(시험판이 시안 A 와 다른 곳) 전부 시안대로 + 3-2절 표 + 10절: 1 단계(폴더 끌어 넣기, Layer 줄 폴더 칩 하나, Slot 칸, 호기 ▾, 확인할 것), 2 단계 세 칸(Layer Stack, Top view, 정보 칸 [Layer | Layer 매칭] 탭), 두 띠, 보정 띠, 칩, 지도 점과 범례, 사진 매칭 창 두 모양, 판정 설정 창 + 띠 되돌리기, 확인 창, 자세히 보기 새 창(결함 표, ☑ 엑셀, 사진 zip, 💾), Status 저장 = 같은 HTML, 🧪 시험 기록 칸.
9. 옮기는 법 = 시안 마크업, 클래스, 글을 그대로(새로 짜지 않음). 12-11 아홉째 = React 로 다시 짜지 않고 시안 스크립트를 `frontend/src/wsf/view.ts` 로 옮김(Shadow DOM, 아래 CSS 대신 시안 CSS 전부를 `wsf.css` 로). CSS = 시안 끝 층(`button.amb` ~ `body.ro`)과 A 층 가운데 쓰는 것만 `waferstack.css` 로, 색 = `styles.css` 맨 위 토큰(앱에 같은 이름이 없으면 그 값 그대로 쓰고 기록), 창 = `DESIGN.md` 10절(앱 다른 창과 같음).
10. 시안에만 있는 것은 옮기지 않음: 시안 막대(Lot 1, 2, 3, `?lot=`), `selfTest`, 가짜 TB500 `TB`, 가짜 자료 `SPEC` `OFF` `XO`.

**차례 (한 단계씩 시험, 커밋, push)**
1. ~~엔진 판정(1 ~ 4, 6) + `tests/test_waferstack.py` 에 시안과 같은 매칭 목록을 넣어 같은 상태가 나오는지~~(12-11 여섯째 끝, 5절 기록. 시안 세 Lot 정답 = `tests/waferstack_draft_lots.json`, 시안을 고치면 `node tools/waferstack_draft_dump.mjs` 로 다시 뽑음). 답 4(판정 설정 저장, 중단 되살리기) 엔진 쪽도 끝(`ws_keep`, `ws_recover`).
2. ~~엔진 읽기(5) + 시험(가짜 폴더: 사진 없는 결함, 한 Layer 에 호기 둘, FS UBM, Camtek 만, Conder Scan Lot 폴더)~~(12-11 일곱째 끝, 5절 기록).
3. 화면 ~~1 단계~~(12-11 아홉째 끝) → ~~2 단계, 사람이 정하는 창, 자세히 보기 옮기기~~(12-11 열째, 남은 창 시험 = 이식 문서 5절) → ~~Status 저장~~(12-11 열두째) → ~~사진 새 창~~(12-11 열셋째, 차례 3 끝). 단계마다 `tools/test_waferstack_ui.mjs` 를 시안 시험 `tools/test_waferstack_final.mjs` 흐름(같은 단추, 같은 글 검사)에 맞춰 고침.
4. ~~시험 기록 schema 3 + 결과지 zip(`읽는법.txt` = 시안 `LAB_GUIDE`)~~(12-11 열넷째, 5절 기록).
5. ~~전부 시험~~(12-11 열다섯째, 5절 기록, 화면 사진 = 소유자 확인 중): `tests/test_waferstack.py`, `tools/test_waferstack_ui.mjs`, `tools/test_desktop_ui.mjs`(맨 위 탭, Mini), `tests/test_no_middle_dot.py`, `cd frontend && npm run build`(dist 커밋). 화면 사진 1440, 1680, 1920 을 시안 사진과 나란히 → 소유자 확인.
6. ~~시험판 zip~~(12-11 열여섯째, 소유자가 말함)(소유자가 말할 때만) = 워크플로 `v14.yml` 을 이 브랜치로 수동 실행(`gh api -X POST repos/kimminkuy70-coder/para/actions/workflows/v14.yml/dispatches -f ref=claude/pensive-lovelace-auvaje`). `version_v14` 가 아닌 브랜치라 zip 이름, 설정 > 정보 = '디자인시험판_월일', 판 번호 그대로(다른 사람 업데이트에 안 나옴), 릴리스 안 만듦. 받는 곳 = 그 실행의 아티팩트 `AOI_Manager_v14.x.y_디자인시험판_MMDD_install`.
6-2. ~~시험판 피드백 9가지~~(12-11 열일곱째, 5절 기록) + 시험판 zip 다시(차례 6 방법).
6-3. ~~시험판 2차 피드백 8가지 + KLA YLD 100~~(12-16, 5절 기록, 실제 자료 검증) + 시험판 zip 다시. 3번(필터 이름) = 소유자 답 기다림.
7. 실제 자료로 볼 것(정리 문서 '남은 한계' + 이 절): 호기를 모르는 Wafer 가 섞인 Layer, 기본 값 밖 후보가 실제로 맞는지, 자동 보정 기준(3개, Wafer 2장)과 판정 경계(50 ~ 150 µm)가 실제 Lot 에서 맞는지. 시험 기록 결과지로 모아 봄.

**물을 것 (시험판 시작 전, 추천 = 첫째)**
1. 작업 브랜치: 이 브랜치에서 이어서(추천, 시안과 앱이 한 곳) / 새 브랜치.
2. 판정을 누가: 엔진이 계속(추천, 지금 구조, 엔진 시험으로 확인) / 화면이 시안 코드 그대로(옮기기 쉽지만 엔진 시험이 없어짐).
3. 호기 자료: TB500 Review 조회가 쓰는 로컬 캐시(Camtek 배치분석 누적, KLA 색인)를 그대로 읽음(추천, 장비 접근 없음) / 사람이 고르기만.
4. 판정 설정 되돌리기 기억: 그 Lot 을 열어 둔 동안만(추천) / 이 PC 에 남김(다시 열어도 되돌리기).
5. 시험판 zip 만드는 때: 다 옮긴 뒤 한 번(추천) / 엔진 판정만 바꾼 중간 판 먼저.

**답(12-11, 소유자)**
1. 작업 브랜치 = 이 브랜치(첫 메시지에서 정해 줌).
2. 판정 = 엔진이 계속(추천).
3. 호기 = TB500 조회 로컬 캐시를 그대로 읽음(추천) + **TB500 조회처럼 캐시 업데이트 기능**(= TB500 조회의 [OneDrive 에서 최신 캐시 받기], `tb500_cache_update` 를 같이 씀). 단추 자리 = 시안에 없음 → 12-11 그림 A, B, C 로 물음, 답 = **C 머리 줄**(1 단계 머리 줄 '확인할 것' 과 '? 규칙' 사이, 늘 보임, `⟳ TB500 캐시 받기`, 받은 뒤 `ws_rescan`).
4. 되돌리기 차례 = Lot 을 열어 둔 동안만(추천). 더해서(소유자 지시):
   - **판정 설정은 사람이 저장하지 않으면 처음 설정으로 돌아감.** 지금 앱이 같은 Lot 을 열면 저절로 전 것을 불러오는 것(고른 사진 매칭 이 PC 기억, 12-09) 없앰.
   - 저장 범위 = ⚙ 판정 설정 숫자 3개 + 사람이 고른 사진 매칭(수동 보정, 관통 판정 확인). 저장 단위 = 그 Lot 만(다른 Lot = 처음 설정). 저장한 Lot 을 다시 열면 그것을 불러오고 알림 '저장한 판정 설정을 불러왔습니다'.
   - 묻는 때 = 바꾼 것이 있을 때 [← 폴더 고치기], 다른 Lot 폴더 넣기. 창 '판정 설정을 저장할까요?'(Lot, 바꾼 것: 숫자 전 → 후, 수동 보정 n개, 관통 판정 확인 n개, '저장 안 하면 다음에 처음 설정으로 엽니다.') [저장 안 함] [저장].
   - 갑자기 꺼짐 = 작업 중 판정 설정을 이 PC 에 계속 적어 둠(저장과 별개, [저장], [저장 안 함]을 고르면 지움). 다음 실행에 Wafer Stack 탭을 처음 열 때 창 '중단된 판정 설정이 있습니다'(Lot, 시각, 바꾼 것) [버리기] [불러오기]. 불러오기 = 그 Lot 을 같은 폴더로 다시 읽고 그 판정 설정으로. 프로그램 창을 닫는 것도 여기로(브라우저가 우리 창을 못 띄움).
   - Layer 마다 고른 폴더 기억(1 단계)은 그대로.
5. 시험판 zip = 다 옮긴 뒤 한 번(추천), 만드는 것은 소유자가 말할 때만.

