import json,re,collections
terms=json.load(open('terms252.json'))
kr=[json.loads(l) for l in open('kr.jsonl')]
H=re.compile(r'[\u3400-\u9fff\uf900-\ufaff]')
by=collections.defaultdict(list)
for e in kr:
    if e['w'] and e['u']=='단어':by[e['w']].append(e)
nat=[];oth=[]
for w,s in terms.items():
    hs={v[0] for v in s}
    for e in by.get(w,[]):
        o=e['h']
        alts=[a for a in re.split(r'[/,]',o)] if o else ['']
        if any(a in hs for a in alts):continue
        if not H.search(o):nat.append((w,o,e['p'],e['lv'],e['s'][0]['d'][:26] if e['s'] else '',sorted(hs)))
        else:oth.append((w,o,e['p'],e['lv'],e['s'][0]['d'][:26] if e['s'] else '',sorted(hs)))
print('순우리말 동음',len(nat));
for r in nat:
    if r[3] and r[3]!='없음':print(r)
print('다른 한자',len(oth))
for r in oth[:150]:print(r)
