import {useEffect,useRef,useState} from 'react';
import type {ReactNode} from 'react';
import {createPortal} from 'react-dom';
import {notify} from './ui';

/* KLA › Wafer Map Defect 사진 새 창(소유자 12-03 "camtek 처럼 새 창에서 넘어가며 보기, 확대 고정, 사진에서 측정, KLA 에 맞게 정확하게").
   키, 누르기, 측정 도구 = CAMTEK Defect 분석 새 창(rev6 photoWinOpen, MZ)과 같다. 다른 점: 사진 1장(KLA 리뷰 사진),
   사진 픽셀 크기 = 사진 아래 띠의 눈금 막대(프로그램이 길이 px 를 찾고, 막대 글자 µm 는 사람이 한 번 적음, 막대 길이마다 이 PC 가 기억) 또는 FOV(사진 폭).
   실제 리뷰 사진(1808 × 1572)에서 두 값이 0.48 % 다름(막대 40 µm = 366 px → 0.10929, FOV 196.65 µm ÷ 1808 → 0.10877 µm/px): 둘 다 보여 주고 고르게 한다.
   Defect 박스 없음(.001 에 사진 안 위치가 없음). 보기만, 저장 없음(Space = 저장 목록 ☑ 만 바꿈, 저장은 처음 창 Defect 리스트에서).
   창 = 진짜 새 창(빈 창에 이 화면을 그림, 원래 창 옆에 놓아 원래 화면도 보임, 소유자 12-03), 막히면 화면 오른쪽 칸(원래 화면을 가리지 않음, 뒤도 누를 수 있음).
   PopWin, ImgCanvas = CAMTEK › Defect Map 사진 새 창(CamtekPhotoWin.tsx), Lot ⧉ 새 창도 같이 씀. */

export type PwItem={key:string;head:ReactNode;name:string;path:string;ref:ReactNode;load:()=>Promise<string|null>;checked:boolean};
type P2=[number,number];
export type Sh={t:'line'|'circle'|'rect';a:P2;b:P2};
export type Tool=Sh['t']|'pan';
type Vw={s:number;ox:number;oy:number};
export type Src=HTMLImageElement|HTMLCanvasElement;
export type Bar={x:number;y:number;w:number;h:number};
const MAX_VIEW=16,MAX_MZ=64;   // 확대 끝 = 사진 픽셀의 16배(보기), 64배(측정), 12배부터 픽셀 격자
export const TOOLS:[Tool,string,string][]=[['line','직선','1'],['circle','원','2'],['rect','사각형','3'],['pan','옮기기','4']];
export const NM={line:'직선',circle:'원',rect:'사각형'},NUM='①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑬⑭⑮⑯⑰⑱⑲⑳';
export const ls={get:(k:string)=>{try{return localStorage.getItem(k);}catch{return null;}},set:(k:string,v:string)=>{try{localStorage.setItem(k,v);}catch{/* 저장소 없음: 이번만 */}}};

/** 눈금 막대 찾기(px = RGBA, w × h = 사진 아래쪽 띠): 흰 가로 막대(80 px 이상, 3 ~ 30 줄 두께, 줄마다 시작, 길이 ±1 px),
    같은 줄의 나머지 85 % 이상이 검정(= 아래 띠, 카메라 칸이 아님), 위아래 3 줄 = 검정. 여럿이면 가장 아래 것. 없으면 null. */
export function findBar(px:Uint8ClampedArray,w:number,h:number):Bar|null{
  const mn=(i:number)=>Math.min(px[i],px[i+1],px[i+2]),mx=(i:number)=>Math.max(px[i],px[i+1],px[i+2]);
  const rows:{y:number;x:number;n:number}[]=[];
  for(let y=0;y<h;y++){
    let bx=0,bn=0,x0=-1;
    for(let x=0;x<=w;x++){const on=x<w&&mn((y*w+x)*4)>200;if(on&&x0<0)x0=x;else if(!on&&x0>=0){if(x-x0>bn){bn=x-x0;bx=x0;}x0=-1;}}
    if(bn<80)continue;
    let dark=0;for(let x=0;x<w;x++)if((x<bx||x>=bx+bn)&&mx((y*w+x)*4)<70)dark++;
    if(dark>=(w-bn)*.85)rows.push({y,x:bx,n:bn});
  }
  const quiet=(y:number,x:number,n:number)=>{if(y<0||y>=h)return true;let s=0;for(let k=x;k<x+n;k++)s+=mx((y*w+k)*4);return s/n<80;};
  let best:Bar|null=null;
  for(let i=0;i<rows.length;){
    let j=i+1;while(j<rows.length&&rows[j].y===rows[j-1].y+1&&Math.abs(rows[j].x-rows[i].x)<=1&&Math.abs(rows[j].n-rows[i].n)<=1)j++;
    const g=rows.slice(i,j),m=g.length>>1,n=g.map(r=>r.n).sort((a,b)=>a-b)[m],x=g.map(r=>r.x).sort((a,b)=>a-b)[m];
    if(g.length>=3&&g.length<=30&&quiet(g[0].y-3,x,n)&&quiet(g[g.length-1].y+3,x,n))best={x,y:g[0].y,w:n,h:g.length};
    i=j;
  }
  return best;
}
/** 사진 → 눈금 막대(아래 15 % 만 읽음, 1808 × 1572 한 장 수 ms). */
function barOf(im:HTMLImageElement):Bar|null{
  const w=im.naturalWidth,h=im.naturalHeight,y0=Math.floor(h*.85),c=document.createElement('canvas');c.width=w;c.height=h-y0;
  const g=c.getContext('2d',{willReadFrequently:true});if(!g)return null;g.drawImage(im,0,-y0);
  const b=findBar(g.getImageData(0,0,w,h-y0).data,w,h-y0);return b&&{...b,y:b.y+y0};
}

/* ------------------------------------------------------------------ 새 창(원래 창 옆) */
/** 새 창 자리: 원래 창 오른쪽 → 왼쪽, 둘 다 자리가 없으면(원래 창이 화면 가득) 화면 오른쪽 절반(원래 화면 왼쪽은 늘 보임). */
export function besideRect(from:Window,w0:number,h0:number){
  const S=from.screen as Screen&{availLeft?:number;availTop?:number},L=S.availLeft??0,T=S.availTop??0,AW=S.availWidth||w0,AH=S.availHeight||h0;
  const x0=from.screenX,ow=from.outerWidth||AW,h=Math.min(h0,AH);let w=Math.min(w0,AW),x:number;
  if(x0+ow+w<=L+AW)x=x0+ow;else if(x0-w>=L)x=x0-w;else{w=Math.min(w,Math.max(640,Math.round(AW/2)));x=L+AW-w;}
  return {x:Math.round(x),y:Math.round(Math.max(T,Math.min(from.screenY,T+AH-h))),w,h};
}
/** 진짜 새 창 하나에 children 을 그림(같은 React 상태 = 다시 읽기 없음, 창 문서 = 원래 화면 CSS 복사). 원래 창을 닫으면 같이 닫힘.
    막히면: float 이 있으면 화면 오른쪽 칸(class = float, 원래 화면을 가리지 않음), 없으면 알리고 닫음. */
export function PopWin({from=window,name,title,size,bodyCls,rootCls,float,focus,onClose,children}:{from?:Window;name:string;title:string;size:[number,number];bodyCls:string;rootCls:string;
  float?:string;focus?:number;onClose:()=>void;children:(win:Window|null)=>ReactNode}){
  const [host,setHost]=useState<{el:HTMLElement;win:Window|null}|null>(null),close=useRef(onClose);close.current=onClose;
  useEffect(()=>{
    let w:Window|null=null;const r=besideRect(from,size[0],size[1]);
    try{w=from.open('',name,`popup,width=${r.w},height=${r.h},left=${r.x},top=${r.y}`);}catch{w=null;}
    let doc:Document|null=null;try{doc=w?w.document:null;}catch{doc=null;}
    if(!w||!doc){if(float)setHost({el:from.document.body,win:null});else{notify('새 창이 막혔습니다. 브라우저의 팝업 허용을 확인하세요.','error');close.current();}return;}
    doc.title=title;doc.documentElement.lang='ko';
    doc.head.replaceChildren();const meta=doc.createElement('meta');meta.setAttribute('charset','utf-8');doc.head.appendChild(meta);
    // CSS = 원래 화면 것 그대로, 글로 옮김(빈 창에 <link> 를 넣으면 브라우저가 받지 않음, 12-03 확인). url() = 절대 주소. html 의 class, data-* (테마 토큰)도 같이.
    for(const sh of from.document.styleSheets){let t='';try{t=[...sh.cssRules].map(r=>r.cssText).join('\n');}catch{continue;}
      const base=sh.href||from.location.href;const st=doc.createElement('style');st.textContent=t.replace(/url\((['"]?)([^'")]+)\1\)/g,(_m,q,u)=>`url(${q}${new URL(u,base).href}${q})`);doc.head.appendChild(st);}
    const H=from.document.documentElement;doc.documentElement.className=H.className;for(const a of H.attributes)if(a.name.startsWith('data-'))doc.documentElement.setAttribute(a.name,a.value);
    doc.body.className=bodyCls;doc.body.replaceChildren();const el=doc.createElement('div');el.className=rootCls;doc.body.appendChild(el);
    setHost({el,win:w});
    const t=from.setInterval(()=>{if(w!.closed)close.current();},400),bye=()=>w!.close();
    from.addEventListener('pagehide',bye);
    return()=>{from.clearInterval(t);from.removeEventListener('pagehide',bye);w!.close();};
  },[]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(()=>{try{host?.win?.focus();}catch{/* 창이 닫힘 */}},[focus,host]);
  if(!host)return null;
  return createPortal(host.win?children(host.win):<div className={float} role="dialog" aria-label={title}>{children(null)}</div>,host.el);
}

/** 새 창 하나(이름 klm_photo, 다시 열면 같은 창). focus 가 바뀌면 앞으로. */
export function PhotoWin(p:{n:number;k:number;item:PwItem|null;go:(k:number)=>void;onClose:()=>void;focus:number;nChk:number;onCheck:()=>void}){
  return <PopWin name="klm_photo" title="Defect 사진, KLA Wafer Map" size={[1320,940]} bodyCls="klm-pwdoc" rootCls="klm-pwroot" float="klm-pwfloat" focus={p.focus} onClose={p.onClose}>
    {win=><PhotoView {...p} win={win}/>}</PopWin>;
}

/* ------------------------------------------------------------------ 사진 칸 하나(보기, 확대 고정, 측정 그리기). 키는 창이 받아 fit, lock, mz 로 넘김 */
export const srcW=(s:Src)=>'naturalWidth' in s?s.naturalWidth:s.width,srcH=(s:Src)=>'naturalHeight' in s?s.naturalHeight:s.height;
const f=(x:number,d:number)=>x.toFixed(d);
/** 측정 값(u = µm / 사진 픽셀, 0 = 모름). */
export function measVal(q:Sh,u:number){const dx=q.b[0]-q.a[0],dy=q.b[1]-q.a[1];
  if(q.t==='line'){const L=Math.hypot(dx,dy);return{px:`${f(L,1)} px`,um:u?`${f(L*u,2)} µm`:'',lab:u?`${f(L*u,2)} µm`:`${f(L,1)} px`};}
  if(q.t==='circle'){const r=Math.hypot(dx,dy),A=Math.PI*r*r*u*u;return{px:`지름 ${f(2*r,1)} px`,um:u?`지름 ${f(2*r*u,2)} µm, 넓이 ${f(A,2)} µm²`:'',lab:u?`⌀ ${f(2*r*u,2)} µm, ${f(A,1)} µm²`:`⌀ ${f(2*r,1)} px`};}
  const W=Math.abs(dx),H=Math.abs(dy);return{px:`${f(W,1)} × ${f(H,1)} px`,um:u?`${f(W*u,2)} × ${f(H*u,2)} µm, 넓이 ${f(W*H*u*u,2)} µm²`:'',lab:u?`${f(W*u,2)} × ${f(H*u,2)} µm, ${f(W*H*u*u,1)} µm²`:`${f(W,1)} × ${f(H,1)} px`};}
type Lk={z:number;cx:number;cy:number}|null;
const readLk=(k:string):Lk=>{try{return JSON.parse(ls.get(k)||'null');}catch{return null;}};
/** fit = 바뀌면 창 맞춤(Esc, 0), lock = 확대, 보는 곳 고정(lockKey 에 기억), mz = 측정(sh 그리기, 고치기). onView = (배율, 확대함). */
export function ImgCanvas({img,msg,win,lock,lockKey,fit,mz=false,tool='pan',sh,setSh,um=0,deco,onView,cls,children}:{img:Src|null;msg:string;win:Window|null;lock:boolean;lockKey:string;fit:number;
  mz?:boolean;tool?:Tool;sh?:Sh[];setSh?:React.Dispatch<React.SetStateAction<Sh[]>>;um?:number;deco?:{x:number;y:number;w:number;h:number;text:string}|null;onView?:(s:number,zoomed:boolean)=>void;cls?:string;children?:ReactNode}){
  const wv=win??window,shs=sh??[];
  const [v,setV]=useState<Vw|null>(null);   // null = 창 맞춤
  const lockV=useRef<Lk>(readLk(lockKey));
  const box=useRef<HTMLDivElement>(null),cv=useRef<HTMLCanvasElement>(null),[size,setSize]=useState({w:0,h:0});
  const drag=useRef<{pan:boolean;x:number;y:number;ox:number;oy:number;moved:boolean}|{pan:false;i:number;end:'a'|'b';nw:boolean}|null>(null);
  // 칸 크기(새 창의 ResizeObserver 로)
  useEffect(()=>{const el=box.current;if(!el)return;const RO=(wv as unknown as {ResizeObserver:typeof ResizeObserver}).ResizeObserver??ResizeObserver;
    const ro=new RO(()=>setSize({w:el.clientWidth,h:el.clientHeight}));ro.observe(el);return()=>ro.disconnect();},[wv]);
  const iw=img?srcW(img):1,ih=img?srcH(img):1,has=!!img&&size.w>0;
  const fitOf=(W:number,H:number)=>Math.min(W/iw,H/ih);
  // 사진 바뀜 = 고정이면 기억한 배율, 보는 곳 / 아니면 창 맞춤
  useEffect(()=>{if(!has)return;const L=lockV.current;
    if(!lock||!L||L.z<=1.0001){setV(null);return;}
    const s=Math.min(MAX_MZ,fitOf(size.w,size.h)*L.z);setV(clamp({s,ox:L.cx*iw-size.w/2/s,oy:L.cy*ih-size.h/2/s}));
  },[img,has]); // eslint-disable-line react-hooks/exhaustive-deps
  const first=useRef(true);
  useEffect(()=>{if(first.current)return;setView(null);},[fit]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(()=>{if(first.current)return;   // 고정 켬 = 지금 배율, 보는 곳 기억, 끔 = 지움
    if(lock&&has){const V=cur(),fz=fitOf(size.w,size.h);lockV.current={z:V.s/fz,cx:(V.ox+size.w/2/V.s)/iw,cy:(V.oy+size.h/2/V.s)/ih};}else if(!lock)lockV.current=null;
    ls.set(lockKey,JSON.stringify(lockV.current));},[lock]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(()=>{first.current=false;},[]);
  function clamp(V:Vw):Vw{
    const W=size.w,H=size.h,cx=(o:number,len:number,win:number)=>len*V.s>win?Math.max(0,Math.min(len-win/V.s,o)):(len-win/V.s)/2;
    return{s:V.s,ox:cx(V.ox,iw,W),oy:cx(V.oy,ih,H)};
  }
  const cur=():Vw=>{const s=fitOf(size.w,size.h);return v??{s,ox:(iw-size.w/s)/2,oy:(ih-size.h/s)/2};};
  /** 사람이 바꾼 배율, 보는 곳 = 고정이면 기억. */
  function setView(V:Vw|null){
    setV(V);if(!lock||!size.w)return;
    const fz=fitOf(size.w,size.h),z=V?V.s/fz:1,cx=V?(V.ox+size.w/2/V.s)/iw:.5,cy=V?(V.oy+size.h/2/V.s)/ih:.5;
    lockV.current={z,cx,cy};ls.set(lockKey,JSON.stringify(lockV.current));
  }
  function zoomAt(k:number,sx:number,sy:number){
    const V=cur(),fz=fitOf(size.w,size.h),s=Math.max(fz,Math.min(mz?MAX_MZ:MAX_VIEW,V.s*k));
    if(s<=fz*1.0001){setView(null);return;}
    const x=V.ox+sx/V.s,y=V.oy+sy/V.s;setView(clamp({s,ox:x-sx/s,oy:y-sy/s}));
  }
  const V=has?cur():null,fz=has?fitOf(size.w,size.h):1;
  useEffect(()=>{if(V)onView?.(V.s,!!v);});

  // 그리기
  useEffect(()=>{
    const c=cv.current;if(!c||!size.w||!size.h)return;const dpr=wv.devicePixelRatio||1;
    if(c.width!==Math.round(size.w*dpr)||c.height!==Math.round(size.h*dpr)){c.width=Math.round(size.w*dpr);c.height=Math.round(size.h*dpr);}
    const g=c.getContext('2d')!;g.setTransform(1,0,0,1,0,0);g.fillStyle='#0b0b0b';g.fillRect(0,0,c.width,c.height);
    if(!img)return;
    const V=cur(),K=V.s*dpr;g.setTransform(K,0,0,K,-V.ox*K,-V.oy*K);g.imageSmoothingEnabled=V.s<3;g.drawImage(img,0,0);
    if(V.s>=12){const x0=Math.max(0,Math.floor(V.ox)),y0=Math.max(0,Math.floor(V.oy)),x1=Math.min(iw,Math.ceil(V.ox+size.w/V.s)),y1=Math.min(ih,Math.ceil(V.oy+size.h/V.s));
      g.strokeStyle='rgba(255,255,255,.16)';g.lineWidth=1/K;g.beginPath();for(let x=x0;x<=x1;x++){g.moveTo(x,y0);g.lineTo(x,y1);}for(let y=y0;y<=y1;y++){g.moveTo(x0,y);g.lineTo(x1,y);}g.stroke();}
    const u=1/K;
    if(mz&&deco){g.strokeStyle='#ffd23f';g.lineWidth=2*u;g.setLineDash([6*u,4*u]);g.strokeRect(deco.x-3*u,deco.y-3*u,deco.w+6*u,deco.h+6*u);g.setLineDash([]);}
    if(mz)for(const q of shs){const dr=drag.current,on=dr&&!dr.pan&&'i' in dr&&shs[dr.i]===q,[ax,ay]=q.a,[bx,by]=q.b;g.strokeStyle=g.fillStyle=on?'#fde047':'#34d399';g.lineWidth=2*u;g.beginPath();
      if(q.t==='line'){g.moveTo(ax,ay);g.lineTo(bx,by);}else if(q.t==='circle')g.arc(ax,ay,Math.hypot(bx-ax,by-ay),0,Math.PI*2);else g.rect(Math.min(ax,bx),Math.min(ay,by),Math.abs(bx-ax),Math.abs(by-ay));g.stroke();
      if(q.t==='circle'){g.setLineDash([4*u,3*u]);g.beginPath();g.moveTo(ax,ay);g.lineTo(bx,by);g.stroke();g.setLineDash([]);}
      for(const [x,y] of [q.a,q.b])g.fillRect(x-3*u,y-3*u,6*u,6*u);}
    g.setTransform(1,0,0,1,0,0);g.font=`600 ${12*dpr}px ${wv.getComputedStyle(c).fontFamily}`;g.textBaseline='middle';
    const put:number[][]=[];
    const label=(t:string,x:number,y:number,bg:string,fg:string)=>{const tw=g.measureText(t).width,sx=(x-V.ox)*K+8*dpr;let sy=(y-V.oy)*K-10*dpr;
      for(let q=0;q<30&&put.some(p=>sx<p[0]+p[2]&&p[0]<sx+tw+8*dpr&&Math.abs(p[1]-sy)<22*dpr);q++)sy+=22*dpr;put.push([sx-4*dpr,sy,tw+8*dpr]);
      g.fillStyle=bg;g.fillRect(sx-4*dpr,sy-10*dpr,tw+8*dpr,20*dpr);g.fillStyle=fg;g.fillText(t,sx,sy);};
    if(mz&&deco)label(deco.text,deco.x+deco.w,deco.y-14/V.s,'rgba(8,12,18,.82)','#ffe08a');
    if(mz)shs.forEach((q,i)=>{const [ax,ay]=q.a,[bx,by]=q.b,r=Math.hypot(bx-ax,by-ay),[x,y]=q.t==='line'?[Math.max(ax,bx),ax>bx?ay:by]:q.t==='circle'?[ax+r*.72,ay-r*.72]:[Math.max(ax,bx),Math.min(ay,by)];
      label(`${NUM[i]||i+1} ${measVal(q,um).lab}`,x,y,'rgba(8,12,18,.82)','#e9fff5');});
  });

  // 누르기, 끌기, 휠
  const pt=(e:{clientX:number;clientY:number}):P2=>{const r=cv.current!.getBoundingClientRect(),V=cur();return[V.ox+(e.clientX-r.left)/V.s,V.oy+(e.clientY-r.top)/V.s];};
  useEffect(()=>{const c=cv.current;if(!c)return;
    const wh=(e:WheelEvent)=>{e.preventDefault();if(!img)return;const r=c.getBoundingClientRect();zoomAt(e.deltaY<0?1.25:.8,e.clientX-r.left,e.clientY-r.top);};
    c.addEventListener('wheel',wh,{passive:false});return()=>c.removeEventListener('wheel',wh);});
  function down(e:React.PointerEvent){
    if(!img)return;try{cv.current!.setPointerCapture(e.pointerId);}catch{/* */}const V=cur();
    if(!mz||!setSh||e.button!==0||tool==='pan'){drag.current={pan:true,x:e.clientX,y:e.clientY,ox:V.ox,oy:V.oy,moved:false};return;}
    const p=pt(e),tol=8/V.s;
    for(let i=shs.length-1;i>=0;i--)for(const end of ['b','a'] as const)if(Math.hypot(shs[i][end][0]-p[0],shs[i][end][1]-p[1])<=tol){drag.current={pan:false,i,end,nw:false};return;}
    setSh(L=>[...L,{t:tool as Sh['t'],a:p,b:[p[0],p[1]]}]);drag.current={pan:false,i:shs.length,end:'b',nw:true};
  }
  function move(e:React.PointerEvent){
    const d=drag.current;if(!d)return;
    if(d.pan&&'ox' in d){const dx=e.clientX-d.x,dy=e.clientY-d.y;if(Math.abs(dx)+Math.abs(dy)>4)d.moved=true;if(d.moved){const V=cur();setV(clamp({s:V.s,ox:d.ox-dx/V.s,oy:d.oy-dy/V.s}));}return;}
    if('i' in d&&setSh){const p=pt(e);setSh(L=>L.map((q,i)=>i===d.i?{...q,[d.end]:p}:q));}
  }
  function up(e:React.PointerEvent){
    const d=drag.current;drag.current=null;if(!d)return;
    if(d.pan&&'ox' in d){
      if(d.moved){setView(v);return;}   // 끌어 옮김 = 고정이면 기억
      if(mz)return;   // 측정 중 = 누르기 확대 없음(휠만)
      const r=cv.current!.getBoundingClientRect(),sx=e.clientX-r.left,sy=e.clientY-r.top,V=cur();
      if(e.button===2||e.shiftKey)zoomAt(.5,sx,sy);else if(e.button===0){if(V.s>=MAX_VIEW-1e-6)setView(null);else zoomAt(2,sx,sy);}
      return;
    }
    if('i' in d&&d.nw&&setSh)setSh(L=>{const q=L[d.i];return q&&Math.hypot(q.b[0]-q.a[0],q.b[1]-q.a[1])<.5?L.filter((_,i)=>i!==d.i):L;});
  }
  return <div className={'klm-pw-cv'+(mz&&tool!=='pan'?' draw':'')+(cls?' '+cls:'')} ref={box}>
    {children}
    <canvas ref={cv} aria-label="Defect 사진" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={()=>{drag.current=null;}} onContextMenu={e=>e.preventDefault()}/>
    {!img&&<p className="klm-pw-msg">{msg}</p>}
    {!mz&&V&&(v||lock)&&<span className="klm-pw-zb">{v?`확대 ×${(V.s/fz).toFixed(1)}, 원래 크기의 ${Math.round(V.s*100)}%`:''}{v&&lock?', ':''}{lock?'🔒 고정':''}</span>}
  </div>;
}

/** 키를 받을 곳: 새 창 = 그 문서, 화면 안 칸 = 그 칸(초점이 칸 안일 때만 — 처음 창 리스트의 ↑↓ 와 겹치지 않게). */
export function useWinKeys(win:Window|null,root:React.RefObject<HTMLElement|null>,on:(e:KeyboardEvent)=>void){
  const ref=useRef(on);ref.current=on;
  useEffect(()=>{const t:Document|HTMLElement|null=win?win.document:root.current;if(!t)return;
    try{if(win){win.document.body.tabIndex=-1;win.document.body.focus();}else root.current?.focus({preventScroll:true});}catch{/* */}
    const h=(e:Event)=>ref.current(e as KeyboardEvent);t.addEventListener('keydown',h);return()=>t.removeEventListener('keydown',h);},[win,root]);
}
/** 키를 사진 창 동작으로 바꾸지 않을 곳(글 칸, 고르기). 체크, 라디오에 눌림이 남아도 키는 받음. */
export const typing=(t:EventTarget|null)=>{const x=t as HTMLInputElement|null;return !!x&&(/^(SELECT|TEXTAREA)$/.test(x.tagName)||x.tagName==='INPUT'&&!/^(checkbox|radio)$/.test(x.type));};

function PhotoView({n,k,item,go,onClose,win,nChk,onCheck}:{n:number;k:number;item:PwItem|null;go:(k:number)=>void;onClose:()=>void;win:Window|null;nChk:number;onCheck:()=>void}){
  const doc=win?.document??document;
  const [img,setImg]=useState<HTMLImageElement|null>(null),[err,setErr]=useState(''),[bar,setBar]=useState<Bar|null>(null);
  const [lock,setLock]=useState(()=>ls.get('klm.pwLock')==='1'),[fit,setFit]=useState(0),[zv,setZv]=useState<[number,boolean]>([0,false]);
  const [mz,setMz]=useState(false),[tool,setTool]=useState<Tool>('line'),[sh,setSh]=useState<Sh[]>([]);
  const [barUm,setBarUm]=useState(''),[fovUm,setFovUm]=useState(''),[basis,setBasis]=useState<'bar'|'fov'>(()=>ls.get('klm.pwBasis')==='fov'?'fov':'bar');
  const root=useRef<HTMLDivElement>(null);

  // 사진 바뀜 = 측정 비움
  useEffect(()=>{
    let stop=false;setSh([]);setErr('');
    if(!item){setImg(null);return;}
    void item.load().then(u=>{if(stop)return;if(!u){setImg(null);setErr('사진을 읽지 못함');return;}
      const im=new Image();im.onload=()=>{if(stop)return;const b=barOf(im);setBar(b);setImg(im);
        setBarUm(b?ls.get('klm.barUm.'+b.w)??'':'');setFovUm(ls.get('klm.fovUm.'+im.naturalWidth)??'');};
      im.onerror=()=>{if(!stop){setImg(null);setErr('사진을 읽지 못함');}};im.src=u;});
    return()=>{stop=true;};
  },[item?.key]); // eslint-disable-line react-hooks/exhaustive-deps
  const iw=img?.naturalWidth??1;
  function flipLock(on:boolean){setLock(on);ls.set('klm.pwLock',on?'1':'0');}

  // µm / 사진 픽셀
  const nb=+barUm,nf=+fovUm,uBar=bar&&nb>0?nb/bar.w:0,uFov=img&&nf>0?nf/iw:0,um=basis==='bar'?uBar:uFov;

  // 키: ↑↓ ←→ PageUp PageDown J K = 다음 사진(리스트도 같이), Home End, Esc 0 = 창 맞춤, F L = 고정, M = 크기 측정
  useWinKeys(win,root,e=>{
    const t=e.target as HTMLElement|null;if(typing(t))return;
    if(e.altKey||e.metaKey)return;const key=e.key.length===1?e.key.toLowerCase():e.key;
    // Space = 저장 목록 ☑. 눌림이 남은 단추, 체크에서 떼면 그 단추가 눌리므로 초점을 창으로 옮김
    if(key===' '&&!e.ctrlKey){e.preventDefault();if(t&&t!==doc.body&&t!==root.current)t.blur?.();if(item)onCheck();return;}
    if(mz){
      if(key==='Escape'||(key==='m'&&!e.ctrlKey)){setMz(false);e.preventDefault();return;}
      if((e.ctrlKey&&key==='z')||key==='Delete'||key==='Backspace'){setSh(L=>L.slice(0,-1));e.preventDefault();return;}
      const tl=TOOLS.find(x=>x[2]===key);if(tl&&!e.ctrlKey){setTool(tl[0]);e.preventDefault();return;}
    }else if(key==='m'&&!e.ctrlKey){setMz(true);e.preventDefault();return;}
    if(e.ctrlKey)return;
    const mv=({ArrowDown:1,ArrowRight:1,PageDown:1,j:1,ArrowUp:-1,ArrowLeft:-1,PageUp:-1,k:-1} as Record<string,number>)[key];
    if(mv){if(n)go(k<0?0:Math.max(0,Math.min(n-1,k+mv)));e.preventDefault();}
    else if(key==='Home'||key==='End'){if(n)go(key==='Home'?0:n-1);e.preventDefault();}
    else if(key==='Escape'||key==='0'){if(key==='Escape'&&!win&&!zv[1])onClose();else setFit(x=>x+1);e.preventDefault();}   // 화면 안 칸 = 창 맞춤에서 Esc 한 번 더 = 닫기
    else if(key==='f'||key==='l'){flipLock(!lock);e.preventDefault();}
  });

  const zt=zv[0]?(zv[0]>=10?String(Math.round(zv[0])):zv[0].toFixed(2)):'';
  const pct=uBar&&uFov?(uBar/uFov-1)*100:null;
  const saveUm=(kind:'bar'|'fov',t:string)=>{if(kind==='bar'){setBarUm(t);if(bar)ls.set('klm.barUm.'+bar.w,t);}else{setFovUm(t);if(img)ls.set('klm.fovUm.'+iw,t);}};
  const pickBasis=(b:'bar'|'fov')=>{setBasis(b);ls.set('klm.pwBasis',b);};
  return <div className={'klm-pw'+(mz?' mz':'')} ref={root} tabIndex={-1}>
    <div className="klm-pw-tb">
      <label className={'klm-pw-b'+(lock?' on':'')} title="켜면 지금 확대 배율과 보는 곳을 다음 사진에도 그대로 씁니다 (F). 끄면 사진을 바꿀 때 창 맞춤.">
        <input type="checkbox" checked={lock} onChange={e=>flipLock(e.target.checked)}/> 🔒 확대, 위치 고정</label>
      <button type="button" className={'klm-pw-b'+(mz?' on':'')} onClick={()=>setMz(x=>!x)} title="사진 픽셀로 크게 띄워 직선, 원, 사각형으로 길이와 넓이를 잽니다 (M). 보기만, 저장 없음">{mz?'측정 끝내기 (Esc)':'크기 측정 (M)'}</button>
      <span className="klm-pw-nav"><button type="button" aria-label="앞 사진" disabled={!n||k<=0} onClick={()=>go(Math.max(0,k-1))}>‹</button>
        <b>{k>=0?k+1:'–'} / {n}</b><button type="button" aria-label="다음 사진" disabled={!n||k>=n-1} onClick={()=>go(k<0?0:k+1)}>›</button></span>
      <div className="klm-pw-hd">{item?item.head:'이 defect 는 사진 없음 (↓ = 사진 있는 defect)'}</div>
      {item&&<label className={'klm-pw-b klm-pw-ck'+(item.checked?' on':'')} title="저장 목록에 넣기, 빼기 (Space). 엑셀, zip 저장은 처음 창 Defect 리스트에서">
        <input type="checkbox" checked={item.checked} onChange={onCheck}/> 저장 ☑ (Space)</label>}<span className="klm-pw-n">☑ {nChk}개</span>
      {!win&&<button type="button" className="klm-pw-b" onClick={onClose}>닫기</button>}
    </div>
    {item&&<div className="klm-pw-cap"><b>{item.name}</b><span>{item.path}</span></div>}
    <div className="klm-pw-main">
      <div className="klm-pw-l">
        {mz&&<div className="klm-pw-mzbar" role="toolbar" aria-label="측정 도구">{TOOLS.map(([t,nm,key])=><button key={t} type="button" className={tool===t?'on':''} title={`${key} 키`} onClick={()=>setTool(t)}>{nm}</button>)}
          <span className="sep"/><button type="button" title="Ctrl+Z" disabled={!sh.length} onClick={()=>setSh(L=>L.slice(0,-1))}>되돌리기</button><button type="button" disabled={!sh.length} onClick={()=>setSh([])}>모두 지우기</button>
          <span className="zl">{zt?`확대 ×${zt} (사진 1픽셀 = 화면 ${zt}픽셀)`:''}</span></div>}
        <ImgCanvas img={img} msg={!item?'사진 없음':err||'사진 읽는 중…'} win={win} lock={lock} lockKey="klm.pwLockV" fit={fit} mz={mz} tool={tool} sh={sh} setSh={setSh} um={um}
          deco={bar?{...bar,text:`눈금 막대 ${bar.w} px`}:null} onView={(s,z)=>setZv(o=>o[0]===s&&o[1]===z?o:[s,z])}/>
      </div>
      {mz&&<aside className="klm-pw-side">
        <h4>사진 픽셀 크기</h4>
        <div className={'klm-pw-sc'+(basis==='bar'?' on':'')}>
          <label className="rad"><input type="radio" name="klmBasis" checked={basis==='bar'} onChange={()=>pickBasis('bar')}/> 눈금 막대</label>
          {bar?<><p>사진 아래 띠에서 찾음: <b>{bar.w} px</b> (줄 {bar.y+1} ~ {bar.y+bar.h}, 노란 점선)</p>
            <p className="in">막대 글자 = <input type="number" step="any" min="0" aria-label="눈금 막대 길이 µm" value={barUm} onChange={e=>saveUm('bar',e.target.value)} placeholder="예: 40"/> µm</p>
            <p>{uBar?<><b>{f(uBar,6)}</b> µm / px</>:'사진 아래 막대 옆 글자(µm)를 적으세요. 막대 길이마다 이 PC 가 기억합니다'}</p></>
          :<p>눈금 막대를 찾지 못함 (사진 아래 띠에 흰 가로 막대 없음)</p>}
        </div>
        <div className={'klm-pw-sc'+(basis==='fov'?' on':'')}>
          <label className="rad"><input type="radio" name="klmBasis" checked={basis==='fov'} onChange={()=>pickBasis('fov')}/> FOV (사진 폭)</label>
          <p className="in">FOV = <input type="number" step="any" min="0" aria-label="FOV µm" value={fovUm} onChange={e=>saveUm('fov',e.target.value)} placeholder="예: 196.65"/> µm ÷ {iw} px</p>
          <p>{uFov?<><b>{f(uFov,6)}</b> µm / px</>:'사진 아래 FOV 글자를 적으세요'}</p>
        </div>
        {pct!==null&&<p className={'klm-pw-diff'+(Math.abs(pct)>=.1?' warn':'')}>두 값 차이 {f(Math.abs(pct),2)} % ({basis==='bar'?'FOV':'막대'} 기준으로 바꾸면 100 µm 가 {f(basis==='bar'?100/uBar*uFov:100/uFov*uBar,2)} µm)</p>}
        <MeasList sh={sh} setSh={setSh} um={um}/>
        {item&&<><h4>참고, 장비 값 (.001)</h4><p className="ref">{item.ref}</p></>}
        <p className="hp">휠 = 확대 (사진 픽셀의 64배까지, 12배부터 픽셀 격자), 오른쪽 끌기 또는 [옮기기] = 사진 옮기기, 네모 점 끌기 = 고치기, 1 2 3 4 = 도구, Ctrl+Z = 되돌리기, 0 = 사진 전체, ↑↓ = 다음 사진 (측정 비움), Esc = 측정 끝</p>
      </aside>}
    </div>
    {!mz&&<p className="klm-pw-help">↑↓ ←→ = 다음 사진 (지도, 리스트도 같이), Space = 저장 ☑, 누르기 = 2배, Shift 또는 오른쪽 누르기 = 절반, 휠 = 확대, 끌기 = 옮기기, Esc 또는 0 = 창 맞춤, F = 확대, 위치 고정, M = 크기 측정</p>}
  </div>;
}

/** 측정 목록(오른쪽 칸). */
export function MeasList({sh,setSh,um}:{sh:Sh[];setSh:React.Dispatch<React.SetStateAction<Sh[]>>;um:number}){
  return <><h4>측정 ({sh.length}개)</h4>
    {sh.length?<ol className="klm-pw-ls">{sh.map((q,i)=>{const m=measVal(q,um);return <li key={i}><span className="n">{NUM[i]||i+1}</span><span className="v">{NM[q.t]}, {m.px}{m.um&&<><br/><b>{m.um}</b></>}</span>
      <button type="button" aria-label={`${i+1}번 지우기`} onClick={()=>setSh(L=>L.filter((_,j)=>j!==i))}>✕</button></li>;})}</ol>
      :<p className="hp">사진 위에서 끌어 그리면 여기에 길이, 넓이가 나옵니다.</p>}</>;
}
