import { visitor } from './planetIllustrations';
export { visitor } from './planetIllustrations';
import { planetSVG, portrait } from './planetArt';
import { buddy, picked, type PlanetBook } from './planetStory';
import { type Morning } from './planetMorning';
import { paths, replyTo } from './planetReply';
import { koreaDay } from './studyVisits';
import { btn, lesson, make } from './ui';
import './morning.css';

export function morningView(area: HTMLElement, book: PlanetBook, event: Morning, report: (sent: boolean)=>void) {
  const day = koreaDay();
  area.dataset.day = String(day);
  let current = event;
  const box = make(area,'div','dawn-page');
  const art = make(box,'div','dawn-art');
  art.setAttribute('role','img');
  const copy = make(box,'div','dawn-copy');
  const switcher = make(copy,'div','dawn-toggle');
  const yesterday = btn(switcher,'','어제 이야기',()=>draw(false),'어제');
  const today = btn(switcher,'','오늘 생긴 일',()=>{current=event; draw(true);},event.previous?'답장 소식':'오늘');
  const extra = event.extra;
  const other = extra && btn(switcher,'','어제 꾸민 낱말의 소식',()=>{current=extra;draw(true);},'낱말 소식');
  const note = make(copy,'div','dawn-note');
  note.setAttribute('aria-live','polite');
  const speaker = make(note,'div','dawn-by');
  const who = picked(book,0);
  if (who !== undefined) make(speaker,'span','dawn-portrait').innerHTML = portrait(who);
  make(speaker,'strong','',who === undefined ? '호수 친구' : buddy(book));
  const word = make(speaker,'span','dawn-word');
  const text = make(note,'p');
  const detail = make(copy,'small','dawn-where');
  const mail = make(copy,'div','reply-panel');
  mail.setAttribute('aria-live','polite');
  let changing = false, shown = false, inView = false;
  // Count only a visible reply opportunity. A hidden tab or a closed story
  // cannot silently add a child to the comparison.
  function expose() {
    if (!shown && inView && !mail.hidden && mail.isConnected && koreaDay()===day &&
        !document.hidden && !document.querySelector('#malbit-home .family[open]') &&
        !book.repliesV1?.[day]) {
      shown = true;
      report(false);
    }
  }
  const observer = new IntersectionObserver(entries => {
    inView = entries[entries.length-1].intersectionRatio >= 0.5;
    expose();
  },{threshold:0.5});
  observer.observe(mail);
  const cleanup = new MutationObserver(()=>{
    if (area.isConnected) return;
    observer.disconnect();
    cleanup.disconnect();
    document.removeEventListener('visibilitychange',expose);
  });
  cleanup.observe(area.parentElement!,{childList:true});
  document.addEventListener('visibilitychange',expose);
  function letter() {
    mail.replaceChildren();
    if (koreaDay() !== day) {
      make(mail,'p','reply-sent','날이 바뀌었어. 처음 화면에서 오늘 소식을 확인해 줘!');
      return;
    }
    const saved = book.repliesV1?.[day];
    if (saved && !changing) {
      const message = paths[saved.sign][saved.choice][0];
      make(mail,'strong','reply-sent','✓  “'+message+'”');
      const status = make(mail,'div','reply-receipt');
      make(status,'span','','추억 앨범에 담았어! 내일 소식을 전할게.');
      btn(status,'','오늘 보낸 답장 바꾸기',()=>{ changing=true;letter();mail.querySelector('button')?.focus(); },'바꾸기');
      return;
    }
    const prompt = make(mail,'div','reply-prompt');
    make(prompt,'strong','',saved ? '오늘의 답장 바꾸기' : '친구에게 답장 보내기');
    if (saved) btn(prompt,'','답장 변경 취소',()=>{changing=false;letter();},'취소');
    else make(prompt,'span','','하나만 골라 봐');
    const options = make(mail,'div','reply-options');
    for (const choice of [0,1] as const) {
      const [message] = paths[current.sign][choice];
      btn(options,'',message+' · 답장 보내기',()=>{
        if (!area.isConnected || mail.hidden || document.hidden) return;
        if (koreaDay() !== day) return letter();
        if (replyTo(book,current,choice)) {
          shown=true;
          report(true);
        }
        changing=false;
        letter();
        mail.querySelector('button')?.focus({ preventScroll:true });
      },message);
    }
  }
  function draw(isToday:boolean) {
    changing = false;
    const { index, caption, answer, sign, ref, place, hint, previous }=current;
    const title = area.querySelector<HTMLElement>('.trip-title');
    if (event.previous && title)
      lesson(title, !isToday ? '어제의 이야기' : previous ? '네 답장 덕분에 생긴 일이야!' : '어제 꾸민 곳에 소식이 왔어!');
    const scene = {...book, steps:book.steps.slice(0,index+1)};
    if (previous) scene.planetV1={...book.planetV1,[index]:{pick:previous.pick,at:previous.at}};
    art.innerHTML = planetSVG(scene,index,'letter');
    const badge = isToday ? sign : previous?.sign;
    if (badge) make(art,'span','dawn-token').innerHTML = visitor(badge);
    art.classList.toggle('is-today',isToday || !!previous);
    art.setAttribute('aria-label',place+' · '+(isToday ? '오늘 생긴 일' : '어제 이야기'));
    yesterday.setAttribute('aria-pressed',String(!isToday));
    today.setAttribute('aria-pressed',String(isToday && current===event));
    other?.setAttribute('aria-pressed',String(isToday && current===extra));
    lesson(word,ref);
    lesson(text,isToday ? answer : caption);
    detail.textContent = previous && isToday ? '어제 보낸 답장 · “'+paths[previous.sign][previous.choice][0]+'”' :
      (index+1)+'일 차 · '+place+' · '+hint;
    mail.hidden = !isToday;
    if (isToday) letter();
  }
  area.addEventListener('reply-sync',()=>{changing=false;letter();});
  draw(true);
  return () => current.index;
}
