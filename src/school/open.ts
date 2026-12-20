export function openSchool(text = '', browse = false) {
  if(document.querySelector('dialog.school-panel[open]')) return
  const dialog=document.createElement('dialog')
  dialog.className='school-panel'
  dialog.setAttribute('aria-label','비춤 사전')
  dialog.style.cssText='width:min(700px,96vw);max-width:96vw;max-height:91dvh;margin:auto;padding:0;border:1px solid #405078;border-radius:22px;background:#0c1731;color:white;overscroll-behavior:contain'
  dialog.onkeydown=e=>{e.stopPropagation();if(e.key==='Escape'&&!e.isComposing){e.preventDefault();dialog.close()}}
  dialog.onclose=()=>dialog.remove()
  const wait=document.createElement('button')
  wait.textContent='비춤 사전 여는 중 · 닫기'
  wait.style.cssText='margin:20px;color:white;background:#253857;padding:10px'
  wait.onclick=()=>dialog.close()
  dialog.append(wait)
  document.body.append(dialog)
  dialog.showModal()
  void Promise.all([import('./panel'),import('./lens')]).then(([{render},{mountLens}])=>{
    if(dialog.open) render(dialog,text,browse,false,()=>window.localStorage,mountLens)
  }).catch(()=>{wait.textContent='사전을 열 수 없어요. 새로고침 후 다시 시도해 주세요. · 닫기'})
}
