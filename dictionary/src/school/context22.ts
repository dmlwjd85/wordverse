import {nearbySense} from './nearby'
import {localSense} from './usage'
import {lessonHint} from './lesson'
import {printed} from './byline'
import {encyclopediaSense} from './encyclopedia'
// Offline sense ranking. Inner context takes priority over outer context.
// A recommendation can reorder registered choices, never approve a new colour.
import raw from './data/context22.json?raw'
import type { Hit } from './index'
type MapOf<T>=Record<string,T>
const db=JSON.parse(raw) as {
  topic:MapOf<string>,expert:MapOf<MapOf<[string,string[]]>>,
  news:MapOf<string>,typical:MapOf<string>,assoc:MapOf<MapOf<string>>
}
export const extraSenses:Record<string,[string,string,string][]>={
"개국": [["個國", "보충 어휘", "나라의 수를 세는 단위."]], "수원": [["水原", "보충 어휘", "경기도에 있는 도시의 이름."]], "제주": [["濟州", "보충 어휘", "우리나라 남쪽에 있는 섬이나 그 지역을 이르는 지명."]], "동구": [["東區", "보충 어휘", "행정구역인 구의 이름."]], "정교": [["精巧", "보충 어휘", "솜씨나 짜임새가 정밀하고 뛰어남."]],
"삼성": [["三星", "보충 어휘", "한국의 기업 집단 이름. 이 기업이 운영하는 스포츠 팀 이름으로도 쓰인다."]], "천명": [["千名", "보충 어휘", "사람 수를 천 명 단위로 세어 나타낸 말."]], "천안": [["天安", "보충 어휘", "충청남도에 있는 도시."]],
  경기:[['京畿','지리','서울을 둘러싼 지역. 오늘날 경기도를 줄여 부르는 말.']],
  기사:[['棋士','체육','바둑이나 장기 두는 일을 전문으로 하는 사람.']],
  시가:[['始價','경제','거래가 시작될 때 맨 처음 매겨진 가격.']],
  분기:[['分岐','정보','하나의 길이나 진행 과정이 여럿으로 갈라지는 일.']],
  회전:[['回轉','과학','어떤 축을 중심으로 도는 운동. 물건이나 자금이 돌고 도는 일.']],
}
type Terms=Map<string,number>
export type PageContext={levels:Terms[],headline?:boolean,article?:boolean,lesson?:boolean,school?:boolean,encyclopedia?:boolean,annotations?:Map<string,string>}
const tokens=(s:string)=>s.match(/[가-힣]{2,}/gu)??[]
export function profile(text:string) {
  const terms:Terms=new Map()
  for(const t of tokens(text.slice(0,24000))){
    const k=t.slice(0,2)
    terms.set(k,Math.min(3,(terms.get(k)??0)+1))
  }
  return terms
}
const associations=new Map<string,Map<string,Set<string>>>()
function examples(word:string) {
  if(!associations.has(word)){
    const rows=Object.entries(db.assoc[word]??{}).map(([h,k])=>[h,new Set(k.split(' '))] as const)
    associations.set(word,new Map(rows))
  }
  return associations.get(word)!
}
function distinctive(s:Map<string,number>,limit:number,margin:number) {
  const [a,b]=[...s].sort((a,b)=>b[1]-a[1])
  return a && a[1]>=limit && a[1]-(b?.[1]??0)>=margin ? a[0] : undefined
}
function pageSense(w:string, map:Terms) {
  const rows=db.expert[w]
  if(!rows||map.size===0)return
  const scores:Terms=new Map(),domains:Terms=new Map()
  for (const [k,n] of map){
    if(k===w.slice(0,2))continue
    const theme=db.topic[k]
    if(theme)domains.set(theme,(domains.get(theme)??0)+Math.min(2,n))
  }
  const dominant=distinctive(domains,2,1)
  for (const [h,[theme,cues]] of Object.entries(rows)){
    let points=theme&&theme===dominant?2.2:0
    const once=new Set(cues.map(c=>c.slice(0,2)))
    for (const k of once) if(k!==w.slice(0,2)&&map.has(k))points+=1.2
    scores.set(h,points)
  }
  return distinctive(scores,2.1,1)
}
// Broad genre preferences are weaker than actual collocations or article topics.
const prose:MapOf<string>={
  검사:'檢査',경기:'競技',공사:'工事',기술:'技術',사상:'思想',기사:'記事',동기:'動機',
  전기:'電氣',의사:'醫師',정상:'正常',정의:'定義',사고:'事故',사전:'事前',사실:'事實',
  문화:'文化',역사:'歷史',부상:'負傷',기간:'期間',사회:'社會',기구:'機構',기관:'機關',
  제도:'制度',지방:'地方',자신:'自身',시장:'市場',거래:'去來',인상:'印象',구조:'構造',
  일대:'一帶',수도:'首都',기상:'氣象',전면:'全面',보도:'報道',주식:'株式',음성:'音聲',
  지원:'支援',지도:'指導',사료:'史料',국가:'國家',기초:'基礎',일반:'一般',기회:'機會',
  동의:'同意',사유:'事由',개인:'個人',대상:'對象',공기:'空氣',공통:'共通',의식:'意識',
  지구:'地球',발표:'發表',이성:'理性',성장:'成長',관리:'管理',공유:'共有',세대:'世代',
  정보:'情報',정부:'政府',조정:'調整',기업:'企業',전쟁:'戰爭',원인:'原因',강도:'強度',
  방식:'方式',과거:'過去',행사:'行事',일부:'一部',주장:'主張',소비:'消費',조사:'調査',
}
const headlineDefault:MapOf<string>={...prose,...db.news,동정:'動靜',인도:'印度',경기:'競技',공모:'公募',조정:'調整',의사:'醫師',수입:'輸入',수상:'受賞',수사:'搜査',인수:'引受',선발:'選拔',관리:'管理',장관:'長官'}
function form(w:string,l:string,r:string){
  const nearby=l+' '+r
  if(w==='인도' && /범죄|인도받|용의자|조선소|선박|해양|인도식|여객기|항공기|주문|수주|납품|인수|판결|피의자|피고인|신병|체포|이송|혐의|송환|물품|건조|무기|공급|인도해|고객/.test(nearby) && !/인도(?:의|에서|와|가) |총리|중국|아시아|뉴델리/.test(nearby))return '引渡'
  if(w==='선발' && /(?:국가대표|인력|인재|대표팀|인원|위원|최종|신규)\s*(?:를|을)?\s*$/.test(l))return '選拔'
  if(w==='공사' && /공기업|정부|경영평가|공공기관|한국전력|코레일|한국도로|사장직|공단|노조|정규직|비정규직/.test(nearby) && !/시공|도급|수주|건설|착공|전기|현장|토목|보수|준공/.test(nearby))return '公社'
  if(w==='지원' && /봉사|기업|비용|장려금|기부|예산|수혜|캠페인|지원금|대상|복지|저소득|장비|취약|소상공인|장학금/.test(nearby) && !/지원서|입사|원서|모집|채용|지원했/.test(l+w+r))return '支援'
  if(w==='의원' && /(?:어의|궁중|진맥|왕실|치료|진찰|진료|환자|약초|병을)/.test(nearby))return /(?:개원|진료소|병원|의료기관|동네|의원에)/.test(nearby)?'醫院':'醫員'
  if(w==='제도' && /태평양|대서양|열도|군도|섬들|섬을|섬이|섬으로|남태평양|인도양|대륙|최북단|해협|무인도|해역|산호초/.test(nearby))return '諸島'
  if(w==='사유' && /사유재산|사유지|소유|private|공유지|국유|공유재산/i.test(nearby))return '私有'
  if(w==='조정' && /환관|왕실|왕에게|조선|신하|신료|황제|임금님|벼슬|임금이|세자|관직/.test(nearby))return '朝廷'
  if(w==='사고' && /(?:비판적|체계적|논리적|합리적|과학적|창의적|추상적|유연한)(?:인)?\s+$/.test(l))return '思考'
  if(w==='사고' && /비판적|체계적|논리적|합리적|과학적|창의적|유연한|철학|사고력|고정관념|단순하|추상적|사유|철학자|능력|방식/.test(nearby) && !/피해|교통|추락|화재|운전|부상|위험|예방|구조|사망/.test(nearby))return '思考'
  if(w==='강도' && /도적|강도질|흉기|강탈|훔치|훔쳐|절도|강도단|체포|검거|강도범|범인|범죄|형벌|십자가형/.test(nearby))return '強盜'
  if(w==='자신' && /^(?:을|이|도|은)?\s*(?:잃|얻|갖|가[지졌]|있|없|생|보이|키우|회복)/.test(r))return '自信'
  if(w==='기상' && /^(?:하고|하자마자|했|해요|한 |\s+(?:후|직후|시간|알람|시각|나팔|점호))/.test(r))return '起床'
  if(w==='감사' && (/(?:에게|께|한테|진심으로|깊은|거듭|너무|정말)\s*$/.test(l)||/^(?:하|드|의\s*(?:뜻|인사|말|마음)|합니|해|했|한|하|\s*(?:인사|표시|편지|선물))/.test(r)))return '感謝'
  if(w==='장관' && /풍경|경치|펼쳐|절경|가을|노을|풍광|억새|벚꽃|단풍|절정|눈꽃|일출|은빛|장엄|아름다운/.test(nearby))return '壯觀'
  if(w==='기관' && /(?:공공|정부|유관|연구|공인|행정|과학|의료|금융|인증|감독|교육|국가|사법|수사)\s*$/.test(l))return '機關'
  if(w==='검사' && /(?:담당|부장|특임|수석|현직|신임|검찰|차장|주임|검찰청|지검|고검|평검사)\s*$/.test(l))return '檢事'
  if(w==='경기' && /^\s*(?:광주|용인|여주|수원|의정부|화성|성남|안양|의왕|군포|이천|부천|동두천|하남|고양|남양주|평택|안성|가평|구리|양평|포천|파주|안산|광명|김포|시흥)(?:[시군구]|\s|$)/.test(r))return '京畿'
  if(w==='경기' && /(?:[0-9]+|축구|농구|배구|야구|스포츠|결승|친선|원정|프로|본선|예선)\s*$/.test(l))return '競技'
  if(w==='시장' && /(?:전|현|초대|역대|신임|서울|인천|부산|수원|전직|현직|민선)\s+$/.test(l) && !/규모|가격|거래|골목|상인|장사/.test(r))return '市長'
  if(w==='시장' && /^(?:을|으로)\s*(?:지냈|역임|선출|당선)/.test(r))return '市長'
  if(w==='선발' && /(?:명|인원|인재|직원|공무원|학생|교사|인력|연구원|수험생|신입생|참가자|지원자)\s*(?:을|를)?\s*$/.test(l))return '選拔'
  if(w==='선발' && /(?:등판|투수|야구|프로|축구|라인업|출전|출장|감독|경기|올림픽|국가대표|구단|예고|선수|마운드|호투|리그|필승|승리)/.test(nearby))return '先發'
  if(w==='구조' && /(?:명|인질|전원|실종자|생존자|탑승자|등산객|조난자|시민|주민|승객|동물|고양이|반려견|사람)(?:을|를)?\s*$/.test(l))return '救助'
  if(w==='대상' && /(?:공모전|경연|예술|시상식|영화제|가요|연예|연기|대회|시상|사진전|부문|문학상)\s*$/.test(l))return '大賞'
  if(w==='기사' && /(?:통학|대리|배달|차량|택시|화물|운송|택배|승합차|버스|운전|대리운전)\s*$/.test(l))return '技士'
  if(w==='의식' && /성찬|제례|종교|제사|예배|거행|장례|치르|세례|제의/.test(nearby))return '儀式'
  if(w==='전기' && /(?:기관차|전압|교류|전류|모터|직류|전하|발전소|배터리|자동차|공급망)/.test(nearby))return '電氣'
  if(w==='공모' && /혐의|검찰|경찰|배임|횡령|불법|사기|체포|용의|구속|피의자|범행|공범/.test(nearby))return '共謀'
  if(w==='사과' && /사죄|공식|진심|요구|촉구|수용|거부|피해|발언|논란|보상|사망|고개|유감/.test(nearby) && !/농가|과일|재배|나무|수확/.test(nearby))return '謝過'
  if(w==='지원' && /(?:만원|억원|긴급|추가|대책|금융|현금|예산|재정|자금|보조금|장학금|금액|정부|확대|기금|돕기|교통비|재난|기술|서비스|소득|급식|후원|비용|복구|호환|중단|종료)/.test(nearby))return '支援'
  if(w==='자신' && /^(?:의|을|만의|들이|들도|부터|에게|과|도|이에|이\s+[^없있])/.test(r) && !/^(?:을|이)?\s*(?:잃|얻|갖|가[지졌]|있|없|생|보이|키우|회복)/.test(r))return '自身'
  if(w==='사실' && (/(?:다는|라는|그|한)\s*$/.test(l)||/^(?:은|상|이|을)\s*(?:확인|알|밝히|발견|인정)/.test(r)))return '事實'
  if(w==='연기' && /(?:역을|배역|주인공|역할|주연|분해|배우|열연|연출|드라마|영화)/.test(l) && !/개봉|상영|일정/.test(l))return '演技'
  if(w==='기간' && /(?:짧은|오랜|긴|걸린|오랫|연장|예상|법정|정해진|이용|사업|상당|이전|임시|같은|지정|운영|계약|한정|재임|해당)\s+$/.test(l))return '期間'
  if(w==='정상' && /^(?:으로|을)\s*(?:돌아|회복|되찾|바꾸|복귀)/.test(r))return '正常'
  if(w==='조정' && /가격|시간|일정|금리|예산|기한|단계|한도|수준|변경|인하|인상|인원|등급|요금|노선|제한/.test(nearby))return '調整'
  if(w==='사전' && /^(?:을|에서|으로|도|이|은)?\s*(?:펼|넘겨|찾|뒤지|뒤졌|펴 |펴서|두껍|읽|두툼|검색|등재)/.test(r))return '辭典'
  if(w==='검사' && /^(?:가|는|도|들[이은])\s*(?:직접|기소|구형|구속|신문|심문|공소|영장|피의자|피고인|재판|형을|압수수색|증거)/.test(r))return '檢事'
  if(w==='경기' && /^(?:가|는|를|에|의)?\s*(?:연기|우천|취소|승리|출전|이겼|마쳤|치러|치렀|관람|경쟁|시작|응원|참가|종료)/.test(r))return '競技'
  if(w==='경기' && /^(?:가|를)\s*(?:일으|일어|일으켰|떨|일었|들렸|났)/.test(r))return '驚氣'
  if(w==='인상' && /^(?:을|이|에)?\s*(?:찌푸리|썼|험악|쓰며)/.test(r))return '人相'
  if(w==='의사' && /^(?:를|가|에|와|는)?\s*(?:밝|전하|전했|표현|존중|묻|물었|물어|나타|표시|있|없|결정|소통)/.test(r))return '意思'
  if(w==='의사' && /(?:사퇴|반대|참여|참가|후보|출마|동의|거부|영입|구매|본인|당사자|진학|입단|사임|재계약|이적|수용)\s*$/.test(l))return '意思'
  if(w==='주식' && /^(?:은|이|을|으로|인|에)?\s*(?:쌀|밥|곡식|옥수수|감자|먹|빵)/.test(r))return '主食'
  if(w==='전기' && /^(?:를|를\s*한\s*권)\s*(?:읽|집필|썼|쓴|쓰|펴냈|출간|빌렸)/.test(r))return '傳記'
  if(w==='일대' && /^\s*(?:사건|전환|혁명|위기|변화|혁신|파문|결단|결심|기회|전기|쾌거|행운|충격|장관|혼란|반전)/.test(r))return '一大'
  if(w==='시각' && /(?:오전|현지|당시|현재|해당|늦은|이른|같은|이|한국|발생|도착)\s+$/.test(l))return '時刻'
  if(w==='연기' && /^(?:했|하|해|할|한|되|된|돼|됐)/.test(r) && /(?:연습|시합|일정|개최|대회|경기|공연|발표|시험|개학|투표|출발|개막|회의|행사|선거|공개|일자|상영|납부|날짜|재판|제출|기한|출시|출근|등교|우천|내일|다음주)/.test(l))return '延期'
  if(w==='대상' && /^(?:으로|자|에게|을\s*(?:확대|선정|선별)|이\s*되|에\s*포함)/.test(r))return '對象'
  if(w==='조사' && /^(?:한|했|해|할|하|되|된|됐|에\s*따르|\s*(?:대상|결과|착수|진행|방법))/.test(r))return '調査'
  if(w==='이상' && /^(?:이|을|이\s+)?\s*(?:기후|기온|고온|증상|증세|현상|감지|신호|징후|없|있|발견)/.test(r))return '異常'
  if(w==='인사' && /(?:고위|정계|정치권|야권|여권|유명|저명|친분이 있는|주요|각계|각계각층|핵심)\s+$/.test(l))return '人士'
  if(w==='수상' && /^(?:했|해요|한다|자|작|소감)/.test(r))return '受賞'
  if(w==='사과' && /^(?:하|했|해|드리|드렸|를?\s*촉구)/.test(r))return '謝過'
  if(w==='시장' && /^(?:님|직|실|\s*선거|\s*후보)/.test(r))return '市長'
  if(w==='보수' && /^(?:적|주의|파)/.test(r))return '保守'
  if(w==='회전' && /바퀴|회오리|물체|속도|축을|모터|기계|선회|기어|각도|반경|방향|돌아|원판|지구/.test(l+' '+r))return '回轉'
  if(w==='경기' && /^(?:도\s+|\s*(?:북부|남부|동부|서부|지역|수원|성남|고양시|용인|부천|안산|파주|평택))/.test(r))return '京畿'
  if(w==='지원' && /(?:대학|학과|회사|전형|채용|모집|기업|공모전)에\s*$/.test(l))return '志願'
  if(w==='인상' && /^(을|이)?\s*(주[는었]|남[기겼]|깊|받[았는]|받다)/.test(r))return '印象'
  if(w==='부상' && /^(?:하[는였]|했|할|한|해)/.test(r))return '浮上'
  if(w==='연패' && /(?:[0-9]+|[이삼사오육칠팔구십])\s*$/.test(l) && /^(?:를|에)?\s*(?:도전|성공|노리|노린|달성)/.test(r))return '連霸'
  if(w==='이상' && /(?:[0-9%]|명|년|시간|회|개월|세|원|개|배|번|차례)\s*$/.test(l))return '以上'
  if(w==='사상' && /^\s*(?:첫|최[대저다장고악소초]|유례|가장)/.test(r))return '史上'
  if(w==='전세' && /^(?:가|를)?\s*(?:뒤집|역전|기울|불리|유리)/.test(r))return '戰勢'
  if(w==='전기' && /^\s*(?:요금|차량|자동차|공급|모터|회로|충전|에너지)/.test(r))return '電氣'
}
export function rerank(hit:Hit,l:string,r:string,context?:PageContext, text='') {
  const w=hit.word
  if(!hit.origin)return
  const explicit=printed(text.slice(hit.end,hit.end+44),hit.choices)
  const close=nearbySense(w,l,r,hit.next===undefined?'':text.slice(hit.next,hit.next+9))
  if(close && !explicit && hit.choices.some(v=>v[0]===close.origin)){
    const match=hit.choices.find(v=>v[0]===close.origin)!
    if(hit.origin!==close.origin||close.gloss||hit.provisional){
      hit.origin=close.origin
      hit.gloss=close.gloss||match[2]
      hit.provisional=true
      hit.basis='가까운 표현'
      hit.clue=close.cue
      delete hit.learned
    }
    return
  }
  if(hit.choices.length<2){
    // Same origin, different concepts (분수의 분자 vs 물질의 분자).
    if(context?.lesson && w==='분자')lessonHint(hit,context.levels)
    return
  }
  const applySense=(h:string,basis:string)=>{
    if(h===hit.origin)return
    const entry=hit.choices.find(v=>v[0]===h)
    if(!entry)return
    hit.origin=h;hit.gloss=entry[2];hit.provisional=true;hit.basis=basis
    delete hit.clue;delete hit.learned
  }
  if(explicit){
    applySense(explicit,'한자 병기')
    hit.basis='한자 병기'
    return
  }
  const grammatical=localSense(w,l,r)
  const exact=grammatical&&hit.choices.find(([h])=>h===grammatical)
  if(exact){
    hit.origin=exact[0]
    hit.gloss=exact[2]
    hit.basis='낱말의 쓰임'
    hit.provisional=true
    delete hit.clue
    delete hit.learned
    return
  }
  // A human subject can order a test. The second 검사 has a separate object role.
  if(w==='검사' && hit.next && /^(?:가|는|도|들이|들은)\s+(?:[가-힣]+\s+){0,3}$/.test(r)
    && /^검사(?:를|도)\s*(?:직접\s*)?(?:요청|의뢰|지시|명령|받았|진행|신청)/.test(text.slice(hit.next,hit.next+20)))
    return applySense('檢事','주어와 목적어')
  if(w==='동정' && context?.headline && !l.trim())return applySense('動靜','기사 분류')
  if(w==='최고' && /^\s*(?:책임자|지도자|위치|기록|점수|수준|높이|속도|온도|기온|등급|법원|의결|권력|위원|권위|지위|기관|봉우리|통치)/.test(r))return applySense('最高','주변 표현')
  if(w==='한류' && /해류|난류|해수|해안|수온|용승|해양|저위도/.test(l+' '+r))return applySense('寒流','주변 표현')
  if(w==='한류' && /대중문화|드라마|한국 문화|케이팝|열풍|대중 음악|팬덤|한국 영화/.test(l+' '+r))return applySense('韓流','주변 표현')
  if(w==='수학' && /미적분|대수학|기하학|수학자|수학적|정수론|방정식|학문|연산|확률|도형|함수/.test(l+' '+r) && !/^(?:했|하|한|중)/.test(r))return applySense('數學','주변 표현')
  const suffix=form(w,l,r)
  if(suffix)return applySense(suffix,'주변 표현')
  const rules=db.expert[w]
  // A teacher asking learners to find an example is not by itself a map
  // cue. Keep explicit navigation, place and distance clues in the sentence.
  const rightText=context?.lesson && w==='지도'
    ? r.replace(/((?:상황|사례|경우|예시|예|이유|방법)(?:을|를|들)?\s*)찾아\s*(?:보세요|봅시다|보시오|볼까요|보기)(?=\s|[.!?。]|$)/gu,'$1')
    : r
  const left=tokens(l).reverse().slice(0,6),right=tokens(rightText.replace(/^[가-힣]+/u,'')).slice(0,6)
  const scores:Terms=new Map()
  if(rules){
    for (const [h,[,keys]] of Object.entries(rules)){
      let score=0
      for(const side of [left,right])for(const [d,t] of side.entries()){
        if(t.startsWith(w))continue
        const cue=keys.find(k=>t.startsWith(k))
        if(cue)score+= (1+Math.min(2,cue.length-2)*.15)/(1+.42*d)
      }
      scores.set(h,score)
    }
    const match=distinctive(scores,.43,.22)
    // A sole distant cue cannot displace a more specific local collocation.
    if(match && (hit.provisional||hit.learned||(!hit.clue&&scores.get(match)!>=1.4)))
      return applySense(match,'문장 속 표현')
  }
  if(!hit.provisional)return
  const near=[...left,...right].join(' ')
  const local=profile(near)
  const around=pageSense(w,local)
  if(around)return applySense(around,'문장 주제')
  if(db.assoc[w]){
    const votes:Terms=new Map()
    for(const [h,bag] of examples(w)){
      let count=0
      for(const k of local.keys())if(bag.has(k))count++
      votes.set(h,count)
    }
    const vote=distinctive(votes,2,2)
    if(vote)return applySense(vote,'예문 비교')
  }
  // Another use of this spelling in the same sentence can have a different sense.
  const repeated=(hit.next!==undefined && !/[.?!。\n]/.test(text.slice(hit.end,hit.next))) ||
    (hit.prev!==undefined && !/[.?!。\n]/.test(text.slice(hit.prev,hit.start)))
  if(repeated)return
  const anchor=context?.annotations?.get(w)
  if(anchor && ![...scores.values()].some(n=>n>.4))return applySense(anchor,'같은 글의 한자 병기')
  if(context?.lesson && ![...scores.values()].some(n=>n>.4) && lessonHint(hit,context.levels))return
  if(context && rules && ![...scores.values()].some(n=>n>.4)){
    for(const group of context.levels) {
      const fromPage=pageSense(w,group)
      if(fromPage)return applySense(fromPage,'페이지 주제')
    }
  }
  if(context?.encyclopedia && ![...scores.values()].some(n=>n>.3) && hit.basis!=='주변 표현'){
    const sense=encyclopediaSense(w,local,context.levels)
    if(sense)return applySense(sense,'백과사전 용례')
  }
  if(context?.headline && (headlineDefault[w]||db.typical[w]) && ![...scores.values()].some(n=>n>.4))
    return applySense(headlineDefault[w]||db.typical[w],'제목의 용례')
  if(context?.article && prose[w] && ![...scores.values()].some(n=>n>.3))
    return applySense(prose[w],'본문의 용례')
}
