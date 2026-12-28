# 뜻마다 어떤 꼴로 쓰이는지: 1 이름씨로, 2 …하다, 4 …되다, 8 …시키다
import json,re,collections
from inv import norm,H
inv=json.load(open('inv.json'));alias=json.load(open('alias.json'))
def fitw(w,o):
    d=inv.get(w)
    if not d:return
    h=norm(w,o)[0] if len(o)==len(w) else None
    if h in d:return h
    a=alias.get(w,{}).get(h)
    return a if a in d else None
can=collections.defaultdict(lambda:collections.defaultdict(int))
SUF=re.compile(r'(하다|되다|시키다|스럽다|롭다|받다|당하다)$')
for f in('kr.jsonl','st.jsonl'):
    for l in open(f):
        e=json.loads(l);w=re.sub(r'[-^ㆍ ]','',e['w'] or '')
        if not re.fullmatch('[가-힣]{2,9}',w):continue
        o=(e.get('h') or '') if f[0]=='k' else ''.join(x[0] for x in e['o']) if any(x[1]=='한자' for x in e['o']) else ''
        o=re.sub('<[^>]+>','',o)
        p=e['p'] or ''
        ps=p
        if w in inv:
            if not H.search(o):
                if '' in inv[w] and p not in('품사 없음',):can[w]['']|=1
            else:
                for a in re.split(r'[/,]',o):
                    h=fitw(w,re.sub(r'\s','',a))
                    if h is not None and p not in('어근',):can[w][h]|=1
        m=SUF.search(w)
        if m and p in('동사','형용사'):
            b=w[:m.start()]
            if len(b)>1 and b in inv:
                bit={'하다':2,'되다':4,'시키다':8}.get(m.group(0),0)
                if not bit:continue
                if not H.search(o):
                    if '' in inv[b]:can[b]['']|=bit
                else:
                    for a in re.split(r'[/,]',o):
                        h=fitw(b,re.sub(r'\s','',a)[:len(b)])
                        if h is not None:can[b][h]|=bit
json.dump({w:dict(d) for w,d in can.items()},open('can.json','w'),ensure_ascii=False)
print(len(can),{w:dict(can[w]) for w in['유리','수상','보고','지도','공기','안전','정의','사용']})
