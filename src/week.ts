import './week.css';
import { moving } from './motion';
import { fly } from './flight';
import { refresh } from './icons';
import type { Sense } from './lexicon';
import { reading } from './lesson';
import { nextDay, pathFor, readLog, week, type Mission } from './expedition';
import { art } from './sky';
import { btn, icon, make, tint, lesson } from './ui';
import boat from './boat.svg';
import fish from './fish.svg';

interface WeekActions {
  collect: (stars: Sense[]) => void;
  explore: (star: Sense) => void;
  tone: (rank: number, win?: boolean) => void;
}

const key = 'malbit:week:1';
function load() {
  try {
    return readLog(localStorage.getItem(key));
  } catch {
    return readLog(null);
  }
}
const log = load();
export const progress = {
  get next() {
    return nextDay(log);
  },
  get resume() {
    if (!log.steps.some(Boolean)) return '';
    if (this.next === undefined) return '내가 완성한 별자리 보기';
    return this.next + 1 + '일 차 ' + (log.steps[this.next] ? '이어서 탐험하기' : '탐험 시작하기');
  },
};

function record(day: number, count: number) {
  log.last = day;
  log.steps[day] = Math.max(count, log.steps[day]);
  try {
    localStorage.setItem(key, JSON.stringify(log));
  } catch {
    /* continue in memory */
  }
}
const skins = [0, 1, 2, 4, 3, 6, 5];
export const destination = (day?: number) => skins[day ?? 0];
const complete = (day: number) => log.steps[day] === week[day].missions.length;
function planet(parent: HTMLElement, day: number) {
  const orb = make(parent, 'span', 'satellite');
  orb.style.backgroundImage = 'url(' + art[skins[day]] + ')';
  return orb;
}

export function mountWeek(panel: HTMLElement, actions: WeekActions, day?: number, below?: boolean) {
  const host = panel.parentElement!;
  const feedback = host.querySelector<HTMLElement>('.live')!;
  function scene(mode: string, index?: number) {
    panel.replaceChildren();
    panel.scrollTop = 0;
    panel.dataset.sky = String(index ?? 'chart');
    const area = make(panel, 'section', 'expedition ' + mode);
    return area;
  }
  function title(parent: HTMLElement, label: string) {
    const h = lesson(make(parent, 'h1', 'trip-title'), label);
    h.tabIndex = -1;
    h.focus({ preventScroll: true });
    return h;
  }
  function navigate(label: string, parent: HTMLElement, next: () => void) {
    const b = btn(parent, 'launch', label, next, label);
    icon(b, 'chevron-right');
    return b;
  }
  function travel(i: number, from: HTMLElement) {
    actions.tone(2, true);
    fly(host, skins[i], () => launch(i), from);
  }
  function chart() {
    const area = scene('chart');
    const count = week.filter((_, i) => complete(i)).length;
    make(
      area,
      'p',
      'trip-caption',
      count === 7 ? '별자리 완성  ✦  7 / 7' : '첫 번째 여행  ✦  ' + count + ' / 7',
    );
    title(area, count === 7 ? '일곱 별을 모두 밝혔어!' : '어느 별로 떠날까?');
    const path = make(area, 'div', 'star-path');
    const next = progress.next;
    const nodes = week.map((d, i) => {
      const current = i === next;
      const done = complete(i);
      const when = i + 1 + '일 차';
      const b = btn(
        path,
        'stop' + (current ? ' current' : '') + (done ? ' visited' : ''),
        when + ' ' + d.name + (done ? ' 다시 탐험' : ''),
        () => travel(i, b),
      );
      const orb = planet(b, i);
      if (done) icon(orb, 'check');
      make(b, 'small', '', when);
      make(b, 'strong', '', d.name);
      if (log.steps[i] && !done) make(b, 'span', 'stepcount', log.steps[i] + ' / ' + d.missions.length);
      return b;
    });
    if (next !== undefined)
      navigate(progress.resume || '1일 차 시작하기', area, () => travel(next, nodes[next]));
    else make(area, 'p', 'trip-caption', '다시 가고 싶은 별을 골라 봐.');
    refresh();
  }
  function top(area: HTMLElement, index: number, step: number) {
    const line = make(area, 'div', 'trip-head');
    const back = btn(line, 'to-chart', '탐험 지도', chart);
    icon(back, 'chevron-left');
    back.append('탐험 지도');
    make(line, 'strong', '', index + 1 + '일 차 · ' + week[index].name);
    const stars = make(line, 'div', 'track');
    const total = week[index].missions.length;
    stars.setAttribute('role', 'img');
    stars.setAttribute('aria-label', step + '개 완료, 모두 ' + total + '개');
    for (let n = 0; n < total; n++) make(stars, 'i', n < step ? 'lit' : '', '✦');
    return stars;
  }
  function finish(index: number) {
    const area = scene('camp', index);
    top(area, index, week[index].missions.length);
    const world = planet(area, index);
    icon(world, 'check');
    title(area, progress.next === undefined ? '일곱 별을 모두 밝혔어!' : week[index].name + ' 탐험 완료!');
    const memory = make(area, 'div', 'memory');
    const seen = new Set<string>();
    for (const m of pathFor(index, log.below)) {
      const id = m.word + m.stars[0].id;
      if (seen.has(id)) continue;
      seen.add(id);
      const word = make(memory, 'span', 'souvenir');
      illuminate(word, m);
    }
    const share = make(area, 'div', 'tell');
    make(share, 'strong', '', '이야기를 들려줘');
    lesson(make(share, 'p'), week[index].speak);
    const go = make(area, 'div', 'camp-actions');
    navigate('탐험 지도 보기', go, chart);
    const s = week[index].missions[0].stars[0];
    const see = btn(go, 'rewind', s.char + ' 별에서 자유 탐험', () => actions.explore(s));
    icon(see, 'orbit');
    see.append('나의 우주로');
    refresh();
    actions.tone(4, true);
  }

  function launch(index: number) {
    const missions = pathFor(index, below ?? log.below);
    const step = below !== undefined || complete(index) ? 0 : log.steps[index];
    if (below !== undefined && log.steps[0] <= 1) log.below = below;
    function play(n: number) {
      if (n === missions.length) {
        finish(index);
        return;
      }
      const mission = missions[n];
      const area = scene('encounter', index);
      const track = top(area, index, n);
      const vista = make(area, 'div', 'orb-scene');
      const pair = make(vista, 'div', 'pair');
      illuminate(pair, mission, mission.prompt);
      if (index === 0 && n < 2) {
        const friend = document.createElement('img');
        friend.className = 'friend';
        friend.src = mission.word === '수상' ? boat : fish;
        friend.alt = '';
        vista.append(friend);
      } else {
        const guide = make(vista, 'div', 'friend guide');
        guide.setAttribute('aria-hidden', 'true');
        make(guide, 'i');
        make(guide, 'i');
        make(guide, 'i');
      }
      const action = make(area, 'div', 'story');
      lesson(make(action, 'p', 'phrase'), mission.scene);
      title(action, mission.ask);
      const choices = make(action, 'div', 'decide');
      const help = make(action, 'div', 'help');
      function suggest(retry = false) {
        help.replaceChildren();
        if (retry) make(help, 'b', '', '한 번 더 생각해 봐.');
        lesson(make(help, 'span'), mission.clue);
        feedback.textContent = help.textContent;
      }
      const hint = btn(help, 'hint', '단서 보기', () => suggest());
      icon(hint, 'lightbulb');
      hint.append('단서 보기');
      for (const [j, option] of mission.choices.entries()) {
        const pick = btn(choices, 'option', '', () => {
          if (j !== mission.answer) {
            suggest(true);
            pick.classList.add('tried');
            return;
          }
          record(index, n + 1);
          actions.collect(mission.stars);
          const rare = mission.stars.some((star) => star.rank === 9);
          actions.tone(mission.stars[0].rank, rare);
          track.children[n].classList.add('lit');
          track.setAttribute('aria-label', n + 1 + '개 완료, 모두 ' + missions.length + '개');
          pair.replaceChildren();
          illuminate(pair, mission);
          area.classList.add('found');
          action.replaceChildren();
          const ribbon = make(action, 'div', 'trip-caption');
          icon(ribbon, 'sparkles');
          lesson(
            make(ribbon, 'span'),
            rare ? '검은 별 · 나무 [수/나무]' : '[' + mission.target + ']의 빛을 찾았어!',
          );
          title(action, mission.discovery);
          navigate(n === missions.length - 1 ? '오늘의 별 모으기' : '다음 별로', action, () => play(n + 1));
          refresh();
          panel.scrollTop = 0;
          if (moving()) collectLight(vista, track.children[n], rare);
        });
        lesson(make(pick, 'span'), option);
        pick.setAttribute('aria-label', pick.textContent!);
      }
      refresh();
    }
    play(step);
  }
  if (day === undefined) chart();
  else launch(day);
}

function illuminate(parent: HTMLElement, m: Mission, text = m.word) {
  const tones = reading(m.target);
  [...text].forEach((ch, i) => {
    const star = make(parent, 'span', 'rune', ch);
    if (ch !== '?') tint(star, tones[i]);
  });
}

// The point of light that leaves the joined word lands in the child's own constellation.
function collectLight(vista: HTMLElement, target: Element, rare: boolean) {
  const rect = vista.getBoundingClientRect(),
    end = target.getBoundingClientRect();
  const dx = end.left + end.width / 2 - rect.left - rect.width / 2;
  const dy = end.top + end.height / 2 - rect.top - rect.height / 2;
  const light = make(vista, 'i', 'wisp', '✦');
  light.setAttribute('aria-hidden', 'true');
  light.style.setProperty('--dx', dx + 'px');
  light.style.setProperty('--dy', dy + 'px');
  if (rare) {
    for (let j = 0; j < 22; j++) {
      const angle = (j * Math.PI) / 11;
      const distance = (0.2 + 0.24 * Math.random()) * Math.min(700, rect.width);
      const spark = make(vista, 'i', 'shard', '✦');
      spark.setAttribute('aria-hidden', 'true');
      spark.style.setProperty('--dx', distance * Math.cos(angle) + 'px');
      spark.style.setProperty('--dy', distance * 0.55 * Math.sin(angle) + 'px');
    }
  }
}
