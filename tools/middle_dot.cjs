// 중간점 금지(소유자 2026-12-02): .ts .tsx .js .mjs .html 의 '보이는 글'(문자열, 템플릿 글, JSX 글, HTML 글과 속성)에 중간점을 쓰지 않는다. 주석은 보지 않음.
// 예외 하나 = 레시피 이름 구분 기호(`Job · Recipe(s)`, KEEP). 사용: node tools/middle_dot.cjs [--fix] 파일...  (기본 = 검사만, 있으면 끝 코드 1)
// --fix = 중간점을 쉼표로 바꿈(이름 Color-Gray 만 하이픈). typescript 는 frontend/node_modules 의 것을 씀.
const path=require('path');const ts=require(path.join(__dirname,'..','frontend','node_modules','typescript'));const fs=require('fs');
const WRITE=process.argv.includes('--fix');const files=process.argv.slice(2).filter(a=>a!=='--fix');
const KEEP=[/split\(['"] · ['"]\)/,/'JOB · R1/];   // 레시피 이름 구분 기호(예외, 소유자 12-02)
const fix=t=>t.replace(/([ \t]*)·([ \t]*)/g,(m,a,b,o,s)=>/Color$/.test(s.slice(0,o))&&(a||b?/^Gray 매칭/:/^Gray/).test(s.slice(o+m.length))?'-':(b||!a)?', ':',');   // 나열 = 쉼표(붙어 쓴 것도), 이름 Color-Gray 만 하이픈(소유자 12-02)
let total=0;const odd=[],where=[];
function jsRanges(code,kind){const sf=ts.createSourceFile('x.'+kind,code,ts.ScriptTarget.Latest,true,kind==='tsx'?ts.ScriptKind.TSX:kind==='ts'?ts.ScriptKind.TS:ts.ScriptKind.JS);const R=[];
  (function walk(n){const k=n.kind;
    if(k===ts.SyntaxKind.StringLiteral||k===ts.SyntaxKind.RegularExpressionLiteral||k===ts.SyntaxKind.NoSubstitutionTemplateLiteral||k===ts.SyntaxKind.TemplateHead||k===ts.SyntaxKind.TemplateMiddle||k===ts.SyntaxKind.TemplateTail||k===ts.SyntaxKind.JsxText)R.push([k===ts.SyntaxKind.JsxText?n.pos:n.getStart(sf),n.end]);   // JsxText: getStart 는 앞 공백을 건너뛰어 " · " 가 " , " 가 됨
    else if(k===ts.SyntaxKind.JsxAttribute&&n.initializer&&n.initializer.kind===ts.SyntaxKind.StringLiteral)R.push([n.initializer.getStart(sf),n.initializer.end]);
    ts.forEachChild(n,walk)})(sf);return R}
function apply(code,ranges,file){let out='',last=0;for(const [a,b] of ranges.sort((x,y)=>x[0]-y[0])){if(a<last)continue;let seg=code.slice(a,b);
    if(seg.includes('·')){const ls=code.lastIndexOf('\n',a)+1,le=code.indexOf('\n',b);const line=code.slice(ls,le<0?code.length:le);
      if(!KEEP.some(r=>r.test(line))){const nw=fix(seg);const n=(seg.match(/·/g)||[]).length;total+=n;where.push(file+':'+(code.slice(0,a).split('\n').length)+'  '+seg.slice(0,70).replace(/\n/g,' '));if(seg[0]==='`'&&/\n[ \t]*·/.test(seg))odd.push(file+': '+seg.slice(0,80).replace(/\n/g,'⏎'));seg=nw}}
    out+=code.slice(last,a)+seg;last=b}return out+code.slice(last)}
for(const f of files){const code=fs.readFileSync(f,'utf8');let out;
  if(f.endsWith('.html')){// <script> 안 = JS 로, 밖 = HTML 글(주석 <!-- --> 과 <style> 은 그대로)
    const R=[];const re=/<script[^>]*>([\s\S]*?)<\/script>|<style[^>]*>[\s\S]*?<\/style>|<!--[\s\S]*?-->/g;let m,pos=0;
    while((m=re.exec(code))){if(m.index>pos)R.push([pos,m.index]);if(m[1]!==undefined){const off=m.index+m[0].indexOf('>')+1;for(const [a,b] of jsRanges(m[1],'js'))R.push([off+a,off+b])}pos=re.lastIndex}
    if(pos<code.length)R.push([pos,code.length]);out=apply(code,R,f)}
  else out=apply(code,jsRanges(code,f.endsWith('.tsx')?'tsx':f.endsWith('.ts')?'ts':'js'),f);
  if(WRITE&&out!==code)fs.writeFileSync(f,out)}
if(WRITE)console.log('바꾼 중간점',total);else{if(total){console.log('보이는 글의 중간점 '+total+'개(--fix 로 고침):\n'+where.slice(0,60).join('\n'));process.exitCode=1}else console.log('중간점 없음')}
if(odd.length)console.log('여러 줄 템플릿 글의 줄 맨 앞 중간점(확인할 것):\n'+odd.slice(0,40).join('\n'));
