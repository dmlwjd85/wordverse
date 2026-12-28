from pred import *
lr,LX,lix=load('lab');ur,UX,uix=load('usr');vr,VX,vix=load('unl')
for k in sys.argv[1:]:
    cl,m,prior,sc=M2.get(k,(None,None,None,1.))
    c=collections.Counter((lr[i][1],lr[i][2]) for i in lix.get(k,[]))
    print('==',k,dict(c),'| 뜻',cl,'사전확률',None if prior is None else dict(zip(cl,np.round(prior,3))),'| 목록',{h:(v[2],v[3]) for h,v in (inv.get(k) or {}).items()})
    if m is None:continue
    for i in uix.get(k,[])[:5]:
        A=UX[i:i+1].astype('float32')/42
        L=logits(m,A)[0]*sc;W=sc*(m.coef_ if len(cl)>2 else np.vstack([-m.coef_[0]/2,m.coef_[0]/2]))
        parts={n:np.round((W[:,a:b]@A[0,a:b]),2).tolist() for n,a,b in (('SD',0,64),('L',64,128),('R',128,192),('T',192,240),('C',240,374))}
        print('  ',ur[i][5][25:75],'|',dict(zip(cl,np.round(L,2).tolist())),parts)
