import { type Picks, at, path, line, dot, rect, repeat, gradient, star, cloud, ridge, stroke, cream, coral, gold, twinkles, turn, glass, eyes } from './planetShapes';
import { apple, bloom, arrow, dial, drop, heart, horse, leaf, letter, oval, pine, rabbit, sun, swirl, text, tree, waves } from './planetLandscapes';
import { districts, planets } from './planetStory';

const white='#fffdf2',mint='#89efc8',blue='#63ceff',night='#2e336a',red='#fa617e',honey='#ffac45';
const g=(s:string,a:number)=>`<g transform="rotate(${a})">${s}</g>`;
const pool=oval(0,1,26,17,'#218bce')+line('M-17-3h15m3 7h17',white,3);
const ripple=repeat(3,i=>`<ellipse rx="${7+i*10}" ry="${4+i*6}" fill="none" stroke="${blue}" stroke-width="3.5"/>`);
const moon=dot(0,0,23,cream)+dot(-7,-4,7,'#edd0aa')+dot(8,12,4,'#f2d7ae');
const globe=dot(0,0,24,'#67bfff')+path('M-22-7Q-17-23 3-23L-5-9 6-4-5 8-1 18-12 14-18-2Z',mint)+path('M22-8L11-2 16 14Q27 5 22-8',mint);
const plane=path('M-29 3L-18-15-11-14-7-5 23-4Q35-3 23 6H-25Z',white,night,2)+path('M-9 2L12-20 20-17 9 2 15 17 6 18Z',coral)+dot(20,0,2,night);
const boat=path('M-29 7H28L17 20H-17Z',red,white)+line('M-2 6V-25',cream,3)+path('M2-24L24 3H2Z',gold)+path('M-6-16V3H-23Z',white);
const sub=rect(-24,-13,50,28,gold,14)+path('M-23-4L-34-12V12L-23 6Z',coral)+line('M-6-12V-22H6',honey,5)+glass(-7,0)+glass(13,0);
const fish=path('M-16-4L-31-17V17L-16 6Q-4 28 24 2Q4-23-16-4','#5ee5ea',cream)+dot(11,-1,3,night)+line('M-6-5l6 5-7 5',white,2);
const whale=path('M-27 1Q-48 7-51-9L-62-20-45-16-34-26-37-8Q-32-4-26-9Q-16-37 20-26C49-19 50 21 13 26Q-21 30-27 1','#5d9cf6',cream)+path('M-24 10Q10 20 39 6Q13 41-24 10','#d7ffff')+eyes(17,-1)+line('M-2-31q-3-13-14-8m16 8q5-14 13-9',blue,4);
const mountain=ridge(0,25,.58,'#787ad7');
const stone=path('M-25 8L-16-16 3-22 22-6 24 14 3 22-16 17Z','#9689ca',cream)+dot(6,4,9,'#564a91')+dot(-10,-9,4,'#665795');
const jewel=path('M-24-5L-12-19H12L24-5 0 23Z','#56c9fa',cream)+path('M-23-6H23L8-17H-9Z',mint)+path('M-11-5H10L0 21Z','#7584fb')+star(11,-16,.7);
const fossil=oval(0,0,26,22,'#c78063')+path('M-14 11Q-32-19 0-18Q30-18 14 11L10 17H-12Z','#ffe2b0')+line('M0 11V-12M-5 12L-15-7M6 12L15-7','#e09a78',3);
const sunIcon=sun(0,0,.42)+turn(line('M0-19V-24',honey,4),8);
const starRock=path('M-16 0Q1-17 27-25L10-10 29-12 2 9Z','#ffad71')+star(-10,7,1.65);
const book=path('M0-14Q-10-25-27-19V17Q-9 12 0 20Q10 12 27 17V-19Q9-24 0-14',cream,'#e6a57d',2)+line('M0-12V16M-19-9h11m-11 8h11M8-9h11M8-1h11','#906490',2.6);
const pencil=g(rect(-6,-21,12,35,gold)+rect(-6,-24,12,8,red)+path('M-6 14L0 25 6 14Z',cream),37);
const note=path('M-13 10V-15L18-22V5H13V-11L-8-5V10Z',gold)+oval(-16,10,9,7,cream)+oval(11,6,9,7,cream);
const drum=rect(-23,-11,46,28,red)+line('M-22-8l10 22L0-8 11 14 10-22',gold,4)+oval(0,-11,24,9,cream)+line('M-8-16l-14-12M7-15l16-13','#ae694d',4);
const lamp=dot(0,-4,17,gold)+line('M-6-3L-1 12 5-3',white,3)+rect(-8,11,16,11,cream)+turn(line('M0-25V-28',cream),6);
const sprout=rect(-3,-8,6,28,mint)+at(0,5,leaf,.96)+oval(1,19,17,5,'#cb8456');
const house=rect(-20,-4,40,27,cream)+path('M-26-2L0-24 26-2Z',red)+rect(-4,6,10,17,'#7366cf')+rect(-14,2,7,7,blue);
const station=rect(-23,-16,46,29,red,8)+rect(-19,-12,38,16,cream)+line('M0-11V3',coral,3)+dot(-12,14,6,night)+dot(12,14,6,night);
const homeTown=house+at(-17,5,house,.61);
const city=rect(-22,-6,13,27,'#73aef8')+rect(-8,-24,17,45,'#6962ca')+rect(10,-12,13,33,'#9b91ef')+repeat(4,i=>rect(-3,-19+i*10,7,6,gold));
const tap=path('M-25 5V-11H16V-1H-14V5Z','#96d2f0',cream)+line('M0-10V-20M-9-20H9',coral,5)+at(-19,15,drop,.48);
const pin=path('M0 24Q-38-22 0-25Q38-22 0 24',coral,cream)+dot(0,-7,9,white);
const road=path('M-6-21H6L26 21H-26Z','#64679c',cream)+line('M0-16v9m0 9v12',white,3);
const rail=line('M-10-20L-22 23M10-20L22 23',cream,4)+repeat(5,i=>line(`M${-11-i*3} ${-18+i*9}h${22+i*6}`,honey,3));
const bridge=line('M-28-6H28M-20-4V18M20-4V18M-19 7Q0-11 19 7',coral,6)+line('M-28 20h56',blue,4);
const ticket=rect(-26,-13,52,28,gold,4)+line('M10-9V9M-19-4h18M-19 4h10',night,3);
const flag=path('M-14-23H18L11-14 19-4H-14Z',red,cream)+line('M-15-23V20',white,3);
const photo=rect(-24,-20,48,41,cream)+rect(-20,-16,40,28,blue)+dot(7,-9,5,gold)+path('M-20 10L-6-7 5 3 11-1 20 11Z','#44ac89');
const glassLens=dot(-5,-5,18,white)+dot(-5,-5,14,'#77ccfc')+line('M8 9l15 15',gold,7)+star(-7,-7,.84);
const saturn=dot(0,0,19,'#ed9d77')+g(oval(0,3,31,6,'#fadc93')+oval(0,-2,23,4,'#ed9d77'),-25);
const wheel=dot(0,0,24,'#854b42')+dot(0,0,19,'#ffca79')+turn(line('M0-21V0','#955045',5),7)+dot(0,0,5,cream);
const fan=turn(path('M-4-5L-9-23 7-26 3-4Z',cream),4)+dot(0,0,7,red);
const heartTalk=path('M-24-20H24V11H-2L-15 23V11H-24Z',cream)+at(0,-4,heart,.62);
const hands=rect(-14,-8,29,31,'#ffb084',10)+repeat(4,i=>rect(-14+7*i,-16-(i%3)*4,6,26,'#ffbe86',3))+line('M-8 17L-21 0','#ffbe86',9)+star(21,-14,.85);
const boots=path('M-20-20H-4V5H9Q22 6 22 19H-20Z',gold,cream)+line('M-20-13H-4M-20 17H21',coral,4);
const umbrella=path('M-27 0Q0-42 27 0Z',gold,cream)+line('M0 0V14Q0 24 12 15',white,4);
const eye=path('M-27 0Q0-30 27 0Q0 30-27 0Z',cream)+dot(0,0,11,stroke)+dot(4,-3,4,white);
const stage=rect(-25,-20,50,38,night)+path('M-25-21H25V18L14-3 21-16H-21L-14-3-25 18Z',red)+star(0,-1,1.2);
const spark=star(0,-2,2.2)+star(19,11,.73);
const battery=rect(-12,-18,24,39,mint)+rect(-6,-23,12,7,white)+line('M-7-8H7M0-14V-2M-6 12H6',stroke,3);
const bolt=path('M0-24L-17 5H-3L-8 23 18-6H5L15-24Z',gold,cream);
const lines=repeat(3,i=>line(`M-22 ${i*12-12}q10 -9 20 0t22 0`,blue,4));
const wind=at(0,0,swirl,.68);
const letterTile=(word:string)=>rect(-20,-21,40,42,cream,6)+text(0,9,word,25,inkColor);
const inkColor='#5b3b80';
const amethyst=path('M0-25L16-8 10 19H-10L-16-8Z','#c19cff',white)+line('M0-18V14',cream);
const hourglass=path('M-15-20H15L2 0 15 20H-15L-2 0Z',gold,white);
const marks: Record<string,string>={};
const add=(words:string,shape:string)=>words.split(' ').forEach(w=>{marks[w]=shape;});
add('단어',letterTile('말'));add('수어 수동',hands);
add('기억',photo+at(16,13,heart,.64));add('상상',cloud(0,7,.57)+star(0,-4,1));
add('일기 기록 독서 도서',book);add('시간',hourglass);add('일출 정오',sunIcon);
add('안심',heart+star(15,-11,.9));add('심장 우정',heart);add('사과/사과하다 부탁',heartTalk);
add('과오',line('M-13-13L13 13M-13 13L13-13',red,9));add('방법',lamp);add('식물 생장',sprout);
add('성장 상승',arrow(0,0,-90));add('자연 수목',tree(0,22,.42));
add('목마',at(0,3,horse(),.44));add('목재',repeat(3,i=>rect(-20,-16+i*13,41,10,'#d78e52')));
add('의태',at(0,7,leaf,.8));add('위장',at(0,7,leaf,.9)+eyes(0,0));
add('곤충',repeat(4,i=>dot(-18+i*12,0,8,mint))+eyes(13,0));
add('성충',path('M0 0Q-28-30-23-4Q-21 28 0 6Q25 24 23-6Q24-30 0 0',red,cream)+line('M0-8V12',gold,4));
add('식사',path('M-24 0H24Q0 40-24 0',coral)+oval(0,-3,24,9,white));add('간식',dot(0,0,19,honey)+dot(-8,5,4,'#854b42')+dot(6,-7,4,'#854b42'));
add('호출 음성 음파',waves);add('신호',flag);add('사과/모래 과실',apple);add('개수',repeat(3,i=>dot(i*16-16,0,6,cream)));
add('식목',pine(0,24,.52));add('기차 열차 차량',station);add('차표',ticket);add('여행',at(0,0,globe,.82)+at(16,-12,pin,.56));
add('편지',letter);add('시계 시각',dial);add('초침',dial+line('M0 0L15 11',red,3));add('분침',dial+line('M0 0V-18',red,4));
add('차창 창문 화면 사진 영상',photo);add('승차',station+arrow(0,0,0,.78));add('승객 독자 주인',dot(0,0,21,'#ffb896')+eyes(0,0));
add('고향 귀가',house);add('지도',photo+at(2,-4,pin,.62));add('방향',arrow(0,0,-29));
add('직선 수평',line('M-24 0H24',cream,5));add('간격',line('M-20-15V15M20-15V15M-21 0H21',cream,4));
add('철로',rail);add('교각',line('M-18-18V20M18-18V20M-24-15H24',coral,8));add('철교 육교',bridge);
add('육로 도로',road);add('수로',lines);add('시선',eye);add('선박 승선',boat);add('항해',boat+line('M-27 23h54',blue,4));
add('항구',at(-7,0,boat,.75)+at(20,-5,flag,.66));add('항로',repeat(5,i=>dot(-23+i*11,11*Math.sin(i*1.55),4,cream)));
add('등대',path('M-14 22L-7-13H7L14 22Z',white)+rect(-10,-18,20,12,gold)+rect(-10,-1,20,9,red)+path('M-13-18L0-27 13-18Z',red));
add('비행 항공',plane);add('고공 상공 공중',cloud(0,5,.58));add('이륙',g(plane,-32));add('착륙',g(plane,26));
add('고도',mountain);add('속도',wind);add('도착',pin);add('하차',station+arrow(0,0,180,.78));
add('부모',at(-10,3,heart,.78)+at(14,-8,heart,.58));add('종착',flag);add('귀환',arrow(0,0,180));add('귀향',homeTown);
add('파도 해양 유수 해수',lines);add('해저',at(0,5,fossil,.76)+line('M-21-18H21',blue,3));
add('산중 고산',mountain);add('해무',cloud(0,3,.57)+line('M-18 14H16',white,3));add('지열',g(lines,90));
add('장화',boots);add('해안',line('M-24 10H24',blue,5)+at(0,-6,sunIcon,.66));add('암석 낙석 물체',stone);
add('발견',spark);add('연구',glassLens);add('지층 지각',repeat(3,i=>rect(-24,-15+i*12,48,10,[honey,red,cream][i])));
const dino=path('M-28-2Q-18 4-12-6Q-7-14 5-10L9-19Q10-27 23-21L28-13Q26-8 16-11L13 7L15 18H6L3 9H-4L-6 18H-15L-14 6Q-26 5-28-2Z',mint,cream,2)+dot(17,-17,2,night)+path('M-11-7L-9-16-3-11 2-20 5-10Z',gold);
add('공룡',dino);add('암벽',mountain+at(0,2,stone,.68));add('비밀',jewel);
add('화석',fossil);add('표면',oval(0,0,25,13,blue)+line('M-18-3H19',white));add('곡선',line('M-23 9Q-4-28 24 8',cream,5));
add('생물 유영',fish);add('수영',fish+line('M-22 19H21',blue));add('수건',rect(-21,-15,42,30,blue)+line('M-15-15V15',cream,4));
add('중심',ripple+dot(0,0,6,red));add('지표 지면 지상',line('M-24 14H24',honey,7)+at(0,2,leaf,.59));
add('광물 수정',amethyst);add('보물',rect(-23,-14,46,33,honey)+rect(-25,-16,50,13,'#854b42')+star(0,1,1.2));
add('보석',jewel);add('천연 공원',at(0,2,bloom,.86));add('연필 작가',pencil);add('필통',ticket+at(0,-4,pencil,.8));
add('급류',g(lines,-24));add('수도/물',tap);add('수도/머리',city+star(15,-20,1));add('도시',city);
add('변화',g(fan,30));add('액체 정수',drop);add('상류',mountain+at(1,11,drop,.62));add('수온 기온',rect(-5,-21,10,34,cream)+dot(0,13,10,red)+line('M0-9V11',red,5));
add('수차',wheel);add('풍차',fan);add('수력',wheel+at(0,0,drop,.85));add('전기 전류',bolt);add('하류',lines+arrow(0,1,32));
add('호수',pool);add('수면',oval(0,7,28,15,'#218bce')+at(0,6,ripple,.92)+at(0,-13,drop,.78));
add('증발',g(lines,90)+arrow(0,-4,-90,.8));add('공기 기류',wind);add('기체',repeat(5,i=>dot(i*8-17,Math.sin(i*2)*11,6,blue)));
add('중력',globe+arrow(0,0,90));add('낙하 하강',arrow(0,0,90));add('우산',umbrella);add('강우',at(-11,4,drop,.72)+at(13,-5,drop,.78));
add('우비',path('M-11-18L0-25 11-18 25 17H-25Z',gold)+dot(0,-9,9,white));
add('물질',repeat(3,i=>dot(-15+i*14,4-i%2*14,9,honey)));add('지하',arrow(0,0,90)+line('M-20-20H20',honey,5));
add('점등 전등',lamp);add('수중',fish+line('M-22-18H21',blue));add('수상',boat);add('박수',at(-8,1,hands,.76)+at(11,7,hands,.69));
add('잠수',g(fish,39));add('잠항',sub);add('해초',sprout);add('심해',at(0,0,sub,.7)+line('M-23-19H23',blue));add('정전 무음 침묵',line('M-16 0H16',cream,6));
add('전지',battery);add('전구',lamp+dot(0,-5,7,white));add('발광',fish+star(1,-10,1.44));add('야광',at(0,0,stone,.78)+star(9,-11,1.14));
add('동물',at(0,0,whale,.54));add('진동',line('M-27 0h9l6-13 7 28L3-23 9 12 15-1h12',gold,4));add('화음',note+at(-17,-10,note,.52));
add('음색',note+star(-16,-14,.88));add('월광',moon);add('월출',moon+line('M-28 11H28',blue,6));
add('반사',g(spark,37));add('야경',city+at(10,-11,moon,.52));add('공연 무대',stage);add('박자',repeat(4,i=>rect(i*12-22,-9-i%2*8,8,18+i%2*16,gold)));
add('동시',at(-12,0,dial,.57)+at(14,0,dial,.56));add('언어',heartTalk);add('문자',letterTile('수'));add('발음',letterTile('아'));
add('악기',drum);add('파동',ripple);add('발성',waves);add('동작',hands);
add('현악',path('M-21-17H21L-10 21Z',honey)+line('M-14-17L-9 17M-4-17V9M6-17V0',white,3));
add('관악',path('M-26-4H0L22-20V20L0 4H-26Z',gold,cream));add('연주 음악 음표',note);add('시작 출발',flag);
add('유성',starRock);add('혜성',g(starRock,30)+dot(-11,0,11,white));add('낙엽',path('M0-24Q-35 3 0 20Q35 3 0-24',gold)+line('M0-12V24','#854b42',3));
add('색채',repeat(3,i=>dot(-15+i*15,4-i%2*10,11,[red,honey,blue][i])));add('안전',path('M0-23L21-13Q22 11 0 22Q-22 12-21-13Z',mint)+line('M-10 0L-2 9 12-9',stroke,4));
add('모자',oval(0,0,20,18,coral)+rect(-27,8,54,8,cream));add('천문',glassLens+star(-4,-6,1.2));add('천체',saturn);
add('순간',spark);add('초원',at(0,9,leaf,.81)+at(0,-7,bloom,.61));add('운석',stone+star(5,-12,1.13));add('우주',saturn+star(16,-18,.96));add('지구',globe);
add('연결',line('M-18 11L0-14 20 8',white)+star(-18,11,.88)+star(0,-14,1)+star(20,8,.88));add('이탈',arrow(0,-6,-42));
add('서점',house+at(0,8,book,.58));add('건물',city);add('출입',house+arrow(0,3,180,.7));add('입구',arrow(0,0));
add('서가',repeat(4,i=>rect(-24+i*12,-18,10,36,[coral,gold,blue,mint][i])));add('사서',book+star(0,-12,1.34));
add('서문',book+pencil);add('무색',rect(-19,-22,38,44,white));add('낭독',book+at(15,-8,waves,.56));add('묵독',book);
add('야반',moon+star(19,-16,.9));add('채색',pencil+line('M-20 19H13',red,5));add('위성',saturn);add('행성',saturn);add('월면',moon);add('성운',cloud(0,0,.57,'#e1a5ff')+spark);
add('문장',book);add('작문',book+pencil);
export function wordMark(key:string) {return marks[key]??marks[key.split('/')[0]];}

// Painted horizons sit behind a large keepsake and the child's travelling companion.
// The lower arc is filled by actual selections, one slot per day in this region.
const band=(a:string,b:string,c:string,d:string)=>[a,b,c,d];
const colors=[
  band('#65cefb','#fff6ad','#82d984','#26856f'),band('#ff887f','#ffecae','#79c782','#3d827c'),
  band('#5b78eb','#f9c991','#8489cb','#423d87'),band('#68caff','#feefa7','#24b4ce','#19509c'),
  band('#f99694','#ffecbe','#de8fb4','#685ea9'),band('#5365c9','#c4efff','#8573c7','#424389'),
  band('#8acef6','#fff5bc','#d7966a','#8f4d52'),band('#36275e','#bc88cf','#6d5aa2','#3c3165'),
  band('#53a2eb','#cfffa4','#35baa4','#1b729b'),band('#715dcf','#f8a9e4','#9491ef','#4b589f'),
  band('#3774b8','#bde5fa','#577db7','#285b82'),band('#fc8791','#ffdd9c','#46c4d6','#2a669b'),
  band('#224dad','#1d3275','#172867','#0a1847'),band('#281b6a','#876fde','#338aca','#143879'),
  band('#faa086','#ffebae','#58c786','#205465'),band('#714882','#f79c89','#be6f71','#683362'),
  band('#361e7b','#d465ad','#5367ba','#193164'),band('#db805b','#fff0b6','#f3ab55','#9c495a'),
  band('#171453','#7772c7','#535197','#292351'),band('#28133f','#b369be','#663793','#352450'),
  band('#6b3c91','#ffa8a2','#ba6465','#61385c'),band('#172458','#6057a7','#41427c','#25214d'),
  band('#4287da','#baeacc','#4aadb2','#165398'),band('#7e80cf','#fed3c3','#9da2d4','#47659a'),
  band('#24205d','#775bca','#c28bdc','#453b87'),band('#14164f','#7758b8','#7365ac','#292861'),
  band('#582c88','#f7a2a4','#8ac895','#2e6b70')
];
const skyline=repeat(7,i=>at(102+51*i,155,city,1.25+i%2*.65));
const bird=dot(0,0,19,gold)+oval(9,4,13,9,honey)+dot(-6,-6,3,inkColor)+path('M-15-5L-31 0-15 6Z',coral);
const lit=repeat(5,i=>star(153+54*i,116-i%3*17,1.1));
const rays=repeat(3,i=>path(`M${185+i*65} 20l-100 222h40l75-222`,'#ffeca72b'));
const shelf=repeat(9,i=>at(90+45*i,147,marks['서가'],.85))+rect(66,164,390,11,'#79435b');
const horizon=[
  ()=>sun(280,99,.72)+tree(128,224,.9)+at(178,140,rabbit(false),.6)+at(384,196,sprout,1.56),
  ()=>sun(244,116)+tree(159,197,.94,true)+tree(340,171,.97,true)+at(259,104,at(0,0,apple,.82)+at(34,0,apple,.82)),
  ()=>at(262,113,rail,2)+at(263,113,station,1.66)+at(147,186,dial),
  ()=>at(225,155,bridge,2.4)+at(256,96,boat,1.33)+at(377,173,marks['등대'],1.56),
  ()=>cloud(175,121,.94)+cloud(314,104)+at(241,90,plane,1.37,'drift')+at(366,164,bird,.91),
  ()=>ridge(200,165,1.16,'#6761b1')+ridge(330,170,1.25,'#524e9b')+at(270,111,house,1.18)+at(152,136,lines),
  ()=>at(257,98,mountain,1.98)+at(258,115,fossil,.92)+at(145,175,marks['지층'],1.4),
  ()=>twinkles+at(192,117,jewel,1.1)+at(258,95,amethyst,1.2)+at(366,131,marks['보물'],1.23),
  ()=>ridge(198,169,1.2,'#4e9496')+ridge(320,177,1.26,'#378586')+line('M263 127Q221 149 257 181T246 284',skyWater,21)+at(170,149,wheel,1.06,'turn'),
  ()=>cloud(182,145,1.34)+cloud(286,125,1.56)+cloud(389,166,1.22)+at(262,91,letter,1.08,'drift')+at(146,181,drop),
  ()=>skyline+at(258,100,umbrella,1.65)+repeat(14,i=>at(125+i*21,120+i%3*15,drop,.3,'shower')),
  ()=>sun(282,118)+at(236,114,whale,.98,'drift')+at(370,156,marks['등대'],1.28),
  ()=>rays+at(258,107,sub,1.43,'drift')+at(152,154,marks['발광'])+at(378,209,sprout,1.38),
  ()=>twinkles+at(259,86,moon,1.3)+at(183,135,whale,.74)+`<g transform="translate(328 133) scale(-.74 .74)">${whale}</g>`,
  ()=>tree(146,228)+tree(377,210)+at(253,107,hands,1.18)+at(291,108,hands,1.14)+at(203,119,note,.72),
  ()=>rays+at(261,111,drum,1.45)+repeat(3,i=>at(229+i*31,66+i%2*14,oval(0,0,5,9,cream),1,'drift')),
  ()=>twinkles+at(260,106,stage,1.67)+at(158,143,marks['관악'],1.3)+at(352,117,note,1.2,'rock'),
  ()=>repeat(6,i=>at(120+i*50,160-i%3*17,marks['낙엽'],.87,'rock'))+at(245,86,starRock,1.24),
  ()=>twinkles+at(286,85,starRock,1.32)+at(195,132,moon,1.17)+rect(155,138,79,28,cream)+at(212,106,g(plane,-35),.9),
  ()=>twinkles+at(239,100,stone,1.78)+at(276,105,glassLens,1.5)+star(270,96,1.4),
  ()=>shelf+at(255,99,book,1.65)+at(360,136,marks['낙엽'],1.2),
  ()=>shelf+lit+at(226,106,letterTile('수'),1,'rock')+at(299,88,letterTile('상'),1,'drift'),
  ()=>sun(275,110)+at(263,101,boat,1.36)+at(154,147,fish)+at(373,169,marks['발광']),
  ()=>shelf+at(262,103,letter,1.27)+repeat(29,i=>dot(112+i*83%290,65+i*49%116,2+i%2,white)),
  ()=>twinkles+at(194,114,globe,1.08)+at(287,81,saturn,1.25)+at(369,144,g(plane,-49),1.15),
  ()=>twinkles+at(185,114,moon)+at(298,97,globe)+at(357,138,starRock,.94),
  ()=>lit+at(264,101,book,1.72)+at(388,188,apple,.96)+at(169,118,bloom,.97)
];
const skyWater='#a7fff5';
export function yearScene(region:number,p:Picks,pal:string,focus?:number) {
  const {start,end}=districts[region];
  const i=Math.floor((start-100)/10);
  const [sky,light,far,near]=colors[i];
  const id='season'+region;
  const days=Array.from({length:end-start},(_,j)=>start+j+1);
  const today=focus??days.findLast(n=>p[n]!==undefined)??end;
  const token=(n:number)=>{
    const k=p[n];
    if(k===undefined) return '';
    const ref=planets[n-1].choices[k][0].slice(1,-1);
    return wordMark(ref);
  };
  const trail=days.map((n,j)=>{
    const angle=(20+140*j/(days.length-1))*Math.PI/180;
    const hue=p[n]===0?'#09aec1':'#c35e91';
    return at(260-144*Math.cos(angle),211+144*Math.sin(angle),
      dot(0,0,18,n===today?gold:p[n]===undefined?'#ffffff30':'#efeaff99')+
      dot(0,0,15,p[n]===undefined?'#28265672':hue)+at(0,0,token(n),.46));
  }).join('');
  const gift=token(today);
  return gradient(id,sky,light)+rect(74,28,370,360,'url(#'+id+')')+
    path('M60 166Q128 135 263 169Q353 120 449 162V390H60Z',far)+
    path('M55 220Q169 187 264 226Q368 176 480 221V394H55Z',near)+
    horizon[i]()+oval(255,258,114,15,'#1519454a')+
    at(193,213,pal,.98,'drift')+
    (gift ? dot(308,198,60,'#fff9d629')+dot(308,198,50,p[today]===0?'#10456b':'#713a6b')+
      at(308,198,gift,1.47,'drift')+star(354,176,1.02)+star(272,232,.73)
      : dot(308,198,47,'#1319447a')+text(308,212,'?',42,cream))+
    trail;
}
