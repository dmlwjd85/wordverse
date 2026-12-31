"""Read-only local Vite fixture. No production URLs, user data, or remote API calls."""
import asyncio
import math
import os
import time
from urllib.parse import urlsplit
from playwright.async_api import async_playwright

SITE = "http://127.0.0.1:5388/wordverse/"
PROFILE = """
() => {
  const stick = document.querySelector('.voy-stick');
  let latest;
  window.samples = [];
  stick.addEventListener('pointerrawupdate', e => {
    latest = {stamp:e.timeStamp, arrival:performance.now()};
  }, {capture:true,passive:true});
  new MutationObserver(changes => {
    if (!latest || !changes.some(m=>m.target.classList.contains('voy-pilot'))) return;
    const sample = latest;
    latest = null;
    sample.pose = performance.now();
    samples.push(sample);
    requestAnimationFrame(()=>sample.next=performance.now());
  }).observe(document.querySelector('.voy'), {subtree:true,attributeFilter:['style']});
  window.flightMoves = [];
  stick.addEventListener('pointermove', e => {
    const x = {stamp:e.timeStamp};
    flightMoves.push(x);
    requestAnimationFrame(()=>requestAnimationFrame(()=>x.next=performance.now()));
  },{passive:true});
}
"""

def stats(values):
    a = sorted(values)
    assert len(a)>60
    return dict(n=len(a), median=round(a[len(a)//2],1),
                p95=round(a[math.ceil(.95*len(a))-1],1), maximum=round(a[-1],1),
                over_or_equal_100=sum(x>=100 for x in a))

async def exercise(p, c, width, height, mode):
    await p.set_viewport_size(dict(width=width,height=height))
    await p.wait_for_timeout(1700)
    pad = await p.locator('.voy-stick').bounding_box()
    await p.evaluate('samples.length=flightMoves.length=0')
    def point(x,y):
        return dict(x=pad['x']+pad['width']*(.5+x),y=pad['y']+pad['height']*(.5+y))
    if mode == 'circle':
        async def touch(kind, theta):
            points = [dict(id=0,**point(.31*math.cos(theta),-.31*math.sin(theta)))]
            await c.send('Input.dispatchTouchEvent',dict(type=kind,touchPoints=[] if kind=='touchEnd' else points))
        await touch('touchStart',0)
        start=time.monotonic()
        jobs=[]
        for i in range(1,541):
            due=start+i/60
            await asyncio.sleep(max(0,due-time.monotonic()))
            if time.monotonic()-due < .015:
                jobs.append(asyncio.create_task(touch('touchMove',i*7.4/60)))
        await asyncio.gather(*jobs)
        await touch('touchEnd',0)
    else:
        for dx,dy in [(1,0),(-1,0),(0,1),(0,-1),(1,-1),(-1,1)]:
            await c.send('Input.synthesizeScrollGesture',dict(
                **point(-dx*.26,-dy*.26),xDistance=dx*pad['width']*.52,
                yDistance=dy*pad['height']*.52,speed=55,gestureSourceType='touch',preventFling=True))
    await p.wait_for_timeout(350)
    data, moves, released = await p.evaluate('()=>[samples,flightMoves,!document.querySelector(".voy-stick.on")]')
    assert released
    for metric, rows, a, b in [('delivery',data,'stamp','arrival'),('pilot',data,'stamp','pose'),
                              ('pilot+raf',data,'stamp','next'),('move+2raf',moves,'stamp','next')]:
        print('FLIGHT',width,mode,metric,stats([r[b]-r[a] for r in rows if b in r]),flush=True)

async def main():
    async with async_playwright() as pw:
        browser=await pw.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/chromium'),
            args=['--enable-unsafe-swiftshader','--disable-accelerated-2d-canvas'])
        ctx=await browser.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,
            service_workers='block',locale='ko-KR')
        await ctx.route('**/*',lambda r:r.continue_() if urlsplit(r.request.url).netloc=='127.0.0.1:5388'
                        and r.request.method in ('GET','HEAD') else r.abort())
        p=await ctx.new_page()
        errors=[]
        p.on('pageerror',lambda e: errors.append(str(e)))
        p.set_default_timeout(60000)
        await p.add_init_script("""localStorage.setItem('malbit:week:1',JSON.stringify({steps:[],last:0,below:false}));""")
        await p.goto(SITE+'?universe=1&perf=1',wait_until='domcontentloaded')
        await p.locator('.new-sky').wait_for()
        await p.evaluate("""async()=>{
          const urls=performance.getEntriesByType('resource').map(e=>e.name);
          const week=await import(urls.find(u=>u.includes('/src/week.ts')));
          const exp=await import(urls.find(u=>u.includes('/src/expedition.ts')));
          week.setWeekLog(exp.readLog(null),'master');
        }""")
        await p.locator('button[data-place=home]').first.tap()
        await p.wait_for_function('()=>window.voy?.list.length===460')
        await p.evaluate("()=>{if(voy.mode==='trip')voy.finishTrip(false);voy.explore();voy.parked=false;voy.auto=false}")
        await p.locator('.voy-pilot').first.wait_for()
        fixture=await p.evaluate('[voy.list.filter(s=>s.meanings.length).length,voy.list.reduce((n,s)=>n+s.meanings.length,0),voy.lanes.length,!!voy.screen.worker]')
        print('FLIGHT map',fixture,flush=True)
        assert fixture[:2]==[460,3574]
        await p.evaluate(PROFILE)
        c=await ctx.new_cdp_session(p)
        await p.wait_for_timeout(2400)
        for mode in ['circle','swipe']:
            for w,h in [(390,844),(844,390)]:
                await exercise(p,c,w,h,mode)
        assert not errors,errors
        await browser.close()

asyncio.run(main())
