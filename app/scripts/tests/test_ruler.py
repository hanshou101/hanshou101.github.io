"""天色尺：整页从头滚到尾，每一笔压在什么底色上都看得清；悬停有实底；归零横条给它让出通道。"""
import io
from harness import *
from PIL import Image
import numpy as np
np.seterr(all='ignore')
def lum(a): a=np.asarray(a,float)/255; a=np.where(a<=.03928,a/12.92,((a+.055)/1.055)**2.4); return a[...,0]*.2126+a[...,1]*.7152+a[...,2]*.0722
def ratio(ink,px): f,L=lum(np.array(ink)),lum(px); return (np.maximum(f,L)+.05)/(np.minimum(f,L)+.05)
STEP="y=>new Promise(r=>{scrollTo(0,y);let n=4;const f=()=>--n?requestAnimationFrame(f):r(document.documentElement.scrollHeight);requestAnimationFrame(f)})"
INKS="""()=>{const C=e=>getComputedStyle(e).color.match(/\\d+/g).slice(0,3).map(Number),m=document.querySelector('.ruler-map'),g=document.createRange();g.selectNodeContents(m);const t=g.getBoundingClientRect(),y=innerHeight*.45,s=document.elementsFromPoint(innerWidth-60,y).map(e=>e.closest('[data-sec],footer')).find(Boolean);
return {at:s?.id||s?.className||'top',map:[t.left,t.top,t.right,t.bottom,C(m)],ticks:[...document.querySelectorAll('.ruler path')].map(p=>{const r=p.getBoundingClientRect();return [r.left,r.top,C(p)]})}}"""
async def sweep(b,w,h,part,of):
    c,pg,er=await page(b,w,h,1); await pg.add_style_tag(content='.ruler{opacity:0!important;transform:none!important}'); H=await pg.evaluate('document.documentElement.scrollHeight'); a=h*.75; y=a+(H-h-a)*part/of; end=a+(H-h-a)*(part+1)/of; low=(99,''); faint=(0,''); n=0
    while True:
        H=await pg.evaluate(STEP,y); i=await pg.evaluate(INKS); im=np.asarray(Image.open(io.BytesIO(await pg.screenshot(clip={'x':w-48,'y':0,'width':48,'height':h}))).convert('RGB')); x0,y0,x1,y1,ink=i['map']; o=w-48
        low=min(low,(round(float(np.median(ratio(ink,im[int(y0):int(y1),int(x0-o):int(x1-o)]))),1),f"{i['at']}@{int(y)}")); bad=sum(float(np.median(ratio(k,im[int(t),max(0,int(x)-o):])))<1.8 for x,t,k in i['ticks'] if 0<=t<h); faint=max(faint,(bad,f"{i['at']}@{int(y)}")); n+=1
        if y>=(H-h if part==of-1 else end): break
        y=min(y+170,H-h)
    await c.close(); return n,low,faint
async def whole(b,w,h):
    r=await asyncio.gather(*[sweep(b,w,h,i,3) for i in range(3)]); L=Log(); low=min(x[1] for x in r); faint=max(x[2] for x in r)
    L.ok(f'「目录」最低 {low[0]}:1（{low[1]}）',low[0]>=3); L.ok(f'同屏发虚的刻度至多 {faint[0]} 根（{faint[1]}）',faint[0]<=3)  # 量年的山转正时会从尺子下掠过，那一小段最多 3 根偏淡; print(f'{w}×{h} 停 {sum(x[0] for x in r)} 处',L)
async def bands(b,w):
    c,pg,er=await page(b,w,900,1); L=Log(); await ready(pg,'sunset'); await pg.evaluate("document.querySelector('.lasting').scrollIntoView()"); await pg.wait_for_timeout(500)
    right,line,ruler,vw=await pg.evaluate("()=>{const r=s=>document.querySelector(s).getBoundingClientRect();return [r('.l-band').right,r('.scale').right,Math.min(...[...document.querySelectorAll('.ruler-lamp,.ruler path')].map(e=>e.getBoundingClientRect().left)),document.documentElement.clientWidth]}")
    if w>=1200: L.ok(f'横条离尺子 {ruler-right:.0f}px',ruler-right>=16 and ruler-line>=16)
    else: L.ok('没有尺身，横条铺到屏边',abs(right-vw)<1)
    if w>=1200:
        await pg.evaluate("document.getElementById('gear').scrollIntoView()"); await pg.mouse.move(w-20,143); await pg.wait_for_timeout(600); m=await pg.locator('.ruler-map').bounding_box(); im=np.asarray(Image.open(io.BytesIO(await pg.screenshot(clip={'x':m['x'],'y':m['y'],'width':m['width'],'height':m['height']}))).convert('RGB')); ink=await pg.evaluate("getComputedStyle(document.querySelector('.ruler-map')).color.match(/\\d+/g).slice(0,3).map(Number)"); L.ok('浅底段悬停，「目录」有实底',float(ratio(ink,im[2:6,2:-2]).min())>=7)
    print(f'{w} 宽',L,er or ''); await c.close()
async def main():
    async with async_playwright() as p:
        b=await browser(p); await asyncio.gather(whole(b,1280,800),whole(b,1920,1080),*[bands(b,w) for w in(390,1100,1200,1440,2560)]); await b.close()
asyncio.run(main())
