# Wafer Stack 계획 (TB500)

2026-12-04 시작. 이 브랜치는 시안만 있다(앱 코드 = 기능 브랜치, 합치기 계획 = 8절). 작업 브랜치 = `claude/pensive-goodall-ppwyqw`.
바탕 = `version_v14` 의 `8e199c8`(14.4.7 앞, 그때 `version_v14_next` 끝, `version_v14_next` 는 소유자가 지움) + 시안.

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
| `WaferStack_모션_쇼릴.html` | 12-06 움직임 모음(15초, 120 BPM, 소유자가 시안에 가져다 쓸 움직임을 고름). 점 > 스캔 선 8줄(`hookLine`) > 커서가 글자를 드러냄(`type`, `caretAt`) > DOT 의 O 가 웨이퍼 테두리로(`oGlyph`, `shape`) > 다이 네모가 점으로(`dies`) > 기울여 8장 떠오름, 관통 선(`cam`, `lz`, `segDraw`) > 옆으로 누워 막대(`barP`) > 칩 고르기(`chipP`, `sel`, `curAt`) > 다시 스택, 크게 돌기, 한 장으로 합침 > 밑줄 제목(`title`) > 점. 모든 모양 = `seek(t)` 하나, 소리 = `makeWav`(OfflineAudioContext). MP4 와 렌더 스크립트(Playwright 60 fps, 3 subframe tmix)는 저장소에 넣지 않음 |
| `WaferStack_전체과정_시안.html` | **최신(12-05)**. 폴더 불러오기 v3 + Wafer Stack v5 를 한 흐름으로(3-7절). 처음 = 폴더 없음 → 넣기 → 맞추기, 등록 → Wafer Stack 열기 → Stack. 상태 글 '완료' → '스캔 결과'. Top view 여는 움직임 1~10(5~9 = 모션 쇼릴에서 가져옴, 10 = 6 + 9 로 결정, 12-06) |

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
- Top view 여는 움직임 5~9(12-06 소유자 '영상에 있는 모션을 활용해서 Top view 여는 움직임 시안 5개'): 위 막대 [5]~[9], 주소 `?motion=5`~`9`. 모두 끝 그림 = Top view 와 같은 그림, 같은 자리.
  5 돌며 내려앉기(쇼릴 6~8초 떠오름 + 12~14초 돌며 내려앉음, 0.7초): 판이 살짝 떠오른 뒤 한 바퀴 돌며 날아가 정면으로, 임계 감쇠 스프링(넘치지 않음), 빠를 때 움직이는 쪽으로 흐림.
  6 테두리부터(쇼릴 4~6초, 0.76초): 날아가지 않음. Notch 에서 테두리 한 바퀴 → 가운데부터 die 가 제자리에서 커짐 → 결함 점이 가운데부터 나타남.
  7 스캔 선(쇼릴 0~2초, 0.84초): 누른 판 가운데 점 → 가로선 → Top view 위로 옮겨 가 위에서 아래로 훑음(선 위 = 새 Layer, 아래 = 지난 Layer). 선, 점 색 = 강조 초록(`--accent`).
  8 눕혔다 펴기(쇼릴 8~10초, 0.86초): 판이 옆으로 누워 막대(테두리 초록) → Top view 가운데로 옮겨 가며 길어짐 → 정면으로 펴짐.
  9 점으로 모아(쇼릴 14~15초 + 처음 점, 0.88초): 테두리가 굵어지며 오므라들어 초록 점 → 위로 굽은 길로 옮겨 감(빠를수록 길게 늘어남) → 테두리가 되어 웨이퍼로 퍼짐.
- **Top view 여는 움직임 = 10 줄였다 그리기(6 + 9)로 결정**(소유자 12-06 '6 + 9번으로, 9번이 너무 튀어 웨이퍼가 자연스럽게 축소, 축소된 원이 자연스럽게 다시 확대되어 6번으로, 색은 웨이퍼 색'). 시안 처음 = 10, 1~9 는 비교용으로 남김.
  12-06 세 번째(소유자 '구가 작아질 때 Top view 가운데까지 와서 열림, 구 만들기와 펼치기 사이 멈춤 없음, 1.5배 빠르게, 모션 티가 덜 나게 실제로 쌓인 웨이퍼처럼 간격을 벌리고 날아와 작아져 구가 되었다가 다시 커짐'): 0.7초.
  누른 판 위 Layer 들이 올라가 간격이 벌어짐(0~0.14초, `mvGap`, `yOf` 가 뺌) → 판이 옆으로 빠져나와(빈 자리) Top view 가운데로 날아가며 줄어 구(반지름 18 px, 왼쪽 위가 밝은 무늬)가 됨
  (0.07~0.42초, 기울기, 돌림도 정면으로, die 와 결함은 작아지며 옅어짐), 가장 작을 때 = Top view 가운데 도착 → 멈추지 않고 그 자리에서 커져 웨이퍼로 펴짐(0.42~0.59초)
  → 6 처럼 가운데부터 die(0.46초~), 결함 점(0.53초~, 스프링). 간격은 0.39~0.6초에 닫히며 판이 스택 자리로 돌아옴. 색 = 웨이퍼 색(흰색, 바탕, 테두리 회색)만.
  12-06 네 번째(소유자 '구가 될 때 속도가 줄어들다가 펼쳐질 때 팍 나오는 쫀득한 맛'): 옮겨 감과 줄어듦 = 같은 감속 곡선(0.07~0.41초, 갈수록 느려짐), 구 무늬는 느려지며 차츰(0.2~0.39초),
  가운데 도착 직전 구가 살짝 눌림(반지름 86 %, 0.35~0.41초) → 0.41초에 팍 튀어나와 펴짐(감쇠 스프링 `mvB`, 0.03초 만에 제 크기, 약 6 % 넘쳤다 자리잡음, 0.41~0.7초)
  → die(0.44초~), 결함 점(0.51초~).
  12-07(소유자 '방금 만든 모션을 2배 정도 빠르게'): 0.7초 → 0.35초. 단계 비율은 그대로라 위 시각은 모두 절반(구 도착 0.2초, 팍 펴짐 0.21초, 제 크기까지 0.015초).
  소유자 결정에 따라 확인 영상은 만들지 않고 HTML 만 보냄.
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
2. Top view 여는 움직임: 10(6 + 9)으로 정함(12-06, 3-7절), 0.35초(12-07).
3. TB500 die 배치, Camtek 사진 글자 예시 파일(v5 '할 일' 6개).
4. 장비 간 보정 방식(5절).
5. 앱에 넣는 곳(탭).
6. 모션 쇼릴(`WaferStack_모션_쇼릴.html`, 12-06)에서 시안에 가져올 움직임.
7. 디자인을 앱에 합치기: 8절 Q1 ~ Q6(12-09).
8. 시험용 기능(Layer 호기 연결 + 실험 기록): 9절 Q1 ~ Q6(12-09).

## 7. 다른 세션에서 이어서 하기 (12-06 정리)

**지금 상태(12-09)**: 기능 브랜치를 합침(`4788042`), 8절 1 차(`af339a6`), 2 차(3D Stack, 여는 움직임 10, Stack 새 창, 자세히 보기 새 창) 끝, 시험판 zip 2 개(8-7 진행). **다음 = 8-7 '다음'(남은 것)**.
12-06 상태: 시안만 있고 앱 코드는 없다. 최신 = `docs/design/WaferStack_전체과정_시안.html`(커밋 `ef93dc0` 까지 소유자 12-05 수정 반영, 소유자 확인 기다림).
`WaferStack_시안_v1~v5.html`, `WaferStack_폴더불러오기_시안*.html` = 기록(고치지 않음). 시안은 이 HTML 한 파일을 직접 고친다(예전 만들기 스크립트 없음).

**브랜치** = `claude/pensive-goodall-ppwyqw`. 바탕 = `version_v14` 의 `8e199c8`(지운 `version_v14_next` 의 끝) + Wafer Stack 시안, 앱 코드 변경 없음.
push 는 이 브랜치만, PR, 다른 브랜치로 합치기는 소유자가 말할 때만.
```
git fetch origin claude/pensive-goodall-ppwyqw && git checkout -B claude/pensive-goodall-ppwyqw origin/claude/pensive-goodall-ppwyqw
```
새 세션에 다른 작업 브랜치가 정해져도 이 브랜치에서 작업하고 이 브랜치에 push 한다(소유자 12-06, 기능 세션이 이 브랜치를 합침).

**12-09 바뀜(소유자 Q1)**: 기능 브랜치를 이 브랜치에 합쳤고(`4788042`), Wafer Stack 화면 파일(`frontend/src/WaferStack.tsx`, `waferstack.css`, 그리기 파일, `frontend/dist`, `tools/test_waferstack_ui.mjs`)과 엔진 저장(E3)은 이 브랜치가 고침.
기능 브랜치는 그동안 화면 파일, dist 를 고치지 않음(소유자가 기능 세션에 전함). `CLAUDE.md`, `docs/AI_HANDOFF.md` 는 그대로 고치지 않음. 아래 12-06 규칙은 그 밖에서 그대로.

**두 세션 규칙**(소유자 12-06, 기능 세션 문서 1절과 같음): 디자인 세션 = 시안만, 구현 = 기능 세션(브랜치 `claude/focused-heisenberg-s8f00a`).
- 디자인 세션이 고치는 파일 = `docs/design/WaferStack_*.html`, `tools/test_waferstack_draft.mjs`, 이 문서 셋뿐. 인수인계 = 이 7절.
  `docs/AI_HANDOFF.md`, `CLAUDE.md` 는 고치지 않는다(기능 세션이 디자인 브랜치를 합칠 때 충돌, 12-06 합치기 시험).
- 기능 브랜치는 합치지 않고 읽기만: `git fetch origin claude/focused-heisenberg-s8f00a && git show FETCH_HEAD:docs/feature/WaferStack_기능.md`.
  기능 세션이 시안에 바라는 것 = 그 문서 3절(소유자가 전함).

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
  Stack `paintStack`, 스택 새 창 `openPop`, `closePop`(말풍선 `coHtml`, `placeCo`), Top view 여는 움직임 `MOTIONS`, `startMotion`, `paintFly`(5~10 = `FLY` 의 `fly5`~`fly10`, 6 과 10 그리기 `drawBuild`(단계 시각 `B6`, `B10`), 흐림 `smear`, 곡선 `mvO` `mvI` `mvIO` `mvC` `mvS`), 오른쪽 칸 `renderSide`.
- 자세히 보기(새 창): 상태 `DV`, 옮겨 가는 부분 `dvb`, `openDv`, `closeDv`, 그리기 `renderDvAll`, `renderDvFlt`(값 범위 막대 `rngHtml`, `rngPaint`, `rngSet`), `renderDvData`, 지도 `paintDv`,
  구분 `dvKey`, `dvCol`, `legItems`(관통별 = `tlen`, `PEN`), 저장 `renderPick`, `saveView`(💾), `saveList`(엑셀, zip), `xlsxBlob`, `zipStore`(rev6 HTML 것 복사, 외부 라이브러리 없음).
- 새 창 규칙(스택, 자세히 보기 같음): 같은 화면 부품을 새 창 body 로 옮김(다시 읽지 않음), 스타일 복사, 창마다 자기 ResizeObserver, 그 창의 화면 배율, 그 창 문서에 `onKey`, 창을 닫으면(pagehide) 부품을 원래 자리로.
  `$(id)` 는 자세히 보기 창의 요소도 찾음. 키: 자세히 보기 창 안 = `onKey` 의 `e.currentTarget===dvb.ownerDocument` 갈래. 원래 창 페이지를 닫거나 1 단계로 가면 새 창 모두 닫힘.

**일하는 방식**(소유자와 지금까지): 소유자가 번호 붙인 수정사항 → 애매한 것은 고치기 전에 묻기(소유자 '애매한 부분 있으면 질문해', 이름처럼 '먼저 정하고 한 번에'라고 하면 묻고 나서 한 번에) →
시안 고치기 → 시험, 화면 사진으로 확인 → 이 문서 3-7절(정한 것), 6절(남은 질문), 7절(인수인계) → 커밋, push → 시안 파일을 소유자에게 보내기 → 한국어로 짧게 보고(끝에 안 한 것, 확인 못 한 것).

**지킬 것**: 보이는 글, 문서, 커밋 글에 중간점 금지(쉼표). 화면 글 = Camtek 줄임 'Cam', 결함이 위 Layer 까지 같은 자리 = **'관통'**(종전 이어짐), 찾은 폴더 단위 = '결과 폴더', 스캔 결과 + 리뷰 결과 = '묶음', 상태 글 '스캔 결과'(종전 완료).
실제 자료(폴더, 사진, 파일 이름)는 저장소에 넣지 않음. 장비, 원본 폴더는 읽기만. 프로그램 화면 글에 GitHub 글자 금지.

**남은 것**: 6절 질문 전부. 시안에서 안 한 것 = 사진 새 창(Enter, ⧉ 새 창은 안내 글만), 💾 저장 = 파일 2개라 브라우저가 '여러 파일 받기'를 한 번 물을 수 있음, 저장 폴더 이름 `TB500 WaferStack` = 가칭,
Top view 움직임이 안 된 원인 = '애니메이션 줄이기' 설정으로 추정(소유자 확인 전), 새 창과 끌어 놓기는 Chromium 에서만 확인.

## 8. 디자인을 앱에 합치기 계획 (12-09, 소유자 정함)

**소유자 답(12-09)**: 'Q4 만 고치고 나머지는 추천대로, 시안의 엑셀, 사진 zip 저장 기능은 있어야 해'.
→ Q1, Q2, Q3, Q5, Q6 = 추천대로. **Q4 = 엑셀 저장, 사진 zip 저장 있음**(시안 자세히 보기 그대로: 리스트 ☑ 열, [📊 엑셀 저장]([원본 이미지로 저장]), [🗂 사진 zip 저장]) + Status HTML 그대로.
1 차 = 결함 표(#11)에 ☑ 열과 두 저장 단추, 2 차 자세히 보기 새 창 = 같은 부품을 새 창으로. 💾 저장(보이는 지도 PNG + CSV)도 넣음(소유자 12-09 '그것도 넣어').
엔진 = `ws_save` 가 HTML 만 받음 → xlsx, zip 도 받게(E3, 같은 로컬 폴더 `Wafer Stack`, 덮어쓰기 없음, 조각 이어 쓰기).
12-09 기능 브랜치 `251a4b4` 를 이 브랜치에 합침(`4788042`, 이 브랜치에 계획 커밋 하나가 앞서 있어 fast-forward 대신 합치기, 충돌 없음).

소유자 12-09 '지금까지 디자인 개선한 것 현재 브랜치에서 합칠 계획, 기능 구현은 다 했어'.

**지금 사실**
- 기능 브랜치 `claude/focused-heisenberg-s8f00a`(`251a4b4`) = `version_v14`(`27e8f0a`, 14.4.7) + 이 브랜치 전부(`98520b5` 에서 합침, 이 브랜치 끝 `6d8af44` 까지) + 엔진(`param_manager/waferstack.py`, `desktop_waferstack.py`, 요청 ws_*) + 기능만 도는 화면 `frontend/src/WaferStack.tsx`(393줄, CSS 없음, 클래스 `ws-*` = 꾸밀 자리).
- 이 브랜치는 기능 브랜치보다 47 커밋 뒤, 앞선 커밋 0 → 기능 브랜치를 합치면 fast-forward, 충돌 없음.
- 기능 쪽이 디자인에 넘긴 것 = 기능 문서 4-1절(화면 부분 15개, 지킬 선택자, 시험 명령).
- 디자인 기준 시안 둘: `WaferStack_전체과정_시안.html`(이 브랜치: 1 폴더 불러오기, 2 = 3D Layer Stack + Top view + 오른쪽 칸, 자세히 보기 새 창, 여는 움직임 10)
  + `docs/feature/WaferStack_자동보정.html` 의 눌러 보는 화면(기능 쪽: 왼쪽 탭 [Layer 리스트 | Layer 매칭 리스트], Top view 지도, 판정 설정 창, 사진 매칭 창, 확인 필요 카드). 3D Stack 과 움직임은 앞 시안에만 있다.

**8-1. 브랜치(소유자 허락 뒤)**
```
git fetch origin claude/focused-heisenberg-s8f00a
git merge --ff-only origin/claude/focused-heisenberg-s8f00a   # 이 브랜치에서
git push -u origin claude/pensive-goodall-ppwyqw
```
- 두 세션 규칙 바꿈: 화면 파일(`WaferStack.tsx`, 새 `frontend/src/waferstack.css`, 새 그리기 파일, `frontend/dist`, `tools/test_waferstack_ui.mjs`) = 이 브랜치.
  기능 브랜치는 그동안 화면 파일과 dist 를 고치지 않음(dist 는 빌드마다 파일 이름이 바뀌어 두 곳에서 만들면 늘 충돌).
- 엔진에 더할 것(8-4)은 기능 세션이 하고 이 브랜치가 다시 합침. 기능 세션이 끝났으면 이 브랜치가 엔진도 고침(Q1).
- `CLAUDE.md`, `docs/AI_HANDOFF.md` 는 그대로 기능 세션 몫. `version_v14` 로 옮기기, 판 올림, 릴리스 = 소유자가 말할 때(옮길 때 `.github/workflows/build-desktop.yml`, `fire-routine.yml` 은 뺌, 기능 문서 1절).

**8-2. 먼저 정할 것(시안과 12-07 ~ 12-09 정함이 어긋나는 곳)**

| # | 어긋남 | 추천 |
|---|---|---|
| Q1 | 화면 작업 브랜치 | 이 브랜치로 fast-forward 하고 여기서 화면 작업, 기능 브랜치는 엔진만(또는 멈춤) |
| Q2 | 1 단계: 시안 = 결과 폴더 여러 개, Slot 칸 격자, 묶음(스캔 + 리뷰 짝), 끌어 놓기 / 정함 2A, 2B, 2D = Layer 마다 폴더 하나, 고른 폴더 기억 | Slot 칸 격자, 묶음, 끌어 놓기는 뺌. 시안의 겉모양(과정 표시, Layer 줄, 상태 글, ★, 읽는 중)만 |
| Q3 | 2 단계 왼쪽 칸: 전체과정 시안 = 3D Stack / 자동보정 시안 = 표 탭 | 탭 셋 [Layer Stack, Layer 리스트, Layer 매칭 리스트]. 확인 필요가 있으면 처음 = Layer 매칭 리스트, 없으면 Layer Stack. 가운데 Top view, 오른쪽 관통 사슬 |
| Q4 | 자세히 보기 새 창의 저장(엑셀, 사진 zip, 💾 PNG + CSV) / 정함 6 = Status HTML 하나, 엑셀 없음 | (추천 = 보기만, 저장은 Status HTML 하나) → **소유자: 엑셀, 사진 zip 저장 있음** |
| Q5 | 관통 기준: 시안 = TB500 mm 좌표, 0.10 mm / 정함 = 같은 Wafer, 같은 Die, Die 안 µm, 보정 뒤 50 µm | 화면 숫자, 원 크기, 글 = 엔진 값(판정 설정 3줄). 시안 계산(`track`, `klaToMm`, `camToMm`)은 옮기지 않음 |
| Q6 | 한 번에 넣을지 | 1 차 = 작업자가 쓰는 일 전부(틀, 표, Top view, 사진 매칭 창, 판정 설정 창, Status HTML), 2 차 = 3D Stack, 여는 움직임 10, Stack 새 창 말풍선, 자세히 보기 새 창. 1 차만으로도 쓸 수 있고 단계마다 시험이 됨 |

**8-3. 부분별로 옮길 것**(번호 = 기능 문서 4-1절 표)

| 차 | 화면 부분 | 옮길 디자인 | 쓸 앱 부품 |
|---|---|---|---|
| 1 | 틀, 머리(#1) | 과정 표시 [1 폴더 불러오기 › 2 Wafer Stack], 머리 줄(Lot, Device, Wafer 수, ⚙ 판정 설정, ← 폴더 고치기) | KLA, Cam Wafer Map 탭 머리 |
| 1 | 1 단계 Layer 줄(#2, #3, #4) | Layer 줄 카드, ★ 표시, 상태 글 '스캔 결과', 알림 줄 | 읽는 중 = `DefectParts` `LoadE` |
| 1 | 판정 설정(#5) | 창 + 줄마다 [?] 그림 + 바꾸면 머리 아래 알림 줄 [다시 계산] [바꾸기 취소](화면만) | `HelpQ` |
| 1 | 왼쪽 칸(#7, #8, #9) | Layer 리스트 = 카드, Layer 매칭 리스트 = 상태 색 띠 + 작업자 글 한 줄 + [?](지금 `.ws-why` 한 줄 → 그림 있는 설명) | `.subtabs`, `HelpQ` |
| 1 | Top view(#10) | Die 칸(맵 .txt) + Die 안 결함 점 + 보정 초점 원, 관통 판정 범위 원, 같은 위치 점선 원(누르면 개수), 두 Layer 겹침, 휠 확대, 범례 줄 누르기 = 진하게 | canvas(Wafer Map 탭들과 같게), 8-4 E1 필요 |
| 1 | 결함 표(#11) | Wafer Map 탭 리스트 모양, 좌표 두 장비 둘 다(찍은 장비 값 진하게, 바꾼 값 흐리게 '환산'), Cam 스캔과 Cam 리뷰 다르게, 분류 쉼표(기능 문서 3절 '시안에 바랄 것' 1 ~ 3) | KLA, Cam Wafer Map 리스트 |
| 1 | 관통 사슬(#12) | 오른쪽 칸 '관통 결함' 꼴(시안 `renderSide`), 확인 필요 고리 = 점선, 누르면 Top view 에서 그 결함 | |
| 1 | 사진 매칭 창(#13) | 모달, 사진 칸 격자, 고른 칸 강조, 추천 표시, 알림 창 셋(안 고름, 매칭 1개, 두 곳 같은 수) | 자동보정 시안 `openPick`, `cfShow`, `showTie` |
| 1 | 사진(#14) | 큰 보기 = 새 창(원래 창 옆), ↑↓ = 리스트 차례 | `KlaPhotoWin` `PopWin`, `CamtekPhotoWin` |
| 1 | Status HTML(#15) | 앱 CSS 를 통째로 넣으므로 `waferstack.css` 가 따라감. 머리, `@media print` 만 더함 | `StatusDoc` |
| 2 | 3D Layer Stack | 시안 `paintStack`, `zTarget`, `layoutStack`, 스프링 `zs`, 마우스 펼침, 관통 선 | canvas |
| 2 | Top view 여는 움직임 10 | 시안 `startMotion`, `paintFly`, `fly10`, `drawBuild`(`B10`), 곡선 `mvC`, `mvQ`, `mvB`, `mvP`, 0.35초. 앱은 '애니메이션 줄이기' 설정이면 건너뜀 | |
| 2 | Stack 새 창, 말풍선 | 시안 `openPop`, `coHtml`, `placeCo` | `CamtekWaferMap` 새 창(portal, `WinCtx`) |
| 2 | 자세히 보기 새 창 | 보기만(Q4): 값 범위 막대, 관통별 구분(`tlen`, `PEN`), 리스트 | KLA Wafer Map 값 범위 막대 |

- 그리기 코드(Stack, Top view, 움직임)는 손으로 다시 짜지 않고 시안 함수를 그대로 새 파일(예 `frontend/src/waferstackDraw.ts`, canvas 만, React 밖)로 옮기고, 가짜 자료(`LOT`, `T`) 대신 엔진 결과(`Result`, `Rows`)를 읽는 바꿈 함수 하나를 둠.
- 디자인 작업 규칙 = 기능 문서 4-1절 그대로: ws_* 요청, 판정, 화면 글, 흐름은 안 바꿈, CSS = 새 파일(토큰만), 시험이 쓰는 선택자, aria-label, 창 이름, 단추 이름은 남김.

**8-4. 엔진에 더할 것**
- E1 Die 크기(µm): Die 안 결함 점, Stack 판에 필요, 지금 결과에 없음. 출처 = Cam 스캔 ProductInfo XDieIndex, YDieIndex, KLA KLARF DiePitch, Cam 리뷰만 = 같은 Lot 다른 Layer 값 → 없으면 사진 숫자 가장 큰 값으로 어림 + 화면 '어림'.
- E2(2 차) Stack 에 쓸 결함 위치 = 맨 아래 Layer 기준 한 좌표(12-09 정함 '맨 아래 기준 + 보정 값 더하기'): 엔진 `base` 는 있음. → 12-09 화면이 셈(엔진 그대로, 8-7 2 차 줄).
- E3 저장(Q4): `ws_save` 가 xlsx, zip 도 받게(지금 = HTML 만). 엑셀, zip 만들기 = 화면(rev6 `xlsxBlob`, `zipStore`, Cam Defect 분류와 같게), 사진 원본 = `ws_photo`.
- 이미 있음: 보정 초점 `F`, `spot`, 사진 매칭 후보 거리 `cards[].cands`, 판정 거리 `res[Layer].dd`, `base`, 맵 `maps`.

**8-5. 차례**(단계마다 시험 통과 → 화면 사진 → 커밋, push → 소유자에게 화면 사진)
1. Q1 ~ Q6 답 → fast-forward → 이 문서 7절, 8절 고침.
2. `waferstack.css`(토큰만) + 틀(과정 표시, 머리, 세 칸).
3. 1 단계 Layer 줄.
4. 왼쪽 칸 탭, Layer 리스트, Layer 매칭 리스트, [?] 설명.
5. Top view(E1 뒤), 결함 표, 관통 사슬, 사진 새 창.
6. 사진 매칭 창, 판정 설정 창, 알림 줄.
7. Status HTML 인쇄 모양. 여기까지 1 차.
8. 2 차: 3D Stack, 여는 움직임 10, Stack 새 창, 자세히 보기 새 창.

시험(단계마다):
```
cd frontend && npm run build && cd ..          # dist 커밋
PARA_TEST_NODE_MODULES=/opt/node-tools/node_modules CODEX_PRIMARY_RUNTIME_PYTHON=python3 node tools/test_waferstack_ui.mjs
PARA_TEST_NODE_MODULES=/opt/node-tools/node_modules CODEX_PRIMARY_RUNTIME_PYTHON=python3 node tools/test_desktop_ui.mjs
python3 tests/test_waferstack.py
python3 tests/test_no_middle_dot.py
```
+ 화면 사진 1440 × 900, 1680 × 1000, 1920 × 1080(가짜 Lot), 시안과 나란히. `tools/test_waferstack_draft.mjs` = 시안 시험이라 그대로 둠.

**8-6. 모르는 것, 위험**
- 실제 자료로 화면 시험 안 함(가짜 Lot 만, Drive 자료는 저장소에 안 넣음). 결함 수천 개 Lot 에서 Top view, 3D Stack 속도 = 2 차 전에 큰 가짜 Lot 으로 잼.
- 두 시안이 다른 때 만들어져 같은 부분 모양이 다름(Top view: 전체과정 = canvas, 자동보정 = SVG). 앱은 canvas 하나로.
- 맨 위 탭이 Mini 에도 있어(1A) Mini 화면도 같이 바뀜.

**8-7. 진행**
- 12-09 차례 2, 3, 4, 6 틀: `frontend/src/waferstack.css`(토큰만, 관통 = `--orange-500`, 확인 필요 = `--amber-500` 빗금) + `WaferStack.tsx` 다시 짬.
  머리 = 과정 [1 폴더 불러오기 › 2 Wafer Stack], Lot, Wafer 수, 확인 필요 n개, 관통 판정 범위 배지, [⚙ 판정 설정] [Status 저장] [← 폴더 고치기].
  1 단계 = Lot 줄 + Layer 마다 한 줄(위 = 위 Layer, 폴더 고르기, [다른 폴더…], 1차/재스캔 표, 읽은 자료) + [Wafer Stack 열기 →](1 에서 고친 것이 없으면 다시 읽지 않음) + 읽는 중 줄 [■ 멈춤].
  2 단계 = 확인 필요 카드 줄(작업자 글 + [사진 매칭 (n)] + [?] 이유 = 카드 안 한 줄) + 세 칸(왼쪽 탭 [Layer 리스트 | Layer 매칭 리스트], 가운데 Top view, 오른쪽 사진 리스트 + 거르기 칩) + 관통 사슬 + Layer 리스트 탭이면 그 Layer 결함 표.
  판정 설정 = 모달 창(3줄 + 안에서 고정 값 글, [기본 값으로] [취소] [저장]) → 머리 아래 알림 줄 [다시 계산] [바꾸기 취소]. 사진 매칭 창 = 모달(`showModal`).
  시험 `tools/test_waferstack_ui.mjs` 새 화면에 맞춤(+ `PARA_WS_SHOTS=폴더` = 단계마다 화면 사진).
- 12-09 E1 Die 크기: 엔진 `read_layer` 의 `pitch`(Cam 스캔 = ProductInfo XDieIndex, YDieIndex, KLA = KLARF DiePitch, Cam 리뷰 = 없음) → 결과 `layers[].pitch`, `pitchHow`(장비 값 | 다른 Layer | 어림 = Die 안 좌표 가장 큰 값). Top view = Die 칸 비율 + Die 안 결함 점(SVG, 관통 = 주황, 확인 필요 = 호박 고리, 처음 = 회색), 아래 줄 'Die 크기 … µm (어림)'.
- 12-09 1 차 나머지(소유자 '그것도 넣어 다 되면 시험판 .zip'):
  E3 엔진 `ws_save` = kind html, xlsx, zip, png, csv(파일 머리 검사, base64 조각 이어 쓰기, 덮어쓰기 없음 `_2`), 결과에 `k2c`(KLA → Cam 바꿈 값, 화면 '환산').
  결함 표 = ☑ 열(Layer 와 결함 번호, Lot 을 새로 읽으면 비움) + [보이는 것 모두 ☑] [☑ 해제] + 오른쪽 [☑ 전체 n개] [원본 이미지로 저장] [📊 엑셀 저장] [🗂 사진 zip 저장].
  엑셀 = rev6 `xlsxBlob`(열 = CSV 15열 + 원래 값 + 사진 칸 안, 원본 = 파일 바이트 그대로 `origPic`), zip = Layer 폴더마다 사진 + `목록.csv`. 이름 = `{Lot}_WaferStack_목록|사진_{시각}`.
  좌표 두 장비 = 찍은 장비 값 진하게, 바꾼 값 흐리게 + '환산'. 줄 누르기, 사진 리스트 줄 = 사진 새 창(`KlaPhotoWin` `PopWin` + `PhotoView`, 창 이름 `ws_photo`, ↑↓ = 리스트 차례, 사진 없는 줄 = 이유).
  Top view = SVG: 휠 확대(커서 자리, 400 배까지), 끌어 옮기기, '⤢ 전체 보기', 관통 판정 범위 원(아래 결함 + 보정, 화면에서 4 px 넘을 때만), 같은 Die 판정 범위 안 결함 2개 이상 = 점선 원 + 개수(누르면 그 Die), 고른 결함 = 초록 테두리.
  💾 저장 = 보이는 Top view PNG(1100 px, 제목 + 범례, 고른 표시 뺌) + 사진 리스트에 보이는 결함 CSV(같은 이름 `{Lot}_{Layer}_{Wafer}_TopView`). 관통 사슬 줄 누르기 = 그 Top view, 그 Wafer, 그 Die.
  Status HTML 인쇄 = A4 PDF 로 봄: 사슬 사진 겹침(사진 줄 글 줄바꿈), 넓은 결함 표(인쇄 글 10 px, 사진 이름 칸 최소 폭, '환산' 다음 줄) 고침. 결함 표 머리 글은 줄바꿈 안 함.
  시험 = `tools/test_waferstack_ui.mjs` 에 사진 새 창, 💾, ☑ 엑셀 두 번(원본 끔, 켬, 사진 칸 2개씩), zip 더함, 가짜 사진 = `tests/colorgray_fixture.py` 의 진짜 작은 JPEG. `PARA_WS_SHOTS` 면 저장한 PNG 도 `8_topview_saved.png` 로.
- 12-09 시험판 zip = Actions v14 워크플로를 이 브랜치에서 손으로 돌림(Windows, PSF 서명 확인, Defender 검사, 이름 '디자인시험판_월일', 릴리스 없음).
- 12-09 2 차(소유자 '2차도 일단 구현해서 시험판 .zip'):
  E2 = 화면이 셈: Stack 자리 = 맨 아래 Layer 기준 = Die 번호 × Die 크기 + Die 안 좌표 − 보정 값(`base`), Die 안 y 는 Die 위에서 아래라 뒤집음. Die 크기 = 처음 아는 Layer 의 `pitch`, 없으면 1000 µm 에 Die 가운데. 판 가운데 = 모든 Die 를 감싼 사각형 가운데.
  왼쪽 탭 [Layer Stack | Layer 리스트 | Layer 매칭 리스트], 처음 = 확인 필요가 있으면 Layer 매칭 리스트, 없으면 Layer Stack(Q3). 새 파일 `frontend/src/WaferStackStack.tsx` = 시안 `paintStack` 옮김
  (판 그림, 스프링, 마우스 올리면 펼침, 끌기 = 돌리기, Shift 또는 오른쪽 끌기 = 옮기기, 휠 확대, 두 번 = 고정, 결함 누르기 = 고름, 판 누르기 = 그 Layer Top view, 키 ↑↓ Layer, ←→ Wafer, Esc, 판 옆 글 = 관통 / 결함, 맨 아래 = 결함 수).
  여는 움직임 10(`Fly`): 누른 판이 Stack 에서 빠져 공처럼 줄었다가 Top view 자리에서 Die, 점이 차례로 퍼짐(350 ms, 시안 곡선 그대로), 움직이는 동안 Top view 숨김, '동작 줄이기' 설정이면 움직임 없이 바로.
  Stack [⧉ 새 창](`PopWin` 이름 `ws_stack`, 원래 자리 = 'Layer Stack 이 새 창에 있습니다' + [⧉ 원래 창으로]) = 고른 결함 말풍선(사진, 좌표, Die, 분류, 판정, 관통 사슬).
  🔍 자세히 보기 새 창(`ws_detail`, Top view 머리 단추): Layer 탭(원래 창도 같이 바뀜), Wafer ‹ ›, 지도 canvas(구분 [관통별 | 분류별 | 판정별], 범례 누르기 = 진하게, 휠 1 ~ 40 배, 끌기, 누르기 = 고름),
  찾기 + 필터(값 범위 막대 Die 안 x, y, 보정 뒤 거리 + 칩 사진, 판정, 분류), 리스트(1500 줄까지, ☑ = 원래 창 결함 표와 같은 저장 목록), 정보 칸(사진, 값, [⧉ 사진 새 창]),
  저장 줄(☑ 전체, 원본 이미지로 저장, 📊 엑셀, 🗂 zip, 💾 = 보이는 지도 PNG + 보이는 결함 CSV `{Lot}_{Layer}_{Wafer}_자세히`), 키 ↑↓ Enter Space Esc. 창이 1200 px 보다 좁으면 두 칸 + 아래 정보 칸.
  시험 = `tools/test_waferstack_ui.mjs` ④-1(Stack 탭, 화면 밖 단추 'PIDS3 Top view' = 움직임 그림이 생겼다 사라짐, Stack 새 창 말풍선, 자세히 보기 탭 바꾸기, 구분, 찾기, ↓, ☑ 같이, 💾 파일 2 개), 새 창 사진은 CDP 로 찍음(`4c_stackpop`, `4d_detail`).
  큰 가짜 Lot(5 Layer, Wafer 3, Layer 마다 결함 60 + 55% 관통)으로 화면 확인(Stack 열기 약 0.3 초).
- 12-09 2 차 시험판 zip = 1 차와 같은 방법.
- 다음: 남은 것 = 보정 초점 원(차이 공간 그림), Top view 범례 누르기 = 진하게, 맨 아래 Layer 를 누르면 그 위 짝의 Top view(1 차 Layer 리스트와 같음, 맨 아래만의 Top view 는 없음),
  결함 수천 개 Lot 속도(Stack canvas, Top view SVG), 실제 자료 확인, 새 창은 Chromium 에서만 확인.

## 9. 시험용 기능: Layer 호기 연결 + 실험 기록 (12-09 소유자, 계획, 배포 때 뺌)

소유자: "여러 Lot 으로 실험. Layer 마다 어떤 호기에서 스캔했는지 기존 자재 찾기로 찾아 연결, 호기별 또는 Wafer 별로 다른 특성이 없는지 기록 저장(자동 보정 초점 기록 포함). 나중에 배포할 때는 제거."

**9-1. 지금 있는 것**
- 엔진 판정은 Layer 매칭을 Wafer 마다 장비 짝으로 나눠 보정 초점을 하나씩 셈(12-09 '같은 호기 = 보정 초점 하나'). 그런데 장비 이름이 KLA = KLARF 의 호기(InspectionStationID), Cam = 늘 'Cam'(리뷰 사진 이름에 호기 없음) → **Camtek 은 호기를 모름**.
- TB500 Review 조회(`desktop_tb500.py`)가 Lot 마다 Layer(Wafer Stack 과 같은 `STAGES` 이름)별 스캔 후보를 줌: Camtek = Batch Report 캐시(S/M Lot 코드 + Job 의 Layer 표기, 호기, 시각, Job, Wafer 마다 Pass 여부 `detail().cells`), KLA = KLA 색인(Lot@공정번호, 호기, 슬롯 폴더).
  캐시만 읽음(장비 접근 없음), 캐시 받기 = `tb500_cache_update`(OneDrive 에서 최신 캐시).

**9-2. 만들 것**
- 새 파일만: 엔진 `param_manager/desktop_waferstack_lab.py`(요청 `wsx_*`), 화면 `frontend/src/WaferStackLab.tsx`, 시험 `tests/test_waferstack_lab.py`. 기존 파일에는 부르는 줄만.
- A 호기 연결 `wsx_find`: 열린 Lot 폴더 이름 → Lot 이름(앞 번호, 뒤 '(S/M)' 뗌, 사람이 고칠 수 있음) + S/M → Lot 코드 → TB500 의 `_camtek_index`, `_kla_index`, `STAGES` 규칙 그대로 Layer 마다 후보(호기, 시각, Job).
  Wafer 마다: Camtek = Batch Report 칸의 Wafer ID(없으면 슬롯)를 Wafer Stack 의 Wafer 와 맞추고 Pass 한 가장 나중 스캔의 호기, KLA = KLARF 호기(이미 있음) + 색인 대조.
  화면 = Layer x 호기 표(기본 = 자동, 후보 목록에서 바꿈), 한 Layer 의 Wafer 가 호기 여럿에 나뉘면 Wafer 별 칸. 연결은 이 PC 에 Lot 마다 기억.
- B 실험 기록(자동 숫자, 판정은 바꾸지 않음): Layer 매칭마다
  ① 지금 판정 = 상태, 보정 값, 보정 초점(가운데 x, y, 모인 결함 자리, Wafer 수, 결함 수, 자동 보정 기준을 넘었는지),
  ② 호기 짝별 보정 초점 = 연결한 호기로 Wafer 를 나눠 같은 계산(`focus`),
  ③ Wafer 별 보정 초점 = 그 Wafer 매칭만, Lot 초점과 떨어진 거리, 관통, 확인 필요, 관통 아님 수.
  + 사람 메모(Lot, Layer, 호기 칸).
- 저장(로컬 `Wafer Stack 실험\`, OneDrive 아님): Lot 마다 JSON 한 개(같은 Lot 을 다시 저장 = 시각 붙은 새 판, 덮어쓰기 없음) + 모은 엑셀 `실험기록_누적.xlsx`
  (시트 = Lot 요약, Layer 호기, 보정 초점 호기 짝, 보정 초점 Wafer, 메모). 엑셀은 저장할 때마다 JSON 전부로 다시 만듦 → 여러 Lot 을 엑셀에서 호기별로 거르고 비교.

**9-3. 배포 때 빼기**
- 보이는 조건 = 시험판(`desktop_config.build_label()` 있음)일 때만. 정식 판 zip 에서는 단추가 없고 엔진도 `wsx_*` 를 거부 → 빼는 것을 잊어도 안 보임.
- 빼는 법 = 위 세 파일 지우기 + `desktop_ipc.py` 의 `wsx_` 줄 + `WaferStack.tsx` 의 단추 한 줄 + 화면 시험 한 절(만들 때 이 줄에 정확한 위치를 적음).

**9-4. 시험**: `tests/test_waferstack_lab.py`(가짜 캐시 + 가짜 Lot: 호기 찾기, Wafer 맞춤, 호기 짝 초점, Wafer 초점, JSON, 엑셀, 정식 판 거부) + `tools/test_waferstack_ui.mjs` 한 절.

**9-5. 정할 것(소유자)**
- Q1 보이는 조건: 시험판만(추천) / 개발자 기능을 켤 때만 / 둘 다.
- Q2 호기 찾기: TB500 Review 조회와 같은 캐시만(추천, 장비 접근 없음, 빠름) / 캐시에 없으면 장비 폴더도 봄(Batch Report 찾기, KLA 자재 찾기처럼, 느림).
- Q3 판정: 기록 숫자만(추천) / 연결한 Camtek 호기로 판정도 나눔(12-09 '호기 짝마다 보정 초점'을 실제로 적용, 확인 필요가 늘 수 있음).
- Q4 저장 꼴: JSON + 누적 엑셀(추천) / + Lot 마다 HTML.
- Q5 자리: 2 단계 머리 [🧪 실험] 단추 → 새 창(추천, 자세히 보기와 같은 방식) / 왼쪽 탭 하나 더.
- Q6 Wafer 별로 더 볼 것: 보정 초점 차이 + 관통 수만(추천) / + 결함 수, 분류 비율, 맵 다름.
- 실제 자료로 확인할 것: Lot 폴더 이름 → Lot 이름 규칙, Camtek Batch Report 의 Wafer ID 와 리뷰 폴더 Wafer 이름이 같은지.
