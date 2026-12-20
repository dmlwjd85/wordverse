import raw from './data/encyclopedia.json?raw'
// Korean encyclopedia annotations carry different priors from conversational text.
// Never apply this prior to navigation labels, ordinary news or bare lookups.
const counts=JSON.parse(raw) as Record<string,Record<string,[number,string]>>
export function encyclopediaSense(word:string, local:Map<string,number>, levels:Map<string,number>[]) {
  const rows=counts[word]
  if(!rows)return
  let total=0, best=0, next=0, answer=''
  for(const [h,[n,terms]] of Object.entries(rows)) {
    total+=n
    let points=Math.log(n+1)
    for(const t of terms?terms.split(' '):[]){
      if(local.has(t))points+=1.8
      else if(levels[0]?.has(t))points+=.55
    }
    if(points>best){next=best;best=points;answer=h}
    else next=Math.max(next,points)
  }
  if(best-next>=.55 && rows[answer]?.[0]>=2 && total>=3)return answer
}
