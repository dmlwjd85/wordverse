# '반(反)독점'처럼 앞가지에 한자를 밝혀 적은 자리를 모은다
import re,json,collections,sys
P=re.compile(r'(?<![가-힣])([가-힣])\s?[(（]([\u3400-\u9fff])[)）]\s?([가-힣]{2,6})')
S=re.compile(r'(?<![가-힣])([가-힣]{2,6}?)([가-힣])[(（]([\u3400-\u9fff])[)）]([가-힣]{0,3})')
C=collections.Counter();D=collections.Counter()
for f in ('docs_fw4','docs_fw3'):
    for l in open('/home/claude/eval/big/ann_'+f[5:]+'.jsonl',encoding='utf8'):
        x=json.loads(l)['x']
        for m in P.finditer(x):C[(m.group(1),m.group(2),m.group(3))]+=1
        for m in S.finditer(x):D[(m.group(2),m.group(3))]+=1
by=collections.defaultdict(collections.Counter);ex=collections.defaultdict(collections.Counter)
for (p,h,w),n in C.items():by[p][h]+=1;ex[p+h][w]+=n
for p,c in sorted(by.items(),key=lambda x:-sum(x[1].values()))[:75]:print(p,' '.join(f'{h}{n}('+','.join(w for w,_ in ex[p+h].most_common(4))+')' for h,n in c.most_common(4)))
json.dump([[p,h,w,n] for (p,h,w),n in C.items()],open('prefix.json','w'),ensure_ascii=False)
print('뒷가지',D.most_common(70))
