// Each before/after stops at a sentence boundary or the next occurrence.
// Use the complement of this predicate before broader page associations.
type Evidence = {origin:string, cue:string, gloss?:string}
const rule=(origin:string,cue:string,gloss?:string):Evidence=>({origin,cue:cue.trim(),gloss})
export function nearbySense(word:string,l:string,r:string,following=''):Evidence|undefined{
  let m
  switch(word){
    case '보수':
      if(/(?:^|[^0-9])(?:1|2|9|10)\s*의\s*$/u.test(l) &&
          !/^(?:적|주의|파|당)|정당|선거|수리|공사|연봉|지급/u.test(r))return rule('補數','수의 보수')
      if(/이진수|십진수|진법|비트열|뺄셈|음의 정수/u.test(l+' '+r)&&!/^(?:적|주의|파|당)/u.test(r))return rule('補數','수의 표현')
      break
    case '공부':
      if(/^(?:하|했|할|한|합|해|시켜|시킨|를\s*(?:하|했|시작|해|마치|열심히))/u.test(r)||
          /(?:수학|영어|국어|한자|시험|학교|열심히|혼자서)\s*$/u.test(l))return rule('工夫','배우다')
      if(/지적공사|등기부|지적도|토지대장|토지 대장|토지의|등기소|지적\s*$/u.test(l))return rule('公簿','공적 장부')
      break
    case '급수':
      if(/수열|부분합|수렴|발산|등비|무한급수|무한히 더/u.test(l+' '+r))
        return rule('級數','수열','수열의 항을 차례대로 더한 식. 무한급수의 합은 부분합이 어떤 값에 가까워지는지로 정합니다.')
      break
    case '수렴':
    case '발산':
      if(/수열|급수|부분합|극한값|함숫값/u.test(l+' '+r)&&!/의견|여론|요구|에너지|스트레스/u.test(l+' '+r))
        return word==='수렴'?rule('收斂','극한','수열이나 함수의 값 등이 일정한 값에 한없이 가까워지는 일.'):
          rule('發散','극한','수열이나 함수의 값 등이 하나의 유한한 값에 가까워지지 않는 일.')
      break
    case '경도':
      if(/위도|자오선|동경|서경|지구본|본초|좌표/u.test(l+' '+r))return rule('經度','위치')
      if(/광물|다이아몬드|긁|단단|모스|재료|강철/u.test(l+' '+r))return rule('硬度','단단함')
      break
    case '경시':
      if(/^\s*대회/u.test(r))return rule('競試','대회')
      if(/^(?:하|되|했|한|된)/u.test(r))return rule('輕視','경시하다')
      break
    case '전기적':
      if(/전하|전류|회로|도체|물질|전압|전기장|절연|신호|성질|특성/u.test(l+' '+r))return rule('電氣的','전기')
      break
    case '활동지':
      if(/독립운동|야생|활동하던|주요 활동|서식지|본거지/u.test(l+' '+r))return rule('活動地','지역')
      break
    case '포기':
      if(/^(?:하|한|할|했|합|해)/u.test(r))return rule('抛棄','포기하다')
      break
    case '평형':
      if(/평수|아파트|주택|분양|전용면적/u.test(l+' '+r))return rule('坪形','주거 면적')
      if(/작용|물리|화학|힘의|평형|무게|온도|열역학|균형|상태/u.test(l+' '+r))return rule('平衡','균형')
      break
    case '유화':
      if(/세제|섞|작은 방울|마요네즈|계면|분산/u.test(l+' '+r))return rule('乳化','액체')
      if(/화가|그림|물감|화폭|캔버스|전시회/u.test(l+' '+r))return rule('油畵','그림')
      break
    case '감독원':
      if(/금융|기관|은행|증권/u.test(l+' '+r))return rule('監督院','기관')
      if(/배치|사람|담당자|현장|임명/u.test(l+' '+r))return rule('監督員','사람')
      break
    case '전기':
      if((m=/^(?:가|는|도|를|의|에)?\s*(?:끊[기겨겼]|나갔|들어오|통하|흐르|흘|절약|공급|차단|충전|감전|생산|사용량|요금|회로|에너지|콘센트|저항|전도)/u.exec(r)))return rule('電氣',word+m[0])
      if((m=/^(?:를|도|는)\s*(?:한\s*권\s*)?(?:읽|집필|썼|쓴|써서|출판|출간|빌리|빌렸|펴냈)/u.exec(r)))return rule('傳記',word+m[0])
      if((m=/(?:위인|인물|독립운동가|과학자|세종대왕|작가|화가|영웅)(?:의|에 관한)\s*$/u.exec(l)))return rule('傳記',m[0]+word)
      if((m=/(?:고려|조선|삼국 시대|구석기|신석기|중세|통일 신라)\s+$/u.exec(l)))return rule('前期',m[0]+word)
      break
    case '의사':
      if((m=/(?:안중근|윤봉길|이봉창|독립운동가)\s*$/u.exec(l)))return rule('義士',m[0]+word)
      if((m=/(?:장래\s*희망|꿈)(?:은|이|으로)\s*(?:[가-힣]+과\s+)?$/u.exec(l)) ||
         (m=/(?:담당|주치|병원|외과|내과|소아과|치과|진료|한의원|가정의학과|응급실)\s+$/u.exec(l)))return rule('醫師',m[0]+word)
      if((m=/^(?:들)?(?:가|는|에게|께|와|로|를)?\s*(?:환자|진단|진료|수술|치료|처방|청진기|회진|진찰|간호사|되어|되고 싶|되겠|되었)/u.exec(r)))return rule('醫師',word+m[0])
      if((m=/^(?:를|가|는|도|에)?\s*(?:밝히|밝혔|표현|나타내|전달|확인|표시|존중|반영)/u.exec(r)))return rule('意思',word+m[0])
      break
    case '기사':
      if((m=/(?:택시|운전|배달|버스|화물차|트럭|택배|구급차|지게차)\s*$/u.exec(l)))return rule('技士',m[0]+word)
      if((m=/(?:신문|잡지|사설|인터넷|보도|기획|머리|뉴스|읽은|쓴|작성한|실린|보도한|게재한)\s+$/u.exec(l)))return rule('記事',m[0]+word)
      if((m=/^(?:를|도|가|는|에|로)?\s*(?:읽|게재|실렸|실리|작성|보도|검색|스크랩|인용|검토|제목|내용|본문|댓글|링크|공유|요약)/u.exec(r)))return rule('記事',word+m[0])
      if((m=/^(?:가|는|에게)\s*(?:버스|택시|운전|승객|핸들|차를\s*몰)/u.exec(r)))return rule('技士',word+m[0])
      if((m=/(?:프로\s*바둑|바둑|프로\s*기전)\s*$/u.exec(l)))return rule('棋士',m[0]+word)
      break
    case '시장':
      if(/^(?:이|은|도)\s*(?:전통\s*|재래\s*)?$/u.test(r)&&/^시장(?:에서|을|에\s)/u.test(following))return rule('市長',word+r+'시장')
      if((m=/(?:재래|전통|수산|농산물|도매|소매|벼룩|주식|증권|금융|외환|채권|부동산|노동|자본|세계|국제|소비|유통)\s+$/u.exec(l)))return rule('市場',m[0]+word)
      if((m=/^(?:에서|에|을)\s*(?:장[을보]|물건|생선|채소|반찬|과일|장을|상인)/u.exec(r)))return rule('市場',word+m[0])
      if((m=/^(?:이|은|의|으로|을)?\s*(?:선거|후보|당선|취임|공약|시의회|시청|시민들|축사|사퇴|재선|임기)/u.exec(r)))return rule('市長',word+m[0])
      break
    case '수학':
      if((m=/^(?:을|이|도|과|과의|의|은)?\s*(?:배우|배운|배울|배웁|배웠|가르치|공부|시간|선생님|수업|학원|교과서|문제|시험|성적|점수|실력|경시|기호|개념|공식|연산|영어|과학)/u.exec(r)))return rule('數學',word+m[0])
      break
    case '연기':
      if((m=/^(?:가|는|를|로)?\s*(?:피어|자욱|솟|마시|뿜|들이마|나기\s*시작)/u.exec(r)))return rule('煙氣',word+m[0])
      if((m=/^(?:되|돼|됐|시[키켰])/u.exec(r)))return rule('延期',word+m[0])
      if((m=/(?:계획|행사|회의|일정|경기|예정일|개봉|출장|공연)(?:을|를|이|가|은|는)\s*(?:다음\s*주로|내일로|잠시|무기한)?\s*$/u.exec(l))&&/^(?:되|하|한|해|했)/u.test(r))return rule('延期',m[0]+word)
      if((m=/(?:배우|주연|신인|조연|주인공)(?:의)?\s+$/u.exec(l)))return rule('演技',m[0]+word)
      break
    case '사과':
      if((m=/^하고\s*(?:배|포도|귤|바나나|복숭아|수박|딸기)(?:를|와|도|만|가|$|\s)/u.exec(r)))return rule('沙果',word+m[0])
      if((m=/^(?:를|가|는|도)?\s*(?:한\s*개|두\s*개|한\s*상자|깎[아는았]|베어|따서|먹[어었는]|씻|과수원|껍질|주스)/u.exec(r)))return rule('沙果',word+m[0])
      if((m=/^(?:합니|했|하겠|하세|해요|하라|드립|드려|해\s*달|한다|해야)/u.exec(r)))return rule('謝過',word+m[0])
      break
    case '수면':
      if((m=/^\s*(?:위|아래|밑|가까이)(?:로|에|에서|를|의|까지|$|\s)/u.exec(r)))return rule('水面',word+m[0])
      if((m=/^\s*(?:시간|부족|장애|패턴|습관|주기|상태)/u.exec(r)))return rule('睡眠',word+m[0])
      break
    case '기관':
      if((m=/(?:국가|공공|행정|수사|금융|교육|연구|의료|공인|정부|전문|감독|담당)\s*$/u.exec(l)))
        return rule('機關',m[0]+word,'일정한 목적을 위해 일을 맡아 하는 조직이나 단체.')
      break
    case '분자':
    case '반사':{
      const senses=word==='분자' ? [
        ['分子',/(?:분수|분모|약분|통분|진분수|가분수|대분수|분수선)/gu,'분수에서 가로선 위에 쓰는 수.'],
        ['分子',/(?:물질|원자|입자|산소|수소|질소|이산화탄소|화학|(?:^|\s)물\s)/gu,'물질의 성질을 지닌 입자. 원자들이 결합해 이루어집니다.']
      ] as const : [
        ['反射',/(?:거울|빛|파동|광선|광학|빛살|입사|굴절|레이저)/gu,'빛이나 소리 같은 파동이 물체에 부딪혀 되돌아오는 현상.'],
        ['反射',/(?:자극|척수|무릎|신경|동공|무조건|조건\s*반응)/gu,'자극을 받으면 의식하지 않아도 몸이 곧바로 반응하는 일.']
      ] as const
      const evidence=senses.flatMap(([h,re,g])=>[l,r].flatMap((s,side)=>[...s.matchAll(re)].map(t=>({
        d:side?t.index:s.length-t.index-t[0].length, reading:rule(h,t[0],g)
      })))).filter(e=>e.d<15).sort((a,b)=>a.d-b.d)
      const best=evidence[0]
      if(best&&!evidence.some(e=>e.d===best.d&&e.reading.gloss!==best.reading.gloss))return best.reading
    }
  }
}
export function nativeUse(w:string,suffix:string,l:string,r:string){
  if(w==='포일'&&!/포수|야구|주자|투구|진루|투수|捕逸/u.test(l+' '+r))return true
  if(w==='포기'&&/(?:배추|상추|풀|꽃|모종|나무|김치|화초|[0-9]+|한|두|세|네|다섯|여섯)\s*$/u.test(l)&&!/^(?:하|한|할|했|해)/u.test(r))return true
  if(w==='비치'&&/^(?:는|고|면|던|며|지|니|다|기|게|어|겠습니다|지만|겠습니다만)$/u.test(suffix))return true
  if(w==='살기'&&/^(?:에|가|도|는|엔|를)?\s*(?:좋|나쁘|편|어려|힘|알맞|적합|위해|싫|쉽|시작|불편|유리|바라|행복|쾌적)/u.test(r))return true
  if(w==='수도'&&/(?:을|할|될|볼|쓸|줄|올|갈|먹을|없을|있을|만날|다닐|살|낼|일|볼|알|못할|걸릴|모를|만들|지낼|나올|떠날|바뀔|다를|넘칠|걸을|좋을|높을|낮을|내릴)\s+$/u.test(l)&&/^(?:\s+)(?:있|없|있었|없었|모르)/u.test(r))return true
  return false
}
