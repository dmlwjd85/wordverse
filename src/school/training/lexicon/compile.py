"""Compile a separate lookup and reading layer. Never assigns or changes a grade."""
from collections import Counter,defaultdict
from pathlib import Path
import os,re,json
school=Path(__file__).resolve().parents[2]
nouns,native,forms,pronouns=json.loads(Path(os.environ['CACHE']).read_text())
approved=json.loads((school.parent/'malbitInitial.json').read_text())['entries']
base=set().union(*(json.loads(p.read_text()) for p in (school/'data').glob('terms-*.json')))
base.update(re.findall(r'^  ([가-힣]+):',(school/'news.ts').read_text(),re.M))
native=set(native)
forms=set(forms)
pronouns=set(pronouns)
groups=defaultdict(dict)
for w,h,g,f,cues,source in nouns:
 if w in base or not all(a+b in approved for a,b in zip(w,h)):continue
 # Standard-dictionary additions must be attested. Keep rarer entries searchable.
 groups[w].setdefault(h,(h,g,f,cues,source))
extra={};only=[];bare=[]
# Predominantly native/functional strings whose rare noun reading needs evidence.
exclude=set('우리는 너의 나를 내가 그가 네가 우리 너희 이건 이게 이들 여기 여긴 거기 저기 이분 제가 그저 그러면 그리고 또다시 때문에 자리부터 어제 오늘 하나 지금은 그만 그러니 그러자 아침 오랜 되어 우리나라 다만 내게 다음 처음 더러 나도 서로 쓰다 사람 있는 시켜 경우가 가장이 담아 위에 함께 요즘 잘못 보다 하다 하는 계속해서 모두 언제 무슨 이래 같이 정말로 나온 나와 대해 대한 관련된 위해 위한 서로의'.split())
bareExtra=set('하자 일로 대로 가로 가장 위해 대해 대한 위한 관한 의한 의지 앞서 여기 일어 어서 남아 관심이 바로 크게 하며 모두 내지 이리 없이 저의'.split())
nativeForms=forms|native|pronouns
bareForms=nativeForms|bareExtra
for w,items in sorted(groups.items()):
 choices=sorted(items.values(),key=lambda t:(-t[2],t[-1]!='kr',t[0]))
 isstd=all(t[-1]=='std' for t in choices)
 if w in exclude or (isstd and (w in nativeForms or (len(w)==2 and choices[0][2]<6))):
  only.append(w)
 elif w in bareForms and len(w)<=3:
  bare.append(w)
 seen=Counter(c for _,_,_,cues,_ in choices for c in set(cues))
 rows=[]
 for h,g,f,cues,src in choices:
  row=[h,g]
  if len(choices)>1:
   useful=[x for x in cues if seen[x]==1 and not x.endswith(('하다','되다','있다'))]
   if useful:row.append(useful[:10])
  rows.append(row)
 extra[w]=rows
# Preserve whole native tokens (e.g. 고양이, 배우다) before interpreting a final
# syllable as a case particle. Keep only surfaces with a possible noun prefix.
keys=base|set(extra)
unbroken=sorted(w for w in nativeForms if w not in keys and any(w[:i] in keys for i in range(2,len(w))))
out={'entries':extra,'whole':unbroken,'only':only,'bare':bare,'pronouns':sorted((pronouns & (base|set(extra)))-{'조기'})}
(school/'data/general.json').write_text(json.dumps(out,ensure_ascii=False,separators=(',',':'))+'\n')
print('existing',len(base),'supplement',len(extra),'total',len(base)+len(extra),'multi',sum(len(r)>1 for r in extra.values()),'lookup only',len(only),'bare guard',len(bare),'pronouns',out['pronouns'])
