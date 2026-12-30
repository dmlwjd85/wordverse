import { make } from './ui';
import { dateLabel, percent } from './retention';
import { changes, findings, reviewEnd, reviewStart, type Period, type Review } from './learningReview';

const short = (n:number) => dateLabel(n).slice(5).replace('-','/');
const pp = (delta:number) => {
  const value = Math.round(delta*1000)/10;
  if (!value && delta) return delta>0 ? '0.1%p 미만 상승' : '0.1%p 미만 하락';
  return (value>0?'+':'') + value + '%p';
};
const rate = (n:number,d:number) => d ? percent(n,d)+' ('+n+'/'+d+')' : '대상 없음';

export function reviewPanel(parent:HTMLElement, data:Review) {
  const {cutoff,weeks,halves,pair,warm} = data;
  const root = make(parent,'section','review-panel');
  const result = findings(data);
  const complete = cutoff === reviewEnd;
  const label = (cutoff === reviewStart ? '집계 시작 전' : (complete?'4주 결과':'중간 집계') + ' · '+short(reviewStart)+' – '+short(cutoff-1));
  const lead = make(root,'article','return-row');
  make(lead,'small','',label);
  make(lead,'h3','',result.title);
  const delta = changes(halves[0],halves[1]);
  if (delta) make(lead,'p','','재방문 '+pp(delta.next)+' · 무단서 첫 정답 '+pp(delta.independent));
  make(lead,'p','',result.why);
  function group(target:HTMLElement, title:string, g:Period) {
    if (g.until <= g.from) return;
    const box = make(target,'article','return-row');
    make(box,'strong','',title+' · '+short(g.from)+' – '+short(g.until-1));
    function row(label:string,value:string) {
      const line = make(box,'div','return-title');
      make(line,'span','',label);
      make(line,'b','',value);
    }
    row('다음 날 재방문',rate(g.returned,g.eligible));
    row('무단서 첫 정답',rate(g.solo,g.attempts));
    make(box,'p','','답 확인 '+g.active+'명 · 재방문 관찰 '+g.readers+'명 · 추리 응답 '+g.respondents+'명');
    const more = make(box,'details');
    make(more,'summary','','단서 사용과 첫 학습 후 복귀');
    make(more,'p','','단서 사용 '+rate(g.helped,g.attempts)+' · 그중 정답 '+g.helpRight+'개');
    make(more,'p','','이미 아는 말 '+g.known+'개 · 건너뜀 '+g.skipped+'개 · 미응답 '+g.unanswered+'개');
    for (const [offset, d] of [[1,g.d1],[7,g.d7]] as const)
      make(more,'p','','첫 답 확인 '+offset+'일 뒤 '+rate(d.returned,d.eligible)+' · 대기 '+d.waiting+'명');
  }
  halves.forEach((g,i)=>group(root,i?'뒤 2주':'앞 2주',g));
  function same(target:HTMLElement, p:Review['pair']) {
    make(target,'strong','','같은 아이끼리 비교 · '+p.n+'명');
    if (p.n) {
      make(target,'p','','두 비율이 모두 오른 아이 '+p.both+'명');
      make(target,'p','','아이별 평균 변화는 재방문 '+pp(p.next/p.n)+', 무단서 첫 정답 '+pp(p.independent/p.n)+'예요.');
    } else make(target,'p','','양쪽 모두 재방문 기회와 추리 응답이 있는 아이가 없어요.');
  }
  if (complete) same(make(root,'article','return-row'),pair);
  const tip = make(root,'article','review-tip');
  make(tip,'strong','','다음에 해 볼 일');
  make(tip,'p','',result.next);
  if (cutoff > reviewStart) {
    const weekly = make(root,'details');
    make(weekly,'summary','','주별 변화와 2주 차 · 4주 차 비교');
    weeks.forEach((g,i)=>group(weekly,(i+1)+'주 차',g));
    if (complete) {
      const box = make(weekly,'article','return-row');
      make(box,'p','','뜻 탐정 첫 주는 7일 전 기록이 부족할 수 있어 2주 차와 4주 차도 비교했어요.');
      const later = changes(weeks[1],weeks[3]);
      if (later) make(box,'p','','재방문 '+pp(later.next)+' · 무단서 첫 정답 '+pp(later.independent));
      same(box,warm);
    }
  }
  make(root,'p','','재방문은 기간 안에서 다음 날까지 관찰한 기본편 답 확인일 중 이튿날에도 답을 확인한 비율이에요. 각 구간의 마지막 날은 시작일에서 빼므로 주별 합과 2주 합은 달라요.');
  make(root,'p','','무단서 첫 정답률은 뜻 탐정에서 단서 사용을 포함해 제출한 첫 답 중 단서 없이 맞힌 비율이에요. 같은 아이 비교에서는 아이마다 같은 비중을 둬요.');
  make(root,'p','','첫 답 확인 후 복귀는 해당 기간에 처음 기록된 아이 중 관찰 종료일까지 목표 날짜가 지난 아이만 세요. 참여자와 문제 난이도가 달라져도 비율은 바뀔 수 있어요.');
}
