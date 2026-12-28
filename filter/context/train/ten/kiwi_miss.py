# 칠해지지 않은 낱말을 형태소 분석기가 어떻게 나누는지: 이름씨끼리면 낱말로 믿어도 된다
import json,collections
from kiwipiepy import Kiwi
k=Kiwi(num_workers=2)
RT=json.load(open('/home/claude/eval/w10/rt.json'))
L=[l.rstrip('\n').split('\t') for l in open('cover_new.tsv')]
jo=lambda w,a,b:a if (ord(w[-1])-0xac00)%28 else b
T=[lambda w:w+jo(w,'을','를')+' 알아봅시다.',lambda w:w+jo(w,'이','가')+' 나타났다.',lambda w:'이 '+w+'의 특징을 살펴보자.']
S=[f(l[0]) for l in L for f in T];R=[r[0][0] for r in k.analyze(S,top_n=1)]
CONT={'NNG','NNP','XPN','XSN','XR','SH','SL','NR','MM','SN'}
out=[]
for i,l in enumerate(L):
    w=l[0];tag=[]
    for j in range(3):
        s=S[i*3+j];a=s.index(w);b=a+len(w)
        tag.append([(t.form,t.tag) for t in R[i*3+j] if t.start<b and t.start+t.len>a])
    good=sum(all(x[1].split('-')[0] in CONT for x in t) for t in tag)
    out.append([w,l[1],good,tag,RT.get(w)])
json.dump(out,open('kiwi_miss.json','w'),ensure_ascii=False)
c=collections.Counter(o[2] for o in out);print(c)
for g in (3,0):
    print('■',g);print(' '.join(f"{o[0]}{o[1]}({int(o[4][0]) if o[4] else '-'}/{int(o[4][1]) if o[4] else '-'} {'+'.join(x[0]+x[1] for x in o[3][0])})" for o in [o for o in out if o[2]==g][:130]))
