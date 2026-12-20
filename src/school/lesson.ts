// Classroom-only tie breakers. Do not change the public dictionary or a teacher's
// reviewed colours. The two-syllable keys match profile() and require two distinct
// clues from the same scope; a repeated keyword alone is not evidence.
import type {Hit} from './index'
const lessons:Record<string,[string,string,string?][]>={
  수상:[['水上','스키 보트 수영 물위 해양 호수 바다 스포츠 레저'],['受賞','시상 우승 메달 상금 공모 표창 수여 대상 축하'],['首相','내각 총리 정치 외교 정부 장관 영국 일본']],
  지도:[['地圖','지리 위치 축척 기호 방위 등고 경도 위도 대륙 도시 고장'],['指導','가르 교사 선생 교육 코치 학급 훈련 학습 연습']],
  기관:[['器官','소화 순환 호흡 배설 감각 생명 몸속 몸의 혈액 심장 영양 동물 위장'],['氣管','후두 허파 폐로 공기 기도 숨길'],['機關','공공 행정 국가 정부 경찰 시청 민원 공무 도청 주민','공공의 일을 맡아 수행하는 조직이나 단체.']],
  한류:[['寒流','해류 수온 난류 해양 바다 기후 해안 해수 용승 적도'],['韓流','대중 드라 문화 한국 영화 케이 음악 가수 팬덤 공연']],
  주식:[['主食','식생 밥상 식사 음식 식량 곡식 재배 곡물 감자 옥수 쌀밥 밀가 주곡'],['株式','주가 주주 증권 상장 자본 투자 금융 기업 시세']],
  수입:[['輸入','통상 무역 관세 수출 외국 해외 교역 국제 통관 세관'],['收入','가계 월급 가정 용돈 지출 예산 소득 저축 소비 급여']],
  전기:[['電氣','회로 전구 전선 전류 전압 직렬 병렬 전지 건전 발전 자석 에너'],['傳記','인물 일생 생애 업적 삶을 위인 작가 독서 자서'],['前期','시대 구석 신석 중기 후기 고대']],
  사료:[['史料','역사 박물 기록 실록 문헌 유적 유물 고대 조선 고문'],['飼料','축산 동물 가축 반려 먹이 강아 고양 사육 양식 어류']],
  수도:[['首都','도시 행정 나라 정부 국가 서울 세계 도쿄 지리 인구'],['水道','수돗 정수 상수 배관 하수 동파 누수 급수 계량']],
  분자:[['分子','분모 약분 통분 분수 나눗 자연 진분 가분 대분 크기','분수에서 가로선 위에 쓰는 수.'],['分子','화학 원자 결합 입자 산소 수소 물질 이산 기체 구조','물질의 고유한 성질을 지닌 입자. 원자들이 결합해 이루어집니다.']],
  반사:[['反射','빛의 거울 광선 빛을 파동 입사 굴절 렌즈 광학','빛이나 소리 같은 파동이 물체에 부딪혀 되돌아오는 현상.'],['反射','감각 자극 신경 척수 무릎 반응 운동 뉴런','자극을 받았을 때 의식하지 않아도 몸이 곧바로 반응하는 일.']],
}
export function lessonHint(hit:Hit,levels:Map<string,number>[]){
  const options=lessons[hit.word]
  if(!options||!hit.provisional||hit.clue||hit.basis==='주변 표현')return false
  for(const scope of levels){
    const scores=options.map(([origin,words,gloss])=>{
      const keys=new Set(words.split(' ').map(s=>s.slice(0,2)))
      keys.delete(hit.word.slice(0,2))
      const score=[...keys].filter(k=>scope.has(k)).length
      return {origin,gloss,score}
    }).sort((a,b)=>b.score-a.score)
    const top=scores[0]
    if(top.score<2)continue
    if(scores[1]?.score===top.score)return false
    const item=hit.choices.find(v=>v[0]===top.origin)
    if(!item)return false
    hit.origin=top.origin
    hit.gloss=top.gloss||item[2]
    hit.basis='수업 문맥'
    return true
  }
  return false
}
