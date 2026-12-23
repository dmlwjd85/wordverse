"""Exercise the debug APK's local pages with Chromium. Does not sign in or touch a camera."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from zipfile import ZipFile
from urllib.parse import urlsplit
import sys,mimetypes,os,shutil
from collections import Counter
apk=Path(__file__).resolve().parents[1]/'app/build/outputs/apk/debug/app-debug.apk'
out=Path(sys.argv[1]) if len(sys.argv)>1 else None
if out:out.mkdir(parents=True,exist_ok=True)
base="https://appassets.androidplatform.net/assets/game/"
missing=[]; remote=[];errors=[]
with ZipFile(apk) as z,sync_playwright() as pw:
 def assets(route):
  url=route.request.url
  if not url.startswith(base):
   remote.append(urlsplit(url).hostname)
   return route.abort()
  key=urlsplit(url).path.lstrip('/')
  if key not in z.namelist():
   missing.append(key)
   return route.abort()
  return route.fulfill(content_type=mimetypes.guess_type(key)[0] or 'application/octet-stream',body=z.read(key))
 browser=pw.chromium.launch(executable_path=os.getenv('CH_CHROMIUM') or shutil.which('chromium'))
 def shot(label):
  if out:p.screenshot(path=str(out/(label+'.png')))
 for width,height in [(390,844),(844,390)]:
  ctx=browser.new_context(viewport={'width':width,'height':height},is_mobile=True,has_touch=True,offline=True,locale='ko-KR')
  p=ctx.new_page()
  p.on('pageerror',lambda e: errors.append(str(e)[:180]))
  p.route('**/*',assets)
  p.set_default_timeout(12000)
  p.goto(base+"prism.html",wait_until='load')
  try:
   p.wait_for_function("typeof LensApp==='object' && typeof BichumReader==='object' && D.list.length===12245")
   p.wait_for_function("document.querySelector('#sampleWord').innerText.length>0")
   assert p.locator('#updateBadge').count()==0
   assert not p.evaluate("!!window.CatchHunterUpdates")
   p.evaluate("document.fonts.ready")
   shot('home'+str(width))
   print('home',width,p.locator('#sampleWord').inner_text(),flush=True)
   before=p.locator('#sampleWord').inner_text()
   p.locator('[data-cycle="1"]').click()
   assert before!=p.locator('#sampleWord').inner_text()
   p.locator('#lensFaq').click()
   assert '업데이트' not in p.locator('#pop').inner_text()
   p.locator('#lensNotices').click()
   p.locator('#pop .sourceInfo').wait_for()
   assert '2.5.2' in p.locator('#pop').inner_text()
   p.locator('#pop .close').click()
   p.locator('#practiceLens').click()
   p.wait_for_function("!document.body.classList.contains('inLens')")
   p.wait_for_timeout(550)
   shot("practice"+str(width))
   print('practice',p.locator('#app').inner_text()[:70],flush=True)
   assert p.evaluate("window.LensApp.back()")
   p.locator('#launch').wait_for()
   p.locator('#launch a[href="rhythm.html"]').click()
   p.wait_for_url('**/rhythm.html*')
   p.wait_for_timeout(330)
   shot("beats"+str(width))
   assert p.locator('body').inner_text().strip()
   print('rhythm',p.locator('body').inner_text()[:64],flush=True)
  finally:
   print('missing',missing[:6],'network blocked',Counter(remote),'errors',errors,flush=True)
   if errors or missing:shot('unexpected')
   ctx.close()
 browser.close()
 assert not errors and not missing and not remote
