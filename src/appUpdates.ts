// A release marker is emitted with this app's JS. Never reload an active lesson,
// an open video or a profile form, even when the check finishes after navigation.
export function startUpdates(atRest: () => boolean) {
  if (!import.meta.env.PROD) return
  const base = import.meta.env.BASE_URL
  if ('serviceWorker' in navigator) {
    void navigator.serviceWorker.register(base + 'sw.js', {
      scope: base, updateViaCache: 'none',
    }).catch(() => { /* A normal web visit still works without a service worker. */ })
  }
  const idle = () => document.visibilityState === 'visible' && navigator.onLine &&
    atRest() && !document.querySelector('dialog[open], [role="dialog"], form, textarea, [contenteditable=true]')
  let checking = false
  let lastChecked = Date.now()
  async function check() {
    if (checking || !idle() || Date.now() - lastChecked < 30_000) return
    checking = true
    lastChecked = Date.now()
    try {
      const response = await fetch(base + 'release.json', { cache: 'no-store', credentials: 'omit' })
      if (!response.ok) return
      const { builtAt } = await response.json()
      if (Number.isSafeInteger(builtAt) && builtAt > __BICHUM_BUILD__ && idle()) {
        // A CDN may briefly have the new marker before the new HTML.
        const key = 'bichum:refresh:' + base
        if (sessionStorage.getItem(key) === String(builtAt)) return
        sessionStorage.setItem(key, String(builtAt))
        location.reload()
      }
    } catch {
      // Try again on a later visit if offline or storage is unavailable.
    } finally {
      checking = false
    }
  }
  document.addEventListener('visibilitychange', check)
  window.addEventListener('online', check)
  window.addEventListener('bichum:home', check)
  window.setInterval(check, 15 * 60_000)
}

declare const __BICHUM_BUILD__: number
