// الصفحة بتفتح حتى من غير نت (آخر نسخة اتفتحت)، والطلبات اللي اتكتبت بتستنى على الموبايل لحد النت ما يرجع.
// دايمًا بيجيب من النت الأول (عشان أي تحديث للصفحة يوصل على طول)، ولو مفيش نت بيفتح المحفوظ.
// (اتصالات Supabase نفسها مش بتعدي من هنا — دي صفحات الموقع بس.)
// (صفحة المالية monitor.html، وصفحة التصنيع factory.html وملفاتها factory-*: لو مش محفوظة متفتحش صفحة المناديب مكانها)
const CACHE = 'emek-portal-0.82.0';
self.addEventListener('install', e => { self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(self.clients.claim()); });
// (sql/079) رنة موبايل المالية: طلب موافقة جديد — الدوس عليها بيفتح صفحة الموافقات
self.addEventListener('push', e => {
  let d = {}; try { d = e.data.json(); } catch (_) {}
  e.waitUntil(self.registration.showNotification(d.title || 'فيه طلب مستني موافقتك', { body: d.body || '', tag: d.tag || 'emek', renotify: true, requireInteraction: true,
    vibrate: [300, 150, 300, 150, 300], icon: 'icon.png', dir: 'rtl', lang: 'ar' }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    const w = list.find(c => /monitor\.html/.test(c.url));
    if (!w) return self.clients.openWindow('./monitor.html#ok');
    w.postMessage('open-ok'); return w.focus();
  }));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  // (no-cache: بيسأل الموقع كل مرة — من غيرها المتصفح بيفتح القديم المحفوظ عنده لحد 10 دقايق بعد أي تحديث)
  e.respondWith(fetch(req, { cache: 'no-cache' }).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {}); }
    return res;
  }).catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || (/factory|monitor|audit/.test(new URL(req.url).pathname) ? Response.error() : caches.match('./index.html')))));
});
