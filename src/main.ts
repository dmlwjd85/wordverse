import { senseExample } from './senseExample';
import { treeRoots } from './malbitKeys';
import { BICHUM_HOME } from './lib/cutover';
import { reach } from './guestStudy';
import { carrySample } from './guestLink';
import { constellationWords, showSky, type Reveal } from './constellation';
import { koreaDay, visitApp, visitLesson } from './studyVisits';
import { mergeJourney, pauseMs, recordPoint, type Action } from './journey';
import { transferHistory } from './transfer';
import { recordFriendEvent } from './friendVisits';
import { appOpen, exercise, markReplyDay } from './replyStats';
import { sealBook } from './planetReply';
import { deliverFromHome } from './planetBook';
import { deskButton, hunterTier } from './hunterDesk';
import { startUpdates } from './appUpdates';
import { rememberRoot } from './insights';
import { teenStatus } from './teenSchedule';
import { openSchool } from './school/open';
import { stopAnswerReading } from './answerReading';
import { studyDelay, cancelStudy } from './activity';
import { openColorGuide, setupColorGuide } from './colorGuide';
import { confirmAnswer, shuffled, recall, markRetry } from './answers';
import { adultStatus } from './adultProgress';
import { entriesFor, renderMeanings } from './allMeanings';
import { connectionsFor, dictionary, lookup } from './dictionary';
import { startFeed, subscribeFeed, dictionaryEntries } from './malbitFeed';
import { followWord, keyOf, specialKeys } from './connections';
import { guestNeedsLogin, type Access } from './access';
import { setupFamily } from './family';
import { combine, guestBook, journal, type Journal } from './journal';
import { landscape } from './landscape';
import { places, placeFor, viewFor, typedScene, type Place } from './places';
import { setupFullscreen } from './fullscreen';
import { moving, setupMotion, startMoving } from './motion';
import { setupSound, soundOn, tone } from './ambience';
import './arrival.css';
import { stopWish } from './wish';
import { arrive } from './arrival';
import { lake } from './lake';
import { chapters, days, earnedFrom, nextMilestone, totalStars } from './expedition';
import { mountWeek, progress, setWeekLog } from './week';
import { lessonText, senseRef, wordRef } from './lesson';
import { make, btn, icon, tint, colorWord, lesson, spell, refreshInk } from './ui';
import { refresh } from './icons';
import {
  colors,
  wordRanks,
  rowRanks,
  findSense,
  meaningsFor,
  first,
  parts,
  waterSenses,
  analyze,
  trees,
  type Sense,
} from './lexicon';
import { art, Sky } from './sky';
import type { VoyageHome } from './voyage/home';
import science from './reader.json';
import { words, type Word } from './words';

// Load cached approvals synchronously. A slow first request never blocks a lesson.
const school = new URLSearchParams(location.search).get('school') === '1';
const trial = new URLSearchParams(location.search).get('trial') === '1';
if (trial) void startFeed();
else await Promise.race([startFeed(), new Promise((resolve) => setTimeout(resolve, 1000))]);
const root = document.querySelector<HTMLElement>('#malbit-home')!;
startUpdates(() => !location.search && !!root.querySelector('.opening .wish:not(:disabled)'));
if (trial) {
  root.classList.add('trying');
  document.title = '비춤 어휘 체험 · 별빛 호수';
}
const q = <T extends HTMLElement = HTMLElement>(s: string) => root.querySelector<T>(s)!;
const field = q<HTMLInputElement>('.input'),
  ink = q('.ink'),
  layer = q('.stars'),
  panel = q('.drawer'),
  pop = q('.floater');
const sky = new Sky(q<HTMLCanvasElement>('.space'), (ch, route) => {
  if (route) return visit(route.to, route.word);
  if (progress.skyOpen) return allMeanings(ch);
  const star = available(ch)[0];
  if (star) visit(star);
});
const examples = [
  '수상 스키 대회에서 수상했어요.',
  '수면 위로 물고기가 뛰어요.',
  '수면 시간이 부족해요.',
  '길을 따라 가로수가 서 있어요.',
  '수학 시간에 수량을 세어 봐요.',
  '깊은 바다로 떠나는 수중 탐험',
];
const question = '길을 따라 [가로수]가 줄지어 서 있어.';
type Page = 'arrival' | 'week' | 'home' | 'collection' | 'read';
const device = guestBook();
const protectedGuest = guestNeedsLogin(device.week);
// Don't paint or query a protected guest's journal while Auth is restoring.
let book = trial || school || protectedGuest ? journal() : device;
setWeekLog(book.week);
let state = book.stars,
  focus = findSense(state.current),
  page: Page = 'home';
const discovered = new Set(state.found);
// A visit used to count as discovery. The actual completed answers, including
// the first-day route, are the source of truth for the growing map.
let earned = earnedFrom(book.week);
function available(ch: string) {
  return meaningsFor(ch).filter((s) => progress.skyOpen || earned.stars.has(s));
}
function usable(row: Word) {
  return progress.skyOpen || earned.rows.has(row);
}
function exampleFor(star: Sense) {
  return star.links.find(usable)?.[3] ?? '';
}
function alignFocus() {
  if (progress.skyOpen || earned.stars.has(focus)) return;
  focus = [...earned.stars].at(-1) ?? first;
  trail.length = 0;
  lastWord = undefined;
  mapPlace = undefined;
}
const treasures = new Set(book.treasures);
const trail: Sense[] = [];
let shineTimer = 0,
  sample = 0,
  timer = 0,
  lastWord: Word | undefined,
  mapPlace: Place | undefined,
  returnFocus: HTMLElement | null = null;
function collect(stars: Sense[], row?: Word) {
  for (const s of stars) {
    discovered.add(s.id);
    if (s.id === '수나무') state.rare = true;
  }
  if (row && specialKeys.has(keyOf(row))) treasures.add(keyOf(row));
  save();
}
function follow(row: Word) {
  followWord(
    root,
    row,
    refreshDictionary ? () => {} : collect,
    treasures,
    progress.canOpen,
    progress.skyOpen ? undefined : earned.rows,
  );
}
function save() {
  book.treasures = Array.from(treasures);
  state.found = Array.from(discovered);
  state.current = focus.id;
  book.updatedAt = Date.now();
  if (progress.recordable && !trial) sealBook(book.week,book.updatedAt);
  persist?.(book);
}
let otherDevice: Journal | undefined;
function syncPlanet(remote: Journal) {
  if (trial || !progress.recordable || !!book.afterReset !== !!remote.afterReset) return;
  otherDevice = remote;
  Object.assign(book.week,transferHistory(koreaDay(),book.week,remote.week));
  // Do not replace the current question, reading session or earned-star summary.
  if (page === 'arrival' || panel.querySelector('.chart')) {
    if (receiveProgress()) show(page === 'arrival' ? 'arrival' : 'week');
  }
}
function receiveProgress() {
  if (!otherDevice) return;
  const merged = combine(book, otherDevice);
  otherDevice = undefined;
  const week = merged.week;
  Object.assign(book.week,mergeJourney(koreaDay(),week));
  const changed = week.steps.some((n,i) => n !== book.week.steps[i]);
  if (!changed && JSON.stringify(week.planetV1) === JSON.stringify(book.week.planetV1) &&
      JSON.stringify(week.repliesV1) === JSON.stringify(book.week.repliesV1) &&
      JSON.stringify(week.albumV1) === JSON.stringify(book.week.albumV1) &&
      JSON.stringify(week.editionV1) === JSON.stringify(book.week.editionV1) &&
      JSON.stringify(week.favoriteV1) === JSON.stringify(book.week.favoriteV1) &&
      JSON.stringify(week.planetName) === JSON.stringify(book.week.planetName)) return;
  // Keep the reference held by the current lesson.
  Object.assign(book.week, week);
  for (const id of merged.stars.found) discovered.add(id);
  for (const item of merged.treasures) treasures.add(item);
  state.rare = merged.stars.rare;
  state.loop = merged.stars.loop;
  earned = earnedFrom(book.week);
  return changed ? 'steps' : 'planet';
}
function switchBook(next: Journal, access: Access, preview = false) {
  endTrip();
  otherDevice = undefined;
  document.querySelector<HTMLDialogElement>('.wv-found-sheet[open]')?.close();
  document.querySelector<HTMLDialogElement>('.wv-keepsake[open]')?.close();
  q<HTMLDialogElement>('.hanja-sky')?.close();
  q<HTMLDialogElement>('.little-story')?.close();
  q('.flight')?.remove();
  q<HTMLDialogElement>('.follow')?.close();
  q<HTMLDialogElement>('.color-guide')?.close();
  treasures.clear();
  for (const t of next.treasures) treasures.add(t);
  book = next;
  setWeekLog(book.week, access, preview);
  earned = earnedFrom(book.week);
  state = book.stars;
  discovered.clear();
  for (const id of state.found) discovered.add(id);
  focus = findSense(state.current);
  alignFocus();
  trail.length = 0;
  sample = 0;
  lastWord = undefined;
  mapPlace = undefined;
  q('.live').textContent = '';
  setLine(progress.skyOpen ? (focus === first ? examples[0] : exampleFor(focus)) : '');
  if (root.classList.contains('guest-locked')) {
    document.querySelector<HTMLDialogElement>('dialog.school-panel[open]')?.close();
    show('arrival');
  } else openRequested(preview);
}
function note(text: string, symbol = '') {
  const n = q('.bottomnote');
  n.replaceChildren();
  if (symbol) icon(n, symbol);
  lesson(make(n, 'span'), text);
}
function setLine(text: string) {
  field.value = text;
  field.scrollLeft = 0;
  ink.style.transform = '';
  spell(ink, text, analyze(text));
}
function sync() {
  ink.style.transform = 'translateX(' + -field.scrollLeft + 'px)';
}
let stopMeanings: (() => void) | undefined;
let openSound: string | undefined;
function clearMeanings() {
  stopMeanings?.();
  stopMeanings = undefined;
  openSound = undefined;
}
function sheet(title: string) {
  clearMeanings();
  if (pop.hidden) returnFocus = document.activeElement as HTMLElement;
  pop.hidden = false;
  pop.replaceChildren();
  const card = make(pop, 'section', 'sheet');
  card.setAttribute('role', 'dialog');
  card.setAttribute('aria-label', title);
  card.setAttribute('aria-modal', 'true');
  const x = btn(card, 'only close', '닫기', () => close());
  icon(x, 'x');
  x.focus({ preventScroll: true });
  return card;
}
function close() {
  clearMeanings();
  cancelStudy(shineTimer);
  pop.hidden = true;
  pop.replaceChildren();
  if (returnFocus?.isConnected) returnFocus.focus({ preventScroll: true });
  returnFocus = null;
}
pop.onclick = (e) => {
  if (e.target === pop) close();
};
root.addEventListener('keydown', (e) => {
  if (!pop.hidden) {
    if (e.key === 'Escape') close();
    if (e.key === 'Tab') {
      const a = Array.from(pop.querySelectorAll('button'));
      const end = a[a.length - 1];
      if (e.shiftKey && document.activeElement === a[0]) {
        end.focus();
        e.preventDefault();
      } else if (!e.shiftKey && document.activeElement === end) {
        a[0].focus();
        e.preventDefault();
      }
    }
  } else if (
    e.key === 'Escape' &&
    !document.fullscreenElement &&
    !document.documentElement.classList.contains('window-fit') &&
    (sky.overview || page !== 'home')
  )
    show('home');
});
function reveal(tree = '가로수', recalled = false) {
  const card = sheet('나무 별 찾기');
  make(card, 'div', 'lead', state.rare ? '발견한 나무 별' : '숨은 나무 별');
  const ball = make(card, 'div', 'quizball', '수');
  ball.style.backgroundImage = 'url(' + art[6] + ')';
  tint(ball, findSense('수나무').rank, '수樹');
  const title = lesson(make(card, 'div', 'wvtitle'), '‘[' + tree + ']’의 [수/나무]는 무슨 뜻일까?');
  const clue = lesson(
    make(card, 'div', 'subtext'),
    tree === '가로수' ? question : '[' + tree + ']의 잎사귀가 바람에 흔들려.',
  );
  const answers = make(card, 'div', 'pairs');
  function solved() {
    lesson(title, '나무 [수/나무]를 발견했어!');
    lesson(clue, '[가로수], [과수원], [수목원]의 ‘[수/나무]’가 모두 나무라는 뜻이야.');
    answers.replaceChildren();
    answers.className = 'choices';
    for (const word of trees.filter((t) => t !== tree).slice(0, 2)) {
      lesson(
        make(
          btn(answers, 'chip', word, () => visit(findSense('수나무'), undefined, word)),
          'span',
        ),
        '[' + word + ']',
      );
    }
    btn(
      answers,
      'chip primary',
      '나무 수로 이동',
      () => visit(findSense('수나무'), undefined, tree + '에 나무가 숨어 있어.'),
      '나무 별로 가기',
    );
    refresh();
  }
  if (state.rare) solved();
  else if (!recalled && book.week.retry?.includes('tree-0-0')) {
    card.replaceChildren(card.firstElementChild!);
    recall(card, '나무', '뿌리를 내리고 자라서 가지에 잎이 나는 식물', () => reveal(tree, true));
  } else {
    shuffled(['물', '셈', '나무', '손']).forEach((answer) =>
      btn(
        answers,
        'pickitem answer',
        answer,
        () => {
          if (answer !== '나무') {
            markRetry(book.week, 'tree-0-0', true);
            save();
            clue.textContent = '나무는 뿌리를 내리고, 여름에는 그늘을 만들어 줘.';
            btn(card, 'chip', '다시 풀기', () => reveal(tree), '낱말 만들고 다시 풀기');
            return;
          }
          markRetry(book.week, 'tree-0-0', false);
          state.rare = true;
          discovered.add('수나무');
          save();
          tone(0, true);
          solved();
          q('.live').textContent = title.textContent;
        },
        answer,
      ),
    );
    confirmAnswer(answers);
  }
  refresh();
}
function goRow(w: Word, text = w[3]) {
  const [a, b] = parts(w);
  discovered.add(b.id);
  visit(a, w, text);
}
function choices(rows: Word[], title: string, sense?: Sense) {
  const card = sheet(lessonText(title).text);
  make(card, 'div', 'lead', '낱말의 빛깔');
  lesson(make(card, 'div', 'wvtitle'), title);
  if (sense) {
    const peek = btn(
      card,
      'chip',
      sense.displayGloss + ' ' + sense.char + ' 한자 별자리',
      () => revealSky(peek, sense.char, sense.root),
      '✦ 한자 별자리',
    );
  }
  const opts = make(card, 'div', 'pairs scroll-pairs');
  rows.forEach((row) => {
    const pick = btn(
      opts,
      'pickitem',
      row[0] +
        ' ' +
        parts(row)
          .map((s) => s.displayGloss)
          .join(' '),
      () => goRow(row),
    );
    colorWord(
      make(pick, 'strong'),
      row[0],
      rowRanks(row),
    );
    make(
      pick,
      'small',
      '',
      parts(row)
        .map((s) => s.displayGloss)
        .join(' + '),
    );
  });
  refresh();
}
function allMeanings(sound: string, root?: string) {
  if (!progress.skyOpen) return;
  const card = sheet(sound + '의 모든 뜻');
  openSound = sound;
  stopMeanings = renderMeanings(
    card,
    sound,
    root,
    (row) => {
      close();
      follow(row);
    },
    tone,
    progress.adult,
    revealSky,
  );
  refresh();
}
const revealSky: Reveal = (anchor, ch, root, item) => {
  const words = constellationWords(root, item, earned.learned);
  if (progress.skyOpen && words.length < 6) {
    for (const t of connectionsFor(ch, root, progress.adult)) {
      if (!words.some((w) => w.word === t.word)) words.push(t);
      if (words.length === 6) break;
    }
  }
  showSky(anchor, ch, root, words);
  if (!trial && progress.recordable && rememberRoot(book.week, root)) save();
};
function meanings(s: Sense) {
  if (progress.skyOpen) return allMeanings(s.char, s.root);
  const card = sheet(s.char + '의 여러 뜻');
  card.classList.add('learned-list');
  make(card, 'div', 'lead', '비춤 어휘 · 뜻 고르기');
  const heading = make(card, 'div', 'wvtitle');
  let active = s;
  const peek = btn(
    card,
    'chip',
    '한자 별자리',
    () => {
      cancelStudy(shineTimer);
      revealSky(peek, active.char, active.root);
    },
    '✦ 한자 별자리',
  );
  const paintHeading = (sense: Sense) => {
    active = sense;
    peek.setAttribute('aria-label', sense.displayGloss + ' ' + sense.char + ' 한자 별자리');
    lesson(heading, '‘' + senseRef(sense) + '’의 빛깔');
  };
  paintHeading(s);
  const list = available(s.char);
  const grid = make(card, 'div', list.length > 4 ? 'swatchgrid' : 'pairs');
  const pulse = make(card, 'div', 'subtext', '같은 소리에 어떤 뜻이 숨어 있을까?');
  const replay = btn(card, 'chip', '빛깔 차례로 보기', playSenses, '빛깔 차례로 보기');
  function playSenses() {
    cancelStudy(shineTimer);
    let index = 0;
    replay.textContent = '처음부터 다시 보기';
    function hop() {
      const item = list[index++];
      for (const [i, b] of Array.from(grid.children).entries())
        b.setAttribute('aria-pressed', String(list[i] === item));
      paintHeading(item);
      const sample = item.links.find(usable);
      lesson(
        pulse,
        item.displayGloss + ' ' + senseRef(item) + (sample ? ' · ' + wordRef(sample) : ''),
      );
      if (!sample) {
        const eg = senseExample(item.char, item.root);
        if (eg) {
          pulse.append(' · ');
          colorWord(pulse, eg.word, wordRanks(eg.word, eg.roots));
        }
      }
      tone(item.rank);
      if (index < list.length) shineTimer = studyDelay(hop, 1550);
    }
    hop();
  }
  for (const m of list) {
    const row = m.links.find(usable);
    const b = btn(grid, list.length > 4 ? 'tile' : 'pickitem', m.displayGloss + ' ' + m.char, () =>
      visit(m, row),
    );
    const label = make(b, 'b');
    const eg = !row && senseExample(m.char, m.root);
    if (eg) colorWord(label, eg.word, wordRanks(eg.word, eg.roots));
    else lesson(label, row ? wordRef(row) : senseRef(m));
    make(b, 'small', '', m.displayGloss);
  }
  refresh();
}
function visit(s: Sense, w?: Word, text?: string, push = true) {
  if (!progress.skyOpen && !earned.stars.has(s)) return;
  if (s.id === '수나무' && !state.rare && !earned.stars.has(s)) {
    reveal();
    return;
  }
  alignFocus();
  if (focus !== s && push) {
    trail.push(focus);
    if (trail.length > 30) trail.shift();
  }
  const circle =
    push &&
    s === first &&
    w?.[0] === '수중' &&
    trail
      .slice(-4)
      .map((t) => t.id)
      .join('/') === '수물/상위/공하늘/중속';
  if (circle) state.loop = true;
  focus = s;
  lastWord = w;
  if (w && specialKeys.has(keyOf(w))) treasures.add(keyOf(w));
  const tree = text && s.id === '수나무' ? viewFor(text) : undefined;
  mapPlace = w ? placeFor(w, text) : tree ? places[tree] : undefined;
  discovered.add(s.id);
  save();
  tone(s.rank, circle);
  setLine(text ?? w?.[3] ?? exampleFor(s));
  voyage?.call();
  show('home');
  if (circle) note('[수상/물] · [상공] · [공중] · [수중], 별자리가 완성됐어!', 'sparkles');
  refresh();
  q('.live').textContent = (lastWord ? lastWord[0] + ' · ' : '') + s.displayGloss + ' ' + s.char;
}
function position(b: HTMLElement, x: number, y: number, size?: number) {
  b.style.left = x + 'px';
  b.style.top = y + 'px';
  if (size) b.style.setProperty('--size', size + 'px');
}
function marker(
  v: { x: number; y: number; r: number },
  char: string,
  rank: number,
  key: string,
  label: string,
  fn: () => void,
  main = false,
) {
  const b = btn(layer, 'star ' + (main ? 'focus' : 'direct'), label, fn);
  position(b, v.x, v.y, 2 * v.r);
  const g = make(b, 'span', 'glyph', char);
  if (rank >= 0) tint(g, rank, key);
  return b;
}
function cycle(step: number) {
  const list = available(focus.char);
  const next = list[(list.indexOf(focus) + step + list.length) % list.length];
  visit(next);
}
// 움직임을 켠 기기에서는 "비춤 우주"를 직접 날아다닌다. 준비되기 전이나 WebGL이 없는 기기,
// 움직임을 끈 아이에게는 지금까지의 우주를 그대로 보여 준다.
let voyage: VoyageHome | undefined;
let pendingPlan: string | undefined;
let voyageState: 'ready' | 'loading' | 'failed' | undefined;
const world = q('.wvworld');
function closeVoyage() {
  voyage?.hide();
  world.classList.remove('sailing');
}
function loadVoyage() {
  if (voyageState) return;
  voyageState = 'loading';
  void import('./voyage/home')
    .then(({ VoyageHome }) =>
      VoyageHome.open({
        host: world,
        before: layer,
        visit: (star, word) => visit(star, word),
        open: openStar,
        all: allMeanings,
        explore: () => show('week'),
        flight: startTrip,
        available,
        usable,
        seen: (star) => discovered.has(star.id),
        adult: () => progress.adult,
        learnedWords: () => earned.learned,
        pilot:()=>progress.master,
        journeyDay: () => book.week.steps.reduce((n,step,i) => step ? i+1 : n, 1),
        stars: () => earned.stars.size,
        rank: hunterTier,
        sound: soundOn,
        note,
        failed() {
          voyageState = 'failed';
          voyage = undefined;
          world.classList.remove('sailing');
          draw();
        },
      }),
    )
    .then((ready) => {
      voyage = ready;
      voyageState = 'ready';
      if (page === 'home') show('home', sky.overview);
      else ready.hide();
    })
    .catch(() => {
      voyageState = 'failed';
    });
}
function openStar(star: Sense) {
  const published = progress.skyOpen ? entriesFor(star.char) : [];
  if (available(star.char).length > 1 || published.length || !star.links.some(usable)) meanings(star);
  else choices(star.links.filter(usable), star.displayGloss + ' ' + senseRef(star), star);
}
function sail() {
  if (!voyage || sky.overview || !moving()) {
    closeVoyage();
    return false;
  }
  landscape(world, undefined);
  sky.backdrop = true;
  world.classList.add('sailing');
  voyage.update({ focus, word: lastWord, learned: progress.skyOpen ? undefined : earned });
  if (pendingPlan) {
    const id = pendingPlan;
    pendingPlan = undefined;
    voyage.followPlan(id);
  }
  return true;
}
root.addEventListener('motion-change', () => {
  if (page === 'home') show('home', sky.overview);
});
type FirstFlight = { host: HTMLElement; close?: () => void; empty: boolean };
let trip: FirstFlight | undefined;
let replayTrip = false;
function endTrip() {
  replayTrip = false;
  trip?.close?.();
  trip?.host.remove();
  trip = undefined;
}
function startTrip() {
  replayTrip = true;
  show('home');
}
function showTrip(empty: boolean) {
  if (trip?.host.isConnected && trip.empty === empty) return;
  const replay = replayTrip;
  endTrip();
  replayTrip = replay;
  closeVoyage();
  layer.replaceChildren();
  q('.crumbs').hidden = true;
  sky.paint();
  const host = make(layer, 'section', 'new-sky');
  host.setAttribute('aria-label', '첫 비행');
  const current: FirstFlight = { host, empty };
  trip = current;
  const leave = () => {
    if (trip !== current) return;
    endTrip();
    if (empty) show('week', false, 0);
    else show('home');
  };
  const loading = make(host, 'strong', '', '비행선 준비 중…');
  btn(host, 'launch', empty ? '첫 탐험 시작하기' : '비춤 우주로', leave, empty ? '바로 학습' : '비춤 우주로');
  void import('./voyage/firstTrip')
    .then(({ firstTrip }) => {
      if (trip !== current || !host.isConnected) return;
      host.classList.add('first-trip');
      current.close = firstTrip(host, { empty, leave });
    })
    .catch(() => {
      if (trip !== current) return;
      host.classList.remove('first-trip');
      host.replaceChildren(loading);
      loading.textContent = '별을 불러오지 못했어.';
      btn(
        host,
        'launch',
        '다시 비행',
        () => {
          endTrip();
          startTrip();
        },
        '다시 비행',
      );
      btn(host, 'chip', empty ? '첫 탐험 시작하기' : '비춤 우주로', leave, empty ? '첫 탐험 시작하기' : '비춤 우주로');
    });
}
function draw() {
  if (page !== 'home' || !sky.w) return;
  alignFocus();
  const count = earned.stars.size;
  const empty = !progress.skyOpen && !count;
  const introductory = empty || replayTrip;
  sky.backdrop = introductory;
  q('footer').hidden = introductory;
  q('.overview').hidden = introductory;
  if(introductory)return showTrip(empty);
  if(trip)endTrip();
  layer.replaceChildren();
  const meter = btn(layer, 'sky-count', '모은 별 ' + count + '개 보기', () => show('collection'));
  const goal = nextMilestone(count);
  make(meter, 'strong', '', '✦ ' + count + '개');
  make(meter, 'small', '', goal ? '다음 목표 ' + goal : '별 수집 완료');
  meter.style.setProperty('--collected', (count / (goal ?? totalStars)) * 100 + '%');
  q('.crumbs').hidden = !trail.length || sky.overview;
  const trailEl = q('.trail');
  trailEl.replaceChildren();
  for (const entry of [...trail, focus].slice(-4)) {
    if (trailEl.childElementCount) icon(trailEl, 'chevron-right');
    const t = make(trailEl, 'span', '', entry.char);
    tint(t, entry.rank, entry.char + entry.root);
  }
  if (sail()) return refresh();
  if (moving() && !sky.overview) loadVoyage();
  // 기기의 '움직임 줄이기' 때문에 새 우주가 있는 줄 모르고 지나치지 않게 켜는 단추를 보여 준다.
  if (!moving() && !sky.overview && voyageState !== 'failed') {
    const sailBack = btn(layer, 'sail-invite', '움직임을 켜고 콩별이와 날아다니기', () => startMoving());
    const boat = make(sailBack, 'img') as HTMLImageElement;
    boat.src = import.meta.env.BASE_URL + 'voyage/ship.png';
    boat.alt = '';
    const words = make(sailBack, 'span');
    make(words, 'strong', '', '콩별이 배 타고 날아다니기');
    make(words, 'small', '', '화면이 움직여요. 어지러우면 위쪽 단추로 꺼요.');
  }
  sky.select =
    focus.id === '수나무'
      ? 6
      : focus === first
        ? 0
        : [0, 5, 1, 3, 2, 4][focus.char.charCodeAt(0) % 6];
  const { routes: list, next } = sky.arrange(
    focus,
    lastWord,
    progress.skyOpen ? undefined : earned,
  );
  if (!sky.overview) {
    const center = sky.focus;
    const possible = available(focus.char);
    const published = progress.skyOpen ? entriesFor(focus.char) : [];
    const main = marker(
      center,
      focus.char,
      focus.rank,
      focus.char + focus.root,
      focus.displayGloss + ' ' + focus.char + ' · 뜻과 낱말',
      () => openStar(focus),
      true,
    );
    make(main, 'span', 'mainmeaning', focus.displayGloss);
    if (lastWord && usable(lastWord)) {
      const word = lastWord;
      const more = btn(layer, 'more-link', '꼬리 낱말 더 보기', () => follow(word), '꼬리 낱말');
      icon(more, 'sparkles');
    }
    if (possible.length > 1) {
      for (const step of [-1, 1]) {
        const arr = btn(layer, 'star sense-arrow', step < 0 ? '이전 뜻' : '다음 뜻', () =>
          cycle(step),
        );
        position(arr, center.x + step * (center.r + 23), center.y);
        icon(arr, step < 0 ? 'chevron-left' : 'chevron-right');
      }
    }
    if (possible.length > 1 || published.length) {
      const bar = btn(layer, 'star dots', progress.skyOpen ? '모든 뜻 보기' : '배운 뜻 보기', () =>
        meanings(focus),
      );
      position(bar, center.x, center.y + center.r + 24);
      if (published.length) {
        for (const rank of new Set(published.map((e) => e.grade - 1))) {
          const dot = make(bar, 'span', rank === focus.rank ? 'pick' : '');
          dot.style.setProperty('--spot', colors[rank]);
        }
        make(bar, 'b', '', String(published.length));
      } else {
        for (const s of possible) {
          const d = make(bar, 'span', s === focus ? 'pick' : '');
          d.style.setProperty('--spot', colors[s.rank]);
        }
      }
    }
    sky.sites.forEach((v, i) => {
      const n = list[i];
      if (!n) {
        if (focus.id === '수나무') {
          const tree = ['가로수', '과수원', '수목원'][i];
          const b = marker(v, tree[0], wordRanks(tree, treeRoots[tree])[0], tree[0] + treeRoots[tree][0], tree, () => reveal(tree));
          const label = make(b, 'span', 'label');
          colorWord(label, tree, analyze(tree)[0].tones);
          return;
        }
        return;
      }
      const b = marker(v, n.to.char, n.to.rank, n.to.char + n.to.root, n.word[0] + ' · ' + n.to.displayGloss, () =>
        visit(n.to, n.word),
      );
      const cap = make(b, 'span', 'label');
      colorWord(
        make(cap, 'b'),
        n.word[0],
        rowRanks(n.word),
      );
      const simple: Record<string, string> = {
        수상: n.word[1] === '물' ? '물 위' : '상 받기',
        수중: '물속',
        수온: '물의 온도',
        상공: '위쪽 하늘',
        수면: n.word[1] === '물' ? '물의 겉면' : '잠',
        공중: '하늘 한가운데',
      };
      if (simple[n.word[0]]) make(cap, 'em', '', simple[n.word[0]]);
    });
    for (const { route: n, view } of next) {
      const b = marker(view, n.to.char, n.to.rank, n.to.char + n.to.root, n.word[0] + ' · ' + n.to.displayGloss, () =>
        visit(n.to, n.word),
      );
      b.classList.replace('direct', 'next-star');
      colorWord(
        make(b, 'span', 'label'),
        n.word[0],
        rowRanks(n.word),
      );
    }
    if (progress.skyOpen) {
      const rare = marker(
        sky.mystery,
        state.rare ? '수' : '?',
        state.rare ? findSense('수나무').rank : -1,
        '수樹',
        '나무 별 찾기',
        () => reveal(),
      );
      rare.classList.replace('direct', 'secret');
      lesson(make(rare, 'span', 'label mystery'), state.rare ? '나무 [수/나무]' : '나무 별');
    }
  }
  sky.mount(layer, focus);
  refresh();
}
function updateNote() {
  if (world.classList.contains('sailing')) return note('꾹 누르면 날아가고, 별을 톡 누르면 데려다줘', 'move-3d');
  if (sky.overview) note('밀어서 돌리고, 가고 싶은 별을 골라 봐', 'move-3d');
  else if (!trail.length && focus === first)
    note('밀어서 우주를 돌려 봐. 먼 별도 누르면 가까이 와!', 'move-3d');
  else
    note(
      (lastWord ? wordRef(lastWord) + '  ·  ' : '') +
        focus.displayGloss +
        ' ' +
        senseRef(focus) +
        '에서 다음 별을 골라 봐',
      'sparkles',
    );
}
type Shelf = 'samples' | 'stars' | 'dictionary' | 'sounds';
let shelf: Shelf = 'samples';
let refreshDictionary: (() => void) | undefined;
function collection(tab: Shelf = 'samples', query = '수상') {
  if (tab === 'sounds' && !progress.master) tab = 'samples';
  shelf = tab;
  refreshDictionary = undefined;
  panel.scrollTop = 0;
  panel.replaceChildren();
  const bar = make(panel, 'div', 'choices atlas-tabs');
  for (const [label, mode] of [
    [progress.skyOpen ? '열 가지 수' : '배운 수', 'samples'],
    ['발견한 별', 'stars'],
    ['비춤 사전', 'dictionary'],
  ] as const) {
    const b = btn(bar, 'chip', label, () => collection(mode), label);
    b.setAttribute('aria-pressed', String(mode === tab));
  }
  btn(bar, 'chip', '비춤 사전에서 교과 어휘 열기', () => openSchool('', true), '교과 어휘');
  if (progress.master) {
    const all = btn(bar, 'chip', '전체 글자', () => collection('sounds'), '전체 글자');
    all.setAttribute('aria-pressed', String(tab === 'sounds'));
  }
  if (tab === 'sounds') {
    const counts = new Map<string, number>();
    for (const [key] of dictionaryEntries()) counts.set(key[0], (counts.get(key[0]) ?? 0) + 1);
    const letters = [...counts.keys()].sort((a, b) => a.localeCompare(b, 'ko'));
    const box = make(panel, 'section', 'dictionary sound-atlas');
    const top = make(box, 'div', 'dict-search');
    const field = make(top, 'input') as HTMLInputElement;
    field.type = 'search';
    field.placeholder = '글자나 초성으로 찾기';
    field.setAttribute('aria-label', '전체 글자 검색');
    field.autocomplete = 'off';
    field.onkeydown = (e) => e.stopPropagation();
    const summary = make(box, 'div', 'dict-summary');
    summary.setAttribute('role', 'status');
    const grid = make(box, 'div', 'dict-grid');
    const paint = () => {
      const query = field.value.trim();
      grid.replaceChildren();
      let count = 0;
      for (const ch of letters) {
        const initial = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'[Math.floor((ch.charCodeAt(0) - 44032) / 588)];
        if (query && !query.includes(ch) && query !== initial) continue;
        const senses = counts.get(ch)!;
        const tile = btn(grid, 'dict-chip', ch + ' 뜻 ' + senses + '개', () => allMeanings(ch));
        make(tile, 'strong', '', ch);
        make(tile, 'small', '', '뜻 ' + senses + '개');
        count++;
      }
      summary.textContent = '마스터 · ' + count + ' / ' + letters.length + '글자 · 모은 별은 그대로예요';
      if (!count) make(grid, 'p', 'subtext', '한글이나 초성을 입력해 봐.');
      grid.scrollTop = 0;
    };
    field.oninput = paint;
    paint();
    return;
  }
  if (tab === 'dictionary') {
    refreshDictionary = dictionary(
      panel,
      query,
      follow,
      progress.skyOpen,
      progress.adult,
      revealSky,
    );
    return;
  }
  if (tab === 'samples') {
    make(panel, 'div', 'wvtitle', '같은 글자, 다른 빛깔');
    const grid = make(panel, 'div', 'swatchgrid');
    const samples = [
      '수영',
      '수학',
      '수건',
      '수명',
      '수비',
      '우수',
      '수상',
      '수도',
      '맹수',
      '수목원',
    ];
    for (const [i, s] of [...waterSenses.entries()].sort(([, a], [, b]) => a.rank - b.rank)) {
      if (!progress.skyOpen && !earned.stars.has(s)) continue;
      const row = s.links.find((w) => w[0] === samples[i] && usable(w)) ?? s.links.find(usable);
      const b = btn(grid, 'tile', (row?.[0] ?? s.char) + ' · ' + s.displayGloss, () =>
        progress.skyOpen && s.id === '수나무' ? reveal() : visit(s, row),
      );
      const orb = make(b, 'div', 'ball', '수');
      orb.style.setProperty('--shade', colors[s.rank]);
      tint(orb, s.rank, s.char + s.root);
      lesson(make(b, 'b'), row ? wordRef(row) : senseRef(s));
      make(b, 'small', '', s.id === '수나무' && !state.rare ? '나무 별' : s.displayGloss);
    }
    if (!grid.children.length)
      btn(
        panel,
        'launch',
        '탐험 시작하기',
        () => show('week', false, progress.next),
        '탐험 시작하기',
      );
    else make(panel, 'div', 'subtext', '자주 쓰는 뜻부터 살펴봐. 10위부터는 금빛을 함께 써.');
  } else {
    if(!trial && progress.recordable) deskButton(panel, book.week);
    make(panel, 'div', 'wvtitle', '내가 모은 별 ' + earned.stars.size + ' / ' + totalStars);
    make(
      panel,
      'div',
      'lead',
      '한글 음 ' + earned.letters.size + '개 · 배운 낱말 ' + earned.learned.size + '개',
    );
    if (progress.general) {
      btn(
        panel,
        'chip',
        '청소년편 열기',
        () => show('week', false, undefined, undefined, undefined, 'teen'),
        '청소년편　' + teenStatus(book.week).completed + ' / 365일 ›',
      );
    }
    if (progress.adult) {
      btn(
        panel,
        'chip',
        '성인 교양편 열기',
        () => show('week', false, undefined, undefined, undefined, 'culture'),
        '성인 교양편　' + adultStatus(book.week, true).completed + ' / 365일 ›',
      );
      const label = '성인편　' + adultStatus(book.week).completed + ' / 365일';
      btn(
        panel,
        'chip',
        '성인편 열기',
        () => show('week', false, undefined, undefined, undefined, true),
        label + ' ›',
      );
    }
    if (!earned.stars.size) {
      btn(panel, 'launch', '첫 탐험 시작하기', () => show('week', false, 0), '첫 탐험 시작하기');
      return;
    }
    const target = nextMilestone(earned.stars.size);
    const track = make(panel, 'div', 'collection-goal');
    const meter = make(track, 'progress') as HTMLProgressElement;
    meter.max = target ?? totalStars;
    meter.value = earned.stars.size;
    meter.setAttribute('aria-label', '다음 목표까지 모은 별');
    make(
      track,
      'small',
      '',
      target
        ? '별 ' + target + '개까지 ' + (target - earned.stars.size) + '개 남았어요'
        : '365일 탐험의 뜻을 모두 모았어요',
    );
    const hidden = words.filter((row) => usable(row) && treasures.has(keyOf(row)));
    const peek = btn(
      panel,
      'chip',
      '숨은 낱말 모음',
      () =>
        choices(
          hidden.length ? hidden : words.filter((w) => specialKeys.has(keyOf(w))).slice(0, 4),
          hidden.length ? '내가 찾은 숨은 낱말' : '첫 숨은 낱말을 골라 봐',
        ),
      '✦ 숨은 낱말 ' + hidden.length + ' / ' + specialKeys.size,
    );
    peek.classList.add('treasure');
    peek.hidden = !progress.skyOpen && !hidden.length;
    if (
      state.loop &&
      (progress.skyOpen ||
        ['수상/물', '상공/위', '공중/하늘', '수중/물'].every((key) => earned.learned.has(key)))
    )
      lesson(make(panel, 'div', 'lead'), '완성한 별자리 · [수상/물] → [상공] → [공중] → [수중]');
    const items = [...earned.stars].reverse();
    const grid = make(panel, 'div', 'vault'),
      nav = make(panel, 'div', 'choices');
    const step = sky.w <= 590 ? 9 : 15;
    function fill(start: number) {
      grid.replaceChildren();
      nav.replaceChildren();
      for (const s of items.slice(start, start + step)) {
        const b = btn(grid, 'tile', s.displayGloss + ' ' + s.char, () => visit(s));
        tint(make(b, 'b', '', s.char), s.rank, s.char + s.root);
        make(b, 'small', '', s.displayGloss);
      }
      if (start > 0) btn(nav, 'chip', '이전', () => fill(start - step), '이전');
      if (start + step < items.length) btn(nav, 'chip', '다음', () => fill(start + step), '다음');
    }
    fill(0);
  }
}
let updateReader: (() => void) | undefined;
function read(k = 0) {
  updateReader = render;
  cancelStudy(timer);
  panel.replaceChildren();
  const s = science[k];
  const bar = make(panel, 'div', 'choices');
  science.forEach((c, i) =>
    btn(bar, 'chip', c.concept, () => read(i), c.concept).setAttribute(
      'aria-pressed',
      String(i === k),
    ),
  );
  const img = make(panel, 'img') as HTMLImageElement;
  img.alt = s.concept;
  img.onerror = () => {
    img.hidden = true;
  };
  img.onload = () => {
    img.hidden = false;
  };
  const source = make(panel, 'div', 'reading');
  const box = make(panel, 'div', 'field readfield');
  const play = btn(box, 'only', '타자 재생', () => start());
  icon(play, 'play');
  const writer = make(box, 'div', 'writer');
  const mirror = make(writer, 'div', 'ink');
  const input = make(writer, 'input', 'input') as HTMLInputElement;
  input.placeholder = '그림을 보며 따라 써 봐';
  input.autocomplete = 'off';
  input.spellcheck = false;
  input.setAttribute('aria-label', '비춤 픽쳐북 따라 쓰기');
  const erase = btn(box, 'only', '지우기', () => {
    stop();
    input.value = '';
    render();
    input.focus();
  });
  icon(erase, 'rotate-ccw');
  const hint = make(panel, 'div', 'subtext');
  let playing = false;
  function render() {
    const typed = input.value;
    let n = 0;
    while (n < typed.length && typed[n] === s.text[n]) n++;
    const i = s.cueIndexes.filter((index) => index <= n).length - 1;
    if (img.getAttribute('src') !== s.images[i]) img.src = s.images[i];
    const marks = s.marks.filter((m) => m.end <= n),
      latest = marks.at(-1);
    const tones = new Map<number, number>();
    const keys = new Map<number, string>();
    for (const m of s.marks)
      wordRanks(m.word, m.hanja).forEach((c, j) => {
        if (c >= 0) {
          tones.set(m.from + j, c);
          keys.set(m.from + j, m.word[j] + m.hanja.replaceAll(' ', '')[m.word.slice(0, j).replaceAll(' ', '').length]);
        }
      });
    source.replaceChildren();
    mirror.replaceChildren();
    for (const [j, ch] of s.text.split('').entries()) {
      const t = make(source, 'span', j < n ? 'done' : j === n && n < typed.length ? 'mis' : '', ch);
      if (tones.has(j)) tint(t, tones.get(j)!, keys.get(j));
    }
    for (const [j, ch] of typed.split('').entries()) {
      const t = make(mirror, 'span', '', ch);
      if (j < n && tones.has(j)) tint(t, tones.get(j)!, keys.get(j));
    }
    if (playing) input.scrollLeft = input.scrollWidth;
    mirror.style.transform = 'translateX(' + -input.scrollLeft + 'px)';
    if (n < typed.length) hint.textContent = '밑줄 친 곳을 다시 봐';
    else if (latest) {
      hint.replaceChildren();
      colorWord(hint, latest.word, wordRanks(latest.word, latest.hanja));
      hint.append(' · ' + latest.meaning);
    } else hint.textContent = '타자 재생을 누르거나 직접 써 봐';
    if (!playing && n === s.text.length && n === typed.length) {
      for (const h of analyze(s.text))
        if (h.row && s.marks.some((m) => m.from === h.at && m.word === h.word))
          parts(h.row).forEach((v) => discovered.add(v.id));
      save();
      hint.textContent = '문장 완성! 만난 별은 도감에 담았어.';
    }
  }
  function stop() {
    cancelStudy(timer);
    playing = false;
    play.setAttribute('aria-label', '타자 재생');
    play.replaceChildren();
    icon(play, 'play');
    refresh();
  }
  function start() {
    if (playing) {
      stop();
      return;
    }
    input.value = '';
    playing = true;
    play.setAttribute('aria-label', '재생 멈추기');
    play.replaceChildren();
    icon(play, 'pause');
    refresh();
    function step() {
      input.value = s.text.slice(0, input.value.length + 1);
      render();
      if (input.value === s.text) {
        stop();
        return;
      }
      timer = studyDelay(step, s.marks.some((m) => m.end === input.value.length) ? 400 : 100);
    }
    step();
  }
  input.onfocus = stop;
  input.oninput = () => {
    if (playing) stop();
    render();
  };
  input.onscroll = () => {
    mirror.style.transform = 'translateX(' + -input.scrollLeft + 'px)';
  };
  render();
  refresh();
}
let arrivalDay = 0;
function refreshMorning() {
  if (document.hidden || trial || root.querySelector('.family[open]')) return;
  const viewedDay = page === 'arrival' ? arrivalDay : 0;
  if (viewedDay && viewedDay !== koreaDay()) show('arrival');
}
document.addEventListener('visibilitychange', refreshMorning);
window.addEventListener('pageshow', refreshMorning);
window.addEventListener('focus', refreshMorning);
function show(
  next: Page,
  wide = false,
  day?: number,
  below?: boolean,
  entry?: { month: number; book: boolean },
  general: boolean | 'teen' | 'culture' = false,
) {
  close();
  stopAnswerReading();
  cancelStudy(timer);
  updateReader = undefined;
  refreshDictionary = undefined;
  page = next;
  if (next !== 'home') {pendingPlan = undefined;endTrip();closeVoyage();}
  if (next === 'arrival' || next === 'week' || next === 'home') receiveProgress();
  sky.overview = wide;
  const opening = page === 'arrival';
  if (opening) arrivalDay = koreaDay();
  if (page !== 'week') landscape(q('.wvworld'), page === 'home' && !wide ? mapPlace : undefined);
  sky.backdrop = page !== 'home';
  if (page !== 'home') sky.paint(); // The map paints after placing its labels.
  q('.wvworld').classList.toggle('opening', opening);
  const welcome = q('.welcome');
  welcome.hidden = !opening;
  welcome.inert = !opening;
  stopWish();
  q('.arrival').replaceChildren();
  if (opening) {
    lake(q<HTMLCanvasElement>('.lake'));
    arrive(
      q('.arrival'),
      progress.resume,
      (route) => {
        const day = route === undefined ? progress.next : 0;
        tone(1, true);
        if (route === undefined && day === undefined && progress.general) {
          if (!progress.adult) return show('week', false, undefined, undefined, undefined, 'teen');
          if (!adultStatus(book.week).finished)
            return show('week', false, undefined, undefined, undefined, true);
          if (!adultStatus(book.week, true).finished)
            return show('week', false, undefined, undefined, undefined, 'culture');
        }
        show('week', false, day, route);
      },
      tone,
      () => show('home'),
    );
    window.dispatchEvent(new Event('bichum:home'));
    if (!trial && progress.recordable) deliverFromHome(book.week);
  }
  root
    .querySelectorAll<HTMLElement>('.navitem')
    .forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.place === page)));
  const toggle = q('.overview');
  toggle.setAttribute('aria-pressed', String(wide));
  toggle.title = wide ? '가까이 보기' : '전체 별지도';
  toggle.setAttribute('aria-label', toggle.title);
  toggle.replaceChildren();
  icon(toggle, wide ? 'zoom-in' : 'zoom-out');
  const home = page === 'home';
  q('footer').hidden = !home;
  layer.hidden = !home;
  q('.crumbs').hidden = true;
  panel.hidden = home || opening;
  panel.replaceChildren();
  panel.classList.toggle('collection', next === 'collection');
  panel.classList.toggle('reader', next === 'read');
  panel.classList.toggle('weekly', next === 'week');
  if (next === 'week')
    mountWeek(
      panel,
      {
        home: () => show('arrival'),
        trial: trial ? {
          carry: school ? undefined : () => carrySample(book),
          exit: () => location.assign(BICHUM_HOME),
          next: () => location.assign(school ? '/picbook/school/trial/' : '/picbook/trial/'),
        } : undefined,
        track: trackJourney,
        storeTransfer: () => persist?.(book),
        guestAttempt: school || protectedGuest ? undefined : (index) => {
          if (root.classList.contains('signed-in')) return;
          const target = reach(book.week.steps, index + 1, trial);
          void import('./picbook').then(api => api.guestAnswer(target.day, target.done)).catch(() => {});
        },
        collect: (stars, row) => {
          const previous = earned;
          earned = earnedFrom(book.week);
          collect(stars, row);
          if (!trial) root.dispatchEvent(new Event('lesson-completed'));
          return {
            added: [...earned.stars].filter((s) => !previous.stars.has(s)),
            count: earned.stars.size,
          };
        },
        save,
        allMeanings,
        follow,
        gather: (id) => {
          pendingPlan = id;
          show('home');
        },
        explore: (star) => star && (earned.stars.has(star) || progress.skyOpen) ? visit(star) : show('home'),
        tone,
      },
      day,
      below,
      entry,
      general,
    );
  if (home) {
    alignFocus();
    draw();
    updateNote();
  }
  if (next === 'collection') collection('stars');
  if (next === 'read') read();
  refresh();
}
function decoded() {
  const text = field.value.trim(),
    hits = analyze(text);
  if (!text) {
    field.focus();
    note('배운 글자나 낱말을 써 봐');
    return;
  }
  if (progress.skyOpen && /^[가-힣]$/.test(text) && entriesFor(text).length)
    return allMeanings(text);
  const options = available(text);
  if (options.length) {
    if (options.length > 1) meanings(options[0]);
    else visit(options[0]);
    return;
  }
  if (
    progress.skyOpen &&
    lookup(text, true, progress.adult).cards.some((card) => !card.row && !hits.some((h) => h.tree))
  ) {
    show('collection');
    collection('dictionary', text);
    return;
  }
  const tree = hits.find((h) => h.tree && progress.skyOpen);
  if (tree) {
    reveal(tree.word);
    return;
  }
  if (
    progress.skyOpen &&
    /\s/.test(text) &&
    schoolInk &&
    schoolInk.writingHits(text, hits).some((h) => !h.row && !h.tree && !h.ambiguous)
  ) {
    openSchool(text);
    return;
  }
  const rows = Array.from(
    new Set(hits.flatMap((h) => h.ambiguous ?? (h.row ? [h.row] : []))),
  ).filter(usable);
  if (rows.length === 1) {
    goRow(rows[0], text);
    return;
  }
  if (rows.length > 1) {
    choices(rows, '어떤 뜻을 만나 볼까?');
    return;
  }
  if (!progress.skyOpen) {
    note('아직 모으지 않은 별이에요. 별 도감의 비춤 사전에서 찾아보세요.');
    return;
  }
  openSchool(text, !/\s/.test(text));
}
let schoolInk: typeof import('./schoolInk') | undefined;
let loadingInk = false;
function paintInput(hits: ReturnType<typeof analyze>) {
  const text = field.value;
  spell(ink, text, progress.skyOpen && schoolInk ? schoolInk.writingHits(text, hits) : hits);
  if (progress.skyOpen && text && !schoolInk && !loadingInk) {
    loadingInk = true;
    void import('./schoolInk')
      .then((data) => {
        schoolInk = data;
        if (page === 'home' && progress.skyOpen) paintInput(analyze(field.value));
      })
      .catch(() => {
        loadingInk = false;
      });
  }
}
function handleInput() {
  const hits = analyze(field.value);
  paintInput(hits);
  sync();
  const { hit, place } = typedScene(
    field.value,
    hits.filter((h) => progress.skyOpen || (h.row && usable(h.row))),
  );
  const row = hit?.row;
  if (page === 'home' && (row !== lastWord || mapPlace !== place)) {
    lastWord = row;
    mapPlace = place;
    if (!sky.overview) {
      landscape(q('.wvworld'), mapPlace);
      if (row) focus = parts(row)[0];
      draw();
    }
  }
  if (!hit) note('낱말이나 문장을 쓰고 화살표를 눌러 봐');
  else if (hit.tree) note('나무 별의 단서를 찾았어. 화살표를 눌러 봐.');
  else if (hit.ambiguous) note('여러 뜻이 있어. 문장을 더 이어 봐.');
  else if (hit.row)
    note(
      wordRef(hit.row) +
        '  ·  ' +
        parts(hit.row)
          .map((s) => s.displayGloss)
          .join(' + '),
    );
}
field.onfocus = () => {
  if (examples.includes(field.value)) field.select();
};
field.oninput = handleInput;
field.onscroll = sync;
field.onkeydown = (e) => {
  if (e.key === 'Enter' && !e.isComposing && e.keyCode !== 229) {
    // A modal takes focus synchronously. Do not activate its close button
    // with the same Enter that submitted the sentence.
    e.preventDefault();
    if (!e.repeat) decoded();
  }
};
q('.send').onclick = decoded;
q('.shuffle').onclick = () => {
  const pool = progress.skyOpen ? examples : [...earned.rows].map((w) => w[3]);
  if (!pool.length) return;
  sample = (sample + 1) % pool.length;
  setLine(pool[sample]);
  handleInput();
};
q('.back').onclick = () => {
  const prev = trail.pop();
  if (prev) visit(prev, undefined, undefined, false);
};
q('.skip').onclick = () => show('week');
q('.overview').onclick = () => show('home', !sky.overview);
root.querySelectorAll<HTMLElement>('.navitem').forEach((b) => {
  if (b.dataset.place === 'read') {
    b.setAttribute('aria-label', '비춤 픽쳐북으로 이동');
    b.onclick = () => location.assign(school ? '/picbook/school/books/' : '/picbook/');
  } else b.onclick = () => show(b.dataset.place as Page);
});
root.querySelectorAll('button').forEach((b) => b.classList.add('cursor-interaction'));
setupColorGuide(root);
setupMotion(root);
setupSound(root);
setupFullscreen(root);
q('[data-place="week"] span').textContent = days.length + '일 탐험';
// A shared trial URL must never restore a child or overwrite the device's guest journal.
function trackJourney(day:number,slot:number,action:Action) {
  if (trial || !progress.recordable || document.hidden || !root.classList.contains('signed-in')) return false;
  const recorded=recordPoint(book.week,day,slot,action);
  const area=panel.querySelector<HTMLElement>('.encounter[data-study-slot]');
  if (recorded && area) area.dataset.seenAt=String(Date.now());
  return recorded;
}
root.addEventListener('lesson-visit', event => {
  if (trial || !progress.recordable) return;
  const area=panel.querySelector<HTMLElement>('.encounter[data-study-slot]:not(.found)');
  let traced=false;
  if (area) {
    const now=Date.now();
    if (!area.dataset.seenAt || now-Number(area.dataset.seenAt)>=pauseMs) {
      traced=trackJourney(Number(area.dataset.studyDay),Number(area.dataset.studySlot),area.dataset.journey as Action);
    }
  }
  const opened = event instanceof CustomEvent && event.detail === true && recordFriendEvent(book.week, 'lesson');
  const studied = markReplyDay(book.week,exercise);
  if (visitLesson(book.week)) save();
  else if (opened || studied || traced) persist?.(book);
});
root.addEventListener('app-visit', () => {
  if (trial || !progress.recordable) return;
  const returned = markReplyDay(book.week,appOpen);
  if (visitApp(book.week) || returned) persist?.(book);
});
const persist = trial ? undefined : setupFamily(root, switchBook, school, protectedGuest, syncPlanet);
window.addEventListener('bichum:parent-post',()=>{
  if(trial || !progress.recordable) return;
  const day=Number(panel.querySelector<HTMLElement>('.encounter')?.dataset.studyDay);
  if(page==='arrival' || panel.querySelector('.camp') || day>=101)
    deliverFromHome(book.week,day-1);
});
setLine(progress.skyOpen ? (focus === first ? examples[0] : exampleFor(focus)) : '');
sky.resize();
function openRequested(preview = false) {
  if (trial) return show('week', false, 0, false);
  const requested = new URLSearchParams(location.search);
  const dayNumber = Number(requested.get('day'));
  const chapterNumber = Number(requested.get('chapter') ?? requested.get('book'));
  // PicBook links to the old album. All other old studio links now launch the sky.
  const albumRequested = requested.has('album') && !preview;
  if (albumRequested) show('week');
  else if (requested.has('planet')) show('home');
  else if (requested.has('start')) show('week', false, progress.next);
  else if (requested.has('teen')) show('week', false, undefined, undefined, undefined, 'teen');
  else if (requested.has('culture'))
    show('week', false, undefined, undefined, undefined, 'culture');
  else if (requested.has('general') || requested.has('adult'))
    show('week', false, undefined, undefined, undefined, true);
  else if(requested.has('universe')&&requested.get('flight')==='1')startTrip();
  else if (requested.has('universe')) show('home', requested.get('universe') === 'all');
  else if (requested.has('dictionary')) {
    show('collection');
    collection('dictionary', requested.get('dictionary')?.slice(0, 32) || '수상');
  } else if (Number.isInteger(dayNumber) && days[dayNumber - 1]) show('week', false, dayNumber - 1);
  else if (Number.isInteger(chapterNumber) && chapters[chapterNumber - 1])
    show('week', false, undefined, undefined, {
      month: chapterNumber - 1,
      book: requested.has('book'),
    });
  else if (preview || requested.has('map')) show('week');
  else show('arrival');
  if (albumRequested) {
    const album=panel.querySelector<HTMLButtonElement>('.album-open');
    // The family selector publishes the new child's label after switching books.
    queueMicrotask(()=>{ if (album?.isConnected) album.click(); });
  }
  const study = requested.get('study');
  if (study === 'context' || study === 'browse' || study === 'lens') openSchool('', study === 'browse');
  if (requested.has('guide')) openColorGuide(root);
}
if (trial && !school && !protectedGuest) {
  // Show the statistics control before the first submission. No sample
  // page visit or session restoration is recorded as a learning event.
  void import('./picbook').then(api => api.observe(uid => {
    root.classList.toggle('guest-ready', !uid);
  })).catch(() => {});
}
if (!protectedGuest) openRequested();
else if (trial) {
  // A returning guest cannot use the sample link as an alternative entrance.
  // A signed-in visitor still gets a separate, unsaved two-question sample.
  q('.wvworld').inert = true;
  void import('./picbook')
    .then((api) => api.observe((uid) => {
      if (!uid) return location.replace('./?start=1');
      q('.wvworld').inert = false;
      openRequested();
    }))
    .catch(() => location.replace('./?start=1'));
}
window.addEventListener('pageshow', (e) => {
  if (e.persisted) location.reload();
});
window.addEventListener('storage', (e) => {
  if (
    e.key === 'malbit:week:1' &&
    !root.classList.contains('signed-in') &&
    guestNeedsLogin(guestBook().week) !== protectedGuest
  ) location.reload();
});
subscribeFeed(() => {
  // Keep the active question and keyboard composition intact.
  if (page === 'home') {
    paintInput(analyze(field.value));
    draw();
    updateNote();
  }
  if (page === 'collection') {
    if (refreshDictionary) refreshDictionary();
    else collection(shelf);
  }
  if (openSound) allMeanings(openSound);
  refreshInk(root);
  updateReader?.();
});
new ResizeObserver(() => {
  sky.resize();
  if (page === 'arrival') lake(q<HTMLCanvasElement>('.lake'));
  draw();
}).observe(q('.wvworld'));
