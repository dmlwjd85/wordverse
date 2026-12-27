import { malbitKey } from '../malbitKeys'
import order from './meaning-order.json'

// Matched against all 3,574 keys in approved snapshot v1. The original
// within-reading sequence includes the existing tie breaks. Never derive a
// rank from presentation order, from the word, or from a card's game tier.
const ranks: Readonly<Record<string,number>> = order
export function meaningOrder(key:string): number | undefined {
  if ([...key].length!==2) return
  const normalized=key.normalize('NFC')
  return ranks[normalized] ?? ranks[malbitKey(key[0],key[1])]
}
export function displayMark(grade:number, rank?:number) {
  if (!Number.isInteger(grade) || grade<1 || grade>10) return null
  // Unranked or newly reassigned gold is still gold. Never infer extra stars.
  const known=rank!==undefined && Number.isSafeInteger(rank) && rank>0 && Math.min(rank,10)===grade
  const stars=grade===9?1:grade===10?(known?Math.min(3,rank!-9):1):0
  const tone=grade===9?'은빛':grade===10?'금빛':''
  const symbol=stars?(grade===9?'✦':'★'.repeat(stars)):''
  const description=stars?tone+' 별 '+stars+'개'+(known?' · 같은 음에서 '+rank+'번':''):''
  return { grade, rank:known?rank:undefined, stars, tone, symbol, description }
}
export function markFor(key:string,grade:number) {
  return displayMark(grade,meaningOrder(key))
}

export function senseAttrs(key:string|undefined, grade:number){
  const mark = key && grade >= 9 ? markFor(key,grade) : null
  return mark?.stars ? {
    'data-bichum-stars':mark.symbol,
    'data-bichum-order':mark.rank,
    'aria-description':mark.description,
  } : {}
}
