/* ================= tabelas: bordas por lado e seleção de linhas/colunas ================= */
let BPICK={mode:null,c:null,w:null,s:'solid'};
function borderSpec(e){return{c:BPICK.c||e.borderColor||'muted',w:BPICK.w!=null?BPICK.w:Math.max(e.borderW||0,1),s:BPICK.s||'solid'}}
function cellSideCss(e,v){
  const bc=resolveColor(e.borderColor||'muted'),bw=e.borderW||0;
  if(v===false)return '0 none';
  if(v&&typeof v==='object'){const w=v.w!=null?+v.w:(bw||1);if(!(w>0))return '0 none';return w+'px '+(v.s||'solid')+' '+(v.c?resolveColor(v.c):bc)}
  return bw?bw+'px solid '+bc:'0 none';
}
function paintSide(e,r,c,k,v,neighbors){
  const setSide=(r,c,k,v)=>{if(r<0||c<0||r>=e.rows||c>=e.cols)return;const a=anchorOf(e,r,c),x=e.cells[a[0]][a[1]];x.bd=x.bd||{t:true,r:true,b:true,l:true};x.bd[k]=v&&typeof v==='object'?Object.assign({},v):v};
  const a=anchorOf(e,r,c);r=a[0];c=a[1];const x=e.cells[r][c],r2=r+(x.rs||1)-1,c2=c+(x.cs||1)-1;
  setSide(r,c,k,v);if(neighbors===false)return;
  if(k==='t')for(let cc=c;cc<=c2;cc++)setSide(r-1,cc,'b',v);if(k==='b')for(let cc=c;cc<=c2;cc++)setSide(r2+1,cc,'t',v);
  if(k==='l')for(let rr=r;rr<=r2;rr++)setSide(rr,c-1,'r',v);if(k==='r')for(let rr=r;rr<=r2;rr++)setSide(rr,c2+1,'l',v);
}
/* a espessura/cor gerais da tabela passam a valer para todas as bordas */
function clearBorderOverrides(e,key){(e.cells||[]).forEach(row=>row.forEach(x=>{if(!x.bd)return;['t','r','b','l'].forEach(k=>{const v=x.bd[k];if(v&&typeof v==='object')delete v[key]})}))}
/* mode: all, outer, inner, innerH, innerV, top, bottom, left, right, none; onlyOuter/onlyInner (menu antigo) */
function setCellBorders(mode,spec){
  const e=tbl();if(!e)return;if(editId&&editCell){const k=editCell;exitEdit(true);cellSel={r0:k.r,c0:k.c,r1:k.r,c1:k.c}}
  if(spec===undefined)spec=true;if(mode==='none')spec=false;
  const R=selRange(e);
  const setSide=(r,c,k,v)=>{if(r<0||c<0||r>=e.rows||c>=e.cols)return;const a=anchorOf(e,r,c),x=e.cells[a[0]][a[1]];x.bd=x.bd||{t:true,r:true,b:true,l:true};x.bd[k]=v&&typeof v==='object'?Object.assign({},v):v};
  const want=(k,edge)=>{switch(mode){case 'all':case 'none':case 'onlyOuter':return true;case 'onlyInner':return !edge;case 'outer':return edge;case 'inner':return !edge;
    case 'innerH':return (k==='t'||k==='b')&&!edge;case 'innerV':return (k==='l'||k==='r')&&!edge;case 'top':return k==='t'&&edge;case 'bottom':return k==='b'&&edge;case 'left':return k==='l'&&edge;case 'right':return k==='r'&&edge}return false};
  selectedCells(e).forEach(([r,c])=>{const x=e.cells[r][c],r2=r+(x.rs||1)-1,c2=c+(x.cs||1)-1;
    const edge={t:r===R.r0,b:r2===R.r1,l:c===R.c0,r:c2===R.c1};
    ['t','b','l','r'].forEach(k=>{if(mode==='existing'){const cur=x.bd?x.bd[k]:true;if(cur===false||(cur===true&&!(e.borderW>0)))return;paintSide(e,r,c,k,spec,true);return}
      if(!want(k,edge[k]))return;let v=spec;if(mode==='onlyOuter'&&!edge[k])v=false;
      paintSide(e,r,c,k,v,edge[k])})});
  refreshEl(e);markCells();commit();
}
function applyBorderPick(mode){const e=tbl();if(!e)return;if(mode)BPICK.mode=mode;if(!BPICK.mode)return;setCellBorders(BPICK.mode,BPICK.mode==='none'?false:borderSpec(e));
  if(sideBody)sideBody.querySelectorAll('[data-bm]').forEach(b=>b.classList.toggle('on',b.dataset.bm===BPICK.mode))}
const BORDER_MODES=[['all','Todas as bordas'],['inner','Bordas internas'],['innerH','Internas horizontais'],['innerV','Internas verticais'],['outer','Bordas externas'],
  ['left','Borda esquerda'],['top','Borda superior'],['right','Borda direita'],['bottom','Borda inferior'],['none','Sem bordas']];
function borderIcon(m){
  const L={t:'M2 2H14',b:'M2 14H14',l:'M2 2V14',r:'M14 2V14',h:'M2 8H14',v:'M8 2V14'};
  const on={all:'tblrhv',inner:'hv',innerH:'h',innerV:'v',outer:'tblr',left:'l',top:'t',right:'r',bottom:'b',none:''}[m];
  return '<svg viewBox="0 0 16 16" width="18" height="18"><path d="'+Object.values(L).join('')+'" stroke="currentColor" stroke-width="1" stroke-dasharray="1 1.6" opacity=".45" fill="none"/>'+
    (on?'<path d="'+on.split('').map(k=>L[k]).join('')+'" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="square"/>':'')+'</svg>';
}
function borderPanel(e){
  const sp=borderSpec(e);
  return '<div class="ih2">Bordas</div><div class="bgrid">'+BORDER_MODES.map(m=>'<button type="button" class="bbtn'+(BPICK.mode===m[0]?' on':'')+'" data-bm="'+m[0]+'" title="'+esc(i18n(m[1]))+'">'+borderIcon(m[0])+'</button>').join('')+'</div>'+
    '<div class="row bprow"><label class="lab" style="flex:none">Cor<input type="color" data-bp="c" value="'+toHex(resolveColor(sp.c))+'"></label>'+
    '<label class="lab">Espessura<select data-bp="w">'+[0.5,1,1.5,2,3,4,6,8].map(w=>'<option value="'+w+'"'+(+sp.w===w?' selected':'')+'>'+String(w).replace('.',',')+' px</option>').join('')+'</select></label>'+
    '<label class="lab">Traço<select data-bp="s">'+[['solid','Contínuo'],['dashed','Tracejado'],['dotted','Pontilhado'],['double','Duplo']].map(o=>'<option value="'+o[0]+'"'+(sp.s===o[0]?' selected':'')+'>'+o[1]+'</option>').join('')+'</select></label></div>'+
    '<div class="btns"><button type="button" class="btn small'+(BRUSH?' on':'')+'" data-bbrush="1">'+esc(i18n(BRUSH?'Parar de pintar bordas':'Pintar bordas com clique'))+'</button></div>'+
    '<p class="hint">'+esc(i18n(BRUSH?'Clique ou arraste sobre as bordas da tabela para pintá-las. Alt+clique apaga a borda. Esc termina.':'Mudar cor, espessura ou traço altera as bordas das células selecionadas. Os botões acima escolhem quais lados recebem borda.'))+'</p>';
}
function borderPickInput(t){const k=t.dataset.bp;if(k==='w')BPICK.w=+t.value;else if(k==='s')BPICK.s=t.value;else BPICK.c=t.value;
  if(BPICK.mode&&BPICK.mode!=='none')applyBorderPick();else if(!BRUSH){const e=tbl();if(e)setCellBorders('existing',borderSpec(e))}}

/* barras de seleção de linha e coluna */
function tableBars(d,e){
  $$('.tbar',d).forEach(x=>x.remove());
  const mk=(cls,i)=>{const z=document.createElement('div');z.className='tbar '+cls;if(i!=null)z.dataset.i=i;d.appendChild(z);return z};
  let acc=0;for(let i=0;i<e.cols;i++){const z=mk('tcol',i);z.style.left=(acc*100)+'%';z.style.width=(e.colW[i]*100)+'%';z.title=i18n('Selecionar coluna');acc+=e.colW[i]}
  for(let i=0;i<e.rows;i++){const z=mk('trow',i);z.title=i18n('Selecionar linha')}
  mk('tall').title=i18n('Selecionar todas as células');
}
function placeTableBars(d){const t=d.querySelector('table');if(!t)return;const trs=t.querySelectorAll('tr');
  $$('.tbar.trow',d).forEach(z=>{const tr=trs[+z.dataset.i];if(tr){z.style.top=tr.offsetTop+'px';z.style.height=tr.offsetHeight+'px'}})}
function colAtX(e,d,x){const r=d.querySelector('table').getBoundingClientRect(),f=(x-r.left)/r.width;let acc=0;for(let i=0;i<e.cols;i++){acc+=e.colW[i];if(f<acc)return i}return e.cols-1}
function rowAtY(e,d,y){const trs=d.querySelectorAll('table tr');for(let i=0;i<trs.length;i++){if(y<trs[i].getBoundingClientRect().bottom)return i}return e.rows-1}
function markBars(){if(!stageNode)return;stageNode.querySelectorAll('.tbar.on').forEach(z=>z.classList.remove('on'));stageNode.querySelectorAll('.tdel').forEach(z=>z.remove());
  const e=selEls()[0];if(!e||e.type!=='table'||!cellSel)return;const d=elDom(e);if(!d)return;const R=selRange(e);
  const fullC=R.r0===0&&R.r1===e.rows-1,fullR=R.c0===0&&R.c1===e.cols-1;
  if(fullC!==fullR&&!e.locked){const x=document.createElement('button');x.type='button';x.className='tdel '+(fullC?'c':'r');x.dataset.op=fullC?'delCol':'delRow';x.innerHTML='&times;';
    const n=fullC?R.c1-R.c0+1:R.r1-R.r0+1;x.title=i18n(fullC?(n>1?'Apagar colunas':'Apagar coluna'):(n>1?'Apagar linhas':'Apagar linha'))+' '+i18n('(ou arraste a barra para fora)');
    if(fullC){let acc=0;for(let i=0;i<=R.c1;i++)acc+=e.colW[i];x.style.left=(acc*100)+'%'}else{const trs=d.querySelectorAll('table tr'),tr=trs[R.r1];if(tr)x.style.top=(tr.offsetTop+tr.offsetHeight)+'px'}
    d.appendChild(x)}
  if(R.r0===0&&R.r1===e.rows-1)for(let c=R.c0;c<=R.c1;c++){const z=d.querySelector('.tcol[data-i="'+c+'"]');if(z)z.classList.add('on')}
  if(R.c0===0&&R.c1===e.cols-1)for(let r=R.r0;r<=R.r1;r++){const z=d.querySelector('.trow[data-i="'+r+'"]');if(z)z.classList.add('on')}}
function barSel(e,axis,a,b){const lo=Math.min(a,b),hi=Math.max(a,b);
  cellSel=axis==='c'?{r0:0,r1:e.rows-1,c0:lo,c1:hi}:axis==='r'?{r0:lo,r1:hi,c0:0,c1:e.cols-1}:{r0:0,r1:e.rows-1,c0:0,c1:e.cols-1};markCells();renderToolbar()}
function startBarDrag(ev,e,d,bar){
  if(editId)exitEdit();const axis=bar.classList.contains('tcol')?'c':bar.classList.contains('trow')?'r':'all',i=+bar.dataset.i;
  let a=i;if(ev.shiftKey&&cellSel&&axis!=='all'){const R=selRange(e);a=axis==='c'?(i>=R.c0?R.c0:R.c1):(i>=R.r0?R.r0:R.r1)}
  barSel(e,axis,a,i);drag={mode:'cellbar',e:e,d:d,axis:axis,a:a,sx:ev.clientX,sy:ev.clientY,moved:false};capture(ev);
}
function barDragMove(g,ev){if(g.axis==='all')return;g.moved=true;const out=barDelOut(g,ev);setDelMode(g,out);if(out)return;const i=g.axis==='c'?colAtX(g.e,g.d,ev.clientX):rowAtY(g.e,g.d,ev.clientY);barSel(g.e,g.axis,g.a,i)}
function barDragEnd(g){if(g.del){setDelMode(g,false);tableOp(g.axis==='c'?'delCol':'delRow');return}cellsChanged()}
/* setas com células selecionadas */
function tableArrow(k,shift){const e=tbl();if(!e||!cellSel||editId)return false;
  const dr=k==='ArrowUp'?-1:k==='ArrowDown'?1:0,dc=k==='ArrowLeft'?-1:k==='ArrowRight'?1:0;
  if(shift){cellSel.r1=clamp(cellSel.r1+dr,0,e.rows-1);cellSel.c1=clamp(cellSel.c1+dc,0,e.cols-1)}
  else{const r=clamp(cellSel.r1+dr,0,e.rows-1),c=clamp(cellSel.c1+dc,0,e.cols-1);cellSel={r0:r,c0:c,r1:r,c1:c}}
  cellsChanged();return true}
function cellsChanged(){BPICK.mode=null;markCells();renderToolbar();if(typeof sideMode!=='undefined'&&sideMode==='format')renderSide()}

/* pincel de bordas: clicar numa borda pinta só ela */
let BRUSH=false;
function setBrush(on){BRUSH=!!on;document.body.classList.toggle('bbrush',BRUSH);brushHoverOff();if(typeof sideMode!=='undefined'&&sideMode==='format')renderSide();
  if(BRUSH)toast(i18n('Pincel de bordas: clique nas bordas da tabela. Alt+clique apaga. Esc termina.'),4000)}
function edgeAt(e,x,y){const d=elDom(e);if(!d)return null;const t=d.querySelector('table');if(!t)return null;const tr=t.getBoundingClientRect(),TH=9;
  if(x<tr.left-TH||x>tr.right+TH||y<tr.top-TH||y>tr.bottom+TH)return null;
  const px=clamp(x,tr.left+1,tr.right-1),py=clamp(y,tr.top+1,tr.bottom-1);
  const td=document.elementsFromPoint(px,py).map(n=>n.closest&&n.closest('td')).find(n=>n&&t.contains(n));if(!td||!t.contains(td))return null;
  const r=td.getBoundingClientRect(),ds={t:Math.abs(y-r.top),b:Math.abs(r.bottom-y),l:Math.abs(x-r.left),r:Math.abs(r.right-x)};
  let k='t';for(const q of ['b','l','r'])if(ds[q]<ds[k])k=q;if(ds[k]>TH)return null;
  return{r:+td.dataset.r,c:+td.dataset.c,k:k,rect:r,d:d}}
function brushAt(e,ev,g){const h=edgeAt(e,ev.clientX,ev.clientY);if(!h)return;const key=h.r+':'+h.c+':'+h.k;if(g&&g.last===key)return;if(g){g.last=key;g.moved=true}
  paintSide(e,h.r,h.c,h.k,ev.altKey?false:borderSpec(e),true);refreshEl(e);brushHover(ev)}
let brushHoverEl=null;
function brushHoverOff(){if(brushHoverEl){brushHoverEl.remove();brushHoverEl=null}}
function brushHover(ev){
  const dEl=ev.target&&ev.target.closest&&ev.target.closest('.el.table[data-id]'),e=dEl&&byId(dEl.dataset.id);
  const h=e&&edgeAt(e,ev.clientX,ev.clientY);if(!h){brushHoverOff();return}
  const d=h.d,dr=d.getBoundingClientRect(),sc=dr.width/(d.offsetWidth||1),r=h.rect;
  if(!brushHoverEl||brushHoverEl.parentNode!==d){brushHoverOff();brushHoverEl=document.createElement('div');brushHoverEl.className='bhover';d.appendChild(brushHoverEl)}
  const L=(r.left-dr.left)/sc,T=(r.top-dr.top)/sc,Wd=r.width/sc,Ht=r.height/sc,th=Math.max(3,(BPICK.w||2))+'px';
  Object.assign(brushHoverEl.style,h.k==='t'||h.k==='b'?{left:L+'px',width:Wd+'px',top:(h.k==='t'?T:T+Ht)+'px',height:th,marginTop:'-'+(parseFloat(th)/2)+'px',marginLeft:'0'}:
    {top:T+'px',height:Ht+'px',left:(h.k==='l'?L:L+Wd)+'px',width:th,marginLeft:'-'+(parseFloat(th)/2)+'px',marginTop:'0'});
  brushHoverEl.style.background=ev.altKey?'#e53935':resolveColor(borderSpec(e).c)}

/* apagar linhas/colunas com o mouse */
function barDelOut(g,ev){const t=g.d.querySelector('table');if(!t)return false;const r=t.getBoundingClientRect(),D=40;
  return g.axis==='c'?ev.clientY<r.top-D||ev.clientY>r.bottom+D:g.axis==='r'?ev.clientX<r.left-D||ev.clientX>r.right+D:false}
function setDelMode(g,on){if(g.del===on)return;g.del=on;g.d.classList.toggle('tdelmode',on);
  let lab=g.d.querySelector('.tdlab');if(on&&!lab){lab=document.createElement('div');lab.className='tdlab';g.d.appendChild(lab)}
  if(lab){lab.hidden=!on;const R=selRange(g.e),n=g.axis==='c'?R.c1-R.c0+1:R.r1-R.r0+1;
    lab.textContent=i18n(g.axis==='c'?(n>1?'Solte para apagar as colunas':'Solte para apagar a coluna'):(n>1?'Solte para apagar as linhas':'Solte para apagar a linha'))}}
