"""五扇屏与五块小样：真实点击，四视口并行。"""
from harness import *
IDS=['radar','biluo','omni','hekaya','wind']
async def run(b,w,h,d):
    c,pg,er=await page(b,w,h,d); L=Log(); say=lambda i: pg.locator(f'#screen-{i} [role=status]').first.inner_text()
    btn=lambda n,**k: pg.get_by_role('button',name=n,**k)
    async def opened(i):
        t=pg.locator(f'button[aria-controls=screen-{i}]')
        if await t.get_attribute('aria-expanded')!='true': await t.click()
        await pg.wait_for_timeout(480); return await pg.locator('.screen[data-open]').count()==1 and await pg.locator(f'#screen-{i}').is_visible()
    async def radar():
        for x in('E','K'): await btn(x,exact=True).click()
        await btn('就翻这几张').click(); a='不对' in await say('radar')
        for x in('E','8'): await btn(x,exact=True).click()
        await btn('就翻这几张').click(); return a and '没降智' in await say('radar')
    async def biluo():
        t=pg.locator('.tetris'); await t.get_by_role('button',name='右移').click(); await t.get_by_role('button',name='落',exact=True).click(); one='日' in await say('biluo')
        await btn('重来').click(); await btn('替我落').click(); await pg.wait_for_function("document.querySelector('#screen-biluo [role=status]').textContent.includes('对上了')",timeout=7000); s=await say('biluo'); return one and '消 2 行' in s and '剩 10 格' in s
    async def omni():
        p=pg.locator('.pad-area'); await p.scroll_into_view_if_needed(); bx=await p.bounding_box(); x,y=bx['x']+bx['width']/2,bx['y']+bx['height']/2
        await pg.mouse.move(x,y); await pg.mouse.down(); await pg.wait_for_timeout(320); await pg.mouse.move(x+70,y-4,steps=4); await pg.wait_for_timeout(60); await pg.screenshot(path=str(OUT/f'wheel-{w}.png')); await pg.mouse.up(); a=await say('omni')
        await pg.mouse.down(); await pg.wait_for_timeout(320); await pg.mouse.up(); z=await say('omni'); await p.focus()
        for k in('Enter','ArrowRight','Enter'): await pg.keyboard.press(k)
        return '不贰过' in a and '取消' in z and '补充提问' in await say('omni')
    async def hekaya(): await pg.locator('.film-strip button').nth(1).click(); return 'studio/canvas' in await pg.locator('.film-big').get_attribute('href')
    async def wind(): await pg.locator('.layers input').fill('80'); return await pg.get_by_text('LINUX DO #3349216 · Cat3795（周同学）').is_visible()
    for i,f in zip(IDS,(radar,biluo,omni,hekaya,wind)):
        await L.step(i+'展开',opened(i)); await L.step('小样',f()); o=await pg.evaluate(OVER); L.ok('不溢出'+(str(o) if o[0]>0 or o[1] else ''),o[0]<=0 and not o[1]); await pg.locator('.screens').screenshot(path=str(OUT/f's-{i}-{w}.png'))
    if w>=1000:
        async def arrow(): await pg.locator('button[aria-controls=screen-wind]').press('ArrowRight'); return await pg.locator('#screen-radar').is_visible()
        await L.step('方向键翻屏',arrow())
    print(f'{w}×{h}',L,'| 溢出',await pg.evaluate(OVER),'| 控制台',er or '干净'); await c.close()
asyncio.run(views(run))
