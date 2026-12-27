import type { Sign } from './planetMorning';
import type { PlanetBook } from './planetStory';
import { planetSVG } from './planetArt';
import { at, dot, eyes, line, path, repeat, star, stroke, cream, gold } from './planetShapes';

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

// Exactly one point per lesson. Even spacing along the outline keeps the
// cleft and tip readable. These are decorations, never dictionary credits.
function heartPoints() {
  const samples = Array.from({length:1001},(_,j)=>{
    const t=j*Math.PI/500;
    return [260+14.6*16*Math.sin(t)**3,181-12.2*(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t))];
  });
  let length=0;
  const distances=samples.map(([x,y],j)=>length+=j===0?0:Math.hypot(x-samples[j-1][0],y-samples[j-1][1]));
  return Array.from({length:100},(_,i)=>samples[distances.findIndex(v=>v>=i*length/100)].map(Math.round));
}
const outline=heartPoints();
export function hundredSky(book:PlanetBook) {
  const focus=book.planetName?.day??6;
  const keepsake=book.planetName;
  const story=keepsake ? {...book,planetV1:{...book.planetV1,[focus]:keepsake}} : book;
  const globe=planetSVG(story,focus,'letter');
  const lights=outline.map(([x,y],i)=>`<g class="hundred-star" transform="translate(${x} ${y})">
    <path style="animation-delay:${i*16}ms" transform="scale(${i%5===0?1.22:.77})"
     fill="${i%5===0?'#fffbe4':i%2?'#ffcb65':'#ffa8c6'}" d="M0-8Q1-1 7 0Q1 1 0 8Q-1 1-7 0Q-1-1 0-8"/></g>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 520 408" aria-hidden="true">
    <polygon points="${outline.join(' ')}" fill="#e573ae16" stroke="#eb8dca66" stroke-width="3"/>
    <g transform="translate(117 98) scale(.55)">${globe.replace('viewBox=', 'width="520" height="408" viewBox=')}</g>
    ${lights}<text x="260" y="341" font-size="29" fill="#ffea9d" text-anchor="middle" font-family="sans-serif" font-weight="bold">100</text></svg>`;
}
