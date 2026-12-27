// Shared Firestore wire format with wordverse/src/coinLog.ts.
// Only the head needs a serverTimestamp transform (not supported inside an array).
// The last confirmed server date drives pruning, never a device's wall clock.
export const logField = 'coinLogV1'
export type CoinEvent = {
  kind: 'lesson' | 'gift' | 'daily' | 'free' | 'play'
  ref: string
  delta: number
  left: number
}
type RecordRow = CoinEvent & { at: { seconds: number } }
const dayOf = (seconds: number) => Math.floor((seconds + 32400) / 86400)
function valid(row: RecordRow) {
  return Number.isSafeInteger(row?.at?.seconds) && row.at.seconds > 0 &&
    typeof row.ref === 'string' && row.ref.length <= 12000 &&
    Number.isSafeInteger(row.left) && row.left >= 0 && Number.isSafeInteger(row.delta) &&
    (row.kind === 'free' ? row.delta === 0 : row.kind === 'play' ? row.delta === -1 :
      (row.kind === 'daily' ? row.delta === 2 : (row.kind === 'gift' || row.kind === 'lesson') && row.delta > 0))
}
export function logRows(raw: unknown, today?: number): RecordRow[] {
  const data = raw as { head?: RecordRow; past?: RecordRow[] } | undefined
  const rows = [data?.head, ...(Array.isArray(data?.past) ? data.past : [])]
    .filter((r): r is RecordRow => !!r && valid(r))
  if (!rows.length) return []
  const end = today ?? dayOf(rows[0].at.seconds)
  return rows.filter(r => dayOf(r.at.seconds) > end - 30 && dayOf(r.at.seconds) <= end)
}
export function appendCoin(raw: unknown, event: CoinEvent, at: unknown) {
  return { head: { ...event, at }, past: logRows(raw) }
}
