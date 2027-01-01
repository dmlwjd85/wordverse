import { btn, make } from '../ui';
import { moving } from '../motion';
import { spaceCloud } from '../spaceCloud';
import { word, rememberDrawing, saved, progress } from './drawings';
import { train, discovered } from './plans';
import { keep } from './keep';
import { playSound } from './sounds';
import { fly, flightColors } from './skyStage';
import { colors } from '../lexicon';
import { keyFor, type Stop } from './flightPath';
import { launchBoat } from './boat';
import { DockArt } from './subseaArt';
import { ParkPicture } from './fairArt';
import { fadeView } from './viewFade';
import './firstTrip.css';

type Host = { empty: boolean; leave: () => void };
type Loop = (dt: number) => void;
export function firstTrip(root: HTMLElement, host: Host) {
  const who = spaceCloud()?.id;
  keep.open();
  root.replaceChildren();
  const top = make(root, 'div', 'ff-top');
  const title = make(top, 'div', 'ff-location');
  const exit = host.empty ? '바로 학습' : '비춤 우주로';
  btn(top, 'ff-small', host.empty ? '첫 탐험 시작하기' : exit, host.leave, exit + ' ›');
  const wrap = make(root, 'div', 'ff-wrap');
  let tick: Loop | undefined, dispose: (() => void) | undefined;
  let raf = 0,
    last = 0,
    nowMoving = moving(),
    size = 0;
  const header = root.closest('.wvworld')?.querySelector(':scope > header');
  const refresh = () => {
    if (header) {
      const base = root.parentElement!.getBoundingClientRect().top;
      const edge = Math.max(
        ...[header, ...header.querySelectorAll('nav')].map((n) => n.getBoundingClientRect().bottom),
      );
      root.style.top = Math.max(0, Math.ceil(edge - base)) + 'px';
    }
    size++;
  };
  const observer = new ResizeObserver(refresh);
  observer.observe(root.parentElement!);
  if (header) observer.observe(header);
  const nav = header?.querySelector('nav');
  if (nav) observer.observe(nav);
  refresh();
  const frame = (t: number) => {
    if (!root.isConnected) return;
    const motion = moving();
    if (nowMoving !== motion) {
      nowMoving = motion;
      root.classList.toggle('ff-still', !motion);
      size++;
      wrap.dispatchEvent(new Event('trip-motion'));
    }
    // Render once per display refresh. Simulation speeds stay in seconds.
    if (!document.hidden && tick) {
      const dt = last ? Math.min(0.05, (t - last) / 1000) : 0.016;
      last = t;
      tick(dt);
      size = 0;
    }
    raf = requestAnimationFrame(frame);
  };
  root.classList.toggle('ff-still', !nowMoving);
  const collected = new Set<Stop>();
  function scene(mode: string, label: string) {
    dispose?.();
    dispose = undefined;
    tick = undefined;
    title.textContent = label;
    wrap.replaceChildren();
    wrap.className = 'ff-wrap ff-' + mode;
    wrap.scrollTop = 0;
    root.scrollTop = 0;
    const curtain = make(wrap, 'div', 'ff-curtain');
    curtain.addEventListener('animationend', () => curtain.remove(), { once: true });
    last = 0;
    size++;
  }
  function button(parent: HTMLElement, label: string, go: () => void, main = false) {
    return btn(parent, 'ff-key' + (main ? ' ff-gold' : ''), label, go, label);
  }
  function box(pose: number) {
    const hud = make(wrap, 'div', 'ff-hud');
    const row = make(hud, 'div', 'ff-speech');
    const person = make(row, 'div', 'ff-crew');
    person.dataset.pose = String(pose);
    const text = make(row, 'div', 'ff-words');
    text.setAttribute('role', 'status');
    const keys = make(hud, 'div', 'ff-actions');
    return { text, keys, person };
  }
  function space() {
    scene('sky', '첫 비행');
    const sceneBox = make(wrap, 'div', 'ff-field');
    const { text, keys, person } = box(0);
    const flight = fly(sceneBox, visit);
    tick = flight.frame;
    dispose = flight.close;
    text.append('잠든 ‘수’를 톡 눌러 깨워 줘!');
    make(text, 'small', '', '손가락으로 끌어도 날아가.');
    button(keys, '수에게 날아가기', () => flight.navigate('수'), true);
    function visit(k: Stop, first: boolean) {
      collected.add(k);
      person.dataset.pose = first ? '3' : '2';
      text.replaceChildren();
      keys.replaceChildren();
      if (!collected.has('수')) {
        text.textContent = k === '상' ? '상상보다 높이 떴어!' : '간질간질! 구름 속으로 쏙!';
        make(text, 'small', '', '이제 물 수를 깨워 볼까?');
        button(keys, '수에게 날아가기', () => flight.navigate('수'), true);
        return;
      }
      const other = k !== '수' ? k : collected.has('상') ? '상' : collected.has('중') ? '중' : '수';
      if (other === '수') {
        text.textContent = first ? '퐁! 안녕, 나는 물 수야!' : '첨벙! 물방울이 간지러워!';
        make(text, 'small', '', '수와 어느 별을 이어 볼까?');
      } else {
        word(make(text, 'b'), keyFor(other)!);
        text.append(other === '상' ? ' · 물 위로 폴짝!' : ' · 물속에 고래가 있어!');
        make(text, 'small', '', '어? 봄이의 배가 기울었어!');
        person.dataset.pose = '5';
      }
      for (const end of ['상', '중'] as const) {
        if (end === other) continue;
        const b = button(keys, '수 + ' + end, () => flight.navigate(end), other === '수');
        b.setAttribute('aria-label', '수와 ' + end + ' 잇기');
      }
      if (other !== '수') button(keys, '봄이 돕기', boat, true);
    }
  }
  function boat() {
    playSound('puff');
    scene('boat', '봄이의 종이배');
    launchBoat(wrap, () => rail(), true);
  }
  let paper = discovered(train, saved(), progress());
  function rail() {
    playSound('whistle');
    scene('rail', '수중 열차');
    const field = make(wrap, 'div', 'ff-view');
    const canvas = make(field, 'canvas') as HTMLCanvasElement;
    canvas.setAttribute('aria-label', '바닷속을 달리는 수중 열차');
    const art = new DockArt(canvas);
    art.prepare({ front: 'boatF', back: 'boat', hue: 0, lamp: [1, 0.74, 0.36] });
    const { keys, text, person } = box(5);
    let clock = 0,
      distance = 0,
      whistle = 0,
      inside = false,
      repaint = true;
    const map = btn(field, 'ff-paper', '수중 열차 설계도 줍기', catchPlan);
    const sheet = make(map, 'span', 'ff-print');
    make(sheet, 'b', '', '✦');
    make(sheet, 'span', '', '설계도');
    map.hidden = true;
    let dropped = paper;
    function tell() {
      text.replaceChildren();
      word(make(text, 'b'), '수중/물');
      text.append(' 열차가 물속을 달려!');
      make(text, 'small', '', paper ? '우리도 기관사가 돼 볼까?' : '창밖을 잘 봐. 뭔가 떨어져!');
    }
    function catchPlan() {
      if (!root.isConnected || paper) return;
      if (who !== spaceCloud()?.id) return host.leave();
      rememberDrawing(train);
      paper = true;
      map.hidden = true;
      person.dataset.pose = '7';
      playSound('found');
      text.textContent = '수중 열차 설계도를 주웠어!';
      make(text, 'small', '', '설계도 도감에서 재료를 확인해 봐.');
      renderKeys();
    }
    function renderKeys() {
      keys.replaceChildren();
      button(keys, '기적 울리기', () => {
        whistle = clock;
        repaint = true;
        playSound('whistle');
        person.dataset.pose = '2';
        if (!paper) drop();
      });
      button(keys, inside ? '창밖 열차' : '기관실 타기', () => {
        fadeView(canvas);
        inside = !inside;
        repaint = true;
        playSound('clack');
        renderKeys();
        text.textContent = inside ? '우리가 기관사야! 기적을 울려 봐.' : '우와, 바다 밑으로 철길이 이어져!';
        if (!paper) make(text, 'small', '', '반짝이는 설계도를 눌러 봐.');
      });
      if (paper) button(keys, '놀이공원', park, true);
      else if (dropped) button(keys, '설계도 줍기', catchPlan, true);
    }
    function drop() {
      if (dropped) return;
      dropped = true;
      map.hidden = false;
      playSound('plink');
      renderKeys();
      text.textContent = '앗! 창밖에 반짝이는 설계도가 보여!';
      make(text, 'small', '', '날아온 설계도를 톡 눌러 봐.');
    }
    tell();
    renderKeys();
    tick = (dt) => {
      clock += dt;
      if (moving()) distance += dt * 1.12;
      if (clock > 2.2 || !moving()) drop();
      if (!moving() && !repaint && !size) return;
      art.draw('ride', clock, 0, 4, distance, clock - whistle, !moving(), inside, true);
      repaint = false;
    };
  }
  function park() {
    playSound('open');
    scene('park', '별빛 놀이공원');
    const field = make(wrap, 'div', 'ff-view');
    const canvas = make(field, 'canvas') as HTMLCanvasElement;
    canvas.setAttribute('aria-label', '댐에서 전기가 전해지며 불이 켜지는 관람차');
    const art = new ParkPicture(
      canvas,
      [
        { char: '수', pos: [0, 0, -109], seen: true, meanings: [{ color: colors[flightColors.수] }] },
        { char: '상', pos: [-180, 0, 73], seen: true, meanings: [{ color: colors[flightColors.상] }] },
        { char: '중', pos: [180, 0, 19], seen: true, meanings: [{ color: colors[flightColors.중] }] },
      ],
      [],
    );
    const { keys, text, person } = box(4);
    let power = 0,
      clock = 0,
      ride = -1,
      lit = false;
    text.textContent = '댐에서 만든 전기가 달려온다!';
    make(text, 'small', '', '불빛이 어디까지 갈까?');
    const board = button(
      keys,
      '관람차 타기',
      () => {
        if (!lit) {
          power = 10.5;
          lights();
        }
        if (ride >= 0) {
          finished();
        } else {
          fadeView(canvas);
          playSound('depart');
          ride = moving() ? 0 : 13;
          board.textContent = '내리기';
          board.setAttribute('aria-label', '내리기');
          text.textContent = '꼭대기에서 글자별을 찾아봐!';
          make(text, 'small', '', '다음엔 내 우주에 관람차를 만들자.');
          person.dataset.pose = '7';
          size++;
        }
      },
      true,
    );
    function lights() {
      lit = true;
      playSound('bell');
      person.dataset.pose = '2';
      text.textContent = '불이 켜졌어! 관람차가 움직여!';
      make(text, 'small', '', '오늘은 빌려 타고, 다음엔 직접 만들어 봐.');
    }
    function finished() {
      fadeView(canvas);
      ride = -1;
      size++;
      person.dataset.pose = '0';
      board.textContent = '한 번 더 타기';
      board.setAttribute('aria-label', board.textContent);
      text.textContent = '다음엔 내 우주에 뭘 만들까?';
      make(text, 'small', '', '물 수와 속 중을 모으면 첫걸음이야.');
    }
    button(keys, host.empty ? '내 별 깨우기' : '비춤 우주로', host.leave);
    button(keys, '다시 비행', () => {
      collected.clear();
      space();
    });
    tick = (dt) => {
      const quiet = !moving();
      if (quiet && !size && lit) return;
      if (!quiet) clock += dt;
      power = quiet ? 10.5 : Math.min(10.5, power + dt * 1.65);
      if (!lit && power >= 7.5) lights();
      if (ride >= 0) {
        ride = quiet ? 13 : ride + dt * 1.2;
        if (ride > 27) finished();
      }
      const w = field.clientWidth,
        h = field.clientHeight;
      if (!w || !h) return;
      const scale = Math.min(w / 340, h / 260);
      art.resize(Math.round(w / scale), Math.round(h / scale));
      art.draw(clock, power, ride, -1, 0);
    };
  }
  space();
  raf = requestAnimationFrame(frame);
  return () => {
    cancelAnimationFrame(raf);
    observer.disconnect();
    dispose?.();
    root.remove();
  };
}
