import { btn, make } from './ui';
import { cohort, dateLabel, percent, type Retention } from './retention';
import './retention.css';

export function showRetention(parent: HTMLElement, stats: Retention) {
  parent.replaceChildren();
  const tabs = make(parent, 'div', 'return-tabs');
  const copy = make(parent, 'p', 'return-copy');
  const filters = make(parent, 'div', 'return-filters');
  const filter = make(filters, 'select') as HTMLSelectElement;
  filter.setAttribute('aria-label', '첫 기록이 있는 달');
  const total = make(filters, 'span');
  const result = make(parent, 'div', 'return-results');
  result.setAttribute('aria-live', 'polite');
  const foot = make(parent, 'div', 'return-foot');
  make(foot, 'strong', '', dateLabel(stats.today - 1) + '까지 · 한국 시간');
  make(foot, 'p', '', '첫 기록일을 0일로 세고, 정확히 7일·30일·100일 뒤에 돌아온 아이를 집계해요. 해당 날짜가 끝난 아이만 대상이에요.');
  make(foot, 'p', '', '로그인 후 선택한 아이별로 하루 한 번만 세요. 체험과 미리보기는 제외해요.');
  let mode: 'app' | 'study' = 'study';
  const study = btn(tabs, '', '학습 재방문', () => choose('study'), '학습 재방문');
  const app = btn(tabs, '', '앱 재방문', () => choose('app'), '앱 재방문');
  function choose(kind: typeof mode) {
    mode = kind;
    study.setAttribute('aria-pressed', String(mode === 'study'));
    app.setAttribute('aria-pressed', String(mode === 'app'));
    copy.textContent = mode === 'study'
      ? '처음 수업을 연 기록을 기준으로, 다시 문제 화면을 연 아이예요. 기록이 없던 기간은 알 수 없어요.'
      : '이 기능이 적용된 뒤 처음 워드버스를 연 날을 기준으로 해요. 행성만 보러 온 날도 포함해요.';
    filter.replaceChildren(new Option('첫 기록 · 전체', ''));
    for (const month of [...stats[mode].keys()].filter(Boolean).sort().reverse())
      filter.add(new Option(month + ' 시작', month));
    draw();
  }
  function draw() {
    const { count, rates } = stats[mode].get(filter.value) ?? cohort();
    total.textContent = '첫 기록 ' + count.toLocaleString('ko-KR') + '명';
    result.replaceChildren();
    for (const { offset, eligible, returned, next } of rates) {
      const row = make(result, 'div', 'return-row');
      const title = make(row, 'div', 'return-title');
      make(title, 'strong', '', offset + '일 뒤');
      make(title, 'b', '', percent(returned, eligible));
      const track = make(row, 'div', 'return-track');
      make(track, 'div').style.width = (eligible ? 100 * returned / eligible : 0) + '%';
      const note = make(row, 'div', 'return-detail');
      if (eligible) {
        make(note, 'span', '', `${eligible}명 중 ${returned}명 재방문`);
        if (count > eligible) make(note, 'span', '', `${count - eligible}명 대기`);
      } else {
        make(note, 'span', '', next ? dateLabel(next) + '부터 집계 가능' : '첫 기록을 기다리고 있어요');
      }
    }
  }
  filter.onchange = draw;
  choose(mode);
}
