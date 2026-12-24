"""装备清单与清台：母线、细节、仓数，四视口并行。"""
from harness import *
async def run(b,w,h,d):
    c,pg,er=await page(b,w,h,d); L=Log(); body=pg.locator('.lathe path').nth(2)
    await ready(pg,'gear','tables')
    async def lathe(): r=pg.locator('.lathe input').first; a=await body.get_attribute('d'); await r.fill('80'); z=await body.get_attribute('d'); await r.fill('52'); return a!=z
    async def grip():
        g=pg.locator('.grip'); await g.scroll_into_view_if_needed(); bx=await g.bounding_box(); x,y=bx['x']+bx['width']/2,bx['y']+bx['height']/2; a=await body.get_attribute('d')
        await pg.mouse.move(x,y); await pg.mouse.down(); await pg.mouse.move(x+18,y,steps=4); await pg.mouse.up(); z=await body.get_attribute('d'); await pg.locator('.lathe input').first.fill('52'); return a!=z
    async def detail(): s=pg.locator('.print summary').first; await s.click(); v=await pg.get_by_text('258 比特').is_visible(); await s.click(); return v
    await L.step('滑杆车削',lathe()); await L.step('拖母线',grip()); await L.step('看细节',detail())
    L.ok('13 仓',await pg.locator('.gear-group a').count()==13); L.ok('10 件',await pg.locator('.print').count()==10); L.ok('94 球',await pg.locator('.balls i').count()==94)
    for s in('gear','tables'): await pg.locator('#'+s).screenshot(path=str(OUT/f'{s}-{w}.png'))
    print(f'{w}×{h}',L,'| 溢出',await pg.evaluate(OVER),'| 控制台',er or '干净'); await c.close()
asyncio.run(views(run))
