# 디자인 감사 — DESIGN.md 토큰 밖 값

자동 생성 = `tools/design_audit.mjs` (2026-12-01 08:31 UTC · 커밋 336d37d 2026-12-01). 다시 만들기:

```bash
PARA_TEST_NODE_MODULES=/opt/node-tools/node_modules CODEX_PRIMARY_RUNTIME_PYTHON=python3 node tools/design_audit.mjs
```

시험 자료(`tests/desktop_browser_fixture.py`)로 진짜 로컬 서버를 띄워, 맨 위 탭 · 기능 탭 · 하위 탭(3단까지)과 Mini 창을 폭 1100 · 1280 · 1920(높이 1000)에서 열고
화면의 모든 보이는 요소(+ `::before` · `::after` · 자리표시 글, Defect 분석은 Shadow DOM 안까지)를 읽었다. 앱 코드는 바꾸지 않았다(누르기 · 읽기만).
자료가 있어야 보이는 화면(Batch Report 조사 결과 · Lot 창 · 찾기 2/4 ~ 4/4, TB500 조회 결과 · Lot History · Batch Report 창, Defect 분류 5-1 ~ 5-3, Defect Map Step 1 ~ 4, Wafer Map 목록 · 편집)은 시험 자료를 넣고 읽었다.
아직 안 여는 화면: KLA 자재 찾기 결과 · Commonality 조사 단계 · Recipe 수집 · 편집 단계 · 자동 분석 설정 창 등(그 화면에만 있는 값은 이 감사에 안 나온다).

## 기준 (DESIGN.md 머리말)

- 팔레트 32색: slate-900 `#263238` · slate-800 `#37474f` · slate-700 `#455a64` · slate-600 `#546e7a` · slate-500 `#607d8b` · slate-100 `#cfd8dc` · slate-50 `#eceff1` · emerald-800 `#0b5e46` · emerald-700 `#047857` · emerald-600 `#0d9668` · emerald-500 `#10b981` · emerald-200 `#a7e0cb` · emerald-100 `#d6f2e6` · emerald-50 `#eafaf3` · on-emerald `#04231a` · grey-900 `#1f2937` · grey-700 `#425872` · grey-600 `#5f6b7a` · grey-500 `#7a8798` · grey-400 `#94a3b8` · grey-300 `#cfd8e3` · grey-200 `#e6ebf0` · grey-100 `#eef2f4` · grey-50 `#f7f9fb` · white `#ffffff` · red-700 `#a33820` · red-600 `#c2410c` · red-50 `#fdecea` · amber-800 `#79471c` · amber-500 `#e0a526` · amber-50 `#fff4e7` · orange-500 `#e0704b` — 채널마다 ±1 은 같은 색으로 봄
- 덧칠 토큰(위반 아님): hover `rgba(38,50,56,.05)` · press `rgba(38,50,56,.10)` · scrim `rgba(31,41,55,.42)` — 이 두 바탕색(38,50,56 · 31,41,55)에 투명도를 준 색은 모두 덧칠로 봄
- 글자 9단: display 28 · h2 20 · h3 16 · title 15 · body 14 · body-s 13 · caption 12 · caption-s 11 · kpi 30 (px)
- 모서리: r-xs 4 · r-s 6 · r-m 10 · btn-l 12 · btn-s 8 · r-l 14 · r-xl 20 · r-full 999 (px). 0 = 모서리 없음(위반 아님)

## 세는 방법

- **글자색 · 글자 크기** = 글자가 직접 들어 있는 요소(+ 글 입력 칸 · select)만. SVG 글자는 `fill` 을 글자색으로 봄.
- **배경색** = 투명(alpha 0)이 아닌 것. **테두리색** = 선 굵기 > 0 이고 선 모양이 none · hidden 이 아닌 변만.
- **모서리** = 바탕 · 선 · 그림자 · 그림 · 넘침 자르기 · 입력 칸처럼 모서리가 보이는 상자만. 모서리 값이 여러 개면(`10px 10px 0 0`) 토큰 밖 값만 셈. `50%` 는 토큰 밖으로 셈(원 · 알약 = r-full 999px 로 바꿀 수 있음).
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

제외한 수(모든 화면 × 세 폭 합): 비교표 요소 8076 · 호기 색 값 6 · canvas 33 · 지도 · 범례 색 칸 162.

## 요약

화면 60개(전체 48 · Mini 12) × 폭 3. main 밖(머리 막대 · 탭 줄 · 토스트)은 판마다 '0. 공통' 하나로 셈(화면 수 1).

| 항목 | 토큰 밖 값 수 | 나온 화면 수(최대) | 요소 수 합 |
|---|---:|---:|---:|
| 글자색 | 18 | 9 | 451 |
| 배경색 | 26 | 54 | 394 |
| 테두리색 | 16 | 10 | 50 |
| 글자 크기 | 11 | 13 | 180 |
| 모서리 | 8 | 49 | 326 |
| 가로 넘침 | — | 19 | 125 |

요소 수 합 = 화면마다 세 폭 중 가장 많은 수를 더한 것.

### 글자색 — 모든 화면 (요소 수 순)

| 값 | 가까운 토큰 | 화면 수 | 요소 수 | 대표 선택자 |
|---|---|---:|---:|---|
| `#b6c1cd` | emerald-200 #a7e0cb (거리 34) | 1 | 262 | `tbody > tr.clickable > td.num.ll-zero` ×194<br>`tr.clickable > td > span.ll-zero` ×68 |
| `#757575` | grey-600 #5f6b7a (거리 25) | 9 | 78 | `[Defect 분류] #bigFltIn > label.rng > input::placeholder` ×48<br>`[Defect Map] div.fb.frng > label.rng > input::placeholder` ×16<br>`[Defect Map] div.row > label > input::placeholder` ×4 |
| `#3f5268` | slate-700 #455a64 (거리 11) | 1 | 69 | `td > span.ll-mach > span` ×69 |
| `#3f5373` | grey-700 #425872 (거리 6) | 2 | 13 | `td > span.ll-pills > span.st.so` ×12<br>`ol.story > li.stop > span.st.so` |
| `#6b7c90` | slate-500 #607d8b (거리 12) | 2 | 4 | `g > text > tspan.sub2` ×2<br>`tr > th.gsep > small` ×2 |
| `#d6e0ec` | grey-300 #cfd8e3 (거리 14) | 1 | 4 | `div.group > div.gh > span.meta` ×4 |
| `#6d28d9` | grey-500 #7a8798 (거리 116) | 1 | 3 | `tr > td > span.tb5-proc.aoi` ×2<br>`tr.tb5-rowneed > td > span.tb5-proc.aoi` |
| `#be185d` | red-700 #a33820 (거리 74) | 1 | 3 | `tr > td > span.tb5-proc.review` ×2<br>`tr.tb5-rowneed > td > span.tb5-proc.review` |
| `#15803d` | emerald-700 #047857 (거리 32) | 2 | 3 | `tr > td > span.tb5-equip.camtek`<br>`tr.tb5-rowneed > td > span.tb5-equip.camtek`<br>`ol.tb5-hlist > li.tb5-hrow > span.tb5-equip.camtek` |
| `#a7f3d0` | emerald-200 #a7e0cb (거리 20) | 2 | 2 | `span.topbar-right > span.connection-box > span.connection.connected` ×2 |
| `#4b5d7d` | grey-700 #425872 (거리 15) | 1 | 2 | `div.keys > span > i.c-s`<br>`tbody > tr > td.c-s.gsep` |
| `#d4a106` | amber-500 #e0a526 (거리 34) | 1 | 2 | `[Defect 분류] #b5sum > div.kpi.new > b` ×2 |
| `#5c6c82` | grey-600 #5f6b7a (거리 9) | 1 | 1 | `label.cm-file > span > small` |
| `#0fa3a3` | emerald-500 #10b981 (거리 41) | 1 | 1 | `[Defect 분류] #b5sum > div.kpi.keep > b` |
| `#e5383b` | orange-500 #e0704b (거리 58) | 1 | 1 | `[Defect 분류] #b5sum > div.kpi.gone > b` |
| `#ffd2d2` | red-50 #fdecea (거리 35) | 1 | 1 | `[Defect Map] #p4Color > div.ph` |
| `#2563eb` | slate-500 #607d8b (거리 116) | 1 | 1 | `svg > g > text.sv-m` |
| `#1d4db7` | grey-700 #425872 (거리 79) | 1 | 1 | `ol.tb5-hlist > li.tb5-hrow > span.tb5-mchip` |

### 배경색 — 모든 화면 (요소 수 순)

| 값 | 가까운 토큰 | 화면 수 | 요소 수 | 대표 선택자 |
|---|---|---:|---:|---|
| `#37474f12` | slate-800 #37474f (거리 0) · 팔레트 색 반투명 | 54 | 257 | `tr > td > button` ×23<br>`section.panel > div.section-heading > button` ×19<br>`div.open-path > div.open-actions > button` ×13 |
| `#334d4d14` | slate-800 #37474f (거리 7) | 8 | 32 | `[Defect 분류] label.rng > span.prs.off > i.prs-fill` ×20<br>`[Defect Map] label.rng > span.prs.off > i.prs-fill` ×7<br>`[Defect 분류] label.rng > span.prs > i.prs-fill` ×4 |
| `#fde4dc` | red-50 #fdecea (거리 16) | 4 | 19 | `td > span.ll-pills > span.st.open` ×13<br>`div.jf-chips > button.jf-chip > span.st.open` ×2<br>`div.lw-head > span > span.st.open` |
| `#e7ecf4` | grey-200 #e6ebf0 (거리 4) | 2 | 13 | `td > span.ll-pills > span.st.so` ×12<br>`ol.story > li.stop > span.st.so` |
| `#f4f7fa` | grey-50 #f7f9fb (거리 4) | 10 | 10 | `section.panel > div.mhead > button.gear` ×8<br>`div.bv.kla-find > div.mhead > button.gear` ×2 |
| `#dfe5ec` | grey-200 #e6ebf0 (거리 10) | 2 | 7 | `div.prow > span.stack > span` ×3<br>`article.kq.k2 > span > i.sw` ×2<br>`div.lgd > button > i` ×2 |
| `#000000` | on-emerald #04231a (거리 44) | 4 | 7 | `[Defect 분류] #c5Color`<br>`[Defect 분류] #c5Gray`<br>`[Defect 분류] #c5grid > div.g5.st-ok > div.gi` |
| `#fff5f4` | grey-50 #f7f9fb (거리 11) | 1 | 7 | `tbody > tr.tb5-rowneed > td` ×3<br>`tbody > tr.tb5-rowneed > td.tb5-sname`<br>`tbody > tr.tb5-rowneed > td.tb5-layer` |
| `#00000099` | on-emerald #04231a (거리 44) | 3 | 6 | `[Defect 분류] div.g5.st-ok > div.gi > div::before` ×2<br>`[Defect Map] #p3Color > figcaption`<br>`[Defect Map] #p3Gray > figcaption` |
| `#e8f7f0` | emerald-50 #eafaf3 (거리 5) | 2 | 5 | `tbody > tr > td.c-p` ×2<br>`div.keys > span > i.c-p`<br>`div.keys > span > i.c-p.c-pick` |
| `#ede9fe` | grey-100 #eef2f4 (거리 13) | 1 | 3 | `tr > td > span.tb5-proc.aoi` ×2<br>`tr.tb5-rowneed > td > span.tb5-proc.aoi` |
| `#fce7f3` | red-50 #fdecea (거리 10) | 1 | 3 | `tr > td > span.tb5-proc.review` ×2<br>`tr.tb5-rowneed > td > span.tb5-proc.review` |
| `#dcfce7` | emerald-100 #d6f2e6 (거리 12) | 2 | 3 | `tr > td > span.tb5-equip.camtek`<br>`tr.tb5-rowneed > td > span.tb5-equip.camtek`<br>`ol.tb5-hlist > li.tb5-hrow > span.tb5-equip.camtek` |
| `#ffedd5` | amber-50 #fff4e7 (거리 19) | 3 | 3 | `td.tb5-hits > span.tb5-hit > span.tb5-scan.part`<br>`li.tb5-hrow > div.tb5-hw > span.tb5-scan.part`<br>`div.tb5-wbody > p > span.tb5-scan.part` |
| `#10b9812e` | emerald-500 #10b981 (거리 0) · 팔레트 색 반투명 | 2 | 2 | `span.topbar-right > span.connection-box > span.connection.connected` ×2 |
| `#ffffff40` | white #ffffff (거리 0) · 팔레트 색 반투명 | 2 | 2 | `div.app > nav.vendor-tabs > button.common::before`<br>`div.app > nav.vendor-tabs > button.active.common::before`<br>`div.app.edition-mini > nav.vendor-tabs > button.common::before` |
| `#e7eef7` | grey-200 #e6ebf0 (거리 8) | 1 | 2 | `div.caprow.sub > button.linklike.cl > span.lv.dn`<br>`div.keys > span > span.lv.dn` |
| `#fdeae5` | red-50 #fdecea (거리 5) | 2 | 2 | `div.keys > span > i.c-e`<br>`tbody > tr > td.c-e` |
| `#eceff6` | grey-100 #eef2f4 (거리 4) | 1 | 2 | `div.keys > span > i.c-s`<br>`tbody > tr > td.c-s.gsep` |
| `#000000cc` | on-emerald #04231a (거리 44) | 1 | 2 | `[Defect 분류] #c5Color > figcaption`<br>`[Defect 분류] #c5Gray > figcaption` |
| `#f4fbf8` | grey-50 #f7f9fb (거리 5) | 2 | 2 | `div.subtab-body > div.kla-settings > div.sbk.on` ×2 |
| `#d69e2e` | amber-500 #e0a526 (거리 15) | 1 | 1 | `div.lgd > button > i` |
| `#e8edf2` | grey-200 #e6ebf0 (거리 3) | 1 | 1 | `section.lotlist.lt-lots > div.ll-tools > div.ll-seg` |
| `#fdf3df` | amber-50 #fff4e7 (거리 8) | 1 | 1 | `div.keys > span > i.c-c` |
| `#f3f5f8` | grey-50 #f7f9fb (거리 6) | 1 | 1 | `div.wme > div.wme-body > div.wme-canvas` |
| `#0f766e` | emerald-700 #047857 (거리 26) | 1 | 1 | `ol.tb5-hlist > li.tb5-hrow > span.tb5-lchip` |

### 테두리색 — 모든 화면 (요소 수 순)

| 값 | 가까운 토큰 | 화면 수 | 요소 수 | 대표 선택자 |
|---|---|---:|---:|---|
| `#c9d6e3` | grey-300 #cfd8e3 (거리 6) | 10 | 10 | `section.panel > div.mhead > button.gear` ×8<br>`div.bv.kla-find > div.mhead > button.gear` ×2 |
| `#cfe7dc` | slate-100 #cfd8dc (거리 15) | 10 | 10 | `div > section.panel > div.tour-entry` ×10 |
| `#c9d4e2` | grey-300 #cfd8e3 (거리 7) | 1 | 4 | `section.panel > div.groups > div.group` ×4 |
| `#b8c6d4` | slate-100 #cfd8dc (거리 30) | 1 | 3 | `thead > tr > th.gsep` ×2<br>`tbody > tr > td.c-s.gsep` |
| `#c4b5fd` | grey-300 #cfd8e3 (거리 45) | 1 | 3 | `tr > td > span.tb5-proc.aoi` ×2<br>`tr.tb5-rowneed > td > span.tb5-proc.aoi` |
| `#f9a8d4` | slate-100 #cfd8dc (거리 64) | 1 | 3 | `tr > td > span.tb5-proc.review` ×2<br>`tr.tb5-rowneed > td > span.tb5-proc.review` |
| `#86efac` | emerald-200 #a7e0cb (거리 48) | 2 | 3 | `tr > td > span.tb5-equip.camtek`<br>`tr.tb5-rowneed > td > span.tb5-equip.camtek`<br>`ol.tb5-hlist > li.tb5-hrow > span.tb5-equip.camtek` |
| `#fdba74` | amber-500 #e0a526 (거리 86) | 3 | 3 | `td.tb5-hits > span.tb5-hit > span.tb5-scan.part`<br>`li.tb5-hrow > div.tb5-hw > span.tb5-scan.part`<br>`div.tb5-wbody > p > span.tb5-scan.part` |
| `#dfe6ee` | grey-200 #e6ebf0 (거리 9) | 1 | 2 | `div.chartcard > div.caprows > div.capgrp`<br>`div.caprows > div.capgrp > div.capjob` |
| `#cdd7e1` | grey-300 #cfd8e3 (거리 3) | 1 | 2 | `div.cmp-grid > div.cmp-groups > div.cmp-box.a`<br>`div.cmp-grid > div.cmp-groups > div.cmp-box.b` |
| `#fca5a5` | slate-100 #cfd8dc (거리 87) | 2 | 2 | `td.tb5-hits > span.tb5-vsum > span.tb5-scan.none`<br>`summary > span.tb5-vsum > span.tb5-scan.none` |
| `#dce3ed` | grey-200 #e6ebf0 (거리 13) | 1 | 1 | `section.panel > div.step-body > div.cm-files` |
| `#e9edf2` | slate-50 #eceff1 (거리 4) | 1 | 1 | `div.step-body > div.cm-files > label.cm-file` |
| `#7c8fb0` | grey-500 #7a8798 (거리 25) | 1 | 1 | `section.lw-sec > ol.story > li.stop::before` |
| `#0fa3a3` | emerald-500 #10b981 (거리 41) | 1 | 1 | `[Defect 분류] #c5grid > div.g5.st-ok` |
| `#2563eb` | slate-500 #607d8b (거리 116) | 1 | 1 | `ol.tb5-hlist > li.tb5-hrow > span.tb5-mchip` |

### 글자 크기 — 모든 화면 (요소 수 순)

| 값 | 가까운 토큰 | 화면 수 | 요소 수 | 대표 선택자 |
|---|---|---:|---:|---|
| `18px` | h2 20px | 13 | 83 | `tbody > tr.clickable > td.ll-go` ×69<br>`[Defect Map] #step1 > h2` ×3<br>`a.brand > span.brand-name > b` ×2 |
| `12.5px` | body-s 13px | 2 | 49 | `li > button > span` ×48<br>`svg > g > text` |
| `24px` | display 28px | 12 | 15 | `section.panel > div.tour-entry > span.tour-entry-ic` ×10<br>`[Defect 분류] #b5sum > div.kpi.new > b` ×2<br>`section.panel > div.empty-state > span.empty-symbol` |
| `26px` | display 28px | 4 | 13 | `section.kpis.k4 > article.kq.k0 > strong` ×3<br>`section.kpis.k4 > article.kq.k1 > strong` ×3<br>`section.kpis.k4 > article.kq.k2 > strong` ×3 |
| `22px` | h2 20px | 4 | 6 | `div.tb5-kpi > div > b` ×3<br>`header.topbar > a.brand > span.brand-icon` ×2<br>`#lotTitle` |
| `10px` | caption-s 11px | 2 | 5 | `td.hint > span > small` ×3<br>`[Defect 분류] div.g5.st-ok > div.gi > div::before` ×2 |
| `10.83px` | caption-s 11px | 3 | 4 | `div.mtabs > button.on > small`<br>`div.mtabs > button > small`<br>`div.pilltabs.jf-rtabs > button.active > small` |
| `9.17px` | caption-s 11px | 1 | 2 | `tr > th.gsep > small` ×2 |
| `13.33px` | body-s 13px | 1 | 1 | `div.step-body > label.field > textarea` |
| `11.67px` | caption 12px | 1 | 1 | `label.cm-file > span > small` |
| `19px` | h2 20px | 1 | 1 | `header.ll-head > div.ll-title > h2.listtitle` |

### 모서리 — 모든 화면 (요소 수 순)

| 값 | 가까운 토큰 | 화면 수 | 요소 수 | 대표 선택자 |
|---|---|---:|---:|---|
| `50%` | r-full 999px(원 · 알약) | 40 | 164 | `li.st.todo > button.stbtn > span.dot` ×43<br>`[Defect Map] nav > button > span.n` ×24<br>`li.st.now > button.stbtn > span.dot` ×15 |
| `3px` | r-xs 4px | 49 | 83 | `div.kept-screen > div.defect-tabs.has-ink > span.tab-ink.line` ×14<br>`div.bv > div.maintabs.has-ink > span.tab-ink.line` ×10<br>`section.panel > div.subtabs.has-ink > span.tab-ink.line` ×10 |
| `2px` | r-xs 4px | 14 | 49 | `ol.stepper > li.st.todo > span.bar` ×29<br>`ol.stepper > li.st.now > span.bar` ×14<br>`ol.stepper > li.st.done > span.bar` ×6 |
| `13px` | btn-l 12px | 6 | 18 | `[Defect 분류] div.b5tabs > button > b` ×18 |
| `7px` | r-s 6px | 3 | 8 | `tr > td > span.tb5-proc.aoi` ×2<br>`tr > td > span.tb5-proc.review` ×2<br>`div > section.lw-sec > div.mapscroll` |
| `9px` | r-m 10px | 2 | 2 | `div > section.panel > div.selbar` ×2 |
| `5px` | r-xs 4px | 1 | 1 | `div.capgrp > div.caprow.sub > span.capbar` |
| `16px` | r-l 14px | 1 | 1 | `div.kept-screen > div.bv > dialog.lotwin` |

### 페이지 가로 밀림(창 전체에 가로 스크롤이 생긴 화면)

| 화면 | 폭 | 넘친 px |
|---|---:|---:|
| CAMTEK › Defect 분석 › Defect 분류 › 5-3 사진 정밀 조사 · 리스트 | 1100 | 204 |

## 화면별

### 0. 공통 — main 밖(머리 막대 · 맨 위 탭 · 기능 탭 줄 · 토스트)

화면 48개를 합침(값마다 가장 많은 수).

| 항목 | 값 | 가까운 토큰 | 1100 | 1280 | 1920 | 대표 선택자 |
|---|---|---|---:|---:|---:|---|
| 글자색 | `#a7f3d0` | emerald-200 #a7e0cb (거리 20) | 1 | 1 | 1 | `span.topbar-right > span.connection-box > span.connection.connected` |
| 배경색 | `#10b9812e` | emerald-500 #10b981 (거리 0) · 팔레트 색 반투명 | 1 | 1 | 1 | `span.topbar-right > span.connection-box > span.connection.connected` |
| 배경색 | `#ffffff40` | white #ffffff (거리 0) · 팔레트 색 반투명 | 1 | 1 | 1 | `div.app > nav.vendor-tabs > button.common::before`<br>`div.app > nav.vendor-tabs > button.active.common::before` |
| 글자 크기 | `18px` | h2 20px | 3 | 3 | 3 | `div.toaster > div.toast.ok > button.x` ×2<br>`a.brand > span.brand-name > b` |
| 글자 크기 | `22px` | h2 20px | 1 | 1 | 1 | `header.topbar > a.brand > span.brand-icon` |
| 모서리 | `50%` | r-full 999px(원 · 알약) | 3 | 3 | 3 | `div.toaster > div.toast.ok > span.ic` ×2<br>`span.topbar-right > span.connection-box > span.connection.connected::before` |
| 모서리 | `3px` | r-xs 4px | 1 | 1 | 1 | `div.app > nav.navigation.has-ink > span.tab-ink.line` |

가로 넘침 없음.

### 0. [Mini] 공통 — main 밖(머리 막대 · 맨 위 탭 · 기능 탭 줄 · 토스트)

화면 12개를 합침(값마다 가장 많은 수).

| 항목 | 값 | 가까운 토큰 | 1100 | 1280 | 1920 | 대표 선택자 |
|---|---|---|---:|---:|---:|---|
| 글자색 | `#a7f3d0` | emerald-200 #a7e0cb (거리 20) | 1 | 1 | 1 | `span.topbar-right > span.connection-box > span.connection.connected` |
| 배경색 | `#10b9812e` | emerald-500 #10b981 (거리 0) · 팔레트 색 반투명 | 1 | 1 | 1 | `span.topbar-right > span.connection-box > span.connection.connected` |
| 배경색 | `#ffffff40` | white #ffffff (거리 0) · 팔레트 색 반투명 | 1 | 1 | 1 | `div.app.edition-mini > nav.vendor-tabs > button.common::before`<br>`div.app.edition-mini > nav.vendor-tabs > button.active.common::before` |
| 글자 크기 | `22px` | h2 20px | 1 | 1 | 1 | `header.topbar > a.brand > span.brand-icon` |
| 글자 크기 | `18px` | h2 20px | 1 | 1 | 1 | `a.brand > span.brand-name > b` |
| 모서리 | `50%` | r-full 999px(원 · 알약) | 1 | 1 | 1 | `span.topbar-right > span.connection-box > span.connection.connected::before` |
| 모서리 | `3px` | r-xs 4px | 1 | 1 | 1 | `div.app.edition-mini > nav.navigation.has-ink > span.tab-ink.line` |

가로 넘침 없음.

### 1. CAMTEK › Recipe 관리 › Recipe 값 확인

읽은 요소: 1100 = 71 · 1280 = 71 · 1920 = 71

| 항목 | 값 | 가까운 토큰 | 1100 | 1280 | 1920 | 대표 선택자 |
|---|---|---|---:|---:|---:|---|
| 배경색 | `#37474f12` | slate-800 #37474f (거리 0) · 팔레트 색 반투명 | 7 | 7 | 7 | `div.section-heading > div.toolbar > button` ×4<br>`div.recipe-tools > span.group-tools > button` ×2<br>`section.panel.recipe-panel > div.recipe-controls > button` |
| 모서리 | `3px` | r-xs 4px | 1 | 1 | 1 | `div.kept-screen > div.subtabs.hub-tabs > span.tab-ink.line` |

가로 넘침 없음.

### 2. CAMTEK › Recipe 관리 › Recipe 업데이트

읽은 요소: 1100 = 127 · 1280 = 127 · 1920 = 127

| 항목 | 값 | 가까운 토큰 | 1100 | 1280 | 1920 | 대표 선택자 |
|---|---|---|---:|---:|---:|---|
| 배경색 | `#37474f12` | slate-800 #37474f (거리 0) · 팔레트 색 반투명 | 1 | 1 | 1 | `section.panel > div.section-heading > button` |
| 모서리 | `50%` | r-full 999px(원 · 알약) | 8 | 8 | 8 | `li.st.todo > button.stbtn > span.dot` ×5<br>`div.source-choice > label > input` ×2<br>`li.st.now > button.stbtn > span.dot` |
| 모서리 | `2px` | r-xs 4px | 5 | 5 | 5 | `ol.stepper > li.st.todo > span.bar` ×4<br>`ol.stepper > li.st.now > span.bar` |
| 모서리 | `3px` | r-xs 4px | 1 | 1 | 1 | `div.kept-screen > div.subtabs.hub-tabs > span.tab-ink.line` |

가로 넘침 없음.

### 3. CAMTEK › Recipe 관리 › 신규 Recipe 만들기

읽은 요소: 1100 = 101 · 1280 = 101 · 1920 = 101

| 항목 | 값 | 가까운 토큰 | 1100 | 1280 | 1920 | 대표 선택자 |
|---|---|---|---:|---:|---:|---|
| 모서리 | `50%` | r-full 999px(원 · 알약) | 6 | 6 | 6 | `li.st.todo > button.stbtn > span.dot` ×3<br>`div.source-choice > label > input` ×2<br>`li.st.now > button.stbtn > span.dot` |
| 모서리 | `2px` | r-xs 4px | 3 | 3 | 3 | `ol.stepper > li.st.todo > span.bar` ×2<br>`ol.stepper > li.st.now > span.bar` |
| 모서리 | `3px` | r-xs 4px | 1 | 1 | 1 | `div.kept-screen > div.subtabs.hub-tabs > span.tab-ink.line` |

가로 넘침 없음.

### 4. CAMTEK › Recipe 관리 › Recipe 양식 편집하기

읽은 요소: 1100 = 73 · 1280 = 73 · 1920 = 73

| 항목 | 값 | 가까운 토큰 | 1100 | 1280 | 1920 | 대표 선택자 |
|---|---|---|---:|---:|---:|---|
| 배경색 | `#37474f12` | slate-800 #37474f (거리 0) · 팔레트 색 반투명 | 2 | 2 | 2 | `section.panel > div.section-heading > button`<br>`div.step-body > div.form-picker > button` |
| 모서리 | `50%` | r-full 999px(원 · 알약) | 3 | 3 | 3 | `li.st.todo > button.stbtn > span.dot` ×2<br>`li.st.now > button.stbtn > span.dot` |
| 모서리 | `2px` | r-xs 4px | 2 | 2 | 2 | `ol.stepper > li.st.now > span.bar`<br>`ol.stepper > li.st.todo > span.bar` |
| 모서리 | `3px` | r-xs 4px | 1 | 1 | 1 | `div.kept-screen > div.subtabs.hub-tabs > span.tab-ink.line` |

가로 넘침 없음.

### 5. CAMTEK › Recipe 관리 › 레시피 날짜별 비교하기

읽은 요소: 1100 = 61 · 1280 = 61 · 1920 = 61

| 항목 | 값 | 가까운 토큰 | 1100 | 1280 | 1920 | 대표 선택자 |
|---|---|---|---:|---:|---:|---|
| 배경색 | `#37474f12` | slate-800 #37474f (거리 0) · 팔레트 색 반투명 | 1 | 1 | 1 | `section.panel > div.section-heading > button` |
| 모서리 | `50%` | r-full 999px(원 · 알약) | 2 | 2 | 2 | `li.st.now > button.stbtn > span.dot`<br>`li.st.todo > button.stbtn > span.dot` |
| 모서리 | `3px` | r-xs 4px | 1 | 1 | 1 | `div.kept-screen > div.subtabs.hub-tabs > span.tab-ink.line` |
| 모서리 | `2px` | r-xs 4px | 1 | 1 | 1 | `ol.stepper > li.st.now > span.bar` |

가로 넘침 없음.

### 6. CAMTEK › 자동 분석 및 취합 › 파라미터 자동 분석 및 취합

읽은 요소: 1100 = 194 · 1280 = 194 · 1920 = 194

| 항목 | 값 | 가까운 토큰 | 1100 | 1280 | 1920 | 대표 선택자 |
|---|---|---|---:|---:|---:|---|
| 배경색 | `#37474f12` | slate-800 #37474f (거리 0) · 팔레트 색 반투명 | 2 | 2 | 2 | `div.open-path > div.open-actions > button` ×2 |
| 모서리 | `50%` | r-full 999px(원 · 알약) | 5 | 5 | 5 | `li.st.todo > button.stbtn > span.dot` ×3<br>`section.panel.watch-panel > div.section-heading > button.onoff.off::after`<br>`li.st.now > button.stbtn > span.dot` |
| 모서리 | `2px` | r-xs 4px | 3 | 3 | 3 | `ol.stepper > li.st.todo > span.bar` ×2<br>`ol.stepper > li.st.now > span.bar` |
| 모서리 | `3px` | r-xs 4px | 1 | 1 | 1 | `div.kept-screen > div.subtabs.watch-tabs > span.tab-ink.line` |

가로 넘침:

| 종류 | 선택자 | 1100 | 1280 | 1920 |
|---|---|---|---|---|
| 잘림 | `div.open-actions > button.cpb > span.cpb-roll` | 10px | 10px | 10px |
| 밖으로 넘침 | `button.cpb > span.cpb-roll > span.cpb-w` | 10px | 10px | 10px |

### 7. CAMTEK › 자동 분석 및 취합 › Commonality 자동 분석 및 취합 (여러 호기 무인)

읽은 요소: 1100 = 222 · 1280 = 222 · 1920 = 222

| 항목 | 값 | 가까운 토큰 | 1100 | 1280 | 1920 | 대표 선택자 |
|---|---|---|---:|---:|---:|---|
| 배경색 | `#37474f12` | slate-800 #37474f (거리 0) · 팔레트 색 반투명 | 3 | 3 | 3 | `div.open-path > div.open-actions > button` ×3 |
| 모서리 | `50%` | r-full 999px(원 · 알약) | 6 | 6 | 6 | `li.st.todo > button.stbtn > span.dot` ×4<br>`section.panel.watch-panel > div.section-heading > button.onoff.off::after`<br>`li.st.now > button.stbtn > span.dot` |
| 모서리 | `2px` | r-xs 4px | 4 | 4 | 4 | `ol.stepper > li.st.todo > span.bar` ×3<br>`ol.stepper > li.st.now > span.bar` |
| 모서리 | `3px` | r-xs 4px | 1 | 1 | 1 | `div.kept-screen > div.subtabs.watch-tabs > span.tab-ink.line` |

가로 넘침:

| 종류 | 선택자 | 1100 | 1280 | 1920 |
|---|---|---|---|---|
| 잘림 | `div.open-actions > button.cpb > span.cpb-roll` | 10px ×2 | 10px ×2 | 10px ×2 |
| 밖으로 넘침 | `button.cpb > span.cpb-roll > span.cpb-w` | 10px ×2 | 10px ×2 | 10px ×2 |

### 8. CAMTEK › 자동 분석 및 취합 › Batch Report 자동 분석 › CAMTEK · Batch Report

읽은 요소: 1100 = 173 · 1280 = 173 · 1920 = 173

| 항목 | 값 | 가까운 토큰 | 1100 | 1280 | 1920 | 대표 선택자 |
|---|---|---|---:|---:|---:|---|
| 배경색 | `#37474f12` | slate-800 #37474f (거리 0) · 팔레트 색 반투명 | 3 | 3 | 3 | `section.panel > div.section-heading > button`<br>`section.panel > div.form-filter > button`<br>`div.auto-machines > div.form-filter > button` |
| 모서리 | `3px` | r-xs 4px | 2 | 2 | 2 | `div.kept-screen > div.subtabs.watch-tabs > span.tab-ink.line`<br>`section.panel > div.subtabs.auto-tabs > span.tab-ink.line` |

가로 넘침 없음.

### 9. CAMTEK › 자동 분석 및 취합 › Batch Report 자동 분석 › KLA · KLA 캐시

읽은 요소: 1100 = 148 · 1280 = 148 · 1920 = 148

| 항목 | 값 | 가까운 토큰 | 1100 | 1280 | 1920 | 대표 선택자 |
|---|---|---|---:|---:|---:|---|
| 배경색 | `#37474f12` | slate-800 #37474f (거리 0) · 팔레트 색 반투명 | 2 | 2 | 2 | `section.panel > div.section-heading > button`<br>`section.panel > div.form-filter > button` |
| 모서리 | `3px` | r-xs 4px | 2 | 2 | 2 | `div.kept-screen > div.subtabs.watch-tabs > span.tab-ink.line`<br>`section.panel > div.subtabs.auto-tabs > span.tab-ink.line` |

가로 넘침 없음.

### 10. CAMTEK › Commonality 조사

읽은 요소: 1100 = 143 · 1280 = 143 · 1920 = 143

| 항목 | 값 | 가까운 토큰 | 1100 | 1280 | 1920 | 대표 선택자 |
|---|---|---|---:|---:|---:|---|
| 글자색 | `#5c6c82` | grey-600 #5f6b7a (거리 9) | 1 | 1 | 1 | `label.cm-file > span > small` |
| 배경색 | `#37474f12` | slate-800 #37474f (거리 0) · 팔레트 색 반투명 | 8 | 8 | 8 | `div.step-body > div.toolbar > button` ×6<br>`div.step-body > div.form-filter > button`<br>`section.panel > div.section-heading > button` |
| 테두리색 | `#dce3ed` | grey-200 #e6ebf0 (거리 13) | 1 | 1 | 1 | `section.panel > div.step-body > div.cm-files` |
| 테두리색 | `#e9edf2` | slate-50 #eceff1 (거리 4) | 1 | 1 | 1 | `div.step-body > div.cm-files > label.cm-file` |
| 글자 크기 | `13.33px` | body-s 13px | 1 | 1 | 1 | `div.step-body > label.field > textarea` |
| 글자 크기 | `11.67px` | caption 12px | 1 | 1 | 1 | `label.cm-file > span > small` |
| 모서리 | `50%` | r-full 999px(원 · 알약) | 8 | 8 | 8 | `li.st.todo > button.stbtn > span.dot` ×6<br>`li.st.now > button.stbtn > span.dot` ×2 |
| 모서리 | `2px` | r-xs 4px | 6 | 6 | 6 | `ol.stepper > li.st.todo > span.bar` ×4<br>`ol.stepper > li.st.now > span.bar` ×2 |

가로 넘침 없음.

### 11. CAMTEK › Batch Report 분석 › 조사 범위(조사 전)

읽은 요소: 1100 = 96 · 1280 = 96 · 1920 = 96

| 항목 | 값 | 가까운 토큰 | 1100 | 1280 | 1920 | 대표 선택자 |
|---|---|---|---:|---:|---:|---|
| 배경색 | `#f4f7fa` | grey-50 #f7f9fb (거리 4) | 1 | 1 | 1 | `section.panel > div.mhead > button.gear` |
| 배경색 | `#37474f12` | slate-800 #37474f (거리 0) · 팔레트 색 반투명 | 1 | 1 | 1 | `section.panel > p.hint > button` |
| 테두리색 | `#c9d6e3` | grey-300 #cfd8e3 (거리 6) | 1 | 1 | 1 | `section.panel > div.mhead > button.gear` |
| 글자 크기 | `24px` | display 28px | 1 | 1 | 1 | `section.panel > div.empty-state > span.empty-symbol` |
| 모서리 | `50%` | r-full 999px(원 · 알약) | 2 | 2 | 2 | `div.scope-row > div.go > button.help-btn.lg`<br>`section.panel > p.hint > button.help-btn` |
| 모서리 | `3px` | r-xs 4px | 1 | 1 | 1 | `div.bv > div.maintabs.has-ink > span.tab-ink.line` |

가로 넘침 없음.

### 12. CAMTEK › Batch Report 분석 › 가동률 조사 및 분석 › Lot 추적

읽은 요소: 1100 = 1,678 · 1280 = 1,678 · 1920 = 1,678

| 항목 | 값 | 가까운 토큰 | 1100 | 1280 | 1920 | 대표 선택자 |
|---|---|---|---:|---:|---:|---|
| 글자색 | `#b6c1cd` | emerald-200 #a7e0cb (거리 34) | 262 | 262 | 262 | `tbody > tr.clickable > td.num.ll-zero` ×194<br>`tr.clickable > td > span.ll-zero` ×68 |
| 글자색 | `#3f5268` | slate-700 #455a64 (거리 11) | 69 | 69 | 69 | `td > span.ll-mach > span` ×69 |
| 글자색 | `#3f5373` | grey-700 #425872 (거리 6) | 12 | 12 | 12 | `td > span.ll-pills > span.st.so` ×12 |
| 글자색 | `#6b7c90` | slate-500 #607d8b (거리 12) | 2 | 2 | 2 | `g > text > tspan.sub2` ×2 |
| 배경색 | `#fde4dc` | red-50 #fdecea (거리 16) | 13 | 13 | 13 | `td > span.ll-pills > span.st.open` ×13 |
| 배경색 | `#e7ecf4` | grey-200 #e6ebf0 (거리 4) | 12 | 12 | 12 | `td > span.ll-pills > span.st.so` ×12 |
| 배경색 | `#37474f12` | slate-800 #37474f (거리 0) · 팔레트 색 반투명 | 4 | 4 | 4 | `div.ch > div.lgd > button` ×3<br>`section.panel > p.hint > button` |
| 배경색 | `#f4f7fa` | grey-50 #f7f9fb (거리 4) | 1 | 1 | 1 | `section.panel > div.mhead > button.gear` |
| 배경색 | `#d69e2e` | amber-500 #e0a526 (거리 15) | 1 | 1 | 1 | `div.lgd > button > i` |
| 배경색 | `#e8edf2` | grey-200 #e6ebf0 (거리 3) | 1 | 1 | 1 | `section.lotlist.lt-lots > div.ll-tools > div.ll-seg` |
| 테두리색 | `#c9d6e3` | grey-300 #cfd8e3 (거리 6) | 1 | 1 | 1 | `section.panel > div.mhead > button.gear` |
| 글자 크기 | `18px` | h2 20px | 69 | 69 | 69 | `tbody > tr.clickable > td.ll-go` ×69 |
| 글자 크기 | `19px` | h2 20px | 1 | 1 | 1 | `header.ll-head > div.ll-title > h2.listtitle` |
| 글자 크기 | `26px` | display 28px | 1 | 1 | 1 | `header.ll-head > div.ll-count > strong` |
| 모서리 | `50%` | r-full 999px(원 · 알약) | 8 | 8 | 8 | `div > h2 > button.help-btn` ×2<br>`div.scope-row > div.go > button.help-btn.lg`<br>`section.panel > p.hint > button.help-btn` |
| 모서리 | `3px` | r-xs 4px | 7 | 7 | 7 | `div.lgd > button > i` ×3<br>`div.keys > span > i` ×2<br>`div.bv > div.maintabs.has-ink > span.tab-ink.line` |

가로 넘침:

| 종류 | 선택자 | 1100 | 1280 | 1920 |
|---|---|---|---|---|
| 가로 스크롤 | `section.panel.tabpanel > section.lotlist.lt-lots > div.table-scroll.ll-table` | 153px | — | — |
| 잘림(…) | `td > span.ll-errs > span.ll-err` | 45px | 45px | 45px |

### 13. CAMTEK › Batch Report 분석 › 가동률 조사 및 분석 › 가동률 › 전체 호기 1대

읽은 요소: 1100 = 169 · 1280 = 169 · 1920 = 169

| 항목 | 값 | 가까운 토큰 | 1100 | 1280 | 1920 | 대표 선택자 |
|---|---|---|---:|---:|---:|---|
| 배경색 | `#37474f12` | slate-800 #37474f (거리 0) · 팔레트 색 반투명 | 5 | 5 | 5 | `div.viewbar > div.lgd > button` ×3<br>`section.panel > p.hint > button`<br>`section.panel.tabpanel > div.mtabs > button` |
| 배경색 | `#dfe5ec` | grey-200 #e6ebf0 (거리 10) | 3 | 3 | 3 | `article.kq.k2 > span > i.sw`<br>`div.lgd > button > i`<br>`div.prow > span.stack > span` |
| 배경색 | `#f4f7fa` | grey-50 #f7f9fb (거리 4) | 1 | 1 | 1 | `section.panel > div.mhead > button.gear` |
| 테두리색 | `#c9d6e3` | grey-300 #cfd8e3 (거리 6) | 1 | 1 | 1 | `section.panel > div.mhead > button.gear` |
| 글자 크기 | `26px` | display 28px | 4 | 4 | 4 | `section.kpis.k4 > article.kq.k0 > strong`<br>`section.kpis.k4 > article.kq.k1 > strong`<br>`section.kpis.k4 > article.kq.k2 > strong` |
| 글자 크기 | `10.83px` | caption-s 11px | 1 | 1 | 1 | `div.mtabs > button.on > small` |
| 모서리 | `3px` | r-xs 4px | 7 | 7 | 7 | `div.lgd > button > i` ×3<br>`div.bv > div.maintabs.has-ink > span.tab-ink.line`<br>`article.kq.k0 > span > i.sw` |
| 모서리 | `50%` | r-full 999px(원 · 알약) | 6 | 6 | 6 | `div.scope-row > div.go > button.help-btn.lg`<br>`section.panel > p.hint > button.help-btn`<br>`article.kq.k0 > span > button.help-btn` |

가로 넘침 없음.

### 14. CAMTEK › Batch Report 분석 › 가동률 조사 및 분석 › 가동률 › AOI-01

읽은 요소: 1100 = 172 · 1280 = 172 · 1920 = 172

| 항목 | 값 | 가까운 토큰 | 1100 | 1280 | 1920 | 대표 선택자 |
|---|---|---|---:|---:|---:|---|
| 배경색 | `#37474f12` | slate-800 #37474f (거리 0) · 팔레트 색 반투명 | 5 | 5 | 5 | `div.viewbar > div.lgd > button` ×3<br>`section.panel > p.hint > button`<br>`section.panel.tabpanel > div.mtabs > button` |
| 배경색 | `#dfe5ec` | grey-200 #e6ebf0 (거리 10) | 4 | 4 | 4 | `div.prow > span.stack > span` ×2<br>`article.kq.k2 > span > i.sw`<br>`div.lgd > button > i` |
| 배경색 | `#f4f7fa` | grey-50 #f7f9fb (거리 4) | 1 | 1 | 1 | `section.panel > div.mhead > button.gear` |
| 테두리색 | `#c9d6e3` | grey-300 #cfd8e3 (거리 6) | 1 | 1 | 1 | `section.panel > div.mhead > button.gear` |
| 글자 크기 | `26px` | display 28px | 4 | 4 | 4 | `section.kpis.k4 > article.kq.k0 > strong`<br>`section.kpis.k4 > article.kq.k1 > strong`<br>`section.kpis.k4 > article.kq.k2 > strong` |
| 글자 크기 | `10.83px` | caption-s 11px | 1 | 1 | 1 | `div.mtabs > button > small` |
| 모서리 | `3px` | r-xs 4px | 7 | 7 | 7 | `div.lgd > button > i` ×3<br>`div.bv > div.maintabs.has-ink > span.tab-ink.line`<br>`article.kq.k0 > span > i.sw` |
| 모서리 | `50%` | r-full 999px(원 · 알약) | 6 | 6 | 6 | `div.scope-row > div.go > button.help-btn.lg`<br>`section.panel > p.hint > button.help-btn`<br>`article.kq.k0 > span > button.help-btn` |

가로 넘침 없음.

### 15. CAMTEK › Batch Report 분석 › 가동률 조사 및 분석 › WPH · 생산능력

읽은 요소: 1100 = 178 · 1280 = 178 · 1920 = 178

| 항목 | 값 | 가까운 토큰 | 1100 | 1280 | 1920 | 대표 선택자 |
|---|---|---|---:|---:|---:|---|
| 배경색 | `#e7eef7` | grey-200 #e6ebf0 (거리 8) | 2 | 2 | 2 | `div.caprow.sub > button.linklike.cl > span.lv.dn`<br>`div.keys > span > span.lv.dn` |
| 배경색 | `#f4f7fa` | grey-50 #f7f9fb (거리 4) | 1 | 1 | 1 | `section.panel > div.mhead > button.gear` |
| 배경색 | `#37474f12` | slate-800 #37474f (거리 0) · 팔레트 색 반투명 | 1 | 1 | 1 | `section.panel > p.hint > button` |
| 테두리색 | `#dfe6ee` | grey-200 #e6ebf0 (거리 9) | 2 | 2 | 2 | `div.chartcard > div.caprows > div.capgrp`<br>`div.caprows > div.capgrp > div.capjob` |
| 테두리색 | `#c9d6e3` | grey-300 #cfd8e3 (거리 6) | 1 | 1 | 1 | `section.panel > div.mhead > button.gear` |
| 글자 크기 | `26px` | display 28px | 4 | 4 | 4 | `section.kpis.k4 > article.kq.k0 > strong`<br>`section.kpis.k4 > article.kq.k1 > strong`<br>`section.kpis.k4 > article.kq.k2 > strong` |
| 모서리 | `50%` | r-full 999px(원 · 알약) | 8 | 8 | 8 | `div.scope-row > div.go > button.help-btn.lg`<br>`section.panel > p.hint > button.help-btn`<br>`div.jobfilter > div.jf-head > button.help-btn` |
| 모서리 | `3px` | r-xs 4px | 2 | 2 | 2 | `div.bv > div.maintabs.has-ink > span.tab-ink.line`<br>`div.keys > span > i` |
| 모서리 | `5px` | r-xs 4px | 1 | 1 | 1 | `div.capgrp > div.caprow.sub > span.capbar` |

가로 넘침 없음.

### 16. CAMTEK › Batch Report 분석 › 가동률 조사 및 분석 › 레시피 비교

읽은 요소: 1100 = 152 · 1280 = 152 · 1920 = 152

| 항목 | 값 | 가까운 토큰 | 1100 | 1280 | 1920 | 대표 선택자 |
|---|---|---|---:|---:|---:|---|
| 배경색 | `#37474f12` | slate-800 #37474f (거리 0) · 팔레트 색 반투명 | 4 | 4 | 4 | `div.cmp-items > div.cmp-item > button` ×2<br>`section.panel > p.hint > button`<br>`section.panel > div.cmp-opts > button` |
| 배경색 | `#f4f7fa` | grey-50 #f7f9fb (거리 4) | 1 | 1 | 1 | `section.panel > div.mhead > button.gear` |
| 테두리색 | `#cdd7e1` | grey-300 #cfd8e3 (거리 3) | 2 | 2 | 2 | `div.cmp-grid > div.cmp-groups > div.cmp-box.a`<br>`div.cmp-grid > div.cmp-groups > div.cmp-box.b` |
| 테두리색 | `#c9d6e3` | grey-300 #cfd8e3 (거리 6) | 1 | 1 | 1 | `section.panel > div.mhead > button.gear` |
| 모서리 | `50%` | r-full 999px(원 · 알약) | 6 | 6 | 6 | `div.cmp-opts > label.switch > input::after` ×2<br>`div.scope-row > div.go > button.help-btn.lg`<br>`section.panel > p.hint > button.help-btn` |
| 모서리 | `3px` | r-xs 4px | 1 | 1 | 1 | `div.bv > div.maintabs.has-ink > span.tab-ink.line` |

가로 넘침 없음.

### 17. CAMTEK › Batch Report 분석 › Batch Report 찾기 · 취합

읽은 요소: 1100 = 97 · 1280 = 97 · 1920 = 97

| 항목 | 값 | 가까운 토큰 | 1100 | 1280 | 1920 | 대표 선택자 |
|---|---|---|---:|---:|---:|---|
| 배경색 | `#f4f7fa` | grey-50 #f7f9fb (거리 4) | 1 | 1 | 1 | `section.panel > div.mhead > button.gear` |
| 테두리색 | `#c9d6e3` | grey-300 #cfd8e3 (거리 6) | 1 | 1 | 1 | `section.panel > div.mhead > button.gear` |
| 모서리 | `50%` | r-full 999px(원 · 알약) | 5 | 5 | 5 | `li.st.todo > button.stbtn > span.dot` ×3<br>`li.st.now > button.stbtn > span.dot`<br>`div.scope-row > div.go > button.help-btn.lg` |
| 모서리 | `2px` | r-xs 4px | 3 | 3 | 3 | `ol.stepper > li.st.todo > span.bar` ×2<br>`ol.stepper > li.st.now > span.bar` |
| 모서리 | `3px` | r-xs 4px | 1 | 1 | 1 | `div.bv > div.maintabs.has-ink > span.tab-ink.line` |

가로 넘침 없음.

### 18. CAMTEK › Batch Report 분석 › Lot 창(창 안만)

읽은 요소: 1100 = 100 · 1280 = 100 · 1920 = 100

| 항목 | 값 | 가까운 토큰 | 1100 | 1280 | 1920 | 대표 선택자 |
|---|---|---|---:|---:|---:|---|
| 글자색 | `#4b5d7d` | grey-700 #425872 (거리 15) | 2 | 2 | 2 | `div.keys > span > i.c-s`<br>`tbody > tr > td.c-s.gsep` |
| 글자색 | `#6b7c90` | slate-500 #607d8b (거리 12) | 2 | 2 | 2 | `tr > th.gsep > small` ×2 |
| 글자색 | `#3f5373` | grey-700 #425872 (거리 6) | 1 | 1 | 1 | `ol.story > li.stop > span.st.so` |
| 배경색 | `#37474f12` | slate-800 #37474f (거리 0) · 팔레트 색 반투명 | 3 | 3 | 3 | `div.lw-head > div.lw-actions > button` ×2<br>`div.att > span > button` |
| 배경색 | `#e8f7f0` | emerald-50 #eafaf3 (거리 5) | 3 | 3 | 3 | `div.keys > span > i.c-p`<br>`div.keys > span > i.c-p.c-pick`<br>`div.keys > span > i.c-p.c-drop` |
| 배경색 | `#eceff6` | grey-100 #eef2f4 (거리 4) | 2 | 2 | 2 | `div.keys > span > i.c-s`<br>`tbody > tr > td.c-s.gsep` |
| 배경색 | `#fde4dc` | red-50 #fdecea (거리 16) | 1 | 1 | 1 | `div.lw-head > span > span.st.open` |
| 배경색 | `#e7ecf4` | grey-200 #e6ebf0 (거리 4) | 1 | 1 | 1 | `ol.story > li.stop > span.st.so` |
| 배경색 | `#fdeae5` | red-50 #fdecea (거리 5) | 1 | 1 | 1 | `div.keys > span > i.c-e` |
| 배경색 | `#fdf3df` | amber-50 #fff4e7 (거리 8) | 1 | 1 | 1 | `div.keys > span > i.c-c` |
| 테두리색 | `#b8c6d4` | slate-100 #cfd8dc (거리 30) | 3 | 3 | 3 | `thead > tr > th.gsep` ×2<br>`tbody > tr > td.c-s.gsep` |
| 테두리색 | `#7c8fb0` | grey-500 #7a8798 (거리 25) | 1 | 1 | 1 | `section.lw-sec > ol.story > li.stop::before` |
| 글자 크기 | `9.17px` | caption-s 11px | 2 | 2 | 2 | `tr > th.gsep > small` ×2 |
| 글자 크기 | `22px` | h2 20px | 1 | 1 | 1 | `#lotTitle` |
| 글자 크기 | `12.5px` | body-s 13px | 1 | 1 | 1 | `svg > g > text` |
| 모서리 | `3px` | r-xs 4px | 7 | 7 | 7 | `dialog.lotwin > div.subtabs.lw-tabs > span.tab-ink.line`<br>`div.keys > span > i.c-p`<br>`div.keys > span > i.c-e` |
| 모서리 | `50%` | r-full 999px(원 · 알약) | 2 | 2 | 2 | `section.lw-sec > ol.story > li.stop::before`<br>`section.lw-sec > ol.story > li.end::before` |
| 모서리 | `16px` | r-l 14px | 1 | 1 | 1 | `div.kept-screen > div.bv > dialog.lotwin` |
| 모서리 | `7px` | r-s 6px | 1 | 1 | 1 | `div > section.lw-sec > div.mapscroll` |

가로 넘침 없음.

### 19. CAMTEK › Batch Report 분석 › Batch Report 찾기 · 취합 › 2/4 찾은 파일

읽은 요소: 1100 = 172 · 1280 = 172 · 1920 = 172

| 항목 | 값 | 가까운 토큰 | 1100 | 1280 | 1920 | 대표 선택자 |
|---|---|---|---:|---:|---:|---|
| 배경색 | `#37474f12` | slate-800 #37474f (거리 0) · 팔레트 색 반투명 | 4 | 4 | 4 | `section.panel > div.mhead > button` ×3<br>`div.selbar > div > button` |
| 모서리 | `50%` | r-full 999px(원 · 알약) | 4 | 4 | 4 | `li.st.todo > button.stbtn > span.dot` ×2<br>`li.st.done > button.stbtn > span.dot`<br>`li.st.now > button.stbtn > span.dot` |
| 모서리 | `2px` | r-xs 4px | 3 | 3 | 3 | `ol.stepper > li.st.done > span.bar`<br>`ol.stepper > li.st.now > span.bar`<br>`ol.stepper > li.st.todo > span.bar` |
| 모서리 | `3px` | r-xs 4px | 1 | 1 | 1 | `div.bv > div.maintabs.has-ink > span.tab-ink.line` |
| 모서리 | `9px` | r-m 10px | 1 | 1 | 1 | `div > section.panel > div.selbar` |

가로 넘침 없음.

### 20. CAMTEK › Batch Report 분석 › Batch Report 찾기 · 취합 › 3/4 Lot 고르기

읽은 요소: 1100 = 350 · 1280 = 350 · 1920 = 350

| 항목 | 값 | 가까운 토큰 | 1100 | 1280 | 1920 | 대표 선택자 |
|---|---|---|---:|---:|---:|---|
| 글자색 | `#d6e0ec` | grey-300 #cfd8e3 (거리 14) | 4 | 4 | 4 | `div.group > div.gh > span.meta` ×4 |
| 배경색 | `#37474f12` | slate-800 #37474f (거리 0) · 팔레트 색 반투명 | 32 | 32 | 32 | `tr > td > button` ×20<br>`div.group > div.gh > button` ×4<br>`div.group > div.sr > button` ×4 |
| 배경색 | `#fde4dc` | red-50 #fdecea (거리 16) | 2 | 2 | 2 | `div.jf-chips > button.jf-chip > span.st.open`<br>`div.group > div.gh > span.st.open` |
| 테두리색 | `#c9d4e2` | grey-300 #cfd8e3 (거리 7) | 4 | 4 | 4 | `section.panel > div.groups > div.group` ×4 |
| 글자 크기 | `10.83px` | caption-s 11px | 2 | 2 | 2 | `div.pilltabs.jf-rtabs > button.active > small`<br>`div.pilltabs.jf-rtabs > button > small` |
| 모서리 | `50%` | r-full 999px(원 · 알약) | 4 | 4 | 4 | `li.st.done > button.stbtn > span.dot` ×2<br>`li.st.now > button.stbtn > span.dot`<br>`li.st.todo > button.stbtn > span.dot` |
| 모서리 | `2px` | r-xs 4px | 3 | 3 | 3 | `ol.stepper > li.st.done > span.bar` ×2<br>`ol.stepper > li.st.now > span.bar` |
| 모서리 | `3px` | r-xs 4px | 1 | 1 | 1 | `div.bv > div.maintabs.has-ink > span.tab-ink.line` |
| 모서리 | `9px` | r-m 10px | 1 | 1 | 1 | `div > section.panel > div.selbar` |

가로 넘침 없음.

### 21. CAMTEK › Batch Report 분석 › Batch Report 찾기 · 취합 › 4/4 취합 결과

읽은 요소: 1100 = 185 · 1280 = 185 · 1920 = 185

| 항목 | 값 | 가까운 토큰 | 1100 | 1280 | 1920 | 대표 선택자 |
|---|---|---|---:|---:|---:|---|
| 배경색 | `#37474f12` | slate-800 #37474f (거리 0) · 팔레트 색 반투명 | 7 | 7 | 7 | `section.panel > div.usedr > button` ×3<br>`tr > td > button` ×3<br>`section.panel > div.stepnav > button.btn` |
| 배경색 | `#fde4dc` | red-50 #fdecea (거리 16) | 3 | 3 | 3 | `div.jf-chips > button.jf-chip > span.st.open`<br>`tr > td > span.st.open`<br>`section.panel > h3 > span.st.open` |
| 배경색 | `#e8f7f0` | emerald-50 #eafaf3 (거리 5) | 2 | 2 | 2 | `tbody > tr > td.c-p` ×2 |
| 배경색 | `#fdeae5` | red-50 #fdecea (거리 5) | 1 | 1 | 1 | `tbody > tr > td.c-e` |
| 모서리 | `50%` | r-full 999px(원 · 알약) | 4 | 4 | 4 | `li.st.done > button.stbtn > span.dot` ×3<br>`li.st.now > button.stbtn > span.dot` |
| 모서리 | `2px` | r-xs 4px | 3 | 3 | 3 | `ol.stepper > li.st.done > span.bar` ×3 |
| 모서리 | `3px` | r-xs 4px | 1 | 1 | 1 | `div.bv > div.maintabs.has-ink > span.tab-ink.line` |
| 모서리 | `7px` | r-s 6px | 1 | 1 | 1 | `div > section.panel > div.mapscroll` |

가로 넘침 없음.

### 22. CAMTEK › Defect 분석 › Color·Gray 매칭

읽은 요소: 1100 = 95 · 1280 = 95 · 1920 = 95

| 항목 | 값 | 가까운 토큰 | 1100 | 1280 | 1920 | 대표 선택자 |
|---|---|---|---:|---:|---:|---|
| 배경색 | `#37474f12` | slate-800 #37474f (거리 0) · 팔레트 색 반투명 | 2 | 2 | 2 | `div.step-body > div.form-filter > button`<br>`div.step-body > div.cg-final > button` |
| 모서리 | `50%` | r-full 999px(원 · 알약) | 6 | 6 | 6 | `li.st.todo > button.stbtn > span.dot` ×5<br>`li.st.now > button.stbtn > span.dot` |
| 모서리 | `2px` | r-xs 4px | 5 | 5 | 5 | `ol.stepper > li.st.todo > span.bar` ×4<br>`ol.stepper > li.st.now > span.bar` |
| 모서리 | `3px` | r-xs 4px | 1 | 1 | 1 | `div.kept-screen > div.defect-tabs.has-ink > span.tab-ink.line` |

가로 넘침 없음.

### 23. CAMTEK › Defect 분석 › Defect 분류

읽은 요소: 1100 = 189 · 1280 = 189 · 1920 = 189

| 항목 | 값 | 가까운 토큰 | 1100 | 1280 | 1920 | 대표 선택자 |
|---|---|---|---:|---:|---:|---|
| 글자색 | `#757575` | grey-600 #5f6b7a (거리 25) | 9 | 9 | 9 | `[Defect 분류] #bigFltIn > label.rng > input::placeholder` ×8<br>`[Defect 분류] #bigLs > label.lsq > input::placeholder` |
| 배경색 | `#37474f12` | slate-800 #37474f (거리 0) · 팔레트 색 반투명 | 5 | 5 | 5 | `[Defect 분류] #bigLs > span.lspk > button` ×2<br>`[Defect 분류] #bigClear`<br>`[Defect 분류] #bigFlt > div.fact > button` |
| 배경색 | `#334d4d14` | slate-800 #37474f (거리 7) | 4 | 4 | 4 | `[Defect 분류] label.rng > span.prs.off > i.prs-fill` ×4 |
| 모서리 | `13px` | btn-l 12px | 3 | 3 | 3 | `[Defect 분류] div.b5tabs > button > b` ×3 |
| 모서리 | `3px` | r-xs 4px | 1 | 1 | 1 | `div.kept-screen > div.defect-tabs.has-ink > span.tab-ink.line` |
| 모서리 | `50%` | r-full 999px(원 · 알약) | 1 | 1 | 1 | `[Defect 분류] header > label.ptg > span.q` |

가로 넘침:

| 종류 | 선택자 | 1100 | 1280 | 1920 |
|---|---|---|---|---|
| 가로 스크롤 | `[Defect 분류] #bigList` | 730px | 550px | — |
| 잘림(…) | `[Defect 분류] #bigList > div.bh > span.num` | 9px | 9px | 9px |

### 24. CAMTEK › Defect 분석 › Defect 분류 › 5-1 목록(자료 있음)

읽은 요소: 1100 = 237 · 1280 = 237 · 1920 = 237

| 항목 | 값 | 가까운 토큰 | 1100 | 1280 | 1920 | 대표 선택자 |
|---|---|---|---:|---:|---:|---|
| 글자색 | `#757575` | grey-600 #5f6b7a (거리 25) | 9 | 9 | 9 | `[Defect 분류] #bigFltIn > label.rng > input::placeholder` ×8<br>`[Defect 분류] #bigLs > label.lsq > input::placeholder` |
| 배경색 | `#37474f12` | slate-800 #37474f (거리 0) · 팔레트 색 반투명 | 5 | 5 | 5 | `[Defect 분류] #bigLs > span.lspk > button` ×2<br>`[Defect 분류] #bigClear`<br>`[Defect 분류] #bigFlt > div.fact > button` |
| 배경색 | `#334d4d14` | slate-800 #37474f (거리 7) | 4 | 4 | 4 | `[Defect 분류] label.rng > span.prs.off > i.prs-fill` ×3<br>`[Defect 분류] label.rng > span.prs > i.prs-fill` |
| 모서리 | `13px` | btn-l 12px | 3 | 3 | 3 | `[Defect 분류] div.b5tabs > button > b` ×3 |
| 모서리 | `3px` | r-xs 4px | 1 | 1 | 1 | `div.kept-screen > div.defect-tabs.has-ink > span.tab-ink.line` |
| 모서리 | `50%` | r-full 999px(원 · 알약) | 1 | 1 | 1 | `[Defect 분류] header > label.ptg > span.q` |

가로 넘침:

| 종류 | 선택자 | 1100 | 1280 | 1920 |
|---|---|---|---|---|
| 가로 스크롤 | `[Defect 분류] #bigList` | 730px | 550px | — |
| 잘림(…) | `[Defect 분류] #bigList > div.bh > span.num` | 9px | 9px | 9px |

### 25. CAMTEK › Defect 분석 › Defect 분류 › 5-2 결과 목록

읽은 요소: 1100 = 280 · 1280 = 280 · 1920 = 280

| 항목 | 값 | 가까운 토큰 | 1100 | 1280 | 1920 | 대표 선택자 |
|---|---|---|---:|---:|---:|---|
| 글자색 | `#757575` | grey-600 #5f6b7a (거리 25) | 9 | 9 | 9 | `[Defect 분류] #bigFltIn > label.rng > input::placeholder` ×8<br>`[Defect 분류] #b5Ls > label.lsq > input::placeholder` |
| 글자색 | `#d4a106` | amber-500 #e0a526 (거리 34) | 2 | 2 | 2 | `[Defect 분류] #b5sum > div.kpi.new > b` ×2 |
| 글자색 | `#0fa3a3` | emerald-500 #10b981 (거리 41) | 1 | 1 | 1 | `[Defect 분류] #b5sum > div.kpi.keep > b` |
| 글자색 | `#e5383b` | orange-500 #e0704b (거리 58) | 1 | 1 | 1 | `[Defect 분류] #b5sum > div.kpi.gone > b` |
| 배경색 | `#37474f12` | slate-800 #37474f (거리 0) · 팔레트 색 반투명 | 6 | 6 | 6 | `[Defect 분류] #b5Ls > span.lspk > button` ×2<br>`[Defect 분류] #b5csv`<br>`[Defect 분류] #bigFlt > div.fact > button` |
| 배경색 | `#334d4d14` | slate-800 #37474f (거리 7) | 4 | 4 | 4 | `[Defect 분류] label.rng > span.prs.off > i.prs-fill` ×3<br>`[Defect 분류] label.rng > span.prs > i.prs-fill` |
| 글자 크기 | `24px` | display 28px | 4 | 4 | 4 | `[Defect 분류] #b5sum > div.kpi.new > b` ×2<br>`[Defect 분류] #b5sum > div.kpi.keep > b`<br>`[Defect 분류] #b5sum > div.kpi.gone > b` |
| 모서리 | `13px` | btn-l 12px | 3 | 3 | 3 | `[Defect 분류] div.b5tabs > button > b` ×3 |
| 모서리 | `3px` | r-xs 4px | 1 | 1 | 1 | `div.kept-screen > div.defect-tabs.has-ink > span.tab-ink.line` |
| 모서리 | `50%` | r-full 999px(원 · 알약) | 1 | 1 | 1 | `[Defect 분류] header > label.ptg > span.q` |

가로 넘침:

| 종류 | 선택자 | 1100 | 1280 | 1920 |
|---|---|---|---|---|
| 가로 스크롤 | `[Defect 분류] #b5list` | 2110px | 1930px | 1330px |
| 가로 스크롤 | `[Defect 분류] #b5slotBox > div.tblwrap` | 249px | 69px | — |
| 잘림(…) | `[Defect 분류] #b5list > div.br.st-none > span` | 142px | 142px | 142px |

### 26. CAMTEK › Defect 분석 › Defect 분류 › 5-3 사진 정밀 조사 · 리스트

읽은 요소: 1100 = 323 · 1280 = 323 · 1920 = 323

| 항목 | 값 | 가까운 토큰 | 1100 | 1280 | 1920 | 대표 선택자 |
|---|---|---|---:|---:|---:|---|
| 글자색 | `#757575` | grey-600 #5f6b7a (거리 25) | 9 | 9 | 9 | `[Defect 분류] #bigFltIn > label.rng > input::placeholder` ×8<br>`[Defect 분류] #c5Ls > label.lsq > input::placeholder` |
| 배경색 | `#37474f12` | slate-800 #37474f (거리 0) · 팔레트 색 반투명 | 11 | 11 | 11 | `[Defect 분류] div.row.c5top > div.viewtabs > button`<br>`[Defect 분류] #c5pickAll`<br>`[Defect 분류] #c5pickNone` |
| 배경색 | `#334d4d14` | slate-800 #37474f (거리 7) | 4 | 4 | 4 | `[Defect 분류] label.rng > span.prs.off > i.prs-fill` ×3<br>`[Defect 분류] label.rng > span.prs > i.prs-fill` |
| 배경색 | `#000000` | on-emerald #04231a (거리 44) | 2 | 2 | 2 | `[Defect 분류] #c5Color`<br>`[Defect 분류] #c5Gray` |
| 배경색 | `#000000cc` | on-emerald #04231a (거리 44) | 2 | 2 | 2 | `[Defect 분류] #c5Color > figcaption`<br>`[Defect 분류] #c5Gray > figcaption` |
| 모서리 | `13px` | btn-l 12px | 3 | 3 | 3 | `[Defect 분류] div.b5tabs > button > b` ×3 |
| 모서리 | `3px` | r-xs 4px | 1 | 1 | 1 | `div.kept-screen > div.defect-tabs.has-ink > span.tab-ink.line` |
| 모서리 | `50%` | r-full 999px(원 · 알약) | 1 | 1 | 1 | `[Defect 분류] header > label.ptg > span.q` |

가로 넘침:

| 종류 | 선택자 | 1100 | 1280 | 1920 |
|---|---|---|---|---|
| 페이지 가로 밀림 | `(페이지 전체 — 창에 가로 스크롤)` | 204px | — | — |
| 가로 스크롤 | `[Defect 분류] #c5list` | — | 603px | 270px |
| 밖으로 넘침 | `div > div.kept-screen > div.dfx-host.ready` | 236px | — | — |
| 밖으로 넘침 | `[Defect 분류] div.dfx-body.para` | 236px | — | — |
| 밖으로 넘침 | `[Defect 분류] div.dfx-body.para > div.wrap` | 236px | — | — |
| 밖으로 넘침 | `[Defect 분류] div.dfx-body.para > div.wrap > main` | 236px | — | — |
| 밖으로 넘침 | `[Defect 분류] #step5` | 236px | — | — |
| 밖으로 넘침 | `[Defect 분류] #b5p3` | 236px | — | — |
| 밖으로 넘침 | `[Defect 분류] #c5one` | 236px | — | — |
| 밖으로 넘침 | `html > body` | 204px | — | — |
| 밖으로 넘침 | `#root` | 204px | — | — |
| 밖으로 넘침 | `#root > div.app` | 204px | — | — |
| 밖으로 넘침 | `#main` | 204px | — | — |
| 잘림(…) | `[Defect 분류] #c5list > div.bh > span.num` | 15px | 15px | 15px |

### 27. CAMTEK › Defect 분석 › Defect 분류 › 5-3 사진 정밀 조사 · 격자 구조

읽은 요소: 1100 = 238 · 1280 = 238 · 1920 = 238

| 항목 | 값 | 가까운 토큰 | 1100 | 1280 | 1920 | 대표 선택자 |
|---|---|---|---:|---:|---:|---|
| 글자색 | `#757575` | grey-600 #5f6b7a (거리 25) | 9 | 9 | 9 | `[Defect 분류] #bigFltIn > label.rng > input::placeholder` ×8<br>`[Defect 분류] #c5Ls > label.lsq > input::placeholder` |
| 배경색 | `#37474f12` | slate-800 #37474f (거리 0) · 팔레트 색 반투명 | 10 | 10 | 10 | `[Defect 분류] div.row.c5top > div.viewtabs > button`<br>`[Defect 분류] #c5pickAll`<br>`[Defect 분류] #c5pickNone` |
| 배경색 | `#334d4d14` | slate-800 #37474f (거리 7) | 4 | 4 | 4 | `[Defect 분류] label.rng > span.prs.off > i.prs-fill` ×3<br>`[Defect 분류] label.rng > span.prs > i.prs-fill` |
| 배경색 | `#00000099` | on-emerald #04231a (거리 44) | 2 | 2 | 2 | `[Defect 분류] div.g5.st-ok > div.gi > div::before` ×2 |
| 배경색 | `#000000` | on-emerald #04231a (거리 44) | 1 | 1 | 1 | `[Defect 분류] #c5grid > div.g5.st-ok > div.gi` |
| 테두리색 | `#0fa3a3` | emerald-500 #10b981 (거리 41) | 1 | 1 | 1 | `[Defect 분류] #c5grid > div.g5.st-ok` |
| 글자 크기 | `10px` | caption-s 11px | 2 | 2 | 2 | `[Defect 분류] div.g5.st-ok > div.gi > div::before` ×2 |
| 모서리 | `3px` | r-xs 4px | 3 | 3 | 3 | `[Defect 분류] div.g5.st-ok > div.gi > div::before` ×2<br>`div.kept-screen > div.defect-tabs.has-ink > span.tab-ink.line` |
| 모서리 | `13px` | btn-l 12px | 3 | 3 | 3 | `[Defect 분류] div.b5tabs > button > b` ×3 |
| 모서리 | `50%` | r-full 999px(원 · 알약) | 1 | 1 | 1 | `[Defect 분류] header > label.ptg > span.q` |

가로 넘침 없음.

### 28. CAMTEK › Defect 분석 › Defect Map

읽은 요소: 1100 = 82 · 1280 = 82 · 1920 = 82

| 항목 | 값 | 가까운 토큰 | 1100 | 1280 | 1920 | 대표 선택자 |
|---|---|---|---:|---:|---:|---|
| 글자 크기 | `18px` | h2 20px | 1 | 1 | 1 | `[Defect Map] #step1 > h2` |
| 모서리 | `50%` | r-full 999px(원 · 알약) | 5 | 5 | 5 | `[Defect Map] nav > button > span.n` ×4<br>`[Defect Map] header > label.ptg > span.q` |
| 모서리 | `3px` | r-xs 4px | 1 | 1 | 1 | `div.kept-screen > div.defect-tabs.has-ink > span.tab-ink.line` |

가로 넘침 없음.

### 29. CAMTEK › Defect 분석 › Defect Map › Step 1 (Lot 1개 넣음)

읽은 요소: 1100 = 100 · 1280 = 100 · 1920 = 100

| 항목 | 값 | 가까운 토큰 | 1100 | 1280 | 1920 | 대표 선택자 |
|---|---|---|---:|---:|---:|---|
| 글자색 | `#757575` | grey-600 #5f6b7a (거리 25) | 2 | 2 | 2 | `[Defect Map] tr > td > input::placeholder` ×2 |
| 배경색 | `#37474f12` | slate-800 #37474f (거리 0) · 팔레트 색 반투명 | 1 | 1 | 1 | `[Defect Map] tr > td > button` |
| 글자 크기 | `18px` | h2 20px | 1 | 1 | 1 | `[Defect Map] #step1 > h2` |
| 모서리 | `50%` | r-full 999px(원 · 알약) | 5 | 5 | 5 | `[Defect Map] nav > button > span.n` ×4<br>`[Defect Map] header > label.ptg > span.q` |
| 모서리 | `3px` | r-xs 4px | 1 | 1 | 1 | `div.kept-screen > div.defect-tabs.has-ink > span.tab-ink.line` |

가로 넘침 없음.

### 30. CAMTEK › Defect 분석 › Defect Map › Step 2

읽은 요소: 1100 = 92 · 1280 = 92 · 1920 = 92

| 항목 | 값 | 가까운 토큰 | 1100 | 1280 | 1920 | 대표 선택자 |
|---|---|---|---:|---:|---:|---|
| 글자 크기 | `18px` | h2 20px | 1 | 1 | 1 | `[Defect Map] #step2 > h2` |
| 모서리 | `50%` | r-full 999px(원 · 알약) | 5 | 5 | 5 | `[Defect Map] nav > button > span.n` ×4<br>`[Defect Map] header > label.ptg > span.q` |
| 모서리 | `3px` | r-xs 4px | 1 | 1 | 1 | `div.kept-screen > div.defect-tabs.has-ink > span.tab-ink.line` |

가로 넘침 없음.

### 31. CAMTEK › Defect 분석 › Defect Map › Step 3 (영역 · 목록 · 최종 목록)

읽은 요소: 1100 = 347 · 1280 = 347 · 1920 = 347

| 항목 | 값 | 가까운 토큰 | 1100 | 1280 | 1920 | 대표 선택자 |
|---|---|---|---:|---:|---:|---|
| 글자색 | `#757575` | grey-600 #5f6b7a (거리 25) | 11 | 11 | 11 | `[Defect Map] div.fb.frng > label.rng > input::placeholder` ×8<br>`[Defect Map] div.row > label > input::placeholder` ×2<br>`[Defect Map] #p3Ls > label.lsq > input::placeholder` |
| 배경색 | `#37474f12` | slate-800 #37474f (거리 0) · 팔레트 색 반투명 | 8 | 8 | 8 | `[Defect Map] #p3Ls > span.lspk > button` ×3<br>`[Defect Map] #p3Pop`<br>`[Defect Map] #p3Flt > div.fact > button` |
| 배경색 | `#334d4d14` | slate-800 #37474f (거리 7) | 4 | 4 | 4 | `[Defect Map] label.rng > span.prs.off > i.prs-fill` ×3<br>`[Defect Map] label.rng > span.prs > i.prs-fill` |
| 배경색 | `#000000` | on-emerald #04231a (거리 44) | 2 | 2 | 2 | `[Defect Map] #p3Color`<br>`[Defect Map] #p3Gray` |
| 배경색 | `#00000099` | on-emerald #04231a (거리 44) | 2 | 2 | 2 | `[Defect Map] #p3Color > figcaption`<br>`[Defect Map] #p3Gray > figcaption` |
| 글자 크기 | `18px` | h2 20px | 1 | 1 | 1 | `[Defect Map] #step3 > h2` |
| 모서리 | `50%` | r-full 999px(원 · 알약) | 7 | 7 | 7 | `[Defect Map] nav > button > span.n` ×4<br>`[Defect Map] #p3Lg > span > i` ×2<br>`[Defect Map] header > label.ptg > span.q` |
| 모서리 | `3px` | r-xs 4px | 2 | 2 | 2 | `div.kept-screen > div.defect-tabs.has-ink > span.tab-ink.line`<br>`[Defect Map] tr > td > i.chip` |

가로 넘침:

| 종류 | 선택자 | 1100 | 1280 | 1920 |
|---|---|---|---|---|
| 가로 스크롤 | `[Defect Map] #p3List` | 1936px | 1846px | 1546px |
| 잘림(…) | `[Defect Map] #p3List > div.bh > span.num` | 5px | 5px | 5px |

### 32. CAMTEK › Defect 분석 › Defect Map › Step 4

읽은 요소: 1100 = 251 · 1280 = 251 · 1920 = 251

| 항목 | 값 | 가까운 토큰 | 1100 | 1280 | 1920 | 대표 선택자 |
|---|---|---|---:|---:|---:|---|
| 글자색 | `#757575` | grey-600 #5f6b7a (거리 25) | 11 | 11 | 11 | `[Defect Map] div.fb.frng > label.rng > input::placeholder` ×8<br>`[Defect Map] div.row > label > input::placeholder` ×2<br>`[Defect Map] #p4Ls > label.lsq > input::placeholder` |
| 글자색 | `#ffd2d2` | red-50 #fdecea (거리 35) | 1 | 1 | 1 | `[Defect Map] #p4Color > div.ph` |
| 배경색 | `#37474f12` | slate-800 #37474f (거리 0) · 팔레트 색 반투명 | 10 | 10 | 10 | `[Defect Map] #p4Ls > span.lspk > button` ×3<br>`[Defect Map] div.card > div.row > button` ×2<br>`[Defect Map] #p4Pop` |
| 배경색 | `#334d4d14` | slate-800 #37474f (거리 7) | 4 | 4 | 4 | `[Defect Map] label.rng > span.prs.off > i.prs-fill` ×4 |
| 배경색 | `#000000` | on-emerald #04231a (거리 44) | 2 | 2 | 2 | `[Defect Map] #p4Color`<br>`[Defect Map] #p4Gray` |
| 배경색 | `#00000099` | on-emerald #04231a (거리 44) | 2 | 2 | 2 | `[Defect Map] #p4Color > figcaption`<br>`[Defect Map] #p4Gray > figcaption` |
| 글자 크기 | `18px` | h2 20px | 1 | 1 | 1 | `[Defect Map] #step4 > h2` |
| 모서리 | `50%` | r-full 999px(원 · 알약) | 8 | 8 | 8 | `[Defect Map] nav > button > span.n` ×4<br>`[Defect Map] #p4Lg > span > i` ×3<br>`[Defect Map] header > label.ptg > span.q` |
| 모서리 | `3px` | r-xs 4px | 1 | 1 | 1 | `div.kept-screen > div.defect-tabs.has-ink > span.tab-ink.line` |

가로 넘침:

| 종류 | 선택자 | 1100 | 1280 | 1920 |
|---|---|---|---|---|
| 가로 스크롤 | `[Defect Map] #p4List` | 1936px | 1846px | 1546px |
| 잘림(…) | `[Defect Map] #p4List > div.bh > span.num` | 5px | 5px | 5px |

### 33. CAMTEK › Wafer Map 수정하기 › 폴더

읽은 요소: 1100 = 45 · 1280 = 45 · 1920 = 45

| 항목 | 값 | 가까운 토큰 | 1100 | 1280 | 1920 | 대표 선택자 |
|---|---|---|---:|---:|---:|---|
| 배경색 | `#37474f12` | slate-800 #37474f (거리 0) · 팔레트 색 반투명 | 1 | 1 | 1 | `section.panel.wm-panel > div.wme-pickrow > button` |

가로 넘침 없음.

### 34. CAMTEK › Wafer Map 수정하기 › 맵 목록

읽은 요소: 1100 = 72 · 1280 = 72 · 1920 = 72

| 항목 | 값 | 가까운 토큰 | 1100 | 1280 | 1920 | 대표 선택자 |
|---|---|---|---:|---:|---:|---|
| 배경색 | `#37474f12` | slate-800 #37474f (거리 0) · 팔레트 색 반투명 | 2 | 2 | 2 | `section.panel.wm-panel > div.wme-listbar > button`<br>`tr > td.wme-open > button.wme-tb` |

가로 넘침 없음.

### 35. CAMTEK › Wafer Map 수정하기 › 편집

읽은 요소: 1100 = 358 · 1280 = 358 · 1920 = 358

| 항목 | 값 | 가까운 토큰 | 1100 | 1280 | 1920 | 대표 선택자 |
|---|---|---|---:|---:|---:|---|
| 배경색 | `#37474f12` | slate-800 #37474f (거리 0) · 팔레트 색 반투명 | 6 | 6 | 6 | `div.wme > div.wme-bar > button.wme-tb` ×4<br>`header.wme-head > div.wme-actions > button`<br>`aside.wme-side > div.wme-add > button` |
| 배경색 | `#f3f5f8` | grey-50 #f7f9fb (거리 6) | 1 | 1 | 1 | `div.wme > div.wme-body > div.wme-canvas` |
| 글자 크기 | `12.5px` | body-s 13px | 48 | 48 | 48 | `li > button > span` ×48 |
| 글자 크기 | `18px` | h2 20px | 1 | 1 | 1 | `header.wme-head > div.wme-title > h3` |

가로 넘침:

| 종류 | 선택자 | 1100 | 1280 | 1920 |
|---|---|---|---|---|
| 잘림(…) | `li > button > span` | 134px ×5 | 94px | 94px |

### 36. KLA › KLA 자재 찾기

읽은 요소: 1100 = 63 · 1280 = 63 · 1920 = 63

| 항목 | 값 | 가까운 토큰 | 1100 | 1280 | 1920 | 대표 선택자 |
|---|---|---|---:|---:|---:|---|
| 배경색 | `#f4f7fa` | grey-50 #f7f9fb (거리 4) | 1 | 1 | 1 | `div.bv.kla-find > div.mhead > button.gear` |
| 배경색 | `#37474f12` | slate-800 #37474f (거리 0) · 팔레트 색 반투명 | 1 | 1 | 1 | `div.bv.kla-find > p.hint > button` |
| 테두리색 | `#c9d6e3` | grey-300 #cfd8e3 (거리 6) | 1 | 1 | 1 | `div.bv.kla-find > div.mhead > button.gear` |

가로 넘침 없음.

### 37. TB500 Review 조회 › 조회 전

읽은 요소: 1100 = 58 · 1280 = 58 · 1920 = 58

| 항목 | 값 | 가까운 토큰 | 1100 | 1280 | 1920 | 대표 선택자 |
|---|---|---|---:|---:|---:|---|
| 배경색 | `#37474f12` | slate-800 #37474f (거리 0) · 팔레트 색 반투명 | 3 | 3 | 3 | `div.tb5-input > div.tb5-row > button` ×2<br>`div.tb5-box > div.tb5-row > button` |

가로 넘침:

| 종류 | 선택자 | 1100 | 1280 | 1920 |
|---|---|---|---|---|
| 잘림 | `div.tb5-box > div.tb5-row > input` | 124px | 34px | — |

### 38. TB500 Review 조회 › 조회 결과

읽은 요소: 1100 = 153 · 1280 = 153 · 1920 = 153

| 항목 | 값 | 가까운 토큰 | 1100 | 1280 | 1920 | 대표 선택자 |
|---|---|---|---:|---:|---:|---|
| 글자색 | `#6d28d9` | grey-500 #7a8798 (거리 116) | 3 | 3 | 3 | `tr > td > span.tb5-proc.aoi` ×2<br>`tr.tb5-rowneed > td > span.tb5-proc.aoi` |
| 글자색 | `#be185d` | red-700 #a33820 (거리 74) | 3 | 3 | 3 | `tr > td > span.tb5-proc.review` ×2<br>`tr.tb5-rowneed > td > span.tb5-proc.review` |
| 글자색 | `#15803d` | emerald-700 #047857 (거리 32) | 2 | 2 | 2 | `tr > td > span.tb5-equip.camtek`<br>`tr.tb5-rowneed > td > span.tb5-equip.camtek` |
| 배경색 | `#37474f12` | slate-800 #37474f (거리 0) · 팔레트 색 반투명 | 12 | 12 | 12 | `tr > td.tb5-acts > button.tb5-mini` ×4<br>`div.tb5-box > div.tb5-row > button` ×2<br>`div.tb5-input > div.tb5-row > button` ×2 |
| 배경색 | `#fff5f4` | grey-50 #f7f9fb (거리 11) | 7 | 7 | 7 | `tbody > tr.tb5-rowneed > td` ×3<br>`tbody > tr.tb5-rowneed > td.tb5-sname`<br>`tbody > tr.tb5-rowneed > td.tb5-layer` |
| 배경색 | `#ede9fe` | grey-100 #eef2f4 (거리 13) | 3 | 3 | 3 | `tr > td > span.tb5-proc.aoi` ×2<br>`tr.tb5-rowneed > td > span.tb5-proc.aoi` |
| 배경색 | `#fce7f3` | red-50 #fdecea (거리 10) | 3 | 3 | 3 | `tr > td > span.tb5-proc.review` ×2<br>`tr.tb5-rowneed > td > span.tb5-proc.review` |
| 배경색 | `#dcfce7` | emerald-100 #d6f2e6 (거리 12) | 2 | 2 | 2 | `tr > td > span.tb5-equip.camtek`<br>`tr.tb5-rowneed > td > span.tb5-equip.camtek` |
| 배경색 | `#ffedd5` | amber-50 #fff4e7 (거리 19) | 1 | 1 | 1 | `td.tb5-hits > span.tb5-hit > span.tb5-scan.part` |
| 테두리색 | `#c4b5fd` | grey-300 #cfd8e3 (거리 45) | 3 | 3 | 3 | `tr > td > span.tb5-proc.aoi` ×2<br>`tr.tb5-rowneed > td > span.tb5-proc.aoi` |
| 테두리색 | `#f9a8d4` | slate-100 #cfd8dc (거리 64) | 3 | 3 | 3 | `tr > td > span.tb5-proc.review` ×2<br>`tr.tb5-rowneed > td > span.tb5-proc.review` |
| 테두리색 | `#86efac` | emerald-200 #a7e0cb (거리 48) | 2 | 2 | 2 | `tr > td > span.tb5-equip.camtek`<br>`tr.tb5-rowneed > td > span.tb5-equip.camtek` |
| 테두리색 | `#fca5a5` | slate-100 #cfd8dc (거리 87) | 1 | 1 | 1 | `td.tb5-hits > span.tb5-vsum > span.tb5-scan.none` |
| 테두리색 | `#fdba74` | amber-500 #e0a526 (거리 86) | 1 | 1 | 1 | `td.tb5-hits > span.tb5-hit > span.tb5-scan.part` |
| 모서리 | `7px` | r-s 6px | 6 | 6 | 6 | `tr > td > span.tb5-proc.aoi` ×2<br>`tr > td > span.tb5-proc.review` ×2<br>`tr.tb5-rowneed > td > span.tb5-proc.aoi` |

가로 넘침:

| 종류 | 선택자 | 1100 | 1280 | 1920 |
|---|---|---|---|---|
| 가로 스크롤 | `section.panel.tb5 > div.tb5-result > div.table-scroll.tb5-scroll` | 331px | 151px | — |
| 잘림 | `div.tb5-box > div.tb5-row > input` | — | 10px | — |

### 39. TB500 Review 조회 › Lot History 창(창 안만)

읽은 요소: 1100 = 192 · 1280 = 192 · 1920 = 192

| 항목 | 값 | 가까운 토큰 | 1100 | 1280 | 1920 | 대표 선택자 |
|---|---|---|---:|---:|---:|---|
| 글자색 | `#2563eb` | slate-500 #607d8b (거리 116) | 1 | 1 | 1 | `svg > g > text.sv-m` |
| 글자색 | `#1d4db7` | grey-700 #425872 (거리 79) | 1 | 1 | 1 | `ol.tb5-hlist > li.tb5-hrow > span.tb5-mchip` |
| 글자색 | `#15803d` | emerald-700 #047857 (거리 32) | 1 | 1 | 1 | `ol.tb5-hlist > li.tb5-hrow > span.tb5-equip.camtek` |
| 배경색 | `#37474f12` | slate-800 #37474f (거리 0) · 팔레트 색 반투명 | 2 | 2 | 2 | `dialog.tb5-win > div.tb5-whead > button`<br>`li.tb5-hrow > div.tb5-hw > button.tb5-mini.tb5-mono` |
| 배경색 | `#0f766e` | emerald-700 #047857 (거리 26) | 1 | 1 | 1 | `ol.tb5-hlist > li.tb5-hrow > span.tb5-lchip` |
| 배경색 | `#dcfce7` | emerald-100 #d6f2e6 (거리 12) | 1 | 1 | 1 | `ol.tb5-hlist > li.tb5-hrow > span.tb5-equip.camtek` |
| 배경색 | `#ffedd5` | amber-50 #fff4e7 (거리 19) | 1 | 1 | 1 | `li.tb5-hrow > div.tb5-hw > span.tb5-scan.part` |
| 테두리색 | `#2563eb` | slate-500 #607d8b (거리 116) | 1 | 1 | 1 | `ol.tb5-hlist > li.tb5-hrow > span.tb5-mchip` |
| 테두리색 | `#86efac` | emerald-200 #a7e0cb (거리 48) | 1 | 1 | 1 | `ol.tb5-hlist > li.tb5-hrow > span.tb5-equip.camtek` |
| 테두리색 | `#fdba74` | amber-500 #e0a526 (거리 86) | 1 | 1 | 1 | `li.tb5-hrow > div.tb5-hw > span.tb5-scan.part` |
| 테두리색 | `#fca5a5` | slate-100 #cfd8dc (거리 87) | 1 | 1 | 1 | `summary > span.tb5-vsum > span.tb5-scan.none` |
| 글자 크기 | `22px` | h2 20px | 3 | 3 | 3 | `div.tb5-kpi > div > b` ×3 |
| 글자 크기 | `18px` | h2 20px | 1 | 1 | 1 | `dialog.tb5-win > div.tb5-whead > h3` |
| 모서리 | `50%` | r-full 999px(원 · 알약) | 1 | 1 | 1 | `ol.tb5-hlist > li.tb5-hrow > span.tb5-hn` |

가로 넘침 없음.

### 40. TB500 Review 조회 › Batch Report 창(창 안만)

읽은 요소: 1100 = 181 · 1280 = 181 · 1920 = 181

| 항목 | 값 | 가까운 토큰 | 1100 | 1280 | 1920 | 대표 선택자 |
|---|---|---|---:|---:|---:|---|
| 배경색 | `#37474f12` | slate-800 #37474f (거리 0) · 팔레트 색 반투명 | 1 | 1 | 1 | `dialog.tb5-win > div.tb5-whead > button` |
| 배경색 | `#ffedd5` | amber-50 #fff4e7 (거리 19) | 1 | 1 | 1 | `div.tb5-wbody > p > span.tb5-scan.part` |
| 테두리색 | `#fdba74` | amber-500 #e0a526 (거리 86) | 1 | 1 | 1 | `div.tb5-wbody > p > span.tb5-scan.part` |
| 글자 크기 | `18px` | h2 20px | 1 | 1 | 1 | `dialog.tb5-win > div.tb5-whead > h3.tb5-mono` |

가로 넘침 없음.

### 41. 설정 › 저장 폴더

읽은 요소: 1100 = 119 · 1280 = 119 · 1920 = 119

| 항목 | 값 | 가까운 토큰 | 1100 | 1280 | 1920 | 대표 선택자 |
|---|---|---|---:|---:|---:|---|
| 배경색 | `#37474f12` | slate-800 #37474f (거리 0) · 팔레트 색 반투명 | 3 | 3 | 3 | `section.panel > div.section-heading > button`<br>`section.panel > div.tour-entry > button`<br>`div.subtab-body > div.form-filter > button` |
| 테두리색 | `#cfe7dc` | slate-100 #cfd8dc (거리 15) | 1 | 1 | 1 | `div > section.panel > div.tour-entry` |
| 글자 크기 | `24px` | display 28px | 1 | 1 | 1 | `section.panel > div.tour-entry > span.tour-entry-ic` |
| 모서리 | `3px` | r-xs 4px | 1 | 1 | 1 | `section.panel > div.subtabs.has-ink > span.tab-ink.line` |

가로 넘침 없음.

### 42. 설정 › 로컬 작업 폴더

읽은 요소: 1100 = 76 · 1280 = 76 · 1920 = 76

| 항목 | 값 | 가까운 토큰 | 1100 | 1280 | 1920 | 대표 선택자 |
|---|---|---|---:|---:|---:|---|
| 배경색 | `#37474f12` | slate-800 #37474f (거리 0) · 팔레트 색 반투명 | 5 | 5 | 5 | `section.panel > div.section-heading > button`<br>`section.panel > div.tour-entry > button`<br>`div.open-path > div.open-actions > button` |
| 테두리색 | `#cfe7dc` | slate-100 #cfd8dc (거리 15) | 1 | 1 | 1 | `div > section.panel > div.tour-entry` |
| 글자 크기 | `24px` | display 28px | 1 | 1 | 1 | `section.panel > div.tour-entry > span.tour-entry-ic` |
| 모서리 | `3px` | r-xs 4px | 1 | 1 | 1 | `section.panel > div.subtabs.has-ink > span.tab-ink.line` |

가로 넘침:

| 종류 | 선택자 | 1100 | 1280 | 1920 |
|---|---|---|---|---|
| 잘림 | `div.open-actions > button.cpb > span.cpb-roll` | 10px | 10px | 10px |
| 밖으로 넘침 | `button.cpb > span.cpb-roll > span.cpb-w` | 10px | 10px | 10px |

### 43. 설정 › AOI 장비 호기 루트 › CAMTEK

읽은 요소: 1100 = 156 · 1280 = 156 · 1920 = 156

| 항목 | 값 | 가까운 토큰 | 1100 | 1280 | 1920 | 대표 선택자 |
|---|---|---|---:|---:|---:|---|
| 배경색 | `#37474f12` | slate-800 #37474f (거리 0) · 팔레트 색 반투명 | 5 | 5 | 5 | `div.subtab-body > div.form-filter > button` ×2<br>`section.panel > div.section-heading > button`<br>`section.panel > div.tour-entry > button` |
| 테두리색 | `#cfe7dc` | slate-100 #cfd8dc (거리 15) | 1 | 1 | 1 | `div > section.panel > div.tour-entry` |
| 글자 크기 | `10px` | caption-s 11px | 3 | 3 | 3 | `td.hint > span > small` ×3 |
| 글자 크기 | `24px` | display 28px | 1 | 1 | 1 | `section.panel > div.tour-entry > span.tour-entry-ic` |
| 모서리 | `3px` | r-xs 4px | 2 | 2 | 2 | `section.panel > div.subtabs.has-ink > span.tab-ink.line`<br>`div.subtab-body > div.subtabs.vendor-sub > span.tab-ink.line` |

가로 넘침 없음.

### 44. 설정 › AOI 장비 호기 루트 › KLA

읽은 요소: 1100 = 85 · 1280 = 85 · 1920 = 85

| 항목 | 값 | 가까운 토큰 | 1100 | 1280 | 1920 | 대표 선택자 |
|---|---|---|---:|---:|---:|---|
| 배경색 | `#37474f12` | slate-800 #37474f (거리 0) · 팔레트 색 반투명 | 3 | 3 | 3 | `section.panel > div.section-heading > button`<br>`section.panel > div.tour-entry > button`<br>`div.kla-settings > div.form-filter > button` |
| 배경색 | `#f4fbf8` | grey-50 #f7f9fb (거리 5) | 1 | 1 | 1 | `div.subtab-body > div.kla-settings > div.sbk.on` |
| 테두리색 | `#cfe7dc` | slate-100 #cfd8dc (거리 15) | 1 | 1 | 1 | `div > section.panel > div.tour-entry` |
| 글자 크기 | `24px` | display 28px | 1 | 1 | 1 | `section.panel > div.tour-entry > span.tour-entry-ic` |
| 모서리 | `3px` | r-xs 4px | 2 | 2 | 2 | `section.panel > div.subtabs.has-ink > span.tab-ink.line`<br>`div.subtab-body > div.subtabs.vendor-sub > span.tab-ink.line` |
| 모서리 | `50%` | r-full 999px(원 · 알약) | 2 | 2 | 2 | `div.kla-settings > div.sbk.on > span.sbk-dot`<br>`div.sbk.on > label.sbk-switch > input::after` |

가로 넘침 없음.

### 45. 설정 › 정보

읽은 요소: 1100 = 108 · 1280 = 108 · 1920 = 108

| 항목 | 값 | 가까운 토큰 | 1100 | 1280 | 1920 | 대표 선택자 |
|---|---|---|---:|---:|---:|---|
| 배경색 | `#37474f12` | slate-800 #37474f (거리 0) · 팔레트 색 반투명 | 5 | 5 | 5 | `div.open-path > div.open-actions > button` ×3<br>`section.panel > div.section-heading > button`<br>`section.panel > div.tour-entry > button` |
| 테두리색 | `#cfe7dc` | slate-100 #cfd8dc (거리 15) | 1 | 1 | 1 | `div > section.panel > div.tour-entry` |
| 글자 크기 | `24px` | display 28px | 1 | 1 | 1 | `section.panel > div.tour-entry > span.tour-entry-ic` |
| 모서리 | `50%` | r-full 999px(원 · 알약) | 2 | 2 | 2 | `div.devrow > label.switch > input::after`<br>`div.bv > div.devrow > button.help-btn.lg` |
| 모서리 | `3px` | r-xs 4px | 1 | 1 | 1 | `section.panel > div.subtabs.has-ink > span.tab-ink.line` |

가로 넘침:

| 종류 | 선택자 | 1100 | 1280 | 1920 |
|---|---|---|---|---|
| 잘림 | `div.open-actions > button.cpb > span.cpb-roll` | 10px ×2 | 10px ×2 | 10px ×2 |
| 밖으로 넘침 | `button.cpb > span.cpb-roll > span.cpb-w` | 10px ×2 | 10px ×2 | 10px ×2 |

### 46. 메모 › 특이사항

읽은 요소: 1100 = 80 · 1280 = 80 · 1920 = 80

| 항목 | 값 | 가까운 토큰 | 1100 | 1280 | 1920 | 대표 선택자 |
|---|---|---|---:|---:|---:|---|
| 배경색 | `#37474f12` | slate-800 #37474f (거리 0) · 팔레트 색 반투명 | 13 | 13 | 13 | `tr > td > button.document-cell` ×8<br>`div.pagination > div > button` ×2<br>`section.panel > div.section-heading > button` |
| 글자 크기 | `18px` | h2 20px | 1 | 1 | 1 | `tr > td > button.document-cell.doc-check` |
| 모서리 | `3px` | r-xs 4px | 1 | 1 | 1 | `div > div.subtabs.has-ink > span.tab-ink.line` |

가로 넘침:

| 종류 | 선택자 | 1100 | 1280 | 1920 |
|---|---|---|---|---|
| 가로 스크롤 | `div > section.panel > div.table-scroll.document-table` | 246px | 66px | — |

### 47. 메모 › 참고자료

읽은 요소: 1100 = 37 · 1280 = 37 · 1920 = 37

| 항목 | 값 | 가까운 토큰 | 1100 | 1280 | 1920 | 대표 선택자 |
|---|---|---|---:|---:|---:|---|
| 배경색 | `#37474f12` | slate-800 #37474f (거리 0) · 팔레트 색 반투명 | 1 | 1 | 1 | `section.panel > div.section-heading > button` |
| 모서리 | `3px` | r-xs 4px | 1 | 1 | 1 | `div > div.subtabs.has-ink > span.tab-ink.line` |

가로 넘침 없음.

### 48. 메모 › 장비 IP

읽은 요소: 1100 = 62 · 1280 = 62 · 1920 = 62

| 항목 | 값 | 가까운 토큰 | 1100 | 1280 | 1920 | 대표 선택자 |
|---|---|---|---:|---:|---:|---|
| 배경색 | `#37474f12` | slate-800 #37474f (거리 0) · 팔레트 색 반투명 | 7 | 7 | 7 | `tr > td > button.document-cell` ×3<br>`div.pagination > div > button` ×2<br>`section.panel > div.section-heading > button` |
| 모서리 | `3px` | r-xs 4px | 1 | 1 | 1 | `div > div.subtabs.has-ink > span.tab-ink.line` |

가로 넘침 없음.

### 49. [Mini] CAMTEK › Batch Report 찾기 · 취합

읽은 요소: 1100 = 88 · 1280 = 88 · 1920 = 88

| 항목 | 값 | 가까운 토큰 | 1100 | 1280 | 1920 | 대표 선택자 |
|---|---|---|---:|---:|---:|---|
| 배경색 | `#f4f7fa` | grey-50 #f7f9fb (거리 4) | 1 | 1 | 1 | `section.panel > div.mhead > button.gear` |
| 테두리색 | `#c9d6e3` | grey-300 #cfd8e3 (거리 6) | 1 | 1 | 1 | `section.panel > div.mhead > button.gear` |
| 모서리 | `50%` | r-full 999px(원 · 알약) | 5 | 5 | 5 | `li.st.todo > button.stbtn > span.dot` ×3<br>`li.st.now > button.stbtn > span.dot`<br>`div.scope-row > div.go > button.help-btn.lg` |
| 모서리 | `2px` | r-xs 4px | 3 | 3 | 3 | `ol.stepper > li.st.todo > span.bar` ×2<br>`ol.stepper > li.st.now > span.bar` |

가로 넘침 없음.

### 50. [Mini] CAMTEK › Defect 분석 › Color·Gray 매칭

읽은 요소: 1100 = 92 · 1280 = 92 · 1920 = 92

| 항목 | 값 | 가까운 토큰 | 1100 | 1280 | 1920 | 대표 선택자 |
|---|---|---|---:|---:|---:|---|
| 배경색 | `#37474f12` | slate-800 #37474f (거리 0) · 팔레트 색 반투명 | 2 | 2 | 2 | `div.step-body > div.form-filter > button`<br>`div.step-body > div.cg-final > button` |
| 모서리 | `50%` | r-full 999px(원 · 알약) | 6 | 6 | 6 | `li.st.todo > button.stbtn > span.dot` ×5<br>`li.st.now > button.stbtn > span.dot` |
| 모서리 | `2px` | r-xs 4px | 5 | 5 | 5 | `ol.stepper > li.st.todo > span.bar` ×4<br>`ol.stepper > li.st.now > span.bar` |
| 모서리 | `3px` | r-xs 4px | 1 | 1 | 1 | `div.kept-screen > div.defect-tabs.has-ink > span.tab-ink.line` |

가로 넘침 없음.

### 51. [Mini] CAMTEK › Defect 분석 › Defect 분류

읽은 요소: 1100 = 186 · 1280 = 186 · 1920 = 186

| 항목 | 값 | 가까운 토큰 | 1100 | 1280 | 1920 | 대표 선택자 |
|---|---|---|---:|---:|---:|---|
| 글자색 | `#757575` | grey-600 #5f6b7a (거리 25) | 9 | 9 | 9 | `[Defect 분류] #bigFltIn > label.rng > input::placeholder` ×8<br>`[Defect 분류] #bigLs > label.lsq > input::placeholder` |
| 배경색 | `#37474f12` | slate-800 #37474f (거리 0) · 팔레트 색 반투명 | 5 | 5 | 5 | `[Defect 분류] #bigLs > span.lspk > button` ×2<br>`[Defect 분류] #bigClear`<br>`[Defect 분류] #bigFlt > div.fact > button` |
| 배경색 | `#334d4d14` | slate-800 #37474f (거리 7) | 4 | 4 | 4 | `[Defect 분류] label.rng > span.prs.off > i.prs-fill` ×4 |
| 모서리 | `13px` | btn-l 12px | 3 | 3 | 3 | `[Defect 분류] div.b5tabs > button > b` ×3 |
| 모서리 | `3px` | r-xs 4px | 1 | 1 | 1 | `div.kept-screen > div.defect-tabs.has-ink > span.tab-ink.line` |
| 모서리 | `50%` | r-full 999px(원 · 알약) | 1 | 1 | 1 | `[Defect 분류] header > label.ptg > span.q` |

가로 넘침:

| 종류 | 선택자 | 1100 | 1280 | 1920 |
|---|---|---|---|---|
| 가로 스크롤 | `[Defect 분류] #bigList` | 730px | 550px | — |
| 잘림(…) | `[Defect 분류] #bigList > div.bh > span.num` | 9px | 9px | 9px |

### 52. [Mini] CAMTEK › Defect 분석 › Defect Map

읽은 요소: 1100 = 79 · 1280 = 79 · 1920 = 79

| 항목 | 값 | 가까운 토큰 | 1100 | 1280 | 1920 | 대표 선택자 |
|---|---|---|---:|---:|---:|---|
| 글자 크기 | `18px` | h2 20px | 1 | 1 | 1 | `[Defect Map] #step1 > h2` |
| 모서리 | `50%` | r-full 999px(원 · 알약) | 5 | 5 | 5 | `[Defect Map] nav > button > span.n` ×4<br>`[Defect Map] header > label.ptg > span.q` |
| 모서리 | `3px` | r-xs 4px | 1 | 1 | 1 | `div.kept-screen > div.defect-tabs.has-ink > span.tab-ink.line` |

가로 넘침 없음.

### 53. [Mini] CAMTEK › Wafer Map 수정하기

읽은 요소: 1100 = 42 · 1280 = 42 · 1920 = 42

| 항목 | 값 | 가까운 토큰 | 1100 | 1280 | 1920 | 대표 선택자 |
|---|---|---|---:|---:|---:|---|
| 배경색 | `#37474f12` | slate-800 #37474f (거리 0) · 팔레트 색 반투명 | 1 | 1 | 1 | `section.panel.wm-panel > div.wme-pickrow > button` |

가로 넘침 없음.

### 54. [Mini] KLA › KLA 자재 찾기

읽은 요소: 1100 = 63 · 1280 = 63 · 1920 = 63

| 항목 | 값 | 가까운 토큰 | 1100 | 1280 | 1920 | 대표 선택자 |
|---|---|---|---:|---:|---:|---|
| 배경색 | `#f4f7fa` | grey-50 #f7f9fb (거리 4) | 1 | 1 | 1 | `div.bv.kla-find > div.mhead > button.gear` |
| 배경색 | `#37474f12` | slate-800 #37474f (거리 0) · 팔레트 색 반투명 | 1 | 1 | 1 | `div.bv.kla-find > p.hint > button` |
| 테두리색 | `#c9d6e3` | grey-300 #cfd8e3 (거리 6) | 1 | 1 | 1 | `div.bv.kla-find > div.mhead > button.gear` |

가로 넘침 없음.

### 55. [Mini] TB500 Review 조회

읽은 요소: 1100 = 59 · 1280 = 59 · 1920 = 59

| 항목 | 값 | 가까운 토큰 | 1100 | 1280 | 1920 | 대표 선택자 |
|---|---|---|---:|---:|---:|---|
| 배경색 | `#37474f12` | slate-800 #37474f (거리 0) · 팔레트 색 반투명 | 4 | 4 | 4 | `div.tb5-box > div.tb5-row > button` ×2<br>`div.tb5-input > div.tb5-row > button` ×2 |

가로 넘침:

| 종류 | 선택자 | 1100 | 1280 | 1920 |
|---|---|---|---|---|
| 잘림 | `div.tb5-box > div.tb5-row > input` | — | 10px | — |

### 56. [Mini] 설정 › 저장 폴더

읽은 요소: 1100 = 106 · 1280 = 106 · 1920 = 106

| 항목 | 값 | 가까운 토큰 | 1100 | 1280 | 1920 | 대표 선택자 |
|---|---|---|---:|---:|---:|---|
| 배경색 | `#37474f12` | slate-800 #37474f (거리 0) · 팔레트 색 반투명 | 3 | 3 | 3 | `section.panel > div.section-heading > button`<br>`section.panel > div.tour-entry > button`<br>`div.subtab-body > div.form-filter > button` |
| 테두리색 | `#cfe7dc` | slate-100 #cfd8dc (거리 15) | 1 | 1 | 1 | `div > section.panel > div.tour-entry` |
| 글자 크기 | `24px` | display 28px | 1 | 1 | 1 | `section.panel > div.tour-entry > span.tour-entry-ic` |
| 모서리 | `3px` | r-xs 4px | 1 | 1 | 1 | `section.panel > div.subtabs.has-ink > span.tab-ink.line` |

가로 넘침 없음.

### 57. [Mini] 설정 › 로컬 작업 폴더

읽은 요소: 1100 = 76 · 1280 = 76 · 1920 = 76

| 항목 | 값 | 가까운 토큰 | 1100 | 1280 | 1920 | 대표 선택자 |
|---|---|---|---:|---:|---:|---|
| 배경색 | `#37474f12` | slate-800 #37474f (거리 0) · 팔레트 색 반투명 | 5 | 5 | 5 | `section.panel > div.section-heading > button`<br>`section.panel > div.tour-entry > button`<br>`div.open-path > div.open-actions > button` |
| 테두리색 | `#cfe7dc` | slate-100 #cfd8dc (거리 15) | 1 | 1 | 1 | `div > section.panel > div.tour-entry` |
| 글자 크기 | `24px` | display 28px | 1 | 1 | 1 | `section.panel > div.tour-entry > span.tour-entry-ic` |
| 모서리 | `3px` | r-xs 4px | 1 | 1 | 1 | `section.panel > div.subtabs.has-ink > span.tab-ink.line` |

가로 넘침:

| 종류 | 선택자 | 1100 | 1280 | 1920 |
|---|---|---|---|---|
| 잘림 | `div.open-actions > button.cpb > span.cpb-roll` | 10px | 10px | 10px |
| 밖으로 넘침 | `button.cpb > span.cpb-roll > span.cpb-w` | 10px | 10px | 10px |

### 58. [Mini] 설정 › AOI 장비 호기 루트 › CAMTEK

읽은 요소: 1100 = 139 · 1280 = 139 · 1920 = 139

| 항목 | 값 | 가까운 토큰 | 1100 | 1280 | 1920 | 대표 선택자 |
|---|---|---|---:|---:|---:|---|
| 배경색 | `#37474f12` | slate-800 #37474f (거리 0) · 팔레트 색 반투명 | 5 | 5 | 5 | `div.subtab-body > div.form-filter > button` ×2<br>`section.panel > div.section-heading > button`<br>`section.panel > div.tour-entry > button` |
| 테두리색 | `#cfe7dc` | slate-100 #cfd8dc (거리 15) | 1 | 1 | 1 | `div > section.panel > div.tour-entry` |
| 글자 크기 | `24px` | display 28px | 1 | 1 | 1 | `section.panel > div.tour-entry > span.tour-entry-ic` |
| 모서리 | `3px` | r-xs 4px | 2 | 2 | 2 | `section.panel > div.subtabs.has-ink > span.tab-ink.line`<br>`div.subtab-body > div.subtabs.vendor-sub > span.tab-ink.line` |

가로 넘침 없음.

### 59. [Mini] 설정 › AOI 장비 호기 루트 › KLA

읽은 요소: 1100 = 85 · 1280 = 85 · 1920 = 85

| 항목 | 값 | 가까운 토큰 | 1100 | 1280 | 1920 | 대표 선택자 |
|---|---|---|---:|---:|---:|---|
| 배경색 | `#37474f12` | slate-800 #37474f (거리 0) · 팔레트 색 반투명 | 3 | 3 | 3 | `section.panel > div.section-heading > button`<br>`section.panel > div.tour-entry > button`<br>`div.kla-settings > div.form-filter > button` |
| 배경색 | `#f4fbf8` | grey-50 #f7f9fb (거리 5) | 1 | 1 | 1 | `div.subtab-body > div.kla-settings > div.sbk.on` |
| 테두리색 | `#cfe7dc` | slate-100 #cfd8dc (거리 15) | 1 | 1 | 1 | `div > section.panel > div.tour-entry` |
| 글자 크기 | `24px` | display 28px | 1 | 1 | 1 | `section.panel > div.tour-entry > span.tour-entry-ic` |
| 모서리 | `3px` | r-xs 4px | 2 | 2 | 2 | `section.panel > div.subtabs.has-ink > span.tab-ink.line`<br>`div.subtab-body > div.subtabs.vendor-sub > span.tab-ink.line` |
| 모서리 | `50%` | r-full 999px(원 · 알약) | 2 | 2 | 2 | `div.kla-settings > div.sbk.on > span.sbk-dot`<br>`div.sbk.on > label.sbk-switch > input::after` |

가로 넘침 없음.

### 60. [Mini] 설정 › 정보

읽은 요소: 1100 = 108 · 1280 = 108 · 1920 = 108

| 항목 | 값 | 가까운 토큰 | 1100 | 1280 | 1920 | 대표 선택자 |
|---|---|---|---:|---:|---:|---|
| 배경색 | `#37474f12` | slate-800 #37474f (거리 0) · 팔레트 색 반투명 | 5 | 5 | 5 | `div.open-path > div.open-actions > button` ×3<br>`section.panel > div.section-heading > button`<br>`section.panel > div.tour-entry > button` |
| 테두리색 | `#cfe7dc` | slate-100 #cfd8dc (거리 15) | 1 | 1 | 1 | `div > section.panel > div.tour-entry` |
| 글자 크기 | `24px` | display 28px | 1 | 1 | 1 | `section.panel > div.tour-entry > span.tour-entry-ic` |
| 모서리 | `50%` | r-full 999px(원 · 알약) | 2 | 2 | 2 | `div.devrow > label.switch > input::after`<br>`div.bv > div.devrow > button.help-btn.lg` |
| 모서리 | `3px` | r-xs 4px | 1 | 1 | 1 | `section.panel > div.subtabs.has-ink > span.tab-ink.line` |

가로 넘침:

| 종류 | 선택자 | 1100 | 1280 | 1920 |
|---|---|---|---|---|
| 잘림 | `div.open-actions > button.cpb > span.cpb-roll` | 10px ×2 | 10px ×2 | 10px ×2 |
| 밖으로 넘침 | `button.cpb > span.cpb-roll > span.cpb-w` | 10px ×2 | 10px ×2 | 10px ×2 |

