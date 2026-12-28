import json,time,kiwipiepy
from kiwipiepy import Kiwi
print(kiwipiepy.__version__)
k=Kiwi(num_workers=2)
c=json.load(open('/home/claude/eval/corpus.json'))
print(type(c),len(c),str(c[0])[:200])
T=[x['t'] if isinstance(x,dict) else (x[1] if isinstance(x,list) else x) for x in c]
t=time.time();n=0
for r in k.tokenize(T):n+=len(r)
dt=time.time()-t;ch=sum(map(len,T));print(len(T),ch,n,round(dt,2),'s',round(ch/dt),'chars/s')
r=k.tokenize('원의 지름과 원주를 구하려고 합니다. 안에 알맞은 수를 써 넣으세요. 할 수 있다. 산은 높다. 물을 산 사람은 갔다.')
for t in r:print((t.form,t.tag,t.start,t.len,getattr(t,'sense',None),getattr(t,'lemma',None)),end=' ')
print();print([a for a in dir(r[0]) if not a.startswith('_')])
