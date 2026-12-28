# 새 1단계 예문에 형태소 분석기 답을 붙인다 → s2a_lab.tsv (낱말 꼬리 자리 횟수 답 문장)
import collections,time,json,random
from kiwipiepy import Kiwi
inv0=json.load(open('/home/claude/eval/w10/inv_180.json'));rnd=random.Random(4)
K=collections.Counter();need=collections.defaultdict(list);n0=0
for l in open('s2a.tsv'):
    w,t,at,n,s=l.rstrip('\n').split('\t',4);c=int(n)
    if '\t' in s:continue
    if len(w)>1:
        if c==1:continue
        cap=1 if c<5 else 3 if w not in inv0 else 99
        if c>=5 and len(w)>=4:cap=min(cap,2)
        if K[w+'|'+t]>=cap:continue
        K[w+'|'+t]+=1
    need[s].append((w,t,int(at),c));n0+=1
S=sorted(need,key=len);print('자리',n0,'문장',len(S),sum(map(len,S)),flush=True)
k=Kiwi(num_workers=2);t0=time.time();o=open('s2a_lab.tsv','w')
NB={'NNG','NNP','NNB','NR','XR','MAG','MAJ','NP','XSN','MM','XPN'}
for i in range(0,len(S),20000):
    B=S[i:i+20000]
    for s,T in zip(B,k.tokenize(B)):
        pos=[(t.start,t.start+t.len,t.tag.split('-')[0],t.form) for t in T]
        for w,t,at,n in need[s]:
            e=at+len(w);inner=[p for p in pos if p[0]<e and p[1]>at];lab='X'
            if inner:
                a=min(p[0] for p in inner);b=max(p[1] for p in inner)
                if a==at and b==e and all(p[2] in NB for p in inner):lab='+'.join(p[2] for p in inner)
                else:lab='X:'+'+'.join(p[3]+'/'+p[2] for p in inner)
            o.write('\t'.join([w,t,str(at),str(n),lab,s])+'\n')
    if i//200000!=(i+20000)//200000:print(i,round(time.time()-t0),flush=True)
o.close();print('done',round(time.time()-t0))
