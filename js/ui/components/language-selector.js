export function mountLanguageSelector(host, languages, onSelect) {
    const controller = new AbortController();
    const options = {signal:controller.signal};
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
    trigger.addEventListener('click', function () { toggle(menu.hidden); },options);
    document.addEventListener('click', function (e) { if (!host.contains(e.target)) toggle(false); },options);
    host.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !menu.hidden) { toggle(false); trigger.focus(); e.stopPropagation(); } },options);
    host.appendChild(trigger);
    host.appendChild(menu);
    languages.forEach(function (lang) {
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
      btn.addEventListener('click', function () { onSelect(lang.code); toggle(false); trigger.focus(); },options);
      menu.appendChild(btn);
    });
    const front=trigger.querySelector('.flag-front');
    const buttons=[...menu.querySelectorAll('.lang')];
    return Object.freeze({
      update(code) {
        const label=({en:'Language',pt:'Idioma',it:'Lingua'})[code] || 'Language';
        host.setAttribute('aria-label',label);
        const active=languages.find(lang=>lang.code===code);
        if(active){if(front.getAttribute('src')!==active.flag)front.src=active.flag;trigger.setAttribute('aria-label',active.label+' — '+label);}
        for(const button of buttons)button.setAttribute('aria-pressed',String(button.dataset.lang===code));
      },
      dispose(){controller.abort();trigger.remove();menu.remove();}
    });
  }
