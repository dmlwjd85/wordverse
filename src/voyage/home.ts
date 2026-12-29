// "나의 우주" 화면과 도트 우주를 잇는다. 배운 뜻과 낱말만 별이 되는 규칙은 그대로다.
import './voyage.css';
import { btn, colorWord, icon, make, tint } from '../ui';
import { refresh } from '../icons';
import { entriesFor } from '../allMeanings';
import { connectionsFor } from '../dictionary';
import { dictionaryEntries } from '../malbitFeed';
import { colors, meaningsFor, neighbors, rowRanks, wordRanks, type Sense } from '../lexicon';
import { constellationWords, skyWord } from '../constellation';
import { wakingDay, type Earned } from '../expedition';
import { starMap } from '../skyMap';
import { placeFor } from '../places';
import { sceneFile } from '../picture';
import type { Word } from '../words';
import data from './atlas.json';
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
  available(char: string): Sense[];
  usable(row: Word): boolean;
  seen(sense: Sense): boolean;
  adult(): boolean;
  note(text: string, symbol: string): void;
  failed(): void;
};
export type Now = { focus: Sense; word?: Word; learned?: Earned };
type Spot = Meaning & { rank: number; root: string; sense?: Sense };
type Item = { text: string; ranks: number[]; meaning: string; photo?: number; go?: { to: Sense; row: Word } };

const scale = 235;
const candyKey = 'malbit:space-candy:1';
const saved = () => {
  try {
    const n = Number(localStorage.getItem(candyKey));
    return Number.isSafeInteger(n) && n > 0 ? n : 0;
  } catch {
    return 0;
  }
};
const tailKey = 'malbit:space-tail:1';
const savedTail = () => {
  try {
    const n = Number(localStorage.getItem(tailKey));
    return tails[n] && tails[n].need <= saved() ? n : 0;
  } catch {
    return 0;
  }
};
/** 기존 낱말 그림을 성긴 격자와 적은 색으로 다시 찍어 도트 사진으로 만든다. */
function photo(parent: HTMLElement, frame: number) {
  const canvas = make(parent, 'canvas', 'voy-photo') as HTMLCanvasElement;
  const w = (canvas.width = 148), h = (canvas.height = 72);
  const image = new Image();
  image.onload = () => {
    const c = canvas.getContext('2d', { willReadFrequently: true })!;
    c.imageSmoothingQuality = 'high';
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
  const [x, y, w, h] = (data.frames as Record<string, number[]>)[name];
  const el = make(parent, 'i', 'voy-portrait'), k = width / Math.max(w, h);
  el.style.cssText = `width:${w * k}px;height:${h * k}px;background:url(${import.meta.env.BASE_URL}voyage/atlas.webp?v=${data.version}) ${-x * k}px ${-y * k}px/${data.width * k}px ${data.height * k}px`;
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

/** 화면을 움직이지 않고 목록 안에서만 그 낱말이 보이게 민다. */
function reveal(box: HTMLElement, item: HTMLElement) {
  const card = box.closest<HTMLElement>('.voy-card')!;
  if (box.scrollWidth > box.clientWidth + 4) box.scrollTo({ left: item.offsetLeft - box.offsetLeft - 8, behavior: 'smooth' });
  const a = item.getBoundingClientRect(), b = card.getBoundingClientRect();
  if (a.bottom > b.bottom - 8) card.scrollBy({ top: a.bottom - b.bottom + 14, behavior: 'smooth' });
  else if (a.top < b.top + 8) card.scrollBy({ top: a.top - b.top - 14, behavior: 'smooth' });
}

export class VoyageHome {
  private sea: Voyage;
  private spots = new Map<string, Spot[]>();
  private stamp = '';
  private card: HTMLElement;
  private caption: HTMLElement;
  private purse: HTMLButtonElement;
  private fresh: HTMLButtonElement;
  private drift: HTMLButtonElement;
  private focus?: string;
  private local?: string;
  private slow = false;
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
        if (char !== this.focus) return;
        if (this.card.classList.contains('notebook') && !this.card.hidden) return;
        playSound('turn');
        this.showMeaning(i);
      },
      leave: () => this.close(),
      paint: (el, char, i) => this.paint(el, char, i),
      say: (text, seconds) => this.speak(text, seconds),
      sound: playSound,
      edge: () => this.speak('별바람이 배를 돌려줬어! 잠든 별을 깨우면 더 멀리까지 갈 수 있대.', 4),
    });
    const root = this.sea.root;
    this.caption = make(root, 'div', 'voy-caption');
    this.caption.hidden = true;
    this.card = make(root, 'section', 'voy-card');
    this.card.hidden = true;
    this.card.setAttribute('aria-label', '별 소개');
    for (const type of ['pointerdown', 'focusin', 'wheel']) this.card.addEventListener(type, () => this.sea.read(), { passive: true });
    const hud = make(root, 'div', 'voy-hud');
    this.purse = btn(hud, 'voy-purse', '우주 수첩 열기', () => this.notebook());
    this.fresh = btn(hud, 'voy-fresh', '아직 가 보지 않은 별로 가기', () => this.nearestFresh());
    this.drift = btn(root, 'voy-drift', '흘러가기', () => this.setAuto(!this.sea.auto));
    this.sea.candies = saved();
    this.sea.tail = savedTail();
    root.addEventListener('voyage-candy', () => this.count());
    root.addEventListener('voyage-friend', () => this.count());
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
    return home;
  }

  // ───────── 별지도 만들기 ─────────
  private meanings(char: string, learned?: Earned): Spot[] {
    const senses = this.deps.available(char);
    if (!learned) {
      const list = entriesFor(char);
      if (list.length)
        return list.slice(0, 8).map((e) => {
          const sense = meaningsFor(char).find((s) => s.root === e.root) ?? meaningsFor(char).find((s) => s.rank === e.grade - 1);
          return { id: char + e.root, gloss: e.hun, color: colors[e.grade - 1], theme: themeFor(e.hun), rank: e.grade - 1, root: e.root, sense };
        });
    }
    return senses.map((s) => ({
      id: s.id, gloss: s.displayGloss, color: colors[s.rank], theme: themeFor(s.displayGloss), rank: s.rank, root: s.root, sense: s,
    }));
  }
  private build({ learned }: Now) {
    this.spots.clear();
    const ports: Port[] = [];
    const add = (char: string, pos: Vec) => {
      const meanings = learned && !learned.letters.has(char) ? [] : this.meanings(char, learned);
      this.spots.set(char, meanings);
      ports.push({ char, pos, meanings, day: wakingDay.get(char), seen: !learned || meanings.some((m) => m.sense && this.deps.seen(m.sense)) });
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
    this.now = now;
    const stamp = now.learned ? [...now.learned.stars].map((s) => s.id).join() : 'all' + dictionaryEntries().length;
    if (stamp !== this.stamp) {
      this.stamp = stamp;
      this.build(now);
    }
    this.sea.show();
    this.sea.refit();
    const { char } = now.focus;
    if (this.local && this.focus === this.local && this.lastSense === now.focus) return;
    this.local = undefined;
    const i = this.spots.get(char)?.findIndex((m) => m.sense === now.focus) ?? -1;
    if (char === this.focus && this.sea.docked === char) {
      if (this.lastSense !== now.focus && i >= 0) {
        this.sea.turnTo(i);
        this.showMeaning(i);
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
  private lastSense?: Sense;
  private wanted = false;
  /** 다음 update는 아이가 별을 고른 것이다. */
  call() {
    this.wanted = true;
  }
  private travel(char: string, index: number, word?: Word) {
    if (!this.sea.has(char)) return;
    this.close();
    this.focus = char;
    this.index = index;
    const spot = this.spots.get(char)![index];
    const slow = this.slow;
    this.slow = false;
    if (word) {
      this.caption.replaceChildren();
      colorWord(make(this.caption, 'b'), word[0], rowRanks(word));
      const meaning = skyWord(word[0] + '/' + word[1])?.meaning;
      if (meaning) make(this.caption, 'span', '', meaning);
      this.caption.hidden = false;
    } else if (!this.welcomed) {
      const awake = this.sea.ports().filter((p) => p.meanings.length).length;
      this.caption.replaceChildren();
      make(this.caption, 'b', '', '나의 우주');
      make(this.caption, 'span', '', `내가 깨운 별 ${awake}개가 반짝이고 있어`);
      this.caption.hidden = false;
    }
    this.sea.go(char, { word: word?.[0], theme: spot?.theme ?? 'star', slow }, index);
    if (this.sea.docked === char) this.arrived(char, false);
  }
  hide() {
    this.setAuto(false);
    this.sea.hide();
    window.clearTimeout(this.timer);
  }

  // ───────── 별 고르기 ─────────
  private land(char: string) {
    const list = this.spots.get(char);
    if (!list?.length) return;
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
    if (next) this.land(next.char);
  }
  private freshOnes() {
    return this.sea.ports().filter((p) => p.meanings.length && !p.seen);
  }
  private freshCount() {
    const n = this.freshOnes().length;
    this.fresh.hidden = !n;
    this.fresh.replaceChildren();
    make(this.fresh, 'i', 'voy-gift');
    make(this.fresh, 'span', '', `처음 가는 별 ${n}`);
  }

  // ───────── 별에 머물기 ─────────
  private arrived(char: string, first: boolean) {
    this.caption.hidden = true;
    this.freshCount();
    this.focus = char;
    const list = this.spots.get(char);
    if (!list?.length) return;
    this.showMeaning(Math.min(this.index, list.length - 1), true);
    if (!this.welcomed) {
      this.welcomed = true;
      this.speak('안녕, 나는 콩별이! 꾹 누르면 그쪽으로 날아가고, 별을 톡 누르면 데려다줄게!', 5.5);
      this.told = -1;
      this.introduce(7200);
    } else if (first) {
      this.speak('와, 처음 온 별이다! 별사탕 선물도 있어!', 2.4);
      this.introduce(3200);
    } else this.introduce(900);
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
      if (!w.word.includes(this.focus!) || items.some((i) => i.text === w.word)) continue;
      items.push({ text: w.word, ranks: wordRanks(w.word, w.roots), meaning: w.meaning });
    }
    return items.slice(0, 7);
  }
  private showMeaning(i: number, fresh = false) {
    const char = this.focus!, list = this.spots.get(char);
    const spot = list?.[i];
    if (!list || !spot || (!fresh && this.sea.docked !== char)) return;
    window.clearTimeout(this.timer);
    // 앞 뜻의 낱말 풀이가 새 뜻 옆에 남으면 헷갈리므로 말풍선을 먼저 거둔다.
    if (this.telling) this.sea.hush();
    this.telling = false;
    this.index = i;
    this.items = this.wordsFor(spot);
    this.told = 0;
    const card = this.card;
    card.className = 'voy-card';
    card.style.setProperty('--tone', spot.color);
    card.replaceChildren();
    const head = make(card, 'header', 'voy-head');
    const big = make(head, 'strong', 'voy-big', char);
    tint(big, spot.rank, char + spot.root);
    const side = make(head, 'div', 'voy-meaning');
    make(side, 'b', '', spot.gloss);
    if (list.length > 1) {
      make(side, 'small', '', `빙글빙글 도는 별 · 뜻 ${list.length}개`);
      const dots = make(card, 'div', 'voy-dots');
      list.forEach((m, k) => {
        const b = btn(dots, 'voy-dot', m.gloss + ' 뜻 보기', () => {
          if (m.sense && m.sense !== this.now?.focus) this.deps.visit(m.sense);
          else {
            this.sea.turnTo(k);
            this.showMeaning(k);
          }
        }, m.gloss);
        b.setAttribute('aria-pressed', String(k === i));
        b.style.setProperty('--spot', m.color);
      });
    } else make(side, 'small', '', '이 별의 뜻');
    make(card, 'div', 'voy-album').hidden = !this.items.length;
    if (this.items.length) {
      const box = make(card, 'div', 'voy-words');
      this.items.forEach((item, k) => {
        const b = btn(box, 'voy-word' + (item.go ? ' go' : ''), item.text + (item.go ? ' · ' + item.go.to.char + ' 별로 여행' : ' · 뜻 듣기'), () => {
          if (item.go) this.deps.visit(item.go.to, item.go.row);
          else this.tellWord(k);
        });
        colorWord(make(b, 'b'), item.text, item.ranks);
        if (item.go) make(b, 'i', 'voy-ship');
        if (item.meaning) make(b, 'span', '', item.meaning);
      });
    } else make(card, 'p', 'voy-quiet', '이 뜻의 낱말은 아직 준비하고 있어.');
    const row = make(card, 'div', 'voy-actions');
    btn(row, 'voy-button', spot.gloss + ' ' + char + ' 자세히 보기', () => (spot.sense ? this.deps.open(spot.sense) : this.deps.all(char)), '뜻과 낱말');
    btn(row, 'voy-button voy-flow', '별 사이를 천천히 흘러가기', () => this.setAuto(true), '흘러가기');
    card.hidden = false;
    this.frame(this.items[0]);
    refresh();
    if (!fresh) this.introduce(700);
  }
  /** 콩별이가 이 별의 낱말을 하나씩 들려준다. */
  private introduce(wait: number) {
    window.clearTimeout(this.timer);
    this.timer = window.setTimeout(() => {
      if (this.sea.docked !== this.focus || !this.card.isConnected || this.card.hidden || !this.items.length) return;
      if (this.told < 0) this.told = 0;
      if (this.told >= this.items.length) return;
      this.tellWord(this.told++);
      this.introduce(4300);
    }, wait);
  }
  private tellWord(k: number) {
    const item = this.items[k];
    this.card.querySelectorAll('.voy-word').forEach((b, i) => {
      b.classList.toggle('now', i === k);
      if (i === k && b.parentElement) reveal(b.parentElement, b as HTMLElement);
    });
    this.frame(item);
    if (item.meaning) {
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
  private close() {
    window.clearTimeout(this.timer);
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

  // ───────── 흘러가기와 주머니 ─────────
  private setAuto(on: boolean) {
    this.sea.auto = on;
    this.drift.replaceChildren();
    icon(this.drift, on ? 'pause' : 'wind');
    make(this.drift, 'span', '', on ? '멈추기' : '흘러가기');
    this.drift.setAttribute('aria-label', on ? '흘러가기 멈추기' : '별 사이를 천천히 흘러가기');
    this.drift.setAttribute('aria-pressed', String(on));
    refresh();
    if (on) {
      if (this.sea.docked) this.next();
      else this.nearestAny();
    }
  }
  private nearestAny() {
    const from = this.sea.view.pos;
    const near = this.sea.ports().filter((p) => p.meanings.length)
      .sort((a, b) => Math.hypot(...a.pos.map((v, i) => v - from[i])) - Math.hypot(...b.pos.map((v, i) => v - from[i])))[0];
    this.slow = true;
    if (near) this.go(near.char);
  }
  private go(char: string) {
    const auto = this.sea.auto;
    this.land(char);
    this.sea.auto = auto;
  }
  private past: string[] = [];
  private next() {
    const here = this.spots.get(this.focus ?? '')?.[this.index]?.sense;
    const learned = this.now?.learned?.rows;
    const all = this.sea.ports().filter((p) => p.meanings.length && p.char !== this.focus);
    if (!all.length) return this.setAuto(false);
    const routes = here ? neighbors(here, learned).map((r) => r.to.char).filter((c) => this.sea.has(c) && c !== this.focus) : [];
    const pool = routes.filter((c) => !this.past.includes(c));
    const pick = pool[Math.floor(Math.random() * pool.length)] ?? all.filter((p) => !this.past.includes(p.char))
      .sort((a, b) => a.far - b.far)[0]?.char ?? all[0].char;
    this.past = [...this.past.slice(-7), pick];
    this.slow = true;
    this.go(pick);
  }
  private count() {
    try {
      localStorage.setItem(candyKey, String(this.sea.candies));
    } catch {
      /* 이번 여행에서만 센다. */
    }
    this.purse.replaceChildren();
    make(this.purse, 'i', 'voy-candy');
    make(this.purse, 'span', '', String(this.sea.candies));
    this.purse.classList.remove('bounce');
    void this.purse.offsetWidth;
    this.purse.classList.add('bounce');
  }
  /** 만난 친구와 별사탕으로 고르는 배 꼬리. 아직 못 만난 친구는 그림자로 보인다. */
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
    make(card, 'p', 'voy-tail-title', '배 꼬리 고르기');
    const row = make(card, 'div', 'voy-dots');
    tails.forEach((tail, i) => {
      const open = this.sea.candies >= tail.need;
      const b = btn(row, 'voy-dot', open ? tail.name + ' 꼬리' : tail.name + ' 꼬리, 별사탕 ' + tail.need + '개 필요', () => {
        if (!open) return this.speak(`별사탕을 ${tail.need - this.sea.candies}개 더 모으면 ${tail.name} 꼬리를 달 수 있어!`, 2.4);
        this.sea.tail = i;
        try {
          localStorage.setItem(tailKey, String(i));
        } catch {
          /* 이번 여행에서만 쓴다. */
        }
        playSound('catch');
        this.close();
        this.notebook();
      }, open ? tail.name : '별사탕 ' + tail.need);
      b.setAttribute('aria-pressed', String(this.sea.tail === i));
      b.classList.toggle('locked', !open);
      b.style.setProperty('--spot', tail.color);
    });
    const next = nextFriend(awake);
    if (next) make(card, 'p', 'voy-quiet', `별을 ${next - awake}개 더 깨우면 새 친구가 놀러 와.`);
    const actions = make(card, 'div', 'voy-actions');
    btn(actions, 'voy-button', '수첩 닫기', () => this.notebook(), '닫기');
    card.hidden = false;
  }
}
