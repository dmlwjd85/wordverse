// Positions come from the same dictionary as the network, computed by Vite.
declare const __SKY_LAYOUT__: {
  letters: string[];
  links: [number, number][];
  cloud: [number, number, number][];
};
const { letters, links, cloud } = __SKY_LAYOUT__;
/** 별지도와 도트 우주가 함께 쓰는 글자의 자리와 길. */
export const starMap = { letters, links, positions: cloud };
