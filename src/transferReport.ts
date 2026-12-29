import { make } from './ui';
import { dateLabel, percent } from './retention';
import type { TransferStats } from './transfer';

export function transferReport(root:HTMLElement,stats:TransferStats,personal=false) {
  const {weeks,total,pair,today}=stats;
  const container=make(root,'div','transfer-report');
  const span=(from:number,to:number)=>dateLabel(from).slice(5)+' ~ '+dateLabel(to).slice(5);
  function card(label:string,value:string) {
    const el=make(container,'div','return-row');
    const title=make(el,'div','return-title');
    make(title,'strong','',label);
    make(title,'b','',value);
    return el;
  }
  const note=(el:HTMLElement,message:string)=>make(el,'p','return-detail',message);
  const info=(el:HTMLElement,label:string,value:string)=>{
    const line=make(el,'div','return-detail flow-line');
    make(line,'span','',label);
    make(line,'strong','',value);
  };
  const change=pair.children ? Math.round((pair.recent-pair.previous)*1000/pair.children)/10 : undefined;
  const comparison=card(personal?'지난 두 주의 변화':'같은 아이의 변화',change===undefined?'집계 전':(change>0?'+':'')+change+'%p');
  note(comparison,personal?'오늘을 뺀 두 구간의 첫 답을 비교해요.':'오늘을 뺀 두 구간에 모두 답한 아이 '+pair.children+'명만 비교해요. 아이별 정답률을 같은 비중으로 평균 내요.');
  if(change===undefined) note(comparison,'두 기간에 모두 답한 기록이 생기면 변화가 보여요.');
  for(const [i,v] of [pair.previous,pair.recent].entries()) {
    const start=today-14+i*7;
    info(comparison,span(start,start+6),percent(v,pair.children));
  }
  if(!personal&&pair.children) note(comparison,'상승 '+pair.up+'명 · 유지 '+pair.flat+'명 · 하락 '+pair.down+'명');
  const all=card('스스로 맞힌 비율',percent(total.solo,total.attempts));
  info(all,'단서 없이 맞힘 / 전체 응답',total.solo+' / '+total.attempts+'문제');
  info(all,'단서 없이 틀림',total.attempts-total.solo-total.helped+'문제');
  info(all,'단서 없이 푼 문제만 봤을 때 정답률',percent(total.solo,total.attempts-total.helped));
  info(all,'단서 보고 맞힘 / 단서 사용 후 응답',total.helpRight+' / '+total.helped+'문제');
  note(all,'계산 제외 · 이미 아는 말 '+total.known+'개 · 건너뜀 '+total.skipped+'개 · 답 확인 전 '+total.unanswered+'개');
  const trend=card('최근 8주', '');
  note(trend,'월요일 시작 · 이번 주는 진행 중이에요.');
  for(const [i,row] of weeks.entries()) {
    const from=row.from,to=i?from+6:today;
    info(trend,(i?'':'이번 주 ')+span(from,to),percent(row.solo,row.attempts));
    const bar=make(trend,'div','return-track');
    make(bar,'div').style.width=(row.attempts?row.solo*100/row.attempts:0)+'%';
    note(trend,row.attempts?(personal?'':row.children+'명 · ')+row.attempts+'문제 중 '+row.solo+'문제 스스로 맞힘':'응답 없음');
  }
  if(!personal) note(container,'주별 비율에는 그 주에 답한 아이와 문제의 차이도 반영돼요. 인원과 응답 수를 함께 살펴봐 주세요.');
  else note(container,'정확히 7일 전 배운 뜻을 활용한 문제예요. 단서를 보고 푼 문제도 전체 응답에 포함해요.');
}
