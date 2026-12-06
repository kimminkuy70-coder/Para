# Wafer Stack 계획 (TB500)

2026-12-04 시작. 시안만 있고 앱 코드는 아직 없다. 작업 브랜치 = `claude/focused-heisenberg-s8f00a`(종전 `claude/pensive-goodall-ppwyqw` + 시안).

**세션 나눔(소유자 2026-12-05)**: 디자인 세션 = 시안, 화면 모양. 기능 세션 = 폴더 분류, 맞추기, 읽기, 이어짐 계산이 맞게 도는지 구현과 시험.
두 세션 모두 같은 브랜치에서 일하고, push 전에 `git fetch origin claude/focused-heisenberg-s8f00a && git merge --no-edit FETCH_HEAD`.
**구현 흐름도 = `docs/feature/WaferStack_흐름도.html`**(Camtek 스캔 폴더와 리뷰 폴더 두 갈래, 같이 정할 것 1~6, 구현 차례). 정할 것 답이 오면 흐름도와 6절을 같이 고친다.

## 1. 목적

TB500 한 장의 Layer 8개(아래 RDL4 → 위 FS UBM, `desktop_tb500.STAGES` 차례)를 쌓아,
아래 Layer 의 같은 자리(지금 기준 0.10 mm 안)에 있던 결함이 위 Layer 까지 이어지는지(화면 글 = **관통**, 소유자 12-05, 종전 이어짐) 본다.
25장 Lot 단위, KLA 와 Camtek 좌표를 같은 TB500 좌표로 바꿔 겹친다.

## 2. 시안 (`docs/design/`)

| 파일 | 내용 |
|---|---|
| `WaferStack_시안_v1.html` ~ `v4.html` | 지난 시안(쌓기, Top view, 사진, 스택 돌리기, 새 창) |
| `WaferStack_시안_v5.html` | 최신 화면. Top view 여는 움직임 1~4, Slot 칸 = C 로 결정(소유자 12-04), 자세히 보기(KLA, Camtek 제한판), 고정 |
| `WaferStack_폴더불러오기_시안.html` | 폴더 불러오기 첫 시안, 화면 구성 후보 A~E(소유자 12-04 = E 로 결정, 기록으로 남김) |
| `WaferStack_폴더불러오기_시안_v2.html` | E 를 바탕으로 한 화면에 들어오게 줄인 후보 1~4(기록) |
| `WaferStack_폴더불러오기_시안_v3.html` | v2 후보 4 바탕 + 소유자 12-04 피드백(끌어 놓기, 두 번 누르기 = 등록, 폴더 칸 격자). 기록(상태 글 '완료' 그대로) |
| `WaferStack_전체과정_시안.html` | **최신(12-05)**. 폴더 불러오기 v3 + Wafer Stack v5 를 한 흐름으로(3-7절). 처음 = 폴더 없음 → 넣기 → 맞추기, 등록 → Wafer Stack 열기 → Stack. 상태 글 '완료' → '스캔 결과' |

## 3. 폴더 불러오기와 Layer 맞추기

핵심 = 불러온 폴더(왼쪽)와 채워야 하는 TB500 Layer 8칸(오른쪽)을 한눈에 맞춰 보이는 것. 자동으로 맞추고 사람이 보고 고친다.

### 3-1. 찾는 단위(결과 폴더)

넣은 폴더 아래를 걸어 '한 번의 검사 결과' 폴더(화면 글 = 결과 폴더, 12-05 전 '묶음')를 찾는다. 처음에는 폴더 이름과 파일 이름만 본다(파일은 열지 않음).

| 종류 | 알아보는 법(앱에 있는 규칙) | 결과 폴더 |
|---|---|---|
| Camtek 스캔 결과 | Slot 폴더에 `Surface.flt`(+ `ColorImageGrabingInfo.ini`), Defect 분류 탭 `findSlots` | S/M(Lot) 폴더 하나 |
| KLA 스캔 결과 | 이름이 `.001` 로 끝나는 KLARF(`klamap.kind` = 원본) | `{Lot}@{공정번호}` 폴더 하나 |
| KLA 리뷰 | KLARF 이름 = Wafer ID, 폴더 이름 = Wafer ID(`klamap.kind` = 리뷰) | Layer 폴더 하나 |
| Camtek 리뷰 | 사진만, 이름 `TB500_…`, ` - Multi_`(`desktop_tb500.classify_image`) | Conder Scan Lot 폴더 아래 Layer 폴더 하나 |

### 3-2. Layer 근거

- 공정번호: KLA Lot 폴더 `{Lot}@{공정번호}`, Camtek Setup 폴더. AOI 6305~6317, 리뷰 6412, 6321~6327(`desktop_tb500.STAGES`, `PROC`).
- 이름 표기: Camtek Job, S/M, 리뷰 폴더 이름. RDL4, PIDS3 = PI4, PIDS5 = PI3, PIDS7 = PI2, FS UBM = FS(`stage_of`).
- Lot: KLA Lot 폴더, KLARF LotID, Camtek S/M Lot 코드, Wafer ID. 가장 많은 Lot 을 고르고 다른 Lot 은 제외.
- 판정: 확실 = 근거가 모두 같은 Layer, 확인 필요 = 근거가 서로 다름(예: Job RDL3 인데 Setup 6314 = RDL2) 또는 한 Layer 에 스캔 결과가 여럿, 못 찾음 = 근거 없음.

### 3-3. 자동 제외

다른 Lot, `★` 폴더(리뷰 대상 아님), Skip 폴더. 화면에 '제외' 로 남겨 사람이 다시 넣을 수 있게 한다(소유자 12-04: 화면 글 = '제외', '넣지 않음' 쓰지 않음).

### 3-4. 한 Layer 에 여러 개

- **묶음(소유자 12-05)** = 같은 Layer, 같은 장비의 스캔 결과 1 + 리뷰 결과 1. 화면 = 폴더 두 칸을 테두리 하나로. 좌표, 결함 = 스캔 결과, 사진, 리뷰 분류 = 리뷰 결과(같은 자리 결함에 붙임). 짝이 없으면 혼자 묶음.
  자동 = 리뷰 결과마다 Slot 이 가장 많이 겹치는 스캔 결과(같으면 나중 스캔, 스캔 하나에 리뷰 하나). 사람 = 폴더를 다른 종류 폴더 위에 끌어 놓으면 묶기, 같은 줄 빈 곳에 놓으면 풀기, 키 B = 짝 차례로 바꾸기.
- **Slot 하나 = 묶음 하나(소유자 12-05)**. 12-05 전 시안은 Slot 에 마우스를 올리면 Layer 마다 폴더가 여러 개(스캔 결과 + 리뷰 결과 둘) 빛났음 = 잘못(소유자). 이제 Layer 마다 묶음 하나만 빛남.
  같은 Slot 을 묶음 여럿이 덮으면 = '중복'(칸 주황), 자동 = 가장 나중 묶음(묶음 안 가장 나중 폴더 날짜, 소유자 12-05 '가장 나중 폴더'). 확인할 것 단추 [최신으로 지정].
  사람 = Slot 칸 누르기(키보드 = 화살표, Enter) → 그 Slot 을 덮는 묶음 목록에서 하나, [자동으로 되돌리기]. 사람이 고른 칸 = 칸 오른쪽 위 점. 묶음을 바꾸면 그 Layer 의 Slot 고르기는 처음부터.
- 재리뷰 = 다른 리뷰와 같은 규칙(재리뷰가 나중이면 그 Slot 은 재리뷰 묶음).

### 3-5. 사람이 고치기

- 첫 시안 후보 5개(A 두 칸 연결, B Layer 표, C 폴더 × Layer 행렬, D 확인할 것만 차례로, E Layer × Slot 확인표) 중 **E 로 결정**(소유자 12-04).
- 소유자 12-04: 한 화면에 들어오게(페이지 스크롤 없음), 덜 복잡하게. v2 에서 줄인 것 = 불러온 폴더 칩 줄 → [폴더 n개 ▾] 하나, 'Stack 에 쓸 것' 칸 없앰(표의 상태 열과 같음),
  규칙과 좌표 정확도 → [? 규칙] 창, 칸 상태 4가지(스캔 결과, 리뷰만, 재스캔 겹침, 없음), 상태 글 짧게(맞춤, 맞춤 24/25, 확인 필요, 리뷰만, 비어 있음), Wafer ID = 세로 머리 + 마우스 줄.
- v2 후보 4개(모두 같은 표, 폴더를 고치는 곳만 다름): 1 오른쪽 칸(고른 Layer 의 넣은 폴더, 후보), 2 줄 펼침(누른 줄 아래 폴더 카드), 3 줄에서 바로 고르기(줄 머리 폴더 칩 → Layer 메뉴, ＋ = 이 Layer 에 넣기),
  4 확인 띠(3 + 위에 확인할 것만 한 줄 카드, 단추 한 번). 정하지 않음, 제외 묶음은 모든 후보에서 아래 한 줄. 1440 × 900 에서 스크롤 없이 들어감(확인함).
- v3(소유자 12-04 피드백, v2 후보 4 바탕):
  - 옮기기 = 폴더를 끌어 Layer 줄, 아래 '정하지 않음', '제외' 칸에 놓기. 누르면 열리던 Layer 메뉴는 없앰. 마우스를 올리면 정보 창(전체 경로, 근거, 종류, Wafer 수, 날짜, 등록 상태).
  - 등록 = Layer 줄의 폴더를 두 번 누르기(다시 누르면 해제). 등록한 폴더만 Stack 에 씀. 등록 = 초록 칸 + ✓, 등록 안 됨 = 점선, 확인 필요 = 주황.
    자동 등록 = 근거가 모두 같고 스캔 중복이 없을 때. 사람이 Layer 에 끌어 놓은 폴더는 바로 등록.
  - 폴더 칸 = 같은 폭 3열 격자(폴더가 많으면 줄이 늘고 잘리지 않음), 이름은 칸 폭에 맞춰 가운데를 줄임(끝의 RE, RE2 가 남게), 전체 이름은 정보 창.
  - 확인할 것 = 근거가 다름 [추천 Layer 에 등록], 스캔 중복 [최신 스캔본으로 지정], Layer 근거 없음 = 끌어 넣기. 그 밖 단추 없음.
  - 글: 맞춤 → 완료, 리뷰만 → 리뷰 결과, 스캔 결과 둘(재스캔) → 스캔 중복.
  - 키보드(끌기 대신): 폴더에서 Enter = 등록, 해제, Delete = 제외, Alt + ↑↓ = 위, 아래 Layer.
  - 12-05 후속: 정보 창 경로 = 한 줄(길면 앞 폴더부터 …), 불러온 폴더 목록 = 누르면 탐색기로 열기(앱 = Windows 탐색기, 읽기만, 불러온 폴더 안만),
    Wafer 에 마우스 = Layer 마다 그 Wafer 에 쓰는 폴더(스캔 결과, 중복이면 가장 나중 + 리뷰 결과)만 진한 테두리, 나머지 흐리게. 아래 글 = 자료 없는 Layer 만.
  - 오른쪽 상태 열(12-05 소유자: '완료' → '스캔 결과'): 스캔 결과 = 등록한 스캔 결과가 25장 모두, 스캔 결과 n/25 = 스캔 결과가 n장만, 리뷰 결과 = 등록한 것이 리뷰 결과뿐(좌표 한계 4-2절),
    확인 필요 = 그 Layer 에 확인할 것이 남음, 비어 있음 = 폴더 없음, 등록 없음 = 폴더는 있지만 사람이 모두 등록 해제.
- 확인할 것이 남아도 열 수는 있게(한 번 더 물음).
- 제안: 사람이 고친 맞춤을 이 PC 에 기억(같은 폴더 이름이면 다음에 자동). 할지는 정할 것.

### 3-6. 읽기 전용

넣은 폴더와 장비 폴더에는 쓰지 않는다(Defect 탭, KLA Wafer Map 과 같은 읽기 전용 통로). 맞춘 뒤 고른 묶음만 읽는다.

### 3-7. 전체 과정 (`WaferStack_전체과정_시안.html`, 12-05)

- 위 과정 표시 = [1 폴더 불러오기] › [2 Wafer Stack]. 누르면 오감(2 는 Wafer Stack 열기와 같음). 2 단계 [← 폴더 고치기] = 1 로.
- 1 처음 = 폴더 없음: [📁 폴더 추가](앱 = 폴더 고르기 창, 여러 번) + 시안 예시 폴더 4개. 넣으면 읽는 중 막대(폴더 이름만 봄) → 자동으로 Layer 맞추기. 그 뒤는 v3 그대로.
- [Wafer Stack 열기]: 확인할 것이 남으면 한 번 더 물음(남은 것마다 '그대로 열면 어떻게 쓰는지': 근거가 다름 = 추천 Layer, 중복 = Slot 마다 가장 나중 묶음, 근거 없음 = 쓰지 않음)
  → [그래도 열기] → 'Wafer Stack 여는 중' 창(등록한 폴더만 차례로 읽음, [■ 멈춤], Esc) → 2 단계.
- 2 단계 Stack 자료 = 1 단계에서 정한 것 그대로: Layer, Wafer 마다 묶음 하나(스캔 결과 + 리뷰 결과 = 사진 출처). 묶음에 스캔 결과가 없으면 리뷰한 결함만(좌표 한계 4-2절).
  Wafer 가 등록한 폴더에 없으면 그 Layer = 빈 판(Stack, Top view, 오른쪽 목록 '자료 없음'). Layer 마다 장비, 종류가 달라 자세히 보기 열, 필터도 Layer 마다(KLA .001, Camtek 스캔 Surface.flt, Camtek 리뷰 = 사진 글자).
- 2 단계 Layer Stack [⧉ 새 창](12-05 소유자): 창 높이에 맞춰 잘리지 않게(창 폭 900 px 에 좁은 화면 규칙이 걸려 칸이 세로로 길어졌던 것 고침), 화면 안에 엶.
  새 창에서 결함 한 번 누르기 = 말풍선(결함에서 선을 이어 Defect 번호, Layer, 장비, 좌표, die, 크기, 분류, 관통, 사진, 폴더). 선이 뻗고 말풍선이 튀어나오는 움직임, 스택을 돌리거나 확대하면 선이 결함을 따라감.
  빈 곳, ✕, Esc = 닫기(선택 해제). 원래 창에도 같은 결함이 골라짐.
- 화면 글 '이어짐' → **'관통'**(소유자 12-05 후보 연결, 연속, 겹침, 관통 중 고름): 구분 '관통별', 범례 '아래 Layer 부터 관통', 표 열 '관통', 오른쪽 칸 '관통 결함', '가장 긴 관통', 'LAYER 별 관통 / 전체'.
- 1 단계 Layer 줄의 Slot 칸에 마우스(소유자 12-05): 그 Slot 에 쓰는 묶음은 Layer 마다 진한 테두리 그대로, 마우스를 올린 Layer 의 묶음만 초록 테두리 + 연한 초록 바탕 + 그 줄 바탕(다른 Layer 묶음은 한 단계 낮게).
- 2 단계 자세히 보기 = **새 창**(소유자 12-05 'Wafer Map 탭처럼 동일하게'): 원래 창 옆에 열고 같은 화면을 옮겨 그림(다시 읽지 않음), 원래 창에서 Wafer, Layer, 결함을 바꾸면 따라감, 1 단계로 가면 닫힘. 창이 막히면 이 화면 위에.
  - 값 범위 필터 = Wafer Map 탭 Range 와 같은 막대(양 끝 = 이 Layer 값의 가장 작은 값, 큰 값, 끌기, 막대 누르기 = 가까운 끝, ← → = 한 눈금, Home End) + 숫자 칸.
  - 구분 '관통별' = 관통한 Layer 수마다 점 색(이 Layer 만 = 회색, 2개 Layer 부터 진해짐, 소유자 12-05 'Layer 수별'), 범례 줄 누르기 = 진하게.
  - 저장(Wafer Map 탭과 같음): Defect 리스트 ☑ 열(처음 비어 있음, Space = ☑, 전체 선택, 전체 해제, 필터, 검색 밖 ☑ 는 저장 안 함) → [📊 엑셀 저장](사진이 칸 안, [원본 이미지로 저장] 끔 = 줄인 JPEG, 켬 = 사진 그대로)
    [🗂 사진 zip 저장](Layer 폴더 안 사진, 이름 겹치면 _2), [💾 저장] = 보이는 지도 PNG(범례 포함) + 보이는 Defect CSV. 열 = 리스트 열 + Lot, Wafer, Slot, Layer, 자료, TB500 좌표, 사진 파일, 관통, 폴더.
    앱 = 로컬 결과 폴더 `TB500 WaferStack\`(가칭)에만, 덮어쓰기 없음, 원본 폴더에는 쓰지 않음. 시안 = 브라우저 다운로드. Enter = 사진 새 창(시안은 열지 않음).
- Camtek 줄임말 = Cam(소유자 12-05, 종전 CT): 'Cam 스캔', 'Cam 리뷰'.
- Top view 여는 움직임: 시안은 PC 의 '애니메이션 줄이기'(Windows 애니메이션 효과 끔)가 켜져 있어도 움직임을 보여 줌(12-05 소유자 '움직임이 안 됨', 그 설정이면 시안이 움직임을 건너뛰었음). 앱은 이 설정을 따름.
- 2 단계 위 [쓴 폴더 n개 ▾] = Layer 별로 쓴 폴더와 Wafer 수, 오른쪽 칸 'Wafer 에 쓴 폴더'. 1 에서 고치면 다시 열 때 새로 읽음, 고친 것이 없으면 바로 2 로(다시 읽지 않음).

## 4. 스캔 결과 폴더와 리뷰 폴더: 좌표 정확도

### 4-1. 스캔 결과 폴더 = 정확한 좌표를 계산할 수 있음

- Camtek: `Surface.flt` 의 결함 좌표(장비가 잰 값) + ProductInfo `[ExportData]` 맵 범위 + `s_DieLocation` + Wafer2Table.
  앱의 Wafer Map 기준(v14.3.12: die X = Col − cMin, Y = rMax − Row, 원 중심 = Wafer2Table 역변환, Flat Pos 3 = Notch 아래)을 그대로 쓴다.
- KLA: KLARF 의 X, Y(또는 XREL, YREL + XINDEX, YINDEX), DiePitch, SampleCenterLocation, OrientationMarkLocation(`klamap`).
- 스캔한 결함 전부, 크기와 값(Area, INTENSITY 등)도 있음.
- 남는 차이 = 장비 사이 정렬 차(5절)와 TB500 die 배치 고정값(소유자 자료 기다림).

### 4-2. 리뷰 폴더의 한계

1. 리뷰한 결함만 있다(고른 것). 아래 Layer 에 없다고 정말 없는 것이 아닐 수 있어, 이어짐 수가 적게 나온다. 화면에 '리뷰만' Layer 를 표시한다.
2. Camtek 리뷰 = 사진 위 글자의 좌표뿐. 반올림 자리수, 글자 읽기 오류, 좌표 기준(장비 좌표인지 맵 좌표인지)이 아직 모름. 오차가 같은 자리 기준(0.10 mm)보다 클 수 있다.
3. Camtek 리뷰에는 die 배치, 맵 범위가 없다. TB500 좌표로 바꿀 때 고정값에 기댄다.
4. 크기, Area, INTENSITY, Zone 이 없다. 자세히 보기 필터는 분류, 검색만.
5. Wafer 구분 = 사진 이름이나 폴더 이름의 Wafer ID. Slot 번호가 없을 수 있다.
6. KLA 리뷰 = 리뷰 KLARF 에 좌표가 있어 좌표는 정확하다. 다만 리뷰한 결함만 담는지, 원본 결함을 모두 담는지 확인할 것.
7. 같은 Layer 에 스캔 결과가 있으면 리뷰는 사진 출처로만 쓴다.

## 5. KLA, Camtek 장비 간 좌표 편차 보정 (계획, 아직 정하지 않음)

- 왜: 장비마다 웨이퍼 중심 찾기, Notch 각도, 스테이지 기준이 달라 같은 결함도 어긋날 수 있다. 차이가 같은 자리 기준(0.10 mm)과 비슷하거나 크면 이어짐 판단이 틀린다. 얼마나 어긋나는지는 실제 자료로 잰다.
- 지금 시안: `TB500.align` = KLA, Camtek 마다 dx, dy, 회전 = 0(자리만 있음).
- 후보:
  - A. 사람이 넣는 고정값: 장비 종류 또는 호기마다 dx, dy, 회전. 설정에 둠.
  - B. 자동 추정: 이웃 Layer 를 다른 장비가 검사했을 때 이어진 결함 짝의 차이를 모아 이동(중앙값) + 회전(최소제곱, 튀는 짝 빼기). Lot 또는 Wafer 마다, 사람이 보고 적용.
  - C. die 기준: die 번호 + die 안 위치로 맞춤(두 장비 die 배치가 같다는 전제). die 안 위치 차만 남음.
  - D. A + B: 고정값 위에 Lot 마다 작은 자동 보정.
- 정할 것: 보정 단위(장비 종류, 호기, 레시피, Lot, Wafer), 모양(이동만, 이동 + 회전, 크기까지), 저장 위치(이 PC, 공유), 확인 화면(보정 전, 후 겹침과 남는 차이 분포), 리뷰 폴더 좌표(사진 글자)에도 같은 보정을 쓰는지.
- 필요한 자료: 같은 Wafer 를 KLA 와 Camtek 이 모두 스캔한 결과(이웃 Layer 또는 같은 Layer).

## 6. 소유자 답 기다리는 것

1. 전체 과정 시안 확인(12-05). (첫 시안 = E, Slot 칸 = C, v2 후보 4 바탕으로 결정됨, 12-04)
   정함(12-05): Slot 하나 = 묶음 하나(스캔 결과 + 리뷰 결과), 자동 + 사람이 바꿈, 같은 종류가 겹치면 가장 나중, Slot 칸 누르기로 고르기.
   정할 것: 확인할 것이 남은 채 열 때 '근거 없음' 폴더를 쓰지 않는 것이 맞는지. 묶음 자동 짝 규칙(Slot 가장 많이 겹침)이 실제 자료와 맞는지(예시 자료를 받은 뒤).
2. v5 Top view 움직임(1~4).
3. TB500 die 배치, Camtek 사진 글자 예시 파일(v5 '할 일' 6개).
4. 장비 간 보정 방식(5절).
5. 앱에 넣는 곳(탭).

## 7. 다른 세션에서 이어서 하기: 디자인 세션 (12-06 정리)

**지금 상태**: 시안만 있고 앱 코드는 없다. 최신 = `docs/design/WaferStack_전체과정_시안.html`(커밋 `ef93dc0` 까지 소유자 12-05 수정 반영, 소유자 확인 기다림).
`WaferStack_시안_v1~v5.html`, `WaferStack_폴더불러오기_시안*.html` = 기록(고치지 않음). 시안은 이 HTML 한 파일을 직접 고친다(예전 만들기 스크립트 없음).

**브랜치** = `claude/pensive-goodall-ppwyqw`(= `version_v14_next` + Wafer Stack 시안, 앱 코드 변경 없음). push 는 이 브랜치만, PR, `version_v14_next` 합치기는 소유자가 말할 때만.
```
git fetch origin claude/pensive-goodall-ppwyqw && git checkout -B claude/pensive-goodall-ppwyqw origin/claude/pensive-goodall-ppwyqw
```
새 세션에 다른 작업 브랜치가 정해졌으면 그 브랜치를 이 브랜치 끝에서 시작한다(시안, 이 문서, 시험이 다 있어야 함).

**시험**(고치면 같이 고침):
```
PARA_TEST_NODE_MODULES=/opt/node-tools/node_modules node tools/test_waferstack_draft.mjs
python3 tests/test_no_middle_dot.py
```
`PARA_WS_SHOTS=폴더` = 화면 사진. 1 단계는 1440 × 900, 1680 × 1000, 1920 × 1080 에서 한 화면에 들어야 함(소유자 12-04, 넘치면 글을 줄이거나 칸을 좁힘).

**시안 코드 지도**(HTML 안 `<script>` 하나, 함수 이름으로 찾기):
- 가짜 자료: `ROOTS`, `U0`(결과 폴더), `?folders=all` = 예시 폴더 4개를 넣은 채 시작. 사진 = `photo()`(가짜 그림, 300장까지 기억).
- 1 폴더 불러오기 상태: `A`(결과 폴더 → Layer), `REG`(등록), `TOUCH`, `gone`(뺀 폴더), `PAIR`(리뷰 결과 → 스캔 결과 짝, '' = 혼자), `SP`('Layer:Slot' → 사람이 고른 묶음), `cf`(키보드 칸), `hvS`, `hvK`(마우스 Slot, Layer).
- 묶음 규칙: `boxes(k)`(자동 짝 = 같은 장비, Slot 가장 많이 겹치는 스캔 결과, 사람 짝 먼저) → `info(k).cov`(Slot 마다 `cands`, `auto` = 가장 나중, `b` = 쓰는 묶음, `use` 스캔, `r` 리뷰).
  확인할 것 = `checks()`(근거가 다름, 중복 `dupOf`, 근거 없음), 화면 = `gridHtml`, `boxHtml`, `cellK`, `markUse`, `setHv`, `slotMenu`, 끌어 놓기 짝 = `pairTo`.
- 1 → 2: `openStack`(확인 창 `askOpen`, 여는 중 `readStack`), `usedUnits`, `sig()`(1 에서 바뀐 것이 없으면 다시 읽지 않음), `show(n)`.
- 2 Wafer Stack: `LOT`, `T`(Wafer 마다 `prev`, `tid`, `tracks` = 관통 계산), `Wf()`, `Fm()`, `FF()`, 자료 꼴 `FM`(K = KLA .001, CS = Camtek 스캔 결과, CR = Camtek 리뷰 결과 = 사진 글자: 열, 필터, 구분).
  Stack `paintStack`, 스택 새 창 `openPop`, `closePop`(말풍선 `coHtml`, `placeCo`), Top view 여는 움직임 `MOTIONS`, `startMotion`, 오른쪽 칸 `renderSide`.
- 자세히 보기(새 창): 상태 `DV`, 옮겨 가는 부분 `dvb`, `openDv`, `closeDv`, 그리기 `renderDvAll`, `renderDvFlt`(값 범위 막대 `rngHtml`, `rngPaint`, `rngSet`), `renderDvData`, 지도 `paintDv`,
  구분 `dvKey`, `dvCol`, `legItems`(관통별 = `tlen`, `PEN`), 저장 `renderPick`, `saveView`(💾), `saveList`(엑셀, zip), `xlsxBlob`, `zipStore`(rev6 HTML 것 복사, 외부 라이브러리 없음).
- 새 창 규칙(스택, 자세히 보기 같음): 같은 화면 부품을 새 창 body 로 옮김(다시 읽지 않음), 스타일 복사, 창마다 자기 ResizeObserver, 그 창의 화면 배율, 그 창 문서에 `onKey`, 창을 닫으면(pagehide) 부품을 원래 자리로.
  `$(id)` 는 자세히 보기 창의 요소도 찾음. 키: 자세히 보기 창 안 = `onKey` 의 `e.currentTarget===dvb.ownerDocument` 갈래. 원래 창 페이지를 닫거나 1 단계로 가면 새 창 모두 닫힘.

**일하는 방식**(소유자와 지금까지): 소유자가 번호 붙인 수정사항 → 애매한 것은 고치기 전에 묻기(소유자 '애매한 부분 있으면 질문해', 이름처럼 '먼저 정하고 한 번에'라고 하면 묻고 나서 한 번에) →
시안 고치기 → 시험, 화면 사진으로 확인 → 이 문서 3-7절(정한 것), 6절(남은 질문), `docs/AI_HANDOFF.md` 12-05 줄에 한 줄 → 커밋, push → 시안 파일을 소유자에게 보내기 → 한국어로 짧게 보고(끝에 안 한 것, 확인 못 한 것).

**지킬 것**: 보이는 글, 문서, 커밋 글에 중간점 금지(쉼표). 화면 글 = Camtek 줄임 'Cam', 결함이 위 Layer 까지 같은 자리 = **'관통'**(종전 이어짐), 찾은 폴더 단위 = '결과 폴더', 스캔 결과 + 리뷰 결과 = '묶음', 상태 글 '스캔 결과'(종전 완료).
실제 자료(폴더, 사진, 파일 이름)는 저장소에 넣지 않음. 장비, 원본 폴더는 읽기만. 프로그램 화면 글에 GitHub 글자 금지.

**남은 것**: 6절 질문 전부. 시안에서 안 한 것 = 사진 새 창(Enter, ⧉ 새 창은 안내 글만), 💾 저장 = 파일 2개라 브라우저가 '여러 파일 받기'를 한 번 물을 수 있음, 저장 폴더 이름 `TB500 WaferStack` = 가칭,
Top view 움직임이 안 된 원인 = '애니메이션 줄이기' 설정으로 추정(소유자 확인 전), 새 창과 끌어 놓기는 Chromium 에서만 확인.
7. **12-05 소유자 피드백(흐름도 v2 반영)**: KLA = 원본, 리뷰 어느 것을 올려도 동작(KLA Wafer Map 이 이미 둘 다 읽음, 코드 확인). Camtek 리뷰 = 사진 이름으로 좌표 추정 + **전문가 모드**(사람이 스캔 결과 폴더를 연결, TB500 조회로 호기 안내, 그 폴더에서 리뷰 사진과 같은 사진만 골라 정확한 자리).
   장비 편차 보정 = 소유자가 Google Drive 에 자료 폴더를 올리면 확인. 테마 = A 좌표 매칭 + 보정, B Camtek 리뷰, C 같은 결함 기준, D 폴더 맞추기와 원본/리뷰 섞어 올리기, E 결과 보기, 저장, 규모(D, E = 빠진 테마로 제안, 확인 전).
6. 흐름도 v1 의 '같이 정할 것' 1~6(12-05, v2 에서 테마 A~E 로 옮김): 리뷰 사진 좌표 출처, 리뷰 사진과 스캔 결함 짝, 리뷰 사진의 Wafer, 리뷰 Lot 과 스캔 Lot 묶기, 리뷰만 있는 Layer, 읽는 코드 자리. 1~3 은 리뷰 폴더 예시(사진 이름, 폴더 구조)가 있으면 바로 정할 수 있다.

## 8. 기능 세션 검토: 전체 과정 시안의 계산(12-05)

`WaferStack_전체과정_시안.html` 안 계산은 가짜 자료로 돌지만, 식은 실제 코드로 옮길 바탕이 된다.

| 시안 함수 | 하는 일 | 실제 코드로 옮길 때 |
|---|---|---|
| `klaToMm` | KLA X, Y(µm, 중심 기준) → mm, CoordinatesMirrored, OrientationMarkLocation 돌림 | `KlaWaferMap.tsx` fwd 와 같은 식이라 그대로. KLA 원본, 리뷰 모두 KLARF 에 머리 값이 있음 |
| `camMap`, `camToMm` | Camtek 장비 µm → 맵 기준(rev6 toMap) → 원 중심 0 | 맵 범위(cMin, rMax), 원 중심은 스캔 결과 폴더(ProductInfo, s_DieLocation, Wafer2Table)에만 있음 |
| `align` | 장비마다 dx, dy, 회전 = 0 | 장비 편차 보정 자리(5절, Drive 자료 뒤) |
| `track` | 바로 아래 Layer 와 TOL(0.10 mm) 안 가장 가까운 결함, 하나에 하나, 격자 해시 | 그대로 옮기고 시험 붙임. 아래 '빠진 것' 2, 3 |
| `layerOf`, `addRv` | Layer 마다 스캔 결과 = 결함, 리뷰 결과 = 사진을 같은 결함에 붙임 | 시안은 가짜 '같은 결함'(같은 객체)으로 붙임. 실제 짝 규칙이 필요(빠진 것 1) |

빠진 것(소유자 확인 전):
1. 리뷰 사진을 스캔 결함에 붙이는 실제 규칙이 없음(시안은 정답을 알고 붙임). 후보 = 같은 Wafer + 거리 r 안 가장 가까운 결함, 또는 사진 이름 속 Color 사진 이름(`X.Y.c.….jpg`)이나 번호.
2. Camtek 리뷰 결과만 있는 Layer: 시안은 사진 글자 좌표를 `camToMm` 으로 바꾸는데, 그 식의 맵 범위, 원 중심이 리뷰 폴더에는 없다. 같은 Lot 의 스캔 결과 폴더(전문가 모드)나 TB500 고정값이 있어야 한다.
3. `track` 은 바로 아래 Layer 만 본다. 그 Wafer 의 Layer 하나가 '자료 없음'이거나 리뷰 결과만(리뷰한 결함만) 있으면 관통이 거기서 끊긴다. 빈 Layer 를 건너뛰어 볼지 정할 것.
4. 기준 TOL 하나(0.10 mm). 좌표 출처마다(같은 장비 스캔, KLA 와 Camtek, 사진 이름 추정) 다르게 둘지 정할 것(흐름도 테마 C).

## 9. 다른 세션에서 이어서 하기: 기능 세션 (12-06 정리)

소유자 12-05: 디자인 세션(7절)과 기능 세션을 나눔. 기능 세션 = 시안의 동작을 실제 앱 코드로 옮기고 맞게 도는지 시험.

**브랜치** = `claude/focused-heisenberg-s8f00a`(기능 세션). 디자인 세션 브랜치 `claude/pensive-goodall-ppwyqw` 를 시작할 때마다 합쳐 따라간다(이 브랜치 = 디자인 브랜치 + 흐름도, 검토).
```
git fetch origin claude/focused-heisenberg-s8f00a claude/pensive-goodall-ppwyqw
git checkout -B claude/focused-heisenberg-s8f00a origin/claude/focused-heisenberg-s8f00a
git merge --no-edit origin/claude/pensive-goodall-ppwyqw     # 문서 충돌은 두 쪽 다 남김
```
디자인 세션은 이 브랜치를 합치지 않으므로, 기능 세션은 시안 HTML 을 고치지 않는다(고칠 것은 이 문서 8절, 6절에 적어 디자인 세션이 반영).
앱 코드(`frontend/src`, `param_manager`)는 기능 세션만 고친다. `version_v14_next` 합치기, 판 올림, PR = 소유자가 말할 때만.

**환경**: 클라우드 환경 'aoi' setup script = `Para/frontend` 에서 `npm ci`(새 컨테이너 첫 확인 전). 안 되어 있으면 `cd frontend && npm ci`.

**시험**(고친 뒤 늘):
```
python3 tests/test_klamap.py && python3 tests/test_camtekmap.py && python3 tests/test_tb500.py && python3 tests/test_defect_fs.py && python3 tests/test_no_middle_dot.py
PARA_TEST_NODE_MODULES=/opt/node-tools/node_modules node tools/test_waferstack_draft.mjs
cd frontend && npm run build     # 화면을 고쳤으면 dist 도 커밋
```

**읽을 것 차례**: 흐름도 `docs/feature/WaferStack_흐름도.html`(테마 A~E, 지금 앱으로 되는 것) → 이 문서 8절(시안 계산 검토, 빠진 것 1~4) → 6절 7번(소유자 12-05 피드백) → 4~5절(좌표 정확도, 장비 보정).

**정한 것(소유자 12-05)**:
- KLA = 원본, 리뷰 어느 것을 올려도 동작(앱 `klamap` 이 내용으로 알아봄, 시험 `test_klamap.py` 가 둘 다 확인).
- Camtek 리뷰 = 사진 이름으로 좌표 추정 + 전문가 모드(사람이 스캔 결과 폴더를 연결, TB500 조회 `desktop_tb500.lookup` 로 호기, Job 안내, 그 폴더에서 리뷰 사진과 같은 사진만 골라 정확한 자리).
- 장비 편차 보정 = 소유자가 Google Drive 에 자료 폴더를 올리면 확인.

**다음 할 일(차례)**:
1. 시안의 `klaToMm`, `camMap`, `camToMm`, `align`, `track` 을 화면 없이 도는 모듈로 옮기고 시험(가짜 숫자). 자리 = `frontend/src/` 새 파일 하나(제안, 확인 전), 디자인 세션 화면이 이 결과를 쓰게.
2. 실제 읽기 연결: KLA = `klamap`(엔진 IPC, KLA Wafer Map 과 같은 통로), Camtek 스캔 = `CamtekDefectClass.tsx` `findSlots`, `lightOf`, rev6 `buildScan`(defect_fs 읽기 전용 통로).
3. 결과 폴더 분류 + Layer, Lot, Wafer 맞추기(이름만, `stage_of`, `kind_of`, `klamap.kind`/`place`, `lotmodel.lot_code`) 가짜 폴더 시험.
4. Camtek 리뷰: 예시 사진 이름을 받은 뒤 기본 모드, 그다음 전문가 모드.
5. 장비 편차 보정: Drive 자료 뒤.

**기다리는 자료**: Camtek 리뷰 사진 이름 예시와 폴더 구조(파일은 필요 없음), Drive 장비 편차 자료, TB500 die 배치. 실제 자료는 저장소에 넣지 않음.

**정할 것(소유자 답 기다림)**: 8절 빠진 것 1~4(리뷰 사진과 스캔 결함 짝 규칙, Camtek 리뷰만 있는 Layer 의 좌표, 빈 Layer 를 건너뛰어 관통을 볼지, 같은 결함 기준을 좌표 출처마다 다르게 둘지), 앱에 넣는 탭.
