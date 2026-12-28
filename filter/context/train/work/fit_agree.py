import pickle,collections,numpy as np,json
from train import *
CV=pickle.load(open('cv.pkl','rb'));lr=[l.rstrip('\n').split('\t') for l in open('lab.tsv')]
AG={}
mu=collections.defaultdict(list)
for l in open('agree.tsv'):
    d,w,s=l.rstrip('\n').split('\t');o={}
    for x in s.split(','):
        h,_,c=x.rpartition(':');o[h]=[int(v) for v in c.split('/')]
        for a,b,v in zip(w,h,o[h]):
            if b!='·':mu[a+b].append(v)
    AG[(d,w)]=o
MU={k:np.mean(v) for k,v in mu.items()};glob=np.mean([v for x in mu.values() for v in x])
print('평균',glob,len(MU))
rows=[]
for k,cl,ri,yi,L in CV:
    if len(k)<2 or k.endswith('~'):continue
    p0=np.array([(base_freq(k,s)+.5)**.8 for s in cl]);p0/=p0.sum()
    for j,i in enumerate(ri):
        if lr[i][2]!='w':continue
        a=AG.get((lr[i][3],k))
        if not a:continue
        rows.append((k,cl,int(yi[j]),L[j]+np.log(p0+1e-4),L[j],[a.get(h) for h in cl]))
print('자리',len(rows),'지금',np.mean([r[3].argmax()==r[2] for r in rows]),'흔함 없이',np.mean([r[4].argmax()==r[2] for r in rows]))
def feat(k,h,c,kind,n0):
    if c is None or h=='':return 0.
    t=0
    for a,b,v in zip(k,h,c):
        if b=='·':continue
        m=(MU.get(a+b,glob)*len(mu.get(a+b,[]))+glob*n0)/(len(mu.get(a+b,[]))+n0)
        if kind=='log':t+=np.log((1+v)/(1+m))
        elif kind=='bin':t+=(v>0)/(1+m)
        elif kind=='logp':t+=max(0,np.log((1+v)/(1+m)))
    return t
for kind in('log','logp','bin'):
    for n0 in (3,20):
        F_=[np.array([feat(r[0],h,c,kind,n0) for h,c in zip(r[1],r[5])]) for r in rows]
        res=[]
        for g in (0,.3,.6,1.,1.5,2.,3.):
            ok=np.mean([(r[4]+g*f).argmax()==r[2] for r,f in zip(rows,F_)]);ok2=np.mean([(r[3]+g*f).argmax()==r[2] for r,f in zip(rows,F_)])
            nl=np.mean([-np.log(soft((r[3]+g*f)[None])[0][r[2]]+1e-9) for r,f in zip(rows,F_)])
            res.append(f'{g}: {ok:.4f}/{ok2:.4f}/{nl:.3f}')
        print(kind,n0,' '.join(res))
