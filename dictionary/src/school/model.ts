// Each cue has one supported origin and a rarity weight. Scores are not probabilities.
export interface Model {
  version: string
  background: number
  examples: number
  anchors: number
  stop: string[]
  unresolved: string[]
  suffix: string
  extra: Record<string,Record<string,string>>
  features: Record<string,Record<string,[string,number]>>
}

export function contextMatcher(model: Model) {
  const stop = new Set(model.stop)
  const suffix = new RegExp(model.suffix, 'u')
  return (word: string, before: string, after: string) => {
    const index = model.features[word]
    if (!index) return
    const tokens = [
      ...(before.match(/[가-힣]+/gu) ?? []).slice(-6),
      ...(after.replace(/^[가-힣]*/u,'').match(/[가-힣]+/gu) ?? []).slice(0,6),
    ]
    const selected = new Map<string,string>()
    let origin = '', score = 0
    for (const token of tokens) {
      if (token.length < 2 || stop.has(token)) continue
      const cut = token.replace(suffix,'')
      const stem = cut.length < 2 ? token : cut
      const key = stem.slice(0,2)
      if (selected.has(key) || stop.has(stem) || stop.has(key)) continue
      const cue = index[key]
      if (!cue) continue
      if (origin && origin !== cue[0]) return null
      origin = cue[0]
      score += cue[1]
      selected.set(key,stem)
    }
    if (selected.size < 2 || score < 16) return
    return {origin,clue:[...selected.values()].slice(0,3).join(' · '), learned:true}
  }
}
