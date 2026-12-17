"""Extract labeled dictionary data. Inputs are kept outside the public distribution."""
from pathlib import Path
import re,tarfile,html,unicodedata,json,hashlib
from collections import defaultdict,Counter
def save(p,v):
 Path(p+'.json').write_text(json.dumps(v,ensure_ascii=False,separators=(',',':')),encoding='utf8')
def read(p):return json.loads(Path(p+'.json').read_text(encoding='utf8'))
def norm(h):return unicodedata.normalize('NFC',h).translate(str.maketrans('牀為敎强眞絕隷鄰','床爲教強真絶隸隣'))
def key(s):return re.sub(r'\W','',s)
def items(source,tag):
 with tarfile.open(source+'.tar.gz') as f:
  for x in f:
   if x.isfile() and x.name.endswith('.xml'):
    yield from f.extractfile(x).read().decode().split(tag)[1:]
if __name__=='__main__':
 terms=read('origins')
 approved=read('approved')['entries']
 ambiguous={w for w,variants in terms.items() if len(variants)>1}
 defs=defaultdict(dict);uncertain=set()
 kr=defaultdict(set);std=defaultdict(set)
 for item in items('krdict','<LexicalEntry '):
  if 'att="lexicalUnit" val="단어"' not in item or 'att="partOfSpeech" val="명사"' not in item:continue
  m=re.search(r'<Lemma>\s*<feat att="writtenForm" val="([가-힣]{2,})"',item)
  h=re.search('<feat att="origin" val="([㐀-鿿]+)"',item)
  if not m or m[1] not in terms or not h:continue
  w=m[1];h=norm(h[1])
  if len(w)!=len(h):continue
  if h not in terms[w]:
   definition=re.search(r'<feat att="definition" val="([^"]+)"',item)
   if definition and all(c+k in approved for c,k in zip(w,h)):
    g=re.sub('[（(][^()）]*[㐀-鿿][^()）]*[)）]|[㐀-鿿豈-﫿]','',html.unescape(definition[1])).strip()
    if 3<=len(g)<=140 and not re.search('[→<>≒]',g):defs[w].setdefault(h,g)
   else: uncertain.add(w)
  for typ,block in re.findall(r'<SenseExample>\s*<feat att="type" val="(문장|대화)" />(.*?)</SenseExample>',item,re.S):
   s=' '.join(html.unescape(t).strip() for t in re.findall(r'<feat att="example" val="([^"]+)"',block))
   if s.count(w)==1 and re.search('(?<![가-힣])'+w,s):kr[s,w,typ].add(h)
 for item in items('stdict','<item>'):
  if '<pos>명사</pos>' not in item or '<word_unit>단어' not in item:continue
  m=re.search(r'<word><!\[CDATA\[([가-힣-]+)[0-9]*\]',item)
  if not m:continue
  w=m[1].replace('-','')
  if w not in terms:continue
  hs=re.findall(r'<original_language><!\[CDATA\[([㐀-鿿]+)\]',item)
  if len(hs)!=1 or len(hs[0])!=len(w):continue
  h=norm(hs[0])
  examples=re.findall(r'<example><!\[CDATA\[(.*?)\]\]>',item)
  if not examples: continue
  if h not in terms[w] and all(c+k in approved for c,k in zip(w,h)):
   definition=re.search(r'<definition><!\[CDATA\[(.*?)\]\]>',item)
   if definition:
    g=re.sub('[（(][^()）]*[㐀-鿿][^()）]*[)）]|[㐀-鿿豈-﫿]','',html.unescape(definition[1])).strip()
    if 3<=len(g)<=140 and not re.search('[→<>≒]',g):defs[w].setdefault(h,g)
  if h not in terms[w] and h not in defs[w]:uncertain.add(w)
  for e in examples:
   s=' '.join(e.split())
   if s.count(w)==1 and re.search('(?<![가-힣])'+w,s):std[s,w].add(h)
 def flatten(rows):return [[s,w,next(iter(h)),*kind] for (s,w,*kind),h in rows.items() if len(h)==1]
 kr=flatten(kr);std=flatten(std)
 print('kr/std',len(kr),len(std),'amb',sum(r[1] in ambiguous for r in kr),sum(r[1] in ambiguous for r in std))
 print('extras',len(defs),sum(map(len,defs.values())))
 save('unresolved',sorted(uncertain))
 defs={k:v for k,v in defs.items() if v}
 save('kr',kr);save('std',std);save('extras',defs)
