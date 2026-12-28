# 뜻 고르기 모델 학습: 1단계(그 낱말이 맞나) + 2단계(어느 뜻인가)
import numpy as np,json,collections,random,warnings,time,sys,pickle
warnings.filterwarnings('ignore')
from sklearn.linear_model import LogisticRegression
LAY=json.load(open('layout.json'));F=LAY['F'];C0=LAY['C'];rnd=np.random.RandomState(4)
def load(name):
    rows=[l.rstrip('\n').split('\t') for l in open(name+'.tsv')]
    X=np.memmap(name+'.i8',dtype='int8',mode='r').reshape(-1,F)
    assert len(rows)==len(X),(len(rows),len(X))
    ix=collections.defaultdict(list)
    for i,r in enumerate(rows):ix[r[0]].append(i)
    return rows,X,ix
inv=json.load(open('inv.json'));one=json.load(open('one_inv.json'));verb1=json.load(open('verb1.json'))
SF=json.load(open('sensefreq.json'))
def senses(k):
    if k.endswith('~'):return list(verb1[k[0]])
    return list(one[k]) if len(k)==1 else list(inv[k])
TAG={'NNG':'N','NNP':'P','XR':'N','NP':'N','NNB':'B','NR':'R','MM':'M','XPN':'M','MAG':'M'}
T2={'n':'N','p':'P','b':'B','u':'B','r':'R','m':'M'}
from native_share import SHARE
LV={'초급':300,'중급':70,'고급':14,'없음':110}
def base_freq(k,s):
    """그 뜻이 실제로 쓰이는 정도"""
    if k.endswith('~'):v=verb1[k[0]][s];return {'초급':300,'중급':70,'고급':14,'없음':4}.get(v[2],1.5)
    if len(k)==1:return None
    g,p,lv,src=inv[k][s]
    if s=='' and k in SHARE:
        q=SHARE[k];return max(20,sum(base_freq(k,h) for h in inv[k] if h))*q/(1-q)
    if k in SF and s in SF[k]:
        f=SF[k][s][0]
        if f==0 and s:f=min(SF[k][s][1]*.5,60)      # 고유 명사는 빈도 조사에 없다. 예문 수로 대신한다
        if s and 'K' in src:f=max(f,LV.get(lv,4)*.25)
        return max(f,.4)
    if 'P' in src or 'M' in src:return 12
    if lv in LV:return LV[lv]
    if 'T' in src and not('K' in src or 'k' in src):return .4
    return 4
CAN=json.load(open('can.json'))
import re as _re
_K=[(2,_re.compile('^(하|해|했|한|할|함|합)')),(4,_re.compile('^(되|돼|됐|된|될|됨|됩)')),(8,_re.compile('^(시키|시켜|시켰|시킨|시킬|시킴|시킵)'))]
def tkind(t):
    for b,r in _K:
        if r.match(t):return b
    return 0
def canpen(k,cl,tails,pen=2.6):
    """…하다, …되다로 쓰지 않는 뜻은 그 자리에서 뒤로 미룬다"""
    M=np.zeros((len(tails),len(cl)),'float32');c=CAN.get(k)
    if not c:return M
    for b in(2,4,8):
        has=np.array([bool(c.get(str(s),0)&b) for s in cl])
        if has.any() and not has.all():
            j=[i for i,t in enumerate(tails) if tkind(t)==b]
            if j:M[j]-=np.where(has,0,pen)
    return M
def dense(X,ii,multi):
    A=X[np.asarray(ii,int)].astype('float32')/42
    if multi:A[:,C0:]=0
    return A
def fit(A,y,C,w=None,bal='balanced'):
    m=LogisticRegression(C=C,max_iter=400,class_weight=bal);m.fit(A,y,sample_weight=w);return m
def logits(m,A):
    s=m.decision_function(A)
    return np.stack([-s/2,s/2],1) if s.ndim==1 else s
import os as _os
SHARE1=float(_os.environ.get('SHARE1',.33));CAP1=float(_os.environ.get('CAP1',4))
KT={}      # 한 글자: 꼬리마다 갈래가 치우친 정도
def kind_of(k,h):
    t={T2[x] for x in one[k][h][1]};return next(iter(t)) if len(t)==1 else None
isbad=lambda l:l=='X' or l.startswith('X:')
def tail_table(k,rows,ii,cl):
    c=collections.defaultdict(lambda:np.zeros(len(cl)));n={}
    for i in ii:
        l=TAG.get(rows[i][1],'X') if not isbad(rows[i][1]) else 'X'
        if l in cl:c[rows[i][2]][cl.index(l)]+=1;n[rows[i][2]]=float(rows[i][3])
    P=np.full(len(cl),.5);tot=0
    for t,v in c.items():P+=v/v.sum()*n[t];tot+=n[t]
    P/=P.sum();out={}
    for t,v in c.items():
        q=(v+1.5*P)/(v.sum()+1.5);out[t]=np.clip(np.log(q/P),-4,4)
    return P,out
def single(k,rows,X,ii,w,lr,LX,lix,te=None,tab=.4):
    """한 글자 말의 갈래: 이름씨 N, 세는 말 B, 수 R, 매김씨 M, 다른 말의 일부 X"""
    y=np.array([TAG.get(rows[i][1],'X') if not isbad(rows[i][1]) else 'X' for i in ii])
    c=collections.Counter(y);w=np.sqrt(w);w/=w.mean()
    keep=[a for a,n in c.items() if n>=4]
    if len(keep)<2:return (keep or [c.most_common(1)[0][0]],None)
    g=np.isin(y,keep);ex=[];ey=[];ew=[]
    for i in lix.get(k,[]):
        r=lr[i]
        if r[2]=='g':continue
        q='X' if r[1]=='✗' else kind_of(k,r[1])
        if q in keep:ex.append(i);ey.append(q);ew.append({'h':3.,'k':1.,'w':1.,'s':1.,'v':.5}.get(r[2][0],1.)*(1 if len(r[2])==1 else .5))
    if len(ex)>900:
        j=[a for a,i in enumerate(ex) if lr[i][2][0]=='h']+list(rnd.choice(len(ex),700,replace=False));j=sorted(set(j));ex=[ex[a] for a in j];ey=[ey[a] for a in j];ew=[ew[a] for a in j]
    A=X[ii[g]].astype('float32')/42;Y=y[g];ww=w[g]
    if ex:
        # 손으로 쓴 예문과 사전 예문은 모두 합쳐 전체의 1/4 무게
        e=np.array(ew);e*=min(ww.sum()*SHARE1/e.sum(),CAP1)
        A=np.vstack([A,LX[np.array(ex)].astype('float32')/42]);Y=np.concatenate([Y,ey]);ww=np.concatenate([ww,e])
    m=fit(A,Y,2.0,ww,None);cl=list(m.classes_);KT[k]=tail_table(k,rows,ii,cl)[1]
    return (cl,m)
_NVP={}
for _f,_o,_ns in json.load(open('nvout.json')):
    for _n in _ns.split():_NVP.setdefault(_n,set()).update(_f.split('|'))
NATHA=set(json.load(open('natha.json')))      # 시원하다처럼 우리말인 …하다
_OKR=_re.compile('하|하여|받|되|당하|롭|스럽|시키|히')
def isx(k,lab):
    """이 표지가 '그 낱말이 아님'인지. 간단하/VA, 기억나/VV 처럼 그 낱말로 만든 말이면 맞는 것으로 본다"""
    if not lab.startswith('X:'):return lab=='X' or lab=='XR' and k in NATHA
    ms=lab[2:].split('+')
    if len(ms)!=1 or '/' not in ms[0]:return True
    form,_,tag=ms[0].rpartition('/')
    if tag.split('-')[0] not in('VV','VA','XR','MAG','NNG') or not form.startswith(k) or form==k:return True
    r=form[len(k):]
    if r in('하','하여') and k in NATHA:return True
    return not(_OKR.fullmatch(r) or r in _NVP.get(k,()))
def stage1():
    rows,X,ix=load('st1');M1={};lr,LX,lix=load('lab')
    for k,ii in ix.items():
        ii=np.array(ii)
        # 꼬리마다 뽑은 수가 다르므로 실제 빈도로 무게를 맞춘다
        w=np.array([float(rows[i][3]) for i in ii]);tl=collections.Counter(rows[i][2] for i in ii)
        w=np.array([w[j]/tl[rows[i][2]] for j,i in enumerate(ii)])
        if len(k)>1:
            y=np.array(['X' if isx(k,rows[i][1]) else 'O' for i in ii]);nx=(y=='X').sum()
            neg=[i for i in lix.get(k,[]) if lr[i][1]=='✗'];pos=[i for i in lix.get(k,[]) if lr[i][1] not in('','✗') and lr[i][2]!='g']
            if nx<4 and not neg:M1[k]=(['O'],None);continue
            if len(pos)<3 and (y=='O').sum()<4:M1[k]=(['X'],None);continue
            if len(pos)>240:pos=list(rnd.choice(pos,240,replace=False))
            rate=min(max(w[y=='O'].sum()/w.sum(),.02),.98);w=np.sqrt(w);wx=w[y=='X'];wo=w[y=='O']
            if not len(wo) and not pos:M1[k]=(['X'],None);continue
            if neg:wx=np.concatenate([wx/(wx.sum()+1e-9)*(.5 if len(wx) else 0),np.full(len(neg),.5/len(neg))])
            A=np.vstack(([X[ii[y=='X']]] if nx else [])+([LX[np.array(neg)]] if neg else [])+([X[ii[y=='O']]] if len(wo) else [])+([LX[np.array(pos)]] if pos else [])).astype('float32')/42
            Y=np.array(['X']*len(wx)+['O']*(len(wo)+len(pos)))
            hw=np.array([2. if lr[i][2][0]=='h' else 1. for i in pos])
            po=0 if not len(wo) else 1 if not pos else .5
            ow=np.concatenate([wo/(wo.sum()+1e-9)*po,hw/(hw.sum()+1e-9)*(1-po)])
            ww=np.concatenate([wx/wx.sum(),ow]);ww*=len(Y)/ww.sum()
            m=fit(A,Y,10.,ww,None)
            m.intercept_=m.intercept_-(1 if m.classes_[1]=='O' else -1)*np.clip(.25*np.log((1-rate)/rate),-.75,.75)
            M1[k]=(list(m.classes_),m);continue
        M1[k]=single(k,rows,X,ii,w,lr,LX,lix)
    return M1
SCALES=[.25,.4,.55,.75,1.,1.3,1.7]
def parse(t):
    d={}
    for x in t.split(','):
        if x:
            h,_,v=x.rpartition(':');d[h]=float(v)
    return d
def leskm(rows,ii,cl,col):
    M=np.zeros((len(ii),len(cl)),'float32')
    for r,i in enumerate(ii):
        if i<0:continue
        t=rows[i][col] if len(rows[i])>col else ''
        if t:
            d=parse(t)
            for c,h in enumerate(cl):
                if h in d:M[r,c]=min(d[h],2.)
    return M
from sklearn.model_selection import GroupKFold
def nll(P,y):return -np.mean([np.mean(np.log(P[y==c,c]+1e-9)) for c in np.unique(y)])
def soft(L):
    p=np.exp(L-L.max(1,keepdims=True));return p/p.sum(1,keepdims=True)
BETA=1.6
CV=[]
def stage2(keys=None,cv=True):
    lr,LX,lix=load('lab');pr_,PX,pix=load('pos');ur,UX,uix=load('unl')
    M2={};info={};tot=collections.Counter()
    for k in sorted(keys or (set(lix)|set(pix))):
        multi=len(k)>1
        ok=set(senses(k));ii=np.array([i for i in lix.get(k,[]) if lr[i][1] in ok],int);y=[lr[i][1] for i in ii];A=dense(LX,ii,multi) if len(ii) else np.zeros((0,F),'float32')
        W={'k':1,'k2':.8,'k3':.7,'s':1,'s2':.8,'s3':.7,'w':1,'v':.7,'h':2.,'h2':1.6,'h3':1.4,'g':1.5,'k4':.6,'s4':.6,'h4':.9,'w4':.8,'w5':.8}
        srcw=[W[lr[i][2]] for i in ii];srcs=[lr[i][2] for i in ii]
        grp=[('d'+lr[i][3]) if lr[i][3]!='-1' else 'r'+str(i-(int(lr[i][2][1:] or 1)-1)) if lr[i][2][1:]!='4' else 'q'+str(i) for i in ii]
        if k in pix and '' in ok:
            A=np.vstack([A,dense(PX,pix[k],multi)]);y+=['']*len(pix[k]);srcw+=[1.]*len(pix[k]);srcs+=['p']*len(pix[k]);grp+=['p'+str(i) for i in pix[k]]
        y=np.array(y);srcw=np.array(srcw);c=collections.Counter(y);info[k]=dict(c);rowi=np.concatenate([ii,np.full(len(y)-len(ii),-1)]).astype(int);grp=np.array(grp);srcs=np.array(srcs)
        has=collections.Counter(v for v,q in zip(y,srcs) if q!='g')
        good=[s for s in c if has[s]>=3 or (base_freq(k,s) or 9)>=3]
        if len(good)<2:M2[k]=(good or list(c),None,None,1.);continue
        sel=[]
        for s in good:
            j=np.where(y==s)[0]
            if len(j)>600:
                hj=j[np.array([srcs[q][0]=='h' for q in j])];j=np.concatenate([hj,rnd.choice(j,600,replace=False)])
            sel.append(np.unique(j))
        sel=np.concatenate(sel);A=A[sel];ya=y[sel];w0=srcw[sel];g=grp[sel];ri=rowi[sel];sr=srcs[sel]
        cl=sorted(good);yi=np.array([cl.index(v) for v in ya]);LK=leskm(lr,ri,cl,5)
        scale=.7;LK=LK+canpen(k,cl,[lr[i][4] if i>=0 else '' for i in ri])/BETA
        if cv and len(set(g))>=8:
            LL=np.zeros((len(ya),len(cl)),'float32')
            gi=np.unique(g,return_inverse=True)[1]
            for tr,te in GroupKFold(min(4,len(set(g)))).split(A,ya,gi):
                if len(set(ya[tr]))<len(cl):
                    LL[te]=0;continue
                LL[te]=logits(fit(A[tr],ya[tr],6.0,w0[tr]),A[te])
            best=min(SCALES,key=lambda s:nll(soft(LL*s+BETA*LK),yi));scale=best
            real=np.isin(sr,['k','w','s'])
            CV.append((k,cl,ri[real],yi[real],(LL*scale+BETA*LK)[real]))
            for b in (0,.8,1.6,2.6):
                q=(LL*scale+b*LK).argmax(1)==yi;tot['b%s'%b]+=q[real].sum()
            tot['n']+=real.sum();q=(LL*scale+BETA*LK).argmax(1)==yi
            for s in ('k','w','w4','w5','k4'):
                tot[s]+=q[sr==s].sum();tot['n'+s]+=(sr==s).sum()
        m=fit(A,ya,6.0,w0);assert list(m.classes_)==cl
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
                w=np.concatenate([w0,np.full(len(take),.4)])
                m=fit(np.vstack([A,B[take]]),np.concatenate([ya,np.array(cl)[lab[take]]]),6.0,w)
        M2[k]=(cl,m,prior,scale)
    if tot['n']:
        print('교차 검증 (흔한 정도를 빼고 단서만으로)',{b:round(tot[b]/tot['n'],4) for b in tot if b[0]=='b'},'사전',round(tot['k']/max(tot['nk'],1),4),'위키',round(tot['w']/max(tot['nw'],1),4),'글 전체만',round(tot['w4']/max(tot['nw4'],1),4),'한 문장만',round(tot['w5']/max(tot['nw5'],1),4),'제목만',round(tot['k4']/max(tot['nk4'],1),4),'n',tot['n'],flush=True)
    return M2,info
if __name__=='__main__':
    t0=time.time()
    if 'only2' not in sys.argv:
        M1=stage1();pickle.dump((M1,KT),open('m1.pkl','wb'));print('1단계',len(M1),sum(1 for v in M1.values() if v[1] is not None),round(time.time()-t0),flush=True)
    M2,info=stage2();pickle.dump((M2,info),open('m2.pkl','wb'));pickle.dump(CV,open('cv.pkl','wb'));print('2단계',len(M2),sum(1 for v in M2.values() if v[1] is not None),round(time.time()-t0))
