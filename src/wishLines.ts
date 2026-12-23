// Keep the captions, choreography and recorded files paired when shuffling.
export const lines = [
  ['bounce', '간지러워! 한 번 더!', '✦', 240],
  ['spin', '빙그르르! 어질어질해!', '✧', 120],
  ['love', '내 하트, 받아라! 얍!', '♥', 1420],
  ['hide', '나 어디 있게? 까꿍!', '✦', 1560],
  ['meteor', '슈우웅! 별똥별이다!', '✧', 460],
  ['wink', '우리 둘만의 비밀이야. 윙크!', '✦', 2130],
  ['dance', '둠칫, 둠칫! 같이 춤추자!', '♪', 170],
  ['sneeze', '에취! 별가루가 날리네!', '✴', 490],
  ['rainbow', '우와! 무지개를 입었어!', '✦', 580],
  ['wish', '눈을 꼭 감고, 소원을 빌어 봐!', '✧', 680],
] as const;

export function shuffleLines(random = Math.random) {
  let bag: (typeof lines)[number][] = [];
  let last: (typeof lines)[number] | undefined;
  return () => {
    if (!bag.length) {
      bag = [...lines];
      for (let i = bag.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [bag[i], bag[j]] = [bag[j], bag[i]];
      }
      const end = bag.length - 1;
      if (last === bag[end]) [bag[0], bag[end]] = [bag[end], bag[0]];
    }
    last = bag.pop()!;
    return last;
  };
}
