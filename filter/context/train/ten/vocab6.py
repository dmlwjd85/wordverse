# 더할 낱말을 정한다 → add_words.json  {낱말:[한자,풀이,빈도,까닭]}
import pickle,json,re,collections,sys,os
sys.path.insert(0,'/home/claude/eval/work');os.chdir('/home/claude/eval/work')
from inv import norm,H
rows=pickle.load(open('/home/claude/eval/ten/vrows.pkl','rb'))
inv=json.load(open('inv.json'));ext=json.load(open('terms_ext.json'));std=json.load(open('std_ok.json'))
nat=set()
for l in open('kr.jsonl'):
    e=json.loads(l)
    if e['w'] and e['lv'] and not H.search(e['h'] or ''):nat.add(e['w'])
def known(w):
    s={h for h in inv.get(w,{}) if h}|{v[0] for v in ext.get(w,[]) if v[0]}
    if w in std:s.add(std[w][0])
    return s
AF=dict()
for a,b in zip('적성화용장실기인자률율량력점면선각형식지비료품물부회원사군왕문탑산강관서법제소국도시읍면동리권금세액수심감증병약균체질층대급생명호차번판론학과계단당파족씨별편중후내간상하초말전어론주범령력액율실권인용','的性化用場室機人者率率量力點面線角形式紙費料品物部會員士軍王門塔山江館書法製所國度市邑面洞里權金稅額水心感症病藥菌體質層隊級生名號車番版論學科系團黨派族氏別便中後內間上下初末戰語論主犯領力液率室圈人用'):AF.setdefault(a,set()).add(b)
AF['장']|=set('長帳狀葬');AF['기']|=set('期器氣記');AF['부']|=set('部簿');AF['사']|=set('史社寺師事');AF['지']|=set('地誌指');AF['구']=set('區口具');AF['대']|=set('臺帶大');AF['관']|=set('官管觀');AF['서']|=set('署');AF['제']|=set('劑祭');AF['시']|=set('時');AF['도']|=set('圖島道');AF['원']|=set('院園願');AF['주']|=set('酒株');AF['전']|=set('展傳');AF['용']|=set('用');AF['식']|=set('食');AF['성']|=set('城');AF['군']|=set('郡群');AF['비']|=set('比碑');AF['가']=set('家歌價街');AF['로']=set('路爐');AF['노']=set('路');AF['교']=set('校橋敎');AF['책']=set('策冊');AF['집']=set('集');AF['경']=set('鏡經');AF['등']=set('燈等');AF['진']=set('陣');AF['해']=set('海');AF['호']|=set('湖');AF['암']=set('癌巖');AF['역']=set('驛役');AF['설']=set('說');AF['항']=set('港');AF['세']|=set('勢');AF['행']=set('行');AF['신']=set('神新');AF['양']=set('量洋');AF['열']=set('熱');AF['유']=set('油');AF['업']=set('業');AF['객']=set('客');AF['광']=set('鑛光');AF['극']=set('劇');AF['연']=set('宴');AF['상']|=set('賞像商床');AF['애']=set('愛');AF['간']|=set('館');AF['결']=set('決')
PR=dict(신='新',구='舊',대='大對',소='小',고='高',저='低',초='超初',미='未美',비='非',불='不',무='無',재='再',총='總',준='準',부='副不',최='最',전='全前',후='後',반='反半',친='親',탈='脫',다='多',주='主',본='本',타='他',피='被',항='抗',역='逆',순='純',남='南男',북='北',동='東同',서='西',여='女',양='兩洋',생='生',개='改個',현='現',원='原',외='外',내='內',중='中重',급='急',장='長',단='短單',폐='閉廢',헌='獻憲',농='農',수='水手',육='陸',해='海',공='公空',범='汎',핵='核',각='各',매='每')
def learn():
    A=collections.Counter();P=collections.Counter()
    def it():
        for w in inv:
            if len(w)==3:
                for h in inv[w]:
                    if h and len(h)==3:yield w,h
        for w,v in ext.items():
            if len(w)==3:
                for x in v:
                    if x[0] and len(x[0])==3:yield w,x[0]
        for w,v in std.items():
            if len(w)==3 and len(v[0])==3:yield w,v[0]
    seen=set()
    for w,h in it():
        if (w,h) in seen or '·' in h:continue
        seen.add((w,h))
        if h[:2] in known(w[:2]):A[w[2]+h[2]]+=1
        if h[1:] in known(w[1:]):P[w[0]+h[0]]+=1
    for k,n in A.items():
        if n>=6:AF.setdefault(k[0],set()).add(k[1])
    for k,n in P.items():
        if n>=8 and k[1] not in PR.get(k[0],''):PR[k[0]]=PR.get(k[0],'')+k[1]
    print('뒤에 붙는 글자',sum(map(len,AF.values())),'앞에 붙는 글자',sum(map(len,PR.values())))
learn()
def split(w,h):
    """아는 말들로 나뉘고 한자도 맞는지"""
    n=len(w)
    ok=[None]*(n+1);ok[0]=0
    for i in range(n):
        if ok[i] is None:continue
        for j in range(i+1,n+1):
            a,b=w[i:j],h[i:j]
            if j==i+1:
                good=i>0 and b in AF.get(a,()) or i==0 and b in PR.get(a,'') and n-1>=2
            else:good=b in known(a) or (set(b)=={'·'} and a in nat)
            if good:
                c=ok[i]+(1.6 if j==i+1 else 1)
                if ok[j] is None or c<ok[j]:ok[j]=c
    return ok[n]
PLACE=re.compile(r'(?:있는|속하는|딸린) (?:시|군|구|읍|면|동|리|도|섬|강|산|절|고개|호수|도시|나라)|특별시|광역시|도청|동부에|서부에|남부에|북부에|중부에|중앙에')

C=json.load(open('/home/claude/eval/ten/cands.json'));PT=collections.Counter();PS=collections.Counter()
for l in('ja','zh'):
    t,ss=json.load(open(f'/home/claude/eval/ten/parcheck_{l}.json'))
    for k,v in t.items():PT[k]+=v
    for k,v in ss.items():PS[k]+=v
NOUNISH={'NNG','NNP','XR','XPN','XSN','SL','NP','MAG'}
def odd(tags,n):
    """이름씨끼리 붙은 것이 아닌 읽기의 비율"""
    return sum(v for t,v in tags.items() if not set(t.split('+'))<=NOUNISH)/max(sum(tags.values()),1)
KEEP=set('만호'.split())
NO2=set('기어 단엽 예안 태인 붕어 화유 업력 은솔 단타 효우 비아 서하 외산 태건 소맥 강종 차급 고신 애액 난교 결기 합사 재시 공가 무순 형남 실금 원복 위판 공릉 신포 간석 이웅 검상 개금 족부 둔근 노반 수안 영법 장액 좌수 매호 성복 중면 방중 구언 초하 매곡 상배 양로 귀문 현식 대토 전손 중월 산약 심곡 운산 원강 경강 난주 창리 석계 천곡 율정 향산 월산 서흥 수륜 체부 간관 덕동 선신 옥기 유릉 병산 임당 명봉 산음 용리 옥도 대촌 율포 국원 오릉'.split())
YES3=set('''종로구 최신순 제휴사 반응형 과거순 개발사 비활성화 금감원 공정위 저장소 택배사 금융위 당대표 치료사 운영사 공수처 기재부 행안부 홍보용 재구매 운영진 접이식 주제별 읍면동 임원진 선관위 융복합 독수리 상호명 비대위 선결제 수정일 고급형 기술주 천조국 꿈해몽 게시자 공급사 친환경차 종부세 녹취록 선대위 비추천 탈부착 업체명 미국식 천안함 매향동 마약류 탈중앙화 중후반 아주대 모음집 오배송 달성군 인수위 추천사 암환자 후원사 개인실 재입고 탈북민 공부법 재설치 개봉일 초중반 이동형 매수자 착화감 전북대 작업물 최정상 주담대 게시일 항우울제 시군구 불포함 고용부 기여자 권장량 군의회 주문형 과기부 추경안 초반부 입력창 진안군 경실련 녹십자 우상향 재시작 삼나무 재개장 투자비 축구계 전해철 이평선 방대본 변호인단 미포함 가천대 충북대 보습력 치명률 차상위 임단협 독일군 지도상 손소독 소부장 공로패 예결위 승부사 관리형 장흥군 가림막 넘사벽 권익위 상남자 혼조세 경구용 추적기 청양군 선주문 산문집 모음전 쪽방촌 정무위 금통위 농진청 영양군 작성일자 중앙화 윤리위 임원회 현충원 산자부 심평원 특목고 고정형 고의성 강원대 접지력 대부도 예적금 보철물 공연자 파편화 강원권 탈착식 출향인 자원화 그늘막 원구성 발행처 제공량 회차별 홍고추 참교육 유아동 종속성 노천탕 명령줄 공급처 정직원 여건상 뒷담화 위변조 손보사 중진공 대재앙 통곡물 영단어 중순경 민통선 인상폭 생보사 축구부 병살타 미지원 건보료 유치부 남사친 폐쇄형 재출시 칼군무 주문진 유수분 고객별 당정청 특금법 지루성 여사친 건기식 안기부 행자부 정착촌 수목극 황산염 진행률 양극성 석박사 국토위 특사경 사탕무 도봉산 가임기 최신화 중보기도 수용량 도시숲 학회지 청렴성 저렴이 응시료 결승타 건교부 환노위 현충탑 행복청 양탄자 송풍구 매실청 비빔면 무가당 공관위 성수품 성경책 판관비 재단장 필승조 인제대 보습감 방심위 공기계 핵잠수함 한동대 신인도 부착물 복제본 요리책 독일식 행사명 표현식 진동기 쌍끌이 꿀조합 재장전 순애보 음반사 고검장 영국계 엄친아 교육위 천왕봉 정관계 원안위 연찬회 애정운 땡처리 공시생 학기당 양갈비 북중미 과방위 충실성 재시도 승전보 독일산 기대출 양꼬치 휴대형 독일계 개소세 해설가 재정렬 자료원 선문대 보안군 기재위 자문위 손배소 다둥이 보호복 한밭대 지상층 실사판 내후성 고보습 증선위 제나라 작목반 인공섬 육가공 영구치 알림창 슬개골 금투협 계산동 울렁증 완하제 예술혼 상무보 병역필 단통법 편집본 소비자용 출연연 청원군 위장막 연쇄상 꿀피부 결제창 주금공 전투용 수인성 상용직 냉면집 흑색종 활어회 절감액 영어책 실권주 선발승 불수능 볶음면 말산업 만루포 땅투기 단위당 내연남 향나무 차단막 감쇠력 결승점 백반증 삽입물 월남쌈 부동액 통제자 계엄사 기납부 암보험 무결성 자소서 남아공 가구당 방통위 이통사 경기당 풍계리 내담자 왕초보 구연산 대기열 후렴구 보형물 대화창 미국발 인용구 한예종 치의학 공인구 질산염 시음회 대축일 흑맥주 암각화 압출기 언약궤 중간계 권두언 홍보과 시읍면 성찬례 저점 등록일 출시일 구매일 총상금 주문일 신청일 지급일 무관중 수령일 공고일 근무일 이사진 저소음 본편 중회의실 발매일 양강 발표일 총인원 승무패 순손실 한부모가정 가입일 주무기 계묘년 출간일 임인년 차년도 제주대 계약일 접수일 시험일 시상금 새천년 출발일 개막일 창립일 전임상 석패 본계약 확정일 본입찰 선내 한한령 반중 주계약 지정일 타주 창간일 순유입 논쟁거리 동측 사대보험 한국민 여초 이씨 최씨 박씨 정씨 윤씨 유씨 강씨 장씨 한씨 전씨 임씨 신씨 고씨 황씨 안씨 권씨 손씨 홍씨 서씨 유도등 백씨 순증가 구척장신 결제월 여신도 출생일 개최일 원당 개장일 수신일 시생산 탑승일 출원일 남씨'''.split())
FIX={'정의당': '正義黨', '건설사': '建設社', '중앙대': '中央大', '지주사': '持株社', '내장형': '內藏型', '내무부': '內務部', '학원가': '學院街', '전송권': '傳送權', '제거제': '除去劑', '사진상': '寫眞上', '학회장': '學會長', '재포장': '再包裝', '기술사': '技術士', '정책상': '政策上', '소용량': '小容量', '정당법': '政黨法', '자연식': '自然食', '판매전': '販賣戰', '지중화': '地中化', '대행자': '代行者', '교체형': '交替型', '배경지': '背景紙', '지시자': '指示者', '확장형': '擴張型', '적응형': '適應型', '지구대': '地區隊', '선택자': '選擇者', '재수정': '再修正', '지방성': '地方性', '의무병': '醫務兵', '판매책': '販賣責', '유발자': '誘發者', '신체형': '身體型', '추첨권': '抽籤券', '동점타': '同點打', '경영계': '經營界', '전송률': '傳送率', '보급률': '普及率', '대체재': '代替財', '공유기': '共有器', '서초': '瑞草', '서초구': '瑞草區', '송파': '松坡', '송파구': '松坡區', '노원': '蘆原', '광교': '光敎', '판교': '板橋', '구미시': '龜尾市', '화성시': '華城市', '천안': '天安', '춘천': '春川', '파주': '坡州', '마곡': '麻谷', '양천': '陽川', '은행권': '銀行圈', '청담': '淸潭', '동작구': '銅雀區', '개포': '開浦', '방배': '方背', '잠실': '蠶室', '명동': '明洞', '수서': '水西', '역삼': '驛三', '영등포': '永登浦', '회차': '回次', '금천': '衿川', '여의도': '汝矣島', '검단': '黔丹', '일산': '一山', '분당': '盆唐', '동탄': '東灘', '평택': '平澤', '세종시': '世宗市', '창원': '昌原', '강릉': '江陵', '속초': '束草', '원주': '原州', '제천': '堤川', '청주': '淸州', '경주': '慶州', '안동': '安東', '구미': '龜尾', '포항': '浦項', '울산': '蔚山', '여수': '麗水', '순천': '順天', '목포': '木浦', '군산': '群山', '익산': '益山', '전주': '全州', '정읍': '井邑', '남원': '南原', '당진': '唐津', '서산': '瑞山', '아산': '牙山', '논산': '論山', '보령': '保寧', '태안': '泰安', '홍성': '洪城', '김포': '金浦', '부천': '富川', '의정부': '議政府', '남양주': '南楊州', '하남': '河南', '용인': '龍仁', '이천': '利川', '안성': '安城', '의왕': '義王', '군포': '軍浦', '안양': '安養', '과천': '果川', '광명시': '光明市', '시흥': '始興', '안산': '安山', '가평': '加平', '양평': '楊平', '여주': '驪州', '연천': '漣川', '포천': '抱川', '동두천': '東豆川', '삼척': '三陟', '동해시': '東海市', '태백시': '太白市', '평창': '平昌', '영월': '寧越', '철원': '鐵原', '화천': '華川', '양양': '襄陽'}
YES2=set('경남 충남 충북 농협 두산 남구 한은 고점 병변 진천 청도 암막 헌재 시군 수협 읍면 금산 재이 가품 발치 석고 진안 청양 발적 극강 은평 양구 방미 축협 송정 도봉 조향 휴장 피소 구위 탈착 서훈 성북 대천 민변 면화 한돈 건승 예찰 서독 원청 압출 투타 취식 협착 경성 항염 보철 지번 복당 인니 울릉 동독 박리 난도 궁수 실검 질염 염좌 협진 중미 평타 황희 특판 유당 마태 약동 주별 여황 신항 경총 탈장 면민 중주 식립 분변 매집 엄호 의녀 소면 표제 심부 무향 용종 잡사 회춘 다육 족욕 암종 해사 생두 향우 읍장 마물 북항 남강 특송 신우 설악 번외 모객 엄혹 후행 공압 소천 죄책 편백 극혐 하악 치주 심박 요산 연무 타악 청진 저염 작약 전어 유청 도원 내경 과탐 후판 청축 선공 당주 관우 입면 속구 군마 남획 흑미 헌액 완속 혈변 척골 증차 서모 상훈 득녀 본좌 면류 적치 빈출 차환 주희 압통 양갱 설상 망인 판가 재방 담관 습윤 변협 흑마 황변 실축 복속 대실 통섭 태권 차동 신염 시착 승하 황비 현신 차대 마상 돈사 동박 공극 갈변 흑우 용평 흑화 폐선 취준 탐심 난황 낙진 극상 구판 신강 붕소 망대 동대 남혐 차음 위벽 상악 채증'.split())

out={};why=collections.Counter();drop=collections.defaultdict(list)
for w,q,rate,n,plain,hs,E,tags in rows:
    if w in std or w in ext:continue
    if rate<.75 or q<6:continue
    tot=sum(E.values());cand=[h for h,v in hs.items() if v[3]==0]
    if not cand:drop['글자 색 없음'].append(w);continue
    od=odd(tags,n);T=PT.get(w,0)
    if w in YES3:
        best=max(cand,key=lambda h:(E.get(h,0),hs[h][2]));out[w]=[best,hs[best][0],q,'손으로'];why['손으로']+=1;continue
    if od>.4 and w not in KEEP and not(len(w)>=4 and od<.7):drop['이름씨가 아님'].append(w);continue
    fresh=[h for h in cand if not hs[h][1]] or cand
    sc=lambda h:(E.get(h,0)+3*PS.get(w+'|'+h,0)/max(T,1)*min(T,30)/10,hs[h][2])
    best=max(cand,key=sc);e=E.get(best,0);share=e/max(tot,1);g=hs[best];cat=g[5];S=PS.get(w+'|'+best,0);pr=S/max(T,1)
    name=cat in('인명',) or re.search(r'\(\d{3,4}|호는 |본명은|태어난|배우\.|가수\.|정치가|소설가|시인\.',g[0])
    L=len(w);sp=split(w,best);r=None
    wrong=T>=20 and pr<.02 and e<4           # 나란한 문장에서 한 번도 그 한자로 나오지 않는다
    if L==2:
        if name:ok=e>=15 and share>=.85 and (T<20 or pr>=.1)
        elif T>=10:ok=pr>=.33 and S>=4 and (tot<4 or share>=.5) or e>=3 and share>=.6 and pr>=.1 or e>=10 and share>=.8 and pr>=.05 or e>=25 and share>=.85
        else:ok=e>=4 and share>=.7
        if ok and plain and not(T>=10 and pr>=.4):ok=False
        if w in NO2:ok=False
        if w in YES2:ok=True
        if ok:r='두 글자'
        else:drop['두 글자 확인 못 함'].append(f'{w}{best}{e}/{tot},{S}/{T}');continue
    elif plain:
        if not wrong and (L>=4 and sp or L>=3 and e>=3 and share>=.8):r='겹침 확인'
    elif name:
        if e>=10 and share>=.85 and L==3:r='사람'
    elif wrong and L==3 and sp is None:drop['나란한 문장에 없음'].append(w+best);continue
    elif len(fresh)==1 or len(cand)==1:
        if sp is not None and not(wrong and sp>2.5):r='아는 말로 나뉨'
        elif e>=2 and share>=.6:r='한자 확인'
        elif T>=4 and pr>=.25:r='나란한 문장'
        elif L>=4 and not wrong:r='긴 말'
        elif L==3 and (cat=='지명' or PLACE.search(g[0])) and tags.get('NNP',0)>=.6*sum(tags.values()) and not(tot>=3 and share<.5):r='땅 이름'
        else:drop['세 글자 확인 못 함'].append(w+best)
    else:
        if e>=3 and share>=.7:r='여럿 가운데 확인'
        elif T>=5 and pr>=.3:r='여럿 가운데 확인'
        elif L>=3 and sum(split(w,h) is not None for h in cand)==1 and sp is not None:r='아는 말로 나뉨'
        else:drop['뜻이 여럿'].append(w)
    if r:out[w]=[best,g[0],q,r];why[r]+=1
gl={}
for l in open('/home/claude/eval/work/op.jsonl'):
    e=json.loads(l)
    w=e['w'].replace('-','').replace('^','').replace(' ','')
    if w in FIX and e['o']:
        o=''.join(x[0] if isinstance(x,list) else x for x in e['o']);gl.setdefault((w,o),e['d'])
miss=[]
for w,h in FIX.items():
    if w in inv or w in ext or w in std:continue
    g=gl.get((w,h)) or gl.get((w,h.replace('敎','教'))) or ''
    out[w]=[h,g,0,'손으로 고침']
    if not g:miss.append(w+h)
print('풀이 없음',miss,'이미 앎',sum(1 for w in FIX if w in inv or w in ext or w in std))
print(len(out),why)
import random;random.seed(3);SHOW=set()
by=collections.defaultdict(list)
for w,v in out.items():by[v[3]].append(w)
for r,ws in by.items():print('==',r,len(ws),' '.join(w+out[w][0]+str(out[w][2]) for w in (ws if r in SHOW else random.sample(ws,min(40,len(ws))))))
for r,ws in drop.items():print('-- 뺌',r,len(ws),' '.join(random.sample(ws,min(50,len(ws)))))
json.dump(out,open('/home/claude/eval/ten/add_words.json','w'),ensure_ascii=False);json.dump(drop,open('/home/claude/eval/ten/drop_words.json','w'),ensure_ascii=False)
