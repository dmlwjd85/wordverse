# 형태소 분석기로 말마디(어절)마다 어떻게 나뉘는지 센다.
import sys,time,json,re,collections,pickle,itertools
from kiwipiepy import Kiwi
from sources import *
k=Kiwi(num_workers=2)
eoj=collections.Counter()      # (표면형, 분석) → 횟수
single=open('single.tsv','w')  # 한 글자 명사 후보의 자리
t0=time.time();chars=0;ns=0
def feed():
    for src in (user(),krdict(),klue(),parquet('gsm.parquet',['question','answer']),
        parquet('orca.parquet',['question','answer'],12_000_000,frac=.35),
        parquet('tb_elementary_mathematics.parquet',['0'],5_000_000,frac=.2),
        parquet('tb_tiny0.parquet',['text'],4_000_000,frac=.2),
        parquet('fw_test.parquet',['text'],7_000_000,frac=.3),
        wiki(.03,14_000_000)):
        for d,ss in src:
            for s in ss:yield s
want={'NNG','NNB','NR','MM','XPN','XSN','NNP','XR'}
W=re.compile(r'\S+')
def batches(it,n=20000):
    while True:
        b=list(itertools.islice(it,n))
        if not b:return
        yield b
sid=0
for b in batches(feed()):
    for s,toks in zip(b,k.tokenize(b,split_sents=False)):
        chars+=len(s);sid+=1
        ws=[(m.start(),m.end(),m.group()) for m in W.finditer(s)]
        ti=0;T=list(toks)
        for wi,(a,z,w) in enumerate(ws):
            part=[]
            while ti<len(T) and T[ti].start<z:
                part.append(T[ti]);ti+=1
            if not re.fullmatch(r'[^가-힣]*[가-힣]+[^가-힣]*',w):
                # 숫자 붙은 말 (3개, 10년)
                pass
            ana='+'.join(f'{t.form}/{t.tag}:{t.start-a},{t.len}' for t in part)
            if re.fullmatch('[가-힣]+',w.strip('.,!?"\'“”‘’()…·')) :
                eoj[(w,ana)]+=1
            for t in part:
                if t.len==1 and t.tag in want and '가'<=t.form[:1]<='힣':
                    single.write(f'{sid}\t{t.start}\t{t.form}\t{t.tag}\t{s}\n' if len(s)<200 else '')
    if ns//200000!=(ns+len(b))//200000:
        print(ns+len(b),chars,round(time.time()-t0),'s',len(eoj),flush=True)
    ns+=len(b)
single.close()
pickle.dump(eoj,open('eoj.pkl','wb'))
print('done',ns,chars,round(time.time()-t0),len(eoj))
