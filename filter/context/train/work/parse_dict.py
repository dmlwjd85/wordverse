# 사전 XML → 간단한 JSONL
import re,glob,json,sys
from xml.etree import ElementTree as ET
from multiprocessing import Pool
R='/home/claude/eval/nikl/repo/'
import io
BAD=re.compile(rb'[\x00-\x08\x0b\x0c\x0e-\x1f]')
def clean(f):
    return io.BytesIO(BAD.sub(b'',open(f,'rb').read()))
def kr(f):
    out=[]
    for ev,e in ET.iterparse(clean(f)):
        if e.tag!='LexicalEntry':continue
        def feats(x):return {c.get('att'):c.get('val') for c in x if c.tag=='feat'}
        a=feats(e)
        lem=e.find('Lemma');w=feats(lem).get('writtenForm') if lem is not None else None
        senses=[]
        for s in e.findall('Sense'):
            sf=feats(s);ex=[]
            for x in s.findall('SenseExample'):
                fs=[(c.get('att'),c.get('val')) for c in x if c.tag=='feat']
                t=next((v for k,v in fs if k=='type'),'')
                vals=[v for k,v in fs if k=='example' and v]
                ex.append([t,' / '.join(vals) if t=='대화' else (vals[0] if vals else '')])
            senses.append({'d':sf.get('definition',''),'note':sf.get('annotation',''),'ex':ex,'syn':[feats(r).get('lemma') for r in s.findall('SenseRelation')]})
        out.append({'w':w,'n':a.get('homonym_number'),'u':a.get('lexicalUnit'),'p':a.get('partOfSpeech'),'h':a.get('origin') or '','lv':a.get('vocabularyLevel'),'cat':a.get('semanticCategory'),'s':senses})
        e.clear()
    return out
def st(f):
    out=[]
    for ev,e in ET.iterparse(clean(f)):
        if e.tag!='item':continue
        wi=e.find('word_info')
        if wi is None:continue
        w=(wi.findtext('word') or '')
        orig=[]
        for o in wi.findall('original_language_info'):
            orig.append([o.findtext('original_language') or '',o.findtext('language_type') or ''])
        for pi in wi.findall('pos_info'):
            pos=pi.findtext('pos')
            senses=[]
            for cp in pi.findall('comm_pattern_info'):
                for s in cp.findall('sense_info'):
                    ex=[]
                    for x in s.findall('example_info'):
                        ex.append([x.findtext('example') or '',x.findtext('source') or x.findtext('origin') or ''])
                    cats=[c.findtext('cat') for c in s.findall('cat_info')]
                    senses.append({'d':s.findtext('definition') or '','t':s.findtext('type'),'cat':cats,'ex':ex,'syn':[l.findtext('word') for l in s.findall('lexical_info')][:12]})
            out.append({'w':w,'u':wi.findtext('word_unit'),'wt':wi.findtext('word_type'),'o':orig,'p':pos,'s':senses,'id':e.findtext('target_code')})
        e.clear()
    return out
if __name__=='__main__':
    with Pool(2) as p:
        n=0
        with open('kr.jsonl','w') as o:
            for rows in p.imap(kr,sorted(glob.glob(R+'krdict/*.xml'))):
                for r in rows:o.write(json.dumps(r,ensure_ascii=False)+'\n');n+=1
        print('kr',n)
        n=0
        with open('st.jsonl','w') as o:
            for rows in p.imap(st,sorted(glob.glob(R+'stdict/*.xml'))):
                for r in rows:o.write(json.dumps(r,ensure_ascii=False)+'\n');n+=1
        print('st',n)
