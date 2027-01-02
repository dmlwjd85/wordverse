import { colors, rankFor } from '../lexicon';
import { depthKey, sealKey, train } from './plans';

// The word and the exact root pick the part. No lesson or experiment is
// completed by visiting the garage or by watching a replay.
export const parts = [
  {
    pair: '수水',
    gloss: '물',
    word: '수중/물',
    name: '바다 수조',
    note: '터널 밖에 물이 차올라. 물고기는 터널 밖에서 헤엄쳐.',
    pin: [80, 53],
  },
  {
    pair: '중中',
    gloss: '속',
    word: '수중/물',
    name: '바닷속 터널',
    note: '바닷속에 빈 통로를 냈어. 열차는 이 안을 달려.',
    pin: [177, 63],
  },
  {
    pair: '목木',
    gloss: '나무',
    word: '목재/나무',
    name: '나무 받침대',
    note: '기둥을 세우고 비스듬히 나무를 대면 옆으로 덜 흔들려.',
    pin: [72, 178],
  },
  {
    pair: '재材',
    gloss: '재목',
    word: '목재/나무',
    name: '나무 선로',
    note: '나무를 길게 잘라 모형 열차가 달릴 두 줄의 길을 놓아.',
    pin: [205, 154],
  },
  {
    pair: '열列',
    gloss: '줄',
    word: '열차/줄',
    name: '줄지은 객차',
    note: '사람들이 타는 칸을 줄줄이 이어서 함께 움직이게 해.',
    pin: [107, 113],
  },
  {
    pair: '차車',
    gloss: '수레',
    word: '열차/줄',
    name: '기관차',
    note: '맨 앞에 기관차가 붙었어. 뒤에 이은 객차를 끌어 줘.',
    pin: [249, 100],
  },
  {
    pair: '전電',
    gloss: '전기',
    word: '전력/전기',
    name: '전선과 전조등',
    note: '전선을 따라 전기가 흐르면 열차 앞의 불이 켜져.',
    pin: [264, 56],
  },
  {
    pair: '력力',
    gloss: '힘',
    word: '전력/전기',
    name: '모터와 바퀴',
    note: '모터가 전기로 바퀴를 돌려. 바퀴가 선로를 밀면 열차가 나아가.',
    pin: [245, 139],
  },
  {
    pair: '압壓',
    gloss: '누를',
    word: depthKey,
    name: '터널 보강 고리',
    note: '깊은 곳일수록 물이 더 세게 눌러. 튼튼한 고리로 벽을 받쳐 줘.',
    pin: [43, 78],
  },
  {
    pair: '방防',
    gloss: '막을',
    word: sealKey,
    name: '방수 고무 띠',
    note: '터널을 이은 틈에 고무 띠를 꼭 눌러 끼우면 물이 새지 않아.',
    pin: [314, 91],
  },
] as const;
export type AssemblyPart = {
  pair: string;
  gloss: string;
  word: string;
  name: string;
  note: string;
  pin: readonly [number, number];
};
export type Part = (typeof parts)[number];
export type Pair = Part['pair'];
export const tone = (p: AssemblyPart) => colors[rankFor(p.pair[0], p.pair[1])] ?? '#fff8ca';
export const labPair = (key: string) => parts.find((p) => p.word === key && (key === depthKey || key === sealKey))?.pair;

// Also recognise the two original harbour pickups and existing finished trains.
// Experimental stars can predate flight cargo and remain valid on every device.
export function trainCargo(raw: unknown, experiments: readonly string[], stage: number) {
  const ids = new Set<string>(Array.isArray(raw) ? raw : []);
  for (const p of parts) {
    if (
      stage === 4 ||
      (stage >= 1 && p.pair === '수水') ||
      (stage >= 2 && p.pair === '중中') ||
      (labPair(p.word) && experiments.includes(p.word))
    )
      ids.add(train.id + '.' + p.pair);
  }
  return [...ids];
}

// The model and the harbour share a final assembly. Reusing all ten deliveries
// still requires trainAccess in the workshop. No save occurs before assembly.
export function assemblyStage(stage: number, raw: unknown, experiments: readonly string[]) {
  if (stage >= 3) return stage;
  const crate = trainCargo(raw, experiments, stage);
  return parts.every((p) => crate.includes(train.id + '.' + p.pair)) ? 3 : stage;
}
