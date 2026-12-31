import type { Kit } from './kits';
import type { Plan } from './plans';

// Upgrade the original collection cards in place. Their serial numbers, clues,
// and previously saved card IDs are part of each child's universe.
type Starter = [day: number, field: string, action: string, correct: string, other: string, outcome: string];
const starter: Record<string, Starter> = {
  spring: [
    4,
    '물',
    '온수 섞기',
    '따뜻한 물을 조금씩 넣어',
    '찬물을 더 넣어',
    '온수를 섞으면 수온이 올라가. 온도계 눈금이 높아졌어!',
  ],
  umbrella: [
    8,
    '자연',
    '비 내리기',
    '가운데를 높게 세워',
    '가운데를 그릇처럼 파',
    '경사진 천을 따라 빗물이 가장자리로 흘러내려.',
  ],
  volcano: [
    9,
    '지구',
    '용암 식히기',
    '단단한 돌로 굳어',
    '계속 액체로 남아',
    '지표로 나온 용암이 식어 굳으면 화산암이 돼.',
  ],
  ice: [
    10,
    '물',
    '수면 아래 보기',
    '더 큰 부분을 물속에 둬',
    '더 큰 부분을 물 위에 둬',
    '바닷물에 뜬 빙산은 부피의 약 9할이 물속에 있어.',
  ],
  sub: [
    11,
    '물',
    '잠수하기',
    '문틈에 고무 띠를 끼워',
    '문을 조금 열어 둬',
    '튼튼한 몸체로 수압을 견디고 문틈을 막아 물이 새지 않게 해.',
  ],
  light: [
    13,
    '빛',
    '불빛 돌리기',
    '높은 탑 꼭대기에 달아',
    '바위 뒤에 낮게 달아',
    '높은 곳의 빛은 바위 너머 먼 배에서도 보기 쉬워.',
  ],
  night: [
    15,
    '전기',
    '숲 비추기',
    '두 끝을 전구에 이어',
    '한쪽 끝만 이어',
    '전지와 전구가 한 바퀴 이어져야 전류가 흘러.',
  ],
  orbit: [
    16,
    '우주',
    '행성 돌리기',
    '큰 판 위에 작은 회전축도 달아',
    '행성을 판 한가운데 고정해',
    '스스로 빙글 도는 건 자전, 태양 둘레를 도는 건 공전이야.',
  ],
  drop: [
    17,
    '놀이',
    '의자 떨어뜨리기',
    '바닥에 닿기 한참 전에',
    '바닥에 닿은 뒤에',
    '미리 속도를 줄이면 몸에 힘이 갑자기 크게 쏠리는 걸 줄일 수 있어.',
  ],
};
export function enableEarlyPlans(list: Plan[]) {
  for (const p of list) {
    if (!starter[p.id]) continue;
    const [day, field, action, yes, no, result] = starter[p.id];
    const question =
      p.id === 'ice'
        ? '빙산 모형은 물에 얼마나 잠기게 할까?'
        : p.id === 'night'
          ? '전지로 전구를 켜려면?'
          : p.question;
    p.question = question;
    p.play = result;
    p.kit = { day, field, parents: [], action, steps: [[question, yes, no, result]] };
  }
}

function firstBuild(
  id: string,
  title: string,
  day: number,
  field: string,
  needs: string[],
  action: string,
  step: Kit['steps'][number],
): Plan {
  return {
    id,
    title,
    art: id,
    needs,
    question: step[0],
    build: step[3],
    play: step[3],
    kit: { day, field, action, parents: [], steps: [step] },
  };
}
export const earlyPlans = [
  firstBuild('vest', '구명조끼', 1, '물', ['수영/물', '수상/물', '수중/물'], '물에 띄우기', [
    '수영할 때 몸이 잘 뜨도록 조끼 속에 뭘 넣을까?',
    '공기를 가둔 가벼운 재료',
    '무거운 쇳조각',
    '공기를 품은 조끼는 가벼우면서 물을 많이 밀어내. 위로 받쳐 주는 힘을 부력이라고 해.',
  ]),
  firstBuild('lift', '승강기 모형', 2, '기계', ['지하/땅', '지상/땅', '상하/위'], '승강기 올리기', [
    '지하에서 지상으로 가려면 줄을 어떻게 할까?',
    '줄을 감아 짧게 해',
    '줄을 더 길게 풀어',
    '도르래에 걸린 줄을 감으면 매달린 칸이 위로 올라와.',
  ]),
  firstBuild('channel', '경사 수로', 3, '물', ['하류/아래', '상류/위', '상하/위'], '물길 열기', [
    '물이 상류에서 하류로 흐르게 하려면?',
    '끝을 시작보다 낮춰',
    '끝을 시작보다 높여',
    '물이 높은 곳에서 낮은 곳으로 흐르는 건 중력이 아래로 당기기 때문이야.',
  ]),
  firstBuild('buoy', '해상 부표', 7, '바다', ['해상/바다', '수면/물', '수중/물'], '파도 보내기', [
    '바다에서 배가 갈 길을 표시할 부표가 떠내려가지 않으려면?',
    '바닥의 닻과 줄로 이을래',
    '줄을 풀어 버릴래',
    '닻은 바닥에 있고 부표는 물에 떠. 줄 덕분에 멀리 떠내려가지 않아.',
  ]),
];
