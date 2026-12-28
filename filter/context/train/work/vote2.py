# 지금 엔진의 답을 얼마나 믿을지: 근거별로 새 모델과 견준다
import pickle,collections,numpy as np
from train import *
CV=pickle.load(open('cv.pkl','rb'));lr=[l.rstrip('\n').split('\t') for l in open('lab.tsv')]
st=collections.defaultdict(lambda:[0,0,0,0,0])
rows=[]
for k,cl,ri,yi,L in CV:
    if len(k)<2 or k.endswith('~'):continue
    P=soft(L);p0=np.array([(base_freq(k,s)+.5)**.8 for s in cl]);p0/=p0.sum();Q=soft(L+np.log(p0))
    for j,i in enumerate(ri):
        e=lr[i][6]
        if e=='-':h,b='','(안 칠함)'
        else:h,_,b=e.partition('|')
        rows.append((lr[i][2][0],b,cl.index(h) if h in cl else -1,int(yi[j]),L[j],p0,Q[j]))
print('새 모델',np.mean([q.argmax()==y for _,_,_,y,_,_,q in rows]),'(흔한 정도 없이',np.mean([l.argmax()==y for _,_,_,y,l,_,_ in rows]),') 지금 엔진',np.mean([e==y for _,_,e,y,*_ in rows]),len(rows))
for s in 'kw':print(s,'새',np.mean([l.argmax()==y for q,_,_,y,l,_,_ in rows if q==s]),'지금',np.mean([e==y for q,_,e,y,*_ in rows if q==s]))
for q,b,e,y,l,p0,_ in rows:
    n=l.argmax();v=st[(q,b)];v[0]+=1;v[1]+=e==y;v[2]+=n==y
    if e!=n:v[3]+=1;v[4]+=e==y
for (q,b),v in sorted(st.items(),key=lambda x:-x[1][0])[:44]:print(q,b or '(단서 확인)',v[0],'지금',round(v[1]/v[0],3),'새',round(v[2]/v[0],3),'| 다를 때',v[3],'지금이 맞음',round(v[4]/max(v[3],1),3))
