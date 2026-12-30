// 연료를 채우는 비춤 어휘 퀴즈. 배운 글자와 낱말만 묻고, 틀린 것은 다음에 먼저 다시 묻는다.
export type Known = { char: string; gloss: string; spoken: string; rank: number };
export type Term = { word: string; meaning: string; ranks: number[]; roots: { char: string; gloss: string }[] };
export type Ask = {
  key: string; // 무엇을 물었는지. 틀리면 이 이름으로 기억한다
  kind: 'root' | 'word' | 'letter' | 'listen';
  title: string;
  focus?: { word: string; at: number }; // 낱말에서 짚어 줄 글자
  answer: string;
  choices: string[];
  after: string; // 답을 고른 뒤 알려 줄 말
  sound?: string;
};
type Dice = () => number;
const shuffle = <T,>(list: T[], dice: Dice) => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const k = Math.floor(dice() * (i + 1));
    [a[i], a[k]] = [a[k], a[i]];
  }
  return a;
};
// 뜻이 비슷해 둘 다 맞아 보일 수 있는 훈. 같은 줄에 있으면 서로의 보기로 내지 않는다.
const kin = `비칠 비출 빛 밝을 볕 맑을 낮 날/일 해|생각할 생각 마음 뜻 헤아릴 궁리할 꾀 셈|모양 모습 형상 그림 무늬 꾸밀|속 가운데|위 높을 오를 뫼|땅 뭍 들판|물 바다 호수 못 물가 물결 흐를 항구|아래 밑
나타날 표시할 겉 겉면 바깥 껍질|굳을 강할 힘 기운 단단할|글 글자 책 기록할 쪽지 종이 베낄 붓 새길|입 부르다 부를 노래 소리 말씀 말 풍류 연주하다 피리|섞일 합할 함께 모 같을 붙을 맺을 묶을
막다 막을 지킬 호위할|갖추다 갖출|돌아올 돌이킬|편안할 편할 평탄할|빠를 급할|때 시간 단위 시간|차 수레 바퀴 구를 굴대|충돌할 부딪칠 칠|실 줄|나무 재목|도읍 저자 마을 시골 나라|법 법도 기준 규칙|잘못 그릇할 거짓
끝낼 다할 이룰 될|만들 짓다 하다 일 벌일 펼칠|없을 빈 곳|근본 바탕 밑 기본|불 뜨거울 따뜻함 온도 찔|벗어날 떠날 떠나다 날/출|맡길 맡을 받을|손님 나그네|실과 열매|자라다 길다|창문 창 문|배 쌍배|스스로 홀로 몸|머리 우두머리 머무를|아비 어미|움직일 다닐 구를 옮길|덮을 숨기다 비밀 껍질|쇠 쇳돌 납|나눌 틈|눈 볼 읽을|볕 창 햇볕|세울 심을`
  .split(/[|\n]/).map((row) => new Set(row.trim().split(' ')));
/** 두 뜻이 비슷한지. 첫 글자가 같은 훈(막다·막을)도 비슷한 것으로 본다. */
export const near = (a: string, b: string) => a === b || a[0] === b[0] || kin.some((set) => set.has(a) && set.has(b));
const pickAll = (answer: string, pool: string[], dice: Dice, count = 4) => {
  const others = shuffle([...new Set(pool)].filter((c) => c && c !== answer), dice).slice(0, count - 1);
  return others.length < 2 ? undefined : shuffle([answer, ...others], dice);
};
const final = (word: string) => {
  const code = word.charCodeAt(word.length - 1) - 0xac00;
  return code >= 0 && code <= 11171 && code % 28 > 0;
};
export const josa = (word: string, a: string, b: string) => word + (final(word) ? a : b);

/** 낱말 속 글자가 어떤 뜻인지. 같은 글자의 다른 뜻을 먼저 보기로 낸다. */
export function askRoot(t: Term, letters: Known[], dice: Dice): Ask | undefined {
  const at = Math.floor(dice() * t.roots.length), root = t.roots[at];
  if (!root || t.word[at] !== root.char) return;
  const same = letters.filter((l) => l.char === root.char && !near(l.gloss, root.gloss)).map((l) => l.gloss);
  const rest = shuffle([...new Set(letters.filter((l) => l.char !== root.char).map((l) => l.gloss))], dice).filter((g) => !near(g, root.gloss) && !same.includes(g));
  const others = [...shuffle([...new Set(same)], dice), ...rest].slice(0, 3);
  if (others.length < 2) return;
  return {
    key: `root/${t.word}/${at}`, kind: 'root', title: `‘${t.word}’의 ‘${root.char}’${final(root.char) ? '은' : '는'} 무슨 뜻일까?`, focus: { word: t.word, at },
    answer: root.gloss, choices: shuffle([root.gloss, ...others], dice), after: `${root.gloss} ${root.char}! ${t.word}: ${t.meaning}`,
  };
}
/** 낱말에서 물을 자리를 정해 두고 묻는다. */
const pinRoot = (t: Term, at: number, letters: Known[], dice: Dice) => {
  const pinned = [at / t.roots.length + 1e-6];
  return askRoot(t, letters, () => pinned.shift() ?? dice());
};
/** 뜻풀이를 보고 낱말을 고른다. char를 주면 그 글자가 든 낱말끼리만 견준다. */
export function askWord(t: Term, terms: Term[], dice: Dice, char = ''): Ask | undefined {
  // 같은 뜻의 글자가 든 낱말은 뜻풀이도 비슷해서 보기에서 뺀다.
  const choices = pickAll(t.word, terms.filter((o) => o.word.includes(char) && o.meaning !== t.meaning && !o.roots.some((a) => t.roots.some((b) => a.char === b.char && a.gloss === b.gloss))).map((o) => o.word), dice);
  if (!choices) return;
  return { key: `word/${t.word}`, kind: 'word', title: t.meaning, answer: t.word, choices, after: `${t.word}: ${t.meaning}` };
}
export function askLetter(l: Known, letters: Known[], dice: Dice): Ask | undefined {
  // 같거나 비슷한 뜻을 가진 다른 글자는 보기에서 뺀다. 정답이 둘이 되지 않게 한다.
  const choices = pickAll(l.char, letters.filter((o) => !letters.some((q) => q.char === o.char && near(q.gloss, l.gloss))).map((o) => o.char), dice);
  if (!choices) return;
  return { key: `letter/${l.char}/${l.gloss}`, kind: 'letter', title: `‘${l.gloss}’${final(l.gloss) ? '을' : '를'} 뜻하는 글자는?`, answer: l.char, choices, after: `${l.gloss} ${l.char}!`, sound: l.spoken };
}
export function askListen(l: Known, letters: Known[], dice: Dice): Ask | undefined {
  const spoken = letters.filter((o) => o.char === l.char && o.gloss !== l.gloss).map((o) => `${o.gloss} ${o.char}`);
  const rest = letters.filter((o) => o.char !== l.char).map((o) => `${o.gloss} ${o.char}`), own = `${l.gloss} ${l.char}`;
  const others = [...shuffle([...new Set(spoken)], dice).slice(0, 2), ...shuffle([...new Set(rest)], dice)].slice(0, 3);
  if (others.length < 2) return;
  return { key: `listen/${l.char}/${l.gloss}`, kind: 'listen', title: '잘 듣고 알맞은 것을 골라 봐!', answer: own, choices: shuffle([own, ...others], dice), after: `${own}!`, sound: l.spoken };
}
/** 문제 하나를 만든다. 틀렸던 것 가운데 하나를 셋 중 두 번꼴로 먼저 낸다. */
export function nextAsk(terms: Term[], letters: Known[], miss: Record<string, number>, asked: string[], sound: boolean, dice: Dice = Math.random): Ask | undefined {
  const make = (key: string): Ask | undefined => {
    const [kind, a, b] = key.split('/');
    if (kind === 'word' || kind === 'root') {
      const t = terms.find((o) => o.word === a);
      if (!t) return;
      if (kind === 'word') return askWord(t, terms, dice);
      return pinRoot(t, Number(b), letters, dice);
    }
    const l = letters.find((o) => o.char === a && o.gloss === b);
    return l && (kind === 'listen' && sound ? askListen(l, letters, dice) : askLetter(l, letters, dice));
  };
  const old = shuffle(Object.keys(miss).filter((k) => !asked.includes(k)), dice);
  if (old.length && dice() < 0.67)
    for (const key of old) {
      const again = make(key);
      if (again) return again;
    }
  for (let i = 0; i < 40; i++) {
    const r = dice(), t = terms[Math.floor(dice() * terms.length)], l = letters[Math.floor(dice() * letters.length)];
    const q = t && r < 0.42 ? askRoot(t, letters, dice) : t && r < 0.7 ? askWord(t, terms, dice) : l && r > 0.86 && sound ? askListen(l, letters, dice) : l && askLetter(l, letters, dice);
    if (q && !asked.includes(q.key)) return q;
  }
  return letters.length > 2 ? askLetter(letters[Math.floor(dice() * letters.length)], letters, dice) : undefined;
}
/** 들른 별의 글자로만 문제를 낸다. 놓쳤던 것, 그다음 지금 보는 뜻의 낱말부터 묻는다. */
export function askStar(char: string, gloss: string, terms: Term[], letters: Known[], miss: Record<string, number>, asked: string[], sound: boolean, dice: Dice = Math.random): Ask | undefined {
  const own = letters.filter((l) => l.char === char);
  const list = terms.filter((t) => t.roots.some((r) => r.char === char)).flatMap((t) => [
    ...t.roots.map((r, at) => ({ key: `root/${t.word}/${at}`, near: r.char === char && r.gloss === gloss, make: () => pinRoot(t, at, letters, dice) })),
    { key: `word/${t.word}`, near: t.roots.some((r) => r.char === char && r.gloss === gloss), make: () => askWord(t, terms, dice, char) },
  ]);
  // 뜻이 여럿인 글자는 소리만 듣고 어느 뜻인지 가려 본다.
  if (sound && own.length > 1) for (const l of own) list.push({ key: `listen/${char}/${l.gloss}`, near: l.gloss === gloss, make: () => askListen(l, letters, dice) });
  const score = (c: { key: string; near: boolean }) => (miss[c.key] ? 2 : 0) + (c.near ? 1 : 0) + dice() * 1.4;
  const order = list.filter((c) => !asked.includes(c.key)).map((c) => ({ c, s: score(c) })).sort((a, b) => b.s - a.s);
  for (const { c } of order) {
    const q = c.make();
    if (q) return q;
  }
  const l = own.find((o) => o.gloss === gloss) ?? own[0];
  const last = l && askLetter(l, letters, dice);
  return last && !asked.includes(last.key) ? last : undefined;
}
/** 놓친 문제는 적어 두고, 다시 맞히면 하나씩 지운다. */
export function remember(miss: Record<string, number>, key: string, right: boolean) {
  if (!right) miss[key] = Math.min(3, (miss[key] ?? 0) + 2);
  else if (miss[key] && --miss[key] <= 0) delete miss[key];
}
/** 놓친 문제에 나온 글자와 뜻. 많이 놓친 것부터. */
export function missed(miss: Record<string, number>, terms: Term[]): { char: string; gloss: string }[] {
  const out = new Map<string, { char: string; gloss: string }>();
  for (const [key] of Object.entries(miss).sort((a, b) => b[1] - a[1])) {
    const [kind, a, b] = key.split('/');
    const root = kind === 'letter' || kind === 'listen' ? { char: a, gloss: b } : terms.find((t) => t.word === a)?.roots[Number(b ?? 0)];
    if (root?.gloss) out.set(root.char + '/' + root.gloss, { char: root.char, gloss: root.gloss });
  }
  return [...out.values()];
}
/** 맞히면 연료가 찬다. 이어 맞힐수록 더 차고, 틀려도 다시 배운 만큼은 준다. */
export const refill = (right: boolean, streak: number) => (right ? 0.2 + Math.min(3, streak) * 0.05 : 0.06);
/** 글자별의 별빛 퀴즈는 여행을 이어 갈 만큼만 조금씩 채운다. */
export const sip = (right: boolean) => (right ? 0.07 : 0.02);
/** 한 별에서 풀 수 있는 문제 수와, 다시 빛나기까지 들러야 하는 다른 별의 수. */
export const lightsPer = 3, restTrips = 3;
/** 글자별마다 남은 별빛을 센다. 한자리에서 계속 채우지 않고 다른 글자를 만나러 가게 한다. */
export class Lights {
  private used = new Map<string, { n: number; trips: Set<string> }>();
  left(char: string) {
    return lightsPer - (this.used.get(char)?.n ?? 0);
  }
  /** 다시 빛나려면 더 들러야 하는 별의 수. */
  rest(char: string) {
    return restTrips - (this.used.get(char)?.trips.size ?? restTrips);
  }
  use(char: string) {
    const u = this.used.get(char) ?? { n: 0, trips: new Set<string>() };
    u.n++;
    this.used.set(char, u);
  }
  visit(char: string) {
    for (const [c, u] of this.used)
      if (c !== char && u.trips.add(char).size >= restTrips) this.used.delete(c);
  }
}
