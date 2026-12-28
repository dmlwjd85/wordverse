// Read body text only. Scripts, macros, embedded files and external targets are never opened.
'use strict'
importScripts('local/cfb.js','local/fflate.js')
const max=24*1024*1024
let remaining=max
const sizeError='본문 압축을 풀면 24MB를 넘습니다. 문서를 나눠 열어 주세요.'
function reserve(size){
  if(!Number.isSafeInteger(size)||size<0||(remaining-=size)<0)throw Error(sizeError)
}
const view=a=>new DataView(a.buffer,a.byteOffset,a.byteLength)
async function inflate(bytes) {
  // Many HWP writers append a trailer after the raw deflate stream.
  const parts=[]
  const stream=new fflate.Inflate(chunk=>{reserve(chunk.length);parts.push(chunk)})
  for(let i=0;i<bytes.length;i+=2048)stream.push(bytes.subarray(i,i+2048),i+2048>=bytes.length)
  return new Uint8Array(await new Blob(parts).arrayBuffer())
}
function para(data) {
  let s='',start=0
  const v=view(data),decoder=new TextDecoder('utf-16le')
  for(let i=0;i+1<data.length;){
    const c=v.getUint16(i,true)
    if(c>=32){i+=2;continue}
    s+=decoder.decode(data.subarray(start,i))
    if(c===9)s+='\t'
    if(c===10)s+='\n'
    if(c===24)s+='-'
    if(c===30||c===31)s+=' '
    // Extended and inline controls occupy eight UTF-16 code units including the code.
    i+=(c>=1&&c<=9||c===11||c===12||c>=14&&c<=23)?16:2
    start=i
  }
  return s+decoder.decode(data.subarray(start))
}
function records(data) {
  const v=view(data),lines=[]
  for(let i=0;i+4<=data.length;){
    const head=v.getUint32(i,true);i+=4
    let n=head>>>20
    if(n===4095){n=v.getUint32(i,true);i+=4}
    if(n>data.length-i)throw Error('한글 본문이 잘리거나 손상됐습니다.')
    if((head&1023)===67)lines.push(para(data.subarray(i,i+n)))
    i+=n
  }
  return lines.join('\n')
}
async function hwp(bytes) {
  if(bytes[0]!==208||bytes[1]!==207)throw Error('HWP 5 형식이 아닙니다. 한글에서 HWPX로 저장해 주세요.')
  const cf=CFB.read(bytes,{type:'array'})
  const files=cf.FullPaths.map((path,i)=>({path,bytes:cf.FileIndex[i].content}))
  const header=new Uint8Array(files.find(x=>/\/FileHeader$/i.test(x.path))?.bytes)
  if(!header||new TextDecoder().decode(header.slice(0,17))!=='HWP Document File'||header[35]!==5)
    throw Error('한글 5 형식의 문서만 읽을 수 있습니다. HWPX로 저장해 주세요.')
  const flags=view(header).getUint32(36,true)
  if(flags&(2|4|16|256|1024))throw Error('암호·배포용·보안 한글 문서는 열 수 없습니다.')
  const sections=files.filter(x=>/\/BodyText\/Section\d+$/i.test(x.path))
    .sort((a,b)=>a.path.localeCompare(b.path,'en',{numeric:true}))
  if(!sections.length||sections.length>1024)throw Error('한글 문서의 본문 구역을 확인할 수 없습니다.')
  const result=[]
  for(const item of sections){
    const section=new Uint8Array(item.bytes)
    if(!(flags&1))reserve(section.length)
    result.push(records(flags&1?await inflate(section):section))
  }
  return {text:result.join('\n\n')}
}
function hwpx(bytes) {
  if(bytes[0]!==80||bytes[1]!==75)throw Error('HWPX 문서의 압축 형식을 확인해 주세요.')
  let count=0
  const entries=fflate.unzipSync(bytes,{filter:e=>{
    if(!/^Contents\/section\d+\.xml$/i.test(e.name))return false
    if(++count>1024||e.originalSize===0)throw Error('본문 구역을 확인할 수 없습니다.')
    reserve(e.originalSize)
    return true
  }})
  const names=Object.keys(entries).sort((a,b)=>a.localeCompare(b,'en',{numeric:true}))
  if(!names.length)throw Error('한글 본문이 없습니다. 보안 문서이거나 다른 파일 형식일 수 있습니다.')
  const xml=names.map(k=>{
    const a=entries[k]
    const s=new TextDecoder(a[0]===255?'utf-16le':'utf-8',{fatal:true}).decode(a)
    if(/<!DOCTYPE|<!ENTITY/i.test(s))throw Error('외부 XML 선언이 있는 문서는 열 수 없습니다.')
    return s
  })
  return {xml}
}
onmessage=async({data})=>{
  try {
    const bytes=new Uint8Array(data.buffer)
    postMessage(data.kind==='hwp'?await hwp(bytes):hwpx(bytes))
  }catch(e){
    postMessage({error:/[가-힣]/.test(e.message)?e.message:'한글 문서가 손상됐거나 지원하지 않는 형식입니다.'})
  }
}
