# 일본·중국 글에서 온 한자 꼴을 우리 사전의 꼴로 맞춘다
import json,pickle
V=json.load(open('vocab_all.json'));I=json.load(open('../w10/inv.json'))
P=[x.split() for x in '''훈련 訓練 訓鍊|연합 連合 聯合|연방 連邦 聯邦|연맹 連盟 聯盟|연립 連立 聯立|연대 連隊 聯隊|기념 記念 紀念|제어 制禦 制御|제작 制作 製作|마약 麻藥 痲藥|마취 麻醉 痲醉|영양 榮養 營養|편집 編集 編輯|체계 體係 體系|계통 係統 系統|신경계 神經係 神經系|기부 寄付 寄附|특집 特集 特輯|주기 周期 週期|주말 周末 週末|장편 長編 長篇|단편 短編 短篇|종로 鐘路 鍾路|반란 反亂 叛亂|부착 付着 附着|부가 付加 附加|부록 付錄 附錄|부여 付與 附與|부근 付近 附近|첨부 添付 添附|약탈 略奪 掠奪|고용률 雇用率 雇傭率|자매 姉妹 姊妹|판무 瓣務 辦務|근린 近隣 近鄰|용암 溶岩 鎔巖|용암 溶巖 鎔巖|용접 溶接 鎔接|제조 制造 製造|청량 淸凉 淸涼|환경 還境 環境|대기기간 待期期間 待機期間|예언자 預言者 豫言者|외편 外編 外篇|선동 扇動 煽動|심문 尋問 審問|식욕 食欲 食慾|성욕 性欲 性慾|변리사 辯理士 辨理士|연탄 練炭 煉炭|화염 火炎 火焰|신랑 新郎 新郞|공익 共益 公益|단편동화 短編動畵 短篇童話|단편동화 短篇動畵 短篇童話|예산 預算 豫算|예측 預測 豫測|예약 預約 豫約|식민 殖民 植民|순회 巡回 巡廻|기록 紀錄 記錄|풍운 風云 風雲|도립 都立 道立|숙련 熟練 熟鍊|전몰 戰沒 戰歿|보조치료 輔助治療 補助治療|전송량 轉送量 傳送量|정년 定年 停年|토사 土砂 土沙|가동상태 可動狀態 稼動狀態|암 岩 巖'''.split('|')]
RICE=set('흑미 미곡종합처리장 공공비축미곡 미원면 미성동 저가미 리미니 미리암'.split())
HAND={'한씨':'韓氏','서씨':'徐氏','양강':'兩強','여초':'女超','분동':'分銅','낙진':'落塵'}
DROP='기철'.split()
def fix(w,h):
    if len(w)!=len(h):return h
    for s,a,b in P:
        i=w.find(s)
        while i>=0:
            if h[i:i+len(a)]==a:h=h[:i]+b+h[i+len(a):]
            i=w.find(s,i+1)
    if '米' in h and w not in RICE:h=''.join('美' if c=='米' and w[i]=='미' else c for i,c in enumerate(h))
    return h
n=0;log=[]
for w in DROP:V.pop(w,None);I.pop(w,None)
for w,v in V.items():
    q=HAND.get(w) or fix(w,v[0])
    if q!=v[0]:log.append((w,v[0],q));v[0]=q
m=0
for w,d in I.items():
    if w in HAND and w in V:I[w]={HAND[w]:next(iter(d.values()))};m+=1;continue
    if w not in V:continue
    e={}
    for h,x in d.items():
        q=fix(w,h) if h else h
        if q!=h:m+=1
        if q in e:continue
        e[q]=x
    I[w]=e
print(len(log),m,log[:12])
json.dump(V,open('vocab_all.json','w'),ensure_ascii=False);json.dump(I,open('../w10/inv.json','w'),ensure_ascii=False)
