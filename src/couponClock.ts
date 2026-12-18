// Shared with 비춤 어휘. Only the key record determines the start time.
// Its first increment and creation of the owner's pass are one Firestore commit.
// The claim cannot set its own expiry or update its redemption timestamp.
export const terms = [30, 90, 180, 365] as const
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
  const from = Date.parse(paidAt || usedAt)
  const expiresAt = from ? new Date(from + days * 86400000).toISOString() : ''
  const state = revoked
    ? 'revoked'
    : from && from + days * 86400000 <= now
      ? 'expired'
      : !d.uses
        ? 'issued'
        : 'active'
  return {
    key,
    channel,
    days,
    amount,
    createdAt,
    paidAt,
    usedAt,
    expiresAt,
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
    },
    updateTime,
  )
}
