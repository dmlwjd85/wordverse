import { make, btn, colorWord } from '../ui';
import { wordRanks } from '../lexicon';
import { activityNow } from '../activity';
import { playSound } from './sounds';
import { namePlan, saved, progress } from './drawings';
import { plans, assembled, type Plan } from './plans';
import { parts, techWords, clamp, fairSteps, phaseFor, litAt, rideAt, rideTime, wheelReady } from './power';
import { ParkPicture, drawReservoir } from './fairArt';
import { emptyLake, routeWater, waterActions, waterFrame, waterTime, type WaterMove, type Outlet } from './reservoir';
import { pixelModel } from './pixelModel';
import type { Voyage } from './voyage';
import { fadeView } from './viewFade';
import './fair.css';

const plan = (id: string) => plans.find((p) => p.id === id)!;
const say = (p: HTMLElement, s: string) => {
  const h = techWords[s];
  if (h) colorWord(p, s, wordRanks(s, h));
  else p.append(s);
};
const phases = ['수문', '발전', '송전', '점등', '회전'];
const clues: Record<string, string> = {
  관개: '논이나 밭에 물을 대는 일',
  만수: '정해진 높이까지 물이 가득 찬 상태',
  발전: '다른 형태의 에너지를 전기 에너지로 바꾸는 일',
  수차: '물의 힘으로 돌아가는 바퀴',
  점등: '등에 불을 켜는 일',
  탑승: '탈것에 올라타는 일',
  상승: '위로 올라가는 움직임',
  전망: '높은 곳에서 멀리 내다보이는 풍경',
  하강: '아래로 내려가는 움직임',
  하차: '탈것에서 내리는 일',
  주행: '차가 길을 따라 달리는 일',
  정차: '차가 멈추는 일',
  수력: '흐르거나 떨어지는 물의 힘',
  전력: '전기를 통해 에너지가 전달되는 빠르기',
  ...Object.fromEntries(Object.entries(parts).map(([k, v]) => [k.split('/')[0], v[1]])),
};
export function parkButton(p: HTMLElement, go: () => void) {
  const ready = wheelReady(saved());
  const b = btn(p, 'fair-launch', '유원지 열기', () => go());
  const icon = make(b, 'span', 'fair-icon');
  pixelModel(icon, 'park', 55);
  const text = make(b, 'span', 'fair-launch-text');
  make(text, 'strong', '', '저수지 → 수력 발전 댐 → 관람차');
  make(text, 'small', '', ready ? '유원지 연결 · 탑승 가능' : '유원지 · 전기는 어디에서 올까?');
  make(b, 'b', '', '›');
}
type Mode = 'lake' | 'home' | 'flow' | 'dock' | 'ride' | 'stop' | 'charge' | 'driving' | 'brake' | 'parked';
export class Fair {
  private canvas: HTMLCanvasElement;
  private art: ParkPicture;
  private panel: HTMLElement;
  private action: HTMLElement;
  private text: HTMLElement;
  private ribbon: HTMLElement;
  private tag: HTMLElement;
  private badge: HTMLElement;
  private phase = '';
  private mode: Mode = 'home';
  private power = 0;
  private ride = -1;
  private car = -1;
  private charge = 0;
  private elapsed = 0;
  private last = 0;
  // Let a child finish reading a definition before the next moving scene replaces it.
  private readingUntil = 0;
  private clock = 0;
  private motion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  private paused = false;
  private ready: boolean;
  private master: boolean;
  private count: number;
  private basin = emptyLake();
  private pour?: WaterMove;
  private flowing = false;
  private vehicle: boolean;
  private open: (p: Plan) => void;

  private stamp = 0;

  constructor(
    pop: HTMLElement,
    sea: Voyage,
    master: boolean,
    open: (p: Plan) => void,
    back: () => void,
    close: () => void,
    car = false,
    lake = false,
    light = false,
  ) {
    this.open = open;
    this.master = master;
    const bag = saved();
    this.ready = wheelReady(bag);
    this.vehicle = bag.includes('card:ev');
    pop.classList.add('fair-mode');
    pop.replaceChildren();
    pop.scrollTop = 0;
    const head = make(pop, 'div', 'bp-head');
    btn(head, 'bp-nav', '설계도로 돌아가기', back, '‹ 설계도');
    this.badge = make(head, 'strong', '', '야간 유원지');
    btn(head, 'bp-nav', '도감 닫기', close, '닫기');
    const display = make(pop, 'div', 'fair-display');
    const stage = make(display, 'div', 'fair-stage');
    this.canvas = make(stage, 'canvas', 'fair-screen') as HTMLCanvasElement;
    this.canvas.setAttribute('role', 'img');
    this.tag = make(stage, 'span', 'fair-tag');
    const ports = sea.ports();
    this.count = ports.filter((p) => p.meanings.length).length;
    const box = document.createElement('div');
    const models = plans
      .filter((p) => p.kit && assembled(p, bag, progress()))
      .slice(-4)
      .map((p) => pixelModel(box, p.id, 96));
    this.art = new ParkPicture(this.canvas, ports, models);
    this.panel = make(display, 'section', 'fair-panel');
    this.ribbon = make(this.panel, 'div', 'fair-path');
    this.text = make(this.panel, 'div', 'fair-caption');
    this.text.setAttribute('aria-live', 'polite');
    this.action = make(this.panel, 'div', 'fair-actions');
    if(light) {
      playSound('splash');
      this.enter('flow');
    } else this.enter(lake ? 'lake' : car && this.vehicle ? 'charge' : 'home');
    this.frame(activityNow());
  }
  private enter(m: Mode) {
    if ((this.ride < 0 && m === 'ride') || (this.ride >= 0 && ['dock', 'home', 'lake', 'charge'].includes(m)))
      fadeView(this.canvas, this.motion);
    this.readingUntil = 0;
    this.mode = m;
    this.action.dataset.scene=m;
    this.action.classList.toggle('fair-linked',this.ready || m==='flow' || m==='dock');
    this.phase = '';
    this.paused = false;
    this.elapsed = 0;
    this.last = activityNow();
    this.flowing = false;
    this.pour = undefined;
    if (m === 'lake' || m === 'home') {
      this.power = 0;
      this.ride = -1;
      this.car = -1;
      this.charge = 0;
    }
    if (m === 'dock') {
      this.power = litAt;
      this.ride = -1;
      this.car = -1;
    }
    if (m === 'ride') {
      this.ride = 0;
      playSound('bell');
    }
    if (m === 'charge') {
      this.charge = 0;
      this.car = 0;
      this.ride = -1;
      this.power = this.ready ? litAt : 0;
    }
    this.controls();
    this.display();
  }
  private sendWater(action: Outlet) {
    if (this.flowing || this.mode !== 'lake') return;
    const change = (this.pour = routeWater(this.basin, action));
    this.basin = change.to;
    this.elapsed = 0;
    this.last = activityNow();
    this.phase = '';
    this.flowing = change.moving;
    if (this.flowing) playSound('splash');
    this.controls();
    this.display();
  }
  private controls() {
    this.action.replaceChildren();
    const button = (s: string, act: () => void, main = false) =>
      btn(
        this.action,
        main ? 'bp-main' : 'bp-nav',
        s,
        () => {
          this.readingUntil = 0;
          act();
        },
        s,
      );
    const m = this.mode;
    const available = this.ready || this.master;
    const start = () => {
      playSound('splash');
      this.enter('flow');
    };
    this.action.classList.toggle('lake-controls', m === 'lake');
    if (m === 'lake') {
      for (const id of ['rain', 'field', 'plant'] as const) {
        const b = button(waterActions[id], () => this.sendWater(id), id === 'rain');
        b.disabled = this.flowing;
        make(b, 'small', '', id === 'rain' ? '+2칸' : id === 'field' ? '−1칸' : '−2칸');
      }
      button('저수지 설계도', () => this.open(plan('reservoir')));
      button('유원지로', () => this.enter('home'));
    }
    if (m === 'home' || m === 'dock') button('저수지로 가기', () => this.enter('lake'));
    if (m === 'home') {
      button(this.ready ? '수문 열기' : '수문 열기 · 시운전', start, true);
      if (this.ready)
        button('바로 탑승', () => {
          this.power = litAt;
          this.enter('ride');
        });
      if (this.vehicle) button('전기자동차 주행', () => this.enter('charge'));
    }
    if (m === 'flow') {
      if (this.motion)
        button(
          '다음 장면',
          () => {
            const n = phaseFor(this.power);
            this.power = fairSteps[n + 1]?.[0] ?? litAt;
            if (this.power >= litAt) this.enter('dock');
            else {
              this.display();
              playSound('plink');
            }
          },
          true,
        );
      button('점등 완료로', () => this.enter('dock'), !this.motion);
    }
    if (m === 'home' || m === 'dock') {
      if (m === 'dock' && available)
        button(this.ready ? '관람차 탑승' : '마스터 시승', () => this.enter('ride'), true);
      if (!this.ready) {
        for (const id of ['dam', 'park'])
          if (!saved().includes('card:' + id)) {
            button(
              plan(id).title + ' 조립하기',
              () => this.open(plan(id)),
              m === 'dock' && !available && !this.action.childElementCount,
            );
          }
      }
      if (m === 'dock') {
        button('다시 점등', () => {
          this.power = 0;
          start();
        });
        if (this.vehicle) button('전기자동차 주행', () => this.enter('charge'));
      }
    }
    if (m === 'ride') {
      if (this.motion) {
        button(
          this.ride < 12 ? '정상 전망 보기' : '승차장으로 하강',
          () => {
            if (this.ride < 12) {
              this.ride = 12;
              this.controls();
              this.display();
              playSound('magic');
            } else {
              this.ride = rideTime;
              this.enter('stop');
            }
          },
          true,
        );
        button('애니메이션으로 보기', () => {
          this.motion = false;
          this.controls();
        });
      } else {
        button(
          this.paused ? '운행 재개' : '잠시 정지',
          () => {
            this.paused = !this.paused;
            this.controls();
          },
          true,
        );
        button('승차장으로', () => {
          this.ride = rideTime;
          this.enter('stop');
        });
      }
    }
    if (m === 'stop') {
      button(
        '하차',
        () => {
          playSound('click');
          this.enter('dock');
        },
        true,
      );
      button('한 바퀴 더', () => this.enter('ride'));
    }
    if (m === 'charge') {
      if (this.charge === 0)
        button(
          '충전선 연결',
          () => {
            this.charge = 0.001;
            playSound('click');
            this.elapsed = 0;
            this.controls();
            this.display();
          },
          true,
        );
      if (this.charge >= 1)
        button(
          '전기자동차 출발',
          () => {
            this.enter('driving');
            playSound('zoom');
          },
          true,
        );
      button('유원지로', () => this.enter('home'));
    }
    if (m === 'driving')
      button(
        '제동',
        () => {
          this.enter('brake');
          playSound('turn');
        },
        true,
      );
    if (m === 'parked') {
      button('다시 주행', () => this.enter('charge'), true);
      button('유원지로', () => this.enter('home'));
    }
    if (m === 'brake' || (m === 'charge' && this.charge > 0 && this.charge < 1))
      make(this.action, 'span', 'fair-status', m === 'brake' ? '감속 중…' : '충전 중…');
  }
  private display() {
    const m = this.mode,
      i = phaseFor(this.power);
    let word: string = fairSteps[i][1],
      line: string = fairSteps[i][2],
      path = phases,
      index = [0, 0, 1, 2, 3, 4, 4][i];
    const car = this.car >= 0;
    if (m === 'lake') {
      path = ['저수지', '수위', '관개', '방류'];
      word = this.pour?.term || '저수지';
      index = word === '만수' ? 1 : path.indexOf(word);
      line =
        this.pour?.note ||
        (this.basin.level ? '논으로 보낼까, 발전소로 보낼까?' : '비를 내려서 둑 뒤에 물을 모아 보자!');
    }
    if (m === 'lake' && this.flowing && this.pour) {
      line =
        this.pour.action === 'field'
          ? '수로를 따라 논으로 물이 흘러가고 있어.'
          : this.pour.action === 'plant'
            ? '수문이 열렸어. 아래쪽 수차를 봐!'
            : this.pour.spill
              ? '눈금이 끝나면 남은 물은 어디로 갈까?'
              : '둑에 빗물이 모여. 빨간 찌가 어디까지 올라갈까?';
    }
    if (m === 'home' && !this.ready)
      line = this.master
        ? '마스터 시승은 조립 기록을 바꾸지 않아.'
        : '수문을 열어 보자. 두 장치를 완성하면 탈 수 있어.';
    if (m === 'dock' && !this.ready && !this.master) {
      word = '점등';
      line = '불이 다 켜졌어! 댐과 관람차를 완성하면 탈 수 있어.';
    }
    if (this.ride >= 0) {
      path = ['탑승', '상승', '전망', '하강', '하차'];
      index = m === 'stop' ? 4 : this.ride < 1 ? 0 : this.ride < 10 ? 1 : this.ride < 17 ? 2 : 3;
      word = path[index];
      line = [
        '창밖으로 내 우주를 찾아봐.',
        '객실이 높아질수록 멀리 보여!',
        this.count
          ? (this.master ? '전체 글자 행성 ' : '내가 깨운 글자 행성 ') + this.count + '개 중 몇 개가 보일까?'
          : '글자 별을 모으면 여기에 행성이 나타나.',
        '객실 바닥은 수평을 유지하며 내려가.',
        '승차장에 도착했어. 이제 내려도 돼.',
      ][index];
    }
    if (car) {
      path = ['충전', '축전지', '전동기', '제동', '정차'];
      index = m === 'charge' ? (this.charge >= 1 ? 1 : 0) : m === 'driving' ? 2 : m === 'brake' ? 3 : 4;
      word = path[index];
      line = [
        saved().includes('card:dam') ? '발전 댐에서 충전소까지 전기를 보냈어.' : '충전소에서 축전지를 충전해 보자.',
        '충전 완료! 충전선을 분리했어.',
        '전동기가 차축을 돌려. 정지선 앞에서 제동해 봐.',
        '바퀴가 점점 느려져.',
        '안전하게 멈췄어.',
      ][index];
    }
    const current = m + word + index + (this.flowing ? '-moving' : '');
    if (this.phase !== current) {
      if (this.phase && m === 'flow') playSound(['click', 'splash', 'turn', 'plink', 'rise', 'win'][i] || 'bell');
      if (this.phase && m === 'ride' && index === 2) playSound('magic');
      this.phase = current;
      this.badge.textContent =
        m === 'lake' ? '산골 저수지' : car ? '전기자동차' : this.ride >= 0 ? '관람차 · 비춤 우주' : '야간 유원지';
      this.canvas.setAttribute('aria-label', word + ' · ' + line);
      this.ribbon.replaceChildren();
      path.forEach((k, n) => make(this.ribbon, 'span', n === index ? 'active' : n < index ? 'passed' : '', k));
      this.text.replaceChildren();
      const item = make(this.text, 'div', 'fair-sense');
      const meaning = btn(item, 'fair-term', word + ' 뜻 보기', () => {
        const is = meaning.getAttribute('aria-expanded') === 'true';
        meaning.setAttribute('aria-expanded', String(!is));
        this.readingUntil = is ? 0 : activityNow() + 6000;
        explanation.textContent = is ? line : clues[word] || line;
        glyph.hidden = is;
        glyph.textContent = '한자 보기';
      });
      say(meaning, word);
      meaning.append('  ⓘ');
      const glyph = btn(
        item,
        'fair-root',
        word + ' 한자 보기',
        () => {
          this.readingUntil = activityNow() + 6000;
          glyph.textContent = glyph.textContent === '한자 보기' ? techWords[word] : '한자 보기';
        },
        '한자 보기',
      );
      glyph.hidden = true;
      const explanation = make(this.text, 'p', '', line);
    }
    const fill = m === 'lake' ? waterFrame(this.basin, this.pour, this.elapsed) : undefined;
    const mark = fill
      ? '수위 ' + Math.round(fill.level * 10) / 10 + ' / 4칸  ·  논 ' + Math.floor(fill.plots) + ' / 3'
      : car
        ? m === 'charge'
          ? '충전량 ' + Math.floor(this.charge * 100) + '%'
          : '도로 · ' + word
        : this.ride >= 0
          ? '높이 ' + Math.round(100 * rideAt(this.ride).altitude) + '%'
          : m === 'home'
            ? '수력 발전소'
            : word;
    if (this.tag.textContent !== mark) this.tag.textContent = mark;
  }
  frame(now: number) {
    const dt = now < this.readingUntil ? 0 : Math.min(0.1, Math.max(0, (now - this.last) / 1000));
    this.last = now;
    if (!this.paused) {
      this.elapsed += dt;
      this.clock += dt;
    }
    if (this.mode === 'lake' && this.flowing && (this.motion || this.elapsed >= waterTime)) {
      this.flowing = false;
      this.elapsed = waterTime;
      if (this.pour?.action === 'plant') this.enter('flow');
      else {
        this.controls();
        playSound('plink');
      }
    }
    if (this.mode === 'flow' && !this.motion) {
      this.power = this.elapsed;
      if (this.power >= litAt) {
        this.enter('dock');
        playSound('bell');
      }
    }
    if (this.mode === 'ride' && !this.motion && !this.paused) {
      this.ride = Math.min(rideTime, this.ride + dt);
      if (this.ride >= rideTime) {
        this.enter('stop');
        playSound('bell');
      }
    }
    if (this.mode === 'charge' && this.charge > 0 && this.charge < 1) {
      this.charge = this.motion ? 1 : Math.max(0.001, clamp(this.elapsed / 2));
      if (this.charge >= 1) {
        this.phase = '';
        this.controls();
        playSound('bell');
      }
    }
    if (this.mode === 'driving') {
      this.car = this.motion ? 0.68 : clamp(this.elapsed / 6) * 0.8;
      if (this.elapsed >= 6) this.enter('brake');
    } else if (this.mode === 'brake') {
      this.car = Math.min(1, this.car + 0.25 * dt * (1 - clamp(this.elapsed / 1.5)));
      if (this.elapsed > 1.5 || this.motion) this.enter('parked');
    }
    if (this.motion && now - this.stamp < 110) return;
    this.stamp = now;
    const w = this.canvas.clientWidth,
      h = this.canvas.clientHeight;
    if (w < 2 || h < 2) return;
    if (this.mode === 'lake') {
      const zoom = Math.min(w / 288, h / 201);
      const cw = R(w / zoom),
        ch = R(h / zoom);
      if (this.canvas.width !== cw || this.canvas.height !== ch) {
        this.canvas.width = cw;
        this.canvas.height = ch;
      }
      this.display();
      drawReservoir(this.canvas, this.motion ? 0 : this.clock, waterFrame(this.basin, this.pour, this.elapsed));
      return;
    }
    const scale = Math.max(w / 660, h / 362, Math.min(w / 314, h / 265));
    this.art.resize(R(w / scale), R(h / scale));
    this.display();
    this.art.draw(this.motion ? 0 : this.clock, this.power, this.ride, this.car, this.charge);
  }
}
const R = Math.round;

export function dailyPaths(pop: HTMLElement, open: (p: Plan) => void) {
  const list = make(pop, 'details', 'fair-paths');
  make(list, 'summary', '', '생활 속 원리 · 어디에서 또 쓰일까?  ▾');
  for (const [group, items] of [
    ['전기와 운동', ['night', 'fan', 'ev', 'dam', 'park']],
    ['물의 힘', ['boat', 'lily', 'water', 'reservoir', 'dam', 'lock', 'library']],
    ['소리와 음악', ['phone', 'harp', 'chime', 'echo', 'beacon']],
    ['빛과 미술', ['shadow', 'paint', 'camera', 'cinema', 'dome']],
  ] as [string, string[]][]) {
    const g = make(list, 'details');
    make(g, 'summary', '', group + '  ▾');
    for (const id of items) {
      const p = plan(id);
      const b = btn(g, '', p.title + ' 원리 보기', () => open(p));
      if (p.kit) pixelModel(b, id, 52);
      const line = make(b, 'div');
      namePlan(make(line, 'b'), p);
      make(line, 'small', '', questions[id] || p.question);
    }
  }
}
const questions: Record<string, string> = {
  night: '손전등 스위치를 누르면 왜 불이 켜질까?',
  fan: '같은 전기인데 선풍기는 왜 빛 대신 바람이 나올까?',
  ev: '선풍기 날개 대신 바퀴를 돌릴 수 있을까?',
  reservoir: '비가 오지 않는 날, 논에 댈 물을 어디서 가져올까?',
  dam: '반대로 회전하는 힘으로 전기를 만들 수 있을까?',
  park: '전동기로 커다란 관람차를 어떻게 천천히 돌릴까?',
  phone: '컵에 대고 말하면 실이 왜 떨릴까?',
  harp: '실 전화기처럼 악기의 줄이 떨리면 어떤 소리가 날까?',
  paint: '물감의 색채와 종이의 흰색은 어떻게 어울릴까?',
  camera: '사진기에 들어간 풍경은 왜 거꾸로 보일까?',
  cinema: '사진이 모이면 어떻게 영화가 될까?',
  lily: '구명환은 왜 물에 뜨고 눈에 잘 띌까?',
  lock: '무거운 배를 물만으로 어떻게 들어 올릴까?',
  library: '수족관 터널은 왜 둥근 모양이 많을까?',
};

// 서로 다른 물건을 가로지르는 실제 낱말의 관계. 한글 첫 음만 비교하지 않는다.
const bridges: Record<string, [string, string, string, string][]> = {
  night: [['전지', '전류', 'fan', '손전등과 같은 전지로 날개도 돌릴 수 있을까?']],
  fan: [
    ['전동기', '전기', 'ev', '선풍기 대신 바퀴에 연결하면?'],
    ['회전', '전동기', 'park', '커다란 관람차도 전동기로 돌릴까?'],
  ],
  ev: [['전동기', '진동', 'harp', '둘 다 움직일 동! 줄을 튕기면 어떤 소리가 날까?']],
  dam: [['발전기', '전동기', 'fan', '발전기는 회전을 전기로, 전동기는 전기를 회전으로 바꿔.']],
  park: [['전동기', '전기', 'ev', '관람차의 전동기를 자동차에서도 찾아볼까?']],
  harp: [['진동', '음파', 'phone', '악기의 줄처럼 실 전화기의 실도 떨려.']],
  phone: [['진동', '음악', 'chime', '오르골은 무엇을 떨리게 할까?']],
  shadow: [['조명', '색채', 'paint', '빛과 물감으로 보이는 색을 비교해 봐.']],
  paint: [['색채', '사진', 'camera', '색을 칠하지 않고도 풍경을 담을 수 있을까?']],
  camera: [['사진', '영상', 'cinema', '사진을 빠르게 이어 보면?']],
  reservoir: [['수위', '수력', 'dam', '높은 곳에 모아 둔 물로 수차를 돌릴 수 있을까?']],
  water: [['수력', '발전기', 'dam', '물레방아의 축에 발전기를 연결하면?']],
};
export function beyond(p: Plan, parent: HTMLElement, open: (p: Plan) => void) {
  for (const [a, b, id, q] of bridges[p.id] ?? []) {
    const n = btn(parent, 'fair-link', plan(id).title + ' 원리로 이동', () => open(plan(id)));
    const title = make(n, 'strong');
    say(title, a);
    title.append('  ›  ');
    say(title, b);
    make(n, 'small', '', q + '  ›');
  }
  if (p.id === 'night') {
    const pad = make(parent, 'div', 'fair-switch');
    let on = false;
    const pane = make(pad, 'div');
    const labels = make(pad, 'span');
    const sw = btn(pad, 'bp-nav', '손전등 스위치', () => {
      on = !on;
      toggle();
      playSound('click');
    });
    const toggle = () => {
      pane.className = on ? 'bulb lit' : 'bulb';
      sw.setAttribute('aria-pressed', String(on));
      sw.textContent = on ? '끄기' : '켜기';
      labels.replaceChildren();
      say(labels, on ? '전류' : '전선');
      labels.append(on ? '가 흘러 전구가 켜졌어!' : '이 이어지면 어떻게 될까?');
    };
    toggle();
  }
}
