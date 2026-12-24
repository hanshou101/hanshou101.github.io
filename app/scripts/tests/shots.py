"""四视口验收：截图、横向溢出、控制台、禁脚本。写接口一律拦截，不碰线上数据。
用法：scripts/.venv/bin/python scripts/shots.py [锚点,锚点…] [--tag 名字]"""
import asyncio, http.server, socketserver, sys, threading, json
from functools import partial
from pathlib import Path
from playwright.async_api import async_playwright
APP=Path(__file__).resolve().parents[2]; DIST=APP.parent/'dist-site'; OUT=APP/'scripts/.cache/shots'; OUT.mkdir(parents=True,exist_ok=True)
VIEWS=[(1920,1080,1),(1440,900,1),(1280,800,1),(390,844,2)]
args=[a for a in sys.argv[1:] if not a.startswith('--')]; ids=(args[0].split(',') if args else ['top'])
STATS=dict(views=128,likes=17,avgStaySec=96,likedByMe=False,myLikesToday=0,remainingLikesToday=3,guestbookCount=0)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
class T(socketserver.ThreadingMixIn,http.server.HTTPServer): daemon_threads=True; request_queue_size=256
srv=T(('127.0.0.1',0),partial(Q,directory=str(DIST))); threading.Thread(target=srv.serve_forever,daemon=True).start(); BASE=f'http://127.0.0.1:{srv.server_port}/'
async def api(route):
    u=route.request.url; h={'access-control-allow-origin':'*','access-control-allow-headers':'*'}
    if route.request.method=='OPTIONS': return await route.fulfill(status=204,headers=h)
    if 'guestbook' in u: return await route.fulfill(json={'items':[],'total':0},headers=h)
    await route.fulfill(json=STATS,headers=h)
async def view(b,w,h,d):
    c=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=d,is_mobile=w<500,has_touch=w<500,locale='zh-CN'); pg=await c.new_page(); er=[]
    pg.on('console',lambda m: er.append(m.type+' '+m.text[:140]) if m.type in('error','warning') else None); pg.on('response',lambda r: er.append(f'{r.status} {r.url[-60:]}') if r.status>=400 else None); pg.on('pageerror',lambda e: er.append('未捕获 '+str(e)[:140]))
    await pg.route('**/site-api.geeksuper.top/**',api); await pg.goto(BASE,wait_until='networkidle'); await pg.wait_for_timeout(1900)
    for i in ids:
        await pg.evaluate("i=>{document.documentElement.style.scrollBehavior='auto';document.getElementById(i).scrollIntoView()}",i); await pg.wait_for_timeout(500 if i!='top' else 100)
        await pg.screenshot(path=str(OUT/f'{i}-{w}.png'))
    if '--map' in sys.argv:
        await pg.evaluate("document.documentElement.scrollTop=innerHeight*1.4"); await pg.wait_for_timeout(700)
        if w>=1200: await pg.hover('.ruler-body'); await pg.wait_for_timeout(500); await pg.screenshot(path=str(OUT/f'ruler-{w}.png'))
        await pg.click('.ruler-map'); await pg.wait_for_timeout(400); await pg.screenshot(path=str(OUT/f'map-{w}.png'))
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(200); er+=['目录关不上'] if await pg.evaluate("document.querySelector('dialog').open") else []
    over=await pg.evaluate("()=>{const w=document.documentElement.clientWidth;return {doc:document.documentElement.scrollWidth-w,els:[...document.querySelectorAll('body *')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&r.right>w+1&&!e.closest('.ruler,.hero-scene,svg,dialog')}).slice(0,4).map(e=>e.className||e.tagName)}}")
    print(f'{w}×{h} 溢出 {over["doc"]}px {over["els"] or ""} 控制台',er or '干净','页高',await pg.evaluate('document.documentElement.scrollHeight')); await c.close()
async def bare(b):
    c=await b.new_context(viewport={'width':1440,'height':900},java_script_enabled=False); pg=await c.new_page(); await pg.goto(BASE); await pg.wait_for_timeout(500); await pg.screenshot(path=str(OUT/'nojs-1440.png'))
    print('禁脚本 正文字数',len(await pg.inner_text('body'))); await c.close()
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(channel='chrome',headless=True,args=['--use-angle=metal','--ignore-gpu-blocklist']); await asyncio.gather(*[view(b,*v) for v in VIEWS],bare(b)); await b.close()
asyncio.run(main())
