"""量年与归零：放平转场逐帧、读数、绳结、准数表、兜底，四视口并行。"""
from harness import *
async def run(b,w,h,d):
    c,pg,er=await page(b,w,h,d); L=Log(); top=await pg.evaluate("document.querySelector('.years-pin').getBoundingClientRect().top+scrollY"); room=await pg.evaluate("document.querySelector('.years-pin').offsetHeight-innerHeight")
    if w>=1000:
        await pg.evaluate("y=>scrollTo(0,y)",top-h*1.2); await pg.wait_for_timeout(300); await pg.evaluate("y=>scrollTo(0,y)",top)
        async def live(): await pg.wait_for_selector('.years-stage[data-live]',timeout=14000)
        await L.step('画布接管',live())
        for i,p in enumerate((0,.3,.45,1)):
            await pg.evaluate("y=>scrollTo(0,y)",top+room*p); await pg.wait_for_timeout(260); await pg.screenshot(path=str(OUT/f'y{i}-{w}.png'))
        async def read():
            bx=await pg.locator('.hill').bounding_box(); await pg.mouse.move(bx['x']+bx['width']*.2406,bx['y']+bx['height']*.6); await pg.wait_for_timeout(80); t=await pg.locator('.years-read').inner_text(); await pg.mouse.move(5,5); return '18 次' in t and '2022.04.22' in t
        await L.step('指山读数',read())
        async def keys(): r=pg.locator('.axis input'); await r.focus(); await pg.keyboard.press('ArrowRight'); return '2022.04.23' in await pg.locator('.years-read').inner_text()
        await L.step('键盘读数',keys())
    else: await pg.evaluate("y=>scrollTo(0,y)",top); await pg.wait_for_timeout(500); await pg.locator('.years').screenshot(path=str(OUT/f'years-{w}.png'))
    async def exact(): await pg.locator('.exact summary').click(); return await pg.locator('.exact').get_by_text('最长空档 61 天').is_visible()
    await L.step('准数表',exact()); yrs=await pg.evaluate("()=>Object.fromEntries([...document.querySelectorAll('[id^=heat-]')].map(g=>[g.id.slice(5),[...g.querySelectorAll('path')].reduce((a,p)=>a+(p.getAttribute('d').match(/M/g)||[]).length,0)]))"); L.ok('逐年格子=有提交天数',yrs=={'2020':6,'2021':209,'2022':235,'2023':208,'2024':199,'2025':112,'2026':23}); L.ok('九个绳结',await pg.locator('.knots li').count()==9)
    await pg.locator('.years-after').screenshot(path=str(OUT/f'knots-{w}.png')); await pg.locator('#sunset').screenshot(path=str(OUT/f'sunset-{w}.png'))
    print(f'{w}×{h}',L,'| 溢出',await pg.evaluate(OVER),'| 控制台',er or '干净'); await c.close()
async def calm(b):
    c,pg,er=await page(b,1440,900,1,reduced_motion='reduce'); H=await pg.evaluate("document.querySelector('.years-pin').offsetHeight"); await pg.locator('.years-stage').screenshot(path=str(OUT/'years-calm.png'))
    print('减少动态 不钉屏',H<1300,'静态图可见',await pg.evaluate("getComputedStyle(document.querySelector('.hill img')).visibility"),er or '干净'); await c.close()
async def main():
    async with async_playwright() as p:
        b=await browser(p); await asyncio.gather(*[run(b,*v) for v in VIEWS],calm(b)); await b.close()
asyncio.run(main())
