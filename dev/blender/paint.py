"""Turns a clean render into the game's painted look: brush clumps, few hard bands of light, ink lines, hatching."""
import sys,OpenEXR,numpy as np,cv2
from PIL import Image
def load(p):
    d={}
    for q in OpenEXR.File(p).parts:
        for k,v in q.channels.items(): d[k.replace('ViewLayer.','')]=v.pixels.astype('f4')
    N=np.stack([d['Normal.X'],d['Normal.Y'],d['Normal.Z']],-1)
    return d['Combined'],d['Depth.Z'],N,np.rint(d['Object Index.X']).astype('i4'),d['Diffuse Color'][...,:3]
enc=lambda x:np.where(x<.0031,x*12.92,1.055*np.maximum(x,1e-6)**(1/2.4)-.055)
lum=lambda c:c[...,0]*.3+c[...,1]*.59+c[...,2]*.11
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def fnoise(h,w,sx,sy,seed,ang=0,oct=3):
    r=np.random.RandomState(seed); out=np.zeros((h,w),'f4'); amp=1; tot=0
    for o in range(oct):
        n=r.rand(max(4,int(h/sy)+6),max(4,int(w/sx)+6)).astype('f4'); D=int(np.hypot(h,w))+4
        big=cv2.resize(n,(D,D),interpolation=cv2.INTER_CUBIC) if ang else cv2.resize(n,(w,h),interpolation=cv2.INTER_CUBIC)
        if ang: M=cv2.getRotationMatrix2D((D/2,D/2),ang,1); big=cv2.warpAffine(big,M,(D,D),borderMode=cv2.BORDER_REFLECT)[(D-h)//2:(D-h)//2+h,(D-w)//2:(D-w)//2+w]
        out+=big*amp; tot+=amp; amp*=.5; sx/=2; sy/=2
    return out/tot
def kuwahara(img,R,q=9.):
    """Sectors round each pixel; the calmest ones win: flat clumps with crisp borders, like laid paint."""
    y,x=np.mgrid[-R:R+1,-R:R+1].astype('f4'); r=np.hypot(x,y); a=np.arctan2(y,x); num=np.zeros_like(img); den=np.zeros(img.shape[:2]+(1,),'f4'); L=lum(img)
    for k in range(8):
        da=np.angle(np.exp(1j*(a-k*np.pi/4))); w=np.exp(-(da/.42)**2)*np.exp(-(r/(R*.62))**2)*(r<=R); w[R,R]=.02; w/=w.sum(); w=w.astype('f4')
        m=cv2.filter2D(img,-1,w); l=cv2.filter2D(L,-1,w); v=np.maximum(cv2.filter2D(L*L,-1,w)-l*l,0); g=1/(1+(np.sqrt(v)*255)**(q*.5))
        num+=m*g[...,None]; den+=g[...,None]
    return num/den
def bands(s,edges,soft):
    """s (0..1) to steps; the borders wander a little, as a hand would leave them."""
    out=np.zeros_like(s); lv=np.linspace(0,1,len(edges)+1)
    for e,(a,b) in zip(edges,zip(lv,lv[1:])): out+=(b-a)*ss(e-soft,e+soft,s)
    return out
def paint(path,px,thin=(99,170),ink=(.035,.03,.045),k_out=.0125,k_in=.0050,seed=3,band=.62,sat=.80,gain=1.0,noout=False,expo=1.0,lohi=None,hatch=.26,rich=(),ret=False,hlk=.07,hole=None,lift=0.,brush=1.,cold=(.44,.54,.70)):
    C,Z,N,I,A=load(path); h,w=I.shape
    if hole:
        x0,z1,hw,H=hole; q=np.zeros((h*4,w*4),'u1'); sp=H-hw*1.08; B=lambda t,a,b,c,d:(1-t)**3*a+3*(1-t)**2*t*b+3*(1-t)*t*t*c+t**3*d
        L_=[(B(t,-hw,-hw,-hw*.4,0),B(t,sp,sp+hw*.58,H-hw*.12,H)) for t in np.linspace(0,1,30)]; P=[(-hw,-.12)]+L_+[(-x,z) for x,z in L_[::-1]]+[(hw,-.12)]
        cv2.fillPoly(q,[np.array([((x-x0)*px*4,(z1-z)*px*4) for x,z in P],'i4')],255); q=cv2.dilate(cv2.resize(q,(w,h),interpolation=cv2.INTER_AREA),np.ones((3,3)))/255.
        out_=((I>=40)&(I<=59)|(Z>8.59))&(q<.5); C=C.copy(); C[out_]=0; I=np.where(out_,0,I)
    al=np.clip(C[...,3],0,1); rgb=C[...,:3]/np.maximum(al,1e-3)[...,None]*expo; rgb[al<.01]=0
    u=px/360.; img=enc(np.clip(rgb,0,4)); img=np.where(img>.8,.8+.2*(1-np.exp(-(img-.8)/.2)),img).astype('f4')
    p=kuwahara(img,max(2,int(round(4*u)))); p=.35*img+.65*p if False else p
    # light only = picture without its own colour; pressed into bands
    sh=lum(np.clip(rgb,0,8))/(lum(A)+.02); sh=cv2.bilateralFilter(np.log2(sh+.02).astype('f4'),0,.6,4*u); m=al>.5
    lo,hi=lohi or (float(np.percentile(sh[m],4)),float(np.percentile(sh[m],97)))
    if ret: return lo,hi
    s=np.clip((sh-lo)/(hi-lo),0,1); wob=(fnoise(h,w,26*u,9*u,seed,-32)-.5)*.16
    b=bands(np.clip(s+wob,0,1),(.20,.40,.60,.80),.030); target=lo+(hi-lo)*(b*1.06-.03); f=2**((target-sh)*band/2.2); p=np.clip(p*f[...,None],0,1)
    # hatching: short slanted strokes where light turns to shade
    ha=fnoise(h,w,30*u,2.6*u,seed+5,-38,2); hz=ss(.12,.24,s)*(1-ss(.44,.60,s)); st=ss(.575,.615,ha)*hz; p*=(1-hatch*st)[...,None]
    hl=ss(.60,.64,fnoise(h,w,26*u,2.4*u,seed+9,-38,2))*ss(.74,.88,s); p=p+(np.array([1,.93,.80])-p)*(hlk*hl)[...,None]
    # grade: deep cool shadows, cream lights, less saturation than a render
    p=np.clip(p,0,1)**(1-lift); L=lum(p)[...,None]; rk=cv2.GaussianBlur(np.isin(I,np.arange(*rich)).astype('f4'),(0,0),1.2)[...,None] if rich else 0; p=L+(p-L)*(sat+(1.6-sat)*rk); t=np.clip(L,0,1); t2=t*t*(3-2*t); p=p*(1+(t2-t)*.75/np.maximum(t,.05)); 
    p=p*(1-.10*(1-t)*np.array([.6,.35,-.5]))*gain; p=np.clip(p,0,1)
    if hole and (I==51).any(): # the far end of the passage: a breath of cold light, strongest near its floor
        yy,xx=np.mgrid[0:h,0:w]; zf=z1-yy/px; xf=x0+xx/px; g=np.exp(-((zf-.55)/.62)**2-(xf/.30)**2)*(.88+.24*fnoise(h,w,60*u,60*u,seed+20)); c=np.array([.055,.080,.135])+(np.array([.43,.56,.72])-np.array([.055,.080,.135]))*np.clip(g,0,1)[...,None]
        k=cv2.GaussianBlur((I==51).astype('f4'),(0,0),.7)[...,None]; p=p*(1-k)+c*k
    if rich: p=np.clip(p*(1+rk*np.array([.20,.10,-.12])),0,1)
    # snow keeps its form: blue in the hollows, never plain white
    sn=(I==90)&(lum(A)>.27)
    if sn.any():
        q=ss(.40,.94,s+wob*1.6*brush); q=.55*q+.45*bands(np.clip(q,0,1),(.3,.6,.85),.05); col=np.array(cold)*(1-q)[...,None]+np.array([.93,.92,.90])*q[...,None]
        k=cv2.GaussianBlur(sn.astype('f4'),(0,0),.7)[...,None]; p=p*(1-k)+col*k
    # ink
    zz=np.where(m,Z,1e3); near=np.minimum.reduce([np.roll(zz,1,0),np.roll(zz,-1,0),np.roll(zz,1,1),np.roll(zz,-1,1),zz])
    dz=(np.minimum(zz,60)-np.minimum(near,60)); eo=(~m)&(cv2.dilate(m.astype('u1'),np.ones((3,3)))>0)
    hair=lambda q:(q>5200)&(q<5300) # straw and needles: finer than a line of ink, a bundle gets one only round it (kit.py: HAIR)
    ed=np.zeros((h,w),bool); cr=np.zeros((h,w),bool); q=np.isin
    for ax in (0,1):
        o=np.roll(I,1,ax); both=m&np.roll(m,1,ax); ed|=both&(o!=I)&~(((o>=thin[0])&(o<=thin[1]))&((I>=thin[0])&(I<=thin[1])))&~(hair(o)&hair(I))
        cr|=both&(o!=I)&(((o>=thin[0])&(o<=thin[1]))&((I>=thin[0])&(I<=thin[1]))); cr|=both&((N*np.roll(N,1,ax)).sum(-1)<.70)&~(hair(o)&hair(I))
    ed|=m&(dz>.05)&~((I>=thin[0])&(I<=thin[1]))&~hair(I); ed[[0,-1]]=ed[:,[0,-1]]=False; cr[[0,-1]]=cr[:,[0,-1]]=False
    lies=lambda q:(q>=5300)&(q<5350); blade=lambda q:(q>=5231)&(q<5240) # ground thin snow lies on, and blades of grass: no line of ink there
    for ax in (0,1): o=np.roll(I,1,ax); no=(lies(o)&(I==90))|(lies(I)&(o==90))|((blade(o)|blade(I))&(o>0)&(I>0)); ed&=~no; cr&=~no
    dist=lambda e:cv2.distanceTransform((~e).astype('u1'),cv2.DIST_L2,5) if e.any() else np.full((h,w),99,'f4')
    wn=fnoise(h,w,30*u,30*u,seed+2)
    line=lambda d,wd:1-ss(wd-.8,wd+.8,d)
    wi=k_in*px*(.35+1.5*wn)*(1.45-.8*s); a1=line(dist(ed),wi)*ss(.0,.7,wi)*.92; a2=line(dist(cr),wi*.5)*.5
    a=np.maximum(a1,a2)*al
    # a light seam beside the ink on the lit side
    M=np.float32([[1,0,1.9*u],[0,1,2.1*u]]); lit=cv2.warpAffine(a1.astype('f4'),M,(w,h))*(1-a1)*ss(.45,.7,s); p=p+(np.array([1,.92,.78])-p)*(.26*lit)[...,None]
    p=p*(1-a[...,None])+np.array(ink)*a[...,None]
    if noout: A2=al
    else:
        do=cv2.distanceTransform((~m).astype('u1'),cv2.DIST_L2,5); wo=k_out*px*(.75+.6*wn); ao=line(do,wo); A2=np.maximum(al,ao)
        p=p*al[...,None]+np.array(ink)*(1-al[...,None])
        di=cv2.distanceTransform(m.astype('u1'),cv2.DIST_L2,5); e2=line(di,k_out*px*.32)*.9; p=p*(1-e2[...,None])+np.array(ink)*e2[...,None]
    return (np.dstack([np.clip(p,0,1),A2])*255+.5).astype('u1')
def down(a,k):
    f=a.astype('f4')/255; f[...,:3]*=f[...,3:]; h,w=a.shape[:2]; g=cv2.resize(f,(round(w*k),round(h*k)),interpolation=cv2.INTER_AREA)
    bl=cv2.GaussianBlur(g,(0,0),.8); g=np.clip(g+.45*(g-bl),0,1); g[...,:3]=np.where(g[...,3:]>0,g[...,:3]/np.maximum(g[...,3:],1e-3),0); return (np.clip(g,0,1)*255+.5).astype('u1')
if __name__=='__main__':
    ims=[Image.fromarray(paint(a,float(sys.argv[2]))) for a in sys.argv[3:]]; W=sum(i.width for i in ims); o=Image.new('RGB',(W,ims[0].height),(52,50,54)); x=0
    for i in ims: o.paste(i,(x,0),i); x+=i.width
    o.save(sys.argv[1])
def mist(path,px,seed=3,deep=(.17,.21,.31),pale=(.80,.84,.90),lohi=None,**_):
    """Clouds: the same clumps of the brush and a few tones, but no ink; they thin out in strokes. deep, pale: their shade, their lit side."""
    C=load(path)[0]; h,w=C.shape[:2]; u=px/100.; al=np.clip(C[...,3],0,1); L=lum(C[...,:3])/np.maximum(al,.02); L=np.where(al<.02,0,L)
    k=cv2.GaussianBlur(al,(0,0),3*u)+1e-3; L=np.where(al<.12,cv2.GaussianBlur(L*al,(0,0),3*u)/k,L); q=np.dstack([L,L,al]).astype('f4'); q=kuwahara(q,max(2,int(round(5*u))))
    L,al=q[...,0],q[...,2]; m=al>.25; lo,hi=lohi or (float(np.percentile(L[m],5)),float(np.percentile(L[m],97))); s=np.clip((L-lo)/(hi-lo),0,1)
    s=np.clip(s+(fnoise(h,w,34*u,12*u,seed,-14)-.5)*.16,0,1); b=.45*s+.55*bands(s,(.18,.36,.55,.76),.045); d,p=np.array(deep),np.array(pale); col=d+(p-d)*b[...,None]
    st=fnoise(h,w,60*u,5*u,seed+4,-5); al=ss(.05,.95,al*1.12+(st-.5)*.35*(1-al)); e=np.ones((h,w),'f4'); n=int(14*u); r=np.linspace(0,1,n); e[:,:n]*=r; e[:,-n:]*=r[::-1]; e[:n]*=r[:,None]; e[-n:]*=r[::-1,None]
    return (np.dstack([np.clip(col,0,1),al*e])*255+.5).astype('u1')
