# Wafer Stack 기능 세션 (TB500)

시안의 동작을 실제 앱 코드로 옮기고 맞게 도는지 시험하는 세션의 문서다. 목적, 정한 화면 규칙, 시안 기록 = `docs/feature/WaferStack_계획.md`(디자인 세션 문서, 여기서는 고치지 않음).
구현 흐름도 = `docs/feature/WaferStack_흐름도.html`(**v4, 12-06**: 1 폴더 넣기 ~ 9 저장, 입력 네 가지(KLA 스캔, KLA 리뷰, Camtek 스캔, Camtek 리뷰)마다 절차, 큰 정할 것 둘 = 6 맵 맞추기, 7 관통 판정).
wafer map 그리는 법(어느 파일, 어느 값, 5절 = Camtek 리뷰만 있을 때) = `docs/feature/WaferStack_맵그리기.html`, Camtek 리뷰 사진과 스캔 비교(Wafer 11장) = `docs/feature/WaferStack_리뷰스캔_11장.html`, KLA ↔ Camtek 좌표 보정(사람이 짝지은 16쌍으로 잰 보정 값 + 앱에 넣는 법) = `docs/feature/WaferStack_좌표보정.html`.

## 0. 지금 상태 (작업마다 고침)

- 마지막 갱신 2026-12-07. 브랜치 `claude/focused-heisenberg-s8f00a`, 바탕 = `version_v14` `ca01a9b`(판 14.4.7)를 12-06 에 합침.
- **구현에 반영한 시안 = 디자인 브랜치 `a3cb25e`**(`docs/design/WaferStack_전체과정_시안.html`). 앱 코드는 아직 바꾸지 않음(흐름도, 검토, 문서만).
- 시험 12-06: test_klamap, test_camtekmap, test_tb500, test_defect_fs, test_no_middle_dot, test_waferstack_draft 통과.
- **12-06 Drive 자료 확인(3-1절)**: Camtek 리뷰 사진 이름의 숫자 = 스캔 결과 Surface.flt 결함 좌표 그대로(오차 0). 3절 빠진 것 1, 2 가 풀림. 할 일 차례를 4절에 새로 적음.
- **12-06 소유자 답(4절)**: 화면 = KLA, Camtek 좌표 둘 다 + Camtek 스캔, 리뷰 강조(3절 '시안에 바랄 것'). TB500 Review 조회 이름 규칙 고침(`e48d121`, `version_v14` 바탕, push 는 소유자 허락 뒤).
- **12-06 소유자 답 둘째**: 같은 자리 여러 분류 = 분류 쉼표(`Over Sized Bump, Undersized Bump`), 사진 한 장. TB500 조회 장비 판정 = 1 → 2 → 5 차례로 고침(`e3b26a4`, 같은 `tb500-name-fix` 줄기).
  TB500 디바이스 정보는 필요 없음(3-1절 끝).
  후보 C 자료(같은 Wafer, 같은 Layer 를 두 장비로)는 소유자가 나중에 Drive 에 올림.
- **12-06 소유자 지시 셋째**: KLA, Camtek Layer 끼리 결함을 맞춰 잰 원점 차이(관통 결함 쌍, '짝 보정')는 모두 지움. 위아래 Layer 에 같은 자리 결함이 있어도 실제로 뚫린 결함인지 알 수 없으므로 다른 Layer 결함으로 원점을 재지 않는다.
  Drive 자료의 목적 = **Camtek 리뷰 폴더와 스캔 폴더 비교**(3-1절 '확인한 계산'). KLA ↔ Camtek 원점 차이 = 후보 C 자료로 잼, 그 전까지 모름.
- **12-06 소유자 지시 넷째**: 용어 = 'Conder Scan 폴더 안 Lot 폴더'(Conder Lot 폴더 아님). 3 Layer, Lot, Wafer 맞추기 = 확정(기본 규칙 + 폴더 고르기 탭에서 사람이 고침).
  스캔 폴더 Wafer 11장 전부로 Camtek 리뷰와 스캔 비교 = 사진 48장 모두 같은 숫자(3-1절 끝). 흐름도 v4 = 입력 네 가지 절차, wafer map 그리기, 큰 정할 것 둘(맵 맞추기, 관통 판정).
- **12-06 소유자 질문 다섯째**('Camtek 리뷰만 있을 경우 wafer map 어떻게 그릴건데? 왜 그거는 고려 안해?'): 앞 판은 이 경우를 표의 한 열로만 적었고.
  고침: 맵그리기 5절(그림 3, 리뷰만 그리는 차례, 이름 꼴 셋, Layer 마다 맵 값, 없는 것), 흐름도 v4 Camtek 리뷰 줄, 7 판정 차례 2.
  확인: `6. PIDS7` 맵 23개(스캔 없는 Wafer 12장 포함) 맵 표시 Die 53 = 사진 Die 53, 사진 104장 Die 안 숫자 모두 Die 안, 같은 Wafer 의 Layer 폴더 맵 9개 Die 칸 같음(3-1절 끝).
- **12-06 후보 C 자료(Drive 'KLA & Camtek 좌표 보정', Lot `TB500.INT1185@6322` RDL3, KLA `RDL3_K1` + Camtek `KAV-RDL3-LIFT`, 둘 다 25장)**: 보고서 = **`docs/feature/WaferStack_좌표보정.html`**.
  KLA 결함이 6개뿐(6장에 1개씩), 같은 Wafer, 같은 Die 에서 Camtek 결함과 짝 2개(Slot 8, 20, 둘 다 KLA Metal Residue, 두 장비 사진으로 같은 결함 확인).
  잰 원점 차이 **ox +94.3, oy 44,810.5 µm**(짝마다 평균에서 23.9 µm), 임시 값(0, DiePitch Y)에서 0.13 mm. 나머지 KLA 4개는 Camtek 스캔에 없음(같은 Die 안 2.6 mm 넘게).
  앱 구현 계획 = 두 폴더 넣기 → 같은 Die 모든 쌍 후보 → 50 µm 안 가장 많이 모인 곳 = 짝 → 사람 확인 → 제품 + KLA 레시피마다 저장 → 관통 판정 TOL 0.10 mm + '보정됨'. 앱 코드는 아직 안 바꿈.
- **12-06 소유자 엑셀 `4f 5 TB500_RDL3 검증(4f k1 기준).xlsx`(같은 Lot, KLA 4f k1 과 Camtek 4f 5, 사람이 사진으로 짝지은 16쌍 + Camtek 에 없는 KLA 결함 134개)**: 보고서 다시 씀(같은 파일).
  보정 값(16쌍 가운데 값) = **Camtek x = KLA XREL + 86.5 µm, Camtek y = 44,815 µm − KLA YREL**(위 2쌍 값과 9 µm 다름, 2쌍이 마침 긴 결함). 보정 전 117 ~ 148 µm → 보정 뒤 16쌍 모두 35 µm 안(길이 40 µm 미만 10쌍 중 9쌍 9 µm 안).
  남은 차이 = 결함 길이를 따라감(긴 결함은 두 장비가 결함 안 다른 곳을 적음, KLA 가 한 결함을 두 점으로 적은 것 1건 = Camtek 하나에 KLA 여럿 붙게). Die 안 위치, Wafer 에 따른 차이 안 보임.
  제안 = 같은 자리 50 µm, 보정 값은 5쌍 이상(5쌍이면 13 µm 안) + 사람 확인, KLA 호기 + KLA 레시피 + Camtek 호기마다 저장. Surface.flt 있는 6장에서 자동으로 찾아도 사람 판단과 49 / 49 같음(같은 결함 34 µm 안, 아닌 것 1.5 mm 밖).
  모르는 것 = 다른 Lot, 호기, 레시피, 엑셀 KLA 결함(`FrontSideADRImg_…` 사진) 144개가 어느 KLA 파일에서 왔는지(Drive KLA 파일은 Wafer 마다 1개뿐).
- **12-06 소유자 제안 여덟째**('보정은 Layer, 장비마다 달라 조합이 수천 가지, 저장하지 말고 기본 값으로 같은 자리 결함을 찾아 알아서 보정. 그러면 시스템 + 관통 기준 범위만 정하면 끝'): 실제 자료로 검토 = **됨**.
  방법 = Lot 을 열 때마다 Layer 짝마다: 기본 값(x + 86.5, 44,815 − y)으로 KLA 결함을 Camtek 숫자로 바꿈 → 같은 Wafer, 같은 Die 에서 기본 값 둘레 300 µm 안 차이를 모두 셈 → 50 µm 안에 가장 많이 모인 곳의 가운데 값 = 그 Lot, 그 Layer 짝 보정 값.
  모인 결함이 Wafer 2장 이상에서 3개 이상일 때만 씀, 아니면 기본 값 + 화면에 '자동 보정 못 함'. 저장 없음.
  자료(Drive `wafer stack project` Lot, 엑셀 Lot): RDL4_NEW(KLA K1 19장 + K2 3장, 12-07 고침) ↔ PIDS3 = 결함 15개, Wafer 11장, 보정 (64, 44,843). RDL3_NEW(K3) ↔ PIDS5 = 7개, 4장, (32, 44,795). 엑셀 RDL3_K1 ↔ 같은 Layer Camtek = 6개, 5장, (86, 44,815).
  기본 값만 쓰면 RDL3 ↔ PIDS5 는 7개 중 3개만 50 µm 안(Layer 짝마다 60 µm 까지 다름) → 자동이 필요. Wafer 를 섞어 짝지으면(우연 시험, 200번) Wafer 2장 이상에서 모이는 곳 0번. PIDS7 스캔 ↔ RDL3, RDL4 = 같은 자리 결함 없음(못 찾음 = 기본 값).
  지난 지시 셋째('다른 Layer 결함으로 원점을 재지 않는다')와 부딪힘 → 소유자 답 기다림. 같은 장비 Layer 끼리(KLA ↔ KLA, Cam ↔ Cam)는 이 자료에 같은 자리 결함이 없어 못 재 봄.
- **12-06 소유자 요청 아홉째**('시험한 것을 사진 목록 HTML 로, 자동 보정 뒤 사람이 맞는 3쌍을 골라 최종 보정하면 더 정확한지'): 사진 목록 = 실제 사진이라 저장소 밖에만 만들어 보냄.
  자동이 모은 22쌍 사진을 눈으로(Claude, 사람 확인 아님) 견줌 = 20쌍 같아 보임, 1쌍 애매(7078 Die (4, 3), 43.5 µm), 1쌍 KLA 사진 Drive 에 없음. RDL3 ↔ PIDS5 의 7개 중 4개는 큰 잔여물 하나(7086 Die (6, 2))라 실제 결함 4개 → '3개 이상'은 붙은 것을 하나로 세야 함(이 자료는 4개라 결과 같음).
  관통으로 잡히는 KLA 결함(같은 Die 의 Camtek 사진이 50 µm 안): 기본 값만 = 14 / 15, 3 / 7, 자동 = 15 / 15, 7 / 7.
  3쌍 검토(보정에 안 쓴 쌍을 맞추는 거리의 가운데, RDL4 ↔ PIDS3, RDL3 ↔ PIDS5, 엑셀 16쌍): 자동(모인 쌍 전부) 8.9, 14.0, 7.9 µm, 사람 3쌍(고를 수 있는 모든 경우) 9.9, 14.2, 11.7 µm.
  3쌍 보정 값은 자동에서 크게는 20, 7, 32 µm 벗어남, 작은 결함 3쌍만 골라도 늘 낫지 않음 → 더 정확해지지 않음(쓸데없음). 쓸모 = '자동 보정 못 함'일 때만 사람이 1 ~ 3쌍 골라 보정(제안, 정해지지 않음).
- **12-07 소유자 승인: 자동 보정 로직**(설명 = 저장소 밖 `자동보정_설명.html`, 실제 자료 숫자라 안 올림): Layer 짝마다 기본 값(x + 86.5, 44,815 − y)으로 바꿈 → 같은 Wafer, 같은 Die 짝의 차이 중 기본 값 300 µm 안만
  → 25 µm 원 안 KLA 결함이 가장 많은 곳 → 50 µm 안 가운데 값으로 두 번 → 모인 결함 3개 이상, Wafer 2장 이상이면 그 값, 아니면 '자동 보정 못 함'. 저장 없음(`WaferStack_좌표보정.html` 의 저장 안은 안 씀).
  지시 셋째('다른 Layer 결함으로 원점을 재지 않는다')와 부딪히던 것 = 이 승인으로 자동 보정을 따름. 관통 기준 50 µm 는 설명 5절에 썼지만 따로 정한다는 말은 없어 제안 그대로.
  고친 사실: Drive Lot 의 KLA RDL4_NEW 는 K1 19장 + K2 3장(앞에 'K2'로 적은 것 틀림). 두 호기의 같은 자리 차이 가운데 (−22.6, +29.7), (−20.3, +25.0) µm = 5 µm 차이라 한 곳에 모임.
- **12-07 소유자 요청 열째**('자동 보정이 안 되는 경우를 나누고 각각 처리 로직 제안'): **제안, 정해지지 않음**. 처리 셋 = 보정함(자동 값, 50 µm), 기본 값 + 150 µm 로 관통 판정하고 줄마다 '보정 못 함' 표시, 관통 없음.
  1 같은 Die 짝 없음 = 관통 없음. 2 짝은 있는데 기본 값 300 µm 안에 없음(PIDS7 ↔ RDL3, RDL4) = 관통 없음, 덧붙여 Die 전체로 한 번 더 찾아 모인 곳(자리 3, Wafer 2)이 있으면 '기본 값과 n mm 다름, 확인 필요' 알림만
  (이 Lot = Die 전체로도 최다 1자리, Wafer 섞어 200번 최다 2자리 2장). 3 300 µm 안 짝은 있는데 모인 곳이 조건 미달 = 기본 값 + 150 µm, '보정 못 함'
  (150 근거: 같은 결함이 기본 값에서 가장 먼 거리 70, 104, 34 µm, 다른 결함은 가장 가까워야 735 µm, Wafer 섞어 500번 150 µm 안 0개, 300 µm 안은 RDL3 ↔ PIDS7 에서 평균 0.4개).
  4 모인 곳 둘(둘 다 조건을 넘고 50 µm 넘게 떨어짐) = KLA 호기나 Camtek 호기로 갈리면 호기마다 보정, 아니면 3 처럼 + 이유 '모인 곳 둘'(이 자료엔 없음).
  5 큰 결함 하나, 반복 결함(모든 Die 같은 자리) = '결함 3개'를 '결함 자리 3개'(같은 Wafer, Die 이거나 Die 안 50 µm 안 = 한 자리)로 세면 3 이 됨(RDL3 ↔ PIDS5 7개 → 4자리, 둘째 모인 곳 = 큰 잔여물 1장의 3개 → 막힘).
  6 맵이 다름 = 1-a 대로 판정 안 함. 7 위치를 못 읽은 결함(사진 이름에 Die 안 숫자 둘이 없음) = 그 결함만 빼고 '위치 없음'.
  Wafer 를 줄여 보면(무작위 500번): RDL4 ↔ PIDS3 = 3장 32%, 5장 71%, 8장 95% 자동 보정 됨, RDL3 ↔ PIDS5(같은 결함 4개뿐) = 8장 39%, 11장 82%. 결함 자리 3 ~ 4개로 된 보정도 전체 값과 최대 15.5 µm → 따로 처리 안 함.
  사람 1 ~ 3쌍 골라 보정(아홉째 제안) = 빼자(못 하는 경우는 같은 결함이 1 ~ 2개라 다시 판정할 결함이 거의 없음, 3 의 '보정 못 함' 줄을 사진으로 보는 것과 같음).
- **12-07 소유자 질문('관통 결함 최소 몇 개까지 자동 보정')**: 관통 결함을 k개만 남기고(나머지 결함 그대로, 400번) 시험. 지금 기준(3개, Wafer 2장) = 3개부터: 3개면 RDL3 ↔ PIDS5, 엑셀 100%, RDL4 ↔ PIDS3 94%
  (안 된 6% = 세 결함 차이가 서로 25 µm 넘게 퍼짐), 전체 값과 최대 20 µm. 1개 = 우연과 가를 근거가 없어 안 됨. 2개 = 기준을 2로 낮추면 88 ~ 100%, 최대 32 µm, 우연으로 2개가 모인 것은
  Camtek 결함을 Wafer 당 2,200개로 늘려도 200번 중 0번. 1 ~ 2개는 '보정 못 함'(기본 값 + 150 µm, 같은 결함은 기본 값에서 최대 104 µm)으로 관통이 잡히므로 기준 3 그대로 제안.
- **12-07 소유자 정함(흐름도 요청)**: 관통 결함 3개 이상부터 자동 보정, 3개 미만은 판정만 하고 이때 기본 값 + 150 µm('3개 이하'는 3개가 자동 보정이라 1 ~ 2개로 읽음, Wafer 1장도 같게 읽음 = 확인 부탁).
  자동 보정이 안 되는 경우 = 두 묶음: 실제 관통 없음(같은 Die 짝 없음, 300 µm 안 짝 없음, 150 µm 안 0개), 보정 불가(1 ~ 2개, Wafer 1장, 모인 곳 둘, 맵이 다름, 위치 없음).
  소유자 질문 '동일 defect 이 50 µm 이내면 관통으로 본다는 거지?' = 네, 그 뜻의 제안(아직 정함 아님). 모인 곳 찾기의 25 µm, 50 µm 는 보정 값 구하기용 다른 단계.
  흐름도 = **`WaferStack_자동보정.html`**(Layer 짝 하나, 상자를 누르면 하는 일, 근거 숫자, 제안, 다른 안). 정해지지 않은 것 P1 ~ P8 = 그 파일 표.
- 기다림: P1 보정 뒤 관통 기준 50 µm, P2 결함 자리로 세기, P3 300 µm 안 짝 없을 때 Die 전체 알림, P4 모인 곳 둘, P5 맵이 다름, P6 위치 없음, P7 같은 장비 Layer 짝(기본 값 0), P8 보정 못 함 줄 표시.
  나머지 2-a, 2-c ~ 2-f 는 괄호 제안대로, 2-g 화면 = 디자인 세션, 작은 것 3 = TB500 조회 고침 올리기.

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
| `camtek 맵 자료/{Lot} (KXT)` | Conder Scan 폴더 안 Lot 폴더 꼴. Layer 폴더 `1. RDL4` ~ `8. FS UBM`(번호 = `STAGES` 차례), 그 `_재리뷰` 폴더, `★ SPLIT` 폴더(메일), `BUMP DATA`(Bump 측정 엑셀), `Map 변환/{날짜}/`. Layer 폴더 안 = Wafer 마다 맵 `{Wafer}.txt` + 리뷰 폴더 `{Wafer}/` |
| `camtek 맵 자료/KXT-PIDS7` | Camtek 스캔 결과(PIDS7 = PI2), Wafer 폴더 11개(25장 중 일부). Surface.flt, ProductInfo.ini, Wafer2Table.ini, s_DieLocation.dat, ColorImageGrabingInfo.ini 등 전부 + Color 사진 |
| `KLA defect 맵 자료` | 12-01 자료(다른 Lot 의 KLA 원본 .001 과 RDL3 재리뷰). KLA Wafer Map 탭에 쓴 것 |

설명서 요약: Camtek 은 리뷰 사진만 남아 맵 정보가 없으니 TB500 의 KLA, Camtek 맵 정보(Die 크기, 좌표)를 미리 저장해 둘 것. 사진 이름으로 Die 와 좌표를 얻을 수 있음. KXT-PIDS7 스캔 결과와 대조해서 알아낼 것.

**리뷰 결과 이름 꼴**

Camtek 사진 이름 = `{Job}_{S/M}_{Wafer}_{X}_{Y}_` 뒤에 **소수 둘(x, y)과 분류 글이 어느 차례로든** 오고, 재리뷰는 분류 뒤에 `_Engr` 이 붙는다.
X, Y = 맵 번호(왼쪽 0, 아래 0), x, y = Die 칸 안 µm, 분류는 빈칸 있음(`Foreign Material`). 읽는 규칙 = 소수 둘이 좌표, 나머지가 분류(Layer 마다 따로 두지 않음).
이 Lot 사진 이름(12-06 Drive 검색 349개, 뒤에 Wafer 폴더를 하나씩 다시 보니 PIDS7 에서 2장을 빠뜨렸음 = 351개 이상, 다른 Layer 는 다시 안 셈):

| Layer 폴더 | Job, S/M | 차례 | 장 수 |
|---|---|---|---|
| 6. PIDS7 (PI2) | `R_TB500_LIVE_PI2`, `KXT-PIDS7` | 좌표 먼저 `…_{X}_{Y}_{x}_{y}_{분류}.jpg` | 88 |
| 2. PIDS3 (PI4) | `R_TB500_LIVE_PI4`, `KXT-PIDS3` | 좌표 먼저 | 135 |
| 4. PIDS5 (PI3) | `R_TB500_LIVE_PI3_0126`, `KXT-PIDS5` | 분류 먼저 `…_{X}_{Y}_{분류}_{x}_{y}.jpg` | 38 |
| 8. FS UBM | `R_TB500 LIVE_FS`(빈칸), `KXT` | 분류 먼저 | 12 |
| `_재리뷰` 세 폴더 | 위와 같은 Job | 분류 먼저 + `_Engr` `…_{X}_{Y}_{분류}_Engr_{x}_{y}.jpg` | 78(PI2 16, PI3 32, PI4 30) |

재리뷰 자리 73곳 중 70곳은 1차 리뷰와 x, y 가 소수 끝자리까지 같다(같은 결함을 다시 봄). 같은 자리에 분류만 다른 사진이 2장인 곳 = 4곳(모두 PIDS5 재리뷰, Over Sized Bump 와 Undersized Bump, 파일 크기 같음 = 같은 사진).

| 그 밖 | 이름 | 뜻 |
|---|---|---|
| KLA 리뷰 | KLARF 이름 = `{Wafer}`(+ `.pass`), 사진 `{Wafer}_{XINDEX}_{YINDEX}_{분류번호}_{DEFECTID}.jpg` | KLARF 에 XREL, YREL(Die 안 µm), XINDEX, YINDEX(가운데 0, 음수 있음) |
| 맵 `{Wafer}.txt` | `Wafer Map .txt 수정하기` 와 같은 꼴, 6 행 × 7 열, Die 30개 | 리뷰로 남긴 결함 Die 에 분류 번호(Camtek 031, KLA 023), 나머지 000 |

**확인한 계산**(Camtek 스캔 폴더 Wafer 하나, 리뷰 사진 4장 = 스캔 결함 4개)

- Camtek: 사진 이름 `X, Y, x, y` = Surface.flt 결함 `x`, `y` 에서 Col = floor(x / XDieIndex), Row = floor(y / YDieIndex), X = Col − cMin, Y = rMax − Row, 칸 안 = (x − Col × XDieIndex, y − Row × YDieIndex). 넷 다 오차 1e-10 µm.
  XDieIndex, YDieIndex, cMin, rMax = ProductInfo.ini(`[Geometric]`, `[ExportData]`) = rev6 `toMap` 과 같은 식. Recipe 2 결함도 ProductInfo 의 XDieIndex 로 맞음(RecipesInfo 의 Recipe 별 DiePitch 아님).
  → **스캔 결과가 있으면 사진과 결함을 같은 숫자로 짝지음**(3절 빠진 것 1 풀림). 스캔 결과가 없어도 사진 이름만으로 Die 번호와 Die 안 µm 가 나오므로 관통 판정에 바로 씀(빠진 것 2 풀림).
- KLA: X = XINDEX × DiePitchX + XREL − SampleCenterX(Y 도 같음), 사진 이름의 끝 번호 = DEFECTID.
- KLA ↔ Camtek Die 번호: 같은 Wafer 의 KLA 맵과 KLARF 를 대조하면 KLA (XINDEX, YINDEX) = Camtek 맵 번호 (X − 3, Y − 3). 두 맵 모두 노치 아래(KLA OrientationMarkLocation DOWN, Camtek Flat Pos 3).
  3 = KLARF `SampleTestPlan`(Die 30개 번호)의 가장 작은 XINDEX, YINDEX(둘 다 −3)라 KLARF 에서 읽힌다(맵 번호 = 번호 − 가장 작은 번호).
- Camtek 칸 안 원점 = **실제 Die 의 왼쪽 위 모서리**: s_DieLocation 레코드 60개 모두(Die 30개가 두 번) Die 가장자리가 격자선(Col × XDieIndex, Row × YDieIndex)과 0.1 µm 안, Die 37140.4 × 44797.8 µm, 스트리트(약 107, 105 µm)는 칸의 오른쪽, 아래.
  칸 안 y 는 위에서 아래로, KLA YREL 은 아래에서 위로(KLARF `DieOrigin 0 0` = 레시피가 정한 Die 원점, 그 점이 실제 Die 모서리인지는 모름). 원점 차이 = 후보 C 자료로 잼(12-06, KLA `RDL3_K1` = ox +94.3, oy 44,810.5 µm, `WaferStack_좌표보정.html`).
  머리 값으로 셈해 봄(같은 Wafer 00RV7067XYH1, KLARF SampleCenterLocation 과 Camtek Wafer2Table 중심): KLA Die 원점이 Camtek 보다 왼쪽 0.43 mm, 아래 0.13 mm. 두 장비의 '중심' 이 같은 점이라는 보장이 없어(Camtek 은 척 중심일 수 있음) 이 값만으로는 믿지 않음.
- 맵 `{Wafer}.txt` 는 Camtek Layer 폴더(PIDS3, 5, 7, FS UBM 과 재리뷰)에도 모두 있음: ROWCT 6, COLCT 7, RowData `___` = Die 없음(Die 30개 자리), FNLOC 180(노치 아래), DEVICE `4DT-TB500-H-M1`, LOT `TB500.INT055@{공정번호}`.
  Camtek 맵 XDIES, YDIES = 그림용(Layer 마다 다름: PIDS3 37.25, 44.90 / PIDS5 37.17, 44.83 / PIDS7 37.14, 44.80 / FS UBM 37.14, 44.79 mm. 어떤 Layer 는 Die 크기 37.140, 44.798, 어떤 Layer 는 간격 37.247, 44.903 에 가까움), KLA 맵은 XDIES, YDIES 빈칸(KLARF DiePitch 를 씀). 리뷰 Die 분류 번호(031) 자리 = 사진 Die 번호.
- KLA 리뷰 Wafer 폴더 = 사진 + KLARF(확장자 없는 `{Wafer}`) + `{Wafer}.pass`, Camtek 리뷰 Wafer 폴더 = 사진만. KLARF 머리 `InspectionStationID "KLA-Tencor" "KRONOS" "K2"`.
- 같은 자리 여러 분류 4곳은 모두 한 폴더(`4. PIDS5_재리뷰` 의 00RV7067XYH1, Die 3, 1) 안: 같은 사진을 `Over Sized Bump`, `Undersized Bump` 두 이름으로 둠. 그 Die 의 1차 리뷰 6장은 모두 `Foreign Material`.
- `Map 변환` = KLA 맵 머리 글만 Camtek 꼴로 바꾼 것(REFPY, XDIES, YDIES). RowData 는 같음.
- **µm 정확도와 TB500 디바이스 정보**(12-06 소유자 질문): 맵 `.txt` 는 Die 칸 배치만, µm 계산에 쓰지 않음(XDIES, YDIES 는 10 µm 단위 그림용, Layer 마다 37.14 ~ 37.25, 44.79 ~ 44.90 mm, 위치 계산에 쓰면 Layer 마다 다르고 Die 하나마다 쌓임).
  µm 는 사진 이름, KLARF XREL, YREL, Surface.flt 에서만 옴. 틀어질 수 있는 곳 = KLA 레시피가 원점을 둔 자리이고 설계 자료(Die 크기)에 없음 → **TB500 디바이스 정보는 필요 없음**, KLA 레시피마다 원점 차이 하나가 필요(C 로 잼).
  관통 판정은 Die 번호와 Die 안 µm 만 쓰고 Die 크기, 높이 값은 쓰지 않음(맵 YDIES 가 Layer 마다 44.79 ~ 44.90 mm 로 달라 쓰면 같은 자리가 110 µm 까지 어긋남).

**Wafer 11장 비교(12-06 넷째, 그림 = `WaferStack_리뷰스캔_11장.html`)**: 스캔 폴더 `KXT-PIDS7` Wafer 11장(스캔 결함 2,416 = Recipe 1 614, Recipe 2 1,802)과 리뷰 폴더 `6. PIDS7`, `6. PIDS7_재리뷰` 사진 48장(1차 36, 재리뷰 12).
- 48 / 48 이 같은 Die, 같은 x, y 의 스캔 결함과 맞음(가장 큰 차이 7e-11 µm). 짝 = 같은 숫자(0.01 µm 이하), '가장 가까운 것' 아님(옆 결함이 0.18 µm 까지 붙어 있음).
- Recipe 2 결함도 ProductInfo.ini XDieIndex 로 계산(Recipe2-ProductInfo 로 하면 5.8 ~ 14.8 µm 어긋남). 사진이 맞은 결함 = Recipe 1 27, Recipe 2 21.
- 같은 결함을 Recipe 1, 2 가 따로 잡음: 같은 Die 3 µm 안 쌍 35개 모두 Recipe 1 과 2, 다음 쌍은 11 µm, 같은 Recipe 끼리는 50 µm 안 쌍 없음(흐름도 2-d).
- 맵 `.txt` 표시 Die 20곳 = 사진 Die 20곳(031 Foreign Material 12, 009 Over Sized Bump 8). 00RV7079XYF3 = 스캔 211, 사진 0, 맵 표시 없음. 재리뷰 12장 중 10장은 1차와 같은 자리, 2장은 새 자리(00RV7076XYA0, `★ SPLIT` 안).
- 비교 못 함: 리뷰 폴더의 나머지 Wafer 12장(스캔 폴더가 Drive 에 없음). 이 12장은 아래 'Camtek 리뷰만' 으로 지도를 확인.

**Camtek 리뷰만(12-06 다섯째, 그림 = `WaferStack_맵그리기.html` 5절)**: Drive 의 Camtek 스캔 폴더는 `KXT-PIDS7` 하나뿐이라 PIDS3, PIDS5, FS UBM 은 리뷰만, PIDS7 도 리뷰한 Wafer 22장 중 12장은 리뷰만.
- 보는 것 = Layer 폴더의 맵 `{Wafer}.txt`(Die 칸) + Wafer 폴더 사진 이름(Die 번호, Die 안 µm, 분류). ProductInfo, Surface.flt, s_DieLocation 은 없음.
- `6. PIDS7` 맵 23개(스캔 있는 11장 + 없는 12장): 맵 표시 Die 53곳 = 사진 Die 53곳, 남는 쪽 없음(스캔 없는 12장만 = 33 / 33, 분류 번호 001, 009, 031). 사진 104장(스캔 없는 12장 = 56장, 재리뷰 4장)의 Die 안 숫자 x 50 ~ 35513, y 72 ~ 43398 µm 로 모두 Die 안.
- 같은 Die 3 µm 안을 하나로 묶으면 결함 71개(스캔 없는 12장 = 41개). 예 00RV7090XYF5 = 사진 7장, 결함 5개(0.4 µm 안 두 쌍).
- 같은 Wafer(00RV7081XYF3)의 Layer 폴더 맵 9개(Camtek 4, KLA, 재리뷰) Die 칸이 모두 같음 → 맵이 없으면 같은 Wafer 다른 Layer 맵으로 대신.
- 없는 것 = 리뷰 안 한 결함(스캔 있는 11장: 스캔 2,416, 사진 48), 크기, Recipe 1, 2, 장비 스캔 분류 → 화면 '리뷰만'(흐름도 2-c). 관통 판정 식은 스캔이 있을 때와 같음(Die 크기 값을 쓰지 않음).

**Die 칸 확인(12-06 넷째, 그림 = `WaferStack_맵그리기.html`)**: KLARF 43개(RDL1 ~ RDL4) `SampleTestPlan` 30개, Camtek `s_DieLocation.dat`(Die 30 × Recipe 2), 맵 RowData 가 모두 같은 Die 30개, 두 장비 모두 노치 아래.
이 Lot 배치(3, 5, 7, 7, 5, 3)는 대칭이라 방향은 맵 표시 Die = 사진 Die 로 맞춘 것, C 자료로 한 번 더 확인. KLA 레시피마다 `SampleCenterLocation` 이 다름(RDL1 18261, −134 / RDL2 18460, −223 / RDL3 18546, −219 / RDL4 18471, −228 µm)
→ 원점 차이가 Layer(KLA 레시피)마다 다를 수 있음. DiePitch 는 레시피마다 1 µm 안팎 다름(37247.0 ~ 37247.93).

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

**읽을 것 차례**: 흐름도 v4(큰 정할 것 둘, 입력 네 가지 절차) → 맵그리기(5절 = Camtek 리뷰만), 좌표보정, 리뷰스캔_11장 → 이 문서 3-1절, 4절 → 계획 3절(정한 화면 규칙).

**다음 할 일(할 일마다 자세히, 차례 = 흐름도 v4 '구현 차례': 1 → 4 → 3 → Layer 마다 지도 자료(맵 .txt + 결함 점) → 2 와 5 → 6 → 7)**:
1. 이름 읽기: 3-1절 이름 꼴(Camtek = 좌표, 분류 차례 둘 + `_Engr`, KLA 사진, 맵 .txt)을 읽는 화면 없는 함수 + 가짜 이름 시험(음수 Die, 빈칸 분류, `_Engr`, Job 꼬리, Job 안 빈칸). Wafer ID 는 폴더 이름으로 잡고 그 앞을 Job, S/M 으로 둠.
   이름 꼴 셋(좌표 먼저, 분류 먼저, 분류 + `_Engr`)은 자리 번호로 읽지 않고 Wafer 뒤 정수 둘 = Die, 숫자 둘 = Die 안 µm, 남은 글 = 분류로 읽음(맵그리기 5절).
   같은 폴더 같은 자리(Die, x, y 같음) 여러 분류 = 결함 하나, 분류 = 나온 차례대로 쉼표(`Over Sized Bump, Undersized Bump`), 사진 = 한 장(소유자 12-06 정함).
2. 좌표: **화면 = 두 장비 좌표 둘 다**(소유자 12-06, 3절 '시안에 바랄 것'). 공통 좌표는 두지 않음(소유자 12-06 '공통좌표를 두기 보다는 둘 다 띄우기', 일곱째에 모두 지움).
   Camtek = 이름 숫자, KLA = XINDEX, YINDEX − SampleTestPlan 가장 작은 번호 와 XREL, YREL. 같은 폴더 같은 자리 여러 분류 = 결함 하나(분류 쉼표). 시안의 `klaToMm`, `camToMm` 은 화면 그림(mm)용으로만.
   관통 판정 = 같은 Wafer, 같은 Die(맵 번호)에서 Die 안 µm 거리. 같은 장비 Layer 끼리는 숫자 그대로, KLA ↔ Camtek 은 좌표 보정 값(`WaferStack_좌표보정.html`, KLA 호기 + KLA 레시피 + Camtek 호기마다)을 넣어 견줌. Die 크기 값은 쓰지 않음.
3. 스캔 결과 짝: Camtek 스캔 폴더가 있으면 rev6 `buildScan` 결과에 사진을 같은 숫자로 붙임(가짜 Surface.flt 시험). KLA 는 KLARF DEFECTID.
4. 폴더 분류(확정, 소유자 12-06 넷째: 기본 규칙 + 폴더 고르기 탭에서 사람이 고침): Conder Scan 폴더 안 Lot 폴더 꼴(`{번호}. {Layer}`, `_재리뷰`, `★`) + Camtek 스캔 폴더 + KLA. `desktop_tb500.stage_of`, `klamap.kind` 를 씀. 가짜 폴더 시험.
5. `track`(관통) 을 같은 Wafer, 같은 Die 의 Die 안 µm 거리(KLA ↔ Camtek 은 보정 값을 넣고)로 고치고 시험.
6. 화면: 시안을 앱 화면으로.
7. KLA, Camtek Die 칸 원점 차이: 후보 C 자료(같은 Wafer, 같은 Layer 를 두 장비로)로 잼(12-06 `RDL3_K1` 첫 값, 짝 2). 앱 기능 = `WaferStack_좌표보정.html` 4절(`calibCands`, `calibSolve`, 저장, 화면, 시험). 값이 없는 KLA 레시피의 KLA ↔ Camtek 관통 판정은 같은 Die + 넓은 거리, 화면에 '원점 확인 전'. **다른 Layer 결함끼리 맞춰 재지 않음**(소유자 12-06, 실제로 뚫린 결함인지 모름).

**원점 차이 풀기 후보**(소유자 12-06 요청, 겹치지 않게):

| | 방법 | 필요한 것 | 좋은 점 | 약한 점 |
|---|---|---|---|---|
| A | 장비 정의 확인: KLA 레시피 Die 원점(`DieOrigin 0 0`)이 실제 Die 왼쪽 아래 모서리인지 장비 담당에게 물음 | 질문 하나 | 맞으면 ox = 0, oy = 실제 Die 높이(Camtek 스캔 s_DieLocation 한 번이면 앎), 계산 거의 없음 | 사람 답에 기댐, 레시피마다 다를 수 있음 |
| C | 시험 스캔: 같은 Wafer, 같은 Layer 를 KLA, Camtek 둘 다로 한 번 | 장비 시간 | 같은 결함 수십 개, 차이와 흩어짐까지 가장 정확 | 장비, 사람 손. **12-06 자료 받아 잼**: `RDL3_K1` = (+94.3, 44,810.5) µm, 짝 2(KLA 결함이 6개뿐) → 소유자 엑셀 16쌍으로 (+86.5, 44,815) µm |
| E | 머리 값 계산: KLARF SampleCenterLocation 과 Camtek Wafer2Table 중심으로 두 Die 격자를 Wafer 중심에 맞춤 | 지금 자료 | 결함 필요 없음 | 해 보니 0.43, 0.13 mm. 두 장비 중심 정의가 다를 수 있어 단독으로 못 믿음(3-1절) |
| F | 사진 속 범프로 재기: 리뷰 사진에 보이는 범프 줄을 기준으로 결함이 몇 번째 범프 옆인지 | 사진 처리 | 원점과 무관 | 무겁고, 사진 배율, 범프 모양마다 다름 |

B(관통 후보 통계: 위아래 Layer 의 가까운 결함 쌍으로 잼), D(사람이 두 장비 결함 짝을 골라 잼)는 뺌(소유자 12-06: 다른 Layer 결함이 실제로 뚫린 것인지 모름). 그 둘로 잰 값과 '짝 보정' 설계도 지움.
제안: C 자료로 잼, A 질문도 같이(답이 '모서리'면 C 로 확인만). 정할 때까지 관통 판정은 같은 Die + 넓은 거리, 화면에 '원점 확인 전'.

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

**기다리는 자료**: 후보 C 자료는 12-06 받음(위). 더 있으면 좋은 것 = KLA 결함이 많은 같은 Layer 두 장비 스캔(서로 다른 Die 3곳 이상의 짝 = 회전과 흩어짐 가름), 다른 Lot 의 `RDL3_K1`, 다른 KLA 레시피(RDL1, 2, 4). Drive 장비 편차 자료(종전 그대로).

**정할 것(소유자 답 기다림, = 흐름도 v4, 괄호 = 제안)**:
- 12-07: 1-b ~ 1-d 와 '보정됨' 짝 수 = 자동 보정 승인(0절)으로 없어짐(저장 없음). 2-b TOL = 보정 못 함 150 µm(12-07 소유자 정함), 보정함 50 µm(제안 P1), 같은 장비끼리 = P7(`WaferStack_자동보정.html`).
- 큰 정할 것 1, 맵 맞추기: 1-a Die 번호 = 맵 번호(확인함, 두 맵이 다르면 '맵이 다름'). 1-b Die 안 원점 차이(KLA 레시피마다 잼: KLA 4f k1 `RDL3_K1` ↔ Camtek 4f 5 = x + 86.5, 44,815 − y µm(사람이 짝지은 16쌍)를 첫 값으로, 앱에서 다시 재 저장).
  1-c 값이 없는 레시피(같은 Die + 1.0 mm + '원점 확인 전', 다른 안 = 같은 Die 면 거리 안 봄). 1-d 잰 값 두는 곳(안 1 = 제품 + KLA 레시피마다 이 PC `Cache/waferstack_calib.json`, 안 2 = 저장 폴더 공유 파일). 새것: '보정됨'으로 칠 짝 수(짝 2개 이상 + 사람 확인).
- 큰 정할 것 2, 관통 판정(아래 Layer 부터, 같은 Wafer, 같은 Die, TOL 안 가장 가까운 것, 하나에 하나, 이어진 Layer 2개 이상): 2-a 건너뛰기(그 Layer 자료가 아예 없을 때만 + '건너뜀').
  2-b TOL(같은 장비끼리 0.10 mm, KLA ↔ Camtek = 보정됨이면 0.10 mm, 아니면 1-c). 2-c 넣는 결함(스캔 있으면 전부, 없으면 리뷰만 + '리뷰만'). 2-d Recipe 1, 2(같은 Die, 3 µm 안 = 하나).
  2-e 1차, 재리뷰(같은 자리 = 하나, 재리뷰 분류 먼저). 2-f 하나에 하나(가까운 쌍부터). 2-g 화면(관통 사슬 목록 + 지도 강조, 꼴 = 디자인 세션).
- 작은 것: 3 TB500 조회 고침 `e48d121`, `e3b26a4` 를 `version_v14` 로(올림, 판 그대로면 릴리스 없음). 4 앱에 넣는 탭 자리, Mini 포함(종전 그대로). 5 연결한 Camtek 스캔 폴더를 이 PC 에 기억(기억함).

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
  TB500 디바이스 정보 필요 없음, 후보 C 자료는 소유자가 나중에 올림.
- 12-06 소유자 지시 셋째: KLA, Camtek Layer 끼리 결함으로 잰 원점 차이와 짝 보정을 흐름도, 공통 좌표 그림, 이 문서에서 모두 지움(이유 = 실제로 뚫린 결함인지 모름). Drive 자료 목적 = Camtek 리뷰 폴더와 스캔 폴더 비교.
  흐름도 v3 = 1 폴더 넣기 ~ 8 저장, 부분마다 상태, 막힌 것, 정할 것 5개. 앱 코드는 아직 안 바꿈.
- 12-06 소유자 지시 넷째: 용어 고침('Conder Scan 폴더 안 Lot 폴더'), 3 맞추기 확정, Wafer 11장 비교(`WaferStack_리뷰스캔_11장.html`, 48 / 48), Die 칸 네 출처 같음,
  wafer map 그리기 그림(`WaferStack_맵그리기.html`), 흐름도 v4(입력 네 가지 절차, 큰 정할 것 둘 = 맵 맞추기 1-a ~ 1-d, 관통 판정 2-a ~ 2-g). 사진 수 고침(PIDS7 88, 재리뷰 PI2 16). 앱 코드는 아직 안 바꿈.
- 12-06 소유자 질문 다섯째(Camtek 리뷰만 있을 때): 맵그리기 5절(그림 3, 리뷰만 그리는 차례, 이름 꼴 셋, Layer 마다 맵 XDIES, YDIES, 없는 것), 공통 좌표 = Camtek 꼴로 고침(Die 높이 H 뺌),
  흐름도 v4 Camtek 리뷰 줄과 7 판정 차례 2. Drive 에서 `6. PIDS7` 맵 12개와 Layer 폴더 맵 8개를 더 받아 확인(맵 표시 Die = 사진 Die 53 / 53). 앱 코드는 아직 안 바꿈.
- 12-06 후보 C 자료(Drive 'KLA & Camtek 좌표 보정', 같은 Lot RDL3 를 두 장비로): KLARF 25개, Camtek Surface.flt 25개로 같은 Wafer, 같은 Die 짝 2개(사진으로 확인) → `RDL3_K1` 원점 차이 (+94.3, 44,810.5) µm.
  보고서 `WaferStack_좌표보정.html`(자료, 짝 지도, 후보 산점도, 앱 구현 계획: 계산, 저장 안 2개, 판정 TOL, 화면, 시험, 모르는 것). 실제 자료는 저장소에 안 넣음. 앱 코드는 아직 안 바꿈.
- 12-06 소유자 지적 여섯째('니만 아는 용어로 말하지 말고', '공통좌표는 니맘대로 해석한 거, 왜 여기다 끌어들이나'): `WaferStack_좌표보정.html` 을 쉬운 말로 다시 씀.
  만든 말(ox, oy, 짝, 후보 C, 임시 값, TOL, 흐름도 번호, 함수 이름) 뺌, 말 풀이 칸과 그림 0(두 장비가 같은 결함을 어디서부터 재나) 넣음, 결과 = 'Camtek x = KLA XREL + 94, Camtek y = 44,810 − KLA YREL'(같은 결함 2개에서 바로 나옴).
  공통 좌표 그림의 '공통 = Camtek 꼴', '재기 전 임시 값 = 칸 왼쪽 아래 모서리'는 소유자가 정한 것이 아니라 이쪽 제안이라 이 보고서에서 뺌. 값을 안 잰 KLA 레시피를 어떻게 할지는 소유자에게 물음(제안 = 견주지 않고 '좌표 맞추기 필요').
  사진 패드 값과 평균 차이 고침(10 µm 안 → 약 13 µm), '2.6 mm' = Die 번호를 안 따진 거리로 글 고침.
- 12-06 소유자 엑셀(Drive, 같은 Lot 을 KLA 4f k1, Camtek 4f 5 로 스캔해 사람이 사진으로 짝지은 16쌍): `WaferStack_좌표보정.html` 을 16쌍으로 다시 씀(그림 1 보정 전, 뒤, 그림 2 남은 차이와 결함 길이, 같은 자리 거리 표, 자동 찾기 확인, 몇 쌍 표, 앱에 넣는 법, 정할 것 7개).
  보정 값 x + 86.5, 44,815 − y, 보정 뒤 모두 35 µm 안, 제안 50 µm, 5쌍 이상. 엑셀과 사진은 저장소에 안 넣음(숫자만). 앱 코드는 아직 안 바꿈.
- 12-06 소유자 지적 일곱째('공통좌표 진짜로 하지 말라고 했던 거 아니야?'): 공통 좌표를 모두 지움(`WaferStack_공통좌표.html` 파일, 이 문서, 흐름도, 맵그리기, CLAUDE.md).
  경위 = 소유자가 12-06 오전에 '공통좌표를 두기 보다는 Camtek, KLA 좌표를 둘 다 띄우는 방식'으로 답했는데, 이쪽이 '계산용으로만 남김'으로 혼자 정하고 그림을 만들고 '정함'으로 적었음.
  관통 판정은 같은 Wafer, 같은 Die 의 Die 안 µm 거리, KLA ↔ Camtek 은 좌표 보정 값(소유자가 맡긴 보정 기능)을 넣어 견줌. 앱 코드는 아직 안 바꿈.
- 12-06 소유자 제안 여덟째(저장 없이 자동 보정): 실제 자료로 시험, 됨(0절). 정할 것 = 자동 보정 써도 되나(지난 지시 셋째와 부딪힘), 관통 기준 범위. 시험 코드는 저장소 밖, 앱 코드는 아직 안 바꿈.
- 12-06 소유자 요청 아홉째: 자동 보정 사진 목록 HTML(실제 사진, 저장소 밖) + 사람 3쌍 검토 = 더 정확해지지 않음(0절). 앱 코드는 아직 안 바꿈.
- 12-07 소유자 질문('같은 위치 결함이 우연인지 진짜 관통인지 어떻게 아나'): 설명 HTML(그림 6개, 실제 자료 숫자, 저장소 밖). 소유자 승인 = 자동 보정 로직(0절).
  요청 열째 = 자동 보정 못 하는 경우 7가지와 처리 제안(0절). KLA RDL4_NEW = K1 + K2 로 고침. 시험 코드는 저장소 밖, 앱 코드는 아직 안 바꿈.
- 12-07 소유자 요청(흐름도로, 3개 이상 = 자동 보정, 미만 = 150 µm 판정, 안 되는 경우 두 묶음, 정해지지 않은 것은 제안을 상자 누르면 보이게): `WaferStack_자동보정.html` 새로 씀(숫자만, 사진 없음). 앱 코드는 아직 안 바꿈.
