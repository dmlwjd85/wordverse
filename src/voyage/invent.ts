import { dailyPaths, parkButton } from './fair';
import { wheelPair, wheelReady } from './power';
import { btn, make } from '../ui';
import { pixelModel, runModel } from './pixelModel';
import { playSound } from './sounds';
import { namePlan, serial, progress, rememberDrawing, saved } from './drawings';
import {
  train,
  depthKey,
  sealKey,
  plans,
  secrets,
  fieldOf,
  level,
  levels,
  ready,
  canMake,
  knows,
  discovered,
  assembled,
  fuse,
  pairInfo,
  paths,
  canPair,
  type Plan,
} from './plans';

type Open = (p: Plan) => void;
type Filters = { mode: string; tier: number };

export function catalog(
  pop: HTMLElement,
  filters: Filters,
  learned: ReadonlySet<string>,
  day: number,
  portrait: (el: HTMLElement, id: string, w: number) => void,
  open: Open,
  experiment: (key: string) => void,
  mix: () => void,
  refresh: () => void,
  fair: () => void,
) {
  const bag = saved(),
    stage = progress();
  const found = (p: Plan) => discovered(p, bag, stage);
  const built = (p: Plan) => assembled(p, bag, stage);
  const possible = (p: Plan) => !built(p) && (p === train ? ready(p, learned, bag) : canMake(p, learned, bag, day));
  const unlocked = plans.filter((p) => !p.kit?.parents.length || found(p));
  make(
    pop,
    'p',
    'bp-sub',
    `발견 ${plans.filter(found).length} / ${plans.length} · 수집 ${plans.filter(built).length} / ${plans.length}`,
  );
  if (filters.mode === '전체' && !filters.tier) {
    const available = unlocked.filter(possible);
    const pick = available.find(p => p === train || p.id === 'boat') ?? available[0];
    const lab = !built(train) && [depthKey, sealKey].find(k => !knows(k, learned, bag));
    if (pick || lab) {
      const target = pick ?? train;
      const title = pick
        ? (pick === train && stage > 0 ? '조립 이어서' : '지금 만들기') + ' · ' + pick.title
        : lab === depthKey ? '수압 실험 · 수중 열차' : '방수 실험 · 수중 열차';
      const tile = btn(pop, 'kit-pick', title, () => {
        if (!pick && lab) experiment(lab);
        else open(target);
      });
      const art = make(tile, 'div', 'kit-thumb');
      if (target.kit) pixelModel(art, target.id, 66);
      else portrait(art, target.art, 50);
      const label = make(tile, 'div');
      make(label, 'b', '', title);
      make(label, 'span', '', pick?.question ?? (lab === depthKey
        ? '물속 깊이 내려가면 어떻게 될까?' : '터널에 물이 새면 어떻게 막을까?'));
      make(tile, 'strong', '', '›');
    }
    if (available.length) {
      const sub = pop.querySelector('.bp-sub')!;
      sub.append(' · 조립 가능 ' + available.length);
    }
  }
  parkButton(pop, fair);
  dailyPaths(pop, open);
  const row = make(pop, 'div', 'kit-switch');
  btn(
    row,
    'bp-main',
    '원리 조합실 열기',
    mix,
    `✦ 원리 조합실 · 발견 ${secrets.filter(found).length} / ${secrets.length}  ›`,
  );
  const controls = make(row, 'div', 'kit-filters');
  for (const k of ['전체', '발견', '조립 가능', '완성']) {
    const b = btn(
      controls,
      'kit-tab',
      k + ' 설계도',
      () => {
        filters.mode = k;
        refresh();
      },
      k,
    );
    b.setAttribute('aria-pressed', String(filters.mode === k));
  }
  const select = make(controls, 'select', 'kit-level') as HTMLSelectElement;
  select.setAttribute('aria-label', '조립 난이도');
  ['모든 단계', ...levels.slice(1).map((s, i) => i + 1 + ' · ' + s)].forEach((v, i) =>
    select.add(new Option(v, String(i))),
  );
  select.value = String(filters.tier);
  select.onchange = () => {
    filters.tier = Number(select.value);
    refresh();
  };
  const grid = make(pop, 'div', 'bp-grid');
  const score = (p: Plan) => Number(possible(p)) * 2 + Number(found(p));
  const order = unlocked
    .filter(
      (p) =>
        (!filters.tier || level(p) === filters.tier) &&
        (filters.mode === '발견'
          ? found(p)
          : filters.mode === '완성'
            ? built(p)
            : filters.mode === '조립 가능'
              ? possible(p)
              : true),
    )
    .sort((a, b) => score(b) - score(a));
  if (!order.length) make(grid, 'div', 'kit-empty', '아직 여기엔 없어. 낱말을 맞히거나 자유 탐험에서 도면을 찾아봐!');
  for (const p of order) {
    const n = p.needs.filter((k) => knows(k, learned, bag)).length;
    const done = built(p),
      known = found(p);
    const hidden = !known && p.kit && p.kit.day > day;
    const tile = btn(
      grid,
      'bp-tile kit-tile' + (done ? ' done' : '') + (known ? ' found-print' : ''),
      hidden ? p.kit!.day + '일 차 설계도 미리 보기' : p.title + ' 설계도 열기',
      () => open(p),
    );
    make(tile, 'small', '', serial(p));
    if (known) make(tile, 'em', 'bp-found', p.kit?.parents.length ? '✦ 발견' : '✦ 발견');
    const art = make(tile, 'div', hidden ? 'kit-thumb uncharted' : 'kit-thumb');
    if (p.kit) pixelModel(art, p.id, 98);
    else portrait(art, p.art, 62);
    if (hidden) make(tile, 'b', '', '어떤 발명품일까?');
    else namePlan(make(tile, 'b'), p);
    make(tile, 'div', 'kit-rank', fieldOf(p) + ' · ' + (p.kit || p === train ? levels[level(p)] : '수집용'));
    make(
      tile,
      'span',
      '',
      done
        ? p === train
          ? '탑승 가능'
          : p.kit
            ? '다시 작동'
            : '수집 완료'
        : possible(p)
          ? '조립 가능'
          : p.kit && p.kit.day > day
            ? p.kit.day + '일 차'
            : !p.kit && n === p.needs.length
              ? '도감에 담기'
              : `낱말 ${n} / ${p.needs.length}`,
    );
  }
}

export function buildChallenge(
  p: Plan,
  left: HTMLElement,
  right: HTMLElement,
  canvas: HTMLCanvasElement,
  built: boolean,
  commit: () => boolean,
  back: () => void,
  open: Open,
  partner: () => Plan | undefined,
  boat: () => void,
  mix: () => void,
  fair: () => void,
) {
  const kit = p.kit!;
  const panel = make(right, 'div', 'kit-turn');
  const caption = make(left, 'p', 'bp-question');
  function finish(first: boolean) {
    if (first && !commit()) return back();
    canvas.style.clipPath = '';
    panel.replaceChildren();
    caption.textContent = p.play;
    const name = make(panel, 'strong', 'kit-won', first ? '✦ 조립 완성! ' : '✦ 작동 준비!');
    namePlan(name, p);
    const turn = btn(
      panel,
      'bp-main',
      kit.action,
      () => {
        if (p.id === 'boat') return boat();
        runModel(canvas, p.id);
        playSound('turn');
      },
      kit.action + (p.id === 'boat' ? '  ›' : '  ↻'),
    );
    if (['dam', 'park'].includes(p.id)) {
      if (wheelReady(saved())) {
        const light = btn(panel, 'bp-main', '수문 열고 놀이공원 불 켜기', fair, '수문 열고 놀이공원 불 켜기  ›');
        panel.insertBefore(light,turn);
      } else parkButton(panel, fair);
    }
    if (p.id === 'reservoir') btn(panel, 'kit-next', '저수지로 가기', fair, '직접 물길 열기 ›');
    if (p.id === 'ev') btn(panel, 'kit-next', '전기자동차 주행', fair, '충전소에서 출발하기 ›');
    if (canPair(p.id)) {
      const next = partner();
      if (next) {
        make(panel, 'div', 'kit-hint', '두 원리를 합치면 무엇이 될까?');
        btn(panel, 'kit-next', next.title + ' 설계도 열기', () => open(next), next.title + ' 만들기 ›');
      } else btn(panel, 'kit-next', '원리 조합실 열기', mix, '다른 발명품과 합쳐 보기  ›');
    }
    btn(panel, 'bp-nav', '도면 다시 보기', back, '도면 다시 보기');
    runModel(canvas, p.id, first);
    turn.focus({ preventScroll: true });
  }
  function ask(i: number) {
    const [question, correct, retry, explain] = kit.steps[i];
    panel.replaceChildren();
    caption.textContent = question;
    const top = make(panel, 'div', 'kit-progress');
    make(top, 'b', '', `조립 ${i + 1} / ${kit.steps.length}`);
    for (let n = 0; n < kit.steps.length; n++) make(top, 'i', n < i ? 'on' : '');
    const reveal = () => {
      panel.replaceChildren();
      caption.textContent = '✓ ' + correct;
      make(panel, 'strong', 'kit-won', '✦ ' + (i + 1) + '단계 성공!');
      make(panel, 'div', 'kit-why', explain);
      const last = i + 1 === kit.steps.length;
      const text = last ? '완성하기' : '다음 부품';
      const next = btn(panel, 'bp-main', text, () => (last ? finish(true) : ask(i + 1)), text + '  ›');
      runModel(canvas, p.id, true);
      playSound('turn');
      next.focus({ preventScroll: true });
    };
    const choices = [correct, retry];
    if (Math.random() < 0.5) choices.reverse();
    const tip = make(panel, 'div', 'kit-hint', '어떻게 만들까?');
    tip.setAttribute('role', 'status');
    for (const choice of choices) {
      const option = btn(
        panel,
        'kit-answer',
        choice,
        () => {
          if (choice === correct) {
            reveal();
            return;
          }
          option.disabled = true;
          tip.textContent = '다시 생각해 보자. ' + explain.split('. ')[0].replace(/\.$/, '') + '.';
        },
        choice,
      );
    }
  }
  if (built) finish(false);
  else ask(0);
}

const hints: Record<string, string> = {
  lily: '물에 잘 뜨고, 위장과 반대로 멀리서도 잘 보여야 하는 구조 장비는?',
  lantern: '종이 인형과 작은 불빛을 한데 모아 볼까?',
  kite: '종이 날개에 바람을 읽는 꼬리를 달면?',
  echo: '거울처럼 소리도 반사될까?',
  bells: '차례로 부딪치는 힘으로 소리를 내려면?',
  rain: '새싹에게 물방울이 다시 돌아가려면?',
  beacon: '주차할 때 자동차와 벽 사이 거리를 어떻게 알까?',
  biosphere: '작은 유리 정원을 지구 밖으로 데려가자!',
};
const lookup = (id: string) => plans.find((p) => p.id === id)!;
export function combineBench(pop: HTMLElement, open: Open, fair: () => void, first?: Plan) {
  const stage = progress();
  let bag = saved();
  const won = (p: Plan) => assembled(p, bag, stage);
  const pieces = plans.filter((p) => won(p) && canPair(p.id));
  const selected: Plan[] = first && pieces.includes(first) ? [first] : [];
  let noPair = false;
  let help = false;
  const board = make(pop, 'div', 'kit-bench');
  const tools = make(pop, 'div', 'kit-tools');
  const list = make(pop, 'div', 'kit-hints');
  const redraw = () => {
    board.replaceChildren();
    tools.replaceChildren();
    list.replaceChildren();
    bag = saved();
    const left = secrets.filter((p) => !discovered(p, bag, stage));
    make(board, 'strong', '', `생활 과학 설계도  ${secrets.length - left.length} / ${secrets.length}`);
    const pair = make(board, 'div', 'kit-pair');
    for (let i = 0; i < 2; i++) {
      if (i) make(pair, 'b', '', '＋');
      const p = selected[i];
      if (!p) {
        make(pair, 'div', 'kit-slot', '?');
        continue;
      }
      const slot = btn(pair, 'kit-slot', p.title + ' 빼기', () => {
        selected.splice(i, 1);
        redraw();
      });
      pixelModel(slot, p.id, 76);
      namePlan(make(slot, 'b'), p);
    }
    const result = make(
      board,
      'div',
      'kit-message',
      pieces.length >= 2 ? '아래에서 완성품 두 개를 골라 봐.' : '아래 단서를 열고 조립부터 해 보자!',
    );
    result.setAttribute('role', 'status');
    if (selected.length === 2) {
      const [a, b] = selected;
      result.textContent = wheelPair(a.id, b.id)
        ? '발전소에서 관람차까지 전기를 보내 볼까?'
        : '두 원리가 함께 쓰이는 곳은 어디일까?';
      btn(
        board,
        'bp-main',
        '두 원리 합치기',
        () => {
          if (wheelPair(a.id, b.id) && wheelReady(saved())) {
            fair();
            return;
          }
          const newPlan = fuse(a.id, b.id, saved());
          if (!newPlan) {
            selected.pop();
            noPair = true;
            redraw();
            return;
          }
          const fresh = rememberDrawing(newPlan);
          playSound('win');
          board.replaceChildren();
          make(
            board,
            'strong',
            'kit-won',
            fresh
              ? newPlan.kit!.parents.length
                ? '✦ 새 생활 과학 설계도 발견!'
                : '✦ 새 설계도 발견!'
              : '전에 발견한 설계도야!',
          );
          const eq = make(board, 'div', 'kit-formula');
          namePlan(make(eq, 'b'), a);
          make(eq, 'span', '', ' + ');
          namePlan(make(eq, 'b'), b);
          const c = pixelModel(board, newPlan.id, 204);
          runModel(c, newPlan.id, true);
          namePlan(make(board, 'h2'), newPlan);
          make(board, 'p', 'kit-why', pairInfo(a.id, b.id)!.why);
          btn(
            board,
            'bp-main',
            newPlan.kit!.parents.length ? '생활 과학 설계도 펼치기' : '새 설계도 펼치기',
            () => open(newPlan),
            '설계도 펼치기  ›',
          ).focus({ preventScroll: true });
          btn(
            board,
            'bp-nav',
            '한 번 더 합치기',
            () => {
              selected.length = 0;
              help = false;
              redraw();
            },
            '한 번 더 합치기',
          );
          tools.replaceChildren();
          list.replaceChildren();
        },
        '두 원리 합치기  ✦',
      );
    } else if (selected.length) {
      const target = left.find((p) => p.kit!.parents.includes(selected[0].id));
      const first = selected[0];
      const partners = pieces.filter((p) => pairInfo(first.id, p.id) || wheelPair(first.id, p.id));
      const next = paths
        .filter(([a, b]) => a === first.id || b === first.id)
        .map(([a, b, id]) => ({ partner: lookup(first.id === a ? b : a), out: lookup(id) }))
        .find(
          ({ partner, out }) =>
            !won(partner) &&
            !discovered(out, bag, stage) &&
            (!partner.kit?.parents.length || discovered(partner, bag, stage)),
        );
      const unseen = partners.some(
        (p) => wheelPair(first.id, p.id) || !discovered(pairInfo(first.id, p.id)!.plan, bag, stage),
      );
      result.textContent =
        (noPair ? '아직 이 둘은 이어지지 않아. ' : '') +
        (target
          ? hints[target.id]
          : unseen
            ? partners.some((q) => wheelPair(first.id, q.id))
              ? '수력으로 관람차를 돌릴 수 있어!'
              : '아직 못 본 도면이 숨어 있어!'
            : partners.length
              ? '다른 완성품과 이어 봐.'
              : '짝이 될 발명품을 더 만들어 보자.');
      if (next && !unseen && !target)
        btn(
          board,
          'bp-nav',
          next.partner.title + ' 단서 보기',
          () => open(next.partner),
          next.partner.title + '에서 실마리 찾기  ›',
        );
      if (partners.length)
        btn(
          board,
          'bp-nav',
          '짝 힌트',
          () => {
            help = !help;
            redraw();
          },
          help ? '힌트 숨기기' : '짝이 궁금해?',
        );
      noPair = false;
    }
    redrawTools();
    make(list, 'b', 'kit-clue-title', '생활 과학 도면 단서 · 궁금할 때만 열어 봐');
    const prioritized = [...secrets].sort((a, b) => {
      const priority = (p: Plan) =>
        Number(!discovered(p, bag, stage)) * 4 + p.kit!.parents.map(lookup).filter(won).length;
      return priority(b) - priority(a);
    });
    for (const secret of prioritized) {
      const known = discovered(secret, bag, stage);
      const card = make(list, 'details', 'kit-tip');
      make(card, 'summary', '', known ? '✦ ' + secret.title : hints[secret.id]);
      if (known) btn(card, 'kit-next', '열기 ' + secret.title, () => open(secret), '다시 열기');
      for (const p of secret.kit!.parents.map(lookup)) {
        if (p.kit?.parents.length && !discovered(p, bag, stage)) {
          make(card, 'span', '', '먼저 다른 생활 과학 도면이 필요해.');
          continue;
        }
        btn(card, 'bp-nav', p.title + ' 살펴보기', () => open(p), (won(p) ? '✓ ' : '') + p.title + ' ›');
      }
    }
  };
  function redrawTools() {
    tools.replaceChildren();
    for (const p of pieces) {
      const i = selected.indexOf(p);
      const button = btn(tools, 'kit-piece', p.title, () => {
        help = false;
        if (i >= 0) selected.splice(i, 1);
        else {
          if (selected.length === 2) selected.pop();
          selected.push(p);
        }
        redraw();
        pop.scrollTop = 0;
      });
      button.setAttribute('aria-pressed', String(i >= 0));
      if (help && selected.length === 1 && (pairInfo(selected[0].id, p.id) || wheelPair(selected[0].id, p.id))) {
        button.classList.add('kit-glow');
        make(button, 'span', '', '✦ 짝 발견');
      }
      pixelModel(button, p.id, 70);
      namePlan(make(button, 'b'), p);
    }
  }
  redraw();
}
