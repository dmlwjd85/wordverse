import json,collections,random,re,sys,os
sys.path.insert(0,'/home/claude/eval/work');os.chdir('/home/claude/eval/work')
from inv import norm
V=json.load(open('/home/claude/eval/ten/vocab_final.json'));inv=json.load(open('/home/claude/eval/w10/inv.json'));rt=json.load(open('/home/claude/eval/w10/rt.json'))
C=collections.defaultdict(collections.Counter)
for f in('ja','zh'):
    for w,v in json.load(open(f'/home/claude/eval/ten/mine_{f}.json')):
        for h,n in v:
            h2,b=norm(w,h)
            if h2 and not b:C[w][h2]+=n
print('찾은 말',len(C),collections.Counter(min(len(w),9) for w in C))
BADEND=set('과이은의만에는을를와나고라야든요며면들');SOFT=set('도가로지인')
OKEND=set('결과 효과 회의 주의 분야 사고 보고 합의 협의 정리 관리 심리 처리 수리 권리 논리 원리 윤리 대리 요리 광고 권고 경고 최고 창고 정의 강의 문의 동의 결의 건의 주의 의의 평화 도로 진로 경로 통로 기로 분만 불만 자만 제의 논의 토의 상의 호의 악의 고의 명의 사이 차이 변이 전이 추이 용이 특이 이의 가요 필요 수요 주요 개요 소요 중요 동요 평야 시야 화면 표면 장면 측면 전면 정면 방면 국면 이면 내면 외면 단면 도면 지면 평면 수면 가면 라면 냉면 역사 성과 통과 여과 투과 경과 초과 외과 내과 안과 치과'.split())
out={};two=[];soft=[]
for w,c in C.items():
    if w in inv:continue
    (h,n),*r=c.most_common();tot=sum(c.values())
    if n/tot<.7:continue
    if re.match('^[년월일시분초]|^(?:개월|시간|번째|주간|세기|만명|억원|천명|인당|하기|호점|호차)',w) and not re.match('^(?:일본|일반|일상|일정|일일|일부|일대|일제|일시|일신|일방|시대|시민|시장|시청|시정|시내|시외|시즌|시험|시설|시각|시간표|시조|분석|분야|분리|분류|분할|분단|분위|분쟁|분자|분배|분포|초등|초기|초고|초대|초저|초전|초급|초월|월드|월간|월급|월세)',w):continue
    if len(w)==2:
        two.append((n,w,h,tot));continue
    if w[-1] in BADEND and not(len(w)>=4 and w[-2:] in inv and h[-2:] in inv[w[-2:]] and w[-2:] in OKEND):soft.append((n,w,h));continue
    if w[-1] in SOFT and n<5 and w[:-1] in inv:soft.append((n,w,h));continue
    if n>=3 or n>=2 and len(w)>=4:out[w]=[h,'',n,'나란한 문장에서 찾음']
print('더할 후보',len(out),collections.Counter(len(w) for w in out));two.sort(reverse=True)
print('두 글자',len(two),' '.join(f'{w}{h}{n}/{t}' for n,w,h,t in two[:260]))
soft.sort(reverse=True);print('끝이 토씨 같은 것',len(soft),' '.join(f'{w}{h}{n}' for n,w,h in soft[:120]))
T2='탈북 북핵 미중 한중 중일 미영 백년 십년 십대 원곡 루수 난수 배지 응력 접지 성구 용자 이교 흑연 황하 후한 친왕 거탑 마족 마인 마신 구룡 북두 흑표 총신 총병 함상 함교 탄막 제균 포집 촬상 관왕 준급 주회 뇌내 현내 현립 현민 삼위 북양 본품 배면 흑암 모두 항례 내해 대함 광전 결착 복조 신제 제염 대향 다용 이축 발증 측광 신착 서지 색역 본학 단핵 전리 거유 강전 당역 폐관 공창 환초 간체 번체 성회 권병 외인 접지 필견 참주 철완 부회 부포 다대 역가 십수 수십'.split()
drop2=set('거유 모두 외인 필견 다대 역가 강전 본품'.split())
for n,w,h,t in two:
    if w in T2 and w not in drop2:out[w]=[h,'',n,'나란한 문장에서 찾음']
out['동시간대']=['同時間帶','',9,'손으로'];out['김씨']=['金氏','',9,'손으로']
json.dump(out,open('/home/claude/eval/ten/mined.json','w'),ensure_ascii=False);json.dump(two,open('/home/claude/eval/ten/mined2.json','w'),ensure_ascii=False)
