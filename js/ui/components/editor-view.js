export function mountEditorView({content,status,dialog,n,metric,renderDrafts,renderInvites,renderGraph,renderUsers}){
 const cache=new Map();
 let focus=null,scroll=null;
 function reset(){cache.clear();content.replaceChildren();content.hidden=false;focus=null;scroll=null;}
 function group(key,signature,create){
  const previous=cache.get(key);
  if(previous&&previous.signature===signature&&previous.nodes.every(node=>node.parentNode===content))return previous.nodes;
  const nodes=create();cache.set(key,{signature,nodes});return nodes;
 }
 function reconcile(nodes){
  const wanted=new Set(nodes);
  for(const child of Array.from(content.children))if(!wanted.has(child))child.remove();
  nodes.forEach((node,index)=>{if(content.children[index]!==node)content.insertBefore(node,content.children[index]||null);});
 }
 return Object.freeze({
  reset,
  loading(){
   if(!dialog.open){reset();dialog.showModal();}
   focus=content.contains(document.activeElement)?document.activeElement:null;
   scroll={dialog:dialog.scrollTop,content:content.scrollTop};
   content.hidden=true;status.textContent='Carregando administração…';
  },
  render(data){
   const counts=[data.summary.registered,data.summary.today_count,data.summary.invited_count||0,data.releases.filter(x=>x.status==='new').length,data.releases.filter(x=>x.status==='approved').length];
   const grid=group('metrics',JSON.stringify(counts),()=>{const el=n('div','editor-grid');el.append(...['Contas cadastradas','Acessaram hoje','Vieram por convite','Novidades','Publicadas'].map((label,i)=>metric(label,counts[i])));return [el];});
   const drafts=group('drafts',JSON.stringify([data.role,data.releases]),()=>renderDrafts(data));
   const invites=group('invites',JSON.stringify(data),()=>[renderInvites(data)]);
   const graph=group('graph',JSON.stringify(data),()=>[renderGraph(data)]);
   const users=group('users',JSON.stringify([data.users,data.summary.today]),()=>renderUsers(data));
   const caption=group('caption','static',()=>[n('p','editor-caption','O painel reúne contas cadastradas, dias de acesso, cadastros confirmados por convite e o histórico de revisão das atividades. Os acessos são registrados desde a estreia do painel, no horário de Brasília. O uso apenas off-line não entra na contagem.')]);
   reconcile([...grid,...drafts,...invites,...graph,...users,...caption]);content.hidden=false;status.textContent='';
   if(focus?.isConnected&&!focus.disabled)focus.focus({preventScroll:true});
   if(scroll){dialog.scrollTop=scroll.dialog;content.scrollTop=scroll.content;}
   focus=null;scroll=null;
  },
  error(message){reset();status.textContent=message;}
 });
}
