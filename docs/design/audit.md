# 디자인 감사 — DESIGN.md 토큰 밖 값

자동 생성 = `tools/design_audit.mjs` (2026-12-01 16:35 UTC · 커밋 8442b93 2026-12-01). 다시 만들기:

```bash
PARA_TEST_NODE_MODULES=/opt/node-tools/node_modules CODEX_PRIMARY_RUNTIME_PYTHON=python3 node tools/design_audit.mjs
```

시험 자료(`tests/desktop_browser_fixture.py`)로 진짜 로컬 서버를 띄워, 맨 위 탭 · 기능 탭 · 하위 탭(3단까지)과 Mini 창을 폭 1100 · 1280 · 1920(높이 1000)에서 열고
화면의 모든 보이는 요소(+ `::before` · `::after` · 자리표시 글, Defect 분석은 Shadow DOM 안까지)를 읽었다. 앱 코드는 바꾸지 않았다(누르기 · 읽기만).
자료가 있어야 보이는 화면(Batch Report 조사 결과 · Lot 창 · 찾기 2/4 ~ 4/4, TB500 조회 결과 · Lot History · Batch Report 창, Defect 분류 5-1 ~ 5-3, Defect Map Step 1 ~ 4, Wafer Map 목록 · 편집)은 시험 자료를 넣고 읽었다.
아직 안 여는 화면: KLA 자재 찾기 결과 · Commonality 조사 단계 · Recipe 수집 · 편집 단계 · 자동 분석 설정 창 등(그 화면에만 있는 값은 이 감사에 안 나온다).

## 기준 (DESIGN.md 머리말)

- 팔레트 32색: slate-900 `#263238` · slate-800 `#37474f` · slate-700 `#455a64` · slate-600 `#546e7a` · slate-500 `#607d8b` · slate-100 `#cfd8dc` · slate-50 `#eceff1` · emerald-800 `#0b5e46` · emerald-700 `#047857` · emerald-600 `#0d9668` · emerald-500 `#10b981` · emerald-200 `#a7e0cb` · emerald-100 `#d6f2e6` · emerald-50 `#eafaf3` · on-emerald `#04231a` · grey-900 `#1f2937` · grey-700 `#425872` · grey-600 `#5f6b7a` · grey-500 `#7a8798` · grey-400 `#94a3b8` · grey-300 `#cfd8e3` · grey-200 `#e6ebf0` · grey-100 `#eef2f4` · grey-50 `#f7f9fb` · white `#ffffff` · red-700 `#a33820` · red-600 `#c2410c` · red-50 `#fdecea` · amber-800 `#79471c` · amber-500 `#e0a526` · amber-50 `#fff4e7` · orange-500 `#e0704b` — 채널마다 ±1 은 같은 색으로 봄
- 덧칠 토큰(위반 아님): hover `rgba(38,50,56,.05)` · press `rgba(38,50,56,.10)` · scrim `rgba(31,41,55,.42)` · fill `rgba(55,71,79,.07)` · fill-hover `rgba(55,71,79,.12)` — 이 바탕색들에 투명도를 준 색은 모두 덧칠로 봄
- 글자 10단: display 28 · h2 20 · h3 16 · title 15 · body 14 · body-s 13 · caption 12 · caption-s 11 · kpi 30 · title-l 18 (px) — 글자로 그린 아이콘(글자 · 숫자 없는 1 ~ 2글자, 아이콘 칸 클래스)은 세지 않음(DESIGN.md 9절)
- 모서리: r-xs 4px · r-s 6px · r-m 10px · btn-l 12px · btn-s 8px · r-l 14px · r-xl 20px · r-full 999px · r-circle 50%. 0 = 모서리 없음(위반 아님)

## 세는 방법

- **글자색 · 글자 크기** = 글자가 직접 들어 있는 요소(+ 글 입력 칸 · select)만. SVG 글자는 `fill` 을 글자색으로 봄.
- **배경색** = 투명(alpha 0)이 아닌 것. **테두리색** = 선 굵기 > 0 이고 선 모양이 none · hidden 이 아닌 변만. 그래프(SVG) 도형의 칠은 배경색, 선은 테두리색으로 센다.
- **모서리** = 바탕 · 선 · 그림자 · 그림 · 넘침 자르기 · 입력 칸처럼 모서리가 보이는 상자만. 모서리 값이 여러 개면(`10px 10px 0 0`) 토큰 밖 값만 셈.
- 반투명 색은 `#rrggbbaa` 로 적는다. 바탕이 팔레트 색이면 "팔레트 색 반투명"(덧칠 토큰은 아니지만 팔레트 색에 투명도만 준 것)이라고 표시.
- **개수** = 그 폭에서 그 값을 가진 요소 수. **대표 선택자** = 많이 나온 요소 3개(태그.클래스 3단, id 를 만나면 거기서 멈춤, `[Defect 분류]` = 그 Defect 칸의 Shadow DOM 안).
- **가로 넘침** = `scrollWidth > clientWidth + 1`. 종류: 가로 스크롤(overflow auto · scroll — 일부러 만든 스크롤 칸일 수 있음) · 잘림(hidden, `…` 표시 여부) · 밖으로 넘침(visible — 옆으로 삐져나옴) · 페이지 가로 밀림(창 전체에 가로 스크롤).
- 마우스는 화면 왼쪽 아래 구석에 두고, 초점(focus)은 뺀 뒤 읽었다(쉬는 상태의 색). 크기가 1 × 1 px 이하인 요소(화면 읽기 전용 `.sr-only` 등)는 세지 않았다.
- `main` 밖(머리 막대 · 맨 위 탭 · 기능 탭 줄 · 토스트)은 화면마다 거의 같아서 판(전체 · Mini)마다 **0. 공통** 하나로 모았다(값마다 화면 중 가장 많은 수). 화면별 표는 `main` 안만.

## 제외 (DESIGN.md 1절 '그대로 두는 예외')

- Recipe 값 비교표: `.comparison-*` 안의 요소 전부(색 · 크기 · 모서리 · 넘침).
- 호기 색: `batchData.MACH_PAL` 의 16색과 같은 불투명 색(그래프 · 범례).
- Wafer Map · Defect 캔버스: `canvas` 요소 전부, Wafer Map 범례 색 칸 `i.wm-sw`, Defect 칸 안의 지도 범례 · 집합 색 칸(`i[style*=background]` — 영역 · 상태 색) — 색만 뺌.
- rgba 덧칠(hover · press · scrim) · 투명.

제외한 수(모든 화면 × 세 폭 합): 비교표 요소 8076 · 호기 색 값 84 · canvas 33 · 지도 · 범례 색 칸 162.

## 요약

화면 61개(전체 49 · Mini 12) × 폭 3. main 밖(머리 막대 · 탭 줄 · 토스트)은 판마다 '0. 공통' 하나로 셈(화면 수 1).

| 항목 | 토큰 밖 값 수 | 나온 화면 수(최대) | 요소 수 합 |
|---|---:|---:|---:|
| 글자색 | 2 | 2 | 3 |
| 배경색 | 4 | 2 | 7 |
| 테두리색 | 3 | 10 | 12 |
| 글자 크기 | 4 | 1 | 53 |
| 모서리 | 0 | 0 | 0 |
| 가로 넘침 | — | 18 | 121 |

요소 수 합 = 화면마다 세 폭 중 가장 많은 수를 더한 것.

### 글자색 — 모든 화면 (요소 수 순)

| 값 | 가까운 토큰 | 화면 수 | 요소 수 | 대표 선택자 |
|---|---|---:|---:|---|
| `#a7f3d0` | emerald-200 #a7e0cb (거리 20) | 2 | 2 | `span.topbar-right > span.connection-box > span.connection.connected` ×2 |
| `#5c6c82` | grey-600 #5f6b7a (거리 9) | 1 | 1 | `label.cm-file > span > small` |

### 배경색 — 모든 화면 (요소 수 순)

| 값 | 가까운 토큰 | 화면 수 | 요소 수 | 대표 선택자 |
|---|---|---:|---:|---|
| `#10b9812e` | emerald-500 #10b981 (거리 0) · 팔레트 색 반투명 | 2 | 2 | `span.topbar-right > span.connection-box > span.connection.connected` ×2 |
| `#ffffff40` | white #ffffff (거리 0) · 팔레트 색 반투명 | 2 | 2 | `div.app > nav.vendor-tabs > button.common::before`<br>`div.app > nav.vendor-tabs > button.active.common::before`<br>`div.app.edition-mini > nav.vendor-tabs > button.common::before` |
| `#f4fbf8` | grey-50 #f7f9fb (거리 5) | 2 | 2 | `div.subtab-body > div.kla-settings > div.sbk.on` ×2 |
| `#f3f5f8` | grey-50 #f7f9fb (거리 6) | 1 | 1 | `div.wme > div.wme-body > div.wme-canvas` |

### 테두리색 — 모든 화면 (요소 수 순)

| 값 | 가까운 토큰 | 화면 수 | 요소 수 | 대표 선택자 |
|---|---|---:|---:|---|
| `#cfe7dc` | slate-100 #cfd8dc (거리 15) | 10 | 10 | `div > section.panel > div.tour-entry` ×10 |
| `#dce3ed` | grey-200 #e6ebf0 (거리 13) | 1 | 1 | `section.panel > div.step-body > div.cm-files` |
| `#e9edf2` | slate-50 #eceff1 (거리 4) | 1 | 1 | `div.step-body > div.cm-files > label.cm-file` |

### 글자 크기 — 모든 화면 (요소 수 순)

| 값 | 가까운 토큰 | 화면 수 | 요소 수 | 대표 선택자 |
|---|---|---:|---:|---|
| `12.5px` | body-s 13px | 1 | 48 | `li > button > span` ×48 |
| `10px` | caption-s 11px | 1 | 3 | `td.hint > span > small` ×3 |
| `13.33px` | body-s 13px | 1 | 1 | `div.step-body > label.field > textarea` |
| `11.67px` | caption 12px | 1 | 1 | `label.cm-file > span > small` |

### 페이지 가로 밀림(창 전체에 가로 스크롤이 생긴 화면)

없음.

## 화면별

### 0. 공통 — main 밖(머리 막대 · 맨 위 탭 · 기능 탭 줄 · 토스트)

화면 49개를 합침(값마다 가장 많은 수).

| 항목 | 값 | 가까운 토큰 | 1100 | 1280 | 1920 | 대표 선택자 |
|---|---|---|---:|---:|---:|---|
| 글자색 | `#a7f3d0` | emerald-200 #a7e0cb (거리 20) | 1 | 1 | 1 | `span.topbar-right > span.connection-box > span.connection.connected` |
| 배경색 | `#10b9812e` | emerald-500 #10b981 (거리 0) · 팔레트 색 반투명 | 1 | 1 | 1 | `span.topbar-right > span.connection-box > span.connection.connected` |
| 배경색 | `#ffffff40` | white #ffffff (거리 0) · 팔레트 색 반투명 | 1 | 1 | 1 | `div.app > nav.vendor-tabs > button.common::before`<br>`div.app > nav.vendor-tabs > button.active.common::before` |

가로 넘침 없음.

### 0. [Mini] 공통 — main 밖(머리 막대 · 맨 위 탭 · 기능 탭 줄 · 토스트)

화면 12개를 합침(값마다 가장 많은 수).

| 항목 | 값 | 가까운 토큰 | 1100 | 1280 | 1920 | 대표 선택자 |
|---|---|---|---:|---:|---:|---|
| 글자색 | `#a7f3d0` | emerald-200 #a7e0cb (거리 20) | 1 | 1 | 1 | `span.topbar-right > span.connection-box > span.connection.connected` |
| 배경색 | `#10b9812e` | emerald-500 #10b981 (거리 0) · 팔레트 색 반투명 | 1 | 1 | 1 | `span.topbar-right > span.connection-box > span.connection.connected` |
| 배경색 | `#ffffff40` | white #ffffff (거리 0) · 팔레트 색 반투명 | 1 | 1 | 1 | `div.app.edition-mini > nav.vendor-tabs > button.common::before`<br>`div.app.edition-mini > nav.vendor-tabs > button.active.common::before` |

가로 넘침 없음.

### 1. CAMTEK › Recipe 관리 › Recipe 값 확인

읽은 요소: 1100 = 71 · 1280 = 71 · 1920 = 71

토큰 밖 색 · 글자 크기 · 모서리 없음.

가로 넘침 없음.

### 2. CAMTEK › Recipe 관리 › Recipe 업데이트

읽은 요소: 1100 = 127 · 1280 = 127 · 1920 = 127

토큰 밖 색 · 글자 크기 · 모서리 없음.

가로 넘침 없음.

### 3. CAMTEK › Recipe 관리 › 신규 Recipe 만들기

읽은 요소: 1100 = 101 · 1280 = 101 · 1920 = 101

토큰 밖 색 · 글자 크기 · 모서리 없음.

가로 넘침 없음.

### 4. CAMTEK › Recipe 관리 › Recipe 양식 편집하기

읽은 요소: 1100 = 73 · 1280 = 73 · 1920 = 73

토큰 밖 색 · 글자 크기 · 모서리 없음.

가로 넘침 없음.

### 5. CAMTEK › Recipe 관리 › 레시피 날짜별 비교하기

읽은 요소: 1100 = 61 · 1280 = 61 · 1920 = 61

토큰 밖 색 · 글자 크기 · 모서리 없음.

가로 넘침 없음.

### 6. CAMTEK › 자동 분석 및 취합 › 파라미터 자동 분석 및 취합

읽은 요소: 1100 = 194 · 1280 = 194 · 1920 = 194

토큰 밖 색 · 글자 크기 · 모서리 없음.

가로 넘침:

| 종류 | 선택자 | 1100 | 1280 | 1920 |
|---|---|---|---|---|
| 잘림 | `div.open-actions > button.cpb > span.cpb-roll` | 10px | 10px | 10px |
| 밖으로 넘침 | `button.cpb > span.cpb-roll > span.cpb-w` | 10px | 10px | 10px |

### 7. CAMTEK › 자동 분석 및 취합 › Commonality 자동 분석 및 취합 (여러 호기 무인)

읽은 요소: 1100 = 222 · 1280 = 222 · 1920 = 222

토큰 밖 색 · 글자 크기 · 모서리 없음.

가로 넘침:

| 종류 | 선택자 | 1100 | 1280 | 1920 |
|---|---|---|---|---|
| 잘림 | `div.open-actions > button.cpb > span.cpb-roll` | 10px ×2 | 10px ×2 | 10px ×2 |
| 밖으로 넘침 | `button.cpb > span.cpb-roll > span.cpb-w` | 10px ×2 | 10px ×2 | 10px ×2 |

### 8. CAMTEK › 자동 분석 및 취합 › Batch Report 자동 분석 › CAMTEK · Batch Report

읽은 요소: 1100 = 173 · 1280 = 173 · 1920 = 173

토큰 밖 색 · 글자 크기 · 모서리 없음.

가로 넘침 없음.

### 9. CAMTEK › 자동 분석 및 취합 › Batch Report 자동 분석 › KLA · KLA 캐시

읽은 요소: 1100 = 148 · 1280 = 148 · 1920 = 148

토큰 밖 색 · 글자 크기 · 모서리 없음.

가로 넘침 없음.

### 10. CAMTEK › Commonality 조사

읽은 요소: 1100 = 143 · 1280 = 143 · 1920 = 143

| 항목 | 값 | 가까운 토큰 | 1100 | 1280 | 1920 | 대표 선택자 |
|---|---|---|---:|---:|---:|---|
| 글자색 | `#5c6c82` | grey-600 #5f6b7a (거리 9) | 1 | 1 | 1 | `label.cm-file > span > small` |
| 테두리색 | `#dce3ed` | grey-200 #e6ebf0 (거리 13) | 1 | 1 | 1 | `section.panel > div.step-body > div.cm-files` |
| 테두리색 | `#e9edf2` | slate-50 #eceff1 (거리 4) | 1 | 1 | 1 | `div.step-body > div.cm-files > label.cm-file` |
| 글자 크기 | `13.33px` | body-s 13px | 1 | 1 | 1 | `div.step-body > label.field > textarea` |
| 글자 크기 | `11.67px` | caption 12px | 1 | 1 | 1 | `label.cm-file > span > small` |

가로 넘침 없음.

### 11. CAMTEK › Batch Report 분석 › 조사 범위(조사 전)

읽은 요소: 1100 = 96 · 1280 = 96 · 1920 = 96

토큰 밖 색 · 글자 크기 · 모서리 없음.

가로 넘침 없음.

### 12. CAMTEK › Batch Report 분석 › 가동률 조사 및 분석 › Lot 추적

읽은 요소: 1100 = 1,678 · 1280 = 1,678 · 1920 = 1,678

토큰 밖 색 · 글자 크기 · 모서리 없음.

가로 넘침:

| 종류 | 선택자 | 1100 | 1280 | 1920 |
|---|---|---|---|---|
| 잘림(…) | `td > span.ll-errs > span.ll-err` | 45px | 45px | 45px |

### 13. CAMTEK › Batch Report 분석 › 가동률 조사 및 분석 › 가동률 › 전체 호기 1대

읽은 요소: 1100 = 169 · 1280 = 169 · 1920 = 169

토큰 밖 색 · 글자 크기 · 모서리 없음.

가로 넘침 없음.

### 14. CAMTEK › Batch Report 분석 › 가동률 조사 및 분석 › 가동률 › AOI-01

읽은 요소: 1100 = 172 · 1280 = 172 · 1920 = 172

토큰 밖 색 · 글자 크기 · 모서리 없음.

가로 넘침 없음.

### 15. CAMTEK › Batch Report 분석 › 가동률 조사 및 분석 › WPH · 생산능력

읽은 요소: 1100 = 178 · 1280 = 178 · 1920 = 178

토큰 밖 색 · 글자 크기 · 모서리 없음.

가로 넘침 없음.

### 16. CAMTEK › Batch Report 분석 › 가동률 조사 및 분석 › 레시피 비교

읽은 요소: 1100 = 152 · 1280 = 152 · 1920 = 152

토큰 밖 색 · 글자 크기 · 모서리 없음.

가로 넘침 없음.

### 17. CAMTEK › Batch Report 분석 › Batch Report 찾기 · 취합

읽은 요소: 1100 = 97 · 1280 = 97 · 1920 = 97

토큰 밖 색 · 글자 크기 · 모서리 없음.

가로 넘침 없음.

### 18. CAMTEK › Batch Report 분석 › 가동률 조사 및 분석 › 가동률 › 24시간 시간표

읽은 요소: 1100 = 226 · 1280 = 226 · 1920 = 226

토큰 밖 색 · 글자 크기 · 모서리 없음.

가로 넘침 없음.

### 19. CAMTEK › Batch Report 분석 › Lot 창(창 안만)

읽은 요소: 1100 = 100 · 1280 = 100 · 1920 = 100

토큰 밖 색 · 글자 크기 · 모서리 없음.

가로 넘침 없음.

### 20. CAMTEK › Batch Report 분석 › Batch Report 찾기 · 취합 › 2/4 찾은 파일

읽은 요소: 1100 = 172 · 1280 = 172 · 1920 = 172

토큰 밖 색 · 글자 크기 · 모서리 없음.

가로 넘침 없음.

### 21. CAMTEK › Batch Report 분석 › Batch Report 찾기 · 취합 › 3/4 Lot 고르기

읽은 요소: 1100 = 350 · 1280 = 350 · 1920 = 350

토큰 밖 색 · 글자 크기 · 모서리 없음.

가로 넘침 없음.

### 22. CAMTEK › Batch Report 분석 › Batch Report 찾기 · 취합 › 4/4 취합 결과

읽은 요소: 1100 = 185 · 1280 = 185 · 1920 = 185

토큰 밖 색 · 글자 크기 · 모서리 없음.

가로 넘침 없음.

### 23. CAMTEK › Defect 분석 › Color·Gray 매칭

읽은 요소: 1100 = 95 · 1280 = 95 · 1920 = 95

토큰 밖 색 · 글자 크기 · 모서리 없음.

가로 넘침 없음.

### 24. CAMTEK › Defect 분석 › Defect 분류

읽은 요소: 1100 = 189 · 1280 = 189 · 1920 = 189

토큰 밖 색 · 글자 크기 · 모서리 없음.

가로 넘침:

| 종류 | 선택자 | 1100 | 1280 | 1920 |
|---|---|---|---|---|
| 가로 스크롤 | `[Defect 분류] #bigList` | 730px | 550px | — |
| 잘림(…) | `[Defect 분류] #bigList > div.bh > span.num` | 9px | 9px | 9px |

### 25. CAMTEK › Defect 분석 › Defect 분류 › 5-1 목록(자료 있음)

읽은 요소: 1100 = 237 · 1280 = 237 · 1920 = 237

토큰 밖 색 · 글자 크기 · 모서리 없음.

가로 넘침:

| 종류 | 선택자 | 1100 | 1280 | 1920 |
|---|---|---|---|---|
| 가로 스크롤 | `[Defect 분류] #bigList` | 730px | 550px | — |
| 잘림(…) | `[Defect 분류] #bigList > div.bh > span.num` | 9px | 9px | 9px |

### 26. CAMTEK › Defect 분석 › Defect 분류 › 5-2 결과 목록

읽은 요소: 1100 = 280 · 1280 = 280 · 1920 = 280

토큰 밖 색 · 글자 크기 · 모서리 없음.

가로 넘침:

| 종류 | 선택자 | 1100 | 1280 | 1920 |
|---|---|---|---|---|
| 가로 스크롤 | `[Defect 분류] #b5list` | 2110px | 1930px | 1330px |
| 가로 스크롤 | `[Defect 분류] #b5slotBox > div.tblwrap` | 249px | 69px | — |
| 잘림(…) | `[Defect 분류] #b5list > div.br.st-none > span` | 142px | 142px | 142px |

### 27. CAMTEK › Defect 분석 › Defect 분류 › 5-3 사진 정밀 조사 · 리스트

읽은 요소: 1100 = 323 · 1280 = 323 · 1920 = 323

토큰 밖 색 · 글자 크기 · 모서리 없음.

가로 넘침:

| 종류 | 선택자 | 1100 | 1280 | 1920 |
|---|---|---|---|---|
| 가로 스크롤 | `[Defect 분류] #c5list` | 236px | 603px | 270px |
| 잘림(…) | `[Defect 분류] #c5list > div.bh > span.num` | 15px | 15px | 15px |

### 28. CAMTEK › Defect 분석 › Defect 분류 › 5-3 사진 정밀 조사 · 격자 구조

읽은 요소: 1100 = 238 · 1280 = 238 · 1920 = 238

토큰 밖 색 · 글자 크기 · 모서리 없음.

가로 넘침 없음.

### 29. CAMTEK › Defect 분석 › Defect Map

읽은 요소: 1100 = 82 · 1280 = 82 · 1920 = 82

토큰 밖 색 · 글자 크기 · 모서리 없음.

가로 넘침 없음.

### 30. CAMTEK › Defect 분석 › Defect Map › Step 1 (Lot 1개 넣음)

읽은 요소: 1100 = 100 · 1280 = 100 · 1920 = 100

토큰 밖 색 · 글자 크기 · 모서리 없음.

가로 넘침 없음.

### 31. CAMTEK › Defect 분석 › Defect Map › Step 2

읽은 요소: 1100 = 92 · 1280 = 92 · 1920 = 92

토큰 밖 색 · 글자 크기 · 모서리 없음.

가로 넘침 없음.

### 32. CAMTEK › Defect 분석 › Defect Map › Step 3 (영역 · 목록 · 최종 목록)

읽은 요소: 1100 = 347 · 1280 = 347 · 1920 = 347

토큰 밖 색 · 글자 크기 · 모서리 없음.

가로 넘침:

| 종류 | 선택자 | 1100 | 1280 | 1920 |
|---|---|---|---|---|
| 가로 스크롤 | `[Defect Map] #p3List` | 1936px | 1846px | 1546px |
| 잘림(…) | `[Defect Map] #p3List > div.bh > span.num` | 5px | 5px | 5px |

### 33. CAMTEK › Defect 분석 › Defect Map › Step 4

읽은 요소: 1100 = 251 · 1280 = 251 · 1920 = 251

토큰 밖 색 · 글자 크기 · 모서리 없음.

가로 넘침:

| 종류 | 선택자 | 1100 | 1280 | 1920 |
|---|---|---|---|---|
| 가로 스크롤 | `[Defect Map] #p4List` | 1936px | 1846px | 1546px |
| 잘림(…) | `[Defect Map] #p4List > div.bh > span.num` | 5px | 5px | 5px |

### 34. CAMTEK › Wafer Map 수정하기 › 폴더

읽은 요소: 1100 = 45 · 1280 = 45 · 1920 = 45

토큰 밖 색 · 글자 크기 · 모서리 없음.

가로 넘침 없음.

### 35. CAMTEK › Wafer Map 수정하기 › 맵 목록

읽은 요소: 1100 = 72 · 1280 = 72 · 1920 = 72

토큰 밖 색 · 글자 크기 · 모서리 없음.

가로 넘침 없음.

### 36. CAMTEK › Wafer Map 수정하기 › 편집

읽은 요소: 1100 = 358 · 1280 = 358 · 1920 = 358

| 항목 | 값 | 가까운 토큰 | 1100 | 1280 | 1920 | 대표 선택자 |
|---|---|---|---:|---:|---:|---|
| 배경색 | `#f3f5f8` | grey-50 #f7f9fb (거리 6) | 1 | 1 | 1 | `div.wme > div.wme-body > div.wme-canvas` |
| 글자 크기 | `12.5px` | body-s 13px | 48 | 48 | 48 | `li > button > span` ×48 |

가로 넘침:

| 종류 | 선택자 | 1100 | 1280 | 1920 |
|---|---|---|---|---|
| 잘림(…) | `li > button > span` | 134px ×5 | 94px | 94px |

### 37. KLA › KLA 자재 찾기

읽은 요소: 1100 = 63 · 1280 = 63 · 1920 = 63

토큰 밖 색 · 글자 크기 · 모서리 없음.

가로 넘침 없음.

### 38. TB500 Review 조회 › 조회 전

읽은 요소: 1100 = 58 · 1280 = 58 · 1920 = 58

토큰 밖 색 · 글자 크기 · 모서리 없음.

가로 넘침:

| 종류 | 선택자 | 1100 | 1280 | 1920 |
|---|---|---|---|---|
| 잘림 | `div.tb5-box > div.tb5-row > input` | 124px | 34px | — |

### 39. TB500 Review 조회 › 조회 결과

읽은 요소: 1100 = 267 · 1280 = 267 · 1920 = 267

토큰 밖 색 · 글자 크기 · 모서리 없음.

가로 넘침:

| 종류 | 선택자 | 1100 | 1280 | 1920 |
|---|---|---|---|---|
| 잘림 | `div.tb5-copy > button.cpb > span.cpb-roll` | 10px ×2 | 10px ×2 | 10px ×2 |
| 밖으로 넘침 | `button.cpb > span.cpb-roll > span.cpb-w` | 10px ×2 | 10px ×2 | 10px ×2 |

### 40. TB500 Review 조회 › Lot History 창(창 안만)

읽은 요소: 1100 = 144 · 1280 = 144 · 1920 = 144

토큰 밖 색 · 글자 크기 · 모서리 없음.

가로 넘침 없음.

### 41. TB500 Review 조회 › Batch Report 창(창 안만)

읽은 요소: 1100 = 181 · 1280 = 181 · 1920 = 181

토큰 밖 색 · 글자 크기 · 모서리 없음.

가로 넘침 없음.

### 42. 설정 › 저장 폴더

읽은 요소: 1100 = 119 · 1280 = 119 · 1920 = 119

| 항목 | 값 | 가까운 토큰 | 1100 | 1280 | 1920 | 대표 선택자 |
|---|---|---|---:|---:|---:|---|
| 테두리색 | `#cfe7dc` | slate-100 #cfd8dc (거리 15) | 1 | 1 | 1 | `div > section.panel > div.tour-entry` |

가로 넘침 없음.

### 43. 설정 › 로컬 작업 폴더

읽은 요소: 1100 = 76 · 1280 = 76 · 1920 = 76

| 항목 | 값 | 가까운 토큰 | 1100 | 1280 | 1920 | 대표 선택자 |
|---|---|---|---:|---:|---:|---|
| 테두리색 | `#cfe7dc` | slate-100 #cfd8dc (거리 15) | 1 | 1 | 1 | `div > section.panel > div.tour-entry` |

가로 넘침:

| 종류 | 선택자 | 1100 | 1280 | 1920 |
|---|---|---|---|---|
| 잘림 | `div.open-actions > button.cpb > span.cpb-roll` | 10px | 10px | 10px |
| 밖으로 넘침 | `button.cpb > span.cpb-roll > span.cpb-w` | 10px | 10px | 10px |

### 44. 설정 › AOI 장비 호기 루트 › CAMTEK

읽은 요소: 1100 = 156 · 1280 = 156 · 1920 = 156

| 항목 | 값 | 가까운 토큰 | 1100 | 1280 | 1920 | 대표 선택자 |
|---|---|---|---:|---:|---:|---|
| 테두리색 | `#cfe7dc` | slate-100 #cfd8dc (거리 15) | 1 | 1 | 1 | `div > section.panel > div.tour-entry` |
| 글자 크기 | `10px` | caption-s 11px | 3 | 3 | 3 | `td.hint > span > small` ×3 |

가로 넘침 없음.

### 45. 설정 › AOI 장비 호기 루트 › KLA

읽은 요소: 1100 = 85 · 1280 = 85 · 1920 = 85

| 항목 | 값 | 가까운 토큰 | 1100 | 1280 | 1920 | 대표 선택자 |
|---|---|---|---:|---:|---:|---|
| 배경색 | `#f4fbf8` | grey-50 #f7f9fb (거리 5) | 1 | 1 | 1 | `div.subtab-body > div.kla-settings > div.sbk.on` |
| 테두리색 | `#cfe7dc` | slate-100 #cfd8dc (거리 15) | 1 | 1 | 1 | `div > section.panel > div.tour-entry` |

가로 넘침 없음.

### 46. 설정 › 정보

읽은 요소: 1100 = 108 · 1280 = 108 · 1920 = 108

| 항목 | 값 | 가까운 토큰 | 1100 | 1280 | 1920 | 대표 선택자 |
|---|---|---|---:|---:|---:|---|
| 테두리색 | `#cfe7dc` | slate-100 #cfd8dc (거리 15) | 1 | 1 | 1 | `div > section.panel > div.tour-entry` |

가로 넘침:

| 종류 | 선택자 | 1100 | 1280 | 1920 |
|---|---|---|---|---|
| 잘림 | `div.open-actions > button.cpb > span.cpb-roll` | 10px ×2 | 10px ×2 | 10px ×2 |
| 밖으로 넘침 | `button.cpb > span.cpb-roll > span.cpb-w` | 10px ×2 | 10px ×2 | 10px ×2 |

### 47. 메모 › 특이사항

읽은 요소: 1100 = 80 · 1280 = 80 · 1920 = 80

토큰 밖 색 · 글자 크기 · 모서리 없음.

가로 넘침:

| 종류 | 선택자 | 1100 | 1280 | 1920 |
|---|---|---|---|---|
| 가로 스크롤 | `div > section.panel > div.table-scroll.document-table` | 246px | 66px | — |

### 48. 메모 › 참고자료

읽은 요소: 1100 = 37 · 1280 = 37 · 1920 = 37

토큰 밖 색 · 글자 크기 · 모서리 없음.

가로 넘침 없음.

### 49. 메모 › 장비 IP

읽은 요소: 1100 = 62 · 1280 = 62 · 1920 = 62

토큰 밖 색 · 글자 크기 · 모서리 없음.

가로 넘침 없음.

### 50. [Mini] CAMTEK › Batch Report 찾기 · 취합

읽은 요소: 1100 = 88 · 1280 = 88 · 1920 = 88

토큰 밖 색 · 글자 크기 · 모서리 없음.

가로 넘침 없음.

### 51. [Mini] CAMTEK › Defect 분석 › Color·Gray 매칭

읽은 요소: 1100 = 92 · 1280 = 92 · 1920 = 92

토큰 밖 색 · 글자 크기 · 모서리 없음.

가로 넘침 없음.

### 52. [Mini] CAMTEK › Defect 분석 › Defect 분류

읽은 요소: 1100 = 186 · 1280 = 186 · 1920 = 186

토큰 밖 색 · 글자 크기 · 모서리 없음.

가로 넘침:

| 종류 | 선택자 | 1100 | 1280 | 1920 |
|---|---|---|---|---|
| 가로 스크롤 | `[Defect 분류] #bigList` | 730px | 550px | — |
| 잘림(…) | `[Defect 분류] #bigList > div.bh > span.num` | 9px | 9px | 9px |

### 53. [Mini] CAMTEK › Defect 분석 › Defect Map

읽은 요소: 1100 = 79 · 1280 = 79 · 1920 = 79

토큰 밖 색 · 글자 크기 · 모서리 없음.

가로 넘침 없음.

### 54. [Mini] CAMTEK › Wafer Map 수정하기

읽은 요소: 1100 = 42 · 1280 = 42 · 1920 = 42

토큰 밖 색 · 글자 크기 · 모서리 없음.

가로 넘침 없음.

### 55. [Mini] KLA › KLA 자재 찾기

읽은 요소: 1100 = 66 · 1280 = 66 · 1920 = 66

토큰 밖 색 · 글자 크기 · 모서리 없음.

가로 넘침 없음.

### 56. [Mini] TB500 Review 조회

읽은 요소: 1100 = 59 · 1280 = 59 · 1920 = 59

토큰 밖 색 · 글자 크기 · 모서리 없음.

가로 넘침 없음.

### 57. [Mini] 설정 › 저장 폴더

읽은 요소: 1100 = 106 · 1280 = 106 · 1920 = 106

| 항목 | 값 | 가까운 토큰 | 1100 | 1280 | 1920 | 대표 선택자 |
|---|---|---|---:|---:|---:|---|
| 테두리색 | `#cfe7dc` | slate-100 #cfd8dc (거리 15) | 1 | 1 | 1 | `div > section.panel > div.tour-entry` |

가로 넘침 없음.

### 58. [Mini] 설정 › 로컬 작업 폴더

읽은 요소: 1100 = 76 · 1280 = 76 · 1920 = 76

| 항목 | 값 | 가까운 토큰 | 1100 | 1280 | 1920 | 대표 선택자 |
|---|---|---|---:|---:|---:|---|
| 테두리색 | `#cfe7dc` | slate-100 #cfd8dc (거리 15) | 1 | 1 | 1 | `div > section.panel > div.tour-entry` |

가로 넘침:

| 종류 | 선택자 | 1100 | 1280 | 1920 |
|---|---|---|---|---|
| 잘림 | `div.open-actions > button.cpb > span.cpb-roll` | 10px | 10px | 10px |
| 밖으로 넘침 | `button.cpb > span.cpb-roll > span.cpb-w` | 10px | 10px | 10px |

### 59. [Mini] 설정 › AOI 장비 호기 루트 › CAMTEK

읽은 요소: 1100 = 139 · 1280 = 139 · 1920 = 139

| 항목 | 값 | 가까운 토큰 | 1100 | 1280 | 1920 | 대표 선택자 |
|---|---|---|---:|---:|---:|---|
| 테두리색 | `#cfe7dc` | slate-100 #cfd8dc (거리 15) | 1 | 1 | 1 | `div > section.panel > div.tour-entry` |

가로 넘침 없음.

### 60. [Mini] 설정 › AOI 장비 호기 루트 › KLA

읽은 요소: 1100 = 85 · 1280 = 85 · 1920 = 85

| 항목 | 값 | 가까운 토큰 | 1100 | 1280 | 1920 | 대표 선택자 |
|---|---|---|---:|---:|---:|---|
| 배경색 | `#f4fbf8` | grey-50 #f7f9fb (거리 5) | 1 | 1 | 1 | `div.subtab-body > div.kla-settings > div.sbk.on` |
| 테두리색 | `#cfe7dc` | slate-100 #cfd8dc (거리 15) | 1 | 1 | 1 | `div > section.panel > div.tour-entry` |

가로 넘침 없음.

### 61. [Mini] 설정 › 정보

읽은 요소: 1100 = 108 · 1280 = 108 · 1920 = 108

| 항목 | 값 | 가까운 토큰 | 1100 | 1280 | 1920 | 대표 선택자 |
|---|---|---|---:|---:|---:|---|
| 테두리색 | `#cfe7dc` | slate-100 #cfd8dc (거리 15) | 1 | 1 | 1 | `div > section.panel > div.tour-entry` |

가로 넘침:

| 종류 | 선택자 | 1100 | 1280 | 1920 |
|---|---|---|---|---|
| 잘림 | `div.open-actions > button.cpb > span.cpb-roll` | 10px ×2 | 10px ×2 | 10px ×2 |
| 밖으로 넘침 | `button.cpb > span.cpb-roll > span.cpb-w` | 10px ×2 | 10px ×2 | 10px ×2 |

