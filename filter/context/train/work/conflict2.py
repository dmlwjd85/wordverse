# 낱말+꼬리마다: 그 낱말로 읽어도 되는 비율(맞음)과 어긋나는 비율
import pickle,re,collections,json,unicodedata
from inv import *
rows=pickle.load(open('eoj_rows.pkl','rb'))
tails=[t for t,n in json.load(open('tails.json'))[:3010]];TS=set(tails)
inv=json.load(open('inv.json'));verb1=json.load(open('verb1.json'))
# 사전 표제어의 한자 (긴 낱말의 앞부분이 같은 한자인지 볼 때 쓴다)
org=collections.defaultdict(set)
for l in open('kr.jsonl'):
    e=json.loads(l)
    if e['w'] and e['u']=='단어':
        for a in re.split(r'[/,]',e['h'] or ''):
            o=norm(e['w'],a)[0] if a else None
            org[e['w']].add(o or '')
for l in open('st.jsonl'):
    e=json.loads(l);w=re.sub(r'[-^ㆍ ]','',e['w'])
    if len(w)<2 or len(w)>9:continue
    if any(o[1]=='한자' for o in e['o']):
        o=norm(w,''.join(o[0] for o in e['o']))[0]
        org[w].add(o or '')
    else:org[w].add('')
for w_,d_ in inv.items():
    for h_ in d_:org[w_].add(h_)
print('표제어',len(org))

NB={'NNG','NNP','NNB','NR','XR','MAG','MAJ','NP','XSN','MM','XPN'}
st=collections.defaultdict(lambda:[0,0,collections.Counter()])
LEMMA={w for w,d in inv.items() if w.endswith('다') and all(h.endswith('·') for h in d if h) and any(d)}
NATHA=set(json.load(open('natha.json')))
NVP={}
for f_,o_,ns_ in json.load(open('nvout.json')):
    for n_ in ns_.split():NVP.setdefault(n_,set()).update(f_.split('|'))
def mixed(W,inner,k):
    """한番, 첫車, 밝은色처럼 섞인 말은 나뉜 자리가 한자와 우리말의 경계와 같으면 맞다"""
    hs=list(inv[W])
    if len(hs)!=1 or '·' not in hs[0]:return False
    h=hs[0];cut={i for i in range(1,k) if (h[i]=='·')!=(h[i-1]=='·')}
    if len(cut)!=1:return False
    b=next(iter(cut))
    if not any(m[0]==b for m in inner):return False
    part=[m for m in inner if m[0]>=b] if h[b]!='·' else [m for m in inner if m[1]<=b]
    return len(part)==1 and part[0][2] in('NNG','NNB','XSN','XPN','NNP','NR')
for core,ms,n in rows:
    for k in range(min(len(core),9),1,-1):
        W=core[:k];T=core[k:]
        if W not in inv or T not in TS or W in LEMMA:continue
        inner=[m for m in ms if m[0]<k]
        ok=bool(inner) and max(m[1] for m in inner)==k and mixed(W,inner,k)
        if ok:pass
        elif W in NATHA and inner and inner[0][2]=='XR':pass
        elif inner and all(m[2] in NB for m in inner) and max(m[1] for m in inner)==k and min(m[0] for m in inner)==0:
            # 경계는 맞다. 두 낱말이 붙은 것이면 (수/NNG 도/NNB) 한 글자끼리는 믿지 않는다
            ok=len(inner)==1 or k>2 or all(m[2]=='NNG' for m in inner) or all(m[1]-m[0]>1 for m in inner) or inner[0][2]=='XPN' or inner[-1][2]=='XSN'
        else:
            last=max((m for m in ms if m[0]<k),key=lambda m:m[1],default=None)
            if last and last[0]==0 and last[1]>k:
                u=core[last[0]:last[1]]
                hs=[h for h in inv[W] if h]
                if any(o and any(o[:k]==h for h in hs) for o in org.get(u,())):ok=True
                elif last[2] in('VV','VA') and last[3][:k]==W and not(W in NATHA and last[3][k:]=='하') and (re.fullmatch('하|받|되|당하|롭|스럽|시키|히',last[3][k:]) or last[3][k:] in NVP.get(W,())):ok=True
                elif last[2] in('NNG','XR','MAG') and last[3][:k]==W and re.fullmatch('인|가|적|하|히|로',last[3][k:]) and W+last[3][k:] not in org:ok=True
        s=st[(W,T)];s[1]+=n
        if ok:s[0]+=n
        else:s[2][' '.join(f'{f}/{t}' for a,b,t,f in ms)[:36]]+=n
        break
low=[(W,T,s[0],s[1],s[2].most_common(1)[0][0]) for (W,T),s in st.items() if s[2] and s[0]/s[1]<.97]
print('쌍',len(st),'어긋남 섞임',len(low))
a=[x for x in low if x[2]/x[3]<.12];b=[x for x in low if .12<=x[2]/x[3]<.9 and x[3]>=6]
print('거의 늘 어긋남',len(a),'문맥 필요',len(b))
b.sort(key=lambda x:-x[3]);print([(x[0]+'|'+x[1],x[2],x[3],x[4]) for x in b[:260]])
json.dump([[W,T,s[0],s[1]] for (W,T),s in st.items()],open('wt_old.json','w'),ensure_ascii=False)
