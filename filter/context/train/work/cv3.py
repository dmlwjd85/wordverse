exec(open('cv.py').read().split("h=np.hstack")[0])
h=np.hstack
import scipy.sparse as sp
from sklearn.feature_extraction import DictVectorizer
def sparse_of(w):
    rs=clean(w,by[w]);c=collections.Counter(r[0] for r in rs);rs=[r for r in rs if c[r[0]]>=3]
    return rs
# data()가 쓴 표본과 맞추기 위해 다시 만든다
random_state=None
cache2={}
for w in sel:
    rs=clean(w,by[w]);c=collections.Counter(r[0] for r in rs);rs=[r for r in rs if c[r[0]]>=3]
    if len(rs)>700:rs=random.Random(2).sample(rs,700)
    X=np.array([ctx(E,sif,r[5]) for r in rs]);Dm=np.array([DV[r[2]] if r[2]>=0 else np.zeros(d,'float32') for r in rs])
    T=np.array([tailv(r[3]) for r in rs]);y=np.array([r[0] for r in rs]);g=np.array([r[2] if r[2]>=0 else 10**6+i for i,r in enumerate(rs)])
    F=[]
    for r in rs:
        f={}
        for t in r[5].split(' ') if r[5] else []:
            a,b=t.split(':');b=int(b)
            if b==-1:f['L'+a]=1
            elif b==1:f['R'+a]=1
            if abs(b)<=4:f['N'+a]=1
            f['S'+a]=.6
        F.append(f)
    cache2[w]=(X,Dm,T,y,g,np.array([r[1] for r in rs]),F)
def run2(name,fx,ws=0,C=4):
    ok=n=okk=nk=okw=nw=0
    for w in sel:
        X,Dm,T,y,g,src,F=cache2[w]
        A=fx(X,Dm,T)
        for tr,te in GroupKFold(min(5,len(set(g)))).split(A,y,g):
            if len(set(y[tr]))<2:continue
            if ws:
                v=DictVectorizer();Str=v.fit_transform([F[i] for i in tr]);Ste=v.transform([F[i] for i in te])
                Atr=sp.hstack([sp.csr_matrix(A[tr]),Str*ws]).tocsr();Ate=sp.hstack([sp.csr_matrix(A[te]),Ste*ws]).tocsr()
            else:Atr,Ate=A[tr],A[te]
            m=LogisticRegression(C=C,max_iter=300,class_weight='balanced').fit(Atr,y[tr]);p=m.predict(Ate)==y[te]
            ok+=p.sum();n+=len(te);kk=src[te]!='w';okk+=p[kk].sum();nk+=kk.sum();okw+=p[~kk].sum();nw+=(~kk).sum()
    print(f'{name:36s} 희소 {ws} C={C} 전체 {ok/n:.4f} 사전 {okk/nk:.4f} 위키 {okw/nw:.4f} n={n}',flush=True)
base=lambda X,D,T:h([X[:,:d]*1.5+D,.7*X[:,d:],.7*T])
run2('기준',base,0)
run2('기준+낱말 단서',base,.3)
run2('기준+낱말 단서',base,.6)
run2('글전체 1.5',lambda X,D,T:h([X[:,:d]*1.5+1.5*D,.7*X[:,d:],.7*T]),0)
run2('글전체 1.5 앞뒤 1',lambda X,D,T:h([X[:,:d]*1.5+1.5*D,1.*X[:,d:],1.*T]),0)
run2('글전체 1.5 앞뒤 .5',lambda X,D,T:h([X[:,:d]*1.5+1.5*D,.5*X[:,d:],1.*T]),0)
run2('글전체 1.5 앞뒤 1 C2',lambda X,D,T:h([X[:,:d]*1.5+1.5*D,1.*X[:,d:],1.*T]),0,2)
