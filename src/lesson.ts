import { compounds } from './compounds';
import { wordRanks, byLetter, parts, type Hit, type Sense } from './lexicon';
import { malbitKey, treeRoots } from './malbitKeys';
import { words, type Word } from './words';

// Authored examples name each reading explicitly. In "물 [수/물]에 위 [상/위]",
// only the two sounds are marked. A gloss can be omitted for an unambiguous entry.
function readingRoots(ref: string): string {
  const [word, gloss, hanja] = ref.split('/');
  if (!gloss && Object.hasOwn(compounds, word)) return compounds[word][0];
  if (!gloss && Object.hasOwn(treeRoots, word)) return treeRoots[word];
  const matches =
    word.length === 1
      ? byLetter
          .get(word)
          ?.filter(
            (s) =>
              !gloss || (s.gloss === gloss && (hanja ? s.root === hanja : s.id === word + gloss)),
          )
          .map((s) => s.root)
      : words
          .filter((w) => w[0] === word && (!gloss || w[1] === gloss))
          .map((w) =>
            parts(w)
              .map((s) => s.root)
              .join(''),
          );
  if (matches?.length !== 1) throw Error('설명에 쓰인 음과 뜻을 확인해 주세요. ' + ref);
  return matches[0];
}

export function reading(ref: string): number[] {
  return wordRanks(ref.split('/')[0], readingRoots(ref));
}

export const senseRef = (s: Sense) => '[' + s.char + '/' + s.id.slice(1) + ']';
export const wordRef = (row: Word) => '[' + row[0] + '/' + row[1] + ']';

// A single sound can be authored with a short clue or supplied by the
// generated course. Resolve it by its full id, including the root if needed.
export function soundChoice(option: string) {
  const m = /^\[([가-힣])\/([^\]]+)\](?:\s*·\s*(.+))?$/.exec(option);
  if (!m) return;
  const sense = byLetter.get(m[1])?.find((s) => s.id === m[1] + m[2]);
  if (sense) return { sense, gloss: m[3] ?? sense.displayGloss };
}

export function lessonText(source: string) {
  const hits: (Hit & { roots: string })[] = [];
  let text = '',
    pos = 0;
  for (const match of source.matchAll(/\[([^\[\]]+)\]/g)) {
    const [token, ref] = match;
    const word = ref.split('/')[0];
    text += source.slice(pos, match.index);
    // Replace only a labelled gloss immediately before its single sound.
    if (word.length === 1 && ref.includes('/')) {
      const id = word + ref.slice(2);
      const sense = byLetter.get(word)?.find((s) => s.id === id);
      if (sense) {
        const update = sense.displayGloss;
        const prior = (readings[sense.gloss] ?? sense.gloss) + ' ';
        if (
          update !== sense.gloss &&
          !text.endsWith(update + ' ') &&
          text.endsWith(prior) &&
          !/[가-힣]/.test(text.at(-prior.length - 1) ?? '')
        )
          text = text.slice(0, -prior.length) + update + ' ';
      }
    }
    const roots = readingRoots(ref);
    hits.push({ at: text.length, word, roots, tones: wordRanks(word, roots) });
    text += word;
    pos = match.index + token.length;
  }
  return { text: text + source.slice(pos), hits };
}

// Only annotated sounds have a coloured span. Match the sound AND its root
// even when two senses share a colour, e.g. at the last dictionary tier.
export function readingLinks(hits: ReturnType<typeof lessonText>['hits'], cues: Sense[]) {
  const keys = cues.map((sense) => malbitKey(sense.char, sense.root));
  return hits.flatMap(({ word, roots }) =>
    [...word].map((char, i) => keys.indexOf(malbitKey(char, roots[i]))),
  );
}

// For the last cue, underline only the complete word in its intended sense.
export function wordLinks(hits: ReturnType<typeof lessonText>['hits'], target: string) {
  const word = target.split('/')[0];
  const roots = readingRoots(target);
  return hits.flatMap((hit) => [...hit.word].map(() => hit.word === word && hit.roots === roots));
}

// Keep dictionary keys stable for saved stars. Say the Korean gloss naturally
// when it is read straight into a sound, e.g. 떨어질 낙 rather than 떨어지다 낙.
const readings: Record<string, string> = {
  갈다: '갈',
  깨끗하다: '깨끗할',
  잇다: '이을',
  맡기다: '맡길',
  돌이키다: '돌이킬',
  맡다: '맡을',
  들다: '들',
  치다: '칠',
  시험하다: '시험할',
  합하다: '합할',
  베끼다: '베낄',
  사과하다: '사례할',
  숨기다: '숨길',
  찌다: '찔',
  길다: '길',
  펼치다: '펼',
  편안하다: '편안할',
  온전하다: '온전할',
  적다: '적을',
  궁리하다: '궁리할',
  세우다: '세울',
  그러하다: '그럴',
  느끼다: '느낄',
  쏘다: '쏠',
  마주하다: '마주할',
  바뀌다: '바뀔',
  부탁하다: '부탁할',
  믿다: '믿을',
  부르다: '부를',
  향하다: '향할',
  묶다: '묶을',
  잡다: '잡을',
  보다: '볼',
  연주하다: '연주할',
  갖추다: '갖출',
  같다: '같을',
  곧다: '곧을',
  굳다: '굳을',
  굽다: '굽을',
  급하다: '급할',
  깊다: '깊을',
  꾸미다: '꾸밀',
  끄다: '끌',
  나오다: '나올',
  날다: '날',
  내다: '낼',
  내리다: '내릴',
  녹다: '녹을',
  높다: '높을',
  다니다: '다닐',
  닿다: '닿을',
  돌다: '돌',
  돌아가다: '돌아갈',
  돌아오다: '돌아올',
  들이다: '들일',
  떠나다: '떠날',
  떨다: '떨',
  떨어지다: '떨어질',
  뛰어나다: '뛰어날',
  막다: '막을',
  만들다: '만들',
  맑다: '맑을',
  맺다: '맺을',
  먹다: '먹을',
  멈추다: '멈출',
  무섭다: '무서울',
  바르다: '바를',
  받다: '받을',
  밝다: '밝을',
  '배로 가다': '배로 갈',
  벗다: '벗을',
  변하다: '변할',
  부딪치다: '부딪칠',
  비추다: '비출',
  사납다: '사나울',
  살다: '살',
  '상 받기': '상 줄',
  새기다: '새길',
  섞이다: '섞일',
  세다: '셀',
  심다: '심을',
  쌓다: '쌓을',
  쓰다: '쓸',
  어리다: '어릴',
  어울리다: '어울릴',
  없다: '없을',
  오르다: '오를',
  이루다: '이룰',
  이르다: '이를',
  일어나다: '일어날',
  읽다: '읽을',
  입다: '입을',
  자다: '잘',
  자라다: '자랄',
  잠기다: '잠길',
  잠들다: '잠들',
  잠잠하다: '잠잠할',
  정하다: '정할',
  지키다: '지킬',
  짓다: '지을',
  찌르다: '찌를',
  켜다: '켤',
  크다: '클',
  타다: '탈',
  평평하다: '평평할',
  하다: '할',
  헤엄치다: '헤엄칠',
  '흉내 내다': '흉내 낼',
  흔들리다: '흔들릴',
};
export const spokenGloss = (s: Sense) =>
  s.displayGloss !== s.gloss
    ? s.displayGloss
    : s.id === '강세다'
      ? '강할'
      : (readings[s.gloss] ?? s.gloss);
export const readAloud = (s: Sense) => spokenGloss(s) + ' ' + senseRef(s);
