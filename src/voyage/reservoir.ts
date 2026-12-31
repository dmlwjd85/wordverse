import { clamp, ease } from './power';

// Equal water units in a model with straight sides. Excess inflow goes down the spillway.
export type Outlet = 'rain' | 'field' | 'plant';
export type Basin = { level: number; plots: number };
export const capacity = 4;
export const emptyLake = (): Basin => ({ level: 0, plots: 0 });
export const waterActions = { rain: '비 내리기', field: '논에 물 대기', plant: '발전소로 방류' };
export function routeWater(basin: Basin, action: Outlet) {
  const { level, plots } = basin;
  const result = (term: string, note: string, change = 0, used = 0, spill = 0) => ({
    term,
    note,
    spill,
    used,
    action,
    from: basin,
    to: { level: level + change, plots: plots + (action === 'field' ? used : 0) },
    moving: change !== 0 || spill > 0,
  });
  if (action === 'rain') {
    const rise = Math.min(2, capacity - level);
    if (rise < 2) return result('만수', '가득 찼어! 남는 물은 옆 물길로 흘러가.', rise, 0, 2 - rise);
    return result(
      '수위',
      level + rise === capacity
        ? '눈금 끝까지 물이 찼어. 수문을 열어 보자!'
        : level === 0 ? '물이 두 칸 모였어. 어디로 보낼까?' : '이제 물이 세 칸 있어. 어디로 보낼까?',
      rise,
    );
  }
  if (action === 'field') {
    if (plots === 3) return result('관개', '세 논이 다 찼어. 발전소로 보내 볼까?');
    if (level === 0) return result('저수지', '아직 보낼 물이 없어. 먼저 비를 내려 보자!');
    return result(
      '관개',
      plots === 2 ? '세 논에 모두 물이 닿았어! 벼가 자랄 준비가 됐어.' : '한 칸의 물이 수로를 따라 논에 닿았어.',
      -1,
      1,
    );
  }
  if (level < 2) return result('수위', '이 모형은 발전에 물 두 칸이 필요해. 비를 더 내려 보자!');
  return result('방류', '물 두 칸을 수차로 보내! 물이 떨어지면 무엇이 돌까?', -2, 2);
}
export type WaterMove = ReturnType<typeof routeWater>;
export const waterTime = 2.65;
export function waterFrame(basin: Basin, move: WaterMove | undefined, t: number) {
  const u = clamp(t / waterTime);
  if (!move?.moving) return { level: basin.level, plots: basin.plots, rain: 0, flow: 0, spill: 0, plant: 0 };
  const { from, to, action, spill } = move;
  const stream = (x: number) => ease(x * 5) * (1 - ease((x - 0.77) * 5));
  return {
    level: from.level + (to.level - from.level) * ease((u - 0.07) * 1.43),
    plots: from.plots + (to.plots - from.plots) * ease((u - 0.38) * 1.8),
    rain: action === 'rain' ? stream(u) : 0,
    flow: action === 'field' ? stream(u) : 0,
    spill: spill ? stream(from.level === capacity ? u : (u - 0.45) * 1.82) : 0,
    plant: action === 'plant' ? stream(u) : 0,
  };
}
