/* Liora Terrace — offline support.
   Pages: network first, falling back to the saved copy when offline.
   Images, styles and scripts: served from the saved copy, refreshed in the background.
   The video is never cached here (too large). Bump VERSION when you change files. */

var VERSION = 'liora-v12';
var CORE = [
  './',
  'index.html',
  'css/styles.css?v=12',
  'js/main.js?v=12',
  'js/effects.js?v=12',
  'js/booking.js?v=12',
  'js/gallery.js?v=12',
  'js/tour.js?v=12',
  'js/track.js?v=12',
  'images/signage-wall.jpg',
  'images/favicon.svg',
  'icons/icon-192.png'
];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) { return c.addAll(CORE); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== VERSION; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== location.origin) return;           // weather, fonts, WhatsApp: straight to the network
  if (/\.mp4$/.test(url.pathname) || req.headers.has('range')) return;
  if (url.pathname.indexOf('/_vercel/') === 0) return;   // analytics: never cache

  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then(function (res) {
        var copy = res.clone();
        caches.open(VERSION).then(function (c) { c.put(req, copy); });
        return res;
      }).catch(function () {
        return caches.match(req).then(function (hit) { return hit || caches.match('index.html'); });
      })
    );
    return;
  }

  e.respondWith(
    caches.open(VERSION).then(function (c) {
      return c.match(req).then(function (hit) {
        var net = fetch(req).then(function (res) {
          if (res.ok) c.put(req, res.clone());
          return res;
        }).catch(function () { return hit; });
        return hit || net;
      });
    })
  );
});
