# 더할 낱말을 정한다 → add_words.json  {낱말:[한자,풀이,빈도,까닭]}
import pickle,json,re,collections,sys,os
sys.path.insert(0,'/home/claude/eval/work');os.chdir('/home/claude/eval/work')
from inv import norm,H
rows=pickle.load(open('/home/claude/eval/ten/vrows.pkl','rb'))
inv=json.load(open('inv.json'));ext=json.load(open('terms_ext.json'));std=json.load(open('std_ok.json'))
nat=set()
for l in open('kr.jsonl'):
    e=json.loads(l)
    if e['w'] and e['lv'] and not H.search(e['h'] or ''):nat.add(e['w'])
def known(w):
    s={h for h in inv.get(w,{}) if h}|{v[0] for v in ext.get(w,[]) if v[0]}
    if w in std:s.add(std[w][0])
    return s
AF=dict()
for a,b in zip('적성화용장실기인자률율량력점면선각형식지비료품물부회원사군왕문탑산강관서법제소국도시읍면동리권금세액수심감증병약균체질층대급생명호차번판론학과계단당파족씨별편중후내간상하초말전어론주범령력액율실권인용','的性化用場室機人者率率量力點面線角形式紙費料品物部會員士軍王門塔山江館書法製所國度市邑面洞里權金稅額水心感症病藥菌體質層隊級生名號車番版論學科系團黨派族氏別便中後內間上下初末戰語論主犯領力液率室圈人用'):AF.setdefault(a,set()).add(b)
AF['장']|=set('長帳狀葬');AF['기']|=set('期器氣記');AF['부']|=set('部簿');AF['사']|=set('史社寺師事');AF['지']|=set('地誌指');AF['구']=set('區口具');AF['대']|=set('臺帶大');AF['관']|=set('官管觀');AF['서']|=set('署');AF['제']|=set('劑祭');AF['시']|=set('時');AF['도']|=set('圖島道');AF['원']|=set('院園願');AF['주']|=set('酒株');AF['전']|=set('展傳');AF['용']|=set('用');AF['식']|=set('食');AF['성']|=set('城');AF['군']|=set('郡群');AF['비']|=set('比碑');AF['가']=set('家歌價街');AF['로']=set('路爐');AF['노']=set('路');AF['교']=set('校橋敎');AF['책']=set('策冊');AF['집']=set('集');AF['경']=set('鏡經');AF['등']=set('燈等');AF['진']=set('陣');AF['해']=set('海');AF['호']|=set('湖');AF['암']=set('癌巖');AF['역']=set('驛役');AF['설']=set('說');AF['항']=set('港');AF['세']|=set('勢');AF['행']=set('行');AF['신']=set('神新');AF['양']=set('量洋');AF['열']=set('熱');AF['유']=set('油');AF['업']=set('業');AF['객']=set('客');AF['광']=set('鑛光');AF['극']=set('劇');AF['연']=set('宴');AF['상']|=set('賞像商床');AF['애']=set('愛');AF['간']|=set('館');AF['결']=set('決')
PR=dict(신='新',구='舊',대='大對',소='小',고='高',저='低',초='超初',미='未美',비='非',불='不',무='無',재='再',총='總',준='準',부='副不',최='最',전='全前',후='後',반='反半',친='親',탈='脫',다='多',주='主',본='本',타='他',피='被',항='抗',역='逆',순='純',남='南男',북='北',동='東同',서='西',여='女',양='兩洋',생='生',개='改個',현='現',원='原',외='外',내='內',중='中重',급='急',장='長',단='短單',폐='閉廢',헌='獻憲',농='農',수='水手',육='陸',해='海',공='公空',범='汎',핵='核',각='各',매='每')
def split(w,h):
    """아는 말들로 나뉘고 한자도 맞는지"""
    n=len(w)
    ok=[None]*(n+1);ok[0]=0
    for i in range(n):
        if ok[i] is None:continue
        for j in range(i+1,n+1):
            a,b=w[i:j],h[i:j]
            if j==i+1:
                good=i>0 and b in AF.get(a,()) or i==0 and b in PR.get(a,'') and n-1>=2
            else:good=b in known(a) or (set(b)=={'·'} and a in nat)
            if good:
                c=ok[i]+(1.6 if j==i+1 else 1)
                if ok[j] is None or c<ok[j]:ok[j]=c
    return ok[n]
PLACE=re.compile(r'(?:있는|속하는|딸린) (?:시|군|구|읍|면|동|리|도|섬|강|산|절|고개|호수|도시|나라)|특별시|광역시|도청|동부에|서부에|남부에|북부에|중부에|중앙에')

C=json.load(open('/home/claude/eval/ten/cands.json'));PT=collections.Counter();PS=collections.Counter()
for l in('ja','zh'):
    t,ss=json.load(open(f'/home/claude/eval/ten/parcheck_{l}.json'))
    for k,v in t.items():PT[k]+=v
    for k,v in ss.items():PS[k]+=v
NOUNISH={'NNG','NNP','XR','XPN','XSN','SL','NP','MAG'}
def odd(tags,n):
    """이름씨끼리 붙은 것이 아닌 읽기의 비율"""
    return sum(v for t,v in tags.items() if not set(t.split('+'))<=NOUNISH)/max(sum(tags.values()),1)
KEEP=set('만호'.split())
out={};why=collections.Counter();drop=collections.defaultdict(list)
for w,q,rate,n,plain,hs,E,tags in rows:
    if w in std or w in ext:continue
    if rate<.75 or q<6:continue
    tot=sum(E.values());cand=[h for h,v in hs.items() if v[3]==0]
    if not cand:drop['글자 색 없음'].append(w);continue
    od=odd(tags,n);T=PT.get(w,0)
    if od>.4 and w not in KEEP and not(len(w)>=4 and od<.7):drop['이름씨가 아님'].append(w);continue
    fresh=[h for h in cand if not hs[h][1]] or cand
    sc=lambda h:(E.get(h,0)+3*PS.get(w+'|'+h,0)/max(T,1)*min(T,30)/10,hs[h][2])
    best=max(cand,key=sc);e=E.get(best,0);share=e/max(tot,1);g=hs[best];cat=g[5];S=PS.get(w+'|'+best,0);pr=S/max(T,1)
    name=cat in('인명',) or re.search(r'\(\d{3,4}|호는 |본명은|태어난|배우\.|가수\.|정치가|소설가|시인\.',g[0])
    L=len(w);sp=split(w,best);r=None
    wrong=T>=20 and pr<.02 and e<4           # 나란한 문장에서 한 번도 그 한자로 나오지 않는다
    if L==2:
        if name:ok=e>=15 and share>=.85 and (T<20 or pr>=.1)
        elif T>=10:ok=pr>=.33 and S>=4 and (tot<4 or share>=.5) or e>=3 and share>=.6 and pr>=.1 or e>=10 and share>=.8 and pr>=.05 or e>=25 and share>=.85
        else:ok=e>=4 and share>=.7
        if ok and plain and not(pr>=.4 or e>=20 and share>=.9):ok=False
        if ok:r='두 글자'
        else:drop['두 글자 확인 못 함'].append(f'{w}{best}{e}/{tot},{S}/{T}');continue
    elif plain:
        if not wrong and (L>=4 and sp or L>=3 and e>=3 and share>=.8):r='겹침 확인'
    elif name:
        if e>=10 and share>=.85 and L==3:r='사람'
    elif wrong and L==3 and sp is None:drop['나란한 문장에 없음'].append(w+best);continue
    elif len(fresh)==1 or len(cand)==1:
        if sp is not None and not(wrong and sp>2.5):r='아는 말로 나뉨'
        elif e>=2 and share>=.6:r='한자 확인'
        elif T>=4 and pr>=.25:r='나란한 문장'
        elif L>=4 and not wrong:r='긴 말'
        elif L==3 and (cat=='지명' or PLACE.search(g[0])) and tags.get('NNP',0)>=.6*sum(tags.values()) and not(tot>=3 and share<.5):r='땅 이름'
        else:drop['세 글자 확인 못 함'].append(w+best)
    else:
        if e>=3 and share>=.7:r='여럿 가운데 확인'
        elif T>=5 and pr>=.3:r='여럿 가운데 확인'
        elif L>=3 and sum(split(w,h) is not None for h in cand)==1 and sp is not None:r='아는 말로 나뉨'
        else:drop['뜻이 여럿'].append(w)
    if r:out[w]=[best,g[0],q,r];why[r]+=1
print(len(out),why)
import random;random.seed(3);SHOW={'두 글자','사람'}
by=collections.defaultdict(list)
for w,v in out.items():by[v[3]].append(w)
for r,ws in by.items():print('==',r,len(ws),' '.join(w+out[w][0]+str(out[w][2]) for w in (ws if r in SHOW else random.sample(ws,min(40,len(ws))))))
for r,ws in drop.items():print('-- 뺌',r,len(ws),' '.join(random.sample(ws,min(50,len(ws)))))
json.dump(out,open('/home/claude/eval/ten/add_words.json','w'),ensure_ascii=False);json.dump(drop,open('/home/claude/eval/ten/drop_words.json','w'),ensure_ascii=False)
