"""验收脚本公用底座：本地起站、拦截接口、收集报错。"""
import asyncio, http.server, socketserver, sys, threading, json
from functools import partial
from pathlib import Path
from playwright.async_api import async_playwright
APP=Path(__file__).resolve().parents[2]; DIST=APP.parent/'dist-site'; OUT=APP/'scripts/.cache/shots'; OUT.mkdir(parents=True,exist_ok=True)
VIEWS=[(1920,1080,1),(1440,900,1),(1280,800,1),(390,844,2)]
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

def watch(pg):
    er=[]
    pg.on('console',lambda m: er.append(m.type+' '+m.text[:150]) if m.type in('error','warning') else None)
    pg.on('response',lambda r: er.append(f'{r.status} {r.url[-60:]}') if r.status>=400 else None)
    pg.on('pageerror',lambda e: er.append('未捕获 '+str(e)[:150])); return er
OVER="()=>{const w=document.documentElement.clientWidth;const bad=[...document.querySelectorAll('body *')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&r.height&&(r.right>w+1||r.left<-1)&&!e.closest('.ruler,.hero-scene,svg,dialog,.film-strip,.stage')});return [document.documentElement.scrollWidth-w,bad.slice(0,4).map(e=>(e.className||e.tagName)+'@'+Math.round(e.getBoundingClientRect().right))]}"
async def browser(p): return await p.chromium.launch(channel='chrome',headless=True,args=['--use-angle=metal','--ignore-gpu-blocklist'])
async def page(b,w,h,d,**k):
    c=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=d,is_mobile=w<500,has_touch=w<500,locale='zh-CN',**k); pg=await c.new_page(); er=watch(pg); pg.set_default_timeout(4000)
    await pg.route('**/site-api.geeksuper.top/**',api); await pg.goto(BASE,wait_until='networkidle'); await pg.evaluate("document.documentElement.style.scrollBehavior='auto'"); return c,pg,er

class Log:
    """逐项记录：单项失败只记原因，不拖累后面的检查"""
    def __init__(self): self.items=[]
    def ok(self,name,cond): self.items.append(('✓' if cond else '✗ ')+name)
    async def step(self,name,coro):
        try: r=await coro; self.ok(name+(f'（{r}）' if isinstance(r,str) else ''),r is not False)
        except Exception as e: self.items.append(f'✗ {name}：'+' '.join(str(e).split('\n')[0:1])[:90]+' … '+next((l.strip()[:150] for l in str(e).split('\n') if 'intercepts' in l),''))
    def __str__(self): return ' '.join(self.items)
async def views(run,vs=None):
    async with async_playwright() as p:
        b=await browser(p); await asyncio.gather(*[run(b,*v) for v in (vs or VIEWS)]); await b.close()

async def ready(pg,*ids):
    for i in ids: await pg.evaluate("i=>document.getElementById(i).scrollIntoView()",i); await pg.wait_for_selector(f'#{i}[data-ready]',state='attached',timeout=6000)
KNIFE="""covered=>{const ok=new Set(covered),bad={};const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);while(w.nextNode()){const p=w.currentNode.parentElement;if(!p||/SCRIPT|STYLE/.test(p.tagName)||!getComputedStyle(p).fontFamily.startsWith('"Chongwen'))continue;for(const c of w.currentNode.data)if(c.trim()&&!ok.has(c)&&!/[\\u0600-\\u06ff]/.test(c))(bad[c]??=p.className||p.tagName)}return bad}"""
COVERED=list(json.loads((APP/'src/assets/fonts/covered.json').read_text('utf-8')))
CONTRAST="""root=>{const P=s=>(s.match(/[\\d.]+/g)||[]).map(Number),L=c=>{const f=v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4};return .2126*f(c[0])+.7152*f(c[1])+.0722*f(c[2])};const out=[];for(const e of root.querySelectorAll('h1,h2,h3,p,li,td,th,figcaption,button,strong,a')){if(![...e.childNodes].some(n=>n.nodeType===3&&n.data.trim())||!e.getClientRects().length)continue;let b=e;while(b&&(P(getComputedStyle(b).backgroundColor)[3]===0))b=b.parentElement;const x=L(P(getComputedStyle(e).color)),y=L(P(getComputedStyle(b||document.body).backgroundColor)),r=(Math.max(x,y)+.05)/(Math.min(x,y)+.05);if(r<4.5)out.push(e.tagName+' '+e.textContent.trim().slice(0,10)+' '+r.toFixed(2))}return [...new Set(out)].slice(0,6)}"""
