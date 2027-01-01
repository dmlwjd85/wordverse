// 배운 글자와 낱말로 노는 네 가지 놀이. 틀려도 끝나지 않고, 맞는 답을 보여 주고 이어 간다.
import { familiarFirst, pacing } from './pace';
import type { Level } from './challenge';
import { bubbleLayout } from './bubbleLayout';
import { colorWord, make } from '../ui';
import { cutout, frame, frames, sheetFile } from './atlas';
import { pixels } from './pixels';
import { draw, pick, play as act, type Prop } from './props';
import { Leg, ahead0, laneGap } from './ride';
import { railAt, railFrame } from './rail';
import { clamp, damp, facing, minus, plus, size, unit, cross, type Vec } from './steer';
import { read } from './voice';
import type { Meaning, Play, Star, Voyage } from './voyage';
import { zones } from './zones';

export type Quiz = { word: string; meaning: string; ranks: number[] };
export type GameId = 'race' | 'rail' | 'bubble' | 'echo';
export type Result = import('./challenge').Outcome & { id: GameId; stars: number; text: string; learned: (string | Quiz)[]; candies: number };
export type Table = {
  level: Level;
  sea: Voyage;
  words: Quiz[];
  letters: { char: string; meaning: Meaning; spoken: string }[];
  paint(el: HTMLElement, char: string, m: Meaning): void;
  say(text: string, seconds?: number): void;
  done(result: Result): void;
};
export const games: { id: GameId; name: string; art: string; about: string; unit: string; less?: boolean; letters: number; words: number }[] = [
  {
    id: 'race',
    name: '글자 찾기 레이싱',
    art: 'a_podium',
    about: '뜻을 보고 글자별을 찾아 펭귄보다 먼저 도착하자!',
    unit: '초',
    less: true,
    letters: 5,
    words: 0,
  },
  { id: 'rail', name: '선로 바꾸기 열차', art: 'a_train', about: '빈칸에 들어갈 글자 선로로 갈아타자!', unit: '개', letters: 4, words: 4 },
  { id: 'bubble', name: '낱말 방울 터뜨리기', art: 'a_bubble', about: '뜻풀이에 맞는 낱말을 차례로 톡톡!', unit: '개', letters: 5, words: 4 },
  { id: 'echo', name: '놀이기구 합주', art: 'a_drum', about: '불이 켜진 차례를 기억해서 똑같이 연주하자!', unit: '번', letters: 4, words: 0 },
];
const shuffle = <T>(list: T[]) => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const k = Math.floor(Math.random() * (i + 1));
    [a[i], a[k]] = [a[k], a[i]];
  }
  return a;
};
/** 답 말고 다른 글자를 넣어도 낱말이 되면 문제로 쓰지 않는다. */
export function blankFor(q: Quiz, words: Set<string>, letters: string[], pickAt = Math.random()) {
  const spots = [...q.word].map((_, i) => i).filter((i) => q.word.split(q.word[i]).length === 2);
  if (!spots.length) return;
  const at = spots[Math.floor(pickAt * spots.length)],
    answer = q.word[at];
  const others = letters.filter((c) => c !== answer && !q.word.includes(c) && !words.has(q.word.slice(0, at) + c + q.word.slice(at + 1)));
  if (others.length < 2) return;
  return { at, answer, choices: shuffle([answer, ...shuffle(others).slice(0, 2)]) };
}
export function railQuestion(q: Quiz, words: Set<string>, letters: string[]) {
  const spots = [...q.word].filter((c) => q.word.split(c).length === 2).length;
  for (const i of shuffle(Array.from({ length: spots }, (_, i) => i))) {
    const candidate = blankFor(q, words, letters, (i + 0.5) / spots);
    if (candidate) return candidate;
  }
}

abstract class Base implements Play {
  protected t: Table;
  protected sea: Voyage;
  protected bar: HTMLElement;
  protected title: HTMLElement;
  protected ask: HTMLElement;
  protected note: HTMLElement;
  // Keep the exact prompt and the colors seen during this round.
  protected learned = new Set<string | Quiz>();
  protected time = 0;
  protected over = false;
  protected pace: ReturnType<typeof pacing>;
  private back: Voyage['stance'];
  private quitting = false;
  abstract id: GameId;
  constructor(t: Table) {
    this.t = t;
    this.pace = pacing(t.level);
    this.sea = t.sea;
    this.back = t.sea.stance;
    this.bar = make(t.sea.root, 'div', 'voy-game');
    this.title = make(this.bar, 'small', '');
    this.ask = make(this.bar, 'strong', '');
    this.note = make(this.bar, 'div', 'voy-game-note');
    const x = make(this.bar, 'button', 'voy-game-quit', '그만하기') as HTMLButtonElement;
    x.type = 'button';
    x.onclick = () => this.stop();
  }
  protected abstract tick(dt: number): void;
  frame(dt: number) {
    if (this.over) return;
    this.time += dt;
    this.tick(dt);
  }
  /** 화면을 떠나거나 그만두면 있던 자리로 돌아간다. */
  stop() {
    if (this.quitting) return;
    this.quitting = true;
    this.over = true;
    this.bar.remove();

    this.clean();
    this.sea.quit(this.home());
  }
  protected home(): Voyage['stance'] | undefined {
    return this.back;
  }
  protected clean() {}
  protected finish(r: Omit<Result, 'id' | 'learned'>) {
    if (this.over) return;
    this.sea.sounds.sound('win');
    this.stop();
    this.sea.sweeten(r.candies);
    this.sea.burst(this.sea.boatAt, 'candy', 30, 9);
    this.t.done({ ...r, id: this.id, learned: [...this.learned] });
  }
}

/** 뜻만 보고 글자별을 찾아 날아간다. 펭귄 로켓이 같은 별로 함께 달린다. */
export class Race extends Base {
  id = 'race' as const;
  hides = true;
  private goals: { star: Star; m: Meaning; spoken: string }[] = [];
  private i = 0;
  private since = 0;
  private slip = -9;
  private rival = { p: [0, 0, 0] as Vec, i: 0, wait: 3.5, flip: false };
  private dots: HTMLElement;
  constructor(t: Table) {
    super(t);
    const by = new Map(t.sea.ports().map((s) => [s.char, s]));
    let at = t.sea.stance.pos;
    const left = shuffle(
      t.letters.flatMap((l) => {
        const star = by.get(l.char);
        return star?.meanings.length ? [{ star, m: l.meaning, spoken: l.spoken }] : [];
      }),
    );
    // 너무 가깝거나 멀지 않은 별을 차례로 잇는다.
    while (this.goals.length < 5) {
      const near = left
        .filter((g) => !this.goals.some((o) => o.star === g.star))
        .map((g) => ({ g, d: size(minus(g.star.pos, at)) }))
        .sort((a, b) => Math.abs(a.d - 62) - Math.abs(b.d - 62));
      if (!near.length) break;
      const { g } = near[Math.floor(Math.random() * Math.min(4, near.length))];
      this.goals.push(g);
      at = g.star.pos;
    }
    this.title.textContent = '글자 찾기 레이싱';
    this.dots = make(this.note, 'div', 'voy-lap');
    this.rival.p = plus(t.sea.boatAt, t.sea.view.right, 3);
    t.sea.enter(this);
    this.show();
  }
  private show() {
    const g = this.goals[this.i];
    this.ask.replaceChildren();
    make(this.ask, 'em', '', g.m.gloss);
    if (this.t.level === 1) this.ask.append(' ' + g.star.char + ' 행성으로 가자!');
    else this.ask.append('을 뜻하는 글자별은 어디?'.replace(/^을/, hasFinal(g.m.gloss) ? '을' : '를'));
    this.since = 0;
    this.lap();
  }
  private lap() {
    this.dots.replaceChildren();
    for (let k = 0; k < this.goals.length; k++) {
      const el = make(this.dots, 'i', k < this.i ? 'mine' : k === this.i ? 'now' : '');
      if (k === this.i) make(el, 'span', 'voy-chip me');
      if (k === Math.min(this.goals.length - 1, this.rival.i)) make(el, 'span', 'voy-chip them');
    }
  }
  protected tick(dt: number) {
    this.since += dt;
    this.title.textContent = this.t.level === 1 ? `글자 찾기 · ${this.i}/${this.goals.length}` : `글자 찾기 레이싱 · ${Math.floor(this.time)}초`;
    const g = this.goals[this.i],
      r = this.rival;
    // 오래 헤매면 방향을 알려 준다.
    if (this.since > this.pace.guide && !this.pointed) {
      this.pointed = true;
      const el = document.createElement('div');
      el.innerHTML = '<b>여기!</b>';
      this.sea.point({ kind: 'goal', el, where: () => g.star.pos });
      this.t.say('이쪽인 것 같아! 화살표를 따라가 봐!', 2.2);
    }
    if (r.i < this.goals.length) {
      r.wait -= dt;
      const goal = this.goals[r.i].star.pos,
        gap = minus(goal, r.p),
        d = size(gap);
      if (r.wait <= 0) {
        // 앞서가면 기다려 주고 뒤처지면 서두른다.
        const v = this.t.level === 1 && r.i > this.i ? 0 : r.i > this.i ? 7 : r.i < this.i ? 21 : this.t.level === 1 ? 8 : 13.5,
          way = unit(gap);
        r.p = plus(r.p, plus(way, unit(cross(way, [0, 1, 0])), Math.sin(this.time * 1.3) * 0.28), v * dt);
        r.flip = way[0] * this.sea.view.right[0] + way[2] * this.sea.view.right[2] > 0;
        if (d < 8) {
          r.i++;
          r.wait = 2.6 + Math.random() * 2;
          this.lap();
          if (r.i > this.i && this.t.level !== 1)
            this.t.say(r.i === this.goals.length ? '펭귄이 먼저 도착했어! 우리도 끝까지 가 보자!' : '앗, 펭귄이 먼저 찾았어!', 1.8);
        }
      }
    }
  }
  private pointed = false;
  touch(char: string) {
    if (this.over) return;
    const g = this.goals[this.i];
    if (char !== g.star.char) {
      if (this.time - this.slip < 1.4) return;
      this.slip = this.time;
      this.sea.sounds.sound(this.t.level === 1 ? 'boing' : 'wrong');
      const star = this.sea.ports().find((s) => s.char === char);
      this.t.say(
        `여기는 ‘${char}’ 별이야. ${star?.meanings
          .map((m) => m.gloss)
          .slice(0, 3)
          .join(', ')}! 다른 별을 찾자!`,
        2.6,
      );
      return;
    }
    this.learned.add(g.m.gloss + ' ' + char);
    this.sea.sounds.sound('right');
    read(g.spoken);
    this.sea.cheer(1.4);
    this.sea.burst(g.star.pos, g.m.theme, 34, 9);
    this.t.say(`찾았다! ${g.m.gloss} ${char}!`, 1.6);
    this.sea.point();
    this.pointed = false;
    this.i++;
    if (this.i < this.goals.length) return this.show();
    const first = this.rival.i < this.goals.length,
      secs = Math.round(this.time);
    this.finish({
      first,
      stars: first ? 3 : secs <= 90 ? 2 : 1,
      score: secs,
      candies: first ? 20 : 10,
      text: first ? `펭귄보다 먼저 ${secs}초 만에 도착!` : `${secs}초! 다섯 글자를 모두 찾았어!`,
    });
  }
  protected home() {
    return undefined; // 경주가 끝난 자리에서 이어 난다.
  }
  paint() {
    const { solid, glow } = this.sea.brushes,
      p = this.rival.p,
      e = this.sea.view,
      box = frames.penguin,
      t = this.sea.now;
    const d = size(minus(p, e.pos));
    if (d < 3 || d > 200) return;
    solid.add(...p, Math.sin(t * 7) * 0.08, 5, (5 * box[3]) / box[2], frame('penguin'), this.rival.flip ? 10 : 0, 1, 1, 1, clamp((d - 3) / 4, 0, 1));
    glow.add(...p, 0, 9, 9, 0, 1, 1, 0.75, 0.5, 0.6);
    if (Math.random() < 0.4)
      this.sea.bit({ p: plus(p, e.right, this.rival.flip ? -2 : 2), frame: frame('spark'), w: 0.6, tint: [1, 0.8, 0.5], life: 0.8, glow: 0.6 });
  }
}
const hasFinal = (word: string) => {
  const code = word.charCodeAt(word.length - 1) - 0xac00;
  return code >= 0 && code <= 11171 && code % 28 > 0;
};

/** 세 갈래 철길. 뜻풀이의 빈칸에 맞는 글자가 있는 선로로 옮겨 탄다. */
export class Switch extends Base {
  id = 'rail' as const;
  pad = 'stick' as const;
  camera = true;
  solo = true;
  steer = true;
  private leg: Leg;
  private lane = 1;
  private free = 0;
  get previewing() { return this.free > 0; }
  private warmup() {
    const moving = this.free > 0;
    this.bar.classList.toggle('rail-free', moving);
    this.title.textContent = moving
      ? '자유 이동 ' + Math.ceil(this.free) + '초 · 좌우로 움직여 봐!'
      : '지금 골라 봐! · ' + (this.i+1) + '/' + this.list.length;
    this.buttons.forEach((b,i) => {
      b.classList.toggle('preview', moving && i === this.lane);
      b.setAttribute('aria-label', b.textContent + (moving ? ' 선로로 이동' : ' 정답 선택'));
    });
  }
  private list: { q: Quiz; at: number; answer: string; choices: string[]; s: number; done: boolean }[] = [];
  private i = 0;
  private right = 0;
  private held = 0;
  private tags: HTMLElement[] = [];

  constructor(t: Table) {
    super(t);
    const all = new Set(t.words.map((w) => w.word)),
      letters = [...new Set(t.letters.map((l) => l.char))];
    let s = 96;
    const questions = shuffle(t.words);
    if (t.level === 1) questions.sort(familiarFirst);
    for (const q of questions) {
      if (this.list.length === 8) break;
      const b = railQuestion(q, all, letters);
      if (!b) continue;
      this.list.push({ q, ...b, s, done: false });
      s += 66 + this.list.length * 3;
    }
    const e = t.sea.stance,
      go = facing(e.yaw, 0),
      awake = t.sea.ports().filter((p) => p.meanings.length).length;
    const open = zones.filter((z) => z.name !== 'star' && awake >= z.need),
      zone = open[Math.floor(Math.random() * open.length)] ?? zones[2];
    this.leg = new Leg({
      from: plus(e.pos, [0, 1, 0], -3),
      heading: go,
      to: plus(e.pos, go, s * 0.9),
      landing: go,
      stars: [],
      zone,
      seed: Math.floor(Math.random() * 99),
      rich: 0.75,
      lanes: 3,
      plain: true,
      least: s + 80,
    });
    this.leg.v = 9;
    this.title.textContent = '선로 바꾸기 열차';
    t.sea.enter(this);
    t.sea.lay(this.leg);
    const row = make(this.bar, 'div', 'rail-answers');
    row.onpointerdown = row.onpointerup = (e) => e.stopPropagation();
    for (let k = 0; k < 3; k++) {
      const b = make(row, 'button', 'lane-pick cursor-interaction') as HTMLButtonElement;
      b.type = 'button';
      // A finger held over the signal change must not submit an answer.
      let moveOnly = false;
      b.onpointerdown = () => {
        moveOnly = this.previewing;
        if (moveOnly) this.pick(k);
      };
      b.onkeydown = e => { if (!e.repeat) moveOnly = this.free > 0; };
      b.onclick = () => {
        if (!moveOnly || this.previewing) this.pick(k);
        moveOnly = false;
      };
      this.buttons.push(b);
    }
    for (let k = 0; k < 3; k++) this.tags.push(make(t.sea.root, 'div', 'voy-lane'));
    this.show();
  }
  private show(full = false, ok = true) {
    const it = this.list[this.i];
    if (!it) return;
    this.ask.replaceChildren();
    const word = make(this.ask, 'em', full ? (ok ? 'ok' : 'fix') : '');
    if (full) colorWord(word, it.q.word, it.q.ranks);
    else word.textContent = it.q.word.slice(0, it.at) + '□' + it.q.word.slice(it.at + 1);
    this.note.textContent = it.q.meaning;
    this.title.textContent = `선로 바꾸기 열차 · ${this.i + 1}/${this.list.length}`;
    if (!full) {
      it.s = this.leg.s + ahead0 + 42;
      this.age = 0;
      this.seconds = -1;
      this.free = 2;
      this.guide = this.retry = false;
      this.tags.forEach((el, k) => {
        const b = this.buttons[k];
        b.classList.remove('help');
        b.disabled = false;
        b.textContent = el.textContent = it.choices[k];
      });
      this.warmup();
    }
  }
  private buttons: HTMLButtonElement[] = [];
  private age = 0;
  private retry = false;
  private guide = false;
  private hint() {
    const it = this.list[this.i];
    this.guide = true;
    const best = it.choices.indexOf(it.answer);
    this.buttons[best].classList.add('help');
    this.ask.querySelector('em')!.textContent = it.q.word;
  }
  private pick(k: number) {
    const it = this.list[this.i];
    if (this.over || !it || it.done) return;
    if (this.free > 0) {
      if (k >= 0 && k < 3) {
        this.lane = k;
        this.warmup();
      }
      return;
    }
    const ok = it.choices[k] === it.answer;
    if (!ok && this.t.level === 1) {
      this.retry = true;
      this.buttons[k].disabled = true;
      this.hint();
      this.sea.sounds.sound('boing');
      this.title.textContent = '빛나는 선로로 가 볼까?';
      return;
    }
    it.done = true;
    this.lane = it.choices.indexOf(it.answer);
    this.learned.add(it.q);
    this.show(true, ok);
    this.buttons.forEach((el, i) => {
      el.disabled = true;
      el.classList.toggle('help', i === this.lane);
    });
    if (ok) {
      if (!this.retry) this.right++;
      this.sea.sounds.sound('right');
      this.sea.cheer(1.2);
      this.sea.burst(this.sea.boatAt, 'candy', 24, 8);
      this.title.textContent = this.retry ? '다시 해냈어!' : '통과!';
    } else {
      this.title.textContent = `‘${it.answer}’ 선로로 출발!`;
      this.sea.sounds.sound('boing');
    }
    this.wait = ok ? 1.05 : 1.7;
  }
  tap(x: number) {
    const [w] = this.sea.dots;
    this.pick(x < w * 0.36 ? 0 : x > w * 0.64 ? 2 : 1);
    return true;
  }
  protected tick(dt: number) {
    const it = this.list[this.i];
    if (!it) return;
    const side = this.sea.steering.side,
      way = side > 0.45 ? 1 : side < -0.45 ? -1 : 0;
    if (way && way !== this.held) this.pick(way + 1);
    this.held = way;
    this.sea.lane = damp(this.sea.lane, (this.lane - 1) * laneGap, 9, dt);
    const gap = it.s - this.leg.s - ahead0;
    if (this.free > 0) {
      const last = Math.ceil(this.free);
      this.free = Math.max(0, this.free - dt);
      if (this.free < 1e-6) this.free = 0;
      if (Math.ceil(this.free) !== last) this.warmup();
    } else if (!it.done) {
      this.age += dt;
      if (this.t.level === 1 && !this.guide && this.age >= 6) this.hint();
      if (this.t.level > 1) {
        const next = Math.max(0, Math.ceil(this.pace.gate - this.age));
        if (this.seconds !== next) {
          this.seconds = next;
          this.title.textContent = `선로 ${this.i + 1}/${this.list.length} · ${next}초`;
        }
        if (!next) this.pick(-1);
      }
    }
    // Brake just before the signal. Passing time never selects the middle lane.
    const move = it.done ? dt : Math.min(dt, Math.max(0, gap - 16) / 50);
    if (move > 0.0001) this.sea.glide(this.leg, move, it.done ? 24 : 10);
    else this.sea.glide(this.leg, 0, 0);
    if (!it.done) return;
    this.wait -= dt;
    if (this.wait > 0) return;
    this.i++;
    if (this.i < this.list.length) {
      this.show();
      return;
    }
    const n = this.list.length;
    this.finish({
      total: n,
      stars: this.right === n ? 3 : this.right >= n * 0.6 ? 2 : 1,
      score: this.right,
      candies: 6 + this.right * 2,
      text: this.t.level === 1 ? `${n}개 선로를 모두 통과했어! 한 번에 ${this.right}개!` : `${n}개 가운데 ${this.right}개 선로를 한 번에 맞혔어!`,
    });
  }
  private seconds = -1;
  private wait = 0;
  paint() {
    const it = this.list[this.i],
      sea = this.sea,
      k = sea.grain;
    const { solid, glow } = sea.brushes;
    this.tags.forEach((el, lane) => {
      if (!it || it.done) return void (el.hidden = true);
      const f = railFrame(this.leg.rail, it.s),
        base = plus(railAt(this.leg.rail, it.s), f.right, (lane - 1) * laneGap);
      const p = plus(base, [0, 1, 0], 2.3 + Math.sin(sea.now * 3 + lane) * 0.12),
        s = sea.at(p),
        d = s[2];
      if (d < 2 || d > 95) return void (el.hidden = true);
      const box = frames.bubble4,
        on = lane === this.lane;
      solid.add(...p, 0, 3.1, (3.1 * box[3]) / box[2], frame('bubble4'), 0, 1, 1, 1, clamp((95 - d) / 30, 0, 1));
      glow.add(...p, 0, 6, 6, 0, 1, on ? 1 : 0.55, on ? 0.86 : 0.7, on ? 0.5 : 1, on ? 0.95 : 0.4);
      el.hidden = false;
      el.classList.toggle('on', on);
      el.style.fontSize = clamp(Math.round((sea.scale(d) * 2.1 * k) / 12), 2, 7) * 12 + 'px';
      el.style.transform = `translate3d(${Math.round(s[0] * k)}px,${Math.round(s[1] * k)}px,0) translate(-50%,-50%)`;
    });
  }
  protected clean() {
    this.tags.forEach((el) => el.remove());
  }
}

/** 떠오르는 글자 방울을 낱말 차례대로 터뜨린다. */
export class Bubbles extends Base {
  id = 'bubble' as const;
  pad = 'none' as const;
  camera = true;
  solo = true;
  private pool: HTMLElement;
  private list: Quiz[];
  private i = 0;
  private step = 0;
  private left = 60;
  private right = 0;
  private slips = 0;
  private idleFor = 0;
  private items: { el: HTMLButtonElement; char: string; out: boolean }[] = [];
  private observer: ResizeObserver;
  private seconds = -1;
  private placeBubbles = () => {
    if (!this.pool.isConnected) return;
    // The question can wrap to a second line, including on a rotated phone.
    const top = this.bar.offsetTop + this.bar.offsetHeight + 12;
    const w = this.sea.root.clientWidth;
    const h = this.sea.root.clientHeight - top - 10;
    this.pool.style.top = top + 'px';
    this.pool.style.bottom = '10px';
    bubbleLayout(this.items.length, w, h).forEach(({ x, y, size }, i) => {
      const el = this.items[i].el;
      el.style.width = el.style.height = size + 'px';
      el.style.fontSize = Math.round(size * 0.4) + 'px';
      el.style.transform = `translate3d(${x}px,${y}px,0)`;
    });
  };
  private letters: string[];
  private gap = 0;
  constructor(t: Table) {
    super(t);
    this.list = shuffle(t.words.filter((w) => w.word.length <= 3));
    if (t.level === 1) this.list.sort(familiarFirst);
    this.left = this.pace.clock;
    this.letters = [...new Set(t.letters.map((l) => l.char))];
    this.pool = make(t.sea.root, 'div', 'voy-bubbles');
    this.observer = new ResizeObserver(this.placeBubbles);
    this.observer.observe(this.bar);
    this.observer.observe(t.sea.root);
    const box = frames.bubble4,
      img = new Image();
    img.src = sheetFile(box[4]);
    void img
      .decode()
      .then(() => {
        if (this.pool.isConnected) this.pool.style.setProperty('--bubble-pixels', `url(${pixels(img, box).toDataURL()}) center/84px auto no-repeat`);
      })
      .catch(() => {});
    t.sea.enter(this);
    this.show();
  }
  private show() {
    const q = this.list[this.i % this.list.length];
    this.step = 0;
    this.slips = 0;
    this.idleFor = 0;
    this.note.textContent = q.meaning;
    this.spell();
    this.items.forEach((b) => b.el.remove());
    const mine = [...q.word],
      others = shuffle(this.letters.filter((c) => !mine.includes(c))).slice(0, this.pace.bubbles - mine.length);
    this.items = shuffle([...mine, ...others]).map((char, k) => {
      const el = make(this.pool, 'button', 'voy-drop') as HTMLButtonElement;
      make(el, 'span', '', char).style.setProperty('--phase', -0.4 * k + 's');
      el.type = 'button';
      el.style.setProperty('--art', cutout('bubble4', 84).split('background:')[1]);
      const item = { el, char, out: false };
      el.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.pop(item);
      });
      el.addEventListener('keydown', (e) => {
        if (!e.repeat && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          e.stopPropagation();
          this.pop(item);
        }
      });
      return item;
    });
    this.placeBubbles();
  }
  private spell() {
    const q = this.list[this.i % this.list.length];
    this.ask.replaceChildren();
    [...q.word].forEach((c, k) => make(this.ask, 'em', k < this.step ? 'ok' : '', k < this.step ? c : '□'));
  }
  private pop(b: (typeof this.items)[number]) {
    if (b.out || this.over || this.gap > 0) return;
    const q = this.list[this.i % this.list.length];
    if (b.char !== q.word[this.step]) {
      this.sea.sounds.sound('boing');
      b.el.classList.remove('no');
      void b.el.offsetWidth;
      b.el.classList.add('no');
      if (++this.slips === this.pace.patience) this.reveal();
      return;
    }
    this.accept(b, q);
  }
  private reveal() {
    const q = this.list[this.i % this.list.length];
    const char = q.word[this.step];
    this.items.find((item) => !item.out && item.char === char)?.el.classList.add('hint');
    const hint = this.ask.children[this.step];
    hint.textContent = char;
    hint.setAttribute('aria-label', '다음 방울은 ' + char);
  }
  private accept(b: (typeof this.items)[number], q: Quiz) {
    b.out = true;
    this.slips = 0;
    this.idleFor = 0;
    b.el.disabled = true;
    b.el.classList.add('pop');
    this.sea.sounds.sound('candy', this.step + 3);
    this.step++;
    this.spell();
    if (this.step < q.word.length) return;
    this.learned.add(q);
    this.right++;
    this.seconds = -1;
    this.gap = 0.85;
    this.sea.sounds.sound('right');
    this.sea.cheer(1.2);
    this.sea.burst(plus(this.sea.view.pos, this.sea.view.forward, 18), 'water', 26, 8);
    this.ask.replaceChildren();
    colorWord(make(this.ask, 'em', 'ok'), q.word, q.ranks);
  }
  protected tick(dt: number) {
    this.sea.hover(dt);
    const relaxed = this.t.level === 1;
    if (relaxed && this.gap <= 0) {
      const prior = this.idleFor;
      this.idleFor += dt;
      if (prior < 5 && this.idleFor >= 5) this.reveal();
    }
    if (this.gap <= 0) this.left -= dt;
    const seconds = Math.max(0, Math.ceil(this.left));
    if (this.seconds !== seconds) {
      this.seconds = seconds;
      this.title.textContent = relaxed ? `낱말 방울 · ${this.right}/5` : `낱말 방울 · ${seconds}초 · ${this.right}개`;
    }
    if (this.gap > 0) {
      this.gap -= dt;
      if (this.gap <= 0) {
        if (relaxed && this.right === 5) return this.finish({ stars: 2, score: 5, candies: 14, text: '낱말 다섯 개가 모두 반짝여!' });
        this.i++;
        this.show();
      }
    }
    if (this.left <= 0)
      this.finish({
        stars: this.right >= 8 ? 3 : this.right >= 4 ? 2 : 1,
        score: this.right,
        candies: 4 + this.right * 2,
        text: `${this.pace.clock}초 동안 낱말 ${this.right}개를 만들었어!`,
      });
  }
  protected clean() {
    this.observer.disconnect();
    this.pool.remove();
  }
}

/** 놀이기구 넷이 차례로 소리를 낸다. 순서를 기억해 똑같이 누른다. */
export class Echo extends Base {
  id = 'echo' as const;
  pad = 'none' as const;
  camera = true;
  solo = true;
  private pads: (Prop & { m: Meaning; char: string; spoken: string; el: HTMLElement })[] = [];
  private song: number[] = [];
  private at = 0;
  private turn: 'show' | 'count' | 'mine' | 'rest' = 'rest';
  private countdown = 0;
  private pending?: number;
  private repeat: HTMLButtonElement;
  private wait = 0.08;
  private best = 0;
  private lives = 3;
  constructor(t: Table) {
    super(t);
    this.lives = this.pace.hearts;
    const four: Table['letters'] = [];
    for (const l of shuffle(t.letters))
      if (four.length < 4 && !four.some((o) => o.char === l.char || o.meaning.ride.art === l.meaning.ride.art)) four.push(l);
    // Children can have four letters with fewer than four distinct rides.
    for (const l of shuffle(t.letters))
      if (four.length < 4 && !four.some(o => o.char === l.char)) four.push(l);
    this.title.textContent = '놀이기구 합주';
    this.ask.setAttribute('role', 'status');
    this.repeat = make(this.bar, 'button', 'voy-echo-repeat', '다시 보기') as HTMLButtonElement;
    this.repeat.type = 'button';
    this.repeat.hidden = true;
    this.repeat.onclick = () => {
      if (this.turn !== 'mine' || this.over) return;
      this.replay();
    };
    for (const l of four) {
      const el = make(t.sea.root, 'button', 'voy-tag voy-echo cursor-interaction') as HTMLButtonElement;
      const pad = this.pads.length;
      el.type = 'button';
      t.paint(el, l.char, l.meaning);
      el.setAttribute('aria-label', l.spoken + ' 연주');
      el.setAttribute('aria-disabled','true');
      // One native activation for a touch, mouse, or keyboard. The fixed
      // target extends up to the art, even while that art is jumping.
      el.onclick = () => this.press(pad);
      el.onkeydown = e => { if (e.repeat) e.preventDefault(); };
      this.pads.push({
        art: l.meaning.ride.art,
        act: l.meaning.ride.act,
        line: '',
        name: l.meaning.gloss,
        p: [0, 0, 0],
        w: 6.6,
        flip: false,
        seed: this.pads.length / 4,
        at: -9,
        m: l.meaning,
        char: l.char,
        spoken: l.spoken,
        el,
      });
      this.learned.add(l.meaning.gloss + ' ' + l.char);
    }
    t.sea.enter(this);
    this.ask.textContent = '잘 보고 기억해!';
    this.note.textContent = t.level === 1 ? '불빛 순서를 기억해!' : '♥'.repeat(this.lives);
  }
  private change(turn: Echo['turn']) {
    this.turn = turn;
    this.repeat.hidden = turn !== 'mine';
    for (const { el } of this.pads) {
      el.setAttribute('aria-disabled', String(turn !== 'mine'));
      el.classList.toggle('playable',turn === 'mine');
    }
  }
  private replay() {
    this.pending = undefined;
    this.at = 0;
    this.change('show');
    this.ask.textContent = '한 번 더 잘 봐!';
    this.wait = .65;
  }
  private prompt() {
    this.ask.textContent = `이제 네 차례! · ${this.at + 1}/${this.song.length}`;
    if (this.t.level === 1) this.note.textContent = '불빛이 켜진 곳을 눌러 봐!';
  }
  private count() {
    this.ask.textContent = `준비  ${this.countdown}`;
    if (this.t.level === 1) this.note.textContent = '곧 네 차례야!';
    this.wait = .36;
  }
  private hit(k: number) {
    const p = this.pads[k];
    p.at = -9;
    act(this.sea, p, false);
    this.sea.sounds.sound('pad', k);
  }
  protected tick(dt: number) {
    this.sea.hover(dt);
    if (this.turn === 'mine') return;
    this.wait -= dt;
    if (this.wait > 0) return;
    if (this.turn === 'count') {
      if (--this.countdown) return this.count();
      this.at = 0;
      this.change('mine');
      this.prompt();
      const early = this.pending;
      this.pending = undefined;
      if (early !== undefined && this.song[0] === early) this.press(early);
      return;
    }
    if (this.turn === 'rest') {
      this.song.push(Math.floor(Math.random() * this.pads.length));
      this.at = 0;
      this.change('show');
      this.ask.textContent = '잘 보고 기억해!';
      if (this.t.level === 1) this.note.textContent = '불빛 순서를 기억해!';
      this.title.textContent = `놀이기구 합주 · ${this.song.length}박자`;
      this.wait = 0.3;
      return;
    }
    if (this.at < this.song.length) {
      this.hit(this.song[this.at++]);
      this.wait = this.at === this.song.length ? .48 : this.t.level === 1 ? 1.12 : this.t.level === 2 ? 0.88 : Math.max(0.54, 0.94 - this.song.length * 0.04);
    } else {
      this.change('count');
      this.countdown = 3;
      this.count();
    }
  }
  tap(x: number, y: number) {
    const o = pick(this.pads, x, y, 20 / this.sea.grain) as (typeof this.pads)[number] | undefined;
    if (o) this.press(this.pads.indexOf(o));
    return true;
  }
  private press(k: number) {
    if (this.over) return;
    // A correct tap straddling the last animation frame of '1' is held
    // until input opens. No accidental penalties during the demonstration.
    if (this.turn === 'count' && this.countdown === 1 && this.wait <= .15 && this.pending === undefined)
      this.pending = k;
    if (this.turn !== 'mine') return;
    this.hit(k);
    if (this.song[this.at] !== k) {
      if (this.t.level !== 1) {
        this.lives--;
        this.note.textContent = '♥'.repeat(this.lives) + '♡'.repeat(this.pace.hearts - this.lives);
      }
      this.sea.sounds.sound('boing');

      if (this.lives <= 0) return this.end();
      this.t.say('괜찮아! 한 번 더 들려줄게.', 1.1);
      this.replay();
      return;
    }
    if (++this.at < this.song.length) return this.prompt();
    this.best = this.song.length;
    this.sea.cheer(1);
    this.sea.sounds.sound('right');
    read(this.pads[k].spoken);
    if (this.best >= this.pace.pattern) return this.end();
    this.change('rest');
    this.ask.textContent = `${this.best}박자 성공!`;
    if (this.t.level === 1) this.note.textContent = '다음은 한 박자 더!';
    this.wait = 0.82;
  }
  private end() {
    this.finish({
      stars: this.best >= 7 ? 3 : this.best >= 4 ? 2 : 1,
      score: this.best,
      candies: 4 + this.best * 2,
      text: this.best ? `${this.best}박자를 외워서 연주했어!` : '첫 연주를 해 봤어!',
    });
  }
  paint() {
    const sea = this.sea,
      e = sea.view,
      k = sea.grain,
      [w, h] = sea.dots,
      f = h / 2 / Math.tan(e.fov / 2),
      z = 26;
    const height = h * k;
    const top = sea.wide ? Math.max(-0.15, Math.min(0.015, 0.38 - 220 / height)) : Math.max(-0.078, Math.min(0.088, 0.39 - 239 / height));
    const spots = sea.wide
      ? [
          [-0.3, top],
          [-0.1, top],
          [0.1, top],
          [0.3, top],
        ]
      : [
          [-0.23, top],
          [0.23, top],
          [-0.23, top - 0.255],
          [0.23, top - 0.255],
        ];
    const { solid, glow } = sea.brushes;
    this.pads.forEach((o, i) => {
      const [x, y] = spots[i];
      o.p = plus(plus(plus(e.pos, e.forward, z), e.right, ((x * w) / f) * z), e.up, ((y * h) / f) * z);
      o.w = sea.wide ? 5.8 : height < 710 ? 4.3 : 5.3;
      const lit = sea.now - o.at < 0.45;
      draw(sea, o, solid, glow, 1, lit ? 1.18 : 1);
      if (lit) glow.add(...o.p, 0, 17, 17, 0, 1, ...(padTones[i] as [number, number, number]), 1);
      o.el.classList.toggle('lit', lit);
      o.el.classList.toggle('follow', this.t.level === 1 && this.turn === 'mine' && i === this.song[this.at]);

      const yButton = Math.min(height - 34, (0.5 - y) * height + Math.min(height * 0.116, 105));
      const hit = Math.min(Math.round(height * .19), 144);
      if (o.el.style.getPropertyValue('--echo-hit') !== hit+'px') o.el.style.setProperty('--echo-hit', hit+'px');
      o.el.style.transform = `translate3d(${Math.round((0.5 + x) * w * k)}px,${Math.round(yButton)}px,0) translate(-50%,-50%)`;
    });
  }
  protected clean() {
    this.pads.forEach((p) => p.el.remove());
  }
}
const padTones = [
  [1, 0.5, 0.6],
  [1, 0.85, 0.4],
  [0.5, 0.95, 0.7],
  [0.55, 0.7, 1],
];
export const begin: Record<GameId, (t: Table) => Base> = {
  race: (t) => new Race(t),
  rail: (t) => new Switch(t),
  bubble: (t) => new Bubbles(t),
  echo: (t) => new Echo(t),
};
export type Playing = Base;
