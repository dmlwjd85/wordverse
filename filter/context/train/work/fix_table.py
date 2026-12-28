import pickle,json,collections
rows=pickle.load(open('eoj_rows.pkl','rb'))
tab=json.load(open('tok_table.json'));T={s for s,_ in tab}
tails={t for t,n in json.load(open('tails.json'))[:2500]}
al=collections.Counter();tot=collections.Counter()
for core,ms,n in rows:
    for k in range(min(len(core),6),0,-1):
        s=core[:k]
        if s in T:
            # 이 겉모습으로 끊는 것이 맞는지: 첫 낱말이 여기서 끝나거나(활용은 같은 글자에서 겹침) 
            f=ms[0]
            tot[s]+=n
            if f[0]==0 and (f[1]==k or (f[2] in('VV','VA') and f[1]<=k<=f[1]+1)):al[s]+=n
            break
drop=[(s,tot[s],al[s]/tot[s]) for s in tot if len(s)>1 and tot[s]>=6 and al[s]/tot[s]<.4]
drop.sort(key=lambda x:-x[1])
print(len(T),'뺄 것',len(drop),drop[:80])
D={d[0] for d in drop}
json.dump([r for r in tab if r[0] not in D],open('tok_table2.json','w'),ensure_ascii=False)
