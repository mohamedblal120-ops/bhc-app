// خدمة بسيطة عشان المتصفح يعتبر الصفحة تطبيق قابل للتثبيت. مش بتخزن أي بيانات.
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener('fetch', function () { /* كل الطلبات تروح للنت عادي */ });
