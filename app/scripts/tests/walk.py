"""逐屏走完整页，拼成联系表，给人眼审节奏用。"""
from harness import *
from PIL import Image
async def run(b,w,h,d,cell,cols):
    c,pg,er=await page(b,w,h,1); H=await pg.evaluate("document.documentElement.scrollHeight"); y=0; n=0; ims=[]
    pin=await pg.evaluate("(()=>{const p=document.querySelector('.years-pin');return [p.getBoundingClientRect().top+scrollY,p.offsetHeight]})()")
    while y<H-h*.4:
        await pg.evaluate("y=>scrollTo(0,y)",y); await pg.wait_for_timeout(260 if not(pin[0]-h<y<pin[0]+pin[1]) else 700); f=OUT/f'w{w}-{n:02d}.png'; await pg.screenshot(path=str(f)); ims.append(f); n+=1; y+=int(h*(.96 if w>=1000 else .98))
    cw=cell; ch=round(cell*h/w); rows=(n+cols-1)//cols; o=Image.new('RGB',((cw+6)*cols-6,(ch+6)*rows-6),'white')
    for i,f in enumerate(ims): o.paste(Image.open(f).convert('RGB').resize((cw,ch),Image.LANCZOS),((i%cols)*(cw+6),(i//cols)*(ch+6)))
    o.save(OUT/f'walk-{w}.jpg',quality=84); print(w,n,'屏',er or '控制台干净'); await c.close()
async def main():
    async with async_playwright() as p:
        b=await browser(p); await asyncio.gather(run(b,1440,900,1,478,4),run(b,1920,1080,1,318,6),run(b,1280,800,1,318,6),run(b,390,844,1,118,16)); await b.close()
asyncio.run(main())
