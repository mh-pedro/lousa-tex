/* ================= recursos novos (dez/2026) =================
   1. Dedução passo a passo dentro da equação (\pause, \uncover<n->{…}, \alert<n>{…})
   2. Unidades e constantes físicas (\qty{3e8}{m/s}, \num, \unit, \const{hbar})
   3. Interativos dentro do slide (GeoGebra, Desmos, PhET, Falstad)
   4. Transformação suave de equações entre slides (glifo a glifo)
   5. Modo pôster (banner 90 × 120 cm, A0, A1)
   6. Link público para visualizar (arquivo do Drive aberto a quem tiver o link) */

/* ---------- 2. números, unidades e constantes ---------- */
const decSep=()=>LANG==='en'?'.':'{,}';
function fmtNum(s){
  s=String(s).trim().replace(/\s+/g,'');if(!s)return '';
  const m=/^([+-]?)(\d*)(?:[.,](\d*))?(?:[eE]([+-]?\d+))?$/.exec(s);if(!m)return s;
  const grp=(d,left)=>{if(d.length<5)return d;const out=[];if(left){for(let i=d.length;i>0;i-=3)out.unshift(d.slice(Math.max(0,i-3),i))}else{for(let i=0;i<d.length;i+=3)out.push(d.slice(i,i+3))}return out.join('\\,')};
  let r=(m[1]==='-'?'-':'')+(grp(m[2]||'0',true));if(m[3])r+=decSep()+grp(m[3],false);
  if(m[4]!=null){const ex=String(+m[4]);r=(m[2]==='1'&&!m[3]&&!m[1]?'':r+'\\times ')+'10^{'+ex+'}'}
  return r;
}
const UNIT_MACROS={meter:'m',metre:'m',second:'s',kilogram:'kg',gram:'g',kelvin:'K',ampere:'A',mole:'mol',candela:'cd',joule:'J',watt:'W',newton:'N',pascal:'Pa',volt:'V',
  coulomb:'C',ohm:'\\Omega',tesla:'T',weber:'Wb',farad:'F',henry:'H',hertz:'Hz',electronvolt:'eV',eV:'eV',keV:'keV',MeV:'MeV',GeV:'GeV',TeV:'TeV',PeV:'PeV',liter:'L',litre:'L',
  bar:'bar',atm:'atm',minute:'min',hour:'h',day:'d',year:'yr',parsec:'pc',lightyear:'ly',au:'au',barn:'b',degree:'^{\\circ}',celsius:'^{\\circ}\\mathrm{C}',percent:'\\%',radian:'rad',steradian:'sr',
  becquerel:'Bq',gray:'Gy',sievert:'Sv',lumen:'lm',lux:'lx',angstrom:'\\mathring{A}',dalton:'Da',gauss:'G',erg:'erg',calorie:'cal'};
const UNIT_PREFIX={quecto:'q',ronto:'r',yocto:'y',zepto:'z',atto:'a',femto:'f',pico:'p',nano:'n',micro:'\\mu ',milli:'m',centi:'c',deci:'d',deca:'da',hecto:'h',kilo:'k',mega:'M',giga:'G',tera:'T',peta:'P',exa:'E',zetta:'Z',yotta:'Y'};
function fmtUnit(u){
  u=String(u).trim();if(!u)return '';
  /* forma do siunitx: \kilo\meter\per\second\squared */
  if(/\\[a-zA-Z]/.test(u)&&!/[\s.*·]/.test(u.replace(/\\[a-zA-Z]+/g,''))){
    const toks=u.match(/\\[a-zA-Z]+/g)||[];const parts=[];let pre='',per=false;
    toks.forEach(t=>{const n=t.slice(1);
      if(UNIT_PREFIX[n]!=null){pre+=UNIT_PREFIX[n];return}
      if(n==='per'){per=true;return}
      if(n==='squared'||n==='cubed'){const p=parts[parts.length-1];if(p)p.e=(p.e||1)*(n==='squared'?2:3);return}
      const b=UNIT_MACROS[n];if(b==null){parts.push({b:t,e:per?-1:1});pre='';per=false;return}
      parts.push({b:pre+b,e:per?-1:1});pre='';per=false});
    return parts.map(p=>(p.b.charAt(0)==='^'?p.b:'\\mathrm{'+p.b+'}')+(p.e!==1?'^{'+p.e+'}':'')).join('\\,');
  }
  /* forma livre: kg m^2 s^-2, J.s, m/s */
  return u.split(/(\/)/).map(seg=>seg==='/'?'/':seg.trim().split(/[\s.*·]+/).filter(Boolean).map(tok=>{
    const m=/^([^\^]+)(?:\^\{?([+-]?[\d.]+)\}?)?$/.exec(tok);if(!m)return tok;
    let b=m[1].replace(/^u(?=[a-zA-Z])/,'\\mu ').replace(/µ|μ/g,'\\mu ');const map={ohm:'\\Omega',Ohm:'\\Omega',deg:'^{\\circ}'};if(map[b])b=map[b];
    return (b.charAt(0)==='^'?b:'\\mathrm{'+b+'}')+(m[2]!=null?'^{'+m[2]+'}':'')}).join('\\,')).join('');
}
/* constantes físicas (CODATA 2022; massa de Planck do PDG) */
const PHYS_CONST={
  c:{s:'c',n:'Velocidade da luz no vácuo',v:'299792458',u:'m/s'},
  h:{s:'h',n:'Constante de Planck',v:'6.62607015e-34',u:'J s'},
  hbar:{s:'\\hbar',n:'Constante de Planck reduzida',v:'1.054571817e-34',u:'J s'},
  e:{s:'e',n:'Carga elementar',v:'1.602176634e-19',u:'C'},
  kB:{s:'k_B',n:'Constante de Boltzmann',v:'1.380649e-23',u:'J/K'},
  NA:{s:'N_A',n:'Constante de Avogadro',v:'6.02214076e23',u:'mol^-1'},
  G:{s:'G',n:'Constante gravitacional',v:'6.67430e-11',u:'m^3 kg^-1 s^-2'},
  me:{s:'m_e',n:'Massa do elétron',v:'9.1093837139e-31',u:'kg'},
  mp:{s:'m_p',n:'Massa do próton',v:'1.67262192595e-27',u:'kg'},
  mn:{s:'m_n',n:'Massa do nêutron',v:'1.67492750056e-27',u:'kg'},
  u:{s:'m_u',n:'Unidade de massa atômica',v:'1.66053906892e-27',u:'kg'},
  eps0:{s:'\\varepsilon_0',n:'Permissividade do vácuo',v:'8.8541878188e-12',u:'F/m'},
  mu0:{s:'\\mu_0',n:'Permeabilidade do vácuo',v:'1.25663706127e-6',u:'N A^-2'},
  alpha:{s:'\\alpha',n:'Constante de estrutura fina',v:'7.2973525643e-3',u:''},
  sigma:{s:'\\sigma',n:'Constante de Stefan-Boltzmann',v:'5.670374419e-8',u:'W m^-2 K^-4'},
  R:{s:'R',n:'Constante dos gases',v:'8.314462618',u:'J mol^-1 K^-1'},
  a0:{s:'a_0',n:'Raio de Bohr',v:'5.29177210544e-11',u:'m'},
  Ry:{s:'R_\\infty hc',n:'Energia de Rydberg',v:'13.605693122990',u:'eV'},
  g:{s:'g_n',n:'Gravidade padrão',v:'9.80665',u:'m/s^2'},
  eV:{s:'\\mathrm{eV}',n:'Elétron-volt',v:'1.602176634e-19',u:'J'},
  MPl:{s:'M_{\\mathrm{Pl}}',n:'Massa de Planck (energia)',v:'1.220890e19',u:'GeV'}};
const qtyTeX=(v,u)=>fmtNum(v)+(u?'\\,'+fmtUnit(u):'');
function constTeX(k,mode){const c=PHYS_CONST[k];if(!c)return '\\text{?'+k+'?}';return mode==='sym'?c.s:qtyTeX(c.v,c.u)}
/* lê grupos {…} balanceados a partir de i */
function readGroup(s,i){if(s[i]!=='{')return null;let d=0;for(let j=i;j<s.length;j++){if(s[j]==='{')d++;else if(s[j]==='}'){d--;if(!d)return{t:s.slice(i+1,j),end:j+1}}}return null}
function unitsPre(tex){
  if(tex.indexOf('\\')<0)return tex;
  let out='',i=0;
  while(i<tex.length){
    const m=/^\\(qty|SI|num|unit|si|const|constval)(?![a-zA-Z])/.exec(tex.slice(i));
    if(!m||tex[i-1]==='\\'){out+=tex[i++];continue}
    let j=i+m[0].length;while(tex[j]===' ')j++;
    const g1=readGroup(tex,j);if(!g1){out+=m[0];i+=m[0].length;continue}
    if(m[1]==='qty'||m[1]==='SI'){let k=g1.end;while(tex[k]===' ')k++;const g2=readGroup(tex,k);
      if(!g2){out+=m[0];i+=m[0].length;continue}/* \qty{x} de um argumento: deixa para o pacote physics */
      out+='{'+qtyTeX(g1.t,g2.t)+'}';i=g2.end;continue}
    if(m[1]==='num')out+='{'+fmtNum(g1.t)+'}';
    else if(m[1]==='unit'||m[1]==='si')out+='{'+fmtUnit(g1.t)+'}';
    else if(m[1]==='const')out+='{'+constTeX(g1.t.trim(),'sym')+'}';
    else out+='{'+constTeX(g1.t.trim(),'val')+'}';
    i=g1.end;
  }
  return out;
}

/* ---------- 1. passos dentro da equação ---------- */
/* \uncover<3->{X} e \visible → X aparece no passo 3; \alert<2>{X} → X em destaque no passo 2;
   \pause → o que vem depois aparece no próximo passo. Vira \class{mjx-st-N}{…}, que o MathJax mantém. */
function stepsPre(tex){
  if(!/\\(pause|uncover|visible|only|onslide|alert)(?![a-zA-Z])/.test(tex))return tex;
  let out='',i=0;
  while(i<tex.length){
    const m=/^\\(uncover|visible|only|onslide|alert)<(\d+)(-?)(?:\d*)>/.exec(tex.slice(i));
    if(!m){out+=tex[i++];continue}
    let j=i+m[0].length;const g=readGroup(tex,j);if(!g){out+=tex[i++];continue}
    const inner=stepsPre(g.t);
    out+=m[1]==='alert'?'\\class{mjx-al-'+m[2]+'}{'+inner+'}':'\\class{mjx-st-'+m[2]+'}{'+inner+'}';i=g.end;
  }
  if(!/\\pause(?![a-zA-Z])/.test(out))return out;
  /* \pause: corta em pedaços; cada pedaço depois do k-ésimo \pause é o passo k+1. Separadores de
     alinhamento (&, \\, \begin, \end) ficam fora dos grupos para não quebrar ambientes. */
  const segs=out.split(/\\pause(?![a-zA-Z])/);let res=segs[0];
  for(let k=1;k<segs.length;k++){
    const pieces=segs[k].split(/(\u0003|&|\\\\(?:\[[^\]]*\])?|\\begin\{[^}]*\}(?:\{[^}]*\})?|\\end\{[^}]*\}|\\tag\{[^}]*\}|\\label\{[^}]*\}|\\notag|\\nonumber)/);
    res+=pieces.map((p,ix)=>ix%2===1||!p.trim()?p:'\\class{mjx-st-'+(k+1)+'}{'+(ix>0&&/^(&|\u0003)$/.test(pieces[ix-1])?'{}':'')+p+'}').join('');
  }
  return res;
}
function mathPre(m){
  /* trabalha só no conteúdo, sem os delimitadores $$…$$, \[…\], \(…\) ou $…$ */
  const d=/^(\$\$|\\\[|\\\(|\$)([\s\S]*?)(\$\$|\\\]|\\\)|\$)$/.exec(m);
  const run=x=>{const p=protectEntities(decimalComma(unitsPre(x)));return p.back(stepsPre(p.s))};
  if(!d)return run(m);
  return d[1]+run(d[2])+d[3];
}
/* número de passos de uma caixa (o maior N usado) */
function boxSteps(e){if(e.type!=='box'||!e.html)return 0;let n=0;
  String(e.html).replace(MATH_RE,m=>{const t=stepsPre(m);t.replace(/mjx-st-(\d+)/g,(x,k)=>{n=Math.max(n,+k);return x});return m});return n>1?n:0}
/* unidades fora de fórmulas também funcionam: \qty{9,8}{m/s^2} no meio do texto */
function textUnitsPre(html){
  if(!/\\(qty|SI|num|unit|si|const|constval)\{/.test(html))return html;
  let out='',last=0;html.replace(MATH_RE,(m,off)=>{out+=html.slice(last,off).replace(/\\(qty|SI)\{[^{}]*\}\s*\{[^{}]*\}|\\(num|unit|si|const|constval)\{[^{}]*\}/g,x=>'\\('+x+'\\)')+m;last=off+m.length;return m});
  return out+html.slice(last).replace(/\\(qty|SI)\{[^{}]*\}\s*\{[^{}]*\}|\\(num|unit|si|const|constval)\{[^{}]*\}/g,x=>'\\('+x+'\\)');
}
function constModal(){
  const rows=Object.keys(PHYS_CONST).map(k=>{const c=PHYS_CONST[k];return '<tr><td class="cmath">$'+c.s+'$</td><td>'+esc(c.n)+'</td><td class="cmath">$'+qtyTeX(c.v,c.u)+'$</td>'+
    '<td><button type="button" class="btn small" data-cs="'+k+'">Símbolo</button> <button type="button" class="btn small" data-cv="'+k+'">Valor</button></td></tr>'}).join('');
  openModal('Unidades e constantes físicas',
    '<p class="hint">Escreva <code>\\qty{3e8}{m/s}</code> para um valor com unidade, <code>\\num{6.022e23}</code> para um número e <code>\\unit{kg m^2 s^-2}</code> só para a unidade. '+
    'Também funciona a forma do siunitx: <code>\\qty{9.8}{\\meter\\per\\second\\squared}</code>. A vírgula decimal segue o idioma.</p>'+
    '<p class="hint">Constantes: <code>\\const{hbar}</code> insere o símbolo e <code>\\constval{hbar}</code> o valor (CODATA 2022).</p>'+
    '<div class="ctab-wrap"><table class="ctab"><tbody>'+rows+'</tbody></table></div>',
    {wide:true,mount:b=>{typeset([b]);b.addEventListener('click',ev=>{const x=ev.target.closest('[data-cs],[data-cv]');if(!x)return;
      const k=x.dataset.cs||x.dataset.cv,code=x.dataset.cs?'\\const{'+k+'}':'\\constval{'+k+'}';closeModal();insertTeXSnippet(code)})}});
}
/* insere um trecho de LaTeX na caixa em edição (dentro de $…$) ou cria uma caixa de equação */
function insertTeXSnippet(code){
  if(editId){restoreSel();document.execCommand('insertText',false,'$'+code+'$');afterEditChange();return}
  addEls([box({x:Math.round(W*.25),y:Math.round(H*.4),w:Math.round(W*.5),h:80,size:Math.round(H/18),html:'<div>$'+code+'$</div>'})]);
}

/* ---------- 3. interativos (GeoGebra, Desmos, PhET, Falstad) ---------- */
const EMBED_HOSTS=/^https:\/\/(www\.)?(geogebra\.org|desmos\.com|phet\.colorado\.edu|falstad\.com|www\.falstad\.com)\//i;
function embedInfo(url){
  let u=String(url||'').trim();if(!u)return null;if(!/^https?:\/\//i.test(u))u='https://'+u;u=u.replace(/^http:/i,'https:');
  let m;
  if((m=/geogebra\.org\/(?:m|material\/show\/id|classic|calculator|graphing|geometry|3d|notes)\/([\w-]+)/i.exec(u)))return{provider:'GeoGebra',src:'https://www.geogebra.org/material/iframe/id/'+m[1]+'/border/ffffff/sfsb/true/smb/false/stb/false/stbh/false/ai/false/asb/false/sri/true/rc/false/ld/false/sdz/true/ctl/false'};
  if(/geogebra\.org\/material\/iframe\//i.test(u))return{provider:'GeoGebra',src:u};
  if((m=/desmos\.com\/(calculator|3d|geometry)(?:\/([\w-]+))?/i.exec(u)))return{provider:'Desmos',src:'https://www.desmos.com/'+m[1]+(m[2]?'/'+m[2]:'')+'?embed'};
  if((m=/phet\.colorado\.edu\/(?:([a-z]{2}(?:_[A-Z]{2})?)\/)?simulations?\/([\w-]+)/i.exec(u))){const loc=m[1]||(LANG==='en'?'en':'pt_BR');return{provider:'PhET',src:'https://phet.colorado.edu/sims/html/'+m[2]+'/latest/'+m[2]+'_all.html?locale='+loc}}
  if(/phet\.colorado\.edu\/sims\/html\//i.test(u))return{provider:'PhET',src:u};
  if(/falstad\.com\//i.test(u))return{provider:'Falstad',src:u};
  return null;
}
const EMBED_PRESETS=[
  ['PhET','Movimento de projétil','https://phet.colorado.edu/sims/html/projectile-motion/latest/projectile-motion_all.html'],
  ['PhET','Laboratório do pêndulo','https://phet.colorado.edu/sims/html/pendulum-lab/latest/pendulum-lab_all.html'],
  ['PhET','Massas e molas','https://phet.colorado.edu/sims/html/masses-and-springs/latest/masses-and-springs_all.html'],
  ['PhET','Interferência de ondas','https://phet.colorado.edu/sims/html/wave-interference/latest/wave-interference_all.html'],
  ['PhET','Gravidade e órbitas','https://phet.colorado.edu/sims/html/gravity-and-orbits/latest/gravity-and-orbits_all.html'],
  ['PhET','Circuitos DC','https://phet.colorado.edu/sims/html/circuit-construction-kit-dc/latest/circuit-construction-kit-dc_all.html'],
  ['PhET','Refração da luz','https://phet.colorado.edu/sims/html/bending-light/latest/bending-light_all.html'],
  ['PhET','Propriedades dos gases','https://phet.colorado.edu/sims/html/gas-properties/latest/gas-properties_all.html'],
  ['Desmos','Calculadora gráfica em branco','https://www.desmos.com/calculator'],
  ['Desmos','Calculadora 3D em branco','https://www.desmos.com/3d'],
  ['Falstad','Simulador de circuitos','https://www.falstad.com/circuit/circuitjs.html']];
function embedModal(){
  openModal('Interativo no slide',
    '<p class="hint">Cole o link de uma simulação ou gráfico. Funciona com <b>GeoGebra</b> (geogebra.org/m/…), <b>Desmos</b> (desmos.com/calculator/…), <b>PhET</b> (phet.colorado.edu) e <b>Falstad</b>. '+
    'No editor aparece um cartão; na apresentação, o interativo funciona de verdade. Clique duas vezes no cartão para testar no editor.</p>'+
    '<label class="lab">Link<input id="emUrl" placeholder="https://www.geogebra.org/m/…"></label><p class="hint err" id="emErr" hidden>Esse link não é de um site suportado.</p>'+
    '<div class="btns"><button type="button" class="btn primary" id="emGo">Inserir</button></div>'+
    '<div class="ih" style="margin-top:14px">Exemplos prontos</div><div class="empres">'+EMBED_PRESETS.map((p,i)=>'<button type="button" class="btn small" data-ep="'+i+'"><b>'+p[0]+'</b> · '+esc(p[1])+'</button>').join('')+'</div>',
    {mount:b=>{
      const go=(u,title)=>{const inf=embedInfo(u);if(!inf||!EMBED_HOSTS.test(inf.src)){b.querySelector('#emErr').hidden=false;return}closeModal();
        const w=Math.round(W*.62),h=Math.round(w*9/16);addEls([mediaEl({kind:'embed',url:u,title:title||inf.provider,x:Math.round((W-w)/2),y:Math.round((H-h)/2+H*.04),w:w,h:h})])};
      b.querySelector('#emGo').onclick=()=>go(b.querySelector('#emUrl').value);
      b.querySelector('#emUrl').addEventListener('keydown',ev=>{if(ev.key==='Enter')go(ev.target.value)});
      b.querySelector('.empres').addEventListener('click',ev=>{const x=ev.target.closest('[data-ep]');if(!x)return;const p=EMBED_PRESETS[+x.dataset.ep];go(p[2],p[0]+' · '+p[1])});
      setTimeout(()=>b.querySelector('#emUrl').focus(),30)}});
}
function liveEmbed(e){
  const inf=embedInfo(e.url);
  if(!inf||!EMBED_HOSTS.test(inf.src)){const a=document.createElement('div');a.className='medialink';a.textContent='Link de interativo inválido';return a}
  if(!standalone){const a=document.createElement('a');a.className='medialink';a.href=e.url;a.target='_blank';a.rel='noopener';a.textContent='Abrir '+inf.provider+' em outra aba';return a}
  const f=document.createElement('iframe');f.src=inf.src;f.setAttribute('sandbox','allow-scripts allow-same-origin allow-popups allow-forms');
  f.allow='fullscreen; accelerometer; gyroscope';f.allowFullscreen=true;f.referrerPolicy='no-referrer-when-downgrade';f.loading='eager';f.title=e.title||inf.provider;f.className='embedframe';return f;
}
const EMBED_COLORS={GeoGebra:'#5a5ac8',Desmos:'#127a3d',PhET:'#1f6fb5',Falstad:'#7a4b12'};
function fillEmbed(d,e){
  const inf=embedInfo(e.url)||{provider:'?'};
  d.querySelector('.mw').innerHTML='<div class="embed-ph" style="--ec:'+(EMBED_COLORS[inf.provider]||'#555')+'"><div class="ep-ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8M12 17v4M7 13l3-4 3 3 4-5"/></svg></div>'+
    '<div class="ep-t"><b>'+esc(inf.provider)+'</b><span>'+esc(e.title&&e.title!==inf.provider?e.title:'Interativo')+'</span></div><div class="ep-h">Funciona ao apresentar · clique duas vezes para testar</div></div>';
}
/* testar no editor: duplo clique troca o cartão pelo interativo até a seleção mudar */
let embedLive=null;
function toggleEmbedLive(e){
  const d=elDom(e);if(!d)return;const w=d.querySelector('.mw');if(!w)return;
  if(embedLive===e.id){embedLive=null;fillEmbed(d,e);return}
  if(embedLive){const o=byId(embedLive),od=o&&elDom(o);if(od&&o)fillEmbed(od,o)}
  embedLive=e.id;w.innerHTML='';w.appendChild(liveEmbed(e));d.classList.add('embed-live');
}
document.addEventListener('pointerdown',ev=>{if(!embedLive)return;const d=ev.target.closest&&ev.target.closest('.el[data-id]');if(d&&d.dataset.id===embedLive)return;
  const o=byId(embedLive),od=o&&elDom(o);embedLive=null;if(od&&o){od.classList.remove('embed-live');fillEmbed(od,o)}},true);

/* ---------- 4. transformação suave de equações (glifo a glifo) ---------- */
function mathGlyphs(root){
  const out=[];root.querySelectorAll('mjx-container svg').forEach(svg=>{svg.querySelectorAll('use[data-c],rect,path[data-c]').forEach(n=>{if(n.closest('defs'))return;
    const key=n.tagName.toLowerCase()==='rect'?'rect':'c'+n.getAttribute('data-c');out.push({n:n,key:key})})});return out;
}
function morphMath(od,nd,dur,ease){
  const og=mathGlyphs(od),ng=mathGlyphs(nd);if(!og.length||!ng.length)return false;
  const rect=n=>n.getBoundingClientRect();
  og.forEach(o=>{o.r=rect(o.n)});ng.forEach(g=>{g.r=rect(g.n)});
  const used=new Set();
  ng.forEach((g,i)=>{let best=-1,bd=1e9;og.forEach((o,j)=>{if(used.has(j)||o.key!==g.key)return;
    const cx=(o.r.left+o.r.right)/2-(g.r.left+g.r.right)/2,cy=(o.r.top+o.r.bottom)/2-(g.r.top+g.r.bottom)/2,dd=Math.hypot(cx,cy)+Math.abs(j/og.length-i/ng.length)*400;
    if(dd<bd){bd=dd;best=j}});if(best>=0){used.add(best);g.m=og[best]}});
  const ns='http://www.w3.org/2000/svg';
  ng.forEach(g=>{const n=g.n;const wrap=document.createElementNS(ns,'g');n.parentNode.insertBefore(wrap,n);wrap.appendChild(n);
    if(!g.m){wrap.animate([{opacity:0},{opacity:0,offset:.45},{opacity:1}],{duration:dur,easing:'ease'});return}
    const ctm=wrap.getScreenCTM();if(!ctm){return}
    const sx=(g.m.r.left-g.r.left)+((g.m.r.width-g.r.width)/2),sy=(g.m.r.top-g.r.top)+((g.m.r.height-g.r.height)/2);
    const det=ctm.a*ctm.d-ctm.b*ctm.c;if(!det)return;
    const lx=(ctm.d*sx-ctm.c*sy)/det,ly=(-ctm.b*sx+ctm.a*sy)/det;
    const k=g.r.width>0&&g.m.r.width>0?g.m.r.width/g.r.width:1;
    wrap.style.transformBox='fill-box';wrap.style.transformOrigin='center';
    wrap.animate([{transform:'translate('+lx+'px,'+ly+'px) scale('+k+')'},{transform:'none'}],{duration:dur,easing:ease});
  });
  /* o que sumiu da equação antiga desaparece; o que ficou já está representado na nova */
  og.forEach((o,j)=>{if(used.has(j))o.n.style.opacity='0'});
  od.animate([{opacity:1},{opacity:0}],{duration:dur*.5,easing:'ease',fill:'forwards'});
  /* texto comum da caixa nova (fora das fórmulas) entra suave */
  nd.querySelectorAll('.tx').forEach(tx=>{Array.from(tx.childNodes).forEach(()=>{})});
  return true;
}

/* ---------- 5. modo pôster ---------- */
function posterDeck(sizeKey){
  const sz=Object.assign({},SIZES[sizeKey]),w=sz.w,h=sz.h,pad=Math.round(w*.04),gap=Math.round(w*.025);
  const s=makeSlide('blank',sz);s.els=[];
  s.els.push(shapeEl('rect',{x:0,y:0,w:w,h:Math.round(h*.11),fill:'accent',fillOpacity:1,strokeW:0}));
  s.els.push(box({x:pad,y:Math.round(h*.018),w:w-2*pad,h:Math.round(h*.05),size:Math.round(w*.04),bold:true,color:'#ffffff',align:'center',html:'<div>'+esc(i18n('Título do pôster com uma fórmula $E=mc^2$'))+'</div>',font:'title'}));
  s.els.push(box({x:pad,y:Math.round(h*.07),w:w-2*pad,h:Math.round(h*.03),size:Math.round(w*.018),color:'#ffffff',align:'center',html:'<div>'+esc(i18n('Autora Um¹, Autor Dois² · ¹Instituto, Universidade · ²Outra instituição'))+'</div>'}));
  const cols=3,cw=Math.floor((w-2*pad-(cols-1)*gap)/cols),top=Math.round(h*.13),bh=Math.floor((h-top-Math.round(h*.04)-gap)/2);
  const blocks=[['Introdução','Motivação e pergunta. Escreva com $\\LaTeX$: $\\nabla\\cdot\\mathbf{E}=\\rho/\\varepsilon_0$.'],['Métodos','Modelo, equações e dados. Unidades: \\qty{2.5e3}{kg m^-3}.'],['Resultados','Figuras, gráficos e tabelas. Arraste imagens para cá.'],
    ['Discussão','O que os resultados significam.'],['Conclusões','Três frases que a pessoa leva para casa.'],['Referências','Use \\cite{chave} no texto; a lista se monta sozinha.']];
  blocks.forEach((bk,i)=>{const c=i%cols,r=Math.floor(i/cols),x=pad+c*(cw+gap),y=top+r*(bh+gap);
    s.els.push(shapeEl('round',{x:x,y:y,w:cw,h:bh,fill:'accent',fillOpacity:.06,stroke:'accent',strokeW:3,size:Math.round(w*.0125),color:'fg',pad:Math.round(w*.012),
      valign:'top',html:'<div><span style="font-size:1.7em"><b>'+esc(i18n(bk[0]))+'</b></span></div><div>'+esc(i18n(bk[1]))+'</div>'}))});
  return normalize({version:3,id:uid(),title:i18n('Pôster sem título'),size:sz,theme:Object.assign({},THEMES.quadro||deck.theme,{showNumbers:false}),preamble:deck.preamble,slides:[s]});
}
function newPoster(sizeKey){openDeck(posterDeck(sizeKey||'B90p'),'Pôster criado. Use Arquivo › Fazer download › PDF para o arquivo de impressão no tamanho real.')}
const isPoster=()=>!!sizeMM();

/* ---------- 6. link público para visualizar ---------- */
const VIEW_ID=(()=>{try{const v=new URLSearchParams(location.search).get('ver');return v&&/^[\w-]{10,}$/.test(v)?v:null}catch(e){return null}})();
async function driveShareView(){
  if(!driveHosted()||!driveReady()){driveInfoModal();return}
  try{await driveToken(true)}catch(e){driveErr(e);return}
  let fid=driveIdOf();
  if(!fid){try{fid=await driveSaveNew()}catch(e){driveErr(e);return}}
  try{await driveSave()}catch(e){}
  try{await dfetch('https://www.googleapis.com/drive/v3/files/'+encodeURIComponent(fid)+'/permissions?fields=id',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({role:'reader',type:'anyone',allowFileDiscovery:false})})}
  catch(e){driveErr(e);return}
  const link=SITE_URL()+'?ver='+encodeURIComponent(fid);
  openModal('Link para visualizar',
    '<p class="hint">Qualquer pessoa com este link pode <b>assistir</b> à apresentação, sem login e sem poder editar. As mudanças que você salvar aparecem para quem abrir o link depois.</p>'+
    '<label class="lab">Link<input id="shLink" readonly value="'+esc(link)+'"></label>'+
    '<div class="btns"><button type="button" class="btn" id="shOpen">Abrir</button><button type="button" class="btn primary" id="shCopy">Copiar link</button></div>'+
    '<p class="hint">Para parar de compartilhar, abra o arquivo no Google Drive › Compartilhar › Acesso geral › Restrito.</p>',
    {mount:b=>{const inp=b.querySelector('#shLink');inp.onclick=()=>inp.select();
      b.querySelector('#shCopy').onclick=()=>{inp.select();try{navigator.clipboard.writeText(link).then(()=>toast('Link copiado.'),()=>{document.execCommand('copy');toast('Link copiado.')})}catch(e){document.execCommand('copy');toast('Link copiado.')}};
      b.querySelector('#shOpen').onclick=()=>window.open(link,'_blank','noopener')}});
}
let VIEWER=false;
async function startViewer(){
  VIEWER=true;document.body.classList.add('viewer-mode');
  try{landing.hidden=true;home.hidden=true}catch(e){}
  const ov=document.createElement('div');ov.id='viewer';ov.innerHTML='<div class="vw-in"><span class="ld-logo">T<span>E</span>X</span><h1 id="vwT">Carregando…</h1><p id="vwS"></p><div class="vw-b"></div></div>';
  document.body.appendChild(ov);
  const key=driveCfg().apiKey;
  try{
    const r=await fetch('https://www.googleapis.com/drive/v3/files/'+encodeURIComponent(VIEW_ID)+'?alt=media&key='+encodeURIComponent(key));
    if(!r.ok)throw new Error(r.status===404||r.status===403?'Esta apresentação não está compartilhada ou não existe mais.':'O Google Drive respondeu com erro '+r.status+'.');
    const d=parseDeckText(await r.text());if(!d)throw new Error('Esse arquivo não é uma apresentação do Lousa TeX.');
    deck=normalize(d);invalidatePlan();cur=0;setSizeGlobals();applyPreamble();ensureDeckFonts();renderStage();rebuildThumbs();
    await chain;
    ov.querySelector('#vwT').textContent=deck.title||'Apresentação';
    ov.querySelector('#vwS').textContent=deck.slides.filter(s=>!s.skip).length+' slides · Lousa TeX';
    const bb=ov.querySelector('.vw-b');
    bb.innerHTML='<button type="button" class="btn primary" id="vwPlay">▶ Assistir</button><a class="btn" href="'+esc(SITE_URL())+'">Criar a minha no Lousa TeX</a>';
    bb.querySelector('#vwPlay').onclick=()=>{ov.hidden=true;startPres(0,false)};
  }catch(e){ov.querySelector('#vwT').textContent='Não foi possível abrir';ov.querySelector('#vwS').textContent=String(e.message||e)}
}
/* ---------- guia rápido dos recursos novos ---------- */
function betaGuide(){
  openModal('Novidades',
    '<ol class="hint bguide">'+
    '<li><b>Dedução passo a passo.</b> Dentro de uma equação, escreva <code>\\pause</code> onde quer parar; cada parte aparece num clique ao apresentar. '+
    'Também funcionam <code>\\uncover&lt;2-&gt;{…}</code> (aparece no passo 2) e <code>\\alert&lt;3&gt;{…}</code> (destaca no passo 3), como no Beamer. Ex.: '+
    '<code>$$\\begin{aligned} F &amp;= ma \\pause \\\\ &amp;= m\\,\\dot v \\end{aligned}$$</code></li>'+
    '<li><b>Equações alinhadas.</b> Escreva <code>\\begin{align*}</code> … <code>\\end{align*}</code> direto na caixa, em várias linhas, sem <code>$$</code> (também <code>equation</code>, <code>gather</code>, <code>multline</code>). <code>\\sen</code>, <code>\\tg</code>, <code>\\arcsen</code> já existem e a vírgula decimal sai sem espaço. Para trazer do Beamer, copie os <code>\\begin{frame}…\\end{frame}</code> e cole: cada frame vira um slide.</li>'+
    '<li><b>Unidades e constantes.</b> <code>\\qty{3e8}{m/s}</code>, <code>\\num{6.022e23}</code>, <code>\\unit{kg m^2 s^-2}</code>, <code>\\const{hbar}</code> e <code>\\constval{hbar}</code>. Lista completa em Inserir › Unidades e constantes físicas.</li>'+
    '<li><b>Interativos.</b> Inserir › Interativo: GeoGebra, Desmos, PhET ou Falstad. No editor aparece um cartão (duplo clique para testar); na apresentação, funciona de verdade.</li>'+
    '<li><b>Transformação de equações.</b> Duplique um slide, mude a equação (troque termos de lugar) e escolha a transição <b>Transformar</b>: cada símbolo desliza até a nova posição.</li>'+
    '<li><b>Pôster.</b> Arquivo › Novo pôster (banner 90 × 120 cm, A0 ou A1). O PDF sai no tamanho real de impressão.</li>'+
    '<li><b>Link para visualizar.</b> Arquivo › Link para visualizar… salva no seu Drive e gera um link que qualquer pessoa abre para assistir, sem login.</li></ol>',{wide:true});
}
