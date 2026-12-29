/* eslint-disable no-restricted-globals */
const CACHE_NAME = 'campusevents-uds-v2';

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(names => Promise.all(names.filter(n => n !== CACHE_NAME).map(n => caches.delete(n))))
      .then(() => self.clients.claim())
  );
});

// Get the newest version first; use the saved copy only when offline
self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET' || !request.url.startsWith(self.location.origin)) return;
  event.respondWith(
    fetch(request)
      .then(response => {
        const copy = response.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
        return response;
      })
      .catch(() => caches.match(request).then(saved => saved || caches.match('/')))
  );
});

self.addEventListener('push', event => {
  const data = event.data.json();
  event.waitUntil(self.registration.showNotification('CampusEvents UDS',
    { body: data.body, icon: '/logo192.png', data: data.url }));
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil(self.clients.openWindow(event.notification.data || '/'));
});