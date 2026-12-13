import { State } from '../core/state.js';
export const FonoProfile = (function () {
  'use strict';
  const byId = id => document.getElementById(id);
  const root = document.documentElement, nav = byId('profile-nav'), viewport = byId('tab-viewport');
  const profileTab = byId('nav-profile');
  const order = ['stories','express','between','profile'];
  const tabs = Object.fromEntries(order.map(id => [id,byId('nav-'+id)]));
  const panes = Object.fromEntries(order.map(id => [id,byId(id==='stories'?'deck-view':id+'-view')]));
  const copy = {
    pt: {
      stories:'Compreender', express:'Expressar', between:'Entrelinhas', soon:'Em breve',
      expressIntro:'Dê forma às suas ideias. Aqui você vai descrever, recontar e explicar do seu jeito.',
      express0:'Descrever', express0desc:'O que você percebe nesta cena?',
      express1:'Recontar', express1desc:'Conte o que aconteceu do seu jeito.',
      express2:'Explicar', express2desc:'Mostre como ou por que algo aconteceu.',
      betweenIntro:'As mesmas palavras nem sempre dizem a mesma coisa. Aqui, o contexto dá a pista.',
      between0:'Duplo sentido', between0desc:'A mesma palavra pode mudar de sentido.',
      between1:'Expressões', between1desc:'O que a frase quer dizer sem ser ao pé da letra?',
      between2:'Ironia', between2desc:'O que o contexto e o tom mudam?'
    },
    en: {
      stories:'Understand', express:'Express', between:'Between the lines', soon:'Coming soon',
      expressIntro:'Give shape to your ideas. Describe, retell, and explain in your own way.',
      express0:'Describe', express0desc:'What do you notice in this scene?',
      express1:'Retell', express1desc:'Tell what happened in your own way.',
      express2:'Explain', express2desc:'Show how or why something happened.',
      betweenIntro:'The same words don’t always mean the same thing. Context gives you a clue.',
      between0:'Double meanings', between0desc:'One word can mean different things.',
      between1:'Expressions', between1desc:'What does the phrase mean beyond the literal words?',
      between2:'Irony', between2desc:'What do the context and tone change?'
    },
    it: {
      stories:'Comprendere', express:'Esprimere', between:'Tra le righe', soon:'In arrivo',
      expressIntro:'Dai forma alle tue idee: descrivi, racconta e spiega a modo tuo.',
      express0:'Descrivere', express0desc:'Che cosa noti in questa scena?',
      express1:'Raccontare', express1desc:'Racconta a modo tuo che cosa è successo.',
      express2:'Spiegare', express2desc:'Mostra come o perché è successo qualcosa.',
      betweenIntro:'Le stesse parole non hanno sempre lo stesso significato. Il contesto ti dà un indizio.',
      between0:'Doppio senso', between0desc:'La stessa parola può avere significati diversi.',
      between1:'Espressioni', between1desc:'Che cosa vuol dire la frase, al di là delle parole?',
      between2:'Ironia', between2desc:'Che cosa cambia con il contesto e il tono?'
    }
  };
  const account = byId('account-surface'), dialog = byId('account-dialog'), host = byId('profile-account-host');
  const dockHintKey = 'fonomundi.dock.seenUntil.v1';
  const navigation = State.register('navigation', {dockPending:root.classList.contains('profile-dock-boot'),section:'stories',storyOpen:false,deckError:false});
  const motionKey = 'fonomundi.reducedMotion.v1', motionMedia = window.matchMedia('(prefers-reduced-motion: reduce)');
  const words = {
    pt: {
      nav:'Navegação do FonoMundi', profile:'Perfil', preview:'FonoMundi · Prévia privada',
      progress:'Meu progresso', progressNote:'Só neste aparelho. Não salvamos suas respostas nem enviamos seu progresso.',
      completed:'Histórias em que você acertou a ideia principal', resume:'Reabrir', prefs:'Preferências', language:'Idioma',
      motion:'Reduzir movimento', system:'A preferência do aparelho já reduz as animações.', account:'Conta',
      created:'Conta criada em', verified:'E-mail confirmado', unverified:'E-mail ainda não confirmado', admin:'Administração', invite:'Meu link de convite',
      legal:'Privacidade e termos', privacy:'Política de Privacidade', terms:'Termos de Uso'
    },
    en: {
      nav:'FonoMundi navigation', profile:'Profile', preview:'FonoMundi · Private preview',
      progress:'My progress', progressNote:'Only on this device. We don’t save your answers or send your progress.',
      completed:'Stories where you found the main idea', resume:'Reopen', prefs:'Preferences', language:'Language',
      motion:'Reduce motion', system:'Your device already reduces animations.', account:'Account',
      created:'Account created on', verified:'Email verified', unverified:'Email not verified yet', admin:'Administration', invite:'My invite link',
      legal:'Privacy and terms', privacy:'Privacy Policy', terms:'Terms of Use'
    },
    it: {
      nav:'Navigazione FonoMundi', profile:'Profilo', preview:'FonoMundi · Anteprima privata',
      progress:'I miei progressi', progressNote:'Solo su questo dispositivo. Le tue risposte non vengono salvate e i progressi non vengono inviati.',
      completed:'Storie in cui hai trovato l’idea principale', resume:'Riapri', prefs:'Preferenze', language:'Lingua',
      motion:'Riduci movimento', system:'Il dispositivo riduce già le animazioni.', account:'Account',
      created:'Account creato il', verified:'E-mail verificata', unverified:'E-mail non ancora verificata', admin:'Amministrazione', invite:'Il mio link di invito',
      legal:'Privacy e condizioni', privacy:'Informativa sulla privacy', terms:'Condizioni d’uso'
    }
  };
  const session = State.register('session', {user:null,role:null});
  const profile = State.register('profile', {firstActivation:true});
  let callbacks = {}, avatarKey = null;
  let moving = null, queued = null;
  const progressState = State.register('progress', {records:Object.create(null)});
  function read(key) { try { return localStorage.getItem(key); } catch (_) { return null; } }
  function write(key,value) { try { localStorage.setItem(key,value); } catch (_) {} }
  function enabled() { return !!session.user && (session.role === 'author' || session.role === 'reviewer'); }
  const preferences = State.register('preferences', {lang:root.lang || 'en', reducedMotion:read(motionKey)==='1', systemReducedMotion:motionMedia.matches});
  function reduced() { return preferences.reducedMotion; }
  function profileStories() {
    const catalog = State.get('stories')?.catalog;
    return catalog ? catalog.stories.map(s=>({id:s.id,title:s.title[preferences.lang] || s.title[catalog.defaultLanguage]})) : [];
  }
  function progressKey() { return 'fonomundi.deviceProgress.v1.' + session.user.id; }
  function progress() {
    const key = progressKey();
    if (Object.hasOwn(progressState.records,key)) return progressState.records[key];
    let state;
    try { state = JSON.parse(read(key) || '{}'); } catch (_) {}
    const clean = { solved:Array.isArray(state?.solved) ? state.solved.filter(x => typeof x === 'string').slice(0,100) : [], last:typeof state?.last === 'string' ? state.last : null };
    progressState.records[key]=clean;
    return clean;
  }
  function record(id, solved) {
    if (!enabled() || !profileStories().some(s=>s.id===id)) return;
    const state = progress(); state.last = id;
    if (solved && !state.solved.includes(id)) state.solved.push(id);
    write(progressKey(),JSON.stringify(state));
  }
  function fillAvatar(el) {
    const name = session.user.name || session.user.email || '?';
    const fallback = document.createElement('span');
    fallback.textContent = Array.from(name.trim())[0]?.toLocaleUpperCase() || '?';
    el.replaceChildren(fallback);
    if (!session.user.image) return;
    try {
      const url = new URL(session.user.image);
      if (url.protocol !== 'https:') return;
      const img = new Image();
      img.alt = ''; img.referrerPolicy = 'no-referrer';
      img.onload = () => { if (el.contains(fallback)) el.replaceChildren(img); };
      img.src = url.href;
    } catch (_) {}
  }
  function text(id, value) { byId(id).textContent = value; }
  function render() {
    const lang = preferences.lang, l = words[lang] || words.en;
    nav.setAttribute('aria-label',l.nav);
    const c = copy[lang] || copy.en;
    for (const id of order) tabs[id].querySelector('.nav-text').textContent = id==='profile'?l.profile:c[id];
    viewport.querySelectorAll('[data-tab-copy]').forEach(el => { el.textContent = c[el.dataset.tabCopy]; });
    for (const [id,key] of [
      ['eyebrow','preview'],['title','profile'],['progress-title','progress'],
      ['progress-note','progressNote'],['progress-caption','completed'],
      ['prefs-title','prefs'],['lang-label','language'],['motion-label','motion'],
      ['account-title','account'],['created-label','created'],
      ['legal-title','legal'],['privacy','privacy'],['terms','terms']
    ]) text('profile-'+id,l[key]);
    byId('profile-language').value = words[lang] ? lang : 'en';
    const motion = byId('profile-motion');
    motion.checked = reduced() || preferences.systemReducedMotion;
    motion.disabled = preferences.systemReducedMotion;
    text('profile-motion-note',preferences.systemReducedMotion ? l.system : '');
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
    text('profile-name',session.user.name || session.user.email || l.account);
    text('profile-email',session.user.name ? session.user.email || '' : '');
    text('profile-verified',session.user.emailVerified === true ? '✓ ' + l.verified : l.unverified);
    const date = session.user.createdAt ? new Date(session.user.createdAt) : null;
    const validDate = date && Number.isFinite(date.getTime());
    byId('profile-created-row').hidden = !validDate;
    if (validDate) {
      const time = byId('profile-created');
      time.dateTime = date.toISOString();
      time.textContent = new Intl.DateTimeFormat(lang==='pt'?'pt-BR':lang,{dateStyle:'medium'}).format(date);
    }
    const nextAvatarKey = JSON.stringify([session.user.id,session.user.name,session.user.email,session.user.image]);
    if (avatarKey !== nextAvatarKey) {
      avatarKey = nextAvatarKey;
      fillAvatar(byId('profile-avatar')); fillAvatar(profileTab.querySelector('.nav-icon'));
    }
    const state = progress();
    const n = profileStories().filter(s=>state.solved.includes(s.id)).length;
    text('profile-progress-count',n+' / '+profileStories().length);
    const bar = byId('profile-progress-bar');
    bar.max = profileStories().length || 1; bar.value = n;
    const last = profileStories().find(s=>s.id===state.last), resume = byId('profile-resume');
    resume.hidden = !last;
    resume.textContent = last ? l.resume+': '+last.title : '';
  }
  const defaultIcon = profileTab.querySelector('svg').cloneNode(true);
  function layout() {
    const active = enabled(), onTabs = active && !navigation.storyOpen;
    root.classList.toggle('profile-preview-shell',active);
    const pending = navigation.dockPending && !active && !navigation.storyOpen;
    nav.hidden = !(onTabs || pending);
    nav.inert = !onTabs;
    nav.toggleAttribute('aria-busy',pending);
    nav.style.setProperty('--dock-index',String(order.indexOf(navigation.section)));
    for (const id of order) {
      const selected = onTabs && id===navigation.section;
      const exit = onTabs && moving?.from===id;
      if (selected) tabs[id].setAttribute('aria-current','page'); else tabs[id].removeAttribute('aria-current');
      // Deck hidden state is owned by the story engine; the tab host never overwrites it.
      if (id !== 'stories') panes[id].hidden = !selected && !exit;
      panes[id].toggleAttribute('data-pane-hidden',onTabs && !selected && !exit);
      panes[id].toggleAttribute('data-pane-out',!!exit);
      panes[id].inert = !!exit || (onTabs && !selected);
    }
    byId('load-error').hidden = !navigation.deckError || (onTabs && navigation.section!=='stories');
    if (active && account.parentNode !== host) {
      if (dialog.open) dialog.close();
      const status = byId('account-status');
      if (status.textContent === (session.user.email || session.user.name)) status.textContent = '';
      host.append(account);
    }
    if (!active && account.parentNode !== dialog) dialog.append(account);
  }
  function paint() { layout(); render(); }
  function cancelMovement() {
    const prev = moving;
    moving = queued = null;
    prev?.animations.forEach(a=>a.cancel());
  }
  function focusPane(id) {
    const dest = id==='stories' ? panes.stories : byId(id+'-title');
    dest?.focus({preventScroll:true});
  }
  function select(next, focus) {
    if (!order.includes(next) || (next!=='stories' && (!enabled() || navigation.storyOpen))) return;
    if (focus===false) {
      cancelMovement(); navigation.section=next; paint();
      return;
    }
    if (moving) { queued=next; return; }
    if (next===navigation.section) return;
    const from=navigation.section, offset=window.scrollY, width=viewport.clientWidth;
    const dir = Math.sign(order.indexOf(next)-order.indexOf(from));
    const animate = enabled() && !navigation.storyOpen && width && !reduced() && !preferences.systemReducedMotion &&
      typeof viewport.animate==='function' && !panes[from].hidden && !(next==='stories' && navigation.deckError);
    navigation.section=next;
    if (animate) moving={from,animations:[]};
    paint();
    window.scrollTo(0,0);
    if (!animate) { focusPane(next); return; }
    const transition=moving, options={duration:300,easing:'cubic-bezier(.22,.74,.24,1)',fill:'both'};
    const translate=(x,y)=>'translate3d('+x+'px,'+y+'px,0)';
    transition.animations=[
      panes[from].animate([{transform:translate(0,-offset)},{transform:translate(-dir*width,-offset)}],options),
      panes[next].animate([{transform:translate(dir*width,0)},{transform:translate(0,0)}],options)
    ];
    Promise.allSettled(transition.animations.map(a=>a.finished)).then(()=>{
      if (moving!==transition) return;
      const nextQueued=queued;
      cancelMovement(); layout();
      if (nextQueued && nextQueued!==navigation.section) select(nextQueued);
      else focusPane(navigation.section);
    });
  }
  for (const id of order) tabs[id].addEventListener('click',()=>select(id));
  byId('profile-language').addEventListener('change',e=>callbacks.language?.(e.target.value));
  byId('profile-motion').addEventListener('change',e=>{preferences.reducedMotion=e.target.checked;write(motionKey,e.target.checked?'1':'0');callbacks.motion?.();});
  byId('profile-resume').addEventListener('click',()=>{
    if (!enabled() || !progress().last) return;
    const id = progress().last;
    select('stories',false); callbacks.resume?.(id);
    byId('back').focus({preventScroll:true});
  });
  const subscriptions = State.scope();
  subscriptions.subscribe('preferences','lang',()=>queueMicrotask(render));
  subscriptions.subscribe('stories','catalog',()=>queueMicrotask(render));
  const onSystemMotionChange = ()=>{preferences.systemReducedMotion=motionMedia.matches;render();callbacks.motion?.();};
  if (motionMedia.addEventListener) motionMedia.addEventListener('change',onSystemMotionChange);
  else motionMedia.addListener?.(onSystemMotionChange);
  const apiExport = {
    enabled, outsideDeck:()=>enabled()&&navigation.section!=='stories', showProfile:()=>select('profile'), showStories:focus=>select('stories',focus),
    setRole(next, keepPending=false) {
      session.role=next;
      if (!keepPending) {
        navigation.dockPending=false;
        root.classList.remove('profile-dock-boot');
        if (enabled()) write(dockHintKey,String(Date.now()+24*60*60*1000));
        else { try { localStorage.removeItem(dockHintKey); } catch (_) {} }
      }
      if (!enabled()) {cancelMovement(); navigation.section='stories';}
      paint(); callbacks.motion?.();
      if (enabled() && profile.firstActivation) {
        profile.firstActivation=false;
        if (new URL(location.href).searchParams.get('perfil')==='previa') select('profile',false);
      }
    },
    refreshSessionView() { paint(); },
    setUser(next) {
      if (session.user && next?.id!==session.user.id) { cancelMovement(); session.role=null; navigation.section='stories'; }
      session.user=next; paint();
    },
    setStoryOpen(open) { navigation.storyOpen=open; if(open) {cancelMovement(); navigation.section='stories';} paint(); },
    setDeckError() { navigation.deckError=true; paint(); },
    connect(next) { callbacks=next; },
    reducesMotion:()=>enabled() && reduced(),
    remember:id=>record(id,false), markSolved:id=>record(id,true)
  };
  paint();
return apiExport;
})();
