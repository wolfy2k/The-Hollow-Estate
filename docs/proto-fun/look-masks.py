# natural silhouettes, thrown softly: blur grows with distance, smoke-like mottling, edges that dissolve instead of ending
from PIL import Image,ImageFilter
import numpy as np
from scipy import ndimage as nd
exec(open('masks.py').read().split("S=1.5 #")[0])
rng=np.random.default_rng(7)
def noise(h,w,cell,oct=4):
    out=np.zeros((h,w)); a=1; t=0
    for o in range(oct):
        c=max(3,cell/2**o); g=rng.random((int(h/c)+4,int(w/c)+4)); z=nd.zoom(g,(h/(g.shape[0]-3),w/(g.shape[1]-3)),order=3)[:h,:w]; z=np.pad(z,((0,h-z.shape[0]),(0,w-z.shape[1])),mode='edge'); out+=a*z; t+=a; a*=.5
    return np.clip(out/t,0,1)
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def make(name,a,s_near,s_far,fade,far='top',warp=6,mott=.24):
    m=np.array(a).astype(float)/255; h,w=m.shape; Y,X=np.mgrid[0:h,0:w]
    # the outline wavers a little, like light through old glass
    n1,n2=noise(h,w,90,3)-.5,noise(h,w,90,3)-.5; m=nd.map_coordinates(m,[Y+n1*warp*2,X+n2*warp*2],order=1)
    d=(1-Y/h) if far=='top' else (1-X/w) if far=='left' else np.zeros_like(m)
    S=np.linspace(s_near,s_far,6); st=[nd.gaussian_filter(m,s) for s in S]; q=np.clip(d,0,1)*5; i=np.minimum(4,q.astype(int)); f=q-i; st=np.stack(st)
    m=np.take_along_axis(st,i[None],0)[0]*(1-f)+np.take_along_axis(st,(i+1)[None],0)[0]*f
    n=noise(h,w,150,4); m*=1-mott*ss(.35,.75,n)                       # uneven, as on a rough wall
    m*=fade(X/w,Y/h,noise(h,w,120,4)); m+= (rng.random((h,w))-.5)*.012*(m>.01)   # grain against banding
    o=np.zeros((h,w,4),'uint8'); o[...,0:3]=(9,8,14); o[...,3]=(np.clip(m,0,1)*255).astype('uint8'); Image.fromarray(o).save(f'n-{name}.png'); print(name,w,h); return Image.fromarray(o)
P=60
hulk=pad(sil('hulk',860),P,P,P,P); wid=Image.fromarray((nd.binary_fill_holes(np.array(sil('widow',900))>128)*255).astype('uint8')); wid=ImageChops.lighter(wid,sil('widow',900)); wolf=pad(sil('wolf',760),P,P,P,P)
arr=np.array(pad(wid,150,P,150,P)); H0,W0=arr.shape; cx=150+wid.width*.48; X=np.arange(W0); out=np.zeros_like(arr) # thrown from below: the higher, the wider
for y in range(H0): z=1.08+.50*(1-y/H0); out[y]=np.interp((X-cx)/z+cx,X,arr[y],left=0,right=0)
wid=Image.fromarray(out); print('widow axis',cx/W0)
A=make('hulk',hulk,2.5,6,lambda x,y,n:1-ss(.62,.98,y+(n-.5)*.35))
B=make('widow',wid,2.5,7,lambda x,y,n:1-ss(.60,1.0,y+(n-.5)*.4))
C=make('wolf',wolf,4,6.5,lambda x,y,n:(1-ss(.34,.80,x+(n-.5)*.42))*(1-ss(.50,.86,y+(n-.5)*.35)),warp=5)
arm=Image.open('m-arm.png').split()[3]; D=make('arm',pad(arm,P,P,P,P),2.6,3,lambda x,y,n:1-ss(.55,1.0,x+(n-.5)*.3),far='left',warp=7,mott=.15)
W=Image.new('RGB',(2500,1150),(112,98,84)); x=0
for i in (A,B,C): W.paste(i,(x,0),i); x+=i.width-40
W.paste(D,(x-1500,640),D); W.resize((1500,690)).save('mm.png')
