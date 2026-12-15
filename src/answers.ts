import type { Log } from './expedition';
import { btn, make } from './ui';
import './answers.css';

export function shuffled<T>(values: readonly T[]) {
  const result = [...values];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

// Choosing can be undone. Submitting commits exactly one attempt.
export function confirmAnswer(group: HTMLElement, parent = group.parentElement!) {
  const choices = Array.from(group.querySelectorAll('button'));
  const grade = choices.map((b) => b.onclick as () => void);
  let selected = -1;
  const submit = btn(
    parent,
    'answer-confirm',
    '선택한 답 확인',
    () => {
      if (selected < 0 || submit.disabled || !group.isConnected) return;
      submit.disabled = true;
      submit.remove();
      grade[selected]();
      for (const b of choices) b.disabled = true;
    },
    '답 확인',
  );
  submit.disabled = true;
  choices.forEach((b, i) => {
    b.setAttribute('aria-pressed', 'false');
    b.onclick = () => {
      if (!submit.isConnected || b.disabled) return;
      selected = i;
      choices.forEach((choice, j) => choice.setAttribute('aria-pressed', String(i === j)));
      submit.disabled = false;
    };
  });
}

export function markRetry(log: Log, key: string, failed: boolean) {
  const pending = new Set(log.retry);
  if (failed) pending.add(key);
  else pending.delete(key);
  if (pending.size) log.retry = [...pending];
  else delete log.retry;
}

export const sentenceGuide = (parent: HTMLElement) =>
  make(parent, 'p', 'sentence-guide', '그림 없이 문장만 보고 맞혀 보세요.');

// A wrong answer requires active recall AND a fresh attempt. No score here.
export function recall(parent: HTMLElement, word: string, meaning: string, again: () => void) {
  const card = make(parent, 'div', 'recall');
  const title = make(card, 'h2', '', '뜻을 읽고 낱말을 만들어 보세요');
  title.tabIndex = -1;
  title.focus({ preventScroll: true });
  make(card, 'p', 'recall-meaning', meaning.replaceAll(word, '□'.repeat(word.length)));
  const display = make(card, 'strong', 'recall-word');
  display.setAttribute('aria-live', 'polite');
  const tiles = make(card, 'div', 'recall-tiles');
  const message = make(card, 'p', 'recall-message', '글자를 순서대로 눌러 보세요.');
  message.setAttribute('role', 'status');
  const controls = make(card, 'div', 'recall-controls');
  const used: HTMLButtonElement[] = [];
  const undo = btn(
    controls,
    'chip',
    '한 글자 지우기',
    () => {
      const b = used.pop();
      if (b) b.disabled = false;
      update();
    },
    '한 글자 지우기',
  );
  const check = btn(
    controls,
    'answer-confirm',
    '낱말 확인',
    () => {
      if (!card.isConnected || check.disabled) return;
      if (value() === word) {
        check.disabled = true;
        again();
        return;
      }
      message.textContent = '뜻을 다시 읽고 글자의 순서를 확인해 보세요.';
      draw();
    },
    '낱말 확인',
  );
  function value() {
    return used.map((b) => b.textContent).join('');
  }
  function update() {
    display.textContent = value().padEnd(word.length, '□');
    undo.disabled = !used.length;
    check.disabled = used.length !== word.length;
    for (const b of tiles.querySelectorAll('button'))
      b.disabled = used.includes(b) || !check.disabled;
  }
  function draw() {
    used.length = 0;
    tiles.replaceChildren();
    const extra = shuffled(
      [...'수상해감장선명비성동천심'].filter((ch) => !word.includes(ch)),
    ).slice(0, 3);
    for (const ch of shuffled([...word, ...extra])) {
      const b = btn(
        tiles,
        'chip',
        ch,
        () => {
          if (b.disabled || !b.isConnected) return;
          used.push(b);
          update();
        },
        ch,
      );
    }
    update();
  }
  draw();
}
