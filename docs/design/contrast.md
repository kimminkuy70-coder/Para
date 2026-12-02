# 색 대비 — 실제 화면에서 잰 글자 · 바탕 대비

자동 생성 = `tools/design_audit.mjs` + axe-core 4.14.0(MPL-2.0, 시험 도구 폴더에만 설치 — 프로그램에 넣지 않음) color-contrast 규칙 (2026-12-02 06:01 UTC · 커밋 3238927 2026-12-02). 다시 만들기:

```bash
npm install --prefix /opt/node-tools axe-core@4.14.0
AUDIT_CONTRAST=1 PARA_TEST_NODE_MODULES=/opt/node-tools/node_modules CODEX_PRIMARY_RUNTIME_PYTHON=python3 node tools/design_audit.mjs
```

감사(`audit.md`)와 같은 화면을 같은 순서로 열고 **폭 1280** 에서 한 번 잰다(글자 · 바탕 색은 폭에 따라 거의 바뀌지 않음).
기준(WCAG 2.x AA): 일반 글자 4.5 : 1, 큰 글자(24px 이상 또는 굵은 18.66px 이상) 3 : 1. axe 는 비활성(disabled) 부품 · 자리표시 글 · 보이지 않는 글을 재지 않는다.
제외: Recipe 값 비교표(`.comparison-viewport`, DESIGN.md 1절 예외) · `canvas` · 화면 읽기 전용(`.sr-only`) · 사용 안 함으로 흐리게 한 줄(`tr.muted`, 비활성과 같은 뜻). 한 글자 숫자는 axe 가 판정을 미루지만 색이 다 읽혔으면 계산값으로 셈. 바탕이 그림 · 그라데이션 · 겹친 요소라 자동으로 못 잰 글은 '판정 불가'로 따로 센다.

## 요약

| 항목 | 수 |
|---|---:|
| 잰 화면 | 112 |
| 대비 부족 요소 | 11 |
| 대비 부족 색 짝(글자 · 바탕) | 7 |
| 대비 부족이 나온 화면 | 5 |
| 판정 불가(사람이 볼 것) | 516 — nonBmp 172 · imgNode 112 · bgOverlap 105 · shortTextContent 49 · bgGradient 33 · elmPartiallyObscuring 30 · elmPartiallyObscured 9 · equalRatio 4 · pseudoContent 2 |

## 색 짝별 (고칠 때는 이 표 — 같은 짝은 같은 토큰을 바꾸면 한 번에 고쳐짐)

| 글자색 | 바탕색 | 대비 | 필요 | 요소 수 | 화면 수 | 대표 선택자 |
|---|---|---:|---:|---:|---:|---|
| `#79a699` | `#f3fcf8` | 2.59 | 4.5 | 2 | 2 | `div.keys > span > i.c-p.c-drop` ×2 |
| `#e0a526` | `#ffffff` | 2.19 | 3 | 2 | 1 | `[Defect 분류] #b5sum > div.kpi.new > b` ×2 |
| `#94a3b8` | `#ffffff` | 2.56 | 4.5 | 2 | 1 | `div.wme-group > span.wme-label > small`<br>`label.field.wme-group > span.wme-label > small` |
| `#ffffff` | `#607d8b` | 4.37 | 4.5 | 2 | 1 | `ol.tb5-hlist > li.tb5-hrow > span.tb5-lchip` ×2 |
| `#10b981` | `#ffffff` | 2.53 | 3 | 1 | 1 | `[Defect 분류] #b5sum > div.kpi.keep > b` |
| `#e07b39` | `#ffffff` | 2.97 | 4.5 | 1 | 1 | `ol.tb5-hlist > li.tb5-hrow > span.tb5-mchip` |
| `#2a9d8f` | `#ffffff` | 3.32 | 4.5 | 1 | 1 | `ol.tb5-hlist > li.tb5-hrow > span.tb5-mchip` |

## 화면별

### CAMTEK › Batch Report 분석 › Lot 창(창 안만)

| 글자 | 글자색 | 바탕색 | 대비 | 필요 | 크기 | 선택자 |
|---|---|---|---:|---:|---|---|
| Pass | `#79a699` | `#f3fcf8` | 2.59 | 4.5 | 12px | `div.keys > span > i.c-p.c-drop` |

### CAMTEK › Defect 분석 › Defect 분류 › 5-2 결과 목록

| 글자 | 글자색 | 바탕색 | 대비 | 필요 | 크기 | 선택자 |
|---|---|---|---:|---:|---|---|
| 1 | `#10b981` | `#ffffff` | 2.53 | 3 | 30px 굵게 | `[Defect 분류] #b5sum > div.kpi.keep > b` |
| 0 | `#e0a526` | `#ffffff` | 2.19 | 3 | 30px 굵게 | `[Defect 분류] #b5sum > div.kpi.new > b` ×2 |

### CAMTEK › Wafer Map 수정하기 › 저장 창(창 안만)

| 글자 | 글자색 | 바탕색 | 대비 | 필요 | 크기 | 선택자 |
|---|---|---|---:|---:|---|---|
| (하나 이상 · 둘 다 고르면 그림 2장) | `#94a3b8` | `#ffffff` | 2.56 | 4.5 | 11px | `div.wme-group > span.wme-label > small` |
| (.txt 없이) | `#94a3b8` | `#ffffff` | 2.56 | 4.5 | 11px | `label.field.wme-group > span.wme-label > small` |

### TB500 Review 조회 › Lot History 창(창 안만)

| 글자 | 글자색 | 바탕색 | 대비 | 필요 | 크기 | 선택자 |
|---|---|---|---:|---:|---|---|
| AOI-22 | `#e07b39` | `#ffffff` | 2.97 | 4.5 | 12px 굵게 | `ol.tb5-hlist > li.tb5-hrow > span.tb5-mchip` |
| AOI-21 | `#2a9d8f` | `#ffffff` | 3.32 | 4.5 | 12px 굵게 | `ol.tb5-hlist > li.tb5-hrow > span.tb5-mchip` |
| RDL1 | `#ffffff` | `#607d8b` | 4.37 | 4.5 | 12px 굵게 | `ol.tb5-hlist > li.tb5-hrow > span.tb5-lchip` ×2 |

### CAMTEK › Batch Report 분석 › Lot 창 (개발자 기능 켬, 창 안만)

| 글자 | 글자색 | 바탕색 | 대비 | 필요 | 크기 | 선택자 |
|---|---|---|---:|---:|---|---|
| Pass | `#79a699` | `#f3fcf8` | 2.59 | 4.5 | 12px | `div.keys > span > i.c-p.c-drop` |

