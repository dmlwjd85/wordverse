# 새로 채운 낱말이 넓은 웹글에서 어떻게 칠해지는지 (낱말마다 한두 군데)
import json,re,collections,random,sys
pb,seen=sys.argv[1],set(sys.argv[2].split()) if len(sys.argv)>2 else set()
d=json.load(open('/home/claude/ctx/data.json'));C=set(json.load(open('/home/claude/eval/w10/cover_lex.json')));RT=json.load(open('/home/claude/eval/w10/rt.json'))
def mp(p):
    d={}
    for t in p.split():
        q,h=t.split(':');d[int(q)]=h
    return d
B={i:p for i,p in map(json.loads,open(pb))};mx=max(B);by=collections.defaultdict(list)
for k,l in enumerate(open('/home/claude/eval/big/docs_fw2.jsonl')):
    if k>mx:break
    if k not in B:continue
    x=json.loads(l)['x'].encode('utf-16-le')[:5000].decode('utf-16-le','ignore')
    if any(ord(c)>0xffff for c in x):continue
    P=mp(B[k])
    for m in re.finditer('[가-힣]+',x):
        r=m.group();s=m.start()
        for n in (4,3,2):
            w=r[:n]
            if len(w)==n and w in C and all(P.get(s+i) for i in range(n)):
                by[w,''.join(P[s+i] for i in range(n))].append(re.sub(r'\s+',' ',x[max(0,s-10):s]+'⟦'+r+'⟧'+x[m.end():m.end()+8]));break
random.seed(5)
print(len(by),sum(map(len,by.values())))
def ratio(w):
    a,n=RT.get(w) or (0,0);return a/n if n else 1
for (w,h),v in sorted(by.items(),key=lambda t:ratio(t[0][0])):
    if ratio(w)>.8 or w in seen:continue
    print(f"{w}{h} {len(v)}: "+' | '.join(random.sample(v,min(2,len(v)))))
