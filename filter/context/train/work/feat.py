# 둘레 낱말 → 숫자 특징
import numpy as np,json,collections
D=64
def load_vec(d=D):
    z=np.load('w2v.npz');ids=z['ids'];cnt=z['cnt'].astype('float64');V=z['vec'].astype('float64')
    n=max(ids)+1
    p=cnt/cnt.sum()
    V/=np.linalg.norm(V,axis=1,keepdims=True)+1e-9
    w=np.sqrt(np.minimum(cnt,3000));mu=(V*w[:,None]).sum(0)/w.sum();V=V-mu
    C=(V*w[:,None]).T@(V*w[:,None])/ (w**2).sum()
    ev,U=np.linalg.eigh(C);U=U[:,::-1][:,:d];ev=ev[::-1]
    print('차원',d,'설명',ev[:d].sum()/ev.sum())
    V=V@U;V/=np.linalg.norm(V,axis=1,keepdims=True)+1e-9
    E=np.zeros((60000,d),'float32');E[ids]=V
    sif=np.zeros(60000,'float32');sif[ids]=2e-4/(2e-4+p)
    return E,sif
def rows(path='inst.tsv'):
    by=collections.defaultdict(list)
    for l in open(path):
        w,s,src,doc,tail,num,t,eng=l.rstrip('\n').split('\t')
        by[w].append((s,src,int(doc),tail,int(num),t,eng))
    return by
def docvec(E,sif):
    M=[]
    for l in open('docs_tok.tsv'):
        i,t=l.rstrip('\n').split('\t')
        a=np.fromstring(t,dtype=int,sep=' ') if t else np.zeros(0,int)
        if len(a)==0:M.append(np.zeros(E.shape[1],'float32'));continue
        u,c=np.unique(a,return_counts=True)
        v=(E[u]*(sif[u]*np.sqrt(c))[:,None]).sum(0);v/=np.linalg.norm(v)+1e-9
        M.append(v)
    return np.array(M,'float32')
def ctx(E,sif,t,k=.18):
    """문장 벡터, 바로 앞, 바로 뒤"""
    d=E.shape[1]
    if not t:return np.zeros(3*d,'float32')
    ids=[];ds=[]
    for x in t.split(' '):
        a,b=x.split(':');ids.append(int(a));ds.append(int(b))
    ids=np.array(ids);ds=np.array(ds)
    w=sif[ids]/(1+k*(np.abs(ds)-1))
    S=(E[ids]*w[:,None]).sum(0);S/=np.linalg.norm(S)+1e-9
    L=np.zeros(d,'float32');R=np.zeros(d,'float32')
    for i,x in zip(ids,ds):
        if x==-1:L=E[i]
        if x==1:R=E[i]
    return np.concatenate([S,L,R]).astype('float32')
