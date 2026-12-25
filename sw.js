// 電波がなくても使えるように、アプリのファイルを端末に保存しておく。
// ファイルを更新したら VERSION の数字を上げる（古い保存分が入れかわる）。
const VERSION = 'manabi-sho-v10';
const FILES = ['./', './index.html', './js/common.js', './js/hint_kanji.js', './js/hint_ko.js', './js/san1.js', './js/koku1.js', './js/san2.js', './js/koku2.js', './js/san3.js', './js/koku3.js', './js/san4.js', './js/koku4.js', './js/kanji5.js', './js/san5.js', './js/koku5.js', './js/kanji6.js', './js/san6.js', './js/koku6.js', './js/app.js', './manifest.json',
  './icons/icon-180.png', './icons/icon-192.png', './icons/icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
// 電波があれば新しいファイル、なければ保存しておいたファイルを使う
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    fetch(e.request).then(res => {
      const copy = res.clone();
      caches.open(VERSION).then(c => c.put(e.request, copy));
      return res;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});
