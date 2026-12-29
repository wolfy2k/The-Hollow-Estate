"""What the rooms are built of: stone, plaster, brick, oak, windows, the grand stair; the mine's hewn rock, its roof and its track.
   python walls.py <out> [name ...]     units and helpers as in furniture.py. Stone, plaster, boards and cloth are grey: the game gives each
   room its colour (js/scene-interior-stuff.js). Strips repeat every W units (docs/ROOM-ART.md); a floor is seen from straight above."""
from furniture import *
import numpy as np
from road import blob
GREY=[('#5b5e63','#85888d'),('#666a70','#92959a'),('#50545a','#787c82'),('#6f7277','#9da0a4'),('#5d5b59','#898682')]
def gs(q=0): return plain('gs%d'%(q%5),*GREY[q%5],rough=.9,scale=6,aod=.07,shade='#15161a')
def mortar(): return plain('mort','#2b2d32','#46494f',1,14,.05,'#08090b')
def gwood(a='X',q=0): return wood('gw%s%d'%(a,q),a,dark=('#4b4540','#3f3a36')[q],mid=('#857b71','#6d655d')[q],light=('#b0a596','#92887c')[q],worn='#d8cdbd')
def stone(x0,x1,z0,z1,q,sd,out=0.,g=.007,rise=.034,rough=1.,mat=None,idx=None):
    """One dressed stone in a wall: a worn face with rounded, chipped edges, g of mortar round it; out: how far it stands proud."""
    w,h=x1-x0-2*g,z1-z0-2*g; nu,nv=max(7,int(w*30)),max(7,int(h*30)); a,b=(N(sd,1.3)*.03,N(sd,7.1)*.03)
    def f(u,v):
        d=min(min(u,1-u)*w,min(v,1-v)*h); c=min(u,1-u)*w+min(v,1-v)*h; chip=max(0,.055+.05*N(sd,round(u),round(v))*2-c)*.8
        y=-out-rise*(1-math.exp(-d/.022))+(.013*N(u*w*3.5+sd,v*h*3.5,sd)+.006*N(u*w*12,v*h*12,sd))*rough-a*(u-.5)*rough-b*(v-.5)*rough+chip if d>1e-6 else .05
        return Vector((x0+g+w*u+.010*rough*N(v*h*6,sd,1),y,z0+g+h*v+.010*rough*N(u*w*5,sd,2)))
    return grid('st',f,nu,nv,mat or gs(q),None,idx)
def back(x0,x1,z0,z1,y=.012,mat=None): return grid('mortar',lambda u,v:Vector((x0+(x1-x0)*u,y+.010*N(u*(x1-x0)*7,v*(z1-z0)*7),z0+(z1-z0)*v)),int((x1-x0)*16),int((z1-z0)*16),mat or mortar())
def crack(pts,r=.006): return tube('crack',pts,r,plain('crk','#050608','#0b0c0f',1),None,False,5301)
def ashlar(v,W=10.,H=5.):
    rnd=random.Random(11); back(-.1,W+1.1,-.1,H+.1); z=-.06
    while z<H:
        h=rnd.choice((.38,.44,.50,.56)); L=[]; t=0
        while t<W-.3: w=rnd.uniform(.52,1.36); L.append(w); t+=w
        x=-rnd.random()*.8; k=W/t
        for w in L:
            w*=k; q=rnd.choice((0,0,1,1,2,3,4)); sd=rnd.random()*90; out=rnd.uniform(-.004,.026)
            for o in (0,W):
                if x+o>W+1.05: continue
                stone(x+o,x+o+w,z,z+h,q,sd,out)
            x+=w
        z+=h
    return (0,W+1,0,H)
def tiles(v,W=8,H=6):
    """A floor from above: square flags, some sunk, cracked, one or two broken."""
    rnd=random.Random(5); back(-.1,W+.1,-.1,H+.1,.0)
    for i in range(W):
        for j in range(H):
            sd=rnd.random()*90; stone(i,i+1,j,j+1,rnd.choice((0,1,1,3)),sd,rnd.uniform(-.010,.010),.009,.026,.6)
            if rnd.random()<.24:
                a=rnd.uniform(0,TAU); x,z=i+rnd.uniform(.3,.7),j+rnd.uniform(.3,.7); P=[]
                for k in range(-6,7): t=k*.13; px=x+math.cos(a)*t+.09*N(t*4,sd); pz=z+math.sin(a)*t+.09*N(t*4,sd,3); P+=[(px,-.043,pz)] if i+.03<px<i+.97 and j+.03<pz<j+.97 else []
                if len(P)>3: crack(P,.008)
    return (0,W,0,H)
def boards(v,W=8.4,H=7.74):
    """Floorboards from above, in three lengths, nailed at their ends."""
    rnd=random.Random(8); L=H/3; back(-.1,W+.1,-.1,H+.1,.02); nail=plain('nail','#1c1e22','#4a4e55',.5)
    for i in range(20):
        o=rnd.choice((0,.33,.66,.5))*L+rnd.uniform(-.1,.1)
        for j in range(-1,4):
            z0=o+j*L; k=random.Random(i*7+j%3); y=k.uniform(-.012,.012); q=k.random()<.4
            if z0>H or z0+L<0: continue
            box('bd',(i*.42+.21,y,z0+L/2),(.408,.05,L-.012),gwood('Z',q),None,(3,1,14),.005,.012,(0,0,k.uniform(-.03,.03)),seed=i*3.1+(j%3))
            for zz in (z0+.07,z0+L-.07):
                for s in (-.12,.12): dome('nl',(i*.42+.21+s,y-.026,zz),.017,nail,None,'Y',.4)
    return (0,W,0,H)
def plaster(v,W=10.,H=4.4):
    """Two coats of old plaster: the upper one has flaked off here and there."""
    A=TAU/W; around=lambda x,fx,z,k:N(math.cos(x*A)*fx,math.sin(x*A)*fx,z+k)
    lo=plain('coat1','#5f5d5a','#7d7a75',1,5,.06,'#2a2928'); hi=plain('coat2','#8b8984','#a9a7a2',1,2.2,.06,'#3a3937'); n=int((W+1)*34); m=int(H*34)
    rel=lambda x,z:.030*around(x,3.2,z*1.2,3)+.012*around(x,11,z*5,7)+.005*around(x,30,z*16,1)
    grid('coat1',lambda u,q:(lambda x,z:Vector((x,.018-rel(x,z)*.5,z)))(u*(W+1),q*H),n,m,lo)
    def f(u,q):
        x,z=u*(W+1),q*H; t=around(x,2.4,z*1.0,20)+.45*around(x,8,z*3.4,31)+.16*around(x,26,z*12,9); return Vector((x,-rel(x,z)+.10*max(0,min(1,(t-.36)/.06)),z))
    grid('coat2',f,n,m,hi); rnd=random.Random(4)
    for i in range(9):
        x,z,a=rnd.uniform(.3,W-.3),rnd.uniform(.4,H),rnd.uniform(-2.2,-.9); P=[]
        for k in range(12): P.append((x,-.030-rel(x,z),z)); a+=rnd.uniform(-.6,.6); x+=math.cos(a)*.10; z+=math.sin(a)*.10
        crack(P,.0055)
    return (0,W+1,0,H)
def brick(v):
    """Where the plaster fell: bricks behind a broken edge. What would lie outside the hole is cut off."""
    rnd=random.Random(v*7+2); rx,rz=((.80,.50),(.58,.62),(1.02,.44))[v]; R=lambda a:1+.20*N(math.cos(a)*1.7+v*5,math.sin(a)*1.7,v)+.12*N(math.cos(a)*5,math.sin(a)*5,v+4); red=[plain('br%d'%i,*c,rough=.95,scale=9,aod=.05,shade='#140c0a') for i,c in enumerate((('#50342b','#7a5243'),('#5e3a2e','#8a5a48'),('#42302b','#66493f')))]
    back(-rx*1.5,rx*1.5,-rz*1.5,rz*1.5,.085); j=-8
    for j in range(-6,6):
        for i in range(-6,6):
            x=i*.27+(j&1)*.135; z=j*.115
            if abs(x+.13)<rx*1.4 and abs(z+.06)<rz*1.4 and rnd.random()>.03: stone(x,x+.27,z,z+.115,0,rnd.random()*50,-.070+rnd.uniform(-.010,.018),.008,.022,.8,red[rnd.choice((0,0,1,1,2))])
    pt=lambda a,k:Vector((rx*R(a)*math.cos(a)*k,0,rz*R(a)*math.sin(a)*k)); n=120; m=plain('rim','#77756f','#b3b0a8',1,8,.05,'#33322f')
    def f(u,q):
        a=u*TAU; w=1+.10*q*(1+.6*N(math.cos(a)*6,math.sin(a)*6,v+9)); p=pt(a,w); p.y=(.10 if q==0 else -.012-.012*math.sin(q*3)+.006*N(a*9,q*3)); return p
    grid('rim',f,n,5,m); o=grid('cut',lambda u,q:pt(u*TAU,1.06+1.6*q)+Vector((0,-.006,0)),n,3,m); o.is_holdout=True
    return (-rx*1.45,rx*1.45,-rz*1.45,rz*1.45)
def panel(v,W=8.,H=1.13,n=10):
    """Oak panelling: raised fields between stiles, a chair rail over it, a skirting under it."""
    w=W/n; rnd=random.Random(3); box('bk',(W/2+.5,.05,H/2),(W+1.4,.03,H),gwood('X',1),None,(20,1,2),.004)
    for i in range(-1,n+2):
        x=i*w; q=i%n; k=random.Random(q); box('stile',(x,.0,H*.5),(.150,.060,H),gwood('Z',q%2),None,(2,1,6),.004,.010,seed=q)
        z=.60; box('field',(x+w/2,.018,z),(w-.17,.030,.56),gwood('Z',k.random()<.4),None,(2,1,5),.004,.012,seed=q+20); box('raise',(x+w/2,-.004,z),(w-.29,.036,.43),gwood('Z',k.random()<.5),None,(2,1,5),.004,.028,seed=q+40)
    for z,h,d,y in ((.955,.085,.075,-.004),(.245,.085,.075,-.004)): box('rail',(W/2+.5,y,z),(W+1.4,d,h),gwood('X'),None,(40,1,1),.004,.010,seed=z)
    for z,h,d in ((1.075,.055,.19),(1.030,.045,.13),(.095,.19,.11),(.200,.030,.15)): box('mould',(W/2+.5,-.03,z),(W+1.4,d,h),gwood('X',z<.2),None,(40,1,1),.004,.013,seed=z)
    return (0,W+1,0,H)
def beam(v,W=8.,H=1.):
    """The head of an oak room: a carved moulding and dentils under a heavy beam; over it the joists run out towards us in the dark."""
    X=W/2+.5; L=W+1.4; bx=lambda z,h,d,q=0,b=.012:box('bm',(X,-d/2+.05,z),(L,d,h),gwood('X',q),None,(44,1,2),.006,b,seed=z*9)
    bx(.030,.060,.10,1); bx(.075,.040,.16); bx(.290,.250,.20); bx(.175,.030,.24); bx(.405,.045,.27)
    for i in range(-1,56): box('dent',(i*W/48,-.10,.125),(.095,.10,.070),gwood('Z',i%2),None,(1,1,1),.003,.010,seed=i%48)
    for i in range(-1,14):
        q=i%11; e=E('j',None,(i*W/11+.2,-.10,.40),(-.62,0,0)); box('joist',(0,0,.62),(.30,.16,1.4),gwood('Z',q%2),e,(2,1,5),.008,.018,seed=q)
    e=E('c',None,(X,-.02,.40),(-.62,0,0)); [box('lag',(-L/2+(i+.5)*.24,.11,.62),(.232,.02,1.4),gwood('Z',1),e,(1,1,3),.004,.006,seed=i%33) for i in range(int(L/.24))]
    return (0,W+1,0,H)
def pier(v):
    """An engaged column beside a doorway: plinth, drums, a carved capital."""
    box('pl',(0,-.02,.10),(.46,.30,.22),gs(1),None,(3,2,2),.010,.020); box('pl2',(0,-.02,.235),(.38,.26,.06),gs(3),None,(3,2,1),.008,.020); m=[gs(0),gs(1),gs(2)]
    lathe('tor',fine([(.13,.265),(.165,.285),(.160,.325),(.125,.345)],4),gs(3),None,40); z=.34; i=0
    while z<3.50: h=min(3.50-z,(.50,.62,.44,.56)[i%4]); lathe('dr',[(.10,z+.004),(.112,z+.016),(.113+.002*(i%2),z+h/2),(.112,z+h-.016),(.10,z+h-.004)],m[i%3],None,40,wob=lambda a,q,i=i:.0035*N(math.cos(a)*3,math.sin(a)*3,q*3+i)); z+=h; i+=1
    lathe('as',fine([(.115,3.49),(.140,3.505),(.140,3.525),(.118,3.54)],3),gs(3),None,40); lathe('bell',fine([(.115,3.53),(.120,3.60),(.150,3.68),(.205,3.735)],4),gs(1),None,40)
    for k in range(9): a=math.pi+math.pi*(k+.0)/8; p=Vector((math.cos(a),math.sin(a),0)); tube('leaf',[p*.125+Vector((0,0,3.55)),p*.142+Vector((0,0,3.64)),p*.185+Vector((0,0,3.705)),p*.215+Vector((0,0,3.690))],.017,gs(3))
    box('ab',(0,-.02,3.775),(.50,.34,.075),gs(1),None,(4,2,1),.010,.016); box('ab2',(0,-.02,3.845),(.44,.30,.07),gs(0),None,(4,2,1),.010,.014); return (-.30,.30,0,3.89)
def arcpt(t,st=4.,rise=.59):
    x=st*t; return Vector((x,0,4*rise*t*(1-t))),Vector((-4*rise*(1-2*t)/st,0,1)).normalized()
def wedge(P,y0,y1,mat,sd=0): return prism('ws',[(p.x+.006*N(p.x*9,p.z*9,sd),p.z+.006*N(p.z*9,p.x*9,sd)) for p in P],y0,y1,mat,None,.006,.016)
def vault(v,st=4.):
    """One bay of a low vault: a rib of cut stones from corbel to corbel, over it the vault in the dark."""
    for lo,hi,y0,y1,n,off in ((0,.17,-.16,.10,15,0),(.185,.40,-.02,.10,13,.5),(.415,.62,.03,.10,14,0)):
        for i in range(n+(off>0)):
            a,b=max(0,(i-off)/n+.003),min(1,(i-off+1)/n-.003); P=[]
            for r,T in ((lo,(a,(a+b)/2,b)),(hi,(b,(a+b)/2,a))): P+=[(lambda p,q:p+q*r)(*arcpt(t)) for t in T]
            wedge(P,y0,y1,gs(i*2+(1 if lo else 0)) if lo<.1 else plain('dkst%d'%(i%2),('#24262b','#1d1f24')[i%2],('#3a3d44','#31343a')[i%2],1,6,.07,'#0a0b0d'),i)
    tube('roll',[arcpt(i/40)[0]+arcpt(i/40)[1]*.02+Vector((0,-.165,0)) for i in range(41)],.032,gs(3))
    for x in (0,st): box('ab',(x,-.10,-.03),(.36,.26,.075),gs(1),None,(3,2,1),.008,.014); prism('cb',[(x-.15,-.07),(x+.15,-.07),(x+.095,-.20),(x-.095,-.20)],-.20,.05,gs(0),None,.006,.02); dome('kn',(x,-.08,-.215),.085,gs(3),None,'Y',1.)
    return (-.22,st+.22,-.32,1.24)
def lancet(hw,H,n=22,k=0.,low=0.):
    """The pointed arch of the game's openings (doorArch), k outside it: from its left foot over the top to the right one."""
    sp=H-hw*1.08; B=lambda t,a,b,c,d:(1-t)**3*a+3*(1-t)**2*t*b+3*(1-t)*t*t*c+t**3*d; L=[Vector((B(i/n,-hw,-hw,-hw*.4,0),0,B(i/n,sp,sp+hw*.58,H-hw*.12,H))) for i in range(n+1)]; P=[Vector((-hw,0,low)),*L,*[Vector((-p.x,0,p.z)) for p in L[-2::-1]],Vector((hw,0,low))]; Q=[]
    for i,p in enumerate(P):
        d=(P[min(i+1,len(P)-1)]-P[max(i-1,0)]).normalized(); q=Vector((-d.z,0,d.x)); q=Vector((0,0,1)) if i==n+1 else q; Q.append(p+q*k*(1.35 if i==n+1 else 1))
    return Q
def surround(hw,H,k,course,y0=-.10,y1=.12):
    """Dressed stones round an opening: quoins, now long, now short, and the wedges of its arch."""
    sp=H-hw*1.08; n=max(2,round(sp/course)); a,b=lancet(hw,H,24),lancet(hw,H,24,k); m=len(a)
    for s in (-1,1):
        for i in range(n): z=sp*i/n; w=k*(1.35 if i%2 else .95); X=sorted((s*hw,s*(hw+w))); box('qn',(sum(X)/2,(y0+y1)/2,z+sp/n/2),(X[1]-X[0],y1-y0,sp/n-.010),gs(i*2+(s>0)),None,(3,2,3),.010,.018,seed=i*3+s)
    c=[1,5,9,13,17,21,24]; q=[(i,j) for i,j in zip(c,c[1:])]; q+= [(m-1-j,m-1-i) for i,j in q]
    for i,(u,w) in enumerate(q): wedge([a[u],a[(u+w)//2],a[w],b[w],b[(u+w)//2],b[u]],y0-.004*(i%2),y1,gs(i*2),i)
    prism('key',[(-.055*hw*3,H-.02),(.055*hw*3,H-.02),(.085*hw*3,H+k*1.75),(-.085*hw*3,H+k*1.75)],y0-.05,y1,gs(3),None,.006,.018)
def sill(hw,k,z=0.,sn=.05):
    box('sill',(0,-.05,z-.055),((hw+k)*2.28,.32,.11),gs(1),None,(8,2,1),.010,.022); drift(-(hw+k)*1.08,(hw+k)*1.08,-.21,.06,z+.004,sn,None,3,.55)
def slit(v,hw=.315,H=.84):
    surround(hw,H,.11,.22); sill(hw,.11); m=iron('bars',rust=.25)
    for x in (-.17,0,.17): tube('b',[(x,.02,-.03),(x,.02,H*(.985 if not x else .84))],.017,m)
    tube('b',[(-hw,.03,.34),(hw,.03,.34)],.015,m); return (-.56,.56,-.13,1.06)
def window(v,hw=.5,H=2.38):
    """A tall lancet: stone round it, a mullion and two iron stays, lead between the panes; the panes themselves are left open."""
    surround(hw,H,.135,.30,-.13); sill(hw,.135,0,.075); ld=plain('lead','#15181e','#39404c',.5,12,.03,'#06070a'); a=lancet(hw,H,24); inside=lambda x,z:0<z<H and abs(x)<hw and (z<H-hw*1.08 or any(min(p.z,q.z)<=z<=max(p.z,q.z) and abs(x)<abs(p.x) for p,q in zip(a[1:25],a[2:26])))
    s=.155
    for d in (-1,1):
        for i in range(-20,40):
            P=[]; x0=-hw+i*s
            for t in range(0,150):
                z=t*H/149; x=x0+d*z*.62
                if inside(x,z): P.append((x,.05+.006*d,z))
                elif P: break
            if len(P)>2: tube('ld',P,.0062,ld,None,False,5310)
    box('mul',(0,.03,H*.49),(.062,.09,H*.985),gs(0),None,(1,1,14),.005,.014)
    for z in (H*.28,H*.60): tube('stay',[(-hw,.0,z),(hw,.0,z)],.015,iron('bars',rust=.25))
    tube('rim',[p+Vector((0,.05,0)) for p in lancet(hw-.012,H-.02,24)],.016,ld); drift(-hw,-.06,-.02,.08,.0,.13,None,8,.5); drift(.06,hw,-.02,.08,.0,.10,None,5,.6); return (-.72,.72,-.14,2.68)
def curtain(v):
    """One hanging curtain, moth-eaten: outer edge at x 0, the inner one at the right; it hangs down from z 0."""
    L=(2.55,2.05)[v]; W=.62; m=plain('cl','#4a4a4c','#7d7d80',.95,10,.10,'#111113'); rnd=random.Random(v+3)
    hem=lambda u:L*(1-.10*u)-.16*abs(N(u*9,v))-.10*max(0,N(u*31,v+2)); hole=[(rnd.random(),rnd.uniform(.35,.95),rnd.uniform(.02,.05)) for _ in range(6)]
    def f(u,q): nar=1-.30*math.sin(math.pi*min(1,q*.62))-.05*q; g=u*W*nar; return Vector((g+.012*N(u*8,q*6,v),-.10-.055*math.sin(u*TAU*4.5+.8*N(q*2,u,v))*(.55+.45*q)-.02*N(u*3,q*4),-q*hem(u)))
    grid('cl',f,110,90,m,keep=lambda u,q:not any(((u-a)*W)**2+((q-b)*L)**2<r*r*(1+.8*N(u*40,q*40)) for a,b,r in hole))
    grid('hem',lambda u,q:f(u,.0+.045*q)+Vector((0,-.006,0)),110,4,plain('band','#77777a','#a8a8ab',.9,10,.05,'#1a1a1c')); return (-.04,W+.06,-L-.03,.06)
def rod(v):
    m=brass(); tube('rod',[(-.86,-.10,0),(.86,-.10,0)],.020,m); [(dome('fin',(s*.90,-.10,0),.045,m,None,'Y',1.),dome('fin2',(s*.955,-.10,0),.022,m,None,'Y',1.)) for s in (-1,1)]
    [ring('rg',(s*x,-.10,-.012),.032,.007,m,None,(0,0,.9)) for s in (-1,1) for x in (.30,.40,.50,.60,.70,.80)]; return (-1.,1.,-.07,.07)
def stairs(v,n=13,W=4.24,R=2.17):
    """The grand stair, climbing away to the left; its foot at x 0, the landing runs on out of the picture."""
    sw,sh=W/n,R/n; D=.62; dk=walnut; X=-W-1.9; box('newelb',(.05,-D-.02,.52),(.20,.20,1.04),dk('Z'),None,(2,2,5),.004,.016); box('nc',(.05,-D-.02,1.07),(.27,.27,.06),oak(),None,(2,2,1),.003,.014); dome('ball',(.05,-D-.02,1.20),.115,oak('Z'),None,'Y',1.); box('np',(.05,-D-.125,.55),(.11,.02,.62),oak('Z'),None,(1,1,3),.003,.016)
    prism('side',[(0,0),(0,sh)]+[p for i in range(n) for p in ((-i*sw,(i+1)*sh),(-(i+1)*sw,(i+1)*sh))]+[(X,R),(X,0)],-D+.04,.0,wood('stpan','Z',dark='#1c110a',mid='#43291a',light='#6b472d'),None,.003,.006)
    prism('string',[(.03,.0),(.03,sh*1.1),(-W,R+.02),(X,R+.02),(X,R-.22),(-W+.10,R-.22),(-.02+.40,.0-.02)],-D-.03,-D+.05,oak(),None,.004,.012); box('skirt',(X/2,-D-.01,.07),(-X,.07,.15),dk(),None,(20,1,1),.004,.012)
    for i in range(n): # the fields under the string follow its slope
        a,b=-(i+.62)*sw*1.0-.35,-(i+1.40)*sw-.35; top=lambda x:min(R-.30,-x*R/W-.30); 
        if i%2 or top(a)<.34: continue
        a,b=a+.02,a-sw*1.62; prism('fl',[(a,.20),(a,top(a)),(b,top(b)),(b,.20)],-D-.005,-D+.06,dk('Z'),None,.003,.012); prism('fl2',[(a-.07,.27),(a-.07,top(a)-.05),(b+.07,top(b)-.09),(b+.07,.27)],-D-.03,-D+.02,oak('Z'),None,.003,.022)
    for i in range(n):
        x,z=-(i+.5)*sw,(i+1)*sh; box('tread',(x-.01,-D/2-.03,z+.012),(sw+.06,D+.12,.045),oak(),None,(3,2,1),.003,.012,seed=i); y=-D-.02
        if i%4!=1: drift(x-sw*.42,x+sw*.42,-D-.05,-.05,z+.036,.035,None,i,.8)
        for k,dx in enumerate((-.08,.08)):
            if (i,k) in ((4,0),(4,1),(9,1)): continue
            e=lathe('bal',fine([(.022,0),(.022,.10),(.014,.13),(.030,.24),(.034,.32),(.018,.50),(.013,.56),(.020,.60),(.020,.86)],3),dk('Z'),None,14,loc=(x+dx,y,z+.03+(-.0-dx*R/W)*0)); e.scale=(1,1,1+(-dx*R/W)/.86)
    P=[(.05,-D-.02,1.0),(-.16,-D-.02,sh+.90)]+[(-(i+.5)*sw,-D-.02,(i+1)*sh+.90) for i in range(1,n)]+[(-W-.05,-D-.02,R+.93),(X,-D-.02,R+.93)]
    for a,b in zip(P,P[1:]):
        a,b=Vector(a),Vector(b); d=b-a; e=E('rl',None,(a+b)/2,(0,-math.atan2(d.z,d.x),0)); box('rail',(0,0,0),(d.length+.03,.10,.060),oak(),e,(2,1,1),.002,.018); box('rail2',(0,0,.034),(d.length+.02,.062,.03),dk(),e,(2,1,1),.002,.012)
    for x in (-W-.42,-W-1.12): prism('fl',[(x,.20),(x,R-.30),(x-.56,R-.30),(x-.56,.20)],-D-.005,-D+.06,dk('Z'),None,.003,.012); prism('fl2',[(x-.07,.27),(x-.07,R-.37),(x-.49,R-.37),(x-.49,.27)],-D-.03,-D+.02,oak('Z'),None,.003,.022)
    for i in range(7): lathe('bal',fine([(.022,0),(.022,.10),(.014,.13),(.030,.24),(.034,.32),(.018,.50),(.013,.56),(.020,.60),(.020,.92)],3),dk('Z'),None,14,loc=(-W-.16-i*.17,-D-.02,R+.02))
    box('nw2',(-W-.02,-D-.02,R+.45),(.13,.13,1.04),dk('Z'),None,(1,1,4),.003,.012); dome('ball2',(-W-.02,-D-.02,R+1.04),.075,oak('Z'),None,'Y',1.); return ((-W-1.6,.40,0,R+1.22))
def sconce(v):
    """A wrought iron leaf bolted to the wall, a scrolled arm, a pan with a stump of candle; the flame burns at (0,.14)."""
    m=plain('sci','#2c323c','#5d6878',.5,14,.05,'#0a0c10'); prism('leaf',[(0,.27),(.07,.17),(.125,.05),(.115,-.08),(.10,-.20),(.06,-.32),(.02,-.44),(0,-.50),(-.02,-.44),(-.06,-.32),(-.10,-.20),(-.115,-.08),(-.125,.05),(-.07,.17)],-.03,.02,m,None,.004,.014)
    tube('vein',[(0,-.040,.20),(0,-.045,-.05),(0,-.040,-.40)],.009,m); [dome('bolt',(0,-.04,z),.022,steel(),None,'Y',.5) for z in (.12,-.34)]
    sp=lambda c,r0,r1,a0,a1:[(c[0]+math.cos(a0+(a1-a0)*i/22)*(r0+(r1-r0)*i/22),-.13,c[1]+math.sin(a0+(a1-a0)*i/22)*(r0+(r1-r0)*i/22)) for i in range(23)]
    tube('arm',[(0,-.03,-.26),(0,-.13,-.24)]+sp((-.075,-.165),.10,.028,-1.0,-6.6),.016,m); tube('arm2',[(0,-.12,-.235)]+sp((.075,-.155),.09,.026,-2.2,3.4),.014,m); tube('stem',[(0,-.12,-.24),(0,-.20,-.16),(0,-.20,-.05)],.017,m)
    lathe('pan',fine([(.002,-.075),(.06,-.070),(.115,-.045),(.150,-.010),(.142,-.006),(.10,-.030),(.002,-.036)],3),m,None,32,loc=(0,-.20,0)); candle((0,-.20,-.04),.050,.165); [tube('drip',[(x,-.20-.048,.09),(x*1.05,-.20-.052,-.02+q)],.012,wax()) for x,q in ((-.018,.0),(.020,.04))]
    return (-.22,.22,-.54,.32)
def stag(v):
    """A stag's skull with a full head of antlers on an oak shield; half its brow is .2 wide."""
    prism('sh',[(-.34,.30),(0,.40),(.34,.30),(.33,.0),(.24,-.26),(0,-.50),(-.24,-.26),(-.33,.0)],-.04,.03,oak('Z'),None,.004,.024); prism('sh2',[(-.27,.24),(0,.32),(.27,.24),(.26,.0),(.19,-.21),(0,-.40),(-.19,-.21),(-.26,.0)],-.055,-.02,walnut('Z'),None,.003,.012)
    b=plain('bone','#9a8a68','#d6c9a4',.8,14,.04,'#2a1e10'); a=plain('antl','#4a3822','#b09468',.7,11,.05,'#1a1008'); k=plain('hole','#020203','#050507',1)
    o=blob([('s',(0,-.14,.17),(.15,.12,.12)),('s',(0,-.16,.06),(.17,.12,.11)),('c',(0,-.18,.06),(0,-.20,-.30),.125,.062),('s',(0,-.20,-.31),(.066,.06,.045)),('s',(-.14,-.13,.07),(.06,.06,.06)),('s',(.14,-.13,.07),(.06,.06,.06))],b,None,.012,4)
    for s in (-1,1): dome('eye',(s*.105,-.262,.075),.047,k,None,'Y',.45); e=dome('nos',(s*.024,-.262,-.215),.020,k,None,'Y',.4); e.scale=(1,1,3.4)
    def limb(P,r0,r1):
        Q=fine([(p[0],p[1]) for p in P],6); cu=bpy.data.curves.new('ant','CURVE'); cu.dimensions='3D'; cu.bevel_depth=1; cu.bevel_resolution=3; sp=cu.splines.new('POLY'); sp.points.add(len(Q)-1); y=P[0][2]; y1=P[-1][2]
        for i,(p,q) in enumerate(zip(sp.points,Q)): t=i/(len(Q)-1); p.co=(q[0],y+(y1-y)*t,q[1],1); p.radius=r0+(r1-r0)*t
        link(cu,'ant',a,None,5290)
    for s in (-1,1):
        S=lambda L:[(s*x,z,y) for x,z,y in L]
        limb(S([(.10,.24,-.14),(.26,.30,-.18),(.50,.36,-.22),(.66,.56,-.24),(.66,.80,-.22),(.54,1.06,-.18)]),.040,.012)
        for P in ([(.14,.26,-.16),(.22,.34,-.28),(.24,.46,-.34),(.21,.56,-.34)],[(.46,.35,-.22),(.60,.36,-.28),(.72,.44,-.30),(.76,.60,-.28)],[(.66,.56,-.24),(.76,.62,-.24),(.82,.74,-.22),(.80,.90,-.20)],[(.66,.78,-.22),(.52,.82,-.24),(.42,.92,-.22),(.40,1.06,-.20)]): limb(S(P),.026,.007)
    return (-.90,.90,-.54,1.14)
def rug(v,W=8.,H=1.2):
    """A threadbare runner from above: grey wool that takes the room's colour, and the pattern woven into it as a layer of its own."""
    A=TAU/W; nz=lambda x,z,f,g,k:N(math.cos(x*A)*f,math.sin(x*A)*f,z*g+k); wool=plain('wool','#6d6d70','#a2a2a5',.95,16,.05,'#2a2a2c'); gd=plain('gilt','#6e5426','#b8965a',.95,20,.04,'#2a1c0c')
    Y=lambda x,z:-.030-.040*nz(x,z,3.,.8,1)-.012*nz(x,z,14,2.2,5); hem=lambda x,s:.022*nz(x,s,9,1,7)
    grid('wool',lambda u,q:(lambda x:(lambda z:Vector((x,Y(x,z)+(.03 if q in (0,1) else 0),z)))(.03+(H-.06)*q+hem(x,round(q))))(u*(W+1)),300,36,wool); g=E('gold'); worn=lambda x,z:nz(x,z,7,3,13)+.5*nz(x,z,26,9,2)>.20
    def band(z0,z1,k): grid('bd',lambda u,q:(lambda x,z:Vector((x,Y(x,z)-.006,z)))(u*(W+1),z0+(z1-z0)*q),420,3,gd,g,keep=lambda u,q:not worn(u*(W+1),z0+(z1-z0)*q))
    for z0,z1 in ((.10,.135),(.165,.180),(H-.135,H-.10),(H-.180,H-.165)): band(z0,z1,0)
    def shape(cx,F,n=40,m=6): grid('lz',lambda u,q:(lambda p:Vector((cx+p[0],Y(cx+p[0],H/2+p[1])-.006,H/2+p[1])))(F(u*TAU,q)),n,m,gd,g,keep=lambda u,q:(lambda p:not worn((cx+p[0])%W,H/2+p[1]))(F(u*TAU,q)))
    loz=lambda a,b,w:lambda t,q:(lambda k:(k*a*math.cos(t)/(abs(math.cos(t))+abs(math.sin(t))),k*b*math.sin(t)/(abs(math.cos(t))+abs(math.sin(t)))))(1-w*q)
    for i in range(-1,19):
        x=i*.5+.25; shape(x,loz(.235,.30,.13)); shape(x,loz(.10,.13,1.)); [shape(x+.25,lambda t,q,s=s:(.026*(1-q)*math.cos(t),s*.235+.026*(1-q)*math.sin(t)),16,3) for s in (-1,1)]
    return (0,W+1,0,H),{'gold':[g]}
# ---- the mine ----
def cells(X,Z,W,H,nx,nz,sd,ang=0.,wrapz=False):
    """Every point's nearest seed on a jittered lattice that repeats every W (and H): its number, the way from it, how near the next one is."""
    r=np.random.RandomState(sd); J=r.rand(nz+4,nx,2)*.86+.07; cw,ch=W/nx,H/nz; ca,sa=math.cos(ang),math.sin(ang); gi=np.floor(X/cw).astype(int); gj=np.floor(Z/ch).astype(int); best=np.full(X.shape,9e9); two=best.copy(); idn=np.zeros(X.shape,int); DX=np.zeros(X.shape); DZ=np.zeros(X.shape)
    for a in range(-2,3):
        for b in range(-2,3):
            i,j=gi+a,gj+b; jj=j%nz if wrapz else np.clip(j+2,0,nz+3); p=J[jj,i%nx]; dx=X-(i+p[...,0])*cw; dz=Z-(j+p[...,1])*ch; d=np.hypot(dx*ca+dz*sa,(dz*ca-dx*sa)*1.55); w=d<best
            two=np.where(w,best,np.minimum(two,d)); idn=np.where(w,jj*nx+i%nx,idn); DX=np.where(w,dx,DX); DZ=np.where(w,dz,DZ); best=np.where(w,d,best)
    return idn,DX,DZ,two-best
def field(name,W0,H0,Y,mat,idx=None,smooth=False):
    """A height field: Y[i,j] towards us over W0 by H0."""
    n,m=Y.shape[0]-1,Y.shape[1]-1; o=grid(name,lambda u,v:Vector((u*W0,-Y[round(u*n),round(v*m)],v*H0)),n,m,mat,None,idx)
    if not smooth: [setattr(f,'use_smooth',False) for f in o.data.polygons]
    return o
def facets(X,Z,W,H,nx,nz,sd,amp):
    """Broken planes without a gap: heights on a jittered lattice that repeats every W, joined by triangles."""
    from scipy.interpolate import LinearNDInterpolator as L
    r=np.random.RandomState(sd); J=r.rand(nz+5,nx,3); P=[]; V=[]
    for i in range(-3,nx+nx//5+6):
        for j in range(nz+5): p=J[j,i%nx]; P.append(((i+.5+(p[0]-.5)*.9)*W/nx,(j-1.5+(p[1]-.5)*.9)*H/nz)); V.append((p[2]-.5)*2*amp)
    return np.nan_to_num(L(np.array(P),np.array(V))(X+.22*Z*0,Z))
def rockface(v,W=10.,H=5.):
    """Hewn rock: great broken planes, smaller ones on them, here and there a ledge, rows of pick marks."""
    n,m=int((W+1)*54),int(H*54); X,Z=np.meshgrid(np.linspace(0,W+1,n+1),np.linspace(0,H,m+1),indexing='ij'); r=np.random.RandomState(3)
    Y=facets(X,Z,W,H,11,7,4,.30)+facets(X,Z,W,H,31,17,9,.060)+facets(X,Z,W,H,90,46,5,.010); i,dx,dz,b=cells(X,Z,W,H,8,5,4,.35); Y+=.13*r.rand(400)[i]
    for c in range(40): # a row of strokes of the pick
        x,z=r.rand()*W,r.rand()*H
        for s in range(r.randint(3,7)):
            px=x+s*.085
            for o in (0,W): d=np.abs((X-px-o)+(Z-z-s*.012)*.55); Y-=.022*np.exp(-(d/.014)**2)*(np.abs(Z-z)<.10)
    field('rock',W+1,H,Y,plain('rk','#5a5f66','#7d8289',.9,2.2,.16,'#121418'),5302,True); return (0,W+1,0,H)
def slabs(v,W=8.,H=6.):
    """The mine's trodden floor from above: broken flat rock and grit between."""
    n,m=int(W*52),int(H*52); X,Z=np.meshgrid(np.linspace(0,W,n+1),np.linspace(0,H,m+1),indexing='ij'); r=np.random.RandomState(8); i,dx,dz,b=cells(X,Z,W,H,8,8,6,.0,True); q=r.rand(400,3); Y=.05*(1-np.exp(-b/.035))+.035*q[i,0]+.05*((q[i,1]-.5)*dx+(q[i,2]-.5)*dz)
    i,dx,dz,b=cells(X,Z,W,H,30,24,2,.4,True); q=r.rand(2000,3); Y+=.012*q[i,0]+.05*((q[i,1]-.5)*dx+(q[i,2]-.5)*dz); field('fl',W,H,Y,plain('rk','#5a5f66','#7d8289',.9,2.2,.06,'#121418'),5302,True)
    rnd=random.Random(2)
    for k in range(70): x,z=rnd.uniform(.1,W-.1),rnd.uniform(.1,H-.1); s=rnd.uniform(.02,.055); o=box('peb',(x,-.06,z),(s*1.4,s,s),gs(k),None,(2,2,2),.008,.012,(rnd.random()*3,rnd.random()*3,rnd.random()*3))
    return (0,W,0,H)
def roof(v,W=10.4,H=1.):
    """The mine's roof: a hewn cap beam, the ends of the bars that carry it, rough lagging over it in the dark."""
    X=W/2+.5; L=W+1.4; tm=lambda a,q=0:wood('tm%s%d'%(a,q),a,dark=('#2a1d13','#1d140d')[q],mid=('#5b4029','#432f1f')[q],light=('#8a6442','#6a4b31')[q],worn='#b98d5e')
    box('cap',(X,-.06,.26),(L,.26,.34),tm('X'),None,(60,2,3),.016,.030); 
    for i in range(-1,6):
        q=i%4; x=i*W/4+.42; box('end',(x,-.24,.25),(.36,.30,.46),tm('Y',q%2),None,(3,2,3),.012,.034,(0,(q-1.5)*.03,0),seed=q); [ring('yr',(x+(q-1.5)*.01,-.395,.25),r,.004,plain('yr','#120b06','#1d130b',1),None,sx=1,sz=1.15) for r in (.045,.090,.135)]
        for s in (-.14,.14): dome('nl',(x+s,-.40,.25+.17*(1 if s>0 else -1)),.018,iron(),None,'Y',.5)
    e=E('c',None,(X,-.04,.42),(-.62,0,0)); [box('lag',(-L/2+(i+.5)*.31,.02+.05*(i%3==0),.62),(.285,.05,1.4),tm('Z',i%2),e,(2,1,5),.012,.012,(0,0,.02*((i%5)-2)),seed=i%34) for i in range(int(L/.31))]
    return (0,W+1,0,H)
def track(v,W=9.92,D=1.12):
    """A cart track across the floor, seen as it lies: sleepers and two worn rails (tilted towards a far, level eye)."""
    e=E('lie',None,(0,0,0),(-math.pi/2+math.asin(.5),0,0)); e.rotation_euler=(math.asin(.5),0,0); rnd=random.Random(6); n=16; tm=lambda q:wood('sl%d'%q,'Y',dark=('#241810','#1a120c')[q],mid=('#4f3724','#3d2b1d')[q],light=('#7c5a3c','#60452f')[q],worn='#a98058')
    for i in range(-1,19):
        q=i%n; k=random.Random(q); x=i*W/n
        if q==11: continue
        box('sl',(x+k.uniform(-.03,.03),D/2+k.uniform(-.03,.03),.03),(.235,D*1.10,.10),tm(q%2),e,(2,6,1),.012,.020,(0,0,k.uniform(-.05,.05)),seed=q)
        for y in (.13,D-.13):
            for s in (-.055,.055): dome('sp',(x,y+s,.105),.022,iron(),e,'Z',.6)
    for y in (.13,D-.13): box('rail',(W/2+.5,y,.125),(W+1.6,.070,.10),iron('railm','#5a504b','#b0a8a2',.8),e,(70,1,1),.004,.016); box('shine',(W/2+.5,y-.002,.180),(W+1.6,.058,.012),plain('worn','#a4acb6','#e2e8ee',.5,9,.02,'#5b6067'),e,(70,1,1),.002,.004)
    return (0,W+1,-.05,D*.5+.17)
def flat():
    """Even light over a whole strip: it comes slanting from the upper left, a little cold light from the right."""
    for d,en,c in (((.62,.62,-.50),3.6,(1,.97,.92)),((-.75,.55,-.25),.55,(.62,.76,1)),((0,1,-.1),.45,(.85,.9,1))): l=bpy.data.lights.new('sun','SUN'); l.energy=en; l.color=c; l.angle=.10; o=bpy.data.objects.new('sun',l); bpy.context.collection.objects.link(o); o.rotation_mode='QUATERNION'; o.rotation_quaternion=Vector(d).to_track_quat('-Z','Y')
for f in (sconce,stag): f.lamp=light; f.far=14
stairs.far=16
PIECES={'ashlar':(ashlar,0),'vault':(vault,0),'pier':(pier,0),'slit':(slit,0),'tiles':(tiles,0),'boards':(boards,0),'plaster':(plaster,0),'brick':(brick,0),'brick2':(brick,1),'brick3':(brick,2),'panel':(panel,0),'beam':(beam,0),
 'window':(window,0),'curtain':(curtain,0),'curtain2':(curtain,1),'rug':(rug,0),'rod':(rod,0),'stairs':(stairs,0),'sconce':(sconce,0),'stag':(stag,0),'rockface':(rockface,0),'slabs':(slabs,0),'roof':(roof,0),'track':(track,0)}
if __name__=='__main__': run(PIECES,flat,400,1.9)
