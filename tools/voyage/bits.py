"""손으로 한 점씩 찍은 작은 도트 그림. 글자 하나가 점 하나다."""
from PIL import Image
INK={'.':None,'k':'#2a1c4a','w':'#ffffff','c':'#fff3d6'}
BITS={
 # 별사탕: 어두운 테두리, 세 단계 명암, 반짝임
 'candy':("""
....kk....
...kbbk...
.kkbwbbkk.
kbbwbbbbak
.kbbbbbak.
..kbbbak..
.kbbaabbk.
.kbakkabk.
..kk..kk..""",[('b','a')]),
 'petal':("""
...kkk..
..kbbbk.
.kbwbbk.
kbbbbak.
kbbbak..
.kaak...
..kk....""",[('b','a')]),
 'leaf':("""
.....kk.
..kkkbk.
.kbbabk.
kbbabbk.
kbabbk..
.kbbk...
k.kk....""",[('b','a')]),
 'snow':("""
....b....
..b.b.b..
.b..w..b.
...bwb...
bbwwwwwbb
...bwb...
.b..w..b.
..b.b.b..
....b....""",[('b','a')]),
 'note':("""
....kkkk
....kbbk
....kbak
....kbkk
....kbk.
.kkkkbk.
kbwbbbk.
kbbbbak.
.kbbakk.
..kkk...""",[('b','a')]),
 'heart':("""
.kkk.kkk.
kbbbkbbbk
kbwbbbbak
kbbbbbbak
.kbbbbak.
..kbbak..
...kak...
....k....""",[('b','a')]),
 'feather':("""
........kk.
.....kkkbk.
...kkbbbwk.
..kbbbwbk..
.kbbwbbk...
.kbwbak....
kbwaak.....
kbkkk......
kk.........""",[('b','a')]),
 'bee':("""
..a..
.aba.
abwba
.aba.
..a..""",[('b','a')]),
 'spark':("""
...b...
...b...
..bwb..
bbwwwbb
..bwb..
...b...
...b...""",[('b','a')]),
 'plus':(""".b.
bwb
.b.""",[('b','a')]),
 'dot':("w",[]),
 'flag':("""
kkkkkkk..
kwbbbbbk.
kwbbwbbbk
kwbwwwbk.
kwbbwbbbk
kwbbbbbk.
kwkkkkk..
kwk......
kwk......
kwk......
kwk......""",[('b','a')]),
 'zz':("""
kkkkkkk
kwwwwwk
kkkkwkk
..kwkk.
.kwkk..
kwwwwwk
kkkkkkk""",[]),
 'oops':("""
.kkk.
kbbbk
kbwbk
kbbbk
.kbk.
.kbk.
..k..
.kkk.
.kbk.
.kkk.""",[('b','a')]),
}
COL={'candy':('#ffffff','#c9cdf2'),'petal':('#ffc2dc','#f07fb4'),'leaf':('#a5e07a','#4fae68'),'snow':('#bfeaff','#8ecbf5'),
 'note':('#ffe08a','#f4a94f'),'heart':('#ff9dbb','#e85d92'),'feather':('#f2f6ff','#b9c6f2'),'bee':('#ffe27a','#c7e86a'),
 'spark':('#fff1b0','#ffcf6b'),'plus':('#ffffff','#ffffff'),'flag':('#ff8fae','#d95786'),'oops':('#ffe27a','#ffb84f')}
def rgb(h): return tuple(int(h[i:i+2],16) for i in (1,3,5))
def draw():
    out={}
    for n,(t,_) in BITS.items():
        rows=t.strip('\n').split('\n'); w=max(map(len,rows)); im=Image.new('RGBA',(w,len(rows)))
        ink=dict(INK); 
        if n in COL: ink['b'],ink['a']=COL[n]
        for y,r in enumerate(rows):
            for x,ch in enumerate(r):
                if ink.get(ch): im.putpixel((x,y),rgb(ink[ch])+(255,))
        out[n]=im
    # 비눗방울: 크기마다 따로 찍는다.
    for name,r in (('bubble1',3),('bubble2',5),('bubble3',8),('bubble4',12)):
        d=2*r+1; im=Image.new('RGBA',(d,d))
        for y in range(d):
            for x in range(d):
                q=((x-r)**2+(y-r)**2)**.5
                if r-.65<q<=r+.4: im.putpixel((x,y),rgb('#d6f6ff' if y<=r else '#8fd0f4')+(255,))
                elif q<r-.65 and ((x-r*.55)**2+(y-r*.55)**2)**.5<max(.8,r*.2): im.putpixel((x,y),(255,255,255,255))
                elif r-1.7<q<=r-.6 and x>r and y>r and (x+y)%2==0: im.putpixel((x,y),rgb('#ffc9ea')+(255,))
        out[name]=im
    return out
if __name__=='__main__':
    o=draw(); W=sum(i.width+3 for i in o.values()); c=Image.new('RGBA',(W,30),(14,16,48,255)); x=0
    for i in o.values(): c.paste(i,(x,2),i); x+=i.width+3
    c.resize((W*6,180),0).save('/tmp/ch/bits.png')
