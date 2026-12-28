# 1단계 교차 검증: 꼬리 특징을 쓰는 방법과 꼬리별 비율을 곱하는 방법 비교
from train import *
from sklearn.model_selection import KFold
WTj=json.load(open('wt.json'));WT={(w,t):(a,n) for w,t,a,n in WTj}
RT=collections.defaultdict(lambda:[0,0])
for w,t,a,n in WTj:RT[w][0]+=a;RT[w][1]+=n
TA,TB=192,C0
def tprior(k,t):
    a,n=WT.get((k,t),(0,0));r=(RT[k][0]+.5)/(RT[k][1]+1)
    p=(a+2*r)/(n+2);return float(np.clip(np.log(p/(1-p)),-5,5))
rows,X,ix=load('st1')
res=collections.defaultdict(lambda:[0.,0.])
ks=[k for k in ix if len(k)>1];rnd.shuffle(ks)
n=0
for k in ks:
    ii=np.array(ix[k]);y=np.array([not rows[i][1].startswith('X') for i in ii])
    if y.sum()<8 or (~y).sum()<8:continue
    n+=1
    if n>260:break
    tl=collections.Counter(rows[i][2] for i in ii);w=np.array([float(rows[i][3])/tl[rows[i][2]] for i in ii])
    A=X[ii].astype('float32')/42;B=A.copy();B[:,TA:TB]=0
    tp=np.array([tprior(k,rows[i][2]) for i in ii]);rate=np.clip(w[y].sum()/w.sum(),.02,.98)
    sw=np.sqrt(w);bw=np.where(y,sw/sw[y].sum(),sw/sw[~y].sum())*len(y)/2
    for tr,te in KFold(4,shuffle=True,random_state=1).split(A):
        if len(set(y[tr]))<2:continue
        m1=fit(A[tr],y[tr],10.,bw[tr],None);m2=fit(B[tr],y[tr],10.,bw[tr],None);m3=fit(B[tr],y[tr],3.,bw[tr],None)
        d1=m1.decision_function(A[te]);d2=m2.decision_function(B[te]);d3=m3.decision_function(B[te])
        off=np.clip(.5*np.log(rate/(1-rate)),-1.5,1.5)
        T=tp[te];ex=np.where(np.abs(T)>2.2,T-np.sign(T)*2.2,0)
        cand={'지금':d1+off,'지금+.4비율':d1+off*.5+.4*T,'지금+극단':d1+off+ex,'지금+극단1.5':d1+off+1.5*ex,'.7':d1+.7*T,'1.0':d1+T}
        for nm,d in cand.items():
            ok=(d>0)==y[te];res[nm][0]+=(ok*w[te]).sum()/w.sum();res[nm+' (고르게)'][0]+=ok.mean()*len(te)/len(y)
for nm,v in res.items():print(nm,round(v[0]/n,4))
