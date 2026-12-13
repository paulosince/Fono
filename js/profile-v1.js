(function () {
  'use strict';
  const byId = id => document.getElementById(id);
  const root = document.documentElement, nav = byId('profile-nav'), page = byId('profile-view');
  const storiesTab = byId('nav-stories'), profileTab = byId('nav-profile');
  const account = byId('account-surface'), dialog = byId('account-dialog'), host = byId('profile-account-host');
  const motionKey = 'fonomundi.reducedMotion.v1', motionMedia = window.matchMedia('(prefers-reduced-motion: reduce)');
  const words = {
    pt: {
      nav:'Navegação do FonoMundi', stories:'Histórias', profile:'Perfil', preview:'FonoMundi · Prévia privada',
      progress:'Meu progresso', progressNote:'Só neste aparelho. Não salvamos suas respostas nem enviamos seu progresso.',
      completed:'Histórias em que você acertou a ideia principal', resume:'Reabrir', prefs:'Preferências', language:'Idioma',
      motion:'Reduzir movimento', system:'A preferência do aparelho já reduz as animações.', account:'Conta',
      created:'Conta criada em', verified:'E-mail confirmado', unverified:'E-mail ainda não confirmado', admin:'Administração', invite:'Meu link de convite'
    },
    en: {
      nav:'FonoMundi navigation', stories:'Stories', profile:'Profile', preview:'FonoMundi · Private preview',
      progress:'My progress', progressNote:'Only on this device. We don’t save your answers or send your progress.',
      completed:'Stories where you found the main idea', resume:'Reopen', prefs:'Preferences', language:'Language',
      motion:'Reduce motion', system:'Your device already reduces animations.', account:'Account',
      created:'Account created on', verified:'Email verified', unverified:'Email not verified yet', admin:'Administration', invite:'My invite link'
    },
    it: {
      nav:'Navigazione FonoMundi', stories:'Storie', profile:'Profilo', preview:'FonoMundi · Anteprima privata',
      progress:'I miei progressi', progressNote:'Solo su questo dispositivo. Le tue risposte non vengono salvate e i progressi non vengono inviati.',
      completed:'Storie in cui hai trovato l’idea principale', resume:'Riapri', prefs:'Preferenze', language:'Lingua',
      motion:'Riduci movimento', system:'Il dispositivo riduce già le animazioni.', account:'Account',
      created:'Account creato il', verified:'E-mail verificata', unverified:'E-mail non ancora verificata', admin:'Amministrazione', invite:'Il mio link di invito'
    }
  };
  let role = null, user = null, section = 'stories', storyOpen = false, deckError = false;
  let stories = [], callbacks = {}, avatarKey = null, firstActivation = true;
  const sessionProgress = new Map();
  function read(key) { try { return localStorage.getItem(key); } catch (_) { return null; } }
  function write(key,value) { try { localStorage.setItem(key,value); } catch (_) {} }
  function enabled() { return !!user && (role === 'author' || role === 'reviewer'); }
  function reduced() { return read(motionKey) === '1'; }
  function progressKey() { return 'fonomundi.deviceProgress.v1.' + user.id; }
  function progress() {
    const key = progressKey();
    if (sessionProgress.has(key)) return sessionProgress.get(key);
    let state;
    try { state = JSON.parse(read(key) || '{}'); } catch (_) {}
    const clean = { solved:Array.isArray(state?.solved) ? state.solved.filter(x => typeof x === 'string').slice(0,100) : [], last:typeof state?.last === 'string' ? state.last : null };
    sessionProgress.set(key,clean);
    return clean;
  }
  function record(id, solved) {
    if (!enabled() || !stories.some(s=>s.id===id)) return;
    const state = progress(); state.last = id;
    if (solved && !state.solved.includes(id)) state.solved.push(id);
    write(progressKey(),JSON.stringify(state));
  }
  function fillAvatar(el) {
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
  function text(id, value) { byId(id).textContent = value; }
  function render() {
    const lang = root.lang, l = words[lang] || words.en;
    nav.setAttribute('aria-label',l.nav);
    storiesTab.querySelector('span').textContent = l.stories;
    profileTab.querySelector('.nav-text').textContent = l.profile;
    for (const [id,key] of [
      ['eyebrow','preview'],['title','profile'],['progress-title','progress'],
      ['progress-note','progressNote'],['progress-caption','completed'],
      ['prefs-title','prefs'],['lang-label','language'],['motion-label','motion'],
      ['account-title','account'],['created-label','created']
    ]) text('profile-'+id,l[key]);
    byId('profile-language').value = words[lang] ? lang : 'en';
    const motion = byId('profile-motion');
    motion.checked = reduced() || motionMedia.matches;
    motion.disabled = motionMedia.matches;
    text('profile-motion-note',motionMedia.matches ? l.system : '');
    if (!enabled()) {
      text('profile-name',''); text('profile-email',''); text('profile-created',''); text('profile-verified','');
      byId('profile-created').removeAttribute('datetime');
      byId('profile-avatar').replaceChildren();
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
      fillAvatar(byId('profile-avatar')); fillAvatar(profileTab.querySelector('.nav-icon'));
    }
    const state = progress();
    const n = stories.filter(s=>state.solved.includes(s.id)).length;
    text('profile-progress-count',n+' / '+stories.length);
    const bar = byId('profile-progress-bar');
    bar.max = stories.length || 1; bar.value = n;
    const last = stories.find(s=>s.id===state.last), resume = byId('profile-resume');
    resume.hidden = !last;
    resume.textContent = last ? l.resume+': '+last.title : '';
  }
  const defaultIcon = profileTab.querySelector('svg').cloneNode(true);
  function paint() {
    const active = enabled(), onProfile = active && section === 'profile' && !storyOpen;
    root.classList.toggle('profile-preview-shell',active);
    root.classList.toggle('profile-page-active',onProfile);
    nav.hidden = !active || storyOpen;
    page.hidden = !onProfile;
    storiesTab.toggleAttribute('aria-current',!onProfile);
    if (!onProfile) storiesTab.setAttribute('aria-current','page');
    profileTab.toggleAttribute('aria-current',onProfile);
    if (onProfile) profileTab.setAttribute('aria-current','page');
    byId('load-error').hidden = !deckError || onProfile;
    if (active && account.parentNode !== host) { if (dialog.open) dialog.close(); host.append(account); }
    if (!active && account.parentNode !== dialog) dialog.append(account);
    render();
  }
  function select(next, focus) {
    if (next === 'profile' && (!enabled() || storyOpen)) return;
    if (section === next) return;
    section = next;
    paint();
    if (focus !== false) {
      window.scrollTo(0,0);
      if (section==='profile') byId('profile-title').focus({preventScroll:true});
    }
  }
  storiesTab.addEventListener('click', () => select('stories'));
  profileTab.addEventListener('click', () => select('profile'));
  byId('profile-language').addEventListener('change',e=>callbacks.language?.(e.target.value));
  byId('profile-motion').addEventListener('change',e=>{write(motionKey,e.target.checked?'1':'0');callbacks.motion?.();});
  byId('profile-resume').addEventListener('click',()=>{
    if (!enabled() || !progress().last) return;
    const id = progress().last;
    select('stories',false); callbacks.resume?.(id);
    byId('back').focus({preventScroll:true});
  });
  new MutationObserver(render).observe(root,{attributes:true,attributeFilter:['lang']});
  motionMedia.addEventListener?.('change',render);
  window.FonoProfile = {
    enabled, inProfile:()=>enabled()&&section==='profile', showProfile:()=>select('profile'), showStories:focus=>select('stories',focus),
    setRole(next) {
      role=next;
      if (!enabled()) section='stories';
      paint(); callbacks.motion?.();
      if (enabled() && firstActivation) {
        firstActivation=false;
        if (new URL(location.href).searchParams.get('perfil')==='previa') select('profile',false);
      }
    },
    setUser(next) {
      if (user && next?.id!==user.id) { role=null; section='stories'; }
      user=next; paint();
    },
    setStories(next) { stories=next; render(); },
    setStoryOpen(open) { storyOpen=open; if(open) section='stories'; paint(); },
    setDeckError() { deckError=true; paint(); },
    connect(next) { callbacks=next; },
    reducesMotion:()=>enabled() && reduced(),
    remember:id=>record(id,false), markSolved:id=>record(id,true)
  };
  paint();
})();
