# 두 글자 이상 낱말: 말마디 앞부분이 그 낱말일 때 정말 그 낱말로 나뉘는 비율
import pickle,re,collections,json
from inv import *
rows=pickle.load(open('eoj_rows.pkl','rb'))
FT=json.load(open('tails.json'))[:2500]
# 꼬리 가운데 조사·어미로만 이뤄진 것 (이름씨가 섞인 것 제거는 표본으로)
tails={t for t,n in FT}
terms=json.load(open('terms252.json'))
lex=set(terms)
for l in open('kr.jsonl'):
    e=json.loads(l)
    if e['w'] and e['u']=='단어' and H.search(e['h']):
        w=re.sub(r'(하다|되다|시키다|스럽다|롭다|히)$','',e['w'])
        if len(w)>=2:lex.add(w)
        if len(e['w'])>=2:lex.add(e['w'])
NB={'NNG','NNP','NNB','NR','XR','MAG','MAJ','NP','XSN','MM'}
al=collections.Counter();tot=collections.Counter();ex=collections.defaultdict(collections.Counter)
for core,ms,n in rows:
    L=len(core)
    bounds={}
    for s,e,t,f in ms:bounds.setdefault(e,(s,t,f))
    starts={s for s,_,_,_ in ms}
    for k in range(min(L,9),1,-1):
        W=core[:k]
        if W not in lex or core[k:] not in tails:continue
        tot[W]+=n
        b=bounds.get(k)
        good=False
        if b:
            # 앞쪽이 모두 이름씨류로 채워졌는지
            inner=[m for m in ms if m[0]<k]
            good=bool(inner) and all(m[2] in NB or m[2]=="XPN" for m in inner) and max(m[1] for m in inner)==k
        if good:al[W]+=n
        else:ex[W][' '.join(f'{f}/{t}' for s,e,t,f in ms)[:40]]+=n
        break
bad=[(W,tot[W],al[W]/tot[W],ex[W].most_common(3)) for W in tot if al[W]/tot[W]<.97 and tot[W]>=10]
bad.sort(key=lambda v:-v[1]*(1-v[2]))
print(len(lex),len(tot),'정렬이 낮은 말',len(bad))
for b in bad[:230]:print(b[0],b[1],round(b[2],2),b[3])
json.dump({W:[tot[W],al[W]] for W in tot},open('purity2.json','w'),ensure_ascii=False)
