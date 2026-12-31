// 도트 그림은 그림판 여러 장에 나뉘어 있다. tools/voyage/pack.py가 만든다.
import { page } from './screen';
import type { WorldSurface } from './worldSurface';
import data from './atlas.json';

/** 이름마다 [x, y, 너비, 높이, 몇 번째 그림판]. */
export const frames = data.frames as Record<string, number[]>;
/** 행성 그림 안에서 공의 가운데와 반지름. */
export const balls = data.balls as Record<string, number[]>;
export const floors = data.floors as Record<string, number[]>;
export const sheets = data.sheets as { group: string; height: number }[];
export const boxes = Object.values(frames);
const order = new Map(Object.keys(frames).map((name, i) => [name, i]));
export const frame = (name: string) => order.get(name) ?? 0;
export const sheetFile = (layer: number) => `${import.meta.env.BASE_URL}voyage/sheet-${layer}.webp?v=${data.version}`;

/** 그림판을 필요한 차례로 받아 온다. 처음 한 장만 기다리고 나머지는 노는 동안 채운다. */
export class Library {
  private screen: WorldSurface;
  private asked = new Map<number, Promise<void>>();
  ready = new Set<number>();
  constructor(screen: WorldSurface) {
    this.screen = screen;
    screen.frameTable(boxes, sheets.length);
  }
  layer(i: number) {
    let job = this.asked.get(i);
    if (!job) {
      job = (async () => {
        const image = new Image();
        image.src = sheetFile(i);
        await image.decode();
        await this.screen.sheet(i, image, sheets[i].height);
        this.ready.add(i);
      })();
      this.asked.set(i, job);
      // 인터넷이 끊겼을 때 쉬지 않고 다시 부르지 않도록 잠깐 쉰다.
      job.catch(() => window.setTimeout(() => this.asked.delete(i), 8000));
    }
    return job;
  }
  group(name: string) {
    return Promise.all(sheets.flatMap((s, i) => (s.group === name ? [this.layer(i)] : [])));
  }
  has(name: string) {
    const box = frames[name];
    return !!box && this.ready.has(box[4]);
  }
}
/** 큰 그림판에서 한 조각만 잘라 보여 줄 때의 꾸밈말. */
export function cutout(name: string, width: number) {
  const [x, y, w, h, layer] = frames[name], k = width / Math.max(w, h);
  return `width:${w * k}px;height:${h * k}px;background:url(${sheetFile(layer)}) ${-x * k}px ${-y * k}px/${page.width * k}px ${sheets[layer].height * k}px no-repeat`;
}
