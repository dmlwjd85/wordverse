// This build has no feed client, network permissions, cookies or local state.
import initial from '../src/malbitInitial.json'
import { palette } from '../src/malbitSchema'
import { malbitKey } from '../src/malbitKeys'
const pairs = initial.entries as unknown as Record<string,[string,number]>
export function approved(sound:string, root:string) {
  const h = root.normalize('NFC')
  const entry = pairs[sound+h] ?? pairs[malbitKey(sound,h)]
  if (entry) return { hun:entry[0], grade:entry[1], color:palette[entry[1]-1] }
}
export function subscribeFeed(_fn:()=>void) { return () => {} }
