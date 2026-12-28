# 1단계(정말 그 낱말인가, 한 글자 말의 갈래)를 옛 예문 + 새 예문으로 다시 배운다 → m1.pkl
#   python3 stage1_10.py [old|new|both] [test]    test: 1/5 을 떼어 정확도만 잰다
import os,sys
os.environ['OPENBLAS_NUM_THREADS']='1';os.environ['OMP_NUM_THREADS']='1'
import numpy as np,collections,time,pickle,json
os.chdir('/home/claude/eval/w10');sys.path.insert(0,'/home/claude/eval/w10')
import train as T
from train import F
from multiprocessing import Pool
MODE=sys.argv[1] if len(sys.argv)>1 else 'both';TEST='test' in sys.argv;ONLY=int(os.environ.get('ONLY',1))
t0=time.time();S=sys.intern
labs=[];labix={};tl=[];tlix={}
def code(s,L,D):
    v=D.get(s)
    if v is None:v=D[s]=len(L);L.append(s)
    return v
K=collections.defaultdict(list);LB=[];TL=[];CT=[];n=0;part=[]
for name in ('st1','st1b'):
    a=n
    for l in open(name+'.tsv'):
        k,lab,t,c=l.rstrip('\n').split('\t');K[k].append(n);LB.append(code(lab,labs,labix));TL.append(code(t,tl,tlix));CT.append(float(c));n+=1
    part.append((a,n))
LB=np.array(LB,'int32');TL=np.array(TL,'int32');CT=np.array(CT,'float32');K={k:np.array(v,'int32') for k,v in K.items()}
XA=np.memmap('st1.i8',dtype='int8',mode='r').reshape(-1,F);XB=np.memmap('st1b.i8',dtype='int8',mode='r').reshape(-1,F);cut=part[0][1]
def XX(ii):
    ii=np.asarray(ii);o=np.empty((len(ii),F),'int8');m=ii<cut;o[m]=XA[ii[m]];o[~m]=XB[ii[~m]-cut];return o
lr=[];lix=collections.defaultdict(list)
for i,l in enumerate(open('lab.tsv')):
    p=l.split('\t',5);lr.append((S(p[0]),S(p[1]),S(p[2]),p[3],S(p[4])));lix[p[0]].append(i)
LX=np.memmap('lab.i8',dtype='int8',mode='r').reshape(-1,F);lix=dict(lix)
print('자리',n,'낱말',len(K),round(time.time()-t0),'초',flush=True)
import pickle as _p
ORG=_p.load(open('org.pkl','rb'));_m={}
def isx(k,lab):
    """심리학과처럼 같은 한자로 시작하는 더 긴 말 속이면 그 낱말이 맞다"""
    v=_m.get((k,lab))
    if v is None:
        v=T.isx(k,lab)
        if v and lab.startswith('X:') and '+' not in lab:
            f=lab[2:].rpartition('/')[0];hs=[h for h in T.inv.get(k,{}) if h]
            if len(f)>len(k) and f.startswith(k) and any(o and any(o[:len(k)]==h for h in hs) for o in list(ORG.get(f,()))+list(T.inv.get(f,{}))):v=False
        _m[(k,lab)]=v
    return v
def prep(k,ii):
    """꼬리마다 뽑은 수가 다르므로 실제 횟수로 무게를 맞춘다"""
    tot=collections.Counter();seen=set()
    for i in ii:
        q=(TL[i],i<cut)
        if q not in seen:seen.add(q);tot[TL[i]]+=CT[i]
    num=collections.Counter(TL[ii]);return np.array([tot[TL[i]]/num[TL[i]] for i in ii]),tot
def one(k):
    ii=K.get(k,np.zeros(0,'int32'))
    if MODE=='old':ii=ii[ii<cut]
    elif MODE=='new':ii=ii[ii>=cut]
    rnd=np.random.RandomState(sum(map(ord,k))%99991+len(k));T.rnd=rnd;te=None
    if TEST:
        h=K[k];h=h[h>=cut];pick=np.array([(int(i)*2654435761%2**32)%5==0 for i in h],dtype=bool);te=h[pick];ii=ii[~np.isin(ii,te)]
        if len(te)<4 or len(ii)<8:return k,None,None
    if not len(ii):return k,None,None
    w,tot=prep(k,ii)
    if len(k)>1:
        lab=[labs[LB[i]] for i in ii];y=np.array(['X' if isx(k,l) else 'O' for l in lab]);nx=(y=='X').sum()
        neg=[i for i in lix.get(k,[]) if lr[i][1]=='✗'];pos=[i for i in lix.get(k,[]) if lr[i][1] not in('','✗') and lr[i][2]!='g']
        if nx<4 and not neg:m=(['O'],None)
        elif len(pos)<3 and (y=='O').sum()<4:m=(['X'],None)
        else:
            if len(pos)>240:pos=list(rnd.choice(pos,240,replace=False))
            rate=min(max(w[y=='O'].sum()/w.sum(),.02),.98);w=np.sqrt(w);wx=w[y=='X'];wo=w[y=='O']
            if not len(wo) and not pos:return k,(['X'],None),None
            if neg:wx=np.concatenate([wx/(wx.sum()+1e-9)*(.5 if len(wx) else 0),np.full(len(neg),.5/len(neg))])
            A=np.vstack(([XX(ii[y=='X'])] if nx else [])+([LX[np.array(neg)]] if neg else [])+([XX(ii[y=='O'])] if len(wo) else [])+([LX[np.array(pos)]] if pos else [])).astype('float32')/42
            Y=np.array(['X']*len(wx)+['O']*(len(wo)+len(pos)))
            hw=np.array([2. if lr[i][2][0]=='h' else 1. for i in pos]);po=0 if not len(wo) else 1 if not pos else .5
            ow=np.concatenate([wo/(wo.sum()+1e-9)*po,hw/(hw.sum()+1e-9)*(1-po)]);ww=np.concatenate([wx/wx.sum(),ow]);ww*=len(Y)/ww.sum()
            mm=T.fit(A,Y,10.,ww,None);mm.intercept_=mm.intercept_-(1 if mm.classes_[1]=='O' else -1)*np.clip(.25*np.log((1-rate)/rate),-.75,.75);m=(list(mm.classes_),mm)
        if TEST:
            yt=np.array(['X' if isx(k,labs[LB[i]]) else 'O' for i in te]);wt=prep(k,te)[0]
            if m[1] is None:p=np.array([m[0][0]]*len(te))
            else:
                a=collections.defaultdict(lambda:[0,0])
                for q,l in zip(ii,y):
                    s=a[TL[q]];s[1]+=1;s[0]+=l=='O'
                r=rate;d=m[1].decision_function(XX(te).astype('float32')/42);d=d if m[1].classes_[1]=='O' else -d
                tp=np.array([np.clip(np.log(((a[TL[i]][0]+2*r)/(a[TL[i]][1]+2)+1e-6)/(1-(a[TL[i]][0]+2*r)/(a[TL[i]][1]+2)+1e-6)),-5,5) for i in te]);p=np.where(d+.4*tp>0,'O','X')
            return k,None,('여러',len(te),float(((p==yt)*wt).sum()/wt.sum()),float((p==yt).mean()))
        return k,m,None
    rows=[(k,labs[LB[i]],tl[TL[i]],tot[TL[i]]) for i in ii];X=XX(ii)
    m=T.single(k,rows,X,np.arange(len(ii)),w,lr,LX,lix)
    if TEST:
        yt=np.array([T.TAG.get(labs[LB[i]],'X') if not T.isbad(labs[LB[i]]) else 'X' for i in te]);wt=prep(k,te)[0]
        if m[1] is None:p=np.array([m[0][0]]*len(te))
        else:
            L=T.logits(m[1],XX(te).astype('float32')/42);kt=T.KT.get(k,{});L=np.stack([L[r]+.7*np.asarray(kt.get(tl[TL[i]],0)) for r,i in enumerate(te)]);p=np.array(m[0])[L.argmax(1)]
        return k,None,('한',len(te),float(((p==yt)*wt).sum()/wt.sum()),float((p==yt).mean()))
    return k,m,T.KT.get(k)
if __name__=='__main__':
    keys=sorted(K,key=lambda k:-len(K[k]))[::ONLY];M1={};KT={};R=collections.defaultdict(list);RK={}
    with Pool(2) as p:
        for q,(k,m,e) in enumerate(p.imap_unordered(one,keys,chunksize=16)):
            if TEST:
                if e:R[e[0]].append(e[1:]);RK[k]=e
                continue
            if m is not None:M1[k]=m
            if e:KT[k]=e
            if q%5000==4999:print(q+1,'/',len(keys),round(time.time()-t0),'초',flush=True)
    if TEST:
        json.dump(RK,open('s1t_'+MODE+'.json','w'),ensure_ascii=False)
        for t,r in R.items():r=np.array(r);print(MODE,t,len(r),'실제 빈도로',round(100*r[:,1].mean(),2),'고르게',round(100*r[:,2].mean(),2),'자리 무게',round(100*(r[:,0]*r[:,2]).sum()/r[:,0].sum(),2))
    else:
        pickle.dump((M1,KT),open('m1.pkl','wb'));print('1단계',len(M1),sum(1 for v in M1.values() if v[1] is not None),round(time.time()-t0),'초')
