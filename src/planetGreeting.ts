import { friends, picked, planets, unlocked, type PlanetBook } from './planetStory';
import { koreaDay } from './studyVisits';

// Keep the gloss in the word marker, including when two options sound identical.
const lines: Record<number, string[]> = {
  1: [
    '우리 [수중/물]에서 처음 만난 날 기억나? 오늘은 물줄기를 더 높이 뿜어 볼게!',
    '[수중/물]에서 네가 날 골라 줬잖아. 오늘은 여덟 팔로 널 꼭 안아 줄래!',
    '우리 [수중/물]에서 처음 만났지? 네가 또 올까 봐 지느러미를 쫙 펴고 기다렸어!',
  ],
  2: ['네가 고른 [수중/물]에서 보글보글, 방울을 몇 개나 만들었게?',
      '네가 날 [공중/하늘]에 띄워 줬잖아. 구름이 이렇게 가까운 줄 몰랐어!'],
  3: ['네가 [상류/위]에 띄운 종이배, 산에서 출발했지? 지금쯤 어디 있을까?',
      '네가 [하류/아래]에 띄운 종이배 옆에서 벌써 바다 냄새가 나!'],
  4: ['네가 [온수/따뜻함]를 골라 준 덕분에 따끈한 샘에서 몸을 녹였어!',
      '네가 만든 [고산/높다] 꼭대기 기억나? 하얀 눈에 우리 발자국을 남겨 볼까?'],
  5: ['네가 띄운 [수상/물] 무대가 찰랑찰랑해. 나도 올라가 봐도 돼?',
      '네가 콩별이의 [수상/받다]을 축하해 줬잖아. 그 금메달이 아직도 반짝여!'],
  6: ['네가 심은 [가로수]를 따라가 봤어. 나무가 끝나는 곳엔 뭐가 있을까?',
      '네 [과수원]에 황금 열매가 주렁주렁 열렸어. 같이 세어 볼래?',
      '네가 만든 [수목원]에 숨을 만한 나무가 참 많아. 나 찾아볼래?'],
  7: ['네가 [해상/바다]에 건 별이 파도에 비쳤어. 별이 두 개가 됐지 뭐야!',
      '네가 [고공/높다]에 걸어 준 별, 멀리서도 딱 알아봤어!',
      '네가 [산중/산]에 걸어 준 별 덕분에 어두운 산길도 환해!'],
  30: ['우리 우주선이 [이륙/떠나다]할 때 봤어? 하늘역이 점처럼 작아졌어!',
       '우리 호수로 [귀환/돌아가다]하니까 첫날 만난 네가 생각났어. 그땐 이렇게 커질 줄 몰랐지?'],
  37: ['네가 둘러 준 빨간 목도리 덕분에 내 [체온/몸]이 올랐어. 아직도 포근해!',
       '네가 목도리에 달아 준 [보석/보물] 단추가 반짝여. 톡 건드려 볼래?'],
  98: ['네가 말풍선에 담아 준 [사과/사과하다], 토끼도 “미안해”라는 말을 들었을까?',
       '네가 말풍선에 넣은 동그란 [사과/모래] 기억나? 토끼가 먹고 싶다는 뜻이었을까?'],
  100: ['토끼 귀가 쫑긋하다 축 처지는 [동작/움직임]을 네가 알아봤지. 우리 무슨 말을 건네 볼까?',
        '넌 토끼의 [감정/느끼다]을 먼저 살펴 줬지. 내 마음도 그렇게 알아봐 줘서 고마워.'],
  115: ['네가 고른 [사과/모래], 한입 베어 물 때 아삭! 하던 소리 기억나?',
        '네가 고른 [사과/사과하다] 기억나? 미안하다는 말 한마디에 마음이 사르르 풀렸어.'],
  182: ['네가 찾아 준 [수도/물]를 따라가니까 부엌에서 물방울이 톡 떨어졌어!',
        '네가 고른 [수도/머리]는 나라의 중심 도시였지? 물방울이 서울까지 가면 어쩌지?'],
  200: ['구름 속에서 들린 [음성/소리], 나도 기억해. 응, 우리 아직 같이 가고 있어!',
        '네 손등에 앉았던 물 한 방울, 내 [기억/적다] 속에서도 반짝여.'],
  300: ['네가 찾아낸 [운석/떨어지다]을 들여다보다가 밤을 샜어. 저 점들을 이으면 뭐가 될까?',
        '네가 짚어 준 [광물/쇳돌] 알갱이들이 반짝여. 돌 속에 밤하늘이 들어 있나 봐.'],
  365: ['우리 이야기의 첫 [독자/읽다]는 누구일까? 난 네 옆에서 한 번 더 읽고 싶어.',
        '네가 [작문/짓다]을 골라 줘서 다음 장을 비워 뒀어. 우리 이야기, 어떤 말로 시작할까?'],
};

export function greeting(book: PlanetBook, now = Date.now()) {
  let index = -1, latest = 0;
  for (const [key, edit] of Object.entries(book.planetV1 ?? {})) {
    const i = Number(key);
    if (String(i) !== key || !Number.isInteger(i) || !unlocked(book, i) ||
        !edit || !Number.isInteger(edit.pick) || !planets[i].choices[edit.pick] ||
        !Number.isSafeInteger(edit.at) || edit.at <= latest || edit.at > now) continue;
    index = i;
    latest = edit.at;
  }
  if (index < 0) return;
  const pick = picked(book, index)!;
  const [ref, , caption] = planets[index].choices[pick];
  const age = koreaDay(now) - koreaDay(latest);
  const days = ['오늘', '어제', '그제'];
  const who = unlocked(book, 0) ? picked(book, 0) : undefined;
  const message = lines[index + 1]?.[pick] ?? [
    `우리 ${ref} 골랐던 날 기억나? `,
    `네가 골라 준 말, ${ref}! `,
    `${ref}, 우리 같이 꾸민 거 생각나? `,
  ][age === 0 ? 1 : (index + age) % 3] + caption;
  return { index, who, speaker: friends[who ?? -1] ?? '호수 친구',
    when: days[age] ?? '지난번', message };
}
