# 모르는 한자어 후보를 형태소 분석기로 확인한다: 정말 이름씨로 쓰이는지
import json,re,collections,time,sys
from kiwipiepy import Kiwi
V=json.load(open('vocab_1.json'));V=[v for v in V if v[1]>=6];print('후보',len(V))
NB={'NNG','NNP','NNB','NR','XR','XPN','XSN','MM','SN'}
k=Kiwi(num_workers=2);t0=time.time()
items=[];S=[]
for i,(w,q,nat,ctx) in enumerate(V):
    for l,s,r in ctx[:9]:
        items.append((i,len(l),len(w),len(s)));S.append(l+s+r[:22])
print('문장',len(S),sum(map(len,S))/1e6,'M글자',flush=True)
good=[[0,0,collections.Counter()] for _ in V]
for a in range(0,len(S),20000):
    for (i,at,n,m),T in zip(items[a:a+20000],k.tokenize(S[a:a+20000])):
        e=at+n;inner=[t for t in T if t.start<e and t.start+t.len>at]
        g=good[i];g[1]+=1
        if inner and min(t.start for t in inner)==at and max(t.start+t.len for t in inner)==e and all(t.tag.split('-')[0] in NB for t in inner):
            g[0]+=1;g[2]['+'.join(t.tag for t in inner)]+=1
    if a%200000==0:print(a,round(time.time()-t0),flush=True)
json.dump([[v[0],v[1],v[2],g[0],g[1],dict(g[2].most_common(3))] for v,g in zip(V,good)],open('vocab_1k.json','w'),ensure_ascii=False)
print('끝',round(time.time()-t0))
