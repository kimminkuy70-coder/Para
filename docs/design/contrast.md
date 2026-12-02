# 색 대비 — 실제 화면에서 잰 글자 · 바탕 대비

자동 생성 = `tools/design_audit.mjs` + axe-core 4.14.0(MPL-2.0, 시험 도구 폴더에만 설치 — 프로그램에 넣지 않음) color-contrast 규칙 (2026-12-02 05:50 UTC · 커밋 92c960e 2026-12-02). 다시 만들기:

```bash
npm install --prefix /opt/node-tools axe-core@4.14.0
AUDIT_CONTRAST=1 PARA_TEST_NODE_MODULES=/opt/node-tools/node_modules CODEX_PRIMARY_RUNTIME_PYTHON=python3 node tools/design_audit.mjs
```

감사(`audit.md`)와 같은 화면을 같은 순서로 열고 **폭 1280** 에서 한 번 잰다(글자 · 바탕 색은 폭에 따라 거의 바뀌지 않음).
기준(WCAG 2.x AA): 일반 글자 4.5 : 1, 큰 글자(24px 이상 또는 굵은 18.66px 이상) 3 : 1. axe 는 비활성(disabled) 부품 · 자리표시 글 · 보이지 않는 글을 재지 않는다.
제외: Recipe 값 비교표(`.comparison-viewport`, DESIGN.md 1절 예외) · `canvas` · 화면 읽기 전용(`.sr-only`). 바탕이 그림 · 그라데이션 · 겹친 요소라 자동으로 못 잰 글은 '판정 불가'로 따로 센다.

## 요약

| 항목 | 수 |
|---|---:|
| 잰 화면 | 112 |
| 대비 부족 요소 | 93 |
| 대비 부족 색 짝(글자 · 바탕) | 16 |
| 대비 부족이 나온 화면 | 20 |
| 판정 불가(사람이 볼 것) | 533 — nonBmp 184 · imgNode 112 · bgOverlap 105 · shortTextContent 57 · bgGradient 33 · elmPartiallyObscuring 27 · elmPartiallyObscured 9 · equalRatio 4 · pseudoContent 2 |
| 잴 수 없었던 화면 | CAMTEK › Wafer Map 수정하기 › 저장 창(창 안만) — page.evaluate: Error: No elements found for include in page Context |

## 색 짝별 (고칠 때는 이 표 — 같은 짝은 같은 토큰을 바꾸면 한 번에 고쳐짐)

| 글자색 | 바탕색 | 대비 | 필요 | 요소 수 | 화면 수 | 대표 선택자 |
|---|---|---:|---:|---:|---:|---|
| `#0d9668` | `#ffffff` | 3.76 | 4.5 | 28 | 7 | `section.kpib > button > span.go2` ×10<br>`section.kpib > button.k-re > span.go2` ×6<br>`section.kpib > button.k-open > span.go2` ×6 |
| `#94a3b8` | `#ffffff` | 2.56 | 4.5 | 23 | 6 | `div.chartcard > div.ch > span.hint` ×6<br>`div.prows > div.prow.ph > span` ×6<br>`div.ch > h3 > small` ×4 |
| `#94a3b8` | `#e6ebf0` | 2.13 | 4.5 | 13 | 6 | `div.ll-seg > button.ll-opt.done > b` ×6<br>`div.ll-seg > button.ll-opt.open > b` ×5<br>`div.ll-seg > button.ll-opt.all > b` ×2 |
| `#0d9668` | `#eafaf3` | 3.48 | 4.5 | 7 | 7 | `section.kpib > button.on > span.go2` ×4<br>`section.kpib > button.k-re.on > span.go2`<br>`section.kpib > button.k-open.on > span.go2` |
| `#8d939a` | `#fbfcfd` | 3.01 | 4.5 | 4 | 1 | `tr.muted > td > input` ×4 |
| `#b5c0ce` | `#eceff1` | 1.59 | 4.5 | 3 | 1 | `#row-0 > td` ×3 |
| `#79a699` | `#f3fcf8` | 2.59 | 4.5 | 2 | 2 | `div.keys > span > i.c-p.c-drop` ×2 |
| `#607d8b` | `#f7f9fb` | 4.14 | 4.5 | 2 | 2 | `tr > th.gsep > small` ×2 |
| `#ffffff` | `#607d8b` | 4.37 | 4.5 | 2 | 1 | `ol.tb5-hlist > li.tb5-hrow > span.tb5-lchip` ×2 |
| `#6d747e` | `#f3f5f7` | 4.31 | 4.5 | 2 | 1 | `#row-0 > td > input`<br>`#row-0 > td > select` |
| `#94a3b8` | `#f7f9fb` | 2.42 | 4.5 | 2 | 2 | `div.jobfilter > div.jf-head > span.jf-state` ×2 |
| `#e07b39` | `#ffffff` | 2.97 | 4.5 | 1 | 1 | `ol.tb5-hlist > li.tb5-hrow > span.tb5-mchip` |
| `#2a9d8f` | `#ffffff` | 3.32 | 4.5 | 1 | 1 | `ol.tb5-hlist > li.tb5-hrow > span.tb5-mchip` |
| `#9ba3a7` | `#ffffff` | 2.56 | 4.5 | 1 | 1 | `tr.muted > td > button.linklike` |
| `#10b981` | `#eafaf3` | 2.35 | 4.5 | 1 | 1 | `tr.row-on > td > b.st-on` |
| `#10b981` | `#ffffff` | 2.53 | 4.5 | 1 | 1 | `div.step-body > p > b.st-on` |

## 화면별

### CAMTEK › Batch Report 분석 › 가동률 조사 및 분석 › Lot 추적

| 글자 | 글자색 | 바탕색 | 대비 | 필요 | 크기 | 선택자 |
|---|---|---|---:|---:|---|---|
| Lot 단위 Scan List 보기 → | `#0d9668` | `#eafaf3` | 3.48 | 4.5 | 11px 굵게 | `section.kpib > button.on > span.go2` |
| Batch Report 목록 · 누르면 원문 | `#0d9668` | `#ffffff` | 3.76 | 4.5 | 11px 굵게 | `section.kpib > button > span.go2` |
| 목록 보기 → | `#0d9668` | `#ffffff` | 3.76 | 4.5 | 11px 굵게 | `section.kpib > button.k-re > span.go2` |
| 목록 보기 → | `#0d9668` | `#ffffff` | 3.76 | 4.5 | 11px 굵게 | `section.kpib > button.k-open > span.go2` |
| 목록 보기 → | `#0d9668` | `#ffffff` | 3.76 | 4.5 | 11px 굵게 | `section.kpib > button.k-dup > span.go2` |
| 56 | `#94a3b8` | `#e6ebf0` | 2.13 | 4.5 | 11px 굵게 | `div.ll-seg > button.ll-opt.done > b` |
| 13 | `#94a3b8` | `#e6ebf0` | 2.13 | 4.5 | 11px 굵게 | `div.ll-seg > button.ll-opt.open > b` |

### CAMTEK › Batch Report 분석 › Lot 창(창 안만)

| 글자 | 글자색 | 바탕색 | 대비 | 필요 | 크기 | 선택자 |
|---|---|---|---:|---:|---|---|
| Pass | `#79a699` | `#f3fcf8` | 2.59 | 4.5 | 12px | `div.keys > span > i.c-p.c-drop` |
| 09-09 12:00 · AOI-01 | `#607d8b` | `#f7f9fb` | 4.14 | 4.5 | 11px | `tr > th.gsep > small` |

### TB500 Review 조회 › Lot History 창(창 안만)

| 글자 | 글자색 | 바탕색 | 대비 | 필요 | 크기 | 선택자 |
|---|---|---|---:|---:|---|---|
| AOI-22 | `#e07b39` | `#ffffff` | 2.97 | 4.5 | 12px 굵게 | `ol.tb5-hlist > li.tb5-hrow > span.tb5-mchip` |
| AOI-21 | `#2a9d8f` | `#ffffff` | 3.32 | 4.5 | 12px 굵게 | `ol.tb5-hlist > li.tb5-hrow > span.tb5-mchip` |
| RDL1 | `#ffffff` | `#607d8b` | 4.37 | 4.5 | 12px 굵게 | `ol.tb5-hlist > li.tb5-hrow > span.tb5-lchip` ×2 |

### CAMTEK › Batch Report 분석 › Lot 추적 · Batch Report 목록

| 글자 | 글자색 | 바탕색 | 대비 | 필요 | 크기 | 선택자 |
|---|---|---|---:|---:|---|---|
| Lot 단위 Scan List 보기 → | `#0d9668` | `#ffffff` | 3.76 | 4.5 | 11px 굵게 | `section.kpib > button > span.go2` |
| Batch Report 목록 · 누르면 원문 | `#0d9668` | `#eafaf3` | 3.48 | 4.5 | 11px 굵게 | `section.kpib > button.on > span.go2` |
| 목록 보기 → | `#0d9668` | `#ffffff` | 3.76 | 4.5 | 11px 굵게 | `section.kpib > button.k-re > span.go2` |
| 목록 보기 → | `#0d9668` | `#ffffff` | 3.76 | 4.5 | 11px 굵게 | `section.kpib > button.k-open > span.go2` |
| 목록 보기 → | `#0d9668` | `#ffffff` | 3.76 | 4.5 | 11px 굵게 | `section.kpib > button.k-dup > span.go2` |

### CAMTEK › Batch Report 분석 › Lot 추적 · 재스캔으로 완료 목록

| 글자 | 글자색 | 바탕색 | 대비 | 필요 | 크기 | 선택자 |
|---|---|---|---:|---:|---|---|
| Lot 단위 Scan List 보기 → | `#0d9668` | `#ffffff` | 3.76 | 4.5 | 11px 굵게 | `section.kpib > button > span.go2` ×2 |
| 목록 보기 → | `#0d9668` | `#eafaf3` | 3.48 | 4.5 | 11px 굵게 | `section.kpib > button.k-re.on > span.go2` |
| 목록 보기 → | `#0d9668` | `#ffffff` | 3.76 | 4.5 | 11px 굵게 | `section.kpib > button.k-open > span.go2` |
| 목록 보기 → | `#0d9668` | `#ffffff` | 3.76 | 4.5 | 11px 굵게 | `section.kpib > button.k-dup > span.go2` |
| 69 | `#94a3b8` | `#e6ebf0` | 2.13 | 4.5 | 11px 굵게 | `div.ll-seg > button.ll-opt.all > b` |
| 56 | `#94a3b8` | `#e6ebf0` | 2.13 | 4.5 | 11px 굵게 | `div.ll-seg > button.ll-opt.done > b` |
| 13 | `#94a3b8` | `#e6ebf0` | 2.13 | 4.5 | 11px 굵게 | `div.ll-seg > button.ll-opt.open > b` |

### CAMTEK › Batch Report 분석 › Lot 추적 · Pass하지 못한 Lot 목록

| 글자 | 글자색 | 바탕색 | 대비 | 필요 | 크기 | 선택자 |
|---|---|---|---:|---:|---|---|
| Lot 단위 Scan List 보기 → | `#0d9668` | `#ffffff` | 3.76 | 4.5 | 11px 굵게 | `section.kpib > button > span.go2` ×2 |
| 목록 보기 → | `#0d9668` | `#ffffff` | 3.76 | 4.5 | 11px 굵게 | `section.kpib > button.k-re > span.go2` |
| 목록 보기 → | `#0d9668` | `#eafaf3` | 3.48 | 4.5 | 11px 굵게 | `section.kpib > button.k-open.on > span.go2` |
| 목록 보기 → | `#0d9668` | `#ffffff` | 3.76 | 4.5 | 11px 굵게 | `section.kpib > button.k-dup > span.go2` |
| 69 | `#94a3b8` | `#e6ebf0` | 2.13 | 4.5 | 11px 굵게 | `div.ll-seg > button.ll-opt.all > b` |
| 56 | `#94a3b8` | `#e6ebf0` | 2.13 | 4.5 | 11px 굵게 | `div.ll-seg > button.ll-opt.done > b` |

### CAMTEK › Batch Report 분석 › Lot 추적 · 중복 Scan 목록

| 글자 | 글자색 | 바탕색 | 대비 | 필요 | 크기 | 선택자 |
|---|---|---|---:|---:|---|---|
| Lot 단위 Scan List 보기 → | `#0d9668` | `#ffffff` | 3.76 | 4.5 | 11px 굵게 | `section.kpib > button > span.go2` ×2 |
| 목록 보기 → | `#0d9668` | `#ffffff` | 3.76 | 4.5 | 11px 굵게 | `section.kpib > button.k-re > span.go2` |
| 목록 보기 → | `#0d9668` | `#ffffff` | 3.76 | 4.5 | 11px 굵게 | `section.kpib > button.k-open > span.go2` |
| 목록 보기 → | `#0d9668` | `#eafaf3` | 3.48 | 4.5 | 11px 굵게 | `section.kpib > button.k-dup.on > span.go2` |
| 56 | `#94a3b8` | `#e6ebf0` | 2.13 | 4.5 | 11px 굵게 | `div.ll-seg > button.ll-opt.done > b` |
| 13 | `#94a3b8` | `#e6ebf0` | 2.13 | 4.5 | 11px 굵게 | `div.ll-seg > button.ll-opt.open > b` |

### CAMTEK › Batch Report 분석 › Lot 추적 · 멈춘 이유 호기별 표

| 글자 | 글자색 | 바탕색 | 대비 | 필요 | 크기 | 선택자 |
|---|---|---|---:|---:|---|---|
| Lot 단위 Scan List 보기 → | `#0d9668` | `#eafaf3` | 3.48 | 4.5 | 11px 굵게 | `section.kpib > button.on > span.go2` |
| Batch Report 목록 · 누르면 원문 | `#0d9668` | `#ffffff` | 3.76 | 4.5 | 11px 굵게 | `section.kpib > button > span.go2` |
| 목록 보기 → | `#0d9668` | `#ffffff` | 3.76 | 4.5 | 11px 굵게 | `section.kpib > button.k-re > span.go2` |
| 목록 보기 → | `#0d9668` | `#ffffff` | 3.76 | 4.5 | 11px 굵게 | `section.kpib > button.k-open > span.go2` |
| 목록 보기 → | `#0d9668` | `#ffffff` | 3.76 | 4.5 | 11px 굵게 | `section.kpib > button.k-dup > span.go2` |
| 56 | `#94a3b8` | `#e6ebf0` | 2.13 | 4.5 | 11px 굵게 | `div.ll-seg > button.ll-opt.done > b` |
| 13 | `#94a3b8` | `#e6ebf0` | 2.13 | 4.5 | 11px 굵게 | `div.ll-seg > button.ll-opt.open > b` |

### CAMTEK › Batch Report 분석 › Lot 추적 (개발자 기능 켬)

| 글자 | 글자색 | 바탕색 | 대비 | 필요 | 크기 | 선택자 |
|---|---|---|---:|---:|---|---|
| Lot 단위 Scan List 보기 → | `#0d9668` | `#eafaf3` | 3.48 | 4.5 | 11px 굵게 | `section.kpib > button.on > span.go2` |
| Batch Report 목록 · 누르면 원문 | `#0d9668` | `#ffffff` | 3.76 | 4.5 | 11px 굵게 | `section.kpib > button > span.go2` |
| 목록 보기 → | `#0d9668` | `#ffffff` | 3.76 | 4.5 | 11px 굵게 | `section.kpib > button.k-re > span.go2` |
| 목록 보기 → | `#0d9668` | `#ffffff` | 3.76 | 4.5 | 11px 굵게 | `section.kpib > button.k-open > span.go2` |
| 목록 보기 → | `#0d9668` | `#ffffff` | 3.76 | 4.5 | 11px 굵게 | `section.kpib > button.k-dup > span.go2` |
| 56 | `#94a3b8` | `#e6ebf0` | 2.13 | 4.5 | 11px 굵게 | `div.ll-seg > button.ll-opt.done > b` |
| 13 | `#94a3b8` | `#e6ebf0` | 2.13 | 4.5 | 11px 굵게 | `div.ll-seg > button.ll-opt.open > b` |

### CAMTEK › Batch Report 분석 › Lot 창 (개발자 기능 켬, 창 안만)

| 글자 | 글자색 | 바탕색 | 대비 | 필요 | 크기 | 선택자 |
|---|---|---|---:|---:|---|---|
| Pass | `#79a699` | `#f3fcf8` | 2.59 | 4.5 | 12px | `div.keys > span > i.c-p.c-drop` |
| 09-09 12:00 · AOI-01 | `#607d8b` | `#f7f9fb` | 4.14 | 4.5 | 11px | `tr > th.gsep > small` |

### CAMTEK › Commonality 조사 › 계획 불러옴

| 글자 | 글자색 | 바탕색 | 대비 | 필요 | 크기 | 선택자 |
|---|---|---|---:|---:|---|---|
| — | `#8d939a` | `#fbfcfd` | 3.01 | 4.5 | 12px | `tr.muted > td > input` ×4 |
| 삭제 | `#9ba3a7` | `#ffffff` | 2.56 | 4.5 | 12px 굵게 | `tr.muted > td > button.linklike` |

### CAMTEK › Commonality 조사 › 양식 편집

| 글자 | 글자색 | 바탕색 | 대비 | 필요 | 크기 | 선택자 |
|---|---|---|---:|---:|---|---|
| Scan2d | `#b5c0ce` | `#eceff1` | 1.59 | 4.5 | 12px | `#row-0 > td` ×3 |
| — | `#6d747e` | `#f3f5f7` | 4.31 | 4.5 | 12px | `#row-0 > td > input` |
| RAWLINEARAREA | `#6d747e` | `#f3f5f7` | 4.31 | 4.5 | 12px | `#row-0 > td > select` |

### CAMTEK › 자동 분석 및 취합 › 파라미터 › ② 장비 연결 확인

| 글자 | 글자색 | 바탕색 | 대비 | 필요 | 크기 | 선택자 |
|---|---|---|---:|---:|---|---|
| ✓ 연결됨 | `#10b981` | `#eafaf3` | 2.35 | 4.5 | 12px 굵게 | `tr.row-on > td > b.st-on` |

### CAMTEK › Defect 분석 › Color·Gray 매칭 › 처리 결과

| 글자 | 글자색 | 바탕색 | 대비 | 필요 | 크기 | 선택자 |
|---|---|---|---:|---:|---|---|
| 완료 | `#10b981` | `#ffffff` | 2.53 | 4.5 | 14px 굵게 | `div.step-body > p > b.st-on` |

### 결과 HTML › 가동률_대시보드.html

| 글자 | 글자색 | 바탕색 | 대비 | 필요 | 크기 | 선택자 |
|---|---|---|---:|---:|---|---|
| 2026-09-01 ~ 2026-09-09 | `#94a3b8` | `#ffffff` | 2.56 | 4.5 | 12px | `div.ch > h3 > small` |
| 마우스 = 값 · 누르면 그 호기 | `#94a3b8` | `#ffffff` | 2.56 | 4.5 | 12px | `div.chartcard > div.ch > span.hint` |
| 호기 | `#94a3b8` | `#ffffff` | 2.56 | 4.5 | 11px 굵게 | `div.prows > div.prow.ph > span` ×3 |

### 결과 HTML › 가동률_대시보드.html › WPH · 생산능력

| 글자 | 글자색 | 바탕색 | 대비 | 필요 | 크기 | 선택자 |
|---|---|---|---:|---:|---|---|
| 전체 1개 (고르지 않으면 전체) | `#94a3b8` | `#f7f9fb` | 2.42 | 4.5 | 12px | `div.jobfilter > div.jf-head > span.jf-state` |
| 하위 1 | `#94a3b8` | `#ffffff` | 2.56 | 4.5 | 11px | `div.jf-chips > button.jf-chip > small` |
| 상위 레시피를 고르거나 하위 레시피를 고르면 | `#94a3b8` | `#ffffff` | 2.56 | 4.5 | 12px | `#wphapp > div.viewbar > span.hint` |
| 막대 한 칸 = 호기 1대 (24 × 실제  | `#94a3b8` | `#ffffff` | 2.56 | 4.5 | 12px | `div.ch > h3 > small` |
| 마우스 = 호기별 값 · 누르면 레시피 상세 | `#94a3b8` | `#ffffff` | 2.56 | 4.5 | 12px | `div.chartcard > div.ch > span.hint` |
| 하위 레시피 1개 · 호기 1대 · Batc | `#94a3b8` | `#ffffff` | 2.56 | 4.5 | 11px | `div.capgrp > div.capjob > small` |

### 결과 HTML › BatchReport_Lot추적.html

| 글자 | 글자색 | 바탕색 | 대비 | 필요 | 크기 | 선택자 |
|---|---|---|---:|---:|---|---|
| 막대에 마우스를 올리면 자세히, 누르면 그  | `#94a3b8` | `#ffffff` | 2.56 | 4.5 | 12px | `div.chartcard > div.ch > span.hint` |
| 69 / 69 Lot | `#94a3b8` | `#ffffff` | 2.56 | 4.5 | 12px | `#cnt` |

### 결과 HTML › BatchReport_분석.html

| 글자 | 글자색 | 바탕색 | 대비 | 필요 | 크기 | 선택자 |
|---|---|---|---:|---:|---|---|
| 막대에 마우스를 올리면 자세히, 누르면 그  | `#94a3b8` | `#ffffff` | 2.56 | 4.5 | 12px | `div.chartcard > div.ch > span.hint` |

### 결과 HTML › BatchReport_분석.html › 가동률

| 글자 | 글자색 | 바탕색 | 대비 | 필요 | 크기 | 선택자 |
|---|---|---|---:|---:|---|---|
| 2026-09-01 ~ 2026-09-09 | `#94a3b8` | `#ffffff` | 2.56 | 4.5 | 12px | `div.ch > h3 > small` |
| 마우스 = 값 · 누르면 그 호기 | `#94a3b8` | `#ffffff` | 2.56 | 4.5 | 12px | `div.chartcard > div.ch > span.hint` |
| 호기 | `#94a3b8` | `#ffffff` | 2.56 | 4.5 | 11px 굵게 | `div.prows > div.prow.ph > span` ×3 |

### 결과 HTML › BatchReport_분석.html › WPH · 생산능력

| 글자 | 글자색 | 바탕색 | 대비 | 필요 | 크기 | 선택자 |
|---|---|---|---:|---:|---|---|
| 전체 1개 (고르지 않으면 전체) | `#94a3b8` | `#f7f9fb` | 2.42 | 4.5 | 12px | `div.jobfilter > div.jf-head > span.jf-state` |
| 하위 1 | `#94a3b8` | `#ffffff` | 2.56 | 4.5 | 11px | `div.jf-chips > button.jf-chip > small` |
| 상위 레시피를 고르거나 하위 레시피를 고르면 | `#94a3b8` | `#ffffff` | 2.56 | 4.5 | 12px | `#wphapp > div.viewbar > span.hint` |
| 막대 한 칸 = 호기 1대 (24 × 실제  | `#94a3b8` | `#ffffff` | 2.56 | 4.5 | 12px | `div.ch > h3 > small` |
| 마우스 = 호기별 값 · 누르면 레시피 상세 | `#94a3b8` | `#ffffff` | 2.56 | 4.5 | 12px | `div.chartcard > div.ch > span.hint` |
| 하위 레시피 1개 · 호기 1대 · Batc | `#94a3b8` | `#ffffff` | 2.56 | 4.5 | 11px | `div.capgrp > div.capjob > small` |

