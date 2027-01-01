import './course.css';
import { activityNow, cancelStudy, studyFrame } from '../activity';
import { btn, make } from '../ui';
import { meaningsFor } from '../lexicon';
import { entriesFor } from '../allMeanings';
import { spaceCloud } from '../spaceCloud';
import { frames, cutout } from './atlas';
import { keep } from './keep';
import { plans, assembled } from './plans';
import { saved, progress } from './drawings';
import { pixelModel } from './pixelModel';
import { playSound } from './sounds';
import { CourseArt } from './courseArt';
import {
  backdrops,
  connection,
  capacity,
  clean,
  landscape,
  location,
  readCourses,
  script,
  type Place,
  type Course,
  type Backdrop,
} from './course';
import type { Voyage } from './voyage';

function catalog(sea: Voyage) {
  const bag = saved(),
    stage = progress(),
    list: Place[] = [];
  for (const p of plans)
    if (assembled(p, bag, stage))
      list.push({
        key: 'item:' + p.id,
        name: p.title,
        art: p.art,
        color: '#ffe58f',
        land: location(p.id, p.title),
        model: p.kit ? p.id : undefined,
      });
  for (const { char, meanings } of sea.ports()) {
    if (!meanings.length) continue;
    const learned = meaningsFor(char),
      dictionary = entriesFor(char);
    for (const m of meanings) {
      const root = m.root || m.id,
        related = learned.filter((s) => s.root === root);
      const heading = dictionary.find((e) => e.root === root)?.hun;
      // A single dictionary entry can cover several separate classroom stops.
      const senses = related.length < 2 || m.id === char + root ? related : related.filter((s) => s.id === m.id);
      const extra = related.findIndex((s) => s.id === m.id) > 0 ? '/' + m.id : '';
      const aliases = [m.gloss, heading, ...senses.flatMap((s) => [s.gloss, s.displayGloss])];
      list.push({
        key: 'star:' + char + root + extra,
        search: aliases
          .filter(Boolean)
          .map((text) => text + char)
          .join('|')
          .replace(/\s/g, ''),
        name: m.gloss + ' ' + char,
        land: landscape(m.theme, m.gloss),
        color: m.color,
        char,
        art: m.ride.art,
      });
    }
  }
  return list;
}
function icon(node: HTMLElement, p: Place) {
  if (p.char) {
    const ink = make(node, 'b', '', p.char);
    ink.style.color = p.color;
  } else if (p.model) pixelModel(node, p.model, 50);
  else if (frames[p.art]) make(node, 'i', '').style.cssText = cutout(p.art, 38);
}
const action = (el: HTMLElement, title: string, fn: () => void, cls = '', label = title) =>
  btn(el, cls, label, fn, title);
const slots = () => readCourses(keep.json('courses'));

export function openCourses(sea: Voyage, ship: HTMLCanvasElement, after: () => void) {
  const owner = spaceCloud()?.id;
  const places = catalog(sea),
    lookup = new Map(places.map((p) => [p.key, p]));
  const dialog = make(sea.root, 'dialog', 'cr') as HTMLDialogElement;
  dialog.setAttribute('aria-label', '내 코스');
  const head = make(dialog, 'div', 'cr-head');
  const title = make(head, 'strong', '', '내 코스');
  const status = make(head, 'span', 'cr-status');
  const close = action(head, '닫기', leave);
  const body = make(dialog, 'div', 'cr-body');
  const field = make(body, 'div', 'cr-field');
  const panel = make(body, 'div', 'cr-panel');
  const menu = make(panel, 'div', 'cr-menu');
  const content = make(panel, 'div', 'cr-content');
  const foot = make(panel, 'div', 'cr-foot');
  const models = places
    .filter((p) => p.model)
    .slice(0, 8)
    .map((p) => pixelModel(document.createElement('div'), p.model!, 96));
  const art = new CourseArt(field, sea, ship, models);
  const quiet = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const example = places.find((p) => p.name === '물 수') ??
    places[0] ?? { key: 'preview', name: '비춤 우주', art: 'u_ring', color: '#e7f2ff', land: 'star' as const };
  let slot = 0,
    course: Course = { title: '', stops: [] },
    current = 0,
    frame = 0,
    last = 0,
    clock = 0,
    playing = false,
    paused = false,
    done = false,
    warp = 0,
    destination = 0,
    elapsed = 0;
  let active: Place = example,
    land: Backdrop = active.land;
  let progressBar: HTMLElement | undefined, caption: HTMLElement | undefined;
  const point = () => course.stops[current];
  const place = () => lookup.get(point()?.key);
  const previous = () => course.stops[current - 1]?.key;
  const automatic = () => connection(previous(), active)?.[0] ?? active.land;
  const select = () => {
    active = place() ?? example;
    land = point()?.land ?? automatic();
    clock = 0;
  };
  const line = () => point()?.line || script(active, land, current, course.stops.length, previous());
  function save() {
    if (owner !== spaceCloud()?.id) return leave();
    const all = slots();
    all[slot] = course.stops.length ? course : null;
    keep.set('courses', JSON.stringify(readCourses(all)), true);
    status.textContent = owner ? '아이별 자동 저장' : '이 기기에 저장';
  }
  function leave() {
    cancelStudy(frame);
    if (!dialog.isConnected) return;
    dialog.close();
    dialog.remove();
    after();
  }
  function reset() {
    panel.inert = false;
    panel.style.opacity = '';
    playing = paused = done = false;
    warp = elapsed = clock = 0;
    dialog.classList.remove('cr-show', 'cr-done');
    menu.replaceChildren();
    content.replaceChildren();
    foot.replaceChildren();
    content.scrollTop = 0;
    panel.scrollTop = 0;
    close.textContent = '닫기';
    close.setAttribute('aria-label', '닫기');
    close.onclick = leave;
    status.textContent = owner ? '아이별 자동 저장' : '이 기기에 저장';
    title.textContent = '내 코스';
    progressBar = caption = undefined;
    field.removeAttribute('aria-label');
  }
  function load(i: number) {
    slot = i;
    course = slots()[slot] ?? { title: ['별빛 원정대', '구름 너머로', '빛나는 귀갓길'][i], stops: [] };
    current = 0;
    edit();
  }
  function edit() {
    reset();
    select();
    const tabs = make(menu, 'div', 'cr-row cr-tabs');
    for (let i = 0; i < 3; i++) {
      const b = action(tabs, `${i + 1}편`, () => load(i), '', `${i + 1}편 ${slots()[i]?.title ?? '새 코스'}`);
      b.setAttribute('aria-pressed', String(i === slot));
      if (slots()[i]) b.dataset.filled = '1';
    }
    const name = make(menu, 'input', 'cr-title') as HTMLInputElement;
    name.setAttribute('aria-label', '코스 이름');
    name.placeholder = '코스 이름을 지어 줘';
    name.maxLength = 20;
    name.value = course.title;
    name.oninput = () => {
      course.title = clean(name.value, 20);
      if (course.stops.length) save();
    };
    const count = course.stops.length;
    const route = make(menu, 'div', 'cr-route');
    course.stops.forEach((s, i) => {
      const p = lookup.get(s.key);
      const b = action(
        route,
        '',
        () => {
          current = i;
          edit();
        },
        'cr-stop',
        `${i + 1}장 ${p?.name ?? '잠긴 정거장'}`,
      );
      b.setAttribute('aria-pressed', String(current === i));
      make(b, 'small', '', String(i + 1));
      if (p) icon(b, p);
      make(b, 'span', '', p?.name ?? '잠김');
      if (i === current)
        queueMicrotask(() => {
          route.scrollLeft = b.offsetLeft - route.offsetLeft - (route.clientWidth - b.offsetWidth) / 2;
        });
    });
    if (count < capacity) action(route, '＋', picker, 'cr-add', '정거장 추가');
    if (!count) {
      make(route, 'p', '', '먼저 글자별이나 물건을 골라 봐.');
      make(content, 'strong', '', '어떤 이야기를 타고 갈까?');
      make(content, 'p', '', '정거장을 이어서 차원문을 열어 봐. 각 장면에 네 이야기를 쓸 수 있어.');
      if (places.length)
        action(
          content,
          '추천 코스로 시작',
          () => {
            const pool = [...places.filter((p) => !p.char), ...places.filter((p) => p.char)];
            const picks = [example];
            for (const p of pool) if (picks.length < 4 && !picks.some((x) => x.land === p.land)) picks.push(p);
            for (const p of pool) if (picks.length < 3 && !picks.includes(p)) picks.push(p);
            course.stops = picks.map((p) => ({ key: p.key, line: '' }));
            save();
            edit();
          },
          'cr-suggest',
        );
      else make(content, 'p', '', '비춤 어휘에서 첫 글자별을 깨우고 돌아와 줘.');
    } else {
      const row = make(content, 'div', 'cr-row cr-order');
      make(row, 'strong', '', `${current + 1}장 · ${place()?.name ?? '잠김'}`);
      const shift = (step: number) => {
        const [s] = course.stops.splice(current, 1);
        current += step;
        course.stops.splice(current, 0, s);
        save();
        edit();
      };
      action(row, '←', () => shift(-1), '', '앞으로 옮기기').disabled = !current;
      action(row, '→', () => shift(1), '', '뒤로 옮기기').disabled = current === count - 1;
      action(row, '빼기', () => {
        const index = current,
          removed = course.stops.splice(index, 1)[0];
        current = Math.max(0, Math.min(current, count - 2));
        save();
        edit();
        action(
          content,
          '방금 뺀 장면 되돌리기',
          () => {
            course.stops.splice(index, 0, removed);
            current = index;
            save();
            edit();
          },
          'cr-undo',
        );
      });
      if (place()) {
        const bg = make(content, 'label', 'cr-row cr-bg', '배경');
        const selectLand = make(bg, 'select', '') as HTMLSelectElement;
        selectLand.add(new Option('자동 · ' + backdrops[automatic()], ''));
        for (const [key, v] of Object.entries(backdrops)) selectLand.add(new Option(v, key));
        selectLand.value = point().land ?? '';
        selectLand.onchange = () => {
          point().land = (selectLand.value as Backdrop) || undefined;
          save();
          select();
          story.placeholder = line();
        };
        const story = make(content, 'textarea', '') as HTMLTextAreaElement;
        story.placeholder = line();
        story.value = point().line;
        story.rows = 2;
        story.maxLength = 54;
        story.setAttribute('aria-label', '이 장면 이야기');
        story.oninput = () => {
          point().line = clean(story.value, 54);
          save();
        };
        make(content, 'small', '', '빈칸은 이야기를 지어 줄게. 직접 써도 좋아!');
      } else make(content, 'p', '', '아직 만나지 못한 정거장이야. 이 장면을 빼거나 만든 물건과 글자별을 확인해 줘.');
    }
    action(foot, count ? `＋ 정거장 ${count}/${capacity}` : '첫 정거장 고르기', picker, 'cr-more').disabled =
      count === capacity || !places.length;
    action(foot, '▶ 타기', start, 'cr-go', '내 코스 타기').disabled =
      !count || course.stops.some((s) => !lookup.has(s.key));
  }
  function picker() {
    reset();
    title.textContent = '정거장 고르기';
    status.textContent = `${course.stops.length} / ${capacity}`;
    let kind = places.some((p) => p.model || !p.char) ? 'item' : 'star',
      limit = 18;
    const tabs = make(menu, 'div', 'cr-row cr-tabs');
    const objects = action(tabs, '만든 물건', () => switchTo('item'));
    const stars = action(tabs, '글자별', () => switchTo('star'));
    const search = make(menu, 'input', '') as HTMLInputElement;
    search.placeholder = '물, 수, 종이배처럼 찾아봐';
    search.setAttribute('aria-label', '정거장 찾기');
    search.type = 'search';
    search.oninput = () => {
      limit = 18;
      refresh();
    };
    function switchTo(k: string) {
      kind = k;
      limit = 18;
      search.value = '';
      refresh();
    }
    function refresh(more = false) {
      const query = search.value.replace(/\s/g, '');
      const found = places.filter((p) =>
        query ? (p.search ?? p.name.replace(/\s/g, '')).includes(query) : p.key.startsWith(kind + ':'),
      );
      stars.setAttribute('aria-pressed', String(!query && kind === 'star'));
      objects.setAttribute('aria-pressed', String(!query && kind === 'item'));
      if (!more) {
        content.scrollTop = 0;
        content.replaceChildren();
      }
      const grid = more ? content.querySelector<HTMLElement>('.cr-grid')! : make(content, 'div', 'cr-grid');
      for (const p of found.slice(more ? limit - 18 : 0, limit)) {
        const b = action(
          grid,
          '',
          () => {
            course.stops.push({ key: p.key, line: '' });
            current = course.stops.length - 1;
            save();
            playSound('plink');
            edit();
          },
          '',
          p.name + ' 추가',
        );
        icon(b, p);
        make(b, 'span', '', p.name);
      }
      if (found.length > limit)
        action(
          content,
          '더 보기',
          () => {
            content.lastElementChild?.remove();
            limit += 18;
            refresh(true);
          },
          'cr-next',
        );
      if (!found.length)
        make(
          content,
          'p',
          '',
          query
            ? '여기엔 아직 없어. 다른 이름으로 찾아볼까?'
            : kind === 'item'
              ? '설계도로 완성한 물건이 여기에 들어와.'
              : '비춤 어휘에서 깨운 글자별이 여기에 모여.',
        );
    }
    action(foot, '코스로 돌아가기', edit);
    refresh();
  }
  function start() {
    reset();
    playing = true;
    current = 0;
    status.textContent = '차원문 열기';
    dialog.classList.add('cr-show');
    title.textContent = course.title || '나의 모험';
    close.textContent = '편집';
    close.setAttribute('aria-label', '편집');
    close.onclick = edit;
    caption = make(content, 'div', 'cr-caption');
    caption.setAttribute('aria-live', 'polite');
    progressBar = make(menu, 'div', 'cr-progress');
    for (const [i, s] of course.stops.entries())
      action(progressBar, '', () => jump(i), '', `${i + 1}장 ${lookup.get(s.key)?.name} 가기`);
    const pause = action(foot, '멈춤', () => {
      if (done) return;
      paused = !paused;
      pause.textContent = paused ? '계속' : '멈춤';
      pause.setAttribute('aria-label', pause.textContent);
    });
    action(foot, '다음 문 →', () => jump(current + 1), 'cr-go');
    field.setAttribute('aria-label', '화면을 누르면 별빛이 터져요');
    jump(0);
  }
  function jump(i: number) {
    if (!playing || done || warp) return;
    paused = false;
    const b = foot.firstElementChild!;
    b.textContent = '멈춤';
    b.setAttribute('aria-label', '멈춤');
    destination = i;
    warp = 1;
    elapsed = 0;
    playSound('zoom');
  }
  function arrive() {
    if (destination >= course.stops.length) {
      done = true;
      clock = 0;
      dialog.classList.add('cr-done');
      status.textContent = '도착!';
      caption!.replaceChildren();
      make(caption!, 'strong', '', course.title || '나의 모험');
      make(caption!, 'p', '', course.stops.map((s) => lookup.get(s.key)?.name).join(' → '));
      foot.replaceChildren();
      action(foot, '코스 꾸미기', edit);
      action(foot, '또 타기', start, 'cr-go');
      playSound('win');
      return;
    }
    current = destination;
    select();
    status.textContent = `${current + 1} / ${course.stops.length}`;
    caption!.replaceChildren();
    const heading = make(caption!, 'strong', '', active.name + ' · ' + backdrops[land]);
    heading.style.color = active.color;
    make(caption!, 'p', '', line());
    const next = foot.lastElementChild!,
      nextText = current + 1 === course.stops.length ? '도착하기' : '다음 문 →';
    next.textContent = nextText;
    next.setAttribute('aria-label', nextText);
    [...progressBar!.children].forEach((b, i) => b.setAttribute('aria-current', String(current === i)));
  }
  field.onclick = (e) => {
    if (!playing || paused || warp) return;
    const b = field.getBoundingClientRect();
    art.hit((e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height, clock);
    playSound('plink', current);
  };
  function tick(now: number) {
    if (!dialog.isConnected || owner !== spaceCloud()?.id) return leave();
    const dt = Math.min(0.09, (now - last) / 1000);
    if (!paused && (playing || dt > 0.045)) {
      last = now;
      let gate = 0;
      if (warp) {
        elapsed += dt;
        const duration = quiet ? 0.23 : 0.91;
        if (elapsed >= duration) {
          elapsed -= duration;
          if (warp === 1) {
            warp = -1;
            arrive();
          } else warp = 0;
        }
        gate = warp === 1 ? elapsed / duration : warp === -1 ? elapsed / duration - 1 : 0;
        panel.style.opacity = String(1 - Math.min(1, Math.abs(gate) * 2.1));
        panel.inert = !!warp;
      } else {
        clock += dt;
        if (playing && !done) {
          const seconds = active.key === 'item:park' && land === 'park' ? 14 : Math.max(8, 3 + line().length * 0.235);
          (progressBar!.children[current] as HTMLElement).style.setProperty(
            '--fill',
            Math.min(100, (100 * clock) / seconds) + '%',
          );
          if (clock >= seconds) jump(current + 1);
        }
      }
      if (!done && !warp && !quiet && active.key === 'item:park' && land === 'park' && clock > 2.4 && clock < 3.6)
        gate = (clock - 3) / 0.6 + (clock < 3 ? 1 : -1);
      art.draw(active, land, clock, gate, quiet, done ? course.stops.map((s) => lookup.get(s.key)!) : undefined);
    } else if (paused) last = now;
    frame = studyFrame(tick);
  }
  dialog.oncancel = (e) => {
    e.preventDefault();
    if (playing) edit();
    else leave();
  };
  dialog.addEventListener('keydown', (e) => e.stopPropagation());
  dialog.addEventListener('pointerdown', (e) => e.stopPropagation());
  dialog.showModal();
  load(Math.max(0, slots().findIndex(Boolean)));
  last = activityNow();
  frame = studyFrame(tick);
  return leave;
}
