import './workshop.css';
import { assemblyStage, labPair } from './trainParts';
import { labPieces, isPower, type BayVisit } from './powerParts';
import './invent.css';
import { Fair, parkButton, beyond } from './fair';
import { demonstrate } from './fairArt';
import { parts, clamp, wheelReady } from './power';
import { pixelModel } from './pixelModel';
import { launchBoat } from './boat';
import { combineBench, buildChallenge, catalog } from './invent';
import { fieldOf, levels, level, canMake, nextPartner } from './plans';
import { activityNow, cancelStudy, studyFrame } from '../activity';
import { learningDay } from '../expedition';
import { btn, colorWord, make } from '../ui';
import { wordRanks } from '../lexicon';
import { saved, terms, namePlan, word, serial, progress } from './drawings';
import { keep } from './keep';
import { DockArt } from './subseaArt';
import { playSound } from './sounds';
import type { Voyage } from './voyage';
import {
  depthKey,
  sealKey,
  railKey,
  labKeys,
  train,
  plans,
  readWorkshop,
  ready,
  knows,
  trainAccess,
  type Plan,
} from './plans';

const roles: Record<string, string> = {
  '수중/물': '물속에 길을 내자. 바다 밑에 터널을 놓으면 안쪽은 마른 길이 돼.',
  '열차/줄': '여러 칸의 차를 줄줄이 이어 사람을 태워. 다른 뜻의 ‘열’이나 ‘차’로는 만들 수 없어.',
  '전력/전기': '전선에서 전기를 받아 모터를 돌려. 모터가 바퀴를 굴려 줘.',
  '목재/나무': '가벼운 모형 열차가 달릴 나무 선로를 깔아. 실제 큰 열차는 튼튼한 쇠 길로 달려.',
  [depthKey]: '깊어질수록 물이 더 세게 눌러. 터널의 튼튼한 벽으로 그 힘을 견뎌야 해.',
  [sealKey]: '터널 조각 사이에 고무 띠를 꼭 끼워 물이 새는 걸 막아.',
  [railKey]: '나무 선로 위에 튼튼한 쇠 레일을 나란히 달아. 나무는 아래에서 레일을 받쳐 줘.',
};
type Controls = {
  bay: (visit:BayVisit)=>void;
  ticket: (p: Plan, left: HTMLElement) => void;
  learned: () => ReadonlySet<string>;
  day: () => number;
  pilot?: () => boolean;
  start: (steel: boolean, stage:number) => void;
  study: () => void;
  portrait: (p: HTMLElement, id: string, width: number) => void;
  leave: () => void;
  flight: () => void;
};
function collect(id: string) {
  const old = saved();
  if (old.includes(id)) return;
  keep.set('workshop', JSON.stringify(readWorkshop([...old, id])), true);
  playSound('win');
}
export class Workshop {
  private pop: HTMLDialogElement;
  private sea: Voyage;
  private hooks: Controls;
  private page: Plan | undefined = train;
  private bench = false;
  private fair?: Fair;
  private demo?: HTMLCanvasElement;
  private shown = -1;
  private filters = { mode: '전체', tier: 0 };
  private scene: 'look' | 'craft' | 'built' | 'boat' = 'look';
  private selected = '';
  private lab = '';
  private step = 0;
  private feedback = '';
  private options: string[] = [];
  private canvas?: HTMLCanvasElement;
  private art?: DockArt;
  private frame = 0;
  private stamp = 0;
  private upgradeAt = -Infinity;
  private labAt = -Infinity;
  private reduced = matchMedia('(prefers-reduced-motion: reduce)');
  constructor(sea: Voyage, hooks: Controls) {
    this.sea = sea;
    this.hooks = hooks;
    this.pop = make(sea.root, 'dialog', 'wv-plans') as HTMLDialogElement;
    this.pop.setAttribute('aria-label', '설계도 도감');
    this.pop.addEventListener('cancel', (e) => {
      e.preventDefault();
      this.close();
    });
    for (const name of ['pointerdown', 'pointerup', 'wheel', 'keydown'])
      this.pop.addEventListener(name, (e) => e.stopPropagation());
  }
  get active() {
    return this.pop.open;
  }
  open(plan?: Plan, found = false, lab?:string, light=false) {
    if (this.active) return;
    if (!plan) this.filters = { mode: '전체', tier: 0 };
    this.sea.parked = true;
    this.upgradeAt = -Infinity;
    this.canvas = document.createElement('canvas');
    this.canvas.width = 704;
    this.canvas.height = 360;
    this.art = new DockArt(this.canvas);
    this.art.prepare(this.sea.ship);
    this.go(plan);
    if(lab && plan && plan.needs.includes(lab) && labKeys.includes(lab))this.beginExperiment(lab);
    if (found) {
      const label = this.pop.querySelector('.bp-head strong')!;
      label.textContent = '✦ 설계도 발견!';
      label.className = 'bp-found';
    }
    this.pop.showModal();
    if(light && plan && isPower(plan)) this.enterFair(false,false,true);
    this.stamp = 0;
    this.frame = studyFrame(this.animate);
  }
  close(restore = true) {
    if (!this.active) return;
    cancelStudy(this.frame);
    this.fair = undefined;
    this.pop.classList.remove('fair-mode');
    this.demo = undefined;
    this.pop.close();
    this.pop.replaceChildren();
    this.canvas = undefined;
    this.art = undefined;
    this.sea.parked = false;
    this.sea.refit();
    if (restore) this.hooks.leave();
  }
  refresh() {
    if (this.active && !this.bench && !this.fair && this.scene === 'look' && !this.lab) this.render();
  }
  private enterFair = (car = false, lake = false, light=false) => {
    const page = this.page,
      bench = this.bench;
    this.fair = new Fair(
      this.pop,
      this.sea,
      this.hooks.pilot?.() ?? false,
      (p) => this.go(p),
      () => this.go(page, bench),
      () => this.close(),
      car === true,
      lake,
      light,
    );
    this.pop.querySelector<HTMLButtonElement>('.fair-actions button')?.focus({ preventScroll: true });
  };
  private go(p?: Plan, bench = false) {
    this.fair = undefined;
    this.pop.classList.remove('fair-mode');
    this.bench = bench;
    this.scene = 'look';
    this.page = p;
    this.lab = '';
    this.feedback = '';
    const got = saved();
    this.selected = p?.needs.find((k) => !knows(k, this.hooks.learned(), got)) ?? p?.needs[0] ?? '';
    this.render();
    this.pop.scrollTop = 0;
  }
  private animate = (now: number) => {
    if (!this.active) return;
    if (this.fair) this.fair.frame(now);
    else if (this.demo?.isConnected && this.lab) {
      this.stamp = now;
      const f = this.step === 0 ? 0 : this.reduced.matches || this.step === 2 ? 1 : clamp((now - this.labAt) / 1700);
      if (this.shown !== f) {
        demonstrate(this.demo, this.lab, f);
        this.shown = f;
      }
      if (f === 1 && this.step === 1) {
        collect(this.lab);
        this.step = 2;
        this.render();
      }
    } else if (this.art && this.canvas?.isConnected && (!this.reduced.matches || now - this.stamp >= 110)) {
      this.stamp = now;
      const time = this.reduced.matches ? 0 : now / 1000;
      const depth = this.step ? (this.reduced.matches ? 1 : Math.min(1, (now - this.labAt) / 550)) : 0;
      this.art.diagram(
        this.lab === depthKey ? 'depth' : this.lab === sealKey ? 'seal' : 'train',
        time,
        this.lab === depthKey ? depth : this.step ? 1 : 0,
        progress() === 4,
        this.reduced.matches ? 1 : Math.min(1, (now - this.upgradeAt) / 1300),
      );
    }
    this.frame = studyFrame(this.animate);
  };
  private render() {
    const before = this.pop.scrollTop;
    const focus = this.pop.querySelector('button:focus')?.getAttribute('aria-label');
    this.pop.replaceChildren();
    const head = make(this.pop, 'div', 'bp-head');
    if (this.lab) btn(head, 'bp-nav', '설계도로 돌아가기', () => this.go(this.page), '‹ 설계도');
    else if (this.page || this.bench) btn(head, 'bp-nav', '설계도 전체 보기', () => this.go(), '‹ 전체 도감');
    else btn(head, 'bp-nav', '수중 열차 설계도', () => this.go(train), '수중 열차');
    make(
      head,
      'strong',
      '',
      this.lab
        ? '과학 실험실'
        : this.bench
          ? '원리 조합실'
          : this.page
            ? '설계도 ' + serial(this.page)
            : '설계도 도감 · ' + plans.length,
    );
    btn(head, 'bp-nav', '도감 닫기', () => this.close(), '닫기');
    if (this.page === train && !this.lab) parkButton(this.pop, this.enterFair);
    if (this.scene === 'boat' && this.page?.id === 'boat') {
      launchBoat(this.pop, () => {
        this.scene = 'built';
        this.render();
        this.pop.scrollTop = 0;
      });
      this.pop.scrollTop = 0;
      return;
    }
    if(!this.bench&&!this.page){
      btn(this.pop,'bp-nav ff-again','첫 비행 체험',()=>{
        this.close(false);
        this.hooks.flight();
      },'✦ 첫 비행  ·  종이배와 수중 열차 체험  ›');
    }
    if (this.bench) combineBench(this.pop, (p) => this.go(p), this.enterFair, this.page);
    else if (!this.page)
      catalog(
        this.pop,
        this.filters,
        this.hooks.learned(),
        this.hooks.day(),
        this.hooks.portrait,
        (p) => this.go(p),
        (key) => {
          this.go(train);
          this.beginExperiment(key);
        },
        () => this.go(undefined, true),
        () => this.go(),
        this.enterFair,
      );
    else {
      const layout = make(this.pop, 'div', 'bp-layout');
      const left = make(layout, 'div', 'bp-sketch');
      const title = make(left, 'h2');
      const p = this.page;
      if (this.lab) {
        word(title, this.lab);
        title.append(' 실험');
      } else if (p === train) {
        word(title, train.needs[0]);
        title.append(' ');
        word(title, train.needs[1]);
      } else namePlan(title, p);
      const drawing = make(left, 'div', 'bp-picture');
      if (parts[this.lab]) {
        const c = (this.demo = document.createElement('canvas'));
        c.width = 196;
        c.height = 104;
        this.shown = -1;
        drawing.append(c);
        demonstrate(c, this.lab, this.step === 2 ? 1 : 0);
      } else if (p === train || this.lab) {
        drawing.append(this.canvas!);
        this.art!.steel = trainAccess(this.hooks.learned(), saved(), progress()).steel;
        make(
          drawing,
          'small',
          'bp-tag',
          this.lab
            ? this.lab === depthKey
              ? this.step
                ? '깊은 곳'
                : '얕은 곳'
              : this.step
                ? '이음새를 막았어'
                : '물이 새고 있어'
            : progress() === 4
              ? this.art!.steel
                ? '철로 · 완성'
                : '나무 선로 · 완성'
              : '모형 · 단면도',
        );
      } else if (p.kit) {
        const c = pixelModel(drawing, p.id, 258);
        make(drawing, 'small', 'bp-tag', fieldOf(p) + ' · ' + levels[level(p)] + ' ' + level(p) + '단계');
        if (this.scene !== 'look') {
          buildChallenge(
            p,
            left,
            make(layout, 'div', 'bp-panel'),
            c,
            this.scene === 'built',
            () => {
              if (!saved().includes('card:' + p.id) && !canMake(p, this.hooks.learned(), saved(), this.hooks.day()))
                return false;
              collect('card:' + p.id);
              this.scene = 'built';
              return true;
            },
            () => this.go(p),
            (next) => this.go(next),
            () => nextPartner(p, this.hooks.learned(), saved(), this.hooks.day()),
            () => { this.scene = 'boat'; this.render(); },
            () => this.go(p, true),
            () => this.enterFair(p.id === 'ev', p.id === 'reservoir', isPower(p) && wheelReady(saved())),
          );
          this.pop.scrollTop = 0;
          return;
        }
      } else {
        this.hooks.portrait(drawing, p.art, 146);
        make(drawing, 'small', 'bp-tag', saved().includes('card:' + p.id) ? '수집 완료' : '다음 놀이 설계도');
      }
      const right = make(layout, 'div', 'bp-panel');
      if (parts[this.lab]) this.demonstration(left, right);
      else if (this.lab) this.experiment(left, right);
      else this.details(p, left, right);
    }
    this.pop.scrollTop = before;
    if (this.pop.open) {
      const buttons = Array.from(this.pop.querySelectorAll('button'));
      (
        buttons.find((b) => focus && b.getAttribute('aria-label') === focus) ??
        this.pop.querySelector<HTMLButtonElement>('.bp-main:enabled') ??
        buttons[0]
      )?.focus({ preventScroll: true });
    }
  }
  private details(p: Plan, left: HTMLElement, right: HTMLElement) {
    const got = saved(),
      learned = this.hooks.learned(),
      stage = progress();
    const available = ready(p, learned, got);
    const access = trainAccess(learned, got, stage);
    const done = p === train ? stage === 4 : got.includes('card:' + p.id);
    make(left, 'p', 'bp-question', done && p === train ? p.play : p.question);
    if (!done && !(p === train && access.canStart)) this.hooks.ticket(p, left);
    if (p === train || isPower(p)) btn(left,'bp-nav bp-bay','차고의 '+p.title+' 조립실 열기',()=>this.hooks.bay({plan:p}),'차고에서 조립한 모습 보기 ›');
    const top = make(right, 'div', 'bp-row');
    make(top, 'strong', '', '낱말 별');
    make(top, 'b', '', p.needs.filter((k) => knows(k, learned, got)).length + ' / ' + p.needs.length);
    const list = make(right, 'div', 'bp-needs');
    for (const k of p.needs) {
      const known = knows(k, learned, got),
        lab = labKeys.includes(k);
      const label = k.split('/')[0];
      const button = btn(
        list,
        'bp-word' + (known ? ' got' : '') + (lab && !known ? ' try' : ''),
        label + (lab ? ' 실험' : ' 뜻과 획득 경로'),
        () => {
          this.selected = k;
          if (lab) this.beginExperiment(k);
          else this.render();
        },
      );
      button.setAttribute('aria-pressed', String(k === this.selected));
      const line = make(button, 'b');
      make(line, 'i', '', known ? '★' : '☆');
      word(line, k);
      make(button, 'small', '', known ? (lab ? '다시 실험' : '획득') : lab ? '실험하기' : learningDay(k) + '일차');
    }
    const note = make(right, 'div', 'bp-note');
    if (p === train) {
      const k = this.selected;
      const name = make(note, 'b');
      word(name, k);
      name.append(' · ' + terms[k][1]);
      make(note, 'p', '', roles[k]);
      if (labKeys.includes(k))
        btn(note, 'bp-link', k.split('/')[0] + ' 실험 열기', () => this.beginExperiment(k), '실험하기 ›');
      else this.hanja(note, k);
      this.track(right, access);
    } else {
      const label = make(note, 'b');
      word(label, this.selected);
      label.append(' · ' + terms[this.selected][1]);
      this.hanja(note, this.selected);
      if (!p.kit || done) make(note, 'p', '', p.build);
      if (!p.kit) make(right, 'p', 'bp-idea', '완성 후 놀이 구상 · ' + p.play);
    }
    beyond(p, right, (other) => this.go(other));
    const actions = make(left, 'div', 'bp-actions');
    if (['dam', 'park'].includes(p.id)) parkButton(actions, this.enterFair);
    if (p.id === 'reservoir' || p.id === 'dam')
      btn(actions, 'bp-nav', '저수지로 가기', () => this.enterFair(false, true), '저수지로 가기 ›');
    if (p.id === 'ev' && done)
      btn(actions, 'bp-main', '전기자동차 주행', () => this.enterFair(true), '충전소에서 출발하기 ›');
    if (p.kit && (done || canMake(p, learned, got, this.hooks.day()))) {
      const text = done ? p.kit.action : '조립 시작하기';
      btn(
        actions,
        'bp-main',
        text,
        () => {
          this.scene = done ? (p.id === 'boat' ? 'boat' : 'built') : 'craft';
          this.render();
        },
        text + '  ›',
      );
      if (done) {
        btn(
          actions,
          'bp-nav',
          '다시 조립하기',
          () => {
            this.scene = 'craft';
            this.render();
          },
          '다시 조립하기',
        );
        btn(actions, 'bp-nav', '원리 조합실 열기', () => this.go(undefined, true), '원리 조합실  ›');
      } else make(actions, 'small', '', '조립은 모두 ' + level(p) + '단계야!');
    } else if (p === train && access.canStart) {
      const assembly = assemblyStage(stage,keep.json('cargo'),got);
      const text = ['재료 실으러 가기', '재료 더 싣기', '조립장으로', '조립 시작하기', '완성한 열차 타기'][assembly];
      btn(
        actions,
        'bp-main',
        text,
        () => {
          const now = trainAccess(this.hooks.learned(), saved(), progress());
          if (!now.canStart) return this.refresh();
          this.close(false);
          this.hooks.start(now.steel, assemblyStage(progress(),keep.json('cargo'),saved()));
        },
        text,
      );
    } else if (!p.kit && p !== train && (available || done)) {
      const text = done ? '다른 설계도 보기' : '설계도 도감에 담기';
      btn(
        actions,
        'bp-main',
        text,
        () => {
          if (done) return this.go();
          if (ready(p, this.hooks.learned(), saved())) collect('card:' + p.id);
          this.render();
        },
        text,
      );
    } else {
      if (
        p.kit?.parents.length &&
        (!got.includes('found:' + p.id) || p.kit.parents.some((id) => !got.includes('card:' + id)))
      ) {
        const parents = p.kit.parents.map((id) => plans.find((q) => q.id === id)!);
        make(actions, 'small', '', parents.map((v) => v.title).join(' + ') + '에서 배운 원리를 이어 봐!');
        for (const parent of parents.filter((v) => !got.includes('card:' + v.id)))
          btn(actions, 'bp-nav', parent.title + ' 조립', () => this.go(parent), parent.title + ' 살펴보기 ›');
        btn(actions, 'bp-main', '원리 조합실 열기', () => this.go(undefined, true), '원리 조합실 ›');
        return;
      }
      const pending = p.needs.find((k) => labKeys.includes(k) && !got.includes(k));
      const missing = p.needs.find((k) => !labKeys.includes(k) && !learned.has(k));
      const text = pending ? pending.split('/')[0] + ' 실험하기' : '낱말 탐험으로';
      btn(
        actions,
        'bp-main',
        text,
        () => {
          if (pending) this.beginExperiment(pending);
          else {
            this.close(false);
            this.hooks.study();
          }
        },
        text,
      );
      const tip = make(actions, 'small');
      if (p.kit && p.kit.day > this.hooks.day() && !pending)
        tip.textContent = p.kit.day + '일 차부터 조립할 수 있어!';
      else if (!pending && missing) {
        word(tip, missing);
        tip.append(' 별은 ' + learningDay(missing) + '일차에서 만나!');
      } else
        tip.textContent = p === train ? '여섯 별을 모으면 조립이 열려!' : '낱말 별을 다 모으면 도감에 담을 수 있어.';
    }
  }
  private hanja(parent: HTMLElement, key: string) {
    const label = key.split('/')[0] + ' 한자 보기';
    const b = btn(
      parent,
      'bp-link',
      label,
      () => {
        b.textContent = b.textContent === '한자 보기' ? terms[key][0] : '한자 보기';
        b.setAttribute('aria-label', b.textContent === '한자 보기' ? label : b.textContent + ' 닫기');
      },
      '한자 보기',
    );
  }
  private track(parent: HTMLElement, a: ReturnType<typeof trainAccess>) {
    const row = make(parent, 'div', 'bp-rail');
    const label = make(row, 'span');
    word(label, railKey);
    label.append(
      a.steel
        ? ' · 쇠 레일 장착 완료'
        : a.canUpgrade
          ? ' · 나무 선로를 바꿔 볼까?'
          : this.hooks.learned().has(railKey)
            ? ' · 열차를 완성하면 쇠 레일을 달 수 있어!'
            : ' · 28일차에 모아서 나무 선로를 바꿔 봐!',
    );
    if (a.canUpgrade)
      btn(
        row,
        'bp-up',
        '철로로 업그레이드',
        () => {
          if (!trainAccess(this.hooks.learned(), saved(), progress()).canUpgrade) return;
          collect('steel');
          this.upgradeAt = activityNow();
          this.render();
        },
        '철로로 업그레이드',
      );
  }

  private beginExperiment(key: string) {
    this.lab = key;
    this.step = 0;
    this.feedback = '';
    this.options = key === depthKey ? ['얕은 물', '깊은 물'] : ['틈을 막아', '수압을 없애'];
    if (Math.random() < 0.5) this.options.reverse();
    this.render();
    this.pop.scrollTop = 0;
  }
  private demonstration(left: HTMLElement, right: HTMLElement) {
    const k = this.lab,
      [, meaning, act, see, question, answer] = parts[k];
    const card = make(right, 'div', 'bp-test');
    make(left, 'p', 'bp-question', this.step === 2 ? see : meaning);
    if (!this.step) {
      make(card, 'h3', '', question);
      btn(
        right,
        'bp-main',
        act,
        () => {
          this.step = 1;
          this.labAt = activityNow();
          this.render();
          playSound('click');
        },
        act + '  ›',
      );
    } else if (this.step === 1) make(card, 'h3', '', '작동 중…');
    else {
      const h = make(card, 'h3', '', '★ ');
      word(h, k);
      h.append(' 발견!');
      const more = make(card, 'details');
      make(more, 'summary', '', question);
      make(more, 'p', '', answer);
      this.hanja(card, k);
      const plan=this.page;
      if (plan && isPower(plan)) {
        const focus=labPieces(plan,k);
        if (focus.length) btn(right,'bp-main',k.split('/')[0]+' 글자 조립하기',()=>this.hooks.bay({plan,focus}),'차고에서 '+focus.map(pair=>pair[0]).join(' · ')+' 조립하기 ›');
      }
      this.nextLab(right);
    }
  }
  private nextLab(right: HTMLElement) {
    const more = this.page?.needs.find((k) => labKeys.includes(k) && !saved().includes(k));
    if (more)
      btn(right, 'bp-main', '다음 실험', () => this.beginExperiment(more), more.split('/')[0] + ' 실험으로 ›');
    btn(right, more ? 'bp-nav' : 'bp-main', '설계도로 돌아가기', () => this.go(this.page), '설계도로 돌아가기');
    btn(right, 'bp-link', '실험 다시 보기', () => this.beginExperiment(this.lab), '실험 다시 보기');
  }
  private experiment(left: HTMLElement, right: HTMLElement) {
    const pressure = this.lab === depthKey;
    const won = this.step === 2;
    make(
      left,
      'p',
      'bp-question',
      pressure
        ? this.step
          ? '화살표가 길어졌어. 더 세게 눌러!'
          : '화살표는 물이 누르는 힘을 보여 줘.'
        : this.step
          ? '물은 안 새도 누르는 힘은 그대로야!'
          : '이음새로 물이 똑똑 떨어져.',
    );
    const card = make(right, 'div', 'bp-test');
    make(card, 'small', '', won ? '실험 성공' : this.step ? '② 발견한 원리' : '① 직접 해 보기');
    const title = make(card, 'h3');
    if (won) {
      make(title, 'span', 'bp-won', '★ ');
      word(title, this.lab);
      title.append(' 별 획득!');
      const hint = make(card, 'p', 'bp-gloss');
      const tones = wordRanks(this.lab.split('/')[0], terms[this.lab][0]);
      const meanings = pressure ? ['물', '누를'] : ['막을', '물'];
      for (const [i, ch] of [...this.lab.split('/')[0]].entries()) {
        hint.append((i ? '　' : '') + meanings[i] + ' ');
        colorWord(hint, ch, [tones[i]]);
      }
      make(card, 'p', '', roles[this.lab]);
      const part=labPair(this.lab);
      if (part && this.page===train)
        btn(right,'bp-main',part[0]+' 조립 보러 가기',()=>this.hooks.bay({plan:train,focus:[part]}),'차고에서 '+(pressure?'보강 고리':'고무 띠')+' 조립하기 ›');
      this.hanja(card, this.lab);
      const more = this.page?.needs.find((k) => labKeys.includes(k) && !saved().includes(k));
      if (more)
        btn(right, 'bp-main', '다음 실험', () => this.beginExperiment(more), more.split('/')[0] + ' 실험으로');
      btn(
        right,
        more ? 'bp-nav' : 'bp-main',
        this.page === train ? '열차 설계도로' : '설계도로 돌아가기',
        () => this.go(this.page),
        '설계도로 돌아가기',
      );
      return;
    }
    const hints = make(card, 'p', 'bp-feedback', this.feedback);
    hints.setAttribute('role', 'status');
    const choices = make(right, 'div', 'bp-choices');
    if (!this.step) {
      title.textContent = pressure ? '잠수창을 더 깊이 내려 볼까?' : '고무 띠를 어디에 끼울까?';
      const label = pressure ? '더 깊이 내리기' : '벽 사이 틈에';
      if (!pressure)
        btn(
          choices,
          'bp-nav',
          '바닥에 놓기',
          () => {
            playSound('knock');
            this.feedback = '바닥은 젖어도 괜찮아. 물이 처음 새는 곳을 찾아봐.';
            this.render();
          },
          '바닥에 놓기',
        );
      btn(
        choices,
        pressure ? 'bp-main' : 'bp-nav',
        label,
        () => {
          this.step = 1;
          this.feedback = '';
          this.labAt = activityNow();
          playSound('zoom');
          this.render();
        },
        label,
      );
    } else {
      title.textContent = pressure ? '같은 크기의 창을 더 세게 누르는 곳은?' : '고무 띠가 물을 어떻게 막았지?';
      this.options.forEach((answer) =>
        btn(
          choices,
          'bp-nav',
          answer,
          () => {
            if (answer !== (pressure ? '깊은 물' : '틈을 막아')) {
              this.feedback = pressure
                ? '더 깊이 내려갔을 때 화살표가 길어졌어.'
                : '물은 아직 벽을 누르고 있어. 고무 띠가 있는 곳을 봐!';
              playSound('knock');
              this.render();
              return;
            }
            collect(this.lab);
            this.step = 2;
            this.render();
          },
          answer,
        ),
      );
      btn(right, 'bp-link', '실험 다시 보기', () => this.beginExperiment(this.lab), '실험 다시 보기');
    }
  }
}
