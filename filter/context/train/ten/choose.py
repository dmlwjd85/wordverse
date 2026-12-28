import json,re,collections,random
L={r[0]:r for r in json.load(open('need_tails.json'))};N=json.load(open('need_words2.json'))
inv=json.load(open('/home/claude/eval/w10/inv.json'));old=json.load(open('/home/claude/eval/w10/inv_180.json'));std=json.load(open('/home/claude/eval/w10/std_ok.json'));ext=json.load(open('/home/claude/eval/w10/terms_ext.json'))
rt=json.load(open('/home/claude/eval/w10/rt.json'))
TA=set(t[0] for t in json.load(open('/home/claude/eval/w10/tails.json'))[:3010])
nat=set()
for l in open('/home/claude/eval/work/kr.jsonl'):
    e=json.loads(l)
    if e['w']:nat.add(e['w'])
known=lambda w:w in old or w in std or w in ext or w in nat
JO=set('의 을 를 이 가 은 는 에 로 으로 도 만 과 와 에서 에는 에도 에서는 까지 부터 이나 나 이며 이고 이다 입니다 인 일 임 이라 이라는 라는 이라고 라고 들 들이 들은 들을 들의 에게 처럼 보다 마다 별 별로 간 등 및 이었다 였다 이었습니다 라 이란 란 랑 하고 께서 님'.split())
VEND=set('하해한할함합했')
def conflict(w):
    r=L.get(w)
    if not r or r[1]<5:return 0
    n=r[1];c=w[-1];A=w[:-1];bad=0
    if not known(A):return 0
    for t,k in r[4]:
        if not t or t not in TA:continue
        x=c+t
        if t in JO and not(c in VEND or known(x[:2]) and len(x)>=2 and x[:2] not in('도의','의를') and t not in JO):continue
        if c in VEND or x in TA or known(x) or known(x[:2]) or known(x[:3]):bad+=k
    return bad/n
JL=set('가도로지인은는이을를과와의만에나고야라며면들간')
OK_LAST=set()
out={};drop=collections.defaultdict(list)
GEN=set('하해합한함할시적중후전내상외별간당측')      # 규칙으로 이미 읽는 뒷글자
BAD2=set('마신 다용 배지 마인 부회 신제 재방 분위 대야 미강 서복 고당 문흥 모두 강전 공관위원장'.split())
for w,v in N.items():
    mined=v[3]=='나란한 문장에서 찾음';A=w[:-1]
    if w in BAD2:drop['두 글자 뺌'].append(w);continue
    if mined:
        if len(w)>=3 and known(A) and (w[-1] in JL or w[-1] in GEN):drop['토씨·어미'].append(w);continue
        if len(w)>=4 and known(w[:-2]) and (w[-2:] in TA or re.match('하|되|시키|적인|적으',w[-2:])) and not known(w[-2:]):drop['토씨·어미2'].append(w);continue
        if L[w][2]<3:drop['드묾'].append(w);continue
    c=conflict(w)
    if c>(.12 if mined else .25):drop['딴 말의 앞부분'].append(f'{w}:{c:.2f}');continue
    r=L.get(w)
    if mined and r[1]>=8:
        T=dict(r[4]);sh=(T.get('',0)+sum(k for x,k in r[4] if x in JO))/r[1]
        if sh<.35:drop['토씨가 안 붙음'].append(f'{w}:{sh:.2f}');continue
    out[w]=v
print(len(out),collections.Counter('찾은' if v[3]=='나란한 문장에서 찾음' else '사전' for v in out.values()))
random.seed(6)
for k,v in drop.items():
    v.sort(key=lambda x:-L[x.split(':')[0]][1]);print('--',k,len(v),' '.join(v[:130]))
M=[w for w in out if out[w][3]=='나란한 문장에서 찾음'];M.sort(key=lambda w:-L[w][2]);print('찾은 것 가운데 잦은 것',' '.join(w+out[w][0] for w in M[:330]))
json.dump(out,open('chosen.json','w'),ensure_ascii=False)
