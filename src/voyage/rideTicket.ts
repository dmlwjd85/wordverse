import { capacity, connection, script, type Course, type Backdrop, type Place } from './course';

// Permanent wire ids. Adding a new place or reordering the dictionary must not
// change any published course. No profile, free text or raw HTML on a ticket.
const scenes: Backdrop[] = ['star', 'river', 'sea', 'park', 'grass', 'jungle', 'tale', 'sand', 'snow'];
const titles = [
  '은하 광장의',
  '노을 호수의',
  '산호 바다의',
  '별빛 축제의',
  '바람 들판의',
  '숲속의',
  '동화 나라의',
  '황금 사막의',
  '눈꽃 마을의',
];
export const plots = ['초대장', '숨은 보물', '길 잃은 별'];
export type Ticket = { stops: number[]; plot: number };
export type Ride = Ticket & { id: string; likes: number };
export type Shelf = { id: string; child: string; slot: number };
export type RideList = { rows: Ride[]; next?: () => Promise<RideList> };
export interface RideDesk {
  shelves(): Promise<Shelf[]>;
  list(popular: boolean): Promise<RideList>;
  get(id: string): Promise<Ride | null>;
  post(slot: number, ticket: Ticket): Promise<string>;
  remove(shelf: Shelf): Promise<void>;
  hasHeart(id: string): Promise<boolean>;
  heart(id: string, wanted: boolean): Promise<{ likes: number; liked: boolean }>;
  mine(shelf: Shelf): boolean;
}

// A deterministic 32-bit catalog number. Collisions are tested against the
// whole dictionary, and ambiguous ids are rejected even in a mismatched build.
export function numberOf(key: string) {
  let n = 2166136261;
  for (let i = 0; i < key.length; i++) n = Math.imul(n ^ key.charCodeAt(i), 16777619);
  return n >>> 0;
}
export function ticketIndex(places: Iterable<Place>) {
  const byId = new Map<number, Place | null>();
  for (const place of places) {
    const id = numberOf(place.key);
    if (!byId.has(id)) byId.set(id, place);
    else if (byId.get(id)?.key !== place.key) byId.set(id, null);
  }
  return byId;
}
export function ticketFor(course: Course, places: Map<string, Place>, plot: number): Ticket {
  return {
    plot,
    stops: course.stops.map((stop, i) => {
      const p = places.get(stop.key);
      if (!p) throw Error('missing');
      const scene = stop.land ?? connection(course.stops[i - 1]?.key, p)?.[0] ?? p.land;
      return numberOf(p.key) * 10 + scenes.indexOf(scene);
    }),
  };
}
const lines = [
  [
    '별빛 편지가 날아왔어. “작은 불빛을 따라와!”',
    '편지 속 그림이 하나씩 살아나고 있어!',
    '편지에 그려진 곳이야. 우리를 기다리고 있었네!',
  ],
  [
    '보물 지도를 주웠어. 첫 번째 표시는 바로 여기야!',
    '반짝! 다음 표시는 저 차원문 너머에 있어.',
    '보물 상자가 열렸어! 우리가 지나온 길이 별자리가 됐어.',
  ],
  [
    '“우리 집이 어디지?” 작은 별이 길을 잃었대.',
    '별이 꼬리를 흔들어. 아는 길이 보이나 봐!',
    '“우리 집이다!” 작은 별이 하늘로 폴짝 뛰어올랐어.',
  ],
];
export const ending = (t: Ticket) => lines[t.plot][2];
export function decodeTicket(t: Ticket, index: ReturnType<typeof ticketIndex>): Course | null {
  if (
    !Number.isInteger(t.plot) ||
    !lines[t.plot] ||
    !Array.isArray(t.stops) ||
    !t.stops.length ||
    t.stops.length > capacity
  )
    return null;
  const stops: Course['stops'] = [];
  for (const [i, n] of t.stops.entries()) {
    const p = index.get(Math.floor(n / 10)),
      land = scenes[n % 10];
    if (!Number.isSafeInteger(n) || !p || !land) return null;
    const previous = stops[i - 1]?.key;
    const link = connection(previous, p);
    const hint = link?.[0] === land ? link[1] : undefined;
    const line =
      hint ??
      (i === 0 ? lines[t.plot][0] : i % 2 ? script(p, land, i, t.stops.length + 1, previous) : lines[t.plot][1]);
    stops.push({ key: p.key, land, line });
  }
  const first = index.get(Math.floor(t.stops[0] / 10))!;
  const area = first.word && first.land === stops[0].land ? first.word.view + '의' : titles[t.stops[0] % 10];
  return { title: area + ' ' + plots[t.plot], stops };
}
