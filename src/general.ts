import {
  adultTerms,
  adultTotal,
  conceptKey,
  contrasts,
  groups,
  pairsPerUnit,
  readingByPair,
  unitsPerVolume,
  volumes,
  type Concept,
} from './generalTerms';
import type { Log } from './expedition';
import { btn, colorWord, make, liveInk } from './ui';
import { wordRanks } from './lexicon';
import { publishedHun } from './malbitFeed';
import './general.css';
import './adult.css';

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
type Session = ReturnType<typeof questionsFor>;
const units = groups.map((_, i) => questionsFor(i));

function colored(parent: HTMLElement, term: Concept) {
  const token = make(parent, 'strong');
  liveInk(token, () => {
    token.replaceChildren();
    colorWord(token, term.word, wordRanks(term.word, term.roots));
  });
}
function example(parent: HTMLElement, term: Concept, blank = false) {
  const [before, after] = term.sentence.split('[' + term.word + ']');
  parent.append(before);
  if (blank) make(parent, 'span', 'adult-blank', '빈칸');
  else colored(parent, term);
  parent.append(after);
}
export function generalCourse(
  area: HTMLElement,
  log: Log,
  preview: boolean,
  save: () => void,
  back: () => void,
  explore: (ch: string, root: string) => void,
) {
  const mastered = new Set(log.general);
  const isLearned = (q: Session[number]) => mastered.has(conceptKey(q.target));
  const first = units.findIndex((unit) => !unit.every(isLearned));
  let volume = first < 0 ? 0 : Math.floor(first / unitsPerVolume);
  const score = () => mastered.size + ' / ' + adultTotal;
  function reset(name: string, returnTo: () => void) {
    area.replaceChildren();
    area.parentElement!.scrollTop = 0;
    const nav = make(area, 'div', 'general-nav');
    btn(nav, 'chip', name, returnTo, '‹ ' + name);
    make(nav, 'span', 'lead', preview ? '미리보기 · 기록 안 함' : '말빛 성인편');
    make(nav, 'b', '', score());
  }
  function heading(label: string) {
    const title = make(area, 'h1', 'trip-title', label);
    title.tabIndex = -1;
    title.focus({ preventScroll: true });
  }
  function termCard(parent: HTMLElement, term: Concept) {
    const article = make(parent, 'article');
    const name = make(article, 'div');
    colored(name, term);
    make(name, 'span', 'adult-roots', ' ' + term.roots);
    make(article, 'p', '', term.meaning);
    example(make(article, 'small', 'adult-example'), term);
    const links = make(article, 'div', 'general-links');
    make(links, 'small', 'adult-hun', '사전 대표 훈');
    Array.from(term.word).forEach((ch, i) => {
      const root = term.roots[i];
      const b = btn(links, 'dict-chip', '', () => explore(ch, root));
      liveInk(b, () => {
        const label = publishedHun(ch, root) ?? root;
        b.textContent = label + ' ';
        colorWord(b, ch, wordRanks(ch, root));
        b.setAttribute('aria-label', label + ' ' + ch + '의 모든 뜻 보기');
      });
    });
  }
  function shelf() {
    reset('단원 목록', menu);
    heading('내 어휘장');
    const learned = [...mastered].reverse().map((key) => adultTerms.get(key)!);
    if (!learned.length) {
      make(area, 'p', 'subtext', '문제를 맞히면 이곳에 어휘와 예문이 모입니다.');
      btn(area, 'launch', '단원 선택하기', menu, '단원 선택하기');
      return;
    }
    const search = make(area, 'input', 'adult-search') as HTMLInputElement;
    search.type = 'search';
    search.placeholder = '낱말, 한자, 뜻으로 찾기';
    search.setAttribute('aria-label', '내 어휘장 검색');
    search.onkeydown = (e) => e.stopPropagation();
    const summary = make(area, 'small', 'adult-summary');
    summary.setAttribute('role', 'status');
    const grid = make(area, 'div', 'general-feedback');
    const more = btn(area, 'chip', '더 보기', () => fill(), '더 보기');
    let results: Concept[] = [];
    function fill() {
      const next = grid.childElementCount;
      results.slice(next, next + 8).forEach((t) => termCard(grid, t));
      more.hidden = grid.childElementCount >= results.length;
    }
    function filter() {
      const text = search.value.trim().normalize('NFC');
      results = learned.filter((t) => [t.word, t.roots, t.meaning].some((s) => s.includes(text)));
      summary.textContent = results.length
        ? '어휘 ' + results.length + '개'
        : '일치하는 어휘가 없습니다.';
      grid.replaceChildren();
      fill();
    }
    search.oninput = filter;
    filter();
  }
  function menu() {
    reset('탐험 지도', back);
    heading(mastered.size === adultTotal ? '성인편 완주' : '문맥으로 읽는 한자어');
    const tabs = make(area, 'div', 'adult-tabs');
    tabs.setAttribute('role', 'group');
    tabs.setAttribute('aria-label', '성인편 과정 선택');
    const subtitle = make(area, 'p', 'adult-description');
    const track = make(area, 'div', 'general-units');
    const buttons = volumes.map(({ name }, index) => {
      const button = btn(tabs, 'adult-tab', name, () => {
        volume = index;
        display();
      });
      const part = units.slice(index * unitsPerVolume, (index + 1) * unitsPerVolume).flat();
      make(button, 'span', '', name);
      make(button, 'small', '', part.filter(isLearned).length + ' / ' + part.length);
      return button;
    });
    function display() {
      buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(volume === i)));
      subtitle.textContent = volumes[volume].description;
      track.replaceChildren();
      const begin = volume * unitsPerVolume;
      for (let group = begin; group < begin + unitsPerVolume; group++) {
        const all = units[group];
        const remaining = all.filter((q) => !isLearned(q));
        const count = all.length - remaining.length;
        const label = groups[group];
        const unit = btn(track, 'general-unit', label, () =>
          start(group, remaining.length ? remaining : all),
        );
        const number = make(
          unit,
          'span',
          'general-number',
          remaining.length ? String(group + 1).padStart(2, '0') : '✓',
        );
        if (!remaining.length) number.classList.add('adult-done');
        const copy = make(unit, 'div');
        make(copy, 'strong', '', label);
        make(copy, 'small', '', count + ' / ' + all.length + '문제');
        const strip = make(copy, 'span', 'adult-strip');
        strip.setAttribute('aria-hidden', 'true');
        for (const q of all) make(strip, 'i', isLearned(q) ? 'lit' : '');
        const action = !remaining.length ? '복습' : count ? '이어서' : '시작';
        make(unit, 'b', '', action + ' ›');
        unit.setAttribute('aria-label', label + ' ' + count + ' / ' + all.length + ' ' + action);
      }
    }
    display();
    const open = btn(
      area,
      'chip adult-shelf',
      '내 어휘장',
      shelf,
      '✦ 내 어휘장　' + mastered.size + '개',
    );
    open.title = '맞힌 어휘와 예문 다시 보기';
  }
  function start(group: number, items: Session) {
    const missed: Session = [];
    function play(index: number) {
      reset('단원 목록', menu);
      if (index === items.length) {
        heading(groups[group] + (missed.length ? ' · 복습' : ' 완료'));
        make(
          area,
          'p',
          'subtext',
          '이번 학습에서 ' +
            items.length +
            '문제 중 ' +
            (items.length - missed.length) +
            '문제를 맞혔습니다.',
        );
        if (missed.length) {
          const label = '틀린 ' + missed.length + '문제 다시 풀기';
          btn(area, 'launch', label, () => start(group, missed), label);
        } else {
          if (mastered.size === adultTotal)
            make(area, 'strong', 'adult-finish', '성인편의 어휘를 모두 모았습니다.');
          btn(area, 'launch', '단원 목록으로', menu, '단원 목록으로');
          btn(area, 'chip', '내 어휘장', shelf, '내 어휘장');
        }
        return;
      }
      const { target, other, mode, alternative, guide } = items[index];
      make(area, 'p', 'trip-caption', groups[group] + '　' + (index + 1) + ' / ' + items.length);
      heading(
        mode === 'case'
          ? '사례에 맞는 개념은?'
          : mode === 'blank'
            ? '빈칸에 들어갈 말은?'
            : '문장에서 강조한 말의 뜻은?',
      );
      const passage = make(area, 'p', 'general-passage');
      if (target.caseText) passage.textContent = target.caseText;
      else example(passage, target, mode === 'blank');
      const choices = make(area, 'div', 'general-options');
      const options = Math.random() < 0.5 ? [target, other] : [other, target];
      if (alternative) options.splice(Math.floor(Math.random() * 3), 0, alternative);
      const answers = options.map((option, i) => {
        const label = mode === 'meaning' ? option.meaning : option.word;
        const b = btn(choices, 'general-option', label, () => grade(option));
        make(b, 'b', '', String(i + 1));
        if (mode === 'meaning') make(b, 'span', '', label);
        else colored(b, option);
        return b;
      });
      function grade(selected: Concept) {
        if (answers[0].disabled || !area.isConnected) return;
        const correct = selected === target;
        const fresh = correct && !mastered.has(conceptKey(target));
        answers.forEach((button, i) => {
          button.disabled = true;
          button.classList.add(options[i] === target ? 'right' : 'wrong');
          if (options[i] === selected) button.classList.add('chosen');
        });
        if (!correct) missed.push(items[index]);
        if (fresh) {
          mastered.add(conceptKey(target));
          if (!preview) {
            log.general = [...mastered];
            save();
          }
        }
        area.querySelector('.general-nav b')!.textContent = score();
        const feedback = make(area, 'div', 'general-feedback');
        const answer = mode === 'meaning' ? target.meaning : target.word;
        const result = make(
          feedback,
          'strong',
          '',
          correct ? '정답입니다' : '정답은 ‘' + answer + '’입니다',
        );
        result.setAttribute('role', 'status');
        if (fresh && !preview)
          make(feedback, 'small', 'adult-acquired', '✦ 어휘장에 추가됨　' + score());
        if (guide) make(feedback, 'p', 'adult-guide', guide);
        termCard(feedback, target);
        termCard(feedback, other);
        if (alternative && selected === alternative) termCard(feedback, alternative);
        const label = index + 1 === items.length ? '결과 보기' : '다음 문제';
        btn(area, 'launch', label, () => play(index + 1), label);
        result.tabIndex = -1;
        result.focus({ preventScroll: true });
        result.scrollIntoView({ block: 'start' });
      }
    }
    play(0);
  }
  menu();
}
