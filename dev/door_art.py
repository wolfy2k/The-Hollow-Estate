"""The two shut leaves of the estate's doors: assets/door.webp, drawn by js/scene-doors.js (doorLeaves). Guide: docs/LAND-ART.md
   python dev/door_art.py      (needs Pillow and numpy)
   dev/door/leaves.webp is a render of a Blender model. Here it is brought down to the look of the game: dark brown boards of one
   tone each with a hint of grain, dark iron, a breath of frost at the foot. The picture fills the opening of the doorway."""
import numpy as np
from PIL import Image,ImageFilter
LEFT,RIGHT=(0,0,132,569),(136,0,268,569) # where the leaves lie on the render
W,H=256,576                              # px of the picture: the whole opening
WOOD=(27,17,10),(114,80,49)              # the darkest and the lightest a board gets
IRON,SHINE=(17,20,26),(92,100,116)
HINGES,RING=(.300,.748),.565             # how far down the leaf they are
def rgb(c): return np.array(c)/255
def sm(v,a,b): t=np.clip((v-a)/(b-a),0,1); return t*t*(3-2*t)
def soft(a,r):
    im=Image.fromarray((np.clip(a,0,1)*255).astype('uint8')).filter(ImageFilter.GaussianBlur(r)); return np.asarray(im).astype(float)/255
def boards(L,al):
    """One tone for each upright strip: the middle one of all its light."""
    h,w=L.shape; a,b=int(h*.2),int(h*.9); m=[np.median(L[a:b,j][al[a:b,j]>.5]) if (al[a:b,j]>.5).any() else .3 for j in range(w)]
    return np.convolve(np.pad(m,4,'edge'),np.ones(9)/9,'valid')[None]*np.ones((h,1))
def leaf(box,right):
    x=np.asarray(Image.open('dev/door/leaves.webp').convert('RGBA').crop(box)).astype(float)/255; al,c=x[...,3],x[...,:3]; h,w=al.shape
    L=c@[.3,.59,.11]; grey=1-(c.max(2)-c.min(2))/(c.max(2)+.02) # iron and frost have little colour
    y=np.linspace(0,1,h)[:,None]*np.ones((1,w)); u=np.linspace(0,1,w)[None]*np.ones((h,1)); u=1-u if right else u
    ring=sm(.055-abs(y-RING),0,.004)*sm(u,.60,.64); parts=np.maximum.reduce([ring]+[sm(.040-abs(y-at),0,.004) for at in HINGES])
    iron=soft(sm(grey-.60,0,.12)*sm(.50-L,0,.12),.7)*np.where(y>.93,.25,1); iron=np.clip(iron*(.55+.6*parts),0,1)
    seam=(1-sm(soft(L,.6),.05,.15))*(1-iron); mid=boards(L,al)
    t=np.clip(.40+(mid-np.median(mid))*2.2+(soft(L,9)-mid)*.35+(soft(L,.8)-soft(L,6))*.75,0,1)[...,None]
    wood=(rgb(WOOD[0])+(rgb(WOOD[1])-rgb(WOOD[0]))*t)*(1-.80*seam)[...,None]
    met=rgb(IRON)+rgb(SHINE)*(sm(soft(L,.6),.10,.40)*(.42+.75*ring))[...,None]
    ice=(sm(grey,.6,.9)*sm(L,.40,.7)*(y>.88))[...,None]*.5; c=wood*(1-iron[...,None])+met*iron[...,None]
    return Image.fromarray((np.dstack([np.clip(c*(1-ice)+rgb((128,136,150))*ice,0,1),al])*255).astype('uint8'))
D=Image.new('RGB',(W,H),(13,9,6)); k=1.075 # a little wider than the opening: the arch of the game is cut out of it
for box,right,at in ((LEFT,False,130),(RIGHT,True,2)):
    im=leaf(box,right).resize((round(132*k),579),Image.LANCZOS); D.paste(im,(round(W/2-at*k),0),im)
f=np.clip((np.arange(H)-H*.76)/(H*.24),0,1)[:,None,None]*.30; D=np.asarray(D)*(1-f)+np.array((150,160,172))*f # hoarfrost up the boards
Image.fromarray(D.round().astype('uint8')).save('assets/door.webp',quality=92,method=6)
