// 모든 도트 그림이 한 장에 들어 있다. tools/voyage/pack.py가 만든다.
import type { Sheet } from './screen';
import data from './atlas.json';

export const frames = data.frames as Record<string, number[]>;
/** 행성 그림 안에서 공의 가운데와 반지름. */
export const balls = data.balls as Record<string, number[]>;
export const boxes = Object.values(frames);
const order = new Map(Object.keys(frames).map((name, i) => [name, i]));
export const frame = (name: string) => order.get(name) ?? 0;

let waiting: Promise<Sheet> | undefined;
export function loadAtlas() {
  return (waiting ??= (async () => {
    const image = new Image();
    image.src = import.meta.env.BASE_URL + 'voyage/atlas.webp?v=' + data.version;
    await image.decode();
    return { image, width: data.width, height: data.height, frames: boxes };
  })().catch((e) => {
    waiting = undefined;
    throw e;
  }));
}
