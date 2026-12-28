# 뜻 고르기 모델 비교 (교차 검증)
import sys,numpy as np,time,collections,json,random,warnings
warnings.filterwarnings('ignore')
from feat import *
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import GroupKFold
from extra_senses import P
d=int(sys.argv[1]) if len(sys.argv)>1 else 64
E,sif=load_vec(d)
by=rows();DV=docvec(E,sif)
def clean(w,rs):
    ext={v[0] for v in P.get(w,[])}
    out=[]
    for s,src,doc,tail,num,t,eng in rs:
        if s[:1]=='?':
            if s[1:] in ext:s=s[1:]
            else:continue
        out.append((s,src,doc,tail,num,t,eng))
    return out
rnd=random.Random(1)
words=[w for w in by]
sel=[]
for w in words:
    rs=clean(w,by[w]);c=collections.Counter(r[0] for r in rs)
    if sum(1 for v in c.values() if v>=6)>=2 and len(rs)>=24:sel.append(w)
print('시험할 말',len(sel));rnd.shuffle(sel);sel=sel[:260]
TC=['','은','는','이','가','을','를','의','에','에서','로','으로','와','과','도','만','하','되','적','인','들','이다','시키']
def tailv(t):
    v=np.zeros(len(TC),'float32')
    for i in range(len(TC)-1,0,-1):
        if t.startswith(TC[i]) and (len(TC[i])>1 or TC[i] in('하','되','적') or t==TC[i]):v[i]=1;break
    else:
        if not t:v[0]=1
    return v
def data(w):
    rs=clean(w,by[w]);c=collections.Counter(r[0] for r in rs);rs=[r for r in rs if c[r[0]]>=3]
    if len(rs)>700:rs=rnd.sample(rs,700)
    X=np.array([ctx(E,sif,r[5]) for r in rs]);Dm=np.array([DV[r[2]] if r[2]>=0 else np.zeros(d,'float32') for r in rs])
    T=np.array([tailv(r[3]) for r in rs]);y=np.array([r[0] for r in rs]);g=np.array([r[2] if r[2]>=0 else 10**6+i for i,r in enumerate(rs)])
    return X,Dm,T,y,g,np.array([r[1] for r in rs])
cache={w:data(w) for w in sel}
def run(name,fx,C=1.0,bal='balanced'):
    ok=n=0;okk=nk=0;okw=nw=0;mf=0
    for w in sel:
        X,Dm,T,y,g,src=cache[w]
        F=fx(X,Dm,T)
        k=min(5,len(set(g)))
        for tr,te in GroupKFold(k).split(F,y,g):
            if len(set(y[tr]))<2:continue
            m=LogisticRegression(C=C,max_iter=300,class_weight=bal).fit(F[tr],y[tr]);p=m.predict(F[te])==y[te]
            ok+=p.sum();n+=len(te);kk=src[te]!='w';okk+=p[kk].sum();nk+=kk.sum();okw+=p[~kk].sum();nw+=(~kk).sum()
            top=collections.Counter(y[tr]).most_common(1)[0][0];mf+=(y[te]==top).sum()
    print(f'{name:40s} C={C} 전체 {ok/n:.4f} 사전 {okk/max(nk,1):.4f} 위키 {okw/max(nw,1):.4f} (가장 흔한 뜻 {mf/n:.3f}) n={n}',flush=True)
h=np.hstack
t=time.time()
run('문장만',lambda X,D,T:X[:,:d],4)
run('문장+앞뒤',lambda X,D,T:X,4)
run('문장+앞뒤+꼬리',lambda X,D,T:h([X,T]),4)
run('문장+앞뒤+꼬리+글전체',lambda X,D,T:h([X,T,D]),4)
run('문장+앞뒤+꼬리+글전체',lambda X,D,T:h([X,T,D]),1)
run('문장+앞뒤+꼬리+글전체',lambda X,D,T:h([X,T,D]),16)
run('(문장+글전체 합침)+앞뒤+꼬리',lambda X,D,T:h([X[:,:d]+.7*D,X[:,d:],T]),4)
run('(문장*1.5+글전체)+앞뒤.7+꼬리.7',lambda X,D,T:h([X[:,:d]*1.5+D,.7*X[:,d:],.7*T]),4)
print(time.time()-t)
