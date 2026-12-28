# 한 글자 갈래 교차 검증
from train import *
from sklearn.model_selection import KFold
rows,X,ix=load('st1');lr,LX,lix=load('lab')
ks=[k for k in ix if len(k)==1];rnd.shuffle(ks);R=collections.defaultdict(lambda:[0.,0.]);n=0
for k in ks[:70]:
    ii=np.array(ix[k]);tl=collections.Counter(rows[i][2] for i in ii);w=np.array([float(rows[i][3])/tl[rows[i][2]] for i in ii])
    y=np.array([TAG.get(rows[i][1],'X') if not rows[i][1].startswith('X') else 'X' for i in ii])
    for tr,te in KFold(3,shuffle=True,random_state=2).split(ii):
        cl,m=single(k,rows,X,ii[tr],w[tr],lr,LX,lix)
        if m is None:continue
        L=logits(m,X[ii[te]].astype('float32')/42);T=KT[k];O=np.array([T.get(rows[i][2],np.zeros(len(cl))) for i in ii[te]])
        for a in (0,.2,.4,.7,1.):
            q=np.array(cl)[(L+a*O).argmax(1)]==y[te];R[a][0]+=(q*w[te]).sum()/w[te].sum();R[a][1]+=q.mean()
        n+=1
for a,v in R.items():print('꼬리표',a,'빈도대로',round(v[0]/n,4),'고르게',round(v[1]/n,4))
