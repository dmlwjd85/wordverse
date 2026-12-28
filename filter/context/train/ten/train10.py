# 2단계(어느 뜻인가)를 옛 예문과 새 예문을 모아 다시 배운다
#   python3 train10.py 일터 [old|new|both]    일터: emb·lab·lab2·hold·pos·unl 이 있는 폴더
import os
os.environ.setdefault('OPENBLAS_NUM_THREADS','1');os.environ.setdefault('OMP_NUM_THREADS','1')
import sys,json,time,pickle,collections,warnings
import numpy as np
warnings.filterwarnings('ignore')
WD=sys.argv[1] if len(sys.argv)>1 else '/home/claude/eval/work';MODE=sys.argv[2] if len(sys.argv)>2 else 'both'
os.chdir(WD);sys.path.insert(0,'/home/claude/eval/work');sys.path.insert(0,WD)
import train as T
from train import load,senses,dense,fit,logits,soft,leskm,canpen,base_freq,SHARE,SF,F,C0,BETA,SCALES
from multiprocessing import Pool
from sklearn.model_selection import GroupKFold
W={'k':1,'k2':.8,'k3':.7,'s':1,'s2':.8,'s3':.7,'w':1,'v':.7,'h':2.,'h2':1.6,'h3':1.4,'g':1.5,'k4':.6,'s4':.6,'h4':.9,'w4':.8,'w5':.8}
W2={'o':1.,'o2':.8,'f':1.,'v':.6,'j':.7,'c':.55}
CAP=int(os.environ.get('CAP',1300))
lr,LX,lix=load('lab');pr_,PX,pix=load('pos');ur,UX,uix=load('unl')
nr,NX,nix=load('lab2') if MODE!='old' else ([],np.zeros((0,F),'int8'),collections.defaultdict(list))
hr,HX,hix=load('hold')
def one(k):
    rnd=np.random.RandomState(len(k)*7919+sum(map(ord,k))%99991)
    multi=len(k)>1;ok=set(senses(k));stat=collections.Counter()
    A=[];y=[];w=[];g=[];LK=[];src=[];tails=[]
    if MODE!='new':
        ii=[i for i in lix.get(k,[]) if lr[i][1] in ok]
        A.append(dense(LX,ii,multi));y+=[lr[i][1] for i in ii];w+=[W[lr[i][2]] for i in ii];src+=[lr[i][2] for i in ii];LK+=[lr[i][5] if len(lr[i])>5 else '' for i in ii];tails+=[lr[i][4] for i in ii]
        g+=[('d'+lr[i][3]) if lr[i][3]!='-1' else 'r'+str(i-(int(lr[i][2][1:] or 1)-1)) if lr[i][2][1:]!='4' else 'q'+str(i) for i in ii]
    else:
        ii=[i for i in lix.get(k,[]) if lr[i][1] in ok and lr[i][2][0] in 'hg']
        A.append(dense(LX,ii,multi));y+=[lr[i][1] for i in ii];w+=[W[lr[i][2]] for i in ii];src+=[lr[i][2] for i in ii];LK+=[lr[i][5] if len(lr[i])>5 else '' for i in ii];tails+=[lr[i][4] for i in ii];g+=['h'+str(i) for i in ii]
    jj=[i for i in nix.get(k,[]) if nr[i][1] in ok]
    if jj:
        A.append(dense(NX,jj,multi));y+=[nr[i][1] for i in jj];w+=[W2[nr[i][2]] for i in jj];src+=['N'+nr[i][2] for i in jj];LK+=[nr[i][5] for i in jj];tails+=[nr[i][4] for i in jj];g+=['n'+nr[i][2][0]+nr[i][3] for i in jj]
    if k in pix and '' in ok:
        pp=pix[k];A.append(dense(PX,pp,multi));y+=['']*len(pp);w+=[1.]*len(pp);src+=['p']*len(pp);LK+=['']*len(pp);tails+=['']*len(pp);g+=['p'+str(i) for i in pp]
    A=np.vstack(A);y=np.array(y);w=np.array(w);src=np.array(src);g=np.array(g);info=dict(collections.Counter(y))
    has=collections.Counter(v for v,q in zip(y,src) if q!='g')
    good=[s for s in info if has[s]>=3 or (base_freq(k,s) or 9)>=3]
    if len(good)<2:return k,(good or list(info),None,None,1.),info,None,stat
    sel=[]
    for s in good:
        j=np.where(y==s)[0]
        if len(j)>CAP:
            must=np.array([q[0] in 'hks' or q in('Nf','No','w') for q in src[j]]);a=j[must];b=j[~must]
            if len(a)>CAP*.7:
                hj=a[np.array([src[q][0]=='h' for q in a])];rest=a[np.array([src[q][0]!='h' for q in a])];a=np.concatenate([hj,rnd.choice(rest,max(0,int(CAP*.7)-len(hj)),replace=False)]) if len(hj)<CAP*.7 else hj
            j=np.concatenate([a,rnd.choice(b,min(len(b),CAP-len(a)),replace=False)]) if len(b) else a
        sel.append(np.unique(j))
    sel=np.concatenate(sel);A=A[sel];ya=y[sel];w0=w[sel];gs=g[sel];sr=src[sel];cl=sorted(good);yi=np.array([cl.index(v) for v in ya])
    M=np.zeros((len(sel),len(cl)),'float32')
    for r,i in enumerate(sel):
        if LK[i]:
            d=T.parse(LK[i])
            for c,h in enumerate(cl):
                if h in d:M[r,c]=min(d[h],2.)
    can=canpen(k,cl,[tails[i] for i in sel]);scale=.7
    if len(set(gs))>=8 and min(collections.Counter(ya).values())>=2:
        n=min(3,len(set(gs)));LL=np.zeros((len(ya),len(cl)),'float32');gi=np.unique(gs,return_inverse=True)[1]
        for tr,te in GroupKFold(n).split(A,ya,gi):
            if len(set(ya[tr]))<len(cl):continue
            LL[te]=logits(fit(A[tr],ya[tr],6.0,w0[tr]),A[te])
        scale=min(SCALES,key=lambda s:T.nll(soft(LL*s+BETA*M+can),yi))
        q=(LL*scale+BETA*M+can).argmax(1)==yi
        for s in ('k','w','h','No','Nf','Nj','Nc'):stat[s]+=int(q[sr==s].sum());stat['n'+s]+=int((sr==s).sum())
    m=fit(A,ya,6.0,w0)
    bf=[base_freq(k,s) for s in cl]
    if None in bf:p0=np.full(len(cl),1/len(cl));strength=40
    else:p0=(np.array(bf)+.5)**.8;p0/=p0.sum();strength=2500 if k in SHARE else 420 if k in SF else 260
    U=np.array(uix.get(k,[]),int);prior=p0
    if len(U)>=20:
        B=dense(UX,U,multi);UL=leskm(ur,U,cl,7);UP=canpen(k,cl,[ur[i][4] for i in U])
        for rd in range(3):
            p=soft(logits(m,B)*scale+BETA*UL+UP);pr=p0.copy()
            for _ in range(40):
                q=p*pr;q/=q.sum(1,keepdims=True);n=q.sum(0)+strength*p0;npr=n/n.sum()
                if np.abs(npr-pr).max()<1e-4:break
                pr=npr
            prior=pr
            if rd==2:break
            conf=q.max(1);lab=q.argmax(1);take=np.where(conf>.93)[0]
            if len(take)<8:break
            m=fit(np.vstack([A,B[take]]),np.concatenate([ya,np.array(cl)[lab[take]]]),6.0,np.concatenate([w0,np.full(len(take),.4)]))
    # 떼어 놓은 자리: 처음 보는 글
    H=[i for i in hix.get(k,[])];out=None
    if H:
        L=logits(m,dense(HX,H,multi))*scale+BETA*leskm(hr,H,cl,5)+canpen(k,cl,[hr[i][4] for i in H])+np.log(prior+1e-4)
        P=soft(L);b=P.argmax(1);out=[(i,cl[a],float(P[r,a])) for r,(i,a) in enumerate(zip(H,b))]
    return k,(cl,m,prior,scale),info,out,stat
if __name__=='__main__':
    t0=time.time();keys=sorted(set(lix)|set(pix)|set(nix));keys=[k for k in keys if k.endswith('~') or len(k)==1 or len(senses(k))>1]
    keys.sort(key=lambda k:-(len(lix.get(k,[]))+len(nix.get(k,[]))))
    if os.environ.get('ONLY'):keys=keys[::int(os.environ['ONLY'])]
    M2={};info={};S=collections.Counter();res={}
    with Pool(2) as p:
        for n,(k,m,i,o,s) in enumerate(p.imap_unordered(one,keys,chunksize=4)):
            M2[k]=m;info[k]=i;S.update(s)
            for v in o or []:res[v[0]]=v[1:]
            if n%500==499:print(n+1,'/',len(keys),round(time.time()-t0),'초',flush=True)
    print('교차 검증',{a:round(S[a]/max(S['n'+a],1),4) for a in ('k','w','h','No','Nf','Nj','Nc')},{a:S[a] for a in S if a[0]=='n'})
    for src in ('f','v','j','c'):
        r=[(hr[i][1]==h) for i,(h,p) in res.items() if hr[i][2]==src];
        if r:print('처음 보는',src,len(r),round(100*sum(r)/len(r),2),'%')
    pickle.dump((M2,info),open('m2_'+MODE+'.pkl','wb'));json.dump({str(i):v for i,v in res.items()},open('hold_'+MODE+'.json','w'),ensure_ascii=False)
    print('끝',len(M2),round(time.time()-t0),'초')
