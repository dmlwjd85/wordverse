import { describe, expect, it } from 'vitest';
import { readCourses } from './course';
import { railWords, joined } from './railWords';
import { visitorCatalog } from './rideCatalog';
import { decodeTicket, numberOf, ticketFor, ticketIndex } from './rideTicket';
const { byKey, index } = visitorCatalog();
describe('어트랙션 입장권', () => {
  it('requires the right letters and sense, even for earlier two-stop rides', () => {
    const select = (...keys: string[]) => railWords(keys.map((k) => byKey.get('star:' + k)!)).map((p) => p.key);
    expect(select('수數', '중中')).not.toContain('word:수중:水中');
    expect(select('수水', '중中')).toContain('word:수중:水中');
    const c = { title: '', stops: ['수水', '중中'].map((k) => ({ key: 'star:' + k, line: '' })) };
    expect(joined(c, 1, byKey)?.word?.region).toBe('sea');
    expect(c.stops).toHaveLength(2);
  });
  it('keeps word scenery in storage and on another family’s ride', () => {
    const keys = ['수상:水上', '수중:水中', '화산:火山', '공중:空中', '혜성:彗星', '수상:受賞'];
    const stops = keys.map((k) => ({ key: 'word:' + k, line: '' }));
    const c = readCourses([{ title: '', stops }])[0]!;
    expect(c.stops).toEqual(stops);
    const restored = decodeTicket(ticketFor(c, byKey, 0), index)!;
    expect(restored.title).toContain('노을 물길');
    const volcano = ticketFor({ title: '', stops: stops.slice(2) }, byKey, 1);
    expect(decodeTicket(volcano, index)?.title).toContain('용암 동굴');
    expect(restored.stops.map((s) => byKey.get(s.key)?.word?.region)).toEqual([
      'river',
      'sea',
      'lava',
      'sky',
      'star',
      'park',
    ]);
  });
  it('preserves every known stop, even for a reader who has not built it', () => {
    expect(byKey.size).toBeGreaterThan(3000);
    expect(index.size).toBe(byKey.size);
    expect(index.get(numberOf('item:train'))?.name).toBe('수중 열차');
    for (const p of byKey.values()) if (index.get(numberOf(p.key)) !== p) throw Error(p.key);
  });
  it('uses only fixed codes, keeping private inputs out of the public story', () => {
    const course = {
      title: '우리 초등학교',
      stops: [
        { key: 'star:수水', line: '실명' },
        { key: 'star:중中', line: '집 주소' },
      ],
    };
    const ticket = ticketFor(course, byKey, 1);
    expect(Object.keys(ticket)).toEqual(['plot', 'stops']);
    expect(ticket.stops.every(Number.isSafeInteger)).toBe(true);
    const ride = decodeTicket(ticket, index)!;
    expect(ride.title).toContain('보물');
    expect(ride.stops[1].line).toContain('수중');
    expect(ride.stops[1].land).toBe('sea');
    expect(JSON.stringify(ride)).not.toMatch(/실명|초등학교|주소/);
    expect(course.stops[0].line).toBe('실명');
    expect(decodeTicket(ticket, ticketIndex([]))).toBeNull();
    expect(decodeTicket({ ...ticket, plot: 4 }, index)).toBeNull();
    expect(decodeTicket({ stops: [...ticket.stops, NaN], plot: 1 }, index)).toBeNull();
  });
  it('retains different senses, order and chosen backgrounds', () => {
    const ticket = ticketFor(
      {
        title: '',
        stops: [
          { key: 'star:수數', line: '' },
          { key: 'star:수水', line: '', land: 'snow' },
          { key: 'star:상上', line: '' },
        ],
      },
      byKey,
      2,
    );
    expect(decodeTicket(ticket, index)?.stops.map((s) => s.key)).toEqual(['star:수數', 'star:수水', 'star:상上']);
    expect(decodeTicket(ticket, index)?.stops[1].land).toBe('snow');
    expect(decodeTicket(ticket, index)?.stops[2].line).toContain('수상');
  });
});
