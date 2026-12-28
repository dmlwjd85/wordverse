import json,collections
D=[json.loads(l) for l in open('/tmp/sample_docs.jsonl')];a=json.load(open('/tmp/hits_old.json'));b=json.load(open('/tmp/hits_new.json'))
add=collections.defaultdict(list);rem=collections.defaultdict(list);chg=collections.defaultdict(list)
cx=lambda d,k,w:d[max(0,k-10):k]+'['+w+']'+d[k+len(w):k+len(w)+9]
for d,x,y in zip(D,a,b):
    X={v[0]:(v[1],v[2]) for v in x};Y={v[0]:(v[1],v[2]) for v in y}
    for k in Y:
        if k not in X:add[Y[k]].append(cx(d,k,Y[k][0]))
        elif X[k]!=Y[k]:chg[X[k]+Y[k]].append(cx(d,k,Y[k][0]))
    for k in X:
        if k not in Y:rem[X[k]].append(cx(d,k,X[k][0]))
def show(t,m,n,k0=0):
    print('==',t,sum(map(len,m.values())),len(m))
    for k,v in sorted(m.items(),key=lambda v:-len(v[1]))[k0:n]:print('  ',''.join(k),len(v),' / '.join(s.replace('\n','⏎') for s in v[:3]))
import sys
show('새로 칠함',add,int(sys.argv[1]));show('안 칠하게 됨',rem,int(sys.argv[2]));show('바뀜',chg,int(sys.argv[3]))
