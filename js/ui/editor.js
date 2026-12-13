import { State } from '../core/state.js';
import { FonoProfile } from './profile.js?v=39';
export const FonoEditor = (function () {
'use strict';
const endpoint='https://br-lively-firefly-bdrdrh9h-editor.compute.c-8.us-east-2.aws.neon.tech';
const ui={profile:document.getElementById('editor-profile'),dialog:document.getElementById('editor-dialog'),content:document.getElementById('editor-content'),status:document.getElementById('editor-status'),invite:document.getElementById('editor-invite'),inviteBox:document.getElementById('editor-invite-box')};
const sessionState=State.get('session');
const editorState=State.register('editor',{visited:'',published:null,preview:null});
// Tracks the owner of the current editor credential lifecycle, not the app identity.
let credentialOwner,token,generation=0,memoryProof=null;
const pendingKey='fonomundi.invite.v1', uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const authToken=(result)=>typeof result?.data?.session?.token==='string'&&result.data.session.token.split('.').length===3?result.data.session.token:null;
function n(tag,cls,text){const el=document.createElement(tag);if(cls)el.className=cls;if(text!==undefined)el.textContent=String(text);return el}
async function api(path,body,publicRoute=false){
 const opt={credentials:'omit',cache:'no-store',headers:{accept:'application/json'}};
 if(!publicRoute){if(!token)throw Error('Entre novamente na sua conta.');opt.headers.authorization='Bearer '+token;}
 if(body!==undefined){opt.method='POST';opt.headers['content-type']='application/json';opt.body=JSON.stringify(body);}
 const res=await fetch(endpoint+path,opt);
 if(res.status===204)return null;
 const v=await res.json();
 if(!res.ok){const e=Error(v.error||'Não foi possível acessar.');e.status=res.status;throw e;}
 return v;
}
function pendingInvite(){
 let p=memoryProof;
 try{p=p||JSON.parse(localStorage.getItem(pendingKey)||'null')}catch{}
 return p&&typeof p.proof==='string'&&p.exp>Date.now()?p.proof:null;
}
function forgetInvite(value){
 if(pendingInvite()!==value)return;
 memoryProof=null;try{localStorage.removeItem(pendingKey)}catch{}
}
async function captureInvite(){
 const u=new URL(location.href),code=u.searchParams.get('convite');
 if(!code||!uuid.test(code))return;
 try{
  const {proof}=await api('/public/invite-touch',{code},true);if(typeof proof!=='string')return;
  memoryProof={proof,exp:Date.now()+7*86400000};
  try{localStorage.setItem(pendingKey,JSON.stringify(memoryProof));}catch{}
  if(location.href===u.href){u.searchParams.delete('convite');history.replaceState(history.state,'',u.href);}
 }catch{}
}
const captured=captureInvite();
function showRole(val,keepDock=false){
 ui.profile.hidden=!val;FonoProfile?.setRole(val,keepDock);
 if(!val&&ui.dialog.open)ui.dialog.close();
 if(!val){ui.content.replaceChildren();ui.status.textContent='';}
}
function clear(keepDock=false){generation++;credentialOwner=undefined;token=undefined;const wasPreview=!!editorState.preview;editorState.preview=null;ui.invite.hidden=true;ui.inviteBox.replaceChildren();if(wasPreview)apiExport?.closeStoryPreview?.();showRole(null,keepDock);}
async function observeSession(result,client){
 const id=result?.data?.user?.id;
 if(!id){clear();return;}
 if(credentialOwner!==id){clear(!credentialOwner);credentialOwner=id;}
 const g=++generation;
 let jwt=authToken(result);
 try {
  if(!jwt&&typeof client.token==='function'){const raw=await client.token();jwt=raw?.data?.token;}
  if(g!==generation)return;
  if(!jwt){clear();return;}
  token=jwt;
  ui.invite.hidden=result.data.user.emailVerified!==true;
  const day=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Sao_Paulo',dateStyle:'short'}).format(new Date());
  const k=id+':'+day;
  void captured.then(async()=>{
   if(g!==generation)return;
   const invite=pendingInvite();
   if(k===editorState.visited&&!invite)return;
   editorState.visited=k;
   try{await api('/visit',invite?{invite}:{});if(invite)forgetInvite(invite)}
   catch{if(editorState.visited===k)editorState.visited='';}
  });
  const data=await api('/admin/me');if(g===generation)showRole(data.role);
 } catch {if(g===generation)showRole(null);}
}
const fmt=new Intl.DateTimeFormat('pt-BR',{dateStyle:'short',timeStyle:'short',timeZone:'America/Sao_Paulo'});
function formatDate(v){try{return fmt.format(new Date(v));}catch{return '—';}}
function streak(days,today){
 const ordered=[...new Set(days||[])].sort(),set=new Set(ordered);
 const date=d=>Date.parse(d+'T00:00:00Z'), toIso=v=>new Date(v).toISOString().slice(0,10), step=86400000;
 let sum=0,best=0,prev;for(const d of ordered){const v=date(d);sum=v-prev===step?sum+1:1;best=Math.max(best,sum);prev=v;}
 let current=0, x=date(today);if(!set.has(today))x-=step;while(Number.isFinite(x)&&set.has(toIso(x))){current++;x-=step;}
 return {current,best,total:ordered.length,last:ordered.at(-1)||null,ordered};
}
function section(title){const el=n('section','editor-card');if(title)el.append(n('h3',null,title));return el}
function metric(label,value){const el=section();el.classList.add('editor-metric');el.append(n('span',null,label),n('strong',null,value));return el}
const statusLabels={new:'Novo',approved:'Publicado',returned:'Devolvido'};
function controls(label,fn,cls='editor-button'){
 const b=n('button',cls,label);b.type='button';
 b.addEventListener('click',async()=>{b.disabled=true;try{await fn()}catch(e){ui.status.textContent=e.message||'Não foi possível concluir.'}finally{b.disabled=false;}});
 return b;
}
function renderDrafts(data){
 const list=section('Alterações');
 if(!data.releases.length)list.append(n('p','editor-caption','Ainda não há alterações.'));
 for(const item of data.releases){
  const row=n('article','editor-release'),name=n('div');name.append(n('strong',null,item.title),n('span','editor-tag '+item.status,statusLabels[item.status]||item.status));
  row.append(name,n('p','editor-caption',formatDate(item.created_at)+(item.note?' · '+item.note:'')));
  row.append(controls('Ver prévia',async()=>{
   const detail=await api('/admin/releases/'+item.id),p=detail.payload;
   const chooser=n('div','editor-preview'),list=n('div','editor-preview-choices');
   chooser.append(n('strong',null,'Prévia privada: escolha uma história'));
   Object.keys(p.stories).forEach(id=>list.append(controls(apiExport.storyTitle?.(id)||id,()=>{
    FonoProfile?.showStories();
    if(!apiExport.openStoryPreview?.(id,p))throw Error('Essa história não existe na versão atual.');
    ui.dialog.close();document.getElementById('account-dialog')?.close();ui.status.textContent='';
   })));
   chooser.append(list);row.querySelector('.editor-preview')?.remove();row.append(chooser);
  }));
  if(data.role==='reviewer'&&item.status==='new'){
   const note=n('textarea','editor-note');note.placeholder='Comentário para o Paulo (opcional)';note.maxLength=1200;note.setAttribute('aria-label','Comentário sobre a alteração');row.append(note);
   row.append(controls('Aprovar e publicar',async()=>{
    if(!window.confirm('Publicar “'+item.title+'” para todos?'))return;
    await api('/admin/releases/'+item.id+'/approve',{note:note.value});await refreshRelease();await openPanel();ui.status.textContent='Alteração aprovada e publicada.';
   },'editor-button editor-primary'));
   row.append(controls('Devolver',async()=>{
    await api('/admin/releases/'+item.id+'/return',{note:note.value});await openPanel();ui.status.textContent='Alteração devolvida ao autor.';
   }));
  }
  list.append(row);
 }
 if(data.role==='author'){
  const box=section('Enviar alteração'), title=n('input','editor-title'),file=n('input','editor-upload');title.placeholder='Título da alteração';title.maxLength=120;title.setAttribute('aria-label','Título da alteração');file.type='file';file.accept='.json,application/json';file.setAttribute('aria-label','Arquivo JSON da alteração');box.append(title,file,n('p','editor-caption','Envie o JSON completo da próxima versão das etapas, incluindo as histórias que devem continuar publicadas.'));
  box.append(controls('Enviar para revisão',async()=>{
   const picked=file.files?.[0];if(!picked)throw Error('Escolha o arquivo JSON da alteração.');
   if(picked.size>60000)throw Error('O arquivo deve ter até 60 KB.');
   let payload;try{payload=JSON.parse(await picked.text());}catch{throw Error('O arquivo não contém JSON válido.');}
   await api('/admin/releases',{title:title.value,payload});await openPanel();ui.status.textContent='Enviado. Só vocês dois veem essa alteração até a aprovação.';
  },'editor-button editor-primary'));
  return [box,list];
 }
 return [list];
}
function avatar(user){const b=n('span','editor-avatar',(user.name||user.email||'?').slice(0,1).toUpperCase());try{
 const url=new URL(user.image);if(url.protocol!=='https:'||!/^(?:[a-z0-9-]+\.)?googleusercontent\.com$/i.test(url.hostname))return b;
 const img=n('img');img.alt='';img.referrerPolicy='no-referrer';img.addEventListener('load',()=>b.replaceChildren(img),{once:true});img.src=url.href;
 }catch{}return b;}
function renderUsers(data){
 const heading=n('h3',null,'Usuários'), nodes=[heading], byId=new Map(data.users.map(u=>[u.id,u]));
 data.users.forEach(u=>{
  const p=streak(u.days,data.summary.today), el=section(), row=n('div','editor-person'), who=n('div','editor-person-name');
  who.append(n('strong',null,u.name||'Usuário'),n('small',null,u.email||''));row.append(avatar(u),who,n('span','editor-streak',p.current+' d'));el.append(row);
  el.append(n('p','editor-caption','Cadastro: '+formatDate(u.created_at)+' · '+(u.verified?'E-mail confirmado':'E-mail não confirmado')));
  el.append(n('p','editor-caption','Atual: '+p.current+' · Recorde: '+p.best+' · Dias registrados: '+p.total+(p.last?' · Último: '+p.last.split('-').reverse().join('/'):'')));
  if(u.invited||u.brought_by)el.append(n('p','editor-caption',(u.invited||0)+' contas trazidas'+(u.brought_by?' · Indicado por '+(byId.get(u.brought_by)?.name||'outra conta registrada'):'')+'.'));
  if(u.authored)el.append(n('p','editor-caption',u.authored+' alterações enviadas · '+(u.editorial_bytes/1024).toFixed(1)+' KB de conteúdo editorial.'));
  if(p.ordered.length){const days=n('div','editor-dates');p.ordered.slice(-30).reverse().forEach(d=>days.append(n('span','editor-tag',d.split('-').reverse().join('/'))));el.append(days);}
  nodes.push(el);
 });return nodes;
}
function svg(tag,attrs={},text){const x=document.createElementNS('http://www.w3.org/2000/svg',tag);Object.entries(attrs).forEach(([k,v])=>x.setAttribute(k,String(v)));if(text!==undefined)x.textContent=text;return x}
function renderGraph(data){
 const el=section('Conexões entre pessoas e alterações');
 const edges=data.releases.slice(0,8);const ids=[...new Set(edges.flatMap(r=>[r.author,r.reviewer]).filter(Boolean))];
 if(!edges.length){el.append(n('p','editor-caption','O grafo aparece quando houver alterações para revisar.'));return el;}
 const people=new Map(data.users.map(r=>[r.id,r])), fig=n('div','editor-graph');
 const height=Math.max(150,36*edges.length+20), map=new Map(ids.map((id,i)=>[id,Math.round((i+1)*height/(ids.length+1))]));
 const g=svg('svg',{viewBox:'0 0 420 '+height,role:'img','aria-label':'Grafo de autoria e revisão das alterações recentes'});
 g.append(svg('title',{},'Autores e revisores ligados a cada alteração'));
 edges.forEach((r,i)=>{const y=26+36*i;
  [[r.author,'#1c8057',false],[r.reviewer,'#2b69a6',true]].forEach(([id,c,dashed])=>{if(id&&map.has(id)){const y0=map.get(id);g.append(svg('path',{d:'M140 '+y0+' C191 '+y0+',185 '+y+',227 '+y,fill:'none',stroke:c,'stroke-width':1.7,...(dashed?{'stroke-dasharray':'4 3'}:{})}));}});
  g.append(svg('rect',{x:228,y:y-12,width:180,height:24,rx:7,fill:'#f3f8f4',stroke:'#a4bcb0'}));
  g.append(svg('text',{x:236,y:y+4,'font-size':10,fill:'#264037'},r.title.slice(0,29)));
 });
 for(const [id,y] of map){const u=people.get(id),s=streak(u?.days,data.summary.today),short=(u?.name||'Usuário').slice(0,16);
  g.append(svg('circle',{cx:22,cy:y,r:12,fill:'#e4f3e9',stroke:'#8cb09c'}));
  if(s.current)g.append(svg('circle',{cx:22,cy:y,r:12,fill:'none',stroke:'#168653','stroke-width':2,'stroke-dasharray':(Math.min(s.current,7)/7*75.4)+' 75.4',transform:'rotate(-90 22 '+y+')'}));
  let url;try{const c=new URL(u?.image);if(c.protocol==='https:'&&/^(?:[a-z0-9-]+\.)?googleusercontent\.com$/i.test(c.hostname))url=c.href;}catch{}
  if(url){const clip='person-'+map.size+'-'+ids.indexOf(id);const defs=svg('defs'),cp=svg('clipPath',{id:clip});cp.append(svg('circle',{cx:22,cy:y,r:10}));defs.append(cp);g.append(defs);
    g.append(svg('image',{href:url,x:12,y:y-10,width:20,height:20,'clip-path':'url(#'+clip+')',referrerpolicy:'no-referrer'}));
  }else g.append(svg('text',{x:22,y:y+4,'text-anchor':'middle','font-size':10,fill:'#264037'},short.slice(0,1).toUpperCase()));
  g.append(svg('text',{x:40,y:y-1,'font-size':10,fill:'#264037'},short));
  g.append(svg('text',{x:40,y:y+12,'font-size':9,fill:'#287d5b'},s.current+' d de sequência'));
 }
 fig.append(g);el.append(fig,n('p','editor-caption','Linha verde: autoria. Linha azul tracejada: revisão. O anel indica dias consecutivos registrados.'));
 return el;
}
function renderInvites(data){
 const el=section('Quem trouxe quem'), rows=(data.referrals||[]).slice(0,12);
 if(!rows.length){el.append(n('p','editor-caption','Ainda não há cadastros confirmados por convite.'));return el;}
 const graph=n('div','editor-graph'),height=rows.length*37+15;
 const diagram=svg('svg',{viewBox:'0 0 420 '+height,role:'img','aria-label':'Convites confirmados, da conta que convidou para a conta nova'});
 diagram.append(svg('title',{},'Da conta que indicou para a conta nova'));
 for(const [i,r] of rows.entries()){
  const y=i*37+22,a=(r.referrer_name||'Conta que convidou').slice(0,25),b=(r.referred_name||'Conta nova').slice(0,25);
  for(const [x,t] of [[10,a],[240,b]]){
   diagram.append(svg('rect',{x,y:y-12,width:170,height:25,rx:8,fill:'#edf7ef',stroke:'#aacdb8'}));
   diagram.append(svg('text',{x:x+9,y:y+4,'font-size':11,fill:'#1c5036'},t));
  }
  diagram.append(svg('path',{d:'M183 '+y+' H234 m-5 -4 l5 4 -5 4',fill:'none',stroke:'#2a8058','stroke-width':1.6}));
 }
 graph.append(diagram);el.append(graph,n('p','editor-caption','Até 12 cadastros recentes. A seta aponta da conta que indicou para a conta que chegou pelo convite.'));
 return el;
}
async function openPanel(){
 const gen=generation;
 if(!sessionState.role)return;
 if(document.getElementById('account-dialog').open)document.getElementById('account-dialog').close();
 ui.content.replaceChildren();
 if(!ui.dialog.open)ui.dialog.showModal();
 ui.status.textContent='Carregando administração…';
 try {
  const data=await api('/admin/overview');if(gen!==generation||!sessionState.role||!ui.dialog.open)return;
  const grid=n('div','editor-grid');
  grid.append(metric('Contas cadastradas',data.summary.registered),metric('Acessaram hoje',data.summary.today_count),
   metric('Vieram por convite',data.summary.invited_count||0),metric('Novidades',data.releases.filter(x=>x.status==='new').length),metric('Publicadas',data.releases.filter(x=>x.status==='approved').length));
  ui.content.replaceChildren(grid,...renderDrafts(data),renderInvites(data),renderGraph(data),...renderUsers(data));
  ui.content.append(n('p','editor-caption','O painel reúne contas cadastradas, dias de acesso, cadastros confirmados por convite e o histórico de revisão das atividades. Os acessos são registrados desde a estreia do painel, no horário de Brasília. O uso apenas off-line não entra na contagem.'));
  ui.status.textContent='';
 } catch(e){if(gen===generation){ui.content.replaceChildren();ui.status.textContent=e.message;}}
}
async function refreshRelease(){try{editorState.published=(await api('/public/release',undefined,true)).release?.payload||null;}catch{}return editorState.published;}
ui.invite.addEventListener('click',async()=>{
 const g=generation;
 if(!token)return;
 ui.invite.disabled=true;
 try{
  const {url}=await api('/invite',{});
  if(g!==generation)return;
  const input=n('input','editor-title');input.type='url';input.readOnly=true;input.value=url;input.setAttribute('aria-label','Seu link de convite');
  const feedback=n('p','editor-caption');
  ui.inviteBox.replaceChildren(input,controls('Copiar link',async()=>{
   try{await navigator.clipboard.writeText(url);feedback.textContent='Link copiado.';}
   catch{input.focus();input.select();feedback.textContent='Selecione e copie o link acima.';}
  }),feedback);
  input.focus();input.select();
 }catch(e){if(g===generation)ui.inviteBox.textContent=e.message;}finally{ui.invite.disabled=false;}
});
ui.profile.addEventListener('click',openPanel);
document.getElementById('editor-close').addEventListener('click',()=>ui.dialog.close());
const apiExport = {observeSession,clear,refreshRelease,getRelease:()=>editorState.preview||editorState.published,setPreview:p=>{editorState.preview=p;},isPreview:()=>!!editorState.preview};
void refreshRelease();
return apiExport;
})();
