"""Shared Blender kit: meshes with hand-hewn edges, painted materials, camera, light, multi-pass render."""
import bpy, bmesh, math, random
from mathutils import Vector, noise, Matrix
MATS={}
RESERVED={*range(40,60),90,*range(99,174)}   # numbers paint.py treats in a way of their own (passage, snow, treasure)
_id=[0]
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True); MATS.clear(); _id[0]=0
    sc=bpy.context.scene; sc.render.engine='CYCLES'; c=sc.cycles; c.device='CPU'; c.samples=72; c.use_denoising=True
    c.max_bounces=5; c.use_adaptive_sampling=True; sc.render.film_transparent=True; sc.view_settings.view_transform='Standard'
    import os; nt=int(os.environ.get('THREADS','0'))
    if nt: sc.render.threads_mode='FIXED'; sc.render.threads=nt
    w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True
    bg=[n for n in w.node_tree.nodes if n.type=='BACKGROUND'][0]; bg.inputs[0].default_value=(.20,.27,.42,1); bg.inputs[1].default_value=.30
    vl=bpy.context.view_layer; vl.use_pass_normal=True; vl.use_pass_z=True; vl.use_pass_object_index=True; vl.use_pass_diffuse_color=True
    return sc
GROUND=5300 # to 5349: ground, ice, stones sunk in it; thin snow lying on it gets no line of ink round it
HAIR=5201   # from here to 5299: straw, needles
def link(me,name,mat,parent=None,idx=None):
    o=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(o)
    if mat: me.materials.append(mat)
    _id[0]+=1
    while _id[0] in RESERVED: _id[0]+=1
    o.pass_index=idx if idx is not None else _id[0]
    if parent: o.parent=parent
    return o
def finish(bm,name,mat,parent,jit=.004,freq=3.,bev=.008,smooth=False,idx=None,seed=0):
    if bev:
        es=[e for e in bm.edges if len(e.link_faces)==2 and e.calc_face_angle(0)>.6]
        bmesh.ops.bevel(bm,geom=es,offset=bev,segments=2,profile=.6,affect='EDGES',clamp_overlap=True)
    if jit:
        for v in bm.verts:
            n=noise.noise_vector(v.co*freq+Vector((seed*7.3,seed*1.7,seed*3.1))); v.co+=n*jit
            v.co+=noise.noise_vector(v.co*freq*5+Vector((seed,0,0)))*jit*.35
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    for f in bm.faces: f.smooth=smooth
    me=bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    return link(me,name,mat,parent,idx)
def box(name,c,s,mat,parent=None,cuts=(6,1,1),jit=.004,bev=.008,rot=(0,0,0),idx=None,seed=None):
    bm=bmesh.new(); nx,ny,nz=[max(1,int(q)) for q in cuts]
    seed=seed if seed is not None else random.random()*50
    def P(i,j,k): return Vector(((i/nx-.5)*s[0],(j/ny-.5)*s[1],(k/nz-.5)*s[2]))
    V={}
    def v(i,j,k):
        if (i,j,k) not in V: V[i,j,k]=bm.verts.new(P(i,j,k))
        return V[i,j,k]
    for i in range(nx):
        for j in range(ny):
            for k in (0,nz): bm.faces.new([v(i,j,k),v(i+1,j,k),v(i+1,j+1,k),v(i,j+1,k)])
    for i in range(nx):
        for k in range(nz):
            for j in (0,ny): bm.faces.new([v(i,j,k),v(i+1,j,k),v(i+1,j,k+1),v(i,j,k+1)])
    for j in range(ny):
        for k in range(nz):
            for i in (0,nx): bm.faces.new([v(i,j,k),v(i,j+1,k),v(i,j+1,k+1),v(i,j,k+1)])
    o=finish(bm,name,mat,parent,jit,3.,bev,idx=idx,seed=seed); o.location=c; o.rotation_euler=rot; return o
def dome(name,c,r,mat,parent=None,axis='Y',flat=.55,idx=None):
    bm=bmesh.new(); bmesh.ops.create_uvsphere(bm,u_segments=16,v_segments=10,radius=r)
    for v in bm.verts:
        if axis=='Y': v.co.y*=flat
        elif axis=='X': v.co.x*=flat
        else: v.co.z*=flat
    o=finish(bm,name,mat,parent,jit=r*.08,freq=30,bev=0,smooth=True,idx=idx); o.location=c; return o
def tube(name,pts,r,mat,parent=None,closed=False,idx=None):
    cu=bpy.data.curves.new(name,'CURVE'); cu.dimensions='3D'; cu.bevel_depth=r; cu.bevel_resolution=4
    sp=cu.splines.new('POLY'); sp.points.add(len(pts)-1); sp.use_cyclic_u=closed
    for p,q in zip(sp.points,pts): p.co=(*q,1)
    o=link(cu,name,mat,parent,idx); return o
def ring(name,c,R,r,mat,parent=None,rot=(0,0,0),a0=0,a1=2*math.pi,idx=None,sx=1,sz=1):
    n=36; full=abs(a1-a0)>6.28
    pts=[(math.cos(a0+(a1-a0)*i/(n if full else n-1))*R*sx,0,math.sin(a0+(a1-a0)*i/(n if full else n-1))*R*sz) for i in range(n)]
    o=tube(name,pts,r,mat,parent,full,idx); o.location=c; o.rotation_euler=rot; return o
def prism(name,poly,y0,y1,mat,parent=None,jit=.002,bev=.006,idx=None,plane='XZ'):
    bm=bmesh.new()
    f=lambda p,y:(p[0],y,p[1]) if plane=='XZ' else (p[0],p[1],y)
    a=[bm.verts.new(f(p,y0)) for p in poly]; b=[bm.verts.new(f(p,y1)) for p in poly]; n=len(poly)
    bm.faces.new(a); bm.faces.new(b[::-1])
    for i in range(n): bm.faces.new([a[i],a[(i+1)%n],b[(i+1)%n],b[i]])
    return finish(bm,name,mat,parent,jit,4.,bev,idx=idx,seed=random.random()*50)
# ---- materials ----
class NT:
    def __init__(s,name):
        s.m=bpy.data.materials.new(name); s.m.use_nodes=True; s.t=s.m.node_tree; s.t.nodes.clear()
    def n(s,t,**kw):
        q=s.t.nodes.new(t); ins=kw.pop('i',{})
        for k,v in kw.items(): setattr(q,k,v)
        for k,v in ins.items(): s.set(q,k,v)
        return q
    def set(s,q,k,v):
        i=q.inputs[k]
        if hasattr(v,'is_output') : s.t.links.new(v,i)
        else: i.default_value=(*v,1) if isinstance(v,tuple) and len(v)==3 and i.type=='RGBA' else v
    def math(s,op,a,b=0,c=0,clamp=False): return s.n('ShaderNodeMath',operation=op,use_clamp=clamp,i={0:a,1:b,2:c}).outputs[0]
    def ramp(s,f,stops,interp='LINEAR'):
        r=s.n('ShaderNodeValToRGB',i={0:f}); e=r.color_ramp; e.interpolation=interp
        while len(e.elements)<len(stops): e.elements.new(.5)
        for el,(p,c) in zip(e.elements,stops): el.position=p; el.color=(*c,1) if len(c)==3 else c
        return r.outputs[0]
    def mix(s,f,a,b,mode='MIX'):
        q=s.n('ShaderNodeMix',data_type='RGBA',blend_type=mode)
        for idx,v in ((0,f),(6,a),(7,b)): s.set(q,idx,(*v,1) if isinstance(v,tuple) and len(v)==3 else v)
        return q.outputs[2]
    def edge(s,r=.014,lo=.02,hi=.2):  # where a painter puts the worn, light edge
        b=s.n('ShaderNodeBevel',samples=8,i={0:r}).outputs[0]; g=s.n('ShaderNodeNewGeometry').outputs['Normal']
        d=s.n('ShaderNodeVectorMath',operation='DOT_PRODUCT',i={0:b,1:g}).outputs['Value']
        inv=s.math('SUBTRACT',1,d); return s.n('ShaderNodeMapRange',i={0:inv,1:lo,2:hi}).outputs[0]
    def ao(s,dist=.12): return s.n('ShaderNodeAmbientOcclusion',samples=8,i={'Distance':dist}).outputs['AO']
    def noise(s,vec,scale,detail=4,rough=.55,dist=0): return s.n('ShaderNodeTexNoise',i={'Vector':vec,'Scale':scale,'Detail':detail,'Roughness':rough,'Distortion':dist}).outputs[0]
    def out(s,col,rough=.7,metal=0,bump=None,bs=.3,spec=.4,emit=None,es=0):
        b=s.n('ShaderNodeBsdfPrincipled'); s.set(b,'Base Color',col); s.set(b,'Roughness',rough); s.set(b,'Metallic',metal); s.set(b,'Specular IOR Level',spec)
        if bump is not None: s.set(b,'Normal',s.n('ShaderNodeBump',i={'Strength':bs,'Distance':.02,'Height':bump}).outputs[0])
        if emit is not None: s.set(b,'Emission Color',(*emit,1)); s.set(b,'Emission Strength',es)
        o=s.n('ShaderNodeOutputMaterial'); s.t.links.new(b.outputs[0],o.inputs[0]); return s.m
def hexc(h):
    c=[int(h[i:i+2],16)/255 for i in (1,3,5)]; return tuple(((x+.055)/1.055)**2.4 if x>.04 else x/12.92 for x in c)
def wood(name,axis='X',dark='#2f1c0e',mid='#6b4424',light='#9a6a3a',frost=None,scale=1.,worn='#d9a868'):
    if name in MATS: return MATS[name]
    t=NT(name); tc=t.n('ShaderNodeTexCoord').outputs['Object']; rnd=t.n('ShaderNodeObjectInfo').outputs['Random']
    st={'X':(1.1,9,9),'Z':(9,9,1.1),'Y':(9,1.1,9)}[axis]
    off=t.n('ShaderNodeCombineXYZ',i={0:t.math('MULTIPLY',rnd,37),1:t.math('MULTIPLY',rnd,91),2:t.math('MULTIPLY',rnd,53)}).outputs[0]
    v=t.n('ShaderNodeMapping',i={'Vector':tc,'Location':off,'Scale':tuple(q*scale for q in st)}).outputs[0]
    big=t.noise(v,1.4,3,.5,.6); fine=t.noise(v,5.5,5,.65,.4)
    # ink grain: contour lines of a stretched noise read as drawn wood rings
    con=t.math('PINGPONG',t.math('MULTIPLY',big,9),.5); line=t.n('ShaderNodeMapRange',i={0:con,1:.0,2:.13,3:1,4:0}).outputs[0]
    line=t.math('MULTIPLY',line,t.n('ShaderNodeMapRange',i={0:fine,1:.38,2:.6}).outputs[0])
    tone=t.math('ADD',t.math('MULTIPLY',big,.62),t.math('MULTIPLY',fine,.38)); tone=t.math('ADD',tone,t.math('MULTIPLY',t.math('SUBTRACT',rnd,.5),.24))
    c=t.ramp(tone,[(.3,hexc(dark)),(.5,hexc(mid)),(.7,hexc(light))])
    c=t.mix(t.math('MULTIPLY',line,.8),c,hexc('#160b05'))
    e=t.edge(.016,.015,.16); e=t.math('MULTIPLY',e,t.n('ShaderNodeMapRange',i={0:t.noise(tc,9,3),1:.36,2:.56}).outputs[0])
    c=t.mix(t.math('MULTIPLY',e,.75),c,hexc(worn))
    a=t.n('ShaderNodeMapRange',i={0:t.ao(.10),1:.25,2:.85,3:.75,4:0}).outputs[0]; c=t.mix(a,c,hexc('#120a06'))
    if frost: # hoarfrost climbing from the ground
        z=t.n('ShaderNodeSeparateXYZ',i={0:t.n('ShaderNodeNewGeometry').outputs['Position']}).outputs[2]
        f=t.n('ShaderNodeMapRange',i={0:t.math('ADD',z,t.math('MULTIPLY',t.noise(tc,7,5),frost)),1:frost*.42,2:frost*1.02,3:.62,4:0}).outputs[0]
        c=t.mix(f,c,hexc('#a9c0d6'))
    h=t.math('SUBTRACT',fine,t.math('MULTIPLY',line,.6)); MATS[name]=t.out(c,.72,0,h,.5,.25); return MATS[name]
def iron(name='iron',base='#2a303c',lite='#67748a',rust=.5,frost=None):
    if name in MATS: return MATS[name]
    t=NT(name); tc=t.n('ShaderNodeNewGeometry').outputs['Position']; n=t.noise(tc,7,5,.6); n2=t.noise(tc,26,3,.6)
    c=t.ramp(n,[(.3,hexc('#12151c')),(.55,hexc(base)),(.75,hexc('#434d60'))])
    r=t.n('ShaderNodeMapRange',i={0:t.noise(tc,11,5,.7,.5),1:.54,2:.66,3:0,4:rust}).outputs[0]; c=t.mix(r,c,hexc('#7a3f1f'))
    e=t.edge(.012,.01,.14); c=t.mix(t.math('MULTIPLY',e,.85),c,hexc(lite)); a=t.n('ShaderNodeMapRange',i={0:t.ao(.05),1:.2,2:.8,3:.7,4:0}).outputs[0]
    c=t.mix(a,c,hexc('#07080c'))
    if frost:
        z=t.n('ShaderNodeSeparateXYZ',i={0:tc}).outputs[2]
        f=t.n('ShaderNodeMapRange',i={0:t.math('ADD',z,t.math('MULTIPLY',n2,frost)),1:frost*.42,2:frost,3:.5,4:0}).outputs[0]; c=t.mix(f,c,hexc('#a9c0d6'))
    MATS[name]=t.out(c,.42,.55,t.math('ADD',n,t.math('MULTIPLY',n2,.6)),.55,.6); return MATS[name]
def metal(name,dark,mid,light,rough=.3,verd=0):
    if name in MATS: return MATS[name]
    t=NT(name); tc=t.n('ShaderNodeNewGeometry').outputs['Position']; n=t.noise(tc,14,4,.6)
    c=t.ramp(n,[(.3,hexc(dark)),(.5,hexc(mid)),(.72,hexc(light))]); e=t.edge(.012,.01,.14); c=t.mix(t.math('MULTIPLY',e,.7),c,hexc(light))
    if verd: c=t.mix(t.n('ShaderNodeMapRange',i={0:t.noise(tc,20,4,.7),1:.56,2:.66,3:0,4:verd}).outputs[0],c,hexc('#4f7d68'))
    a=t.n('ShaderNodeMapRange',i={0:t.ao(.05),1:.2,2:.85,3:.75,4:0}).outputs[0]; c=t.mix(a,c,hexc('#1c0f04'))
    MATS[name]=t.out(c,rough,.75,n,.25,.6); return MATS[name]
def plain(name,a,b,rough=.8,scale=6,aod=.12,shade='#0a0c12'):
    if name in MATS: return MATS[name]
    t=NT(name); tc=t.n('ShaderNodeNewGeometry').outputs['Position']; n=t.noise(tc,scale,5,.6)
    c=t.mix(t.n('ShaderNodeMapRange',i={0:n,1:.35,2:.65}).outputs[0],hexc(a),hexc(b)); ao=t.n('ShaderNodeMapRange',i={0:t.ao(aod),1:.2,2:.85,3:.75,4:0}).outputs[0]
    c=t.mix(ao,c,hexc(shade)); MATS[name]=t.out(c,rough,0,n,.4,.3); return MATS[name]
# ---- light, camera, render ----
def area(loc,target,size,power,col):
    l=bpy.data.lights.new('a','AREA'); l.size=size; l.energy=power; l.color=col; o=bpy.data.objects.new('a',l); bpy.context.collection.objects.link(o)
    o.location=loc; o.rotation_euler=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); return o
def point(loc,power,col,size=.1):
    l=bpy.data.lights.new('p','POINT'); l.energy=power; l.color=col; l.shadow_soft_size=size; o=bpy.data.objects.new('p',l); bpy.context.collection.objects.link(o); o.location=loc; return o
def camera(dist,eye,x0,x1,z0,z1,px):
    """Level camera (uprights stay upright): sees x0..x1, z0..z1 on the plane y=0, px pixels per unit."""
    sc=bpy.context.scene; c=bpy.data.cameras.new('c'); o=bpy.data.objects.new('c',c); bpy.context.collection.objects.link(o); sc.camera=o
    W,H=x1-x0,z1-z0; o.location=((x0+x1)/2,-dist,eye); o.rotation_euler=(math.pi/2,0,0); c.sensor_fit='HORIZONTAL'; c.sensor_width=36; c.lens=36*dist/W
    c.shift_x=0; c.shift_y=((z0+z1)/2-eye)/W; c.clip_end=max(100,dist*2)
    sc.render.resolution_x=round(W*px); sc.render.resolution_y=round(H*px); sc.render.resolution_percentage=100
def render(path):
    sc=bpy.context.scene; s=sc.render.image_settings
    if hasattr(s,'media_type'): s.media_type='MULTI_LAYER_IMAGE'
    s.file_format='OPEN_EXR_MULTILAYER'; s.color_depth='16'; sc.render.filepath=path; bpy.ops.render.render(write_still=True)
def under(o,p):
    while o:
        if o==p: return True
        o=o.parent
    return False
def unseen(objs):
    """These are not in the picture, but their shadow and the light they throw back are."""
    for o in bpy.data.objects: o.visible_camera=o not in objs
