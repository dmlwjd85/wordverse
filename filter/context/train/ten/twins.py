# 간체를 번체로 되돌리며 갈라진 글자(后·後, 御·禦 …)가 잘못 들어간 새 낱말 찾기
import json,collections
I=json.load(open('/home/claude/eval/w10/inv.json'));V=json.load(open('/home/claude/eval/ten/vocab_all.json'))
S='后後 里裏 云雲 余餘 谷穀 只隻 台臺颱檯 系係繫 干乾幹 制製 征徵 曲麴 斗鬥 丑醜 松鬆 面麵 千韆 沈瀋 咸鹹 借藉 致緻 朱硃 范範 升昇 准準 游遊 注註 并並倂 布佈 占佔 周週 采採彩 托託 志誌 豐丰 克剋 郁鬱 御禦 術朮 杰傑 葉叶 价價 僕仆 蜡蠟 臘腊 獲穫 復複覆 發髮 鐘鍾 盡儘 歷曆 匯彙 壇罈 當噹 獎奬 薑姜 沖衝 出齣 冬鼕 舍捨 簽籤 胡鬍 回迴 伙夥 杠槓 昆崑 仇讎 蒙濛矇 辟闢 才纔 表錶 別彆 卜蔔 儀仪 家傢 据據 凶兇 秋鞦 愿願 岳嶽 筑築 贊讚 奸姦 欲慾 灶竈 札劄 滷鹵 症癥 種种 塚冢 淒悽 局侷 扣釦 佑祐 唇脣 糊餬 券卷 決决 鑑鑒 眾衆 污汚 群羣 峰峯 啓啟 冊册 裡裏 祕秘 記紀 念唸 息熄 聯連 舖鋪 練鍊煉 訓訔 輯集 營榮 斷段 慧惠 智知 意義 燃然 附付 部府 機器 員院 師士'.split()
tw={}
for g in S:
    for c in g:tw.setdefault(c,set()).update(set(g)-{c})
old=collections.defaultdict(collections.Counter)
for w,d in I.items():
    if w in V:continue
    hs=[h for h in d if h and '·' not in h]
    if len(hs)>3:continue
    for h in hs:
        if len(h)!=len(w):continue
        for i in range(len(w)-1):old[w[i:i+2]][h[i:i+2]]+=1
R=[]
for w in V:
    h=V[w][0]
    if len(h)!=len(w):continue
    for i in range(len(w)):
        c=h[i]
        if c not in tw:continue
        for a,b in ((i-1,i+1),(i,i+2)):
            if a<0 or b>len(w):continue
            g=old.get(w[a:b])
            if not g:continue
            now=g[h[a:b]]
            for t in tw[c]:
                alt=h[a:b].replace(c,t)
                if g[alt]>=2*max(now,1) and g[alt]>=2:R.append((w,h,w[a:b],h[a:b]+str(now),alt+str(g[alt])))
seen=set()
for r in sorted(R,key=lambda r:(r[3],r[0])):
    if r[0] in seen:continue
    seen.add(r[0]);print(*r)
print(len(seen))
