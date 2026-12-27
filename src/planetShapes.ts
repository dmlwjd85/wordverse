// Small worlds in one 520 × 408 coordinate space. The round viewport is
// centred at (260,211), radius 175. All strings are authored art, never user input.
export type Picks = (number | undefined)[];
export const at = (x: number,y: number,body: string,s=1,cls='') =>
  `<g transform="translate(${x} ${y}) scale(${s})"><g class="${cls}">${body}</g></g>`;
export const path = (d:string,fill:string,stroke='none',w=2) =>
  `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
export const line = (d:string,color:string,w=3) => path(d,'none',color,w);
export const dot = (x:number,y:number,r:number,c:string) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
export const rect = (x:number,y:number,w:number,h:number,c:string,r=3) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`;
export const repeat = (n:number, f:(i:number)=>string) => Array.from({length:n},(_,i)=>f(i)).join('');
export const gradient = (id:string,a:string,b:string) => `<linearGradient id="${id}" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
export const star = (x:number,y:number,s=1) => at(x,y,path('M0-12 Q1-1 10 0 Q1 1 0 12 Q-1 1-10 0 Q-1-1 0-12','#fff7b0'),s,'twinkle');
export const cloud = (x:number,y:number,s=1,c='#fffbe9') => at(x,y,path('M-50 0 Q-51-19-29-18 C-25-44 14-46 20-22 Q46-28 52 0Z',c),s);
export const ridge = (x:number,y:number,s:number,c:string) => at(x,y,
  path('M-72 0L-31-52-24-47 0-91 27-38 33-45 72 0Z',c)+
  path('M-22-50L0-91 20-52 8-58 5-49-4-62-11-53Z','#fffafa'),s);
export const stroke='#293064',cream='#fff4d4',coral='#ff7058',gold='#ffd05f';
export const eyes = (x:number,y:number) => at(x,y,dot(-7,-1,2.6,stroke)+dot(7,-1,2.6,stroke)+line('M-3 3Q0 7 3 3',stroke,2));
export const twinkles = repeat(25,i=>star(103+i*83%312,55+i*47%170,.2+(i%4)*.11));
export const turn = (body:string,count:number) => repeat(count,i=>`<g transform="rotate(${360*i/count})">${body}</g>`);
export const glass = (x:number,y:number) => dot(x,y,10,cream)+dot(x,y,7,'#2765aa')+dot(x+2,y-2,3,'#8af5ff');
