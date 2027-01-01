// 지금 고른 아이의 우주 놀이 기록을 통합 계정과 잇는 자리. 계정 화면이 넣어 주고 우주가 꺼내 쓴다.
export type SpaceCloud = {
  readonly name?: string;
  rides?: () => Promise<import('./voyage/rideTicket').RideDesk>;
  exchange?: (expected: number) => Promise<{ count: number; added: boolean; balance: number }>;
  challenge?: import('./voyage/challenge').Challenge;
  id: string; // 부모 계정과 아이를 함께 가리키는 이름
  /** 저장된 기록을 받아 합친 기록을 돌려주면 한 번에 바꾼다. 바뀐 것이 없으면 undefined. */
  sync(merge: (stored: unknown, gold?: unknown) => string | undefined): Promise<void>;
};
let current: SpaceCloud | undefined;
let changed: (() => void) | undefined;
export function setSpaceCloud(next?: SpaceCloud) {
  const same = current?.id === next?.id;
  current = next;
  if (!same) changed?.();
}
export const spaceCloud = () => current;
export const onSpaceReader = (listener: () => void) => (changed = listener);
