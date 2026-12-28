'use strict'
const $=id=>document.getElementById(id)
let origin
try{
  const url=new URL(decodeURIComponent(location.hash.slice(1)))
  if(url.protocol==='https:')origin=url.origin
}catch{}
$('origin').textContent=origin||'주소를 확인하지 못했어요.'
$('allow').disabled=!origin
$('allow').onclick=async()=>{
  // Chrome shows its own confirmation. Nothing is granted by this page alone.
  const ok=await chrome.permissions.request({origins:[origin+'/*']}).catch(()=>false)
  if(ok){$('note').textContent='허용했어요. 수업 창으로 돌아가세요.';setTimeout(()=>close(),900)}
  else $('note').textContent='허용하지 않았어요. 단축키로 켜면 화면 인식으로 읽을 수 있어요.'
}
