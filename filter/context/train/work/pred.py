import numpy as np,json,collections,pickle,sys
from train import *
M1,KT=pickle.load(open('m1.pkl','rb'));M2,info=pickle.load(open('m2.pkl','rb'))
WT={(w,t):(a,n) for w,t,a,n in json.load(open('wt.json'))}
RT=collections.defaultdict(lambda:[0,0])
for w,(a_,n_) in json.load(open('rt.json')).items():RT[w]=[a_,n_]
def tprior(k,t):
    """꼬리마다 그 낱말로 읽힌 비율 (로그 승산)"""
    a,n=WT.get((k,t),(0,0));r=(RT[k][0]+.5)/(RT[k][1]+1)
    p=(a+2*r)/(n+2);return float(np.clip(np.log(p/(1-p)),-5,5))
def p1(k,A,tail):
    """그 낱말로 읽을 확률 (한 글자는 갈래별 확률)"""
    if k.endswith('~'):return None
    v=M1.get(k)
    if len(k)>1:
        if v is None or v[1] is None:
            a,n=WT.get((k,tail),(0,0))
            if n>=3:return (a+.5)/(n+1)
            return 0. if v and v[0]==['X'] else 1.
        d=float(v[1].decision_function(A)[0]);d=d if v[1].classes_[1]=='O' else -d
        d+=.4*tprior(k,tail)
        return 1/(1+np.exp(-d))
    if v is None:return None
    if v[1] is None:return {v[0][0]:1.}
    L=logits(v[1],A)[0]+.7*KT.get(k,{}).get(tail,0);p=np.exp(L-L.max());p/=p.sum()
    return dict(zip(v[0],p))
def p2(k,A,lk='',tail=''):
    v=M2.get(k)
    ss=senses(k)
    if v is None:return None
    cl,m,prior,scale=v[:4]
    if m is None:return {cl[0]:1.} if cl else None
    if len(k)>1:A=A.copy();A[:,C0:]=0
    L=logits(m,A)[0]*scale
    if lk:
        d=parse(lk);L=L+BETA*np.array([min(d.get(h,0),2.) for h in cl])
    L=L+canpen(k,cl,[tail])[0]
    if prior is not None:L=L+np.log(prior+1e-4)
    p=np.exp(L-L.max());p/=p.sum()
    return dict(zip(cl,p))
def decide(k,A,tail,lk=''):
    """(한자 또는 '' , 확률)"""
    a=p1(k,A,tail);b=p2(k,A,lk,tail)
    if len(k)==1:
        tags=collections.defaultdict(list)
        for h,(g,t) in one[k].items():
            for x in t:tags[T2[x]].append(h)
        out=collections.Counter()
        for c,pc in (a or {}).items():
            if c=='X':out['✗']+=pc;continue
            hs=tags.get(c) or (tags.get('M') if c=='R' else tags.get('R') if c=='M' else None)
            if not hs:out['']+=pc;continue
            q={h:(b or {}).get(h,1e-3) for h in hs};s=sum(q.values())
            for h,v in q.items():out[h]+=pc*v/s
        h,p=out.most_common(1)[0]
        return h,p,out
    if b is None:return '?',0,{}
    h=max(b,key=b.get)
    if a is not None and a<.5:return '✗',1-a,b
    return h,b[h]*(a if a is not None else 1),b
if __name__=='__main__':
    ur,UX,uix=load('usr')
    out=open('usr_pred.tsv','w')
    same=diff=0
    for i,r in enumerate(ur):
        A=UX[i:i+1].astype('float32')/42
        h,p,_=decide(r[0],A,r[4],r[7] if len(r)>7 else '')
        out.write('\t'.join([r[0],h or '0',f'{p:.2f}',r[6],r[4],r[5]])+'\n')
    out.close()
