# Para — 장비 파라미터 관리 프로그램

- **Wafer Stack 최종 시안(소유자 12-10, 지금 할 일)**: 시험 기록은 유지하고 디자인과 기능을 갈아엎음 = 마지막 디자인 시안 + 마지막 정한 기능 → 최종 예시 시안 HTML. 브랜치 `claude/pensive-lovelace-auvaje`(12-16 셋째부터 `ccr-95657e8e-ygnqub`, 12-18 부터 `ccr-95657e8e-ygnqub` = `ccr-d22a07c3-a3uugt` 같은 커밋, 12-18 셋째 Phase 4, 넷째 Phase 5(시험판 zip), 다섯째 = Camtek 스캔 흑백만 결함 = Gray Crop(Color 없음, Gray 프레임 안이면 남김) = `ccr-fd0f48ce-xpxny2`, 가장 새로운 쪽, 다음 = 소유자 시험판 피드백(같은 문서 6절)), 이어서 하기 = **`docs/feature/WaferStack_최종시안.md`**(질문과 답, 다음 할 일, 새 세션 지침). 12-10 넷째 = 18가지 고침(호기 = Wafer 마다 TB500 조회, FS UBM 좌우 반전, Camtek 만 Slot, 글) + 자동 보정 안 되는 경우 정리 `docs/design/WaferStack_자동보정안됨_정리.html`(다시 만들기 `tools/waferstack_cases.mjs` → `.py`), 12-11 = 수동 보정 필요(빨강, 위 띠, [수동 보정] = 매칭 2개 이상, 고르지 않은 기준 사진 = 보정 값으로 판정)와 관통 판정 확인 필요(주황, 아래 띠) 나눔 + 기본 값과 많이 다름 = 늘 수동 보정 필요 + 추천, 보정 못 함 = Die 전체 후보도(기본 값 안, 밖 표시) 시안에 넣음(같은 문서 10절), 정리 문서 = 네 묶음(자동 보정, 수동 보정 필요, 관통 판정 확인 필요, 사람 할 일 없음), 시험 기록 schema 3, 12-11 셋째 = 판정 설정 되돌리기(다시 계산 전 설정으로, 띠 + 창 [↶ 되돌리기]) + 사람이 정하는 창 = `DESIGN.md` 창 규칙(모서리 20, 흐린 가림막, 열기 360ms, 상태 표, Esc), 12-11 넷째 = 수동 보정 2개를 못 고르면 기준 사진을 모두 정해 1개 = [매칭 1개로 보정](Top view 점선 표 '정확하지 않은 보정'), 0개 = [관통 없음으로 정하기], 기본 값 밖 후보 질문 = 그림 페이지 `docs/design/WaferStack_질문_기본값밖후보.html`, 12-11 다섯째 = 답 A(창 안내 줄 매칭 수, Wafer 수 + 기본 값 밖 사진 1개만 = 보정 안 됨) + 판정 못 함 이유 글(사이 Layer 매칭 보정 값 없음) + **시안 확정**, 다음 = **시험판(같은 문서 11절: 바탕 = 이 브랜치 앱 파일, 엔진 판정 → 읽기 → 화면 → 시험 기록 schema 3, 시작 전 물을 것 5개, 새 세션 첫 메시지 = 6절)**. 아래 두 세션 규칙보다 이 줄이 우선.
- **Wafer Stack(TB500, 세션 둘, 소유자 12-06)**: 디자인 세션 = 브랜치 `claude/pensive-goodall-ppwyqw`, 시안 HTML 만 고침(이어서 하기 = `docs/feature/WaferStack_계획.md` 7절, 시험 = `tools/test_waferstack_draft.mjs`).
  기능 세션 = 브랜치 `claude/focused-heisenberg-s8f00a`, 시안을 앱으로 구현(**12-09 기능만 구현**: 엔진 `param_manager/waferstack.py` + 요청 `desktop_waferstack.py`(ws_*) + 맨 모양 화면 `frontend/src/WaferStack.tsx`(맨 위 탭 'Wafer Stack', Mini 포함), 시험 `tests/test_waferstack.py` + `tools/test_waferstack_ui.mjs`, **화면 꾸미기 = 다른 세션, 넘길 것 = 기능 문서 4-1절**(소유자 12-09 "세부 디자인 요소는 다른 세션에서"). 이어서 하기 = **`docs/feature/WaferStack_기능.md`**, **정할 것 전부 = `docs/feature/WaferStack_정할것.html`**(12-09, 소유자 큰 맥락 6단계 top down: 폴더 고르기, Layer 마다 폴더, 케이스 분류 → 자동 또는 수동 보정, 문제 케이스, 관통 확인, Status 저장, 12-09 다섯째로 정할 것 모두 정함, 다음 = 구현(차례 = 기능 문서 4절). 12-09 넷째, 다섯째 정함 = Camtek Recipe 1, 2 두 줄 따로, 확인 필요 남아도 저장, 고른 사진 매칭 이 PC 에 기억, HTML 사진 = 관통, 확인 필요만, Layer 마다 폴더 하나, 같은 호기 = 보정 초점 하나(호기가 다르면 호기 짝마다 따로), 기본 값과 많이 다름 = Die 전체 모인 곳이 기준 넘으면 자동 보정, 수동 보정시 사진 매칭 후보 범위 300 µm, 고른 매칭 두 곳 = Wafer 관계없이 많은 곳, 저장 = 프로그램 화면과 같은 HTML, 관통 판정 범위 기본 50 µm), 흐름도 `docs/feature/WaferStack_흐름도.html`(v4 = 큰 정할 것 둘: 맵 맞추기, 관통 판정), 자동 보정과 관통 판정 `docs/feature/WaferStack_자동보정.html`(12-07: 관통 결함 3곳 이상 = 자동 보정, 말 = **보정 초점**(같은 결함 매칭 차이가 모이는 곳, 좌표 = 보정 값), 보정 초점 불분명, P2 P3 P5 P6 P7 정함, 12-07 둘째 정함 = 말 **매칭**(Layer 매칭, 사진 매칭), 탭 [Layer 리스트 | Layer 매칭 리스트], **확인 필요**(관통 수에서 뺌, 화면 글 명사형), '결함 자리' 말 없앰, 판정 설정 창 + [다시 계산], 사진 매칭 = 여러 사진 중 고름(고르지 않음 = 매칭 없음, 알림창), 보류 = P1 50 µm, 150 µm 대신 사진 매칭, 눌러 볼 수 있는 화면 시안 + 엔지니어 흐름도, 12-08 정함 = 사진 매칭 2개 필수(1개 = 경고 창 뒤 진행), 설정 이름 관통 판정 범위, 보정 초점 범위 + 줄마다 [?] 그림, 주변 8개 Die 뺌, 12-08 제안 = Die 안 후보 300 µm 가까운 순, P4 = A, B 없이 고른 매칭이 모인 곳으로 가름, 사진 매칭 더 쓸 곳 판정 경계, 위치 없음, 12-08 둘째 정함 = 작업자 글 '같은 결함 사진 2개 매칭 → 자동 보정' 하나 + 이유는 [?], 12-08 둘째 제안 = 여러 Layer 한 자리로(기준 Layer + 보정 값 더하기, 사슬 처음과 비교, 건너뛴 매칭과 비교, 끊긴 곳 = 사진 매칭), 매칭 2개로 안 되는 것 = 한 Wafer 안 두 곳, 맵이 다름, 위치 없음, 12-09 정함 = 여러 Layer = 맨 아래 Layer 기준 + 보정 값 더하기(① 만), 한 Wafer 안 두 곳 = 많은 쪽, 같은 수면 확인 창 [매칭 1개 더 고르기] 또는 하나 선택, 이름 = 사진 매칭 후보 범위(300), 수동 보정시 사진 매칭 후보 범위(150), 설정 삭제 = 보정 초점 범위, 자동 보정 기준, 확인 필요도 관통 수에 넣기, 12-09 제안 = 보정 초점 원, 불분명 거리도 설정에서 뺌, 보정 값 없는 매칭 = 0 더함), 맵 그리기 `docs/feature/WaferStack_맵그리기.html`(5절 = Camtek 리뷰만 있을 때), 좌표 보정 `docs/feature/WaferStack_좌표보정.html`(같은 Lot 을 KLA 4f k1, Camtek 4f 5 로 스캔해 사람이 짝지은 16쌍: 보정 x + 86.5, 44,815 − y, 보정 뒤 35 µm 안, 같은 자리 50 µm 제안 + 앱에 넣는 법)). 파일 주인, 합치는 차례 = 기능 문서 1절. 화면 글: 결함이 위 Layer 까지 같은 자리 = '관통', Camtek 은 줄이지 않음(12-10 넷째, 종전 'Cam' 없앰).

## v14 (브랜치 `version_v14` = `version_v13` 복사, 2026-11-15~) — Defect 분석 탭

- **작업 브랜치 = `version_v14`(최신 브랜치, 소유자 2026-12-04)**: 다음 작업도 `version_v14` 에서 한다. `version_v14_next` 는 v14.4.7 로 `version_v14` 에 다 옮겨 끝났고 소유자가 나중에 지운다(그 브랜치에서 작업하지 말 것). 아래 `version_v14_next`, '배포 안 함', '시험판만' 이라고 적힌 줄은 모두 v14.4.7 로 릴리스됨.
- **다음 판 진행(`version_v14_next`, 자세히 = `docs/feature/이어서_하기.md` '다음 판')**: KLA › Wafer Map **구분 [분류별 | Slot별 | 채널별 | 클러스터별](점 색, 범례, 문구 = 소유자 12-03) + 범례 줄 누르기 = 진하게(여러 개, 다시 누르면 뺌), wafer 줄 마우스 = 그 wafer 진하게**(소유자 12-02 시안 확정).
  **여러 Lot + 확인 필요 창(소유자 12-03 시안 확정, 12-03 push)**: 폴더 여러 개(`klm_add` `klm_remove` `klm_clear`, 고르기 창 `pick_folders`), Lot, Layer = `klamap.place`, 확인 필요(D A C E F G, 정한 것 = 로컬 `Cache/kla_wafermap_fixes.json`, `klm_fix`),
  Lot ⧉ 새 창(`main.tsx` `#klm=`, 엔진 요청 번호 = 겹치지 않음만 확인 `SEEN_IDS`), 사진 새 창(`KlaPhotoWin.tsx`), ☑ 저장 엑셀, zip(`klm_put` `klm_export`, 로컬 `KLA WaferMap\`). `version_v14` 합치기는 소유자가 말할 때만.
  **Camtek wafer map 도 KLA Wafer Map 과 비슷한 디자인 구성으로**(소유자 12-02) → 12-03 `camtek_wafermap_design` 을 이 브랜치로 합치고 구현(아래 'CAMTEK › Defect 분석 › Defect Map' 줄).
  **사진 새 창 = 진짜 새 창, 원래 창 옆(KLA, Camtek 공통, 소유자 12-03 "원래 화면도 볼 수 있게")**: `KlaPhotoWin.tsx` `PopWin`(`besideRect` = 원래 창 오른쪽, 왼쪽, 자리 없으면 화면 오른쪽 절반),
  창이 막히면 화면 오른쪽 칸(`.klm-pwfloat`, 모달 아님, 뒤도 누름). `.wm-viewer` 는 모달(뒤 스크롤 잠금)이라 사진 창에 쓰지 않음.
- **중간점 금지(소유자 2026-12-02 "앞으로도 중간점은 절대 쓰지 마")**: 보이는 글(화면, 알림, 결과 HTML, 엑셀)에 `·` 를 쓰지 않는다. 나열 = 쉼표(붙어 쓴 나열도), 하이픈 = 이름 `Color-Gray 매칭` 만. 예외 = 레시피 이름 구분 기호(`Job · Recipe(s)`, 이름표라 그대로).
  검사 `tests/test_no_middle_dot.py`, 고침 `tools/middle_dot.py --fix`, `tools/middle_dot.cjs --fix`. 새 문서, 커밋 글, 보고에도 쓰지 않는다(기존 문서는 그대로, 소유자 선택).
- **v14.4.7(소유자 2026-12-04 "다른 사용자도 이용가능하게 브랜치 합치고 릴리스까지")**: `version_v14_next`(아래 다음 판 줄 전부: Defect 분석 Wafer Map, Defect 분류 새 화면, rev6 탭 뺌, KLA Wafer Map 여러 Lot, 사진 새 창)를 `version_v14` 로 fast-forward 하고 판 14.4.7(노트 `docs/release_notes/v14.4.7.md`). 최신 브랜치 = `version_v14`, `version_v14_next` 는 소유자가 나중에 지움.
- **v14.4.6(소유자 2026-12-02 "이거까지 작업 다하면 다음 버전 릴리즈")**: KLA › Wafer Map 사진 칸, 사진 미리 받기, wafer 목록 폭(아래 'KLA › Wafer Map' 끝 줄) → `version_v14` 로 옮겨 판 14.4.6(노트 `docs/release_notes/v14.4.6.md`).
- **v14.4.5(소유자 2026-12-02 "design_rebuild 를 version_v14 로 옮겨 모두가 쓰게, 마지막 자리 1 올려 릴리스")**: `design_rebuild`(디자인 감사 정리, 중간점 쉼표 + 아래 KLA › Wafer Map)를 `version_v14` 로 옮기고 판 14.4.5(노트 `docs/release_notes/v14.4.5.md`).
- **이름 바꿈 + 분포 그래프(소유자 2026-12-04, `version_v14_next` 만, 배포 안 함)**: Defect 분석 하위 탭 'Defect Map' → **'Wafer Map'**(`DefectAnalysis.tsx` TABS, id `basic` 그대로),
  맨 위 탭 'Wafer Map 수정하기' → **'Wafer Map .txt 수정하기'**(`edition.ts` LABEL, 탭 id 그대로 = 시험, 이동 이벤트는 옛 id). 아래 줄의 'Defect Map' = 지금 'Wafer Map' 하위 탭.
  분포 그래프 = `CamtekWaferMap.tsx` `DistPanel`(Defect 분류, Wafer Map 같이 씀, 끌어 고른 범위 = 아래 끝 내림, 위 끝 올림 `r4`).
- **Defect 분류 읽기 재구성(소유자 2026-12-04, `version_v14_next` 만, 배포 안 함)**: 목적 = 많은 Defect 중 필터로 줄여 원하는 사진만 봄. `CamtekDefectClass.tsx`
  ① 폴더 읽기 = `findSlots`(rev6 walkFast 규칙: 폴더마다 이름으로 Surface.flt, ColorImageGrabingInfo.ini 를 묻고 둘 다 있으면 Slot 안을 나열하지 않음, 4개씩) + `lightOf`(작은 정보 파일 `LIGHT` 만, Slot 안 → md 만 하위 폴더 → 위쪽 폴더)
  → rev6 `buildScan`(매칭 파일, 사진, s_FrameData 없이) ② 거르기(그대로, '남은 Defect n개') ③ **[📷 사진 연결 (n개)] 단추**(소유자: 단추, 상한 없음) = 남은 Defect 가 있는 Slot 만 `linkOne`
  (그 Slot 아래 파일 목록 `fsWalk(R, rel)` + 위쪽 폴더 파일 → `buildScan` → 같은 D 에 값만 바꿈, 사진 O/X = 파일 목록에 있는지), 진행 막대 + 멈춤, 연결한 Slot 이 있으면 '추가 연결'.
  연결 전(`W.ln` false) = 사진 열 '-', 사진 필터 비어 있음(쓰면 연결 전 Defect 빠짐), 사진 이름 찾기 안 됨, 격자 '사진 연결 전'. 사람이 누른 줄, 크게 보기, 저장 = 그 Slot 을 먼저 연결.
  엔진 통로 = `desktop.ts` `fsFile`(이름으로 하나, 없으면 null) `fsList` `fsLazy` `fsWalk(R, rel)`. **Wafer Map 탭 읽기는 그대로**(소유자: 일부러 분리, 많은 Lot 을 읽지 않음).
- **CAMTEK › Defect 분석 › Defect Map = 새 Wafer Map 화면(소유자 2026-12-03, 시안 v3 = `docs/design/Camtek_WaferMap_시안_v3.html` 확정, `version_v14_next` 에 구현, 진행 = `docs/AI_HANDOFF.md` 맨 위)**: `frontend/src/CamtekWaferMap.tsx` + `camtekwafermap.css`, 틀 = KLA › Wafer Map 클래스 그대로,
  모드 [Wafer Map | 반복 스캔 비교]. **계산 = rev6 HTML 함수를 빌드 때 뽑아 씀**(`frontend/rev6core.mjs` → `virtual:rev6core`, 손으로 옮기지 말 것 — rev6 를 고치면 두 화면이 같이 바뀜).
  폴더 여러 개([+ 폴더 추가]), Lot = Lot 폴더(경로가 다르면 이름이 같아도 다른 Lot, 화면 이름 뒤 (위 폴더 이름)), Lot 카드(☑ = 지도에 보기, 폴더 생성 날짜), 지도 [겹쳐 보기 | 나란히 보기], die 배치가 다른 맵 = 맵 A, B 칸(`W.sig` = Die 칸 크기 + 맵 범위).
  구분 [분류별 | 장비 스캔 분류별 | Lot별 | Slot별 | Recipe별](장비 스캔 분류 색 = 리뷰 결과와 같은 표), 범례 줄 = 진하게(여러 개), [나머지 숨김], wafer 줄 마우스 = 그 wafer 진하게.
  반복 스캔 비교 대상 = 지도에 ☑ 한 Lot 폴더(생성 날짜 순 A, B, C, 4개까지, 같은 Slot 이름끼리, rev6 `buildVenn`). ☑ 저장 목록 = 처음 비어 있음(KLA 와 같음) → [📊 엑셀 저장], [🗂 사진 zip 저장](`CamtekDefectClass` `makeFile`, `sendFile(…,'cwm_save')`,
  쓸 때 `import()` = 두 파일이 서로 import 하므로), [💾 저장] = 보이는 지도 PNG + 보이는 defect CSV. 사진 새 창 = `CamtekPhotoWin.tsx`(Gray 프레임, Color, Gray Crop 세 칸, 칸마다 휠 확대, B = Defect 박스, 크기 측정 M),
  사진 미리 받기(`PHOTO_AHEAD` 200, `PHOTO_KEEP` 300). **Lot ⧉ 새 창 = 같은 화면을 새 창에 portal 로 그림**(소유자 12-03 B8 후보 5: 다시 읽지 않음, 0초, 처음 창을 닫으면 같이 닫힘, `WinCtx` = 그 창의 ResizeObserver, 배율, 키).
  읽기 = defect_fs 읽기 전용 통로(`desktop.ts` `defectPick` `fsWalk` `fsStat`), 저장 = `cwm_save`(`desktop_camtekmap.py`, 로컬 `CAMTEK WaferMap\` PNG, CSV, xlsx, zip, 덮어쓰기 없음).
  하지 않음(소유자 12-03) = 확인 필요 창, 채널별, 클러스터별. 같은 Lot 이름이 여러 폴더(Conder Scan) 규칙 = 예시 자료가 오면 나중에. 시험 `tests/test_camtekmap.py` + `tools/test_desktop_ui.mjs`(Defect Map 절).
- **Defect 분류, Wafer Map 정리(소유자 12-04 최종 시안 `docs/design/Camtek_DefectWaferMap_정리_시안.html` 확정, 12-04 구현, `version_v14_next`, 시험판만, 릴리스 안 함)**:
  읽는 중 = 후보 E(`frontend/src/DefectParts.tsx` `LoadE` + `defectparts.css`, 두 탭 같은 부품: 폴더 n개 확인, Slot n개 찾음 → Slot n / N, Defect n개, %, 지난 시간, 남은 시간, Lot 칸 3줄, 1초 넘게 소식 없음 = '폴더 응답을 기다리는 중', [■ 멈춤]).
  Wafer Map 읽기 = 폴더마다 나열(`CamtekWaferMap.tsx` `walkTree`, 엔진 `fsWalk` 와 같은 결과, 같은 차례). 폴더 경로 칸 = 고른 경로 보임 + 사람이 적은 경로(Enter, [읽기]) = 엔진 `defect_root`(`webserver.Natives`, 고르기 창과 같은 규칙: 있는 폴더만 뿌리, 읽기 전용, `desktop.ts` `defectRoot`).
  사용법 = 제목 옆 [?] 하나(`HelpQ`, 사진 새 창은 도구 줄 끝, 단축키 줄 없앰). 이름 사진 연결 → **사진 불러오기**, 최종 목록 → **저장 목록**(처음 = 모두 ☐, [처음엔 모두 ☑] 없앰, 저장 파일 이름 `최종목록_…` 그대로).
  Defect 분류 사진 = Wafer Map 과 같은 새 창(`CamtekPhotoWin`, 화면 안 '크게 보기' 창 없앰, 여는 곳 = 사진 칸, [⧉ 새 창], 줄 두 번 누르기, Enter, 사진 격자 칸). **사진 새 창 ↑↓ = 리스트 차례, 사진 없는 줄도 건너뛰지 않고 칸마다 '사진 없음' + 이유**
  (Camtek 두 탭 + KLA › Wafer Map, `KlaPhotoWin` `PwItem.why`, `CpItem.wait` = 안 불러온 Slot 을 그 자리에서). 회색 막대 = `.spinner` `display:inline-block`. 시험 `tests/test_defect_tabs.py`, `tests/test_defect_fs.py`(적은 경로), UI 시험 두 파일.
- **CAMTEK › Defect 분석 › Defect 분류 = 새 화면(소유자 2026-12-03, `camtek_wafermap_design` 에서 만들어 12-03 `version_v14_next` 로 합침, 뼈대, 시안 = `docs/design/Camtek_Defect분류_시안_v2.html`)**: `frontend/src/CamtekDefectClass.tsx` + `camtekdefectclass.css`,
  이전 화면(rev6) 탭은 12-04 소유자 "그냥 빼기"로 뺌(앱 안 rev6 띄우기 `DefectHost.ts`, `para-skin.*` 삭제, rev6 HTML 파일은 `rev6core` 때문에 남김). 읽기 = Defect Map 과 같은 통로 + rev6 계산(`virtual:rev6core`), 엑셀, zip = rev6 `xlsxBlob`, `zipStore`,
  저장 = `cdc_save`(`desktop_camtekmap.save_file`, 로컬 `CAMTEK Defect분류\`, 조각으로 이어 씀, 덮어쓰기 없음). 시험 `tests/test_camtekmap.py` + `tools/test_desktop_ui.mjs`(Defect 분류 새 화면 절). 아직 없는 것 = `docs/AI_HANDOFF.md` 맨 위.
- **KLA › Wafer Map(소유자 2026-12-02, Mini 포함, 결정, 시안, 진행 = `docs/feature/이어서_하기.md`)**: KLA 스캔 결과(.001 = KLARF 1.2) 폴더를 고르면 하위 폴더의 .001 을 모두 읽어(원본 = 이름 .001, 리뷰 = 이름 = WaferID, 그 밖 = 알 수 없음)
  Lot 하나를 카세트(slot 25 → 1)로, 고른 wafer 의 defect 를 지도 하나에 겹쳐 그림(사진 있음 = 분류 색 점, 아니면 회색), 필터(크기 X, Y, INTENSITY, 사진 O/X, 분류, 클러스터, 채널) + 검색, Defect 리스트 ↔ 사진,
  [중복] = 같은 slot 의 다른 .001 비교 창(차이 표 + 원문 나란히), 저장 = 로컬 `KLA WaferMap\` 에 PNG + CSV. **원본은 절대 바꾸지 않는다(소유자)**: 엔진 `param_manager/klamap.py`(읽기만, 쓰기 코드 없음을 시험이 확인) +
  `desktop_klamap.py`(쓰기 = `klm_save` 하나, 로컬 결과 폴더만), 폴더 이름 = 탐색기(고른 폴더 안만, `DesktopKlaMap.allows`), 파일 이름 = 화면 안 읽기 전용 창(외부 프로그램으로 안 엶).
  화면 `frontend/src/KlaWaferMap.tsx` + `klawafermap.css`(토큰만), 창은 body 로(createPortal). 탭 이름(두 판 모두) = **자재 찾기, Wafer Map**(탭 id 는 `KLA 자재 찾기`, `KLA Wafer Map` 그대로, `edition.ts` `LABEL`).
  IPC `klm_scan`(작업 스레드), `klm_wafer`, `klm_raw`, `klm_photo`(작업 스레드, 자리 `klmphoto`), `klm_save`, `klm_stop`.
  **12-02 후속(소유자)**: 사진 칸 = 사진 전체가 보이게(실제 리뷰 사진 1808 × 1572, 칸 300 px, 큰 창 72vh), **사진 미리 받기** = 화면이 한 번에 한 장씩 뒤에서 받아 둠
  (차례 = 누른 사진 → 리스트에서 고른 줄 아래, 위 번갈아 200장, 손에 쥐는 것 300장, `PHOTO_AHEAD` `PHOTO_KEEP`), 지도 단추 **'⤢ 전체 보기'** 그대로(동작 = 확대를 처음 크기로, 소유자 '원래대로' 시도 뒤 되돌림), **wafer 목록 폭 340 px**(Wafer ID 12글자 + [중복] + 사진 수 세 자리, 종전 260 px 은 잘림). 시험 `tests/test_klamap.py`(가짜 .001 `tests/klarf_fixture.py`) + `tools/test_klamap_ui.mjs`. 실제 자료는 저장소에 넣지 않는다.

- **v14.4.4(소유자 2026-11-30 "다른 사용자도 이용 가능하게" · 판 번호 = 소유자 선택)**: `design_rebuild`(11-30 시험판 `a6dbdd5` = 아래 디자인 개편 · 피드백 · Wafer Map 맵 편집기 전부)를 `version_v14` 로 그대로 옮겨(fast-forward)
  판만 14.4.4 로 올리고 릴리스(노트 `docs/release_notes/v14.4.4.md`). `version_v14` 에서 만든 zip 은 시험판 표시 없음(이름 · 설정 > 정보). 다음 기능 작업은 `version_v14` 기준. **단 디자인 감사 정리(12-01~)는 `design_rebuild` 에서**(소유자 12-01 — 다 끝나면 `version_v14` 로, 옮기기는 소유자가 말할 때만) — 진행 · 다음 할 일 · 새 세션 지침 = `docs/design/이어서_하기.md` 맨 위 절.
- **디자인 개편(2026-11-24~ · 작업 브랜치 `design_rebuild` → v14.4.4 에서 `version_v14` 로 옮김)**: 기준 = 저장소 맨 위 `DESIGN.md`(14절 = 소유자가 정한 것) · 예시 = `docs/design/AOI_Manager_디자인_예시.html` ·
  이어서 하기 · 진행 = `docs/design/이어서_하기.md`. **예시 파일과 실제 프로그램 화면이 다르면 프로그램이 우선**(예시에서는 겉모습 · 움직임만 가져온다, 차이 표 = 이어서_하기.md).
  디자인 작업은 기능 · 글 · 클래스 이름 · DOM · `data-tour` 를 바꾸지 않는다. 소유자 결정(2026-11-24): `design_rebuild` 에서 모두 고친 뒤 `version_v14` 다음 판으로 옮김(소유자가 말할 때만) ·
  결과 HTML(`report_theme`)도 새 디자인 · Defect 지도 영역 ☑ 고르기는 **넣지 않음**(요청은 필터) · **Defect 필터 = 양방향 막대(`para-skin.js`) + 숫자 칸, 대규모는 5-1 · 5-2 · 5-3 모두 같은 필터(단계를 바꿔도 유지)** ·
  확인 = 전 · 후 스크린샷(`tools/design_screens.mjs`) + 토큰 밖 값 감사(`tools/design_audit.mjs` → `docs/design/audit.md`, `AUDIT_SHOTS` = 화면 × 폭 사진, 12-01) + 전 · 후 비교 그림(`tools/design_compare.mjs`) + 마지막에 설치 zip. 감사 분류 · 소유자 결정 · 고친 결과 = `docs/design/audit_분류.md`. 구현 = `styles.css` 맨 위 토큰(옛 이름 별칭) + 파일 끝 '새 디자인 부품' · '모션 부품' 층,
  `motion.ts`(탭 밑줄 · `select[data-wheel]` 돌림 선택 — select 는 남김) · `CopyButton.tsx` · `Activity.tsx`, `para-skin.css/js`(범위 막대 `mountRange`), `report_theme.THEME_CSS` 끝 층.
  rev6 HTML: 대규모 필터 카드 `#bigFlt` 가 5-1 · 5-2 · 5-3 의 `[data-b5flt]` 자리로 옮겨 다님(`b5go`), 5-2 · 5-3 = `bigRankOf`(bigBuild 같은 계산)로 거름 · `fltSpan`(막대 끝값).
  **피드백 1차(소유자 2026-11-25, 같은 브랜치)**: Defect 분석 = **iframe 없이 화면 안**(`frontend/src/DefectHost.ts`, Shadow DOM, 스크립트 = 빌드가 만든 `dist/defect/*.run.js` — 화면 CSP 그대로, img-src 에 blob: 만) ·
  하위 탭 이름 **Defect 분류 · Defect Map** · **기본 목록 · 필터 = 대규모와 같게(지도만 다름)** · Defect 코드 → 이름 표(rev6 `DEFECT_DESC` = `wafermap.DEFECT_CODES`, 고치면 둘 다) ·
  가동률 조사 [캐시에서만 찾기](`cache_only`) · 캐시 가져오기 칸 · '다시 읽지 않기' 체크 삭제 · Scanresult 백업본 늘 포함 · 탭 맨 위 제목 · 설명글 삭제. 자세히 = `docs/design/이어서_하기.md` '피드백 1차'.
  11-27: 설치 zip **시험판 표시**(`version_v14` 아닌 브랜치 = zip 이름 · 설정 > 정보 '디자인 시험판 · 월일', `build_install.py --label` · `app/build_label.txt`, 릴리스 안 만듦) ·
  Defect 로딩창 · 같은 창 칸 = **프로그램 화면 전체**(para-skin.css `.busy` · `.ovw` inset:0).
  후속(같은 날): **서체 = Pretendard 내장**(`frontend/public/fonts`, OFL, 인터넷 아님 — 결과 HTML 은 파일 없이 글꼴 순서만) · **Defect Map 에도 최종 목록 엑셀 · CSV · zip + 흑백 GL 측정**(`panelFinHtml` · `baseSave*` · `baseGlRun`, 대규모 5-3 과 같은 형식).
  11-30(소유자 세션): **Defect Map 최종 목록 엑셀 = 둘째 시트 'Wafer Map'**(저장 버튼을 누른 때의 화면 지도 = 같은 `paintMap` · 같은 점 `panelPts`, 깜빡이는 표시 빼고 1100 × 1100 + 범례 PNG, **체크 없이 늘** — `panelMapPng` · `xlsxBlob(…, more)`, 5-3 엑셀은 그대로) ·
  UI 시험의 엑셀 사진 수 = 시트 그림 목록(`drawingN.xml.rels`)의 image 수 — openpyxl `ws._images` 는 **Pillow 가 없으면 읽을 때 그림을 버려 늘 0**(종전 1144줄 실패 원인, 프로그램은 정상).

- **Wafer Map 수정하기 = 맵 편집기(#91, 2026-11-27, `design_rebuild`)**: 화면이 TXT RowData 를 직접 그리고 고친다(종전 TXT↔Excel 6단계 마법사 화면 삭제 — 엔진 `txt_to_excel` · `excel_to_txt` · IPC `wm_start`/`wm_convert`/`wm_image` 는 남김, 화면은 안 씀).
  화면 `frontend/src/WaferMap.tsx` = 폴더 → 맵 목록([새로 시작하기] = 폴더 화면) → 편집 → 비교([처음 화면으로] = 목록 · [저장 폴더 열기]). 그리기 = 소유자가 고른 **후보 A + C**: Die 1개 = 픽셀 1개 비트맵을 배율로 늘려 그림(`MapModel.pix`, 번짐 없음),
  6 px/Die 이상 = 보이는 영역 격자선, 26 px/Die 이상 = Bin Code 글자. 편집 = (나) Die 를 고른 뒤 오른쪽 리스트의 코드 누름(클릭 · 끌기 = 지나간 Die · 사각형, Ctrl/Shift = 더함, Esc = 해제), `___` 못 고름,
  리스트 = 전체 `DEFECT_CODES`(이름만, 한글 뜻 없음) + 맵에만 있는 코드 + 새 코드 입력, 코드 옆 개수, 되돌리기 Ctrl+Z · 다시 하기 Ctrl+Y, 휠 확대 = 두 모드, 이동 모드 = 끌어 이동 · 클릭 안 됨, 아래 = Col(왼쪽 0) · Row(아래 0) · Bin.
  저장 = 그림 범례 [Bin Code 만 | Bin Code + Defect 이름] · 이름(기본 `<원본>_Edited`) · 위치(기본 원본 폴더) → `<이름>.txt` + `<이름>_BinCode_Map.png` / `_BinMeaning_Map.png`.
  주고받기 = `wafermap.encode_grid`(코드 표 + Die 번호 1~2 바이트 base64, 100만 Die ≈ 1.3 MB, 4 MB IPC 안 = 약 150만 Die 까지), 저장 = `write_edited`(**원본에서 바뀐 토큰만 바꿈** — 안 고친 맵 = 바이트 같음, 원본 이름 덮어쓰기 금지, `___` 잠금은 엔진도 검사).
  IPC `wm_open` · `wm_edit_save`(`labels` = ['code'] · ['meaning'] · 둘 다) · `wm_edit_image`(`kind`). 시험 `tests/test_wafermap.py` EditorTests + `tools/test_wafermap_editor.mjs`(화면 · 4만/100만 Die 시간, `PARA_WM_SHOTS=폴더` = 화면마다 1440 · 1100 스크린샷).
  **후속(소유자 08:15)**: 저장 그림 범례 = **체크 2개 — 둘 다 고를 수 있음**(그림 2장, 하나 이상). 디자인 = `docs/design/AOI_Manager_디자인_시안.html` 기준 정리(`styles.css` 끝 `.wme*` 층):
  편집 · 비교 화면은 카드 머리(`.wme-head` = 제목 · 설명 + 주 동작) 한 줄 + 도구 줄(`.wme-bar`, 줄바꿈 없음 · 좁으면 가로 밀림) · 묶음 선택 = 시안 `.seg` · 작은 단추 32px(`.wme-tb`) · 주 단추 38px,
  저장 창 = 시안 `.dlg`(머리 · 몸 · 오른쪽 아래 [취소][저장]), 선택지 = 칸(`.wme-opt`), 목록 = 한 줄 도구(경로 … · 찾기 300px · 새로 시작하기) · 칸 가운데 맞춤, 코드를 바꿀 때 알림 대신 아래 줄 표시,
  창 크기가 바뀌면 사람이 확대 · 이동하기 전까지 맵을 다시 맞춤. 전 · 후 스크린샷 = `docs/design/wafermap_91/`.

- **v14.4.3(#90, 2026-11-24)**: 프로그램 화면에 GitHub 글자를 쓰지 않는다(소유자: GitHub 을 쓰는 것을 밝히지 말 것). 설정 > 정보에 업데이트 구역 없음 — 업데이트는 시작 알림 창만. 새 화면 글 · 오류 글에도 GitHub · github.com 을 넣지 말 것.

- 계획 · 소유자 결정 = `docs/V14_Defect분석_계획.md`(맨 아래 '구현 결과'가 최신). 릴리스 = `version_v14` push → `.github/workflows/v14.yml`(종전 v13.yml, 판 = 14.x.y).
- **v14.4.2(소유자 2026-11-23) — 맨 위 탭 `TB500 Review 조회`(KLA 와 설정 사이, Mini 포함)**: 리뷰 전용 HTML(`TB500_Review.html`, 브랜치 `version_TB500_review`
  — **앱이 없는 PC 용으로 유지**, 소유자 결정)의 조회를 앱 안으로. 엔진 `param_manager/desktop_tb500.py` · 화면 `frontend/src/Tb500.tsx`(CSS = `styles.css` 끝 `.tb5` · `.tb5-win`) · 시험 `tests/test_tb500.py` · `tools/test_desktop_ui.mjs`.
  판정 규칙은 HTML 과 같다(Para #40 ~ #85: Lot 폴더 찾기 · ★ 폴더 · 재리뷰/Skip/재스캔 · 장비 = 이미지 파일 이름 · 재리뷰 필요 · 완료 Layer 에만 호기 · Camtek = S/M Lot 코드 + Job 의 Layer 표기 ·
  KLA = `{Lot}@{공정번호}`). **HTML 판정 규칙을 바꾸면 `desktop_tb500.py` 도 같이(반대도)** — 두 곳이 같은 결과를 내야 한다(시험 자료 같음). wafer 판정은 `lotmodel.attempt`(HTML 의 waferCells 는 그 JS 복사본).
  HTML 과 다른 점(권한 · 폴더 접근 버그 #76 · #77 · '허용 창이 안 뜸'을 구조로 없앰): 파일은 브라우저가 아니라 엔진이 Windows 파일 기능으로 읽는다(허용 창 · IndexedDB 폴더 연결 · 내 PC 캐시 폴더 없음).
  Camtek · KLA = 앱의 로컬 캐시(배치분석/누적 · KLA캐시/KLA색인.json, 색인은 파일 서명이 같으면 메모리 재사용) — zip 을 따로 풀지 않는다. [OneDrive 에서 최신 캐시 받기] = `tb500_cache_update`
  (기존 `batch_cache_share_import` · `kla_cache_share_import` 를 차례로, 슬롯 tb500 + batch + kla, 받은 zip 과 같고 로컬 캐시가 있으면 건너뜀, 둘 다 받았을 때만 `tb500_imported.at`).
  Conder Scan 폴더 = 설정 `tb500_conder`(없으면 기본 `DEFAULT_CONDER` = 소유자 UNC), 글자로만 확인. **Conder Scan · OneDrive 에 쓰지 않는다**(쓰기 = 이 PC 설정 `tb500_conder` · `tb500_imported` 뿐).
  IPC `tb500_state` · `tb500_set_conder` · `tb500_lookup`(작업 스레드, 읽기 전용, [중단] = `tb500_stop`) · `tb500_history` · `tb500_report`. [폴더 열기] = Conder Scan 폴더 안만(`DesktopTb500.allows`, desktop_open).
  **12-01(소유자, `design_rebuild`)**: 조회 결과 첫 열 Lot 아래 [복사](`CopyButton`, 글 = `Lot "S/M"` — S/M = Conder 폴더 이름 괄호 안, 없으면 Lot 만) · 호기 · 스캔 시각 칸 = 스캔마다 머리띠 카드(후보 C: 머리 = 호기 색 점 + 호기 · 스캔 일자(YYYY-MM-DD, 전체 시각은 마우스 title), 몸 = **Job** = 스캔한 레시피 `_hit_public.job`(`_` · `@` 뒤에서만 줄바꿈 `jobWrap`), 아래 = 결과, 한글은 keep-all), KLA 는 Job 없음 · 호기 색 = `MACH_PAL`.
  **12-06(소유자)**: Layer 장비 판정 = 1 → 2 → 5 차례(`desktop_tb500.folder_equipment`, 폴더마다 파일 이름만): 1 KLARF + `.pass` 짝 = KLA, 2 사진 이름 숫자 꼴(Die 안 소수 좌표 둘 = Camtek, `{Wafer}_-3_-1_23_4` 정수 넷 = KLA),
  그래도 모름이면 5 그 Layer 스캔이 Camtek 캐시, KLA 색인 중 한쪽에만 있으면 그 장비(종전 Job 글자 `TB500_`, ` - Multi_` 규칙 뺌). HTML(`version_TB500_review`)은 원격에 브랜치가 없어 못 고침.
- **v14.4.0(소유자 2026-11-23) — 프로그램 이름 = `AOI Manager`(종전 Camtek AOI Manager) + 간단판 `AOI Manager Mini`**. 같은 설치 · 같은 `app/` · 같은 업데이트, 실행 단추만 둘:
  설치 zip 맨 위 `AOI_Manager.bat` · `AOI_Manager_Mini.bat`(= 같은 시작 파일 + `--mini`, `tools/build_install.py STARTERS`). 소유자는 zip 을 풀어 `AOI_Manager.bat` 만 지우고 다시 압축해 다른 부서에 준다.
  **Mini 에 보이는 기능(소유자 선택) = Batch Report 분석의 [Batch Report 찾기 · 취합]만(탭 글 'Batch Report 찾기 · 취합', 가동률 조사 및 분석 · 지난 결과 복원 · 자동 분석 없음) · Defect 분석(하위 3개) · Wafer Map 수정하기 · KLA 자재 찾기 · 설정**(메모 · Recipe 관리 · 자동 분석 및 취합 · Commonality 없음).
  정하는 곳 = 화면 `frontend/src/edition.ts`(`MINI_TABS` · `MINI_BATCH_FIND_ONLY` · `tabLabel`, 판 = 주소 `?e=mini` → sessionStorage) · 엔진 `param_manager/edition.py`(`--mini` → 환경 변수 `PARA_EDITION`, Mini = 감시 스케줄러 · 트레이 상주 없음 `watches_on`).
  **기능을 고칠 때: Mini 에 들어 있는 기능은 같은 화면 · 같은 코드라 Mini 도 같이 바뀐다 — 따로 만들지 말 것.** 새 화면 · 단추가 Mini 에 없는 탭(메모 · Recipe 등)으로 보내면 `hasTab` 이 막는다. Mini 에서 숨길 것은 `isMini` 로.
  두 판은 같이 실행하지 않는다(같은 설정 · 로컬 폴더 · 잠금): 다른 판이 돌면 `launcher.second_start` 가 종료 후 실행하라는 창. 바로가기 = `AOI Manager.lnk` / `AOI Manager Mini.lnk`(`edition.SHORTCUTS`, 예전 `Camtek AOI Manager.lnk` 는 새 것을 만든 뒤 지움).
  **시작 파일은 저장소 · `app/` 에서 `Camtek_AOI_manager.pyw` 이름 그대로**(v14.3 이하 설치의 업데이트가 이 파일이 있어야 받음 — 바꾸거나 지우지 말 것), 설치 zip 맨 위에만 `AOI_Manager.pyw` 로 넣는다. 로컬 폴더 `CamtekAOI` · 뮤텍스 · OneDrive 게시 zip 이름(`Camtek_AOI_manager_v…_source.zip`)도 옛 판 호환으로 그대로.
  Mini 의 기능 제한은 화면 단순화이지 보안 잠금이 아니다(같은 PC 에 모든 코드가 있음). 시험 `tests/test_launcher.py`(EditionStartTest) · `tests/test_build_install.py` · `tools/test_desktop_ui.mjs`(Mini 창).
- 탭 `Color·Gray 매칭` → **`Defect 분석`**(`frontend/src/DefectAnalysis.tsx`): 하위 탭 3개(v14.1, 소유자 순서) [Color·Gray 매칭](기존 `ColorGray.tsx`, 처음 선택) ·
  [Defect 분석(대규모)](HTML Step 5) · [Defect 분석(기본)](HTML Step 1 ~ 4). 종전 '다이어그램 분석 보이기' 체크는 없앴다(v14.0 의 `para.defect.diagram` 은 안 읽음).
- Defect 분석(대규모 · 기본) = **AOI Contrast Wizard HTML 그대로**(`frontend/public/defect/AOI_Contrast_Wizard_rev6.html` → dist, 같은 출처 iframe `?t=토큰&mode=big|diagram`).
  **겉모습 = 프로그램 테마**(v14.1): HTML 파일은 그대로 두고 `DefectAnalysis.tsx` 가 iframe 에 `frontend/public/defect/para-skin.css` · `para-skin.js` 를 넣는다 —
  HTML 머리 · 왼쪽 막대 숨김, 5-1 ~ 5-3 · Step 1 ~ 4 = 프로그램 스텝퍼, 카드 · 단추 · 표 = 앱 모양(토큰은 body 에만 → 지도 캔버스 색 그대로), 설명글 = **[? 설명 보기]** 체크
  (`para.defect.help`, 숨길 글 목록 = para-skin.css `:is(...)`, id 있는 상태 글은 늘 보임), Contrast 도움말 = 설명 켜면 안내 칸, ~~Wafer Map 샘플(기준) = Step 2 맨 위 강조 칸~~(v14.3.12 에서 샘플 기능과 함께 삭제).
  스크롤 한 겹: iframe 높이 = 내용 높이(para-skin.js → postMessage), 로딩창 · 같은 창 사진 칸은 '보이는 부분'(`--vt` · `--vh`)에, 같은 창 칸이 뜨면 페이지 스크롤 잠금.
  HTML 이 목록에 주는 focus() 는 preventScroll(페이지가 끌려 내려가지 않게), 단계가 바뀌면 프로그램이 칸 맨 위를 보여 줌.
  원본은 `ccr-7401b37d-bwze1e` 의 `AOI_Contrast_Wizard_rev6.html` — **같은 내용으로 둔다(고치면 둘 다, 시험도 그쪽 `tools/test_contrast_wizard_rev6.mjs`)**. HTML 의 `PARA` 연결부가 프로그램 안에서만 켜진다.
  (12-01 디자인 감사: 프로그램 안 rev6 의 집합 색 `REG_PAL` · 관계없는 영역 회색 · '사진 없음' 그림 색을 팔레트로 바꿈 — 소유자 지시 '원본 HTML 도 고침'. 다만 `ccr-7401b37d-bwze1e` 브랜치가 원격에 없어 원본에는 못 넣음.)
- **v14.1.5 화면(소유자 2026-11-16)**: 분류 이름 = **'장비 스캔 분류'(종전 '첫번째 분류', orgReclassify) · '리뷰 결과'(종전 '재분류', reclassify)** — 화면 · 목록/결과 CSV(`장비스캔분류` · `리뷰결과`) ·
  최종 목록 CSV(`FL_HEAD`) · 엑셀 전부. `colorgray.FINAL_ALIASES` 가 옛 CSV 열 이름도 읽는다. 5-1 필터 = `.fgrid` 줄(제목 `.fh` · 내용 `.fb`, 분류 · Lot 칸 = `.chipgrid` 같은 너비 격자, 값 범위 한 줄).
  새 창 [🟥 빨간 네모](B 키, `cw.pwBox`) = 새 창의 Gray 사진에서만, 그 자리에서 다시 그림(확대 유지). 5-3 흑백 GL = `#glBox` 테두리 박스 + [⭕ 측정 원 보기](`GLC.show`, `cw.glShow` —
  5-3 · 격자 · 새 창 · 엑셀 사진). 그림 함수 `cgCropCanvas` · `cgFrameCanvas(…, {box, ring})`. 시험 `tests/test_defect_view_toggles.py` + `test_desktop_ui.mjs`.
- **v14.1.6(소유자 2026-11-16)**: 5-3 보기 = **[리스트 | 격자 구조]**(종전 하나씩 크게 · 격자로 여러 개), 사진 상태 보기 = `.c5stbox` 박스(줄바꿈), **[📥 사진 모두 불러오기]**(`#b5prep.c5load`, 남색 단추, 종전 '이 목록 사진 모두 미리 준비'),
  최종 목록 = [전체 선택] · [전체 해제] + 개수 배지(`#c5pickN.on`). 5-3 의 [← 5-2](`toB2b`) 삭제. 프로그램 안에서는 [화면 테마] · [사진을 같은 창에서 보기] 를 숨기고(para-skin.css)
  늘 밝은 화면 · `cw.inWin`=0(para-skin.js — 새 창이 막히면 HTML 이 같은 창 칸으로). **릴리스 노트는 맨 위 한 줄 목록만**(소유자: '자세히' 이하 문구 삭제).
- **v14.1.7(소유자 2026-11-16)**: 측정 원 그리기 창 = 보이는 높이에 맞춤(프로그램 안 `--vh` 기준 — iframe 의 100vh 는 내용 전체 높이라 쓰지 않음) + 사진 양옆 ‹ ›(`glPrev` · `glNext`, ← →) =
  다른 예시 사진(`glDlgShow` · `glDlgStep`, 후보 = 5-3 목록의 흑백 있는 Defect). **색 = 프로그램 남색 · 초록 + 회색만**(박스 띠 = 남색, 켜짐 = 연한 초록, 이모지 · 보라 · 형광 연두 · 하늘색 테두리 빼기).
- **v14.1.8(소유자 검토 · 확정 2026-11-16)**: Defect 분석 두 탭의 **모든 목록 위 = 돋보기 검색 칸**(`lsHtml` · `lsBind`, 모든 열 값 + 사진 파일 이름, 여러 단어 = AND, Enter = 바로 · 입력 멈추면 0.3초 —
  5-1 이 10만 줄 넘으면 0.7초, Esc = 지움) + **☑ 고르기**(전체 선택 · 전체 해제 = 보이는 줄만, 배지 `☑ n / m개`, [처음엔 모두 ☑] = `LS.def` · `cw.lsDef` 기본 켬 — 5-3 최종 목록도).
  규칙 = **필터 · 검색에 맞고 ☑ 인 줄만 다음 단계 · CSV · 최종 목록**: 5-1 `s.pk`(Slot 마다 Uint8Array) → 5-2 `p.on2` → `c5Pool()`(5-2 보기 · 검색 · ☑) → 5-3 `pickList()` = `C5.items`(보기 · GL 범위 · 검색) 중 ☑.
  기본 탭: Step 3 · 4 목록 ☑(`P.pk`, ☐ = 흐리게 · 지도 회색 원 · ↑↓ 건너뜀 · [CSV 저장]에서 뺌), 쌍별 상세 표 ☑(`S.dpk`, CSV = 보이는 ☑). 5-1 숫자 열 검색은 숫자 단어일 때만(30만 줄 ≈ 0.4초, 글자 단어 ≈ 30 ms).
  5-1 사진 이름 검색 = Color 사진 + 그 Color 의 Gray 프레임(연결 없는 Defect 의 Gray 프레임은 5-2 부터 — 30만 개를 다 계산하지 않음).
- **v14.1.9(소유자 2026-11-17)**: **호기 설정 없이 캐시에서 찾기** — Batch Report 찾기 · KLA 자재 찾기에서 호기(장비 폴더)를 등록하지 않은 PC 도 [캐시에서만 찾기]로 찾는다(등록 0 이면 처음부터 켬).
  Batch: 캐시 모드 호기 격자 = 로컬 캐시에 든 호기(`batch_cache_machines` → `_cache_sources`, 'batchcache' 자리), `prepare_find(cache=True)`(캐시 단계는 작업 스레드)가 미등록 호기를 캐시에 적힌 폴더 문자열로 찾고
  `FIND_CACHE_FOLDERS` 로 그 폴더 바로 아래 Batch Report [원본 열기] 허용, 장비 단계는 여전히 등록 호기만. `cache_import` 는 **미등록 호기도 가져온다**(zip 의 폴더 그대로, 결과 `unregistered`; 종전 = 건너뜀 · 등록 0 이면 거부).
  KLA: 캐시가 없어도 체크를 잠그지 않음, `DesktopKla.allows` = 등록 폴더 + 로컬 KLA 색인의 장비 · 백업 폴더 안. 두 화면 모두 찾기 칸에 [OneDrive 에서 최신 캐시 받기](받을 수 있는 가장 최근 zip 을 바로 불러옴).
- **v14.1.10(#78, 2026-11-17)**: 5-3 최종 목록 엑셀 **[원본 이미지도 넣기]**(`#c5xlOrig`, `XLO` · `cw.xlOrig`, 기본 끔) — 켜면 Gray 프레임 열 뒤에 `XL_ORIG` 2열(Color 원본 · Gray 프레임 원본)을 넣는다.
  원본 = `xlOrig` 가 매칭 폴더의 파일 바이트 그대로(JPEG · PNG, 그 밖 형식만 같은 픽셀 PNG), `xlsxBlob` pics 의 `ext`. 끄면 종전 `XL_COLS`(Para `colorgray.FINAL_COLS` 와 같은 차례) 그대로.
  종전 엑셀 사진(Color · Gray Crop · Gray 프레임)은 **원본이 아니다**: Color = JPEG 다시 압축(0.88, 960×720 넘으면 줄임), Gray = 빨간 네모 · 측정 원을 그린 그림(프레임 1800×600 안).
  기본 탭 wafer map Defect 위치(±1 칸 밀림) 검토 보고 = `docs/AI_HANDOFF.md` v14.1.10 절(수정 전 — 소유자 지시 "보고부터").
- **v14.2.11(#80, 2026-11-18)**: Batch Report 분석 › Lot 추적 › **멈춘 이유 요약 = 레시피 · 호기 · Error 필터 + [목록 | 호기별 표]**(`BatchLot.tsx` `rz-filter` · `rz-grid`).
  엔진 payload Lot 에 `cx`=[원문, 호기, 레시피, wafer, Pass 못 함] · `sx`(작업자 중단 같은 꼴) — 호기 · 레시피 = **원인이 난 Batch Report**(`lotmodel` wafer `cause_attempt`, 직접 Error → 연쇄 순)의 것, 레시피 = `recipe_of`.
  `cz` · `sz` 는 그대로(합이 같음, `tests/test_reason_filter.py`). 예전 저장 결과(cx 없음)는 Lot 의 호기 · 레시피가 하나일 때만 그 값, 아니면 '(알 수 없음)'(`lotCx`).
  칸 · 줄을 누르면 위 Lot 목록 = 그 원문 + 고른 호기 · 레시피(`cxf`). 저장 결과 HTML(`batchsaved` · `lotreport`)에는 필터 없음(확인 전 — 앱만).
- **v14.2.12(#81, 2026-11-18)**: 위 필터 = **여러 개 고르기**(`MultiPick` 펼침 목록, 누름 = 고름/해제, 고른 것 색 + ✓, 단추에 'N개'). `fRcp` · `fMac` · `fErr` · `cxf.m` · `cxf.r` = `string[]`(빈 = 전체),
  같은 필터 안 = 합침(OR), 필터끼리 = AND.
- **v14.3.12(#82 후속, 소유자 2026-11-18)**: Defect 분석 wafer map = **웨이퍼 맵(Export Wafer Map) 기준**(종전 #50 ~ #69 계산 · 샘플 맵 · `sampleFit` · Notch 고르기 · 지름/Edge 입력 · 맵 파일 비교 **삭제**).
  그림 = Export 맵과 같은 모양(맨 위 줄 = 장비 Row 가장 작은 줄 rMin, 맨 왼쪽 = Col cMin), **Die 번호 = X = Col − cMin(왼쪽 0), Y = rMax − Row(아래 0)**('Wafer Map 수정하기' 탭 그림과 같은 읽는 법),
  범위 = ProductInfo `[ExportData] cMin~cMax · rMin~rMax`(없으면 s_DieLocation 범위). 장비 Col = floor(X / **XDieIndex**)(CustomerDiePitch 보다 먼저), Die = **s_DieLocation 만**(없으면 안 그림 — '300 mm 원 안' 규칙은 작은 die 에서 틀림),
  ~~불량 Die = reclassify ≠ 0 Defect 가 있는 Die~~(v14.3.14 에서 'Defect 있는 Die' 로 바뀜), 원 중심 = Wafer2Table 역변환(Params_WaferInfo Center 0 은 안 씀), **Flat Pos 3 = Notch 아래**(소유자 확인 — 다른 값은 '미확인'),
  모든 wafer map 오른쪽 위 태그 'Flat Pos · Notch'. 함수 `mapFrame` · `mapDie` · `mapGeom` · `toMap` · `flatTag` · `parseW2T`(rev6 HTML 10절). Lot 별 = Slot 마다 자기 cMin · rMax 로 맞춰 겹침.
  화면 · 목록 = 맵 번호, **장비 Col/Row 는 마우스 · 상세 창 · 리뷰PC 정보에만**. CSV · 엑셀 = 장비 번호 열 그대로 + 맵 번호 열 **추가**(소유자 "바꾸지는 말고 추가로": 최종 목록 `Die (맵 X, Y)` — Para `colorgray.FINAL_COLS` 도,
  5-1 · 결과 CSV `Die맵X` · `Die맵Y`, Step 3 상세 CSV 끝 `장비Col` · `장비Row`). 시험 `tests/test_wafer_map_basis.py`(가짜 숫자 · node). **실제 결과 폴더 · 맵 파일은 저장소에 넣지 않는다(소유자 — 구글 드라이브 자료 GitHub 금지).**
  업데이트 알림창: '지금 버전 · 공개 · GitHub 릴리스' 줄 삭제, 업데이트 내용 = `1. …` 번호 + 항목마다 첫 문장만(`desktop_appupdate._bullets` · `_one_line`) — 릴리스 노트는 짧은 한 줄 목록으로 쓴다.
- **v14.3.14(소유자 2026-11-19 "간단하게 defect 위치가 있는 die 는 다른 색 — 방금 로직은 삭제")**: wafer map Die 색 = **그 지도에 찍힌 Defect 점이 든 Die 만 연한 남색**
  (`ptDieKeys` · `DIE_DEF_ALPHA`, 점 = 그 지도의 opt.pts 그대로 — 필터 · 검색 · 영역에 따라 바뀜), 나머지 Die = 흰색. 지도 왼쪽 위 = □ Die · ■ Defect 있는 Die.
  v14.3.12 의 '불량 Die'(reclassify ≠ 0)와 v14.3.13 의 리뷰 확인(ScanLog VerifyDone · BadDies, `badDiesOf` · `parseScanLog`)은 **삭제**
  (Defect 과다로 중간에 멈춘 리뷰 전 Slot 에서 reclassify 가 판정이 아니었다 — Color+Gray 쌍 Defect 와 Gray 만 있는 Defect 가 섞임).
- **v14.3.15(#83, 2026-11-19)**: Defect 분석 필터(Contrast · Area · Width · Length) = **실제 값 그대로 비교**(`inR` 의 반올림 삭제, `exv` = 12 유효숫자로 계산 잡음만 정리),
  목록 · 정보 · CSV · 엑셀의 네 값 = `fv`(반올림 안 한 실제 값 — `f1`/`f2` 쓰지 말 것, `tests/test_exact_filter.py`). 좌표 · Box · GL 은 종전 자릿수.
  **Zone 고르기**(소유자 세션 지시, 같은 판): 필터 줄 [Zone](`fltZnHtml` · `f.zn`, 글 = `zoneLbl` = 번호 + Zones.ini 이름), 기본 탭 `znOptions`, 5-1 `#bigFltZn` · `bigZnFill`(facet 개수).
- **v14.3.18(소유자 세션 2026-11-22)**: 자동 분석 탭(CAMTEK) **자동 분석 호기 현황**(`BatchAutoPanel.tsx` `AutoMachines` · `autoTargets` — 등록 호기 × `configuration.last.targets`, 기간 · 검색어) +
  **[⚙ 자동 분석 호기 설정]**(`batchAuto.openBatchScope` → `para:batch-scope` → `Batch.tsx` 가 [가동률 조사 및 분석] 탭 · 조사 범위로). 조사가 끝나면 `para:batch-last-changed` 로 현황 다시 읽음.
  자동 분석 · 즉시 실행 = **지난 [조사 시작] 조건만**(화면 체크만 바꾸면 안 바뀜 — 4F 호기 캐시가 11-18 에서 멈춘 원인). 찾기 검색어 `.htm`/`.html` 무시(`wph._matches` `_EXT_TAIL`).
- **v14.3.17(#86, 2026-11-20)**: 5-3 엑셀 체크 이름 **[원본 이미지로 저장]**(종전 '원본 이미지도 넣기', `cw.xlOrig` 그대로). 켜면 Color 열 = Color 원본(`XL_CO`, `o.c=o.co`), 흑백 표시 열은 두고 Gray 프레임 뒤에 `XL_ORIG` 2열 = Gray Crop 원본(`cropPng(k.raw)`, 표시 없음 PNG) · Gray 프레임 원본(파일 그대로). 새 단추 **[🗂 최종 목록 사진 파일.zip 저장]**(`c5SaveZip`) = zip 안 `color/` · `gray/`(원본 바이트 `origBytes`, 같은 원본은 한 번) · `gray crop/`(원본 이름 + .png, Defect 마다, 이름 겹치면 `_2`). 원본 폴더에는 쓰지 않음.
- **v14.3.16(#84, 2026-11-19)**: 5-3 **[흑백 GL 측정] = 최종 목록(☑) 중 흑백 사진이 있는 Defect 만**(`glTargets` = `C5.base`(보기 · 검색, GL 범위 전) 중 `p.pick` && `glCan`, 종전 = `c5Pool()` 전체).
  ☐ 줄은 재지 않음, 단추 글 '흑백 GL 측정 (☑ 만)'. 시험 `test_defect_view_toggles.py` `test_gl_run_final_list_only` + `test_desktop_ui.mjs`.
- **v14.4.1(릴리스 2026-11-23, #89 후속 — 소유자 세션)**: Defect 분석 **Gray 위치 = 기본 · 대규모 같은 계산**(rev6 3절 `geo*`).
  `geoLoad`(두 모드의 Slot 읽기 — 대규모 `cgLoad`, 기본 `buildScan` → `dirFromFiles`) · `geoHit`(대규모 `cgDefGray`, 기본 `grayOf`). 종전 `locateGray` · `cgChoose` · `cgRect` · 기본 모드 '간단 모델' 삭제.
  프레임 크기 · 픽셀 = **레시피마다 Slot 파일에서**(실제 Slot 3장: 3168×1024 · 2848×1024 · 2048×2048, 0.385 ~ 1.69 µm): 크기 = 변환 offset(`tfSize`, −M·(W/2, H/2)) → s_FrameData frameSize → 3168×1024,
  Gray 픽셀 = 변환(`tfPix`) → s_FrameData → `RecipesInfo.ini` Scan2DPixelSize(**0.7708 의 출처**, 공칭) → 0.7698. 그림(`hitW`/`hitH`) · Crop 시야(`cgCropSize(c, gp, cp)`, Color 픽셀 = RecipesInfo ColorPixelSize 대체)도 그 값.
  목록 없음 = Gray 사진 이름 + **s_FrameData 먼저**(잰 위치) → Wafer2Table(이름 정수 좌표, 수 µm 다름). 변환 없음 = 레시피마다 가운데 모델. 번호 파일만 = 그 레시피 번호 → 큰 번호.
  **장비 프레임 기록**(Surface.flt frameIdx · xInFrame · yInFrame, `COLS` fi · xf · yf)이 있으면 그 프레임 · 픽셀(`geoRecHit`, s_FrameData 같은 recipe · frameIdx 중 Defect 좌표와 5 µm 안, 5-2 에서 `geoLoadFd`).
  **대규모 = ColorImageGrabingInfo.ini 없어도 됨**(종전 = Color · Gray 둘 다 '매칭 파일 없음'): Color = 사진 이름(`cgColorsFromNames`, 연결 = 기본 모드 `colorModel` · `linkColor`, `CG_HOW[4]`), Gray = Defect 좌표.
  Defect 의 Gray 는 늘 Defect 좌표(종전 대규모 = Color Fault — 실제 자료에서 같음). **기본 모드 새 창 = 대규모와 같은 창**(`photoWinOpen` + 자료원 `bigSrc` · `baseSrc` · `listSrc`, 칸 자료 `bigView` · `baseView`):
  한 창 재사용 · Color · Gray Crop · Gray 프레임 · 🔒 고정 · Defect 박스 B · ↑↓(기본 = ☑ 줄만) · Space ☑, **측정 원 없음(기본, 소유자)**, 종전 `openWindow` 삭제. 5-2 CSV 끝에 `Gray프레임크기` 열 추가(GrayPX/PY 열 이름 그대로).
  (Area µm² · Defect 박스 크기는 아래 v14.4.1 µm 절.) 시험 `tests/test_gray_geometry.py`(가짜 숫자 · node) + `test_desktop_ui.mjs`(기본 모드 새 창). 원본 HTML(ccr 브랜치)은 안 고침.
- **v14.4.1 µm · Defect 박스 · 크기 측정(소유자 2026-11-23, 같은 판)**: **Surface.flt 크기 값(area · BlobBreadth · BlobLength · Box) 단위 = Slot 기준 픽셀 = `RecipesInfo.ini` 첫 레시피 Scan2DPixelSize**
  (`sizePix(s)` — 레시피마다 아님: 실제 Slot(Recipe 1 x20 0.3859 · Recipe 2 x5 1.538)에서 x5 Defect 의 Box · Area 가 x20 픽셀 기준 3.9855 배로 적혀 있었다. 없으면 변환 · s_FrameData 의 가장 작은 번호 레시피 → 0.7708 '기본값'.
  기준이 'Recipe 1' 인지 '가장 작은 픽셀' 인지 미확인 — 바뀌면 `sizePix` 만). µm = 값 × 픽셀, µm² = 값 × 픽셀²(종전 0.7708 고정 → x5 Area 4배 · 2D+3D 4.8배 틀림).
  화면(소유자 시안 확정): 리뷰PC 정보 `Area:값 (µm²)` · `Width:값 (µm)` + Box Height 뒤 한 줄 띄우고 `µm 환산 픽셀`(rvText), 사진 정보 `Area (µm²)` · `Width (µm)`(괄호 = 장비 값) · `µm 환산 픽셀`(infoRows),
  목록 위 **`µm 환산 픽셀 : 계수`** 한 줄만(`pixLine` — Slot 마다 다르면 '값 (Slot n개)', `#…Pix` · bigPix · b5Pix · c5Pix). '찍은 레시피' 픽셀은 이 칸들에 **넣지 않음**(크기 측정 화면에만).
  **[µm 로 보기]**(`UM` · `cw.um`, 처음 = 켬, 필터 '값 범위' 끝 `umCkHtml`): 목록(Step 2 표 `data-umh` · 5-1 VA · 5-3 VC 열 5번째 'a'/'w') · 필터 · 정렬의 Area · Width = µm 또는 장비 값, 한 곳 = 모든 목록(storage 알림으로 기본 · 대규모 탭도),
  필터 숫자는 계수가 하나면 바꿔 적음(사람이 적은 글로 되돌아감 `dataset.umo`), 여럿이면 그대로 + 알림. Length · Box 는 늘 장비 값. CSV · 엑셀 열 그대로, `Area µm²` 값만 Slot 계수(`um2`).
  **'빨간 네모' → 'Defect 박스'**(소유자 이름 — 체크 · 범례 · B 키 안내 · 엑셀 열 'Gray Crop (Defect 박스)' · Para `colorgray.FINAL_COLS` 도), 크기 = Box × `boxK(d)`(µm 환산 픽셀 ÷ 찍은 레시피 픽셀 — 종전 x5 Defect 4배 크게),
  흑백 GL 측정(grayCrop · cgGL)도 같은 Box. **새 창 [크기 측정 (M)]**(`MZ` · `mz*`, 기본 · 대규모 새 창 같음): Gray 프레임 · Color 원본 픽셀, 처음 = Defect 크기의 약 6배가 보이게, 휠 64배 · 12배부터 픽셀 격자,
  직선 · 원(지름 · 넓이) · 사각형(가로 × 세로 · 넓이) · 옮기기(1~4), 점 끌어 고치기, Ctrl+Z, 0 = 전체, ↑↓ = 다음 Defect(측정 비움), Esc = 끝. 오른쪽 = 사진 픽셀 크기 두 줄(Gray = 찍은 레시피 `geoPix`, Color = PixelSizeX) ·
  측정 목록 · 참고 장비 값. **보기만(저장 없음, 소유자)**. Para [Color·Gray 매칭] 탭 계산(3168×1024 · 0.7696)은 안 바꿈(글만). 시험 `tests/test_um_measure.py`(가짜 숫자 · node) + `test_desktop_ui.mjs`(µm 체크 · 크기 측정).
- 엔진 다리 = `param_manager/defect_fs.py` + `webserver.py` `GET /api/fs/list · stat · file · walk`(토큰 헤더) + `Natives.defect_pick`(Windows 고르기 창 → 그 폴더만 읽기 뿌리).
  **읽기 전용**(scandir · stat · open rb 만, `tests/test_defect_fs.py` 가 쓰기 코드 없음을 확인) · 뿌리 밖 경로 거부('..' · 점/공백만 · '\\' · ':' · NUL) · 파일 64 MB 한도 · walk 200만 개 한도.
  브라우저 webkitdirectory '업로드'(50만 파일 ≈ 1시간)와 Windows Chromium 의 폴더 핸들 .ini 거부(파일 형식 정책 ini = DANGEROUS)를 둘 다 피한다.
- Color·Gray 매칭 + **최종 목록 CSV**: `cgm_csv`(`DesktopColorGray.final_csv`) → Wafer = CSV 매칭 폴더(전체 경로, 상대면 폴더 칸과 붙여 찾음) → `cgm_start` 가 CSV 의 Color 만(프로그램 매칭에 없으면 CSV 의 Gray 위치 = `colorgray.final_fallback`)
  → 화면이 사진 3장 더(`color_view` · `crop_mark` · `frame_mark`, HTML cgDefBox · cgCropCanvas · cgFrameCanvas 와 같은 그림) → `cgm_final` = `colorgray.build_final_workbook`(HTML 최종 목록 엑셀과 같은 열 `FINAL_COLS`).
  CSV 열 이름 = HTML `FL_HEAD` 약속(`tests/test_colorgray_final.py` 가 dist 의 HTML 과 대조).
- **업데이트가 먼저**(v14.1.1, 소유자 "프로그램 실행시 무조건 업데이트가 먼저"): 화면은 시작하자마자 `appupdate_check`, 시작 작업(Batch Report 지난 결과 불러오기 `batch_restore` ·
  자동 분석 타이머)은 `AppUpdate.updateGate()` 가 열린 뒤에(새 버전 없음 · 확인 실패 · 소스 폴더 · [나중에] · 15초). 엔진 `appupdate_apply` 는 다른 작업이 돌아도 받는다
  (app.new 준비만, 같은 업데이트 두 번만 'appupdate' 자리가 막음), 알림 창 단추도 진행 중 작업으로 잠그지 않는다(`tests/test_update_first.py`).
- 업데이트: `desktop_appupdate.VERSION_PAT` = v13 이후 판 태그 전부(v14 부터). 설치된 v13.0.2 이하는 v13.x.y 만 찾으므로 **v13.0.3 다리 판**(`version_v13`, 같은 규칙)을 거쳐 v14 를 받는다.

## v13 (브랜치 `version_v13`, 2026-11-10~) — 가장 먼저 읽을 것

- 계획 · 소유자 결정 = `docs/V13_계획.md`(4-1 · 11 · 12절이 최신). **우리가 만든 exe 를 배포하지 않는다**(v12.9.30~32 zip 이 Defender 평판 판정에 막힘).
  실행 = 동봉 python.org embeddable Python 이 `.py` 소스를 그대로 실행, 화면 = Edge 앱 창(127.0.0.1 로컬 서버), 업데이트 = **GitHub 릴리스 태그 zip 메인 · OneDrive 보조**.
- **원칙 예외(소유자 확정 2026-11-10)**: 런타임 인터넷 금지의 예외는 **업데이트 확인 · 소스 zip 받기 때 github.com 의 이 저장소 하나**뿐(TLS 검증 필수 · 토큰 없음 · 실행 파일 들어 있으면 거부 · 받기는 버튼 때만). 그 밖은 계속 금지.
- **tkinter 판 삭제**(equip_app · app · batchreport_ui · theme · refresh · updater_bat · run.py · .bat 전부), Tauri(`frontend/src-tauri`) · PyInstaller 빌드 삭제. 아래 tkinter · Tauri · exe 관련 절은 **v12 까지의 기록**이다(v12 는 `version_v12` 에 보존).
- `.bat` · `.ps1` · `.vbs` · `.cmd` 파일을 저장소에 다시 넣지 말 것(#31 · #58 `Trojan:Script`). 배포 파일(`deploy.files`) 전체에 배치 명령 문구 금지.
  **예외(소유자 결정 2026-11-11, #64 · 2026-11-23 v14.4)**: 설치 zip 맨 위의 실행 단추 `AOI_Manager.bat` · `AOI_Manager_Mini.bat` 둘(종전 `Camtek_AOI_manager.bat` 하나, 각각 `@echo off` + `start "" "%~dp0python\pythonw.exe" "%~dp0AOI_Manager.pyw"` [+ ` --mini`]) — `tools/build_install.py` 가 zip 에만 써 넣는다(저장소 · 업데이트에는 없음, `tests/test_build_install.py`). 명령을 늘리지 말 것.
- 구조: 시작 `Camtek_AOI_manager.pyw`(app.new 교체 · 경로) → `param_manager/launcher.py`(중복 실행 · server.json · Edge 창) → `webserver.py`(127.0.0.1, `/api/send` · `/api/events`(SSE) · `/api/native` · `/api/upload`)
  → 엔진은 v12 그대로(`desktop_boot` · `desktop_ipc.serve`). Windows 기능 = `winnative.py`(고르기 창 · Edge · 트레이 · 바로가기). 화면 연결 = `frontend/src/desktop.ts`(fetch + EventSource).
  업데이트 = `desktop_appupdate.py`. 배포 파일 목록 = `deploy.py` **한 곳**(설치 zip · 업데이트 · `tests/test_deploy_files.py`). `frontend/dist` · `vendor/` 는 커밋한다 — 화면을 고치면 `cd frontend && npm run build` 결과도 커밋(CI 가 확인).
- 릴리스: `param_manager/__init__.py` `__version__` 을 올리고 `docs/release_notes/v{버전}.md` 를 넣어 `version_v13` 에 push → `.github/workflows/v13.yml` 이 시험 · dist 확인 · 설치 zip(PSF 서명 확인 · Defender 검사) · Release 생성.
  업데이트 적용 = **다음 실행 때 교체**(소유자 2026-11-10 — 회사에서 쓰는 AOI Recipe Verification 과 같은 방식): 받은 판은 `app.new` 로 두고 화면이 '종료 후 다시 실행' 창을 띄운다. 프로그램이 스스로 재시작하지 않는다.
  시작 파일(`Camtek_AOI_manager.pyw`)은 업데이트로 바뀌지 않는다(실행 중이라 잠김) — 바꿔야 하면 새 설치 zip.
- 아이콘(#65) = `param_manager/data/para_icon.ico` 하나: 바로가기 · 트레이 + 화면 favicon(`frontend/public/favicon.ico` 복사본 → dist). 그림을 바꾸면 둘 다(`tests/test_app_icon.py`).
- 시험: `tests/test_*.py` 하나씩(`PYTHONPATH=vendor` 가능) + 화면 `PARA_TEST_NODE_MODULES=/opt/node-tools/node_modules CODEX_PRIMARY_RUNTIME_PYTHON=python3 node tools/test_desktop_ui.mjs`(진짜 로컬 서버).

Camtek AOI 장비의 PI/RDL 코어 파라미터를 호기별로 관리하는 한국어 오프라인 데스크톱
프로그램(Python/tkinter). 기존 Excel(.xlsm)+VBA 도구를 대체.
현재 공통 작업 브랜치: `version_webview` (사용자 지정; 다른 브랜치 수정 금지)
(**3차 재설계: 저장 폴더 기준 구조**. 설계/인수인계: `docs/재설계_저장폴더_구조.md`.
이전 단계: `docs/AOI_구현_진행.md`).

## Claude / ChatGPT 공통 작업 시작

### version_webview 통합 브랜치 (2026-09-21) — 계획 A 최종 완성 작업

- **목적**: 계획서(`docs/Para_version_rev1_master_plan.html`) 기준으로 두 브랜치의 완성분을
  하나로 합쳐 **여기서 계획 A(Tauri+React 웹 UI 개편)를 최종 완성**한다.
  · `version_rev1` = 계획 A 골격(Tauri/React frontend + `desktop_*` IPC 어댑터 + 시험 패키징).
  · `claude/ux-bento-navy-lime` = 계획 B 완성분 + 최신 배치 엔진(lot 재정의·10지표)·theme·
    wph_html·HTML 뷰·net use 제거 등 tkinter 최신 기능.
- **병합 방식**: `version_rev1`을 베이스로 `claude/ux-bento-navy-lime`을 merge(분기점 `28c805f`).
  rev1은 분기 후 배치 파일을 손대지 않아 최신 배치 엔진이 깨끗이 들어왔다(충돌=CLAUDE.md만).
- **통합 후 필수 정합 작업**: 새 배치 엔진은 **10지표(M07 폐지)·lot 기준·summary 키 재명명**
  (`Batch(리포트) 수`·`Lot 수`·`이슈 발생 Lot 수`·`재스캔 Lot 수`)이라, 이를 소비하는
  `desktop_batch.py`와 frontend(`main.tsx`의 M07 지표·구 summary 키)를 최신 엔진에 맞춘다.
- 잔여(계획서 A2~A6): 양식 만들기·자동 감시·트레이·Recipe 값 업데이트/이력 웹 UI, Windows
  native 빌드·실기·배포. Windows/실기 게이트는 이 리눅스 환경에서 검증 불가 — 코드/테스트만.

### 설치 zip 이 `Trojan:Script/Wacatac.F!ml` 로 막힘 → 엔진에 배치 스크립트 문구를 넣지 않음 (2026-11-10, 이슈 #58, v12.9.32)
- v12.9.31 도 막힘, 위협 이름 = `Trojan:Script/Wacatac.F!ml`(스크립트 판정 · 파일 = zip). zip 에 스크립트 파일은 없지만 엔진 `_internal/param_manager/updater.pyc` 에 tkinter 판 교체 .bat 문구
  (`@echo off` · `ping -n` · `start ""` · `del "%~f0"`)가 문자열 상수로, `desktop_swap.pyc` docstring 에 같은 명령이 들어 있었다(#31 에서 막힌 `web_update.bat` 모양). → 가장 유력한 원인(확인 전 — v12.9.29 에도 있었음, ML 점수 경계 추정).
- `updater.py` 의 `_write_bat` · `local_target_path` · `build_swap_script` · `backup_path_for` 를 **`updater_bat.py`(tkinter `equip_app` 전용)** 로 옮김. 엔진(`desktop_appupdate`)은 `updater` 만 import.
  **엔진 진입점에서 닿는 모듈에 배치 · 스크립트 명령 문구(docstring 포함)를 넣지 말 것** — `tests/test_sidecar_no_scripts.py`(AST 로 진입점 import 를 따라가 zip 의 param_manager pyc 목록과 같은 70개를 검사).

### 설치 zip 이 Windows Defender 에 막힘 → PyInstaller 실행기를 소스에서 빌드 (2026-11-10, 소유자 세션 지시, v12.9.31)
- v12.9.30 zip 다운로드가 Defender 에 막힘(소유자). v12.9.29 와 비교하면 엔진 exe 는 버전 정보 16 byte 만 다르고 Tauri exe · 우리 pyc 5개만 바뀜 → 코드가 아니라 **PyInstaller 기본(prebuilt) 실행기**의 평판 기반 ML 오탐으로 판단(확인 전 — 위협 이름 · 경로는 소유자에게 요청).
- **v12.9.31 도 막힘(위협 `Trojan:Win32/Wacatac.B!ml`), v12.9.29 는 받아짐** → 엔진(실행기) 추정은 틀림. 앱 exe 는 `.rdata` 의 brotli 압축 frontend 자산만 달랐다.
  v12.9.32: `frontend/src-tauri/Cargo.toml` tauri `default-features = false` + 기본값에서 **`compression` 만 뺌**(자산을 압축 없이 넣음, Cargo.lock 에서 brotli 빠짐). 기본 기능 목록을 바꿀 때 이 줄도 같이 볼 것. 효과는 확인 전.
- `build-desktop.yml`: `PYINSTALLER_COMPILE_BOOTLOADER=1` + `pip install --no-binary pyinstaller` 로 실행기를 runner 에서 컴파일, 다음 단계가 `run.exe` SHA-256 을 로그에 남긴다. **prebuilt 휠로 되돌리지 말 것.** `--debug noarchive` 는 그대로.

### Batch Report 자동 분석이 예약 시각에 안 돌던 것 (2026-11-10, 이슈 #54, v12.9.30)
- 자동 분석(CAMTEK Batch Report · KLA 캐시)의 1분 타이머는 `Batch.tsx` 안에 있다. `main.tsx` 는 KEEP 화면을 **처음 방문해야** 만들었으므로 그 탭을 안 열면 영영 안 돌았다.
  → `main.tsx mountBatch()`: `configuration.auto.enabled` 면 시작 때 · 1분 확인 · `para:batch-auto-changed`(BatchAutoPanel 저장 뒤) 때 `Batch Report 분석` 을 숨긴 채 만든다. 타이머를 다른 곳으로 옮기지 말 것.
- 자동 실행이 실패하면 `autoBlocked` 가 영구 true 였다 → 이제 시각(ms): `AUTO_RETRY_MS`(30분) 뒤 다시. 엔진은 실패도 `record_run` 하므로 하루 단위 주기는 다음 예약 시각까지 기다린다.
- 트레이 상주 = 파라미터 · Commonality · **Batch 자동 분석**(`watch_status.batch` = `DesktopBatch.auto_enabled()`). 툴팁 `· Batch Report ✓/✗`.

### Color · Gray 매칭 좌표 기준 = wafer map 직사각형 좌측 하단 (0,0) (2026-11-09, 이슈 #49 후속 2, v12.9.30)
- 소유자 설명: "wafer map 에서 모서리 쪽에 가상의 직사각형으로 map 을 꽉 채웠을 때 좌측 하단부터 0,0". Fault 좌표가 이 기준이고 Gray 프레임 위치는 장비 chuck 좌표일 수 있다(확인 전).
- `plan_wafer`: `COORD_MODES` = 그대로 / 좌측 하단 원점 / 좌측 하단 원점 · Y 반전 / Y 반전. 그대로로 다 맞으면 끝, 아니면 `frames_rect`(프레임 네 모서리를 변환 정방향(`_forward`)으로 chuck 좌표에 놓은 직사각형)로
  `map_xy` 를 시험해 가장 많이 맞는 것(동점이면 앞 것). record `coord` · `plan_wafer.last_coord` → `cgm_start` wafer `coord` · `diagnosis.coord` → 진행 기록.

### Color · Gray 매칭 = 전부 매칭 실패 대책 + 진단 (2026-11-09, 이슈 #49 후속, v12.9.29)
- 증상: v12.9.28 에서 폴더는 찾는데 Color 사진이 전부 매칭 실패. 실자료를 못 봐서 원인은 확인 전 — 원 v16 이 가정한 형식과 다를 수 있는 곳을 모두 너그럽게 함:
  `_inside(wafer, name, names)` = 목록의 전체 경로 · 다른 대소문자 → 폴더 안 같은 이름(폴더 밖 경로는 계속 거부) · `parse_frames` 구분자 `, ; 탭` ·
  `choose_frame` = 프레임 이름에 `.t.<번호>` 가 없거나 그 레시피 프레임이 없으면 전체 프레임에서 · `parse_transform` 키 정규화(`scanx`/`scany`, 쉼표 허용, `;` 주석, 없으면 ValueError) ·
  `transform_files`/`transform_for` = 레시피 번호 파일 → 공통 `.ini` → 첫 파일.
- `colorgray.diagnose(wafer, failures)` → `cgm_start` wafer `diagnosis`(이유별 수 · 변환 파일 · 프레임 수/레시피 · 가장 가까운 프레임의 Gray 픽셀 좌표) → `ColorGray.tsx` 진행 기록 '진단' 줄.

### Color · Gray 매칭 변환 파일 = `frameToChuckPlane.ini` (2026-11-09, 이슈 #49, v12.9.28)
- 실제 장비 폴더의 변환 파일 이름은 `frameToChuckPlane.ini`. 종전 정규식 `^frametochuckplane\..+\.ini$` 는 가운데 `.<번호>` 가 있어야 맞아서 이 파일을 놓쳤다(원 v16 프로그램 이식 때의 이름 가정).
- `colorgray.TRANSFORM_NAME = "frameToChuckPlane.ini"` 를 먼저 찾고(대소문자 무시), 없으면 `TRANSFORM_RE = ^frametochuckplane(\..+)?\.ini$` 로 예전 이름도 받는다. `missing_files` · 화면 문구도 `frameToChuckPlane.ini`.

### Color · Gray 매칭 Wafer 폴더 찾기 = 폴더 목록 1번 · 긴 경로 · 링크 폴더 (2026-11-09, 이슈 #48, v12.9.27)
- 증상: 네트워크 드라이브의 폴더에 세 파일이 있는데 "Wafer 폴더를 찾지 못했습니다". 소유자 PC 를 못 봐서 원인은 확정 못 함(확인 전) — 가능성 셋을 모두 고침:
  ① 260자 안팎의 긴 경로에서 파일마다 `Path.exists()`(stat)가 '경로 없음'으로 실패 ② NAS 의 대소문자 다른 이름 ③ DFS · NAS 링크 폴더가 reparse point 라 `is_dir(follow_symlinks=False)` 에서 빠짐.
- `colorgray.file_names`(scandir 1번 → {소문자: 실제 이름}) · `missing_files` · `wafer_file` · `transform_file(p, names)`(#49 부터 `frameToChuckPlane.ini` 먼저, 대소문자 무시) · `long_path`(Windows 에서 240자 이상이면 확장 경로 접두).
  원본 열기(`_text`, `cgm_read`)도 `long_path` 를 쓴다. `child_dirs` 는 링크를 따라간다(고리는 `seen` · `max_depth` 가 막음). 못 찾으면 `cgm_scan` 응답 `diagnosis`(없는 파일 · 파일/폴더 수 · 경로 길이)를 화면 알림에 붙인다.

### Lot 고르기 = 레시피 탭 · Lot History 슬롯 = Lot 전체 Wafer ID 짝 (2026-11-09, 이슈 #44, v12.9.26)
- `BatchFind.tsx` ③ Lot 고르기: 레시피 칩(여러 개) 대신 **레시피 탭**(`role=tablist` "Lot 레시피 탭", [전체] + 레시피마다, `gr` = [] 또는 [레시피 하나]) +
  `이 탭 Lot 전체 선택` 체크(보이는 Lot 전부). Lot 줄 `order` 는 첫 Batch Report 시작 시각(`R.s`) 순으로 정렬. Lot 박스 머리 `.bv .groups .group>.gh` = `var(--navy)` 바탕 · 흰 글자(styles.css 끝 #44 블록).
- `lotmodel.resolve(lot_slots=)`: 슬롯을 모르는 행(25행이 아닌 표의 실제 Wafer ID, 예 1장 스캔)은 묶음 안 → **같은 Lot 의 다른 묶음**(`build` 가 `id_slot_map` 으로 모음) 순으로
  Wafer ID → 슬롯을 찾아 `S02` key 로 둔다(wafer `slot` 도 key 에서). 그래서 Lot 창 오류 지도 · wafer 취합 · 찾기 취합에서 같은 슬롯 행에 맞춰진다. 종전 `ID:<id>` key 로 저장된 사람 선택은 그 wafer 에 더는 맞지 않는다(확인 전).

### 자동 분석 KLA 탭 · 다음 실행 기준 · KLA 찾기 = Batch 찾기 모양 (2026-11-09, 이슈 #43, v12.9.25)
- `BatchAutoPanel.tsx` 안 탭 [CAMTEK · Batch Report] / [KLA · KLA 캐시](주기 · 시각 · 켜기는 공통). config `kla_auto` · `kla_cache_publish`(`config_set_batch_auto{kla, kla_publish}`,
  `auto_state.kla/kla_publish`). 실행 = `Batch.tsx launch(…, kla)` 가 Batch Report 뒤 `klaAuto`(kla_cache_build → kla_cache_publish), Camtek 지난 조건이 없으면 `launchKlaOnly`
  → `kla_cache_build{record:true}`(엔진 `Session._kla_cache_build` 가 `batch.record_run` — 안 남기면 매분 다시 돈다).
- **다음 실행 기준**: 켜거나 주기 · 시각을 바꾸면 `batch_schedule_set`(지금 시각) — `next_batch_run(since=)` 은 since 가 마지막 실행보다 나중이면 since 뒤 첫 HH:MM(시각 없으면 바로).
  하루 단위 주기에는 backoff 를 곱하지 않는다(일부 오류가 이어지면 하루 1회가 8일 뒤로 밀렸다). 게시 · KLA 체크만 바꾸면 since 를 고치지 않는다.
- `Kla.tsx` 찾기 = `<div className="bv kla-find">` 안에 Batch 찾기와 같은 `mhead` · `mgrid compact` · `mbox` · `scope-row` · `tgl2` · `go`(CSS 는 `.bv` 것을 그대로 씀).
  [찾을 곳] radio 대신 `KLA 캐시에서만 찾기` 체크(`cacheOnly`, 정하지 않았으면 장비 미등록 + 캐시 있음일 때 켬). 캐시 모드의 장비 격자 = `cache.machines`(엔진 `kla_search{source:'cache', machines}`).

### KLA 자재 찾기 화면 정리 (2026-11-06, 이슈 #41, v12.9.24)
- `Kla.tsx` KLA 캐시 상자 = `<details class="kla-cache">`(처음 접힘, localStorage `para.kla.cacheOpen`). KLA 화면 CSS 는 `.kla` 범위(styles.css 끝 #41 블록) — `.bv` 범위의 `.cache-drop*` 은 KLA 에 안 먹는다.
  radio · checkbox 는 `.kla-opt`(16px, 전역 `input{width:100%}` 를 덮음). 화면 문구는 핵심만(소유자 지시) — 긴 설명을 다시 늘리지 말 것.

### KLA 자재 찾기 캐시 = Camtek 캐시와 같은 방식, OneDrive 같은 폴더 · 다른 이름 (2026-11-06, 이슈 #40, v12.9.23)
- 엔진 `desktop_kla.py`: `cache_build`(등록 장비 + 백업본 설정 → 날짜 · Lot · 슬롯 **폴더 이름만**, 로컬 `{로컬}/KLA캐시/KLA색인.json` schema 1
  `{updated_at, sources:[{machine, path(장비 폴더), backup, dates:{YYYY-MM-DD:{mtime, read_at, lots:{Lot:[슬롯 폴더 이름]}}}}]}`).
  다시 읽기 규칙 = 날짜 폴더 mtime 이 같고 오늘−`KLA_REREAD_DAYS`(3)일보다 오래된 날짜만 재사용(새 슬롯은 Lot 폴더에 생겨 날짜 폴더 mtime 이 안 바뀜).
  읽지 못한 장비 · 불러온 장비의 예전 색인은 지우지 않는다. `search{source:'cache'}` = 색인만(결과 모양 같음, `cache_at`).
- 게시 `cache_publish` = 로컬 Temp 에서 zip(`KLA색인.json` + `manifest.json` kind=kla) → `캐시공유/KLA_캐시_YYYYMMDD_HHMMSS.zip` 1번 복사 + `KLA캐시정보.json`(최근 3개).
  **Camtek 의 `BatchReport_캐시_*.zip` · `캐시정보.json` 과 이름으로 구분**(소유자 지시: 경로 동일, 구분되게) — 서로의 파일을 지우거나 고치지 않는다(`tests/test_kla_cache.py`).
  `cache_share_list`(KLA캐시정보.json 만) · `cache_share_import`(Temp 복사 · 크기 · SHA-256 확인 → `merge_index`: (장비, 폴더, 날짜) 겹치면 read_at 나중 것). OneDrive 쓰기 없음. #39 원칙 그대로.
- IPC `kla_cache_build`('kla'+'equipment') · `kla_cache_publish` · `kla_cache_share_list`('klashare') · `kla_cache_share_import`, `kla_search` 에 `source`. `kla_state.cache` = 요약.
- 화면 `Kla.tsx`: KLA 캐시 상자([OneDrive 에서 불러오기] · [🛠 개발자 기능] › [캐시 갱신] · [OneDrive 에 게시]) + 찾을 곳(장비 폴더 / KLA 캐시). 장비 미등록 PC 는 캐시가 있으면 기본 = 캐시.
- 이 zip 은 리뷰 전용 HTML(브랜치 `version_TB500_review`, 계획서 `docs/TB500_review_계획.md`)이 KLA 호기를 찾는 데 쓸 예정 — 형식을 바꾸면 그쪽도 같이.

### Batch Report 캐시 OneDrive 공유 + 자동 분석 설정 이동 + 저장 폴더 = docs 상위 (2026-10-30, 이슈 #39, v12.8.23)
- **캐시 공유 폴더 = 저장 폴더(docs) 옆 `캐시공유/`**(`desktop_batch.cache_share_dir`, `프로그램/` 과 같은 형제 규칙). 개발자 = Batch Report 분석 › [🛠 개발자 기능] ›
  [OneDrive 에 게시](`batch_cache_publish`) 또는 자동 분석이 끝나면 자동 게시(체크 `batch_cache_publish`, 자동 분석 · ▶ 즉시 실행 뒤 `Batch.tsx launch(publish)`).
  zip 은 **로컬 Temp 에서 만든 뒤 1번 복사** + `캐시정보.json`(이름 · 크기 · SHA-256 · 호기 · 수) **직접 1번 쓰기**(공유 폴더에 임시 파일 금지), 최근 `CACHE_SHARE_KEEP`=3 개만 남기고
  우리 이름(`BatchReport_캐시_YYYYMMDD_HHMMSS.zip`)의 목록 밖 zip 은 지운다(남의 파일은 그대로).
- 사용자 = [OneDrive 에서 불러오기](`batch_cache_share_list` — 캐시정보.json 만 읽음, 누를 때만, 쓰기 없음) → 고르기 → `batch_cache_share_import{name}`:
  로컬 Temp 로 복사 · 크기 · SHA-256 확인(동기화 덜 된 파일 거부) → 기존 `cache_import`(#29, zip 은 풀지 않고 안의 JSON 만) → Temp 삭제. **OneDrive 에 쓰지 않는다.**
  끌어 넣기 · [zip 찾기…] 가져오기는 그대로 둔다. **종전 로컬 [캐시 압축 파일 만들기 (zip)](`batch_cache_export`, `배치분석/내보내기/`)는 삭제**(소유자 지시) — zip 형식은 `_build_cache_zip` 이 그대로 만든다.
- 보안 검토(소유자 요청, 2026-10-30): 새 프로세스 · 스크립트 · 인터넷 · 자격 증명 없음, zip 안은 JSON 뿐이라 Defender 오탐 유형(net use · .bat · MOTW exe)과 무관. 공유 폴더 쓰기는 게시 1회당 zip 1 + json 1.
  이 원칙(로컬에서 만들고 1번 복사 · 받는 쪽은 쓰지 않음 · 풀지 않음 · SHA-256 확인)을 바꾸지 말 것(`tests/test_cache_export.py`).
- **Batch Report 자동 분석 설정 = CAMTEK › 자동 분석 및 취합 › [Batch Report 자동 분석] 탭**(`BatchAutoPanel.tsx`, 설정의 'Batch Report 분석 주기 설정' 탭은 삭제).
  다른 화면에서 이 탭을 열 때는 `batchAuto.ts openBatchAutoSettings()`. 엔진 요청은 그대로 `config_state` · `config_set_batch_auto`(+ `publish`).
- **저장 폴더 지정 = OneDrive 공유 폴더(docs 의 상위)를 고른다**(`desktop_config.resolve_save_dir`): 바로 아래 `docs` 가 있으면 그 docs, 고른 폴더가 이미 저장 폴더(공유 문서가 있음 · 이름 docs)면
  그대로(종전 설정 호환), 그 밖의 새 폴더면 그 안에 `docs` 를 만든다(확인 전 해석). config `save_dir` 은 **계속 docs 경로**라 다른 기능은 바뀌지 않는다. 화면 안내 = `share_paths`(공유 폴더 · 프로그램 · 캐시공유).

### Batch Report 대량 자료 = 호기 10대 × 호기당 5천 개 기준 (2026-10-22, 이슈 #38)
- 소유자 실제 규모: 호기 25대+, 호기당 Batch Report 약 5천 개, 한 번에 10대 정도 조사(= 5만 개 · wafer ~120만 행). 성능 · 메모리 시험은 이 규모로 한다(4천 개 시험은 부족 — 소유자 지적).
- `wph.normalize_key` · `wph.safe_field` · `wph_status.classify` 는 결과를 기억한다(순수 함수 유지 필수 — 입력 외 상태에 따라 결과가 바뀌는 코드를 넣지 말 것). 큰 openpyxl 시트는 셀마다 서식 객체를 만들지 말고 첫 셀 `_style` 을 복사.

### AOI 장비 호기 루트 = 네트워크 드라이브에서 자동 찾기 · 일괄 등록 (2026-10-22, 이슈 #36)
- 설정 › AOI 장비 호기 루트 › CAMTEK `🔎 네트워크 드라이브에서 호기 자동 찾기`(`AoiDriveScan.tsx`): NAS 드라이브를 고르면 `config_scan_aoi_drive` 가 **바로 아래 폴더 이름만**
  (scandir 1번, 더 아래로 안 들어감, 쓰기 없음) 후보로 주고, 고른 것을 `config_add_aoi_roots` 로 한꺼번에 등록(한 대씩 등록과 같은 `_aoi_write`). NAS · 원본에 쓰는 코드를 넣지 말 것(소유자 지시).

### AOI 장비 호기 루트 등록 = 메모(장비 IP)에서 호기 고르기 (2026-10-20, 이슈 #35)
- 설정 › AOI 장비 호기 루트(CAMTEK · KLA) 등록 줄의 `메모(장비 IP)에서 고르기`(`MemoPick.tsx`)가 이름 칸만 채운다(폴더는 사람이). 목록 = `config_state.memo_machines`
  (`desktop_config.memo_machines` — `장비 IP 주소.xlsx` 읽기만, 서명 같으면 캐시). 회사 탭에 맞는 장비종류 → 미지정 순, 다른 회사 · 이미 등록한 호기는 뺀다.

### Batch Report 자동 분석 실행 시각 · 즉시 실행 + '감시' → '분석 및 취합' (2026-10-14, 이슈 #33)
- 자동 분석 주기가 하루 단위(24 · 48 · 168시간)면 실행 시각 `batch_time`("HH:MM", 5분 단위)을 정할 수 있다. 다음 실행 = 마지막 실행 + (주기 − 1일) 뒤의 첫 그 시각
  (`desktop_batch.next_batch_run`). 시각이 없거나 시간 단위 주기면 종전(마지막 실행 + 주기). [▶ 즉시 실행] = 자동 분석 켜짐과 무관하게 지난 조사 조건으로 한 번(`batchAuto.ts` → `Batch.tsx runLast`).
- 화면 · 알림 · 트레이 문구는 '감시' 대신 **'분석 및 취합'**(탭 `자동 분석 및 취합`). 새 문구에도 '감시'를 쓰지 않는다. 단 기존 파일 · 폴더 · 잠금 이름(`감시설정.json` · `자동감시\` ·
  `감시로그.txt` · `감시대상_Lot계획.xlsx` 등)은 기존 데이터 · 다른 PC 와의 공유 때문에 그대로 둔다.

### 맨 위 탭 = CAMTEK · KLA · 설정 · 메모 + KLA 설정 · Defect 이미지 백업본 (2026-10-13, 이슈 #32)
- 맨 위 탭(`main.tsx` `TOPS`) = CAMTEK · KLA(회사 묶음 — 아래 기능 탭 줄) · 설정 · 메모(`COMMON`, 회사와 무관한 공통 탭 — 기능 탭 줄 없음).
  새 Camtek 기능은 `VENDORS.CAMTEK`, KLA 기능은 `VENDORS.KLA`, 회사와 무관한 탭만 `COMMON`.
- KLA 장비 폴더 등록 = **설정 › AOI 장비 호기 루트 › KLA**(하위 탭 CAMTEK / KLA, `KlaSettings.tsx`). KLA 자재 찾기 화면에는 등록 화면이 없다(요약 + 설정 이동).
- **Defect 이미지 백업본**(Camtek 'Scanresult 백업본'의 KLA 판): KLA 는 Scanresult 폴더 없이 장비 폴더 아래 날짜 폴더에 Defect 이미지 · 결과를 두므로
  이름 규칙으로 백업을 찾지 않고 **장비마다 백업 폴더를 등록**(`kla_backups`, 구조는 원본과 같음)하고 `kla_backup`(기본 켬)으로 켜고 끈다.
  KLA 폴더를 찾는 새 기능도 이 설정을 따른다(`DesktopKla.roots()` 의 `backups` + `backup_on`), 화면은 `KlaBackupBar` 로 범위를 보여 준다.

### CAMTEK / KLA 회사 탭 + KLA 자재 찾기 (2026-10-13, 이슈 #30)
- 기능 탭 위에 **회사 탭**(`main.tsx` `VENDORS`): CAMTEK = 지금까지 만든 탭 전부, KLA = KLA 장비 기능(지금은 `KLA 자재 찾기`). 회사는 지금 탭에서 정해지므로
  새 KLA 기능은 `VENDORS.KLA` 에, Camtek 기능은 `VENDORS.CAMTEK` 에 넣는다.
- KLA 폴더 구조(사용자 제공): `{장비 폴더}\{YYYY-MM-DD}\{Lot}\{YYYY-MM-DD-HH-MM}_{슬롯}\`(Defect `.jpg`, `{Recipe}_{Lot}_{Wafer}.001` · `.pass`).
  `desktop_kla.py` 는 **폴더 이름만** 본다(장비 읽기 전용, 파일 안 엶). 등록 = 이 PC 설정 `kla_roots`({이름: 경로}), 상위 폴더를 등록하면 한 단계 아래를 장비로.
  [폴더 열기] 허용 = 등록한 KLA 폴더 안의 폴더만(`DesktopKla.allows`).

### Batch Report 캐시 공유 = 개발자 기능 zip 만들기 + 끌어 넣어 가져오기 (2026-10-13, 이슈 #29)
- 화면 `Batch.tsx` 조사 범위 아래 `Batch Report 캐시 가져오기` 영역(모든 사용자): [OneDrive 에서 불러오기](#39) + 캐시 zip 을 **창에 끌어 넣으면** 자동으로 가져온다 + [zip 찾기…].
  [🛠 개발자 기능]을 누르면 그 아래에 [OneDrive 에 게시](#39 — 종전 로컬 내보내기 버튼은 삭제)가 열린다. 가져온 호기는 조사 범위에 골라 둔다.
- 끌어 넣기: Tauri 셸이 `WindowEvent::DragDrop` 을 받아 페이지가 등록한 채널(`drop_connect`)로 `{kind: enter|leave|drop, paths}` 만 넘긴다
  (`desktop.ts` `onFileDrop`). Batch Report 화면이 보일 때만 받고 첫 `.zip` 만 쓴다. HTML5 drop 은 경로가 없어 안내만.
- 엔진 `DesktopBatch.cache_import{path}` / IPC `batch_cache_import`('batch' 슬롯 — 조사 · 찾기와 동시 실행 안 함). zip 은 읽기만, 장비 접근 없음.
  manifest(schema 1, cache_schema = `batchreport_store.SCHEMA`) 확인 · 파일 수/크기 한도. **호기 이름으로 짝**(이 PC 에 없는 호기는 v14.1.9 부터 건너뛰지 않고 zip 의 폴더 그대로 — [캐시에서만 찾기]가 찾음),
  폴더는 이 PC 의 그 호기 Report 폴더로 옮겨 적음(같은 경로 → 같은 마지막 폴더 이름(하나일 때) → 기본 폴더). 같은 파일 이름이 이미 있으면 **이 PC 것 유지**,
  없는 것만 더함. 사람 선택(`사람선택/`)은 PC 마다 따로라 가져오지 않음.
- 새 캐시 파일 이름 = 폴더를 **resolve 하지 않은** 해시(장비 접근 없이 만들려고). `batchreport_store.collect` 는 resolve 한 이름의 캐시가 없으면 이 이름의
  캐시를 이어받아 resolve 한 이름으로 옮겨 쓴다(서명 같으면 장비에서 다시 열지 않음). `load_cached` · 찾기 캐시 단계는 원래 (호기, 폴더) 문자열로 짝.

### 찾기 · 취합 · Lot = 레시피(Job)별로 따로 (2026-10-12, 이슈 #27)
- lotmodel 묶음 조건 = 같은 호기 12시간(호기 이동 48시간) + 같은 Recipe(s) + **같은 Job**. Recipe(s) 가 같은 `2D` 여도 RDL · PI bubble 은 서로 재스캔이 아니다.
  Lot = (코드, Lot ID) 는 그대로, 묶음(= Lot · 레시피 줄)에 `job` · `r` · `st`(`lotmodel.bunch_state`). ③ Lot 고르기 = 레시피별 보기 칩 + 레시피 줄 태그.

### 찾기 · 취합 = 최종 선정 wafer 만 + 태그별 보기 (2026-10-12, 이슈 #26)
- `View.aggregate` 그룹 = (Lot, 공정 단계, 2D/3D, Job) — lotmodel 묶음(12시간 · 호기 이동)으로 **나누지 않는다**. 같은 Lot 을 며칠 뒤 다시 스캔해도 wafer 는
  최종 선정 하나(가장 나중 Pass)라 Yield · Good Die 가 중복으로 부풀지 않는다(정상 Lot = 25 wafer). 그룹 `bis` · `s`/`e` · `machines`.
- 태그(한 번에 완료 / 재스캔으로 완료 / Pass하지 못한 wafer 존재): ③ Lot 고르기 = Lot 상태, ④ 취합 결과 = 최종 선정 기준(`batchData.aggState`) — 칩으로 골라 보기(비면 전체).

### 찾기 · 취합 고르기 = 목록 안 키워드 검색 + 한꺼번에 고르기 (2026-10-12, 이슈 #25)
- 2/4 찾은 파일 · 3/4 Lot 고르기 둘 다 목록 안 키워드 검색(여러 단어 모두 포함) · [보이는 것 모두 고르기/해제] · [모두 해제] · **Shift+클릭 범위**(`BatchFind.tsx` `rangeToggle`).
  검색은 보이는 것만 거르고 숨은 선택은 유지(개수 안내). Lot 선택 = 그 Lot 의 Batch Report 전부(종전 머리 체크와 같음). 화면 전용 — 엔진 변화 없음.

### 찾기 · 취합 = 레시피(Job)별 그룹 + Lot별 Yield 탭 (2026-10-12, 이슈 #24)
- `View.aggregate` 그룹 = (Lot, 묶음, **상위 레시피 Job**) — 같은 Lot 이라도 PI → RDL 을 이어서 스캔하면 따로 취합(묶음은 Recipe(s) 만 비교하므로 취합에서 가름).
  그룹 `r` = `Job · Recipe(s)`, wafer 후보 `fl` = Faults. 여러 번 스캔한 wafer 는 종전대로 하나(최신 스캔 = 가장 나중 Pass, 저장된 사람 선택 우선).
- 4/4 취합 결과 탭 [Lot 취합 · wafer | **Lot별 Yield**](`BatchYield.tsx`): Lot · 레시피마다 Yield(Good ÷ Scanned) · Defect(Faults 합) · Good/Reject(Bad) Die,
  Pass wafer 만. 레시피 칩 · 키워드 필터, 체크(머리 = 보이는 것 전체) → 선택 합계 · 선택 Lot 평균.

### 값 확인 비고 = RTP.txt 설명(영문 원문 / 한글 번역) (2026-10-09, 이슈 #23)
- 취합(`collate.collate_recipe`)이 **빈 비고만** RTP.txt 설명으로 채운다(사람이 양식에 적은 비고 우선). 설명 = `rtpnotes.note_for` — 같은 config 폴더의
  RTP.txt `( 설명~코드 )` 를 표시명(단위 괄호 뗌) · INI↔RTP 키 쌍 · 설정키로 매칭, 한글 번역은 번들 `rtp_template.json` `desc_kr`(인터넷 번역 금지),
  문구 `영문 / 한글`(번역 없으면 영문만). 피벗 행 `desc_en` · `note` 는 `ini_parser.build_pivot` 이 채운다. RTP.txt 는 설명 · 계수 추천용으로만 읽는다(값은 계속 ini).

### Recipe 업데이트 = 장비 연결 확인 단계 + 호기 건너뛰기 (2026-10-08, 이슈 #22)
- 장비 IP 수집 단계 = 대상 선택 → **장비 연결 확인**(`update_connections`, 연결된 호기만 기본 체크, 사용자가 더 체크 · 해제) → 수집 → 매칭 → 미리보기 → 결과.
  로컬 복사본 수집은 연결 확인 없이 바로 수집. 연결 확인 로직은 장비 연결 탭과 공용 `desktop_watch.check_machine_connections`.
- 수집 질문 창(Job 폴더 고르기)은 추천이 없으면 '일치하는 이름이 없어 직접 찾아 달라'고 안내하고 [이 호기 건너뛰기](`answers.skip`) 를 둔다 — 건너뛴 호기는
  수집하지 않고 취합에서는 직전 값 유지.

### 취합 시트 이름 ≠ 레시피 이름 + 양식 확정 결과 창 (2026-10-08, 이슈 #21)
- 취합 파일 시트 이름은 31자로 잘리므로 **레시피 이름은 시트 이름이 아니다**: `write_collation` 이 달라진 이름을 숨김 시트 `_RECIPE_NAMES` 에 적고,
  `load_collation` 은 원래 레시피 이름을 키로 돌려준다(옛 파일은 PI 값으로 복원, 중복은 앞의 것만). 취합 시트를 새로 만드는 코드는 `write_collation` 을 쓴다.
- 양식 확정(편집 · 신규)이 끝나면 결과 창을 띄우고, 같은 원본을 그 단계에서 다시 확정하지 않는다.

### 신규 Recipe 만들기 = 하위 레시피 선택 단계 (2026-10-08, 이슈 #20)
- 신규 모드 단계 = 원본 선택(이름 · 호기 · 수집) → **하위 레시피 선택** → 항목 편집 → 확정(편집하기 모드는 3단계 그대로). 같은 상위 레시피라도 호기마다
  하위 레시피가 달라, 값 확인에서 공통된 하위 레시피만 보도록 양식에 넣을 하위 레시피를 고른다(기본 전부, [모든 호기에 있는 것만 고르기]).
- 엔진: `formnew_collect` 의 scales 항목 `machines`(읽힌 호기), `formnew_parse{variants}` = 고른 하위 레시피의 config 만 피벗(빠지면 전부 — 구 화면 호환).

### Batch Report 찾기 = 2단계 검색 + 조사 캐시 먼저 (2026-10-08, 이슈 #19 — #18 제안 A + C, 사용자 선택)
- **1단계 `batch_find`(파일 이름만, 원문 안 엶)**: `stage='cache'` = 로컬 조사 캐시(`배치분석/누적`, [조사 시작]으로 읽어 둔 것)의 이름에서만
  찾음(장비 접근 없음 — `_cached_names`, 캐시 안 (호기, 폴더) 문자열로 짝, `_load_state` 메모리 재사용). `stage='equipment'` = 이어서 Reports 폴더
  이름 목록도 보고 캐시에 없는 것을 더함(호기 사이 2초). 결과 = `{hits:[{i,m,f,t,c(캐시)}], total, cached, listed, offline, neighbor_h}`, 최근 것 먼저,
  엔진 메모리 `self._find` 에 (prepared, 폴더별 이름 풀, hits) 보관. 화면은 캐시 단계 결과를 먼저 보여 주고 장비 단계로 갱신. [캐시에서만 찾기] = 장비 단계 생략.
- **2단계 `batch_find_load{hits:[i]}`**: 고른 것 + 같은 호기 · 같은 폴더 이름 풀에서 **앞뒤 `NEIGHBOR_H`=24시간**(종전 13) 안의 것만 읽는다.
  모두 캐시에 있는 호기는 `load_cached`(장비 접근 없음), 하나라도 없으면 그 호기는 `collect(names=)`. 그 뒤 Scanresult 경로 · `set_view('find')` 는 종전과 같음.
- 화면 `BatchFind.tsx` 4단계: 검색 → **찾은 파일 고르기**(목록 앞 1000개, 캐시/장비 표시) → Lot · Batch Report 고르기 → 취합 결과.

### Batch Report 캐시 분석 지침(AI 전달용, 2026-10-07, 이슈 #17)
- `docs/ai_guide/BatchReport_캐시_분석지침.txt` = 캐시 zip 과 함께 새 AI 에게 주는 계산 방식 문서(zip 구조 · lotmodel · batchview · batchsaved · recipecompare · M 지표).
  **앱 계산식(lotmodel/batchview/batchsaved/recipecompare)을 바꾸면 이 txt 도 같이 고친다.**

### Batch Report 캐시 내보내기 zip (2026-10-07, 이슈 #16) — #39 에서 로컬 내보내기 버튼 · `batch_cache_export` 삭제, 같은 zip 을 OneDrive `캐시공유/` 에 게시
- 화면: Batch Report 분석 › 조사 범위 패널 아래 [Batch Report 캐시 내보내기 (zip)] → 끝나면 [폴더 열기](zip 을 탐색기에서 선택) · 경로 · 호기/Report 수 · 크기.
  화면 문구는 '내보낸다'까지만(용도 언급 금지 — 사용자 지시).
- 엔진: `DesktopBatch.cache_export` / IPC `batch_cache_export`(params 없음, 작업 스레드 · 'batchexport' 슬롯). 로컬 `배치분석/누적/*.json`(호기 · 폴더별 원문 전부,
  schema 1)을 한 파일씩 읽어 개수만 세고 그대로 `배치분석/내보내기/BatchReport_캐시_YYYYMMDD_HHMMSS.zip` 에 넣음(`누적/<호기>_<해시8>.json`,
  `사람선택/batch_lot_choices.json`, `manifest.json` = 시각 · 버전 · 파일별 호기 · 원본 폴더 · Report 수). 임시 파일 → replace, 최근 3개만 보관. 장비 접근 없음.
- `desktop_open`: `.zip` 은 reveal(폴더에서 보기)만 허용(`REVEALABLE`), 내용 열기는 계속 거부.

### 튜토리얼 (2026-10-06, v12.2.6)
- 설정 탭 맨 위 [초기 설정 튜토리얼] · [기능 둘러보기] — `Tour.tsx`(강조 테두리 + 화살표 말풍선). 새 화면 · 설정 항목을 만들면 대상에 `data-tour` 를 달고
  `SETUP`/`FEATURES` 단계를 갱신한다. 튜토리얼은 안내만 하고 아무 값도 저장하지 않는다.
- 초기 설정의 가장 중요한 두 단계(#18) = 저장 폴더 + **장비마다 IP 폴더(`\\장비IP`)에 Windows 로 1회 로그인**(자격 증명 기억). 앱은 net use/자격증명을
  다루지 않으므로 이 안내 단계(어느 기능이 이 연결을 쓰는지 포함)를 지우지 않는다.
- 저장 폴더 = 개발자가 공유한 OneDrive 폴더를 [내 파일에 바로 가기 추가]로 회사 노트북 OneDrive 에 연결한 경로(업데이트도 그 옆 [프로그램] 폴더).

### 결과 HTML 앱 디자인 · 원문 내장 + 레시피 비교 모드 (2026-10-06, 이슈 #14, v12.2.5)
- 결과 HTML 4종(분석 · 가동률 대시보드 · Lot 추적 · WPH 통합)은 `report_theme.THEME_CSS` + `page_top` 으로 **앱 화면과 같은 모양**(사용자 확정 시안).
  새 결과 파일을 만들 때도 같은 머리 · 테마를 쓴다. 숫자 · 그래프 스크립트는 바꾸지 않는다.
- 결과 파일의 Batch Report 원문은 **장비 경로 링크가 아니라 파일 안에 담는다**(gzip+base64, 다른 PC 에서도 열림). 원문 창 배치는 앱과 같게.
- 그래프가 카드보다 넓으면 잘리지 않고 **가로 스크롤**(`.chartscroll`).
- 레시피 비교 기준(사용자와 합의): ① 정상 WPH(25매 · 같은 호기)=주 지표 ② 실제 WPH(오류 포함)=보조 ③ 같은 wafer Bad Dice=통과 조건(리뷰 없이는 좋고 나쁨 판정 안 함)
  ④ 기준 12 조합의 B ÷ A 방향(모두 같으면 결론이 튼튼). 그룹 = 이름 + 레시피 키 목록(끌어 넣기), 지금 조사 결과 위에서만 계산.

### 저장된 결과 HTML = 앱과 같은 인터랙티브 그래프 (2026-10-06, 이슈 #13, v12.1.5)

- 새 `param_manager/batchcharts.py`: 앱 `BatchCharts.tsx`(ColChart · Legend · Seg · Scatter · rich 툴팁) 와 `BatchUtil/BatchWph/BatchLot.tsx` 그래프 부분을
  바닐라 JS 문자열(`CORE_JS` · `APP_JS` · `LOTCHART_JS`)로 옮긴 것. 외부 라이브러리 · 인터넷 없음(CSP 인라인 스크립트만). 계산식은 `batchData.ts` 그대로 —
  **앱 그래프 · 식을 바꾸면 `batchcharts.py` 도 같이** 바꾼다.
- 분석 HTML · 가동률 대시보드(`batchsaved.build_html`)는 `bvdata` JSON(`chart_data`: U 행 · Batch Report 요약 · 조치 대기 · 정상 25매 · Lot 스캔 · Lot [이름, 처음 스캔, 상태, 호기])을
  내장하고, `#lotchart`(Lot 추적: 기간별 Lot Scan 현황) · `#utilapp`(가동률: 호기 탭 · 시간 구성 호기별/기간별 · 24시간 시간표 · 기간 상세 창) ·
  `#wphapp`(WPH: 하위 레시피/호기 선택 · 상위 레시피 필터 · 레시피 비교 · 호기 × 레시피 표 · 기간별 추이 · 레시피 상세 창)을 스크립트가 그린다.
  `#utilapp`/`#wphapp` 안의 서버 정적 HTML 은 스크립트가 꺼졌을 때의 대체 화면(#12 의 `JOB_JS` 는 `APP_JS` 로 대체되어 삭제).
- Lot 을 누르면 같은 폴더의 Lot 추적 HTML 을 `#lot=<Lot 이름>` 으로 열어 그 Lot History 를 바로 보여 준다(대시보드는 폴더가 달라 링크 없음).
  Batch Report 원문 열기는 저장 HTML 에 경로가 없어 지원하지 않는다(시간표 막대 = Lot History).
- Lot 추적 HTML(`lotreport.build_html`): 목록 위 `#lotchart` — 앱처럼 기간 막대를 누르면 그 기간 Lot 만 목록에(`__LOTPERIOD` 를 `LOT_JS` draw 가 봄).

### 조사 = 이미 조사한 것은 두고 신규만 + 저장 HTML 상위 레시피 필터 (2026-10-06, 이슈 #12 · #11, v12.1.4)

- `batchreport_store.collect`: 폴더 목록 1번(`_scan`, scandir 의 수정시각 · 크기)으로 캐시 서명이 같은 파일은 장비에 다시 묻지 않는다
  (파일마다 resolve · stat 없음 — 새로 열 파일 · 연결 파일만 예전 확인). 새로 읽은 것이 없으면 캐시 JSON 을 다시 쓰지 않고, 캐시 JSON 은
  메모리(`_MEMO`, 파일 서명이 같을 때만)에 둔다. **병렬 읽기 금지(사용자 지시)** — 한 폴더씩 순서대로. 호기 간격(host_gap 2초)은
  앞 호기에서 Report 를 실제로 연 경우에만, 같은 호기의 추가 폴더 사이에는 없음.
- `batchreport_service.run`: 지문(`fingerprint` = 읽은 Report 내용 해시 · 범위 · 옵션 · 사람 선택 · 오류/알림 · 날짜 · 앱 버전)이 가장 최근
  `조사_*` 폴더의 `조사설정.json` 지문과 같으면 결과 파일(HTML · Excel)을 다시 만들지 않고 그 폴더를 돌려준다(`reused_output`).
  화면용 View · 지표는 늘 새로 계산. '다시 읽지 않기'를 끄면 재사용도 안 함.
- 저장된 분석 HTML/대시보드 WPH 탭: 앱 `JobFilter` 와 같은 상위 레시피 필터(칩 여러 개 · 전체 보기 · 9개 이상이면 찾기)와 상위/하위 배지 ·
  묶음. 숫자 4개는 내장 JSON(`wphjobs`, Job 별 w25 · s25 · ps · 시간)으로 같은 식으로 다시 더하고 막대 길이는 보이는 레시피 기준.

### WPH 상위 · 하위 레시피 구분 + 상위 레시피 필터 (2026-10-06, 이슈 #10, v12.1.3)

- 레시피 이름 = **상위 레시피(Job) · 하위 레시피(Recipe(s))**. WPH 레시피 비교 · 호기 × 레시피 표는 상위 레시피 묶음(배지 '상위 레시피') 아래 하위 레시피 줄
  (배지 '하위', 들여 쓰기)로 구분한다. 상위 레시피끼리는 생산능력을 더하지 않는다(die 수가 다름).
- 상위 레시피 필터(`JobFilter`, 여러 개 · 비면 전체)가 비교 · 표 · 숫자 4개 · 기간별 추이 · 하위 레시피 select 를 모두 거른다. 지표 식은 그대로.

### WPH · 생산능력 기간별 추이 (2026-10-06, 이슈 #9, v12.1.2)

- WPH 탭 보기 = [레시피 비교 | 호기 × 레시피 표 | **기간별 추이**](일 · 주 · 월 — 가동률과 같은 `bucket` · ISO 주 WW). 기간마다 숫자 4개와 **같은 식**
  (정상 · 실제 WPH, 하루 생산능력 = 호기마다 24 × 실제 WPH 합)을 다시 계산할 뿐 새 정의 없음. 레시피를 고르면 기간을 눌러 그 기간 범위의 레시피 상세 창.

### Scanresult 백업본 포함 조사 + Lot 목록 카드 (2026-10-06, 이슈 #8, v12.0.2)

- **Scanresult 를 찾는 모든 기능은 설정 하나(`scanresult_backup`, 기본 켬)를 따른다**: 원본 = 이름이 정확히 `Scanresult`, 백업본 =
  그 밖의 `Scanresult*`(Scanresult_260402 등) + 설정의 추가 Scanresult 보관 폴더. 끄면 원본만. 경로 목록은 반드시
  `desktop_config.scanresult_roots_info/scanresult_roots_for`(웹) 또는 `commonality.scanresult_roots(backup=)`(tkinter · 감시)로 만든다 —
  새 Scanresult 조사 기능도 이 함수를 쓰고 화면에 `ScanBackupBar`/`ScanRoots`(ScanBackup.tsx)로 범위를 보여 준다.
- Lot 추적 '지금 보는 목록'은 `.lotlist` 카드(목록별 띠 색 · 상태 세그먼트 · 토글). 동작 · 숫자는 바꾸지 않았다.

### Batch Report 지표 개편 — 시간 3칸 · 정상/실제 WPH · 작업자 중단 (2026-10-05, 브랜치 `version_v12`)

- 사용자 지시로 `version_v11` 을 복사해 **`version_v12`** 에서 작업(push · 릴리즈는 사용자가 말할 때만). 목적: 개선 레시피(`PI Enhanced`,
  특정 모델 호기만) 와 기존 레시피(`PI`) 의 가동률 · 처리 시간 · 생산량 비교. 레시피 = Batch Report 의 `Job · Recipe(s)`.
- **확정 정의(사용자 확정 — 재질문 금지)**:
  · 시간 3칸(호기마다 하루 24시간, 4조 3교대) = **웨이퍼 처리 / Error · 중단 및 조치 / 유휴**. Error · 중단 없는 Batch Report 는 Batch Time
    전체가 처리, 있으면 `Pass 장수 × 1장 처리 시간`(Batch Time 이내)까지 처리, 나머지 + 같은 호기에서 같은 Lot 을 다시 스캔하기까지
    장비가 아무것도 안 한 시간(묶음 안 다음 시도) = 손실. 유휴 = 나머지. 점검 스캔은 처리(그중 점검)에만, 레시피 WPH 에서는 뺌.
  · 같은 wafer 를 다시 스캔한 것도 처리 시간 · 장수에 넣는다(투입 · 출하 정보 없음 — **한계로 화면에 명시**, 재스캔 참고 비율로 표시).
  · 용어: 순수 스캔 = 원문 그대로 **`Avg. Scan Time`**, 로봇 이동 포함 = **1장 처리 시간**(= 정상 25매 Batch Report 의 Batch Time 합 ÷ 장수
    합, 호기 × 레시피 → 레시피 → Error · 중단 없는 스캔 전체 순). '스캔 시간' 이라는 말은 쓰지 않는다.
  · **정상 WPH** = 정상 25매(Error · 중단 없이 25매 모두 Pass) 장수 합 × 3600 ÷ Batch Time 합(중앙값 아님 — 실제 WPH 와 같은 꼴).
    **실제 WPH** = Pass 장수 × 3600 ÷ (웨이퍼 처리 + Error · 중단 및 조치) = 유휴만 뺀 시간. 처리량 감소 = 1 − 실제 ÷ 정상.
    **하루 생산능력** = 24 × 실제 WPH, 레시피 합계 = 그 레시피를 돌린 호기 합. 작업자 중단은 정상 WPH 에 넣지 않는다(실제 WPH 에만).
  · **작업자 중단** = 앞 Error 없이 `Aborted.` 로 멈춘 Batch Report — **Error 아님**(Error 발생률 · Lot 추적 Error 요약에서 뺌), 시간은
    손실. **Defect 과다 중단** = 멈출 때 wafer(마지막 Pass wafer 또는 Aborted. 행에 Faults 가 남은 wafer)의 Faults > 그 레시피 정상
    wafer(Error · 중단 없는 Batch Report 의 Pass wafer) Faults 상위 1%. 정상 wafer `MIN_FAULT_BASE`(100)장 미만이면 판정 안 함(그 외).
    **프로그램 안 설명 필수**(Defect 과다 설명 창 `DefectWindow`: 판정 · 이유 · 레시피별 기준값 · 이번 조사 판정 목록).
  · 앞 Error 없는 `Skipped.` = **스캔 안 한 슬롯** — wafer 로 세지 않음(`lotmodel.SKIP`, resolve · 취합에서 뺌).
  · 이 예외 둘을 빼면 'Pass 가 아니면 Error' 규칙은 그대로(`lotreport.CRITERIA` 에 반영).
- 엔진: `lotmodel.attempt` 에 `outcome`(정상/Error/중단) · `stop_faults` · `avg_scan_sec` · 행 `faults`, wafer `stop`/`stop_attempt`.
  `batchview` — `_bases`(1장 처리 시간 · Faults 기준) · `split` · `stop_kind` · `_metrics` → payload `U`(날짜 × 호기 × 레시피:
  p 처리 · du 그중 다시 스캔 · ck 점검 · e Error 원문별 · sd/so 중단 · ps · dn · n · ne · w25/s25 · aw/asum) · `waits`(t=e/s) · `stops` · `N`(정상 25매)
  · `L`(Lot 줄) · `X`(기준값). 화면이 기간 · 호기 · 레시피로 골라 더한다(`batchData.sumU/wphNormal/wphActual`).
- 화면 원칙(사용자 지시): 숫자 4개 + 그래프 1개, 여러 항목은 탭 · 새 창, **설명은 ? 버튼**(뜻 · 식 · 지금 화면 숫자로 계산한 예 · 확인할 것 ·
  한계 — `BatchHelp.tsx` `Q`, 문구 `metricHelp.ts`. 대소문자만 다른 파일 이름 금지 — Windows 에서 import 가 섞임). 가동률(호기별/기간별 막대 →
  기간 상세 창: 시간 구성 · 손실 이유 · 24시간 시간표), WPH · 생산능력(레시피 비교: 레시피마다 호기별로 쌓은 하루 생산능력, 레시피를 고르면 같은
  Job 끼리 · 호기 × 레시피 표 + 합계 줄 → 레시피 상세 창: WPH 분해 · 1장 처리 시간(Avg. Scan Time + 로봇 이동 등) · Lot별 실제 WPH).
- ~~범위 밖: 기존 결과 파일은 옛 정의 그대로~~ → **이슈 #7(v12.0.1)에서 맞춤**: 저장된 결과 파일(Lot 추적 HTML · 분석 HTML/Excel ·
  가동률 대시보드)은 `batchsaved.py` 가 **앱과 같은 View payload · 같은 식**으로 만든다(기준은 무조건 프로그램 — 새 지표 정의 금지,
  앱 식을 바꾸면 `batchsaved` 도 같이). `batchreport_service.run(overrides=)` 가 View 를 한 번 만들어 `output['view']` 로 화면에 넘김.
  WPH_통합 엑셀/HTML · tkinter 는 아직 옛 정의.
- **호기 색 고정(이슈 #7)**: 같은 호기는 어느 그래프 · 레시피에서도 같은 색 — `batchData.MACH_PAL`/`machColors`(이름 정렬 순),
  저장 파일 `batchsaved.MACH_PAL` 도 같은 표(테스트가 고정). 레시피 비교는 고른 레시피 줄 강조 + 정상 WPH 없음 / 실제 WPH 자료 없음
  레시피도 행으로 남긴다(하위 레시피끼리 바꿔도 바뀐 것이 보이게 — 사용자 요청).

### Lot 추적 수정 7건 + 3D 스캔 대전제 (2026-10-05, 이슈 #6, v11.2.0)

- **대전제 추가(사용자 확정)**: S/M 에 단독 `3D`(`ABC-3D` · `ABC 3D` · `ABC_3D`)가 있으면 **3D 스캔**. 레시피는 2D 와 같아 Lot 이름으로만
  구분한다. 같은 Lot 의 2D · 3D 스캔은 **서로 재스캔 · 중복 Pass 가 아니다** → `lotmodel.build` 가 종류별로 따로 묶음을 만든다
  (`attempt.scan`, `bunch.scan`, `lot.scans`, 화면 `R.k` · `bunch.k` · `lot.scans`). 표시는 `lotmodel.step_label`(' · 3D 스캔') 한 곳.
  Lot 창: 시간순 번호 · 문장 요약 · Batch Report 이력은 실제 시각 순('처음 3D 스캔 → 5분 뒤 2D 스캔'), 오류 지도 · wafer 취합은 2D/3D 표 분리.
- **묶음 조건 추가(사용자 확정)**: 같은 호기 12시간 이내라도 웨이퍼 표 마지막 열 `Recipe(s)` 가 다르면 이어서 스캔이 아니다
  (그 열이 없는 Batch Report 는 비교하지 않음 — `_split_bunches` 의 `same_step`).
- 화면: 지표를 누르면 목록 제목 상자가 바뀜(`TITLE`) · 막대 툴팁은 `data-tipx`(색 네모 · 이름 · 값 한 열) · 주 단위 = ISO 주 `WW{n}` + 둘째 줄
  날짜 범위(주 key 는 `YYYY-MM-DD 주` 그대로) · **모달이 열리면 뒤 화면 스크롤 잠금(프로그램 전체, styles.css 끝)** · `Lot History`
  (종전 'Lot 이력 상세') 세 목차 상자 · Batch Report 원문 창 / Lot 창 제목에 무엇인지 설명.

### Batch Report 화면 실제 앱 반영 (2026-10-04, 브랜치 `version_v11`)

- 사용자 지시("2번으로 해")로 **검토 중이던 프로토타입(`tools/batch_prototype`)을 그대로 실제 앱 `Batch Report 분석` 탭으로 옮겼다**.
  남은 수정은 프로토타입이 아니라 앱에서 이어서 한다. 종전 3단계(조사 대상 → 지표 선택 → 표 보기) 화면은 없앴다
  (기존 산출물 — 분석 HTML/Excel · Lot 추적 HTML · 가동률 대시보드 · WPH — 은 조사마다 그대로 만들고 [저장된 결과 파일]에서 연다).
- **엔진 `param_manager/batchview.py`(헤드리스)**: `View(records, overrides)` — 프로토타입 `gen_proto.py` 계산을 그대로 옮김
  (실자료 420개로 유효/Error·중복/대기/점검 합계가 프로토타입과 일치). 다른 점 2가지: ①자정을 넘긴 스캔·대기는 **날마다 나눠** 넣음
  (`day_parts`) ②재스캔 전 대기는 **같은 호기** 연속 시도만(다른 호기 이동은 대기로 세지 않음 — 시간표의 노란 줄과 같은 기준).
  `payload()` = 한 번에 보내는 요약(Batch Report 요약 · Lot 요약(`cz`=Error 원문별 wafer·미해결) · 가동률 일 단위 `B` · `waits` ·
  WPH `C`), `lot(li)` · `raw(g)` = 누를 때만(원문 행은 요약에 넣지 않음), `aggregate(gs)` = 찾기·취합 후보(추천 = 저장된 사람 선택
  → 가장 나중 Pass → 가장 나중 스캔), `write_excel`(1행 = 선택 기준).
- **전송**: 요약은 ASCII JSON 문자열을 엔진 메모리에 두고 `batch_view{view,version,offset}` 로 1,000,000자씩 받아 이어 붙인다
  (IPC 4MB 프레임). 저장·재조사로 결과가 바뀌면 version 이 올라가 옛 조각 요청은 거절된다.
- **IPC(`desktop_ipc`)**: `investigate` 끝에 `set_view('scope')` → 응답 `view` 메타. `batch_restore`(화면을 열 때 지난 조사 범위를
  **로컬 캐시만으로** 다시 — `batchreport_store.load_cached` 가 캐시 파일 안 (호기, 폴더) 문자열로 짝을 찾음, 장비 경로 resolve 금지) ·
  `batch_view` · `batch_lot` · `batch_raw` · `batch_aggregate`(입력 스레드, 메모리) · `batch_choices`(개발자 [선택 저장] → 로컬
  `Cache/batch_lot_choices.json` `{schema:1, choices:{"묶음key\twafer key": 시도 id}}`, 추천과 같으면 지움 → 조사·찾기 결과를 다시 계산) ·
  `batch_find`(파일 이름 검색 — #19 부터 2단계: 이름 목록만 → `batch_find_load` 로 고른 것 + 같은 호기 앞뒤 24시간 Batch Report 까지 읽어 Lot 으로 — '키워드 밖 · 같은 Lot 이어서 스캔' 표시,
  Scanresult 경로는 폴더 이름만 확인) · `batch_export`(찾기·취합 / Lot 창 → `{로컬}/배치분석/취합/*.xlsx`).
- **캐시 재사용 끄기**: 옵션 `reuse`(기본 True) → `batchreport_store.collect(reuse=False)` 면 서명이 같아도 다시 연다. 호기별 읽음/캐시
  수(`by_machine`)를 호기 박스에 표시. 자동 분석은 늘 reuse=True.
- **원본 열기**: `desktop_open._report_file` — 등록한 Report 폴더·추가 폴더 **바로 아래** `*_BatchReport.htm` 만 허용, 장비 경로라
  resolve 하지 않고 글자로만 비교(끊긴 공유에서 멈추지 않게).
- **Scanresult 폴더 열기**(#18): `desktop_open._scan_folder` — 등록 호기 루트(`aoi_roots` · `commonality_roots`) 아래 `Scanresult*` 안의 폴더,
  또는 `aoi_extra[호기].scanresult` 보관 폴더 안의 폴더만 허용(글자 비교). 찾기 2단계 Scanresult 경로 옆 [폴더 열기].
- **화면(`frontend/src/Batch*.tsx`, `batchData.ts`, `BatchCharts.tsx`, CSS 는 `styles.css` 끝 `.bv` 범위)**: `Batch.tsx`(조사 범위 ·
  큰 탭 2개 · 원문 창 · 판정 기준) / `BatchLot.tsx`(Lot 추적) / `BatchLotWindow.tsx`(Lot 창) / `BatchUtil.tsx`(가동률 · 24시간 시간표) /
  `BatchWph.tsx` / `BatchFind.tsx`. Batch Report 탭은 KEEP(탭을 옮겨도 결과 · Lot 창 · 저장 안 한 선택 유지). 로직 설명 상자는 접힌
  `<details>`.
- **개발자 기능 = 설정 › 정보 › 개발자 기능**(`devmode.ts`, 이 PC 화면 설정 localStorage — 엔진에 보내지 않음). 저장 안 한 선택이
  있으면 끄기 전 `저장하고 끄기/버리고 끄기/취소`(`DevHelp.tsx` 의 `DevOff`), 조사 중 잠금(`setDevLocked`), ? 설명(`DevHelp`).
  Batch 화면 위 안내 막대(켜짐 / 저장된 사람 선택 n건 적용 중). 업데이트 배너도 조사 중에는 대기(`useDev().locked`).
- **사용자 확정(2026-10-04)**: ①저장한 중복 Pass 선택은 **PC마다 따로**(로컬 Cache, OneDrive 공유 안 함 — 다른 PC 와 숫자가 다르면
  결과의 '선택 기준'으로 보인다) ②호기가 아주 많으면 호기 격자 **안에서 스크롤**(4줄까지 보임, `.bv .mgrid` max-height). v11.1.0 릴리즈.
- 테스트: `tests/test_batchview.py`(11: 수치·자정 분할·WPH·상세·사람 선택이 숫자를 바꿈·IPC 흐름·조각 재조립·캐시만 복원·reuse 끄기·
  찾기 이웃·Excel·원본 열기 허용 범위), `tools/test_desktop_ui.mjs` Batch 부분 새 화면으로 교체(fixture Batch Report 에 Lot 코드 부여).

### version_v11 통합 + v11.0.0 (2026-10-04)

- 사용자 지시로 `version_v10`(Batch Report 프로토타입 2·3차 피드백·개발자 기능 안전장치) +
  `claude/camtek-aoi-review-deploy-w796ec`(Wafer Map 수정하기 · 메모 탭 통합)을 합쳐 **`version_v11`** 을 만들고
  `v11.0.0` 태그로 릴리즈(`build-desktop.yml` — 태그 push 가 빌드 + GitHub Release). 충돌 없음(CLAUDE.md 자동 병합).
- 메모 탭 통합으로 `tools/test_desktop_ui.mjs` 의 `장비 IP`/`특이사항` 이동이 깨져 있던 것(상단 버튼 → `메모` 하위 탭)을 고쳤다.
- **push · 릴리즈는 사용자가 말할 때만**(2026-10-04 사용자 지시). (이후 사용자가 프로토타입을 앱으로 옮기라고 해 위 절에서 반영함 —
  push · 릴리즈는 여전히 사용자가 말할 때만.)

### Wafer Map 수정하기 탭 추가 + v10.2.0 (2026-10-04, 브랜치 `version_v10`)

- 외부 도구 'Wafer Map Converter WebView2 v6'(pywebview+Pillow+numpy+matplotlib) 이식. 상단 탭
  `Wafer Map 수정하기`(설정과 동일 계층, KEEP — 탭 이동해도 작업 유지). 단계별 마법사 6단계
  (변환 방향·폴더 → 파일 선택 → 저장 위치 → 실행 검토 → 처리 진행 → 완료).
- **변환(TXT↔Excel) 로직은 원본 그대로** 옮겼다(`param_manager/wafermap.py`, openpyxl 전용).
  **원본이 numpy+matplotlib 로 그리던 맵 이미지(BinCode_Map·BinMeaning_Map PNG)만 추가 패키지 금지
  규칙 때문에 WebView canvas 에서 그린다**(Color·Gray 매칭과 같은 방식, `frontend/src/WaferMap.tsx`
  `renderMap`). 엔진은 변환 후 맵 데이터(`map_payload`: rows·counts·present·colors·mean)를 돌려주고,
  화면이 PNG 2장을 그려 `wm_image` 로 저장(`png_size` 헤더 검사). 결과 화면에 썸네일+확대 뷰어.
- **원본 보존이 핵심**: 변환은 늘 새 파일(`_Map_Edit.xlsx`/`_Converted.txt`)을 만들고 원본 TXT 는
  읽기만 한다. 손대지 않은 맵은 TXT→Excel→TXT 왕복 후 **바이트가 동일**하다 — BOM 은 실제 있을 때만
  (`utf-8-sig`), 줄바꿈(CRLF/LF)·앞자리 0(텍스트 '@' 셀 + `_code` 3자리 복원)·**끝 빈 줄까지** 보존한다.
  이를 위해 `parse_txt` 는 `splitlines()` 대신 `text.split(nl)` 로 나누고, 줄 순서를 `layout`('R'=RowData,
  'H'=그 외 줄) 로 기록해 `_Converter_Metadata`(veryHidden) 에 담는다. `excel_to_txt` 는 layout 대로 원본
  줄 배치를 그대로 복원한다(끝 빈 줄 포함). 사람이 고치는 부분은 **Map_Edit 의 색칠된 die 셀(Bin Code)뿐**,
  `___`(웨이퍼 외곽)·맵 크기(ROWCT/COLCT)는 건드리지 않는다.
- **헤더(머리말) 수정 시트 `Header_Edit`(2026-10-04 사용자 요청)**: TXT→Excel 때 헤더(`DEVICE`/`LOT`/
  `WAFER`/`FNLOC`/`BCEQU`/`REFPX`/`REFPY`/`DUTMS`/`XDIES`/`YDIES` 등 `key:value` 줄)를 **항목·원본 값·
  수정 값·비고(설명)** 4열로 펼친다(비고 = `HEADER_DESC` 의 항목 뜻, 모르는 항목은 빈칸. 연결용 Line_No 는
  숨김 E열 `HEADER_LINE_COL`). Excel→TXT 때 **수정 값이 채워진 항목만** 그 값으로, 비면 원본 그대로 변환한다
  (`_apply_header_edit` 는 키·콜론·콜론 뒤 공백을 보존하고 값만 교체). **맵 크기 `ROWCT`/`COLCT` 는
  `HEADER_PROTECT` 로 '수정 불가' 표시 + 재조립 때 무시**(격자와 어긋나면 TXT 가 깨지므로). 바이트 보존의
  기준 원본 줄은 숨김 시트 `Original_Header`(D열 Line_No 로 Header_Edit 와 연결), 빈 줄도 보존. 헤더 수정은
  극히 예외라 기본은 Bin Code die 만 고친다.
- 어댑터 `desktop_wafermap.py`: `wm_scan`(재귀 탐색+메타, TXT 모드는 `_Converted` 제외·Excel 모드는
  `_Map_Edit.xlsx` 유지·`~$` 잠금 제외) · `wm_start`(파일별 결과·이미지 경로 미리 확정) ·
  `wm_convert`(한 파일 변환, worker) · `wm_image`(화면이 그린 PNG 저장, 경로는 엔진이 정함). 결과는
  기본 원본과 같은 폴더(또는 사용자 폴더, 하위 구조 유지) → `DesktopWaferMap.extra_roots` 로
  `open_path` 허용. 테스트 `tests/test_wafermap.py`(21: 파싱·탐색·**왕복 바이트 동일(LF/CRLF/BOM/끝 빈 줄/
  빈 헤더값)**·한 die 수정 반영·헤더 수정(원본·수정 값·수정 우선·빈칸이면 원본·맵 크기 보호·앞자리 0)·
  PNG 검사·어댑터 흐름).

### 메모 탭 통합 + Wafer Map 1단계 버튼 (2026-10-04, v10.2.0 이후)

- 상단 탭 `특이사항`·`참고자료`·`장비 IP` 를 **`메모`** 하나로 묶고 하위 탭 3개로(`frontend/src/Memo.tsx`,
  설정과 같은 `.subtabs`). 하위 탭마다 기존 `Documents` 화면을 `key` 로 다시 그려 편집 잠금 반납 동작은 종전 그대로.
- Wafer Map 수정하기 1/4 단계 변환 방향 버튼: `.out-choice.wm-mode`(subgrid) 로 두 버튼이 가장 긴 글자 폭의
  같은 너비·줄바꿈 없음(200px 고정 칸에서 두 줄로 꺾이던 것).

### Batch Report 명칭 통일 + 재설계 방향 (2026-10-04, 브랜치 `version_v10`)

- **명칭**: 화면·결과·문서의 '배치 리포트/배치 레포트/batch report' 는 전부 **`Batch Report`** 로 쓴다
  (탭 `Batch Report 분석`, 결과 파일 `BatchReport_분석.html/.xlsx`). 로컬 데이터 폴더 `배치분석/`
  (캐시·결과)은 기존 캐시를 잇기 위해 **이름을 바꾸지 않는다**.
- **대전제(사용자 확정)**: Lot 1개 = Batch Report 1장이 아니다. 이슈로 나눠 스캔·재스캔하고, 같은 Lot 을
  다른 호기로 옮겨 다시 돌리기도 한다. 모든 기능·지표는 **Lot 단위 추적**이 기본(웨이퍼 단위는 그 다음).
- **오류 판정(사용자 확정)**: 웨이퍼 행 Pass/Fail 이 `Pass` 가 아니면 **전부 Error**(빈칸 포함).
  유형은 기존 7개 + 미분류로 나눈다.
- **기능 4개로 분리(진행 중 · 미구현)**: ①Batch Report 찾기·Lot 취합(원문·Scanresult 경로·중복 웨이퍼
  선택·Lot Dice 합계) ②호기 가동률·원인(레시피 점유·오류) ③WPH(호기·레시피 비교, 장비 Job 폴더는 이름만)
  ④**Lot 추적**(여러 호기 걸친 시도 이력·Lot × 웨이퍼 오류 지도·회복/미해결).
- **실데이터(사용자 제공 424개, 1개 Job) 확인 사실** — 설계 근거:
  · 웨이퍼 표 열 = `Lot, Wafer ID, Faults, Scanned/Bad/Good Dice, Yield, Pass/Fail, Recipe(s)`. **No(슬롯) 열 없음.**
    Faults 는 결함 개수(숫자, `-`)이지 오류 코드가 아니다. 행 순서는 보통 슬롯 25→1.
  · Wafer ID 형식 3가지: 숫자(`25`, WBG 스캔), `Slot 14`(ID 미판독), 전체 ID(`SF14G25-A0` — 앞 5자=실제 Lot ID,
    다음 2자리=슬롯). 미판독 행은 Lot 칸이 `LoadPort A`.
  · 파일명 = `{Job}_{Setup}_{S/M}_{YY-Mon-DD}_({HH.MM.SS})_BatchReport.htm`. Job/Setup 은 본문 값과 같아
    S/M 은 그 사이 문자열(공백·`_` 포함 가능: `KDT-PR RW`, `BBF_WBG`). Lot 열 = S/M(모두 LoadPort 면 파일명만 남음).
  · S/M 은 사람이 붙이는 꼬리가 있다(`BAW`, `BAW-RE`, `NSW WBG`, `FLS-WBG REWORK`) → 앞 토큰이 Lot 기본 이름.
    같은 S/M 이 **다른 실제 Lot 에 재사용**되기도 한다(`BAH` = SC93F, SA78K) → 전체 Wafer ID 의 Lot ID 로 가른다.
  · 같은 Lot 이 공정 단계별로 따로 스캔된다(`Recipe(s)` = `2D_WBG` → 며칠 뒤 `2D`). 같은 단계 재시도는 대부분
    수 시간 이내, 재검사(-RE/-RW)는 수 주 뒤.
  · 같은 내용의 복사본이 다른 폴더에 있을 수 있다(내용 digest 로 중복 제거 — 기존 store 동작).
- **사용자 확정(2026-10-04 2차)**:
  · **슬롯**: 장비는 all slot 이면 25→1 순으로 스캔·기록 → **웨이퍼 표가 25행이면 1행=슬롯 25 … 25행=슬롯 1**
    (실데이터 25행 리포트 8,490행 전부 Wafer ID 의 슬롯과 일치). 25행이 아니면(중간부터 스캔) **Wafer ID 로 직접 비교**
    (`Slot N`·숫자 ID 는 그 번호가 슬롯, `SF14G25-A0` 형은 5자 뒤 2자리).
  · **Scanresult 경로** = `{호기}\Scanresult*\{Job}\{Setup}\{S/M 전체(꼬리 포함)}\{Wafer ID}`
    (예 `Y:\AOI-16\Scanresult\2D@R5-AS-T256-A01_0859253PD-0A BS CUP\6324\AHS\GX57009488`,
    `Y:\AOI-16\Scanresult_Backup_260613\R_TB500_LIVE_PI2_0122\6323\CCP-PIDS7\W7317007XYB3`). Job 폴더명 = Batch Report 의 Job 그대로.
  · **Lot 코드 = S/M 앞 영문 3글자**(Job·S/M 꼬리는 호기마다 조금씩 달라도 이 3글자는 일치). 3글자로 시작하지 않는
    S/M(`0`, `FOCUS`, `0701 N SPT …`)은 Lot 이 아닌 점검 스캔으로 뺀다.
  · 한 웨이퍼 Pass/Fail 문구가 여럿이면(`Scan 2D Error. Aborted.`) **첫 문구가 원인**.
  · **Lot 코드 추출 = S/M 안의 첫 '단독 영문 3글자'**(앞뒤가 영문이 아님): `BAW-0911S`→BAW, `0701 N SPT PARTICLE 1-3 RE`→SPT
    (사용자 확정). 3글자 토큰이 없으면(`0`, `FOCUS`) 점검 스캔. **같은 S/M 은 Wafer ID 의 Lot ID 로 확인**(다르면 다른 Lot).
  · **묶음(같은 목적의 연속 시도 = 한 번의 검사)** = 같은 호기에서 시도 간격 **12시간 이하**(사용자 확정). 실데이터: 잘못된
    레시피 재시도 0~0.2h, 공정 단계 전환(WBG→CMP) 15.8h 이상. 중복 웨이퍼 선택·최종 결과·Dice 합계는 묶음 안에서만.
  · **M09(품질 이상 후보) 폐지**(사용자 확정, 9지표) — 웨이퍼당 Dice≈29 제품에서 Pass 웨이퍼의 28% 가 후보로 나온 노이즈.
    `compute`/`desktop_batch.options` 는 구 설정의 M09·`min_baseline`·`yield_drop` 을 조용히 무시. M08 은 참고값으로 유지.
  · 호기 이동 판정(다른 호기 재스캔) — 사용자 제안 2일(30일 이상은 다른 공정 후 스캔). 실데이터상 같은 Lot 의 다음 묶음
    90건 중 70건이 48h 안이고 그중 62건이 WBG→CMP 공정 전환이라 **시간만으로는 구분 불가** → 구현은 '48h 이내 +
    앞 묶음에 미해결 웨이퍼 + 같은 공정 단계(Recipe(s))'일 때만 같은 묶음으로 잇는다(`lotmodel.MOVE_GAP_H`, 확인 대기).
- **1단계 구현: `param_manager/lotmodel.py`(헤드리스, 파일 접근 없음)** — 시도(Batch Report)→묶음→Lot.
  `build(records, overrides=)` → `{lots, excluded}`. Lot=(코드, Lot ID). 묶음별 웨이퍼 판정
  `정상/회복/중복/미해결`, 가장 나중 Pass 추천 + `overrides={(묶음 key, 'S25'): 시도 id}` 로 사람 선택, 고른 행만 Dice 합계.
  원인 = 첫 문구, Aborted/Skipped 는 앞 오류 뒤면 '연쇄'. 테스트 `tests/test_lotmodel.py`(14, 실자료는
  `PARA_BATCH_SAMPLE=폴더` 지정 시). 실자료 420개 → Lot 251 · 묶음 340 · 점검 스캔 3 · 미해결 Lot 7.
  호기 이동 조건(48h + 미해결 + 같은 공정 단계)은 **사용자 확정**(2026-10-04).
  · 연쇄(앞 오류 뒤 Aborted/Skipped)만 있는 웨이퍼의 원인 = 그 Batch Report 의 첫 오류(`trigger`, `chain_only`).
  · **표시 규칙(사용자 피드백 2026-10-04)**: ①해석어 금지 — 웨이퍼 결과는 `한 번에 Pass / 재스캔 Pass / 중복 Pass /
    Pass 없음`, Lot 상태는 `한 번에 완료 / 재스캔으로 완료 / Pass하지 못한 wafer 존재`('회복'·'미해결' 쓰지 않음;
    `lotmodel.LOT_OPEN`, 2026-10-04 2차 피드백으로 문구 변경).
    ②**오류는 Batch Report 원문 그대로**(약어·한글 분류로 바꾸지 않음; 묶어 셀 때만 첫 문구 `cause`, 내부 분류 `cause_type`).
    ③Lot 을 고르면 **Lot 취합 표(묶음별) → 웨이퍼 취합 표**가 맨 위, 시도 이력·오류 지도는 그 아래.
- **화면 프로토타입(검토 중)**: `tools/batch_prototype/gen_proto.py <Batch Report 폴더> [출력.html]` — 실제 앱 CSS 로
  실자료를 눌러 보는 단일 HTML(장비 접근·저장 없음, 실자료는 저장소 밖. 실자료에 호기 정보가 없어 AOI-X, 30호기 배치용 예시 AOI-1~29).
  **2차 피드백(2026-10-04, 사용자 Lot.md) 반영 구조**:
  · **큰 탭 2개**: `가동률 조사 및 분석`(안쪽 탭 Lot 추적 · 가동률·원인 · WPH — 조사 범위 공통) / `Batch Report 찾기 · 취합`.
  · **조사 범위**: 호기 박스 고정 격자(`repeat(auto-fill,minmax(138px,1fr))`, 높이 고정 — 30대여도 줄·칸 정렬), 전체 선택/해제,
    `⚙ AOI 장비 호기 루트 설정`(실제 앱은 `para:navigate` 로 설정 탭). **`이미 읽은 Batch Report는 다시 읽지 않기` 기본 켜짐**
    (파일 이름·수정시각·크기 같으면 캐시 — 엔진 `batchreport_store.collect` 가 이미 signature 재사용; 끄면 전부 다시 읽는
    옵션은 엔진에 추가 예정). 기간 프리셋(최근 30/90일/전체).
  · **'묶음' 용어 화면에서 삭제** — 사용자에게는 모두 Lot. 내부 구조(lotmodel bunch)는 유지하고 화면은 '공정 단계(Recipe(s)) ·
    날짜'로 줄을 나눈다(WBG→CMP 를 더하면 같은 웨이퍼가 두 번 들어가므로). `lotreport.CRITERIA` 도 '이어서 스캔'으로 바꿈.
  · **Lot 추적**: 기능 설명 카드 → **누르는 지표 5개**(조사 범위 내 Lot Scan 완료 / Batch Report 존재(=리포트 수, 묶음 수 아님) /
    재스캔으로 완료된 Lot / Pass하지 못한 Lot(다른 호기 확인 필요) / 중복 Scan한 wafer가 존재하는 Lot) — 누르면 아래 목록이
    바뀜(Batch Report 지표는 Batch Report 목록 → 행 = 원문). 기간별 Lot Scan 누적 막대(툴팁·클릭=기간 필터) →
    **`Lot 단위 Scan List`**(필터: 상태 `Pass하지 못한 wafer 존재`, `재스캔`, 호기 이동. 중복 Pass 필터 삭제) →
    **`조사 범위 내 Lot Scan Error 요약`**(열 = Error 원문 · Lot · 재스캔하여 Pass한 Lot · Pass하지 못한 Lot · wafer — 전부 Lot
    단위, '그중 연쇄' 삭제. Lot 판정: 그 Error 난 wafer가 모두 Pass면 앞, 하나라도 끝내 못 하면 뒤).
  · **Lot 클릭 = 새 창**(큰 dialog) 탭 2개: ①`Lot 이력 상세` — 맨 위 **시간순 요약 그래프**(Batch Report마다 Pass/연쇄/Error
    막대, 사이 간격·호기 이동·공정 바뀜) + 문장 요약 + Batch Report 이력 + Lot × wafer 오류 지도 ②`Lot · wafer 취합`.
  · **중복 Pass 선택·선택 저장 = 개발자 기능**(토글, 실제 앱은 설정 › 정보). 기본은 모든 화면이 추천(가장 나중 Pass).
    찾기·취합도 기본은 추천 자동 + 안내, 선택 창은 개발자 기능에서만.
  · 모든 표 칸·버튼·라벨 한 줄(`white-space:nowrap`, 넘치면 가로 스크롤), 문장은 `word-break:keep-all`. 차트는 외부 라이브러리
    없이 SVG(툴팁·클릭·범례 켜고 끄기): 가동률 누적 막대, WPH 산점도(Lot별 실효 WPH, 기준 WPH 선, 점 클릭 = Lot 창).
  **3차 피드백(2026-10-04, 사용자 Batch Report.md) 반영**:
  · 조사 범위: `모든 호기`·`모든 기간` 체크박스(모든 기간 = 날짜 입력 잠금, 프리셋 30/90일).
  · 찾기·취합: 같은 wafer 여러 장이면 **최신 스캔으로 자동**(Pass 있으면 가장 나중 Pass), 선택 창은 개발자 기능. 3/3 결과에
    `고른 Batch Report … 원문 보기` 버튼과 wafer 행마다 `원문`.
  · 가동률 용어(사용자 지적): '버려진 스캔' → **`Error·중복 스캔`**(스캔은 했지만 Error 났거나 이미 Pass한 wafer를 다시 스캔해
    최종 결과에 안 쓰인 시간), '재스캔 대기' → **`재스캔 전 대기`**(Error 뒤 같은 Lot을 다시 스캔하기까지 장비가 아무것도 안
    스캔한 시간). 용어 카드 5개를 화면 위에 둔다. **호기 탭**(전체 호기 · 호기마다) — 전체 탭에 `호기별 가동률 비교`(행 = 호기).
    **기간 행을 누르면 오른쪽 상세 창**(시간 구성 · 레시피별 유효 스캔 점유 · Error 원문별 잃은 시간). **24시간 시간표**: 전체 탭 =
    하루 × 호기(◀ 날짜 ▶), 호기 탭 = 선택 기간의 날마다 한 줄. Batch Report 막대(모두 Pass/Error 포함/점검) + 아래 노란 줄 =
    재스캔 전 대기, 아래 표 = 그 범위 Batch Report·대기를 시간순(원문 보기).
  · **Error 원문별 시간 산정**: Batch Time ÷ Dice 있는 행 수 = wafer 1장 몫, wafer마다 **자기** Error 원문(첫 문구)으로
    (한 장에 Error가 여러 종류여도 구분), 연쇄 Aborted·Skipped는 앞 Error 원문으로. Dice 있는 행이 없으면 Batch Time 을 Error 행
    원문 비율로. 재스캔 전 대기는 앞 Batch Report 의 Error wafer 원문 비율로 나눔(종전: 첫 Error 하나에 몰아줌). wafer 수 열은
    Dice 없는 Error 행도 센다.
  · WPH 용어: 기준 WPH → **`정상 스캔 WPH`**(Lot 을 한 번에 25매 모두 Pass 한 Batch Report — 같은 Lot 재스캔 없는 것만),
    실효 WPH → **`실제 WPH (재스캔 포함)`**, 손실률 → **`처리량 감소`**(1 − 실제 ÷ 정상), 묶음 → `Lot 수`, Pass wafer 열 삭제(툴팁).
    **호기별 전체 WPH(레시피 통합)** 표, 레시피별 WPH 표, **정상 스캔 Batch Report WPH**(건수·합산·중앙값·최소~최대·평균
    Batch Time, WPH 분포 막대 클릭 = 구간 필터, 목록 → 원문), Lot별 실제 WPH 산점도, 처리량이 많이 줄어든 Lot.
  · **개발자 기능 켜고 끄기 안전장치(2026-10-04, 사용자 지적 — 재발 금지)**: 종전 프로토타입은 개발자 기능이 꺼지면 사람 선택이
    숫자에서 사라지고 켜면 다시 나타났다(토글이 결과를 바꿈). 규칙: ①**개발자 기능은 '고치는 화면'만 연다** — 결과 숫자는
    `추천 + 저장된 사람 선택(saved)`으로만 정해지고 저장된 선택은 꺼도 계속 적용(실제 앱: 엔진이 로컬 Cache 선택을 `lotmodel.build
    (overrides=)` 로 늘 읽고, UI 토글을 엔진에 넘기지 않는다) ②고쳤지만 저장 안 한 선택(draft)은 Lot 창 미리 보기에만 쓰고, 그대로
    끄려 하면 `저장하고 끄기/버리고 끄기/취소` 확인창 ③**조사·작업 중에는 토글 잠금**(시작 시점 기준으로 끝까지 계산) ④결과마다
    `선택 기준`(추천 / + 저장된 사람 선택 n건 / + 개발자 직접 선택 n건) 표시 — Lot 창 · 찾기·취합 결과 · Excel 첫 줄 ⑤저장된 선택이
    있으면 개발자 기능이 꺼져 있어도 화면 위 안내 막대 ⑥찾기·취합 결과를 개발자 직접 선택으로 만든 뒤 끄면 경고 +
    `추천으로 다시 취합`. 이 Lot 추천으로 되돌리기(개발자) 제공.
    **개발자 기능 ? 버튼**(토글 옆 · 안내 막대 · 끄기 확인창): 무엇을 하는지 / 켜고 끌 때 달라지는 것(Lot 창 취합 · 찾기·취합 ·
    안내 막대 · 저장 안 한 선택 · 결과 숫자는 같음) / 실수 막는 장치 / 언제 쓰나 / 저장 위치를 한 창에 설명(사용자 요청).
  사용자 피드백 대기.
- **Lot 추적 HTML(`param_manager/lotreport.py`)**: 조사(`batchreport_service.run`)마다 `BatchReport_Lot추적.html`
  (`LOT_HTML`, 결과 `lots`) 생성 — KPI · Lot 목록(검색/상태/호기/나눠 스캔/중복/호기 이동 필터) · Lot 클릭 → 묶음별 시도
  (원문 열기 `file:///`) + **Lot × 웨이퍼 오류 지도** + Dice 합계 · 원인별 Lot(연쇄 따로) · 점검 스캔 목록. 외부 의존 없음.
  · **Lot 판정 기준 = `lotreport.CRITERIA` 한 곳** — HTML 의 [? Lot 판정 기준], 웹 화면 '조사 시작' 옆 **? 버튼**
    (`desktop_batch.describe` → `lot_criteria`), tkinter 지표 선택창 [? Lot 판정 기준] 이 같은 문구를 쓴다(사용자 요청).
  · 웹 결과 '저장된 결과'와 tkinter 완료창에 `Lot 추적 HTML` 열기. 사람 선택 저장(중복 웨이퍼)은 다음 단계.

### Color · Gray 매칭 탭 + v10.0.0 (2026-09-30)

- 외부 도구 'AOI Color-Gray Matcher v16'(pywebview+Pillow) 이식. 상단 탭 `Color·Gray 매칭`(KEEP — 탭 이동해도 작업 유지).
- **Pillow 금지(추가 패키지 금지)라 픽셀 작업은 WebView canvas** 에서 한다(`frontend/src/ColorGray.tsx`: 디코드·Crop·
  썸네일·JPEG 인코딩). 엔진(`param_manager/colorgray.py` 헤드리스 + `desktop_colorgray.py`)은 탐색·좌표 매칭(원본 수식
  그대로 GW=3168,GH=1024,GP)·원본 읽기(`cgm_read` base64, 목록에 있는 파일만)·UI 산출 JPEG 저장(`cgm_put`, 이름은 엔진이
  만듦·JPEG 헤더 검사)·Excel(`cgm_finish`, openpyxl `Image` 서브클래스 `JpegImage` 로 Pillow 없이 삽입).
- 출력 = 로컬만(`batchreport_store.local_root`: OneDrive/네트워크/원본 겹침 거부). 기본 `{로컬}/ColorGray매칭/{폴더}/{시각}`.
  사용자 지정 폴더는 `DesktopColorGray.extra_roots` 로 `open_path` 허용. 원본 한도 5MB(`MAX_SOURCE`, v10.1.0) —
  base64 가 4MB IPC 프레임을 넘으므로 `cgm_read(offset)` 가 2MB(`CHUNK`)씩 나눠 주고 UI 가 이어 붙인다. 테스트 `tests/test_colorgray.py`(+ JPEG 픽스처
  `tests/colorgray_fixture.py`, UI 하네스 전체 흐름).

### 엔진 시작 5~10분 원인·수정 + v9.10.2 (2026-09-30)

- 진단 로그: 설정 읽기 15ms, **모듈 로딩 625s**(json 5s·copy 10s 등 소모듈마다 1.1s/10.2s 대기, 별도 파일
  `.pyd` 는 정상). PyInstaller 6 `pyimod01_archive` 가 **import 마다 PYZ(=exe 내장)를 다시 open** →
  보안 프로그램이 서명 없는 exe open 마다 검사. 검사 캐시가 있을 때만 0.2s.
- 수정: sidecar 빌드 `--debug noarchive`(워크플로·`tools/build_desktop.py` — **되돌리지 말 것**,
  `tests/test_desktop_diag.py` 가 고정). `.pyc` 가 `_internal/` 에 개별 파일로.
- `param_manager/desktop_boot.py`: 엔트리가 heavy import 를 스레드로 돌리는 동안 stdin 프레임을 큐에
  받고(`FrameQueue` — serve 가 그대로 읽음) 대기 요청에 `progress` 이벤트(모듈 수·경과)를 보낸다.
  설정 읽기 경로만 가볍게 분리하는 안은 기각 — batch+config 만으로 350개 중 310개(openpyxl 포함)를 import.
- `desktop_diag._process_age` Windows 핸들 타입 지정(GetCurrentProcess -1 이 32비트로 잘려 '측정 불가').

### 상세 진단 로그 + v9.10.1 (2026-09-30)

- '기존 설정 읽기'가 들쭉날쭉 = 화면의 첫 `configuration` 요청이 **엔진 모듈 로딩이 끝날 때까지 파이프에서
  대기**한 시간이 포함된다. 원인 분리용 `param_manager/desktop_diag.py`(stdlib 전용, 엔트리에서 **가장 먼저**
  import): 프로세스 생성→Python 시작(GetProcessTimes)·import 30ms+·세션/설정/스케줄러·요청 수신/대기/처리/단계·
  화면 타임라인(`diag_client`)·부팅 후 경과·메모리. 로컬 `Logs/상세_진단_로그.txt`(5MB 회전), 시작 전엔 메모리 버퍼.
  `diag_bundle` → Logs 의 txt 전부 zip(최근 3개 유지) — [설정 › 정보 › 진단 로그 묶기].

### 자동 감시 설정 마법사 개선 + v9.10.0 (2026-09-30)

- 파라미터 감시 마법사 = 주기·시간대 → **장비 연결 확인**(`pwatch_connections`: 호기별 `\\IP\c$`
  주소 복사·Win+R 안내, 445 확인 PROBE_GAP_SEC 간격 — 자격증명 미취급) → 감시 대상 → 확인·저장.
- 폴더 고르기는 버튼 바로 아래 인라인 패널, **레시피 여러 개**를 차례로 지정. 다른 호기 적용
  (`pwatch_copy_paths`)은 대상 장비의 실제 Job 목록을 보고 같음/유사 1개만 지정(여러 개·없음·
  미연결은 결과표 안내), 장비 사이 HOST_GAP_SEC.
- Commonality 감시 양식: 다중 레시피면 `stage='recipes'` → `cmwatch_recipes(indexes)` 로 고른 것만 편집.
  양식 지정 재진입 시 S/M 찾기 완료 전 이전 목록 선택 불가.
- 릴리즈 노트 = `docs/release_notes/v{버전}.md` — 워크플로가 있으면 태그+GitHub Release(zip 첨부) 생성.

### 설정 'AOI 장비 호기 루트' 일원화 + 개발자 zip 게시 (2026-09-28)

- **호기 폴더 하나**(예: `W:\AOI-9`)만 등록(`config_set_aoi_root`, config `aoi_roots`)하면 그 아래
  `Reports`(배치 리포트 분석)와 `Scanresult*`(백업본 포함, Commonality)를 함께 쓴다. 등록·수정 때
  한 번만 폴더를 보고(`desktop_config.find_report_dir`) **구 키 `wph_report_paths`·`commonality_roots`
  를 같은 값으로 맞춘다**(기존 프로그램과 설정 파일 공유 — 배치/Commonality 코드도 이 키를 계속 읽음).
  목록 표시(`aoi_view`)는 경로 문자열만 본다(장비 공유 접근 금지). 구 설정은 한 호기로 묶어 'legacy' 표시.
- **호기별 추가 폴더**(`config_set_aoi_extra`, kind=report → `batch_extra_paths`, kind=scanresult →
  `aoi_extra[m].scanresult`). Scanresult 추가분은 `desktop_config.scanresult_roots_for` 로
  수동 조사(`cmrun.plan`)·감시 후보·감시 회차(`cmwatcher` 의 roots 값이 목록이면 전부)가 함께 뒤진다.
  모든 목록은 이름 순(`name_key`, AOI-9 < AOI-10).
- **호기별 장비 Job 폴더**(#79, v14.1.11, `config_set_aoi_job_dir`, config `aoi_job_dirs` {호기: `D:\Job` 또는 `\\IP\d$\Job`}).
  CAMTEK 호기 표의 [Job 폴더] 열. 비우면(또는 `C:\Job`) 키를 지우고 기본 `\\IP\c$\Job`. 경로 변환은 `watcher.job_root_unc(ip, job_dir)`
  (`D:\Job` → `\\IP\d$\Job`). 파라미터 자동 분석 및 취합(`ParamWatch._job_root` · `_collect_fixed` · `collect_equipment(job_root=)`),
  Recipe 업데이트(`DesktopUpdate._job_dirs` → `collect_equipment(job_root=)`), 장비 연결 확인(`check_machine_connections(job_dirs=)`)이 쓴다.
  ManReClassify(`c$\Bis\data\dds`)는 Job 위치와 상관없이 c$ 그대로. 저장 때 장비 폴더는 열어 보지 않는다.
- **새 버전 게시 = GitHub Actions 아티팩트 zip 업로드**(`desktop_appupdate.publish` 가 .zip 을 받음 —
  로컬 Temp 에서만 풀고 package-manifest 검증 후 재압축 게시). **앱이 GitHub 링크에서 직접 받지 않는다**:
  아티팩트 링크는 GitHub 로그인(토큰 보관) 필요 + 서명 없는 exe 의 인터넷 다운로드→실행 파일 교체는
  Defender 다운로더 탐지 위험(2026-08 삭제 사고와 같은 유형). 런타임 인터넷 금지 원칙 유지.
- **웹 앱 자동 업데이트 교체 = 엔진 exe 자신(스크립트 파일 금지, 2026-10 Para #31)**: v12.7.16 까지 쓰던 숨김
  `web_update.bat`(Temp, `ping` 대기 · `rmdir /s /q` · `start` · `del "%~f0"` 자기 삭제)이 Defender 클라우드 ML 에
  `Trojan:Script/Wacatac.F!ml` 로 차단됐다. → `desktop_appupdate.prepare` 는 검증한 새 `sidecar\` 를 업데이트 Temp 의
  `swapper\` 로 복사하고 `swap.json` 을 쓴다. `launch` = `swapper\Camtek_AOI_engine.exe --apply-update`
  (`tools/desktop_engine_entry.py` 맨 앞 분기 → `param_manager/desktop_swap.py`). 경로 인자 없음 — 계획은
  `<실행 엔진 폴더>/../swap.json` 에서만 읽고 `<install>`→`.prev`, `.new`→`<install>` 고정 형태만 허용.
  .bat/.cmd/.ps1/.vbs 를 새로 만들어 실행하는 코드를 다시 넣지 말 것(`tests/test_desktop_appupdate.py` 가 고정).
  exe 파일 속성에도 회사 · 설명 · 저작권 칸을 채운다(`tools/set_version.py`, `tauri.conf.json` bundle publisher/copyright).

### 최신 재개: 문서 작업 worker (2026-09-22 KST)

`aec6d01` 이후 문서 열기/셀 저장/행 추가는 accepted 후 worker 완료 이벤트를 반환한다.
페이지 조회는 동기 메모리 조회다. 작업 중 중복 편집을 거절하고 종료 시 저장 완료를 기다린다.
실제 SMB의 블로킹 호출을 강제 종료하지 않는다. 최신 AI_HANDOFF/REV1_IMPLEMENTATION 참고.

### 최신 재개: 공유 문서 행 추가 (2026-09-22 KST)

`eed56a2`에서 이어 기존 공유 문서 마지막 행 추가를 새 UI에 연결했다.
제한 IPC `document_append(snapshot, values)`, 기존 잠금/변경 검사와 원자 교체를 재사용한다.
기존 숨김 자격증명 열을 노출/복제하지 않는다. 상세 검증과 잔여 작업은 최신 인수인계를 읽는다.

### 최신 재개: Commonality 저장 결과 비교 (2026-09-21 UTC)

`version_rev1`의 `33ec8c1` 이후 저장 결과 목록·비교·페이지·Excel 출력 연결.
전체 개편은 미완료이며 신규 Commonality 조사/감시와 Windows 실기 검증은 남아 있다.
`docs/REV1_IMPLEMENTATION.md` 및 `docs/AI_HANDOFF.md`의 최신 항목을 먼저 읽는다.
전체 Python 검사 41개 파일과 프런트엔드 빌드 통과. 운영 배포하지 않음.

### 대규모 개편 새 UI 연결 (2026-09-21, Codex)

- 현재 구현 상태는 `docs/REV1_IMPLEMENTATION.md`의 A0~A6 표가 기준이다.
- native 고정 sidecar/React와 Python 도메인 어댑터 연결, 배치 조사, 가상화 Recipe
  비교·색상·비고, 고정 공유 문서 셀 편집, 시험 패키징 도구를 추가했다.
- backend 경계: 등록 호기/기존 save_dir만, 로컬 배치 결과, 잠금·변경 확인 공유 편집.
  새 batch_last는 로컬 Cache 별도 schema 1이며 구 앱 설정을 덮어쓰지 않는다.
- 전체 기능 전환 완료가 아니다. native Windows 빌드는 windres/환경 권한에서 막혔다.
  기존 앱·빌드·배포 코드를 보존했고 운영 배포하지 않았다. IPC/패키징 상세 문서를 읽는다.

### 대규모 개편 A1 체크포인트 (2026-09-20, Codex)

- 최신 사용자 지시에 따라 계획 A 보류를 해제했다. 실행 기준은
  `docs/Para_version_rev1_master_plan.html`, 상태는 `docs/REV1_IMPLEMENTATION.md`이다.
- 기존 `version_rev1` HEAD `4951f44`에서 이어 작업한다. 분기 원본은 UX 브랜치 `28c805f`.
- `param_manager/desktop_ipc.py`는 메모리 내 분석 전용 stdio 프로토콜이다.
  장비 접근/파일 저장/임의 shell 기능이 없다. 기존 Python 분석 엔진을 재사용한다.
- 취소는 계산 전후 경계에서 협력적으로 처리한다. 현재 계산 중간 중단은 지원하지 않는다.
- 아직 React↔Tauri↔Python 연결 및 Windows 패키징은 미완료다. 정적 화면을 실제 앱 완성으로
  오인하지 말 것. Rust 컴파일러가 없는 환경에서 네이티브 빌드 성공을 주장하지 말 것.
- 아래 과거 기록의 UX 브랜치/개편 보류 안내는 과거 작업 범위이며 현재 지시가 우선한다.

### 배치 리포트 분석 — lot 기준 재정의 + 결과 시각화 (2026-09-21)

- **lot = (Job/Setup, Lot 열 최빈값)**. batch report 1장 = 스캔 세션 1회이지 lot 이 아니라,
  중단·재스캔되면 한 lot 이 리포트 2~3장(최대 9장)으로 나뉜다. `batchreport.model` 이
  각 batch 에 `lot`/`lot_key` 를 매기고 wafer 에 `job_setup`/`lot`/`lot_key` 를 전파.
  `is_lot_placeholder` 로 미판독 `LoadPort A`/`-`/빈칸은 lot 에서 제외(최빈값 계산 시).
- **모든 count 지표에 Lot 수 열 추가**(M03 유형별·M04 성격·M05 Aborted): 같은 lot 이
  재스캔으로 리포트가 여럿이어도 lot 은 1로 센다.
- **M08 = Recipe(=Job/Setup)별 정상 Dice 통계**(구 per-wafer Recipe(s) 열 폐기 —
  2D/PI_Bubble/x20 처럼 지저분했음). Scanned/Bad/Good 평균+Bad 중앙/P95/최대. HTML 은
  Bad 비율 100% 누적막대(Scanned 규모가 recipe마다 수십~수천이라 절대길이는 안 보임).
  Good=원문 Good Dice, 없으면 Scanned−Bad. M09 baseline 도 recipe 키를 job_setup 으로.
- **M10 = 'Lot 스캔 이슈율'**(구 per-report 완주율 폐기 — batch report 에 lot 기대 매수가
  없어 측정 불가, B안 확정). lot 마다 스캔 중 이슈 여부·재스캔(리포트≥2) 여부를 보고,
  전체 lot 중 문제 lot 비중 + '문제 Lot 상세'(스캔 시도 수·포함 이슈 유형·기간).
- **M04 = 'Error 성격 분류'**(이름 변경). HTML 에 **성격 → 포함 Error 유형** 표를
  cat2char 역매핑으로 자동 생성(실제 나타난 유형만).
- HTML 결과는 문서형(헤더 메타·색 KPI·지표별 목적/해석·성격색 막대·범례). 요약 KPI 는
  Lot 기준(정상 스캔 비율·분석 Lot 수·이슈 Lot%·재스캔 Lot%). `summary` 키 재명명
  (`Batch(리포트) 수`·`Lot 수`·`이슈 발생 Lot 수`·`재스캔 Lot 수`).
- 실제 AOI-25 539리포트 취합텍스트로 end-to-end 검증(303 lot·이슈 121·재스캔 123).
  `tests/test_batchreport.py` 갱신(Aborted 보정 Lot 열·유형별 빈도 Lot 열·lot 그룹/M10/M08).
- **M02 자정 보정**: 자정 넘긴 배치를 시작일에 통째로 넣던 일 139.9% 버그 → 걸친 버킷에
  시간 배분. 컬럼 간소화(스캔 시간·기간 길이·가동률·비스캔 시간)+용어 노트, '최근 기간'
  막대 제거, 가동률 시계열 Y축 0~100% 고정. M06 재시작=**같은 lot** 연속 리포트 간격.
- **M07(복구 baseline) 폐지** → M06 '유형별 재시작 간격' 표의 '(전체 유효)' 행으로 합침
  (METRICS 10개). compute 는 알 수 없는 지표 키를 조용히 무시(구 설정의 M07 대비).
- **결과 HTML 폴리시(외부 라이브러리 0 — CSP·오프라인 유지, 순수 CSS/JS)**: 지표 버튼 탭
  (한 번에 하나·fadeup 전환)+[방법론] 패널, 둥근 카드·부드러운 hover/전환, 표 열 머리
  클릭 정렬. **Lot 이름 클릭 → 드릴다운 모달**(그 lot의 리포트별 시각·매수·이슈 원문 +
  '📄 원문 열기'=`file:///{source_folder}/{source_file}` 로 실제 .htm 열기 훅. 경로 없으면
  '원문(경로 없음)' 비활성). 데이터는 `window.__LOTS` 로 임베드(`_lot_drilldown`).
  M04 표=성격·설명·실제 error 원문 3열, M10 포함 이슈 유형=원문 줄바꿈. `batchreport_ui`
  상태줄 summary 키 갱신.

### 배치 리포트 분석 확장 (2026-09-20, Codex)

- 최신 사용자 지시: 이 브랜치에서 배치 분석만 구현. 대규모 개편과 `version_rev1`은 보류.
  아래 과거 `version_new` 작업 지시는 당시 기록이며 현재 브랜치 기준은 이 절이다.
- 구현/계산 정의/사양서와의 차이/보안/검증: `docs/BATCH_ANALYSIS_IMPLEMENTATION.md`.
- `batchreport*.py`가 11지표, 로컬 증분 cache, HTML/SVG/Excel, 대시보드, tkinter를 담당한다.
  WPH 기존 산출물은 M01 선택 시 보존한다. 추가 런타임 의존성과 장비 쓰기는 없다.
- 캐시는 raw report+signature 단일 JSON 원자 교체. 과거 파일 늦은 도착/동일 이름 다른 내용/
  조사 범위 변경을 다룬다. 고정 dashboard는 M02 선택 시 갱신한다.
- 자동 조사 기본 OFF, 24시간 주기 + watcher backoff. `last_run`은 watcher가 읽는
  `%Y-%m-%d %H:%M:%S` 형식(ISO T 형식을 쓰면 매분 재실행되므로 금지).
- 실제 419건 sample 정답 재현과 Windows GUI/Excel/장비망/빌드/배포는 미검증.

### WPH 상태 분류 (2026-09-15)

- WPH 화면은 마지막 조사 시작의 호기/검색어만 복원한다(wph_last_investigation).
  폴더 경로로 자동 선택하지 않는다. 검색 이력을 누적하지 않고 조사 시작 때 교체 저장.

- 축 표시를 명시하고 시간축에 약 5개 날짜·시간 눈금을 배치한다.
  항목명은 축, 단위 포함 수치는 막대 위에 표시해 의미와 가독성을 함께 유지한다.

- 최신 차트: 34cm 폭 세로 배치, 단위 포함 수치 라벨.
  오류 종류는 분할하지 않고 지표별 한 차트에 모두 표시(2026-09-16 수정).
  항목 수에 맞춰 높이/배치 간격을 늘리고 숫자축은 0부터 오른쪽으로 증가,
  정수 눈금 간격을 최소 1로 지정한다. Report 수와 Wafer/Slot 건수는 각각 유지.
  WPH/Batch 소요시간은 Report 내부 Batch End 순서 및 실제 시간 X축을 사용한다.
  시간 미확인 건은 추이에서 제외·건수 표시하며 분포/누적 집계에는 계속 반영한다.

- 후속: 05_대시보드 실제 WPH 차트 3개 생성(wph_charts.py).
  07_상태요약 아래의 오류 차트 2개는 09_상태상세 행을 기준으로 집계한다.
  차트용 값은 생성 시점 snapshot으로 수동 셀 편집 시 자동 재집계하지 않는다.

- wph_status.py가 WPH 엑셀의 상태요약/Report목록/상태상세/파싱오류 및 기본 차트 2개를 생성.
- Error/Failed/Aborted/Skipped/Nothing to Scan 등 원문을 보존한다. 빈 상태는 정상 제외.
- 유형별 Report 중복 허용, 전체 이슈 Report 중복 제외. 슬롯 수는 원본 표 행 기준이다.
- 기존 WPH 계산식과 조사 파일 선택·로컬 출력 원칙 유지. 추가 장비 읽기 없음.

### 파라미터 UX·색상 (2026-09-14)

- 색상 코드 입력과 함께 실제 색상표·미리보기 제공. 양식 하단 ‘색상 보고 선택…’은
  선택한 여러 파라미터에 일괄 적용한다. 행별 위젯 없이 캔버스 셀 배경으로 색 표시.

- version_new에서만 작업. 변환계수 창 스크롤, 왼쪽 장비풍 회색 표시/색상 칸,
  오른쪽 비교 구조 유지, 비고 셀 위치 수정. 장비 값 조절 슬라이더는 넣지 않는다.
- 장비화면이름.xlsx 마지막 열 색상코드 추가. (Alg, 원본항목) 키로 재사용한다.
  양식은 색상코드 텍스트 편집·확정 저장, 값 확인은 색상 칸 더블클릭·명시적 저장.
- 상세 사용법/검증/구버전 쓰기 호환 한계: docs/UX_PARAMETER_COLORS.md.
- 새 색상 기능도 기존 장비 읽기 전용·OneDrive 쓰기 제한을 지킨다.

### version_new 검토 (2026-09-13)

- 이번 작업과 다음 인수인계는 `version_new`만 사용한다. 원본·다른 브랜치는 수정 금지.
- 변경 목록·검증 범위·OneDrive 한계·Windows 실기 항목은 `docs/REVIEW_VERSION_NEW.md`.
- 공유 폴더 임시 JSON 추가안은 철회. atomicfile은 로컬 사용자 설정에만 적용한다.
- 장비 읽기 전용, net use 미사용, 접속 간격, 로컬 staging, 공유 쓰기 최소화 유지.
- WPH 초과 행 수식/선택, Commonality 대기 폴더, GUI 작업 콜백, 업데이트 백업을 수정.
- 같은 버전의 다른 exe 덮어쓰기 게시 금지. 실제 신규 배포는 8.0보다 높은 버전으로 빌드.
- 과거 문서의 '완전 오프라인/네트워크 불필요'는 앱 직접 인터넷 호출이 없다는 의미로
  제한한다. 장비 SMB와 사용자의 OneDrive 클라이언트 동기화는 별개로 필요하다.

### 빌드 이름/버전 변경 (2026-09-13)

- 프로그램 이름은 `Camtek_AOI_manager`. `build.bat`는 `build_exe.bat` 호출용 진입점.
- 빌드 입력 버전(예: 8.0)을 내부 __version__, Windows 파일 속성,
  `dist/Camtek_AOI_manager_v8.0.exe`, 게시 파일명에 동일하게 적용한다.
- 빈 버전 입력 시 중단한다. 저장소 초기값은 사용자 현재 버전에 맞춰 8.0으로 갱신.
- updater는 구 `Camtek_AOI_Parameter_manage_v*` 이름도 인식해 이전 게시본과
  롤백 보존/정리의 호환성을 유지한다. 아래 과거 고정 빌드명 설명보다 이 결정이 우선한다.

매 세션 먼저 `AGENTS.md`와 `docs/AI_HANDOFF.md`를 읽고 그 절차를 따른다.
공통 협업 규칙의 원본은 `AGENTS.md`, 상세 설계와 기존 결정은 이 파일에 유지한다.
과거 브랜치명·완료 상태는 역사적 기록일 수 있으므로 최신 코드와 인수인계를 대조한다.

## 3차 재설계(2026-07, 확정) — 저장 폴더 모델

- **첫 실행에 저장 폴더 1곳 지정**(config `save_dir`). 이후 모든 산출물이 그 안에.
- **초기 3개 독립 파일**(저장폴더 안, 없으면 생성/선택 → `refdata.py`):
  `장비 IP 주소.xlsx`[호기,IP,접속ID] · `참고자료.xlsx`(자유 메모 그리드) · `특이사항.xlsx`.
- **호기 목록 = 장비 IP 주소 파일 기준**(고정 34호기 폐기). 호기 추가 = 이름+IP → 그 파일 기록.
  참고자료는 순수 메모, 특이사항/참고자료는 **셀 색상 저장** 지원. 탭에 '장비 IP' 추가.
- 폴더: `{저장폴더}/양식/{레시피}/{생성시간}/{레시피}_{호기}호기_참조_{시간}.xlsx`(확정),
  그 아래 `관련파일/`(`_원본_`·`_수정본_` 엑셀만 — **원본 ini 는 로컬**). `{저장폴더}/파라미터 값 취합/
  파라미터 값 취합_{시간}.xlsx`(레시피별 시트, 참고자료 전체 호기 열). 규칙은 `workdirs.py`.
- 탭: **파라미터 값 확인 / 양식 만들기 / 특이사항 / 참고자료**.
- '값 확인' = **최신 취합 자동 로드**(멀티시트 병합, 읽기전용). 액션바: 값 업데이트 /
  이력 확인 / 최신 취합 새로고침. ⋯파일 = 저장폴더 변경 / 다시 읽기 / 장비 다운로드.
- **양식 만들기**: 레시피(PI2·3·4/RDL1~4/**기타 직접입력**) → 신규(장비/로컬) →
  **변형별 계수: RTP.txt(표시값)↔ini(원본값)로 자동 추정 후 추천**(`coef_detector`;
  사용자가 확정/수정). `ini_parser.transform_value(raw,transform,scale)`, 확정 계수는
  양식 `추출_요약`에 저장(값 업데이트가 재적용) → `formbuilder`
  수정본 생성 → **실제 Excel** 편집 → **[편집 완료]** → 확정. 원본(편집 전) 별도 보존.
  "이전 버전 불러오기" = 생성시간 폴더 선택.
- **기존 양식 수정하기 = 초안('원본') 기준(2026-08 확정)**: 확정 양식에는 **체크한
  항목만** 들어 있어 그것만 읽으면 파라미터를 **빼는 것만** 됐다. 그래서 회차 폴더의
  `관련파일/…_원본_….xlsx`(전체 후보 목록)를 찾아 그것으로 편집기를 연다
  (`workdirs.form_candidate_path` — `_원본_` 우선, 없으면 `_수정본_`).
  `formbuilder.initial_to_pivot`(사용=N 포함 전체 복원) +
  `merge_form_into_candidates`(확정본을 덮어써 사용 항목 체크·사람이 고친 이름/
  변환방식 유지). **매칭은 이름이 아니라 설정키**(`formbuilder.ext_key` =
  변형+설정파일+Section+설정Parameter, `collate._ext_key` 와 같은 원칙) — 이름으로
  맞추면 사람이 바꾼 이름이 '새 항목'으로 튄다. 확정본에만 있는 행은 덧붙여 보존.
  · **후보 유무를 미리 안내**: `workdirs.form_version_status` 로 레시피/버전 목록에
    `✔ 항목 추가 가능` / `⚠ 원본 없음` 을 붙인다.
  · **무엇을 기준으로 열지 항상 고른다**(`_ask_edit_source`) — ①저장된 원본(있을
    때·기본) 또는 다른 회차 원본 빌려오기(`any_candidate_for`) ②🖥 장비에서 다시
    읽어 합치기 ③📁 로컬에서 다시 읽어 합치기 ④확정본만으로 열기.
    **②③은 원본이 있어도 항상 노출**한다(2026-08) — 저장된 원본은 그때의
    스냅샷이라 **파서 규칙이 바뀌어도 반영되지 않는다**. 항목 구성까지 최신으로
    맞추려면 다시 읽어야 한다. `_recollect_for_edit(source=)` 가 고른 소스로
    수집→`merge_form_into_candidates`(기존 선택 유지, 새 항목만 추가).
    수집 staging 은 **반드시 로컬**(`localdirs.new_temp_run`).
  · **값은 스냅샷과 무관하게 최신 파서로 갱신된다**: `collate` 의 1차 키
    (`_ext_key`)에는 OpticPreset 섹션명이 들어가 target 이 바뀌면 깨지지만,
    target 의 `alg` 가 항상 `Scan2d` 로 통일돼 있어 2차 이름 키(`_name_key`)가
    붙는다. 그래서 **양식은 그대로여도 값 업데이트는 올바른 optic 값으로 채워진다**
    (양식의 항목 구성만 다시 읽기가 필요).
  · **원본은 항상 남긴다**: 종전에는 '엑셀에서 편집하기'를 거친 회차에만 초안이
    생겨 화면 편집기로 바로 확정한 회차는 되살릴 수 없었다. 이제
    `_form_param_editor.confirm()` 이 확정과 함께 원본을 쓴다
    (`_save_candidate_snapshot` / 기본 경로는 `work()` 안에서). 저장 실패는
    확정을 막지 않는다(E116/E119 로그만).
- **값 업데이트**: 레시피 선택 알림 → **IP↔호기 매칭창**(IP로 새 열 만들지 않음) →
  **하위 레시피(변형) 이름 매칭 확인창** →
  `collate.build_collation`(설정키 매칭, **직전 취합본 이어받기**, 불일치 검출) →
  `파라미터 값 취합_{시간}.xlsx`.
  · **하위 레시피 이름 매칭은 항상 한 번 확인한다(2026-08 확정)**: 상위 레시피는 같아도
    하위(변형) 이름이 다르면(`2D+3D_CAMTEK` vs `2D+3D CAMTEK`) 변형이 행 키의 일부라
    값이 안 채워진다. **취합 전에** `collate.variant_match_table`(양식 변형 ↔ 수집 변형,
    자동매칭은 `norm_key` = 대소문자·구분자만 무시)로 표를 만들어
    `_confirm_variant_match` 확인창(**왼쪽=양식 이름, 오른쪽=복사해온 이름 콤보, 자동매칭
    미리 선택**)을 띄운다. 사람이 확인/수정 → `collate.apply_variant_map` 이 피벗의
    `mag`(변형)를 양식 이름으로 바꾼다. GUI=`_match_variants(forms, pivot)`(변형이
    빈칸뿐이면 창 생략). **commonality 조사(`_cm_collate`)도 `collate_lots` 전에 같은
    확인**을 한다(양식이 다른 Lot 에 재사용될 때 하위 이름 어긋남 방지). **무인
    자동 감시(`cmwatcher.survey_items`)는 창을 못 띄우므로 `collate.auto_variant_map`
    (norm_key 안전 범위)만 자동 적용**한다.
  · **매칭한 하위 레시피는 결과에 원래(수집) 이름을 괄호로 병기한다(2026-08 확정)**:
    양식 이름으로 통일하면 복사본의 원래 이름이 사라지므로, 결과 `하위 Recipe` 칸을
    `양식이름 (원래이름)` 으로 쓴다(`collate.variant_display`, `invert_variant_map`
    으로 `{수집→양식}`을 `{양식→원래}`로 뒤집어 `collate_recipe(variant_orig=)`·
    `build_collation`·`collate_lots` 에 전달). **표시만 바뀌고 매칭·키에는 영향 없음** —
    `collate_recipe` 는 clean 변형(`pr.Recipe`)으로 매칭하고 `rec["Recipe"]` 만 병기.
    이어받기·누적 키는 `collate.strip_variant_orig`(뒤 괄호 제거)로 clean 이름만 쓴다
    (`load_prev_values`·`merge_lot_result` 의 rkey). 값 업데이트·commonality·무인 감시
    모두 병기된다(무인은 auto_variant_map 기준).
- **레시피 삭제(2026-08 확정 — 범위 고정)**: 양식 만들기 탭 `🗑 레시피 삭제`
  (값 확인 카드 우클릭도 같은 창). `_delete_recipe_dialog`/`_delete_recipe_run`.
  · **지움** ①`양식/{레시피}/` 전체 — 지우지 않고 **로컬 `CamtekAOI/삭제보관/
    {레시피}_{시각}/` 으로 이동**(`workdirs.move_recipe_dir` +
    `localdirs.new_deleted_slot`, 되돌리기 가능) ②**최신** 취합본의 그 시트
    (`collate.delete_recipe`) ③`감시설정.json` 의 그 레시피(`watcher.drop_recipe`
    — 호기별 폴더 지정·목록·plan.recipe_map. 안 지우면 무인 회차가 없는 폴더를
    계속 찾아 실패 로그만 쌓인다).
  · **안 지움** 과거 취합본(이력 확인의 비교 대상) · `변환계수.xlsx`(레시피 키가
    없다 — 호기+변형 기준이라 여러 레시피가 공용) · 변경보고서 등 과거 기록.
  · **보관은 반드시 로컬**: 저장폴더 안에 백업을 만들면 지운 파일이 그대로 다시
    동기화된다(`move_recipe_dir` 이 저장폴더 안 경로면 ValueError).
  · 안전장치: 전역 잠금 `양식_{레시피}` · 미리보기(`recipe_delete_preview` —
    버전/파일/용량) · **레시피 이름 직접 입력**해야 버튼 활성 · 엑셀이 그 폴더
    파일을 열고 있으면 거부(파일이 양쪽에 걸쳐 남는 것 방지).
  · **되돌리는 법을 삭제 전·후 둘 다에서 안내**한다 — 지운 게 아니라 옮긴 것이라
    어디에 있는지 모르면 되돌릴 수 없다. 문구는 `_recipe_restore_text` 한 곳에서
    만들어 확인창과 완료창(`_recipe_deleted_window`, '📂 보관 폴더 열기' 버튼)이
    같은 내용을 쓴다. 절차 = 보관 폴더를 `{저장폴더}/양식/` 으로 옮기고 이름에서
    `_{시각}` 을 지운 뒤 ⋯파일 > 다시 읽기.
- **이력 확인**: 취합 폴더 파일 2개 선택 → `history.diff_files`(멀티시트) → **다른 부분만**
  새 창(Treeview) + 변경내역 엑셀(비고 메모).
- 오래 걸리는 작업은 `_run_busy` 로딩 모달 + 백그라운드 스레드.

헤드리스 모듈(모두 테스트됨): `refdata.py`, `workdirs.py`, `formbuilder.py`, `collate.py`,
`history.py`. 매칭 정규화는 **한글 보존**. (`versioning.py`는 폴더 버전으로 대체·삭제됨.)

## Commonality 조사 (브랜치 `claude/commonality-survey`, 설계: `docs/commonality_조사_설계.md`)

Scanresult 아래 여러 **Lot**의 파라미터 변경/공통성 조사. 탭 'Commonality 조사'.
**계획 엑셀 열(2026-09 사용자 지정)**: 디바이스명·공정번호·S/M·AOI호기·**이슈 Lot**(구 'fail여부' — 읽을 때
별칭으로 통일, `commonality.ISSUE_KEY`). **생성일자 열은 두지 않는다**(S/M 폴더 생성일시는 조사 때 폴더에서 읽음).
결과 `_정보` 시트 행 이름도 '이슈 Lot'(구 'Fail' 도 읽음).
경로 `{루트}/{호기}/Scanresult/{2D@디바이스_레시피}/{공정번호}/{S/M}/{슬롯}/`.
**조사할 슬롯(웨이퍼) 폴더는 S/M 선택창에서 고른다 — 다중 선택**(기본=이름순 첫 번째).
행 오른쪽 `슬롯 n/N ▾` 버튼 → `_cm_pick_slots`(체크박스 다중) · 하단 '슬롯 일괄:
첫 슬롯만/전체 슬롯'. 여러 개 고르면 `commonality.expand_wafers`/`expand_all` 이
**슬롯마다 별도 조사 대상**으로 펼치고 라벨에 `·{슬롯}` 을 붙인다(1개면 라벨 유지 =
이전 결과와 열 이름 연속). 관련 = `list_wafers`/`set_wafer`/LotFolder
`wafer_choices`·`wafer_picks`.
**S/M 폴더 매칭은 3단계까지만(2026-08 확정)**: ①정확일치 → ②포함(양방향) →
③**토큰 겹침**(`_tokens`, 'SUA RERURN PG8E10'·'PG8G17 NFN RETURN 2D+3D 100' 같은
오타·군더더기 흡수). **그래도 못 찾으면 '폴더 없음'** — 관계없는 폴더를 후보로
올리지 않는다(4단계 폴백 금지).
**①과 ②는 합쳐서 돌려준다(2026-08 수정)** — 종전에는 정확일치가 하나라도 있으면
거기서 끝내서 `ASD` 를 찾으면 `ASD` 만 나오고 `ASD X20`·`ASD REWORK` 같은 **변형이
통째로 숨었다**. 어느 것을 조사할지는 사람이 고르므로 후보를 다 올린다(정확일치가
맨 앞 = 기본 선택). ③은 ①②가 **둘 다** 빈 경우에만(느슨해서 노이즈가 된다).
공정번호는 `contains=False` 라 여전히 정확일치만(6412 ≠ 64120). 선택창에 **S/M 폴더 수정시각**(`folder_mtime` → `LotFolder.scan_time`)을 표시해 언제
스캔된 자료인지 보고 고르게 한다. 이 값이 **Scan 일자**로 조사 결과 엑셀의
**파라미터 첫 행**(헤더 1행 바로 아래 2행, Parameter=`SCAN_ROW_LABEL`, 각 S/M 열
밑에 시각)과 비교표 3번째 열에 들어간다. `read_lot_result` 는 그 행을 파라미터가
아니라 `scan_times` 로 빼서 돌려준다(비교표 파라미터 열에 중복되지 않게).
호기 1대씩: ① 호기 선택(호기 폴더 config 저장, 그 아래 Scanresult 백업본 전부 자동 탐색) → ② Lot 계획 엑셀(디바이스명/공정번호/S·M/AOI호기)
업로드→호기 필터→폴더 실재 확인 → ③ 안전 복사(downloader, 원본 read-only) → ④ 양식 만들기
(제목 지정, 양식 만들기와 동일: OpticPreset 추림·계수·추천, **Lot 구조 diff 확인**) →
⑤ Lot별 값 조사(collate 재사용)→호기 결과 엑셀 → ⑥ 호기 취합·비교(행=S/M/호기, Zone그룹 정렬, 과반수
이탈 색칠, fail여부=Y S/M 노란색) + ⑦ tksheet 뷰어(변경열만 필터·이탈 요약). S/M 변형(CFG X20 등)
다중 후보는 선택 모드(기본 전체). 헤드리스=`commonality.py`(테스트됨),
경로=`workdirs.commonality_*`, GUI=`equip_app._view_commonality`/`_cm_*`.
**디바이스별 분리(2026-08 확정)**: 한 계획에 디바이스가 여러 개면 **디바이스마다
레시피/파라미터가 달라 양식도 따로** 만들어야 한다. `_cm_make_form` 이 진입 시
`commonality.group_lot_dirs_by_device`(lot_dirs+`lot_devices`, 등장 순서 보존·미상 처리)
로 그룹핑해 **디바이스별 자동 순차** 진행(`_cm_process_device`→`_cm_start_recipes_for_device`).
디바이스마다 진행 알림(가독성) 후 그 디바이스의 lot_dirs 만으로 레시피 큐를 돌린다
(디바이스→레시피 2단 중첩). 양식·결과 이름 = `조사제목_디바이스[_레시피]`. 단일
디바이스면 기존 `_cm_make_form_single` 흐름 그대로. 디바이스/레시피 큐 완료는
`_cm_process_recipe` 가 `dev_queue` 유무로 분기(다음 디바이스 or 최종 알림).
**다중 레시피(2개+) 자동 처리(2026-07 확정)**: 스캔 폴더에 `RecipesInfo.ini`(각 [Recipe-N]
Name=PI/PI_Bubble…) + 무접두=Recipe-1, `RecipeN-` 접두(Recipe N: OpticPreset/
ActiveScenarioOptics/Zones) 파일이 있으면 **레시피별로 값이 다르므로 분리**. `_cm_make_form_single`
이 `commonality.detect_recipes` 로 자동 감지→알림창→**레시피별 순차**(편집기→값 조사) 진행,
레시피마다 양식 엑셀·조사 결과 따로. 파서는 `recipe_prefix` 로 해당 레시피 파일만 파싱
(`ini_parser.read_recipes_info`/`scan_tree(recipe_prefix=)`/`config_ini_files(prefix)`/
`read_optic_mag(_,prefix)`/`read_active_scan2d(_,prefix)`).
**접두 불일치 = '양식에 GlobalRTP 만' 증상(2026-08)**: `config_ini_files(prefix)` 는
GlobalRTP 만 공유본으로 폴백하고 OpticPreset/Zones 는 폴백이 없다. 그래서
RecipesInfo.ini 가 레시피를 2개로 선언했는데 폴더에 `RecipeN-OpticPreset.ini`/
`RecipeN-Zones/` 가 없으면 그 레시피는 GlobalRTP 만 읽혀 양식이 텅 빈다.
`form_preflight` 가 레시피마다 실제 파싱될 파일을 세어(`files[…]={global,optic,
zones,count,thin}`) `thin` 이면 진행 전에 경고한다(GUI `_cm_make_form`). 안전복사는 Recipe*-Zones/
및 접두 설정파일·RecipesInfo·ActiveScenarioOptics 까지 **상대구조 보존 복사**
(`downloader.collect_target_items`).

## Commonality 자동 감시 (2026-08 — 헤드리스 완료, **GUI 연결 남음**)

새로 생긴 **S/M 폴더**를 찾아 조사 계획에 넣는다. 헤드리스=`cmwatcher.py`(테스트됨).

- **감시 범위 = '감시 대상 Lot 계획'의 (디바이스, 공정번호)**(사용자 확정). 트리 전체를
  훑으면 호기당 폴더 수천 개를 매 회차 stat 해야 한다. 계획 조합만 보면 회차당 접근이
  **계획 행 수**로 끝난다. 경로 해석은 commonality 의 `_find_children`/`_bfs_exact` 재사용.
- **파일 이름을 구분한다**: `감시대상_Lot계획.xlsx`(무엇을 감시할지 — S/M 칸 없음, 그
  공정 아래 전부가 대상) vs `Commonality_Lot계획.xlsx`(무엇을 조사할지).
- **기억 키 = (디바이스, 공정, S/M) 정규화**(`sm_key`) — 경로로 기억하면 백업본
  (`Scanresult_260402` …)이 하나 생길 때마다 그 안 S/M 수백 개가 전부 '신규'로 잡힌다.
- **첫 회차는 기준선만**(`apply_scan` 이 `baseline` 을 보고 빈 목록 반환 — GUI 에 맡기면
  틀리기 쉬워 모듈에서 처리).
- **안정화 대기**: 폴더 수정시각이 `settle_minutes`(기본 10분) 이내거나 슬롯에 설정파일이
  없으면 미룬다(스캔이 끝나기 전에 폴더가 먼저 생긴다).
- **공정 폴더 mtime 이 그대로면 건너뛴다** — 디렉터리 mtime 은 자식 추가/삭제 시 바뀐다.
- 찾으면 알림 + **조사 계획에 행 추가**(`append_cm_plan`) — **생성일자**(`folder_created`,
  Windows=`st_ctime`)를 함께 적고, 사람이 관리하는 파일이라 **쓰기 전 백업 1부**.
  `생성일자` 열이 없는 구 파일에는 열을 만들어 채운다.
- 설정·상태는 **로컬** `CamtekAOI/Cache/commonality_감시.json`(Scanresult 루트 자체가
  로컬 설정이고 commonality 산출물도 로컬이라 그쪽에 맞춤). 장비 감시(`감시설정.json`)와
  **파일·잠금 분리** — 하는 일이 달라 한쪽 실패가 다른 쪽을 막으면 안 된다.
  주기/시간대/backoff 는 `watcher` 것을 재사용(복제 금지).
- **자동 조사까지 한다(2026-08 확정)**: 감지 → 계획 추가 → **안전복사 → 저장된
  양식으로 값 조사 → 결과 누적**(`cmwatcher.survey_items`).
  · **양식은 감시 대상마다**(`survey_key` = 호기+디바이스+공정. `set_forms`/`forms_for`/
    `missing_forms`). 감시를 켤 때 **대표 S/M 을 사람이 고르고** 그것으로 양식을
    만든다 — 후보는 `sm_candidates` 가 **생성일자 최신순**으로 준다(백업본 중복 제거).
    commonality 양식과 양식 만들기 양식은 **따로 관리**한다(형식은 같지만 섞지 않음).
  · **자동 감시 산출물은 전부 로컬 `자동감시/` 폴더**(`commonality_root(로컬)/{호기}/
    자동감시/` — `양식/`·`복사본/`·`대표SM복사/{시각}/`·`감시조사_*.xlsx`). 대표 S/M 도
    **로컬로 안전복사한 뒤 그 복사본을 읽는다**(`_cmw_build_form` 이 `cm.copy_lot` 으로
    복사 → `detect_recipes`/`parse_lots` 는 복사본 경로로. 원본(장비/백업)을 반복
    접근하지 않고 관련 파일을 로컬에서 관리 — 수동 조사가 Lot 을 먼저 복사해 읽는 것과
    같은 원칙. 원본은 read-only).
  · **다중 레시피(RecipesInfo.ini)면 레시피마다 양식·조사가 따로다(2026-08 확정)**:
    `survey_key` 하나에 양식을 **목록**으로 묶는다(`set_forms`/`forms_for`, 각 항목
    `{form, recipe, prefix, sm}`. 구 단일 dict 는 1개 목록으로 정규화 — 하위호환).
    `_cmw_build_form` 이 `cm.detect_recipes` 로 감지→레시피별 순차 편집(접두 `RecipeN-`
    으로 그 레시피 파일만 파싱, 수동 조사 `_cm_process_recipe` 와 같은 원칙). 회차
    (`run_cycle`)는 `forms_for` 의 **모든 양식**을 돌며 `survey_items(recipe_prefix=)`
    로 각각 조사→레시피별 결과 파일. 예전엔 대상당 양식이 하나뿐이라 **2번째 레시피가
    조사에서 통째로 빠졌다**(접두 없이 base 파일만 읽어 Recipe-1 만 반영).
  · **결과는 (호기,레시피)마다 파일 하나에 누적**(`commonality.merge_lot_result`,
    `cmwatcher.result_path`). 회차마다 새 파일을 만들면 파일이 불어나고
    `build_comparison` 이 중복을 안 걸러 **같은 S/M 이 여러 행**으로 나온다.
    이미 있는 S/M 은 값 갱신, 파라미터 행은 기존과 합집합.
  · **슬롯은 이름순 첫 하나**(무인이라 못 고름) — 단 **내용이 있는 슬롯 중** 첫째다
    (`usable_slots`/`slot_has_config`). 빈 슬롯이 이름순 앞에 있으면 그걸 읽고 0건이
    된다. 어느 슬롯을 읽었는지 결과에 남긴다.
  · **폴더 구조(사용자 지정 2026-08)**: 최상위 `자동감시/` → **호기** → 분류
    (`양식/`·`복사본/`·`대표SM복사/{시각}/`·`결과/`·`계획/`). `cmwatcher.watch_root`/
    `watch_dir(local, 호기, *sub)` 한 곳에서 만든다(result_path·copy_root·plan_path·
    `_cmw_build_form` 모두 경유).
  · **양식 지정 여부와 무관하게 Lot 계획 엑셀을 남긴다(사용자 지정 2026-08)**: 회차가
    찾은 S/M 을 `계획/Commonality_Lot계획_{호기}.xlsx`(`cmwatcher.plan_path`,
    `commonality.PLAN_FILENAME` 형식)에 `append_cm_plan` 으로 적는다 — **수동 조사
    (Commonality 조사 탭)에서 그대로 업로드**해 쓰라는 것. 양식이 있으면 그와 별개로
    값 조사(결과 파일)도 한다. 사용자가 따로 지정한 `settings.cm_plan` 에도 함께.
  · 결과 엑셀 정보 행 = **생성일자 → 호기(scan된 호기) → Scan일자 → 조사슬롯**
    (헤더 바로 밑, 그 아래가 파라미터. 사용자 지정 2026-08 — 생성일자·호기가 1·2행).
    **S/M 열은 최근 생성일자 순 정렬**(생성일자가 없으면 원래 순서 유지). 호기 행 =
    이 결과의 호기(각 S/M 열 밑 동일값). `read_lot_result` 가 넷 다 빼서 돌려주므로
    (INFO_ROW_LABELS) 비교표 파라미터 열에 안 섞인다. **수동 조사도** S/M 폴더
    생성일시를 잡아(`commonality.folder_created` → `LotFolder.created`, `_make_lotfolder`
    에서 채움) 같은 정렬·표시가 된다. cmwatcher 는 `cm.folder_created` 를 공유한다.
  · **양식 매칭이 `min_match`(기본 0.5) 미만이면 열은 남기고 색으로 표시**한다
    (`LOWMATCH_FILL` 연한 빨강 — 사용자 확정 2026-08). 빼 버리면 그런 S/M 이
    있었다는 사실 자체가 사라져 왜 비었는지 알 수 없다. 표시는 결과 엑셀 헤더와
    비교표 식별칸(`build_comparison` 의 `low_rows`)에 함께 들어가고, `_정보` 시트의
    `LowMatch` 행으로 회차를 넘어 유지된다. 다시 조사해 제대로 맞으면 자동 해제.
- **GUI(2026-08 연결 완료, 2026-08 위치 이동)**: Commonality 탭 **최상단 배너**
  `🔔 자동 감시 (여러 호기 무인)`(`_cm_watch_banner`). 종전엔 조사 단계 맨 끝 7번
  카드라 **초기 화면(호기 미선택)에서 안 보였다** — 조사는 호기 1대씩이라 `if not
  (machine and root): return` 위쪽에서 걸러졌기 때문. 감시는 여러 호기를 한 번에 도는
  별개 기능이라 **저장폴더 확인 직후·조사 단계보다 먼저** 그려 진입 즉시 보이게 했다.
  · `_cmw_dialog` — ON/OFF · 주기(watcher 프리셋 재사용) · 시간대 · 안정화 대기 ·
    **계획 파일 2개**(감시 대상/조사) · 호기 체크 + 호기별 `📋 양식 지정…`.
  · `_cmw_forms_dialog` → `_cmw_make_form` → `_cmw_build_form`: 대상마다
    **대표 S/M 을 최신순 목록에서 고르고**(`sm_candidates`) 그 슬롯으로
    `_form_param_editor` 를 열어 확정 → `set_form` 으로 대상에 묶는다.
  · **회차 로직은 헤드리스**(`cmwatcher.run_cycle` — 스캔→계획추가→조사→저장).
    `_cmw_cycle_work` 는 로컬 루트·변환계수만 넘기는 얇은 래퍼다. 오케스트레이션을
    GUI 밖에 둬야 tkinter 없이 테스트가 잡는다(`should_run` 인자 실수처럼 회차
    전체가 죽는 버그를 예전엔 못 잡았다).
  · `_cmw_tick`(1분마다, 시작 40초 뒤 등록 — 장비 감시 10초와 **엇갈리게**) →
    `watcher.should_run(now, s, st)` → `run_cycle` → `_cmw_report`.
    무인이라 `_run_bg`(모달 금지), 트레이 숨김 중이면 풍선 알림.
  · **트레이 상주는 두 감시를 함께 본다(2026-08 재발 방지)**: 창을 닫을 때
    `_on_close` 가 `_any_watch_on()`(= `_watch_is_on()`(장비) **or** `_cmw_is_on()`
    (commonality, 로컬설정 `s.enabled`))으로 판단한다. 종전엔 장비 감시만 봐서
    **commonality 감시만 켠 채 창을 닫으면 프로그램이 종료돼 감시가 멈췄다**.
    commonality 감시는 전역 잠금이 없어 이 인스턴스가 곧 주체 — 켜져 있으면
    상주해야 `_cmw_tick`(after 루프)이 계속 돈다. 장비·commonality 백그라운드
    감시는 **둘 다** 트레이 상주로 유지된다.
  · 오류 코드 E180~E190.

## WPH 조사 (2026-09 — 헤드리스+GUI 완료, 브랜치 `version_v7.0`)

장비 Report 폴더에 스캔마다 쌓이는 **batch report(HTML)** 를 recipe 기준으로 취합해
**WPH(Wafers Per Hour)** 를 분석한다. 탭 'WPH 조사'. 헤드리스=`wph.py`(테스트됨).
참조 자료(사용자 제공): `batch_report_to_text.py`(HTML→취합텍스트 파서)·
`run_batch_report_to_text.bat`·예시 취합텍스트·`GH100_..._WPH_수식기반_..xlsx`(수식 양식).

- **입력 = 장비 Report 폴더**(예: `P:\AOI-21\Reports`) — batch report 가 하위 폴더 없이
  **바로** 쌓인다. 파일명 앞부분이 recipe(`2D@RE-GA285ABB_0859840PD-0A_..._BatchReport.htm`).
- **원본 read-only·산출물 로컬만**: Report 폴더의 .htm 는 **읽기만**(수정/삭제/이동 금지),
  취합 텍스트·결과 엑셀은 **로컬**(`localdirs`)에만 쓴다(OneDrive 금지). 추가 패키지 없이
  stdlib `html.parser` + `openpyxl` 만 사용.
- **흐름(GUI 2단계)**: ①호기 다중 선택 + **호기별 Report 폴더 직접 지정**(config
  `wph_report_paths`, 탐색기로 미리 연결) + **recipe 검색어 입력→[검색]으로 개수 표시**.
  · **검색 = 접두가 아니라 포함(substring, 2026-09 변경)**: 검색어가 파일 이름에
    **포함**되면 매칭(`_matches`, 대소문자·주변공백 무시·한글 보존). 공백으로 나눈
    여러 단어는 **모두 포함**(AND·순서 무관). 이름만 보므로 빠름·원본 무접근.
  · **[📋 더보기] 리포트 선택창(2026-09)**: 검색 결과를 실제 목록으로 보여주고
    체크박스로 조사할 batch report 를 고른다(`_wph_more`). **기본 전체 선택** ·
    전체 선택/전체 해제 · ↑↓ 이동 · Enter/Space 토글 · 클릭 토글. 확인하면 개수
    라벨이 `선택 N / 발견 M` 로 바뀌고, 조사에는 **체크한 리포트만** 쓴다
    (세션 상태 `_wph_rows[호기]["all_names"]`·`["selected"]`, `collect_rows(names=)`).
  1개 이상 선택된 호기만 대상. ②**유효 Lot 매수**(기본 25, config `wph_valid_wafers`,
  recipe별 full-lot 매수 달라 변경 가능) 확인 → **[조사 시작]**.
- **조사 = 한 회차에 로컬 `WPH조사/조사_{시각}/` 폴더 하나**(제목이 시각 기준). 그 안에
  **취합 텍스트는 호기별 1개**(`{호기}_{recipe}_취합.txt`, `text_filename`, 참조 .py 형식·
  헤더에 호기·recipe) + **WPH 결과 엑셀은 모든 선택 호기를 합친 통합 1개**
  (`WPH_{호기들}_통합.xlsx`, `combined_excel_filename`). `collect_rows`(원본 read-only,
  각 행에 `machine` 태그)→호기별 `write_combined_text`→전체 행 합쳐 `write_wph_excel` 1회.
  · **통합 기준(사용자 확정 2026-09)**: 텍스트는 호기별, 결과 엑셀은 통합. 호기 구분은
    엑셀 **호기 열(U)** 로 하고 전체 통계·WPH 는 합산(pooled). **호기별 WPH 요약은
    `06_호기별_WPH` 시트**에 따로 둔다(사용자 요청 2026-09) — 호기마다 한 행,
    COUNTIFS/SUMIFS/AVERAGEIFS 로 유효 Lot·총 Wafer·누적/평균 WPH·평균 Avg Scan/
    Batch Time 을 호기 열(U) 기준으로 집계(수식 — 원본 입력만 바뀌면 자동 갱신).
- **엑셀 = 참조 양식과 동일**(입력만 넣으면 수식 자동계산). `01_Raw_Data` A:E 만 입력
  (Report#/Source File/Wafers Scanned/**Avg Scan sec**/**Batch sec**), F:S·`02_{n}매_통계`·
  `03_이상치`·`04_그래프데이터`·`05_대시보드` 는 전부 일반 셀 수식(표·동적배열·최신함수
  회피 — 호환성). **핵심: Actual WPH = Wafers×3600÷Batch sec**, `Valid {n}` =
  `IF(AND(C=n,D>0,E>0),"Y","")`. 유효매수 `n` 은 시트명·Valid·헤더·N/O 판정 참조에 반영.
- **추가 2열을 맨 끝(T 뒤)에**(F:S 수식 참조에 영향 없게): **U=호기**(통합 엑셀에서 행이
  어느 호기인지), **V=`batch report 생성일자`(Batch End)**. Batch End
  (`30-Aug-26 09:41:31 PM`)를 `parse_batch_datetime`(로케일 독립·AM/PM·자정/정오)로
  파싱해 날짜셀, 실패 시 원문. 시간 `00:01:44`→초는 `hms_to_seconds`.
- **진행 상황 로딩창(2026-09)**: 검색·조사 모두 `_run_busy` 로딩 모달에 **지금 무엇을
  하는지** 실시간 표시. `_run_busy(title, work, on_done)` 의 `work` 가 **인자 1개를
  받으면 진행 콜백 `report` 를 넘긴다**(`report(msg)` 또는 `report(done,total,msg)`
  → 상태 문구 + 진행률 막대). 스레드는 dict 에만 쓰고 poll 이 위젯을 갱신(스레드 안전).
  · **파싱은 한 번만(`wph.investigate`)**: 종전엔 `collect_rows` 와
    `write_combined_text` 가 각각 파일을 열어 리포트를 **두 번** 파싱했다(느린 단계가
    배). 이제 `investigate` 가 한 번 읽어 (행, 취합텍스트, 오류)를 함께 만들고
    `progress(done,total,name)` 로 리포트별 진행을 알린다(`[i/N] 호기 리포트 파싱 중…`).
- 오류 코드 E191(조사)·E192(검색)·E193(.html 결과).

### WPH 기간 수집 + .html 결과 (2026-09-19 확정)

- **수집 모드 = 호기 행마다 선택**(‘recipe 검색어’ / ‘기간’). 기간 판정 = **파일명 내장
  날짜**(`_YY-Mon-DD_(HH.MM.SS)_`) — 원본을 열지 않고 이름만 본다(빠름·read-only).
  `wph.parse_filename_datetime`/`_in_period`/`_matches`(검색어 AND 기간 교집합)·
  `list_reports`/`count_reports(start,end)`. 파일명 날짜 못 읽으면 기간에서 제외.
  GUI `_wph_period`(YYYY-MM-DD)·`_wph_search`가 모드에 따라 start/end 전달. 기간
  모드는 검색어로 거르지 않고 [더보기]로 고른 목록만 조사.
- **recipe 구분 = A안(리포트 내부 Job/Setup의 Job 이름)**: `wph.job_recipe`(`/` 앞)로
  `extract_row`가 각 행에 `recipe`를 채운다. 원본은 `read_bytes`만 — Job 파일·`\Job\`
  접근 없이 이미 파싱된 텍스트에서 이름만 뽑는다(손상 없음, 산출물 로컬만).
- **보기 모드(레시피별/호기통째)**: 조사 시작 옆 라디오, 기본 ‘호기 → 레시피별’
  (`by_recipe`). 여러 호기면 호기로 먼저 묶고 그 안에서 recipe로 나눈다.
- **엑셀은 종전과 동일**(통합 1개). 조사 완료 후 **자동으로** `_wph_html_dialog`
  (.html 구성 화면)가 열린다: 지표 체크박스(`wph_html.SECTION_TITLES`)로 넣을 것만
  고르고 **화면 미리보기 표**(`preview_tables`, .html과 같은 숫자)로 확인 →
  **결과 리포트 제목(편집 가능, 기본 템플릿)** → [HTML 만들기] →
  `WPH_통합_{시각}.html`(같은 로컬 조사 폴더) → 완료창 [📄 결과 열기]/[📂 폴더 열기].
- **에러 3단**: ①전체 ②호기별 ③호기별→레시피별. `wph_html.compute`가
  `wph_status.classify` 재사용(리포트당 카테고리 1회, 이슈 Report 중복 제외).
- 라벨: “Wafer 상태 요약(정상/이슈/확인불가)” → **“Wafer scan 상태 요약
  (정상/error/확인불가)”**.
- 헤드리스=`param_manager/wph_html.py`(파일 접근 없음 — 메모리 rows/errors만 가공,
  단일 .html·외부 의존 없음, 테스트됨 `tests/test_wph_html.py` 5개). test_wph.py 는
  기간 필터 추가로 9개.

## UI 테마 — 벤토 그리드 + 미니멀 (네이비+라임, 2026-09, 브랜치 `claude/ux-bento-navy-lime`)

사용자 지정: **벤토 그리드 + 미니멀리즘** 조합, **네이비(구조) + 선명한 라임(강조)**,
**폰트 = 맑은 고딕**(설치 보장). tkinter 한계로 둥근 모서리·그림자는 없고 hairline
플랫 카드로 대체. 상단 탭바 구조는 유지(사이드바 전환 안 함).

- **팔레트는 `theme.py PALETTE` 한 곳**(전 화면이 `self.p[...]` 참조 → 중앙 리컬러).
  네이비 `header_bar #0f1e3d`/`primary #1b345f`, 라임 **`accent #a3e635`·`accent_dk`·
  `accent_lt`·`on_accent #12244a`**(라임 위 글자는 항상 네이비=대비 확보). `ok #3f9142`
  은 **성공 텍스트 의미로만** 유지(라임은 밝아 텍스트 가독 불가).
- **폰트 위계**(맑은 고딕): `title 16`·`h2 12`·`kpi 22`·`base/bold/head 10`·`sub 9`·
  `micro 8`. `_pick_family` 는 맑은 고딕 우선, 없으면 폴백.
- **라임을 쓰는 곳**(강조): 상단/하위 활성 탭, 저장 버튼, `_step_header` 액센트 바·단계
  배지, `_bento_card` 제목 바, 주요 CTA 8개(다운로드/수집 시작/조사 시작/양식 확정/
  HTML 만들기 등 — 네이비 글자), 선택행 틴트(`select`).
- **헬퍼**(equip_app): `_bento_card(parent, title, desc, icon)`→본문 프레임 ·
  `_kpi_cell(parent, label, value, unit)`→히어로 통계 셀. 흰 표면 + `border` hairline.
- **반드시 보존**: 값 확인 2분할 tksheet('장비 화면', `_screen_equipment`/`_mk`,
  `theme="dark"`, 회색 `#333333`/`#454545`, 좌측 고정 호기+우측 비교+색상칸)는 실제
  장비처럼 보여야 하므로 **팔레트와 무관하게 그대로 둔다**.
- 순수 표현 계층만 변경(헤드리스 로직·기능 불변). 검증은 `py_compile param_manager/
  *.py` + `tools/check_project.py`(실패 없음). 실제 화면 색·폰트는 Windows 실기 필요.

## 이미 확정된 결정 (재질문 금지)

아래는 사용자와 이미 합의가 끝난 사항이다. 같은 내용을 AskUserQuestion으로 **다시 묻지 말 것**.
세션이 새로 시작돼 맥락이 리셋돼도 이 파일을 신뢰하고 그대로 진행한다.

> **주의**: 아래 항목 중 폴더 배치(initial/final/백업)·파일 분리 저장(_PI/_RDL)·취사선택 UI·
> 통합 마법사·값 갱신 안전장치·네트워크 수집 다이얼로그 세부는 **위 '3차 재설계'가 우선**하며
> 일부는 대체·삭제됐다. 스키마/계수/보안 제약은 유효.

- **스키마**: META_FIELDS = `[PI, Recipe, Zone, Alg, Parameter, 비고]`.
  - **`초기 추천값` 열은 2차 수정안으로 제거**(파일에서도). 구 파일은 `engine.LEGACY_META`로
    하위호환(호기열 오인 방지, 저장 시 자연 제거).
  - `PI` 컬럼 = 레시피 레벨(PI2/PI3/PI4, RDL1~RDL4, **기타 커스텀 레벨 허용**)
  - `Recipe` 컬럼 = 변형(variant): PI계열은 `PI` / `PI-bubble`, RDL계열은 `x5` / `x20`
- **변환 계수(scale)**: 단일 하드코딩 금지. `ini_parser.transform_value(raw, transform, scale)`.
  **장비 렌즈 특성 → 계수는 호기별·변형별로 관리한다(2026-08 확정, 키 = (호기, 변형))**.
  변형(PI/PI-bubble/x5/x20)이 곧 배율이라 같은 호기·같은 변형이면 레시피가 달라도 동일.
  · **키를 MAG 에서 변형으로 바꾼 이유(재발 금지)**: 종전 키는 (호기 + MAG)였는데(구
    2026-07 안), MAG(OpticPreset 최신 Scan2d 의 `Mag`)은 **target optic 이 바뀌면
    흔들려** 값 업데이트마다 계수가 달라졌다(실제 사고). 이제 매칭은 흔들리지 않는
    변형으로 하고, **MAG 열은 어떤 렌즈였는지 사람이 알아보는 참고열로만** 남긴다
    (`ini_parser.read_optic_mag` 로 계속 뽑아 기록하되 매칭엔 안 씀).
  저장 = 저장폴더 `변환계수.xlsx`[호기,MAG,변형,계수,비고](`coefstore.py`) — **오직 사람이
  관리한다**. 변형이 빈 행은 그 호기의 **공통 폴백**(변형 매칭이 안 될 때만).
  · **값을 읽는 작업은 이 파일을 절대 고치지 않는다(2026-08 확정, 재발 금지)**.
    종전에는 `_coef_lookup_cb` 가 조회 실패 시 RTP.txt 로 계수를 **자동 추정해 파일에
    써 넣었다**. 이제 조회는 읽기 전용이고, 못 찾으면 `None` → `scales`/기본으로
    폴백하며 **못 찾은 (호기,변형)을 상태바로 알린다**(`_coef_report_missing`).
  · 파일을 쓰는 곳은 **`_coef_from_form` 하나뿐** — 사람이 양식에서 계수를 확정할
    때만(`coefstore.apply_form_scales`, 사람 확정이므로 (호기,변형) 행을 덮어씀. MAG 는
    편집기 피벗의 `mags` 에서 알면 참고열로 함께 기록. **새 변형 행은 MAG 를 알 때만
    만든다** — 오타 변형 방지).
  · `coef_detector` 는 **양식 만들기 계수 입력창의 추천값**으로만 쓴다(사람이 확정).
  적용 = `scan_tree`·`collate` 의 `coef_lookup(호기, 변형)` 이 **조회만**(없으면 구
  `scales`/기본). 콜백 계약은 전부 **2-인자 `(호기, 변형)`** 로 통일. 값확인 화면
  `AOI-xx : PI` 옆에 변형별 계수 표시.
  구 방식(변형별 `추출_요약`)은 폴백으로 유지. 정확값 `0.8456665875666588`/`0.7696441409644141`.
- **IP↔호기**: 값 업데이트 수집 시 IP를 **호기(AOI-xx)에 매칭**(IP-파생 열 생성 금지).
- **변형 라벨 표기**: 버블은 하이픈 `PI-bubble`로 통일(언더스코어 `PI_bubble` 아님).
- **파일 분리 저장**: PI 계열 → `{stem}_PI.xlsx`(시트 PI_ALL), RDL 계열 → `{stem}_RDL.xlsx`
  (시트 RDL_ALL). 하나로 섞지 않음.
- **취사선택 UI**: 2개 섹션 — 위=기존 항목(기본 선택), 아래=신규 불러온 항목(기본 미선택).
  섹션별 전체선택/전체해제.
- **파싱 소스 (2026-07 변경 확정)**: `GlobalRTP.ini` + `OpticPreset.ini` + `Zones/*.ini`
  기준(extractor 방식). **RTP.txt 는 사용하지 않는다.**
  · **`ManReClassify.ini` 추가(2026-08)** — Classification Editor 설정.
    장비 `\\{IP}\c$\Bis\data\dds\` 에 있는 **장비 공용 파일**(레시피 폴더 아님).
    `collector.manre_path(ip)` 로 가져와 레시피마다 staging 에 함께 복사한다
    (`plan_files(manre=)`, 없으면 조용히 건너뜀 — 나머지 수집을 막지 않는다).
  · **commonality 는 Max Count 를 조사하지 않는다(2026-08 확정, 재발 금지)**:
    ManReClassify 는 장비 C드라이브 공용 파일이라 **Scanresult 슬롯에는 없다**.
    그런데 `config_ini_files` 의 고정 파일 집합에 `manreclassify.ini` 가 들어 있어,
    슬롯에 어쩌다 끼어 있으면(장비가 저장했거나 잘못 복사됐거나) commonality 파싱이
    Max Count 행을 만들어 조사에 섞였다. → `config_ini_files(include_manre=False)` /
    `scan_tree(include_manre=False)` 로 **commonality 경로에서만 제외**한다
    (`commonality._lot_configs`·`form_preflight`). 양식 만들기(장비 수집)는 그대로 포함.
  `rtp_parser.py`의 RTP.txt 파싱은 레거시로 남아 있으나 새 불러오기 경로에서는 미사용.
- **변형 인식 (2026-08 완화)**: 익숙한 이름은 그대로 — `BUBBLE` 포함=PI-bubble,
  `PI`/`PI3` 형=PI, `x5`/`x20`(또는 OpticPreset Scan2d Mag)=RDL 배율.
  **그 외에는 폴더 이름을 변형 라벨로 쓴다**(`_folder_label`). 장비 레시피 폴더가
  `2D+3D_CAMTEK`·`2D+3D_CAMTEK_BUMP`·`DUMMY` 처럼 규칙과 무관해서, 이름이 안 맞는다고
  버리면 구조가 멀쩡한 폴더를 통째로 못 읽었다("인식된 설정(config) 폴더가 없습니다").
  유효성 판정도 이름이 아니라 **내용**으로 — `ini_parser.config_valid`(파싱된 행이
  있으면 유효)를 쓰고, 구 `rtp_parser.config_valid`(이름 규칙)는 레거시로만 남긴다.
  **단 commonality 는 `scan_tree(folder_variant=False)`** — 거기서 config 폴더는 Lot 의
  슬롯 폴더(CX01…)라 폴더명을 변형으로 쓰면 Lot 마다 변형이 달라져 값이 한 줄로
  모이지 않는다.
- **네트워크 수집 GUI 포함 (확정)**: `\\IP\c$\Job` 접속을 프로그램에서 수행.
  비밀번호는 메모리에만(실행 후 즉시 소거), 장비 1대씩 접속→즉시 net use 해제,
  `\Job` 하위만 접근, 복사 간 0.1s 지연, 원본은 읽기/복사만.
  탐색기로 미리 연결해 두고 net use 체크를 끄는 모드도 제공(수동 접속과 동일).
- **폴더 배치 (확정)**: 공용 파일과 같은 폴더 아래
  `initial/{PI#|RDL#}/{AOI-호기}/{일시}/`(staging+01_초안),
  `final/{…}/`(02_확정), `백업/`(값 갱신 전 자동 백업). 규칙은 `workdirs.py` 한 곳.
- **initial/final 양식 통일 (확정)**: extractor 의 양식이 아니라 기존 공용 파일
  양식(PI_ALL/RDL_ALL)을 따른다. 재추출 메타는 `_EXTRACT_MAP` 숨김 시트에 보존.
- **기존 메뉴 대체 (확정)**: '폴더 분석→취사선택'과 '값 갱신(구조 유지)' 메뉴는
  '파라미터 불러오기(통합)' 마법사로 즉시 대체됨(병행 없음).
- **값 갱신 안전장치 (확정)**: 적용 전 변경 셀 미리보기 → 공용 파일 자동 백업 →
  적용. 매칭 실패 행은 건드리지 않음. 빈 값은 덮어쓰지 않음.
- **OpticPreset 잡키도 남긴다 (2026-08 확정, 종전 필터 폐지)**: `Id`/`ZWafer`/
  `FocusPosAboveChuck`/`CreationMeasureDistance1,2`/`CreationMeasureIntensity1,2`/
  GUID 값도 **파서가 지우지 않는다** — 양식에서 체크박스로 고를 수 있어야 하므로.
  대신 기본 `사용=N`(광원 KEEP 9개 + 합성행만 Y). `rtp_parser._is_optic_noise` 는
  레거시 경로에만 남는다. 양식 만들기·commonality·값 업데이트 **모두 같은 파서**라
  한 번에 적용된다.
- **OpticPreset 행 변환방식 = 기본 계수 미적용(RAW, 사용자 확정)**: 표시명에 µ 가
  있을 때만 변환하는 공통 규칙(`resolve_transform`)을 그대로 쓰므로 OpticPreset 키는
  전부 RAW 다. 필요하면 **사람이** 편집기 '변환' 열에서 LINEAR/AREA 로 바꾸고, 그
  방식이 `_EXTRACT_MAP` 에 저장돼 **값 업데이트·commonality 결과·비교표 전부
  계수 적용값**으로 채워진다(`collate.collate_recipe`). commonality 결과 `_정보`
  시트에 적용 계수를 기록한다.
- **엑셀 편집 후 창 복귀 (2026-08)**: 양식 만들기·commonality 모두 '엑셀에서
  편집하기' → 엑셀을 닫으면 프로그램 확정 창이 자동으로 앞으로 나온다.
  `_file_in_use`(쓰기 열기로 잠금 판정) + `_watch_excel_close`(0.7초 폴링,
  '열림을 본 뒤 닫힘'일 때만) + `_return_from_excel`(창 복귀·안내 갱신).
  잠금 개념이 없는 OS 에서는 조용히 비활성(종전 동작 유지).

## 사내 보안 모니터링 오탐 방지 (`tests/test_network_manners.py`)

장비 접속은 `\\IP\c$`(관리공유)라 EDR/SIEM 이 원래 지켜본다. IT 설명 자료 =
`docs/IT보안_검토자료.md`.

- **net use 접속 기능 전면 삭제(2026-09 확정 — 재도입 금지)**: 미서명 exe 가
  `net.exe` 로 관리공유에 로그온해 파일을 복사하는 동작이 Windows Defender 에
  측면 이동/트로이로 오탐돼 **실행파일이 삭제된 실사고**가 있었다. → `collector`의
  `connect_admin_share`/`disconnect_admin_share` 삭제, `collect_equipment` 는
  세션 전용(username/password/use_net_use 인자 제거), 수집창·감시설정창의
  **ID/비밀번호·net use 체크 UI 제거**, `_watch_cred`·`refdata.login_id_for/
  set_login_id`·`DEFAULT_LOGIN_ID`·IP_HEADERS 의 '접속ID' 삭제. 접속은 오직
  **사용자가 탐색기(Win+R → `\\IP\c$`)로 미리 연결한 세션**만 쓴다(사람이 파일
  여는 것과 동일). 프로그램은 자격증명을 전혀 다루지 않아 4625 로그온 실패도 없다.
  `test_network_manners.py` 가 net use 부재를 소스 수준으로 고정한다.
- **포트 스캔처럼 보이지 않기**: 연결 점검의 TCP 445 확인은 호스트 사이
  `watcher.PROBE_GAP_SEC`(0.4s) 간격.
- **측면 이동처럼 보이지 않기**: 무인 수집은 장비 사이 `equip_app.HOST_GAP_SEC`
  (2s) 간격 + 순차 접속 유지(6시간 주기라 영향 없음).
- **비밀번호는 디스크에 쓰지 않는다**: `감시설정.json`·config 어디에도 저장 금지.
- **자동 업데이트에 '직접 설치' 선택지**: 실행 중 exe 를 배치스크립트로 바꿔치기하는
  것은 백신 행위기반 탐지 대상이라, 확인창에서 [아니오]=게시 폴더만 열어 주는
  경로(`_open_program_dir`)를 제공한다.

## 보안/환경 제약 (반드시 준수)

- **Anaconda/conda 금지** — 회사 과금 + 경고받음. venv/시스템 파이썬만.
- **런타임 외부(인터넷) 네트워크 금지** — 사내 장비망(`\\IP\c$`) 읽기전용 수집만 예외
  (사용자 확정). OneDrive 동기화된 로컬 파일 + 장비 공유폴더 읽기.
- **의존성**: `openpyxl` + `tksheet`만. 추가 패키지 금지.
- **장비/원본 읽기 전용**: 원본 파일을 수정/삭제/이름변경/이동 금지.
- 지정 브랜치에서만 작업, 허락 없이 다른 브랜치 push 금지. 요청 없이 PR 생성 금지.

## 테스트 (venv 없으면 시스템 python3 + openpyxl 로도 동작)

```
python3 tests/test_refdata.py      # 4  (참고자료/특이사항 독립 파일 I/O·호기·IP·장비종류·접속ID 무시)
python3 tests/test_coef_detector.py # 2 (RTP.txt↔ini 계수 역추정·near-1 제외)
python3 tests/test_ini_parser.py   # 20 (ini 파서/수집/경로/백업/계수/config폴더/ActiveScenarioOptics/복사금지optic제외/비선택optic표시/다중레시피)
python3 tests/test_formbuilder.py  # 10 (초안 생성·편집→확정 양식·계수 저장·초안→전체후보 복원·설정키 매칭)
python3 tests/test_form_candidates.py # 6 (원본 탐색/버전별 안내·다른회차 빌려오기·확정 시 원본 항상 저장·다시읽기 항상 선택)
python3 tests/test_collate.py      # 11 (레시피별 시트·전체 호기·직전 이어받기·불일치·하위레시피 이름매칭(자동매칭·확인창·commonality 연결·원래이름 괄호병기))
python3 tests/test_history.py      # 1  (멀티시트 비교·변경내역 엑셀)
python3 tests/test_pipeline.py     # 1  (참고자료→양식→취합→최신자동→이력 통합)
python3 tests/test_cmwatcher.py    # 21 (다중레시피 양식목록/하위호환·회차 레시피별 전부조사·폴더구조/양식없이 Lot계획 포함) (새 S/M 감지·자동조사: 계획 이름구분·기준선 무알림·백업본 중복무시·안정화대기·mtime건너뜀·생성일자/계획추가·로컬설정·대표S/M최신순·대상별양식·첫슬롯(빈슬롯제외)·한파일누적·양식불일치 표시유지·GUI연결·회차 헤드리스(기준선/감지+조사/양식없음/루트없음/계수)
python3 tests/test_wph.py          # 9  (WPH: 시간→초·Batch End→생성일자·recipe 포함검색/카운트·기간필터(파일명날짜)·Job→recipe·원본 read-only 수집·취합텍스트(호기별)·investigate 한번파싱+진행콜백·6시트 수식엑셀/호기열U·생성일자V/유효매수 변경·통합 다중호기/파일명)
python3 tests/test_batchsaved.py    # 8  (저장된 결과 파일 = 앱 식: 가동률 · WPH · Lot 요약 · 호기 색 표 · HTML/Excel/대시보드 · 정상 WPH 없음 행 · 상위 레시피 필터 · Lot 추적 HTML view · 인터랙티브 그래프 자료)
python3 tests/test_batchview.py    # 15 (취합 = 묶음 넘어 최종 선정 wafer · 지표 개편: 시간 3칸·WPH 재료·작업자 중단/Defect 과다 · 3D 스캔 분리 · 새 Batch Report 화면 엔진: 가동률·자정 분할·WPH·Lot 상세·사람 선택 반영·IPC 조각 전송·캐시만 복원·reuse 끄기·찾기 이웃·Excel·원본 열기 범위)
python3 tests/test_lotmodel.py     # 21 (작업자 중단·스캔 안 한 슬롯 · 3D 스캔 · Recipe(s) 일치 · 연쇄 원인=trigger · Batch Report Lot 모델: S/M·Lot 코드·첫 문구 원인·연쇄·슬롯·12h 묶음·중복/선택·Lot ID 분리/판독오차·점검 스캔·호기 이동)
python3 tests/test_wph_html.py     # 5  (WPH .html: 요약·호기/레시피별 WPH·에러 ①②③·Wafer scan 상태(정상/error/확인불가)·섹션 on/off·편집 제목·미리보기=HTML 동일 소스·파일 저장)
python3 tests/test_commonality.py  # 27 (디바이스별 그룹핑·폴더생성일시 포함) (Lot계획·폴더해석(느슨매칭·변형후보전부·Scan일자)·슬롯 다중선택·폴더/SM변형·다중레시피/중간폴더·접두불일치사전감지·Scanresult백업다중·fail색칠·안전복사·구조diff·취합·이탈색칠·Zone정렬)
python3 tests/test_camtekmap.py   # 4  (CAMTEK Defect Map 새 화면 저장: 로컬만, 덮어쓰기 없음, 잘못된 값 거부, 스캔 순서 ctime)
python3 tests/test_kla.py         # 9  (KLA 자재 찾기: 폴더 이름만 · 상위 폴더 등록 · 열기 범위 · Defect 이미지 백업본 등록/켜고 끄기 · IPC)
python3 tests/test_tb500.py       # 8  (TB500 Review 조회: 이름 규칙 · 조회 = HTML 시험과 같은 결과 · Lot History · Batch Report 보기 · 중단 · 읽기 전용 · 설정 · 폴더 열기 범위 · OneDrive 캐시 받기 · IPC)
python3 tests/test_kla_cache.py   # 6  (KLA 캐시: 갱신 · 다시 읽기 규칙 · 끊긴 장비 유지 · 캐시 찾기 · 게시/목록/불러오기 · Camtek 캐시 무변경 · 최근 3개 · 합치기 · IPC)
python3 tests/test_coefstore.py    # 6  (변환계수.xlsx (호기+변형) I/O·lookup 읽기전용/공통폴백·OpticPreset MAG·양식 확정만 저장·값업데이트 무기록)
python3 tests/test_namestore.py    # 6  (체크 기억 Zone 일치 필수 포함)  (장비화면이름.xlsx: 이름 기억·새 양식 자동채움·그대로 열기 유지·정규화·**체크박스(사용) 기억·base_keys보다 우선**)
python3 tests/test_collector_safety.py # 3 (원본 read-only 보호·UNC 거부·dest≠src)
python3 tests/test_editor_model.py # 12 (편집기 GUI비의존: 사용규칙·격자계층·확정레코드·표시값 무예외·실파서왕복)
python3 tests/test_errlog.py       # 5  (오류 코드+traceback 로그·사용자 메시지·쓰기불가 방어)
python3 tests/test_updater.py      # 28 (버전비교·버전파일명·구버전정리·구매니페스트호환·동기화중단검증·로컬다운로드·교체스크립트 함정회피/cp949·롤백용 2개유지·게시폴더 형제위치/구위치이관·onedir감지·버전동일판정)
python3 tests/test_sidecar_no_scripts.py # 3 (엔진 zip 에 묶이는 모듈에 배치 · 스크립트 명령 문구 없음 · updater_bat 미포함, #58)
python3 tests/test_localdirs.py    # 9  (로컬 임시/로그 폴더·OneDrive 판정·Temp밖 삭제거부·정리)
python3 tests/test_recipe_delete.py # 8 (레시피 삭제 범위 고정: 미리보기·로컬보관 이동/되돌리기·저장폴더 백업 거부·최신취합만·감시설정 정리·되돌리기 안내)
python3 tests/test_onedrive_writes.py # 5 (저장폴더 쓰기 최소화: 폴더 지연생성·잠금 재기록 없음·수집 staging 로컬·무변경 시 취합 미생성)
python3 tests/test_network_manners.py # 8 (net use 접속 기능 부재(함수/호출/UI/무인)·비밀번호 미취급·포트/장비 간 간격·직접 설치 경로)
python3 tests/test_tray.py         # 4  (트레이 상주 판단·비Windows 안전 no-op·메뉴 ID)
python3 tests/test_locking.py      # 11 (편집잠금 획득/타인읽기전용/만료인수/자기잠금회수·저장전재검증·전역잠금·접속자세션)
python3 tests/test_watcher.py      # 29 (주기 프리셋·시작=끝 첫실행·호기별 감시 레시피·주기/시간대/backoff·찢어진읽기제외·변경보고서·무변경무알림·연결점검 타임아웃/취소·대상 장비·레시피 선택·**미선택 호기 값 유지**·수집계획 왕복·보고서목록·공유상태·Job매칭 레벨별폴백·감시폴더 지정)
python3 tests/test_manreclassify.py # 10 (ManReClassify: index11 MaxCount·빈필드보존·0유효·Internal Bin/고객순서·줄중간';'·양식연결·commonality제외·dds수집/원본무변경)
python3 tests/test_rtp_parser.py   # 7  (레거시 RTP 파서)
python3 tests/test_rtpnotes.py     # 4  (RTP.txt 설명 → 비고: 영문+한글 · 단위 괄호 · Alg 구분 · 빈 비고만 채움)
python3 tests/test_engine.py       # 12 (샘플 .xlsm 업로드 필요 — 없으면 일부 실패)
python3 tests/test_downloader.py   # 8
```
※ GUI(tkinter/tksheet)·Windows(net use)·Excel 은 개발환경 미지원 → GUI 는
`python3 -m py_compile param_manager/*.py` 정적검증. 실기 확인은 Windows 필요.

## v3.0 — 동시 접속 제어 + 자동 감시 (브랜치 `version_v3.0`, 2026-08 확정)

**저장폴더는 OneDrive 사용으로 확정**(사용자 결정). 동기화 지연 때문에 잠금은
상호배제를 **보장하지 못하므로**, 저장 직전 재검증이 최후 방어선이다.

- **동시 접속**: 수정 문서(장비IP/특이사항/참고자료)는 1명만 편집, 나머지는 **읽기 전용**
  (편집 바인딩 미부착 + 🔒 배너 '누가 언제부터'). 화면 이탈 시 즉시 잠금 반납.
  `_make_table(read_only=)` 가 force_edit 보다 우선. 값 확인은 원래 읽기전용이라 잠금 없음.
- **전역 작업 잠금**: 값 업데이트·양식 만들기(레시피별)·**자동 감시**.
  감시 중복 실행은 장비에 배수 접속이므로 반드시 단일. 앱 재시작 시 조용히 재획득.
- **접속자 목록**: 헤더 '👥 현재 접속: …'(클릭=상세), ⋯파일>현재 접속자 보기.
  60초 하트비트(`_presence_tick`)로 세션 갱신 + 내 잠금 갱신 + 만료 세션 정리.
- **취합 열은 항상 전체 호기(중요)**: 감시 대상으로 고른 장비는 '어디서 새로 읽을지'만
  정한다. `build_collation`/`write_collation` 에 **선택분만 넘기면 나머지 호기의 기존
  값이 빠져 변경보고서에 '삭제'로 오탐**된다(`collate_recipe` 의 직전값 이어받기가
  `machines_all` 로 제한되기 때문). 반드시 `_all_machines()` 를 넘길 것.
- **감시 폴더 직접 지정(권장·2026-08)**: 설정창 '📁 감시 폴더 지정…' → '장비에서 선택…'
  이 **양식 만들기와 같은 방식으로 장비를 훑어** Job 폴더 목록을 보여준다
  (`_browse_equipment_recipe`, `_pick_list_chooser` 재사용 — 경로 직접 입력 없음).
  **선택은 Job 폴더에서 끝난다** — 그 아래 Setup/Recipes/레시피는 `_collect_fixed_dir`
  이 `find_setup_candidates` 로 자동 스캔해 전부 읽는다(지정 단계가 Job/Setup/Recipes/
  Recipe 어디든 동작). 지정 직후 발견된 레시피 목록을 확인창으로 보여준다.
  **지정은 호기별**(`{호기: {레시피: 상대경로}}`) — 장비마다 Job 구조가 다르기 때문.
  좌측 호기 목록 + 우측 레시피별 경로, '이 호기 경로를 다른 호기에 복사' 제공.
  조회는 `watcher.path_for(rp, 호기, 레시피)`(구 버전 공통지정 `*` 폴백 유지). 고르면 `watcher.job_relative` 가 **`\Job\` 뒤 상대경로만**
  저장한다(`감시설정.json` `recipe_paths`). IP 가 빠지므로 `machine_recipe_dir(ip, rel)`
  로 **모든 장비에 그대로 적용**된다. 지정된 레시피는 이름 유추(plan/느슨매칭)를
  하지 않고 그 경로만 읽으므로 '자동 매칭 실패'가 없다(`_collect_fixed_dir`).
  미지정 레시피만 아래 계획/매칭 폴백을 탄다.
- **무인 수집 계획(폴백)**: 무인 회차는 선택창을 띄울 수 없으므로 사람이 '값 업데이트'를 1회
  수동 실행할 때 확정된 `CollectPlan`(Job/Setup/Recipe 폴더)을 `감시설정.json` `plan` 에
  저장해 재사용한다(`watcher.plan_to_dict/plan_from_dict`). 계획이 없으면 회차를
  실패시키고 안내한다 — **추측해서 엉뚱한 폴더를 읽지 않는다**. 자동 매칭이 안 되는
  장비는 건너뛰고 로그에 남긴다(`_watch_collect`). **레벨별로 되는 것만 수집**한다 —
  collector 의 plan 재사용 분기는 레벨 하나만 실패해도 전체를 포기하므로,
  `_watch_collect.auto_match` 가 레벨 단위로 ①계획의 Job 폴더명 ②레시피 이름으로
  Job 폴더 찾기(후보 1개일 때만) 순으로 재시도하고 실패 사유를 로그에 남긴다. **레시피 폴더명이 장비마다 조금씩
  달라도** `collector.match_recipes_by_names` 가 정확일치→느슨매칭(`norm_match`: 소문자
  +영숫자/한글만, 양방향 포함)으로 찾아준다. 후보가 0개거나 2개 이상이면 매칭 실패로
  건너뛴다. **주의**: `collect_equipment` 에 `target_levels`/`match_recipes` 를 넘겨야
  recipe_map 재사용 경로를 탄다(안 넘기면 job_keyword 가 빈 계획에서 선택창을 요구해
  전 장비가 건너뛰어진다).
- **결과는 모두가 공유**: 감시 설정은 저장폴더에 있으므로 **누가 켰든 모든 사람의
  버튼이 ON**(잠금 보유자 이름 표기). 수집은 잠금을 쥔 1대만 돌지만, 각 앱이
  `_watch_poll_shared` 로 `state.last_run` 변화를 감지해 **모두 같은 알림**을 받는다
  (본 회차는 로컬 config `watch_seen:` 에 기록 — 중복 알림 방지). 알림 내용은
  '변경 있음/없음 + 요약'만, 클릭하면 `_watch_reports_window` 가 열려 보고서 확인.
  트레이 풍선 클릭도 같은 창으로 연결(`NIN_BALLOONUSERCLICK`).
- **즉시 확인**: 설정창 '▶ 즉시 확인' — 주기를 기다리지 않고 1회 실행. 사람이 눌렀으므로
  진행 모달을 띄우고 **변경이 없어도 결과를 알린다**. 주기 회차와 로직 공유
  (`_watch_cycle_work`/`_watch_finish`).
- **자동 감시 설정창 UX (2026-08 재설계 — 사용자 지정)**: `_watch_dialog` 는 위에서부터
  **① 큰 ON/OFF 토글**(`paint_toggle` — 켜짐=초록 '● 켜짐', 꺼짐=회색) → **② 주기
  프리셋**(`watcher.INTERVAL_CHOICES` = 30분/1/2/4/6/8/12/24시간, 라벨↔값은
  `interval_label`/`interval_from_label`)·**실행 시간대** → **③ 장비별 표** →
  **④ 접속 방식**. 창 전체가 스크롤(Canvas)이고 버튼줄은 하단 고정.
  · **시간대 시작=끝(예 9시~9시) = '매일 그 시각에 시작'**(`watcher.first_run_at`) —
    0~0 만 '제한 없음'. 첫 회차는 다음 9시, 이후 주기 반복. 콤보 밑 `upd_wnote` 가
    지금 설정이 무슨 뜻인지 한 줄로 설명한다.
  · **감시 대상 = 호기별 레시피**(`watcher.machine_recipes` → `{호기: [레시피]}`).
    장비마다 감시할 레시피가 다르므로 전역 목록으로 묶지 않는다. 표의 각 행에서
    '레시피…'(`_pick_dialog`)로 고르고 '📁 폴더…'(`_watch_paths_dialog`)로 Job 폴더를
    지정하며, **폴더 지정은 필수**다(`collect_settings(require=True)` 가 미지정
    (호기/레시피)를 모두 나열하고 막는다 — 지정 없이 돌면 이름을 유추하다 엉뚱한
    폴더를 읽는다). 행 오른쪽에 `폴더 n/N ✓` 현황 표시(`refresh_row`).
    구 전역 목록 `machines`/`recipes` 는 `watcher.sync_selection` 이 지정에 맞춰
    자동으로 채워 하위호환을 유지한다.
  · 표 행은 **오른쪽 위젯을 먼저 pack** — expand=True 라벨을 먼저 붙이면 뒤 위젯이
    안 보인다(슬롯 선택창에서 겪은 것과 같은 함정).
  이후 조용히 수집·취합 → `history.diff_files` 로 직전과 비교 → **변경 있을 때만**
  알림 + `자동감시/변경보고서_{시간}.xlsx`. 무인이라 모달 금지(`_run_bg`).
  설정=`감시설정.json`, 로그=`자동감시/감시로그.txt`.
- **트레이 상주(`tray.py`)**: 감시 ON 상태로 창을 닫으면(X) **종료하지 않고 창만 숨겨**
  감시를 계속한다(tkinter `after` 가 계속 도는 구조라 가능). 알림영역 아이콘 좌클릭/
  더블클릭=창 열기, 우클릭=메뉴(프로그램 열기 / 자동 감시 종료). 숨김 중 변경 감지는
  모달 대신 **풍선 알림**(숨은 창의 모달은 볼 수 없으므로). 숨길 때 문서 편집 잠금은
  반납하고 감시 전역 잠금만 유지. 감시 OFF(둘 다)면 그냥 종료.
  · **툴팁에 어떤 감시가 도는지 표시(2026-08)**: 트레이 아이콘에 마우스를 올리면
    `Para 자동 감시 실행 중 — 장비 ✓ · Commonality ✗` 처럼 **두 감시 각각의 켜짐**을
    보여 준다(`_watch_tooltip`/`_refresh_tray_tooltip`, `set_tooltip`→NIM_MODIFY).
    시작·숨김 시 갱신. 장비/commonality 는 별개라 상주 판단도 `_any_watch_on`(OR).
  **추가 패키지 금지 제약 때문에 pystray 대신 stdlib `ctypes` + Win32 `Shell_NotifyIconW`**
  를 직접 호출(별도 스레드에서 숨은 창+메시지 루프, 콜백은 `root.after` 로 GUI 스레드에
  위임, WNDPROC 참조 유지 필수). 비Windows 는 `available()=False` 로 전부 no-op.
- **장비 비방해(최우선)**: 원본 읽기전용(collector 3중 안전장치 유지) · 복사 전후
  (mtime,size) 비교로 **쓰는 중이던 파일 제외**(거짓 변경 방지) · 연속 실패 시
  backoff(1/2/4/8배)로 **재시도 몰아치기 금지** · 순차 접속 유지.
- **무인 접속 기본 = `CONN_SESSION`(net use 없이, 권장)** — 비밀번호를 디스크에 저장하지
  않는다. 사용자가 탐색기로 대상 장비를 **미리 모두 연결**해 두어야 하며,
  `check_connections`/`connection_guide` 가 미연결 장비를 사전 안내. `CONN_NETUSE` 선택 가능
  (비밀번호는 메모리에만, 앱 종료 시 소멸).
- **접속 계정은 장비마다 다르다(2026-08 확정)**: net use 를 고르면 설정창이
  **감시 대상 장비마다** ID·비밀번호 칸을 만든다(`build_creds`/`_keep_cred`).
  · **ID = 공유 파일** `장비 IP 주소.xlsx` 의 '접속ID' 열(`refdata.IP_HEADERS`,
    비면 `DEFAULT_LOGIN_ID`='amkor'). `login_id_for`/`set_login_id` + `save_ip` 로
    저장해 **다른 사람도 같은 값**을 쓴다(구 2열 파일도 그대로 읽힘).
  · **비밀번호 = 메모리 전용** `self._watch_cred = {호기: (ID, PW)}` — dict 다.
    한 벌로 묶으면 계정이 다른 장비마다 로그온 실패가 쌓인다.
    `_watch_collect` 는 장비마다 `all_creds.get(m)` 을 보고, **그 장비의 비밀번호가
    없으면 net use 를 켜지 않고** 기존 연결로만 시도한다(빈 비밀번호 접속 금지).
- **양식 만들기 장비 수집(`_collect_dialog`) — 2026-08 정리**: 호기별 접속 ID 를
  **고칠 수 있고 고치면 공유 엑셀에 저장**된다(`refdata.set_login_id`+`save_ip`).
  **공통 ID/비밀번호와 IP 직접입력은 삭제**(사용자 지정) — 장비마다 계정이 달라
  한 벌로 묶으면 실패가 쌓이고, 호기가 정해진 목록에서만 고르면 IP↔호기 매칭이
  필요 없다(`_map_ips_to_machines` 는 남겨두되 평소 미사용).
  net use 인데 비밀번호가 빈 장비가 있으면 **묻지 않고 막는다**(종전에는
  '빈 비밀번호로 시도할까요?'를 물어봤다).
- 오류 코드: 잠금 E150~E154, 감시 E155~E158, 트레이 E159~E160.

- **프로그램 아이콘**: `param_manager/data/para_icon.ico`(16~256, 투명 배경).
  생성기 `tools/make_icon.py` — **추가 패키지 금지**라 Pillow 없이 stdlib `zlib` 로
  PNG/ICO 를 직접 만든다. 웨이퍼+AOI 카메라+파라미터 슬라이더, 파랑→청록.
  ≤24px 는 글자를 빼고 실루엣만(뭉개짐 방지), ≥32px 는 'AOI' 표기.
  적용 = `equip_app.icon_path()` → 창(`iconbitmap`)·트레이(`tray.TrayIcon(icon_path=)`).

## OneDrive 동기화 폭주 대응 (2026-08 보안 경고 — 반드시 유지)

저장폴더(OneDrive) **안에 임시파일을 만들면** 파일마다 전원 PC로 동기화돼
'Unusual High-Volume Directory Access' 경고가 발생한다(실제 사고). 규칙:

- **OneDrive(저장폴더) = 결과물만**: 취합/양식/변경보고서 엑셀, 장비IP·특이사항·
  참고자료·변환계수, 감시설정, 잠금·접속자(공유가 목적이라 예외).
- **로컬(`localdirs.py`) = 중간 산물 + Commonality**: 수집 staging(원본 ini 복사본),
  로그, 캐시, **Commonality 조사 산출물**(Lot 안전복사본이 많아 공유 부적합).
  **삭제한 레시피 양식 보관**(`삭제보관/` — 되돌리기용, 저장폴더에 백업 금지).
  기본 = **프로그램 옆 `CamtekAOI/` 폴더 하나**(사용자 지정 2026-08). 단 프로그램이
  OneDrive 안이면 사고가 재발하므로 `%LOCALAPPDATA%` 로 자동 대체하고 첫 실행에
  경고한다. 첫 실행 때 변경 가능(config `local_dir`).
  구조는 `Temp/ Logs/ Cache/ Commonality/ 삭제보관/` 으로 고정. `set_root` 로 모듈 공유.
  Commonality GUI 는 `equip_app._cm_root()` 로만 경로를 만든다(save_dir 금지).
- **임시는 반드시 지운다**: `new_temp_run` → 작업 후 `drop()`, 시작 시 `cleanup_temp`
  (6시간 지난 잔재). `drop()` 은 **Temp 아래가 아니면 거부**(저장폴더 오삭제 방지).
- **잦은 쓰기 금지**: 세션 하트비트 60초→**300초**, 만료 5→15분, `touch_session` 은
  화면이 그대로면 **쓰지 않음**. 잠금 `refresh` 도 만료 절반 전에는 재기록 안 함.
- **로그는 저장폴더에 쓰지 않는다**: `errlog.log_path` 가 로컬 `Logs/` 로 간다
  (사용자는 화면의 오류 코드로 문의). 실패해도 예외 없이 bool 반환.
- 새 기능을 넣을 때 **저장폴더에 반복 쓰기를 추가하지 말 것** — 회차당 1개 결과
  파일이면 정상, 파일 수십~수백 개나 초/분 단위 갱신이면 로컬로 보낼 것.

### 2026-08 전수 재검토에서 고친 것 (재발 금지 — `tests/test_onedrive_writes.py`)

- **양식 만들기의 장비 수집본이 저장폴더로 갔다(가장 컸음)**: `_form_new` 가
  `_collect_dialog(related, …)` 로 `{저장폴더}/양식/…/관련파일/` 을 staging 으로 썼다.
  collector 는 레시피마다 `Zones/*.ini` 를 **전부** 복사하므로 호기 몇 대만 골라도
  수백 개 파일이 OneDrive 에 바로 생성된다(사고와 정확히 같은 패턴).
  → `localdirs.new_temp_run(local_dir, "양식수집")` 으로 변경. **`_collect_dialog`
  의 staging 인자는 언제나 로컬이어야 한다**(소스 수준 회귀 테스트로 고정).
- **취소해도 빈 폴더가 쌓였다**: `form_run_dir`/`related_dir` 가 경로 계산만 해도
  폴더를 만들었다. → `create=False` 인자 추가, 실제 파일을 쓸 때만 생성.
- **무인 회차가 변경이 없어도 취합 엑셀을 매번 만들었다**(6시간 주기면 하루 4개,
  1년 1400여 개). → 회차 취합본은 **로컬에 먼저 쓰고 비교**, `has_change` 이거나
  첫 취합일 때만 저장폴더로 옮긴다.
- **화면을 다시 그릴 때마다 `.editlock` 을 다시 썼다**: `locking.acquire` 의
  `mine` 분기가 무조건 `write_lock`. → `refresh`(만료 절반 전이면 쓰기 생략) 사용.

### 저장폴더에 남는 것(전수) — 이 목록 밖의 것을 늘리지 말 것

`장비 IP 주소/참고자료/특이사항/변환계수/장비화면이름.xlsx`(5) · `감시설정.json` ·
`양식/{레시피}/{시간}/`(확정 1 + 관련파일 원본·수정본 2 = 회차당 3) ·
`파라미터 값 취합/`(수동 실행 1개, 무인은 변경 시에만 1개) ·
`자동감시/`(변경보고서 = 변경 시에만, `감시로그.txt` 1개에 append) ·
`_세션/`(접속자 json·전역 잠금, 300초 하트비트 + 내용 같으면 쓰기 생략) ·
문서 옆 `.editlock`(편집 중에만) · 형제 `프로그램/`(exe 2개 + 버전정보.json) ·
형제 `캐시공유/`(Batch Report 캐시 zip 최근 3개 + 캐시정보.json — 게시할 때만, 이슈 #39 · KLA 캐시 zip 최근 3개 + KLA캐시정보.json, 이슈 #40).
**Commonality 산출물·WPH 조사 산출물·수집 staging·로그·캐시는 전부 로컬**(`localdirs`).

## 자동 업데이트 (2026-08 확정 A안 — OneDrive만, 인터넷 미사용)

GitHub 직접 폴링/다운로드는 기각(런타임 외부 네트워크 금지 위반 + exe 를 인터넷에서
받으면 MOTW 로 Defender/SmartScreen 경고가 오히려 늘어남 — OneDrive 배포 사고와
같은 유형). 이미 전원이 쓰는 **OneDrive 저장폴더를 배포 통로**로 쓴다.

- **게시 폴더 위치 = 저장폴더의 '옆'(형제, 2026-08 사용자 지정)**: 저장폴더를 `…\docs`
  같은 문서용 하위 폴더로 쓰기 때문에 안에 만들면 배포 exe 가 묻힌다. 그래서
  `{저장폴더의 부모}/프로그램/` 에 만든다(`updater.resolve_program_dir`). 부모를 못 쓰면
  (드라이브 루트·부모 없음) 예전처럼 저장폴더 안(`legacy_program_dir`). 구 위치에 게시된
  버전은 `active_program_dir` 로 **계속 읽히고**, 다시 게시할 때
  `migrate_legacy_program_dir` 가 롤백용 구버전까지 새 폴더로 옮긴다(두 곳 분산 방지).
- **게시(개발자)**: ⋯파일 > `새 버전 배포…(개발자용)` — build_exe.bat 로 만든 exe 선택
  + 버전·변경내용 입력 → `프로그램/버전정보.json`(배포 창에 실제 경로 표시) +
  **`Camtek_AOI_Parameter_manage_v{버전}.exe`**(파일명에 버전 포함, 사용자 지정).
  파일명이 매번 달라지므로 `publish` 가 게시 후 `prune_old_exes` 로 정리하되
  **최신 2개(신버전 + 직전 구버전)는 남긴다**(`KEEP_VERSIONS`) — 새 버전이 잘못되면
  `프로그램/` 폴더의 구버전 exe 를 그대로 실행해 되돌릴 수 있어야 하기 때문.
  '어느 것이 직전 버전인가'는 파일 시각이 아니라 **버전 번호**로 판단한다
  (`version_of_filename` — OneDrive 동기화로 파일 시각은 뒤바뀔 수 있음).
  우리 게시물(`EXE_PREFIX`/구 고정명)만 지우고 남의 파일은 둔다.
  업데이트하면 **로컬 exe 이름도 새 버전으로 바뀐다**(`local_target_path`) — 확인창에서
  이름 변경을 미리 알리고, 교체 스크립트가 구파일을 지운다(바로가기는 다시 만들어야 함).
- **확인(전원)**: 시작 0.5초 후 조용히 확인(`_check_update_prompt(manual=False)`),
  새 버전이면만 "새 버전 N 있습니다. 업데이트할까요?"(변경내용 포함). `⋯파일 >
  지금 업데이트 확인…` 은 '나중에' 기억을 무시하고 항상 확인 + 최신이어도 알려줌.
  소스 실행(`updater.is_frozen()==False`) 이면 자동 업데이트 자체를 건너뛴다.
- **적용**: 게시된 exe 를 **로컬 Temp** 로 복사(OneDrive 에 쓰지 않음) →
  `verify_download`(크기+SHA-256, **동기화 덜 끝난 파일 거부**) → 통과하면 교체용
  `.bat` 생성(`build_swap_script`: 현재 PID 종료 대기 → 기존 exe 를 로컬에 백업
  1개만 → 새 exe 로 교체 → 재실행 → 자기 삭제) → detached 로 실행하고 앱 종료.
  **사용자는 확인 한 번만, 재시작은 전부 자동.** 실행 중인 exe 는 자기 자신을 못
  지우므로 별도 프로세스(cmd)가 교체를 맡는다 — Windows 전용, 실기 검증 필요.
  · **업데이트 종료 = 강제 종료(2026-09)**: 교체 스크립트는 **구 exe 잠금 해제**를
    종료 신호로 쓰므로, 트레이 스레드 등이 남아 exe 를 계속 잠그면 2분 대기 후
    '옛 버전'을 되살려 **새 버전이 자동 실행되지 않는** 증상이 있었다. 그래서
    업데이트로 종료할 때는 `_run_update` 가 `self._updating=True` 를 세우고
    `_shutdown` 이 정리 후 **`os._exit(0)`** 로 즉시 종료해 exe 를 곧바로 풀어 준다
    (스크립트 `:gone` 분기가 바로 새 target 을 실행). 일반 종료는 종전대로.
- 버전 비교(`updater.is_newer`)는 길이 다른 버전("3.1" vs "3.1.0")도 0으로 채워
  비교, 숫자 크기 비교(문자열 사전식 비교 함정 회피: "3.10.0" > "3.9.0").
- **교체 배치스크립트(`build_swap_script`) 3대 함정 — 반드시 유지**:
  ① cmd.exe 는 .bat 을 UTF-8 이 아니라 **시스템 ANSI(한국어=cp949)** 로 읽는다.
     UTF-8 로 쓰면 한글 경로가 깨져 엉뚱한 파일을 지운다. `_write_bat` 이 cp949 로
     쓰고, **문구는 전부 ASCII**(한 글자라도 cp949 밖이면 UTF-8 로 물러나 사고).
     실제로 주석의 em-dash(—) 때문에 깨졌었다 — `body.isascii()` 로 가드.
  ② **`timeout` 금지** — detached 실행은 콘솔이 없어 즉시 실패한다. `ping` 으로 대기.
  ③ **PID 문자열 매칭 금지** — `tasklist | find "1234"` 는 메모리 열("1,234 K")에도
     걸려 무한 대기. **복사 재시도**를 종료 판정으로 쓴다(잠금 풀림 = 종료, 로케일 무관).
  · 교체가 끝내 실패하면 **기존 exe 를 다시 실행**한다(사용자가 빈손으로 남지 않게).
  ④ **종료 판정 = 구 exe 삭제**(2026-08 실사고): 파일명에 버전이 들어가므로 새 이름은
     아무도 잠그지 않아 `copy → 새이름` 이 앱 실행 중에도 성공한다. 그걸 종료 판정으로
     쓰면 **앱이 살아 있는 채로 새 프로그램이 떠 2개가 동시 실행**되고, 실행 중이라
     못 지운 구 exe 가 남아 다음 실행 때 또 업데이트 알림이 뜬다. 실행 중인 exe 는
     삭제가 안 되므로 `del /q "%OLD%"` 성공을 종료 신호로 쓰고, 그 뒤에만 복사·실행한다.
- **중복 실행 방지(`singleinst.py`)**: 감시가 켜져 창을 트레이로 내린 상태에서 아이콘을
  다시 누르면 인스턴스가 2개가 됐다(감시도 두 벌 = 장비 배수 접속). Win32 명명 뮤텍스
  (`Local\CamtekAOI_Para_SingleInstance`)로 막고 `activate_existing(APP_TITLE)` 로
  **숨은 창을 복원**한다. 업데이트 직후 구 프로세스 종료를 기다려야 하므로
  `acquire(wait_sec=12)`. 비Windows 는 항상 획득 성공(no-op).
- **업데이트 알림 무한 반복 차단**: 교체 직전 config 에 `update_applied_version` 을
  기록하고, 재시작 후에도 버전이 그대로면 자동 알림 대신 상태바 경고만 띄운다
  (수동 확인에서는 사유를 알리고 재시도 여부를 묻는다).
- 수집(`_watch_busy`) 중에는 업데이트를 미룬다 — 앱을 종료시키므로 그 회차가 날아간다.
- **빌드(`build_exe.bat`) — "Failed to load Python DLL" 대책(2026-08 실사고)**:
  onefile exe 는 매 실행마다 `%TEMP%\_MEIxxxx` 에 python3xx.dll 을 풀어 로드하는데,
  백신 격리·세션별 임시폴더(`\Temp\1\`)·임시폴더 정리로 그 DLL 이 사라지면 실행 자체가
  실패한다. → **`--runtime-tmpdir %LOCALAPPDATA%\CamtekAOI\runtime`** 로 %TEMP% 를 피한다
  (부트로더가 `ExpandEnvironmentStringsW` 로 확장 — PyInstaller 6.x 필요, 그래서 pip 설치를
  `pyinstaller>=6.0` 으로 고정). 또 `--add-data "param_manager\data;param_manager\data"`
  가 없어 `rtp_template.json`·`para_icon.ico` 가 exe 에 안 들어가던 문제도 함께 수정,
  `--icon` 적용. 특정 PC 가 계속 실패하면 `build_exe.bat onedir`(폴더 배포, 추출 없음)로
  진단. **onedir exe 를 게시하면 전원이 실행 불가**이므로 배포 창이
  `updater.looks_like_onedir_build`(`_internal/`·python3xx.dll 형제 감지)로 막는다.
- **버전은 반드시 `build_exe.bat <버전>` 으로 찍는다(2026-08 실사고)**: 게시 파일명·
  매니페스트 버전은 **배포 창에 타이핑한 값**이지만, 실행 중인 프로그램이 보고하는
  버전은 exe 안의 `param_manager.__version__` 이다. 빌드 전에 그 값을 안 올리면
  파일 이름만 새 버전(`..._v4.0.2.exe`)이고 내용은 옛 버전이라 **업데이트해도 계속
  '새 버전 있음'** 이 뜬다(실제 발생 — 파일 교체는 정상이었고 버전만 안 올라갔다).
  → **버전을 타이핑하는 곳은 `build_exe.bat` 한 곳뿐**(인자를 안 주면 물어본다).
  `tools/set_version.py` 가 `__init__.py` 의 `__version__` 과 PyInstaller
  `--version-file`(exe 파일 속성)에 **같은 값**을 찍는다. **배포 창은 버전을 묻지
  않고** 고른 exe 에서 `updater.exe_file_version`(ctypes VERSIONINFO)로 읽어
  표시하며(`display_version` 이 '4.0.3.0'→'4.0.3'), 사람은 **파일 경로와 변경 내용만**
  입력한다. 버전 리소스가 없는 구 빌드일 때만 직접 입력(확인창).
  `--version-file` 은 **`build/` 에 두면 안 된다** — `--clean` 이 workpath 를 통째로
  비워 빌드가 실패한다(→ dist 에 반쪽 exe 가 남아 'Failed to load Python DLL').
  그래서 `tools/version_info.txt` 에 만들고, bat 은 빌드 전 dist 의 이전 exe 를 지우고
  빌드 후 산출물 존재를 확인한다.
  ⋯파일 > **프로그램 정보…**(`_about_dialog`)에서 실행 중인 exe 경로·게시 폴더의
  exe 목록과 각 파일 버전을 볼 수 있다(어느 파일이 도는지 확인용).

## 핵심 파일

- `param_manager/ini_parser.py` — **새 1차 파서**: GlobalRTP/OpticPreset/Zones ini →
  Para 스키마(Zone/Alg/Parameter) 정규화, KNOWN_DISPLAY_MAP·계수 변환, 피벗.
  **OpticPreset LIGHT/Scan2d 통일**(`_parse_optic`): target 섹션만 alg=`Scan2d` 로
  통일, `OPTIC_SCAN2D_KEEP`(9개)만 사용=Y, `Scan2d 최신 항목 이름` 합성행 추가.
  **target 이 아닌 optic 도 목록에는 전부 남긴다(사용=N, 2026-08 확정)** — 종전에는
  이름이 `Scan2dN` 형인 섹션만 통째로 버려서 `[Align optic]` 은 보이고 `[Scan2d1]` 만
  사라지는 비일관이 있었다. '보이는 것'과 '기본 체크'를 분리한다. 비선택 섹션 이름이
  하필 `Scan2d` 면 target 과 Alg 가 겹쳐 피벗에서 한 줄로 합쳐지므로
  `_other_optic_alg` 가 `OPTIC_OTHER_SUFFIX`(' (미선택)')를 붙여 갈라 놓는다. `ExtractRow.use_default`→피벗 `use`→formbuilder.
  **target(현재 스캔 optic) 선택(`_pick_optic_target`, 2026-08 순서 교체)**: **①무조건
  1순위 = `ActiveScenarioOptics.ini` 매칭**(신 SW — `ScenarioName=Scan2d` 항목의
  `OpticsName`/`OpticId` 로 OpticPreset 섹션 매칭, `read_active_scan2d`). 장비가 "지금
  이 optic 을 쓴다"고 명시한 것이라 **'복사 금지' 표시보다 우선**한다(표시가 붙어
  있어도 그게 target). ② Active 가 없거나 매칭 실패하면 그때 **'복사 금지' optic 을
  제외**하고 폴백: 이름 **끝**이 `_@NO COPY THIS!!!!!`(또는 구 문구 `_@NEVER COPY
  THIS!!!!!`) 면 후보에서 뺀다(`optic_excluded`, **NO/NEVER 둘 다**, 느낌표 수·대소문자·
  뒤 공백 무시, 섹션명뿐 아니라 `Alg`/`OpticsName`/`Name` 키도 본다). OpticPreset 에는
  리뷰·얼라인·clean reference 옵틱이 순서와 무관하게 섞여 있어, 안 빼면 '마지막 광원
  섹션' 규칙에 리뷰 옵틱이 걸려 **엉뚱한 값이 clean reference 값인 척** 취합된다.
  폴백 = CameraName=TDI·광원키 가진 **마지막** 섹션. `read_optic_mag` 도 동일 경로
  (제외본의 Mag 를 계수 키로 쓰지 않는다). 전부 제외되면 target 없음(예외 없이 진행).
  (`collector.FIXED_FILES` 에 ActiveScenarioOptics.ini 포함 — 있을 때만 복사.)
  **변환 판정(`resolve_transform`)**: 표시명에 **µ(마이크로) 있으면 변환**(area→AREA,else LINEAR),
  **없으면 RAW**(예: 'Min Defect Width'는 변환 안 함). BOOL/REGION/CLASSIFY는 유지.
  **GlobalRTP**(`GLOBALRTP_KEEP`): `Max Defects Per Wafer/Die`만 기본 사용=Y, 나머지 N.
  변환방식 라벨은 실제 계수 반영(`label_transform`).
  **config 폴더 파싱 대상(`config_ini_files`)**: 폴더 바로 아래는 **GlobalRTP.ini/
  OpticPreset.ini 만**(그 외 .ini 제외 — 쓸데없는 항목 방지, _N 접미사 인식) + **Zones/*.ini 전부**.
- `param_manager/manreclassify.py` — **ManReClassify.ini 전용 파서**(Classification
  Editor). `[General]` 각 행 = `Code=Desc,Status,Priority,Color,KeyCode,KeyModifier,
  Intern,Display,GrabImage,Verify,Extended,MaxCount,CustomerBin0,…`.
  · **Max Count = 쉼표 분리 0-based index 11**, Internal Bin = index 12(고객 Bin 0번),
    고객 Bin 순서 = `[Customers]` 순서(`read_customers` — 정렬 금지, 순서가 의미).
  · **빈 필드 보존**(연속 쉼표를 합치거나 당기면 열이 통째로 밀린다) ·
    **MaxCount 0 은 유효**(빈 문자열만 결측) · 주석은 **줄 맨 앞 `;`** 만.
  · **공용 `parse_ini_sections` 를 쓰면 안 된다** — `strip_comment` 가 줄 중간 `;` 를
    자르고 `\_` 치환·형변환까지 해서 Desc/열이 깨진다. 그래서 전용 리더(`_read_sections`).
  · 양식에 넣는 건 **Max Count 뿐**(사용자 확정) — `ini_parser._parse_manre` 가
    Zone=`Classification`/Alg=`Max Count`/Parameter=`{코드} {분류명}`/설정키=코드로
    ExtractRow 를 만든다. 코드가 수십 개라 **기본 사용=N**, 변환은 **RAW**(개수라
    픽셀→µ 계수 적용 금지). 나머지 필드의 뜻은 `manreclassify.py` 상단에 적혀 있다.
- `param_manager/wph.py` — **WPH 조사 헤드리스**: batch report(HTML) 파서
  (`parse_report`/`extract_row` — Wafers/Avg Scan sec/Batch sec/Batch End), 값 파서
  (`hms_to_seconds`/`parse_batch_datetime`), recipe 접두 검색(`list_reports`/
  `count_reports`/`collect_rows` — 원본 read-only), 취합 텍스트(`build_combined_text`/
  `write_combined_text`), **참조와 동일한 6시트 수식 엑셀**(`write_wph_excel` —
  생성일자 U열·유효매수 `valid_wafers`), 로컬 출력 경로(`new_investigation_dir`/
  `target_filenames`).
- `param_manager/collector.py` — 장비 네트워크 읽기전용 수집(net use, plan 자동 재사용).
  `FIXED_FILES`에 **RTP.txt 포함**(계수 자동 추정용). RTP.txt는 recipe 폴더에 위치.
  **Zones/ 하위구조 보존 복사**(staging 에 `Zones/*.ini` 그대로 — 파서 규칙과 일치).
- `param_manager/coef_detector.py` — **변환 계수 자동 추정**: RTP.txt(표시값)↔Zone ini(원본값)
  known 쌍 비교(LINEAR=disp/raw, AREA=√). 1.0 근처(직접단위) 제외, 군집·신뢰도. `detect_from_dir`.
- `param_manager/refdata.py` — **참고자료/특이사항 독립 파일 I/O**: `REF_HEADERS=[호기,IP,비고]`,
  `IP_HEADERS=[호기,IP,장비종류]`(접속ID 열은 2026-09 삭제 — net use 접속 삭제로 계정
  정보를 안 읽는다. 구 파일의 '접속ID' 열은 무시), `device_type_for`/`set_device_type`,
  `machines(hide_types=)`(KLA 숨김), load/save/create_blank, `ip_for()`/`add_machine()`.
- `param_manager/coefstore.py` — **변환계수.xlsx (호기+변형) 저장소**: `[호기,MAG,변형,계수,비고]`
  load/save/create_blank, `lookup(rows,호기,변형)`(대소문자·구분자 무시·변형 빈 행=공통 폴백),
  `upsert`(사람값 우선), `machine_coefs`(표시), `make_lookup`(scan_tree/collate 공용 콜백
  `(호기,변형)`), `apply_form_scales`(양식 확정 계수 반영). MAG 열은 참고용(매칭 안 함).
- `param_manager/namestore.py` — **장비화면이름.xlsx (Alg+원본항목→장비 화면 이름·사용)
  저장소**(coefstore 와 같은 원칙: 공유 파일·사람 확정 때만 쓰기·조회 읽기전용).
  헤더 `[Alg, 원본항목, 장비화면이름, 사용, 비고, 색상코드, Zone]`.
  **체크(사용) 기억은 (Zone, Alg, 원본항목) 셋 다 맞을 때만 적용(2026-09)** — Zone 칸이 찬
  행에 Zone 별로 기록하고, 이름·색상은 Zone 칸 빈 행((Alg, 원본항목))에 공유한다.
  Zone 이 다르거나 구 파일(Zone 없음)의 사용 값은 적용하지 않는다(다른 Zone 으로 번짐 방지). `apply_selected`(양식 확정 시 편집기
  **전체 항목**의 표시 이름 + **체크박스 상태(Y/N)** 를 기억) · `apply_records`(하위호환,
  이름만) · `make_lookup`/`make_use_lookup`(editor_model `build_entries(name_lookup=,
  use_lookup=)` 콜백) · `lookup`/`use_of`(정규화·한글 보존, Alg 안 맞아도 원본항목만
  맞으면 폴백). **새 양식에서 같은 (alg,원본항목)은 이름·체크를 자동으로 맞춘다** — 사용
  상태는 base_keys/default_use/파서 기본값보다 우선(같은 항목 매번 다시 체크 방지). **자동 채움은 새로 파싱해 만드는 양식에서 동작**한다(`_form_param_editor`
  `autoname=True` 가 name_lookup 을 넘김 — 편집기 열 때마다 파일을 새로 읽어 엑셀 직접
  수정도 즉시 반영). **기존 양식을 그대로 여는 경로(이름이 이미 사람 값)만 `autoname=False`**
  로 원 이름을 지킨다. base_keys(기존 레시피 활용) 유무와는 무관하다 — 그 경우도 이름은
  파서 기본값이라 자동 채움해야 하는데, 예전엔 `base_keys is None` 게이트로 막혀 항상
  KNOWN_DISPLAY_MAP 기본명만 나오는 버그가 있었다. KNOWN_DISPLAY_MAP 기본 표시명도 이
  메커니즘으로 기억/자동채움된다.
- `param_manager/workdirs.py` — **저장폴더 기준 경로**: `form_run_dir/form_final_path/
  form_original_path/form_draft_path/related_dir/list_form_versions/collate_path/
  latest_collate/list_collate_files` + `form_candidate_path`/`form_version_status`/
  `any_candidate_for`(기존 양식 수정용 '원본' 탐색·안내) +
  `recipe_delete_preview`/`move_recipe_dir`(레시피 삭제 — 저장폴더 안 보관 거부).
  (구 initial/final/백업 함수는 레거시.)
- `param_manager/extract_io.py` — 스냅샷(공용 양식 + `_EXTRACT_MAP`) + `write_snapshot(scales=)`/
  `read_scales`(변형별 계수 저장/판독).
- `param_manager/formbuilder.py` — **양식 만들기**: `build_initial_workbook`(수정본, '사용'/
  '최종 Parameter')·`build_final_from_initial`(→확정 양식+`_EXTRACT_MAP`+계수).
  **기존 양식 수정용**: `initial_to_pivot`(초안→전체 후보, 사용=N 포함)·`ext_key`/
  `form_ext_keys`/`form_overlay`/`merge_form_into_candidates`(확정본을 후보 위에 덮기).
- `param_manager/updater.py` — **자동 업데이트**(v3.0, A안): 위 섹션 참고.
- `param_manager/localdirs.py` — **로컬 작업 폴더**(OneDrive 밖): `default_root`
  (`%LOCALAPPDATA%\CamtekAOI`)·`set_root/active_root`·`ensure`(Temp/Logs/Cache)·
  `new_temp_run`/`drop`(Temp 밖 거부)/`cleanup_temp`·`is_under_onedrive`·`describe`·
  `deleted_dir`/`new_deleted_slot`(삭제한 레시피 양식 보관 — 되돌리기용).
- `param_manager/locking.py` — **동시 접속 제어**(v3.0): `acquire/refresh/release/status`
  (free/mine/**self**/stale/other — self=같은 사람·같은 PC의 죽은 프로세스는 자동 회수),
  `holder_message`(안내문), `check_before_save`(**저장 직전 재검증** — 외부 변경·잠금 탈취·
  OneDrive 충돌본), `acquire_global/release_global`(작업 단위), 세션
  `touch_session/list_sessions/prune_sessions/end_session/others_message`.
  engine 의 `.editlock`·`LOCK_STALE_MINUTES`·`find_conflict_copies` 재사용.
- `param_manager/watcher.py` — **자동 감시**(v3.0): `WatchSettings/WatchState`(감시설정.json),
  `should_run/next_run_at`(주기·backoff, now 인자로 결정적)·`in_window`(시간대, 자정넘김),
  `file_sig/unstable_files/drop_unstable`(**찢어진 읽기 제외**), `compare_and_report`
  (diff_files→변경보고서, 무변경이면 보고서 없음), `record_run`, `check_connections/
  connection_guide`(net use 없는 기본 모드 사전 점검), `append_log`.
- `param_manager/errlog.py` — **오류 코드·로그**(v1.1): 발생 지점마다 고유 코드 `E###`
  부여. `log_path`/`write_log`(전체 traceback 를 `저장폴더/오류_로그.txt` 에 append)·
  `user_message`(코드 포함 안내). equip_app `_err`(팝업+로그)/`_logerr`(로그만·비치명)/
  `_write_log` 가 위임. **코드는 소스에 그대로 있어 grep 가능** → 사용자가 화면의 코드를
  알려주면 발생 지점 즉시 특정. 편집기 열기/격자/표생성/확정 = E200~E205, 스타일 폴백 =
  E210~E216, 나머지 실패 지점 = E101~E144. `tests/test_errlog.py` 검증.
- `param_manager/editor_model.py` — **화면 편집기 GUI비의존 로직**(v1.1, tksheet 편집기가 호출):
  `build_entries`(사용규칙: base_keys/default_use/파서플래그)·`build_grid`(평면 격자+변형/Zone/Alg
  헤더행+계층 매핑)·`build_records`(선택→저장 records/extracts/계수, 기존 confirm 규칙)·
  `safe_display`(**어떤 원본값에도 예외 없음** — NaN/inf/문자 대비)·`method_of`/`label_of`.
  파일 종류가 달라도 깨지지 않게 `tests/test_editor_model.py` 로 검증.
- `param_manager/collate.py` — **값 취합(멀티시트)**: `delete_recipe`(시트 제거) + `build_collation`(레시피별 시트, 참고자료
  전체 호기, 직전본 이어받기, 설정키 매칭·불일치), `write_collation`/`load_collation`/
  `load_as_repo`(값 확인 병합). **값은 양식의 변환방식(_EXTRACT_MAP transform)을 수집 raw 에
  재적용**(사람이 양식에서 고친 변환방식·계수 반영). 계수 우선순위: `coef_lookup(호기,변형)`
  → 라벨 계수(`ini_parser.scale_from_label`) → 기본. commonality 도 같은 경로 재사용.
- `param_manager/history.py` — **이력 확인**: `diff_files`(멀티시트 값변경/추가/삭제)·
  `write_diff_excel`(변경내역+비고 메모).
- `param_manager/equip_app.py` — tkinter GUI(저장폴더 모델). `_startup`/`_choose_save_dir`/
  `_load_refdata`/`_load_latest_collate`, 호기 그리드=참고자료, `_view_special`/`_view_reference`
  (독립 파일), `_view_form`/`_form_new`/`_form_build_and_edit`/`_form_finalize`(실제 Excel),
  `_load_previous_form`, `_ask_scales`(변형별 계수), `_map_ips_to_machines`(IP↔호기),
  `_update_values_dialog`/`_update_collate_flow`/`_update_write_results`, `_history_dialog`/
  `_show_diff_window`, `_run_busy`(로딩 모달 — `work` 가 인자 1개면 진행 콜백
  `report(msg|done,total,msg)` 를 넘겨 상태 문구·진행률을 실시간 표시), `_file_menu`.
  하단 상태바 = `_set_status(msg, warn=)` — 문구가 있을 때만 **✕(닫기) 버튼**이 붙고
  (`clear_status`), warn=True 면 빨강. 경고문이 화면에 계속 남지 않게 한다.
- `param_manager/engine.py` — `create_from_records`(PI_ALL/RDL_ALL 기록), `ParamRow`/`ParamRepository`,
  `LEGACY_META`(구파일 초기추천값 무시). 잠금/병합/이력은 새 경로에서 미사용.
- `param_manager/rtp_parser.py` — 레거시 RTP.txt 파서(새 경로 미사용) + `config_valid`/
  `recommend`/`norm_key` 는 공용 유틸로 계속 사용.
- `param_manager/data/rtp_template.json` — 추천 이름 + 한글 설명 통일안(1928 항목).
- `param_manager/downloader.py` — ScanResult 폴더 다운로드(별도 메뉴, 읽기 전용).
  Commonality 가 경로 파싱/안전복사를 재사용(`parse_scanresult_path`/`copy_one_file`/
  `collect_target_items`/`TARGET_FOLDER_NAME`/`TARGET_FILES`).
- `param_manager/commonality.py` — **Commonality 조사 헤드리스**: Lot 계획 엑셀
  (`create_plan_template`/`read_plan`/`filter_plan_for_machine`), 폴더 해석
  (`scanresult_root`/`resolve_lot`/`resolve_plan`, 디바이스명+LOT+S/M, `list_wafers`/
  `set_wafer` 로 슬롯 선택·기본은 이름순 첫),
  안전복사(`copy_lot`), Lot 파싱→통합 피벗(`parse_lots`)·구조 diff(`structure_diff`),
  값 취합(`collate_lots`/`write_lot_result`/`read_lot_result`), 호기 비교
  (`build_comparison`/`write_comparison`, 과반수 이탈 색칠 `MISMATCH_FILL`).
