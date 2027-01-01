/* Caderno — service worker simples: primeiro a rede, depois a cópia guardada. */
const CACHE = 'caderno-v6';
const FICHEIROS = ['./', './index.html', './estilo.css', './dados.js', './despesas.js', './habitos.js', './subscricoes.js', './inicio.js', './manifest.json', './icon-192.png', './apple-touch-icon.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) {
      return Promise.all(FICHEIROS.map(function (f) {
        return c.add(f).catch(function () {});
      }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (ks) {
      return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  var r = e.request;
  if (r.method !== 'GET') return;
  var u = new URL(r.url);
  if (u.origin !== location.origin) return;
  e.respondWith(
    fetch(r).then(function (res) {
      if (res && res.ok) {
        var copia = res.clone();
        caches.open(CACHE).then(function (c) { c.put(r, copia); });
      }
      return res;
    }).catch(function () {
      return caches.match(r).then(function (m) { return m || caches.match('./'); });
    })
  );
});
