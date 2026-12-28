# 새로 읽을 낱말 목록: 기초사전 + 표준사전(실제 글에 나오는 것) + 손으로 더한 것
import json,re,collections,pickle
from inv import *
inv=json.load(open('inv.json'));rows=pickle.load(open('eoj_rows.pkl','rb'))
cnt=collections.Counter()
for core,ms,n in rows:
    # 이어진 이름씨 묶음마다
    i=0
    while i<len(ms):
        if ms[i][2] in('NNG','NNP','XR','XPN','MM','NR','NNB','MAG'):
            j=i;s=ms[i][0]
            while j<len(ms) and ms[j][2] in('NNG','NNP','XR','XSN','XPN','NNB','NR','MM','MAG') and (j==i or ms[j][0]==ms[j-1][1]):
                j+=1;w=core[s:ms[j-1][1]]
                if 2<=len(w)<=8:cnt[w]+=n
            i+=1
        else:i+=1
print('말 묶음',len(cnt))
std=collections.defaultdict(list)
for l in open('st.jsonl'):
    e=json.loads(l);w=re.sub(r'[-^ㆍ]','',e['w'])
    if ' ' in w or not re.fullmatch('[가-힣]{2,8}',w) or w not in cnt or cnt[w]<3:continue
    if not any(o[1]=='한자' for o in e['o']):
        std[w].append(('',e));continue
    o,b=norm(w,''.join(x[0] for x in e['o']))
    if o and o.replace('·',''):std[w].append((o,e))
new={}
for w,rs in std.items():
    if w in inv:continue
    hs=collections.OrderedDict()
    for o,e in rs:
        if e['p'] and e['p'] not in('명사','부사','관형사','수사','의존 명사','품사 없음','어근','대명사','무품사'):continue
        d=e['s'][0]['d'] if e['s'] else '';d=re.sub(r'<[^>]+>','',d).split('. ')[0].strip();d=d if d.endswith('.') else d+'.'
        old=bool(re.search(r'예전에|조선 시대|고려 시대|신라 때|중국|옛날|궁중|북한어|방언|옛말|→',d[:60]))
        if o in hs:continue
        hs[o]=(d,old,e['s'][0].get('t') if e['s'] else '')
    if hs:new[w]=hs
one_=[w for w,h in new.items() if len([o for o in h if o])==1 and '' not in h]
print('표준사전에서 새 낱말',len(new),'뜻 하나',len(one_))
r=sorted(one_,key=lambda w:-cnt[w]);print([w+':'+next(iter(new[w])) for w in r[:260]])
m=sorted([w for w in new if w not in set(one_)],key=lambda w:-cnt[w]);print(len(m),[w+':'+'/'.join(new[w]) for w in m[:120]])
pickle.dump((dict(cnt),{w:{o:v for o,v in h.items()} for w,h in new.items()}),open('std_new.pkl','wb'))
