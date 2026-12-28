exec(open('cv.py').read().split("def run(")[0])
def eng(w):
    rs=clean(w,by[w]);return rs
# 지금 엔진의 정확도: 같은 문장
ok=n=nohit=0;bk=collections.defaultdict(lambda:[0,0]);per=[]
srcs=collections.defaultdict(lambda:[0,0])
for w in sel:
    if len(w)<2 or w.endswith('~'):continue
    rs=clean(w,by[w]);c=collections.Counter(r[0] for r in rs)
    a=b=0
    for r in rs:
        if c[r[0]]<3:continue
        o,_,basis=r[6].partition('|')
        if r[6]=='-':o=''   # 칠하지 않음 = 순우리말로 본 것과 같다
        good=o==r[0]
        ok+=good;n+=1;a+=good;b+=1
        bk[basis if r[6]!='-' else '(칠하지 않음)'][0]+=good;bk[basis if r[6]!='-' else '(칠하지 않음)'][1]+=1
        srcs[r[1]][0]+=good;srcs[r[1]][1]+=1
    per.append((a/b,b,w))
print('지금 엔진 정확도',ok/n,n,{k:(round(v[0]/v[1],3),v[1]) for k,v in srcs.items()})
for k,v in sorted(bk.items(),key=lambda x:-x[1][1])[:40]:print(k,round(v[0]/v[1],3),v[1])
