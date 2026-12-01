// 디자인 전 · 후 비교 그림 — tools/design_audit.mjs 를 AUDIT_SHOTS=<폴더> 로 두 번(고치기 전 · 후) 돌린 스크린샷을
// 같은 화면 · 같은 판(전체/Mini) · 같은 폭끼리 짝지어 [전 | 후] 한 장으로 만든다. 앱 · 저장소 파일은 건드리지 않는다(브라우저로 그림만 그림).
//   PARA_TEST_NODE_MODULES=/opt/node-tools/node_modules node tools/design_compare.mjs <전 폴더> <후 폴더> <출력 폴더> [화면 이름 정규식]
//   COMPARE_MIN=0.001(기본) — 두 그림의 다른 픽셀 비율이 이보다 작으면 '거의 같음'으로 보고 그림을 만들지 않는다(조사 시각 · 임시 폴더 이름 같은 글자 차이).
// 결과 = <출력 폴더>/<화면>_<폭>.jpg + compare.json([{screen, edition, width, diff, file}]). 출력 폴더는 저장소 밖(임시 폴더)에 둔다.
import {createRequire} from 'node:module';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {join, resolve} from 'node:path';

const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright',{paths:[process.env.PARA_TEST_NODE_MODULES||process.cwd()]}));
const [bdir,adir,odir,filt]=process.argv.slice(2).map((v,i)=>i<3?resolve(v):v);
if(!bdir||!adir||!odir){console.error('사용법: node tools/design_compare.mjs <전 폴더> <후 폴더> <출력 폴더> [화면 이름 정규식]');process.exit(2)}
const MIN=+(process.env.COMPARE_MIN||0.001),re=filt?new RegExp(filt):null;
const load=async d=>JSON.parse(await readFile(join(d,'shots.json'),'utf8'));
const key=x=>`${x.edition}\t${x.screen}\t${x.width}`;
const before=new Map((await load(bdir)).map(x=>[key(x),x]));
const pairs=(await load(adir)).filter(x=>before.has(key(x))&&(!re||re.test(x.screen)));
await mkdir(odir,{recursive:true});
const browser=await chromium.launch();const page=await browser.newPage({viewport:{width:1600,height:900}});
const out=[];
try{
  for(const a of pairs){
    // data: 주소로 넣는다(file:// 그림은 canvas 가 '다른 출처'로 보고 픽셀을 못 읽음)
    const b=before.get(key(a)),uri=async f=>'data:image/jpeg;base64,'+(await readFile(f)).toString('base64'),bu=await uri(join(bdir,b.file)),au=await uri(join(adir,a.file));
    const title=`${a.edition==='mini'?'[Mini] ':''}${a.screen} · 창 폭 ${a.width}`;
    const html=`<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#fff;font:600 18px system-ui,'Malgun Gothic',sans-serif}
      .w{display:flex;width:max-content;gap:24px;padding:12px;align-items:flex-start}.c{flex:none}.c h3{margin:0 0 8px;font-size:18px}.c img{display:block;border:1px solid #cfd8e3}
      .bar{width:4px;align-self:stretch;background:#c2410c}</style>
      <div class="w"><div class="c"><h3>전 — ${title}</h3><img id="b" src="${bu}"></div><div class="bar"></div><div class="c"><h3>후 — ${title}</h3><img id="a" src="${au}"></div></div>`;
    await page.setContent(html);
    await page.waitForFunction(()=>[...document.images].every(i=>i.complete&&i.naturalWidth));
    // 창이 두 그림보다 좁으면 오른쪽(후)이 잘려 찍힌다 → 창 폭을 그림 폭에 맞춤
    await page.setViewportSize({width:await page.evaluate(()=>Math.ceil(document.querySelector('.w').scrollWidth)),height:900});
    // 다른 픽셀 비율(채널 차이 > 24 를 다르다고 봄 — JPEG 잡음은 무시)
    const diff=await page.evaluate(()=>{const [b,a]=[document.getElementById('b'),document.getElementById('a')];
      const w=Math.max(b.naturalWidth,a.naturalWidth),h=Math.max(b.naturalHeight,a.naturalHeight);
      const px=i=>{const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d',{willReadFrequently:true});x.fillStyle='#fff';x.fillRect(0,0,w,h);x.drawImage(i,0,0);return x.getImageData(0,0,w,h).data};
      const p=px(b),q=px(a);let n=0;for(let i=0;i<p.length;i+=4)if(Math.abs(p[i]-q[i])>24||Math.abs(p[i+1]-q[i+1])>24||Math.abs(p[i+2]-q[i+2])>24)n++;return n/(w*h)});
    const rec={screen:a.screen,edition:a.edition,width:a.width,diff:+diff.toFixed(5),file:null};
    if(diff>=MIN){const f=`${(a.edition==='mini'?'Mini_':'')+a.screen.replace(/[^\w가-힣]+/g,'_').replace(/^_|_$/g,'')}_${a.width}.jpg`;
      await page.locator('.w').screenshot({path:join(odir,f),type:'jpeg',quality:82});rec.file=f}
    out.push(rec);process.stdout.write(`${rec.file?'다름':'같음'} ${(diff*100).toFixed(2)}%  ${title}\n`);
  }
}finally{await browser.close()}
await writeFile(join(odir,'compare.json'),JSON.stringify(out,null,1));
process.stdout.write(`→ ${odir} (짝 ${out.length}개 · 그림 ${out.filter(x=>x.file).length}장)\n`);
