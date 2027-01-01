import { containsSense, senseExample } from './senseExample';
import { compounds } from './compounds';
import { colors, wordRanks, rankFor } from './lexicon';
import { malbitKey, treeRoots } from './malbitKeys';
import { publishedHun } from './malbitFeed';
import { btn, colorWord, make, tint } from './ui';
import glossary from './glossary.json';
import skyWords from './skyWords.json';
import './constellation.css';

export type SkyWord = { word: string; roots: string; meaning: string };
export type Reveal = (anchor: HTMLElement, sound: string, root: string, selected?: SkyWord) => void;
const treeMeanings: Record<string, string> = {
  가로수: '길을 따라 줄지어 심은 나무',
  수목원: '여러 가지 나무를 모아 기르는 곳',
  과수원: '과일나무를 기르는 곳',
  침엽수: '바늘처럼 뾰족한 잎이 나는 나무',
  활엽수: '넓고 평평한 잎이 나는 나무',
  상록수: '일 년 내내 잎이 푸른 나무',
};
const terms = new Map<string, SkyWord>();
for (const [target, [roots, meaning]] of Object.entries(glossary))
  terms.set(target, { word: target.split('/')[0], roots, meaning });
for (const [word, roots] of Object.entries(treeRoots))
  terms.set(word, { word, roots, meaning: treeMeanings[word] });
export function skyWord(target: string) {
  return terms.get(target)!;
}

const atlas = new Map<string, SkyWord[]>();
for (const word of [
  ...terms.values(),
  ...Object.entries(compounds).map(([word, [roots, meaning]]) => ({ word, roots, meaning })),
  ...skyWords.map(([word, roots, meaning]) => ({ word, roots, meaning })),
]) {
  for (const key of new Set([...word.roots].map((r) => malbitKey('', r)))) {
    const list = atlas.get(key) ?? [];
    list.push(word);
    atlas.set(key, list);
  }
}
export function constellationWords(root: string, selected?: SkyWord, learned?: Set<string>) {
  const key = malbitKey('', root);
  const known = new Set(learned ? [...learned].map(skyWord) : []);
  const list = (atlas.get(key) ?? [])
    .slice()
    .sort((a, b) => Number(known.has(b)) - Number(known.has(a)));
  if (selected && [...selected.roots].some((r) => malbitKey('', r) === key)) list.unshift(selected);
  return list.filter((item, i) => list.findIndex((x) => x.word === item.word) === i).slice(0, 6);
}

// The beam and its head share a path normalized to one unit. All positions
// scale with the same viewBox, including when a phone rotates mid-flight.
const svgNS = 'http://www.w3.org/2000/svg';
function path(svg: SVGSVGElement, d: string, cls: string, delay: number) {
  const p = document.createElementNS(svgNS, 'path');
  p.setAttribute('d', d);
  p.setAttribute('pathLength', '1');
  p.setAttribute('class', cls);
  p.style.animationDelay = delay + 'ms';
  svg.append(p);
}
const positions = [
  [180, 34],
  [294, 100],
  [294, 226],
  [180, 292],
  [66, 226],
  [66, 100],
];
const shapes = [[], [0], [5, 2], [0, 2, 4], [5, 1, 2, 4], [0, 1, 2, 4, 5], [0, 1, 2, 3, 4, 5]];
export function showSky(anchor: HTMLElement, sound: string, root: string, items: SkyWord[]) {
  const sample = senseExample(sound, root);
  if (sample && !items.some(t => containsSense(t.word, t.roots, sound, root)))
    items = [sample, ...items.filter(t => t.word !== sample.word)].slice(0, 6);
  const home = anchor.closest<HTMLElement>('#malbit-home')!;
  const dlg = make(home, 'dialog', 'hanja-sky') as HTMLDialogElement;
  dlg.setAttribute('aria-label', sound + ' 한자 별자리');
  dlg.onkeydown = (e) => e.stopPropagation();
  dlg.onclose = () => dlg.remove();
  dlg.onclick = (e) => {
    if (e.target === dlg) dlg.close();
  };
  const body = make(dlg, 'div', 'sky-body');
  const rank = rankFor(sound, root);
  dlg.style.setProperty('--star', colors[rank] ?? '#ffde93');
  btn(body, 'sky-close', '별자리 닫기', () => dlg.close(), '×');
  make(body, 'small', 'sky-label', '✦　한자 별자리　✦');
  const title = make(body, 'div', 'sky-title', (publishedHun(sound, root) ?? '') + ' ');
  tint(make(title, 'strong', '', sound), rank, sound + root);
  const stage = make(body, 'div', 'sky-stage');
  const svg = document.createElementNS(svgNS, 'svg');
  svg.setAttribute('viewBox', '0 0 360 326');
  svg.setAttribute('aria-hidden', 'true');
  stage.append(svg);
  const core = make(stage, 'div', 'sky-core');
  make(core, 'b', 'sky-sound', sound);
  make(core, 'b', 'sky-root', root);
  const detail = make(body, 'div', 'sky-detail');
  detail.setAttribute('aria-live', 'polite');
  const buttons: HTMLButtonElement[] = [];
  const beams: SVGPathElement[] = [];
  function select(i: number) {
    const item = items[i];
    detail.replaceChildren();
    colorWord(make(detail, 'b'), item.word, wordRanks(item.word, item.roots));
    make(detail, 'span', '', item.meaning);
    buttons.forEach((b, j) => {
      b.setAttribute('aria-pressed', String(i === j));
      beams[j].classList.toggle('chosen', i === j);
    });
  }
  const points = shapes[items.length].map((k) => positions[k]);
  points.forEach(([x, y], i) => {
    const item = items[i];
    const delay = 540 + i * 245;
    const d =
      'M180 163 Q' +
      ((x + 180) / 2 + (163 - y) * 0.14) +
      ' ' +
      ((y + 163) / 2 + (x - 180) * 0.14) +
      ' ' +
      x +
      ' ' +
      y;
    path(svg, d, 'sky-beam', delay);
    beams.push(svg.lastElementChild as SVGPathElement);
    path(svg, d, 'sky-comet', delay);
    if (points.length >= 3) {
      const [nx, ny] = points[(i + 1) % points.length];
      path(
        svg,
        'M' + x + ' ' + y + ' L' + nx + ' ' + ny,
        'sky-thread',
        1050 + (points.length + i) * 245,
      );
    }
    const b = btn(stage, 'sky-node', item.word + ' 뜻 보기', () => select(i));
    buttons.push(b);
    b.style.left = (x / 360) * 100 + '%';
    b.style.top = (y / 326) * 100 + '%';
    b.style.setProperty('--rise', delay + 415 + 'ms');
    make(b, 'i', '', '✦').setAttribute('aria-hidden', 'true');
    colorWord(make(b, 'span'), item.word, wordRanks(item.word, item.roots));
  });
  if (items.length) select(0);
  else detail.textContent = '이 글자를 품은 낱말을 책에서 찾아볼까?';
  const foot = make(body, 'div', 'sky-foot');
  make(foot, 'span', '', items.length ? '낱말을 눌러 뜻을 살펴봐.' : '글자 모양을 살펴봐.');
  btn(
    foot,
    'sky-replay',
    '별자리 다시 잇기',
    () => {
      for (const animation of stage.getAnimations({ subtree: true })) {
        animation.cancel();
        animation.play();
      }
    },
    '↻ 다시 잇기',
  );
  dlg.showModal();
}
