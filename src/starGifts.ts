// Shared with wordverse. The master issues a consumable entitlement using
// the existing administrator-only grant permission. No paid access is implied.
// The owner imports the difference into the wallet, never an individual
// browser's list of "unclaimed" IDs. The lifetime total survives log pruning.
import { logRows } from './coinLog'

export const starPrefix = 'starGiftV1_'
export function starKey(child: string) {
  if (!/^[a-f0-9]{32}$/.test(child)) throw Error('child')
  return starPrefix + child
}

export const giftRef = /^master:([1-9]\d*):([a-f0-9]{32})$/
export type Receipt = { total: number; log: unknown }
export function receipt(child: string, data?: Record<string, unknown>): Receipt {
  if (!data) return { total: 0, log: undefined }
  const total = data.total
  const latest = logRows(data.log)[0]
  // Ordinary pass redemptions have source 'key' and cannot supply these fields.
  if (data.category !== starKey(child) || data.source !== 'masterStars' || data.state !== 'credited' ||
      typeof total !== 'number' || !Number.isSafeInteger(total) || total < 1 ||
      latest?.kind !== 'gift' || giftRef.exec(latest.ref)?.[1] !== String(total))
    throw Error('invalid star entitlement')
  return { total, log: data.log }
}

type Wallet = { got?: number; used?: number; masterTotal?: number }
function count(n?: number) { return typeof n === 'number' && Number.isSafeInteger(n) && n > 0 ? n : 0 }
export function projectGifts(wallet: Wallet, raw: unknown, gifts: Receipt) {
  const applied = count(wallet.masterTotal)
  const increase = Math.max(0, gifts.total - applied)
  const got = count(wallet.got) + increase
  if (!Number.isSafeInteger(got)) throw Error('balance')
  const left = Math.max(0, got - count(wallet.used))
  // Use the actual issue dates even if a family was offline for weeks.
  // Keep the master's signed-in view grounded in the issuer's ledger.
  const ordered = [
    ...logRows(raw).filter(event => event.kind !== 'gift' || !giftRef.test(event.ref)),
    ...logRows(gifts.log),
  ].sort((a, b) => b.at.seconds - a.at.seconds ||
    ((b.at as { nanoseconds?: number }).nanoseconds ?? 0) - ((a.at as { nanoseconds?: number }).nanoseconds ?? 0))
  const log = { head: ordered[0], past: ordered.slice(1) }
  return { increase, got, left, log }
}
