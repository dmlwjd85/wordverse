import { activityNow, cancelStudy, studyFrame } from '../activity';
import { koreaDay } from '../studyVisits';
import { btn, make } from '../ui';
import { pagesOf } from './journal';
import { drawSky, height, landscape, width, type Planet } from './postcardArt';
import { hush, read } from './voice';
import './postcard.css';

export function postcard(root: HTMLElement, planets: Planet[], resume: () => void) {
  const pop = make(root, 'dialog', 'voy-post') as HTMLDialogElement;
  pop.setAttribute('aria-label', '여행 기념 엽서');
  const date = new Date(koreaDay() * 86400000).toISOString().slice(0, 10);
  const pages = pagesOf(planets);
  let page = pages.length - 1,
    frame = 0;
  const close = () => {
    if (!pop.isConnected) return;
    cancelStudy(frame);
    hush();
    pop.close();
    pop.remove();
    resume();
  };
  pop.oncancel = (e) => {
    e.preventDefault();
    close();
  };
  const head = make(pop, 'header');
  make(head, 'strong', '', '여행 기념 엽서');
  btn(head, '', '엽서 닫기', close, '닫기');
  const paper = make(pop, 'canvas', 'post-art') as HTMLCanvasElement;
  paper.width = width;
  paper.height = height;
  paper.setAttribute('role', 'img');
  const ctx = paper.getContext('2d')!;
  const nav = make(pop, 'div', 'post-nav');
  const back = btn(nav, '', '이전 엽서', () => show(page - 1), '◀');
  const counter = make(nav, 'span');
  const next = btn(nav, '', '다음 엽서', () => show(page + 1), '▶');
  if (pages.length === 1) {
    back.hidden = next.hidden = true;
  }
  const words = make(pop, 'div', 'post-route');
  const buttons = make(pop, 'div', 'post-tools');
  const replay = btn(buttons, '', '별자리 다시 보기', () => play(true), '다시 보기');
  const save = btn(
    buttons,
    '',
    '지금 엽서를 PNG로 저장',
    () => {
      const big = document.createElement('canvas');
      big.width = 3 * width;
      big.height = 3 * height;
      const out = big.getContext('2d')!;
      out.imageSmoothingEnabled = false;
      // Save a completed copy, even when tapped during the flight.
      const copy = document.createElement('canvas');
      copy.width = width;
      copy.height = height;
      drawSky(copy.getContext('2d')!, bg, pages[page], pages[page].length + 1);
      out.drawImage(copy, 0, 0, big.width, big.height);
      const link = document.createElement('a');
      link.href = big.toDataURL('image/png');
      link.download = '비춤우주-' + date + '-' + (page + 1) + '.png';
      pop.append(link);
      link.click();
      link.remove();
    },
    '엽서 저장',
  );
  save.classList.add('gold');
  let bg: HTMLCanvasElement;
  function play(animate: boolean) {
    cancelStudy(frame);
    const list = pages[page],
      start = activityNow(),
      end = list.length + 0.2;
    const step = Math.min(1050, 5100 / list.length);
    let last = -100,
      active = -1;
    function draw(now: number) {
      const tick = animate ? (now - start) / step : end;
      if (now - last >= 32 || tick >= end) {
        last = now;
        drawSky(ctx, bg, list, tick);
        const index = tick >= end ? -1 : Math.min(list.length - 1, Math.floor(tick));
        if (index !== active) {
          words.children[active]?.classList.remove('lit');
          words.children[index]?.classList.add('lit');
          active = index;
        }
      }
      if (tick < end) frame = studyFrame(draw);
      else replay.textContent = '다시 보기';
    }
    words.querySelector('.lit')?.classList.remove('lit');
    replay.textContent = animate ? '처음부터' : '다시 보기';
    draw(start);
  }
  function show(i: number) {
    if (!pages[i]) return;
    page = i;
    const list = pages[i],
      number = pages.length > 1 ? page + 1 + ' / ' + pages.length : '';
    back.disabled = page === 0;
    next.disabled = page === pages.length - 1;
    counter.textContent = (number ? '행성 ' : '오늘 만난 행성 ') + planets.length + '개' + (number ? ' · ' + number : '');
    words.replaceChildren();
    for (const planet of list) {
      const tag = btn(words, '', planet.spoken + ' 듣기', () => read(planet.spoken));
      make(tag, 'small', '', planet.gloss);
      make(tag, 'b', '', planet.char).style.color = planet.color;
    }
    paper.setAttribute('aria-label', date + ' · ' + list.map((s) => s.spoken).join(' → '));
    bg = landscape(date.replaceAll('-', '.'), number);
    play(!matchMedia('(prefers-reduced-motion: reduce)').matches);
  }
  pop.showModal();
  show(page);
  return close;
}
