"""도트 그림을 한 장으로 모은다. python3 tools/voyage/pack.py 그림폴더"""
import sys,json,hashlib,os
from PIL import Image
import numpy as np
sys.path.insert(0,os.path.dirname(__file__))
import bits
from dotify import dotify
SRC=sys.argv[1]
# 이름: (원본, 긴 쪽 점 수, 색 수, 좌우 뒤집기, 바탕과 다르다고 볼 색 차이)
ART=json.load(open(os.path.join(os.path.dirname(__file__),'art.json')))
cache=os.path.join(SRC,'dots'); os.makedirs(cache,exist_ok=True)
pics={}
for name,(src,long,colors,flip,*more) in ART.items():
    f=f'{SRC}/{src}.png'
    if not os.path.exists(f): print('없음',name,src); continue
    key=f'{cache}/{src}_{long}_{colors}_{int(flip)}{more or ''}.png'
    if not os.path.exists(key):
        if name in('land','sea'):
            im=Image.open(f).convert('RGB').resize((128,64),Image.BOX).quantize(colors,dither=0).convert('RGBA')
        else: im=dotify(f,long,colors,flip,*more)
        im.save(key)
    pics[name]=Image.open(key).convert('RGBA')
pics.update(bits.draw())
def ball(im):
    # 행성 그림에서 공만 찾는다. 집, 나무, 고리가 없는 아래쪽 윤곽에 원을 맞춘다.
    a=np.asarray(im)[...,3]>0; h,w=a.shape; pts=[]
    for y in range(int(h*.72),h):
        xs=np.where(a[y])[0]
        if len(xs): pts+=[(xs[0],y+.5),(xs[-1]+1,y+.5)]
    p=np.array(pts,float); A=np.c_[2*p,np.ones(len(p))]; c=np.linalg.lstsq(A,(p**2).sum(1),rcond=None)[0]
    return [round(float(v),1) for v in (c[0],c[1],(c[2]+c[0]**2+c[1]**2)**.5)]
balls={n:ball(i) for n,i in pics.items() if n.startswith('p_')}
PAD=8; W=1024; order=sorted(pics,key=lambda n:-pics[n].height); x=y=PAD; row=0; at={}
for n in order:
    w,h=pics[n].size
    if x+w+PAD>W: x=PAD; y+=row+PAD; row=0
    at[n]=(x,y,w,h); x+=w+PAD; row=max(row,h)
H=(y+row+PAD+63)//64*64
sheet=Image.new('RGBA',(W,H))
for n,(x,y,w,h) in at.items(): sheet.paste(pics[n],(x,y))
root=os.path.join(os.path.dirname(__file__),'../..')
sheet.save(f'{root}/public/voyage/atlas.webp',lossless=True,quality=100,method=6,exact=False)
v=hashlib.md5(sheet.tobytes()).hexdigest()[:8]
json.dump({'version':v,'width':W,'height':H,'balls':balls,'frames':{n:list(at[n]) for n in pics}},open(f'{root}/src/voyage/atlas.json','w'),indent=0)
for n,s in (('candy',3),('gift',1),('boatF',1)):
    if n in pics:
        im=pics[n]; im=im.resize((im.width*s,im.height*s),0)
        im.save(f"{root}/public/voyage/{'ship' if n=='boatF' else n}.png",optimize=False)
print(balls)
print(len(pics),'장',W,H,round(os.path.getsize(f'{root}/public/voyage/atlas.webp')/1024),'KB')
