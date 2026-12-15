// Makes the app installable. Caches nothing: every request goes to the
// network, so a new deploy shows up at once and HA data is never stored.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', () => {});
