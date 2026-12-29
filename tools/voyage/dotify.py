"""큰 그림을 진짜 도트 격자로 옮긴다: 배경 오리기 → 줄이기 → 색 수 줄이기 → 가장자리 다듬기."""
import sys,numpy as np
from PIL import Image,ImageFilter
from rembg import remove,new_session
S=None
def mask(im):
    global S
    S=S or new_session('isnet-general-use')
    m=np.asarray(remove(im.resize((im.width*2,im.height*2),Image.LANCZOS),session=S,only_mask=True),np.float32)/255
    return np.asarray(Image.fromarray((m*255).astype(np.uint8)).resize(im.size,Image.BOX),np.float32)/255
def dotify(src,long,colors=40,flip=False,key=95):
    im=Image.open(src).convert('RGB'); m=mask(im); rgb=np.asarray(im,np.float32)
    # 어두운 바탕과 확실히 다른 밝은 점(등불, 불꽃, 물방울)은 가위질에 잘리지 않게 지킨다.
    if key:
        bg=np.median(np.concatenate([rgb[:12].reshape(-1,3),rgb[-12:].reshape(-1,3)]),0)
        d=np.linalg.norm(rgb-bg,axis=2); near=np.asarray(Image.fromarray(((m>.3)*255).astype(np.uint8)).filter(ImageFilter.MaxFilter(41)))>0
        m=np.maximum(m,np.clip((d-key)/(key*.5),0,1)*near)
    ys,xs=np.where(m>.5); x0,x1,y0,y1=xs.min(),xs.max()+1,ys.min(),ys.max()+1
    k=long/max(x1-x0,y1-y0); w,h=max(1,round((x1-x0)*k)),max(1,round((y1-y0)*k))
    # 알파를 곱해 줄이면 바탕색이 가장자리에 묻지 않는다.
    a=Image.fromarray((m*255).astype(np.uint8)).crop((x0,y0,x1,y1)); pm=Image.fromarray(np.clip(rgb*m[...,None],0,255).astype(np.uint8)).crop((x0,y0,x1,y1))
    A=np.asarray(a.resize((w,h),Image.BOX),np.float32)/255; C=np.asarray(pm.resize((w,h),Image.BOX),np.float32)/np.maximum(A,.05)[...,None]
    # 줄이면서 흐려진 윤곽을 되살린다.
    c=Image.fromarray(np.clip(C,0,255).astype(np.uint8)).filter(ImageFilter.UnsharpMask(1.1,95,2))
    solid=A>.5
    q=c.quantize(colors,method=Image.Quantize.MEDIANCUT,kmeans=3,dither=Image.Dither.NONE).convert('RGB')
    out=np.dstack([np.asarray(q),(solid*255).astype(np.uint8)])
    # 혼자 떨어진 점은 지운다.
    s=np.pad(solid,1); n=sum(np.roll(np.roll(s,i,0),j,1) for i in(-1,0,1) for j in(-1,0,1))[1:-1,1:-1]-solid
    out[solid&(n<=1),3]=0
    out[out[...,3]==0]=0
    o=Image.fromarray(out,'RGBA')
    return o.transpose(Image.FLIP_LEFT_RIGHT) if flip else o
if __name__=='__main__':
    n=sys.argv[1]; o=dotify(f'out/{n}.png',int(sys.argv[2])); o.save(f'/tmp/ch/dot_{n}.png'); print(o.size)
