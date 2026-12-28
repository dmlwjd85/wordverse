# 학습 결과를 실행기가 읽는 자료 하나로 묶는다 → /home/claude/ctx/data.json
import json,base64,collections,pickle,re,sys
import numpy as np
from pred import *
from inv import H,norm
OUT=sys.argv[1] if len(sys.argv)>1 else '/home/claude/ctx/data.json'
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
        bf=np.array([(base_freq(k,s) or 1) for s in ss],float);p=(bf+.5)**.8;p/=p.sum();cl=ss;m=None;sc=1.
    else:
        cl,m,p,sc=v
        if m is None:p=np.ones(len(cl))
        # 예문이 없어 배우지 못한 뜻은 넣지 않는다 (사전 카드에는 그대로 보인다)
    pr=[int(round(float(np.log(x+1e-4))*10)) for x in p]
    n=C0 if len(k)>1 else F
    ks=[keyrow(k,h) for h in cl]
    SENSE[k]=[[str(c) for c in cl],model(m,sc,n) if m is not None else None,pr,ks if len(cl)>1 and any(ks) else 0]
    bits=[CAN.get(k,{}).get(str(c),0)&14 for c in cl]
    if len(cl)>1 and len(set(bits))>1:SENSE[k].append(bits)      # 'can'
multi=[w for w in inv if len(inv[w])>1 and len(w)>1]
for w in multi:add_sense(w)
for w in one:add_sense(w)
RAREV={'정':'正淨','전':'','통':'','대':'','위':''}
for w in verb1:
    for h in RAREV.get(w,''):verb1[w].pop(h,None)
    if len(verb1[w])>1:add_sense(w+'~')
# 1단계: 두 글자 이상
wt_by=collections.defaultdict(dict)
for (w,t),(a,n) in WT.items():wt_by[w][t]=(a,n)
for w in inv:
    if len(w)<2:continue
    v=M1.get(w)
    if v is not None and v[1] is not None:
        m=v[1];assert list(m.classes_)==['O','X']
        r=(RT[w][0]+.5)/(RT[w][1]+1);base=float(np.clip(np.log(r/(1-r)),-5,5));bt=int(round(4*base));tt={}
        for t in wt_by[w]:
            q=int(round(4*tprior(w,t)))
            if abs(q-bt)>2:tt[t]=q
        RIGHT[w]=[model(m,1.,F),bt,tt]
        bad=[t for t,(a,n) in wt_by[w].items() if t and n>=8 and a/n<=.015]
        if bad:BLOCK[w]='|'+'|'.join(bad)+'|'
    else:
        low=RT[w][0]<.6*max(1,RT[w][1])      # 드물게 본 꼬리는 낱말 전체가 의심스러울 때만 막는다
        bad=[t for t,(a,n) in wt_by[w].items() if n>=(3 if low or t and t not in JOSA else 9) and (a+.5)/(n+1)<.5];good=[t for t,(a,n) in wt_by[w].items() if n>=3 and (a+.5)/(n+1)>=.5]
        if v is not None and v[0]==['X'] and not good:BLOCK[w]=1
        elif bad:BLOCK[w]='|'+'|'.join(bad)+'|'
# 사전에 있는 말인데 형태소 분석기가 늘 잘게 나누는 것
FORCE='월말 월초 연말 연초 색지 입대 매초 별말 생방송 일차 이차 남동 진갈색 어학원 매번 매월 매주 매회 배표'.split()
verb1.get('인',{}).pop('鄰',None)
for w in FORCE:BLOCK.pop(w,None);RIGHT.pop(w,None)
# 한 글자
one_t=collections.defaultdict(lambda:collections.defaultdict(lambda:[0.,0.]))
cntt=collections.Counter()
rows=[l.rstrip('\n').split('\t') for l in open('stage1_lab.tsv') if len(l.split('\t',1)[0])==1]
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
std=json.load(open('std_ok.json'));ext=json.load(open('terms_ext.json'))
LEX={}
for w,d in inv.items():
    if len(w)<2:continue
    have={v[0] for v in ext.get(w,[])}
    r=[]
    for h,(g,p,lv,src) in d.items():
        if h and h not in have:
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
BAD=set('송도 전재 행시 민우 선우 서주 내공 예편 한전 재택 이토 태형 사라 모하 일산 보지 오니 정한 고덕 시유 위해 불감 연석 다인 공분 광수 고변 남정 사온 이도 차임 물물 시모 후의 동국 무주 청풍 정인 사사 양제 광중 진과 영유 원도 대덕 대운 우도 좌전 소도 대합 산양 영산 고제 대별 경무 동아 관동 사영 조영 이재 조위 이연 이형 미일 전미 정동 서성 남고 도하 하리 본초 색도 화구 도토 이진 우천 전영 비의 능가 약통 토관 삼분 관방 방산 황룡 삼천 삼고 이극 비룡 청성 시무 호자 대고 후인 교명 반하 심고'.split())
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
weak={}
for w in LEX:
    a,n=RT.get(w,(0,0))
    if w in ext and w not in ref:continue
    if n>=4 and a/n<.5 and w not in RIGHT and not any('교과' in v[1] for v in inv.get(w,{}).values()):weak[w]=1
    if w in std and w not in inv and len(w)==2 and n<6:weak[w]=1
# 붙여 쓴 말의 조각으로 써도 되는 낱말
strong={}
for w in set(inv)|set(std):
    a,n=RT.get(w,(0,0))
    if w in inv and '' in inv[w] and SHARE.get(w,.5)>.2:continue
    if len(w)>=3 or (n>=25 and a/n>.93) or (n>=200 and a/n>.85):strong[w]=1
NATIVE=[]
sil=re.compile('^[가-힣]{2,6}$')
for l in open('kr.jsonl'):
    e=json.loads(l)
    if sil.match(e['w'] or '') and e['lv'] in('초급','중급','고급','없음') and not H.search(e['h'] or '') and e['p'] in('명사','부사','대명사','수사') and e['w'] not in inv:NATIVE.append(e['w'])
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
SCH=set()
for l in list(open('/home/claude/eval/test/terms.txt'))+['기본 '+x for x in open('school_base.txt')]:
    if l.strip() and l[0]!='#':
        for x in l.split()[1:]:
            w,_,h=x.partition(':')
            if w in inv and h in inv[w] and len(inv[w])>1:SCH.add(w+':'+h)
            elif w in inv and len(inv[w])>1 and h:
                g=norm(w,h)[0]
                if g in inv[w]:SCH.add(w+':'+g)
                else:print('교과 뜻 없음',w,h,list(inv[w]))
SUF=dict(zip('적성화용실자율률량력점선품물회군왕탑법심병약균체질층급학족별편중후내간국','的性化用室者率率量力點線品物會軍王塔法心病藥菌體質層級學族別便中後內間國'))
for w in('세상에','공으로'):LEX.pop(w,None)
LONG=[w for w in json.load(open('longs.json')) if w not in LEX]+[w for w in json.load(open('longs_unk.json')) if w not in LEX and w[-1] not in'가도과인의로나야이은는와지자대']
print('긴 낱말',len(LONG))
_N=json.load(open('natives.json'))
ONE.pop('제',None)      # 제6번(第)은 자리로 알 수 있고, 나머지 '제'는 거의 '저의'
D={'nw':' '.join(sorted(set(_N['w'])|{'아기자기'})),'neg':_N['v'],'nv':json.load(open('nvout.json')),'long':' '.join(sorted(LONG)),'v':1,'suf':SUF,'pairs':json.load(open('newpairs.json')),'mu':MUT,'share':1.2,'school':' '.join(sorted(SCH)),'school1':1.5,'surf':surf,'bare':' '.join(bare),'E':b64(np.fromfile('emb.i8','int8')),'sif':b64(np.fromfile('sif.u8','uint8')),'tails':' '.join(tl),
 'w':b64(np.concatenate(W)),'sense':SENSE,'right':RIGHT,'blockT':BLOCK,'one':ONE,'oneGloss':G,'verb':VERB,'lex':LEX,'weak':' '.join(weak),'strong':' '.join(sorted(strong)),
 'native':' '.join(sorted(set(NATIVE))),'after':''.join(sorted(set('적성화용장실기자인률율량력점면선각형식지비료품물부회원사군왕문탑산강관서법제소국도시읍면동리권금세액수심감증병약균체질층대급생명호차번판론학과계단당파족씨제별편'))),
 'vote':{'':1.0,'주변 표현':1.6,'예문 비교':1.5,'낱말의 쓰임':1.0,'가까운 표현':1.5,'주변 표현과 예문':.6},'lessonVote':{'수업 문맥':5.,'페이지 주제':2.0,'문장 주제':1.0,'문장 속 표현':.8,'주어와 목적어':2.,'교과·메뉴 표현':1.5},'beta':BETA,'sure':.8,'oneMin':.6,'mute':'|이이:李珥|'}
json.dump(D,open(OUT,'w'),ensure_ascii=False,separators=(',',':'))
print('무게',at,'뜻 고르기',len(SENSE),'맞는지',len(RIGHT),'막는 말',len(BLOCK),'한 글자',len(ONE),'새 낱말',len(LEX),'(기초사전',n_inv,') 약한 말',len(weak),'조각',len(strong))
print({k:round(len(json.dumps(v,ensure_ascii=False).encode())/1e6,2) for k,v in D.items()})
