import { senseExample } from './senseExample';
import type { Reveal } from './constellation';
import { studyDelay, cancelStudy } from './activity';
import { connectionsFor, lookup } from './dictionary';
import { wordRanks } from './lexicon';
import { malbitKey } from './malbitKeys';
import { publishedHun } from './malbitFeed';
import { btn, colorWord, make, tint } from './ui';
import type { Word } from './words';
import './allMeanings.css';

export function entriesFor(sound: string) {
  return lookup(sound).matches.map(([key, { grade, hun }]) => ({
    key,
    sound: key[0],
    root: key[1],
    grade,
    hun: publishedHun(key[0], key[1]) ?? hun,
  }));
}

// Dictionary entries never become lesson stars automatically. A single root
// can have several contextual examples or none at all.
export function renderMeanings(
  card: HTMLElement,
  sound: string,
  root: string | undefined,
  follow: (w: Word) => void,
  play: (rank: number) => void,
  adult = true,
  reveal?: Reveal,
) {
  const entries = entriesFor(sound);
  card.classList.add('all-meanings');
  const head = make(card, 'div', 'meaning-head');
  make(head, 'div', 'lead', '비춤 사전');
  make(head, 'div', 'wvtitle', '‘' + sound + '’의 뜻 ' + entries.length + '개');
  if (!entries.length) {
    make(card, 'p', 'subtext', '현재 확정된 뜻이 없습니다.');
    return () => {};
  }
  let showRoot = false;
  const toolbar = make(card, 'div', 'choices');
  const toggle = btn(
    toolbar,
    'chip',
    '한자 보기',
    () => {
      showRoot = !showRoot;
      toggle.setAttribute('aria-pressed', String(showRoot));
      card.classList.toggle('show-roots', showRoot);
    },
    '한자 보기',
  );
  toggle.setAttribute('aria-pressed', 'false');
  const listen = btn(
    toolbar,
    'chip',
    '빛깔 차례로 보기',
    () => {
      if (timer) return stop();
      let cursor = 0;
      const next = () => {
        select(cursor, true);
        if (++cursor === entries.length) stop();
        else timer = studyDelay(next, 1550);
      };
      listen.textContent = '멈추기';
      listen.setAttribute('aria-label', '멈추기');
      next();
    },
    '빛깔 차례로 보기',
  );
  const grid = make(card, 'div', 'meaning-list');
  const detail = make(card, 'div', 'meaning-info');
  detail.setAttribute('aria-live', 'polite');
  let timer = 0;
  function stop() {
    cancelStudy(timer);
    timer = 0;
    listen.textContent = '빛깔 차례로 보기';
    listen.setAttribute('aria-label', listen.textContent);
  }
  const items = entries.map(({ hun, root, grade }, index) => {
    const row = btn(grid, 'meaning-option', '', () => {
      stop();
      select(index, true);
    });
    row.removeAttribute('aria-label');
    const ch = make(row, 'b', 'dict-orb', sound);
    tint(ch, grade - 1, sound + root);
    const label = make(row, 'span');
    make(label, 'strong', '', hun);
    make(label, 'small', '', grade + '단계');
    make(row, 'span', 'meaning-root', root);
    return row;
  });
  function select(index: number, audible: boolean) {
    const entry = entries[index];
    items.forEach((b, i) => b.setAttribute('aria-pressed', String(i === index)));
    items[index].scrollIntoView({ block: 'nearest' });
    if (audible) play(entry.grade - 1);
    detail.replaceChildren();
    const title = make(detail, 'div', 'meaning-title', entry.hun + ' ');
    tint(make(title, 'strong', '', sound), entry.grade - 1, sound + entry.root);
    make(title, 'span', 'meaning-root', '　' + entry.root);
    if (reveal) {
      const peek = btn(
        title,
        'chip',
        '한자 별자리',
        () => reveal(peek, sound, entry.root),
        '✦ 한자 별자리',
      );
    }
    const terms = connectionsFor(sound, entry.root, adult);
    if (!terms.length) {
      const eg = senseExample(sound, entry.root);
      if (eg) {
        const sample = make(detail, 'div', 'meaning-example');
        colorWord(make(sample, 'strong'), eg.word, wordRanks(eg.word, eg.roots));
        make(sample, 'span', '', '예시 낱말');
      }
    }
    for (const { word, roots, row, meaning } of terms) {
      const example = row
        ? btn(detail, 'meaning-example', word + ' · ' + meaning + ' 탐험', () => follow(row))
        : make(detail, 'div', 'meaning-example');
      const name = make(example, 'strong');
      colorWord(name, word, wordRanks(word, roots));
      make(name, 'small', 'meaning-root', ' ' + roots);
      make(example, 'span', '', meaning);
      if (row) make(example, 'small', '', '탐험 ›');
    }
    detail.scrollTop = 0;
  }
  select(
    Math.max(
      0,
      entries.findIndex((e) => root && e.key === malbitKey(sound, root)),
    ),
    false,
  );
  return stop;
}
