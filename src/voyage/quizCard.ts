// 퀴즈 한 문제를 그리는 판. 차고의 연료 퀴즈와 글자별의 별빛 퀴즈가 함께 쓴다.
import { btn, colorWord, make } from '../ui';
import type { Ask, Term } from './quiz';
import { playSound } from './sounds';
import { read } from './voice';

export type Board = { stop(): void };
/** 문제를 그린다. 고르면 answered를 부르고, 풀이를 보여 준 뒤 next를 부른다. */
export function askBoard(box: HTMLElement, q: Ask, terms: Term[], on: { answered(right: boolean): string; next(): void }, more = '다음 문제'): Board {
  let timer = 0, done = false, over = false;
  const go = () => {
    if (over) return;
    over = true;
    window.clearTimeout(timer);
    on.next();
  };
  if (q.kind === 'word') make(box, 'p', 'vg-lead', '이 풀이에 맞는 낱말은?');
  const title = make(box, 'strong', 'vg-ask', q.title);
  if (q.focus) {
    title.textContent = '';
    const word = make(title, 'em', '');
    // 짚어 준 글자의 빛깔은 답의 실마리가 되므로 고를 때까지는 하얗게 둔다.
    [...q.focus.word].forEach((c, i) => make(word, 'span', i === q.focus!.at ? 'on' : '', c));
    title.append(q.title.replace(`‘${q.focus.word}’의 `, ''));
  }
  if (q.kind === 'listen') {
    btn(title, 'voy-button', '다시 듣기', () => read(q.sound!), '다시 듣기');
    read(q.sound!);
  }
  const grid = make(box, 'div', 'vg-choices');
  const reply = (chosen: string) => {
    if (done || over) return;
    done = true;
    const right = chosen === q.answer;
    grid.querySelectorAll<HTMLButtonElement>('.vg-choice').forEach((b) => {
      b.disabled = true;
      if (b.dataset.value === q.answer) b.classList.add('right');
      else if (b.dataset.value === chosen) b.classList.add('wrong');
    });
    playSound(right ? 'right' : 'wrong');
    if (right && q.sound && q.kind !== 'listen') read(q.sound);
    const gain = on.answered(right);
    const after = make(box, 'div', 'vg-after' + (right ? ' ok' : ''));
    after.setAttribute('role', 'status');
    make(after, 'b', '', (right ? '맞았어!' : '괜찮아, 이렇게 기억하자.') + (gain ? ' ' + gain : ''));
    const t = terms.find((o) => q.after.startsWith(o.word + ':') || q.after.includes('! ' + o.word + ':'));
    const line = make(after, 'p', '');
    if (t) {
      const [lead] = q.after.split(t.word + ':');
      if (lead) line.append(lead);
      colorWord(make(line, 'em', ''), t.word, t.ranks);
      line.append(' ' + t.meaning);
    } else line.textContent = q.after;
    // 틀린 문제는 스스로 넘길 때까지 답을 보여 준다.
    if (right) timer = window.setTimeout(go, 1500);
    else {
      const b = btn(after, 'voy-button main', more, go, more);
      b.scrollIntoView({ block: 'nearest' });
    }
  };
  for (const c of q.choices) btn(grid, 'vg-choice', c, () => reply(c), c).dataset.value = c;
  return {
    stop() {
      over = true;
      window.clearTimeout(timer);
    },
  };
}
