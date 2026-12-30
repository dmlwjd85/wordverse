"""구역 그림을 오린다. 바탕이 한 가지 남색이라 가장자리부터 번져 가며 바탕만 지우고, 도트 격자로 줄인다."""
import numpy as np
from PIL import Image,ImageFilter
from scipy import ndimage as nd
def paper(rgb): return np.median(np.concatenate([rgb[:8].reshape(-1,3),rgb[-8:].reshape(-1,3),rgb[:,:8].reshape(-1,3),rgb[:,-8:].reshape(-1,3)]),0)
def alpha(rgb,bg,low=20,hole=13):
    """바탕이면 0. 가장자리와 이어진 바탕과, 바퀴살 사이처럼 갇혀 있지만 바탕색과 똑같은 구멍을 지운다."""
    d=np.linalg.norm(rgb-bg,axis=2); soft=nd.uniform_filter(d,3)
    # 불빛 둘레의 은은한 번짐은 어둡고 매끄럽다. 바탕처럼 번져 가며 함께 걷어 낸다.
    lum=nd.gaussian_filter(rgb.max(2),1.4); edge=np.hypot(nd.sobel(lum,0),nd.sobel(lum,1))/8
    haze=(d<105)&(edge<4.6)&(lum<120)
    lab,n=nd.label((soft<low)|haze); edge=set(np.unique(np.r_[lab[0],lab[-1],lab[:,0],lab[:,-1]]))-{0}
    out=np.isin(lab,list(edge))
    if n:
        idx=np.arange(1,n+1); area=nd.sum(np.ones_like(d),lab,idx); mean=nd.mean(d,lab,idx)
        out|=np.isin(lab,[i for i,a,m in zip(idx,area,mean) if a>90 and m<hole])
    return np.where(out,0,1.)
def shrink(rgb,a,long,colors,tidy=True):
    ys,xs=np.where(a>.5); x0,x1,y0,y1=xs.min(),xs.max()+1,ys.min(),ys.max()+1
    k=long/max(x1-x0,y1-y0); w,h=max(1,round((x1-x0)*k)),max(1,round((y1-y0)*k)); box=(x0,y0,x1,y1)
    A=np.asarray(Image.fromarray((a*255).astype(np.uint8)).crop(box).resize((w,h),Image.BOX),np.float32)/255
    C=np.asarray(Image.fromarray(np.clip(rgb*a[...,None],0,255).astype(np.uint8)).crop(box).resize((w,h),Image.BOX),np.float32)/np.maximum(A,.05)[...,None]
    c=Image.fromarray(np.clip(C,0,255).astype(np.uint8)).filter(ImageFilter.UnsharpMask(1.1,95,2))
    solid=A>.5; q=c.quantize(colors,method=Image.Quantize.MEDIANCUT,kmeans=3,dither=Image.Dither.NONE).convert('RGB')
    if tidy:
        # 떨어져 나온 먼지는 지우고 물방울이나 불꽃처럼 뜻이 있는 조각은 남긴다.
        lab,n=nd.label(solid,np.ones((3,3))); area=nd.sum(solid,lab,np.arange(1,n+1)) if n else []
        for i,v in enumerate(area,1):
            if v<4: solid[lab==i]=False
    out=np.dstack([np.asarray(q),(solid*255).astype(np.uint8)]); out[~solid]=0
    return Image.fromarray(out,'RGBA')
def load(f): return np.asarray(Image.open(f).convert('RGB'),np.float32)
def quarter(f):
    """넷이 함께 그려진 그림에서 서로 붙은 덩어리끼리 모아 네 장으로 나눈다."""
    rgb=load(f); bg=paper(rgb); a=alpha(rgb,bg); H,W=a.shape
    near=nd.binary_dilation(a>.5,iterations=5); lab,n=nd.label(near,np.ones((3,3)))
    where=nd.center_of_mass(near,lab,np.arange(1,n+1)); area=nd.sum(near,lab,np.arange(1,n+1))
    parts=[np.zeros_like(a) for _ in range(4)]
    for i,((y,x),v) in enumerate(zip(where,area),1):
        if v<150: continue
        parts[(y>H/2)*2+(x>W/2)][lab==i]=1
    return rgb,[a*p for p in parts]
def pair(f):
    """왼쪽 앞모습과 오른쪽 뒷모습으로 나눈다."""
    rgb=load(f); bg=paper(rgb); a=alpha(rgb,bg); W=a.shape[1]
    near=nd.binary_dilation(a>.5,iterations=4); lab,n=nd.label(near,np.ones((3,3))); idx=np.arange(1,n+1); where=nd.center_of_mass(near,lab,idx); area=nd.sum(near,lab,idx)
    parts=[np.zeros_like(a),np.zeros_like(a)]
    for i,((y,x),v) in enumerate(zip(where,area),1):
        if v>120: parts[int(x>W/2)][lab==i]=1
    return rgb,[a*p for p in parts]
def one(f,long,colors,low=20): rgb=load(f); return shrink(rgb,alpha(rgb,paper(rgb),low),long,colors)
def cart(f,long,colors):
    """콩별이 둘레의 빛은 걷어 내고, 바탕만큼 어두운 바퀴는 지킨다."""
    rgb=load(f); bg=paper(rgb); up=alpha(rgb,bg,105); down=alpha(rgb,bg,11); ys=np.where(down.any(1))[0]; cut=int(ys.min()+(ys.max()-ys.min())*.66)
    a=np.where(np.arange(len(rgb))[:,None]<cut,up,down); shade=np.linalg.norm(rgb,axis=2)<14; a[shade&(np.arange(len(rgb))[:,None]>ys.max()-14)]=0
    return shrink(rgb,a,long,colors)
def wide(f,w=512,h=160,colors=40):
    im=Image.open(f).convert('RGB').resize((w,h),Image.BOX); rgb=np.asarray(im,np.float32); bg=np.median(rgb[:6].reshape(-1,3),0)
    lab,n=nd.label(np.linalg.norm(rgb-bg,axis=2)<30); top=set(np.unique(lab[0]))-{0}; out=np.isin(lab,list(top))
    # 땅 위의 별이나 새처럼 혼자 떠 있는 조각은 지운다.
    solid=~out; l2,m=nd.label(solid); area=nd.sum(solid,l2,np.arange(1,m+1)); solid=l2==(1+int(np.argmax(area)))
    q=np.asarray(im.filter(ImageFilter.UnsharpMask(1,70,2)).quantize(colors,dither=0).convert('RGB'))
    a=np.dstack([q,(solid*255).astype(np.uint8)]); a[~solid]=0
    ys=np.where(solid.any(1))[0]; return Image.fromarray(a,'RGBA').crop((0,int(ys.min()),w,h)),[int(v) for v in np.median(q[-10:].reshape(-1,3),0)]
def floor(f,w=256,h=128,colors=28): return Image.open(f).convert('RGB').resize((w,h),Image.BOX).filter(ImageFilter.UnsharpMask(1,60,2)).quantize(colors,dither=0).convert('RGBA')
