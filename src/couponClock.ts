// Shared with 비춤 어휘. Only the key record determines the start time.
// Both channels start when the coupon is registered: its first increment and
// creation of the owner's pass are one Firestore commit.
// The claim cannot set its own expiry or update its redemption timestamp.
// A purchased (NP) coupon must be registered before its deadline. The order
// service stores that deadline in the key record as validUntil.
export const terms = [30, 90, 180, 365] as const
/** 결제 후 등록 기한(일). 서버가 쓴 validUntil이 없을 때만 이 값으로 계산한다. */
export const registerDays = 365
const DAY = 86400000
export type Days = (typeof terms)[number]
export const keyPattern = /^(BM|NP)[A-HJ-NP-Z2-9]{16}$/
export const voucherId = (key: string) => 'voucher_' + key
export function formatCoupon(key: string) {
  return key.slice(0, 2) + '-' + key.slice(2).match(/.{4}/g)?.join('-')
}
export type Coupon = {
  key: string
  days: Days
  amount: number
  channel: 'BM' | 'NP'
  createdAt: string
  paidAt: string
  usedAt: string
  expiresAt: string
  /** 구매(NP) 쿠폰의 등록 기한. 선물(BM) 쿠폰은 빈 문자열 */
  registerBy: string
  state: 'issued' | 'active' | 'expired' | 'revoked'
  orderTail: string
}
type Fields = {
  days?: unknown
  amount?: unknown
  category?: unknown
  channel?: unknown
  createdAt?: unknown
  paidAt?: unknown
  maxUses?: unknown
  uses?: unknown
  orderTail?: unknown
  revokedAt?: unknown
  redeemedAt?: unknown
  validUntil?: unknown
}
// The deadline arrives as an ISO string (REST) or a Firestore Timestamp (SDK).
function instant(value: unknown) {
  if (typeof value === 'string') return Date.parse(value)
  const stamp = value as { toMillis?: () => number } | null
  return stamp && typeof stamp.toMillis === 'function' ? Number(stamp.toMillis()) : NaN
}
export function parseCoupon(key: string, d: Fields, updated: string, now = Date.now()): Coupon | null {
  if (!keyPattern.test(key) || d.category !== voucherId(key) || d.channel !== key.slice(0, 2))
    return null
  const channel = key.startsWith('BM') ? 'BM' : 'NP'
  if (d.uses !== 0 && d.uses !== 1) return null
  const days = d.days as Days
  if (!terms.includes(days)) return null
  const amount = channel === 'NP' ? d.amount : 0
  if (typeof amount !== 'number' || !Number.isSafeInteger(amount) || (channel === 'NP' && amount <= 0))
    return null
  const revoked = Boolean(d.revokedAt)
  if (d.maxUses !== 1 && !revoked) return null
  const createdAt = String(d.createdAt || '')
  const paidAt = channel === 'NP' ? String(d.paidAt || '') : ''
  const usedAt = d.uses === 1 ? (revoked ? String(d.redeemedAt || '') : updated) : ''
  if (!Date.parse(createdAt) || (channel === 'NP' && !Date.parse(paidAt))) return null
  if (d.uses && !revoked && !Date.parse(usedAt)) return null
  // The period runs from registration for both channels. Payment time only
  // bounds how long a purchased coupon may wait to be registered.
  const from = Date.parse(usedAt) || 0
  const expiresAt = from ? new Date(from + days * DAY).toISOString() : ''
  const deadline =
    channel === 'NP' ? instant(d.validUntil) || Date.parse(paidAt) + registerDays * DAY : 0
  const registerBy = deadline ? new Date(deadline).toISOString() : ''
  const state = revoked
    ? 'revoked'
    : from
      ? from + days * DAY <= now
        ? 'expired'
        : 'active'
      : deadline && deadline <= now
        ? 'expired'
        : 'issued'
  return {
    key,
    channel,
    days,
    amount,
    createdAt,
    paidAt,
    usedAt,
    expiresAt,
    registerBy,
    state,
    orderTail: String(d.orderTail || ''),
  }
}

export async function readCoupon(
  key: string,
  auth: { getIdToken(): Promise<string> },
  project: string,
  emulator: boolean,
): Promise<Coupon | null> {
  if (!keyPattern.test(key)) return null
  // The REST API exposes Firestore's server-assigned updateTime. The public
  // web SDK does not. Use the same user's ID token and security rules.
  const base = emulator ? 'http://127.0.0.1:8790' : 'https://firestore.googleapis.com'
  const res = await fetch(
    base + '/v1/projects/' + project + '/databases/(default)/documents/pass_keys/' + key,
    {
      headers: { Authorization: 'Bearer ' + (await auth.getIdToken()) },
      cache: 'no-store',
      credentials: 'omit',
      redirect: 'error',
      signal: AbortSignal.timeout(10000),
    },
  )
  if (res.status === 404) return null
  if (!res.ok) throw Error('coupon unavailable')
  const { fields: f, updateTime } = await res.json()
  if (!f) return null
  return parseCoupon(
    key,
    {
      days: Number(f.days?.integerValue),
      amount: Number(f.amount?.integerValue),
      category: f.category?.stringValue,
      channel: f.channel?.stringValue,
      createdAt: f.createdAt?.stringValue,
      paidAt: f.paidAt?.stringValue,
      maxUses: Number(f.maxUses?.integerValue),
      uses: Number(f.uses?.integerValue),
      orderTail: f.orderTail?.stringValue,
      revokedAt: f.revokedAt?.stringValue,
      redeemedAt: f.redeemedAt?.stringValue,
      validUntil: f.validUntil?.timestampValue,
    },
    updateTime,
  )
}
