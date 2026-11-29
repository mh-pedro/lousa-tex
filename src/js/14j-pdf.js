/* ================= PDF direto =================
   Cada slide é desenhado numa imagem de alta resolução (com as fontes embutidas) e vai para uma página
   do PDF. O texto das caixas entra também como camada invisível, para dar para buscar e copiar. */
const JSPDF_URL='https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
const fontCssCache={};
function blobToDataURL(b){return new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=no;r.readAsDataURL(b)})}
async function urlToDataURL(u){const r=await fetch(u,{mode:'cors'});if(!r.ok)throw new Error(String(r.status));return blobToDataURL(await r.blob())}
/* @font-face com os arquivos embutidos, para as fontes aparecerem dentro da imagem do slide */
async function embedFontCss(f){
  if(fontCssCache[f]!=null)return fontCssCache[f];
  let css='';
  try{
    if(isLocalFont(f)){
      const rules=[];for(const sh of document.styleSheets){let rs;try{rs=sh.cssRules}catch(e){continue}for(const r of rs)if(r.type===5&&r.style.getPropertyValue('font-family').replace(/['"]/g,'').trim()===f)rules.push(r)}
      for(const r of rules){const m=/url\(["']?([^"')]+)["']?\)/.exec(r.style.getPropertyValue('src'));if(!m)continue;
        const data=await urlToDataURL(new URL(m[1],r.parentStyleSheet.href||document.baseURI).href);
        css+='@font-face{font-family:"'+f+'";font-style:'+(r.style.getPropertyValue('font-style')||'normal')+';font-weight:'+(r.style.getPropertyValue('font-weight')||'400')+';src:url('+data+') format("woff2")}'}
    }else{
      const txt=await (await fetch(googleFontURL(f))).text();
      /* só os subconjuntos usados em português, inglês e fórmulas */
      const blocks=txt.split(/(?=\/\*\s*[\w-]+\s*\*\/)/).filter(b=>/\/\*\s*(latin|latin-ext|greek|greek-ext)\s*\*\//.test(b)||!/\/\*/.test(b));
      for(const b of blocks){let out=b;const urls=[...b.matchAll(/url\(([^)]+)\)/g)].map(m=>m[1].replace(/["']/g,''));
        for(const u of urls){try{out=out.split(u).join(await urlToDataURL(u))}catch(e){}}css+=out}
    }
  }catch(e){css=''}
  return fontCssCache[f]=css;
}
async function deckFontCss(){
  const s=JSON.stringify(deck),used=Object.keys(FONTS).filter(f=>s.indexOf(f)>=0);
  const parts=await Promise.all(used.map(embedFontCss));return parts.join('');
}
/* imagens de outros sites também precisam ir embutidas */
async function inlineImages(node){
  const imgs=Array.from(node.querySelectorAll('img')).filter(i=>/^https?:/.test(i.getAttribute('src')||''));
  await Promise.all(imgs.map(async i=>{try{i.setAttribute('src',await urlToDataURL(i.getAttribute('src')))}catch(e){}}));
}
async function slideCanvas(node,scale,extraCss){
  const clone=node.cloneNode(true);Object.assign(clone.style,{left:'0px',top:'0px',transform:'none',position:'absolute'});
  clone.querySelectorAll('.h,.crz,.rrz,.tbar,.tdel,.tdlab,.bhover,.ghost,video,iframe').forEach(x=>x.remove());await inlineImages(clone);
  const t=deck.theme;
  const html='<div xmlns="http://www.w3.org/1999/xhtml" class="slide" style="position:relative;width:'+W+'px;height:'+H+'px;overflow:hidden;color:'+t.fg+';font-family:'+fontStack(t.bodyFont).replace(/"/g,"'")+';--accent:'+t.accent+'"><style><![CDATA['+(extraCss+cssText()+tikzFontCss()).replace(/\]\]>/g,'')+']]></style>'+new XMLSerializer().serializeToString(clone)+'</div>';
  const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+Math.ceil(W*scale)+'" height="'+Math.ceil(H*scale)+'" viewBox="0 0 '+W+' '+H+'"><foreignObject x="0" y="0" width="'+W+'" height="'+H+'">'+html+'</foreignObject></svg>';
  const img=new Image();img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);await img.decode();
  /* as fontes embutidas carregam depois do decode: espera um pouco (mais na primeira vez) para o texto aparecer */
  await new Promise(r=>setTimeout(r,slideCanvas.warm?80:400));slideCanvas.warm=true;
  const c=document.createElement('canvas');c.width=Math.ceil(W*scale);c.height=Math.ceil(H*scale);const g=c.getContext('2d');
  g.fillStyle='#ffffff';g.fillRect(0,0,c.width,c.height);g.drawImage(img,0,0,c.width,c.height);return c;
}
/* texto simples de cada caixa (sem as fórmulas desenhadas), para a camada pesquisável */
function slideTextRuns(node,i){
  const out=[],s=deck.slides[i];
  s.els.forEach(e=>{if(e.type!=='box'||!e.html)return;
    const tp=document.createElement('template');tp.innerHTML=String(e.html).replace(/<\/(div|li|p)>|<br\s*\/?>/gi,'\n');
    const txt=(tp.content.textContent||'').replace(/\u00a0/g,' ').replace(/\n{2,}/g,'\n').trim();if(txt){const b=bb(e);out.push({x:b.x+e.pad,y:b.y+e.pad,w:Math.max(20,b.w-2*e.pad),size:e.size,txt:txt})}});
  return out;
}
/* desenha o slide de novo, fora da tela, em vez de copiar a miniatura (que pode estar sendo refeita) */
async function freshSlideNode(i){
  const host=document.createElement('div');host.setAttribute('aria-hidden','true');host.setAttribute('data-noi18n','');
  host.style.cssText='position:fixed;left:-20000px;top:0;width:'+W+'px;height:'+H+'px;overflow:hidden;pointer-events:none;contain:strict';
  document.body.appendChild(host);const s=deck.slides[i],n=renderSlideNode(s,i,'view');n.style.transform='none';host.appendChild(n);
  typeset([n]);await chain;try{fitNode(n,s,false)}catch(e){}
  return {n:n,done:()=>host.remove()};
}
const pdfLatin=s=>s.replace(/[^\x09\x0a\x0d\x20-\x7e -ÿ]/g,' ');
async function exportPdf(o){
  if(!standalone){toast('O PDF direto funciona na versão local ou hospedada. Aqui, use Imprimir.');return}
  o=Object.assign({notes:false,hi:false,skipped:false},o||{});
  if(editId)exitEdit();commitSoon.flush();thumbSoon.flush();
  toast('Gerando o PDF…',60000);
  try{await loadScriptOnce(window.__JSPDF_URL||JSPDF_URL)}catch(e){toast('Não consegui carregar o gerador de PDF. Verifique a conexão.');return}
  await chain;if(window.mathReady)await window.mathReady;if(document.fonts&&document.fonts.ready)await document.fonts.ready;
  const fontCss=await deckFontCss();
  const mm=sizeMM(),{jsPDF}=window.jspdf,PT=mm?(mm[0]*72/25.4)/W:.75,scale=mm?(o.hi?4:3):(o.hi?3:2);
  const idx=deck.slides.map((s,i)=>i).filter(i=>o.skipped||!deck.slides[i].skip);
  if(!idx.length){toast('Não há slides para exportar.');return}
  const sw=W*PT,sh=H*PT,A4={w:595.28,h:841.89};
  const doc=o.notes?new jsPDF({orientation:'portrait',unit:'pt',format:'a4',compress:true}):new jsPDF({orientation:sw>=sh?'landscape':'portrait',unit:'pt',format:[sw,sh],compress:true});
  doc.setProperties({title:deck.title||'Lousa TeX',creator:'Lousa TeX'});
  for(let k=0;k<idx.length;k++){
    const i=idx[k];toast('Gerando o PDF… slide '+(k+1)+'/'+idx.length,60000);
    const fr=await freshSlideNode(i),node=fr.n;
    let c;try{c=await slideCanvas(node,scale,fontCss)}catch(e){console.warn('pdf',e);fr.done();continue}fr.done();
    const data=o.hi?c.toDataURL('image/png'):c.toDataURL('image/jpeg',.92),fmt=o.hi?'PNG':'JPEG';
    if(o.notes){
      if(k>0)doc.addPage('a4','portrait');
      const m=40,iw=A4.w-2*m,ih=iw*H/W;doc.setFont('helvetica','bold');doc.setFontSize(11);doc.text(pdfLatin('Slide '+(i+1)),m,m-10+10);
      doc.addImage(data,fmt,m,m+8,iw,ih,undefined,'FAST');doc.setDrawColor(200);doc.rect(m,m+8,iw,ih);
      const nt=pdfLatin(deck.slides[i].notes||'');if(nt.trim()){doc.setFont('helvetica','normal');doc.setFontSize(11);doc.text(doc.splitTextToSize(nt,iw),m,m+ih+34)}
    }else{
      if(k>0)doc.addPage([sw,sh],sw>=sh?'landscape':'portrait');
      doc.addImage(data,fmt,0,0,sw,sh,undefined,'FAST');
      /* camada de texto invisível: busca e cópia no leitor de PDF */
      slideTextRuns(node,i).forEach(r=>{try{doc.setFont('helvetica','normal');doc.setFontSize(r.size*PT);doc.text(doc.splitTextToSize(pdfLatin(r.txt),r.w*PT),r.x*PT,(r.y+r.size)*PT,{renderingMode:'invisible'})}catch(e){}});
    }
  }
  doc.save(slug(deck.title)+'.pdf');toast('PDF baixado: '+slug(deck.title)+'.pdf');
}
function pdfModal(){
  openModal('Baixar PDF',
    '<p class="hint">Gera o arquivo direto, com cada slide numa página e as fórmulas como aparecem na tela.</p>'+
    '<div class="sec"><label class="lab"><input type="radio" name="pdfK" value="0" checked> Só os slides</label><label class="lab"><input type="radio" name="pdfK" value="1"> Slides com anotações (A4)</label></div>'+
    '<div class="sec"><label class="lab"><input type="checkbox" id="pdfHi"> Qualidade alta (arquivo maior)</label><label class="lab"><input type="checkbox" id="pdfSk"> Incluir slides ignorados</label></div>'+
    '<div class="btns"><button type="button" class="btn" id="pdfPrint">Imprimir…</button><button type="button" class="btn primary" id="pdfGo">Baixar PDF</button></div>',
    {mount:b=>{
      b.querySelector('#pdfGo').onclick=()=>{const o={notes:b.querySelector('input[name="pdfK"]:checked').value==='1',hi:b.querySelector('#pdfHi').checked,skipped:b.querySelector('#pdfSk').checked};closeModal();exportPdf(o)};
      b.querySelector('#pdfPrint').onclick=()=>{closeModal();printModal()};
    }});
}
