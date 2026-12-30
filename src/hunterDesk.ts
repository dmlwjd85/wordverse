import type { Attempt,HunterSummary } from './hunter';
import type { Log } from './expedition';
import { streak } from './studyVisits';
import './hunterDesk.css';

export type Reader={name:string;read:(attempt?:Attempt)=>Promise<HunterSummary>};
let current: Reader|undefined;
let active: HTMLDialogElement|undefined;
export function setHunterReader(reader?:Reader){
  active?.close();
  current=reader;
}
/** 지금 고른 우주의 캐치헌터 랭크(1~10). 로그인하지 않았으면 견습이다. */
export async function hunterTier(){
  return current?(await current.read()).tier:1;
}
export function deskButton(host:HTMLElement,log:Log){
  const button=document.createElement('button');
  button.type='button';
  button.className='academy-door';
  const days=streak(log);
  button.innerHTML='<span aria-hidden="true">✦</span><b>헌터 육성 학교</b><small>'+(days?'연속 '+days+'일 · ':'')+'승급 시험  ›</small>';
  button.onclick=async()=>{
    if(active?.open)return;
    const desk=document.createElement('dialog');
    active=desk;
    desk.className='academy';
    desk.setAttribute('aria-label','헌터 육성 학교');
    desk.addEventListener('keydown',e=>e.stopPropagation());
    desk.addEventListener('close',()=>{desk.remove();if(active===desk)active=undefined});
    document.fullscreenElement?.append(desk);
    if(!desk.isConnected) document.body.append(desk);
    desk.textContent='헌터 육성 학교를 여는 중…';
    desk.showModal();
    try {
      const {openSchool}=await import('./hunterExamUI');
      if(desk.open)openSchool(desk,current,log);
    } catch {
      desk.textContent='화면을 열지 못했어요. 연결을 확인하고 다시 시도해 주세요.';
      const close=document.createElement('button');
      close.textContent='닫기';close.onclick=()=>desk.close();desk.append(close);
    }
  };
  host.append(button);
}
