import pickle,json,re,collections
from inv import *
cnt,new=pickle.load(open('std_new.pkl','rb'))
inv=json.load(open('inv.json'))
kr_native=set()
for l in open('kr.jsonl'):
    e=json.loads(l)
    if e['w'] and e['lv'] and not H.search(e['h'] or ''):kr_native.add(e['w'])
def known(w):return {h for h in inv.get(w,{}) if h}
AF1=set('적성화용장실기자인률율량력점면선각형식지비료품물부회원사군왕문탑산강관서법제소국도시읍면동리권금세액수심감증병약균체질층대급생명호차번판권론학과계단당파족씨제신구대소고저중초미비불무재총준부최전후상하좌우동서남북각매양반신초')
out={};rej=[]
for w,hs in new.items():
    hs={h:v for h,v in hs.items()}
    H_=[h for h in hs if h]
    if not H_ or '' in hs:continue
    ok=[]
    for h in H_:
        good=False
        for k in range(2,len(w)-0):
            a,b=w[:k],w[k:]
            if h[:k] in known(a) and (len(b)==1 and (b in AF1) or h[k:] in known(b) or (set(h[k:])=={'·'} and b in kr_native)):good=True
        for k in range(1,len(w)-1):
            a,b=w[:k],w[k:]
            if len(b)>=2 and h[k:] in known(b) and (len(a)==1 and a in AF1 or h[:k] in known(a) or (set(h[:k])=={'·'} and (a in kr_native or len(a)==1))):good=True
        if good and not hs[h][1]:ok.append(h)
    if len(ok)==1 and (len(H_)==1 or len(w)>=3):out[w]=(ok[0],hs[ok[0]][0],cnt[w])
    else:rej.append(w)
print(len(out));r=sorted(out,key=lambda w:-out[w][2]);print([w+out[w][0] for w in r[:150]]);print([w+out[w][0] for w in r[-80:]])
print('두 글자',[w+out[w][0] for w in r if len(w)==2][:80])
json.dump(out,open('std_ok.json','w'),ensure_ascii=False)
