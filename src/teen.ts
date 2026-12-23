import { confirmAnswer, markRetry, recall, shuffled } from './answers';
import { type Log } from './expedition';
import { approved, publishedHun } from './malbitFeed';
import { btn, make, liveInk } from './ui';
import { openSchool } from './school/open';
import { teenDays, teenChapters, teenDrill, teenStatus, teenSteps, type Concept } from './teenSchedule';
import './teen.css';

function display(parent: HTMLElement, term: Concept) {
  const block = make(parent, 'div', 'teen-definition');
  liveInk(block, () => {
    block.replaceChildren();
    const label = make(block, 'strong');
    const line = make(block, 'div', 'teen-hun');
    for (const [i, ch] of [...term.word].entries()) {
      const root = term.roots[i],
        entry = approved(ch, root);
      const glyph = make(label, 'span', '', ch);
      if (!entry) continue;
      glyph.style.color = entry.color;
      const token = make(line, 'span', '', publishedHun(ch, root, term.roots) + ' ');
      make(token, 'b', '', ch).style.color = entry.color;
    }
  });
  make(parent, 'p', 'teen-clue', term.meaning);
}

export function teenCourse(
  area: HTMLElement,
  log: Log,
  preview: boolean,
  save: () => void,
  back: () => void,
  adult: () => void,
) {
  const state = () => teenStatus(log);
  const pane = area.parentElement!;
  const link = (p: HTMLElement, text: string, action: () => void, cls = 'chip') =>
    btn(p, cls, text, action, text);
  function reset(label: string, action: () => void) {
    area.replaceChildren();
    pane.scrollTop = 0;
    const row = make(area, 'div', 'teen-top');
    link(row, label, action);
    make(
      row,
      'span',
      '',
      preview ? '미리보기 · 저장 안 함' : '청소년편  ' + state().completed + ' / 365일',
    );
  }
  function menu(chapter = teenDays[state().next]?.chapter ?? 11) {
    const status = state();
    reset('탐험 지도', back);
    make(area, 'h1', 'trip-title', status.finished ? '청소년편 완주' : '청소년편 365일');
    const bar = make(area, 'progress', 'teen-meter') as HTMLProgressElement;
    bar.max = 365;
    bar.value = status.completed;
    bar.setAttribute('aria-label', '청소년편 완료 일수');
    make(area, 'p', 'teen-note', '기본편  →  청소년편  →  성인편');
    if (status.finished) link(area, '성인편 시작 또는 이어가기', adult, 'launch');
    else
      link(
        area,
        status.next + 1 + '일 차 ' + (status.steps[status.next] ? '이어서 학습' : '시작하기'),
        () => start(status.next),
        'launch',
      );
    make(area, 'p', 'teen-note', '하루 한 개념 · 뜻 찾기, 글자 풀이, 뜻 복습, 낱말 만들기');
    const nav = make(area, 'div', 'teen-top');
    link(nav, '이전 장', () => menu(chapter - 1)).disabled = chapter === 0;
    const select = make(nav, 'select', 'teen-select') as HTMLSelectElement;
    select.setAttribute('aria-label', '청소년편 단원');
    teenChapters.forEach(({ title }, i) => select.append(new Option(i + 1 + '장  ' + title, String(i))));
    select.value = String(chapter);
    select.onchange = () => menu(Number(select.value));
    link(nav, '다음 장', () => menu(chapter + 1)).disabled = chapter === 11;
    const grid = make(area, 'div', 'teen-days');
    const group = teenChapters[chapter];
    for (let d = group.start; d < group.start + group.length; d++) {
      const done = status.steps[d] === teenSteps;
      const locked = !preview && d > status.completed;
      const label = d + 1 + '일 차';
      const sub = done ? teenDays[d].word : locked ? '잠김' : status.steps[d] ? '이어하기' : '시작';
      const b = btn(grid, 'teen-day', label + ' ' + sub, () => start(d));
      b.disabled = locked;
      b.classList.toggle('done', done);
      if (d === status.next) b.setAttribute('aria-current', 'step');
      make(b, 'small', '', label);
      make(b, 'b', '', sub);
    }
  }
  function start(day: number) {
    if (!teenDays[day] || (!preview && day > state().completed)) return;
    const today = teenDays[day];
    const replay = state().steps[day] === teenSteps;
    const recording = !preview && !replay;
    const leave = () => menu(today.chapter);
    function play(slot: number, recalled = false) {
      if (!area.isConnected) return;
      reset('365일 목록', leave);
      if (slot === teenSteps) {
        make(area, 'h1', 'trip-title', day + 1 + '일 차 ' + (replay ? '복습 완료' : '학습 완료'));
        display(area, today);
        if (day === 364 && (preview || state().finished)) link(area, '성인편으로', adult, 'launch');
        else if (day < 364) link(area, day + 2 + '일 차로', () => start(day + 1), 'launch');
        link(area, '비춤 사전에서 더 보기', () => openSchool(today.word, true));
        return;
      }
      const { target, other, age, mode } = teenDrill(day, slot);
      const retry = 'teen-' + day + '-' + slot;
      const title = day + 1 + '일 차 · ' + (slot + 1) + ' / 4  ·  ' + target.title;
      make(area, 'p', 'trip-caption', title);
      if (age) make(area, 'small', 'teen-note', age + '일 전 낱말 복습');
      if (recording && !recalled && log.retry?.includes(retry)) {
        recall(area, target.word, target.meaning, () => play(slot, true));
        return;
      }
      function grade(ok: boolean) {
        if (!area.isConnected) return;
        if (recording) {
          markRetry(log, retry, !ok);
          if (ok) {
            log.teenV1 ??= {};
            log.teenV1[today.key] = Math.max(slot + 1, log.teenV1[today.key] ?? 0);
          }
          save();
        }
        reset('365일 목록', leave);
        make(area, 'h2', 'trip-title', ok ? '정답입니다' : '뜻을 확인하고 다시 도전해 보세요');
        display(area, target);
        if (ok)
          link(
            area,
            slot === teenSteps - 1 ? '오늘 학습 마치기' : '다음 문제',
            () => play(slot + 1),
            'launch',
          );
        else
          link(
            area,
            '낱말 다시 만들기',
            () => {
              reset('365일 목록', leave);
              recall(area, target.word, target.meaning, () => play(slot, true));
            },
            'launch',
          );
      }
      if (mode === 'spell') {
        recall(area, target.word, target.meaning, () => grade(true));
        return;
      }
      const ask =
        mode === 'word'
          ? '설명에 맞는 교과 어휘는 무엇인가요?'
          : mode === 'meaning'
            ? '이 낱말의 뜻은 무엇인가요?'
            : '글자별 뜻을 순서대로 이은 풀이는 무엇인가요?';
      make(area, 'h2', 'teen-ask', ask);
      make(area, 'p', 'teen-clue', mode === 'word' ? target.meaning : target.word);
      const choices = make(area, 'div', 'teen-options');
      const label = (t: Concept) =>
        mode === 'word'
          ? t.word
          : mode === 'meaning'
            ? t.meaning
            : [...t.word].map((ch, i) => publishedHun(ch, t.roots[i]) ?? ch).join(' · ');
      const options = [target, ...other];
      // Withdrawals or identical short glosses must never create duplicate answers.
      const unique = new Set(options.map(label));
      if (unique.size !== options.length) {
        choices.remove();
        area.lastElementChild?.remove();
        area.lastElementChild?.remove();
        recall(area, target.word, target.meaning, () => grade(true));
        return;
      }
      for (const t of shuffled(options))
        link(choices, label(t), () => grade(t === target), 'teen-option');
      confirmAnswer(choices);
    }
    play(recording ? state().steps[day] : 0);
  }
  menu();
}
