import { at, dot, eyes, line, path, repeat, star, stroke, cream, gold } from './planetShapes';
import { planetSVG, portrait } from './planetArt';
import { buddy, picked, type PlanetBook } from './planetStory';
import { type Sign, type Morning } from './planetMorning';
import { btn, lesson, make } from './ui';
import './morning.css';

const green = '#5fe6ad', sky = '#75dfff', pink = '#ff9fa5';
const face = (y=0) => at(0,y,eyes(0,0)+dot(-12,3,2,pink)+dot(12,3,2,pink),1.2);
const drawings: Record<Sign, string> = {
  sprout: line('M0 14 Q4 -6 -4 -22','#399967',5)+
    path('M0 -6 Q-39 -4 -38 -35 Q-6 -39 0 -6',green,cream)+
    path('M0 2 Q38 2 39 -27 Q6 -32 0 2','#bcfa6e',cream)+
    line('M-26 -26L-5 -11 M6 -3L26 -19','#3db686',3)+dot(0,18,21,gold)+face(17),
  bell: dot(0,-28,9,gold)+dot(0,-28,4,stroke)+dot(0,24,12,'#ff9351')+
    path('M-34 18C-19 2 -30 -25 0 -25C30 -25 19 2 34 18Q0 27 -34 18',gold,cream,3)+
    line('M-16 -10Q-13 -18 -6 -18',cream,4)+face()+line('M-32 -15L-38 -20 M32 -15L38 -20',cream,4),
  wing: repeat(2,i=>`<g transform="scale(${i?-1:1} 1)">`+
    path('M0 1C38 -64 59 -9 28 0C54 15 19 49 0 7',i?'#beadff':pink,cream,3)+
    dot(25,-13,7,cream)+dot(23,15,4,cream)+'</g>')+
    line('M0 -6Q-3 -23 -13 -23M0 -6Q3 -23 13 -23',gold,3)+dot(0,2,19,gold)+face(1),
  star: path('M-8 -27Q0 -47 8 -27L14 -15 32 -12Q46 -10 33 3L22 13 25 30Q26 40 13 34L0 28 -15 35Q-28 40 -24 25L-21 12 -34 0Q-45 -11 -30 -13L-14 -15Z',gold,cream,3)+face(4),
  drop: path('M0 -38C-12 -20 -32 -9 -32 8A32 32 0 0 0 32 8C32 -10 12 -20 0 -38', sky,cream,3)+
    line('M-21 1Q-19 -7 -13 -12','white',5)+face(10),
  boat: path('M-43 3L-14 -5 0 -34 15 -5 43 3 24 26 -26 26Z',cream,'#fff',2)+
    path('M-42 3H42L23 26H-25Z',pink)+path('M0 -33L16 3H0Z',gold)+face(14)+
    line('M-34 32Q-25 24 -17 32T0 32T17 32T34 32',sky,4),
  letter: path('M-38 -15L0 -39 38 -15V28H-38Z',gold,cream,3)+
    path('M-32 -24H32V19H-32Z',cream)+face(-11)+
    path('M-38 -13L0 7 38 -13V29H-38Z',pink,cream)+path('M-37 28L0 4 37 28','#ff7188')+dot(0,10,9,gold)+star(0,10,.55),
  moon: path('M8 -38A37 37 0 1 0 35 18Q-16 17 8 -38',gold,cream,3)+
    at(-12,10,face(),.8)+star(23,-17,1.3)+star(39,-3,.6),
};

export function visitor(sign: Sign) {
  return `<svg viewBox="-66 -66 132 132" aria-hidden="true">
    <circle r="58" fill="#173864" stroke="#96faff" stroke-width="2"/>
    <circle r="51" fill="#225087" stroke="#83dfff" stroke-dasharray="1 5"/>
    <g class="dawn-guest">${drawings[sign]}</g>${star(-41,-35,.8)}${star(39,29,.7)}${star(36,-35,.45)}</svg>`;
}

export function morningView(area: HTMLElement, book: PlanetBook, event: Morning) {
  const { ref, index, sign, caption, answer, place } = event;
  const box = make(area,'div','dawn-page');
  const art = make(box,'div','dawn-art');
  art.setAttribute('role','img');
  art.innerHTML = planetSVG({...book,steps:book.steps.slice(0,index+1)},index,'letter');
  make(art,'span','dawn-token').innerHTML = visitor(sign);
  const copy = make(box,'div','dawn-copy');
  const switcher = make(copy,'div','dawn-toggle');
  const yesterday = btn(switcher,'','어제 꾸민 모습',()=>draw(false),'어제');
  const today = btn(switcher,'','오늘 생긴 일',()=>draw(true),'오늘');
  const note = make(copy,'div','dawn-note');
  note.setAttribute('aria-live','polite');
  const speaker = make(note,'div','dawn-by');
  const who = picked(book,0);
  if (who !== undefined) make(speaker,'span','dawn-portrait').innerHTML = portrait(who);
  make(speaker,'strong','',who === undefined ? '호수 친구' : buddy(book));
  lesson(make(speaker,'span','dawn-word'), ref);
  const text = make(note,'p');
  const detail = make(copy,'small','dawn-where');
  detail.textContent = (index+1)+'일 차 · '+place+' · '+event.hint;
  function draw(isToday:boolean) {
    art.classList.toggle('is-today',isToday);
    art.setAttribute('aria-label',place+' · '+(isToday ? '오늘 생긴 일' : '어제 꾸민 모습'));
    yesterday.setAttribute('aria-pressed',String(!isToday));
    today.setAttribute('aria-pressed',String(isToday));
    lesson(text,isToday ? answer : caption);
  }
  draw(true);
}
