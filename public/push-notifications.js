// A dedicated scope keeps push registration independent of the application cache.
self.addEventListener('install', event => event.waitUntil(self.skipWaiting()));
self.addEventListener('push', event => {
  const {title, body, path, id, type} = event.data?.json() || {};
  const target = /^\/(calendar\?date=\d{4}-\d{2}-\d{2}|(?:d-day|memory|myvvue\/letters|taste-note\/question)\/\d+)$/.test(path) ? path : '/notification';
  event.waitUntil((async () => {
    let hidden = true;
    try {
      const cache = await caches.open('vvue-device-settings');
      hidden = Boolean(await cache.match('/device-push/hide-content'));
    } catch { /* Hide previews when device settings cannot be read. */ }
    const options = {icon: '/images/icon-192x192.png', tag: 'vvue-' + id, data: {target}};
    if (!hidden && type === 'TASTE' && body) {
      return self.registration.showNotification(body, options);
    }
    return self.registration.showNotification(hidden ? 'VVUE' : title || 'VVUE', {
      ...options, body: hidden ? '새 알림이 도착했어요.' : body || '새 알림이 도착했어요.',
    });
  })());
});
self.addEventListener('notificationclick', event => {
  event.notification.close();
  const target = new URL(event.notification.data?.target || '/notification', self.location.origin);
  if (target.origin !== self.location.origin) return;
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({type:'window', includeUncontrolled:true});
    const client = windows.find(window => new URL(window.url).origin === target.origin);
    if (client) {
      // The open VVUE window may be controlled by the separate PWA cache worker.
      const channel = new MessageChannel();
      const handled = new Promise(resolve => {
        channel.port1.onmessage = () => resolve(true);
        setTimeout(() => resolve(false), 600);
      });
      client.postMessage({type:'vvue:open-notification', path:target.pathname + target.search}, [channel.port2]);
      const acknowledged = await handled;
      channel.port1.close();
      if (acknowledged) {
        try { return await client.focus(); } catch { return; }
      }
    }
    return self.clients.openWindow(target.href);
  })());
});
