import json,re,collections
from kiwipiepy import Kiwi
d=json.load(open('/home/claude/ctx/data.json'))
ST=set(d['strong'].split())-set(d['weak'].split());N=set(d['native'].split());X=set(d['lex'])|set(d['sense'])|set(d['long'].split());T=set(d['tails'])if not isinstance(d['tails'],str) else set(d['tails'].split())
C=collections.Counter();D=collections.defaultdict(set)
runre=re.compile('[가-힣]{4,12}')
for k,l in enumerate(open('/home/claude/eval/big/docs_fw2.jsonl')):
    if k>=150000:break
    for s in runre.findall(json.loads(l)['x'][:3000]):
        for n in range(min(7,len(s)-2),1,-1):
            if s[:n] in ST:
                r=s[n:]
                if r not in T and r not in N and r not in X:C[r]+=1;D[r].add(s[:n])
                break
k=Kiwi();G=collections.defaultdict(list)
for r in D:
    if len(D[r])<4 or len(r)>7:continue
    t=k.tokenize(r)
    if t[0].tag[:2] in('VV','VA') and t[0].len>=1 and not re.match('[가-힣]*하$',t[0].form) :
        G[t[-1].tag].append((len(D[r]),r,sorted(D[r])[:2]))
for tag in G:
    G[tag].sort(reverse=True);print(tag,len(G[tag]),' '.join(f"{r}{m}" for m,r,e in G[tag][:170]));print()
json.dump({t:[r for m,r,e in v] for t,v in G.items()},open('glued.json','w'),ensure_ascii=False)
