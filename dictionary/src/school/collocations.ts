import raw from './data/collocations.json?raw'

type Entries = Record<string, string>
// Additional approved roots, left cues, right cues, phrase-specific definitions.
// An empty root marks a colliding cue. It cannot confirm a meaning.
export const collocations: Record<string, [Entries, Entries, Entries, Entries]> = JSON.parse(raw)

// Accept inflections of a neighbouring verb or a noun with a particle.
// For instance '입었다' is evidence for 부상, '입력' is not.
const ending = /^(?:은|는|이|가|을|를|에|에서|으로|로|도|만|과|와|의|과의|부터|까지|이나|나|처럼|에는|예요|이에요|입니다|이다|이었다|인|이며|이었어요|으로는|에도|에만|들이?|들을|들은|들의|하면|하다|해요|했다|했어요|합니다|했습니다|하고|하는|된|될|된다|되었다|됐다|(?:었|았|였|겠|셨|었겠|았겠)?(?:다|다며|다고|습니다|어요|어|아|지|지만|는|는다|는다며|는다고|고|으면|어서|아서|여|여서|을|은|기|도록|며|러|려고|는데|던|다가|으니|자|어도|네요|나요|습니까|으세요|다면|습니다만))$/u

// Contracted forms are common in Korean reading passages (수여하다 → 수여했다).
function inflects(token: string, stem: string) {
  if (token.startsWith(stem) && (token === stem || ending.test(token.slice(stem.length)))) return true
  if (stem.length < 2 || !token.startsWith(stem.slice(0,-1))) return false
  const rest = token.slice(stem.length-1)
  if (stem.endsWith('하')) return /^(?:했(?:다|어요|습니다|어|고|으며|던|을|는데|지만|다는|다고)|해(?:서|요|도)?|한|할|합니다|한다|하세요)$/u.test(rest)
  if (stem.endsWith('되')) return /^(?:됐(?:다|어요|습니다|어|고)|돼(?:서|요)?|된|될|됩니다|된다)$/u.test(rest)
  if (stem.endsWith('지')) return /^(?:졌(?:다|어요|습니다|어|고)|져요|져서|진다)$/u.test(rest)
  return false
}

export function matchPhrase(word: string, before: string, after: string) {
  const record = collocations[word]
  if (!record) return
  const [, left, right, meanings] = record
  const prev = /([가-힣]+)[ \t]+$/u.exec(before)?.[1]
  const following = /^([가-힣]*)[ \t]+([가-힣]+)/u.exec(after)
  const next = following?.[2]
  const prevKey = prev && Object.hasOwn(left, prev) ? prev : undefined
  // Longest match first, so '사업' wins over the verb stem '사'.
  let nextKey: string | undefined
  if (next) {
    for (const stem in right) {
      if (stem.length > (nextKey?.length ?? 0) && inflects(next, stem)) nextKey = stem
    }
  }
  if (!prevKey && !nextKey) return
  const origin = prevKey ? left[prevKey] : right[nextKey!]
  if (!origin || (nextKey && right[nextKey] !== origin)) return null
  const leftGloss = prevKey && meanings['0'+prevKey]
  const rightGloss = nextKey && meanings['1'+nextKey]
  if (prevKey && nextKey && leftGloss !== rightGloss) return null
  return {origin, gloss: leftGloss || rightGloss, clue: prevKey ? prev+' '+word : word+following![0]}
}
