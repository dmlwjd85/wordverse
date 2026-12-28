# 더할 낱말 고르기: 이름씨로 쓰이고, 한자가 하나로 정해지는 말
import json,re,collections,sys,pickle
sys.path.insert(0,'/home/claude/eval/work');import os;os.chdir('/home/claude/eval/work')
from inv import norm,H
K=json.load(open('/home/claude/eval/ten/vocab_1k.json'))
inv=json.load(open('inv.json'))
# 한자를 함께 적은 자리: 누리집 두 묶음 + 위키백과
ann=collections.Counter()
for f in('fw4','fw3'):
    for l in open(f'/home/claude/eval/big/ann_{f}.jsonl',encoding='utf8'):
        for a,w,h in json.loads(l)['a']:ann[(w,h)]+=1
for l in open('wiki_pairs.tsv'):
    r=l.rstrip('\n').split('\t')
    if r[4]=='1':ann[(r[2],r[3])]+=1
E=collections.defaultdict(collections.Counter)
for (w,h),n in ann.items():
    f=norm(w,h)[0]
    if f:E[w][f]+=n
want={r[0] for r in K}
D=collections.defaultdict(list);plain=collections.defaultdict(list)
OLD=re.compile(r'예전에|조선 시대|고려 시대|신라 때|중국 |옛날|궁중|북한어|방언|옛말|→|고구려|백제|발해|봉건|벼슬|관아|임금이|왕조|청나라|명나라|당나라|송나라|원나라|일본의 |인도의 |불교에서|⇒')
for l in open('op.jsonl'):
    e=json.loads(l);w=re.sub(r'[-^ㆍ]','',e['w'])
    if w not in want:continue
    raw=''.join(x[0] for x in e['o'])
    if not H.search(raw):
        if e['p']!='접사' and (e['wt'] in('고유어','외래어','') or not e['o']):plain[w].append(e['d'][:60])
        continue
    h,b=norm(w,raw)
    if h and h.replace('·',''):D[w].append((h,b,re.sub(r'<[^>]+>','',e['d']).split('. ')[0].strip()[:110],1 if OLD.search(e['d'][:70]) else 0,e['p'] or '',(e['cat'] or [''])[0] or ''))
rows=[]
for w,q,nat,g,n,tags in K:
    if w in inv or not D.get(w):continue
    rate=g/max(n,1);hs=collections.OrderedDict()
    for h,b,d,old,p,c in D[w]:
        if h not in hs:hs[h]=[d,old,0,b,p,c]
        else:hs[h][1]=min(hs[h][1],old)
        hs[h][2]+=1
    rows.append([w,q,rate,n,len(plain.get(w,[])),hs,E.get(w,{}),tags])
pickle.dump(rows,open('/home/claude/eval/ten/vrows.pkl','wb'))
print('살필 말',len(rows))
def show(t,f,m=60):
    r=[x for x in rows if f(x)];print('==',t,len(r));print('  '.join(f"{x[0]}{x[1]}:{'/'.join(list(x[5])[:3])}{dict(list(x[6].items())[:2]) if x[6] else ''}" for x in r[:m]))
ok=lambda x:x[2]>=.8 and x[4]==0
show('뜻 하나, 이름씨',lambda x:ok(x) and len(x[5])==1,150)
show('뜻 하나, 이름씨, 드문 것',lambda x:ok(x) and len(x[5])==1 and x[1]<9,80)
show('뜻 여럿',lambda x:ok(x) and len(x[5])>1,120)
show('우리말·외래어와 겹침',lambda x:x[2]>=.8 and x[4]>0,80)
show('이름씨로 덜 쓰임',lambda x:x[2]<.8 and x[4]==0,60)
