# 학습에 쓸 글을 한 줄에 하나씩 내보낸다. (배포하지 않는 중간 자료)
import json,re,random,collections,zlib
import pyarrow.parquet as pq
from sources import *
terms=json.load(open('terms252.json'))
multi={w for w,s in terms.items() if len(s)>1}
rnd=random.Random(5)
need=collections.defaultdict(list)
pairs=json.load(open('pairs.json'))
for l in open('wiki_pairs.tsv'):
    id_,at,w,h,edge=l.rstrip('\n').split('\t')
    if edge!='1':continue
    if w in multi or len(w)==1:need[id_].append((int(at),w,h))
    elif w in terms and h!=terms[w][0][0]:need[id_].append((int(at),w,h))
print('주석 글',len(need),sum(map(len,need.values())))
n=c=lab=0
with open('docs_wiki.jsonl','w') as o:
    for i in (0,1,2):
        p=pq.ParquetFile(X+f'wiki{i}.parquet')
        for b in p.iter_batches(batch_size=2000,columns=['id','title','text']):
            for id_,t,x in zip(b['id'].to_pylist(),b['title'].to_pylist(),b['text'].to_pylist()):
                a=need.get(id_)
                if not a and (len(x)<300 or rnd.random()>.17):continue
                # 너무 긴 글은 주석 둘레만
                if len(x)>12000:
                    if a:
                        a=[v for v in a if v[0]<12000]
                    x=x[:12000]
                n+=1;c+=len(x);lab+=len(a or [])
                o.write(json.dumps({'id':id_,'t':t,'x':x,'a':a or []},ensure_ascii=False)+'\n')
print('위키',n,c,lab)
n=c=0
with open('docs_misc.jsonl','w') as o:
    for src in (user(),klue(),parquet('gsm.parquet',['question','answer']),parquet('orca.parquet',['question','answer'],40_000_000,frac=.8),
        parquet('tb_elementary_mathematics.parquet',['0'],30_000_000,frac=.6),parquet('tb_tiny0.parquet',['text'],20_000_000,frac=.5),
        parquet('tb_high_school_biology.parquet',['0'],15_000_000,frac=.3),parquet('fw_test.parquet',['text'],40_000_000,frac=1)):
        for d,ss in src:
            t='\n'.join(ss)
            if len(t)>12000:t=t[:12000]
            n+=1;c+=len(t);o.write(json.dumps({'id':d,'t':'','x':t,'a':[]},ensure_ascii=False)+'\n')
print('기타',n,c)
