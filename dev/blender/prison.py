"""The prisons: cells, gates, what hangs on their walls and lies on their floors, the stocks and the gaoler's desk.
   python prison.py <out> [name ...]     units, light and helpers as in furniture.py"""
from furniture import *
import door
straw_=lambda q:plain('straw%d'%q,*(('#6a5228','#a5854a'),('#8a6d38','#c9a964'),('#4c3a1c','#7d6234'))[q],rough=.9,scale=12,aod=.05,shade='#1a1208')
bfe=lambda:iron('ironb','#3a424e','#7b8798',.30,.10)           # iron that has to show against the dark
def links(pts,r,mat,parent=None,t=.24):
    """A chain along pts: links standing and lying in turn."""
    P=[Vector(p) for p in pts]; L=[0]
    for a,b in zip(P,P[1:]): L.append(L[-1]+(b-a).length)
    n=max(2,round(L[-1]/(r*1.42)))
    for i in range(n+1):
        s=L[-1]*i/n; k=next(j for j in range(1,len(L)) if L[j]>=s-1e-6); d=(P[k]-P[k-1]).normalized(); c=P[k-1]+d*(s-L[k-1])
        o=ring('link',c,r,r*t,mat,parent,sx=.62); o.rotation_mode='QUATERNION'; o.rotation_quaternion=d.to_track_quat('Z','Y')@Matrix.Rotation((i%2)*math.pi/2,3,'Z').to_quaternion()
def straws(n,f,q=0,r=.0065,parent=None):
    """n straws; f(i) = the points of one."""
    cu=bpy.data.curves.new('straw','CURVE'); cu.dimensions='3D'; cu.bevel_depth=r; cu.bevel_resolution=1
    for i in range(n):
        P=f(i); sp=cu.splines.new('POLY'); sp.points.add(len(P)-1)
        for p,v in zip(sp.points,P): p.co=(*v,1)
    return link(cu,'straw',straw_(q),parent,HAIR+q)
def litter(c,rx,ry,h,n,sd=1):
    """A heap of straw."""
    for q in range(3):
        rnd=random.Random(sd*9+q)
        def f(i):
            a=rnd.random()*TAU; d=rnd.random()**.6; x,y=c[0]+math.cos(a)*d*rx,c[1]+math.sin(a)*d*ry; z=c[2]+h*max(0,1-d*d)*rnd.random()+.008; l=rnd.uniform(.07,.17); b=rnd.gauss(0,.55); e=rnd.gauss(0,.24)
            return [(x+l*math.cos(b)*(t-.5)*2,y+l*math.sin(b)*(t-.5)*2,max(.006,z+l*e*(t-.5)*2+.03*(.25-(t-.5)**2))) for t in (0,.35,.7,1)]
        straws(n//3,f,q)
def key(c,l,mat,parent=None,rz=0,bow=0):
    """Hanging, its bow up at c."""
    e=E('key',parent,c,(0,rz,0)); r=l*.17; I=GOLD+random.randint(0,99)
    if bow: [ring('b',(x*r*.62,0,-r*z),r*.55,l*.030,mat,e,idx=I) for x,z in ((-1,1.2),(1,1.2),(0,.3))]
    else: ring('b',(0,0,-r),r,l*.034,mat,e,idx=I)
    bar((0,0,-r*1.9),(0,0,-l),l*.030,mat,e).pass_index=I
    for z,w in ((-l*.80,.17),(-l*.94,.21)): box('w',(l*w/2,0,z),(l*w,l*.05,l*.085),mat,e,(1,1,1),0,.002,idx=I)
    box('col',(0,0,-r*2.2),(l*.10,l*.09,l*.045),mat,e,(1,1,1),0,.003,idx=I); return e
def leafpaper(c,w,h,rot,sd,seal=False,head=True):
    e=E('pap',None,c,(0,rot,0)); m=plain('pap%d'%(sd%3),*(('#8f7d58','#c3b084'),('#9c8b66','#d0bf96'),('#7c6b49','#ad9a6e'))[sd%3],rough=.9,scale=10,aod=.05,shade='#3a2a16'); I=300+sd
    f=lambda u,v:Vector(((u-.5)*w*(1-.03*N(v*3,sd)),-.012-.05*(v**3)*(.4+.6*math.sin(u*3+sd))-.03*max(0,abs(u-.5)*2-.6)*v,-v*h*(1+.05*N(u*6,sd,2)*(v>.9))))
    grid('p',f,24,30,m,e,idx=I); k=plain('inkl','#17110c','#2b2018',.8); rnd=random.Random(sd)
    for j in range(9):
        v=.14 if j==0 else .24+j*.066
        if j==0 and not head: continue
        a=.24 if j==0 else .13; b=.76 if j==0 else rnd.uniform(.70,.88) if j<8 else .5
        grid('l',lambda u,q:f(a+(b-a)*u,v+(q-.5)*(.045 if j==0 else .020))+Vector((0,-.004,0)),14,1,k,e,idx=I,keep=lambda u,q:N(u*17+sd,j*3.1,1)>-.22)
    if seal: p=f(.70,.86); lathe('seal',[(.002,0),(w*.10,0),(w*.115,.008),(w*.09,.016),(.002,.012)],plain('sealw','#4c0f14','#8a2229',.5,14,.04,'#1c0507'),e,20,loc=(p.x,p.y-.004,p.z),rot=(math.pi/2,0,0),wob=lambda a,q:w*.012*math.sin(a*5+sd))
    dome('nl',(0,-.026,-.03),.014,fe(),e); return e
# ---- the cell ----
CW,CH=1.46,2.34; BARS=8; SHUT=2                              # the opening, spaces between its bars, those that do not belong to the gate
def bones(c,parent):
    """Somebody who sat down on the shelf long ago."""
    m=plain('bone','#8d7f60','#cabd98',.8,14,.04,'#2a1e10'); e=E('bones',parent,c); B=lambda a,b,r=.017:(bar(a,b,r,m,e),dome('j',a,r*1.7,m,e,'Y',1),dome('j',b,r*1.7,m,e,'Y',1))
    tube('sp',[(0,.02,.03),(-.015,.05,.16),(-.01,.05,.30),(.01,.01,.42),(.03,-.03,.48)],.022,m,e)
    for i in range(5): z=.22+i*.045; w=.085+.018*math.sin(i*.8); tube('rib',[(math.cos(a)*w,.02+math.sin(a)*.075-.012*i,z-.03*math.sin(a*.5)) for a in [TAU*q/14 for q in range(15)]],.0085,m,e)
    B((-.13,.0,.42),(-.17,-.05,.20)); B((-.17,-.05,.20),(-.05,-.18,.12)); B((.14,.0,.42),(.18,-.04,.18)); B((.18,-.04,.18),(.24,-.16,.06)); B((-.12,.02,.42),(.13,.02,.42),.012); lathe('pel',fine([(.05,0),(.10,.04),(.08,.09),(.03,.10)],2),m,e,20)
    for s,k in ((-1,0),(1,.05)): B((s*.06,-.02,.05),(s*.09+k,-.30,.06),.021); B((s*.09+k,-.30,.06),(s*.10+k*1.6,-.32,-.36),.018); dome('ft',(s*.10+k*1.6,-.36,-.39),.035,m,e,'Z',.5)
    o=len(bpy.data.objects); skull((.05,-.07,.46),.085); [setattr(q,'parent',e) for q in list(bpy.data.objects)[o:]]
    for q in [q for q in bpy.data.objects if q.parent is None and q.name.split('.')[0] in ('sk','eye','nose')]: q.parent=e
    grid('rag',lambda u,q:Vector((-.14+.30*u,-.10-.10*math.sin(u*3)*q-.05*(1-q),.24-q*.20+.02*math.sin(u*11))),20,12,cloth('ragb','#2c2a2a','#4a4644','#0a0a0c'),e); return e
def guest():
    """The one the party came for: a blanket over head and shoulders, both hands on the bars."""
    e=E('guest',None,(-.091,.20,0)); b=cloth('blan','#3b3029','#6b5847','#120c09'); d=cloth('blan2','#241d1b','#40352f','#0b0808'); sk=plain('skin','#8a5f45','#c08d68',.65,9,.06,'#331a10')
    def robe(u,v):
        a=(u-.5)*TAU*.93+math.pi*1.5; r=.17+.13*v**.8+.018*math.sin(u*TAU*5+1)*min(1,v*2)+.010*math.sin(u*TAU*11)*v; sh=min(1,.62+1.7*v) if v<.25 else 1
        return Vector((math.cos(a)*r*1.22*sh,math.sin(a)*r*.82,1.33-v*1.31+.03*N(u*7,2,1)*(v>.92)))
    grid('robe',robe,90,60,b,e)
    hood=lambda u,v:(lambda a,w:Vector((math.cos(a)*(.140*math.sin(w)+.012*math.sin(a*6+2)*v)+.004,.015+math.sin(a)*(.165*math.sin(w))+.02*v,1.505+.175*math.cos(w)-.05*max(0,v-.8))))(math.pi*1.5+.56+u*(TAU-1.12),.06+v*2.35)
    grid('hood',hood,60,36,b,e); grid('hin',lambda u,v:hood(u,v)*1+Vector((0,.012,-.008)),60,36,d,e)
    grid('coll',lambda u,v:(lambda a:Vector((math.cos(a)*(.15+.10*v+.012*math.sin(a*7))*1.18,math.sin(a)*(.15+.08*v)*.86-.01,1.36-.17*v+.02*math.sin(a*3))))(u*TAU),60,10,b,e)
    f0=E('head',e,(0,.050,0)); e,e_=f0,e
    f=lathe('face',fine([(.002,0),(.045,.012),(.072,.06),(.082,.12),(.080,.17),(.05,.225),(.002,.24)],3),sk,e,28,loc=(0,-.035,1.375)); f.scale=(.95,1,1)
    dome('nose',(.004,-.122,1.475),.019,sk,e,'Y',1.1); k=plain('socket','#120a08','#22140f',1)
    for s in (-1,1): dome('eye',(s*.030,-.104,1.503),.0165,k,e,'Y',.5); dome('ey',(s*.030+.004,-.114,1.501),.0055,plain('white','#c8c2b4','#efeadc',.3),e,'Y',.6); box('brow',(s*.030,-.112,1.522),(.036,.008,.007),d,e,(2,1,1),0,.002,(0,s*.18,0))
    box('mth',(.002,-.112,1.432),(.032,.006,.006),k,e,(2,1,1),0,.001); grid('beard',lambda u,v:Vector((math.cos(math.pi*(1+u))*(.075-.03*v),-.035+math.sin(math.pi*(1+u))*(.086-.02*v),1.445-.075*v+.012*math.sin(u*31)*v)),30,8,cloth('hair','#1a1310','#33261f','#070504'),e,keep=lambda u,v:v>.22 or abs(u-.5)>.18)
    e=e_
    for s in (-1,1): tube('arm',[(s*.20,.0,1.20),(s*.27,-.04,1.02),(s*.274,-.13,1.09)],.046,d,e)
    h=E('hands',None,(-.091,0,0))
    for s in (-1,1):
        x=s*.274; dome('palm',(x,.018,1.14),.045,sk,h,'Y',.75)
        for q in range(4): z=1.105+q*.021; tube('fg',[(x-s*.036,.012,z),(x-s*.030,-.030,z+.003),(x,-.042,z+.004),(x+s*.028,-.028,z+.002)],.0112,sk,h)
        tube('th',[(x+s*.03,.0,1.12),(x+s*.022,-.035,1.155),(x-s*.006,-.045,1.172)],.0125,sk,h)
    return e,h
def cell(v):
    hw=CW/2; R=.17; door.H=CH
    for s in (-1,1):
        z=0; k=0
        while z<CH-.02: h=min(CH-z,(.36,.42,.39)[(k+(s>0))%3]); h=CH-z if CH-z-h<.16 else h; d=(k%2)*.05; box('q',(s*(hw+R/2+d/2),-.02,z+h/2),(R+d,.24,h-.010),plain('st%d'%((k+(s>0))%3),*(('#6b6b6b','#949494'),('#5f5f5f','#868686'),('#767676','#a0a0a0'))[(k+(s>0))%3],rough=.85,scale=7,aod=.10,shade='#16161a'),None,(1,1,3),.008,.014); z+=h; k+=1
    for a,b,q in ((-hw-.30,-.16,0),(-.16,hw+.30,2)): box('lin',((a+b)/2,-.03,CH+.135),(b-a-.012,.27,.27),plain('st%d'%q,'#6b6b6b','#949494',.85,7,.10,'#16161a'),None,(6,1,2),.009,.018)
    inn=E('in'); bk=plain('cellw','#262a33','#3d434f',.9,6,.12,'#07080b'); n=0
    for j in range(7):
        x=-hw-.1-(j%2)*.2; z=j*.345+.17
        while x<hw+.1: w=.40+.12*N(j*2.1,x); box('w',(x+w/2,.92,z),(w-.010,.12,.335),bk,inn,(2,1,2),.010,.014); x+=w
        for s in (-1,1):
            for i in range(2): box('w',(s*(hw+.09),.30+i*.42+(j%2)*.1,z),(.12,.41,.335),bk,inn,(1,2,2),.010,.014)
    for i in range(4):
        for j in range(3): box('fl',(-.55+i*.37,.22+j*.29,-.03),(.36,.28,.05),rock(i+j),inn,(1,1,1),.006,.010)
    wd=oak(); [box('sh',(-.24,.52+i*.17,.72),(.92,.16,.055),wd,inn,(5,1,1),.004,.010) for i in range(3)]; [box('br',(x,.62,.665),(.07,.52,.06),wd,inn,(1,3,1),.004,.008) for x in (-.58,.10)]
    for x in (-.56,.12): links([(x,.42,.74),(x-.03,.86,1.36)],.034,bfe(),inn); dome('eye',(x-.03,.86,1.38),.045,bfe(),inn,'Y',.5)
    grid('blk',lambda u,q:Vector((-.64+.40*u,.40+.10*N(u*3,q*3)-.03*q+.0,.775-q*.30+.03*math.sin(u*9))),30,16,cloth('blk','#2b3340','#4b5666','#0a0d13'),inn)
    st=len(bpy.data.objects); litter((.16,.42,.0),.56,.26,.05,190,3); barrel((.50,.40,0),.115,.25,inn); [setattr(o,'parent',inn) for o in bpy.data.objects if o.name.startswith('straw')]
    area((.25,.20,2.15),(-.15,.62,.55),.5,26,(.66,.78,1)); area((.42,.18,1.05),(-.25,.6,.7),.25,7,(1,.72,.42))
    F,G=E('bars'),E('gate'); X=lambda i:-hw+CW*i/BARS; r=.017
    def up(i,p): box('up',(X(i),0,CH/2),(.036,.036,CH),bfe(),p,(1,1,10),.003,.007,(0,0,.785))
    for i in range(SHUT+1): up(i,F)
    x0=X(SHUT)+.035
    for i in range(SHUT+1,BARS): up(i,G)
    for x in (x0,hw-.02): box('fr',(x,-.012,CH/2),(.052,.05,CH-.02),bfe(),G,(1,1,10),.003,.009)
    for z in (CH*.80,CH*.38,.07):
        a,b=-hw,X(SHUT)+.01; box('rl',((a+b)/2,-.020,z),(b-a,.030,.066),bfe(),F,(3,1,1),.003,.007); [dome('rv',(X(i),-.040,z),.017,bfe(),F,'Y',.7) for i in range(SHUT+1)]
        a,b=x0-.02,hw; box('rl',((a+b)/2,-.022,z),(b-a,.030,.066),bfe(),G,(6,1,1),.003,.007); [dome('rv',(X(i),-.042,z),.017,bfe(),G,'Y',.7) for i in range(SHUT+1,BARS)]
    box('lp',(x0+.115,-.050,CH*.385),(.23,.045,.30),steel(),G,(2,1,2),.003,.014); k=plain('hole','#020203','#050507',1); dome('kh',(x0+.115,-.076,CH*.385+.03),.022,k,G,'Y',.3); box('ks',(x0+.115,-.076,CH*.385-.02),(.018,.008,.07),k,G,(1,1,1),0,.002); [dome('rv',(x0+.115+a*.09,-.075,CH*.385+b*.12),.012,bfe(),G,'Y',.7) for a in (-1,1) for b in (-1,1)]
    for z in (.35,CH-.35): lathe('hg',[(.030,0),(.030,.16)],bfe(),G,16,loc=(hw-.012,-.045,z))
    bo=bones((-.28,.52,.75),None); g,h=guest()
    return (-1.12,1.12,-.10,2.72),{'in':[inn],'bars':[F],'gate':[G],'bones':[bo],'guest':[g],'hands':[h]}
def gates(v):
    """Iron leaves for the estate's stone doorway (door.py): bars above a lock rail, sheet iron below."""
    hw,H,SP=door.hw,2.88,2.88-.64*1.08; door.H=H; L={}
    for side,n in ((-1,'left'),(1,'right')):
        p=E(n); a,b=(.008,hw-.004); m=lambda x:side*x; zt=lambda x:door.zat(x,hw,H)-.02; pz=.88
        ar=[(x,zt(x)) for x in [a+(b-a)*q/14 for q in range(15)]]; tube('arch',[(m(x),0,z-.02) for x,z in ar],.026,bfe(),p)
        for x in (a+.026,b-.026): box('st',(m(x),0,zt(x)/2),(.052,.056,zt(x)-.02),bfe(),p,(1,1,10),.003,.009)
        for i in range(1,5): x=a+(b-a)*i/5; box('up',(m(x),0,(pz+zt(x))/2),(.034,.034,zt(x)-pz),bfe(),p,(1,1,8),.003,.007,(0,0,.785))
        sh=plain('sheet','#2b313c','#4b5563',.45,5,.10,'#0a0c11'); box('pan',(m((a+b)/2),.0,pz/2+.02),(b-a-.06,.030,pz-.06),sh,p,(4,1,5),.007,.006)
        for z in (.05,pz,H*.66): box('rl',(m((a+b)/2),-.022,z),(b-a,.036,.085),bfe(),p,(4,1,1),.003,.008); [dome('rv',(m(a+(b-a)*(q+.5)/4),-.045,z),.016,bfe(),p,'Y',.7) for q in range(4)]
        pan=[(a+.08,.13),(b-.08,.13),(b-.08,pz-.09),(a+.08,pz-.09)]; tube('bd',[(m(x),-.022,z) for x,z in pan],.012,bfe(),p,True); bar((m(pan[0][0]),-.022,pan[0][1]),(m(pan[2][0]),-.022,pan[2][1]),.012,bfe(),p); L[n]=[p]
    x=.13; p=L['right'][0]; box('lk',(x,-.055,1.22),(.23,.05,.30),steel(),p,(2,1,2),.003,.014); k=plain('hole','#020203','#050507',1); dome('kh',(x,-.083,1.25),.022,k,p,'Y',.3); box('ks',(x,-.083,1.20),(.018,.008,.07),k,p,(1,1,1),0,.002)
    return (-.90,.90,-.16,3.20),L
# ---- on the wall ----
def keys(v):
    W,H=1.30,.94; z=2.0
    for i in range(3): box('b',(0,.02,z-H/2+(i-1)*H/3),(W,.045,H/3-.006),oak(),None,(8,1,1),.004,.010)
    for s in (-1,1): box('s',(s*(W/2-.03),-.012,z-H/2),(.07,.05,H+.05),oak('Z'),None,(1,1,5),.004,.012); box('t',(0,-.012,z-H/2+s*(H/2-.01)),(W+.06,.05,.07),oak(),None,(8,1,1),.004,.012)
    for j in range(2):
        for i in range(5):
            x=-.46+i*.23; zz=z-.14-j*.42; q=random.Random(i*7+j*31+v).random(); box('tag',(x,-.012,zz+.045),(.075,.012,.040),plain('tag','#9c8c66','#d8c9a4',.8,20,.03,'#3a2d1c'),None,(1,1,1),0,.003); tube('hk',[(x,-.0,zz),(x,-.055,zz-.012),(x,-.060,zz+.018)],.0085,fe())
            if q>.22: key((x,-.050,zz-.002),.27,[brass(),steel(),fe()][int(q*9)%3],None,(q-.5)*.24,int(q*50)%3==0)
            if q>.86: key((x+.012,-.066,zz-.002),.22,brass(),None,-.22)
    return (-.80,.80,.86,2.16)
def warrants(v):
    z=2.02
    for i,(x,dz,w,r) in enumerate(((-.30,.0,.46,-.07),(.26,-.05,.50,.06),(-.02,-.42,.48,.03),(-.36,-.62,.40,.10),(.34,-.70,.42,-.08))): leafpaper((x,-.010*i,z+dz),w,w*1.36,r,i+v*5,i in (1,2,4))
    return (-.70,.70,.62,2.12)
def chains(v):
    z=1.90
    for x,l in ((-.24,.62),(.22,.86)):
        lathe('pl',[(.002,0),(.085,0),(.075,.022),(.002,.028)],bfe(),None,20,loc=(x,.04,z),rot=(math.pi/2,0,0)); ring('ry',(x,-.03,z-.045),.050,.012,bfe(),None,rot=(0,0,.5)); links([(x,-.05,z-.10),(x+.012,-.055,z-l*.5),(x-.01,-.055,z-l)],.044,bfe())
        e=E('sh',None,(x-.01,-.06,z-l-.13),(.12,.0,.35)); ring('sk',(0,0,0),.088,.020,bfe(),e,a0=1.9,a1=7.5,sz=1.05); box('hn',(.0,0,.095),(.075,.045,.045),bfe(),e,(1,1,1),.002,.008); dome('p',(.05,-.026,.095),.014,steel(),e)
    return (-.46,.46,.66,2.06)
# ---- on the floor ----
def straw(v): litter((0,0,0),.60,.20,.15,420,2+v); return (-.80,.80,-.12,.34)
def ball(v):
    s=plain('shot','#1b1f27','#39414d',.38,6,.08,'#07080b'); dome('ball',(-.26,0,.185),.19,s,None,'Y',1); ring('eye',(-.12,-.04,.30),.040,.013,bfe(),None,rot=(0,0,.9))
    links([(-.10,-.05,.27),(-.02,-.10,.06),(.08,-.16,.030),(.22,-.10,.030),(.34,-.15,.030),(.44,-.08,.030)],.040,bfe()); e=E('sh',None,(.58,-.06,.075),(1.12,.1,.5)); ring('sk',(0,0,0),.105,.022,bfe(),e,a0=.7,a1=6.0); [box('ep',(math.cos(a)*.105,0,math.sin(a)*.105),(.05,.05,.03),bfe(),e,(1,1,1),.002,.006,(0,-a,0)) for a in (.7,6.0)]
    return (-.54,.80,-.12,.46)
def bench(v):
    for y in (-.10,.10): box('top',(0,y,.43),(1.30,.19,.055),oak(),None,(9,1,1),.006,.012)
    for x in (-.46,.44): prism('leg',[(x-.05,.0),(x-.035,.40),(x+.035,.40),(x+.05,.0)],-.17,-.12,oak('Z'),None,.004,.010); prism('leg',[(x-.05,.0),(x-.035,.40),(x+.035,.40),(x+.05,.0)],.12,.17,oak('Z'),None,.004,.010); box('cr',(x,0,.34),(.06,.32,.07),oak('Y'),None,(1,3,1),.004,.010)
    box('st',(0,0,.20),(.92,.045,.075),oak(),None,(7,1,1),.005,.012); lathe('mug',fine([(.055,0),(.062,.02),(.055,.13),(.062,.15),(.052,.15),(.045,.03)],2),pewter(),None,24,loc=(-.28,-.06,.458)); ring('mh',(-.215,-.06,.535),.040,.010,pewter(),a0=-1.6,a1=1.6)
    lathe('dish',fine([(.05,0),(.11,.012),(.14,.035),(.13,.036),(.08,.016),(.002,.012)],2),pewter(),None,34,loc=(.16,-.04,.458)); dome('brd',(.16,-.04,.515),.075,plain('bread','#5d3a1c','#9a6a38',.9,12,.06,'#24130a'),None,'Z',.62)
    return (-.74,.74,-.12,.68)
# ---- what the party comes upon ----
def stocks(v):
    wz=oak('Z'); wd=oak()
    for s in (-1,1):
        box('po',(s*.90,.0,.88),(.19,.19,1.76),wz,None,(1,1,8),.007,.018); prism('cap',[(s*.90-.125,1.74),(s*.90+.125,1.74),(s*.90,1.92)],-.125,.125,wz,None,.004,.012); box('ft',(s*.90,-.0,.055),(.24,.62,.11),oak('Y'),None,(1,4,1),.007,.018)
        for y in (-1,1): box('br',(s*.90,y*.185,.27),(.085,.075,.44),wz,None,(1,1,3),.005,.012,(y*.62,0,0))
    def plank(z0,z1,up):
        P=[]; H=[(-.52,.105),(0,.185),(.52,.105)]; zc=z1 if not up else z0; pts=[(-.82,z0),(.82,z0),(.82,z1),(-.82,z1)]
        arc=[]; 
        for x,r in H: arc+=[(x-r*math.cos(math.pi*i/14),zc+(r if up else -r)*math.sin(math.pi*i/14)) for i in range(15)]
        poly=[(-.82,z1 if up else z0)]+[(-.82,zc)]+arc+[(.82,zc),(.82,z1 if up else z0)]; prism('pk',poly if not up else poly[::-1],-.07,.05,wd,None,.005,.012)
    plank(.60,.905,False); plank(.915,1.22,True); drift(-.62,.40,-.06,.04,1.222,.055,None,3)
    for s in (-1,1): box('ir',(s*.745,-.082,.91),(.11,.024,.70),fe(),None,(1,1,4),.003,.007); [dome('rv',(s*.745,-.098,z),.017,fe(),None,'Y',.7) for z in (.62,.78,1.04,1.20)]
    box('lk',(.745,-.125,.86),(.15,.07,.17),steel(),None,(2,1,2),.003,.016); ring('sl',(.745,-.125,.96),.052,.014,steel(),a0=0,a1=math.pi,sz=1.3); k=plain('hole','#020203','#050507',1); dome('kh',(.745,-.163,.865),.018,k,None,'Y',.3)
    litter((.05,.05,0),.62,.22,.11,300,4); dome('tur',(-.42,-.22,.075),.078,plain('turnip','#8f7b86','#cbb9b6',.7,8,.06,'#2c1c24'),None,'Y',1); [tube('lf',[(-.42,-.22,.14),(-.43+a*.05,-.23,.20),(-.44+a*.14,-.25,.21)],.010,cloth('leaf','#3c4a26','#66753c','#10140a')) for a in (-1,0,1)]
    return (-1.14,1.14,-.16,2.02)
def ledger(v):
    wz=oak('Z'); wd=oak()
    for x in (-.70,.70):
        for y in (-.24,.24): box('lg',(x,y,.50),(.12,.12,1.00),wz,None,(1,1,6),.005,.012)
    box('sh',(0,0,.34),(1.42,.52,.05),wd,None,(8,2,1),.005,.010); box('ap',(0,-.26,.98),(1.52,.06,.24),wd,None,(8,1,2),.005,.012); [box('as',(s*.74,0,1.0),(.06,.54,.26),oak('Y'),None,(1,3,1),.005,.012) for s in (-1,1)]
    for x in (-.36,.36): box('dr',(x,-.296,.98),(.60,.03,.15),wd,None,(4,1,1),.004,.012); dome('kn',(x,-.330,.98),.024,brass())
    e=E('top',None,(0,-.32,1.115),(.44,0,0)); [box('tp',(0,.09+i*.175,.0),(1.70,.172,.050),wd,e,(9,1,1),.005,.012) for i in range(4)]; box('lip',(0,.0,.035),(1.60,.035,.05),wd,e,(8,1,1),.004,.010)
    pg=plain('page','#a8976c','#ddceA4'.lower(),.9,14,.05,'#4a3a22'); cv=plain('covr','#4a1a1c','#7a2f30',.7,9,.05,'#160607'); box('cov',(-.06,.34,.034),(.98,.60,.018),cv,e,(4,2,1),.002,.006)
    pf=lambda s:lambda u,q:Vector((-.06+s*(.012+u*.455),.06+q*.555,.046+.055*math.sin(min(1,u*1.25+.08)*math.pi*.92)+.004*N(u*5,q*5)))
    k=plain('inkl','#17110c','#2b2018',.8)
    for s in (-1,1):
        grid('pg',pf(s),30,16,pg,e,idx=400+(s>0))
        for j in range(11): grid('ln',lambda u,q,j=j:pf(s)(.13+.72*u,.90-j*.072+(q-.5)*.022)+Vector((0,0,.004)),18,1,k,e,idx=400+(s>0),keep=lambda u,q,j=j:N(u*16+s,j*2.7,2)>-.20 and not(j==10 and u>.4))
    tube('rib',[(-.05,.60,.10),(-.045,.30,.055),(-.03,.02,.06),(-.02,-.05,-.04),(-.0,-.055,-.16)],.013,cloth('ribb','#5e141b','#9c2e35','#1c0508'),e)
    fl=E('fl',None,(.70,.10,1.36)); lathe('cs',fine([(.10,0),(.115,.012),(.05,.02),(.030,.05),(.042,.075)],2),pewter(),fl,28); candle((0,0,.05),.036,.24,fl); lathe('wl',fine([(.055,0),(.060,.05),(.045,.07),(.030,.075)],2),steel(),None,22,loc=(-.62,.10,1.33)); tube('qu',[(-.62,.10,1.36),(-.57,.12,1.50),(-.48,.13,1.62)],.008,plain('feather','#8a8474','#d5cfbd',.8)); grid('fe',lambda u,q:Vector((-.575+.10*u+(q-.5)*.055*math.sin(math.pi*min(1,u*1.1+.05)),.115,1.49+.15*u-(q-.5)*.04)),10,4,plain('feather','#8a8474','#d5cfbd',.8))
    z=.365
    for i,(d,w,c) in enumerate(((.52,.34,'#4a1a1c'),(.48,.32,'#22323e'),(.46,.30,'#4c3a1c'),(.40,.28,'#27361f'))): flatbook((-.30+i*.015,-.02,z),d,w,.072,c,None,.06*((-1)**i)); z+=.072
    skull((.34,-.04,.365),.085)
    return (-1.00,1.00,-.10,1.86)
PIECES=dict(cell=(cell,0),gates=(gates,0),keys=(keys,0),keys2=(keys,3),warrants=(warrants,0),chains=(chains,0),straw=(straw,0),ball=(ball,0),bench=(bench,0),stocks=(stocks,0),ledger=(ledger,0))
if __name__=='__main__': run(PIECES)
