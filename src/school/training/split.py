from sources import *
terms=read('origins')
amb={w for w in terms if len(terms[w])>1}
for w,v in read('extras').items():
 terms[w]+=list(v)
 amb.add(w)
# Standard examples of 4+ words are evaluation only. Also reserve single-origin
# entries and a fixed sample of dialogue. Never use these for context weights.
dev=[];pool=[];labeled=[];seen=set()
for source in ['std','kr']:
 for s,w,h,*kind in read(source):
  k=key(s)
  if k in seen:continue
  seen.add(k)
  row=[s,w,h,source]
  if source=='std' and len(s.split())>=4:dev.append(row)
  elif w not in amb:pool.append(row)
  elif kind==['대화'] and int(hashlib.sha256(k.encode()).hexdigest()[:8],16)%3==0:dev.append(row)
  elif h in terms[w]:labeled.append(row)
pool.sort(key=lambda r:(len(r[0].split())<4,hashlib.sha256(r[0].encode()).digest()))
dev+=pool[:30000-len(dev)]
print('eval',len(dev),sum(r[1] in amb for r in dev),'4+ words',sum(len(r[0].split())>=4 for r in dev),'train',len(labeled),Counter(r[3] for r in labeled))
save('check',dev);save('train',labeled)
