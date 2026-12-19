"""Process pinned XML and the private 2.0 training directory. No external API."""
from pathlib import Path
from collections import defaultdict, Counter
import html, hashlib, json, re, unicodedata, os
base=Path(os.environ.get('V2_DATA','../eng'))
def read(p):return json.loads(Path(p).read_text())
def dump(p,v):Path(p).write_text(json.dumps(v,ensure_ascii=False,separators=(',',':')))
def norm(h):return unicodedata.normalize('NFC',h).translate(str.maketrans('牀為敎强眞絕隷鄰','床爲教強真絶隸隣'))
def key(s):return re.sub(r'[^가-힣A-Za-z0-9]','',s).lower()
def clean(s):return ' '.join(html.unescape(s).replace('{','').replace('}','').split())
def digest(s):return hashlib.blake2b(s.encode(),digest_size=12).digest()
def grams(s,n=12):return (s[i:i+n] for i in range(len(s)-n+1))
def block(keys):return {g for k in keys for g in grams(k)}
terms=read('terms.json')
amb={w:[row[0] for row in items] for w,(_,items,_) in terms.items() if len(items)>1}
def rows(src):
 kr=src=='krdict'
 for path in sorted((Path('raw')/src).glob('*.xml')):
  for item in path.read_text().split('<LexicalEntry ' if kr else '<item>')[1:]:
   if kr:
    m=re.search(r'<Lemma>\s*<feat att="writtenForm" val="([^"]+)"',item)
    if not m: continue
    word=m[1]
    hs=re.findall('<feat att="origin" val="([^"]+)"',item)
    defs=re.findall('<feat att="definition" val="([^"]+)"',item)
    ex=[' '.join(re.findall(r'<feat att="example" val="([^"]+)"',v)) for v in re.findall(r'<SenseExample>(.*?)</SenseExample>',item,re.S)]
   else:
    m=re.search(r'<word><!\[CDATA\[([^\]]+)',item)
    if not m:continue
    word=re.sub('[- ^0-9]','',m[1])
    hs=re.findall(r'<original_language><!\[CDATA\[([^\]]+)',item)
    defs=re.findall(r'<definition><!\[CDATA\[(.*?)\]\]>',item)
    ex=re.findall(r'<example><!\[CDATA\[(.*?)\]\]>',item)
   root=norm(hs[0]) if len(hs)==1 else ''
   yield word,root,ex,defs
def collect():
 hold={key(s) for s,*_ in read(base/'check.json')}
 known={key(s) for s,*_ in read(base/'train.json')}
 known.update(key(s) for s,_,h in read(base/'background.json') if h)
 blocked=block(hold)
 # Discard full sentences with large matching fragments, also after stripping punctuation.
 def excluded(k):return k in hold or any(g in blocked for g in grams(k))
 labels=defaultdict(set);evidence={};glosses=set();sources=Counter()
 seen=set()
 corpus=open('examples.txt','w')
 def background(s,kind):
  k=key(s)
  if len(k)<4 or len(k)>230:return False
  sig=digest(k)
  if sig not in seen:
   if excluded(k):return False
   seen.add(sig);print(kind,s,sep='\t',file=corpus);sources[kind]+=1
  return True
 for src in ['krdict','stdict','opendict']:
  for word,root,ex,defs in rows(src):
   # Align only unambiguous character boundaries within a compound.
   parts=[]
   if len(word)>=2 and root:
    for w in {word[:2],word[:3],word[-2:],word[-3:],word}:
     if w not in amb:continue
     h=root[:len(w)] if word.startswith(w) else root[-len(w):] if len(root)==len(word) else ''
     if h in amb[w]:parts.append((w,h))
   for x in ex:
    s=clean(x)
    if not background(s,'example'):continue
    if parts and len(s)<=240:
     for w,h in parts:
      if s.count(w)!=1:continue
      k=key(s); kind='direct' if w==word and re.search('(?<![가-힣])'+w,s) else 'derived'
      if kind=='derived' and word not in s and not (word.startswith(w) and re.search('(?<![가-힣])'+w+'[했한하되될해된시]',s)):continue
      labels[k,w].add(h)
      if (k,w) not in evidence or kind=='direct':evidence[k,w]=(s,src,kind)
   for x in defs:
    s=clean(x)
    if not background(s,'gloss'):continue
    for w,h in parts:glosses.add((w,h,s if w==word else word.replace(w,' ')+' '+s,'definition' if word==w else 'compound'))
  print(src,sources,len(evidence),len(glosses),flush=True)
 corpus.close()
 direct=[];fresh=[];groups=Counter()
 for (k,w),origins in sorted(labels.items()):
  if len(origins)!=1:continue
  h=next(iter(origins));s,src,typ=evidence[k,w]
  if typ=='direct' and len(s.split())>=4 and k not in known and int.from_bytes(digest(k)[:2],'big')%5==0:
   fresh.append([s,w,h,src]);continue
  direct.append([s,w,h,typ])
 # Separate fresh 2026 sources from all training streams.
 hold.update(key(s) for s,*_ in fresh)
 blocked=block(hold)
 seenkeys=set();training=[]
 for row in direct+[[s,w,h,'v2'] for s,w,h,_ in read(base/'train.json')]+[[s,w,h,'wiki'] for s,w,h in read(base/'background.json') if h]:
  s,w,h,typ=row;k=key(s)
  if h not in amb.get(w,[]) or excluded(k) or (k,w) in seenkeys:continue
  seenkeys.add((k,w));training.append(row);groups[typ]+=1
 glosses=sorted(p for p in glosses if not excluded(key(p[2])))
 dump('training21.json',training)
 dump('fresh21.json',fresh)
 dump('gloss21.json',glosses)
 print('independent split',len(fresh),'training',groups, 'distinct',len({k for k,w in seenkeys}),'new',len({k for k,w in seenkeys}-known),'gloss',len(glosses))
if __name__=='__main__':collect()
