import { senseExample } from './senseExample';
import { constellationWords, showSky, type Reveal } from './constellation';
import { cultureCalendar } from './culture';
import { teenDays } from './teenSchedule';
import { openSchool } from './school/open';
import { adultCalendar } from './generalTerms';
import { dictionaryEntries, feedVersion, publishedHun } from './malbitFeed';
import { malbitKey, treeRoots } from './malbitKeys';
import { compounds } from './compounds';
import { wordRanks, type Sense, byLetter, parts } from './lexicon';
import { words, type Word } from './words';
import { wordRef, spokenGloss } from './lesson';
import { btn, colorWord, make, tint, lesson } from './ui';
import glossary from './glossary.json';
import reader from './reader.json';
import './dictionary.css';

type Term = { word: string; roots: string; meaning: string; row?: Word };
const terms: Term[] = [];
const guide: Record<string, string[]> = glossary;
for (const row of words) {
  const [roots, meaning] = guide[row[0] + '/' + row[1]];
  terms.push({ word: row[0], roots, meaning, row });
}
for (const [word, [roots, meaning]] of Object.entries(compounds))
  terms.push({ word, roots, meaning });
for (const [word, roots] of Object.entries(treeRoots)) terms.push({ word, roots, meaning: '' });
for (const { marks } of reader)
  for (const m of marks) {
    const word = m.word.replaceAll(' ', '');
    if (!terms.some((t) => t.word === word && t.roots === m.hanja))
      terms.push({ word, roots: m.hanja, meaning: m.meaning });
  }

// Only add vocabulary for the post-course stage. Original lessons retain
// their own context and route when the same term appears in both collections.
const secondary = [...terms];
for (const term of teenDays)
  if (!terms.some((t) => t.word === term.word && t.roots === term.roots)) secondary.push(term);
const extended = [...secondary];
for (const term of [...adultCalendar, ...cultureCalendar])
  if (!extended.some((t) => t.word === term.word && t.roots === term.roots)) extended.push(term);

// Build once per curriculum, never scan the full dictionary at every stop.
function indexTerms(list: Term[]) {
  const index = new Map<string, Term[]>();
  for (const t of list) {
    const signs = Array.from(t.roots.replaceAll(' ', ''));
    Array.from(t.word.replaceAll(' ', '')).forEach((c,i) => {
      if (!signs[i]) return;
      const key = malbitKey(c, signs[i]);
      const terms = index.get(key) ?? [];
      if (terms.at(-1) !== t) terms.push(t);
      index.set(key, terms);
    });
  }
  return index;
}
let ordinaryIndex: Map<string, Term[]> | undefined, fullIndex: Map<string, Term[]> | undefined;
export function connectionsFor(sound: string, root: string, adult = true) {
  const index = adult ? fullIndex ??= indexTerms(extended) : ordinaryIndex ??= indexTerms(secondary);
  return index.get(malbitKey(sound, root))?.slice() ?? [];
}

export function lookup(input: string, general = false, adult = general) {
  const query = input.normalize('NFC').replace(/\s/g, '');
  const all = dictionaryEntries();
  const cards = (general ? (adult ? extended : secondary) : terms).filter(
    (t) => t.word === query || t.roots === query,
  );
  const normalized = malbitKey('', query);
  const matches = all
    .filter(([key]) => key[0] === query || key[1] === normalized || key === query)
    .sort(([, a], [, b]) => a.grade - b.grade);
  return { query, cards, matches, total: all.length };
}

export function dictionary(
  panel: HTMLElement,
  initial: string,
  follow: (row: Word) => void,
  general = false,
  adult = general,
  reveal: Reveal = (anchor, sound, root, item) =>
    showSky(anchor, sound, root, constellationWords(root, item)),
) {
  const box = make(panel, 'section', 'dictionary');
  const top = make(box, 'div', 'dict-search');
  const field = make(top, 'input') as HTMLInputElement;
  field.type = 'search';
  field.value = initial;
  field.maxLength = 32;
  field.autocomplete = 'off';
  field.spellcheck = false;
  field.placeholder = '한 글자나 낱말을 써 봐';
  field.setAttribute('aria-label', '비춤 사전 검색');
  field.onkeydown = (e) => e.stopPropagation();
  field.onfocus = () => field.select();
  const shortcuts = make(top, 'div', 'dict-samples');
  const select = (q: string) => {
    field.value = q;
    paint();
  };
  for (const sample of ['수', '수상', '사과']) {
    btn(shortcuts, 'dict-chip', sample + ' 찾기', () => select(sample), sample);
  }
  btn(shortcuts, 'dict-chip', '문장 분석', () => openSchool(field.value.trim()), '문장 분석');
  btn(shortcuts, 'dict-chip', '훈음·한자 검색', () => openSchool(field.value.trim(), true), '훈음·한자 검색');
  const line = make(box, 'div', 'dict-summary');
  line.setAttribute('role', 'status');
  const grid = make(box, 'div', 'dict-grid');
  const note = make(box, 'small', 'dict-source');
  function paint() {
    const { query, cards, matches, total } = lookup(field.value, general, adult);
    for (const b of shortcuts.querySelectorAll('button'))
      b.setAttribute('aria-pressed', String(b.textContent === query));
    grid.replaceChildren();
    note.textContent =
      '비춤 사전 2.4.1 · 색상표 v' + feedVersion() + ' · 음과 한자 ' + total.toLocaleString('ko-KR') + '쌍';
    if (cards.length) {
      line.textContent =
        cards.length > 1 ? '같은 낱말처럼 보여도 장면이 달라.' : '어떤 뜻이 숨어 있을까?';
      for (const { word, roots, meaning, row } of cards) {
        const card = make(grid, 'article', 'dict-card dict-term');
        const title = make(card, 'strong');
        const ranks = wordRanks(word, roots);
        for (const [i, ch] of [...word].entries()) {
          const letter = btn(
            title,
            'sky-letter',
            word + '의 ' + ch + ' 한자 별자리',
            () => reveal(letter, ch, roots[i], { word, roots, meaning }),
            ch,
          );
          tint(letter, ranks[i], ch + roots[i]);
        }
        make(card, 'small', 'dict-source', '위 글자를 누르면 한자 별자리가 보여.');
        if (meaning) make(card, 'div', 'dict-definition', meaning);
        const pair = make(card, 'div', 'dict-pair');
        for (const [i, ch] of [...word].entries()) {
          const root = roots[i];
          const hun = row ? spokenGloss(parts(row)[i]) : publishedHun(ch, root, roots);
          const b = btn(pair, 'dict-part', (hun ?? '') + ' ' + ch + '의 다른 뜻 보기', () =>
            select(ch),
          );
          if (hun) b.append(hun + ' ');
          tint(make(b, 'b', '', ch), wordRanks(ch, root)[0], ch + root);
        }
        if (row) {
          lesson(make(card, 'p', 'dict-example'), row[3].replaceAll(word, wordRef(row)));
          btn(
            card,
            'dict-open',
            word + ' ' + meaning + ' 꼬리 낱말',
            () => follow(row),
            '꼬리 낱말 보기',
          );
        }
      }
    } else if (matches.length) {
      line.textContent = '‘' + query + '’에서 찾은 뜻 ' + matches.length + '개';
      for (const [key, value] of matches) {
        const [sound, root] = [...key];
        const card = make(grid, 'article', 'dict-card dict-sense');
        const glyph = btn(
          card,
          'dict-orb',
          publishedHun(sound, root) + ' ' + sound + ' 한자 보기',
          () => reveal(glyph, sound, root),
          sound,
        );
        tint(glyph, value.grade - 1, sound + root);
        const label = btn(card, 'dict-label', publishedHun(sound, root) + ' ' + sound + ' 별자리', () =>
          glyph.click(),
        );
        make(label, 'strong', '', publishedHun(sound, root));
        make(label, 'small', '', value.grade + '단계 · 한자 보기');
        const sense: Sense | undefined = byLetter
          .get(sound)
          ?.find((s) => malbitKey(sound, s.root) === key);
        const sample = general ? connectionsFor(sound, root, adult)[0] : undefined;
        if (sample) {
          const link = btn(card, 'dict-chip', sample.word + ' 찾기', () => select(sample.word));
          colorWord(link, sample.word, wordRanks(sample.word, sample.roots));
        } else if (!general && sense?.links.length) {
          const word = sense.links[0][0];
          const link = btn(card, 'dict-chip', word + ' 찾기', () => select(word));
          lesson(link, wordRef(sense.links[0]));
        } else {
          const eg = senseExample(sound, root);
          if (eg) {
            const hint = make(card, 'span', 'dict-chip');
            hint.setAttribute('aria-label', '예시 낱말 ' + eg.word);
            colorWord(hint, eg.word, wordRanks(eg.word, eg.roots));
          }
        }
      }
    } else {
      line.textContent = query
        ? '교과 어휘에서 찾거나 한 글자씩 살펴보세요.'
        : '궁금한 글자를 하나 골라 봐.';
      if (query)
        btn(
          grid,
          'dict-chip',
          '교과 어휘에서 찾기',
          () => openSchool(field.value.trim(), !/\s/.test(field.value.trim())),
          '교과 어휘에서 찾기',
        );
      const sounds = new Set(dictionaryEntries().map(([key]) => key[0]));
      for (const ch of new Set(query)) {
        if (sounds.has(ch)) btn(grid, 'dict-chip', ch + ' 찾기', () => select(ch), ch);
      }
    }
    grid.scrollTop = 0;
  }
  field.oninput = paint;
  paint();
  return paint;
}
