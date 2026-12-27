import { colors } from './lexicon';
import { sceneFile } from './picture';
import { places } from './places';
import { dictionaryEntries, publishedHun } from './malbitFeed';
import { btn, make, lesson, liveInk, tint } from './ui';
import './colorGuide.css';

export const colorNames = [
  '빨강',
  '주황',
  '노랑',
  '초록',
  '파랑',
  '남색',
  '보라',
  '분홍',
  '은빛',
  '금빛',
];
const groups = ['대표', '대표', '대표', '발견', '발견', '발견', '탐험', '탐험', '희귀', '금빛 별'];
// Pick one reading per tier from the active dictionary. Never copy a rank
// from an old lesson or save the tutorial examples as discoveries.
function tierPairs() {
  const entries = dictionaryEntries().filter(([key]) => key[0] === '수');
  return colors.map((_, index) => {
    const matches = entries.filter(([, e]) => e.grade === index + 1);
    const pair = matches.find(([key]) => key === '수樹') ?? matches[0];
    return pair;
  });
}
export function tierExamples() {
  return tierPairs().map(pair => {
    return pair ? (publishedHun('수', pair[0][1]) ?? pair[1].hun) : undefined;
  });
}
const tutorials = [
  {
    title: '같은 ‘수’인데 왜 색이 다를까?',
    example: '[수영/물]을 할 수 있어요.',
    info: '물에 풍덩! 두 팔로 물을 가르며 헤엄쳐요.',
    ask: '‘물’이라는 뜻이 있는 곳은?',
    options: ['[수영/물]', '할 수'],
    correct: 0,
    hint: '물에서 헤엄치는 모습을 떠올려 보세요.',
    answer: '[수영/물]에는 물 [수/물]가 있어요. ‘할 수’는 그대로 읽어요.',
  },
  {
    title: '같은 소리와 뜻은 같은 색이에요',
    example: '[수영/물]　[수학/셈]　[수중/물]',
    info: '물고기가 물속에서 헤엄쳐요.',
    ask: '[수영/물]과 같은 뜻의 ‘[수/물]’가 어디 있을까요?',
    options: ['[수학/셈]', '[수중/물]'],
    correct: 1,
    hint: '물속에 있는 물고기를 떠올려 보세요.',
    answer: '[수영/물]과 [수중/물]에는 물 [수/물], [수학/셈]에는 셈 [수/셈]가 있어요.',
  },
  {
    title: '문장을 읽으면 뜻이 보여요',
    example: '[수상/물] 스키 대회에서 [수상/받다]했어요.',
    info: '물 위를 씽씽 달렸어요. 대회가 끝나자 상을 받았어요.',
    ask: '상을 받았다는 뜻은 어느 쪽일까요?',
    options: ['앞의 [수상/물]', '뒤의 [수상/받다]'],
    correct: 1,
    hint: '스키를 타고 나서 상을 받았어요.',
    answer: '앞의 [수상/물]은 물 위, 뒤의 [수상/받다]은 상을 받는 일이에요.',
  },
];

export function openColorGuide(root: HTMLElement) {
  if (root.querySelector('.color-guide[open]')) return;
  const dialog = make(root, 'dialog', 'family color-guide') as HTMLDialogElement;
  dialog.setAttribute('aria-label', '비춤 색 안내');
  dialog.addEventListener('keydown', (e) => e.stopPropagation());
  dialog.onclose = () => dialog.remove();
  function heading(label: string, title: string) {
    dialog.replaceChildren();
    btn(dialog, 'only close-family', '색 안내 닫기', () => dialog.close(), '×');
    make(dialog, 'div', 'family-kicker', label);
    const h = make(dialog, 'h2', '', title);
    h.tabIndex = -1;
    dialog.scrollTop = 0;
    h.focus({ preventScroll: true });
  }
  function guide(resumeAt?: number) {
    heading('비춤 어휘 사용법', '두 장면에서 ‘수’를 찾아봐요');
    make(dialog, 'p', '', '솔방울은 하나, 둘, 셋! 물속으로 풍덩!');
    const samples = make(dialog, 'div', 'guide-examples');
    for (const [view, reading, words] of [
      ['count', '셈 [수/셈]', '[개수/낱개]　[수학/셈]'],
      ['swimmer', '물 [수/물]', '[수영/물]　[수중/물]'],
    ]) {
      const sample = make(samples, 'div');
      const picture = make(sample, 'img') as HTMLImageElement;
      picture.alt = places[view].description;
      picture.src = import.meta.env.BASE_URL + sceneFile(places[view].frame!);
      lesson(make(sample, 'strong'), reading);
      lesson(make(sample, 'span'), words);
    }
    make(dialog, 'h3', '', '열 가지 색상표');
    make(
      dialog,
      'p',
      '',
      '‘수’는 ‘수’끼리, ‘상’은 ‘상’끼리 자주 쓰는 뜻부터 순서를 매겨요. 1단계가 가장 자주 쓰는 뜻이에요.',
    );
    const list = make(dialog, 'ol', 'tier-list');
    list.setAttribute('aria-label', '단계별 색과 ‘수’의 예시');
    liveInk(list, () => {
      list.replaceChildren();
      const examples = tierExamples();
      const pairs = tierPairs();
      colorNames.forEach((name, i) => {
        const row = make(list, 'li');
        row.style.setProperty('--tier', colors[i]);
        make(row, 'b', '', String(i + 1));
        make(row, 'strong', '', name);
        make(row, 'small', '', groups[i]);
        const reading = make(row, 'span');
        if (examples[i]) {
          reading.append(examples[i] + ' ');
          tint(make(reading, 'b', '', '수'), i, pairs[i]?.[0]);
        }
      });
    });
    make(
      dialog,
      'p',
      '',
      '9번은 은빛 ✦예요. 열 번째부터는 모두 금빛이에요. 같은 소리 안에서 10번은 ★, 11번은 ★★, 12번부터는 ★★★로 보여요. 색은 단어의 난이도나 내 점수와 관계없어요.',
    );
    lesson(
      make(dialog, 'p'),
      '[수영/물]을 할 수 있어요. → ‘할 수’처럼 한자어가 아닌 부분은 기본 글자색으로 읽어요.',
    );
    const actions = make(dialog, 'div', 'guide-actions');
    const practiceLabel = resumeAt == null ? '연습해 보기' : '연습 이어 하기';
    btn(actions, 'guide-neutral', practiceLabel, () => practice(resumeAt ?? 0), practiceLabel);
    btn(actions, 'guide-next', '닫고 돌아가기', () => dialog.close(), '돌아가기');
  }
  function practice(i: number) {
    const page = tutorials[i];
    heading('처음 만나는 비춤 어휘　' + (i + 1) + ' / 3', page.title);
    lesson(make(dialog, 'p', 'guide-example'), page.example);
    make(dialog, 'p', '', page.info);
    lesson(make(dialog, 'h3'), page.ask);
    const choices = make(dialog, 'div', 'guide-actions');
    const result = make(dialog, 'p', 'guide-result');
    result.setAttribute('role', 'status');
    const next = btn(
      dialog,
      'guide-next',
      i === 2 ? '탐험으로 돌아가기' : '다음 연습',
      () => (i === 2 ? dialog.close() : practice(i + 1)),
      i === 2 ? '탐험으로 돌아가기' : '다음 연습',
    );
    next.hidden = true;
    page.options.forEach((text, j) => {
      const option = btn(
        choices,
        'guide-option',
        text.replace(/\[([^/]+)\/[^\]]+\]/g, '$1'),
        () => {
          lesson(result, j === page.correct ? page.answer : page.hint);
          if (j !== page.correct) return;
          option.classList.add('matched');
          for (const b of choices.querySelectorAll('button')) b.disabled = true;
          next.hidden = false;
          next.focus();
        },
      );
      lesson(make(option, 'span'), text);
    });
    const links = make(dialog, 'div', 'guide-actions');
    btn(links, 'guide-link', '열 가지 색상표 보기', () => guide(i), '색상표 보기');
    btn(links, 'guide-link', '연습 건너뛰기', () => dialog.close(), '건너뛰기');
  }
  dialog.showModal();
  guide();
}
export function setupColorGuide(root: HTMLElement) {
  const tools = root.querySelector<HTMLElement>('.tools')!;
  const help = btn(tools, 'color-help', '색 안내 · 열 가지 색상표와 연습', () =>
    openColorGuide(root),
  );
  help.setAttribute('aria-haspopup', 'dialog');
  help.title = '색 안내 · 열 가지 색상표와 연습';
  const mark = make(help, 'span', 'guide-dots');
  mark.setAttribute('aria-hidden', 'true');
  for (const i of [0, 2, 3, 4, 6]) make(mark, 'i').style.backgroundColor = colors[i];
  make(help, 'span', '', '색 안내');
  tools.prepend(help);
}
