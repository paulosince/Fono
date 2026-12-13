export function mountProfileView({byId,viewport,tabBar,profileTab}) {
  let avatarKey=null;
  const copyNodes=viewport.querySelectorAll('[data-tab-copy]');
  function fillAvatar(el,user) {
    const name = user.name || user.email || '?';
    const fallback = document.createElement('span');
    fallback.textContent = Array.from(name.trim())[0]?.toLocaleUpperCase() || '?';
    el.replaceChildren(fallback);
    if (!user.image) return;
    try {
      const url = new URL(user.image);
      if (url.protocol !== 'https:') return;
      const img = new Image();
      img.alt = ''; img.referrerPolicy = 'no-referrer';
      img.onload = () => { if (el.contains(fallback)) el.replaceChildren(img); };
      img.src = url.href;
    } catch (_) {}
  }
  function text(id,value){const el=byId(id);if(el.textContent!==String(value))el.textContent=value;}
  function render({lang,l,c,active,user,reduced,systemReducedMotion,stories,state}) {
    tabBar.updateLabels(l.nav,{...c,profile:l.profile});
    copyNodes.forEach(el => { if(el.textContent!==c[el.dataset.tabCopy])el.textContent = c[el.dataset.tabCopy]; });
    for (const [id,key] of [
      ['eyebrow','preview'],['title','profile'],['progress-title','progress'],
      ['progress-note','progressNote'],['progress-caption','completed'],
      ['prefs-title','prefs'],['lang-label','language'],['motion-label','motion'],
      ['account-title','account'],['created-label','created'],
      ['legal-title','legal'],['privacy','privacy'],['terms','terms']
    ]) text('profile-'+id,l[key]);
    byId('profile-language').value = lang;
    const motion = byId('profile-motion');
    motion.checked = reduced || systemReducedMotion;
    motion.disabled = systemReducedMotion;
    text('profile-motion-note',systemReducedMotion ? l.system : '');
    if (!active) {
      text('profile-name',''); text('profile-email',''); text('profile-created',''); text('profile-verified','');
      byId('profile-created').removeAttribute('datetime');
      if(avatarKey!==null)byId('profile-avatar').replaceChildren();
      if (avatarKey !== null) profileTab.querySelector('.nav-icon').replaceChildren(defaultIcon.cloneNode(true));
      avatarKey = null;
      return;
    }
    text('editor-profile',l.admin);
    text('editor-invite',l.invite);
    text('profile-name',user.name || user.email || l.account);
    text('profile-email',user.name ? user.email || '' : '');
    text('profile-verified',user.emailVerified === true ? '✓ ' + l.verified : l.unverified);
    const date = user.createdAt ? new Date(user.createdAt) : null;
    const validDate = date && Number.isFinite(date.getTime());
    byId('profile-created-row').hidden = !validDate;
    if (validDate) {
      const time = byId('profile-created');
      time.dateTime = date.toISOString();
      time.textContent = new Intl.DateTimeFormat(lang==='pt'?'pt-BR':lang,{dateStyle:'medium'}).format(date);
    }
    const nextAvatarKey = JSON.stringify([user.id,user.name,user.email,user.image]);
    if (avatarKey !== nextAvatarKey) {
      avatarKey = nextAvatarKey;
      fillAvatar(byId('profile-avatar'),user); fillAvatar(profileTab.querySelector('.nav-icon'),user);
    }
    const n = stories.filter(s=>state.solved.includes(s.id)).length;
    text('profile-progress-count',n+' / '+stories.length);
    const bar = byId('profile-progress-bar');
    bar.max = stories.length || 1; bar.value = n;
    const last = stories.find(s=>s.id===state.last), resume = byId('profile-resume');
    resume.hidden = !last;
    resume.textContent = last ? l.resume+': '+last.title : '';
  }
  const defaultIcon = profileTab.querySelector('svg').cloneNode(true);
  return Object.freeze({render});
}
