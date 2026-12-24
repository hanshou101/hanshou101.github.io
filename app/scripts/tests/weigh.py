"""首屏实际传输量：打开页面不滚动，按真实请求累加；文本类按 gzip 计（GitHub Pages 会压缩）。"""
import gzip
from harness import *
async def run(b,w,h,d):
    c=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=d,is_mobile=w<500,has_touch=w<500); pg=await c.new_page(); got={}
    pg.on('response',lambda r: got.setdefault(r.url,r)); await pg.route('**/site-api.geeksuper.top/**',api); await pg.goto(BASE,wait_until='networkidle'); await pg.wait_for_timeout(700); out={}
    for u,r in got.items():
        if not u.startswith(BASE): continue
        f=DIST/(u[len(BASE):].split('#')[0] or 'index.html'); s=f.read_bytes(); n=len(gzip.compress(s)) if f.suffix in('.html','.js','.css','.svg','.txt') else len(s); k={'.html':'HTML','.js':'JS','.css':'CSS','.woff2':'字体','.avif':'图','.webp':'图'}.get(f.suffix,f.suffix); out[k]=out.get(k,0)+n
    print(f'{w}×{h}@{d}',' '.join(f'{k} {v/1024:.0f}' for k,v in out.items()),'| 合计',f'{sum(out.values())/1024:.0f} KB'); await c.close()
asyncio.run(views(run,[(1440,900,1),(1440,900,2),(1920,1080,1),(390,844,3)]))
