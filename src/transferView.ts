import { loadDay, orderMissions, type Log } from './expedition';
import { solvedOn } from './journey';
import { koreaDay } from './studyVisits';
import { chooseTransfer, setTransfer, offers, type Anchor } from './transfer';
import { shuffled } from './answers';
import { btn, make, tint } from './ui';
import './transfer.css';

export async function weeklyQuestion(log:Log) {
  const today=koreaDay();
  if(offers(log,today).get(today)?.result) return;
  const solved=solvedOn(log,today-7);
  const sources:Anchor[]=[];
  const lessons=[...new Set(solved.map(p=>p.lesson))];
  const stars=new Map<number,Awaited<ReturnType<typeof loadDay>>['missions'][number]['stars']>();
  for(const lesson of lessons) {
    const original=await loadDay(lesson-1);
    const missions=orderMissions(original,log.below);
    for(const p of solved.filter(p=>p.lesson===lesson)) {
      if(p.slot>log.steps[lesson-1]) continue;
      const m=missions[p.slot-1];
      if(!m) continue;
      stars.set(lesson*6+p.slot,m.stars);
      sources.push({lesson,slot:p.slot,word:m.word,senses:m.stars.map(s=>s.id)});
    }
  }
  if(koreaDay()!==today) return;
  const choice=chooseTransfer(log,sources);
  if(!choice) return;
  const star=stars.get(choice.source.lesson*6+choice.source.slot)?.find(s=>s.id===choice.card.sense);
  if(!star) return;
  return {...choice,star};
}
type Question=NonNullable<Awaited<ReturnType<typeof weeklyQuestion>>>;
export function presentTransfer(area:HTMLElement,log:Log,question:Question,store:()=>void,next:()=>void) {
  const {card,probe,source,star}=question;
  let done=false;
  function go(){
    if(!area.isConnected) return;
    next();
  }
  function commit(value:Parameters<typeof setTransfer>[2]) {
    if(done||!area.isConnected) return false;
    if(!setTransfer(log,probe,value)) {go();return false;}
    store();
    return true;
  }
  if(!commit('show')) return;
  const panel=make(area,'div','week-mystery');
  const top=make(panel,'div','transfer-top');
  make(top,'strong','','✦ 일주일 뒤 뜻 탐정');
  make(top,'span','','오늘 한 문제');
  const h=make(panel,'h1','',card.word);
  h.tabIndex=-1;
  h.focus({preventScroll:true});
  make(panel,'p','transfer-scene',card.scene);
  const questionArea=make(panel,'div');
  make(questionArea,'p','transfer-ask','여기서 ‘'+card.word+'’는 무슨 뜻일까?');
  const options=make(questionArea,'div','transfer-options');
  let selected=-1;
  const buttons=shuffled([0,1,2]).map(index=>{
    const pick=btn(options,'transfer-pick',card.choices[index],()=>{
      selected=index;
      for(const option of buttons) option.setAttribute('aria-pressed',String(pick===option));
      check.disabled=false;
      check.scrollIntoView({block:'nearest'});
    },card.choices[index]);
    pick.setAttribute('aria-pressed','false');
    return pick;
  });
  const clue=make(questionArea,'div','transfer-clue');
  clue.setAttribute('aria-live','polite');
  const actions=make(questionArea,'div','transfer-actions');
  const hint=btn(actions,'transfer-hint','단서 보기',()=>{
    if(commit('hint')) reveal();
  },'단서 보기');
  const check=btn(actions,'transfer-check','선택한 답 확인',()=>{
    if(selected<0 || !commit(selected===0?'right':'wrong')) return;
    done=true;
    questionArea.remove();
    const feedback=make(panel,'div','transfer-answer');
    feedback.setAttribute('role','status');
    make(feedback,'strong','',selected===0?'맞았어! 두 말이 이렇게 이어져.':'같은 글자의 뜻을 이어 볼까?');
    const pair=make(feedback,'div','transfer-pair');
    connect(pair,source.word);
    make(pair,'span','',' → ');
    connect(pair,card.word);
    make(feedback,'b','',card.word+' · '+card.choices[0]);
    make(feedback,'p','',tip);
    const launch=btn(panel,'transfer-check','이어서 탐험하기',go,'이어서 탐험하기 ›');
    launch.focus({preventScroll:true});
    launch.scrollIntoView({block:'nearest'});
  },'답 확인');
  check.disabled=true;
  const extra=make(questionArea,'div','transfer-extra');
  const known=btn(extra,'transfer-known','이미 아는 낱말이야',()=>{
    if(commit('known')) go();
  },'이미 아는 낱말이야');
  btn(extra,'transfer-skip','건너뛰고 수업으로',()=>{
    if(commit('skip')) go();
  },'건너뛰고 수업으로');
  function connect(parent:HTMLElement,text:string) {
    const el=make(parent,'span');
    // In 공공시설 only the first 공 shares the reading of 공원.
    for(const [index,ch] of [...text].entries()) {
      const glyph=make(el,'span','',ch);
      if(index===text.indexOf(star.char)) tint(glyph,star.rank,star.id);
    }
  }
  const tip='일주일 전 배운 뜻 · '+source.word+'의 ‘'+star.char+'’ → '+star.gloss+'\n'+card.clue;
  function reveal(){
    hint.hidden=true;
    known.hidden=true;
    clue.textContent=tip;
    check.scrollIntoView({block:'nearest'});
  }
  if(probe.hint) reveal();
}
