import { startFeed } from '../malbitFeed'
import { mountLens } from './lens'
import { render } from './panel'

const localFile = location.protocol === 'file:' || document.documentElement.hasAttribute('data-portable')
void startFeed(!localFile && navigator.onLine)
const area = document.querySelector('dialog')!
render(area, '축구 선수들이 강도 높은 훈련을 했다. 강철과 합금의 강도를 쟀다.', false, true, ()=>window.localStorage,localFile ? undefined : mountLens)
const state = document.querySelector<HTMLElement>('#state')!
const install = document.querySelector<HTMLButtonElement>('#install')!
const help = document.querySelector<HTMLDetailsElement>('#help')!
if (localFile) {
  state.textContent = '오프라인 파일'
  help.hidden = true
} else {
  window.addEventListener('beforeinstallprompt',e=>{
    e.preventDefault()
    install.hidden=false
    install.onclick = async()=>{
      install.hidden=true
      await (e as Event & {prompt:()=>Promise<void>}).prompt()
    }
  })
  const ready = async () => {
    if (!('serviceWorker' in navigator) || !('caches' in window)) throw Error()
    const registration=await navigator.serviceWorker.register('./sw.js', {scope:'./',updateViaCache:'none'})
    // A parent worker (e.g. the PicBook shell) isn't proof the dictionary was saved.
    const scope = new URL('./',location.href).href
    for (let i=0;i<60;i++) {
      if (registration.scope===scope && registration.active?.state==='activated' &&
        (await caches.match(scope+'index.html'))?.ok) {
        state.textContent='오프라인 사용 가능'
        return
      }
      await new Promise(done=>setTimeout(done,500))
    }
    throw Error()
  }
  void ready().catch(()=>{state.textContent='저장 확인 필요 · 온라인에서 다시 열어 주세요'})
}
