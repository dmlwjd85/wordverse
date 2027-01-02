// 콩별이의 차고. 비행선을 모으고, 튜닝하고, 꾸미고, 퀴즈로 연료를 채운다.
import './garage.css';
import { AssemblyBay, type BayActions } from './trainBay';
import { projects, type BayVisit } from './powerParts';
import { pixels, pixelBackground } from './pixels';
import { btn, make } from '../ui';
import { frames } from './atlas';
import { picture, repaint } from './shipArt';
import {
  engine, lamps, nextCost, noTune, paints, power, shipOf, ships, themes, stats, tuneCost, unlocked, type Look, type Ship, type Yard,
} from './fleet';
import { missed, nextAsk, refill, remember, type Ask, type Known, type Term } from './quiz';
import { askBoard, type Board } from './quizCard';
import { playSound } from './sounds';

export const rankNames = ['견습', 'F급', 'E급', 'D급', 'C급', 'B급', 'A급', 'S급', 'SS급', 'SSS급'];
export type Shop = {
  bay: BayActions;
  root: HTMLElement;
  yard: Yard;
  stars(): number;
  rank(): Promise<number>;
  candies(): number; // 쓸 수 있는 별사탕
  sound(): boolean;
  quiz(): { terms: Term[]; letters: Known[] };
  mascots(): { art: string; name: string }[];
  tails(parent: HTMLElement): void;
  save(): void; // 바뀐 배를 우주에 적용하고 저장한다
  leave(): void;
  explore(): void;
  visit(char: string, gloss: string): void; // 그 뜻의 글자별로 날아간다
  say(text: string, seconds?: number): void;
};
type Tab = 'fleet' | 'tune' | 'look' | 'fuel';
export const artOf = (ship: Ship) => (ship.id === 'boat' ? { front: 'boatF', back: 'boat' } : { front: ship.id + 'F', back: ship.id + 'B' });

// ───────── 배 그림 ─────────
export { picture, repaint } from './shipArt';
export async function paintShip(canvas: HTMLCanvasElement, art: string, look?: Look, dark = false) {
  const mark = (canvas.dataset.mark = art + JSON.stringify(look ?? '') + dark);
  const put = async (name: string, x: number, y: number, long: number, hue: number) => {
    const box = frames[name];
    if (!box) return;
    const image = await picture(box[4]).catch(() => undefined);
    if (!image || canvas.dataset.mark !== mark) return;
    const c = canvas.getContext('2d', { willReadFrequently: true })!, k = Math.min(long / box[2], long / box[3], 2);
    const small = document.createElement('canvas'), w = (small.width = Math.max(1, Math.round(box[2] * k))), h = (small.height = Math.max(1, Math.round(box[3] * k)));
    const s = small.getContext('2d', { willReadFrequently: true })!;
    s.imageSmoothingEnabled = false;
    s.drawImage(pixels(image, box), 0, 0, w, h);
    const dots = s.getImageData(0, 0, w, h);
    repaint(dots.data, hue);
    if (dark) for (let i = 0; i < dots.data.length; i += 4) dots.data.set([44, 48, 104], i);
    s.putImageData(dots, 0, 0);
    c.imageSmoothingEnabled = false;
    c.drawImage(small, Math.round(x - w / 2), Math.round(y - h / 2));
  };
  const first = frames[art];
  if (!first) return;
  await picture(first[4]).catch(() => undefined);
  if (canvas.dataset.mark !== mark) return;
  canvas.getContext('2d')!.clearRect(0, 0, canvas.width, canvas.height);
  const { width: w, height: h } = canvas;
  await put(art, w / 2, h / 2, Math.min(w, h) - 2, paints[look?.paint ?? 0].hue);
  if (look?.mascot && !dark && w > 180) await put(look.mascot, w * 0.84, h * 0.76, 68, 0);
}

export class Garage {
  private shop: Shop;
  private bay?: AssemblyBay;
  private el: HTMLElement;
  private stage: HTMLElement;
  private panel: HTMLElement;
  private tab: Tab = 'fleet';
  private theme: '전체' | keyof typeof themes = '전체';
  private rank = 1;
  private streak = 0;
  private asked: string[] = [];
  private ask?: Ask;
  private board?: Board;
  constructor(shop: Shop) {
    this.shop = shop;
    this.el = make(shop.root, 'section', 'voy-garage');
    this.el.setAttribute('aria-label', '콩별이의 차고');
    this.el.hidden = true;
    this.stage = make(this.el, 'div', 'vg-stage');
    this.panel = make(this.el, 'div', 'vg-side');
    // 차고 안에서 누르고 굴리는 것이 우주로 새어 나가지 않게 한다.
    for (const type of ['pointerdown', 'wheel', 'keydown'] as const) this.el.addEventListener(type, (e) => e.stopPropagation(), { passive: true });
  }
  get open() {
    return !this.el.hidden;
  }
  get ship() {
    return shipOf(this.shop.yard.ship);
  }
  /** 랭크는 계정에서 새로 읽는다. 확인하는 동안에는 견습으로 두고, 오면 바로 해금한다. */
  async checkRank() {
    const rank = await this.shop.rank().catch(() => 1);
    if (rank === this.rank) return;
    this.rank = rank;
    if (this.open) this.draw();
  }
  has(s: Ship) {
    return unlocked(s, this.rank, this.shop.stars());
  }
  /** 아직 축하하지 않은 새 비행선. */
  get fresh() {
    return ships.filter((s) => s.fleet !== 'first' && this.has(s) && !this.shop.yard.opened.includes(s.id));
  }
  show(tab: Tab | 'assembly' = 'fleet', visit?: BayVisit) {
    this.closeBay();
    if (tab === 'assembly' && visit) this.openBay(visit);
    this.tab = tab === 'assembly' ? 'fleet' : tab;
    this.el.hidden = false;
    if (!this.el.style.getPropertyValue('--garage-art')) pixelBackground(this.el, 'garage.webp', '--garage-art');
    this.shop.root.classList.add('parked');
    this.streak = 0;
    this.asked = [];
    this.ask = undefined;
    this.draw();
    void this.checkRank();
  }
  /** 다른 기기의 기록이 왔을 때 다시 그린다. 풀던 문제는 건드리지 않는다. */
  refresh() {
    if (!this.open) return;
    if (this.bay) return this.bay.refresh();
    if (this.tab === 'fuel') this.drawStage();
    else this.draw();
  }
  private closeBay() {
    this.bay?.dispose();
    this.bay=undefined;
    this.el.classList.remove('train-open');
  }
  private openBay(visit:BayVisit) {
    this.board?.stop();
    this.el.classList.add('train-open');
    this.el.scrollTop=0;
    this.bay=new AssemblyBay(this.el,this.shop.bay,()=>{
      this.closeBay();
      this.draw();
    },visit);
  }
  hide() {
    this.closeBay();
    this.board?.stop();
    this.el.hidden = true;
    this.shop.root.classList.remove('parked');
  }
  private tuneOf(s: Ship) {
    return (this.shop.yard.tune[s.id] ??= noTune());
  }
  private lookOf(s: Ship): Look {
    return (this.shop.yard.look[s.id] ??= { paint: 0, lamp: 0 });
  }
  private draw() {
    if (this.bay) return;
    this.drawStage();
    this.drawPanel();
  }
  private drawStage() {
    const { yard } = this.shop, s = this.ship, el = this.stage;
    el.replaceChildren();
    const head = make(el, 'header', 'vg-head');
    make(head, 'strong', '', '콩별이의 차고');
    const bays=make(head,'div','vg-bays');
    make(bays,'span','','조립실');
    projects.forEach((plan,i)=>btn(bays,'vg-train',plan.title+' 조립실 열기',()=>this.openBay({plan}),['수중 열차','발전 댐','관람차'][i]));
    make(head, 'span', 'vg-wallet', String(this.shop.candies())).setAttribute('aria-label', `별사탕 ${this.shop.candies()}개`);
    const look = this.lookOf(s), wrap = make(el, 'div', 'vg-ship');
    wrap.style.setProperty('--lamp', lamps[look.lamp].color);
    const canvas = make(wrap, 'canvas', '') as HTMLCanvasElement;
    canvas.width = 300;
    canvas.height = 232;
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', s.name);
    void paintShip(canvas, artOf(s).front, look);
    make(el, 'b', 'vg-name', s.name);
    make(el, 'p', 'vg-tale', s.tale);
    const fuel = make(el, 'div', 'vg-fuel');
    fuel.style.setProperty('--fuel', Math.round(yard.fuel * 100) + '%');
    make(fuel, 'i', '');
    make(fuel, 'span', '', `연료 ${Math.round(yard.fuel * 100)}%`);
    const row = make(el, 'div', 'vg-go');
    const ready = yard.fuel >= ready0;
    const go = btn(row, 'voy-button main', ready ? '우주로 출발하기' : '연료 채우러 가기', () => {
      if (!ready) {
        this.tab = 'fuel';
        return this.draw();
      }
      playSound('depart');
      this.shop.leave();
    }, ready ? '출발!' : '연료를 채우자');
    go.classList.add('vg-start');
    if (yard.fuel < 0.98 && ready) btn(row, 'voy-button', '연료 더 채우기', () => { this.tab = 'fuel'; this.draw(); }, '연료 채우기');
  }
  private drawPanel() {
    const el = this.panel;
    this.board?.stop();
    el.replaceChildren();
    const tabs = make(el, 'div', 'vg-tabs');
    const fresh = this.fresh.length;
    for (const [id, name] of [['fleet', '함대'], ['tune', '튜닝'], ['look', '꾸미기'], ['fuel', '연료 퀴즈']] as const) {
      const b = btn(tabs, 'voy-dot', name + ' 보기', () => {
        this.tab = id;
        this.drawPanel();
      }, id === 'fleet' && fresh ? `${name} · 새 배 ${fresh}` : name);
      b.setAttribute('aria-pressed', String(this.tab === id));
      b.style.setProperty('--spot', '#ffcf5c');
    }
    const box = make(el, 'div', 'vg-panel');
    if (this.tab === 'fleet') this.fleet(box);
    if (this.tab === 'tune') this.tuning(box);
    if (this.tab === 'look') this.looks(box);
    if (this.tab === 'fuel') this.fuel(box);
  }

  // ───────── 함대 ─────────
  private fleet(box: HTMLElement) {
    const stars = this.shop.stars();
    const filter = make(box, 'div', 'vg-themes');
    filter.setAttribute('role', 'group');
    filter.setAttribute('aria-label', '탈것 테마');
    for (const title of ['전체', ...Object.keys(themes)] as (typeof this.theme)[]) {
      const button = btn(filter, 'vg-theme', title, () => {
        this.theme = title;
        this.drawPanel();
        this.panel.querySelector<HTMLElement>('.vg-theme[aria-pressed=true]')?.focus({ preventScroll:true });
      }, title);
      button.setAttribute('aria-pressed', String(this.theme === title));
    }
    const shelf = (title: string, note: string, list: Ship[], more?: [string, () => void]) => {
      const head = make(box, 'div', 'vg-shelf');
      make(head, 'b', '', title);
      make(head, 'small', '', note);
      if (more) btn(head, 'voy-button', more[0], more[1], more[0]);
      const grid = make(box, 'div', 'vg-grid');
      for (const s of list) this.shipCard(grid, s);
    };
    if (this.theme !== '전체') {
      const list = themes[this.theme].map(shipOf);
      const open = list.filter(s => this.has(s)).length;
      shelf(this.theme + ' 탐험대', `지금 탈 수 있어 · ${open} / ${list.length}`, list);
      return;
    }
    shelf('곤충 탐험대', '처음부터 다섯 친구를 골라 탈 수 있어!', ships.filter(s => s.id.startsWith('bug')));
    const nextStar = ships.find((s) => s.fleet === 'star' && s.need > stars), nextHunt = ships.find((s) => s.fleet === 'hunter' && s.need > this.rank);
    shelf('별빛 함대', nextStar ? `모은 별 ${stars}개 · 다음 배까지 ${nextStar.need - stars}개` : `모은 별 ${stars}개 · 모두 모았어!`, ships.filter((s) => s.fleet === 'star' || s.id === 'boat'), nextStar && ['별 모으러 가기', () => this.shop.explore()]);
    shelf('캐치헌터 함대', nextHunt ? `지금 ${rankNames[this.rank - 1]} · 다음 배는 ${rankNames[nextHunt.need - 1]}` : `${rankNames[this.rank - 1]} · 모두 모았어!`, ships.filter((s) => s.fleet === 'hunter'), nextHunt && ['승급 시험 보러 가기', () => this.shop.explore()]);
  }
  private shipCard(grid: HTMLElement, s: Ship) {
    const { yard } = this.shop, open = this.has(s), fresh = open && s.fleet !== 'first' && !yard.opened.includes(s.id), mine = yard.ship === s.id;
    const why = s.fleet === 'hunter' ? `${rankNames[s.need - 1]}이 되면 열려` : `별 ${s.need}개면 열려`;
    // 캐치헌터 배는 랭크가 오르면 저절로 열리고, 별빛 배는 별이 모이면 눌러서 연다.
    const b = btn(grid, 'vg-card' + (open ? '' : ' locked') + (fresh ? ' fresh' : '') + (mine ? ' mine' : ''), s.name + (open ? (mine ? ', 타고 있는 배' : ' 타기') : ', ' + why), () => {
      if (!open) {
        playSound('empty');
        return this.shop.say(s.fleet === 'hunter' ? `캐치헌터 ${why}!` : `${s.need - this.shop.stars()}개만 더 모으면 돼!`, 2.2);
      }
      if (fresh) {
        yard.opened.push(s.id);
        playSound('win');
      } else playSound('catch');
      yard.ship = s.id;
      this.shop.save();
      const scroll = grid.parentElement!.scrollTop;
      this.draw();
      const panel = this.panel.querySelector<HTMLElement>('.vg-panel')!;
      panel.scrollTop = scroll;
      panel.querySelector<HTMLElement>('.vg-card.mine')?.focus({ preventScroll: true });
      if (fresh) this.celebrate(s);
    });
    const canvas = make(b, 'canvas', '') as HTMLCanvasElement;
    canvas.width = 144;
    canvas.height = 120;
    void paintShip(canvas, artOf(s).front, yard.look[s.id], !open);
    make(b, 'b', '', open ? s.name : '???');
    make(b, 'small', '', mine ? '타는 중' : fresh ? (s.fleet === 'star' ? '해금하기!' : '새로 열렸어!') : open ? '타기' : s.fleet === 'hunter' ? rankNames[s.need - 1] : '★ ' + s.need);
  }
  private celebrate(s: Ship) {
    const pop = make(this.el, 'div', 'vg-pop');
    make(pop, 'small', '', '새 비행선이 차고에 들어왔어!');
    make(pop, 'strong', '', s.name);
    window.setTimeout(() => pop.remove(), 2600);
  }

  // ───────── 튜닝 ─────────
  private tuning(box: HTMLElement) {
    const { yard } = this.shop, s = this.ship, t = this.tuneOf(s), p = power(s, t);
    make(box, 'p', 'vg-note', '별사탕으로 부품을 바꿔 달면 능력치가 올라. 부품은 배마다 따로야.');
    for (const st of stats) {
      const line = make(box, 'div', 'vg-stat'), level = t[st.id], cost = nextCost(level);
      make(line, 'b', '', st.name).title = st.about;
      const bar = make(line, 'div', 'vg-bar');
      bar.setAttribute('role', 'img');
      bar.setAttribute('aria-label', `${st.name} ${p[st.id].toFixed(1)}`);
      make(bar, 'i', '').style.width = (s.stat[st.id] / 13.5) * 100 + '%';
      make(bar, 'i', 'more').style.width = ((p[st.id] - s.stat[st.id]) / 13.5) * 100 + '%';
      make(line, 'small', '', `${st.part} ${level}단계`);
      const b = btn(line, 'voy-button', cost ? `${st.part} ${level + 1}단계로 바꾸기, 별사탕 ${cost}개` : `${st.part} 최고 단계`, () => {
        if (!cost) return;
        if (this.shop.candies() < cost) {
          playSound('empty');
          return this.shop.say(`별사탕이 ${cost - this.shop.candies()}개 모자라! 자율주행이나 미니게임에서 모아 보자.`, 2.4);
        }
        yard.spent += cost;
        t[st.id]++;
        playSound(t[st.id] === tuneCost.length ? 'win' : 'click');
        this.shop.save();
        this.draw();
      }, cost ? String(cost) : '최고');
      b.classList.toggle('candy', !!cost);
      b.disabled = !cost;
    }
    const gear = make(box, 'label', 'vg-gear');
    make(gear, 'b', '', '달리는 버릇');
    const slide = make(gear, 'input', '') as HTMLInputElement;
    Object.assign(slide, { type: 'range', min: '-2', max: '2', step: '1', value: String(yard.gear[s.id] ?? 0) });
    slide.setAttribute('aria-label', '아껴 달리기부터 힘껏 달리기까지');
    const ends = make(gear, 'span', '');
    make(ends, 'small', '', '아껴 달리기');
    make(ends, 'small', '', '힘껏 달리기');
    const tell = make(box, 'p', 'vg-note', '');
    const write = () => {
      const e = engine(s, t, Number(slide.value)), far = Math.round((e.tank / e.burn) * 52 / 60);
      tell.textContent = `가득 채우면 별 사이를 ${far}번쯤 오갈 수 있어. 부스터는 ${e.boost.toFixed(1)}배로 ${e.boostFor.toFixed(1)}초.`;
    };
    slide.oninput = () => {
      yard.gear[s.id] = Number(slide.value);
      write();
      playSound('clack');
      this.shop.save();
    };
    write();
  }

  // ───────── 꾸미기 ─────────
  private looks(box: HTMLElement) {
    const look = this.lookOf(this.ship);
    const set = (change: Partial<Look>) => {
      Object.assign(look, change);
      playSound('catch');
      this.shop.save();
      this.draw();
    };
    const row = (title: string, list: { name: string; color: string }[], now: number, choose: (i: number) => void) => {
      make(box, 'p', 'vg-title', title);
      const dots = make(box, 'div', 'voy-dots');
      list.forEach((o, i) => {
        const b = btn(dots, 'voy-dot', `${title} ${o.name}`, () => choose(i), o.name);
        b.style.setProperty('--spot', o.color);
        b.setAttribute('aria-pressed', String(i === now));
      });
    };
    row('배 색칠하기', paints, look.paint, (paint) => set({ paint }));
    row('등불 빛깔', lamps, look.lamp, (lamp) => set({ lamp }));
    this.shop.tails(box);
    make(box, 'p', 'vg-title', '마스코트 태우기');
    const list = this.shop.mascots();
    if (!list.length) make(box, 'p', 'vg-note', '우주에서 볼거리를 톡 눌러 도감에 담으면 여기서 배에 태울 수 있어.');
    const grid = make(box, 'div', 'vg-mascots');
    if (list.length) btn(grid, 'vg-pet', '마스코트 내리기', () => set({ mascot: undefined }), '없음').setAttribute('aria-pressed', String(!look.mascot));
    for (const m of list) {
      const b = btn(grid, 'vg-pet', m.name + ' 태우기', () => set({ mascot: m.art }));
      const c = make(b, 'canvas', '') as HTMLCanvasElement;
      c.width = c.height = 88;
      void paintShip(c, m.art);
      b.title = m.name;
      b.setAttribute('aria-pressed', String(look.mascot === m.art));
    }
  }

  // ───────── 연료 퀴즈 ─────────
  private fuel(box: HTMLElement) {
    const { yard } = this.shop;
    if (yard.fuel >= 0.995) {
      make(box, 'strong', 'vg-ask', '연료가 가득 찼어!');
      make(box, 'p', 'vg-note', yard.charged % 3 === 0 && yard.charged ? '벌써 여러 번 채웠네. 물 한 잔 마시고, 창밖 먼 곳을 보고 와도 우주는 기다려 줄게.' : '어떤 별로 떠나 볼까?');
      return this.onward(box);
    }
    const { terms, letters } = this.shop.quiz();
    this.ask ??= nextAsk(terms, letters, yard.miss, this.asked.slice(-12), this.shop.sound());
    const q = this.ask;
    if (!q) {
      make(box, 'strong', 'vg-ask', '낱말을 조금 더 배우면 퀴즈가 나와.');
      make(box, 'p', 'vg-note', '이번에는 그냥 채워 줄게!');
      btn(box, 'voy-button main', '연료 채우기', () => {
        yard.fuel = 1;
        this.shop.save();
        this.draw();
      }, '가득 채우기');
      return;
    }
    make(box, 'small', 'vg-note', Object.keys(yard.miss).includes(q.key) ? '지난번에 놓친 문제야. 이번에는!' : this.streak > 1 ? `${this.streak}문제 이어서 맞히는 중!` : '맞히면 연료가 쭉쭉 차!');
    this.board = askBoard(box, q, terms, {
      answered: (right) => {
        const before = yard.fuel;
        this.asked.push(q.key);
        yard.fuel = Math.min(1, before + refill(right, this.streak));
        this.streak = right ? this.streak + 1 : 0;
        remember(yard.miss, q.key, right);
        if (yard.fuel >= 0.995 && before < 0.995) yard.charged++;
        this.shop.save();
        this.drawStage();
        return `연료 +${Math.round((yard.fuel - before) * 100)}%`;
      },
      next: () => {
        this.ask = undefined;
        if (this.tab === 'fuel' && this.open) this.draw();
        if (yard.fuel >= 0.995) playSound('win');
      },
    });
  }
  /** 다 채운 뒤에 갈 곳. 헷갈린 글자는 그 별로, 새 배를 기다리면 새 낱말로 이어 준다. */
  private onward(box: HTMLElement) {
    const { terms } = this.shop.quiz(), lost = missed(this.shop.yard.miss, terms).slice(0, 6);
    if (lost.length) {
      make(box, 'p', 'vg-title', '헷갈렸던 글자별에 놀러 가기');
      const row = make(box, 'div', 'voy-dots');
      for (const { char, gloss } of lost) {
        const b = btn(row, 'voy-dot', `${gloss} ${char} 별로 가기`, () => this.shop.visit(char, gloss), `${gloss} ${char}`);
        b.style.setProperty('--spot', '#ffcf5c');
      }
    }
    const stars = this.shop.stars(), next = ships.find((s) => s.fleet === 'star' && s.need > stars);
    if (!next) return;
    const card = make(box, 'div', 'vg-next'), canvas = make(card, 'canvas', '') as HTMLCanvasElement;
    canvas.width = 144;
    canvas.height = 120;
    void paintShip(canvas, artOf(next).front, undefined, true);
    const text = make(card, 'div', '');
    make(text, 'b', '', `별 ${next.need - stars}개만 더 모으면 새 비행선!`);
    make(text, 'small', '', '365일 탐험에서 새 글자를 배우면 별이 늘고 우주도 넓어져.');
    btn(card, 'voy-button', '365일 탐험에서 새 낱말 배우기', () => this.shop.explore(), '새 낱말 배우기');
  }
}
/** 이만큼은 채워야 떠날 수 있다. */
export const ready0 = 0.2;
