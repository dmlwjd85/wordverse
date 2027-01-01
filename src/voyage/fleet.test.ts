import { describe, expect, it } from 'vitest';
import { totalStars } from '../expedition';
import { burnt, engine, newYard, noTune, power, readYard, shipView, ships, themes, wingView, stats, tuneCost, unlocked } from './fleet';
import { artOf, repaint } from './garage';
import { frames } from './atlas';
import { askLetter, askRoot, askStar, askWord, Lights, lightsPer, missed, near, nextAsk, refill, remember, restTrips, sip, type Known, type Term } from './quiz';

it('keeps each saved garage vehicle when boarding, on bends and at the station', () => {
  for (const ship of ships) {
    const yard = readYard(JSON.stringify({ ...newYard(), ship: ship.id }));
    const selected = artOf(ships.find(s => s.id === yard.ship)!);
    expect(shipView(selected, false, true, 0, 0)).toBe(artOf(ship).back);
    expect(shipView(selected, false, true, 1, 0.9)).toBe(artOf(ship).back);
    expect(shipView(selected, true, true, 0, -1)).toBe(artOf(ship).back);
    expect(shipView(selected, true, false, 0, -1)).toBe(artOf(ship).front);
  }
});

const dice = (seed = 7) => () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
};
const letters: Known[] = [['수', '물'], ['수', '손'], ['수', '셈'], ['상', '위'], ['중', '속'], ['영', '헤엄칠'], ['해', '바다'], ['천', '하늘'], ['공', '하늘']]
  .map(([char, gloss], i) => ({ char, gloss, spoken: gloss + ' ' + char, rank: i % 5 }));
const term = (word: string, meaning: string, a: string, b: string): Term => ({ word, meaning, ranks: [1, 2], roots: [{ char: word[0], gloss: a }, { char: word[1], gloss: b }] });
const terms = [term('수영', '물에서 헤엄치는 일', '물', '헤엄칠'), term('수상', '물 위', '물', '위'), term('수중', '물속', '물', '속'), term('해상', '바다 위', '바다', '위'), term('공중', '하늘과 땅 사이의 빈 곳', '하늘', '속')];

describe('비행선 함대', () => {
  it('캐치헌터 열 대와 별빛 열 대가 저마다 다른 능력치를 갖는다', () => {
    for (const fleet of ['hunter', 'star'] as const) {
      const list = ships.filter((s) => s.fleet === fleet);
      expect(list).toHaveLength(10);
      expect(list.map((s) => s.need)).toEqual([...new Set(list.map((s) => s.need))].sort((a, b) => a - b));
    }
    expect(new Set(ships.map((s) => Object.values(s.stat).join())).size).toBe(ships.length);
    expect(new Set(ships.map((s) => s.name)).size).toBe(ships.length);
    for (const s of ships) for (const { id } of stats) expect(s.stat[id], s.name + id).toBeGreaterThanOrEqual(1);
    // 별빛 배는 기본편의 별을 다 모으기 전에 모두 열린다.
    expect(Math.max(...ships.filter((s) => s.fleet === 'star').map((s) => s.need))).toBeLessThanOrEqual(totalStars);
  });
  it('모든 탈것은 한 테마에만 속하고 날개 동작마다 앞뒤 그림이 있다', () => {
    expect(Object.values(themes).flat().sort()).toEqual(ships.map(s=>s.id).sort());
    for (const s of ships) for (const name of Object.values(artOf(s))) {
      const poses = new Set(Array.from({length:60},(_,i)=>wingView(name,i/60)));
      expect(poses.size).toBe(name.startsWith('bug') ? 3 : 1);
      for (const pose of poses) expect(frames[pose]).toBeDefined();
    }
  });
  it('배마다 앞모습과 뒷모습 그림이 있다', () => {
    for (const s of ships) for (const art of Object.values(artOf(s))) expect(frames[art], s.name + ' ' + art).toBeTruthy();
  });
  it('랭크와 별은 제 함대만 연다', () => {
    const open = (rank: number, stars: number) => ships.filter((s) => unlocked(s, rank, stars)).map((s) => s.id);
    const insects = ['bug1','bug2','bug3','bug4','bug5'];
    expect(open(1, 0)).toEqual(['boat', 'h1', ...insects]);
    expect(open(10, 0)).toHaveLength(16);
    expect(open(1, totalStars)).toHaveLength(17);
    expect(open(3, 30)).toEqual(['boat', 'h1', 'h2', 'h3', 's1', 's2', 's3', ...insects]);
  });
  it('튜닝하면 빨라지고 멀리 간다. 힘껏 달리면 연료를 더 쓴다', () => {
    const [boat] = ships, full = Object.fromEntries(stats.map((s) => [s.id, tuneCost.length])) as ReturnType<typeof noTune>;
    const a = engine(boat, noTune()), b = engine(boat, full);
    expect(b.speed).toBeGreaterThan(a.speed);
    expect(b.tank).toBeGreaterThan(a.tank);
    expect(b.burn).toBeLessThan(a.burn);
    expect(b.boost).toBeGreaterThan(a.boost);
    expect(engine(boat, noTune(), 2).burn).toBeGreaterThan(a.burn);
    expect(engine(boat, noTune(), -2).speed).toBeLessThan(a.speed);
    expect(power(boat, full).speed).toBeGreaterThan(power(boat).speed);
    // 가득 채운 배는 짧아도 2분, 길어도 20분을 난다.
    for (const s of ships) {
      const e = engine(s, noTune()), minutes = 1 / burnt(24 * e.speed * 60, e, 'fly');
      expect(minutes, s.name).toBeGreaterThan(2);
      expect(minutes, s.name).toBeLessThan(20);
    }
    expect(burnt(100, a, 'ride')).toBeLessThan(burnt(100, a, 'fly'));
    expect(burnt(100, a, 'boost')).toBeGreaterThan(burnt(100, a, 'fly'));
  });
  it('망가진 저장 값으로도 차고가 열린다', () => {
    expect(readYard(null)).toEqual(newYard());
    expect(readYard('{{')).toEqual(newYard());
    expect(readYard('null')).toEqual(newYard());
    const y = readYard(JSON.stringify({ ship: '없는 배', fuel: 9, spent: -3, tune: { boat: { speed: 99, tank: '둘' } }, opened: ['h1', 'x'], miss: { 'word/수영': 2, a: -1 } }));
    expect(y.ship).toBe('boat');
    expect(y.fuel).toBe(1);
    expect(y.spent).toBe(0);
    expect(y.tune.boat).toMatchObject({ speed: tuneCost.length, tank: 0 });
    expect(y.opened).toEqual(['h1']);
    expect(y.miss).toEqual({ 'word/수영': 2 });
  });
  it('색칠은 콩별이의 노란 몸과 하얀 곳을 남긴다', () => {
    const d = new Uint8ClampedArray([255, 206, 60, 255, 250, 250, 250, 255, 200, 40, 40, 255, 200, 40, 40, 0]);
    repaint(d, 0.5);
    expect([...d.slice(0, 3)]).toEqual([255, 206, 60]);
    expect([...d.slice(4, 7)]).toEqual([250, 250, 250]);
    expect(d[8]).toBeLessThan(60);
    expect(d[10]).toBeGreaterThan(180);
    expect([...d.slice(12, 15)]).toEqual([200, 40, 40]);
  });
});

describe('연료 퀴즈', () => {
  it('정답은 늘 하나이고 보기에 들어 있다', () => {
    for (let seed = 1; seed < 400; seed++) {
      const q = nextAsk(terms, letters, {}, [], true, dice(seed))!;
      expect(q.choices, q.title).toContain(q.answer);
      expect(new Set(q.choices).size).toBe(q.choices.length);
      expect(q.choices.length).toBeGreaterThanOrEqual(3);
      if (q.kind === 'letter') {
        const gloss = q.key.split('/')[2];
        for (const c of q.choices) if (c !== q.answer) expect(letters.some((l) => l.char === c && l.gloss === gloss), q.title + c).toBe(false);
      }
    }
  });
  it('낱말 속 글자를 물을 때는 같은 글자의 다른 뜻을 보기로 낸다', () => {
    const q = askRoot(terms[0], letters, () => 0)!;
    expect(q.answer).toBe('물');
    expect(q.choices).toEqual(expect.arrayContaining(['물', '손', '셈']));
    expect(q.title).toContain('‘수영’의 ‘수’는');
  });
  it('같은 뜻의 다른 글자는 보기에 넣지 않는다', () => {
    for (let seed = 1; seed < 60; seed++) expect(askLetter(letters[7], letters, dice(seed))!.choices).not.toContain('공');
    const word = askWord(terms[0], terms, dice())!;
    expect(word.choices).toContain('수영');
    for (const c of ['수상', '수중']) expect(word.choices).not.toContain(c); // 둘 다 ‘물’이 들어간다
    for (const [a, b] of [['비칠', '비출'], ['모양', '형상'], ['막다', '막을'], ['땅', '뭍']]) expect(near(a, b), a + b).toBe(true);
    for (const [a, b] of [['물', '손'], ['하늘', '땅'], ['말', '나무']]) expect(near(a, b), a + b).toBe(false);
  });
  it('틀린 문제가 먼저 다시 나온다', () => {
    let again = 0;
    for (let seed = 1; seed <= 100; seed++) if (nextAsk(terms, letters, { 'word/해상': 2 }, [], true, dice(seed))!.key === 'word/해상') again++;
    expect(again).toBeGreaterThan(50);
    for (let seed = 1; seed <= 60; seed++) expect(nextAsk(terms, letters, { 'root/수영/1': 1 }, ['root/수영/1'], true, dice(seed))!.key).not.toBe('root/수영/1');
  });
  it('놓친 문제에서 다시 가 볼 글자를 찾는다', () => {
    expect(missed({ 'root/수영/1': 1, 'letter/공/하늘': 3, 'word/해상': 2, 'word/없는말': 3, 'listen/공/하늘': 1 }, terms)).toEqual([
      { char: '공', gloss: '하늘' }, { char: '해', gloss: '바다' }, { char: '영', gloss: '헤엄칠' },
    ]);
  });
  it('이어 맞힐수록 많이 차고, 틀려도 조금은 찬다', () => {
    expect(refill(true, 3)).toBeGreaterThan(refill(true, 0));
    expect(refill(false, 3)).toBeGreaterThan(0);
    expect(refill(true, 0)).toBeGreaterThan(refill(false, 0) * 2);
  });
  it('글자별의 별빛 퀴즈는 그 별의 글자만 묻는다', () => {
    const more = [...terms, term('수건', '몸을 닦는 천', '손', '중'), term('수학', '셈을 다루는 공부', '셈', '위')];
    const kinds = new Set<string>();
    for (let seed = 1; seed < 200; seed++) {
      const q = askStar('수', '물', more, letters, {}, [], true, dice(seed))!;
      kinds.add(q.kind);
      expect(q.choices).toContain(q.answer);
      const [kind, word] = q.key.split('/');
      expect(word.includes('수'), q.key).toBe(true);
      // 낱말을 고를 때는 보기에도 모두 ‘수’가 들어 있어 뜻을 읽어야 풀린다.
      if (kind === 'word') for (const c of q.choices) expect(c).toContain('수');
    }
    expect([...kinds].sort()).toEqual(['listen', 'root', 'word']);
    expect(askStar('공', '하늘', [], letters, {}, [], false, dice())!.answer).toBe('공');
    expect(askStar('공', '하늘', [], letters, {}, ['letter/공/하늘'], false, dice())).toBeUndefined();
  });
  it('별빛은 별마다 세 번, 다른 별 세 곳을 들르면 다시 켜진다', () => {
    const l = new Lights();
    for (let i = 0; i < lightsPer; i++) l.use('수');
    expect(l.left('수')).toBe(0);
    expect(l.rest('수')).toBe(restTrips);
    for (const c of ['상', '상', '수', '공']) l.visit(c);
    expect(l.left('수')).toBe(0);
    expect(l.rest('수')).toBe(1);
    l.visit('중');
    expect(l.left('수')).toBe(lightsPer);
    // 차고에서 채우는 것보다 조금씩이다.
    expect(sip(true)).toBeLessThan(refill(true, 0));
    expect(sip(true) * lightsPer).toBeLessThan(0.3);
  });
  it('놓친 문제는 다시 맞힐 때마다 하나씩 지운다', () => {
    const miss = {};
    remember(miss, 'word/수영', false);
    expect(miss).toEqual({ 'word/수영': 2 });
    remember(miss, 'word/수영', true);
    remember(miss, 'word/수영', true);
    remember(miss, 'word/해상', true);
    expect(miss).toEqual({});
  });
  it('배운 것이 거의 없으면 문제를 내지 않는다', () => {
    expect(nextAsk([], letters.slice(0, 1), {}, [], true, dice())).toBeUndefined();
  });
});
