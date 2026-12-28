import json,re,sys,os
sys.path.insert(0,'/home/claude/eval/work');os.chdir('/home/claude/eval/work')
from inv import norm as _norm
def norm(w,h):return _norm(w,''.join(a if b=='·' else b for a,b in zip(w,h)) if len(w)==len(h) else h)
N=json.load(open('/home/claude/eval/ten/need_words.json'))
FIX=dict(원격수업='遠隔授業',지성피부='脂性皮膚',특수교사='特殊敎師',열섬현상='熱·現象',전자복권='電子福券',감염예방='感染豫防',이상거래='異常去來',격리기간='隔離期間',공동체의식='共同體意識',가공시설='加工施設',정규과정='正規課程',박사과정생='博士課程生',석사과정생='碩士課程生',노화현상='老化現象',주력산업='主力産業',신장내과='腎臟內科',공무수행='公務遂行',가시성='可視性',신사동='新沙洞',이씨='李氏',정씨='鄭氏',강씨='姜氏',임씨='林氏',고정형='固定型',이동형='移動型',연구과='硏究科',환율='',임대의무기간='賃貸義務期間',거주의무기간='居住義務期間',전매제한기간='轉賣制限期間',중급과정='中級課程',집중과정='集中課程',석박사통합과정='碩博士統合課程',저온현상='低溫現象',심장박동기='心臟搏動器',영업부문장='營業部門長',건강사정='健康査定',공동정부='共同政府',부하검사='負荷檢査',정신교육='精神敎育',자위소방대='自衛消防隊',발행분='發行分',일반교회='一般敎會',수기요법='',일자바지='',진언종='眞言宗',완전충전='完全充電',총수량='總數量',공급기관='供給機關',고위험성='高危險性',정형식='定型式',초저온='超低溫',경상기술료='經常技術料')
DROP=set('대장주 수행업무 공동관 이형성 이동국 강경화 안마방 상간녀 수기요법 일자바지 일반지도 장고도 동도리 무수리 대가리 사오리 두마리 태리 배정고 물신화 건강사정 대경중기청 공동합의 정형식 신성대 경상자 결석증 과정생 분산원장기술 수상돌기 선지원 유산지 이상자 조정장 사시도 이원권 조위금 소대장질 이수역 백가지 무기자차 내일동 국가정 실장정'.split())
NOG=set('국민의힘 민주당 새누리당 한나라당 공화당 정의당 바른미래당 녹색당 신한국당 열린우리당 자민당 대통합민주신당 자유한국당 더불어민주당 국민의당 새정치민주연합 통합민주당 민중당 진보당 미래통합당'.split())
out={}
bad=[]
for w,v in N.items():
    if w in DROP:continue
    h=v[0];g=v[1]
    if FIX.get(w):
        h2,b=norm(w,FIX[w])
        if h2 is None or b:bad.append((w,FIX[w],h2,b));continue
        if h2!=h:h=h2;g=''
    elif w in FIX:continue
    else:
        h2,b=norm(w,h)
        if h2 is None:bad.append((w,h));continue
        h=h2
    out[w]=[h,g,v[2],v[3]]
print(len(out),'문제',bad[:40])
gl=lambda g:re.sub(r'\s+',' ',re.sub('<[^>]+>','',g)).strip()
tot=0
for w,v in out.items():
    g=gl(v[1])
    if len(w)>=4 and v[3]=='아는 말로 나뉨' or len(w)>=6:g=''
    if len(g)>64:
        c=g[:64];p=max(c.rfind('. '),c.rfind('.'));g=c[:p+1] if p>20 else c[:63].rstrip()+'…'
    if w in NOG:g=''
    v[1]=g;tot+=len(json.dumps([[v[0],g]],ensure_ascii=False).encode())+len(w)*3+4
print('더할 말',len(out),'크기',round(tot/1e6,2),'MB','풀이 있는 것',sum(1 for v in out.values() if v[1]))
json.dump(out,open('/home/claude/eval/ten/vocab_final.json','w'),ensure_ascii=False)
