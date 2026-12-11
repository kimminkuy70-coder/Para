"""시안 2 단계 스크립트(줄 범위) + 엔진 연결 조각 → frontend/src/wsf/view.ts 의 '과정' 절 앞에 넣음."""
import re, sys
from pathlib import Path

ROOT = Path('/home/user/Para')
M = (ROOT / 'docs/design/WaferStack_최종시안.html').read_text(encoding='utf-8').split('\n')
VIEW = ROOT / 'frontend/src/wsf/view.ts'


def rng(a, b):
    """시안 줄 a ~ b (1부터, b 포함)."""
    return '\n'.join(M[a - 1:b])


def sub1(t, old, new):
    n = t.count(old)
    if n != 1:
        sys.exit(f'바꿀 글 {n}번: {old[:80]!r}')
    return t.replace(old, new)


H = Path(__file__).parent   # 손으로 쓴 조각
part = lambda n: (H / n).read_text(encoding='utf-8').rstrip('\n')

out = []
add = out.append

add(part('a_head.js'))
add(rng(1321, 1327))                       # um, posHtml, posTxt
add('')
add(rng(1331, 1332))                       # dist, hyp, med
add('')
t = rng(1410, 1413)
t = sub1(t, 'const CFG0={cand:300', 'let CFG0={cand:300')
t = sub1(t, "const MSG='", "let MSG='")
add(t)
add('')
t = rng(1415, 1416)
t = sub1(t, 'let LOT=null,T=[]', 'let T=[]')
add(t)
add(rng(1418, 1419))                       # DL, KEY
add('const RO=false,phOk=()=>true;   // 시안 Status 파일 보기(관통, 후보 사진만) = 앱은 Status 저장 차례에')
add(rng(1456, 1456))                       # dOf
add(rng(1465, 1465))                       # isMan
add('const curCorr=p=>p?p.corr:null;   // 지금 보정 값 = 엔진(자동 보정 = 보정 초점, 수동 보정 = 고른 매칭)')
add(rng(1468, 1496))                       # pname ~ dtx
add('const lkey=d=>`${d.w}:${d.id}`;')
add('')
add(part('b_lot.js'))
add('')
t = rng(1537, 1552)                        # stK, trackW, groupOf
t = sub1(t, 'x:X?.length||0', 'x:X||0')
add(t)
add('')
t = rng(1587, 1611)                        # 움직임
t = sub1(t, "const RMQ=matchMedia('(prefers-reduced-motion: reduce)'),RM={matches:false},SPR=[];", 'const RMQ=RM,SPR=[];')
t = sub1(t, "console.assert(Math.abs(bez(.25,.1,.25,1)(.5)-.8024)<.002,'cubic-bezier 자체 시험');\n", '')
add(t)
add('')
t = rng(1613, 1619)                        # 상태
t = sub1(t, 'const css=getComputedStyle(document.documentElement),tok=n=>css.getPropertyValue(n).trim();', 'const cssv=getComputedStyle(W),tok=n=>cssv.getPropertyValue(n).trim();')
t = sub1(t, 'let wafer=6,', 'let wafer=0,')
add(t)
add('')
t = rng(1621, 2110)                        # 스택, 스택 새 창, Top view, 움직임
t = sub1(t, 'const MM=SD/TB500.diameter,DIEP=new Path2D();\nfor(const [x,y] of DIES)DIEP.rect(x*MM,-(y+TB500.die.h)*MM,TB500.die.w*MM,TB500.die.h*MM);',
         'const MM=SD/TB500.diameter;let DIEP=new Path2D();\nfunction mkDieP(){DIEP=new Path2D();for(const [x,y] of DIES)DIEP.rect(x*MM,-(y+TB500.die.h)*MM,TB500.die.w*MM,TB500.die.h*MM);}   // Die 배치 = Lot 마다(mkDie)')
t = sub1(t, 'observeStage(window);\n', 'observeStage(window);offs.push(()=>ro?.disconnect());\n')
t = sub1(t, "d.head.innerHTML=`<meta charset=\"utf-8\"><base href=\"${location.href}\">`+[...document.querySelectorAll('style')].map(s=>`<style>${s.textContent}</style>`).join('');\n  d.body.className='pop';",
         "d.head.innerHTML=popHead();\n  d.body.className='wsf pop';")
t = sub1(t, "addEventListener('pagehide',()=>{if(pop&&!pop.closed)pop.close();});", "on(window,'pagehide',()=>{if(pop&&!pop.closed)pop.close();});")
t = sub1(t, "new ResizeObserver(()=>{const d=devicePixelRatio||1;tW=topv.clientWidth;tH=topv.clientHeight;tcv.width=Math.round(tW*d);tcv.height=Math.round(tH*d);paintTop();}).observe(topv);",
         "const tvRO=new ResizeObserver(()=>{const d=devicePixelRatio||1;tW=topv.clientWidth;tH=topv.clientHeight;tcv.width=Math.round(tW*d);tcv.height=Math.round(tH*d);paintTop();});tvRO.observe(topv);offs.push(()=>tvRO.disconnect());")
t = sub1(t, "document.body.append(fcv);", "W.append(fcv);")
t = sub1(t, "console.assert(mvO(0)===0&&mvO(1)===1&&mvS(1)===1&&mvIO(.5)===.5&&mvS(.5)<1&&Math.abs(mvS(.999)-1)<.01,'움직임 곡선 자체 시험');\n", '')
add(t)
add(part('c_photo.js'))
t = rng(2134, 2160)                        # FM, 글 조각
t = sub1(t, "td:(d,die,dot)=>[d.id,die,inUm(d,'KLA')", "td:(d,die,dot)=>[d.did??d.id,die,inUm(d,'KLA')")
t = sub1(t, "const useTxt=x=>x.units.map(id=>{const u=byId(id);return`${u.name}", "const useTxt=x=>x.units.map(u=>{return`${u.name}")
add(t)
t = rng(2161, 2302)                        # 오른쪽 칸, 바꾸기, Slot 칸
t = sub1(t, "else toast('앱에서는 사진 새 창(KLA, Camtek 공통)이 원래 창 옆에 열립니다. 시안에서는 열지 않습니다.');", 'else toast(PHWIN);')
t = sub1(t, "document.getElementById('waferBadge')", "$('waferBadge')")
t = sub1(t, "document.addEventListener('click',e=>{\n  if(!LOT)return;", "on(document,'click',ev=>{const e={target:tgt(ev)};if(!e.target.closest)return;\n  if(!LOT)return;")
add(t)
add('')
t = rng(2303, 2511)                        # 자세히 보기
t = sub1(t, "DV.sp={};for(const [k,,,get] of F_.rng){let a=Infinity,b=-Infinity;for(const d of D){const v=get(d);if(v<a)a=v;",
         "DV.sp={};for(const [k,,,get] of F_.rng){let a=Infinity,b=-Infinity;for(const d of D){const v=get(d);if(!Number.isFinite(v))continue;if(v<a)a=v;")
t = sub1(t, "case'ch':return MACH_PAL[(d.ch-1)%MACH_PAL.length];", 'case\'ch\':return chCol(d.ch);')
t = sub1(t, "if(DV.axe==='ch')return[1,2,3,4].map(c=>({k:'h'+c,name:`채널 ${c}`,col:MACH_PAL[c-1]}));", "if(DV.axe==='ch')return chList().map(c=>({k:'h'+c,name:`채널 ${c}`,col:chCol(c)}));")
t = sub1(t, "chips('ch',[1,2,3,4].map(c=>[String(c),String(c)]),d=>d.ch)", "chips('ch',chList().map(c=>[String(c),String(c)]),d=>d.ch)")
t = sub1(t, 'dvObserve(window);\n', 'dvObserve(window);offs.push(()=>dvRO?.disconnect());\n')
t = sub1(t, "d.head.innerHTML=`<meta charset=\"utf-8\"><base href=\"${location.href}\">`+[...document.querySelectorAll('style')].map(s=>`<style>${s.textContent}</style>`).join('');\n    d.body.className='dvpop';",
         "d.head.innerHTML=popHead();\n    d.body.className='wsf dvpop';")
t = sub1(t, "addEventListener('pagehide',()=>{if(dvw&&!dvw.closed)dvw.close();});", "on(window,'pagehide',()=>{if(dvw&&!dvw.closed)dvw.close();});")
t = sub1(t, 'DV.ret=document.activeElement;', 'DV.ret=sr.activeElement;')
add(t)
add('')
t = rng(2512, 2619)                        # 저장
t = sub1(t, "const PHWIN='앱에서는 사진 새 창(KLA, Camtek 공통)이 원래 창 옆에 열립니다. 시안에서는 열지 않습니다.';", "const PHWIN='사진 새 창은 시험판 다음 차례에 옮깁니다.';")
t = sub1(t, "function download(blob,name){const doc=dvb.ownerDocument,a=doc.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;doc.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),5000);}\n", part('d_save.js') + '\n')
t = sub1(t, "  download(new Blob([await toBytes(c,'image/png')],{type:'image/png'}),name+'.png');\n  setTimeout(()=>download(new Blob([csv],{type:'text/csv'}),name+'.csv'),400);\n  dvSay(`저장: ${name} .png, .csv (Defect ${fmt(DVL.length)}개). 앱 = 로컬 TB500 WaferStack 폴더, 시안 = 다운로드 폴더`);",
         "  DV.busy=true;renderPick();\n  try{const a=await saveOut(new Blob([await toBytes(c,'image/png')]),name,'png'),b=await saveOut(new Blob([csv]),name,'csv');\n    dvSay(`저장: ${esc(a.stem)}.png, ${esc(b.stem)}.csv (Defect ${fmt(DVL.length)}개), 폴더 ${esc(a.folder)}`);}\n  catch(e){dvSay(esc(errorText(e)));}finally{DV.busy=false;if(DV.open)renderPick();}")
t = sub1(t, "  const pic=async d=>{const src=photo(f.ph,d.seed,layer,d.size,camTxt(d));if(orig)return{data:await toBytes(src,'image/png'),w:src.width,h:src.height,ext:'png'};   // 원본 = 사진 그대로, 끔 = 줄여 JPEG(Wafer Map 탭과 같음)\n    const c=document.createElement('canvas');c.width=240;c.height=Math.round(240*PHH/PW);c.getContext('2d').drawImage(src,0,0,c.width,c.height);return{data:await toBytes(c,'image/jpeg',.88),w:c.width,h:c.height,ext:'jpeg'};};",
         "  const pic=d=>picOf(d,orig);   // 원본 = 사진 파일 그대로, 끔 = 줄여 JPEG(Wafer Map 탭과 같음)")
t = sub1(t, "if(d.photo){const nm=d.img[d.img.length-1].replace(/\\.[^.]+$/,'')+'.png';let p=`${LAYERS[layer]}/${nm}`,j=2;\n          while(names.has(p.toLowerCase()))p=`${LAYERS[layer]}/${nm.replace(/\\.png$/,'')}_${j++}.png`;names.add(p.toLowerCase());files.push([p,(await pic({...d})).data]);}",
         "if(d.photo){const e=await phGet(d);if(e){const nm=e.name,dot=nm.lastIndexOf('.'),st=dot>0?nm.slice(0,dot):nm,ex=dot>0?nm.slice(dot):'';let p=`${LAYERS[layer]}/${nm}`,j=2;\n          while(names.has(p.toLowerCase()))p=`${LAYERS[layer]}/${st}_${j++}${ex}`;names.add(p.toLowerCase());files.push([p,e.bytes]);}}")
t = sub1(t, "blob=zipStore(files,'application/zip');say=`사진 ${fmt(files.length)}장, 시안 = 가짜 사진 PNG`;", "blob=zipStore(files,'application/zip');say=`사진 ${fmt(files.length)}장, 사진 파일 그대로`;")
t = sub1(t, "    const fn=name+(kind==='xlsx'?'.xlsx':'.zip');download(blob,fn);dvSay(`저장: ${fn} (${say}). 앱 = 로컬 TB500 WaferStack 폴더, 시안 = 다운로드 폴더`);\n  }finally",
         "    const r=await saveOut(blob,name,kind);dvSay(`저장: ${esc(r.stem)}.${kind} (${say}), 폴더 ${esc(r.folder)}`);\n  }catch(e){dvSay(esc(errorText(e)));}finally")
t = sub1(t, 'dvBtn.addEventListener', 'dvBtn.addEventListener')
add(t)
add('')
t = rng(2620, 2669)                        # 판정 화면, PD
t = sub1(t, "document.addEventListener('click',e=>{const b=e.target.closest('[data-why]');if(!b)return;const p=b.ownerDocument.getElementById(b.getAttribute('aria-controls')),",
         "on(sr,'click',e=>{const b=e.target.closest('[data-why]');if(!b)return;const p=$(b.getAttribute('aria-controls')),")
t = sub1(t, "document.addEventListener('click',e=>{const b=e.target.closest('[data-pk]');", "on(sr,'click',e=>{const b=e.target.closest('[data-pk]');")
t = sub1(t, "const PD={p:null,kind:'fix',cards:[],pick:new Map(),opener:null,more:null,tie:null,go:null};",
         "const PD={p:null,kind:'fix',cards:[],pick:new Map(),opener:null,more:null,tie:null,go:null,back:null,plan:null,last:null,tdrop:[]};   // plan = 엔진 ws_plan(창에서 고를 때마다), back = 왼쪽 단추(판정 설정 저장 창)")
add(t)
add(rng(2680, 2683))                       # diePic
add(part('e_phsrc.js'))
t = rng(2685, 2713)                        # dbar, cardHTML, 창 열고 닫기, openPick
t = sub1(t, "function cardHTML(cd,k){const p=PD.p,jc=PD.kind==='jc',lo=cd.lo,cs=candsOf(p,lo,PD.kind),", "function cardHTML(cd,k){const p=PD.p,jc=PD.kind==='jc',lo=cd.lo,cs=cd.cs,")
t = sub1(t, 'src="${phUrl(o.u)}">', '${phSrc(o.u,124)}>')
t = sub1(t, 'src="${phUrl(lo,160)}">', '${phSrc(lo,160)}>')
t = sub1(t, '<b>Slot ${two(lo.w+1)}</b><span>${WID[lo.w]}, Die', '<b>Slot ${sl(LOT.wafers[lo.w].slot)}</b><span>${esc(LOT.wafers[lo.w].id)}, Die')
t = sub1(t, "function openPick(p,opener,kind=kOf(p)){if(!p||document.body.classList.contains('ro'))return;", 'function openPick(p,opener,kind=kOf(p)){if(!p)return;')
t = sub1(t, "PD.p=p;PD.kind=kind;PD.tdrop=[];PD.opener=opener||document.activeElement;PD.cards=cardsOf(p,kind);", 'PD.p=p;PD.kind=kind;PD.tdrop=[];PD.plan=null;PD.last=null;PD.opener=opener||sr.activeElement;PD.cards=p.cards[kind];')
t = sub1(t, "ovShow($('pkOv'));$('pkB').scrollTop=0;", "fillImgs($('pkB'));ovShow($('pkOv'));$('pkB').scrollTop=0;")
add(t)
add(part('f_pick.js'))
add(rng(2737, 2739))                       # closePick, 타일 누르기
add(part('g_apply.js'))
t = rng(2750, 2774)                        # 확인 창, 두 곳, 단추, Esc
t = sub1(t, "function cfShow(h,p,back,go,onGo){$('cfH').textContent=h;$('cfP').textContent=p;$('cfX').innerHTML='';$('cfX').hidden=true;PD.go=onGo||applyPick;PD.more=null;",
         "function cfShow(h,p,back,go,onGo){$('cfH').textContent=h;$('cfP').textContent=p;$('cfX').innerHTML='';$('cfX').hidden=true;PD.go=onGo||applyPick;PD.more=null;PD.back=null;")
t = sub1(t, 'data-tie="${k}"><img alt="" src="${phUrl(x.u)}"><span>이 쪽 선택</span><span class="s">Slot ${two(x.lo.w+1)}, Die',
         'data-tie="${k}"><img alt="" ${phSrc(x.u,124)}><span>이 쪽 선택</span><span class="s">Slot ${sl(LOT.wafers[x.lo.w].slot)}, Die')
t = sub1(t, "$('cfX').hidden=one;PD.tie=pl.tie;", "fillImgs($('cfX'));$('cfX').hidden=one;PD.tie=pl.tie;")
old_ok = t[t.index("$('pkOk').addEventListener('click',()=>{"):t.index("$('cfBack').addEventListener")]
t = t.replace(old_ok, part('h_ok.js') + '\n')
t = sub1(t, "$('cfBack').addEventListener('click',()=>{const c=PD.more;", "$('cfBack').addEventListener('click',()=>{if(PD.back){const f=PD.back;PD.back=null;closeCf();f();return;}const c=PD.more;")
t = sub1(t, "document.addEventListener('keydown',e=>{if(e.key!=='Escape')return;const o=", "on(document,'keydown',e=>{if(e.key!=='Escape'||!host.getClientRects().length)return;const o=")
add(t)
add('')
t = rng(2776, 2819)                        # 판정 설정 창, 띠, totals
t = sub1(t, 'function openCfg(){cgOpener=document.activeElement;', 'function openCfg(){cgOpener=sr.activeElement;')
add(t)
add(part('i_cfg.js'))
t = rng(2827, 2832)                        # 띠 누르기, Status 저장 앞
add(t)
t = rng(2833, 2834)
add(t)
add(part('j_status.js'))
add(part('k_lab.js'))
add('')
t = rng(2991, 3009)                        # 키
t = sub1(t, "function onKey(e){\n  if(step!==2&&!inPop())return;", "function onKey(ev){const e={key:ev.key,target:tgt(ev),currentTarget:ev.currentTarget,preventDefault:()=>ev.preventDefault()};\n  if(ev.currentTarget===document&&!host.getClientRects().length)return;   // 다른 탭을 보는 중\n  if(step!==2&&!inPop())return;")
t = sub1(t, "document.addEventListener('keydown',onKey);", "on(document,'keydown',onKey);")
add(t)
add('')

S2 = '\n'.join(out)
# 남은 시안 전역 → Shadow DOM
S2 = S2.replace('document.getElementById(', '$(').replace('document.querySelectorAll(', 'sr.querySelectorAll(').replace('document.querySelector(', 'sr.querySelector(')
S2 = S2.replace("$('statBtn').addEventListener('click',()=>statusSave(false));", "$('statBtn').addEventListener('click',()=>statusSave(false));")
S2 = S2.replace('two(w.slot)', 'sl(w.slot)').replace('two(Wf().slot)', 'sl(Wf().slot)').replace('two(LOT.wafers[i].slot)', 'sl(LOT.wafers[i].slot)')
for bad in ('WID[', 'byId(', 'SC', 'PICKS', 'DONE', 'pkey(', 'classify(', 'pickPlan(', 'qDist(', 'candsOf(', 'cardsOf(', 'phUrl(', 'download(', 'LOTNAME', 'window.__', 'selfTest', 'labLog(', 'photo(', 'seeded(', 'document.body.classList'):
    for m in re.finditer(re.escape(bad), S2):
        if bad == 'SC' and not re.match(r'\bSC\b', S2[m.start() - 1:m.end() + 1][1:] if False else S2[m.start():m.end() + 1]) :
            pass
        line = S2[S2.rfind('\n', 0, m.start()) + 1:S2.find('\n', m.start())]
        if bad == 'SC' and not re.search(r'(?<![A-Za-z_])SC(?![A-Za-z_])', line):
            continue
        if bad == 'photo(' and re.search(r'\.photo\(|Photo\(', line) and 'photo(f' not in line:
            continue
        print('남음', bad, ':', line[:160])

v = VIEW.read_text(encoding='utf-8')
mark = "// ##################################################################### 과정: 1 폴더 불러오기 ↔ 2 Wafer Stack (시안 3012)\nlet step = 1, builtSig = '', reading = null, LOT = null;\n"
if mark not in v:
    sys.exit('view.ts 과정 절을 못 찾음')
head = "let step = 1, builtSig = '', reading = null, LOT = null;   // 과정(아래) 상태, 2 단계 그리기가 먼저 씀\n\n"
v = v.replace(mark, head + S2 + '\n\n' + mark.replace("let step = 1, builtSig = '', reading = null, LOT = null;\n", ''))
VIEW.write_text(v, encoding='utf-8')
print('ok', len(S2.split('\n')), '줄')
