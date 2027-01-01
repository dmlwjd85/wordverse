import './rideGallery.css';
import { btn, make } from '../ui';
import { spaceCloud } from '../spaceCloud';
import { sceneName, type Course, type Place } from './course';
import {
  decodeTicket,
  ending,
  plots,
  ticketFor,
  type Ride,
  type RideDesk,
  type RideList,
  type Shelf,
} from './rideTicket';
import { visitorCatalog } from './rideCatalog';
import { playSound } from './sounds';

export type GuestRide = {
  course: Course;
  ending: string;
  places: Map<string, Place>;
  back: () => void;
  applause?: (foot: HTMLElement, caption: HTMLElement) => void;
};
type Host = {
  dialog: HTMLDialogElement;
  menu: HTMLElement;
  content: HTMLElement;
  foot: HTMLElement;
  status: HTMLElement;
  reset: () => void;
  edit: () => void;
  play: (ride: GuestRide) => void;
  preview: (place: Place, scene: Place['land']) => void;
  icon: (el: HTMLElement, p: Place) => void;
};
type Tab = 'new' | 'popular' | 'mine';

export function gallery(host: Host, slot: number, original: Course, owned: Map<string, Place>, initial: Tab) {
  const { dialog, menu, content, foot, status } = host;
  const cloud = spaceCloud();
  const owner = cloud?.id;
  let tab = initial,
    turn = 0,
    plot = 0,
    desk: RideDesk,
    shelves: Shelf[] = [],
    visitors: ReturnType<typeof visitorCatalog>;
  const live = (t: number) =>
    t === turn && dialog.isConnected && spaceCloud()?.id === owner && dialog.classList.contains('cr-gallery');
  const self = (id: string) => shelves.find((s) => s.id === id);
  const button = (el: HTMLElement, label: string, fn: () => void, cls = '', aria = label) =>
    btn(el, cls, aria, fn, label);
  const leave = () => {
    turn++;
    host.edit();
  };
  function frame() {
    host.reset();
    dialog.classList.add('cr-gallery');
    status.textContent = '회원 전용';
    const row = make(menu, 'div', 'cr-row cr-tabs');
    for (const [value, label] of [
      ['new', '새 코스'],
      ['popular', '인기'],
      ['mine', '내 등록'],
    ] as const) {
      const b = button(row, label, () => void show(value));
      b.setAttribute('aria-pressed', String(value === tab));
    }
    button(foot, '내 코스', leave);
  }
  function notice(text: string) {
    const box = make(content, 'p', 'rg-alert', text);
    box.setAttribute('role', 'status');
  }
  function warning(e: unknown) {
    if (e instanceof Error && e.message === 'gone') return '등록이 취소된 코스야. 다른 코스를 타 볼까?';
    return (e as { code?: string })?.code === 'permission-denied'
      ? '지금은 광장을 열 수 없어. 내 코스는 그대로 있어.'
      : '광장에 닿지 못했어. 연결을 확인하고 다시 시도해 줘.';
  }
  function error(e: unknown) {
    content.replaceChildren();
    notice(warning(e));
    button(content, '다시 확인', () => void show(tab));
  }
  function focus(c: Course) {
    const first = c.stops[0];
    host.preview(visitors.byKey.get(first.key)!, first.land!);
  }
  function route(el: HTMLElement, c: Course) {
    const row = make(el, 'div', 'rg-route');
    c.stops.forEach((s, i) => {
      const p = visitors.byKey.get(s.key)!;
      if (i) make(row, 'span', '', '›');
      const tile = make(row, 'div', 'rg-tile');
      host.icon(tile, p);
      tile.title = p.name;
    });
  }
  function start(ride: Ride, c: Course, liked: boolean) {
    ++turn;
    const back = () => void show(tab);
    host.play({
      course: c,
      ending: ending(ride),
      places: visitors.byKey,
      back,
      applause(bar, caption) {
        if (self(ride.id)) {
          make(caption, 'small', 'rg-count', '우리 가족 코스 · ♥ ' + ride.likes);
          return;
        }
        const b = button(bar, '좋아요', () => void toggle(), 'rg-heart');
        const info = make(caption, 'small', 'rg-feedback');
        info.setAttribute('role', 'status');
        const draw = () => {
          b.setAttribute('aria-pressed', String(liked));
          b.setAttribute('aria-label', liked ? '좋아요 취소' : '좋아요');
          b.textContent = (liked ? '♥ ' : '♡ 좋아요 ') + ride.likes;
        };
        draw();
        let gone = false;
        async function toggle() {
          if (b.disabled || owner !== spaceCloud()?.id) return;
          b.disabled = true;
          info.textContent = '하트 배달 중…';
          try {
            const result = await desk.heart(ride.id, !liked);
            if (!b.isConnected || owner !== spaceCloud()?.id) return;
            liked = result.liked;
            ride.likes = result.likes;
            draw();
            info.textContent = liked ? '하트를 보냈어! 다시 누르면 취소돼.' : '좋아요를 취소했어.';
            if (liked) {
              playSound('win');
              const burst = make(b, 'span', 'rg-burst', '♥');
              burst.setAttribute('aria-hidden', 'true');
              burst.onanimationend = () => burst.remove();
            }
          } catch (e) {
            gone = e instanceof Error && e.message === 'gone';
            if (b.isConnected) {
              info.textContent = warning(e);
              if (gone) {
                b.textContent = '등록 종료';
                b.setAttribute('aria-label', '등록 종료');
              }
            }
          } finally {
            b.disabled = gone;
          }
        }
      },
    });
  }
  function card(r: Ride) {
    const c = decodeTicket(r, visitors.index);
    const slotRef = self(r.id);
    if (!c && !slotRef) return;
    const el = make(content, 'article', 'rg-card');
    const top = make(el, 'div', 'cr-row');
    make(top, 'strong', '', c?.title ?? '현재 지원하지 않는 코스');
    make(top, 'span', 'rg-count', '♥ ' + r.likes);
    if (c) {
      if (!content.querySelector('.rg-route')) focus(c);
      route(el, c);
      make(el, 'small', '', c.stops.map((s) => visitors.byKey.get(s.key)!.name).join(' → '));
      el.onpointerenter = () => focus(c);
      el.addEventListener('focusin', () => focus(c));
    }
    const row = make(el, 'div', 'cr-row');
    make(
      row,
      'span',
      'rg-meta',
      slotRef ? (desk.mine(slotRef) ? '내 ' + (slotRef.slot + 1) + '편' : '가족 코스') : c!.stops.length + '곳',
    );
    if (tab === 'mine' && slotRef && desk.mine(slotRef))
      button(row, '등록 취소', () => confirmRemoval(slotRef, r, c));
    if (c) {
      const b = button(
        row,
        '▶ 타기',
        async () => {
          const t = turn;
          b.disabled = true;
          try {
            const fresh = await desk.get(r.id);
            if (!fresh) throw Error('gone');
            if (!live(t)) return;
            const liked = !self(r.id) && (await desk.hasHeart(r.id));
            if (live(t)) start(fresh, c, liked);
          } catch (e) {
            if (live(t)) error(e);
          } finally {
            b.disabled = false;
          }
        },
        'cr-go',
        c.title + ' 타기',
      );
    }
  }
  function confirmRemoval(s: Shelf, r: Ride, c: Course | null) {
    ++turn;
    frame();
    make(content, 'strong', '', (c?.title ?? '이 코스') + ' 등록을 취소할까?');
    make(
      content,
      'p',
      '',
      '광장에서 내려가고 받은 하트 ' + r.likes + '개도 사라져. 내 코스와 이야기는 그대로 남아.',
    );
    button(content, '그대로 두기', () => void show('mine'));
    button(
      content,
      '광장에서 내리기',
      () => void change(() => desk.remove(s), '광장에서 내렸어. 내 코스는 그대로야.'),
    );
  }
  async function change(fn: () => Promise<unknown>, message: string) {
    const t = ++turn;
    menu.replaceChildren();
    content.replaceChildren();
    foot.replaceChildren();
    notice('별빛 우체국에 전달 중…');
    try {
      await fn();
      if (live(t)) {
        playSound('plink');
        void show('mine', message);
      }
    } catch (e) {
      if (live(t)) {
        frame();
        error(e);
      }
    }
  }
  function preview() {
    ++turn;
    frame();
    const ticket = ticketFor(original, owned, plot);
    const c = decodeTicket(ticket, visitors.index);
    if (!c) {
      notice('확인되지 않는 정거장이 있어. 내 코스에서 다시 골라 줘.');
      return;
    }
    focus(c);
    make(content, 'strong', '', c.title);
    make(content, 'p', '', '친구에게 보일 이야기를 골라 봐. 이름과 직접 쓴 글은 나만 볼 수 있어.');
    const options = make(content, 'div', 'cr-row cr-tabs rg-options');
    plots.forEach((title, i) => {
      const b = button(options, title, () => {
        plot = i;
        preview();
      });
      b.setAttribute('aria-pressed', String(i === plot));
    });
    for (const s of c.stops) {
      const line = make(content, 'div', 'rg-line');
      const place = visitors.byKey.get(s.key)!;
      make(line, 'small', '', place.name + ' · ' + sceneName(place, s.land!));
      make(line, 'p', '', s.line);
    }
    const finale = make(content, 'div', 'rg-line');
    make(finale, 'small', '', '마지막 별자리');
    make(finale, 'p', '', ending(ticket));
    button(content, '먼저 타 보기', () =>
      host.play({ course: c, ending: ending(ticket), places: visitors.byKey, back: preview }),
    );
    make(content, 'small', '', '등록한 뒤 내 코스를 고쳐도 여기에 올린 이야기는 그대로야.');
    button(
      foot,
      '회원에게 공개',
      () => void change(() => desk.post(slot, ticket), '등록했어! 친구가 코스를 타면 하트를 보낼 수 있어.'),
      'cr-go',
    );
  }
  async function myPage(t: number, noticeText?: string) {
    const mine = shelves.filter((s) => desk.mine(s)).sort((a, b) => a.slot - b.slot);
    const rows = await Promise.all(mine.map((s) => desk.get(s.id)));
    if (!live(t)) return;
    content.replaceChildren();
    if (noticeText) notice(noticeText);
    make(content, 'strong', '', '내가 받은 하트  ♥ ' + rows.reduce((n, r) => n + (r?.likes ?? 0), 0));
    const registered = mine.some((s) => s.slot === slot);
    if (!registered && original.stops.length && original.stops.every((s) => owned.has(s.key))) {
      button(content, slot + 1 + '편 등록하기', preview, 'cr-go');
      make(content, 'small', '', '공개할 제목과 이야기를 먼저 확인할 수 있어.');
    } else if (!registered) notice('내 코스에서 정거장을 고르고 돌아와 줘.');
    for (const row of rows) if (row) card(row);
    if (registered) make(content, 'small', '', slot + 1 + '편을 바꿔 올리려면 먼저 등록을 취소해 줘.');
    button(foot, '새로 고침', () => void show('mine'));
  }
  async function show(next: Tab, message?: string) {
    tab = next;
    const t = ++turn;
    frame();
    if (!cloud?.rides) {
      menu.replaceChildren();
      make(content, 'strong', '', '친구가 만든 우주를 타 볼까?');
      make(content, 'p', '', '비춤넷에 로그인하고 아이를 고르면 코스를 등록하고 서로 하트를 보낼 수 있어.');
      make(content, 'small', '', '내 코스는 직접 등록할 때만 다른 회원에게 보여.');
      if (location.hostname === 'bichum.net' || location.hostname === 'www.bichum.net' || import.meta.env.DEV)
        button(foot, '로그인', () => location.assign('/picbook/login?universe=1'), 'cr-go');
      return;
    }
    notice('광장으로 가는 길을 여는 중…');
    try {
      desk ??= await cloud.rides();
      if (!live(t)) return;
      const [items, page] = await Promise.all([
        desk.shelves(),
        tab === 'mine' ? null : desk.list(tab === 'popular'),
      ]);
      if (!live(t)) return;
      shelves = items;
      visitors ??= visitorCatalog();
      if (!page) {
        await myPage(t, message);
        return;
      }
      content.replaceChildren();
      button(foot, '코스 등록', () => void show('mine'), 'cr-more');
      if (page.rows.length) make(content, 'small', 'rg-hint', '마지막 별자리에서 마음에 드는 코스에 ♥를 보내 줘.');
      const rendered = new Set<string>();
      function append(page: RideList) {
        for (const r of page.rows) {
          if (rendered.has(r.id)) continue;
          rendered.add(r.id);
          card(r);
        }
        if (page.next) {
          const b = button(content, '더 보기', async () => {
            b.disabled = true;
            try {
              const rows = await page.next!();
              if (live(t)) {
                b.remove();
                append(rows);
              }
            } catch (e) {
              if (live(t)) error(e);
            }
          });
        }
        if (!content.querySelector('article,button')) {
          make(content, 'strong', '', '첫 차원문을 열어 줄래?');
          make(content, 'p', '', '아직 올라온 코스가 없어. 내 코스를 등록하면 친구가 타고 하트를 남길 수 있어.');
        }
      }
      append(page);
    } catch (e) {
      if (live(t)) error(e);
    }
  }
  void show(initial);
}
