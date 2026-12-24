from PIL import Image,ImageDraw,ImageFilter,ImageChops
import numpy as np, math, random
A='/home/user/The-Hollow-Estate/assets/'
def sil(k,h=900):
    i=Image.open(A+f'e-{k}.webp').convert('RGBA'); a=i.split()[3].resize((int(i.width*h/i.height),h),Image.LANCZOS)
    return a.point(lambda v:0 if v<70 else min(255,int((v-70)*1.9)))
def pad(a,l,t,r,b): o=Image.new('L',(a.width+l+r,a.height+t+b),0); o.paste(a,(l,t)); return o
def cut(a,poly): m=Image.new('L',a.size,0); ImageDraw.Draw(m).polygon(poly,fill=255); m=m.filter(ImageFilter.GaussianBlur(3)); return ImageChops.multiply(a,m),ImageChops.multiply(a,ImageChops.invert(m))
def rot(a,piv,deg,dx=0,dy=0,sc=1.0):  # deg > 0 = clockwise on screen
    t=math.radians(deg); c,s=math.cos(t)/sc,math.sin(t)/sc; px,py=piv; X,Y=px+dx,py+dy
    return a.transform(a.size,Image.AFFINE,(c,s,px-c*X-s*Y,-s,c,py+s*X-c*Y),Image.BICUBIC)
def limb(d,pts,w0,w1,n=60,pw=1.0,fill=255):  # a tapered curve through control points (Catmull-Rom)
    P=[pts[0]]+pts+[pts[-1]]; out=[]
    for i in range(1,len(P)-2):
        for j in range(n):
            t=j/n; p0,p1,p2,p3=P[i-1],P[i],P[i+1],P[i+2]
            out.append(tuple(.5*((2*p1[k])+(-p0[k]+p2[k])*t+(2*p0[k]-5*p1[k]+4*p2[k]-p3[k])*t*t+(-p0[k]+3*p1[k]-3*p2[k]+p3[k])*t**3) for k in (0,1)))
    N=len(out)
    for i,(x,y) in enumerate(out): w=w0+(w1-w0)*(i/N)**pw; d.ellipse([x-w,y-w,x+w,y+w],fill=fill)
S=1.5 # preview (600) -> mask (900)
# ---- the hulk lifts both fists
h=sil('hulk'); L,T=330,420; h=pad(h,L,T,150,20); q=lambda pts:[(x*S+L,(y-10)*S+T) for x,y in pts]
far,h=cut(h,q([(-10,480),(-10,370),(75,270),(112,205),(150,178),(170,215),(172,262),(150,330),(95,360),(90,480)]))
near,h=cut(h,q([(303,118),(350,95),(445,130),(450,456),(350,456),(338,430),(340,330),(352,250),(330,205),(306,175)]))
head,h=cut(h,q([(30,60),(60,15),(125,8),(158,52),(160,120),(140,196),(100,222),(50,205),(30,140)]))
head=rot(head,q([(140,130)])[0],-6,-62,-50,1.08)
d=ImageDraw.Draw(h); lb=lambda pts,a,b:limb(d,[q([p])[0] for p in pts],a,b)
lb([(292,120),(306,190),(300,262),(290,330)],34,30); lb([(262,96),(300,120)],40,44); lb([(168,200),(182,262),(190,320)],34,40); lb([(96,92),(130,112),(190,130)],38,58) # shoulder, flank and chest closed again
p1=q([(150,205)])[0]; p2=q([(312,140)])[0]
up=rot(far,p1,158,p2[0]-p1[0]+4,p2[1]-p1[1]+26,1.06); far=rot(far,p1,60,14,22,1.18); near=up
hulk=ImageChops.lighter(ImageChops.lighter(h,far),near)
from scipy import ndimage as nd
hulk=ImageChops.lighter(hulk,head); smooth=hulk.filter(ImageFilter.GaussianBlur(5)).point(lambda v:0 if v<110 else min(255,(v-110)*5))
x=np.maximum(np.array(hulk),np.array(smooth)); lab,n=nd.label(x>60,np.ones((3,3))); sz=nd.sum(x>60,lab,range(1,n+1)); x[lab!=1+int(np.argmax(sz))]=0; hulk=Image.fromarray(x)
# ---- the widow opens her arms; long fingers hang over whoever stands before her
w=sil('widow'); w=pad(w,330,190,330,10); cx=330+int(246*900/640*.48); d=ImageDraw.Draw(w); random.seed(4)
for s in (-1,1):
    sh=(cx+s*30,372); el=(cx+s*118,452); wr=(cx+s*(150 if s<0 else 142),318 if s<0 else 338); k0=.98 if s<0 else .88
    limb(d,[sh,el],34,25); limb(d,[el,(el[0]+s*22,(el[1]+wr[1])/2),wr],25,11)
    for k in range(8): # torn sleeve hanging off the forearm and the elbow
        t=k/7; x=sh[0]+(el[0]-sh[0])*t+s*8; y=sh[1]+(el[1]-sh[1])*t+14; limb(d,[(x,y),(x+s*4,y+60),(x+s*random.uniform(-14,12),y+random.uniform(110,215))],17,1.2)
    d.ellipse([wr[0]-24,wr[1]-34,wr[0]+24,wr[1]+16],fill=255)
    for k,(an,l,f) in enumerate([(-62,92,8.5),(-20,176,7.6),(-1,196,7.6),(17,182,7.2),(37,140,7)]): # thumb inward, four long fingers up, tips curling toward the head
        l*=k0; r=math.radians(-an); bs=(wr[0]+s*(k-2)*9.5,wr[1]-22-(4-abs(k-2)*2)); dr=(s*math.sin(-r),-math.cos(r))
        k1=(bs[0]+dr[0]*l*.40,bs[1]+dr[1]*l*.40); k2=(bs[0]+dr[0]*l*.74-s*l*.02,bs[1]+dr[1]*l*.72); tp=(bs[0]+dr[0]*l*.86-s*l*.17,bs[1]+dr[1]*l*.93)
        limb(d,[bs,k1,k2,tp],f,1.0,pw=1.25); d.ellipse([k1[0]-f*1.0,k1[1]-f*.9,k1[0]+f*1.0,k1[1]+f*.9],fill=255); d.ellipse([k2[0]-f*.62,k2[1]-f*.6,k2[0]+f*.62,k2[1]+f*.6],fill=255)
arr=np.array(w); out=np.zeros_like(arr); H0,W0=arr.shape; X=np.arange(W0) # thrown from below: the higher, the wider
for y in range(H0): z=1+.62*(1-y/H0); out[y]=np.interp((X-cx)/z+cx,X,arr[y],left=0,right=0)
w=Image.fromarray(out); CX=cx/W0; print('widow axis',CX)
widow=w
wolf=pad(sil('wolf',760),40,40,40,10)
# ---- the drowned miller's arm: seen flat on the floor, hand to the left
W,H=1500,460; v=Image.new('L',(W,H),0); d=ImageDraw.Draw(v); wr=(455,250)
limb(d,[(1495,236),(1330,246),(1130,268),(960,258),(720,236),wr],44,15,pw=.75)
limb(d,[(505,244),(440,240),(400,250)],16,33)
d.ellipse([930,232,1000,286],fill=255) # elbow
for b,k,k2,t in [((410,226),(318,128),(214,70),(96,66)),((388,238),(262,166),(140,128),(14,150)),((384,254),(246,236),(122,236),(-2,276)),((394,274),(276,306),(172,348),(66,418)),((432,280),(398,352),(330,404),(238,418))]:
    limb(d,[b,k,k2,t],13,1.4,pw=1.1); d.ellipse([k[0]-14,k[1]-12,k[0]+14,k[1]+12],fill=255); d.ellipse([k2[0]-9.5,k2[1]-8,k2[0]+9.5,k2[1]+8],fill=255)
g=np.array(v).astype(float); g[:, 1240:]*=np.clip(1-(np.arange(W-1240)/240),0,1)[None,:]; v=Image.fromarray(g.astype('uint8'))
arm=v
for n,m in [('hulk',hulk),('widow',widow),('wolf',wolf),('arm',arm)]:
    m=m.filter(ImageFilter.GaussianBlur(1.6)); print(n,m.size)
    o=Image.new('RGBA',m.size,(0,0,0,0)); o.putalpha(m); o.save(f'm-{n}.png')
W=Image.new('RGB',(2600,1400),(150,140,120)); x=0
for m in (hulk,widow,wolf): W.paste((12,10,12),(x,0),m); x+=m.width+10
W.paste((12,10,12),(1080,960),arm); W.resize((1500,808)).save('mm.png')
