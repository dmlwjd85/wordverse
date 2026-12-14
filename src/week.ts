import { rowFor } from './connections';
import type { Word } from './words';
import './week.css';
import { moving } from './motion';
import { fly } from './flight';
import { refresh } from './icons';
import type { Sense } from './lexicon';
import { reading, readAloud } from './lesson';
import { regionPage, regionsPerPage } from './schedule';
import {
  nextDay,
  orderMissions,
  loadDay,
  readLog,
  days,
  regions,
  type Day,
  type Mission,
} from './expedition';
import { art } from './sky';
import { btn, icon, make, tint, lesson } from './ui';
import { landscape } from './landscape';
import { places } from './places';

interface WeekActions {
  collect: (stars: Sense[], row?: Word) => void;
  follow: (row: Word) => void;
  explore: (star: Sense) => void;
  tone: (rank: number, win?: boolean) => void;
}

let log = readLog(null);
export function setWeekLog(book: typeof log) {
  log = book;
}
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
}
const skins = days.map((_, i) => [0, 1, 2, 4, 3, 6, 5][i % 7]);
const complete = (day: number) => log.steps[day] === days[day].count;
function planet(parent: HTMLElement, day: number) {
  const orb = make(parent, 'span', 'satellite');
  orb.style.backgroundImage = 'url(' + art[skins[day]] + ')';
  return orb;
}

export function mountWeek(panel: HTMLElement, actions: WeekActions, day?: number, below?: boolean) {
  const host = panel.parentElement!;
  const feedback = host.querySelector<HTMLElement>('.live')!;
  function scene(mode: string, index?: number) {
    if (mode !== 'encounter') landscape(host);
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
    fly(
      host,
      skins[i],
      () => {
        if (from.isConnected) void launch(i);
      },
      from,
    );
  }
  let region = days[progress.next ?? log.last].region;
  const allDone = '모든 별을 밝혔어!';
  function chart() {
    const area = scene('chart');
    const count = days.filter((_, i) => complete(i)).length;
    make(area, 'p', 'trip-caption', days.length + '일 탐험  ✦  ' + count + ' / ' + days.length);
    title(area, count === days.length ? allDone : regions[region].title);
    const page = regionPage(region, regions.length);
    if (regions.length > regionsPerPage) {
      const range = make(area, 'select', 'trip-range') as HTMLSelectElement;
      range.setAttribute('aria-label', '탐험할 날짜 범위');
      for (let j = 0; j < regions.length; j += regionsPerPage) {
        const end = regionPage(j, regions.length).end;
        const label = regions[j].start + 1 + '~' + regions[end - 1].end + '일 차';
        range.add(new Option(label, String(j), false, j === page.start));
      }
      range.onchange = () => {
        region = Number(range.value);
        chart();
      };
    }
    const chapters = make(area, 'div', 'regions');
    for (let j = page.start; j < page.end; j++) {
      const { start, end, title: name } = regions[j];
      const label = start + 1 + (end - start > 1 ? '~' + end : '') + '일';
      const chip = btn(
        chapters,
        'region',
        label + ' · ' + name,
        () => {
          region = j;
          chart();
        },
        label,
      );
      chip.setAttribute('aria-pressed', String(region === j));
      if (days.slice(start, end).every((_, k) => complete(start + k))) chip.classList.add('done');
    }
    const path = make(area, 'div', 'star-path');
    const next = progress.next;
    const { start, end } = regions[region];
    const nodes = days.slice(start, end).map((d, k) => {
      const i = start + k;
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
      if (log.steps[i] && !done) make(b, 'span', 'stepcount', log.steps[i] + ' / ' + d.count);
      return b;
    });
    if (next !== undefined) {
      const go = btn(
        area,
        'launch',
        progress.resume || '1일 차 시작하기',
        () => travel(next, nodes[next - start] ?? go),
        progress.resume || '1일 차 시작하기',
      );
      icon(go, 'chevron-right');
    } else make(area, 'p', 'trip-caption', '다시 가고 싶은 별을 골라 봐.');
    refresh();
  }
  function top(area: HTMLElement, index: number, step: number) {
    const line = make(area, 'div', 'trip-head');
    const back = btn(line, 'to-chart', '탐험 지도', chart);
    icon(back, 'chevron-left');
    back.append('탐험 지도');
    make(line, 'strong', '', index + 1 + '일 차 · ' + days[index].name);
    const stars = make(line, 'div', 'track');
    const total = days[index].count;
    stars.setAttribute('role', 'img');
    stars.setAttribute('aria-label', step + '개 완료, 모두 ' + total + '개');
    for (let n = 0; n < total; n++) make(stars, 'i', n < step ? 'lit' : '', '✦');
    return stars;
  }
  function finish(index: number, day: Day) {
    region = days[progress.next ?? index].region;
    const area = scene('camp', index);
    top(area, index, days[index].count);
    const world = planet(area, index);
    icon(world, 'check');
    title(area, progress.next === undefined ? allDone : days[index].name + ' 탐험 완료!');
    const memory = make(area, 'div', 'memory');
    const seen = new Set<string>();
    for (const m of orderMissions(day, log.below)) {
      const id = m.word + m.stars[0].id;
      if (seen.has(id)) continue;
      seen.add(id);
      const word = make(memory, 'span', 'souvenir');
      illuminate(word, m);
    }
    const share = make(area, 'div', 'tell');
    make(share, 'strong', '', '이야기를 들려줘');
    lesson(make(share, 'p'), day.speak);
    const go = make(area, 'div', 'camp-actions');
    navigate('탐험 지도 보기', go, chart);
    const s = day.missions[0].stars[0];
    const see = btn(go, 'rewind', s.char + ' 별에서 자유 탐험', () => actions.explore(s));
    icon(see, 'orbit');
    see.append('나의 우주로');
    refresh();
    actions.tone(4, true);
  }

  async function launch(index: number) {
    region = days[index].region;
    const waiting = scene('loading', index);
    waiting.setAttribute('role', 'status');
    const label = make(waiting, 'p', '', days[index].name + '에 가는 중…');
    let day: Day;
    try {
      day = await loadDay(index);
    } catch {
      if (!waiting.isConnected) return;
      label.textContent = '이야기를 불러오지 못했어. 인터넷 연결을 확인해 줘.';
      navigate('다시 열기', waiting, () => void launch(index));
      btn(waiting, 'rewind', '탐험 지도로', chart, '탐험 지도로');
      refresh();
      return;
    }
    if (!waiting.isConnected) return;
    const missions = orderMissions(day, below ?? log.below);
    const step = below !== undefined || complete(index) ? 0 : log.steps[index];
    if (below !== undefined && log.steps[0] <= 1) log.below = below;
    function play(n: number) {
      if (n === missions.length) {
        finish(index, day);
        return;
      }
      const mission = missions[n];
      const area = scene('encounter', index);
      const track = top(area, index, n);
      const slot = make(area, 'div', 'openview');
      const vista = make(area, 'div', 'orb-scene');
      const pair = make(vista, 'div', 'pair');
      illuminate(pair, mission, mission.prompt);
      const action = make(area, 'div', 'story');
      lesson(make(action, 'p', 'phrase'), mission.scene);
      title(action, mission.ask);
      const choices = make(action, 'div', 'decide');
      if (mission.choices.some((s) => s.replace(/\[[^\]]+\]/g, '글자').length > 6))
        choices.classList.add('long-answer');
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
          const row = rowFor(mission.word, mission.stars[0].gloss);
          actions.collect(mission.stars, row);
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
            rare
              ? '검은 별 · 나무 [수/나무]'
              : row
                ? mission.stars.map(readAloud).join(' + ')
                : '[' + mission.target + ']의 빛을 찾았어!',
          );
          title(action, mission.discovery);
          const paths = make(action, 'div', 'after-answer');
          const tail = row ?? (rare ? rowFor('수목', '나무') : undefined);
          if (tail)
            btn(
              paths,
              'branch-off',
              '꼬리 낱말 더 보기',
              () => actions.follow(tail),
              row ? '꼬리 낱말' : '나무 별 잇기',
            );
          navigate(n === missions.length - 1 ? '오늘의 별 모으기' : '다음 별로', paths, () => play(n + 1));
          refresh();
          panel.scrollTop = 0;
          if (moving()) collectLight(vista, track.children[n], rare);
        });
        lesson(make(pick, 'span'), option);
        pick.setAttribute('aria-label', pick.textContent!);
      }
      landscape(host, places[mission.view], slot);
      refresh();
    }
    play(step);
  }
  if (day === undefined) chart();
  else void launch(day);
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
