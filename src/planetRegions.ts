import { type Picks, at, path, line, dot, rect, repeat, gradient, star, cloud, ridge, stroke, cream, coral, gold, eyes, twinkles, turn, glass } from './planetShapes';
import { letterScenes } from './planetLandscapes';

function coast(d:Picks, pal:string) {
  const snow = d[8]===1;
  const mountain = d[9]===0 ? ridge(213,209,1.25,'#6f81d8') :
    path('M125 206L185 120H222L284 205Z','#675681')+
    path('M161 154L185 120H222L249 157L222 147L216 179L198 134L184 160L184 140Z',coral)+
    line('M192 111l-6-12m23 9 9-21m3 26 14-8',gold,6);
  const weather = d[8]===undefined?'':cloud(270,99,.97,snow?'#e2f7ff':'#687abb')+
    at(0,0,repeat(38,i=>{
      const x=108+(i*69)%305,y=58+(i*47)%146;
      return snow ? dot(x,y,2+i%3,'#fff') : line(`M${x} ${y}l-4 10`,'#bcf6ff',2.4);
    }),1,'shower');
  const ice = d[10]===0 ?
    path('M128 216L157 174 170 188 182 170 205 216 169 228Z',cream,'#96ecff')+
    path('M128 218L170 225 205 216 211 254 182 292 154 278Z','#77d3f4','#baefff')+
    path('M170 225L182 292 211 254 205 216Z','#419eda') :
    repeat(3,i=>at(144+i*49,221+i%2*16,path('M-20-3L-3-12 24-5 19 7-13 8Z','#75dcff')+path('M-20-3L-3-12 24-5 4 1Z',cream),1-i*.12,'drift'));
  const sub = path('M-8-15V-30H5','none',gold,6)+path('M-26 0L-42-13V14Z',coral)+
    rect(-32,-17,68,36,'#ffb522',18)+rect(-24,-14,48,7,'#ffe175')+glass(-9,0)+glass(13,0)+
    dot(-52,0,4,'#bafcff')+dot(-60,-10,3,'#bafcff');
  const tower = path('M-19 0L-12-58H12L19 0Z',cream,stroke)+path('M-16-19L-14-36H14L16-19Z',coral)+
    rect(-15,-75,30,20,gold)+path('M-22-76L0-93 22-76Z',coral)+path('M-11-69L-123-81-120-48-11-60Z','#fff6ad88');
  const wind = d[13]===0;
  const wheel = wind ? turn(path('M-4-4 L-8-36 5-43 4-5Z',cream,'#96cfe6'),4) :
    dot(0,0,28,'#934c53')+dot(0,0,22,'#ffbd60')+turn(rect(-3,-34,6,31,'#ab5d3d'),8);
  const power = at(342,285,(wind?path('M-12 41L-4-3H4L12 41Z',cream):line('M-33-42V23Q-30 44-44 45','#66e3fa',14))+
    at(0,0,wheel,1,'turn')+dot(0,0,8,coral)+dot(32,-23,14,'#ffeb9299')+dot(32,-23,8,'#ffffb7')+rect(28,-16,9,6,stroke));
  return gradient('mist','#4f81ce','#c4f6fb')+gradient('deep','#21c4d1','#153078')+
    rect(65,25,390,200,'url(#mist)')+dot(319,123,30,'#fff0a6')+ridge(137,203,.84,'#74b6df')+
    ridge(310,213,.9,'#6eb4ce')+(d[9]===undefined?'':mountain)+weather+
    rect(70,200,380,205,'url(#deep)')+line('M80 208q60-9 110 0t110 0t150 0','#9bfff9',5)+
    repeat(15,i=>line(`M${97+i*103%316} ${223+i*59%140}h${9+i%7*3}`,'#a5f9ff77',3))+
    (d[10]===undefined?'':ice)+
    (d[12]===undefined?'':d[12]===0?at(365,205,tower,.85):'<path d="M240 238Q283 184 326 224T430 192" fill="none" stroke="#fff4ab" stroke-width="5" stroke-dasharray="8 6"/>')+
    (d[11]===undefined?'':d[11]===0?at(129,216,path('M-50 17L-38-39-9-21 11 24Z','#556e91'))+at(160,234,sub,.85,'drift'):
      at(221,331,sub,1,'drift')+path('M255 330L309 316 312 355Z','#ffef964d')+at(295,342,path('M-16 0Q-7-13 6-3L16-9V9L6 3Q-7 13-16 0',coral)+dot(-9,-1,2,stroke)))+
    (d[13]===undefined?'':power)+at(266,270,pal,.87,'drift');
}

function hillside(d:Picks,pal:string) {
  const moon = dot(193,134,57,'#fdeea726')+dot(193,134,42,cream)+dot(177,146,9,'#f5d692')+dot(201,113,6,'#ffe2a2')+
    (d[15]===1?dot(219,121,43,'#6a4c88'):'');
  const satellite = rect(-12,-13,24,26,gold)+rect(-40,-10,25,21,'#83befc')+rect(15,-10,25,21,'#83befc')+
    line('M-26-9V9 M26-9V9 M-39 0H-15 M15 0H39','#357cc6',2)+line('M0-12v-10',cream,3)+dot(0,-22,4,coral);
  const comet = path('M0 0L83-61 43-14 80-31 6 13Z','#f28cd6')+line('M0 0L62-38',cream,6)+dot(0,0,14,'#ffda85')+dot(0,0,9,cream);
  const pony = path('M-36 15L-26-10-39-33-23-46-19-32Q0-31 2-21L-11-17-8-4 31-5 39 20H27L17 7-20 8-26 18Z','#f4a451','#8a414c')+
    dot(-26,-22,3,stroke)+rect(-10,-10,29,10,coral)+line('M-44 17Q0 41 46 17','#ffcf76',7);
  return gradient('twilight','#231952','#a955bb')+gradient('pond','#774adb','#29296e')+
    rect(70,23,388,365,'url(#twilight)')+twinkles+(d[15]===undefined?'':moon)+
    (d[16]===undefined?'':d[16]===0?line('M257 64Q340 77 399 153','#e5ceff77',2)+at(333,105,satellite,.88,'drift'):at(300,124,comet,.93,'drift'))+
    path('M60 238Q121 145 251 211Q353 137 466 198V400H60Z','#513b96')+
    path('M40 226Q149 178 246 249Q351 194 470 240V400H43Z','#36397c')+
    path('M66 284Q239 250 454 280V400H70Z','url(#pond)')+
    (d[15]===0?line('M149 289H238M181 304H221M199 322H231M214 341H232','#fff1ac',5):'')+
    (d[14]===undefined?'':repeat(11,i=>{
      const x=d[14]===0?117+i*59%285:274+i*12,y=d[14]===0?179+i*41%118:250+((i-6)**2)*.64;
      return at(x,y,d[14]===0?dot(0,0,9,'#deff9560')+dot(0,0,4,'#fcff87'):rect(-6,-5,13,10,'#74ffeb',5),1,d[14]===0?'twinkle':'');
    }))+
    (d[17]===undefined?'':d[17]===0?line('M402 143L322 193','#ffc989',5)+star(321,193,1.4):
      at(323,292,path('M-32 4L-23-22 4-29 26-13 29 9-8 15Z','#ae88c7',cream)+dot(-10,-8,7,'#75448b')+dot(13,-3,4,'#75448b')+star(25,-24)))+
    (d[18]===undefined?'':d[18]===0?repeat(3,i=>at(126+i*23,254,rect(-3,-21,6,24,'#ffc68b')+path('M-23-12L0-72 22-12Z',i===1?'#32d195':'#65ebb4'),i===1?1.2:.79)):
      at(155,237,pony,.85,'rock'))+at(253,222,pal,.85,'drift');
}

function forest(d:Picks,pal:string) {
  const mono=d[24]===0;
  const tones = mono ? ['#faf5df','#b6bdb4','#87918c','#495d5b','#303f45'] :
    d[24]===1 ? ['#ffe3b6','#ebb574','#ff896b','#bc588c','#693b80'] : ['#d9f4b1','#8ada99','#42b985','#26796a','#1a4b50'];
  const tree = (x:number,y:number,scale:number,c:string)=>at(x,y,
    rect(-5,-119,10,120,tones[4])+dot(0,-114,36,c)+dot(-22,-84,31,c)+dot(21,-84,32,c)+
    line('M0-14V-105M-22-82L0-60 21-88',tones[4],4),scale);
  const eater = (rabbit:boolean)=>at(157,218,
    (rabbit ? rect(-21,-51,15,37,cream,8)+rect(6,-51,15,37,cream,8) :
      dot(-16,-16,11,'#c47847')+dot(16,-16,11,'#c47847'))+
    dot(0,0,26,rabbit?cream:'#eda356')+eyes(0,1)+rect(-31,19,62,9,'#ffb775')+
    (rabbit?path('M-7 21Q-20-1-24 18Q-20 24-7 21 M-8 20Q1 3 5 15Q4 23-8 20','#74ca40'):
      dot(-15,15,7,coral)+path('M-2 17Q3 6 17 12L25 7V20L17 17Q6 24-2 17','#78d6ec')));
  const bug = d[20]===0 ? repeat(4,i=>dot(i*11-17,5*Math.sin(i*2),9,i%2?'#a7e650':'#d5ee54'))+dot(21,0,3,stroke):
    path('M0 2Q-40-39-28-1Q-36 27 0 10Q35 27 28-1Q40-39 0 2Z','#ff9459',cream)+
    line('M0 11V-10M-6-15L0-8 6-15',stroke,3)+dot(-17,-5,5,'#fff48e')+dot(17,-5,5,'#fff48e');
  const music = d[22]===0?
    line('M-25-23L-12 22H17L28-29Q-12-39-25-23Z',gold,6)+repeat(5,i=>line(`M${-14+7*i}-25v43`,cream,1.8)):
    path('M-31-1H-13Q18-5 27-20V22Q16 7-13 7H-31Z',gold,'#ee8635')+
    line('M-14 0V-13 M-5 0V-13 M5 0V-13',cream,4);
  const fossil = path('M-61-15Q-45-32-21-15L-17-3H-28L-25 4H-43L-57-4Z',cream)+dot(-40,-11,5,'#b47667')+
    line('M-25-7Q-16-17 5-9Q19-6 25 5T71-10M-11-4L-20 14M6-4L-2 15M21 2L17 18',cream,5);
  const speech=d[23]===0?path('M-22-2Q-20-22 0-21T22-4Q19 11-1 8L-12 16-9 7Q-21 6-22-2',cream)+
    repeat(3,i=>dot(i*9-9,-5,2.4,stroke)):cloud(0,-3,.41,cream)+dot(-7,4,4,cream)+dot(-14,10,2,cream);
  return gradient('trees',tones[1],tones[0])+rect(70,20,390,380,'url(#trees)')+dot(254,110,41,cream)+
    path('M65 185Q185 105 260 158Q350 127 450 132V370H70Z',tones[1])+
    repeat(7,i=>tree(100+i*53,214-(i%2)*20,.54+(i%3)*.12,tones[2]))+
    tree(124,235,1.32,tones[3])+tree(379,234,1.3,tones[3])+
    path('M63 248Q140 178 230 230T465 196V410H61Z',tones[2])+
    (d[21]===undefined?path('M40 299Q271 261 479 289V400H40Z',tones[3]):
      path('M40 297Q250 260 471 290V395H40Z','#c17a5f')+path('M70 315Q223 284 449 325V370H70Z','#f0b16d')+
      path('M110 351Q253 318 434 363V395H110Z','#99475f')+(d[21]===1?at(260,328,fossil,1.31):''))+
    (d[19]===undefined?'':eater(d[19]===0))+(d[20]===undefined?'':at(170,129,bug,1.04,'drift'))+
    (d[22]===undefined?'':at(335,128,music+line('M-8-43v-16l12-3',cream,3)+dot(-13,-43,6,cream),1,'rock'))+
    (d[23]===undefined?'':at(352,235,path('M0-16Q-20-27-43-17V23Q-19 13 0 26Q25 14 43 23V-17Q17-27 0-16',cream,'#86599c',4)+
    line('M0-14V22M-31-5H-10M10-5H30M-31 4H-12M10 4H30','#ba8061',3)+at(0,-43,speech)))+
    at(256,203,pal,1,'drift');
}

function station(d:Picks,pal:string) {
  const glassJar = rect(-27,-42,54,71,'#dbfaffb8',12)+rect(-18,-47,36,6,cream)+
    (d[25]===0?path('M-17-8L3-18 17-8 17 11-2 20-17 10Z','#4da6f9',cream)+line('M-17-8L-2 1 17-8 M-2 1V18',cream,2):
      path('M-23-9Q-12-17 0-9T23-9V11Q23 24 8 24H-8Q-23 24-23 11Z','#22bced')+dot(10,3,4,cream));
  const alarm = dot(0,0,20,coral)+dot(0,0,15,cream)+line('M-9-4L0 2 6-8',stroke,3)+
    line('M-22-13L-13-20M13-20L22-13',gold,7)+line('M-30-4l-8-5m68 5 8-5',cream,3);
  const train = rect(-79,-32,151,60,'#ef594e',13)+rect(-74,-28,141,35,'#274678',8)+
    rect(-79,10,152,6,cream)+rect(-84,-37,150,7,cream)+rect(-58,-24,41,28,'#a3e2fe',4)+
    rect(-12,-24,39,28,'#a3e2fe',4)+rect(32,-24,25,28,'#aceafa',4)+
    dot(63,15,6,gold)+repeat(3,i=>dot(-53+i*47,29,10,stroke)+dot(-53+i*47,29,5,'#ccdbfa'));
  const bridge = d[28]===0 ? rect(-105,-6,210,11,'#743657')+
    repeat(5,i=>line(`M${-96+i*40} 0l20 37 20-37`,'#f56b54',6))+rect(-100,33,210,8,stroke)+
    rect(-68,40,16,43,'#ae9b9e')+rect(59,40,16,43,'#ae9b9e') :
    path('M-31-12H13L94 106H-65Z','#3b4b75')+line('M-1 8L5 28M10 44L15 63',cream,5)+
    line('M-112 49L-65 12H65L108 49','#ffe381',9)+line('M-65 12V-4H65V12M0-4V12',stroke)+
    dot(-30,-13,6,coral)+line('M-30-8V1M-38-5L-30-1-22-6M-30 1L-36 9M-30 1L-25 9',cream);
  const clock = dot(0,0,47,stroke)+dot(0,0,41,cream)+turn(dot(0,-36,2.4,stroke),12)+
    line('M0 0H20',d[29]===0?coral:stroke,d[29]===0?7:5)+line('M0 0V-29',d[29]===1?coral:stroke,d[29]===1?6:4)+
    at(0,0,line('M3 -3L-24 24',d[29]===2?coral:'#8696ad',d[29]===2?3:1.5),1,'seconds')+dot(0,0,4,stroke);
  const boarded=d[27]===0;
  return gradient('station','#845ed5','#ffb387')+rect(52,25,410,390,'url(#station)')+
    dot(267,122,57,'#ffd77f')+cloud(190,121,1.3,'#ffcee0')+cloud(358,172,1.45,'#ffe4c4')+
    ridge(147,234,.85,'#996ba5')+ridge(367,211,.86,'#bc819f')+
    path('M74 194Q157 171 300 213T442 164V408H74Z','#394173')+
    repeat(13,i=>rect(68+31*i,164+(i*47)%57,29,84,'#545791'))+
    repeat(33,i=>rect(64+i%17*23,210+Math.floor(i/17)*15,9,8,i%3===1?'#ffcc89':'#96b3ee',1))+
    rect(70,273,370,139,'#45add1')+line('M105 299h40m123 43h40m30-19h57m-211 27h48','#aff5fc',4)+
    (d[28]===undefined?'':at(262,289,bridge))+rect(73,261,363,17,'#3c355b')+rect(84,261,355,4,gold)+
    (d[25]===undefined?'':at(138,235,glassJar,.83))+
    (d[26]===undefined?'':d[26]===0?at(166,148,alarm,.9,'rock'):dot(165,130,22,gold)+cloud(147,160,.83))+
    (d[27]===undefined?'':at(257,223,train))+
    (d[29]===undefined?'':at(268,115,clock,.92))+
    (boarded?at(220,213,pal,.34):at(360,217,pal,.82,'drift'));
}

export const rocket = path('M-13 9L-23 34-13 28H13L24 34 14 9Z',coral)+
  path('M-7 23Q-17 32 0 52Q17 32 7 23Z','#ffaf43')+path('M-15 24Q-26-15 0-42Q26-15 15 24Z',cream)+
  path('M-13-23Q-7-37 0-42Q8-36 13-23Z',coral)+glass(0,-4)+rect(-17,19,34,6,'#65d7de');
export const regions = [coast,hillside,forest,station,...letterScenes];
