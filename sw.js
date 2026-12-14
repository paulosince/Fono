// Bump CACHE_VERSION whenever app files change so clients pick up the new shell.
var CACHE_VERSION = 'fono-refactor-v58';

var APP_SHELL = [
  './',
  'index.html',
  'privacy/',
  'terms/',
  'css/legal-v1.css',
  'css/legal-v1.css?v=58',
  'css/tokens.css?v=54',
  'css/foundation.css?v=54',
  'css/identity-header.css?v=54',
  'css/deck.css?v=54',
  'css/story.css?v=54',
  'css/motion-responsive.css?v=54',
  'css/header-controls.css?v=54',
  'css/account.css?v=54',
  'js/core/state.js',
  'js/infrastructure/database.js?v=57',
  'js/infrastructure/local-persistence.js?v=58',
  'js/domain/progress.js?v=58',
  'js/infrastructure/editor-api.js?v=58',
  'js/infrastructure/neon-auth.js?v=58',
  'js/infrastructure/async.js?v=58',
  'js/core/connectivity.js',
  'js/main.js?v=58',
  'js/ui/stories.js?v=58',
  'js/ui/components/language-selector.js?v=58',
  'js/ui/components/tab-bar.js?v=58',
  'js/ui/components/deck.js?v=58',
  'js/ui/components/profile-view.js?v=58',
  'js/ui/components/account-view.js?v=58',
  'js/ui/components/editor-view.js?v=58',
  'js/ui/components/app-shell.js?v=58',
  'js/ui/components/pane-transition.js?v=58',
  'js/ui/components/story-transition.js?v=58',
  'js/ui/components/card-gesture.js?v=58',
  'js/ui/account.js?v=58',
  'js/ui/editor.js?v=58',
  'js/ui/profile.js?v=58',
  'css/profile-v1.css?v=58',
  'js/ui/story-stages.js?v=58',
  'css/editor-v1.css',
  'data/stories.json?v=7',
  'manifest.webmanifest?v=13',
  'assets/flags/gb.svg',
  'assets/flags/br.svg',
  'assets/flags/it.svg',
  'assets/icons/ruiva-192.png',
  'assets/icons/ruiva-512.png',
  'assets/icons/ruiva-apple-touch.png',
  'assets/icons/ruiva-32.png',
  'assets/icons/deslizar-cards.svg',
  'assets/fonts/atkinson-hyperlegible-latin-400-normal.woff2',
  'assets/fonts/atkinson-hyperlegible-latin-700-normal.woff2'
].concat([66, 68, 73, 74, 75, 76, 77, 78, 79, 80].map(function (n) {
  return 'assets/stories-cinema/card-0' + n + '.webp';
}));

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_VERSION)
      .then(function (cache) { return cache.addAll(APP_SHELL.map(function (url) { return new Request(url, { cache: 'reload' }); })); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k.indexOf('fono-') === 0 && k !== CACHE_VERSION; })
        .map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

// Network-first for navigation keeps the HTML and versioned stylesheet in sync.
// Assets remain available offline and use exact cache keys.
self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;

  event.respondWith(
    caches.open(CACHE_VERSION).then(function (cache) {
      if (req.mode === 'navigate' || /\/(?:index\.html|css\/styles-v12\.css|js\/(?:ui\/stories|ui\/account)\.js)$/.test(new URL(req.url).pathname)) {
        return fetch(req, { cache: 'no-store' }).then(function (res) {
          if (res && res.ok) cache.put(req, res.clone());
          return res;
        }).catch(function () {
          return cache.match(req).then(function (cached) { return cached || (req.mode === 'navigate' ? cache.match('index.html') : Response.error()); });
        });
      }
      return cache.match(req).then(function (cached) {
        var network = fetch(req).then(function (res) {
          if (res && res.ok) cache.put(req, res.clone());
          return res;
        }).catch(function () { return cached; });
        return cached || network;
      });
    })
  );
});
