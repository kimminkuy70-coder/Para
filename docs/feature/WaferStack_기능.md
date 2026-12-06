# Wafer Stack 기능 세션 (TB500)

시안의 동작을 실제 앱 코드로 옮기고 맞게 도는지 시험하는 세션의 문서다. 목적, 정한 화면 규칙, 시안 기록 = `docs/feature/WaferStack_계획.md`(디자인 세션 문서, 여기서는 고치지 않음).
구현 흐름도 = `docs/feature/WaferStack_흐름도.html`(세 갈래 KLA 원본/리뷰, Camtek 스캔, Camtek 리뷰, 테마 A~E).

## 0. 지금 상태 (작업마다 고침)

- 마지막 갱신 2026-12-06. 브랜치 `claude/focused-heisenberg-s8f00a`, 바탕 = `version_v14` `ca01a9b`(판 14.4.7)를 12-06 에 합침.
- **구현에 반영한 시안 = 디자인 브랜치 `a3cb25e`**(`docs/design/WaferStack_전체과정_시안.html`). 앱 코드는 아직 바꾸지 않음(흐름도, 검토, 문서만).
- 시험 12-06: test_klamap, test_camtekmap, test_tb500, test_defect_fs, test_no_middle_dot, test_waferstack_draft 통과.
- 기다림: 아래 4절 '기다리는 자료', '정할 것'.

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

## 4. 이어서 하기

**환경**: 클라우드 환경 'aoi' setup script = `Para/frontend` 에서 `npm ci`(새 컨테이너 첫 확인 전). 안 되어 있으면 `cd frontend && npm ci`.

**시험**(고친 뒤 늘):
```
python3 tests/test_klamap.py && python3 tests/test_camtekmap.py && python3 tests/test_tb500.py && python3 tests/test_defect_fs.py && python3 tests/test_no_middle_dot.py
PARA_TEST_NODE_MODULES=/opt/node-tools/node_modules node tools/test_waferstack_draft.mjs
cd frontend && npm run build     # 화면을 고쳤으면 dist 도 커밋
```

**읽을 것 차례**: 흐름도(테마 A~E, 지금 앱으로 되는 것) → 이 문서 3절, 2절 → 계획 3절(정한 화면 규칙), 4~5절(좌표 정확도, 장비 보정).

**다음 할 일(차례)**:
1. 시안의 `klaToMm`, `camMap`, `camToMm`, `align`, `track` 을 화면 없이 도는 모듈로 옮기고 시험(가짜 숫자). 자리 = `frontend/src/` 새 파일 하나(제안, 확인 전).
2. 실제 읽기 연결: KLA = `klamap`(엔진 IPC, KLA Wafer Map 과 같은 통로), Camtek 스캔 = `CamtekDefectClass.tsx` `findSlots`, `lightOf`, rev6 `buildScan`(defect_fs 읽기 전용 통로).
3. 결과 폴더 분류 + Layer, Lot, Wafer 맞추기(이름만, `stage_of`, `kind_of`, `klamap.kind`/`place`, `lotmodel.lot_code`) 가짜 폴더 시험.
4. 화면: 시안을 앱 화면으로 옮김(기능 세션이 함, 시안 = 디자인 브랜치의 최신 HTML).
5. Camtek 리뷰: 예시 사진 이름을 받은 뒤 기본 모드, 그다음 전문가 모드.
6. 장비 편차 보정: Drive 자료 뒤.

**기다리는 자료**: Camtek 리뷰 사진 이름 예시와 폴더 구조(파일은 필요 없음), Drive 장비 편차 자료, TB500 die 배치. 실제 자료는 저장소에 넣지 않음.

**정할 것(소유자 답 기다림)**: 3절 빠진 것 1~4, 앱에 넣는 탭.

## 5. 기록

- 12-05: 흐름도 v1(Camtek 스캔 폴더 = Surface.flt 로 정확한 좌표, 리뷰 폴더 = 사진만), v2(소유자 피드백 6개: 세 갈래, 전문가 모드, 테마 A~E). 클라우드 환경 'aoi' setup script 저장. 전체 과정 시안 계산 검토(3절).
- 12-06: 두 세션 규칙(1절). 이 문서를 새로 만들고 계획 문서에 적었던 기능 쪽 글(종전 계획 6절 6, 7번, 8절, 9절)을 옮김, 계획 문서는 디자인 브랜치 것 그대로.
  `version_v14_next` 는 12-04 v14.4.7 로 `version_v14` 에 합쳐진 뒤 지워졌음을 확인, `version_v14`(`ca01a9b`)를 합침.
