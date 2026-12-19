"""Compact non-neural runtime. Train distributional similarity on unlabelled sentences and definitions only on the build machine."""
from corpus21 import *
m=read(base/'context-v2.json')
stop=set(m['stop'])|set('또는 이를 대한 하나 여러 있는 것을 매우 등이 다른 어떤 하는 사람이 따위 가리 말하 위한 사람 뜻으 위해 되는 된다 정도 이나 되다 이르 있다 있으 일컫 것이 속하 도구 경우 하나로 무슨 쓰이 같다 때문 라고 되었다 또는 옛날 예전 주로 상대 특히 이곳 으로 에서 사용 하는데 가지 관계 많이 그러 한다 함께 자기 이다 나타 의하여 대하여 대하 의하 가지 보다 말이 것을 있는 않는 한다 있고 다른'.split())
tokpat=re.compile('[가-힣]{2,}')
def tokens(x):
 return [a[:2] for a in tokpat.findall(x) if a[:2] not in stop]
if __name__=='__main__':
 from gensim.models import Word2Vec
 held={key(s) for s,*_ in read(base/'check.json')+read('fresh21.json')}
 ban=block(held);counts=Counter()
 with open('text21.txt','w') as out:
  def write(src,s):
   k=key(s)
   if k in held or any(g in ban for g in grams(k)):return
   row=tokens(s)
   if len(row)>=2:
    counts[src]+=1
    print(' '.join(row),file=out)
  for line in open('examples.txt'):
   src,s=line.split('\t',1);write(src,s)
  for s,_,_ in read(base/'background.json'):write('wiki',s)
 print('background tokens',counts,flush=True)
 dump('counts.json',counts)
 model=Word2Vec(corpus_file=str(Path('text21.txt').resolve()),vector_size=96,window=6,min_count=6,workers=3,seed=891,epochs=6,sg=0,negative=7)
 model.wv.save('embedding')
 print('vocabulary',len(model.wv),flush=True)
