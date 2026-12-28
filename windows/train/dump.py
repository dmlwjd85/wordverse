# 말뭉치 → 글자 번호(uint16) 한 줄로. 시험에 쓰는 글(499번째마다)은 뺀다.
import json,re,numpy as np
sp=re.compile(r'[ \t\u00a0]+');nl=re.compile(r'\s*\n\s*');buf=[];n=0
with open('text.u16','wb') as o,open('held.u16','wb') as h:
    for f in ('docs_misc','docs_wiki'):
        for i,l in enumerate(open('../work/'+f+'.jsonl',encoding='utf8')):
            t=json.loads(l).get('x') or ''
            if len(t)<20:continue
            t=nl.sub('\n',sp.sub(' ',t.strip()))[:20000]
            b=(t+'\n').encode('utf-16-le','ignore')
            (h if i%499==5 else o).write(b);n+=len(b)
print(n/2e6,'M글자')
