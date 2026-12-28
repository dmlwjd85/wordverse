# 우리말샘 XML → 뜻과 예문. 예문에서 그 낱말의 자리는 { }로 적혀 있다.
# 출처가 적힌 예문은 원저작자의 것이라 쓰지 않는다. (우리말샘 저작권 정책)
import re,glob,json,io,collections
from xml.etree import ElementTree as ET
from multiprocessing import Pool
R='/home/claude/eval/nikl/repo/opendict/'
BAD=re.compile(rb'[\x00-\x08\x0b\x0c\x0e-\x1f]')
def op(f):
    out=[];c=collections.Counter()
    for ev,e in ET.iterparse(io.BytesIO(BAD.sub(b'',open(f,'rb').read()))):
        if e.tag!='item':continue
        w=e.find('wordInfo');s=e.find('senseInfo')
        if w is None or s is None:e.clear();continue
        c['뜻']+=1
        ty=s.findtext('type') or '';c['갈래 '+ty]+=1
        if ty in('옛말','북한어','방언'):e.clear();continue
        o=[[x.findtext('original_language') or '',x.findtext('language_type') or ''] for x in w.findall('original_language_info')]
        ex=[]
        for x in s.findall('example_info'):
            c['예문']+=1
            if x.findtext('source') or x.findtext('origin'):c['출처 있는 예문']+=1;continue
            if x.findtext('example'):ex.append(x.findtext('example'))
        c['쓸 예문']+=len(ex)
        out.append({'w':w.findtext('word') or '','u':w.findtext('word_unit'),'wt':w.findtext('word_type'),'o':o,'p':s.findtext('pos'),'t':ty,'d':s.findtext('definition') or '','cat':[x.findtext('cat') for x in s.findall('cat_info')],'ex':ex})
        e.clear()
    return out,c
if __name__=='__main__':
    T=collections.Counter();n=0
    with Pool(2) as p,open('op.jsonl','w') as o:
        for rows,c in p.imap(op,sorted(glob.glob(R+'*.xml'))):
            T.update(c)
            for r in rows:o.write(json.dumps(r,ensure_ascii=False)+'\n');n+=1
    print(n,dict(T))
