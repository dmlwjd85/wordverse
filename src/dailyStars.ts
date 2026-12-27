// Shared with wordverse. The award belongs to the selected child, never the
// parent's shared wallet. The server timestamp survives log pruning and resets.
import { doc, FieldPath, runTransaction, serverTimestamp, type Firestore } from 'firebase/firestore/lite'
import type { Auth } from 'firebase/auth'
import { appendCoin, logField } from './coinLog'
import { projectGifts, receipt, starKey } from './starGifts'

const kstDay = (ms: number) => Math.floor((ms + 32400000) / 86400000)
export const dailyAmount = 2
type Wallet = { got?: number; used?: number; dailyAt?: { seconds: number } }
const count = (n: unknown) => typeof n === 'number' && Number.isSafeInteger(n) && n > 0 ? n : 0

export function dailyGift(wallet: Wallet, today: number) {
  if (!Number.isSafeInteger(today) || today < 1) return
  const ts = wallet.dailyAt?.seconds
  if (ts !== undefined && kstDay(ts * 1000) >= today) return
  const got = count(wallet.got) + dailyAmount
  return { got, left: Math.max(0, got - count(wallet.used)) }
}

// Use Hosting time instead of a device clock, including on a reused tab.
export async function hostingDay() {
  const response = await fetch(import.meta.env.BASE_URL + 'release.json', {
    method: 'HEAD', cache: 'no-store', signal: AbortSignal.timeout(6000),
  })
  const base = Date.parse(response.headers.get('date') ?? '')
  if (!response.ok || !Number.isFinite(base)) throw Error('clock unavailable')
  const start = performance.now()
  return () => kstDay(base + performance.now() - start)
}

export async function creditVisit(db: Firestore, auth: Auth, uid: string, child: string, day?: () => number) {
  const signedIn = () => !!uid && auth.currentUser?.uid === uid && !auth.currentUser.isAnonymous
  if (!signedIn() || !/^[a-f0-9]{32}$/.test(child)) return
  const profile = doc(db, 'users', uid)
  const path = (...fields: string[]) => new FieldPath('wordverseV1', child, ...fields)
  return runTransaction(db, async tx => {
    const [snap, issued] = await Promise.all([
      tx.get(profile), tx.get(doc(db, 'users', uid, 'passes', starKey(child))),
    ])
    if (!signedIn() || !snap.exists() || !snap.get(path('name'))) return
    const wallet = snap.get(path('coinsV1')) ?? {}
    const raw = snap.get(path(logField))
    const gifts = receipt(child, issued.data())
    const next = projectGifts(wallet, raw, gifts)
    const daily = day && dailyGift({ ...wallet, got: next.got }, day())
    if (!daily && !next.increase) return
    const log = daily ? appendCoin(next.increase ? next.log : raw, {
      kind: 'daily', delta: dailyAmount, ref: '', left: daily.left,
    }, serverTimestamp()) : next.log
    const got = daily?.got ?? next.got
    tx.update(profile, path('coinsV1', 'got'), got, path(logField), log,
      ...(daily ? [path('coinsV1', 'dailyAt'), serverTimestamp()] : []),
      ...(next.increase ? [path('coinsV1', 'masterTotal'), gifts.total] : []))
    return { got, left: daily?.left ?? next.left }
  })
}

// A tab left open overnight earns the next award only on a foreground visit.
export function watchVisits(visit: (day: () => number) => Promise<void>, clock?: () => number, seen = 0) {
  let stopped = false, busy = false, retry = 0
  const check = async () => {
    if (stopped || document.hidden || busy || !navigator.onLine ||
        clock?.() === seen || performance.now() < retry) return
    busy = true
    try {
      clock ??= await hostingDay()
      if (stopped || document.hidden) return
      const day = clock()
      await visit(clock)
      seen = day
    } catch {
      retry = performance.now() + 5000
    } finally {
      busy = false
    }
  }
  const resume = () => { retry = 0; void check() }
  const stop = () => {
    stopped = true
    window.removeEventListener('online', resume)
    document.removeEventListener('visibilitychange', resume)
    document.removeEventListener('pointerdown', check, true)
    document.removeEventListener('keydown', check, true)
    window.removeEventListener('pagehide', stop)
  }
  window.addEventListener('online', resume)
  document.addEventListener('visibilitychange', resume)
  document.addEventListener('pointerdown', check, true)
  document.addEventListener('keydown', check, true)
  window.addEventListener('pagehide', stop)
  void check()
  return stop
}
