"""The trees and clouds of the road and the Summit: assets/land.webp, drawn by js/scene-land.js. Guide: docs/LAND-ART.md
   python dev/land_art.py      (needs Pillow and numpy) writes the picture and prints the table LAND of js/scene-land.js
   dev/land/*.webp are renders of Blender models. Here they are brought down to the look of the game: two flat tones, no outline,
   grey snow, so that they stay behind the heroes."""
import numpy as np
from PIL import Image,ImageFilter
TREES={'fir':[535,581,227,551], 'fir2':[0,0,282,525], 'fir3':[570,0,237,578],
 'fir4':[765,593,245,473], 'fir5':[810,0,230,590], 'birch':[285,527,247,526],
 'birch2':[0,528,241,520], 'birch3':[285,0,282,524]}
CLOUDS={'cloud':[0,212,843,174], 'cloud2':[1103,69,633,166], 'cloud3':[1413,238,431,139],
 'veil':[1103,0,719,66], 'veil2':[846,238,564,62]}
HIGH,SMALL=520,.7 # px: how high a tree may be; how much of a cloud's size is kept
LUM=[.3,.59,.11]
def cut(sheet,b): return Image.open(f'dev/land/{sheet}.webp').convert('RGBA').crop((b[0],b[1],b[0]+b[2],b[1]+b[3]))
def sm(v,a,b): t=np.clip((v-a)/(b-a),0,1); return t*t*(3-2*t)
def img(rgb,al): return Image.fromarray((np.dstack([np.clip(rgb,0,1),al])*255).astype('uint8'))
def soft(a,r):
    im=Image.fromarray((np.clip(a,0,1)*255).astype('uint8')).filter(ImageFilter.GaussianBlur(r)); return np.asarray(im).astype(float)/255
def light(im,r,pad=0):
    """How light the picture is, blurred inside its own shape, and that shape."""
    a=np.pad(np.asarray(im).astype(float)/255,((pad,pad),(pad,pad),(0,0))); al=a[...,3]; w=soft(al,r)+1e-4
    return soft(a[...,:3]@LUM*al,r)/w,al
def tint(c): return np.array(c)[None,None]/255
def tree(im,dark,snow,cover,inner=.30):
    """By the road: needles in one dark tone, a little lighter to the top, and thin grey snow."""
    L,al=light(im,1.5); up=np.linspace(1,0,L.shape[0])[:,None,None]; s=(sm(L,.42,.58)*cover)[...,None]
    c=tint(dark)*(.82+.36*up)*(1+inner*(sm(L,.03,.30)-.5))[...,None]
    return img(c*(1-s)+tint(snow)*(.86+.14*sm(L,.5,.8))[...,None]*s,soft(al,.6))
def snowy(im,dark,snow,amount):
    """On the Summit: more snow, on the upper side of each bough (where the picture is lighter than all around)."""
    L,al=light(im,1.1); big=soft(L*al,7)/(soft(al,7)+1e-4); up=np.linspace(1,0,L.shape[0])[:,None,None]
    s=soft(np.maximum(sm(L,.36,.50),sm(L-big,0,.10)*sm(L,.10,.22)*amount)*al,.8)[...,None]
    c=tint(dark)*(.72+.45*up)*(1+.25*(sm(L,.03,.3)-.5))[...,None]
    return img(c*(1-s)+tint(snow)*(.80+.20*sm(L,.45,.8))[...,None]*s,soft(al,.6))
def cloud(im,lo,hi,r=5):
    """Two tones running into each other, soft all round, thinner to the foot."""
    L,al=light(im,r,24); t=sm(L,.25,.8)[...,None]; foot=1-sm(np.linspace(0,1,L.shape[0]),.55,1)[:,None]*.75
    return img(tint(lo)*(1-t)+tint(hi)*t,soft(al,r*.8)*foot)
def fit(im,k): k=min(1,k); return im.resize((round(im.width*k),round(im.height*k)),Image.LANCZOS)
P={}
for n,b in TREES.items():
    birch=n.startswith('birch'); im=cut('trees',b)
    P[n]=tree(im,(38,42,52),(136,150,172),.80,.2) if birch else tree(im,(24,37,47),(150,168,192),.62)
    if n in ('fir','fir2','fir4','fir5'): P['snowy'+str(len([k for k in P if 'snowy' in k])+1)]=snowy(im,(24,34,48),(196,208,228),.75)
P={n:fit(im,HIGH/im.height) for n,im in P.items()}
for n,b in CLOUDS.items(): P[n]=fit(cloud(cut('clouds',b),(70,84,112),(150,166,194)),SMALL)
WIDE,at,x,y,row=1560,{},0,0,0
for n in sorted(P,key=lambda n:-P[n].height):
    w,h=P[n].size
    if x+w>WIDE: x=0; y+=row+4; row=0
    at[n]=[x,y,w,h]; x+=w+4; row=max(row,h)
S=Image.new('RGBA',(WIDE,y+row))
for n,(x,y,w,h) in at.items(): S.paste(P[n],(x,y))
S.save('assets/land.webp',quality=78,method=6,alpha_quality=80)
print(S.size,'LAND={'+','.join(f'{n}:{at[n]}'.replace(' ','') for n in P)+'};')
