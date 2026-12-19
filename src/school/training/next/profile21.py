"""Build context features with separated training partitions and compact int8 prototypes."""
from vectors21 import *
import numpy as np, math,base64
from gensim.models import KeyedVectors
from functools import lru_cache
emb=KeyedVectors.load('embedding',mmap='r')
keep=24576
vocab=emb.index_to_key[:keep]
idx={w:i for i,w in enumerate(vocab)}
cnt=np.array([emb.get_vecattr(w,'count') for w in vocab])
weight=np.clip(np.log(1e5/(cnt+1)),1,8)**0.6
mat=emb.vectors[:keep].copy()
mat-=mat.mean(axis=0)
mat/=np.maximum(np.linalg.norm(mat,axis=1,keepdims=True),1e-5)
def pack(m):
 return base64.b64encode(np.clip(np.rint(m*192),-127,127).astype('int8').tobytes()).decode()
def context(x,w):
 return [idx[t] for t in tokens(x) if t!=w[:2] and t in idx]
def vec(d):
 if not d:return np.zeros(96)
 ids=list(d)
 weights=np.sqrt([d[k] for k in ids])*weight[ids]
 r=weights @ mat[ids]
 return r/max(1e-7,np.linalg.norm(r))
freq=Counter()
for line in Path('freq.tsv').read_text().splitlines()[1:]:
 f=line.split('\t')
 if f[-1].strip()!='명':continue
 w=re.sub('[0-9]+$','',f[2])
 for h in f[3:-1]:
  root=norm(h.strip())
  if root in amb.get(w,[]):freq[w,root]+=int(f[1])
gloss=defaultdict(Counter)
for w,h,x,t in read('gloss21.json'):
 keys=set(context(x,w))
 if keys:gloss[w,h].update({k:3 if t=='definition' else .32 for k in keys})
for w in amb:
 for h,topics,g in terms[w][1]:
  gloss[w,h].update({k:5 for k in context(' '.join(topics)+' '+g,w)})
@lru_cache(maxsize=None)
def gv(w,h):return vec(gloss[w,h])
rows=read('training21.json')
def split(s):return int.from_bytes(digest(key(s))[:4],'big')%5
def build(name,fold):
 docs=defaultdict(Counter);counts=Counter();ng=Counter();queries=[]
 for s,w,h,t in rows:
  # Two folds also hold back all direct examples for selected senses to simulate new meanings.
  cold=fold>=5 and t in ('v2','direct') and split(w+h)%2==fold-5
  normal=0<=fold<5 and t!='wiki' and split(s)==fold
  if normal or cold:
   if t in ['v2','direct'] and s.count(w)==1 and len(s.split())>=3:queries.append([s,w,h])
   continue
  if w not in s:continue
  b,_,a=s.partition(w)
  pairs=set(context(b[-34:]+' '+re.sub('^[가-힣]*','',a[:34]),w))
  k=w,h
  a={'direct':3,'v2':3,'derived':1,'wiki':1}[t]
  counts[k]+=a
  docs[k].update({i:a for i in pairs})
  if t not in ['wiki','derived']:ng[k]+=1
 meta={};centers=[]
 for w,variants in amb.items():
  groups={}
  for h in variants:
   k=w,h
   d=docs[k];g=gloss[k]
   i=len(centers);centers.extend([vec(d),gv(w,h)])
   top=sorted(d.keys()|g.keys(),key=lambda j:(-weight[j]*math.log1p(d[j]+g[j]),j))[:120]
   # 4 bits each for dictionary and example support. No sentence lookup.
   cues=[j*256+min(15,round(3*math.log1p(d[j])))*16+min(15,math.ceil(2*math.log1p(g[j]))) for j in top]
   groups[h]=[i,freq[k],counts[k],ng[k],cues]
  meta[w]=groups
 stats=read('counts.json')
 model=dict(vocab=vocab,vectors=pack(mat),idf=np.rint(weight*10).astype(int).tolist(),profiles=meta,centers=pack(np.array(centers)),stats=stats,trees=[],bias=0)
 dump(name+'.json',model)
 if fold>=0:dump('query'+str(fold)+'.json',queries)
 print(name,len(queries),len(centers),len(vocab),flush=True)
for f in range(7):build('rank'+str(f),f)
build('rank',-1)
