"""Build the original pixel mounts. Six tiles per species, F/B in each wing pose."""
from pathlib import Path
from PIL import Image, ImageDraw

sheet = Image.new("RGBA", (1024, 352))
ink = "#191339"
gold, cream, sky = "#ffad36", "#fff8aa", "#b4fcff"


def insect(kind, back, beat):
    img = Image.new("RGBA", (100, 76))
    draw = ImageDraw.Draw(img)

    def oval(x, y, w, h, fill, edge=None):
        draw.ellipse((x-w, y-h, x+w, y+h), fill, edge)

    def dot(x, y, color):
        draw.rectangle((x, y, x+1, y+1), color)

    def half(side):
        short = (1, .87, .63)[beat] if kind != 2 else (1, .91, .76)[beat]
        rise = (0, 4, 10)[beat]

        def pos(x, y):
            return (50 + side * round(7 + (x-7)*short), round(y - rise*max(0, x-7)/42))

        def trace(path, color, line=False):
            points = [pos(*p) for p in path]
            if line:
                draw.line(points, color)
            else:
                draw.polygon(points, color)

        if kind == 1:
            trace([(5,32),(32,37),(39,48),(36,57),(30,61),(27,70),(23,66),(23,61),(14,61),(7,52)], ink)
            trace([(8,36),(30,39),(36,47),(33,55),(27,57),(24,64),(25,58),(16,58),(9,50)], "#6742bc")
            trace([(8,38),(29,41),(33,47),(28,54),(19,55)], "#c883ff")
            trace([(11,42),(28,43),(24,51),(18,50)], "#ffcef9")
            trace([(6,35),(15,23),(31,14),(42,11),(47,12),(48,20),(43,33),(34,44),(16,44)], ink)
            trace([(7,36),(17,24),(36,14),(44,14),(45,20),(36,36),(29,42),(15,42)], "#4942aa")
            trace([(10,33),(17,25),(36,15),(38,20),(31,33),(28,39),(13,40)], "#309bfc")
            trace([(10,33),(18,25),(34,17),(30,25),(18,34)], "#47f7ff")
            trace([(14,31),(24,23),(30,21),(26,25)], "#efffff")
            trace([(15,37),(32,30),(27,38),(19,39)], "#a5f9ff")
            for end in [(37,22),(32,35),(26,42)]:
                trace([(9,37), end], "#392880", True)
            for x,y in [(41,17),(40,23),(37,29),(34,35),(31,50),(19,58),(25,63)]:
                dot(*pos(x,y), cream)
        else:
            for n in (1,0):
                tip = (48 if not n else 43) - (5 if kind in (3,5) else 0)
                y = 20 + 28*n + (5 if kind in (3,5) else 0)
                if kind in (3,5) and n: continue
                trace([(4,33),(tip-12,y-4),(tip-4,y-4),(tip,y),(tip-1,y+5),(tip-10,y+9),(4,43)], ink)
                trace([(7,34),(tip-10,y-3),(tip-4,y-2),(tip-2,y+1),(tip-3,y+4),(tip-11,y+7),(5,41)], "#427ac3")
                trace([(8,34),(tip-10,y-3),(tip-4,y-2),(tip-2,y+1),(tip-10,y+5),(6,38)], "#75e8ee" if kind==2 else "#a6baff")
                trace([(10,34),(tip-10,y-3),(tip-4,y-2),(tip-12,y)], "#ffffff")
                trace([(10,36),(tip-14,y+1),(tip-8,y+4)], "#498fc7", True)
                dot(*pos(tip-6,y), "#ffffff")
            if kind in (3,5):
                red = kind==3
                trace([(7,31),(22,34),(33,44),(36,54),(33,62),(25,63),(14,57),(7,46)], ink)
                trace([(9,33),(21,35),(32,45),(34,54),(31,60),(25,61),(13,52)], "#a22352" if red else "#49309b")
                trace([(10,34),(21,36),(30,44),(32,51),(29,57),(23,56),(13,47)], "#ff4749" if red else "#596cee")
                trace([(12,34),(21,36),(29,44),(21,41)], "#ff9b67" if red else "#7aeaff")
                if red:
                    for x,y in [(16,40),(27,46),(23,53)]:
                        oval(*pos(x,y), 3, 3, ink)
                else:
                    for x in (13,18,23):
                        trace([(x,40),(x+7,52)], "#352a76", True)
                dot(*pos(22,39), cream)
        for x,y in [(15,49),(10,55)]:
            draw.line([(50+side*5,y-5),(50+side*x,y),(50+side*(x+1),y+4)], ink, 2)
            dot(49+side*(x+1),y+4,gold)

    half(-1)
    half(1)
    base, mid, light = [
        ("#393481","#5661bd","#56d8ff"),("#9a254d","#ff5b49","#ffc56d"),
        ("#421d58","#ef2d4b","#ff9262"),("#264766","#23687c","#83f9bf"),
        ("#2b225b","#4e47a2","#829aff")][kind-1]
    if kind == 2:
        for j in range(6,-1,-1):
            y = 42+4*j
            oval(50,y,6-j//2,4,mid,ink)
            oval(50,y-1,4-j//2,1,light)
        dot(49,68,cream)
    elif kind == 4:
        oval(50,52,15,17,"#e1ff3824")
        oval(50,52,12,14,"#e1ff3850")
        oval(50,52,10,13,"#fe9320",ink)
        oval(50,53,8,10,"#ffdd31")
        oval(50,55,6,7,"#eeff7b")
        oval(50,56,4,4,"#fffedc")
        for x,y in [(33,57),(66,53),(64,65),(39,68)]:
            if beat!=1: dot(x,y,cream)
    else:
        oval(50,46,8 if kind==1 else 12,14,base,ink)
        for j in range(3):
            oval(50,46+4*j,7-j,3,mid,ink)
            draw.line((47,45+4*j,53,45+4*j),light)
    oval(50,37,12,11,mid,ink)
    if kind == 5:
        for s in (-1,1):
            horn=[(50+s*x,y) for x,y in [(9,38),(17,30),(21,16),(16,9),(15,17),(12,20),(10,16),(9,24),(6,32)]]
            draw.polygon(horn,"#43317d",ink)
            draw.line([horn[1],horn[2],horn[3]],"#a7cdff",2)
    elif kind != 2:
        for s in (-1,1):
            draw.line([(50+s*9,34),(50+s*15,23),(50+s*19,21)],ink,2)
            oval(50+s*19,21,2,2,gold,ink)
    # The same little star pilot rides all five mounts.
    pts=[(0,-14),(5,-7),(14,-5),(14,-2),(9,4),(9,11),(6,12),(0,9)]
    star=[(50+s*x,19+y) for s in (-1,1) for x,y in (pts if s<0 else reversed(pts))]
    draw.polygon(star,gold,"#83394b")
    draw.polygon([(50+round((x-50)*.9),18+round((y-19)*.86)) for x,y in star],"#ffed50")
    draw.line([(38,15),(46,13),(50,7),(53,12)],cream,2)
    for s in (-1,1):
        oval(50+s*12,29,3,3,"#ffd548",ink)
        if not back:
            oval(50+s*5,18,1,2,ink)
            oval(50+s*8,21,2,1,"#ff7c82")
    if not back:
        draw.line([(48,21),(49,22),(51,22),(52,21)],ink)
    oval(50,39,15,11,base,ink)
    oval(50,36,13,7,mid)
    oval(50,33,8,2,light)
    if back:
        draw.line((50,30,50,48),ink)
        for s in (-1,1):
            oval(50+s*8,38,4,4,ink)
            oval(50+s*8,38,3,3,light)
            dot(49+s*8,37,cream)
    else:
        for s in (-1,1):
            x=50+s*(10 if kind==2 else 8)
            r=7 if kind==2 else 4
            oval(x,39,r,r+1,ink)
            oval(x,39,r-1,r,sky)
            oval(x-s,39,r-2,r-1,ink)
            dot(x-1,36,"white")
        draw.line([(48,42),(49,43),(51,43),(52,42)],ink)
    return img


if __name__ == "__main__":
    for i in range(30):
        sheet.paste(insect(1+i//6, i%2, i%6//2), (6+i%9*112, 6+i//9*88))
    sheet.save(Path(__file__).resolve().parents[2]/"public/voyage/insects.webp", lossless=True)
