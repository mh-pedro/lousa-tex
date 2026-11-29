/* ================= Google Drive ================= */
/* Para que todos que abrirem o site já usem o Drive, preencha o arquivo config.js ao lado do index.html.
   Também dá para informar pelo menu Arquivo › Google Drive › Configurar (fica salvo só neste navegador). */
const DRIVE_DEFAULT=Object.assign({clientId:'',apiKey:'',appId:''},(window.LOUSA_CONFIG&&window.LOUSA_CONFIG.drive)||{});
const DRIVE_SCOPE='https://www.googleapis.com/auth/drive.file';
const DRIVE_MIME='application/vnd.lousa-tex+json';
const D={token:null,exp:0,tc:null,loaded:null,user:''};
/* O acesso ao Drive dura cerca de 1 hora. Ele fica guardado neste navegador até expirar, para não pedir
   login a cada atualização da página. A permissão é só drive.file (arquivos criados ou abertos pelo app). */
const DTOK='lousa-drive-token';
/* guarda em dois lugares: localStorage (vale para outras abas) e sessionStorage (vale para atualizar esta aba,
   mesmo quando o localStorage está cheio de apresentações e versões antigas) */
(function(){const read=st=>{try{const t=JSON.parse(st.getItem(DTOK)||'null');return t&&t.t&&+t.exp>Date.now()+60000?t:null}catch(e){return null}};
  const t=read(localStorage)||read(sessionStorage);if(t){D.token=String(t.t);D.exp=+t.exp}})();
/* diagnóstico (Ajuda › Sobre): o navegador deixa o site guardar dados? Sem isso o login não sobrevive à atualização */
function storageOK(){try{const k='lousa-st-test';localStorage.setItem(k,'1');const ok=localStorage.getItem(k)==='1';localStorage.removeItem(k);return ok}catch(e){return false}}
function driveLoginInfo(){if(!driveOn())return 'não conectado';let kept=false,tab=false;try{kept=!!localStorage.getItem(DTOK)}catch(e){}try{tab=!!sessionStorage.getItem(DTOK)}catch(e){}
  const m=Math.max(0,Math.round((D.exp-Date.now())/60000));return kept?'guardado neste navegador, expira em '+m+' min':tab?'guardado nesta aba, expira em '+m+' min':'não guardado (o navegador não deixou)'}
/* libera espaço no localStorage: miniaturas e versões de outras apresentações, e cópias locais de
   apresentações que já estão salvas no Drive sem mudanças pendentes */
function pruneStorage(){
  let freed=0;const keep=deck&&deck.id,map=driveMap(),dirty=driveDirty();
  try{for(let i=localStorage.length-1;i>=0;i--){const k=localStorage.key(i);if(!k)continue;let del=false;
    if(k.indexOf(THUMB_KEY)===0&&k!==THUMB_KEY+keep)del=true;
    else if(k.indexOf(KEY_VER)===0&&k!==KEY_VER+keep)del=true;
    else if(k.indexOf(KEY_DECK)===0){const id=k.slice(KEY_DECK.length);if(id!==keep&&map[id]&&!dirty[map[id]])del=true}
    if(del){freed+=(localStorage.getItem(k)||'').length;localStorage.removeItem(k)}}}catch(e){}
  try{libSave(libList().filter(x=>x.id===keep||lsGet(KEY_DECK+x.id)))}catch(e){}
  return freed;
}
function storageUsedMB(){let n=0;try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);n+=k.length+(localStorage.getItem(k)||'').length}}catch(e){}return (n*2/1048576).toFixed(1)}
let storageWarned=false;
function driveKeep(){
  const v=D.token?JSON.stringify({t:D.token,exp:D.exp}):null;
  try{if(v)sessionStorage.setItem(DTOK,v);else sessionStorage.removeItem(DTOK)}catch(e){}
  if(!v){try{localStorage.removeItem(DTOK)}catch(e){}return}
  try{localStorage.setItem(DTOK,v);return}catch(e){}
  pruneStorage();try{localStorage.setItem(DTOK,v);return}catch(e){}
  if(!storageOK()&&!storageWarned){storageWarned=true;setTimeout(()=>toast('Este navegador está bloqueando os dados do site, então o login não ficará guardado ao atualizar a página. No Brave: clique no ícone do leão na barra de endereço e permita cookies para este site.',14000),800)}
}
const driveCfg=()=>DRIVE_DEFAULT.clientId?{clientId:String(DRIVE_DEFAULT.clientId).trim(),apiKey:String(DRIVE_DEFAULT.apiKey||'').trim(),appId:String(DRIVE_DEFAULT.appId||'').trim()}
  :{clientId:(prefs.driveClientId||'').trim(),apiKey:(prefs.driveApiKey||'').trim(),appId:(prefs.driveAppId||'').trim()};
const driveHosted=()=>standalone&&/^https?:$/.test(location.protocol);
const driveReady=()=>{const c=driveCfg();return !!(c.clientId&&c.apiKey)};
const driveOn=()=>!!D.token&&Date.now()<D.exp-60000;
function loadScript(src){return new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.async=true;s.onload=ok;s.onerror=()=>no(new Error('Não consegui carregar '+src+'. Verifique a conexão.'));document.head.appendChild(s)})}
function driveLoad(){
  if(!D.loaded)D.loaded=Promise.all([loadScript('https://accounts.google.com/gsi/client'),loadScript('https://apis.google.com/js/api.js')])
    .then(()=>new Promise(ok=>gapi.load('picker',ok))).catch(e=>{D.loaded=null;throw e});
  return D.loaded;
}
function driveToken(interactive){
  if(driveOn())return Promise.resolve(D.token);
  if(!interactive)return Promise.reject(new Error('reconnect'));
  return driveLoad().then(()=>new Promise((ok,no)=>{
    if(!D.tc)D.tc=google.accounts.oauth2.initTokenClient({client_id:driveCfg().clientId,scope:DRIVE_SCOPE,callback:()=>{}});
    D.tc.callback=r=>{if(r.error){no(new Error(r.error));return}D.token=r.access_token;D.exp=Date.now()+(+r.expires_in||3600)*1000;driveKeep();driveExpiryWatch();ok(D.token)};
    D.tc.error_callback=e=>no(new Error((e&&e.type)||'popup_failed'));
    D.tc.requestAccessToken({prompt:''});
  }));
}
function driveErr(e){
  const m=String(e&&e.message||e);
  if(m==='reconnect'){driveNeedsLogin();return}
  if(/popup_closed|access_denied/.test(m)){toast('Conexão com o Google Drive cancelada.');return}
  if(/popup_failed_to_open|popup_failed/.test(m)){toast('O navegador bloqueou a janela do Google. Permita pop-ups para este site.');return}
  setSaveState('Erro no Drive');toast('Google Drive: '+m);
}
async function dfetch(url,opt){
  const t=await driveToken(false);opt=opt||{};opt.headers=Object.assign({Authorization:'Bearer '+t},opt.headers||{});
  const r=await fetch(url,opt);
  if(r.status===401){D.token=null;D.exp=0;driveKeep();throw new Error('reconnect')}
  if(r.status===404)throw new Error('o arquivo não foi encontrado ou o Lousa TeX não tem acesso a ele. Abra-o pelo seletor do Drive.');
  if(!r.ok)throw new Error('o Drive respondeu com erro '+r.status+'.');
  return r;
}
const driveMap=()=>{try{return JSON.parse(lsGet('lousa-drive-map')||'{}')}catch(e){return{}}};
const driveIdOf=()=>driveMap()[deck.id]||null;
function setDriveId(fid){const m=driveMap();if(fid)m[deck.id]=fid;else delete m[deck.id];try{lsSet('lousa-drive-map',JSON.stringify(m))}catch(e){}}
function multipart(meta,body){return '--lousa\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n'+JSON.stringify(meta)+'\r\n--lousa\r\nContent-Type: '+DRIVE_MIME+'\r\n\r\n'+body+'\r\n--lousa--'}
/* versão de cada arquivo no Drive, para não sobrescrever mudanças feitas em outro computador ou aba */
const driveVers=()=>{try{return JSON.parse(lsGet('lousa-drive-ver')||'{}')}catch(e){return{}}};
function setDriveVer(fid,v){const m=driveVers();if(v!=null)m[fid]=String(v);else delete m[fid];try{lsSet('lousa-drive-ver',JSON.stringify(m))}catch(e){}}
async function driveRemoteVer(fid){const r=await dfetch('https://www.googleapis.com/drive/v3/files/'+encodeURIComponent(fid)+'?fields=version');return String((await r.json()).version||'')}
let driveSaving=null;
async function driveSave(asNew,folderId){
  commitSoon.flush();drivePending=false;
  const body=deckJSON(),name=(deck.title||'Apresentação').replace(/[\\/]/g,'-')+'.lousa.json';let fid=asNew?null:driveIdOf();
  setSaveState('Salvando no Drive…');
  if(fid){
    const r=await dfetch('https://www.googleapis.com/upload/drive/v3/files/'+fid+'?uploadType=multipart&fields=id,version',{method:'PATCH',headers:{'Content-Type':'multipart/related; boundary=lousa'},body:multipart({name:name},body)});
    setDriveVer(fid,(await r.json()).version)}
  else{const meta={name:name,mimeType:DRIVE_MIME,description:'Apresentação do Lousa TeX'};if(folderId)meta.parents=[folderId];
    const r=await dfetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,version',{method:'POST',headers:{'Content-Type':'multipart/related; boundary=lousa'},body:multipart(meta,body)});
    const j=await r.json();fid=j.id;setDriveId(fid);setDriveVer(fid,j.version)}
  if(!drivePending)setDriveDirty(fid,false);setSaveState(drivePending?'Salvando no Drive…':'Salvo no Drive');return fid;
}
/* sem conexão: as mudanças continuam salvas neste navegador e vão para o Drive ao reconectar */
let driveWarned=false;
function driveNeedsLogin(){
  if(!driveIdOf())return;
  setSaveState('Drive desconectado · clique para reconectar');
  if(!driveWarned){driveWarned=true;toast('A conexão com o Google Drive expirou. As mudanças estão guardadas neste navegador; reconecte para enviá-las ao Drive.',12000,{label:'Reconectar',fn:driveReconnect})}
}
async function driveReconnect(){
  try{await driveToken(true);driveWarned=false;if(driveIdOf()){await driveSave();toast('Reconectado. Mudanças salvas no Google Drive.')}else toast('Conectado ao Google Drive.')}
  catch(e){driveErr(e)}
}
let driveExpT=null;
function driveExpiryWatch(){clearTimeout(driveExpT);if(!D.token)return;driveExpT=setTimeout(()=>{if(!driveOn()&&driveIdOf())driveNeedsLogin()},Math.max(0,D.exp-60000-Date.now())+500)}
driveExpiryWatch();
$('#saveState').addEventListener('click',()=>{if($('#saveState').classList.contains('warn'))driveReconnect()});
const driveAuto=debounce(()=>{if(!driveIdOf())return;if(!driveOn()){driveNeedsLogin();return}if(driveSaving)return driveAuto();driveSaving=driveSave().catch(driveErr).finally(()=>{driveSaving=null})},3000);
const driveDirty=()=>{try{return JSON.parse(lsGet('lousa-drive-dirty')||'{}')}catch(e){return{}}};
function setDriveDirty(fid,on){const m=driveDirty();if(on)m[fid]=1;else delete m[fid];try{lsSet('lousa-drive-dirty',JSON.stringify(m))}catch(e){}}
driveHook=()=>{const fid=driveIdOf();if(fid){drivePending=true;setDriveDirty(fid,true);driveAuto()}};
/* ao abrir o editor com uma apresentação do Drive: confere se ela mudou em outro lugar */
async function driveSyncOnStart(){
  /* carrega os scripts do Google antes, para a janela de login abrir na hora ao reconectar */
  if(driveHosted()&&driveReady()&&(D.token||driveIdOf()))driveLoad().catch(()=>{});
  if(D.token)driveKeep();
  const fid=driveIdOf();if(!fid||!driveOn())return;
  try{const remote=await driveRemoteVer(fid),known=driveVers()[fid],dirty=!!driveDirty()[fid];
    /* mudanças locais pendentes: vão para o Drive (o salvamento automático sempre sobrescreve).
       Sem mudanças locais e com versão mais nova no Drive (feita em outro computador): abre a do Drive. */
    if(dirty)driveAuto();
    else if(known&&remote&&remote!==known){await driveOpenId(fid);toast('Apresentação atualizada com a versão mais recente do Google Drive.')}
    else setSaveState('Salvo no Drive');
  }catch(e){driveErr(e)}
}
async function driveOpenId(fid){
  setSaveState('Abrindo do Drive…');
  const ver=await driveRemoteVer(fid).catch(()=>'');
  const r=await dfetch('https://www.googleapis.com/drive/v3/files/'+encodeURIComponent(fid)+'?alt=media');
  const d=parseDeckText(await r.text());if(!d){setSaveState(draftState());toast('Esse arquivo não é uma apresentação do Lousa TeX.');return}
  openDeck(d,'Aberta do Google Drive. As alterações são salvas lá automaticamente.');setDriveId(fid);if(ver)setDriveVer(fid,ver);setSaveState('Salvo no Drive');
}
function picker(view,title,cb){
  const c=driveCfg();
  const pb=new google.picker.PickerBuilder().setOAuthToken(D.token).setDeveloperKey(c.apiKey).addView(view).setLocale('pt-BR').setTitle(title)
    .setCallback(d=>{if(d.action===google.picker.Action.PICKED&&d.docs&&d.docs[0])cb(d.docs[0])});
  if(c.appId)pb.setAppId(c.appId);pb.build().setVisible(true);
}
function driveGuard(){
  if(!driveHosted()){driveInfoModal();return false}
  if(!driveReady()){driveSetupModal();return false}
  return true;
}
async function driveConnect(){if(!driveGuard())return;try{await driveToken(true);toast('Conectado ao Google Drive.')}catch(e){driveErr(e)}}
async function driveOpen(){
  if(!driveGuard())return;
  try{await driveToken(true);await driveLoad();
    const v=new google.picker.DocsView(google.picker.ViewId.DOCS).setMimeTypes(DRIVE_MIME+',application/json').setMode(google.picker.DocsViewMode.LIST).setIncludeFolders(true);
    picker(v,'Abrir apresentação do Lousa TeX',f=>driveOpenId(f.id).catch(driveErr));
  }catch(e){driveErr(e)}
}
/* pasta "Lousa TeX" no Meu Drive (criada pelo próprio app, sem usar o seletor do Google) */
const DRIVE_FOLDER='application/vnd.google-apps.folder';
async function driveFolder(){
  const saved=lsGet('lousa-drive-folder');
  if(saved){try{const r=await dfetch('https://www.googleapis.com/drive/v3/files/'+encodeURIComponent(saved)+'?fields=id,trashed');const j=await r.json();if(j&&j.id&&!j.trashed)return j.id}catch(e){}}
  const q=encodeURIComponent("mimeType='"+DRIVE_FOLDER+"' and name='Lousa TeX' and trashed=false");
  let id=null;try{const r=await dfetch('https://www.googleapis.com/drive/v3/files?q='+q+'&fields=files(id)&pageSize=1');id=((await r.json()).files||[])[0];id=id&&id.id}catch(e){}
  if(!id){const r=await dfetch('https://www.googleapis.com/drive/v3/files?fields=id',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:'Lousa TeX',mimeType:DRIVE_FOLDER})});id=(await r.json()).id}
  try{lsSet('lousa-drive-folder',id)}catch(e){}return id;
}
async function driveSaveNew(){const f=await driveFolder();return driveSave(true,f)}
async function driveSaveMenu(asCopy){
  if(!driveGuard())return;
  try{await driveToken(true);
    if(driveIdOf()&&!asCopy){await driveSave();toast('Salvo no Google Drive.');return}
    if(asCopy){const d=JSON.parse(JSON.stringify(deck));d.id=uid();d.title=i18n('Cópia de')+' '+deck.title;openDeck(d,'')}
    await driveSaveNew();toast('Salvo no seu Google Drive, na pasta “Lousa TeX”. As próximas alterações vão para lá automaticamente.',6000);
  }catch(e){driveErr(e)}
}
function driveUnlink(){setDriveId(null);setSaveState(draftState());toast('Esta apresentação não está mais ligada ao arquivo do Drive. O arquivo continua lá.')}
function driveDisconnect(){if(D.token&&window.google&&google.accounts)try{google.accounts.oauth2.revoke(D.token,()=>{})}catch(e){}D.token=null;D.exp=0;driveKeep();toast('Google Drive desconectado.')}
function driveItems(){
  const linked=!!driveIdOf();
  return[{label:driveOn()?'Conectado':'Conectar ao Google Drive',checked:driveOn(),act:driveConnect,disabled:driveOn()},
    {label:'Abrir do Drive…',act:async()=>{if(!driveGuard())return;try{await driveToken(true);showHome()}catch(e){driveErr(e)}}},
    {label:'Procurar outro arquivo no Drive…',act:driveOpen},
    {label:linked?'Salvar no Drive agora':'Salvar no Drive…',act:()=>driveSaveMenu(false)},
    {label:'Salvar uma cópia no Drive…',act:()=>driveSaveMenu(true)},
    {sep:1},
    {label:'Desvincular do arquivo do Drive',act:driveUnlink,disabled:!linked},
    {label:'Desconectar a conta',act:driveDisconnect,disabled:!driveOn()},
    !DRIVE_DEFAULT.clientId?{label:'Configurar…',act:driveSetupModal}:null];
}
function driveInfoModal(){
  openModal('Google Drive','<p class="hint">A conexão com o Google Drive só funciona quando o Lousa TeX está publicado num endereço da web (https), por exemplo no GitHub Pages ou no Netlify. '+
    (standalone?'Aberto como arquivo do computador, o Google não autoriza o login.':'Dentro do Claude, a página não pode carregar os scripts do Google.')+'</p><p class="hint">Depois de publicar, cadastre o endereço no Google Cloud e informe os dados em Arquivo › Google Drive › Configurar.</p>');
}
function driveSetupModal(){
  if(DRIVE_DEFAULT.clientId){toast('O Google Drive deste site já está configurado.');return}
  const c=driveCfg();
  openModal('Configurar o Google Drive','<p class="hint">Crie um projeto em console.cloud.google.com, ative a <b>Google Drive API</b> e a <b>Google Picker API</b>, e crie: (1) um <b>ID do cliente OAuth</b> do tipo "Aplicativo da Web", com o endereço do seu site em "Origens JavaScript autorizadas"; (2) uma <b>chave de API</b>. O número do projeto aparece no painel inicial do projeto.</p>'+
    '<label class="lab">ID do cliente OAuth<input id="dcId" value="'+esc(c.clientId)+'" placeholder="…apps.googleusercontent.com"></label>'+
    '<label class="lab">Chave de API<input id="dcKey" value="'+esc(c.apiKey)+'" placeholder="AIza…"></label>'+
    '<label class="lab">Número do projeto (App ID)<input id="dcApp" value="'+esc(c.appId)+'" placeholder="123456789012"></label>'+
    '<p class="hint">O Lousa TeX pede só a permissão <code>drive.file</code>: ele enxerga apenas os arquivos que você abrir pelo seletor ou que ele mesmo criar.</p>'+
    (driveHosted()?'':'<p class="hint err">Este endereço ('+esc(location.protocol==='file:'?'arquivo local':'página do Claude')+') não pode usar o Drive. Publique o site primeiro.</p>')+
    '<div class="btns"><button type="button" class="btn primary" id="dcSave">Salvar</button></div>',
    {mount:b=>{b.querySelector('#dcSave').onclick=()=>{prefs.driveClientId=b.querySelector('#dcId').value.trim();prefs.driveApiKey=b.querySelector('#dcKey').value.trim();prefs.driveAppId=b.querySelector('#dcApp').value.trim();
      savePrefs();D.tc=null;D.token=null;closeModal();toast('Configuração do Drive salva.')}}});
}
/* "Abrir com" e "Novo" vindos do próprio Google Drive (integração da interface do Drive) */
function driveBoot(){
  if(!driveHosted())return;let st=null;
  try{const q=new URLSearchParams(location.search).get('state');if(q)st=JSON.parse(q)}catch(e){}
  if(!st)return;try{history.replaceState(null,'',location.pathname)}catch(e){}
  if(!driveReady()){driveSetupModal();return}
  const create=st.action==='create';
  openModal('Google Drive','<p class="hint">'+(create?'Criar uma apresentação nova na pasta do Drive.':'Abrir no Lousa TeX o arquivo escolhido no Drive.')+'</p><div class="btns"><button type="button" class="btn primary" id="dbGo">Conectar e continuar</button></div>',
    {mount:b=>{b.querySelector('#dbGo').onclick=async()=>{closeModal();try{await driveToken(true);
      if(create){newDeck();await driveSave(true,st.folderId);toast('Apresentação criada no Drive.')}else if(st.ids&&st.ids[0])await driveOpenId(st.ids[0])}catch(e){driveErr(e)}}}});
}
