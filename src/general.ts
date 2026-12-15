import { conceptKey, contrasts, groups, type Concept } from './generalTerms';
import type { Log } from './expedition';
import { btn, colorWord, make, liveInk } from './ui';
import { wordRanks } from './lexicon';
import { publishedHun } from './malbitFeed';
import './general.css';

export function questionsFor(group: number) {
  const size = contrasts.length / groups.length;
  const pairs = contrasts.slice(group * size, (group + 1) * size);
  // Separate the paired contexts so the second one tests recall.
  return [0, 1].flatMap((pass) =>
    pairs.map((pair, i) => {
      const side = (pass + i) % 2;
      return { target: pair[side], other: pair[1 - side] };
    }),
  );
}

function colored(parent: HTMLElement, term: Concept) {
  const token = make(parent, 'strong');
  liveInk(token, () => {
    token.replaceChildren();
    colorWord(token, term.word, wordRanks(term.word, term.roots));
  });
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
  const total = contrasts.length * 2;
  function reset(name: string, returnTo: () => void) {
    area.replaceChildren();
    area.parentElement!.scrollTop = 0;
    const nav = make(area, 'div', 'general-nav');
    btn(nav, 'chip', name, returnTo, '‹ ' + name);
    make(nav, 'span', 'lead', preview ? '미리보기 · 기록 안 함' : '일반인 단계');
    make(nav, 'b', '', mastered.size + ' / ' + total);
  }
  function heading(label: string) {
    const title = make(area, 'h1', 'trip-title', label);
    title.tabIndex = -1;
    title.focus({ preventScroll: true });
  }
  function menu() {
    reset('탐험 지도', back);
    heading(mastered.size === total ? '일반인 단계 완주' : '문맥으로 읽는 한자어');
    make(
      area,
      'p',
      'subtext',
      '한 쌍의 낱말을 두 가지 문맥에서 비교합니다. 틀린 문제는 각 단원 끝에서 다시 풀 수 있습니다.',
    );
    const track = make(area, 'div', 'general-units');
    groups.forEach((label, group) => {
      const all = questionsFor(group);
      const remaining = all.filter(({ target }) => !mastered.has(conceptKey(target)));
      const session = remaining.length ? remaining : all;
      const unit = btn(track, 'general-unit', label, () => start(group, session));
      make(unit, 'span', 'general-number', '0' + (group + 1));
      const copy = make(unit, 'div');
      make(copy, 'strong', '', label);
      make(copy, 'small', '', all.length - remaining.length + ' / ' + all.length + '문제');
      const progress = make(copy, 'progress') as HTMLProgressElement;
      progress.max = all.length;
      progress.value = all.length - remaining.length;
      progress.setAttribute('aria-label', label + ' 진도');
      make(
        unit,
        'b',
        '',
        !remaining.length ? '복습' : remaining.length < all.length ? '이어서' : '시작',
      );
    });
  }
  function start(group: number, items: ReturnType<typeof questionsFor>) {
    const missed: typeof items = [];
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
        } else btn(area, 'launch', '단원 목록으로', menu, '단원 목록으로');
        return;
      }
      const { target, other } = items[index];
      make(area, 'p', 'trip-caption', groups[group] + '　' + (index + 1) + ' / ' + items.length);
      heading('문장에서 강조한 말의 뜻은?');
      const passage = make(area, 'p', 'general-passage');
      const [before, after] = target.sentence.split('[' + target.word + ']');
      passage.append(before);
      colored(passage, target);
      passage.append(after);
      const choices = make(area, 'div', 'general-options');
      const options = Math.random() < 0.5 ? [target, other] : [other, target];
      const answers = options.map((option, i) => {
        const b = btn(choices, 'general-option', option.meaning, () => grade(option));
        make(b, 'b', '', String(i + 1));
        make(b, 'span', '', option.meaning);
        return b;
      });
      function grade(selected: Concept) {
        if (answers[0].disabled) return;
        const correct = selected === target;
        answers.forEach((button, i) => {
          button.disabled = true;
          button.classList.add(options[i] === target ? 'right' : 'wrong');
        });
        if (!correct) missed.push(items[index]);
        else if (!mastered.has(conceptKey(target))) {
          mastered.add(conceptKey(target));
          if (!preview) {
            log.general = [...mastered];
            save();
          }
        }
        area.querySelector('.general-nav b')!.textContent = mastered.size + ' / ' + total;
        const feedback = make(area, 'div', 'general-feedback');
        const result = make(
          feedback,
          'strong',
          '',
          correct ? '정답입니다' : '두 뜻을 비교해 보세요',
        );
        result.setAttribute('role', 'status');
        for (const term of [target, other]) {
          const article = make(feedback, 'article');
          const name = make(article, 'div');
          colored(name, term);
          make(name, 'span', '', ' ' + term.roots);
          make(article, 'p', '', term.meaning);
          if (term === other) make(article, 'small', '', term.sentence.replace(/[\[\]]/g, ''));
          const links = make(article, 'div', 'general-links');
          Array.from(term.word).forEach((ch, i) => {
            const root = term.roots[i];
            const label = (publishedHun(ch, root) ?? root) + ' ' + ch;
            const button = btn(links, 'dict-chip', label + '의 모든 뜻 보기', () =>
              explore(ch, root),
            );
            button.append(label.slice(0, -1));
            colorWord(button, ch, wordRanks(ch, root));
          });
        }
        const label = index + 1 === items.length ? '결과 보기' : '다음 문제';
        btn(area, 'launch', label, () => play(index + 1), label);
        result.tabIndex = -1;
        result.focus({ preventScroll: true });
        feedback.scrollIntoView({ block: 'nearest' });
      }
    }
    play(0);
  }
  menu();
}
