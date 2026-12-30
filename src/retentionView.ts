import { btn, make } from './ui';
import { cohort, dateLabel, percent, type Retention } from './retention';
import { replyGroups } from './replyStats';
import './retention.css';
import { transferReport } from './transferReport';

import { reviewPanel } from './learningReviewView';

export function showRetention(parent: HTMLElement, stats: Retention, reviewLink = false) {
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
  make(foot, 'p', '', '로그인한 아이 프로필 기준이에요. 체험과 미리보기는 제외해요.');
  let mode: 'app' | 'study' | 'friends' | 'replies' | 'flow' | 'answers' | 'transfer' | 'review' = reviewLink ? 'review' : 'study';
  const flow = btn(tabs, '', '중단·복귀', () => choose('flow'), '중단·복귀');
  const answers = btn(tabs, '', '답 확인 재방문', () => choose('answers'), '답 확인 재방문');
  const study = btn(tabs, '', '학습 재방문', () => choose('study'), '학습 재방문');
  const app = btn(tabs, '', '앱 재방문', () => choose('app'), '앱 재방문');
  const friends = btn(tabs, '', '친구 인사 후 학습', () => choose('friends'), '인사 → 학습');
  const replies = btn(tabs, '', '답장 여부별 다음 날 재방문 비교', () => choose('replies'), '답장 비교');
  const transfer = btn(tabs,'transfer-tab','일주일 뒤 추리',()=>choose('transfer'),'일주일 뒤 추리');
  const review = btn(tabs,'review-tab','4주 분석',()=>choose('review'),'4주 분석');
  function choose(kind: typeof mode) {
    mode = kind;
    transfer.setAttribute('aria-pressed',String(kind==='transfer'));
    review.setAttribute('aria-pressed',String(kind==='review'));
    filters.hidden=kind==='transfer' || kind==='review';
    flow.setAttribute('aria-pressed', String(mode === 'flow'));
    answers.setAttribute('aria-pressed', String(mode === 'answers'));
    study.setAttribute('aria-pressed', String(mode === 'study'));
    app.setAttribute('aria-pressed', String(mode === 'app'));
    const taps = mode === 'friends';
    friends.setAttribute('aria-pressed', String(taps));
    replies.setAttribute('aria-pressed', String(mode === 'replies'));
    if (mode==='review') {
      range.textContent='2026.12.31 – 2027.01.27 · 한국 시간';
      copy.textContent='아이가 이튿날 다시 왔을까? 첫 답을 스스로 맞히는 비율도 높아졌을까?';
      detail.textContent='조회한 마스터 본인 계정은 제외해요. 기록을 초기화하거나 늦게 동기화하면 결과가 달라질 수 있어요.';
      draw();
      return;
    }
    if (mode==='transfer') {
      range.textContent=dateLabel(stats.today)+' 기준 · 한국 시간';
      copy.textContent='7일 전 배운 뜻으로 새 낱말을 추리해요. 첫 답을 확인한 모든 문제 중, 단서를 열지 않고 맞힌 비율이에요.';
      detail.textContent='하루 한 문제만 세요. 단서를 열고 푼 문제도 분모에 들어가요. 이미 아는 말, 건너뜀, 미응답, 관리자 본인 계정은 제외해요.';
      draw();
      return;
    }
    if (mode === 'flow') {
      range.textContent='조회 시점 · 기기 시각 기준 · 한국 시간';
      copy.textContent='기본편에서 마지막으로 한 행동을 모았어요. 30분간 기록이 없으면 잠시 멈춘 것으로 봐요. 실제 종료 시각이나 그 이유는 알 수 없어요.';
      detail.textContent='기록 기능을 적용한 뒤의 최근 366일, 최대 2,400건을 아이별로 집계해요. 관리자 본인 계정은 제외해요. 복습과 회차 완료도 따로 표시해요.';
      filter.setAttribute('aria-label','마지막 활동 후 지난 시간');
      filter.replaceChildren(...['30분 이상','3일 이상','7일 이상','14일 이상'].map((s,i)=>new Option(s,String(i))));
      draw();
      return;
    }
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
      : mode === 'answers'
      ? '기록을 시작한 뒤 기본편에서 처음 답을 확인한 날이 기준이에요. 정답과 오답, 복습을 포함해요. 문제만 본 날과 관리자 본인 계정은 제외해요.'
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
    if(mode==='review'){
      result.replaceChildren();
      reviewPanel(result,stats.review);
      return;
    }
    if(mode==='transfer'){
      result.replaceChildren();
      transferReport(result,stats.transfer);
      return;
    }
    if (mode === 'flow') {
      result.replaceChildren();
      const f=stats.flow, i=Number(filter.value);
      const stops=[...f.stops].map(([key,row])=>({key,count:row.counts[i]})).filter(r=>r.count)
        .sort((a,b)=>b.count-a.count || a.key.localeCompare(b.key,'ko',{numeric:true}));
      const n=stops.reduce((sum,r)=>sum+r.count,0);
      total.textContent='기록 '+f.profiles+'명 중 '+n+'명';
      function card(label:string,metric:string) {
        const row=make(result,'div','return-row');
        const head=make(row,'div','return-title');
        make(head,'strong','',label);
        make(head,'b','',metric);
        return row;
      }
      function line(row:HTMLElement,label:string,value:string) {
        const item=make(row,'div','return-detail flow-line');
        make(item,'span','',label);
        make(item,'strong','',value);
      }
      const row=card('마지막 학습 지점',n+'명');
      if(!n) make(row,'p','return-detail','이 시간 조건에 해당하는 기록이 없어요.');
      const more=make(row,'details');
      if(stops.length>6) make(more,'summary','return-copy','나머지 '+(stops.length-6)+'곳 보기');
      stops.forEach(({key,count},index)=>line(index<6?row:more,key,count+'명'));
      if(stops.length>6) row.append(more);
      else more.remove();
      make(result,'div','return-detail','아래는 시간 필터와 관계없이 전체 기록을 봐요.');
      const back=card('최근 학습 복귀',f.returned+f.unanswered+'명');
      make(back,'p','return-detail','30분 이상 쉰 뒤 돌아온 가장 최근 한 번만 세요. 지난번 마지막 행동부터 다시 시작한 날과 첫 답을 확인한 날까지 각각 세요.');
      const origin=make(back,'select','flow-origin') as HTMLSelectElement;
      origin.setAttribute('aria-label','복귀 직전 학습 지점');
      origin.add(new Option('직전 지점 · 전체',''));
      for (const key of [...f.origins.keys()].sort((a,b)=>a.localeCompare(b,'ko',{numeric:true})))
        origin.add(new Option(key+' 이후',key));
      const timeline=make(back,'div');
      function renderTimeline() {
        const segment=f.origins.get(origin.value);
        const opens=segment?.opens??f.opened, confirmed=segment?.answers??f.bins;
        timeline.replaceChildren();
        ['기간','같은 날','다음 날','2~3일 뒤','4~7일 뒤','8일 이후'].forEach((s,j)=>{
          const item=make(timeline,'div','flow-bin');
          make(item,'span','',s);
          make(item,'span','',j?opens[j-1]+'명':'다시 시작');
          make(item,'strong','',j?confirmed[j-1]+'명':'첫 답 확인');
        });
        const sum=(a:number[])=>a.reduce((n,v)=>n+v,0);
        line(timeline,'돌아와서 답 확인 전',sum(opens)-sum(confirmed)+'명');
      }
      origin.onchange=renderTimeline;
      renderTimeline();
      const b=f.bridge;
      const bridge=card('21회 완료 → 22회',percent(b.returned,b.eligible));
      make(bridge,'p','return-detail','같은 날 바로 푼 아이를 따로 세고, 나머지 중 다음 날부터 7일 안에 22회 답을 확인한 비율이에요.');
      line(bridge,'같은 날 이어 풀기',b.sameDay+'명');
      line(bridge,'7일 이내 답 확인',b.returned+' / '+b.eligible+'명');
      line(bridge,'7일 관찰 중',b.pending+'명');
      return;
    }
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
