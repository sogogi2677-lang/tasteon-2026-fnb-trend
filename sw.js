/* TASTE ON · 구 주소 킬스위치 서비스워커
   - 구 주소 https://sogogi2677-lang.github.io/tasteon-2026-fnb-trend/ 에 남아 있던
     옛 서비스워커와 캐시를 영구히 제거한다.
   - 새 주소: https://tasteon-kr.github.io/
   - 이 워커는 아무것도 캐시하지 않으며, 활성화되는 즉시 스스로 등록을 해제한다. */
const NEW_HOME = 'https://tasteon-kr.github.io/';

// 설치: 대기 없이 바로 활성화
self.addEventListener('install', () => {
  self.skipWaiting();
});

// 활성화: 모든 캐시 삭제 → 등록 해제 → 열린 모든 창을 새 주소로 이동
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    // 1) 이 origin 의 모든 Cache Storage 삭제
    try {
      const keys = await caches.keys();
      await Promise.all(keys.map((key) => caches.delete(key)));
    } catch (err) {}

    // 2) 열려 있는 모든 client 창 수집
    let clientList = [];
    try {
      clientList = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    } catch (err) {}

    // 3) 서비스워커 등록 해제
    try {
      await self.registration.unregister();
    } catch (err) {}

    // 4) 열려 있는 모든 창을 새 주소로 이동
    await Promise.all(clientList.map((client) => {
      try {
        return client.navigate(NEW_HOME).catch(() => {});
      } catch (err) {
        return Promise.resolve();
      }
    }));
  })());
});

// 요청 처리: 캐시 스토리지를 전혀 쓰지 않는다.
// HTML/내비게이션 요청은 항상 네트워크로 통과하고, 네트워크 오류 시 새 주소로 302 리다이렉트.
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  let url;
  try { url = new URL(req.url); } catch (err) { return; }
  if (url.origin !== self.location.origin) return;

  const accept = req.headers.get('accept') || '';
  const isHtml = req.mode === 'navigate'
    || accept.indexOf('text/html') >= 0
    || /\/$|\.html?$/i.test(url.pathname);

  if (!isHtml) return; // 그 외 정적 파일 등은 기본 네트워크 처리로 통과

  event.respondWith(
    fetch(req).catch(() => Response.redirect(NEW_HOME, 302))
  );
});
