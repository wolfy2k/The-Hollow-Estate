"""The doorway of the estate: pointed stone arch, passage behind it, two leaves on hinges that swing away from us."""
import sys,os,math,random; PX=float(os.environ.get('PX','300')); sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
W,H,R=1.28,2.88,.115; hw=W/2; SP=H-hw*1.08   # opening, ring of stone, springing line (as doorArch in js/scene-doors.js)
def bez(a,b,c,d,n):
    return [tuple((1-t)**3*a[i]+3*(1-t)**2*t*b[i]+3*(1-t)*t*t*c[i]+t**3*d[i] for i in (0,1)) for t in [q/n for q in range(n+1)]]
def arch(h=hw,top=H,n=14):
    sp=top-h*1.08; return bez((-h,sp),(-h,sp+h*.58),(-h*.4,top-h*.12),(0,top),n)      # left half, springing to apex
def zat(x,h=hw,top=H):
    c=arch(h,top,60); x=-abs(x)
    for a,b in zip(c,c[1:]):
        if a[0]<=x<=b[0]: return a[1]+(b[1]-a[1])*(x-a[0])/max(1e-6,b[0]-a[0])
    return top-h*1.08 if x<=-h else top
def stone(n,seed): return plain(n,*[('#4b5261','#6c7486'),('#434a59','#616a7c'),('#525a69','#757e90')][seed%3],rough=.85,scale=7,aod=.10,shade='#0b0d13')
def leaf(side,mat,fe,st,E):
    """Origin on the hinge at the jamb; x runs to the middle."""
    p=E('leaf%d'%side); p.location=(side*(hw-.004),.10,0); n=4; w=(hw-.012)/n
    for i in range(n):
        xa,xb=hw-.004-i*w-.004,hw-.004-(i+1)*w+.004; m=6; pts=[(xa,.03),(xa,zat(xa)-.012)]+[(xa+(xb-xa)*q/m,zat(xa+(xb-xa)*q/m)-.012) for q in range(1,m+1)]+[(xb,.03)]
        poly=[(side*(x-(hw-.004)),z) for x,z in pts]
        if side<0: poly=poly[::-1]
        d=random.uniform(-.006,.006); prism('pl',poly,-.030+d,.030+d,mat,p,.004,.009)
    for fz in (.26,.70):                                    # strap hinges with a spear head
        z=H*fz; L=hw*.86; f=lambda x,dz:(-side*x,z+dz); poly=[f(-.0,.052),f(L*.70,.034),f(L*.74,.075),f(L*.86,.050),f(L,0),f(L*.86,-.050),f(L*.74,-.075),f(L*.70,-.034),f(-.0,-.052)]
        if side>0: poly=poly[::-1]
        prism('strap',poly,-.062,-.034,fe,p,.002,.007,idx=60+(side>0)*4+(fz>.5))
        for q in range(4): dome('riv',(-side*(.06+L*.19*q),-.066,z),.021,fe,p,'Y',.7)
    for z in (.10,.98,1.32,2.05):                            # nails in rows
        for q in range(n): dome('nail',(-side*(w*(q+.5)),-.036,z+random.uniform(-.01,.01)),.017,fe,p,'Y',.7)
    x=-side*(hw-.115); dome('rose',(x,-.040,1.30),.062,fe,p,'Y',.30,idx=70); dome('boss',(x,-.064,1.30),.026,st,p,'Y',.8,idx=71)
    ring('pull',(x,-.082,1.225),.072,.0145,st,p,rot=(.10,0,0),idx=72); return p
def build():
    random.seed(9); sc=reset(); E=lambda n,p=None:(lambda o:(bpy.context.collection.objects.link(o),setattr(o,'parent',p),o)[2])(bpy.data.objects.new(n,None))
    fe=iron('iron',rust=.45); st=metal('steel','#3c3f45','#83868c','#d6d3c8',.3); wd=wood('door','Z',dark='#24160c',mid='#573820',light='#8a6038',frost=.42)
    # ring of dressed stone: quoins up the jambs, wedges over the arch, a keystone
    for s in (-1,1):
        z=0; k=0
        while z<SP-.02:
            h=min(SP-z,random.choice((.21,.27,.33))); h=SP-z if SP-z-h<.12 else h; d=(k%2)*.035
            box('q',(s*(hw+R/2+d/2),-.02,z+h/2),(R+d,.20,h-.010),stone('st%d'%((k+(s>0))%3),k+(s>0)),None,(1,1,3),.007,.012); z+=h; k+=1
        c=arch(); o=arch(hw+R,H+R*1.15); n=5
        for q in range(n):
            i0,i1=q*len(c)//n,min(len(c)-1,(q+1)*len(c)//n); e=.09
            seg=[c[i] for i in range(i0,i1+1)]+[o[i] for i in range(i1,i0-1,-1)]; cx=sum(v[0] for v in seg)/len(seg); cz=sum(v[1] for v in seg)/len(seg)
            seg=[(cx+(v[0]-cx)*.975,cz+(v[1]-cz)*.985) for v in seg]; seg=[(-s*v[0]*-1*-1 if False else (v[0] if s<0 else -v[0]),v[1]) for v in seg]
            if s>0: seg=seg[::-1]
            prism('v',seg,-.12,.08,stone('st%d'%((q+(s>0))%3),q),None,.006,.012)
    prism('key',[(-.085,H-.07),(.085,H-.07),(.115,H+R*1.15+.07),(-.115,H+R*1.15+.07)],-.165,.08,stone('st2',2),None,.005,.014)
    # snow on the crown of the ring
    sn=plain('snow','#a9bdd6','#d3e0ee',.9,5,.05,'#6d8ab2'); o=arch(hw+R,H+R*1.15,40)
    bm=bmesh.new(); rows=[]; full=o+[(-x,z) for x,z in o[::-1][1:]]
    for i,(x,z) in enumerate(full):
        u=abs(x)/(hw+R); t=.055*(1-u**2.2*1.15)*(1+.5*noise.noise(Vector((x*6,1,2))))+.02*noise.noise(Vector((x*15,4,2))); a=full[max(0,i-1)]; b=full[min(len(full)-1,i+1)]
        nx,nz=-(b[1]-a[1]),b[0]-a[0]; l=math.hypot(nx,nz); nx/=l; nz/=l; row=[]
        lift=.070*max(0,1-abs(x)/.15)**.5 if abs(x)<.15 else 0
        for j in range(9): an=math.pi*j/8; row.append(bm.verts.new((x+nx*(t*math.sin(an)-.012),-.02-math.cos(an)*.115,z+nz*(t*math.sin(an)-.012)+lift)))
        rows.append(row)
    for a,b in zip(rows,rows[1:]):
        for j in range(8): bm.faces.new([a[j],b[j],b[j+1],a[j+1]])
    finish(bm,'snow',sn,None,.003,8,0,smooth=True,idx=90)
    box('sill',(0,-.10,-.045),(W+R*2+.10,.42,.09),stone('st1',1),None,(10,1,1),.008,.014)
    ring_=list(bpy.data.objects)
    # the passage: thick wall, flagged floor, courses of stone, a far arch open to moonlight
    dp=1.9; ws=stone('st1',1); fl=plain('flag','#3c4250','#565e6e',.7,6,.08,'#090b10')
    for s in (-1,1):
        z=0; k=0
        while z<H+.1:
            y=.17-(k%2)*.22
            while y<dp: box('w',(s*(hw+.16),y+.22,z+.17),(.20,.43,.33),stone('st%d'%((k+int(y*5))%3),k),None,(1,1,1),.008,.012,idx=40+(k*3+int(y*5))%10); y+=.44
            z+=.34; k+=1
    y=.12; k=0
    while y<dp:
        x=-hw-(k%2)*.2
        while x<hw: box('f',(x+.2,y+.2,-.03),(.39,.39,.06),fl,None,(1,1,1),.007,.012,idx=53+(k+int(x*5+9))%7); x+=.40
        y+=.40; k+=1
    blk=plain('blk','#0a0c11','#141821',1); 
    bm=bmesh.new(); left=[(x*.36/hw,1.45+(z-SP)*.36/hw) for x,z in arch()]; col=[(-1.2,0),(-.36001,0)]+left+[(-x,z) for x,z in left[::-1][1:]]+[(.36001,0),(1.2,0)]
    for p,q in zip(col,col[1:]):                                   # the wall above and beside the far arch, column by column
        if abs(p[0]-q[0])>.0005: bm.faces.new([bm.verts.new(v) for v in ((p[0],dp,p[1]),(q[0],dp,q[1]),(q[0],dp,3.3),(p[0],dp,3.3))])
    finish(bm,'back',ws,None,0,1,0,idx=50)
    t=NT('moon'); t.out((0,0,0),1,emit=(.15,.25,.42),es=.60); box('moon',(0,dp+.9,1),(3,.02,4),t.m,idx=51)
    prism('roof',[(-1.2,H+.05),(1.2,H+.05),(1.2,H+.4),(-1.2,H+.4)],.1,dp,blk,idx=52)
    way=[o for o in bpy.data.objects if o not in ring_]
    lv=[leaf(-1,wd,fe,st,E),leaf(1,wd,fe,st,E)]
    # light: the party's lantern from the left and low, sconces, a cold breath down the passage
    area((-2.6,-3.4,2.3),(0,0,1.2),1.0,300,(1,.74,.46)); area((2.4,-3.2,4.6),(0,0,1.6),2,80,(.62,.76,1)); area((0,dp+.6,1.5),(0,0,.3),.8,34,(.45,.65,1))
    camera(8.5,1.9,-.90,.90,-.16,3.20,PX); return dict(sc=sc,lv=lv,ring=ring_,way=way)
def layers(s,out):
    """The stone frame with the passage behind it, and each leaf alone, shut: the game swings them (doorLeaf, js/scene-room-art.js)."""
    L,Rr=[[o for o in bpy.data.objects if under(o,p)] for p in s['lv']]
    for o in L+Rr: o.hide_render=True
    render(f'{out}/door_frame.exr')
    for o in L+Rr: o.hide_render=False
    for n,other in (('left',Rr),('right',L)): unseen(s['ring']+s['way']+other); render(f'{out}/door_{n}.exr')
if __name__=='__main__': s=build(); s['sc'].cycles.samples=int(sys.argv[2]) if len(sys.argv)>2 else 24; layers(s,sys.argv[1])
