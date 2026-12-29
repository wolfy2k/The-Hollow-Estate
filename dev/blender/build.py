"""The estate's painted things, from models to the game's picture sheets.
   python build.py render <dir> [chest|door|furniture name ...]   renders what is named (all of it: about a quarter of an hour)
   python build.py pack <dir>                                      paints the renders, writes assets/r-*.webp and js/data-room-art.js"""
import sys,os,io,subprocess
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.dirname(os.path.dirname(HERE)); sys.path.insert(0,HERE)
NAMES='shelf shelf2 rack rack2 grille dresser hearth fire clock casks banner pegs coats heap heap2 chair table books books2 lectern sacks crate stool bucket candles sheet sheet2 barrel'.split()
# lohi: the span of light pressed into bands, the same for every layer of a thing (measured on the whole thing, lid shut, doors closed)
SHEETS=dict(
 chest=dict(px=300,to=200,names=['shut','full','bare','lidout','lidin'],pre='chest_',box=(-1.10,1.86),kw=dict(rich=[99,173],gain=1.16,lift=.12,hatch=.20,hlk=.06,lohi=(-2.642,1.033))),
 door=dict(px=300,to=200,names=['frame','left','right'],pre='door_',box=(-.90,3.20),kw=dict(gain=.91,lift=.02,hatch=.18,hlk=.05,hole=(-.90,3.20,.64,2.88),lohi=(-2.794,.5497))),
 rooms=dict(px=250,to=160,names=NAMES,pre='',box=None,kw=dict(thin=(5000,5199),rich=[5000,5200],gain=1.0,lift=.03,hatch=.18,hlk=.05,lohi=(-2.8,.9))))
def render(out,names):
    env=dict(os.environ); env.setdefault('OMP_NUM_THREADS',env.get('THREADS','4')); os.makedirs(out,exist_ok=True)
    run=lambda f,a,px:subprocess.run([sys.executable,os.path.join(HERE,f),*a],env={**env,'PX':str(px)},check=True)
    if not names or 'chest' in names: run('chest.py',[out],300)
    if not names or 'door' in names: run('door.py',[out],300)
    fur=[n for n in names if n in NAMES] or ([] if names else NAMES)
    if fur: run('furniture.py',[out,*fur],250)
def pack(src):
    from paint import paint,down; from PIL import Image; import furniture,numpy as np
    from concurrent.futures import ThreadPoolExecutor
    out=[]
    for sheet,s in SHEETS.items():
        def one(n):
            a=down(paint(f"{src}/{s['pre']}{n}.exr",float(s['px']),**s['kw']),s['to']/s['px']); a[a[...,3]<4]=0
            ys,xs=np.where(a[...,3]>3); x0,x1,y0,y1=xs.min(),xs.max()+1,ys.min(),ys.max()+1; vx,vz=s['box'] or view(furniture,n)
            return n,a[y0:y1,x0:x1],round(-vx*s['to']-x0,1),round(vz*s['to']-y0,1)
        P=list(ThreadPoolExecutor(3).map(one,s['names'])); wide,high,spot=nest({n:(a.shape[1],a.shape[0]) for n,a,_,_ in P})
        at={n:(*spot[n],a.shape[1],a.shape[0],ox,oy,a) for n,a,ox,oy in P}; im=np.zeros((high,wide,4),'u1')
        for x,y,w,h,_,_,a in at.values(): im[y:y+h,x:x+w]=a
        f=f'{ROOT}/assets/r-{sheet}.webp'; Image.fromarray(im).save(f,'WEBP',quality=84,alpha_quality=90,method=6); print(sheet,im.shape[1],'x',im.shape[0],os.path.getsize(f)//1024,'KB')
        out.append(f" {sheet}:{{px:{s['to']},at:{{\n"+',\n'.join('  '+','.join(f"{n}:[{','.join(f'{v:g}' for v in at[n][:6])}]" for n in s['names'][i:i+3]) for i in range(0,len(s['names']),3))+'}}')
    open(f'{ROOT}/js/data-room-art.js','w',newline='\n').write("""/* The Hollow Estate · js/data-room-art.js
   Where each painted thing of the estate lies on its sheet (assets/r-<sheet>.webp). Written by dev/blender/build.py: never by hand.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** By sheet: px = picture px per unit (a unit is 100 px of the stage), at = by name [x, y, w, h, and the thing's own origin in it:
 *  its middle, where it meets the floor]. @type {Record<string,{px:number,at:Record<string,number[]>}>} */
const ROOM_ART={
"""+',\n'.join(out)+'};\n')
def nest(size,gap=3):
    """Lay boxes {name:(w,h)} on the smallest sheet: each where it ends highest up, tried for many widths and orders."""
    best=None
    for W in range(max(w for w,h in size.values()),2049,8):
        for order in (lambda n:(-size[n][1],-size[n][0]),lambda n:(-size[n][0],-size[n][1]),lambda n:-size[n][0]*size[n][1],lambda n:-max(size[n])):
            sky=[(0,0,W)]; at={}                                     # the skyline: (x, how far down it is taken, width)
            for n in sorted(size,key=order):
                w,h=size[n]; spots=[]
                for i,(x,_,_) in enumerate(sky):
                    if x+w>W: break
                    y=max(b for a,b,c in sky if a<x+w and a+c>x); spots.append((y+h,x,y))
                _,x,y=min(spots); at[n]=(x,y); r=min(W,x+w+gap); new=[(x,y+h+gap,r-x)]
                for a,b,c in sky:
                    if a<x: new.append((a,b,min(c,x-a)))
                    if a+c>r: k=max(a,r); new.append((k,b,a+c-k))
                sky=sorted(new)
            wide=max(at[n][0]+size[n][0] for n in at); high=max(at[n][1]+size[n][1] for n in at)
            if high<=2048 and (best is None or wide*high<best[0]*best[1]): best=(wide,high,at)
    return best
def view(furniture,n):
    """The window a piece was rendered through: the last thing its function returns."""
    import re,inspect; f,v=furniture.PIECES[n]; t=inspect.getsource(f).strip().split('return ')[-1].split('\n')[0]; x0,_,_,z1=eval(t,{'v':v}); return x0,z1
if __name__=='__main__':
    if len(sys.argv)<3 or sys.argv[1] not in ('render','pack'): sys.exit(__doc__)
    (lambda:render(sys.argv[2],sys.argv[3:]) if sys.argv[1]=='render' else pack(sys.argv[2]))()
