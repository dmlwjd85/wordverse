import { activityNow, cancelStudy, studyFrame } from '../activity';
import { learningDay } from '../expedition';
import { btn, make } from '../ui';
import { nextLoad, type Destination } from './cargo';
import { progress, saved, word } from './drawings';
import { labKeys, train } from './plans';
import { playSound } from './sounds';
import { BayArt } from './trainBayArt';
import { parts, tone, type Pair, type Part } from './trainParts';
import './trainBay.css';

export type BayActions = {
  route: () => Destination[];
  go: (item: Destination) => void;
  plans: (lab?: string) => void;
  leave: () => void;
};

export class TrainBay {
  private el: HTMLElement;
  private art: BayArt;
  private hud: HTMLElement;
  private message: HTMLElement;
  private foot: HTMLElement;
  private buttons: HTMLButtonElement[] = [];
  private actions: BayActions;
  private route: Destination[] = [];
  private built: Part[] = [];
  private current: Part;
  private frame = 0;
  private reduced = matchMedia('(prefers-reduced-motion: reduce)');
  private steel = false;
  private replay: HTMLButtonElement;
  private progress: HTMLElement;

  constructor(parent: HTMLElement, actions: BayActions, back: () => void, focus?: Pair) {
    this.actions = actions;
    const el = (this.el = make(parent, 'section', 'tb'));
    el.setAttribute('aria-label', '수중 열차 조립실');
    const head = make(el, 'div', 'tb-head');
    btn(head, 'tb-key', '차고로 돌아가기', back, '‹ 차고');
    const title = make(head, 'strong');
    word(title, '수중/물');
    title.append(' ');
    word(title, '열차/줄');
    title.append(' 조립실');
    btn(head, 'tb-key', '조립실에서 우주로 돌아가기', actions.leave, '우주로');
    const scene = make(el, 'div', 'tb-view');
    const canvas = make(scene, 'canvas') as HTMLCanvasElement;
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', '글자를 담을 때마다 완성되는 수중 열차 모형');
    this.art = new BayArt(canvas);
    const side = make(el, 'div', 'tb-panel');
    const row = make(side, 'div', 'tb-row');
    this.progress = make(row, 'strong');
    this.replay = btn(row, 'tb-key tb-replay', '모은 글자 차례로 조립하기', () => this.play([...this.built], true), '↻ 모아 보기');
    const sockets = make(side, 'div', 'tb-parts');
    for (const part of parts) {
      const b = btn(sockets, 'tb-part', part.gloss + ' ' + part.pair[0] + ' · ' + part.name, () => this.play([part]));
      b.style.setProperty('--metal', tone(part));
      make(b, 'small', '', part.gloss);
      make(b, 'b', '', part.pair[0]);
      this.buttons.push(b);
    }
    const info = make(side, 'div', 'tb-info');
    info.setAttribute('role', 'status');
    this.hud = make(info, 'div', 'tb-label');
    this.message = make(info, 'p');
    this.foot = make(side, 'div', 'tb-actions');
    this.load();
    this.current = this.built.find((p) => p.pair === focus) ?? this.built.at(-1) ?? parts[0];
    this.play([this.current], false, !!focus);
  }

  private load() {
    this.route = this.actions.route();
    this.built = parts.filter((p) => this.route.some((item) => item.loaded && item.pair === p.pair));
    this.steel = saved().includes('steel');
    this.replay.disabled = !this.built.length;
    this.progress.textContent = '조립한 글자 ' + this.built.length + ' / ' + parts.length;
    this.buttons.forEach((b, i) => {
      const packed = this.built.includes(parts[i]);
      b.classList.toggle('fitted', packed);
      b.setAttribute(
        'aria-label',
        parts[i].gloss + ' ' + parts[i].pair[0] + ' · ' + parts[i].name + (packed ? ' 다시 조립' : ' 알아보기'),
      );
    });
  }
  refresh() {
    const was = this.built;
    this.load();
    const extra = this.built.find((p) => !was.includes(p));
    if (extra || was.some((p) => !this.built.includes(p))) this.play([extra ?? this.current]);
    else this.describe(this.current);
  }
  private describe(part: Part) {
    this.current = part;
    const have = this.built.includes(part);
    this.buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(part === parts[i])));
    this.hud.replaceChildren();
    word(this.hud, part.word);
    this.hud.append(' · ' + (part.pair === '재材' && this.steel ? '철로로 업그레이드' : part.name));
    const slot = this.route.find((t) => t.pair === part.pair);
    const lab = labKeys.includes(part.word);
    const day = learningDay(part.word);
    this.message.textContent = have
      ? part.pair === '재材' && this.steel
        ? '나무 받침 위에 더 튼튼한 쇠 레일을 얹었어.'
        : part.note
      : lab && (!slot || slot.index < 0)
        ? '설계도의 ' + part.word.split('/')[0] + ' 실험을 마치면 이 부분이 붙어.'
        : slot && slot.index >= 0
          ? part.gloss + ' ' + part.pair[0] + ' 행성에서 글자를 담아 오면 이 부분을 만들 수 있어!'
          : day
            ? day + '일 차에 ' + part.word.split('/')[0] + ' 낱말을 만나고 글자를 담아 오자.'
            : '설계도에서 이 글자를 만나는 방법을 찾아보자.';
    this.foot.replaceChildren();
    const next = !have && slot && slot.index >= 0 ? slot : nextLoad(this.route);
    const pending =
      progress() === 4
        ? undefined
        : !have && lab && !saved().includes(part.word) && (slot?.index ?? -1) < 0
          ? part.word
          : !next && train.needs.find((k) => labKeys.includes(k) && !saved().includes(k));
    if (next || pending) btn(this.foot, 'tb-key', '설계도로 돌아가기', () => this.actions.plans(), '설계도');
    if (pending)
      btn(
        this.foot,
        'tb-key tb-launch',
        pending.split('/')[0] + ' 실험 열기',
        () => this.actions.plans(pending),
        pending.split('/')[0] + ' 실험하기 ›',
      );
    else if (next) {
      const go = btn(this.foot, 'tb-key tb-launch', next.char + ' 행성으로 출발', () => this.actions.go(next));
      const target = parts.find((t) => t.pair === next.pair)!;
      const badge = make(go, 'span', 'tb-letter', target.gloss + ' ');
      make(badge, 'b', '', next.char).style.color = tone(target);
      go.append(' 행성으로 ›');
    } else
      btn(
        this.foot,
        'tb-key tb-launch',
        '설계도로 돌아가기',
        () => this.actions.plans(),
        progress() === 4 ? '설계도에서 열차 타기 ›' : '설계도로 돌아가기 ›',
      );
  }

  private play(sequence: Part[], all = false, arrival = false) {
    cancelStudy(this.frame);
    if (!sequence.length) return;
    let start = activityNow();
    const duration = all ? 1380 : 2260;
    const moving = !this.reduced.matches;
    let last = -Infinity,
      index = -1,
      sounded = false,
      done = false;
    const present = (id: Pair) => this.built.some((p) => p.pair === id);
    const ambient = present('수水') || (present('전電') && present('력力'));
    const tick = (time: number) => {
      const age = Math.max(0, time - start);
      const step = all && moving ? Math.min(sequence.length - 1, Math.floor(age / duration)) : all ? sequence.length - 1 : 0;
      const part = sequence[step];
      const animate = moving && this.built.includes(part);
      const t = animate ? Math.min(1, Math.max(0, (age - step * duration) / duration)) : 1;
      if (step !== index) {
        index = step;
        this.describe(part);
        sounded = false;
      }
      if (animate && !sounded && t >= 0.61) {
        sounded = true;
        playSound(part.pair === '수水' ? 'plink' : 'knock');
      }
      if (!done && t >= 0.93 && step === sequence.length - 1) {
        done = true;
        if (animate) playSound(this.built.length === parts.length ? 'win' : 'coin');
      }
      if (time - last >= (done ? 84 : 32) || !moving || (t === 1 && !ambient)) {
        last = time;
        this.art.draw(all ? sequence.slice(0, step + 1) : this.built, part, t, moving ? age / 1000 : 0, this.steel);
      }
      if (moving && (!done || t < 1 || ambient)) this.frame = studyFrame(tick);
    };
    // Do not lose the first half-second behind the returning ship's portal.
    const begin = () => {
      if (arrival && this.el.closest('.voy')?.querySelector('.voy-gate[open]')) {
        this.frame = studyFrame(begin);
        return;
      }
      launch();
    };
    const launch = () => {
      start = activityNow();
      tick(start);
    };
    if (arrival) {
      this.describe(sequence[0]);
      this.art.draw(this.built, sequence[0], 0, 0, this.steel);
    }
    begin();
  }
  dispose() {
    cancelStudy(this.frame);
    this.el.remove();
  }
}
