// 콩별이의 탈것. 능력치, 튜닝, 연료 계산만 한다.
import { clamp } from './steer';

export type Stat = 'speed' | 'tank' | 'save' | 'boost' | 'turn';
export const stats: { id: Stat; name: string; part: string; about: string }[] = [
  { id: 'speed', name: '빠르기', part: '엔진', about: '더 빨리 난다' },
  { id: 'tank', name: '연료통', part: '연료통', about: '연료를 더 많이 싣는다' },
  { id: 'save', name: '아껴 쓰기', part: '기화기', about: '같은 길도 연료를 덜 쓴다' },
  { id: 'boost', name: '부스터', part: '부스터', about: '더 세고 길게 치고 나간다' },
  { id: 'turn', name: '방향', part: '날개', about: '더 날렵하게 돈다' },
];
export type Ship = {
  id: string;
  name: string;
  fleet: 'first' | 'hunter' | 'star';
  need: number; // 캐치헌터 랭크(1~10) 또는 비춤 어휘 별의 수
  stat: Record<Stat, number>; // 1~10
  tale: string;
};
// Tracks change the camera angle, never the vehicle selected in the garage.
export function shipView(art: {front: string; back: string}, dock: boolean, onTrack: boolean, joy: number, turn: number) {
  if (onTrack) return art.back;
  if (dock) return art.front;
  if (joy > 0.3) return art.front;
  return art.back === 'boat' && Math.abs(turn) > 0.34 ? 'boatL' : art.back;
}
const row = (id: string, name: string, fleet: Ship['fleet'], need: number, s: number[], tale: string): Ship => ({
  id, name, fleet, need, tale, stat: { speed: s[0], tank: s[1], save: s[2], boost: s[3], turn: s[4] },
});
//                                                        빠르기 연료통 아끼기 부스터 방향
export const ships: Ship[] = [
  row('boat', '콩별이 돛단배', 'first', 0, [4, 4, 5, 3, 5], '처음부터 함께한 배. 바람이 착해서 잘 난다.'),
  row('h1', '종이비행기호', 'hunter', 1, [4, 2, 7, 3, 8], '가벼워서 요리조리 잘 돈다. 연료통은 아주 작다.'),
  row('h2', '잠자리채 글라이더', 'hunter', 2, [3, 3, 9, 2, 7], '바람을 타고 날아 연료를 거의 안 쓴다.'),
  row('h3', '풍뎅이 비행정', 'hunter', 3, [5, 5, 4, 6, 6], '딱지날개를 열면 붕 하고 튀어 나간다.'),
  row('h4', '돋보기 정찰선', 'hunter', 4, [4, 8, 7, 3, 4], '멀리 보고 오래 난다. 서두르지 않는 탐정의 배.'),
  row('h5', '문어 추진선', 'hunter', 5, [6, 6, 4, 7, 7], '다리 여덟 개에서 물줄기를 뿜는다.'),
  row('h6', '올빼미 야간선', 'hunter', 6, [6, 7, 8, 4, 7], '소리 없이 미끄러진다. 밤하늘 길을 다 외운다.'),
  row('h7', '보랏빛 가오리호', 'hunter', 7, [8, 6, 6, 6, 8], '넓은 날개로 빛의 물결을 탄다.'),
  row('h8', '분홍 리본 비행선', 'hunter', 8, [6, 10, 8, 6, 6], '없는 게 없는 여행 궁전. 연료통이 가장 크다.'),
  row('h9', '은빛 늑대호', 'hunter', 9, [9, 7, 6, 9, 8], '달빛 엔진이 울면 별똥별도 따라잡는다.'),
  row('h10', '황금 용비행선', 'hunter', 10, [10, 9, 8, 10, 8], '전설의 배. 용이 고른 헌터만 탈 수 있다.'),
  row('s1', '비눗방울 캡슐', 'star', 5, [3, 3, 8, 2, 6], '톡 치면 통 튕긴다. 터지지는 않으니 걱정 마.'),
  row('s2', '꿀벌 헬리콥터', 'star', 15, [5, 3, 5, 5, 9], '제자리에서 팽그르르. 꿀 냄새가 난다.'),
  row('s3', '수박 열기구', 'star', 30, [3, 8, 7, 3, 4], '느긋하게 둥실둥실. 씨앗은 뱉으면 안 돼.'),
  row('s4', '찻주전자 비행선', 'star', 55, [6, 5, 5, 7, 5], '물이 끓으면 삐익! 김을 뿜으며 달린다.'),
  row('s5', '구름 양떼호', 'star', 85, [4, 7, 9, 3, 6], '폭신폭신. 타고 있으면 자꾸 하품이 난다.'),
  row('s6', '책날개호', 'star', 120, [6, 6, 8, 5, 8], '책장을 펄럭일 때마다 이야기가 흩날린다.'),
  row('s7', '회전목마 비행선', 'star', 160, [5, 9, 6, 7, 5], '음악이 나오는 배. 말들이 함께 달린다.'),
  row('s8', '로켓 버스', 'star', 205, [9, 7, 3, 9, 4], '다음 정류장은 은하수! 연료를 꿀꺽꿀꺽 마신다.'),
  row('s9', '유니콘 수정 마차', 'star', 260, [8, 7, 7, 8, 9], '무지개 날개로 부드럽게 돈다.'),
  row('s10', '하늘성호', 'star', 320, [7, 10, 9, 8, 7], '성을 통째로 타고 다닌다. 폭포도 있다.'),
  row('bug1', '푸른나비', 'first', 0, [4, 4, 6, 3, 7], '큰 날개를 팔랑팔랑. 좁은 길에서도 가볍게 방향을 바꿔.'),
  row('bug2', '고추잠자리', 'first', 0, [6, 3, 4, 4, 6], '두 쌍의 날개로 빠르게 쌩! 긴 별길을 달려 봐.'),
  row('bug3', '칠성무당벌레', 'first', 0, [4, 6, 5, 4, 4], '빨간 딱지날개를 열고 출발! 오래 날 수 있어.'),
  row('bug4', '반딧불이', 'first', 0, [3, 5, 8, 2, 5], '배 끝에 작은 등불이 반짝. 연료를 아끼며 밤을 누벼.'),
  row('bug5', '사슴벌레', 'first', 0, [4, 5, 3, 7, 4], '커다란 턱을 앞으로! 부스터를 켜면 힘차게 나아가.'),
];
export const themes = {
  곤충: ['bug1','bug2','bug3','bug4','bug5','h3','s2'],
  동물: ['h5','h6','h7','h9','s5'],
  모험: ['boat','h1','h2','h4','s8'],
  동화: ['h8','h10','s7','s9','s10'],
  생활: ['s1','s3','s4','s6'],
};
const flap = ['', '1', '2', '1'];
const tempo = [7, 16, 10, 9, 8];
export function wingView(view: string, time: number) {
  if (!view.startsWith('bug')) return view;
  return view + flap[Math.floor(time * tempo[Number(view[3]) - 1]) % 4];
}
export const shipOf = (id: string) => ships.find((s) => s.id === id) ?? ships[0];
export const unlocked = (s: Ship, rank: number, stars: number) =>
  s.fleet === 'first' || (s.fleet === 'hunter' ? rank >= s.need : stars >= s.need);

/** 튜닝은 부품마다 다섯 단계. 단계가 오를수록 별사탕이 더 든다. */
export const tuneCost = [20, 45, 80, 130, 200];
export const levelUp = 0.7; // 한 단계에 오르는 능력치
export type Tune = Record<Stat, number>;
export const noTune = (): Tune => ({ speed: 0, tank: 0, save: 0, boost: 0, turn: 0 });
/** 화면에 막대로 보여 줄 능력치. 부품을 모두 달면 열을 넘을 수도 있다. */
export const power = (s: Ship, t: Tune = noTune()): Tune => {
  const out = noTune();
  for (const { id } of stats) out[id] = s.stat[id] + t[id] * levelUp;
  return out;
};
export type Engine = { speed: number; turn: number; tank: number; burn: number; boost: number; boostFor: number };
/** gear는 -2(아껴 달리기)에서 2(힘껏 달리기)까지. */
export function engine(s: Ship, t: Tune, gear = 0): Engine {
  const p = power(s, t), g = clamp(gear, -2, 2);
  return {
    speed: (0.8 + p.speed * 0.055) * (1 + g * 0.05),
    turn: 0.78 + p.turn * 0.055,
    tank: 60 + p.tank * 14,
    burn: Math.max(0.35, 1.36 - p.save * 0.075) * (1 + g * 0.13),
    boost: 2 + p.boost * 0.11,
    boostFor: 1.4 + p.boost * 0.13,
  };
}
/** 연료 하나로 가는 길이. 중간 배로 가득 채우면 5분 남짓 난다. */
export const mile = 52;
export function burnt(distance: number, e: Engine, how: 'fly' | 'ride' | 'boost') {
  return ((distance / mile) * e.burn * (how === 'ride' ? 0.4 : how === 'boost' ? 1.35 : 1)) / e.tank;
}

export type Look = { paint: number; lamp: number; mascot?: string };
export const paints = [
  { name: '원래 색', hue: 0, color: '#c98f55' }, { name: '산호', hue: -0.09, color: '#ff8fa8' }, { name: '풀빛', hue: 0.2, color: '#7fd68c' },
  { name: '바다', hue: 0.42, color: '#5fc8e8' }, { name: '파랑', hue: 0.54, color: '#6f8cff' }, { name: '포도', hue: 0.7, color: '#b48cff' }, { name: '딸기', hue: 0.86, color: '#ff8ae0' },
];
export const lamps = [
  { name: '호롱불', color: '#ffbd5c' }, { name: '분홍빛', color: '#ff8fc8' }, { name: '달빛', color: '#cfe3ff' }, { name: '바닷빛', color: '#5ce0e8' }, { name: '풀빛', color: '#9df08a' }, { name: '보랏빛', color: '#b69bff' },
];
export type Yard = {
  ship: string;
  fuel: number; // 0..1
  spent: number; // 지금까지 쓴 별사탕
  tune: Record<string, Tune>;
  gear: Record<string, number>;
  look: Record<string, Look>;
  opened: string[]; // 해금 축하를 본 배
  miss: Record<string, number>; // 충전 퀴즈에서 틀린 것
  charged: number; // 퀴즈로 채운 횟수
};
export const newYard = (): Yard => ({ ship: 'boat', fuel: 1, spent: 0, tune: {}, gear: {}, look: {}, opened: [], miss: {}, charged: 0 });
const num = (v: unknown, a: number, b: number, or: number) => (typeof v === 'number' && Number.isFinite(v) ? clamp(v, a, b) : or);
/** 저장된 것이 망가졌거나 손으로 고친 값이어도 배가 이상해지지 않게 읽는다. */
export function readYard(text: string | null): Yard {
  const y = newYard();
  let raw: Partial<Yard>;
  try {
    raw = JSON.parse(text ?? '{}');
  } catch {
    return y;
  }
  if (!raw || typeof raw !== 'object') return y;
  if (ships.some((s) => s.id === raw.ship)) y.ship = raw.ship!;
  y.fuel = num(raw.fuel, 0, 1, 1);
  y.spent = Math.floor(num(raw.spent, 0, 1e9, 0));
  y.charged = Math.floor(num(raw.charged, 0, 1e9, 0));
  for (const s of ships) {
    const t = raw.tune?.[s.id], l = raw.look?.[s.id];
    if (t) {
      y.tune[s.id] = noTune();
      for (const { id } of stats) y.tune[s.id][id] = Math.floor(num(t[id], 0, tuneCost.length, 0));
    }
    const g = num(raw.gear?.[s.id], -2, 2, 0);
    if (g) y.gear[s.id] = Math.round(g);
    if (l) y.look[s.id] = { paint: Math.floor(num(l.paint, 0, paints.length - 1, 0)), lamp: Math.floor(num(l.lamp, 0, lamps.length - 1, 0)), mascot: typeof l.mascot === 'string' ? l.mascot : undefined };
  }
  if (Array.isArray(raw.opened)) y.opened = raw.opened.filter((x) => ships.some((s) => s.id === x));
  if (raw.miss && typeof raw.miss === 'object') for (const [k, v] of Object.entries(raw.miss).slice(0, 200)) if (typeof v === 'number' && v >= 1) y.miss[k] = Math.min(9, Math.floor(v));
  return y;
}
/** 부품에 쓴 별사탕. */
export const spentOn = (tune: Record<string, Tune>) =>
  Object.values(tune).reduce((sum, t) => sum + stats.reduce((n, { id }) => n + tuneCost.slice(0, t[id]).reduce((a, b) => a + b, 0), 0), 0);
/** 다음 단계 부품 값. 다 달았으면 없다. */
export const nextCost = (level: number): number | undefined => tuneCost[level];
