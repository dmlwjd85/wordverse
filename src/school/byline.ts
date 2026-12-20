// Only use a printed form when it is an entire registered candidate for this word.
export function printed(right:string, choices:ReadonlyArray<readonly [string,...unknown[]]>) {
  const raw=/^[\s\u200b]*[（(【[]\s*(?:한자\s*[:：]\s*)?([㐀-鿿豈-﫿]{1,10})\s*(?=[)）】\],，、:：;；/·])/u.exec(right)?.[1]
  if(!raw)return
  const canonical=(s:string)=>s.normalize('NFC').replace(/[牀為敎强眞絕隷鄰]/gu,c=>'床爲教強真絶隸隣'['牀為敎强眞絕隷鄰'.indexOf(c)])
  const norm=canonical(raw)
  return choices.find(([h])=>canonical(h)===norm)?.[0]
}
