// 디자인 감사(DESIGN.md 토큰 밖 값 찾기) — 앱 코드는 바꾸지 않고 누르기 · 읽기만 한다.
// tools/design_screens.mjs 와 같은 방식(tests/desktop_browser_fixture.py 가짜 자료 + 진짜 로컬 서버)으로 앱을 띄우고,
// 맨 위 탭 · 기능 탭 · 하위 탭(+ Mini 창)을 차례로 열어 폭 1100 · 1280 · 1920 에서 화면의 모든 요소(Defect 분석은 Shadow DOM 안까지)의
// 글자색 · 배경색 · 테두리색(hex) · font-size · border-radius · 가로로 넘치는 요소(scrollWidth > clientWidth)를 모은다.
// DESIGN.md 머리말의 팔레트 · 글자 9단 · 모서리 토큰에 없는 값만 화면 × 폭별로 docs/design/audit.md 에 적는다.
//   PARA_TEST_NODE_MODULES=/opt/node-tools/node_modules CODEX_PRIMARY_RUNTIME_PYTHON=python3 node tools/design_audit.mjs [출력.md]
//   AUDIT_JSON=<파일> 이면 모은 값 전부(JSON)도 쓴다.
// 제외(DESIGN.md 1절 '그대로 두는 예외'): Recipe 값 비교표(.comparison-*) 전부 · 호기 색(batchData.MACH_PAL 값) ·
//   Wafer Map · Defect 캔버스(canvas 요소, Wafer Map 범례 색 칸 i.wm-sw, Defect 지도 범례 · 집합 색 칸 = Defect 칸 안 i[style*=background]), Wafer Map '바뀐 Die' 글 .wme-red, Recipe 색상 미리보기 .color-preview).
// rgba 덧칠(hover · press · scrim 의 바탕색)은 토큰이라 세지 않는다. 투명(alpha 0)도 세지 않는다.
import {createRequire} from 'node:module';
import {mkdtemp, mkdir, writeFile, rm, readdir} from 'node:fs/promises';
import {readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join, resolve, dirname, relative} from 'node:path';
import {spawn, execFileSync} from 'node:child_process';
import {createInterface} from 'node:readline';
import {pathToFileURL} from 'node:url';

const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright',{paths:[process.env.PARA_TEST_NODE_MODULES||process.cwd()]}));
const root=resolve(new URL('..',import.meta.url).pathname);
const outMd=resolve(process.argv[2]||join(root,'docs','design','audit.md'));
const outJson=process.env.AUDIT_JSON?resolve(process.env.AUDIT_JSON):null;
const shotDir=process.env.AUDIT_SHOTS?resolve(process.env.AUDIT_SHOTS):null;   // 화면 × 폭 스크린샷(전 · 후 비교용, 저장소 밖에)
const shotList=[];
// AUDIT_CONTRAST=1 = 색 대비도 잰다(axe-core color-contrast 규칙만, 폭 1280 에서 한 번 — 소유자 12-02 작업 2). 끄면 감사는 종전과 같다.
//   axe-core 는 시험 도구 폴더(PARA_TEST_NODE_MODULES)에만 둔다 — 프로그램 · 저장소에는 넣지 않음. 결과 = docs/design/contrast.md(AUDIT_CONTRAST_MD 로 바꿀 수 있음)
const CONTRAST=process.env.AUDIT_CONTRAST==='1';
const outContrast=resolve(process.env.AUDIT_CONTRAST_MD||join(root,'docs','design','contrast.md'));
const axePath=CONTRAST?require.resolve('axe-core/axe.min.js',{paths:[process.env.PARA_TEST_NODE_MODULES||process.cwd()]}):null;
const axeSrc=axePath?readFileSync(axePath,'utf8'):null,axeVer=axePath?JSON.parse(readFileSync(join(dirname(axePath),'package.json'),'utf8')).version:'';
const WIDTHS=[1100,1280,1920],HEIGHT=1000;
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const log=s=>process.stdout.write(s+'\n');

// ── 기준 = DESIGN.md 머리말(바뀌면 이 도구도 따라감) ───────────────────────────────
function readTokens(){
  const fm=readFileSync(join(root,'DESIGN.md'),'utf8').split(/^---$/m)[1]||'';
  const blocks={};let key='';
  for(const line of fm.split('\n')){const top=/^([a-z][\w-]*):/.exec(line);if(top){key=top[1];blocks[key]=[line];continue}if(key)blocks[key].push(line)}
  const palette={},overlays={},sizes={},radii={};
  for(const l of blocks.colors||[]){let m=/^\s+([\w-]+):\s*"(#[0-9a-fA-F]{6})"/.exec(l);if(m)palette[m[1]]=m[2].toLowerCase();
    m=/^\s+([\w-]+):\s*"(rgba\([^)]*\))"/.exec(l);if(m)overlays[m[1]]=m[2]}
  for(const l of blocks.typography||[]){const m=/^\s+([\w-]+):\s*\{.*size:\s*(\d+(?:\.\d+)?)px/.exec(l);if(m)sizes[m[1]]=+m[2]}
  for(const l of blocks.rounded||[]){const m=/^\s+([\w-]+):\s*(\d+(?:\.\d+)?)(px|%)/.exec(l);if(m)radii[m[1]]=m[3]==='%'?m[2]+'%':+m[2]}
  const mach=(/MACH_PAL=\[([^\]]*)\]/.exec(readFileSync(join(root,'frontend','src','batchData.ts'),'utf8'))||['',''])[1].match(/#[0-9a-fA-F]{6}/g)||[];
  return {palette,overlays,sizes,radii,mach:mach.map(x=>x.toLowerCase())};
}
const TK=readTokens();
if(Object.keys(TK.palette).length<20||Object.keys(TK.sizes).length<9||Object.keys(TK.radii).length<6)throw new Error('DESIGN.md 토큰을 읽지 못함: '+JSON.stringify(TK));

// ── 화면 안에서 값 모으기(브라우저에서 실행) ───────────────────────────────────
function collect(A){
  const hexOf=c=>'#'+c.slice(0,3).map(x=>x.toString(16).padStart(2,'0')).join('');
  const pal=Object.entries(A.palette).map(([n,h])=>[n,[1,3,5].map(i=>parseInt(h.slice(i,i+2),16))]);
  const ovl=Object.values(A.overlays).map(s=>s.match(/[\d.]+/g).slice(0,3).map(Number));
  const mach=new Set(A.mach),sizes=new Set(A.sizes.map(Number)),radii=new Set(A.radii.filter(r=>typeof r==='number')),radiiPct=new Set(A.radii.filter(r=>typeof r==='string'));
  const near=(c,list)=>list.some(p=>Math.abs(p[0]-c[0])<=1&&Math.abs(p[1]-c[1])<=1&&Math.abs(p[2]-c[2])<=1),palRgb=pal.map(p=>p[1]);
  const cv=document.createElement('canvas');cv.width=cv.height=1;const cx=cv.getContext('2d',{willReadFrequently:true});const memo=new Map();
  /** 계산된 색 글 → [r,g,b,a] (rgb() · rgba() 는 바로, 그 밖(oklab · color() 등)은 1×1 canvas 에 칠해 읽음). 색이 아니면 null. */
  function rgba(s){if(memo.has(s))return memo.get(s);let r=null;
    const m=/^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:\s*[,/]\s*([\d.]+)(%?))?\s*\)$/.exec(s);
    if(m)r=[+m[1],+m[2],+m[3]].map(Math.round).concat(m[4]==null?1:m[5]?+m[4]/100:+m[4]);
    else if(s&&s!=='none'&&s!=='transparent'&&!/^url|gradient/.test(s)){cx.fillStyle='rgba(1, 2, 3, 0.5)';cx.fillStyle=s;
      if(cx.fillStyle!=='rgba(1, 2, 3, 0.5)'){cx.clearRect(0,0,1,1);cx.fillRect(0,0,1,1);const d=cx.getImageData(0,0,1,1).data;r=[d[0],d[1],d[2],d[3]/255]}}
    memo.set(s,r);return r}
  /** null = 셀 것 없음(투명 · 덧칠 토큰 · 팔레트) / 'mach' = 호기 색(제외) / {v, tint, rgb} = 토큰 밖 */
  function judge(s){const c=rgba(s);if(!c){if(s&&s!=='none'&&s!=='transparent'&&!/^url|gradient/.test(s))excl.unparsed++;return null}if(c[3]<=0.004)return null;
    if(c[3]<0.995){if(near(c,ovl))return null;const a=Math.round(c[3]*255).toString(16).padStart(2,'0');return {v:hexOf(c)+a,tint:near(c,palRgb),rgb:c.slice(0,3)}}
    const h=hexOf(c);if(mach.has(h))return 'mach';if(near(c,palRgb))return null;return {v:h,tint:false,rgb:c.slice(0,3)}}
  const mk=()=>({P:{color:{},bg:{},border:{},font:{},radius:{}},over:[]}),MAIN=mk(),CHROME=mk(),excl={comparison:0,mach:0,canvas:0,swatch:0,unparsed:0};let nEl=0,CUR=MAIN;
  function selOf(el,host){const parts=[];let cur=el;
    for(let i=0;i<3&&cur&&cur.nodeType===1;i++){if(cur.id&&/^[A-Za-z][\w-]*$/.test(cur.id)){parts.unshift('#'+cur.id);break}
      const cls=[...cur.classList].filter(c=>/^[A-Za-z_][\w-]*$/.test(c)).slice(0,2);parts.unshift(cur.tagName.toLowerCase()+(cls.length?'.'+cls.join('.'):''));cur=cur.parentElement}
    return (host?`[${host}] `:'')+parts.join(' > ')}
  function add(prop,v,sel,extra){const P=CUR.P,o=P[prop][v]||(P[prop][v]={n:0,sels:{},...extra});o.n++;o.sels[sel]=(o.sels[sel]||0)+1}
  function color(prop,s,sel,skipColors){if(skipColors)return;const j=judge(s);if(!j)return;if(j.tint&&CUR===CHROME)return;   // 어두운 머리 막대 · 탭 줄의 팔레트 색 반투명 = 허용(DESIGN.md 1절, 2026-12-01 소유자)
    if(j==='mach'){excl.mach++;return}add(prop,j.v,sel,{tint:j.tint,rgb:j.rgb})}
  const MAIN_EL=document.querySelector('main');
  const SKIP=new Set(['SCRIPT','STYLE','LINK','META','HEAD','TITLE','TEMPLATE','NOSCRIPT','BR','WBR','OPTION','OPTGROUP','DATALIST','PARAM','SOURCE','TRACK','HTML']);
  const TEXT_INPUT='input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=color]):not([type=hidden]):not([type=file]),textarea,select';
  /** 한 상자(요소 또는 ::before · ::after) 의 값 */
  function box(cs,sel,{text,skipColors,isSvg,visualHint,icon}){
    if(text){const fs=parseFloat(cs.fontSize);if(fs>0&&!icon){const r=Math.round(fs*100)/100;if(!sizes.has(r))add('font',r+'px',sel)}
      color('color',isSvg&&cs.fill&&cs.fill!=='none'?cs.fill:cs.color,sel,skipColors)}
    color('bg',cs.backgroundColor,sel,skipColors);
    let seen=new Set(),border=false;
    for(const s of ['Top','Right','Bottom','Left']){if(cs['border'+s+'Style']==='none'||cs['border'+s+'Style']==='hidden'||!(parseFloat(cs['border'+s+'Width'])>0))continue;border=true;
      const v=cs['border'+s+'Color'];if(!seen.has(v)){seen.add(v);color('border',v,sel,skipColors)}}
    // 모서리: 보이는 상자(바탕 · 선 · 그림자 · 그림 · 넘침 자르기)일 때만, 0 은 '모서리 없음'
    const bgVis=(rgba(cs.backgroundColor)||[0,0,0,0])[3]>0.004||cs.backgroundImage!=='none';
    if(!(bgVis||border||cs.boxShadow!=='none'||cs.overflowX!=='visible'||visualHint))return;
    const bad=new Set();
    for(const k of ['borderTopLeftRadius','borderTopRightRadius','borderBottomRightRadius','borderBottomLeftRadius']){const v=cs[k];if(!v||/^0(px)?( 0(px)?)?$/.test(v))continue;
      const ps=v.split(' ');if(ps.every(p=>/px$/.test(p)?radii.has(Math.round(parseFloat(p)*100)/100):radiiPct.has(p)))continue;bad.add(v)}
    for(const v of bad)add('radius',v,sel)}
  function visit(el,host,inMain){
    if(SKIP.has(el.tagName))return;
    if(A.scope&&!host&&!el.closest(A.scope))return;   // 창 하나만 볼 때(그 창 안만)
    if(el.checkVisibility&&!el.checkVisibility({checkOpacity:true,checkVisibilityCSS:true,opacityProperty:true,visibilityProperty:true}))return;
    const rc=el.getBoundingClientRect();if(rc.width<=1&&rc.height<=1)return;   // 크기 없음 · 화면 읽기 전용(.sr-only 1×1)
    CUR=A.allMain||inMain||el.closest('main')||(MAIN_EL&&el.contains(MAIN_EL))?MAIN:CHROME;   // 결과 HTML = main 없음 → 모두 화면 쪽   // main 을 감싼 body · #root 등은 화면 쪽
    if(el.closest('[class*="comparison-"]')){excl.comparison++;return}
    nEl++;const cs=getComputedStyle(el),sel=selOf(el,host),isSvg=el instanceof SVGElement,tag=el.tagName;
    let skipColors=false;
    if(tag==='CANVAS'){excl.canvas++;return}
    if((tag==='I'&&el.classList.contains('wm-sw'))||(host&&tag==='I'&&/background/.test(el.getAttribute('style')||''))||el.classList.contains('wme-red')||el.classList.contains('color-preview')){excl.swatch++;skipColors=true}   // + 맵 표시 글(바뀐 Die) · 사람이 고른 색 미리보기(12-01 소유자)
    const own=[...el.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent).join('').trim();
    const text=!!own||el.matches(TEXT_INPUT);
    // 글자로 그린 아이콘(DESIGN.md 9절 — 글자 단계 밖): 글자 · 숫자 없는 1 ~ 2글자(›, ✓, 이모지) 또는 아이콘 칸 클래스
    const icon=(!!own&&[...own].length<=2&&!/[A-Za-z0-9가-힣]/.test(own))||[...el.classList].some(c=>/icon|symbol|(^|-)ic$/.test(c));
    box(cs,sel,{text,skipColors,isSvg,icon,visualHint:/^(IMG|VIDEO|INPUT|SELECT|TEXTAREA|BUTTON|IFRAME)$/.test(tag)});
    if(isSvg&&/^(rect|line|circle|ellipse|path|polyline|polygon)$/i.test(tag)){   // 그래프 도형: 칠 = 배경색, 선 = 테두리색
      if(!/^(line|polyline)$/i.test(tag)&&cs.fill&&cs.fill!=='none'&&!/^url/.test(cs.fill)&&parseFloat(cs.fillOpacity)!==0)color('bg',cs.fill,sel,skipColors);   // 선에는 칠이 안 그려짐
      if(cs.stroke&&cs.stroke!=='none'&&!/^url/.test(cs.stroke)&&parseFloat(cs.strokeWidth)>0)color('border',cs.stroke,sel,skipColors)}
    for(const pe of ['::before','::after']){const p=getComputedStyle(el,pe);if(!p.content||p.content==='none'||p.content==='normal'||p.display==='none')continue;
      const t=/^["'](.+)["']$/.exec(p.content),pt=t?t[1].trim():'';box(p,sel+pe,{text:!!pt,skipColors,isSvg:false,visualHint:false,icon:!!pt&&[...pt].length<=2&&!/[A-Za-z0-9가-힣]/.test(pt)})}
    if(el.matches('input[placeholder]:placeholder-shown,textarea[placeholder]:placeholder-shown')){const p=getComputedStyle(el,'::placeholder');color('color',p.color,sel+'::placeholder',skipColors)}
    // 가로 넘침
    if(!isSvg&&el.clientWidth>0&&el.scrollWidth>el.clientWidth+1){const ox=cs.overflowX;
      CUR.over.push({sel,px:el.scrollWidth-el.clientWidth,kind:ox==='auto'||ox==='scroll'?'가로 스크롤':ox==='hidden'||ox==='clip'?(cs.textOverflow==='ellipsis'?'잘림(…)':'잘림'):'밖으로 넘침'})}
  }
  function walk(rootNode,host,inMain){for(const el of rootNode.querySelectorAll('*')){visit(el,host,inMain);if(el.shadowRoot)walk(el.shadowRoot,el.dataset&&el.dataset.title||el.tagName.toLowerCase(),inMain||!!el.closest('main'))}}
  walk(document,'',false);
  const se=document.scrollingElement||document.documentElement,pageOver=se.scrollWidth>window.innerWidth+1?se.scrollWidth-window.innerWidth:0;
  if(pageOver)MAIN.over.unshift({sel:'(페이지 전체 — 창에 가로 스크롤)',px:pageOver,kind:'페이지 가로 밀림'});
  return {n:nEl,P:MAIN.P,over:MAIN.over,chrome:CHROME,excl};
}

// ── 앱 띄우기 · 화면 돌기 ────────────────────────────────────────────────────
const fixture=await mkdtemp(join(tmpdir(),'para-audit-'));
const python=process.env.CODEX_PRIMARY_RUNTIME_PYTHON||'python';
execFileSync(python,[join(root,'tests/desktop_browser_fixture.py'),'init',fixture]);
const engine=spawn(python,[join(root,'tests/desktop_browser_fixture.py'),'web',fixture],{cwd:root,stdio:['pipe','pipe','pipe']});
let appUrl;const ready=new Promise(res=>createInterface({input:engine.stdout}).on('line',l=>{try{const m=JSON.parse(l);if(m.url){appUrl=m.url;res()}}catch{}}));
const browser=await chromium.launch({headless:true});
const screens=[];   // [{name, edition, widths:{1100:{…},…}}]

async function settle(page,ms=450){
  await page.waitForFunction(()=>!document.body.innerText.includes('불러오는 중'),null,{timeout:8000}).catch(()=>{});
  // 보이는 Defect 칸은 겉모습(para-skin)을 넣을 때까지(.ready)
  await page.waitForFunction(()=>[...document.querySelectorAll('.dfx-host')].every(h=>!h.checkVisibility()||h.classList.contains('ready')),null,{timeout:30000}).catch(()=>{});
  await wait(ms);
}
/** 색 대비 — axe color-contrast. 화면 CSP 와 상관없이 CDP 로 axe 를 넣는다(page.evaluate). 제외 = Recipe 비교표 · canvas · 화면 읽기 전용 */
async function contrastOf(page,scope){
  if(!(await page.evaluate(()=>!!window.axe)))await page.evaluate(axeSrc);
  return page.evaluate(async scope=>{
    const EX=[['.comparison-viewport'],['canvas'],['.sr-only'],['tr.muted'],['.c-drop']],ctx=scope?{include:[[scope]],exclude:EX}:{exclude:EX};
    const r=await window.axe.run(ctx,{runOnly:{type:'rule',values:['color-contrast']},elementRef:true,resultTypes:['violations','incomplete']});
    const sel=el=>{const parts=[];let cur=el;for(let i=0;i<3&&cur&&cur.nodeType===1;i++){if(cur.id&&/^[A-Za-z][\w-]*$/.test(cur.id)){parts.unshift('#'+cur.id);break}
        const cls=[...cur.classList].filter(c=>/^[A-Za-z_][\w-]*$/.test(c)).slice(0,2);parts.unshift(cur.tagName.toLowerCase()+(cls.length?'.'+cls.join('.'):''));cur=cur.parentElement}
      const h=el.getRootNode&&el.getRootNode().host;return (h?`[${h.dataset&&h.dataset.title||h.tagName.toLowerCase()}] `:'')+parts.join(' > ')};
    const out={v:[],inc:{}};
    for(const v of r.violations)for(const n of v.nodes){const d=(n.any[0]||{}).data||{};
      out.v.push({sel:sel(n.element),fg:d.fgColor,bg:d.bgColor,ratio:d.contrastRatio,exp:+String(d.expectedContrastRatio||'').replace(':1',''),px:d.fontSize,w:d.fontWeight,text:(n.element.textContent||'').trim().replace(/\s+/g,' ').slice(0,24)})}
    for(const v of r.incomplete)for(const n of v.nodes){const d=(n.any[0]||{}).data||{},k=d.messageKey||'기타',exp=+String(d.expectedContrastRatio||'').replace(':1','');
      // 한 글자 숫자(예: 큰 숫자 '0')는 axe 가 판정 보류 — 색이 다 읽혔고 계산값이 기준 밑이면 부족으로 센다
      if(k==='shortTextContent'&&d.contrastRatio&&exp&&d.contrastRatio<exp){out.v.push({sel:sel(n.element),fg:d.fgColor,bg:d.bgColor,ratio:d.contrastRatio,exp,px:d.fontSize,w:d.fontWeight,text:(n.element.textContent||'').trim().slice(0,24),short:true});continue}
      out.inc[k]=(out.inc[k]||0)+1}
    return out},scope||'');
}
async function audit(page,name,edition,scope='',allMain=false){
  const rec={name,edition,widths:{}};
  for(const w of WIDTHS){
    await page.setViewportSize({width:w,height:HEIGHT});await settle(page,500);
    await page.mouse.move(2,HEIGHT-2);   // 마우스 올림(hover) 색이 끼지 않게
    await page.evaluate(()=>{let a=document.activeElement;while(a&&a.shadowRoot&&a.shadowRoot.activeElement)a=a.shadowRoot.activeElement;a&&a.blur&&a.blur()});
    await wait(260);
    rec.widths[w]=await page.evaluate(collect,{palette:TK.palette,overlays:TK.overlays,sizes:Object.values(TK.sizes),radii:Object.values(TK.radii),mach:TK.mach,scope,allMain});
    if(shotDir){const n=String(screens.length+1).padStart(2,'0'),file=`${n}_${(edition==='mini'?'Mini_':'')+name.replace(/[^\w가-힣]+/g,'_').replace(/^_|_$/g,'')}_${w}.jpg`;
      await mkdir(shotDir,{recursive:true});const tgt=scope?page.locator(scope).first():null;
      try{if(tgt&&await tgt.count())await tgt.screenshot({path:join(shotDir,file),type:'jpeg',quality:80});
        else{const h=await page.evaluate(()=>document.documentElement.scrollHeight);await page.screenshot({path:join(shotDir,file),type:'jpeg',quality:80,fullPage:true,...(h>3200?{clip:{x:0,y:0,width:w,height:3200}}:{})})}
        shotList.push({screen:name,edition,width:w,file})}catch(e){log('shot: '+e.message)}}
  }
  await page.setViewportSize({width:1280,height:HEIGHT});
  if(CONTRAST){await settle(page,300);try{rec.contrast=await contrastOf(page,scope)}catch(e){rec.contrast={err:String(e.message).split('\n')[0],v:[],inc:{}}}}
  screens.push(rec);log(`${edition==='mini'?'[Mini] ':''}${name}  (${WIDTHS.map(w=>rec.widths[w].n).join(' / ')} 요소)`);
}
async function open(url,bannerName){
  const page=await browser.newPage({viewport:{width:1280,height:HEIGHT}});
  await page.goto(url);
  await page.getByText('로컬 엔진 연결됨',{exact:true}).waitFor({timeout:30000});
  const banner=page.locator('dialog.update-banner');
  try{await banner.getByRole('button',{name:'나중에'}).waitFor({timeout:8000});if(bannerName)await audit(page,bannerName,'full','dialog.update-banner');
    await banner.getByRole('button',{name:'나중에'}).click({timeout:8000});await banner.waitFor({state:'detached'})}catch{}
  return page;
}
const visibleButtons=(page,scope)=>page.evaluate(s=>[...document.querySelectorAll(s)].filter(b=>b.checkVisibility()).map(b=>b.innerText.trim()).filter(Boolean),scope);
/** main 안의 보이는 탭을 탭 줄(tablist)마다 묶어 DOM 순서로(light DOM 만 — Defect 칸 안은 그 화면이 따로 다룸). 바깥 줄이 먼저 나온다. */
const visibleTabGroups=page=>page.evaluate(()=>{const g=new Map();
  for(const t of document.querySelectorAll('main [role=tab]')){if(!t.checkVisibility()||t.closest('.dfx-host'))continue;const name=t.innerText.trim();if(!name)continue;
    const k=t.closest('[role=tablist]')||t.parentElement;if(!g.has(k))g.set(k,[]);g.get(k).push(name)}
  return [...g.values()]});
/** 보이는 탭 누르기 — 이름 = 탭 글 전체 또는 첫 줄(설명 줄이 붙은 탭) */
async function clickTab(page,name){
  const ok=await page.evaluate(n=>{const t=[...document.querySelectorAll('main [role=tab]')].find(t=>t.checkVisibility()&&!t.closest('.dfx-host')&&(t.innerText.trim()===n||t.innerText.trim().split('\n')[0].trim()===n));if(t){t.click();return true}return false},name);
  if(ok)await settle(page);return ok;
}
const tabLabel=t=>t.split('\n')[0].trim();
/** 탭이 있으면 탭마다(새로 나타난 탭은 한 단계 더 — 3단까지), 없으면 지금 화면 하나 */
async function walkTabs(page,path,edition,known=new Set(),depth=0,hooks={}){
  const tabs=depth<3?((await visibleTabGroups(page)).map(g=>g.filter(t=>!known.has(t))).find(g=>g.length)||[]):[];
  if(!tabs.length){await audit(page,path.join(' › '),edition);if(hooks[path.at(-1)])await hooks[path.at(-1)](page,path,edition);return}
  const next=new Set([...known,...tabs]);
  for(const t of tabs){if(!(await clickTab(page,t)))continue;await walkTabs(page,[...path,tabLabel(t)],edition,next,depth+1,hooks)}
}

// 자료가 있어야 보이는 화면(조사 결과 · Defect 목록 · 맵 편집기)
async function batchRun(page,path,edition){
  await audit(page,[...path,'조사 범위(조사 전)'].join(' › '),edition);
  try{
    await page.getByRole('button',{name:'조사 시작 →'}).click();
    await page.locator('.toast').filter({hasText:'조사를 완료했습니다.'}).waitFor({timeout:120000});
    await page.locator('.toast').first().waitFor({state:'detached',timeout:12000}).catch(()=>{});
  }catch(e){log('batch: '+e.message)}
  await walkTabs(page,path,edition,new Set(),0,{});
  // 가동률 › 24시간 시간표(분절 단추라 탭 돌기에서 안 열림 — 작업자 중단 · 유휴 색이 보이는 곳)
  try{
    await clickTab(page,'가동률 조사 및 분석');await clickTab(page,'가동률');
    const up=page.locator('section.panel.tabpanel').filter({hasText:'호기는 얼마나 바빴고'}).first();
    await up.getByRole('button',{name:'24시간 시간표',exact:true}).first().click();await settle(page);
    await audit(page,[...path,'가동률 조사 및 분석','가동률','24시간 시간표'].join(' › '),edition);
    await up.getByRole('button',{name:'시간 구성',exact:true}).first().click();await settle(page);
  }catch(e){log('util 24h: '+e.message)}
  try{
    await clickTab(page,'가동률 조사 및 분석');await clickTab(page,'Lot 추적');
    const lot=page.locator('.bv tbody tr.clickable').first();
    if(await lot.count()){await lot.click();await page.locator('dialog.lotwin[open]').waitFor({timeout:5000});
      await audit(page,[...path,'Lot 창(창 안만)'].join(' › '),edition,'dialog.lotwin[open]');await page.keyboard.press('Escape');await settle(page)}
  }catch(e){log('lot window: '+e.message)}
  // Batch Report 찾기 · 취합 2/4 ~ 4/4(조사로 만든 로컬 캐시에서 — 장비 접근 없음, tools/test_desktop_ui.mjs 와 같은 순서)
  try{
    await clickTab(page,'Batch Report 찾기 · 취합');
    const only=page.getByLabel('캐시에서만 찾기',{exact:true});if(await only.count()&&!(await only.isChecked()))await only.check();
    await page.getByLabel('Batch Report 키워드').fill('BatchReport_00');await page.getByRole('button',{name:'검색 →'}).click();
    await page.getByRole('table',{name:'찾은 Batch Report 목록'}).waitFor({timeout:60000});await settle(page);
    await audit(page,[...path,'Batch Report 찾기 · 취합','2/4 찾은 파일'].join(' › '),edition);
    await page.getByRole('button',{name:'보이는 것 모두 고르기',exact:true}).click();await page.getByRole('button',{name:'고른 Batch Report 읽기 →'}).click();
    await page.locator('.groups .group').first().waitFor({timeout:60000});await settle(page);
    await audit(page,[...path,'Batch Report 찾기 · 취합','3/4 Lot 고르기'].join(' › '),edition);
    await page.locator('.group .gh input[type=checkbox]').first().check();await page.getByRole('button',{name:'선택한 Batch Report 취합 →'}).click();
    await page.locator('.stamp').filter({hasText:'최신 스캔 자동'}).waitFor({timeout:60000});await settle(page);
    await audit(page,[...path,'Batch Report 찾기 · 취합','4/4 취합 결과'].join(' › '),edition);
  }catch(e){log('batch find: '+e.message)}
}
/** TB500 Review 조회 — 조회 결과 · Lot History 창 · Batch Report 창(tools/test_desktop_ui.mjs 와 같은 가짜 Conder Scan 폴더 · 로컬 캐시) */
async function tb500Run(page,path,edition){
  await audit(page,[...path,'조회 전'].join(' › '),edition);
  try{
    const conder=join(fixture,'conder','129. 4DT-TB500-H-M1'),lot=join(conder,'976. TB500.INT1041 (CMS)');
    // Layer 여럿(RDL4 · PIDS3 · RDL1) · 호기 여럿(AOI-21 · AOI-22 · AOI-05) · KLA(PIDS3) · 재스캔 종류 · 작업자 중단이 화면에 나오게(12-01, 색 확인용)
    for(const [d,f] of [['1. RDL4','TB500_a.jpg'],['1-1. RDL4_재리뷰','m1.txt'],['3. PIDS3','KLA1_1_2_3_4.jpg'],['7. RDL1','TB500_RDL1 - Multi_x.jpg'],['7-1. RDL1_재스캔','TB500_RDL1 - Multi_y.jpg'],['★ 메모','x.txt']]){await mkdir(join(lot,d),{recursive:true});await writeFile(join(lot,d,f),'x')}
    const cache=join(fixture,'local','배치분석','누적');await mkdir(cache,{recursive:true});
    const file='R_TB500_LIVE_RDL1_0122_Setup1_CMS-RDL1_26-Oct-20_(09.10.00)_BatchReport.htm';   // 긴 Job 이 칸 안에서 어떻게 줄바꿈되는지 보이게
    const br=async(machine,file,start,job,sm,pf)=>writeFile(join(cache,machine+'_audit_tb500.json'),JSON.stringify({schema:1,machine,folder:join(fixture,machine,'Reports'),
      entries:{[file]:{signature:[1,1],digest:'x'.repeat(64),report:{file_name:file,metadata:[['Batch Start',start],['Job/Setup',job+'/Setup1']],
        wafers:Array.from({length:25},(_,i)=>({'Lot':sm,'Wafer ID':'W'+String(i).padStart(2,'0'),'Pass/Fail':pf(i),'Recipe(s)':job}))}}}}));
    await br('AOI-21',file,'20-Oct-26 09:10:00 AM','R_TB500_LIVE_RDL1_0122','CMS-RDL1',i=>i<3?'Scan 2D Error. Aborted.':'Pass');
    await br('AOI-05','TB500_RDL1-Multi_Setup1_CMS-RDL1_26-Oct-21_(14.20.00)_BatchReport.htm','21-Oct-26 02:20:00 PM','TB500_RDL1-Multi','CMS-RDL1',()=>'Pass');
    await br('AOI-22','TB500_RDL4-Multi_Setup1_CMS-RDL4_26-Oct-15_(10.05.00)_BatchReport.htm','15-Oct-26 10:05:00 AM','TB500_RDL4-Multi','CMS-RDL4',i=>i<10?'Pass':'Aborted.');
    await mkdir(join(fixture,'local','KLA캐시'),{recursive:true});
    await writeFile(join(fixture,'local','KLA캐시','KLA색인.json'),JSON.stringify({schema:1,updated_at:'2026-10-18 08:00:00',sources:[{machine:'KLA-03',path:join(fixture,'KLA-03'),backup:false,
      dates:{'2026-10-17':{mtime:0,read_at:'2026-10-18 08:00:00',lots:{'TB500.INT1041@6311':['2026-10-17-08-30_01','2026-10-17-08-30_02']}}}}]}));
    const t5=page.locator('section.tb5');
    await t5.getByLabel('Conder Scan 폴더').fill(conder);
    await writeFile(join(fixture,'pick_folder.txt'),conder);await t5.getByRole('button',{name:'폴더 고르기',exact:true}).click();
    await page.locator('.toast').filter({hasText:'Conder Scan 폴더를 바꿨습니다'}).waitFor({timeout:15000}).catch(()=>{});
    await rm(join(fixture,'pick_folder.txt'),{force:true});
    await t5.getByLabel('Lot 목록').fill('TB500.INT1041\nTB500.INT948');
    await t5.getByRole('button',{name:/^조회 \(2\)$/}).click();
    await t5.locator('table.tb5-table tbody tr').nth(3).waitFor({timeout:60000});await settle(page);
    await audit(page,[...path,'조회 결과'].join(' › '),edition);
    await t5.locator('tr',{hasText:'7. RDL1'}).getByRole('button',{name:'Lot History',exact:true}).click();
    const h=page.locator('dialog.tb5-win[open]').first();await h.locator('li.tb5-hrow').first().waitFor({timeout:15000});
    await h.getByRole('button',{name:/^전체 \d+$/}).click().catch(()=>{});   // Layer · 호기 · KLA 가 다 보이게
    await h.locator('details.tb5-vgrp > summary').click().catch(()=>{});await settle(page);
    await audit(page,[...path,'Lot History 창(창 안만)'].join(' › '),edition,'dialog.tb5-win[open]:has(.tb5-hrow)');
    await h.getByRole('button',{name:file,exact:true}).click();
    await page.locator('dialog.tb5-win[open] .tb5-wafers').waitFor({timeout:15000});await settle(page);
    await audit(page,[...path,'Batch Report 창(창 안만)'].join(' › '),edition,'dialog.tb5-win[open]:has(.tb5-wafers)');
    for(let i=0;i<2;i++)await page.locator('dialog.tb5-win[open]').last().getByRole('button',{name:'닫기',exact:true}).click().catch(()=>{});
  }catch(e){log('tb500: '+e.message)}
}
const DEFECT_HOOKS={
  async 'Defect 분류'(page,path,edition){
    const wz=page.locator('.dfx-host[data-title="Defect 분류"]');
    try{
      await writeFile(join(fixture,'pick_folder.txt'),join(fixture,'defect','RCP'));
      await wz.locator('#bigAdd').click();await wz.locator('#bigMsg',{hasText:/Slot 1개/}).waitFor({timeout:30000});
      await audit(page,[...path,'5-1 목록(자료 있음)'].join(' › '),edition);
      await wz.locator('#toB2').click();await wz.locator('#b5p2:not([hidden])').waitFor();await wz.locator('#b5pairSt .msg').first().waitFor({timeout:30000});
      await audit(page,[...path,'5-2 결과 목록'].join(' › '),edition);
      await wz.locator('#toB3').click();await wz.locator('#b5p3:not([hidden])').waitFor();
      await audit(page,[...path,'5-3 사진 정밀 조사 · 리스트'].join(' › '),edition);
      await wz.locator('[data-v5="grid"]').click();await settle(page);
      await audit(page,[...path,'5-3 사진 정밀 조사 · 격자 구조'].join(' › '),edition);
      await wz.locator('[data-v5="one"]').click();
    }catch(e){log('defect big: '+e.message)}
  },
  async 'Defect Map'(page,path,edition){
    const dg=page.locator('.dfx-host[data-title="Defect Map"]');
    try{
      await writeFile(join(fixture,'pick_folder.txt'),join(fixture,'defect','RCP','SETUP1','LOT_A'));
      await dg.locator('#addBtn').click();
      await page.waitForFunction(()=>{const h=document.querySelector('.dfx-host[data-title="Defect Map"]');return !!(h&&h.__dfx&&h.__dfx.win.__cw&&h.__dfx.win.__cw.state.scans.length)},null,{timeout:30000});
      await audit(page,[...path,'Step 1 (Lot 1개 넣음)'].join(' › '),edition);
      await dg.locator('#to2').click();await settle(page);await audit(page,[...path,'Step 2'].join(' › '),edition);
      await dg.locator('#runBtn').click();
      await page.waitForFunction(()=>{const h=document.querySelector('.dfx-host[data-title="Defect Map"]');return !!(h&&h.__dfx&&h.__dfx.win.__cw.state.cmp)},null,{timeout:30000});
      await dg.locator('nav button[data-step="3"]').click();await dg.locator('#setPick input').first().check();await dg.locator('#vennBtn').click();
      await dg.locator('#p3List .br').first().waitFor({timeout:30000});await settle(page);
      await audit(page,[...path,'Step 3 (영역 · 목록 · 최종 목록)'].join(' › '),edition);
      await dg.locator('nav button[data-step="4"]').click();await settle(page);
      await audit(page,[...path,'Step 4'].join(' › '),edition);
    }catch(e){log('defect map: '+e.message)}
  },
};
async function waferMapEditor(page,path,edition){
  await audit(page,[...path,'폴더'].join(' › '),edition);
  try{
    const maps=join(fixture,'audit_maps');await mkdir(maps,{recursive:true});
    const n=24,rows=[];for(let r=0;r<n;r++){const row=[];for(let c=0;c<n;c++){const dx=c-(n-1)/2,dy=r-(n-1)/2;row.push(dx*dx+dy*dy>(n/2)*(n/2)?'___':((r*3+c)%11===0?'003':'000'))}rows.push('RowData:'+row.join(' '))}
    await writeFile(join(maps,'W01.txt'),['WAFER:W01','DEVICE:DEV-A','LOT:LOT01',`ROWCT:${n}`,`COLCT:${n}`,...rows].join('\r\n')+'\r\n');
    await page.locator('main input[aria-label="폴더 경로"]').first().fill(maps);await page.getByRole('button',{name:'맵 찾기',exact:true}).click();
    const list=page.getByRole('table',{name:'맵 목록'});await list.waitFor({timeout:15000});await settle(page);
    await audit(page,[...path,'맵 목록'].join(' › '),edition);
    await list.locator('tr',{hasText:'W01'}).getByRole('button',{name:'열기'}).click();
    await page.getByLabel('Wafer Map 편집',{exact:true}).waitFor({timeout:15000});await settle(page);
    await audit(page,[...path,'편집'].join(' › '),edition);
    await page.getByRole('button',{name:'💾 저장'}).first().click();const dlg=page.getByRole('dialog',{name:'저장'});await dlg.waitFor({timeout:5000});
    await audit(page,[...path,'저장 창(창 안만)'].join(' › '),edition,'[role=dialog][aria-label="저장"]');
    await dlg.getByLabel('다른 폴더').check();await dlg.getByLabel('저장 폴더').fill(join(fixture,'audit_maps_out'));await dlg.getByRole('button',{name:'💾 저장'}).click();
    await page.getByLabel('수정 맵',{exact:true}).waitFor({timeout:15000});await settle(page);
    await audit(page,[...path,'비교'].join(' › '),edition);
    await page.getByRole('button',{name:/처음 화면으로|목록으로/}).first().click({timeout:3000}).catch(()=>{});
  }catch(e){log('wafer map: '+e.message)}
}
/** 단추를 눌러야 뜨는 창 · 단계(12-01 넓힘, 소유자 '1번') — tools/test_desktop_ui.mjs 와 같은 순서 · 같은 시험 자료. 하나가 실패해도 다음 것은 계속. 전체 판만. */
const DLG='dialog[open]';
async function step(label,fn){try{await fn()}catch(e){log(label+': '+String(e.message).split('\n')[0])}}
async function closeDlg(page){await page.locator(DLG).last().getByRole('button',{name:'닫기',exact:true}).click({timeout:3000}).catch(()=>page.keyboard.press('Escape'));await settle(page)}
async function goto(page,top,f){await page.locator('.vendor-tabs').getByRole('button',{name:top,exact:true}).click();await settle(page);
  if(f){await page.locator('.navigation').getByRole('button',{name:f,exact:true}).click();await settle(page)}}
async function extras(page){
  const E='full',B=(...a)=>['CAMTEK','Batch Report 분석',...a].join(' › ');
  await goto(page,'CAMTEK','Batch Report 분석');await clickTab(page,'가동률 조사 및 분석');
  await step('lot criteria',async()=>{await page.getByRole('button',{name:'Lot 판정 기준',exact:true}).click();await page.locator(DLG).getByText('Lot 코드',{exact:true}).waitFor({timeout:5000});
    await audit(page,B('Lot 판정 기준 창(창 안만)'),E,DLG);await closeDlg(page)});
  await step('lot lists',async()=>{await clickTab(page,'Lot 추적');const kpi=page.locator('.kpib button');
    await kpi.nth(1).click();await settle(page);await audit(page,B('Lot 추적 · Batch Report 목록'),E);
    await page.locator('.tabpanel tbody tr').first().click();await page.locator(DLG).waitFor({timeout:5000});await audit(page,B('Batch Report 원문 창(창 안만)'),E,DLG);await closeDlg(page);
    for(const [i,n] of [[2,'재스캔으로 완료'],[3,'Pass하지 못한 Lot'],[4,'중복 Scan']])if(await kpi.nth(i).count()){await kpi.nth(i).click();await settle(page);await audit(page,B('Lot 추적 · '+n+' 목록'),E)}
    await kpi.nth(0).click();await settle(page)});
  await step('stop reasons',async()=>{await page.getByRole('button',{name:/작업자 중단 \d+건/}).click();await settle(page);
    await page.locator('.card2').getByRole('button',{name:'Defect 과다 판정 기준 · 목록 보기'}).click();await page.locator('#defTitle').waitFor({timeout:5000});
    await audit(page,B('Defect 과다 판정 창(창 안만)'),E,'dialog[open]:has(#defTitle)');await closeDlg(page);
    await page.getByRole('button',{name:/^Error \d+/}).click();const rz=page.getByRole('group',{name:'멈춘 이유 필터'});
    await rz.getByRole('button',{name:'호기별 표',exact:true}).click();await page.locator('table.rz-grid').waitFor({timeout:5000});await settle(page);
    await audit(page,B('Lot 추적 · 멈춘 이유 호기별 표'),E);await rz.getByRole('button',{name:'목록',exact:true}).click();await settle(page)});
  await step('util windows',async()=>{await clickTab(page,'가동률');await page.getByRole('button',{name:'가동률 설명',exact:true}).click();await page.locator('dialog.qhelp[open]').waitFor({timeout:5000});
    await audit(page,B('가동률 설명 창(창 안만)'),E,'dialog.qhelp[open]');await closeDlg(page);
    await page.getByRole('button',{name:'기간별',exact:true}).click();await page.locator('.prow:not(.head)').first().click();await page.locator('dialog.lotwin[open]').waitFor({timeout:5000});
    await audit(page,B('가동률 기간 상세 창(창 안만)'),E,'dialog.lotwin[open]');await closeDlg(page)});
  await step('wph views',async()=>{await clickTab(page,'WPH · 생산능력');await page.locator('.caprow').first().waitFor({timeout:5000});
    const rsel=page.locator('select').filter({has:page.locator('optgroup')});await rsel.selectOption({index:1});await page.locator('.caprow.sel').waitFor({timeout:5000});await settle(page);
    await audit(page,B('WPH · 레시피 고름'),E);await rsel.selectOption({index:0});
    await page.getByRole('button',{name:'호기 × 레시피 표',exact:true}).click();await settle(page);await audit(page,B('WPH · 호기 × 레시피 표'),E);
    await page.locator('tr.total').first().click();await page.locator('dialog.lotwin[open]').waitFor({timeout:5000});await audit(page,B('WPH 레시피 상세 창(창 안만)'),E,'dialog.lotwin[open]');await closeDlg(page);
    await page.getByRole('button',{name:'기간별 추이',exact:true}).click();await page.locator('svg[aria-label="기간별 실제 WPH"]').waitFor({timeout:5000});await settle(page);
    await audit(page,B('WPH · 기간별 추이'),E);await page.getByRole('button',{name:'레시피 비교',exact:true}).click().catch(()=>{})});
  await step('recipe compare',async()=>{await clickTab(page,'레시피 비교');await page.getByRole('button',{name:/A에 넣기$/}).first().click();await page.locator('.cmp-box.a .chip').first().waitFor({timeout:5000});
    const b=page.getByRole('button',{name:/B에 넣기$/});if(await b.count()>1)await b.nth(1).click();await settle(page);
    const go=page.getByRole('button',{name:'비교 →'});if(await go.isEnabled())await go.click();await settle(page,900);
    await audit(page,B('레시피 비교 · 그룹 넣음'),E);
    const sv=page.getByRole('button',{name:'HTML로 저장 (원문 포함)'});if(await sv.count()){await sv.click();await page.locator('.toast').filter({hasText:'비교 결과를 HTML로 저장했습니다'}).waitFor({timeout:15000}).catch(()=>{})}
    await page.getByRole('button',{name:'비우기',exact:true}).first().click().catch(()=>{})});
  await step('dev mode',async()=>{await goto(page,'설정');await clickTab(page,'정보');await page.getByLabel('개발자 기능',{exact:true}).check();
    await goto(page,'CAMTEK','Batch Report 분석');await clickTab(page,'가동률 조사 및 분석');await clickTab(page,'Lot 추적');await page.locator('.devbar').waitFor({timeout:5000});
    await audit(page,B('Lot 추적 (개발자 기능 켬)'),E);
    await page.locator('.bv tbody tr.clickable').first().click();await page.locator('dialog.lotwin[open]').waitFor({timeout:5000});
    await audit(page,B('Lot 창 (개발자 기능 켬, 창 안만)'),E,'dialog.lotwin[open]');await closeDlg(page);
    await goto(page,'설정');await clickTab(page,'정보');await page.getByLabel('개발자 기능',{exact:true}).uncheck()});
  await step('tour',async()=>{await goto(page,'설정');await page.getByRole('button',{name:'초기 설정 튜토리얼',exact:true}).click();const tb=page.locator('.tour-bubble');
    for(let i=0;i<3;i++){await tb.getByRole('button',{name:'다음 →'}).click();await wait(400)}await settle(page,700);
    await audit(page,'설정 › 튜토리얼 말풍선(말풍선만)',E,'.tour-bubble');await page.keyboard.press('Escape');await tb.waitFor({state:'detached'}).catch(()=>{})});
  await step('recipe color',async()=>{await goto(page,'CAMTEK','Recipe 관리');await clickTab(page,'Recipe 값 확인');
    await page.getByRole('button',{name:'Min Defect Bright 0 색상 변경',exact:true}).click();await page.locator(DLG).waitFor({timeout:5000});
    await audit(page,'CAMTEK › Recipe 관리 › 색상 변경 창(창 안만)',E,DLG);await page.keyboard.press('Escape');await settle(page)});
  const C=(...a)=>['CAMTEK','Commonality 조사',...a].join(' › ');
  await step('commonality',async()=>{await goto(page,'CAMTEK','Commonality 조사');
    await page.locator('.cm-file input').first().check();await page.getByRole('button',{name:'선택 결과 비교 ▶',exact:true}).click();
    await page.locator('.cm-outlier').first().waitFor({timeout:15000});await settle(page);await audit(page,C('저장 결과 비교'),E);
    await page.getByRole('button',{name:'📂 계획 엑셀 불러오기',exact:true}).click();await page.getByText('계획 3행을 불러왔습니다',{exact:false}).waitFor({timeout:15000});await settle(page);
    await audit(page,C('계획 불러옴'),E);
    await page.getByLabel('2행 선택').check();await page.getByLabel('3행 선택').check();await page.getByRole('button',{name:'선택 삭제 (2)',exact:true}).click();
    await page.getByLabel('1행 디바이스명').fill('DEVA-1');await page.getByLabel('1행 공정번호').fill('6321');await page.getByLabel('1행 S/M').fill('HPG');
    if(!(await page.getByLabel('1행 이슈 Lot').isChecked()))await page.getByLabel('1행 이슈 Lot').check();
    await page.getByRole('button',{name:'S/M 폴더 찾기 ▶',exact:true}).click();await page.getByText('HPG · 이슈 Lot',{exact:true}).waitFor({timeout:15000});await settle(page);
    await audit(page,C('S/M 폴더 찾음'),E);
    await page.getByLabel('HPG 슬롯 CX02').check();await page.getByRole('button',{name:'안전 복사 ▶',exact:true}).click();await page.getByLabel('안전 복사 위치').waitFor({timeout:30000});await settle(page);
    await audit(page,C('안전 복사'),E);
    await page.getByLabel(/조사 제목/).fill('PI3');await page.getByRole('button',{name:'변환계수 확인 ▶',exact:true}).click();await page.getByText('[PI3] 변형별 변환계수').waitFor({timeout:15000});
    await page.getByRole('button',{name:'양식 편집 ▶',exact:true}).click();await page.locator('.zone-tabs [role=tab]').first().waitFor({timeout:15000});await settle(page);
    await audit(page,C('양식 편집'),E)});
  const R=(...a)=>['CAMTEK','Recipe 관리',...a].join(' › ');
  await step('recipe form',async()=>{await goto(page,'CAMTEK','Recipe 관리');await clickTab(page,'Recipe 양식 편집하기');
    await page.locator('select:not([hidden] *)').first().selectOption('PI2');
    await page.waitForFunction(()=>[...document.querySelectorAll('button')].some(b=>b.textContent.includes('엑셀 원본 열기')&&!b.disabled),null,{timeout:15000});
    await page.locator('.stepnav:not([hidden] *)').getByRole('button',{name:'원본 열기 ▶',exact:true}).click();await page.getByText('사용 3 / 전체 3',{exact:true}).waitFor({timeout:15000});await settle(page);
    await audit(page,R('Recipe 양식 편집하기','편집기'),E);
    await page.getByRole('button',{name:'확정 단계로 ▶',exact:true}).click();await page.locator('.hint:not([hidden] *)',{hasText:'기준 호기'}).first().waitFor({timeout:15000});await settle(page);
    await audit(page,R('Recipe 양식 편집하기','확정 단계'),E)});
  await step('recipe update',async()=>{await clickTab(page,'Recipe 업데이트');
    await page.locator('[role=group][aria-label="레시피"]:not([hidden] *)').locator('tr',{hasText:'PI2'}).click();
    await page.locator('[role=group][aria-label="호기"]:not([hidden] *)').getByLabel('AOI-01 선택').check();
    await page.getByRole('button',{name:'연결 확인 ▶',exact:true}).click();await page.getByText('이 장비들로만 업데이트를 진행할까요?',{exact:false}).waitFor({timeout:30000});await settle(page);
    await audit(page,R('Recipe 업데이트','연결 확인'),E);
    await page.getByRole('button',{name:'이 호기들로 수집 시작 ▶',exact:true}).click();const ask=page.locator(DLG);await ask.getByText('AOI-01 · 레시피 ↔ Job 폴더').waitFor({timeout:30000});
    await audit(page,R('Recipe 업데이트','Job 폴더 질문 창(창 안만)'),E,DLG);
    await ask.getByRole('button',{name:'확인하고 계속',exact:true}).click();await page.getByText('결과 확인',{exact:true}).waitFor({timeout:30000});
    const m=page.getByRole('button',{name:'매칭 확인 ▶',exact:true});await m.waitFor({timeout:5000}).catch(()=>{});if(await m.isVisible())await m.click();
    await page.getByRole('button',{name:'취합 저장 ▶',exact:true}).waitFor({timeout:30000});await settle(page);await audit(page,R('Recipe 업데이트','미리보기'),E);
    const keep=page.getByLabel('그래도 포함');if(await keep.count())await keep.first().check();
    await page.getByRole('button',{name:'취합 저장 ▶',exact:true}).click();await page.locator('.update-result tbody tr').first().waitFor({timeout:30000});await settle(page);
    await audit(page,R('Recipe 업데이트','결과'),E);await page.getByRole('button',{name:'⟲ 처음으로',exact:true}).click().catch(()=>{})});
  await step('watch wizard',async()=>{await goto(page,'CAMTEK','자동 분석 및 취합');await clickTab(page,'파라미터 자동 분석 및 취합');
    const pw=page.locator('section.panel',{has:page.getByRole('heading',{name:'파라미터 자동 분석 및 취합'})});
    await pw.getByRole('button',{name:'다음 ▶',exact:true}).click();const conn=pw.locator('[role=group][aria-label="연결 확인 호기"]');
    await conn.getByLabel('AOI-01 선택').check();await pw.getByRole('button',{name:/선택 호기 연결 확인/}).click();await conn.getByText('✓ 연결됨').first().waitFor({timeout:30000});await settle(page);
    await audit(page,'CAMTEK › 자동 분석 및 취합 › 파라미터 › ② 장비 연결 확인',E);
    await pw.getByRole('button',{name:'다음 ▶',exact:true}).click();await settle(page);await audit(page,'CAMTEK › 자동 분석 및 취합 › 파라미터 › ③ 대상',E);
    await clickTab(page,'Commonality 자동 분석 및 취합 (여러 호기 무인)');
    const cw=page.locator('section.panel',{has:page.getByRole('heading',{name:'Commonality 자동 분석 및 취합 (여러 호기 무인)'})});
    await cw.getByRole('button',{name:'다음 ▶',exact:true}).click();await cw.locator('[role=group][aria-label="분석 및 취합 호기"]').waitFor({timeout:5000});await settle(page);
    await audit(page,'CAMTEK › 자동 분석 및 취합 › Commonality › ② 호기',E)});
  await step('color gray',async()=>{await goto(page,'CAMTEK','Defect 분석');await clickTab(page,'Color·Gray 매칭');
    const cg=page.locator('section.panel',{has:page.getByRole('heading',{name:'Color · Gray 매칭'})});
    await cg.getByLabel('Lot 또는 Wafer 폴더').fill(join(fixture,'cglot'));await cg.getByRole('button',{name:'Wafer 찾기'}).click();
    await cg.locator('[role=group][aria-label="처리할 Wafer"]').getByText('2개 선택').waitFor({timeout:15000});await settle(page);
    await audit(page,'CAMTEK › Defect 분석 › Color·Gray 매칭 › Wafer 고르기',E);
    await cg.getByRole('button',{name:'다음 ▶',exact:true}).click();await settle(page);await audit(page,'CAMTEK › Defect 분석 › Color·Gray 매칭 › 저장 위치',E);
    await cg.getByRole('button',{name:'다음 ▶',exact:true}).click();await cg.getByLabel('실행 전 검토').waitFor({timeout:5000});await settle(page);
    await audit(page,'CAMTEK › Defect 분석 › Color·Gray 매칭 › 실행 검토',E);
    await cg.getByRole('button',{name:'▶ 처리 시작'}).click();await cg.getByLabel('Wafer별 결과').getByRole('row').nth(2).waitFor({timeout:60000});
    await cg.getByText('완료',{exact:true}).first().waitFor({timeout:60000});await settle(page);
    await audit(page,'CAMTEK › Defect 분석 › Color·Gray 매칭 › 처리 결과',E)});
  await step('kla',async()=>{const klaRoot=join(fixture,'J','2.K2');
    for(const d of ['2025-05-21/RINT63@6324/2025-05-21-09-08_16','2025-05-21/RINT63@6324/2025-05-21-09-30_2','2025-05-22/ABC11@1111/2025-05-22-02-00_1'])await mkdir(join(klaRoot,...d.split('/')),{recursive:true});
    const klaBackup=join(fixture,'K','KLA_backup','2.K2');await mkdir(join(klaBackup,'2025-04-01','RINT63@5555','2025-04-01-08-00_3'),{recursive:true});
    await goto(page,'설정');await clickTab(page,'AOI 장비 호기 루트');await clickTab(page,'KLA');const klaSet=page.locator('.kla-settings');
    await klaSet.getByLabel('장비 이름').fill('2.K2');await klaSet.getByLabel('장비 폴더').fill(klaRoot);await klaSet.getByRole('button',{name:'추가',exact:true}).click();
    await klaSet.getByRole('cell',{name:klaRoot,exact:true}).waitFor({timeout:10000});
    await klaSet.getByLabel('백업 폴더 장비').selectOption('2.K2');await klaSet.getByLabel('백업 폴더',{exact:true}).fill(klaBackup);await klaSet.getByRole('button',{name:'백업 폴더 등록',exact:true}).click();
    await klaSet.getByRole('cell',{name:klaBackup,exact:true}).waitFor({timeout:10000});await settle(page);
    await audit(page,'설정 › AOI 장비 호기 루트 › KLA (장비 · 백업 등록)',E);
    await goto(page,'KLA','KLA 자재 찾기');const kla=page.locator('section.kla');
    const only=kla.getByRole('checkbox',{name:'KLA 캐시에서만 찾기'});if(await only.isChecked())await only.uncheck();
    await kla.getByLabel(/Lot 키워드/).fill('rint63');await kla.getByRole('button',{name:'검색 →',exact:true}).click();await kla.getByText(/Lot 폴더 \d+개/).waitFor({timeout:15000});
    await kla.locator('tr.kla-row').first().click();await kla.locator('tr.kla-slot').first().waitFor({timeout:5000});await settle(page);
    await audit(page,'KLA › KLA 자재 찾기 › 찾기 결과',E)});
  // 저장 결과 HTML(조사 · 레시피 비교가 이 PC 로컬 폴더에 쓴 파일) — 파일을 열어 같은 방법으로 읽음, 지표 단추(.metricnav)마다 한 번 더
  await step('result html',async()=>{const files=[];const walkDir=async d=>{for(const e of await readdir(d,{withFileTypes:true})){const f=join(d,e.name);if(e.isDirectory())await walkDir(f);else if(e.name.endsWith('.html'))files.push(f)}};
    await walkDir(join(fixture,'local'));const seen=new Set();
    for(const f of files.sort()){const base=f.split(/[\\/]/).pop();if(seen.has(base))continue;seen.add(base);   // 같은 이름(조사를 두 번)은 한 번만
      const rp=await browser.newPage({viewport:{width:1280,height:HEIGHT}});
      try{await rp.goto(pathToFileURL(f).href);await settle(rp);await audit(rp,'결과 HTML › '+base,E,'',true);
        const n=await rp.locator('.metricnav .mbtn').count();
        for(let i=1;i<n;i++){const t=(await rp.locator('.metricnav .mbtn').nth(i).innerText()).trim();await rp.locator('.metricnav .mbtn').nth(i).click();await settle(rp);await audit(rp,'결과 HTML › '+base+' › '+t,E,'',true)}
      }catch(e){log('result '+base+': '+String(e.message).split('\n')[0])}finally{await rp.close()}}});
}
/** 한 판(전체 · Mini)의 모든 맨 위 탭 · 기능 탭 · 하위 탭 */
async function walkApp(page,edition){
  const tops=await visibleButtons(page,'.vendor-tabs button');
  for(const top of tops){
    await page.locator('.vendor-tabs').getByRole('button',{name:top,exact:true}).click();await settle(page);
    const feats=await visibleButtons(page,'.navigation button');
    if(!feats.length){if(top==='TB500 Review 조회'&&edition==='full')await tb500Run(page,[top],edition);else await walkTabs(page,[top],edition);continue}
    for(const f of feats){
      await page.locator('.navigation').getByRole('button',{name:f,exact:true}).click();await settle(page);
      const path=[top,f];
      if(f==='Batch Report 분석')await batchRun(page,path,edition);
      else if(f==='Wafer Map 수정하기'&&edition==='full')await waferMapEditor(page,path,edition);
      else await walkTabs(page,path,edition,new Set(),0,edition==='full'?DEFECT_HOOKS:{});
    }
  }
}

try{
  await Promise.race([ready,wait(30000).then(()=>{throw new Error('server did not start')})]);
  const page=await open(appUrl,'업데이트 알림 창(창 안만)');await walkApp(page,'full');await extras(page);await page.close();
  const mini=await open(appUrl+'&e=mini');await walkApp(mini,'mini');await mini.close();
}finally{await browser.close();engine.kill()}

// ── 정리 → audit.md ─────────────────────────────────────────────────────────
const PROPS=[['color','글자색'],['bg','배경색'],['border','테두리색'],['font','글자 크기'],['radius','모서리']];
const palList=Object.entries(TK.palette).map(([n,h])=>[n,h,[1,3,5].map(i=>parseInt(h.slice(i,i+2),16))]);
function nearest(prop,v,o){
  if(prop==='color'||prop==='bg'||prop==='border'){const c=o.rgb;let best=null;for(const [n,h,p] of palList){const d=Math.hypot(p[0]-c[0],p[1]-c[1],p[2]-c[2]);if(!best||d<best[1])best=[n,d,h]}
    return `${best[0]} ${best[2]} (거리 ${best[1].toFixed(0)})${o.tint?' · 팔레트 색 반투명':''}`}
  if(/%/.test(v))return 'r-circle 50%(원) 또는 px 토큰';const x=parseFloat(v);if(!Number.isFinite(x))return '—';
  const list=(prop==='font'?Object.entries(TK.sizes):Object.entries(TK.radii)).filter(([,s])=>typeof s==='number');
  const b=list.reduce((a,[n,s])=>!a||Math.abs(s-x)<Math.abs(a[1]-x)?[n,s]:a,null);return `${b[0]} ${b[1]}px`;
}
const esc=s=>String(s).replace(/\|/g,'\\|').replace(/</g,'&lt;');
const topSels=(sels,k=3)=>Object.entries(sels).sort((a,b)=>b[1]-a[1]).slice(0,k).map(([s,n])=>'`'+s.replace(/`/g,"'")+'`'+(n>1?` ×${n}`:'')).join('<br>');
const screenTitle=s=>(s.edition==='mini'?'[Mini] ':'')+s.name;

// main 밖(머리 막대 · 맨 위 탭 · 기능 탭 줄 · 토스트)은 화면마다 거의 같아 판(전체 · Mini)마다 '공통' 하나로 합친다(값마다 화면 중 가장 많은 수).
function chromeOf(edition){const list=screens.filter(s=>s.edition===edition);if(!list.length)return null;
  const rec={name:'공통 — main 밖(머리 막대 · 맨 위 탭 · 기능 탭 줄 · 토스트)',edition,chrome:true,widths:{}};
  for(const w of WIDTHS){const P={color:{},bg:{},border:{},font:{},radius:{}},ov=new Map();
    for(const s of list){const c=s.widths[w].chrome;
      for(const [p] of PROPS)for(const [v,o] of Object.entries(c.P[p])){const e=P[p][v]||(P[p][v]={n:0,sels:{},tint:o.tint,rgb:o.rgb});e.n=Math.max(e.n,o.n);for(const [sl,k] of Object.entries(o.sels))e.sels[sl]=Math.max(e.sels[sl]||0,k)}
      for(const o of c.over){const k=o.kind+'\t'+o.sel,e=ov.get(k);if(!e||e.px<o.px)ov.set(k,o)}}
    rec.widths[w]={n:list.length,P,over:[...ov.values()],excl:{}}}
  return rec}
const chromeScreens=['full','mini'].map(chromeOf).filter(Boolean);
const all=[...chromeScreens,...screens];
// 전체 요약: (항목, 값) → 화면 수 · 요소 수(화면마다 세 폭 중 가장 많은 수의 합)
const glob=new Map();
for(const s of all){const per=new Map();
  for(const w of WIDTHS)for(const [p] of PROPS)for(const [v,o] of Object.entries(s.widths[w].P[p])){const k=p+'\t'+v,e=per.get(k)||{n:0,o,sels:{}};e.n=Math.max(e.n,o.n);for(const [sl,c] of Object.entries(o.sels))e.sels[sl]=Math.max(e.sels[sl]||0,c);per.set(k,e)}
  for(const [k,e] of per){const g=glob.get(k)||{screens:0,n:0,o:e.o,sels:{}};g.screens++;g.n+=e.n;for(const [sl,c] of Object.entries(e.sels))g.sels[sl]=(g.sels[sl]||0)+c;glob.set(k,g)}}
const L=[];
let commit='';try{commit=execFileSync('git',['-C',root,'log','-1','--format=%h %ad','--date=short']).toString().trim()}catch{}
L.push('# 디자인 감사 — DESIGN.md 토큰 밖 값',
  '',`자동 생성 = \`tools/design_audit.mjs\` (${new Date().toISOString().slice(0,16).replace('T',' ')} UTC · 커밋 ${commit || '?'}). 다시 만들기:`,
  '','```bash','PARA_TEST_NODE_MODULES=/opt/node-tools/node_modules CODEX_PRIMARY_RUNTIME_PYTHON=python3 node tools/design_audit.mjs','```','',
  '시험 자료(`tests/desktop_browser_fixture.py`)로 진짜 로컬 서버를 띄워, 맨 위 탭 · 기능 탭 · 하위 탭(3단까지)과 Mini 창을 폭 1100 · 1280 · 1920(높이 1000)에서 열고',
  '화면의 모든 보이는 요소(+ `::before` · `::after` · 자리표시 글, Defect 분석은 Shadow DOM 안까지)를 읽었다. 앱 코드는 바꾸지 않았다(누르기 · 읽기만).',
  '자료가 있어야 보이는 화면(Batch Report 조사 결과 · Lot 창 · 찾기 2/4 ~ 4/4, TB500 조회 결과 · Lot History · Batch Report 창, Defect 분류 5-1 ~ 5-3, Defect Map Step 1 ~ 4, Wafer Map 목록 · 편집)은 시험 자료를 넣고 읽었다.',
  '단추를 눌러야 뜨는 창 · 단계도 연다(12-01): 업데이트 알림 창, Batch 창 · 보기(Lot 판정 기준 · 원문 · Lot 목록 종류 · Defect 과다 · 멈춘 이유 · 가동률 설명 · 기간 상세 · WPH · 레시피 비교 · 개발자 기능), 튜토리얼 말풍선, Recipe 색상 변경 · 양식 편집기 · 업데이트 단계, Commonality 조사 단계, 자동 분석 마법사, Color·Gray 매칭 단계, KLA 찾기 결과, Wafer Map 저장 창 · 비교.',
  '아직 안 여는 것: 마우스 올림 · 초점 상태의 색, 그림자 색, 오류가 나야 뜨는 창(그 값은 이 감사에 안 나온다).',
  '','## 기준 (DESIGN.md 머리말)','',
  `- 팔레트 ${palList.length}색: ${palList.map(([n,h])=>`${n} \`${h}\``).join(' · ')} — 채널마다 ±1 은 같은 색으로 봄`,
  `- 덧칠 토큰(위반 아님): ${Object.entries(TK.overlays).map(([n,v])=>`${n} \`${v}\``).join(' · ')} — 이 바탕색들에 투명도를 준 색은 모두 덧칠로 봄`,
  `- 글자 ${Object.keys(TK.sizes).length}단: ${Object.entries(TK.sizes).map(([n,s])=>`${n} ${s}`).join(' · ')} (px) — 글자로 그린 아이콘(글자 · 숫자 없는 1 ~ 2글자, 아이콘 칸 클래스)은 세지 않음(DESIGN.md 9절)`,
  `- 모서리: ${Object.entries(TK.radii).map(([n,s])=>`${n} ${s}${typeof s==='number'?'px':''}`).join(' · ')}. 0 = 모서리 없음(위반 아님)`,
  '','## 세는 방법','',
  '- **글자색 · 글자 크기** = 글자가 직접 들어 있는 요소(+ 글 입력 칸 · select)만. SVG 글자는 `fill` 을 글자색으로 봄.',
  '- **배경색** = 투명(alpha 0)이 아닌 것. **테두리색** = 선 굵기 > 0 이고 선 모양이 none · hidden 이 아닌 변만. 그래프(SVG) 도형의 칠은 배경색, 선은 테두리색으로 센다.',
  '- **모서리** = 바탕 · 선 · 그림자 · 그림 · 넘침 자르기 · 입력 칸처럼 모서리가 보이는 상자만. 모서리 값이 여러 개면(`10px 10px 0 0`) 토큰 밖 값만 셈.',
  '- 반투명 색은 `#rrggbbaa` 로 적는다. 바탕이 팔레트 색이면 "팔레트 색 반투명"(덧칠 토큰은 아니지만 팔레트 색에 투명도만 준 것)이라고 표시.',
  '- **개수** = 그 폭에서 그 값을 가진 요소 수. **대표 선택자** = 많이 나온 요소 3개(태그.클래스 3단, id 를 만나면 거기서 멈춤, `[Defect 분류]` = 그 Defect 칸의 Shadow DOM 안).',
  '- **가로 넘침** = `scrollWidth > clientWidth + 1`. 종류: 가로 스크롤(overflow auto · scroll — 일부러 만든 스크롤 칸일 수 있음) · 잘림(hidden, `…` 표시 여부) · 밖으로 넘침(visible — 옆으로 삐져나옴) · 페이지 가로 밀림(창 전체에 가로 스크롤).',
  '- 마우스는 화면 왼쪽 아래 구석에 두고, 초점(focus)은 뺀 뒤 읽었다(쉬는 상태의 색). 크기가 1 × 1 px 이하인 요소(화면 읽기 전용 `.sr-only` 등)는 세지 않았다.',
  '- `main` 밖(머리 막대 · 맨 위 탭 · 기능 탭 줄 · 토스트)은 화면마다 거의 같아서 판(전체 · Mini)마다 **0. 공통** 하나로 모았다(값마다 화면 중 가장 많은 수). 화면별 표는 `main` 안만.',
  '','## 제외 (DESIGN.md 1절 \'그대로 두는 예외\')','',
  '- Recipe 값 비교표: `.comparison-*` 안의 요소 전부(색 · 크기 · 모서리 · 넘침).',
  `- 호기 색: \`batchData.MACH_PAL\` 의 ${TK.mach.length}색과 같은 불투명 색(그래프 · 범례).`,
  '- Wafer Map · Defect 캔버스: `canvas` 요소 전부, Wafer Map 범례 색 칸 `i.wm-sw`, Defect 칸 안의 지도 범례 · 집합 색 칸(`i[style*=background]` — 영역 · 상태 색) — 색만 뺌.',
  '- rgba 덧칠(hover · press · scrim) · 투명. main 밖(머리 막대 · 탭 줄 · 토스트)의 팔레트 색 반투명.');
const exT={comparison:0,mach:0,canvas:0,swatch:0,unparsed:0};for(const s of screens)for(const w of WIDTHS)for(const k in exT)exT[k]+=s.widths[w].excl[k];
L.push('',`제외한 수(모든 화면 × 세 폭 합): 비교표 요소 ${exT.comparison} · 호기 색 값 ${exT.mach} · canvas ${exT.canvas} · 지도 · 범례 색 칸 ${exT.swatch}.`+
  (exT.unparsed?` 색으로 읽지 못한 값 ${exT.unparsed}개(세지 않음).`:''));

// 요약 표
L.push('','## 요약','',`화면 ${screens.length}개(전체 ${screens.filter(s=>s.edition==='full').length} · Mini ${screens.filter(s=>s.edition==='mini').length}) × 폭 3. main 밖(머리 막대 · 탭 줄 · 토스트)은 판마다 '0. 공통' 하나로 셈(화면 수 1).`,'',
  '| 항목 | 토큰 밖 값 수 | 나온 화면 수(최대) | 요소 수 합 |','|---|---:|---:|---:|');
for(const [p,label] of PROPS){const es=[...glob].filter(([k])=>k.startsWith(p+'\t'));L.push(`| ${label} | ${es.length} | ${Math.max(0,...es.map(([,g])=>g.screens))} | ${es.reduce((a,[,g])=>a+g.n,0).toLocaleString()} |`)}
const ovSum=all.map(s=>({s,c:WIDTHS.map(w=>s.widths[w].over)})).filter(x=>x.c.some(o=>o.length));
L.push(`| 가로 넘침 | — | ${ovSum.length} | ${ovSum.reduce((a,x)=>a+x.c.reduce((b,o)=>b+o.length,0),0).toLocaleString()} |`);
L.push('','요소 수 합 = 화면마다 세 폭 중 가장 많은 수를 더한 것.');
for(const [p,label] of PROPS){
  const es=[...glob].filter(([k])=>k.startsWith(p+'\t')).sort((a,b)=>b[1].n-a[1].n);if(!es.length)continue;
  L.push('',`### ${label} — 모든 화면 (요소 수 순)`,'','| 값 | 가까운 토큰 | 화면 수 | 요소 수 | 대표 선택자 |','|---|---|---:|---:|---|');
  for(const [k,g] of es){const v=k.split('\t')[1];L.push(`| \`${v}\` | ${esc(nearest(p,v,g.o))} | ${g.screens} | ${g.n} | ${topSels(g.sels)} |`)}
}
// 페이지 가로 밀림 요약
const pageOv=[];for(const s of all)for(const w of WIDTHS){const o=s.widths[w].over.find(x=>x.kind==='페이지 가로 밀림');if(o)pageOv.push([screenTitle(s),w,o.px])}
L.push('','### 페이지 가로 밀림(창 전체에 가로 스크롤이 생긴 화면)','');
if(pageOv.length){L.push('| 화면 | 폭 | 넘친 px |','|---|---:|---:|');for(const [n,w,px] of pageOv)L.push(`| ${esc(n)} | ${w} | ${px} |`)}else L.push('없음.');

// 화면별
L.push('','## 화면별','');
all.forEach((s,i)=>{
  L.push(`### ${s.chrome?'0':i+1-chromeScreens.length}. ${esc(screenTitle(s))}`,'',s.chrome?`화면 ${s.widths[WIDTHS[0]].n}개를 합침(값마다 가장 많은 수).`:`읽은 요소: ${WIDTHS.map(w=>`${w} = ${s.widths[w].n.toLocaleString()}`).join(' · ')}`,'');
  const rows=[];
  for(const [p,label] of PROPS){const vals=new Map();
    for(const w of WIDTHS)for(const [v,o] of Object.entries(s.widths[w].P[p])){const e=vals.get(v)||{o,c:{},sels:{}};e.c[w]=o.n;for(const [sl,c] of Object.entries(o.sels))e.sels[sl]=Math.max(e.sels[sl]||0,c);vals.set(v,e)}
    for(const [v,e] of [...vals].sort((a,b)=>Math.max(...Object.values(b[1].c))-Math.max(...Object.values(a[1].c))))
      rows.push(`| ${label} | \`${v}\` | ${esc(nearest(p,v,e.o))} | ${WIDTHS.map(w=>e.c[w]||0).join(' | ')} | ${topSels(e.sels)} |`)}
  if(rows.length)L.push('| 항목 | 값 | 가까운 토큰 | 1100 | 1280 | 1920 | 대표 선택자 |','|---|---|---|---:|---:|---:|---|',...rows);else L.push('토큰 밖 색 · 글자 크기 · 모서리 없음.');
  const ov=[];for(const w of WIDTHS)for(const o of s.widths[w].over)ov.push([w,o]);
  if(ov.length){
    // 같은 선택자 · 종류는 폭마다 한 줄로 묶음
    const g=new Map();for(const [w,o] of ov){const k=o.kind+'\t'+o.sel,e=g.get(k)||{kind:o.kind,sel:o.sel,px:{},n:{}};e.px[w]=Math.max(e.px[w]||0,o.px);e.n[w]=(e.n[w]||0)+1;g.set(k,e)}
    L.push('','가로 넘침:','','| 종류 | 선택자 | 1100 | 1280 | 1920 |','|---|---|---|---|---|');
    for(const e of [...g.values()].sort((a,b)=>(a.kind==='페이지 가로 밀림'?-1:0)-(b.kind==='페이지 가로 밀림'?-1:0)||Math.max(...Object.values(b.px))-Math.max(...Object.values(a.px))))
      L.push(`| ${e.kind} | \`${e.sel.replace(/`/g,"'")}\` | ${WIDTHS.map(w=>e.px[w]?`${e.px[w]}px${e.n[w]>1?` ×${e.n[w]}`:''}`:'—').join(' | ')} |`);
  }else L.push('','가로 넘침 없음.');
  L.push('');
});
await mkdir(dirname(outMd),{recursive:true});
await writeFile(outMd,L.join('\n')+'\n');
if(outJson)await writeFile(outJson,JSON.stringify({tokens:TK,widths:WIDTHS,screens},null,1));
if(shotDir)await writeFile(join(shotDir,'shots.json'),JSON.stringify(shotList,null,1));
log(`→ ${relative(process.cwd(),outMd)} (화면 ${screens.length}개)`);
if(CONTRAST){
  const C=[],withC=screens.filter(x=>x.contrast),allV=withC.flatMap(x=>x.contrast.v.map(v=>({...v,screen:screenTitle(x)})));
  const key=v=>`${v.fg}\t${v.bg}`,pairs=new Map();for(const v of allV){const k=key(v);const e=pairs.get(k)||{fg:v.fg,bg:v.bg,ratio:v.ratio,exp:new Set(),n:0,screens:new Set(),sels:{}};
    e.n++;e.exp.add(v.exp);e.screens.add(v.screen);e.sels[v.sel]=(e.sels[v.sel]||0)+1;pairs.set(k,e)}
  const inc={};for(const x of withC)for(const [k,n] of Object.entries(x.contrast.inc))inc[k]=(inc[k]||0)+n;
  C.push('# 색 대비 — 실제 화면에서 잰 글자 · 바탕 대비','',
    `자동 생성 = \`tools/design_audit.mjs\` + axe-core ${axeVer}(MPL-2.0, 시험 도구 폴더에만 설치 — 프로그램에 넣지 않음) color-contrast 규칙 (${new Date().toISOString().slice(0,16).replace('T',' ')} UTC · 커밋 ${commit}). 다시 만들기:`,'',
    '```bash','npm install --prefix /opt/node-tools axe-core@'+axeVer,'AUDIT_CONTRAST=1 PARA_TEST_NODE_MODULES=/opt/node-tools/node_modules CODEX_PRIMARY_RUNTIME_PYTHON=python3 node tools/design_audit.mjs','```','',
    '감사(`audit.md`)와 같은 화면을 같은 순서로 열고 **폭 1280** 에서 한 번 잰다(글자 · 바탕 색은 폭에 따라 거의 바뀌지 않음).',
    '기준(WCAG 2.x AA): 일반 글자 4.5 : 1, 큰 글자(24px 이상 또는 굵은 18.66px 이상) 3 : 1. axe 는 비활성(disabled) 부품 · 자리표시 글 · 보이지 않는 글을 재지 않는다.',
    '제외: Recipe 값 비교표(`.comparison-viewport`, DESIGN.md 1절 예외) · `canvas` · 화면 읽기 전용(`.sr-only`) · 사용 안 함으로 흐리게 한 줄(`tr.muted`, 비활성과 같은 뜻), 오류 지도의 버린 시도 칸 · 견본(`.c-drop`, 일부러 흐림 — 소유자 12-02). 한 글자 숫자는 axe 가 판정을 미루지만 색이 다 읽혔으면 계산값으로 셈. 바탕이 그림 · 그라데이션 · 겹친 요소라 자동으로 못 잰 글은 \'판정 불가\'로 따로 센다.','',
    '## 요약','',`| 항목 | 수 |`,'|---|---:|',`| 잰 화면 | ${withC.length} |`,`| 대비 부족 요소 | ${allV.length} |`,`| 대비 부족 색 짝(글자 · 바탕) | ${pairs.size} |`,`| 대비 부족이 나온 화면 | ${new Set(allV.map(v=>v.screen)).size} |`,
    `| 판정 불가(사람이 볼 것) | ${Object.values(inc).reduce((a,b)=>a+b,0)} — ${Object.entries(inc).sort((a,b)=>b[1]-a[1]).map(([k,n])=>k+' '+n).join(' · ')||'없음'} |`,
    ...withC.filter(x=>x.contrast.err).map(x=>`| 잴 수 없었던 화면 | ${screenTitle(x)} — ${x.contrast.err} |`),'',
    '## 색 짝별 (고칠 때는 이 표 — 같은 짝은 같은 토큰을 바꾸면 한 번에 고쳐짐)','','| 글자색 | 바탕색 | 대비 | 필요 | 요소 수 | 화면 수 | 대표 선택자 |','|---|---|---:|---:|---:|---:|---|');
  for(const e of [...pairs.values()].sort((a,b)=>b.n-a.n))C.push(`| \`${e.fg}\` | \`${e.bg}\` | ${e.ratio} | ${[...e.exp].join(' · ')} | ${e.n} | ${e.screens.size} | ${topSels(e.sels)} |`);
  C.push('','## 화면별','');
  for(const x of withC){const vs=x.contrast.v;if(!vs.length)continue;C.push(`### ${screenTitle(x)}`,'','| 글자 | 글자색 | 바탕색 | 대비 | 필요 | 크기 | 선택자 |','|---|---|---|---:|---:|---|---|');
    const g=new Map();for(const v of vs){const k=v.sel+'\t'+v.fg+'\t'+v.bg;const e=g.get(k)||{...v,n:0};e.n++;g.set(k,e)}
    for(const e of g.values())C.push(`| ${esc(e.text||'—')} | \`${e.fg}\` | \`${e.bg}\` | ${e.ratio} | ${e.exp} | ${String(e.px||'').replace(/^.*\((\d+(?:\.\d+)?px)\).*$/,'$1')}${/bold|[6-9]00/.test(String(e.w))?' 굵게':''} | \`${e.sel.replace(/`/g,"'")}\`${e.n>1?` ×${e.n}`:''} |`);C.push('')}
  await mkdir(dirname(outContrast),{recursive:true});await writeFile(outContrast,C.join('\n')+'\n');
  log(`→ ${relative(process.cwd(),outContrast)} (대비 부족 ${allV.length}개 · 색 짝 ${pairs.size}개)`);
}
