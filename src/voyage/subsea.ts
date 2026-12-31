import './subsea.css';
import { activityNow, cancelStudy, studyFrame } from '../activity';
import { btn, make, colorWord } from '../ui';
import { wordRanks } from '../lexicon';
import { keep } from './keep';
import { Wheels } from './wheels';
import { playSound } from './sounds';
import { DockArt, type Scene } from './subseaArt';
import type { Voyage } from './voyage';

export const ports = [
  { char: '수', root: '水', title: '물 수', name: '방수 고무 띠', dock: '분수 항구' },
  { char: '중', root: '中', title: '속 중', name: '튼튼한 터널 벽', dock: '보물섬 항구' },
] as const;

export function progress() {
  const n = keep.json('subsea');
  return typeof n === 'number' && Number.isInteger(n) && n >= 0 && n <= 4 ? n : 0;
}

type Hooks = {
  meaning(index: number): { color: string; index: number };
  leave(): void;
};
const cues: Partial<Record<Scene, [number, string][]>> = {
  load: [
    [0.06, 'open'],
    [0.68, 'knock'],
    [1.12, 'zoom'],
    [2.36, 'thump'],
    [2.83, 'catch'],
  ],
  build: [
    [0.16, 'open'],
    [0.89, 'pop'],
    [1.58, 'zoom'],
    [2.33, 'thump'],
    [3.1, 'knock'],
    [3.78, 'plink'],
    [4.32, 'thump'],
    [5.05, 'knock'],
    [5.67, 'knock'],
    [6.2, 'plink'],
    [6.77, 'thump'],
    [7.38, 'coin'],
    [7.96, 'win'],
    [8.84, 'whistle'],
  ],
};
const duration = { load: 3.35, build: 9.7 };
const recipe = [
  [0, '두 재료를 열어 볼까?'],
  [0.9, '수압을 견딜 터널 벽을 세워!'],
  [2.28, '나무를 나란히 놓아 길을 만들고'],
  [3.73, '이음새에 방수 고무 띠를 쏙!'],
  [4.7, '바퀴를 달고'],
  [5.62, '객차와 기관차를 연결해!'],
  [7.26, '전력 연결! 콩별이도 탑승!'],
  [7.94, '반짝! 수중 열차 완성!'],
] as const;

export class Subsea {
  private sea: Voyage;
  private hooks: Hooks;
  private pop: HTMLDialogElement;
  private art: DockArt;
  private title: HTMLElement;
  private tip: HTMLElement;
  private step: HTMLElement;
  private actions: HTMLElement;
  private meter: HTMLElement;
  private manifest: HTMLElement[];
  private label: HTMLElement;
  private scene: Scene = 'plan';
  private stage = 0;
  private clock = 0;
  private last = 0;
  private raf = 0;
  private station = 0;
  private speed = 0;
  private extra: HTMLButtonElement;
  private cabin = false;
  private redo = false;
  private turbo = false;
  private wheels = new Wheels();
  private distance = 0;
  private whistle = -100;
  private compact = matchMedia('(prefers-reduced-motion: reduce)');
  constructor(sea: Voyage, hooks: Hooks) {
    this.sea = sea;
    this.hooks = hooks;
    // The glass pane remains modal while flying. The live WebGL world flies underneath.
    const pop = (this.pop = make(sea.root, 'dialog', 'subsea') as HTMLDialogElement);
    pop.setAttribute('aria-label', '수중 열차 공방');
    const canvas = make(pop, 'canvas', 'ss-art') as HTMLCanvasElement;
    this.art = new DockArt(canvas);
    const header = make(pop, 'div', 'ss-header');
    this.label = make(header, 'strong', 'ss-brand', '수중 열차');
    this.manifest = ports.map(({ name }, i) => {
      const cargo = make(header, 'span', 'ss-item');
      make(cargo, 'b', '', ports[i].char);
      make(cargo, 'span', '', i ? '터널 벽' : '고무 띠');
      cargo.setAttribute('aria-label', name);
      return cargo;
    });
    this.extra = btn(header, 'ss-view', '운전석', () => {
      if (this.scene === 'ride') {
        this.cabin = !this.cabin;
        this.extra.textContent = this.cabin ? '바깥 보기' : '운전석';
        this.extra.setAttribute('aria-label', this.extra.textContent);
        playSound('turn');
      } else {
        // Replaying the delivery never resets the child's unlocked train.
        this.redo = true;
        this.stage = 0;
        this.refresh();
        this.change('plan');
      }
    });
    btn(header, 'ss-exit', '우주로 돌아가기', () => this.stop(), '닫기');
    const banner = make(pop, 'div', 'ss-banner');
    banner.setAttribute('aria-live', 'polite');
    this.step = make(banner, 'span', 'ss-step');
    this.title = make(banner, 'h2', 'ss-title');
    const foot = make(pop, 'div', 'ss-base');
    this.tip = make(foot, 'div', 'ss-hint');
    this.tip.setAttribute('role', 'status');
    this.meter = make(make(foot, 'div', 'ss-progress'), 'i');
    this.actions = make(foot, 'div', 'ss-actions');
    pop.addEventListener('cancel', (e) => {
      e.preventDefault();
      this.stop();
    });
    for (const name of ['pointerdown', 'pointerup', 'wheel', 'keydown'])
      pop.addEventListener(name, (e) => e.stopPropagation());
  }
  get active() {
    return this.pop.open;
  }
  open(steel: boolean) {
    if (this.active) return;
    this.art.steel = steel;
    this.redo = false;
    this.stage = progress();
    const colors = ports.map((_, i) => this.hooks.meaning(i).color);
    this.art.prepare(this.sea.ship);
    this.pop.style.setProperty('--water', colors[0]);
    this.pop.style.setProperty('--inside', colors[1]);
    this.pop.showModal();
    this.refresh();
    this.change(this.stage === 4 ? 'ready' : this.stage === 3 ? 'dock' : 'plan');
    this.last = activityNow();
    this.raf = studyFrame(this.loop);
  }
  stop(restore = true) {
    if (!this.active) return;
    cancelStudy(this.raf);
    this.pop.close();
    this.sea.root.classList.remove('hauling');
    this.sea.stopFreight();
    this.sea.refit();
    if (restore) this.hooks.leave();
  }
  private refresh() {
    this.manifest.forEach((el, i) => el.classList.toggle('packed', this.stage > i));
    this.label.textContent = this.stage === 4 ? '수중 열차' : '열차 공방';
  }
  private save(n: number) {
    this.stage = n;
    if (!this.redo && progress() < n) keep.set('subsea', String(n), true);
    this.refresh();
  }
  private action(label: string, fn: () => void, main = true) {
    return btn(this.actions, main ? 'ss-go' : 'ss-alt', label, fn, label);
  }
  private fly() {
    this.sea.refit();
    this.station = this.stage;
    const i = this.stage === 1 ? 1 : 0;
    const mark = this.hooks.meaning(i);
    if (mark.index < 0) return this.stop();
    this.change('flight');
    this.sea.carry(ports[i].char, mark.index, this.stage);
  }
  private revealAt = 0;
  landed(char: string) {
    if (!this.active || this.scene !== 'flight' || char !== (this.station === 1 ? '중' : '수')) return false;
    if (this.station === 2) this.save(3);
    this.revealAt = activityNow() + (this.compact.matches ? 1 : 1650);
    this.pop.classList.add('ss-arrived');
    this.step.textContent = '목적지 도착';
    this.setTitle(this.station === 2 ? '분수 항구' : ports[this.station].title + ' 행성');
    return true;
  }
  private setTitle(title: string) {
    if (title.startsWith('수중 열차')) {
      this.title.replaceChildren();
      colorWord(this.title, '수중 열차', wordRanks('수중 열차', '水中列車'));
      this.title.append(title.slice('수중 열차'.length));
      return;
    }
    this.title.textContent = title;
    if (!/수중|물 수|속 중/.test(title)) return;
    this.title.replaceChildren();
    for (const c of title) {
      const el = make(this.title, 'span', '', c);
      if (c === '수' || c === '중') el.style.color = c === '수' ? 'var(--water)' : 'var(--inside)';
    }
  }
  private change(scene: Scene) {
    this.revealAt = 0;
    this.pop.classList.remove('ss-arrived');
    this.scene = scene;
    this.extra.hidden = scene !== 'ride' && scene !== 'ready';
    this.extra.textContent = scene === 'ride' ? '운전석' : '운반부터 다시';
    this.extra.setAttribute('aria-label', this.extra.textContent);
    this.cabin = false;
    this.pop.dataset.scene = scene;
    this.pop.dataset.port = String(this.station);
    this.sea.root.classList.toggle('hauling', scene === 'flight');
    this.sea.parked = scene !== 'flight';
    this.clock = 0;
    this.actions.replaceChildren();
    this.meter.style.width = '0%';
    const i = this.station === 1 ? 1 : 0,
      port = ports[i];
    const copy = (step: string, title: string, tip: string) => {
      this.step.textContent = step;
      this.setTitle(title);
      this.tip.textContent = tip;
    };
    if (scene === 'plan') {
      copy(
        '놀이동산 설계도  01',
        '수중 열차',
        this.stage ? '화물칸에 실은 재료가 기다리고 있어!' : '두 행성에서 재료를 싣고 오자!',
      );
      this.nextFlight();
    } else if (scene === 'flight') {
      copy(
        '화물선 비행 중',
        this.station === 2 ? '조립장으로 귀환' : port.title + ' 행성으로',
        this.station === 2 ? '두 재료를 싣고 분수 항구로 돌아가자!' : port.dock + '에서 ' + port.name + ' 싣기',
      );
    } else if (scene === 'port' || scene === 'load' || scene === 'cargo') {
      copy(
        i + 1 + ' / 2   ' + port.dock,
        port.title + ' 행성',
        scene === 'port'
          ? i
            ? '보물 상자 속에 튼튼한 터널 벽이 있어!'
            : '분수에서 방수 고무 띠를 찾았어!'
          : scene === 'load'
            ? '조심조심, 화물칸에 쏙!'
            : port.name + ' 싣기 완료!',
      );
      if (scene === 'port') this.action(port.name + ' 싣기', () => this.change('load'));
      if (scene === 'cargo') this.nextFlight();
    } else if (scene === 'dock') {
      copy('분수 항구  ·  조립장', '수중 열차 공방', '터널을 잇고 고무 띠로 틈을 막자!');
      this.action('조립 시작', () => this.change('build'));
    } else if (scene === 'build') {
      copy('조립 중', '수중 열차', '두 재료를 열어 볼까?');
    } else if (scene === 'ready') {
      copy('분수 항구  ·  1번 승강장', '수중 열차', '터널 안은 보송보송해! 같이 타 볼까?');
      this.action('조립 다시 보기', () => this.change('build'), false);
      this.action('열차 타기', () => this.change('ride'));
    } else if (scene === 'ride') {
      this.turbo = false;
      this.speed = 0;
      this.distance = 0;
      this.whistle = -100;
      playSound('whistle');
      copy('수중 열차  ·  운행 중', '산호 정원', '기적을 울려 바다 친구들을 불러 봐!');
      const horn = this.action(
        '기적 울리기',
        () => {
          if (this.clock - this.whistle < 0.65) return;
          this.whistle = this.clock;
          playSound('whistle');
        },
        false,
      );
      horn.setAttribute('aria-label', '기적 울리기');
      const throttle = this.action('더 빠르게', () => {
        this.turbo = !this.turbo;
        throttle.innerText = this.turbo ? '천천히' : '더 빠르게';
        throttle.setAttribute('aria-label', throttle.innerText);
        playSound(this.turbo ? 'zoom' : 'puff');
      });
      this.action('내리기', () => this.change('ready'), false);
    } else {
      copy('한 바퀴 완주', '분수 항구 도착', '내가 만든 열차가 바닷속을 한 바퀴 달렸어!');
      this.action('우주로', () => this.stop(), false);
      this.action('한 번 더 타기', () => this.change('ride'));
      playSound('arrive');
    }
    if (this.actions.firstChild)
      this.actions.querySelector<HTMLButtonElement>('.ss-go')?.focus({ preventScroll: true });
  }
  private nextFlight() {
    this.action(this.stage === 2 ? '조립장으로 돌아가기' : ports[this.stage].title + ' 행성으로', () => this.fly());
  }
  private loop = (time: number) => {
    if (!this.active) return;
    const dt = Math.min(0.1, Math.max(0, (time - this.last) / 1000));
    this.last = time;
    if (this.revealAt && time >= this.revealAt) this.change(this.station === 2 ? 'dock' : 'port');
    const scene = this.scene;
    if (scene !== 'flight') {
      const prev = this.clock;
      this.clock += dt * (this.compact.matches && (scene === 'build' || scene === 'load') ? 2 : 1);
      for (const [at, sound] of cues[scene] ?? []) if (prev < at && this.clock >= at) playSound(sound);
      if (scene === 'load' || scene === 'build') {
        const t = this.clock;
        if (scene === 'build')
          for (const [at, line] of recipe)
            if (prev < at && t >= at)
              this.tip.textContent = this.art.steel && at === 2.28 ? '나무 받침 위에 쇠 레일을 놓고' : line;
        this.meter.style.width = Math.min(100, (100 * t) / duration[scene]) + '%';
        if (t >= duration[scene]) {
          if (scene === 'build') {
            this.save(4);
            this.change('ready');
          } else {
            this.save(this.station + 1);
            this.change('cargo');
          }
        }
      } else if (scene === 'ride') {
        this.speed += ((this.turbo ? 1.85 : 1) - this.speed) * (1 - Math.exp(-dt * 3));
        this.distance += dt * this.speed;
        this.wheels.roll(dt * this.speed * 18);
        const at = this.distance;
        const place = at < 7 ? '산호 정원' : at < 14 ? '해파리 터널' : at < 21 ? '고래의 바다' : '분수 항구';
        if (this.title.textContent !== place) {
          this.title.textContent = place;
          this.tip.textContent =
            at < 14 ? '터널 위로 해파리가 둥실둥실!' : at < 21 ? '커다란 고래를 찾아봐!' : '곧 분수 항구에 도착해.';
          playSound(at < 14 ? 'plink' : at < 21 ? 'whale' : 'knock');
        }
        this.meter.style.width = Math.min(100, (at / 24) * 100) + '%';
        if (at >= 24) this.change('end');
      }
      this.art.draw(
        this.scene,
        this.clock,
        this.station,
        this.stage,
        this.distance,
        this.clock - this.whistle,
        this.compact.matches,
        this.cabin,
      );
    }
    this.raf = studyFrame(this.loop);
  };
}
