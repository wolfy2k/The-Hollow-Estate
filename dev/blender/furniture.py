"""The estate's furniture, one still picture each. 1 unit = 100 px of the stage at k = 1; the floor is z 0, the wall stands at y > 0.
   python furniture.py <out> [name ...]"""
import sys,os,math,random; PX=float(os.environ.get('PX','300')); sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
TAU=2*math.pi; GOLD=5000                                       # object numbers from GOLD on: small treasure (thin ink, rich colour)
def N(x,y=0,z=0): return noise.noise(Vector((x,y,z)))
def E(n='e',p=None,loc=(0,0,0),rot=(0,0,0)):
    o=bpy.data.objects.new(n,None); bpy.context.collection.objects.link(o); o.parent=p; o.location=loc; o.rotation_euler=rot; return o
# ---- materials of the house ----
oak=lambda a='X':wood('oak'+a,a,dark='#291a10',mid='#614228',light='#926a42')
walnut=lambda a='X':wood('wal'+a,a,dark='#1c100a',mid='#432819',light='#71482c',worn='#b98452')
pine=lambda a='X':wood('pine'+a,a,dark='#3a2614',mid='#7a5633',light='#ab8252')
fe=lambda:iron('iron'); steel=lambda:metal('steel','#3a3f48','#7c8490','#c9ced6',.32)
brass=lambda:metal('brass','#5a3a10','#a97c2e','#f0cf7a',.28,.3); gold=lambda:metal('gold','#7a4a0c','#d79a2b','#ffe79a',.24)
silver=lambda:metal('silver','#5b6470','#aab4c0','#f2f6fb',.24); pewter=lambda:metal('pewter','#4a5058','#878f98','#c6ccd2',.38)
snow=lambda:plain('snow','#a9bdd6','#d3e0ee',.9,5,.05,'#6d8ab2'); wax=lambda:plain('wax','#b5a27c','#e2d3ad',.6,9,.06,'#5a4526')
def rock(q=0): return plain('rock%d'%(q%3),*[('#393d47','#575c68'),('#32363f','#4d525d'),('#40444f','#60656f')][q%3],rough=.85,scale=7,aod=.10,shade='#0b0d13')
def cloth(n,a,b,sh='#0c0608'): return plain('c'+n,a,b,.9,8,.10,sh)
# ---- shapes ----
def lathe(name,prof,mat,parent=None,seg=28,idx=None,wob=None,loc=(0,0,0),rot=(0,0,0),smooth=True):
    bm=bmesh.new(); R=[]
    for q,(r,z) in enumerate(prof):
        R.append([bm.verts.new(((r+(wob(TAU*k/seg,q/(len(prof)-1)) if wob else 0))*math.cos(TAU*k/seg),(r+(wob(TAU*k/seg,q/(len(prof)-1)) if wob else 0))*math.sin(TAU*k/seg),z)) for k in range(seg)])
    for a,b in zip(R,R[1:]):
        for k in range(seg): bm.faces.new([a[k],a[(k+1)%seg],b[(k+1)%seg],b[k]])
    if prof[-1][0]>.0005: bm.faces.new(R[-1])
    if prof[0][0]>.0005: bm.faces.new(R[0][::-1])
    o=finish(bm,name,mat,parent,jit=0,bev=0,smooth=smooth,idx=idx); o.location=loc; o.rotation_euler=rot; return o
def grid(name,f,nu,nv,mat,parent=None,idx=None,keep=None):
    bm=bmesh.new(); V=[[bm.verts.new(f(i/nu,j/nv)) for j in range(nv+1)] for i in range(nu+1)]
    for i in range(nu):
        for j in range(nv):
            if keep is None or keep((i+.5)/nu,(j+.5)/nv): bm.faces.new([V[i][j],V[i+1][j],V[i+1][j+1],V[i][j+1]])
    bmesh.ops.delete(bm,geom=[v for v in bm.verts if not v.link_faces],context='VERTS'); return finish(bm,name,mat,parent,jit=0,bev=0,smooth=True,idx=idx)
def cap(b,th,sd,parent=None):
    """Snow on top of one stone, leaning with it."""
    e=E('cap',parent,b[:3],b[6:9]); x,y=b[3]*.47,b[4]*.46; drift(-x,x,-y,y,b[5]/2+.004,th,e,sd,.45)
def drift(x0,x1,y0,y1,z,th,parent=None,sd=0,rag=.7):
    """Snow lying on something flat: thick inside, and where it thins out it dips under the surface."""
    def f(u,v):
        e=1-max(abs(2*u-1)**3,abs(2*v-1)**3); t=e+rag*N(u*(x1-x0)*7+sd,v*(y1-y0)*7,sd)+.25*N(u*(x1-x0)*20,v*(y1-y0)*20,sd+4)-.18
        return Vector((x0+(x1-x0)*u,y0+(y1-y0)*v,z+th*max(-.5,min(1,t*1.6))))
    return grid('snow',f,max(12,int((x1-x0)*50)),max(8,int((y1-y0)*50)),snow(),parent,idx=90)
def bar(a,b,r,mat,parent=None,seg=10): return tube('bar',[a,b],r,mat,parent)
def coinheap(c,rx,ry,h,n,parent=None,sd=1):
    rnd=random.Random(sd); bm=bmesh.new(); bmesh.ops.create_cone(bm,cap_ends=True,segments=18,radius1=.043,radius2=.043,depth=.013); me=bpy.data.meshes.new('coin'); bm.to_mesh(me); bm.free()
    ms=me.copy(); me.materials.append(gold()); ms.materials.append(silver())
    for i in range(n):
        a=rnd.random()*TAU; q=rnd.random()**.5; x,y=math.cos(a)*q*rx,math.sin(a)*q*ry; o=bpy.data.objects.new('coin',ms if rnd.random()<.12 else me); bpy.context.collection.objects.link(o); o.parent=parent
        o.location=(c[0]+x,c[1]+y,c[2]+.008+h*max(0,1-q*q)*rnd.uniform(.55,1.05)); o.rotation_euler=(rnd.gauss(0,.35 if h else .08),rnd.gauss(0,.35 if h else .08),0); o.pass_index=GOLD+i%60
def candle(c,r,h,parent=None):
    lathe('candle',[(r,0),(r*1.02,h*.8),(r*.9,h*.97),(r*.55,h),(.002,h*.96)],wax(),parent,18,loc=c,wob=lambda a,v:r*.10*math.sin(a*3+v*4)*v); tube('wick',[(c[0],c[1],c[2]+h*.95),(c[0]+.004,c[1],c[2]+h+.022)],.005,cloth('wick','#0c0a08','#17120d'),parent)
BOOKS=['#4a1a1c','#22323e','#4c3a1c','#27361f','#54401f','#33203a','#1c1c22','#532614','#2b3839','#3c2013','#3f1620','#2f2a22']
TINT=lambda col:'#%02x%02x%02x'%tuple(min(255,int(int(col[i:i+2],16)*1.38)+6) for i in (1,3,5))
def book(c,w,h,d,col,parent=None,rot=(0,0,0),bands=True):
    """Standing, spine to us: w thick, h tall, d deep."""
    m=plain('bk'+col,col,TINT(col),.75,9,.05); e=E('bk',parent,c,rot)
    box('book',(0,0,h/2),(w,d,h),m,e,(1,1,3),.0025,min(.012,w*.22))
    if bands and w>.045:
        for z in (.16,.78,.86): box('band',(0,-d/2-.001,h*z),(w*.96,.006,.012),brass(),e,(1,1,1),0,.002)
    return e
def flatbook(c,d,w,h,col,parent=None,rz=0):
    """Lying down, d along the spine; the spine looks at us (rz) or away from us (rz + pi)."""
    m=plain('bk'+col,col,TINT(col),.75,9,.05); e=E('fb',parent,c,(0,0,rz+math.pi/2))
    for z in (.006,h-.006): box('cov',(0,0,z),(w,d,.014),m,e,(3,2,1),.002,.004)
    box('leaves',(0,0,h/2),(w*.94,d*.93,h-.022),plain('paper','#8d7c5c','#c4b48f',.9,30,.03,'#3a2d1c'),e,(1,1,1),.001,.002); box('spine',(-w/2+.002,0,h/2),(.020,d,h),m,e,(1,2,1),.002,.007)
    for y in (-.34,-.10,.14,.34) if d>.3 else (-.25,.25): box('rib',(-w/2-.007,y*d,h/2),(.008,.014,h*.96),m if abs(y)>.2 else brass(),e,(1,1,1),0,.002)
    return e
def barrel(c,r,h,parent=None,rot=(0,0,0),tap=False,stand=True):
    e=E('barrel',parent,c,rot); bul=lambda t:r*(.80+.20*math.sin(math.pi*t)**.8 if 0<t<1 else .80); n=16; wd=oak('Z')
    for i in range(n):
        a0,a1=TAU*(i+.02)/n,TAU*(i+.98)/n
        bm=bmesh.new(); V=[[[bm.verts.new(((bul(j/10)-k*.03)*math.cos(a0+(a1-a0)*q/3),(bul(j/10)-k*.03)*math.sin(a0+(a1-a0)*q/3),h*j/10)) for k in (0,1)] for j in range(11)] for q in range(4)]
        for q in range(3):
            for j in range(10):
                for k in (0,1): bm.faces.new([V[q][j][k],V[q+1][j][k],V[q+1][j+1][k],V[q][j+1][k]])
        for j in range(10):
            for q in (0,3): bm.faces.new([V[q][j][0],V[q][j+1][0],V[q][j+1][1],V[q][j][1]])
        for q in range(3):
            for j in (0,10): bm.faces.new([V[q][j][0],V[q+1][j][0],V[q+1][j][1],V[q][j][1]])
        finish(bm,'stave',wd,e,.002,4,.004,seed=i)
    for t,w in ((.10,.055),(.30,.05),(.70,.05),(.90,.055)): lathe('hoop',[(bul(t-w/2/h)+.004,h*t-w/2),(bul(t-w/2/h)+.016,h*t-w/2),(bul(t+w/2/h)+.016,h*t+w/2),(bul(t+w/2/h)+.004,h*t+w/2)],fe(),e,40)
    for z in (h*.035,h*.965):
        for i in range(5): x=(i-2)*r*.32; l=math.sqrt(max(.01,(r*.79)**2-x*x)); box('head',(x,0,z),(r*.31,l*2,.03),oak('Y'),e,(1,4,1),.002,.005)
    if tap: tp=E('tap',e,(0,-r*.42,h)); lathe('t1',[(.022,0),(.022,.12),(.03,.12),(.03,.16),(.002,.16)],brass(),tp,14); bar((-.05,0,.10),(.05,0,.10),.011,brass(),tp)
    return e
def sack(c,r,h,parent=None,sd=0,tone=0,open_=False):
    m=cloth('sack%d'%tone,*[('#6a563b','#94805c'),('#544430','#7b6847')][tone],sh='#1c130a'); P=[(.01,0),(r*.80,.0),(r*1.02,h*.12),(r*1.06,h*.30),(r*.92,h*.52),(r*.62,h*.70),(r*.30,h*.80),(r*.20,h*.84),(r*.32,h*.92),(r*.40,h)]
    if open_: P=[(.01,0),(r*.85,.0),(r*1.05,h*.14),(r*1.08,h*.36),(r*1.0,h*.60),(r*.92,h*.78),(r*.98,h*.84),(r*.99,h*.90),(r*.90,h*.90),(r*.86,h*.74)]
    w=lambda a,v:r*(.05*math.sin(a*5+sd+v*3)+.09*N(math.cos(a)*1.6+sd,math.sin(a)*1.6,v*3)+(.07*math.sin(a*11+sd) if v>.55 and not open_ else .015*math.sin(a*13)))*(.2 if v<.05 else 1)
    o=lathe('sack',[(q[0],q[1]) for q in fine(P,4)],m,parent,48,wob=w,loc=c,rot=(0,0,sd))
    if not open_: lathe('tie',[(r*.23,h*.815),(r*.29,h*.83),(r*.29,h*.85),(r*.23,h*.865)],cloth('rope','#7d6236','#b3935a'),parent,24,loc=c)
    return o
def fine(P,n):
    """Rounds a profile off (Catmull-Rom)."""
    Q=[P[0]]+P+[P[-1]]; out=[]
    for i in range(1,len(Q)-2):
        for s in range(n): t=s/n; out.append(tuple(.5*((2*Q[i][k])+(-Q[i-1][k]+Q[i+1][k])*t+(2*Q[i-1][k]-5*Q[i][k]+4*Q[i+1][k]-Q[i+2][k])*t*t+(-Q[i-1][k]+3*Q[i][k]-3*Q[i+1][k]+Q[i+2][k])*t**3) for k in (0,1)))
    return out+[P[-1]]
def coffer(c,w,d,h,parent=None,rz=0):
    e=E('coffer',parent,c,(0,0,rz))
    for i in range(3): box('b',(0,0,h*.70*(i+.5)/3),(w,d,h*.70/3-.004),oak(),e,(5,1,1),.003,.006)
    box('lid',(0,0,h*.86),(w+.02,d+.02,h*.26),oak(),e,(5,1,2),.004,.035)
    for s in (-.32,.32): box('s',(w*s,-d/2-.006,h*.36),(.036,.014,h*.72),fe(),e,(1,1,3),.002,.004); box('s2',(w*s,0,h*.87),(.038,d+.04,h*.27),fe(),e,(1,2,1),.002,.02)
    box('lock',(0,-d/2-.012,h*.62),(.07,.02,.085),brass(),e,(1,1,1),.002,.008); return e
def block(c,s,rot,q,parent=None): return box('block',c,s,rock(q),parent,(4,4,3),.022,.030,rot)
def spindle(c,r,h,mat,parent=None,seg=16):
    P=[(r,0),(r,.06*h),(r*.6,.10*h),(r*1.05,.16*h),(r*.62,.22*h),(r*.85,.42*h),(r*1.02,.55*h),(r*.6,.74*h),(r*1.05,.80*h),(r*.65,.85*h),(r,.90*h),(r,h)]
    return lathe('leg',fine(P,3),mat,parent,seg,loc=c)
# ---- on the wall ----
def shelf(v):
    rnd=random.Random(3+v*8); W,H,D=1.54,2.96,.36; wd=walnut(); wz=walnut('Z')
    box('back',(0,.15,H*.5),(W-.06,.03,H-.1),plain('bk0','#0d0807','#1a100c',1),None); [box('side',(s*(W/2-.05),0,H*.5),(.09,D,H-.06),wz,None,(1,2,8),.004) for s in (-1,1)]
    box('plinth',(0,-.02,.07),(W+.08,D+.06,.14),wd,None,(8,1,1),.004,.014); box('apron',(0,-.01,.27),(W-.16,D-.02,.26),wd,None,(8,1,2),.004)
    for s in (-1,1): box('door',(s*(W/4-.03),-D/2-.004,.27),(W/2-.17,.03,.20),wd,None,(5,1,2),.004,.012); dome('knob',(s*.06,-D/2-.035,.28),.018,brass())
    box('c1',(0,-.02,H-.12),(W+.04,D+.05,.10),wd,None,(8,1,1),.004,.012); box('c2',(0,-.03,H-.045),(W+.14,D+.10,.07),wd,None,(8,1,1),.004,.02)
    n=5; z0=.42; rh=(H-.20-z0)/n; iw=W-.20
    for j in range(n):
        z=z0+rh*j; box('board',(0,0,z),(iw+.02,D-.03,.036),wd,None,(8,1,1),.004,.008); run=rnd.sample(BOOKS,3); x=-iw/2+.02
        while x<iw/2-.05:
            g=rnd.random()
            if g>.955: x+=rnd.uniform(.10,.20); continue
            if g>.90 and x<iw/2-.32:                       # a few lie flat, something stands on them
                q=0; zz=z+.02
                for _ in range(rnd.randint(2,4)): hh=rnd.uniform(.045,.07); flatbook((x+.13,-.02,zz),.24+rnd.uniform(-.03,.02),.20,hh,rnd.choice(BOOKS),None,rnd.uniform(-.1,.1)); zz+=hh
                if rnd.random()<.8: skull((x+.13,-.05,zz),.062)
                x+=.29; continue
            w=rnd.uniform(.040,.088); h=rh*rnd.uniform(.60,.86); d=rnd.uniform(.20,.25); lean=0
            if x+w>iw/2-.01: break
            if g<.06: lean=.16; x+=h*.14
            book((x+w/2,-.045+rnd.uniform(-.012,.012),z+.02),w,h,d,rnd.choice(run) if rnd.random()<.72 else rnd.choice(BOOKS),None,(0,-lean,0)); x+=w+.004
    drift(-.62,.55,-.16,.14,H-.012,.035,None,v*3)
    return (-.90,.90,-.10,3.10)
def skull(c,r):
    m=plain('bone','#8d7f60','#cabd98',.8,14,.04,'#2a1e10'); lathe('sk',[(.002,r*2.0),(r*.62,r*1.9),(r,r*1.35),(r*.98,r*.95),(r*.66,r*.55),(r*.56,r*.02),(.002,0)][::-1],m,None,24,loc=c)
    k=plain('hole','#020203','#050507',1)
    for s in (-1,1): dome('eye',(c[0]+s*r*.38,c[1]-r*.86,c[2]+r*1.06),r*.27,k,None,'Y',.5)
    dome('nose',(c[0],c[1]-r*.80,c[2]+r*.66),r*.13,k,None,'Y',.5)
def rack(v):
    rnd=random.Random(21+v*5); W,H,D=1.51,2.34,.42
    for s in (-1,1):
        for y in (-D/2,D/2): box('up',(s*W/2,y,H/2+.02),(.05,.05,H+.06),fe(),None,(1,1,8),.003,.008)
        dome('ball',(s*W/2,-D/2,H+.08),.036,fe(),None,'Y',1); bar((s*W/2,-D/2,.12),(s*W/2,D/2,.7),.012,fe())
    bar((-W/2,D/2,.2),(W/2,D/2,H-.3),.013,fe()); bar((W/2,D/2,.2),(-W/2,D/2,H-.3),.013,fe())
    for j in range(4):
        z=[.08,.80,1.52,2.24][j]; box('sh',(0,0,z),(W+.03,D+.02,.035),fe(),None,(10,1,1),.004,.006); box('lipb',(0,-D/2-.012,z-.012),(W+.05,.02,.075),fe(),None,(10,1,1),.003,.005)
        for x in (-.6,-.2,.2,.6): dome('riv',(x,-D/2-.024,z-.012),.012,fe(),None,'Y',.6)
    pick=[['coffer','sack','plates'],['sack','coins','coffer'],['cups','coffer',''],['coffer','','']] if not v else [['sack','coffer','sack'],['coffer','plates','coins'],['','sack','coffer'],['','coffer','']]
    for j,row in enumerate(pick):
        z=[.10,.82,1.54,2.26][j]
        for i,w in enumerate(row):
            x=(i-1)*.49+rnd.uniform(-.03,.03)
            if w=='coffer': coffer((x,-.02,z),.38,.28,rnd.uniform(.26,.34),None,rnd.uniform(-.14,.14))
            elif w=='sack': sack((x,-.02,z),.17,rnd.uniform(.40,.50),None,rnd.random()*6,rnd.randint(0,1))
            elif w=='coins': coinheap((x,-.05,z),.19,.12,.10,90,None,j+i)
            elif w=='plates':
                for q in range(3): lathe('pl',[(.002,0),(.085,.0),(.15,.018),(.153,.026),(.086,.012),(.002,.010)],[silver(),gold(),silver()][q],None,36,loc=(x-.10+q*.10,.02-q*.045,z+.15),rot=(math.pi/2-.16,0,.1*q-.1))
            elif w=='cups':
                for q in range(3): lathe('cup',fine([(.045,0),(.042,.01),(.012,.03),(.012,.10),(.03,.12),(.052,.17),(.055,.24),(.050,.24),(.04,.17),(.002,.14)],3),[gold(),silver(),gold()][q],None,24,loc=(x-.14+q*.14,-.03+.05*(q%2),z))
                candle((x+.04,.10,z),.03,.14)
    return (-.86,.86,-.10,2.72)
def grille(v):
    import door
    W,H=1.26,2.34; hw=W/2; door.hw,door.H,door.W=hw,H,W; door.SP=H-hw*1.08; R=.13; random.seed(5); SP=door.SP; arch=lambda h=hw,top=H,n=14:door.arch(h,top,n)
    for s in (-1,1):
        z=0; k=0
        while z<SP-.02:
            h=min(SP-z,random.choice((.20,.26,.31))); h=SP-z if SP-z-h<.12 else h; d=(k%2)*.03; box('q',(s*(hw+R/2+d/2),-.02,z+h/2),(R+d,.22,h-.010),rock(k+(s>0)),None,(1,1,3),.007,.012); z+=h; k+=1
        c=arch(); o=arch(hw+R,H+R*1.15); n=5
        for q in range(n):
            i0,i1=q*len(c)//n,min(len(c)-1,(q+1)*len(c)//n); seg=[c[i] for i in range(i0,i1+1)]+[o[i] for i in range(i1,i0-1,-1)]; cx=sum(p[0] for p in seg)/len(seg); cz=sum(p[1] for p in seg)/len(seg)
            seg=[((cx+(p[0]-cx)*.975)*(1 if s<0 else -1),cz+(p[1]-cz)*.985) for p in seg]; prism('v',seg if s<0 else seg[::-1],-.12,.08,rock(q+(s>0)),None,.006,.012)
    dk=plain('dk','#06070a','#0d0f14',1); full=arch()
    zat=lambda x:next(a[1]+(b[1]-a[1])*(-abs(x)-a[0])/max(1e-6,b[0]-a[0]) for a,b in zip(full,full[1:]) if a[0]<=-abs(x)<=b[0]+1e-6)-.01; poly=[(-hw,0)]+full+[(-x,z) for x,z in full[::-1][1:]]+[(hw,0)]
    prism('nb',poly,.72,.74,dk,None,0,0,idx=50); box('nf',(0,.36,-.02),(W,.74,.04),rock(1),None,(4,3,1),.006)
    for s in (-1,1): box('ns',(s*(hw+.02),.40,SP/2),(.05,.66,SP),rock(1),None,(1,3,6),.01)
    coffer((-.26,.34,0),.52,.34,.40,None,.1); coffer((-.22,.36,.40),.36,.26,.27,None,-.12); sack((.30,.40,0),.20,.52,None,2,0); coinheap((.10,.16,0),.24,.10,.06,60,None,4)
    for i in range(1,7): x=-hw+W*i/7; box('bar',(x,0,zat(x)/2),(.034,.034,zat(x)),fe(),None,(1,1,8),.003,.007,(0,0,.785))
    for z in (.10,H*.36,H*.70): box('cross',(0,-.018,z),(W-.01,.024,.060),fe(),None,(10,1,1),.003,.006); [dome('rv',(-hw+W*i/7,-.034,z),.014,fe(),None,'Y',.7) for i in range(1,7)]
    box('lock',(.20,-.05,H*.36),(.24,.05,.26),steel(),None,(2,1,2),.003,.012); k=plain('hole','#020203','#050507',1); dome('kh',(.20,-.078,H*.36+.02),.018,k,None,'Y',.3); box('ks',(.20,-.078,H*.36-.02),(.014,.008,.05),k,None,(1,1,1),0,.002)
    return (-.86,.86,-.08,2.62)
def dresser(v):
    rnd=random.Random(8); W,H=1.46,2.50; lo=1.0; D=.44; wd=oak(); wz=oak('Z')
    box('body',(0,0,lo/2),(W,D,lo-.04),wd,None,(8,1,3),.005); box('plinth',(0,-.01,.05),(W+.05,D+.05,.10),wd,None,(8,1,1),.005,.014); box('top',(0,-.03,lo),(W+.12,D+.12,.055),wd,None,(10,1,1),.005,.016)
    for s in (-1,1):
        box('dr',(s*W/4,-D/2-.008,lo-.15),(W/2-.09,.035,.16),wd,None,(5,1,1),.004,.012); dome('kn',(s*W/4,-D/2-.045,lo-.15),.022,brass()); box('do',(s*W/4,-D/2-.008,.40),(W/2-.09,.035,.54),wz,None,(3,1,4),.004,.012); box('pan',(s*W/4,-D/2-.026,.40),(W/2-.24,.02,.38),wz,None,(2,1,3),.004,.014); dome('kn',(s*.075,-D/2-.045,.44),.020,brass())
    box('bk',(0,D/2-.02,(lo+H)/2),(W-.04,.03,H-lo),walnut('Z'),None,(8,1,4),.004)
    for s in (-1,1): box('sd',(s*(W/2-.035),.08,(lo+H)/2),(.06,D-.18,H-lo),wz,None,(1,2,6),.005)
    box('cor',(0,.04,H-.03),(W+.12,D-.02,.09),wd,None,(8,1,1),.005,.022)
    cer=plain('ware','#5d6264','#8b8f8c',.4,7,.05,'#1b1d22'); blue=plain('ware2','#33435a','#576a83',.4,7,.05,'#141822'); clay=plain('clay','#6b4430','#96644a',.6,9,.05,'#20120b')
    for j,z in enumerate((lo+.49,lo+.98)):
        box('sh',(0,.08,z),(W-.10,D-.18,.035),wd,None,(8,1,1),.004,.008); box('rail',(0,-.02,z+.07),(W-.10,.016,.018),wd,None,(8,1,1),.003,.004)
    def plate(x,z,r,m): lathe('pl',[(.002,.0),(r*.55,.0),(r*.95,.022),(r,.032),(r*.96,.036),(r*.56,.014),(.002,.012)],m,None,40,loc=(x,.10,z+r*.97),rot=(math.pi/2-.20,0,0))
    for x,r,m in ((-.52,.17,cer),(-.20,.19,blue),(.17,.17,cer),(.52,.18,cer)): plate(x,lo+.03,r,m)
    for x,r,m in ((-.52,.16,cer),(-.21,.165,cer),(.12,.16,blue)): plate(x,lo+.51,r,m)
    for x,r,m in ((-.10,.145,blue),(.20,.145,cer),(.52,.15,cer)): plate(x,lo+1.0,r,m)
    jug=lambda x,y,z,k,m:(lathe('jug',fine([(.07*k,0),(.10*k,.05*k),(.105*k,.12*k),(.06*k,.20*k),(.055*k,.25*k),(.075*k,.29*k),(.062*k,.29*k),(.04*k,.22*k)],3),m,None,28,loc=(x,y,z)),ring('jh',(x+.10*k,y,z+.17*k),.055*k,.012*k,m,None,a0=-1.7,a1=1.7))
    jug(.40,.04,lo+.51,1.05,clay); jug(.60,.02,lo+.51,.75,cer); jug(-.55,.04,lo+1.0,1.0,clay); jug(-.34,.02,lo+1.0,.8,cer); jug(-.42,-.12,lo+.03,1.05,clay); lathe('bowl',fine([(.05,0),(.055,.012),(.13,.07),(.15,.11),(.14,.11),(.10,.05),(.002,.03)],3),oak('X'),None,32,loc=(.30,-.12,lo+.03)); lathe('pot',fine([(.10,0),(.12,.05),(.115,.15),(.13,.17),(.115,.17),(.10,.05)],3),fe(),None,30,loc=(-.10,.06,H-.02+.035-.0)); 
    for x in (-.46,-.16,.16,.46): bar((x,-.03,lo+.475),(x,-.05,lo+.43),.006,fe()); lathe('mug',fine([(.040,0),(.048,.02),(.045,.09),(.050,.105),(.042,.105),(.038,.02)],2),pewter() if x<0 else clay,None,20,loc=(x,-.05,lo+.325))
    candle((.05,-.14,lo+.03),.032,.13)
    return (-.84,.84,-.08,2.78)
def hearth(v):
    lit=v; W,H=1.40,1.44; o=.42; sp=.62; h=E('h')
    for s in (-1,1):
        z=0; k=0
        while z<H-.30: hh=.225; d=(k%2)*.06; box('jm',(s*(W/2-.14+d/2),0,z+hh/2),(.28-d,.40,hh-.010),rock(k+(s>0)),None,(2,2,2),.009,.016); z+=hh; k+=1
        prism('corb',[(s*.47,H-.30),(s*.70,H-.30),(s*.70,H),(s*.40,H)] if s>0 else [(s*.40,H),(s*.70,H),(s*.70,H-.30),(s*.47,H-.30)],-.30,.0,rock(2),None,.006,.02)
    n=9
    for i in range(n): # a flat arch of wedges over the fire
        a0,a1=math.pi*(.12+.76*i/n),math.pi*(.12+.76*(i+1)/n); f=lambda a,r,q:(math.cos(a)*r*1.0,sp+math.sin(a)*r*q)
        pr=[f(a0+.012,.44,.72),f(a1-.012,.44,.72),(max(-.70,min(.70,math.cos(a1-.008)*1.0)),min(H-.30,sp+math.sin(a1)*1.0)),(max(-.70,min(.70,math.cos(a0+.008)*1.0)),min(H-.30,sp+math.sin(a0)*1.0))]
        prism('wd',pr,-.215,.10,rock(i),None,.006,.014)
    box('frieze',(0,-.02,H-.16),(W+.02,.44,.27),rock(0),None,(8,2,2),.007,.016); box('mant',(0,-.10,H+.05),(W+.24,.62,.13),rock(2),None,(10,2,1),.009,.022); box('m2',(0,-.07,H-.035),(W+.12,.54,.05),rock(1),None,(10,2,1),.006,.014)
    prism('shield',[(-.11,H-.05),(.11,H-.05),(.115,H-.17),(.07,H-.26),(0,H-.30),(-.07,H-.26),(-.115,H-.17)],-.275,-.22,rock(2),None,.002,.012); box('ch1',(0,-.282,H-.15),(.028,.014,.20),rock(1),None,(1,1,1),0,.004); box('ch2',(0,-.282,H-.14),(.17,.014,.028),rock(1),None,(1,1,1),0,.004)
    soot=plain('soot','#07070a','#15151b',1); box('bk',(0,.42,.6),(1.1,.04,1.4),soot,None,(4,1,4),.01); [box('sd',(s*.47,.24,.6),(.06,.44,1.2),soot,None,(1,3,4),.01) for s in (-1,1)]; box('fl',(0,-.05,-.01),(1.5,.74,.05),rock(1),None,(6,3,1),.008,.014); box('tp',(0,.2,1.15),(1.1,.5,.05),soot)
    bark=wood('bark','X',dark='#120b07',mid='#2c1c12',light='#4a3322')
    for a,b,r in (((-.27,-.02,.10),(.24,.06,.13),.050),((.27,.02,.10),(-.20,.10,.15),.046),((-.12,-.08,.20),(.16,.16,.27),.040)): bar(a,b,r,bark)
    for x in (-.25,.25): bar((x,-.10,.02),(x,-.10,.26),.014,fe()); dome('dog',(x,-.10,.28),.028,fe(),None,'Y',1); bar((x,-.10,.07),(x,.2,.07),.012,fe())
    if lit:
        em=NT('ember'); g=em.n('ShaderNodeNewGeometry').outputs['Position']; c=em.ramp(em.noise(g,16,4,.7),[(.42,hexc('#140503')),(.56,hexc('#8d2409')),(.72,hexc('#ff9a3c'))]); b=em.n('ShaderNodeEmission',i={'Color':c,'Strength':1.5}); u=em.n('ShaderNodeOutputMaterial'); em.t.links.new(b.outputs[0],u.inputs[0])
        lathe('emb',fine([(.30,0),(.25,.035),(.14,.07),(.002,.085)],3),em.m,None,36,loc=(0,.07,.02),wob=lambda a,q:.03*math.sin(a*7)); point((0,-.02,.42),26,(1,.50,.16),.14); point((0,-.22,.20),7,(1,.45,.14),.1)
        for x,q in ((-.60,0),(-.36,1),(.52,0)): lathe('jar',fine([(.06,0),(.085,.04),(.09,.12),(.06,.18),(.065,.21),(.05,.21)],3),plain('jar%d'%q,*(('#5d4b3a','#87705a'),('#55606a','#808c96'))[q],rough=.5,scale=9,aod=.05),None,26,loc=(x,-.12,H+.115))
        lathe('pan',fine([(.10,0),(.13,.03),(.13,.07),(.12,.07),(.09,.02)],2),brass(),None,30,loc=(.18,-.10,H+.12)); candle((.02,-.16,H+.115),.030,.15)
    else: drift(-.80,.42,-.36,.18,H+.115,.05,None,2); drift(.50,.80,-.34,.1,H+.115,.03,None,5)
    return (-.92,.92,-.10,1.90)
def clock(v):
    W,H=.66,3.0; D=.34; wd=walnut('Z'); wx=walnut()
    box('base',(0,0,.34),(W-.04,D,.60),wd,None,(3,1,3),.004,.012); box('bp',(0,-D/2-.008,.35),(W-.20,.03,.40),wd,None,(2,1,2),.004,.014); box('foot',(0,-.01,.045),(W+.05,D+.06,.09),wx,None,(4,1,1),.004,.018); box('m1',(0,-.01,.68),(W+.02,D+.05,.07),wx,None,(4,1,1),.004,.02)
    tw=.46
    for s in (-1,1): box('st',(s*(tw/2-.035),-.02,1.36),(.07,D-.08,1.30),wd,None,(1,1,6),.004,.010)
    box('sb',(0,-.02,.75),(tw,D-.08,.09),wx,None,(3,1,1),.004,.010); box('stp',(0,-.02,1.98),(tw,D-.08,.10),wx,None,(3,1,1),.004,.010); box('in',(0,.10,1.36),(tw-.06,.02,1.3),plain('dk','#07060a','#120d0c',1))
    bar((.0,-.02,1.92),(.045,-.02,1.14),.008,brass()); lathe('bob',[(.002,-.012),(.075,-.012),(.085,0),(.075,.012),(.002,.012)],brass(),None,32,loc=(.048,-.03,1.09),rot=(math.pi/2,0,0)); [lathe('wt',[(.03,0),(.034,.02),(.034,.20),(.03,.22),(.002,.23)],brass(),None,18,loc=(x,.04,z)) for x,z in ((-.10,1.42),(.13,1.55))]
    box('m2',(0,-.02,2.06),(W-.02,D+.02,.07),wx,None,(4,1,1),.004,.02); box('hood',(0,-.01,2.38),(W-.08,D,.58),wd,None,(3,1,3),.004,.012)
    for s in (-1,1): lathe('col',fine([(.028,0),(.028,.03),(.020,.05),(.022,.28),(.018,.48),(.028,.50),(.028,.54)],2),wd,None,14,loc=(s*(W/2-.06),-D/2-.02,2.10))
    box('m3',(0,-.02,2.70),(W+.06,D+.06,.06),wx,None,(4,1,1),.004,.02); prism('ped',[(-.34,2.73),(.34,2.73),(.27,2.83),(.10,2.90),(0,2.99),(-.10,2.90),(-.27,2.83)],-D/2,.10,wx,None,.003,.012); dome('fin',(0,-.05,3.03),.036,brass(),None,'Y',1)
    f=plain('dial','#a99a74','#d8cba4',.6,12,.04,'#4a3a20'); lathe('dl',[(.002,0),(.205,0),(.205,.012),(.002,.012)],f,None,48,loc=(0,-D/2-.012,2.39),rot=(math.pi/2,0,0)); ring('bz',(0,-D/2-.028,2.39),.212,.017,brass()); ink=plain('hand','#08060a','#120e10',.6)
    for i in range(12): a=TAU*i/12; l=.030 if i%3 else .046; box('tick',(math.sin(a)*.165,-D/2-.028,2.39+math.cos(a)*.165),(.012,.006,l),ink,None,(1,1,1),0,0,(0,a,0))
    for a,l,w in ((-.21,.150,.013),(-.06,.105,.020)): box('hd',(math.sin(a)*l*.45,-D/2-.036,2.39+math.cos(a)*l*.45),(w,.006,l),ink,None,(1,1,1),0,.002,(0,a,0))
    dome('pin',(0,-D/2-.042,2.39),.014,brass()); dome('kn',(.17,-D/2+.0,1.36),.014,brass())
    return (-.44,.44,-.08,3.12)
def casks(v):
    r=.41
    for x,z,t,sd in ((-r*1.05,r*1.10,False,0),(r*1.05,r*1.10,True,1),(0,r*2.88,True,2)): barrel((x,.30,z),r*1.10,.72,None,(math.pi/2,sd*.7*0,0),t)
    for y in (-.22,.14): box('sk',(0,y,.045),(r*4.5,.10,.09),oak(),None,(8,1,1),.006,.012)
    for x in (-r*2.05,0,r*2.05):
        for y in (-.22,): prism('wed',[(x-.13,.09),(x+.13,.09),(x,.36)],y-.05,y+.05,oak(),None,.004,.010)
    return (-1.02,1.02,-.10,1.78)
def banner(v):
    W,H=.76,2.34; hw=W/2; f0=lambda u,w:Vector(((u-.5)*W*(1+.02*math.sin(w*5)),-.05-.050*math.sin(u*TAU*2.5+.6)*(.30+.7*w)-.02*N(u*4,w*5),H-.10-w*(H-.12)*(1+.02*N(u*5,3))))
    hem=lambda u:.80+.19*math.sin(u*math.pi)-.07*max(0,N(u*17,2,1))-.05*max(0,N(u*41,5,1))
    def key(u,w): x=(u-.5)*W; z=w*H; r=math.hypot(x,z-.62); return (.072<r<.128) or (abs(x)<.026 and .74<z<1.36) or (0<x<.135 and (1.13<z<1.185 or 1.28<z<1.335)) or (abs(x)<.055 and .775<z<.81)
    edge=lambda u,w:(.045<u<.075 or .925<u<.955) and w<hem(u)-.03
    k=lambda u,w:key(u,w) or edge(u,w); red=cloth('ban','#3a0d17','#6b1c28'); g=cloth('gild','#8a6426','#d3a650','#2a1a08')
    grid('ban',f0,150,400,red,None,keep=lambda u,w:w<hem(u) and not k(u,w)); grid('key',lambda u,w:f0(u,w)+Vector((0,-.006,0)),150,400,g,None,keep=k)
    bar((-hw-.10,-.05,H-.08),(hw+.10,-.05,H-.08),.024,brass()); [dome('fi',(s*(hw+.12),-.05,H-.08),.045,brass(),None,'Y',1) for s in (-1,1)]
    for i in range(6): ring('rg',(-hw+.06+i*(W-.12)/5,-.05,H-.085),.036,.008,brass(),None,rot=(0,0,math.pi/2))
    return (-.56,.56,.10,2.40)
def pegs(v):
    W=1.40; z=2.0; box('rail',(0,.02,z),(W,.05,.09),oak(),None,(8,1,1),.004,.012); lin=cloth('linen','#6f6a5c','#a39c88','#1e1a14'); drab=cloth('drab','#40372c','#645645','#120d08'); X=[-.56,-.26,.04,.32,.58]
    for x in X: bar((x,0,z-.01),(x,-.10,z+.02),.015,oak('Y'))
    def hang(x,w,l,m,sd): grid('cl',lambda u,q:Vector((x+(u-.5)*w*(.22+.78*min(1,q*2.6)**.7)*(1+.05*math.sin(q*7+sd)),-.09-.035*math.sin(u*TAU*2+sd)*min(1,q*3)-.03*math.sin(u*math.pi),z+.01-q*l*(1+.05*N(u*3,sd)))),40,60,m)
    hang(X[0],.30,.86,lin,1); hang(X[3],.28,.72,drab,3)
    for i in range(16): a=random.Random(i).uniform(-1,1); tube('herb',[(X[1]+a*.02,-.09,z-.10),(X[1]+a*.05,-.10+.02*math.sin(i),z-.28),(X[1]+a*.115,-.10+.03*math.cos(i*2),z-.46-.05*math.sin(i*3))],.010,cloth('herb%d'%(i%2),*(('#2f3a22','#59663c'),('#434a2a','#737748'))[i%2],sh='#0c0f08'))
    lathe('hb',[(.030,0),(.034,.01),(.034,.035),(.030,.045)],cloth('rope','#7d6236','#b3935a'),None,16,loc=(X[1],-.09,z-.13)); bar((X[1],-.09,z-.10),(X[1],-.09,z+.01),.006,cloth('rope','#7d6236','#b3935a'))
    bar((X[2],-.09,z),(X[2],-.09,z-.46),.012,steel()); lathe('lad',fine([(.002,0),(.045,.012),(.062,.045),(.056,.045),(.002,.02)],2),steel(),None,24,loc=(X[2],-.10,z-.51)); bar((X[4],-.09,z),(X[4],-.09,z-.26),.014,fe()); lathe('pan',[(.002,0),(.115,0),(.13,.03),(.12,.03),(.105,.012),(.002,.012)],fe(),None,34,loc=(X[4],-.07,z-.38),rot=(math.pi/2,0,0))
    return (-.76,.76,1.02,2.14)
# ---- on the floor ----
def coats(v):
    wd=oak('Z'); lathe('pole',fine([(.030,0),(.036,.15),(.026,.25),(.024,1.2),(.032,1.45),(.022,1.52),(.034,1.60),(.036,1.66),(.002,1.70)],3),wd,None,18)
    for a in (0,TAU/3,2*TAU/3): tube('ft',[(0,0,.16),(math.cos(a+.5)*.13,math.sin(a+.5)*.13,.12),(math.cos(a+.5)*.24,math.sin(a+.5)*.24,.02)],.020,wd)
    for a in (.2,1.7,3.3,4.8): tube('hk',[(0,0,1.44),(math.cos(a)*.13,math.sin(a)*.13-.03,1.43),(math.cos(a)*.20,math.sin(a)*.20-.03,1.52)],.014,wd)
    def coat(cx,m,l,w,ph,cape):
        def f(u,q): sh=min(1,.34+1.5*q**.55) if q<.35 else 1+.22*(q-.35); a=(u-.5)*math.pi*1.25; r=w*sh; fo=.028*math.sin(u*TAU*4.5+ph)*min(1,q*2.4)+.012*math.sin(u*TAU*9+ph)*q; return Vector((cx+math.sin(a)*(r+fo),-.05-math.cos(a)*(r*.62+fo),1.46-q*l+.02*math.sin(u*TAU*3+ph)*q))
        grid('coat',f,90,60,m)
        if cape:
            for s in (-1,1): grid('sl',lambda u,q:Vector((cx+s*(w*.80+.045*q)+math.sin(u*TAU)*(.052+.012*q)*(1+.12*math.sin(q*19)),-.10-math.cos(u*TAU)*.050-.03*q,1.33-q*.70)),20,40,m); grid('cuf',lambda u,q:Vector((cx+s*(w*.80+.042)+math.sin(u*TAU)*.072,-.13-math.cos(u*TAU)*.060,.75-q*.11)),20,4,cloth('cuff','#1a2230','#33415a','#070a10'))
        if cape: grid('cape',lambda u,q:f(u,q*.24)+Vector((0,-.018-.05*q,.012)),80,24,m); grid('col',lambda u,q:f(u,.02+q*.07)+Vector((0,-.05,.03)),50,8,cloth('fur','#4c4238','#81725e','#17110b'))
    coat(-.19,cloth('great','#232d3e','#45556e','#090c13'),1.10,.155,.4,True); coat(.20,cloth('red','#38101a','#66202c','#12040a'),.92,.165,2.,False)
    for i in range(4): dome('bt',(-.185,-.20-.012*i,1.02-.12*i),.013,brass())
    h=E('hat',None,(.17,-.06,1.545),(.15,.28,0)); m=cloth('felt','#241d19','#443830','#080605'); lathe('br',fine([(.09,.005),(.21,-.012),(.215,.0),(.10,.018)],2),m,h,40,wob=lambda a,q:.012*math.sin(a*2)); lathe('cr',fine([(.105,.0),(.10,.06),(.085,.12),(.05,.145),(.002,.13)],3),m,h,32); lathe('bd',[(.107,.008),(.110,.010),(.106,.034),(.100,.034)],cloth('band','#5b1c22','#8d3038'),h,32)
    return (-.52,.56,-.12,1.80)
def heap(v):
    rnd=random.Random(5+v*3); B=[(-.10,.05,.36,.12,.40,.26,.24,.12,-.10),(.20,.02,.30,.34,.30,.22,.20,-.2,.25),(-.36,.0,.13,.40,.32,.26,.1,.08,.2),(.02,-.10,.13,.42,.30,.26,-.06,.03,-.15),(.44,.04,.11,.34,.30,.22,.12,-.1,.5),(-.62,-.06,.09,.28,.24,.18,-.2,.1,.8),(.26,-.22,.08,.24,.20,.16,.1,.2,1.1),(.0,.16,.14,.5,.3,.28,0,0,.1)]
    if v: B=[(-q[0],q[1],q[2]*.92,*q[3:6],-q[6],q[7],q[8]+.4) for q in B]
    for i,b in enumerate(B): block((b[0],b[1],b[2]),(b[3],b[4],b[5]),(b[6],b[7],b[8]),i)
    for i in range(34): a=rnd.random()*TAU; q=.35+.65*rnd.random(); s=rnd.uniform(.018,.055); box('chip',(math.cos(a)*q*.86,-.06+math.sin(a)*q*.30,s*.45),(s*1.5,s*1.2,s),rock(i),None,(1,1,1),.006,.006,(rnd.random(),rnd.random(),rnd.random()*3))
    s=-1 if v else 1; [cap(B[i],th,i+v*4) for i,th in ((0,.055),(1,.045),(2,.045),(4,.04))]
    bar((-.55*s,-.20,.06),(.22*s,-.12,.42),.036,oak())
    return (-.98,.98,-.24,.66)
def chair(v):
    e=E('ch',None,(-.44,0,.285),(0,1.44,-1.02)); e.rotation_mode='ZYX'; wz=walnut('Z'); wx=walnut(); red=cloth('velvet','#42101a','#74222e','#160408')  # carved, thrown on its back
    for s in (-1,1): box('bp',(s*.20,.18,.50),(.055,.055,1.06),wz,e,(1,1,8),.004,.010); dome('fin',(s*.20,.18,1.06),.040,wz,e,'Y',1); spindle((s*.20,-.18,0),.032,.42,wz,e)
    for z,h in ((.98,.11),(.60,.07)): box('ra',(0,.18,z),(.36,.045,h),wx,e,(4,1,1),.004,.010)
    prism('crest',[(-.17,1.03),(.17,1.03),(.10,1.09),(0,1.15),(-.10,1.09)],.16,.20,wx,e,.002,.010); box('pad',(0,.165,.79),(.30,.07,.30),red,e,(4,2,4),.010,.030); box('seat',(0,0,.43),(.48,.46,.06),wx,e,(4,4,1),.004,.014); box('cush',(0,-.01,.49),(.42,.40,.08),red,e,(5,5,1),.012,.034)
    for a,b in (((-.20,-.18,.14),(-.20,.18,.14)),((.20,-.18,.14),(.20,.18,.14)),((-.20,0,.14),(.20,0,.14))): bar(a,b,.015,wx,e)
    for i in range(6): [dome('tk',(-.13+i*.052,.124,z),.009,brass(),e) for z in (.665,.915)]
    hay=cloth('hay','#8d7846','#c4ab6c','#2a1f0c'); [tube('hs',[(.02+.02*math.sin(i*3),.12,.80),(.03+.05*math.sin(i*5),.07-.01*i%3,.83+.04*math.cos(i*4))],.005,hay,e) for i in range(9)]
    return (-.66,.86,-.24,.80)
def table(v):
    e=E('tb',None,(0,0,0),(0,.195,0)); wd=oak(); wz=oak('Z'); z=.56
    for i in range(4): box('pl',(-.02+[0,.05,-.04,.02][i],-.27+i*.18,z),(1.66+[0,-.10,.05,-.03][i],.172,.060),wd,e,(14,1,1),.007,.012)
    box('ap',(-.04,-.27,z-.09),(1.36,.04,.11),wd,e,(8,1,1),.005,.010); box('ap2',(-.04,.27,z-.09),(1.36,.04,.11),wd,e,(8,1,1),.005,.010)
    for y in (-.26,.26): spindle((-.60,y,-.01),.066,.62,wz); box('cap',(-.60,y,.62),(.13,.13,.10),wz,None,(1,1,1),.004,.012); 
    spindle((.56,.26,-.0),.062,.33,wz); g=E('lg',None,(.60,-.30,.07),(0,math.pi/2-.10,.35)); spindle((0,0,-.25),.062,.56,wz,g)
    drift(-.78,-.12,-.30,.22,z+.026,.050,e,2,.6); lathe('pl',[(.002,.0),(.11,.0),(.17,.022),(.175,.028),(.11,.012),(.002,.010)],pewter(),e,40,loc=(.24,-.10,z+.034));
    P=fine([(.055,0),(.050,.012),(.014,.03),(.013,.10),(.035,.13),(.060,.18),(.058,.25),(.052,.25),(.04,.17),(.002,.14)],3); lathe('gob',P,pewter(),e,26,loc=(-.02,.08,z+.03)); lathe('gob2',P,silver(),None,26,loc=(1.00,-.26,.055),rot=(0,math.pi/2-.05,.4)); candle((.50,.10,z+.03),.028,.10,e)
    return (-1.02,1.26,-.26,1.02)
def books(v):
    rnd=random.Random(4+v*3); z=0
    for i in range(6): h=rnd.uniform(.055,.085); flatbook((rnd.uniform(-.06,.06),rnd.uniform(-.02,.02),z),.42-.02*i+rnd.uniform(-.04,.03),.30,h,BOOKS[(i*5+v*3)%12],None,rnd.uniform(-.22,.22)+(math.pi if i==3 else 0)); z+=h
    m=plain('paper','#8d7c5c','#c4b48f',.9,30,.03,'#3a2d1c'); s=1 if not v else -1; o=E('op',None,(.56*s,-.12,.012),(0,0,.25*s))
    for q in (-1,1): grid('pg',lambda u,w:Vector((q*u*.235,(w-.5)*.31,.012+.055*math.sin(min(1,u*1.25)*math.pi)**.7*(1-.35*u))),24,8,m,o); 
    box('cv',(0,0,.004),(.50,.33,.012),plain('bkc','#4e2023','#7a3a36',.8),o,(4,2,1),.002,.004)
    book((-.52*s,.02,.0),.075,.30,.22,BOOKS[(5+v)%9],None,(0,-.42*s,.3)); flatbook((-.62*s,-.18,0),.30,.22,.05,BOOKS[(1+v)%9],None,.9)
    return (-.92,.92,-.24,.62)
def lectern(v):
    wz=oak('Z'); wx=oak(); spindle((0,0,.07),.058,.78,wz); [tube('ft',[(0,0,.12),(math.cos(a)*.14,math.sin(a)*.14,.09),(math.cos(a)*.26,math.sin(a)*.26,.02)],.028,wz) for a in (.4,.4+TAU/3,.4+2*TAU/3)]
    e=E('dk',None,(0,-.02,.92),(.60,-.10,-.30)); box('desk',(0,0,0),(.72,.50,.045),wx,e,(6,3,1),.004,.012); box('lip',(0,-.255,.030),(.74,.035,.08),wx,e,(6,1,1),.004,.010); prism('br',[(-.10,-.02),(.10,-.02),(.05,-.18),(-.05,-.18)],-.05,.05,wx,e,.003,.008)
    m=plain('paper','#8d7c5c','#c4b48f',.9,30,.03,'#3a2d1c'); box('cv',(0,.0,.030),(.60,.41,.02),plain('bkc','#4e2023','#7a3a36',.8),e,(4,2,1),.002,.004)
    for q in (-1,1): grid('pg',lambda u,w:Vector((q*u*.285,(w-.5)*.385,.050+.050*math.sin(min(1,u*1.2)*math.pi)**.7*(1-.35*u))),24,8,m,e)
    for q in (-1,1):
        for j in range(8): box('ln',(q*.145,.13-j*.034,.092),(.17 if j<7 else .09,.006,.003),plain('ink','#2a2018','#3a2c20',1),e,(1,1,1),0,0)
    tube('rib',[(.02,-.18,.09),(.03,-.25,.09),(.05,-.30,.0),(.04,-.31,-.12)],.008,cloth('rb','#6b1720','#a02c36'),e); candle((.31,.19,.03),.028,.12,e)
    return (-.52,.52,-.18,1.34)
def sacks(v):
    sack((-.30,.06,0),.25,.56,None,1.0,1); sack((.26,.10,0),.23,.50,None,3.1,1); sack((-.04,-.16,0),.27,.40,None,5.2,0,True); coinheap((-.04,-.16,.29),.21,.21,.09,120,None,3); coinheap((.52,-.20,0),.30,.13,.0,34,None,5); coinheap((.36,-.24,0),.12,.09,.05,40,None,6)
    return (-.66,.92,-.22,.66)
def crate(v):
    W,D,H=.80,.52,.50; wd=pine()
    for i in range(4): box('f',(0,-D/2+.02,H*(i+.5)/4),(W,.04,H/4-.008),wd,None,(8,1,1),.006,.008); [box('s',(s*(W/2-.02),0,H*(i+.5)/4),(.04,D-.06,H/4-.008),pine('Y'),None,(1,5,1),.006,.008) for s in (-1,1)]
    for s in (-1,1): box('c',(s*(W/2-.07),-D/2-.012,H/2),(.12,.030,H+.01),pine('Z'),None,(1,1,4),.005,.008); [dome('n',(s*(W/2-.07),-D/2-.030,z),.012,fe()) for z in (.06,.19,.32,.44)]
    e=E('ld',None,(.03,.02,H+.03),(0,-.035,.13)); [box('l',(0,-D/2+.07+i*.13,0),(W+.03,.122,.035),wd,e,(8,1,1),.006,.008) for i in range(4)]; [box('lb',(s*.28,0,.028),(.08,D-.02,.025),pine('Y'),e,(1,4,1),.004,.006) for s in (-1,1)]
    hay=cloth('hay','#8d7846','#c4ab6c','#2a1f0c'); r=random.Random(3); [tube('hs',[(x,-D/2+.02,H-.01),(x+r.uniform(-.05,.05),-D/2-.05,H-.03+r.uniform(-.03,.03)),(x+r.uniform(-.09,.09),-D/2-.07,H-.10-r.random()*.08)],.0055,hay) for x in [r.uniform(-.30,.30) for _ in range(26)]]
    bottle=plain('glass','#152a22','#2f5444',.2,6,.04,'#050a08'); lathe('bt',fine([(.045,0),(.05,.01),(.05,.15),(.02,.21),(.018,.27),(.022,.28),(.002,.28)],3),bottle,None,20,loc=(.54,-.16,0)); return (-.58,.70,-.18,.68)
def stool(v):
    wz=oak('Z'); [bar((math.cos(a)*.19,math.sin(a)*.15,0),(math.cos(a)*.11,math.sin(a)*.09,.40),.024,wz) for a in (.5,2.6,4.4)]; bar((math.cos(.5)*.16,math.sin(.5)*.12,.16),(math.cos(2.6)*.16,math.sin(2.6)*.12,.16),.014,wz); lathe('st',[(.002,.395),(.235,.395),(.25,.41),(.25,.435),(.235,.45),(.002,.45)],oak(),None,40)
    cl=plain('clay','#6b5a46','#978268',.6,9,.05,'#20170f'); lathe('mug',fine([(.062,0),(.070,.02),(.066,.13),(.072,.145),(.060,.145),(.055,.03),(.002,.025)],2),cl,None,28,loc=(-.08,-.04,.45)); ring('mh',(-.005,-.04,.525),.040,.011,cl,None,a0=-1.5,a1=1.5); lathe('sc',[(.06,0),(.075,.012),(.07,.016),(.002,.008)],brass(),None,26,loc=(.11,-.02,.45)); candle((.11,-.02,.46),.026,.075)
    box('br',(.10,.10,.475),(.13,.09,.05),plain('bread','#6b4526','#a87843',.9,14,.04),None,(3,3,2),.010,.022,(0,0,.4)); return (-.34,.34,-.18,.72)
def bucket(v):
    n=14; e=E('b'); r0,r1,h=.155,.205,.33
    for i in range(n):
        a0,a1=TAU*(i+.03)/n,TAU*(i+.97)/n; bm=bmesh.new(); V=[[[bm.verts.new((((r0+(r1-r0)*j)-k*.022)*math.cos(a),((r0+(r1-r0)*j)-k*.022)*math.sin(a),h*j+(.006*math.sin(i*5) if j else 0))) for k in (0,1)] for j in (0,1)] for a in (a0,(a0+a1)/2,a1)]
        for q in (0,1):
            for k in (0,1): bm.faces.new([V[q][0][k],V[q+1][0][k],V[q+1][1][k],V[q][1][k]])
            for j in (0,1): bm.faces.new([V[q][j][0],V[q+1][j][0],V[q+1][j][1],V[q][j][1]])
        for q in (0,2): bm.faces.new([V[q][0][0],V[q][1][0],V[q][1][1],V[q][0][1]])
        finish(bm,'st',pine('Z'),e,.002,4,.004,seed=i)
    for z in (.07,.25): r=r0+(r1-r0)*z/h; lathe('hp',[(r+.002,z-.018),(r+.012,z-.018),(r+.017,z+.018),(r+.007,z+.018)],fe(),e,40)
    ice=plain('ice','#4f6c86','#9db8cc',.25,8,.05,'#1a2a38'); lathe('wt',[(.19,.285),(.002,.287)],ice,e,30); tube('hd',[(math.cos(a)*.205,-.0-.10*math.sin(a),.31+math.sin(a)*.17) for a in [math.pi*i/20 for i in range(21)]],.009,fe(),e); tube('gr',[(math.cos(a)*.205,-.10*math.sin(a),.31+math.sin(a)*.17) for a in [math.pi*(.42+.16*i/5) for i in range(6)]],.018,oak(),e)
    for q in (-1,1): box('er',(q*.205,0,.31),(.03,.05,.08),fe(),e,(1,1,1),.002,.008)
    lathe('mop',fine([(.022,0),(.022,.02),(.018,.9)],2),pine('Z'),None,12,loc=(.10,.05,.06),rot=(-.18,.34,0)) if v else None
    return (-.32,.32 if not v else .62,-.16,.58 if not v else .98)
def candles(v):
    m=metal('oldbrass','#3a2a10','#7d6028','#c9a457',.34,.2); lathe('st',fine([(.036,.10),(.030,.16),(.016,.20),(.018,.60),(.034,.64),(.034,.68),(.016,.72),(.016,1.16),(.036,1.20),(.030,1.26),(.014,1.30),(.014,1.44)],3),m,None,20)
    for a in (.35,.35+TAU/3,.35+2*TAU/3): tube('ft',[(0,0,.16),(math.cos(a)*.08,math.sin(a)*.08,.17),(math.cos(a)*.15,math.sin(a)*.15,.09),(math.cos(a)*.20,math.sin(a)*.20,.015),(math.cos(a)*.23,math.sin(a)*.23,.03)],.014,m)
    for s in (-1,1): tube('arm',[(0,0,1.06),(s*.07,0,1.00),(s*.16,0,1.02),(s*.23,0,1.12),(s*.25,0,1.27)],.013,m); ring('sc',(s*.09,0,1.08),.045,.009,m)
    for x,z in ((-.25,1.27),(0,1.43),(.25,1.27)): lathe('pan',fine([(.012,0),(.07,.008),(.085,.028),(.078,.030),(.03,.016),(.030,.05),(.002,.05)],2),m,None,28,loc=(x,0,z)); candle((x,0,z+.02),.033,.15); [tube('drip',[(x+math.cos(q)*.034,math.sin(q)*.034,z+.13),(x+math.cos(q)*.040,math.sin(q)*.040,z+.05-.03*(q%2))],.008,wax()) for q in (3.6,4.9)]
    return (-.40,.40,-.16,1.72)
def sheet(v):
    """Furniture under a dust sheet: the cloth is really dropped over it (Blender's cloth)."""
    sc=bpy.context.scene; m=cloth('dust','#4d535d','#757b85','#1a1f27'); T=E('t',None,(0,0,0),(0,0,.50 if not v else -.42))
    if not v: P=[box('a',(0,-.02,.21),(.56,.56,.42),m,T,(4,4,3),0,.05),box('b',(0,.24,.58),(.58,.14,1.00),m,T,(4,2,6),0,.07),box('c',(-.32,0,.32),(.13,.56,.64),m,T,(2,4,4),0,.06),box('d',(.32,0,.32),(.13,.56,.64),m,T,(2,4,4),0,.06)]
    else: P=[box('a',(0,0,.31),(.92,.52,.62),m,T,(5,3,4),0,.02),lathe('g',fine([(.02,.60),(.17,.66),(.21,.80),(.17,.95),(.02,1.01)],3),m,T,24,loc=(-.18,0,0)),box('k',(.25,.02,.72),(.26,.22,.20),m,T,(2,2,2),0,.02)]
    fl=box('fl',(0,0,-.03),(4,4,.05),m)
    for o in P+[fl]: o.modifiers.new('c','COLLISION'); o.collision.thickness_outer=.012; o.collision.cloth_friction=14
    s=1.06; o=grid('sheet',lambda u,w:Vector(((u-.5)*2*s*1.06,(w-.5)*2*s*.98,1.13+.012*N(u*5,w*5,v))),96,88,m); o.rotation_euler=(0,0,.50 if not v else -.42); c=o.modifiers.new('cl','CLOTH'); q=c.settings; q.quality=6; q.mass=.35; q.tension_stiffness=14; q.compression_stiffness=14; q.shear_stiffness=6; q.bending_stiffness=.25; q.air_damping=1.4; c.collision_settings.distance_min=.012; c.collision_settings.collision_quality=3
    for i in range(1,64): sc.frame_set(i)
    o.modifiers.new('s','SUBSURF').levels=1; o.modifiers['s'].render_levels=1; o.modifiers.new('t','SOLIDIFY').thickness=.008; [setattr(x,'hide_render',True) for x in P+[fl]]
    return (-1.05,1.05,-.42,1.42)
def barrel1(v): barrel((0,0,0),.36,.78); return (-.44,.44,-.20,.90)
PIECES=dict(shelf=(shelf,0),shelf2=(shelf,1),rack=(rack,0),rack2=(rack,1),grille=(grille,0),dresser=(dresser,0),hearth=(hearth,0),fire=(hearth,1),clock=(clock,0),casks=(casks,0),banner=(banner,0),pegs=(pegs,0),
 coats=(coats,0),heap=(heap,0),heap2=(heap,1),chair=(chair,0),table=(table,0),books=(books,0),books2=(books,1),lectern=(lectern,0),sacks=(sacks,0),crate=(crate,0),stool=(stool,0),bucket=(bucket,0),candles=(candles,0),sheet=(sheet,0),sheet2=(sheet,1),barrel=(barrel1,0))
def light():
    """The same light on everything: a lantern from the left, the cold of a window from the right, a little of the room."""
    area((-3.0,-3.6,2.7),(0,0,.9),1.0,330,(1,.78,.52)); area((2.8,-1.6,3.8),(0,0,.9),1.6,120,(.55,.70,1)); area((.4,-5,2.2),(0,0,.8),3,46,(.80,.86,1))
def run(P,lamp=light,far=8.5,eye=1.75):
    """Renders the named pieces of P. A piece returns the window (x0,x1,z0,z1) it is seen through, or (window, {layer: its objects}): a layer
    is a picture of its own (<name>.<layer>), left out of the main one, for what moves or is seen only at times."""
    import json; out=sys.argv[1]; names=sys.argv[2:] or list(P)
    for n in names:
        f,v=P[n]; sc=reset(); sc.cycles.samples=int(os.environ.get('SPP','24')); random.seed(7); w=f(v); w,L=w if isinstance(w[0],tuple) else (w,{})
        getattr(f,'lamp',lamp)(); camera(getattr(f,'far',far),eye,*w,PX); json.dump(w,open(f'{out}/{n}.json','w')); part={k:[o for o in bpy.data.objects if any(under(o,r) for r in R)] for k,R in L.items()}
        apart=[o for q in part.values() for o in q]
        if apart: unseen(apart)
        render(f'{out}/{n}.exr')
        for k,q in part.items(): # a light: what stands before it cuts into it; anything else is whole
            rest=[o for o in bpy.data.objects if o not in q and o.type!='LIGHT']
            if k=='lit': [setattr(o,'is_holdout',True) for o in rest if o not in apart]; unseen([o for o in apart if o not in q])
            else: unseen(rest)
            other=[o for o in apart if o not in q]; [setattr(o,'hide_render',True) for o in other] # the layers never shade one another
            render(f'{out}/{n}.{k}.exr'); [setattr(o,'is_holdout',False) for o in rest]; [setattr(o,'hide_render',False) for o in other]
        print('DONE',n,*L,flush=True)
if __name__=='__main__': run(PIECES)
