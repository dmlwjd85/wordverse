import { describe, expect, it } from 'vitest';
import { skyLayout } from '../tools/sky-layout.ts';
import { words } from './words';
import { first, parts, senses } from './lexicon';
import { branches, framing, project, routesFrom } from './universe';

const { letters, links, cloud } = skyLayout();
describe('나의 우주', () => {
  it('모든 글자 별이 실제 낱말로 연결되고 입체 지도가 한 점에 몰리지 않는다', () => {
    expect(links.map(([a, b]) => letters[a] + letters[b])).toEqual([...new Set(words.map((w) => w[0]))]);
    const reachable = new Set([letters.indexOf('수')]);
    for (const i of reachable)
      for (const [a, b] of links) {
        if (a === i) reachable.add(b);
        if (b === i) reachable.add(a);
      }
    expect(reachable.size).toBe(letters.length);
    expect(cloud.filter((v) => Math.hypot(...v) < 0.1).length).toBeLessThan(cloud.length / 10);
    for (let i = 0; i < 3; i++)
      expect(cloud.reduce((sum, p) => sum + p[i] ** 2, 0) / cloud.length).toBeGreaterThan(0.04);
  });
  it('밝은 길은 같은 뜻을 공유하며 이어지는 소리가 겹치지 않는다', () => {
    for (const sense of senses) {
      const routes = routesFrom(sense);
      expect(new Set(routes.map((r) => r.to.char)).size).toBe(routes.length);
      for (const { word, to } of routes)
        expect(parts(word)).toEqual(expect.arrayContaining([sense, to]));
    }
  });
  it.each([
    [320, 568],
    [390, 844],
    [720, 540],
    [1280, 800],
    [1920, 1080],
  ])('%i × %i에서 글자와 다음 길이 화면 안에 남는다', (w, h) => {
    const frame = framing(w, h, false);
    const routes = routesFrom(first);
    const { sites, next } = branches(frame, first, routes, routes.length);
    expect(routes.slice(0, 2).map((r) => r.word[0])).toEqual(['수상', '수중']);
    expect(sites.length).toBeGreaterThanOrEqual(4);
    for (const p of [...sites, ...next.map((s) => s.view)]) {
      expect(p.r).toBeLessThan(frame.focus.r);
      expect(p.x - p.r).toBeGreaterThan(0);
      expect(p.x + p.r).toBeLessThan(w);
      expect(p.y - p.r).toBeGreaterThan(frame.top);
      expect(p.y + p.r).toBeLessThan(frame.bottom);
    }
    if (w >= 390 && h > 540) expect(next.map((n) => n.route.word[0])).toContain('상공');
    for (const wide of [false, true])
      for (const yaw of [0.23, Math.PI / 2, Math.PI]) {
        const points = project(cloud, frame, yaw, -0.22, wide);
        expect(
          points.every(
            (p) =>
              p.x > 0 &&
              p.x < w &&
              p.y > frame.top &&
              p.y < frame.bottom &&
              p.depth >= 0 &&
              p.depth <= 1,
          ),
        ).toBe(true);
        expect(
          new Set(
            points.map(
              (p) =>
                Math.floor((p.x / w) * 5) +
                5 * Math.floor(((p.y - frame.top) / (frame.bottom - frame.top)) * 5),
            ),
          ).size,
        ).toBeGreaterThan(18);
      }
  });
});
