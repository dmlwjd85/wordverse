"""Sample real ambiguous contexts for background frequency and word specificity."""
import pyarrow.parquet as pq
from sources import *
from random import Random
rng=Random(21403)
terms=read('origins')
amb={w for w in terms if len(terms[w])>1}
for w,vs in read('extras').items(): terms[w]+=list(vs)
taken={key(row[0]) for row in read('kr')+read('std')}
pool=defaultdict(list)
seen=set()
freq=Counter()
explicit=Counter()
suffix=set('은 는 이 가 뿐 의 을 를 에 와 과 도 만 로 씩 께 엔 란 랑 나 며 으로 에서 에게 부터 까지 보다 처럼 마다 하고 한테 으로서 으로써 이나 에는 에도 에서는 에서도 로서 들 들의 들을 들이 들은 들과 이다 이었다 였다 이고 인'.split())|{''}
wordpat=re.compile('[가-힣]{2,}')
split=re.compile(r'(?<=[다요죠됨음임][.!?])\s+|\n+')
anchor=re.compile(r'\s*[(（]([㐀-鿿]+)(?:[,，)）])')
def sample(text):
 for s in split.split(text):
  if not 18<=len(s)<=210 or not s.endswith(('.','?','!')):continue
  toks=wordpat.findall(s)
  if len(toks)<4:continue
  for i,tok in enumerate(toks):
   w=tok[:2]
   if w not in amb or tok[2:] not in suffix:
    w=tok[:3]
    if w not in amb or tok[3:] not in suffix:continue
   if s.count(w)!=1:continue
   at=s.index(w)
   if at and '가'<=s[at-1]<='힣':continue
   if s.count('(')!=s.count(')'):continue
   a=anchor.match(s,at+len(w));h=None
   if a and norm(a[1]) in terms[w]:h=norm(a[1])
   digest=hashlib.blake2b(key(s).encode(),digest_size=12).digest()
   if digest in seen or key(s) in taken:break
   seen.add(digest)
   freq[w]+=1
   if h:explicit[w]+=1
   # Keep all explicitly annotated examples. Cap each spelling in the background pool.
   bucket=pool[w,bool(h)]
   if h or len(bucket)<2100:bucket.append((s,w,h))
   else:
    j=rng.randrange(freq[w]-explicit[w])
    if j<2100:bucket[j]=(s,w,h)
   break
for n in range(2):
 for batch in pq.ParquetFile(f'wiki{n}.parquet').iter_batches(columns=['text'],batch_size=2000):
  for text in batch.column(0).to_pylist():sample(text)
 print(n,len(seen),sum(map(len,pool.values())),sum(explicit.values()),flush=True)
allrows=[r for bag in pool.values() for r in bag]
rng.shuffle(allrows)
allrows.sort(key=lambda r:(not r[2],freq[r[1]]>=350))
save('background',allrows[:350000])
