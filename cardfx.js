/* 封王決鬥 | PixiJS 8, WebGL2. No game globals or network dependencies. */
((P)=>{
'use strict';
const TAU=Math.PI*2, clamp=x=>Math.min(1,Math.max(0,x)), seg=(t,a,b)=>clamp((t-a)/(b-a)),
 out=x=>1-(1-x)**3, mix=(a,b,t)=>a+(b-a)*t, pulse=(t,a,b,c,d)=>seg(t,a,b)*(1-seg(t,c,d));
function seed(n){return ()=>{n=(1664525*n+1013904223)>>>0;return n/4294967296}}
const random=seed(7081),rand=Float32Array.from({length:8192},random), R=i=>rand[(i*17+53)&8191];
const textures={white:P.Texture.WHITE},scripts={},shaders={};
function art(name,w,h,fn){
 const c=document.createElement('canvas');c.width=w;c.height=h;
 const g=c.getContext('2d');g.translate(w/2,h/2);fn(g,w,h);
 const t=P.Texture.from(c);
 if(name!=='noise'&&name!=='warp')t.source.autoGenerateMipmaps=true;
 return textures[name]=t;
}
function path(g,points,fill,stroke,lw=1){
 g.beginPath();for(let i=0;i<points.length;i+=2)g.lineTo(points[i],points[i+1]);
 if(fill){g.closePath();g.fillStyle=fill;g.fill()}
 if(stroke){g.lineWidth=lw;g.strokeStyle=stroke;g.stroke()}
}
function circle(g,r,col,lw=1,a=0,b=TAU){
 g.lineWidth=lw;g.strokeStyle=col;g.beginPath();g.arc(0,0,r,a,b);g.stroke()
}
function radial(name,stops){art(name,128,128,g=>{
 let grad=g.createRadialGradient(0,0,0,0,0,64);
 for(let [r,a] of stops)grad.addColorStop(r,'rgba(255,255,255,'+a+')');
 g.fillStyle=grad;g.fillRect(-64,-64,128,128)
})}
radial('glow',[[0,1],[.15,.74],[.37,.34],[.63,.115],[1,0]]);
radial('dot',[[0,1],[.23,1],[.45,.54],[1,0]]);
radial('ring',[[0,0],[.70,0],[.79,.2],[.82,1],[.84,.42],[.89,.08],[1,0]]);
art('flare',256,256,g=>{
 for(let i=0;i<8;i++){g.rotate(Math.PI/4);let l=i%2?124:47;
 const a=g.createLinearGradient(0,0,l,0);a.addColorStop(0,'white');a.addColorStop(1,'#fff0');
 path(g,[0,-6,15,-2,l,0,15,2,0,6],a)}
});
art('line',128,12,g=>{let l=g.createLinearGradient(-64,0,64,0);l.addColorStop(0,'#fff0');l.addColorStop(.76,'#fffe');l.addColorStop(1,'white');path(g,[-64,0,55,-5,64,0,55,5],l)});
art('chip',64,80,g=>{path(g,[-30,-13,9,-38,26,7,-6,38],'#a1b6c0','#f6ffff',3);path(g,[-30,-13,9,-38,0,7],'#fff');path(g,[0,7,26,7,-6,38],'#39405a');path(g,[0,7,9,-38,26,7],'#e2fafa')});
art('plain',128,188,g=>{g.fillStyle='#191730';g.fillRect(-63,-93,126,186);g.lineWidth=3;g.strokeStyle='#e0bc7e';g.strokeRect(-60,-90,120,180);circle(g,40,'#dbbd95',3);path(g,[0,-65,25,0,0,65,-25,0],'#97734d','#ffe5a3',2)});
art('noise',256,256,(g,S)=>{
 let im=g.createImageData(S,S);
 for(let i=0;i<S*S*4;i+=4){im.data[i]=random()*255;im.data[i+1]=random()*255;im.data[i+2]=random()*255;im.data[i+3]=255}
 g.putImageData(im,0,0)
}).source.style.addressMode='repeat';
art('warp',128,128,(g,S)=>{
 let im=g.createImageData(S,S);
 for(let y=0;y<S;y++)for(let x=0;x<S;x++){
  const dx=x/64-1,dy=y/64-1,r=Math.hypot(dx,dy),f=r<1?Math.sin(Math.PI*r)*115/(.01+r):0,i=4*(y*S+x);
  im.data[i]=128+(dx+.2*dy)*f;im.data[i+1]=128+(dy-.2*dx)*f;im.data[i+3]=255
 }g.putImageData(im,0,0)
});
/* Pre-light a tile of fractal cloud density so soft vapour needs one sample per sprite. */
art('cloud',256,256,(g,S)=>{
 const im=g.createImageData(S,S),a=new Float32Array(S*S);
 for(let k=4;k<=128;k*=2){
  const grid=Float32Array.from({length:(k+1)**2},random);
  for(let y=0;y<S;y++)for(let x=0;x<S;x++){
   let u=x*k/S,v=y*k/S,j=(u|0)+(v|0)*(k+1);u%=1;v%=1;u*=u*(3-2*u);v*=v*(3-2*v);
   a[y*S+x]+=(mix(mix(grid[j],grid[j+1],u),mix(grid[j+k+1],grid[j+k+2],u),v)-.5)*Math.pow(4/k,.61)
  }
 }
 for(let i=0;i<a.length;i++){
  const d=Math.hypot((i%S)/128-1,(i>>8)/128-1);
  const b=154+85*a[i]+180*(a[i]-a[i-3*S]);
  im.data[4*i]=im.data[4*i+1]=im.data[4*i+2]=b;im.data[4*i+3]=255*clamp((1-d)*1.9)*clamp((.68-d+.58*a[i])*2.2)
 }g.putImageData(im,0,0)
});
const vertex=`in vec2 aPosition;out vec2 uv;
uniform mat3 uProjectionMatrix,uWorldTransformMatrix,uTransformMatrix;
void main(){uv=aPosition;gl_Position=vec4((uProjectionMatrix*uWorldTransformMatrix*uTransformMatrix*vec3(aPosition,1.)).xy,0.,1.);}`;
const header=`in vec2 uv;
uniform vec4 dataFX;
uniform sampler2D uNoise;
#define T dataFX.x
#define A dataFX.y
#define K dataFX.z
#define J dataFX.w
#define PI 3.14159265
#define TAU 6.28318531
float sat(float a){return clamp(a,0.,1.);}
float n(vec2 p){return texture(uNoise,p/256.).x;}
float fb(vec2 p){return .51*n(p)+.27*n(p*2.07+37.)+.15*n(p*4.19+11.)+.07*n(p*9.1);}
float pin(float a,float w){a/=w;return 1./(1.+a*a);}
float soft(float a,float b,float v){return 1.-smoothstep(a,b,abs(v));}
vec3 fire(vec3 c,float e){return c*e+vec3(.94,.95,1.)*pow(max(0.,e-1.),2.)*.52;}
void emit(vec3 col,float alpha){gl_FragColor=vec4(max(col,vec3(0.)),sat(alpha))*A;}
void main(){
 vec2 p=uv;float r=length(p),a=atan(p.y,p.x);float x=p.x,y=p.y;`;
/* Broken specular highlights below the contact point, elongated along the board. */
const geometry=new P.Geometry({attributes:{aPosition:[-1,-1,1,-1,1,1,-1,1]}, indexBuffer:[0,1,2,0,2,3]});
function shader(name,source){shaders[name]=header+source+'}'}
shader('reflex',`
 float depth=y*.5+.5;
 vec2 q=vec2(x*14.,y*43.+T*1.7);
 float h=fb(q),g=n(q*2.1);
 float v=pin(x+.14*(h-.5),.09+.21*depth);
 float d=soft(.0,1.,y)*soft(.36,.98,x);
 float bands=pow(sat((h-.24)*2.12),3.)*(.39+.61*g);
 float ripple=pin(length(p)-.48-.18*(h-.5),.015)*.3;
 vec3 warm=mix(vec3(1.,.28,.042),vec3(1.,.77,.32),J);
 vec3 cold=mix(vec3(.04,.75,1.),vec3(.53,.12,1.),J);
 vec3 tint=mix(warm,cold,K);
 emit((tint+.17*bands)*(bands*(.13+v*.91)+ripple)*d,0.);`);
function mesh(name){
 const sh=P.Shader.from({gl:{vertex,fragment:shaders[name]},resources:{uNoise:textures.noise.source,settings:{dataFX:{type:'vec4<f32>',value:new Float32Array(4)}}}});
 const m=new P.Mesh({geometry,shader:sh});m.u=sh.resources.settings.uniforms.dataFX;return m;
}
const pools=new WeakMap(),running=new Set();
function poolOf(app){
 let p=pools.get(app);if(!p){p={sp:[],meshes:{},kits:[],count:0};pools.set(app,p)}return p
}
function kit(app){
 const pool=poolOf(app);
 if(pool.kits.length)return pool.kits.pop();
 const root=new P.Container(),body=new P.Container(),shade=new P.Sprite(P.Texture.WHITE),map=new P.Sprite(textures.warp);
 map.anchor.set(.5);map.renderable=false;shade.tint=0x060719;
 const warp=new P.DisplacementFilter({sprite:map,scale:0}),bloom=new P.Sprite();
 bloom.blendMode='add';bloom.alpha=.34;
 const blur=new P.BlurFilter({strength:6,quality:1,kernelSize:5,resolution:.25});bloom.filters=[blur];
 root.addChild(shade,body,bloom,map);return {root,body,shade,map,warp,bloom,mt:new P.Matrix().scale(.25,.25)}
}
function register(id,defs){scripts[id]=defs}
function play(id,trigger,ctx={}){
 const spec=scripts[id]?.[trigger],loop=trigger==='aura';
 if(ctx.reduced||ctx.signal?.aborted||!spec){
  let h={stop(){},seek(){},duration:0};return Object.assign(Promise.resolve(loop?h:undefined),h)
 }
 const {app,layer,signal,self,targets=[],lite=false}=ctx,world=ctx.world||layer;
 const pool=poolOf(app),k=kit(app),{root,body,bloom,shade,map,warp}=k,W=app.screen.width,H=app.screen.height;
 layer.addChild(root);shade.width=W;shade.height=H;
 const bright=!lite&&!loop&&ctx.bloom!==false,distort=!lite&&!loop&&ctx.dist!==false;
 if(bright){
  const w=Math.ceil(W/4),h=Math.ceil(H/4);
  if(k.rt?.width!==w||k.rt.height!==h){k.rt?.destroy(true);k.rt=P.RenderTexture.create({width:w,height:h})}
  bloom.texture=k.rt;bloom.scale.set(4)
 }bloom.visible=bright;
 let time=0,ended=false,finish,at=0,filtered=false,held=!!ctx.damageEnd&&!!spec.gate;
 const sp=[],meshes={},used={},speed=ctx.fast?2.5:(ctx.speed||1),duration=spec.ms/speed;
 let result=new Promise(r=>finish=r);
 function place(s,x,y,w,h,alpha,rot,blend){
  if(body.children[at]!==s)body.addChildAt(s,at);
  at++;s.visible=true;s.position.set(x,y);s.rotation=rot;s.blendMode=blend;
  if(s.u)s.scale.set(w*.5,h*.5);
  else{s.scale.set(w/s.texture.width,h/s.texture.height);s.alpha=clamp(alpha)}
  return s
 }
 let cursor=0;
 function draw(name,x,y,w,h,alpha=1,tint=0xffffff,rot=0,blend='add'){
  if(alpha<=.002||!w||!h)return;
  let s=sp[cursor++];
  if(!s){
   s=pool.sp.pop();if(!s){s=new P.Sprite();s.anchor.set(.5);pool.count++}
   sp.push(s)
  }
  s.texture=typeof name==='string'?(textures[name]||textures.plain):name||textures.plain;s.tint=tint;
  return place(s,x,y,w,h,alpha,rot,blend)
 }
 function fx(name,x,y,w,h,alpha=1,v=0,j=0,rot=0,blend='add',clock=f.t){
  if(alpha<=.002||w<.1||h<.1)return;
  const i=used[name]||0;used[name]=i+1;
  let list=meshes[name]??=[],m=list[i];
  if(!m){const bin=pool.meshes[name]??=[];m=bin.pop();if(!m){m=mesh(name);pool.count++}list.push(m)}
  const u=m.u;u[0]=clock;u[1]=clamp(alpha);u[2]=v;u[3]=j;
  return place(m,x,y,w,h,1,rot,blend)
 }
 function glow(x,y,w,h,col,alpha=1,rot=0){draw('glow',x,y,w,h,alpha,col,rot)}
 function flare(x,y,w,col,alpha=1,rot=0){
  glow(x,y,w*1.6,w*.19,col,alpha*.65,rot);glow(x,y,w*.45,w*.45,col,alpha,rot);
  draw('flare',x,y,w,w*.66,alpha,0xfffaff,rot)
 }
 function ring(x,y,w,h,col,alpha=1,rot=0){draw('ring',x,y,w,h,alpha,col,rot)}
 function line(name,x,y,ex,ey,w,alpha,tint=0xffffff,blend='add'){
  draw(name,(x+ex)*.5,(y+ey)*.5,Math.hypot(ex-x,ey-y),w,alpha,tint,Math.atan2(ey-y,ex-x),blend)
 }
 function beam(name,x,y,ex,ey,w,alpha,v,j,blend){
  fx(name,(x+ex)*.5,(y+ey)*.5,w,Math.hypot(ex-x,ey-y),alpha,v,j,-Math.atan2(ex-x,ey-y),blend)
 }
 function particle(...args){if(f.count>=f.limit)return;if(draw(...args))f.count++}
 function burst(x,y,u,n,col,range,kind='line',lift=0,grav=0,squash=1,size=1,key=0){
  if(u<=0||u>=1)return;
  const count=lite?Math.floor(n/2):n;
  for(let i=0;i<count;i++){
   const j=i*9+key+7,a=TAU*R(j),p=u*(1+.67*R(j+1));if(p>=1)continue;
   const radius=range*(.12+.88*R(j+2))*(1-(1-p)**2),dx=Math.cos(a)*radius,dy=Math.sin(a)*radius*squash;
   const l=size*(.44+R(j+3)),b=(1-p**2)*clamp(p*21),c=Array.isArray(col)?col[i%col.length]:col;
   let w,h,rot=a,blend='add';
   if(kind==='line'){w=l*(4+(1-p)**3*36);h=l*2.1;rot=Math.atan2(dy-lift*p,dx)}
   else if(kind==='chip'||kind==='bolt'||kind==='glass'){w=l*10*Math.cos(p*5+a);h=l*14;rot+=p*8;blend='normal'}
   else if(kind==='cloud'){w=h=l*(38+110*p);rot+=p;blend='normal'}
   else{w=h=l*(kind==='flare'?15:5)}
   particle(kind,x+dx,y+dy-lift*p+grav*p*p,w,h,b*(kind==='cloud'?.66:1),c,rot,blend)
  }
 }
 function floor(x,y,col,a=1,w=360){
  glow(x,y,w,w*.36,col,.58*a);glow(x,y,w*.79,w*.085,col,.51*a);
  const cold=(col&255)>100;
  fx('reflex',x,y+w*.056,w*.96,w*.345,a*.84,cold?1:0,cold?((col>>16)>90?1:0):((col>>8&255)>145?1:0))
 }
 function actor(q,x=q.x,y=q.y,s=1,a=1,rot=0,tint=0xffffff,artOnly=false,blend='normal'){
  if(!q||a<=.001)return;
  const w=q.w||56,h=q.h||78;
  if(!artOnly)draw(q.face||'plain',x,y,w*s,h*s,a,tint,rot+(q.defense?Math.PI/2:0),blend);
  if(q.art){
   const ah=h*1.41*s;
   draw(q.art,x+Math.sin(rot)*h*.39*s,y-Math.cos(rot)*h*.39*s,ah*q.art.width/q.art.height,ah,a,tint,rot,blend)
  }
 }
 function warpAt(x,y,diam,strength){
  if(!distort||Math.abs(strength)<.15)return;
  map.position.set(x,y);map.scale.set(diam/128);warp.scale.set(strength);f.warped=true;
  if(!filtered){world.filters=[...(world.filters||[]),warp];filtered=true}
 }
 function unwarp(){if(filtered){world.filters=(world.filters||[]).filter(v=>v!==warp);filtered=false}}
 function shake(s){f.dx=Math.sin(time*.118)*s;f.dy=Math.cos(time*.149)*s*.69}
 const f={ctx,self,targets,W,H,draw,fx,glow,flare,ring,line,beam,particle,burst,actor,floor,shake,warp:warpAt,
  lite,limit:lite?200:400,count:0,dim:a=>shade.alpha=clamp(a),t:0,n:n=>lite?Math.floor(n/2):n};
 const entry={app,f,stop};running.add(entry);
 function render(ms){
  if(ended)return;
  time=Math.min(spec.ms,Math.max(0,ms));const hit=spec.hit||0,pause=spec.pause||0;
  f.t=(time-Math.min(pause,Math.max(0,time-hit)))/1000;
  f.u=time/spec.ms;f.age=(time-hit)/1000;f.dx=f.dy=f.count=0;f.warped=false;shade.alpha=0;
  for(let key in used)used[key]=0;cursor=at=0;
  spec.draw(f);
  for(let i=at;i<body.children.length;i++)body.children[i].visible=false;
  
  if(!f.warped)unwarp();
  if(!loop)ctx.onShake?.({x:f.dx,y:f.dy});
  if(bright){app.renderer.render({container:body,target:k.rt,transform:k.mt,clear:true})}
  ctx.onFrame?.(f.u,f.count);
 }
 function tick(tk){
  let ms=time+tk.elapsedMS*speed;
  if(held)ms=Math.min(ms,spec.gate);
  if(loop)ms%=spec.ms;
  else if(ms>=spec.ms){stop(true);return}
  render(ms)
 }
 function stop(natural=false){
  if(ended)return;ended=true;running.delete(entry);
  app.ticker.remove(tick);signal?.removeEventListener('abort',stop);
  unwarp();root.removeFromParent();body.removeChildren();
  for(const s of sp){s.texture=P.Texture.WHITE;pool.sp.push(s)}
  for(const key in meshes)pool.meshes[key].push(...meshes[key]);
  pool.kits.push(k);if(!loop)ctx.onShake?.({x:0,y:0});
  ctx.onFinish?.(natural===true);finish()
 }
 const handle={duration,stop:()=>stop(),seek:u=>render(clamp(u)*spec.ms)};
 if(held)Promise.resolve(ctx.damageEnd).then(()=>held=false,stop);
 signal?.addEventListener('abort',stop,{once:true});
 if(!ctx.manual)app.ticker.add(tick);
 render(0);
 if(loop){finish(handle)}
 return Object.assign(result,handle)
}
function stats(app){
 let particles=0,objects=0;
 function visit(node){objects++;if(node.children)for(const child of node.children)visit(child)}
 visit(app.stage);for(let e of running)if(e.app===app)particles+=e.f.count;
 return {particles,objects,allocated:poolOf(app).count}
}
function dispose(app){
 for(let e of running)if(e.app===app)e.stop();
 const pool=poolOf(app);
 for(let s of pool.sp)s.destroy();
 for(let list of Object.values(pool.meshes))for(let m of list){m.shader.destroy();m.destroy()}
 for(let k of pool.kits){k.warp.destroy();k.bloom.filters[0].destroy();k.root.destroy({children:true});k.rt?.destroy(true)}
 pools.delete(app)
}
window.FWCARDFX={play,stats,dispose,register,scripts,shader,art,path,circle,seed,TAU,clamp,seg,out,pulse,mix,R,textures};
})(PIXI);
