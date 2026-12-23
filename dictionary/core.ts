export { recommend,terms } from './src/school/recommend'
export { profile } from './src/school/context22'
export { part } from './src/school/index'
import {canRead as rawRead} from './src/school/general'
import {edition} from './src/school/edition24'
export const canRead=(w:string,s:string,t:string,i:number,j:number)=>!edition.add[w]?.[5]&&rawRead(w,s,t,i,j)
