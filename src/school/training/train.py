"""Compile evidence; export neither examples nor query logs. Python 3.12."""
from sources import *
import math
origins=read('origins')
extras=read('extras')
for w,v in extras.items(): origins[w]+=list(v)
stop=set('그러나 그래서 하지만 아니라 위해 대한 있다 있는 있었다 없는 없었다 많이 매우 오늘 어제 이번 그는 그가 나는 내가 우리 나의 그의 나와 그를 하는 되어 하며 하고 했다 하였 너무 나서 가장 하나 같이 그녀 어느 뒤에 때는 때문에 하기 우리가 우리들 저는 여러분 사람 사람들 한편 그들 모두 함께 여러 어떤 다시 없이 것을 것이 것은 것이다 같은 때에 있으 있어 그런 누구 어느 이제 않은 않다 것이나 위해 지금 우리나라 이렇게 내게 무엇 다른 만큼 이라는 오늘날 나를 하여 대한 것은 생각 정말 나도 너는 나에게 이러한 이를 이런 해도 이들 이에 있다 이때 다른 없는 통해 그리고 그렇 있는 있을 것이 이렇게 따라 다르 다른'.split())
suffix=r'(?:이라도|이었다|에서는|으로부터|으로서|으로는|에서|들에게|에게|까지|처럼|부터|으로|에는|들의|들을|하며|하기|하여|하다|하는|했다|한다|해서|하고|이나|이라|에|도|와|과|의|은|는|이|로|을|를|만|가)$'
cut=re.compile(suffix)
def features(s,w):
 pre,post=s.split(w)
 tokens=re.findall('[가-힣]+',pre)[-6:]+re.findall('[가-힣]+',re.sub('^[가-힣]*','',post))[:6]
 bag=set()
 for token in tokens:
  if len(token)<2 or token in stop:continue
  stem=cut.sub('',token)
  if len(stem)<2:stem=token
  if stem not in stop and stem[:2] not in stop:bag.add(stem[:2])
 return bag
occ=Counter()
examples=defaultdict(lambda:defaultdict(Counter))
totals=Counter()
def add(w,h,f):
 for k in f: examples[w][k][h]+=1
 totals[w,h]+=1
background=read('background')
reserved={key(r[0]) for r in read('check')}
train=read('train')
reserved_train={key(r[0]) for r in train}
assert not reserved_train & reserved
labeled=0
for s,w,h in background:
 assert key(s) not in reserved and key(s) not in reserved_train
 f=features(s,w)
 occ.update(f)
 if h and h in origins[w]:
  labeled+=1
  add(w,h,f)
for s,w,h,source in train:
 add(w,h,features(s,w))
# Common features such as '대한' and '했다' cannot vote. Downweight
# frequently recurring words. A feature voting for competing roots is excluded.
featuresByWord={}
for w,toks in sorted(examples.items()):
 cues={}
 for k,ls in sorted(toks.items()):
  if len(ls)!=1 or occ[k]>.02*len(background):continue
  h,count=next(iter(ls.items()))
  if '·' in h:continue
  idf=math.log((len(background)+1)/(1+occ[k]))
  score=round(min(10,idf)*min(1.6,1+.2*math.log2(count)))
  cues[k]=[h,score]
 if cues:featuresByWord[w]=cues
model=dict(version='2.0-beta.1',background=len(background),anchors=labeled,examples=len(train),stop=sorted(stop),suffix=suffix,extra=extras,unresolved=read("unresolved"),features=featuresByWord)
save('context-v2',model)
print('background',len(background),'explicit',labeled,'dictionary',len(train),'labeled word-origins',len(totals),'cues',sum(map(len,featuresByWord.values())),len(featuresByWord))
print(featuresByWord.get('강도'))
