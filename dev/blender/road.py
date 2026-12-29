"""What stands by the mountain road: the coach, the shrine, the well, the finds, the camp and the signpost.
   python road.py <out> [name ...]     units, light and helpers as in furniture.py"""
from furniture import *
from mine import log,boulder,endgrain,links,keg
from prison import bfe,litter,straws
old=lambda ax='X':wood('old',ax,dark='#1d140d',mid='#523a26',light='#8a6845',frost=.30); OLD=lambda ax='X':wood('old2',ax,dark='#150f0a',mid='#3d2b1c',light='#6b4f35',frost=.22)
def st(q=0): return plain('st%d'%(q%3),*[('#4b525e','#7c8593'),('#424955','#6e7785'),('#565d6a','#8a93a1')][q%3],rough=.85,scale=7,aod=.10,shade='#0c0e13')
iceM=lambda:plain('ice','#7f9fbc','#dcecf8',.12,8,.04,'#2c4560'); dk=lambda:plain('dark','#040507','#090b0f',1); bone=lambda:plain('bone','#8d7f60','#cabd98',.8,14,.04,'#2a1e10')
def icicles(a,b,n,sd=1,l=.14,parent=None):
    a,b=Vector(a),Vector(b); rnd=random.Random(sd)
    for i in range(n): p=a+(b-a)*((i+rnd.uniform(.2,.8))/n); L=l*rnd.uniform(.35,1.25); lathe('ice',[(.002,-L),(.007,-L*.6),(.014,-L*.12),(.016,.01)],iceM(),parent,8,loc=p)
def pillow(P,th,sd=1,rag=.6,parent=None,nu=46,nv=22):
    """Snow lying on the slope P0-P1 (lower edge) P3-P2 (upper edge)."""
    P=[Vector(p) for p in P]; nrm=((P[1]-P[0]).cross(P[3]-P[0])).normalized(); nrm=-nrm if nrm.z<0 else nrm; up=(nrm+Vector((0,0,.8))).normalized()
    def f(u,v):
        p=(P[0]*(1-u)+P[1]*u)*(1-v)+(P[3]*(1-u)+P[2]*u)*v; e=1-max(abs(2*u-1)**6,abs(2*v-1)**6); t=e*1.1+rag*N(u*6+sd,v*4,sd)+.2*N(u*18,v*12,sd+3)-.10; return p+up*th*max(-.45,min(1,t*1.7))
    return grid('snow',f,nu,nv,snow(),parent,idx=90)
def shingles(P,rows,w,parent=None,m=None,sd=1):
    """Rows of split shingles on the slope P0-P1 (eave) P3-P2 (ridge)."""
    P=[Vector(p) for p in P]; rnd=random.Random(sd); up=(P[3]+P[2]-P[0]-P[1])*.5; L=up.length; nrm=((P[1]-P[0]).cross(P[3]-P[0])).normalized(); m=m or [old('Z'),OLD('Z')]
    for r in range(rows):
        v=(r+.35)/rows; a=P[0]*(1-v)+P[3]*v; b=P[1]*(1-v)+P[2]*v; W=(b-a).length; n=max(1,round(W/w)); X=(b-a).normalized(); Y=nrm.cross(X).normalized(); Y=-Y if Y.dot(up)<0 else Y
        for i in range(n):
            e=E('sh',parent,a+(b-a)*((i+.5+(r%2)*.25*(1 if i<n-1 else 0))/n)+nrm*(.012+.010*rnd.random())); M=Matrix((X,Y,X.cross(Y))).transposed(); e.rotation_mode='QUATERNION'; e.rotation_quaternion=M.to_quaternion()@Matrix.Rotation(rnd.uniform(-.03,.03),3,'Z').to_quaternion()
            bx=box('sh',(0,rnd.uniform(-.012,.012),0),(W/n-.006,L/rows*1.45,.022),m[rnd.random()<.45],e,(1,3,1),.004,.005,(.06,0,0))
def blob(parts,mat,parent=None,vox=.012,sm=6,idx=None):
    """One smooth body out of balls ('s',centre,radii) and tapering limbs ('c',from,to,r0,r1)."""
    bm=bmesh.new()
    for p in parts:
        if p[0]=='s':
            r=p[2] if isinstance(p[2],tuple) else (p[2],)*3; g=bmesh.ops.create_uvsphere(bm,u_segments=20,v_segments=12,radius=1)
            for v in g['verts']: v.co=Vector((p[1][0]+v.co.x*r[0],p[1][1]+v.co.y*r[1],p[1][2]+v.co.z*r[2]))
        else:
            a,b=Vector(p[1]),Vector(p[2]); g=bmesh.ops.create_cone(bm,cap_ends=True,segments=14,radius1=p[3],radius2=p[4],depth=(b-a).length); q=(b-a).to_track_quat('Z','Y')
            for v in g['verts']: v.co=q@v.co+(a+b)/2
    o=finish(bm,'blob',mat,parent,jit=0,bev=0,smooth=True,idx=idx); o.modifiers.clear(); m=o.modifiers.new('r','REMESH'); m.mode='VOXEL'; m.voxel_size=vox; m.use_smooth_shade=True; s=o.modifiers.new('s','SMOOTH'); s.factor=.5; s.iterations=sm; return o
def crow(c,k=1,face=1,parent=None):
    e=E('crow',parent,c); e.scale=(k*face,k,k); m=plain('crow','#0b0d14','#2a3040',.45,14,.05,'#030406'); w=plain('wing','#06070b','#1b2030',.5,20,.05,'#020204')
    blob([('s',(0,0,.105),(.115,.062,.062)),('s',(.055,0,.135),(.07,.052,.056)),('s',(.115,-.005,.195),.042),('c',(.07,0,.14),(.112,-.003,.19),.048,.036)],m,e,.008,4)
    prism('tail',[(-.07,.115),(-.235,.052),(-.245,.030),(-.215,.026),(-.06,.075)],-.022,.022,w,e,.002,.006); prism('wing',[(.055,.150),(-.05,.142),(-.17,.075),(-.10,.066),(-.02,.075),(.04,.10)][::-1],-.070,-.052,w,e,.002,.008)
    lathe('bk',[(.017,0),(.012,.035),(.002,.072)],plain('beakc','#2c2a2a','#6a6258',.4),e,10,loc=(.148,-.006,.192),rot=(0,1.62,0)); dome('ey',(.127,-.040,.206),.0085,plain('eyc','#a8a290','#efe8d2',.2),e,'Y',.6); [bar((x,-.012,.055),(x+.006,-.012,-.002),.0065,plain('beakc','#2c2a2a','#6a6258',.4),e) for x in (-.012,.026)]; return e
def spruce(a,b,w,n=26,sd=1,parent=None,q=0,droop=.25,pal=None):
    """A bough from a to b with its needles, as one bundle of fine blades."""
    a,b=Vector(a),Vector(b); rnd=random.Random(sd); d=(b-a); L=d.length; X=d.normalized(); S=X.cross(Vector((0,0,1))); S=S.normalized() if S.length>.01 else Vector((1,0,0)); Z=S.cross(X)
    cu=bpy.data.curves.new('nd','CURVE'); cu.dimensions='3D'; cu.bevel_depth=.0085; cu.bevel_resolution=0; m=plain(('junip%d' if pal else 'needle%d')%(q%3),*(pal or (('#14291f','#3c6448'),('#0f2119','#2c5039'),('#1b3527','#4c7857')))[q%3],rough=.8,scale=10,aod=.05,shade='#060d0a')
    for i in range(n):
        t=(i+.5)/n; c=a+d*t+Vector((0,0,-droop*w*t*t))
        for s in (-1,1):
            for k in range(2):
                l=w*(1.05-.75*t)*rnd.uniform(.7,1.1); p=c+(S*s*.85+X*.62+Z*rnd.uniform(-.35,.45)).normalized()*l; sp=cu.splines.new('POLY'); sp.points.add(1); sp.points[0].co=(*c,1); sp.points[1].co=(*(p-Vector((0,0,droop*l*.5))),1); sp.points[0].radius=1.3; sp.points[1].radius=.35
    return link(cu,'needles',m,parent,HAIR+10)
def cwheel(R,n,parent=None,k=1,gone=None):
    """A coach wheel seen square on, its middle at the origin: iron tyre, felloes, turned spokes, hub. gone: (from,to) the arc that is broken out."""
    wd=wood('whl','Z',dark='#21160d',mid='#6a4828',light='#a27547'); keep=lambda a:gone is None or not(gone[0]<a%TAU<gone[1]); th=R*.13
    for i in range(n//2):
        a0,a1=TAU*i/(n//2)+.012,TAU*(i+1)/(n//2)-.012
        if not(keep(a0+.05) and keep(a1-.05)): continue
        A=[a0+(a1-a0)*q/8 for q in range(9)]; prism('fl',[(math.cos(a)*(R-.022),math.sin(a)*(R-.022)) for a in A]+[(math.cos(a)*(R-th-.022),math.sin(a)*(R-th-.022)) for a in A[::-1]],-.045,.045,wd,parent,.002,.007)
        prism('ty',[(math.cos(a)*(R+.004),math.sin(a)*(R+.004)) for a in A]+[(math.cos(a)*(R-.024),math.sin(a)*(R-.024)) for a in A[::-1]],-.052,.052,bfe(),parent,.001,.004)
    for i in range(n):
        a=TAU*(i+.5)/n; r1=R-th*.9 if keep(a) else R*(.45+.2*math.sin(i*5)); q=E('s',parent,(0,0,0),(0,math.pi/2-a,0)); lathe('sp',fine([(R*.062,R*.14),(R*.052,R*.3),(R*.036,R*.42),(R*.046,R*.7),(R*.04,r1)],2),wd,q,10)
    [lathe('hb',[(.002,0),(r,0),(r*.94,d),(.002,d)],m,parent,28,loc=(0,y,0),rot=(math.pi/2,0,0)) for r,d,y,m in ((R*.20,.09,.02,wd),(R*.21,.02,-.055,bfe()),(R*.125,.06,-.075,wd),(R*.07,.03,-.125,brass()))]
# ---- the coach ----
YAW=.24
def carriage(e,lit=None,cracked=False):
    """The estate's stagecoach on e, its wheels left out (axles at x -.50 and .46): front to the left."""
    bd=wood('hull','Z',dark='#1c110a',mid='#5a3820',light='#92623a'); D=.44; rf=plain('leath','#17130f','#3c332a',.6,8,.08,'#060504'); red=cloth('curt','#4e1318','#8e2b30','#1a0507')
    prof=lambda z:(-.60-.09*math.sin(min(1,max(0,(z-.34)/.9))*math.pi*.85),.58+.09*math.sin(min(1,max(0,(z-.34)/.9))*math.pi*.85)); n=11; Z=[.34+.92*i/8 for i in range(9)]
    for y,s in ((-D,-1),(D,1)):                                  # the sides, boarded upright
        for i in range(n):
            P=[(prof(z)[0]+(prof(z)[1]-prof(z)[0])*i/n+.004,z) for z in Z]+[(prof(z)[0]+(prof(z)[1]-prof(z)[0])*(i+1)/n-.004,z) for z in Z[::-1]]
            if s<0: P=P[::-1]
            prism('pl',P if s<0 else P,min(y,y+s*.03),max(y,y+s*.03),bd,e,.002,.006)
    for q in (0,1):                                              # front and back
        for j in range(5): grid('en',lambda u,v,j=j:Vector((prof(.34+.92*v)[q]+(.012 if q else -.012),-D+2*D*(j+u)/5*.995+.004,.34+.92*v)),2,10,bd,e)
    top=lambda u,v:Vector((-.76+1.50*u,(-D-.09+2*(D+.09)*v),1.235+.20*math.sin(math.pi*(.06+.88*u))**.8*(.75+.25*math.sin(math.pi*v)))); grid('rf',top,40,14,rf,e); tube('rl',[top(u/30,0)+Vector((0,-.004,-.008)) for u in range(31)],.022,OLD(),e)
    [tube('re',[top(q,v/12)+Vector((0,0,-.006)) for v in range(13)],.020,OLD('Y'),e) for q in (0,1)]
    grid('snow',lambda u,v:top(.03+.94*u,.03+.94*v)+Vector((0,0,.075*max(-.5,min(1,1.5*(1-max(abs(2*u-1)**5,abs(2*v-1)**4))+.5*N(u*7,v*4,3)-.15)))),50,20,snow(),e,idx=90); [icicles(top(u,0)+Vector((0,-.01,-.02)),top(u+.12,0)+Vector((0,-.01,-.02)),2,int(u*50),.12,e) for u in (.06,.19,.31,.43,.55,.67,.80)]
    c=E('ch',e,(.02,-.02,1.44),(0,0,.05)); coffer((0,0,0),.56,.36,.24,c); drift(-.27,.27,-.17,.17,.245,.05,c,5); [tube('rk',[(x,-.36,1.36),(x,-.36,1.47),(x,.36,1.47),(x,.36,1.36)],.011,bfe(),e) for x in (-.46,.46)]; [bar((-.46,y,1.47),(.46,y,1.47),.011,bfe(),e) for y in (-.36,.36)]
    y=-D-.045
    box('bm',(-.01,y,.665),(1.33,.028,.045),bfe(),e,(6,1,1),.003,.008); box('b2',(-.01,y,.375),(1.24,.030,.05),bfe(),e,(6,1,1),.003,.008)
    P=[(-.27,.40),(.27,.40),(.27,1.09),(-.27,1.09)]; tube('dr',[(a,y-.012,b) for a,b in P],.014,brass(),e,True); prism('dp',P,y-.006,y+.02,wood('door2','Z',dark='#160d07',mid='#472b18',light='#77502f'),e,.002,.006); dome('hd',(.215,y-.03,.72),.020,brass(),e,'Y',1)
    prism('cr',[(0,.42),(.08,.52),(0,.60),(-.08,.52)],y-.030,y-.010,gold(),e,.001,.006); box('sp',(0,-D-.12,.30),(.32,.16,.03),bfe(),e,(2,1,1),.002,.008)
    gl=plain('glas','#0a1018','#1d2a3a',.08,3,.02,'#04060a'); W=lambda x,w,z0,z1,p,mm:box('gw',(x,y-.012,(z0+z1)/2),(w,.012,z1-z0),mm,p,(1,1,1),0,.004)
    for x,w,z0,z1 in ((0,.38,.745,1.015),(-.47,.17,.80,.98),(.46,.17,.80,.98)):
        W(x,w,z0,z1,e,gl); tube('wf',[(x-w/2,y-.022,z0),(x+w/2,y-.022,z0),(x+w/2,y-.022,z1),(x-w/2,y-.022,z1)],.015,OLD(),e,True)
        if cracked and w>.3: [bar((-.05,y-.024,.88),q,.0045,plain('crack','#8fb0c8','#d8ecfa',.2),e) for q in ((-.17,y-.024,.99),(.05,y-.024,1.0),(-.12,y-.024,.76),(.16,y-.024,.80),(.12,y-.024,.93))]; continue
        for s in (-1,1): grid('ct',lambda u,v,s=s:Vector((x+s*(w/2-.01-w*.34*u*(1-.55*v)),y-.024-.004*math.sin(u*14),z1-.005-(z1-z0-.01)*v)),10,8,red,e)
        bar((x,y-.024,z0),(x,y-.024,z1),.007,OLD(),e); bar((x-w/2,y-.024,(z0+z1)/2),(x+w/2,y-.024,(z0+z1)/2),.007,OLD(),e)
    # driver's box, boot, springs, perch
    box('st',(-.80,0,.80),(.30,.72,.07),rf,e,(2,4,1),.008,.02); prism('sb',[(-.95,.50),(-.68,.50),(-.66,.96),(-.74,1.04),(-.80,.80),(-.94,.76)],-.38,.38,bd,e,.004,.012); box('fb',(-1.02,0,.55),(.24,.74,.04),old('Y'),e,(1,4,1),.004,.01,(0,-.35,0)); grid('lsn',lambda u,v:Vector((-.93+.26*u,-.34+.68*v,.84+.05*max(-.4,min(1,1.4*(1-max(abs(2*u-1)**4,abs(2*v-1)**4))+.4*N(u*4,v*6,8))))),16,24,snow(),e,idx=90)
    prism('bt',[(.66,.44),(.92,.47),(.90,.84),(.68,.86)],-.40,.40,rf,e,.006,.022); [bar((.79,-.415,.46),(.79,-.415,.85),.013,brass(),e) for _ in (0,)]
    for s in (-1,1): [tube('sg',[(x,s*.36,.27),(x+q*.20,s*.36,.27),(x+q*.27,s*.36,.38),(x+q*.22,s*.36,.52),(x+q*.06,s*.36,.56)],.021,bfe(),e) for x,q in ((-.62,-1),(.60,1))]
    bar((-.72,0,.27),(.70,0,.27),.045,OLD(),e); [bar((x,-.56,z),(x,.56,z),.030,bfe(),e) for x,z in ((-.50,.25),(.46,.32))]
    l=E('lamp',e,(-.585,-D-.16,.98)); b=metal('lampk','#141820','#3a4350','#7c8798',.4); box('br',(.0,.07,-.10),(.02,.14,.02),b,l); lathe('lr',[(.002,.155),(.030,.135),(.078,.078),(.078,.070),(.002,.070)],b,l,4,rot=(0,0,.785)); box('lb',(0,0,-.075),(.10,.10,.02),b,l,(1,1,1),0,.004); [bar((a*.044,c*.044,-.07),(a*.044,c*.044,.075),.0065,b,l) for a in (-1,1) for c in (-1,1)]; box('lg',(0,0,0),(.074,.074,.135),plain('lgl','#1a222c','#3c4a5a',.1),l,(1,1,1),0,.003)
    if lit:
        t=NT('warmg'); t.out((.9,.52,.16,1),.4,emit=(1,.50,.13),es=.62); [box('gw',(x,y-.0135,(z0+z1)/2),(w,.012,z1-z0),t.m,lit,(1,1,1),0,.004) for x,w,z0,z1 in ((0,.38,.745,1.015),(-.47,.17,.80,.98),(.46,.17,.80,.98))]; tt=NT('lampg'); tt.out((1,.72,.30,1),.4,emit=(1,.66,.24),es=1.5); box('lg',(-.585,-D-.16,.98),(.076,.076,.137),tt.m,lit,(1,1,1),0,.003)
def coach(v):
    """Pitched into a drift on its broken front wheel; the free wheel is left to the game (axle marked by `wheel`)."""
    e=E('c',None,(.10,.05,.05),(.10,-.29,YAW)); carriage(e,None,True); cw=E('w2',e,(.46,.52,.32)); cwheel(.32,12,cw); bw=E('bw',e,(-.50,-.50,.18)); cwheel(.25,8,bw,1,(4.2,TAU-.25)); b2=E('b2',e,(-.50,.50,.22)); cwheel(.25,8,b2)
    log((-1.50,-.30,.03),(-.86,-.18,.24),.036,None,old('Z'),.9,3); s=E('sp',None,(-.86,-.18,.24),(0,-.35,0)); [box('s',(.05+.02*i,-.02+.02*i,-.02+.02*i),(.14,.016,.018),endgrain(),s,(1,1,1),.004,.003,(0,.2*(i-1),0)) for i in range(3)]
    t=E('tr',None,(-1.12,-.22,.02),(.05,.13,.22)); coffer((0,0,0),.50,.32,.30,t); drift(-.24,.24,-.15,.15,.305,.05,t,7)
    cu=E('cur'); red=cloth('curt2','#5a161b','#a03238','#1e0608'); ce=E('ci',cu,(.10,.05,.05),(.10,-.29,YAW)); grid('cr',lambda u,q:Vector((.05+.13*u+.07*q*q,-.51-.03*math.sin(u*9+q*3)-.05*q,1.0-.42*q*(1-.25*abs(math.sin(u*8)))+.0)),16,16,red,ce)
    return (-1.62,1.42,-.20,2.06),{'curtain':[cu]}
def wheel(v): cwheel(.32,12); return (-.40,.40,-.40,.40)
wheel.lamp=lambda:(area((-1.2,-3.6,1.6),(0,0,0),1.4,200,(1,.86,.68)),area((1.5,-3.2,1.8),(0,0,0),1.6,70,(.62,.76,1)))
def camp(v):
    """The coach waiting for the party: shafts to the left; `lit`: its windows and lamp."""
    e=E('c',None,(0,0,0),(0,0,YAW)); L=E('L'); le=E('le',L,(0,0,0),(0,0,YAW)); carriage(e,le); [cwheel(R,n,E('w',e,(x,y,R))) for x,R,n in ((-.50,.25,8),(.46,.32,12)) for y in (-.52,.52)]
    for s in (-1,1): log((-.60,s*.20,.30),(-1.52,s*.25,.36),.024,e,old('Z'),.85,3+s)
    return (-1.66,1.16,-.20,1.90),{'lit':[L]}
def horse(v):
    """In the shafts, facing left, a red blanket on its back; `head` nods."""
    coat=plain('bay','#2a160c','#6e4224',.55,5,.10,'#0b0503'); dark=plain('mane','#0a0a0e','#262a34',.7,16,.06,'#030304'); e=E('h',None,(0,0,0),(0,0,YAW))
    P=[('s',(.0,0,.80),(.33,.165,.185)),('s',(-.22,0,.80),(.17,.155,.19)),('s',(.26,0,.82),(.175,.165,.18)),('c',(-.26,0,.86),(-.46,0,1.16),.145,.085),('s',(-.30,0,.90),(.13,.12,.16))]
    for x,y,f in ((-.24,-.09,-.04),(-.20,.09,.05),(.30,-.09,.05),(.24,.09,-.02)): bk=x>0; P+=[('c',(x,y,.78),(x+f*.4+(.05 if bk else 0),y,.44),.088 if bk else .070,.042),('c',(x+f*.4+(.05 if bk else 0),y,.45),(x+f+(.03 if bk else 0),y,.11),.040,.028),('s',(x+f*.4+(.05 if bk else 0),y,.44),.046),('c',(x+f+(.03 if bk else 0),y,.13),(x+f-.01,y,.045),.030,.045)]
    blob(P,coat,e,.014,5); [lathe('hf',[(.052,0),(.050,.02),(.038,.075)],dark,e,14,loc=(x,y,0)) for x,y in ((-.285,-.09),(-.155,.09),(.375,-.09),(.245,.09))]
    tube('tl',[(.42,0,.90),(.50,0,.84),(.53,.0,.66),(.52,-.01,.40)],.040,dark,e); straws(60,lambda i:[(.47+.06*random.random(),-.03+.06*random.random(),.86),(.53+.03*math.sin(i),-.03+.06*random.random(),.62),(.52+.06*math.sin(i*3),-.04+.08*random.random(),.32+.1*random.random())],0,.007,e).data.materials.clear(); bpy.context.collection.objects[-1].data.materials.append(dark)
    rd=cloth('blank','#4a1317','#8c2a30','#170507'); grid('bl',lambda u,q:(lambda a:Vector((-.16+.50*u,math.sin(a)*(.185+.012*math.sin(u*20)*abs(math.sin(a))),.815+math.cos(a)*(.215)-.16*max(0,abs(a)-1.35))))((q-.5)*math.pi*1.12),40,30,rd,e); [grid('bg',lambda u,q,s=s:(lambda a:Vector((-.16+.50*u,math.sin(a)*(.190+.012*math.sin(u*20)),.815+math.cos(a)*.218-.16*max(0,abs(a)-1.35))))(s*(1.62+.10*q)),40,3,gold(),e) for s in (-1,1)]
    drift(-.12,.30,-.10,.10,1.030,.035,e,3); cl=plain('coll','#130d09','#3e2b1c',.5,8,.06,'#050302'); ring('co',(-.30,0,.93),.205,.034,cl,e,rot=(0,-.55,math.pi/2),sx=.72,sz=1.05); ring('cb',(-.325,0,.94),.208,.010,brass(),e,rot=(0,-.55,math.pi/2),sx=.72,sz=1.05); [tube('st',[(-.36,s*.17,.80),(.10,s*.19,.72),(.62,s*.20,.62)],.013,cl,e) for s in (-1,1)]
    h=E('hd',None,(-.42,-.09,1.12),(0,0,YAW+.10)); blob([('c',(.02,0,.0),(-.09,0,.115),.085,.078),('s',(-.10,0,.12),(.085,.062,.085)),('c',(-.11,0,.12),(-.285,0,-.045),.070,.042),('s',(-.30,0,-.055),(.047,.040,.042)),('s',(-.17,0,.045),(.075,.050,.066))],coat,h,.009,4)
    for s in (-1,1): lathe('er',[(.002,.105),(.018,.06),(.024,.02),(.012,0)],coat,h,10,loc=(-.075,s*.042,.185),rot=(-.10*s,-.15,0)); dome('ey',(-.155,s*.056,.115),.013,plain('eyh','#050406','#15121a',.15),h,'Y',.6); dome('ns',(-.325,s*.026,-.050),.009,dk(),h,'Y',.6)
    grid('bz',lambda u,q:Vector((-.125-.17*u,(q-.5)*.028*(1-.4*u),.196-.165*u)),10,3,plain('blaze','#a8a294','#e8e2d2',.8),h); br=plain('brid','#120c08','#3a2819',.5); tube('b1',[(-.215,-.060,.02),(-.255,0,.10),(-.215,.060,.02),(-.18,0,-.06),(-.215,-.060,.02)],.0085,br,h); tube('b2',[(-.09,-.068,.17),(-.225,-.062,.02)],.0085,br,h); tube('b3',[(-.13,-.060,.175),(-.13,0,.205),(-.13,.060,.175)],.0085,br,h); ring('bt',(-.225,-.066,.015),.016,.0055,brass(),h)
    for i in range(12): t=i/11; tube('mn',[(-.12+.16*t,-.0,.205-.10*t),(-.08+.17*t,-.055,.16-.13*t),(-.07+.17*t,-.085,.04-.13*t)],.015,dark,h)
    return (-.98,.76,-.08,1.52),{'head':[h]}
# ---- shelters ----
def tent(v):
    """A shelter tent for a front of 2w by h; `lit`: the light inside."""
    w,h,c=((.46,.80,('#4a3c2a','#8e7852','#16100a')),(.40,.70,('#35404f','#65758c','#0c1016')))[v]; m=cloth('tent%d'%v,*c); D=.62; e=E('t',None,(0,0,0),(0,0,.34)); L=E('L'); le=E('le',L,(0,0,0),(0,0,.34))
    for s in (-1,1):
        grid('sd',lambda u,q,s=s:Vector((s*(w*q**1.12)+.014*math.sin(u*9+q*4)*q,-D+2*D*u,h*(1-q)+.02*math.sin(u*11)*q*(1-q)*2-.05*math.sin(math.pi*u)*(1-q)**2)),40,26,m,e)
        grid('fr',lambda u,q,s=s:Vector((s*(w*q**1.12*(1-u)+(w*.40*q**1.3+.015)*u),-D+.01-.10*u*q-.02*math.sin(u*8)*q,h*(1-q))),16,26,m,e)
        tube('se',[(s*(w*(q/12)**1.12),-D,h*(1-q/12)) for q in range(13)],.010,plain('seam','#8a7a5a','#c9b78c',.9),e); grid('fl',lambda u,q,s=s:Vector((s*(w*.40*q**1.3+.015+.12*u*q),-D-.03-.14*u*q,h*(1-q)*.985)),8,20,m,e); tube('gy',[(s*w*.55,-D+.05,h*.46),(s*(w+.24),-D-.12,.0)],.0055,plain('rope','#7d6236','#cdb082'),e); bar((s*(w+.25),-D-.13,-.03),(s*(w+.21),-D-.10,.09),.014,old('Z'),e)
        [pillow([(s*w*.62,-D+.05+.0,h*.40),(s*w*.62,D-.05,h*.40),(s*.02,D-.05,h*.97),(s*.02,-D+.05,h*.97)],.045,3+v*3+s,.8,e)]; box('pt',(s*w*.45,-D-.018,h*.24),(.13,.008,.12),cloth('ptch','#4e3626','#83604a'),e,(1,1,1),.002,.002,(0,s*.5,0)) if s<0 else None
    for y in (-D,D): [log((s*.05,y,h-.05),(-s*.07,y,h+.15),.016,e,old('Z'),.9,2+s) for s in (-1,1)]
    prism('in',[(-w*.9,0),(w*.9,0),(0,h*.92)],-D+.32,-D+.34,dk(),e)
    for i,(c,k) in enumerate((((.80,.22,.05),.30),((1,.36,.08),.46),((1,.50,.15),.66))): t=NT('tglow%d'%i); t.out((.3,.1,.02,1),.9,emit=c,es=k); f=1-.27*i; prism('gl',[(-w*.95*f,.0),(w*.95*f,.0),(w*.5*f,h*.5*f),(0,h*.98*f),(-w*.5*f,h*.5*f)],-D+.24-.03*i,-D+.25-.03*i,t.m,le,0,0,None if i==0 else 970)
    return (-1.02,1.06,-.30,1.06),{'lit':[L]}
def palisade(v):
    rnd=random.Random(4)
    for i in range(19): x=-2.25+i*.25; h=.56+rnd.random()*.16; b=log((x,rnd.uniform(-.03,.03),-.04),(x+rnd.uniform(-.015,.015),.0,h),.105,None,[old('Z'),OLD('Z')][i%2],.97,i,False); lathe('tip',[(.103,0),(.012,.19)],endgrain(),None,14,loc=(x,0,h-.005)); drift(x-.07,x+.05,-.10,-.02,h+.02,.035,None,i)
    for z in (.18,.44): log((-2.36,-.12,z),(2.36,-.12,z+.01),.028,None,OLD('Z'),.97,z*9)
    for x in (-1.96,1.96): bar((x,-.20,.30),(x,-.20,1.00),.020,old('Z')); [tube('ck',[(x+math.cos(a)*.035,-.20+math.sin(a)*.035,.96),(x+math.cos(a)*.082,-.20+math.sin(a)*.082,1.08)],.0085,bfe()) for a in [TAU*q/7 for q in range(7)]]; [ring('cr',(x,-.20,z),r,.009,bfe(),None,rot=(math.pi/2,0,0)) for z,r in ((.975,.042),(1.075,.080))]
    return (-2.48,2.48,-.06,1.20)
def tower(v):
    """The lookout of a big camp; `lit`: its lamp."""
    for y in (-.24,.24): [log((s*.32,y,-.03),(s*.20,y*.8,1.52),.045,None,old('Z') if y<0 else OLD('Z'),.92,s*3+y) for s in (-1,1)]
    log((-.30,-.24,.30),(.22,-.21,1.05),.024,None,OLD('Z'),.95,4); log((.30,-.25,.30),(-.22,-.22,1.05),.024,None,OLD('Z'),.95,5); [box('fl',(-.30+i*.12,0,1.54),(.115,.66,.04),old('Y'),None,(1,5,1),.004,.007) for i in range(6)]
    for i in range(6):
        for y in (-.30,.30): box('w',(-.29+i*.117,y,1.70),(.112,.03,.28),[old,OLD][i%2]('Z'),None,(1,1,3),.004,.007)
    for s in (-1,1): log((s*.33,-.30,1.52),(s*.33,-.30,2.02),.026,None,old('Z'),.95,7); log((s*.33,.30,1.52),(s*.33,.30,2.02),.026,None,OLD('Z'),.95,8); [box('sw',(s*.34,y,1.70),(.03,.2,.28),OLD('Z'),None,(1,1,3),.004,.007) for y in (-.2,0,.2)]
    for P in (((-.44,-.42,1.94),(.44,-.42,1.94),(.44,0,2.24),(-.44,0,2.24)),((.44,.42,1.94),(-.44,.42,1.94),(-.44,0,2.24),(.44,0,2.24))): shingles(P,5,.11); pillow(P,.055,int(P[0][0]*7)+9)
    icicles((-.42,-.43,1.935),(.42,-.43,1.935),9,3,.10); L=E('L'); box('bk',(0,.30,1.92),(.62,.02,.24),dk())
    for i,(c,k,w) in enumerate((((.80,.24,.05),.34,.60),((1,.38,.09),.50,.40),((1,.56,.18),.80,.20))): t=NT('tw%d'%i); t.out((.3,.1,.02,1),.5,emit=c,es=k); box('gl',(.04,.28-.02*i,1.92),(w,.01,.24),t.m,L,(1,1,1),0,0,idx=980)
    blob([('c',(-.13,.02,1.70),(-.12,.0,2.0),.085,.060),('s',(-.12,-.01,2.045),(.05,.05,.058)),('c',(-.17,0,1.96),(-.20,-.12,1.80),.032,.028)],cloth('watch','#191a20','#3e4048','#050507'),None,.010,4); dome('hat',(-.12,-.01,2.085),.062,plain('hat','#120f0d','#352c26',.9),None,'Z',.45); return (-.56,.56,-.14,2.36),{'lit':[L]}
def gear(v):
    e=E('c',None,(-.12,.04,0),(0,0,.18)); coffer((0,0,0),.40,.32,.28,e); lathe('br',fine([(.02,0),(.085,.01),(.092,.10),(.088,.30),(.085,.33),(.02,.34)],2),cloth('fur','#4c3c2c','#8c745a','#150e08'),e,28,wob=lambda a,q:.008*math.sin(a*9+q*20),loc=(-.17,.0,.375),rot=(0,math.pi/2,0)); [ring('sp',(x,0,.375),.094,.010,plain('brid','#120c08','#3a2819',.5),e,rot=(0,0,math.pi/2)) for x in (-.09,.09)]; drift(-.16,.17,-.06,.06,.462,.03,e,2)
    s=E('sh',None,(.24,-.14,.02),(-.30,.16,.25)); prism('sh',[(math.cos(a)*.135*(1-.45*max(0,-math.sin(a))),.19+math.sin(a)*.19) for a in [TAU*q/28 for q in range(28)]],-.02,.02,plain('shd','#273242','#54657c',.4,6,.08,'#090c12'),s,.002,.010); tube('sr',[(math.cos(a)*.135*(1-.45*max(0,-math.sin(a))),-.024,.19+math.sin(a)*.19) for a in [TAU*q/28 for q in range(28)]],.012,steel(),s,True); dome('bs',(0,-.03,.21),.040,brass(),s,'Y',.6); return (-.50,.50,-.10,.58)
def bench(v): 
    log((-.56,0,.17),(.54,.02,.17),.072,None,old('Z'),.95,4); [log((x,-.10,.0),(x,.12,.02),.055,None,OLD('Z'),.95,x) for x in (-.36,.34)]; drift(-.50,.0,-.03,.06,.236,.03,None,4); return (-.70,.70,-.08,.36)
def tripod(v):
    [log(a,(b,0,.86),.017,None,old('Z'),.85,i) for i,(a,b) in enumerate((((-.34,-.10,0),.03),((.34,-.08,0),-.03),((.02,.30,0),.0)))]; ring('rp',(0,0,.80),.030,.012,plain('rope','#7d6236','#cdb082'),None,rot=(math.pi/2,0,0)); links([(0,-.01,.78),(0,-.01,.56)],.016,bfe()); k=plain('kett','#14161b','#3c434e',.5,8,.08,'#040506')
    lathe('kt',fine([(.03,.30),(.10,.31),(.135,.36),(.135,.42),(.105,.47),(.115,.485),(.10,.485),(.09,.465),(.002,.45)],3),k,None,32); tube('kh',[(-.11,0,.475),(-.07,0,.55),(0,0,.575),(.07,0,.55),(.11,0,.475)],.009,k); return (-.46,.46,-.08,.96)
def hearth(v):
    rnd=random.Random(3); [boulder((math.cos(a)*.27,math.sin(a)*.21,.035),rnd.uniform(.062,.088),i,(1.1,1,.85),i+2,None,st(i)) for i,a in enumerate([TAU*q/13 for q in range(13)])]; b=wood('char','Z',dark='#0a0807',mid='#2c2119',light='#5a4634')
    [log((math.cos(a)*.21,math.sin(a)*.15,.03),(-math.cos(a)*.05,-math.sin(a)*.05,.13),.036,None,b,.9,a) for a in (.3,1.6,2.8,3.9,5.2)]; lathe('as',[(.002,.03),(.12,.02),(.23,.0)],plain('ash','#151313','#38332f',.95),None,26); return (-.42,.42,-.10,.22)
# ---- the finds ----
def shrine(v):
    for i,(w,z,h) in enumerate(((.88,0,.12),(.68,.12,.12))): box('st',(0,0,z+h/2),(w,w*.8,h),st(i),None,(4,3,1),.010,.018); drift(-w*.42,-w*.27,-w*.32,w*.3,z+h,.035,None,i+3); drift(w*.27,w*.42,-w*.32,w*.3,z+h,.035,None,i+7)
    for i in range(4): z=.24+i*.155; w=.40-.017*i; box('sh',(0,0,z+.0775),(w,w*.92,.150),st(i+1),None,(2,2,1),.008,.016)
    box('cn',(0,0,.90),(.52,.50,.075),st(2),None,(3,3,1),.007,.016); hw=.17; s2=st(0)
    for s in (-1,1): [box('jb',(s*(hw+.065),0,.94+.13*i+.063),(.125,.50,.122),st(i+s),None,(1,2,1),.006,.012) for i in range(3)]
    n=5; sp=1.24
    for i in range(n): a0,a1=math.pi*i/n+.012,math.pi*(i+1)/n-.012; P=[(math.cos(a)*r,sp-.0+math.sin(a)*r) for r,A in ((hw,(a0,(a0+a1)/2,a1)),(hw+.10,(a1,(a0+a1)/2,a0))) for a in A]; prism('vs',P[::-1],-.26,.20,st(i),None,.004,.010)
    [box('sp',(s*.255,0,1.40),(.07,.48,.20),st(1),None,(1,2,1),.006,.012) for s in (-1,1)]; box('tp',(0,0,1.515),(.60,.54,.06),st(2),None,(3,3,1),.006,.012)
    grid('in',lambda u,q:(lambda a:Vector((math.cos(a)*(hw+.012),-.16+math.sin(a)*.30,.93+.49*q)))(math.pi*u),20,8,plain('nin','#3a2c1c','#7a5c34',.95,6,.14,'#120c06')); box('nf',(0,-.02,.945),(.36,.42,.03),st(1),None,(2,2,1),.004,.006)
    g=cloth('mad','#16294a','#3f6296','#060b16'); lathe('md',fine([(.085,.95),(.070,1.02),(.050,1.12),(.056,1.17),(.030,1.21)],2),g,None,28,wob=lambda a,q:.006*math.sin(a*8)*(1-q),loc=(0,.02,0)); lathe('vl',fine([(.060,1.12),(.052,1.18),(.044,1.235),(.022,1.27),(.002,1.275)],2),g,None,24,loc=(0,.030,0)); dome('fc',(0,-.012,1.215),.028,plain('skin3','#a8845c','#ecd0a4'),None,'Y',.9); ring('hl',(0,.03,1.215),.066,.0065,gold()); point((.0,-.235,1.13),2.2,(1,.70,.38),.03); point((.10,-.30,1.30),1.6,(1,.74,.46),.04)
    for x,h in ((-.07,.11),(0,.15),(.07,.09)): candle((x,-.19,.96),.019,h)
    rb=cloth('rib','#5c1217','#a92f35','#1e0508'); [tube('rb',[(-.200,-.165,.64),(-.10,-.195,.605),(.0,-.200,.60),(.10,-.195,.605),(.200,-.165,.64)],.013,rb)]; [grid('rt',lambda u,q,x=x,d=d:Vector((x+.030*u+d*q+.010*math.sin(q*7),-.21-.01*math.sin(q*9),.61-.19*q)),4,12,rb) for x,d in ((.07,.03),(.10,.08))]
    P=[(-.47,-.42),(.47,-.42),(.47,.42),(-.47,.42)]; z0,z1=1.53,1.96
    for i in (3,1,0): a,b=P[i],P[(i+1)%4]; F=((*a,z0),(*b,z0),(b[0]*.03,b[1]*.03,z1),(a[0]*.03,a[1]*.03,z1)); shingles(F,6,.10,None,None,i+2); pillow([(Vector(F[0])*.96+Vector(F[3])*.04),(Vector(F[1])*.96+Vector(F[2])*.04),F[2],F[3]],.055,i*4+3)
    dome('kn',(0,0,1.98),.045,snow(),None,'Y',1,90); icicles((-.46,-.43,1.52),(.46,-.43,1.52),11,4,.12); f=bfe(); bar((0,0,1.95),(0,0,2.24),.016,f); bar((-.11,0,2.14),(.11,0,2.14),.014,f); [ring('cu',(s*.125,0,2.115),.028,.009,f,None,a0=math.pi*.5-s*.6,a1=math.pi*2*.98) for s in (-1,1)]; [dome('kb',p,.020,f,None,'Y',1) for p in ((0,0,2.25),)]; return (-.66,.66,-.18,2.34)
def well(v):
    """`bucket` hangs from (0,1.22)."""
    n=15
    for r in range(4):
        for i in range(n):
            a=TAU*(i+.5*(r%2))/n
            if math.sin(a)>.55: continue
            e=E('bs',None,(math.cos(a)*.50,math.sin(a)*.50,.09+r*.185),(0,0,a+math.pi/2)); box('b',(0,0,0),(.205,.17,.176),st(i*3+r*2),e,(2,2,2),.011,.020)
    for i in range(9): a=TAU*(i+.3)/9; e=E('cs',None,(math.cos(a)*.51,math.sin(a)*.51,.79),(0,0,a+math.pi/2)); box('c',(0,0,0),(.375,.25,.085),st(i+1),e,(3,2,1),.008,.016); (cap((math.cos(a)*.51,math.sin(a)*.51,.79,.36,.23,.085,0,0,a+math.pi/2),.05,i) if i%4 else None)
    lathe('dk',[(.40,.50),(.42,.82)],dk(),None,30); lathe('wt',[(.002,.52),(.41,.52)],dk(),None,30)
    for s in (-1,1): box('ps',(s*.44,.0,1.20),(.115,.115,.86),old('Z'),None,(1,1,6),.006,.014); box('br',(s*.44,-.20,1.52),(.07,.07,.36),OLD('Z'),None,(1,1,2),.004,.01,(.75,0,0))
    log((-.52,0,1.27),(.56,0,1.27),.070,None,old('Z'),.98,3); rp=plain('ropei','#7a7466','#c8ccd0',.7,30,.04,'#26241e'); [ring('rp',(-.13+i*.036,0,1.27),.082,.017,rp,None,rot=(0,0,math.pi/2-.05)) for i in range(8)]; tube('ck',[(.56,0,1.27),(.66,0,1.27),(.67,-.01,1.25),(.67,-.02,1.13),(.69,-.02,1.11),(.78,-.02,1.11)],.018,bfe())
    b=E('bucket'); bar((0,-.075,1.24),(0,-.075,.99),.012,rp,b); [box('sv',(math.cos(a)*.118,-.075+math.sin(a)*.118,.875),(.052,.018,.21),old('Z'),b,(1,1,2),.002,.004,(0,0,a+math.pi/2)) for a in [TAU*q/14 for q in range(14)]]; [ring('hp',(0,-.075,z),.127,.009,bfe(),b,rot=(math.pi/2,0,0)) for z in (.81,.94)]; ring('bl',(0,-.075,.975),.118,.007,bfe(),b,a0=0,a1=math.pi,sz=.6); dome('bi',(0,-.075,.978),.105,iceM(),b,'Z',.25); [lathe('ic',[(.002,-.09*k),(.012,.01)],iceM(),b,8,loc=(x,-.18,.775)) for x,k in ((-.06,1),(.0,.6),(.05,.9))]
    for F,q in ((((-.74,-.47,1.56),(.74,-.47,1.56),(.70,0,2.06),(-.70,0,2.06)),1),(((.74,.47,1.56),(-.74,.47,1.56),(-.70,0,2.06),(.70,0,2.06)),2)): shingles(F,7,.115,None,None,q+4); pillow([Vector(F[0])*.97+Vector(F[3])*.03,Vector(F[1])*.97+Vector(F[2])*.03,F[2],F[3]],.075,q*5)
    for s in (-1,1): [log((s*.66,y,1.56),(s*.66,0,2.05),.030,None,old('Z'),.95,s+y) for y in (-.44,.44)]
    log((-.76,0,2.06),(.76,0,2.06),.030,None,old('Z'),.98,6); drift(-.72,.72,-.09,.09,2.075,.06,None,8); icicles((-.72,-.48,1.545),(.72,-.48,1.545),16,6,.15); return (-.92,.92,-.18,2.24),{'bucket':[b]}
def shelter(v):
    """A lean-to of poles and boughs, open to the viewer; the fire before it is the game's."""
    lo,hi=(-1.06,.02),(.40,1.26); D=.55
    for y in (-D,-.18,.2,D): log((lo[0]-.02,y,lo[1]),(hi[0]+.10,y,hi[1]+.10),.030,None,old('Z') if y<0 else OLD('Z'),.9,y*9)
    for y in (-D+.04,D): log((.34,y,-.03),(.32,y,1.16),.045,None,old('Z'),.92,y*3); [log((.32,y,1.14),(.32+s*.10,y,1.33),.026,None,old('Z'),.8,s) for s in (-1,1)]
    log((.33,-D-.10,1.20),(.33,D+.08,1.20),.034,None,old('Z'),.95,5); rnd=random.Random(5)
    for r in range(7):
        for i in range(8):
            t=r/6.6; y=-D-.08+(2*D+.1)*i/7+rnd.uniform(-.04,.04); a=Vector((lo[0]+(hi[0]-lo[0])*(t+.22),y,lo[1]+(hi[1]-lo[1])*(t+.22)+.075+.02*rnd.random())); b=Vector((lo[0]+(hi[0]-lo[0])*(t-.05)-.05,y+rnd.uniform(-.08,.08),max(.03,lo[1]+(hi[1]-lo[1])*(t-.05)+.05))); spruce(a,b,.17,16,r*9+i,None,r+i,.2)
    pillow([(lo[0]-.02,-D-.05,lo[1]+.12),(lo[0]-.02,D,lo[1]+.12),(hi[0]+.04,D,hi[1]+.12),(hi[0]+.04,-D-.05,hi[1]+.12)],.085,4,1.0,None,40,50)
    prism('bk',[(-1.0,.0),(.34,.0),(.34,1.12)],D-.05,D,plain('bkh','#0b0d0e','#1f241f',1)); [log((-.78+i*.125+r*.06,-.30,.06+r*.105),(-.76+i*.125+r*.06,.30,.06+r*.105),.056,None,old('Z'),.95,i+r*4) for r in range(3) for i in range(4-r)]
    lathe('rl',fine([(.02,0),(.085,.01),(.092,.2),(.088,.46),(.085,.49),(.02,.50)],2),cloth('roll','#4a3a2a','#856c4c','#140e08'),None,28,wob=lambda a,q:.007*math.sin(a*9+q*20),loc=(-.30,-.26,.092),rot=(0,math.pi/2,0)); [ring('sp',(x,-.26,.092),.096,.010,plain('brid','#120c08','#3a2819',.5),None,rot=(0,0,math.pi/2)) for x in (-.17,.07)]
    fur=cloth('pelt','#4e3622','#94714a','#160e07'); grid('pl',lambda u,q:Vector((.10+(u-.5)*(.18+.05*math.sin(q*6))*(1-.5*(q>.86)),-D+.02+.01*math.sin(u*9),.98-.44*q+.03*abs(math.sin(u*7))*(q>.9))),14,16,fur); litter((-.05,-.12,0),.40,.26,.05,160,3); point((.42,-1.05,.42),60,(1,.62,.32),.18); return (-1.36,.70,-.16,1.62)
def cairn(v):
    s=st(2); sl=lambda c,d,r,m,sd:box('sl',c,d,m,None,(5,3,5),.050,.050,r,None,sd)
    box('sl',(-.25,.05,.58),(.37,.22,1.18),s,None,(4,2,7),.022,.045,(.04,-.03,.10),None,3); prism('tp',[(-.43,1.12),(-.07,1.13),(-.10,1.22),(-.20,1.28),(-.33,1.27),(-.41,1.21)],-.05,.15,s,None,.012,.03); f=lambda x,z:(-.25+x,-.075,.58+z)
    k=plain('cut','#0c0e12','#1b1f27',1); g=E('ins',None,(-.25,.05,.58),(.04,-.03,.10)); I=lambda a,b:bar((a[0]+.25,-.113,a[1]-.58),(b[0]+.25,-.113,b[1]-.58),.012,k,g); [I(*q) for q in (((-.265,.98),(-.275,.74)),((-.345,.905),(-.19,.90)),((-.34,.62),(-.345,.48)),((-.29,.62),(-.255,.48)),((-.255,.48),(-.215,.62)))]
    sl((.36,.02,.36),(.80,.26,.30),(.05,-.62,.12),st(0),5); sl((.40,.0,.74),(.40,.28,.24),(.1,-.35,-.2),st(1),7); [boulder(p,r,i,s,i+3,None,st(i)) for i,(p,r,s) in enumerate((((-.74,-.02,.16),.25,(1.05,.8,.72)),((.80,-.12,.08),.14,(1,1,.8)),((1.03,-.05,.06),.10,(1,1,.8)),((-.40,-.24,.07),.13,(1.1,.8,.7)),((.10,-.22,.06),.10,(1,1,.8)),((-.10,.10,.10),.17,(1.2,.8,.8)),((.02,-.10,.07),.12,(1.1,1,.7))))]
    for b,t in (((-.25,.05,.64,.26,.18,1.26,.04,-.03,.10),.05),((.36,.02,.36,.78,.24,.30,.05,-.62,.12),.05),((.40,.0,.74,.38,.26,.24,.1,-.35,-.2),.05),((-.74,-.02,.15,.32,.24,.32,.05,.05,.3),.05)): cap(b,t,int(b[0]*9)+3)
    box('dk',(.70,.12,.22),(.40,.10,.40),dk(),None); le=plain('strap','#2a180c','#6e4826',.6,8,.05,'#0a0503'); grid('sr',lambda u,q:Vector((.56+.22*u,-.10+.02*math.sin(u*5),.16+.13*u-.05*u*u+.055*q)),12,3,le); tube('bk',[(.70,-.115,.24),(.77,-.115,.25),(.765,-.115,.32),(.695,-.115,.31)],.009,brass(),None,True); return (-1.10,1.18,-.18,1.40)
def cart(v):
    e=E('c',None,(-.02,.02,.0),(0,.07,.22)); D=.36
    for s in (-1,1):
        for i in range(2): box('sd',(-.10,s*D,.55+i*.155),(1.42,.04,.148),[old,OLD][i%2](),e,(9,1,1),.005,.010)
        for x in (-.76,-.10,.56): box('ps',(x,s*(D+.03),.62),(.06,.05,.46),old('Z'),e,(1,1,3),.004,.008)
    for x in (-.80,.60): [box('en',(x,0,.55+i*.155),(.04,D*2,.148),old('Y'),e,(1,5,1),.005,.010) for i in range(2)]
    for i in range(5): box('fl',(-.10,-D+.07+i*.145,.47),(1.40,.14,.035),OLD(),e,(8,1,1),.004,.006)
    cv=cloth('canv','#5e584a','#a39b84','#1a1812'); f=lambda u,q:(lambda a:Vector((-.86+1.54*u,-math.cos(a)*(D+.07)*(1+.02*math.sin(u*25)),.74+math.sin(a)**.72*(.36+.09*math.sin(u*9+1)+.05*N(u*5,q*3))*(1-.30*abs(2*u-1)**5) if 0<a<math.pi else .74)))(q*math.pi); grid('cv',f,60,30,cv,e); [grid('ce',lambda u,q,w=w:Vector((f(w,q).x,f(w,q).y*u,.74+(f(w,q).z-.74)*u)),8,20,cv,e) for w in (0,1)]
    rp=plain('rope','#7d6236','#cdb082'); [tube('rp',[f(u,q/20)+Vector((0,0,.010)) if 0<q<20 else Vector((-.86+1.54*u,-(D+.09) if q==0 else D+.09,.62)) for q in range(21)],.012,rp,e) for u in (.18,.46,.76)]; grid('snow',lambda u,q:f(.05+.88*u,.30+.42*q)+Vector((0,0,.055*max(-.5,min(1,1.5*(1-max(abs(2*u-1)**6,abs(2*q-1)**4))+.7*N(u*7,q*3,5)-.25)))),70,20,snow(),e,idx=90)
    c=E('sc',e,(-.45,-D-.14,.50)); coffer((0,0,0),.32,.20,.26,c)
    for s in (-1,1): cwheel(.31,12,E('w',e,(-.10,s*(D+.11),.32)))
    bar((-.10,-.5,.32),(-.10,.5,.32),.030,bfe(),e); [log((.55,s*.30,.52),(1.26,s*.25,.10),.030,e,old('Z'),.9,s) for s in (-1,1)]; bar((1.20,-.26,.14),(1.20,.26,.14),.020,old('Y'),e)
    keg((-1.04,-.30,.19),.62,(math.pi/2,0,1.25)); drift(-1.16,-.90,-.44,-.16,.375,.04,None,3); sack((.80,-.42,0),.17,.30,None,1.0,0); rnd=random.Random(3); [dome('gr',(.95+rnd.random()*.26,-.52+rnd.random()*.14,.008),.012,plain('grain','#a68c50','#ecd9a0'),None,'Z',.5) for _ in range(30)]
    [tube('rt',p,r,plain('root','#120d0a','#33261b',.9),None) for p,r in (([(.62,-.2,0),(.86,-.25,.13),(1.22,-.2,.04),(1.38,-.18,-.02)],.032),([(.72,.1,0),(1.0,.05,.10),(1.3,.1,-.02)],.026))]; return (-1.42,1.46,-.20,1.34)
def gibbet(v):
    """`cage` hangs from (.44,1.70)."""
    box('ps',(-.30,0,.90),(.135,.135,1.84),old('Z'),None,(1,1,12),.007,.016); box('ar',(.11,-.0,1.72),(.98,.115,.115),old(),None,(8,1,1),.006,.014); bq=E('bq',None,(-.13,0,1.56),(0,.75,0)); box('br',(0,0,0),(.075,.08,.50),OLD('Z'),bq,(1,1,3),.005,.010); drift(-.36,.58,-.05,.05,1.782,.055,None,4); drift(-.355,-.245,-.055,.055,1.825,.04,None,6)
    [boulder((x,y,z),r,i,(1,1,.9),i+3,None,st(i)) for i,(x,y,z,r) in enumerate(((-.48,-.06,.09,.16),(-.14,-.08,.08,.15),(-.32,-.17,.10,.16),(-.52,.12,.08,.14),(-.12,.12,.07,.13)))]; [drift(x-.09,x+.07,y-.06,y+.06,z,.04,None,i) for i,(x,y,z) in enumerate(((-.48,-.06,.20),(-.14,-.08,.18),(-.32,-.17,.21)))]
    e=E('bd',None,(-.30,-.10,1.12),(0,.06,0)); box('bd',(0,0,0),(.46,.03,.20),old(),e,(4,1,1),.006,.008); k=plain('burn','#0b0806','#1c140e',1); T=[((-.13,.06),(-.13,-.06)),((-.17,.025),(-.09,.025))]+[((.0+i*.045,.05),(.0+i*.045,-.05)) for i in range(4)]+[((-.03,-.03),(.17,.035))]; [bar((a[0],-.018,a[1]),(b[0],-.018,b[1]),.0085,k,e) for a,b in T]; [dome('nl',(x,-.02,.07),.010,bfe(),e) for x in (-.20,.20)]
    ring('hr',(.44,0,1.66),.030,.009,bfe()); crow((.12,-.0,1.80),.95,1); c=E('cage'); ce=E('ci',c,(.44,0,1.62)); point((.30,-.62,1.20),16,(1,.80,.58),.10); links([(0,0,0),(0,0,-.22)],.020,bfe(),ce); R=.20
    for q in range(10): a=TAU*(q+.5)/10; x,y=math.cos(a)*R,math.sin(a)*R; tube('br',[(0,0,-.22),(x*.55,y*.55,-.26),(x,y,-.40),(x,y,-.78),(x*.6,y*.6,-.90),(0,0,-.93)],.0125,bfe(),ce)
    [ring('hp',(0,0,z),r,.014,bfe(),ce,rot=(math.pi/2,0,0)) for z,r in ((-.40,R),(-.58,R),(-.78,R))]; b=bone(); n=len(bpy.data.objects); skull((-.03,-.06,-.50),.070); [setattr(o,'parent',ce) for o in list(bpy.data.objects)[n:]]
    [tube('rb',[(math.cos(a)*(.085-.006*i),math.sin(a)*.065,-.555-i*.038) for a in [TAU*q/14 for q in range(15)]],.0085,b,ce) for i in range(5)]; [bar(p,q,.013,b,ce) for p,q in (((-.09,-.02,-.54),(-.13,-.08,-.72)),((.08,-.02,-.55),(.12,-.09,-.73)),((-.04,0,-.75),(-.09,-.10,-.80)),((.04,0,-.75),(.10,-.10,-.82)))]; grid('rg',lambda u,q:Vector((-.10+.20*u,-.085-.02*math.sin(u*9),-.60-.17*q*(1-.4*abs(math.sin(u*9))))),14,10,cloth('ragc','#1d1c20','#3b3a40','#060608'),ce); drift(-.10,.10,-.09,.09,-.262,.035,ce,3); return (-.86,.86,-.14,2.10),{'cage':[c]}
def kiln(v):
    sod=lambda q:plain('sod%d'%(q%3),*(('#2b2118','#5e4a34'),('#221a13','#4c3b2a'),('#352a1c','#6c563a'))[q%3],rough=.95,scale=9,aod=.10,shade='#0a0705'); rnd=random.Random(5); S=lambda a,t:Vector((math.cos(a)*math.cos(t)*.92,math.sin(a)*math.cos(t)*.60,math.sin(t)**.85*.82))
    lathe('cr',fine([(.92,0),(.90,.18),(.78,.42),(.55,.64),(.26,.78),(.002,.80)],3),sod(1),None,60,wob=lambda a,q:.03*N(math.cos(a)*3,math.sin(a)*3,q*4)).scale=(1,.66,1)
    for i in range(150): a=-math.pi*rnd.random(); t=rnd.random()**.8*1.45; p=S(a,t); boulder(p*.985,rnd.uniform(.075,.125),i,(1.35,.8,.55),i,None,sod(i))
    f=[(-.44,.30),(-.12,.58),(.22,.52),(.48,.24),(.02,.78)]
    def onto(x,z): t=math.asin(min(1,(z/.82)**(1/.85))); c=math.cos(t); u=max(-1,min(1,x/.92/max(c,.05))); return S(-math.acos(u),t)
    h=NT('hot'); h.out((.6,.16,.03,1),.9,emit=(1,.24,.04),es=1.1); [(lambda p:(ring('vr',(p.x,p.y-.075,p.z),.052,.026,sod(0)),dome('vh',(p.x,p.y-.075,p.z),.046,dk(),None,'Y',.35),dome('vg',(p.x,p.y-.088,p.z),.024,h.m,None,'Y',.35)))(onto(*q)) for q in f]
    for i in range(12): a=-math.pi*(i+.5)/12; boulder((math.cos(a)*.98,math.sin(a)*.66,.07),rnd.uniform(.10,.14),i,(1.1,.9,.85),i+9,None,st(i))
    for x,z,w in ((-.50,.62,.34),(.34,.68,.28),(-.70,.30,.2),(.66,.34,.22),(-.18,.80,.22)): p=onto(x,z-.02); pillow([(p.x-w*.6,p.y-.09,p.z-.05),(p.x+w*.6,p.y-.09,p.z-.05),(p.x+w*.5,p.y+.12,p.z+.09),(p.x-w*.5,p.y+.12,p.z+.09)],.05,int(x*20),1.0,None,24,14)
    straws(70,lambda i:(lambda p:[p,p+Vector((rnd.gauss(0,.03),-.03,.07+.06*rnd.random()))])(S(-math.pi*(.1+.8*rnd.random()),rnd.random()*1.3)),1,.0045); log((-1.16,-.30,.0),(-.70,-.30,.98),.020,None,old('Z'),.9,2); e=E('rk',None,(-.69,-.30,1.0),(0,1.12,0)); box('rh',(0,0,.0),(.05,.05,.26),old('Z'),e,(1,1,2),.003,.006); [bar((0,0,-.11+i*.055),(.09,0,-.11+i*.055),.009,old('X'),e) for i in range(5)]
    [log((1.02+i*.14+r*.07,-.30,.065+r*.12),(1.02+i*.14+r*.07,.16,.065+r*.12),.063,None,old('Z'),.98,i+r*5) for r in range(3) for i in range(4-r)]; drift(1.10,1.40,-.24,.12,.375,.045,None,5); return (-1.30,1.62,-.20,1.16)
def woodpile(v):
    rnd=random.Random(4); R=.118; rg=plain('ring','#5e3d20','#8a6238',.9)
    for r in range(5):
        for i in range(6-r):
            x=-1.0+R+i*R*2.03+r*R+rnd.uniform(-.015,.015); z=R+r*R*1.74; y0=-.34+rnd.uniform(-.04,.04); o=log((x,y0,z),(x+rnd.uniform(-.02,.02),.30,z),R*rnd.uniform(.94,1.0),None,wood('bark','Z',dark='#150e09',mid='#3d2b1d',light='#6d5038',frost=.2),1,r*9+i); I=900+r*10+i; lathe('ed',[(.002,0),(R*.82,0),(R*.82,.01),(.002,.01)],endgrain(),None,20,I,loc=(x,y0-.006,z),rot=(math.pi/2,0,0)); [ring('rg',(x+.006,y0-.018,z+.004),R*k,.0045,rg,None,idx=I) for k in (.28,.54)]; a=rnd.random()*TAU; bar((x,y0-.018,z),(x+math.cos(a)*R*.75,y0-.018,z+math.sin(a)*R*.75),.0045,plain('crk','#24140a','#3c2616',1)).pass_index=I
    for x in (-1.13,.42): log((x,-.10,-.03),(x,-.08,1.06),.042,None,old('Z'),.92,x*3)
    for i in range(2): x=-1.0+R+i*R*2+4*R; drift(x-.10,x+.10,-.34,.28,R+4*R*1.74+R*.80,.055,None,i+2)
    for r in range(4): [drift(x-.06,x+.05,-.33,-.05,z,.04,None,r+q) for x,z,q in ((-1.0+R+r*R-.05,R+r*R*1.74+R*.72,1),(-1.0+R+(5-r)*R*2.03+r*R+.05,R+r*R*1.74+R*.72,5))]
    tube('bw',[(-1.14,-.17,.98),(-1.30,-.17,.92),(-1.40,-.17,.74),(-1.375,-.17,.54)],.020,wood('haft','Z',dark='#3a2412',mid='#8a6238',light='#c39a62')); prism('sw',[(-1.150,.97),(-1.385,.545),(-1.360,.533),(-1.125,.955)][::-1],-.172,-.166,steel(),None,0,0)
    log((.90,0,0),(.90,.0,.37),.255,None,wood('bark','Z',dark='#150e09',mid='#3d2b1d',light='#6d5038',frost=.2),.93,8); lathe('et',[(.002,.004),(.225,.004),(.002,.0041)],endgrain(),None,30,950,loc=(.90,0,.372)); [lathe('er',[(k,.006),(k+.008,.007)],rg,None,30,950,loc=(.90,0,.372)) for k in (.07,.14,.19)]
    ax=E('ax',None,(.84,-.05,.40),(0,.60,0)); lathe('ah',[(.020,0),(.018,.3),(.022,.62),(.028,.66)],wood('haft','Z',dark='#3a2412',mid='#8a6238',light='#c39a62'),ax,12); prism('hd',[(-.17,-.085),(-.02,-.045),(.06,-.045),(.06,.045),(-.02,.040),(-.17,.055)],-.026,.026,steel(),ax,.002,.010); drift(.95,1.10,-.10,.12,.378,.035,None,9); [box('ch',(.55+rnd.random()*.8,-.36-rnd.random()*.16,.012),(.05,.03,.012),endgrain(),None,(1,1,1),.003,.002,(0,0,rnd.random()*3)) for _ in range(10)]; return (-1.52,1.32,-.18,1.18)
def highseat(v):
    for y,m in ((.26,OLD),(-.26,old)): [log((s*.46+.04,y*1.25,-.03),(s*.33+.04,y,1.20),.045,None,m('Z'),.9,s*2+y) for s in (-1,1)]
    log((-.40,-.32,.30),(.46,-.28,.86),.024,None,OLD('Z'),.95,3); log((.48,-.32,.30),(-.36,-.28,.86),.024,None,OLD('Z'),.95,4); [box('fl',(-.40+i*.126,0,1.20),(.120,.74,.045),old('Y'),None,(1,5,1),.005,.008) for i in range(8)]; log((-.52,-.37,1.17),(.60,-.37,1.17),.035,None,old('Z'),.97,6)
    for i in range(8): x=-.36+i*.114; [box('w',(x,-.31,z),(.109,.035,h),[old,OLD][(i*3)%2]('Z'),None,(1,1,2),.005,.008) for z,h in ((1.32,.20),(1.60,.10))] if 0<i<7 else box('w',(x,-.31,1.435),(.109,.035,.43),old('Z'),None,(1,1,3),.005,.008)
    box('in',(.04,.10,1.45),(.80,.03,.44),dk()); [box('sd',(s*.44+.04,-.02,1.435),(.035,.60,.43),OLD('Z'),None,(1,4,2),.005,.008) for s in (-1,1)]
    F=((-.54,-.46,1.63),(.66,-.46,1.71),(.66,.42,1.79),(-.54,.42,1.71)); shingles(F,5,.14,None,None,3); pillow(F,.075,5); icicles((-.50,-.47,1.625),(.62,-.47,1.70),10,7,.12); log((-.48,-.40,1.36),(.60,-.40,1.36),.020,None,old('Z'),.97,8)
    b=bone(); prism('sk',[(-.02,1.41),(.10,1.41),(.075,1.28),(.055,1.255),(.025,1.255),(.005,1.28)][::-1],-.47,-.42,b,None,.003,.012); [dome('ey',(.04+s*.030,-.472,1.365),.014,dk(),None,'Y',.4) for s in (-1,1)]
    for s in (-1,1): [tube('an',[(.04+s*x,-.44+y,z) for x,y,z in P],r,b) for P,r in (([(.03,0,1.40),(.10,-.01,1.49),(.115,-.03,1.60),(.085,-.04,1.70)],.014),([(.08,-.01,1.47),(.155,-.03,1.53)],.011),([(.113,-.03,1.59),(.165,-.05,1.66)],.010))]
    for x in (-.92,-.74): log((x,-.50,-.02),(x+.36,-.38,1.28),.026,None,old('Z'),.93,x*7)
    for i in range(1,9): f=i/9; a=(-.92+.36*f,-.52+.12*f,1.28*f); (log(a,(a[0]+.19,a[1],a[2]),.017,None,old('Z'),.95,i,False) if i!=4 else log((a[0]+.13,a[1],a[2]-.02),(a[0]+.19,a[1],a[2]),.017,None,old('Z'),.95,i)); 
    return (-1.12,.94,-.16,1.94)
def bell(v):
    """`bell` with its rope hangs from (0,1.48)."""
    for s in (-1,1):
        box('ft',(s*.56,0,.08),(.34,.36,.17),st(s+1),None,(2,2,1),.010,.022); drift(s*.56-.16,s*.56-.07,-.16,.16,.165,.035,None,s+3); drift(s*.56+.07,s*.56+.16,-.16,.16,.165,.035,None,s+5); box('ps',(s*.56,0,.86),(.125,.125,1.42),old('Z'),None,(1,1,9),.007,.015); e=E('bq',None,(s*.40,0,1.24),(0,s*-.60,0)); box('br',(0,0,0),(.065,.07,.56),OLD('Z'),e,(1,1,3),.004,.010); box('sp',(s*.56,0,1.42),(.145,.145,.05),bfe(),None,(1,1,1),.003,.006)
    box('yk',(0,0,1.555),(1.44,.13,.13),old(),None,(10,1,1),.007,.016); box('sp',(0,0,1.555),(.19,.15,.15),bfe(),None,(1,1,1),.003,.008); drift(-.70,.70,-.06,.06,1.625,.075,None,4); icicles((-.62,-.05,1.49),(.62,-.05,1.49),12,5,.12)
    b=E('bell'); e=E('be',b,(0,0,1.36)); m=metal('bronze','#4a3010','#a5762c','#f0cd7c',.30,.35); bar((0,0,.13),(0,0,-.02),.018,bfe(),e); lathe('bl',fine([(.06,-.02),(.115,-.045),(.150,-.13),(.170,-.27),(.200,-.42),(.262,-.52),(.340,-.585),(.325,-.605),(.25,-.55),(.002,-.50)],3)[::-1],m,e,48); [ring('bd',(0,0,z),r,.0085,m,e,rot=(math.pi/2,0,0)) for z,r in ((-.10,.143),(-.125,.150),(-.45,.222),(-.475,.236),(-.565,.315))]
    dome('cl',(0,0,-.645),.062,bfe(),e,'Y',1); bar((0,0,-.5),(0,0,-.64),.016,bfe(),e); icicles((-.26,-.20,-.59),(.26,-.20,-.59),7,9,.10,e); drift(-.09,.09,-.08,.08,-.035,.035,e,6); m2=metal('bronz2','#2c1c08','#6a4a1a','#a87c34'); [box('lt',(-.10+i*.033,-.165-.0,-.235),(.017,.02,.030),m2,e,(1,1,1),0,.002) for i in range(7)]
    rp=plain('rope','#6d552f','#c6a673',.9,30,.05,'#20160a'); tube('rp',[(x,-.10,z) for x,z in fine([(.16,.02),(.40,-.26),(.47,-.60),(.40,-.94),(.34,-1.12),(.40,-1.25)],5)],.021,rp,e); dome('kn',(.365,-.10,-1.03),.040,rp,e,'Y',1); [tube('fr',[(.40,-.10,-1.24),(.40+.008*(i-2),-.10,-1.29),(.40+.016*(i-2),-.10,-1.33)],.006,rp,e) for i in range(5)]
    return (-.90,.90,-.16,1.80),{'bell':[b]}
def scarecrow(v):
    """`crow` sits at (.42,1.18)."""
    log((0,.02,-.03),(0,.02,1.80),.045,None,old('Z'),.95,3); log((-.66,.0,1.18),(.66,.0,1.19),.036,None,old('Z'),.95,5); ct=cloth('coat','#2e2326','#6a5250','#0c0809')
    def body(u,q): a=u*TAU; r=.215+.12*q**1.2+.020*math.sin(a*7+1)*q+.008*math.sin(a*15)*q; sh=1 if q>.10 else .50+5*q; hem=.10*abs(math.sin(a*4.5))*(q>.93); return Vector((math.cos(a)*r*sh*1.02,math.sin(a)*r*sh*.70,1.27-.78*q+hem))
    grid('ct',body,96,44,ct); [grid('sl',lambda u,q,s=s:(lambda a,x:Vector((s*x,math.sin(a)*(.085+.02*math.sin(x*22)),1.185+math.cos(a)*(.085+.012*math.sin(x*19))-.05*q*(1+math.cos(a+math.pi)))))(u*TAU,.14+.42*q),30,18,ct) for s in (-1,1)]
    tube('pl',[body(.75+.012*0,q/20)+Vector((0,-.012,0)) for q in range(2,20)],.009,cloth('coat2','#1a1315','#3a2c2d')); [dome('bt',body(.735,q)+Vector((0,-.012,0)),.020,brass(),None,'Y',.6) for q in (.22,.38,.54)]; p=body(.81,.52); box('pt',(p.x,p.y-.012,p.z),(.14,.010,.13),cloth('ptch2','#5a2c20','#9a5640'),None,(1,1,1),.002,.002,(0,.1,.35))
    rd=cloth('scarf','#521418','#9c3034','#1a0506'); lathe('sc',fine([(.13,1.20),(.175,1.225),(.17,1.275),(.12,1.30)],3),rd,None,30,wob=lambda a,q:.012*math.sin(a*6)).scale=(1,.85,1); grid('sf',lambda u,q:Vector((.07+.085*u+.05*q,-.165-.05*math.sin(q*3)-.01*math.sin(u*7),1.25-.36*q+.03*abs(math.sin(u*10))*(q>.95))),8,18,rd)
    sk=plain('sackh','#7a6340','#c9ab78',.95,16,.06,'#251a0e'); lathe('hd',fine([(.06,1.27),(.115,1.30),(.175,1.38),(.185,1.47),(.155,1.56),(.08,1.62),(.002,1.63)],3),sk,None,34,wob=lambda a,q:.007*math.sin(a*9+q*8)).scale=(1,.92,1); k=plain('stit','#0d0907','#1d1510',1)
    for s in (-1,1): [bar((s*.068-.033*q,-.171,1.505),(s*.068+.033*q,-.176,1.440),.0095,k) for q in (-1,1)]
    tube('mt',[(-.095,-.150,1.365),(-.05,-.168,1.348),(0,-.173,1.345),(.05,-.168,1.348),(.095,-.150,1.365)],.0075,k); [bar((x,-.176+abs(x)*.12,1.375),(x+.004,-.172+abs(x)*.12,1.318),.0065,k) for x in (-.075,-.045,-.015,.015,.045,.075)]
    ht=cloth('hat','#171310','#3e342b','#050404'); h=E('ht',None,(0,0,1.575),(.04,-.07,0)); lathe('hb',fine([(.13,.0),(.25,-.012),(.335,.0),(.330,.014),(.24,.008),(.13,.025)],2),ht,h,46,wob=lambda a,q:.012*math.sin(a*3+1)); lathe('hc',fine([(.165,.0),(.155,.10),(.135,.24),(.125,.285),(.002,.27)],3),ht,h,34,wob=lambda a,q:.008*math.sin(a*2+q*5)); lathe('hn',[(.168,.02),(.166,.065),(.160,.065),(.160,.02)],rd,h,34); drift(-.10,.10,-.09,.09,.270,.05,h,3); drift(-.32,-.17,-.10,.08,.012,.035,h,5)
    for s in (-1,1): straws(24,lambda i,s=s:(lambda z,y:[(s*.60,y*.5,1.185+z*.3),(s*(.78+.10*random.random()),y,1.18+z+.02)])(random.uniform(-.13,.10),random.uniform(-.07,.07)),1,.0075); drift(s*.36-.18,s*.36+.18,-.05,.05,1.262,.040,None,s+8)
    straws(34,lambda i:(lambda x:[(x,-.10*math.cos(x*3),.62),(x*1.05+random.uniform(-.03,.03),-.12,.40+.08*random.random())])(random.uniform(-.24,.24)),1,.0075); straws(10,lambda i:[(-.08+.016*i,-.13,1.30),(-.09+.019*i,-.17,1.22+.02*random.random())],1,.007); c=E('crow'); crow((.40,-.0,1.235),.92,1,c); return (-1.00,1.00,-.14,2.00),{'crow':[c]}
def icehole(v):
    rnd=random.Random(6); lathe('sh',[(.002,-.07),(1.20,-.07),(1.24,-.035),(1.19,.0),(.002,.0)],plain('icesh','#3f6a8c','#a9cce4',.12,2.2,.05,'#173048'),None,70,wob=lambda a,q:.04*N(math.cos(a)*2.5,math.sin(a)*2.5)*(q>.15)).scale=(1,.86,1); cr=plain('crk2','#b8d8ec','#eef8ff',.3)
    for i in range(16): a=rnd.random()*TAU; r=.3+.7*rnd.random(); x,y=math.cos(a)*r*1.1,math.sin(a)*r*.9; P=[(x,y,.002)]; [P.append((P[-1][0]+rnd.uniform(-.14,.14),P[-1][1]+rnd.uniform(-.09,.09),.002)) for _ in range(4)]; tube('cr',P,.0045,cr,idx=960)
    h=(-.10,-.02); lathe('rm',[(.27,.004),(.31,.035),(.25,.045),(.21,.004)],plain('slush','#9fc4dc','#e6f4fc',.4,12),None,30,wob=lambda a,q:.022*math.sin(a*5)+.015*math.sin(a*11),loc=(*h,0)).scale=(1,.9,1); lathe('hl',[(.002,.006),(.225,.006),(.002,.0061)],plain('blackw','#01040a','#0a1c30',.05,3),None,30,loc=(*h,.0)); [boulder((h[0]+math.cos(a)*.34,h[1]+math.sin(a)*.30,.025),.045,i,(1,1,.8),i,None,iceM()) for i,a in enumerate((.3,1.2,2.4,3.0,4.2,5.4,5.9))]
    pillow([(-1.02,.44,.0),(1.02,.44,.0),(.80,.95,.10),(-.80,.95,.10)],.10,3,.8); [drift(x-w,x+w,y-w*.6,y+w*.6,.0,.025,None,i) for i,(x,y,w) in enumerate(((-.62,-.55,.20),(.35,-.62,.22),(.9,-.1,.14),(-.95,.1,.14)))]
    z=metal('zinc','#2f353e','#717b88','#b7c0ca',.4); lathe('bk',[(.125,0),(.165,.30),(.172,.305),(.160,.30),(.12,.04),(.002,.04)],z,None,34,loc=(-.70,.10,0)); [ring('bh',(-.70,.10,q),r,.007,z,None,rot=(math.pi/2,0,0)) for q,r in ((.10,.139),(.21,.152))]; lathe('bi',[(.002,.27),(.155,.265)],iceM(),None,24,loc=(-.70,.10,0)); tube('ha',[(-.86,.10,.30),(-.84,.02,.20),(-.70,-.06,.14),(-.56,.02,.20),(-.54,.10,.30)],.008,z)
    for i,(x,y,a) in enumerate(((-.40,-.20,.3),(-.26,-.34,-.3))): e=E('fs',None,(x,y,.03),(0,0,a)); m=plain('fish','#4c5c6a','#b9cbd8',.25,20,.04,'#141c24'); dome('fb',(0,0,0),.10,m,e,'Z',.32).scale=(1,.42,1); prism('ft',[(.085,-.0),(.155,.045),(.14,0),(.155,-.045)],-.006,.006,m,e,.001,.002,plane='XY'); dome('fe',(-.066,-.02,.018),.008,dk(),e)
    e=E('st',None,(.32,.08,0)); lathe('ss',[(.002,.33),(.155,.33),(.165,.35),(.155,.375),(.002,.375)],old(),e,28); [log((math.cos(a)*.10,math.sin(a)*.10,.33),(math.cos(a)*.19,math.sin(a)*.19,0),.018,e,old('Z'),.9,a) for a in (.6,2.7,4.5)]; drift(-.09,.12,-.10,.10,.376,.035,e,4)
    tube('rd',[(.30,-.06,.42),(-.05,-.10,.60),(-.40,-.12,.76)],.014,wood('haft','Z',dark='#3a2412',mid='#8a6238',light='#c39a62')); lathe('rl',[(.002,0),(.034,0),(.034,.03),(.002,.03)],z,None,16,loc=(.12,-.06,.49),rot=(math.pi/2,0,0)); tube('ln',[(-.40,-.12,.76),(-.32,-.10,.46),(-.20,-.06,.16),(-.12,-.02,.01)],.0032,plain('line','#9aa6b4','#e0e8f0')); dome('fl',(-.17,-.05,.10),.018,plain('float','#8a1f18','#e0503c',.4),None,'Y',1)
    hd=cloth('hide','#4a3826','#8a6e50','#140d07'); [log((x,.12,-.02),(x+d,.12,.70),.026,None,old('Z'),.9,x*4) for x,d in ((.62,.07),(1.10,-.07))]; grid('hd',lambda u,q:Vector(((.68+.36*u)-(.10-.20*u)*q*.6,.09-.07*math.sin(math.pi*u)-.01*math.sin(u*14),.70-.07*math.sin(math.pi*u)*(1-q)-.62*q+.02*math.sin(u*9)*(q>.9))),26,24,hd); [bar((x,.07,z),(x+.03,.06,z-.05),.006,plain('rope','#7d6236','#cdb082')) for x,z in ((.70,.62),(.72,.40),(1.02,.62),(.99,.40))]; drift(.68,1.05,.06,.18,.685,.045,None,7)
    l=E('l',None,(.50,-.22,.0)); b=metal('lampk','#141820','#3a4350','#7c8798',.4); t=NT('lamp2'); t.out((.9,.5,.12,1),.4,emit=(1,.55,.13),es=.9); box('g',(0,0,.09),(.062,.062,.11),t.m,l); [box('b',(0,0,z),(.095,.095,.02),b,l,(1,1,1),0,.004) for z in (.02,.155)]; [bar((a*.038,c*.038,.02),(a*.038,c*.038,.155),.0055,b,l) for a in (-1,1) for c in (-1,1)]; ring('r',(0,0,.185),.032,.0055,b,l,a0=0,a1=math.pi); point((.44,-.40,.14),7,(1,.62,.28),.05); return (-1.34,1.34,-.32,.98)
def post(v):
    """The signpost, 2.6 high; the boards are the game's."""
    log((0,0,-.04),(-.015,0,2.58),.098,None,old('Z'),.80,7,False); lathe('tp',[(.076,0),(.05,.03),(.002,.045)],endgrain(),None,16,loc=(-.015,0,2.58)); drift(-.095,.06,-.06,.06,2.61,.06,None,3); [ring('ir',(0,0,z),r,.020,bfe(),None,rot=(math.pi/2,0,0),sz=1) for z,r in ((2.40,.086),(.15,.106),(.19,.105))]; [boulder((x,y,.04),r,i,(1.1,1,.8),i+3,None,st(i)) for i,(x,y,r) in enumerate(((-.17,-.05,.12),(.15,-.08,.11),(.0,-.15,.10),(.24,.05,.10),(-.26,.06,.09)))]; return (-.44,.44,-.12,2.76)
def pole(v):
    m=metal('trail','#2e343e','#7a8594','#c6cfda',.4); lathe('p',[(.056,-.04),(.052,2.58),(.044,2.60),(.002,2.61)],m,None,24); drift(-.05,.05,-.05,.05,2.61,.055,None,3); [ring('ir',(0,0,z),r,.014,bfe(),None,rot=(math.pi/2,0,0)) for z,r in ((2.40,.057),(.16,.060))]; rnd=random.Random(3); grid('snow',lambda u,q:Vector((-.05-.022*max(-.3,.6+N(q*22,u*3,2)),(u-.5)*.08,.25+2.1*q)),8,90,snow(),None,idx=90); [boulder((x,y,.04),r,i,(1.1,1,.8),i+3,None,st(i)) for i,(x,y,r) in enumerate(((-.15,-.05,.12),(.13,-.08,.11),(.0,-.15,.10)))]; return (-.44,.44,-.12,2.76)
def bough(v):
    """Tied to the post of a camp: a spruce bough and a small bell; as big as the lamp."""
    for a,b,w,n,sd in (((0,-.05,.10),(.62,-.10,.02),.15,30,1),((.02,-.09,.06),(.44,-.14,-.12),.12,24,2),((.0,-.02,.12),(.40,-.02,.20),.11,22,3)): spruce(a,b,w,n,sd)
    drift(.10,.46,-.15,.0,.085,.045,None,3); [ring('rp',(0,-.02,z),.05,.014,cloth('rope','#5a4326','#a98856'),None,rot=(math.pi/2,0,.0)) for z in (.03,.06,.09)]
    tube('st',[(.16,-.16,.03),(.17,-.17,-.10)],.007,cloth('rope','#5a4326','#a98856')); lathe('bl',[(.010,.13),(.045,.115),(.058,.06),(.070,.02),(.098,-.02),(.090,-.03),(.05,-.02)],brass(),None,24,loc=(.17,-.17,-.23)); dome('cl',(.17,-.19,-.27),.022,bfe()); drift(.12,.22,-.21,-.13,-.115,.022,None,5)
    return (-.12,.78,-.34,.34)
def plank(v):
    """Wood for the boards of the signpost: the game cuts it to shape, tints it and writes on it."""
    for i in range(2): box('p',(0,0,-.095+i*.19),(2.7,.05,.186),wood('sgn','X',dark='#6b5a48',mid='#a8937a',light='#dcc9ac',frost=None),None,(16,1,1),.006,.004)
    return (-1.2,1.2,-.175,.175)
plank.lamp=lambda:(area((-1.5,-3.6,2.4),(0,0,0),1.6,240,(1,.94,.86)),area((1.5,-3.2,1.8),(0,0,0),1.6,60,(.8,.86,1)))
def lamp(v):
    """The iron of the signpost's lamp, 2.0 px of the model to one on the stage; the glass and its flame are the game's."""
    b=metal('lampk','#141820','#3a4350','#8b97a8',.4); lathe('rf',[(.002,.36),(.03,.345),(.225,.165),(.225,.150),(.002,.150)],b,None,4,rot=(0,0,.785)); ring('ey',(0,0,.385),.030,.012,b); pillow([(-.15,-.15,.185),(.10,-.15,.185),(.01,-.01,.345),(-.01,-.01,.345)],.030,4,.8,None,18,12)
    [bar((a*.135,c*.135,-.22),(a*.135,c*.135,.16),.018,b) for a in (-1,1) for c in (-1,1)]; [box('b',(0,0,z),(.34,.34,h),b,None,(1,1,1),.002,.010) for z,h in ((-.245,.05),(.145,.025))]; box('bs',(0,0,-.285),(.24,.24,.04),b,None,(1,1,1),.002,.010); return (-.30,.30,-.34,.44)
def wall(v):
    """A dry-stone wall by the road, half fallen: lower towards both ends."""
    top=lambda x:.60-.42*abs(x/.94)**3.0; n=0
    for row in range(5):
        h=(.15,.14,.13,.12,.11)[row]; z=(.0,.145,.28,.405,.52)[row]; x=-.97+random.Random(row).random()*.08+row*.015
        while x<.95-row*.015:
            r=random.Random(row*31+n); w=.13+r.random()*.15; c=x+w/2; n+=1
            if z+h*.6<top(c): box('ws',(c,r.uniform(-.03,.02),z+h/2),(w*.99,.26-row*.012,h*1.0),st(r.randrange(3)),None,(3,2,3),.030,.032,(r.uniform(-.05,.05),r.uniform(-.07,.07),r.uniform(-.06,.06)),None,n)
            x+=w
    for i,(a,b,z) in enumerate(((-.46,-.24,.535),(-.26,.02,.60),(.00,.24,.60),(.22,.44,.535),(-.70,-.50,.41),(.50,.72,.40),(-.94,-.72,.285),(.74,.94,.265))): drift(a,b,-.13,.09,z-.012,.060,None,i+2)
    [boulder((x,y,z),r,i,(1.2,1,.8),i+9,None,st(i)) for i,(x,y,z,r) in enumerate(((-.84,-.22,.05,.09),(.80,-.20,.05,.10),(.62,-.26,.03,.06),(-.98,-.10,.04,.07)))]; return (-1.12,1.12,-.10,.72)
def fence(v):
    """A cattle fence: posts out of true, sagging rails, one of them broken off."""
    for i,(x,h,l) in enumerate(((-.84,.60,-.03),(-.02,.62,.02),(.80,.59,-.04))): b=log((x,.02,-.04),(x+l,.02,h),.062,None,old('Z'),.92,i+3,False); lathe('tp',[(.056,0),(.03,.02),(.002,.03)],endgrain(),None,14,loc=(x+l,.02,h)); drift(x+l-.06,x+l+.05,-.04,.07,h+.02,.040,None,i)
    for a,b,r,q in (((-.96,-.05,.45),(-.0,-.05,.42),.036,1),((-.05,-.06,.43),(.92,-.06,.46),.034,2),((-.98,-.05,.24),(.0,-.05,.22),.036,3),((-.03,-.06,.22),(.52,-.09,.13),.034,4)): log(a,b,r,None,[OLD(),old()][q%2],.94,q); drift(a[0]+.06,b[0]-.12,a[1]-.03,a[1]+.03,(a[2]+b[2])/2+.03,.026,None,q)
    [tube('rp',[(x+math.cos(a)*.074,-.01+math.sin(a)*.085,z+.004*a) for a in [TAU*q/10 for q in range(14)]],.009,cloth('rope','#5a4326','#a98856')) for x,z in ((-.85,.44),(-.01,.42),(.79,.45),(-.02,.22))]
    log((.44,-.24,.03),(.98,-.20,.03),.032,None,OLD(),.9,8); return (-1.10,1.10,-.10,.74)
def rocks(v):
    """Boulders left by the frost."""
    for i,(x,y,z,r,q) in enumerate(((-.28,.02,.18,.40,(1.08,.8,.92)),(.42,.0,.12,.25,(1.05,.9,.95)),(-.70,-.10,.05,.15,(1.1,1,.8)),(.12,-.22,.05,.13,(1.2,1,.8)),(.70,-.12,.04,.12,(1.1,1,.8)))): boulder((x,y,z),r,i,q,i+21,None,st(i))
    for i,(a,b,z,y) in enumerate(((-.46,-.06,.435,.0),(.30,.54,.268,.0),(-.79,-.61,.105,-.10),(.04,.22,.095,-.22))): drift(a,b,y-.14,y+.12,z,.075,None,i+3)
    return (-.96,.96,-.12,.70)
def rails(v):
    """Railings of the estate between two piers of dressed stone; one spear is bent."""
    for s in (-1,1):
        for k in range(4): box('pr',(s*.80,0,.075+k*.145),(.20,.20,.143),st(k+(s>0)),None,(2,2,2),.008,.014,(0,0,0),None,k*3+s)
        box('cp',(s*.80,0,.61),(.28,.28,.07),st(2),None,(3,3,1),.010,.016); drift(s*.80-.13,s*.80+.13,-.13,.13,.645,.075,None,s+4)
    k=bfe(); [bar((-.72,0,z),(.72,0,z),.015,k) for z in (.14,.47)]
    for i in range(9):
        x=-.60+i*.15; l=.07 if i==5 else 0; bar((x,0,.0),(x+l,0,.58-l*.4),.012,k); e=E('tp',None,(x+l,0,.58-l*.4),(0,.5 if l else 0,0)); prism('sp',[(-.032,.0),(0,-.02),(.032,.0),(0,.115)],-.008,.008,k,e,.0,.003)
    [drift(x-.05,x+.05,-.02,.02,.485,.022,None,i) for i,x in enumerate((-.52,-.22,.08,.38))]; return (-1.04,1.04,-.10,.82)
def mile(v):
    """A milestone; its number is the game's."""
    s=st(2); prism('ms',[(-.125,-.04),(.125,-.04),(.112,.36),(.07,.44),(0,.47),(-.07,.44),(-.112,.36)],-.07,.07,s,None,.006,.022); prism('pl',[(-.076,.14),(.076,.14),(.076,.31),(-.076,.31)],-.078,-.05,plain('plate','#1a212c','#39424f',.8),None,.002,.006)
    drift(-.10,.10,-.07,.07,.425,.07,None,3); [boulder((x,y,.02),r,i,(1.1,1,.7),i+3,None,st(i)) for i,(x,y,r) in enumerate(((-.16,-.06,.07),(.15,-.08,.08),(.03,-.12,.05)))]; return (-.34,.34,-.08,.62)
def low():
    """The moon low over the ground, the same along a whole strip of it."""
    for d,e,c in (((.86,.30,-.42),4.2,(.95,.97,1)),((-.5,.5,-.7),.50,(.50,.64,1)),((0,1,-.25),.35,(.7,.8,1))): l=bpy.data.lights.new('sun','SUN'); l.energy=e; l.color=c; l.angle=.05; o=bpy.data.objects.new('sun',l); bpy.context.collection.objects.link(o); o.rotation_mode='QUATERNION'; o.rotation_quaternion=Vector(d).to_track_quat('-Z','Y')
def mound(v):
    """Snow blown over the foot of what stands by the road: a long back, thin at its rim."""
    w,H=((.62,.20),(1.25,.19))[v]; e=E('lie',None,(0,0,0),(.31,0,0)); s=v*9+3
    def f(u,q):
        x,y=(2*u-1)*w,(1-2*q)*w*(.62,.40)[v]; a=x/w; b=y/(w*(.62,.40)[v]); r=math.hypot(a,b)+.16*N(a*2.3,b*2,s)+.07*N(a*6,b*5,s+2); lump=1+.42*N(a*1.5*(1+v*.8),b*.9,s+4)+.07*N(a*5*(1+v*.6),b*2.4,s+6)
        return Vector((x,y,H*lump*(max(0,1-r*r)**.85 if r<1 else -.4*(r-1))-.012))
    grid('snow',f,170,80,snow(),e,idx=90,keep=lambda u,q:f(u,q).z>-.010); return (-w*1.02,w*1.02,-.24,.40)
mound.lamp=low; mound.far=400
PIECES={n:(f,v) for n,f,v in ((k if isinstance(k,tuple) else (k.__name__,k,0)) for k in (mound,('mound2',mound,1),coach,wheel,camp,horse,tent,('tent2',tent,1),palisade,tower,gear,bench,tripod,hearth,shrine,well,shelter,cairn,cart,gibbet,kiln,woodpile,highseat,bell,scarecrow,icehole,wall,fence,rocks,rails,mile,post,pole,plank,lamp,bough))}
if __name__=='__main__': run(PIECES)
