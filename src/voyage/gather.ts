import { learningDay } from '../expedition';
import { labKeys } from './plans';
import { btn, make } from '../ui';
import { manifest, nextLoad, type Destination } from './cargo';
import { piecesFor, assemblyCargo, type BayVisit } from './powerParts';
import { progress, saved, terms, word } from './drawings';
import { keep } from './keep';
import type { Plan } from './plans';
import { playSound } from './sounds';
import './gather.css';

type Site = { root: string; gloss: string; color: string };
type Flight = (plan: Plan, item: Destination) => void;
export type Mission = { plan: Plan; item: Destination };
export class Gather {
  private ports: ReadonlyMap<string, Site[]>;
  private learned: () => ReadonlySet<string>;
  private depart: Flight;
  private back: (p: Plan) => void;
  private deliver: (visit:BayVisit)=>void;
  constructor(ports: ReadonlyMap<string, Site[]>, learned: () => ReadonlySet<string>, depart: Flight, back: (p: Plan) => void, deliver:(visit:BayVisit)=>void) {
    this.deliver = deliver;
    this.ports = ports;
    this.learned = learned;
    this.depart = depart;
    this.back = back;
  }
  route(plan: Plan) {
    const cargo=keep.json('cargo');
    return manifest(plan,this.ports,piecesFor(plan).length ? assemblyCargo(plan,cargo,saved(),progress()) : cargo,this.learned());
  }
  flyToPart(plan:Plan, item:Destination) {
    const target=this.route(plan).find(t=>t.id===item.id && !t.loaded && t.index>=0);
    if(target) this.depart(plan,target);
    else this.back(plan);
  }
  start(plan: Plan, here?: string) {
    const next = nextLoad(this.route(plan), here);
    if (next) this.depart(plan, next);
    else this.back(plan);
  }
  private badge(parent: HTMLElement, item: Destination) {
    const badge = make(parent, 'span', 'load-badge' + (item.loaded ? ' packed' : ''));
    const spot = this.ports.get(item.char)?.[item.index];
    if (item.loaded) make(badge, 'i', '', '✓');
    if (spot) make(badge, 'small', '', spot.gloss);
    make(badge, 'b', '', item.char).style.color = spot?.color ?? '#c2c9dc';
  }
  ticket(plan: Plan, host: HTMLElement, here?: string) {
    const items = this.route(plan);
    if (!items.length) return;
    const next = nextLoad(items, here);
    const loaded = items.filter((t) => t.loaded).length;
    const box = make(host, 'section', 'load-ticket');
    const bar = make(box, 'div', 'load-count');
    make(bar, 'b', '', loaded === items.length ? '글자를 다 담았어!' : loaded ? '글자 담기 이어 가기' : '글자를 담으러 갈까?');
    make(bar, 'span', '', loaded + ' / ' + items.length);
    if (next) {
      const chip = btn(box, 'load-depart', next.char + ' 행성으로 출발', () => this.depart(plan, next));
      this.badge(chip, next);
      chip.append(' 행성으로 출발  ›');
    } else if (loaded < items.length) {
      const pending = items.filter((t) => !t.loaded);
      const experiments = saved();
      const key =
        pending.find((t) => labKeys.includes(t.key) && !experiments.includes(t.key))?.key ??
        pending.sort((a, b) => (learningDay(a.key) || 400) - (learningDay(b.key) || 400))[0].key;
      const hint = make(box, 'small');
      word(hint, key);
      const day = learningDay(key);
      hint.append(
        labKeys.includes(key) ? ' 실험도 해 볼까?' : day ? ' 별은 ' + day + '일 차에서 만나!' : '의 뜻을 만나면 다시 출발하자!',
      );
    }
    if (loaded) {
      const bag = make(box, 'div', 'load-bag');
      for (const t of items) if (t.loaded) this.badge(bag, t);
    }
  }
  landed(card: HTMLElement, mission: Mission, current: () => boolean) {
    const { plan, item } = mission;
    const route = this.route(plan);
    const stop = route.find((t) => t.id === item.id);
    if (!stop || stop.index < 0) return false;
    card.className = 'voy-card voy-cargo';
    card.replaceChildren();
    const status = make(card, 'div', 'load-count');
    make(status, 'b', '', plan.title);
    const count = make(status, 'span');
    const line = make(card, 'div', 'load-title');
    this.badge(line, stop);
    line.append('  →  ');
    word(line, stop.key);
    make(card, 'p', 'load-detail', terms[stop.key][1]);
    const actions = make(card, 'div', 'load-steps');
    const back = () => this.back(plan);
    const render = () => {
      const list = this.route(plan);
      const loaded = list.filter((t) => t.loaded).length;
      count.textContent = loaded + ' / ' + list.length;
      actions.replaceChildren();
      if (!list.some((t) => t.id === item.id && t.loaded)) {
        btn(
          actions,
          'voy-button main',
          item.char + ' 글자 담기',
          () => {
            if (!current()) return;
            const old = keep.json('cargo');
            const bag = new Set<string>(Array.isArray(old) ? old : []);
            bag.add(item.id);
            keep.set('cargo', JSON.stringify([...bag].sort()), true);
            const part = piecesFor(plan).find(p => p.pair === item.pair);
            if (part) {
              this.deliver({plan,focus:[part.pair]});
              return;
            }
            playSound('win');
            line.classList.add('loaded');
            render();
          },
          item.char + ' 담기',
        );
      } else {
        line.querySelector('.load-badge')?.classList.add('packed');
        const next = nextLoad(list, item.char);
        const notice = make(
          actions,
          'strong',
          'load-ok',
          next ? '✓ 담았어! 다음은?' : loaded === list.length ? '✓ 글자를 다 담았어!' : '✓ 지금 갈 수 있는 곳은 다 다녀왔어!',
        );
        notice.setAttribute('role', 'status');
        if (next) {
          const go = btn(actions, 'voy-button main', next.char + ' 행성으로 출발', () => this.depart(plan, next));
          this.badge(go, next);
          go.append(' 행성으로  ›');
        }
      }
      btn(actions, 'voy-button', '설계도로 돌아가기', back, '설계도로 돌아가기');
    };
    render();
    card.hidden = false;
    card.scrollTop = 0;
    return true;
  }
}
