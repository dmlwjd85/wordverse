import { later } from './chapters';
import { words, extras, type Word } from './words';
import type { Hit } from './lexicon';

export type Habitat =
  | 'lake'
  | 'sea'
  | 'reef'
  | 'air'
  | 'field'
  | 'tunnel'
  | 'river'
  | 'ridge'
  | 'wood'
  | 'moon'
  | 'bed'
  | 'studio'
  | 'prize'
  | 'orbit';
type Movement = 'sail' | 'float' | 'swim' | 'soar' | 'rest' | 'sway';
type Feature = [name: string, x: number, y: number, size: number, motion?: Movement];
export type Place = { frame?: number; habitat: Habitat; description: string; features: Feature[] };

function view(habitat: Habitat, description: string, ...features: Feature[]): Place {
  return { habitat, description, features };
}

// Positions are relative to the clear area between the navigation and story.
const firstPlaces = {
  sail: view('lake', '물 위를 미끄러지는 돛단배', ['yacht', 0, -5, 210, 'sail']),
  reef: view(
    'reef',
    '빛이 드는 물속에서 헤엄치는 물고기',
    ['tropical-fish', 15, 0, 158, 'swim'],
    ['fish', -97, -45, 61, 'swim'],
  ),
  swimmer: view('lake', '물살을 가르며 헤엄치는 사람', ['person-swimming', 0, 5, 217, 'sail']),
  sub: view('reef', '산호 사이로 들어간 노란 잠수함', ['submarine', 0, -4, 228, 'swim']),
  stage: view('lake', '호수 위에 떠 있는 공연 무대', ['theatre', 0, 0, 220, 'sail']),
  cave: view('reef', '바위로 둘러싸인 물속 동굴과 물고기', ['blowfish', 0, 0, 108, 'swim']),
  balloon: view('air', '호수 위 하늘을 나는 열기구', ['aerostat', 0, -3, 196, 'float']),
  glide: view('air', '구름 사이를 활공하는 종이비행기', ['glider', 0, 0, 203, 'soar']),
  sunk: view(
    'reef',
    '물속에 가라앉은 종이비행기',
    ['glider', 0, 15, 136, 'swim'],
    ['fish', 83, -48, 64, 'swim'],
  ),
  land: view('field', '초록 들판에 내려앉은 열기구', ['aerostat', 0, -8, 164]),
  subway: view('tunnel', '땅 아래 터널을 달리는 지하철', ['metro', 0, 5, 224, 'sail']),
  bob: view('field', '위아래로 흔들리는 빨간 풍선', ['balloon', 0, -12, 154, 'sway']),
  source: view('river', '산 사이로 흘러내리는 작은 강', ['maple-leaf', 0, 55, 49, 'sail']),
  delta: view('river', '바다 앞에서 넓어지는 강', ['maple-leaf', 0, 43, 69, 'sail']),
  sunrise: view('sea', '바다 위로 떠오르는 해', ['dolphin', -69, 19, 93, 'float']),
  surf: view('sea', '파도가 밀려오는 모래사장', ['spiral-shell', -48, 53, 75], ['crab', 42, 54, 77]),
  turtle: view('reef', '물살을 따라 헤엄치는 바다거북', ['turtle', 0, 0, 177, 'swim']),
  beach: view('sea', '파도에 떠 있는 주황색 튜브', ['ring-buoy', 0, 19, 136, 'sail']),
  waterTemp: view('sea', '바닷물에 담근 온도계', ['thermometer', 0, 3, 177], ['fish', -96, 53, 67, 'swim']),
  bodyTemp: view('studio', '열이 나서 체온을 재는 얼굴', ['face-with-thermometer', 0, 0, 148, 'float']),
  weather: view(
    'air',
    '햇살 아래 공기의 온도를 재는 온도계',
    ['sun-behind-small-cloud', -60, -11, 132, 'float'],
    ['thermometer', 55, 11, 119],
  ),
  bath: view('studio', '따뜻한 물과 거품이 든 욕조', ['bathtub', 0, 5, 186], ['soap', 92, 27, 53, 'float']),
  oven: view('studio', '뜨거운 오븐 안에서 노릇노릇 구워지는 빵', ['oven', 0, 2, 194]),
  heights: view('ridge', '구름 위로 솟은 눈 덮인 산봉우리'),
  reflection: view('moon', '잔잔한 호수 위에 비친 달빛'),
  dream: view('bed', '이불을 덮고 잠든 작은 별', ['sleep', 0, 6, 223]),
  petals: view(
    'moon',
    '달이 비친 물 위에 떠다니는 꽃잎',
    ['cherry-blossom', 8, 50, 68, 'sail'],
    ['cherry-blossom', -68, 27, 35, 'sail'],
  ),
  artPrize: view(
    'prize',
    '그림 대회에서 받은 금빛 트로피',
    ['artist-palette', -82, 28, 87],
    ['trophy', 19, -5, 173, 'float'],
  ),
  ferry: view('lake', '물 위를 가르는 수상 택시', ['motor-boat', 0, 1, 194, 'sail']),
  medal: view('prize', '스키 대회에서 받은 금메달', ['1st-place-medal', 0, -5, 179, 'float']),
  linen: view('studio', '고리에 걸린 보송보송한 수건', ['towel', 0, 0, 182]),
  count: view(
    'wood',
    '길 위에 떨어진 솔방울 세 개',
    ['cone', -84, 27, 73],
    ['cone', 0, 14, 86],
    ['cone', 84, 27, 73],
  ),
  lane: view('wood', '길 양옆을 따라 줄지어 선 나무들'),
  apples: view('wood', '사과와 배가 열린 과수원', ['basket', 0, 40, 99]),
  garden: view(
    'wood',
    '나뭇잎 모양이 서로 다른 두 나무',
    ['evergreen-tree', -64, -3, 160],
    ['deciduous-tree', 65, 3, 151],
  ),
  rain: view('wood', '빗방울이 떨어지는 가로수 길', ['umbrella', 0, 2, 146, 'sway']),
  ship: view('sea', '망망대해에 떠 있는 커다란 배', ['passenger-ship', 0, 3, 206, 'sail']),
  bird: view('air', '높은 구름 사이로 날아가는 새', ['dove', 0, 0, 153, 'soar']),
  tracks: view('field', '땅 위에 찍힌 작은 새의 발자국', ['bird', 22, -10, 122]),
  cottage: view('wood', '산속 나무 사이에 숨은 작은 집', ['house', 0, -9, 147]),
  winter: view('wood', '눈 속에서도 푸른 소나무', ['evergreen-tree', 0, -4, 177]),
  helicopter: view('air', '높이 날아오르는 헬리콥터', ['helicopter', 0, 0, 172, 'soar']),
  airplane: view('air', '하늘을 나는 비행기', ['airplane', 0, 0, 163, 'soar']),
  berries: view(
    'field',
    '나란히 놓인 딸기 세 개',
    ['strawberry', -80, 32, 72],
    ['strawberry', 0, 18, 87],
    ['strawberry', 80, 32, 72],
  ),
} satisfies Record<string, Place>;

// Frames are in story order. Each free exploration word uses the same illustration.
const firstViews = [
  'sail',
  'reef',
  'swimmer',
  'sub',
  'stage',
  'cave',
  'balloon',
  'glide',
  'sunk',
  'land',
  'subway',
  'bob',
  'source',
  'delta',
  'sunrise',
  'surf',
  'turtle',
  'beach',
  'waterTemp',
  'bodyTemp',
  'weather',
  'bath',
  'oven',
  'heights',
  'reflection',
  'dream',
  'petals',
  'artPrize',
  'ferry',
  'medal',
  'linen',
  'count',
  'lane',
  'apples',
  'garden',
  'rain',
  'ship',
  'bird',
  'tracks',
  'cottage',
  'winter',
] as const;
export const places: Record<string, Place> = firstPlaces;
firstViews.forEach((id, frame) => {
  places[id].frame = frame;
});
places.cabin = { ...places.dream, description: '호숫가 오두막에서 잠든 작은 별', frame: 41 };
export type ViewId = string;
const habitats: Habitat[][] = [
  ['field', 'field', 'field', 'field', 'wood', 'ridge'],
  ['ridge', 'ridge', 'ridge', 'river', 'ridge', 'studio'],
  ['tunnel', 'tunnel', 'tunnel', 'sea', 'ridge', 'sea'],
  ['sea', 'sea', 'reef', 'reef', 'reef', 'reef'],
  ['sea', 'sea', 'sea', 'sea', 'sea', 'sea'],
  ['field', 'field', 'river', 'field', 'studio', 'bed'],
  ['studio', 'studio', 'studio', 'studio', 'wood', 'bed'],
  ['wood', 'moon', 'wood', 'bed', 'orbit', 'orbit'],
  ['orbit', 'orbit', 'orbit', 'orbit', 'orbit', 'orbit'],
  ['orbit', 'field', 'orbit', 'wood', 'air', 'wood'],
  ['field', 'wood', 'wood', 'studio', 'studio', 'studio'],
  ['wood', 'wood', 'river', 'river', 'studio', 'bed'],
  ['wood', 'wood', 'wood', 'reef', 'wood', 'reef'],
  ['wood', 'ridge', 'orbit', 'field', 'studio', 'lake'],
  ['tunnel', 'field', 'studio', 'studio', 'studio', 'studio'],
  ['studio', 'studio', 'studio', 'field', 'studio', 'studio'],
  ['studio', 'studio', 'studio', 'studio', 'studio', 'field'],
  ['studio', 'studio', 'studio', 'studio', 'air', 'reef'],
  ['field', 'bed', 'sea', 'ridge', 'moon', 'studio'],
  ['field', 'field', 'studio', 'field', 'field', 'studio'],
  ['field', 'river', 'field', 'river', 'field', 'river'],
  ['studio', 'studio', 'studio', 'studio', 'studio', 'field'],
  ['orbit', 'air', 'air', 'air', 'orbit', 'field'],
];
const bookViews = new Map<string, string>();
const pictures = new Map<number, Place>(
  Object.values(places)
    .filter((p) => p.frame != null)
    .map((p) => [p.frame!, p]),
);
later.forEach(([word, , a, , scene], i) => {
  const frame = i + 42,
    id = 'panel' + frame;
  const habitat = habitats[Math.floor(i / 6)][i % 6];
  const description = scene.replace(/\[([^/\]]+)(?:\/[^\]]+)?\]/g, '$1');
  const picture = { habitat, description, frame, features: [] };
  pictures.set(frame, picture);
  places[id] = picture;
  bookViews.set(word === '기상' ? word + a : word, id);
});
for (const [word, frame] of extras) {
  const picture = pictures.get(frame);
  if (!picture) throw new Error('그림을 찾을 수 없어요. ' + word);
  places[word] = picture;
  bookViews.set(word, word);
}
const wordViews: Record<string, ViewId> = {
  수상: 'sail',
  수중: 'reef',
  수영: 'swimmer',
  상공: 'balloon',
  공중: 'glide',
  지상: 'land',
  지하: 'subway',
  상하: 'bob',
  상류: 'source',
  하류: 'delta',
  동해: 'sunrise',
  해수: 'surf',
  해류: 'turtle',
  수온: 'waterTemp',
  체온: 'bodyTemp',
  기온: 'weather',
  온수: 'bath',
  고온: 'oven',
  고산: 'heights',
  수면: 'reflection',
  수건: 'linen',
  개수: 'berries',
  가로수: 'lane',
  과수원: 'apples',
  수목원: 'garden',
  해상: 'ship',
  고공: 'bird',
  지면: 'tracks',
  산중: 'cottage',
  상록수: 'winter',
  침엽수: 'winter',
  활엽수: 'lane',
  상승: 'balloon',
  상장: 'artPrize',
  우수: 'medal',
  공항: 'airplane',
  기류: 'bird',
  온도: 'waterTemp',
  고도: 'helicopter',
  수목: 'garden',
  해양: 'turtle',
};
export function viewFor(word: string, first?: string): ViewId | undefined {
  const page = bookViews.get(word === '기상' ? word + first : word);
  if (page) return page;
  if (word === '수상' && first === '받다') return 'artPrize';
  if (word === '수면' && first === '자다') return 'dream';
  return Object.hasOwn(wordViews, word) ? wordViews[word] : undefined;
}

// Other words on the free map get an object as well, even outside the first week.
const objects: Record<string, string> = {
  수학: 'abacus',
  수량: 'tangerine',
  점수: 'soccer-ball',
  수동: 'gear',
  상금: 'money-bag',
  상처: 'adhesive-bandage',
  부상: 'adhesive-bandage',
  상시: 'alarm-clock',
  공간: 'chair',
  공원: 'deciduous-tree',
  공용: 'umbrella',
  공장: 'factory',
  공구: 'toolbox',
  중심: 'bullseye',
  중간: 'bridge-at-night',
  중반: 'soccer-ball',
  중력: 'red-apple',
  체중: 'balance-scale',
  중량: 'balance-scale',
  심장: 'beating-heart',
  간식: 'cookie',
  식후: 'toothbrush',
  후식: 'pear',
  식사: 'cooked-rice',
  식당: 'steaming-bowl',
  후반: 'soccer-ball',
  지구: 'globe-showing-asia-australia',
  학교: 'school',
  학생: 'backpack',
  학원: 'books',
  교장: 'school',
  동물: 'dog',
  동작: 'person-running',
  동시: 'stopwatch',
  동점: 'soccer-ball',
  시간: 'alarm-clock',
  물건: 'package',
  원장: 'school',
  수명: 'turtle',
  수비: 'soccer-ball',
  수도: 'cityscape',
  맹수: 'lion',
  공전: 'ringed-planet',
  자전: 'globe-showing-asia-australia',
  전구: 'light-bulb',
  전류: 'electric-plug',
  전선: 'electric-plug',
  전지: 'battery',
  식물: 'seedling',
  물질: 'ice',
  태양: 'sun',
};
// Build the small object scenes once so that typing another syllable doesn't replay their entrance.
const objectViews = new Map<Word, Place>();
for (const row of words) {
  const name = objects[row[0]];
  if (!name) continue;
  const space = ['지구', '공전', '자전', '태양'].includes(row[0]);
  objectViews.set(row, view(space ? 'orbit' : 'studio', row[3], [name, 0, 0, 159, 'float']));
}

export function placeFor(row: Word, text = ''): Place | undefined {
  const id = viewFor(row[0], row[1]);
  if (id === 'sail') {
    if (/수상\s*택시/.test(text)) return places.ferry;
    if (/수상\s*무대/.test(text)) return places.stage;
  }
  if (id === 'reef') {
    if (/수중\s*동굴/.test(text)) return places.cave;
    if (text.includes('잠수함')) return places.sub;
  }
  if (id === 'reflection' && text.includes('꽃잎')) return places.petals;
  return id ? places[id] : objectViews.get(row);
}

export function typedScene(text: string, hits: Hit[]) {
  let hit = hits.at(-1);
  const previous = hits.at(-2);
  // In 수면 시간, 시간 is the clue to the sense of 수면.
  if (
    hit?.word === '시간' &&
    previous?.row?.[1] === '자다' &&
    !text.slice(previous.at + previous.word.length, hit.at).trim()
  )
    hit = previous;
  const tree = hit?.tree ? viewFor(hit.word) : undefined;
  const place = hit?.row ? placeFor(hit.row, text.slice(hit.at)) : tree ? places[tree] : undefined;
  return { hit, place };
}

const originals = new Set([
  'yacht',
  'submarine',
  'theatre',
  'aerostat',
  'glider',
  'oven',
  'sleep',
  'towel',
  'cone',
]);
export function artFile(name: string) {
  return (originals.has(name) ? 'story/' : 'places/') + name + '.svg';
}
