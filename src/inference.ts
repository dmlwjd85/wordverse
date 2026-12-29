import type { Mission } from './expedition';

// Each bridge reuses the actual mission and an earlier word with a shared sense.
// Keep the original discovery, star IDs, picture, reward and retry identity.
type Bridge = {
  target:string; anchor:string; shared:string; scene:string; hint:string;
  meanings:[string,string,string]; teaser:string;
};
export const bridges:Record<number,Bridge>={
  20:{target:'유충/어리다',anchor:'곤충/무리',shared:'충',scene:'잎을 갉아 먹던 유충이 나비가 됐어.',
    hint:'곤충의 ‘충’은 벌레야. ‘유’는 아직 어리다는 뜻이야.',
    meanings:['다 자라기 전의 벌레','벌레가 벗은 껍질','다 자란 나비'],teaser:'나비가 되기 전엔 어떤 이름으로 불릴까?'},
  21:{target:'지층/땅',anchor:'지하/땅',shared:'지',scene:'절벽의 지층 사이에서 조개 화석이 나왔어.',
    hint:'지하의 ‘지’는 땅이야. 케이크처럼 한 층씩 쌓인 모습을 떠올려 봐.',
    meanings:['흙과 모래가 쌓인 층','땅속에 난 동굴','땅이 갈라진 틈'],teaser:'절벽에 줄무늬가 생긴 비밀을 찾아보자.'},
  22:{target:'음파/소리',anchor:'파동/물결',shared:'파',scene:'박쥐는 되돌아온 음파로 벽을 찾아.',
    hint:'파동의 ‘파’는 물결이야. ‘음’은 소리지. 물결처럼 퍼지는 건 뭘까?',
    meanings:['퍼져 나가는 소리의 떨림','벽에 비친 빛','날갯짓으로 생긴 바람'],teaser:'물결처럼 퍼지는데 눈에는 안 보여. 박쥐는 이걸로 길을 찾아!'},
  23:{target:'서가/책',anchor:'도서/그림',shared:'서',scene:'도서관에서 빌린 책을 원래 있던 서가에 꽂았어.',
    hint:'도서의 ‘서’는 책이야. ‘가’는 물건을 얹는 선반이야.',
    meanings:['책을 꽂는 선반','책을 빌리는 곳','읽던 쪽에 끼우는 표시'],teaser:'도서관에서 책마다 정해진 집을 찾아 줄래?'},
  24:{target:'수묵/물',anchor:'묵화/먹',shared:'묵',scene:'검은 먹 하나로 옅은 안개까지 그렸어. 수묵의 비밀이 뭘까?',
    hint:'묵화의 ‘묵’은 먹이야. ‘수’는 물이지. 먹빛을 옅게 하려면?',
    meanings:['물과 먹','먹과 숯','물과 흰 물감'],teaser:'검은 먹만 있는데 옅은 안개를 그릴 수 있을까?'},
  25:{target:'기포/기운',anchor:'기체/기운',shared:'기',scene:'탄산수 뚜껑을 열자 기포가 떠올라 톡톡 터졌어.',
    hint:'기체의 ‘기’를 찾았니? ‘포’는 거품이야. 거품 속에 뭐가 들었을까?',
    meanings:['기체가 든 작은 방울','물 위에 뜬 얼음 조각','바닥에 가라앉은 가루'],teaser:'탄산수 속에 숨어 있다가 톡 터지는 건 뭘까?'},
  26:{target:'일출/해',anchor:'일식/해',shared:'일',scene:'일출을 보러 새벽부터 산꼭대기에 올랐어.',
    hint:'일식의 ‘일’은 해야. ‘출’은 밖으로 나온다는 뜻이야.',
    meanings:['해가 떠오름','해가 지는 일','달이 해를 가리는 일'],teaser:'일식과 같은 ‘일’인데 이번에는 세상이 환해져.'},
  27:{target:'하차/아래',anchor:'승차/타다',shared:'차',scene:'기차 문이 열리자 “하차하는 분 먼저!”라는 소리가 들렸어.',
    hint:'승차의 ‘차’는 탈것이야. ‘하’는 아래로 내려가는 걸 떠올려 봐.',
    meanings:['차에서 내림','차에 올라탐','차를 갈아탐'],teaser:'같은 문을 지나는데 승차와 반대로 하는 일은 뭘까?'},
  28:{target:'수로/물',anchor:'도로/길',shared:'로',scene:'저수지에서 논까지 수로를 냈더니 벼가 쑥쑥 자랐어.',
    hint:'도로의 ‘로’는 길이야. ‘수’는 물이지. 이 길로 무엇이 갈까?',
    meanings:['물이 흐르는 길','농부가 걷는 길','논에 물을 가두는 둑'],teaser:'차가 다니는 길 말고 저수지에서 논까지 이어지는 길도 있어.'},
  29:{target:'시침/때',anchor:'시계/때',shared:'시',scene:'세 시 정각이야. 시계에서 3을 가리키는 건 시침이래.',
    hint:'시계의 ‘시’는 때를 뜻해. ‘침’은 바늘이야. 지금 몇 시인지 알려 주는 건?',
    meanings:['시를 가리키는 바늘','분을 가리키는 바늘','초를 가리키는 바늘'],teaser:'세 시에 12를 가리키지 않는 바늘은 어느 걸까?'},
  30:{target:'착륙/닿다',anchor:'이륙/떠나다',shared:'륙',scene:'창밖의 활주로가 점점 가까워져. 곧 착륙한대!',
    hint:'이륙의 ‘륙’은 땅이야. ‘착’은 닿는다는 뜻이지.',
    meanings:['땅에 내려앉음','땅을 박차고 날아오름','하늘을 빙빙 돎'],teaser:'비행기가 땅을 떠났다가 다시 닿는 순간을 뭐라고 할까?'},
  31:{target:'수도/물',anchor:'도로/길',shared:'도',scene:'우리 동네 수도를 고치는 동안에는 세면대에서 물이 안 나와.',
    hint:'도로의 ‘도’는 길이야. 여기서 ‘수’는 물이야. 집까지 뭘 보내는 길일까?',
    meanings:['깨끗한 물을 보내는 시설','나라의 중심 도시','빗물이 빠지는 구멍'],teaser:'우리나라의 수도와 우리 집 수도, 뭐가 다를까?'},
  32:{target:'설경/눈',anchor:'폭설/사납다',shared:'설',scene:'밤새 폭설이 내렸어. 아침에 창을 열고 설경을 사진에 담았지.',
    hint:'폭설의 ‘설’은 눈이야. ‘경’은 눈앞에 펼쳐진 경치야.',
    meanings:['눈 덮인 풍경','눈이 세차게 내리는 소리','쌓인 눈의 깊이'],teaser:'폭설이 그친 뒤에도 남아 있는 ‘설’을 찾아보자.'},
  33:{target:'동작/움직임',anchor:'진동/떨다',shared:'동',scene:'소리를 끄고도 댄서의 동작을 따라 할 수 있었어.',
    hint:'진동의 ‘동’은 움직인다는 뜻이야. ‘작’은 무언가를 하는 거야.',
    meanings:['몸을 움직이는 모습','노래의 빠르기','춤을 추는 무대'],teaser:'진동의 ‘동’이 춤을 추는 사람한테도 숨어 있어.'},
  34:{target:'육지/뭍',anchor:'지면/땅',shared:'지',scene:'배에서 내리니 드디어 육지에 발을 디뎠어.',
    hint:'지면의 ‘지’는 땅이야. 육교의 ‘육’도 물 밖의 땅을 뜻해.',
    meanings:['물 밖으로 드러난 땅','바닷속 바닥','배 위의 넓은 바닥'],teaser:'바다를 건너온 내 발이 기다리던 곳은 어디일까?'},
};

export function infer(day:number,original:Mission) {
  const b=bridges[day];
  if(!b || original.target!==b.target || original.sentence) return;
  const mission:Mission={...original,prompt:original.word,scene:b.scene,
    ask:'여기서 ‘'+original.word+'’는 무슨 뜻일까?',choices:[...b.meanings],answer:0,clue:b.hint};
  const known='['+b.anchor+']';
  const link=day<25?known+'의 ‘'+b.shared+'’ 기억나?'
    :day<30?known+'에서 어떤 글자가 이어질까?':'먼저 짐작해 봐. 막히면 단서를 열어 봐!';
  return {mission,link:'뜻 탐정 · '+link,
    solved:'['+b.anchor+'] → ['+b.target+'] · '+b.meanings[0]};
}
