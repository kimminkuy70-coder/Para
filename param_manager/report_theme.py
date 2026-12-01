"""결과 HTML(분석 · 가동률 대시보드 · Lot 추적 · WPH 통합)을 앱 화면과 같은 모양으로 — 공통 머리 · 테마 · 원문 창.

앱(frontend/src/styles.css)의 색 · 상단 바 · 큰 탭 · 흰 패널 · 지표 카드 · 표 · 상태 칩 · 창을 그대로 옮겼다.
기존 각 HTML 의 CSS 뒤에 THEME_CSS 를 붙이고 <body class="app-rpt"> 로 감싸 덮어쓴다(계산 · 스크립트는 그대로).

원문 창: 다른 컴퓨터에서는 장비 Report 폴더 링크(file:///)가 열리지 않으므로, Batch Report 원문 표(Batch Info ·
wafer 표)를 gzip + base64 로 HTML 안에 담아 두고 누를 때 풀어서 앱의 'Batch Report 원문 창'과 같은 배치로 보여 준다.
"""
from __future__ import annotations

import base64
import html as _html
import json
import zlib

APP_NAME = 'AOI Manager'


def _esc(value):
    return _html.escape('' if value is None else str(value))


THEME_CSS = """
/* ===== 앱 화면 테마(styles.css 와 같은 값) ===== */
body.app-rpt{--ink:#1f2937;--soft:#5f6b7a;--faint:#94a3b8;--line:#e6ebf0;--line2:#eef2f4;--bg:#eef2f4;--paper:#fff;
--navy:#37474f;--teal:#0b5e46;--amber:#79471c;--rust:#a33820;--slate:#5f6b7a;--lime:#10b981;--acc2:#0d9668;--blue:#455a64;--band:#f7f9fb;
--navy-bg:#eceff1;--teal-bg:#eafaf3;--amber-bg:#fff4e7;--rust-bg:#fdecea;--slate-bg:#f7f9fb;
--sh1:0 1px 2px rgba(38,50,56,.07),0 1px 1px rgba(38,50,56,.04);--sh2:0 6px 16px rgba(38,50,56,.10),0 1px 3px rgba(38,50,56,.06);--sh3:0 16px 40px rgba(38,50,56,.18),0 2px 8px rgba(38,50,56,.08);
margin:0;background:var(--bg);color:var(--ink);font-family:'Pretendard','Malgun Gothic','맑은 고딕',system-ui,-apple-system,'Segoe UI',sans-serif;font-size:14px;line-height:1.6;word-break:keep-all}
.app-rpt *{box-sizing:border-box}
.app-rpt .topbar{background:var(--navy);color:#fff;display:flex;align-items:center;justify-content:space-between;gap:20px;padding:18px 32px}
.app-rpt .brand{display:flex;align-items:center;gap:12px;color:#fff;font-size:19px;letter-spacing:-.4px;text-decoration:none}
.app-rpt .brand b{font-weight:700}.app-rpt .brand small{display:block;font-size:11px;letter-spacing:.5px;color:#cfd8dc;margin-top:3px}
.app-rpt .brand-icon{background:var(--lime);color:#04231a;font-size:25px;font-weight:700;width:38px;height:38px;border-radius:10px;display:grid;place-items:center;box-shadow:var(--sh1);flex:none}
.app-rpt .environment{color:#e6ebf0;font-size:12px;white-space:nowrap}.app-rpt .environment span{color:var(--lime);margin-right:6px}
.app-rpt .doc{max-width:none;margin:0;background:transparent;box-shadow:none;border-radius:0;overflow:visible}
.app-rpt .apphead,.app-rpt .pad,.app-rpt .wrap{max-width:1440px;margin:0 auto;padding-left:32px;padding-right:32px}
.app-rpt .apphead{padding-top:30px}
.app-rpt .pad{padding-top:0;padding-bottom:36px}
.app-rpt .page-heading{display:flex;align-items:flex-start;justify-content:space-between;gap:18px;margin-bottom:14px}
.app-rpt .eyebrow{font-size:11px;letter-spacing:1.9px;font-weight:700;color:var(--acc2);margin:0 0 8px}
.app-rpt .page-heading h1{font-size:29px;font-weight:700;letter-spacing:-1px;margin:0 0 8px;color:var(--ink)}
.app-rpt .page-heading p.desc{color:var(--soft);margin:0;line-height:1.6;font-size:14px}
.app-rpt .badges{display:flex;flex-wrap:wrap;gap:6px;justify-content:flex-end}
.app-rpt .connection{font-size:12px;background:#eceff1;color:#425872;border-radius:20px;padding:7px 11px;white-space:nowrap}
.app-rpt .connection.connected{background:#d6f2e6;color:#0b5e46}.app-rpt .connection.warn{background:#fff4e7;color:#79471c}
.app-rpt .stamp{display:flex;flex-wrap:wrap;gap:6px 16px;align-items:center;font-size:13px;color:var(--soft);background:#f7f9fb;border:1px solid var(--line);border-radius:8px;padding:9px 14px;margin:0 0 10px}
.app-rpt .stamp b{color:var(--navy);margin-right:4px}
.app-rpt details.scope{font-size:12px;color:var(--soft);margin:0 0 14px}
.app-rpt details.scope summary{cursor:pointer;font-weight:700;color:var(--blue);font-size:13px}
.app-rpt details.scope p{margin:6px 0 0;line-height:1.7}
.app-rpt .appfoot{display:flex;justify-content:space-between;gap:18px;padding:14px 32px;border-top:1px solid var(--line);color:var(--soft);font-size:11px;background:transparent}
/* 큰 탭(앱의 maintabs) */
.app-rpt .metricnav{display:flex;flex-wrap:wrap;gap:4px;margin:4px 0 18px;padding:0;background:var(--bg);border:0;border-bottom:1px solid var(--line);border-radius:0;position:sticky;top:0;z-index:5}
.app-rpt .mbtn{border:0;border-radius:10px 10px 0 0;border-bottom:3px solid transparent;background:transparent;color:#5f6b7a;font:inherit;font-size:15px;font-weight:700;padding:12px 24px;cursor:pointer;transition:background .18s,color .18s,border-color .18s}
.app-rpt .mbtn:hover{background:#e6ebf0;color:var(--navy);border-color:transparent}
.app-rpt .mbtn.on{background:#eafaf3;color:var(--navy);border-bottom-color:var(--lime)}
.app-rpt .mbtn.help{color:var(--acc2);border-color:transparent;background:transparent}
.app-rpt .mbtn.help.on{background:#eafaf3;color:var(--navy);border-bottom-color:var(--lime)}
.app-rpt .mbtn:active{transform:none}
/* 흰 패널 */
.app-rpt section.metric,.app-rpt .panel{background:#fff;border:1px solid var(--line);border-radius:12px;padding:23px;box-shadow:var(--sh1);min-width:0;animation:none}
.app-rpt h2{font-size:18px;font-weight:700;letter-spacing:-.5px;color:var(--ink);margin:30px 0 4px;padding:0;border:0}
.app-rpt section.metric>h2:first-child,.app-rpt section.metric>div:first-child>h2:first-child,.app-rpt .panel>h2:first-child{margin-top:0}
.app-rpt h2 .mtag{font-size:12px;font-weight:700;color:var(--faint);margin-left:6px;letter-spacing:0}
.app-rpt .sub{color:var(--soft);font-size:13px;margin:2px 0 12px;line-height:1.6}
.app-rpt .info{font-size:12px;color:var(--soft)}
/* 지표 카드(앱의 kpib) */
.app-rpt .kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:12px;margin:4px 0 18px}
.app-rpt .kpi{display:flex;flex-direction:column;align-items:flex-start;text-align:left;gap:2px;background:#fff;border:1px solid var(--line);border-top:1px solid var(--line);border-radius:12px;padding:14px 16px;box-shadow:var(--sh1);transition:box-shadow .18s,transform .18s}
.app-rpt .kpi:hover{transform:translateY(-1px);box-shadow:var(--sh2)}
.app-rpt .kpi .l{order:-1;font-size:12px;font-weight:700;color:#5f6b7a;margin:0 0 2px;line-height:1.45}
.app-rpt .kpi .n{font-size:28px;font-weight:700;letter-spacing:-1px;line-height:1.25;color:var(--navy);font-variant-numeric:tabular-nums}
.app-rpt .kpi .u{font-size:12px;font-weight:700;color:var(--soft);margin-left:5px;letter-spacing:0}
.app-rpt .kpi .s{font-size:12px;color:var(--soft);margin:0}
.app-rpt .kpi.t .n{color:#0b5e46}.app-rpt .kpi.a .n{color:#79471c}.app-rpt .kpi.r .n{color:#a33820}
/* 그래프 카드 · 안내 상자 */
.app-rpt .chartbox,.app-rpt .bvapp .chartcard,.app-rpt .chartcard{min-width:0;max-width:100%;overflow-x:auto}
.app-rpt .chartscroll{overflow-x:auto;overflow-y:hidden;max-width:100%}
.app-rpt .chartscroll>svg.wide{min-width:760px}
.app-rpt .chartscroll::-webkit-scrollbar{height:10px}.app-rpt .chartscroll::-webkit-scrollbar-thumb{background:#cfd8e3;border-radius:6px}
.app-rpt .chartbox,.app-rpt .bvapp .chartcard{border:1px solid var(--line);border-radius:12px;padding:14px 16px;background:#fff;margin:0 0 16px;box-shadow:none}
.app-rpt .chartbox:hover{box-shadow:none}
.app-rpt .bvapp .ch h3{font-size:15px;color:var(--ink)}
.app-rpt .note{border:1px solid #a7e0cb;border-left-width:1px;background:var(--teal-bg);border-radius:10px;padding:12px 16px;margin:12px 0;font-size:13px;line-height:1.75;color:#37474f}
.app-rpt .note .t{display:block;font-size:12px;font-weight:700;letter-spacing:.3px;margin-bottom:4px;color:#0b5e46}
.app-rpt .note.navy{background:#eceff1;border-color:#cfd8dc}.app-rpt .note.navy .t{color:var(--blue)}
.app-rpt .note.amber{background:#fff4e7;border-color:#e0a526;color:#79471c}.app-rpt .note.amber .t{color:#79471c}
.app-rpt .note.rust{background:#fff4e7;border-color:#e0a526;color:#79471c}.app-rpt .note.rust .t{color:#a33820}
.app-rpt .note.slate{background:var(--band);border-color:var(--line)}.app-rpt .note.slate .t{color:var(--slate)}
.app-rpt aside{background:#fff;border:1px solid var(--line);border-radius:12px;padding:16px 18px;margin:18px 0 0;box-shadow:var(--sh1)}
.app-rpt aside h2{font-size:15px;margin:0 0 6px}
.app-rpt aside li{font-size:13px;color:var(--soft)}
.app-rpt .foot{margin-top:18px;padding-top:12px;border-top:1px solid var(--line);font-size:12px;color:var(--soft)}
/* 표(앱과 같은 머리 · 줄) */
.app-rpt table{border-collapse:separate;border-spacing:0;width:100%;font-size:13px;margin:8px 0;border:1px solid var(--line);border-radius:8px;overflow:hidden}
.app-rpt th,.app-rpt td{border:0;border-bottom:1px solid #e6ebf0;border-right:1px solid #eef2f4;padding:8px 11px;vertical-align:top;line-height:1.55}
.app-rpt th:last-child,.app-rpt td:last-child{border-right:0}
.app-rpt tbody tr:last-child td,.app-rpt tbody tr:last-child th{border-bottom:0}
.app-rpt thead th{background:#eef2f4;color:#425872;font-weight:700;font-size:12px;position:sticky;top:0;z-index:1;white-space:nowrap;overflow-wrap:normal}
.app-rpt td{overflow-wrap:normal}
.app-rpt .modal .tscroll td{white-space:nowrap}
.app-rpt .lots td{min-width:0}
.app-rpt tbody tr:nth-child(even) td{background:#f7f9fb}
.app-rpt tbody tr:hover td{background:#eafaf3}
.app-rpt table.sortable th:hover{filter:none;background:#e6ebf0}
.app-rpt tr.total td{background:#f7f9fb!important;font-weight:700}
.app-rpt tr.grouphead td{background:var(--band)!important;color:var(--ink);font-weight:700}
.app-rpt .tscroll{border-radius:8px}
.app-rpt .tscroll>table,.app-rpt .scroll>table{margin:0}
.app-rpt table.map{border-radius:0;border:1px solid var(--line);font-size:12px;width:auto}
.app-rpt table.map th,.app-rpt table.map td{padding:3px 8px;border-bottom:1px solid #eef2f4;border-right:1px solid #eef2f4;white-space:nowrap;vertical-align:middle}
.app-rpt table.map thead th{background:#eef2f4;color:#425872;text-align:center;font-size:11px;line-height:1.3}
.app-rpt table.map tbody tr:nth-child(even) td{background:transparent}
.app-rpt .c-p{background:#eafaf3!important;color:#0b5e46}.app-rpt .c-e{background:#fdecea!important;color:#a33820;font-weight:700}
.app-rpt .c-c{background:#fff4e7!important;color:#79471c}.app-rpt .c-s{background:#eef2f4!important;color:#425872;font-weight:700}
.app-rpt .c-pick{box-shadow:inset 0 0 0 2px var(--blue)}
/* 단추 · 칩 · 입력(앱과 같은 모양) */
.app-rpt button{font-family:inherit}
.app-rpt .periodnav{display:inline-flex;gap:0;border:1px solid var(--line);border-radius:8px;overflow:hidden;background:#fff}
.app-rpt .periodnav button{border:0;border-radius:0;background:#fff;color:var(--navy);padding:6px 14px;font-size:13px;font-weight:700}
.app-rpt .periodnav button+button{border-left:1px solid var(--line)}
.app-rpt .periodnav button.on{background:var(--navy);color:#fff}
.app-rpt .bvapp .seg button.on,.app-rpt .bvapp .mtabs button.on{background:var(--navy);border-color:var(--navy);color:#fff}
.app-rpt .bvapp .pilltabs{display:inline-flex;gap:4px;background:#e6ebf0;border-radius:999px;padding:4px;margin:4px 0 14px}
.app-rpt .bvapp .pilltabs button{border:0;border-radius:999px;background:transparent;color:#5f6b7a;padding:8px 18px}
.app-rpt .bvapp .pilltabs button.on{background:#fff;color:var(--navy);box-shadow:var(--sh1)}
.app-rpt .bvapp .lgd button{border-radius:8px}
.app-rpt .bvapp .st,.app-rpt .pill{display:inline-block;font-size:11px;font-weight:700;padding:2px 9px;border-radius:999px;white-space:nowrap}
.app-rpt .bvapp .st.done,.app-rpt .pill.ok{background:#d6f2e6;color:#0b5e46}
.app-rpt .bvapp .st.re,.app-rpt .pill.rec{background:#fff4e7;color:#79471c}
.app-rpt .bvapp .st.open,.app-rpt .pill.bad{background:#fdecea;color:#a33820}
.app-rpt .pill.mv{background:#e6ebf0;color:#455a64}.app-rpt .pill.dup{background:#eef2f4;color:#5f6b7a}
.app-rpt .bvapp .chip,.app-rpt .jf-chip{border-color:var(--line)}
.app-rpt .jobfilter{background:var(--band);border-color:var(--line);border-radius:10px}
.app-rpt .jf-chip.on{background:#eafaf3;border-color:var(--lime)}.app-rpt .jf-chip.on i{background:var(--acc2);border-color:var(--acc2)}
.app-rpt input[type=search],.app-rpt select{border:1px solid #cfd8e3;border-radius:6px;padding:7px 10px;font:inherit;font-size:13px;color:var(--navy);background:#fff}
.app-rpt .lotlink,.app-rpt td .lotlink{color:var(--blue);border-bottom-color:var(--blue)}
/* 창 기본(PAGE_CSS 가 없는 결과 파일에서도) */
.app-rpt .ovl{position:fixed;inset:0;display:none;align-items:flex-start;justify-content:center;padding:40px 16px;z-index:50}
.app-rpt .ovl.on{display:flex}
.app-rpt .modal{background:#fff;max-width:760px;width:100%;max-height:86vh;overflow:auto}
.app-rpt .modal .mhead{position:sticky;top:0;z-index:2;display:flex;align-items:center;gap:10px}
.app-rpt .modal .mhead h3{flex:1;margin:0}.app-rpt .modal .mhead .x{cursor:pointer;line-height:1}
.app-rpt th{text-align:left}.app-rpt .tscroll{overflow-x:auto}
/* 창(앱의 edit-dialog · Lot 창) */
.app-rpt .ovl{background:#1f293766;backdrop-filter:blur(3px)}
.app-rpt .modal{border-radius:16px;border:1px solid var(--line);box-shadow:var(--sh2)}
.app-rpt .modal .mhead{background:var(--band);color:var(--ink);border-bottom:1px solid var(--line);border-radius:16px 16px 0 0;padding:16px 22px}
.app-rpt .modal .mhead h3{font-size:18px;font-weight:700;color:var(--ink)}
.app-rpt .modal .mhead .x{color:var(--soft);opacity:1;border:1px solid var(--line);background:#fff;border-radius:8px;width:34px;height:34px;font-size:20px}
.app-rpt .modal .mbody{padding:18px 22px}
.app-rpt .modal .mbody .job{background:#eef2f4;color:var(--blue)}
/* Lot 추적 */
.app-rpt .qbtn{border:1px solid var(--line);color:var(--navy);background:#fff;border-radius:8px;padding:8px 14px;font-weight:700;font-size:13px}
.app-rpt .qbtn:hover,.app-rpt .qbtn[aria-expanded=true]{background:#eef2f4;color:var(--navy)}
.app-rpt .crit{background:#fff;border:1px solid var(--line);border-radius:12px;box-shadow:var(--sh1);margin:0 0 14px}
.app-rpt .crit dt{color:var(--navy)}
.app-rpt .filters{background:#fff;border:1px solid var(--line);border-radius:10px;padding:10px 12px}
.app-rpt .lots tbody tr:hover td{background:#eafaf3}
.app-rpt .bunch{border-radius:10px}.app-rpt .bunch>.bh{background:var(--band)}
.app-rpt .att .n{color:var(--blue)}
.app-rpt .att .rawbtn{margin-left:auto;font-size:12px;font-weight:700;color:var(--navy);background:#fff;border:1px solid var(--line);border-radius:6px;padding:2px 10px;cursor:pointer}
.app-rpt .att .rawbtn:hover{background:#eef2f4;border-color:#cfd8e3}
.app-rpt .v-ok{color:#0b5e46}.app-rpt .v-re{color:#79471c}.app-rpt .v-dup{color:var(--blue)}.app-rpt .v-open{color:#a33820}
/* Batch Report 원문 창 */
.app-rpt #rawovl{z-index:70}
.app-rpt .rawwin{max-width:1180px}
.app-rpt .rawwin .step{font-size:11px;font-weight:700;letter-spacing:.4px;color:#607d8b;display:block;margin-bottom:2px}
.app-rpt .rawfile{margin:0 0 4px;font-family:Consolas,monospace;font-size:12px;color:#425872;overflow-wrap:anywhere}
.app-rpt .rawgrid{display:grid;grid-template-columns:minmax(0,330px) minmax(0,1fr);gap:16px;margin-top:10px}
.app-rpt .rawgrid>div{max-height:62vh;overflow:auto;border:1px solid var(--line);border-radius:7px}
.app-rpt .rawgrid table{margin:0;border:0;border-radius:0}
.app-rpt .rawmeta th{background:#eef2f4;color:#425872;white-space:nowrap;width:130px;position:static}
.app-rpt .rawnote{font-size:12px;color:var(--soft);margin:8px 2px 0}
/* WPH 통합 */
.app-rpt.wph .cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:12px;margin:4px 0 18px}
.app-rpt.wph .card{background:#fff;border:1px solid var(--line);border-radius:12px;padding:14px 16px;box-shadow:var(--sh1)}
.app-rpt.wph .card .k{font-size:12px;font-weight:700;color:#5f6b7a}
.app-rpt.wph .card .v{font-size:28px;font-weight:700;letter-spacing:-1px;color:var(--navy);margin-top:2px;font-variant-numeric:tabular-nums}
.app-rpt.wph .card .u{font-size:12px;color:var(--soft);font-weight:700;margin-left:5px;letter-spacing:0}
.app-rpt.wph section{background:#fff;border:1px solid var(--line);border-radius:12px;padding:20px 23px;margin-bottom:18px;box-shadow:var(--sh1)}
.app-rpt.wph section>h2{font-size:16px;margin:0 0 12px;display:flex;align-items:center;gap:8px}
.app-rpt.wph .tag{font-size:11px;font-weight:700;border-radius:999px;padding:2px 9px;background:#e6ebf0;color:#455a64}
.app-rpt.wph .tag.e{background:#fdecea;color:#a33820}.app-rpt.wph .tag.w{background:#fff4e7;color:#79471c}
.app-rpt.wph th,.app-rpt.wph td{text-align:right;white-space:nowrap}
.app-rpt.wph th:first-child,.app-rpt.wph td:first-child,.app-rpt.wph th.l,.app-rpt.wph td.l{text-align:left}
.app-rpt.wph tfoot td{font-weight:700;background:#f7f9fb}
.app-rpt.wph .note{background:transparent;border:0;padding:0;margin:10px 0 0;font-size:12px;color:var(--soft)}
.app-rpt.wph .scroll{overflow-x:auto;border-radius:8px}
.app-rpt.wph footer{display:none}
@media(max-width:760px){.app-rpt .topbar{padding:16px 18px}.app-rpt .environment{display:none}
.app-rpt .apphead,.app-rpt .pad,.app-rpt .wrap{padding-left:16px;padding-right:16px}
.app-rpt .page-heading{flex-direction:column}.app-rpt .page-heading h1{font-size:24px}.app-rpt .badges{justify-content:flex-start}
.app-rpt .mbtn{padding:10px 14px;font-size:14px}.app-rpt section.metric,.app-rpt .panel{padding:16px}
.app-rpt .rawgrid{grid-template-columns:1fr}.app-rpt .appfoot{flex-direction:column;padding:14px 16px}}
@media print{.app-rpt .topbar,.app-rpt .metricnav{display:none}.app-rpt section.metric{box-shadow:none}}
/* ===== 새 디자인(DESIGN.md 2026-11-24 소유자 결정 — 앱 styles.css 와 같은 부품): 카드 그림자 없음 · 탭 밑줄만 · 표 가로 선만 · 안내 상자 선 없음 ===== */
.app-rpt .brand-icon{width:36px;height:36px;font-size:22px;box-shadow:none}.app-rpt .brand{font-size:18px}.app-rpt .brand small{color:#cfd8dc}.app-rpt .environment{color:#cfd8dc}
.app-rpt .eyebrow{font-size:11px;letter-spacing:.14em;font-weight:700;color:#047857}
.app-rpt .page-heading h1{font-size:28px;font-weight:700;letter-spacing:-.02em}.app-rpt .page-heading p.desc{font-size:14px}
.app-rpt .connection{display:inline-flex;align-items:center;gap:6px;background:#eef2f4;color:var(--soft);border-radius:999px;font-weight:700}
.app-rpt .connection.connected{background:#eafaf3;color:#0b5e46}.app-rpt .connection.connected::before{content:'';width:6px;height:6px;border-radius:50%;background:#10b981}
.app-rpt .connection.warn{background:#fff4e7;color:#79471c}
.app-rpt .stamp{background:#f7f9fb;border-radius:10px}
.app-rpt .metricnav{gap:4px}
.app-rpt .mbtn,.app-rpt .mbtn.help{border-radius:0;color:var(--soft);font-weight:700;background:transparent}
.app-rpt .mbtn:hover{background:transparent;color:var(--navy)}
.app-rpt .mbtn.on,.app-rpt .mbtn.help.on{background:transparent;color:var(--navy);border-bottom-color:#10b981}
.app-rpt section.metric,.app-rpt .panel,.app-rpt aside{border-radius:14px;box-shadow:none;padding:24px}
.app-rpt h2{font-size:20px;font-weight:700;letter-spacing:-.01em}
.app-rpt .kpi{border-radius:14px;box-shadow:none}.app-rpt .kpi:hover{transform:none;box-shadow:none;border-color:#cfd8e3}
.app-rpt .kpi .l{color:var(--soft);font-weight:700}.app-rpt .kpi .n{font-size:30px;font-weight:700;letter-spacing:-.02em}
.app-rpt .kpi.t .n{color:#0b5e46}.app-rpt .kpi.a .n{color:#79471c}.app-rpt .kpi.r .n{color:#a33820}
.app-rpt .chartbox,.app-rpt .bvapp .chartcard{border-radius:14px}
.app-rpt .note,.app-rpt .note.navy,.app-rpt .note.amber,.app-rpt .note.rust,.app-rpt .note.slate{border:0;border-radius:10px;color:var(--ink)}
.app-rpt .note{background:#eafaf3}.app-rpt .note.navy{background:#eceff1}.app-rpt .note.amber,.app-rpt .note.rust{background:#fff4e7}.app-rpt .note.slate{background:#f7f9fb}
.app-rpt .note.amber .t{color:#79471c}
.app-rpt table{border-radius:10px}
.app-rpt th,.app-rpt td{border-right:0;border-bottom:1px solid var(--line)}
.app-rpt thead th{background:#f7f9fb;color:#425872}
.app-rpt tbody tr:nth-child(even) td{background:transparent}.app-rpt tbody tr:hover td{background:#f7f9fb}
.app-rpt table.sortable th:hover{background:#eef2f4}
.app-rpt tr.total td{background:#eceff1!important}
.app-rpt table.map th,.app-rpt table.map td{border-right:1px solid var(--line)}.app-rpt table.map thead th{background:#f7f9fb}
.app-rpt .periodnav{border:0;background:#e6ebf0;border-radius:10px;padding:3px;gap:2px}
.app-rpt .periodnav button{border-radius:8px;background:transparent;color:var(--soft)}.app-rpt .periodnav button+button{border-left:0}
.app-rpt .periodnav button.on{background:#fff;color:var(--navy);box-shadow:var(--sh1)}
.app-rpt .bvapp .seg{border:0;background:#e6ebf0;border-radius:10px;padding:3px;gap:2px}.app-rpt .bvapp .seg button{border:0;border-radius:8px;background:transparent;color:var(--soft)}.app-rpt .bvapp .seg button+button{border-left:0}
.app-rpt .bvapp .seg button.on,.app-rpt .bvapp .mtabs button.on{background:#fff;border-color:transparent;color:var(--navy);box-shadow:var(--sh1)}
.app-rpt .bvapp .pilltabs{background:#e6ebf0;border-radius:10px;padding:3px}
.app-rpt .bvapp .pilltabs button{border-radius:8px;color:var(--soft)}
.app-rpt .bvapp .st,.app-rpt .pill{font-size:12px;font-weight:700;border-radius:6px}
.app-rpt .bvapp .st.done,.app-rpt .pill.ok{background:#eafaf3;color:#0b5e46}
.app-rpt .bvapp .st.re,.app-rpt .pill.rec{background:#fff4e7;color:#79471c}
.app-rpt .bvapp .st.open,.app-rpt .pill.bad{background:#fdecea;color:#a33820}
.app-rpt .pill.mv{background:#eceff1;color:#455a64}.app-rpt .pill.dup{background:#eef2f4;color:#5f6b7a}
.app-rpt .jf-chip.on{background:var(--navy);border-color:var(--navy);color:#fff}
.app-rpt input[type=search],.app-rpt select{border-color:#cfd8e3;border-radius:10px;background:#f7f9fb;min-height:36px}
.app-rpt input[type=search]:focus,.app-rpt select:focus{background:#fff;border-color:#0d9668;box-shadow:0 0 0 .5px #0d9668;outline:none}
.app-rpt :focus-visible{outline:2px solid #0d9668;outline-offset:2px}
.app-rpt .ovl .box,.app-rpt .modal .box,.app-rpt dialog{border-radius:20px;box-shadow:var(--sh3);border:0}
.app-rpt small{font-size:max(11px,.8333em)}.app-rpt input::placeholder{color:#94a3b8}   /* 글자 단계 최소 = 11px(앱과 같음) */
"""


def page_top(*, title, sub, eyebrow, desc='', badges=(), stamp=(), scope=''):
    """앱과 같은 상단 바 + 제목 영역. badges: [(글자, 'connected'|'warn'|'')], stamp: [(이름, 값)]."""
    badge_html = ''.join(f'<span class="connection {c}">{_esc(t)}</span>' for t, c in badges)
    stamp_html = ''.join(f'<span><b>{_esc(k)}</b>{_esc(v)}</span>' for k, v in stamp)
    scope_html = (f'<details class="scope"><summary>조사 범위 보기</summary><p>{_esc(scope)}</p></details>' if scope else '')
    return (f'<header class="topbar"><span class="brand"><span class="brand-icon">A</span><span><b>AOI Manager</b>'
            f'<small>{_esc(sub)}</small></span></span><div class="environment"><span>●</span>오프라인 결과 파일 · 원본 Batch Report 읽기 전용</div></header>'
            f'<div class="apphead"><div class="page-heading"><div><p class="eyebrow">{_esc(eyebrow)}</p><h1>{_esc(title)}</h1>'
            + (f'<p class="desc">{_esc(desc)}</p>' if desc else '') + f'</div><div class="badges">{badge_html}</div></div>'
            + (f'<div class="stamp">{stamp_html}</div>' if stamp_html else '') + scope_html + '</div>')


def page_foot(left, right=''):
    return f'<footer class="appfoot"><span>{_esc(left)}</span><span>{_esc(right)}</span></footer>'


# ---------------------------------------------------------------- Batch Report 원문 창
def raw_blob(view):
    """조사의 Batch Report 원문 표 전부 → gzip + base64 글자(g 순서). [파일, 호기, Batch Info [[k, v]], 머리, 행].

    한 장씩 JSON 으로 바꿔 바로 압축한다(이슈 #15): 18대처럼 원문이 많을 때 전체 목록 · 전체 JSON 글자를
    메모리에 한꺼번에 두지 않는다. 결과는 표준 gzip(브라우저 DecompressionStream 으로 풂)."""
    comp = zlib.compressobj(6, zlib.DEFLATED, 31)        # wbits 31 = gzip 머리(mtime 0)
    chunks = [comp.compress(b'[')]
    for g in range(len(view.records)):
        r = view.raw(g)
        item = json.dumps([r['f'], r['m'], r['meta'], r['h'], r['rows']], ensure_ascii=False, separators=(',', ':'))
        chunks.append(comp.compress((',' if g else '').encode('ascii') + item.encode('utf-8')))
    chunks.append(comp.compress(b']'))
    chunks.append(comp.flush())
    return base64.b64encode(b''.join(chunks)).decode('ascii')


RAW_HTML = """<div class="ovl" id="rawovl" role="dialog" aria-modal="true" aria-labelledby="rawt"><div class="modal rawwin">
<div class="mhead"><h3 id="rawt"><span class="step">Batch Report 원문 창</span>Batch Report 원문 — 스캔 1번(Batch Report 1장)의 표 그대로</h3><button class="x" id="rawx" aria-label="닫기">×</button></div>
<div class="mbody"><p class="rawfile" id="rawf"></p><p class="sub" id="raws"></p>
<div class="rawgrid"><div><table class="rawmeta"><tbody id="rawm"></tbody></table></div><div><table class="map"><thead id="rawh"></thead><tbody id="rawb"></tbody></table></div></div>
<p class="rawnote">이 결과 파일 안에 담아 둔 원문 표입니다(장비 Reports 폴더의 Batch Report 와 같은 값). 다른 컴퓨터에서도 열립니다.</p></div></div></div>"""

RAW_JS = r"""
(function(){
var el=document.getElementById('rawgz'),RAW=null,ovl=document.getElementById('rawovl');if(!el||!ovl)return;
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function load(){if(RAW)return Promise.resolve(RAW);
  if(typeof DecompressionStream==='undefined')return Promise.reject(new Error('이 브라우저는 원문 풀기를 지원하지 않습니다. Edge 또는 Chrome 으로 여세요.'));
  var b=atob(el.textContent.trim()),u=new Uint8Array(b.length);for(var i=0;i<b.length;i++)u[i]=b.charCodeAt(i);
  return new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).text().then(function(t){RAW=JSON.parse(t);return RAW;});}
function show(g){document.getElementById('rawf').textContent='원문을 여는 중…';document.getElementById('raws').textContent='';
  document.getElementById('rawm').innerHTML='';document.getElementById('rawh').innerHTML='';document.getElementById('rawb').innerHTML='';ovl.classList.add('on');
  load().then(function(R){var r=R[g];if(!r){document.getElementById('rawf').textContent='Batch Report 를 찾지 못했습니다.';return;}
    var h=r[3],si=h.findIndex(function(x){return String(x).toLowerCase().replace(/[^a-z0-9]/g,'')==='passfail';});
    document.getElementById('rawf').textContent=r[0];document.getElementById('raws').textContent=r[1]+' · 원문 그대로(이 결과 파일에 담아 둔 표). 장비 원본은 수정하지 않습니다.';
    document.getElementById('rawm').innerHTML=r[2].map(function(kv){return '<tr><th>'+esc(kv[0])+'</th><td>'+esc(kv[1])+'</td></tr>';}).join('');
    document.getElementById('rawh').innerHTML='<tr><th>#</th>'+h.map(function(x){return '<th>'+esc(x)+'</th>';}).join('')+'</tr>';
    document.getElementById('rawb').innerHTML=r[4].map(function(w,k){var ok=/^pass[.!]?$/i.test(String(w[si]||'').trim());
      return '<tr><th>'+(k+1)+'</th>'+w.map(function(x,j){return '<td'+(j===si?' class="'+(ok?'c-p':'c-e')+'"':'')+'>'+esc(x)+'</td>';}).join('')+'</tr>';}).join('');
  }).catch(function(e){document.getElementById('rawf').textContent=e.message;});}
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-raw]');if(b){e.preventDefault();e.stopPropagation();show(+b.getAttribute('data-raw'));}},true);
document.getElementById('rawx').onclick=function(){ovl.classList.remove('on');};
ovl.addEventListener('click',function(e){if(e.target===ovl)ovl.classList.remove('on');});
document.addEventListener('keydown',function(e){if(e.key==='Escape'&&ovl.classList.contains('on')){ovl.classList.remove('on');e.stopImmediatePropagation();}},true);
window.__showRaw=show;
})();
"""


def raw_parts(view):
    """(창 HTML, 데이터 script, 스크립트) — view 가 없으면 빈 글자(원문 창 없음)."""
    if view is None:
        return '', '', ''
    return RAW_HTML, f'<script type="application/octet-stream" id="rawgz">{raw_blob(view)}</script>', f'<script>{RAW_JS}</script>'
