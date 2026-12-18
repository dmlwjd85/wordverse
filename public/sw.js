// The two Pages projects share an app icon, not a service-worker scope.
// Always revalidate documents. Never put accounts, progress or payments in a cache.
const scope = self.registration.scope
self.addEventListener('install', event => event.waitUntil(self.skipWaiting()))
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()))
self.addEventListener('fetch', event => {
  const request = event.request
  if (request.method !== 'GET' || request.mode !== 'navigate' ||
      !request.url.startsWith(scope) || request.url.startsWith(scope + 'engine/')) return
  event.respondWith(
    fetch(request, { cache: 'no-store' }).catch(() => new Response(
      `<!doctype html><html lang="ko"><meta charset="utf-8">
      <meta name="viewport" content="width=device-width,initial-scale=1">
      <title>비춤 · 인터넷 연결 확인</title>
      <body style="margin:0;background:#060f26;color:#fffbf2;font:17px/1.6 system-ui;text-align:center">
      <main style="padding:22vh 24px 24px;word-break:keep-all">
      <h1 style="color:#ffe3a0;font-size:26px">비춤에 연결할 수 없어요</h1>
      <p>인터넷 연결을 확인한 뒤 다시 열어 주세요.</p>
      <button style="padding:12px 24px;border-radius:24px;border:0;font:inherit;font-weight:700;background:#ffe3a0;color:#152045" onclick="location.reload()">다시 열기</button>
      </main></body></html>`,
      { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } },
    )),
  )
})
