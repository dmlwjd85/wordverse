from playwright.sync_api import sync_playwright
from pathlib import Path
with sync_playwright() as pp:
 b=pp.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 ctx=b.new_context(viewport={'width':360,'height':810},offline=True)
 p=ctx.new_page()
 errors=[]; connections=[]
 p.on('pageerror',lambda e:errors.append(str(e)[:100]))
 p.on('request',lambda req:connections.append(req.url[:70]) if not req.url.startswith('file:') else None)
 p.set_content(Path('Bichum-2.1.html').read_text())
 assert p.locator('#state').inner_text()=='오프라인 파일'
 field=p.locator('textarea')
 for s in ['강도','강도가 집에 침입했다. 훈련의 강도를 낮췄다.','수상 스키 대회에서 수상했어요.','동생에게 사과를 했다. 사과를 깎았다.']:
  field.fill(s)
  print(s,p.locator('dialog [role=status]').inner_text(),p.locator('.result>article p').all_inner_texts()[:3])
 field.fill('강도')
 p.get_by_text('이 뜻이 맞아요').click()
 assert p.locator('.pending').count()==0
 p.get_by_text('선택 취소').click()
 assert p.locator('.pending').count()==2
 field.fill('강도 '*400)
 assert p.locator('.result').count()==400
 assert not errors and not connections,(errors,connections)
 print('pass, portable offline, 1200 chars',flush=True)
 b.close()
