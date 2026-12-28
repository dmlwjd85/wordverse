# 2단계(어느 뜻인가): 옛 예문 + 새로 모은 예문, 그리고 둘레 낱말을 직접 배운다
#   python3 train11.py [ONLY=n] [CUE=40] [CAP=1300]  → m2.pkl, hold_new.json
import os
os.environ.setdefault('OPENBLAS_NUM_THREADS','1');os.environ.setdefault('OMP_NUM_THREADS','1')
import sys,json,time,pickle,collections,warnings
import numpy as np
warnings.filterwarnings('ignore')
os.chdir('/home/claude/eval/w10');sys.path.insert(0,'/home/claude/eval/w10')
import train as T
from train import load,senses,dense,fit,logits,soft,leskm,canpen,base_freq,SHARE,SF,F,C0,BETA,SCALES
from multiprocessing import Pool
from sklearn.model_selection import GroupKFold
W={'k':1,'k2':.8,'k3':.7,'s':1,'s2':.8,'s3':.7,'w':1,'v':.7,'h':2.,'h2':1.6,'h3':1.4,'g':1.5,'k4':.6,'s4':.6,'h4':.9,'w4':.8,'w5':.8}
W2={'o':1.,'o2':.8,'f':1.,'v':.6,'j':.7,'c':.55}
STR=float(os.environ.get('STR',.5));CAP=int(os.environ.get('CAP',1300));CUE=int(os.environ.get('CUE',40));DW=.3;CMAX=int(os.environ.get('CMAX',120))
SURF={s:i for s,i,v in json.load(open('emb.json'))['surf']}
DOC={}
class Tab:
    """줄마다 글자열을 들고 있지 않고 번호로만 담는 표 (두 일꾼이 기억을 나눠 쓴다)"""
    def __init__(self,name):
        lk=7 if name in('unl','usr') else 5;V=[{} for _ in range(3)];C=[[] for _ in range(3)];self.lk={};G=[];self.ix=collections.defaultdict(list);so=[0];si=[];di=[];buf=[]
        import array
        si=array.array('i')
        for i,l in enumerate(open(name+'.tsv')):
            r=l.rstrip('\n').split('\t');self.ix[r[0]].append(i)
            for c,q in enumerate((1,2,4)):
                v=V[c].get(r[q])
                if v is None:v=V[c][r[q]]=len(V[c])
                C[c].append(v)
            G.append(int(r[3]) if r[3].lstrip('-').isdigit() else hash(r[3])%2000000011)
            if len(r)>lk+1 and r[lk]:self.lk[i]=r[lk]
            x,_,y=r[-1].partition('|')
            if x:si.extend(map(int,x.split()))
            so.append(len(si));di.append(int(y) if y else -1)
        self.V=[list(v) for v in V];self.C=[np.array(c,'int32') for c in C];self.G=np.array(G,'int64');self.si=np.frombuffer(si,'int32');self.so=np.array(so,'int64');self.di=np.array(di,'int32');self.n=len(di);self.ix={k:np.array(v,'int32') for k,v in self.ix.items()};self.pad=lk==7
    def __len__(self):return self.n
    def __getitem__(self,i):
        z=self.lk.get(int(i),'');h,q,t=(self.V[c][self.C[c][i]] for c in range(3));g=str(self.G[i])
        return ('',h,q,g,t,'','',z) if self.pad else ('',h,q,g,t,z)
def loadn(name):
    t=Tab(name);X=np.memmap(name+'.i8',dtype='int8',mode='r').reshape(-1,F);assert len(t)==len(X),(len(t),len(X))
    o=[0];d=[]
    for l in open(name+'.docs'):d.extend(map(int,l.split()));o.append(len(d))
    DOC[name]=(np.array(d,'int32'),np.array(o,'int64'));return t,X,t.ix
lr,LX,lix=loadn('lab');pr_,PX,pix=loadn('pos');ur,UX,uix=loadn('unl');nr,NX,nix=loadn('lab2');hr,HX,hix=loadn('hold');gr,GX,gix=loadn('nat')
POOR=json.load(open('/home/claude/eval/ten/poor.json'))
JW=float(os.environ.get('JW',.35));H1=float(os.environ.get('H1',5));N1=float(os.environ.get('N1',.5))
def toks(name,rows,i,me):
    d=dict.fromkeys(rows.si[rows.so[i]:rows.so[i+1]].tolist(),1.);j=rows.di[i]
    if j>=0:
        D,O=DOC[name]
        for x in D[O[j]:O[j+1]].tolist():d.setdefault(x,DW)
    d.pop(me,None);return d
def pick(tk,y,w,good,m):
    """뜻을 가르는 힘이 큰 둘레 낱말"""
    df=collections.defaultdict(lambda:np.zeros(len(good)));ci={s:a for a,s in enumerate(good)}
    n=np.zeros(len(good));cnt=collections.Counter()
    for t,s,v in zip(tk,y,w):
        a=ci[s];n[a]+=1
        for q,z in t.items():df[q][a]+=z;cnt[q]+=1
    e=n/n.sum();sc=[]
    for q,c in df.items():
        if cnt[q]<4 or c.sum()<2.4:continue
        o=c>0;sc.append((float((c[o]*np.log(c[o]/(c.sum()*e[o]))).sum()),q))
    sc.sort(reverse=True);return {q:a for a,(g,q) in enumerate(sc[:min(m*len(good),CMAX)]) if g>1.2}
def bow(tk,cue):
    X=np.zeros((len(tk),len(cue)),'float32')
    if cue:
        for r,t in enumerate(tk):
            for q,v in t.items():
                a=cue.get(q)
                if a is not None:X[r,a]=v
    return X
def one(k):
    rnd=np.random.RandomState(len(k)*7919+sum(map(ord,k))%99991)
    multi=len(k)>1;ok=set(senses(k));stat=collections.Counter();me=SURF.get(k.replace('~',''),-1)
    y=[];w=[];g=[];LK=[];src=[];tails=[];ref=[]
    ii=[i for i in lix.get(k,[]) if lr[i][1] in ok]
    y+=[lr[i][1] for i in ii];w+=[W[lr[i][2]]*(H1/2 if lr[i][2][0]=='h' and not multi else 1) for i in ii];src+=[lr[i][2] for i in ii];LK+=[lr[i][5] for i in ii];tails+=[lr[i][4] for i in ii];ref+=[('lab',i) for i in ii]
    g+=[('d'+lr[i][3]) if lr[i][3]!='-1' else 'r'+str(i-(int(lr[i][2][1:] or 1)-1)) if lr[i][2][1:]!='4' else 'q'+str(i) for i in ii]
    jj=[i for i in nix.get(k,[]) if nr[i][1] in ok]
    y+=[nr[i][1] for i in jj];w+=[W2[nr[i][2]]*(JW if (k in POOR or '' in ok) and multi and nr[i][2] in 'jc' else 1 if multi else N1) for i in jj];src+=['N'+nr[i][2] for i in jj];LK+=[nr[i][5] for i in jj];tails+=[nr[i][4] for i in jj];g+=['n'+nr[i][2][0]+nr[i][3] for i in jj];ref+=[('lab2',i) for i in jj]
    if k in pix and '' in ok:
        pp=pix[k];y+=['']*len(pp);w+=[1.]*len(pp);src+=['p']*len(pp);LK+=['']*len(pp);tails+=['']*len(pp);g+=['p'+str(i) for i in pp];ref+=[('pos',i) for i in pp]
    if k in gix:
        # 새로 모은 글은 한쪽 뜻으로 치우친다: 우리말(수, 거리, 조각)이나 일본어·중국어에서 다른 말로 옮기는 뜻(선물膳物, 함정陷穽)은 예문이 없다.
        # 나란한 문장에 다른 뜻의 한자가 없고, 옛 예문으로 배운 모델도 그 뜻으로 보는 자리를 예문으로 더한다
        o=[r for r,q in enumerate(ref) if q[0]!='lab2' or src[r][1]=='o'];c=collections.Counter(y[r] for r in o);miss=set(POOR.get(k,[[],[]])[1])
        if len([1 for v in c if c[v]>=3])>1:
            kp=[r for r in o if c[y[r]]>=3]
            if len(kp)>2500:kp=[kp[i] for i in rnd.choice(len(kp),2500,replace=False)]
            Ao=np.zeros((len(kp),F),'float32')
            for nm,XX_ in (('lab',LX),('lab2',NX),('pos',PX)):
                q=[r for r,i in enumerate(kp) if ref[i][0]==nm]
                if q:Ao[q]=dense(XX_,[ref[kp[r]][1] for r in q],multi)
            yo=np.array([y[r] for r in kp]);mo=fit(Ao,yo,6.0,np.array([w[r] for r in kp]));co=list(mo.classes_)
            bq=[base_freq(k,v) for v in senses(k)];nq=None if None in bq else np.array([(v or .5)+.5 for v in bq])**.8;rare='' in ok and nq is not None and nq[list(senses(k)).index('')]/nq.sum()<.06
            G=np.array(gix[k],int);z=soft(logits(mo,dense(GX,G,multi))*.6+canpen(k,co,[gr[i][4] for i in G])+BETA*leskm(gr,G,co,5));add=collections.defaultdict(list)
            for r,i in enumerate(G):
                if gr[i][2]=='n':
                    if not rare and '' in co and z[r,co.index('')]>.5:add[''].append(i)
                else:
                    a_=int(z[r].argmax())
                    if co[a_] in miss and z[r,a_]>.6:add[co[a_]].append(i)
            for h_,v in add.items():
                if len(v)>700:v=list(rnd.choice(v,700,replace=False))
                y+=[h_]*len(v);w+=[.6]*len(v);src+=['n' if h_=='' else 'm']*len(v);LK+=[gr[i][5] for i in v];tails+=[gr[i][4] for i in v];g+=['g'+str(i) for i in v];ref+=[('nat',i) for i in v];stat['nat' if h_=='' else 'mat']+=len(v)
    y=np.array(y);w=np.array(w);src=np.array(src);g=np.array(g);info=dict(collections.Counter(y))
    has=collections.Counter(v for v,q in zip(y,src) if q!='g')
    good=[s for s in info if has[s]>=3 or (base_freq(k,s) or 9)>=3]
    if len(good)<2:return k,(good or list(info),None,None,1.,None),info,None,stat
    sel=[]
    for s in good:
        j=np.where(y==s)[0]
        if len(j)>CAP:
            must=np.array([q[0] in 'hks' or q in('Nf','No','w') for q in src[j]]);a=j[must];b=j[~must]
            if len(a)>CAP*.7:
                hj=a[np.array([src[q][0]=='h' for q in a])];rest=a[np.array([src[q][0]!='h' for q in a])];a=np.concatenate([hj,rnd.choice(rest,max(0,int(CAP*.7)-len(hj)),replace=False)]) if len(hj)<CAP*.7 else hj
            j=np.concatenate([a,rnd.choice(b,min(len(b),CAP-len(a)),replace=False)]) if len(b) else a
        sel.append(np.unique(j))
    sel=np.concatenate(sel);RX={'lab':LX,'lab2':NX,'pos':PX,'nat':GX};RR={'lab':lr,'lab2':nr,'pos':pr_,'nat':gr}
    A=np.zeros((len(sel),F),'float32')
    for nm in RX:
        q=[r for r,i in enumerate(sel) if ref[i][0]==nm]
        if q:A[q]=dense(RX[nm],[ref[sel[r]][1] for r in q],multi)
    ya=y[sel];w0=w[sel];gs=g[sel];sr=src[sel];cl=sorted(good);yi=np.array([cl.index(v) for v in ya])
    tk=[toks(ref[i][0],RR[ref[i][0]],ref[i][1],me) for i in sel] if CUE else None
    M=np.zeros((len(sel),len(cl)),'float32')
    for r,i in enumerate(sel):
        if LK[i]:
            d=T.parse(LK[i])
            for c,h in enumerate(cl):
                if h in d:M[r,c]=min(d[h],2.)
    can=canpen(k,cl,[tails[i] for i in sel]);scale=.7
    def design(A,tk,cue):return np.hstack([A,bow(tk,cue)]) if cue else A
    if len(set(gs))>=8 and min(collections.Counter(ya).values())>=2:
        n=min(3,len(set(gs)));LL=np.zeros((len(ya),len(cl)),'float32');gi=np.unique(gs,return_inverse=True)[1]
        for tr,te in GroupKFold(n).split(A,ya,gi):
            if len(set(ya[tr]))<len(cl):continue
            cue=pick([tk[i] for i in tr],ya[tr],w0[tr],cl,CUE) if CUE else {}
            LL[te]=logits(fit(design(A[tr],[tk[i] for i in tr] if CUE else None,cue),ya[tr],6.0,w0[tr]),design(A[te],[tk[i] for i in te] if CUE else None,cue))
        scale=min(SCALES,key=lambda s:T.nll(soft(LL*s+BETA*M+can),yi))
        q=(LL*scale+BETA*M+can).argmax(1)==yi
        for s in ('k','w','h','p','n','m','No','Nf','Nj','Nc'):stat[s]+=int(q[sr==s].sum());stat['n'+s]+=int((sr==s).sum())
    cue=pick(tk,ya,w0,cl,CUE) if CUE else {};A=design(A,tk,cue)
    m=fit(A,ya,6.0,w0)
    bf=[base_freq(k,s) for s in cl]
    if None in bf:p0=np.full(len(cl),1/len(cl));strength=40
    else:p0=(np.array(bf)+.5)**.8;p0/=p0.sum();strength=2500 if k in SHARE else STR*(420 if k in SF else 260)
    U=np.array(uix.get(k,[]),int);prior=p0
    if len(U)>600:U=rnd.choice(U,600,replace=False)
    if len(U)>=20:
        B=design(dense(UX,U,multi),[toks('unl',ur,i,me) for i in U] if cue else None,cue);UL=leskm(ur,U,cl,7);UP=canpen(k,cl,[ur[i][4] for i in U])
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
    H=list(hix.get(k,[]));out=None
    if H:
        L=logits(m,design(dense(HX,H,multi),[toks('hold',hr,i,me) for i in H] if cue else None,cue))*scale+BETA*leskm(hr,H,cl,5)+canpen(k,cl,[hr[i][4] for i in H])+np.log(prior+1e-4)
        P=soft(L);b=P.argmax(1);out=[(i,cl[a],float(P[r,a])) for r,(i,a) in enumerate(zip(H,b))]
    return k,(cl,m,prior,scale,sorted(cue,key=cue.get)),info,out,stat
if __name__=='__main__':
    t0=time.time();keys=sorted(set(lix)|set(pix)|set(nix));keys=[k for k in keys if k.endswith('~') or len(k)==1 or len(senses(k))>1]
    keys.sort(key=lambda k:-(len(lix.get(k,[]))+len(nix.get(k,[]))))
    only=os.environ.get('ONLY')
    if only:keys=keys[::int(only)]
    M2={};info={};S=collections.Counter();res={}
    with Pool(2) as p:
        for n,(k,m,i,o,s) in enumerate(p.imap_unordered(one,keys,chunksize=4)):
            M2[k]=m;info[k]=i;S.update(s)
            for v in o or []:res[v[0]]=v[1:]
            if n%500==499:print(n+1,'/',len(keys),round(time.time()-t0),'초',flush=True)
    print('교차 검증',{a:round(S[a]/max(S['n'+a],1),4) for a in ('k','w','h','p','n','m','No','Nf','Nj','Nc')},{a:S[a] for a in S if a[0]=='n'},'우리말 예문',S['nat'],'드문 뜻 예문',S['mat'])
    for src in ('f','v','j','c'):
        r=[(hr[i][1]==h) for i,(h,p) in res.items() if hr[i][2]==src]
        if r:print('처음 보는',src,len(r),round(100*sum(r)/len(r),2),'%')
    nm='' if not only else '_part'
    pickle.dump((M2,info),open('m2'+nm+'.pkl','wb'));json.dump({str(i):v for i,v in res.items()},open('hold_new'+nm+'.json','w'),ensure_ascii=False)
    print('둘레 낱말',sum(len(v[4] or []) for v in M2.values()),'끝',len(M2),round(time.time()-t0),'초')
