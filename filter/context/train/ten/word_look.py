# 낱말 하나가 자리마다 어떻게 칠해지는지: python3 word_look.py pb.jsonl 개수 낱말 …
import json,re,sys,random,collections
pf,N=sys.argv[1],int(sys.argv[2]);W=sys.argv[3:]
src='/home/claude/eval/big/docs_fw2.jsonl'
def mp(p):
    d={}
    for t in p.split():
        q,h=t.split(':');d[int(q)]=h
    return d
B={i:p for i,p in map(json.loads,open(pf))};mx=max(B);by=collections.defaultdict(list)
for k,l in enumerate(open(src)):
    if k>mx:break
    if k not in B:continue
    x=json.loads(l)['x'].encode('utf-16-le')[:5000].decode('utf-16-le','ignore')
    if any(ord(c)>0xffff for c in x) or not any(w in x for w in W):continue
    P=mp(B[k])
    for w in W:
        for m in re.finditer(w,x):
            s=m.start();by[w,''.join(P.get(s+i,'·') for i in range(len(w)))].append(re.sub(r'\s+',' ',x[max(0,s-22):s]+'⟦'+w+'⟧'+x[m.end():m.end()+16]))
random.seed(1)
for (w,h),v in sorted(by.items(),key=lambda t:(t[0][0],-len(t[1]))):print(f"■{w} {h} {len(v)}: "+' | '.join(random.sample(v,min(N,len(v)))))
