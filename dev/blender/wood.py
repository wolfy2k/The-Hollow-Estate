"""The winter woods: spruces and birches by the road, rimed spruces, snow ghosts and scree on the summit.
   python wood.py <out> [name ...]     units and helpers as in furniture.py; its light is the moon's"""
from road import *
from summit import rock,rime,bank
NEEDLE=(('#16281f','#3f6350'),('#12231d','#35574a'),('#1b2e24','#4a6e58'))
RIMED=(('#33454a','#8ba3ad'),('#2b3c44','#7d97a4'),('#3a4d55','#9ab1bb'))
def needle(q=0,frost=False): return plain(('frost%d' if frost else 'fir%d')%(q%3),*(RIMED if frost else NEEDLE)[q%3],rough=.85,scale=7,aod=.10,shade='#0e161b' if frost else '#070d0d')
bark=lambda:wood('bark','Z',dark='#120d0b',mid='#33271f',light='#5c4a3c')
def bough(z,a,L,wide,dr,hang,snowy,sd,q=0,x0=0,y0=0,frost=False):
    """One bough from the trunk at height z towards a, L long: it sinks by dr of its length and its tip turns up; twigs hang from both its
    edges in a ragged fringe, snow (0..1) lies along its back."""
    X=Vector((math.cos(a),math.sin(a),0)); Y=Vector((-math.sin(a),math.cos(a),0)); o=Vector((x0,y0,z)); bend=.10*N(sd*3.1,1)
    spine=lambda u:o+X*(L*u)+Y*(L*bend*u*u)+Vector((0,0,-dr*L*(1.25*u-.42*u**4)))
    W=lambda u:wide*L*(.30+.70*math.sin(math.pi*min(1,.16+.80*u)))*(1-.86*u**3.2); teeth=max(5,round(L*11))
    def leaf(u,v):
        s=2*v-1; e=abs(s); t=abs((u*teeth+(.5 if s>0 else 0)+.3*N(u*5,s,sd))%1-.5)*2; jag=(.45+.55*t)*(.75+.5*abs(N(u*9,s*2,sd)))
        return spine(u)+Y*(s*W(u)*.5*(.72+.28*t if e>.7 else 1))+Vector((0,0,-hang*(e**1.6)*jag*(.55+.45*math.sin(math.pi*min(1,u+.12)))))+X*(.10*L*(t-.5)*e**2)
    grid('leaf',leaf,teeth*4,8,needle(q,frost))
    if snowy<=0: return
    a0,a1=.10+.10*abs(N(sd,7)),.62+.36*snowy
    def heap(u,v):
        s=2*v-1; r=a0+(a1-a0)*u; k=max(0,1-abs(2*u-1)**3)*max(0,1-abs(s)**3); lump=.70+.55*N(u*L*7+sd,s*1.5,sd)+.25*N(u*L*17,s*3,sd+2)
        w=W(r)*(.20+.34*snowy)*(.80+.55*N(u*L*8,sd,3)); return spine(r)+Y*(s*w)+Vector((0,0,-hang*.55*abs(s)**1.6*(.4+.5*snowy)+(.026+.075*snowy)*(k*lump*1.3-.42)))
    grid('snow',heap,max(14,int(L*26)),8,snow(),None,idx=90)
def fir(v,H=4.1,R=.92,n=118,snowy=.5,lean=0.,gap=.07,dr=.62,bare=.42,ragged=.30,frost=False):
    """A mountain spruce H high and R to each side: boughs in a spiral up the trunk, the old ones hanging, the young ones reaching up; the
    wind has torn some away (gap). bare: how high the trunk shows, ragged: how uneven its outline is."""
    rnd=random.Random(v*17+3); at=lambda z:lean*max(0,z/H)**1.6
    tube('trunk',[(at(z),0,z) for z in [bare*2*i/6-.05 for i in range(7)]],.060+.012*H,bark())
    co=lathe('core',[(.002,H*.88),(R*.09,H*.72),(R*.24,H*.34),(R*.27,bare+.30),(.05,bare+.02)],plain('core','#060b0a','#0d1614',1),None,14)
    for q in co.data.vertices: q.co.x+=at(q.co.z)
    for i in range(n):
        f=((i+rnd.random())/n)**1.06; z=bare+(H*.95-bare)*f; a=i*2.39996+rnd.uniform(-.35,.35)
        if rnd.random()<gap and .08<f<.85: continue
        prof=(1-f)**.86*min(1,.66+3.2*f)*(1+.13*math.sin(f*19+v*2)); L=R*prof*(1-ragged*.5+ragged*rnd.random())+.045
        sink=dr*(1-f)**.55*(.75+.5*rnd.random())-.10*f; bough(z+.10*(1-f),a,L,.66-.10*f,sink,(.11+.17*(1-f))*(.75+.5*rnd.random()),max(0,snowy*rnd.uniform(.35,1.45)-(.12 if rnd.random()<.25 else 0)),v*100+i*7,i,at(z),0,frost)
    tube('top',[(at(H*.9),0,H*.90),(at(H),0,H+.02)],.016,needle(1)); [bough(H*(.945+.02*k),a,.10+.03*rnd.random(),.7,.15,.05,snowy,v*7+k,k,at(H),0,frost) for k,a in enumerate((.2,2.2,4.1))]
    lathe('cap',[(.002,.11),(.013,.08),(.024,.02),(.010,-.02)],snow(),None,10,90,loc=(at(H),0,H-.04))
    return (-R*1.25+min(0,lean),R*1.25+max(0,lean),-.06,H+.14)
def birch(v,H=3.7,lean=.25):
    """A birch in winter: a white, scarred trunk that bends, limbs reaching up and out, fine twigs hanging from them."""
    rnd=random.Random(v*13+5); w=NT('birchb'); tc=w.n('ShaderNodeTexCoord').outputs['Object']
    scar=w.noise(w.n('ShaderNodeMapping',i={'Vector':tc,'Scale':(4,4,26)}).outputs[0],1.6,3,.6); c=w.ramp(scar,[(.40,hexc('#14161c')),(.47,hexc('#5f6670')),(.54,hexc('#aeb6c0')),(.72,hexc('#d9dee4'))]); m=w.out(c,.8,0,scar,.4,.2)
    tw=plain('twig','#4a4a54','#8f97a5',.9,9,.03,'#26262e'); at=lambda f:Vector((lean*(1 if v%2 else -1)*f**1.5+.05*math.sin(f*5+v),.03*math.sin(f*7+v),H*.90*f)); th=lambda f:.085*(1-f)**.75+.012
    def limb(P,r0,r1,mat,idx=None):
        cu=bpy.data.curves.new('limb','CURVE'); cu.dimensions='3D'; cu.bevel_depth=1; cu.bevel_resolution=3; sp=cu.splines.new('POLY'); sp.points.add(len(P)-1)
        for i,(p,q) in enumerate(zip(sp.points,P)): p.co=(*q,1); p.radius=r0+(r1-r0)*i/(len(P)-1)
        return link(cu,'limb',mat,None,idx)
    P=[at(i/16) for i in range(17)]; cu=limb(P,1,1,m).data; [setattr(p,'radius',th(i/16)) for i,p in enumerate(cu.splines[0].points)]; cu.splines[0].points[0].radius=.13
    def spray(p,d,L,r,deep,k):
        Q=[p]; q=p.copy(); d=d.copy()
        for i in range(7): d=(d+Vector((rnd.uniform(-.16,.16),rnd.uniform(-.16,.16),-.30*(1 if deep<2 else .30)*(i/6)))).normalized(); q=q+d*L/7; Q.append(q.copy())
        limb(Q,r,r*.30,tw if deep<2 else m,HAIR+20+k%3 if deep<2 else None)
        if deep==2: ribs=Q[1:6]; grid('snow',lambda u,q_:(lambda t:ribs[min(3,int(t))].lerp(ribs[min(3,int(t))+1],t-min(3,int(t)))+Vector((0,(q_-.5)*r*2.2,r*.75+.020*math.sin(math.pi*q_)*math.sin(math.pi*u)*(1+.7*N(u*9,k)))))(u*4),16,4,snow(),None,idx=90)
        if deep:
            for j in range(7 if deep==2 else 6):
                i=min(7,1+j); s=1 if j%2 else -1; e=(d*.7+Vector((s*rnd.uniform(.4,.9),rnd.uniform(-.7,.7),rnd.uniform(-.25,.45)))).normalized(); spray(Q[i],e,L*rnd.uniform(.40,.72),max(.0042,r*.36),deep-1,k+j)
    for b in range(9):
        f=.30+b*.080; s=1 if (b+v)%2 else -1; a=rnd.uniform(.35,.85); spray(at(f),Vector((s*math.sin(a),rnd.uniform(-.5,.5),math.cos(a))).normalized(),(1.15-.75*f)*rnd.uniform(.8,1.1),.030*(1.25-f),2,b)
    spray(at(1),Vector((.1,0,1)),.55,.016,2,9); return (-1.35,1.35,-.06,H+.42)
def tall(v,H=2.9):
    """A snow ghost: a spruce buried whole in rime, lump upon lump, bent by the wind, stubs of its boughs pushing out."""
    rnd=random.Random(v*7+1); lean=.42*(rnd.random()-.35)*(1 if v%2 else -1); P=[]; n=13; ax=lambda f:Vector((lean*f**1.7*1.2,0,.10+(H-.25)*f))
    for i in range(n): f=i/n; r=.40*(1-f)**.62*rnd.uniform(.80,1.12)+.045; c=ax(f)+Vector((rnd.uniform(-.09,.09)*(1-f),rnd.uniform(-.06,.02),0)); P.append(('s',c,(r,r*.85,.19*(1.1-f*.45)))); [P.append(('s',c+Vector((s*r*rnd.uniform(.72,1.02),-.05,-.07-.05*rnd.random())),(r*.40,r*.36,.085*(1.2-f*.5)))) for s in (-1,1) if rnd.random()<.74 and f<.85]
    P+=[('c',ax(.90),ax(1)+Vector((lean*.35,0,.02)),.055,.022),('s',ax(1)+Vector((lean*.38,0,.02)),(.040,.035,.05))]
    o=blob(P,snow(),None,.022,3,90); t=bpy.data.textures.new('lump','CLOUDS'); t.noise_scale=.16; d=o.modifiers.new('d','DISPLACE'); d.texture=t; d.strength=.085; t2=bpy.data.textures.new('crust','CLOUDS'); t2.noise_scale=.045; d=o.modifiers.new('e','DISPLACE'); d.texture=t2; d.strength=.030
    for i in range(16): f=rnd.uniform(.06,.75); s=rnd.choice((-1,1)); r=.40*(1-f)**.62; c=ax(f); bough(c.z-.05,0 if s>0 else math.pi,r*rnd.uniform(1.05,1.35),.42,.75,.07,.2,v*50+i,i,c.x,-.20,True)
    bank(1.5,.8,.16,v); return (-.86,.86,-.02,H+.14)
def scree(v):
    """Quartzite broken by the frost, half drowned in snow."""
    S=(((-.30,0,.20),.46,(1.15,.8,.80)),((.36,-.12,.12),.28,(1.2,.9,.8)),((.02,-.30,.05),.17,(1.1,.9,.7))),(((0,.05,.12),.52,(1.55,.8,.42)),((-.42,-.18,.08),.22,(1,.8,.8)),((.22,.02,.36),.30,(1.35,.9,.42))),(((.10,.05,.34),.44,(.72,.7,1.20)),((-.34,-.05,.13),.30,(1.2,.9,.75)),((.48,-.15,.07),.20,(1.2,.9,.8)))
    for i,(c,r,q) in enumerate(S[v]): boulder(Vector(c),r,i,q,v*9+i,None,rock(i+v)); w=r*q[0]*.66; drift(c[0]-w,c[0]+w,c[1]-r*.45,c[1]+r*.45,c[2]+r*q[2]*.74,.075,None,v+i,.8)
    bank(2.1,.9,.15,v+3); return (-1.15,1.15,-.02,1.10)
def moon():
    """Moonlight from the upper left, the blue of the sky from the right and a little of the snow from below."""
    area((-5.5,-4.2,7.2),(0,0,1.7),1.2,1050,(.93,.96,1)); area((5.5,-2.0,4.5),(0,0,1.8),3,190,(.56,.70,1)); area((.5,-7,.4),(0,0,1.4),4,70,(.74,.82,1))
def lower():
    low(); bpy.data.objects['sun'].rotation_quaternion=Vector((.90,.24,-.27)).to_track_quat('-Z','Y'); bpy.data.lights['sun'].energy=5.2
def slope(v):
    """The mountainside at the party's feet, a strip that repeats every 12 units: drifts the west wind has carved, long backs and steep lee
    sides, finer ripples over them. It falls away towards the eye: 2.4 units on the picture."""
    W,tilt=12.,.50; depth=2.4/math.sin(tilt); up=Vector((0,-math.sin(tilt),math.cos(tilt))); down_=Vector((0,-math.cos(tilt),-math.sin(tilt))); rnd=random.Random(6+v)
    P=lambda x,q,fx,fy,k=0:N(math.cos(TAU*x/W)*W/TAU*fx+k,math.sin(TAU*x/W)*W/TAU*fx,q*fy+k*3)
    B=[(rnd.random()*W,.06+1.04*rnd.random(),rnd.uniform(.7,1.25),rnd.uniform(-.10,.10)) for _ in range(66)]
    def h(x,s):
        z=.10*P(x,s*depth,.45,.7)+.035*P(x+s*.6,s*depth,1.1,2.8,3)+.012*(1-abs(P(x+s*1.5,s*depth,2.2,7.5,5))*2)+.006*P(x,s*depth,7,16,8); q=0
        for x0,s0,k,bend in B:
            l=(1.0+1.5*s0)*k; dx=(x-x0+W/2)%W-W/2; ds=(s-s0)*depth-bend*dx; w=.15+.20*s0
            if -l*.80<dx<l*.34 and abs(ds)<w*2.6:
                u=(dx+l*.80)/(l*.80) if dx<0 else 1-dx/(l*.34); a=u*u*(3-2*u) if dx<0 else u**.75; crest=ds+.10*math.sin(dx*2.2/l+x0); q=max(q,(.15+.17*s0)*k*(.8+.4*abs(bend)*10)*a*math.exp(-(crest/w)**2*(1 if crest>0 else 3.2)))
        return z+q
    grid('snow',lambda u,q:(lambda x,s:Vector((x,0,0))+down_*(s*depth)+up*h(x,s))(-6.3+13.6*u,-.06+1.36*q),620,250,snow(),None,idx=90); return (-6.0,7.0,-2.4,0.0)
slope.lamp=lower; slope.far=400
WRAP=12.; LIE=.31   # a strip of ground repeats after so many units; it lies tilted by this towards the level camera, like ground seen from above
def around(x,y,fx,fy,k=0): return N(math.cos(TAU*x/WRAP)*WRAP/TAU*fx+k,math.sin(TAU*x/WRAP)*WRAP/TAU*fx,y*fy+k*3)
def twice(rnd,x): return [q for q in (x-WRAP,x,x+WRAP) if -6.5<q<7.5]
def broken(rnd,n):
    """A line of corners round the strip, straight between them: f(x) in 0..1."""
    R=[rnd.random() for _ in range(n)]; X=[(i+rnd.uniform(-.38,.38))/n*WRAP for i in range(n)]
    def f(x):
        x=(x-X[0])%WRAP; Q=[(q-X[0])%WRAP for q in X]+[WRAP]
        for i in range(n):
            if Q[i]<=x<=Q[i+1]: t=(x-Q[i])/(Q[i+1]-Q[i]); return R[i]*(1-t)+R[(i+1)%n]*t
        return R[0]
    return f
def tuft(e,x,y,h,n,rnd,q=0,cat=False):
    """Dead grass, or reeds with their brown heads, standing in the snow."""
    m=plain('dry%d'%(q%2),*(('#77643f','#cdb684'),('#8a7549','#e0cb98'))[q%2],.9,9,.05,'#1c140a')
    for i in range(n):
        a=rnd.uniform(-1,1); L=h*rnd.uniform(.55,1.05); b=a*L*.42; x0=x+a*h*.16; y0=y+rnd.uniform(-.05,.05); P=[(x0+b*t**1.8,y0-.02*t,L*(t-.12*abs(a)*t**3)) for t in (0,.25,.5,.75,1)]
        o=tube('blade',P,.0070 if cat else .0056,m,e,idx=HAIR+30+q%4)
        if cat and i%3==0: c=Vector(P[-1]); d=(c-Vector(P[-2])).normalized(); bar(c-d*.03,c+d*.075,.015,plain('cat','#22150b','#5c3b1f',.9,14,.05,'#0c0704'),e); lathe('cs',[(.002,.030),(.013,.018),(.016,.0)],snow(),e,8,90,loc=c+d*.075)
def way(v):
    """The road at the party's feet, a strip: trodden snow frozen over old cobbles, two ruts, and the bank the ploughs left on its far side.
    Height 0 is where the figures stand, the bank begins at .21."""
    rnd=random.Random(12); e=E('lie',None,(0,0,.21),(LIE,0,0)); X=lambda u:-6.4+13.8*u
    ruts=lambda x,y:sum(math.exp(-((y+c+.07*around(x,c,.35,1,4))/.075)**2) for c in (.42,1.16)); lie=lambda x,y:.035*around(x,y,.9,1.6)+.018*around(x,y,3.2,5,2)-.055*ruts(x,y)+.012*around(x,y,9,12,7)
    grid('trod',lambda u,q:Vector((X(u),.12-2.6*q,lie(X(u),.12-2.6*q))),700,126,plain('trod','#414b5a','#7d8a9c',.9,3.2,.09,'#151b26'),e,idx=GROUND)
    for i in range(330):
        x=rnd.uniform(-6,6); y=-rnd.uniform(.02,1.85); r=rnd.uniform(.055,.105); q=(rnd.uniform(1.0,1.5),rnd.uniform(.8,1.1),.42)
        if around(x,y,.55,1.2,11)<-.24: continue
        for x_ in twice(rnd,x): boulder((x_,y,lie(x,y)-.012),r,i,q,i+3,e,st(i),GROUND+20+i%30)
    lies=lambda x,y:lie(x,y)-.055*ruts(x,y)+.075*(around(x,y,.8,2.4,20)+.55*around(x,y,3.0,6,22)+.25*around(x,y,8,14,24)-.15+.34*max(0,1+y/.42)+.30*max(0,-(y+1.45)/.4))
    grid('snow',lambda u,q:Vector((X(u),.10-2.55*q,lies(X(u),.10-2.55*q))),760,140,snow(),e,idx=90)
    top=lambda x:.085+.045*math.sin(TAU*x/WRAP*2+.6)+.028*math.sin(TAU*x/WRAP*5+2)+.05*around(x,0,1.7,1,30)
    def heap(u,q):
        x=X(u); r=1.35*q; foot=.05*around(x,0,1.5,1,33)+.03*around(x,0,5,1,34); k=math.sin(min(1,r/.62)*math.pi/2)**1.25 if r<.62 else math.cos(min(1,(r-.62)/.73)*math.pi/2)**.8
        return Vector((x,-.10+foot+r*.72,-.02+top(x)*1.12*k+(.050*around(x,r*1.5+x*.0,1.1,2.2,36)+.022*around(x,r,3.7,5,37)+.009*around(x,r,9,10,38))*min(1,r*5)))
    grid('snow',heap,760,44,snow(),e,idx=90)
    for i,x in enumerate((-5.2,-3.9,-1.6,.3,2.5,4.4)):
        for x_ in twice(rnd,x): z=top(x)*.62; boulder((x_,.12,z*.7),(.13,.09,.16,.10,.14,.08)[i],i,(1.25,.9,.75),i+40,e,st(i)); drift(x_-.10,x_+.10,.05,.19,z*.7+(.08,.05,.10,.06,.09,.05)[i],.045,e,i)
    for i in range(15):
        x=rnd.uniform(-6,6); s=rnd.random(); [tuft(e,x_,.16+.12*s,.20+.13*s,9,random.Random(i),i) for x_ in twice(rnd,x)]
    return (-6.0,7.0,-.34,.56)
def shore(v):
    """The edge of the road over the stream, a strip: a lip of snow, the frozen earth and stones under it, then the ice grown out from it,
    cracked, blown over with snow, broken off in corners. Height 0 is the top of the lip."""
    rnd=random.Random(31); e=E('lie',None,(0,0,-.17),(LIE,0,0)); X=lambda u:-6.4+13.8*u; cove=lambda x:.13*math.sin(TAU*x/WRAP*2)+.08*math.sin(TAU*x/WRAP*5+1.3)+.05*around(x,0,2.2,1,3)
    c1,c2=broken(rnd,17),broken(rnd,53); edge=lambda x:.62+.78*c1(x)*(.6+.4*math.sin(TAU*x/WRAP*3))+.17*c2(x)
    ice=plain('icef','#587789','#c4d8e2',.16,1.5,.10,'#1b3a56')
    grid('ice',lambda u,q:(lambda x,d:Vector((x,.35+cove(x)-d if q<.94 else .35+cove(x)-(.35+edge(x))+.012*(q-.94),(.008*around(x,d,1.6,3,8)) if q<.94 else -.085*(q-.94)/.06)))(X(u),(.35+edge(X(u)))*min(1,q/.93)),900,60,ice,e,idx=GROUND+1)
    cr=plain('crk','#d4e8f6','#f6fbff',.4)
    for i in range(26):
        x,y=rnd.uniform(-6,6),-rnd.uniform(-.05,.75); a=rnd.uniform(-.5,.5)+(math.pi if i%2 else 0); P=[]; B=[]
        for k in range(7):
            if -y>edge(x)-cove(x)-.10 or -y<-.2: break
            P.append((x,y,.0015+.008*around(x,.35+cove(x)-y,1.6,3,8))); l=rnd.uniform(.10,.28); x+=math.cos(a)*l; y+=math.sin(a)*l; a+=rnd.uniform(-.7,.7)
            if rnd.random()<.45: B.append([P[-1],(P[-1][0]+math.cos(a+1)*l*.8,P[-1][1]+math.sin(a+1)*l*.8,P[-1][2])])
        for w,Q in [(.0050,P)]+[(.0036,b) for b in B]:
            if len(Q)>1: [tube('cr',[(px+o,py,pz) for px,py,pz in Q],w,cr,e,idx=GROUND+1) for o in (-WRAP,0,WRAP) if -6.6<Q[0][0]+o<7.6]
    blown=lambda x,d:.060*(around(x,d,.9,2.6,40)+.5*around(x,d,3.4,7,42)+.22*around(x,d,9,14,44)-.02+.55*max(0,1-d/.55)-.55*max(0,(d-.35-edge(x)+.35)/.35))
    grid('snow',lambda u,q:(lambda x,d:Vector((x,.35+cove(x)-d,max(-.05,blown(x,d)))))(X(u),(.33+edge(X(u)))*q),900,60,snow(),e,idx=90)
    earth=plain('earth','#2c313c','#5d6470',.95,5,.10,'#0f1218'); f=lambda x:.10+cove(x)
    grid('earth',lambda u,q:(lambda x:Vector((x,f(x)+.10+.05*around(x,q,4,3,50),-.05+.42*q)))(X(u)),760,12,earth,e)
    for i in range(74):
        x=rnd.uniform(-6,6); r=rnd.uniform(.055,.15); [boulder((x_,f(x)+.02+rnd.uniform(0,.03),rnd.uniform(.0,.06)),r,i,(1.35,.9,.72),i+60,e,st(i)) for x_ in twice(rnd,x)]
    lip=lambda x:f(x)-.10+.06*around(x,0,1.5,1,52)+.012*around(x,0,5,1,53)
    def roll(u,q):
        x=X(u); th=.125+.045*around(x,0,1.4,1,55)+.006*around(x,0,4,1,56); a=math.pi*(q/.55-.30) if q<.55 else None; z=.20+.035*around(x,0,.9,1,57)
        if a is not None: a=max(-.95,a); return Vector((x,lip(x)+.10-math.cos(a)*.10,z+math.sin(a)*th*.62))
        r=(q-.55)/.45; return Vector((x,lip(x)+.10+r*1.05,z+th*.62-.10*r**1.5+.030*around(x,r,1.2,2.4,58)+.010*around(x,r,5,6,59)))
    grid('snow',roll,820,40,snow(),e,idx=90)
    for i,x in enumerate((-5.4,-3.7,-2.6,-.4,1.3,3.1,4.9)):
        r=(.20,.13,.17,.22,.12,.19,.15)[i]
        for x_ in twice(rnd,x): boulder((x_,f(x)-.12,r*.35),r,i,(1.3,1,.85),i+90,e,st(i)); drift(x_-r*.75,x_+r*.75,f(x)-.12-r*.5,f(x)-.12+r*.6,r*.35+r*.60,.055,e,i,.8)
    for i in range(9):
        x=-5.6+i*WRAP/9+rnd.uniform(-.4,.4); y=.35+cove(x)-(.35+edge(x))+rnd.uniform(.04,.16); [tuft(e,x_,y,.30+.12*(i%3)/2,11,random.Random(i+70),i,True) for x_ in twice(rnd,x)]; [drift(x_-.16,x_+.16,y-.09,y+.10,.0,.05,e,i) for x_ in twice(rnd,x)]
    return (-6.0,7.0,-.86,.22)
def floe(v):
    """Pack ice adrift: a plate that broke up, its pieces a little apart, snow on them, crumbs of ice round them."""
    rnd=random.Random(v*5+2); R=(.95,.70,1.10)[v]; e=E('lie',None,(0,0,0),(LIE,0,0)); n=13; ox=rnd.uniform(-.2,.2)*R; ice=plain('icef','#587789','#c4d8e2',.16,1.5,.10,'#1b3a56')
    rim=[(math.cos(i/n*TAU)*R*q,math.sin(i/n*TAU)*R*.62*q) for i in range(n) for q in (rnd.uniform(.74,1.06),)]; k=0
    while k<n:
        m=min(n-k,rnd.randint(2,4)); P=[(ox,0)]+[rim[(k+j)%n] for j in range(m+1)]; mid=rim[(k+m//2)%n]; d=rnd.uniform(.05,.17); k+=m
        if rnd.random()<.10: continue
        g=E('pc',e,(mid[0]*d,mid[1]*d*1.3,rnd.uniform(-.01,.01)),(rnd.uniform(-.05,.05),rnd.uniform(-.05,.05),0)); prism('fl',P,-.055,.0,ice,g,.004,.010,GROUND+2+k%9,plane='XY'); cx=sum(p[0] for p in P)/len(P); cy=sum(p[1] for p in P)/len(P); w=R*.24
        b=bank(w*2.1,w*1.5,.055,v*9+k,g); b.location=(cx,cy,-.006)
    for i in range(12): a=rnd.random()*TAU; r=R*rnd.uniform(1.0,1.35); boulder((math.cos(a)*r,math.sin(a)*r*.62,-.02),rnd.uniform(.03,.07),i,(1.4,1,.5),i+v*20,e,ice)
    return (-R*1.45,R*1.45,-.36,.34)
way.lamp=shore.lamp=floe.lamp=low; way.far=shore.far=floe.far=400
T=lambda *a,**k:(lambda v:fir(*a,**k),0)
PIECES={'fir':T(1),'fir2':T(2,3.9,1.04,112,.55,.12,.10,.70),'fir3':T(3,4.3,.76,124,.40,-.08,.12,.75,.55,.45),'fir4':T(4,3.5,1.0,100,.65,-.10,.06,.60,.35),'fir5':T(5,4.4,.88,104,.45,.10,.26,.80,.80,.55),
 'birch':(birch,0),'birch2':(birch,1),'birch3':(birch,2),
 'rime':T(6,3.6,.74,110,.85,.06,.06,.66,.35,.30,True),'rime2':T(7,3.2,.86,100,.95,-.10,.07,.72,.32,.35,True),'rime3':T(8,3.8,.64,112,1.0,.05,.10,.80,.45,.40,True),'rime4':T(9,2.3,.66,78,1.15,.16,.12,.78,.25,.45,True),
 'tall':(tall,0),'tall2':(tall,1),'tall3':(lambda v:tall(2,2.3),0),'scree':(scree,0),'scree2':(scree,1),'scree3':(scree,2),'slope':(slope,0),'way':(way,0),'shore':(shore,0),'floe':(floe,0),'floe2':(floe,1),'floe3':(floe,2)}
if __name__=='__main__': run(PIECES,moon,26,1.9)
