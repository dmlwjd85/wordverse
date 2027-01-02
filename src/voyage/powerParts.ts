import { publishedHun } from '../malbitFeed';
import { plans, labKeys, train, type Plan } from './plans';
import { trainCargo, parts, type AssemblyPart } from './trainParts';

const piece = (pair: string, gloss: string, word: string, name: string, note: string, x: number, y: number): AssemblyPart => ({
  pair,
  get gloss() {
    return publishedHun(pair[0], pair[1]) || gloss;
  },
  word,
  name,
  note,
  pin: [x, y],
});

// One socket per exact reading and root, even when several words share it.
export const damParts = [
  piece('하下', '아래', '하류/아래', '낮은 물길', '수차를 돌린 물은 댐 아래쪽 강으로 흘러가.', 286, 175),
  piece('수水', '물', '수력/물', '저수지', '높은 곳에 물을 모아 두면 아래로 흐를 때 일을 할 수 있어.', 54, 91),
  piece('문門', '문', '수문/물', '물길 조절 장치', '물길을 여닫는 문이야. 얼마나 열지에 따라 물의 양이 달라져.', 112, 83),
  piece('류流', '흐를', '하류/아래', '물 내려가는 관', '물은 이 관을 따라 높은 곳에서 낮은 곳으로 흘러.', 143, 105),
  piece('차車', '수레', '수차/물', '수차', '흐르는 물이 날개를 밀면 바퀴가 빙글빙글 돌아.', 163, 141),
  piece('력力', '힘', '수력/물', '회전축', '수차가 돌리는 힘을 옆에 있는 발전기까지 전해 줘.', 194, 140),
  piece('기機', '틀', '발전기/내다', '발전기 몸체', '회전축과 발전기를 단단히 붙잡아 흔들리지 않게 해.', 237, 119),
  piece('발發', '낼', '발전/내다', '자석과 코일', '코일 안에서 자석이 돌면 전기가 생겨. 이게 발전이야.', 231, 138),
  piece('전電', '전기', '전력/전기', '배전반', '발전기에서 나온 전기를 여러 곳으로 나누어 보내.', 265, 146),
  piece('송送', '보낼', '송전/보내다', '송전탑', '긴 전선이 땅에 닿지 않게 높이 받쳐 줘.', 299, 79),
  piece('선線', '줄', '전선/전기', '송전선', '발전소에서 놀이공원까지 전기가 흐를 길이 이어져.', 266, 63),
];
export const parkParts = [
  piece('풍風', '바람', '풍력/바람', '풍력 발전탑', '바람이 잘 닿는 높은 곳에 날개를 달 기둥을 세웠어.', 51, 91),
  piece('차車', '수레', '풍차/바람', '풍차 날개', '바람이 비스듬한 날개를 밀어 돌려. 예비 전원을 만들 거야.', 51, 61),
  piece('발發', '낼', '발전/내다', '보조 발전기', '풍차가 발전기를 돌려서 만든 전기는 모아 둘 수 있어.', 51, 117),
  piece('지池', '못', '전지/전기', '전지 묶음', '물이 모이는 연못처럼 전지에는 에너지를 담을 수 있어.', 50, 148),
  piece('축蓄', '모을', '축전지/모으다', '충전 장치', '축전지는 충전해 두었다가 바람이 멎어도 쓸 수 있어.', 85, 152),
  piece('전電', '전기', '전력/전기', '전원선', '댐과 관람차를 잇는 전기가 다니는 길이야.', 125, 173),
  piece('류流', '흐를', '전류/전기', '전류계', '전기가 얼마나 흐르는지 바늘로 보여 줘.', 118, 148),
  piece('력力', '힘', '풍력/바람', '받침대', '큰 바퀴가 바람의 힘을 받아도 쓰러지지 않게 받쳐.', 174, 142),
  piece('기機', '틀', '전동기/전기', '전동기', '발전기와 반대로 전기를 받아 축을 돌리는 기계야.', 264, 148),
  piece('동動', '움직일', '전동기/전기', '감속 기어', '작은 톱니가 큰 톱니를 밀어 큰 바퀴를 천천히 돌려.', 240, 138),
  piece('회回', '돌', '회전/돌다', '바퀴 테', '동그란 테를 중심에 연결해. 한 바퀴 돌면 제자리로 와.', 264, 56),
  piece('전轉', '구를', '회전/돌다', '회전축', '이 전은 전기가 아니라 빙글빙글 도는 움직임을 뜻해.', 213, 90),
  piece('관觀', '볼', '관람차/보다', '전망대', '멀리까지 볼 수 있게 전망대에 망원경을 달았어.', 307, 111),
  piece('람覽', '볼', '관람차/보다', '전망 객실', '객실을 위에서 매달면 바퀴가 돌아도 바닥이 아래를 향해.', 213, 42),
  piece('야夜', '밤', '야간/밤', '밤하늘', '해가 지고 어두워지면 작은 불빛도 멀리서 잘 보여.', 107, 52),
  piece('간間', '사이', '야간/밤', '시계탑', '밤에 관람차를 탈 수 있는 시간을 알려 줘.', 312, 75),
  piece('등燈', '등', '점등/켜다', '색전구', '객실과 길을 따라 작은 등을 달았어. 불을 켜면 길이 보여.', 172, 64),
  piece('점點', '켤', '점등/켜다', '점등 스위치', '스위치로 전기가 흐를 길을 이으면 전구에 불이 켜져.', 145, 148),
];
export type BayVisit = { plan: Plan; focus?: readonly string[] };
export const projects = ['train', 'dam', 'park'].map((id) => plans.find((p) => p.id === id)!);
export const isPower = (p: Plan) => p.id === 'dam' || p.id === 'park';
export const piecesFor = (plan: Plan): readonly AssemblyPart[] =>
  plan === train ? parts : plan.id === 'dam' ? damParts : plan.id === 'park' ? parkParts : [];
export const labPieces = (plan: Plan, key: string) =>
  labKeys.includes(key)
    ? piecesFor(plan)
        .filter((p) => p.word === key)
        .map((p) => p.pair)
    : [];

// Experimental words only fill their own dedicated sockets. Shared everyday
// letters stay on the flight route. Existing completed cards stay complete.
export function assemblyCargo(plan: Plan, raw: unknown, bag: readonly string[], stage: number) {
  if (plan === train) return trainCargo(raw, bag, stage);
  const ids = new Set<string>(Array.isArray(raw) ? raw : []);
  const finished = bag.includes('card:' + plan.id);
  for (const p of piecesFor(plan)) {
    if (finished || (labKeys.includes(p.word) && bag.includes(p.word))) ids.add(plan.id + '.' + p.pair);
  }
  return [...ids];
}
