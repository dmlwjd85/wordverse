// A contextual display label never changes a published grade or a discovery ID.
export function wordHun(key:string,hun:string,origin?:string){
  return key==='리利' && origin && /(?:有利|不利|便利|權利|勝利|利益|利子|利率|金利|福利|營利|利害|利潤|利得|利息|水利|利點|利器|利便|利己|利他)/u.test(origin) ? '이로울'
    : key==='구球' && origin && /(?:地球|球體|足球|野球|蹴球|球技|排球|籠球|卓球|眼球|半球|球場|球員)/u.test(origin) ? '공'
    : key==='후候' && origin && /(?:氣候|天候|徵候|症候)/u.test(origin) ? '기후'
    : key==='사射' && origin && /(?:反射|放射|發射|投射|入射|照射|射擊)/u.test(origin) ? '쏠'
    : key==='과科' && origin && /(?:學科|科學|教科|科目|學校|學問|外科|內科|醫科|科書)/u.test(origin) ? '과목'
    : key==='연然' && hun==='불사를' ? '그럴'
    : key==='비備' && hun==='깆출' ? '갖출'
    : key==='순瞬' && hun==='눈 깜작일' ? '눈 깜짝일' : hun
}
