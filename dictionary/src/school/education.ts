// The filter's supplemental readings do not change published grades, lesson
// records or the original ranking model. A dot consumes an uncoloured syllable.
import type { Hit,terms as Terms } from './index'
import type { PageContext } from './context22'
import { printed } from './byline'

type Label=[root:string,gloss:string]
const subjects:Record<string,Label>={
  국어:['國語','우리말을 듣고 말하고 읽고 쓰는 법을 배우는 과목'],
  도덕:['道德','옳고 그름을 생각하고 바르게 살아가는 법을 배우는 과목'],
  사회:['社會','사람들이 사는 곳과 공동생활, 역사 등을 배우는 과목'],
  수학:['數學','수와 도형, 규칙과 관계를 배우는 과목'],
  과학:['科學','자연 현상을 관찰하고 실험하며 원리를 배우는 과목'],
  실과:['實科','생활에 필요한 기술과 일의 원리를 배우는 과목'],
  체육:['體育','몸을 움직이며 건강과 운동 방법을 배우는 과목'],
  음악:['音樂','소리와 리듬으로 표현하고 감상하는 방법을 배우는 과목'],
  미술:['美術','그림과 조형으로 표현하고 감상하는 방법을 배우는 과목'],
  영어:['英語','영어로 의사소통하는 법을 배우는 과목'],
}
const resources:Record<string,Label>={
  평가문제은행:['評價問題銀行','평가에 쓸 문제를 모아 둔 곳'],
  창체:['創體','창의적 체험활동을 줄여 이르는 말'],
  학급경영:['學級經營','교사가 학생들과 학급 생활을 계획하고 이끄는 일'],
  학년말:['學年末','한 학년을 마치는 무렵'],
  지속가능발전교육:['持續可能發展教育','미래 세대도 잘 살아갈 수 있도록 환경과 사회, 경제를 함께 생각하는 교육'],
  과목송:['科目·','과목의 내용을 담은 노래'],
  손유희:['·遊戲','손을 움직이며 하는 놀이'],
  국가유산채널:['國家遺産··','나라에서 보호하고 전하는 유산을 소개하는 채널'],
  가상실험실:['假想實驗室','컴퓨터 등에서 실험을 해 볼 수 있게 만든 공간'],
  디지털교구:['···教具','전자 기기나 프로그램으로 학습을 돕는 도구'],
  자료요청:['資料要請','필요한 자료를 보내거나 만들어 달라고 부탁하는 일'],
  자료보관함:['資料保管函','자료를 모아 두는 곳'],
  내정보관리:['·情報管理','자신의 정보를 살피고 고치는 일'],
  교사인증:['教師認證','교사임을 확인하는 절차'],
  공지사항:['公知事項','여러 사람에게 두루 알리는 내용'],
  교과활동:['教科活動','교과의 내용을 익히기 위해 하는 활동'],
  체험활동:['體驗活動','직접 해 보면서 배우는 활동'],
  창의적체험활동:['創意的體驗活動','학생이 스스로 참여하고 협력하며 경험을 넓히는 교육 활동'],
  학습목차:['學習目次','학습할 내용을 순서대로 정리한 목록'],
  단원도입:['單元導入','한 단원의 공부를 시작하는 부분'],
  발표도우미:['發表···','발표할 사람을 정하거나 발표 순서를 돕는 도구'],
  오류신고:['誤謬申告','잘못된 부분을 찾아 담당자에게 알리는 일'],
  점수판:['點數板','점수를 적어서 보여 주는 판'],
  학생의견:['學生意見','학생이 가진 생각이나 판단'],
  우리반:['··班','내가 속한 학급'],
  알림장:['··帳','알릴 내용을 적는 공책'],
  게임형:['··型','놀이 형식을 갖춘 형태'],
  매일수학:['每日數學','날마다 하는 수학 공부'],
  아크수학:['··數學','수학 학습 서비스'],
  교사용:['教師用','선생님이 쓰도록 만든 것'],
  학생용:['學生用','학생이 쓰도록 만든 것'],
  교사용지도서:['教師用指導書','교사가 수업할 때 참고하는 책'],
  수업계획:['授業計劃','수업의 목적과 순서, 진행 방법을 미리 정한 것'],
  수업활동:['授業活動','수업 중에 하는 활동'],
  학습과정안:['學習過程案','단계별로 학습 내용을 구성한 계획서'],
  교수학습과정안:['教授學習過程案','교사와 학생이 수업에서 할 일을 단계별로 정리한 계획서'],
  단원정리:['單元整理','한 단원에서 배운 핵심 내용을 간추리는 일'],
  성취기준:['成就基準','수업을 마친 뒤 학생이 할 수 있기를 기대하는 내용'],
  학교생활:['學校生活','학교에서 지내며 하는 일'],
  교육활동:['教育活動','가르치고 배우기 위해 하는 활동'],
  학습활동:['學習活動','배운 내용을 익히고 적용하는 활동'],
  학교자율시간:['學校自律時間','학교에서 학생과 지역의 필요에 맞게 정해 운영하는 교육 시간'],
  학교행사시간:['學校行事時間','학교에서 행사를 하는 시간'],
  기초학력관:['基礎學力館','기본적인 학습 능력을 기르는 자료를 모은 곳'],
  기초학력:['基礎學力','다음 단계의 공부를 하는 데 필요한 기본적인 능력'],
  학급운영:['學級運營','한 학급의 생활과 활동을 계획하고 이끌어 가는 일'],
  계기교육:['契機教育','기념일이나 사회적 사건 등을 계기로 하는 교육'],
  학습준비물:['學習準備物','수업에 쓰려고 미리 마련하는 물건'],
  일일학습:['一日學習','하루 단위로 나누어 하는 공부'],
  수업비서:['授業祕書','수업 준비와 진행을 돕는 사람이나 도구'],
  지역교과서:['地域教科書','지역의 특색과 생활을 담은 교과서'],
  전자교과서:['電子教科書','전자 기기로 읽는 교과서'],
  전자저작물:['電子著作物','전자 기기에서 이용할 수 있는 창작물'],
  전자책:['電子冊','전자 기기로 읽는 책'],
  전자책등자료:['電子冊等資料','전자책을 비롯해 수업에 쓰는 자료'],
  학습지도안:['學習指導案','수업을 어떻게 진행할지 계획한 문서'],
  수업지도안:['授業指導案','가르칠 내용과 수업 순서를 정리한 계획서'],
  지도안:['指導案','가르칠 내용과 방법을 정리한 계획서'],
  과정안:['過程案','수업의 목표와 단계별 활동을 정리한 계획서'],
  학습목표:['學習目標','수업을 마칠 때까지 익히려는 내용이나 능력'],
  학습내용:['學習內容','공부할 내용'],
  학습도구:['學習道具','배우고 익힐 때 사용하는 도구'],
  수업도구:['授業道具','수업 진행에 사용하는 도구'],
  단원평가:['單元評價','한 단원에서 배운 내용을 얼마나 익혔는지 확인하는 평가'],
  형성평가:['形成評價','학습 도중에 이해 정도를 살펴보는 평가'],
  수행평가:['遂行評價','과제를 해내는 과정이나 결과를 보고 하는 평가'],
  평가문항:['評價問項','배운 내용을 확인하기 위해 묻는 문제'],
  자료실:['資料室','필요한 자료를 모아 둔 공간'],
  평어:['評語','배운 과정이나 결과에 대해 평가한 말이나 글'],
  연수혜택:['硏修惠澤','연수에 참여할 때 받을 수 있는 도움이나 이익'],
  회원가입:['會員加入','회원으로 등록하는 일'],
  고객센터:['顧客··','이용자의 질문이나 요청을 받는 곳'],
  알짜정리:['··整理','꼭 필요한 내용만 간추려 모은 것'],
  쪽지정리:['·紙整理','쪽지에 적힌 내용을 모아 정돈하는 일'],
  활동지:['活動紙','수업 중 문제를 풀거나 관찰한 내용을 적는 종이'],
}
// Restrict possible joins by their head. Never split an arbitrary Korean string
// at a dictionary prefix, even when the following syllables look like a particle.
const controls:Record<string,Label>={
  판서:['板書','수업 내용을 칠판에 쓰는 일'],
  정리:['整理','공부한 내용을 간추리고 마무리하는 단계'],
  도입:['導入','수업 주제에 관심을 갖게 하는 첫 단계'],
  전개:['展開','수업의 주요 학습 활동이 이루어지는 단계'],
  단원:['單元','배울 내용을 주제에 따라 나눈 한 묶음'],
  평가:['評價','배운 내용과 도달한 수준을 살펴보는 일'],
  과제:['課題','학습자가 해결하거나 해 와야 하는 일'],
}
const labels:Record<string,Label>={...resources,...subjects,...controls,
  주:['週','일주일을 세는 단위'],
  간:['間','둘 이상의 대상 사이를 나타내는 말'],
  예리:['銳利','칼날이 날카롭거나 생각이나 관찰이 날카롭고 정확함'],
  온화:['溫和','날씨가 따뜻하고 부드럽거나 성격이 순하고 부드러움'],
  풍부:['豐富','넉넉하고 많음'],
  비해:['比·','둘을 견주어 보아'],
}
for(const [w,[h]] of Object.entries(subjects)){
  labels[w+'송']=[h+'·',w+' 내용을 익히기 위한 노래']
  for(const [tail,root] of [['교과서','教科書'],['학습지','學習紙'],['활동지','活動紙'],['자료실','資料室']]){
    labels[w+tail]=[h+root,w+' 과목의 '+tail]
  }
}
for(const [w,h] of Object.entries({교과:'教科',교육:'教育',수업:'授業',학습:'學習',평가:'評價',공유:'共有',보충:'補充',참고:'參考',교사:'教師',연수:'硏修',지도:'指導',교수학습:'教授學習',기초학력:'基礎學力'})){
  labels[w+'자료']=[h+'資料',w==='공유'?'여럿이 함께 이용하는 자료':w+'에 쓰는 자료']
  labels[w+'자료실']=[h+'資料室',w+' 자료를 모아 둔 곳']
}
export const educationLabels=labels
const particle=/^(?:에서부터|에서도|에서는|으로|에서|부터|까지|처럼|마다|이에요|입니다|은|는|이|가|을|를|에|의|와|과|도|만|로)$/u
const courseCue=/(?:[1-6]\s*학년|[12]\s*학기|교과서|교과활동|학습지|활동지|교과목|차시|과정안|체험활동|학교자율시간|학습목표|수업자료|평가자료)/u
const titleCue=/^\s*(?:[1-6]\s*학년|[12]\s*학기|골든벨|게임|알짜정리|쪽지정리|퀴즈|학습지|활동지|수업|교과서|단원|시간|과목|평가|교과|자료실|지도안|학습|문제|공부)/u
const rightForm=/^[\s\u200b]*[（(【[]\s*(?:한자\s*[:：]\s*)?[㐀-鿿豈-﫿]/u
const schoolOnly=/^(?:실과|활동지|평어|창체|과정안|지도안|수업비서|.*송)$/u

export function educationIndex(base:typeof Terms){
  const terms=Object.assign(Object.create(null),base) as typeof Terms
  for(const [word,[origin,gloss]] of Object.entries(labels)){
    const old=base[word]
    if(old?.[1].some(v=>v[0]===origin))continue
    const variants:Hit['choices']=[...(old?.[1]??[]),[origin,['교과·수업'],gloss]]
    terms[word]=[old?.[0]??[],variants,variants.length>1?1:0]
  }
  function apply(text:string,hits:Hit[],context?:PageContext){
    const school=!!(context?.school||context?.lesson)||
      (/(?:교과활동|교과서|차시|학년|학기)/u.test(text)&&/(?:활동지|공유자료실|학습지|학습목표|평가자료|체험활동|과정안|기초학력)/u.test(text))
    // A thread paired with a needle is a native noun followed by a particle.
    if(/실과\s*바늘/u.test(text)){
      hits=hits.filter(h=>h.word!=='실과'||!/^\s*바늘/u.test(text.slice(h.end,h.end+12)))
    }
    // 공고상 can name a historical meal. In job and trade notices it is
    // 공고 plus the suffix -상. Leave that suffix in the original ink.
    if(text.includes('공고상')){
      hits=hits.map(h=>{
        if(h.word!=='공고상'||h.end-h.start!==3||printed(text.slice(h.end,h.end+44),h.choices))return h
        const before=text.slice(Math.max(0,h.start-12),h.start)
        const after=text.slice(h.end,h.end+14)
        if(!/(?:모집|채용|수출입|수입|입찰|분양|사업|선발|시행|전형|안내)\s*$/u.test(before)&&
           !/^(?:의|에|에는|에서|으로는|으로)?\s*(?:자격|요건|기준|접수|기한|일정|채용|모집|수입|수출|지원|조건|명시|제한)/u.test(after))return h
        const choices=terms['공고']?.[1],entry=choices?.find(v=>v[0]==='公告')
        if(!entry)return h
        return {word:'공고',start:h.start,end:h.end-1,at:h.at.slice(0,-1),choices,origin:entry[0],gloss:entry[2],provisional:true,basis:'공고와 접미사'}
      })
    }
    // In coordinated nouns, 과 is a particle. Keep explicit department names.
    if(text.includes('과')){
      hits=hits.map(h=>{
        if(!h.word.endsWith('과')||!h.origin?.endsWith('科')||h.word.length<3||
          h.basis==='한자 병기'||h.end-h.start!==h.word.length)return h
        const stem=h.word.slice(0,-1)
        if(!/^(?:교육|과학|미술|수학|음악|체육|물리학|문학|철학|생물학|경제학|경영학|행정|수업|건축|화학|공학)$/u.test(stem)||
          !/^\s+(?:문화|복지|의료|교통|경제|학습|훈련|보육|연구|미술|음악|체육|예술|수학|국어|영어|과학|기술|사회|실험|문학|역사|철학|물리|생물|화학|환경|산업|교육|행정|건축|건강|운동|공학)(?:\s|[이가을를는와의과은도.,]|$)/u.test(text.slice(h.end,h.end+18))||
          /(?:대학|학부|사범|초등|유아|특수|국어|수학|과학)\s*$/u.test(text.slice(Math.max(0,h.start-8),h.start)))return h
        const choices=terms[stem]?.[1],entry=choices?.find(v=>v[0]===h.origin!.slice(0,-1))
        if(!entry)return h
        return {word:stem,start:h.start,end:h.end-1,at:h.at.slice(0,-1),choices,origin:entry[0],gloss:entry[2],provisional:true,basis:'나열하는 조사'}
      })
    }
    const add:Hit[]=[]
    for(const match of text.matchAll(/[가-힣]+/gu)){
      const token=match[0],start=match.index
      if(token.length>12||token.length===1&&token!=='간')continue
      const week=token==='주의'&&/(?:^|\s)이\s+$/u.test(text.slice(Math.max(0,start-6),start))&&/^\s+창체/u.test(text.slice(start+2,start+12))
      const adjective=/^(온화|풍부|예리)(?:한|할|함|하고|하게|하다|해|해서|하니|하면|하여|하며|하다는|합니다|했다|해요|했어요|할수록)$/u.exec(token)
      let word=adjective?.[1]??(week?'주':token)
      if(!labels[word]){
        let cut=1
        for(;cut<=4 && token.length-cut>=2;cut++){
          if(labels[token.slice(0,-cut)]&&particle.test(token.slice(-cut)))break
        }
        if(cut>4||token.length-cut<2)continue
        word=token.slice(0,-cut)
      }
      const end=start+word.length,right=text.slice(end,end+44)
      const left=text.slice(Math.max(0,start-30),start)
      const [root,meaning]=labels[word],choices=terms[word][1]
      const explicit=printed(right,choices)
      if(explicit&&explicit!==root||!explicit&&rightForm.test(right))continue
      if(explicit&&base[word]?.[1].some(v=>v[0]===explicit)&&hits.some(h=>h.start===start&&h.origin===explicit))continue
      if(context?.annotations?.has(word)&&context.annotations.get(word)!==root)continue
      const nearby=left+right.slice(0,24)
      const cue=courseCue.test(nearby)||titleCue.test(right)
      if(!explicit){
        const standalone=text.length<=45&&/^[^가-힣]*$/u.test(left+right)
        if(word==='간'&&!(word===token&&/(?:국가|나라|지역|학교|남북|계층|세대|개인|집단)\s+$/u.test(left)&&/^\s+(?:거래|교류|관계|협력|무역|차이|갈등|이동|경쟁)/u.test(right)))continue
        if(word==='비해'&&!(word===token&&/[가-힣]에\s+$/u.test(left)))continue
        if(controls[word]&&(!school||word!==token||!standalone))continue
        if(subjects[word]){
          if(word!==token || !(titleCue.test(right) || school&&standalone ||
              (school||cue)&&/(?:국어|도덕|사회|수학|과학|실과|체육|음악|미술|영어)(?:\s|[,·/]|$)/u.test(nearby)))continue
        }
        if(schoolOnly.test(word)&&!school&&!cue&&!/AI\s*$/iu.test(text.slice(Math.max(0,start-5),start)))continue
        if(word==='활동지'&&/(?:서식|동물|근거지|독립운동|야생|이동 경로|분포 지역|주요 활동|주된 활동|본거지)/u.test(text.slice(Math.max(0,start-16),end+16)))continue
        if(word==='실과'&&/(?:바늘|실타래|열매|견과|과일|재봉|뜨개)/u.test(nearby))continue
      }
      add.push({word,start,end,at:Array.from(word,(_,i)=>start+i),choices,origin:root,gloss:meaning,
        provisional:!explicit,basis:explicit?'한자 병기':'교과·메뉴 표현'})
    }
    if(!add.length)return hits
    let i=0
    // Merge ordered runs in linear time. Keep longer spaced dictionary matches.
    const merged:Hit[]=[]
    for(const h of hits){
      while(i<add.length&&add[i].end<=h.start)merged.push(add[i++])
      const next=add[i]
      if(!next||next.start>=h.end){merged.push(h);continue}
      if(h.start===next.start&&next.word==='주'&&h.word==='주의')continue
      if(h.start<next.start||h.end>next.end){
        merged.push(h)
        while(i<add.length&&add[i].start<h.end)i++
      }
    }
    return merged.concat(add.slice(i))
  }
  return {apply,terms}
}
