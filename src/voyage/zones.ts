// 우주의 일곱 구역. 글자별이 깨어난 둘레에만 하늘빛과 풍경이 살아난다.
import type { Act } from './attractions';
import { clamp, type Vec } from './steer';

export type ZoneName = 'star' | 'sea' | 'grass' | 'sand' | 'jungle' | 'tale' | 'snow';
export type Sight = { art: string; name: string; act: Act; sound: string; line: string };
type Rgb = [number, number, number];
export type Zone = {
  name: ZoneName;
  title: string;
  need: number; // 자율주행 길에 이 풍경이 열리는 깨운 별의 수
  warm: Rgb[]; // 어두운 곳부터 밝은 곳까지 여덟 빛깔
  cool: Rgb[];
  mist: Rgb;
  rail: string[]; // 철길, 침목, 기둥
  bits: string[];
  tints: string[];
  fall: number;
  sway: number;
  hello: string;
  sights: Sight[];
};
const list = (text: string): Sight[] => text.trim().split('\n').map((row) => {
  const [art, name, act, sound, line] = row.split('|');
  return { art, name, act: act as Act, sound, line };
});
export const zones: Zone[] = [
  {
    name: 'star', title: '은하 광장', need: 1,
    warm: [[5, 7, 25], [12, 14, 48], [26, 23, 78], [56, 34, 112], [104, 48, 146], [172, 74, 168], [236, 122, 170], [255, 198, 178]],
    cool: [[5, 7, 25], [8, 17, 50], [11, 32, 78], [16, 58, 110], [24, 96, 142], [46, 146, 170], [112, 204, 196], [206, 246, 214]],
    mist: [19, 19, 56], rail: ['#ffe08a', '#5a4bb0', '#3c3284'], bits: ['spark', 'plus', 'candy'], tints: ['#ffffff', '#ffeeb0', '#cfe3ff'], fall: 0.3, sway: 0.6,
    hello: '은하 광장이야! 여기서는 별빛이 폭죽처럼 반짝여!',
    sights: list(`
u_ring|고리 꼬마 행성|spin|plink|훌라후프 돌리는 행성이다! 빙글빙글!
u_ufo|고양이 비행접시|zoom|zoom|야옹! 외계 고양이가 접시를 운전한다!
u_station|꼬마 우주 정거장|flash|plink|창문마다 불이 켜졌다. 누가 살고 있나 봐!
u_hamster|햄스터 우주인|dance|giggle|찍찍! 볼주머니에 해바라기씨가 한가득이래!
u_comet|웃는 혜성|zoom|zoom|꼬리가 간지러워! 히히, 슈웅!
u_rover|달 탐사차|roll|thump|부릉부릉! 울퉁불퉁한 길이 제일 재미있대!
u_noodle|별빛 국숫집|heat|friend|후루룩! 은하수로 끓인 국수래!
u_booth|별 가득 전화 부스|flash|letter|따르릉! “여보세요, 거기 지구 맞나요?”
r_scope|둥근 천문대|flash|plink|망원경으로 보니까… 앗, 네 콧구멍이 보여!
r_crystal|별빛 수정|flash|letter|수정마다 네 얼굴이 비쳐! 열 명이다!`),
  },
  {
    name: 'sea', title: '바닷속 나라', need: 12,
    warm: [[3, 14, 34], [5, 26, 58], [8, 46, 84], [12, 74, 112], [20, 112, 142], [46, 158, 172], [122, 212, 204], [222, 250, 226]],
    cool: [[3, 12, 36], [6, 22, 64], [14, 36, 98], [26, 58, 134], [44, 92, 170], [84, 140, 204], [150, 196, 232], [226, 244, 252]],
    mist: [8, 44, 78], rail: ['#ffd1c2', '#2e8d9c', '#1c5e78'], bits: ['bubble1', 'bubble2', 'bubble2', 'bubble3'], tints: ['#ffffff', '#c9f1ff'], fall: -1.6, sway: 1.2,
    hello: '꼬르륵! 바닷속으로 들어왔어! 숨은 쉴 수 있으니까 걱정 마!',
    sights: list(`
s_coral|부채산호|swing|puff|살랑살랑! 산호가 부채질을 해 준다!
s_anemone|말미잘 집|dance|giggle|까꿍! 물고기가 말미잘 속에 숨었네!
s_seahorse|꼬마 해마|hop|boing|통통통! 해마가 꼬리로 콩콩 뛴다!
s_octopus|찻잔 문어|dance|friend|“차 한잔할래? 잔은 여덟 개 있어!”
s_wreck|가라앉은 배|swing|hum|삐거덕… 선장님은 문어한테 배를 넘겼대.
s_kelp|다시마 숲|swing|puff|흐물흐물! 다시마가 춤을 춘다!
s_ray|별무늬 가오리|zoom|whale|슈우웅~ 가오리가 양탄자처럼 난다!
s_shell|소라 집|hop|knock|똑똑! 소라에 귀를 대면 파도 소리가 나!
r_light|빨간 등대|flash|plink|반짝! 등대가 길을 비춰 줘. 고마워!
r_palm|야자수 해변|swing|puff|우주에서 해수욕! 튜브는 챙겼어?`),
  },
  {
    name: 'grass', title: '초록 들판', need: 4,
    warm: [[8, 18, 40], [12, 34, 58], [20, 60, 74], [40, 98, 84], [88, 148, 92], [160, 196, 104], [232, 228, 140], [255, 250, 206]],
    cool: [[8, 16, 48], [14, 32, 80], [26, 60, 122], [52, 104, 168], [98, 158, 208], [156, 206, 232], [214, 238, 242], [252, 252, 240]],
    mist: [26, 62, 92], rail: ['#fff3c4', '#a8683c', '#6d4632'], bits: ['petal', 'leaf', 'bee'], tints: ['#ffffff', '#fff3c9', '#ffe0ec'], fall: 0.9, sway: 2.6,
    hello: '초록 들판이다! 풀 냄새가 폴폴 나는 것 같아!',
    sights: list(`
m_sunflower|해바라기 밭|swing|plink|해바라기가 다 같이 너를 쳐다본다!
m_bees|꿀벌 그루터기|shake|hum|윙윙윙! 꿀 한 방울 맛볼래?
m_sheep|구름 양|hop|boing|메에~ 양 한 마리, 양 두 마리… 앗, 졸려!
m_picnic|소풍 바구니|hop|friend|샌드위치에 오이가 들었네! 아삭!
m_frog|개구리 연못|splash|boing|개굴! 개구리가 연잎에서 다이빙!
m_hay|병아리 건초|hop|giggle|삐약! 꼭대기는 내 자리야!
m_hedgehog|사과 고슴도치|roll|thump|데구루루! 사과를 등에 콕 꽂았네!
m_dandelion|왕 민들레|vanish|puff|후우~ 민들레 씨앗이 날아간다!
r_tree|그네 나무|swing|plink|그네다! 슈웅~ 한 번 더 밀어 줘!
r_mill|언덕 풍차|spin|puff|바람개비가 빙글빙글! 시원하다~`),
  },
  {
    name: 'sand', title: '노을 사막', need: 20,
    warm: [[26, 10, 40], [52, 16, 58], [96, 28, 70], [152, 50, 72], [208, 88, 70], [240, 140, 82], [252, 196, 120], [255, 236, 184]],
    cool: [[20, 12, 52], [38, 20, 80], [70, 34, 106], [118, 54, 122], [176, 86, 126], [226, 130, 126], [250, 184, 142], [255, 230, 190]],
    mist: [92, 38, 66], rail: ['#ffe7a6', '#b5563c', '#73324a'], bits: ['dot', 'plus', 'bee'], tints: ['#ffe2a0', '#ffc27a', '#fff3cf'], fall: 0.4, sway: 3,
    hello: '노을 사막이야! 모래가 금가루처럼 반짝이지?',
    sights: list(`
d_cactus|꽃 핀 선인장|dance|boing|안아 줄까? …아, 미안! 따가워!
d_oasis|오아시스|splash|puff|오아시스다! 꿀꺽꿀꺽, 살았다!
d_camel|방울 낙타|hop|thump|딸랑딸랑! 낙타 혹에는 간식이 들었대!
d_pyramid|꼬마 피라미드|flash|letter|문틈으로 금빛이 새어 나와! 누구 있어요?
d_meerkat|망보는 미어캣|hop|giggle|쏙! 두리번두리번… 이상 무!
d_lizard|멋쟁이 도마뱀|dance|toot|선글라스 쓴 도마뱀이 씩 웃는다!
d_pillars|옛 기둥|shake|knock|천 년 전에는 누가 살았을까?
d_fossil|공룡 화석|shake|thump|달그락달그락! 뼈가 춤을 춘다!
r_tent|별밤 천막|heat|plink|모닥불이 타닥타닥. 마시멜로 구워 줄까?
r_clock|모래시계탑|spin|friend|땡땡땡! 지금은 놀 시간이래!`),
  },
  {
    name: 'jungle', title: '열대우림', need: 32,
    warm: [[4, 20, 26], [6, 36, 36], [10, 60, 50], [22, 92, 62], [52, 130, 70], [108, 172, 84], [180, 212, 120], [238, 246, 190]],
    cool: [[5, 16, 34], [8, 30, 56], [14, 54, 80], [24, 88, 102], [46, 130, 126], [92, 174, 152], [160, 212, 182], [226, 246, 220]],
    mist: [12, 52, 52], rail: ['#e8d18a', '#6b4a2e', '#3d5a34'], bits: ['leaf', 'leaf', 'bee'], tints: ['#ffffff', '#d8ffb0', '#ffe9a0'], fall: 1.2, sway: 2.2,
    hello: '열대우림이다! 어디선가 새소리가 들리지?',
    sights: list(`
j_bloom|왕분홍꽃|grow|letter|꽃이 활짝! 낮잠 자기 딱 좋은 크기야!
j_banana|바나나 나무|shake|thump|후두둑! 바나나 비가 내린다!
j_toucan|왕부리새|many|giggle|안녕? 안녕? 어, 내 말을 따라 해!
j_treehouse|나무 위의 집|hop|knock|비밀 암호를 대라! …음, 바나나!
j_fall|무지개 폭포|splash|puff|콰르르! 폭포 뒤에 무지개가 떴다!
j_frog|빨간 눈 개구리|hop|boing|폴짝! 눈을 뜨니까 더 귀엽다!
j_sloth|느림보|swing|yawn|아… 안… 녀… 엉… (아직 인사하는 중)
j_butterfly|파란 왕나비|swing|plink|팔랑! 날개에서 별가루가 떨어진다!
r_shroom|버섯집|hop|boing|버섯집 지붕은 말랑말랑해! 통통!
r_cherry|꽃잎 나무|swing|letter|꽃잎 샤워다! 후우~`),
  },
  {
    name: 'tale', title: '동화 나라', need: 46,
    warm: [[34, 14, 58], [62, 24, 90], [106, 42, 126], [164, 70, 156], [218, 110, 172], [248, 158, 188], [255, 204, 208], [255, 240, 232]],
    cool: [[24, 20, 72], [44, 36, 112], [76, 62, 156], [116, 98, 198], [158, 142, 226], [198, 186, 244], [228, 222, 252], [250, 246, 255]],
    mist: [88, 48, 118], rail: ['#fff0f6', '#ff8fb4', '#a06ad8'], bits: ['heart', 'candy', 'note'], tints: ['#ffffff', '#ffd1e3', '#c6f2ff', '#ffe9a8'], fall: 0.6, sway: 1.4,
    hello: '동화 나라에 도착! 구름이 솜사탕이야!',
    sights: list(`
t_castle|꼬마 성|flash|friend|빰빠라밤! 임금님은 지금 간식 시간이래!
t_ginger|과자 집|shake|giggle|지붕을 한 입만… 안 돼, 안 돼!
t_unicorn|아기 유니콘|dance|letter|히잉! 갈기에서 무지개가 흘러!
t_teapot|찻주전자 집|heat|knock|보글보글! 굴뚝에서 홍차 냄새가 나!
t_lolly|사탕 나무|spin|candy|막대사탕이 빙글빙글! 무슨 맛이 좋아?
t_well|소원 우물|splash|letter|퐁당! 소원 하나 빌어 봐!
t_horse|흔들 목마|swing|thump|이랴! 제자리에서 달리는 게 더 어려워!
t_musicbox|오르골 곰|spin|coin|띠리링~ 곰이 발레를 한다!
r_cake|딸기 케이크 집|hop|giggle|문을 두드리면 크림이 묻어!
r_books|고양이 책탑|shake|hum|쉿, 고양이가 책 위에서 자고 있어.`),
  },
  {
    name: 'snow', title: '눈꽃 마을', need: 60,
    warm: [[6, 14, 44], [10, 28, 72], [18, 52, 104], [28, 88, 134], [44, 136, 158], [86, 188, 178], [160, 230, 204], [232, 255, 240]],
    cool: [[8, 14, 52], [16, 28, 86], [34, 50, 126], [62, 84, 168], [102, 128, 206], [150, 176, 230], [202, 220, 246], [244, 250, 255]],
    mist: [34, 56, 108], rail: ['#f4fbff', '#6b8fd0', '#46609e'], bits: ['snow', 'snow', 'plus'], tints: ['#ffffff', '#d5ecff'], fall: 1.4, sway: 1.8,
    hello: '눈꽃 마을이야! 하늘에 오로라가 춤을 춰!',
    sights: list(`
i_bear|아기 북극곰|dance|giggle|안녕! 앞발이 털장갑 같다!
i_sled|선물 썰매|zoom|zoom|슝! 선물이 하나 떨어졌… 앗, 잡았다!
i_fir|반짝 전나무|flash|friend|꼬마전구가 노래에 맞춰 깜박깜박!
i_cocoa|왕 코코아|heat|yawn|호로록! 마시멜로가 수영을 한다!
i_seal|공 돌리는 물범|roll|boing|통! 통! 코로 공을 백 번 튕겼대!
i_cabin|눈 덮인 통나무집|hop|knock|똑똑! 벽난로 옆자리 비었나요?
i_owl|흰 올빼미|flash|hum|부엉! 밤에는 내가 대장이야!
i_globe|눈 오는 유리공|shake|letter|흔들흔들! 유리공 안에 눈이 펑펑!
r_igloo|얼음집|cool|puff|으으 차가워! 근데 집 안은 따뜻하대.
r_cottage|굴뚝 집|hop|knock|똑똑! … “낮잠 자는 중이에요~”`),
  },
];
export const zoneOf = (name: ZoneName) => zones.find((z) => z.name === name)!;
/** 가운데 광장을 여섯 구역이 피자 조각처럼 둘러싼다. */
const ring: ZoneName[] = ['grass', 'sea', 'sand', 'tale', 'jungle', 'snow'];
export const plaza = 47; // 은하 광장의 반지름
export type Blend = { a: Zone; b: Zone; k: number }; // b가 섞인 정도 0..0.5
export function zoneAt(p: Vec): Blend {
  const r = Math.hypot(p[0], p[1] / 0.72, p[2]);
  const turn = (((Math.atan2(p[2], p[0]) / (Math.PI * 2)) * 6 + 6) % 6);
  const i = Math.floor(turn), u = turn - i;
  const own = zoneOf(ring[i]), next = zoneOf(ring[(i + (u > 0.5 ? 1 : 5)) % 6]);
  // 경계에서 두 구역의 빛깔이 서서히 섞인다.
  const side = clamp((0.16 - Math.min(u, 1 - u)) / 0.32, 0, 0.5);
  const core = clamp((plaza + 14 - r) / 28, 0, 1);
  if (core >= 0.5) return { a: zones[0], b: own, k: 1 - core };
  if (core > side) return { a: own, b: zones[0], k: core };
  return { a: own, b: next, k: side };
}
/** 뜻과 어울리는 풍경. 자율주행 길의 한가운데에 펼쳐진다. */
const scenes: [RegExp, ZoneName][] = [
  [/물|바다|강$|호수|못$|헤엄|흐르|흐를|배$|항구|항|잠기|잠길|깊|거품|비$/, 'sea'],
  [/불|뜨거|볕|모래|돌$|바위|쇠|옛|해|열|낮|땅|길|수레|구슬|보배/, 'sand'],
  [/얼음|눈$|차다|겨울|맑|수정|밤|따뜻/, 'snow'],
  [/나무|숲|잎|벌레|짐승|열매|재목|안개|살다|소리/, 'jungle'],
  [/풀|꽃|들판|마당|바람|동산|시골|심|자라|벗|함께|마을|집/, 'grass'],
  [/나라|왕|이야기|책|글|노래|춤|용|마음|달|상|꾸밀|변|만들/, 'tale'],
  [/별|하늘|빛|높|우주|날|전기|위|빠/, 'star'],
];
export const sceneFor = (gloss: string) => scenes.find(([r]) => r.test(gloss))?.[1];
/** 이번 길에 펼칠 풍경. 뜻에 맞는 곳을 먼저 고르고, 없으면 오래 못 본 풍경을 보여 준다. */
export function nextScene(gloss: string, awake: number, past: ZoneName[]): ZoneName {
  const open = zones.filter((z) => awake >= z.need).map((z) => z.name);
  const like = sceneFor(gloss);
  if (like && open.includes(like) && past.at(-1) !== like) return like;
  const rested = [...open].sort((a, b) => past.lastIndexOf(a) - past.lastIndexOf(b));
  return rested[0] ?? 'star';
}
export const sights = new Map(zones.flatMap((z) => z.sights.map((s) => [s.art, { ...s, zone: z.name }] as const)));
