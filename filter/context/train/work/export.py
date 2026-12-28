# 학습 결과를 실행기가 읽는 자료 하나로 묶는다 → /home/claude/ctx/data.json
import json,base64,collections,pickle,re,sys
import numpy as np
from pred import *
from inv import H,norm
OUT=sys.argv[1] if len(sys.argv)>1 else '/home/claude/eval/w10/data.json'
b64=lambda a:base64.b64encode(np.asarray(a).tobytes()).decode()
em=json.load(open('emb.json'));nv=len(em['stems'])
by=[[] for _ in range(nv)];vb=[False]*nv;bare=[]
for s,i,v in em['surf']:
    if i:by[i].append(s);vb[i]=bool(v)
    else:bare.append(s)
surf='\n'.join(('~' if vb[i] else '')+' '.join(by[i]) for i in range(nv))
tl=[t for t,n in json.load(open('tails.json'))[:3010] if t]
W=[];at=0
def model(m,sc,n,order=None):
    """선형 모델 → 정수 행"""
    global at
    C=m.coef_.astype('float64');b=m.intercept_.astype('float64')
    if order is not None and len(C)>1:C=C[order];b=b[order]
    C=C[:,:n];q=np.abs(C).max()/127
    W.append(np.clip(np.round(C/q),-127,127).astype('int8').ravel())
    # 학습 특징은 원래 크기 그대로다 (정수/42 → 실수)
    r=[at,len(m.classes_),n,float('%.5g'%(q*sc))]+[round(float(v*sc),2) for v in b]
    at+=C.size;return r
CI=[];CW=[];cat=0;cwt=0
def clue(m,sc,cue,n0):
    """뜻을 가르는 둘레 낱말의 번호와 무게"""
    global cat,cwt
    C=m.coef_[:,F:].astype('float64')*sc
    keep=np.where(np.abs(C).max(0)>=.12)[0]
    if not len(keep):return 0
    C=C[:,keep];q=np.abs(C).max()/127
    CI.append(np.array([cue[i] for i in keep],'uint16'));CW.append(np.clip(np.round(C/q),-127,127).astype('int8').ravel())
    r=[cat,len(keep),cwt,float('%.4g'%q)];cat+=len(keep);cwt+=C.size;return r
KEYS=json.load(open('keys.json'));stem_ix=None
JOSA=set('을 를 이 가 은 는 의 에 도 와 과 로 으로 만 에서 까지 부터 보다 처럼 마다 이나 나 이라 라고 이라고'.split())
SENSE={};RIGHT={};BLOCK={}
def keyrow(k,h):
    r=[]
    for i,v in KEYS.get(k,{}).get(h,[]):r+=[i,int(round(v*10))]
    return r
def add_sense(k):
    v=M2.get(k);ss=senses(k)
    if v is None or not v[0]:
        bf=np.array([(base_freq(k,s) or 1) for s in ss],float);p=(bf+.5)**.8;p/=p.sum();cl=ss;m=None;sc=1.;cue=None
    else:
        cl,m,p,sc,cue=v
        if m is None:p=np.ones(len(cl))
        # 예문이 없어 배우지 못한 뜻은 넣지 않는다 (사전 카드에는 그대로 보인다)
    pr=[int(round(float(np.log(x+1e-4))*10)) for x in p]
    n=C0 if len(k)>1 else F
    ks=[keyrow(k,h) for h in cl]
    SENSE[k]=[[str(c) for c in cl],model(m,sc,n) if m is not None else None,pr,ks if len(cl)>1 and any(ks) else 0]
    bits=[CAN.get(k,{}).get(str(c),0)&14 for c in cl]
    can=bits if len(cl)>1 and len(set(bits))>1 else 0      # 'can'
    cu=clue(m,sc,cue,n) if m is not None and cue else 0
    if can or cu:SENSE[k].append(can)
    if cu:SENSE[k].append(cu)
multi=[w for w in inv if len(inv[w])>1 and len(w)>1]
for w in multi:add_sense(w)
for w in one:add_sense(w)
RAREV={'정':'正淨','전':'','통':'','대':'','위':''}
for w in verb1:
    for h in RAREV.get(w,''):verb1[w].pop(h,None)
    if len(verb1[w])>1:add_sense(w+'~')
# 1단계: 두 글자 이상
OLDS=set(json.load(open('/home/claude/ctx_180/data.json'))['strong'].split())
OLDB={w for w,v in json.load(open('/home/claude/ctx_180/data.json'))['blockT'].items() if v==1}
FORCE0=set('월말 월초 연말 연초 색지 입대 매초 별말 생방송 일차 이차 남동 진갈색 어학원 매번 매월 매주 매회 배표 신촌 본편 저점 고점 동축 왜왕 노원 전임상 동측 타주 점촌 흑역사 공압 반중 양강 금천 다자 역삼'.split())
wt_by=collections.defaultdict(dict)
for (w,t),(a,n) in WT.items():wt_by[w][t]=(a,n)
for w in inv:
    if len(w)<2:continue
    v=M1.get(w);nn=RT[w][1];rr=RT[w][0]/max(nn,1)
    # 거의 늘 맞는 말과 거의 늘 아닌 말은 모델 없이 정한다
    if nn>=100 and rr<=.02 and w not in FORCE0:BLOCK[w]=1;continue
    if v is not None and v[1] is not None and not(nn>=100 and rr>=.99):
        m=v[1];assert list(m.classes_)==['O','X']
        r=(RT[w][0]+.5)/(RT[w][1]+1);base=float(np.clip(np.log(r/(1-r)),-5,5));bt=int(round(4*base));tt={}
        for t in wt_by[w]:
            q=int(round(4*tprior(w,t)))
            a_,n_=wt_by[w][t]
            # 셀 때마다 맞았던 꼬리는 모델에 묻지 않는다 (예문을 뽑을 때도 건너뛴 자리다)
            if n_>=40 and a_/n_>=.985:q=60
            elif n_>=15 and a_==n_:q=max(q,35)
            if abs(q-bt)>2:tt[t]=q
        RIGHT[w]=[model(m,1.,F),bt,tt]
        bad=[t for t,(a,n) in wt_by[w].items() if t and n>=8 and a/n<=.015]
        if bad:BLOCK[w]='|'+'|'.join(bad)+'|'
    else:
        low=RT[w][0]<.6*max(1,RT[w][1])      # 드물게 본 꼬리는 낱말 전체가 의심스러울 때만 막는다
        bad=[t for t,(a,n) in wt_by[w].items() if n>=(3 if low or t and t not in JOSA else 9) and (a+.5)/(n+1)<.5];good=[t for t,(a,n) in wt_by[w].items() if n>=3 and (a+.5)/(n+1)>=.5]
        if v is not None and v[0]==['X'] and not good and (nn>=10 or len(w)==2 or w in OLDB):BLOCK[w]=1
        elif bad:BLOCK[w]='|'+'|'.join(bad)+'|'
# 사전에 있는 말인데 형태소 분석기가 늘 잘게 나누는 것
FORCE='월말 월초 연말 연초 색지 입대 매초 별말 생방송 일차 이차 남동 진갈색 어학원 매번 매월 매주 매회 배표'.split()
EXTRA_TERM=set()
for l in list(open('/home/claude/eval/test/terms.txt'))+list(open('school_base.txt')):
    if l[0]!='#':EXTRA_TERM|={x.partition(':')[0] for x in l.split() if len(x.partition(':')[0])>1}
VOC=json.load(open('/home/claude/eval/ten/vocab_all.json'))
NATIVE2='만들기 찾기 알림 꾸미기 짓기 살리기 알기 찍기 배우기 키우기 줄이기 알아보기 쌓기 뽑기 돕기 넣기 따기 타기 모으기 맞추기 달기 남기기 접기 올리기 세우기 맺기 만나기 돌리기 팔기 짜기 지키기 입기 둘러보기 갖기 가꾸기 보내기 보기 잡기 읽기 쓰기 고르기 바꾸기 기르기 살피기 살펴보기 익히기 풀기 붙이기 옮기기 이어가기 되돌아보기 돌아보기 해보기 늘리기 지우기 닦기 씻기 치우기 버리기 줍기 걷기 달리기 뛰기 던지기 막기 싸우기 이기기 채우기 비우기 맞히기 빼기 더하기 곱하기 묶기 나누기 견주기 헤아리기 떠올리기 그려보기 써보기 말해보기 만들어보기 들려주기 들어보기 느끼기 즐기기 누리기 펼치기 이루기 깨기 부르기 듣기 어림하기 정하기 전하기 구하기 가르기 고치기 다지기 다듬기 높이기 낮추기 끊기 엮기 엿보기 꿰기 끼우기 그려넣기 색칠하기 따라하기 잇기 이어붙이기 뛰어넘기 넘기 매달리기 오르기 구르기 치기 차기 받기 주고받기 겨루기 뒤집기 놓기 놓아보기 짝짓기 무리짓기 벗어나기 물려주기 물들이기 뜨기 깁기 엮어읽기 톺아보기 훑어보기 찾아보기 풀어보기 세어보기 잡힌 잡는 만든 만드는 찾는 찾은 맞는 좋은 높은 낮은 많은 적은 작은 어린 넘치는 섞인 걸린 깃든 담은 담긴 심은 자란 빠른 같은 지키는 배우는 배운 알맞은 어울리는 돋보이는 이끄는 이끌 걸맞은 뛰어난 벗어난 넘는 넘어선 이루는 이룬 이루어진 느끼는 남는 남긴 새로운 다른 모든 아름다운 즐거운 신나는 재미있는 살아있는 하나되는 함께하는 찾아가는 찾아오는 꿈꾸는 떠나는 따뜻한 푸른 맑은 밝은 넓은 좁은 깊은 얕은 가까운 뜨거운 차가운 무거운 가벼운 어려운 쉬운 더운 추운 젊은 늙은 낡은 사이버 인터넷 디지털 온라인 오프라인 스마트 글로벌 에너지 데이터 컴퓨터 소프트웨어 하드웨어 서비스 시스템 네트워크 프로그램 게임 미디어 콘텐츠 이벤트 마케팅 브랜드 디자인 패션 스포츠 센터 리더 그룹 클럽 버스 택시 트럭 카드 플라스틱 비닐 콘크리트 시멘트 페인트 가스 엔진 모터 배터리 레이저 로봇 드론 카메라 비디오 오디오 라디오 텔레비전 모바일 블로그 유튜브 메일 이메일 메시지 파일 서버 클라우드 코로나 바이러스 백신 알레르기 스트레스 다이어트 헬스 요가 마사지 그리스도 아이유 배기 박이 바기 치기 내기 잡이 살이 맞이 지기 걸이 놀이 붙이 받이 꽂이'.split()
SSI=[w for w in VOC if len(w)==2 and w[1]=='씨']
OKN='신촌 본편 저점 고점 동축 왜왕 노원 전임상 동측 타주 점촌 흑역사 공압 반중 양강 금천 다자 역삼 그전 일층 양옆 별첨 내식성 차내 광역수사 전항 영점 월내 회상록 검사제 오선 선도주 어조사 가공전선 입면도 산악지 내외국 난수 점내 수방 노광 벽력 준걸 혈중 천년 변전 충혼 포만 도선 천리 양막 별것'.split()
JL=set('과도가로이은의인만에는을를와나고지라야든요')
FORCE=FORCE+SSI+OKN+[w for w in inv if len(w)>=4 and w[-1] not in JL and (RT[w][1]<5 or RT[w][0]/max(RT[w][1],1)>=.1)]+[w for w,v in VOC.items() if w[-1] not in JL and (len(w)>=4 or len(w)==3 and (RT[w][1]<3 or RT[w][0]/max(RT[w][1],1)>=.3))]
verb1.get('인',{}).pop('鄰',None)
for w in FORCE:BLOCK.pop(w,None);RIGHT.pop(w,None)
# 한방에 해결하다: 우리말이다
for w,t in (('한방','에'),('한방','으로')):
    v=BLOCK.get(w,'|')
    if v!=1 and '|'+t+'|' not in v:BLOCK[w]=v+t+'|'
# 한 글자
one_t=collections.defaultdict(lambda:collections.defaultdict(lambda:[0.,0.]))
cntt=collections.Counter()
rows=[l.rstrip('\n').split('\t') for f in ('stage1_lab.tsv','s2a_lab.tsv') for l in open(f) if len(l.split('\t',1)[0])==1]
for r in rows:
    v=one_t[r[0]][r[1]];k='X' if r[4]=='X' or r[4].startswith('X:') else TAG.get(r[4],'X');v[0]+=k!='X';v[1]+=1
ONE={}
for c in one:
    v=M1.get(c)
    tags=collections.OrderedDict()
    bf={h:1 for h in one[c]}
    for h,(g,ts) in one[c].items():
        for x in ts:tags.setdefault(T2[x],[]).append(h)
    allow=[t for t,(a,n) in one_t[c].items() if a/n>=.04 and a>=1] if v else []
    if v is None:continue
    if v[1] is None:
        if v[0][0]=='X':continue
        ONE[c]=['|'+'|'.join(allow)+'|',[v[0][0],None],tags];continue
    m=v[1];tt={}
    for t in allow:
        o=KT.get(c,{}).get(t)
        if o is not None and np.abs(o*.7).max()>=.4:tt[t]=[int(round(float(x)*7)) for x in o]
    ONE[c]=['|'+'|'.join(allow)+'|',[''.join(m.classes_),model(m,1.,F)],tags,tt]
# 새로 읽을 낱말
BAD=set('송도 전재 행시 민우 선우 서주 내공 예편 한전 재택 이토 태형 사라 모하 일산 보지 오니 정한 고덕 시유 위해 불감 연석 다인 공분 광수 고변 남정 사온 이도 차임 물물 시모 후의 동국 무주 청풍 정인 사사 양제 광중 진과 영유 원도 대덕 대운 우도 좌전 소도 대합 산양 영산 고제 대별 경무 동아 관동 사영 조영 이재 조위 이연 이형 미일 전미 정동 서성 남고 도하 하리 본초 색도 화구 도토 이진 우천 전영 비의 능가 약통 토관 삼분 관방 방산 황룡 삼천 삼고 이극 비룡 청성 시무 호자 대고 후인 교명 반하 심고'.split())
_o=json.load(open('/home/claude/ctx_180/data.json'));OLDW=set(_o['lex'])|set(_o['sense'])|(set(json.load(open('cover_lex.json')))-(BAD-set('공분 능가 산양 방산 대별 관동'.split()))-set('풍기 사일 포지 이가 다비 핵과 해도 간색 '.split())-set('남아 문달 오미 등자 상옥 주국 안가 세마 대서 사미 화지 수간 전고 일물 동항 이진 상천 파두 준걸 점내 포만 차내 수방 변전 미추 오문'.split()))     # 원래 사전에는 있지만 후보가 여럿이라 정하지 못하던 말
std=json.load(open('std_ok.json'));ext=json.load(open('terms_ext.json'))
LEX={}
for w,d in inv.items():
    if len(w)<2:continue
    have={v[0] for v in ext.get(w,[])}
    r=[]
    for h,(g,p,lv,src) in d.items():
        if h and (h not in have or len(d)==1 and w in OLDW):
            r.append([h,g,base_freq(w,h)])
    if r:
        r.sort(key=lambda v:-v[2]);LEX[w]=[[h,g] for h,g,_ in r]
n_inv=len(LEX)
DROP=set('부문장 관계사 지방대 기사당'.split())
for w,(h,g,n) in std.items():
    if w in inv or w in ext or w in DROP or len(w)<2:continue
    LEX[w]=[[h,g]]
ref=json.load(open('refused.json'))
for w in [w for w in LEX if w.endswith('다') and all(h.endswith('·') for h,_ in LEX[w])]:del LEX[w]      # 기억나다 → 기억 + 나다 로 읽는다
from native_share import NOTNATIVE
kn=set()
for l in open('kr.jsonl'):
    e=json.loads(l)
    if e['w'] and e['h']=='':kn.add(e['w'])
n_ref=0
for w,ss in ref.items():
    if len(inv.get(w,{}))!=1 or w in BAD or (w in kn and w not in NOTNATIVE):continue
    a,n=RT.get(w,(0,0));h=ss[0][0]
    if (n>=3 and a/n>=.9) or (n>=15 and a/n>=.6 and w in RIGHT):LEX[w]=[[h,ss[0][2]]];n_ref+=1
    elif len(w)>=4 or (len(w)==3 and (n==0 or a/n>=.6)):LEX[w]=[[h,ss[0][2]]];n_ref+=1
print('건너뛰던 말을 되살림',n_ref)
# 붙여 쓴 여러 낱말: 세시풍속, 가정통신문
from inv import H as _H
cntw=pickle.load(open('std_new.pkl','rb'))[0];n_mw=0
for f in('kr.jsonl','st.jsonl'):
    for l in open(f):
        e=json.loads(l);w=e['w'] or ''
        if not re.search(r'[ ^]',w) or not e['s']:continue
        j=re.sub(r'[-^ㆍ ]','',w)
        if j in inv or j in LEX or not 4<=len(j)<=9 or (f[0]=='s' and cntw.get(j,0)<2):continue
        o=e.get('h') if f[0]=='k' else ''.join(x[0] for x in e['o'])
        if not o or not _H.search(o):continue
        h,b=norm(j,o)
        if h and h.replace('·',''):LEX[j]=[[h,re.sub('<[^>]+>','',e['s'][0]['d']).split('. ')[0].replace('\xa0',' ')[:90]]];n_mw+=1
print('붙여 쓴 말',n_mw)
weak={};FS=set(FORCE)|EXTRA_TERM
for w in LEX:
    if w in FS:continue
    a,n=RT.get(w,(0,0))
    if w in ext and w not in ref:continue
    if n>=4 and a/n<.5 and w not in RIGHT and not any('교과' in v[1] for v in inv.get(w,{}).values()):weak[w]=1
    if w in std and w not in inv and len(w)==2 and n<6:weak[w]=1
# 붙여 쓴 말의 조각으로 써도 되는 낱말
strong={};BOTH=set()
for w in set(inv)|set(std):
    a,n=RT.get(w,(0,0))
    if w in inv and '' in inv[w] and SHARE.get(w,.5)>.2:
        if n>=100 and a/n>.85 and len(w)>1:BOTH.add(w)
        continue
    lv=any(v[2] for k_,v in inv.get(w,{}).items() if k_)
    if len(w)>=3 or (n>=25 and a/n>.93 and (lv or n>=400 or w in OLDS)) or (n>=200 and a/n>.85 and lv) or w in OLDS and (n<100 or a/n>=.4):strong[w]=1
# 어미나 토씨와 모양이 같아 붙은 말의 조각으로 쓰면 안 되는 말: 무엇+인지, 부추+기고
for w in '이고 이며 이나 은은 고로 세세 실로 실은 기실 한은 하한 별로 과로 과도 번째 하사 인고 지파 보우 도적'.split():strong.pop(w,None)
# 한자어 뒤에서는 낱말이지만(계약해지) 우리말 뒤에서는 어미일 때가 많은 것(똑똑해지는)
ENDS='인지 기고 해지 유식 기모 여야 질의 함의 여가 하대 의의 도하 지지 해시 여지 요지 기만 기한 자아 간과 간만 당도 별도 별일 고시 요로 요도 지도 기도 이자 대기 하단 이사 당일 여인 하여 해서 하자 하기 되기 되고'.split()
NATIVE=[]
sil=re.compile('^[가-힣]{2,6}$')
for l in open('kr.jsonl'):
    e=json.loads(l)
    if sil.match(e['w'] or '') and e['lv'] in('초급','중급','고급','없음') and not H.search(e['h'] or '') and e['p'] in('명사','부사','대명사','수사') and e['w'] not in inv:NATIVE.append(e['w'])
NATIVE+=NATIVE2
VERB={}
for c,d in verb1.items():
    r=sorted(d,key=lambda h:-base_freq(c+'~',h));VERB[c]=[[h,d[h][0]] for h in r]
G={c+h:v[0] for c,d in one.items() for h,v in d.items() if h and v[0]}
# 한자를 나눠 쓰는 정도의 기준값
_mu=collections.defaultdict(list)
for l in open('agree.tsv'):
    _,w,ss=l.rstrip('\n').split('\t')
    for x in ss.split(','):
        h,_,c=x.rpartition(':')
        for a_,b_,v in zip(w,h,c.split('/')):
            if b_!='·':_mu[a_+b_].append(int(v))
MUT={}
for k,v in _mu.items():
    m=(sum(v)+.72*20)/(len(v)+20)
    if abs(m-.7)>.15:MUT[k]=int(round(m*10))
SCH=set();TERM=set()
for l in list(open('/home/claude/eval/test/terms.txt'))+['기본 '+x for x in open('school_base.txt')]:
    if l.strip() and l[0]!='#':
        for x in l.split()[1:]:
            w,_,h=x.partition(':')
            if len(w)>1 and h:TERM.add(w)
            if w in inv and h in inv[w] and len(inv[w])>1:SCH.add(w+':'+h)
            elif w in inv and set(h)=={'·'} and '' in inv[w]:SCH.add(w+':')
            elif w in inv and len(inv[w])>1 and h:
                g=norm(w,h)[0]
                if g in inv[w]:SCH.add(w+':'+g)
                else:print('교과 뜻 없음',w,h,list(inv[w]))
TERM|=set('일기도 자유시 정형시 산문시 서정시 서사시 다항식 단항식 과산화 최단 보안경 발생원 관동 관북 군역 나전 다독 동극 귀의 금석 한대 온대 냉대 열대 전개도 단면도 입면도 측면도 평면도 정면도 조각도 순서도 해부도 이암 사암 역암 전항 후항 이항 외항 내항 동치 심해 하구 치어 만주 세분 영점 남중 정남 정북 정동 정서 오선 저수 위인 무신 문신 의병 승병 관군 반사로 사분의 황경 황도 모식도 아악 향악 당악 정악 생채 채소 삼강 오륜 실학 서학 동학 하지 동지 춘분 추분 고기압 저기압 전선면 등고선 분지 고원 평야 간척지 선상지 삼각주 범람원 석회암 현무암 화강암 퇴적암 변성암 화성암 편마암 대리암 규암 셰일 용해 용액 용매 용질 응결 증발 승화 기화 액화 연소 소화 화석 지층 단층 습곡 침식 운반 퇴적 수평면 남회귀선 북회귀선 위도 경도 적도 본초 자오선 이심률 공전 자전 주전원 관성 중력 부력 탄성력 마찰력 전류 전압 저항 직렬 병렬 전지 전구 도선 자기장 자석 극 물리 화학 생물 지학'.split())
SUF=dict(zip('적성화용실자율률량력점선품물회군왕탑법심병약균체질층급학족별편중후내간국상하전외측식론비료형','的性化用室者率率量力點線品物會軍王塔法心病藥菌體質層級學族別便中後內間國上下前外側式論費料型'))
for w in('세상에','공으로'):LEX.pop(w,None)
LONG=[w for w in json.load(open('longs.json')) if w not in LEX]+[w for w in json.load(open('longs_unk.json')) if w not in LEX and w[-1] not in'가도과인의로나야이은는와지자대']
print('긴 낱말',len(LONG))
_N=json.load(open('natives.json'))
ONE.pop('제',None)      # 제6번(第)은 자리로 알 수 있고, 나머지 '제'는 거의 '저의'
D={'nw':' '.join(sorted(set(_N['w'])|set('이시우 박태준 정세운 이상협 이현일 이준경 문현진 기성용 정세균 서경식 문형진 주승용 이대호 박지성 신정순 장성택 신지애 추신수 정명석 황교안 박주영 문정인 한민구 안철수 이해승 선동열 윤종신 정대세 박연차 이설주 왕가위 장필순 이진우 성시경 엄정화 안재현 장국영 최지우 이수영 서태지 이종석 황치열 신혜성 이영수 허영생 마동석 이미숙 이문세 유소연 윤미래 장재인 이승기 박해진 이재록 홍진영 최진실 이은혜 박명수 전지현 박진영 홍상수 박민영 이기광 신동혁 이재현 왕대륙 장학우 이극강 이준기 박보검 신격호 아기자기 예스러운 예스럽 예스럽게 예스럽다 예스러움 쌍스러운 쌍스럽 쌍스럽게 쌍스럽다 고쯤 고만큼 조만큼 조대로 사랑꾼 지근거리는 지근거리다 지근거려 도려내'.split()))),'neg':_N['v'],'nv':json.load(open('nvout.json')),'long':' '.join(sorted(LONG)),'v':1,'suf':SUF,'pairs':json.load(open('newpairs.json')),'mu':MUT,'share':1.2,'school':' '.join(sorted(SCH)),'school1':1.5,'surf':surf,'bare':' '.join(bare),'E':b64(np.fromfile('emb.i8','int8')),'sif':b64(np.fromfile('sif.u8','uint8')),'tails':' '.join(tl),
 'w':b64(np.concatenate(W)),'ci':b64(np.concatenate(CI)),'cw':b64(np.concatenate(CW)),'sense':SENSE,'right':RIGHT,'blockT':BLOCK,'one':ONE,'oneGloss':G,'verb':VERB,'lex':LEX,'weak':' '.join(weak),'strong':' '.join(sorted(strong)),
 'native':' '.join(sorted(set(NATIVE))),'term':' '.join(sorted(TERM)),'act':' '.join(json.load(open('act.json'))),'both':' '.join(sorted(BOTH|{'재기','심기','돌기'})),'ends':'|'+'|'.join(ENDS)+'|','after':''.join(sorted(set('적성화용장실기자인률율량력점면선각형식지비료품물부회원사군왕문탑산강관서법제소국도시읍면동리권금세액수심감증병약균체질층대급생명호차번판론학과계단당파족씨제별편'))),
 'vote':{'':1.0,'주변 표현':1.6,'예문 비교':1.5,'낱말의 쓰임':1.0,'가까운 표현':1.5,'주변 표현과 예문':.6},'lessonVote':{'수업 문맥':5.,'페이지 주제':2.0,'문장 주제':1.0,'문장 속 표현':.8,'주어와 목적어':2.,'교과·메뉴 표현':1.5},'beta':BETA,'sure':.8,'oneMin':.6,'mute':'|이이:李珥|'}
for w in VOC:
    if w in D['lex'] and len(D['lex'][w][0])==2:D['lex'][w][0]=list(D['lex'][w][0])+[1]
json.dump(D,open(OUT,'w'),ensure_ascii=False,separators=(',',':'))
print('무게',at,'뜻 고르기',len(SENSE),'맞는지',len(RIGHT),'막는 말',len(BLOCK),'한 글자',len(ONE),'새 낱말',len(LEX),'(기초사전',n_inv,') 약한 말',len(weak),'조각',len(strong))
print({k:round(len(json.dumps(v,ensure_ascii=False).encode())/1e6,2) for k,v in D.items()})
