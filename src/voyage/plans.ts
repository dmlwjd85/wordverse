// 설계도는 글자 단위가 아니라 수업에서 실제로 만난 뜻까지 일치해야 열린다.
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
export const plans = [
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
    '꼬마 화산',
    'a_mount',
    ['화산/불', '용암/녹다', '암석/바위'],
    '흐르던 용암이 식으면 어떻게 될까?',
    '바위 모형에 붉은 빛이 내려갈 골을 내. 용암이 식어 굳은 곳은 검은 돌 조각으로 채워.',
    '분화 버튼으로 붉은 빛의 길을 그려 봐!',
  ),
  design(
    'ice',
    '빙산 보물섬',
    'a_ice',
    ['해수/바다', '빙산/얼음', '수면/물'],
    '물 위에 보이는 얼음이 전부일까?',
    '얼음 덩어리의 작은 부분만 수면 위로 나오게 맞춰. 바닷물보다 밀도가 작은 얼음은 물에 떠.',
    '잠수창으로 얼음 아래 보물을 찾아봐!',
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
    '월식 극장',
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
    '중력 타워',
    'a_drop',
    ['고공/높다', '낙하/떨어지다', '중력/무게'],
    '떨어지는 의자를 어디서부터 멈출까?',
    '중력이 아래로 끌어당겨. 바닥에 닿기 전에 천천히 속도를 줄일 브레이크 구간을 충분히 길게 둬.',
    '하늘 꼭대기에서 구름을 뚫고 내려와 봐!',
  ),
  design(
    'pony',
    '빙글 목마',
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
    '무지개 현악기',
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
    '별 시계탑',
    'r_clock',
    ['시계/때', '시침/때', '분침/분', '정오/바르다'],
    '긴바늘이 한 바퀴 돌 때 짧은바늘은 얼마나 갈까?',
    '분침이 한 바퀴 돌면 시침은 한 칸 가도록 톱니바퀴를 맞춰. 정오에는 두 바늘이 위를 향해.',
    '열두 시를 맞춰 종탑의 별 축제를 열어 봐!',
  ),
];
export const labKeys = [depthKey, sealKey];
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
        .slice(0, 64)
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
export const lessonDrawing = (key: string) => plans.find((p) => clues[p.id] === key);

export function discovered(p: Plan, saved: readonly string[], stage: number) {
  return saved.includes('found:' + p.id) || saved.includes('card:' + p.id) || (p === train && stage > 0);
}

/** 아직 못 본 도면을 우선한다. 근처 행성, 도면의 단서, 모은 낱말의 비율 순으로 연결하고 동점이면 도감 순. */
export function driftingDrawing(
  learned: ReadonlySet<string>,
  saved: readonly string[],
  stage: number,
  near?: string,
) {
  let best: Plan | undefined,
    score = -1;
  for (const p of plans) {
    if (discovered(p, saved, stage)) continue;
    const related = near && p.needs.some((k) => k.split('/')[0].includes(near));
    const n =
      (related ? 4 : 0) +
      (learned.has(clues[p.id]) ? 2 : 0) +
      p.needs.filter((k) => knows(k, learned, saved)).length / p.needs.length;
    if (n > score) {
      score = n;
      best = p;
    }
  }
  return best;
}
