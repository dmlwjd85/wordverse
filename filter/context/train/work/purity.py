# 말마디 통계로 낱말마다 '이 모양이 정말 그 낱말인지'를 잰다.
import pickle,re,collections,json
from inv import *
eoj=pickle.load(open('eoj.pkl','rb'))
tails={t for t,n in json.load(open('tails.json'))[:2500]}
P=re.compile(r'(.+?)/([A-Z_\-]+):(-?\d+),(\d+)')
rows=[]   # (core, 경계들[(s,e,tag)], n)
for (w,ana),n in eoj.items():
    core=w.strip('.,!?"\'“”‘’()…·')
    if not re.fullmatch('[가-힣]+',core):continue
    off=w.index(core);ms=[];okk=True
    for a in ana.split('+'):
        m=P.fullmatch(a)
        if not m:okk=False;break
        t=m.group(2).split('-')[0];s=int(m.group(3))-off
        if t[0]=='S' or s<0:continue
        ms.append((s,s+int(m.group(4)),t,m.group(1)))
    if okk and ms:rows.append((core,ms,n))
pickle.dump(rows,open('eoj_rows.pkl','wb'))
print(len(rows))
N={'NNG','NNP','NNB','NR','XR','MM','MAG','XPN','NP','MAJ'}
# 한 글자: (글자,꼬리) → 태그 분포
one=collections.defaultdict(collections.Counter)
for core,ms,n in rows:
    x=core[0];r=core[1:]
    if r and r not in tails:continue
    s,e,t,f=ms[0]
    one[(x,r)][t if (e-s==1 and f==x) else '×'+f+'/'+t]+=n
json.dump([[x,r,c.most_common(6)] for (x,r),c in one.items()],open('one.json','w'),ensure_ascii=False)
for x in '원수각면변산일':
    print(x,sorted(((r,sum(c.values()),c.most_common(3)) for (y,r),c in one.items() if y==x),key=lambda v:-v[1])[:16])
