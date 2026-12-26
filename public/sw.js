self.addEventListener('push', (event) => {
  let data = {};
  try { data = event.data.json().data || {}; } catch { /* boş bildirim */ }
  event.waitUntil(self.registration.showNotification(data.title || 'ÖTÜKEN', { body: data.body || '', icon: '/logo.svg', data: { url: data.url || '/' } }));
});
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = new URL(event.notification.data.url, self.location.origin);
  if (url.origin === self.location.origin) event.waitUntil(self.clients.openWindow(url.href));
});
