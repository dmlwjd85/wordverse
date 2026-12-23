// Local grammatical evidence has priority over topic and co-occurrence counts.
// Test the complete ending. A noun followed by a spaced counter (유리 한 장)
// is not an adjective. Keep the ending outside the coloured offsets.
const adjective = new Map([
  ['정교','精巧'], ['유리','有利'], ['불리','不利'], ['일정','一定'], ['편리','便利'],
  ['분명','分明'], ['공평','公平'], ['충분','充分'], ['안전','安全'], ['이상','異常'],
  ['유용','有用'], ['중요','重要'], ['가능','可能'], ['불편','不便'], ['정확','正確']
])
const form=/^(?:한|한가(?:요)?|한지(?:도)?|한데도|한가보다|한지는|한지를|할|할수록|할지|할까(?:요)?|할까요|할지도|할텐데|함(?:이|을|은|에도)?|하(?:다|게|게도|게끔|니|니까|다는|다고|다고는|다며|다면서|더라도|던|지만|지|면|며|면서|므로|여|여서|여도|였(?:다|던|고|습니다)|고|거나|겠(?:다|지만|지|죠|어요|습니다|네요)|려면|다면|다고요|다면야|였으며|였습니다|였어요|였지만|였으나|였을|다니|다는지|거든(?:요)?|도록|기로|기|기는|기도)|합(?:니다|니까)|했(?:다|던|고|으나|지만|어|어요|습니다|는데|으며|을(?:까(?:요)?|지)?|나요|더라|었(?:다|어요))|해(?:요|서|도|야|야만|야지|졌(?:다|어요|습니다)|지(?:다|는|면|고|도록|려면|니|기|면서|게)|져(?:요|서)?|진|질|진다|집니다)?|한데(?:요)?|하네요|하다고요|하잖아(?:요)?|하군요|했죠)$/u
const separation=/^(?:되(?:다|어|어서|고|면|는|지|었(?:다|고|어요|습니다)|며|겠지|도록)|된|될|됨|된다|돼(?:서|요)?|됐(?:다|어요|습니다)|됩(?:니다|니까)|시키(?:다|고|는|면)|시킨|시켰다)$/u
export function additionalEnding(word:string,suffix:string){
  if(/^(?:촉각|미각|후각|청각|시각|감각|심리|상징|비유|논리|수학|물리|윤리|시대|역사|공간|사회|과학|경제|예술|문학|정치|지리)$/.test(word)&&/^적(?:인|으로|으로도|으로는|이다|이며|이고|이라|이라는|일|이다)?$/.test(suffix))return true
  if(/^(?:했다고|하였다고|한다고|했다고도|됐다고|된다고|하기로|하면서도|하겠다고|했는데|했다며|했다는|했지만|했다가|하자마자|했을|시켰다고)$/.test(suffix)&&!/^(?:수상|나의|너의|저의)$/.test(word))return true
  return (adjective.has(word)&&form.test(suffix)) || (word==='유리'&&separation.test(suffix))
}
export function localSense(word:string,left:string,right:string){
  const suffix=/^[가-힣]+/u.exec(right)?.[0]??''
  if(word==='유리'){
    if(/^\s+한\s*(?:지역|조건|환경|상황|위치|입장|곳|방향|방법|전략|편|쪽|지형|기후|점|경우|구조|분야|측면|선택|방식)/u.test(right))return '有利'
    if(separation.test(suffix))return '遊離'
    if(/^(?:한|하다|하는|하여|시켜|했|해)/u.test(suffix) &&
       /(?:원소|화합물|이온|분자|수소|산소|기체|금속|염소|전하|물질)(?:을|를)\s*$/u.test(left))return '遊離'
    if(/^(?:와|를|로|가|는|에|의|도|만|하고)?\s*(?:(?:한|두|세)\s*(?:장|조각|컵|판)|조각|파편|컵|창문|제품|재질|공예|구슬|재활용|세공|닦|깨|금이\s*가|만든|만들)/u.test(right) ||
       /(?:투명한|강화|깨진|두꺼운|얇은|불투명한)\s*$/u.test(left)&&!form.test(suffix))return '琉璃'
  }
  // Transitive 유용하다 (misappropriate money) is not adjective 有用.
  if(word==='유용'&&/(?:예산|자금|돈|공금|기금|비용|회비|보조금)(?:을|를)\s*$/u.test(left))return '流用'
  if(!form.test(suffix))return
  if(suffix==='하고' && word==='유리'){
    if(/^\s*(?:나무|금속|종이|플라스틱|도자기|철|고무|돌|알루미늄|비닐|벽돌|거울|창문|유리병|유리잔)/u.test(right.slice(2)))return '琉璃'
    if(/(?:이|가|은|는|에|에는|에선|에게|보다|도록|더|매우|특히|아주|훨씬|가장|비교적)\s*$/u.test(left))return '有利'
  }
  if(suffix==='하고' && !/(?:유리|불리|일정|편리|충분|안전|공평|분명|정확|중요|필요|불편|빠르|좋|신속|경제적|간편|유익|저렴|친절|쾌적|효율적|쉬운|풍부)/u.test(right.slice(2,14)))return
  return adjective.get(word)
}
