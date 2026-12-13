export function mountEditorView({content,status,dialog,n,metric,renderDrafts,renderInvites,renderGraph,renderUsers}){
 return Object.freeze({
  loading(){content.replaceChildren();if(!dialog.open)dialog.showModal();status.textContent='Carregando administração…';},
  render(data){
  const grid=n('div','editor-grid');
  grid.append(metric('Contas cadastradas',data.summary.registered),metric('Acessaram hoje',data.summary.today_count),
   metric('Vieram por convite',data.summary.invited_count||0),metric('Novidades',data.releases.filter(x=>x.status==='new').length),metric('Publicadas',data.releases.filter(x=>x.status==='approved').length));
  content.replaceChildren(grid,...renderDrafts(data),renderInvites(data),renderGraph(data),...renderUsers(data));
  content.append(n('p','editor-caption','O painel reúne contas cadastradas, dias de acesso, cadastros confirmados por convite e o histórico de revisão das atividades. Os acessos são registrados desde a estreia do painel, no horário de Brasília. O uso apenas off-line não entra na contagem.'));

   status.textContent='';
  },
  error(message){content.replaceChildren();status.textContent=message;}
 });
}
