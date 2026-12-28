# 색 표에 없던 글자: 훈과 (같은 음에서) 차례
S='''인鄰:이웃 린鄰:이웃 호濠:해자 구邱:언덕 울蔚:고을 이름 상湘:강 이름 진晉:나라 이름 요遼:멀 량涼:서늘할 진秦:나라 이름 연鰱:연어 정穽:함정 송宋:나라 이름 순諄:타이를 량倆:재주 발渤:바다 이름 영伶:영리할 리俐:영리할 참嶄:높을 가迦:부처 이름 압鴨:오리 탈頉:탈날 파坡:언덕 섬蟾:두꺼비 이珥:귀고리 사泗:물 이름 근饉:흉년 들 양襄:도울 완莞:왕골 악嶽:큰 산 종蹤:자취 모牟:보리 라拏:붙잡을 나愞:약할 담憺:편안할 예醴:단술 지趾:발 방髣:비슷할 불髴:비슷할 희熙:빛날 심沈:성씨 예睿:슬기로울 여驪:검은 말 탄嘆:탄식할 해獬:해태 태豸:해태 미謎:수수께끼 비沘:물 이름 팍愎:괴팍할 퍅愎:괴팍할 괴槐:회화나무 국麴:누룩 부賻:부의 황滉:깊을 고敲:두드릴 삽霎:잠깐 오寤:깰 연姸:고울 합陜:땅 이름 초顦:야윌 췌顇:야윌 정釘:못 용鏞:쇠북 군窘:군색할 인靷:수레 끈 빈嚬:찡그릴 축蹙:찡그릴 봉琫:칼집 장식 량粱:기장 추鰍:미꾸라지 평萍:부평초 서絮:솜 견甄:질그릇 훤萱:원추리 규奎:별 이름 강僵:넘어질 변辮:땋을 몰歿:죽을 환桓:굳셀 효曉:새벽 겸歉:모자랄 나邏:돌아다닐 조祚:복 전顫:떨 춘椿:참죽나무 측廁:뒷간 견繭:고치 재齋:집 곽癨:급할 병 토兔:토끼 요窈:얌전할 송竦:두려워할 첨瞻:볼 별鼈:자라 감邯:땅 이름 장酲:숙취 형馨:향기 강羌:나라 이름 과瓜:오이 구晷:그림자 저杵:공이 명溟:바다 역礫:조약돌 력礫:조약돌 거契:나라 이름 금笒:대금 몽蒙:어두울 탐耽:즐길 돌突:갑자기 돈突:굴뚝 부阜:언덕 환煥:빛날 곽郭:성곽 장蔣:성씨 율慄:두려워할 준浚:깊을 유庾:곳집 부軾:수레 필弼:도울 준儁:뛰어날 위瑋:옥 이름 관瓘:옥 이름 우祐:도울 돌乭:돌 설卨:사람 이름'''
import re,json
NEW={}
for m in re.finditer(r'([가-힣])([\u3400-\u9fff\uf900-\ufaff]):([^:]+?)(?= [가-힣][\u3400-\u9fff\uf900-\ufaff]:|$)',S):NEW[m.group(1)+m.group(2)]=m.group(3)
if __name__=='__main__':
    # 소리가 바뀐 글자(숫자의 숫, 횟수의 횟)는 본래 소리의 색을 쓴다
    inv=json.load(open('inv.json'));std=json.load(open('std_ok.json'));pairs=json.load(open('pairs.json'))
    have={s+r[0]:(r[1],r[3]) for s,rs in pairs.items() for r in rs}
    by={}
    for k,v in have.items():by.setdefault(k[1],[]).append(k)
    cnt={s:max(r[3] for r in rs) for s,rs in pairs.items()}
    out={};lost=set()
    def add(w,h):
        for c,x in zip(w,h):
            k=c+x
            if x=='·' or k in have or k in out:continue
            # 첫소리·끝소리만 바뀐 것부터
            cs=by.get(x,[]);cs=sorted(cs,key=lambda q:((ord(q[0])-0xac00)//28!=(ord(c)-0xac00)//28,((ord(q[0])-0xac00)//28)%21!=((ord(c)-0xac00)//28)%21))
            if k in NEW:out[k]=[NEW[k],min(10,cnt.get(c,0)+1)]
            elif cs:out[k]=[have[cs[0]][0],have[cs[0]][1]]
            else:lost.add(k)
    for w,d in inv.items():
        for h in d:
            if h:add(w,h)
    for w,v in std.items():add(w,v[0])
    json.dump(out,open('newpairs.json','w'),ensure_ascii=False);print('색을 더한 글자',len(out),'아직 없는 글자',len(lost),''.join(sorted(lost))[:400])
