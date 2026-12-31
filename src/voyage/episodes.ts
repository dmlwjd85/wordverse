import glossary from '../glossary.json';
// Every row pairs two real senses with a particular scene, not just a spelling.
// The first item of each group is the intended meaning. Never use a synonym as a decoy.
type Meanings = [string, string, string?];
export type Scene = {
  key: keyof typeof glossary;
  call: string;
  line: string;
  art: string;
  clue: string;
  effect: string;
  parts: [Meanings, Meanings];
};
export const episodes: { title: string; scenes: Scene[] }[] = [
  {
    title: '호수의 우승컵',
    scenes: [
      {
        call: '돛을 펼쳐 줘!',
        key: '수상/물',
        line: '호수 위를 달리는 수상 경기가 시작됐어!',
        art: 'sail',
        clue: '배는 어디에 떠 있지?',
        effect: '돛이 활짝! 봄이의 배가 앞서가!',
        parts: [
          ['물', '받다', '셈'],
          ['위', '상 받기', '다침'],
        ],
      },
      {
        call: '카메라를 찾아 줘!',
        key: '수중/물',
        line: '어라? 물속에서 누가 수중 카메라를 들고 있어.',
        art: 'sub',
        clue: '물고기 곁에서 찍으려면 어디로 들어가야 할까?',
        effect: '찰칵! 잠수정에서 하루가 결승선을 찍었어.',
        parts: [
          ['물', '손', '셈'],
          ['속', '무게'],
        ],
      },
      {
        call: '우승컵을 건네줘!',
        key: '수상/받다',
        line: '사진을 보니 봄이가 1등! 수상 소식에 다들 박수를 쳐.',
        art: 'prize',
        clue: '1등을 한 봄이는 뭘 받을까?',
        effect: '짝짝짝! 봄이가 금빛 우승컵을 들어 올렸어.',
        parts: [
          ['받다', '물', '손'],
          ['상 받기', '위', '생각'],
        ],
      },
    ],
  },
  {
    title: '달이 두 개야!',
    scenes: [
      {
        call: '달을 띄워 줘!',
        key: '수면/물',
        line: '호수의 수면에 작은 배와 달이 떠 있어.',
        art: 'reflection',
        clue: '호수가 거울처럼 달을 비추고 있어.',
        effect: '찰랑! 배가 지나가자 달이 잘게 부서져.',
        parts: [
          ['물', '자다', '손'],
          ['겉면', '잠들다'],
        ],
      },
      {
        call: '풍선을 날려 줘!',
        key: '상공/위',
        line: '호수 상공에 띄운 풍선 옆에도 달이 있어!',
        art: 'balloon',
        clue: '고개를 들면 풍선이 보여.',
        effect: '진짜 달은 하늘에! 호수에 비친 건 달그림자였어.',
        parts: [
          ['위', '생각', '다침'],
          ['하늘', '함께', '만들기'],
        ],
      },
      {
        call: '불을 꺼 줘!',
        key: '수면/자다',
        line: '하품이 나와. 이젠 우리도 수면 안대를 쓰자.',
        art: 'dream',
        clue: '눈을 감고 이불을 덮을 시간이야.',
        effect: '새근새근… 꿈속에서 달을 타고 날아가자.',
        parts: [
          ['자다', '물', '셈'],
          ['잠들다', '겉면'],
        ],
      },
    ],
  },
  {
    title: '서울의 물길',
    scenes: [
      {
        call: '도시를 밝혀 줘!',
        key: '수도/머리',
        line: '우리나라의 수도 서울에 도착했어!',
        art: 'city',
        clue: '나라에서 중심이 되는 도시를 떠올려 봐.',
        effect: '한강이 보인다! 저 물이 집까지 어떻게 올까?',
        parts: [
          ['머리', '물', '셈'],
          ['도시', '길', '그림'],
        ],
      },
      {
        call: '물길을 찾아 줘!',
        key: '지하/땅',
        line: '깨끗해진 물은 지하에 묻힌 긴 관을 지나가.',
        art: 'channel',
        clue: '발밑을 들여다봐. 땅속을 따라가는 길이야.',
        effect: '쪼르르! 우리 집 아래까지 물이 왔어.',
        parts: [
          ['땅', '종이', '못'],
          ['아래', '강'],
        ],
      },
      {
        call: '물을 틀어 줘!',
        key: '수도/물',
        line: '손을 씻으려고 수도꼭지를 돌렸어.',
        art: 'tap',
        clue: '꼭지를 열면 무엇이 나올까?',
        effect: '콸콸! 손을 다 씻으면 꼭지를 꼭 잠그자.',
        parts: [
          ['물', '머리', '손'],
          ['길', '도시', '그림'],
        ],
      },
    ],
  },
];

export const storyWord = (s: Scene) => s.key.split('/')[0];
export const storyHanja = (s: Scene) => glossary[s.key][0];
export const storyMeaning = (s: Scene) => glossary[s.key][1];
export function choices(part: Meanings, hard: boolean) {
  const result = part.slice(0, hard ? 3 : 2) as string[];
  for (let i = result.length - 1; i > 0; i--) {
    const k = Math.floor(Math.random() * (i + 1));
    [result[i], result[k]] = [result[k], result[i]];
  }
  return result;
}
