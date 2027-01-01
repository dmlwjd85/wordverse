import glossary from '../glossary.json';
import { compounds } from '../compounds';
import type { Place, Backdrop, Course } from './course';

type Region = Backdrop | 'lava' | 'sky' | 'cave' | 'city' | 'storm';
export type RailWord = { parts: Place[]; region: Region; view: string; meaning: string };
const areas: [Region, string, string, string][] = [
  [
    'river',
    '노을 물길',
    'r_light',
    '수상/水上 수면/水面 해상 해수 호수 항해 항구 수평선 선박 파도 해안 수로 수도/水道 온수 수온 상류 하류 급류 폭포 등대 일몰 낙조 일출 해풍 해무 유수 수차 철교',
  ],
  ['sea', '산호 터널', 's_ray', '수중 잠수 심해 해저 잠수함 잠항 수영 해양 해류 해초 유영 수생 기포 수압 방수'],
  [
    'sky',
    '구름 회랑',
    'c_teal',
    '공중 상공 고공 천공 비행 비상 상승 이륙 고도 항공 하강 기류 공기 공항 착륙 항로 강풍 낙하 낙하산 기온 고산',
  ],
  ['lava', '용암 동굴', 'a_fire', '화산 용암 화구 지열 화력 고온'],
  ['snow', '빙하 협곡', 'a_ice', '설산 빙산 빙하 설원 강설 설경 폭설 설화 적설 빙결 해빙 유빙'],
  [
    'star',
    '별똥별 궤도',
    'u_comet',
    '우주 혜성 행성 유성 성운 우주선 위성 운석 천문 천체 천문대 달빛 월광 월출 월면 일식 월식 지구 공전 자전 중력 태양 공간 빛 광선',
  ],
  ['cave', '수정 광산', 'r_crystal', '광산 수정 보석 광물 동굴 지하 암석 화석 암벽 지층 지각 낙석'],
  [
    'jungle',
    '나무 터널',
    'r_tree',
    '삼림 수목 식물 동물 맹수 식목 곤충 초식 육식 산중 공룡 생태 생물 자연 낙엽 생장',
  ],
  ['grass', '바람 들판', 'r_mill', '초원 목장 풍차 풍력 야외 지상 육지 지면 고향 식사 과실 사과/沙果'],
  ['storm', '번개 고개', 'a_bolt', '폭우 강우 폭풍 우산 우비'],
  [
    'city',
    '도시 야경',
    'a_train',
    '수도/首都 도시 야경 야간 조명 도로 건물 공장 지하철 열차 기차 철로 전등 차량 육교 전선 귀가 시계 학교',
  ],
  [
    'park',
    '불빛 축제',
    'a_wheel',
    '전기 발전 발전소 전구 전력 점등 공원 야광 전류 전지 발광 공연 무대 연주 음악회 음악 음표 합창 악기 박자 목마 수상/受賞 상장 상금',
  ],
  [
    'tale',
    '무지개 정원',
    'a_magic',
    '공룡 신비 보물 우정 상상 수채 채색 색채 편지 여행 모험 동화 꿈 도서관 도서 서점 문자 언어 책 문학 독서 그림 서화 ',
  ],
];
const map = new Map<string, (typeof areas)[number]>();
for (const row of areas) for (const word of row[3].split(' ')) if (word && !map.has(word)) map.set(word, row);
const words: [string, string, string][] = [
  ...Object.entries(glossary).map(
    ([key, [roots, meaning]]) => [key.split('/')[0], roots, meaning] as [string, string, string],
  ),
  ...Object.entries(compounds).map(
    ([sound, [roots, meaning]]) => [sound, roots, meaning] as [string, string, string],
  ),
  ['수압', '水壓', '물이 누르는 힘'],
  ['방수', '防水', '물이 들어오지 않게 막는 것'],
  ['폭포', '瀑布', '높은 곳에서 떨어지는 물줄기'],
  ['삼림', '森林', '나무가 빽빽하게 자라는 숲'],
];
export function railWords(places: Iterable<Place>) {
  const stars = new Map<string, Place>();
  for (const p of places) {
    if (!p.char) continue;
    const root = p.key.split('/')[0];
    if (!stars.has(root) || p.key === root) stars.set(root, p);
  }
  const result = new Map<string, Place>();
  for (const [sound, roots, meaning] of words) {
    const recipe = map.get(sound + '/' + roots) ?? map.get(sound);
    if (!recipe || sound.length !== roots.length) continue;
    const parts = [...sound].map((c, i) => stars.get('star:' + c + roots[i]));
    if (!parts.every((p): p is Place => !!p)) continue;
    const [region, view, art] = recipe;
    const land: Backdrop =
      region === 'lava'
        ? 'sand'
        : region === 'sky'
          ? 'grass'
          : region === 'storm'
            ? 'river'
            : region === 'cave'
              ? 'star'
              : region === 'city'
                ? 'park'
                : region;
    const key = 'word:' + sound + ':' + roots;
    result.set(key, {
      key,
      name: sound,
      art,
      color: parts[0].color,
      search: sound,
      land,
      word: { parts, region, view, meaning },
    });
  }
  return [...result.values()];
}
export const scenery = (p: Place, land: Backdrop) => (land === p.land && p.word ? p.word.region : land);
export function starter(places: Place[], example: Place) {
  const choices = places.filter((p) => p.word);
  const picks: Place[] = [];
  const choose = (p: Place | undefined) => {
    if (p && !picks.some((x) => x.key === p.key)) picks.push(p);
  };
  for (const name of ['수상', '수중', '화산', '공중', '혜성'])
    choose(choices.find((p) => p.name === name && (name !== '수상' || p.land === 'river')));
  for (const p of choices)
    if (picks.length < 4 && !picks.some((x) => x.word?.region === p.word?.region)) choose(p);
  if (!picks.length) choose(example);
  for (const p of places) if (picks.length < 3 && !p.char) choose(p);
  for (const p of places) if (picks.length < 3) choose(p);
  return picks;
}
// Older courses with two consecutive bare letters keep their edit slots.
// Their second scene uses the same word rendering as a newly built section.
export function joined(c: Course, i: number, lookup: Map<string, Place>) {
  const prev = lookup.get(c.stops[i - 1]?.key),
    p = lookup.get(c.stops[i]?.key);
  if (!p?.char || !prev?.char) return p;
  const root = (key: string) => key.split('/')[0].slice(6);
  return lookup.get('word:' + prev.char + p.char + ':' + root(prev.key) + root(p.key)) ?? p;
}
