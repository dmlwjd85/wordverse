# 실행에 쓸 낱말 벡터: 64칸 정수로 줄인다
import numpy as np,json
from feat import load_vec
rows=json.load(open('tok_table2.json'));names=json.load(open('stems.json'));ix={n:i for i,n in enumerate(names)}
E,sif=load_vec(64)
z=np.load('w2v.npz');cnt=dict(zip(z['ids'].tolist(),z['cnt'].tolist()))
rows=[(s,st,n) for s,(st,n) in rows]
rows.sort(key=lambda r:-r[2])
keep=rows[:44000]
order=[];pos={}
for s,st,n in keep:
    i=ix[st]
    if st not in pos and cnt.get(i,0)>=30:pos[st]=len(order)+1;order.append(st)
print('겉모습',len(keep),'벡터',len(order))
V=np.array([E[ix[s]] for s in order]);Q=np.clip(np.round(V*200),-127,127).astype('int8')
err=1-(Q/np.linalg.norm(Q,axis=1,keepdims=True)*V).sum(1);print('줄인 오차',err.mean(),err.max())
S=np.clip(np.round(np.sqrt([sif[ix[s]] for s in order])*255),1,255).astype('uint8')
Q.tofile('emb.i8');S.tofile('sif.u8')
json.dump({'surf':[[s,pos.get(st,0),1 if st[0]=='~' else 0] for s,st,n in keep],'stems':['']+order},open('emb.json','w'),ensure_ascii=False)
