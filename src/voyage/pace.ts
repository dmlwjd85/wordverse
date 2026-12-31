import type { GameId, Quiz } from './games';
import type { Level } from './challenge';

export function pacing(level: Level) {
  const i = level - 1;
  return {
    guide: [1.5, 5, 9][i],
    gate: [Infinity, 12, 7][i],
    bubbles: [4, 6, 7][i],
    clock: [Infinity, 90, 60][i],
    patience: [1, 2, 3][i],
    hearts: [Infinity, 4, 3][i],
    pattern: [3, 6, 10][i],
  };
}
export function preview(id: GameId, level: Level) {
  const { guide, gate, bubbles, clock, pattern, hearts } = pacing(level);
  switch (id) {
    case 'race':
      return level === 1 ? '글자와 방향을 같이 알려 줘' : `${guide}초 뒤에 화살표가 보여`;
    case 'rail':
      return level === 1 ? '시간 제한 없이 다시 고르기' : `한 선로에 ${gate}초`;
    case 'bubble':
      return level === 1 ? '시간 제한 없이 낱말 5개' : `방울 ${bubbles}개 · ${clock}초`;
    case 'echo':
      return level === 1 ? '불빛을 따라 3박자까지' : `하트 ${hearts}개 · ${pattern}박자까지`;
  }
}
const everyday = new Set(
  '수상 수면 수중 온수 수영 수온 지상 지하 공중 상류 하류 우산 우비 해수 강우 해상 전구 전기 파도 수건 열차'.split(
    ' ',
  ),
);
const readingLoad = (q: Quiz) =>
  Number(!everyday.has(q.word)) + Number(q.word.length > 2) + Number(q.meaning.length > 16);
export const familiarFirst = (a: Quiz, b: Quiz) => readingLoad(a) - readingLoad(b);
