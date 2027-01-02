import { activityNow, cancelStudy, studyFrame } from '../activity';
import { learningDay } from '../expedition';
import { btn, make } from '../ui';
import { nextLoad, type Destination } from './cargo';
import { namePlan, progress, saved, word } from './drawings';
import { labKeys, train, type Plan } from './plans';
import { playSound } from './sounds';
import { BayArt } from './trainBayArt';
import { tone, type AssemblyPart as Part } from './trainParts';
import { wheelReady } from './power';
import { piecesFor, projects, isPower, type BayVisit } from './powerParts';
import { PowerBayArt } from './powerBayArt';
import './trainBay.css';

export type BayActions = {
  route: (plan: Plan) => Destination[];
  go: (plan: Plan, item: Destination) => void;
  plans: (plan: Plan, lab?: string, light?: boolean) => void;
  leave: () => void;
};

export class AssemblyBay {
  private plan: Plan;
  private parts: readonly Part[];
  private el: HTMLElement;
  private art: BayArt | PowerBayArt;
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
  private preview = false;
  private replay: HTMLButtonElement;
  private progress: HTMLElement;

  constructor(parent: HTMLElement, actions: BayActions, back: () => void, { plan, focus = [] }: BayVisit) {
    this.plan = plan;
    this.parts = piecesFor(plan);
    this.actions = actions;
    const el = (this.el = make(parent, 'section', 'tb'));
    el.setAttribute('aria-label', plan.title + ' 조립실');
    el.dataset.project = plan.id;
    const head = make(el, 'div', 'tb-head');
    btn(head, 'tb-key', '차고로 돌아가기', back, '‹ 차고');
    const title = make(head, 'strong');
    namePlan(title, plan);
    title.append(' 조립실');
    btn(head, 'tb-key', '조립실에서 우주로 돌아가기', actions.leave, '우주로');
    const scene = make(el, 'div', 'tb-view');
    const canvas = make(scene, 'canvas') as HTMLCanvasElement;
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', '글자를 담을 때마다 완성되는 ' + plan.title + ' 모형');
    this.art = plan === train ? new BayArt(canvas) : new PowerBayArt(canvas, plan.id === 'dam');
    const side = make(el, 'div', 'tb-panel');
    const row = make(side, 'div', 'tb-row');
    this.progress = make(row, 'strong');
    this.replay = btn(row, 'tb-key tb-replay', '모은 글자 차례로 조립하기', () => this.play([...this.built], true), '↻ 모아 보기');
    const sockets = make(side, 'div', 'tb-parts');
    for (const part of this.parts) {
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
    const arrivals = this.built.filter((p) => focus.includes(p.pair));
    this.current = arrivals[0] ?? this.built.at(-1) ?? this.parts[0];
    this.play(arrivals.length ? arrivals : [this.current], false, !!arrivals.length, !arrivals.length);
  }

  private load() {
    this.route = this.actions.route(this.plan);
    this.built = this.parts.filter((p) => this.route.some((item) => item.loaded && item.pair === p.pair));
    this.steel = saved().includes('steel');
    // Both working models can run the existing demonstration. Only completed
    // invention cards unlock boarding. The preview never commits a card.
    this.preview =
      isPower(this.plan) &&
      this.built.length === this.parts.length &&
      projects
        .filter((p) => isPower(p) && p !== this.plan)
        .every((p) => this.actions.route(p).filter((s) => s.loaded).length === piecesFor(p).length);
    this.replay.disabled = !this.built.length;
    this.progress.textContent = '조립한 글자 ' + this.built.length + ' / ' + this.parts.length;
    this.buttons.forEach((b, i) => {
      const part = this.parts[i];
      const packed = this.built.includes(part);
      b.classList.toggle('fitted', packed);
      b.setAttribute('aria-label', part.gloss + ' ' + part.pair[0] + ' · ' + part.name + (packed ? ' 다시 조립' : ' 알아보기'));
    });
  }
  refresh() {
    const was = this.built;
    this.load();
    const extra = this.built.find((p) => !was.includes(p));
    if (extra || was.some((p) => !this.built.includes(p)))
      this.play(extra ? this.built.filter((p) => !was.includes(p)) : [this.current]);
    else this.describe(this.current);
  }
  private describe(part: Part) {
    this.current = part;
    const have = this.built.includes(part);
    this.buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(part === this.parts[i])));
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
    const plan = this.plan;
    const bag = saved();
    const done = plan === train ? progress() === 4 : bag.includes('card:' + plan.id);
    const next = !have && slot && slot.index >= 0 ? slot : nextLoad(this.route);
    const pending = done
      ? undefined
      : !have && lab && !bag.includes(part.word) && (slot?.index ?? -1) < 0
        ? part.word
        : !next && plan.needs.find((k) => labKeys.includes(k) && !bag.includes(k));
    const ready = wheelReady(bag);
    if (isPower(plan) && (ready || (this.preview && !pending))) {
      btn(this.foot, 'tb-key', '설계도로 돌아가기', () => this.actions.plans(plan), '설계도');
      btn(
        this.foot,
        'tb-key tb-launch',
        ready ? '수문 열고 놀이공원 불 켜기' : '두 모형으로 점등 시운전',
        () => this.actions.plans(plan, undefined, true),
        ready ? '수문 열고 불 켜기 ›' : '점등 시운전 ›',
      );
      return;
    }
    if (next || pending) btn(this.foot, 'tb-key', '설계도로 돌아가기', () => this.actions.plans(plan), '설계도');
    if (pending)
      btn(
        this.foot,
        'tb-key tb-launch',
        pending.split('/')[0] + ' 실험 열기',
        () => this.actions.plans(plan, pending),
        pending.split('/')[0] + ' 실험하기 ›',
      );
    else if (next) {
      const go = btn(this.foot, 'tb-key tb-launch', next.char + ' 행성으로 출발', () => this.actions.go(plan, next));
      const target = this.parts.find((t) => t.pair === next.pair)!;
      const badge = make(go, 'span', 'tb-letter', target.gloss + ' ');
      make(badge, 'b', '', next.char).style.color = tone(target);
      go.append(' 행성으로 ›');
    } else {
      const mate = plan.id === 'park' ? '발전 댐' : '관람차';
      if (isPower(plan) && done) {
        btn(this.foot, 'tb-key', '설계도로 돌아가기', () => this.actions.plans(plan), '설계도');
        btn(
          this.foot,
          'tb-key tb-launch',
          mate + ' 설계도 보기',
          () => this.actions.plans(projects.find((p) => p.id === (plan.id === 'park' ? 'dam' : 'park'))!),
          mate + ' 설계도 보기 ›',
        );
        return;
      }
      btn(
        this.foot,
        'tb-key tb-launch',
        '설계도로 돌아가기',
        () => this.actions.plans(plan),
        done
          ? '설계도에서 열차 타기 ›'
          : isPower(plan) && this.built.length === this.parts.length
            ? '마지막 조립 확인하기 ›'
            : '설계도로 돌아가기 ›',
      );
    }
  }

  private play(sequence: Part[], all = false, arrival = false, settled = false) {
    cancelStudy(this.frame);
    if (!sequence.length) return;
    let start = activityNow();
    const duration = all ? (sequence.length > 12 ? 1080 : 1380) : sequence.length > 1 ? 1650 : 2260;
    const visible = (step: number) =>
      all
        ? sequence.slice(0, step + 1)
        : sequence.length > 1
          ? this.built.filter((p) => !sequence.slice(step + 1).includes(p))
          : this.built;
    const moving = !this.reduced.matches;
    let last = -Infinity,
      index = -1,
      sounded = false,
      done = false;
    const present = (id: string) => this.built.some((p) => p.pair === id);
    const ambient = isPower(this.plan) || present('수水') || (present('전電') && present('력力'));
    const tick = (time: number) => {
      const age = Math.max(0, time - start);
      const step = moving ? Math.min(sequence.length - 1, Math.floor(age / duration)) : sequence.length - 1;
      const part = sequence[step];
      const animate = !settled && moving && this.built.includes(part);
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
        if (animate) playSound(this.built.length === this.parts.length ? 'win' : 'coin');
      }
      if (time - last >= (done ? 84 : 32) || !moving || (t === 1 && !ambient)) {
        last = time;
        this.art.draw(visible(step), part, t, moving ? age / 1000 : 0, this.steel);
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
      this.art.draw(visible(0), sequence[0], 0, 0, this.steel);
    }
    begin();
  }
  dispose() {
    cancelStudy(this.frame);
    this.el.remove();
  }
}
