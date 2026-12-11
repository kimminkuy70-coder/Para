# 자동 보정, 수동 보정, 관통 판정 확인 정리 HTML: tools/waferstack_cases.mjs 가 만든 폴더(*.jpg 시안 화면 + data.json 매칭 차이) → docs/design/WaferStack_자동보정안됨_정리.html
# python3 tools/waferstack_cases.py 폴더
import json, base64, math, pathlib, html, itertools, sys
CID = itertools.count()
C = pathlib.Path(sys.argv[1])
OUT = pathlib.Path(__file__).resolve().parent.parent / 'docs/design/WaferStack_자동보정안됨_정리.html'
D = json.load(open(C / 'data.json'))
L1 = {q['i']: q for q in D['lot1']}; L2 = {q['i']: q for q in D['lot2']}
L1d = {q['i']: q for q in D['lot1done']}; L2d = {q['i']: q for q in D['lot2done']}

def jpg_size(b):
    i = 2
    while i < len(b):
        m, ln = b[i+1], int.from_bytes(b[i+2:i+4], 'big')
        if m in (0xC0, 0xC1, 0xC2): return int.from_bytes(b[i+7:i+9], 'big'), int.from_bytes(b[i+5:i+7], 'big')
        i += 2 + ln
    raise ValueError
def img(name, cap, w=None):
    b = (C / f'{name}.jpg').read_bytes(); W, H = jpg_size(b); cw = round(W / 1.5)
    return (f'<figure class="shot"><img src="data:image/jpeg;base64,{base64.b64encode(b).decode()}" width="{cw}" height="{round(H/1.5)}" '
            f'style="width:{w or cw}px" alt="{html.escape(cap)}" loading="lazy"><figcaption>{cap}</figcaption></figure>')

def dist(a, b): return math.hypot(a[0]-b[0], a[1]-b[1])
def mm(v): return f'{math.hypot(*v)/1000:.1f} mm' if math.hypot(*v) >= 1000 else f'{round(math.hypot(*v))} µm'
def scatter(q, title, c=None, corr=None, G=None, half=400, note='', center=(0, 0)):
    """같은 Die 위아래 결함 매칭의 차이(위 − 아래, µm). 십자 = 기본 값(차이 0). c = 보정 초점, G = Die 전체에서 찾은 보정 초점(기본 값 밖 후보 범위)"""
    pts = q['pts']; cx, cy = center; R = half
    S, P = 380, 24; k = (S/2 - 8) / R
    X = lambda x: P + S/2 + (x - cx)*k; Y = lambda y: P + S/2 - (y - cy)*k
    cid = 'k%d' % next(CID)
    o = [f'<svg viewBox="0 0 {S+2*P} {S+2*P+18}" role="img" aria-label="{html.escape(title)}"><clipPath id="{cid}"><rect x="{P}" y="{P}" width="{S}" height="{S}" rx="8"/></clipPath>',
         f'<rect x="{P}" y="{P}" width="{S}" height="{S}" rx="8" fill="var(--soft)" stroke="var(--line)"/>',
         f'<g clip-path="url(#{cid})">',
         f'<line x1="{X(0)}" y1="{P}" x2="{X(0)}" y2="{P+S}" stroke="var(--line)"/><line x1="{P}" y1="{Y(0)}" x2="{P+S}" y2="{Y(0)}" stroke="var(--line)"/>',
         f'<circle cx="{X(0)}" cy="{Y(0)}" r="{300*k}" fill="none" stroke="var(--mut)" stroke-dasharray="5 4"/>']
    if G: o.append(f'<circle cx="{X(G[0])}" cy="{Y(G[1])}" r="{300*k}" fill="color-mix(in srgb,var(--fix) 6%,transparent)" stroke="var(--fix)" stroke-dasharray="5 4"/>')
    for dx, dy, same, w in sorted(pts, key=lambda p: p[2]):
        if abs(dx-cx) > R or abs(dy-cy) > R: continue
        o.append(f'<circle cx="{X(dx):.1f}" cy="{Y(dy):.1f}" r="{3.4 if same else 2.6}" fill="{"var(--scan)" if same else "var(--dot)"}"/>')
    if c:
        o.append(f'<circle cx="{X(c[0])}" cy="{Y(c[1])}" r="{max(25*k,3)}" fill="none" stroke="var(--rev)" stroke-width="2"/>')
        o.append(f'<circle cx="{X(c[0])}" cy="{Y(c[1])}" r="{max(50*k,5)}" fill="none" stroke="var(--rev)" stroke-dasharray="3 3"/>')
    if corr:
        o.append(f'<circle cx="{X(corr[0])}" cy="{Y(corr[1])}" r="{50*k}" fill="none" stroke="var(--navy)" stroke-width="2"/>')
        o.append(f'<circle cx="{X(corr[0])}" cy="{Y(corr[1])}" r="{150*k}" fill="none" stroke="var(--jc)" stroke-dasharray="6 4"/>')
    o.append(f'<path d="M{X(0)-6} {Y(0)}h12M{X(0)} {Y(0)-6}v12" stroke="var(--ink)" stroke-width="2"/>')
    o.append(f'<text x="{X(0)+8}" y="{Y(0)-8}" font-size="12">기본 값</text>')
    o.append('</g>')
    o.append(f'<text x="{P}" y="{P-8}" font-size="12.5" font-weight="700">{html.escape(title)}</text>')
    o.append(f'<text x="{P}" y="{P+S+16}" font-size="11.5" fill="var(--mut)">그림 넓이 = {round(2*R):,} µm. {note}</text>')
    o.append('</svg>')
    return ''.join(o)

def fig(svgs, cap): return f'<figure class="fig"><div class="figs">{"".join(svgs)}</div><figcaption>{cap}</figcaption></figure>'
LEG = ('점 하나 = 같은 Wafer, 같은 Die 의 아래 결함 하나와 위 결함 하나(매칭), 자리 = 차이(위 − 아래, 기본 값으로 바꾼 좌표). '
       '<b class="g">초록 점</b> = 같은 결함 매칭(가짜 자료의 정답), <b class="gr">회색 점</b> = 같은 결함이 아닌 매칭(다른 결함이 같은 Die 에 있었을 뿐), '
       '<b>회색 점선 원</b> = 기본 값에서 300 µm(사진 매칭 후보 범위), <b class="f">빨강 점선 원</b> = Die 전체에서 찾은 보정 초점에서 300 µm(기본 값 밖 후보), '
       '<b class="v">보라 원</b> = 보정 초점(실선 25 µm, 점선 50 µm), <b class="n">남색 원</b> = 보정 뒤 관통 판정 범위 50 µm, <b class="a">주황 점선 원</b> = 판정 경계 150 µm')

def near(q, ctr, r): return sum(1 for p in q['pts'] if p[2] and dist(p, ctr) <= r)
q0 = L1[2]; g0 = sum(p[2] for p in q0['pts'])
base_in, corr_in = near(q0, (0, 0), 50), near(q0, q0['corr'], 50)
GA, GB = L1[4]['G']['c'], L1[5]['G']['c']; MID = ((GA[0]+GB[0])/2, (GA[1]+GB[1])/2)
N1 = L1[3]['G']; FAR2 = L2[1]['G']; FAR1 = L1[4]['G']

LOT1, LOT2 = 'WaferStack_최종시안.html?lot=1&amp;folders=all', 'WaferStack_최종시안.html?lot=2&amp;folders=all'
def go(lot, what): return f'<p class="go">직접 보기: <a href="{LOT1 if lot==1 else LOT2}" target="_blank">최종 시안 Lot {lot}</a> → [Wafer Stack 열기] → {what}</p>'

css = r'''
@font-face{font-family:Pretendard;src:url(../../frontend/public/fonts/PretendardVariable.woff2) format("woff2-variations"),url(../../frontend/public/fonts/PretendardVariable.woff2) format("woff2");font-weight:45 920;font-display:swap}
:root{color-scheme:light dark;--bg:light-dark(#ffffff,#10141c);--ink:light-dark(#141a26,#e6eaf2);--mut:light-dark(#5b6476,#9aa3b5);--line:light-dark(#d7dce5,#2b3240);--navy:light-dark(#1e3a6e,#8fb0ec);--scan:light-dark(#0f8a6a,#4fd1a8);--rev:light-dark(#7a3fb0,#c69af0);--fix:light-dark(#c2410c,#ff8a65);--jc:light-dark(#c2771f,#f2b15a);--slate:light-dark(#475569,#a7b3c6);--soft:light-dark(#f4f6fa,#171c27);--dot:light-dark(#9aa3b5,#5b6476)}
*{box-sizing:border-box;min-width:0}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.6 Pretendard,"Malgun Gothic",system-ui,sans-serif}
.band{padding:clamp(24px,4vw,52px) max(4vw,16px);max-width:1320px;margin:0 auto}
h1{font-size:clamp(23px,3vw,31px);line-height:1.3;margin:0 0 10px;font-weight:800;word-break:keep-all}
h2{font-size:22px;margin:56px 0 12px;word-break:keep-all;padding-top:12px;border-top:1px solid var(--line)}
h3{font-size:18px;margin:34px 0 6px;word-break:keep-all}
p,li,td,th{word-break:keep-all}p{max-width:90ch}.mut{color:var(--mut);font-size:14px}
a{color:var(--navy)}code{font-size:13px;background:var(--soft);padding:1px 5px;border-radius:4px}
table{border-collapse:collapse;width:100%;font-size:14.5px}th,td{border-bottom:1px solid var(--line);padding:9px 10px;text-align:left;vertical-align:top}
th{background:var(--soft);font-weight:600;white-space:nowrap}.tscroll{overflow-x:auto}
td.g{font-weight:700;white-space:nowrap}
.toc{display:flex;flex-wrap:wrap;gap:6px 14px;font-size:14px;margin:14px 0 0;padding:0;list-style:none}
.st{display:inline-block;padding:1px 9px;border-radius:999px;font-size:13px;font-weight:700;white-space:nowrap;border:1px solid}
.st.fix{color:var(--fix);border-color:var(--fix);background:color-mix(in srgb,var(--fix) 8%,var(--bg))}
.st.jc{color:var(--jc);border-color:var(--jc);background:color-mix(in srgb,var(--jc) 10%,var(--bg))}
.st.auto{color:var(--scan);border-color:var(--scan);background:color-mix(in srgb,var(--scan) 8%,var(--bg))}
.st.conf{color:var(--slate);border-color:var(--slate);background:var(--soft)}
.st.one{color:var(--slate);border:1px dashed var(--slate);background:var(--soft)}
.st.none{color:var(--mut);border-color:var(--line)}.st.map{color:var(--mut);border-color:var(--mut);border-style:dashed}
.grp{margin-top:56px;padding:4px 0 0 16px;border-left:6px solid var(--c)}.grp h2{border-top:0;margin-top:0}
.grp.g1{--c:var(--scan)}.grp.g2{--c:var(--fix)}.grp.g3{--c:var(--jc)}.grp.g4{--c:var(--mut)}
.case{border:1px solid var(--line);border-left:5px solid var(--c,var(--fix));border-radius:12px;padding:6px 22px 18px;margin:18px 0}
.case.ok{--c:var(--scan)}.case.jc{--c:var(--jc)}.case.gr{--c:var(--mut)}
.case h3{margin-top:14px}
.why{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,430px);gap:22px;align-items:start}
.why.two{grid-template-columns:1fr}.why.two ul{max-width:110ch}
@media (max-width:900px){.why,.why.two{grid-template-columns:1fr}}
.why ul{margin:6px 0;padding-left:20px}.why li{margin:5px 0}
.shots{display:flex;flex-wrap:wrap;gap:14px;align-items:flex-start;margin-top:10px}
.shot{margin:0;max-width:100%}.shot img{display:block;max-width:100%;height:auto;border:1px solid var(--line);border-radius:8px}
.shot figcaption,.fig figcaption{font-size:13px;color:var(--mut);margin-top:5px;max-width:80ch}
.fig{margin:12px 0}.figs{display:flex;flex-wrap:wrap;gap:12px}.figs svg{width:min(100%,430px);height:auto;color:var(--ink);font-family:inherit}
.fig b.g{color:var(--scan)}.fig b.gr{color:var(--mut)}.fig b.v{color:var(--rev)}.fig b.n{color:var(--navy)}.fig b.a{color:var(--jc)}.fig b.f{color:var(--fix)}
svg text{fill:currentColor;paint-order:stroke;stroke:var(--soft);stroke-width:3px;stroke-linejoin:round}
.say{background:var(--soft);border-radius:5px;padding:1px 6px;font-size:14px}
.go{font-size:14px;color:var(--mut);margin:10px 0 0}
.ans{border-left:4px solid var(--navy);background:var(--soft);border-radius:6px;padding:10px 16px;margin:12px 0;max-width:96ch}.ans p{margin:6px 0}
.fb{border:1.5px solid var(--fix);border-radius:10px;padding:10px 18px;background:color-mix(in srgb,var(--fix) 5%,var(--bg))}.fb li{margin:6px 0}
.tree svg{width:100%;min-width:900px;height:auto;color:var(--ink)}.tree{overflow-x:auto}
'''

def box(x, y, w, h, t, cls='', sub=''):
    col = {'fix': 'var(--fix)', 'jc': 'var(--jc)', 'auto': 'var(--scan)', 'conf': 'var(--slate)', 'none': 'var(--mut)', 'q': 'var(--navy)'}.get(cls, 'var(--line)')
    lines = t.split('\n'); ty = y + h/2 - (len(lines)-1)*8 + 5 - (7 if sub else 0)
    s = f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="9" fill="color-mix(in srgb,{col} 9%,var(--bg))" stroke="{col}" stroke-width="1.6"/>'
    for i, l in enumerate(lines): s += f'<text x="{x+w/2}" y="{ty+i*16}" text-anchor="middle" font-size="13.5" font-weight="{700 if cls else 500}">{html.escape(l)}</text>'
    if sub: s += f'<text x="{x+w/2}" y="{ty+len(lines)*16}" text-anchor="middle" font-size="12" fill="var(--mut)">{html.escape(sub)}</text>'
    return s
def arr(x1, y1, x2, y2, t='', dx=6, dy=-6):
    s = f'<path d="M{x1} {y1}L{x2} {y2}" stroke="var(--mut)" stroke-width="1.5" marker-end="url(#ah)" fill="none"/>'
    if t: s += f'<text x="{(x1+x2)/2+dx}" y="{(y1+y2)/2+dy}" font-size="12.5" fill="var(--mut)">{html.escape(t)}</text>'
    return s
def poly(pts, t='', tx=0, ty=0):
    s = f'<path d="M{" L".join(f"{x} {y}" for x, y in pts)}" stroke="var(--mut)" stroke-width="1.5" marker-end="url(#ah)" fill="none"/>'
    if t: s += f'<text x="{tx}" y="{ty}" font-size="12.5" fill="var(--mut)">{html.escape(t)}</text>'
    return s
tree = ('<svg viewBox="0 0 1180 560" role="img" aria-label="Layer 매칭 하나를 판정하는 차례"><defs><marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="var(--mut)"/></marker></defs>'
  + box(20, 20, 250, 52, '두 Layer 맵이 같은가', 'q') + arr(270, 46, 330, 46, '다름') + box(330, 22, 170, 48, '맵이 다름', 'none', '판정 안 함')
  + arr(145, 72, 145, 112, '같음', 8, 4) + box(20, 112, 250, 52, '같은 Die 에 위아래 결함\n매칭이 있나', 'q') + arr(270, 138, 330, 138, '없음') + box(330, 114, 170, 48, '관통 없음', 'none')
  + arr(145, 164, 145, 204, '있음', 8, 4) + box(20, 204, 250, 60, '기본 값 300 µm 안 보정 초점이\n3개 이상, Wafer 2장 이상', 'q')
  + arr(270, 234, 330, 234, '예') + box(330, 206, 170, 56, '자동 보정', 'auto', '묶음 1')
  + arr(500, 234, 590, 234) + box(590, 200, 190, 68, '결함마다 판정', 'q', '50 µm 안 = 관통')
  + arr(780, 234, 880, 234, '50 ~ 150 µm', -38, -8) + box(880, 200, 230, 68, '관통 판정 확인 필요', 'jc', '판정 경계 결함만, 묶음 3')
  + arr(145, 264, 145, 314, '아니오', 8, 4) + box(20, 314, 250, 56, '기본 값 300 µm 안\n매칭이 있나', 'q')
  + arr(270, 342, 330, 342, '있음') + box(330, 312, 190, 60, '수동 보정 필요', 'fix', '보정 못 함, 묶음 2')
  + arr(145, 370, 145, 420, '없음', 8, 4) + box(20, 420, 250, 56, 'Die 전체에서 매칭 2개 이상인\n보정 초점이 있나', 'q')
  + arr(270, 448, 330, 448, '있음') + box(330, 418, 190, 60, '수동 보정 필요', 'fix', '기본 값과 많이 다름, 추천')
  + arr(145, 476, 145, 504, '', 0, 0) + box(20, 504, 250, 44, '관통 없음', 'none', '') + '<text x="153" y="496" font-size="12.5" fill="var(--mut)">없음</text>'
  + poly([(520, 342), (600, 342), (600, 380)]) + poly([(520, 448), (600, 448), (600, 430)])
  + box(560, 380, 230, 50, '사람이 사진으로 매칭 2개 이상', 'conf')
  + poly([(685, 380), (685, 268)], '수동 보정 = 고른 매칭의 보정 값', 692, 330)
  + '</svg>')

body = f'''
<h1>Wafer Stack: 자동 보정, 수동 보정, 관통 판정 확인 정리 (12-11)</h1>
<p class="mut">기준 = <a href="WaferStack_최종시안.html" target="_blank">최종 시안</a>(12-11)의 계산과 화면. 그림의 점, 화면 사진 = 시안의 가짜 자료(실제 자료 아님). 숫자 기본 값 = 사진 매칭 후보 범위 300 µm, 관통 판정 범위 50 µm, 판정 경계 150 µm, 보정 초점 원 25 µm, 자동 보정 기준 = 관통 결함 3개 이상 + Wafer 2장 이상.</p>
<ul class="toc"><li><a href="#ask">0. 물어본 것의 답</a></li><li><a href="#sum">1. 네 묶음 한눈에</a></li><li><a href="#how">2. 자동 보정 원리</a></li><li><a href="#tree">3. 판정 차례</a></li><li><a href="#g1">묶음 1 자동 보정</a></li><li><a href="#g2">묶음 2 수동 보정 필요</a></li><li><a href="#g3">묶음 3 관통 판정 확인 필요</a></li><li><a href="#g4">묶음 4 사람 할 일 없음</a></li><li><a href="#word">말 풀이</a></li><li><a href="#fb">남은 한계</a></li></ul>

<h2 id="ask">0. 물어본 것의 답</h2>
<div class="ans">
<p><b>사람이 정하는 경우가 자동 보정, 수동 보정, 보정 이후 매칭 셋인가</b>: 거의 맞습니다. 정확히는 Layer 매칭마다 <b>두 단계</b>입니다.</p>
<p>① <b>보정</b>: 자동 보정(사람 할 일 없음) 또는 <span class="st fix">수동 보정 필요</span>(사람이 사진으로 매칭 2개 이상 → 그 매칭으로 보정 값). ② <b>관통 판정</b>: 보정 값으로 결함마다 자동 판정, 판정 경계(50 ~ 150 µm) 결함이 남으면 <span class="st jc">관통 판정 확인 필요</span>(그 결함만 사진으로, 보정 값 그대로). ②는 자동 보정 뒤에도, 수동 보정 뒤에도 생깁니다.</p>
<p>그래서 사람이 할 일은 <b>수동 보정</b>(빨강 띠, 위)과 <b>관통 판정 확인</b>(주황 띠, 아래) 두 가지이고, 여기에 <b>사람 할 일 없는 경우</b>(관통 없음, 맵이 다름, 위치 없음 등)를 더해 이 문서는 네 묶음으로 나눕니다.</p>
<p><b>기본 값 안, 밖 어느 매칭을 골라도 자동으로 보정되나</b>: 예. [수동 보정] 창에서 고른 매칭(기본 값 안, 기본 값 밖 구분 없이)의 차이를 50 µm 로 묶어, 2개 이상이 한 곳이면 그 가운데 값이 보정 값이 됩니다(시안 자체 검사로 확인: 기본 값 밖 2개만 골라도 Die 전체 보정 초점 근처로 보정). 두 곳으로 나뉘면 많은 곳, 같은 수면 확인 창(묶음 2 표). 화면에서 기본 값 안과 밖은 표시가 다릅니다(밖 = 진한 표, 점선 칸).</p>
</div>

<h2 id="sum">1. 네 묶음 한눈에</h2>
<div class="tscroll"><table>
<tr><th>묶음</th><th>경우</th><th>왜</th><th>화면</th><th>사람이 할 일</th><th>안 하면</th><th>시안</th></tr>
<tr><td class="g" rowspan="1">1 자동 보정</td><td><a href="#c11">1-1 기본 값 300 µm 안 보정 초점이 기준 넘음</a></td><td>관통 결함 3개 이상, Wafer 2장 이상</td><td><span class="st auto">자동 보정</span></td><td>없음</td><td>-</td><td>Lot 1 RDL3 ↔ PIDS5 등</td></tr>
<tr><td class="g" rowspan="4">2 수동 보정 필요</td><td><a href="#c21">2-1 보정 못 함: 같은 결함 1 ~ 2개</a></td><td>기본 값 300 µm 안 매칭은 있지만 보정 초점이 3개 미만</td><td rowspan="4"><span class="st fix">수동 보정 필요</span> 빨강 띠</td><td rowspan="4">[수동 보정] 사진 매칭 2개 이상 (못 고르면 기준 사진을 모두 정해 1개 = 매칭 1개로 보정, 0개 = 관통 없음)</td><td rowspan="3">후보 = 수동 보정 전 후보(관통 수에서 뺌)</td><td>Lot 2 PIDS5 ↔ RDL2, RDL1 ↔ FS UBM</td></tr>
<tr><td><a href="#c22">2-2 보정 못 함: Wafer 1장</a></td><td>3개지만 모두 한 Wafer</td><td>Lot 2 RDL4 ↔ PIDS3</td></tr>
<tr><td><a href="#c23">2-3 보정 못 함 + 기본 값 밖 후보</a></td><td>2-1, 2-2 에 Die 전체에서 찾은 보정 초점(매칭 2개 이상)이 있으면 그 근처도 후보</td><td>Lot 1 PIDS5 ↔ RDL2</td></tr>
<tr><td><a href="#c24">2-4 기본 값과 많이 다름</a></td><td>기본 값 300 µm 안 매칭 없음, Die 전체 보정 초점(매칭 2개 이상)만 있음. 기준을 넘어도 자동 보정 안 함(12-11)</td><td>후보 = 수동 보정 전 후보</td><td>Lot 2 PIDS3 ↔ PIDS5, Lot 1 RDL2 ↔ PIDS7 (호기 둘)</td></tr>
<tr><td class="g" rowspan="2">3 관통 판정 확인 필요</td><td><a href="#c31">3-1 자동 보정 뒤 판정 경계</a></td><td>보정한 자리와 50 ~ 150 µm 결함</td><td><span class="st auto">자동 보정</span> + <span class="st jc">관통 판정 확인 필요</span> 주황 띠</td><td rowspan="2">[관통 판정 확인] 그 결함만, 2개 규칙 없음</td><td rowspan="2">그 결함 = 관통 수에서 뺌</td><td>Lot 2 RDL2 ↔ PIDS7</td></tr>
<tr><td><a href="#c32">3-2 수동 보정 뒤 판정 경계</a></td><td>같음(보정 값 = 사람이 고른 매칭)</td><td><span class="st conf">수동 보정</span> + <span class="st jc">관통 판정 확인 필요</span></td><td>(가짜 자료에 예 없음)</td></tr>
<tr><td class="g" rowspan="5">4 사람 할 일 없음</td><td><a href="#c41">4-1 관통 없음</a></td><td>같은 Die 매칭 없음, 또는 기본 값 안 매칭도 Die 전체 보정 초점도 없음</td><td><span class="st none">관통 없음</span></td><td>없음</td><td>-</td><td>Lot 2 PIDS7 ↔ RDL1</td></tr>
<tr><td><a href="#c42">4-2 맵이 다름</a></td><td>맵 .txt 의 Die 칸 크기, 범위가 다름</td><td><span class="st map">맵이 다름</span></td><td>없음 (판정 안 함)</td><td>관통 사슬 끊김</td><td>Lot 1 PIDS7 ↔ RDL1</td></tr>
<tr><td><a href="#c43">4-3 위치 없음</a></td><td>사진 이름에 Die 안 좌표 숫자 없음</td><td>판정 위치 없음</td><td>없음</td><td>지도 밖</td><td>Lot 1, 2</td></tr>
<tr><td><a href="#c44">4-4 호기가 나뉨</a></td><td>호기가 다르면 보정 초점 따로 → Layer 매칭이 둘</td><td>이름 뒤 (호기 → 호기)</td><td>호기가 틀리면 1 단계에서 고침</td><td>-</td><td>Lot 1 RDL2 ↔ PIDS7</td></tr>
<tr><td><a href="#c45">4-5 바로 아래 Layer 에 이 Wafer 자료 없음</a></td><td>그 아래 Layer 와 비교(사이 Layer 매칭이 모두 보정 값이 있을 때만)</td><td>판정 관통 [?]</td><td>사이 Layer 매칭을 수동 보정</td><td>그 Wafer 판정 안 됨</td><td>Lot 1 RDL2 Slot 13</td></tr>
</table></div>
<p class="mut">화면에서 사람이 할 일은 머리 아래 두 띠에 나옵니다: 위 = <b>수동 보정 필요</b>(빨강, 카드마다 [수동 보정] [?] + 안 하면), 아래 = <b>관통 판정 확인 필요</b>(주황, [관통 판정 확인]). 둘 다 없으면 '모든 Layer 매칭 판정 완료' 한 줄. 같은 상태가 Top view 위 보정 띠와 오른쪽 칸 Layer, Layer 매칭 탭의 표에도 나옵니다.</p>
<div class="shots">{img('l2_strips', '두 띠 (Lot 2 처음): 수동 보정 필요 4개(빨강), 관통 판정 확인 필요 1개(주황)')}{img('l2_strip_q', '카드의 [?] = 자동 보정 안 된 이유', 640)}{img('l2_strips_done', '정한 뒤 (Lot 2): 모든 Layer 매칭 판정 완료(RDL1 ↔ FS UBM = 매칭 1개로 보정)', 640)}</div>

<h2 id="how">2. 자동 보정 원리</h2>
<div class="why"><div>
<p>Layer 마다 따로 스캔하므로 같은 결함도 Layer 마다 좌표가 조금 다릅니다. 원인 = Wafer 가 놓인 자리, 장비(KLA, Camtek)와 호기마다 다른 좌표 기준. 프로그램은 먼저 <b>기본 값</b>(KLA → Camtek: x + 86.5, 44,815 − y, 같은 장비 = 0)으로 맞추지만, 그 뒤에도 수십 ~ 수백 µm, 호기가 다르면 1 mm 넘게 어긋남이 남습니다.</p>
<ol>
<li>이웃 두 Layer(아래, 위)에서 <b>같은 Wafer, 같은 Die</b> 의 결함을 모두 매칭해 <b>차이 = 위 좌표 − 아래 좌표</b> 를 찍습니다(오른쪽 그림, 점 하나 = 매칭 하나).</li>
<li>같은 결함 매칭은 어긋남이 같아 <b>거의 한 자리</b>에 찍히고(초록), 같은 결함이 아닌 매칭(다른 결함이 같은 Die 에 있었을 뿐)은 <b>흩어집니다</b>(회색).</li>
<li>기본 값 300 µm 안에서 25 µm 원에 매칭이 가장 많이 드는 곳 → 그 50 µm 안 점들의 x, y 가운데 값(두 번) = <b>보정 초점</b>, 그 좌표 = <b>보정 값</b>.</li>
<li>보정 초점에 관통 결함 <b>3개 이상, Wafer 2장 이상</b> → <b>자동 보정</b>.</li>
<li>위 결함마다 보정한 자리에서 가장 가까운 아래 결함까지 거리: 50 µm 안 = <b>관통</b>, 50 ~ 150 µm = <b>판정 경계</b>(관통 판정 확인 필요), 그 밖 = 이 Layer 에서 처음.</li>
</ol>
<p>이 시안 Lot 1 RDL3 ↔ PIDS5(보정 값 약 58 µm): 같은 결함 매칭 {g0}개 중 <b>기본 값만</b>으로 50 µm 안 = {base_in}개, <b>보정 뒤</b> = {corr_in}개. 보정을 하지 않으면 진짜 관통 결함 {g0-base_in}개를 놓칩니다.</p>
<p><b>왜 사람이 사진으로 정하나</b>: 프로그램은 위치만 봅니다. 결함이 많은 Layer 일수록 300 µm 안 같은 결함이 아닌 매칭(회색)이 늘고, 그중 2개가 25 µm 안에 같이 드는 일도 생깁니다. 그래서 자동 보정은 3개 이상 + Wafer 2장 이상일 때만, 그리고 기본 값 300 µm 안일 때만 합니다. 사람은 사진으로 같은 결함인지 압니다. 사람이 고른 매칭은 같은 결함이므로 2개면 충분합니다(같은 결함이라도 매칭마다 차이가 수십 µm 흔들려 1개보다 2개의 가운데 값. 근거 = 기능 문서 12-07, 세 자료 500번: 1개 = 관통 평균 92 ~ 96%, 2개 = 98 ~ 99%).</p>
</div>{fig([scatter(q0, 'Lot 1 RDL3 ↔ PIDS5: 자동 보정', c=q0['F']['c'], corr=q0['corr'], half=260)], '같은 결함 매칭(초록)은 기본 값에서 비켜난 한 자리에 찍힘 → 그 자리가 보정 값. '+LEG)}</div>

<h2 id="tree">3. 판정 차례 (Layer 매칭 하나)</h2>
<div class="tree">{tree}</div>
<p class="mut">초록 = 자동 보정(묶음 1), 빨강 = 수동 보정 필요(묶음 2), 주황 = 관통 판정 확인 필요(묶음 3), 회색 = 사람 할 일 없음(묶음 4). Layer 매칭 = 자료 있는 이웃 두 Layer, 호기가 다르면 따로(4-4).</p>

<section class="grp g1" id="g1"><h2>묶음 1 자동 보정</h2>
<section class="case ok" id="c11"><h3>1-1 기본 값 300 µm 안 보정 초점이 기준 넘음</h3>
<div class="why"><div><ul>
<li>보정 초점(기본 값 300 µm 안)에 관통 결함 3개 이상, Wafer 2장 이상 → 그 좌표가 보정 값, 사람 할 일 없음.</li>
<li>Top view 보정 띠: <span class="say">자동 보정 ... 보정 초점: 관통 결함 130개, Wafer 24장</span></li>
<li>판정 경계 결함이 남으면 묶음 3 으로.</li>
<li><b>바뀐 것(12-11)</b>: 종전에는 Die 전체에서 찾은 보정 초점(기본 값 밖)도 기준을 넘으면 자동 보정했지만, 이제는 늘 <b>수동 보정 필요 + 추천</b>(2-4).</li></ul>
{go(1, 'Layer PIDS5 고르기')}</div>
{fig([scatter(L1[0], 'Lot 1 RDL4 ↔ PIDS3', c=L1[0]['F']['c'], corr=L1[0]['corr'], half=260)], LEG)}</div>
<div class="shots">{img('l1_tv_auto', 'Top view 보정 띠: 자동 보정', 560)}</div></section>
</section>

<section class="grp g2" id="g2"><h2>묶음 2 수동 보정 필요</h2>
<div class="ans">
<p><b>[수동 보정] 창</b>(빨강 머리): 기준 사진(아래 Layer 결함)마다 같은 Die 의 위 Layer 사진을 가까운 순으로, 사람이 같은 결함 하나 또는 '매칭 없음'을 고릅니다. 추천은 표시만(미리 고르지 않음).</p>
<ul>
<li><b>기본 값 안, 밖 구분 표시</b>: 기본 값 300 µm 안 사진 = '기본 값 안' 표 + '기본 값과 n µm', Die 전체에서 찾은 보정 초점 근처 사진 = 진한 '기본 값 밖' 표 + 점선 칸 + '보정 초점과 n µm'.</li>
<li><b>2개 이상 골라야 [확인]</b>(12-11): 0, 1개면 단추가 잠기고 아래 줄에 '2개 이상 골라야 확인'. 종전 '매칭 1개 경고 뒤 진행'은 없앰.</li>
<li><b>2개를 못 고르면</b>(12-11 넷째): 기준 사진을 모두 정하면(사진 또는 매칭 없음) 단추가 바뀝니다. 1개 = <b>[매칭 1개로 보정]</b>(그 매칭 차이 = 보정 값, 정확하지 않은 보정이라 Top view 띠와 칩에 점선 <span class="st one">수동 보정 (매칭 1개)</span>), 0개 = <b>[관통 없음으로 정하기]</b>(사람이 사진으로 정함).</li>
<li><b>고르지 않은 기준 사진 = 보정 값으로 판정</b>(12-11): 사람이 고른 매칭으로 보정 값이 정해지면, 고르지 않은 기준 사진은 그 보정 값으로 자동 판정(관통, 관통 판정 확인 필요, 이 Layer 에서 처음). '매칭 없음'을 직접 고른 것만 매칭 없음. 기본 값과 많이 다름은 기준 사진이 수십 개라 모두 고르지 않아도 됩니다.</li>
<li>고른 매칭 결과(창 [확인] 때, 50 µm 로 묶음):</li></ul>
<div class="tscroll"><table>
<tr><th>고른 것</th><th>화면</th><th>결과</th></tr>
<tr><td>0 ~ 1개, 기준 사진을 다 정하기 전</td><td>[확인] 잠김</td><td>그대로 수동 보정 필요</td></tr>
<tr><td>1개(기본 값 안 사진), 나머지 기준 사진 = 매칭 없음</td><td>[매칭 1개로 보정]</td><td><span class="st one">수동 보정 (매칭 1개)</span>, 보정 값 = 그 매칭 차이, Top view 띠 = 점선 '매칭 1개, 정확하지 않은 보정'</td></tr>
<tr><td>1개가 기본 값 밖 사진, 나머지 = 매칭 없음</td><td>[확인] 잠김(12-11 다섯째 A)</td><td>같은 결함 1개 더 고르기, 또는 모두 매칭 없음</td></tr>
<tr><td>0개, 모두 매칭 없음</td><td>[관통 없음으로 정하기]</td><td><span class="st none">관통 없음</span>(사람이 사진으로 정함), 후보 = 이 Layer 에서 처음</td></tr>
<tr><td>2개 이상이 한 곳</td><td>바로 적용</td><td><span class="st conf">수동 보정</span>, 보정 값 = 고른 차이의 가운데 값</td></tr>
<tr><td>두 곳, 수가 다름</td><td>바로 적용</td><td>많은 곳으로 보정, 적은 쪽 = 매칭 없음</td></tr>
<tr><td>두 곳, 같은 수 (2개씩 이상)</td><td>확인 창 [매칭 1개 더 고르기] 또는 '이 쪽 선택'</td><td>고른 곳으로 보정, 다른 쪽 = 매칭 없음</td></tr>
<tr><td>두 곳, 1개씩</td><td>확인 창 [매칭 1개 더 고르기]만 (하나만 고르면 1개라 안 됨), 더 고를 기준 사진이 없으면 [돌아가기]</td><td>더 고른 쪽으로 보정</td></tr>
</table></div>
<p>안 하면: 후보(기본 값 안 + 밖, 300 µm 안 매칭이 있는 위 결함) = <b>수동 보정 전 후보</b>(지도 빨강 점선 원, 관통 수에서 뺌).</p></div>

<section class="case" id="c21"><h3>2-1 보정 못 함: 같은 결함 1 ~ 2개</h3>
<div class="why"><div><ul>
<li>기본 값 300 µm 안에 매칭은 있지만 보정 초점(25 µm 원)의 관통 결함이 3개가 안 됨 → 같은 결함이 아닌 매칭과 못 가림.</li>
<li>[?] 글: <span class="say">자동 보정 안 된 이유 = 보정 못 함: 기본 값 300 µm 안 보정 초점: 관통 결함 2개, Wafer 2장 → 자동 보정 기준(3개, Wafer 2장) 미달</span></li>
<li>같은 결함이 1개뿐이면(RDL1 ↔ FS UBM) 기준 사진을 모두 정한 뒤 <b>[매칭 1개로 보정]</b>(12-11 넷째). 정확하지 않은 보정이라 Top view 띠와 칩에 점선으로 따로 표시.</li></ul>
{go(2, '빨강 띠 PIDS5 ↔ RDL2 또는 RDL1 ↔ FS UBM [수동 보정]')}</div>
{fig([scatter(L2[2], 'Lot 2 PIDS5 ↔ RDL2: 2개', c=L2[2]['F']['c'], half=360, note='초록 2개만 같은 결함')], LEG)}</div>
<div class="shots">{img('l2_tv_few2', 'Top view 보정 띠 + [?] (PIDS5 ↔ RDL2)', 560)}{img('l2_cf_tie', '모두 고르면 두 곳 2개씩 → 확인 창: 매칭 1개 더 고르기 또는 이 쪽 선택', 470)}{img('l2_tv_tie_done', '이 쪽 선택 뒤 = 수동 보정, 다른 쪽 = 매칭 없음', 560)}{img('l2_tv_few1', 'RDL1 ↔ FS UBM (1개)', 560)}{img('l2_pk_one', '같은 결함 1개뿐: 기준 사진을 모두 정하면 [매칭 1개로 보정]', 640)}{img('l2_tv_one_done', '확인 뒤 = 수동 보정 (매칭 1개), 점선 표 = 정확하지 않은 보정', 560)}</div></section>

<section class="case" id="c22"><h3>2-2 보정 못 함: Wafer 1장</h3>
<div class="why"><div><ul>
<li>3개지만 모두 한 Wafer. 그 Wafer 가 장비에 놓인 자리만의 어긋남일 수 있어 Lot 전체 보정 값으로 자동으로 쓰지 않음.</li>
<li>[?] 글: <span class="say">관통 결함 3개, Wafer 1장 → 자동 보정 기준(3개, Wafer 2장) 미달</span></li>
<li>사람이 같은 결함 3개를 고르면 수동 보정.</li></ul>
{go(2, '빨강 띠 RDL4 ↔ PIDS3 [수동 보정]')}</div>
{fig([scatter(L2[0], 'Lot 2 RDL4 ↔ PIDS3', c=L2[0]['F']['c'], half=360)], LEG)}</div>
<div class="shots">{img('l2_tv_few3', 'Top view 보정 띠 + [?]', 560)}{img('l2_pk_few3', '[수동 보정] 창: 기준 사진 4개, 위 사진 후보 + 매칭 없음', 640)}{img('l2_pk_lock', '1개만 고름, 기준 사진을 다 정하기 전 = [확인] 잠김', 640)}{img('l2_pk_few3_pick', '같은 결함 3개 + 매칭 없음 1개', 640)}{img('l2_tv_few3_done', '확인 뒤 = 수동 보정, 보정 값', 560)}</div></section>

<section class="case" id="c23"><h3>2-3 보정 못 함 + 기본 값 밖 후보</h3>
<div class="why two"><div><ul>
<li>2-1, 2-2 이면서 Die 전체(기본 값 300 µm 밖)에서 매칭 2개 이상인 보정 초점을 찾으면, 그 300 µm 안 사진도 후보로 넣고 '기본 값 밖'으로 표시합니다(12-11, 소유자 A).</li>
<li>이 시안 Lot 1 PIDS5 ↔ RDL2: 기본 값 안 = 같은 결함 2개 + 같은 결함이 아닌 매칭 1개, Die 전체 보정 초점 = 기본 값과 {mm(N1['c'])}, 매칭 {N1['spots']}개, Wafer {N1['wafers']}장 → <b>같은 결함이 아닌 매칭 2개가 마침 한 자리</b>. 그래서 기본 값 밖 후보 2개는 다른 결함이고, 그중 하나에 '추천'이 붙습니다. 사람이 사진으로 보면 고르지 않음.</li>
<li><b>12-11 다섯째(소유자 A)</b>: 후보는 그대로 두고, 창 안내 줄에 그 보정 초점이 얼마나 약한지 보입니다(<span class="say">기본 값 밖 = Die 전체에서 찾은 보정 초점(기본 값과 11.4 mm, 매칭 2개, Wafer 1장) 근처, 추천만. 기본 값 밖 사진 1개만으로는 매칭 1개로 보정 안 됨.</span>). 기본 값 밖 사진 1개만 고르고 나머지를 매칭 없음으로 하면 [확인]이 잠깁니다(틀린 추천 1개로 mm 단위 보정 값이 생기는 것을 막음). 그림 설명 = <code>WaferStack_질문_기본값밖후보.html</code>.</li>
<li>기본 값 안 같은 결함 2개를 고르면 수동 보정. 기본 값 안 1개 + 밖 1개를 고르면 두 곳 1개씩 → 매칭 1개 더 고르기.</li></ul>
{go(1, '빨강 띠 PIDS5 ↔ RDL2 [수동 보정]')}</div>
{fig([scatter(L1[3], '기본 값 근처', c=L1[3]['F']['c'], half=360), scatter(L1[3], 'Die 전체 보정 초점 근처', G=N1['c'], c=N1['c'], half=360, center=N1['c'], note=f'기본 값과 {mm(N1["c"])}')], '왼쪽 = 기본 값 300 µm 안(같은 결함 2개), 오른쪽 = 기본 값 밖 후보(회색 2개 = 같은 결함 아님). '+LEG)}</div>
<div class="shots">{img('l1_tv_few', 'Top view 보정 띠 + [?]', 560)}{img('l1_pk_few', '[수동 보정] 창: 기본 값 안 사진(흰 표)과 기본 값 밖 사진(진한 표, 점선 칸)', 760)}</div></section>

<section class="case" id="c24"><h3>2-4 기본 값과 많이 다름 (Die 전체 보정 초점, 추천)</h3>
<div class="why two"><div><ul>
<li>기본 값 300 µm 안 매칭이 없고 Die 전체에서 매칭 2개 이상인 보정 초점만 있음. 보통 원인 = 호기가 다른 Layer(좌표 기준이 크게 다름) 또는 기본 값이 틀린 장비.</li>
<li><b>기준(3개, Wafer 2장)을 넘어도 자동 보정 안 함(12-11)</b>: 기본 값에서 멀리 떨어진 곳은 사람이 사진으로 같은 결함인지 본 뒤에만. 그 보정 초점 근처 사진에 '추천'(표시만).</li>
<li>Lot 2 PIDS3 ↔ PIDS5: 기본 값과 {mm(FAR2['c'])}, 매칭 {FAR2['spots']}개, Wafer {FAR2['wafers']}장. Lot 1 RDL2 ↔ PIDS7(KLA-4 → AOI-21): 기본 값과 {mm(FAR1['c'])}, 매칭 {FAR1['spots']}개, Wafer {FAR1['wafers']}장(종전 = 자동 보정), 기준 사진 {L1[4]['q']}개.</li>
<li>[?] 글: <span class="say">자동 보정 안 된 이유 = 기본 값과 많이 다름: 기본 값 300 µm 안 매칭 없음. Die 전체에서 찾은 기본 값 밖 보정 초점(기본 값과 1.3 mm, 관통 결함 25개, Wafer 11장) → 기본 값 밖이라 자동 보정 안 함, 사람이 사진으로 정함.</span></li>
<li>추천 사진 2개만 골라도 수동 보정. 나머지 기준 사진은 보정 값으로 판정(Lot 1 = 2개 골라 관통 {L1d[4]['cnt']['t']}개).</li></ul>
{go(1, '빨강 띠 RDL2 ↔ PIDS7 (KLA-4 → AOI-21) [수동 보정]')}</div>
{fig([scatter(L2[1], 'Lot 2 PIDS3 ↔ PIDS5', c=FAR2['c'], G=FAR2['c'], half=600, center=(FAR2['c'][0]/2, FAR2['c'][1]/2)), scatter(L1[4], 'Lot 1 RDL2 ↔ PIDS7 (AOI-21)', c=FAR1['c'], G=FAR1['c'], half=800, center=(FAR1['c'][0]/2, FAR1['c'][1]/2))], '빨강 점선 원 = 기본 값 밖 후보 범위(보정 초점에서 300 µm). '+LEG)}</div>
<div class="shots">{img('l2_tv_far', 'Lot 2 Top view 보정 띠 + [?]', 560)}{img('l2_pk_far', '[수동 보정] 창: 후보 = 기본 값 밖, 보정 초점과 거리', 640)}{img('l2_tv_far_done', '확인 뒤 = 수동 보정', 560)}{img('l1_tv_far', 'Lot 1 RDL2 ↔ PIDS7 (AOI-21): 수동 보정 필요 + [?]', 560)}{img('l1_pk_far', '[수동 보정] 창: 기준 사진 32개, 추천 = 기본 값 밖', 640)}{img('l1_pk_far_pick', '추천 2개 고름 → 보정 값, 고르지 않은 기준 사진 = 보정 값으로 판정', 640)}{img('l1_tv_far_done', '확인 뒤 = 수동 보정', 560)}</div></section>
</section>

<section class="grp g3" id="g3"><h2>묶음 3 관통 판정 확인 필요</h2>
<section class="case jc" id="c31"><h3>3-1 자동 보정 뒤 판정 경계</h3>
<div class="why"><div><ul>
<li>보정은 됨. 보정한 자리에서 가장 가까운 아래 결함이 50 µm 밖, 150 µm 안인 위 결함 = 관통인지 아닌지 경계 → 그 결함만 <b>관통 판정 확인 필요</b>(지도 주황 원, 관통 수에서 뺌).</li>
<li>Top view 보정 띠: <span class="say">자동 보정</span> 뒤에 주황 <span class="say">관통 판정 확인 필요 2개</span> + [관통 판정 확인].</li>
<li>[관통 판정 확인] 창(주황 머리) = 보정 값 그대로, 그 결함들만, 거리 막대(관통 판정 범위, 판정 경계 자리). 고른 것 = 관통, 매칭 없음 = 이 Layer 에서 처음, 2개 규칙 없음. 고르지 않은 기준 사진 = 알림 뒤 매칭 없음.</li>
<li>이 가짜 자료의 판정 경계 결함 2개 = 둘 다 다른 결함(정답 = 매칭 없음).</li></ul>
{go(2, '주황 띠 RDL2 ↔ PIDS7 [관통 판정 확인]')}</div>
{fig([scatter(L2[3], 'Lot 2 RDL2 ↔ PIDS7', c=L2[3]['F']['c'], corr=L2[3]['corr'], half=260)], '남색 원(50 µm)과 주황 점선 원(150 µm) 사이 = 판정 경계. '+LEG)}</div>
<div class="shots">{img('l2_tv_border', '보정 띠 + [?]', 560)}{img('l2_pk_border', '[관통 판정 확인] 창', 640)}{img('l2_cf_unpicked', '고르지 않은 기준 사진 알림', 470)}{img('l2_tv_border_done', '확인 뒤 = 자동 보정 그대로, 관통 판정 확인 필요 0', 560)}</div></section>
<section class="case jc" id="c32"><h3>3-2 수동 보정 뒤 판정 경계</h3>
<ul>
<li>수동 보정으로 보정 값이 정해진 뒤에도 같은 규칙으로 판정 경계 결함이 남을 수 있습니다 → 주황 띠에 나오고 상태 = <span class="st conf">수동 보정</span> + <span class="st jc">관통 판정 확인 필요</span>.</li>
<li>[수동 보정 다시]로 보정 값을 바꾸면 전에 정한 관통 판정 확인은 버리고 새 보정 값으로 다시 판정합니다.</li>
<li>이 시안 가짜 자료에서는 수동 보정 뒤 판정 경계 결함이 생기지 않아 화면 사진은 없습니다.</li></ul></section>
</section>

<section class="grp g4" id="g4"><h2>묶음 4 사람 할 일 없음</h2>
<section class="case gr" id="c41"><h3>4-1 관통 없음</h3>
<div class="why"><div><ul>
<li>기본 값 300 µm 안 매칭이 없고 Die 전체에서도 매칭 2개 이상인 보정 초점이 없음 = 두 Layer 에 같은 결함이 없다고 봄.</li>
<li>같은 Die 에 위아래 결함 매칭이 아예 없으면 글 = <span class="say">같은 Die 에 위아래 결함 매칭 없음</span>.</li></ul>
{go(2, 'Layer RDL1 고르기')}</div>
{fig([scatter(L2[4], 'Lot 2 PIDS7 ↔ RDL1')], '초록 점 없음 = 같은 결함 없음. '+LEG)}</div>
<div class="shots">{img('l2_tv_none', 'Top view 보정 띠', 560)}</div></section>

<section class="case gr" id="c42"><h3>4-2 맵이 다름</h3>
<ul>
<li>두 Layer 의 맵 .txt 에서 Die 칸 크기 또는 범위가 다르면 같은 Die 번호가 같은 자리라고 할 수 없어 판정하지 않습니다(점 회색, 판정 '맵이 다름, 판정 안 함'). 관통 사슬은 여기서 끊깁니다.</li></ul>
{go(1, 'Layer RDL1 고르기')}
<div class="shots">{img('l1_tv_map', 'Top view 보정 띠', 560)}</div></section>

<section class="case gr" id="c43"><h3>4-3 위치 없음</h3>
<ul><li>Camtek 사진 이름에 Die 안 좌표 숫자가 없으면 위치를 모릅니다. Die 번호만 있고 지도 점, 매칭, 판정에서 빠집니다(판정 '위치 없음').</li></ul>
<div class="shots">{img('l1_side_nopos', '오른쪽 칸: 위치 = Die 와 위치 없음', 420)}</div></section>

<section class="case gr" id="c44"><h3>4-4 호기가 나뉨</h3>
<div class="why two"><div><ul>
<li>보정 초점은 호기가 다르면 따로입니다(호기마다 좌표 기준이 달라서). 한 Layer 의 Wafer 가 두 호기에서 스캔되면 그 Layer 매칭이 둘로 나뉩니다. 이 시안: PIDS7 = AOI-21 {L1[4]['ws']}장, AOI-16 {L1[5]['ws']}장 → Die 전체 보정 초점이 {round(dist(GA, GB))} µm 다름. 하나로 묶으면 한쪽이 50 µm 판정 원 밖으로 빠집니다.</li>
<li>나뉘면 Layer 매칭마다 Wafer 가 줄어 기준(Wafer 2장) 미달이 되기 쉽습니다 → 수동 보정 필요(묶음 2)로.</li>
<li>호기 = 1 단계 상태 칸 아래 호기(TB500 조회로 Wafer 마다, 같은 Wafer 두 번 = 최신 호기). 모르면 폴더 하나 = 호기 하나로 봄. 틀리면 1 단계에서 고침.</li></ul>
{go(1, '오른쪽 칸 Layer 매칭 탭')}</div>
{fig([scatter(L1[4], 'AOI-21', c=GA, half=140, center=MID, note='기본 값은 1.3 mm 밖'), scatter(L1[5], 'AOI-16', c=GB, half=140, center=MID)], '두 그림의 가운데, 넓이가 같음 = 보정 초점 자리가 다름. '+LEG)}</div>
<div class="shots">{img('l1_pairs', 'Layer 매칭 탭: 같은 Layer 매칭이 호기마다 두 줄', 420)}</div></section>

<section class="case gr" id="c45"><h3>4-5 바로 아래 Layer 에 이 Wafer 자료가 없음</h3>
<ul>
<li>예: PIDS5 에 Slot 13 이 없으면 RDL2 Slot 13 은 그 아래 RDL3 과 비교합니다(맨 아래 Layer 기준 + 보정 값 더하기). 관통이면 판정 '관통' [?] = <span class="say">바로 아래 Layer 에 이 Wafer 자료 없음</span>.</li>
<li>단, <b>사이 Layer 매칭이 모두 보정 값이 있을 때만</b>. 이 시안 Lot 1 은 PIDS5 ↔ RDL2 가 수동 보정 필요라 RDL2 Slot 13 결함은 판정되지 않습니다. 판정 = <b>'판정 못 함'</b> + 이유 글(<span class="say">바로 아래 Layer 에 이 Wafer 자료 없음, 사이 Layer 매칭 PIDS5 ↔ RDL2 보정 값 없음 (그 Layer 매칭을 보정하면 판정)</span>, 12-11 넷째). 숫자는 '이 Layer 에서 처음'과 같이 셈(관통 아님). 수동 보정하면 판정됩니다.</li></ul>
{go(1, 'Wafer Slot 13, Layer RDL2')}
<div class="shots">{img('l1_side_gap_before', 'RDL2 Slot 13 결함: 사이 Layer 매칭 보정 값 없음 → 판정 못 함 + 이유 글', 420)}</div></section>
</section>

<h2 id="word">말 풀이</h2>
<div class="ans"><p><b>지도 점</b>: 관통 = 채움 + 흰 테두리, <b>수동 보정 전 후보</b> = 빨강 점선 원(수동 보정 필요 Layer 매칭의 후보, 관통 수에서 뺌), <b>관통 판정 확인 필요</b> = 주황 원(보정 뒤 판정 경계), 이 Layer 에서 처음 = 회색.</p>
<p><b>판정 '관통' [?] = '보정한 자리와 10 µm'</b>: 아래 Layer 결함 좌표에 보정 값을 더하면 "그 결함이 위 Layer 에 있다면 찍혔을 자리"가 됩니다(보정한 자리). 위 Layer 결함이 그 자리에서 10 µm 떨어져 있다는 뜻. 보정 값이 없으면(수동 보정 전 후보) '기본 값과 n µm' 또는 'Die 전체에서 찾은 보정 초점과 n µm'.</p>
<p><b>오른쪽 칸 위치 줄의 좌표 = 보정 전 실제 좌표</b>: 그 결함을 스캔한 장비가 적은 값이 진하게, 다른 장비 기준 값은 기본 값으로 바꾼 값이라 흐리게. 자동 보정, 수동 보정 값은 더하지 않았습니다.</p></div>
<div class="shots">{img('l1_side_f', '수동 보정 전 후보 결함: 판정 + [?]', 420)}{img('l1_side_t', '관통 결함: 보정한 자리와 n µm', 420)}</div>

<h2 id="fb">남은 한계 (시안 확정 12-11 다섯째, 앱에서 볼 것)</h2>
<div class="fb"><ul>
<li><b>4-4</b>: 호기를 모르는 Wafer 가 섞이면 폴더 하나 = 호기 하나로 보므로, 실제로 두 호기면 보정 초점이 흐려져 수동 보정 필요가 될 수 있습니다.</li>
</ul></div>
<p class="mut">만든 법: 최종 시안을 브라우저에서 열어 경우마다 화면을 찍고(JPEG), 그림의 점 = 시안의 Layer 매칭 계산 자료(같은 Die 매칭의 차이). 시안을 고치면 다시 만듦: <code>node tools/waferstack_cases.mjs 폴더</code> → <code>python3 tools/waferstack_cases.py 폴더</code>.</p>
'''
page = f'<!DOCTYPE html>\n<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">\n<title>Wafer Stack 자동 보정, 수동 보정, 관통 판정 확인 정리</title>\n<style>{css}</style></head><body><main class="band">{body}</main></body></html>\n'
assert '·' not in page and ' Cam ' not in page
for w in ('모인 곳', '우연한 매칭', '기본 값 자리', '둘레', ' 짝'): assert w not in page, w
OUT.write_text(page)
print('ok', len(page)//1024, 'KB', g0, base_in, corr_in)
