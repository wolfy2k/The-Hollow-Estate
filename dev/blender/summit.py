"""What stands on the summit, rimed and under snow, and the estate's own curios.
   python summit.py <out> [name ...]     units, light and helpers as in furniture.py"""
from road import *
from prison import key
def rock(q=0): return plain('rk%d'%(q%3),*[('#525a68','#8b95a6'),('#454c59','#798394'),('#5d6574','#98a2b2')][q%3],rough=.85,scale=6,aod=.12,shade='#0d1016')
riron=lambda:metal('riron','#1c2028','#4b5360','#9aa5b5',.45)
def rime(P,r,sd=1,parent=None,seg=9):
    """Hoarfrost feathers grown on the windward (left) side along the line P."""
    P=[Vector(p) for p in P]; L=[(P[i+1]-P[i]).length for i in range(len(P)-1)]; T=sum(L)
    def at(t):
        d=t*T
        for i,l in enumerate(L):
            if d<=l or i==len(L)-1: return P[i]+(P[i+1]-P[i])*min(1,d/l)
            d-=l
    n=max(20,int(T*46))
    def f(u,v): a=(v-.5)*math.pi*1.05; k=r*(.55+.75*abs(N(u*T*13+sd,1,2))+.5*abs(N(u*T*31+sd,4,2)))*(math.sin(math.pi*u)**.25); p=at(u); return p+Vector((-math.cos(a)*k*(1+.35*abs(N(u*T*22,v*3,sd))),math.sin(a)*r*.8,0))
    return grid('rime',f,n,seg,snow(),parent,idx=90)
def flat(c,rx,ry,h,q,sd):
    """A flat stone of the mountain, weathered round."""
    return boulder(c,1,q,(rx,ry,h),sd,None,rock(q))
def bank(w,d,h,sd=1,parent=None): return grid('snow',lambda u,v:(lambda a,r:Vector((math.cos(a)*r*w/2*(1+.05*N(a*2,sd)),math.sin(a)*r*d/2,h*max(0,1-r**2.2)*(.86+.22*N(math.cos(a)*r*3+sd,math.sin(a)*r*3,2))-.004)))(TAU*u,v),70,18,snow(),parent,idx=90)
def cross(x,h,arm,az,w,hang=True):
    f=riron(); box('up',(x,0,(h+.55)/2),(w,w,h-.55),f,None,(1,1,14),.003,.012); box('ar',(x,0,az),(arm*2,w*.9,w*.9),f,None,(9,1,1),.003,.012)
    [dome('kb',p,w*.72,f,None,'Y',1) for p in ((x,0,h+.02),(x-arm,0,az),(x+arm,0,az))]; rime([(x-w*.4,0,.75),(x-w*.4,0,h-.05)],.040,3); rime([(x-arm+.0,0,az-.02),(x-arm,0,az+.03)],.05,5); drift(x-arm,x+arm,-w*.5,w*.5,az+w*.42,.06,None,4); drift(x-w*.7,x+w*.7,-w*.6,w*.6,h+w*.6,.045,None,6)
def beacon(v):
    """The weather cross and its fire basket; `cold`: snow on the wood while nobody has lit it."""
    flat((.34,.05,.12),.52,.42,.24,0,3); flat((.37,.05,.40),.36,.30,.17,1,8); drift(.12,.60,-.16,.16,.53,.05,None,2); cross(.36,2.84,.50,2.22,.105); ring('ri',(.36,-.0,2.22),.225,.026,riron()); f=bfe()
    for a in (math.pi*.5,math.pi*1.17,math.pi*1.83): tube('tr',[(-.52+math.cos(a)*.05,math.sin(a)*.05,1.06),(-.52+math.cos(a)*.34,math.sin(a)*.26,-.03)],.022,f)
    [ring('hp',(-.52,0,z),r,.014,f,None,rot=(math.pi/2,0,0)) for z,r in ((1.00,.10),(1.13,.26),(1.24,.335),(1.36,.385))]; [tube('rb',[(-.52+math.cos(a)*r,math.sin(a)*r,z) for r,z in ((.08,.99),(.20,1.06),(.31,1.18),(.385,1.37),(.40,1.42))],.010,f) for a in [TAU*q/14 for q in range(14)]]
    lathe('bt',[(.002,1.0),(.18,1.05),(.29,1.17),(.33,1.25)],dk(),None,28,loc=(-.52,0,0)); rnd=random.Random(4); [log((-.52+math.cos(a)*.26,math.sin(a)*.22,1.22+.05*(i%3)),(-.52-math.cos(a)*.20,-math.sin(a)*.18,1.40+.06*(i%3)+.04*rnd.random()),.040,None,old('Z'),.9,i) for i,a in enumerate([TAU*q/9 for q in range(9)])]
    c=E('cold'); grid('snow',lambda u,q:(lambda a:Vector((-.52+math.cos(a)*q*.40*(1+.05*math.sin(a*5)),math.sin(a)*q*.36,1.44+.17*(1-q**2.4)+.03*N(math.cos(a)*q*4,math.sin(a)*q*4)-.03*q)))(TAU*u),50,14,snow(),c,idx=90); [boulder((x,y,.02),.07,i,(1.2,1,.7),i,None,rock(i)) for i,(x,y) in enumerate(((-.84,-.12),(-.22,-.12),(-.52,.24)))]; return (-1.20,1.16,-.18,3.02),{'cold':[c]}
def sledge(v):
    """A hay sledge with horns; `load`: its load lashed under a tarp, `open`: dug out."""
    wd=old(); e=E('s',None,(0,0,0),(0,0,.10))
    for y in (-.30,.30):
        tube('rn',[(x,y,z+.02) for x,z in fine([(-1.12,.07),(-1.02,.02),(-.6,.02),(.40,.02),(.66,.06),(.84,.22),(.90,.48),(.86,.76),(.74,.92),(.62,.90)],5)],.040,wood('horn','X',dark='#2a1b10',mid='#7a5636',light='#b08457'),e)
        for x in (-.84,-.28,.32): box('ps',(x,y,.24),(.065,.06,.40),old('Z'),e,(1,1,2),.004,.010)
    for x in (-.84,-.28,.32): box('cr',(x,0,.42),(.07,.74,.06),old('Y'),e,(1,4,1),.004,.010)
    for i in range(6): box('dk',(-.22,-.33+i*.132,.475),(1.72,.122,.045),[old,OLD][i%2](),e,(10,1,1),.005,.008)
    bar((.70,-.34,.62),(.70,.34,.62),.022,old('Y'),e); drift(-1.06,-.60,-.36,-.16,.50,.05,e,3); drift(.36,.62,-.36,.30,.50,.05,e,5); L=E('L'); l=E('l',L,(0,0,0),(0,0,.10)); O=E('O'); o=E('o',O,(0,0,0),(0,0,.10)); tp=cloth('tarp','#4d4a42','#8f8a7c','#14130f')
    f=lambda u,q:(lambda a:Vector((-1.02+1.62*u,-math.cos(a)*(.40+.01*math.sin(u*31)),.50+max(0,math.sin(a))**.62*(.46+.05*math.sin(u*9+1)+.05*N(u*5,q*3,4))*(1-abs(2*u-1.04)**4*.55))))(q*math.pi); grid('tp',f,60,30,tp,l); [grid('te',lambda u,q,w=w:Vector((f(w,q).x,f(w,q).y*u,.50+(f(w,q).z-.50)*u)),8,20,tp,l) for w in (0,1)]
    rp=plain('rope','#7d6236','#cdb082'); [tube('rp',[f(u,q/20)+Vector((0,0,.012)) if 0<q<20 else Vector((f(u,0).x,-.42 if q==0 else .42,.44)) for q in range(21)],.013,rp,l) for u in (.20,.50,.80)]; grid('snow',lambda u,q:f(.04+.90*u,.26+.50*q)+Vector((0,0,.075*max(-.5,min(1,1.5*(1-max(abs(2*u-1)**6,abs(2*q-1)**4))+.7*N(u*7,q*3,5)-.2)))),70,22,snow(),l,idx=90)
    sack((-.62,-.04,.50),.23,.40,o,1.2,0); sack((-.24,.06,.50),.20,.34,o,2.6,1); sack((-.38,-.20,.50),.17,.27,o,4.0,0); c=E('cr',o,(.26,.0,.50),(0,0,.2)); W=.42; [box('cb',(0,-.17,.06+i*.115),(W,.03,.108),pine(),c,(4,1,1),.004,.006) for i in range(3)]; [box('cs',(s*W/2,0,.06+i*.115),(.03,.34,.108),pine('Y'),c,(1,3,1),.004,.006) for s in (-1,1) for i in range(3)]; box('cd',(0,0,.32),(W-.03,.32,.02),dk(),c); [lathe('jr',[(.045,0),(.05,.10),(.03,.14),(.032,.17),(.002,.17)],plain('jar%d'%i,('#4c2a1c','#20405a','#6a5a2c')[i],('#a0603c','#5080a0','#b89a4c')[i],.3),c,18,loc=(-.12+.12*i,-.03,.30)) for i in range(3)]
    grid('tb',lambda u,q:Vector((-1.04-.02*u+.10*math.sin(q*5+u)-.16*q,-.38+.68*u,.56-.52*q+.045*math.sin(u*13+q*2)*(.3+q))),26,22,tp,o); boulder((-1.18,-.26,.04),.08,1,(1.2,1,.7),4,None,rock(1)); return (-1.44,1.12,-.16,1.24),{'load':[L],'open':[O]}
def cairn2(v):
    z=0; k=plain('cut','#14171e','#262b36',1)
    for i in range(9): rx=.46-i*.043; h=.105-.004*i; dx=(N(i*3.1,2,1))*.10; o=flat((dx,0,z+h*.9),rx,rx*.8,h,i,i*7+2); z+=h*1.62; (drift(dx-rx*.75,dx+rx*.2,-rx*.55,rx*.3,z+.012,.045,None,i) if i%2 or i>6 else None)
    for c,s in (((.0,-.36,.36),.075),((.02,-.26,.86),.06)): bar((c[0]-s,c[1],c[2]),(c[0]+s,c[1]-.004,c[2]),.011,k); bar((c[0],c[1],c[2]+s),(c[0],c[1],c[2]-s*1.3),.011,k)
    [flat(p,r,r*.8,r*.6,i,i+31) for i,(p,r) in enumerate((((-.70,-.05,.06),.15),((.64,-.08,.05),.12),((.46,-.30,.04),.09)))]; drift(-.80,-.62,-.12,.02,.13,.03,None,2); return (-.90,.84,-.12,1.62)
JUNIPER=(('#33583a','#8cc07c'),('#2b4d3a','#76ae7e'),('#41653a','#a2c878'))
def herbs(v):
    """Juniper and bilberry green under the snow; 1: dug free."""
    rnd=random.Random(5); by=plain('berry','#5c1020','#c43c50',.3); H=.10 if v else .46
    if v:
        bank(2.3,.95,.09,3); lathe('ho',[(.002,.105),(.50,.115),(.60,.13),(.66,.10)],plain('soil','#1f1812','#4c3d2e',.95,14),None,40,wob=lambda a,q:.03*math.sin(a*5)).scale=(1,.42,1)
        for x,y,w,h,q in ((-.86,-.10,.62,.27,1),(.88,-.06,.58,.30,2),(-.58,.26,.7,.24,5),(.52,.28,.8,.26,6)): o=bank(w,w*.62,h,q); o.location=(x,y,0)
    else:
        bank(2.3,.95,.40,3)
        for x,y,w,h,q in ((-.42,.05,.80,.50,1),(.36,.0,.9,.54,2),(.02,-.20,.7,.40,4)): o=bank(w,w*.55,h,q); o.location=(x,y,0)
    z0=lambda x,y:.08 if v else max(.05,.43*(1-abs(x/1.15)**2.2)-.06)
    for i in range(26):
        x=-.70+i*.056+rnd.uniform(-.03,.03); y=rnd.uniform(-.34,.10) if not v else rnd.uniform(-.20,.16); q=Vector((x,y,z0(x,y))); h=rnd.uniform(.20,.34)*(1.15 if v else 1); a=rnd.uniform(-.75,.75); t=q+Vector((math.sin(a)*h,-.10*h,math.cos(a)*h)); bar(q,t,.009,OLD('Z')); spruce(q+Vector((0,0,.02)),t,.115,15,i,None,i,.05,JUNIPER)
        [dome('by',q.lerp(t,rnd.uniform(.45,1))+Vector((rnd.uniform(-.06,.06),-.09,0)),.024,by,None,'Y',1) for _ in range(2)]
        if not v and i%3==0: drift(t.x-.07,t.x+.07,t.y-.05,t.y+.05,t.z-.035,.055,None,i)
    return (-1.24,1.24,-.24,.92)
def ironbox(v):
    """The boundary stone; `shut`: its box locked, `open`: the lid down and the box empty."""
    m=rock(0); prism('st',[(-.36,-.04),(.32,-.04),(.30,1.26),(.25,1.46),(.10,1.58),(-.12,1.59),(-.27,1.48),(-.33,1.24)],-.16,.20,m,None,.020,.05); k=plain('cut','#14171e','#262b36',1); I=lambda *P:tube('ct',[(x,-.178,z) for x,z in P],.012,k)
    I((-.02,1.49),(-.02,1.22)); I((-.11,1.39),(.07,1.39))
    for x,P in ((-.20,((0,0),(0,.11))),(-.145,((0,.11),(.07,.11),(.02,0))),(-.04,((.03,.055),(.055,.085),(.03,.11),(.005,.085),(.03,.055),(.06,.027),(.03,0),(0,.027),(.03,.055))),(.05,((.055,.105),(.02,.08),(.003,.035),(.03,.0),(.058,.03),(.03,.058),(.005,.04)))): I(*[(x+a,1.04+b) for a,b in P])
    f=metal('rust','#2a2220','#5d4a42','#93806f',.5); fb=bfe(); y=-.30; [box('bn',(-.015,.02,z),(.72,.42,.065),fb,None,(4,2,1),.003,.008) for z in (.92,.60)]; box('bx',(-.02,-.24,.76),(.62,.16,.42),f,None,(4,1,3),.006,.014); S=E('S'); O=E('O')
    box('fr',(-.02,-.322,.76),(.60,.016,.40),f,S,(4,1,3),.003,.008); [dome('rv',(-.02+s*.265,-.335,z),.022,fb,S,'Y',.6) for s in (-1,1) for z in (.60,.76,.92)]; box('hs',(-.02,-.338,.90),(.085,.02,.15),fb,S,(1,1,1),.002,.006); ring('sh',(-.02,-.352,.80),.045,.013,steel(),S,a0=0,a1=math.pi); box('lk',(-.02,-.352,.745),(.135,.05,.12),gold(),S,(1,1,1),.002,.014); dome('kh',(-.02,-.379,.755),.015,dk(),S,'Y',.4); box('ks',(-.02,-.379,.725),(.011,.006,.045),dk(),S)
    box('in',(-.02,-.324,.77),(.50,.014,.32),dk(),O); [box('rm',(-.02+a,-.330,.76+b),(w,.026,h),f,O,(1,1,1),.002,.006) for a,b,w,h in ((-.275,0,.05,.42),(.275,0,.05,.42),(0,.185,.6,.05),(0,-.185,.6,.05))]; le=E('le',O,(-.02,-.335,.56),(-.16,0,.0)); box('ld',(0,-.01,-.20),(.60,.025,.40),f,le,(4,1,3),.004,.010); [box('lr',(a,-.026,-.20+b),(w,.014,h),fb,le,(1,1,1),.002,.005) for a,b,w,h in ((-.26,0,.03,.36),(.26,0,.03,.36),(0,.165,.54,.03),(0,-.165,.54,.03))]
    grid('snow',lambda u,q:Vector((-.31+.58*u,-.16+.34*q,1.475+.115*math.sin(math.pi*min(1,max(0,u*1.0)))**.7+.075*max(-.4,min(1,1.5*(1-max(abs(2*u-1)**5,abs(2*q-1)**5))+.5*N(u*5,q*4,2)-.15)))),40,20,snow(),None,idx=90); drift(-.32,.28,-.32,-.18,.965,.06,None,4); rime([(-.35,-.06,.1),(-.335,-.06,1.2),(-.27,-.06,1.45)],.045,6); [boulder((x,y,.05),r,i,(1.1,1,.8),i+4,None,rock(i)) for i,(x,y,r) in enumerate(((-.44,-.12,.12),(.42,-.10,.13),(.10,-.26,.09)))]; return (-.72,.72,-.14,1.84),{'shut':[S],'open':[O]}
def roof(z0,z1,hw,d0,d1,sd,rows=6):
    """A shingled gable roof seen from its gable end: ridge toward us."""
    for s in (-1,1):
        P=((0+s*hw,d0,z0),(s*hw,d1,z0),(0,d1,z1),(0,d0,z1)) if s>0 else ((s*hw,d1,z0),(s*hw,d0,z0),(0,d0,z1),(0,d1,z1)); shingles(P,rows,.13,None,None,sd+s)
        nx,nz=(z1-z0),hw; l=math.hypot(nx,nz); nx,nz=nx/l*.09*s,nz/l*.09; pillow([Vector(p)+Vector((nx*.35,0,nz*.35)) for p in P],.15,sd*3+s,.45,None,40,26); prism('vb',[(s*hw,z0-.09),(s*hw,z0+.03),(0,z1+.03),(0,z1-.10)][::(1 if s<0 else -1)],d0-.05,d0,old(),None,.004,.010)
        grid('snow',lambda u,q,s=s:Vector((s*(hw+.05)*(1-u)+nx*.5,d0-.055+.10*q-.05*math.sin(math.pi*q),z0+(z1-z0)*u+nz*.5+.13*(.75+.35*N(u*6,sd,s))*math.sin(math.pi*min(1,q*.62+.02))*(1-abs(2*u-1)**9*.5))),44,12,snow(),None,idx=90); icicles((s*(hw-.04),d0-.03,z0-.07),(s*.10,d0-.03,z1-.17),7,sd+s,.13)
    dome('rg',(0,d0+.02,z1+.10),.11,snow(),None,'Y',1.3,90)
def hut(v):
    """The surveyors' cabin with its door open; the strongbox in it is the game's."""
    D=.62
    for i in range(8): flat((-.96+i*.274,.04,.0),.16,.62,.09,i,i*5)
    for i in range(13):
        x=-.945+i*.1575
        if not(-.60<x<.60): box('w',(x,0,.72),(.150,.05,1.28),[old,OLD][i%2]('Z'),None,(1,1,8),.006,.008)
        else: box('w',(x,0,1.29),(.150,.05,.16),[old,OLD][i%2]('Z'),None,(1,1,1),.006,.008)
    for i in range(6): z=1.42+i*.125; w=1.0*(1-(z-1.36)/.80); prism('gb',[(-w,z-.06),(w,z-.06),(w-.14,z+.058),(-w+.14,z+.058)],-.01,.03,[old,OLD][i%2](),None,.005,.008) if w>.2 else None
    [box('sd',(s*1.0,.02+i*.13,.72),(.05,.125,1.28),OLD('Z'),None,(1,1,8),.005,.008) for s in (-1,1) for i in range(5)]
    [box('bk',(-.90+i*.18,D,.72),(.172,.04,1.4),OLD('Z'),None,(1,1,8),.005,.008) for i in range(11)]; box('fl',(0,.30,.105),(1.9,.70,.03),OLD('Y'),None,(8,3,1),.004,.006); box('ce',(0,.30,1.38),(1.9,.7,.03),dk())
    box('sf',(0,.50,.94),(1.24,.20,.035),old(),None,(7,1,1),.005,.008); [lathe('jr',fine([(.05*k,0),(.058*k,.04),(.056*k,.11*k),(.03*k,.14*k),(.034*k,.165*k),(.002,.165*k)],2),plain('hj%d'%i,a,b,.35),None,20,loc=(x,.46,.957)) for i,(x,k,a,b) in enumerate(((-.44,1,'#20301f','#5e8058'),(-.29,.8,'#4a2c18','#a06c40'),(.40,1.2,'#1c2c3a','#5a7c96')))]; box('bx',(.18,.46,1.01),(.17,.12,.10),plain('tin','#2c3038','#6c7482',.4),None,(1,1,1),.003,.008); links([(.0,.50,.93),(.0,.50,.72)],.014,bfe())
    for s in (-1,1): box('jm',(s*.615,-.05,.68),(.10,.09,1.16),old('Z'),None,(1,1,7),.005,.010); box('ln',(0,-.05,1.27),(1.44,.10,.12),old(),None,(8,1,1),.006,.012)
    e=E('dr',None,(.655,-.09,.10),(0,0,-.32)); [box('l',(.085+i*.150,0,.55),(.143,.04,1.08),[old,OLD][i%2]('Z'),e,(1,1,7),.005,.008) for i in range(2)]; [box('bt',(.16,-.032,z),(.31,.03,.08),old(),e,(2,1,1),.004,.008) for z in (.22,.90)]; [box('hg',(.10,-.052,z),(.22,.012,.035),bfe(),e,(2,1,1),.002,.004) for z in (.22,.90)]
    w=plain('white','#8d95a2','#d8dee6',.8); box('lf',(0,-.03,1.60),(.36,.05,.28),w,None,(2,1,2),.003,.008); [box('ls',(0,-.065,1.51+i*.045),(.29,.012,.036),w,None,(2,1,1),.001,.002,(.55,0,0)) for i in range(5)]
    roof(1.33,2.12,1.30,-.20,D+.12,4); f=riron(); bar((0,.10,2.1),(0,.10,2.62),.017,f); V=E('vane'); bar((-.22,.10,2.52),(.18,.10,2.52),.014,f,V); prism('va',[(.16,2.46),(.30,2.52),(.16,2.58)],.092,.108,f,V,.001,.003); prism('vt',[(-.22,2.52),(-.34,2.43),(-.34,2.61)],.092,.108,f,V,.001,.003); drift(-.20,.14,.08,.12,2.535,.03,V,3); rime([(-.975,-.02,.14),(-.975,-.02,1.26)],.05,7); area((.3,-1.6,1.4),(0,.4,.6),.4,22,(1,.80,.58)); return (-1.54,1.54,-.14,2.74),{'vane':[V]}
def rack2(v):
    """A hunters' hay rack under its gable."""
    for y,m in ((.46,OLD),(-.10,old)): [box('ps',(s*.94,y,.74),(.115,.115,1.50),m('Z'),None,(1,1,9),.006,.014) for s in (-1,1)]; box('tb',(0,y,1.42),(2.06,.10,.11),m(),None,(12,1,1),.006,.012)
    for s in (-1,1): q=E('q',None,(s*.80,-.10,1.22),(0,s*.80,0)); box('br',(0,0,0),(.06,.07,.46),OLD('Z'),q,(1,1,3),.004,.010)
    rnd=random.Random(7); lathe('hb',[(.002,.40),(.27,.42),(.86,1.30),(.80,1.46),(.40,1.58),(.002,1.62)],plain('hayb','#4c3714','#a8823c',.95,12,.14,'#1c1306'),None,40,wob=lambda a,q:.05*N(math.cos(a)*3,math.sin(a)*3,q*5)).scale=(1,.24,1)
    P=[]
    for i in range(420): z=rnd.uniform(.42,1.55); w=.26+.62*min(1,(z-.42)/.88); x=rnd.uniform(-w,w); a=rnd.uniform(-1.2,1.2); l=rnd.uniform(.05,.13); y=-.235*w*math.sqrt(max(0,1-(x/w)**2))-.012; P.append(((x,y,z),(x+math.sin(a)*l,y-rnd.uniform(.0,.03),z+math.cos(a)*l*(-1 if i%3 else 1))))
    for g in range(4): straws(105,lambda i,g=g:[P[g*105+i][0],P[g*105+i][1]],g%3,.0055)
    for i in range(9): x=-.84+i*.21; tube('sl',[(x*.30,-.13,.38),(x*.65,-.21,.88),(x,-.24,1.36)],.021,old('Z'))
    box('lo',(0,-.13,.40),(.62,.08,.07),old(),None,(4,1,1),.005,.010); 
    for y in (-.36,-.02): box('tr',(0,y,.21),(1.24,.04,.20),old(),None,(8,1,1),.006,.010)
    [box('te',(s*.60,-.19,.21),(.05,.34,.20),old('Y'),None,(1,2,1),.005,.010) for s in (-1,1)]; [box('tl',(s*.46,-.19,.06),(.08,.36,.12),OLD('Y'),None,(1,2,1),.005,.010) for s in (-1,1)]; pillow([(-.56,-.33,.27),(.56,-.33,.27),(.56,-.05,.28),(-.56,-.05,.28)],.07,3,.7); prism('bk',[(-1.0,1.40),(1.0,1.40),(0,2.04)],.50,.53,OLD('Z')); roof(1.40,2.12,1.30,-.24,.62,6); rime([(-1.0,-.10,.05),(-1.0,-.10,1.36)],.05,3); [flat((s*.94,-.10,.03),.16,.15,.08,s+1,s+5) for s in (-1,1)]; return (-1.52,1.52,-.18,2.42)
def bozi(v):
    """A pillar shrine; the light in its niche is the game's (z 1.90)."""
    for i,(w,z,h) in enumerate(((.80,0,.17),(.60,.17,.16))): box('pl',(0,0,z+h/2),(w,w*.9,h),rock(i),None,(3,3,1),.012,.022); drift(-w*.48,-w*.20,-w*.42,w*.4,z+h,.04,None,i+2)
    prism('sh',[(-.165,.33),(.165,.33),(.130,1.72),(-.130,1.72)],-.14,.14,rock(0),None,.009,.022); box('cp',(0,0,1.745),(.44,.42,.07),rock(1),None,(2,2,1),.007,.016); hw=.14
    for s in (-1,1): box('jb',(s*.215,0,2.05),(.13,.44,.56),rock(s+1),None,(1,2,3),.008,.014)
    n=5
    for i in range(n): a0,a1=math.pi*i/n+.015,math.pi*(i+1)/n-.015; prism('vs',[(math.cos(a)*r,2.10+math.sin(a)*r) for r,A in ((hw,(a0,(a0+a1)/2,a1)),(hw+.09,(a1,(a0+a1)/2,a0))) for a in A][::-1],-.225,.18,rock(i),None,.004,.010)
    box('tp',(0,.0,2.345),(.56,.46,.06),rock(2),None,(2,2,1),.006,.012); grid('in',lambda u,q:(lambda a:Vector((math.cos(a)*(hw+.012),-.13+math.sin(a)*.27,1.78+.50*q)))(math.pi*u),20,8,plain('nin','#3a2c1c','#7a5c34',.95,6,.14,'#120c06')); w=plain('saintw','#5c5140','#a8987a',.9,14,.08,'#1a150d'); lathe('md',fine([(.085,1.785),(.070,1.86),(.052,1.98),(.058,2.03),(.026,2.07)],2),w,None,26,wob=lambda a,q:.005*math.sin(a*7),loc=(0,.0,0)); dome('hd',(0,-.01,2.105),.040,w,None,'Y',.9); lathe('lm',[(.03,0),(.042,.03),(.036,.055),(.002,.05)],brass(),None,18,loc=(0,-.165,1.785)); point((.0,-.22,2.0),1.1,(1,.74,.46),.03)
    for s in (-1,1): P=((s*.40,-.32,2.36),(s*.40,.30,2.36),(0,.30,2.70),(0,-.32,2.70)); P=P if s>0 else (P[1],P[0],P[3],P[2]); prism('gs',[(s*.40,2.34),(s*.40,2.39),(0,2.72),(0,2.66)][::(1 if s<0 else -1)],-.33,.30,rock(0),None,.005,.010); pillow([Vector(p)+Vector((s*.02,0,.02)) for p in P],.105,int(s*3)+5,.4,None,24,20)
    prism('gb',[(-.33,2.375),(.33,2.375),(0,2.66)],-.24,-.18,rock(1),None,.005,.010); dome('kn',(0,0,2.75),.07,snow(),None,'Y',1.2,90); f=riron(); bar((0,-.05,2.70),(0,-.05,3.00),.018,f); bar((-.10,-.05,2.90),(.10,-.05,2.90),.016,f); icicles((-.38,-.34,2.34),(.38,-.34,2.34),7,4,.10); rime([(-.16,-.05,.4),(-.135,-.05,1.70)],.040,5); rime([(-.285,-.1,1.80),(-.285,-.1,2.30)],.035,8); return (-.62,.62,-.14,3.08)
def windwall(v):
    """The hermit's drystone horseshoe; the fire in it is the game's."""
    rnd=random.Random(3); R=5
    for r in range(R):
        n=17
        for i in range(n):
            a=math.pi*(-.02+(i+.5*(r%2))/(n-1)*1.04); e=abs(i/(n-1)-.5)*2; x,y=math.cos(a)*1.16,math.sin(a)*.62-.12; h=.175-.03*e; w=.27+.05*rnd.random(); q=E('b',None,(x,y,.08+r*h),(0,0,a+math.pi/2+rnd.uniform(-.06,.06))); boulder((0,0,0),1,i+r,(w*.56,.15,h*.60),i*7+r*31,q,rock(i*3+r))
    for i in range(13): a=math.pi*(i+.5)/13; e=abs((i+.5)/13-.5)*2; x,y=math.cos(a)*1.16,math.sin(a)*.62-.12; q=E('b',None,(x,y,R*(.175-.03*e)+.035),(0,0,a+math.pi/2)); drift(-.17,.17,-.10,.10,-.01,.10,q,i,.4)
    lg=wood('char','Z',dark='#0a0807',mid='#2c2119',light='#5a4634'); [flat((math.cos(a)*.40,math.sin(a)*.24-.30,.045),.085,.075,.065,i,i+3) for i,a in enumerate([TAU*q/11 for q in range(11)])]; [log((math.cos(a)*.30,math.sin(a)*.17-.30,.04),(-math.cos(a)*.06,-math.sin(a)*.04-.30,.20),.042,None,lg,.9,a) for a in (.3,1.5,2.7,3.8,5.1)]; lathe('as',[(.002,.03),(.2,.02),(.34,.0)],plain('ash','#151313','#38332f',.95),None,26,loc=(0,-.30,0)).scale=(1,.6,1); area((0,-.38,.30),(0,.6,.5),.35,60,(1,.55,.24)); return (-1.44,1.44,-.24,1.16)
def peak(v):
    """The summit cross with what pilgrims left; `ribbons` flutter."""
    [flat(p,rx,rx*.8,h,i,i*4+2) for i,(p,rx,h) in enumerate((((-.36,0,.13),.42,.21),((.40,-.02,.13),.46,.22),((.0,-.16,.12),.34,.17),((.0,.05,.36),.50,.21),((-.05,.05,.58),.34,.17)))]; drift(-.34,.26,-.16,.18,.72,.07,None,2); drift(.50,.78,-.18,.16,.33,.06,None,5); drift(-.70,-.44,-.16,.14,.32,.05,None,7); cross(0,3.38,.66,2.62,.125); f=riron()
    [bar(a,b,.022,f) for a,b in (((-.36,0,2.62),(0,0,2.26)),((.36,0,2.62),(0,0,2.26)),((-.36,0,2.62),(0,0,2.98)),((.36,0,2.62),(0,0,2.98)))]; [spruce((math.cos(a)*.235,-.09,2.62+math.sin(a)*.235),(math.cos(a+.55)*.245,-.09,2.62+math.sin(a+.55)*.245),.085,8,i,None,i,.0) for i,a in enumerate([TAU*q/14 for q in range(14)])]; [dome('bw',(math.cos(a)*.24,-.15,2.62+math.sin(a)*.24),.021,plain('berry','#4c0f1c','#a8324a',.3),None,'Y',1) for a in (.4,1.3,2.6,3.9,5.3)]; bw=cloth('rib','#5c1217','#a92f35','#1e0508'); [dome('bo',(s*.045,-.16,2.375),.042,bw,None,'Y',.5) for s in (-1,1)]
    tube('st',[(-.07,-.08,2.0),(.02,-.085,1.84),(.14,-.09,1.75),(.32,-.09,1.70)],.007,plain('rope','#7d6236','#cdb082')); [lathe('be',fine([(.012,0),(.022,-.02),(.034,-.075),(.048,-.095),(.040,-.095),(.002,-.06)],2),brass(),None,18,loc=(x,-.095,z)) for x,z in ((-.01,1.86),(.11,1.765),(.27,1.71))]; R=E('ribbons')
    for i,(x,l,a,b) in enumerate(((-.50,.70,'#5c1217','#a93a35'),(-.38,.50,'#6e6040','#c4b184'),(.44,.62,'#25364c','#5b7698'),(.55,.44,'#5c1217','#a93a35'))): grid('rb',lambda u,q,x=x,l=l,i=i:Vector((x+.055*(u-.5)+.20*q**1.5+.030*math.sin(q*8+i),-.075-.05*math.sin(q*6+i)-.02*u,2.56-l*q)),5,26,cloth('rb%d'%i,a,b),R); ring('rk',(x,0,2.62),.072,.016,cloth('rb%d'%i,a,b),R,rot=(0,0,math.pi/2))
    return (-1.0,1.0,-.16,3.56),{'ribbons':[R]}
def struck(v):
    """The lightning-struck spruce of the mountain's lord."""
    bk=wood('dead','Z',dark='#120d0a',mid='#3c2f26',light='#7a6857'); wd=wood('split','Z',dark='#4a3622',mid='#a6865c',light='#d8bd92'); f=lambda a,z:(.255-.066*z+.12*max(0,.25-z)/.25)*(1+.10*math.sin(a*5+z*2)+.05*math.sin(a*13+z*5))
    grid('tk',lambda u,q:(lambda a,z:Vector((math.cos(a)*f(a,z)+.02*math.sin(z*2),math.sin(a)*f(a,z),z)))(TAU*u,(2.38+.42*abs(math.sin(u*TAU*2.5+.6))**3+.16*abs(N(u*40,3,1)))*q),80,60,bk); [prism('sp',P,y,y+.05,wd,None,.006,.012) for P,y in (([(-.12,2.42),(.0,2.46),(-.02,3.10),(-.06,2.90)],-.05),([(.0,2.40),(.13,2.42),(.10,2.92),(.07,3.36),(.03,2.9)],.0),([(-.08,2.3),(.08,2.3),(.05,2.75),(-.02,2.66)],.06))]
    tube('sc',[(.03+.02*math.sin(z*4),-f(-1.5,z)-.002,z) for z in [.55+i*.1 for i in range(20)]],.030,wd); tube('s2',[(.03+.02*math.sin(z*4)+.05,-f(-1.4,z)-.0,z) for z in [1.0+i*.1 for i in range(13)]],.014,plain('burnt','#060505','#141110',1))
    B=((.70,-1,1.02,.52,.050),(1.00,1,.84,.44,.046),(1.30,1,.40,.2,.036),(1.42,-1,.92,.40,.042),(1.78,1,.82,.32,.038),(1.98,-1,.32,.1,.026),(2.16,-1,.66,.32,.030),(2.36,1,.48,.25,.024))
    for i,(z,s,l,d,r) in enumerate(B): a=Vector((s*.12,-.04 if i%2 else .04,z+.05)); b=a+Vector((s*l*math.cos(d),(-.18 if i%2 else .10),-l*math.sin(d))); m=a.lerp(b,.5)+Vector((0,0,.05)); tube('br',[a,a.lerp(m,.5)+Vector((0,0,.012)),m],r*.86,bk); tube('br',[m,m.lerp(b,.5)+Vector((0,0,.012)),b],r*.52,bk); [tube('tw',[a.lerp(b,t),a.lerp(b,t)+Vector((s*.14,0,-.13-.05*k))],r*.28,bk) for k,t in enumerate((.55,.8))]; pillow([a+Vector((s*.10,-.03,.055)),b+Vector((0,-.03,.03)),b+Vector((0,.03,.03)),a+Vector((s*.10,.03,.055))] if s>0 else [b+Vector((0,-.03,.03)),a+Vector((s*.10,-.03,.055)),a+Vector((s*.10,.03,.055)),b+Vector((0,.03,.03))],.04,i,.5,None,30,6)
    rd=cloth('rag','#6a1418','#c03a38','#20060a'); ring('rg',(0,0,.86),.225,.026,rd,None,rot=(math.pi/2,0,0)); [grid('rt',lambda u,q,x=x,l=l:Vector((x+.055*u-.16*q+.02*math.sin(q*7),-.245-.03*math.sin(q*8),.87-l*q)),4,14,rd) for x,l in ((-.08,.36),(-.03,.26))]; rime([(-.27,0,.2),(-.20,0,1.3),(-.13,0,2.4)],.05,4); [tube('rt',[(math.cos(a)*.20,math.sin(a)*.18,.14),(math.cos(a)*.38,math.sin(a)*.30,.05),(math.cos(a)*.56,math.sin(a)*.42,-.04)],.055,bk) for a in (-.4,-1.2,-2.3,-3.0)]; tube('sk',[(-.62,-.30,.0),(-.52,-.28,.36)],.018,bk)
    return (-1.36,1.24,-.18,3.46)
def ghost(v):
    """A young spruce buried whole in rime and snow."""
    bar((0,0,0),(0,0,.3),.045,OLD('Z')); H=1.22+.12*v; rnd=random.Random(v+3); n=8
    for i in range(n): z=.16+(H-.22)*i/n; r=.31*(1-i/(n+1.2)); grid('snow',lambda u,q,z=z,r=r,i=i:(lambda a:Vector((math.cos(a)*r*q*(1+.20*math.sin(a*5+i*2)+.10*math.sin(a*9+i)),math.sin(a)*r*q*(1+.2*math.sin(a*5+i*2)),z+.22*(1-q**1.5)-.05*q+.012*N(a*3,q*4,i))))(TAU*u),50,10,snow(),None,idx=90); [spruce((math.cos(a)*r*.35,math.sin(a)*r*.35,z+.03),(math.cos(a)*r*1.02,math.sin(a)*r*1.02,z-.075),.075,8,i*9+k,None,k,.2) for k,a in enumerate([-math.pi*(q+.5+.3*rnd.random())/6 for q in range(6)])]
    lathe('tp',[(.002,.26),(.02,.2),(.05,.05),(.06,0)],snow(),None,14,90,loc=(0,0,H-.12)); bank(.9,.5,.10,v); return (-.52,.52,-.10,1.52)
# ---- the estate's curios ----
def frame(v):
    """The gilt frame of the portrait; the sitter is the game's. The picture: 1.04 by 1.54 from (-.52,.86)."""
    g=gold(); W,H,cx,cz=1.04,1.54,0,1.63
    for r,w,y in ((.140,.030,-.05),(.075,.085,-.03),(.012,.024,-.055)): P=[(-W/2-r,cz-H/2-r),(W/2+r,cz-H/2-r),(W/2+r,cz+H/2+r),(-W/2-r,cz+H/2+r)]; [box('mo',((a[0]+b[0])/2,y,(a[1]+b[1])/2),(abs(a[0]-b[0])+w,.05,abs(a[1]-b[1])+w),g,None,(1,1,1),.0015,.010) for a,b in zip(P,P[1:]+P[:1])]
    for s in (-1,1):
        for i in range(9): z=cz-H/2+.10+i*.167; [dome('lf',(s*(W/2+.075)+q*.018,-.075,z+q*.03),.030,g,None,'Y',.5) for q in (-1,1)]
        for i in range(6): x=-W/2+.10+i*.167; [dome('lf',(x+q*.03,-.075,cz+s*(H/2+.075)+q*.018),.030,g,None,'Y',.5) for q in (-1,1)]
    for x,z,r in [(sx*(W/2+.075),cz+sz*(H/2+.075),1.0) for sx in (-1,1) for sz in (-1,1)]+[(0,cz+H/2+.085,.95),(0,cz-H/2-.085,.8)]: [dome('pt',(x+math.cos(a)*.062*r,-.10,z+math.sin(a)*.062*r),.040*r,g,None,'Y',.55) for a in [TAU*q/8 for q in range(8)]]; dome('ct',(x,-.125,z),.034*r,g,None,'Y',.7)
    return (-.78,.78,.62,2.64)
def grave(v):
    e=E('g',None,(-.14,.05,-.04),(-.03,-.055,.10)); m=st(1); A=lambda k:[(-.40+k,.0),(.40-k,.0),(.37-k,1.22),(.30-k,1.37)]+[(math.cos(a)*(.27-k),1.40+math.sin(a)*(.27-k)) for a in [math.pi*q/10 for q in range(11)]]+[(-.30+k,1.37),(-.37+k,1.22)]
    prism('sl',A(0),-.09,.11,m,e,.012,.035); prism('fc',A(.065),-.095,-.088,st(2),e,.004,.008); k=plain('cut','#0e1016','#1e222b',1); bar((0,-.100,1.52),(0,-.100,1.06),.022,k,e); bar((-.14,-.100,1.36),(.14,-.100,1.36),.022,k,e); rnd=random.Random(3)
    for r in range(4):
        x=-.25
        while x<.24:
            w=rnd.choice((.05,.065,.08))
            if rnd.random()>.18: [bar((x+a*w,-.099,.92-r*.135+b*.075),(x+c*w,-.099,.92-r*.135+d*.075),.0065,k,e) for a,b,c,d in rnd.choice((((0,0,0,1),(0,1,1,0)),((0,0,0,1),(0,1,.8,1),(0,.5,.6,.5)),((.5,0,.5,1),(0,1,1,1)),((0,0,.5,1),(.5,1,1,0),(.2,.4,.8,.4)),((0,0,0,1),(1,0,1,1),(0,.5,1,.5))))]
            x+=w+.028
    tube('cr',[(.27,-.099,1.50),(.13,-.102,1.20),(.20,-.102,1.0),(.05,-.102,.72),(.10,-.102,.50),(.0,-.102,.3)],.011,k,e); drift(-.22,.22,-.08,.10,1.665,.075,e,3); [drift(s*.335-.06,s*.335+.06,-.08,.10,1.34,.05,e,s+5) for s in (-1,1)]; rime([(-.40,-.02,.3),(-.37,-.02,1.2)],.030,5,e)
    bank(2.44,1.0,.36,4); bank(1.3,.62,.42,7)
    h=E('h',None,(-.78,-.12,.16),(0,-.16,.2)); gl=plain('glov','#33241a','#7e5f44',.7,12,.08,'#0f0906'); blob([('c',(0,0,-.05),(0,0,.14),.052,.066),('s',(0,0,.17),(.080,.04,.075))]+[('c',(x,0,.20),(x*1.35,-.01,l),.026,.021) for x,l in ((-.055,.32),(-.018,.375),(.022,.36),(.058,.29))]+[('c',(.06,0,.14),(.135,-.02,.235),.026,.020)],gl,h,.009,3); lathe('cf',[(.075,-.02),(.088,.045),(.080,.05),(.066,-.01)],plain('furc','#4e4538','#a89a80',.95,20),h,24,loc=(0,0,.0)); drift(-.05,.05,-.03,.03,.375,.025,h,2)
    l=E('l',None,(.62,-.26,.22)); b=brass(); lathe('lb',[(.11,0),(.115,.02),(.10,.05),(.002,.05)],b,l,24); t=NT('redg'); t.out((.62,.05,.04,1),.15,emit=(1,.09,.045),es=.42); lathe('lg',fine([(.080,.05),(.098,.12),(.098,.26),(.080,.33)],2),t.m,l,28); lathe('lt',fine([(.110,.33),(.115,.35),(.075,.40),(.05,.44),(.002,.44)],2),b,l,24); ring('lr',(0,0,.475),.036,.009,b,l); [bar((math.cos(a)*.103,math.sin(a)*.103,.04),(math.cos(a)*.103,math.sin(a)*.103,.34),.008,b,l) for a in [TAU*(q+.5)/6 for q in range(6)]]; point((.62,-.55,.42),9,(1,.22,.10),.06); return (-1.28,1.28,-.22,1.92)
def feast(v):
    """Laid for twelve; wicks (picture px/100): see TABLE_WICKS."""
    D=.36; lc=cloth('linen','#7d7460','#d9ceb0','#2c261c'); [box('lg',(s*1.0,y,.42),(.13,.13,.84),oak('Z'),None,(1,1,5),.004,.02) for s in (-1,1) for y in (-D+.06,D-.06)]; [lathe('bl',fine([(.07,0),(.12,.05),(.12,.11),(.07,.16)],2),oak('Z'),None,20,loc=(s*1.0,y,z)) for s in (-1,1) for y in (-D+.06,D-.06) for z in (.0,.26)]; box('st',(0,0,.22),(1.95,.09,.08),oak(),None,(10,1,1),.004,.01); box('tp',(0,0,.985),(2.30,D*2,.05),oak(),None,(10,3,1),.003,.01)
    n=100; hem=lambda x:.50+.05*math.sin(x*8)+.04*math.sin(x*3.6+1)
    grid('fr',lambda u,q:(lambda x:Vector((x,-D-.02-(.035+.05*q)*(.5+.5*math.sin(u*78+2*math.sin(u*9)))*min(1,q*4),1.02-(1.02-hem(x))*q)))(-1.17+2.34*u),n*3,20,lc); grid('tc',lambda u,q:Vector((-1.17+2.34*u,-D-.025+(2*D+.05)*q,1.022+.003*N(u*20,q*8))),60,16,lc)
    for s in (-1,1): grid('se',lambda u,q,s=s:Vector((s*(1.17+(.02+.05*q)*(.5+.5*math.sin(u*26))*min(1,q*4)),-D-.02+(2*D+.04)*u,1.02-(.40+.05*math.sin(u*9))*q)),60,16,lc)
    pw=metal('pewt','#4a515c','#9aa3b0','#e2e8f0',.3); wn=plain('wine','#22040a','#6a1020',.1)
    for i in range(6):
        for y in (-.24,.23): x=-.92+i*.368; lathe('pl',fine([(.002,.008),(.075,.008),(.085,.014),(.125,.022),(.128,.028),(.08,.020),(.002,.016)],2),pw,None,28,loc=(x,y,1.02)); lathe('gb',fine([(.042,0),(.036,.008),(.010,.02),(.010,.075),(.030,.095),(.044,.14),(.045,.185),(.040,.185),(.036,.12)],2),pw,None,20,loc=(x+.17,y+.02,1.02)); lathe('wn',[(.002,.165),(.040,.165)],wn,None,16,loc=(x+.17,y+.02,1.02))
    for x,z in ((-.60,0),(0,.06),(.60,0)):
        b=E('cs',None,(x,.0,1.02)); g=brass(); lathe('ft',fine([(.10,0),(.095,.02),(.04,.035),(.022,.06),(.034,.10),(.018,.14),(.018,.26+z)],2),g,b,24); [tube('ar',[(0,0,.16+z),(s*.07,0,.13+z),(s*.14,0,.18+z),(s*.145,0,.25+z)],.013,g,b) for s in (-1,1)]
        for s,h in ((-1,.12),(0,.155),(1,.12)): q=.25+z+(.03 if s==0 else 0); lathe('cp',[(.016,0),(.045,.012),(.047,.022),(.002,.018)],g,b,18,loc=(s*.145,0,q)); lathe('cn',[(.024,.015),(.023,h),(.002,h)],plain('wax','#b8a880','#f0e6c8',.5),b,14,loc=(s*.145,0,q)); bar((s*.145,0,q+h),(s*.145,0,q+h+.03),.004,dk(),b)
    return (-1.40,1.40,-.16,1.72)
def booth(v):
    """The confessional without its curtain (a layer: it breathes)."""
    W=.98; D=.30; ok=lambda ax='Z':wood('oakd',ax,dark='#1a0f08',mid='#5a3820',light='#94663c')
    box('ba',(0,.06,.05),(2.04,.80,.12),ok('X'),None,(8,3,1),.004,.014); box('bk',(0,.36,1.2),(1.9,.03,2.2),dk()); 
    for x in (-.93,-.36,.36,.93): box('pi',(x,-D,1.16),(.115,.12,2.10),ok(),None,(1,1,10),.003,.014); [lathe('ro',fine([(.075,0),(.085,.03),(.075,.06)],2),ok('X'),None,20,loc=(x,-D-.01,z)) for z in (.14,.80,2.08)]; bar((x,-D-.07,.24),(x,-D-.07,.78),.016,ok()); bar((x,-D-.07,.90),(x,-D-.07,2.06),.016,ok())
    [box('sd',(s*.985,.04,1.16),(.04,.62,2.10),ok(),None,(1,3,8),.003,.008) for s in (-1,1)]; box('en',(0,-.02,2.26),(2.10,.72,.15),ok('X'),None,(9,3,1),.004,.018); box('e2',(0,-.05,2.345),(2.20,.78,.045),ok('X'),None,(9,3,1),.003,.012)
    for s in (-1,1):
        x=s*.645; box('lo',(x,-D+.03,.47),(.46,.04,.62),ok(),None,(2,1,3),.003,.008); box('lp',(x,-D+.0,.47),(.30,.03,.44),ok(),None,(2,1,2),.003,.022); box('ml',(x,-D+.0,.82),(.46,.07,.07),ok('X'),None,(2,1,1),.003,.012); box('up',(x,-D+.10,1.45),(.46,.03,1.20),dk()); hw=.17
        g=brass(); ar=lambda k:[(x-hw-k,.90),(x+hw+k,.90),(x+hw+k,1.62)]+[(x+hw+k-(2*hw+2*k)*.5*(1-math.cos(a)),1.62+math.sin(a)*(.30+k)) for a in [math.pi*.5*q/6 for q in range(1,7)]]+[(x-hw-k+(2*hw+2*k)*.5*(1-math.cos(a)),1.62+math.sin(a)*(.30+k)) for a in [math.pi*.5*q/6 for q in range(5,-1,-1)]]
        inn=ar(0); tube('fr',[(a,-D-.005,b) for a,b in ar(.016)],.020,g,None,True)
        def inside(p):
            n=len(inn); c=False
            for i in range(n):
                a,b=inn[i],inn[(i+1)%n]
                if (a[1]>p[1])!=(b[1]>p[1]) and p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0]: c=not c
            return c
        for d in (-1,1):
            for i in range(-16,28):
                T=[(x-hw+hw*2*t,.90+i*.075+d*hw*2*t*1.25) for t in [j/40 for j in range(41)]]; T=[p for p in T if inside(p)]
                if len(T)>1: bar((T[0][0],-D+.02+.008*d,T[0][1]),(T[-1][0],-D+.02+.008*d,T[-1][1]),.0085,g)
        for q in (-1,1): prism('sp',[(x+q*.232,.86),(x+q*.232,2.06),(x+q*.02,2.06),(x+q*.02,1.975)]+[(x+q*(hw+.03)*math.cos(a)*1.0+0,1.62+math.sin(a)*.335) for a in (1.15,.8,.4)]+[(x+q*(hw+.03),.86)] if q<0 else [(x+q*(hw+.03),.86)]+[(x+q*(hw+.03)*math.cos(a),1.62+math.sin(a)*.335) for a in (.4,.8,1.15)]+[(x+q*.02,1.975),(x+q*.02,2.06),(x+q*.232,2.06),(x+q*.232,.86)],-D+.03,-D+.06,ok(),None,.002,.004)
    gz=2.37; [prism('ga',[(-1.02,gz),(1.02,gz),(0,2.95)],-.34,-.26,ok('X'),None,.004,.010)]; g=brass()
    for s in (-1,1): prism('gm',[(s*1.12,gz-.01),(s*1.12,gz+.07),(0,3.02),(0,2.93)][::(1 if s<0 else -1)],-.44,-.24,ok('X'),None,.003,.012); [dome('cr',(s*(1.06-i*.15),-.36,gz+.085+i*.087),.036,g,None,'Y',.7) for i in range(7)]
    dome('fi',(0,-.36,3.07),.060,g,None,'Y',.8); ring('rs',(0,-.35,2.63),.150,.018,g); [dome('rs',(math.cos(a)*.065,-.355,2.63+math.sin(a)*.065),.045,g,None,'Y',.4) for a in (0,math.pi/2,math.pi,math.pi*1.5)]; [bar((.0,-.352,2.63),(math.cos(a)*.15,-.352,2.63+math.sin(a)*.15),.010,g) for a in (.785,2.356,3.927,5.498)]
    bar((-.33,-D-.0,2.02),(.33,-D-.0,2.02),.016,g); [ring('cr',(-.28+i*.08,-D,2.0),.026,.006,g,None,rot=(0,0,math.pi/2-.3)) for i in range(8)]; box('in',(0,.10,1.1),(.62,.02,1.9),dk()); C=E('curtain'); rd=cloth('velv','#4a0d13','#97262e','#170306'); grid('cu',lambda u,q:Vector((-.305+.61*u,-D-.015-.036*math.sin(u*TAU*6.5+.3*math.sin(q*4))*(.6+.4*q),1.99-1.86*q+.012*math.cos(u*TAU*6.5)*(q>.9))),110,40,rd,C); [grid('ht',lambda u,q,z=z:Vector((-.305+.61*u,-D-.022-.036*math.sin(u*TAU*6.5+.3*math.sin(3.8))*1.0,z+.028*q)),110,3,gold(),C) for z in (.18,.145)]
    return (-1.24,1.24,-.12,3.18),{'curtain':[C]}
def rubble(v):
    rnd=random.Random(5); sn=lambda b,t,i:cap(b,t,i)
    B=[(-1.02,-.16,.13,.44,.32,.26,0,.05,.3),(-.50,-.20,.16,.54,.34,.32,.02,-.04,-.1),(.10,-.24,.17,.58,.36,.34,0,.03,.12),(.66,-.18,.14,.48,.32,.28,.03,-.08,-.25),(1.06,-.14,.09,.28,.22,.18,0,.2,.4),(-.74,.02,.44,.42,.34,.27,.03,-.18,.2),(-.18,-.04,.49,.56,.36,.32,-.02,.05,-.08),(.40,-.02,.46,.50,.34,.30,.03,-.10,.15),(.86,.06,.36,.36,.30,.24,0,.28,-.3),(-.40,.08,.76,.48,.34,.27,0,.09,.12),(.20,.06,.78,.50,.34,.29,.02,-.06,-.12),(.62,.16,.70,.34,.30,.23,.03,.28,.3),(-.08,.12,1.04,.44,.32,.26,.04,-.14,.1),(-.62,.22,.72,.34,.3,.25,0,-.3,.4),(-.1,.30,.6,1.2,.3,.8,0,0,0)]
    for i,b in enumerate(B): box('bk',b[:3],b[3:6],st(i),None,(4,3,3),.026,.030,b[6:9],None,i*3)
    for b,t in ((B[12],.08),(B[9],.06),(B[11],.06),(B[0],.05),(B[8],.05),(B[5],.05)): sn((*b[:3],*b[3:9]),t,int(b[0]*10)+20)
    [boulder((rnd.uniform(-1.25,1.25),-.34-rnd.random()*.16,.03),rnd.uniform(.03,.075),i,(1.1,1,.8),i,None,st(i)) for i in range(26)]
    def beam(a,b,w,i): e=E('bm',None,a); d=Vector(b)-Vector(a); e.rotation_mode='QUATERNION'; e.rotation_quaternion=d.to_track_quat('X','Z'); box('bm',(d.length/2,0,0),(d.length,w,w),old(),e,(9,1,1),.008,.014); [prism('sp',[(d.length-.01,z),(d.length+l,z+.012),(d.length-.01,z+.036)][::-1],y,y+.035,endgrain(),e,.002,.003) for z,y,l in ((-.05,-.05,.12),(.01,-.02,.17),(-.02,.02,.09),(.02,-.055,.07))]
    beam((-.62,-.10,.42),(.72,.04,1.18),.13,1); beam((.98,-.02,.30),(.30,.20,1.05),.11,2); beam((-1.26,-.42,.05),(-.52,-.46,.08),.10,3); return (-1.40,1.36,-.20,1.36)
def choke(v):
    """What fell into a doorway of the estate (its opening is 1.28 by 2.88): the dark behind it is the game's."""
    rnd=random.Random(8); z=0; n=0; caps=[]
    for r in range(7):
        h=.25-.012*r; w=1.34-max(0,r-2)*.215; x=-w/2+rnd.uniform(-.02,.05)
        while x<w/2-.08:
            l=rnd.uniform(.26,.44); l=min(l,w/2-x+.05); y=-.06+.05*r+rnd.uniform(-.05,.05); R=(rnd.uniform(-.10,.10),rnd.uniform(-.24,.24)*(1+.2*r),rnd.uniform(-.5,.5)); box('bk',(x+l/2,y,z+h/2),(l-.01,.34,h*1.12),st(n),None,(3,2,2),.022,.026,R,None,n*3)
            if r>=3 and rnd.random()>.45: caps.append((x+l/2,y,z+h/2,l-.02,.34,h,*R))
            x+=l; n+=1
        z+=h*.94
    for i,c in enumerate(caps): cap(c,.06,i+31)
    [boulder((rnd.uniform(-.66,.66),-.30-rnd.random()*.10,.03),rnd.uniform(.03,.08),i,(1.1,1,.8),i,None,st(i)) for i in range(15)]
    def beam(a,b,w): e=E('bm',None,a); d=Vector(b)-Vector(a); e.rotation_mode='QUATERNION'; e.rotation_quaternion=d.to_track_quat('X','Z'); box('bm',(d.length/2,0,0),(d.length,w,w),old(),e,(9,1,1),.008,.014); [prism('sp',[(d.length-.01,q),(d.length+l,q+.012),(d.length-.01,q+.036)][::-1],y,y+.035,endgrain(),e,.002,.003) for q,y,l in ((-.05,-.05,.12),(.01,-.02,.17),(-.02,.02,.09))]
    beam((-.50,-.30,.42),(.42,.02,2.02),.105); beam((.56,-.26,.30),(-.10,.10,1.62),.10); return (-.86,.86,-.20,2.40)
def cot(v):
    """The servants' cot; the candle's flame is the game's."""
    for s,h in ((-1,1.10),(1,.84)):
        for y in (-.32,.32): x=-1.0 if s<0 else .99; box('ps',(x,y,h/2),(.105,.105,h),oak('Z'),None,(1,1,6),.004,.016); dome('kn',(x,y,h+.055),.070,oak('Z'),None,'Y',1)
        [box('hb',(x,0,h-.12-.17*i),(.045,.56,.155),oak('Y'),None,(1,4,1),.004,.010) for i in range(3 if s<0 else 2)]
    [box('rl',(0,y,.49),(1.90,.05,.14),oak(),None,(10,1,1),.004,.012) for y in (-.33,.33)]; [box('sl',(-.85+i*.17,0,.46),(.10,.62,.03),OLD('Y'),None,(1,4,1),.004,.006) for i in range(11)]; tk=cloth('tick','#8c8064','#d8cba8','#2c261a'); grid('mt',lambda u,q:(lambda a:Vector((-.93+1.86*u,math.cos(a)*.30*(1 if abs(math.cos(a))<.8 else 1),.64+math.copysign(abs(math.sin(a))**.5,math.sin(a))*.115+.012*math.sin(u*17))))(TAU*q),60,30,tk); [tube('st',[(-.93+.065*i,-.305,.55),(-.93+.065*i,-.312,.64),(-.93+.065*i,-.28,.745)],.0055,plain('stripe','#3e4c6a','#7488ac',.9)) for i in range(1,12)]
    blob([('s',(-.68,-.04,.83),(.27,.23,.095)),('s',(-.82,-.02,.86),(.12,.20,.085)),('s',(-.52,-.06,.85),(.13,.2,.085))],cloth('pilw','#9d9172','#efe6cc','#342d1e'),None,.012,4)
    bk=cloth('bluek','#16243c','#4d6c9a','#060a14'); f=lambda u,q:Vector((-.38+1.33*u+.02*math.sin(q*9),.33-.70*min(1,q/.60)-.045*max(0,q-.6)/.4+.014*math.sin(u*22),(.79+.085*math.sin(math.pi*min(1,u*1.05+.05))+.030*math.sin(u*19+q*2)) if q<.55 else (.79+.085*math.sin(math.pi*min(1,u*1.05+.05))+.030*math.sin(u*19+q*2))-(q-.55)/.45*(.44+.07*math.sin(u*9))))
    grid('bl',f,90,60,bk); [tube('bs',[f(i/60,q)+Vector((0,-.010,.006)) for i in range(61)],r,m) for q,r,m in ((.80,.016,cloth('bred','#6a1c1c','#b84a3c')),(.88,.007,gold()),(.73,.007,gold()))]; bt=plain('boot','#1a110b','#54402e',.45,8,.08,'#060403')
    for x,r in ((-.52,.1),(-.30,-.15)): e=E('bt',None,(x,-.36,0),(0,0,r-.25)); blob([('c',(0,0,.06),(.0,0,.27),.062,.066),('c',(.0,0,.05),(.15,0,.045),.055,.05),('s',(.17,0,.045),(.06,.055,.045))],bt,e,.010,3)
    c=E('cr',None,(1.32,-.08,0),(0,0,.08)); [box('cb',(0,-.19,.07+i*.185),(.40,.03,.10),pine(),c,(3,1,1),.004,.007) for i in range(3)]; [box('cs',(s*.19,0,.07+i*.185),(.03,.36,.10),pine('Y'),c,(1,3,1),.004,.007) for s in (-1,1) for i in range(3)]; [box('cp',(s*.16,-.165,.27),(.05,.03,.52),pine('Z'),c,(1,1,3),.003,.006) for s in (-1,1)]; [box('ct',(-.14+i*.14,0,.53),(.132,.42,.03),pine('Y'),c,(1,3,1),.004,.006) for i in range(3)]; box('ci',(0,-.05,.26),(.34,.2,.44),dk(),c); lathe('pl',[(.10,0),(.105,.018),(.002,.012)],steel(),c,24,loc=(-.06,-.06,.545)); candle((1.25,-.145,.556),.034,.24); box('bk',(.13,-.02,.575),(.14,.18,.055),cloth('bkr','#5a1a18','#9c3c34'),c,(1,1,1),.002,.008,(0,0,.3)); return (-1.24,1.66,-.12,1.30)
def keyrack(v):
    """The jailer's rack; its five keys hang from (-.70+.35*i,1.67) and are layers of their own."""
    for s in (-1,1): box('ps',(s*.90,0,.95),(.15,.15,1.86),oak('Z'),None,(1,1,9),.005,.018); dome('kb',(s*.90,0,1.94),.090,oak('Z'),None,'Y',1); box('ft',(s*.90,0,.055),(.58,.24,.11),oak(),None,(3,1,1),.006,.018); [box('br',(s*.90+q*.15,-.03,.25),(.065,.09,.36),oak('Z'),None,(1,1,2),.004,.010,(0,q*-.55,0)) for q in (-1,1)]
    box('tb',(0,-.02,1.76),(2.16,.13,.17),oak(),None,(11,1,1),.006,.016); box('lb',(0,0,.52),(1.80,.09,.11),oak(),None,(9,1,1),.006,.012); K={}; pl=brass()
    for i in range(5):
        x=-.70+.35*i; dome('hk',(x,-.095,1.76),.045,bfe(),None,'Y',.6); tube('hk',[(x,-.10,1.75),(x,-.155,1.73),(x,-.165,1.68),(x,-.13,1.655)],.012,bfe()); box('tg',(x+.12,-.09,1.76),(.075,.012,.05),pl,None,(1,1,1),.001,.004); q=E('k%d'%i); K['k%d'%i]=[q]; m=[brass(),steel()][i%3==1]; y=-.15; z=1.67
        if i%2: [ring('bo',(x+a,y,z-b),.060,.021,m,q) for a,b in ((-.072,.145),(.072,.145),(0,.040))]
        else: ring('bo',(x,y,z-.115),.115,.024,m,q,sz=1.05); bar((x-.10,y,z-.115),(x+.10,y,z-.115),.014,m,q)
        lathe('sh',fine([(.034,0),(.044,-.02),(.030,-.045),(.040,-.07),(.024,-.10),(.022,-.42),(.030,-.45),(.030,-.52),(.002,-.53)],2)[::-1],m,q,18,loc=(x,y,z-.235)); [box('bi',(x+.085,y,z-.235+b),(.135,.032,h),m,q,(1,1,1),.001,.004) for b,h in ((-.335,.052),(-.415,.040),(-.490,.040))]; box('bs',(x+.045,y,z-.235-.41),(.05,.032,.20),m,q,(1,1,1),.001,.004)
    return (-1.24,1.24,-.12,2.10),K
def easel(v):
    """What the ancestor's portrait stands on: two legs leaning together, a ledge with pegs, a third leg behind."""
    ok=lambda ax='Z':wood('oakd',ax,dark='#1a0f08',mid='#5a3820',light='#94663c')
    for s in (-1,1): log((s*.80,-.10,-.02),(s*.13,.12,2.86),.042,None,ok('Z'),1,4,False)
    log((0,.86,-.02),(0,.16,2.60),.036,None,ok('Z'),1,6,False); box('hd',(0,.12,2.80),(.46,.10,.13),ok('X'),None,(4,1,1),.005,.02)
    box('lg',(0,-.08,.655),(1.62,.20,.075),ok('X'),None,(9,1,1),.005,.016); box('lp',(0,-.17,.715),(1.62,.035,.06),ok('X'),None,(9,1,1),.004,.01)
    [lathe('pg',fine([(.022,0),(.030,.05),(.018,.09),(.0,.11)],2),ok('Z'),None,14,loc=(s*.55,-.19,.62)) for s in (-1,1)]
    box('st',(0,.02,1.62),(1.02,.07,.09),ok('X'),None,(6,1,1),.005,.014); return (-1.0,1.0,-.12,3.0)
def waymark(v):
    """A winter waymark: a pole with the red-white-red mark, snow blown on its windward side."""
    log((0,0,-.03),(0,0,.80),.030,None,old('Z'),.85,5,False); lathe('tp',[(.026,0),(.018,.012),(.002,.018)],endgrain(),None,12,loc=(0,0,.80)); drift(-.030,.022,-.022,.022,.818,.030,None,3)
    for z,c in ((.70,('#7a1c1c','#c8443e')),(.65,('#a8aeb8','#e8ecf2')),(.60,('#7a1c1c','#c8443e'))): lathe('mk',[(.0315,-.024),(.0315,.024)],cloth('mk'+c[0][1:],*c),None,16,loc=(0,0,z))
    rime([(0,0,.10),(0,0,.56)],.028,3); [boulder((x,y,.015),r,i,(1.1,1,.8),i+3,None,st(i)) for i,(x,y,r) in enumerate(((-.08,-.03,.06),(.07,-.05,.055),(.0,-.09,.05)))]; return (-.24,.24,-.10,.92)
PIECES={n:(f,v) for n,f,v in ((k if isinstance(k,tuple) else (k.__name__,k,0)) for k in (easel,waymark,beacon,sledge,cairn2,herbs,('herbs1',herbs,1),ironbox,hut,rack2,bozi,windwall,peak,struck,ghost,('ghost2',ghost,1),frame,grave,feast,booth,rubble,choke,cot,keyrack))}
if __name__=='__main__': run(PIECES)
