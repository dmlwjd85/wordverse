# 이름씨+움직씨로 굳은 말: 記憶나다, 火내다, 關係없다 → 앞의 한자만 칠한다
import json,re,collections
H=re.compile(r'[\u3400-\u9fff\uf900-\ufaff]')
from inv import norm
cnt=collections.Counter();pair=collections.defaultdict(dict);ex=collections.defaultdict(list)
def add(w,h,src):
    """h: 한자와 한글이 섞인 표기 (길이가 같다)"""
    m=re.fullmatch(r'([\u3400-\u9fff\uf900-\ufaff]+)([가-힣]+다)',h)
    if not m or len(h)!=len(w):return
    n=len(m[1]);N=w[:n];V=w[n:]
    if V in('하다','되다','시키다','스럽다','롭다'):return
    o=norm(N,m[1])[0]
    if not o:return
    cnt[V]+=1;pair[V].setdefault(N,o);ex[V].append(w)
for l in open('kr.jsonl'):
    e=json.loads(l)
    if e['p'] not in('동사','형용사') and e['u']=='단어':continue
    w=re.sub(r'[-^ ]','',e['w'] or '')
    for h in re.split(r'[/,]',e['h'] or ''):add(w,re.sub(r'\s','',h),'k')
for l in open('st.jsonl'):
    e=json.loads(l)
    if (e['p'] or '') not in('동사','형용사','품사 없음'):continue
    w=re.sub(r'[-^ㆍ ]','',e['w'] or '')
    h=re.sub('<[^>]+>|[▽▼]','',''.join(x[0] for x in e['o']))
    h=re.sub(r'[\s^ㆍ-]','',h)
    add(w,h,'s')
print(len(cnt),cnt.most_common(90))
for V in('나다','내다','없다','치다','지다','가다','들다','차다','먹다','쓰다'):print(V,len(ex[V]),ex[V][:40])
json.dump(pair,open('nv.json','w'),ensure_ascii=False)
