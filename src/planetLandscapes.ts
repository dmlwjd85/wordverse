import { type Picks, at, path, line, dot, rect, repeat, gradient, star, cloud, ridge, stroke, cream, coral, gold, twinkles, turn } from './planetShapes';

// Coordinates match the first four chapter scenes. An unchosen day leaves
// its place empty so past drawings grow without needing a stored bitmap.
const white='#fffdf6', green='#53cf87', ink='#4a3a60', wood='#a46149', sky='#8de9ff';
const pick=(n:number|undefined,a:string,b:string)=>n===undefined?'':n===0?a:b;
const oval=(x:number,y:number,rx:number,ry:number,c:string)=>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}"/>`;
const text=(x:number,y:number,t:string,s=17,c=ink)=>
  `<text x="${x}" y="${y}" font-family="sans-serif" text-anchor="middle" font-size="${s}" font-weight="bold" fill="${c}">${t}</text>`;
const heart=path('M0 19C-48-9-10-33 0-13C14-33 46-8 0 19',coral,white,2);
const bow=line('M-16 0H16M6-10L16 0 6 10',cream,5);
const arrow=(x:number,y:number,deg=0,s=1)=>at(x,y,`<g transform="rotate(${deg})">${line('M-16 0H16M6-10L16 0 6 10',ink,9)+bow}</g>`,s);
const leaf=path('M0 0Q-3-29-29-23Q-31-3 0 0M0 0Q5-29 29-23Q32 1 0 0',green,'#258672');
const seed=path('M0-13Q20-1 0 14Q-19 1 0-13','#b86a42',cream);
const drop=path('M0-18Q-21 11-1 14Q22 12 0-18','#4ccaff',white,2)+dot(-4,6,3,white);
const apple=path('M0-17C-34-34-26 27-4 20L0 19C26 33 34-30 0-17','#ff494e','#ad3659',2.5)+
  line('M0-13L-3-28',wood,4)+path('M-2-22Q2-38 17-30Q16-17-2-22',green)+oval(-10,-7,4,6,'#ffafa2');
const bloom=turn(oval(0,-14,10,14,'#ffde46'),8)+dot(0,0,11,'#fc823f')+dot(-2,-2,6,gold);
const butterfly=path('M0 0C-35-41-36 25 0 8C32 25 36-40 0 0','#ff9381',cream)+line('M0-6V9',ink,3);
const pine=(x:number,y:number,s=1,c='#358f88')=>at(x,y,rect(-4,-38,8,42,wood)+path('M-28-15L-15-43H-23L0-94L23-43H15L28-15Z',c),s);
const tree=(x:number,y:number,s=1,fruit=false)=>at(x,y,
  dot(0,-80,37,'#309473')+dot(17,-66,24,green)+dot(-17,-71,27,'#a7db56')+
  line('M0 0V-78M-15-67L0-48 16-68',wood,8)+(fruit?at(-10,-91,apple,.48)+at(20,-64,apple,.43):''),s);
const base=(id:string,a:string,b:string,hill:string,floor:string)=>
  gradient(id,a,b)+rect(70,25,380,390,`url(#${id})`)+
  path('M55 243Q173 111 293 200Q381 148 462 174V420H55Z',hill)+
  path('M51 257Q162 189 263 248T476 211V412H50Z',floor);
const sun=(x:number,y:number,s=1)=>at(x,y,dot(0,0,53,'#fff18939')+dot(0,0,36,'#fff4af'),s);
const pool=oval(260,294,139,45,'#c2fff6')+oval(260,290,134,41,'#4eaded')+
  line('M149 286h33m136 9h32m-152 12h22m64-36h38','#bcefff',4);
const flakes=repeat(30,i=>dot(100+i*83%326,50+i*47%167,i%3+1.6,white));
const scarf=path('M-21-6Q0 1 24-7L28 4L14 7L20 29L8 33L3 8L-23 5Z','#ed405e','#a53354')+line('M10 22l6-2',gold,4);
const snowman=(withScarf=true)=>dot(0,7,38,white)+dot(0,7,36,'#e0f3ff')+dot(-3,-34,29,white)+
  dot(-14,-39,3,ink)+dot(6,-39,3,ink)+line('M-11-25Q-3-18 5-25',ink,2.5)+
  path('M-3-35L-25-30-3-28Z','#ff813e')+dot(0,9,3,stroke)+dot(0,21,3,stroke)+
  path('M-36-55Q-31-88 12-72L23-57Z','#568afa')+dot(-21,-74,8,white)+
  (withScarf?at(0,-7,scarf,1.14):'');
const letter=rect(-30,-19,60,38,cream,5)+line('M-28-16L0 5 28-16','#f6b474',3)+at(0,4,heart,.48);
const swirl=line('M-32 0H6Q21 0 20-10T9-10M-22 10H24Q39 10 39-1',white,4);
const waves=line('M-4-8Q4 0-4 8M3-16Q20 0 3 16M12-24Q38 0 12 24',gold,4);
const bead=dot(0,0,8,'#262447')+dot(-2,-2,2,white);
const dial=dot(0,0,24,ink)+dot(0,0,20,cream)+line('M-12 0H0V-16',ink,4);
const storyPal=(x:number,y:number,pal:string,s=.78)=>at(x,y,pal,s,'drift');

function snow(d:Picks,pal:string) {
  return base('frost','#4661cd','#ffddda','#8ebce4',d[35]===1?'#8dda94':'#e1f0ff')+
    sun(342,139,.77)+pine(368,242,1.1,'#5283af')+pine(399,226,.7)+
    pick(d[36],ridge(195,221,1.24,'#748ad3'),ridge(206,221,1.79,'#5659a7')+cloud(195,135,.8))+
    pick(d[32],at(0,0,flakes,1,'shower'),cloud(362,174,.67)+cloud(394,191,.52)+cloud(351,193,.9))+
    pick(d[31],oval(257,299,114,34,'#59c9f3')+line('M170 296h44m64 9h35',white,4),at(258,313,letter,1.1)+
      at(275,300,rect(-9,-8,18,18,sky)+path('M-6 1L0-6V1ZM-8 3H8L4 7H-4Z',wood)))+
    pick(d[34],repeat(5,i=>oval(137+14*i,250+8*i+(i%2)*8,6,4,'#6283ab')),
      oval(198,332,48,19,'#765981')+repeat(3,i=>oval(181+16*i,332+i%2*5,5,3,cream)))+
    pick(d[35],at(336,226,snowman(false),.94),at(336,226,snowman(false),.94)+at(376,265,leaf,.7))+
    storyPal(191,223,pal,.9)+pick(d[37],at(191,240,scarf),at(337,223,scarf)+path('M326 226L337 211 350 226 337 238Z','#36d4ee',white))+
    pick(d[33],at(253,248,seed+line('M-17-7Q-26 0-17 7M17-7Q26 0 17 7',ink,3),1,'rock'),
      oval(254,274,38,10,white)+oval(254,274,30,7,'#55bff4')+at(254,270,seed))+
    pick(d[38],at(142,161,dot(0,0,17,stroke)+line('M-4-6V6M4-6V6',white,4)),
      line('M122 164V142L150 134V156',gold,5)+dot(116,164,7,gold)+dot(144,156,7,gold))+
    pick(d[39],at(341,299,letter,.63),at(341,299,letter,.63)+star(341,299,1.6))+
    pick(d[40],cloud(278,111,.96)+at(278,94,bloom,.75),at(281,99,butterfly,1.15,'rock'));
}

const thermometer=rect(-6,-49,12,54,white,5)+dot(0,0,12,cream)+dot(0,0,8,coral)+line('M0 0V-36',coral,5);
const channel=path('M117 214Q178 236 163 286L190 301Q208 249 159 210Z',sky,white);
function garden(d:Picks,pal:string) {
  const shoot = line('M0 0V-34','#14785e',6)+at(0,-26,leaf,.9);
  return base('shoot','#4183e9','#fdf3b1','#83c875','#bfe881')+cloud(328,121,1.27)+
    pick(d[46],sun(242,112,1.1)+at(242,112,turn(line('M0-42V-58',cream,4),12),1,'turn'),at(242,140,thermometer,1.26))+
    pick(d[41],tree(155,231,1.1),rect(145,142,20,88,cream)+at(154,154,turn(path('M-3 0L-15-38 6-50 4 0',coral,cream),4),1,'turn')+dot(154,154,8,gold))+
    pick(d[42],channel,channel+at(166,240,dot(0,0,27,wood)+turn(line('M0 0V-35',gold,6),8)+dot(0,0,7,cream),1,'turn'))+
    oval(257,293,83,28,'#a46045')+at(255,283,seed,.8)+
    pick(d[47],line('M196 286l10 9-8 9m9-10 20-1m42 15 10-12-7-10','#633c45',4),at(219,301,leaf,.55)+at(284,305,leaf,.49))+
    pick(d[44],at(257,280,shoot,1.26),at(257,280,shoot,.78)+rect(278,269,8,17,cream)+path('M266 270Q283 234 298 270Z',coral))+
    at(356,224,snowman(),.86)+line('M336 226L310 207',wood,5)+
    pick(d[45],arrow(219,202,-90,.74)+arrow(235,322,90,.74),at(224,195,drop,.8,'drift'))+
    pick(d[49],at(310,227,drop,.78,'drift'),arrow(300,176,-90,.8)+arrow(317,159,-90,.54))+
    pick(d[50],arrow(312,263,150,.86),line('M319 252Q326 274 285 283L257 293','#63dcff',9))+
    pick(d[48],oval(265,343,83,22,'#90dff2')+line('M236 347l18-12m-7 15 21-14',white,4),
      oval(265,343,83,22,'#3385d2')+rect(218,336,37,12,cream)+rect(280,340,42,11,white))+
    storyPal(d[43]===0?210:252,d[43]===0?258:168,pal,.72)+pick(d[43],at(195,213,heart,.6),at(149,276,thermometer,.86));
}

function mirror(d:Picks,pal:string) {
  return base('mirror',d[51]===1?'#da4e91':'#836cdc',d[51]===1?'#ffaf57':'#ffdd98','#7a6cb0','#77d6ad')+
    pick(d[51],sun(197,177,.88)+ridge(196,223,.78,'#7067b0'),cloud(206,134,.92,'#ffac68')+cloud(317,103,1.2,'#ffc46b'))+
    pick(d[54],sun(267,100,.93),at(269,113,turn(line('M0-16V-27',white,5),8))+star(269,113,1.3))+
    pick(d[60],tree(382,241,1.05)+tree(124,242,.86),at(372,195,horse(false),.6))+
    pool+pick(d[56],oval(189,286,41,13,'#a3ebff')+oval(189,286,35,9,'#4eaded'),at(168,304,scarf,.77))+
    (d[56]===undefined?at(335,231,snowman(false),.79):'')+
    pick(d[55],line('M263 249V187','#34805b',7)+at(263,223,leaf)+at(263,180,bloom,1.04),
      line('M263 249V187','#34805b',7)+at(263,180,bloom+turn(dot(0,-23,4,coral),8),1.24))+
    pick(d[57],line('M260 210L284 280',cream),line('M263 210Q329 222 284 280',cream))+
    pick(d[58],at(281,295,bloom,.82)+line('M253 291h46m-32 10h39',white,3),
      rect(257,265,60,60,cream)+at(286,294,bloom,.8)+line('M304 317L325 271',wood,6))+
    storyPal(175,224,pal,.83)+pick(d[52],at(216,234,scarf,.85),at(172,183,heart,.94,'twinkle'))+
    pick(d[53],star(331,163,2.1),at(332,164,dial,.9))+
    pick(d[59],at(337,277,letter,.97),rect(313,245,50,59,cream)+line('M319 248v53',coral,4))+
    (d[59]===undefined?'':at(339,269,snowman(),.38));
}
function dream(d:Picks,pal:string) {
  const trunk=line('M257 276Q236 169 274 82M254 180L190 126M260 145L331 119','#543756',22);
  const branch=line('M0 0L83-10M59-8L74-24',wood,11)+
    pick(d[66],at(45,-7,scarf)+at(45,-6,heart,.43),at(45,-7,scarf)+star(46,-4,0.8));
  return base('dream','#162d71','#a079c9','#2c6276','#349783')+twinkles+
    pick(d[64],rect(143,262,46,33,'#eb8854')+line('M155 262v-9h19v9',cream),sun(332,154,.65)+line('M314 174L283 284L396 280L352 176Z','#fffbcd44',15))+
    pick(d[67],line('M134 158v71',cream,4)+path('M134 153L195 147 195 165 134 179Z',coral)+line('M153 155v17m16-19v15',cream,8),
      at(159,156,swirl)+line('M124 175q13-11 25 0t25 0 25 0',sky,5))+
    trunk+pick(d[61],at(276,86,leaf,.8),at(275,72,dot(0,0,17,gold)+dot(6,-4,3,ink)+path('M15-5L26 1 15 6Z',coral)))+
    pick(d[65],dot(251,190,13,gold)+dot(251,190,6,wood),arrow(249,188,-16))+
    (d[70]===undefined?at(258,185,branch,1,d[68]===0?'rock':''):at(213,325,branch,1.13))+
    pick(d[68],at(351,132,swirl,.83,'drift'),at(357,144,oval(0,0,30,14,'#fff9dd66')+line('M-16 0H16',cream)))+
    pick(d[70],oval(251,344,69,6,'#393c5866'),rect(247,192,23,23,cream)+line('M253 203h11m-5-5v11',coral,4))+
    storyPal(186,225,pal,.75)+pick(d[69],at(0,0,repeat(29,i=>line(`M${103+i*47%307} ${80+i*31%144}l-10 19`,'#bce6fc',2)),1,'shower'),
      path('M160 238L143 271Q186 283 229 271L213 238Z',gold)+path('M151 217Q184 155 222 217Q188 198 151 217',gold))+
    pick(d[62],rect(320,244,10,54,wood)+rect(292,214,66,41,cream)+at(326,248,leaf,.76),
      rect(320,244,10,54,wood)+rect(292,214,66,41,cream)+path('M309 231L325 218 341 231 325 250Z','#5adaed',ink))+
    pick(d[63],text(369,255,'꿈',25,cream),rect(284,261,117,25,cream,7)+text(343,279,'숲 밖을 달리고 싶어.',12));
}

function horse(eyesOn=true,saddle=false) {
  return line('M-32 4L-37 37M-14 5L-18 39M15 6L12 39M31 4L36 38',wood,10)+
    path('M-41-10Q-67-35-64 20L-51 8Z',coral)+
    path('M-42 4Q-50-24-28-20L9-19 16-53 14-64 32-54 44-50 59-32Q62-12 39-23L39 4Q37 21 4 16H-26Z','#d48a55','#844357',3)+
    path('M14-55Q-3-55-13-23L4-31-4-17 15-21 24-54Z','#ed4557')+
    (saddle?rect(-25,-21,33,24,cream)+rect(-21,-19,26,17,wood):'')+
    (eyesOn?at(35,-40,bead,.69):'')+dot(51,-31,2,ink)+
    line('M-39 37h6m12 2h6m24 0h6m18-1h5',ink,6);
}
function shop(d:Picks,pal:string) {
  return gradient('shop','#6f416b','#ffbe88')+rect(70,20,380,380,'url(#shop)')+
    repeat(10,i=>rect(80+i*39,43,34,203,'#ffd08a25'))+rect(151,82,90,104,wood)+
    rect(158,90,76,86,'#80c9e7')+cloud(199,133,.72)+line('M196 86V183M156 138H236',cream,6)+
    rect(62,248,410,144,'#bb6952')+rect(70,242,381,19,'#f6bf73')+
    pick(d[71],line('M210 232l84-8',wood,15)+line('M247 223l7 12 7-13',coral,6),
      rect(202,204,91,40,cream)+line('M214 234l54-17',wood)+line('M246 233l42-36',gold,7))+
    pick(d[72],arrow(169,303,90),at(168,304,path('M0-20Q-32 0 0 19Q30 0 0-20',gold)+line('M0-10V26',wood)))+
    pick(d[73],at(191,131,heart),at(190,131,letter,.87))+
    pick(d[74],repeat(3,i=>rect(306,225-i*15,76,13,'#e79d5a',4)+dot(369,232-i*15,4,wood)),
      rect(291,84,80,71,cream)+at(329,128,horse(),.56))+
    pick(d[75],line('M135 180L147 227',gold,10)+line('M118 185L154 175',ink,16),
      line('M122 239V192H145V236M122 210H145','#ffcd88',7))+
    pick(d[76],line('M204 229l-9-8 6-10-9-11m97 32 9-9-5-12 8-9',gold,4),at(285,209,waves,.87))+
    pick(d[77],cloud(265,122,.89)+at(267,106,horse(),.48),repeat(4,i=>oval(221+i*21,138-i*8,6,9,ink)))+
    storyPal(172,218,pal,.6)+pick(d[78],storyPal(345,188,pal,.65),star(145,201,1.3)+star(205,187,1.2))+
    pick(d[79],repeat(3,i=>dot(308+24*i,297,15,[coral,gold,sky][i])),line('M301 324L356 276',cream,7)+path('M306 316Q306 334 284 333Q283 321 306 316',coral))+
    pick(d[80],at(227,304,bead,1.6)+at(262,304,bead,1.6),rect(190,290,105,35,cream)+text(241,316,'1 + 1 = 2',22)+at(218,338,bead)+at(262,338,bead));
}

function meadow(d:Picks,pal:string) {
  return base('meadow','#4291de','#fcebad','#60bc91','#a6dc70')+sun(308,111,.9)+cloud(181,146,1.18)+
    pick(d[84],line('M328 239v-89h42v89',wood,9)+repeat(6,i=>dot(301+i*11,249,3,cream)),
      rect(327,147,51,93,cream)+path('M327 148L309 160V246L327 239Z',wood))+
    pick(d[85],path('M354 235Q290 297 91 287L103 323Q319 323 364 235Z','#60bfe5'),
      repeat(13,i=>at(125+20*i,305+(i%2)*6,leaf,.39)))+
    pick(d[86],repeat(7,i=>at(162+i*30,329+i%3*8,bloom,.44)),path('M283 327L322 276 375 327Z','#ff875a',cream)+path('M298 327L321 296 339 327Z',ink))+
    pick(d[87],tree(146,249,1.05)+tree(186,234,.8),tree(146,249,1.08,true))+
    pick(d[88],tree(120,266,.43),at(182,166,heart,.84,'twinkle'))+
    (d[81]===undefined?'':at(253,232,horse(true,d[81]===1),1.05,d[83]===1?'rock':''))+
    pick(d[82],repeat(4,i=>dot([214,235,266,291][i],285,5,ink)),rect(215,278,78,25,cream)+text(254,297,'2 + 2 = 4',16))+
    storyPal(240,d[83]===undefined?155:182,pal,.68)+pick(d[83],arrow(189,211,-90,.76)+arrow(189,250,90,.76),line('M187 267Q245 282 312 266',wood,6))+
    pick(d[89],at(330,268,apple,.9),at(332,271,at(-10,0,apple,.68)+dot(14,0,13,gold)+rect(-29,2,58,20,wood,6)))+
    pick(d[90],rect(193,77,76,57,cream)+at(231,110,horse(),.48),
      rect(202,80,71,48,cream)+line('M207 118Q232 87 248 109L267 90',green,4)+star(265,90,0.9));
}
function rabbit(down:boolean) {
  return (down?oval(-32,4,11,30,cream)+oval(32,4,11,30,cream)+oval(33,5,5,21,'#ffadb1')+oval(-33,5,5,21,'#ffadb1'):
    rect(-24,-68,18,53,white,9)+rect(6,-68,18,53,white,9)+rect(-18,-61,7,36,'#ffb4ba')+rect(11,-61,7,36,'#ffb4ba'))+
    oval(0,29,24,25,white)+dot(0,0,30,white)+dot(-11,-2,3,ink)+dot(11,-2,3,ink)+
    oval(0,6,4,3,coral)+line(down?'M-6 15Q0 9 6 15':'M-6 13H6',ink,2)+
    rect(-33,28,36,23,'#48bfcb')+line('M-33 40l-19-12','#48bfcb',7)+dot(-16,26,6,white);
}
function carrots(d:Picks,pal:string) {
  const fruit=apple+pick(d[99],line('M-21 3Q-17 22-4 18M6 17Q18 19 22-4',cream,3),star(-9,-8,1.4));
  const carrot=path('M-13 0Q0-8 13 0Q8 34 0 43Q-10 33-13 0','#ff9043',cream)+at(0,-2,leaf,.68);
  return base('carrot','#ed84a1','#ffe694','#8ab369','#e6d273')+
    sun(234,100,.87)+tree(381,216,1.06,true)+tree(136,215,.9,true)+
    repeat(12,i=>rect(80+32*i,175,17,67,'#d58c56',7))+rect(70,186,380,10,'#ffd196')+
    pick(d[91],at(144,160,apple,.9),at(144,160,apple,.9)+arrow(147,207,90,.78))+
    pick(d[92],arrow(225,193,-45,.82),arrow(225,193,135,.82))+
    oval(262,311,134,51,'#a46042')+oval(257,303,129,46,'#d98f58')+
    pick(d[94],at(247,295,carrot),at(247,295,leaf,.94)+rect(237,284,22,15,cream)+line('M248 286v9m-5-4h10',coral,3))+
    pick(d[96],at(331,300,rabbit(false),.66),at(307,296,carrot,.76)+at(341,284,carrot,1.1))+
    storyPal(173,242,pal,.92)+
    pick(d[93],at(197,288,turn(line('M0 10V21',gold,5),8)),at(172,264,heart,.74,'twinkle'))+
    (d[99]!==undefined && d[97]===undefined?at(227,250,fruit,.94):'')+
    (d[95]===undefined && d[100]===undefined?'':at(348,215,rabbit(d[100]!==undefined),1.08,d[100]===0?'droop':''))+
    pick(d[95],repeat(6,i=>dot(314-i*19,209+3*i,3,white)),arrow(320,262,140,.73))+
    pick(d[97],at(227,250,fruit,.94),at(227,250,fruit+at(2,-20,leaf,.61),.86))+
    pick(d[98],cloud(300,131,1.14)+text(300,121,'미안해',20),cloud(300,131,1.14)+at(300,116,apple,.77))+
    pick(d[100],arrow(391,214,90,.72),at(392,165,heart,.9,'twinkle'));
}
export const letterScenes = [snow,garden,mirror,dream,shop,meadow,carrots];
export { apple, bloom, arrow, dial, drop, heart, horse, leaf, letter, oval, pine, rabbit, snowman, sun, swirl, text, tree, waves };
