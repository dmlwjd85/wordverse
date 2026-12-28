# 위키백과에서 한자가 함께 적힌 말을 찾아 (낱말, 한자, 글, 자리)를 모은다.
import re,json,collections,unicodedata,sys
import pyarrow.parquet as pq
from multiprocessing import Pool
X='/home/claude/eval/ext/'
P=re.compile(r'([가-힣][가-힣 ]{0,24})\s?[(（]\s?((?:[가-힣]+어\s?:\s?|한자\s?:\s?|漢字\s?:\s?)?)([\u3400-\u9fff\uf900-\ufaff]{1,12})(?=[)）,;:·/ ])')
def job(a):
    i,rg=a
    f=pq.ParquetFile(X+f'wiki{i}.parquet')
    t=f.read_row_group(rg,columns=['id','title','text'])
    C=collections.Counter();rows=[]
    for id_,ti,x in zip(t['id'].to_pylist(),t['title'].to_pylist(),t['text'].to_pylist()):
        for m in P.finditer(x):
            h=unicodedata.normalize('NFKC',m.group(3))
            pre=m.group(1).rstrip();tail=pre[-min(len(pre),len(h)+4):]
            s=pre.replace(' ','')
            if len(s)<len(h):continue
            w=s[-len(h):]
            # 한자 앞의 말이 그 길이만큼 새 말마디로 시작하는지 (국립공원 앞의 '한려해상' 같은 것은 뺀다)
            k=len(pre);n=len(h)
            while n and k:
                k-=1
                if pre[k]!=' ':n-=1
            C[(w,h)]+=1
            rows.append((id_,m.start(1)+k,w,h,1 if (k==0 and (m.start(1)==0 or not '가'<=x[m.start(1)-1]<='힣')) or (k>0 and pre[k-1]==' ') else 0))
    return C,rows
if __name__=='__main__':
    jobs=[]
    for i in (0,1,2):
        f=pq.ParquetFile(X+f'wiki{i}.parquet')
        jobs+=[(i,g) for g in range(f.metadata.num_row_groups)]
    print(len(jobs))
    C=collections.Counter()
    with Pool(1) as p, open('wiki_pairs.tsv','w') as o:
        for c,rows in p.imap(job,jobs):
            C.update(c)
            for r in rows:o.write('\t'.join(map(str,r))+'\n')
    json.dump([[w,h,n] for (w,h),n in C.most_common()],open('wiki_pair_counts.json','w'),ensure_ascii=False)
    print(len(C),sum(C.values()))
