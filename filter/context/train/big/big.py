# 누리집 글 묶음 → 한 줄에 글 하나. 한자가 함께 적힌 자리도 찾아 둔다. 200편에 한 편은 시험용으로 떼어 놓는다.
import re,json,unicodedata,sys,zlib,time
import pyarrow.parquet as pq
from multiprocessing import Pool
HB=re.compile(r'\s?[(（]\s?(?:(?:[가-힣]+어\s?:\s?|한자\s?:\s?|漢字\s?:\s?)?)([\u3400-\u9fff\uf900-\ufaff]{1,12})(?=[)）,;:·/ ])')
PRE=re.compile(r'[가-힣][가-힣 ]*$');H=re.compile('[가-힣]')
sp=re.compile(r'[ \t\u00a0\u3000]+');nl=re.compile(r'\s*\n\s*')
def pairs(x):
    out=[]
    for m in HB.finditer(x):
        s0=m.start();q=PRE.search(x,max(0,s0-26),s0)
        if not q:continue
        h=unicodedata.normalize('NFKC',m.group(1));pre=q.group().rstrip()
        n=len(h);k=len(pre)
        if len(pre.replace(' ',''))<n:continue
        while n and k:
            k-=1
            if pre[k]!=' ':n-=1
        a=q.start()+k;w=pre[k:].replace(' ','')
        if len(w)!=len(h):continue
        edge=1 if (k==0 and (q.start()==0 or not '가'<=x[q.start()-1]<='힣')) or (k>0 and pre[k-1]==' ') else 0
        if edge:out.append((a,w,h))
    return out
def job(a):
    name,g,out=a
    t=pq.ParquetFile(name+'.parquet').read_row_group(g,columns=['text'])['text'].to_pylist()
    big=[];ann=[];test=[];n=c=p=0
    for i,x in enumerate(t):
        x=nl.sub('\n',sp.sub(' ',x.strip()))[:12000]
        if len(x)<150 or len(H.findall(x[:1500]))<.45*min(len(x),1500):continue
        a=pairs(x);id_=f'{name}:{g}:{i}'
        row=json.dumps({'id':id_,'t':'','x':x,'a':a},ensure_ascii=False)
        if zlib.crc32(id_.encode())%200==7:test.append(row);continue
        n+=1;c+=len(x);p+=len(a);big.append(row)
        if a:ann.append(row)
    return big,ann,test,n,c,p
if __name__=='__main__':
    name=sys.argv[1];t0=time.time();N=C=P=0
    ng=pq.ParquetFile(name+'.parquet').num_row_groups
    with Pool(2) as pool,open(f'docs_{name}.jsonl','w') as o,open(f'ann_{name}.jsonl','w') as q,open(f'test_{name}.jsonl','w') as r:
        for k,(b,a,t,n,c,p) in enumerate(pool.imap(job,[(name,g,'') for g in range(ng)],chunksize=4)):
            o.write('\n'.join(b)+'\n' if b else '');q.write('\n'.join(a)+'\n' if a else '');r.write('\n'.join(t)+'\n' if t else '')
            N+=n;C+=c;P+=p
            if k%100==99:print(k+1,'/',ng,N,'편',round(C/1e6),'M글자 한자 자리',P,round(time.time()-t0),'초',flush=True)
    print('끝',name,N,C,P,round(time.time()-t0),flush=True)
