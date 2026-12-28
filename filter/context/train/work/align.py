import pickle,json,collections
rows=pickle.load(open('eoj_rows.pkl','rb'))
NB={'NNG','NNP','NNB','NR','XR','MAG','MAJ','NP','XSN','MM','XPN'}
# 말마디 → {길이:[맞음,전체]}
out=collections.defaultdict(lambda:collections.defaultdict(lambda:[0,0]))
for core,ms,n in rows:
    ends={}
    for k in range(1,min(len(core),8)+1):
        inner=[m for m in ms if m[0]<k]
        good=bool(inner) and all(m[2] in NB for m in inner) and max(m[1] for m in inner)==k
        c=out[core][k];c[1]+=n
        if good:c[0]+=n
with open('align.jsonl','w') as f:
    for core,d in out.items():
        f.write(core+'\t'+str(d[1][1])+'\t'+' '.join(f'{k}:{v[0]}' for k,v in d.items() if v[0])+'\n')
print(len(out))
