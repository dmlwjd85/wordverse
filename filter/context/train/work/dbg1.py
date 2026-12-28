from pred import *
rows,X,ix=load('st1');ur,UX,uix=load('usr');lr,LX,lix=load('lab')
for k in sys.argv[1:]:
    cl,m=M1[k];ii=np.array(ix[k]);y=np.array(['X' if rows[i][1].startswith('X') else 'O' for i in ii]);print('==',k,cl,collections.Counter(y),collections.Counter(rows[i][1] for i in ii).most_common(5))
    if m is None:continue
    d=m.decision_function(X[ii].astype('float32')/42);print('X',np.round(np.percentile(d[y=='X'],[0,10,50,90,100]),1) if (y=='X').any() else '', 'O',np.round(np.percentile(d[y=='O'],[0,10,50,90,100]),1) if (y=='O').any() else '')
    pos=[i for i in lix.get(k,[]) if lr[i][1]!='' and lr[i][2]!='g'][:300];d=m.decision_function(LX[np.array(pos)].astype('float32')/42);print('사전 예문',np.round(np.percentile(d,[0,10,50,90,100]),1))
    for i in uix.get(k,[])[:8]:
        A=UX[i:i+1].astype('float32')/42;c=m.coef_[0]
        print('  ',ur[i][5][22:78],round(float(m.decision_function(A)[0]),2),{n:round(float(c[a:b]@A[0,a:b]),2) for n,a,b in (('SD',0,64),('L',64,128),('R',128,192),('T',192,250),('C',250,374))},round(float(m.intercept_[0]),2))
