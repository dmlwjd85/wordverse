// 글자의 뜻마다 바로 알아볼 수 있는 놀이기구나 물건 하나. 건드리면 그 뜻대로 움직인다.
/** 건드렸을 때의 움직임. 뜻을 몸으로 보여 준다. */
export type Act =
  | 'hop' | 'splash' | 'rise' | 'drop' | 'zoom' | 'spin' | 'roll' | 'swing' | 'shake' | 'grow' | 'shrink' | 'split'
  | 'join' | 'vanish' | 'flash' | 'many' | 'cool' | 'heat' | 'sink' | 'long' | 'wide' | 'heavy' | 'dance' | 'calm' | 'crash';
export type Ride = { art: string; act: Act; line: string };

/** 뜻(또는 글자/뜻)|그림|움직임|콩별이의 말 */
const table = `
셈|a_blocks|many|하나, 둘, 셋, 넷! 블록을 세어 보자. 이게 셈!
물|a_fountain|splash|촤아아! 시원한 물줄기가 솟았다!
손|a_hand|dance|손바닥 짝! 큰 손이랑 하이파이브!
받을|a_claw|drop|툭! 인형이 떨어졌다. 두 손으로 받을 준비!
머리|a_hat|hop|모자는 어디에 쓰지? 맞아, 머리!
목숨|a_heart|heat|두근두근, 콩콩! 살아 있는 목숨의 소리야.
지킬|a_wall|calm|꽥! 오리 대장이 성을 든든하게 지킨다!
빼어날|a_trophy|flash|반짝! 가장 빼어난 솜씨에 주는 컵이야.
짐승|a_lion|shake|어흥! 갈기가 멋진 짐승이다!
나무|r_tree|swing|쏴아아~ 나무가 흔들흔들!
잠잘|a_moon|calm|쉿… 아기 곰이 쿨쿨 잠잔다.
위|a_drop|rise|슈우욱! 저 위까지 올라간다!
모습|a_mirror|flash|거울아, 내 모습 좀 보여 줘!
형상|a_puzzle|join|조각을 맞추니 형상이 나타났다!
생각할|a_bulb|flash|번쩍! 좋은 생각이 떠올랐다!
생각|a_bulb|flash|머릿속에 전구가 반짝! 생각이 켜졌다!
항상|r_clock|spin|똑딱똑딱, 시계는 항상 돌고 있어.
모양|a_blocks|many|네모 모양, 세모 모양, 어떤 모양을 만들까?
상 줄|a_trophy|rise|짝짝짝! 잘한 사람에게 상을 준다!
다칠|a_bandage|shake|아야! 다친 곳에 반창고를 붙이자.
평상|a_chair|calm|털썩! 평상에 누운 것처럼 편하다.
속|a_chest|shake|상자 속에 뭐가 들었을까? 달그락!
가운데|a_target|zoom|명중! 화살이 한가운데 꽂혔다!
무거울|a_elephant|heavy|쿵! 코끼리는 정말 무거워!
비칠|a_mirror|flash|반짝! 거울에 별이 비친다.
헤엄칠|a_duck|swing|첨벙첨벙! 튜브 타고 헤엄치자!
함께|a_teacup|spin|빙글빙글! 함께 타면 더 재미있다!
장인|a_workshop|shake|뚝딱뚝딱! 손재주 좋은 장인이야.
하늘|d_balloon|rise|두둥실! 하늘로 올라간다!
빈 곳|a_vase|shake|통통! 속이 텅 빈 곳이라 소리가 울려.
두려울|a_haunt|shake|으악! 유령이다! 조금 두려운걸?
땅|a_globe|spin|빙글! 파란 바다 사이에 있는 게 땅이야.
종이|a_mail|many|팔랑팔랑! 종이가 날아간다!
못|m_frog|splash|퐁당! 개구리가 못으로 뛰어들었다!
아래|a_drop|drop|으아아! 아래로 뚝 떨어진다!
바다|a_island|swing|철썩철썩! 섬을 둘러싼 바다야.
움직일|a_loop|spin|덜컹! 열차가 움직인다!
같을|a_mirror|many|거울 속의 나도 똑같이 따라 하네? 같다!
동녘|a_sun|rise|해가 떠오르는 쪽, 거기가 동녘이야!
마을|r_cottage|many|집이 하나둘 모여서 마을이 됐다!
흐를|a_slide|splash|쪼르르~ 물이 아래로 흐른다!
온도|a_thermo|heat|쭈욱! 온도가 올라간다!
따뜻함|i_cocoa|heat|호로록~ 코코아 한 잔, 아 따뜻해!
높을|a_mount|rise|야호! 꼭대기는 정말 높다!
옛|a_vase|calm|아주아주 옛날 사람이 만든 항아리래.
굳을|a_rock|heavy|깡! 단단하게 굳은 바위라 꿈쩍도 안 해.
몸|a_gym|dance|하나 둘, 하나 둘! 몸이 쭉쭉!
기운|a_gym|grow|으랏차차! 기운이 불끈!
기록할|a_book|flash|사각사각, 오늘 여행을 기록하자!
그릇|a_rice|spin|동글동글한 그릇에 밥을 담았네!
일어날|a_jackbox|rise|뿅! 자, 모두 일어나!
김|a_kettle|heat|삐이익! 주전자에서 하얀 김이 폴폴!
뫼|a_mount|grow|뫼는 산의 옛말! 메아리가 울린다, 야호~!
우산|a_umbrella|wide|팡! 비가 오면 우산을 펴자!
겉면|a_globe|spin|지구본의 겉면을 손으로 쓰윽!
낱|a_blocks|split|낱개로 하나씩 떼어 볼까?
조건|a_safe|shake|딱 맞는 열쇠여야 열려. 그게 조건!
세울|a_blocks|rise|차곡차곡! 높이 세웠다!
수건|a_laundry|swing|뽀송뽀송! 햇볕에 말린 수건이야.
들판|m_sunflower|swing|바람 부는 들판에 해바라기가 한들한들!
근본|a_sprout|grow|큰 나무도 근본은 이 작은 뿌리야!
기관|a_school|flash|여럿이 모여 일하는 곳, 기관이야.
동산|r_cherry|swing|꽃동산에 봄바람이 살랑!
막다|a_wall|wide|여기까지! 문을 닫아 막았다!
갖추다|a_vending|shake|없는 게 없네! 골고루 갖추었다!
비밀|a_safe|hop|쉿! 자물쇠 속에 비밀이 있어.
날/비|a_swing|rise|훨훨! 새처럼 날아 보자!
날/일|a_sun|spin|해가 한 바퀴! 하루가 지나 새 날이 됐다!
날/출|a_egg|hop|뾰로롱! 병아리가 껍질 밖으로 나왔다!
넉넉할|m_picnic|grow|배부르게 먹어도 남아! 정말 넉넉해!
집|r_cottage|hop|똑똑! 여기는 아늑한 집!
비|a_umbrella|splash|후두둑! 비가 내린다!
벗|a_teacup|spin|벗이랑 타니까 두 배로 신난다!
역말|a_carousel|spin|다그닥! 옛날엔 역말이 편지를 날랐대.
강할|a_hammer|heavy|쾅! 땡! 정말 강한 힘이다!
내릴|a_drop|drop|슈웅! 이제 내려간다!
사납다|a_lion|grow|크아앙! 사납게 울부짖네!
눈|a_snowman|cool|펑펑! 하얀 눈이 온다!
쓸|a_vending|hop|동전을 쓰면 음료수가 짠!
녹다|a_melt|heavy|주르륵… 아이스크림이 녹는다! 빨리 먹어!
될|a_sprout|grow|작은 씨앗이 자라 꽃이 될 거야!
화할|a_magic|vanish|얍! 모자가 토끼로 변해 버렸다!
불|a_fire|heat|화르르! 불이 활활 타오른다!
그림|a_easel|flash|쓱쓱! 멋진 그림이 완성됐다!
꽃|r_cherry|swing|활짝! 꽃잎이 흩날린다!
신|a_hat|hop|신을 신고 폴짝! 신발 바닥에서 소리가 나네.
바위|a_rock|heavy|쿵! 커다란 바위라 밀어도 안 움직여!
돌|a_rock|roll|데굴데굴! 돌이 굴러간다!
보배|a_chest|flash|번쩍번쩍! 반짝이는 보배가 가득!
계보|a_family|many|할아버지, 아버지, 나! 이어진 가족이 계보야.
만물|a_globe|grow|동물도 식물도 돌멩이도! 세상 모든 것이 만물!
빛|r_light|flash|번쩍! 등대의 빛이 어둠을 비춘다!
쇳돌|a_mine|shake|캉캉! 광산에서 캔 쇳돌이야!
정할|a_buzzer|flash|띵동! 이걸로 정했다!
바를|a_seesaw|calm|반듯하게! 한쪽으로 기울지 않고 바르다!
뜻|a_heart|heat|내 마음속 뜻이 전해졌을까?
머무를|a_chair|calm|잠깐 앉아서 쉬며 머물러 가자.
수정|r_crystal|flash|반짝! 속이 비치는 맑은 수정이야!
맑을|a_bubble|rise|속이 훤히 비쳐! 맑고 투명하다!
얼음|a_ice|cool|꽁꽁! 차가운 얼음이다! 으으 시려!
어릴|a_egg|hop|삐약! 이제 막 태어난 어린 병아리!
쌍배|a_viking|swing|배 두 척이 나란히! 물 위를 건너자!
항구|a_viking|swing|뿌우~ 배가 항구에 들어온다!
마음|a_heart|grow|두근두근! 마음이 커진다!
깊을|a_submarine|sink|꼬르륵… 아주 깊은 곳까지 내려간다!
편안할|a_moon|calm|스르르… 포근하고 편안하다.
물가|a_duck|swing|찰랑찰랑! 물가에서 놀자!
밑|a_submarine|sink|바다 밑에는 뭐가 있을까? 꼬르륵!
나타날|a_magic|vanish|짠! 토끼가 나타났다!
잠길|a_submarine|sink|퐁당! 물속으로 쏙 잠겼다!
법도|a_scale|calm|누구에게나 똑같이! 저울 같은 규칙이 법도야.
길|a_train|zoom|칙칙폭폭! 길을 따라 달린다!
도읍|t_castle|grow|임금님이 사는 큰 도읍이야!
이를|a_podium|hop|도착! 드디어 결승점에 이르렀다!
물결|a_slide|splash|넘실넘실! 물결이 친다!
등잔|a_lamp|flash|호~ 등잔에 불을 켰다. 환하지?
마주볼|a_seesaw|swing|토끼 둘이 마주 보고 까딱까딱!
대|a_stage|flash|높이 쌓은 대 위에 올라 보자!
바람|a_pinwheel|spin|휘이잉! 바람이 바람개비를 돌린다!
없을|a_magic|vanish|얍! 어라? 아무것도 없다!
춤출|a_stage|dance|둠칫둠칫! 다 같이 춤추자!
안개|a_cotton|vanish|뭉게뭉게… 안개가 껴서 잘 안 보여!
궁리할|a_bulb|shake|음… 어떻게 하지? 요리조리 궁리 중!
공|i_seal|roll|통통! 공이 데굴데굴!
입|a_mouth|wide|아~ 입을 크게 벌려 봐!
갖출|a_suitcase|hop|옷, 지도, 모자! 여행 준비를 다 갖췄다!
잡을|a_claw|drop|덥석! 집게가 인형을 잡았다!
힘|a_hammer|heavy|영차! 힘껏 내리치면… 땡!
앞|a_train|zoom|앞으로! 앞으로! 칙칙폭폭!
온전할|a_puzzle|join|딱! 빠진 조각 없이 온전하다!
전기|a_bolt|flash|찌릿찌릿! 전기가 번쩍!
구를|m_hedgehog|roll|데구루루! 고슴도치가 구른다!
바퀴|a_wheel|spin|빙글빙글! 커다란 바퀴가 돈다!
차|u_rover|zoom|부릉부릉! 차 타고 출발!
먼저|a_podium|zoom|내가 먼저! 일등으로 도착!
실|a_yarn|roll|또르르~ 실타래가 풀린다!
배|a_viking|swing|어기영차! 배가 출렁출렁!
내다|a_vending|drop|덜컹! 음료수를 하나 내보냈다!
떠나다|a_rocket|rise|삼, 이, 일… 출발! 우주로 떠난다!
밤|u_booth|flash|깜깜한 밤, 별이 총총 떴다!
틈|a_window|split|살짝 열린 창문 틈으로 바람이 쏙!
밥|a_rice|heat|모락모락! 따끈한 밥이다. 냠냠!
심을|a_sprout|grow|씨앗을 콕! 심으니까 싹이 쏙!
다닐|a_train|zoom|이 역에서 저 역으로 칙칙폭폭 다닌다!
경치|a_easel|wide|우와, 그림 같은 경치다!
달|a_moon|swing|초승달이 그네처럼 흔들흔들!
스스로|a_jackbox|hop|아무도 안 눌렀는데? 스스로 뿅 튀어나왔다!
사람|u_hamster|dance|안녕! 우주복 속에 누가 있을까? 사람인 줄 알았지?
아들|a_family|hop|아빠 곰, 엄마 곰, 그리고 아들 곰!
글자|a_book|many|팔랑! 책에서 글자가 튀어나온다!
클|a_elephant|grow|우와아! 코끼리는 정말 크다!
볕|a_sun|heat|따끈따끈! 볕이 참 좋다!
이룰|a_trophy|rise|해냈다! 드디어 꿈을 이루었어!
별|a_scope|flash|망원경으로 보면 별이 반짝반짝!
소리|a_drum|shake|둥둥둥! 북소리가 울린다!
호위할|a_wall|calm|척! 오리 병사가 곁에서 호위한다!
거짓|a_haunt|vanish|메롱! 사실 유령은 거짓이었어!
빗자루|a_broom|zoom|슝! 마법 빗자루를 타고 난다!
구름|a_cotton|grow|뭉게뭉게! 구름 맛 솜사탕이야!
떨어질|a_drop|drop|꺄아! 뚝 떨어진다!
충돌할|a_bumper|crash|콰당! 범퍼카끼리 충돌했다!
벌레|a_worm|dance|꼬물꼬물! 애벌레가 기어간다!
부딪칠|a_bumper|crash|쿵! 빨간 차와 파란 차가 부딪쳤다!
잎|a_leaf|swing|팔랑! 커다란 잎이 흔들린다!
재목|a_workshop|shake|쓱싹쓱싹! 좋은 재목으로 집을 짓자!
말|a_carousel|spin|히히힝! 말이 빙글빙글 달린다!
일|a_workshop|shake|뚝딱뚝딱! 로봇이 열심히 일한다!
베낄|a_mirror|many|똑같이 하나 더! 그대로 베꼈다!
모래|a_sandcastle|heavy|사르르… 모래성이 무너진다! 다시 쌓자!
사례할|a_hand|dance|고마워! 두 손 흔들며 사례하자!
맡을|a_safe|calm|내가 맡을게! 열쇠는 걱정 마!
궁술|a_target|zoom|피융! 활을 쏘아 과녁에 딱!
풀|m_frog|swing|살랑살랑! 풀숲에 개구리가 숨었다!
시간 단위|a_hourglass|spin|째깍! 일 초, 이 초, 삼 초!
고기|a_grill|heat|지글지글! 고기가 익는다!
뭍|a_island|hop|섬에 도착! 드디어 뭍에 올라왔다!
섞일|a_teacup|spin|휘휘 저으니까 색깔이 섞인다!
우두머리|a_crown|rise|왕관을 쓴 사람이 우두머리!
자라다|a_giraffe|long|쑥쑥! 키가 자란다!
길다|a_giraffe|long|쭈우욱! 기린 목은 정말 길다!
마당|m_picnic|hop|넓은 마당에 돗자리를 펴자!
꾸밀|i_fir|flash|반짝반짝! 나무를 예쁘게 꾸몄다!
글|a_book|wide|촤르륵! 재미있는 글이 가득!
오장|a_gym|heat|콩닥! 몸속 오장도 튼튼하게!
살다|a_sprout|dance|쏙! 새싹이 살아 있다!
형|a_family|grow|동생아, 형이 지켜 줄게!
의자|a_chair|hop|폭신! 의자에 앉아서 쉬자.
흉내 내다|j_toucan|many|안녕? 안녕? 새가 내 말을 흉내 낸다!
용|a_dragon|dance|크르릉! 용이 구불구불 난다!
겹|a_blocks|rise|한 겹, 두 겹, 세 겹! 높다!
새길|a_mount|flash|콕콕! 바위에 이름을 새기자!
다리/각|a_giraffe|dance|긴 다리로 성큼성큼!
다리/교|a_bridge|wide|졸졸졸! 다리를 건너가자!
껍질|a_egg|split|빠지직! 껍질이 쪼개졌다!
참|a_buzzer|flash|딩동댕! 참입니다!
떨칠|a_hammer|rise|땡땡땡! 온 우주에 이름을 떨친다!
벼락|a_bolt|crash|우르르 쾅! 벼락이다!
풍류|a_flute|dance|삘릴리~ 노래하고 노는 풍류!
줄|a_laundry|wide|팽팽하게! 줄을 당겨 보자!
피리|a_flute|dance|삘릴리~ 피리 소리가 난다!
점|a_leaf|hop|무당벌레 등에 점이 콕콕콕!
켜다|a_lamp|flash|딸깍! 불을 켰다!
가게|a_market|hop|어서 오세요! 뭐든지 파는 가게예요!
책|a_book|wide|책을 펼치니 성이 튀어나왔다!
차례|a_podium|many|한 줄로 서서 차례차례!
전문가|a_workshop|flash|이 일이라면 나한테 맡겨! 전문가야!
시렁|a_hat|shake|물건을 얹어 두는 시렁이야. 모자를 올려 볼까?
읽을|a_book|flash|소리 내어 읽어 볼까? 옛날 옛적에…
밝을|r_light|flash|환하다! 온 세상이 밝아졌다!
묵묵할|a_rock|calm|…바위는 아무 말 없이 묵묵해.
먹|a_brush|dance|쓱쓱! 까만 먹으로 글씨를 쓰자!
캘|a_mine|shake|캉캉! 보석을 캐자!
무늬|j_butterfly|swing|팔랑! 날개 무늬가 정말 예뻐!
벗어날|a_egg|split|쏙! 좁은 껍질에서 벗어났다!
바탕|a_easel|calm|하얀 바탕 위에 그림을 그리자!
즙|a_fruit|splash|쭈욱! 새콤달콤한 즙이 나온다!
물거품|a_bubble|many|보글보글! 거품이 방울방울!
비출|r_light|flash|등대가 바닷길을 비춘다!
오를|d_balloon|rise|높이높이! 하늘로 오른다!
해 돋을|a_sun|rise|꼬끼오! 해가 돋는다!
뜨거울|a_fire|heat|앗 뜨거! 손대면 안 돼!
벌일|a_market|wide|자, 자! 물건을 쭉 벌여 놓았어요!
창문|a_window|wide|활짝! 창문을 열자!
창|a_target|zoom|슝! 길고 뾰족한 창이 날아간다!
노래|a_stage|dance|랄랄라~ 신나게 노래하자!
겉|a_egg|spin|겉은 단단한데 속은 말랑말랑!
표시할|a_sign|hop|여기야! 화살표로 표시해 뒀어!
쪽지|a_mail|hop|콕! 작은 쪽지가 왔다!
끝낼|a_podium|flash|깃발이 펄럭! 경주가 끝났다!
붙을|a_magnet|join|철컥! 자석에 딱 붙었다!
학교|a_school|flash|땡땡땡! 학교 종이 울린다!
쇠|a_magnet|join|철컥! 쇠로 만든 것만 끌려온다!
때|r_clock|spin|댕댕! 간식 먹을 때다!
저자|a_market|many|시끌벅적! 저자는 시장이라는 뜻이야!
비로소|a_rocket|rise|비로소 출발! 처음 시작하는 순간이야!
볼|a_scope|zoom|어디 보자! 멀리 있는 것도 다 보여!
시험할|a_buzzer|shake|문제 나갑니다! 실력을 시험해 볼까?
꾀|a_magic|hop|히히, 좋은 꾀가 떠올랐다!
바늘|a_needle|shake|콕! 바늘은 뾰족하니까 조심해!
잠기다|a_submarine|sink|꼬르륵! 물에 잠겼다!
나눌|a_cake|split|한 조각씩 똑같이 나누자!
낮|a_sun|flash|해가 머리 위에! 환한 낮이다!
그릇할|a_buzzer|shake|땡! 앗, 그릇된 답이었네. 다시 해 볼까?
주인|a_crown|hop|이 왕관의 주인은 바로 너!
시간|a_hourglass|spin|사르르… 모래가 내려가면 시간이 흐른다!
연주하다|a_drum|dance|둥둥 탁! 신나게 연주하자!
떠날|a_suitcase|zoom|짐을 쌌다! 여행을 떠나자!
돌아올|a_wheel|spin|한 바퀴 돌아서 제자리로 돌아왔다!
편할|a_chair|calm|푹신푹신, 아이 편하다!
부르다|a_stage|dance|야호! 큰 소리로 이름을 불러 봐!
부를|a_stage|dance|야호! 큰 소리로 이름을 불러 봐!
호수|m_frog|splash|잔잔한 호수에 퐁당!
포갤|a_blocks|rise|위에 또 위에! 차곡차곡 포개자!
하다|a_workshop|shake|무엇이든 뚝딱! 하면 된다!
짓다|a_blocks|rise|영차영차! 튼튼하게 짓자!
아비|a_family|grow|아비는 아버지! 아빠 곰이 꼭 안아 준다!
질|a_suitcase|heavy|끙! 무거운 짐을 등에 졌다!
빠를|a_loop|zoom|쌔애앵! 눈 깜짝할 새! 정말 빠르다!
묶을|a_yarn|join|꽁꽁! 실로 단단히 묶었다!
맡길|a_safe|calm|철컥! 소중한 물건을 맡겼다!
대략|m_dandelion|vanish|후우! 대략 백 개쯤 날아갔을까?
그러하다|a_buzzer|flash|딩동댕! 맞아, 그러해!
펼칠|a_firework|wide|펑! 밤하늘에 불꽃이 펼쳐진다!
연마할|a_workshop|flash|쓱싹쓱싹! 갈고닦으니 반짝반짝!
연할|a_melt|dance|말랑말랑! 부드럽고 연하다!
납|a_magnet|heavy|쿵! 납은 아주 무거운 쇠붙이야!
문|a_door|wide|끼이익! 신비한 문이 열린다!
변할|a_magic|vanish|얍! 순식간에 변했다!
맺을|a_yarn|join|매듭을 꼭 맺었다!
향할|a_sign|zoom|화살표가 가리키는 쪽을 향해 출발!
시골|m_hay|hop|삐약! 볏짚이 쌓인 시골이야!
모|a_blocks|spin|네모의 뾰족한 귀퉁이, 거기가 모야!
뒤|a_haunt|hop|뒤를 봐! 유령이 따라온다!
감동할|a_heart|heat|뭉클… 가슴이 따뜻해졌어!
막을|a_wall|wide|척! 벽이 사이를 막았다!
들|a_door|shrink|쏙! 문 안으로 들어갔다!
돌이킬|a_wheel|spin|거꾸로 빙글! 처음으로 돌이켰다!
반|a_cake|split|싹둑! 정확히 반으로 갈랐다!
소반|a_rice|hop|작은 밥상이 소반이야. 잘 먹겠습니다!
굽을|a_snake|swing|구불구불! 길이 굽었다!
곧을|a_target|zoom|피융! 화살이 곧게 날아간다!
눈 깜짝일|i_owl|flash|깜박! 눈 한 번 깜짝일 동안이야!
만들|a_workshop|flash|뚝딱! 새 장난감을 만들었다!
홀로|a_island|calm|바다에 홀로 있는 섬이야.
말씀|a_mouth|dance|어흠! 어른의 말씀을 잘 들어 봐!
나그네|a_suitcase|zoom|나그네는 여행하는 사람이야! 어디로 갈까?
바깥|a_window|zoom|창문 바깥에는 무엇이 있을까?
살|r_cottage|hop|여기 누가 살고 있나요? 똑똑!
붓|a_brush|dance|쓱쓱! 붓으로 큰 글씨를 쓰자!
법|a_scale|calm|기우뚱하면 안 돼! 법은 공평해야 해!
어미|a_family|dance|어미는 어머니! 엄마 품은 포근해!
모자|a_hat|many|어떤 모자가 어울릴까? 이것도, 저것도!
칠|a_drum|shake|짝짝짝! 박자에 맞춰 손뼉을 치자!
배울|a_school|hop|오늘도 새로운 걸 배웠다!
헤아릴|a_scale|swing|얼마나 무거울까? 저울로 헤아려 보자!
수레|a_mine|roll|덜컹덜컹! 수레가 굴러간다!
평탄할|a_seesaw|calm|기울지 않고 평평해! 평탄하다!
잘못|a_buzzer|shake|땡! 잘못 눌렀네. 괜찮아, 다시!
실과|a_fruit|many|주렁주렁! 맛있는 실과가 열렸다!
열매|a_fruit|drop|툭! 잘 익은 열매가 떨어졌다!
사통대|a_sign|spin|사방으로 길이 통한다!
천신|a_bolt|flash|번쩍! 옛날엔 하늘의 신이 번개를 친다고 믿었대.
믿을|a_heart|calm|새끼손가락 꼭! 나는 너를 믿어!
손님|a_door|hop|딩동! 손님이 오셨어요!
굴대|a_wheel|spin|바퀴 한가운데를 꿰뚫은 막대가 굴대야!
다할|a_hourglass|shrink|마지막 모래 한 알! 다 썼다!
나라|t_castle|flash|깃발이 펄럭! 별님 나라에 온 걸 환영해!
벽|a_wall|heavy|쿵쿵! 튼튼한 벽이다!
숨기다|a_chest|vanish|쉿! 보물을 몰래 숨겼다!
사나울|a_lion|grow|크아앙! 사나운 사자다!
급할|a_rocket|zoom|비켜 비켜! 급하다 급해!
합할|a_puzzle|join|하나로 합하니 딱 맞는다!
찔|a_kettle|heat|모락모락! 뜨거운 김으로 찐다!
기준|a_scale|calm|여기가 한가운데! 기준을 맞추자!
구멍|a_mole|hop|뿅! 구멍에서 두더지가 나왔다!
`;
const rides = new Map(
  table.trim().split('\n').map((row) => {
    const [key, art, act, line] = row.split('|');
    return [key, { art, act: act as Act, line }] as const;
  }),
);
/** 사전에만 있는 뜻은 비슷한 뜻의 물건을 빌린다. */
const kin: [RegExp, string][] = [
  [/물|바다|강$|비$|샘|시내/, '물'], [/불|덥|뜨겁|볶/, '불'], [/나무|숲|풀/, '나무'], [/꽃|향기/, '꽃'], [/눈$|차다|얼|겨울/, '눈'],
  [/바람|날개|가볍/, '바람'], [/책|글|쓰|기록|배우/, '책'], [/집|방$|살|머무/, '집'], [/문$|열|들어/, '문'], [/먹|밥|쌀|맛/, '밥'],
  [/가다|걷|달리|길|다니/, '길'], [/말하|말씀|이야기|묻|답/, '말씀'], [/마음|사랑|기쁘|즐/, '마음'], [/생각|알다|지혜/, '생각'],
  [/빛|밝|비치/, '빛'], [/돌$|단단|굳/, '바위'], [/산$|높|봉우리/, '높을'], [/크|넓/, '클'], [/힘|세다|굳세/, '힘'], [/돈|재물|보물|귀하/, '보배'],
  [/사람|아이|친구|벗/, '함께'], [/왕|임금|다스/, '주인'], [/빠르|급/, '빠를'], [/때|날$|해$|시간|오래/, '시간'], [/별|보다|살피/, '별'],
  [/소리|울|노래/, '노래'], [/병|아프|다치/, '다칠'], [/없|비다|숨/, '없을'], [/싸|칼|활|군사/, '지킬'], [/옷|베|실$/, '실'],
];
export const rideKeys = [...rides.keys()];
export const rideArts = [...new Set([...rides.values()].map((r) => r.art))];
export function rideFor(gloss: string, char: string): Ride | undefined {
  if (gloss === '녹을') return rides.get('녹다');
  if (gloss === '손뼉 칠') return rides.get('칠');
  if (gloss === '큰') return rides.get('클');
  if (gloss === '뛸' && char === '박') return { art: 'a_drum', act: 'shake', line: '두근두근! 맥박에 맞춰 두드려 봐.' };
  if (gloss === '탈' && char === '승') return { art: 'd_balloon', act: 'rise', line: '풍선에 올라타고 하늘로 떠나자!' };
  if (gloss === '이어질') return { art: 'a_blocks', act: 'join', line: '블록을 이어 붙여 다리를 놓아 보자!' };
  if (gloss === '그럴') return { art: 'a_mount', act: 'calm', line: '저절로 그렇게 되는 모습이 자연이야.' };
  if (gloss.startsWith('줄풍류(')) return rides.get('줄');
  gloss = gloss.replace(/\([^()]*\)$/, '');
  return rides.get(gloss + '/' + char) ?? rides.get(gloss);
}
const spare = ['a_firework', 'a_wheel', 'a_teacup', 'a_loop', 'a_carousel', 'a_swing'];
export function rideOr(gloss: string, char: string): Ride {
  const own = rideFor(gloss, char);
  if (own) return own;
  const like = kin.find(([r]) => r.test(gloss))?.[1];
  const base = like ? rides.get(like) : undefined;
  if (base) return { ...base, line: `${gloss}! 이 뜻을 떠올려 봐!` };
  const n = [...(char + gloss)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 5);
  return { art: spare[n % spare.length], act: 'spin', line: `${gloss}! 이 뜻을 떠올려 봐!` };
}
