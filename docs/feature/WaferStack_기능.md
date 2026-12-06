# Wafer Stack 기능 세션 (TB500)

시안의 동작을 실제 앱 코드로 옮기고 맞게 도는지 시험하는 세션의 문서다. 목적, 정한 화면 규칙, 시안 기록 = `docs/feature/WaferStack_계획.md`(디자인 세션 문서, 여기서는 고치지 않음).
구현 흐름도 = `docs/feature/WaferStack_흐름도.html`(세 갈래 KLA 원본/리뷰, Camtek 스캔, Camtek 리뷰, 테마 A~E).

## 0. 지금 상태 (작업마다 고침)

- 마지막 갱신 2026-12-06. 브랜치 `claude/focused-heisenberg-s8f00a`, 바탕 = `version_v14` `ca01a9b`(판 14.4.7)를 12-06 에 합침.
- **구현에 반영한 시안 = 디자인 브랜치 `a3cb25e`**(`docs/design/WaferStack_전체과정_시안.html`). 앱 코드는 아직 바꾸지 않음(흐름도, 검토, 문서만).
- 시험 12-06: test_klamap, test_camtekmap, test_tb500, test_defect_fs, test_no_middle_dot, test_waferstack_draft 통과.
- **12-06 Drive 자료 확인(3-1절)**: Camtek 리뷰 사진 이름의 숫자 = 스캔 결과 Surface.flt 결함 좌표 그대로(오차 0). 3절 빠진 것 1, 2 가 풀림. 할 일 차례를 4절에 새로 적음.
- 기다림: 아래 4절 '정할 것'.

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

**TB500 상수를 미리 넣어 둘지 다시 검토(12-06 소유자 질문 '리뷰 사진으로 계산이 안 될 때를 생각한 것, 꼭 필요한가')** → 필요 없음.

| 경우 | Die 번호, Die 안 위치를 얻는 곳 |
|---|---|
| Camtek 리뷰 사진만 | 사진 이름(Die 번호 + Die 안 µm) |
| Camtek 스캔 결과 | Surface.flt + 그 폴더 ProductInfo.ini(XDieIndex, cMin, rMax) |
| KLA 리뷰, 원본 | KLARF(XINDEX, XREL, DiePitch, SampleTestPlan 으로 번호 차이) |
| 지도 그림(Die 격자, 크기) | 맵 `{Wafer}.txt`(행, 열), KLARF DiePitch, ProductInfo |

사진도 KLARF 도 스캔 결과도 없는 Layer 는 결함이 없으니 놓을 것도 없다. 남는 모르는 값 = KLA 와 Camtek 의 Die 칸 원점 차이 하나인데, 상수로 미리 넣을 수 있는 값이 아니다(4절 할 일 7).
상수를 넣으면 다른 제품(Die 크기, 맵 범위가 다른 것)에서 틀린 값으로 조용히 계산되는 위험만 생긴다.
- Camtek 칸 안 y 는 위에서 아래로(Row 가 클수록 아래), KLA YREL 은 아래에서 위로. Die 칸 원점이 서로 얼마나 다른지는 이 자료로 확인 못 함(같은 결함을 두 장비가 본 예가 없음).
- `Map 변환` = KLA 맵 머리 글만 Camtek 꼴로 바꾼 것(REFPY, XDIES, YDIES). RowData 는 같음.

**다른 기능에서 본 것(v14 TB500 Review 조회)**: 조회는 사진을 열지 않고, Layer 폴더 안 사진 **파일 이름 꼴**로 그 Layer 를 리뷰한 장비(KLA, Camtek)를 정한 뒤 그 장비의 로컬 캐시에서 호기, 스캔 시각을 찾는다.
그 규칙 `desktop_tb500.classify_image` 가 이 자료의 Camtek 사진(`R_TB500_…`, 규칙은 `^TB500_`)과 Die 번호가 음수인 KLA 사진(`…_-3_-1_23_4`)을 '알 수 없음' 으로 본다. 그러면 장비 칸 = '모름', 두 캐시를 다 찾는다(결과가 틀리지는 않음).
Wafer Stack 은 이 함수를 쓰지 않는다(자기 이름 읽기: 소수 좌표 = Camtek, 정수 넷 = KLA). 고칠지는 소유자 결정(Wafer Stack 밖, `version_v14` 코드).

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
2. 공통 좌표 = **Die 번호(Camtek 맵 번호) + Die 안 µm**(제안, 아래 정할 것 1). Camtek = 이름 숫자, KLA = XINDEX, YINDEX − SampleTestPlan 가장 작은 번호 와 XREL, YREL. 시안의 `klaToMm`, `camToMm` 은 화면 그림(mm)용으로만.
3. 스캔 결과 짝: Camtek 스캔 폴더가 있으면 rev6 `buildScan` 결과에 사진을 같은 숫자로 붙임(가짜 Surface.flt 시험). KLA 는 KLARF DEFECTID.
4. 폴더 분류: Conder Scan Lot 폴더 꼴(`{번호}. {Layer}`, `_재리뷰`, `★`) + Camtek 스캔 폴더 + KLA. `desktop_tb500.stage_of`, `klamap.kind` 를 씀. 가짜 폴더 시험.
5. `track`(관통) 을 공통 좌표로 옮기고 시험. 같은 Die 안 거리 TOL.
6. 화면: 시안을 앱 화면으로.
7. KLA, Camtek Die 칸 원점 차이: 관통 후보를 모아 차이가 한쪽으로 몰리는지 보고 보정값을 정함(장비 편차 보정과 같이).

**기다리는 자료**: 같은 결함을 KLA, Camtek 이 둘 다 본 예(있으면 7번이 빨라짐). Drive 장비 편차 자료(종전 그대로).

**정할 것(소유자 답 기다림)**:
1. 공통 좌표를 Wafer mm 대신 Die 번호 + Die 안 위치로 둘지(TB500 은 모든 Layer 가 같은 Die 격자). 좋으면 시안 계산도 바뀌니 디자인 세션에 전달.
2. 재리뷰에서 같은 자리 사진이 분류를 바꿔 여러 장이면(이 Lot 4곳) 모두 보일지, 하나만(어느 것) 보일지. 재리뷰와 1차 리뷰가 같은 자리면 한 결함으로 묶을지.
3. 3절 빠진 것 3(빈 Layer 건너뛰기), 4(TOL 을 좌표 출처마다), 앱에 넣는 탭(종전 그대로).
4. TB500 Review 조회의 사진 이름 규칙(3-1절 끝)을 고칠지.

(종전 정할 것 2 'TB500 상수를 코드에 넣을지' 는 12-06 다시 검토해 필요 없음으로 뺌, 3-1절.)

## 5. 기록

- 12-05: 흐름도 v1(Camtek 스캔 폴더 = Surface.flt 로 정확한 좌표, 리뷰 폴더 = 사진만), v2(소유자 피드백 6개: 세 갈래, 전문가 모드, 테마 A~E). 클라우드 환경 'aoi' setup script 저장. 전체 과정 시안 계산 검토(3절).
- 12-06: 두 세션 규칙(1절). 이 문서를 새로 만들고 계획 문서에 적었던 기능 쪽 글(종전 계획 6절 6, 7번, 8절, 9절)을 옮김, 계획 문서는 디자인 브랜치 것 그대로.
  `version_v14_next` 는 12-04 v14.4.7 로 `version_v14` 에 합쳐진 뒤 지워졌음을 확인, `version_v14`(`ca01a9b`)를 합침.
- 12-06: Drive `wafer stack project` 자료 확인(3-1절). Camtek 리뷰 사진 이름 = 스캔 결함 좌표, KLA 와 Camtek Die 번호 차이 3, 할 일 차례 다시 정함.
- 12-06: 사진 이름 349개 전부 확인(3-1절 표 고침: 좌표, 분류 차례는 Layer 마다 다르고 재리뷰는 모두 분류 먼저 + `_Engr`). TB500 상수 다시 검토 = 필요 없음(정할 것에서 뺌), KLA 번호 차이 3 = KLARF SampleTestPlan 에서 읽힘.
