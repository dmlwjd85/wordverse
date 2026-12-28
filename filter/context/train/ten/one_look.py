# 한 글자 말을 (글자, 칠한 한자)마다 몇 개씩 뽑아 눈으로 본다: python3 one_look.py 칠한파일 개수 씨앗 [글자들]
import json,re,collections,random,sys
pf,N,seed=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]);only=set(sys.argv[4]) if len(sys.argv)>4 else None
src='/home/claude/eval/big/docs_fw2.jsonl'
def mp(p):
    d={}
    for t in p.split():
        q,h=t.split(':');d[int(q)]=h
    return d
B={i:p for i,p in map(json.loads,open(pf))}
d=json.load(open('../w10/data.json'));ONE=d['one'];T=set(d['tails'].split())|{''}
by=collections.defaultdict(list);mx=max(B)
for k,l in enumerate(open(src)):
    if k>mx:break
    if k not in B:continue
    x=json.loads(l)['x'].encode('utf-16-le')[:5000].decode('utf-16-le','ignore')
    if any(ord(c)>0xffff for c in x):continue
    P=mp(B[k])
    for m in re.finditer('[가-힣]+',x):
        r=m.group();s=m.start()
        if only and r[0] not in only:continue
        if r[0] in ONE and r[1:] in T and (len(r)==1 or ('|'+r[1:]+'|') in ONE[r[0]][0]):
            if any(P.get(s+i) for i in range(1,len(r))):continue
            by[r[0],P.get(s,'·')].append(re.sub(r'\s+',' ',x[max(0,s-15):s]+'⟦'+r+'⟧'+x[m.end():m.end()+13]))
random.seed(seed)
tot=collections.Counter()
for (c,h),v in by.items():tot[c]+=len(v)
for (c,h),v in sorted(by.items(),key=lambda t:(-tot[t[0][0]],t[0][0],-len(t[1]))):
    if len(v)<3 and not only:continue
    if h=='·' and not only and len(by)>0 and len(v)>400:pass
    print(f"■{c} {h} {len(v)}: "+' | '.join(random.sample(v,min(N,len(v)))))
