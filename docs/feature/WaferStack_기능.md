# Wafer Stack 기능 세션 (TB500)

시안의 동작을 실제 앱 코드로 옮기고 맞게 도는지 시험하는 세션의 문서다. 목적, 정한 화면 규칙, 시안 기록 = `docs/feature/WaferStack_계획.md`(디자인 세션 문서, 여기서는 고치지 않음).
구현 흐름도 = `docs/feature/WaferStack_흐름도.html`(**v3, 12-06**: 1 폴더 넣기 ~ 9 저장, 새 단계 6 짝 보정, 부분마다 상태, 막힌 것, 정할 것 11개. v2 의 테마 A~E 는 v3 의 정할 것으로 옮김).

## 0. 지금 상태 (작업마다 고침)

- 마지막 갱신 2026-12-06. 브랜치 `claude/focused-heisenberg-s8f00a`, 바탕 = `version_v14` `ca01a9b`(판 14.4.7)를 12-06 에 합침.
- **구현에 반영한 시안 = 디자인 브랜치 `a3cb25e`**(`docs/design/WaferStack_전체과정_시안.html`). 앱 코드는 아직 바꾸지 않음(흐름도, 검토, 문서만).
- 시험 12-06: test_klamap, test_camtekmap, test_tb500, test_defect_fs, test_no_middle_dot, test_waferstack_draft 통과.
- **12-06 Drive 자료 확인(3-1절)**: Camtek 리뷰 사진 이름의 숫자 = 스캔 결과 Surface.flt 결함 좌표 그대로(오차 0). 3절 빠진 것 1, 2 가 풀림. 할 일 차례를 4절에 새로 적음.
- **12-06 소유자 답(4절)**: 화면 = KLA, Camtek 좌표 둘 다 + Camtek 스캔, 리뷰 강조(3절 '시안에 바랄 것'). TB500 Review 조회 이름 규칙 고침(`e48d121`, `version_v14` 바탕, push 는 소유자 허락 뒤).
- **12-06 소유자 답 둘째**: 같은 자리 여러 분류 = 분류 쉼표(`Over Sized Bump, Undersized Bump`), 사진 한 장. TB500 조회 장비 판정 = 1 → 2 → 5 차례로 고침(`e3b26a4`, 같은 `tb500-name-fix` 줄기).
  공통 좌표 그림 = **`docs/feature/WaferStack_공통좌표.html`**. µm 정확도 검토(3-1절 끝): 관통 결함 2개로 KLA RDL4 와 Camtek 원점 차이 = (+68, −42) µm, 고친 뒤 약 10 µm, TB500 디바이스 정보는 필요 없음.
  후보 C 자료(같은 Wafer, 같은 Layer 를 두 장비로)는 소유자가 나중에 Drive 에 올림.
- **12-06 소유자 질문 셋째('+68, −42 는 자료 하나로 낸 값 아닌가', 짝 보정 제안, 흐름도로 정리)**: 맞음(Wafer 1장, 짝 2개). Lot 전체로 다시 잼 = RDL4 ↔ PIDS3 짝 15개, Wafer 11장, 보정 (+63, −40) µm, 흩어짐 약 9 µm(3-1절 끝).
  **원점 차이는 Layer 짝마다 다름**(RDL3 ↔ PIDS5 = (+33, +13), PIDS3 와 PIDS5 원점이 약 60 µm 다름) → 소유자 제안 '짝 보정' 을 흐름 6단계로 넣음(흐름도 v3, 4절 할 일 6).
- 기다림: 아래 4절 '정할 것'(= 흐름도 v3 정할 것 11개).

## 1. 두 세션 규칙 (소유자 12-06: 디자인 = 시안만, 구현 = 기능 세션)

파일 주인을 나눠서, 두 세션이 같은 파일을 고치지 않게 한다. 그러면 기능 세션이 디자인 브랜치를 합칠 때 충돌이 나지 않는다(12-06 합치기 시험으로 확인).

| | 디자인 세션 `claude/pensive-goodall-ppwyqw` | 기능 세션 `claude/focused-heisenberg-s8f00a` |
|---|---|---|
| 고치는 파일 | `docs/design/WaferStack_*.html`, `tools/test_waferstack_draft.mjs`, `docs/feature/WaferStack_계획.md` | 그 밖 전부: 앱 코드(`frontend/src`, `param_manager`, `tests`), 이 문서, 흐름도, `CLAUDE.md` 와 `docs/AI_HANDOFF.md` 의 Wafer Stack 줄 |
| 인수인계 | `WaferStack_계획.md` 7절(`AI_HANDOFF.md`, `CLAUDE.md` 는 고치지 않음) | 이 문서 0절 |
| 합치기 | 하지 않음. 기능 쪽 글은 읽기만: `git fetch origin claude/focused-heisenberg-s8f00a && git show FETCH_HEAD:docs/feature/WaferStack_기능.md` | 시작할 때 디자인 브랜치를 합침(아래 명령), `version_v14` 가 움직였으면 그것도 합침 |

```
git fetch origin claude/focused-heisenberg-s8f00a claude/pensive-goodall-ppwyqw version_v14
git checkout -B claude/focused-heisenberg-s8f00a origin/claude/focused-heisenberg-s8f00a
git merge --no-edit origin/claude/pensive-goodall-ppwyqw
git merge --no-edit origin/version_v14
```

- **시안이 바뀐 것 알아내기**: `git log --oneline a3cb25e..origin/claude/pensive-goodall-ppwyqw -- docs/design tools/test_waferstack_draft.mjs`, 내용은 `git diff a3cb25e origin/claude/pensive-goodall-ppwyqw -- docs/design/WaferStack_전체과정_시안.html`.
  반영하면 0절의 '구현에 반영한 시안' 커밋을 고친다.
- 기능 세션은 시안 HTML 을 고치지 않는다. 시안에 바랄 것은 이 문서 3절에 적고 소유자가 디자인 세션에 전한다.
- `CLAUDE.md` 의 Wafer Stack 줄은 `## v14` 제목 위에 둔다. 다른 세션이 자주 고치는 '작업 브랜치' 줄과 붙으면 `version_v14` 를 합칠 때 충돌이 난다(12-06 시험에서 실제로 남).
  그래도 충돌이 나면 두 쪽 다 남긴다.
- **12-06 합치기 시험**(임시 작업 폴더, 흉내 커밋): 디자인 세션이 자기 파일만 고침 = 충돌 없음, 기능 쪽이 앱 코드와 이 문서를 고친 뒤 합침 = 충돌 없음,
  `version_v14` 에서 다른 세션이 맨 위 절, 작업 브랜치 줄, 릴리스 줄을 고침 = 충돌 없음, **디자인 세션이 `AI_HANDOFF.md` 나 `CLAUDE.md` 를 고침 = 충돌**.
- **`version_v14` 로 옮기기, 판 올림, 릴리스, PR = 소유자가 말할 때만.** 옮길 때 `.github/workflows/build-desktop.yml`, `fire-routine.yml` 은 가져가지 않는다:
  디자인 브랜치가 `main` 에서 시작해 딸려 왔고 `version_v14` 에는 없다. `build-desktop.yml` 은 `v*.*.*` 태그 push 때 예전 빌드를 돌린다.

## 2. 소유자 결정 (12-05)

- KLA = 원본, 리뷰 어느 것을 올려도 동작. 앱 `klamap` 이 내용으로 알아봄(원본 = 이름 .001, 리뷰 = 이름 = WaferID), `tests/test_klamap.py` 가 둘 다 확인.
- Camtek 리뷰 = 사진 이름으로 좌표 추정 + **전문가 모드**: 사람이 스캔 결과 폴더를 연결한다. TB500 조회(`desktop_tb500.lookup`)로 호기, Job 을 안내하고, 그 폴더에서 리뷰 사진과 같은 사진만 골라 정확한 자리를 얻는다.
- 장비 편차 보정 = 소유자가 Google Drive 에 자료 폴더를 올리면 확인.
- 테마 = A 좌표 매칭 + 보정, B Camtek 리뷰, C 같은 결함 기준, D 폴더 맞추기와 원본/리뷰 섞어 올리기, E 결과 보기, 저장, 규모(D, E = 빠진 테마로 제안, 확인 전).
- 흐름도 v1 의 '같이 정할 것' 1~6 은 v2 에서 테마 A~E 로 옮김: 리뷰 사진 좌표 출처, 리뷰 사진과 스캔 결함 짝, 리뷰 사진의 Wafer, 리뷰 Lot 과 스캔 Lot 묶기, 리뷰만 있는 Layer, 읽는 코드 자리.
  1~3 은 리뷰 폴더 예시(사진 이름, 폴더 구조)가 있으면 바로 정할 수 있다.

## 3. 전체 과정 시안의 계산 검토 (12-05)

`WaferStack_전체과정_시안.html` 안 계산은 가짜 자료로 돌지만, 식은 실제 코드로 옮길 바탕이 된다.

| 시안 함수 | 하는 일 | 실제 코드로 옮길 때 |
|---|---|---|
| `klaToMm` | KLA X, Y(µm, 중심 기준) → mm, CoordinatesMirrored, OrientationMarkLocation 돌림 | `KlaWaferMap.tsx` fwd 와 같은 식이라 그대로. KLA 원본, 리뷰 모두 KLARF 에 머리 값이 있음 |
| `camMap`, `camToMm` | Camtek 장비 µm → 맵 기준(rev6 toMap) → 원 중심 0 | 맵 범위(cMin, rMax), 원 중심은 스캔 결과 폴더(ProductInfo, s_DieLocation, Wafer2Table)에만 있음 |
| `align` | 장비마다 dx, dy, 회전 = 0 | 장비 편차 보정 자리(계획 5절, Drive 자료 뒤) |
| `track` | 바로 아래 Layer 와 TOL(0.10 mm) 안 가장 가까운 결함, 하나에 하나, 격자 해시 | 그대로 옮기고 시험 붙임. 아래 2, 3 |
| `layerOf`, `addRv` | Layer 마다 스캔 결과 = 결함, 리뷰 결과 = 사진을 같은 결함에 붙임 | 시안은 가짜 '같은 결함'(같은 객체)으로 붙임. 실제 짝 규칙이 필요(아래 1) |

빠진 것(소유자 확인 전, 시안에도 반영할 것이면 디자인 세션에 전달):
1. 리뷰 사진을 스캔 결함에 붙이는 실제 규칙이 없음(시안은 정답을 알고 붙임). 후보 = 같은 Wafer + 거리 r 안 가장 가까운 결함, 또는 사진 이름 속 Color 사진 이름(`X.Y.c.….jpg`)이나 번호.
2. Camtek 리뷰 결과만 있는 Layer: 시안은 사진 글자 좌표를 `camToMm` 으로 바꾸는데, 그 식의 맵 범위, 원 중심이 리뷰 폴더에는 없다. 같은 Lot 의 스캔 결과 폴더(전문가 모드)나 TB500 고정값이 있어야 한다.
3. `track` 은 바로 아래 Layer 만 본다. 그 Wafer 의 Layer 하나가 '자료 없음'이거나 리뷰 결과만(리뷰한 결함만) 있으면 관통이 거기서 끊긴다. 빈 Layer 를 건너뛰어 볼지 정할 것.
4. 기준 TOL 하나(0.10 mm). 좌표 출처마다(같은 장비 스캔, KLA 와 Camtek, 사진 이름 추정) 다르게 둘지 정할 것(흐름도 테마 C).

시안에 바랄 것(소유자 12-06, 소유자가 디자인 세션에 전함):
1. 결함마다 KLA, Camtek 좌표를 둘 다 보임. 그 결함을 찍은 장비의 원래 값(KLA = XINDEX, YINDEX, XREL, YREL, Camtek = Die X, Y, 칸 안 x, y)은 진하게, 다른 장비 번호로 바꾼 값은 흐리게 '환산'. Die 안 위치 환산은 원점 차이(4절 할 일 7) 확인 전이라 '확인 전' 표시.
2. Camtek 에서 스캔한 결함, 리뷰한 결함을 눈에 띄게(어떻게는 디자인 세션).
3. 같은 리뷰 폴더 안에서 같은 자리 사진이 분류만 달라 여러 장이면 결함 하나, 분류는 쉼표로 이어 씀(`Over Sized Bump, Undersized Bump`), 사진은 한 장만 보임(소유자 12-06 정함, 3-1절).

## 3-1. Drive 자료로 확인한 것 (12-06)

소유자가 Google Drive `wafer stack project` 폴더에 올린 자료(TB500 Lot 하나). 실제 자료라 저장소에는 넣지 않는다. 확인 = 이 세션 컨테이너에서 파일을 받아 계산.

| Drive 폴더 | 내용 |
|---|---|
| `camtek 맵 자료/설명서.txt` | 소유자 설명 8줄(아래 '설명서 요약') |
| `camtek 맵 자료/{Lot} (KXT)` | Conder Scan Lot 폴더 꼴. Layer 폴더 `1. RDL4` ~ `8. FS UBM`(번호 = `STAGES` 차례), 그 `_재리뷰` 폴더, `★ SPLIT` 폴더(메일), `BUMP DATA`(Bump 측정 엑셀), `Map 변환/{날짜}/`. Layer 폴더 안 = Wafer 마다 맵 `{Wafer}.txt` + 리뷰 폴더 `{Wafer}/` |
| `camtek 맵 자료/KXT-PIDS7` | Camtek 스캔 결과(PIDS7 = PI2), Wafer 폴더 11개(25장 중 일부). Surface.flt, ProductInfo.ini, Wafer2Table.ini, s_DieLocation.dat, ColorImageGrabingInfo.ini 등 전부 + Color 사진 |
| `KLA defect 맵 자료` | 12-01 자료(다른 Lot 의 KLA 원본 .001 과 RDL3 재리뷰). KLA Wafer Map 탭에 쓴 것 |

설명서 요약: Camtek 은 리뷰 사진만 남아 맵 정보가 없으니 TB500 의 KLA, Camtek 맵 정보(Die 크기, 좌표)를 미리 저장해 둘 것. 사진 이름으로 Die 와 좌표를 얻을 수 있음. KXT-PIDS7 스캔 결과와 대조해서 알아낼 것.

**리뷰 결과 이름 꼴**

Camtek 사진 이름 = `{Job}_{S/M}_{Wafer}_{X}_{Y}_` 뒤에 **소수 둘(x, y)과 분류 글이 어느 차례로든** 오고, 재리뷰는 분류 뒤에 `_Engr` 이 붙는다.
X, Y = 맵 번호(왼쪽 0, 아래 0), x, y = Die 칸 안 µm, 분류는 빈칸 있음(`Foreign Material`). 읽는 규칙 = 소수 둘이 좌표, 나머지가 분류(Layer 마다 따로 두지 않음).
이 Lot 사진 이름 349개 전부(12-06 Drive 검색):

| Layer 폴더 | Job, S/M | 차례 | 장 수 |
|---|---|---|---|
| 6. PIDS7 (PI2) | `R_TB500_LIVE_PI2`, `KXT-PIDS7` | 좌표 먼저 `…_{X}_{Y}_{x}_{y}_{분류}.jpg` | 87 |
| 2. PIDS3 (PI4) | `R_TB500_LIVE_PI4`, `KXT-PIDS3` | 좌표 먼저 | 135 |
| 4. PIDS5 (PI3) | `R_TB500_LIVE_PI3_0126`, `KXT-PIDS5` | 분류 먼저 `…_{X}_{Y}_{분류}_{x}_{y}.jpg` | 38 |
| 8. FS UBM | `R_TB500 LIVE_FS`(빈칸), `KXT` | 분류 먼저 | 12 |
| `_재리뷰` 세 폴더 | 위와 같은 Job | 분류 먼저 + `_Engr` `…_{X}_{Y}_{분류}_Engr_{x}_{y}.jpg` | 77(PI2 15, PI3 32, PI4 30) |

재리뷰 자리 73곳 중 70곳은 1차 리뷰와 x, y 가 소수 끝자리까지 같다(같은 결함을 다시 봄). 같은 자리에 분류만 다른 사진이 2장인 곳 = 4곳(모두 PIDS5 재리뷰, Over Sized Bump 와 Undersized Bump, 파일 크기 같음 = 같은 사진).

| 그 밖 | 이름 | 뜻 |
|---|---|---|
| KLA 리뷰 | KLARF 이름 = `{Wafer}`(+ `.pass`), 사진 `{Wafer}_{XINDEX}_{YINDEX}_{분류번호}_{DEFECTID}.jpg` | KLARF 에 XREL, YREL(Die 안 µm), XINDEX, YINDEX(가운데 0, 음수 있음) |
| 맵 `{Wafer}.txt` | `Wafer Map .txt 수정하기` 와 같은 꼴, 6 행 × 7 열, Die 30개 | 리뷰로 남긴 결함 Die 에 분류 번호(Camtek 031, KLA 023), 나머지 000 |

**확인한 계산**(Camtek 스캔 폴더 Wafer 하나, 리뷰 사진 4장 = 스캔 결함 4개)

- Camtek: 사진 이름 `X, Y, x, y` = Surface.flt 결함 `x`, `y` 에서 Col = floor(x / XDieIndex), Row = floor(y / YDieIndex), X = Col − cMin, Y = rMax − Row, 칸 안 = (x − Col × XDieIndex, y − Row × YDieIndex). 넷 다 오차 1e-10 µm.
  XDieIndex, YDieIndex, cMin, rMax = ProductInfo.ini(`[Geometric]`, `[ExportData]`) = rev6 `toMap` 과 같은 식. Recipe 2 결함도 ProductInfo 의 XDieIndex 로 맞음(RecipesInfo 의 Recipe 별 DiePitch 아님).
  → **스캔 결과가 있으면 사진과 결함을 같은 숫자로 짝지음**(3절 빠진 것 1 풀림). 스캔 결과가 없어도 사진 이름만으로 Die 번호와 Die 안 µm 가 나오므로 공통 좌표(4절 2)로 바로 씀(빠진 것 2 풀림).
- KLA: X = XINDEX × DiePitchX + XREL − SampleCenterX(Y 도 같음), 사진 이름의 끝 번호 = DEFECTID.
- KLA ↔ Camtek Die 번호: 같은 Wafer 의 KLA 맵과 KLARF 를 대조하면 KLA (XINDEX, YINDEX) = Camtek 맵 번호 (X − 3, Y − 3). 두 맵 모두 노치 아래(KLA OrientationMarkLocation DOWN, Camtek Flat Pos 3).
  3 = KLARF `SampleTestPlan`(Die 30개 번호)의 가장 작은 XINDEX, YINDEX(둘 다 −3)라 KLARF 에서 읽힌다(맵 번호 = 번호 − 가장 작은 번호).
- Camtek 칸 안 원점 = **실제 Die 의 왼쪽 위 모서리**: s_DieLocation 레코드 60개 모두(Die 30개가 두 번) Die 가장자리가 격자선(Col × XDieIndex, Row × YDieIndex)과 0.1 µm 안, Die 37140.4 × 44797.8 µm, 스트리트(약 107, 105 µm)는 칸의 오른쪽, 아래.
  칸 안 y 는 위에서 아래로, KLA YREL 은 아래에서 위로(KLARF `DieOrigin 0 0` = 레시피가 정한 Die 원점, 그 점이 실제 Die 모서리인지는 모름). 원점 차이 = 아래 '관통 결함으로 잰 원점 차이'(12-06, RDL4 KLA 만).
  머리 값으로 셈해 봄(같은 Wafer 00RV7067XYH1, KLARF SampleCenterLocation 과 Camtek Wafer2Table 중심): KLA Die 원점이 Camtek 보다 왼쪽 0.43 mm, 아래 0.13 mm. 두 장비의 '중심' 이 같은 점이라는 보장이 없어(Camtek 은 척 중심일 수 있음) 이 값만으로는 믿지 않음.
- 맵 `{Wafer}.txt` 는 Camtek Layer 폴더(PIDS3, 5, 7, FS UBM 과 재리뷰)에도 모두 있음: ROWCT 6, COLCT 7, RowData `___` = Die 없음(Die 30개 자리), FNLOC 180(노치 아래), DEVICE `4DT-TB500-H-M1`, LOT `TB500.INT055@{공정번호}`.
  Camtek 맵 XDIES 37.17, YDIES 44.83 mm(그림용, 스캔 값 Die 37.140, 간격 37.247 과 30 µm 안팎 다름), KLA 맵은 XDIES, YDIES 빈칸(KLARF DiePitch 를 씀). 리뷰 Die 분류 번호(031) 자리 = 사진 Die 번호.
- KLA 리뷰 Wafer 폴더 = 사진 + KLARF(확장자 없는 `{Wafer}`) + `{Wafer}.pass`, Camtek 리뷰 Wafer 폴더 = 사진만. KLARF 머리 `InspectionStationID "KLA-Tencor" "KRONOS" "K2"`.
- 같은 자리 여러 분류 4곳은 모두 한 폴더(`4. PIDS5_재리뷰` 의 00RV7067XYH1, Die 3, 1) 안: 같은 사진을 `Over Sized Bump`, `Undersized Bump` 두 이름으로 둠. 그 Die 의 1차 리뷰 6장은 모두 `Foreign Material`.
- `Map 변환` = KLA 맵 머리 글만 Camtek 꼴로 바꾼 것(REFPY, XDIES, YDIES). RowData 는 같음.
- **관통 결함으로 잰 원점 차이**(12-06, 소유자 질문 'µm 를 맞출 수 있나', 후보 B 를 이 Lot 으로 해 봄, 그림 = `WaferStack_공통좌표.html`):
  Wafer 00RV7067XYH1 의 KLARF 8개(RDL4 ~ RDL1 과 재리뷰, 결함 20개)와 Camtek 사진 62자리를 같은 Die 안에서 견줌. **RDL4(KLA K2) 결함 2개가 바로 위 PIDS3(Camtek)에서 `Over Sized Bump` 로 다시 보임**(Die (4, 5), (3, 0), 1차, 재리뷰 둘 다).
  KLA − Camtek 차이(Camtek y 는 실제 Die 높이 44797.8 − y) = (−73.1, +44.4), (−63.8, +38.5)(뒤는 Camtek 조각 7개 가운데). 두 쌍이 9, 6 µm 안에서 같음 = 우연 아님.
  → KLA 원점(DieOrigin)은 실제 Die 왼쪽 아래 모서리에서 오른쪽 약 68 µm, 아래 약 42 µm(스트리트 안). **후보 A 의 답 = '모서리 아님'**(이 레시피). 고치면 약 10 µm 안(결함 크기 21, 35 µm), 안 고치면 약 80 µm.
  머리 값 계산(후보 E)은 수백 µm 틀림: KLARF SampleCenterLocation(Wafer 중심)이 KLA KLARF 마다 18261 ~ 18546 으로 약 290 µm 다름.
  확인 못 한 것: 다른 KLA 레시피(RDL3, RDL2 = K3 `LDS CIRCL`, RDL1 = K1, Die 간격 37247.0 과 37247.93 처럼 레시피마다 다름)의 원점, Camtek Layer 끼리(이 Wafer 의 PIDS3, 5, 7 사진끼리 겹친 자리 없음).
  PIDS7 사진 4장은 PIDS7 스캔 Surface.flt 와 오차 1e-11 µm(다시 확인). RDL1 ~ RDL3 KLA 결함과 PIDS7 스캔 결함 230개는 같은 Die 에서 가장 가까운 것도 2.8 mm(겹친 결함 없음).
- **Lot 전체로 다시 잰 원점 차이**(12-06 소유자 질문 셋째 '+68, −42 는 자료 하나로 낸 값', 그림 = 흐름도 v3 점 그림): KLARF 35개(RDL4 22, RDL3 13)와 Camtek 사진 이름(PIDS3 135, PIDS5 38)을 같은 Wafer, 같은 Die, 400 µm 안 가장 가까운 것끼리 짝지음.
  RDL4 ↔ PIDS3 = **짝 15개, Wafer 11장, KLA − Camtek 가운데 (−63.3, +40.0) µm → KLA 에 더할 보정 (+63, −40)**, 가운데에서 떨어진 정도 가운데 약 9.6 µm, 가장 먼 짝 48 µm(7078). 앞의 두 짝 값과 5 µm 안.
  KLA 호기 K1(대부분), K2(7067, 7068, 7069)가 3 ~ 5 µm 안에서 같음 = 원점은 호기가 아니라 레시피(StepID `RDL4_NEW`)가 정함. 위치에 따른 기울기 약 0.3 µm/mm(뜻 없음).
  RDL3(K3 `LDS CIRCL`, StepID `RDL3_NEW`) ↔ PIDS3 = 짝 1개 (−56.6, +41.1)(RDL4 와 같음), **RDL3 ↔ PIDS5 = 짝 3개 (−33.2, −13.3) → 보정 (+33, +13)**: PIDS5(PI3) 원점이 PIDS3(PI4) 와 약 60 µm 다름 = **보정은 Layer(레시피)마다**.
  자료 출처 = Drive `wafer stack project/camtek 맵 자료/144. TB500.INT055 (KXT)/` 의 1차 리뷰 폴더 넷: `1. RDL4`(KLARF 25개 중 PIDS3 사진이 있는 Wafer 22개 받음), `3. RDL3`(KLARF 25개 중 파일이 큰 13개만 받음, **작은 12개는 안 받음 = 빠진 짝이 있을 수 있음**, 7071 은 PIDS5 사진도 있음),
  `2. PIDS3`(사진 135장), `4. PIDS5`(사진 38장)는 사진을 열지 않고 Drive 파일 이름만 읽음. `_재리뷰` 폴더, `KXT-PIDS7`, `KLA defect 맵 자료`(다른 Lot)는 이 계산에 안 씀.
  뺀 것: 7086 Die (6, 2) Metal Residue 무리(Camtek 사진 21장, KLA 결함 4개, 어느 것끼리인지 모름). PIDS3 ↔ PIDS5 사진끼리는 겹친 자리 없음. 못 잰 것: RDL2, RDL1, PIDS7, FS UBM.
- **µm 정확도와 TB500 디바이스 정보**(12-06 소유자 질문): 맵 `.txt` 는 Die 칸 배치만, µm 계산에 쓰지 않음(XDIES 37.17 mm 는 10 µm 단위 그림용, 실제 간격과 77 µm 차이, 위치 계산에 쓰면 Die 하나마다 쌓임).
  µm 는 사진 이름, KLARF XREL, YREL, Surface.flt 에서만 옴. 틀어지는 원인 = KLA 레시피가 원점을 둔 자리이고 설계 자료(Die 크기)에 없음 → **TB500 디바이스 정보는 필요 없음**, KLA 레시피마다 원점 차이 하나가 필요(B 로 늘 재고, C 로 확인).
  Die 높이 H 가 조금 틀려도 같은 H 로 잰 원점 차이가 받아 줌.

**TB500 상수를 미리 넣어 둘지 다시 검토(12-06 소유자 질문 '리뷰 사진으로 계산이 안 될 때를 생각한 것, 꼭 필요한가')** → 필요 없음.

| 경우 | Die 번호, Die 안 위치를 얻는 곳 |
|---|---|
| Camtek 리뷰 사진만 | 사진 이름(Die 번호 + Die 안 µm) |
| Camtek 스캔 결과 | Surface.flt + 그 폴더 ProductInfo.ini(XDieIndex, cMin, rMax) |
| KLA 리뷰, 원본 | KLARF(XINDEX, XREL, DiePitch, SampleTestPlan 으로 번호 차이) |
| 지도 그림(Die 개수, 배치, 크기) | 그 Layer 맵 `{Wafer}.txt`(Camtek 리뷰 폴더에도 있음) → 없으면 같은 Lot 다른 Layer 의 맵, KLARF → 그래도 없으면 제품(DEVICE)마다 한 번 본 값을 이 PC 에 기억(코드 상수 아님, 소유자 12-06 '사진만으로는 못 그림' 에 답) |

사진만으로는 Die 개수, 크기를 모른다(소유자 지적). 그래서 지도 그림은 위 차례로 얻는다. 사진도 KLARF 도 스캔 결과도 없는 Layer 는 결함이 없으니 놓을 것도 없다. 남는 모르는 값 = KLA 와 Camtek 의 Die 칸 원점 차이 하나인데, 상수로 미리 넣을 수 있는 값이 아니다(4절 할 일 7).
상수를 넣으면 다른 제품(Die 크기, 맵 범위가 다른 것)에서 틀린 값으로 조용히 계산되는 위험만 생긴다.

**다른 기능에서 본 것(v14 TB500 Review 조회)**: 조회는 사진을 열지 않고, Layer 폴더 안 사진 **파일 이름 꼴**로 그 Layer 를 리뷰한 장비(KLA, Camtek)를 정한 뒤 그 장비의 로컬 캐시에서 호기, 스캔 시각을 찾는다.
그 규칙 `desktop_tb500.classify_image` 가 이 자료의 Camtek 사진(`R_TB500_…`, 규칙은 `^TB500_`)과 Die 번호가 음수인 KLA 사진(`…_-3_-1_23_4`)을 '알 수 없음' 으로 봐서 장비 칸 = '모름', 두 캐시를 다 찾았다(결과가 틀리지는 않음).
**12-06 고침(소유자)**: Camtek = 이름에 `TB500`, KLA = Die 번호 음수 허용(`e48d121`). 같은 날 둘째 답으로 **장비 판정 = 1 → 2 → 5 차례**(`e3b26a4`, 4절 '장비 가르기 후보'): 폴더마다 파일 이름으로 1 KLARF + `.pass` 짝 = KLA, 2 사진 이름 숫자 꼴(소수 좌표 둘 = Camtek, 정수 넷 = KLA), 그래도 모름이면 5 그 Layer 스캔이 한쪽 캐시에만 있으면 그 장비. Job 글자(`TB500`, ` - Multi_`) 규칙은 뺌.
두 커밋은 로컬 줄기 `tb500-name-fix`(`version_v14` `ca01a9b` 바로 위)에 있어 그대로 `version_v14` 로 올릴 수 있음(push 는 소유자 허락 뒤, 판 번호 그대로면 릴리스 없음). HTML(`version_TB500_review`)은 원격에 브랜치가 없어 못 고침.
Layer 장비를 가르는 방법 후보(소유자 12-06 요청, 겹치지 않게) = 4절 '장비 가르기 후보'. Wafer Stack 은 이 함수를 쓰지 않는다(자기 이름 읽기: 소수 좌표 = Camtek, 정수 넷 = KLA).

## 4. 이어서 하기

**환경**: 클라우드 환경 'aoi' setup script = `Para/frontend` 에서 `npm ci`(새 컨테이너 첫 확인 전). 안 되어 있으면 `cd frontend && npm ci`.

**시험**(고친 뒤 늘):
```
python3 tests/test_klamap.py && python3 tests/test_camtekmap.py && python3 tests/test_tb500.py && python3 tests/test_defect_fs.py && python3 tests/test_no_middle_dot.py
PARA_TEST_NODE_MODULES=/opt/node-tools/node_modules node tools/test_waferstack_draft.mjs
cd frontend && npm run build     # 화면을 고쳤으면 dist 도 커밋
```

**읽을 것 차례**: 흐름도(테마 A~E, 지금 앱으로 되는 것) → 이 문서 3절, 2절 → 계획 3절(정한 화면 규칙), 4~5절(좌표 정확도, 장비 보정).

**다음 할 일(차례, 12-06 Drive 자료 뒤 다시 정함)**:
1. 이름 읽기: 3-1절 이름 꼴(Camtek = 좌표, 분류 차례 둘 + `_Engr`, KLA 사진, 맵 .txt)을 읽는 화면 없는 함수 + 가짜 이름 시험(음수 Die, 빈칸 분류, `_Engr`, Job 꼬리, Job 안 빈칸). Wafer ID 는 폴더 이름으로 잡고 그 앞을 Job, S/M 으로 둠.
   같은 폴더 같은 자리(Die, x, y 같음) 여러 분류 = 결함 하나, 분류 = 나온 차례대로 쉼표(`Over Sized Bump, Undersized Bump`), 사진 = 한 장(소유자 12-06 정함).
2. 좌표: **화면 = 두 장비 좌표 둘 다**(소유자 12-06, 3절 '시안에 바랄 것'). 관통 판정은 위아래 Layer 를 한 기준으로 비교해야 하므로 계산 안에서만 Die 번호(Camtek 맵 번호) + Die 안 µm 로 바꿈(화면에 따로 안 보임).
   Camtek = 이름 숫자, KLA = XINDEX, YINDEX − SampleTestPlan 가장 작은 번호 와 XREL, YREL. 같은 폴더 같은 자리 여러 분류 = 결함 하나(분류 쉼표). 시안의 `klaToMm`, `camToMm` 은 화면 그림(mm)용으로만.
   식 = 그림 `WaferStack_공통좌표.html`: u = x, v = H − y(Camtek), u = XREL + ox, v = YREL + oy(KLA, 원점 차이 KLA 레시피마다).
3. 스캔 결과 짝: Camtek 스캔 폴더가 있으면 rev6 `buildScan` 결과에 사진을 같은 숫자로 붙임(가짜 Surface.flt 시험). KLA 는 KLARF DEFECTID.
4. 폴더 분류: Conder Scan Lot 폴더 꼴(`{번호}. {Layer}`, `_재리뷰`, `★`) + Camtek 스캔 폴더 + KLA. `desktop_tb500.stage_of`, `klamap.kind` 를 씀. 가짜 폴더 시험.
5. `track`(관통) 을 공통 좌표로 옮기고 시험. 같은 Die 안 거리 TOL.
6. 화면: 시안을 앱 화면으로.
7. KLA, Camtek Die 칸 원점 차이 = **짝 보정**(흐름도 v3 6단계, 소유자 12-06 제안, 정할 것 1 답 기다림): 같은 결함으로 보이는 짝 자동 후보(같은 Wafer, Die, 보정 없이 300 µm 안) → 사람 확인(사진 나란히) → 가운데값, 흩어짐, 짝 수, Wafer 수 → Layer(KLA StepID, Camtek Job)마다 이 PC 에 기억 → 관통 판정이 씀 → 새 Lot 에서 다시 찾아 20 µm 넘게 다르면 알림.
   화면 없는 계산과 가짜 이름 시험은 5 와 같이(오늘 잰 숫자 흉내). 짝 확인 화면 시안은 디자인 세션에 요청.

**원점 차이 풀기 후보**(소유자 12-06 요청, 겹치지 않게):

| | 방법 | 필요한 것 | 좋은 점 | 약한 점 |
|---|---|---|---|---|
| A | 장비 정의 확인: KLA 레시피 Die 원점(`DieOrigin 0 0`)이 실제 Die 왼쪽 아래 모서리인지 장비 담당에게 물음 | 질문 하나 | 맞으면 차이 = 0(Camtek y 만 Die 높이 − y), 계산 없음 | 사람 답에 기댐, 레시피마다 다를 수 있음 |
| B | 관통 후보 통계: 실제 Lot 에서 KLA Layer 와 붙은 Camtek Layer 의 같은 Die 안 가까운 결함 쌍 차이를 모아 몰리는 값 | 지금 자료(이 Lot RDL4 KLA 와 PIDS3 Camtek) | 추가 스캔 없음, 앱이 늘 다시 셀 수 있음. **12-06 해 봄: Wafer 1장 짝 2개 (+68, −42) → Lot 전체 짝 15개 (+63, −40) µm, 흩어짐 약 9 µm, PIDS5 는 (+33, +13)(3-1절)** | 결함이 적으면 흩어짐, 진짜 관통이 있어야 함, 레시피마다 따로 |
| C | 시험 스캔: 같은 Wafer, 같은 Layer 를 KLA, Camtek 둘 다로 한 번 | 장비 시간 | 같은 결함 수십 개, 차이와 흩어짐까지 가장 정확 | 장비, 사람 손 |
| D | 사람이 짝 지정: 화면에서 두 장비 사진을 보고 같은 결함 한 쌍을 골라 보정값으로 저장 | 화면 기능 | 결함 적은 Lot 도 됨 | 사람 판단, 한 쌍 오차 |
| E | 머리 값 계산: KLARF SampleCenterLocation 과 Camtek Wafer2Table 중심으로 두 Die 격자를 Wafer 중심에 맞춤 | 지금 자료 | 결함 필요 없음 | 해 보니 0.43, 0.13 mm. 두 장비 중심 정의가 다를 수 있어 단독으로 못 믿음(3-1절) |
| F | 사진 속 범프로 재기: 리뷰 사진에 보이는 범프 줄을 기준으로 결함이 몇 번째 범프 옆인지 | 사진 처리 | 원점과 무관 | 무겁고, 사진 배율, 범프 모양마다 다름 |

제안: A 를 먼저 묻고(답이 '모서리'면 끝), B 로 맞는지 늘 확인, 정밀이 더 필요하면 C. 정할 때까지 관통 판정은 같은 Die + 넓은 거리, 화면에 '원점 확인 전'.
12-06 결과: B 로 RDL4 레시피 원점이 모서리가 아님을 확인(Lot 전체 (+63, −40) µm), PIDS5 는 다른 값 → B + D 를 합친 **짝 보정**(자동 후보 + 사람 확인, Layer 마다 기억, 할 일 7)을 제안. A 는 짝 보정이 있으면 꼭 필요하지 않음, C 자료가 오면 값과 흩어짐 확인.

**장비 가르기 후보**(TB500 Review 조회 Layer 폴더, 소유자 12-06 요청, 겹치지 않게):

| | 보는 것 | 파일 열기 | 좋은 점 | 약한 점 |
|---|---|---|---|---|
| 1 | 결과 파일 있음: Wafer 폴더에 확장자 없는 `{Wafer}`(KLARF) + `{Wafer}.pass` 가 있으면 KLA(이 Lot 모든 Layer 그대로) | 안 엶(이름 목록) | 장비가 만드는 파일이라 이름 바꿈에 안 흔들림, 사진 이름 규칙 몰라도 됨 | 사람이 사진만 옮겨 둔 폴더는 못 봄 |
| 2 | 사진 이름 숫자 꼴: 소수 좌표 둘 = Camtek, 정수 넷(음수 포함) = KLA | 안 엶 | Job, 제품 이름과 무관(다른 제품도) | 장비가 이름 꼴을 바꾸면 고쳐야 함 |
| 3 | 사진 이름 Job 글자: `TB500` 포함 = Camtek(12-06 고친 지금 규칙) | 안 엶 | 단순 | Camtek 만, TB500 제품에 묶임 |
| 4 | KLARF 안 장비 이름: `InspectionStationID "KLA-Tencor" "KRONOS" "K2"` | 작은 파일 하나 | 가장 확실, 호기 ID(K2)까지(캐시 호기 이름과 맞는지 확인 전) | 파일을 엶(Conder Scan 네트워크) |
| 5 | 캐시 대조: 그 Lot + 공정번호가 Camtek Batch Report 캐시, KLA 색인 중 한쪽에만 있으면 그 장비 | 안 엶(로컬 캐시) | 사진 없는 Layer 도 됨 | 캐시가 오래되면 둘 다 없음, 둘 다 있으면 시각으로 가려야 함 |
| 6 | Layer 고정 표: RDL = KLA, PIDS, FS UBM = Camtek(`STAGES` 에 장비 열) | 안 봄 | 가장 빠름 | 장비를 바꿔 스캔하면 틀림 |

제안: 1 → 2 → 5 차례(모두 파일을 안 열고, 앞에서 못 정할 때만 다음). 호기까지 바로 알고 싶으면 4. 맵 `.txt` 머리(Camtek 만 XDIES 있음)는 `Map 변환` 이 머리를 바꾸므로 후보에서 뺌.
**12-06 소유자 정함 = 1 → 2 → 5, 구현 `e3b26a4`**(`desktop_tb500.folder_equipment`, `equipment_of`, `lookup` 의 캐시 대조). 1, 2 는 폴더마다 이름 목록을 다 본 뒤 정하므로 KLA 리뷰 폴더의 사진 꼴보다 KLARF 짝이 먼저.

**기다리는 자료**: **후보 C 자료 = 소유자가 나중에 Drive 에 올림**(소유자 12-06: 같은 Wafer, 같은 Layer 를 KLA, Camtek 둘 다로 스캔한 것). 오면 원점 차이와 흩어짐을 다시 재고 TOL 을 정함. Drive 장비 편차 자료(종전 그대로).

**정할 것(소유자 답 기다림, = 흐름도 v3 표, 괄호 = 제안)**:
1. 짝 보정을 넣을지(넣음). 2. 보정 단위(Layer 레시피마다 원점 하나). 3. 기준 Layer(맨 아래 Camtek Layer 자동, 바꿀 수 있음).
4. 보정값 저장 자리(이 PC 로컬 Cache 먼저, 나누려면 그때 저장 폴더 공유 파일 한 번 쓰기). 5. 사람 확인(처음 한 번, 그 뒤 새 Lot 은 다를 때만 알림).
6. 최소 짝 수(짝 5 + Wafer 3 = '믿음', 그 아래 '참고'). 7. 관통 판정 TOL(보정 뒤 30 µm, 보정 전 150 µm + '보정 전', 큰 결함은 크기만큼).
8. 장비 담당에게 KLA 원점 정의 물을지(짝 보정이 있으면 꼭 필요 없음). 9. TB500 조회 고침 `e48d121`, `e3b26a4` 를 `version_v14` 로(올림, 판 그대로면 릴리스 없음).
10. 앱에 넣는 탭 자리, Mini 포함(종전 그대로). 11. 결함 없는 Layer 건너뛰기, 1차와 재리뷰 중 어느 것(건너뜀 허용 + 표시, 재리뷰 좌표 우선).

(12-06 정함: 화면 좌표 = 두 장비 둘 다 + Camtek 강조, 같은 자리 여러 분류 = 결함 하나 + 분류 쉼표 + 사진 한 장, TB500 상수와 디바이스 정보 = 필요 없음(지도는 맵 .txt), TB500 조회 장비 판정 = 1 → 2 → 5.)

## 5. 기록

- 12-05: 흐름도 v1(Camtek 스캔 폴더 = Surface.flt 로 정확한 좌표, 리뷰 폴더 = 사진만), v2(소유자 피드백 6개: 세 갈래, 전문가 모드, 테마 A~E). 클라우드 환경 'aoi' setup script 저장. 전체 과정 시안 계산 검토(3절).
- 12-06: 두 세션 규칙(1절). 이 문서를 새로 만들고 계획 문서에 적었던 기능 쪽 글(종전 계획 6절 6, 7번, 8절, 9절)을 옮김, 계획 문서는 디자인 브랜치 것 그대로.
  `version_v14_next` 는 12-04 v14.4.7 로 `version_v14` 에 합쳐진 뒤 지워졌음을 확인, `version_v14`(`ca01a9b`)를 합침.
- 12-06: Drive `wafer stack project` 자료 확인(3-1절). Camtek 리뷰 사진 이름 = 스캔 결함 좌표, KLA 와 Camtek Die 번호 차이 3, 할 일 차례 다시 정함.
- 12-06: 사진 이름 349개 전부 확인(3-1절 표 고침: 좌표, 분류 차례는 Layer 마다 다르고 재리뷰는 모두 분류 먼저 + `_Engr`). TB500 상수 다시 검토 = 필요 없음(정할 것에서 뺌), KLA 번호 차이 3 = KLARF SampleTestPlan 에서 읽힘.
- 12-06 소유자 답 5개: 화면 좌표 둘 다 + Camtek 강조(3절 시안에 바랄 것), 같은 자리 여러 분류 = 결함 하나(4곳 모두 한 폴더 안), 지도 그림 = 맵 .txt(Camtek 폴더에도 있음 확인),
  원점 차이 풀기 후보 A~F(머리 값 계산 해 봄 = 0.43, 0.13 mm, 못 믿음), Camtek 칸 안 원점 = Die 왼쪽 위 모서리(s_DieLocation), TB500 Review 조회 이름 규칙 고침(`e48d121`)과 장비 가르기 후보 1~6.
- 12-06 소유자 답 둘째: 같은 자리 여러 분류 = 분류 쉼표 + 사진 한 장, 공통 좌표 그림(`WaferStack_공통좌표.html`), TB500 조회 장비 판정 1 → 2 → 5(`e3b26a4`, 시험 test_tb500 + UI 시험 통과),
  µm 정확도 검토 = 관통 결함 2개로 KLA RDL4 원점 차이 (+68, −42) µm(3-1절), TB500 디바이스 정보 필요 없음, 후보 C 자료는 소유자가 나중에 올림.
- 12-06 소유자 질문 셋째: (+68, −42) = Wafer 1장 짝 2개였음 → Lot 전체 짝 15개로 다시 잼 (+63, −40) µm, 흩어짐 약 9 µm, K1 = K2, PIDS5 짝 3개 (+33, +13) = 보정은 Layer 마다(3-1절).
  소유자 제안 짝 보정을 흐름 6단계로 넣은 흐름도 v3(부분마다 상태, 막힌 것, 정할 것 11개, 점 그림, 구현 차례). 앱 코드는 아직 안 바꿈.
