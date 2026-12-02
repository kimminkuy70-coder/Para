# 색 대비 — 실제 화면에서 잰 글자, 바탕 대비

자동 생성 = `tools/design_audit.mjs` + axe-core 4.14.0(MPL-2.0, 시험 도구 폴더에만 설치 — 프로그램에 넣지 않음) color-contrast 규칙 (2026-12-02 06:19 UTC, 커밋 415c949 2026-12-02). 다시 만들기:

```bash
npm install --prefix /opt/node-tools axe-core@4.14.0
AUDIT_CONTRAST=1 PARA_TEST_NODE_MODULES=/opt/node-tools/node_modules CODEX_PRIMARY_RUNTIME_PYTHON=python3 node tools/design_audit.mjs
```

감사(`audit.md`)와 같은 화면을 같은 순서로 열고 **폭 1280** 에서 한 번 잰다(글자, 바탕 색은 폭에 따라 거의 바뀌지 않음).
기준(WCAG 2.x AA): 일반 글자 4.5 : 1, 큰 글자(24px 이상 또는 굵은 18.66px 이상) 3 : 1. axe 는 비활성(disabled) 부품, 자리표시 글, 보이지 않는 글을 재지 않는다.
제외: Recipe 값 비교표(`.comparison-viewport`, DESIGN.md 1절 예외), `canvas`, 화면 읽기 전용(`.sr-only`), 사용 안 함으로 흐리게 한 줄(`tr.muted`, 비활성과 같은 뜻), 오류 지도의 버린 시도 칸, 견본(`.c-drop`, 일부러 흐림 — 소유자 12-02). 한 글자 숫자는 axe 가 판정을 미루지만 색이 다 읽혔으면 계산값으로 셈. 바탕이 그림, 그라데이션, 겹친 요소라 자동으로 못 잰 글은 '판정 불가'로 따로 센다.

## 요약

| 항목 | 수 |
|---|---:|
| 잰 화면 | 112 |
| 대비 부족 요소 | 0 |
| 대비 부족 색 짝(글자, 바탕) | 0 |
| 대비 부족이 나온 화면 | 0 |
| 판정 불가(사람이 볼 것) | 516 — nonBmp 172, imgNode 112, bgOverlap 105, shortTextContent 49, bgGradient 33, elmPartiallyObscuring 30, elmPartiallyObscured 9, equalRatio 4, pseudoContent 2 |

## 색 짝별 (고칠 때는 이 표 — 같은 짝은 같은 토큰을 바꾸면 한 번에 고쳐짐)

| 글자색 | 바탕색 | 대비 | 필요 | 요소 수 | 화면 수 | 대표 선택자 |
|---|---|---:|---:|---:|---:|---|

## 화면별

