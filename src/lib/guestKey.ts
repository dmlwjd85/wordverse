// Shared protocol with 비춤 어휘. One random browser key, never a child or account id.
export const visits = 'guestStudyV1'
const store = 'bichum:guest-study:v1'
const optOut = store + ':off'
const windowMs = 30 * 86400000
type Visit = { id: string; sent: number; day: number; done: number; started: number }

export function privacyMode() {
  const nav = globalThis.navigator as (Navigator & { globalPrivacyControl?: boolean }) | undefined
  return nav?.globalPrivacyControl === true || nav?.doNotTrack === '1'
}
export function measuring() {
  try {
    return !privacyMode() && !localStorage.getItem(optOut)
  } catch {
    return false
  }
}
export function setMeasuring(enabled: boolean) {
  try {
    if (enabled) localStorage.removeItem(optOut)
    else {
      localStorage.setItem(optOut, '1')
      localStorage.removeItem(store)
    }
  } catch {
    /* Lesson state is independent of measurement. */
  }
}
export function guestKey(start = false, now = Date.now()): Visit | undefined {
  if (!measuring()) return
  try {
    const data = JSON.parse(localStorage.getItem(store) || 'null')
    if (data?.closed > now - windowMs) return
    if (
      data &&
      typeof data.id === 'string' &&
      /^[a-f0-9]{48}$/.test(data.id) &&
      Number.isFinite(data.started) &&
      Number.isFinite(data.sent) &&
      Math.max(data.sent, data.started) > now - windowMs &&
      Number.isInteger(data.day) &&
      Number.isInteger(data.done)
    )
      return data
    if (!start) return
    const id = Array.from(crypto.getRandomValues(new Uint8Array(24)), (v) =>
      v.toString(16).padStart(2, '0'),
    ).join('')
    const visit = { id, started: now, sent: 0, day: 0, done: 0 }
    localStorage.setItem(store, JSON.stringify(visit))
    return visit
  } catch {
    return
  }
}
export function confirmSeen(id: string, day: number, done: number) {
  const active = guestKey()
  if (!active || active.id !== id) return
  try {
    localStorage.setItem(
      store,
      JSON.stringify({
        ...active,
        sent: Date.now(),
        day: Math.max(day, active.day),
        done: Math.max(done, active.done),
      }),
    )
  } catch {
    /* No durable storage. */
  }
}
export function closeGuest(id: string) {
  if (guestKey()?.id !== id) return
  // Suppress double counting the same browser on logout and erase the identifier.
  try {
    localStorage.setItem(store, JSON.stringify({ closed: Date.now() }))
  } catch {
    /* No storage */
  }
}
