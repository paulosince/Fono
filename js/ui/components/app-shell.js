// Existing shell nodes are retained; this module owns their spatial projection.
export function mountAppShell({root,panes,tabBar,account,dialog,host,byId,order}){
 return Object.freeze({layout({active,storyOpen,dockPending,section,deckError,exitFrom,user}){
    const onTabs = active && !storyOpen;
    panes.stories.hidden = storyOpen || deckError;
    byId('story-view').hidden = !storyOpen;
    root.classList.toggle('story-open',storyOpen);
    root.classList.toggle('profile-preview-shell',active);
    const pending = dockPending && !active && !storyOpen;
    byId('public-legal-links').hidden = active || dockPending;
    tabBar.update({onTabs,pending,section:section});
    for (const id of order) {
      const selected = onTabs && id===section;
      const exit = onTabs && exitFrom===id;
      // Deck visibility follows story/error state; tab visibility uses existing pane attributes.
      if (id !== 'stories') panes[id].hidden = !selected && !exit;
      panes[id].toggleAttribute('data-pane-hidden',onTabs && !selected && !exit);
      panes[id].toggleAttribute('data-pane-out',!!exit);
      panes[id].inert = !!exit || (onTabs && !selected);
    }
    byId('load-error').hidden = !deckError || (onTabs && section!=='stories');
    if (active && account.parentNode !== host) {
      if (dialog.open) dialog.close();
      const status = byId('account-status');
      if (status.textContent === (user.email || user.name)) status.textContent = '';
      host.append(account);
    }
    if (!active && account.parentNode !== dialog) dialog.append(account);

 }});
}
