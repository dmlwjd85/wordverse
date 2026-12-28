# 예문 자료를 한 문장씩 내는 도구. 모두 원문은 배포하지 않고 통계 계산에만 쓴다.
import json,re,random
import pyarrow.parquet as pq
X='/home/claude/eval/ext/'
split=re.compile(r'(?<=[다요까죠오네임음함됨]\.)\s+|(?<=[.!?…])\s+(?=[가-힣"\'“‘(0-9A-Z])|\n+')
def sents(t):
    for s in split.split(t):
        s=s.strip()
        if 4<=len(s)<=400 and re.search('[가-힣]',s):yield s
def user():
    for s in json.load(open('/home/claude/eval/corpus.json')):yield 'user:'+s[0],[s[1]]
def krdict():
    for l in open('/home/claude/eval/work/kr.jsonl'):
        e=json.loads(l);out=[]
        for s in e['s']:
            for t,x in s['ex']:
                if x:out.extend(x.split(' / ') if t=='대화' else [x])
        if out:yield 'kr:'+str(e['w']),out
def parquet(f,cols,limit=None,seed=1,frac=1.0):
    rnd=random.Random(seed);n=0
    p=pq.ParquetFile(X+f)
    for b in p.iter_batches(batch_size=2000,columns=cols):
        for row in zip(*[b[c].to_pylist() for c in cols]):
            if frac<1 and rnd.random()>frac:continue
            t='\n'.join(x for x in row if x)
            n+=len(t)
            yield f[:4],list(sents(re.sub(r'\*\*|<<[^>]*>>|#+ |\\[a-z]+','',t)))
            if limit and n>limit:return
def klue():
    d=json.load(open(X+'klue-mrc-v1.1_train.json'));seen=set()
    for a in d['data']:
        for p in a['paragraphs']:
            c=p['context']
            if c[:80] in seen:continue
            seen.add(c[:80]);yield 'klue:'+a.get('title',''),list(sents(c))
def wiki(frac=1.0,limit=None,seed=3):
    rnd=random.Random(seed);n=0
    for i in (0,1,2):
        p=pq.ParquetFile(X+f'wiki{i}.parquet')
        for b in p.iter_batches(batch_size=2000,columns=['title','text']):
            for t,x in zip(b['title'].to_pylist(),b['text'].to_pylist()):
                if frac<1 and rnd.random()>frac:continue
                if len(x)<200:continue
                n+=len(x);yield 'w:'+t,list(sents(x))
                if limit and n>limit:return
