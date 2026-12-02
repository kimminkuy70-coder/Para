# 디자인 감사 분류 (2026-12-01)

`docs/design/audit.md`(자동 생성, 60개 화면 × 폭 1100 · 1280 · 1920)의 토큰 밖 값을 세 가지로 나눈 표다. 값 옆 `파일:줄` = 그 값을 적은 곳.
audit.md 는 다시 돌릴 때마다 새로 쓰이므로 분류 · 결정은 이 파일에 남긴다.

- **A = 진짜 누락 → 토큰으로 바꾼다.**
  - **A1 = 모양 거의 같음**(같은 쓰임의 토큰, 색 거리 ≤ 16 · 글자 ±1px 이하 · 모서리가 같은 그림) — 확인 없이 고친다.
  - **A2 = 토큰은 분명하지만 눈에 띄게 달라짐** — 소유자 확인 뒤(아래 '결정' 칸).
- **B = 의도한 예외 → DESIGN.md 1절 '그대로 두는 예외'에 더한다** — 소유자 확인 뒤.
- **C = 규칙 부족 → DESIGN.md 보완** — 소유자 결정.

색 거리 = RGB 거리(0 = 같음, 10 이하는 눈으로 거의 구분 안 됨).

## A1 — 모양 거의 같음, 바로 고침

| 값 → 토큰 | 거리 | 쓰는 곳 | 화면 |
|---|---:|---|---|
| `#3f5268` → slate-700 | 11 | `.bv .ll-mach span` 글자(styles.css:738) | Lot 추적 |
| `#6b7c90` → slate-500 | 12 | `.bv .map thead th small` · 그래프 `.sub2`(styles.css:461 · 589) | Lot 창 · WPH |
| `#4b5d7d` → grey-700 · `#eceff6` → grey-100 | 15 · 4 | `.bv .c-s` 오류 지도 '스캔 안 함' 칸(styles.css:645) | Lot 창 |
| `#e8f7f0` → emerald-50 · `#fdeae5` → red-50 · `#fdf3df` → amber-50 | 5 · 5 · 8 | `.bv .c-p` · `.c-e` · `.c-c` 오류 지도 칸(styles.css:464 ~ 466) | Lot 창 |
| `#fde4dc` → red-50 | 16 | `.bv span.st.open` 'Pass하지 못한 wafer 존재' 배지(styles.css:418) — 3-3 상태표 그대로 | Lot 추적 · 찾기 · Lot 창 |
| `#f4f7fa` → grey-50 · `#c9d6e3` → grey-300 | 4 · 6 | `.bv .mhead .gear` 단추(styles.css:303) | Batch · KLA 찾기 |
| `#e8edf2` → grey-200 | 3 | `.bv .ll-seg` 분절 틀(styles.css:712) — 10절 '분절 = grey-200 틀' | Lot 추적 |
| `#e7eef7` → grey-200 | 8 | `.bv .lv.dn` (styles.css:758) | WPH · Lot 창 |
| `#c9d4e2` → grey-300 | 7 | `.bv .groups .group` 테두리(styles.css:919) | 찾기 3/4 |
| `#dfe6ee` → grey-200 | 9 | `.bv .capgrp` 테두리(styles.css:773) | WPH |
| `#cdd7e1` → grey-300 | 3 | `.bv .cmp-box` 점선(styles.css:801) | 레시피 비교 |
| `#dfe5ec` → grey-200 | 10 | `.tour-dots i`(styles.css:842) — 그래프 '유휴' 색(같은 값, batchData.ts:71)은 B 질문으로 | 둘러보기 |
| `#fff5f4` → red-50 | 14 | `.tb5 .tb5-rowneed > td` 재리뷰 필요 줄 바탕(styles.css:963) | TB500 조회 결과 |
| `#f4fbf8` → emerald-50 | 11 | `.sbk` 켜짐 상자(styles.css:662) | 설정 › AOI 장비 호기 루트 › KLA |
| `#5c6c82` → grey-600 · `#dce3ed` → grey-200 · `#e9edf2` → grey-200 | 9 · 13 · 4 | `.cm-file small` · `.cm-files` · `.cm-file`(commonality.css:1 ~ 3) | Commonality 조사 |
| 글자 `10px` → 11 | — | `td.hint small` · Defect 5-3 격자 카드 표시(`.gi div::before`) | 설정 › AOI 장비 호기 루트 · Defect 5-3 격자 |
| 글자 `10.83px` → 11 | — | `.mtabs button small` · `.pilltabs small`(styles.css:506, em 단위) | 가동률 · 찾기 |
| 글자 `11.67px` → 12 · `13.33px` → 13 | — | `.cm-file small` · `.step-body textarea` | Commonality 조사 |
| 글자 `12.5px` → 13 | — | `.wme-codes span` 등 Wafer Map 편집기(styles.css:1295 · 1309 · 1314 · 1335) · Lot 창 그래프 글자 | Wafer Map 편집 · Lot 창 |
| 글자 `19px` → 20 | — | `.bv .ll-title h2.listtitle` | Lot 추적 |
| 모서리 `3px 3px 0 0` → `r-xs r-xs 0 0` | 같은 그림 | `.tab-ink.line`(높이 3px — 4px 는 3px 로 줄어 그려짐, styles.css:1158) | 모든 탭 줄 |
| 모서리 `2px` → `r-xs` | 같은 그림 | `.stepper .bar`(높이 4px, styles.css:1124) | 단계 표시 |
| 모서리 `13px` → `r-full` | 같은 그림 | Defect `.b5tabs button b`(높이 26px, para-skin.css:61) | Defect 분류 |
| 모서리 `3px` → `r-xs` | 1px | `.lgd i` · `.keys i` 범례 칸 | 가동률 · Lot 창 |
| 모서리 `7px` → `r-s` · `9px` → `r-m` · `5px` → `r-s` | 1px | `.tb5-proc` · `.mapscroll` · `.selbar` · `.capbar` | TB500 · Lot 창 · 찾기 · WPH |

## A2 — 토큰은 분명하지만 눈에 띄게 달라짐 (확인 뒤)

| 값 → 제안 토큰 | 차이 | 쓰는 곳 | 근거 |
|---|---|---|---|
| `#b6c1cd` → text-3 `#94a3b8` | 거리 50, 진해짐 | `.bv .ll-zero` 0 값 글자(styles.css:742) — Lot 추적에 262곳 | 3-2 '흐린 글자 = text-3' |
| `#757575`(브라우저 기본) → text-3 | 거리 87, 옅어짐 | Defect 범위 칸 자리표시 글(para-skin 에 색 없음) — 78곳 | 3-2 '자리표시 = text-3'(앱 입력 칸은 이미 text-3) |
| `#a7f3d0` → emerald-200 | 거리 20 | 머리 막대 연결 배지 글자 · 업데이트 창 테두리(styles.css:114 · 1236) | 팔레트 |
| `#d6e0ec` → slate-100(on-brand-2) | 거리 19 | 찾기 3/4 남색 Lot 머리의 시각 글자(styles.css:922) | 3-2 'on-brand-2' |
| `#cfe7dc` → emerald-100 | 거리 16 | `.bv .intro` · `.tour-entry` 테두리(styles.css:359 · 846) | 팔레트 |
| `#b8c6d4` → grey-300 | 거리 33, 옅어짐 | 오류 지도 묶음 구분선 2px · Batch Report 목록 제목 테두리(styles.css:463 · 578) | 3-2 'line-strong' |
| 글자 `26px` → kpi 30 | +4px | `.bv .kpis strong`(styles.css:378) · `.bv .ll-count strong`(styles.css:691) | 10절 '큰 숫자 30' |
| 글자 `24px` → kpi 30 | +6px | Defect 5-2 요약 숫자 `#b5sum .kpi b` | 10절 '큰 숫자 30' |
| 글자 `22px` → kpi 30(또는 h2 20) | ±8 / −2px | TB500 Lot History 창 `.tb5-kpi b`(styles.css:999) | 10절 '큰 숫자 30' |
| 글자 `22px` → h2 20 | −2px | Lot 창 제목 `#lotTitle` | 10절 '창 제목 20/700' |
| 글자 `18px` → h2 20 | +2px | TB500 창 제목 `.tb5-whead h3` | 10절 '창 제목 20/700' |
| 글자 `9.17px` → caption-s 11 | +2px | 오류 지도 머리 `th.gsep small` | 가장 작은 글자 11 |
| 모서리 `16px` → r-xl 20 | +4px | Lot 창 `dialog.lotwin`(styles.css:433) | 10절 '창 = r-xl' |

## B — 의도한 예외 후보 (확인 뒤 DESIGN.md 1절에 더함)

| 묶음 | 값 | 쓰는 곳 | 왜 예외인가 |
|---|---|---|---|
| TB500 Layer · 호기 색 | `LPAL` 8색(`#6d28d9` · `#be185d` · `#0f766e` …) · `MPAL` 10색(`#2563eb` …) | `Tb500.tsx:39 ~ 41` Layer 칩 · 호기 칩 · 그래프 글자 | 종류를 색으로 가르는 자료 색(호기 색 `MACH_PAL` 과 같은 성격). 다만 TB500 호기 색은 `MACH_PAL` 과 다른 표다 |
| TB500 공정 · 장비 배지 | AOI 보라(`#ede9fe`/`#6d28d9`/`#c4b5fd`) · 재리뷰 분홍 · Camtek 초록 · KLA 파랑 · Scan 상태 테두리(`#fdba74` · `#fca5a5` · `#5eead4` · `#fcd34d`) | `styles.css:976 ~ 986` | 배지 바탕 · 글자 · 선이 팔레트 밖 색. 예외로 둘지, 3-3 상태색 · 중립 배지로 바꿀지 |
| Batch 그래프 계열 색 | 유휴 `#dfe5ec` · 대기 `#d69e2e` · 작업자 중단 `#7c8fb0` · 연쇄 `#f0b44c` · Defect 과다 `#9b4dca` · 중복 `#6ee7b7` | `batchData.ts:69 ~ 71`(+ 저장 결과 HTML `batchcharts.py` 와 같은 값이어야 함), Lot 창 `.story li.stop::before` | 그래프 계열을 가르는 자료 색 |
| Defect · Wafer Map 그림 쪽 | Defect 5-2 요약 숫자 · 5-3 격자 카드 테두리(`#d4a106` · `#0fa3a3` · `#e5383b` = 지도 상태 색), 사진 칸 검정 `#000000` · 사진 위 자막 `#000000cc`/`#00000099` · '사진 없음' 글 `#ffd2d2`, Wafer Map 편집기 맵 바탕 `#f3f5f8`(캔버스 칠 `WaferMap.tsx:99` 와 짝) | rev6 HTML · para-skin · styles.css:1282 | 지도 · 사진과 같은 색이어야 함 |

**B — 확인 없이 그대로 두는 것(가로 넘침)**: 넘침 '가로 스크롤'(표 · 목록 칸) · '잘림(…)'(말줄임) · TB500 Conder Scan 경로 입력 칸(긴 경로는 칸 안에서 밀림) · 복사 단추 글자 말림(`.cpb-roll` — 움직임 부품의 구조). 모두 일부러 만든 넘침이다.

## C — 규칙 부족 (DESIGN.md 보완, 소유자 결정)

| 항목 | 값 · 양 | 쓰는 곳 | 부족한 규칙 |
|---|---|---|---|
| 보조 단추 채움 | `#37474f12`(slate-800 7%) 257곳 · 54화면, 눌림 12%, Defect 범위 막대 채움 `#334d4d14`(8%) | `styles.css:1033` `button` · para-skin.css:209 | 10절은 '보조 단추 = grey-100 바탕'인데 실제는 반투명 덧칠(회색 바탕 위에서도 보이게, 11-24 구현). 토큰에 없음 |
| 원 모양 | `border-radius:50%` 164곳 · 40화면 | 단계 점 · ? 단추 · 라디오 · Defect 단계 번호 · 연결 배지 점 | 모서리 토큰에 '원'이 없음(r-full 999px 는 알약) |
| 18px 제목 | 머리 막대 'AOI Manager' · Defect Map 단계 제목(para-skin.css:53) · Wafer Map 편집 머리 제목 | | 10절은 '머리 막대 제목 18/700'인데 글자 9단에 18 이 없음 |
| 아이콘 글자 크기 | `›` 18px(Lot 목록 69곳) · ✓ 18px · 로고 'A' 22px · 이모지 · 빈 화면 그림 24px | `.ll-go` · `.doc-check` · `.brand-icon` · `.tour-entry-ic` · `.empty-symbol` | 9절 '아이콘 16(빈 화면 24)'은 SVG 아이콘 기준 — 글자로 그린 아이콘의 크기 규칙 없음 |
| 작업자 중단 배지 | `.bv span.st.so` 바탕 `#e7ecf4` · 글자 `#3f5373` | styles.css:644 | 3-3 상태표에 '작업자 중단'이 없음 |
| 페이지 가로 밀림 | Defect 분류 › 5-3 리스트, 폭 1100 에서 204px | `#c5one`(rev6 HTML · para-skin) | 값이 아니라 배치 문제(1280 이상은 없음). 13절 '화면 폭'의 최소 폭 규칙과 함께 정할 것 |

## 결정 (소유자 2026-12-01)

| 질문 | 결정 | 한 것 |
|---|---|---|
| ① 보조 단추 반투명 채움 | 추천안 — 지금 모양을 토큰으로 | DESIGN.md `fill` · `fill-hover` 추가, 10절 보조 단추 글 고침 |
| ② 동그라미 50% | 추천안 — 규칙에 추가 | DESIGN.md `r-circle: 50%`(6절 표 포함) |
| ③ 예외 4묶음(TB500 Layer · 호기 색, TB500 배지, Batch 그래프 계열 색, Defect · Wafer Map 그림 쪽) | **예외 없음** — "프로그램 전체 테마에 잘 녹아들어야 해" | DESIGN.md 1절에 '예외 아님' 적음. 화면마다 팔레트 · 역할 토큰으로 바꿔 전 · 후 확인 |
| ④ 눈에 띄는 A2 13곳 | 추천안 — 한 화면씩 바꾸고 전 · 후 사진으로 확인 | 화면마다 진행 |
| ⑤ 18px 제목 | 추천안 — 글자 단계에 18 추가 | DESIGN.md `title-l: 18px`, 4절 '10단' |
| ⑥ 글자로 그린 아이콘 크기 | 추천안 — 글자 단계에서 뺌, 크기 그대로 | DESIGN.md 9절, 감사 도구가 글자 크기를 안 셈 |
| ⑦ 작업자 중단 배지 | 추천안 — 정보 · 중립(grey-100 + slate-700) | 3-3 표 '정보 · 중립 · 작업자 중단' |
| ⑧ 가로 스크롤 | **창 폭 1100 이상에서는 최대한 없게, 더 좁을 때만 가로 스크롤 — 프로그램 전체** | DESIGN.md 13절 · 4절. 어느 열을 줄바꿈할지는 화면마다 전 · 후로 확인 |
| ⑨ 확인 방식(12-01 두 번째 세션) | **영역별로 묶어 확인**(약 6번) | 영역 하나를 다 고친 뒤 audit + 전 · 후 사진 한 번 |
| ⑩ Lot 창 시간순 요약 그래프 묶음 바탕(`#f3f6fa` · `#f4fbf7` 번갈아) | 추천안 — grey-50 · emerald-50 번갈아 | `BatchLotWindow.tsx` |
| ⑪ 3D 스캔 보라(글자 `#5b3fa0` · 바탕 `#f4f1fb` · `#efe9fb` · 선 `#d9d0f0` · 점 `#7c5cc4`) | 추천안 — 슬레이트 계열(slate-700 · slate-50 · slate-100 · slate-600) | Lot 창 그래프 · Lot 추적 3D 배지 · 묶음 테두리 · 이야기 점 |
| ⑫ Lot 창 그래프 나머지 · WPH `#31517c` | 추천안 — `#31517c` → slate-800 · 화살표 `#8193a8` → grey-500 · 공정 바뀜 글자 `#8a5a00` → amber-800 · 연쇄 `C_CHAIN #f0b44c` → amber-500 | 앱 + 저장 결과 HTML 그래프(`batchcharts.py`), 조사 범위 바뀜 안내 글(`#8a5a00`)도 amber-800 |
| ⑬ WPH 기간별 추이 선(하루 생산능력 `#2a9d8f` · Pass 장수 `#7b5ea7`) | 추천안 — amber-500 · grey-500 | 앱 + `batchcharts.py` |
| ⑭ WPH 1장 처리 시간 '로봇 이동 · 로딩 · 얼라인' 막대 `#9db7d9` | 추천안 — slate-100 | 앱 + `batchcharts.py` |
| ⑮ 개발자 기능 보라(바탕 `#f3eefc` · 선 `#d9c9f2` · 글자 `#3d2766` ~ `#5b3f8f`) | 추천안 — 주의 색(amber-50 · amber-500 · amber-800) | 켜짐 막대 · ? 설명 첫 상자 · 안내 상자 · 찾기 '개발자 기능' 배지 |
| ⑯ TB500 Layer 8색(`LPAL`) | 추천안 — RDL = 슬레이트, PI(PIDS · FS UBM) = 에메랄드, LAYERS 순서대로 진한 것부터(slate-800 · 700 · 600 · 500 / emerald-800 · 700 · 600 · 500). emerald-500 위 글자는 on-emerald | `Tb500.tsx` `LPAL` · `layerInk` |
| ⑰ TB500 호기 10색(`MPAL`) | ~~한 색(slate-700)~~ → **호기는 색으로 구분해야 함**(소유자 12-01 사진 보고): Batch 와 같은 호기 색표 `MACH_PAL`(DESIGN.md 1절 '호기 색' 예외). 한 Lot 안 호기 이름순으로 색을 줌(Batch 화면과 같은 호기 = 같은 색은 아님) | `Tb500.tsx` `MPAL = MACH_PAL` · 요약 칸 = 호기 색 16% 바탕 + 테두리 · 글자, `.tb5-mchip` 글자 = 호기 색 |
| ⑱ TB500 공정번호 배지(AOI 보라 · Review 분홍) | 추천안 — 둘 다 중립: AOI = slate-50 · slate-100 · slate-700, Review = 흰 바탕 · grey-300 · grey-700 | `.tb5-proc` |
| ⑲ TB500 나머지 | 추천안 — 장비 배지 Camtek = 에메랄드 · KLA = 슬레이트, 스캔 상태 = 3-3 표(일부 Pass · 재스캔 = 주황, 작업자 중단 = 중립), '재스캔' 종류 배지 = 중립, wafer 판정 글자 = Batch 와 같게(재스캔 Pass amber-800 · 중복 Pass slate-700), Lot History 큰 숫자 22 → 30 · 창 제목 18 → 20, 조회 결과 표 = 창 폭 1280 미만에서 최소 폭 풀고 머리글 · '호기 · 스캔 시각' 줄바꿈 | `styles.css` `.tb5*` |
| ⑳ Defect 상태 색(5-2 숫자 · 5-3 카드 띠 · 지도 점 · 범례, 종전 `#0fa3a3` · `#d4a106` · `#e5383b`) | **지도 포함 모두 팔레트로**(소유자 12-01) — 둘 다 = emerald-500 · 한쪽만 = amber-500 · 사진 없음 = red-600, DESIGN.md 1절 'Defect 지도 캔버스 색' 예외 삭제 | `para-skin.css` `:root{--keep;--new;--gone}`(rev6 HTML 은 그대로, 캔버스도 이 변수를 읽음) |
| ㉑ Defect 사진 칸 바탕 · 자막(검정 · 검정 60 ~ 80%) | **slate-900 계열**(소유자 12-01) — 바탕 `#263238`, 자막 slate-900 80% · 60% | `para-skin.css` `.rvimgs figure` · `.g5 .gi` · figcaption · 격자 카드 표시 |
| ㉒ 5-3 폭 1100 페이지 밀림(204px) | **페이지 밀림만 고침**(소유자 12-01) — 목록 칸 안 가로 스크롤은 그대로 | rev6 `@media (max-width:1100px){.vgrid,.big2{1fr}}` 의 `1fr` 이 내용만큼 늘어남 → para-skin 에서 `minmax(0,1fr)` |
| ㉓ Defect Map 집합(영역) 색 15개(`REG_PAL`, 파랑 · 빨강 · 청록 · 노랑 · 보라 …) | **원본 HTML 도 고침**(소유자 12-01, 색표 그림 보고 '이대로'): slate-800 · red-600 · emerald-500 · amber-500 · slate-500 · orange-500 · emerald-800 · amber-800 · grey-500 · grey-700 · red-700 · emerald-700 · grey-900 · slate-600 · emerald-200. 스캔 2 ~ 3개(영역 1 ~ 7)는 잘 갈리고 4개(8 ~ 15)는 비슷한 색이 있음 — 소유자 알고 고름 | 프로그램 안 rev6 HTML `REG_PAL` + '관계없는 영역' 회색 `#9aa3b2` · `#b8bfcc` · 칠 [150,160,175] → grey-400, '사진 없음' 작은 그림 검정 · `#ffd2d2` → slate-900 · red-50. ccr 원본 브랜치(`ccr-7401b37d-bwze1e`)는 원격에 없어 못 고침 |
| ㉔ 머리 막대 반투명(연결 배지 바탕 emerald-500 18% · 회사 탭 / 공통 탭 구분선 white 25%) | **규칙에 더함**(소유자 12-01) — 어두운 머리 막대 · 탭 줄 위의 팔레트 색 반투명은 허용 | DESIGN.md 1절 · `design_audit.mjs`(main 밖의 팔레트 색 반투명은 세지 않음) |
| ㉕ 감사가 안 여는 화면 | **감사 도구를 넓혀 열고 고침**(소유자 12-01 '1번') | `design_audit.mjs` `extras` · Wafer Map 저장 창 · 비교 · 업데이트 알림 창 — 화면 61 → 103개 |
| ㉖ Wafer Map 맵 위 표시 색(바뀐 Die `#E11D48` · 사각형 점선 `#2563EB`) | **예외로 둠**(소유자 12-01) — 어떤 Bin Code 색 위에서도 보여야 함 | DESIGN.md 1절, 감사는 `.wme-red` 글을 셈에서 뺌 |
| ㉗ Commonality 이탈 칸(`#fff2cc` · `#392b0b`) · 이슈 Lot 줄(`#fff7d6`) | **주의 색(amber)으로**(소유자 12-01) | `.cm-outlier` = amber-50 · amber-800, `tr.fail-row` = amber-50 |
| ㉘ Recipe 색상 변경 창 미리보기 칸 | **자료 색이라 그대로**(소유자 12-01) — 모서리만 r-s | 감사는 `.color-preview` 바탕을 셈에서 뺌 |
| ㉙ 양식 편집기 Alg 묶음 6색(파랑 · 초록 · 주황 · 보라 · 청록 · 분홍) | **팔레트 6쌍**(소유자 12-01): slate-50/slate-600 · emerald-50/emerald-600 · amber-50/amber-500 · grey-50/grey-500 · red-50/orange-500 · emerald-100/emerald-800 | `FormEditor.tsx` `ALG_TINTS` · `ALG_BARS` |
| ㉚ 레시피 비교 ③ 막대 'B가 더 많이 잡은 wafer'(`#b7791f` + 흰 숫자, 앱 `.cmp-stack .up` · 결과 HTML `UP`) | **후보 3**(소유자 12-01, 후보 그림 보고): amber-500 막대 + 진한 숫자 grey-900(대비 6.7 — 흰 숫자는 2.2) | `styles.css` `.cmp-stack .up` · `recipecompare.py` `UP` · 막대 숫자 색 |
| ㉛ 색 대비(작업 2): Lot 창 오류 지도 '버린 시도' 칸 · 범례 견본 `.c-drop`(2.59 : 1) | **지금 그대로**(소유자 12-02) — 일부러 흐리게 그린 견본 | DESIGN.md 1절 예외, 대비 측정에서 뺌 |
| ㉜ 색 대비: TB500 호기 칩 글자(호기 색, 2.97 ~ 3.32) | **추천대로**(소유자 12-02 Q1): 글자 = text-1, 호기 색 = 점과 테두리 | `styles.css` `.tb5-mchip` |
| ㉝ 색 대비: TB500 Layer 칩 흰 글자(slate-500 4.37, emerald-600 3.76) | **예외 없이**(소유자 12-02 Q2, 후보 A): RDL = slate-900, 800, 700, 600 · PI = emerald-800, 700, 500, 200(뒤 둘은 진한 글자) | `Tb500.tsx` `LPAL` · `layerInk` |
| ㉞ 색 대비: Defect 분류 5-2 큰 숫자(둘 다 emerald-500 2.53, 한쪽만 amber-500 2.19) | **후보 A**(소유자 12-02): 숫자만 진한 단계(emerald-700, amber-800), 지도 점과 범례는 ⑳ 그대로 | `para-skin.css` `.kpi.keep b` · `.kpi.new b` |
| ㉟ 레시피 이름 구분 기호(`Job · Recipe(s)`, 화면 글이면서 레시피를 찾는 이름표) | **그대로 유지**(소유자 12-02) — 중간점 금지 규칙의 유일한 예외 | 중간점 일괄 수정 때 이것만 남김 |

## 고친 순서 · 결과

| 날짜 | 영역 | 고친 것 | audit 전 → 후 |
|---|---|---|---|
| 12-01 | 규칙 반영(①②⑤⑥) | 감사 도구가 새 토큰 · 아이콘 규칙을 앎 | 전체: 배경색 394 → 137 · 글자 크기 180 → 81 · 모서리 326 → 162 (값은 그대로, 규칙 안으로 들어옴) |
| 12-01 | Batch Report 분석 › **Lot 추적** | `.ll-zero` 0 값 글자 → text-3(A2) · `.ll-count` 숫자 26 → 30(A2) · 목록 제목 19 → 20 · 호기 칩 글자 → slate-700 · 'Pass하지 못한 wafer' 배지 → red-50 · 작업자 중단 배지(so · sd) → grey-100 + slate-700(⑦) · 분절 틀 → grey-200 · ⚙ 단추 → grey-50 · grey-300 · 범례 · 막대 · 탭 밑줄 모서리 → r-xs · 그래프 '재스캔으로 완료' 색 `#d69e2e` → amber-500(3-3, 저장 결과 HTML `batchcharts.py` · `batchsaved.py` 도) · **창 폭 1280 미만에서 표 머리글만 줄바꿈**(⑧) | Lot 추적 383 → 0, 가로 스크롤(1100) 153px → 0. 같은 CSS 를 쓰는 다른 Batch 화면도 함께 줄어듦(가동률 17 → 8 · Lot 창 31 → 19 등) |
| 12-01 | Batch Report 분석 › **가동률**(전체 · 호기 탭 · 24시간 시간표) | 큰 숫자 26 → 30(A2) · 호기 탭 작은 글자 → 11 · 그래프 계열 색(③): 유휴 `#dfe5ec` → grey-200 · 작업자 중단 그 외 `#7c8fb0` → grey-500 · Defect 과다 `#9b4dca`(보라) → slate-700 (앱 `batchData.ts` · 저장 결과 HTML `batchcharts.py` · `batchsaved.py` 같은 값, Lot 창 `.story` 점도) · 24시간 시간표 격자 · 줄무늬 → grey-100 · grey-300 · grey-50. 감사 도구: 그래프(SVG) 칠 · 선 색도 셈, 24시간 시간표 보기도 엶 | 가동률 17 → 0 · 18 → 0, 24시간 시간표 0 |
| 12-01 | Batch Report 분석 **나머지**(Lot 창 · WPH · 레시피 비교 · 찾기 2/4 ~ 4/4 · 조사 범위) | Lot 창: 오류 지도 칸(A1) · 구분선 → line-strong · 제목 22 → 20 · 창 모서리 16 → r-xl · 지도 머리 작은 글자 9.17 → 11 · 시간순 그래프(⑩ ~ ⑫, 3D ⑪). WPH: `.lv.dn` → grey-200 · capgrp 선 → line · capbar → r-s · `#31517c` → slate-800 · 추이선(⑬) · 로봇 이동 막대(⑭). 레시피 비교 점선 · 찾기 묶음 선 → line-strong · 머리 시각 → on-brand-2 · 레시피 탭 small → 11 · 단계 막대 → r-xs · 선택 막대 → r-m. 개발자 기능 보라 → amber(⑮). 저장 결과 HTML 그래프(`batchcharts.py`)도 같은 값. 커밋 `92357b4` | Lot 창 20 → 0 · WPH 5 → 0 · 레시피 비교 2 → 0 · 찾기 3 → 0 · 2/4 4 → 0 · 3/4 14 → 0 · 4/4 7 → 0 (1100 열 기준). 같은 CSS 로 Recipe 관리 4화면 · Commonality 11 → 5 · Color·Gray 5 → 0 · Mini 2화면도 줄어듦. 감사가 안 여는 것: 3D Lot · 개발자 기능 켜짐 · WPH 추이 · 1장 처리 시간 막대 — 사진에 안 나옴 |
| 12-01 | **TB500 Review 조회**(조회 결과 · Lot History 창 · Batch Report 창, Mini 같음) | ⑯ ~ ⑲ 대로. 표 가로 스크롤: 창 폭 1600 미만에서 표 최소 폭(1180) 풀고 머리글 · 호기 · 스캔 시각 줄바꿈, 글 칸 최소 폭(Lot 폴더 130 · 하위 폴더 120 — 종전 180 은 `min-width:0` 에 눌려 안 먹던 값) · Lot History 단추 줄바꿈 막음, 1280 미만에서 경로 단추 위아래. 커밋 `58ccbaa` + 이 커밋 | 조회 결과 40 → 0 · Lot History 창 16 → 0 · Batch Report 창 2 → 0, 가로 스크롤 1100 331px · 1280 151px → 0. 소유자(12-01): 호기 색 구분 필요 · KLA 사진 없음 → 호기 = `MACH_PAL`(⑰), 감사 자료에 KLA · 호기 4대 · Layer 3개 · 재스캔 · 작업자 중단을 더해 다시 찍음(같은 자료로 전 61 → 후 0). 남은 넘침 = Conder Scan 경로 입력 칸 잘림(B, 그대로) |
| 12-01 | **Defect 분류 5-1 ~ 5-3 + Defect Map Step 1 ~ 4**(Mini 같음) | ⑳ ~ ㉓ 대로. `para-skin.css` 끝 '디자인 감사 정리' 층: 상태 색 `:root{--keep;--new;--gone}` · 자리표시 text-3 · 돋보기 칠 없음 · 사진 칸 slate-900 계열 · 격자 카드 표시 11px · r-xs · 5-2 큰 숫자 30 · 단계 번호 r-full · 범위 막대 fill · fill-hover · '사진 없음' 글 red-50 · 집합 색 칸 r-xs · 창 폭 1100 `.vgrid` · `.big2` = minmax(0,1fr). rev6 HTML: 집합 색 `REG_PAL` · 관계없는 영역 grey-400 · '사진 없음' 그림 | Defect 분류 1100 열: 17 · 17 · 25 · 21 · 25 → 0, Defect Map Step 1 · 3 · 4: 2 · 21 · 21 → 0 (Mini 같음). 5-3 폭 1100 페이지 가로 밀림 204px → 0(목록 칸 안 스크롤만 남음). 남은 넘침 = 목록 칸 안 가로 스크롤(5-1 · 5-2 · 5-3 · Step 3 · 4 목록, 소유자 '그대로') |
| 12-01 | **Wafer Map 수정하기 › 편집** | 글자 12.5 → 13px(`.wme-codes span` · `.wme-dlg-h p` · `.wme-label` · `.wme-mini`, A1) · 맵 바탕 `#F3F5F8` → grey-50(`.wme-canvas` + `WaferMap.tsx` 캔버스 칠, ③). 저장 PNG 그림 색은 그대로(1절 'Wafer Map 그림 색') | 편집 49 → 0. 남은 넘침 = 코드 목록 긴 이름 말줄임(…, 종전부터, 글자가 0.5px 커져 10px 더 잘림). 감사가 저장 창 · 비교 화면은 안 엶 |
| 12-01 | **나머지**(Commonality 조사 · 설정 · 머리 막대 공통, Mini 같음) | A1: `.cm-files` · `.cm-file` 선 → grey-200 · 작은 글 grey-600 12px · textarea 13px(`commonality.css`) · `td.hint small` 10 → 11 · `.sbk` 켜짐 바탕 → emerald-50. A2(④): 연결 배지 글자 · 업데이트 창 선 `#a7f3d0` → emerald-200 · 둘러보기 칸 · `.bv .intro` 선 `#cfe7dc` → emerald-100. ㉔ 머리 막대 반투명 = 규칙 | **감사 전체 0**(글자색 · 배경색 · 테두리색 · 글자 크기 · 모서리). 남은 것 = 가로 넘침(목록 칸 안 스크롤 · 말줄임 · TB500 Conder 경로 칸 잘림 — 모두 종전 결정대로 그대로). 감사가 안 여는 화면에는 아직 팔레트 밖 색이 있음(아래 절) |
| 12-01 | **저장 결과 HTML**(분석 · Lot 추적 · 가동률 대시보드 · WPH 통합 — 감사 도구가 이 PC 로컬 폴더의 결과 파일을 열어 지표 단추마다 읽음) | 글자 12.5 → 13 · 11.5 → 12 · 10.x → 11(small 최소 11), 모서리 2 · 3 · 5 → 4(막대 6), 같은 부품은 앱 값 그대로(상태 배지 · 묶음 배지 · 칩 · 막대 바탕 · 그래프 글자 · 표 선 · 합계 줄, `#31517c` → slate-700, `#8a5a00` → amber-800, 보라 `.c-s` → grey-100 · grey-700, 정보 상자 slate-50 · slate-100), 거의 같은 색(거리 16 이하)은 가장 가까운 토큰, WPH 통합 HTML 옛 변수 · 레시피 비교 결과 HTML 도 같은 표 | 결과 HTML 9화면: 글자색 4 · 배경색 4 · 테두리색 2 · 글자 크기 6 · 모서리 3 값 → **0**. 레시피 비교 결과 HTML 은 시험 자료에 레시피가 1개라 감사가 못 엶(같은 값으로 바꿈, 사진 없음). 옛 지표 그래프 색표(`batchreport_output` CHAR_COLOR 등)는 지금 결과 파일에 안 나와 그대로 |

## ~~감사가 안 여는 화면에 남은 값~~ (12-01 — 위 ㉕ 로 감사가 열어 고침. 아래는 그때의 정적 목록, 기록용)
 (12-01 정적 검색 · 다음 차례 후보)

`frontend/src/*.css` · `*.tsx` 를 글자로 훑어 팔레트 · 호기 색 밖 hex 를 찾은 것(감사는 화면을 열어야 세므로 이 값들은 0 에 안 잡힌다). 소유자에게 '감사 도구를 넓혀 열고 고칠지 / 가까운 토큰으로 바로 바꿀지' 물을 것.
- 설명 창 `.bv .qhelp`(lead · formula · calc 바탕 · 선), 둘러보기 `.tour-body code` · `.tour-dots i`, 개발자 안내 `.bv .devbar.info`, Lot 창 묶음 `.bv .lw-sec` · `.bgroup.g3d` · 합계 줄 `tr.total`
- 업데이트 창 `.changelog` 바탕 · 결과 `td.hot`, 경고 · 안내 상자 `.warn-box` · `.guide-box`, `kbd`, `.progress-bar` · `.progress3`, `.log-box` 글자(두 곳), `.current-settings` 바탕
- Batch: `tr.clickable:hover` · `span.st.out` · `.c-n` · `tr.outside` · `.caprow.sel` · `.capgrp.has` · `tr.grouphead.job` · `.cmp-stack .up` · `.lotlist` 띠 색(`--ll`) · `.ll-seg` 점 · `.ll-tg` · `.mbox.demo .ms` · `.cache-drop` 점선, 초점 그림자 `#10b98126`, 창 가림막 `#1f293766`(scrim 42% 와 다름)
- KLA `.kla-slot td`, 설정 `.sbk-kind.main` · `.sbk-dot` 그림자, Recipe 편집기 `.editor-grid:focus`(옛 라임 `#a3e63588`) · `tr.fail-row`(`#fff7d6`) · Recipe.tsx `#fff2cc` · `#c9d0d2`, FormEditor.tsx 묶음 색 6쌍, Documents.tsx · Recipe.tsx `#111827`
- Wafer Map 편집 `.wme-red`(`#E11D48`), 캔버스 글자 · Notch(`#1F2A37` · `#334155` · `#2563eb` · `#e11d48`, 1절 'Wafer Map 그림 색' 예외로 볼지 확인), ColorGray.tsx Crop 표시(`#ff2d2d` · `#ffd23f`), batchData.ts `#6ee7b7`(그래프 '중복' 색 — B 질문 때 남김)
- Recipe 비교표 `.comparison-group*` 는 1절 예외(그대로)
| 12-01 | **감사가 안 열던 창 · 단계**(㉕ — 감사 도구를 넓혀 화면 61 → 103개) | ㉖ ~ ㉙ 대로 + A1: 설명 창 정보 상자 = slate-50 · slate-100 · slate-800 · 계산 상자 = emerald-50 · emerald-100 · 식 글자 = slate-900, WPH 합계 줄 grey-50 · grey-300 · 묶음 머리 grey-200 · 고른 줄 grey-50 · 묶음 바탕 white, 막대 · 색 칸 모서리 3 · 2px → r-xs, Lot 목록 띠(중복 slate-600 · Batch Report grey-500), 튜토리얼 점 grey-200, Recipe 업데이트 결과 바뀐 개수 red-700, `small` 최소 11px(브라우저 기본 10 · 10.83px — `small{font-size:max(11px,.8333em)}`) | 새로 연 42개 화면: 글자색 5 · 배경색 13 · 테두리색 4 · 글자 크기 2 · 모서리 3 값(요소 216개) → **전체 0**. 남은 것 = 가로 넘침(목록 칸 안 스크롤 · 말줄임, 종전 결정대로) · 마우스 올림 · 초점 · 그림자 색은 감사가 안 셈 |
