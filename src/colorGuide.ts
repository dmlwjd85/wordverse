import { colors, rankFor } from './lexicon';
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
export function tierExamples() {
  const entries = dictionaryEntries().filter(([key]) => key[0] === '수');
  return colors.map((_, index) => {
    const matches = entries.filter(([, e]) => e.grade === index + 1);
    const pair = matches.find(([key]) => key === '수樹') ?? matches[0];
    return pair ? (publishedHun('수', pair[0][1]) ?? pair[1].hun) : undefined;
  });
}
const tutorials = [
  {
    title: '같은 ‘수’인데 왜 색이 다를까?',
    example: '[수영/물]을 할 수 있어요.',
    info: '글자의 뜻을 색으로 알려 줘요. 수영의 ‘수’는 물을 뜻해요. ‘할 수’의 ‘수’는 한자어가 아니라서 기본 글자색이에요.',
    ask: '‘물’이라는 뜻이 있는 곳은?',
    options: ['[수영/물]', '할 수'],
    correct: 0,
    hint: '물에서 헤엄치는 모습을 떠올려 보세요.',
    answer: '맞아요! 수영의 ‘수’는 물을 뜻해요.',
  },
  {
    title: '같은 소리와 뜻은 같은 색이에요',
    example: '[수영/물]　[수학/셈]　[수중/물]',
    info: '수영과 수중은 ‘물’이라는 뜻이라 첫 글자의 색이 같아요. 수학의 ‘수’는 수를 세는 ‘셈’의 뜻이라 색이 달라요.',
    ask: '수영과 첫 글자의 뜻이 같은 말은?',
    options: ['[수학/셈]', '[수중/물]'],
    correct: 1,
    hint: '물속에 있는 물고기를 떠올려 보세요.',
    answer: '맞아요! 수중은 물속이라는 뜻이에요.',
  },
  {
    title: '문장을 읽으면 뜻이 보여요',
    example: '[수상/물] 스키 대회에서 [수상/받다]했어요.',
    info: '앞의 수상은 ‘물 위’, 뒤의 수상은 ‘상을 받음’이에요. 한 글자씩 뜻에 맞는 색을 입혀요.',
    ask: '상을 받았다는 뜻은 어느 쪽일까요?',
    options: ['앞의 [수상/물]', '뒤의 [수상/받다]'],
    correct: 1,
    hint: '스키를 타는 곳과 대회의 결과를 구분해 보세요.',
    answer: '맞아요! 뒤의 수상은 상을 받았다는 뜻이에요.',
  },
];

export function openColorGuide(root: HTMLElement, intro = false) {
  if (root.querySelector('.color-guide[open]')) return;
  const dialog = make(root, 'dialog', 'family color-guide') as HTMLDialogElement;
  dialog.setAttribute('aria-label', '말빛 색 안내');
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
    heading('말빛 사용법', '글자마다 색이 다른 이유');
    make(
      dialog,
      'p',
      '',
      '한자어는 한 글자씩 뜻을 살펴봐요. 같은 소리에 같은 뜻이면 어떤 낱말에서도 같은 색이에요.',
    );
    const samples = make(dialog, 'div', 'guide-examples');
    for (const [word, root, meaning] of [
      ['수영/물', '水', '물에서 헤엄쳐요'],
      ['수학/셈', '數', '수를 세고 계산해요'],
    ]) {
      const sample = make(samples, 'div');
      lesson(make(sample, 'strong'), '[' + word + ']');
      const label = make(sample, 'span');
      liveInk(label, () => {
        const rank = rankFor('수', root);
        label.textContent =
          rank >= 0 ? '수 · ' + (rank + 1) + '단계 ' + colorNames[rank] : '수 · 기본색';
        tint(label, rank);
      });
      make(sample, 'small', '', meaning);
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
      colorNames.forEach((name, i) => {
        const row = make(list, 'li');
        row.style.setProperty('--tier', colors[i]);
        make(row, 'b', '', String(i + 1));
        make(row, 'strong', '', name);
        make(row, 'small', '', groups[i]);
        const reading = make(row, 'span');
        if (examples[i]) {
          reading.append(examples[i] + ' ');
          tint(make(reading, 'b', '', '수'), i);
        }
      });
    });
    make(
      dialog,
      'p',
      '',
      '열 번째부터는 모두 금빛이에요. 색이 같아도 뜻은 여러 가지일 수 있어요. 색은 단어의 난이도나 내 점수와 관계없어요.',
    );
    lesson(
      make(dialog, 'p'),
      '[수영/물]을 할 수 있어요. → ‘할 수’처럼 한자어가 아닌 부분은 기본 글자색으로 읽어요.',
    );
    const actions = make(dialog, 'div', 'guide-actions');
    const practiceLabel = resumeAt == null ? '연습 다시 하기' : '연습 이어 하기';
    btn(actions, 'guide-neutral', practiceLabel, () => practice(resumeAt ?? 0), practiceLabel);
    btn(actions, 'guide-next', '닫고 돌아가기', () => dialog.close(), '돌아가기');
  }
  function practice(i: number) {
    const page = tutorials[i];
    heading('처음 만나는 말빛　' + (i + 1) + ' / 3', page.title);
    lesson(make(dialog, 'p', 'guide-example'), page.example);
    make(dialog, 'p', '', page.info);
    if (i === 1)
      make(dialog, 'p', '', '‘수’의 뜻 중 가장 자주 쓰는 뜻은 빨강, 그다음은 주황으로 표시해요.');
    make(dialog, 'h3', '', page.ask);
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
          result.textContent = j === page.correct ? page.answer : page.hint;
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
  if (intro) practice(0);
  else guide();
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
