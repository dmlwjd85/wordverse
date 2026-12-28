# 한 글자 말의 뜻 목록. 꼬리표: n 이름씨, u 세는 말(수 뒤), b 매인 이름씨, m 매김씨(띄어 쓰는 앞말), r 수, p 이름
# '-' 는 순우리말(칠하지 않는다)
SPEC='''
각 角:n 各:m
간 間:b 肝:n -:n
갑 匣:nu 甲:n
강 江:n
개 個:u -:n
객 客:n
건 件:ub
검 劍:n
겁 怯:n
격 格:nb
겸 兼:b
계 契:n 計:n
고 故:m
곡 曲:nu
공 功:n 公:n 空:n -:n
과 科:n 課:n
관 管:n 棺:n 冠:n
광 光:n -:n
구 球:n 區:nu 句:n 具:u 九:r 舊:m
군 軍:n 郡:n 君:b
굴 窟:n -:n
궁 宮:n 弓:n
권 卷:u
균 菌:n
귤 橘:n
극 極:n 劇:n
근 斤:u 近:m
금 金:n -:n
급 級:nb
기 氣:n 旗:n 期:u 基:u
난 亂:n 蘭:n 欄:n
남 南:n 男:n -:n
내 內:b -:nm
년 年:u
노 櫓:n
녹 綠:n
뇌 腦:n
능 陵:n
단 段:nu 單:m 但:m 壇:n -:n
답 答:n
당 黨:n 糖:n 當:m 唐:p
대 代:un 臺:u 對:b 大:n -:nu
댁 宅:n
덕 德:n
도 度:u 道:n -:n
독 毒:n -:n
동 東:n 洞:n 銅:n 棟:u 同:m
득 得:n
등 等:bu 燈:n -:n
량 輛:u
리 里:u 理:b
막 膜:n 幕:nu -:m
만 萬:r 灣:n 滿:m -:b
말 末:b -:n
망 網:n 望:n
매 每:m 枚:u -:n
맥 脈:n
면 面:nu 綿:n 麵:n
명 名:u 命:n 明:p
묘 墓:n 妙:n
무 無:nu 武:n -:n
문 門:n 文:n 問:u
미 美:n
박 泊:u -:n
반 半:n 班:nu
발 發:u -:n
방 房:n 放:u
배 倍:nu 杯:u -:n
백 百:r 白:n
번 番:u
벌 罰:n -:nu
법 法:nb
벽 壁:n
변 邊:n 便:n 變:n
별 別:m -:n
병 病:n 甁:nu
보 洑:n 步:u -:n
복 福:n
본 本:mn
봉 峰:n 棒:n 封:u 鳳:n
부 部:nu 富:n
북 北:n -:n
분 分:u 粉:n 憤:n -:bu
비 比:n 碑:n 費:n -:n
사 四:r 死:n 私:n
산 山:n 酸:n
삼 三:r 蔘:n
상 賞:n 床:n 像:n 上:bn 相:n 喪:n
색 色:n
생 生:n
서 西:n 署:n -:m
석 席:u -:m
선 線:nu 善:n 先:n 選:u -:n
설 說:n -:n
성 城:n 性:n 姓:n 聖:m -:n
세 歲:u 世:u 勢:n 貰:n -:m
소 小:n -:n
손 孫:n -:n
송 宋:p
수 數:nm 手:nu 水:n 首:u 壽:n 繡:n -:b
순 順:b 純:m 筍:n
승 勝:nu 僧:n
시 時:ub 詩:n 市:n -:n
식 式:nb
신 神:n 新:m -:n
실 室:u 失:n 實:m -:n
심 心:n
십 十:r
쌍 雙:nu
씨 氏:b -:n
악 惡:n -:n
안 案:n -:nm
암 癌:n -:n
압 壓:n
액 液:n 額:n
약 藥:n 約:m -:n
양 量:n 羊:n 陽:n 兩:m 孃:b -:b
억 億:r
업 業:n
여 女:n
역 驛:n 役:n 逆:n
연 年:m 鳶:n 蓮:n 緣:n 聯:nu
열 熱:n 列:nu -:rm
염 鹽:n
영 零:n 靈:n -:m
예 例:n 禮:n -:n
오 五:r 吳:p
옥 玉:n 獄:n
왕 王:n
외 外:b
욕 辱:n
용 龍:n -:n
우 右:n
운 運:n 韻:n
원 圓:n 元:p 願:n -:u
월 月:un
위 胃:n 位:u 魏:p -:n
육 六:r
은 銀:n
음 音:n 陰:n -:m
읍 邑:n
의 義:n
이 二:r -:nmb
인 人:nu 仁:n
일 日:u 一:r -:n
자 字:nu 者:b -:nb
작 作:n
잔 盞:nu
장 章:nu 場:n 長:n 張:u 腸:n 醬:n 欌:n
적 敵:n -:b
전 前:nbm 全:m 煎:n 錢:u 殿:n -:m
절 節:nu -:n
점 點:nu 占:n
정 情:n 正:n 錠:u -:nm
제 第:m 諸:m 祭:n -:m
조 兆:r 組:nu 條:u 調:nb -:n
족 足:n
종 鐘:n 種:nu -:n
좌 左:n
죄 罪:n
주 週:nu 主:nm 株:nu 州:n 註:n 周:p
죽 粥:n -:m
중 中:nb -:n
즙 汁:n
직 職:n
진 陣:n 津:n 秦:p 晉:p
질 質:n
차 車:n 差:n 次:ub -:n
창 窓:n 槍:n
책 冊:n
처 妻:n 處:b
척 隻:u 尺:u -:b
천 千:r -:n
철 鐵:n -:n
청 請:n 淸:p
체 體:n -:nb
초 秒:u 初:b 醋:n -:n
촌 村:n 寸:u
총 銃:n 總:m
추 錘:n
축 軸:n
충 忠:n 蟲:n
측 側:nb
층 層:nu
칠 七:r 漆:n
침 鍼:n -:n
타 他:m 打:u
탄 彈:nu
탑 塔:n
탕 湯:n
통 桶:nu 通:u -:nb
파 派:n -:n
판 板:n 版:n -:nu
팔 八:r -:n
패 牌:n 敗:nu
편 便:nb 篇:u 編:n
평 坪:u 評:n
폐 肺:n 弊:n
폭 幅:n
표 表:n 票:nu 標:n
피 -:n
하 下:n
학 鶴:n
한 限:nb 恨:n 漢:p 韓:p -:m
할 割:u
함 函:n
합 合:n
항 項:n
해 害:n -:n
핵 核:n
행 行:nu
향 香:n
현 現:m 縣:n 弦:n
형 兄:n 刑:n 型:n
호 號:un 弧:n 戶:u
혹 或:m -:n
혼 魂:n
화 火:n 禍:n
황 黃:n
회 回:u 會:n 膾:n
획 劃:n
효 孝:n
후 後:nb -:m
흥 興:n
'''
def load():
    out={}
    for l in SPEC.strip().split('\n'):
        x,*r=l.split()
        out[x]=[(v.split(':')[0].replace('-',''),v.split(':')[1]) for v in r]
    return out
if __name__=='__main__':
    import json,collections
    from inv import fit
    S=load();n=0
    for x,ss in S.items():
        for h,t in ss:
            if h:
                n+=1
                f=fit(x,h)
                if f is None:print('색 없음',x,h)
                elif f!=h:print('이체자',x,h,'→',f)
    print(len(S),n)
