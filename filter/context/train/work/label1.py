# 헷갈리는 말의 자리마다 형태소 분석기 답을 붙인다
import random,collections,time,re,sys
from kiwipiepy import Kiwi
rnd=random.Random(3)
by=collections.defaultdict(list)
for l in open('stage1.tsv'):
    w,t,at,n,s=l.rstrip('\n').split('\t',4)
    if '\t' in s:continue
    by[w].append((t,int(at),int(n),s))
items=[]
for w,r in by.items():
    cap=1400 if len(w)==1 else 420
    if len(r)>cap:
        # 꼬리마다 고르게
        g=collections.defaultdict(list)
        for x in r:g[x[0]].append(x)
        out=[];ks=sorted(g,key=lambda k:-g[k][0][2]);i=0
        while len(out)<cap and any(g.values()):
            for k in ks:
                if g[k]:
                    for _ in range(3 if g[k] and i<6 else 1):
                        if g[k]:out.append(g[k].pop())
            i+=1
        r=out[:cap]
    items+=[(w,)+x for x in r]
S=sorted({x[4] for x in items},key=len);print('문장',len(S),'자리',len(items),sum(map(len,S)),flush=True)
k=Kiwi(num_workers=2);t0=time.time()
need=collections.defaultdict(list)
for x in items:need[x[4]].append(x)
o=open('stage1_lab.tsv','w')
NB={'NNG','NNP','NNB','NR','XR','MAG','MAJ','NP','XSN','MM','XPN'}
for i in range(0,len(S),20000):
    B=S[i:i+20000]
    for s,T in zip(B,k.tokenize(B)):
        pos=[(t.start,t.start+t.len,t.tag.split('-')[0],t.form) for t in T]
        for w,t,at,n,_ in need[s]:
            e=at+len(w)
            inner=[p for p in pos if p[0]<e and p[1]>at]
            lab='X'
            if inner:
                a=min(p[0] for p in inner);b=max(p[1] for p in inner)
                if a==at and b==e and all(p[2] in NB for p in inner):lab='+'.join(p[2] for p in inner)
                else:lab='X:'+'+'.join(p[3]+'/'+p[2] for p in inner)
            o.write('\t'.join([w,t,str(at),str(n),lab,s])+'\n')
    if i//100000!=(i+20000)//100000:print(i,round(time.time()-t0),flush=True)
o.close();print('done',time.time()-t0)
