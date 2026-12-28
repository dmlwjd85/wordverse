import os,sys
os.environ['OPENBLAS_NUM_THREADS']='1'
import train as T,numpy as np,collections
from sklearn.model_selection import GroupKFold
rnd=np.random.RandomState(5)
rows=[l.rstrip('\n').split('\t') for l in open('st1.tsv')]
XN=np.memmap('st1.i8',dtype='int8',mode='r').reshape(-1,T.F);XO=np.memmap('/home/claude/eval/work/st1.i8',dtype='int8',mode='r').reshape(-1,T.F)
print(len(rows),XN.shape,XO.shape)
r2=[l.split('\t',4)[:4] for l in open('/home/claude/eval/work/st1.tsv')];assert all(a[0]==b[0] and a[1]==b[1] for a,b in zip(rows[:2000],r2[:2000]))
ix=collections.defaultdict(list)
for i,r in enumerate(rows):ix[r[0]].append(i)
ks=[k for k in ix if len(k)>1 and len(ix[k])>=60];rnd.shuffle(ks);ks=ks[:350];one=[k for k in ix if len(k)==1 and len(ix[k])>=300];rnd.shuffle(one);one=one[:80]
S=collections.Counter()
for k in ks+one:
    ii=np.array(ix[k])
    if len(ii)>1500:ii=rnd.choice(ii,1500,replace=False)
    if len(k)>1:y=np.array(['X' if T.isx(k,rows[i][1]) else 'O' for i in ii])
    else:y=np.array([T.TAG.get(rows[i][1],'X') if not T.isbad(rows[i][1]) else 'X' for i in ii])
    c=collections.Counter(y);keep=[a for a,n in c.items() if n>=6]
    if len(keep)<2:continue
    g=np.isin(y,keep);ii=ii[g];y=y[g]
    tl=collections.Counter(rows[i][2] for i in ii);w=np.sqrt(np.array([float(rows[i][3])/tl[rows[i][2]] for i in ii]));tag='여러' if len(k)>1 else '한'
    for tr,te in GroupKFold(4).split(ii,y,np.arange(len(ii))):
        if len(set(y[tr]))<len(keep):continue
        for nm,X in (('옛',XO),('새',XN)):
            A=X[ii].astype('float32')/42
            m=T.fit(A[tr],y[tr],10. if len(k)>1 else 2.,w[tr],'balanced' if len(k)>1 else None)
            S[tag+nm]+=((m.predict(A[te])==y[te])*w[te]).sum()/w.sum()
    S[tag]+=1
for t in('여러','한'):print(t,S[t],{n:round(S[t+n]/S[t],4) for n in('옛','새')})
