import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as nd
im=Image.open('/root/.claude/uploads/c6b204c8-3f2a-5ae2-8607-fc7a639feb12/0c505d32-image.jpg').convert('RGB'); print(im.size)
a=np.asarray(im).astype(float); W,H=im.size
names=['gambler','charcoal','wounded','messenger','smuggler','scribe','hurdy','ferry']
white=a.min(2)>232; lab,n=nd.label(white); edge=set(np.unique(np.r_[lab[0],lab[-1],lab[:,0],lab[:,-1]]))-{0}
bg=np.isin(lab,list(edge))
pure=a.min(2)>247; pl,pn=nd.label(pure); ps=nd.sum(pure,pl,range(1,pn+1)); hole=np.isin(pl,[i+1 for i in range(pn) if ps[i]>45]); bg|=nd.binary_dilation(hole,iterations=2)&(a.min(2)>215); fg=~bg
l2,n2=nd.label(nd.binary_dilation(fg,iterations=3)); sz=nd.sum(fg,l2,range(1,n2+1)); boxes=nd.find_objects(l2)
big=[i for i in np.argsort(-sz)[:8]]; items=sorted([(boxes[i][0].start>H*.45,boxes[i][1].start,i) for i in big])
for (r,x,i),nm in zip(items,names):
    s=boxes[i]; m=(l2[s]==i+1)&fg[s]; core=nd.binary_erosion(m,iterations=2); idx=nd.distance_transform_edt(~core,return_distances=False,return_indices=True); col=a[s][idx[0],idx[1]]; col=np.where((m&~core)[...,None],np.minimum(col,a[s]),col); m1=nd.binary_erosion(m,iterations=1); al=np.clip((nd.gaussian_filter(m1.astype(float),.7)-.25)/.5,0,1)
    p=Image.fromarray(np.dstack([col,al*255]).astype('uint8'),'RGBA'); p=p.crop(p.getbbox()); p.save(f'p2/{nm}.png'); print(nm,p.size)
def lum(p):
    q=np.asarray(p.convert('RGBA')).astype(float); m=q[...,3]>200; c=q[m][:,:3]; L=c@[.3,.59,.11]; s=(c.max(1)-c.min(1)); return [round(float(x)) for x in (L.mean(),np.percentile(L,10),np.percentile(L,50),np.percentile(L,90),s.mean())]+[round(float((L<45).mean()),2)]
print('mean p10 p50 p90 chroma dark<45')
for h in ['hunter','pilgrim','hussite','alchemist','knight','witch','nun','reaver']: print(h,lum(Image.open(f'/home/user/The-Hollow-Estate/assets/h-{h}.webp')))
for nm in names: print(nm,lum(Image.open(f'p2/{nm}.png')))
for nm in names:
    p=Image.open(f'p2/{nm}.png'); q=np.asarray(p).astype(float); c=q[...,:3]/255; L=(c@[.3,.59,.11])[...,None]; xs=np.linspace(0,1,q.shape[1])[None,:,None]
    t2=np.clip((L-.075)/.74,0,1)**1.32; c2=c*(t2/np.maximum(L,.02))
    dark=1-np.asarray(Image.fromarray((L[...,0]*255).astype('uint8')).filter(ImageFilter.MinFilter(3))).astype(float)[...,None]/255
    c2=c2*(1-.5*np.clip((dark-.72)/.22,0,1))*(.84+.16*np.clip(1.25-xs*1.1,0,1))
    g=c2.mean(2,keepdims=True); c2=(g+(c2-g)*1.12)*np.array([.98,.99,1.03])
    Image.fromarray(np.dstack([np.clip(c2,0,1)*255,q[...,3]]).astype('uint8'),'RGBA').save(f'p2/{nm}-g.png')
for nm in names: print(nm+'-g',lum(Image.open(f'p2/{nm}-g.png')))
