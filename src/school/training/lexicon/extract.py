"""Prepare local records from the pinned Korean dictionaries. No online requests."""
import os, re, json, html, unicodedata as ud
from collections import Counter,defaultdict
from pathlib import Path
raw=Path(os.environ['RAW'])
cache=Path(os.environ['CACHE'])
def norm(v):return ud.normalize("NFC",v).translate(str.maketrans('牀為敎强眞','床爲教強真'))
def find(p,s):
 m=re.search(p,s)
 return html.unescape(m[1]) if m else ''
def clean(s):
 s=re.sub(r'\([^()]*[㐀-鿿豈-﫿][^()]*\)|[㐀-鿿豈-﫿]','',s).strip()
 if re.search(r'[→<>≒⇒]|^‘[^’]+’의 (잘못|방언|옛말|북한어)',s):return ''
 return ' '.join(s.split()) if 3<=len(s)<=165 else ''
def words(n,marker):
 for f in sorted((raw/n).glob('*.xml')):
  yield from f.read_text().split(marker)[1:]
nouns=[];other=set();forms=set();pros=set();freq=Counter()
for line in Path(os.environ['FREQ']).read_text().splitlines()[1:]:
 values=line.split('\t')
 if len(values)<5: continue
 w=re.sub('[0-9]+$','',values[2])
 if not re.fullmatch('[가-힣]{2,10}',w):continue
 h=norm(values[3])
 if values[-1]=='명' and len(w)==len(h) and re.fullmatch('[㐀-鿿]+',h):freq[w,h]+=int(values[1])
for item in words('krdict','<LexicalEntry '):
 if 'att="lexicalUnit" val="단어"' not in item:continue
 w=find(r'<Lemma>\s*<feat att="writtenForm" val="([가-힣]{1,10})"',item)
 if not w:continue
 pos=find(r'att="partOfSpeech" val="([^"]+)"',item)
 h=norm(find(r'att="origin" val="([^"]+)"',item))
 if not h:
  if len(w)>1:other.add(w)
  for form in re.findall(r'att="writtenForm" val="([가-힣]{2,10})"',item.split('<Sense ')[0]):
   if pos=='대명사':pros.add(form)
   elif pos in ('형용사','동사','보조 동사','보조 형용사'):forms.add(form)
 if pos!='명사' or len(w)<2 or len(w)!=len(h) or not re.fullmatch('[㐀-鿿]+',h):continue
 g=clean(find(r'att="definition" val="([^"]+)"',item))
 if not g:continue
 ctx=Counter()
 for p in re.findall(r'<SenseExample>\s*<feat att="type" val="구" />\s*<feat att="example" val="([^"]+)"',item):
  for t in re.findall('[가-힣]{2,}',p):
   if w not in t and not t.endswith(('하다','되다','있다','없다')):ctx[t]+=1
 nouns.append([w,h,g,freq[w,h],list(ctx)[:16],'kr'])
print('kr',len(nouns),'forms',len(forms),'native',len(other),flush=True)
seen={(w,h) for w,h,*_ in nouns}
for item in words('stdict','<item>'):
 if '<pos>명사</pos>' not in item or '<word_unit>단어' not in item or '<type>일반어</type>' not in item:continue
 w=find(r'<word><!\[CDATA\[([가-힣-]+)[0-9]*\]',item).replace('-','')
 if len(w)<2 or len(w)>10:continue
 hs=re.findall(r'<original_language><!\[CDATA\[([㐀-鿿]+)\]',item)
 if len(hs)!=1 or len(hs[0])!=len(w):continue
 h=norm(hs[0])
 if (w,h) in seen or freq[w,h]<1:continue
 g=clean(find(r'<definition><!\[CDATA\[(.*?)\]\]>',item))
 if g:
  seen.add((w,h));nouns.append([w,h,g,freq[w,h],[],'std'])
print('combined',len(nouns),flush=True)
cache.write_text(json.dumps([nouns,sorted(other),sorted(forms),sorted(pros)],ensure_ascii=False))
