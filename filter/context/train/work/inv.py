# 뜻 목록(낱말 → 한자들 + 순우리말)을 만든다.
import json,re,collections,unicodedata
terms=json.load(open('terms252.json'));pairs=json.load(open('pairs.json'))
ok={s:{h:(m,c,g) for h,m,c,g in r} for s,r in pairs.items()}
H=re.compile(r'[\u3400-\u9fff\uf900-\ufaff]')
# 이체자: 사전이 쓰는 글자로 맞춘다
VAR=dict(zip('敎絕眞牀隷箇强淸靑淨晴增錄敍歲說爲鄕內戶旣黃稅閱銳衞産查晋緖緖緣緑緖橫顏眾裏峯硏尙卽曆册爭晩兪兑','教絶真床隸個強清青淨晴增錄敍歲說爲鄉內戶既黃稅閱銳衛產査晉緒緒緣綠緒橫顔衆裡峰研尚即曆冊爭晚兪兌'))
extra={}
def fit(s,h):
    """음절 s에 쓸 수 있는 글자로 바꾼다. 없으면 None"""
    t=ok.get(s,{})
    if h in t:return h
    for a,b in ((h,VAR.get(h)),):
        if b and b in t:return b
    for k,v in VAR.items():
        if v==h and k in t:return k
    return None
def norm(w,o):
    """(맞춘 한자, 색 없는 글자 수)"""
    o=unicodedata.normalize('NFKC',re.sub(r'[\s▽]','',o))
    if len(o)!=len(w):return None,0
    out='';bad=0
    for s,h in zip(w,o):
        if not H.match(h):
            if h!=s:return None,0
            out+='·';continue
        f=fit(s,h)
        if f is None:bad+=1;out+=h
        else:out+=f
    return out,bad
if __name__=='__main__':
    by=collections.defaultdict(list)
    for l in open('kr.jsonl'):
        e=json.loads(l)
        if e['w'] and e['u']=='단어':by[e['w']].append(e)
    n=0;bads=collections.Counter()
    miss=[]
    for w,es in by.items():
        hs={v[0] for v in terms.get(w,[])}
        for e in es:
            if not H.search(e['h']):continue
            alts=[norm(w,a) for a in re.split(r'[/,]',e['h'])]
            alts=[a for a in alts if a[0]]
            if not alts:continue
            if any(a[0] in hs for a in alts):continue
            best=min(alts,key=lambda a:a[1])
            miss.append((w,best[0],best[1],e['p'],e['lv'],w in terms,sorted(hs),e['s'][0]['d'][:24] if e['s'] else ''))
            for s,h in zip(w,best[0]):
                if h!='·' and fit(s,h) is None:bads[s+h]+=1
    print('사전 표제어인데 뜻이 빠진 것',sum(1 for m in miss if m[5]),'표제어 자체가 없는 것',sum(1 for m in miss if not m[5]))
    for m in miss:
        if m[5]:print(m[:3],m[3],m[4],m[6],m[7])
    print(bads.most_common(200))
    c=collections.Counter((m[3],m[4]) for m in miss if not m[5]);print(c.most_common(30))
    print([m[0]+m[1] for m in miss if not m[5] and m[3]=='명사' and m[4]=='초급'][:400])
