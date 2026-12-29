"""Clouds of a winter night: real vapour, lit by the moon from the upper left and behind.
   python sky.py <out> [name ...]     units and helpers as in furniture.py"""
from road import *
def vapour(dens,lo=.30,floor=-.10):
    """Its thickness: torn by noise, thinning out below the height `floor`, so a cloud has a flat, soft underside."""
    w=NT('vapour'); p=w.n('ShaderNodeTexCoord').outputs['Object']; big=w.noise(p,1.3,6,.66,.4); z=w.n('ShaderNodeSeparateXYZ',i={0:p}).outputs[2]
    d=w.math('MULTIPLY',w.n('ShaderNodeMapRange',i={0:big,1:lo,2:lo+.22}).outputs[0],w.n('ShaderNodeMapRange',i={0:z,1:floor-.16,2:floor+.14}).outputs[0])
    v=w.n('ShaderNodeVolumePrincipled',i={'Color':(.93,.95,1),'Density':w.math('MULTIPLY',d,dens),'Anisotropy':.35}); w.t.links.new(v.outputs[0],w.n('ShaderNodeOutputMaterial').inputs['Volume']); return w.m
def puffs(P,dens,lump=.30,squash=1.,lo=.30,floor=-.10):
    """One body of vapour out of balls (x,z,r): billows upon billows."""
    o=blob([('s',(x,random.uniform(-.3,.3)*r,z),(r*1.2,r*.95,r*.82*squash)) for x,z,r in P],vapour(dens,lo,floor),None,.040,2)
    for sc,st in ((.70,lump),(.30,lump*.72),(.14,lump*.36),(.06,lump*.12)): t=bpy.data.textures.new('b','CLOUDS'); t.noise_scale=sc; t.noise_depth=1; d=o.modifiers.new('d','DISPLACE'); d.texture=t; d.strength=st; d.mid_level=.50
    return o
def bank_(v):
    """A long bank: towers in its middle, tattered at both ends."""
    rnd=random.Random((3,11,20)[v]); W,H=((4.4,1.0),(3.3,.86),(2.3,.62))[v]; P=[]; tw=[(rnd.uniform(-.6,.6),rnd.uniform(.10,.22),rnd.uniform(.6,1)) for _ in range(4)]
    for i in range(int(W*20)):
        x=rnd.uniform(-1,1); e=max(0,1-abs(x)**1.8); t=max(k*math.exp(-((x-c)/w)**2) for c,w,k in tw); top=H*(.22+.78*t)*e; q=rnd.random(); P.append((x*W,q*top,(.11+.30*e*(1-.45*q)*(.5+.5*t)*rnd.uniform(.7,1.1))*(H/.9)))
    puffs(P,4.4); return (-W*1.15,W*1.15,-.42,H*1.35+.40)
def streak(v):
    """A torn veil drawn out by the wind."""
    rnd=random.Random((4,9)[v]); W=(1.75,1.25)[v]; P=[]
    for i in range(60): x=rnd.uniform(-1,1); e=max(0,1-abs(x)**1.5); P.append((x*W,.10*math.sin(x*3.1+v)+rnd.uniform(-.16,.16)*e,.07+.17*e*rnd.uniform(.4,1.1)))
    o=puffs(P,3.4,.24,.60,.24,-.60); o.scale=(2.3,1,1); return (-W*2.3*1.16,W*2.3*1.16,-.46,.52)
def storm(v):
    """The underside of a storm: a ceiling of heavy rolls that runs out at both ends."""
    rnd=random.Random(5); P=[]
    for i in range(150): x=rnd.uniform(-1,1); e=1-abs(x)**2.6; P.append((x*3.4,rnd.uniform(-.55,.55)*(.35+.65*e),(.12+.34*e)*rnd.uniform(.6,1.15)))
    o=puffs(P,5.,.36,.85,.24,-1.4); o.scale=(1.75,1,1); return (-6.4,6.4,-1.25,1.25)
def night():
    for d,e,c in (((.62,.38,-.70),9.,(.93,.96,1)),((-.4,.8,.35),1.0,(.55,.66,1)),((.75,-.60,-.25),3.6,(.85,.92,1))): l=bpy.data.lights.new('sun','SUN'); l.energy=e; l.color=c; l.angle=.06; o=bpy.data.objects.new('sun',l); bpy.context.collection.objects.link(o); o.rotation_mode='QUATERNION'; o.rotation_quaternion=Vector(d).to_track_quat('-Z','Y')
    c=bpy.context.scene.cycles; c.volume_bounces=3; c.volume_step_rate=1.; c.volume_max_steps=256
PIECES={'cloud':(bank_,0),'cloud2':(bank_,1),'cloud3':(bank_,2),'veil':(streak,0),'veil2':(streak,1),'storm':(storm,0)}
if __name__=='__main__': run(PIECES,night,60,.5)
