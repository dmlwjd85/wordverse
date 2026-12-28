# 말마디 통계 → 줄기 표(prefix table)와 꼬리(조사·어미) 표
import pickle,re,collections,json
eoj=pickle.load(open('eoj.pkl','rb'))
CON={'NNG','NNP','XR','VV','VA','MAG','NR','VV-R','VV-I','VA-R','VA-I'}
def base(t):return t.split('-')[0]
unit=collections.defaultdict(collections.Counter)   # 표면 → 줄기
tail=collections.Counter()      # 이름씨 뒤 꼬리
tailv=collections.Counter()
nounend=collections.Counter()
tok=0
P=re.compile(r'(.+?)/([A-Z_\-]+):(-?\d+),(\d+)')
for (w,ana),n in eoj.items():
    core=w.strip('.,!?"\'“”‘’()…·')
    off=w.index(core) if core else 0
    ms=[]
    for a in ana.split('+'):
        m=P.fullmatch(a)
        if not m:ms=None;break
        f,t,s,l=m.group(1),base(m.group(2)),int(m.group(3))-off,int(m.group(4))
        if t[0]=='S' or s<0:continue
        ms.append((f,t,s,s+max(l,0)))
    if not ms:continue
    last=None
    for i,(f,t,s,e) in enumerate(ms):
        if t in CON and e>s:
            sf=core[s:e]
            stem=('~' if t in('VV','VA') else '')+f
            # 뒤 형태소와 한 글자에 겹치면 겉모습은 그 글자까지
            unit[sf][stem]+=n;tok+=n
            last=(i,t,e)
    # 끝 이름씨 뒤 꼬리
    k=None
    for i,(f,t,s,e) in enumerate(ms):
        if t in('NNG','NNP','NNB','NR','XR','XSN','NP'):k=i
    if k is not None:
        e=ms[k][3];r=core[e:]
        # 마지막 이름씨 뒤가 조사/어미/접미사뿐인지
        if all(t[0] in 'JEVX' for _,t,_,_ in ms[k+1:]) and not any(t in('VV','VA') for _,t,_,_ in ms[k+1:]):
            if ms[k][1]!='XSN':tail[r]+=n
            nounend[(ms[k][1],r)]+=n
print('units',len(unit),tok,'tails',len(tail))
tab={}
for s,c in unit.items():
    tot=sum(c.values());st,n=c.most_common(1)[0]
    if tot<8 or len(s)>7:continue
    if n/tot<.5 and tot<200:continue
    tab[s]=(st,tot)
print('표',len(tab))
cov=0
rows=sorted(tab.items(),key=lambda x:-x[1][1])
for K in (20000,30000,40000,50000,60000):print(K,sum(v[1] for _,v in rows[:K])/tok, rows[min(K,len(rows)-1)])
json.dump(rows[:60000],open('tok_table.json','w'),ensure_ascii=False)
tl=[(t,n) for t,n in tail.most_common() if re.fullmatch('[가-힣]*',t)]
print(len(tl),tl[:60]);tot=sum(n for _,n in tl)
for K in (500,1000,2000,4000,8000):print(K,sum(n for _,n in tl[:K])/tot,tl[K][:2] if K<len(tl) else '')
json.dump(tl[:12000],open('tails.json','w'),ensure_ascii=False)
