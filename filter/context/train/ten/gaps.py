# 앞이 분명한 한자어인데 하나도 칠하지 않은 말마디
import json,re,collections,sys
d=json.load(open('/home/claude/ctx/data.json'))
ST=set(d['strong'].split())-set(d['weak'].split());T=set(d['tails']) if not isinstance(d['tails'],str) else set(d['tails'].split());B=d['blockT']
def mp(p):
    o={}
    for t in p.split():
        q,h=t.split(':');o[int(q)]=h
    return o
P={i:p for i,p in map(json.loads,open(sys.argv[1]))};mx=max(P);C=collections.Counter();ex={};full=collections.Counter()
for k,l in enumerate(open('/home/claude/eval/big/docs_fw2.jsonl')):
    if k>mx:break
    if k not in P:continue
    x=json.loads(l)['x'].encode('utf-16-le')[:5000].decode('utf-16-le','ignore')
    if any(ord(c)>0xffff for c in x):continue
    M=mp(P[k])
    for m in re.finditer('[가-힣]{2,14}',x):
        r=m.group();s=m.start()
        if any(M.get(s+i) for i in range(len(r))):continue
        for n in range(min(8,len(r)),1,-1):
            if r[:n] in ST:
                rest=r[n:];key=r[:n]+'|'+(rest if rest not in T else '~')
                C[key]+=1;ex.setdefault(key,re.sub(r'\s+',' ',x[max(0,s-9):s]+'⟦'+r+'⟧'+x[m.end():m.end()+8]))
                break
one=collections.defaultdict(collections.Counter)
for key,c in C.items():
    w,r=key.split('|')
    if r!='~':one[r][w]+=c
print('말마디',sum(C.values()),'꼬리만 붙은 것',sum(c for k,c in C.items() if k.endswith('~')))
print('꼬리만:',' · '.join(f"{k[:-2]}{c} {ex[k]}" for k,c in C.most_common(3000) if k.endswith('~'))[:3800])
print()
R=sorted(one.items(),key=lambda t:-sum(t[1].values()))
print('뒤에 붙은 것:',' | '.join(f"{r} {sum(v.values())}:{','.join(w for w,_ in v.most_common(4))}" for r,v in R[:330]))
