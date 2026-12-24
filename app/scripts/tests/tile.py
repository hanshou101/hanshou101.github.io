"""把几张截图拼成一张对照图：tile.py 输出 每格宽 每格高 图[:起始y] …"""
import sys
from PIL import Image
out,w,h=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); fs=sys.argv[4:]; o=Image.new('RGB',((w+10)*len(fs)-10,h),'white')
for i,a in enumerate(fs):
    p,_,y=a.partition(':'); im=Image.open(p).convert('RGB'); im=im.resize((w,round(im.height*w/im.width)),Image.LANCZOS); y=int(y or 0); o.paste(im.crop((0,y,w,min(im.height,y+h))),(i*(w+10),0))
o.save(out)
