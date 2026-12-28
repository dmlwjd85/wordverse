# 둘레 낱말을 직접 배우면 얼마나 나아지는지 표본으로 잰다
import os,sys
os.environ['OPENBLAS_NUM_THREADS']='1'
sys.argv=['x','/home/claude/eval/w10','both']
import numpy as np,collections,time
import train as T
from train import load,senses,dense,fit,logits,soft,leskm,canpen,base_freq,SHARE,SF,F,C0,BETA
from multiprocessing import Pool
W={'k':1,'k2':.8,'k3':.7,'s':1,'s2':.8,'s3':.7,'w':1,'v':.7,'h':2.,'h2':1.6,'h3':1.4,'g':1.5,'k4':.6,'s4':.6,'h4':.9,'w4':.8,'w5':.8}
W2={'o':1.,'o2':.8,'f':1.,'v':.6,'j':.7,'c':.55}
CAP=int(os.environ.get('CAP',1300));M=int(os.environ.get('M',40));DW=float(os.environ.get('DW',.3));CC=float(os.environ.get('CC',1.))
lr,LX,lix=load('lab');nr,NX,nix=load('lab2');hr,HX,hix=load('hold')
def toks(r):
    if len(r)<7:return {}
    a,_,b=r[6].partition('|');d={int(x):1. for x in a.split()}
    for x in b.split():d.setdefault(int(x),DW)
    return d
def one(k):
    rnd=np.random.RandomState(len(k)*7919+sum(map(ord,k))%99991);multi=len(k)>1;ok=set(senses(k))
    H=hix.get(k,[])
    if not H:return []
    ii=[i for i in lix.get(k,[]) if lr[i][1] in ok];jj=[i for i in nix.get(k,[]) if nr[i][1] in ok]
    y=np.array([lr[i][1] for i in ii]+[nr[i][1] for i in jj]);w=np.array([W[lr[i][2]] for i in ii]+[W2[nr[i][2]] for i in jj]);who=np.array([(0,i) for i in ii]+[(1,i) for i in jj])
    c=collections.Counter(y);good=sorted(s for s in c if c[s]>=3)
    if len(good)<2:return [(i,good[0] if good else '',good[0] if good else '') for i in H]
    sel=[]
    for s in good:
        j=np.where(y==s)[0]
        if len(j)>CAP:j=rnd.choice(j,CAP,replace=False)
        sel.append(j)
    sel=np.concatenate(sel);y=y[sel];w=w[sel];who=who[sel]
    A=np.vstack([dense(LX,[i],multi) if t==0 else dense(NX,[i],multi) for t,i in who]) if len(who)<50 else None
    if A is None:
        A=np.zeros((len(who),F),'float32');a0=who[:,0]==0
        if a0.any():A[a0]=dense(LX,who[a0][:,1],multi)
        if (~a0).any():A[~a0]=dense(NX,who[~a0][:,1],multi)
    tk=[toks(nr[i]) if t else {} for t,i in who]
    # 가려낼 힘이 큰 낱말
    df=collections.defaultdict(lambda:collections.Counter())
    for t,s in zip(tk,y):
        for q,v in t.items():df[q][s]+=v
    n=collections.Counter(y);sc=[]
    for q,cc in df.items():
        tot=sum(cc.values())
        if tot<2.5:continue
        g=0
        for s in good:
            e=tot*n[s]/len(y);o=cc[s]
            if o>0:g+=o*np.log(o/e)
        sc.append((g,q))
    sc.sort(reverse=True);cue={q:a for a,(g,q) in enumerate(sc[:M*len(good)])}
    def B(ts):
        X=np.zeros((len(ts),len(cue)),'float32')
        for r,t in enumerate(ts):
            for q,v in t.items():
                a=cue.get(q)
                if a is not None:X[r,a]=v
        return X
    HA=dense(HX,H,multi);cl=good
    bf=[base_freq(k,s) for s in cl]
    if None in bf:p0=np.full(len(cl),1/len(cl))
    else:p0=(np.array(bf)+.5)**.8;p0/=p0.sum()
    add=.7*0+np.log(p0+1e-4)+BETA*leskm(hr,H,cl,5)+canpen(k,cl,[hr[i][4] for i in H])
    m=fit(A,y,6.,w);P1=soft(logits(m,HA)*.75+add)
    out=[cl[a] for a in P1.argmax(1)]
    if cue:
        Bt=B(tk)*CC;Bh=B([toks(hr[i]) for i in H])*CC
        m2=fit(np.hstack([A,Bt]),y,6.,w);P2=soft(logits(m2,np.hstack([HA,Bh]))*.75+add);o2=[cl[a] for a in P2.argmax(1)]
    else:o2=out
    return list(zip(H,out,o2))
if __name__=='__main__':
    keys=sorted(k for k in hix if len(k)==1 or len(senses(k))>1)[::int(os.environ.get('ONLY',8))];t0=time.time();S=collections.defaultdict(lambda:[0,0,0])
    with Pool(2) as p:
        for r in p.imap_unordered(one,keys,chunksize=4):
            for i,a,b in r:
                s=S[hr[i][2]];s[0]+=1;s[1]+=a==hr[i][1];s[2]+=b==hr[i][1]
    print('CAP',CAP,'M',M,'DW',DW,'CC',CC,{k:(v[0],round(100*v[1]/v[0],2),round(100*v[2]/v[0],2)) for k,v in S.items()},round(time.time()-t0),'초')
