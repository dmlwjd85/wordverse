import {
  adultCalendar,
  adultMonths,
  contrasts,
  groups,
  pairsPerUnit,
  readingByPair,
  type Concept,
} from './generalTerms';
import { cultureCalendar } from './culture';
import { malbitKey } from './malbitKeys';
import { publishedHun, dictionaryEntries } from './malbitFeed';
import glossary from './glossary.json';
export function questionsFor(group: number) {
  const pairs = contrasts.slice(group * pairsPerUnit, (group + 1) * pairsPerUnit);
  const terms = pairs.flat();
  // Separate the paired contexts so the second one tests recall.
  return [0, 1].flatMap((pass) =>
    pairs.map((pair, i) => {
      const side = (pass + i) % 2;
      const reading = readingByPair.get(pair);
      const target = pair[side];
      const mode = target.caseText ? 'case' : reading ? 'blank' : 'meaning';
      return {
        target,
        other: pair[1 - side],
        mode,
        guide: reading?.guide ?? pair[0].guide,
        alternative: terms.find((t) => t.word === reading?.alternative),
      };
    }),
  );
}
export const units = groups.map((_, i) => questionsFor(i));

export const monthStarts = adultMonths.map((_, i) => adultMonths.slice(0, i).flat().length);
export const monthOf = (day: number) => monthStarts.findLastIndex((start) => start <= day);
const originals = new Map(units.flat().map((q) => [q.target, q]));
// For the first few days, recall familiar words in new adult contexts.
const bridge: Concept[] = [
  {
    word: '수량',
    roots: '數量',
    meaning: '물건을 세거나 헤아린 양',
    sentence: '거래 명세서에 단가와 주문 [수량]을 따로 적었다.',
  },
  {
    word: '수상',
    roots: '受賞',
    meaning: '상을 받는 일',
    sentence: '작가의 문학상 [수상] 소식이 신문에 실렸다.',
  },
  {
    word: '공간',
    roots: '空間',
    meaning: '어떤 일이 이루어지거나 물건이 놓이는 자리',
    sentence: '빈 창고를 시민을 위한 전시 [공간]으로 바꿨다.',
  },
  {
    word: '상승',
    roots: '上昇',
    meaning: '수치나 수준이 높아짐',
    sentence: '원료비 [상승]으로 제조 원가가 작년보다 높아졌다.',
  },
  {
    word: '수온',
    roots: '水溫',
    meaning: '물의 온도',
    sentence: '양식장 직원은 여름마다 바닷물의 [수온]을 기록한다.',
  },
];
type Item = Pick<Concept, 'word' | 'roots' | 'meaning'>;
const links: Item[] = [
  ...adultCalendar,
  ...Object.entries(glossary).map(([k, [roots, meaning]]) => ({
    word: k.split('/')[0],
    roots,
    meaning,
  })),
];
const cultureLinks = [...links, ...cultureCalendar];
export type Choice = { label: string; term?: Item; sentence?: Concept };
export type Drill = {
  slot: number;
  source: number;
  target: Concept;
  kind: 'meaning' | 'blank' | 'case' | 'link' | 'word' | 'example' | 'hun' | 'sound';
  ask: string;
  prompt?: string;
  guide?: string;
  options: Choice[];
  answer: Choice;
};
const plain = (s: string): Choice => ({ label: s });
const word = (t: Item): Choice => ({ label: t.word, term: t });
const sentence = (t: Concept): Choice => ({
  label: t.sentence.replace(/[\[\]]/g, ''),
  sentence: t,
});
function rotate<T>(list: T[], n: number) {
  const k = n % list.length;
  return list.slice(k).concat(list.slice(0, k));
}
function different(options: Choice[]) {
  return [...new Map(options.map((c) => [c.label, c])).values()];
}
function rootQuestion(target: Concept, seed: number, link: boolean, vocabulary: Item[]) {
  const indexes = rotate(
    [...target.word].map((_, i) => i),
    seed,
  );
  for (const i of indexes) {
    const ch = target.word[i],
      root = target.roots[i];
    if (target.word.indexOf(ch) !== target.word.lastIndexOf(ch)) continue;
    const key = malbitKey(ch, root);
    const hun = publishedHun(ch, root);
    if (!hun) continue;
    if (link) {
      const pool = vocabulary.filter(
        (t) =>
          t.word !== target.word &&
          t.word.includes(ch) &&
          t.word.indexOf(ch) === t.word.lastIndexOf(ch),
      );
      const same = (t: Item) => malbitKey(ch, t.roots[t.word.indexOf(ch)]) === key;
      const match = pool.find(same);
      const wrong = pool.filter((t) => !same(t) && !pool.some((x) => x.word === t.word && same(x)));
      if (match && wrong.length)
        return {
          kind: 'link' as const,
          ask: '‘' + ch + '’에 쓰인 한자가 같은 낱말은?',
          options: different([word(match), ...wrong.map(word)]).slice(0, 3),
          guide:
            '두 낱말에서 ‘' +
            ch +
            '’에 쓰인 한자는 ' +
            root +
            '입니다. ‘' +
            match.word +
            '’의 뜻은 ‘' +
            match.meaning +
            '’입니다.',
        };
    } else {
      const wrong = dictionaryEntries()
        .filter(([k]) => k[0] === ch && k !== key)
        .sort(([, a], [, b]) => a.grade - b.grade)
        .map(([k, v]) => plain(publishedHun(ch, k[1]) ?? v.hun));
      const options = different([plain(hun), ...wrong]).slice(0, 3);
      if (options.length > 1)
        return {
          kind: 'hun' as const,
          ask: '이 낱말의 ‘' + ch + '’에 해당하는 사전 대표 훈은?',
          options,
          guide:
            '표준 사전에는 ‘' +
            hun +
            ' ' +
            ch +
            '’(' +
            root +
            ')로 실려 있습니다. 대표 훈과 낱말 속 뜻은 다를 수 있습니다.',
        };
    }
  }
}
function buildDrill(day: number, slot: number, source: number, months: Concept[][]): Drill {
  const seed = day * 13 + slot * 17;
  const month = monthOf(source);
  const pool = month < 0 ? bridge : months[month];
  const target = source < 0 ? bridge[-source - 1] : pool[source - monthStarts[month]];
  const original = originals.get(target);
  const distractors = rotate(pool, seed).filter(
    (t) => t.word !== target.word && t.meaning !== target.meaning,
  );
  const trio = [
    target,
    ...distractors
      .filter((t, i, all) => all.findIndex((other) => other.word === t.word) === i)
      .slice(0, 2),
  ];
  const build = (
    kind: Drill['kind'],
    ask: string,
    options: Choice[],
    prompt?: string,
    guide?: string,
  ): Drill => {
    const [answer] = options;
    return { slot, source, target, kind, ask, options, answer, prompt, guide };
  };
  if (slot === 0 && original) {
    const set = [target, original.other];
    if (original.alternative) set.push(original.alternative);
    if (original.mode === 'case')
      return build('case', '사례에 맞는 개념은?', set.map(word), target.caseText, original.guide);
    if (original.mode === 'blank')
      return build('blank', '빈칸에 들어갈 말은?', set.map(word), undefined, original.guide);
    return build(
      'meaning',
      '문장에서 강조한 말의 뜻은?',
      set.map((t) => plain(t.meaning)),
      undefined,
      original.guide,
    );
  }
  if (slot === 1 || slot === 5) {
    const q = rootQuestion(target, seed, slot === 1, months === adultMonths ? links : cultureLinks);
    if (q) return build(q.kind, q.ask, q.options, undefined, q.guide);
    // A root without a contrasting example still has a dictionary reading.
    // Test the reading in one direction and the gloss on delayed recall.
    const huns = [...target.word].map((ch, i) => publishedHun(ch, target.roots[i]));
    for (const i of rotate(
      [...target.word].map((_, i) => i),
      seed,
    )) {
      const hun = huns[i],
        ch = target.word[i];
      if (!hun || huns.filter((h) => h === hun).length !== 1) continue;
      const sounds = different([plain(ch), ...[...target.word].map(plain)]);
      if (sounds.length > 1)
        return build(
          'sound',
          '대표 훈이 ‘' + hun + '’인 글자는?',
          sounds,
          undefined,
          '표준 사전의 훈과 음은 ‘' + hun + ' ' + ch + '’(' + target.roots[i] + ')입니다.',
        );
    }
  }
  if (slot === 2) return build('word', '이 풀이에 맞는 낱말은?', trio.map(word), target.meaning);
  if (slot === 4)
    return build('example', '이 뜻이 쓰인 문장은?', trio.map(sentence), target.meaning);
  if (slot === 3 && original?.mode !== 'blank')
    return build('blank', '빈칸에 들어갈 말은?', trio.map(word));
  return build(
    'meaning',
    '문장에서 강조한 말의 뜻은?',
    trio.map((t) => plain(t.meaning)),
  );
}
export function practiceFor(day: number, months: Concept[][] = adultMonths) {
  if (!Number.isInteger(day) || !adultCalendar[day]) throw RangeError('없는 성인편 일차');
  // Start with short intervals, then expand to 1, 7, 30 and 90 lessons.
  const sources = [
    day,
    day,
    day - 1,
    day - (day >= 7 ? 7 : 2),
    day - (day >= 30 ? 30 : day >= 14 ? 14 : 3),
    day - (day >= 90 ? 90 : day >= 60 ? 60 : day >= 21 ? 21 : 5),
  ];
  return sources.map((source, slot) => buildDrill(day, slot, source, months));
}
