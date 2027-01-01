import type { ZoneName } from './zones';
import type { Theme } from './theme';

export type Backdrop = ZoneName | 'park' | 'river';
export type SceneStop = { key: string; line: string; land?: Backdrop };
export type Course = { title: string; stops: SceneStop[] };
export type Courses = (Course | null)[];
export const capacity = 8;
export const backdrops: Record<Backdrop, string> = {
  star: '은하 광장',
  river: '노을 호수',
  sea: '산호 바다',
  park: '별빛 놀이공원',
  grass: '바람 들판',
  jungle: '열대우림',
  tale: '동화 나라',
  sand: '황금 사막',
  snow: '눈꽃 마을',
};
export type Place = {
  key: string;
  name: string;
  land: Backdrop;
  art: string;
  color: string;
  char?: string;
  word?: import('./railWords').RailWord;
  search?: string;
  model?: string;
};
const themes: Record<Theme, Backdrop> = {
  water: 'sea',
  leaf: 'jungle',
  sky: 'grass',
  star: 'star',
  snow: 'snow',
  light: 'park',
  heart: 'tale',
  song: 'tale',
  bloom: 'grass',
  candy: 'tale',
};
export function landscape(theme: Theme, name: string) {
  if (/사막|모래|뜨거|화산|태양|햇볕/.test(name)) return 'sand';
  if (/호수|강물|연못|강$/.test(name)) return 'river';
  return themes[theme];
}
export function location(id: string, name: string): Backdrop {
  if (['boat', 'sail', 'bridge', 'reservoir', 'dam', 'lily', 'lock', 'tap', 'channel'].includes(id))
    return 'river';
  if (/수중|잠수|음파|부표|구명|바다|물속|어항/.test(name)) return 'sea';
  if (/관람차|전기|조명|가로등|야경|신호등|자동차|발전/.test(name)) return 'park';
  if (/겨울|눈|얼음|빙/.test(name)) return 'snow';
  if (/화산|열기|태양|온도|모래/.test(name)) return 'sand';
  if (/로켓|우주|행성|망원경|달|빛|밤/.test(name)) return 'star';
  if (/식물|나무|정원|잎/.test(name)) return 'jungle';
  if (/음악|종|소리|악기|오르골|무지개/.test(name)) return 'tale';
  return 'grass';
}
export const clean = (v: unknown, n: number) =>
  typeof v === 'string'
    ? Array.from(v.replace(/[\p{Cc}\u202a-\u202e\u2066-\u2069]/gu, ' ').trim())
        .slice(0, n)
        .join('')
    : '';
export function readCourses(raw: unknown): Courses {
  return Array.from({ length: 3 }, (_, i) => {
    const c = Array.isArray(raw) ? raw[i] : null;
    if (!Array.isArray(c?.stops)) return null;
    const stops: SceneStop[] = [];
    for (const stop of c.stops.slice(0, capacity)) {
      if (typeof stop?.key !== 'string' || !/^(star|item|word):.{1,48}$/u.test(stop.key)) continue;
      const land = typeof stop.land === 'string' && Object.hasOwn(backdrops, stop.land) ? stop.land : undefined;
      stops.push({ key: stop.key, line: clean(stop.line, 54), ...(land ? { land } : {}) });
    }
    return stops.length ? { title: clean(c.title, 20) || `나의 모험 ${i + 1}`, stops } : null;
  });
}
// Read meaning keys, not just the visible Hangul. 수상 over the river
// must not be suggested by 셈 수 or 상을 받을 때의 상.
const links: Record<string, [Backdrop, string]> = {
  'star:수水/star:중中': ['sea', '물 수, 속 중. 수중으로 쏙! 물고기들이 길을 안내해 줘.'],
  'star:수水/star:상上': ['river', '물 수, 위 상. 수상으로 둥실! 물 위에 햇살이 반짝여.'],
  'star:화火/star:산山': ['sand', '불 화, 뫼 산. 저 멀리 화산에서 연기가 올라와!'],
  'star:전電/star:기氣': ['park', '전기가 도착했어. 깜깜했던 마을에 불이 켜지네!'],
  'item:boat/item:train': ['sea', '종이배 밑에 터널이 숨어 있었어. 수중 열차가 온다!'],
  'item:dam/item:park': ['park', '댐에서 만든 전기가 여기까지 왔어. 관람차가 움직인다!'],
  'item:train/item:park': ['park', '터널 끝이 환해졌어. 이번에는 관람차를 타고 하늘로!'],
};
export const connection = (previous: string | undefined, p: Place) =>
  links[previous?.split('/')[0] + '/' + p.key.split('/')[0]];
export function sceneName(place: Place, land: Backdrop) {
  return place.word && place.land === land ? place.word.view : backdrops[land];
}
export function script(p: Place, land: Backdrop, i: number, n: number, previous?: string) {
  if (p.word && p.land === land) return p.word.meaning;
  const link = connection(previous, p);
  if (link?.[0] === land) return link[1];
  const intros: Record<Backdrop, string> = {
    sea: '산호 사이에서 반짝이는 길을 찾았어!',
    river: '물결을 따라가면 어디가 나올까?',
    park: '불빛이 하나씩 켜져. 축제가 시작됐어!',
    grass: '풀밭 너머로 바람이 등을 밀어 줘.',
    jungle: '나뭇잎 사이로 누가 손을 흔들었어.',
    tale: '구름에서 달콤한 노랫소리가 들려!',
    snow: '발자국이 눈꽃 마을까지 이어졌어.',
    sand: '모래 언덕에 금빛 지도가 숨어 있었어.',
    star: '별똥별이 지나간 자리를 따라가 보자!',
  };
  if (i === n - 1 && n > 1) return '여기가 편지 속 그곳이야! 우리가 지나온 길이 반짝여.';
  if (i === 0 && n > 1)
    return p.char
      ? `‘${p.name}’ 별에 편지가 왔어. “빛나는 길을 따라와!”`
      : '어라? 작은 편지가 떨어졌어. “빛나는 길을 따라와!”';
  return intros[land];
}
