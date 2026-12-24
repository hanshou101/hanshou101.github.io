"""书房与阅读器：直达、目录、纸色、自省入口、Esc、返回键、图表与表格，四视口并行。"""
from harness import *
SL=['rule-maker','legibility-trap','curse-of-cheapness','protective-belt']
async def run(b,w,h,d):
    c,pg,er=await page(b,w,h,d); L=Log(); await pg.locator('#study').scroll_into_view_if_needed(); await pg.wait_for_timeout(300); await pg.locator('#study').screenshot(path=str(OUT/f'study-{w}.png'))
    R=pg.locator('dialog.reader'); art=R.locator('article')
    async def opened(): await pg.locator('.book-go a').first.click(); await art.locator('h1').wait_for(); return '造尺者' in await art.locator('h1').inner_text() and pg.url.endswith('#read/rule-maker')
    await L.step('点开',opened()); await pg.wait_for_timeout(350); await pg.screenshot(path=str(OUT/f'r-top-{w}.png'))
    async def esc(): await pg.keyboard.press('Escape'); await R.wait_for(state='detached'); return '#read' not in pg.url
    await L.step('Esc 关',esc())
    async def back(): await pg.locator('.book-go a').nth(3).click(); await art.locator('h1').wait_for(); await pg.go_back(); await R.wait_for(state='detached')
    await L.step('返回键关',back())
    n=[]
    for s in SL:
        await pg.evaluate("s=>{location.hash='#read/'+s}",s); await pg.wait_for_function("s=>document.querySelector('dialog.reader article h1')&&location.hash.endsWith(s)&&document.querySelector('dialog.reader').getAttribute('aria-label')",arg=s); await pg.wait_for_timeout(140)
        n.append(await art.evaluate("a=>[a.querySelectorAll('.diagram').length,a.querySelectorAll('table').length,a.querySelectorAll('.refs li').length,a.innerText.length,document.querySelector('.reader-scroll').scrollWidth-document.querySelector('.reader-scroll').clientWidth]"))
        for k,sel in(('fig','.diagram'),('tab','.tablewrap')):
            await art.locator(sel).first.scroll_into_view_if_needed()
            if s==SL[3] or(s==SL[1] and k=='fig'): await pg.wait_for_timeout(60); await pg.screenshot(path=str(OUT/f'r-{k}-{s[:4]}-{w}.png'))
    L.ok(f'四篇全文 图{sum(x[0] for x in n)} 表{sum(x[1] for x in n)} 溯源{[x[2] for x in n]} 字{[x[3] for x in n]}',sum(x[0] for x in n)==4 and sum(x[1] for x in n)==5 and all(x[3]>5000 for x in n)); L.ok(f'正文不横滚{[x[4] for x in n]}',all(x[4]<=0 for x in n))
    async def self_(): await R.get_by_role('button',name='直接看自省').click(); await pg.wait_for_timeout(120); y=await art.locator('.part.self').evaluate("e=>e.getBoundingClientRect().top"); await pg.screenshot(path=str(OUT/f'r-self-{w}.png')); return 0<y<260
    await L.step('直接看自省',self_())
    async def paper(): a=await R.get_attribute('data-paper'); await R.get_by_role('button',name='纸色').click(); return a!=await R.get_attribute('data-paper')
    lo=await R.evaluate(CONTRAST); await L.step('换纸色',paper()); lo+=await R.evaluate(CONTRAST); L.ok('两种纸对比度都够'+(str(lo) if lo else ''),not lo); await R.get_by_role('button',name='从头读').click(); await pg.wait_for_timeout(120); await pg.screenshot(path=str(OUT/f'r-lamp-{w}.png'))
    if w>=1000:
        async def toc(): await R.locator('.reader-toc button').nth(3).click(); await pg.wait_for_timeout(160); return await R.locator('.reader-toc [aria-current]').count()==1
        await L.step('目录跟随',toc())
    async def direct():
        await pg.goto('about:blank'); await pg.goto(BASE+'#read/legibility-trap/self'); await art.locator('h1').wait_for(); await pg.wait_for_timeout(250); a=await art.locator('.part.self').evaluate("e=>e.getBoundingClientRect().top"); await R.get_by_role('button',name='合上').click(); await R.wait_for(state='detached'); return 0<a<260 and pg.url.endswith('#study')
    await L.step('链接直达自省',direct())
    bad=await pg.evaluate(KNIFE,COVERED); L.ok('刀宋无缺字'+(str(bad) if bad else ''),not bad); print(f'{w}×{h}',L,'| 溢出',await pg.evaluate(OVER),'| 控制台',er or '干净'); await c.close()
asyncio.run(views(run))
