# 뜻 목록: 낱말 → {한자:[뜻풀이, 품사들, 수준, 출처]}  ('' 는 순우리말·외래어)
import json,re,collections
from inv import *
from singles_spec import load
st_need=set()
inv=collections.OrderedDict()
def add(w,h,g,p='',lv='',src=''):
    d=inv.setdefault(w,{})
    if h in d:
        if p and p not in d[h][1]:d[h][1].append(p)
        rk={'초급':0,'중급':1,'고급':2,'없음':3,'':4}
        if lv and rk.get(lv,4)<rk.get(d[h][2],4):d[h][2]=lv
        if src and src not in d[h][3]:d[h][3]+=src
        return
    d[h]=[g,[p] if p else [],lv or '',src]
for w,s in terms.items():
    for h,t,g in s:add(w,h,g,'','','T')
SUF=re.compile(r'(하다|되다|시키다|스럽다|롭다|(?<=..)당하다|(?<=..)받다|히)$')
verb1=collections.defaultdict(dict)     # 구하다 → {求:..., 救:...}
nat=collections.defaultdict(list)
alias=collections.defaultdict(dict)
KR=[json.loads(l) for l in open('kr.jsonl')]
def choose(w,alts):
    """여러 표기 가운데 하나를 대표로 고르고 나머지는 같은 뜻으로 적어 둔다"""
    alts=[a for a in alts if a[0] and a[0].replace('·','')]
    if not alts:return None
    have=[a[0] for a in alts if a[0] in inv.get(w,{})] or [alias[w][a[0]] for a in alts if a[0] in alias.get(w,{})]
    h=have[0] if have else min(alts,key=lambda a:a[1])[0]
    for a in alts:
        if a[0]!=h and a[0] not in inv.get(w,{}):alias[w][a[0]]=h
    return h
for step in (0,1):
    for e in KR:
        w=e['w']
        if not w or e['u']!='단어' or not re.fullmatch('[가-힣]+',w):continue
        g=e['s'][0]['d'] if e['s'] else ''
        o=e['h'];p=e['p']
        m=SUF.search(w) if not re.search(r'^.당하다$',w) else re.search('하다$',w)
        der=bool(m and p in('동사','형용사','부사') and len(w)>len(m.group(0)))
        if H.search(o or ''):
            if der!=bool(step):continue
            alts=[norm(w,a) for a in re.split(r'[/,]',o)];alts=[a for a in alts if a[0]]
            if not alts:continue
            if not der:
                h=choose(w,alts)
                if h and len(w)>1:add(w,h,g,p,e['lv'],'K')
                continue
            b=w[:m.start()]
            if len(b)>=2:
                hb=choose(b,[(a[0][:len(b)],a[1]) for a in alts])
                if hb:add(b,hb,g if hb not in inv.get(b,{}) else '',p,e['lv'],'k')
            elif alts[0][0][0]!='·' and m.group(0) in('하다','되다','시키다','히'):
                hb=min(alts,key=lambda a:a[1])[0][0]
                verb1[b].setdefault(hb,[g,[],e['lv']]);verb1[b][hb][1].append(m.group(0))
            if len(w)>1 and (p=='부사' or m.group(0) in('스럽다','롭다')):
                h=choose(w,alts)
                if h:add(w,h,g,p,e['lv'],'K')
        elif not step and p in('명사','의존 명사','부사','대명사','관형사','감탄사','수사','동사','형용사') and e['lv']:
            nat[w].append((g,p,e['lv']))
from extra_senses import P,G1
for w,rs in P.items():
    for h,g,k in rs:
        if not h.replace('·',''):continue
        if len(h)!=len(w):print('길이',w,h);continue
        f,bad=norm(w,''.join(b if b!='·' else a for a,b in zip(w,h)))
        if f is None:print('길이',w,h);continue
        add(w,f,g,k,'','P' if k!='인물' else 'M')
# 순우리말·외래어와 모양이 같은 말
n0=0
from native_share import NOTNATIVE
for w,rs in nat.items():
    if w in inv and w not in NOTNATIVE:
        for g,p,lv in rs:add(w,'',g,p,lv,'N')
        n0+=1
# 한 글자 말
one={}
S=load()
krd=collections.defaultdict(list)
for l in open('kr.jsonl'):
    e=json.loads(l)
    if e['w'] and len(e['w'])==1 and e['u']=='단어':krd[e['w']].append(e)
for x,ss in S.items():
    d={}
    for h,t in ss:
        g=''
        for e in krd.get(x,[]):
            al=[norm(x,a)[0] for a in re.split(r'[/,]',re.sub('<[^>]+>','',e['h'] or ''))] if e['h'] else ['']
            if h in al and e['s']:
                g=e['s'][0]['d'];break
        d[h]=[g or G1.get(x+h,''),t]
    one[x]=d
json.dump(inv,open('inv.json','w'),ensure_ascii=False)
json.dump(one,open('one_inv.json','w'),ensure_ascii=False)
json.dump(alias,open('alias.json','w'),ensure_ascii=False)
json.dump(verb1,open('verb1.json','w'),ensure_ascii=False)
print('낱말',len(inv),'뜻 둘 이상',sum(1 for d in inv.values() if len(d)>1),'순우리말 겹침',n0)
print('한 글자+하다',len(verb1),{k:list(v) for k,v in list(verb1.items())[:200]})
print('풀이 없는 한 글자 뜻',[x+(h or '-') for x,d in one.items() for h,v in d.items() if h and not v[0]])
