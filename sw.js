// Kurulabilir uygulama için en küçük servis çalışanı; hiçbir şeyi önbelleğe almaz.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('fetch', () => {});
