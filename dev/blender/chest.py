import sys,os,math,random; PX=float(os.environ.get('PX','300')); sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
W,D,H,LH=1.36,.84,.70,.36   # width, depth, body height, rise of the lid
YAW=math.radians(-17)
def arc_band(name,x0,x1,o0,o1,a0,a1,mat,parent,nx=8,na=6,jit=.004,bev=.007,ry=D/2+.02,rz=LH,thick=None,seed=None,smooth=False):
    """A slab bent over the lid's barrel: o0..o1 offsets from the barrel's surface, a0..a1 angles (0 = front lip, pi = back)."""
    bm=bmesh.new(); seed=random.random()*50 if seed is None else seed
    def P(i,j,k):
        x=x0+(x1-x0)*i/nx; a=a0+(a1-a0)*j/na; o=o1 if k else o0
        if k and thick: o=o0+thick(x,a)
        return Vector((x,-math.cos(a)*(ry+o)-D/2,math.sin(a)*(rz+o)))
    V=[[[bm.verts.new(P(i,j,k)) for k in (0,1)] for j in range(na+1)] for i in range(nx+1)]
    for i in range(nx):
        for j in range(na):
            for k in (0,1): bm.faces.new([V[i][j][k],V[i+1][j][k],V[i+1][j+1][k],V[i][j+1][k]])
    for i in range(nx):
        for j in (0,na): bm.faces.new([V[i][j][0],V[i+1][j][0],V[i+1][j][1],V[i][j][1]])
    for j in range(na):
        for i in (0,nx): bm.faces.new([V[i][j][0],V[i][j+1][0],V[i][j+1][1],V[i][j][1]])
    return finish(bm,name,mat,parent,jit,3.,bev,smooth=smooth,seed=seed)
def snow_cap(parent,mat):
    """A drift on the crown: thick in the middle, a torn, lumpy edge; what is too thin is not there."""
    nx,na=110,60; bm=bmesh.new(); g=[]
    for i in range(nx+1):
        row=[]
        for j in range(na+1):
            x=-W/2-.03+(W+.06)*i/nx; a=.55+1.95*j/na
            u=(a-1.72)/.62; edge=1-u*u+noise.noise(Vector((x*2.6,a*1.6,3)))*.8+noise.noise(Vector((x*8,a*5,9)))*.3
            ex=min(1,(W/2+.03-abs(x))/.10); t=.052*max(-1.6,min(1,edge*1.5))*(1+.3*noise.noise(Vector((x*5,a*3,1))))-.05*(1-ex)**2; t=max(t,-.034)
            co=Vector((x,-math.cos(a)*(D/2+.044+t)-D/2,math.sin(a)*(LH+.024+t))); row.append(bm.verts.new(co))
        g.append(row)
    for i in range(nx):
        for j in range(na): bm.faces.new([g[i][j],g[i+1][j],g[i+1][j+1],g[i][j+1]])
    return finish(bm,'snowcap',mat,parent,jit=0,bev=0,smooth=True,idx=90)
def coins(parent,gold,silver,n=760):
    """A heap: coins lie on a mound, tipped every way, the top ones standing up a little."""
    random.seed(11); bm=bmesh.new(); bmesh.ops.create_cone(bm,cap_ends=True,segments=22,radius1=.047,radius2=.047,depth=.013)
    es=[e for e in bm.edges if len(e.link_faces)==2 and e.calc_face_angle(0)>1]; bmesh.ops.bevel(bm,geom=es,offset=.004,segments=2,affect='EDGES')
    me=bpy.data.meshes.new('coin'); bm.to_mesh(me); bm.free(); ms=me.copy(); me.materials.append(gold); ms.materials.append(silver)
    hz=lambda x,y:H-.12+.19*math.exp(-((x-.10)/.40)**2-((y-.04)/.30)**2)+.05*noise.noise(Vector((x*5,y*5,2)))
    out=[]
    for i in range(n):
        x=random.uniform(-W/2+.10,W/2-.10); y=random.uniform(-D/2+.10,D/2-.10)
        o=bpy.data.objects.new('coin',ms if random.random()<.13 else me); bpy.context.collection.objects.link(o); o.parent=parent
        o.location=(x,y,hz(x,y)+random.uniform(-.015,.025)); o.rotation_euler=(random.gauss(0,.42),random.gauss(0,.42),0); o.pass_index=100+i%60; out.append(o)
    m=plainheap(parent,hz); out.append(m); return out
def plainheap(parent,hz):
    bm=bmesh.new(); n=24; V=[[bm.verts.new((-W/2+.06+(W-.12)*i/n,-D/2+.06+(D-.12)*j/n,0)) for j in range(n+1)] for i in range(n+1)]
    for r in V:
        for v in r: v.co.z=hz(v.co.x,v.co.y)-.02
    for i in range(n):
        for j in range(n): bm.faces.new([V[i][j],V[i+1][j],V[i+1][j+1],V[i][j+1]])
    return finish(bm,'heap',metal('oldgold','#3a2008','#7a5216','#c08a2c',.4),parent,jit=.01,freq=20,bev=0,idx=99)
def lathe(name,prof,mat,parent,seg=28,idx=None):
    bm=bmesh.new(); R=[[bm.verts.new((r*math.cos(2*math.pi*k/seg),r*math.sin(2*math.pi*k/seg),z)) for k in range(seg)] for r,z in prof]
    for a,b in zip(R,R[1:]):
        for k in range(seg): bm.faces.new([a[k],a[(k+1)%seg],b[(k+1)%seg],b[k]])
    return finish(bm,name,mat,parent,jit=0,bev=0,smooth=True,idx=idx)
def build():
    random.seed(4); sc=reset(); E=lambda n,p=None:(lambda o:(bpy.context.collection.objects.link(o),setattr(o,'parent',p),o)[2])(bpy.data.objects.new(n,None))
    root=E('root'); root.rotation_euler=(0,0,YAW); lid=E('lid',root); lid.location=(0,D/2,H)
    wd=wood('body','X',dark='#24170e',mid='#573a22',light='#86603a',frost=.11); we=wood('ends','Y',dark='#24170e',mid='#573a22',light='#86603a',frost=.11); wl=wood('lidw','X',dark='#291a10',mid='#634226',light='#926a40'); fe=iron('iron',frost=.12); fl=iron('ironlid')
    br=metal('brass','#5a3a10','#a97c2e','#f0cf7a',.28,.35); st=metal('steel','#262b36','#5a6478','#b9c5da',.32)
    red=plain('lining','#4a1216','#6f1f22',.85,9); dk=plain('dark','#140c07','#24160c',.9)
    # --- body: four boards a side, a floor, a dark inside
    n=4; bh=H/n
    for i in range(n):
        z=bh*(i+.5)
        box('fb%d'%i,(0,-D/2+.025,z),(W-.02,.05,bh-.010),wd,root,(10,1,2),.006)
        box('bb%d'%i,(0,D/2-.025,z),(W-.02,.05,bh-.010),wd,root,(10,1,2),.006)
        for s in (-1,1): box('eb',(s*(W/2-.025),0,z),(.05,D-.10,bh-.010),we,root,(1,8,2),.006)
    box('floor',(0,0,.03),(W-.1,D-.1,.04),dk,root)
    box('plinthF',(0,-D/2-.012,.045),(W+.05,.05,.09),wd,root,(10,1,1),.006); 
    for s in (-1,1): box('plinthE',(s*(W/2+.012),0,.045),(.05,D+.03,.09),we,root,(1,8,1),.006)
    # rim of iron round the mouth
    box('rimF',(0,-D/2-.006,H-.028),(W+.03,.032,.052),fe,root,(12,1,1),.003); box('rimB',(0,D/2,H-.028),(W+.03,.032,.052),fe,root,(12,1,1),.003)
    for s in (-1,1): box('rimE',(s*(W/2+.004),0,H-.028),(.032,D+.02,.052),fe,root,(1,8,1),.003)
    # straps, corner irons, studs
    for sx in (-.44,.44):
        box('strap',(sx,-D/2-.018,H/2),(.105,.026,H-.03),fe,root,(1,1,8),.004)
        for z in (.13,.30,.47,.60): dome('riv',(sx,-D/2-.034,z),.021,fe,root,'Y',.7)
    for s in (-1,1):
        box('cornF',(s*(W/2-.045),-D/2-.016,H/2),(.10,.024,H-.04),fe,root,(1,1,8),.004); box('cornE',(s*(W/2+.012),-D/2+.045,H/2),(.024,.11,H-.04),fe,root,(1,1,8),.004)
        box('cornB',(s*(W/2+.012),D/2-.05,H/2),(.024,.10,H-.04),fe,root,(1,1,8),.004)
        for z in (.15,.36,.57):
            dome('riv',(s*(W/2-.045),-D/2-.030,z),.019,fe,root,'Y',.7); dome('riv',(s*(W/2+.026),-D/2+.05,z),.019,fe,root,'X',.7); dome('riv',(s*(W/2+.026),D/2-.05,z),.019,fe,root,'X',.7)
        # carrying ring on its plate
        box('hplate',(s*(W/2+.012),0,.46),(.024,.26,.11),fe,root,(1,4,1),.003); ring('handle',(s*(W/2+.055),0,.37),.115,.019,fe,root,rot=(0,s*.16,math.pi/2),a0=math.pi,a1=2*math.pi+.001,sz=1.0,idx=80)
        for y in (-.115,.115): dome('hub',(s*(W/2+.045),y,.40),.034,fe,root,'X',1)
    # lock plate (a shield), staple, padlock
    prism('plate',[(-.135,.655),(.135,.655),(.150,.52),(.105,.40),(0,.325),(-.105,.40),(-.150,.52)],-D/2-.028,-D/2-.004,br,root,.002,.008,idx=81)
    for x,z in ((-.11,.62),(.11,.62),(-.085,.42),(.085,.42)): dome('priv',(x,-D/2-.030,z),.014,br,root,'Y',.7)
    lock=E('lock',root); lock.location=(0,-D/2-.075,.535)
    shack=ring('shackle',(0,0,0),.052,.0135,st,lock,a0=-.15,a1=math.pi+.15,idx=82,sz=1.25)
    for s in (-1,1): tube('leg',[(s*.052,0,.0),(s*.052,0,-.06)],.0135,st,lock,idx=82)
    prism('lockb',[(-.092,-.035),(.092,-.035),(.098,-.12),(.078,-.195),(0,-.222),(-.078,-.195),(-.098,-.12)],-.036,.036,st,lock,.002,.012,idx=83)
    box('esc',(0,-.040,-.115),(.05,.012,.085),br,lock,(1,1,1),.001,.004,idx=84)
    k=plain('hole','#020203','#050507',1); dome('kh',(0,-.047,-.100),.016,k,lock,'Y',.3,idx=85); box('ks',(0,-.047,-.127),(.013,.008,.045),k,lock,(1,1,1),0,.002,idx=85)
    # --- lid (origin = the hinge line; the barrel runs from y=-D to 0)
    ns=8
    for i in range(ns):
        a0=math.pi*(i+.035)/ns; a1=math.pi*(i+1-.035)/ns
        arc_band('slat%d'%i,-W/2-.015,W/2+.015,-.045,0,a0,a1,wl,lid,10,3,.006)
    for s in (-1,1): # end boards of the barrel
        poly=[(-math.cos(math.pi*q/20)*(D/2-.012)-D/2,math.sin(math.pi*q/20)*(LH-.030)) for q in range(21)]
        bm=bmesh.new(); x0,x1=s*(W/2-.055),s*(W/2-.008); a=[bm.verts.new((x0,p[0],p[1]+.0)) for p in poly]; b=[bm.verts.new((x1,p[0],p[1])) for p in poly]
        bm.faces.new(a); bm.faces.new(b[::-1]); [bm.faces.new([a[q],a[(q+1)%21],b[(q+1)%21],b[q]]) for q in range(21)]
        finish(bm,'cap',we,lid,.003,3,.006)
    arc_band('lining',-W/2+.06,W/2-.06,-.062,-.050,.05,math.pi-.05,red,lid,16,16,.006,0,smooth=True)
    # iron lip, straps over the barrel, end hoops
    box('lipF',(0,-D-.022,.030),(W+.09,.036,.066),fl,lid,(12,1,1),.004); box('lipB',(0,.020,.030),(W+.09,.036,.066),fl,lid,(12,1,1),.004)
    for s in (-1,1): box('lipE',(s*(W/2+.028),-D/2,.030),(.036,D+.06,.066),fl,lid,(1,8,1),.004)
    for sx,w in ((-.44,.11),(.44,.11),(-W/2+.025,.085),(W/2-.025,.085)):
        arc_band('hoop',sx-w/2,sx+w/2,.002,.026,.168,math.pi-.168,fl,lid,1,22,.003)
        for q in range(1,7):
            a=.17+(math.pi-.34)*(q-.4)/6.2; dome('riv',(sx,-math.cos(a)*(D/2+.048)-D/2,math.sin(a)*(LH+.028)),.018,fl,lid,'Z',.9)
    box('tab',(0,-D-.048,.032),(.11,.022,.072),fl,lid,(1,1,1),.002,idx=87)
    for q in (-.033,.033): dome('hr',(q,-D-.062,.036),.014,fl,lid,'Y',.7)
    hasp=E('hasp',lid); hasp.location=(0,-D-.050,-.008); tube('pin',[(-.05,0,0),(.05,0,0)],.013,fl,hasp,idx=86)
    prism('haspb',[(-.042,0),(.042,0),(.038,-.13),(0,-.155),(-.038,-.13)],-.012,.010,fl,hasp,.002,.006,idx=86)
    snow=plain('snow','#a9bdd6','#d3e0ee',.9,5,.05,'#6d8ab2'); snow_cap(lid,snow)
    # treasure
    gold=metal('gold','#7a4a0c','#d79a2b','#ffe79a',.22); silver=metal('silver','#5b6470','#aab4c0','#f2f6fb',.22)
    tr=coins(root,gold,silver)
    cup=lathe('cup',[(0,.0),(.075,.0),(.070,.018),(.020,.035),(.018,.10),(.045,.125),(.082,.17),(.090,.25),(.080,.25),(.070,.18),(0,.14)],gold,root,idx=170); cup.location=(-.40,.02,H-.06); cup.rotation_euler=(.10,-.22,0); tr.append(cup)
    cr=E('crown',root); cr.location=(.16,.03,H+.085); cr.rotation_euler=(-.30,.16,.2); band=lathe('band',[(.130,0),(.137,.0),(.137,.055),(.130,.055),(.130,0)],gold,cr,40,171); tr+= [band]
    gem=metal('ruby','#5a0a12','#a3202c','#ff8a86',.15)
    for q in range(8):
        a=2*math.pi*q/8; e=(math.cos(a)*.134,math.sin(a)*.134); o=prism('pt',[(-.036,0),(.036,0),(.020,.055),(0,.115),(-.020,.055)],-.005,.005,gold,cr,0,.002,idx=171); o.location=(*e,.045); o.rotation_euler=(0,0,a+math.pi/2); tr.append(o)
        g=dome('gem',(math.cos(a)*.142,math.sin(a)*.142,.028),.018,gem,cr,'Y',1,idx=172); tr.append(g); g=dome('orb',(e[0],e[1],.168),.013,gold,cr,'Y',1,idx=171); tr.append(g)
    ds=box('dust',(0,0,.10),(W-.12,D-.12,.05),dk,root) # what is left when it is empty
    lone=[]
    for x,y,a in ((-.22,-.02,.2),(.05,.12,1),(.33,.05,2)):
        o=tr[0].copy(); bpy.context.collection.objects.link(o); o.location=(x,y,.14); o.rotation_euler=(.1,.05,a); lone.append(o)
    # light: the lantern from the left, a cold window from behind right
    area((-3.2,-3.4,2.6),(0,0,.6),1.0,330,(1,.78,.52)); area((2.8,2.2,3.4),(0,0,.7),1.6,150,(.50,.68,1)); area((.4,-5,2.2),(0,0,.5),3,42,(.80,.86,1))
    glow=[point((-.25,-.02,H+.16),0,(1,.70,.26),.12),point((.28,-.05,H+.18),0,(1,.70,.26),.12)]
    camera(9.0,2.75,-1.10,1.10,-.34,1.86,PX)
    return dict(sc=sc,lid=lid,lock=lock,hasp=hasp,tr=tr,lone=lone,dust=ds,glow=glow,shack=shack)
OPEN=107                                                     # degrees the lid stands open (LID_OPEN in js/scene-room-art.js)
def layers(s,out):
    """Five stills: the game turns the lid between them (chestLidAt, js/scene-room-art.js), so no motion is stored."""
    lid=[o for o in bpy.data.objects if under(o,s['lid'])]; rest=[o for o in bpy.data.objects if o not in lid]
    def pose(a,full,lock=True):
        s['lid'].rotation_euler=(-math.radians(a),0,0); s['hasp'].rotation_euler=(math.radians(a),0,0)
        s['lock'].rotation_euler=(0,0 if lock else .42,0); s['lock'].location.z=.535 if lock else .52
        for o in s['tr']: o.hide_render=not full
        for o in s['lone']: o.hide_render=full or lock
        for l in s['glow']: l.data.energy=13 if full else 0
    for name,a,full,lock,hid in (('shut',0,False,True,[]),('full',OPEN,True,False,lid),('bare',OPEN,False,False,lid),('lidout',0,False,True,rest),('lidin',OPEN,False,False,rest)):
        pose(a,full,lock); unseen(hid); render(f'{out}/chest_{name}.exr')
if __name__=='__main__': s=build(); s['sc'].cycles.samples=int(sys.argv[2]) if len(sys.argv)>2 else 28; layers(s,sys.argv[1])
