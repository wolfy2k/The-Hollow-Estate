/* The Hollow Estate · js/scene-press-gl.js
   The GPU half of the figure press (js/scene-press.js): one small WebGL2 canvas that is never on the page. The figures of a
   frame are made together in two passes: their parts (textured meshes, already posed) go into a work texture, then one shader
   finishes them: colour, ink contour, soft halo, the lantern's and the moon's light, and a shadow shape under each. Both sheets keep
   what is on them, so only the figures that changed are pressed again. Everything the 2D bake (figureSprite,
   scene-sprites.js) paints in ~30 full-size passes is one here.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** The press's GL state; gl is null before the first use, while the context is lost, and for good without WebGL2. making: the steps
 *  of getting it ready (pglMake); W, H: size of the work texture; grown: how often the canvas had to grow (pglSheet). */
const PGL={gl:/** @type {any} */(null),cv:/** @type {HTMLCanvasElement|null} */(null),off:false,gen:0,W:0,H:0,grown:0,
 making:/** @type {any} */(null),
 parts:/** @type {any} */(null),
 fin:/** @type {any} */(null),cast:/** @type {any} */(null),work:null,fbo:null,vbo:null,ibo:null};
const PGL_CAST=84; // height of the shadow shape (72 px of figure, 6 px of blur round it: castShape)
const PGL_VS=`#version 300 es
in vec2 p; in vec2 uv; uniform vec4 view; out vec2 v;
void main(){ v=uv; gl_Position=vec4(p*view.xy+view.zw,0.,1.); }`;
const PGL_FS_PARTS=`#version 300 es
precision mediump float; in vec2 v; uniform sampler2D tex; out vec4 o; void main(){ o=texture(tex,v); }`;
/* v = sheet pixels, y down. box: the figure's corner and size in the sheet; u: line widths per 480 px of height; one: 1 / work size. */
const PGL_FS_FIN=`#version 300 es
precision highp float; in vec2 v; out vec4 o;
uniform sampler2D tex; uniform vec2 one; uniform vec4 box; uniform float u; uniform float u0;
uniform vec4 glow; uniform vec4 warm; uniform vec4 cool; uniform vec2 dir; uniform mat3 hue;
uniform vec4 mode; // dim, down, flash, a superior
uniform vec4 spot; uniform vec3 spotAt; // the light of an effect: colour, strength; from where (figure heights from the feet), how far
float al(vec2 p){ return textureLod(tex,p*one,0.).a; }
float sil(vec2 p){ float a=al(p); a*=a; return a*a; }
float soft(vec2 p,float r,float lod){ float s=textureLod(tex,p*one,lod).a*2.;
 for(int i=0;i<8;i++){ float a=float(i)*2.4; s+=textureLod(tex,(p+vec2(cos(a),sin(a))*r*sqrt((float(i)+.7)/8.))*one,lod).a; }
 return s/10.; }
vec3 sat(vec3 c,float k){ return clamp(mix(vec3(dot(c,vec3(.213,.715,.072))),c,k),0.,1.); }
float field(vec2 q,vec2 c,float r){ return max(0.,1.-distance(q,c)/r); }
vec3 screen(vec3 b,vec3 s,float a){ return mix(b,b+s-b*s,a); }
vec3 light(vec3 c,vec2 q){ // bakeLight: a cool form shadow, a warm wash and rim on the lantern's side, a moonlit rim on the other
 float W=box.z,H=box.w,sx=dir.x,mx=W*.5-sx*W*.55; vec2 at=vec2(W*.5+sx*W*.5,sx!=0.?H*.56:H*1.02); float R=H*(sx!=0.?.62:.9);
 vec2 far=vec2(sx!=0.?-sx:.3,1.); float w=warm.a*field(q,at,R);
 c=mix(c,c*vec3(20.,26.,48.)/255.,.496*field(q,vec2(mx,H*.72),H*.62));
 c=mix(c,min(vec3(1.),c/max(vec3(.004),1.-warm.rgb)),.42*w);
 float big=textureLod(tex,(v+dir*30.*u)*one,4.).a,thin=al(v+dir*2.6*u);
 c=screen(c,warm.rgb,.5*w*(1.-big)); c=screen(c,warm.rgb,.9*warm.a*field(q,at,R*.95)*(1.-thin));
 float big2=textureLod(tex,(v+far*vec2(1.,-.5)*26.*u)*one,4.).a,thin2=al(v+far*vec2(1.,-.45)*2.*u);
 c=screen(c,cool.rgb,.42*cool.a*field(q,vec2(mx,H*.12),H*.75)*(1.-big2));
 return screen(c,cool.rgb,.6*cool.a*field(q,vec2(mx,H*.1),H*.7)*(1.-thin2)); }
vec3 lit(vec3 c,vec2 q){ // it brings the colours out on its side and draws a bright edge there
 vec2 at=vec2(box.z*.5+spotAt.x*box.w,box.w*(1.+spotAt.y)),d=at-q; float k=spot.a*field(q,at,box.w*spotAt.z);
 d/=max(length(d),box.w*.12); c=mix(c,min(vec3(1.),c/max(vec3(.004),1.-spot.rgb*.62)),.8*k);
 c=screen(c,spot.rgb,.13*k); return screen(c,spot.rgb,min(1.,1.3*k)*(1.-al(v+d*4.5*u))); }
void main(){ vec2 q=v-box.xy; vec4 f=textureLod(tex,v*one,0.); vec3 ink=vec3(2.,4.,10.)/255.; vec4 r=vec4(0.);
 if(f.a<.996){ // round the body: the halo (a grown silhouette and its blurred shadow), the contour, the glow of whoever acts
  if(q.y<box.w+6.){ vec2 g=box.xy+(q-vec2(-.035*box.z,-.02*box.w+4.*u0))/vec2(1.07,1.04);
   r.a=.378*soft(g-vec2(0.,10.*u0),28.*u0,4.); float s=.42*sil(g); r=vec4(ink*s,s)+r*(1.-s); }
  if(textureLod(tex,v*one,3.).a>0.){ float k=1.; // nothing near: no contour, and most of the sheet is that
   for(int i=0;i<8;i++){ float a=float(i)*.7854; k*=1.-.6*sil(v+vec2(cos(a),sin(a))*2.8*u0); }
   k=1.-k; r=vec4(ink*k,k)+r*(1.-k); }
  if(glow.a>0.){ float g=glow.a*soft(v,38.*u0,4.); r=vec4(glow.rgb*g,g)+r*(1.-g); } }
 if(f.a>.002){ vec3 c=f.rgb/f.a;
  c=clamp((sat(min(c*1.08,1.),1.1)-.5)*1.05+.5,0.,1.); c=clamp(hue*c,0.,1.);
  if(mode.w>0.)c=sat(c*.74,.8); if(mode.x>0.)c=sat(c*.42,.35); else if(dir!=vec2(0.))c=light(c,q);
  if(spot.a>0.)c=lit(c,q);
  r=vec4(c*f.a,f.a)+r*(1.-f.a); }
 if(mode.y+mode.z>0.&&r.a>0.){ vec3 c=r.rgb/r.a; // Death's Door: drained of colour; a landed blow: a white flash
  c=mode.z>0.?sat(min(c*(1.+mode.z*1.6),1.),1.-mode.z*.5)*mix(vec3(1.),min(spot.rgb*1.15,1.),min(1.,spot.a*1.3)*.6)
   :sat(c,.3)*.78; r.rgb=c*r.a; }
 o=r; }`;
const PGL_FS_CAST=`#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform sampler2D tex; uniform vec2 one; uniform vec4 box; // v = shadow pixels, 72 a figure
void main(){ vec2 q=v-6.; float k=box.w/72.,s=0.; vec2 p=box.xy+q*k;
 for(int i=0;i<12;i++){ float a=float(i)*.524,r=(i%2==1?1.2:2.6)*k; s+=textureLod(tex,(p+vec2(cos(a),sin(a))*r)*one,2.).a; }
 float y=clamp(q.y/72.,0.,1.),f=y<.6?mix(.12,.55,y/.6):mix(.55,1.,(y-.6)/.4); o=vec4(0.,0.,0.,(1.-pow(.8,s))*f); }`;
function pglCompile(gl,fs){ const P=gl.createProgram();
 for(const [t,src] of [[gl.VERTEX_SHADER,PGL_VS],[gl.FRAGMENT_SHADER,fs]]){
  const s=gl.createShader(t); gl.shaderSource(s,src); gl.compileShader(s); gl.attachShader(P,s); }
 gl.bindAttribLocation(P,0,'p'); gl.bindAttribLocation(P,1,'uv'); gl.linkProgram(P); return P; }
/** A program with its uniforms by name. Asking waits until the driver has it compiled. */
function pglProg(gl,P){
 if(!gl.getProgramParameter(P,gl.LINK_STATUS)&&!gl.isContextLost())throw new Error('press shader: '+gl.getProgramInfoLog(P));
 const u=/** @type {Record<string,any>} */({});
 for(let i=gl.getProgramParameter(P,gl.ACTIVE_UNIFORMS)-1;i>=0;i--){ const n=gl.getActiveUniform(P,i).name;
  u[n]=gl.getUniformLocation(P,n); }
 return {P,u}; }
/** The GL context, made on first use (null: no WebGL2 here, or it is lost just now). */
function pglOn(){ if(PGL.gl||PGL.off)return PGL.gl; const it=PGL.making||(PGL.making=pglMake());
 while(!it.next(true).done); PGL.making=null; return PGL.gl; }
/** Make it, step by step. Yields false where there is only to wait for the driver; next(true): no time for that. The canvas gets its
 *  size before its context: a new size later makes the browser wait for everything it has still to draw (0.2 s on a phone that
 *  was just painting its first scene). */
function* pglMake(){ let cv=PGL.cv; if(!cv){ cv=PGL.cv=document.createElement('canvas'); [cv.width,cv.height]=pressRoom(); }
 const gl=/** @type {any} */(cv.getContext('webgl2',{alpha:true,antialias:false,depth:false,stencil:false,
  premultipliedAlpha:true,preserveDrawingBuffer:true}));
 if(!gl||gl.isContextLost()){ PGL.off=true; return null; }
 yield true; const P=[PGL_FS_PARTS,PGL_FS_FIN,PGL_FS_CAST].map(fs=>pglCompile(gl,fs)); gl.flush();
 const X=gl.getExtension('KHR_parallel_shader_compile'); // the driver compiles beside the game, and tells when it is done
 for(let i=0;X&&i<900&&!P.every(p=>gl.getProgramParameter(p,X.COMPLETION_STATUS_KHR));i++)if(yield false)break;
 try{ [PGL.parts,PGL.fin,PGL.cast]=P.map(p=>pglProg(gl,p)); }
 catch(e){ console.warn('Hollow Estate:',e); PGL.off=true; return null; }
 if(!PGL.gen++){ cv.addEventListener('webglcontextlost',e=>{ e.preventDefault(); PGL.gl=PGL.making=null; PGL.off=true; PGL.W=PGL.H=0;
   pressLost(); });
  cv.addEventListener('webglcontextrestored',()=>{ PGL.off=false; pressLost(); }); }
 PGL.vbo=gl.createBuffer(); PGL.ibo=gl.createBuffer(); PGL.fbo=gl.createFramebuffer(); PGL.work=gl.createTexture(); PGL.W=PGL.H=0;
 gl.bindBuffer(gl.ARRAY_BUFFER,PGL.vbo); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,PGL.ibo);
 gl.enableVertexAttribArray(0); gl.enableVertexAttribArray(1);
 gl.vertexAttribPointer(0,2,gl.FLOAT,false,16,0); gl.vertexAttribPointer(1,2,gl.FLOAT,false,16,8);
 gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.DITHER);
 return (PGL.gl=gl); }
function pglTexParams(gl,mips){ const T=gl.TEXTURE_2D,set=(k,v)=>gl.texParameteri(T,k,v);
 set(gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE); set(gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
 set(gl.TEXTURE_MAG_FILTER,gl.LINEAR); set(gl.TEXTURE_MIN_FILTER,mips?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR); }
/** Upload a canvas as a texture (throws when it holds a picture of another origin: every picture on file://). */
function pglTexture(src){ const gl=pglOn(); if(!gl)return null; const t=gl.createTexture();
 gl.bindTexture(gl.TEXTURE_2D,t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
 try{ gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src); }catch(e){ gl.deleteTexture(t); throw e; }
 pglTexParams(gl,false); return t; }
function pglDrop(t){ if(t&&PGL.gl)PGL.gl.deleteTexture(t); }
/** Do everything once, unseen: a driver finishes its programs only when they first draw. Returns when(): is it all done? */
function pglRehearse(){ const gl=PGL.gl,c=document.createElement('canvas'); c.width=c.height=2; const tex=pglTexture(c),no=[0,0,0,0];
 pglSheet(64,64+PGL_CAST);
 pglPress(new Float32Array([8,8,0,0,40,8,1,0,8,40,0,1]),new Uint16Array([0,1,2]),[{x:0,y:0,w:64,h:64,rw:64,rh:64+PGL_CAST,i0:0,n:3,tex,
  pad:8,fw:48,fh:48,u:.1,cx:0,cy:64,cw:64,
  o:{glow:no,warm:no,cool:no,dir:[1,0],hue:pressHue(0),spot:no,spotAt:[0,0,1],dim:0,down:0,flash:0,sup:0}}]);
 pglDrop(tex); const f=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0); gl.flush();
 return ()=>gl.isContextLost()||gl.getSyncParameter(f,gl.SYNC_STATUS)===gl.SIGNALED; }
/** An empty sheet of at least w x h px. The work texture is made to measure, for all of it is worked through at every pressing; the
 *  canvas only ever grows (see pglMake). */
function pglSheet(w,h){ const gl=PGL.gl,cv=/** @type {HTMLCanvasElement} */(PGL.cv); w=Math.ceil(w/64)*64; h=Math.ceil(h/64)*64;
 if(w>cv.width||h>cv.height){ PGL.grown++; if(w>cv.width)cv.width=w; if(h>cv.height)cv.height=h; }
 if(w>PGL.W||h>PGL.H||w*h<PGL.W*PGL.H*.7){ PGL.W=w; PGL.H=h; gl.bindTexture(gl.TEXTURE_2D,PGL.work);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null); pglTexParams(gl,true);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAX_LEVEL,4); // the shaders read no smaller copy, and each is a pass of its own
  gl.bindFramebuffer(gl.FRAMEBUFFER,PGL.fbo);
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,PGL.work,0); }
 for(const t of [PGL.fbo,null]){ gl.bindFramebuffer(gl.FRAMEBUFFER,t); gl.clearColor(0,0,0,0); gl.clear(gl.COLOR_BUFFER_BIT); } }
/** Empty the places of these cells; flip: on the canvas, whose rows count from below. */
function pglWipe(gl,cells,flip){ const H=PGL.cv?PGL.cv.height:0; gl.enable(gl.SCISSOR_TEST); gl.clearColor(0,0,0,0);
 for(const c of cells){ gl.scissor(c.x,flip?H-c.y-c.rh:c.y,c.rw,c.rh); gl.clear(gl.COLOR_BUFFER_BIT); } gl.disable(gl.SCISSOR_TEST); }
/** Finish one cell: a quad of w x h px at (x,y) of the sheet, its shader seeing sheet px (the shadow shape: its own px). */
function pglQuad(gl,P,c,x,y,w,h,own){ const cv=/** @type {HTMLCanvasElement} */(PGL.cv),ox=own?0:x,oy=own?0:y;
 gl.useProgram(P.P); gl.viewport(x,cv.height-y-h,w,h); gl.uniform4f(P.u.view,2/w,-2/h,-1,1);
 gl.uniform2f(P.u.one,1/PGL.W,1/PGL.H); gl.uniform4f(P.u.box,c.x+c.pad,c.y+c.pad,c.fw,c.fh);
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([0,0,ox,oy,w,0,ox+w,oy,0,h,ox,oy+h,w,h,ox+w,oy+h]),gl.DYNAMIC_DRAW); }
/** Draw posed figures and finish them, in two passes for all of them together (a phone's GPU pays for every change of target).
 *  V: x,y,u,v per corner in sheet px, I: triangles; cells: {x,y,w,h: place in the sheet, rw,rh: all the room it has there, i0,n:
 *  its triangles, tex, pad, fw, fh: the figure in it, u: line width, o: its look, cx,cy,cw: place and width of its shadow shape}.
 *  The rest of the sheet stays as it was. It is then in PGL.cv. */
function pglPress(V,I,cells){ const gl=PGL.gl;
 gl.bindFramebuffer(gl.FRAMEBUFFER,PGL.fbo); pglWipe(gl,cells,false); gl.viewport(0,0,PGL.W,PGL.H);
 gl.enable(gl.BLEND); gl.useProgram(PGL.parts.P); gl.uniform4f(PGL.parts.u.view,2/PGL.W,2/PGL.H,-1,-1);
 gl.bufferData(gl.ARRAY_BUFFER,V,gl.DYNAMIC_DRAW); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,I,gl.DYNAMIC_DRAW);
 for(const c of cells){ gl.bindTexture(gl.TEXTURE_2D,c.tex); gl.drawElements(gl.TRIANGLES,c.n,gl.UNSIGNED_SHORT,c.i0*2); }
 gl.bindFramebuffer(gl.FRAMEBUFFER,null); pglWipe(gl,cells,true); gl.disable(gl.BLEND);
 gl.bindTexture(gl.TEXTURE_2D,PGL.work); gl.generateMipmap(gl.TEXTURE_2D); const u=PGL.fin.u;
 for(const c of cells){ const o=c.o; pglQuad(gl,PGL.fin,c,c.x,c.y,c.w,c.h,false);
  gl.uniform1f(u.u,c.fh/480); gl.uniform1f(u.u0,c.u); gl.uniform4fv(u.glow,o.glow); gl.uniform4fv(u.warm,o.warm);
  gl.uniform4fv(u.cool,o.cool); gl.uniform2fv(u.dir,o.dir); gl.uniformMatrix3fv(u.hue,false,o.hue);
  gl.uniform4f(u.mode,o.dim,o.down,o.flash,o.sup); gl.uniform4fv(u.spot,o.spot); gl.uniform3fv(u.spotAt,o.spotAt);
  gl.drawArrays(gl.TRIANGLE_STRIP,0,4); }
 for(const c of cells){ pglQuad(gl,PGL.cast,c,c.cx,c.cy,c.cw,PGL_CAST,true); gl.drawArrays(gl.TRIANGLE_STRIP,0,4); } }
