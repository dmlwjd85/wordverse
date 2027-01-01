// A contextual display label never changes a published grade or a discovery ID.
export function wordHun(key:string,hun:string,origin?:string){
  // Keep the same sound, identity and colour. Narrow only the reviewed gloss.
  if (origin) {
    if (key==='박薄' && hun==='얇을' && /肉薄/.test(origin)) return /肉薄戰|肉薄戦/.test(origin)?'맞붙을':'다가설'
    if (key==='육肉' && hun==='고기' && /肉薄|肉搏|肉體|筋肉/.test(origin)) return /筋肉/.test(origin)?'살':'몸'
    if (key==='금金' && hun==='쇠' && /稅金|現金|預金|貯金|代金|金額|送金|入金|出金|賃金|料金|資金|基金|年金|獎學金|罰金|賞金/.test(origin)) return '돈'
    if (key==='금金' && hun==='쇠' && /黃金|純金|金箔|金銀/.test(origin)) return '금'
    if (key==='박搏' && hun==='뛸' && /肉搏|搏鬪|搏鬥|搏闘|搏擊/.test(origin)) return '맞붙을'
    if (key==='박拍' && hun==='손뼉 칠' && /拍子|拍節/.test(origin)) return '박자'
    if (key==='고故' && hun==='까닭' && /故鄕|故郷|故國|故宮|故友/.test(origin)) return '옛'
    if (key==='고故' && hun==='까닭' && /事故/.test(origin)) return '일'
    if (key==='염炎' && hun.startsWith('염증(') && /火炎|炎天|暴炎/.test(origin)) return '불길'
    if (key==='절切' && hun==='자를' && /適切|親切|懇切|切實|切迫|切要/.test(origin)) return /適切/.test(origin)?'알맞을':/親切/.test(origin)?'정성스러울':'간절할'
    if (key==='공公' && hun==='공변될(공평할)' && /公共|公園|公立|公用|公衆|公安|公有|公益|公費|公道/.test(origin)) return '공공'
    if (key==='리利' && hun==='이로울' && /銳利|利刃|鋒利/.test(origin)) return '날카로울'
    if (key==='전電' && hun==='전기' && /雷電|電光/.test(origin)) return '번개'
    if (key==='장章' && hun==='글' && /勳章|徽章/.test(origin)) return '표시'
  }
  return key==='리利' && origin && /(?:有利|不利|便利|權利|勝利|利益|利子|利率|金利|福利|營利|利害|利潤|利得|利息|水利|利點|利器|利便|利己|利他)/u.test(origin) ? '이로울'
    : key==='구球' && origin && /(?:地球|球體|足球|野球|蹴球|球技|排球|籠球|卓球|眼球|半球|球場|球員)/u.test(origin) ? '공'
    : key==='후候' && origin && /(?:氣候|天候|徵候|症候)/u.test(origin) ? '기후'
    : key==='사射' && origin && /(?:反射|放射|發射|投射|入射|照射|射擊)/u.test(origin) ? '쏠'
    : key==='과科' && origin && /(?:學科|科學|教科|科目|學校|學問|外科|內科|醫科|科書)/u.test(origin) ? '과목'
    : key==='연然' && hun==='불사를' ? '그럴'
    : key==='비備' && hun==='깆출' ? '갖출'
    : key==='순瞬' && hun==='눈 깜작일' ? '눈 깜짝일' : hun
}
