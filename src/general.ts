import { confirmAnswer, markRetry, recall, sentenceGuide } from './answers';
import {
  adultTerms as coreTerms,
  adultTotal,
  conceptKey,
  adultCalendar as coreCalendar,
  adultMonths as coreMonths,
  adultChapters as coreChapters,
  groups,
  unitsPerVolume,
  volumes,
  type Concept,
} from './generalTerms';
import type { Log } from './expedition';
import { btn, colorWord, make, liveInk } from './ui';
import { wordRanks } from './lexicon';
import { publishedHun } from './malbitFeed';
import { cultureMonths, cultureCalendar, cultureChapters, cultureTerms } from './culture';
import './general.css';
import './adult.css';

export { questionsFor } from './adultSchedule';
import { units, practiceFor, monthOf, monthStarts, type Drill } from './adultSchedule';
import { adultStatus, countAnswers, fullDay } from './adultProgress';
import './adultYear.css';
type Session = (typeof units)[number];

function colored(parent: HTMLElement, term: Pick<Concept, 'word' | 'roots'>) {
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
  free: boolean,
  culture = false,
) {
  const adultMonths = culture ? cultureMonths : coreMonths;
  const adultCalendar = culture ? cultureCalendar : coreCalendar;
  const adultTerms = culture ? cultureTerms : coreTerms;
  const adultChapters = culture ? cultureChapters : coreChapters;
  const title = culture ? '성인 교양편' : '성인편';
  const mastered = new Set(
    culture ? [...adultTerms.keys()].filter((k) => (log.cultureV1?.[k] ?? 0) & 1) : log.general,
  );
  const isLearned = (q: Session[number]) => mastered.has(conceptKey(q.target));
  const first = units.findIndex((unit) => !unit.every(isLearned));
  let volume = first < 0 ? 0 : Math.floor(first / unitsPerVolume);
  const score = () => '어휘 ' + mastered.size + '개';
  function reset(name: string, returnTo: () => void) {
    area.replaceChildren();
    area.parentElement!.scrollTop = 0;
    const nav = make(area, 'div', 'general-nav');
    btn(nav, 'chip', name, returnTo, '‹ ' + name);
    make(nav, 'span', 'lead', preview ? '미리보기 · 기록 안 함' : '비춤 어휘 ' + title);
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
        const label = publishedHun(ch, root, term.roots) ?? root;
        b.textContent = label + ' ';
        colorWord(b, ch, wordRanks(ch, root));
        b.setAttribute('aria-label', label + ' ' + ch + '의 모든 뜻 보기');
      });
    });
  }
  function shelf() {
    reset('365일 목록', menu);
    heading('내 어휘장');
    const learned = [...mastered].reverse().map((key) => adultTerms.get(key)!);
    if (!learned.length) {
      make(area, 'p', 'subtext', '문제를 맞히면 이곳에 어휘와 예문이 모입니다.');
      btn(area, 'launch', '365일 목록', menu, '365일 목록');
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
  // One answer per slot survives a reload, including when a user pauses
  // before retrying a missed item. Preview is an independent in-memory copy.
  const progressLog = preview
    ? { ...log, adultV1: { ...log.adultV1 }, cultureV1: { ...log.cultureV1 } }
    : log;
  const status = () => adultStatus({ ...progressLog, general: [...mastered] }, culture);
  let month = monthOf(status().finished ? adultTotal - 1 : status().next);
  function menu() {
    reset('탐험 지도', back);
    const state = status();
    const current = state.finished ? adultTotal - 1 : state.next;
    const other = culture ? '성인편 365일' : '성인 교양편 365일';
    const toggle = btn(area, 'chip year-toggle', other + ' 열기', () =>
      generalCourse(area, progressLog, preview, save, back, explore, free, !culture),
    );
    make(toggle, 'b', '', other + '  ›');
    make(toggle, 'small', '', culture ? '어휘 구별 · 실무 · 독해' : '시사 · 경제 · 문화 · 세계사');
    const header = make(area, 'div', 'year-hero');
    const orbit = make(header, 'div', 'year-orbit');
    orbit.style.setProperty('--arc', (360 * state.completed) / adultTotal + 'deg');
    make(orbit, 'b', '', String(state.completed));
    make(orbit, 'small', '', '/ 365일');
    const intro = make(header, 'div', 'year-intro');
    make(intro, 'small', '', state.finished ? '365일 모두 완료' : '하루 6문제 · 12개 장');
    make(intro, 'h1', '', title + (state.finished ? ' 완주' : ' 365일'));
    const action = state.finished
      ? '마지막 날 복습'
      : current + 1 + '일 차 ' + (state.masks[current] ? '이어서 풀기' : '시작하기');
    btn(intro, 'launch year-next', action, () => daily(current), action + ' ›');
    const panel = make(area, 'div', 'year-map');
    const bar = make(panel, 'div', 'year-nav');
    const prev = btn(bar, 'chip', '이전 장', () => change(month - 1), '‹');
    const select = make(bar, 'select', 'year-select') as HTMLSelectElement;
    select.setAttribute('aria-label', '성인편 학습 장');
    adultChapters.forEach((name, i) => {
      const option = make(select, 'option', '', i + 1 + '장 · ' + name) as HTMLOptionElement;
      option.value = String(i);
    });
    select.onchange = () => change(Number(select.value));
    const next = btn(bar, 'chip', '다음 장', () => change(month + 1), '›');
    const label = make(panel, 'small', 'year-label');
    label.setAttribute('aria-live', 'polite');
    const grid = make(panel, 'div', 'year-grid');
    const info = make(panel, 'p', 'year-info');
    function change(index: number) {
      month = index;
      select.value = String(index);
      prev.disabled = index === 0;
      next.disabled = index === adultMonths.length - 1;
      const start = monthStarts[index];
      const length = adultMonths[index].length;
      const n = state.masks.slice(start, start + length).filter((m) => m === fullDay).length;
      label.textContent =
        start + 1 + '일 ~ ' + (start + length) + '일　·　' + n + ' / ' + length + '일 완료';
      grid.replaceChildren();
      adultMonths[index].forEach((term, offset) => {
        const day = start + offset,
          mask = state.masks[day];
        const active = day === state.next;
        const done = mask === fullDay;
        const locked = !free && !state.finished && day > state.next;
        const text = done
          ? '완료 · ' + term.word + ' 복습'
          : locked
            ? '잠김'
            : countAnswers(mask) + ' / 6문제 완료';
        const cell = btn(
          grid,
          'year-day',
          day + 1 + '일 차 ' + (culture && !locked ? term.word + ' · ' : '') + text,
          () => daily(day),
          String(day + 1),
        );
        cell.disabled = locked;
        cell.title = (culture && !locked ? term.word + ' · ' : '') + text;
        if (done) cell.classList.add('done');
        if (active) cell.setAttribute('aria-current', 'step');
        if (mask && !done && !locked) {
          const bar = make(cell, 'i');
          bar.style.width = (countAnswers(mask) / 6) * 78 + '%';
        }
      });
      info.textContent = state.finished
        ? '날짜를 눌러 다시 풀 수 있습니다.'
        : free
          ? '날짜를 선택해 학습할 수 있습니다.'
          : '여섯 문제를 맞히면 다음 날이 열립니다.';
    }
    change(month);
    const actions = make(area, 'div', 'year-tools');
    btn(actions, 'chip adult-shelf', '내 어휘장', shelf, '✦ 내 어휘장 ' + mastered.size + '개');
    if (!culture) btn(actions, 'chip', '주제별 연습', topics, '주제별 연습');
    if (
      !culture &&
      state.masks[current] === 1 &&
      !state.finished &&
      !progressLog.adultV1?.[conceptKey(adultCalendar[current])]
    )
      make(area, 'small', 'year-help', '이미 맞힌 핵심 어휘 문제는 정답으로 인정됩니다.');
    const h = intro.querySelector('h1')!;
    h.tabIndex = -1;
    h.focus({ preventScroll: true });
  }
  function daily(day: number) {
    const state = status();
    if (!adultCalendar[day] || (!free && !state.finished && day > state.next)) return menu();
    month = monthOf(day);
    const term = adultCalendar[day],
      key = conceptKey(term);
    const mask = state.masks[day];
    const replay = mask === fullDay;
    const all = practiceFor(day, adultMonths);
    const pending = all.filter((q) => replay || !(mask & (1 << q.slot)));
    function round(queue: Drill[]) {
      function play(index: number, recalled = false) {
        reset('365일 목록', menu);
        const q = queue[index];
        if (!q) {
          const now = status();
          const ended = now.finished && !replay;
          make(area, 'div', 'year-medal', ended ? '✦' : '✓');
          heading(
            ended ? title + ' 365일 완주' : day + 1 + '일 차 ' + (replay ? '복습 완료' : '완료'),
          );
          make(
            area,
            'p',
            'adult-description',
            now.completed + ' / 365일 완료　·　어휘 ' + mastered.size + '개',
          );
          const card = make(area, 'div', 'general-feedback');
          termCard(card, term);
          if (!now.finished) {
            const next = now.next;
            const label = next + 1 + '일 차로';
            btn(area, 'launch', label, () => daily(next), label + ' ›');
          }
          btn(area, 'chip', '365일 목록으로', menu, '365일 목록으로');
          btn(area, 'chip', '내 어휘장', shelf, '내 어휘장');
          return;
        }
        const topic =
          q.slot === 0
            ? '핵심 어휘'
            : q.slot === 1
              ? '한자음 탐색'
              : q.source < 0
                ? '기본편 복습'
                : q.source + 1 + '일 차 복습';
        make(
          area,
          'p',
          'trip-caption',
          day + 1 + '일 차　·　' + topic + '　' + (index + 1) + ' / ' + queue.length,
        );
        const strip = make(area, 'div', 'year-slots');
        const now = status().masks[day];
        for (const item of all)
          make(strip, 'i', item === q ? 'current' : now & (1 << item.slot) ? 'lit' : '');
        const attempt = (culture ? 'culture-' : 'adult-') + day + '-' + q.slot;
        if (!recalled && progressLog.retry?.includes(attempt)) {
          const term = q.answer.term ?? q.target;
          return recall(area, term.word, term.meaning, () => play(index, true));
        }
        if (['blank', 'meaning', 'case'].includes(q.kind)) sentenceGuide(area);
        heading(q.ask);
        const passage = make(area, 'p', 'general-passage');
        if (q.prompt) passage.textContent = q.prompt;
        else example(passage, q.target, q.kind === 'blank');
        const list = make(area, 'div', 'general-options');
        const shuffled = q.options.slice();
        for (let n = shuffled.length - 1; n > 0; n--) {
          const pick = Math.floor(Math.random() * (n + 1));
          [shuffled[n], shuffled[pick]] = [shuffled[pick], shuffled[n]];
        }
        const buttons = shuffled.map((choice, i) => {
          const b = btn(list, 'general-option', choice.label, () => {
            if (b.disabled || !area.isConnected) return;
            const correct = choice === q.answer;
            buttons.forEach((el, j) => {
              el.disabled = true;
              el.classList.add(shuffled[j] === q.answer ? 'right' : 'wrong');
              if (el === b) el.classList.add('chosen');
            });
            const fresh = correct && q.slot === 0 && !mastered.has(key);
            markRetry(progressLog, attempt, !correct);
            if (correct && !replay) {
              if (fresh) {
                mastered.add(key);
                if (!culture) progressLog.general = [...mastered];
              }
              const marks = culture ? (progressLog.cultureV1 ??= {}) : (progressLog.adultV1 ??= {});
              marks[key] = (marks[key] ?? 0) | (1 << q.slot);
            }
            if (!preview) save();
            area.querySelector('.general-nav b')!.textContent = score();
            const feedback = make(area, 'div', 'general-feedback');
            const result = make(
              feedback,
              'strong',
              '',
              correct ? '정답입니다' : '정답은 ' + (shuffled.indexOf(q.answer) + 1) + '번입니다',
            );
            result.setAttribute('role', 'status');
            if (fresh && !preview)
              make(
                feedback,
                'small',
                'adult-acquired',
                '✦ 어휘장에 추가됨　' + mastered.size + ' / ' + adultTotal,
              );
            if (q.guide) make(feedback, 'p', 'adult-guide', q.guide);
            termCard(feedback, q.target);
            if (!correct && q.kind === 'link' && choice.term)
              make(
                feedback,
                'p',
                'adult-description',
                choice.term.word + ' (' + choice.term.roots + ') · ' + choice.term.meaning,
              );
            const label = !correct
              ? '낱말 만들고 다시 풀기'
              : index + 1 === queue.length
                ? '결과 보기'
                : '다음 문제';
            btn(area, 'launch', label, () => play(correct ? index + 1 : index), label);
            result.tabIndex = -1;
            result.focus({ preventScroll: true });
            result.scrollIntoView({ block: 'start' });
          });
          make(b, 'b', '', String(i + 1));
          const span = make(b, 'span');
          if (choice.sentence) example(span, choice.sentence);
          else if (choice.term) {
            colored(span, choice.term);
            if (q.kind === 'link') make(span, 'small', 'link-definition', choice.term.meaning);
          } else span.textContent = choice.label;
          return b;
        });
        confirmAnswer(list);
      }
      play(0);
    }
    round(pending);
  }
  function topics() {
    reset('365일 목록', menu);
    heading('주제별 연습');
    make(area, 'small', 'year-help', '기존 144문제 · 정답은 365일 과정에도 반영됩니다.');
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
    function play(index: number, recalled = false) {
      reset('단원 목록', topics);
      if (index === items.length) {
        heading(groups[group] + ' 완료');
        make(area, 'p', 'subtext', items.length + '문제를 모두 맞혔습니다.');
        if (mastered.size === adultTotal)
          make(area, 'strong', 'adult-finish', '성인편의 어휘를 모두 모았습니다.');
        btn(area, 'launch', '단원 목록으로', topics, '단원 목록으로');
        btn(area, 'chip', '내 어휘장', shelf, '내 어휘장');
        return;
      }
      const { target, other, mode, alternative, guide } = items[index];
      const attempt =
        'adult-' + adultCalendar.findIndex((t) => conceptKey(t) === conceptKey(target)) + '-0';
      if (!recalled && progressLog.retry?.includes(attempt))
        return recall(area, target.word, target.meaning, () => play(index, true));
      sentenceGuide(area);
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
      confirmAnswer(choices);
      function grade(selected: Concept) {
        if (answers[0].disabled || !area.isConnected) return;
        const correct = selected === target;
        const fresh = correct && !mastered.has(conceptKey(target));
        answers.forEach((button, i) => {
          button.disabled = true;
          button.classList.add(options[i] === target ? 'right' : 'wrong');
          if (options[i] === selected) button.classList.add('chosen');
        });
        markRetry(progressLog, attempt, !correct);
        if (fresh) {
          mastered.add(conceptKey(target));
          progressLog.general = [...mastered];
        }
        if (!preview) save();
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
          make(
            feedback,
            'small',
            'adult-acquired',
            '✦ 어휘장에 추가됨　' + mastered.size + ' / ' + adultTotal,
          );
        if (guide) make(feedback, 'p', 'adult-guide', guide);
        termCard(feedback, target);
        termCard(feedback, other);
        if (alternative && selected === alternative) termCard(feedback, alternative);
        const label = !correct
          ? '낱말 만들고 다시 풀기'
          : index + 1 === items.length
            ? '결과 보기'
            : '다음 문제';
        btn(area, 'launch', label, () => play(correct ? index + 1 : index), label);
        result.tabIndex = -1;
        result.focus({ preventScroll: true });
        result.scrollIntoView({ block: 'start' });
      }
    }
    play(0);
  }
  menu();
}
