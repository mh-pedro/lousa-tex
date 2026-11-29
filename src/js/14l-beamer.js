/* ================= blocos de equações e frames do Beamer ================= */
const DISP_ENVS='align|align\\*|equation|equation\\*|gather|gather\\*|multline|multline\\*|flalign|flalign\\*|alignat|alignat\\*|eqnarray|eqnarray\\*';
const BLOCK_RE=new RegExp('\\$\\$[\\s\\S]+?\\$\\$|\\\\\\[[\\s\\S]+?\\\\\\]|\\\\begin\\{('+DISP_ENVS+')\\}[\\s\\S]*?\\\\end\\{\\1\\}','g');
/* Um bloco de equações digitado em várias linhas do editor vira um só trecho de texto,
   e ambientes soltos (align*, equation, gather…) ganham $$ … $$. Só afeta a exibição. */
function joinMathBlocks(html){
  if(!html||html.indexOf('\\')<0)return html;
  return html.replace(BLOCK_RE,(m,env)=>{
    let t=m;
    if(t.indexOf('<')>=0)t=t.replace(/<br\s*\/?>/gi,'\n').replace(/<\/(div|p|li)>\s*<(div|p|li)[^>]*>/gi,'\n').replace(/<[^>]+>/g,'');
    t=t.replace(/&nbsp;/g,' ');
    return env?'$$'+t+'$$':t;
  });
}
/* entidades HTML não podem ser cortadas pelo \pause */
function protectEntities(s){const keep=[];s=s.replace(/&amp;/g,'\u0003').replace(/&(#?\w+);/g,(m)=>{keep.push(m);return '\u0006'+(keep.length-1)+'\u0007'});
  return{s:s,back:x=>x.replace(/\u0006(\d+)\u0007/g,(m,i)=>keep[+i]).replace(/\u0003/g,'&amp;')}}
/* vírgula decimal como no pacote icomma: 1,33 sem espaço, "a, b" continua com espaço */
function decimalComma(t){return t.replace(/(\d),(?=\d)/g,'$1{,}')}

/* ---------- colar frames do Beamer ---------- */
function stripTexComments(t){return t.split('\n').map(l=>{let i=-1;for(let k=0;k<l.length;k++){if(l[k]==='%'&&(k===0||l[k-1]!=='\\')){i=k;break}}return i<0?l:l.slice(0,i)}).join('\n')}
function readBraced(t,i){if(t[i]!=='{')return null;let d=0;for(let k=i;k<t.length;k++){if(t[k]==='\\'){k++;continue}if(t[k]==='{')d++;else if(t[k]==='}'){d--;if(!d)return{t:t.slice(i+1,k),end:k+1}}}return null}
function texCmdToMd(t,cmd,a,b){let out='',i=0;const re=new RegExp('\\\\'+cmd+'\\s*(?=\\{)','g');let m;
  while((m=re.exec(t))){out+=t.slice(i,m.index);const g=readBraced(t,re.lastIndex);if(!g){out+=m[0];i=re.lastIndex;continue}out+=a+g.t+b;i=g.end;re.lastIndex=g.end}
  return out+t.slice(i)}
function beamerBodyToMd(body){
  const math=[];const keep=m=>{math.push(m);return '\u0000M'+(math.length-1)+'\u0000'};
  let t=body.replace(BLOCK_RE,(m,env)=>keep(env?'$$'+m.trim()+'$$':m)).replace(MATH_RE,keep);
  t=t.replace(/\\begin\{(itemize|enumerate)\}(\[[^\]]*\])?/g,(m,k)=>'\n\u0001'+(k==='enumerate'?'o':'u')).replace(/\\end\{(itemize|enumerate)\}/g,'\n');
  let mode='u';t=t.replace(/\u0001([uo])|\\item(\[[^\]]*\])?\s*/g,(m,k,lab)=>{if(k){mode=k;return ''}return '\n'+(lab?'- '+lab.slice(1,-1)+' ':mode==='o'?'1. ':'- ')});
  t=texCmdToMd(t,'textbf','**','**');t=texCmdToMd(t,'emph','*','*');t=texCmdToMd(t,'textit','*','*');
  t=t.replace(/\\(pause|centering|small|large|Large|normalsize|footnotesize|vfill|medskip|bigskip|smallskip)(?![a-zA-Z])/g,'')
     .replace(/\\begin\{(center|block|alertblock|exampleblock|columns|column)\}(\{[^}]*\})*(\[[^\]]*\])?/g,'\n').replace(/\\end\{(center|block|alertblock|exampleblock|columns|column)\}/g,'\n')
     .replace(/\\\\(\[[^\]]*\])?/g,'\n');
  t=t.split('\n').map(l=>l.replace(/\s+$/,'')).join('\n').replace(/\n{3,}/g,'\n\n').trim();
  t=t.split('\n').map(l=>l.replace(/^\s+(?![-\d])/,'')).join('\n');
  t=t.replace(/\u0000M(\d+)\u0000/g,(m,i)=>math[+i]);
  return t;
}
function parseBeamerFrames(text){
  const t=stripTexComments(String(text).replace(/\r\n?/g,'\n'));const out=[];const re=/\\begin\{frame\}/g;let m;
  while((m=re.exec(t))){const endI=t.indexOf('\\end{frame}',re.lastIndex);if(endI<0)break;
    let i=re.lastIndex,title='';
    while(true){const s=t.slice(i);const o=/^\s*(<[^>]*>|\[[^\]]*\])/.exec(s);if(o){i+=o[0].length;continue}break}
    const w=/^\s*/.exec(t.slice(i))[0].length;if(t[i+w]==='{'){const g=readBraced(t,i+w);if(g&&g.end<=endI){title=g.t;i=g.end}}
    let body=t.slice(i,endI);
    const ft=/\\frametitle\s*\{/.exec(body);if(ft){const g=readBraced(body,ft.index+ft[0].length-1);if(g){title=title||g.t;body=body.slice(0,ft.index)+body.slice(g.end)}}
    body=body.replace(/\\framesubtitle\s*\{[^}]*\}/g,'');
    out.push({title:title.trim(),body:beamerBodyToMd(body)});re.lastIndex=endI+11}
  return out;
}
function pasteBeamerFrames(text){
  const fr=parseBeamerFrames(text);if(!fr.length)return false;
  if(editId)exitEdit();thumbSoon.flush();
  const fresh=fr.map(f=>{const s=makeSlide('titleBody');const ti=s.els.find(e=>e.role==='title'),bo=s.els.find(e=>e.role==='body');
    if(ti)ti.html=f.title?md(f.title):'';if(bo)bo.html=f.body?md(f.body):'';return s});
  deck.slides.splice(cur+1,0,...fresh);rebuildThumbs();goto(cur+1,true);commit();
  toast(i18n(fresh.length>1?'Frames do Beamer colados como slides: ':'Frame do Beamer colado como slide.')+(fresh.length>1?fresh.length:''));
  return true;
}
