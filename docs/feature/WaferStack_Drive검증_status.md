# Wafer Stack 실제 자료(구글 드라이브) 점검 기록

- 날짜 = 2026-12-17(셋째, 세션 브랜치 `ccr-d22a07c3-a3uugt`, 바탕 = `c86cb2c` Phase 2 마무리).
- 목적 = Phase 3 (화면) 전에 Phase 1, 2 엔진이 실제 자료에서 도는지 중간 점검(소유자 12-17 "Drive 점검 먼저 하고 Phase 3 진행해, 다른 AI 한테도 검증하게 할꺼니까 현실적으로 반영된 status 상세하게").
- 이 글에는 실제 Lot, Wafer, S/M, 고객 ID, DeviceID, 호기 이름, Drive 파일 ID 를 적지 않는다(숫자만). 실제 파일은 세션 임시 폴더에만 두었고 저장소에 넣지 않았다.

## 1. 한 줄 요약

- Drive 는 **읽기만**, **좁은 부분만** 현실적으로 쓸 수 있다(Lot 하나의 Layer 2개 + 다른 Lot 의 Camtek 스캔 Slot 하나).
- 그 범위에서 Phase 1, 2 엔진(`survey`, `read_layer`, `merge_ocr_wafers`, `analyze`, `inspect_scan_folder` 세 갈래)은 오류 없이 돌았고, 숫자가 자료(CSV, KLARF, 맵)와 맞았다.
- 고치지 않고 보고만 하는 발견 5개(4절). 그중 (e)는 TB500 이 아닌 디바이스에서 판정에 영향이 갈 수 있다(107.9 µm), 12-18 둘째에 화면 경고(디바이스 설정 필요)를 넣었다.
- 확인하지 못한 것이 많다(5절). 특히 사진 바이트, 화면(UI), Lot 전체, OCR 통합, `skip_map_only` 건너뛰기는 실제 자료로 확인되지 않았다.

## 2. Drive 접근: 쓴 방법과 실제 한계

| 항목 | 실제 |
|---|---|
| 통로 | 이 세션의 Google Drive MCP 도구(`search_files`, `download_file_content`, `get_file_metadata`) 뿐. 컨테이너에 gcloud 계정 없음(`gcloud auth list` = 계정 없음), rclone 없음. 6절 지침의 `gdrive readonly` 같은 다른 통로는 없었다. |
| 쓰기 | 없음. 모든 파일 `canEdit` false, 이 점검은 나열과 받기만 했다(원본 그대로). |
| 받은 파일 위치 | 세션 도구 결과 폴더(저장소 밖)에 바이트 그대로 저장, 대화에는 안 들어옴. **예외 = 사진(jpg)**: 받으면 그림이 대화에 들어와 비용이 큼 → 사진은 1장만 받았다. |
| 나열 수 | 앞선 나열은 `pageSize` 100 이어도 한 번에 5개씩만 왔다. 이번 회에는 `pageSize` 10 에 10개가 왔다. 한 번에 몇 개가 오는지 일정하지 않다. |
| 나열 비용 | 결과가 파일마다 메타데이터 JSON 이라 5개 = 약 3천 토큰. Layer 하나(파일 수백 개)를 다 나열하면 수십 번 호출이 필요. |
| 페이지 중복 | `'<폴더>' in ancestors` 를 정렬 없이 넘기면 다음 페이지에 앞 페이지 것이 섞여 옴(한 번 5개 중 3개 중복). `parentId = '<폴더>'` + `orderBy: modifiedTime` 은 중복 없었다. |
| 잘 된 거르기 | `not title contains '.pass'`, `mimeType = 'application/octet-stream'`(KLARF, ini), `not mimeType contains 'image/'`, 이름 `=`/`contains` 여러 개 OR. |
| 결론 | Lot 전체(모든 Layer, 모든 사진)를 다시 만드는 것은 비현실적. 맵, KLARF, CSV 같은 작은 글 파일 + 사진 이름은 가능. |

Drive 자료 자리(폴더 이름만): `프로젝트 > wafer stack 프로젝트 > camtek 맵 자료 > (Lot 폴더) > (Layer 폴더들)`, 같은 단계에 `KLA defect 맵 자료`, `KLA & Camtek 좌표 보정`.
Lot 폴더 안 Layer 폴더 = 12개(재리뷰 폴더, ★ SPLIT 폴더, Map 변환, BUMP DATA 포함).

## 3. 쓴 자료(익명)와 실제인 것, 자리 채움인 것

| 이름(이 글) | 실제 자리 | 받은 것 | 자리 채움(실제 바이트 아님) |
|---|---|---|---|
| Lot A, 아래 Layer = RDL4 재리뷰(KLA 리뷰) | Lot A 의 RDL4 재리뷰 폴더 | KLARF 25개(Wafer 폴더마다 1개, ★ SPLIT 아래 1개), 맵 `.txt` 25개(Layer 맨 위 24 + ★ SPLIT 1), Lot CSV 1개 = **51개 실제 바이트** | 사진 69개 = 빈 파일(이름 = 각 KLARF 의 `TiffFileName` 그대로), `.pass` 25개 = 빈 파일(엔진은 이름만 봄, 실제는 24 바이트) |
| Lot A, 위 Layer = FS UBM(Camtek 리뷰) | Lot A 의 FS UBM 폴더 | 맵 `.txt` 25개, Lot CSV, `.lot` 1개, 사진 1장 = **28개 실제 바이트** | 사진 12개 = 받은 1장의 복사(이름만 실제 이름, 나열로 얻음) |
| Slot X(Camtek 스캔) | 다른 Lot 의 Camtek 스캔 Slot 하나(이름으로 찾음) | `ProductInfo.ini`, `Wafer2Table.ini`, `s_DieLocation.dat`, `s_DieLocation.dat.md` = **4개 실제 바이트** | 없음. 폴더 이름은 임시 폴더에서 `LotX/SlotA` 로 바꿈(DieLut.dat 은 그 Slot 에 없었음) |

자리 채움이 맞는지 확인한 것: RDL4 재리뷰 Wafer 폴더 하나를 Drive 에서 나열해 실제 사진 이름 3개 = 그 KLARF 의 사진 이름 3개(같음). 나머지 24개 폴더는 KLARF 이름을 믿었다(나열 안 함).

## 4. 결과(숫자만)

다시 돌리는 법 = 6절. 엔진 = 이 브랜치 `c86cb2c` 그대로(고친 것 없음).

### 4-1. Layer 마다

| | RDL4 재리뷰(KLA 리뷰) | FS UBM(Camtek 리뷰, 반전) |
|---|---|---|
| `survey` | eq KLA, sk review, Wafer 25, Slot 있는 Wafer 25 | eq Camtek, sk review, Wafer 25, Slot 0 |
| `read_layer` kind | kla | cam_rev |
| 맵 | 25 | 25 |
| `y100`(wafer map만 존재) | 5 | 18 = Lot CSV 의 YLD 100% Wafer 수 18(같음) |
| 결함(사진 있음) | 69, Wafer 20개 | 13, Wafer 7개 |
| 사진 없어 뺀 결함 | 0 (사진 자리 채움 전 = 69 모두) | 0 |
| 맵의 불량 Bin Die | 46, 모두 사진 있는 Die 와 같은 자리(46 / 46) | 11, 모두 사진 있는 Die(11 / 11, 반전 뒤 엔진 기준) |
| 남은 `bad_bins`(사진 없는 불량 Bin) | 0 | 0 |
| pitch | KLARF 37247.898 x 44905.301 µm | 없음(리뷰), 맵 XDIES, YDIES = 37140 x 44790 |
| 호기(`stations`) | 2대(Wafer 3개, 22개) | 없음 |
| 맵 머리 | FNLOC 180, XDIES, YDIES 비어 있음 | FNLOC 180, XDIES 37.14, YDIES 44.79 |
| 읽는 시간 | 0.008 초 | 0.001 초 |

### 4-2. 두 Layer 함께(앱 읽기 차례: 반전 아닌 Layer 먼저, 반전 Layer 의 `pitch_fallback` = 앞 Layer pitch)

- `merge_ocr_wafers` = 통합 0(이 Lot 에는 OCR 별칭 없음). 두 Layer 모두 있는 Wafer 25, 한쪽만 0.
- `analyze` = 짝 2개(아래 Layer 호기 2대로 나뉨): Wafer 3개 짝 = 위 결함 4개 모두 '관통 없음', Wafer 22개 짝 = 위 결함 9개 모두 '관통 없음'. 상태 `none`(보정 필요 없음), 수동 보정, 관통 판정 확인 필요 0.
- `skip_map_only` True 와 False 결과 같음(두 Layer 모두 결함이 있어 건너뛸 Layer 없음, 곧 이 기능은 실제 자료로 확인 안 됨).

### 4-3. `inspect_scan_folder`(Wafer Map 환경 설정창이 쓸 분석) 세 갈래

| 폴더 | eq, kind | Slot 수 | pitch (µm) | 맵 범위 | Die | klaToCam | 경고 |
|---|---|---|---|---|---|---|---|
| RDL4 재리뷰(KLARF) | KLA, scan | 25 | 37247.898 x 44905.301 | c 2..8, r 1..6 | 30 | 86.5, 44815.0(TB500) | 0 |
| FS UBM(리뷰 `.txt`) | CAMTEK, review | 24 | 37140 x 44790 | c 0..6, r 0..5 | 30 | 0.0, 44790.0 | 1 |
| Slot X(Camtek 스캔) | CAMTEK, scan | 1 | 37247.9 x 44905.3 | c 2..8, r 1..6 | 30 | 0.0, 44905.3 | 1(ProductInfo 에 ExportData 없음 → DieLocation 범위로 복원) |

내장 TB500 프로파일 = 37247.3 x 44903.2, klaToCam 86.5, 44815.0. 실제 KLARF, 스캔과 차이 = 0.6 µm, 2.1 µm(Die 하나 기준, 판정 범위 50 µm 보다 훨씬 작음).

## 5. 발견(고치지 않음, 소유자 결정 또는 다음 Phase 에서)

- (a) 리뷰 `.txt` 분석의 pitch = 맵 XDIES, YDIES = **Die 크기**(37.14 x 44.79 mm)이지 pitch 가 아님. 실제 pitch 보다 107.9 µm, 115.3 µm 작다(0.29 %, 0.26 %). 리뷰 폴더로 프로파일을 저장하면 이 값이 들어간다.
- (b) 리뷰 `.txt` 분석은 TB500 이어도 klaToCam 을 0, pitchY 로 둔다(KLARF, 스캔 갈래는 TB500 이면 86.5, 44815.0). `_normalize_profile` 은 값이 이미 있으면 그대로 저장한다.
- (c) (a), (b) 와 이어짐: 프로파일 저장 이름이 `TB500` 이면 로컬 프로파일이 내장 TB500 을 덮는다(`list_profiles` = 로컬이 내장보다 먼저). 곧 리뷰 폴더를 분석해 `TB500` 으로 저장하면 TB500 Lot 전부가 pitch 37140, klaToCam 0, 44790 으로 바뀐다. Phase 3 설정창에서 막거나 알릴지 정할 것. → 12-18 고침(소유자 "저장은 처음 한 번만, 다시 저장하면 덮어쓰기"): 같은 이름(내장 TB500 포함)은 설정창에서 [덮어쓰기] 를 눌러야 바뀜(`ProfileStore.save_profile(overwrite=)`, `ws_dev_save` `overwrite`).
- (d) 리뷰 `.txt` 의 Slot 수 = 폴더 나열 차례에 따라 다름(맨 위 맵을 읽고 첫 하위 폴더 하나만 더 봄 → ★ SPLIT 안 맵이 빠질 수 있음, 이번 = 24 / 25). 스캔 갈래 Slot X 는 폴더 이름에서 디바이스를 짐작하므로(ProductInfo 에 디바이스 이름 없음) 폴더 이름에 TB500 이 없으면 klaToCam 0, pitchY 가 된다(이번은 폴더 이름을 바꿔서 이 경우).
- (e) **판정에 닿는 것**: 반전 Layer(FS UBM)의 Die 안 x 반전 = `pitch` → `pitch_fallback` → `txt_pitch` 차례(`waferstack._mirror`). 다른 pitch 가 없으면 `txt_pitch`(= Die 크기, (a))를 써서 실제 자료에서 x 가 **107.9 µm** 어긋났다(결함 13개 모두, 관통 판정 범위 50 µm 보다 큼, `bad` 알림 없음).
  앱에서는 TB500 Lot 이면 내장 프로파일 pitch 가 들어가 0.6 µm 차이라 문제 없다. 문제가 되는 경우 = TB500 이 아닌 디바이스 + 저장한 프로파일 없음 + 다른 Layer 가 모두 Camtek 리뷰(리뷰는 pitch 가 없음).
  어긋남 크기 = 실제 pitch − Die 크기(이 디바이스 107.9 µm), 그 Layer 의 결함 모두 같은 양. 위 경우가 아니면 0(다른 Layer 의 pitch 또는 프로파일 pitch 를 씀). 그 디바이스를 설정창에서 한 번 저장하고 Lot 이름에 디바이스 이름이 있거나 [이것 쓰기] 로 고르면 생기지 않음.
  → 12-18 둘째(소유자 "경고 띄우고 디바이스 설정하게"): 이 경우 엔진이 Layer 에 `flip_guess`(결과 `flipGuess`)를 달고, 2단계 위 띠 `#pitchBan` '디바이스 설정 필요' + [⚙ Wafer Map 환경 설정] + [다시 읽기]. 저장 또는 [이것 쓰기] 뒤 다시 읽으면 그 pitch 로 반전(값은 그대로 고치지 않음, 경고만).

## 6. 다시 확인하는 법(다른 AI 용)

1. 자료 받기(세션 임시 폴더, 저장소 밖, 사진은 받지 말 것):
   - `search_files` `parentId = '<Layer 폴더 ID>'` + `orderBy: modifiedTime` + `excludeContentSnippets: true` 로 나열, `not title contains '.jpg'` 등으로 거름.
   - KLA 리뷰 Layer: Wafer 폴더마다 KLARF(확장자 없음, 이름 = Wafer ID), Layer 맨 위 맵 `.txt` 와 CSV, ★ SPLIT 안 Wafer 폴더와 맵.
   - Camtek 리뷰 Layer: Layer 맨 위 맵 `.txt`, CSV, `.lot`, 사진 이름(나열만).
   - `download_file_content` 로 받은 바이트는 이름이 바뀐 채 저장되므로 내용(KLARF `WaferID`, 맵 `WAFER:` 와 `LOT:` 줄)으로 제자리에 둔다.
   - 사진 = KLARF `TiffFileName` 이름으로 빈 파일(엔진은 이름으로만 결함과 사진을 잇는다), `.pass` = 빈 파일. Camtek 리뷰 사진은 나열한 이름으로 빈 파일 또는 1장 복사.
2. 돌리기: `python3 -I tools/waferstack_drive_check.py <Lot 폴더> "<아래 Layer 폴더>" "<위 Layer 폴더>" [<Camtek 스캔 폴더>]`(출력에 ID 없음, 4절 표의 숫자가 나와야 함).
3. 확인할 것: 4-1 표의 맵 수, `y100` = CSV 의 YLD 100% 수, 불량 Bin Die 가 모두 사진 Die 와 같은 자리, 4-2 의 '관통 없음' 13개, 5절 (e) 의 107.9 µm(반전 Layer 를 `pitch_fallback` 없이 읽고 Die 안 x 를 비교).

## 7. 확인하지 않은 것(솔직히)

- Lot 전체: Layer 12개 중 2개만. 재스캔, Skip, ★ 폴더 고르기, 같은 Wafer 여러 폴더, 3 Layer 이상 사슬 없음.
- 사진 바이트: 사진 칸, 사진 zip, `GET /api/ws/photo` 는 실제 사진으로 보지 않음(사진은 1장 빼고 빈 파일 또는 복사).
- 화면(UI): 실제 자료로 앱 화면을 띄우지 않음(엔진만, Python 직접 호출). 어댑터 `desktop_waferstack` 의 `step1`, `load` 흐름도 직접 부르지 않고 같은 차례를 손으로 따라 함.
- `merge_ocr_wafers` 통합, `skip_map_only` 건너뛰기, 사진 없는 불량 Bin 색칠: 이 자료에는 해당 경우가 0 이라 실제 자료로 확인 안 됨(단위 시험만).
- 자동 보정, 수동 보정, 관통 판정 확인 필요: 이 짝은 '관통 없음' 뿐이라 보정 흐름은 실제 자료로 확인 안 됨.
- Camtek 스캔 Layer(Surface.flt) 읽기: 스캔 Slot 은 프로파일 분석 파일 4개만 받음(Surface.flt 등 결함 파일 없음).
- TB500 Review 조회(`ws_tb500_*`): Conder Scan 폴더, 캐시가 Drive 에 없어 확인 안 됨.

## 8. 임시 파일 정리

- 받은 실제 파일(도구 결과 폴더의 바이트, 세션 임시 폴더의 Lot 나무)은 저장소에 넣지 않았다. 도구 결과 폴더의 바이트는 이 점검 뒤 지움, 세션 임시 폴더의 Lot 나무는 Phase 5 회귀 점검까지 이 세션에만 두고 끝에 지운다.
- 저장소에 넣은 것 = 이 글, `tools/waferstack_drive_check.py`(자료 없음, 출력에 ID 없음).
- 12-18 넷째: 앞 세션 임시 폴더는 이미 없음. 9절 회귀 점검 때 다시 받은 자료(도구 결과 폴더의 바이트, 세션 임시 폴더의 Lot 나무, 화면 사진)는 점검 뒤 모두 지움.

## 9. 다시 확인 (12-18 넷째, Phase 5 회귀, 브랜치 `ccr-fd0f48ce-xpxny2`)

- 받은 것 = 3절과 같은 범위, 같은 방법(6절). KLARF 25, 맵 25, CSV 1(아래 Layer), 맵 25, CSV 1, `.lot` 1(위 Layer), 스캔 Slot 파일 4 = 실제 바이트 82개. 사진은 하나도 받지 않음: 아래 Layer 69개 = KLARF `TiffFileName` 이름으로 빈 파일, 위 Layer 13개 = 나열한 이름으로 빈 파일(3절과 달리 1장 복사 아님, 엔진은 이름만 봄).
- `python3 -I tools/waferstack_drive_check.py` = 4-1, 4-2, 4-3 표 숫자와 **모두 같음**(survey, kind, 맵 25, `y100` 5 와 18, 결함 69(Wafer 20) 와 13(Wafer 7), 사진 없어 뺀 결함 0, 맵 불량 Bin Die 46 / 46 과 11 / 11, 남은 `bad_bins` 0, pitch, 호기 2대(Wafer 3, 22), `analyze` 두 짝 '관통 없음' 4 + 9, `skip_map_only` 켬, 끔 같음, `inspect_scan_folder` 세 갈래 같음). 위 Layer CSV 의 YLD 100% Wafer = 18 = `y100`.
- 발견 (e) 다시: 위 Layer 를 `pitch_fallback` 없이 읽으면 결함 13개 모두 x 가 107.9 µm 어긋나고 `flip_guess` 가 켜짐(경고 띠 조건), 있으면 꺼짐. 그대로.
- 앱 화면(로컬 서버 + `frontend/dist`, Playwright, 시험용 설정 폴더): 1단계 폴더 추가 = 결과 폴더 2개, 확인할 것 없음 → 2단계 = Wafer 25, Layer 2, 결함 82(사진 없어 뺌 0), 띠 = '수동 보정 필요 없음, 관통 판정 확인 필요 없음', 디바이스 설정 필요 띠 없음(TB500), 사진 없는 불량 Bin 0(맵 불량 Die 가 모두 사진 Die), 화면 오류 0, 받은 Lot 폴더 = 열기 전과 바이트, 시각 같음.
- 여전히 확인 못 한 것 = 7절 그대로(Lot 전체, 사진 바이트, OCR 통합, 건너뛰기, 사진 없는 불량 Bin 은 이 자료에 해당 경우 0).

## 10. 흑백 사진만 있는 Camtek 스캔 Slot (12-18 다섯째, 브랜치 `ccr-fd0f48ce-xpxny2`)

- 받은 것 = Camtek 스캔 Slot 하나(12-06 자료)의 작은 파일 5개(Surface.flt 결함 5개, ScanResultImageList.txt 프레임 8개, frameToChuckPlane.ini, ProductInfo.ini, s_DieLocation.dat) + Gray 프레임 1장. Color 사진, ColorImageGrabingInfo.ini 는 받지 않음(= 흑백만 Slot), 나머지 프레임 7장 = 이름만 빈 파일.
- 고치기 전 = `read_layer` 결함 0, 뺌 5(Color 없음). Camtek Wafer Map 은 같은 자료로 Defect 5, 사진 5, 사진 칸 'Gray 만'.
- 고친 뒤 = 결함 5, 뺌 0. 다섯 모두 Gray 프레임(서로 다른 프레임 5장), 프레임 크기 2848 × 1024(변환 파일 offset, 받은 실제 프레임 크기와 같음), Gray 픽셀 0.3842 µm, Color 시야 1679 × 1260 Gray 픽셀(RecipesInfo.ini 없음 = Color 픽셀 기본 0.4674).
- 앱 화면(로컬 서버 + `frontend/dist`, Playwright): Wafer 1, Layer 1, 결함 5(뺌 0), 자세히 보기 사진 칸 = Gray Crop + Defect 박스, 사진 새 창 = 같은 그림, 실제 프레임 1장에서 Defect 박스가 프레임 안 다른 모양 bump 위(엔진 px, py 와 그림이 맞음), 화면 오류 0.
- 확인 못 한 것: 장비 프레임 기록(s_FrameData, 34 MB 라 안 받음) 쪽 고르기, Recipe 2 이상 Slot, 흑백만 Layer 와 다른 Layer 의 실제 관통 판정(이 Slot 은 Layer 하나만 받음, 관통 판정은 가짜 Lot 으로만).
- 받은 자료(도구 결과 폴더의 바이트, 세션 임시 폴더의 Slot, 화면 사진)는 점검 뒤 모두 지움.
