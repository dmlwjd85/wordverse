import './lessonDrawing.css';
import { btn, make } from '../ui';
import { learningDay } from '../expedition';
import { cutout } from './atlas';
import { keep } from './keep';
import { discovered, knows, labKeys, lessonDrawing, train, type Plan } from './plans';
import { namePlan, word, saved, progress, serial, rememberDrawing } from './drawings';

// 다른 날 같은 낱말을 복습하더라도 오늘의 발견 칸은 첫 수업에만 둔다.
export function lookForDrawing(day: number, missions: readonly { target: string }[]) {
  const key = missions.find((m) => lessonDrawing(m.target) && learningDay(m.target) === day)?.target;
  if (key) keep.open();
  return key;
}

function picture(parent: HTMLElement, p: Plan, size: number) {
  const art = make(parent, 'i', 'print-art');
  art.setAttribute('aria-hidden', 'true');
  if (p === train) art.classList.add('print-train');
  else art.style.cssText = cutout(p.art, size);
}

function unfold(parent: HTMLElement, p: Plan, learned: ReadonlySet<string>) {
  const page = make(parent, 'dialog', 'wv-found-sheet') as HTMLDialogElement;
  page.setAttribute('aria-label', p.title + ' 설계도');
  page.addEventListener('close', () => page.remove(), { once: true });
  page.addEventListener('keydown', (e) => e.stopPropagation());
  const head = make(page, 'div', 'print-head');
  make(head, 'strong', '', '✦  나의 우주  /  설계도 ' + serial(p));
  btn(head, 'print-x', '설계도 닫기', () => page.close(), '×');
  const sketch = make(page, 'div', 'print-preview');
  namePlan(make(sketch, 'h2'), p);
  picture(sketch, p, 116);
  const got = saved();
  const found = p.needs.filter((k) => knows(k, learned, got)).length;
  make(page, 'p', 'print-question', p.question);
  make(page, 'div', 'print-count', `필요한 낱말 별  ·  ${found} / ${p.needs.length}`);
  const badges = make(page, 'div', 'print-parts');
  for (const k of p.needs) {
    const seen = knows(k, learned, got);
    const badge = make(badges, 'div', seen ? 'known' : '');
    word(make(badge, 'b'), k);
    make(badge, 'small', '', seen ? '✓ 모았어' : labKeys.includes(k) ? '우주 실험실' : learningDay(k) + '일 차');
  }
  const where = make(page, 'div', 'print-where');
  if (p === train) make(where, 'strong', '', '열차를 조립하면 직접 탈 수 있어!');
  make(where, 'span', '', '나의 우주 → 설계도에 보관했어.');
  btn(page, 'print-return', '탐험 계속하기', () => page.close(), '탐험 계속하기  ›');
  page.showModal();
}

// 정답을 읽는 동안 다른 화면으로 보내지 않는다. 지나친 도면은 그날의 별 옆에 다시 놓는다.
export function showDrawing(parent: HTMLElement, key: string, learned: ReadonlySet<string>, recap = false) {
  const p = lessonDrawing(key);
  if (!p || !learned.has(key)) return;
  if (recap ? !discovered(p, saved(), progress()) : !rememberDrawing(p)) return;
  const ticket = btn(parent, 'wv-print' + (recap ? ' saved' : ''), p.title + ' 설계도 펼치기', () =>
    unfold(parent, p, learned),
  );
  ticket.setAttribute('aria-haspopup', 'dialog');
  const art = make(ticket, 'span', 'print-icon');
  picture(art, p, 46);
  const label = make(ticket, 'span', 'print-label');
  make(label, 'small', '', recap ? '✦  내 설계도' : '✦  설계도 발견!');
  namePlan(make(label, 'b'), p);
  make(ticket, 'span', 'print-link', '펼치기 ›');
}
