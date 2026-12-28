# 앞쪽이 한자어와 같은 소리인 순우리말: 천천히, 요리조리, 시원하다, 고약스럽다, 자아내다
import json,re,collections
from nvout import forms
H=re.compile(r'[\u3400-\u9fff\uf900-\ufaff]')
inv=json.load(open('inv.json'));ext=json.load(open('terms_ext.json'));std=json.load(open('std_ok.json'))
known={w for w,d in inv.items() if any(d)}|set(ext)|set(std)
nat=collections.defaultdict(set);han=set()
for f in('kr.jsonl','st.jsonl'):
    for l in open(f):
        e=json.loads(l)
        if e['u']!='단어':continue
        w=re.sub(r'[-^ㆍ ]','',e['w'] or '')
        if not re.fullmatch('[가-힣]{3,9}',w):continue
        if f[0]=='k':h=bool(H.search(e['h'] or ''))
        else:h=any(x[1]=='한자' for x in e['o'])
        if h:han.add(w)
        elif f[0]=='k' or e['wt'] in('고유어','외래어'):nat[w].add((f[0],e['p'] or ''))
words=[];neg=collections.defaultdict(set)
POS=re.compile('명사|부사|대명사|수사|관형사|감탄사')
kr={}
for l in open('kr.jsonl'):
    e=json.loads(l)
    if e['w'] and e['lv']:kr[re.sub(r'[-^ㆍ ]','',e['w'])]=e['lv']
for w,ps in nat.items():
    if w in han or w in known:continue
    pre=[k for k in range(len(w)-1,1,-1) if w[:k] in known]
    if not pre:continue
    if any('동사' in p or '형용사' in p for _,p in ps) and w.endswith('다'):
        for k in pre:
            V=w[k:]
            if len(V)>1 and re.fullmatch('[가-힣]+',V):neg[V].add(w[:k])
    if any(POS.search(p) for _,p in ps) and w in kr:words.append(w)      # 표준사전에만 있는 드문 말은 막지 않는다
print('낱말',len(words),words[:60]);print('움직씨',len(neg),sum(map(len,neg.values())));print(sorted(((V,len(s),list(s)[:14]) for V,s in neg.items()),key=lambda v:-v[1])[:24])
rows=[]
for V,s in sorted(neg.items()):
    try:f=sorted(set(forms(V)),key=lambda x:(-len(x),x))
    except Exception:f=[V[:-1]]
    rows.append(['|'.join(f),' '.join(sorted(s))])
json.dump({'w':sorted(words),'v':rows},open('natives.json','w'),ensure_ascii=False)
print(len(json.dumps(rows,ensure_ascii=False).encode()),'바이트')
