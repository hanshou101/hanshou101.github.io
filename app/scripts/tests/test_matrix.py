"""降级矩阵：禁脚本、主脚本断、段落脚本断、无 WebGL、减少动态、字体断、图片断、真触控长按。"""
from harness import *
async def ctx(b,w=1440,h=900,block=None,**k):
    c=await b.new_context(viewport={'width':w,'height':h},locale='zh-CN',**k); pg=await c.new_page(); er=watch(pg); pg.set_default_timeout(5000); await pg.route('**/site-api.geeksuper.top/**',api)
    if block: await pg.route(block,lambda r:r.abort())
    return c,pg,er
SEEN="""()=>{const v=s=>{const e=document.querySelector(s);return !!e&&e.getClientRects().length>0&&getComputedStyle(e).visibility!=='hidden'};return {五扇屏:[...document.querySelectorAll('.screen-body')].filter(e=>e.getClientRects().length).length,五友:[...document.querySelectorAll('.tie')].filter(e=>e.getClientRects().length).length,全文入口:v('.fulltexts'),标题:v('.hero-title'),透明字:[...document.querySelectorAll('h1,h2,h3,p,li,dd,summary,a')].filter(e=>e.getClientRects().length&&e.textContent.trim()&&+getComputedStyle(e).opacity<.4).length}}"""
def show(n,r,er,ok): print('✓' if ok else '✗',n,r,'| 控制台',[e for e in er if 'ERR_FAILED' not in e] or '干净')
async def nojs(b):
    c,pg,er=await ctx(b,java_script_enabled=False); await pg.goto(BASE); html=await pg.content(); await pg.locator('.fulltexts summary').first.click(); t=await pg.locator('.fulltexts details').first.inner_text(); hid=html.count('id="S:'); r=[len(await pg.locator('.screen-body:visible').all()),len(await pg.locator('.tie:visible').all()),len(t)]
    await pg.screenshot(path=str(OUT/'x-nojs.png')); show('禁脚本：五扇全开、五友全在、长文可展开',r,er,r[0]==5 and r[1]==5 and r[2]>5000 and not hid and '邮箱' in await pg.inner_text('body')); await c.close()
async def mainfail(b):
    c,pg,er=await ctx(b,block='**/app-assets/index-*.js'); await pg.goto(BASE,wait_until='load'); await pg.wait_for_function("!document.documentElement.classList.contains('js')",timeout=9000); r=await pg.evaluate(SEEN); show('主脚本断：六秒后自动全展开',r,er,r['五扇屏']==5 and r['五友']==5 and r['全文入口'] and not r['透明字']); await c.close()
async def partfail(b):
    c,pg,er=await ctx(b,block='**/app-assets/Works-*.js'); await pg.goto(BASE,wait_until='load'); await pg.locator('#works').scroll_into_view_if_needed(); await pg.wait_for_function("!document.documentElement.classList.contains('js')",timeout=6000); r=await pg.evaluate(SEEN); show('单段脚本断：内容照样在',r,er,r['五扇屏']==5 and not r['透明字']); await c.close()
async def calm(b):
    c,pg,er=await ctx(b,reduced_motion='reduce'); await pg.goto(BASE,wait_until='load'); intro=await pg.evaluate("document.documentElement.hasAttribute('data-intro')"); await pg.locator('#years').scroll_into_view_if_needed(); await pg.wait_for_timeout(900); r=await pg.evaluate("()=>[document.querySelector('.years-pin').offsetHeight,!!document.querySelector('.nhill[data-live],.years-stage[data-live]'),document.getAnimations().filter(a=>a.playState==='running').length]"); show('减少动态：不演开场、不钉屏、无动画',r,er,not intro and r[0]<1300 and not r[1] and r[2]==0); await c.close()
async def nofont(b):
    c,pg,er=await ctx(b,block='**/*.woff2'); await pg.goto(BASE,wait_until='load'); await pg.wait_for_timeout(500); await pg.locator('#gear').scroll_into_view_if_needed(); await pg.wait_for_timeout(300); await pg.screenshot(path=str(OUT/'x-nofont.png')); r=await pg.evaluate(OVER); show('字体断：不跳版不溢出',r,er,r[0]<=0); await c.close()
async def noimg(b):
    c,pg,er=await ctx(b,block='**/*.{avif,webp,jpg}'); await pg.goto(BASE,wait_until='load'); await pg.wait_for_timeout(500); await pg.screenshot(path=str(OUT/'x-noimg.png')); r=await pg.evaluate(SEEN); show('图片断：首屏文字仍在',r['标题'],er,r['标题']); await c.close()
async def touch(b):
    c,pg,er=await ctx(b,390,844,is_mobile=True,has_touch=True,device_scale_factor=2); await pg.goto(BASE,wait_until='load'); await pg.evaluate("document.documentElement.style.scrollBehavior='auto'"); await pg.locator('#works').scroll_into_view_if_needed(); await pg.wait_for_timeout(700); await pg.locator('button[aria-controls=screen-omni]').tap(); p=pg.locator('.pad-area'); await p.scroll_into_view_if_needed(); await pg.wait_for_timeout(250)
    cdp=await c.new_cdp_session(pg); bx=await p.bounding_box(); x,y=bx['x']+bx['width']/2,bx['y']+bx['height']/2; T=lambda t,*q: cdp.send('Input.dispatchTouchEvent',{'type':t,'touchPoints':[{'x':a,'y':b_} for a,b_ in q]}); y0=await pg.evaluate('scrollY')
    await T('touchStart',(x,y)); await pg.wait_for_timeout(340); await T('touchMove',(x+30,y)); await T('touchMove',(x+72,y+2)); await pg.wait_for_timeout(80); await pg.screenshot(path=str(OUT/'x-touch.png')); await T('touchEnd'); a=await pg.locator('#screen-omni [role=status]').inner_text(); y1=await pg.evaluate('scrollY')
    await T('touchStart',(x,y+60)); await T('touchMove',(x,y+20)); await T('touchMove',(x,y-90)); await T('touchEnd'); await pg.wait_for_timeout(400); y2=await pg.evaluate('scrollY'); show('真触控：长按弹轮盘不滚页，快划照常滚页',[a[:7],y1-y0,round(y2-y1)],er,'不贰过' in a and y1==y0 and y2>y1+20); await c.close()
async def nogl():
    async with async_playwright() as p:
        b=await p.chromium.launch(channel='chrome',headless=True,args=['--disable-gpu','--disable-3d-apis']); c,pg,er=await ctx(b); await pg.goto(BASE,wait_until='load'); r=[]
        for s in('#years','#night'): await pg.locator(s).scroll_into_view_if_needed(); await pg.wait_for_timeout(2600)
        r=await pg.evaluate("()=>[getComputedStyle(document.querySelector('.hill img')).visibility,getComputedStyle(document.querySelector('.nhill img')).visibility,document.querySelector('.years-pin').hasAttribute('data-flat'),document.querySelector('.years-pin').offsetHeight]"); show('无 WebGL：两张主图用静态图，不钉屏',r,er,r[0]=='visible' and r[1]=='visible' and r[2] and r[3]<1300); await b.close()
async def main():
    async with async_playwright() as p:
        b=await browser(p); await asyncio.gather(nojs(b),mainfail(b),partfail(b),calm(b),nofont(b),noimg(b),touch(b),nogl()); await b.close()
asyncio.run(main())
