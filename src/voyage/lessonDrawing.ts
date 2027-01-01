import './lessonDrawing.css';
import { btn, make } from '../ui';
import { learningDay } from '../expedition';
import { pixelModel } from './pixelModel';
import { cutout } from './atlas';
import { keep } from './keep';
import { discovered, knows, labKeys, lessonDrawing, train, type Plan } from './plans';
import { namePlan, word, saved, progress, serial, rememberDrawing } from './drawings';

// 반복되는 단어는 도면에 지정된 날에만 새로 연결한다. 예를 들어 수중은 첫날과 마지막 날에 다른 도면이다.
export function lookForDrawing(day: number, missions: readonly { target: string }[]) {
  for (const m of missions) {
    const p = lessonDrawing(m.target, day);
    if (p && (p.kit || learningDay(m.target) === day)) {
      keep.open();
      return { key: m.target, plan: p };
    }
  }
}

function picture(parent: HTMLElement, p: Plan, size: number) {
  if (p.kit) {
    pixelModel(parent, p.id, size);
    return;
  }
  const art = make(parent, 'i', 'print-art');
  art.setAttribute('aria-hidden', 'true');
  if (p === train) art.classList.add('print-train');
  else art.style.cssText = cutout(p.art, size);
}

function unfold(parent: HTMLElement, p: Plan, learned: ReadonlySet<string>, gather?: (id:string)=>void) {
  const page = make(parent, 'dialog', 'wv-found-sheet') as HTMLDialogElement;
  page.setAttribute('aria-label', p.title + ' 설계도');
  page.addEventListener('close', () => page.remove(), { once: true });
  page.addEventListener('keydown', (e) => e.stopPropagation());
  const head = make(page, 'div', 'print-head');
  make(head, 'strong', '', '✦  비춤 우주  /  설계도 ' + serial(p));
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
  if (p.kit)
    make(where, 'strong', '', found === p.needs.length ? '이제 조립할 수 있어!' : '낱말 별을 모아 직접 만들어 보자!');
  make(where, 'span', '', '비춤 우주 → 설계도에 보관했어.');
  if (gather && !got.includes('card:'+p.id) && !(p===train && progress()===4))
    btn(page, 'print-return print-gather', '필요한 글자 담으러 출발', () => {
      page.close();
      gather(p.id);
    }, '필요한 글자 담으러 출발  ›');
  btn(page, 'print-return', '탐험 계속하기', () => page.close(), '탐험 계속하기  ›');
  page.showModal();
}

// 정답을 읽는 동안 다른 화면으로 보내지 않는다. 지나친 도면은 그날의 별 옆에 다시 놓는다.
export function showDrawing(
  parent: HTMLElement,
  drawing: { key: string; plan: Plan },
  learned: ReadonlySet<string>,
  recap = false,
  gather?: (id:string)=>void,
) {
  const { key, plan: p } = drawing;
  if (!p || !learned.has(key)) return;
  if (recap ? !discovered(p, saved(), progress()) : !rememberDrawing(p)) return;
  const ticket = btn(parent, 'wv-print' + (recap ? ' saved' : ''), p.title + ' 설계도 펼치기', () =>
    unfold(parent, p, learned, gather),
  );
  ticket.setAttribute('aria-haspopup', 'dialog');
  const art = make(ticket, 'span', 'print-icon');
  picture(art, p, 46);
  const label = make(ticket, 'span', 'print-label');
  make(label, 'small', '', recap ? '✦  내 설계도' : '✦  설계도 발견!');
  namePlan(make(label, 'b'), p);
  make(ticket, 'span', 'print-link', '펼치기 ›');
}
