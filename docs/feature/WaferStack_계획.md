# Wafer Stack 계획 (TB500)

2026-12-04 시작. 시안만 있고 앱 코드는 아직 없다. 작업 브랜치 = `claude/pensive-goodall-ppwyqw`(version_v14_next + 시안).

## 1. 목적

TB500 한 장의 Layer 8개(아래 RDL4 → 위 FS UBM, `desktop_tb500.STAGES` 차례)를 쌓아,
아래 Layer 의 같은 자리(지금 기준 0.10 mm 안)에 있던 결함이 위 Layer 까지 이어지는지 본다.
25장 Lot 단위, KLA 와 Camtek 좌표를 같은 TB500 좌표로 바꿔 겹친다.

## 2. 시안 (`docs/design/`)

| 파일 | 내용 |
|---|---|
| `WaferStack_시안_v1.html` ~ `v4.html` | 지난 시안(쌓기, Top view, 사진, 스택 돌리기, 새 창) |
| `WaferStack_시안_v5.html` | 최신 화면. Top view 여는 움직임 1~4, Slot 칸 A~C 후보, 자세히 보기(KLA, Camtek 제한판), 고정 |
| `WaferStack_폴더불러오기_시안.html` | 폴더 불러오기와 Layer 맞추기, 화면 구성 후보 A~E |

## 3. 폴더 불러오기와 Layer 맞추기

핵심 = 불러온 폴더(왼쪽)와 채워야 하는 TB500 Layer 8칸(오른쪽)을 한눈에 맞춰 보이는 것. 자동으로 맞추고 사람이 보고 고친다.

### 3-1. 찾는 단위(묶음)

넣은 폴더 아래를 걸어 '한 번의 검사 결과' 묶음을 찾는다. 처음에는 폴더 이름과 파일 이름만 본다(파일은 열지 않음).

| 종류 | 알아보는 법(앱에 있는 규칙) | 묶음 |
|---|---|---|
| Camtek 스캔 결과 | Slot 폴더에 `Surface.flt`(+ `ColorImageGrabingInfo.ini`), Defect 분류 탭 `findSlots` | S/M(Lot) 폴더 하나 |
| KLA 스캔 결과 | 이름이 `.001` 로 끝나는 KLARF(`klamap.kind` = 원본) | `{Lot}@{공정번호}` 폴더 하나 |
| KLA 리뷰 | KLARF 이름 = Wafer ID, 폴더 이름 = Wafer ID(`klamap.kind` = 리뷰) | Layer 폴더 하나 |
| Camtek 리뷰 | 사진만, 이름 `TB500_…`, ` - Multi_`(`desktop_tb500.classify_image`) | Conder Scan Lot 폴더 아래 Layer 폴더 하나 |

### 3-2. Layer 근거

- 공정번호: KLA Lot 폴더 `{Lot}@{공정번호}`, Camtek Setup 폴더. AOI 6305~6317, 리뷰 6412, 6321~6327(`desktop_tb500.STAGES`, `PROC`).
- 이름 표기: Camtek Job, S/M, 리뷰 폴더 이름. RDL4, PIDS3 = PI4, PIDS5 = PI3, PIDS7 = PI2, FS UBM = FS(`stage_of`).
- Lot: KLA Lot 폴더, KLARF LotID, Camtek S/M Lot 코드, Wafer ID. 가장 많은 Lot 을 고르고 다른 Lot 은 넣지 않음.
- 판정: 확실 = 근거가 모두 같은 Layer, 확인 필요 = 근거가 서로 다름(예: Job RDL3 인데 Setup 6314 = RDL2) 또는 한 Layer 에 스캔 결과가 여럿, 못 찾음 = 근거 없음.

### 3-3. 자동으로 넣지 않음

다른 Lot, `★` 폴더(리뷰 대상 아님), Skip 폴더. 화면에 '넣지 않음' 으로 남겨 사람이 다시 넣을 수 있게 한다.

### 3-4. 한 Layer 에 여러 개

- 스캔 결과 + 리뷰 = 좌표는 스캔 결과, 사진은 리뷰(같은 자리 결함에 붙임).
- 스캔 결과가 둘(재스캔, S/M 꼬리 RE 등) = 기본 'Wafer 마다 나중 스캔', 사람이 '이것만' 으로 바꿀 수 있음. 늘 확인 필요로 묻는다.
- 재리뷰 폴더 = 사진 출처. 재리뷰와 기본 리뷰가 같이 있을 때 무엇을 쓸지는 정할 것.

### 3-5. 사람이 고치기

- 시안 후보 5개: A 두 칸 연결(선), B Layer 표, C 폴더 × Layer 행렬, D 확인할 것만 차례로, E Layer × Slot 확인표. 소유자가 고름(섞을 수도 있음).
- 확인할 것이 남아도 열 수는 있게(한 번 더 물음).
- 제안: 사람이 고친 맞춤을 이 PC 에 기억(같은 폴더 이름이면 다음에 자동). 할지는 정할 것.

### 3-6. 읽기 전용

넣은 폴더와 장비 폴더에는 쓰지 않는다(Defect 탭, KLA Wafer Map 과 같은 읽기 전용 통로). 맞춘 뒤 고른 묶음만 읽는다.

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

1. 폴더 불러오기 화면 후보(A~E).
2. v5 Top view 움직임(1~4), Slot 칸(A~C).
3. TB500 die 배치, Camtek 사진 글자 예시 파일(v5 '할 일' 6개).
4. 장비 간 보정 방식(5절).
5. 앱에 넣는 곳(탭).
