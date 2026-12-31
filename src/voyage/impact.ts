import lines from './planetLines.json';
import type { Theme } from './theme';

// Dialogue is indexed by sound. Where the pun depends on a meaning, use the
// exact root that was facing the ship at contact, never the colour alone.
export const planetLines: Readonly<Record<string, string>> = lines;
type Family = [Theme, string, string, string, string];
export const styles = {
  splash: ['water', 'splash', '#60dfff', '어푸! 물방울이 코에 쏙!', '파도가 아직도 출렁여!'],
  frost: ['snow', 'crack', '#bcefff', '아얏, 얼음 조각이 톡!', '딱! 고드름이 흔들려!'],
  flame: ['light', 'sizzle', '#ff8049', '앗 뜨거! 내 볼이 활활!', '반짝! 불똥이 날아갔어!'],
  bolt: ['light', 'pop', '#ffde54', '찌릿! 내 머리가 쭈뼛!', '지직! 불이 깜빡했어!'],
  leaf: ['leaf', 'puff', '#93df5d', '아야! 잎사귀가 후두둑!', '꼭 잡아! 가지가 흔들려!'],
  petals: ['bloom', 'plink', '#ff95cc', '앗, 내 꽃잎이 팔랑!', '에취! 콧속에 꽃가루가!'],
  notes: ['song', 'toot', '#e9a4ff', '아야도 박자에 맞춰야지!', '삑! 높은 소리가 나왔어!'],
  heart: ['heart', 'hiccup', '#ff8398', '깜짝! 가슴이 콩콩!', '아이코! 두근두근해!'],
  air: ['sky', 'puff', '#95dfff', '손잡이 꽉! 바람이 휘잉!', '아야! 구름에 부딪힐 뻔!'],
  count: ['candy', 'candy', '#ffe875', '혹이 하나, 둘… 아야!', '어라? 몇까지 셌더라?'],
  book: ['song', 'letter', '#8cbeff', '책갈피가 빠졌어!', '아이코! 글자들이 와르르!'],
  rock: ['star', 'knock', '#ffb273', '쿵! 조약돌이 데구루루!', '앗! 울퉁불퉁해졌어!'],
  orbit: ['star', 'boing', '#ffcf66', '으앗! 별고리가 빙그르르!', '살살! 혹이 또 나겠어!'],
  sleep: ['snow', 'snore', '#aeacff', '으응… 꿈에서 콩 했어.', '아야… 이불 덮어 줘…'],
  tool: ['light', 'click', '#70edcb', '덜컹! 나사 하나 빠졌어!', '아이고! 바퀴가 거꾸로 돌아!'],
  chime: ['star', 'bell', '#ffec8c', '딸랑! 온몸이 울렸어!', '별 하나가 귀에 쏙!'],
  time: ['light', 'plink', '#ffa4a2', '내 시계가 움찔했어!', '똑딱! 지금은 아야 할 시간!'],
} as const satisfies Record<string, Family>;
export type Style = keyof typeof styles;
const specially: Record<string, [Style, string, string?]> = {
  수水: ['splash', '아야! 내 물이 다 튀었잖아!', '어푸! 콧속에 물이 쏙!'],
  수數: ['count', '하나, 둘, 셋… 아얏!', '다시 세야 하잖아! 하나…'],
  수手: ['heart', '아야! 손바닥이 찌릿해!', '악수는 살살 해 줘!'],
  수樹: ['leaf', '아이고, 내 나뭇잎이 우수수!'],
  수首: ['orbit', '아이코! 고개가 휙 돌아갔어!'],
  수受: ['heart', '받을 준비가 안 됐는데!'],
  수授: ['book', '아야! 줄 게 있었는데 놓쳤어!'],
  수收: ['count', '애써 모은 구슬이 흩어졌어!'],
  수修: ['tool', '고칠 곳이 하나 더 생겼네!'],
  수輸: ['tool', '덜컹! 옮기던 짐이 쿵!'],
  상上: ['air', '아야! 위로 솟구칠 뻔!', '내 꼭대기에 혹이 쏙!'],
  상賞: ['chime', '앗! 내 상장이 구겨졌어!', '아야야! 금메달이 뎅그렁!'],
  상想: ['book', '어라? 무슨 생각 중이었지?'],
  상象: ['air', '아야! 내 모습이 찌그러졌어!'],
  상傷: ['heart', '아얏! 반창고 좀 줘!'],
  중中: ['orbit', '콩! 한가운데를 맞혔네!', '속까지 울렸어! 우웅!'],
  중重: ['rock', '으읏! 배가 꽤 무겁네!'],
  공空: ['air', '아야! 구름이 다 흩어졌어!', '앗, 하늘이 빙글빙글!'],
  공工: ['tool', '망치인 줄 알았잖아!'],
  화火: ['flame', '앗 뜨거! 불똥이 톡톡!', '아얏! 후 불어 줄래?'],
  화花: ['petals', '아얏! 꽃잎 한 장 떨어졌어!'],
  화和: ['heart', '아야! 우리 화해하자!'],
  화化: ['orbit', '동그라미가 납작해졌어!'],
  전電: ['bolt', '찌릿! 내 불이 깜빡했어!'],
  전轉: ['tool', '아이고! 거꾸로 돌아가!'],
  전前: ['heart', '앞을 좀 봐 줘! 아이쿠!'],
  전田: ['leaf', '앗! 내 밭에 배가 심겼네!'],
  해海: ['splash', '철썩! 물고기까지 놀랐어!'],
  해解: ['book', '아야! 묶은 끈이 풀렸어!'],
  목木: ['leaf', '으악, 내 가지가 휘었어!'],
  목目: ['heart', '눈을 깜빡할 틈도 없었어!'],
  일日: ['chime', '아야! 해님이 깜짝 놀랐어!'],
  일一: ['count', '딱 한 번인데도 찡해!'],
  월月: ['chime', '내 보름달이 반달 됐어!'],
  산山: ['rock', '앗, 산꼭대기에서 돌이 톡!'],
  산算: ['count', '더하기 하다가 빼 버렸어!'],
  풍風: ['air', '아이쿠! 내 바람이 샜어!'],
  음音: ['notes', '도레미파… 아야!', '쿵! 내 노래가 끊겼어!'],
  악樂: ['notes', '내 악보에 쉼표가 생겼어!'],
  금金: ['chime', '쨍! 금빛 가루가 날려!'],
  시時: ['time', '아야! 시계가 멈춘 줄!'],
  빙氷: ['frost', '앗! 얼음이 쩌적!'],
  설雪: ['frost', '폭! 눈사람 코가 빠졌어!'],
  설說: ['book', '놀라서 말문이 막혔어!'],
  방防: ['tool', '아야! 막을 틈이 없었어!'],
  방放: ['air', '앗! 잡고 있던 끈을 놨어!'],
  지池: ['splash', '풍덩! 연못이 출렁했어!'],
  지地: ['rock', '쿠궁! 땅이 흔들렸어!'],
  지紙: ['book', '내 종이에 주름이 쭈글!'],
  저貯: ['splash', '아야! 모아 둔 물이 찰랑!'],
  광光: ['chime', '앗, 내 빛이 사방으로 튀었어!'],
  성星: ['orbit', '아얏, 내 꼬리가 꼬였어!'],
  차車: ['tool', '끼익! 멈춤 단추는 여기야!'],
  강江: ['splash', '출렁! 강물에 돌 던진 줄!'],
  동動: ['tool', '아야! 가만있어도 움직여!'],
  동冬: ['frost', '아야! 눈덩이가 굴러가!'],
  안眼: ['heart', '아이쿠, 눈물이 핑 돌아!'],
};
const roots: [RegExp, Style][] = [
  [/^[水河湖江洋海池漁泉浪波雨流川港泳淚浦溪潮浴濕湯酒油液滴沈浮]$/, 'splash'],
  [/^[火焰炎熱燒炭煙溫]$/, 'flame'],
  [/^[雪氷冷凍冬霜寒]$/, 'frost'],
  [/^[電雷]$/, 'bolt'],
  [/^[花春香美]$/, 'petals'],
  [/^[樹草木森林葉竹茶果苗植種穀菜米松枝根綠山]$/, 'leaf'],
  [/^[音聲歌唱樂鼓琴舞鳴聽耳]$/, 'notes'],
  [/^[字書文讀冊語詩筆紙學校答言記話問]$/, 'book'],
  [/^[風空天雲飛高羽鳥翼氣]$/, 'air'],
  [/^[愛情心友親兒身人手足頭目口喜笑安]$/, 'heart'],
  [/^[石岩土地壁砂巖谷重]$/, 'rock'],
  [/^[年時分秒昔今晝夕週期]$/, 'time'],
  [/^[算數一二三四五六七八九十百千萬量半計]$/, 'count'],
  [/^[機力動工具器作輪車修轉門]$/, 'tool'],
  [/^[金光銀鐵鐘玉寶晶明照色陽]$/, 'chime'],
];
const defaultStyle: Record<Theme, Style> = {
  water: 'splash',
  bloom: 'petals',
  leaf: 'leaf',
  light: 'chime',
  snow: 'frost',
  sky: 'air',
  song: 'notes',
  heart: 'heart',
  star: 'orbit',
  candy: 'count',
};
export type Face = { root?: string; rank?: number; theme: Theme; gloss: string; color: string };
export function impactFor(char: string, face: Face | undefined, hit: number) {
  const code = char.codePointAt(0) ?? 0;
  const mark = face?.root ?? '';
  const special = specially[char + mark];
  const style: Style = face
    ? (special?.[0] ?? roots.find(([re]) => re.test(mark))?.[1] ?? defaultStyle[face.theme])
    : 'sleep';
  const [theme, sound, accent, a, b] = styles[style];
  const seed = (Math.imul(code, 31) + (mark.codePointAt(0) ?? 0)) >>> 0;
  const sleeping = [
    '으응… 꿈에서 콩 했어.',
    '아야… 베개가 어디 갔지?',
    '쿨쿨… 코가 간질간질…',
    '으앙… 이불이 벗겨졌어…',
    '앗… 낮잠을 조금만 더…',
    '아이쿠… 달콤한 꿈이었는데…',
  ];
  const first = special?.[1] ?? planetLines[char] ?? '앗! 깜짝이야!';
  const again = [
    '아야야! 이번엔 반대쪽!',
    '호 해 주면 금방 나아!',
    '잠깐, 반창고 붙이는 중!',
    '으앗, 살살 부탁해!',
    '조금만 더 천천히 와 줘!',
    '찡… 눈물이 핑 돌았어!',
  ];
  const lines = face ? [first, special?.[2] ?? a, again[seed % again.length], b] : sleeping;
  return { style, theme, sound, accent, seed, text: lines[(hit + (face ? 0 : code)) % lines.length] };
}

// One greeting per contact. Release only after the ship leaves the surface.
export class ContactLog {
  private touching = new Set<string>();
  private hits = new Map<string, number>();
  private next = 0;
  get active() {
    return this.touching.size > 0;
  }
  leave(char: string) {
    this.touching.delete(char);
  }
  clear() {
    this.touching.clear();
    this.hits.clear();
    this.next = 0;
  }
  nextLine(char: string, face: Face | undefined) {
    const id = char + (face?.root ?? face?.gloss ?? '');
    return impactFor(char, face, this.hits.get(id) ?? 0).text;
  }
  enter(char: string, face: Face | undefined, now: number) {
    if (this.touching.has(char)) return;
    this.touching.add(char);
    if (now < this.next) return;
    this.next = now + 0.86;
    const id = char + (face?.root ?? face?.gloss ?? '');
    const count = this.hits.get(id) ?? 0;
    this.hits.set(id, count + 1);
    return impactFor(char, face, count);
  }
}
