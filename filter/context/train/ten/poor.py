# 나란한 문장에 한쪽 뜻만 나오는 말: 드물게 나온 뜻(poor)과 넉넉히 나온 뜻(rich)
import sys,os,collections,json
sys.argv=['x'];sys.path.insert(0,'/home/claude/eval/w10');os.chdir('/home/claude/eval/w10')
import train as T,numpy as np
from train import base_freq,senses
N=collections.defaultdict(collections.Counter)
for l in open('lab2.tsv'):
    p=l.split('\t',3)
    if p[2] in('j','c'):N[p[0]][p[1]]+=1
O={}
for k,c in N.items():
    if len(k)<2:continue
    ss=senses(k);bf=np.array([(base_freq(k,s) or 1) for s in ss],float);p=(bf+.5)**.8;p/=p.sum();tot=sum(c.values())
    if tot<20:continue
    poor=[s for s,q in zip(ss,p) if q>=.08 and c[s]<max(.03*tot,3)]
    rich=[s for s in ss if s and s not in poor and c[s]>=3]
    if poor and rich:O[k]=[rich,poor]
print(len(O),sum(1 for v in O.values() if '' in v[1]));json.dump(O,open('/home/claude/eval/ten/poor.json','w'),ensure_ascii=False)
