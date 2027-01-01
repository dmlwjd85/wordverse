"""Original 48x44 pixel landmarks for the four seasons of a word lane."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter

sheet = Image.new('RGBA', (1024, 96))
ink, shade, bronze, amber, gold, star = '#191136','#45266b','#a44b29','#f58b2a','#ffcd3d','#fff7af'
ice, lake, aqua, snow = '#3977d4','#21469f','#54e5e0','#f8ffff'


def box(x,y,w,h,c):
    d.rectangle((x,y,x+w-1,y+h-1), c)


def poly(c,*coords):
    d.polygon(coords,c)


def glint(x,y,c=star):
    box(x-1,y,3,1,c)
    box(x,y-2,1,5,c)
    box(x,y,1,1,snow)


def rock(water=False):
    poly(shade,3,29,44,29,39,35,32,36,27,41,18,40,13,36,9,36)
    for x,h in [(8,3),(13,4),(18,7),(26,6),(31,4),(37,3)]:
        box(x,31,3,h,'#8550a0')
        box(x,31,1,h-1,'#e18594')
    for i,c in enumerate([lake,ice,aqua] if water else ['#12616b','#17b789','#b4f55b']):
        d.ellipse((3,24-i,44,32-i),c)
    for x in [10,22,36]:
        box(x,28,4,1,star)
        if water: box(x,31,2,x%4+4,aqua)


def tower(x,y,w,roof):
    box(x,y,w,26-y,'#b06aad')
    box(x,y,w-3,26-y,'#ffd8a1')
    box(x,y,2,26-y,star)
    for j in range(y+2,25,5):
        box(x+2,j,2,3,shade)
        box(x+2,j,1,2,gold)
    poly(roof,x-1,y,x+w//2,y-10,x+w,y)
    poly('#ff8599',x-1,y-1,x+w//2,y-10,x+w//2-1,y-1)
    box(x-1,y,w+2,1,bronze)
    box(x+w//2,y-10,1,2,star)


def draw(i):
    if i in (0,5):
        for x,y,w,h,c in [(20,36,8,4,shade),(18,39,12,2,bronze),(19,38,10,1,gold),
                          (22,21,4,15,bronze),(23,21,1,15,gold),(19,32,10,2,amber),
                          (18,21,12,2,amber),(19,22,10,1,star),(18,10,12,11,bronze),
                          (20,11,8,10,gold),(21,12,6,8,star),(22,12,3,7,snow)]:
            box(x,y,w,h,c)
        poly(amber,15,11,23,4,25,4,32,11)
        box(16,10,16,1,star)
        glint(24,4)
        if i==5:
            for side in (1,-1):
                for k in range(3):
                    x=24+side*7
                    y=14+3*k
                    end=x+side*(11-2*k)
                    poly(amber,x,y,end,y-5,end-side*3,y,x,y+3)
                    d.line((x,y,end,y-5),star)
            poly('#fd4566',23,25,14,23,15,34,19,31,23,33)
            box(15,26,5,1,star)
            glint(11,8)
            glint(36,23)
    if i==1:
        rock()
        poly(bronze,18,27,22,22,19,16,13,14,21,15,24,20,30,11,26,22,29,27)
        box(22,20,2,7,amber)
        for x,y,r in [(26,10,8),(15,14,7),(33,16,6),(22,15,6),(18,9,5),(25,7,4)]:
            for j,c in enumerate(['#963278','#ec4a85','#ff8eab','#ffdbc4']):
                d.ellipse((x-r+j,y-r,x+r-j,max(y-r,y+r-3*j)),c)
        for x,y in [(8,21),(16,12),(36,7),(25,16),(34,26)]: glint(x,y)
    if i==2:
        rock(True)
        poly('#db4847',15,25,19,9,25,9,29,25)
        for y in [13,19]:
            box(18-(y-13)//5,y,9+(y-13)//3,3,snow)
            box(23,y,4,3,'#acc7fe')
        box(16,10,12,2,shade)
        box(18,5,8,5,gold)
        box(19,5,4,5,star)
        poly('#ff6952',16,5,22,1,28,5)
        box(18,5,9,1,bronze)
        poly(star,28,7,41,4,41,9)
        box(35,16,1,9,ink)
        poly(snow,34,15,30,22,34,22)
        box(30,24,10,2,amber)
        glint(10,15)
    if i==3:
        rock()
        tower(20,12,9,'#cf395d')
        tower(11,18,7,'#6252c9')
        tower(30,17,7,'#6252c9')
        box(16,21,17,6,'#ffb776')
        box(16,21,17,1,star)
        d.ellipse((21,21,27,29),shade)
        box(21,24,7,4,shade)
        glint(24,25)
        glint(34,5)
        glint(8,13)
    if i==4:
        rock(True)
        for x,y in [(30,9),(16,4)]:
            poly(ice,x-10,25,x,y,x+11,25)
            poly(lake,x,25,x,y,x+11,25)
            poly(snow,x-5,y+10,x,y,x+6,y+10,x+2,y+8,x,y+11,x-2,y+8)
        for x,y in [(31,15),(36,19),(27,20),(10,17)]:
            poly('#136787',x-4,26,x,y,x+4,26)
            poly('#a2ffdf',x-3,y+6,x,y,x+2,y+6)
        glint(27,5)
    if i==6:
        for y,h,c in [(15,14,bronze),(16,11,amber),(17,6,gold),(18,3,star),(26,1,gold)]:
            box(1,y,46,h,c)
        for x in (2,41): box(x,16,5,10,star)
    if i==7:
        poly(amber,5,12,17,20,24,6,31,20,42,12,36,34,11,34)
        poly(gold,6,13,17,23,24,7,31,23,41,13,36,30,12,30)
        poly(star,6,13,16,21,14,27)
        poly('#fb4669',19,23,24,15,29,23,24,29)
        glint(23,21)
        box(10,31,28,2,star)
        box(11,34,26,2,bronze)
        for x,y in [(5,11),(24,5),(42,11),(39,33),(9,25)]: glint(x,y)


for i in range(8):
    tile = Image.new('RGBA',(48,44))
    d = ImageDraw.Draw(tile)
    draw(i)
    outline = Image.new('RGBA',tile.size,ink)
    outline.putalpha(tile.getchannel('A').filter(ImageFilter.MaxFilter(3)))
    outline.alpha_composite(tile)
    sheet.paste(outline.resize((96,88), Image.Resampling.NEAREST),(i*104+4,4))
sheet.save(Path(__file__).resolve().parents[2]/'public/voyage/wordways.webp', lossless=True, method=6)
