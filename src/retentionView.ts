import { btn, make } from './ui';
import { cohort, dateLabel, percent, type Retention } from './retention';
import { replyGroups } from './replyStats';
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
  const range = make(foot, 'strong');
  const detail = make(foot, 'p');
  make(foot, 'p', '', '로그인 후 선택한 아이별로 하루 한 번만 세요. 체험과 미리보기는 제외해요.');
  let mode: 'app' | 'study' | 'friends' | 'replies' = 'study';
  const study = btn(tabs, '', '학습 재방문', () => choose('study'), '학습 재방문');
  const app = btn(tabs, '', '앱 재방문', () => choose('app'), '앱 재방문');
  const friends = btn(tabs, '', '친구 인사 후 학습', () => choose('friends'), '인사 → 학습');
  const replies = btn(tabs, '', '답장 여부별 다음 날 재방문 비교', () => choose('replies'), '답장 비교');
  function choose(kind: typeof mode) {
    mode = kind;
    study.setAttribute('aria-pressed', String(mode === 'study'));
    app.setAttribute('aria-pressed', String(mode === 'app'));
    const taps = mode === 'friends';
    friends.setAttribute('aria-pressed', String(taps));
    replies.setAttribute('aria-pressed', String(mode === 'replies'));
    if (mode === 'replies') {
      range.textContent = dateLabel(stats.today - 1) + '까지 · 한국 시간';
      copy.textContent = '처음 답장 선택지를 본 날, 답장을 보낸 아이와 보내지 않은 아이가 다음 날 얼마나 돌아왔는지 비교해요.';
      detail.textContent = '아이마다 처음 한 번만 비교해요. 다음 날이 끝나기 전에는 대기 인원으로 표시해요. 두 그룹의 차이만으로 답장의 효과를 단정할 수는 없어요.';
      filter.setAttribute('aria-label','처음 답장 선택지를 본 달');
      filter.replaceChildren(new Option('처음 본 달 · 전체',''));
      for (const month of [...stats.replies.keys()].filter(Boolean).sort().reverse())
        filter.add(new Option(month+' 첫 노출',month));
      draw();
      return;
    }
    range.textContent = (taps ? dateLabel(stats.today-365) + ' ~ ' : '') + dateLabel(stats.today - 1) + '까지 · 한국 시간';
    detail.textContent = taps
      ? '인사를 누른 뒤 같은 날 문제 화면을 열면 학습으로 세요. 먼저 공부하고 인사만 누른 날은 인사 횟수에만 들어가요. 같은 아이가 이틀 누르면 두 번으로 세요.'
      : '첫 기록일을 0일로 세고, 정확히 다음 날과 7일·30일·100일 뒤에 돌아온 아이를 집계해요. 해당 날짜가 끝난 아이만 대상이에요.';
    copy.textContent = taps
      ? '친구의 인사를 누른 날 중, 그 뒤에 학습까지 이어진 날의 비율이에요. 이 기능을 적용한 날부터 기록해요.'
      : mode === 'study'
      ? '처음 수업을 연 기록을 기준으로, 다시 문제 화면을 연 아이예요. 기록이 없던 기간은 알 수 없어요.'
      : '이 기능이 적용된 뒤 처음 워드버스를 연 날을 기준으로 해요. 행성만 보러 온 날도 포함해요.';
    filter.setAttribute('aria-label', taps ? '인사를 누른 달' : '첫 기록이 있는 달');
    filter.replaceChildren(new Option(taps ? '인사 · 최근 365일' : '첫 기록 · 전체', ''));
    for (const month of [...stats[mode].keys()].filter(Boolean).sort().reverse())
      filter.add(new Option(month + (taps ? ' 인사' : ' 시작'), month));
    draw();
  }
  function conversion(label: string, { tapped, learned }: Retention['ongoing']) {
    const row = make(result, 'div', 'return-row friend-result');
    const title = make(row, 'div', 'return-title');
    make(title, 'strong', '', label);
    make(title, 'b', '', percent(learned, tapped));
    const track = make(row, 'div', 'return-track');
    make(track, 'div').style.width = (tapped ? 100 * learned / tapped : 0) + '%';
    make(row, 'div', 'return-detail', tapped
      ? '인사 ' + tapped + '회 중 학습 ' + learned + '회'
      : '아직 인사를 누른 기록이 없어요.');
  }
  function draw() {
    if (mode === 'replies') {
      const { yes, no } = stats.replies.get(filter.value) ?? replyGroups();
      total.textContent = '대상 ' + (yes.eligible + no.eligible) + '명';
      result.replaceChildren();
      for (const [label,group] of [['답장 보냄',yes],['답장 안 보냄',no]] as const) {
        const row = make(result,'div','return-row reply-result');
        const title = make(row,'div','return-title');
        make(title,'strong','',label);
        make(title,'small','',group.eligible+'명 대상 · '+group.pending+'명 대기');
        for (const [kind,count] of [['앱 재방문',group.app],['학습 재방문',group.study]] as const) {
          const line = make(row,'div','reply-metric');
          make(line,'span','',kind);
          make(line,'span','',group.eligible ? count+' / '+group.eligible+'명' : '집계 전');
          make(line,'b','',percent(count,group.eligible));
          const track=make(row,'div','return-track');
          make(track,'div').style.width=(group.eligible ? 100*count/group.eligible : 0)+'%';
        }
      }
      const diff = make(result,'p','return-copy reply-difference');
      if (!yes.eligible || !no.eligible) {
        diff.textContent = '두 그룹 모두 집계 대상이 생기면 재방문율 차이가 표시돼요.';
      } else {
        const gap = (field:'app'|'study') => {
          const d = Math.round(1000*(yes[field]/yes.eligible-no[field]/no.eligible))/10;
          return (d > 0 ? '+' : '')+d+'%p';
        };
        make(diff,'strong','','답장 보냄 − 안 보냄');
        make(diff,'span','','앱 '+gap('app')+' · 학습 '+gap('study'));
      }
      return;
    }
    if (mode === 'friends') {
      total.textContent = '학습 전환율';
      result.replaceChildren();
      conversion(filter.value || '어제까지', stats.friends.get(filter.value) ?? { tapped: 0, learned: 0 });
      if (!filter.value) conversion('오늘 · 진행 중', stats.ongoing);
      return;
    }
    const { count, rates } = stats[mode].get(filter.value) ?? cohort();
    total.textContent = '첫 기록 ' + count.toLocaleString('ko-KR') + '명';
    result.replaceChildren();
    for (const { offset, eligible, returned, next } of rates) {
      const row = make(result, 'div', 'return-row');
      const title = make(row, 'div', 'return-title');
      make(title, 'strong', '', offset === 1 ? '다음 날' : offset + '일 뒤');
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
