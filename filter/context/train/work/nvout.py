# 이름씨에 붙는 움직씨의 꼴을 만들어 읽기 자료로 낸다
import json,re
B=0xac00
CHO=lambda c:(ord(c)-B)//588;JUNG=lambda c:(ord(c)-B)%588//28;JONG=lambda c:(ord(c)-B)%28
def mk(c,j):return chr(ord(c)-JONG(c)+j)
def voc(c,v,j=0):return chr(B+CHO(c)*588+v*28+j)
N,L,M,P,SS=4,8,16,17,20
def forms(v):
    """끝 음절이 바뀐 꼴들 (나다 → 나 난 날 남 납 났)"""
    if v=='달다':return ['달아']                          # 연달아 (연다고 는 열다)
    v=v[:-1];h,c=v[:-1],v[-1]
    if v=='하':return ['하','한','할','함','합','해','했']
    if v.endswith('하'):return [h+x for x in('하','한','할','함','합','해','했')]
    if c in('롭','럽','겹','그럽'):                    # ㅂ 바뀜
        b=mk(c,0);return [v]+[h+b+x for x in('우','운','울','움','워','웠')]
    if v=='짓':return ['짓','지은','지을','지어','지었','지으']
    if v=='잇':return ['잇','이은','이을','이어','이었','이으']
    if v=='다르':return ['다르','다른','다를','다름','다릅','달라','달랐']
    if v=='부리':pass
    j=JONG(c)
    if j==0:
        out=[v]+[h+mk(c,x) for x in(N,L,M,P)]
        u=JUNG(c)
        if u in(0,1,4,5):out+=[h+mk(c,SS)]                      # ㅏ ㅐ ㅓ ㅔ
        elif u==20:out+=[h+voc(c,6),h+voc(c,6,SS)]               # ㅣ → ㅕ
        elif u==8:out+=[h+voc(c,9),h+voc(c,9,SS)]                # ㅗ → ㅘ
        elif u==13:out+=[h+voc(c,14),h+voc(c,14,SS)]             # ㅜ → ㅝ
        elif u==18:out+=[h+voc(c,4),h+voc(c,4,SS)]               # ㅡ → ㅓ
        return out
    if j==8:return [v,h+mk(c,0),h+mk(c,N),h+mk(c,P),h+mk(c,10)]  # ㄹ 떨어짐
    return [v]
ONE={'나다':'겁怯 광光 별別 병病 열熱 축縮 탐貪 혼魂 화火 별別','내다':'겁怯 광光 축縮 탐貪 혼魂 화火','치다':'점占 합合 해害','들다':'공功 병病 정情 편便',
 '없다':'맥脈 실實 한限 수數','주다':'겁怯 벌罰','보다':'욕辱','겹다':'정情 흥興 역逆','롭다':'의義 이利 해害','스럽다':'덕德 별別 복福 성聖 잡雜 죄罪 촌村 탐貪 한恨 상常',
 '먹다':'겁怯 욕辱','들이다':'공功 정情','찮다':'편便 당當','다르다':'별別 색色','받다':'본本 죄罪 벌罰','놓다':'수繡','지다':'각角','막히다':'기氣','죽다':'기氣','죽이다':'기氣','슬다':'녹綠',
 '갈다':'번番','서다':'벌罰','세우다':'벌罰','뜨다':'본本','많다':'수數','넓다':'폭幅','짓다':'죄罪','달다':'연連','잇다':'연連','함없다':'변變','떨어지다':'정情','풀이하다':'화火 분憤'}
pair=json.load(open('nv.json'))
KEEP='치다 지다 가다 오다 들다 차다 먹다 맞다 쩍다 찮다 같다 놓다 부리다 떨다 잡다 대다 보내다 궂다 겹다 주다 보다 넓다 다르다 나다 내다 짓다 들이다 거리다'.split()
two={}
for V in KEEP:
    for n in pair.get(V,{}):
        if len(n)>1:two.setdefault(V,[]).append(n)
BAD={'경치','사정','기성','수합','합수'}
V=sorted(set(ONE)|set(two))
nv=[]
for v in V:
    f=sorted(set(forms(v)),key=lambda x:(-len(x),x))
    nv.append(['|'.join(f),ONE.get(v,''),' '.join(sorted(n for n in two.get(v,[]) if n not in BAD))])
json.dump(nv,open('nvout.json','w'),ensure_ascii=False)
print(len(nv),sum(len(x[2].split()) for x in nv));[print(v,x) for v,x in zip(V,nv) if len(str(x))<230]
