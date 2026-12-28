# 옛 사전에는 있지만 앞쪽 낱말+토씨로 읽히던 긴 낱말 (연예인, 사업가, 산책로)
import json,pickle,collections,re
rows=pickle.load(open('eoj_rows.pkl','rb'))
TS={t for t,n in json.load(open('tails.json'))[:3010]}|{''}
terms=json.load(open('terms252.json'));ext=json.load(open('terms_ext.json'));inv=json.load(open('inv.json'))
base={w for w in set(terms)|set(ext) if 3<=len(w)<=9}
NB={'NNG','NNP','NNB','NR','XR','MAG','MAJ','NP','XSN','MM','XPN','SN'}
JOSA=('가','와','로','과','는','를','은','을','야','라','랑','나')
def odd(w):
    """마지막 글자가 토씨라면 소리가 맞지 않는 자리 (사업+가 는 없다)"""
    c=w[-1];j=(ord(w[-2])-0xac00)%28
    if c in'가와는를야라랑':return j!=0
    if c=='로':return j not in(0,8)
    if c in'과은을':return j==0
    return False
st=collections.defaultdict(lambda:[0,0,collections.Counter()])
for core,ms,n in rows:
    for k in range(min(len(core),9),2,-1):
        W=core[:k];T=core[k:]
        if W not in base or T not in TS:continue
        inner=[m for m in ms if m[0]<k]
        ok=bool(inner) and all(m[2] in NB for m in inner) and max(m[1] for m in inner)==k
        s=st[W];s[1]+=n
        if ok:s[0]+=n
        else:s[2][' '.join(f'{f}/{t}' for a,b,t,f in ms)[:40]]+=n
        break
keep=[];drop=[];unk=[]
for w in base:
    a,n,c=st.get(w,(0,0,{}))
    pre=[w[:k] for k in range(len(w)-1,1,-1) if w[:k] in terms or w[:k] in ext or w[:k] in inv]
    if not pre:continue                      # 헷갈릴 짧은 낱말이 없다
    rest=w[len(pre[0]):]
    if rest not in TS:continue               # 토씨로 읽힐 수 없다
    if odd(w):keep.append(w);continue
    if n>=3 and a/n>=.85:keep.append(w)
    elif n>=3:drop.append((w,a,n,c.most_common(1)[0][0]))
    else:unk.append(w)
json.dump(keep,open('longs.json','w'),ensure_ascii=False);json.dump(unk,open('longs_unk.json','w'),ensure_ascii=False)
print('살림',len(keep),'버림',len(drop),'모름',len(unk))
print('살림 보기',' '.join(keep[:150]))
drop.sort(key=lambda v:-v[2]);print('버림 보기',[(w,a,n,c) for w,a,n,c in drop[:120]])
print('모름 보기',' '.join(unk[:300]))
