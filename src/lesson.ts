import { analyze, byLetter, parts, trees, type Hit, type Sense } from './lexicon';
import { words, type Word } from './words';

// Authored examples name each reading explicitly. In "물 [수/물]에 위 [상/위]",
// only the two sounds are marked. A gloss can be omitted for an unambiguous entry.
export function reading(ref: string) {
  const [word, gloss] = ref.split('/');
  if (trees.includes(word) && !gloss) return analyze(word)[0].tones;
  const matches =
    word.length === 1
      ? byLetter
          .get(word)
          ?.filter((s) => !gloss || s.gloss === gloss)
          .map((s) => [s.rank])
      : words
          .filter((w) => w[0] === word && (!gloss || w[1] === gloss))
          .map((w) => parts(w).map((s) => s.rank));
  if (matches?.length !== 1) throw Error('설명에 쓰인 음과 뜻을 확인해 주세요. ' + ref);
  return matches[0];
}

export const senseRef = (s: Sense) => '[' + s.char + '/' + s.gloss + ']';
export const wordRef = (row: Word) => '[' + row[0] + '/' + row[1] + ']';

export function lessonText(source: string) {
  const hits: Hit[] = [];
  let text = '',
    pos = 0;
  for (const match of source.matchAll(/\[([^\[\]]+)\]/g)) {
    const [token, ref] = match;
    const word = ref.split('/')[0];
    text += source.slice(pos, match.index);
    hits.push({ at: text.length, word, tones: reading(ref) });
    text += word;
    pos = match.index + token.length;
  }
  return { text: text + source.slice(pos), hits };
}

// Keep dictionary keys stable for saved stars. Say the Korean gloss naturally
// when it is read straight into a sound, e.g. 떨어질 낙 rather than 떨어지다 낙.
const readings: Record<string, string> = {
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
export const readAloud = (s: Sense) => (readings[s.gloss] ?? s.gloss) + ' ' + senseRef(s);
