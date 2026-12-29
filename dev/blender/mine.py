"""The drowned mine: timber sets, what stands along its walls and on its floors, its saint, its machines, its finds.
   python mine.py <out> [name ...]     units, light and helpers as in furniture.py"""
from furniture import *
pit=lambda ax='Z':wood('pit',ax,dark='#1f150d',mid='#5a4029',light='#8f6b45',frost=None); PIT=lambda ax='Z':wood('pit2',ax,dark='#1a110b',mid='#4d3624',light='#7f5d3f')
endgrain=lambda:plain('endg','#6a4a2c','#b28a5a',.85,16,.06,'#21140a'); ore=lambda:plain('ore','#3a525d','#9cc3ce',.28,18,.08,'#0c1a20')
def cry(q=0): return plain('cry%d'%q,*(('#3c7f8c','#b9f0f0'),('#4f96a2','#d6fbf8'),('#2f6a78','#93d8dc'))[q%3],rough=.18,scale=5,aod=.06,shade='#0d2a33')
def mrock(q=0): return plain('mr%d'%(q%4),*[('#3b4048','#666e79'),('#33383f','#565d68'),('#444953','#727a86'),('#2c3138','#4b525c')][q%4],rough=.85,scale=6,aod=.10,shade='#090b0f')
def log(a,b,r,parent=None,m=None,taper=.92,sd=0,ends=True):
    """Round timber from a to b: knots, flats, sawn ends."""
    a,b=Vector(a),Vector(b); L=(b-a).length; e=E('log',parent,a); e.rotation_mode='QUATERNION'; e.rotation_quaternion=(b-a).to_track_quat('Z','Y'); n=max(6,int(L/.09)); sd=sd or random.random()*50
    lathe('log',[(r*(1+(taper-1)*i/n),L*i/n) for i in range(n+1)],m or pit(),e,16,wob=lambda t,v:r*(.09*N(math.cos(t)*1.4+sd,math.sin(t)*1.4,v*L*2.6)+.05*math.sin(t*2+sd)+.05*N(v*L*9,sd)))
    if ends:
        for z,q in ((0,1),(L,taper)): lathe('end',[(.002,-.002),(r*q*.86,-.002),(r*q*.86,.006),(.002,.006)],endgrain(),e,16,loc=(0,0,z-.004 if z==0 else z))
    return e
def boulder(c,r,q=0,sq=(1,1,.8),sd=None,parent=None,m=None,idx=None):
    """A lump of broken rock with flat faces."""
    sd=random.random()*99 if sd is None else sd; bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=2 if r>.12 else 1,radius=1); rnd=random.Random(sd)
    P=[(Vector((rnd.gauss(0,1),rnd.gauss(0,1),rnd.gauss(0,1))).normalized(),rnd.uniform(.62,.88)) for _ in range(11)]
    for v in bm.verts:
        for n,d in P:
            k=v.co.dot(n)-d
            if k>0: v.co-=n*k
        v.co=Vector((c[0]+v.co.x*r*sq[0],c[1]+v.co.y*r*sq[1],c[2]+v.co.z*r*sq[2]))
    return finish(bm,'rock',m or mrock(q),parent,jit=r*.05,freq=3/max(r,.05)*.3,bev=min(.012,r*.05),smooth=False,idx=idx,seed=sd)
def crystal(c,d,l,w,q=0,parent=None):
    """One six-sided crystal growing from c along d."""
    e=E('cr',parent,c); e.rotation_mode='QUATERNION'; e.rotation_quaternion=Vector(d).to_track_quat('Z','Y')@Matrix.Rotation(q*1.7,3,'Z').to_quaternion()
    return lathe('cry',[(w*.78,0),(w,l*.12),(w*.92,l*.70),(.002,l)],cry(q),e,6,smooth=False)
def cluster(c,r,n=6,sd=1,lean=(0,-.35,1),fan=.75,parent=None):
    rnd=random.Random(sd); L=Vector(lean).normalized(); side=L.cross(Vector((0,1,0))).normalized(); fr=side.cross(L)
    for i in range(n):
        a=(i-(n-1)/2)/max(1,(n-1)/2)*fan; a*=1 if n>1 else 0; d=(L*math.cos(a)+side*math.sin(a)+fr*rnd.uniform(-.25,.25)).normalized(); l=r*(1.05-.5*abs(a)/max(fan,.01))*rnd.uniform(.8,1.1)
        crystal(Vector(c)+side*math.sin(a)*r*.22+fr*rnd.uniform(-.1,.1)*r,d,l,l*rnd.uniform(.15,.20),i+sd,parent)
    for i in range(n): a=rnd.random()*TAU; crystal(Vector(c)+side*math.cos(a)*r*.34+fr*math.sin(a)*r*.2,(L+side*math.cos(a)*1.1+fr*math.sin(a)*.5),r*rnd.uniform(.2,.38),r*.07,i,parent)
def seam(pts,w,parent=None,sd=0):
    """A split in the rock with metal in it: a jagged ribbon standing a little proud, broken into plates."""
    P=[Vector(p) for p in pts]; rnd=random.Random(sd)
    for a,b in zip(P,P[1:]):
        n=max(1,int((b-a).length/.09)); s=(b-a).cross(Vector((0,1,0))).normalized()
        for i in range(n):
            c=a+(b-a)*(i+.5)/n; k=w*rnd.uniform(.35,1.05)*(.55+.45*math.sin(math.pi*(i+.7)/(n+.6))); h=(b-a).length/n*rnd.uniform(.40,.62); d=((b-a).normalized()+s*rnd.uniform(-.5,.5)).normalized()
            if rnd.random()<.14: continue
            c=c+s*rnd.uniform(-.3,.3)*w; v=[c-s*k*rnd.uniform(.5,1)-d*h,c+s*k*rnd.uniform(.5,1)-d*h*.8,c+s*k*rnd.uniform(.4,.9)+d*h,c-s*k*rnd.uniform(.4,.9)+d*h*.85]
            y=c.y; poly=[(q.x,q.z) for q in v]
            if sum((poly[j][0]*poly[(j+1)%4][1]-poly[(j+1)%4][0]*poly[j][1]) for j in range(4))<0: poly=poly[::-1]
            prism('sm',poly,y-.03,y+.05,ore(),parent,.003,.008)
def gallery(hw,H,depth,y0=.1,parent=None,sets=4,lamp_=True):
    """A drift running away from us: rock, timber sets, rails, one lamp far off."""
    e=E('gal',parent); rnd=random.Random(3)
    for s in (-1,1):
        for i in range(int(depth/.34)):
            for j in range(5): boulder((s*(hw*1.02+.16),y0+.2+i*.34,.2+j*H/4.6),.30,i+j,(.75,.85,1),i*7+j*3+s,e)
    for i in range(int(depth/.36)): box('rf',(0,y0+.2+i*.36,H+.16),(hw*2.4,.33,.16),PIT('X'),e,(6,1,1),.02,.01); box('fl',(0,y0+.2+i*.36,-.05),(hw*2.4,.35,.09),mrock(i),e,(6,2,1),.018,.012)
    for i in range(sets):
        y=y0+.24+(depth-.4)*i/max(1,sets-1); k=.93; [log((s*hw*k,y,-.02),(s*hw*(k-.09),y,H*.93),.062,e,PIT()) for s in (-1,1)]; log((-hw*1.0,y,H*.95),(hw*1.0,y,H*.96),.075,e,PIT())
    for s in (-1,1): bar((s*.24,y0-.1,.035),(s*.24,y0+depth,.035),.018,fe(),e)
    for i in range(int(depth/.28)): box('sl',(0,y0+i*.28,.005),(.72,.11,.05),PIT('X'),e,(3,1,1),.006,.008)
    box('end',(0,y0+depth+.1,H/2),(hw*2.6,.05,H+.5),plain('blk','#050608','#0a0c10',1),e)
    if lamp_:
        t=NT('glow'); t.out((1,.72,.34,1),1,emit=(1,.62,.24),es=9); dome('lmp',(.10,y0+depth*.72,H*.62),.035,t.m,e,'Y',1); bar((.10,y0+depth*.72,H*.64),(.10,y0+depth*.72,H*.95),.006,fe(),e); point((.10,y0+depth*.70-.08,H*.60),46,(1,.60,.28),.05); point((-.12,y0+depth*.30,H*.70),17,(1,.62,.32),.10); area((.1,y0-.05,H*.96),(0,y0+.9,.1),.5,16,(.55,.70,1))
    return e
def rivets(P,r=.016,m=None,parent=None): [dome('rv',p,r,m or fe(),parent,'Y',.7) for p in P]
def mlamp(parent=None,lit=True):
    """A miner's lamp hanging from its eye at (0,0,.34)."""
    b=metal('lampb','#3e2a0e','#8f6a2c','#d8b060',.3,.2); lathe('cap',fine([(.105,.16),(.09,.19),(.045,.25),(.022,.27),(.002,.27)],2),b,parent,24); lathe('ft',[(.10,-.17),(.11,-.15),(.11,-.115),(.09,-.10),(.002,-.10)],b,parent,24)
    t=NT('glass'); t.out((.75,.40,.12,1),.3,emit=(1,.50,.14),es=.55 if lit else .0); lathe('gl',[(.072,-.10),(.076,.0),(.072,.16)],t.m,parent,24)
    for q in range(5): a=TAU*(q+.5)/5; bar((math.cos(a)*.086,math.sin(a)*.086,-.11),(math.cos(a)*.086,math.sin(a)*.086,.17),.0075,b,parent)
    ring('bl',(0,0,.285),.075,.008,b,parent,a0=0,a1=math.pi); 
# ---- the doorway ----
def door(v):
    hw,H=.64,2.88; g=gallery(hw+.02,H-.08,2.3,.16,None,4)
    for s in (-1,1): log((s*(hw+.125),-.02,-.05),(s*(hw+.095),-.02,H+.02),.120,None,None,.95,3+s); box('wd',(s*(hw+.13),-.13,.05),(.26,.14,.12),pit('X'),None,(2,1,1),.008,.014); box('wg',(s*(hw+.02),-.10,H-.03),(.20,.10,.07),endgrain(),None,(1,1,1),.004,.01,(0,s*.12,0))
    log((-hw-.36,-.04,H+.13),(hw+.36,-.05,H+.14),.140,None,None,.97,9); bx=None
    for s in (-1,1): ring('bd',(s*(hw+.10),-.045,H+.135),.150,.016,bfe(),None,rot=(0,0,math.pi/2),sx=.95); [boulder((s*(hw+.36+.10*N(i,s)),.10,.16+i*.36),.21,i,(.8,.6,.95),i*3+s) for i in range(9)]
    for i in range(7): boulder((-hw-.25+i*.30,.14,H+.36),.22,i,(1,.6,.62),i*5+1)
    tube('hk',[(.30,-.16,H+.02),(.30,-.20,H-.05),(.30,-.17,H-.08)],.010,bfe()); L={}
    for side,n in ((-1,'left'),(1,'right')):
        p=E(n); p.location=(0,.06,0); k=4; w=(hw-.012)/k
        for i in range(k): box('pl',(side*(.008+w*(i+.5)),0,(H-.02)/2+.012*N(i*3,side)),(w-.007,.055,H-.05-.05*abs(N(i*5.1,side,3))),wood('gate','Z',dark='#1d130b',mid='#4d3622',light='#7e5d3c'),p,(1,1,9),.004,.009)
        for z in (.42,2.36): box('lg',(side*hw*.5,-.045,z),(hw*.94,.045,.15),pit('X'),p,(4,1,1),.005,.012); box('sp',(side*hw*.52,-.078,z),(hw*.92,.016,.07),bfe(),p,(4,1,1),.003,.006); rivets([(side*(.08+.16*q),-.090,z) for q in range(4)],.017,bfe(),p)
        a,b=Vector((side*.06,-.042,2.24)),Vector((side*(hw-.07),-.042,.54)); d=(b-a); box('bc',(a+b)/2,(.14,.04,d.length),pit('Z'),p,(1,1,5),.005,.010,(0,math.atan2(d.x,d.z),0)); L[n]=[p]
    p=L['right'][0]; ring('pl',(.09,-.085,1.36),.075,.015,bfe(),p); box('hs',(.02,-.080,1.52),(.26,.02,.06),bfe(),p,(2,1,1),.002,.006); rivets([(.02,-.10,1.52),(.12,-.10,1.52)],.014,steel(),p)
    return (-1.12,1.12,-.16,3.30),L
from prison import bfe,links,litter
# ---- along the walls ----
def post(v):
    log((0,0,-.02),(.02,.0,3.30),.105,None,None,.93,4); box('hd',(.02,-.01,3.42),(.46,.26,.20),pit('X'),None,(3,1,1),.010,.018); box('wg',(.09,-.11,3.30),(.20,.09,.05),endgrain(),None,(1,1,1),.004,.008,(0,.1,0)); box('ft',(0,-.02,.05),(.34,.28,.12),PIT('X'),None,(2,1,1),.010,.016)
    ring('ir',(.012,0,1.95),.110,.012,bfe(),None,rot=(math.pi/2,0,0)); return (-.30,.30,-.06,3.60)
def lamp(v):
    box('pl',(-.16,.02,.60),(.09,.03,.30),bfe(),None,(1,1,3),.002,.01); rivets([(-.16,-.0,.51),(-.16,-.0,.69)],.013,bfe()); tube('hk',[(-.16,.0,.62),(-.08,-.05,.66),(.02,-.09,.60),(.03,-.09,.44),(.0,-.09,.36),(-.03,-.09,.38)],.013,bfe()); e=E('l',None,(0,-.09,.02)); mlamp(e)
    return (-.30,.24,-.22,.82)
def sprags(v):
    log((-.36,-.05,0),(.18,.04,1.86),.062,None,None,.9,2); log((.36,-.10,0),(-.02,.04,1.30),.055,None,PIT(),.9,7); log((-.18,.03,1.93),(.42,.03,1.96),.070,None,None,.95,5); box('wg',(.05,-.02,1.86),(.16,.10,.05),endgrain(),None,(1,1,1),.004,.008,(0,-.2,0))
    for i,(x,z,r) in enumerate(((-.08,2.10,.17),(.20,2.10,.19),(.40,2.06,.13),(.02,2.22,.13))): boulder((x,.08,z),r,i,(1.1,.6,.8),i+2)
    return (-.52,.62,-.06,2.40)
def crystals(v):
    for i in range(7): a=TAU*i/7; boulder((math.cos(a)*.30,.06,math.sin(a)*.17-.02),.13,i,(1.1,.6,.8),i+1)
    cluster((0,-.02,-.04),.50,6,3,(.05,-.45,1),1.0); return (-.52,.52,-.28,.56)
def oreface(v):
    """Origin where it meets the floor; it hangs on the wall from .95 up."""
    rnd=random.Random(4+v); cz=1.98
    for i in range(44):
        a=rnd.random()*TAU; q=rnd.random()**.55; x,z=math.cos(a)*q*.72,cz+math.sin(a)*q*.98; boulder((x,.18-.10*(1-q),z),rnd.uniform(.17,.29),i,(1,.7,.9),i+v*50)
    o=E('ore'); y=-.075; seam([(-.30,y+.03,2.86),(-.18,y,2.60),(-.34,y,2.38),(-.12,y-.02,2.12),(-.24,y,1.82),(-.05,y,1.55),(-.12,y+.03,1.24)],.050,o,2); seam([(-.12,y-.02,2.12),(.16,y,2.34),(.24,y,2.60),(.42,y+.04,2.74)],.040,o,3); seam([(-.24,y,1.82),(.10,y,1.70),(.30,y,1.44),(.36,y+.04,1.22)],.036,o,5)
    cluster((.10,-.06,1.70),.50,7,3,(.12,-.5,1),1.0,o); cluster((-.36,-.02,2.10),.28,5,8,(-.6,-.5,.8),.8,o); cluster((.40,-.0,2.24),.25,4,6,(.6,-.5,.7),.8,o); return (-1.02,1.02,.80,3.12),{'ore':[o]}
def rift(v):
    """A thin vein in the wall, from the top down: a dark split, the metal in it, a few crystals. The game gives it the colour of the ore."""
    rnd=random.Random(11+v*7); dk=plain('blk','#05070a','#0a0d11',1); W=[[(-.05,2.0),(.10,1.66),(-.12,1.38),(.06,1.02),(-.08,.66),(.10,.34),(.02,.02)],[(.12,2.0),(-.10,1.72),(.08,1.30),(-.16,1.0),(-.02,.62),(-.20,.30),(-.14,.06)]][v]
    B=[[(-.12,1.38),(-.34,1.14),(-.30,.88)],[(-.08,.66),(-.28,.46),(-.26,.22)],[(.06,1.02),(.26,.82)]] if not v else [[(.08,1.30),(.30,1.12),(.28,.80)],[(-.02,.62),(.18,.44),(.16,.16)],[(-.10,1.72),(-.30,1.54)]]
    for q,(pts,w) in enumerate([(W,.050)]+[(b,.030) for b in B]):
        n=len(pts); lp=[(x-w*(.35+1.0*math.sin(math.pi*(i+.35)/(n-.3)))+rnd.uniform(-.012,.012),z) for i,(x,z) in enumerate(pts)]; rp=[(x+w*(.35+1.0*math.sin(math.pi*(i+.35)/(n-.3)))+rnd.uniform(-.012,.012),z) for i,(x,z) in enumerate(pts)]
        for i in range(n-1): prism('sp',[lp[i],rp[i],rp[i+1],lp[i+1]],.03,.06,dk,None)
        seam([(x,.0,z) for x,z in pts],w,None,q+v*9+2)
    for q,(x,z,r,l) in enumerate(((W[2][0],W[2][1],.17,-.6),(W[4][0],W[4][1],.14,.7),(W[1][0],W[1][1],.10,.4))): cluster((x,-.01,z),r,3,q+v*5+1,(l,-.5,.9),.7)
    return (-.52,.52,-.06,2.10)
def sidedrift(v):
    hw,H=.56,2.10; gallery(hw,H,2.6,.12,None,5)
    for s in (-1,1): log((s*(hw+.10),-.02,-.03),(s*(hw+.0),-.02,H+.02),.088,None,None,.95,6+s); [boulder((s*(hw+.27),.12,.16+i*.34),.19,i,(.7,.6,.95),i*3+s) for i in range(7)]
    log((-hw-.22,-.03,H+.10),(hw+.22,-.03,H+.12),.112,None,None,.97,2); [boulder((-hw-.2+i*.30,.14,H+.30),.19,i,(1,.6,.6),i*5+2) for i in range(6)]; return (-.92,.92,-.10,2.50)
def lagging(v):
    rnd=random.Random(5); [boulder((-.6+i*.3,.24,.2+j*.36),.24,i+j,(1,.6,1),i+j*7) for i in range(5) for j in range(6)]
    for i in range(6):
        if i==4: box('b',(-.36,.05,.17+i*.375),(.74,.06,.34),pit('X'),None,(5,1,1),.007,.012,(0,.03,0)); continue
        box('b',(rnd.uniform(-.04,.04),.05+rnd.uniform(-.01,.01),.17+i*.375),(1.46,.06,.355),[pit,PIT][i%2]('X'),None,(9,1,1),.007,.012,(0,rnd.uniform(-.012,.012),0),700+i)
    ch=plain('chalk','#9aa0a2','#dfe4e4',.95)
    for r,n,b in ((1.23,3,3),(.855,4,2)):
        for i in range(n):
            for k in range(4): bar((-.46+i*.24+k*.040,.014,r),(-.47+i*.24+k*.040,.014,r+.13),.0062,ch).pass_index=700+b
            bar((-.49+i*.24,.012,r+.02),(-.31+i*.24,.012,r+.11),.0062,ch).pass_index=700+b
    for s in (-1,1): log((s*.62,-.06,-.02),(s*.60,-.04,2.44),.078,None,None,.94,3+s)
    return (-.86,.86,-.10,2.56)
def tools(v):
    box('rl',(0,.02,2.26),(1.40,.05,.12),pit('X'),None,(8,1,1),.005,.012); hz=wood('haft','Z',dark='#3a2412',mid='#8a6238',light='#c39a62')
    for x in (-.62,-.45,-.13,.05,.30,.50): bar((x,.0,2.25),(x,-.13,2.29),.016,pit('Y'))
    def pick(x,rz,sd):
        e=E('pick',None,(x,-.07,2.34),(0,rz,0)); lathe('h',[(.026,-1.16),(.022,-.7),(.020,-.2),(.030,.0),(.034,.05)],hz,e,12); P=[(-.32,-.085),(-.17,.022),(0,.052),(.17,.022),(.32,-.085),(.17,-.022),(0,-.012),(-.17,-.022)]; prism('hd',P[::-1],-.026,.026,steel(),e,.002,.008); box('sk',(0,0,.02),(.085,.068,.10),fe(),e,(1,1,1),.002,.008)
    pick(-.53,.05,1); pick(-.04,-.06,2); e=E('sh',None,(.40,-.07,2.30),(0,.03,0)); lathe('h',[(.022,-.86),(.020,-.2),(.024,.02)],hz,e,12); tube('gr',[(-.07,0,.02),(-.06,0,.09),(0,0,.11),(.06,0,.09),(.07,0,.02),(-.07,0,.02)],.014,hz,e)
    grid('bl',lambda u,q:Vector(((u-.5)*.26*(1-.75*max(0,q-.62)**1.5*2.4),-.030+.05*(abs(u-.5)*2)**2-.05*q,-.80-.36*q)),16,14,steel(),e); prism('ta',[(-.035,-.86),(.035,-.86),(.024,-.72),(-.024,-.72)],-.03,.03,fe(),e)
    rp=plain('rope','#5e4a2a','#b09462',.9,30,.05,'#1c130a'); 
    for i in range(4): tube('rp',[(.19+math.cos(a)*(.115+.008*i),-.10-.022*i,2.02+math.sin(a)*(.24+.012*i)) for a in [TAU*q/26 for q in range(26)]],.017,rp,None,True)
    tube('re',[(.20,-.16,2.26),(.25,-.17,2.05),(.24,-.17,1.84),(.27,-.16,1.60)],.016,rp); return (-.76,.76,1.02,2.46)
def tallies(v):
    z0,z1=1.50,2.72; [box('b',((i-1.5)*.315,.02,(z0+z1)/2),(.312,.045,z1-z0),pit('Z'),None,(1,1,6),.004,.010) for i in range(4)]
    for s in (-1,1): box('t',(0,-.012,(z0+z1)/2+s*((z1-z0)/2)),(1.34,.05,.075),pit('X'),None,(8,1,1),.004,.012); box('s',(s*.645,-.012,(z0+z1)/2),(.07,.05,z1-z0),pit('Z'),None,(1,1,6),.004,.012)
    box('hd',(0,-.012,z1-.15),(.72,.014,.125),plain('card','#94876a','#d9cda8',.9,14,.04,'#3a2e1c'),None,(5,1,1),.002,.004); k=plain('inkl','#17110c','#2b2018',.8); [box('l',(-.24+i*.095,-.022,z1-.15),(.062,.006,.030),k,None,(1,1,1),0,.001) for i in range(6)]
    rnd=random.Random(3+v)
    for r in range(4):
        for i in range(7):
            x=-.52+i*.173; z=z1-.34-r*.225; bar((x,.0,z+.05),(x,-.045,z+.058),.008,fe())
            if rnd.random()<.12: continue
            a=rnd.uniform(-.16,.16); lathe('tg',[(.002,0),(.052,0),(.056,.005),(.052,.010),(.002,.010)],[brass(),metal('oldb','#3a2810','#7a5c28','#b89048',.4,.4)][rnd.random()<.4],None,20,loc=(x+a*.05,-.026,z),rot=(math.pi/2,0,0)); dome('hl',(x+a*.05,-.038,z+.036),.0085,k,None,'Y',.3)
    return (-.76,.76,1.40,2.84)
def ingot(c,l,w,h,rz=0,parent=None,q=0):
    e=E('ing',parent,c,(0,0,rz)); m=[silver(),metal('sil2','#474f5a','#8d97a4','#d6dee6',.3)][q%2]; bm=bmesh.new(); V=[bm.verts.new((sx*l/2*k,sy*w/2*k,z)) for z,k in ((0,1),(h,.80)) for sx,sy in ((-1,-1),(1,-1),(1,1),(-1,1))]
    for f in ((3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)): bm.faces.new([V[i] for i in f])
    finish(bm,'ing',m,e,jit=.002,bev=.010); box('st',(0,0,h+.001),(l*.30,w*.34,.006),metal('sil3','#3c434d','#79838f','#b8c1cb',.35),e,(1,1,1),0,.002)
def bullion(v):
    W,H,D=1.42,2.32,.40; box('bk',(0,.22,H/2),(W,.04,H),plain('bkd','#0b0d11','#171b22',1),None); [box('sd',(s*(W/2-.03),0,H/2),(.07,D,H),bfe(),None,(1,2,6),.003,.010) for s in (-1,1)]; rnd=random.Random(6)
    for r in range(4):
        z=.05+r*.565; box('sh',(0,.02,z),(W-.06,D-.04,.055),pit('X'),None,(7,1,1),.004,.010); n=0
        for k in range(3):
            for i in range(4-k):
                if rnd.random()<.13+.10*k: continue
                ingot((-.48+i*.315+k*.157+rnd.uniform(-.01,.01),-.02+rnd.uniform(-.02,.02),z+.028+k*.115),.285,.17,.110,rnd.uniform(-.05,.05),None,i+k+r)
    box('tp',(0,0,H+.02),(W+.08,D+.04,.09),bfe(),None,(4,1,1),.004,.014); box('bt',(0,0,.0),(W+.08,D+.04,.07),bfe(),None,(4,1,1),.004,.014)
    for i in range(7): box('br',(-.57+i*.19,-D/2-.01,H/2),(.028,.028,H),bfe(),None,(1,1,8),.002,.006,(0,0,.785))
    for z in (H*.36,H*.70): box('rl',(0,-D/2-.030,z),(W,.024,.055),bfe(),None,(6,1,1),.002,.007); rivets([(-.57+i*.19,-D/2-.046,z) for i in range(7)],.013,bfe())
    box('lk',(0,-D/2-.075,H*.51),(.19,.07,.22),brass(),None,(2,1,2),.003,.018); k=plain('hole','#020203','#050507',1); dome('kh',(0,-D/2-.112,H*.52),.022,k,None,'Y',.3); box('ks',(0,-D/2-.112,H*.49),(.018,.008,.06),k,None,(1,1,1),0,.002); return (-.82,.82,-.08,2.44)
def saint(c,h,parent=None):
    """Barbara, patron of miners: crown, veil, gown, the tower at her side, the martyr's palm."""
    e=E('saint',parent,c); e.scale=(h,h,h); st=cloth('gown','#8a7a5c','#e6d9b8','#3a2c1c'); rd=cloth('mant','#5a1218','#a8322f','#22060a'); sk=plain('skin2','#a87e5a','#eccaa0',.7,8,.05,'#4a2a18'); gl=gold()
    fold=lambda a,v:(1-v)**.6*.016*math.sin(a*9+1.3)+.006*math.sin(a*17)*(1-v); g=lathe('gown',fine([(.170,0),(.150,.10),(.120,.30),(.098,.47),(.086,.52),(.104,.60),(.108,.645),(.05,.685),(.032,.72)],3),st,e,72,wob=fold); g.scale=(1,.78,1)
    ring('belt',(0,0,.515),.091,.0075,gl,e,rot=(math.pi/2,0,0),sz=.80); ring('hem',(0,0,.012),.172,.006,gl,e,rot=(math.pi/2,0,0),sz=.80)
    def mant(u,v): a=math.pi*1.5+.62+u*(TAU-1.24); r=.128+.105*v+.012*math.sin(u*46)*v; s=1 if v>.12 else .60+3.3*v; return Vector((math.cos(a)*r*1.06*s,math.sin(a)*r*.86*s+.01,.672-.66*v))
    grid('mant',mant,90,40,rd,e); [tube('mh',[mant(u,v/20)+Vector((0,-.003,0)) for v in range(3,21)],.0062,gl,e) for u in (0,1)]
    lathe('hair',fine([(.075,.66),(.085,.74),(.082,.83),(.06,.885),(.002,.90)],3),cloth('hairr','#3a1c0e','#8a5230','#140904'),e,28,loc=(0,.052,0)); lathe('nk',[(.034,.655),(.030,.73)],sk,e,18,loc=(0,-.012,0)); f=lathe('face',fine([(.002,.705),(.026,.712),(.050,.755),(.056,.80),(.050,.85),(.002,.875)],3),sk,e,26,loc=(0,-.018,0)); f.scale=(1,1,1); dome('ns',(0,-.076,.788),.008,sk,e,'Y',1.2); k=plain('lash','#1a0d08','#2c1810',.9)
    for s in (-1,1): tube('eye',[(s*.030,-.066,.803),(s*.020,-.073,.799),(s*.010,-.072,.803)],.0030,k,e); tube('br',[(s*.034,-.064,.822),(s*.020,-.073,.827),(s*.008,-.073,.822)],.0022,k,e)
    tube('lip',[(-.012,-.073,.757),(0,-.077,.755),(.012,-.073,.757)],.0038,plain('lip','#7a2a24','#b0483e'),e); lathe('crn',[(.060,.858),(.066,.885),(.062,.890),(.056,.862)],gl,e,30)
    for q in range(9): a=TAU*q/9+.17; b=(math.cos(a)*.064,math.sin(a)*.064); bar((b[0],b[1],.885),(b[0]*1.12,b[1]*1.12,.945 if q%2 else .925),.0075,gl,e); dome('jw',(b[0]*1.13,b[1]*1.13,.948 if q%2 else .928),.0085,gl,e,'Y',1)
    for s in (-1,1): tube('arm',[(s*.112,-.01,.615),(s*.128,-.055,.520),(s*.07,-.105,.500),(s*.012,-.115,.525)],.027,st,e); 
    dome('hd',(-.004,-.128,.535),.022,sk,e,'Y',1); 
    tw=plain('tow','#7d725f','#c0b397',.85,9,.05,'#2c251b'); box('tw',(.245,-.02,.22),(.15,.13,.44),tw,e,(2,2,6),.002,.006); [box('cr',(.245+(i-1.5)*.044,-.02+j*.06,.475),(.026,.026,.05),tw,e,(1,1,1),0,.003) for i in range(4) for j in (-1,1)]; box('ck',(.245,-.02,.447),(.172,.150,.018),tw,e,(2,2,1),0,.004)
    for z in (.09,.21,.33): box('wn',(.245,-.087,z),(.030,.008,.052),k,e,(1,1,1),0,.002); dome('wt',(.245,-.087,z+.027),.0155,k,e,'Y',.3)
    pl=cloth('palm','#3f5226','#8aa64c','#141c0a'); T=[(-.03,-.14,.50),(-.09,-.12,.62),(-.155,-.10,.76)]; tube('pm',T,.0055,pl,e)
    for i in range(9): u=i/9; x,z=-.05-.10*u,.54+.21*u; [tube('lf',[(x,-.125+.02*u,z),(x+s*.030-.02,-.125+.02*u,z+.045+.012*s),(x+s*.052-.035,-.12+.02*u,z+.072)],.0052,pl,e) for s in (-1,1)]
def niche(w,h,z,parent=None,d=.30):
    """An arched niche of dressed stone from height z up."""
    st=plain('nst','#6a5f50','#a89a83',.85,7,.10,'#221c15'); hw=w/2; sp=z+h-hw; n=7
    for s in (-1,1):
        k=max(2,round((sp-z)/.30)); [box('jm',(s*(hw+.07),0,z+(sp-z)*(i+.5)/k),(.15,.24,(sp-z)/k-.008),st,parent,(1,1,2),.006,.014) for i in range(k)]
    for i in range(n):
        a0,a1=math.pi*i/n+.012,math.pi*(i+1)/n-.012; P=[(math.cos(a)*r,sp+math.sin(a)*r) for r,A in ((hw,(a0,(a0+a1)/2,a1)),(hw+.15,(a1,(a0+a1)/2,a0))) for a in A]; prism('vs',P[::-1],-.12-(i==3)*.03,.12,st,parent,.004,.012)
    dk=plain('nin','#2b2620','#4d443a',.95,6,.14,'#0a0806'); grid('in',lambda u,v:(lambda a:Vector((math.cos(a)*(hw+.02),.02+math.sin(a)*d,z-.02+v*(h-.02))))(math.pi*u),24,10,dk,parent)
    return st
def altar(v):
    st=niche(1.02,1.80,.68); saint((-.03,.05,.70),1.42); box('sl',(0,-.08,.63),(1.46,.46,.12),st,None,(7,2,1),.006,.016)
    for i in range(3): [box('b',(-.45+j*.45+(i%2)*.10-.05,.0,.09+i*.18),(.44,.34,.172),st,None,(2,1,1),.008,.014) for j in range(3)]
    grid('cl',lambda u,q:Vector((-.24+.48*u,-.325-.012*math.sin(u*14)*q,.70-.42*q)) if q>.12 else Vector((-.24+.48*u,-.325+.35*(1-q/.12),.70)),30,18,cloth('altc','#4e1118','#94272e','#1a0407')); [grid('gb',lambda u,q:Vector((-.24+.48*u,-.336-.012*math.sin(u*14)*1,z+q*.022)),30,1,gold()) for z in (.29,.335)]
    for a,b in (((-.07,.40),(.07,.58)),((.07,.40),(-.07,.58))): bar((a[0],-.345,a[1]),(b[0],-.345,b[1]),.010,gold())
    for x,l in ((-.60,.20),(-.45,.11),(.46,.15),(.61,.23)): lathe('pn',[(.055,0),(.065,.018),(.002,.018)],brass(),None,20,loc=(x,-.16,.69)); candle((x,-.16,.705),.036,l)
    return (-.80,.80,-.08,2.72)
def votives(v):
    z0,z1=1.45,2.65; [box('b',((i-1)*.262,.02,(z0+z1)/2),(.258,.045,z1-z0),pit('Z'),None,(1,1,6),.004,.010) for i in range(3)]; [box('t',(0,-.010,z),(.84,.045,.06),pit('X'),None,(5,1,1),.003,.010) for z in (z0,z1)]; rnd=random.Random(8)
    def heart(x,z,s,m):
        P=[(x+s*.062*16*math.sin(t)**3/16,z+s*.0042*(13*math.cos(t)-5*math.cos(2*t)-2*math.cos(3*t)-math.cos(4*t))) for t in [TAU*i/26 for i in range(26)]]; prism('ht',P[::-1],-.035,-.012,m,None,.001,.006)
    for r in range(4):
        for i in range(3):
            x=-.25+i*.25+rnd.uniform(-.02,.02); z=z1-.19-r*.275; m=[silver(),pewter(),metal('sil2','#474f5a','#8d97a4','#d6dee6',.3)][(r+i)%3]; k=(r*2+i)%4
            if r==3 and i==1: continue
            if k==0: heart(x,z,1.15,m)
            elif k==1: box('cv',(x,-.022,z),(.034,.018,.15),m,None,(1,1,2),.001,.005); box('ch',(x,-.022,z+.025),(.10,.018,.034),m,None,(1,1,1),.001,.005)
            elif k==2: box('pm',(x,-.024,z-.02),(.062,.020,.08),m,None,(1,1,1),.001,.012); [bar((x-.024+q*.016,-.024,z+.01),(x-.028+q*.019,-.024,z+.075-.01*(q in (0,3))),.0085,m) for q in range(4)]; bar((x+.03,-.024,z-.02),(x+.058,-.024,z+.022),.0085,m)
            else: lathe('ov',[(.002,0),(.055,0),(.060,.008),(.050,.014),(.002,.018)],m,None,24,loc=(x,-.010,z),rot=(math.pi/2,0,0)); dome('fa',(x,-.030,z+.005),.028,m,None,'Y',.5)
            dome('nl',(x,-.022,z+.085),.009,fe())
    return (-.48,.48,1.36,2.76)
def pump(v):
    ir=metal('casti','#272d33','#525d66','#8d99a3',.5,.0); bfe_=bfe(); lathe('mn',[(.115,0),(.115,3.52)],ir,None,24,loc=(-.12,.05,0),wob=lambda a,q:.003*math.sin(a*3+q*30))
    for i in range(5): z=.36+i*.70; lathe('fl',[(.115,-.07),(.175,-.065),(.175,-.005),(.175,.005),(.175,.065),(.115,.07)],ir,None,24,loc=(-.12,.05,z)); rivets([(-.12+math.cos(a)*.150,.05+math.sin(a)*.150-.0,z+.075) for a in [math.pi+math.pi*(q+.5)/5 for q in range(5)]],.016,bfe_)
    log((.36,-.02,0),(.36,-.02,2.24),.115,None,None,.96,3); a,b=Vector((-.56,-.16,1.98)),Vector((.86,-.16,2.46)); log(a,b,.092,None,None,.95,8); lathe('pv',[(.002,0),(.085,0),(.085,.05),(.045,.055),(.045,.08),(.002,.08)],ir,None,22,loc=(.36,-.25,2.29),rot=(math.pi/2,0,0)); [ring('bd',tuple(a+(b-a)*q),.095,.014,bfe_,None,rot=(0,math.atan2(-(b-a).z,(b-a).x),math.pi/2)) for q in (.12,.88)]
    bar((-.50,-.17,1.96),(-.50,-.17,.60),.022,steel()); box('jn',(-.50,-.17,1.30),(.075,.06,.13),bfe_,None,(1,1,1),.002,.008); bar((-.50,-.17,.60),(-.30,-.14,.42),.022,steel()); [bar((.80,-.16,2.42),(.80,-.16,1.55),.013,bfe_)]; bar((.70,-.16,1.54),(.90,-.16,1.54),.022,pit('X'))
    for j in range(3): box('tk',(.02,-.02,.14+j*.27),(.92,.50,.26),pit('X'),None,(6,1,1),.006,.014)
    for x in (-.36,.40): box('ts',(x,-.285,.42),(.09,.03,.84),bfe_,None,(1,1,4),.003,.008); rivets([(x,-.305,z) for z in (.12,.42,.72)],.016,bfe_)
    w=plain('wat','#2c5a62','#7fc3c8',.12,5,.05,'#0a2026'); tube('sp',[(.10,-.28,.68),(.10,-.36,.69),(.10,-.40,.65)],.045,ir); lathe('dr',[(.022,0),(.030,.30),(.034,.63)],w,None,12,loc=(.10,-.41,0)); lathe('pd',[(.002,0),(.26,0),(.24,.012),(.002,.014)],w,None,30,loc=(.08,-.42,0),wob=lambda a,q:.03*math.sin(a*3)); return (-.74,1.00,-.12,3.56)
def cavein(v):
    rnd=random.Random(3); prism('dk',[(-1.0,0),(1.02,0),(.98,1.10),(.40,1.86),(-.84,2.36)],.40,.45,plain('blk','#050608','#0a0c10',1),None); log((-1.02,.0,-.02),(-.86,.02,2.40),.10,None,None,.95,4); log((1.04,.05,-.02),(.96,.10,1.12),.10,None,None,.95,6); box('spl',(.95,.08,1.22),(.10,.09,.24),endgrain(),None,(1,1,2),.02,.004,(.1,.25,0)); log((-1.12,.02,2.42),(.42,-.04,1.86),.115,None,None,.95,7); log((1.22,-.12,.58),(.12,-.02,1.76),.095,None,PIT(),.95,9)
    for i in range(70):
        f=i/70; r=rnd.uniform(.12,.30)*(1.1-.45*f); x=rnd.gauss(0,.46+.2*f); h=max(0,1.52*(1-(abs(x)/1.18)**1.5)); z=h*rnd.random()**.8*(1-.55*f); boulder((x,.38-.62*f-.25*(1-z/1.6),max(r*.5,z)),r,i,(1.1,.95,.85),i+3)
    for i in range(26): r=rnd.uniform(.03,.09); boulder((rnd.uniform(-1.25,1.25),-.42-rnd.random()*.18,r*.5),r,i,(1.2,1,.8),i+90)
    e=E('l',None,(-.62,-.50,.18)); mlamp(e); point((-.62,-.72,.30),5,(1,.6,.28),.06); return (-1.40,1.40,-.22,2.66)
def slot(v):
    """The pit of the great wheel: masonry cheeks, a timber frame; the wheel itself turns in it. R is its radius."""
    R=1.56; cz=R*.78; ms=lambda q:plain('mas%d'%(q%3),*(('#1f2329','#3d434c'),('#1a1e24','#353b44'),('#25292f','#454b55'))[q%3],rough=.85,scale=7,aod=.10,shade='#0a0c10'); top=3.40
    for i in range(10):
        for j in range(9): boulder((-1.72+i*.38+.12*N(i*3,j*2.3),.88+.1*N(i*2,j*3.1,4),.12+j*.38+.12*N(i*2.7,j*3,8)),.29+.06*N(i*5,j*4,2),i*3+j,(1,.5,1),i+j*11,None,plain('deep%d'%((i+j)%2),*(('#12151a','#262b33'),('#0e1115','#1f242b'))[(i+j)%2],rough=.8,scale=6,aod=.10,shade='#040507'))
    for s in (-1,1):
        for i in range(9): w=.19+.09*(i%2); box('ms',(s*(R*1.10+.10+w/2),-.02,.14+i*.29),(w,.40,.282),ms(i),None,(2,1,1),.010,.018); [box('mi',(s*(R*1.10+.16),.34+q*.32,.14+i*.29),(.24,.31,.282),ms(i+q),None,(1,1,1),.010,.016) for q in range(2)]
        log((s*(R*1.10+.02),-.16,-.02),(s*(R*1.10+.0),-.14,top),.115,None,None,.96,5+s)
    log((-R*1.36,-.20,top-.06),(R*1.36,-.20,top-.04),.125,None,None,.97,8); point((0,.55,.3),16,(.35,.75,.85),.3)
    w=plain('wat','#143a44','#3f8794',.10,5,.05,'#06161c'); box('wt',(0,.35,.02),(R*2.3,.9,.03),w,None,(20,6,1),.02,.0); return (-2.16,2.16,-.08,3.52)
def wheel(v):
    """Seen square on, its middle at the height of the eye; the light has no side, because it turns."""
    R=1.30; e=E('w',None,(0,0,1.75)); n=10; wt=[wood('wh%d'%q,'Z',*c) for q,c in enumerate((('#1c130b','#54391f','#8a6238'),('#150e08','#402b18','#6d4d2c')))]
    def rim(r0,r1,y0,y1,m):
        for i in range(n): 
            A=[TAU*(i+q/8)/n+(.004 if q==0 else -.004 if q==8 else 0) for q in range(9)]; P=[(math.cos(a)*r1,math.sin(a)*r1) for a in A]+[(math.cos(a)*r0,math.sin(a)*r0) for a in A[::-1]]; prism('rm',P,y0,y1,m,e,.003,.008)
    rim(R*.80,R*.915,-.20,-.13,wt[0]); rim(R*.80,R*.915,.13,.20,wt[1]); rim(R*.60,R*.65,-.18,-.13,wt[1])
    for i in range(n*2):
        q=E('b',e,(0,0,0),(0,-TAU*i/(2*n),0)); box('bk',(R*.955,-.04,-.03),(R*.235,.46,.052),wt[i%2],q,(1,1,1),.004,.007,(0,-.50,0)); box('bb',(R*.93,-.215,.045),(R*.15,.030,.030),bfe(),q,(1,1,1),.002,.005,(0,.55,0)); dome('rv',(R*.858,-.205,.0),.018,bfe(),q,'Y',.7)
    for i in range(n): q=E('s',e,(0,0,0),(0,-TAU*(i+.5)/n,0)); box('sp',(R*.44,-.12+.02*(i%2),0),(R*.86,.075,.095),wood('sp%d'%(i%2),'X',*(('#1c130b','#54391f','#8a6238'),('#150e08','#402b18','#6d4d2c'))[i%2]),q,(6,1,1),.004,.010); dome('rv',(R*.625,-.19,.0),.015,bfe(),q,'Y',.7)
    lathe('hb',fine([(.002,.0),(.09,.0),(.10,.05),(.16,.06),(.22,.10),(.235,.13),(.235,.20)],2)[::-1],bfe(),e,36,loc=(0,-.34,0),rot=(-math.pi/2,0,0)) if False else [lathe('hb',[(.002,0),(r,0),(r,d),(.002,d)],m,e,36,loc=(0,y,0),rot=(math.pi/2,0,0)) for r,d,y,m in ((.235,.10,-.15,bfe()),(.15,.06,-.25,bfe()),(.075,.10,-.30,steel()))]
    rivets([(math.cos(a)*.19,-.255,math.sin(a)*.19) for a in [TAU*q/8 for q in range(8)]],.016,steel(),e); return (-1.40,1.40,.35,3.15)
def even(): area((0,-3.6,1.75),(0,0,1.75),3.2,250,(1,.86,.68)); area((0,-3.0,5.2),(0,0,1.75),2.5,60,(.62,.76,1)); area((0,-3.0,-1.7),(0,0,1.75),2.5,45,(1,.8,.55))
wheel.lamp=even
# ---- on the floor ----
def cart(parent,sd=1,load=True):
    """Ore cart about 1.3 wide, standing on z=0."""
    bd=plain('tub','#33292a','#80604c',.55,5,.10,'#0d0a0a'); D=.36
    for s in (-1,1):
        for y in (-1,1): ring('wh',(s*.34,y*(D-.02),.135),.108,.026,bfe(),parent); lathe('hb',[(.002,0),(.045,0),(.045,.05),(.002,.055)],steel(),parent,18,loc=(s*.34,y*(D-.02)+.03,.135),rot=(math.pi/2,0,0)); [bar((s*.34+math.cos(a)*.03,y*(D-.02),.135+math.sin(a)*.03),(s*.34+math.cos(a)*.10,y*(D-.02),.135+math.sin(a)*.10),.013,bfe(),parent) for a in [TAU*q/5 for q in range(5)]]
        bar((s*.34,-D,.135),(s*.34,D,.135),.024,bfe(),parent)
    box('fr',(0,0,.27),(1.08,.56,.085),bfe(),parent,(4,1,1),.004,.012); z0,z1=.32,.82
    def side(P,name):
        bm=bmesh.new(); bm.faces.new([bm.verts.new(p) for p in P]); g=bmesh.ops.extrude_face_region(bm,geom=bm.faces[:]); n=(Vector(P[1])-Vector(P[0])).cross(Vector(P[2])-Vector(P[0])).normalized(); [setattr(v,'co',v.co-n*.025) for v in g['geom'] if isinstance(v,bmesh.types.BMVert)]; bmesh.ops.recalc_face_normals(bm,faces=bm.faces); finish(bm,name,bd,parent,jit=.004,bev=.006)
    a,b,c,d=.50,.63,.24,.35
    side([(-a,-c,z0),(a,-c,z0),(b,-d,z1),(-b,-d,z1)],'f'); side([(a,c,z0),(-a,c,z0),(-b,d,z1),(b,d,z1)],'b'); side([(a,-c,z0),(a,c,z0),(b,d,z1),(b,-d,z1)],'r'); side([(-a,c,z0),(-a,-c,z0),(-b,-d,z1),(-b,d,z1)],'l')
    tube('rm',[(-b,-d,z1),(b,-d,z1),(b,d,z1),(-b,d,z1)],.028,bfe(),parent,True)
    for x in (-.44,-.15,.15,.44): rivets([(x*1.06,-.345,.745),(x*.94,-.275,.40)],.019,bfe(),parent)
    for x in (-.30,.30): box('st',(x,-.315,.57),(.055,.020,.50),bfe(),parent,(1,1,3),.002,.006,(-.215,0,0))
    if load:
        rnd=random.Random(sd)
        for i in range(40): x,y=rnd.uniform(-.52,.52),rnd.uniform(-.26,.26); r=rnd.uniform(.07,.14); boulder((x,y,.80+.14*(1-(x/.56)**2)*(1-abs(y)/.4)+rnd.uniform(-.04,.05)),r,i,(1.05,1,.85),i+sd*9,parent,ore() if i%6==0 else None)
def cartnear(v): e=E('c',None,(0,0,0),(0,0,.16)); cart(e,3); return (-.86,.86,-.16,1.24)
def timbers(v):
    for i,(x0,x1,y,z) in enumerate(((-.66,.62,-.20,.075),(-.58,.68,-.02,.075),(-.66,.56,.17,.075),(-.60,.64,-.10,.205),(-.62,.60,.08,.205),(-.52,.60,-.01,.335))): log((x0,y,z),(x1,y+.02*N(i*3,1),z),.072,None,[pit(),PIT()][i%2],.96,i+2)
    for x in (-.74,.72): boulder((x,-.05,.06),.10,1,(1,1,.8),4)
    return (-.90,.90,-.14,.48)
def spoil(v):
    rnd=random.Random(7)
    for i in range(46): x=rnd.gauss(0,.34); y=rnd.uniform(-.24,.20); h=max(0,.40*(1-(abs(x)/.80)**1.4)); r=rnd.uniform(.07,.19); boulder((x,y,max(r*.45,h*rnd.random())),r,i,(1.1,1,.82),i)
    cluster((-.16,-.20,.10),.34,5,3,(-.22,-.4,1),.8); cluster((.32,-.22,.05),.22,4,5,(.35,-.4,1),.8); return (-1.0,1.0,-.18,.66)
def ingots(v):
    for r in range(3): [ingot((-.48+i*.32+r*.16,(r%2)*.02,r*.135),.295,.22,.130,.03*N(i,r),None,i+r) for i in range(4-r)]
    [ingot((-.33+i*.32,.22,0),.295,.2,.130,0,None,i) for i in range(3)]; ingot((.60,-.16,0),.295,.2,.130,.6,None,1); return (-.86,.86,-.14,.56)
# ---- its finds ----
def shard(n,x0,x1,h,y0,y1,sd,parent=None,shine=0):
    rnd=random.Random(sd)
    for i in range(n): f=rnd.random(); x=x0+(x1-x0)*f; r=rnd.uniform(.07,.17); boulder((x,rnd.uniform(y0,y1),max(r*.45,h*(1-abs(2*f-1)**1.6)*rnd.random())),r,i,(1.1,1,.82),i+sd*17,parent,ore() if shine and i%shine==0 else None)
def orecart(v):
    """On its side across the rails, its load spilled; `ore`: what is worth picking up."""
    e=E('c',None,(.60,.02,.52),(0,0,0)); e.rotation_euler=(.22,-1.16,.10); i=E('i',e,(0,0,-.55)); cart(i,3,False); o=E('ore')
    shard(40,-1.10,.55,.36,-.34,.20,3); log((-1.16,-.10,.05),(-.36,-.26,.10),.060,None,None,.95,3); cluster((-.58,-.32,.12),.38,6,3,(-.2,-.45,1),.95,o); [boulder((x,y,z),r,i,(1,1,.85),i+60,o,ore()) for i,(x,y,z,r) in enumerate(((-.18,-.36,.12,.11),(.12,-.34,.09,.09),(-.92,-.34,.08,.085),(.0,-.22,.27,.10),(-.36,-.10,.34,.10)))]
    return (-1.32,1.32,-.20,1.52),{'ore':[o]}
def barbara(v):
    st=niche(.92,1.72,.42); saint((-.05,.05,.44),1.34); box('sl',(0,-.10,.38),(1.40,.46,.11),st,None,(7,2,1),.006,.016); [box('b',(-.45+j*.30,-.01,.17),(.29,.40,.32),st,None,(1,1,1),.012,.016) for j in range(4)]
    boulder((-.66,-.05,.10),.14,1,(1,1,.8),3); boulder((.68,-.08,.08),.12,2,(1,1,.8),5); lathe('dp',fine([(.05,0),(.11,.02),(.12,.05),(.10,.055),(.06,.03),(.002,.025)],2),brass(),None,30,loc=(.36,-.24,.435)); tube('sp',[(.44,-.28,.475),(.50,-.31,.50)],.018,brass()); candle((-.38,-.24,.435),.036,.12); lathe('pn',[(.055,0),(.065,.018),(.002,.018)],brass(),None,20,loc=(-.38,-.24,.432)); return (-.86,.86,-.12,2.42)
def canary(v):
    log((-.40,0,0),(-.34,0,2.14),.058,None,None,.95,3); log((-.44,0,2.06),(.38,-.02,2.00),.046,None,None,.95,5); log((-.38,0,1.50),(.02,-.01,2.02),.036,None,PIT(),.95,7); [boulder((x,y,.06),r,i,(1.1,1,.8),i+2) for i,(x,y,r) in enumerate(((-.58,-.06,.14),(-.24,-.08,.13),(-.42,-.18,.12),(-.40,.14,.14)))]
    ring('hk',(.30,-.02,1.955),.028,.008,bfe()); c=E('cage',None,(.30,-.02,.98)); b=metal('cagem','#4e3510','#b1883a','#f0d184',.3,.1); R=.34
    lathe('ds',[(.002,-.09),(R*1.08,-.09),(R*1.12,-.05),(R*1.08,.0),(.002,.0)],metal('caged','#3e2a0e','#80602a','#c39c50',.35,.2),c,40)
    for q in range(16): a=TAU*(q+.5)/16; x,y=math.cos(a)*R,math.sin(a)*R; tube('wr',[(x,y,0),(x,y,.40),(x*.86,y*.86,.58),(x*.45,y*.45,.70),(0,0,.74)],.0085,b,c)
    for z,k in ((.02,1),(.38,1),): ring('hp',(0,0,z),R*k,.011,b,c,rot=(math.pi/2,0,0))
    ring('ey',(0,0,.80),.050,.010,b,c); bar((-R,0,.17),(R,0,.17),.011,pit('X'),c)
    y=E('bird',None,(.30,-.02,1.15)); ye=plain('can','#a87410','#f2c93a',.8,12,.05,'#4a2c06'); o=dome('bd',(0,0,.115),.098,ye,y,'Y',1); o.scale=(1.18,.9,.92); dome('hd',(.085,-.02,.205),.062,ye,y,'Y',1); lathe('bk',[(.018,0),(.002,.045)],plain('beak','#a8541a','#e2903a'),y,10,loc=(.140,-.03,.205),rot=(0,math.pi/2,0)); dome('ey',(.105,-.078,.220),.012,plain('ey','#080605','#181210',.2),y,'Y',.6); prism('tl',[(-.09,.09),(-.26,.03),(-.24,-.005),(-.07,.05)],-.02,.02,plain('can2','#8a5c0c','#c99a26',.8,12,.05,'#3a2205'),y,.002,.006); prism('wg',[(.02,.15),(-.10,.12),(-.17,.055),(-.02,.06)][::-1],-.105,-.075,plain('can2','#8a5c0c','#c99a26',.8,12,.05,'#3a2205'),y,.002,.008); [bar((x,-.01,.035),(x+.004,-.01,.0),.006,plain('beak','#a8541a','#e2903a'),y) for x in (-.012,.028)]
    return (-.80,.80,-.12,2.24),{'cage':[c],'bird':[y]}
def winch(v):
    """`lock`: the padlock on its wheel; `up`: the bucket it raised."""
    m=mrock; [boulder((math.cos(a)*1.02,.06+math.sin(a)*.36,.02),.17,i,(1.2,1,.7),i+3) for i,a in enumerate([TAU*q/18 for q in range(18)])]; w=plain('wat','#0c2a32','#2d6e7a',.08,4,.05,'#04110f'); lathe('wt',[(.002,0),(.98,0),(.98,.03),(.002,.03)],w,None,40,loc=(0,.06,-.0)).scale=(1,.36,1)
    for s in (-1,1): log((s*.98,-.12,0),(s*.60,.0,1.72),.066,None,None,.94,3+s); log((s*.84,.36,.02),(s*.62,.06,1.56),.048,None,PIT(),.95,6+s)
    log((-1.14,-.16,.09),(1.14,-.16,.09),.072,None,None,.97,2); log((-.76,.0,1.66),(.76,.0,1.68),.060,None,None,.97,5); log((-.62,-.02,1.26),(.60,-.02,1.26),.135,None,wood('drum','Z',dark='#3a2412',mid='#7a5632',light='#b0854f'),1,9)
    rp=plain('rope','#5e4a2a','#b09462',.9,30,.05,'#1c130a'); [ring('rp',(-.24+i*.058,-.02,1.26),.152,.026,rp,None,rot=(0,0,math.pi/2-.05)) for i in range(9)]
    tube('ck',[(.60,-.02,1.26),(.90,-.04,1.26),(.92,-.05,1.22),(.92,-.05,.96),(.96,-.05,.93),(1.14,-.06,.93)],.026,steel()); g=E('gr',None,(-.69,-.05,1.26)); k=15; prism('gw',[(math.cos(TAU*i/(k*4)+.05)*(.205 if i%4 in (0,1) else .165),math.sin(TAU*i/(k*4)+.05)*(.205 if i%4 in (0,1) else .165)) for i in range(k*4)],-.05,.03,bfe(),g,.001,.005); dome('hb',(0,-.055,0),.055,steel(),g,'Y',.7); [dome('hl',(math.cos(a)*.105,-.052,math.sin(a)*.105),.026,plain('hole','#020203','#050507',1),g,'Y',.2) for a in [TAU*q/5 for q in range(5)]]
    l=E('lock'); box('lk',(-.66,-.16,1.02),(.20,.07,.19),brass(),l,(2,1,2),.003,.018); ring('sh',(-.66,-.16,1.11),.062,.016,steel(),l,a0=0,a1=math.pi,sz=1.35); dome('kh',(-.66,-.198,1.03),.020,plain('hole','#020203','#050507',1),l,'Y',.3)
    u=E('up',None,(0,-.06,.02)); [box('st',(math.cos(a)*.235,math.sin(a)*.235,.19),(.098,.030,.38),pit('Z'),u,(1,1,2),.003,.007,(0,0,a+math.pi/2)) for a in [TAU*q/15 for q in range(15)]]; [ring('hp',(0,0,z),.254,.014,bfe(),u,rot=(math.pi/2,0,0)) for z in (.08,.30)]; tube('bl',[(-.24,0,.36),(-.15,0,.60),(0,0,.68),(.15,0,.60),(.24,0,.36)],.014,bfe(),u); rnd=random.Random(2); [boulder((rnd.uniform(-.16,.16),rnd.uniform(-.15,.12),.38+rnd.random()*.07),rnd.uniform(.06,.10),i,(1,1,.85),i+30,u,ore() if i%2 else None) for i in range(16)]
    return (-1.28,1.28,-.16,1.86),{'lock':[l],'up':[u]}
def keg(c,k=1,rot=(0,0,0),parent=None):
    e=E('keg',parent,c,rot); e.scale=(k,k,k); m=wood('stave','Z',dark='#2c1b0f',mid='#6d4a2c',light='#a37548'); n=16
    for q in range(n):
        a0,a1=TAU*q/n+.012,TAU*(q+1)/n-.012; grid('sv',lambda u,v:(lambda a,z:Vector((math.cos(a)*(.245+.065*math.sin(math.pi*z)),math.sin(a)*(.245+.065*math.sin(math.pi*z)),z*.66)))(a0+(a1-a0)*u,v),3,14,m,e)
    lathe('in',[(.235,.02),(.295,.33),(.235,.64)],plain('gap','#0c0805','#1a110a',1),e,24)
    for z in (.05,.17,.49,.61): r=.250+.065*math.sin(math.pi*z/.66); lathe('hp',[(r,z-.026),(r+.012,z-.024),(r+.012,z+.024),(r,z+.026)],bfe(),e,40)
    lathe('ld',[(.002,.615),(.225,.615),(.225,.63),(.002,.63)],wood('lid','X',dark='#2c1b0f',mid='#6d4a2c',light='#a37548'),e,30); return e
def powder(v):
    if v:
        shard(54,-1.02,1.02,.62,-.30,.26,5,None,9); log((-.92,-.20,.06),(-.18,-.30,.34),.052,None,wood('burnt','Z',dark='#0c0a09',mid='#2a221d',light='#4a3d34'),.9,3); [box('st',(x,-.36,.05),(.09,.03,.40),wood('burnt2','Z',dark='#0c0a09',mid='#2a221d',light='#4a3d34'),None,(1,1,2),.006,.006,(1.4,r,0)) for x,r in ((.34,.8),(.62,-.5),(.10,.2))]; return (-1.26,1.26,-.18,1.70)
    keg((-.60,.0,0)); keg((.62,.02,0),1.02,(0,0,1)); keg((.02,-.08,0),1.06,(0,0,2)); keg((-.29,.02,.68),.94,(0,0,.5)); keg((.36,.0,.69),.90,(0,0,1.7))
    tp=cloth('tarp','#30362a','#4b523d','#0a0c07')
    def f(u,q):
        x=-1.02+1.42*u; top=1.41-.05*N(u*3,q*2)-max(0,-(x+.50))*1.45-max(0,x-.10)*.10; y=.36-.74*min(1,q/.5); d=max(0,q-.5)*2; h=.50+.62*max(0,1-u*1.35); z=top if q<.5 else top-d*h; fo=math.sin(u*27+1.1*math.sin(u*9)+d*(.9-1.8*u)); k=.15*d**.7*(.6+.45*math.sin(u*7+1))   # it hangs in folds that open out toward the hem
        return Vector((x+.05*d*fo-.10*d*(.5-u),y-k*(1+fo)-.05*d,max(.012+.01*fo,z+.012*math.sin(u*24)*(1-d)+.05*d*math.sin(u*13+2)*(d>.0)-(.03*abs(math.sin(u*27/2)) if q<.5 else .03*abs(math.sin(u*27/2))*(1-d)))))
    grid('tarp',f,140,60,tp); rp=plain('fuse','#8a7a58','#dccfa8',.9,30,.03,'#3a2f1c'); tube('fs',[(.04,-.40,.60),(-.06,-.44,.34),(-.26,-.46,.10),(-.52,-.44,.02),(-.86,-.40,.03),(-1.12,-.36,.02)],.013,rp)
    e=E('lb',None,(.03,-.415,.40),(0,.06,0)); box('lb',(0,0,0),(.28,.010,.17),plain('card','#94876a','#d9cda8',.9,14,.04,'#3a2e1c'),e,(1,1,1),.001,.003); r=plain('warn','#5a0f14','#9a2a2e'); [bar((-s*.08,-.010,-.05),(s*.08,-.010,.05),.010,r,e) for s in (-1,1)]
    return (-1.26,1.26,-.18,1.70)
def vein(v):
    """A boulder with silver in it. Spent: only the split is left."""
    rnd=random.Random(2); big=[(0,.18,.62,.66),(-.40,.14,.52,.50),(.44,.16,.50,.52),(-.14,.18,1.22,.56),(.28,.2,1.18,.50),(-.40,.2,1.06,.44),(.04,.22,1.62,.38),(.42,.2,1.42,.36),(-.62,.10,.30,.36),(.70,.08,.28,.34)]
    for i,(x,y,z,r) in enumerate(big): boulder((x,y,z),r,[0,2,0,2,1,0,2,1,1,0][i],(1,.72,1.02),i+5)
    for i in range(26): a=rnd.uniform(-1,1); r=rnd.uniform(.05,.13); boulder((a*.98,-.34-rnd.random()*.12,r*.45),r,i,(1.1,1,.8),i+40)
    o=E('ore'); y=-.33; seam([(-.24,y+.12,1.90),(-.10,y+.04,1.62),(-.28,y+.02,1.36),(-.06,y,1.08),(-.20,y-.02,.80),(.02,y-.04,.52),(-.08,y-.04,.20)],.050,o,2); seam([(-.06,y,1.08),(.22,y+.02,1.30),(.34,y+.06,1.62)],.040,o,3); seam([(-.20,y-.02,.80),(-.46,y+.0,.58),(-.56,y,.30)],.036,o,5)
    cluster((.06,y-.02,.66),.52,8,3,(.05,-.5,1),1.05,o); cluster((-.50,y+.08,1.02),.30,5,8,(-.6,-.5,.8),.8,o); cluster((.52,y+.06,.92),.30,5,6,(.6,-.5,.7),.8,o)
    k=plain('split','#040608','#0b0f14',1); [tube('sp',[(x,q+.05,z) for x,q,z in P],w,k) for P,w in (([(-.24,y+.12,1.90),(-.10,y+.04,1.62),(-.28,y+.02,1.36),(-.06,y,1.08),(-.20,y-.02,.80),(.02,y-.04,.52),(-.08,y-.04,.20)],.030),([(-.06,y,1.08),(.22,y+.02,1.30),(.34,y+.06,1.62)],.024))]
    return (-1.18,1.18,-.18,2.12),{'ore':[o]}
def brazier(v):
    for s in (-1,1):
        for x in (.72,1.18): [log((s*x,y,0),(s*x,y,.30),.055,None,None,.97,x*9+y) for y in (-.10,.14)]
        for y in (-.09,.11): box('st',(s*.95,y,.345),(.82,.19,.065),pit('X'),None,(6,1,1),.006,.014)
    bl=cloth('blk2','#26352f','#51695c','#0a100d'); [box('bl',(.95,-.0,.40+i*.050),(.44-.02*i,.32,.048),bl,None,(6,3,1),.008,.022) for i in range(3)]; lathe('cup',[(.055,0),(.062,.02),(.060,.14),(.066,.15),(.054,.15),(.002,.03)],pewter(),None,24,loc=(-1.02,-.06,.378)); ring('ch',(-.955,-.06,.455),.036,.009,pewter(),a0=-1.6,a1=1.6)
    for q in range(3): a=TAU*q/3+math.pi*1.5; tube('lg',[(math.cos(a)*.18,math.sin(a)*.18,.52),(math.cos(a)*.16,math.sin(a)*.16,.34),(math.cos(a)*.30,math.sin(a)*.30,.0)],.024,bfe())
    for q in range(14): a=TAU*q/14; tube('br',[(math.cos(a)*.20,math.sin(a)*.20,.48),(math.cos(a)*.34,math.sin(a)*.34,.62),(math.cos(a)*.42,math.sin(a)*.42,.92)],.014,bfe())
    for r,z in ((.20,.48),(.335,.62),(.40,.80),(.425,.92)): ring('hp',(0,0,z),r,.018,bfe(),None,rot=(math.pi/2,0,0))
    lathe('pn',[(.002,.47),(.20,.48),(.30,.58),(.29,.60),(.002,.50)],bfe(),None,30); t=NT('coal'); t.out((.42,.09,.02,1),.9,emit=(1,.20,.03),es=.55); rnd=random.Random(4)
    for i in range(46): a=rnd.random()*TAU; q=rnd.random()**.5*.34; boulder((math.cos(a)*q,math.sin(a)*q,.70+.17*rnd.random()),rnd.uniform(.05,.085),i,(1,1,.85),i,None,t.m if i%3 else plain('coal0','#120d0b','#2b211c',.9))
    point((0,-.05,1.05),22,(1,.5,.18),.15); return (-1.32,1.32,-.12,1.02)
def shiftbell(v):
    for s in (-1,1): log((s*.80,-.05,0),(s*.66,0,1.92),.070,None,None,.95,3+s); log((s*1.06,.05,0),(s*.72,.02,.80),.050,None,PIT(),.95,6+s)
    log((-.92,0,1.82),(.92,0,1.84),.080,None,None,.97,5); box('ls',(-.24,-.06,.95),(.54,.035,.72),pit('Z'),None,(3,1,4),.004,.010); log((-.68,-.02,.60),(.68,-.02,.62),.040,None,PIT(),.97,8); log((-.70,-.02,1.28),(.70,-.02,1.28),.040,None,PIT(),.97,9)
    from prison import leafpaper; leafpaper((-.24,-.085,1.28),.44,.60,.02,3)
    b=E('bell',None,(.28,0,1.74)); m=metal('bronze','#4a3010','#a5762c','#f0cd7c',.30,.35); lathe('bl',fine([(.07,-.10),(.15,-.115),(.205,-.20),(.225,-.36),(.25,-.50),(.30,-.585),(.345,-.64),(.325,-.655),(.27,-.60),(.002,-.55)],3)[::-1],m,b,48); [ring('bd',(0,0,z),r,.0085,m,b,rot=(math.pi/2,0,0)) for z,r in ((-.185,.202),(-.21,.212),(-.52,.262),(-.545,.274))]
    ring('ey',(0,0,-.055),.055,.018,bfe(),b); dome('cl',(0,0,-.70),.062,bfe(),b,'Y',1); bar((0,0,-.55),(0,0,-.70),.016,bfe(),b); [bar((-s*.06,-.236,-.42),(s*.06,-.228,-.29),.010,metal('bronz2','#2c1c08','#6a4a1a','#a87c34'),b) for s in (-1,1)]; [box('hm',(s*.055,-.236,-.30),(.055,.02,.028),metal('bronz2','#2c1c08','#6a4a1a','#a87c34'),b,(1,1,1),0,.003,(0,-s*.75,0)) for s in (-1,1)]
    return (-1.20,1.20,-.12,2.06),{'bell':[b]}
PIECES={n:(f,v) for n,f,v in ((k if isinstance(k,tuple) else (k.__name__,k,0)) for k in (door,post,lamp,sprags,crystals,oreface,('rift',rift,0),('rift2',rift,1),sidedrift,lagging,tools,tallies,bullion,altar,votives,pump,cavein,slot,wheel,cartnear,timbers,spoil,ingots,
    orecart,barbara,canary,winch,('powder',powder,0),('powder1',powder,1),vein,brazier,shiftbell))}
if __name__=='__main__': run(PIECES)
