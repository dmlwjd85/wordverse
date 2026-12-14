import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { days, loadDay, orderMissions } from './expedition';
import { trees, analyze } from './lexicon';
import { artFile, placeFor, places, viewFor, typedScene } from './places';
import { words } from './words';
import { sceneFile } from './picture';

const week = await Promise.all(days.map((_, i) => loadDay(i)));

describe('낱말의 풍경', () => {
  it('처음 고른 길을 따라 물 위나 물속에서 시작하고, 하늘에서 다시 잠수한다', () => {
    expect(orderMissions(week[0], false)[0].view).toBe('sail');
    expect(orderMissions(week[0], true)[0].view).toBe('reef');
    expect(
      orderMissions(week[1], false)
        .slice(0, 3)
        .map((m) => places[m.view].habitat),
    ).toEqual(['air', 'air', 'reef']);
  });
  it('같은 소리라도 뜻마다 다른 풍경을 보여 준다', () => {
    const backgrounds = (word) => words.filter((w) => w[0] === word).map((w) => placeFor(w).habitat);
    expect(backgrounds('수상')).toEqual(['lake', 'prize']);
    expect(backgrounds('수면')).toEqual(['moon', 'bed']);
  });
  it('글을 쓰면 문장 속 단서에 따라 그림이 바뀌고 뜻이 모호하면 기다린다', () => {
    const scene = (text) => typedScene(text, analyze(text)).place;
    expect(scene('수상')).toBeUndefined();
    expect(scene('수상 택시')).toBe(places.ferry);
    expect(scene('수상 무대')).toBe(places.stage);
    expect(scene('수상 스키 대회에서 수상했어요.')).toBe(places.artPrize);
    expect(scene('수면 위에 꽃잎이 떠 있어요.')).toBe(places.petals);
    expect(scene('수면 시간이 부족해요.')).toBe(places.dream);
    expect(scene('수중 동굴')).toBe(places.cave);
    expect(scene('가로수')).toBe(places.lane);
    expect(scene('ㅅ')).toBeUndefined();
  });
  it('모든 날짜와 별지도의 낱말에 장면과 그림 파일이 있다', () => {
    const scenes = [
      ...week.flatMap((day) => day.missions.map((m) => places[m.view])),
      ...words.map((row) => placeFor(row)),
      ...trees.map((t) => places[viewFor(t)]),
    ];
    const panels = week.flatMap((d) => d.missions.map((m) => places[m.view].frame));
    expect(panels.slice(0, 180)).toEqual(Array.from({ length: 180 }, (_, i) => i));
    const images = [...new Set(panels.filter((f) => f != null))].map(sceneFile);
    // A returning word revisits its illustration. The original 180 still have distinct files.
    expect(new Set(panels.slice(0,180)).size).toBe(180);
    expect(new Set(images).size).toBe(190);
    for (const place of scenes) expect(place.frame != null || place.features.length > 0).toBe(true);
    for (const image of images) expect(existsSync('public/' + image), image).toBe(true);
    const files = new Set(['jellyfish', 'coral']);
    for (const scene of scenes) {
      expect(scene?.description).toBeTruthy();
      for (const [name] of scene.features) files.add(name);
    }
    for (const name of files) expect(existsSync('public/' + artFile(name)), name).toBe(true);
  });
});
