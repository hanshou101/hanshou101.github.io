"""登顶簿：正常、用完、限流、校验、断网、离线、超时；手机号；页脚。全部走本地假接口。"""
from harness import *
H={'access-control-allow-origin':'*','access-control-allow-headers':'*'}
def fake(mode,log):
    st=dict(views=1284,likes=23,avgStaySec=96,likedByMe=False,myLikesToday=0,remainingLikesToday=3,guestbookCount=2)
    notes=[dict(id='a',nickname='山下来的人',message='看到 2022 年那座峰，愣了一下。原来真有人把日子过成了图。',website='https://example.com',tag='同路人',createdAt='2026-12-23T15:20:00.000Z'),dict(id='b',nickname='匿名访客',message='<img src=x onerror=alert(1)> 试试你转不转义',website='javascript:alert(1)',tag='挑个刺',createdAt='2026-12-22T01:02:00.000Z')]
    async def f(r):
        q=r.request; log.append(q.method+' '+q.url.split('/api/')[-1])
        if q.method=='OPTIONS': return await r.fulfill(status=204,headers=H)
        if mode=='down': return await r.abort()
        if mode=='slow': await asyncio.sleep(3.2); return await r.abort()
        if q.url.endswith('/like'):
            if mode=='full': return await r.fulfill(status=429,json={'ok':False,'error':'今日点赞已达上限（每天最多 3 次）'},headers=H)
            st.update(likes=st['likes']+1,myLikesToday=st['myLikesToday']+1,remainingLikesToday=st['remainingLikesToday']-1,likedByMe=True); return await r.fulfill(json={'ok':True,**st},headers=H)
        if 'guestbook' in q.url and q.method=='POST':
            if mode=='drop': return await r.abort()
            d=json.loads(q.post_data); assert d['hp']=='' ; it=dict(id='n',nickname=d.get('nickname') or '匿名访客',message=d['message'],website=d.get('website'),tag=d.get('tag'),createdAt='2026-12-24T09:00:00.000Z'); return await r.fulfill(status=201,json={'ok':True,'item':it,'guestbookCount':3},headers=H)
        if 'guestbook' in q.url: return await r.fulfill(json={'items':[] if mode=='empty' else notes,'total':2},headers=H)
        await r.fulfill(json={**st,'likes':0,'views':0} if mode=='empty' else st,headers=H)
    return f
async def open_(b,w,h,d,mode,**k):
    c=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=d,is_mobile=w<500,has_touch=w<500,locale='zh-CN',**k); pg=await c.new_page(); er=watch(pg); log=[]; pg.set_default_timeout(4500); await pg.route('**/site-api.geeksuper.top/**',fake(mode,log)); await pg.goto(BASE,wait_until='load'); await pg.evaluate("document.documentElement.style.scrollBehavior='auto'"); await ready(pg,'summit'); await pg.wait_for_timeout(400); return c,pg,er,log
async def normal(b,w,h,d):
    c,pg,er,log=await open_(b,w,h,d,'ok'); L=Log(); S=pg.locator('.cairn'); add=S.get_by_role('button')
    async def stones():
        n=await S.locator('svg path').count()
        for _ in range(3): await add.click(); await pg.wait_for_timeout(90)
        return await S.locator('svg path').count()==n+3 and await add.is_disabled() and '明天再来' in await S.locator('[role=status]').inner_text()
    await L.step('三块石头用完即拦',stones())
    async def check():
        await pg.get_by_label('留句话').fill('好'); await pg.get_by_role('button',name='签上').click(); a='两个字' in await pg.locator('.send [role=status]').inner_text(); await pg.get_by_label('你的网站').fill('ftp://x'); await pg.get_by_label('留句话').fill('山路走到这里，灯还亮着。'); await pg.get_by_role('button',name='签上').click(); return a and 'http' in await pg.locator('.send [role=status]').inner_text() and not any(x.startswith('POST guestbook') for x in log)
    await L.step('前端先校验',check())
    async def sign(): await pg.get_by_label('你的网站').fill(''); await pg.get_by_label('怎么称呼').fill('路人甲'); await pg.get_by_role('button',name='签上').click(); await pg.get_by_text('签上了').wait_for(); return '路人甲' in await pg.locator('.notes li').first.inner_text() and await pg.get_by_label('留句话').input_value()==''
    await L.step('签名置顶',sign()); L.ok('留言不被当代码',await pg.locator('.notes img').count()==0 and await pg.locator('.notes a[href^=javascript]').count()==0)
    async def phone(): h0=await pg.content(); await pg.get_by_role('button',name='点一下看号码').click(); t=await pg.locator('.reach a[href^="tel:"]').inner_text(); return '4946' not in h0 and t.replace(' ','')=='132'+'4946'+'8985'
    await L.step('手机号点开才有',phone()); L.ok('页脚人次','1,284 人次，平均停留 96 秒' in await pg.locator('.foot').inner_text())
    await pg.locator('#summit').screenshot(path=str(OUT/f'summit-{w}.png')); await pg.evaluate("scrollTo(0,1e7)"); await pg.wait_for_timeout(700); await pg.screenshot(path=str(OUT/f'foot-{w}.png'))
    print(f'{w}×{h} 正常',L,'| 溢出',await pg.evaluate(OVER),'| 控制台',er or '干净'); await c.close()
async def sick(b,mode):
    c,pg,er,log=await open_(b,1440,900,1,mode); L=Log(); s=pg.locator('.cairn [role=status]')
    if mode=='slow': await pg.wait_for_timeout(2700)
    if mode in('down','slow'):
        L.ok('石堆说明','山还在' in await s.inner_text()); L.ok('页脚不显示人次','人次' not in await pg.locator('.foot').inner_text()); await pg.locator('#summit').screenshot(path=str(OUT/f'summit-{mode}.png')); n=len(log); await pg.get_by_label('留句话').fill('写了一半断网也别丢'); await pg.get_by_role('button',name='签上').click(); await pg.get_by_text('没送出去').wait_for(); L.ok('写好的字还在',await pg.get_by_label('留句话').input_value()=='写了一半断网也别丢' and await pg.get_by_role('button',name='复制这段话').is_visible()); L.ok(f'断后不再请求（共 {len(log)} 次）',len(log)==n)
    if mode=='full': await pg.locator('.cairn button').click(); await pg.wait_for_timeout(200); L.ok('限流文案','明天再来' in await s.inner_text())
    if mode=='drop': await pg.get_by_label('留句话').fill('这条会断'); await pg.get_by_role('button',name='签上').click(); await pg.get_by_text('没送出去').wait_for(); L.ok('改用邮件带正文','%E8%BF%99' in await pg.locator('.rescue a').get_attribute('href'))
    if mode=='empty': L.ok('空簿子','第一行留给你' in await pg.locator('.notes').inner_text() and '第一块石头等你放' in await s.inner_text()); await pg.locator('#summit').screenshot(path=str(OUT/'summit-empty.png'))
    print('异常',mode,L,'| 控制台',er or '干净'); await c.close()
async def offline(b):
    c,pg,er,log=await open_(b,1440,900,1,'ok',offline=False); n=len(log); await c.set_offline(True); await pg.get_by_label('留句话').fill('离线写的'); await pg.get_by_role('button',name='签上').click(); await pg.get_by_text('没送出去').wait_for(); print('异常 离线','✓不发请求' if len(log)==n else '✗发了请求','| 控制台',er or '干净'); await c.close()
async def main():
    async with async_playwright() as p:
        b=await browser(p); await asyncio.gather(*[normal(b,*v) for v in VIEWS],*[sick(b,m) for m in('down','slow','full','drop','empty')],offline(b)); await b.close()
asyncio.run(main())
