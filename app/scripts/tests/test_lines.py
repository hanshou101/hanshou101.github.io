"""九条主线与绳队：每块小示意真实操作，四视口并行。"""
from harness import *
async def run(b,w,h,d):
    c,pg,er=await page(b,w,h,d); L=Log(); fig=lambda i: pg.locator(f'#line-{i} .line-fig')
    await ready(pg,'lines','rope'); L.ok('九条',await pg.locator('.line').count()==9)
    async def rival(): f=fig('rival'); a=await f.locator('svg').nth(1).locator('path').first.get_attribute('d'); await f.locator('input').fill('70'); z=await f.locator('svg').nth(1).locator('path').first.get_attribute('d'); await f.get_by_role('button').click(); return a!=z and '反杀' in await f.locator('[role=status]').inner_text()
    async def panes(): s=fig('eye').get_by_role('separator').first; a=await s.get_attribute('aria-valuenow'); await s.focus(); await pg.keyboard.press('ArrowRight'); return a!=await s.get_attribute('aria-valuenow')
    async def candles(): b=fig('quant').get_by_role('button'); await b.click(); return '对数' in await b.inner_text()
    async def speed():
        f=fig('sdl'); await f.scroll_into_view_if_needed()
        t,n=await pg.evaluate("()=>new Promise(r=>{const p=document.querySelector('.speed'),e=p.querySelector('.todo'),b=p.parentElement.querySelector('button'),t0=performance.now();b.click();const f=()=>performance.now()-t0<120||e.textContent?requestAnimationFrame(f):r([performance.now()-t0,64]);f()})"); return f'{t/1000:.2f} 秒' if abs(t/1000-n/64.5)<.15 else False
    async def blind(): b=fig('film').get_by_role('button').nth(1); await b.click(); return 'AI 直出' in await b.inner_text()
    async def more(): d=pg.locator('#line-cf summary'); await d.click(); return await pg.get_by_text('JokerEmperor').is_visible()
    for n,f in(('棋逢对手',rival),('分栏拖动',panes),('对数坐标',candles),('64.5 节拍',speed),('盲评',blind),('细节展开',more)): await L.step(n,f())
    await pg.locator('#lines').screenshot(path=str(OUT/f'lines-{w}.png'))
    hosts=await pg.locator('.tie a').evaluate_all("a=>a.map(x=>[x.href,x.target,x.rel])"); L.ok('五友外链',[x[0] for x in hosts]==['https://alskai.com/','https://yanbo.dev/','https://www.ilovebinglu.cn/','https://www.yscopy.cn/','https://digua.moe/'] and all(x[1]=='_blank' and 'noopener noreferrer' in x[2] for x in hosts))
    if w>=900:
        async def pick(): await pg.locator('button.mate').nth(2).click(); return await pg.locator('#tie-forrest').is_visible() and not await pg.locator('#tie-alskai').is_visible()
        await L.step('点人换故事',pick())
    else: L.ok('手机五段全展开',await pg.locator('.tie:visible').count()==5)
    await pg.locator('#rope').screenshot(path=str(OUT/f'rope-{w}.png'))
    print(f'{w}×{h}',L,'| 溢出',await pg.evaluate(OVER),'| 控制台',er or '干净'); await c.close()
asyncio.run(views(run))
