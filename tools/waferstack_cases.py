# 자동 보정 안 되는 경우 정리 HTML: tools/waferstack_cases.mjs 가 만든 폴더(*.jpg 시안 화면 + data.json 매칭 차이) → docs/design/WaferStack_자동보정안됨_정리.html
# python3 tools/waferstack_cases.py 폴더
import json, base64, math, pathlib, html, itertools, sys
CID = itertools.count()
C = pathlib.Path(sys.argv[1])
OUT = pathlib.Path(__file__).resolve().parent.parent / 'docs/design/WaferStack_자동보정안됨_정리.html'
D = json.load(open(C / 'data.json'))
L1 = {q['i']: q for q in D['lot1']}; L2 = {q['i']: q for q in D['lot2']}; L2d = {q['i']: q for q in D['lot2done']}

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
def scatter(q, title, corr=None, focus=True, chk=None, half=None, note='', center=None):
    """같은 Die 위아래 결함 짝의 차이(위 − 아래, µm). 가운데 = 기본 값 자리(차이 0)"""
    pts = q['pts']; c = q['c'] if focus else None
    cx, cy = (0, 0)
    if c and math.hypot(*c) > 300: cx, cy = c[0]/2, c[1]/2
    if center: cx, cy = center
    R = half or max(400, (math.hypot(*c)/2 + 380) if c and math.hypot(*c) > 300 else 400)
    S, P = 380, 24; k = (S/2 - 8) / R
    X = lambda x: P + S/2 + (x - cx)*k; Y = lambda y: P + S/2 - (y - cy)*k
    cid = 'k%d' % next(CID)
    o = [f'<svg viewBox="0 0 {S+2*P} {S+2*P+18}" role="img" aria-label="{html.escape(title)}"><clipPath id="{cid}"><rect x="{P}" y="{P}" width="{S}" height="{S}" rx="8"/></clipPath>',
         f'<rect x="{P}" y="{P}" width="{S}" height="{S}" rx="8" fill="var(--soft)" stroke="var(--line)"/>',
         f'<g clip-path="url(#{cid})">',
         f'<line x1="{X(0)}" y1="{P}" x2="{X(0)}" y2="{P+S}" stroke="var(--line)"/><line x1="{P}" y1="{Y(0)}" x2="{P+S}" y2="{Y(0)}" stroke="var(--line)"/>',
         f'<circle cx="{X(0)}" cy="{Y(0)}" r="{300*k}" fill="none" stroke="var(--mut)" stroke-dasharray="5 4"/>']
    if chk: o.append(f'<circle cx="{X(chk[0])}" cy="{Y(chk[1])}" r="{300*k}" fill="color-mix(in srgb,var(--ask) 6%,transparent)" stroke="var(--ask)" stroke-dasharray="5 4"/>')
    inside = 0
    for dx, dy, same, w in sorted(pts, key=lambda p: p[2]):
        if abs(dx-cx) > R or abs(dy-cy) > R: continue
        inside += 1
        o.append(f'<circle cx="{X(dx):.1f}" cy="{Y(dy):.1f}" r="{3.4 if same else 2.6}" fill="{"var(--scan)" if same else "var(--dot)"}"/>')
    if c:
        o.append(f'<circle cx="{X(c[0])}" cy="{Y(c[1])}" r="{max(25*k,3)}" fill="none" stroke="var(--rev)" stroke-width="2"/>')
        o.append(f'<circle cx="{X(c[0])}" cy="{Y(c[1])}" r="{max(50*k,5)}" fill="none" stroke="var(--rev)" stroke-dasharray="3 3"/>')
    if corr:
        o.append(f'<circle cx="{X(corr[0])}" cy="{Y(corr[1])}" r="{50*k}" fill="none" stroke="var(--navy)" stroke-width="2"/>')
        o.append(f'<circle cx="{X(corr[0])}" cy="{Y(corr[1])}" r="{150*k}" fill="none" stroke="var(--ask)" stroke-dasharray="6 4"/>')
    o.append(f'<path d="M{X(0)-6} {Y(0)}h12M{X(0)} {Y(0)-6}v12" stroke="var(--ink)" stroke-width="2"/>')
    o.append(f'<text x="{X(0)+8}" y="{Y(0)-8}" font-size="12">기본 값 자리</text>')
    o.append('</g>')
    o.append(f'<text x="{P}" y="{P-8}" font-size="12.5" font-weight="700">{html.escape(title)}</text>')
    o.append(f'<text x="{P}" y="{P+S+16}" font-size="11.5" fill="var(--mut)">그림 넓이 = {round(2*R):,} µm. {note}</text>')
    o.append('</svg>')
    return ''.join(o)

def fig(svgs, cap): return f'<figure class="fig"><div class="figs">{"".join(svgs)}</div><figcaption>{cap}</figcaption></figure>'
LEG = ('<b class="g">초록 점</b> = 같은 결함 매칭(가짜 자료의 정답), <b class="gr">회색 점</b> = 우연한 매칭(다른 결함이 같은 Die 에 있었을 뿐), '
       '<b>회색 점선 원</b> = 사진 매칭 후보 범위 300 µm(기본 값 자리 둘레), <b class="v">보라 원</b> = 보정 초점(실선 25 µm, 점선 50 µm), '
       '<b class="n">남색 원</b> = 보정 뒤 관통 판정 범위 50 µm, <b class="a">주황 점선 원</b> = 판정 경계 150 µm')

def near(q, ctr, r): return sum(1 for p in q['pts'] if p[2] and dist(p, ctr) <= r)
MID = ((L1[4]['corr'][0]+L1[5]['corr'][0])/2, (L1[4]['corr'][1]+L1[5]['corr'][1])/2)
q0 = L1[2]; g0 = sum(p[2] for p in q0['pts'])
base_in, corr_in = near(q0, (0, 0), 50), near(q0, q0['corr'], 50)

LOT1, LOT2 = 'WaferStack_최종시안.html?lot=1&amp;folders=all', 'WaferStack_최종시안.html?lot=2&amp;folders=all'
def go(lot, what): return f'<p class="go">직접 보기: <a href="{LOT1 if lot==1 else LOT2}" target="_blank">최종 시안 Lot {lot}</a> → [Wafer Stack 열기] → {what}</p>'

css = r'''
@font-face{font-family:Pretendard;src:url(../../frontend/public/fonts/PretendardVariable.woff2) format("woff2-variations"),url(../../frontend/public/fonts/PretendardVariable.woff2) format("woff2");font-weight:45 920;font-display:swap}
:root{color-scheme:light dark;--bg:light-dark(#ffffff,#10141c);--ink:light-dark(#141a26,#e6eaf2);--mut:light-dark(#5b6476,#9aa3b5);--line:light-dark(#d7dce5,#2b3240);--navy:light-dark(#1e3a6e,#8fb0ec);--scan:light-dark(#0f8a6a,#4fd1a8);--rev:light-dark(#7a3fb0,#c69af0);--ask:light-dark(#c2410c,#ff9b62);--soft:light-dark(#f4f6fa,#171c27);--dot:light-dark(#9aa3b5,#5b6476)}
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
.toc{display:flex;flex-wrap:wrap;gap:6px 14px;font-size:14px;margin:14px 0 0;padding:0;list-style:none}
.st{display:inline-block;padding:1px 9px;border-radius:999px;font-size:13px;font-weight:700;white-space:nowrap;border:1px solid}
.st.chk{color:var(--ask);border-color:var(--ask);background:color-mix(in srgb,var(--ask) 8%,var(--bg))}
.st.auto{color:var(--scan);border-color:var(--scan);background:color-mix(in srgb,var(--scan) 8%,var(--bg))}
.st.none{color:var(--mut);border-color:var(--line)}.st.map{color:var(--mut);border-color:var(--mut);border-style:dashed}
.case{border:1px solid var(--line);border-left:5px solid var(--c,var(--ask));border-radius:12px;padding:6px 22px 18px;margin:18px 0}
.case.ok{--c:var(--scan)}.case.gr{--c:var(--mut)}
.case h3{margin-top:14px}
.why{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,430px);gap:22px;align-items:start}
@media (max-width:900px){.why{grid-template-columns:1fr}}
.why ul{margin:6px 0;padding-left:20px}.why li{margin:5px 0}
.shots{display:flex;flex-wrap:wrap;gap:14px;align-items:flex-start;margin-top:10px}
.shot{margin:0;max-width:100%}.shot img{display:block;max-width:100%;height:auto;border:1px solid var(--line);border-radius:8px}
.shot figcaption,.fig figcaption{font-size:13px;color:var(--mut);margin-top:5px;max-width:80ch}
.fig{margin:12px 0}.figs{display:flex;flex-wrap:wrap;gap:12px}.figs svg{width:min(100%,430px);height:auto;color:var(--ink);font-family:inherit}
.fig b.g{color:var(--scan)}.fig b.gr{color:var(--mut)}.fig b.v{color:var(--rev)}.fig b.n{color:var(--navy)}.fig b.a{color:var(--ask)}
svg text{fill:currentColor;paint-order:stroke;stroke:var(--soft);stroke-width:3px;stroke-linejoin:round}
.say{background:var(--soft);border-radius:5px;padding:1px 6px;font-size:14px}
.go{font-size:14px;color:var(--mut);margin:10px 0 0}
.ans{border-left:4px solid var(--navy);background:var(--soft);border-radius:6px;padding:10px 16px;margin:12px 0;max-width:96ch}.ans p{margin:6px 0}
.fb{border:1.5px solid var(--ask);border-radius:10px;padding:10px 18px;background:color-mix(in srgb,var(--ask) 5%,var(--bg))}.fb li{margin:6px 0}
.tree svg{width:100%;min-width:860px;height:auto;color:var(--ink)}.tree{overflow-x:auto}
'''

def box(x, y, w, h, t, cls='', sub=''):
    col = {'chk': 'var(--ask)', 'auto': 'var(--scan)', 'none': 'var(--mut)', 'q': 'var(--navy)'}.get(cls, 'var(--line)')
    lines = t.split('\n'); ty = y + h/2 - (len(lines)-1)*8 + 5 - (7 if sub else 0)
    s = f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="9" fill="color-mix(in srgb,{col} 9%,var(--bg))" stroke="{col}" stroke-width="1.6"/>'
    for i, l in enumerate(lines): s += f'<text x="{x+w/2}" y="{ty+i*16}" text-anchor="middle" font-size="13.5" font-weight="{700 if cls else 500}">{html.escape(l)}</text>'
    if sub: s += f'<text x="{x+w/2}" y="{ty+len(lines)*16}" text-anchor="middle" font-size="12" fill="var(--mut)">{html.escape(sub)}</text>'
    return s
def arr(x1, y1, x2, y2, t='', dx=6, dy=-6):
    s = f'<path d="M{x1} {y1}L{x2} {y2}" stroke="var(--mut)" stroke-width="1.5" marker-end="url(#ah)" fill="none"/>'
    if t: s += f'<text x="{(x1+x2)/2+dx}" y="{(y1+y2)/2+dy}" font-size="12.5" fill="var(--mut)">{html.escape(t)}</text>'
    return s
tree = ('<svg viewBox="0 0 1180 470" role="img" aria-label="Layer 매칭 하나를 판정하는 차례"><defs><marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="var(--mut)"/></marker></defs>'
  + box(20, 20, 200, 52, '두 Layer 맵이 같은가', 'q') + arr(220, 46, 290, 46, '다름') + box(290, 22, 160, 48, '맵이 다름', 'none', '판정 안 함')
  + arr(120, 72, 120, 112, '같음', 8, 4) + box(20, 112, 200, 52, '같은 Die 에 위아래\n결함 짝이 있나', 'q') + arr(220, 138, 290, 138, '없음') + box(290, 114, 160, 48, '관통 없음', 'none')
  + arr(120, 164, 120, 204, '있음', 8, 4) + box(20, 204, 200, 56, '기본 값 자리 300 µm 안\n짝이 있나', 'q')
  + arr(220, 232, 520, 232, '있음') + box(520, 204, 230, 56, '모인 곳(보정 초점)이\n3개 이상, Wafer 2장 이상', 'q')
  + arr(750, 232, 820, 232, '예') + box(820, 204, 150, 56, '자동 보정', 'auto') + arr(970, 232, 1000, 232)
  + box(1000, 196, 160, 72, '결함마다 판정', 'q', '50 µm 안 = 관통')
  + arr(1080, 268, 1080, 318) + box(990, 318, 180, 60, '판정 경계 남음', 'chk', '50 ~ 150 µm = 확인 필요')
  + arr(635, 260, 635, 318, '아니오', 8, 4) + box(535, 318, 200, 60, '보정 못 함', 'chk', '확인 필요, 사진 매칭')
  + arr(120, 260, 120, 318, '없음', 8, 4) + box(20, 318, 200, 60, 'Die 전체에서 모인 곳', 'q', '기본 값 자리 밖')
  + arr(220, 348, 300, 348) + box(300, 318, 200, 60, '3개, Wafer 2장 넘음', 'auto', '자동 보정 (기본 값과 많이 다름)')
  + arr(120, 378, 120, 400, '', 0, 0) + box(20, 400, 200, 56, '2개 이상', 'chk', '기본 값과 많이 다름') + arr(220, 428, 300, 428, '2개 미만', -36, -8) + box(300, 404, 160, 48, '관통 없음', 'none')
  + '</svg>')

body = f'''
<h1>Wafer Stack: 자동 보정이 안 되는 경우, 화면과 원리 (12-10)</h1>
<p class="mut">기준 = <a href="WaferStack_최종시안.html" target="_blank">최종 시안</a>(12-10 넷째)의 계산과 화면. 그림의 점, 화면 사진 = 시안의 가짜 자료(실제 자료 아님). 숫자 기본 값 = 사진 매칭 후보 범위 300 µm, 관통 판정 범위 50 µm, 판정 경계 150 µm, 보정 초점 원 25 µm, 자동 보정 기준 = 관통 결함 3개 이상 + Wafer 2장 이상.</p>
<ul class="toc"><li><a href="#how">1. 자동 보정 원리</a></li><li><a href="#photo">2. 왜 사진 매칭을 하나</a></li><li><a href="#tree">3. 판정 차례</a></li><li><a href="#sum">4. 경우 한눈에</a></li><li><a href="#c1">5. 경우마다 화면</a></li><li><a href="#pick">6. 사진 매칭 결과</a></li><li><a href="#word">7. 말 풀이 (보정한 자리와 n µm, 좌표)</a></li><li><a href="#fb">8. 피드백 때 볼 곳</a></li></ul>

<h2 id="how">1. 자동 보정 원리</h2>
<div class="why"><div>
<p>Layer 마다 따로 스캔하므로 같은 결함도 Layer 마다 좌표가 조금 다릅니다. 원인 = Wafer 가 놓인 자리, 장비(KLA, Camtek)와 호기마다 다른 좌표 기준. 프로그램은 먼저 <b>기본 값</b>(KLA → Camtek: x + 86.5, 44,815 − y, 같은 장비 = 0)으로 맞추지만, 그 뒤에도 수십 ~ 수백 µm, 호기가 다르면 1 mm 넘게 어긋남이 남습니다.</p>
<ol>
<li>이웃 두 Layer(아래, 위)에서 <b>같은 Wafer, 같은 Die</b> 의 결함을 모두 짝지어 <b>차이 = 위 좌표 − 아래 좌표</b> 를 찍습니다(오른쪽 그림, 점 하나 = 짝 하나).</li>
<li>같은 결함의 짝은 어긋남이 같으므로 <b>한 곳에 모이고</b>(초록), 다른 결함끼리 우연히 같은 Die 에 있던 짝은 <b>흩어집니다</b>(회색).</li>
<li>기본 값 자리 300 µm 안에서 25 µm 원에 가장 많이 드는 곳 → 둘레 50 µm 안 점들의 x, y 가운데 값(두 번) = <b>보정 초점</b>, 그 좌표 = <b>보정 값</b>.</li>
<li>보정 초점에 관통 결함 <b>3개 이상, Wafer 2장 이상</b> → 우연이 아니라고 보고 <b>자동 보정</b>.</li>
<li>위 결함마다 보정한 자리에서 가장 가까운 아래 결함까지 거리: 50 µm 안 = <b>관통</b>, 50 ~ 150 µm = <b>판정 경계(확인 필요)</b>, 그 밖 = 이 Layer 에서 처음.</li>
</ol>
<p>이 시안 Lot 1 RDL3 ↔ PIDS5(보정 값 약 58 µm): 같은 결함 짝 {g0}개 중 <b>기본 값만</b>으로 50 µm 안 = {base_in}개, <b>보정 뒤</b> = {corr_in}개. 보정을 하지 않으면 진짜 관통 결함 {g0-base_in}개를 놓칩니다. 호기가 다른 RDL2 ↔ PIDS7(보정 값 약 1.2 mm)은 기본 값만으로는 0개입니다.</p>
</div>{fig([scatter(q0, 'Lot 1 RDL3 ↔ PIDS5: 자동 보정 됨', corr=q0['corr'], half=260)], '같은 결함 짝(초록)은 기본 값 자리에서 비켜난 한 곳에 모임 → 그 자리가 보정 값. '+LEG)}</div>

<h2 id="photo">2. 왜 사진 매칭을 하나</h2>
<div class="ans">
<p><b>프로그램은 위치만 봅니다.</b> 그래서 모인 점이 같은 결함인지, 다른 결함이 우연히 가까이 있던 것인지 가리지 못합니다. 결함이 많은 Layer 일수록 300 µm 안 우연한 짝(그림 회색 점)이 늘고, 그중 2개가 우연히 25 µm 안에 모이는 일도 생깁니다. 이것을 보정 값으로 쓰면 엉뚱한 자리로 옮겨 관통을 모두 놓칩니다. 그래서 자동 보정은 <b>3개 이상 + Wafer 2장 이상</b> 일 때만 합니다(우연히 이만큼 모이기는 어려움).</p>
<p><b>사람은 사진으로 같은 결함인지 압니다.</b> 사람이 고른 매칭은 우연이 아니므로 개수가 적어도 그 차이가 곧 보정 값입니다. 그래서 자동 보정이 안 되는 Layer 매칭은 <b>사진 매칭</b>(기준 사진 = 아래 Layer 결함마다 같은 결함인 위 Layer 사진 하나 고르기)으로 보정합니다.</p>
<p><b>왜 2개인가</b>: 같은 결함이라도 짝마다 차이가 수십 µm 흔들립니다. 하나로만 옮기면 50 µm 판정 원이 비켜날 수 있어, 2개의 가운데 값을 씁니다. 근거(기능 문서 12-07, 세 자료 500번): 매칭 1개 = 관통 평균 92 ~ 96%(가장 나빠도 67%), 2개 = 98 ~ 99%, 엉뚱한 것 0.</p>
<p><b>안 하면</b>: 보정 못 함 = 기본 값 300 µm 안 짝이 모두 <b>확인 필요</b>(관통 수에서 뺌), 기본 값과 많이 다름 = 관통 없음 그대로.</p>
</div>
{fig([scatter(L2[2], 'Lot 2 PIDS5 ↔ RDL2: 모인 곳 2개', half=360, note='초록 2개만 같은 결함'), scatter(L2[0], 'Lot 2 RDL4 ↔ PIDS3: 3개, Wafer 1장', half=360)], '왼쪽: 같은 결함 2개(초록)가 모였지만 3개가 안 되어 우연한 짝(회색)과 못 가림. 오른쪽: 3개 모였지만 모두 한 Wafer 라 그 Wafer 만의 어긋남일 수 있음. 둘 다 사람이 사진으로 고르면 보정됨. '+LEG)}

<h2 id="tree">3. 판정 차례 (Layer 매칭 하나)</h2>
<div class="tree">{tree}</div>
<p class="mut">주황 = 확인 필요(사람이 사진 매칭), 초록 = 자동 보정, 회색 = 판정 안 함 또는 관통 없음. Layer 매칭 = 자료 있는 이웃 두 Layer, 호기가 다르면 호기 짝마다 따로(5-7).</p>

<h2 id="sum">4. 경우 한눈에</h2>
<div class="tscroll"><table>
<tr><th>경우</th><th>왜 자동 보정이 안 되나</th><th>화면 상태</th><th>사람이 할 일</th><th>안 하면</th><th>시안</th></tr>
<tr><td><a href="#c1">5-1 보정 못 함 (같은 결함 1 ~ 2개)</a></td><td>300 µm 안 짝은 있지만 모인 곳이 3개 미만</td><td><span class="st chk">확인 필요</span></td><td>사진 매칭 2개</td><td>300 µm 안 짝 = 확인 필요</td><td>Lot 2 RDL1 ↔ FS UBM, PIDS5 ↔ RDL2</td></tr>
<tr><td><a href="#c2">5-2 보정 못 함 (Wafer 1장)</a></td><td>3개 모였지만 모두 한 Wafer</td><td><span class="st chk">확인 필요</span></td><td>사진 매칭 2개</td><td>같음</td><td>Lot 2 RDL4 ↔ PIDS3</td></tr>
<tr><td><a href="#c3">5-3 기본 값과 많이 다름</a></td><td>300 µm 안 짝 없음, Die 전체에서 모인 곳 2개 이상, 기준 미달</td><td><span class="st chk">확인 필요</span></td><td>사진 매칭 2개 (모인 곳 자리 둘레)</td><td>관통 없음 그대로</td><td>Lot 2 PIDS3 ↔ PIDS5</td></tr>
<tr><td><a href="#c4">5-4 기본 값과 많이 다름, 자동 보정 됨</a></td><td>(되는 경우) 300 µm 밖이지만 모인 곳이 기준 넘음</td><td><span class="st auto">자동 보정</span></td><td>없음</td><td>-</td><td>Lot 1 RDL2 ↔ PIDS7</td></tr>
<tr><td><a href="#c5">5-5 판정 경계</a></td><td>자동 보정은 됨, 결함 일부가 보정한 자리와 50 ~ 150 µm</td><td><span class="st auto">자동 보정</span> + 확인 필요 칸</td><td>그 결함만 사진 매칭 (2개 규칙 없음)</td><td>그 결함 = 확인 필요</td><td>Lot 2 RDL2 ↔ PIDS7</td></tr>
<tr><td><a href="#c6">5-6 관통 없음</a></td><td>300 µm 안 짝 없음 + 모인 곳 2개 미만, 또는 같은 Die 짝 없음</td><td><span class="st none">관통 없음</span></td><td>없음</td><td>-</td><td>Lot 2 PIDS7 ↔ RDL1</td></tr>
<tr><td><a href="#c7">5-7 호기 짝이 나뉨</a></td><td>호기 짝마다 따로 계산 → Wafer 가 줄어 기준 미달이 될 수 있음</td><td>Layer 매칭 이름 뒤 (호기 → 호기)</td><td>호기가 틀리면 1 단계에서 고침</td><td>-</td><td>Lot 1 RDL2 ↔ PIDS7</td></tr>
<tr><td><a href="#c8">5-8 맵이 다름</a></td><td>맵 .txt 의 Die 칸 크기, 범위가 달라 같은 Die 번호가 같은 자리가 아님</td><td><span class="st map">맵이 다름</span></td><td>없음 (판정 안 함)</td><td>관통 사슬 끊김</td><td>Lot 1 PIDS7 ↔ RDL1</td></tr>
<tr><td><a href="#c9">5-9 바로 아래 Layer 에 이 Wafer 없음</a></td><td>그 아래 Layer 와 비교, 단 사이 Layer 매칭이 모두 보정 값이 있을 때만</td><td>판정 관통 [?], 보정 값 없으면 이 Layer 에서 처음</td><td>사이 Layer 매칭을 사진 매칭</td><td>그 Wafer 판정 안 됨</td><td>Lot 1 RDL2 Slot 13</td></tr>
<tr><td><a href="#c10">5-10 위치 없음</a></td><td>사진 이름에 Die 안 좌표 숫자 없음</td><td>판정 위치 없음</td><td>없음</td><td>지도 밖</td><td>Lot 1, 2</td></tr>
</table></div>

<h2>5. 경우마다 화면</h2>
<p class="mut">확인 필요인 Layer 매칭은 세 곳에 나옵니다: ① 머리 아래 <b>확인 필요 칸</b>(카드마다 [사진 매칭] [?]), ② 그 Layer 를 고르면 <b>Top view 위 상태 줄</b>, ③ 오른쪽 칸 <b>Layer 매칭</b> 탭. [?] = 자동 보정 안 된 이유.</p>
{img('l2_strip', '확인 필요 칸 (Lot 2): Layer 매칭 4개가 차례로. 카드 = 이름, 호기, 할 일, [사진 매칭], [?], 안 하면')}
{img('l2_strip_q', '카드의 [?] = 자동 보정 안 된 이유')}

<section class="case" id="c1"><h3>5-1 보정 못 함: 같은 결함 1 ~ 2개</h3>
<div class="why"><div><ul>
<li>기본 값 300 µm 안에 짝은 있지만 보정 초점(25 µm 원)에 모인 관통 결함이 3개가 안 됨 → 우연한 짝과 못 가림(2절).</li>
<li>[?] 글: <span class="say">자동 보정 안 된 이유 = 보정 못 함: 관통 결함 2개, Wafer 2장 → 자동 보정 기준(3개, Wafer 2장) 미달</span></li>
<li>안 하면: 300 µm 안 짝이 있는 위 결함 = <b>확인 필요</b>(주황 테 점, 관통 수에서 뺌).</li>
<li>사진 매칭 2개 → <span class="st auto">사진 매칭 보정</span>, 1개 → 경고 뒤 진행(6절).</li></ul>
{go(2, '확인 필요 칸 RDL1 ↔ FS UBM 또는 PIDS5 ↔ RDL2 [사진 매칭]')}</div>
{fig([scatter(L2[5], 'Lot 2 RDL1 ↔ FS UBM: 1개', half=360)], LEG)}</div>
<div class="shots">{img('l2_tv_few1', 'Top view 상태 줄 + [?] (RDL1 ↔ FS UBM, 1개)', 560)}{img('l2_tv_few2', 'PIDS5 ↔ RDL2 (2개, Wafer 2장)', 560)}{img('l1_tv_few', 'Lot 1 PIDS5 ↔ RDL2 (2개, Wafer 1장)', 560)}</div></section>

<section class="case" id="c2"><h3>5-2 보정 못 함: Wafer 1장</h3>
<div class="why"><div><ul>
<li>3개가 모였지만 모두 한 Wafer. 그 Wafer 가 장비에 놓인 자리만의 어긋남일 수 있어 Lot 전체 보정 값으로 쓰지 않음.</li>
<li>[?] 글: <span class="say">관통 결함 3개, Wafer 1장 → 자동 보정 기준(3개, Wafer 2장) 미달</span></li>
<li>사진 매칭 창 = 기준 사진(아래 결함)마다 같은 Die 의 위 사진을 기본 값 자리에서 가까운 순으로, 추천 표시만(미리 고르지 않음).</li></ul>
{go(2, '확인 필요 칸 RDL4 ↔ PIDS3 [사진 매칭]')}</div>
{fig([scatter(L2[0], 'Lot 2 RDL4 ↔ PIDS3', half=360)], LEG)}</div>
<div class="shots">{img('l2_tv_few3', 'Top view 상태 줄 + [?]', 560)}{img('l2_pk_few3', '사진 매칭 창: 기준 사진 3개, 위 사진 후보 + 매칭 없음', 640)}{img('l2_pk_few3_pick', '같은 결함 3개 고름: 아래 줄 = 고른 수와 결과', 640)}{img('l2_tv_few3_done', '확인 뒤 = 사진 매칭 보정, 보정 값', 560)}</div></section>

<section class="case" id="c3"><h3>5-3 기본 값과 많이 다름 (모인 곳 기준 미달)</h3>
<div class="why"><div><ul>
<li>기본 값 300 µm 안에 짝이 하나도 없음 → Die 전체에서 모인 곳을 찾음. 이 시안에서는 기본 값과 {round(math.hypot(*L2[1]['c']))} µm 떨어진 곳에 2개, Wafer 2장 → 기준 미달.</li>
<li>보통 원인 = 호기가 다른 Layer(좌표 기준이 크게 다름) 또는 기본 값이 틀린 장비 짝.</li>
<li>[?] 글: <span class="say">기본 값 300 µm 안 매칭 없음. Die 전체에서 모인 곳(기본 값과 753 µm): 관통 결함 2개, Wafer 2장 → 자동 보정 기준(3개, Wafer 2장) 미달</span></li>
<li>사진 매칭 후보 = <b>모인 곳 자리</b>에서 300 µm 안(주황 원). 안 하면 <b>관통 없음</b> 그대로(카드 글 '안 하면 관통 없음 그대로').</li></ul>
{go(2, '확인 필요 칸 PIDS3 ↔ PIDS5 [사진 매칭]')}</div>
{fig([scatter(L2[1], 'Lot 2 PIDS3 ↔ PIDS5', chk=L2[1]['c'])], '주황 점선 원 = 모인 곳 둘레 300 µm(사진 매칭 후보). '+LEG)}</div>
<div class="shots">{img('l2_tv_far', 'Top view 상태 줄 + [?]', 560)}{img('l2_pk_far', '사진 매칭 창: 후보 = 모인 곳 자리와 거리', 640)}</div></section>

<section class="case ok" id="c4"><h3>5-4 (비교) 기본 값과 많이 다름, 자동 보정 됨</h3>
<div class="why"><div><ul>
<li>300 µm 안 짝은 없지만 Die 전체에서 모인 곳이 기준(3개, Wafer 2장)을 넘으면 <b>자동 보정</b>. 이 시안: KLA-4 → AOI-21 = 1.2 mm 떨어진 곳에 25개, Wafer 11장.</li>
<li>상태 줄: <span class="say">보정 초점: 관통 결함 25개, Wafer 11장, 기본 값 300 µm 안 매칭 없어 Die 전체에서 찾음</span></li></ul>
{go(1, 'Layer PIDS7 고르기 (AOI-21 Wafer)')}</div>
{fig([scatter(L1[4], 'Lot 1 RDL2 ↔ PIDS7 (KLA-4 → AOI-21)', corr=L1[4]['corr'])], LEG)}</div>
<div class="shots">{img('l1_tv_farauto', 'Top view 상태 줄: 자동 보정, Die 전체에서 찾음', 560)}</div></section>

<section class="case" id="c5"><h3>5-5 판정 경계 (자동 보정 뒤 남은 결함)</h3>
<div class="why"><div><ul>
<li>자동 보정은 됨. 보정한 자리에서 가장 가까운 아래 결함이 50 µm 밖, 150 µm 안인 위 결함 = 관통인지 아닌지 경계 → 그 결함만 <b>확인 필요</b>.</li>
<li>카드 글: <span class="say">판정 경계 2개 = 사진으로 확인</span>, [?] = <span class="say">판정 경계: 보정 뒤 가장 가까운 아래 결함이 관통 판정 범위(50 µm) 밖 ~ 150 µm 안: 2개 → 그 결함만 확인 필요</span></li>
<li>사진 매칭 = 그 결함들만, 2개 규칙 없음. 고른 것 = 관통, 매칭 없음 = 이 Layer 에서 처음. 보정 값은 그대로.</li></ul>
{go(2, '확인 필요 칸 RDL2 ↔ PIDS7 [사진 매칭]')}</div>
{fig([scatter(L2[3], 'Lot 2 RDL2 ↔ PIDS7', corr=L2[3]['corr'], half=260)], '남색 원(50 µm)과 주황 점선 원(150 µm) 사이 = 판정 경계. '+LEG)}</div>
<div class="shots">{img('l2_tv_border', '상태 줄 + [?]', 560)}{img('l2_pk_border', '사진 매칭 창 (판정 경계)', 640)}{img('l2_tv_border_done', '확인 뒤 = 자동 보정 그대로, 확인 필요 0', 560)}</div></section>

<section class="case gr" id="c6"><h3>5-6 관통 없음</h3>
<div class="why"><div><ul>
<li>300 µm 안 짝이 없고 Die 전체에서도 2개 이상 모인 곳이 없음 = 두 Layer 에 같은 결함이 없다고 봄. 사람이 할 일 없음(확인 필요 아님).</li>
<li>같은 Die 에 위아래 결함 짝이 아예 없으면 글 = <span class="say">같은 Die 에 위아래 결함 없음</span>.</li></ul>
{go(2, 'Layer RDL1 고르기')}</div>
{fig([scatter(L2[4], 'Lot 2 PIDS7 ↔ RDL1', focus=False)], '초록 점 없음 = 같은 결함 없음. '+LEG)}</div>
<div class="shots">{img('l2_tv_none', 'Top view 상태 줄', 560)}</div></section>

<section class="case gr" id="c7"><h3>5-7 호기 짝이 나뉨</h3>
<div class="why"><div><ul>
<li>보정 초점은 호기 짝마다 따로입니다(호기마다 좌표 기준이 달라서). 한 Layer 의 Wafer 가 두 호기에서 스캔되면 그 Layer 매칭이 둘로 나뉩니다. 이 시안: PIDS7 = AOI-21 12장, AOI-16 13장 → 보정 값 (1,181, −418), (1,247, −467) µm 로 70 µm 다름. 하나로 묶으면 한쪽이 50 µm 판정 원 밖으로 빠집니다.</li>
<li>나뉘면 짝마다 Wafer 가 줄어 기준(Wafer 2장) 미달이 되기 쉽습니다 → 보정 못 함(5-1, 5-2)으로.</li>
<li>호기 = 1 단계 상태 칸 아래 호기(TB500 조회로 Wafer 마다, 같은 Wafer 두 번 = 최신 호기). 모르면 폴더 하나 = 호기 하나로 봄. 틀리면 1 단계에서 고침.</li></ul>
{go(1, '오른쪽 칸 Layer 매칭 탭')}</div>
{fig([scatter(L1[4], 'AOI-21 짝', corr=L1[4]['corr'], half=140, center=MID, note='기본 값 자리는 1.2 mm 밖'), scatter(L1[5], 'AOI-16 짝', corr=L1[5]['corr'], half=140, center=MID)], '두 그림의 가운데, 넓이가 같음 = 보정 초점 자리가 약 70 µm 다름. '+LEG)}</div>
<div class="shots">{img('l1_pairs', 'Layer 매칭 탭: 같은 Layer 매칭이 호기 짝마다 두 줄', 420)}</div></section>

<section class="case gr" id="c8"><h3>5-8 맵이 다름</h3>
<div class="why"><div><ul>
<li>두 Layer 의 맵 .txt 에서 Die 칸 크기 또는 범위가 다르면 같은 Die 번호가 같은 자리라고 할 수 없어 판정하지 않습니다(점 회색, 판정 '맵이 다름, 판정 안 함').</li>
<li>관통 사슬은 여기서 끊깁니다. 사람이 할 일 없음.</li></ul>
{go(1, 'Layer RDL1 고르기')}</div><div></div></div>
<div class="shots">{img('l1_tv_map', 'Top view 상태 줄', 560)}</div></section>

<section class="case" id="c9"><h3>5-9 바로 아래 Layer 에 이 Wafer 자료가 없음</h3>
<div class="why"><div><ul>
<li>예: PIDS5 에 Slot 13 이 없으면 RDL2 Slot 13 은 그 아래 RDL3 과 비교합니다(보정 값을 더해 한 자리 좌표로). 관통이면 판정 '관통' [?] = <span class="say">바로 아래 Layer 에 이 Wafer 자료 없음</span>.</li>
<li>단, <b>사이 Layer 매칭이 모두 보정 값이 있을 때만</b>. 이 시안 Lot 1 은 PIDS5 ↔ RDL2 가 보정 못 함이라 RDL2 Slot 13 결함은 판정되지 않고 '이 Layer 에서 처음'으로 보입니다(아래 사진). 사진 매칭으로 보정하면 판정됩니다.</li>
<li>가짜 자료에는 RDL3 → RDL2 로 이어진 결함이 Slot 13 에 없어, 판정 '관통' 화면 사진은 없습니다.</li></ul>
{go(1, 'Wafer Slot 13, Layer RDL2')}</div><div></div></div>
<div class="shots">{img('l1_side_gap_before', 'RDL2 Slot 13 결함: 사이 매칭 보정 값 없음 → 이 Layer 에서 처음 (이유 글 없음, 8절)', 420)}</div></section>

<section class="case gr" id="c10"><h3>5-10 위치 없음</h3>
<div class="why"><div><ul>
<li>Camtek 사진 이름에 Die 안 좌표 숫자가 없으면 위치를 모릅니다. Die 번호만 있고 지도 점, 매칭, 판정에서 빠집니다(판정 '위치 없음').</li></ul></div><div></div></div>
<div class="shots">{img('l1_side_nopos', '오른쪽 칸: 위치 = Die 와 위치 없음', 420)}</div></section>

<h2 id="pick">6. 사진 매칭 결과</h2>
<p>사진 매칭 창 [확인] 때 고른 매칭(같은 결함)의 차이를 50 µm 로 묶어 봅니다.</p>
<div class="tscroll"><table>
<tr><th>고른 것</th><th>화면</th><th>결과</th></tr>
<tr><td>2개 이상이 한 곳</td><td>바로 적용</td><td><span class="st auto">사진 매칭 보정</span>, 보정 값 = 고른 차이의 가운데 값</td></tr>
<tr><td>1개</td><td>경고 창 '매칭 1개 (2개 필요)' [돌아가기] [1개로 진행]</td><td>진행하면 그 1개 차이 = 보정 값</td></tr>
<tr><td>두 곳, 수가 다름</td><td>바로 적용</td><td>많은 곳으로 보정, 적은 쪽 = 매칭 없음</td></tr>
<tr><td>두 곳, 같은 수</td><td>확인 창 [매칭 1개 더 고르기] 또는 하나 선택</td><td>고른 곳으로 보정, 다른 쪽 = 매칭 없음</td></tr>
<tr><td>모두 매칭 없음</td><td>바로 적용</td><td><span class="st none">관통 없음</span> (사진 매칭: 모두 매칭 없음), [다시 확인]</td></tr>
<tr><td>고르지 않은 기준 사진</td><td>알림 '고르지 않은 기준 사진 n개 = 매칭 없음 처리' [돌아가기] [매칭 없음으로 확인]</td><td>매칭 없음으로 셈</td></tr>
</table></div>
<div class="shots">{img('l2_cf_one', '매칭 1개 경고', 470)}{img('l2_cf_tie', '두 곳 같은 수: 하나 선택', 470)}{img('l2_tv_tie_done', '하나 선택 뒤', 560)}{img('l2_cf_unpicked', '고르지 않은 기준 사진 알림', 470)}{img('l2_tv_allnone', '모두 매칭 없음 = 관통 없음', 560)}</div>

<h2 id="word">7. 말 풀이</h2>
<div class="ans"><p><b>판정 '관통' [?] = '보정한 자리와 10 µm'</b>: 아래 Layer 결함 좌표에 보정 값을 더하면 "그 결함이 위 Layer 에 있다면 찍혔을 자리"가 됩니다(보정한 자리). 위 Layer 결함이 그 자리에서 10 µm 떨어져 있다는 뜻입니다. 관통 판정 범위(기본 50 µm) 안이므로 관통. 보정 값이 없으면(사진 매칭 전) '기본 값 자리와 n µm', 기본 값과 많이 다름은 '모인 곳 자리와 n µm' 로 나옵니다.</p>
<p><b>오른쪽 칸 위치 줄의 좌표 = 보정 전 실제 좌표</b>: 그 결함을 스캔한 장비가 적은 값이 진하게(예: KLA 스캔 = <b>KLA 기준</b>), 다른 장비 기준 값은 기본 값으로 바꾼 값이라 흐리게 나옵니다. 두 줄 모두 자동 보정, 사진 매칭 보정 값은 더하지 않았습니다(마우스를 올리면 '기본 값으로 바꾼 값, 보정 전'). FS UBM 처럼 좌우 반전해 보는 Layer 는 지도만 반전하고, 위치 줄은 장비가 적은 값 그대로 + '지도 = 좌우 반전해 봄'.</p></div>

<h2 id="fb">8. 피드백 때 볼 곳</h2>
<div class="fb"><ul>
<li>5-9: 사이 Layer 매칭에 보정 값이 없어 판정 못 한 Wafer 의 결함이 '이 Layer 에서 처음'으로 보입니다. 이유 글이 없습니다(판정 안 함 표시가 필요한지).</li>
<li>5-3: 기본 값과 많이 다름을 사진 매칭하지 않으면 '관통 없음 그대로'. 확인 필요 칸에 남지만 Status 저장은 됩니다(확인 필요 남아도 저장, 12-09).</li>
<li>5-5: 판정 경계 사진 매칭은 2개 규칙이 없습니다(그 결함만 정함, 보정 값 그대로).</li>
<li>5-7: 호기를 모르는 Wafer 가 섞이면 폴더 하나 = 호기 하나로 보므로, 실제로 두 호기면 보정 초점이 흐려져 보정 못 함이 될 수 있습니다.</li>
</ul></div>
<p class="mut">만든 법: 최종 시안을 브라우저에서 열어 경우마다 화면을 찍고(JPEG), 그림의 점 = 시안의 Layer 매칭 계산 자료(같은 Die 짝의 차이). 시안을 고치면 다시 만듦: <code>node tools/waferstack_cases.mjs 폴더</code> → <code>python3 tools/waferstack_cases.py 폴더</code>.</p>
'''
page = f'<!DOCTYPE html>\n<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">\n<title>Wafer Stack 자동 보정 안 되는 경우 정리</title>\n<style>{css}</style></head><body><main class="band">{body}</main></body></html>\n'
assert '·' not in page and ' Cam ' not in page
OUT.write_text(page)
print('ok', len(page)//1024, 'KB', g0, base_in, corr_in)
