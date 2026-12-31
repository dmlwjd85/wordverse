// 설계도는 글자 단위가 아니라 수업에서 실제로 만난 뜻까지 일치해야 열린다.
import { earlyPlans, enableEarlyPlans } from './early';
import { parts } from './power';
import { kits, electric, fan, reservoir, type Kit } from './kits';
export const depthKey = '수압/물',
  sealKey = '방수/막다',
  railKey = '철로/쇠';
export type Plan = {
  id: string;
  title: string;
  art: string;
  needs: string[];
  question: string;
  build: string;
  play: string;
  kit?: Kit;
};
function design(
  id: string,
  title: string,
  art: string,
  needs: string[],
  question: string,
  build: string,
  play: string,
): Plan {
  return { id, title, art, needs, question, build, play };
}
export const train = design(
  'train',
  '수중 열차',
  'a_train',
  ['수중/물', '열차/줄', '전력/전기', '목재/나무', depthKey, sealKey],
  '물속에서 바퀴가 젖지 않게 하려면?',
  '물의 힘을 견디는 터널을 만들고 틈을 막아. 그 안에 나무 선로를 깔아 모형 열차를 달리게 하자.',
  '기관사가 되어 기적을 울리고 고래를 찾아봐!',
);
export const originals = [
  train,
  design(
    'slide',
    '수상 미끄럼틀',
    'a_slide',
    ['수상/물', '상하/위', '수면/물'],
    '꼭대기와 끝 중 어디가 더 낮아야 할까?',
    '높은 출발대에서 물 위로 비탈을 잇고, 끝을 수면 가까이 내려서 부드럽게 이어 줘.',
    '콩별이와 물보라를 일으키며 미끄러져 봐!',
  ),
  design(
    'spring',
    '온수 연못',
    'a_thermo',
    ['수중/물', '수온/물', '온수/따뜻함'],
    '연못의 물이 너무 차가우면?',
    '따뜻한 물을 조금씩 섞고 물속의 온도계로 수온을 확인해.',
    '알맞은 물에 오리 가족을 둥둥 띄워 봐!',
  ),
  design(
    'umbrella',
    '빗방울 우산',
    'a_umbrella',
    ['강우/내리다', '우산/비', '우비/비'],
    '빗물이 가운데 고이지 않으려면?',
    '우비처럼 물이 잘 스며들지 않는 천을 살대에 씌우고 가운데를 봉긋하게 올려.',
    '우산을 돌려 빗방울 무지개를 그려 봐!',
  ),
  design(
    'sled',
    '설원 썰매',
    'i_sled',
    ['설원/눈', '설산/눈', '지면/땅'],
    '울퉁불퉁한 눈길에 덜 빠지려면?',
    '몸무게를 넓게 나눠 받도록 바닥을 넓히고 앞쪽을 살짝 올려.',
    '눈밭에서 깃발 사이로 질주해 봐!',
  ),
  design(
    'volcano',
    '화산 모형',
    'a_mount',
    ['화산/불', '용암/녹다', '암석/바위'],
    '흐르던 용암이 식으면 어떻게 될까?',
    '바위 모형에 붉은 빛이 내려갈 골을 내. 용암이 식어 굳은 곳은 검은 돌 조각으로 채워.',
    '분화 버튼으로 붉은 빛의 길을 그려 봐!',
  ),
  design(
    'ice',
    '빙산의 부력',
    'a_ice',
    ['해수/바다', '빙산/얼음', '수면/물'],
    '물 위에 보이는 얼음이 전부일까?',
    '얼음 덩어리의 작은 부분만 수면 위로 나오게 맞춰. 바닷물보다 밀도가 작은 얼음은 물에 떠.',
    '빙산에서 수면 아래에 잠긴 부분을 관찰해 봐!',
  ),
  design(
    'sub',
    '심해 잠수정',
    'a_submarine',
    ['심해/깊다', '잠수/잠기다', '해저/바다', depthKey, sealKey],
    '깊이 내려가도 바닷물이 들어오지 않으려면?',
    '둥글고 튼튼한 몸체로 물이 누르는 힘을 버티고 문틈에 고무 띠를 끼워.',
    '탐조등으로 심해 생물을 찾아봐!',
  ),
  design(
    'light',
    '해안 등대',
    'r_light',
    ['해안/바다', '항해/배로 가다', '등대/등불', '전구/전기'],
    '멀리 있는 배에서 불빛을 보려면?',
    '바닷가의 높은 탑 위에 전구를 달고 빛을 모아 멀리 보내는 렌즈를 씌워.',
    '불빛을 돌려 밤바다의 배를 맞아 줘!',
  ),
  design(
    'wind',
    '풍력 발전소',
    'r_mill',
    ['풍차/바람', '풍력/바람', '전력/전기', '전구/전기'],
    '바람으로 전구를 켤 수 있을까?',
    '바람에 도는 날개 축을 발전기에 잇고 전구까지 전기가 통하게 연결해.',
    '바람을 보내 작은 마을에 불을 밝혀 봐!',
  ),
  design(
    'water',
    '물레방아',
    'a_pinwheel',
    ['상류/위', '하류/아래', '수력/물'],
    '물은 바퀴의 어느 쪽에 떨어뜨려야 할까?',
    '높은 곳에서 낮은 곳으로 흐르는 물이 바퀴 한쪽 날개를 밀도록 물길을 내.',
    '물레방아를 돌려 방앗간 떡을 만들어 봐!',
  ),
  design(
    'night',
    '야간 손전등',
    'a_bulb',
    ['전지/전기', '전선/전기', '전구/전기', '야간/밤'],
    '전선 한쪽만 이으면 불이 켜질까?',
    '모형 전지의 두 끝에서 전구로 이어지는 길을 한 바퀴 끊김 없이 연결해.',
    '어두운 숲에 숨은 동물을 비춰 봐!',
  ),
  design(
    'moon',
    '월식 모형',
    'a_moon',
    ['태양/크다', '행성/다니다', '위성/지키다', '월식/달'],
    '달이 지구의 그림자에 들어가려면?',
    '태양과 달 사이에 지구를 놓고 달이 지구의 그림자를 지나가도록 높이를 맞춰.',
    '손잡이를 돌려 달이 어두워지는 순간을 찍어 봐!',
  ),
  design(
    'orbit',
    '행성 회전판',
    'u_ring',
    ['태양/크다', '행성/다니다', '자전/스스로', '공전/함께'],
    '행성이 스스로 돌면서 태양 주위도 돌려면?',
    '태양을 가운데 고정해. 큰 판 위에 작은 회전축을 달아 행성이 두 가지로 돌게 해.',
    '내 행성에 낮과 밤을 만들어 봐!',
  ),
  design(
    'drop',
    '자유 낙하 놀이 기구',
    'a_drop',
    ['고공/높다', '낙하/떨어지다', '중력/무게'],
    '떨어지는 의자를 어디서부터 멈출까?',
    '중력이 아래로 끌어당겨. 바닥에 닿기 전에 천천히 속도를 줄일 브레이크 구간을 충분히 길게 둬.',
    '하늘 꼭대기에서 구름을 뚫고 내려와 봐!',
  ),
  design(
    'pony',
    '회전목마',
    'a_carousel',
    ['목재/나무', '목공/나무', '목마/나무', '전력/전기'],
    '한쪽으로 기울지 않게 말을 놓으려면?',
    '무게가 같은 나무 말을 중심에서 같은 거리로 마주 보게 놓고, 회전판을 전기 모터에 연결해.',
    '좋아하는 목마를 골라 빙글빙글 돌아봐!',
  ),
  design(
    'fossil',
    '화석 발굴장',
    'd_fossil',
    ['화석/변하다', '지층/땅', '공룡/무섭다'],
    '뒤집히지 않은 땅에서 오래된 층은 어디일까?',
    '먼저 쌓인 층을 아래에 놓아. 공룡 발자국을 찍은 층 위에 고운 흙을 덮어 모형을 만들어.',
    '붓으로 발자국을 드러내고 주인을 찾아봐!',
  ),
  design(
    'harp',
    '현악기',
    'a_stage',
    ['진동/떨다', '음파/소리', '현악/줄', '악기/음악'],
    '어떤 줄이 더 높은 소리를 낼까?',
    '굵기와 팽팽함이 같은 줄의 길이를 다르게 해. 짧은 줄이 더 빨리 떨려 높은 소리가 나.',
    '여러 줄을 튕겨 내 가락을 연주해 봐!',
  ),
  design(
    'paint',
    '수채 물감 공방',
    'a_brush',
    ['수채/물', '색채/빛깔', '채색/색'],
    '같은 물감으로 옅은 하늘과 짙은 바다를 그리려면?',
    '같은 양의 물감에 물을 조금씩 다르게 섞고 흰 종이에 칠할 붓을 준비해.',
    '물감 방울로 나만의 바다를 그려 봐!',
  ),
  design(
    'clock',
    '시계탑',
    'r_clock',
    ['시계/때', '시침/때', '분침/분', '정오/바르다'],
    '긴바늘이 한 바퀴 돌 때 짧은바늘은 얼마나 갈까?',
    '분침이 한 바퀴 돌면 시침은 한 칸 가도록 톱니바퀴를 맞춰. 정오에는 두 바늘이 위를 향해.',
    '정오에 시침과 분침이 만나는 모습을 관찰해 봐!',
  ),
];
enableEarlyPlans(originals);
export const plans: Plan[] = [...originals, ...kits, electric, fan, reservoir, ...earlyPlans];
export const labKeys = [depthKey, sealKey, ...Object.keys(parts)];
export function readWorkshop(raw: unknown): string[] {
  return Array.isArray(raw)
    ? [
        ...new Set(
          raw.filter(
            (v): v is string =>
              typeof v === 'string' &&
              (labKeys.includes(v) ||
                v === 'steel' ||
                plans.some((p) => v === 'card:' + p.id || v === 'found:' + p.id)),
          ),
        ),
      ]
        .sort()
        .slice(0, plans.length * 2 + labKeys.length + 1)
    : [];
}
export function knows(key: string, learned: ReadonlySet<string>, saved: readonly string[]) {
  return labKeys.includes(key) ? saved.includes(key) : learned.has(key);
}
export function ready(plan: Plan, learned: ReadonlySet<string>, saved: readonly string[]) {
  return plan.needs.every((k) => knows(k, learned, saved));
}
export function trainAccess(learned: ReadonlySet<string>, saved: readonly string[], stage: number) {
  return {
    canStart: stage === 4 || ready(train, learned, saved),
    canUpgrade: stage === 4 && learned.has(railKey) && !saved.includes('steel'),
    steel: stage === 4 && saved.includes('steel'),
  };
}

// 처음 익히는 날이 서로 다르다. 한 수업에 한 번만, 뜻까지 맞는 낱말에서 펼친다.
export const clues: Record<string, string> = {
  train: '수중/물',
  slide: '상하/위',
  water: '상류/위',
  spring: '온수/따뜻함',
  sled: '지면/땅',
  umbrella: '우산/비',
  volcano: '화산/불',
  ice: '빙산/얼음',
  sub: '잠수/잠기다',
  light: '등대/등불',
  wind: '풍력/바람',
  night: '전지/전기',
  moon: '월식/달',
  orbit: '공전/함께',
  drop: '중력/무게',
  pony: '목마/나무',
  fossil: '지층/땅',
  harp: '현악/줄',
  paint: '수채/물',
  clock: '시계/때',
};
export const secrets = plans.filter((p) => p.kit?.parents.length);
export function lessonDrawing(key: string, day?: number): Plan | undefined {
  if (day === reservoir.kit.day && key === reservoir.needs[0]) return reservoir;
  const later = day && kits.find((p) => p.kit.day === day && p.needs[0] === key);
  return later || originals.find((p) => clues[p.id] === key);
}
export function assembled(p: Plan, saved: readonly string[], stage: number) {
  return p === train ? stage === 4 : saved.includes('card:' + p.id);
}
export function pairInfo(a: string, b: string) {
  if (a === b) return;
  const secret = secrets.find((p) => p.kit!.parents.includes(a) && p.kit!.parents.includes(b));
  if (secret) return { plan: secret, why: secretReasons[secret.id] };
  const path = paths.find(([x, y]) => (x === a && y === b) || (x === b && y === a));
  if (path) return { plan: plans.find((p) => p.id === path[2])!, why: path[3] };
}
const secretReasons: Record<string, string> = {
  lily: '종이배가 뜨는 원리는 부력이야. 구조할 때는 위장과 반대로 물 위에서 쉽게 보이는 색이 필요해.',
  lantern: '인형의 그림자와 독서등의 빛을 합쳐 등 둘레에 움직이는 그림자를 만들어.',
  kite: '종이 날개로 바람을 받고 풍향 자루처럼 꼬리를 달아 흔들림을 줄여.',
  echo: '거울에서 빛이 돌아오듯 소리도 벽에서 돌아와. 실 전화기에서 만난 떨림을 공기로 보내 보자.',
  bells: '도미노가 차례로 쓰러지듯 구슬이 종을 건드리면 오르골처럼 소리가 나.',
  rain: '잎에서 나온 수증기가 유리에 물방울로 맺혀. 식물에게 물이 돌아가게 해 보자.',
  beacon: '메아리가 돌아오는 시간에 맞춰 신호등이 깜박여. 빛으로 거리를 볼 수 있겠어!',
  biosphere: '정거장 안에서 식물에게 빛을 주고, 유리 정원처럼 물을 모아 다시 쓰자.',
};
export const canPair = (id: string) =>
  secrets.some((p) => p.kit!.parents.includes(id)) || paths.some(([a, b]) => id === a || id === b);
export function fuse(a: string, b: string, saved: readonly string[]) {
  if (a === b || ![a, b].every((id) => saved.includes('card:' + id))) return;
  return pairInfo(a, b)?.plan;
}
export function canMake(p: Plan, learned: ReadonlySet<string>, saved: readonly string[], day: number) {
  if (!p.kit || !ready(p, learned, saved)) return false;
  if (p.kit.parents.length)
    return discovered(p, saved, 0) && p.kit.parents.every((id) => saved.includes('card:' + id));
  return day >= p.kit.day;
}
/** A finished object can lead to an experiment with another buildable object.
 * Never reveal the result of a combination or bypass the recipe requirements. */
export function nextPartner(p: Plan, learned: ReadonlySet<string>, bag: readonly string[], day: number) {
  let next: Plan | undefined;
  for (const other of plans) {
    const pair = pairInfo(p.id, other.id);
    if (!pair || discovered(pair.plan, bag, 0)) continue;
    // The player already has a pair to try in the workshop.
    if (bag.includes('card:' + other.id)) return;
    if (!next && canMake(other, learned, bag, day)) next = other;
  }
  return next;
}

export function level(p: Plan) {
  return p.kit?.steps.length ?? (p === train ? 4 : Math.min(3, p.needs.length - 2));
}
export const levels = ['', '새싹', '탐구', '발명', '도전'];
export const fieldOf = (p: Plan) =>
  p.kit?.field ??
  (
    {
      train: '물',
      slide: '물',
      spring: '물',
      umbrella: '자연',
      sled: '기계',
      volcano: '자연',
      ice: '자연',
      sub: '물',
      light: '빛',
      wind: '기계',
      water: '물',
      night: '빛',
      moon: '하늘',
      orbit: '하늘',
      drop: '놀이',
      pony: '놀이',
      fossil: '자연',
      harp: '소리',
      paint: '놀이',
      clock: '기계',
    } as Record<string, string>
  )[p.id];

export function discovered(p: Plan, saved: readonly string[], stage: number) {
  return saved.includes('found:' + p.id) || saved.includes('card:' + p.id) || (p === train && stage > 0);
}

/** 아직 못 본 도면을 우선한다. 근처 행성, 도면의 단서, 모은 낱말의 비율 순으로 연결하고 동점이면 도감 순. */
export function driftingDrawing(
  learned: ReadonlySet<string>,
  saved: readonly string[],
  stage: number,
  near?: string,
  day = 1,
) {
  let best: Plan | undefined,
    score = -1;
  for (const p of plans) {
    if (discovered(p, saved, stage) || (p.kit && !clues[p.id] && (!p.kit.day || p.kit.day > day))) continue;
    // First-day extra blueprints are a reward for finding the materials.
    if(earlyPlans.includes(p)&&!learned.has(p.needs[0]))continue;
    const related = near && p.needs.some((k) => k.split('/')[0].includes(near));
    const n =
      (related ? 4 : 0) +
      (learned.has(clues[p.id] ?? p.needs[0]) ? 2 : 0) +
      p.needs.filter((k) => knows(k, learned, saved)).length / p.needs.length;
    if (n > score) {
      score = n;
      best = p;
    }
  }
  return best;
}
// 배운 장치에서 원리를 하나씩 빌려 다음 도면을 미리 발견한다.
// 낱말과 실험은 조립할 때 확인한다. 조합해도 완성품을 잃지 않는다.
export const paths: [string, string, string, string][] = [
  ['tube', 'bubble', 'level', '가는 관에 작은 공기 방울을 가두면 방울이 높은 쪽으로 움직여.'],
  ['boat', 'sock', 'sail', '물에 뜨는 배에 바람을 받는 천을 달면 바람이 배를 밀어 줘.'],
  ['bridge', 'seesaw', 'crane', '삼각형으로 팔을 튼튼히 하고, 짐 반대쪽에 무게추를 달아 균형을 잡아.'],
  ['kite', 'sock', 'chute', '날개처럼 넓게 편 천이 공기를 밀어내며 천천히 떨어져.'],
  ['sprout', 'tube', 'garden', '햇빛이 드는 식물 집에서 온도를 재면 언제 난방이 필요한지 알 수 있어.'],
  ['seesaw', 'level', 'compass', '받침 위에서 자유롭게 도는 자석 바늘을 수평으로 놓으면 방향을 알 수 있어.'],
  ['chute', 'tube', 'balloon', '천으로 공기를 감싸고 안을 따뜻하게 해. 공기의 밀도가 낮아지면 떠오를 수 있어.'],
  ['lamp', 'domino', 'lampcode', '전등을 차례로 켜 보자. 빛이 켜지는 시간을 다르게 하면 신호를 보낼 수 있어.'],
  ['phone', 'domino', 'chime', '차례차례 튀어나온 돌기가 얇은 쇳조각을 떨리게 하면 다른 소리가 나.'],
  ['boat', 'echo', 'sonar', '배에서 물속으로 소리를 보내고 되돌아오는 시간을 재면 바닥까지 거리를 알 수 있어.'],
  ['camera', 'domino', 'cinema', '도미노처럼 차례대로 조금씩 다른 사진을 빨리 보여 주면 움직이는 것처럼 보여.'],
  ['garden', 'sock', 'vent', '따뜻한 온실 위에 바람이 빠져나갈 길을 만들고 아래로 찬 공기를 들여보내.'],
  ['plane', 'lampcode', 'runway', '날아오던 비행기에게 어디에 내려야 할지 빛으로 길을 알려 줘.'],
  ['reservoir', 'boat', 'lock', '저수지에서처럼 수문으로 물높이를 바꾸면 물에 뜬 배도 함께 오르내려. 이 원리로 배를 옮겨 보자.'],
  ['boat', 'dam', 'lock', '배가 뜬 곳의 물높이를 수문으로 바꾸면 배를 통째로 오르내리게 할 수 있어.'],
  ['racer', 'camera', 'rover', '바퀴 달린 차에 카메라를 달면 직접 가지 않고도 먼 행성의 땅을 볼 수 있어.'],
  ['lantern', 'cinema', 'dome', '어두운 방의 둥근 천장에 별 무늬를 비추면 밤하늘을 옮겨 놓을 수 있어.'],
  ['lamp', 'camera', 'nightlight', '사진기처럼 빛을 받아들이는 눈을 등 위에 달자. 센서가 어둠을 느끼면 불이 켜져.'],
  ['bridge', 'chime', 'dam', '강에 튼튼한 벽을 세워 물을 모아. 흘러나오는 물로 오르골 대신 발전기 축을 돌려.'],
  ['garden', 'tube', 'dew', '온실 안의 습한 공기를 차가운 뚜껑에 닿게 해. 이슬이 맺히는 온도를 찾아봐.'],
  ['dam', 'sock', 'park', '수력과 풍력으로 만든 전기는 모두 전동기를 돌릴 수 있어. 이번에는 관람차를 돌려 보자.'],
  ['racer', 'park', 'ev', '풍선 자동차의 차체에 관람차를 돌리던 전동기를 달아 보자. 전기로 바퀴를 돌릴 수 있어!'],
  ['level', 'racer', 'iceway', '수평계로 기울기를 맞추고 바퀴 대신 미끄럼 날을 달아 얼음 위에서 썰매를 타자.'],
  [
    'sonar',
    'dome',
    'library',
    '탐지선으로 깊이를 재고 수압을 견디는 둥근 방을 지어. 수족관에서는 이 원리로 투명한 터널을 만들 수 있어.',
  ],
  [
    'chute',
    'plane',
    'station',
    '계속 떨어지면서도 앞으로 아주 빨리 날아가면 둥근 지구를 빙빙 돌 수 있어. 우주에는 공기가 거의 없어 날개와 낙하산은 접어 둬.',
  ],
  ['pop', 'shadow', 'camera', '빛이 곧게 가는 성질과 접어서 세운 종이로 바깥 풍경을 담을 어두운 상자를 만들어.'],
];
