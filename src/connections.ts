import { words, extras, type Word } from './words';
import { parts, analyze, type Sense } from './lexicon';
import { loadDay, firstLesson, entriesByKey } from './expedition';
import { artFile, placeFor } from './places';
import { readAloud, wordRef } from './lesson';
import { make, btn, icon, lesson, spell } from './ui';
import { refresh } from './icons';
import { picture } from './picture';

const routes = [
  ['등대', '전등', '전구'],
  ['의태', '생태', '생물'],
  ['작문', '문장', '문학', '학교'],
  ['이탈', '탈색', '색채'],
  ['수상', '상공', '공중', '수중', '수상'],
  ['설산', '화산', '화석', '운석'],
  ['낙엽', '낙석', '운석'],
  ['해상', '해풍', '풍력', '전력'],
  ['월식', '일식', '일출', '월출', '월광'],
  ['동물', '물질', '물체', '고체', '액체', '기체', '기포'],
  ['수목', '목재', '목공', '공구'],
  ['수로', '철로', '철교', '교각'],
  ['음파', '음악', '악기', '현악', '관악'],
  ['독서', '서가', '서점', '도서'],
  ['귀환', '귀가', '귀국'],
];
export const keyOf = (row: Word) => row[0] + '/' + row[1];
export const rowFor = (word: string, gloss: string) => entriesByKey.get(word + '/' + gloss);
const special = words.filter((row) => extras.has(row[0]));
export const specialKeys = new Set(special.map(keyOf));

/** Continue from the last sound first. Another sense of the same sound is
 * deliberately offered separately, so the colour can do its work. */
export function connections(row: Word) {
  const [a, b] = parts(row);
  const route = routes.find((r) => r.slice(0, -1).includes(row[0]));
  const next = row[0] === '수상' && row[1] === '받다' ? '상장' : route?.[route.indexOf(row[0]) + 1];
  const pool = [
    ...new Set([
      ...(next ? words.filter((w) => w[0] === next) : []),
      ...b.links.filter((w) => w[0].startsWith(b.char)),
      ...b.links,
      ...a.links,
      ...words.filter((w) => w[0].includes(b.char) || w[0].includes(a.char)),
    ]),
  ].filter((w) => w !== row);
  const rare = pool.find((w) => extras.has(w[0]) && parts(w).some((s) => s === a || s === b));
  const twin = pool.find((w) => w[0] === row[0]);
  return [...new Set([twin, pool[0], rare, ...pool])].filter((w): w is Word => Boolean(w));
}
export function bridge(from: Word, to: Word) {
  const source = parts(from),
    dest = parts(to);
  const same = dest.find((s) => source.includes(s));
  if (same) return '두 말에 숨은 같은 뜻, ‘' + readAloud(same) + '’!';
  const next = dest.find((s) => source.some((t) => t.char === s.char));
  if (!next) return '';
  const prev = source.find((s) => s.char === next.char)!;
  return '같은 소리, 다른 뜻! ' + readAloud(prev) + ' → ' + readAloud(next);
}
// Split after applying the learner's access and the previous-word exclusion.
// Never fill a short last page with duplicates from the start.
export function branchPages(row: Word, previous?: Word, learned?: ReadonlySet<Word>) {
  const links = connections(row).filter((w) => w !== previous && (!learned || learned.has(w)));
  const pages: Word[][] = [];
  for (let i = 0; i < links.length; i += 3) pages.push(links.slice(i, i + 3));
  return pages;
}

export function followWord(
  root: HTMLElement,
  source: Word,
  collect: (stars: Sense[], row: Word) => void,
  treasures: Set<string>,
  canOpen: (day: number) => boolean,
  learned?: ReadonlySet<Word>,
) {
  if (root.querySelector('dialog.follow[open]')) return;
  const modal = make(root, 'dialog', 'family follow') as HTMLDialogElement;
  modal.setAttribute('aria-label', '꼬리 낱말');
  modal.addEventListener('keydown', (e) => e.stopPropagation());
  modal.onclose = () => modal.remove();
  const history = [{ row: source, page: 0, scroll: 0 }];
  function render(forward = false) {
    const entry = history[history.length - 1];
    const { row } = entry;
    modal.replaceChildren();
    const x = btn(modal, 'close-family only', '탐험으로 돌아가기', () => modal.close());
    icon(x, 'x');
    const key = keyOf(row),
      fresh = specialKeys.has(key) && !treasures.has(key);
    if (forward) collect(parts(row), row);
    const label = fresh
      ? '숨은 낱말 발견!'
      : specialKeys.has(key)
        ? '내가 찾은 숨은 낱말'
        : '꼬리 낱말';
    const prev = history[history.length - 2]?.row;
    const headline = make(modal, 'div', 'family-kicker', label);
    if (prev) {
      const back = btn(modal, 'link-back', '이전 낱말', () => {
        history.pop();
        render();
      });
      icon(back, 'chevron-left');
      lesson(make(back, 'span'), wordRef(prev));
    }
    const body = make(modal, 'div', 'trail-body');
    const place = placeFor(row);
    if (place?.frame != null) {
      const window = make(body, 'div', 'link-picture');
      window.setAttribute('role', 'img');
      window.setAttribute('aria-label', place.description);
      picture(window, place.frame);
    } else if (place?.features.length) {
      const img = make(body, 'img', 'link-object') as HTMLImageElement;
      img.alt = place.description;
      img.src = import.meta.env.BASE_URL + artFile(place.features[0][0]);
    }
    lesson(make(body, 'h2'), wordRef(row));
    lesson(make(body, 'div', 'root-meanings'), parts(row).map(readAloud).join(' + '));
    if (prev) lesson(make(body, 'div', 'bridge-note'), bridge(prev, row));
    const line = make(body, 'p');
    // A quick trail can cross multiple regions. Never let a late response
    // change a different word. The dictionary example also works offline.
    spell(line, row[3], analyze(row[3]));
    line.classList.add('wording');
    const index = firstLesson[key];
    if (index !== undefined && canOpen(index)) {
      void loadDay(index)
        .then((day) => {
          const mission = day.missions.find((m) => m.target === key);
          if (mission && line.isConnected) lesson(line, mission.discovery);
        })
        .catch(() => {
          /* keep the local example */
        });
    }
    const pages = branchPages(row, prev, learned);
    if (pages.length) {
      const bar = make(modal, 'div', 'branch-heading');
      const caption = make(bar, 'span', 'branch-caption');
      caption.setAttribute('role', 'status');
      const choices = make(modal, 'div', 'branch-options');
      choices.setAttribute('role', 'group');
      choices.setAttribute('aria-label', '이어지는 낱말');
      // Only replace the three choices. Keep the image, example, scroll
      // position, keyboard focus and lesson data intact when paging.
      const previous =
        pages.length > 1
          ? btn(bar, 'page-back', '이전 목록', () => page(entry.page - 1), '이전')
          : undefined;
      const next =
        pages.length > 1
          ? btn(
              bar,
              'more-words',
              '다른 낱말 더 보기',
              () => page((entry.page + 1) % pages.length),
              '더 보기',
            )
          : undefined;
      function page(index: number) {
        if (!pages[index]) return;
        entry.page = index;
        caption.textContent =
          pages.length > 1
            ? '꼬리 낱말　' + (index + 1) + ' / ' + pages.length
            : '어떤 말로 이어 볼까?';
        if (previous && next) {
          previous.disabled = index === 0;
          next.textContent = index === pages.length - 1 ? '처음으로' : '더 보기';
          next.setAttribute(
            'aria-label',
            index === pages.length - 1 ? '첫 목록으로' : '다른 낱말 더 보기',
          );
          if (previous.disabled && document.activeElement === previous)
            next.focus({ preventScroll: true });
        }
        choices.replaceChildren();
        for (const w of pages[index]) {
          const reward = extras.has(w[0]) && !treasures.has(keyOf(w));
          const meanings = parts(w)
            .map((s) => s.displayGloss)
            .join(' + ');
          const b = btn(choices, 'branch', w[0] + ' · ' + meanings, () => {
            if (!b.isConnected || !modal.open) return;
            entry.scroll = body.scrollTop;
            history.push({ row: w, page: 0, scroll: 0 });
            render(true);
          });
          lesson(make(b, 'b'), wordRef(w));
          make(b, 'small', '', reward ? '✦ 숨은 낱말' : meanings);
        }
      }
      page(entry.page);
    } else {
      make(
        modal,
        'div',
        'trail-empty',
        prev
          ? '여기까지 이어졌어요. 이전 낱말로 돌아가 다른 길을 골라 보세요.'
          : '아직 이어지는 낱말을 배우지 않았어요. 탐험을 계속하면 이곳에 새 낱말이 생겨요.',
      );
    }
    const done = btn(
      modal,
      'quiet-family',
      '탐험으로 돌아가기',
      () => modal.close(),
      '탐험으로 돌아가기',
    );
    done.classList.add('back-lesson');
    headline.setAttribute('role', 'status');
    refresh();
    modal.scrollTop = 0;
    body.scrollTop = entry.scroll;
    x.focus({ preventScroll: true });
  }
  modal.showModal();
  render();
}
