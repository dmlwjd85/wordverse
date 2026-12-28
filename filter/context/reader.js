// 비춤 문맥 엔진 · 읽기
// 원래 사전 엔진이 찾은 낱말을 글 전체의 문맥으로 다시 저울질하고,
// 빠뜨린 말(한 글자 한자어, 섞인 말, 활용한 말, 붙여 쓴 말)을 더 찾는다.
// 모든 계산은 기기 안에서 한다. 글을 저장하거나 보내지 않는다.
import {tokenizer,vectors,DIM,F} from './context.js'
import {units,sign,wordSign,shy,NOTE} from './signs.js'

const CHAIN=/^들?(?:께서|께|에게서|에게|한테서|한테|에서|에|으로부터|로부터|으로서|로서|으로써|로써|으로|로|와|과|보다|처럼|만큼|까지|부터|마저|조차|밖에|마다|끼리){0,3}만?(?:이라도|라도|이나마|이나|이라는|라는|이라고|라고|이란|란|은|는|이|가|을|를|의|도|이다|입니다)?$/
const HJ='[\\u3400-\\u9fff\\uf900-\\ufaff]',HANJA_IN=new RegExp(HJ)
const GIVEN=new RegExp('([가-힣]+) ?[(（\\[〔〈]('+HJ+'{1,9})(?=[)）\\]〕〉,，·;: ])|('+HJ+'{1,9})[(（\\[〔〈]([가-힣]{1,9})[)）\\]〕〉]','g')
const TWIN='敎教 淸清 說説 靑青 內内 强強 產産 爲為 戶戸户 硏研 幷并 鄕郷鄉 眞真 卽即 旣既 槪概 溫温 絕絶 步歩 稅税 銳鋭 閱閲 悅悦 脫脱 查査 値值 飮飲 增増 曾曽 層層 贈贈 德徳 緣縁 錄録 綠緑 祿禄 顏顔 虛虚 戲戱戯 黃黄 橫横 黑黒 敍敘叙 臺台 裏裡 國国 學学 會会 體体 對対 發発 氣気 變変 當当 樂楽 藥薬 禮礼 萬万 傳伝 來来 圖図 數数 實実 寫写 歸帰 廣広 鐵鉄 獨独 總総 經経 關関 觀観 權権 驗験 險険 劍剣 儉倹 檢検 團団 圓円 榮栄 營営 圍囲 醫医 壓圧 假仮 價価 擴拡 覺覚 舊旧 據拠 擧挙 區区 驅駆 鷄鶏 莖茎 擊撃 縣県 顯顕 嚴厳 恆恒 號号 櫻桜 殘残 絲糸 辭辞 濕湿 壽寿 收収 從従 澁渋 獸獣 縱縦 敕勅 將将 燒焼 證証 乘乗 淨浄 剩剰 壤壌 孃嬢 讓譲 釀醸 觸触 囑嘱 寢寝 愼慎 盡尽 圖図 粹粋 醉酔 隨随 髓髄 樞枢 聲声 齊斉 靜静 攝摂 專専 戰戦 淺浅 潛潜 纖繊 踐践 錢銭 禪禅 雙双 壯壮 搜捜 插挿 爭争 總総 聰聡 莊荘 裝装 屬属 續続 墮堕 帶帯 滯滞 擇択 澤沢 單単 擔担 膽胆 斷断 彈弾 遲遅 晝昼 蟲虫 鑄鋳 廳庁 聽聴 鎭鎮 遞逓 轉転 點点 燈灯 黨党 稻稲 讀読 屆届 惱悩 腦脳 霸覇 拜拝 廢廃 賣売 麥麦 髮髪 拔抜 蠻蛮 祕秘 濱浜 拂払 佛仏 竝並 邊辺 辨弁 寶宝 豐豊 襃褒 飜翻 沒没 每毎 默黙 彌弥 譯訳 豫予 餘余 與与 譽誉 搖揺 樣様 謠謡 覽覧 龍竜 兩両 獵猟 壘塁 勵励 靈霊 齡齢 戀恋 爐炉 勞労 樓楼 灣湾 隣鄰 峯峰 群羣 略畧 煙烟 韻韵 弔吊 栗慄 床牀 糧粮 粧妝 秘祕'.split(' ')
const JONG=c=>(c.charCodeAt(0)-0xac00)%28
// 꼬리가 하다·되다·시키다 가운데 무엇인지
const FORMS=[[2,/^[하해했한할함합]/],[4,/^[되돼됐된될됨됩]/],[8,/^시[키켜켰킨킬킴킵]/]]
const VERB=/^(?:하|해|했|한|할|합|함|되|된|될|됐|돼|됨|됩|시키|시켜|시켰|시킨|시킬|시킵)/
const ENDS=/^(?:하|해|했|한|할|함|합|되|돼|됐|된|될|됨|됩|시키|시켜|시켰|시킨|시킬|시킴|시킵)[고기는다며면서도록지요까네구군야여이니습었였던데을은을로써세자라려만큼때문않못했하해할한되된될수있없겠답죠을게든거나봅시]*$/
// 이름씨에 바로 붙여 쓰는 움직씨: 인정받다, 무시당하다, 관계없다, 평화롭다, 사고난
const LINK=/^(?:받|당[하해했한할합함]|없|있|드[리린릴렸려립림]|롭|로[운울워웠움우]|스럽|스러[운울워웠움우]|짓|지[은을었어으]|난|났|납니다|나[는고서면]|낸|냈|냅니다|내[는고서면])/
const TAIL=/^[고기는다며면서도록지요까네구군야여이니습었였던데을은으로써세자라려만큼때문않못했하해할한되된될수있없겠답죠게든거나봅시았아어음읍신실셨셔걸]*$/
// 뒤가 이러면 토씨일 수 없다: 상하다(傷), 권한다(勸)
const CLEAR=/^(?:하(?:다|였|여|지|게|면|며|기|니|려|자|도록|거나|더)|했|해|한다|합니|할수록|함으로)/
// 자리만 보아도 분명한 한 글자 말: [글자, 앞, 뒤, 한자]
const FIRM=[['제',/$/,/^\d/,'第'],['전',/[가-힣]기 $/,/^(?:에|에는|까지|부터|과|의|이|보다)?(?![가-힣])/,'前'],['단',/(?:째|첫|마지막|윗|아랫|\d) ?$/,/^(?:은|이|을|의|에|에서|으로|과|까지|부터)?(?![가-힣])/,'段'],
  ['편',/(?:상대|우리|같은|다른|맞은|반대|자기|어느|오른|왼|건너|양) ?$/,/^(?:의|이|은|을|에|에서|으로|과|도|끼리|에게)?(?![가-힣])/,'便'],
  ['일',/(?:^|[^가-힣 ]|[은는이가을를로에서만] )$/,/^ (?:년|월|층|등|회|분|초|개월|주일|학년|학기|단계|주년|세기|리터|미터|킬로)/,'一'],
  ['절',/\d ?$/,/^(?:은|이|을|의|에|에서|부터|까지|과|로|도|만)?(?![가-힣])/,'節'],
  ['비',/^|[^가-힣]$/,/^ ?\d+ ?[:：] ?\d/,'比'],
  ['주',/\($/,/^\)/,'株'],
  ['주',/(?<!강동 ?)(?<!\d)\d{1,3} ?$/,/^(?:간|일|차|째|가|에|를|의|만|동안|후|전|이상|이내|정도)?(?![가-힣])/,'週'],
  ['본',/(?:^|[\s("'“‘(])$/,/^ (?:행사|연구|계약|논문|사업|사이트|서비스|제품|상품|약관|조례|회의|프로그램|강의|강좌|과정|대회|보고서|자료|기사|게시|홈페이지|문서|규정|시스템|장치|발명|실험|조사|위원회|협회|재단|법인|기관|센터|병원|학교|대학|학회|교재|이벤트|공고|사건|소송|판결|문제|내용|시험|시안|안내)/,'本'],
  ['세',/(?:루이|왕|황제|교황|여왕|나폴레옹|엘리자베스|바오로|베네딕토|헨리|에드워드|조지|제임스|찰스|알렉산드로스|알렉산더|빌헬름|프리드리히|람세스|이민|재벌|교포|동포|한인) ?\d{1,2} ?$/,/^/,'世'],
  ['세',/(?:^|\D)(?:1[7-9]|[2-9]\d|1\d\d) ?$/,/^(?:가|의|에|로|를|는|인|부터|까지|이다|입니다|였)?(?![가-힣])/,'歲'],
  ['대',/(?:^|\D)[1-9]0 ?$/,/^(?: ?(?:남성|여성|남자|여자|남녀|초반|중반|후반|청년|부부|노인|환자|엄마|아빠|직장인|주부|학생|이상|이하)|(?:의|가|는|에|를|들|부터|까지|와|도|이다|였다)(?! ?(?:기업|그룹|뉴스|과제|사건|공약|전략)))/,'代'],
  ['연',/(?:^|[^가-힣] ?|[은는이가을를로만해] )$/,/^ (?:약 ?|최대 ?|최소 ?|평균 ?)?(?:\d|매출|소득|이율|이자|수익|강수|생산|판매)/,'年'],
  ['자',/제 ?\d ?$/,/^(?:가|의|에게|에|를|로|는|와|도|인|들)?(?![가-힣])/,'者'],
  ['예',/(?:^|[(（\n]) ?$/,/^ ?[:：)）]/,'例'],
  ['차',/(?:길이|수|무게|높이|넓이|들이|기온|온도|나이|점수|시간|거리|키|속력|크기|값|개수|양|부피|각도)의 ?$/,/^(?:는|를|가|의|로|와|도|이|보다|만큼)?(?![가-힣])/,'差'],
  ['전',/(?:년|달|일|시간|분|초|주|개월|며칠|얼마|오래|조금|해) ?$/,/^(?:에|에는|까지|부터|과|의|이|보다|만|쯤)?(?![가-힣])/,'前'],
  ['전',/(?:^|[\s"'“‘(])$/,/^ (?:세계|국민|과목|지역|학년|교직원|재산|과정|기간|구간|분야|생애|인류|국토|세대|구성원|직원|품목|공정|부문|회원|종목|영역|단원|지구|국가|교과)/,'全']]
const UNIT={명:'名',개:'個',년:'年',분:'分',일:'日',회:'回',건:'件',종:'種',점:'點',권:'卷',대:'臺',편:'篇',장:'張',척:'隻',기:'基',리:'里',호:'戶',가:'·',곳:'·',마:'·',차:'·',군:'·'}
/** 사고 싶다, 주기 위해: 이름씨처럼 보이지만 활용한 말 */
function verbal(x,a,e,w){
  const next=x.slice(e,e+5)
  if(w.endsWith('고'))return /^ ?싶/.test(next)||/^(?:신고|보고|사고|재고|참고|지고)$/.test(w)&&/[을를] ?$/.test(x.slice(Math.max(0,a-2),a))
  if(!w.endsWith('기'))return false
  const before=x.slice(Math.max(0,a-2),a)
  return /^ ?(?:위해|위한|위하|때문)/.test(next)&&/[을를에게께] ?$/.test(before)||/^ ?(?:쉽|쉬운|어렵|어려|마련|바랍|바란|싫|좋)/.test(next)&&/[을를] ?$/.test(before)
}
// 글자나 기호에 바로 붙은 말은 토씨다: 5 cm인, 30 %로
const GLUED=/[A-Za-z\u3380-\u33dd%℃°)\]”’」』>]/
// 꼬리로도 쓰이지만 이름씨 뒤에 붙으면 거의 낱말인 것: 보물지도, 새벽기도, 화면하단
const WORDY=new Set(['지도','기도','대기','하단','이사','여가','당일','의의'])
// 낱말 뒤에 붙는 한 글자 한자어가 뜻을 갖는 자리. 여기 없는 글자는 토씨를 가리지 않는다
const JOSA=new RegExp('^(?:|별로|'+('의 을 를 이 가 은 는 에 로 으로 도 만 과 와 에서 에는 에도 에서는 에서도 에서의 까지 부터 이나 나 이며 며 이고 고 이다 다 입니다 인 일 임 이라 라 이라는 라는 이라고 라고 이라며 라며 이었다 였다 이었습니다 였습니다 이었던 였던 들 들이 들은 들을 들의 들에게 들도 들과 에게 에게는 에게서 께서 처럼 보다 마다 조차 밖에 으로는 로는 로서 으로서 로써 으로써 로도 으로도 까지는 까지의 까지도 부터는 부터의 만을 만이 만은 만의 만으로 와의 과의 와는 과는 와도 과도 이자 이지만 지만 이므로 이란 란 이든 든 이라도 라도 이네요 네요 이에요 예요 이죠 죠 인데 인지 인가 이었고 였고'.split(' ').join('|'))+')$')
// 단위 뒤에 오는 토씨와 '이다'의 꼴. 토씨보다 넓지만 활용한 말의 끝까지 받지는 않는다
const AFTER=new RegExp(JOSA.source.replace('^(?:|','^(?:|'+'이라서 라서 이니 이니까 니까 이랑 랑 하고 이나마 이라면 라면 이면 면 인데 인데도 입니까 일까 이세요 이신 이실 이십니다 이시 째 째로 째는 째의 째인 째를 째가 째에 짜리 짜리로 짜리가 짜리를 씩 씩을 씩은 씩의 씩이나 씩만 쯤 쯤에 쯤은 쯤의 쯤이면 만큼 만큼의 꼴 꼴로 밖에는 이서 이었는데 였는데 이었으며 였으며 이었으나 였으나 이었지만 였지만 이었다가 였다가 이었어요 였어요 이던 던 이거나 거나 이어서 여서 이어야 여야 일 일지 이든지 든지 이라고는 이나마도 뿐 뿐이다 뿐만 뿐이었다 마저 하고도 이내로 이상을 까지로 에게까지 에까지 에서부터 에서만 으로만 로만 에만 에만도 이랑은 치 치의 어치 어치를 차 차에 만에 만의 가량 가량의 정도 동안'.split(' ').join('|')+'|'))
const HINGE={적:/^(?:$|인|일|이|임|입|으로)/,간:/^(?:$|의|에|으로)/,
  상:/^(?:$|의$|으로|에$|에서|에는$)/,하:/^에/,중:/^(?:$|인|에|이|일|입|임|의|으로|부터|까지)/,후:/^(?:$|에|의$|까지|부터)/,전:/^(?:에$|에는$|에도$|까지|의$)/,내:/^(?:$|에|의$|로$)/,외:/^(?:$|에|의$)/,별:JOSA,론:JOSA}
// 관계상(上). 소녀상(像), 생일상(床), 노력상(賞)과 섞이므로 이 말들 뒤에서만 칠한다
const UPON=new Set('관계 사정 편의 절차 성격 법률 이론 형식 건강 업무 구조 특성 개념 안전 경영 유통 제도 규정 계약 문법 문맥 역사 체질 습관 관습 관례 시간 일정 여건 형편 외견 외관 표면 통계 기록 서류 문서 장부 화면 지도 도면 사진 육안 전략 전술 정책 행정 예산 회계 재정 교육 위생 보안 도덕 윤리 양심 직업 직책 신분 체면 명목 명분 논리 의미 발음 구성 설계 기술 기능 성능 비용 가격 경제 사업 영업 거래 상황 환경 조건 지형 지리 위치 순서 문장 수치 배선 지구 도로 해상 육상 법령 조약 협정 헌법 국제법 형법 민법 약관 정관 회칙 규칙 교칙 원칙 관행 전통 종교 신앙 교리 질서 풍속 미관 생리 심리 의학 과학 수학 물리 화학 생물 인격 인사 공식 공개 비공식 의례 예의 도의 정의 이치 도리 사실'.split(' '))
// 우리말 뒤에도 붙는 것: 어린이용, 나라별로, 우리식
const SURNAME='김이박최정강조윤장임한오서신권황안송류전홍고문양손배백허유남심노하곽성차주우구민진지엄채원천방공현함변염여추도소석선설마길연위표명기반왕금옥육인맹제모탁국은편'
// 뒤 글자만으로는 한자를 정하지 못해도 앞 낱말은 분명한 것
const TURN=/^화(?:하|되|된|돼|됐|될|됨|됩|한|할|했|함|합|시[키켜킨킬킴])/
// 한자어 뒤에 붙여 쓰는 우리말과 들온말 한 글자: 물건값, 유리컵, 고객님들이, 방학때
const ALSO='팀님분글값폰컵돌집말때날쪽속밖안옆앞뒤밑빛벨땅밭칸틀끈꽃옷밥떡빵댁터몫힘알쌀흙등쇼볼앱몰샷템존팩캔홈룸샵줄통',PATH=/^(?:시장|학교|등산|산책|퇴근|출근|등교|하교|해안|귀가|귀경|귀성|인생|여행|피난|순례|공원|도로|강변|농로|산|비단|가로수|은행나무|성곽)$/,ALSO_END=/^(?:들|께서|께|들께서|들께)/
const SAFE='시권액판층급량력료률율비실점품법체질론류금세증측차집전상중내외후간',HEAD='전미신총비대초재고저무반친탈역준최구부선주범타본매각양순피항급생헌현원동서남북'
const NAMED=new Set('이상 이용 정수 지수 지원 성수 영수 인수 민주 경수 동수 상수 기수 장수 유지 유성 이성 이민 정민 유진 주영 전용 고은 오성 오정 신용 신영 조용 정기 정상 정식 정태 한성 문성 안정 황금 차인 원정 최고 강성 강인 백인 남성 우성 지성 진성 전병 오용'.split(' '))
const FREE={용:/^/,식:/^/,측:/^/,급:/^/,형:/^/,별:/^로/},KIN=/^(?:우리|오빠|언니|누나|아빠|엄마)$/
const PER=/^ ?(?:약 ?|평균 ?|최대 ?|최소 ?|하루 ?)?(?:\d|(?:한|두|세|네|몇|열|다섯|여섯|일곱|여덟|아홉) )/
const COUNT=/^(?:박스|바구니|트럭|팩|스푼|숟갈|숟가락|국자|포기|포대|세트|가마|캔|주먹|움큼|아름|자리|꾸러미|보따리|장|개|명|번|분|곳|대|권|마리|그루|조각|사람|봉지|묶음|상자|그릇|접시|바퀴|송이|자루|켤레|다발|줄기|토막|방울|모금|가지|군데|시간|달|해|살|척|채|벌|쌍|줄|칸|잔|병|컵|통|판|모|알|톨|끼|입|걸음|글자|문장|단어|낱말|쪽|면|편|차례|학기|학년|반|팀|나라|집|주일|평|순간|눈|손|발|귀|마디|부분|덩어리|뼘|뭉치|무리|무더기|단|층|변|점|각|종류)/
const NUM='영일이삼사오육칠팔구십백천만억조'
const BIG=/[십백천만억조]/
const HANJA=/[\u3400-\u9fff\uf900-\ufaff]/

function bytes(s){
  const raw=atob(s),out=new Uint8Array(raw.length)
  for(let i=0;i<raw.length;i++)out[i]=raw.charCodeAt(i)
  return out
}

/** 압축해 둔 자료를 푼다 */
export function unpack(d){
  const surf=new Map(),verb=new Set()
  // 겉모습은 줄기 번호 순서로 묶여 있다: "번호칸|겉모습 겉모습 …"
  d.surf.split('\n').forEach((row,i)=>{
    if(!row)return
    const v=row[0]==='~'
    for(const s of (v?row.slice(1):row).split(' '))if(s)surf.set(s,v?-i:i)
    if(v&&i)verb.add(i)
  })
  for(const s of d.bare.split(' '))if(s)surf.set(s,0)
  const q=new Int8Array(bytes(d.E).buffer),sq=bytes(d.sif),n=sq.length
  const E=new Float32Array((n+1)*DIM),sif=new Float32Array(n+1)
  for(let i=0;i<n;i++){
    let s=0
    for(let k=0;k<DIM;k++)s+=q[i*DIM+k]**2
    s=s?1/Math.sqrt(s):0
    for(let k=0;k<DIM;k++)E[(i+1)*DIM+k]=q[i*DIM+k]*s
    sif[i+1]=(sq[i]/255)**2
  }
  return {surf,verb,E,sif,tails:new Set(d.tails.split(' ').concat('')),w:new Int8Array(bytes(d.w).buffer),
    clue:new Uint16Array(bytes(d.ci||'').buffer),pull:new Int8Array(bytes(d.cw||'').buffer)}
}

export function createReader(d,base){
  const {surf,verb,E,sif,tails,w:W,clue:CI,pull:CW}=unpack(d)
  const tokens=tokenizer({surf,verb,tails}),V=vectors({E,sif})
  const {sense:SENSE,right:RIGHT,one:ONE,verb:V1,lex:LEX,native:NAT,blockT:BLOCK}=d
  const natives=new Set(NAT.split(' ')),both=new Set((d.both||'').split(' ')),weak=new Set(d.weak.split(' ')),strongs=new Set(d.strong.split(' '))
  const acts=new Set((d.act||'').split(' ')),TERM=new Set((d.term||'').split(' ')),MU=d.mu,SCHOOL=new Set(d.school.split(' '))
  const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k)
  // 자주 쓰는 꼬리이거나, 토씨가 여럿 이어진 것(에게까지도, 에서만이라도, 들께서는)
  const endsWell=t=>tails.has(t)||t.length>1&&CHAIN.test(t)
  const isTail=t=>endsWell(t)&&!WORDY.has(t)
  // 기억나다, 화내다, 책임지다: 굳은 말의 앞쪽 한자어와 뒤따르는 움직씨의 꼴
  const nouns=new Map(),longs=new Set(d.long.split(' '))
  for(const [forms,ones,list] of d.nv){
    const re=new RegExp('^(?:'+forms+')(.*)$')
    const put=(w,h)=>{const v=nouns.get(w);if(v)v.push([re,h]);else nouns.set(w,[[re,h]])}
    for(const s of ones.split(' '))if(s)put(s[0],s[1])
    for(const w of list.split(' '))if(w)put(w)
  }
  // 앞이 한자어와 같은 소리인 우리말: 천천히, 요리조리, 시원하다, 자아내다
  const plainWords=new Set(d.nw.split(' ')),plainVerbs=new Map()
  for(const [forms,list] of d.neg){
    const re=new RegExp('^(?:'+forms+')(.*)$')
    for(const w of list.split(' ')){const v=plainVerbs.get(w);if(v)v.push(re);else plainVerbs.set(w,[re])}
  }
  const vetoed=(w,t)=>!!t&&!!plainVerbs.get(w)?.some(re=>{const m=re.exec(t);return m&&TAIL.test(m[1])})
  /** 이름씨 뒤에 붙은 움직씨인지. 한 글자 말이면 그 한자를 돌려준다 */
  function joined(w,t){
    if(!t||t.startsWith('나라')||endsWell(t)&&(w.length>1||t.length<2||t[0]==='들'))return
    if(w.length>1){const m=LINK.exec(t);if(m&&TAIL.test(t.slice(m[0].length)))return true}
    const v=nouns.get(w)
    if(v)for(const [re,h] of v){const m=re.exec(t);if(m&&TAIL.test(m[1]))return h||true}
  }
  const f=new Float32Array(F)
  /** 글에 한자를 적어 준 말: 정병(淨甁), 學校(학교). [처음, 끝, 낱말, 한자] */
  function noted(x){
    const out=[]
    if(!HANJA_IN.test(x))return out
    for(const m of x.matchAll(GIVEN)){
      const s=m[1]||m[4],h=[...(m[2]||m[3])],k=h.length
      if(k>s.length||m[3]&&k!==s.length)continue
      const e=m[1]?m.index+s.length:m.index+m[0].length-1,w=s.slice(-k)
      // 같은 글자의 다른 모양(敎·教)은 사전에 있는 쪽으로 바꾼다
      for(let i=0;i<k;i++)if(!base.part(w[i],h[i],h[i])){const v=[...TWIN.find(q=>q.includes(h[i]))||''].find(c=>base.part(w[i],c,c));if(!v){h.length=0;break}h[i]=v}
      if(h.length)out.push([e-k,e,w,h.join('')])
    }
    return out
  }
  /** 글 전체에서 한자를 적어 준 낱말. 한 낱말에 두 가지를 적었으면 뺀다 */
  function told(text){
    const m=new Map()
    for(const [,,w,h] of noted(text))if(w.length>1)m.set(w,m.has(w)&&m.get(w)!==h?'':h)
    return m
  }

  /** 선형 모델 하나: [자리, 갈래 수, 특징 수, 배율, 치우침 …] */
  function scores(m,x){
    const [at,k,n,scale,...b]=m,rows=k===2?1:k,out=new Array(k).fill(0)
    for(let r=0;r<rows;r++){
      let s=0
      const o=at+r*n
      for(let i=0;i<n;i++){const v=x[i];if(v)s+=v*W[o+i]}
      out[r]=s*scale+b[r]
    }
    if(k===2){const s=out[0];out[0]=-s/2;out[1]=s/2}
    return out
  }
  /** 글 전체에서 뜻이 뚜렷한 낱말 150개. 같은 문장에 없더라도 조금은 참고한다 */
  function topics(D){
    const m=new Map()
    if(D.tf)for(const i of [...D.tf.keys()].sort((a,b)=>sif[b]-sif[a]||a-b).slice(0,150))m.set(i,.3*Math.min(1,D.tf.get(i)))
    return m
  }
  /** 뜻을 가르는 둘레 낱말: '소화'는 밥·위와 함께, '소화(消火)'는 불·소방과 함께 */
  function clues(L,c,x,T,a,b,near){
    if(near.a!==a||near.b!==b){
      const [l,r]=V.sentence(x,a,b),word=x.slice(a,b),s=near.here=new Set()
      near.a=a;near.b=b
      for(let i=0;i<T.id.length&&T.a[i]<r;i++)if(T.a[i]>=l&&T.id[i]&&!(T.a[i]<b&&T.b[i]>a)&&T.b[i]<=r&&x.slice(T.a[i],T.b[i])!==word)s.add(T.id[i])
    }
    const [at,n,w,scale]=c,k=L.length
    for(let j=0;j<n;j++){
      const v=near.here.has(CI[at+j])?1:near.top?.get(CI[at+j])
      if(!v)continue
      if(k===2){const t=CW[w+j]*scale*v/2;L[0]-=t;L[1]+=t}
      else for(let r=0;r<k;r++)L[r]+=CW[w+r*n+j]*scale*v
    }
    return L
  }
  const soft=L=>{const m=Math.max(...L),p=L.map(v=>Math.exp(v-m)),s=p.reduce((a,b)=>a+b,0);return p.map(v=>v/s)}

  /** 뜻풀이나 훈에 나오는 낱말이 둘레에 있으면 그 뜻에 힘을 싣는다 */
  function hints(keys,x,T,a,b,near){
    if(!keys)return
    if(!near.map){
      const [l,r]=V.sentence(x,a,b),word=x.slice(a,b),m=near.map=new Map()
      for(let i=0;i<T.id.length;i++){
        const t=T.id[i]
        if(!t||(T.a[i]<b&&T.b[i]>a)||x.slice(T.a[i],T.b[i])===word)continue
        const w=T.a[i]>=l&&T.b[i]<=r?1:.3
        if((m.get(t)||0)<w)m.set(t,w)
      }
      if(near.page)for(const t of near.page)if(!m.has(t))m.set(t,.3)
    }
    let s=0
    for(let i=0;i<keys.length;i+=2){const w=near.map.get(keys[i]);if(w)s+=w*keys[i+1]/10*sif[keys[i]]}
    return Math.min(2,s)
  }

  /** 뒤따르는 꼴이 하다·되다·시키다 가운데 무엇이고, 얼마나 분명한지 */
  function formOf(x,b,tail){
    if(tail){
      const bit=FORMS.find(v=>v[1].test(tail))?.[0]
      // 유리한지역: 활용한 말 뒤에 다른 낱말이 붙어 있으면 둘레의 낱말을 믿기 어렵다
      return bit?[bit,endsWell(tail)||ENDS.test(tail)?5:8]:[0,0]
    }
    // 유리 한 지역(유리한 지역): '한' 뒤가 세는 말이 아니면 떨어져 읽힌 꼴이다
    const m=/^ 한 ([가-힣]+)/.exec(x.slice(b,b+16))
    return m&&!COUNT.test(m[1])?[2,5]:[0,0]
  }
  const VOTE=d.vote
  let doubt=false
  /** 이 자리의 뜻 후보와 확률. old는 원래 엔진의 답 */
  function weigh(key,x,T,a,b,near,old,only,tail=''){
    const m=SENSE[key]
    if(!m)return
    const [names,model,prior,keys,can,clue]=m
    let L=model?scores(model,f):names.map(()=>0)
    if(clue)clues(L,clue,x,T,a,b,near)
    L=L.map((v,i)=>v+prior[i]/10+(keys&&keys[i]?d.beta*(hints(keys[i],x,T,a,b,near)||0):0))
    // 유리(琉璃)하다 라는 말은 없다: 그 꼴로 쓰지 않는 뜻은 뒤로 미룬다
    if(can){
      const [bit,pull]=formOf(x,b,tail)
      if(bit&&can.some(c=>c&bit))L=L.map((v,i)=>can[i]&bit?v:v-pull)
    }
    if(old?.origin){
      const v=VOTE[old.basis||'']??(near.lesson?d.lessonVote[old.basis]:0),i=names.indexOf(old.origin)
      if(v&&i>=0)L[i]+=v
    }
    if(near.told&&!only){const i=names.indexOf(near.told.get(key));if(i>=0)L[i]+=4}
    if(near.agree&&!only){
      const s=near.agree.words?.get(key)
      if(s){const i=names.indexOf(s[0]);if(i>=0)L[i]+=s[1]}
    }
    if(near.agree?.chars&&!only)for(let i=0;i<names.length;i++){
      const h=names[i],w=key.replace('~','')
      if(!h)continue
      let t=0
      for(let k=0;k<w.length;k++){
        const c=h[k]
        if(!c||c==='·')continue
        const s=near.agree.chars.get(w[k]+c),m=(own(MU,w[k]+c)?MU[w[k]+c]:7)/10
        let v=0
        if(s)for(const q of s)if(q!==w&&!q.includes(w)&&!w.includes(q))v++
        t+=Math.max(0,Math.log((1+v)/(1+m)))
      }
      L[i]+=(w.length>1?d.share:d.share*.3)*Math.min(4,t)
    }
    if(near.lesson&&!only)for(let i=0;i<names.length;i++)if(SCHOOL.has(key+':'+names[i]))L[i]+=d.school1
    if(only)L=L.map((v,i)=>only.includes(names[i])?v:-99)
    const p=soft(L)
    base.debug?.(key+' '+names.map((h,i)=>(h||'0')+p[i].toFixed(2)+'(배움'+(model?scores(model,f)[i].toFixed(1):'-')+' 흔함'+(prior[i]/10).toFixed(1)+' 풀이'+(keys&&keys[i]?(d.beta*(hints(keys[i],x,T,a,b,near)||0)).toFixed(1):'0')+')').join(' '))
    let best=0
    for(let i=1;i<p.length;i++)if(p[i]>p[best])best=i
    if(p[best]<.97)doubt=true
    return {names,p,best}
  }
  /** 숫자 뒤에서 뜻이 정해지는 말: 3개국, 5개년, 2개소 */
  const COUNTED={개국:'個國',개년:'個年',개소:'個所',개사:'個社',개월:'個月',개교:'個校'}
  /** 이 말마디가 정말 그 낱말인지 (변+의 를 변의로 읽지 않는다) */
  function fits(word,tail,lesson){
    // 수업 화면에서는 교과 낱말에 무게를 둔다: 한대(寒帶) 기후, 전항(前項)
    const t=own(BLOCK,word)?BLOCK[word]:undefined,easy=lesson&&TERM.has(word)
    if(t!==undefined&&!easy&&(t===1||t.includes('|'+tail+'|')))return 0
    const r=own(RIGHT,word)?RIGHT[word]:undefined
    if(!r)return 1
    const s=scores(r[0],f),e=own(r[2],tail)?r[2][tail]:r[1],p=1/(1+Math.exp(s[1]-s[0]-e/10-(easy?2.5:0)))
    base.debug?.(word+'|'+tail+' 맞음 '+p.toFixed(2)+' (배움 '+(s[0]-s[1]).toFixed(1)+' 꼬리 '+(e/10).toFixed(1)+')')
    return p
  }

  const memo=new Map()
  /** 원래 사전이 아는 낱말의 뜻 (뜻이 하나인 말) */
  function known(w){
    let v=memo.get(w)
    if(v===undefined){
      v=own(LEX,w)?{origin:LEX[w][0][0],gloss:LEX[w][0][1]}:base.lookup?.(w)||null
      if(memo.size>4000)memo.clear()
      memo.set(w,v)
    }
    return v
  }
  const lexGloss=(w,h)=>own(LEX,w)?LEX[w].find(v=>v[0]===h)?.[1]:undefined
  const extraOf=w=>own(LEX,w)?LEX[w]:undefined
  const colour=(w,h)=>[...w].some((c,i)=>h[i]&&h[i]!=='·'&&base.part(c,h[i],h))
  function glossOf(word,origin,choices){
    return lexGloss(word,origin)||choices?.find(v=>v[0]===origin)?.[2]||''
  }

  function make(word,start,origin,p,choices,basis){
    const extra=(extraOf(word)||[]).filter(([h])=>h&&!choices?.some(v=>v[0]===h)).map(([h,g])=>[h,['비춤 문맥'],g])
    const all=[...(choices||[]),...extra]
    return {word,start,end:start+word.length,at:[...word].map((_,i)=>start+i),choices:all.length?all:[[origin,[],'']],
      origin,gloss:glossOf(word,origin,choices),provisional:p<d.sure,basis,p}
  }

  function isNumberBefore(x,a){
    let i=a-1
    while(i>=0&&x[i]===' ')i--
    return i>=0&&/[0-9]/.test(x[i])
  }

  /** 씨 앞이 사람 이름 자리인지: 김 씨, 홍길동 씨, A씨. 봉숭아 씨나 식물의 씨는 아니다 */
  function named(x,a){
    if(/[)\]》」』'"’”]$|\) $|[○◯0]{2} ?$/.test(x.slice(Math.max(0,a-12),a)))return true
    const m=/([가-힣A-Za-z○△□◇*]+) ?$/.exec(x.slice(Math.max(0,a-12),a))
    if(!m)return false
    const w=m[1]
    if(!/[가-힣]$/.test(w)||w.length===1)return true
    if(/(?:의|은|는|을|를|한|된|린|진|운|큰|작은|둔|인|이|가)$/.test(w)&&(w.length!==3||known(w.slice(0,2))&&!SURNAME.includes(w[0])||/의$/.test(w)&&known(w.slice(0,2))))return false
    return person(w,true)
  }
  /** 사전에 없는 말이거나, 사전에 있어도 사람을 가리키는 말 */
  function person(w,soft){
    if(natives.has(w)||plainWords.has(w))return false
    const k=known(w)
    // 재현 씨, 지수 씨: 한자어와 소리가 같은 이름은 문맥으로 정한다
    if(soft&&k)return true
    return !k||/사람|이름|인물|주인공|임금|장군|시인|화가|학자|운동가|정치가|의사/.test(k.gloss||'')
  }
  /** 띄어 쓰지 않은 이름과 씨: 박민수씨는 */
  function calledSsi(run,a){
    const m=/^([가-힣]{2,3})씨([가-힣]*)$/.exec(run),w=m?.[1]
    if(!m||!SURNAME.includes(w[0])||m[2]&&!isTail(m[2])||natives.has(w)||plainWords.has(w))return null
    // 이상국 씨는 사람, 채송화 씨는 꽃씨
    const k=known(w)
    return !k||w.length===3&&!/식물|풀|나무|꽃|열매|채소|곡식|뿌리/.test(k.gloss||'')?suffix('씨',a+w.length,'氏'):null
  }
  /** 우리말 뒤에 붙은 한 글자: 나라별로, 어린이용 */
  function freeEnd(run,a){
    for(let i=run.length-1;i>1;i--){
      const c=run[i],w=run.slice(0,i),rest=run.slice(i+1)
      if(FREE[c]?.test(rest)&&(!rest||endsWell(rest))&&!known(run.slice(i,i+2))&&(natives.has(w)||plainWords.has(w))&&!(c==='형'&&KIN.test(w)))return suffix(c,a+i,d.suf[c])
    }
    return null
  }
  const one=(c,h)=>d.oneGloss[c+h]||NOTE[c+h]||''
  const who=w=>w.length>1&&SURNAME.includes(w[0])&&(person(w)||w.length===3&&own(LEX,w)&&!LEX[w][0][1])
  /** 앞뒤 어울림만으로 아는 한 글자 말. 우리말이면 'native' */
  function plainSign(x,a,run,has){
    // …(GDP)은, '별똥별'은: 앞말에 바로 붙은 토씨
    if(/[A-Za-z\u3380-\u33dd%℃°)\]”’」』>]$|[^\s([<]['"]$/.test(x.slice(Math.max(0,a-2),a))&&JOSA.test(run))return 'native'
    const c=run[0],tail=run.slice(1),h=sign(x,a,run,who,has)
    if(h===undefined)return
    if(!h)return 'native'
    if(tail&&!JOSA.test(tail)&&!VERB.test(tail)&&!isTail(tail)||!base.part(c,h,h))return
    return make(c,a,h,.95,[[h,[],one(c,h)]],'글 전체 문맥')
  }
  /** 한 글자 한자어 */
  function single(x,T,a,run,D,near,has){
    for(const [s,before,after,h] of FIRM)if(run[0]===s&&after.test(x.slice(a+1,a+8))&&before.test(x.slice(Math.max(0,a-6),a))&&base.part(s,h,h))return make(s,a,h,.95,[[h,[],d.oneGloss[s+h]||'']],'글 전체 문맥')
    const c=run[0],tail=run.slice(1),o=own(ONE,c)?ONE[c]:undefined
    // 예, 고객님 / 자, 이제: 부르거나 대답하는 말. 'A' 은: 떨어져 적힌 토씨
    if((c==='예'||c==='자')&&!tail&&x[a+1]===','&&!/[가-힣] ?$/.test(x.slice(Math.max(0,a-2),a))||(c==='은'||c==='이')&&!tail&&/[A-Za-z0-9)\]'"”’」』>] $/.test(x.slice(Math.max(0,a-2),a)))return
    if(c==='할'&&!/[\d일이삼사오육칠팔구] ?$/.test(x.slice(Math.max(0,a-2),a)))return
    if(c==='시'&&/^(?:에|에는|에도|의|마다)?$/.test(tail)&&acts.has(/([가-힣]+) $/.exec(x.slice(Math.max(0,a-9),a))?.[1]))return make(c,a,'時',.95,[['時',[],d.oneGloss['시時']||'']],'글 전체 문맥')
    if(c==='씨'&&!named(x,a)||c==='안'&&/[○□△◇◯()] ?$/.test(x.slice(Math.max(0,a-2),a)))return
    if(!o||GLUED.test(x[a-1]||'')&&endsWell(run))return
    const [allow,right,tags,shift]=o
    if(tail&&!allow.includes('|'+tail+'|'))return
    V.features(x,T,a,a+1,tail,D,f)
    // 갈래: 이름씨 N, 매인 이름씨 B, 수 R, 매김씨 M, 다른 말의 일부 X
    const kinds=right[0],mv=shift&&own(shift,tail)?shift[tail]:null,kp=right[1]?soft(scores(right[1],f).map((v,i)=>mv?v+mv[i]/10:v)):[1]
    const s=weigh(c,x,T,a,a+1,near)
    const total=new Map()
    kinds.split('').forEach((k,i)=>{
      const p=kp[i]
      if(k==='X'){total.set('✗',(total.get('✗')||0)+p);return}
      let hs=tags[k]||(k==='R'?tags.M:k==='M'?tags.R:undefined)
      if(!hs){total.set('✗',(total.get('✗')||0)+p);return}
      let sum=0
      const q=hs.map(h=>{const j=s?s.names.indexOf(h):-1,v=j>=0?Math.max(s.p[j],1e-4):hs.length>1?1e-3:1;sum+=v;return v})
      hs.forEach((h,j)=>total.set(h,(total.get(h)||0)+p*q[j]/sum))
    })
    // 앞뒤가 받쳐 주지 않으면 믿기 어려운 뜻은 빼고 다시 고른다
    let gone=0
    for(const [h,p] of total)if(h&&h!=='✗'&&shy(x,a,run,h,p,has)){gone+=p;total.delete(h)}
    if(gone)for(const [h,p] of total)total.set(h,p/Math.max(1e-6,1-gone))
    let best='✗',bp=-1
    for(const [h,p] of total)if(p>bp){best=h;bp=p}
    if(gone>.9)best='✗'
    base.debug?.(run+' 갈래 '+kinds.split('').map((k,i)=>k+kp[i].toFixed(2)).join(' ')+' 뜻 '+[...total].map(([h,p])=>(h||'0')+p.toFixed(2)).join(' '))
    if(best==='✗'||best===''||bp<d.oneMin||!base.part(c,best,best))return
    return make(c,a,best,bp,[...total.keys()].filter(h=>h&&h!=='✗').map(h=>[h,[],d.oneGloss[c+h]||'']),'글 전체 문맥')
  }
  /** 구하다·변하다처럼 한 글자 + 하다 */
  function verbOf(x,T,a,run,D,near,first){
    const c=run[0],o=own(V1,c)?V1[c]:undefined,t=run.slice(1)
    const link=joined(c,t)
    // 화나다, 해치다, 수많은
    if(link&&base.part(c,link,link))return make(c,a,link,.95,[[link,[],d.oneGloss[c+link]||'']],'글 전체 문맥')
    if(!o||run.length<2||!VERB.test(t))return
    // 말뭉치에 드문 움직씨(권하다, 체하다)는 끝이 분명할 때만: 권한(權限)은 이름씨다
    if(first!==c+'하'&&!(ENDS.test(t)&&(CLEAR.test(t)||/^하[는고]/.test(t)&&!known(run.slice(0,2)))))return
    let h=o[0][0],p=1
    if(o.length>1){
      V.features(x,T,a,a+1,run.slice(1),D,f)
      const s=weigh(c+'~',x,T,a,a+1,near)
      if(s){h=s.names[s.best];p=s.p[s.best]}
    }
    if(!base.part(c,h,h)||p<.5)return
    return make(c,a,h,p,o.map(([k,g])=>[k,[],g]),'글 전체 문맥')
  }
  /** 이십, 삼백, 삼분의 */
  function numeral(run,a){
    let k=0
    while(k<run.length&&NUM.includes(run[k]))k++
    const tail=run.slice(k)
    if(k>=1&&tail.startsWith('분의')&&(tail==='분의'||(NUM.includes(tail[2])&&[...tail.slice(2)].every(c=>NUM.includes(c)||endsWell(c)))))k++
    else if(k<2||!BIG.test(run.slice(1,k))&&!/^[십백천만]/.test(run)||!(endsWell(tail)||own(ONE,tail[0])&&endsWell(tail.slice(1))))return
    if(/^(?:만일|천만에|이만|일일이|이천만|사만|만일에)$|^[백천만억](?:이|이야|이나|이고|이며|이라|이란|이라는|이면|이니|이다|이었다|이지만|이라도|이요)$|^천이(?:되|하|시|된|한|됐|했)/.test(run)||k<2||/^(.)\1/.test(run)||tail==='히'||/^[이조사]만(?:한|치|큼|하|해|저)/.test(run))return
    const word=run.slice(0,k)
    // 구조상, 이사로: 수가 아니라 낱말이다
    if(k===2&&tail&&(own(SENSE,word)||own(LEX,word))&&!endsWell(tail)&&!own(UNIT,tail[0])&&tail[0]!=='원')return
    const map={영:'零',일:'一',이:'二',삼:'三',사:'四',오:'五',육:'六',칠:'七',팔:'八',구:'九',십:'十',백:'百',천:'千',만:'萬',억:'億',조:'兆',분:'分'}
    const origin=[...word].map(c=>map[c]).join('')
    return make(word,a,origin,.95,[[origin,['수'],'수를 한글로 적은 말.']],'수')
  }
  /** 붙여 쓴 말: 아는 조각으로만 나뉠 때 */
  function compound(run){
    const n=run.length
    if(n<3||n>12)return
    const best=[{c:0,p:[],same:1}]
    // 상임+위원장과 상임위+원장처럼 똑같이 나뉘면 뒤 낱말이 긴 쪽으로 읽는다
    const tail=v=>{const q=v.p.at(-1);return q&&!v.bare?q[1]-q[0]:0},offer=(j,v)=>{const o=best[j];if(!o||v.c<o.c-1e-6||v.c<o.c+1e-6&&tail(v)>tail(o))best[j]=v;else if(v.c<o.c+1e-6&&tail(v)===tail(o))o.same+=v.same}
    for(let i=0;i<n;i++){
      const s=best[i]
      if(!s)continue
      for(let j=Math.min(n,i+7);j>=i+2;j--){
        if(i===0&&j===n)continue
        const w=run.slice(i,j)
        if(natives.has(w))offer(j,{c:s.c+(i?1.25:1),p:[...s.p,[i,j,0]],same:s.same})
        // 거리(街·距離)처럼 우리말이기도 한 말은 문맥에 묻는다. 우리말 뒤(깜박+거리다)에서는 우리말로 본다
        else if(both.has(w))offer(j,{c:s.c+1.05,p:[...s.p,[i,j,s.p.at(-1)?.[2]===0||w==='거리'&&run[i-1]==='의'||w==='재기'&&/(?:시간|길이|부피|온도|각도|체온|맥박|기온|거리|중량|속도|면적)$/.test(run.slice(0,i))?0:3]],same:s.same})
        else if(strong(w)&&!(s.p.at(-1)?.[2]===0&&d.ends.includes('|'+w+'|')))offer(j,{c:s.c+(own(LEX,w)&&LEX[w][0][2]?1.02:1.01),p:[...s.p,[i,j,1]],same:s.same})
      }
      // 문화의거리, 국방의의무
      if(s.p.length&&run[i]==='의'&&i+2<n)offer(i+1,{c:s.c+1.1,p:s.p,same:s.same,bare:true})
      if(s.p.length&&i<n&&isTail(run.slice(i)))offer(n,{c:s.c+(JOSA.test(run.slice(i))?.2:1.8),p:s.p,same:s.same,bare:s.bare})
      // 끝에 붙는 한 글자 (청소기의 기, 학생용의 용)
      const last=s.p.at(-1)
      if(last&&last[1]===i&&(i+1===n||endsWell(run.slice(i+1)))){
        const c=run[i],rest=run.slice(i+1),w=run.slice(last[0],i),h=last[2]===1?ending(c,rest,w):last[2]===0&&FREE[c]?.test(rest)&&!(c==='형'&&KIN.test(w))?d.suf[c]:''
        if(h||last[2]===1&&((own(d.suf,c)||d.after.includes(c))&&JOSA.test(rest)||(ALSO.includes(c)||c==='길'&&PATH.test(w))&&(JOSA.test(rest)||AFTER.test(rest)||'님분팀'.includes(c)&&ALSO_END.test(rest))))offer(i+1,{c:s.c+(h?1.3:2.2),p:h?[...s.p,[i,i+1,2,h]]:s.p,same:s.same,bare:!h})
      }
    }
    const r=best[n]
    base.debug?.('조각: '+run+' '+JSON.stringify(best.map(v=>v&&[v.c,v.p.length,v.same])))
    if(!r){
      // 개인보호+장구: 뒤가 모르는 말이어도 앞의 두 낱말은 분명하다
      for(let j=n-1;j>3;j--){const b=best[j];if(b&&b.same===1&&!b.bare&&b.p.length>1&&b.p.every(v=>v[2]===1))return b.p}
      return
    }
    if(r.same!==1||!r.p.some(v=>v[2]))return
    // 수강권, 점수차: 아는 낱말 하나에 한 글자가 붙은 것. 전+세계, 이상호(이름)처럼 달리 나뉘는 것은 뺀다
    if(r.p.length<2&&!(r.bare&&plain(run,r.p[0][1])))return
    return r.p.filter(v=>v[2])
  }
  const plain=(run,k)=>k>2||ALSO.includes(run[k])||run[k]==='길'||SAFE.includes(run[k])&&!NAMED.has(run.slice(0,2))&&!(HEAD.includes(run[0])&&strong(run.slice(1,3)))
  /** 낱말 뒤에 붙은 한 글자의 한자 (토씨가 맞지 않으면 빈칸) */
  const ending=(c,rest,w)=>{
    // 시장·청장·위원장: 기관 뒤의 장
    if(c==='장')return w.length>2&&/[시군구청원소관국부과실단회교처서]$/.test(w)&&JOSA.test(rest)?'長':''
    if(!own(d.suf,c)||HINGE[c]&&!HINGE[c].test(rest)||c==='상'&&!UPON.has(w)||c==='전'&&!acts.has(w))return ''
    // 이상호, 이용식, 정수용: 사람 이름과 모양이 같은 자리
    return w.length===2&&NAMED.has(w)&&c!=='형'&&c!=='적'&&c!=='별'?'':d.suf[c]
  }
  /** 이어 붙인 말의 조각으로 써도 되는 낱말 */
  const strong=w=>strongs.has(w)&&!weak.has(w)
  /** 청소용의 용, 학교별의 별 */
  const suffix=(c,at,h)=>base.part(c,h,h)?make(c,at,h,.95,[[h,[],d.oneGloss[c+h]||'']],'뒤에 붙는 말'):null

  /** 경제학과가 아니라면 경제학+과다: 긴 말이 같은 한자로 시작하는지 */
  function opens(long,w){
    const h=known(long)?.origin?.slice(0,w.length)
    return !!h&&!h.includes('·')&&(known(w)?.origin===h||own(SENSE,w)&&SENSE[w][0].includes(h))
  }
  const run=/[가-힣]+/gu
  /**
   * 한 덩어리의 글을 읽는다.
   * hits: 원래 엔진이 찾은 낱말. page: view()로 만든 글 전체의 문맥 (없으면 이 글만 본다)
   */
  function read(x,hits,page){
    doubt=false
    const T=tokens(x),D=page?page.vector:V.docVector([[T,1]]),top=page?.top||topics(D),out=[],at=new Map(),taken=[]
    const notes=noted(x)
    for(const h of hits){
      const k=notes.findIndex(([l,r])=>l<h.end&&r>h.start)
      if(k>=0&&(h.basis!=='한자 병기'||h.origin!==notes[k][3]))continue
      if(k>=0)notes.splice(k,1)
      // 한자를 괄호에 적어 준 말, 띄어 쓴 말은 그대로 둔다
      if(h.basis==='한자 병기'){h.provisional=false;h.p=1}
      if(h.basis==='한자 병기'||h.origin&&HANJA.test(x.slice(h.end,h.end+3))||x.slice(h.start,h.end)!==h.word){out.push(h);taken.push([h.start,h.end])}
      else at.set(h.start,h)
    }
    const ids=page?.ids||new Set(T.id),has=(...ws)=>ws.some(w=>{const i=surf.get(w);return i>0&&ids.has(i)})
    const heads=new Map()
    for(let i=0;i<T.a.length;i++)if(!heads.has(T.a[i]))heads.set(T.a[i],T.id[i])
    run.lastIndex=0
    const spans=[]
    let m
    while((m=run.exec(x)))spans.push([m[0],m.index])
    /** 낱말 하나를 저울질한다. 못 쓰면 null, 순우리말이면 'native' */
    function judge(w,a,tail,old,near,mid){
      // 유리 한 지역(유리한 지역): 띄어져 읽힌 '한'을 꼬리로 붙여 본다
      if(!tail&&!mid&&own(SENSE,w)&&Array.isArray(SENSE[w][4])&&SENSE[w][4].some(c=>c&2)){const m=/^ 한 ([가-힣]+)/.exec(x.slice(a+w.length,a+w.length+16));if(m&&!COUNT.test(m[1]))tail='한'}
      V.features(x,T,a,a+w.length,tail,D,f)
      if(!mid&&!tail&&verbal(x,a,a+w.length,w))return null
      const pr=mid||joined(w,tail)?1:fits(w,tail,near.lesson)
      if(pr<.5)return null
      const s2=own(SENSE,w)?weigh(w,x,T,a,a+w.length,near,old,undefined,tail):undefined
      let origin,p=1,basis='글 전체 문맥'
      const plain=!near.told?.has(w)&&wordSign(x,a,w,has)
      if(plain!==undefined&&plain!==false)origin=plain
      else if(own(COUNTED,w)&&/\d ?$/.test(x.slice(Math.max(0,a-2),a)))origin=COUNTED[w]
      else if(s2){origin=s2.names[s2.best];p=s2.p[s2.best]}
      else if(old?.origin){origin=old.origin;p=old.provisional?.9:1;basis=old.basis}
      else origin=known(w)?.origin
      if(origin===undefined)return null
      if(origin===''||d.mute.includes('|'+w+':'+origin+'|'))return 'native'
      if(!colour(w,origin))return null
      const same=old&&old.origin===origin,choices=old?old.choices:base.senses?.(w)
      const r=make(w,a,origin,p*Math.min(1,pr+.15),choices,same&&!old.provisional?old.basis:basis)
      if(same&&old.gloss)r.gloss=old.gloss
      if(!r.gloss)r.gloss=known(w)?.gloss||''
      if(r.choices.length===1&&!r.choices[0][2]&&r.choices[0][0]===origin)r.choices=[[origin,r.choices[0][1],r.gloss]]
      if(same&&old.clue&&!r.provisional)r.clue=old.clue
      return r
    }
    for(const [s,a] of spans){
      const n=s.length
      if(taken.some(([l,r])=>l<a+n&&r>a)){for(const [k,h] of at)if(k>=a&&k<a+n&&!taken.some(([l,r])=>l<h.end&&r>h.start))out.push(h);continue}
      const ssi=s.includes('씨')&&calledSsi(s,a)
      if(ssi){out.push(ssi);continue}
      const near={agree:page?.agree,page:page?.ids,told:page?.told,lesson:page?.lesson,top},old=at.get(a)
      const note=notes.find(([l,r])=>l>=a&&r<=a+n)
      if(note){
        const [l,r,w,h]=note,lead=s.slice(0,l-a),g=known(w)
        const e=lead.length>1&&!natives.has(lead)&&!plainWords.has(lead)&&!weak.has(lead)&&(own(LEX,lead)||own(SENSE,lead)||known(lead))?judge(lead,a,s.slice(l-a),at.get(a)?.word===lead?at.get(a):undefined,near,true):null
        if(e&&e!=='native')out.push(e)
        out.push(make(w,l,h,1,[[h,[],w.length>1?glossOf(w,h)||(g?.origin===h?g.gloss:''):one(w,h)]],'한자 병기'))
        continue
      }
      // 3학년, 10분간, 5명이상: 숫자 뒤의 단위
      const count=units(x,a,s,t=>AFTER.test(t),(u,i,names,tail)=>{
        V.features(x,T,i,i+1,tail,D,f)
        const r=weigh(u,x,T,i,i+1,near,undefined,names)
        return r&&names.includes(r.names[r.best])?[r.names[r.best],r.p[r.best]]:undefined
      },has)
      if(count){
        for(const [i,w,h,p] of count)if(colour(w,h)){
          const g=w.length>1?known(w):null
          out.push(make(w,a+i,h,p??.97,[[h,[],w.length>1?g?.origin===h?g.gloss:'':one(w,h)]],'글 전체 문맥'))
        }
        continue
      }
      // 앞에서부터 가장 긴 낱말
      let found=null
      // 120여 명을 붙여 쓴 '120여명'
      if(n>1&&s[0]==='여'&&own(UNIT,s[1])&&/[0-9십백천만억] ?$/.test(x.slice(Math.max(0,a-2),a))){
        for(const [i,h] of [[0,'餘'],[1,UNIT[s[1]]]])if(h!=='·'&&base.part(s[i],h,h))out.push(make(s[i],a+i,h,.95,[[h,[],d.oneGloss[s[i]+h]||'']],'글 전체 문맥'))
        continue
      }
      let miss=''
      // 같은 글에 한자를 적어 준 낱말
      if(near.told?.size)for(let k=Math.min(n,9);k>1;k--){
        const w=s.slice(0,k),t=s.slice(k),h=near.told.get(w)
        if(!h||own(SENSE,w)&&SENSE[w][0].includes(h)||t&&!endsWell(t)&&!ENDS.test(t)&&!joined(w,t))continue
        const g=known(w)
        found=make(w,a,h,.97,[[h,[],glossOf(w,h)||(g?.origin===h?g.gloss:'')]],'같은 글의 한자 병기');break
      }
      for(let k=Math.min(n,9);k>1&&!found;k--){
        const w=s.slice(0,k),tail=s.slice(k),is=old&&old.word===w
        if(plainWords.has(w)&&(!tail||endsWell(tail)||ENDS.test(tail))){found='native';break}
        if(vetoed(w,tail)){found='native';break}
        if(!is&&(k===n&&GLUED.test(x[a-1]||'')&&endsWell(w)||weak.has(w)||!own(LEX,w)&&!own(SENSE,w)&&!longs.has(w)||tail&&!endsWell(tail)&&!ENDS.test(tail)&&!joined(w,tail)))continue
        // 금융위+기보다 금융+위기: 뒤가 토씨가 아니면 온전한 두 낱말로 나뉘는지 먼저 본다
        if(k>2&&tail&&!JOSA.test(tail)&&own(LEX,w)){const c=compound(s),e=c?.at(-1);if(e&&c.length>1&&e[0]<k&&e[1]>k&&e[2]===1)continue}
        found=judge(w,a,tail,is?old:undefined,near,!!miss&&opens(miss,w))
        if(!found&&!miss&&k>2)miss=w
      }
      if(!found&&!old&&n>2)for(let k=Math.min(n-1,8);k>1&&!found;k--){
        const w=s.slice(0,k),tail=s.slice(k)
        if(!ENDS.test(tail)&&!endsWell(tail)&&!joined(w,tail)||weak.has(w)||own(LEX,w)||own(SENSE,w)||!known(w))continue
        found=judge(w,a,tail,undefined,near)
      }
      let end=a
      if(found&&found!=='native'){
        out.push(found);end=found.end
        // 보물+지도: 앞말 뒤에 토씨가 아닌 낱말이 이어 붙은 자리
        const rest=x.slice(end,a+n)
        // 학년별, 국가간, 학생당: 토씨처럼 붙어 넘어간 한 글자
        // 작업화(靴)처럼 다른 한자일 수 있는 '화'는 하다·되다가 이어질 때만 본다
        if(rest&&found.word.length>1&&(rest[0]!=='화'||TURN.test(rest))&&(!found.origin.endsWith('·')||FREE[rest[0]]?.test(rest.slice(1)))&&(rest.length===1||isTail(rest.slice(1)))&&'별적화간론당'.includes(rest[0])){
          const h=rest[0]==='당'?rest.length===1&&PER.test(x.slice(a+n,a+n+9))?'當':'':found.origin.endsWith('·')?d.suf[rest[0]]:ending(rest[0],rest.slice(1),found.word),r=h&&suffix(rest[0],end,h)
          if(r){out.push(r);end=r.end}
        }
        if(rest.length>1&&!isTail(rest)&&!ENDS.test(rest)&&!joined(found.word,rest)){
          const parts=compound(s)
          if(parts&&parts[0][0]===0&&a+parts[0][1]===found.end)for(const [i,j,kind,h] of parts.slice(1)){
            const r=kind===2?suffix(s[i],a+i,h):judge(s.slice(i,j),a+i,s.slice(j),at.get(a+i)?.word===s.slice(i,j)?at.get(a+i):undefined,near,true)
            if(r&&r!=='native'){if(kind!==2)r.basis='붙여 쓴 말';out.push(r);end=r.end}
          }
        }
      }
      else if(found){
        const r=freeEnd(s,a)
        if(r)out.push(r)
        end=a+n
      }
      // 붙여 쓴 말의 뒤쪽
      if(end===a){
        const e=numeral(s,a)||plainSign(x,a,s,has)||verbOf(x,T,a,s,D,near,verb.has(heads.get(a))?s[0]+'하':'')||single(x,T,a,s,D,near,has)
        if(e&&e!=='native'){out.push(e);end=e.end}
      }
      let more=false
      if(old&&!old.origin&&end===a)out.push(old)
      for(const [k,h] of at)if(k>=Math.max(end,a+1)&&k<a+n){
        const r=judge(h.word,k,x.slice(h.end,a+n),h,near,true)
        if(r&&r!=='native'){out.push(r);more=true}
        else if(!h.origin)out.push(h)
      }
      if(end===a&&!more){
        const last=freeEnd(s,a),parts=!last&&compound(s)
        if(last)out.push(last)
        if(parts)for(const [i,j,kind,h] of parts){
          if(kind===2){const r=suffix(s[i],a+i,h);if(r)out.push(r);continue}
          const r=judge(s.slice(i,j),a+i,s.slice(j),undefined,near,true)
          if(r&&r!=='native'){r.basis='붙여 쓴 말';out.push(r)}
        }
      }
    }
    return out.sort((p,q)=>p.start-q.start)
  }

  /** 화면 전체의 문맥. parts: [[글, 무게], …] */
  function view(parts,lesson=false){
    const list=parts.filter(([t])=>t).map(([t,w])=>[typeof t==='string'?tokens(t):t,w]),ids=new Set()
    for(const [T] of list)for(const i of T.id)if(i)ids.add(i)
    const vector=V.docVector(list)
    return {vector,ids,top:topics(vector),agree:null,lesson}
  }
  /** 같은 화면에서 확실해진 낱말의 뜻과, 그 낱말들이 쓰는 한자를 모은다 */
  function agree(hitsList){
    const sum=new Map(),chars=new Map(),words=new Map()
    for(const hits of hitsList)for(const h of hits){
      if(!h.origin||h.word.length!==h.origin.length||h.basis==='뒤에 붙는 말')continue
      if((h.p??(h.provisional?.6:1))<.88)continue
      let s=sum.get(h.word);if(!s)sum.set(h.word,s=new Map())
      s.set(h.origin,(s.get(h.origin)||0)+1)
      for(let k=0;k<h.word.length;k++){
        const c=h.origin[k]
        if(c==='·')continue
        const key=h.word[k]+c;let q=chars.get(key);if(!q)chars.set(key,q=new Set());q.add(h.word)
      }
    }
    for(const [k,s] of sum){
      const r=[...s].sort((a,b)=>b[1]-a[1])
      if(r.length===1||r[0][1]>=3*r[1][1])words.set(k,[r[0][0],Math.min(3,1.8+.4*r[0][1])])
    }
    return {words,chars}
  }
  /** 문맥이 전혀 없을 때 가장 흔한 뜻 */
  function usual(w){
    const m=own(SENSE,w)?SENSE[w]:undefined
    if(!m)return
    let best=-1
    m[0].forEach((h,i)=>{if(h&&(best<0||m[2][i]>m[2][best]))best=i})
    return best<0?undefined:m[0][best]
  }
  return {read,view,agree,told,usual,tokens,V,lex:LEX,extraOf,known,get doubt(){return doubt}}
}
