"""The game's painted things, from models to its picture sheets.
   python build.py render <dir> [sheet|name ...]   renders what is named into <dir>/<model>/ (all of it: about two hours on four cores)
   python build.py pack <dir> [sheet ...]          paints the renders, writes assets/r-*.webp and js/data-room-art.js"""
import sys,os,io,json,re,subprocess
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.dirname(os.path.dirname(HERE)); sys.path.insert(0,HERE)
# lohi: the span of light pressed into bands, the same for every layer of a thing (measured on the whole thing, lid shut, doors closed)
SOFT=dict(thin=(5000,5199),rich=[5000,5200],gain=1.0,lift=.03,hatch=.18,hlk=.05,lohi=(-2.8,.9))
W=lambda s:s.split()
# A sheet: model (its script), px (rendered), to (px of the picture per unit), names (a.b = layer b of a), wrap: strips that repeat every 12
# units, rendered one unit longer, own: kw of a single thing, mist: clouds
SHEETS=dict(
 chest=dict(model='chest',px=300,to=200,names=W('shut full bare lidout lidin'),pre='chest_',box=(-1.10,1.86),kw=dict(rich=[99,173],gain=1.16,lift=.12,hatch=.20,hlk=.06,lohi=(-2.642,1.033))),
 door=dict(model='door',px=300,to=200,names=W('frame left right'),pre='door_',box=(-.90,3.20),kw=dict(gain=.91,lift=.02,hatch=.18,hlk=.05,hole=(-.90,3.20,.64,2.88),lohi=(-2.794,.5497))),
 rooms=dict(model='furniture',px=250,to=160,names=W('shelf shelf2 rack rack2 grille dresser hearth fire clock casks banner pegs coats heap heap2 chair table books books2 lectern sacks crate stool bucket candles sheet sheet2 barrel')),
 prison=dict(model='prison',px=250,to=160,names=W('cell cell.in cell.bars cell.gate cell.bones cell.guest cell.hands gates.left gates.right keys keys2 warrants chains straw ball bench stocks ledger')),
 mine=dict(model='mine',px=230,to=160,names=W('door door.left door.right post lamp sprags crystals oreface oreface.ore rift rift2 sidedrift lagging tools tallies bullion altar votives pump cavein slot wheel cartnear timbers spoil ingots')),
 minefinds=dict(model='mine',px=230,to=180,names=W('orecart orecart.ore barbara canary canary.cage canary.bird winch winch.lock winch.up powder powder1 vein vein.ore brazier shiftbell shiftbell.bell')),
 road=dict(model='road',px=230,to=170,names=W('kiln cairn shrine well well.bucket shelter coach coach.curtain cart gibbet gibbet.cage woodpile highseat bell bell.bell scarecrow scarecrow.crow icehole wall fence rocks rails mile'),
  tone={n:(.62,.70,.84) for n in W('wall fence rocks rails mile')}),
 camp=dict(model='road',px=230,to=170,names=W('camp camp.lit wheel horse horse.head tent tent.lit tent2 palisade tower tower.lit gear bench tripod hearth')),
 sign=dict(model='road',px=230,to=170,names=W('post pole plank lamp bough mound mound2'),own={n:dict(lohi=(-2.9,.95),brush=.2,hatch=.08,k_in=0,k_out=.007,cold=(.38,.46,.60)) for n in W('mound mound2')}),
 summit=dict(model='summit',px=230,to=170,names=W('beacon beacon.cold sledge sledge.load sledge.open cairn2 herbs herbs1 ironbox ironbox.shut ironbox.open hut hut.vane rack2 bozi windwall peak peak.ribbons struck ghost ghost2 waymark')),
 wood=dict(model='wood',px=200,to=130,names=W('fir fir2 fir3 fir4 fir5 birch birch2 birch3'),kw=dict(SOFT,k_out=.008),
  tone={n:(.72,.80,.92) for n in W('fir fir2 fir3 fir4 fir5 birch birch2 birch3')}),
 rime=dict(model='wood',px=200,to=130,names=W('rime rime2 rime3 rime4 tall tall2 tall3 scree scree2 scree3'),kw=dict(SOFT,k_out=.008),
  tone={n:(.86,.91,.98) for n in W('rime rime2 rime3 rime4 tall tall2 tall3 scree scree2 scree3')}),
 snow=dict(model='wood',px=200,to=130,names=['slope'],wrap=['slope'],kw=dict(SOFT,lohi=(-2.7,.95),brush=.12,hatch=.08,k_in=0,cold=(.19,.27,.41))),
 way=dict(model='wood',px=200,to=150,names=W('way shore floe floe2 floe3'),wrap=W('way shore'),kw=dict(SOFT,lohi=(-2.7,.95),k_out=.008,brush=.3,hatch=.14,cold=(.24,.33,.48)),fade={'shore':.16},
  tone={'way':(.60,.68,.81),'shore':(.62,.71,.84),'floe':(.46,.58,.76),'floe2':(.46,.58,.76),'floe3':(.46,.58,.76)}),
 sky=dict(model='sky',px=110,to=90,names=W('cloud cloud2 cloud3 veil veil2 storm'),mist=1,kw={}),
 stone=dict(model='walls',px=200,to=120,names=W('ashlar vault pier slit sconce tiles'),wrap=['ashlar'],kw=dict(SOFT,lohi=(-2.9,.75),brush=.3,hatch=.12,k_in=.0034,k_out=.006)),
 oak=dict(model='walls',px=200,to=120,names=W('plaster panel beam window brick brick2 brick3 curtain curtain2 rod boards stairs stag rug rug.gold'),wrap=W('plaster panel beam rug rug.gold'),kw=dict(SOFT,lohi=(-2.9,.75),brush=.3,hatch=.12,k_in=.0034,k_out=.006)),
 rock=dict(model='walls',px=200,to=120,names=W('rockface roof slabs track'),wrap=W('rockface roof track'),kw=dict(SOFT,lohi=(-2.9,.75),brush=.3,hatch=.12,k_in=.0034,k_out=.006)),
 curios=dict(model='summit',px=230,to=180,names=W('easel frame grave feast booth booth.curtain rubble choke')),
 finds=dict(model='summit',px=230,to=180,names=W('cot keyrack keyrack.k0 keyrack.k1 keyrack.k2 keyrack.k3 keyrack.k4')))
def models(names):
    """{model: what of it to render}: a whole sheet, or single things."""
    R={}
    for k,s in SHEETS.items():
        all_=list(dict.fromkeys(n.split('.')[0] for n in s['names'])); q=all_ if not names or k in names else [n for n in all_ if n in names]
        if q: R.setdefault(s['model'],(s['px'],[]))[1].extend(q)
    return R
def render(out,names):
    env=dict(os.environ); env.setdefault('OMP_NUM_THREADS',env.get('THREADS','4'))
    for m,(px,q) in models(names).items(): to=os.path.join(out,m); os.makedirs(to,exist_ok=True); subprocess.run([sys.executable,os.path.join(HERE,m+'.py'),to,*([] if m in ('chest','door') else q)],env={**env,'PX':str(px)},check=True)
def window(src,s,n):
    """Left and upper edge of the window a thing was rendered through (written beside it by furniture.py: run)."""
    if 'box' in s: return s['box']
    x0,_,_,z1=json.load(open(f"{src}/{s['model']}/{n.split('.')[0]}.json")); return x0,z1
def pack(src,only):
    from paint import paint,mist,down; from PIL import Image; import numpy as np
    from concurrent.futures import ThreadPoolExecutor
    js=f'{ROOT}/js/data-room-art.js'; had=dict(re.findall(r"^ (\w+):(\{px:.*?\}\})(?=,?\n (?:\w+:\{)|\};)",open(js).read(),re.S|re.M)) if os.path.exists(js) else {}
    for sheet,s in SHEETS.items():
        if only and sheet not in only: continue
        def one(n):
            a=down((mist if 'mist' in s else paint)(f"{src}/{s['model']}/{s.get('pre','')}{n}.exr",float(s['px']),**{**s.get('kw',SOFT),**s.get('own',{}).get(n,{})}),s['to']/s['px']); a[a[...,3]<4]=0
            if n in s.get('wrap',()): k=s['to']; t=np.linspace(0,1,k)[None,:,None]; q=a[:,:-k].astype('f4'); q[:,:k]=a[:,:k]*t+a[:,-k:]*(1-t); a=(q+.5).astype('u1') # a strip: its ends run into one another
            if n in s.get('fade',{}): # it runs into what lies behind it: its upper edge thins out
                x=np.arange(a.shape[1])/s['to']; f=s['fade'][n]*s['to']*(1+.25*np.sin(x*np.pi)+.15*np.sin(x*np.pi*8/3+1)); a[...,3]=(a[...,3]*np.clip(np.arange(a.shape[0])[:,None]/f[None],0,1)**1.5).astype('u1')
            if n in s.get('tone',{}): a[...,:3]=(a[...,:3]*s['tone'][n]).astype('u1')       # it stands farther off, in the dusk
            ys,xs=np.where(a[...,3]>3); x0,x1,y0,y1=xs.min(),xs.max()+1,ys.min(),ys.max()+1; vx,vz=window(src,s,n)
            return n,a[y0:y1,x0:x1],round(-vx*s['to']-x0,1),round(vz*s['to']-y0,1)
        P=list(ThreadPoolExecutor(3).map(one,s['names'])); wide,high,spot=nest({n:(a.shape[1],a.shape[0]) for n,a,_,_ in P})
        at={n:(*spot[n],a.shape[1],a.shape[0],ox,oy,a) for n,a,ox,oy in P}; im=np.zeros((high,wide,4),'u1')
        for x,y,w,h,_,_,a in at.values(): im[y:y+h,x:x+w]=a
        f=f'{ROOT}/assets/r-{sheet}.webp'; Image.fromarray(im).save(f,'WEBP',quality=84,alpha_quality=90,method=6); print(sheet,im.shape[1],'x',im.shape[0],os.path.getsize(f)//1024,'KB',round(im.shape[0]*im.shape[1]*4/1e6,1),'MB')
        q=lambda n:f"'{n}'" if '.' in n else n; L=[f"{q(n)}:[{','.join(f'{v:g}' for v in at[n][:6])}]" for n in s['names']]; rows=['']
        for e in L: rows[-1:]=[rows[-1]+e+','] if len(rows[-1]+e)<128 else [rows[-1],e+',']
        had[sheet]=f"{{px:{s['to']},at:{{\n"+'\n'.join('  '+r for r in rows).rstrip(',')+'}}'
    out=[f' {k}:{had[k]}' for k in SHEETS if k in had]
    open(js,'w',newline='\n').write("""/* The Hollow Estate · js/data-room-art.js
   Where each painted thing lies on its sheet (assets/r-<sheet>.webp). Written by dev/blender/build.py: never by hand.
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
if __name__=='__main__':
    if len(sys.argv)<3 or sys.argv[1] not in ('render','pack'): sys.exit(__doc__)
    (render if sys.argv[1]=='render' else pack)(sys.argv[2],sys.argv[3:])
