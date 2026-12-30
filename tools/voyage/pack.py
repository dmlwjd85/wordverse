"""도트 그림을 1024x640 그림판 여러 장으로 모은다. python3 tools/voyage/pack.py 그림폴더
0번은 처음부터 필요한 그림, 다음은 뜻 놀이기구, 그다음은 구역마다 한 장."""
import sys,json,hashlib,os
from PIL import Image
import numpy as np
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE)
import bits, zones_cut as cut
from zones_art import N,Z,R,A
SRC=sys.argv[1]; ROOT=f'{HERE}/../..'; W,H,PAD=1024,640,8
ART=json.load(open(f'{HERE}/art.json')); SEED=json.load(open(f'{HERE}/seeds.json'))  # 다시 그린 그림만 번호를 적는다
cache=f'{SRC}/dots'; os.makedirs(cache,exist_ok=True)
def keep(key,make):
    f=f'{cache}/{key}.png'
    if not os.path.exists(f): make().save(f)
    return Image.open(f).convert('RGBA')
def src(n): return f'{SRC}/{n}_{SEED.get(n,1)}.png'
def stamp(n): return f'{n}_{SEED.get(n,1)}_{int(os.path.getmtime(src(n)))}'
pics={}; sheet={}; floors={}
def put(name,im,where): pics[name]=im; sheet[name]=where
# 처음 만든 그림
for name,(s,long,colors,flip,*more) in ART.items():
    f=f'{SRC}/{s}.png'
    def make():
        if name in('land','sea'): return Image.open(f).convert('RGB').resize((128,64),Image.BOX).quantize(colors,dither=0).convert('RGBA')
        from dotify import dotify
        return dotify(f,long,colors,flip,*more)
    put(name,keep(f'{s}_{long}_{colors}_{int(flip)}{more or ""}',make),'base')
for n,im in bits.draw().items(): put(n,im,'base')
for n,long in (('cartB',84),('cartF',92)):
    if os.path.exists(src(n)): put(n,keep(f'{stamp(n)}_{long}',lambda:cut.cart(src(n),long,40)),'base')
# 넷씩 그린 그림
missing=[]; quarters={}
for n,(s,k) in N.items():
    s2=n if os.path.exists(f'{SRC}/{n}_{SEED.get(n,0)}.png') else s  # 하나만 따로 다시 그린 것
    if s2==n:
        f=f'{SRC}/{n}_{SEED[n]}.png'; im=keep(f'{n}_{SEED[n]}_{int(os.path.getmtime(f))}',lambda:cut.one(f,88,36))
    elif not os.path.exists(src(s)): missing.append(n); continue
    else:
        def make():
            if s not in quarters: quarters[s]=cut.quarter(src(s))
            rgb,ps=quarters[s]; return cut.shrink(rgb,ps[k],88,36)
        im=keep(f'{stamp(s)}_{k}',make)
    put(n,im,'ride' if s.startswith('park') else s[:-1])
for z in ('star','sea','grass','sand','jungle','tale','snow'):
    for i in (0,1):
        n=f'v_{z}{i}'
        if os.path.exists(src(n)): put(n,keep(f'{stamp(n)}_236',lambda:cut.one(src(n),236,44)),z)
        else: missing.append(n)
    for n,long in ((f'gate_{z}',150),):
        if os.path.exists(src(n)): put(n,keep(f'{stamp(n)}_{long}',lambda:cut.one(src(n),long,36)),z)
        else: missing.append(n)
    n=f'w_{z}'
    if os.path.exists(src(n)): im,floors[z]=cut.wide(src(n)); put(n,im,z)
    else: missing.append(n)
    n=f'g_{z}'
    if os.path.exists(src(n)): put(n,cut.floor(src(n)),z)
    else: missing.append(n)
# 비행선은 앞모습과 뒷모습
for n in A:
    if not os.path.exists(src(n)): missing.append(n); continue
    both={}
    for k,tail in ((0,'F'),(1,'B')):
        def make():
            if not both: both['x']=cut.pair(src(n))
            rgb,ps=both['x']; return cut.shrink(rgb,ps[k],100,40)
        put(n+tail,keep(f'{stamp(n)}_{tail}',make),'fleet')
if os.path.exists(src('garage')):
    Image.open(src('garage')).convert('RGB').resize((448,256),Image.BOX).quantize(64,dither=0).convert('RGB').save(f'{ROOT}/public/voyage/garage.webp',lossless=True,quality=100,method=6)
def ball(im):
    # 행성 그림에서 공만 찾는다. 집, 나무, 고리가 없는 아래쪽 윤곽에 원을 맞춘다.
    a=np.asarray(im)[...,3]>0; h,w=a.shape; pts=[]
    for y in range(int(h*.72),h):
        xs=np.where(a[y])[0]
        if len(xs): pts+=[(xs[0],y+.5),(xs[-1]+1,y+.5)]
    p=np.array(pts,float); A=np.c_[2*p,np.ones(len(p))]; c=np.linalg.lstsq(A,(p**2).sum(1),rcond=None)[0]
    return [round(float(v),1) for v in (c[0],c[1],(c[2]+c[0]**2+c[1]**2)**.5)]
balls={n:ball(i) for n,i in pics.items() if n.startswith('p_')}
layers=[]; at={}
def shelf(names,group):
    todo=sorted(names,key=lambda n:-pics[n].height)
    while todo:
        x=y=PAD; row=0; left=[]; here=[]
        for n in todo:
            w,h=pics[n].size
            if x+w+PAD>W: x=PAD; y+=row+PAD; row=0
            if y+h+PAD>H: left.append(n); continue
            here.append((n,x,y)); x+=w+PAD; row=max(row,h)
        assert here,(group,left)
        tall=min(H,(max(y+pics[n].height for n,_,y in here)+PAD+7)//8*8)
        im=Image.new('RGBA',(W,tall))
        for n,x,y in here: im.paste(pics[n],(x,y)); at[n]=[x,y,*pics[n].size,len(layers)]
        layers.append((group,im)); todo=left
for g in ('base','ride','fleet','star','sea','grass','sand','jungle','tale','snow'):
    names=[n for n in pics if sheet[n]==g]
    if names: shelf(names,g)
out=f'{ROOT}/public/voyage'
for f in os.listdir(out):
    if f=='atlas.webp' or f.startswith('sheet-'): os.remove(f'{out}/{f}')
for i,(g,im) in enumerate(layers): im.save(f'{out}/sheet-{i}.webp',lossless=True,quality=100,method=6,exact=False)
v=hashlib.md5(b''.join(im.tobytes() for _,im in layers)).hexdigest()[:8]
rows=',\n'.join(f'{json.dumps(n)}:{json.dumps(at[n],separators=(",",":"))}' for n in pics)
head=json.dumps({'version':v,'sheets':[{'group':g,'height':im.height} for g,im in layers],'balls':balls,'floors':floors})[1:-1]
open(f'{ROOT}/src/voyage/atlas.json','w').write('{'+head+',"frames":{\n'+rows+'\n}}\n')
for n,s in (('candy',3),('gift',1),('boatF',1)):
    im=pics[n]; im=im.resize((im.width*s,im.height*s),0); im.save(f"{out}/{'ship' if n=='boatF' else n}.png",optimize=False)
print(len(pics),'장',[(g,im.height,round(os.path.getsize(f'{out}/sheet-{i}.webp')/1024)) for i,(g,im) in enumerate(layers)],'아직',len(missing),missing[:8])
