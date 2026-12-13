import { FonoStages } from './story-stages.js?v=38';
import { FonoEditor } from './editor.js?v=38';
import { FonoProfile } from './profile.js?v=38';
import { State } from '../core/state.js';
(function () {
  'use strict';

  var CONFETTI_COLORS = ['#149E49', '#087A39', '#BA8F2E', '#D4643E', '#F6EDD6'];

  // Simple stroke icons, so feedback never relies on color alone.
  var ICONS = {
    check: ['M5 12.5l4.5 4.5L19 7.5'],
    cross: ['M7 7l10 10', 'M17 7L7 17'],
    retry: ['M19.5 12a7.5 7.5 0 1 1-2.2-5.3', 'M19.5 4.5v4.5H15']
  };
  var CONFETTI_COUNT = 90;
  var TAP_SLOP = 8;          // px of movement still treated as a tap
  var SWIPE_MIN = 60;        // px, or 22% of the card width, whichever is larger
  var FLY_MS = 300;          // keep in sync with .deck-card.flying in the CSS


  const preferences = State.get('preferences');
  var state = State.register('stories', {
    catalog: null,
    order: [],        // story indexes; order[0] is the top of the deck
    busy: false,      // a card is flying out
    story: null,      // current story object
    optionOrder: [],  // shuffled option ids for the current story
    wrong: [],        // option ids already answered wrong
    solved: false
  });

  var el = {
    root: document.documentElement,
    back: document.getElementById('back'),
    langs: document.getElementById('langs'),
    deckView: document.getElementById('deck-view'),
    deck: document.getElementById('deck'),
    pagination: document.getElementById('deck-pagination'),
    storyView: document.getElementById('story-view'),
    image: document.getElementById('story-image'),
    text: document.getElementById('story-text'),
    title: document.getElementById('story-title'),
    options: document.getElementById('options'),
    feedback: document.getElementById('feedback'),
    confetti: document.getElementById('confetti'),
    loadError: document.getElementById('load-error')
  };

  var cards = []; // deck card elements, indexed like state.catalog.stories
  var dots = [];
  var storyTransition = null;
  var historyClosing = false;
  var STORY_FLIP_MS = 760;

  // ---------- Helpers ----------

  function t(key) {
    return (state.catalog.ui[preferences.lang] && state.catalog.ui[preferences.lang][key]) || state.catalog.ui[state.catalog.defaultLanguage][key] || '';
  }

  function tr(field) {
    return field[preferences.lang] || field[state.catalog.defaultLanguage];
  }

  function shuffle(list) {
    var a = list.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = a[i]; a[i] = a[j]; a[j] = tmp;
    }
    return a;
  }

  function findOption(id) {
    for (var i = 0; i < state.story.options.length; i++) {
      if (state.story.options[i].id === id) return state.story.options[i];
    }
    return null;
  }

  function icon(name) {
    var ns = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('class', 'icon');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '2.6');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    ICONS[name].forEach(function (d) {
      var path = document.createElementNS(ns, 'path');
      path.setAttribute('d', d);
      svg.appendChild(path);
    });
    return svg;
  }

  function setLetterIcon(btn, name) {
    var letter = btn.querySelector('.option-letter');
    letter.textContent = '';
    letter.appendChild(icon(name));
  }

  function mainImage(story) {
    return (story.images && story.images[0]) || null;
  }

  // ---------- UI chrome ----------

  function renderUi() {
    el.root.lang = preferences.lang;
    var nodes = document.querySelectorAll('[data-ui]');
    for (var i = 0; i < nodes.length; i++) {
      nodes[i].textContent = t(nodes[i].getAttribute('data-ui'));
    }
    el.langs.setAttribute('aria-label', ({ en: 'Language', pt: 'Idioma', it: 'Lingua' })[preferences.lang] || 'Language');
    el.back.setAttribute('aria-label', t('back'));
    el.pagination.setAttribute('aria-label', ({ en: 'Story navigation', pt: 'Navegação entre histórias', it: 'Navigazione tra le storie' })[preferences.lang] || 'Story navigation');
    document.title = 'FonoMundi — ' + t('chooseStory');

    var active = state.catalog.languages.find(function (lang) { return lang.code === preferences.lang; });
    var trigger = el.langs.querySelector('.lang-trigger');
    if (trigger && active) { trigger.querySelector('.flag-front').src = active.flag; trigger.setAttribute('aria-label', active.label + ' — ' + el.langs.getAttribute('aria-label')); }
    var buttons = el.langs.querySelectorAll('.lang');
    for (var j = 0; j < buttons.length; j++) {
      buttons[j].setAttribute('aria-pressed', String(buttons[j].dataset.lang === preferences.lang));
    }
  }

  function renderLangButtons() {
    var trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'lang-trigger';
    trigger.setAttribute('aria-expanded', 'false');
    trigger.setAttribute('aria-controls', 'language-options');
    trigger.innerHTML = '<span class="flag-stack" aria-hidden="true"><img class="flag-rear" src="assets/flags/it.svg" alt=""><img class="flag-middle" src="assets/flags/gb.svg" alt=""><img class="flag-front" alt=""></span><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
    var menu = document.createElement('div');
    menu.id = 'language-options';
    menu.className = 'language-options';
    menu.hidden = true;
    function toggle(open) { menu.hidden = !open; trigger.setAttribute('aria-expanded', String(open)); }
    trigger.addEventListener('click', function () { toggle(menu.hidden); });
    document.addEventListener('click', function (e) { if (!el.langs.contains(e.target)) toggle(false); });
    el.langs.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !menu.hidden) { toggle(false); trigger.focus(); e.stopPropagation(); } });
    el.langs.appendChild(trigger);
    el.langs.appendChild(menu);
    state.catalog.languages.forEach(function (lang) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'lang';
      btn.dataset.lang = lang.code;
      btn.title = lang.label;
      btn.setAttribute('aria-label', lang.label);
      var img = document.createElement('img');
      img.src = lang.flag;
      img.alt = '';
      btn.appendChild(img);
      btn.addEventListener('click', function () { setLang(lang.code); toggle(false); trigger.focus(); });
      menu.appendChild(btn);
    });
  }

  // ---------- Deck ----------

  function buildDeck() {
    el.deck.textContent = '';
    cards = state.catalog.stories.map(function (story, index) {
      var card = document.createElement('div');
      card.className = 'card card-back deck-card';
      card.setAttribute('role', 'button');

      var inner = document.createElement('div');
      inner.className = 'card-inner';
      var image = mainImage(story);
      if (image) {
        var img = document.createElement('img');
        img.src = image.src;
        img.draggable = false;
        inner.appendChild(img);
      }
      var caption = document.createElement('div');
      caption.className = 'card-caption';
      var title = document.createElement('span');
      title.textContent = tr(story.title);
      caption.appendChild(title);
      inner.appendChild(caption);
      card.appendChild(inner);

      bindDrag(card, index);
      card.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openStory(index);
        }
      });
      el.deck.appendChild(card);
      return card;
    });
    state.order = state.catalog.stories.map(function (_, i) { return i; });
    buildPagination();
    updateDeckLabels();
    layoutDeck();
  }

  function buildPagination() {
    el.pagination.textContent = '';
    dots = state.catalog.stories.map(function (_, index) {
      var dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'deck-dot';
      dot.addEventListener('click', function () {
        var direction = index > state.order[0] ? -1 : 1;
        navigateTo(index, direction);
      });
      el.pagination.appendChild(dot);
      return dot;
    });
  }

  function updatePagination() {
    dots.forEach(function (dot, index) {
      if (index === state.order[0]) dot.setAttribute('aria-current', 'true');
      else dot.removeAttribute('aria-current');
    });
  }

  function updateDeckLabels() {
    cards.forEach(function (card, index) {
      var story = state.catalog.stories[index];
      card.setAttribute('aria-label', tr(story.title));
      card.querySelector('.card-caption span').textContent = tr(story.title);
      var img = card.querySelector('img');
      var image = mainImage(story);
      if (img && image) img.alt = image.alt ? tr(image.alt) : '';
      if (dots[index]) dots[index].setAttribute('aria-label', (index + 1) + '/' + cards.length + ' — ' + tr(story.title));
    });
  }

  function layoutDeck() {
    state.order.forEach(function (storyIndex, pos) {
      var card = cards[storyIndex];
      card.dataset.pos = pos < 3 ? String(pos) : 'rest';
      card.tabIndex = pos === 0 ? 0 : -1;
      card.setAttribute('aria-hidden', pos === 0 ? 'false' : 'true');
    });
    updatePagination();
  }

  // Navigate in the circular deck; swiping left advances, right goes back.
  function navigateTo(targetIndex, direction) {
    if (state.busy || targetIndex === state.order[0]) return;
    var offset = state.order.indexOf(targetIndex);
    if (offset < 0) return;
    var card = cards[state.order[0]];

    function finish() {
      card.classList.remove('flying', 'dragging');
      card.style.transform = '';
      state.order = state.order.slice(offset).concat(state.order.slice(0, offset));
      layoutDeck();
      state.busy = false;
    }

    if (!preferences.animations) {
      finish();
      return;
    }

    state.busy = true;
    card.classList.remove('dragging');
    card.classList.add('flying');
    card.style.transform = 'translateX(' + (direction * 130) + '%) rotate(' + (direction * 18) + 'deg)';
    setTimeout(finish, FLY_MS + 20);
  }

  function goNext() {
    if (state.order.length > 1) navigateTo(state.order[1], -1);
  }

  function goPrevious() {
    if (state.order.length > 1) navigateTo(state.order[state.order.length - 1], 1);
  }

  function bindDrag(card, index) {
    var startX = 0, startY = 0, dx = 0, pointerId = null, moved = false;

    card.addEventListener('pointerdown', function (e) {
      if (card.dataset.pos !== '0' || state.busy || pointerId !== null) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      pointerId = e.pointerId;
      startX = e.clientX;
      startY = e.clientY;
      dx = 0;
      moved = false;
      card.setPointerCapture(pointerId);
    });

    card.addEventListener('pointermove', function (e) {
      if (e.pointerId !== pointerId) return;
      dx = e.clientX - startX;
      if (!moved && Math.abs(dx) > TAP_SLOP && Math.abs(dx) > Math.abs(e.clientY - startY)) {
        moved = true;
        card.classList.add('dragging');
      }
      if (moved) {
        card.style.transform = 'translateX(' + dx + 'px) rotate(' + (dx / 20) + 'deg)';
      }
    });

    function release(e, cancelled) {
      if (e.pointerId !== pointerId) return;
      pointerId = null;
      if (!moved) {
        if (!cancelled) openStory(index);
        return;
      }
      var threshold = Math.max(SWIPE_MIN, card.offsetWidth * 0.22);
      if (!cancelled && Math.abs(dx) >= threshold) {
        if (dx < 0) goNext();
        else goPrevious();
      } else {
        card.classList.remove('dragging');
        card.style.transform = '';
      }
    }

    card.addEventListener('pointerup', function (e) { release(e, false); });
    card.addEventListener('pointercancel', function (e) { release(e, true); });
  }

  // ---------- Story ----------

  function renderStory() {
    var story = state.story;
    var image = mainImage(story);
    el.image.hidden = !image;
    if (image) {
      el.image.src = image.src;
      el.image.alt = image.alt ? tr(image.alt) : '';
    }
    el.text.textContent = tr(story.text).join(' ');
    el.title.textContent = tr(story.title);
    renderOptions();
    renderFeedback();
    document.getElementById('story-preview-label').hidden = !FonoEditor?.isPreview();
    FonoStages?.mount(story, FonoEditor?.getRelease(), state.solved);
  }

  function renderOptions() {
    el.options.textContent = '';
    state.optionOrder.forEach(function (id, index) {
      var option = findOption(id);
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'option';
      btn.dataset.id = id;

      var letter = document.createElement('span');
      letter.className = 'option-letter';
      letter.setAttribute('aria-hidden', 'true');
      letter.textContent = String.fromCharCode(65 + index);

      var text = document.createElement('span');
      text.textContent = tr(option.text);

      btn.appendChild(letter);
      btn.appendChild(text);

      if (state.wrong.indexOf(id) !== -1) markWrong(btn, false);
      if (state.solved && id === state.story.correctOptionId) markCorrect(btn);
      if (state.solved) btn.disabled = true;

      btn.addEventListener('click', function () { answer(id, btn); });
      el.options.appendChild(btn);
    });
  }

  function renderFeedback() {
    el.feedback.className = 'feedback';
    el.feedback.textContent = '';
    var key = null, name = null;
    if (state.solved) {
      key = 'correct'; name = 'check';
      el.feedback.classList.add('is-correct');
    } else if (state.wrong.length) {
      key = 'tryAgain'; name = 'retry';
      el.feedback.classList.add('is-wrong');
    }
    if (key) {
      el.feedback.appendChild(icon(name));
      var text = document.createElement('span');
      text.textContent = t(key);
      el.feedback.appendChild(text);
    }
  }

  function markWrong(btn, animate) {
    btn.classList.remove('is-wrong');
    if (animate) void btn.offsetWidth; // restart the CSS animation
    btn.classList.add('is-wrong');
    btn.disabled = true;
    setLetterIcon(btn, 'cross');
  }

  function markCorrect(btn) {
    btn.classList.add('is-correct');
    setLetterIcon(btn, 'check');
  }

  function answer(id, btn) {
    if (state.solved || state.wrong.indexOf(id) !== -1) return;

    if (id === state.story.correctOptionId) {
      state.solved = true;
      if (!FonoEditor?.isPreview()) FonoProfile?.markSolved(state.story.id);
      markCorrect(btn);
      var all = el.options.querySelectorAll('.option');
      for (var i = 0; i < all.length; i++) all[i].disabled = true;
      if (preferences.animations) launchConfetti();
    } else {
      state.wrong.push(id);
      markWrong(btn, true);
    }
    renderFeedback();
    if (state.solved) FonoStages?.firstCorrect();
  }

  // Original card and expanded story are opposite faces of one 3D object.
  function finishStoryTransition() {
    if (storyTransition) {
      clearTimeout(storyTransition.timer);
      if (storyTransition.frame) cancelAnimationFrame(storyTransition.frame);
      storyTransition.stage.remove();
      storyTransition = null;
    }
    el.root.classList.remove('story-opening');
  }

  function setStageRect(stage, rect) {
    stage.style.left = rect.left + 'px';
    stage.style.top = rect.top + 'px';
    stage.style.width = rect.width + 'px';
    stage.style.height = rect.height + 'px';
  }

  function flipToStory(card, from) {
    var target = el.storyView.getBoundingClientRect();
    var to = { left: target.left, top: target.top, width: target.width,
      height: Math.max(1, window.innerHeight - target.top) };
    var stage = document.createElement('div');
    stage.className = 'story-flip-stage';
    stage.setAttribute('aria-hidden', 'true');
    stage.setAttribute('inert', '');
    setStageRect(stage, from);
    var inner = document.createElement('div');
    inner.className = 'story-flip-inner';

    var front = document.createElement('div');
    front.className = 'story-flip-face story-flip-front';
    var original = card.cloneNode(true);
    original.className = 'card card-back story-flip-card';
    original.removeAttribute('style');
    original.removeAttribute('data-pos');
    original.removeAttribute('role');
    original.removeAttribute('tabindex');
    front.appendChild(original);

    var back = document.createElement('div');
    back.className = 'story-flip-face story-flip-back';
    var preview = el.storyView.cloneNode(true);
    preview.removeAttribute('id');
    preview.classList.add('story-flip-preview');
    Array.prototype.forEach.call(preview.querySelectorAll('[id]'), function (node) {
      node.removeAttribute('id');
    });
    back.appendChild(preview);
    inner.appendChild(front);
    inner.appendChild(back);
    stage.appendChild(inner);
    document.body.appendChild(stage);

    storyTransition = { stage: stage, frame: null, timer: null };
    void stage.offsetWidth;
    storyTransition.frame = requestAnimationFrame(function () {
      if (!storyTransition || storyTransition.stage !== stage) return;
      stage.classList.add('is-expanded');
      setStageRect(stage, to);
      storyTransition.timer = setTimeout(finishStoryTransition, STORY_FLIP_MS + 35);
    });
    inner.addEventListener('transitionend', function (event) {
      if (event.target === inner && event.propertyName === 'transform' &&
          storyTransition && storyTransition.stage === stage) finishStoryTransition();
    });
  }

  function openStory(index, fromHistory) {
    if (state.story || !cards[index] || (!fromHistory && (state.busy || index !== state.order[0]))) return;
    if (fromHistory && index !== state.order[0]) {
      var offset = state.order.indexOf(index);
      state.order = state.order.slice(offset).concat(state.order.slice(0, offset));
      layoutDeck();
    }
    if (!fromHistory) {
      // Same-document history handles browser Back and the Safari edge gesture.
      try {
        history.pushState({ fonomundiStory: index }, '', location.href);
      } catch (_) {}
    }
    var card = cards[index];
    var from = card.getBoundingClientRect();
    var animate = !fromHistory && preferences.animations && from.width > 0 && from.height > 0;
    var story = state.catalog.stories[index];
    state.story = story;
    if (!FonoEditor?.isPreview()) FonoProfile?.remember(story.id);
    state.optionOrder = shuffle(story.options.map(function (o) { return o.id; }));
    state.wrong = [];
    state.solved = false;
    clearConfetti();
    renderStory();
    el.root.classList.add('story-open');
    if (animate) el.root.classList.add('story-opening');
    el.deckView.hidden = true;
    el.storyView.hidden = false;
    FonoProfile?.setStoryOpen(true);

    window.scrollTo(0, 0);
    if (animate) flipToStory(card, from);
  }

  if (FonoEditor) {
    FonoEditor.storyTitle = function (id) {
      var s = state.catalog?.stories?.find(function (item) { return item.id === id; });
      return s ? tr(s.title) : id;
    };
    FonoEditor.closeStoryPreview = function () { if (state.story) showDeck(); };
    FonoEditor.openStoryPreview = function (id, release) {
      var index = state.catalog?.stories?.findIndex(function (item) { return item.id === id; }) ?? -1;
      if (index < 0 || state.story || !cards[index]) return false;
      FonoEditor.setPreview(release);
      openStory(index, true);
      return state.story?.id === id;
    };
  }

  function storyHistoryIndex(entry) {
    var index = entry && entry.fonomundiStory;
    return Number.isInteger(index) && index >= 0 && index < cards.length ? index : -1;
  }

  function closeStory() {
    if (!state.story || historyClosing) return;
    if (storyHistoryIndex(history.state) !== -1) {
      historyClosing = true;
      history.back();
    } else {
      showDeck();
    }
  }

  function showDeck() {
    if (!state.story) return;
    finishStoryTransition();
    state.story = null;
    FonoEditor?.setPreview(null);
    FonoStages?.clear();
    clearConfetti();
    el.storyView.hidden = true;
    el.deckView.hidden = false;

    el.root.classList.remove('story-open');
    FonoProfile?.setStoryOpen(false);
    window.scrollTo(0, 0);
    var top = cards[state.order[0]];
    if (top) top.focus({ preventScroll: true });
  }

  // ---------- Settings ----------

  var LANGUAGE_KEY = 'fonomundi.language';

  function supportedLanguage(code) {
    return state.catalog.languages.some(function (lang) { return lang.code === code; });
  }

  // Infer a likely language from the device's regional timezone, without
  // requesting location permission or sending visitor data to a third party.
  function initialLanguage() {
    try {
      var saved = localStorage.getItem(LANGUAGE_KEY);
      if (supportedLanguage(saved)) return saved;
    } catch (_) {}

    var zone = '';
    try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (_) {}
    var portugueseZones = [
      'America/Noronha','America/Belem','America/Fortaleza','America/Recife',
      'America/Araguaina','America/Maceio','America/Bahia','America/Sao_Paulo',
      'America/Campo_Grande','America/Cuiaba','America/Santarem','America/Porto_Velho',
      'America/Boa_Vista','America/Manaus','America/Eirunepe','America/Rio_Branco',
      'Europe/Lisbon','Atlantic/Azores','Atlantic/Madeira','Atlantic/Cape_Verde',
      'Africa/Luanda','Africa/Maputo','Africa/Bissau','Africa/Sao_Tome','Asia/Dili'
    ];
    if ((portugueseZones.indexOf(zone) !== -1 || zone.indexOf('Brazil/') === 0) && supportedLanguage('pt')) return 'pt';
    if (['Europe/Rome','Europe/Vatican','Europe/San_Marino'].indexOf(zone) !== -1 && supportedLanguage('it')) return 'it';

    // Timezones can be shared across countries and may be set manually.
    // Otherwise use the browser's preferred languages in order.
    var preferences = navigator.languages && navigator.languages.length
      ? navigator.languages : [navigator.language || ''];
    for (var i = 0; i < preferences.length; i++) {
      var code = String(preferences[i]).toLowerCase().split(/[-_]/)[0];
      if (supportedLanguage(code)) return code;
    }
    return state.catalog.defaultLanguage;
  }

  function setLang(code) {
    if (!supportedLanguage(code)) return;
    try { localStorage.setItem(LANGUAGE_KEY, code); } catch (_) {}
    preferences.lang = code;
    renderUi();
    updateProfileStories();
    updateDeckLabels();
    if (state.story) {
      finishStoryTransition();
      renderStory();
    }
  }

  function setAnimations(on) {
    preferences.animations = on;
    el.root.classList.toggle('no-anim', !on);
    if (!on) {
      finishStoryTransition();
      clearConfetti();
    }
  }

  function updateProfileStories() {
    if (state.catalog) FonoProfile?.setStories(state.catalog.stories.map(function (s) { return { id: s.id, title: tr(s.title) }; }));
  }

  // ---------- Confetti (JS creates pieces, CSS animates them) ----------

  function launchConfetti() {
    clearConfetti();
    for (var i = 0; i < CONFETTI_COUNT; i++) {
      var piece = document.createElement('span');
      piece.className = 'confetti-piece';
      var w = 6 + Math.random() * 8;
      piece.style.setProperty('--x', (Math.random() * 100) + 'vw');
      piece.style.setProperty('--w', w + 'px');
      piece.style.setProperty('--h', (w * (1.2 + Math.random())) + 'px');
      piece.style.setProperty('--color', CONFETTI_COLORS[i % CONFETTI_COLORS.length]);
      piece.style.setProperty('--delay', (Math.random() * 0.6) + 's');
      piece.style.setProperty('--duration', (2.2 + Math.random() * 1.4) + 's');
      piece.style.setProperty('--drift', ((Math.random() - 0.5) * 200) + 'px');
      piece.style.setProperty('--rot', ((Math.random() - 0.5) * 1440) + 'deg');
      piece.addEventListener('animationend', function (e) { e.target.remove(); });
      el.confetti.appendChild(piece);
    }
  }

  function clearConfetti() {
    el.confetti.textContent = '';
  }

  // ---------- Init ----------

  function init(json) {
    state.catalog = json;
    preferences.lang = initialLanguage();
    var motion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
    function updateMotion() { setAnimations(!(motion && motion.matches) && !FonoProfile?.reducesMotion()); }
    updateMotion();
    if (motion) {
      var onMotionChange = updateMotion;
      if (motion.addEventListener) motion.addEventListener('change', onMotionChange);
      else if (motion.addListener) motion.addListener(onMotionChange);
    }

    renderLangButtons();
    renderUi();
    buildDeck();
    updateProfileStories();
    FonoProfile?.connect({
      language: setLang, motion: updateMotion,
      resume: function (id) {
        var index = state.catalog.stories.findIndex(function (s) { return s.id === id; });
        if (index < 0 || state.story || state.busy) return;
        try { history.pushState({ fonomundiStory: index }, '', location.href); } catch (_) {}
        openStory(index, true);
      }
    });

    el.back.addEventListener('click', closeStory);
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    window.addEventListener('popstate', function (event) {
      historyClosing = false;
      FonoProfile?.showStories(false);
      var index = storyHistoryIndex(event.state);
      if (index === -1) {
        showDeck();
      } else if (state.story !== state.catalog.stories[index]) {
        showDeck();
        openStory(index, true);
      }
    });
    var restoredIndex = storyHistoryIndex(history.state);
    if (restoredIndex !== -1) openStory(restoredIndex, true);
    window.addEventListener('resize', function () {
      if (state.story) {
        finishStoryTransition();
      }
    });
    document.addEventListener('keydown', function (e) {
      if (state.story) {
        if (e.key === 'Escape') closeStory();
        return;
      }
      if (FonoProfile?.outsideDeck() || e.defaultPrevented || e.target.closest?.('dialog, input, select, textarea, [contenteditable]')) return;
      if (e.key === 'ArrowRight') goNext();
      else if (e.key === 'ArrowLeft') goPrevious();
    });
  }

  fetch('data/stories.json?v=7')
    .then(function (res) {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return res.json();
    })
    .then(init)
    .catch(function (err) {
      console.error(err);
      el.deckView.hidden = true;
      el.loadError.hidden = false;
      FonoProfile?.setDeckError();
    });

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(function (registration) {
        var currentController = navigator.serviceWorker.controller;
        var pendingReload = false;
        function reloadIfSafe() {
          if (pendingReload && !document.hidden && !state.story && !document.querySelector('dialog[open]')) {
            pendingReload = false;
            location.reload();
          }
        }
        navigator.serviceWorker.addEventListener('controllerchange', function () {
          if (currentController && currentController !== navigator.serviceWorker.controller) pendingReload = true;
          currentController = navigator.serviceWorker.controller;
          reloadIfSafe();
        });
        setInterval(reloadIfSafe, 1500);
        function checkUpdate() { if (navigator.onLine) registration.update().catch(function () {}); reloadIfSafe(); }
        checkUpdate();
        window.addEventListener('pageshow', checkUpdate);
        window.addEventListener('online', checkUpdate);
        document.addEventListener('visibilitychange', function () { if (!document.hidden) checkUpdate(); });
      }).catch(function (err) { console.error(err); });
    });
  }
})();
