// 뜻에 어울리는 별의 모습과 흩날리는 조각.
export type Theme =
  | 'water' | 'bloom' | 'leaf' | 'light' | 'snow' | 'sky' | 'song' | 'heart' | 'star' | 'candy';

/** fall은 가라앉는 정도(음수면 떠오른다), sway는 살랑거림. */
export const homes: Record<Theme, { bits: string[]; tints: string[]; fall: number; sway: number }> = {
  water: { bits: ['bubble1', 'bubble2', 'bubble2', 'bubble3'], tints: ['#ffffff', '#c9f1ff', '#ffe3f4'], fall: -1.5, sway: 1.1 },
  bloom: { bits: ['petal'], tints: ['#ffffff', '#ffe0ec', '#fff3c9'], fall: 1.5, sway: 2.4 },
  leaf: { bits: ['leaf', 'leaf', 'bee'], tints: ['#ffffff', '#fff0a8', '#ffd0a0'], fall: 1.6, sway: 2.2 },
  light: { bits: ['bee', 'spark'], tints: ['#fff6b8', '#ffe07a', '#ffd0a0'], fall: -0.4, sway: 1.3 },
  snow: { bits: ['snow', 'plus'], tints: ['#ffffff', '#d5ecff'], fall: 1, sway: 1.7 },
  sky: { bits: ['feather', 'plus'], tints: ['#ffffff', '#d9e6ff'], fall: 0.9, sway: 2.8 },
  song: { bits: ['note', 'note', 'plus'], tints: ['#ffffff', '#ffd9ea', '#cdeaff', '#d3ffd8'], fall: -0.9, sway: 1.6 },
  heart: { bits: ['heart', 'plus'], tints: ['#ffffff', '#ffe3b8', '#e3ceff'], fall: -0.8, sway: 1.2 },
  star: { bits: ['spark', 'plus', 'candy'], tints: ['#ffffff', '#ffeeb0', '#cfe3ff', '#ffd2ea'], fall: 0.6, sway: 0.8 },
  candy: { bits: ['candy'], tints: ['#ffd1e3', '#ffe9a8', '#c6f2ff', '#d9ccff', '#c9f7cf'], fall: 2.2, sway: 0.6 },
};
const themes: [RegExp, Theme][] = [
  [/바람|날다|날개|하늘|공기|공중|구름|오르|높|위|새$|가볍/, 'sky'],
  [/물|바다|강$|호수|못$|샘|헤엄|비$|씻|젖|흐르|흐름|항구|배$|잠기/, 'water'],
  [/눈$|얼음|차다|차갑|겨울|춥|서늘/, 'snow'],
  [/꽃|봄|피다|향기|아름/, 'bloom'],
  [/나무|숲|풀|잎|심|자라|열매|가을|동산|밭|뿌리|씨/, 'leaf'],
  [/빛|불|밝|별|달$|해$|볕|밤|낮|아침|비추|전기|따뜻/, 'light'],
  [/소리|노래|말|듣|글|읽|부르|묻|답|배움|배우|학교|책|풍류|즐/, 'song'],
  [/마음|사랑|벗|사람|아이|어머니|아버지|아들|손$|목숨|몸|집|나라|지키|돕|함께|친|느끼/, 'heart'],
];
export const themeFor = (gloss: string): Theme => themes.find(([r]) => r.test(gloss))?.[1] ?? 'star';

const worlds: [RegExp, string, string][] = [
  [/물|바다|강$|호수|못$|샘|헤엄|비$|흐르|흐름|항구|배$|젖|씻|잠기/, 'p_sea', 'r_light'],
  [/눈$|얼음|차다|차갑|겨울|춥|서늘|희/, 'p_snow', 'r_igloo'],
  [/꽃|봄|피다|향기|아름|빛깔|곱/, 'p_blossom', 'r_cherry'],
  [/나무|숲|풀|잎|심|자라|열매|짐승|동산|벌레|뿌리|씨/, 'p_forest', 'r_tree'],
  [/글|책|배움|배우|학교|읽|말|쓰다|그림|알다|생각|지혜|묻|답|법/, 'p_book', 'r_books'],
  [/먹|밥|음식|맛|쌀|달다|마시/, 'p_cake', 'r_cake'],
  [/바람|날다|날개|돌다|가을|곡식|밭|가볍|움직/, 'p_wind', 'r_mill'],
  [/때|날$|늘|사이|시간|오래|해마다|옛/, 'p_town', 'r_clock'],
  [/사람|집|곳|마을|나라|도시|길|가게|사다|팔|돈|함께|만들|도구|일$/, 'p_town', 'r_cottage'],
  [/하늘|별|달$|해$|높|멀|보다|우주|살피/, 'p_crystal', 'r_scope'],
  [/불|따뜻|밤|잠|자다|산$|땅|돌$|뜨겁|볕|온도/, 'p_spring', 'r_tent'],
  [/빛|밝|구슬|거울|보배|맑/, 'p_crystal', 'r_crystal'],
];
const planets = ['p_forest', 'p_town', 'p_blossom', 'p_wind', 'p_crystal', 'p_cake', 'p_book', 'p_spring', 'p_sea', 'p_snow'];
const props = ['r_shroom', 'r_cottage', 'r_tree', 'r_cherry', 'r_tent', 'r_mill', 'r_crystal', 'r_scope', 'r_clock', 'r_palm'];
const known = new Map<string, { planet: string; prop: string }>();
export function worldFor(gloss: string, id: string) {
  let world = known.get(id);
  if (!world) {
    const hit = worlds.find(([r]) => r.test(gloss));
    const n = [...id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
    world = { planet: hit?.[1] ?? planets[n % planets.length], prop: hit?.[2] ?? props[(n >>> 3) % props.length] };
    known.set(id, world);
  }
  return world;
}
