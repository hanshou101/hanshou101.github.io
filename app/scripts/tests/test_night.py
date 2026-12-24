"""量夜：画布接管、灯数、逐小时读数、自动走一夜可打断、准数，四视口并行；另查八种宽度下 24 个钟点选中都不碰字。"""
from harness import *
HR=[68,66,68,176,28,27,22,29,40,83,118,137,96,80,123,96,103,71,64,87,83,107,71,224]
# 选中块离其他可见字多远；准线有没有穿过山上的标注
GAP="""()=>{const R=e=>{const g=document.createRange();g.selectNodeContents(e);return g.getBoundingClientRect()},far=(a,b)=>Math.max(b.left-a.right,a.left-b.right,b.top-a.bottom,a.top-b.bottom);
const chip=document.querySelector('.naxis [data-on] em').getBoundingClientRect(),hair=document.querySelector('.nhair').getBoundingClientRect(),seen=[...document.querySelectorAll('.naxis span:not([data-on]) em,.naxis small')].filter(e=>getComputedStyle(e).visibility!=='hidden').map(R),tags=[...document.querySelectorAll('.npeak b,.npeak span')].map(R);
return [Math.min(...seen.map(r=>far(chip,r))),Math.min(...tags.map(r=>far(hair,r)))]}"""
async def axis(b,w):
    c,pg,er=await page(b,w,844 if w<900 else 900,2 if w<900 else 1); L=Log(); await ready(pg,'night'); rng=pg.locator('.naxis input'); near=[]; off=[]
    for k in range(24):
        await rng.fill(str(k)); g,t=await pg.evaluate(GAP); near.append((round(g,1),(k+12)%24)); off.append(t)
    L.ok(f'选中块离最近的字 {min(near)[0]}px（{min(near)[1]:02d} 点）',min(near)[0]>=3); L.ok('准线不穿字',min(off)>0)
    async def aim():
        await pg.evaluate("document.querySelector('.naxis').scrollIntoView({block:'center'})"); X=await pg.evaluate("[...document.querySelectorAll('.naxis>span')].map(e=>{const r=e.getBoundingClientRect();return r.left+r.width/2})"); r=await rng.bounding_box(); y=r['y']+r['height']/2
        for k in [*range(0,24,2),*range(23,0,-2)]:
            await (pg.touchscreen.tap(X[k],y) if w<500 else pg.mouse.click(X[k],y))
            if await rng.input_value()!=str(k): return False
    await L.step('点哪格选哪格',aim()); print(f'{w} 宽时尺',L,er or ''); await c.close()
async def run(b,w,h,d):
    c,pg,er=await page(b,w,h,d); L=Log(); rd=pg.locator('.night-read'); rng=pg.locator('.naxis input')
    await ready(pg,'night')
    await pg.evaluate("document.querySelector('.night-stage').scrollIntoView()"); await pg.wait_for_timeout(300)
    if w>=1000:
        async def live(): await pg.wait_for_selector('.nhill[data-live]',timeout=14000)
        await L.step('画布接管',live()); await pg.wait_for_timeout(2600); await pg.screenshot(path=str(OUT/f'n-play-{w}.png')); L.ok('自动走夜',await pg.get_by_text('正在走这一夜').count()==1)
    async def each():
        for k in range(24):
            await rng.fill(str(k)); h0=(k+12)%24; t=await rd.inner_text()
            if f'{HR[h0]} 单' not in t or f'{h0:02d}:00' not in t: return False
    await L.step('24 小时读数全对',each())
    for k,n in((11,'23'),(18,'06'),(1,'13'),(7,'19')): await rng.fill(str(k)); await pg.wait_for_timeout(340); await pg.screenshot(path=str(OUT/f'n-{n}-{w}.png'))
    async def exact(): await pg.locator('.night-exact summary').click(); v=[int(x) for x in await pg.locator('.night-exact li b').all_inner_texts()]; return v==HR and sum(v)==2067
    await L.step('准数合计 2,067',exact()); await pg.locator('.night-more').screenshot(path=str(OUT/f'n-more-{w}.png'))
    print(f'{w}×{h}',L,'| 溢出',await pg.evaluate(OVER),'| 控制台',er or '干净'); await c.close()
async def main():
    async with async_playwright() as p:
        b=await browser(p); await asyncio.gather(*[run(b,*v) for v in VIEWS])
        for g in((320,360,390,430),(600,768,1024,1440)): await asyncio.gather(*[axis(b,w) for w in g])  # 一批最多四页，免得和并行的其他套抢资源
        await b.close()
asyncio.run(main())
