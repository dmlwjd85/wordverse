import { malbitKey } from '../malbitKeys';
import { containsSense, senseExample } from '../senseExample';
import { todayStops } from './journal';
import { Gather, type Mission } from './gather';
import { postcard } from './postcard';
import { nextPort, readTour, visit } from './tour';
import { roadLevel, roadTitles } from './roads';
// "비춤 우주" 화면과 도트 우주를 잇는다. 배운 뜻과 낱말만 별이 되는 규칙은 그대로다.
import './voyage.css';
import { openCourses } from './courseRide';
import {Workshop} from './workshop';
import { FloatingDrawing } from './floatingDrawing';
import { Subsea, ports as harbors } from './subsea';
import { progress as ferryStep, word as showTerm } from './drawings';
import { meet } from './power';
import { plans } from './plans';
import type { BayVisit } from './powerParts';
import { btn, colorWord, make, tint } from '../ui';
import { refresh } from '../icons';
import { connectionsFor } from '../dictionary';
import { dictionaryEntries } from '../malbitFeed';
import { colors, meaningsFor, neighbors, parts, rowRanks, wordKey, wordRanks, type Sense } from '../lexicon';
import { constellationWords, skyWord } from '../constellation';
import { wakingDay, type Earned } from '../expedition';
import { starMap } from '../skyMap';
import { placeFor } from '../places';
import { sceneFile } from '../picture';
import type { Word } from '../words';
import { words as lessonWords } from '../words';
import { spokenGloss } from '../lesson';
import { cutout, frames } from './atlas';
import { rideArts, rideOr } from './attractions';
import './play.css';
import { pixelModel } from './pixelModel';
import { story } from './story';
import { preview } from './pace';
import { begin, railQuestion, games, type GameId, type Playing, type Quiz, type Result, type Table } from './games';
import { engine, lamps, newYard, paints, readYard, type Yard } from './fleet';
import './polish.css';
import { transfer } from './portal';
import { remaining, goldCost } from './gold';
import { trainOptions } from './wheels';
import './controls.css';
import './routes.css';
import { spaceCloud } from '../spaceCloud';
import { levels, targets, type Attempt, type Challenge, type Level, type Receipt } from './challenge';
import { pixelBackground, pixels } from './pixels';
import { artOf, Garage, paintShip, picture } from './garage';
import { keep } from './keep';
import { sights } from './zones';
import { askStar, Lights, lightsPer, remember, sip } from './quiz';
import { askBoard, type Board } from './quizCard';
import { hush, prepare, read } from './voice';
import { skyMeanings } from './skyMeanings';
import { nextScene, zoneOf, zones, type ZoneName } from './zones';
import { Voyage, tails, type Lane, type Meaning, type Port } from './voyage';
import { friendInfo, nextFriend } from './friends';
import { themeFor } from './theme';
import { playSound } from './sounds';
import type { Vec } from './steer';

export type Deps = {
  host: HTMLElement;
  before: Element;
  visit(sense: Sense, word?: Word): void;
  open(sense: Sense): void;
  all(char: string): void;
  explore(): void;
  flight(): void;
  available(char: string): Sense[];
  usable(row: Word): boolean;
  seen(sense: Sense): boolean;
  adult(): boolean;
  learnedWords(): ReadonlySet<string>;
  journeyDay(): number;
  pilot():boolean;
  stars(): number;
  rank(): Promise<number>;
  sound(): boolean;
  note(text: string, symbol: string): void;
  failed(): void;
};
export type Now = { focus: Sense; word?: Word; learned?: Earned };
type Spot = Meaning & { rank: number; root: string; sense?: Sense; spoken: string };
type Item = { text: string; ranks: number[]; meaning: string; sample?: boolean; photo?: number; target?: { char: string; index: number }; go?: { to: Sense; row: Word } };

const scale = 235;
const saved = () => {
  const n = Number(keep.get('candies'));
  return Number.isSafeInteger(n) && n > 0 ? n : 0;
};
const savedTail = () => {
  const n = Number(keep.get('tail'));
  return tails[n] && tails[n].need <= saved() ? n : 0;
};
/** 기존 낱말 그림을 성긴 격자와 적은 색으로 다시 찍어 도트 사진으로 만든다. */
function photo(parent: HTMLElement, frame: number) {
  const canvas = make(parent, 'canvas', 'voy-photo') as HTMLCanvasElement;
  const w = (canvas.width = 592), h = (canvas.height = 288);
  const image = new Image();
  image.onload = () => {
    const c = canvas.getContext('2d', { willReadFrequently: true })!;
    c.imageSmoothingEnabled = false;
    c.drawImage(image, 0, 0, w, h);
    const dots = c.getImageData(0, 0, w, h), d = dots.data;
    const grain = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    for (let i = 0; i < d.length; i += 4) {
      const x = (i / 4) % w, y = Math.floor(i / 4 / w);
      const lift = (grain[(y % 4) * 4 + (x % 4)] / 16 - 0.47) * 22;
      for (let k = 0; k < 3; k++) d[i + k] = Math.round((d[i + k] + lift) / 28) * 28;
    }
    c.putImageData(dots, 0, 0);
    canvas.classList.add('ready');
  };
  image.src = import.meta.env.BASE_URL + sceneFile(frame);
  return canvas;
}
/** 큰 그림판에서 한 조각만 잘라 보여 준다. */
function portrait(parent: HTMLElement, name: string, width: number) {
  const el = make(parent, 'i', 'voy-portrait');
  const art = frames[name] ? name : 'r_shroom', box = frames[art];
  el.style.cssText = cutout(art, width);
  void picture(box[4]).then(img => {
    if (!el.isConnected) return;
    const tile = pixels(img,box);
    const canvas = make(el,'canvas','') as HTMLCanvasElement;
    canvas.width = tile.width;
    canvas.height = tile.height;
    canvas.getContext('2d')!.drawImage(tile,0,0);
    el.style.background = 'none';
  }).catch(()=>{});
  return el;
}
const hasFinal = (word: string) => {
  const code = word.charCodeAt(word.length - 1) - 0xac00;
  return code >= 0 && code <= 11171 && code % 28 > 0;
};
/** 뜻풀이를 콩별이의 말로 바꾼다. */
export function tell(word: string, meaning: string) {
  const text = meaning.replace(/[.!]\s*$/, '');
  // 이미 문장으로 끝나면 그대로 들려준다.
  if (/[다요야]$/.test(text) && /\s/.test(text)) return `${word}! ${text}.`;
  return `${word}${hasFinal(word) ? '은' : '는'} “${text}”${hasFinal(text) ? '이야' : '야'}!`;
}

export class VoyageHome {
  private sea: Voyage;
  private spots = new Map<string, Spot[]>();
  private stamp = '';
  private card: HTMLElement;
  private caption: HTMLElement;
  private purse: HTMLButtonElement;
  private fresh: HTMLButtonElement;
  private exitCourse?:()=>void;
  private drift: HTMLButtonElement;
  private dockyard: Subsea;
  private project: HTMLButtonElement;
  private workshop:Workshop;
  private gather: Gather;
  private mission?: Mission;
  private paper: FloatingDrawing;
  private refreshPort() {
    this.project.classList.toggle('built',ferryStep()===4);
    this.workshop.refresh();
  }
  private leaveWorkshop(){
    this.refreshPort();
    if (this.sea.docked) {
      this.focus = this.sea.docked;
      this.index = Math.max(0,this.sea.here?.face ?? 0);
      this.showMeaning(this.index,true);
    }
    this.project.focus({preventScroll:true});
  }
  private arcade: HTMLButtonElement;
  private game?: Playing;
  private stops: { char: string; spot: Spot }[] = [];
  private views: ZoneName[] = [];
  private yard: Yard = newYard();
  private garage!: Garage;
  private dock!: HTMLButtonElement;
  private shownWord = '';
  private previousPort?: string;
  private focus?: string;
  private local?: string;
  private items: Item[] = [];
  private index = 0;
  private told = 0;
  private timer = 0;
  private now?: Now;
  private welcomed = false;

  private deps: Deps;
  private telling = false; // 말풍선이 지금 뜻의 낱말을 풀이하는 중
  private constructor(deps: Deps) {
    this.deps = deps;
    const { host, before } = deps;
    this.sea = new Voyage(host, before, {
      land: (char) => this.land(char),
      sleeper: (port) => this.sleeper(port),
      arrived: (char, first) => this.arrived(char, first),
      facing: (char, i) => {
        if (char !== this.focus || this.mission) return;
        if (this.card.classList.contains('notebook') && !this.card.hidden) return;
        playSound('turn');
        this.showMeaning(i);
        this.readOut(i);
      },
      leave: () => this.close(),
      paint: (el, char, i) => this.paint(el, char, i),
      say: (text, seconds) => this.speak(text, seconds),
      sound: playSound,
      edge: () => this.speak('별바람이 배를 돌려줬어! 잠든 별을 깨우면 더 멀리까지 갈 수 있대.', 4),
      dry: () => this.dry(),
      drift: (dt, free, near) => this.paper.frame(dt, free && this.card.hidden && !this.towing, near),
    });
    const root = this.sea.root;
    root.addEventListener('voyage-road', event => {
      const { word, count } = (event as CustomEvent<{ word: string; count: number }>).detail;
      this.celebrateRoad(word,count);
    });
    for (const art of ['gift', 'ship', 'candy']) pixelBackground(root, art + '.png', '--' + art + '-art');
    this.caption = make(root, 'div', 'voy-caption');
    this.caption.hidden = true;
    this.card = make(root, 'section', 'voy-card');
    this.card.hidden = true;
    this.card.setAttribute('aria-label', '별 소개');
    for (const type of ['pointerdown', 'focusin', 'wheel']) this.card.addEventListener(type, () => this.sea.read(), { passive: true });
    const hud = make(root, 'div', 'voy-hud');
    this.purse = btn(hud, 'voy-purse', '우주 수첩 열기', () => this.notebook());
    this.dock = btn(hud, 'voy-dock', '차고 열기', () => this.park('fleet'));
    this.project = btn(hud, 'voy-subsea', '설계도 도감 열기', () => {
      if (this.sea.play || this.garage.open || this.project.hidden || this.towing) return;
      this.setAuto(false);
      this.close();
      playSound('open');
      this.workshop.open();
    });
    portrait(this.project,'a_book',28);
    make(this.project,'span','','설계도');
    this.dockyard = new Subsea(this.sea,{
      meaning: i => {
        const {char,root} = harbors[i];
        const list = this.spots.get(char) ?? [], index = list.findIndex(m=>m.root===root);
        return {index, color: list[index]?.color ?? '#ffb852'};
      },
      leave: () => this.leaveWorkshop()
    });
    this.gather = new Gather(this.spots, deps.learnedWords, (plan, item) => {
      if (this.sea.play || this.towing || !this.sea.has(item.char)) return;
      this.workshop.close(false);
      this.setAuto(false);
      this.local = item.char;
      this.travel(item.char, item.index, undefined, {plan,item});
    }, plan => {
      this.close();
      this.workshop.open(plan);
    }, visit=>this.park('assembly',visit));
    this.workshop=new Workshop(this.sea,{
      ticket: (p, left) => this.gather.ticket(p, left, this.sea.docked),
      bay: visit=>{
        this.workshop.close(false);
        this.park('assembly',visit);
      },
      learned:deps.learnedWords, day:deps.journeyDay, pilot:deps.pilot,
      study:()=>deps.explore(),
      flight:deps.flight,
      portrait,
      start:(steel,stage)=>this.dockyard.open(steel,stage),
      leave:()=>this.leaveWorkshop(),
    });
    this.paper = new FloatingDrawing(this.sea, deps.learnedWords, deps.journeyDay, plan => {
      this.close();
      playSound('win');
      this.workshop.open(plan, true);
    });
    this.fresh = btn(hud, 'voy-fresh', '아직 가 보지 않은 별로 가기', () => this.nearestFresh());
    this.drift = btn(hud, 'voy-drift', '자율주행모드', () => this.setAuto(!this.sea.auto));
    const course = btn(hud,'voy-course','내 코스 만들고 타기',()=>{
      if(this.sea.play||this.sea.parked||this.exitCourse||this.towing||this.garage.open)return;
      this.setAuto(false);
      this.sea.parked=true;
      hush();
      const ship=document.createElement('canvas');
      ship.width=ship.height=224;
      const s=this.garage.ship;
      void paintShip(ship,artOf(s).front,this.yard.look[s.id]);
      const rear=document.createElement('canvas');
      rear.width=rear.height=224;
      void paintShip(rear,artOf(s).back,this.yard.look[s.id]);
      this.exitCourse=openCourses(this.sea,ship,()=>{
        this.sea.parked=false;
        this.exitCourse=undefined;
      },rear);
    });
    portrait(course,'u_ring',24);
    make(course,'span','','내 코스');
    this.arcade = btn(hud, 'voy-arcade', '미니게임 고르기', () => this.playground());
    portrait(this.arcade, 'a_podium', 24);
    make(this.arcade, 'span', '', '미니게임');
    btn(root, 'voy-lost', '가까운 글자별로 돌아가기', () => this.nearestAny(), '글자별로 돌아가기');
    this.sea.candies = saved();
    this.yard = readYard(keep.get('yard'));
    this.garage = new Garage({
      bay: {
        route:plan=>this.gather.route(plan),
        go:(plan,item)=>{
          this.leaveDock();
          this.gather.flyToPart(plan,item);
        },
        plans:(plan,lab,light)=>{
          this.leaveDock();
          this.close();
          this.workshop.open(plan,false,lab,light);
        },
        leave:()=>this.leaveDock(),
      },
      root, yard: this.yard, stars: deps.stars, rank: deps.rank, sound: deps.sound,
      candies: () => this.wallet, save: () => this.outfit(), leave: () => this.leaveDock(), explore: () => { this.leaveDock(); deps.explore(); },
      visit: (char, gloss) => {
        this.leaveDock();
        const sense = this.spots.get(char)?.find((m) => m.gloss === gloss)?.sense;
        if (sense) deps.visit(sense);
        else this.go(char);
      },
      say: (text, seconds) => this.toast(text, seconds), tails: (parent) => this.tailRow(parent), quiz: () => this.quizTable(),
      mascots: () => [...sights.values()].filter((s) => this.sea.garden.found.has(s.art)).concat(rideArts.filter((art) => this.sea.garden.found.has(art)).map((art) => ({ art, name: rideNames(this.spots).get(art) ?? '놀이기구', act: 'hop', sound: '', line: '', zone: 'star' }))),
    });
    this.outfit();
    root.addEventListener('voyage-fuel', () => {
      this.yard.fuel = this.sea.tank;
      keep.set('yard', JSON.stringify(this.yard));
      this.gauge();
    });
    void this.garage.checkRank().then(() => this.gauge());
    this.sea.tail = savedTail();
    window.addEventListener('voyage-gold', () => this.count());
    root.addEventListener('voyage-candy', () => this.count());
    root.addEventListener('voyage-friend', () => this.count());
    root.addEventListener('voyage-found', (e) => this.toast(`도감에 담았어! ${(e as CustomEvent).detail}`));
    root.addEventListener('voyage-next', () => this.next());
    root.addEventListener('voyage-steer', () => this.setAuto(false));
    root.addEventListener('voyage-lost', () => deps.failed());
    this.count();
    this.setAuto(false);
    // 오래 보면 눈이 쉴 틈을 준다.
    window.setInterval(() => {
      if (!this.sea.root.hidden && !document.hidden) this.speak('눈을 크게 깜박깜박! 창밖 먼 곳도 한번 보고 올까? 우주는 기다려 줄게.', 6);
    }, 12 * 60000);
  }
  static async open(deps: Deps) {
    const home = new VoyageHome(deps);
    await home.sea.load();
    if (import.meta.env.DEV) Object.assign(globalThis, { voyHome: home, voyKeep: keep });
    keep.open(() => home.adopt());
    return home;
  }

  // ───────── 별지도 만들기 ─────────
  private meanings(char: string, learned?: Earned): Spot[] {
    const senses = this.deps.available(char);
    if (!learned) {
      const list = skyMeanings(char, this.deps.pilot());
      if (list.length)
        return list.map((e) => ({
          id: char + e.root, gloss: e.hun, color: colors[e.grade - 1], theme: themeFor(e.hun), rank: e.grade - 1, root: e.root, sense: e.sense, ride: rideOr(e.hun, char), spoken: e.spoken,
        }));
    }
    return senses.map((s) => ({
      id: s.id, gloss: s.displayGloss, color: colors[s.rank], theme: themeFor(s.displayGloss), rank: s.rank, root: s.root, sense: s,
      ride: rideOr(s.displayGloss, char), spoken: spokenGloss(s) + ' ' + char,
    }));
  }
  private build({ learned }: Now) {
    this.spots.clear();
    const ports: Port[] = [];
    const add = (char: string, pos: Vec) => {
      const meanings = learned && !learned.letters.has(char) ? [] : this.meanings(char, learned);
      this.spots.set(char, meanings);
      ports.push({ char, pos, meanings, dreams: meanings.length ? [] : meaningsFor(char).slice(0, 3).map((s) => rideOr(s.displayGloss, char)), day: wakingDay.get(char), seen: !learned || meanings.some((m) => m.sense && this.deps.seen(m.sense)) });
    };
    starMap.letters.forEach((char, i) => {
      const [x, y, z] = starMap.positions[i];
      // 위아래로 조금 눌러 고개를 많이 젖히지 않고도 다닐 수 있게 한다.
      add(char, [x * scale, y * scale * 0.72, z * scale]);
    });
    if (!learned) {
      // 기본편을 마치면 사전의 글자가 바깥 우주로 펼쳐진다.
      const extra = [...new Set(dictionaryEntries().map(([key]) => key[0]))].filter((c) => !this.spots.has(c));
      extra.forEach((char, i) => {
        const y = 1 - (2 * (i + 0.5)) / extra.length, a = i * 2.399963, r = Math.sqrt(1 - y * y);
        const far = scale * (1.22 + 0.2 * ((i * 0.618) % 1));
        add(char, [Math.cos(a) * r * far, y * far * 0.72, Math.sin(a) * r * far]);
      });
    }
    const awake = new Set(ports.filter((p) => p.meanings.length).map((p) => p.char));
    const lanes: Lane[] = [];
    for (const [i, j] of starMap.links) {
      const a = starMap.letters[i], b = starMap.letters[j];
      if (!awake.has(a) && !awake.has(b)) continue;
      const known = !learned || (learned.edges.has(a + b) && awake.has(a) && awake.has(b));
      lanes.push({ a, b, known });
    }
    this.sea.chart(ports, lanes);
    this.freshCount();
  }
  /** 지금 고른 뜻으로 우주를 맞춘다. 같은 자리면 아무 일도 일어나지 않는다. */
  update(now: Now) {
    const wanted = this.wanted;
    this.wanted = false;
    if (this.dockyard.active) return;
    if (this.workshop.active) {this.workshop.refresh();return;}
    this.now = now;
    const stamp = now.learned ? [...now.learned.stars].map((s) => s.id).join() + '/' + now.learned.rows.size : (this.deps.pilot() ? 'master' : 'all') + dictionaryEntries().length;
    if (stamp !== this.stamp) {
      this.stamp = stamp;
      this.build(now);
    }
    this.refreshPort();
    this.sea.show();
    this.sea.refit();
    this.gauge();
    const { char } = now.focus;
    if (this.local && this.focus === this.local && this.lastSense === now.focus) return;
    this.local = undefined;
    const i = this.spots.get(char)?.findIndex((m) => m.sense === now.focus) ?? -1;
    if (char === this.focus && this.sea.docked === char) {
      if (this.lastSense !== now.focus && i >= 0) {
        this.sea.turnTo(i);
        this.showMeaning(i);
        this.readOut(i);
      }
      this.lastSense = now.focus;
      // 머무는 별의 낱말을 직접 쓰면 그 낱말부터 소개한다.
      const k = wanted && now.word ? this.items.findIndex((item) => item.text === now.word![0]) : -1;
      if (k >= 0) {
        window.clearTimeout(this.timer);
        this.sea.read();
        this.tellWord(k);
      }
      return;
    }
    // 화면 크기만 바뀐 때에는 날던 아이를 끌고 가지 않는다.
    if (!wanted && this.lastSense === now.focus && this.focus === char) return;
    this.lastSense = now.focus;
    this.travel(char, Math.max(0, i), now.word);
  }
  followPlan(id: string) {
    const plan = plans.find(p => p.id === id);
    if (!plan || this.sea.play || this.workshop.active) return;
    this.gather.start(plan, this.sea.docked);
  }
  private lastSense?: Sense;
  private wanted = false;
  /** 다음 update는 아이가 별을 고른 것이다. */
  call() {
    this.wanted = true;
  }
  private travel(char: string, index: number, word?: Word, mission?: Mission) {
    if (!this.sea.has(char)) return;
    this.close();
    this.mission = mission;
    if (this.focus !== char) this.previousPort = this.focus;
    this.focus = char;
    this.index = index;
    const spot = this.spots.get(char)![index];
    if (mission) {
      this.caption.replaceChildren();
      showTerm(make(this.caption,'b'),mission.item.key);
      make(this.caption,'span','',spot.gloss+' '+char+' 담으러 가는 길');
      this.caption.hidden = false;
    } else if (word) {
      this.caption.replaceChildren();
      colorWord(make(this.caption, 'b'), word[0], rowRanks(word));
      const meaning = skyWord(word[0] + '/' + word[1])?.meaning;
      if (meaning) make(this.caption, 'span', '', meaning);
      this.caption.hidden = false;
      // 자율주행 중에는 풍경이 잘 보이게 낱말을 잠깐만 띄운다.
      const mark = (this.shownWord = word[0] + this.sea.now);
      if (this.sea.auto) window.setTimeout(() => this.shownWord === mark && this.sea.traveling && (this.caption.hidden = true), 5200);
    } else if (!this.welcomed) {
      const awake = this.sea.ports().filter((p) => p.meanings.length).length;
      this.caption.replaceChildren();
      make(this.caption, 'b', 'voy-title', '비춤 우주');
      make(this.caption, 'span', '', this.deps.pilot() ? `마스터 · 전체 글자별 ${awake}개` : `내가 깨운 글자별 ${awake}개`);
      this.caption.hidden = false;
    }
    let scene;
    if (this.sea.auto) {
      const awake = this.sea.ports().filter((p) => p.meanings.length).length;
      const name = (import.meta.env.DEV && (globalThis as { voyScene?: ZoneName }).voyScene) || nextScene(spot?.gloss ?? '', awake, this.views);
      this.views = [...this.views.slice(-6), name];
      scene = zoneOf(name);
    }
    if (spot) prepare([spot.spoken]);
    this.sign?.remove();
    this.sea.go(char, { word: word?.[0], theme: spot?.theme ?? 'star', scene }, index);
    if (this.sea.docked === char) this.arrived(char, false);
  }
  hide() {
    if (this.mission) this.close();
    this.closePost?.();
    this.exitCourse?.();
    this.paper.reset();
    this.exitGate?.();
    if (this.sea.root.classList.contains('choosing')) this.close();
    this.workshop.close(false);
    this.dockyard.stop(false);
    this.game?.stop();
    this.game = undefined;
    this.garage.hide();
    this.sea.parked = false;
    this.setAuto(false);
    hush();
    this.sea.hide();
    window.clearTimeout(this.timer);
  }

  // ───────── 별 고르기 ─────────
  private land(char: string) {
    const list = this.spots.get(char);
    if (!list?.length || this.sea.play) return;
    const sense = list.find((m) => m.sense)?.sense;
    if (!sense) {
      this.local = char;
      return this.travel(char, 0);
    }
    // 지금 별과 이어진 낱말이 있으면 그 낱말을 타고 간다.
    const from = this.now && this.now.focus.char === this.focus ? this.now.focus : undefined;
    const link = from && neighbors(from, this.now!.learned?.rows).find((r) => r.to.char === char);
    if (link) this.deps.visit(link.to, link.word);
    else this.deps.visit(sense);
  }
  private sleeper(port: Port) {
    const text = port.day ? `음냐… 나는 ${port.day}일째 탐험에서 깨어날 거야…` : '음냐… 조금만 더 잘게…';
    this.speak(text, 4);
    this.close();
    this.card.replaceChildren();
    this.card.className = 'voy-card asleep cursor-interaction';
    make(this.card, 'strong', '', '아직 잠든 별이야');
    make(this.card, 'p', '', port.day ? `${port.day}일째 낱말 탐험에서 만나면 눈을 떠.` : '낱말 탐험을 이어 가면 눈을 떠.');
    const row = make(this.card, 'div', 'voy-actions');
    btn(row, 'voy-button main', '낱말 탐험하러 가기', () => this.deps.explore(), '탐험하러 가기');
    btn(row, 'voy-button', '계속 날기', () => (this.card.hidden = true), '더 날아 볼래');
    this.card.hidden = false;
    this.timer = window.setTimeout(() => {
      if (this.card.classList.contains('asleep')) this.card.hidden = true;
    }, 9000);
  }
  private nearestFresh() {
    const from = this.sea.view.pos;
    const list = [...this.freshOnes()].sort(
      (a, b) => Math.hypot(...a.pos.map((v, i) => v - from[i])) - Math.hypot(...b.pos.map((v, i) => v - from[i])),
    );
    const next = list.find((p) => p.char !== this.focus);
    if (next && !this.sea.approach(next.char)) this.land(next.char);
  }
  private freshOnes() {
    return this.sea.ports().filter((p) => p.meanings.length && !p.seen);
  }
  private freshCount() {
    const n = this.freshOnes().length;
    this.fresh.hidden = !n;
    this.fresh.replaceChildren();
    make(this.fresh, 'i', 'voy-gift');
    make(this.fresh, 'span', '', '처음 가는 별');
    make(this.fresh, 'b', '', String(n));
    this.fresh.setAttribute('aria-label', `처음 가는 별 ${n}개 · 가까운 별로 가기`);
  }

  // ───────── 별에 머물기 ─────────
  private closePost?: () => void;
  private openPost() {
    if (this.closePost) return;
    const planets = todayStops(keep.json('journal')).flatMap(([pair]) => {
      const char = pair[0], group = this.spots.get(char);
      const spot = group?.find(m => malbitKey(char, m.root) === pair) ?? group?.[0];
      return spot ? [{char, gloss:spot.gloss, spoken:spot.spoken, color:spot.color}] : [];
    });
    if (!planets.length) {
      this.speak('글자 행성에 도착하면 첫 별이 찍혀!');
      return;
    }
    const paused = this.sea.parked;
    this.sea.parked = true;
    hush();
    this.closePost = postcard(this.sea.root, planets, () => {
      this.closePost = undefined;
      this.sea.parked = paused;
    });
  }
  private arrived(char: string, first: boolean) {
    const stop = this.spots.get(char)?.[this.index] ?? this.spots.get(char)?.[0];
    if (stop) {
      const now = Date.now();
      const journal = todayStops(keep.json('journal'), now);
      if (!journal.some(([pair]) => pair[0] === char))
        keep.set('journal', JSON.stringify([...journal, [malbitKey(char, stop.root), now]]), true);
    }
    if (this.dockyard.landed(char)) {
      this.focus = char;
      this.freshCount();
      return;
    }
    this.caption.hidden = true;
    this.freshCount();
    this.focus = char;
    const list = this.spots.get(char);
    if (!list?.length) return;
    this.lights.visit(char);
    this.index = Math.min(this.index, list.length - 1);
    const mission = this.mission;
    const current = () => this.mission === mission && this.sea.docked === char;
    if (mission && mission.item.char === char && current() &&
        this.gather.landed(this.card, mission, current)) {
      this.sea.turnTo(this.index);
      this.sea.study(true);
      this.readOut(this.index, 300);
      return;
    }
    this.mission = undefined;
    this.showMeaning(this.index, true);
    this.readOut(this.index, 350);
    if (this.sea.auto) {
      const tour = readTour(keep.json('tour'));
      if (!tour.seen.includes(char)) keep.set('tour', JSON.stringify(visit(tour, char)), true);
      if (!this.stops.some(stop => stop.char === char)) this.stops.push({ char, spot: list[this.index] });
    }
    if (!this.welcomed) {
      this.welcomed = true;
      this.speak('안녕, 나는 콩별이! 가고 싶은 별을 톡 눌러 봐.', 3.6);
      this.told = -1;
      this.introduce(7200);
    } else if (first) {
      this.speak('와, 처음 온 별이다! 별사탕 선물도 있어!', 2.4);
      this.introduce(3200);
    } else if (this.sea.tank < 0.25 && this.lights.left(char)) {
      this.speak('연료가 얼마 안 남았네. 별빛 퀴즈로 조금 채워 볼까?', 2.6);
      this.introduce(3400);
    } else this.introduce(900);
  }
  /** 지금 보이는 뜻과 음을 소리 내어 읽는다. */
  private voiceAt = 0;
  private readOut(i: number, wait = 120) {
    const spot = this.spots.get(this.focus ?? '')?.[i];
    window.clearTimeout(this.voiceAt);
    if (!spot) return;
    this.voiceAt = window.setTimeout(() => {
      if (this.sea.docked !== this.focus || this.index !== i || document.querySelector('dialog[open], .floater:not([hidden])')) return;
      const big = this.card.querySelector('.voy-head');
      if (read(spot.spoken, () => big?.classList.remove('reading'))) big?.classList.add('reading');
      // 별이 돌아 다음 뜻이 나오면 바로 읽을 수 있게 미리 받아 둔다.
      const list = this.spots.get(this.focus ?? '')!;
      if (list.length > 1) prepare([list[(i + 1) % list.length].spoken]);
    }, wait);
  }
  private wordsFor(spot: Spot): Item[] {
    const learned = this.now?.learned;
    const items: Item[] = [];
    if (spot.sense)
      for (const { word, to } of neighbors(spot.sense, learned?.rows)) {
        const meaning = skyWord(word[0] + '/' + word[1])?.meaning ?? '';
        items.push({ text: word[0], ranks: rowRanks(word), meaning, photo: placeFor(word)?.frame, go: this.sea.has(to.char) && to.char !== spot.sense.char ? { to, row: word } : undefined });
      }
    // 기본편을 모두 마친 뒤에는 사전의 낱말도 함께 소개한다.
    const more = learned ? [] : connectionsFor(this.focus!, spot.root, this.deps.adult());
    for (const w of [...constellationWords(spot.root, undefined, learned?.learned), ...more]) {
      if (!containsSense(w.word, w.roots, this.focus!, spot.root) || items.some((i) => i.text === w.word)) continue;
      items.push({ text: w.word, ranks: wordRanks(w.word, w.roots), meaning: w.meaning });
    }
    for (const item of items) {
      if (item.go) continue;
      const matches = (c: string, k: number) => {
        const key = wordKey(item.ranks, k);
        return key && key.length > 1 ? this.spots.get(c)?.findIndex(m =>
          malbitKey(c, m.root) === malbitKey(c, key.slice(1))) ?? -1 : -1;
      };
      const linked = [...item.text].findIndex((c, k) => c !== this.focus && this.sea.has(c) &&
        matches(c,k) >= 0);
      if (linked >= 0) {
        const char = [...item.text][linked];
        const index = matches(char,linked);
        item.target = { char, index };
      }
    }
    if (!items.length) {
      const eg = senseExample(this.focus!, spot.root);
      if (eg) items.push({ text: eg.word, ranks: wordRanks(eg.word, eg.roots), meaning: '', sample: true });
    }
    // Put usable connections first. Preserve the previous station as a way back.
    const priority = (i: Item) => {
      const to = i.go?.to.char ?? i.target?.char;
      return !to ? 2 : to === this.previousPort ? 1 : 0;
    };
    items.sort((a,b) => priority(a) - priority(b));
    // Keep a new choice up front and put the return trip within one tap.
    const back = items.findIndex(item => priority(item) === 1 && this.sea.roadCount(item.text));
    if (back > 1) items.splice(1,0,...items.splice(back,1));
    return items;
  }
  private showMeaning(i: number, fresh = false) {
    const char = this.focus!, list = this.spots.get(char);
    const spot = list?.[i];
    if (!list || !spot || (!fresh && this.sea.docked !== char)) return;
    window.clearTimeout(this.timer);
    this.endQuiz();
    // 앞 뜻의 낱말 풀이가 새 뜻 옆에 남으면 헷갈리므로 말풍선을 먼저 거둔다.
    if (this.telling) this.sea.hush();
    this.telling = false;
    this.index = i;
    this.items = this.wordsFor(spot);
    this.told = 0;
    const card = this.card;
    card.className = 'voy-card voy-route';
    card.style.setProperty('--tone', spot.color);
    card.replaceChildren();
    const head = make(card, 'header', 'voy-head');
    const big = make(head, 'strong', 'voy-big', char);
    tint(big, spot.rank, char + spot.root);
    big.onclick = () => this.readOut(this.index, 0);
    const side = make(head, 'div', 'voy-meaning');
    make(side, 'b', '', spot.gloss);

    if (list.length > 1) {
      const dots = make(card, 'div', 'voy-dots');
      if (list.length > 3) {
        dots.classList.add('voy-many');
        const toggle = btn(side, 'voy-meanings', char + ' 뜻 ' + list.length + '개 펼치기', () => {
          const expanded = dots.classList.toggle('expanded');
          window.clearTimeout(this.timer);
          this.sea.hush();
          this.sea.study(expanded);
          toggle.setAttribute('aria-expanded', String(expanded));
          toggle.setAttribute('aria-label', expanded ? '뜻 목록 접기' : char + ' 뜻 ' + list.length + '개 펼치기');
          toggle.textContent = expanded ? '목록 접기 ▴' : `뜻 ${list.length}개 ▾`;
          this.centerMeaning(dots);
        }, `뜻 ${list.length}개 ▾`);
        toggle.setAttribute('aria-expanded', 'false');
      } else make(side, 'small', '', `이 별의 뜻 ${list.length}개`);
      list.forEach((m, k) => {
        const b = btn(dots, 'voy-dot', m.gloss + ' 뜻 보기', () => {
          if (m.sense && m.sense !== this.now?.focus) this.deps.visit(m.sense);
          else {
            this.sea.turnTo(k);
            this.showMeaning(k);
            this.readOut(k);
          }
        }, m.gloss);
        b.setAttribute('aria-pressed', String(k === i));
        b.style.setProperty('--spot', m.color);
      });
    } else make(side, 'small', '', '이 별의 뜻');
    make(card, 'div', 'voy-album').hidden = !this.items.length;
    const nav = make(card, 'div', 'voy-next-nav');
    const forward = this.items.some(item => {
      const dest = item.go?.to.char ?? item.target?.char;
      return dest && dest !== this.previousPort;
    });
    const next = !forward && !this.sea.auto && this.freshOnes().find(p => p.char !== char && p.char !== this.previousPort);
    if (next) {
      btn(nav, 'voy-unseen', '아직 안 가 본 ' + next.char + ' 행성으로', () => this.land(next.char), '첫 방문 · ' + next.char + ' 행성 ›');
    } else {
      make(nav, 'h3', 'voy-next-title', forward ? '다음 행성은 어디로?' : '이 행성의 낱말');
    }
    if (!this.sea.auto) btn(nav, 'voy-explore', '주차를 풀고 자유 탐험하기', () => this.sea.explore(), '자유 탐험');
    if (this.items.length) make(card, 'div', 'voy-words').setAttribute('aria-live', 'polite');
    else make(card, 'p', 'voy-quiet', '이 뜻의 낱말은 아직 준비하고 있어.');
    const path=meet(char,spot.root,this.deps.learnedWords());
    if (path&&!this.sea.auto){
      const [key,id]=path;
      const target=plans.find(p=>p.id===id)!;
      const b=btn(card,'voy-button voy-life',key.split('/')[0]+' · '+target.title+' 원리로 이동',()=>{
        if(this.workshop.active||this.sea.play)return;
        this.close();
        playSound('open');
        this.workshop.open(target);
      });
      showTerm(make(b,'b'),key);
      b.append('  →  '+target.title+'  ›');
    }
    const row = make(card, 'div', 'voy-actions');
    this.quizButton(row);
    btn(row, 'voy-button', spot.gloss + ' ' + char + ' 자세히 보기', () => (spot.sense ? this.deps.open(spot.sense) : this.deps.all(char)), '뜻과 낱말');
    if (this.items.length > 2) {
      btn(row, 'voy-button voy-more', '다음 낱말 보기', () => {
        window.clearTimeout(this.timer);
        this.sea.hush();
        this.wordPage(this.offset + 2 < this.items.length ? this.offset + 2 : 0);
      });
    } else if (this.sea.auto) {
      btn(row, 'voy-button voy-flow', '자율주행 종료', () => this.setAuto(!this.sea.auto), '주행 종료');
    }
    card.hidden = false;
    this.wordPage(0);
    const dots = card.querySelector<HTMLElement>('.voy-many');
    if (dots) this.centerMeaning(dots);
    refresh();
    if (!fresh) this.introduce(700);
  }
  private centerMeaning(dots: HTMLElement) {
    const b = dots.querySelector<HTMLElement>('[aria-pressed=true]');
    if (!b) return;
    dots.scrollTop = b.offsetTop - (dots.clientHeight - b.offsetHeight) / 2;
    dots.scrollLeft = b.offsetLeft - (dots.clientWidth - b.offsetWidth) / 2;
  }
  private sign?: HTMLElement;
  private celebrateRoad(word: string, count: number) {
    this.sign?.remove();
    const sign = this.sign = make(this.sea.root, 'div', 'voy-way-sign');
    sign.setAttribute('role', 'status');
    const level = roadLevel(count);
    if (level === 5) sign.classList.add('gold');
    const art = ['lamp','lamp','lamp','bloom','palace','crown'][level];
    make(sign,'i').style.cssText = cutout('way_' + art, 44);
    const body = make(sign,'div');
    const message = ['','길등이 켜졌어!','빛길이 열렸어!','꽃섬이 피었어!','별빛길이 열렸어!','황금 고속도로 완성!'];
    make(body,'strong','',word + ' · ' + (count > 5 ? '황금 고속도로' : message[level]));
    make(body,'small','',count + '번 완주' + (count < 5 ? ' · 황금길까지 ' + (5-count) + '번' : ' · 내가 키운 길'));
    window.setTimeout(() => sign.remove(), 3200);
  }
  private roadMeter(button: HTMLElement, word: string) {
    const count = this.sea.roadCount(word);
    if (count === undefined) return;
    const level = roadLevel(count);
    button.classList.toggle('voy-gold-way',level === 5);
    button.setAttribute('aria-description', count + '번 완주 · ' + (level === 5 ? roadTitles[5] : '5번 달리면 황금 고속도로'));
    const line = make(button,'i','voy-way-level');
    line.setAttribute('aria-hidden','true');
    for (let j=0; j<5; j++) make(line,'i',j < level ? 'lit' : '');
    make(line,'em','',level === 5 ? '황금길 ' + count + '회' : level ? roadTitles[level] + ' ' + count + '/5' : '황금길 0/5');
  }
  private offset = 0;
  /** Only a deliberate page change or a typed word may move the targets. */
  private wordPage(offset: number) {
    this.offset = offset;
    const box = this.card.querySelector<HTMLElement>('.voy-words');
    if (!box) return;
    box.replaceChildren();
    const more = this.card.querySelector('.voy-more');
    if (more) {
      more.textContent = `낱말 ${offset / 2 + 1}/${Math.ceil(this.items.length / 2)} ›`;
      more.setAttribute('aria-label', more.textContent + ' 다음 낱말 보기');
    }
    this.items.slice(offset, offset + 2).forEach((item, i) => {
      const dest = item.go?.to.char ?? item.target?.char;
      const back = dest && dest === this.previousPort;
      const label = dest ? (back ? '돌아가기 · ' : '') + dest + ' 행성으로' : item.sample ? '예시 낱말' : '뜻 보기';
      const b = btn(box, 'voy-word' + (dest ? ' go' : ' explain'), item.text + ' · ' + label, () => {
        window.clearTimeout(this.timer);
        if (item.go) this.deps.visit(item.go.to, item.go.row);
        else if (item.target) {
          const { char, index } = item.target;
          const sense = this.spots.get(char)?.[index]?.sense;
          if (sense) this.deps.visit(sense);
          else { this.local = char; this.travel(char, index); }
        } else this.tellWord(offset + i);
      });
      colorWord(make(b, 'b'), item.text, item.ranks);
      make(b, 'small', 'voy-destination', dest ? (back ? '← ' : '→ ') + dest + ' 행성' : label);
      if (item.meaning) make(b, 'span', '', item.meaning);
      if (dest) this.roadMeter(b,item.text);
    });
    this.frame(this.items[offset]);
  }
  // ───────── 별빛 퀴즈 ─────────
  private lights = new Lights();
  private quizAsked: string[] = [];
  private board?: Board;
  private quizButton(card: HTMLElement) {
    const char = this.focus!, left = this.lights.left(char);
    const b = btn(card, 'voy-button voy-spark' + (left ? ' main' : ''), left ? `별빛 퀴즈 풀기, ${left}문제 남음` : '별빛이 쉬는 중', () => {
      if (this.lights.left(char)) return this.starQuiz();
      playSound('empty');
      this.toast(`이 별은 쉬는 중이야. 다른 별 ${this.lights.rest(char)}곳을 들렀다 오면 다시 빛나!`, 2.8);
    }, left ? '별빛 퀴즈' : '별빛 쉬는 중');
    const dots = make(b, 'i', 'voy-lights');
    for (let i = 0; i < lightsPer; i++) make(dots, 'i', i < left ? 'on' : '');
  }
  /** 이 별의 글자로 한 문제. 맞히면 연료가 조금, 이미 가득하면 별사탕이 생긴다. */
  private starQuiz() {
    const char = this.focus!, spot = this.spots.get(char)?.[this.index];
    if (!spot || this.sea.docked !== char) return;
    const { terms, letters } = this.quizTable();
    const q = askStar(char, spot.gloss, terms, letters, this.yard.miss, this.quizAsked.slice(-20), this.deps.sound());
    if (!q) {
      this.endQuiz();
      return this.toast('이 별은 낱말을 조금 더 배우면 퀴즈를 내 줄 거야!');
    }
    if (import.meta.env.DEV) Object.assign(globalThis, { voyQuiz: q });
    window.clearTimeout(this.timer);
    window.clearTimeout(this.voiceAt);
    this.board?.stop();
    hush();
    this.sea.hush();
    this.sea.study(true);
    const card = this.card;
    card.className = 'voy-card quiz';
    card.replaceChildren();
    const head = make(card, 'div', 'voy-quiz-head'), dots = make(head, 'i', 'voy-lights'), left = this.lights.left(char);
    for (let i = 0; i < lightsPer; i++) make(dots, 'i', i < left ? 'on' : '');
    make(head, 'span', '', `별빛 퀴즈 · ${lightsPer - left + 1}/${lightsPer}`);
    btn(head, 'voy-button', '퀴즈 그만 풀고 별 보기', () => this.showMeaning(this.index, true), '그만');
    this.board = askBoard(card, q, terms, {
      answered: (right) => {
        this.quizAsked.push(q.key);
        this.lights.use(char);
        remember(this.yard.miss, q.key, right);
        dots.children[left - 1]?.classList.remove('on');
        if (this.sea.tank >= 0.995) {
          this.sea.sweeten(right ? 3 : 1);
          keep.set('yard', JSON.stringify(this.yard));
          return `별사탕 +${right ? 3 : 1}`;
        }
        this.sea.sip(sip(right));
        this.dock.classList.remove('sip');
        void this.dock.offsetWidth;
        this.dock.classList.add('sip');
        return `연료 +${Math.round(sip(right) * 100)}%`;
      },
      next: () => {
        if (this.lights.left(char)) return this.starQuiz();
        this.showMeaning(this.index, true);
        this.speak('별빛을 다 받았어! 다른 별도 반짝이고 있어.', 2.6);
      },
    }, this.lights.left(char) > 1 ? '다음 문제' : '별로 돌아가기');
    card.hidden = false;
    card.scrollTop = 0;
  }
  private endQuiz() {
    this.board?.stop();
    this.board = undefined;
    this.sea.study(false);
  }
  /** 콩별이가 이 별의 낱말을 하나씩 들려준다. */
  private introduce(wait: number) {
    window.clearTimeout(this.timer);
    this.timer = window.setTimeout(() => {
      if (this.sea.docked !== this.focus || !this.card.isConnected || this.card.hidden || !this.items.length) return;
      if (this.told < 0) this.told = 0;
      if (this.told >= Math.min(this.items.length, 2)) return;
      this.tellWord(this.told++);
      this.introduce(4300);
    }, wait);
  }
  private tellWord(k: number) {
    const item = this.items[k];
    if (k < this.offset || k >= this.offset + 2) this.wordPage(k - k % 2);
    this.card.querySelectorAll('.voy-word').forEach((b, i) => b.classList.toggle('now', this.offset + i === k));
    this.frame(item);
    if (item.sample) {
      this.speak(this.spots.get(this.focus!)![this.index].spoken + ' · ' + item.text, 2.6);
      this.telling = true;
    } else if (item.meaning) {
      this.speak(tell(item.text, item.meaning), 2.6);
      this.telling = true;
    }
    playSound('coin');
  }
  /** 소개하는 낱말의 그림을 사진처럼 끼운다. 그림이 없는 낱말은 큰 글자로 보여 준다. */
  private frame(item?: Item) {
    const box = this.card.querySelector<HTMLElement>('.voy-album');
    if (!box || !item || box.dataset.word === item.text) return;
    box.dataset.word = item.text;
    box.replaceChildren();
    box.hidden = false;
    colorWord(make(box, 'b'), item.text, item.ranks);
    if (item.photo !== undefined) photo(box, item.photo);
  }
  private stopStory?:()=>void;
  private close() {
    this.mission = undefined;
    this.stopStory?.();
    this.stopStory=undefined;
    if (this.sea.root.classList.contains('choosing')) {
      this.sea.root.classList.remove('choosing');
      this.card.setAttribute('aria-label', '별 소개');
      this.sea.parked = false;
    }
    window.clearTimeout(this.timer);
    this.endQuiz();
    window.clearTimeout(this.voiceAt);
    hush();
    this.card.hidden = true;
    this.caption.hidden = true;
    this.sea.hush();
  }
  private speak(text: string, seconds?: number) {
    this.telling = false;
    this.sea.say(text, seconds);
  }
  private paint(el: HTMLElement, char: string, i: number) {
    const spot = this.spots.get(char)?.[i];
    if (!spot) return;
    el.replaceChildren();
    const g = make(el, 'b', '', char);
    tint(g, spot.rank, char + spot.root);
    make(el, 'span', '', spot.gloss);
    el.setAttribute('aria-label', spot.gloss + ' ' + char + ' 별로 가기');
  }

  // ───────── 자율주행모드 ─────────
  private setAuto(on: boolean) {
    if (on && this.mission) this.close();
    if (on && this.sea.play) return;
    if (!on && this.sea.auto) this.sea.getOff();
    if (on && !this.sea.auto) {
      const origin = this.sea.docked;
      const awake = this.sea.ports().filter(p => p.meanings.length);
      if (!awake.some(p => p.char !== origin)) return this.speak('글자별을 하나 더 깨우면 출발할 수 있어!');
      this.stops = [];
      let tour = readTour(keep.json('tour'));
      if (awake.every(p => p.char === origin || tour.seen.includes(p.char)))
        tour = { round: tour.round + 1, seen: '' };
      keep.set('tour', JSON.stringify(origin ? visit(tour, origin) : tour), true);
    }
    this.sea.auto = on;
    this.sea.root.classList.toggle('auto', on);
    this.drift.replaceChildren();
    portrait(this.drift, on ? this.sea.ship.front : 'u_comet', 24);
    make(this.drift, 'span', '', on ? '주행 종료' : '자율주행모드');
    this.drift.setAttribute('aria-label', on ? '자율주행 종료' : '자율주행모드');
    this.drift.setAttribute('aria-pressed', String(on));
    const flow = this.card.querySelector('.voy-flow');
    if (flow) {
      flow.textContent = on ? '주행 종료' : '자율주행모드';
      flow.setAttribute('aria-label', on ? '자율주행 종료' : '자율주행모드');
    }
    if (on) {
      this.speak('자율주행 출발! 선로를 따라 다음 글자별로 가자!', 2.6);
      if (this.sea.docked) this.next();
      else this.nearestAny();
    }
  }
  private nearestAny() {
    const from = this.sea.view.pos;
    const tour = readTour(keep.json('tour'));
    const near = this.sea.ports().filter((p) => p.meanings.length && !tour.seen.includes(p.char))
      .sort((a, b) => Math.hypot(...a.pos.map((v, i) => v - from[i])) - Math.hypot(...b.pos.map((v, i) => v - from[i])))[0];
    if (near && !this.sea.approach(near.char)) this.go(near.char);
  }
  private go(char: string) {
    const auto = this.sea.auto;
    this.land(char);
    this.sea.auto = auto;
  }
  private next() {
    if (!this.sea.auto || !this.sea.docked) return;
    if (this.stops.length >= lastStop) return this.terminal();
    const here = this.spots.get(this.focus ?? '')?.[this.index]?.sense;
    const links = here ? neighbors(here, this.now?.learned?.rows).map(r => r.to.char) : [];
    const awake = this.sea.ports().filter(p => p.meanings.length);
    const pick = nextPort(readTour(keep.json('tour')), awake, this.sea.docked, links);
    if (!pick) return this.terminal();
    this.go(pick);
  }
  private count() {
    keep.set('candies', String(this.sea.candies));
    const balance = this.wallet;
    // A new candy starts the pop animation without forcing a layout read
    // for every pickup (several paths can cross on one flight frame).
    this.purse.classList.add('bounce');
    this.purse.replaceChildren();
    make(this.purse, 'i', 'voy-candy');
    make(this.purse, 'span', '', String(balance));
    this.purse.classList.toggle('exchangeable', balance >= goldCost && keep.linked);
    this.purse.setAttribute('aria-label', '별사탕 ' + balance + '개 · 우주 수첩과 금별 교환 · 여행 엽서');
  }
  /** 여덟 역 또는 남은 역을 모두 방문한 뒤 쉬어 간다. */
  private terminal() {
    const list = this.stops;
    this.setAuto(false);
    this.close();
    playSound('win');
    const card = this.card;
    card.className = 'voy-card finale';
    card.replaceChildren();
    make(card, 'strong', '', '종착역에 도착!');
    const tour = readTour(keep.json('tour'));
    const left = this.sea.ports().filter(p => p.meanings.length && !tour.seen.includes(p.char)).length;
    make(card, 'p', '', `글자별 ${list.length}개를 만났어. ` + (left ? `다음에 만날 별이 ${left}개 남았어!` : '깨어난 별을 모두 돌아봤어!'));
    const row = make(card, 'div', 'voy-dots');
    for (const { char, spot } of list) {
      const b = btn(row, 'voy-dot', spot.spoken + ' 듣기', () => read(spot.spoken), spot.gloss + ' ' + char);
      b.style.setProperty('--spot', spot.color);
    }
    make(card, 'p', 'voy-quiet', '눈을 깜박깜박, 어깨를 으쓱으쓱! 잠깐 쉬었다가 또 타도 돼.');
    const actions = make(card, 'div', 'voy-actions');
    btn(actions, 'voy-button main', '자율주행 한 번 더', () => this.setAuto(true), '한 바퀴 더');
    btn(actions, 'voy-button', '내려서 둘러보기', () => this.showMeaning(this.index, true), '내려서 둘러보기');
    card.hidden = false;
    this.openPost();
  }

  // ───────── 차고와 연료 ─────────
  private get wallet() {
    return remaining(this.sea.candies, this.yard.spent, keep.gold);
  }
  /** 고른 배와 부품, 꾸밈을 우주의 배에 입히고 저장한다. */
  private outfit() {
    const ship = this.garage.ship, look = this.yard.look[ship.id], hex = lamps[look?.lamp ?? 0].color;
    this.sea.engine = engine(ship, this.yard.tune[ship.id], this.yard.gear[ship.id]);
    this.sea.ship = { ...artOf(ship), hue: paints[look?.paint ?? 0].hue, lamp: [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255), mascot: look?.mascot };
    void this.sea.prepareShip();
    this.sea.tank = this.yard.fuel;
    keep.set('yard', JSON.stringify(this.yard), true);
    this.gauge();
    this.count();
  }
  /** 다른 기기에서 논 것이 오거나 아이가 바뀌면 그 기록으로 갈아입는다. */
  private adopt() {
    const switched = this.reader !== spaceCloud()?.id;
    this.sea.reloadRoads(switched);
    if (switched) { this.closePost?.(); this.sign?.remove(); this.garage.hide(); this.sea.parked=false; }
    else if (!this.card.hidden && this.card.querySelector('.voy-words')) this.wordPage(this.offset);
    this.paper.reset();
    const nextYard = readYard(keep.get('yard'));
    if(this.reader !== spaceCloud()?.id || this.yard.ship !== nextYard.ship ||
      JSON.stringify(this.yard.look[this.yard.ship])!==JSON.stringify(nextYard.look[nextYard.ship])) this.exitCourse?.();
    if (this.reader !== spaceCloud()?.id) {
      if(this.sea.auto)this.setAuto(false);
      this.workshop.close(false);
      this.reader = spaceCloud()?.id;
      this.exitGate?.();
      this.game?.stop();
      this.game = undefined;
      this.attempt = undefined;
      this.close();
    }
    if (this.dockyard.active) this.dockyard.stop(false);
    this.refreshPort();
    this.sea.candies = saved();
    Object.assign(this.yard, newYard(), nextYard);
    this.sea.garden.recall();
    this.sea.friends.recall();
    this.sea.tail = savedTail();
    this.outfit();
    this.garage.refresh();
    void this.garage.checkRank().then(() => this.gauge());
  }
  private fuelMark = '';
  private gauge() {
    const n = Math.round(this.yard.fuel * 20), fresh = this.garage.fresh.length, mark = n + '/' + fresh + this.yard.ship;
    if (mark === this.fuelMark) return;
    const more = fresh > Number(this.fuelMark.split('/')[1]?.match(/^\d+/)?.[0] ?? 0);
    this.fuelMark = mark;
    this.dock.replaceChildren();
    portrait(this.dock, artOf(this.garage.ship).front, 26);
    const bar = make(this.dock, 'i', 'voy-tank');
    bar.style.setProperty('--fuel', n * 5 + '%');
    make(this.dock, 'span', '', '차고');
    this.dock.classList.toggle('low', n <= 4);
    this.dock.classList.toggle('new', fresh > 0);
    this.dock.setAttribute('aria-label', `차고 열기, 연료 ${n * 5}%` + (fresh ? `, 새 비행선 ${fresh}대` : ''));
    if (more && !this.sea.root.hidden) this.toast('새 비행선이 열렸어! 차고로 가 보자!');
  }
  private exitGate?: () => void;
  private park(tab: 'fleet' | 'fuel' | 'assembly', visit?:BayVisit) {
    if (this.sea.play || this.exitGate || this.garage.open) return;
    this.setAuto(false);
    this.close();
    this.sea.parked = true;
    void this.sea.library.group('fleet').catch(() => {});
    const arrive = () => {
      playSound('open');
      this.garage.show(tab,visit);
    };
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return arrive();
    const ship = document.createElement('canvas');
    ship.width = 300;
    ship.height = 232;
    const s = this.garage.ship;
    void paintShip(ship, artOf(s).back, this.yard.look[s.id]);
    this.exitGate = transfer(this.sea.root, ship, arrive, () => {
      this.exitGate = undefined;
      this.sea.parked = this.garage.open;
    });
  }
  private leaveDock() {
    this.garage.hide();
    this.sea.parked = false;
    this.outfit();
    if (this.sea.docked && this.sea.docked === this.focus) this.showMeaning(this.index, true);
  }
  private towing = 0;
  private dry() {
    if (this.towing || this.garage.open) return;
    if (this.mission) this.close();
    this.setAuto(false);
    playSound('empty');
    this.speak('연료가 다 떨어졌어! 차고로 돌아가서 채우자!', 2);
    this.towing = window.setTimeout(() => {
      this.towing = 0;
      if (!this.sea.root.hidden) this.park('fuel');
    }, 1900);
  }
  private quizTable() {
    const learned = this.now?.learned, seen = new Set<string>();
    const terms = [...(learned ? learned.rows : lessonWords)].flatMap((w) => {
      const meaning = skyWord(w[0] + '/' + w[1])?.meaning, senses = parts(w);
      if (!meaning || seen.has(w[0]) || meaning.includes(w[0]) || senses.some((s, i) => s.char !== w[0][i]) || w[0].length !== senses.length) return [];
      seen.add(w[0]);
      return [{ word: w[0], meaning: meaning.replace(/[.]\s*$/, ''), ranks: rowRanks(w), roots: senses.map((s) => ({ char: s.char, gloss: s.displayGloss })) }];
    });
    const letters = [...this.spots].flatMap(([char, list]) => list.map((m) => ({ char, gloss: m.gloss, spoken: m.spoken, rank: m.rank })));
    return { terms, letters };
  }

  // ───────── 미니게임 ─────────
  private table(): Table {
    const learned = this.now?.learned, seen = new Set<string>(), words: Quiz[] = [];
    const add = (word: string, meaning: string | undefined, ranks: number[]) => {
      if (!meaning || seen.has(word) || word.length < 2 || meaning.includes(word)) return;
      seen.add(word);
      words.push({ word, meaning: meaning.replace(/[.]\s*$/, ''), ranks });
    };
    for (const w of learned ? learned.rows : lessonWords)
      if (parts(w).every((s) => this.sea.has(s.char))) add(w[0], skyWord(w[0] + '/' + w[1])?.meaning, rowRanks(w));
    const letters: Table['letters'] = [];
    for (const [char, spots] of this.spots) for (const m of spots) letters.push({ char, meaning: m, spoken: m.spoken });
    return {
      sea: this.sea, words, letters, level: 1,
      paint: (el, char, m) => {
        el.replaceChildren();
        el.style.setProperty('--spot', m.color);
        make(el, 'b', '', m.gloss);
        make(el, 'i', '', char);
      },
      say: (text, seconds) => this.speak(text, seconds),
      done: (r) => this.scored(r),
    };
  }
  private attempt?: { wallet: Challenge; cmd: Attempt };
  private reader = spaceCloud()?.id;
  private get challengeWallet() {
    return spaceCloud()?.challenge;
  }
  private bankline(el: HTMLElement, receipt: Receipt, id?: GameId) {
    const earned = Object.values(receipt.today).reduce((sum, entry) => sum + (entry?.paid || 0), 0);
    el.replaceChildren();
    const name = spaceCloud()?.name;
    const prefix = name ? name + '의 별 통장' : '별 통장';
    make(el, 'strong', '', `${prefix} ★ ${receipt.balance}`);
    el.append('  ·  오늘 도전 +' + earned);
    if (id && receipt.today[id]) {
      const paid = receipt.today[id]?.paid;
      make(
        el,
        'div',
        '',
        paid ? `오늘 ${paid}별 받았어! 내일 또 도전하자.` : '오늘 도전은 끝! 연습은 계속할 수 있어.',
      );
    }
  }
  private choose() {
    this.sea.parked = true;
    this.sea.root.classList.add('choosing');
    this.card.setAttribute('aria-label', '글자별 놀이동산');
    this.card.hidden = false;
    this.card.scrollTop = 0;
  }
  private challenge(id: GameId) {
    this.close();
    const g = games.find((g) => g.id === id)!;
    const card = this.card;
    card.className = 'voy-card challenge';
    card.replaceChildren();
    portrait(card, g.art, 68);
    make(card, 'strong', '', g.name);
    const bank = make(card, 'div', 'voy-bank');
    bank.setAttribute('role', 'status');
    const levelsBox = make(card, 'div', 'voy-levels');
    const msg = make(card, 'p', 'voy-quiet');
    const actions = make(card, 'div', 'voy-actions');
    const wallet = this.challengeWallet;
    let level: Level = 1;
    const alive = () =>
      bank.isConnected && !card.hidden && !this.sea.root.hidden && this.reader === spaceCloud()?.id;
    let pending: Attempt | undefined;
    const go = btn(
      actions,
      'voy-button main voy-challenge-go',
      '오늘의 별 도전',
      async () => {
        if (!wallet || go.disabled || !alive()) return;
        pending ??= { game: id, level, ticket: crypto.randomUUID() };
        const cmd = pending;
        for (const b of card.querySelectorAll('button')) b.disabled = true;
        go.textContent = '준비 중…';
        try {
          const receipt = await wallet(cmd);
          if (!alive()) return;
          if (receipt.entry?.ticket !== cmd.ticket || receipt.entry.paid !== undefined) return this.challenge(id);
          this.start(id, { wallet, cmd });
        } catch {
          if (!alive()) return;
          msg.textContent = '연결을 확인하고 다시 눌러 줘. 같은 도전으로 이어져.';
          go.textContent = '다시 연결';
          go.disabled = false;
          back.disabled = practice.disabled = false;
        }
      },
      '오늘의 별 도전',
    );
    go.hidden = true;
    const practice = btn(actions, 'voy-button', '연습하기', () => this.start(id, undefined, level), '연습하기');
    const back = btn(actions, 'voy-button', '다른 놀이', () => this.playground(), '다른 놀이');
    const buttons = levels.map((label,i)=>{
      const l=(i+1) as Level;
      const hint=preview(id,l);
      const b=btn(levelsBox,'voy-level',label+' · '+hint,()=>{
        level=l;
        buttons.forEach((other,j)=>other.setAttribute('aria-pressed',String(i===j)));
        go.textContent=`${l}별 도전하기`;
        go.setAttribute('aria-label',go.textContent);
      },label);
      make(b,'b','');
      make(b,'small','',hint);
      b.setAttribute('aria-pressed',String(i===0));
      return b;
    });
    this.choose();
    if (!wallet) {
      bank.textContent = '로그인하면 별 통장에 별을 모을 수 있어.';
      msg.textContent = '지금은 마음껏 연습해 봐!';
      return;
    }
    bank.textContent = '별 통장 확인 중…';
    void wallet()
      .then((receipt) => {
        if (!alive()) return;
        this.bankline(bank, receipt, id);
        if (receipt.today[id]) {
          msg.textContent = '이 놀이의 다음 별 도전은 한국 시간 밤 12시에 열려.';
          return;
        }
        buttons.forEach((b,i)=>{
          b.querySelector('b')!.textContent=`+${i+1} ★`;
          b.querySelector('small')!.textContent+=' · '+targets[id][i];
          b.setAttribute('aria-label',`${levels[i]} · ${targets[id][i]} · ${i+1}별`);
        });
        msg.textContent = '놀이마다 하루 한 번! 시작하면 기회를 써. 연습은 몇 번이든 할 수 있어.';
        go.textContent = level + '별 도전하기';
        go.setAttribute('aria-label', go.textContent);
        go.hidden = false;
      })
      .catch(() => {
        if (!alive()) return;
        bank.textContent = '통장 연결이 잠시 끊겼어. 연습은 할 수 있어!';
        btn(actions, 'voy-button', '통장 다시 확인', () => this.challenge(id), '다시 확인');
      });
  }
  private async pay(r: Result, attempt: NonNullable<VoyageHome['attempt']>, line: HTMLElement) {
    const { wallet, cmd } = attempt;
    line.replaceChildren('별 통장 확인 중…');
    try {
      const receipt = await wallet({ ...cmd, result: { score: r.score, total: r.total, first: r.first } });
      if (!line.isConnected || this.card.hidden) return;
      const paid = receipt.entry?.paid;
      if (paid) {
        line.classList.add('voy-star-win');
        const name = spaceCloud()?.name;
        line.textContent = `★ +${paid}  ·  ${name ? name + '의 ' : ''}별 통장 ${receipt.balance}별`;
        if (location.pathname.startsWith('/wordverse/')) {
          const link = make(line, 'a', 'voy-passbook', '통장 보기 ›') as HTMLAnchorElement;
          link.href = '/playground/?coins=1';
        }
        playSound('plink');
      } else line.textContent = '아깝다! 오늘은 연습하고 내일 다시 도전하자.';
    } catch {
      if (!line.isConnected || this.card.hidden) return;
      line.textContent = '통장에 담겼는지 확인하지 못했어. ';
      btn(line, 'voy-button', '입금 다시 확인', () => void this.pay(r, attempt, line), '다시 확인');
    }
  }

  private playground() {
    if (this.game && this.sea.play) {
      this.game.stop();
      this.game = undefined;
    }
    if (!this.card.hidden && this.card.classList.contains('arcade')) return this.close();
    this.setAuto(false);
    this.close();
    this.sea.read();
    const card = this.card,
      t = this.table(),
      best = records();
    const chars = new Set(t.letters.map((l) => l.char)).size;
    card.className = 'voy-card arcade';
    card.replaceChildren();
    make(card, 'strong', '', '글자별 놀이동산');
    const wallet = this.challengeWallet,
      bank = make(card, 'div', 'voy-bank', wallet ? '놀이마다 하루 한 번 별 도전' : '로그인하면 별 도전이 열려!');
    const badges = new Map<GameId, HTMLElement>();
    if (wallet)
      void wallet()
        .then((receipt) => {
          if (!bank.isConnected) return;
          this.bankline(bank, receipt);
          for (const [id, b] of badges) {
            const entry = receipt.today[id];
            b.textContent = entry
              ? entry.paid
                ? '오늘 +' + entry.paid + '별 · 연습 가능'
                : '오늘 도전 끝 · 연습 가능'
              : '★ 별 도전 가능';
          }
        })
        .catch(() => {
          bank.textContent = '통장 연결 대기 · 연습 가능';
        });
    btn(card,'voy-button ff-replay','첫 비행 체험',()=>this.deps.flight(),'✦ 첫 비행 · 종이배와 수중 열차 ›');
    const book=btn(card,'voy-story','이야기 구조대',()=>{
      this.close();
      card.className='voy-card challenge stories';
      this.stopStory=story(card,{back:()=>this.playground(),enabled:()=>this.deps.sound(),sound:kind=>this.sea.sounds.sound(kind)});
      this.choose();
      card.setAttribute('aria-label','이야기 구조대');
    });
    pixelModel(book,'sail',58);
    const headline=make(book,'span','voy-game-text');
    make(headline,'b','','이야기 구조대');
    make(headline,'span','','뜻을 이으면 그림이 움직여! · 자유 놀이');
    make(book,'b','','›');
    const words = new Set(t.words.map(q=>q.word));
    const letters = [...new Set(t.letters.map(l=>l.char))];
    for (const g of games) {
      const open = chars >= g.letters && t.words.length >= g.words &&
        (g.id!=='rail' || t.words.some(q=>railQuestion(q,words,letters))) &&
        (g.id!=='bubble'|| t.words.some(q=>q.word.length<=3));
      const b = btn(card, 'voy-game-pick' + (open ? '' : ' locked'), g.name, () => {
        if (!open) return this.speak('별을 조금만 더 깨우면 할 수 있어!', 2.2);
        this.challenge(g.id);
      });
      portrait(b, g.art, 56);
      const side = make(b, 'span', 'voy-game-text');
      make(side, 'b', '', g.name);
      make(
        side,
        'span',
        '',
        open ? g.about : `글자별 ${g.letters}개와 낱말 ${Math.max(g.words, 1)}개를 배우면 열려.`,
      );
      if (wallet && open) badges.set(g.id, make(side, 'small', '', ''));
      if (best[g.id] !== undefined) make(side, 'small', '', `최고 기록 ${best[g.id]}${g.unit}`);
    }
    const actions = make(card, 'div', 'voy-actions');
    btn(actions, 'voy-button', '닫기', () => this.close(), '닫기');
    this.choose();
  }
  private start(id: GameId, attempt?: VoyageHome['attempt'], practice: Level = 1) {
    this.attempt = attempt;
    this.close();
    hush();
    this.lastGame = id;
    this.lastLevel = attempt?.cmd.level ?? practice;
    this.game = begin[id]({ ...this.table(), level: this.lastLevel });
    const bar = this.sea.root.querySelector<HTMLElement>('.voy-game small');
    if (bar)
      bar.dataset.quest = attempt ? '★ ' + attempt.cmd.level + '  ' + targets[id][attempt.cmd.level - 1] : '연습';
  }
  private lastLevel: Level = 1;
  private lastGame: GameId = 'race';
  private scored(r: Result) {
    this.game = undefined;
    const attempt = this.attempt;
    this.attempt = undefined;
    const g = games.find((x) => x.id === r.id)!,
      best = records(),
      old = best[r.id];
    const record = old === undefined || (g.less ? r.score < old : r.score > old);
    if (record) {
      best[r.id] = r.score;
      keep.set('best', JSON.stringify(best));
    }
    const card = this.card;
    card.className = 'voy-card finale';
    card.replaceChildren();
    make(card, 'strong', '', g.name);
    const bank = make(card, 'div', 'voy-bank');
    bank.setAttribute('role', 'status');
    if (attempt && attempt.cmd.game === r.id) void this.pay(r, attempt, bank);
    else bank.textContent = '연습 완료 · 별 도전 기록은 그대로야!';
    make(card, 'p', '', r.text);
    if (record && old !== undefined) make(card, 'p', 'voy-record', '새 기록이야!');
    make(card, 'p', 'voy-quiet', `비행선 꾸미기용 별사탕 ${r.candies}개를 받았어.`);
    if (r.learned.length) {
      const review = r.learned.some(item => typeof item !== 'string');
      const caption = make(card, 'div', 'voy-recap-note',
        review ? '낱말을 누르면 뜻이 보여!' : '이번에 만난 글자');
      caption.setAttribute('role', 'status');
      const row = make(card, 'div', 'voy-recap');
      for (const item of r.learned) {
        if (typeof item === 'string') {
          make(row, 'span', '', item);
          continue;
        }
        const chip = btn(row, 'voy-recall', item.word + ' 뜻 보기', () => {
          row.querySelector('[aria-pressed=true]')?.setAttribute('aria-pressed', 'false');
          chip.setAttribute('aria-pressed', 'true');
          caption.textContent = item.word + ' · ' + item.meaning;
        });
        chip.setAttribute('aria-pressed', 'false');
        colorWord(chip, item.word, item.ranks);
      }
    }
    const actions = make(card, 'div', 'voy-actions');
    btn(actions, 'voy-button main', '한 번 더 연습', () => this.start(this.lastGame, undefined, this.lastLevel), '한 번 더 연습');
    if (!attempt && this.challengeWallet)
      btn(actions, 'voy-button', '별 도전 확인', () => this.challenge(this.lastGame), '별 도전 확인');
    btn(actions, 'voy-button', '다른 놀이 고르기', () => this.playground(), '다른 놀이');
    btn(actions, 'voy-button', '둘러보기', () => this.close(), '둘러보기');
    this.choose();
  }
  private toastAt = 0;
  private toast(text: string, seconds = 2.6) {
    let el = this.sea.root.querySelector<HTMLElement>('.voy-toast');
    el ??= make(this.sea.root, 'div', 'voy-toast');
    el.textContent = text;
    el.classList.remove('on');
    void el.offsetWidth;
    el.classList.add('on');
    window.clearTimeout(this.toastAt);
    this.toastAt = window.setTimeout(() => el!.classList.remove('on'), seconds * 1000);
  }
  /** 만난 친구와 별사탕으로 고르는 배 꼬리. 아직 못 만난 친구는 그림자로 보인다. */
  private exchanging = false;
  private goldCounter(card: HTMLElement) {
    const cloud = spaceCloud();
    let quote = keep.gold;
    const box = make(card, 'div', 'voy-gold');
    const note = make(box, 'div', 'voy-gold-note');
    note.setAttribute('role', 'status');
    const button = btn(box, 'voy-button main', '별사탕 500개를 놀이터 1별로 바꾸기', async () => {
      if (this.exchanging || !cloud?.exchange || cloud.id !== spaceCloud()?.id || this.wallet < goldCost) return;
      this.exchanging = button.disabled = true;
      button.textContent = '확인 중…';
      try {
        await keep.sync();
        if (spaceCloud()?.id !== cloud.id || !button.isConnected || card.hidden) return;
        const result = await cloud.exchange(quote);
        keep.rememberGold(cloud.id, result.count);
        if (spaceCloud()?.id !== cloud.id) return;
        this.count();
        if (!button.isConnected) return;
        note.textContent = (result.added ? '금별 +1! ' : '이미 교환했어. ') + cloud.name + '의 통장 ' + result.balance + '별 · 별사탕 ' + this.wallet + '개';
        button.textContent = '교환 완료';
        if (result.added) { playSound('coin'); box.classList.add('earned'); }
        if (this.wallet >= goldCost) {
          button.disabled = false;
          button.textContent = '500개 더 교환';
          quote = result.count;
        }
      } catch (error) {
        note.textContent = error instanceof Error && error.message === 'short' ? '저장된 별사탕이 아직 모자라. 잠시 뒤 다시 확인해 줘.' : '통장 연결을 확인한 뒤 다시 눌러 줘.';
        button.disabled = false;
        button.textContent = '다시 확인';
      } finally { this.exchanging = false; }
    }, '금별 교환');
    note.textContent = '별사탕 ' + this.wallet + '개 · 500개로 놀이터 1별' + (!cloud?.exchange ? ' · 로그인하면 바꿀 수 있어.' : '');
    button.disabled = !cloud?.exchange || this.wallet < goldCost;
  }
  private notebook() {
    if (!this.card.hidden && this.card.classList.contains('notebook')) {
      this.close();
      if (this.sea.docked && this.sea.docked === this.focus) this.showMeaning(this.index, true);
      return;
    }
    this.close();
    this.sea.read();
    const card = this.card, awake = this.sea.ports().filter((p) => p.meanings.length).length;
    card.className = 'voy-card notebook';
    card.replaceChildren();
    make(card, 'strong', '', '콩별이의 우주 수첩');
    btn(card, 'voy-button voy-post-entry', '오늘의 여행 엽서 열기', () => this.openPost(), '✦ 오늘의 여행 엽서  ›');
    this.goldCounter(card);
    trainOptions(card);
    const tabs = make(card, 'div', 'voy-dots voy-tabs');
    for (const [id, name] of [['finds', '볼거리 도감'], ['friends', '친구'], ['tails', '배 꼬리']] as const) {
      const b = btn(tabs, 'voy-dot', name + ' 보기', () => {
        this.tab = id;
        this.close();
        this.notebook();
      }, name);
      b.setAttribute('aria-pressed', String(this.tab === id));
      b.style.setProperty('--spot', '#ffcf5c');
    }
    if (this.tab === 'finds') this.album(card);
    if (this.tab === 'friends') {
    const grid = make(card, 'div', 'voy-friends');
    for (const [kind, info] of Object.entries(friendInfo)) {
      const met = this.sea.met.has(kind), here = awake >= info.need;
      const cell = btn(grid, 'voy-friend' + (met ? ' met' : ''), met ? info.name + ' 찾아가기' : here ? '아직 못 만난 친구 찾아가기' : `별 ${info.need}개를 깨우면 오는 친구`, () => {
        if (!here) return this.speak(`별을 ${info.need - awake}개 더 깨우면 놀러 온대!`, 2.4);
        const sign = document.createElement('div');
        portrait(sign, kind, 40);
        sign.classList.toggle('met', met);
        this.sea.seek(kind, sign);
        this.speak('저쪽에 있어! 꾹 눌러서 날아가 보자!', 2.6);
      });
      portrait(cell, kind, 76);
      make(cell, 'b', '', met ? info.name : '???');
      make(cell, 'small', '', met ? '또 만나러 가기' : here ? '찾으러 가기' : `별 ${info.need}개면 와`);
    }
    }
    if (this.tab === 'tails') {
    this.tailRow(card);
    }
    const next = nextFriend(awake);
    if (next && this.tab === 'friends') make(card, 'p', 'voy-quiet', `별을 ${next - awake}개 더 깨우면 새 친구가 놀러 와.`);
    make(card, 'p', 'voy-quiet', keep.linked ? '별사탕, 도감, 비행선은 이 아이의 계정에 저장돼. 다른 기기에서도 이어서 놀 수 있어.' : '지금은 이 기기에만 저장돼. 로그인하면 다른 기기에서도 이어서 놀 수 있어.');
    const actions = make(card, 'div', 'voy-actions');
    btn(actions, 'voy-button', '수첩 닫기', () => this.notebook(), '닫기');
    card.hidden = false;
  }
  private tailRow(card: HTMLElement) {
    make(card, 'p', 'voy-tail-title', '배 꼬리 고르기');
    const row = make(card, 'div', 'voy-dots');
    tails.forEach((tail, i) => {
      const open = this.sea.candies >= tail.need;
      const b = btn(row, 'voy-dot', open ? tail.name + ' 꼬리' : tail.name + ' 꼬리, 별사탕 ' + tail.need + '개 필요', () => {
        if (!open) return this.speak(`별사탕을 ${tail.need - this.sea.candies}개 더 모으면 ${tail.name} 꼬리를 달 수 있어!`, 2.4);
        this.sea.tail = i;
        keep.set('tail', String(i), true);
        playSound('catch');
        if (this.garage.open) this.garage.show('look');
        else {
          this.close();
          this.notebook();
        }
      }, open ? tail.name : '별사탕 ' + tail.need);
      b.setAttribute('aria-pressed', String(this.sea.tail === i));
      b.classList.toggle('locked', !open);
      b.style.setProperty('--spot', tail.color);
    });
  }
  private tab: 'finds' | 'friends' | 'tails' = 'finds';
  /** 눌러 본 볼거리를 구역별로 모은다. 아직 못 본 것은 그림자로 보인다. */
  private album(card: HTMLElement) {
    const garden = this.sea.garden;
    const row = (title: string, list: { art: string; name: string }[]) => {
      const n = garden.count(list.map((o) => o.art));
      const box = make(card, 'details', 'voy-shelf') as HTMLDetailsElement;
      const head = make(box, 'summary', '');
      make(head, 'b', '', title);
      make(head, 'small', '', `${n}/${list.length}`);
      const grid = make(box, 'div', 'voy-finds');
      box.addEventListener('toggle', () => {
        if (!box.open || grid.childElementCount) return;
        for (const o of list) {
          const on = garden.found.has(o.art), cell = make(grid, 'span', 'voy-find' + (on ? ' met' : ''));
          portrait(cell, o.art, 52);
          make(cell, 'small', '', on ? o.name : '?');
        }
      });
      return box;
    };
    row('뜻 놀이기구', rideArts.map((art) => ({ art, name: rideNames(this.spots).get(art) ?? '놀이기구' }))).open = true;
    for (const z of zones) row(z.title, z.sights);
    make(card, 'p', 'voy-quiet', '우주에서 볼거리를 톡 누르면 도감에 담겨. 글자별을 깨울수록 새로운 것이 생겨나!');
  }
}
const lastStop = 8;
const records = (): Partial<Record<GameId, number>> => {
  const o = keep.json('best');
  return o && typeof o === 'object' ? o : {};
};
/** 도감에서 놀이기구 이름으로 쓸, 내가 배운 뜻. */
const rideNames = (spots: Map<string, Spot[]>) => {
  const names = new Map<string, string>();
  for (const [char, list] of spots) for (const m of list) if (!names.has(m.ride.art)) names.set(m.ride.art, m.gloss + ' ' + char);
  return names;
};
