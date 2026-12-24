"""崇文刀宋：把 Noto Serif SC 900（OFL 1.1）的曲线压成直线刻面。
产物入库，日常构建不跑它。源字体 25 MB，不入库，缺了自动从 google/fonts 下载到 scripts/fonts-src/。"""
import json, math, sys, urllib.request
from pathlib import Path
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.subset import Options, Subsetter
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
HERE=Path(__file__).resolve().parent; APP=HERE.parent; OUT=APP/'src/assets/fonts'; OUT.mkdir(parents=True,exist_ok=True)
SRC=HERE/'fonts-src/NotoSerifSC-wght.ttf'
if not SRC.exists():
    SRC.parent.mkdir(exist_ok=True); print('下载源字体'); urllib.request.urlretrieve('https://raw.githubusercontent.com/google/fonts/main/ofl/notoserifsc/NotoSerifSC%5Bwght%5D.ttf',SRC)
CHARS=(HERE/'.cache/heading-chars.txt').read_text('utf-8')

def subset(chars,wght,features=()):
    f=TTFont(SRC); o=Options(); o.layout_features=list(features); o.notdef_outline=True; o.hinting=False
    s=Subsetter(o); s.populate(text=''.join(chars)); s.subset(f)
    return instancer.instantiateVariableFont(f,{'wght':wght})
F=subset(CHARS,900); GS=F.getGlyphSet(); CMAP=F.getBestCmap(); UPM=F['head'].unitsPerEm

def flat(ch,n=8):
    pen=DecomposingRecordingPen(GS); GS[CMAP[ord(ch)]].draw(pen); out=[]; cur=[]
    for op,a in pen.value:
        if op=='moveTo': cur=[a[0]]
        elif op=='lineTo': cur.append(a[0])
        elif op=='qCurveTo':
            p0=cur[-1]; off,end=list(a[:-1]),a[-1]
            for i,c in enumerate(off):
                e=end if i==len(off)-1 else ((c[0]+off[i+1][0])/2,(c[1]+off[i+1][1])/2)
                cur+=[((1-t)**2*p0[0]+2*(1-t)*t*c[0]+t*t*e[0],(1-t)**2*p0[1]+2*(1-t)*t*c[1]+t*t*e[1]) for t in ((k+1)/n for k in range(n))]
                p0=e
        elif op in('closePath','endPath'):
            if len(cur)>1 and math.dist(cur[0],cur[-1])<.5: cur=cur[:-1]
            out.append(cur)
    return out
def dp(p,tol):
    if len(p)<3: return p
    a,b=p[0],p[-1]; L=math.dist(a,b); m=0; ix=0
    for i in range(1,len(p)-1):
        d=abs((b[0]-a[0])*(a[1]-p[i][1])-(a[0]-p[i][0])*(b[1]-a[1]))/L if L>1e-6 else math.dist(a,p[i])
        if d>m: m,ix=d,i
    return dp(p[:ix+1],tol)[:-1]+dp(p[ix:],tol) if m>tol else [a,b]
def carve(c,tol):
    i=max(range(len(c)),key=lambda k:c[k][0]+c[k][1]); c=c[i:]+c[:i]
    j=max(range(len(c)),key=lambda k:math.dist(c[0],c[k]))
    return dp(c[:j+1],tol)[:-1]+dp(c[j:]+[c[0]],tol)[:-1]
def advance(ch): return GS[CMAP[ord(ch)]].width
def line(txt,tol):
    x=0; d=[]; k=1000/UPM
    for ch in txt:
        for c in flat(ch):
            q=carve(c,tol*UPM/1000)
            if len(q)>2: d.append('M'+'L'.join(f'{(x+p[0])*k:.0f} {880-p[1]*k:.0f}' for p in q)+'Z')
        x+=advance(ch)
    return {'w':round(x*k),'d':''.join(d)}

glyphs={'.notdef':TTGlyphPen(None).glyph()}; adv={'.notdef':(UPM,0)}; cm={}
for ch in CHARS:
    if ord(ch) not in CMAP: continue
    n=f'u{ord(ch):04X}'; pen=TTGlyphPen(None)
    for c in flat(ch):
        q=carve(c,.016*UPM)
        if len(q)<3: continue
        pen.moveTo(tuple(map(round,q[0]))); [pen.lineTo(tuple(map(round,v))) for v in q[1:]]; pen.closePath()
    glyphs[n]=pen.glyph(); adv[n]=(round(advance(ch)),0); cm[ord(ch)]=n
fb=FontBuilder(UPM,isTTF=True); fb.setupGlyphOrder(list(glyphs)); fb.setupCharacterMap(cm); fb.setupGlyf(glyphs); g=fb.font['glyf']
fb.setupHorizontalMetrics({n:(adv[n][0],getattr(g[n],'xMin',0) or 0) for n in glyphs}); fb.setupHorizontalHeader(ascent=round(.88*UPM),descent=round(-.12*UPM))
fb.setupNameTable({'familyName':'Chongwen Knife Song','styleName':'Black','licenseDescription':'SIL Open Font License 1.1. Derived from Noto Serif SC.','licenseInfoURL':'https://openfontlicense.org'})
fb.setupOS2(sTypoAscender=round(.88*UPM),sTypoDescender=round(-.12*UPM),usWinAscent=round(.95*UPM),usWinDescent=round(.2*UPM),usWeightClass=900); fb.setupPost(); fb.font.flavor='woff2'
fb.font.save(OUT/'chongwen-knife-song.woff2')
(OUT/'covered.json').write_text(json.dumps(''.join(sorted(chr(c) for c in cm)),ensure_ascii=False),'utf-8')
J={'left':line('不做AI',18),'right':line('玩AI',18),'leftM':line('不做AI，',18),'rightM':line('玩AI。',18),'name':line('严崇文',14)}
(APP/'src/assets/heroGlyphs.json').write_text(json.dumps(J,separators=(',',':')),'utf-8')
miss=[c for c in CHARS if ord(c) not in cm and c.strip()]
print('刀宋',len(cm),'字',(OUT/'chongwen-knife-song.woff2').stat().st_size//1024,'KB；源字体缺字',miss)

# 长文正文：两篇以上共用的字进共用片，其余按篇切
A=[(p.stem,{c for c in p.read_text('utf-8') if ord(c)>32}) for p in sorted((APP/'content/articles').glob('*.md'))]
common={c for c in set().union(*(s for _,s in A)) if sum(c in s for _,s in A)>1}; css=[]
rng=lambda cs:','.join(f'U+{ord(c):X}' for c in sorted(cs))
for tag,cs in [('common',common)]+[(n[:2],s-common) for n,s in A]:
    f=subset(cs,400,('halt','palt')); f.flavor='woff2'; p=OUT/f'read-{tag}.woff2'; f.save(p); have=[c for c in cs if ord(c) in f.getBestCmap()]
    css.append(f'@font-face{{font-family:"Read Song";src:url("../assets/fonts/{p.name}") format("woff2");font-display:swap;unicode-range:{rng(have)}}}'); print('长文',tag,len(have),'字',p.stat().st_size//1024,'KB')
(APP/'src/styles/read-font.css').write_text('/* 由 scripts/build_fonts.py 生成 */\n'+'\n'.join(css)+'\n','utf-8')
