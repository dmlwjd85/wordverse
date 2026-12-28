import pickle,re
from train import *
CV=pickle.load(open('cv.pkl','rb'));lr=[l.rstrip('\n').split('\t') for l in open('lab.tsv')];can=json.load(open('can.json'))
HA=re.compile('^(하|해|했|한|할|함|합)');DOE=re.compile('^(되|돼|됐|된|될|됨|됩)');SI=re.compile('^(시키|시켜|시켰|시킨|시킬|시킴|시킵)')
def kind(t):return 2 if HA.match(t) else 4 if DOE.match(t) else 8 if SI.match(t) else 1 if t and not t.startswith(('적','스','롭','로운','히')) else 0
R=collections.defaultdict(lambda:[0,0])
for pen in (0,1,2,3,4,6):
    for soft_ in (1,):
        ok=n=0;by=collections.defaultdict(lambda:[0,0])
        for k,cl,ri,yi,L in CV:
            if len(k)<2 or k.endswith('~'):continue
            p0=np.array([(base_freq(k,s)+.5)**.8 for s in cl]);p0/=p0.sum();c=can.get(k,{})
            for j,i in enumerate(ri):
                b=kind(lr[i][4]);l=L[j]+.5*np.log(p0)
                if b and pen:
                    has=np.array([bool(c.get(s,0)&b) for s in cl])
                    if has.any():l=l-np.where(has,0,pen if b!=1 else pen*.6)
                q=l.argmax()==yi[j];ok+=q;n+=1;by[b][0]+=q;by[b][1]+=1
        print('벌점',pen,round(ok/n,4),{b:(round(v[0]/v[1],4),v[1]) for b,v in sorted(by.items())})
