# 새로 붙인 형태소 답을 꼬리 통계(wt.json)와 낱말 통계(rt.json)에 더한다
import json,collections,pickle,re,sys
sys.path.insert(0,'/home/claude/eval/w10')
from train import isx,inv,NATHA
org=pickle.load(open('org.pkl','rb'))
old={(w,t):(a,n) for w,t,a,n in json.load(open('/home/claude/eval/w10/wt_old.json'))}
cnt=dict(json.load(open('/home/claude/eval/ten/s2a.tsv.count.json')))
def okfor(w,t,lab):
    if not lab.startswith('X'):
        p=lab.split('+');return len(p)==1 or len(w)>2 or all(x=='NNG' for x in p) or p[0]=='XPN' or p[-1]=='XSN'
    if not isx(w,lab):return True
    if lab.startswith('X:'):
        ms=lab[2:].split('+')
        if len(ms)==1:
            f=ms[0].rpartition('/')[0];hs=[h for h in inv.get(w,{}) if h]
            if len(f)>len(w) and (any(o and any(o[:len(w)]==h for h in hs) for o in org.get(f,())) or any(o and any(o[:len(w)]==h for h in hs) for o in inv.get(f,{}))):return True
    return False
S=collections.defaultdict(lambda:[0,0])
for l in open('s2a_lab.tsv'):
    w,t,at,n,lab=l.split('\t',5)[:5]
    if len(w)<2:continue
    if any('·' in h for h in inv.get(w,{}) if h) and lab.startswith('X'):continue
    s=S[(w,t)];s[1]+=1;s[0]+=okfor(w,t,lab)
WT=dict(old);RT=collections.defaultdict(lambda:[0.,0.])
for k,(a,n) in S.items():
    o=WT.get(k,(0,0));WT[k]=(o[0]+a,o[1]+n)
# 낱말 전체의 비율은 실제 횟수로 무게를 준다
for (w,t),(a,n) in old.items():RT[w][0]+=a;RT[w][1]+=n
for (w,t),(a,n) in S.items():
    c=cnt.get(w+'|'+t,n);RT[w][0]+=a/n*c;RT[w][1]+=c
json.dump([[w,t,a,n] for (w,t),(a,n) in WT.items()],open('wt.json','w'),ensure_ascii=False)
json.dump({w:[round(a,1),round(n,1)] for w,(a,n) in RT.items()},open('rt.json','w'),ensure_ascii=False)
print('쌍',len(old),'→',len(WT),'낱말',len({w for w,_ in old}),'→',len({w for w,_ in WT}))
b=collections.Counter()
for w in inv:
    n=RT[w][1] if w in RT else 0;b['0' if n==0 else '<6' if n<6 else '<30' if n<30 else '<200' if n<200 else '200+']+=1
print(b)
new=[w for w,d in inv.items() if any(v[3]=='N' for v in d.values())]
bad=[(w,RT[w][0]/RT[w][1],round(RT[w][1])) for w in new if RT[w][1]>=3 and RT[w][0]/RT[w][1]<.6]
bad.sort(key=lambda x:-x[2]);print('새 낱말 가운데 의심',len(bad),bad[:150])
