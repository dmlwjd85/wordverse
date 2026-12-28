import sys,os,json,collections
sys.path.insert(0,'/home/claude/eval/w10');os.chdir('/home/claude/eval/w10');sys.argv=['x']
import train as T
from train import base_freq,inv
N=json.load(open('/home/claude/eval/ten/need_words.json'));ALL=json.load(open('/home/claude/eval/ten/add_words.json'))
def top(w):
    ss=[h for h in inv.get(w,{}) if h]
    return max(ss,key=lambda h:base_freq(w,h)) if ss else None
fl=[]
for w,v in N.items():
    h=v[0]
    if len(w)<3:continue
    bad=[]
    for i in range(len(w)):
        for j in range(i+2,len(w)+1):
            if j-i==len(w):continue
            a,b=w[i:j],h[i:j]
            if a in inv and b in inv[a]:
                t=top(a)
                if t and t!=b and base_freq(a,t)>=6*max(base_freq(a,b),.5):bad.append(f'{a}{b}≠{t}')
    if bad:fl.append((v[2],w,h,bad))
fl.sort(reverse=True);print(len(fl))
for q,w,h,b in fl:print(q,w,h,' '.join(b))
