import { regions, rocket } from './planetRegions';
import { yearScene } from './planetSeasons';
import { districtOf, districts, picked, planets, unlocked, type PlanetBook } from './planetStory';

// All paths and colours are local. This same vector scene is used for the postcard.
const face = `<g fill="#21204d">
  <ellipse cx="-16" cy="1" rx="3.8" ry="5"/><ellipse cx="16" cy="1" rx="3.8" ry="5"/>
  <path d="M-5 7 Q0 14 5 7" stroke="#25204c" fill="none" stroke-width="2.8" stroke-linecap="round"/>
  <g fill="white"><circle cx="-15" r="1.35"/><circle cx="17" r="1.35"/></g>
  <g fill="#ff849d" opacity=".9"><ellipse cx="-23" cy="8" rx="6" ry="3.4"/><ellipse cx="23" cy="8" rx="6" ry="3.4"/></g></g>`;
export function friend(n: number) {
  const shapes = [
    `<path fill="#5797ef" d="M-33 6 Q-47 8-51-9 Q-70-6-68-26 Q-56-27-50-19 Q-49-34-32-34 Q-30-17-43-12 Q-41 0-28-6Z"/>
    <path fill="#4c91fa" d="M-30 16 Q-45 3-34-18 C-21-41 25-40 35-16 Q52 20 19 29 Q-7 37-30 16"/>
    <path fill="#94edff" d="M-35-9 C-31-37 18-46 32-17 Q9-31-35-9"/>
    <path fill="#ebfffa" d="M-35 11 Q-4 23 38 9 C33 37-15 42-35 11"/>
    <path fill="#6ec4fc" d="M-15 11 Q-17 27-36 21 Q-38 9-21 5"/>
    <path d="M-5-34 Q-10-50-19-43 M-3-34 Q0-54 9-48" fill="none" stroke="#83e9ff" stroke-width="5" stroke-linecap="round"/>`,
    `<g fill="none" stroke="#ec688c" stroke-linecap="round" stroke-width="12">
    <path d="M-23 10Q-31 31-44 13 M-12 13Q-21 38-28 29 M-4 16Q-6 38 0 32 M10 12Q17 35 24 28 M21 10Q38 31 42 9"/></g>
    <path d="M-35 1 Q-38-34 0-36 Q37-35 35 1 Q34 25 0 22 Q-33 24-35 1" fill="#ff9b9c"/>
    <path d="M-27-15 Q-21-26-9-26" fill="none" stroke="#ffdbbe" stroke-width="6" stroke-linecap="round"/>`,
    `<path d="M-26 0 Q-49-34-57-20 Q-64-8-55 0 Q-65 15-53 23 Q-41 25-26 0 M-16-17 Q-10-44 6-35 L22-17 M-12 14 Q-8 36-24 31 L-29 12" fill="#ff8971"/>
    <ellipse ry="28" rx="40" fill="#ffc649"/><path d="M-33-15 Q-43 3-32 16 M-23-22 Q-36-1-22 21" fill="none" stroke="#fff5ca" stroke-width="6"/>
    <path d="M-17-21 Q-2-30 17-21" stroke="#fff2ac" stroke-width="4" stroke-linecap="round" fill="none"/>`,
  ];
  return `${shapes[n]}<g transform="translate(${[7,0,10][n]} -3)">${face}</g>`;
}
export const portrait = (n: number) => `<svg viewBox="-70 -56 120 99" aria-hidden="true">${friend(n)}</svg>`;
const spark = (x: number, y: number, r: number, color = '#fff4b0') =>
  `<path transform="translate(${x} ${y}) scale(${r/10})" fill="${color}" d="M0-12 Q1-1 9 0 Q1 1 0 12 Q-1 1-9 0 Q-1-1 0-12"/>`;
const stars = [[74,102,8],[105,56,4],[404,61,10],[447,126,4],[80,325,7],[427,331,8],[38,198,5],[475,211,8]];
function grove(style: number) {
  const trees = [
    [[122,241,.82],[145,229,.7],[168,220,.57],[187,215,.43]],
    [[120,237,.9],[146,209,.72],[167,249,1.06]],
    [[111,221,.8],[141,235,1.12],[171,220,.78],[189,248,.58]],
  ][style];
  return `<g class="seed">${trees.map(([x,y,s],i)=>`<g transform="translate(${x} ${y}) scale(${s})">
    <ellipse rx="22" ry="5" fill="#225c78" opacity=".5"/>
    ${style===2 && i%2===0 ? '<path fill="url(#leaf)" d="M0-91 L-20-48H-12L-23-26H-13L-25-11H25L13-26H23L12-48H20Z"/>' :
    '<path d="M-4-18 C-36-23-29-47-17-54 Q-15-77 1-76 Q23-75 22-52 Q39-25 5-18Z" fill="url(#leaf)"/>'}
    <path d="M0 0V-49 M-11-40L0-30 11-39" stroke="#a34d44" stroke-linecap="round" stroke-width="4" fill="none"/>
    ${style===1 ? '<g fill="#ff7153" stroke="#fff29a" stroke-width="1"><circle cx="-13" cy="-47" r="6"/><circle cx="7" cy="-59" r="6"/><circle cx="14" cy="-34" r="6"/></g>' : ''}
    ${spark(-10,-60,6,'white')}${spark(12,-74,4)}</g>`).join('')}</g>`;
}
const medal = `<path d="M-13 9 L0 25 13 9" stroke="#a63168" fill="none" stroke-width="6"/>
<circle cy="24" r="10" fill="#ffb112" stroke="#fff59e" stroke-width="3"/>${spark(0,24,5,'white')}`;
const prize = (n: number) => `<g transform="translate(377 232)">
${n===0 ? '<ellipse cy="24" rx="48" ry="13" fill="#8e4755"/><ellipse cy="19" rx="48" ry="12" fill="#ffb981"/><path d="M-38 20V-39L-12-29-38-19" fill="#ff6473" stroke="#fff2cd" stroke-width="3"/>' : ''}
<path fill="url(#leaf)" stroke="#fff7bd" stroke-width="3" d="M-6-32Q0-44 6-32L14-15 33-12Q44-10 35 0L22 11 25 30Q26 38 16 34L0 26-16 34Q-26 37-25 28L-22 11-36-2Q-43-11-33-12L-14-15Z"/>
<g transform="translate(0 -3) scale(.72)">${face}</g>${n===1?medal:''}</g>`;

let serial = 0;
function lake(book: PlanetBook) {
  const [pal, sky, boat, heat, reward, wood, light] = planetsFor(book);
  const sea = unlocked(book, 2);
  const star = [[191,320],[345,59],[195,159]][light ?? 0];
  return `  <g clip-path="url(#orb)">
    <rect width="520" height="408" fill="url(#sky)"/>
    <circle cx="192" cy="118" r="44" fill="#fff2ad" opacity=".24"/><circle cx="192" cy="118" r="31" fill="#fff6bb"/>
    <path d="M95 130Q95 110 124 113C124 94 160 92 166 117Q203 116 203 130 M316 144 Q317 125 341 129 C352 102 401 112 395 133 Q427 130 433 144" fill="#fffdea" opacity=".86"/>
    <path fill="#809cdf" d="M60 222 L140 139 184 186 250 131 324 196 380 138 455 212V270H50Z"/>
    ${heat===1 ? '<path d="M50 235L156 131 178 151 233 63 327 230Z" fill="#4667bd"/><path d="M233 63L256 194 293 187Z" fill="#699ee4"/><path d="M178 151L233 63 277 140 251 129 242 145 224 121 201 146 202 129Z" fill="#ecfbff"/>' : ''}
    <path d="M58 209Q143 146 237 181T459 162V350H60Z" fill="#289598"/>
    <path d="M62 212 Q154 164 295 210 T446 189 V300H64" fill="#85d965"/>
    <path d="M77 224 Q146 182 272 222 T451 199 V310H69" fill="#36b887"/>
    ${sea?'<path d="M248 173C336 188 179 199 276 214 Q329 231 216 256 L178 251 C239 233 316 229 236 210 S309 189 248 173Z" fill="#7deaff" stroke="#d5fff2" stroke-width="2"/>':''}
    <path d="M49 242Q100 263 189 248T363 249T467 230V400H48Z" fill="url(#lake)" stroke="#fff9c9" stroke-width="5"/>
    <g fill="none" stroke="#c8ffff" stroke-linecap="round" opacity=".72" stroke-width="3">
      <path d="M84 273h51m16 2h20m-7 20h45m-65 28h27m160-30h54m-6-16h24m-81 53h46m-164 21h28m7-76h17"/>
      <circle cx="339" cy="302" r="7"/><circle cx="346" cy="285" r="3"/><circle cx="211" cy="310" r="4"/>
    </g>
    <circle cx="260" cy="211" r="175" fill="url(#sphere)"/>
  </g>
  <path d="M26 288 C51 337 322 270 457 174Q500 143 494 138" fill="none" stroke="#a4c7ff" stroke-width="3" opacity=".67"/>
  <circle cx="72" cy="308" r="10" fill="#ffbd78" stroke="#fffbb6" stroke-width="3"/>
  <circle cx="454" cy="175" r="6" fill="#91ffdf"/>
  ${heat===0 ? '<g fill="none" stroke="#d3fffa" stroke-width="4" stroke-linecap="round"><ellipse cx="326" cy="212" rx="32" ry="10" fill="#5ce0ff"/><path d="M312 201q-9-8 0-16t0-15m15 26q-9-8 0-16t0-15m14 34q-9-8 0-14"/></g>':''}
  ${wood!==undefined?grove(wood):''}
  ${boat!==undefined?`<g transform="${boat===0?'translate(255 184) scale(.64)':'translate(203 248)'}"><path d="M-28-11L0-4 28-11 13 4H-15Z" fill="#ff735a"/><path d="M-13-7L-1-29 16-8 0-3Z" fill="#fff6ce"/><path d="M-1-29L0-3 16-8Z" fill="#ffc048"/></g>`:''}
  ${reward!==undefined?prize(reward):''}
  ${pal!==undefined || sky!==undefined ? `<g class="pal" transform="translate(${sky===1?'312 112':'268 307'})"><g>${friend(pal??0)}</g></g>`:''}
  ${light!==undefined?`<g transform="translate(${star.join(' ')})"><circle r="29" fill="#fff59a" opacity=".24"/><circle r="18" fill="#ffeda9" opacity=".5"/>${spark(0,0,20,'#ffffcc')}${spark(24,-8,6)}</g>`:''}
`;
}

export function planetSVG(book: PlanetBook, focus = planets.findLastIndex((_,i)=>unlocked(book,i)), mode:'explore'|'postcard'|'letter'='explore') {
  const values = [undefined, ...planetsFor(book)];
  const prefix = 'wvp'+(++serial)+'-';
  // Each postcard centres the place as it was at the end of that chapter.
  // In the interactive finale the return flight brings the lake back to the centre.
  const limit = mode==='postcard' ? districtOf(focus)+1 : districts.length;
  const open = districts.map((_,n)=>n).filter(n=>n<limit &&
    book.steps.slice(districts[n].start,districts[n].end).includes(6));
  const homeward = focus===29 && values[30]===1;
  const current = homeward && mode==='explore' && open.includes(0) ? 0 : Math.max(0,districtOf(focus));
  const pal = friend(values[1]??0);
  const draw = (region:number) => region===0 ? lake(book) :
    `<g clip-path="url(#orb)">${region<=regions.length ? regions[region-1](values,pal) :
      yearScene(region,values,pal,region===current ? focus+1 : undefined)}
     <circle cx="260" cy="211" r="175" fill="url(#sphere)"/></g>`;
  const corners = [[54,99],[465,99],[54,326],[465,326]];
  // Keep the first home and the three most recent stops in orbit.
  const neighbours = open.filter(n=>n!==current);
  const orbit = neighbours.length<=4 ? neighbours : [neighbours[0], ...neighbours.slice(-3)];
  const satellites = (mode==='letter'?orbit.slice(0,2):orbit).map((n,j)=>{
    const [x,y] = corners[j];
    return `<path d="M${x} ${y} L260 211" stroke="#c2edff88" fill="none" stroke-dasharray="4 6" stroke-width="2"/>
      <g transform="translate(${x} ${y}) scale(.25) translate(-260 -211)">
      <circle cx="260" cy="211" r="180" fill="#121d4e" stroke="${districts[n].tint}" stroke-width="10"/>
      <g clip-path="url(#orb)">${draw(n)}</g></g>`;
  }).join('');
  const flight = focus===29 && values[30]!==undefined ? `<g transform="${homeward?'translate(151 91) rotate(-52)':'translate(357 135) rotate(28)'}"><g class="lift">${rocket}</g></g>` : '';
  return (`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 520 408" aria-hidden="true">
  <defs>
    <linearGradient id="sky" x2="0" y2="1"><stop stop-color="#5251db"/><stop offset=".34" stop-color="#6bc6f9"/><stop offset=".55" stop-color="#fff2c5"/><stop offset=".9" stop-color="#174bc1"/></linearGradient>
    <linearGradient id="lake" x2=".16" y2="1"><stop stop-color="#65f7e2"/><stop offset=".3" stop-color="#0098d1"/><stop offset="1" stop-color="#223694"/></linearGradient>
    <linearGradient id="leaf" x2=".3" y2="1"><stop stop-color="#ffffa9"/><stop offset=".4" stop-color="#ffdb3e"/><stop offset="1" stop-color="#fd8433"/></linearGradient>
    <radialGradient id="sphere" cx=".44" cy=".38" r=".63"><stop offset=".68" stop-color="#284ed5" stop-opacity="0"/><stop offset=".96" stop-color="#2c217e" stop-opacity=".53"/><stop offset="1" stop-color="#8ccaff" stop-opacity=".57"/></radialGradient>
    <clipPath id="orb"><circle cx="260" cy="211" r="175"/></clipPath>
  </defs>
  ${stars.map(([x,y,r])=>spark(x,y,r)).join('')}
  <g fill="#b9eaff">${Array.from({length:32},(_,i)=>`<circle cx="${(i*83)%470+25}" cy="${i*41%349+23}" r="${i%3+0.7}"/>`).join('')}</g>
  <ellipse cx="260" cy="216" rx="246" ry="58" transform="rotate(-17 260 216)" fill="none" stroke="#9cacee" stroke-width="2" opacity=".5"/>
  ${satellites}
  <circle cx="260" cy="211" r="178" fill="${districts[current].tint}" stroke="#557eda" stroke-width="6"/>
  <g class="focused-world">${draw(current)}${flight}</g>
  </svg>`).replaceAll('id="','id="'+prefix).replaceAll('url(#','url(#'+prefix);
}
function planetsFor(book: PlanetBook) {
  return planets.map((_,i) => unlocked(book,i) ? picked(book,i) : undefined);
}
