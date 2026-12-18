// 최종 시안(docs/design/WaferStack_최종시안.html) body 그대로(시안 막대 뺌, main = .wsm). 글을 바꾸면 시안과 같이.
export const MARKUP=`<div class="wsm">

<header class="card fbar">
<ol class="proc" aria-label="과정"><li><button type="button" data-go="1"><i>1</i>폴더 불러오기</button></li><li class="ar" aria-hidden="true">›</li><li><button type="button" data-go="2"><i>2</i>Wafer Stack</button></li></ol>
<span class="lot" id="lotTxt"></span>
<button type="button" class="s1-only" id="rootsBtn" aria-haspopup="true">📁 <span id="rootsTxt"></span> ▾</button>
<button type="button" class="s2-only" id="srcBtn" aria-haspopup="true">📁 <span id="srcTxt"></span> ▾</button>
<span class="sp"></span>
<span class="need s1-only" id="need"></span>
<button type="button" class="s1-only" id="devBtn" title="디바이스마다 Die 크기(pitch), Die 배치, KLA ↔ Camtek 좌표">⚙ Wafer Map 환경 설정</button>
<button type="button" class="s1-only" id="cacheBtn" title="TB500 Review 조회의 [OneDrive 에서 최신 캐시 받기]와 같음. 받은 뒤 Wafer 마다 호기를 다시 채움">⟳ TB500 캐시 받기</button>
<button type="button" class="ghost s1-only" id="helpBtn" aria-label="자동으로 맞추는 규칙, 좌표 정확도">? 규칙</button>
<button type="button" class="pri s1-only" id="openStack">Wafer Stack 열기 →</button>
<span class="badge num s2-only" id="tolBadge"></span><button type="button" class="s2-only" id="cfgBtn">⚙ 판정 설정</button><button type="button" class="s2-only" id="statBtn" title="이 화면과 같은 HTML(보기만), 사진 = 관통, 후보만">💾 Status 저장</button><button type="button" class="s2-only" id="labBtn" aria-pressed="false" title="시험 기록 칸 켜기, 끄기(켜짐 = 초록). Lot 마다 보정 기록과 판정을 저장"></button>
<button type="button" class="s2-only" id="backBtn">← 폴더 고치기</button>
</header>

<div id="s1"><section class="card work" id="work" aria-label="TB500 Layer 에 맞추기"></section></div>

<div id="s2" hidden>
<div class="ban" id="cfgBan" role="status" hidden></div>
<div class="ban" id="pitchBan" role="status" hidden></div>
<div class="strip fix" id="stripFix" role="region" aria-label="수동 보정 필요"></div>
<div class="strip jc" id="stripJc" role="region" aria-label="관통 판정 확인 필요" hidden></div>
<section class="card sc" style="--i:0" aria-label="Lot, Wafer">
<div class="sc-row">
<div class="sc-lot"><p class="cap">LOT</p><b id="scLot"></b></div><span class="vsep" aria-hidden="true"></span>
<button type="button" class="sc-nav" data-d="-1" aria-label="이전 Wafer">‹</button>
<div class="sc-cur"><b class="wid" id="scId"></b><span id="scSub"></span></div>
<button type="button" class="sc-nav" data-d="1" aria-label="다음 Wafer">›</button>
<div class="sc-strip" id="scStrip" role="group" aria-label="Slot 1 → 25, 결함 수 전 Layer 합계"></div>
<div class="key"><span><i style="--c:var(--map-carry)"></i>관통 결함</span><span><i style="--c:var(--grey-300)"></i>그 밖</span></div>
<button type="button" id="scOpen" aria-expanded="false" aria-controls="scPop">Wafer 고르기 ▾</button>
</div>
<div class="sc-pop" id="scPop" hidden role="group" aria-label="Wafer 25장"></div>
</section>

<div class="grid">
<section class="card stack-card" style="--i:1">
<div class="stack-body">
<div class="card-h"><h3>Layer Stack</h3><span class="sp"></span><span class="badge" id="waferBadge"></span></div>
<div class="card-h" style="margin-bottom:8px"><button type="button" id="lockBtn" aria-pressed="false" title="Layer 를 두 번 눌러도 고정됩니다"><svg class="pin" viewBox="0 0 16 16" aria-hidden="true"><path d="M5.5 1.5h5l-1 4 2.5 2.5v1.5h-8V8l2.5-2.5z M8 9.5v5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>고정</button><button type="button" id="popBtn">⧉ 새 창</button><span class="sp"></span><button type="button" id="stackFit">⤢ 처음 구도</button></div>
<div class="stage" tabindex="0" role="group" aria-label="Layer Stack. 위아래 화살표로 Layer, 좌우 화살표로 웨이퍼를 바꿉니다. 끌면 돌아가고 휠로 확대합니다."><canvas></canvas><div class="tip"></div></div>
<p class="hint">끌기 = 돌리기, 휠 = 확대, <kbd>Shift</kbd> + 끌기 = 이동. Layer 누르기 = Top view, 두 번 = 고정. 결함 두 번 = Top view 에서 그 결함과 사진.</p>
<p class="hint pop-only">새 창: 결함을 누르면 말풍선(선으로 연결한 정보와 사진, 관통이면 관통한 Layer 사진도, 누르면 그 Layer 결함), 빈 곳, ✕, Esc = 닫기. 원래 창에도 그 결함의 사진과 관통한 Layer 가 나옵니다.</p>
<p class="hint"><kbd>↑</kbd> <kbd>↓</kbd> Layer, <kbd>←</kbd> <kbd>→</kbd> 웨이퍼, <kbd>Esc</kbd> 선택 해제, 고정 풀기</p>
</div>
<div class="pop-ph" hidden><p>Layer Stack 을 새 창에서 보는 중입니다.</p><button type="button">원래 창으로 가져오기</button></div>
</section>

<section class="card top-card" style="--i:2">
<div class="card-h"><h3 id="topTitle"></h3><span class="badge ven" id="topVen"></span><span class="badge warn" id="topWarn" hidden></span><span class="sp"></span><button type="button" id="fitBtn">⤢ 처음 구도</button><button type="button" id="dvBtn" title="새 창으로 열림">자세히 보기 ⧉</button></div>
<div class="card-h" style="margin-bottom:6px"><p class="stat" id="topStat" aria-live="polite"></p><span class="sp"></span>
<div class="key"><span><i class="ring" style="--c:var(--map-carry)"></i>관통</span><span><i class="fxr"></i>수동 보정 전 후보</span><span><i class="hol" style="--c:var(--chk)"></i>관통 판정 확인 필요</span><span><i style="--c:var(--map-new)"></i>이 Layer 에서 처음</span><span><i class="dsh" style="--c:var(--text-2)"></i>같은 위치</span><span id="keyBb" hidden><i class="sq" style="--c:var(--map-bad)"></i>사진 없는 불량 Bin Die</span></div></div>
<div class="tvs" id="tvState"></div>
<div class="topv"><canvas aria-label="선택한 Layer 의 Top view Wafer Map"></canvas><div class="tip"></div></div>
<p class="hint">결함을 누르면 오른쪽에 사진과 관통한 Layer 가 나옵니다. 휠 = 확대(크게 확대하면 고른 결함의 관통 판정 범위 원), 끌기 = 이동. 위치 없음 = 지도 밖, 개수만. 필터, Defect 리스트, 사진 저장 = 자세히 보기(새 창).</p>
</section>

<section class="card side" style="--i:3" aria-live="polite"></section>
</div>

<section class="card labc" id="labCard" hidden aria-label="시험 기록">
<div class="card-h"><h3>🧪 시험 기록</h3><span class="hn" id="labN"></span><span class="sp"></span><button type="button" id="labSave">🧪 시험 기록 저장</button><button type="button" id="labPack">📦 결과지 모으기</button></div>
<div class="labrows" id="labRows" role="list"></div>
<p class="sub" id="labSaved" hidden></p>
</section>

</div>
</div>

<div class="ftip" id="ftip" role="tooltip"></div>
<div class="menu" id="menu" hidden role="dialog"></div>
<div class="ov" id="help" hidden><div class="dlg" role="dialog" aria-labelledby="hHelp">
  <div style="display:flex;align-items:center"><h3 id="hHelp">자동으로 맞추는 규칙</h3><span class="sp"></span><button type="button" class="sm" data-close>닫기</button></div>
  <ol>
    <li><b>넣는 폴더</b> = Conder Scan 의 Lot 폴더. 그 아래 <span class="mono">{번호}. {Layer}</span> 폴더로 Layer 를 먼저 채웁니다(12-09). 다른 폴더도 넣을 수 있습니다(근거가 없으면 '정하지 않음').</li>
    <li><b>종류</b> = 파일 이름만 봄(파일은 열지 않음): <span class="mono">.001</span>(KLARF) = KLA 스캔, KLARF + <span class="mono">.pass</span> = KLA 리뷰, Slot 폴더에 <span class="mono">Surface.flt</span> = Camtek 스캔, 사진 이름(Wafer, Die, Die 안 µm, 분류) = Camtek 리뷰.</li>
    <li><b>Layer 근거</b>: 폴더 이름의 Layer 이름, 공정번호(AOI 6305 ~ 6317, 리뷰 6412, 6321 ~ 6327), 이름 표기(PIDS3 = PI4, PIDS5 = PI3, PIDS7 = PI2, FS UBM = FS).</li>
    <li><b>Layer 마다 폴더 하나</b>: Layer 줄에 폴더가 여럿이면 번호 폴더를 쓰고 '확인할 것' 에 둠([이대로], [그 폴더 쓰기]). 초록 칸, ✓ = 쓰는 폴더. 두 번 누르기 = 쓰기, 안 쓰기.</li>
    <li><b>자동 제외</b> = 다른 Lot, <span class="mono">★</span> 폴더, Skip 폴더. '제외' 칸에서 Layer 줄로 끌어 다시 넣을 수 있음.</li>
    <li><b>건너뜀</b> = Lot 전체에 자료 없는 Layer. Layer 매칭은 자료 있는 이웃 Layer 둘로 합니다(관통 사슬은 건너뜀).</li>
    <li><b>기억</b>: 고른 폴더, 호기 = 이 PC 에 기억. 같은 Lot 폴더를 다시 넣으면 그대로 씀. 판정 설정(숫자, 고른 사진 매칭) = [저장] 한 것만 기억.</li>
    <li><b>Slot</b> = KLA Slot 폴더 이름(그 안 Wafer ID), Camtek = 같은 Wafer ID. Lot 안 Layer 가 모두 Camtek = Wafer 폴더가 먼저 생긴 Wafer = Slot 25(장비가 25 → 1 차례로 스캔), Layer 마다 빠진 Wafer = 다른 Layer 차례로 빈칸 자리 맞춤.</li>
    <li><b>호기</b>(옵션) = Wafer 마다. 넣은 폴더가 Conder Scan Lot 폴더(설정의 Conder Scan 폴더 아래 + '{번호}. {Layer}' 폴더)면 TB500 조회(Camtek = Batch Report 캐시, KLA = KLA 색인)로 Wafer ID 마다 채움, 같은 Wafer 두 번 스캔 = 최신. 스캔 결과 폴더 = 조회 안 함. 상태 칸 아래 ▾, Slot 칸 = 고치기. 모름 = 폴더 하나 = 호기 하나. 자동 보정 = 호기가 다르면 따로.</li>
    <li><b>좌우 반전</b> = FS UBM(뒤집어 스캔): Notch 아래 기준 세로 줄로 좌우 반전해 다른 Layer 와 비교. 글의 좌표 = 장비가 적은 값.</li>
    <li><b>옮기기</b> = 끌어 놓기. 키보드: 폴더에서 Enter = 쓰기, 안 쓰기, Delete = 제외, Alt + ↑↓ = 위, 아래 Layer. Slot 칸에서 화살표 = 칸 옮기기, Enter = 폴더 고르기.</li>
  </ol>
  <h3 style="margin-top:18px">좌표가 얼마나 맞나</h3>
  <table class="acc"><thead><tr><th></th><th>스캔 결과 폴더</th><th>리뷰 결과 폴더</th></tr></thead><tbody>
    <tr><th>결함</th><td>스캔한 결함 전부</td><td class="lim">리뷰한 결함만. 아래 Layer 에 없다고 정말 없는 것은 아님</td></tr>
    <tr><th>좌표</th><td>장비가 잰 Die 번호 + Die 안 µm</td><td class="lim">KLA = 리뷰 KLARF. Camtek = 사진 이름의 Die 안 숫자(없으면 위치 없음)</td></tr>
    <tr><th>장비 사이</th><td colspan="2">기본 값 Camtek x = KLA x + 86.5, Camtek y = 44,815 − KLA y(KLA ↔ KLA = 0). 남는 차이 = Layer 매칭마다 자동 보정 또는 사진 매칭</td></tr>
  </tbody></table>
</div></div>
<div class="ov" id="ask" hidden><div class="dlg sm" role="dialog" aria-modal="true" aria-labelledby="hAsk">
  <h3 id="hAsk">확인할 것 <span id="askN"></span>개가 남았습니다</h3>
  <ul id="askList"></ul>
  <p class="sub">그대로 열어도 됩니다. 나중에 1 폴더 불러오기에서 고치면 다시 열 때 새로 읽습니다.</p>
  <div class="acts"><button type="button" data-close>돌아가서 확인</button><button type="button" class="pri" id="askGo">그래도 열기</button></div>
</div></div>
<div class="ov" id="prog" hidden><div class="dlg sm" role="dialog" aria-modal="true" aria-labelledby="hProg">
  <h3 id="hProg">Wafer Stack 여는 중</h3>
  <p class="sub" id="progSay"></p>
  <ul class="rd" id="progList"></ul>
  <div class="pb2"><b id="progBar"></b></div>
  <div class="acts"><span class="sub" id="progTxt" aria-live="polite"></span><span class="sp"></span><button type="button" id="progStop">■ 멈춤</button></div>
</div></div>
<div class="dv" hidden role="dialog" aria-modal="true" aria-labelledby="dvTitle">
<div class="dv-box">
<header class="dv-h">
<div><h3 id="dvTitle"></h3><p class="sub" id="dvSub"></p></div>
<div class="seg" role="tablist" aria-label="Layer" id="dvLayers"></div>
<span class="sp"></span><button type="button" class="pri" id="dvSave" title="보이는 지도 PNG + 보이는 Defect CSV">💾 저장</button><button type="button" class="dv-x" data-x>✕ 닫기</button>
</header>
<p class="dv-note" id="dvNote" hidden></p>
<div class="dv-b">
<section class="dv-card dv-map" aria-label="Wafer Map">
<div class="dv-bar" role="toolbar" aria-label="지도 도구"><span class="lab">구분</span><div class="seg" role="radiogroup" aria-label="구분 기준" id="dvAxes"></div><span class="sp"></span><button type="button" id="dvFit">⤢ 처음 구도</button><span class="zoom" id="dvZoom"></span></div>
<div class="dv-mapw"><canvas aria-label="자세히 보기 Wafer Map"></canvas><div class="dv-leg" id="dvLeg" role="group" aria-label="범례, 누르면 진하게"></div><div class="tip"></div></div>
<div class="dv-st" role="status"><span id="dvHover"></span><span class="sp"></span><span id="dvCnt"></span></div>
</section>
<div class="dv-r">
<section class="dv-card" aria-label="필터">
<div class="dv-fh"><button type="button" class="tog" id="dvFltTog" aria-expanded="false" aria-controls="dvFb"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>필터</button><span class="n" id="dvFltN" hidden></span><span class="sub" id="dvFltSay"></span><span class="sp"></span><button type="button" id="dvFltClr">필터 지우기</button></div>
<div class="dv-fb" id="dvFb" hidden></div>
</section>
<section class="dv-card" aria-label="Defect 리스트">
<h4>Defect 리스트<em id="dvN"></em></h4>
<label class="lsq"><input type="search" id="dvQ" placeholder="찾기: DEFECTID, die, 분류, 사진 이름 … (여러 단어 = 모두 포함)" aria-label="Defect 검색"></label>
<div class="dv-pick" role="group" aria-label="저장할 Defect"><span class="pkn" id="dvPkn" title="필터, 검색에 맞고 ☑ 인 Defect 만 저장"></span><button type="button" class="sm" data-pk="all">전체 선택</button><button type="button" class="sm" data-pk="none">전체 해제</button><span class="sp"></span>
<label class="xo" title="켜면 엑셀에 원본 사진을 그대로 넣습니다"><input type="checkbox" id="dvXo">원본 이미지로 저장</label><button type="button" class="sm pri" data-sv="xlsx">📊 엑셀 저장</button><button type="button" class="sm" data-sv="zip" title="☑ 한 Defect 의 사진을 zip 하나로">🗂 사진 zip 저장</button></div>
<p class="dv-msg" id="dvMsg" role="status" hidden></p>
<div class="tw" id="dvTw" tabindex="0" aria-label="Defect 리스트, 위아래 화살표로 고름, Space = ☑, Enter = 사진 새 창"><table class="tbl"><thead id="dvTh"></thead><tbody id="dvTb"></tbody></table></div>
</section>
<section class="dv-card dv-info" aria-label="사진, 사진 정보" id="dvInfo"></section>
</div>
</div>
</div>
</div>
<!-- 사람이 정하는 창 = DESIGN.md 창: 모서리 20, 그림자 sh-3, 안 여백 24, 제목 20/700, 아래 오른쪽 [보조] [주], 가림막 + 2px 흐림, 열기 360ms(12-11 셋째) -->
<div class="ov" id="pkOv" hidden><div class="dlg2" role="dialog" aria-modal="true" aria-labelledby="pkH" aria-describedby="pkHow">
  <header><div class="hd"><h3 id="pkH"></h3><p class="lead" id="pkHow"></p></div><button type="button" class="x" data-close aria-label="닫기" title="닫기 (Esc)">✕</button></header>
  <div class="dlgb" id="pkB"></div>
  <footer><span class="psum" id="pkSum" role="status"></span><button type="button" data-close>취소</button><button type="button" class="pri" id="pkOk">확인</button></footer>
</div></div>
<div class="ov cf" id="cfOv" hidden><div class="dlg2 xs" role="alertdialog" aria-modal="true" aria-labelledby="cfH" aria-describedby="cfP">
  <header><div class="hd"><h3 id="cfH"></h3></div></header><p id="cfP"></p><div class="cfx" id="cfX" hidden></div>
  <footer><button type="button" id="cfBack"></button><button type="button" class="pri" id="cfGo"></button></footer>
</div></div>
<div class="ov" id="cgOv" hidden><div class="dlg2 sm" role="dialog" aria-modal="true" aria-labelledby="cgH">
  <header><div class="hd"><h3 id="cgH">⚙ 판정 설정</h3><p class="lead">바꾼 뒤 [저장] → 화면 위 [다시 계산]. 다시 계산한 뒤 [↶ 되돌리기] = 그 전 설정으로 다시 계산. 사람이 고른 사진 매칭은 그대로. 줄마다 [?] = 그림 설명</p></div><button type="button" class="x" data-cclose aria-label="닫기" title="닫기 (Esc)">✕</button></header>
  <div class="dlgb" id="cgB"></div>
  <footer><span class="cerr" id="cgErr" role="alert"></span><button type="button" class="ln" id="cgDef">기본 값으로</button><button type="button" class="ln" id="cgUndo">↶ 되돌리기</button><span class="sp"></span><button type="button" data-cclose>취소</button><button type="button" class="pri" id="cgSave">저장</button></footer>
</div></div>
<div class="toast" role="status" aria-live="polite"></div>
`;
