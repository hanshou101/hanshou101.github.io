"""拍首屏四版、天空与两张主图的静态底图。用法：npm run plates [-- 只拍的名字前缀]"""
import asyncio, os, subprocess, sys, time, urllib.request
from pathlib import Path
import numpy as np
from PIL import Image
from playwright.async_api import async_playwright
APP=Path(__file__).resolve().parent.parent; C=APP/'scripts/.cache'; OUT=APP/'src/assets/plates'; C.mkdir(exist_ok=True); OUT.mkdir(parents=True,exist_ok=True)
PORT=5199; U=f'http://localhost:{PORT}/scripts/plates.html'
JOBS=[(f'd{i}',f'?view=desktop&plate={i}',1920,1200,1) for i in(1,2,3,4)]+[(f'm{i}',f'?view=mobile&plate={i}',390,844,2) for i in(1,2,3,4)]+[('sky','?view=sky',120,1200,1),('years','?view=years&ink=dusk',1080,470,2),('night','?view=night&ink=night',1296,470,2)]
ALL=JOBS; OG0='--og' in sys.argv
if len(sys.argv)>1 and not OG0: JOBS=[j for j in JOBS if any(j[0].startswith(a) for a in sys.argv[1:])]
OG='--og' in sys.argv
async def og():
    async with async_playwright() as p:
        b=await p.chromium.launch(channel='chrome',headless=True); pg=await b.new_page(viewport={'width':1200,'height':630}); await pg.goto(U.replace('plates.html','og.html')); await pg.wait_for_function("document.title==='ready'",timeout=20000); o=APP/'public/og-card.jpg'; await pg.screenshot(path=str(o),type='jpeg',quality=90); await b.close(); print('分享图',o.stat().st_size//1024,'KB')
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(channel='chrome',headless=True,args=['--use-angle=metal','--ignore-gpu-blocklist'])
        async def one(n,q,w,h,d):
            pg=await b.new_page(viewport={'width':w,'height':h},device_scale_factor=d); er=[]
            pg.on('console',lambda m: er.append(m.text) if m.type=='error' else None); pg.on('pageerror',lambda e: er.append(str(e)))
            await pg.goto(U+q); await pg.wait_for_function("document.title==='ready'",timeout=40000); await pg.wait_for_timeout(150)
            await pg.screenshot(path=str(C/f'{n}.png'),omit_background=True); await pg.close()
            if er: print(n,'错误',er[:3])
        await asyncio.gather(*[one(*j) for j in JOBS]); await b.close()
def flat(im):
    """透明处填成本版墨色：编码器不必去描「颜色与黑」的边界，更小也更干净"""
    a=np.asarray(im).copy(); o=a[...,3]; a[o<10,:3]=np.median(a[o>250][:,:3],axis=0).astype(np.uint8); return Image.fromarray(a)
def encode(n):
    im=Image.open(C/f'{n}.png').convert('RGBA')
    if n=='sky': im.convert('RGB').save(OUT/'sky.webp',lossless=True,quality=100,method=6); return f"sky {os.path.getsize(OUT/'sky.webp')//1024}KB"
    todo=[(n,im)]
    if n[0] in 'dm' and n[1:].isdigit():
        if n[0]=='d': todo.append((f'{n}-1440',im.resize((1440,900),Image.LANCZOS))) # 普通屏用轻一档的
        for k,v in todo: # 透明度给足码率：四层叠起来，一点残留都会显形
            v=flat(v); v.save(OUT/f'{k}.avif',quality=24,speed=3,advanced={'alpha:end-usage':'q','alpha:cq-level':'30'}); v.save(OUT/f'{k}.webp',quality=40,alpha_quality=60,method=6)
    else: im.save(OUT/f'{n}.avif',quality=33,speed=3); im.save(OUT/f'{n}.webp',quality=40,alpha_quality=55,method=6)
    return ' '.join(f"{k} {os.path.getsize(OUT/f'{k}.avif')//1024}KB" for k,_ in todo)
if __name__=='__main__':
    if '--encode' in sys.argv: print(' | '.join(encode(j[0]) for j in [x for x in ALL if (C/f'{x[0]}.png').exists()])); sys.exit()
    srv=subprocess.Popen(['npx','vite','--port',str(PORT),'--strictPort','--logLevel','error'],cwd=APP)
    try:
        for _ in range(60):
            try: urllib.request.urlopen(f'http://localhost:{PORT}/scripts/plates.html',timeout=1); break
            except Exception: time.sleep(.2)
        asyncio.run(og() if OG else main())
    finally: srv.terminate()
    if OG: sys.exit()
    from concurrent.futures import ThreadPoolExecutor
    with ThreadPoolExecutor(6) as ex: print(' | '.join(ex.map(encode,[j[0] for j in JOBS])))
