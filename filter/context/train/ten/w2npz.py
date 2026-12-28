import numpy as np
f=open('/home/claude/eval/big/w2v_big.bin','rb');V,D=np.fromfile(f,np.int32,2);ids=np.fromfile(f,np.int32,V);cnt=np.fromfile(f,np.int64,V);A=np.fromfile(f,np.float32,V*D).reshape(V,D)
import json;names=json.load(open('/home/claude/eval/work/stems.json'));ix={n:i for i,n in enumerate(names)}
o=np.argsort(-cnt);ids=ids[o];cnt=cnt[o];A=A[o];print(V,D,cnt.sum()/1e6,np.isnan(A).any())
N=A/np.linalg.norm(A,axis=1,keepdims=True);pos={int(v):k for k,v in enumerate(ids)}
for w in ('수도','원주','식물','전기','세포','조선','이순신','분수','민주주의','용액','~곱하','수면'):
    if ix.get(w) in pos:
        s=N@N[pos[ix[w]]];print(w,[names[ids[j]] for j in np.argsort(-s)[1:11]])
np.savez('w2v_big.npz',ids=ids,cnt=cnt,vec=A)
