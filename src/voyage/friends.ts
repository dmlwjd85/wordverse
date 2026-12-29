// 우주에 사는 친구들, 유리병 편지, 별똥별. 만나고 건드리면 저마다 다르게 논다.
import { frame, frames } from './atlas';
import type { Batch } from './screen';
import { clamp, damp, dot, minus, plus, size, unit, type Vec } from './steer';
import type { Theme } from './theme';
import type { Port, Voyage } from './voyage';

type Kind = 'jelly' | 'penguin' | 'rabbit' | 'fox' | 'whale' | 'turtle';
type Friend = {
  kind: Kind;
  home: Vec;
  pos: Vec;
  act: number; // 마지막으로 논 때
  near: number;
  phase: number;
  flip: boolean;
  show: number;
};
type Info = { need: number; w: number; name: string; hello: string; lines: string[]; sound: string };
export const friendInfo: Record<Kind, Info> = {
  jelly: {
    need: 1, w: 5.4, name: '간질 해파리', hello: '말랑말랑 해파리다! 살살 만져 볼까?', sound: 'giggle',
    lines: ['꺄르르! 간지럽대!', '몸이 무지개색이 됐어!', '젤리처럼 뿅뿅 튄다!'],
  },
  penguin: {
    need: 5, w: 6.4, name: '상자 로켓 펭귄', hello: '저 로켓, 택배 상자로 만들었나 봐!', sound: 'zoom',
    lines: ['슈우웅~ 어어, 브레이크가 어디 있더라?', '뿡! 저 로켓, 방귀 힘으로 난대!', '빙글빙글! 펭귄이 어지럽대!'],
  },
  rabbit: {
    need: 10, w: 7.6, name: '떡방아 토끼', hello: '쿵덕쿵덕! 달토끼가 떡을 찧고 있어!', sound: 'thump',
    lines: ['쿵덕! 떡 먹고 힘이 불끈! 쌩쌩 달리자!', '쭈욱~ 떡이 끝없이 늘어나!', '콩고물 바람이다! 꽉 잡아!'],
  },
  fox: {
    need: 15, w: 7.4, name: '콧방울 여우', hello: '쉿, 여우가 자고 있어. 콧방울 좀 봐!', sound: 'pop',
    lines: ['퐁! “으응? 나 안 잤어!”', '콧방울이 터졌다! 여우가 깜짝!', '퐁! “…5분만 더.”'],
  },
  whale: {
    need: 20, w: 19, name: '별고래', hello: '우와… 별고래야! 배에 은하수가 있어!', sound: 'whale',
    lines: ['뿌우우~ 별사탕을 뿜었다!', '고래가 노래를 불러 줬어.', '꼬리로 안녕! 하고 인사했어.'],
  },
  turtle: {
    need: 40, w: 14, name: '마을 거북', hello: '거북이 등에 마을이 있어! 불도 켜져 있네.', sound: 'hum',
    lines: ['천천히 가도 괜찮대. 별은 어디 안 간대.', '창문에서 누가 손을 흔들었어!', '거북이가 하아암, 하품했어. 나도 하아암.'],
  },
};
const kinds = Object.keys(friendInfo) as Kind[];
/** 다음 친구가 놀러 오기까지 필요한 별의 수. */
export const nextFriend = (awake: number) => kinds.map((k) => friendInfo[k].need).find((n) => n > awake);

const letters = [
  '오늘도 여기까지 와 줘서 고마워.',
  '모르는 낱말이 있다는 건, 만날 별이 남았다는 뜻이야.',
  '쉬어 가도 돼. 별은 제자리에서 기다려.',
  '틀린 답도 반짝였어. 용기 낸 빛이거든.',
  '크게 숨 한 번. 후우… 우주가 조금 더 조용해졌지?',
  '작은 별도 어두울 때는 길잡이가 돼.',
  '네가 깨운 별들이 지금 네 이야기를 하고 있어.',
  '고래랑 눈싸움하지 마. 고래는 눈을 안 깜박여서 늘 이겨.',
  '비밀인데, 나는 노 젓는 법을 몰라. 바람이 착한 거야.',
  '이 편지를 읽으면 기분이 좋아지는 마법이 걸려. 걸렸지?',
  '오늘 잘한 일 하나만 떠올려 봐. 아주 작아도 돼.',
  '별도 졸릴 때가 있대. 하품해도 괜찮아.',
  '콧노래를 부르면 배가 조금 더 빨라져. 진짜야. 아마도.',
  '펭귄이 그러는데, 넘어지는 건 땅이랑 인사하는 거래.',
  '친구한테 “고마워” 한 번 보내면 별 하나가 더 밝아져.',
  '지금 네 자리도 멀리서 보면 반짝이는 별이야.',
  '급한 건 별똥별뿐이야. 우리는 둥둥 가자.',
  '토끼가 찧은 떡은 맛있어. 우주에선 다이어트가 없거든.',
];
const chats: Record<string, string[]> = {
  boat: ['헤헤, 나 불렀어?', '돛단배 한 바퀴! 휘이~', '간지러워, 히히!', '선장님, 어디로 모실까요?'],
  tickle: ['꺄르르! 별이 간지럽대!', '빙글빙글~ 별이 어지럽대!', '한 번 더! 한 번 더!', '별이 웃으니까 나도 웃겨!'],
  bump: ['통! 말랑말랑한 별이네!', '아이쿠! 별이 푸딩 같아!', '통통 튀는 우주다!', '별아, 미안! 근데 재밌다!'],
  bumpSleep: ['쉿… 깨울 뻔했어.', '미안해, 계속 자!', '코 고는 소리에 튕겼어!'],
  cloud: ['폭신폭신! 솜사탕 맛이 나!', '구름 속이다! 후우~', '구름이 볼을 간지럽혀!'],
  meteor: ['별똥별 잡았다! 소원 하나 빌어 봐.', '앗 뜨거… 아니네, 따뜻해!', '슝 날아가던 별이 손에 쏙!'],
};
export const friendsKey = 'malbit:space-friends:1';
/** 별 사이에 떠 있는 작은 섬. 두드리면 저마다 대답한다. */
const isles: [string, Theme, string, string][] = [
  ['r_cottage', 'heart', 'knock', '똑똑! … “낮잠 자는 중이에요~”'],
  ['r_tree', 'leaf', 'plink', '그네다! 슈웅~ 한 번 더 밀어 줘!'],
  ['r_shroom', 'star', 'boing', '버섯집 지붕은 말랑말랑해! 통통!'],
  ['r_books', 'song', 'hum', '쉿, 고양이가 책 위에서 자고 있어.'],
  ['r_mill', 'sky', 'puff', '바람개비가 빙글빙글! 시원하다~'],
  ['r_tent', 'light', 'plink', '모닥불이 타닥타닥. 마시멜로 구워 줄까?'],
  ['r_cherry', 'bloom', 'letter', '꽃잎 샤워다! 후우~'],
  ['r_scope', 'star', 'plink', '망원경으로 보니까… 앗, 네 콧구멍이 보여!'],
  ['r_cake', 'candy', 'giggle', '지붕을 한 입만… 안 돼, 안 돼!'],
  ['r_clock', 'song', 'friend', '땡땡땡! 지금은 놀 시간이래!'],
  ['r_igloo', 'snow', 'puff', '으으 차가워! 근데 집 안은 따뜻하대.'],
  ['r_crystal', 'light', 'letter', '수정마다 네 얼굴이 비쳐! 열 명이다!'],
  ['r_palm', 'water', 'puff', '우주에서 해수욕! 튜브는 챙겼어?'],
  ['r_light', 'light', 'plink', '반짝! 등대가 길을 비춰 줘. 고마워!'],
];
const store = () => {
  try {
    return new Set<string>(JSON.parse(localStorage.getItem(friendsKey) ?? '[]'));
  } catch {
    return new Set<string>();
  }
};
const chance = (s: string) => {
  let h = 2166136261;
  for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  h ^= h >>> 13;
  return ((Math.imul(h, 1540483477) >>> 0) % 100003) / 100003;
};
const around = (s: string): Vec => {
  const z = chance(s + '높이') * 1.4 - 0.7, a = chance(s + '방향') * Math.PI * 2, r = Math.sqrt(1 - z * z);
  return [Math.cos(a) * r, z, Math.sin(a) * r];
};

const box = 210;
/** 되풀이되는 상자 안에서 그 자리까지의 가장 짧은 걸음. */
export const wrap = (base: Vec, from: Vec, side = box): Vec =>
  base.map((v, i) => { const d = v - from[i]; return d - Math.round(d / side) * side; }) as Vec;

export class Friends {
  private friends: Friend[] = [];
  private bottles: { p: Vec; n: number; open: number }[] = [];
  private islands: { base: Vec; p: Vec; kind: number; w: number; act: number; flip: boolean; free: boolean }[] = [];
  private meteor?: { p: Vec; v: Vec; age: number };
  private nextMeteor = 9;
  private stars: Port[] = [];
  private lastLine: Record<string, number> = {};
  private quiet = 0;
  readonly met = store();
  private sea: Voyage;
  constructor(sea: Voyage) {
    this.sea = sea;
  }

  /** 깨운 별이 늘 때마다 새 친구가 놀러 온다. 깨어난 별들 가까이에 산다. */
  settle(list: Port[], awake: number) {
    this.stars = list;
    const lit = list.filter((s) => s.meanings.length);
    if (!lit.length) return;
    for (const kind of kinds) {
      const { need } = friendInfo[kind];
      if (awake < need || this.friends.some((f) => f.kind === kind)) continue;
      const home = this.nook(kind, lit.slice(0, Math.max(need, 3)), kind === 'whale' ? 30 : 20);
      this.friends.push({ kind, home, pos: [...home], act: -99, near: -99, phase: chance(kind) * 9, flip: false, show: 0 });
    }
    this.scatter();
    while (this.bottles.length < 5) this.bottles.push(this.newBottle(this.bottles.length));
  }
  /** 섬은 배를 따라 되풀이되는 상자 안에 흩어져 있어 어느 쪽으로 날아도 새로 나타난다. */
  private scatter() {
    if (this.islands.length) return;
    for (let i = 0; this.islands.length < 130 && i < 2600; i++) {
      const base = ['가', '나', '다'].map((axis) => chance(axis + '섬' + i) * box) as Vec;
      if (this.islands.some((o) => size(wrap(base, o.base)) < 25)) continue;
      this.islands.push({
        base, p: base, kind: this.islands.length % isles.length, w: 6 + 2.5 * chance('크기' + i),
        act: -9, flip: chance('쪽' + i) > 0.5, free: false,
      });
    }
  }
  private newBottle(n: number) {
    const lit = this.stars.filter((s) => s.meanings.length);
    return { p: this.nook('유리병' + n, lit, 17), n, open: -1 };
  }
  private nook(seed: string, lit: Port[], room: number): Vec {
    let best: Vec = [0, 0, 0], top = -1;
    for (let i = 0; i < 60; i++) {
      const by = lit[Math.floor(chance(seed + i) * lit.length)];
      const p = plus(by.pos, around(seed + i), room + 4);
      const gap = Math.min(
        ...this.stars.map((s) => size(minus(s.pos, p))),
        ...this.friends.map((f) => size(minus(f.home, p)) * 0.6),
        ...this.bottles.map((b) => size(minus(b.p, p)) * 0.7),
      );
      if (gap > top) {
        top = gap;
        best = p;
      }
      if (gap > room) break;
    }
    return best;
  }
  chat(kind: string) {
    const lines = chats[kind];
    const was = this.lastLine[kind] ?? -1;
    let i = Math.floor(Math.random() * lines.length);
    if (i === was) i = (i + 1) % lines.length;
    this.lastLine[kind] = i;
    this.sea.sounds.say(lines[i], 1.9);
  }
  private play(f: Friend) {
    const info = friendInfo[f.kind], t = this.sea.now;
    if (t - f.act < 1.2) return;
    f.act = t;
    const i = ((this.lastLine[f.kind] ?? -1) + 1) % info.lines.length;
    this.lastLine[f.kind] = i;
    this.sea.sounds.sound(info.lines[i].startsWith('뿡') ? 'toot' : info.sound);
    this.sea.sounds.say(info.lines[i], 2.4);
    if (f.kind === 'whale') this.sea.sweeten(5);
    if (f.kind === 'rabbit') this.sea.rush(5);
    if (f.kind === 'turtle') this.sea.burst(plus(f.pos, this.sea.view.up, 4), 'heart', 14, 4);
    if (f.kind === 'jelly') this.sea.burst(f.pos, 'water', 14, 5);
    if (f.kind === 'fox') this.sea.burst(plus(f.pos, this.sea.view.forward, -2), 'water', 10, 4);
  }
  /** 화면에서 친구가 가리는 자리. */
  shapes() {
    return this.friends.flatMap((f) => {
      const p = this.sea.at(f.pos);
      if (p[2] < 3 || p[2] > 140 || f.show < 0.5) return [];
      const w = (this.sea.scale(p[2]) * friendInfo[f.kind].w) / 2, art = frames[f.kind];
      return [{ x: p[0], y: p[1], z: p[2], w: w * 0.9, h: ((w * art[3]) / art[2]) * 0.8 }];
    });
  }
  where(kind: string) {
    return this.friends.find((f) => f.kind === kind)?.pos;
  }
  private greet(f: Friend) {
    const t = this.sea.now;
    this.sea.found(f.kind);
    if (this.met.has(f.kind)) {
      if (t - f.near > 40 && t > this.quiet) this.sea.sounds.say(friendInfo[f.kind].hello, 2.6);
    } else {
      this.met.add(f.kind);
      try {
        localStorage.setItem(friendsKey, JSON.stringify([...this.met]));
      } catch {
        /* 이번 여행에서만 기억한다. */
      }
      this.sea.sounds.sound('friend');
      this.sea.sounds.say(friendInfo[f.kind].hello, 3.4);
      this.sea.burst(f.pos, 'star', 24, 8);
      this.sea.root.dispatchEvent(new CustomEvent('voyage-friend', { detail: friendInfo[f.kind].name }));
    }
    this.quiet = t + 7;
    f.near = t;
  }
  /** 빈 하늘을 톡 치면 별가루가 반짝인다. */
  sparkle(p: Vec) {
    this.sea.sounds.sound('plink');
    this.sea.burst(p, 'star', 7, 3.4);
  }
  tap(x: number, y: number, reach: number) {
    const hit = (p: Vec, w: number) => {
      const s = this.sea.at(p);
      return s[2] > 1 && Math.hypot(s[0] - x, s[1] - y) < Math.max(reach, this.sea.scale(s[2]) * w * 0.5);
    };
    if (this.meteor && hit(this.meteor.p, 9)) {
      this.sea.burst(this.meteor.p, 'candy', 20, 8);
      this.meteor = undefined;
      this.sea.sweeten(5);
      this.sea.sounds.sound('catch');
      this.chat('meteor');
      return true;
    }
    for (const b of this.bottles)
      if (b.open < 0 && size(minus(b.p, this.sea.view.pos)) < 90 && hit(b.p, 3)) {
        this.openBottle(b);
        return true;
      }
    const isle = this.islands
      .filter((o) => o.free && size(minus(o.p, this.sea.view.pos)) < 95 && hit(o.p, o.w))
      .sort((a, b) => size(minus(a.p, this.sea.view.pos)) - size(minus(b.p, this.sea.view.pos)))[0];
    const near = this.friends
      .filter((f) => f.show > 0.4 && size(minus(f.pos, this.sea.view.pos)) < 130 && hit(f.pos, friendInfo[f.kind].w * 0.8))
      .sort((a, b) => size(minus(a.pos, this.sea.view.pos)) - size(minus(b.pos, this.sea.view.pos)))[0];
    if (near) {
      if (!this.met.has(near.kind)) this.greet(near);
      else this.play(near);
      near.act = this.sea.now;
      return true;
    }
    if (isle && size(minus(isle.p, this.sea.view.pos)) < this.sea.nearest(x, y, reach)) {
      const [, theme, sound, line] = isles[isle.kind];
      isle.act = this.sea.now;
      this.sea.sounds.sound(sound);
      this.sea.sounds.say(line, 2.4);
      this.sea.burst(plus(isle.p, this.sea.view.up, isle.w * 0.4), theme, 18, 5);
      return true;
    }
    return false;
  }
  private openBottle(b: { p: Vec; n: number; open: number }) {
    b.open = this.sea.now;
    this.sea.sounds.sound('letter');
    this.sea.burst(b.p, 'light', 16, 5);
    this.sea.sounds.say('유리병 편지다! “' + letters[(b.n * 7 + Math.floor(Math.random() * letters.length)) % letters.length] + '”', 5.5);
    this.quiet = this.sea.now + 8;
  }
  paint(dt: number, solid: Batch, glow: Batch) {
    const t = this.sea.now, e = this.sea.view, boat = this.sea.boatAt;
    for (const f of this.friends) {
      const info = friendInfo[f.kind], since = t - f.act;
      const playing = since < 4 ? 1 - since / 4 : 0;
      const a = t * (f.kind === 'penguin' ? 0.26 + playing * 2.4 : f.kind === 'whale' ? 0.11 : 0.05) + f.phase;
      const wide = f.kind === 'whale' ? 15 : f.kind === 'penguin' ? 9 : f.kind === 'turtle' ? 8 : 1.5;
      const goal: Vec = [f.home[0] + Math.cos(a) * wide, f.home[1] + Math.sin(t * 0.5 + f.phase) * 1.2, f.home[2] + Math.sin(a) * wide];
      const move = minus(goal, f.pos);
      for (let i = 0; i < 3; i++) f.pos[i] = damp(f.pos[i], goal[i], 3, dt);
      const across = dot(move, e.right);
      if (Math.abs(across) > 0.002) f.flip = (across > 0) === (f.kind === 'whale' || f.kind === 'penguin');
      const d = size(minus(f.pos, e.pos));
      f.show = damp(f.show, 1, 1, dt);
      const reach = info.w * 0.5 + 9;
      if (size(minus(f.pos, boat)) < reach && t - f.near > 14) this.greet(f);
      if (d > 230 || dot(minus(f.pos, e.pos), e.forward) < -8) continue;
      const name = f.kind, art = frames[name];
      let w = info.w, h = (w * art[3]) / art[2], lean = Math.sin(t * 0.9 + f.phase) * 0.05;
      let p = f.pos, tint = [1, 1, 1], mix = 0;
      if (f.kind === 'jelly') {
        const beat = Math.sin(t * (2.2 + playing * 14)) * (0.07 + playing * 0.13);
        w *= 1 + beat;
        h *= 1 - beat;
        p = plus(p, e.up, Math.abs(Math.sin(t * 7)) * playing * 3);
        if (playing) tint = [0, 2.1, 4.2].map((k) => 0.72 + 0.28 * Math.sin(t * 7 + k));
      } else if (f.kind === 'whale') {
        lean = Math.sin(t * 0.8) * 0.07 + playing * 0.12 * Math.sin(t * 3);
        if (playing > 0.45 && Math.random() < dt * 40) {
          const top = plus(plus(p, e.up, h * 0.42), e.right, (f.flip ? 1 : -1) * w * 0.12);
          this.sea.bit({
            p: top, v: [(Math.random() - 0.5) * 5, 11 + Math.random() * 5, (Math.random() - 0.5) * 5], frame: frame('candy'), w: 0.75,
            tint: [[1, 0.82, 0.9], [1, 0.92, 0.66], [0.78, 0.95, 1], [0.86, 0.8, 1]][Math.floor(Math.random() * 4)], life: 2.4, fall: 9, spin: 2, glow: 0.5,
          });
        }
      } else if (f.kind === 'penguin') {
        lean = playing * playing * 14 * (f.flip ? 1 : -1) + Math.sin(t * 9) * 0.04;
        if (Math.random() < dt * (7 + playing * 30))
          this.sea.bit({ p: plus(p, e.right, (f.flip ? -1 : 1) * w * 0.45), frame: frame('spark'), w: 0.6, tint: [[1, 0.75, 0.5], [1, 0.95, 0.6], [0.7, 0.9, 1]][Math.floor(Math.random() * 3)], life: 1, v: [0, -1, 0], glow: 0.7 });
      } else if (f.kind === 'rabbit') {
        const beat = Math.max(0, Math.sin(t * (4 + playing * 8)));
        h *= 1 - beat * 0.035 - playing * beat * 0.05;
      } else if (f.kind === 'fox') {
        const breath = Math.sin(t * 1.5) * 0.03;
        h *= 1 + breath;
        if (playing > 0.72) p = plus(p, e.up, Math.sin(((playing - 0.72) / 0.28) * Math.PI) * 2);
      }
      const fade = clamp((230 - d) / 60, 0, 1) * clamp((d - 3) / 6, 0, 1) * f.show;
      solid.add(...p, lean, w, h, frame(name), f.flip ? 10 : 0, tint[0], tint[1], tint[2], fade, mix);
      if (f.kind === 'fox' && playing === 0) {
        const u = 0.5 + 0.5 * Math.sin(t * 1.5), n = 'bubble' + (2 + Math.round(u * 2));
        const s = (frames[n][2] * info.w) / art[2] * 0.92;
        solid.add(...plus(plus(plus(p, e.right, (f.flip ? -1 : 1) * (w * noseX + s * 0.42)), e.up, h * noseY - s * 0.32), e.forward, -0.4), 0, s, s, frame(n), 0, 1, 1, 1, fade);
      }
      if (f.kind === 'fox' && playing > 0.6) solid.add(...plus(p, e.up, h * 0.72), 0, 1.1, 2.2, frame('oops'), 0, 1, 1, 1, fade);
      const c = { jelly: [0.9, 0.6, 1], whale: [0.45, 0.6, 1], turtle: [1, 0.78, 0.45], rabbit: [1, 0.9, 0.6], fox: [1, 0.7, 0.85], penguin: [1, 0.75, 0.5] }[f.kind];
      glow.add(...plus(p, e.forward, 0.6), 0, w * 1.7, w * 1.7, 0, 1, c[0], c[1], c[2], 0.5 * fade);
    }
    for (const o of this.islands) {
      const spot = plus(e.pos, wrap(o.base, e.pos));
      if (!o.free || size(minus(spot, o.p)) > 1) {
        o.p = spot;
        o.act = -9;
        o.free = !this.stars.some((s) => Math.abs(s.pos[0] - spot[0]) < 14 && size(minus(s.pos, spot)) < 14);
      }
      const gap = minus(o.p, e.pos), d = size(gap);
      if (!o.free || d > box / 2 || d < 4 || dot(gap, e.forward) < -4) continue;
      const name = isles[o.kind][0], b = frames[name], u = clamp((t - o.act) / 1.4, 0, 1);
      const hop = u < 1 ? Math.abs(Math.sin(u * 9)) * (1 - u) * 1.6 : 0, squash = u < 1 ? Math.sin(u * 20) * (1 - u) * 0.13 : 0;
      const p = plus(o.p, [0, 1, 0], Math.sin(t * 0.55 + o.w * 9) * 0.6 + hop);
      const w = (b[2] >= b[3] ? o.w : (o.w * b[2]) / b[3]) * (1 + squash), h = ((b[2] >= b[3] ? (o.w * b[3]) / b[2] : o.w)) * (1 - squash);
      const fade = clamp((box / 2 - d) / 26, 0, 1) * clamp((d - 5) / 6, 0, 1);
      solid.add(...p, Math.sin(t * 0.4 + o.w * 5) * 0.07, w, h, frame(name), o.flip ? 10 : 0, 1, 1, 1, fade);
      glow.add(...plus(p, e.forward, 0.5), 0, o.w * 1.9, o.w * 1.9, 0, 1, 1, 0.8, 0.5, 0.42 * fade);
    }
    const glass = frames.bottle;
    for (const [i, b] of this.bottles.entries()) {
      if (b.open >= 0) {
        if (t - b.open > 4) this.bottles[i] = this.newBottle(b.n + 5);
        continue;
      }
      const d = size(minus(b.p, e.pos));
      if (d > 120 || dot(minus(b.p, e.pos), e.forward) < 0) continue;
      if (size(minus(b.p, boat)) < 3.4) {
        this.openBottle(b);
        continue;
      }
      const p = plus(b.p, [0, 1, 0], Math.sin(t * 0.9 + i) * 0.7);
      const fade = clamp((120 - d) / 40, 0, 1);
      solid.add(...p, Math.sin(t * 0.7 + i * 2) * 0.35, (2.6 * glass[2]) / glass[3], 2.6, frame('bottle'), 0, 1, 1, 1, fade);
      glow.add(...p, 0, 5.2, 5.2, 0, 1, 1, 0.85, 0.45, (0.65 + 0.2 * Math.sin(t * 3 + i)) * fade);
    }
    this.shoot(dt, solid, glow);
  }
  private shoot(dt: number, solid: Batch, glow: Batch) {
    const t = this.sea.now, e = this.sea.view;
    if (!this.meteor) {
      if (t < this.nextMeteor) return;
      this.nextMeteor = t + 11 + Math.random() * 9;
      const side = Math.random() < 0.5 ? -1 : 1;
      const p = plus(plus(plus(e.pos, e.forward, 62), e.right, -side * 34), e.up, 20 + Math.random() * 8);
      this.meteor = { p, v: plus(plus([0, 0, 0], e.right, side * 24), e.up, -8), age: 0 };
    }
    const m = this.meteor;
    m.age += dt;
    if (m.age > 3.4) {
      this.meteor = undefined;
      return;
    }
    m.p = plus(m.p, m.v, dt);
    const s = 1.9 + Math.sin(t * 20) * 0.2;
    solid.add(...m.p, t * 4, s, s, frame('spark'), 0, 1, 0.97, 0.75, 1);
    glow.add(...m.p, 0, 6, 6, 0, 1, 1, 0.85, 0.5, 1);
    const back = unit(m.v);
    for (let i = 1; i < 22; i++)
      solid.add(...plus(m.p, back, -i * 0.72), 0, 0.5 - i * 0.012, 0.5 - i * 0.012, frame('dot'), 0, 1, 1 - i * 0.02, 0.75 + (i % 3) * 0.1, 1 - i / 22);
    if (Math.random() < dt * 22)
      this.sea.bit({ p: [...m.p], frame: frame('plus'), w: 0.45, tint: [1, 0.9, 0.6], life: 1.1, v: [0, -1, 0], fall: 1 });
  }
}
// 여우 그림에서 코가 있는 자리(그림 너비와 높이에 대한 비율).
const noseX = 0.11, noseY = -0.05;
