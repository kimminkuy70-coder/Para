import {useEffect,useMemo,useRef,useState} from 'react';
import type {ReactNode} from 'react';

/* Wafer Stack 2 차: 3D Layer Stack(canvas), Top view 여는 움직임 10. 그리기 = 시안 docs/design/WaferStack_전체과정_시안.html 의
   paintStack, zTarget, yOf, proj, layerAt, defAtStack, placeCo, fly10, drawBuild(B10) 를 그대로 옮김(가짜 자료 LOT, T 대신 엔진 결과).
   결함 자리(E2, 화면이 셈) = 맨 아래 Layer 기준: Die 번호 × Die 크기 + Die 안 µm − base[Layer][Wafer](맨 아래까지 더한 보정 값). */

// 엔진 결과 중 이 파일이 쓰는 것만(WaferStack.tsx 의 Result, Rows 와 같은 꼴)
type SLayer={key:string;kind:string;maps:Record<string,[number,number][]>;pitch:[number,number]|null};
type SChain={root:[string,number];steps:{layer:string;defects:number[];dashed:boolean}[]};
export type SRes={layers:SLayer[];res:Record<string,{st:string;lo:(number|null)[]}>;base:Record<string,Record<string,[number|null,number|null]>>;chains:SChain[]};
export type SRows=Record<string,{rows:[string,number,number,number|null,number|null,...unknown[]][]}>;

type Pt={j:number;u:number;w:number;s:string};   // 판 좌표(가운데 0, 반지름 SR, w = 아래로), s = 't' 관통, 'c' 확인 필요, 'n' 그 밖
type Plate={key:string;has:boolean;dies:[number,number,number,number][];pts:Pt[];at:Map<number,Pt>;n:number;t:number};
type Line={a:Pt;la:number;b:Pt;lb:number;dash:boolean;ch:number};
export type Stack={keys:string[];plates:Plate[];lines:Line[];chains:{from:number;to:number}[];chainOf:Map<string,number>};

const VW=400,SD=210,SR=105,SS=2,G0=20,EX=64,A0=62*Math.PI/180,B0=-Math.PI/4,AMIN=4*Math.PI/180,AMAX=86*Math.PI/180,NA=.06,ND=9;
const K0=Math.cos(A0),V0=Math.sin(A0);
export const SHORT:Record<string,string>={kla:'KLA',cam_scan:'Cam 스캔',cam_rev:'Cam 리뷰',empty:'자료 없음'};
const key2=(L:string,j:number)=>L+'#'+j;

/** 엔진 결과 → 한 Wafer 의 판들(맨 아래 = 0). Die 칸 = 모든 Layer 맵 + 결함 Die 를 합친 범위의 가운데가 판 가운데 */
export function stackOf(r:SRes,rows:SRows,wafer:string):Stack{
  const keys=r.layers.map(L=>L.key),pt=r.layers.find(L=>L.pitch)?.pitch||null,pw=pt?.[0]||1000,ph=pt?.[1]||1000;
  const all:[number,number][]=[];
  for(const L of r.layers){all.push(...(L.maps[wafer]||[]));for(const u of rows[L.key]?.rows||[])if(u[0]===wafer)all.push([u[1],u[2]]);}
  if(!all.length)all.push([0,0]);
  const xs=all.map(a=>a[0]),ys=all.map(a=>a[1]),x0=Math.min(...xs)*pw,x1=(Math.max(...xs)+1)*pw,y0=Math.min(...ys)*ph,y1=(Math.max(...ys)+1)*ph;
  const cx=(x0+x1)/2,cy=(y0+y1)/2,R=Math.hypot(x1-x0,y1-y0)/2||1,k=SR*.97/R;
  const uni=[...new Map(all.map(a=>[a.join(','),a])).values()];
  const plates=r.layers.map((L,l):Plate=>{
    const own=L.maps[wafer]||[],U=rows[L.key]?.rows||[],st=r.res[L.key]?.st||'',b=r.base[L.key]?.[wafer]||[0,0],bx=b[0]||0,by=b[1]||0;
    const pts:Pt[]=[],at=new Map<number,Pt>();let n=0,t=0;
    U.forEach((u,j)=>{if(u[0]!==wafer)return;n++;const s=l&&st[j]==='t'?'t':l&&st[j]==='c'?'c':'n';if(s==='t')t++;
      if(u[3]===null||u[4]===null)return;
      const mx=u[1]*pw+(pt?u[3]-bx:pw/2),my=u[2]*ph+(pt?ph-(u[4]-by):ph/2);   // Die 칸에 가두지 않음: 보정 값이 Die 보다 크면 옆 Die 로 넘어가야 위아래 점이 맞음
      const p={j,u:(mx-cx)*k,w:-(my-cy)*k,s};pts.push(p);at.set(j,p);});
    const dies=(own.length?own:uni).map(([X,Y]):[number,number,number,number]=>[(X*pw-cx)*k,-((Y+1)*ph-cy)*k,pw*k,ph*k]);
    return {key:L.key,has:own.length>0||n>0,dies,pts,at,n,t};
  });
  const lines:Line[]=[],chains:{from:number;to:number}[]=[],chainOf=new Map<string,number>();
  for(const c of r.chains){
    const root=rows[c.root[0]]?.rows[c.root[1]];if(!root||root[0]!==wafer)continue;
    const ci=chains.length,li=c.steps.map(s=>keys.indexOf(s.layer));if(li.some(x=>x<0))continue;
    chains.push({from:li[0],to:li[li.length-1]});
    c.steps.forEach((s,n)=>{for(const j of s.defects){chainOf.set(key2(s.layer,j),ci);
      if(!n)continue;const prev=c.steps[n-1],lo=r.res[s.layer]?.lo[j],i=lo!==null&&lo!==undefined&&prev.defects.includes(lo)?lo:prev.defects[0];
      const a=plates[li[n-1]].at.get(i),bb=plates[li[n]].at.get(j);
      if(a&&bb)lines.push({a,la:li[n-1],b:bb,lb:li[n],dash:s.dashed||bb.s==='c',ch:ci});}});
  }
  return {keys,plates,lines,chains,chainOf};
}

/* ------------------------------------------------------------------ 움직임 곡선(시안 그대로) */
const clamp=(v:number)=>Math.min(1,Math.max(0,v)),lerp=(a:number,b:number,t:number)=>a+(b-a)*t;
const mvO=(t:number)=>t>=1?1:1-2**(-10*t);
const mvS=(t:number)=>t>=1?1:(1-(1+9*t)*Math.exp(-9*t))/(1-10*Math.exp(-9));
const mvC=(t:number)=>t<.5?4*t**3:1-(2-2*t)**3/2;
const mvB=(t:number)=>t>=1?1:1-Math.exp(-10*t)*Math.cos(11*t);
const mvP=(t:number,a:number,b:number)=>clamp((t-a)/(b-a));
export const FLY_MS=350;   // 0.35초(소유자 12-07 '2배 빠르게')
export const quiet=()=>window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;   // 앱 = 애니메이션 줄이기 설정이면 건너뜀

type Spr={v:number;t:number;u:number;k:number;c:number;at:number};
const sp=(v:number,k=260,c=24):Spr=>({v,t:v,u:0,k,c,at:0});
function stepS(s:Spr,dt:number,now:number){
  if(now<s.at)return true;
  for(let h=0;h<2;h++){s.u+=(s.k*(s.t-s.v)-s.c*s.u)*dt/2;s.v+=s.u*dt/2;}
  if(Math.abs(s.t-s.v)<.004&&Math.abs(s.u)<.004){s.v=s.t;s.u=0;return false;}
  return true;
}
const wrapA=(a:number)=>a-2*Math.PI*Math.round(a/(2*Math.PI));
const tok=(el:Element,n:string,f:string)=>(el.ownerDocument.defaultView||window).getComputedStyle(el).getPropertyValue(n).trim()||f;

// 판 = 원에서 Notch 자리만 V 로 파냄(아래 = 판 좌표 +w)
const DISK=new Path2D(),RIM:[number,number][]=[];
DISK.arc(0,0,SR-.5,Math.PI/2+NA,Math.PI/2-NA+2*Math.PI);DISK.lineTo(0,SR-ND);DISK.closePath();
for(let i=0;i<=72;i++){const a=Math.PI/2+NA+(2*Math.PI-2*NA)*i/72;RIM.push([SR*Math.cos(a),SR*Math.sin(a)]);}
RIM.push([0,SR-ND]);

export type FlyInfo={img:HTMLCanvasElement;x:number;y:number;r:number;A:number;B:number;to:string;go:(t0:number)=>void};   // go = 덮개가 처음 그린 때(화면이 늦게 그려져도 움직임 전체가 보이게)

type Props={S:Stack;wafer:string;sel:string;hot:string;win?:Window|null;
  onLayer:(k:string,fly?:FlyInfo)=>void;onDefect:(L:string,j:number)=>void;onWafer:(d:number)=>void;
  tip:(L:string,j:number)=>string;co?:(L:string,j:number,close:()=>void)=>ReactNode;onPop?:()=>void;popped?:boolean;flyTo?:(k:string)=>string};

/** 3D Layer Stack. 마우스를 올리면 펼침, 끌기 = 돌리기(Shift, 오른쪽 끌기 = 옮기기), 휠 = 확대, Layer 누르기 = 그 Layer Top view(움직임 10), 두 번 = 고정 */
export function LayerStack(P:Props){
  const stage=useRef<HTMLDivElement>(null),cv=useRef<HTMLCanvasElement>(null),tipEl=useRef<HTMLDivElement>(null),coRef=useRef<HTMLDivElement>(null);
  const [locked,setLocked]=useState(false);
  const p=useRef(P);p.current=P;
  const lockR=useRef(false);lockR.current=locked;
  const api=useRef<{kick:()=>void;layout:()=>void;go:(l:number)=>void;fit:()=>void;reset:()=>void;setWafer:(dir:number)=>void}|null>(null);
  const NL=P.S.keys.length,layer=Math.max(0,P.S.keys.indexOf(P.sel));
  const hotL=P.hot?P.hot.slice(0,P.hot.lastIndexOf('#')):'',hotJ=P.hot?+P.hot.slice(P.hot.lastIndexOf('#')+1):-1;
  const coOn=!!P.win&&!!P.co&&hotL!==''&&!!P.S.plates[P.S.keys.indexOf(hotL)]?.at.get(hotJ);

  useEffect(()=>{
    const st=stage.current!,c=cv.current!,ctx=c.getContext('2d')!,W=st.ownerDocument.defaultView||window;
    let VH=470,G1=40,hov=-1,inStage=false,hovS:{l:number;j:number}|null=null,raf=0,last=0,leaveT=0;
    let mo:{l:number;t0:number}|null=null,mvGap=0;
    const S0=p.current.S,n0=S0.keys.length;
    const zs=S0.keys.map((_,l)=>sp(l*G0)),drop=S0.keys.map(()=>sp(0,220,22));
    const sYaw=sp(B0,300,30),sTilt=sp(A0,300,30),sZoom=sp(1,300,30),sPx=sp(0,300,30),sPy=sp(0,300,30),cams=[sYaw,sTilt,sZoom,sPx,sPy];
    const maps=S0.keys.map(()=>{const m=W.document.createElement('canvas');m.width=m.height=SD*SS;return m;});
    let C:Record<string,string>={};
    const colors=()=>{C={carry:tok(st,'--ws-t','#e8590c'),cc:tok(st,'--ws-c','#f59f00'),nw:tok(st,'--grey-500','#8a96a3'),line:tok(st,'--line','#e3e8ec'),strong:tok(st,'--line-strong','#c5ced6'),
      sunk:tok(st,'--bg-sunken','#f1f4f6'),t1:tok(st,'--text-1','#1d2733'),t2:tok(st,'--text-2','#5b6672'),brand:tok(st,'--brand','#1b345f'),edge:tok(st,'--slate-100','#e3e8ec')};};
    const S=()=>p.current.S,lay=()=>Math.max(0,S().keys.indexOf(p.current.sel)),isOpen=()=>lockR.current||inStage||hov>=0;
    const cam=(t=false)=>{const g=(s:Spr)=>t?s.t:s.v,A=g(sTilt),B=g(sYaw);return{K:Math.cos(A),V:Math.sin(A),B,cb:Math.cos(B),sb:Math.sin(B),S:g(sZoom),ox:VW/2+g(sPx),oy:VH/2+g(sPy),A};};
    type Cam=ReturnType<typeof cam>;
    const zTarget=()=>{const l0=lay(),c0=lockR.current||hov<0?l0:hov,o=isOpen();return S().keys.map((_,l)=>o?l*G1+(l>c0?EX:0):l*G0+(l>l0?14:0));};
    const proj=(v:Cam,u:number,w:number,y:number):[number,number]=>[u*v.cb-w*v.sb,(u*v.sb+w*v.cb)*v.K+y];
    const yOf=(v:Cam,l:number)=>8+zs[n0-1].v*v.V/2-zs[l].v*v.V-drop[l].v-(mvGap&&mo&&l>mo.l?mvGap*v.V:0);
    const al=(l:number)=>Math.max(0,1-drop[l].v/48);
    const ghost=(l:number)=>{if(!mo||l!==mo.l)return 1;const t=(performance.now()-mo.t0)/FLY_MS;return t<0?1:clamp((t-.6)/.3);};   // 빠져나간 자리는 비었다가 간격이 닫히며 돌아옴
    function face(g:CanvasRenderingContext2D,l:number,s:number){
      const pl=S().plates[l];g.save();g.clip(DISK);
      if(!pl.has){g.fillStyle=C.sunk;g.fill(DISK);g.setLineDash([3/s,3/s]);g.lineWidth=.7/s;g.strokeStyle=C.strong;g.beginPath();for(const d of pl.dies)g.rect(...d);g.stroke();g.restore();return;}
      g.fillStyle='#fff';g.fill(DISK);g.lineWidth=.7/s;g.strokeStyle=C.line;g.beginPath();for(const d of pl.dies)g.rect(...d);g.stroke();
      for(const [s0,col,r0] of [['n',C.nw,1.3],['c',C.cc,2.1],['t',C.carry,2.1]] as const){const r=r0/s;g.beginPath();
        for(const q of pl.pts)if(q.s===s0){g.moveTo(q.u+r,q.w);g.arc(q.u,q.w,r,0,7);}g.fillStyle=col;g.fill();}
      g.restore();
    }
    function drawMaps(){S().plates.forEach((_,l)=>{const g=maps[l].getContext('2d')!;g.setTransform(SS,0,0,SS,SR*SS,SR*SS);g.clearRect(-SR,-SR,SD,SD);face(g,l,1);});}
    function rimPath(v:Cam,y:number){const q=new Path2D();RIM.forEach(([u,w],i)=>{const [x,yy]=proj(v,u,w,y);if(i)q.lineTo(x,yy);else q.moveTo(x,yy);});q.closePath();return q;}
    const ell=(g:CanvasRenderingContext2D,y:number,r:number,K:number)=>{g.beginPath();g.ellipse(0,y,r,r*K,0,0,7);};
    function paint(){
      const g=ctx,dpr=c.width/VW,v=cam(),{K,V,S:Z}=v,l0=lay(),cur=hov>=0?hov:l0,open=isOpen(),D=S(),pr=p.current;
      if(!c.width)return;
      const fs=VW/(c.clientWidth||VW),u=fs/Z;   // 글자, 선, 점 = 화면 크기 그대로(카드, 새 창 같음)
      g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,VW,VH);
      g.setTransform(dpr*Z,0,0,dpr*Z,dpr*v.ox,dpr*v.oy);
      ell(g,yOf(v,0)+drop[0].v+14*V,SR*1.04,K);g.fillStyle='rgba(38,50,56,.07)';g.fill();
      const sharp=dpr*Z>SS*1.2;
      const drawLayer=(l:number)=>{
        const y=yOf(v,l),a=al(l)*ghost(l),dim=open&&l!==cur;if(a<=0)return null;
        g.globalAlpha=a*(dim?.14:1);ell(g,y+4.5*V,SR,K);g.fillStyle=C.edge;g.fill();
        g.save();g.transform(1,0,0,K,0,y);g.rotate(v.B);
        if(l===cur&&sharp)face(g,l,Z);else g.drawImage(maps[l],-SR,-SR,SD,SD);
        g.restore();
        const rim=rimPath(v,y);g.globalAlpha=a*(dim?.45:1);g.lineWidth=(l===l0?2:1)*u;g.strokeStyle=l===l0?C.brand:C.strong;g.stroke(rim);
        return rim;
      };
      // 관통 = 선. 고른 결함이 있으면 그 사슬만, 펼치면 그 Layer 를 지나는 사슬만 진하게
      const hc=pr.hot?D.chainOf.get(pr.hot):undefined;
      const on=(ch:number)=>hc!==undefined?ch===hc:open?D.chains[ch].from<=cur&&D.chains[ch].to>=cur:true;
      const focus=hc!==undefined||open,enter=Math.min(1,...drop.map(s=>Math.max(0,1-s.v/48)));
      const nr=4.5*u,ring=(q:Path2D,x:number,y:number)=>{q.moveTo(x+nr,y);q.ellipse(x,y,nr,Math.max(nr*K,.8*u),0,0,7);};
      const Pp={cold:new Path2D(),hot:new Path2D(),dash:new Path2D(),nodes:new Path2D(),top:new Path2D()};
      for(const ln of D.lines){const h=focus&&on(ln.ch),[ax,ay]=proj(v,ln.a.u,ln.a.w,yOf(v,ln.la)),[bx,by]=proj(v,ln.b.u,ln.b.w,yOf(v,ln.lb));
        const q=ln.dash?Pp.dash:h?Pp.hot:Pp.cold;q.moveTo(ax,ay);q.lineTo(bx,by);
        if(h){ring(open&&ln.la===cur?Pp.top:Pp.nodes,ax,ay);ring(open&&ln.lb===cur?Pp.top:Pp.nodes,bx,by);}}
      const lines=(a:number)=>{g.strokeStyle=C.carry;g.globalAlpha=(focus?.16:.7)*enter*a;g.lineWidth=1.1*u;g.stroke(Pp.cold);g.globalAlpha=enter*a;g.lineWidth=1.8*u;g.stroke(Pp.hot);
        g.strokeStyle=C.cc;g.setLineDash([4*u,3*u]);g.lineWidth=1.6*u;g.stroke(Pp.dash);g.setLineDash([]);};
      if(open){D.keys.forEach((_,l)=>{if(l!==cur)drawLayer(l);});lines(1);g.strokeStyle=C.carry;g.lineWidth=1.4*u;g.stroke(Pp.nodes);
        const rim=drawLayer(cur);if(rim){g.save();g.clip(rim);lines(.42);g.restore();}
        g.globalAlpha=enter;g.strokeStyle=C.carry;g.lineWidth=1.4*u;g.stroke(Pp.top);}
      else{D.keys.forEach((_,l)=>drawLayer(l));lines(1);g.strokeStyle=C.carry;g.lineWidth=1.4*u;g.stroke(Pp.nodes);}
      const mark=(l:number,j:number,col:string,w:number)=>{const q=D.plates[l]?.at.get(j);if(!q||al(l)<=0)return;const [x,y]=proj(v,q.u,q.w,yOf(v,l));
        g.globalAlpha=1;g.beginPath();g.ellipse(x,y,8*u,Math.max(8*u*K,2*u),0,0,7);g.lineWidth=w*u;g.strokeStyle=col;g.stroke();};
      if(hc!==undefined||pr.hot){const hl=D.keys.indexOf(pr.hot.slice(0,pr.hot.lastIndexOf('#')));if(hl>=0)mark(hl,+pr.hot.slice(pr.hot.lastIndexOf('#')+1),C.brand,2);}
      if(hovS)mark(hovS.l,hovS.j,C.t1,1.6);
      // 글자 = 화면 크기 그대로
      g.setTransform(dpr,0,0,dpr,0,0);g.textBaseline='middle';
      const F=(w:number,px:number)=>`${w} ${px*fs}px Pretendard, "Malgun Gothic", sans-serif`;
      for(let l=0;l<D.keys.length;l++){const a=al(l);if(a<=0||!(open||l===l0))continue;
        const y=v.oy+Z*yOf(v,l),pl=D.plates[l];g.globalAlpha=a;
        g.textAlign='right';g.fillStyle=l===cur||l===l0?C.t1:C.t2;g.font=F(l===l0?700:400,13);g.fillText(D.keys[l],v.ox-Z*SR-10*fs,y);
        g.textAlign='left';g.fillStyle=C.t2;g.font=F(700,11);
        g.fillText(`${pl.has?(l?`${pl.t}/${pl.n}`:String(pl.n)):'없음'}${lockR.current&&l===l0?'  고정':''}`,v.ox+Z*SR+8*fs,y);}
      const nl=open?cur:l0;
      if(al(nl)>0){const [nx,ny]=proj(v,0,SR-ND,yOf(v,nl)),dx=-v.sb,dy=v.cb*K,n=Math.hypot(dx,dy)||1;
        g.globalAlpha=al(nl);g.textAlign='center';g.fillStyle=C.t2;g.font=F(700,10);g.fillText('Notch',v.ox+Z*nx-dx/n*22*fs,v.oy+Z*ny-dy/n*9*fs);}
      g.globalAlpha=1;
      placeCo(v);
    }
    // 새 창 말풍선 = 고른 결함에서 선을 이어 정보(돌리거나 확대해도 선이 결함을 따라감)
    let coSide=0,coKey='';
    function placeCo(v:Cam){
      const co=coRef.current;if(!co)return;const pr=p.current,D=S(),i=pr.hot.lastIndexOf('#'),l=D.keys.indexOf(pr.hot.slice(0,i)),q=l>=0?D.plates[l].at.get(+pr.hot.slice(i+1)):undefined;
      if(!q||al(l)<=0){co.style.visibility='hidden';return;}
      const r=st.getBoundingClientRect(),cr=c.getBoundingClientRect(),k=cr.width/VW,[px,py]=proj(v,q.u,q.w,yOf(v,l));
      const ax=cr.left-r.left+(v.ox+v.S*px)*k,ay=cr.top-r.top+(v.oy+v.S*py)*k,b=co.querySelector<HTMLElement>('.ws-co-b');if(!b)return;
      if(pr.hot!==coKey){coKey=pr.hot;coSide=ax>r.width/2?1:-1;}
      const bw=b.offsetWidth,bh=b.offsetHeight,m=10,cl=(x:number,a:number,z:number)=>Math.max(a,Math.min(z,x));
      const x=cl(coSide>0?ax+56:ax-56-bw,m,r.width-bw-m),y=cl(ay-bh-48>m?ay-bh-48:ay+48,m,r.height-bh-m);
      b.style.left=x+'px';b.style.top=y+'px';
      const ln=co.querySelector('line')!,ci=co.querySelector('circle')!;
      ln.setAttribute('x1',String(ax));ln.setAttribute('y1',String(ay));ln.setAttribute('x2',String(cl(ax,x,x+bw)));ln.setAttribute('y2',String(cl(ay,y,y+bh)));
      ci.setAttribute('cx',String(ax));ci.setAttribute('cy',String(ay));co.style.visibility='';
    }
    function tick(now:number){
      const dt=Math.min(.034,(now-last)/1000||.016);last=now;let run=false;
      for(const s of [...zs,...drop,...cams])if(stepS(s,dt,now))run=true;
      if(mo&&mo.t0<Infinity){const t=(now-mo.t0)/FLY_MS;mvGap=40*mvC(mvP(t,0,.2))*(1-mvC(mvP(t,.55,.85)));if(t>=1){mo=null;mvGap=0;}else run=true;}
      paint();raf=run?W.requestAnimationFrame(tick):0;
    }
    const kick=()=>{if(!raf){last=performance.now();raf=W.requestAnimationFrame(tick);}};
    const layout=()=>{zTarget().forEach((v,l)=>{zs[l].t=v;});kick();};
    function fit(){
      const w0=st.clientWidth,h0=st.clientHeight;if(w0<20||h0<20)return;
      VH=Math.round(Math.min(760,Math.max(470,VW*h0/Math.max(1,w0))));
      G1=Math.max(G0,Math.min(56,(VH-56-SD*K0-EX*V0)/Math.max(1,n0-1)/V0));
      zTarget().forEach((v,l)=>{zs[l].v=zs[l].t=v;});
      const w=Math.min(w0,h0*VW/VH),h=w*VH/VW,d=W.devicePixelRatio||1;
      Object.assign(c.style,{width:w+'px',height:h+'px',left:(w0-w)/2+'px',top:(h0-h)/2+'px'});
      c.width=Math.round(w*d);c.height=Math.round(h*d);colors();drawMaps();paint();
    }
    function layerAt(e:{clientX:number;clientY:number}){
      const r=c.getBoundingClientRect(),v=cam(true),zt=zTarget(),base=8+zt[n0-1]*v.V/2,
        x=((e.clientX-r.left)*VW/r.width-v.ox)/v.S,y=((e.clientY-r.top)*VH/r.height-v.oy)/v.S;
      const hit=(l:number)=>{const dy=(y-base+zt[l]*v.V)/v.K;return x*x+dy*dy<=SR*SR;};
      if(lockR.current&&hit(lay()))return lay();
      for(let l=n0-1;l>=0;l--)if(hit(l))return l;
      return -1;
    }
    function scr(){const r=c.getBoundingClientRect(),q=r.width/VW,v=cam();return(l:number,pt:Pt)=>{const [x,y]=proj(v,pt.u,pt.w,yOf(v,l));return[r.left+(v.ox+v.S*x)*q,r.top+(v.oy+v.S*y)*q];};}
    // 마우스 아래 결함: 펼친 Layer 의 결함 먼저, 없으면 그 Layer 를 지나는 관통 결함의 다른 Layer 자리
    function defAt(e:{clientX:number;clientY:number},rad:number){
      const cur=hov>=0?hov:lay(),at=scr(),D=S();let best:{l:number;j:number}|null=null,bd=rad*rad;
      const test=(l:number,pt:Pt)=>{if(al(l)<1)return;const [x,y]=at(l,pt),d=(x-e.clientX)**2+(y-e.clientY)**2;if(d<bd){bd=d;best={l,j:pt.j};}};
      D.plates[cur]?.pts.forEach(pt=>test(cur,pt));
      if(!best)for(const ln of D.lines){const ch=D.chains[ln.ch];if(ch.from<=cur&&ch.to>=cur){if(ln.la!==cur)test(ln.la,ln.a);if(ln.lb!==cur)test(ln.lb,ln.b);}}
      return best as {l:number;j:number}|null;
    }
    const hideTip=()=>{tipEl.current?.classList.remove('on');c.style.cursor='';if(hovS){hovS=null;kick();}};
    function placeTip(e:PointerEvent,html:string){
      const el=tipEl.current!,r=st.getBoundingClientRect();el.textContent=html;
      const tx=Math.min(e.clientX-r.left+14,r.width-el.offsetWidth-8),ty=e.clientY-r.top+16;
      el.style.left=Math.max(4,tx)+'px';el.style.top=(ty+el.offsetHeight>r.height?ty-el.offsetHeight-28:ty)+'px';el.classList.add('on');
    }
    let drag:{x:number;y:number;b:number;a:number;px:number;py:number;pan:boolean;moved:boolean}|null=null,lastTap:{t:number;x:number;y:number}|null=null;
    const enter=()=>{W.clearTimeout(leaveT);inStage=true;layout();};
    const down=(e:PointerEvent)=>{drag={x:e.clientX,y:e.clientY,b:sYaw.t,a:sTilt.t,px:sPx.t,py:sPy.t,pan:e.shiftKey||e.button>0,moved:false};c.setPointerCapture(e.pointerId);};
    const move=(e:PointerEvent)=>{
      if(drag){const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
        if(!drag.moved&&Math.hypot(dx,dy)>4){drag.moved=true;c.classList.add('grab');hideTip();}
        if(drag.moved){const k=VW/c.getBoundingClientRect().width;
          if(drag.pan){sPx.t=drag.px+dx*k;sPy.t=drag.py+dy*k;}
          else{sYaw.t=drag.b-dx*k*.012;sTilt.t=Math.min(AMAX,Math.max(AMIN,drag.a-dy*k*.008));}
          kick();return;}}
      const rad=p.current.win?8:6,D=S();
      if(hovS){const q=D.plates[hovS.l]?.at.get(hovS.j);if(q){const [x,y]=scr()(hovS.l,q);if((x-e.clientX)**2+(y-e.clientY)**2<(rad+5)**2){placeTip(e,p.current.tip(D.keys[hovS.l],hovS.j));return;}}}
      let l=-1;if(!lockR.current){l=layerAt(e);if(l!==hov&&l>=0){hov=l;layout();}}
      const h=defAt(e,rad);
      if(h){if(!hovS||h.l!==hovS.l||h.j!==hovS.j){hovS=h;kick();}placeTip(e,p.current.tip(D.keys[h.l],h.j));c.style.cursor='pointer';return;}
      hideTip();c.style.cursor=!lockR.current&&l>=0&&l!==lay()?'pointer':'';
    };
    const up=(e:PointerEvent)=>{const was=drag;drag=null;c.classList.remove('grab');if(!was||was.moved||was.pan)return;
      const now=performance.now(),dbl=!!lastTap&&now-lastTap.t<350&&Math.hypot(e.clientX-lastTap.x,e.clientY-lastTap.y)<10;
      lastTap=dbl?null:{t:now,x:e.clientX,y:e.clientY};
      const h=hovS,D=S();
      if(h){p.current.onDefect(D.keys[h.l],h.j);return;}   // 결함 = 고정보다 먼저
      const l=layerAt(e);if(l<0)return;
      if(dbl){lockR.current=l===lay()?!lockR.current:lockR.current;setLocked(lockR.current);hov=-1;layout();return;}
      if(lockR.current||l===lay())return;
      go(l);
    };
    // 움직임 10 = 누른 판이 Top view 로 날아감(새 창, 애니메이션 줄이기 = 건너뜀)
    function go(l:number){
      let fly:FlyInfo|undefined;const D=S();
      if(!p.current.win&&!quiet()&&p.current.flyTo&&al(l)>0){const r=c.getBoundingClientRect(),q=r.width/VW,v=cam(),m={l,t0:Infinity};mo=m;
        fly={img:maps[l],x:r.left+v.ox*q,y:r.top+(v.oy+v.S*yOf(v,l))*q,r:v.S*SR*q,A:v.A,B:v.B,to:p.current.flyTo(D.keys[l]),go:t0=>{m.t0=t0;kick();}};}
      hov=-1;p.current.onLayer(D.keys[l],fly);
    }
    const leave=(e:PointerEvent)=>{hideTip();if(e.pointerType!=='mouse'||drag)return;leaveT=W.setTimeout(()=>{inStage=false;hov=-1;layout();},250);};
    const wheel=(e:WheelEvent)=>{e.preventDefault();const r=c.getBoundingClientRect(),k=VW/r.width,k0=sZoom.t,k1=Math.min(12,Math.max(.6,k0*Math.pow(1.2,-e.deltaY/100))),
      mx=(e.clientX-r.left)*k-VW/2,my=(e.clientY-r.top)*k-VH/2;sPx.t=mx-(mx-sPx.t)*k1/k0;sPy.t=my-(my-sPy.t)*k1/k0;sZoom.t=k1;kick();};
    const ctxm=(e:Event)=>e.preventDefault();
    c.addEventListener('pointerenter',enter);c.addEventListener('pointerdown',down);c.addEventListener('pointermove',move);c.addEventListener('pointerup',up);
    c.addEventListener('pointerleave',leave);c.addEventListener('wheel',wheel,{passive:false});c.addEventListener('contextmenu',ctxm);
    const RO=(W as typeof window).ResizeObserver,ro=new RO(fit);ro.observe(st);
    api.current={kick,layout,go,fit:()=>{colors();drawMaps();kick();},
      reset:()=>{sYaw.v=B0+wrapA(sYaw.v-B0);sYaw.t=B0;sTilt.t=A0;sZoom.t=1;sPx.t=sPy.t=0;kick();},
      setWafer:(dir:number)=>{const now=performance.now();drop.forEach((s,l)=>{s.v=48;s.u=0;s.t=0;s.at=now+(dir>=0?l:n0-1-l)*45;});drawMaps();kick();}};
    return()=>{W.cancelAnimationFrame(raf);W.clearTimeout(leaveT);ro.disconnect();
      c.removeEventListener('pointerenter',enter);c.removeEventListener('pointerdown',down);c.removeEventListener('pointermove',move);c.removeEventListener('pointerup',up);
      c.removeEventListener('pointerleave',leave);c.removeEventListener('wheel',wheel);c.removeEventListener('contextmenu',ctxm);api.current=null;};
  },[NL,P.win]); // eslint-disable-line react-hooks/exhaustive-deps
  // Wafer 가 바뀌면 판이 차례로 내려앉음(위 → 아래), 같은 Wafer 에서 결과만 바뀌면(사진 매칭) 그림만 다시
  const lastW=useRef(P.wafer);
  useEffect(()=>{if(lastW.current!==P.wafer){api.current?.setWafer(P.wafer>lastW.current?1:-1);lastW.current=P.wafer;}else api.current?.fit();},[P.S]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(()=>{api.current?.layout();},[P.sel,locked]);
  useEffect(()=>{api.current?.kick();},[P.hot,coOn]);
  function key(e:React.KeyboardEvent){
    const l=layer,D=P.S;
    if(e.key==='ArrowUp'&&l<D.keys.length-1)P.onLayer(D.keys[l+1]);else if(e.key==='ArrowDown'&&l>0)P.onLayer(D.keys[l-1]);
    else if(e.key==='ArrowLeft')P.onWafer(-1);else if(e.key==='ArrowRight')P.onWafer(1);
    else if(e.key==='Escape'&&locked)setLocked(false);else return;
    e.preventDefault();
  }
  return <div className="ws-stk">
    <div className="ws-stkbar">
      <button type="button" className="ws-tb" aria-pressed={locked} title="Layer 를 두 번 눌러도 고정됩니다" onClick={()=>setLocked(!locked)}>📌 고정</button>
      {P.onPop&&<button type="button" className="ws-tb" onClick={P.onPop}>{P.popped?'⧉ 원래 창으로':'⧉ 새 창'}</button>}
      <span className="ws-sp"/>
      <button type="button" className="ws-tb" onClick={()=>api.current?.reset()}>⤢ 처음 구도</button>
    </div>
    <div ref={stage} className="ws-stage" tabIndex={0} role="group" onKeyDown={key}
      aria-label="Layer Stack. 위아래 화살표로 Layer, 좌우 화살표로 Wafer 를 바꿉니다. 끌면 돌아가고 휠로 확대합니다.">
      <canvas ref={cv} aria-label={`Layer Stack, ${P.wafer}, ${P.sel}`}/>
      <div ref={tipEl} className="ws-tip" role="tooltip"/>
      <div className="sr-only">{P.S.keys.map((k,l)=><button type="button" key={k} disabled={l===layer} onClick={()=>api.current?.go(l)}>{k} Top view</button>)}</div>
      {coOn&&<div ref={coRef} className="ws-co">
        <svg className="ws-co-ln" aria-hidden="true"><line/><circle r="5"/></svg>
        <div className="ws-co-b" key={P.hot} role="status">{P.co!(hotL,hotJ,()=>P.onDefect('',-1))}</div></div>}
    </div>
    <p className="ws-hn ws-stkfoot">마우스를 올리면 펼침, 끌기 = 돌리기, 휠 = 확대, Layer 누르기 = 그 Layer Top view, 두 번 = 고정. 선 = 관통(점선 = 확인 필요)</p>
  </div>;
}

/* ------------------------------------------------------------------ 움직임 10: 누른 판이 날아와 작아져 구가 되었다가 Top view 자리에서 팍 펴짐 */
type Geo={x:number;y:number;r:number;fill:string;stroke:string;dies:{x:number;y:number;w:number;h:number;f:string;s:string}[];dots:{x:number;y:number;r:number;f:string;s:string}[]};
function geoOf(svg:SVGSVGElement):Geo|null{
  const wf=svg.querySelector('.ws-wafer');if(!wf)return null;
  const b=wf.getBoundingClientRect(),cs=new Map<string,CSSStyleDeclaration>(),st=(el:Element)=>{const k=el.getAttribute('class')||'';let s=cs.get(k);if(!s){s=getComputedStyle(el);cs.set(k,s);}return s;};
  const ws=getComputedStyle(wf),x=b.left+b.width/2,y=b.top+b.height/2;
  const dies=[...svg.querySelectorAll('.ws-die')].map(el=>{const r=el.getBoundingClientRect(),s=st(el);return{x:r.left+r.width/2-x,y:r.top+r.height/2-y,w:r.width,h:r.height,f:s.fill,s:s.stroke};});
  const dots=[...svg.querySelectorAll('.ws-pt')].map(el=>{const r=el.getBoundingClientRect(),s=st(el);return{x:r.left+r.width/2-x,y:r.top+r.height/2-y,r:r.width/2,f:s.fill,s:s.stroke};});
  return{x,y,r:b.width/2,fill:ws.fill,stroke:ws.stroke,dies,dots};
}
export function Fly({f,target,onDone}:{f:FlyInfo;target:()=>SVGSVGElement|null;onDone:()=>void}){
  const cv=useRef<HTMLCanvasElement>(null),done=useRef(onDone);done.current=onDone;
  useEffect(()=>{
    const c=cv.current!,g=c.getContext('2d')!,d=window.devicePixelRatio||1;let raf=0,G:Geo|null=null,t0=0,box:{x:number;y:number;r:number}|null=null;
    c.width=Math.round(innerWidth*d);c.height=Math.round(innerHeight*d);
    const sunk=tok(c,'--bg-sunken','#f1f4f6'),strong=tok(c,'--line-strong','#c5ced6');
    const frame=()=>{
      if(!t0){t0=performance.now();f.go(t0);}
      const t=Math.min(1,(performance.now()-t0)/FLY_MS);
      if(!G){const s=target();if(s&&s.dataset.key===f.to)G=geoOf(s);
        else if(s&&!box){const b=s.querySelector('.ws-wafer')?.getBoundingClientRect();if(b)box={x:b.left+b.width/2,y:b.top+b.height/2,r:b.width/2};}}   // 새 Top view 가 아직이면 지금 자리(같은 칸)로 날아감
      g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,c.width,c.height);
      const to=G||box||{x:f.x,y:f.y,r:f.r},R0=18;
      const m=1-(1-mvP(t,.1,.58))**3,pr=mvC(mvP(t,.5,.58)),gr=t>.58&&G?mvB(mvP(t,.58,1)):0;
      const q=1-m,cx=lerp(f.x,to.x,.45),x=q*q*f.x+2*q*m*cx+m*m*to.x,y=q*q*f.y+2*q*m*f.y+m*m*to.y;
      const r=gr>0?lerp(R0*.86,to.r,gr):lerp(f.r,R0,m)*(1-.14*pr),K=gr>0?1:lerp(Math.cos(f.A),1,m);
      const ball=gr>0?clamp((64-r)/(64-R0)):mvP(m,.7,.97);
      if(gr>0&&G){   // 펴짐 = Top view 그대로(Die 칸 = 제자리에서 커짐, 점 = 통통 튀며), 가운데에서 차례로
        const s=r/G.r;g.setTransform(d,0,0,d,d*x,d*y);
        g.beginPath();g.arc(0,0,G.r*s,0,7);g.fillStyle=G.fill;g.fill();g.lineWidth=1.5;g.strokeStyle=G.stroke;g.stroke();
        for(const e of G.dies){const qq=.14*Math.hypot(e.x,e.y)/G.r,k=mvO(mvP(t,.63+qq,.77+qq));if(k<=0)continue;
          g.fillStyle=e.f;g.fillRect(s*(e.x-e.w/2*k),s*(e.y-e.h/2*k),s*e.w*k,s*e.h*k);g.lineWidth=.6;g.strokeStyle=e.s;g.strokeRect(s*(e.x-e.w/2*k),s*(e.y-e.h/2*k),s*e.w*k,s*e.h*k);}
        for(const e of G.dots){const qq=.12*Math.hypot(e.x,e.y)/G.r,k=mvS(mvP(t,.73+qq,.85+qq));if(k<=0)continue;
          g.beginPath();g.arc(s*e.x,s*e.y,e.r*k,0,7);g.fillStyle=e.f;g.fill();if(e.s&&e.s!=='none'){g.lineWidth=1;g.strokeStyle=e.s;g.stroke();}}
      }else{   // 날아옴 = 기울어진 판이 바로 서며 작아짐
        g.setTransform(d,0,0,d*K,d*x,d*y);g.rotate(f.B*(1-m));
        g.beginPath();g.arc(0,0,r,0,7);g.fillStyle=sunk;g.fill();g.lineWidth=1.5;g.strokeStyle=strong;g.stroke();
        const a=clamp((r-R0)/(f.r-R0))**1.5;if(a>0){g.globalAlpha=a;g.drawImage(f.img,-r,-r,2*r,2*r);g.globalAlpha=1;}
      }
      if(ball>0){g.setTransform(d,0,0,d,0,0);const gd=g.createRadialGradient(x-r*.35,y-r*K*.35,r*.1,x,y,r);
        gd.addColorStop(0,'#fff');gd.addColorStop(.55,sunk);gd.addColorStop(1,strong);g.globalAlpha=ball;g.beginPath();g.ellipse(x,y,r,r*K,0,0,7);g.fillStyle=gd;g.fill();g.globalAlpha=1;}
      if(t<1)raf=requestAnimationFrame(frame);else done.current();
    };
    raf=requestAnimationFrame(frame);
    const bye=window.setTimeout(()=>done.current(),FLY_MS+600);   // 탭이 숨어 그림이 멈춰도 Top view 는 돌아옴
    return()=>{cancelAnimationFrame(raf);clearTimeout(bye);};
  },[]); // eslint-disable-line react-hooks/exhaustive-deps
  return <canvas ref={cv} className="ws-fly" aria-hidden="true"/>;
}

/** 쓰는 곳에서 Stack 자료를 한 번만 계산 */
export function useStack(r:SRes|undefined,rows:SRows,wafer:string){return useMemo(()=>r&&wafer?stackOf(r,rows,wafer):null,[r,rows,wafer]);}
export {DISK,SR,tok};
