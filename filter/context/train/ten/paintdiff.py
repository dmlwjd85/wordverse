import json,sys,re,collections
a,b,out=sys.argv[1:4];src=sys.argv[4] if len(sys.argv)>4 else '/home/claude/eval/big/docs_fw2.jsonl'
A={i:p for i,p in map(json.loads,open(a))};B={i:p for i,p in map(json.loads,open(b))}
nv=str.maketrans('畵祕鄰','畫秘隣');D=collections.Counter();ex={};ca=cb=runs=0
def mp(p):
    d={}
    for t in p.split():
        q,h=t.split(':');d[int(q)]=h.translate(nv)
    return d
mx=max(A)
for k,l in enumerate(open(src)):
    if k>mx:break
    if k not in A or k not in B:continue
    x=json.loads(l)['x'].encode('utf-16-le')[:5000].decode('utf-16-le','ignore');P,Q=mp(A[k]),mp(B[k]);ca+=len(P);cb+=len(Q)
    for m in re.finditer('[가-힣]+',x):
        runs+=1;s=m.start();u=''.join(P.get(s+i,'·') for i in range(len(m.group())));v=''.join(Q.get(s+i,'·') for i in range(len(m.group())))
        if u!=v:
            key=(m.group(),u,v);D[key]+=1;ex.setdefault(key,re.sub(r'\s+',' ',x[max(0,s-16):m.end()+14]))
print('말마디',runs,'칠한 글자',ca,'→',cb,'달라진 말마디',sum(D.values()),'가지',len(D))
with open(out,'w') as f:
    for (w,u,v),n in D.most_common():f.write(f'{n}\t{w}\t{u}\t{v}\t{ex[(w,u,v)]}\n')
