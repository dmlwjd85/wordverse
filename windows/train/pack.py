import numpy as np,sys
b=sys.argv[1];w=np.fromfile(f'w{b}.f32',np.float32);s=float(sys.argv[2]) if len(sys.argv)>2 else 32
q=np.clip(np.round(w*s),-127,127).astype(np.int8);print(b,'넘침',(np.abs(w*s)>127).mean(),'0 아닌 무게',(q!=0).mean(),'최대',np.abs(w).max(),'첫 값',w[0])
import gzip;q.tofile(f'wrap{b}.bin');print(len(gzip.compress(q.tobytes(),6))/1e6,'MB 압축')
