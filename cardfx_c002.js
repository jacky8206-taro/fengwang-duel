((F)=>{
'use strict';
const {R,TAU,seed,art,path,seg,out,pulse,mix,shader}=F;
const violet=0x934bff,pink=0xfa4cfc,blue=0x4bdaff,embers=[pink,0xb283ff,blue,0xf9f4ff];
for(let i=0;i<6;i++)art('volt'+i,512,224,g=>{
 const rnd=seed(499+i);g.lineJoin='round';
 function lightning(x,y,tx,ty,w,n){
  let pts=[x,y];const dx=tx-x,dy=ty-y;
  for(let j=1;j<n;j++){
   let t=j/n,d=(rnd()-.5)*w*6.9;
   pts.push(x+dx*t+dy*d*.002,y+dy*t+d+(Math.sin(t*14+i)*.56+Math.sin(t*29+i)*.26+Math.sin(t*7)*.88)*w*7.2*Math.sin(t*Math.PI))
  }pts.push(tx,ty);
  if(w>2)for(let j=1;j<17;j++){
   let k=Math.floor(rnd()*(n-1))*2,bx=pts[k],by=pts[k+1];
   lightning(bx,by,Math.min(252,bx+16+rnd()*175),by+(rnd()-.5)*193,.91,18)
  }
  for(const [c,z] of [['#592fff27',8],['#8b48ff66',3.8],['#dc9dff',1.65],['#ffffff',.75]])path(g,pts,null,c,w*z)
 }
 lightning(-256,0,256,0,3.35,53)
});
art('fault',120,168,g=>{
 for(let i=0;i<51;i++){
  g.fillStyle=['#ff187ba0','#75fcffb0','#8834f5a0','#08052cde'][i%4];
  g.fillRect(R(i)*64-60,R(i+23)*164-83,28+R(i+11)*41,1+R(i+5)*6)
 }
});
shader('grid',`
 vec2 v=p*vec2(5.8,12.55);
 vec2 s=vec2(1.732,1.);
 vec2 a1=mod(v,s)-.5*s,b1=mod(v-.5*s,s)-.5*s;
 vec2 h=abs(dot(a1,a1)<dot(b1,b1)?a1:b1);
 float hex=max(h.y,dot(h,vec2(.866,.5)));
 float d=length(p*vec2(.46,1.)-vec2(.0,J));
 float e=pin(d-K,.065);float scan=.5+.5*cos(uv.y*776.-T*15.);
 float z=(.19+.9*e+scan*.07)*pin(.496-hex,.021);
 float b=pin(fract(y*.43-T*.9)-.47,.018);
 float m=smoothstep(-.026,.042,K-d);
 emit((vec3(.55,.155,1.)*(z+.11*scan)+vec3(.07,.59,.97)*(e*.69+b*.65))*m,.06*m);`);
shader('plasma',`
 vec2 q=vec2(x*6.,y*5.-T*11.);
 float h=fb(q);float k=fb(q*1.8+h*3.);
 float l=x+.44*(h-.5)+.33*(k-.5);
 float v=pin(l,.021)+.52*pin(l,.14)+.27*pin(l+.2*sin(y*14.+T*10.),.025);
 vec3 c=fire(vec3(.48,.05,1.),v*2.1+pin(l,.38)*k*.42);
 emit((c+vec3(.1,.4,.8)*pow(k,6.))*soft(.8,1.,y)*soft(.74,1.,x),0.);`);
function bolt(f,x,y,xx,yy,a,w,key=0){
 const i=(key+Math.floor(f.t*19))%6;
 f.line('volt'+i,x,y,xx,yy,w,a)
}
function clampTrap(f,q,a,i,loop=false){
 let {t}=f,{x,y,w,h}=q,b=w*.55,d=h*.51;
 let v=(t*.75+i*.39)%1,k=pulse(v,.56,.58,.66,.76);
 let r=Math.floor(t*10)+i;
 f.draw('fault',x+(R(r)-.5)*11,y,w+16,h,k*.77*a,0xffffff,0,'normal');
 if(q.face&&k>0){
  f.draw(q.face,x-5,y,w,h,k*a*.75,0xff1254);
  f.draw(q.face,x+5,y,w,h,k*a*.8,0x17eaff)
 }
 for(let j=0;j<2;j++){
  let sign=j?1:-1;
  bolt(f,x+sign*b,y-d,x+sign*b,y+d,a*(.49+.5*Math.sin(i+t*Math.PI+j)**2),loop?34:44,i+j);
  if(!loop||k)bolt(f,x-b,y+sign*d,x+b,y+sign*d,a*.85,30,i+j+1)
 }
 f.glow(x,y-d+v*h,w*1.53,9,blue,a*.8);
 f.glow(x,y,107,138,violet,a*(.21+k*.24))
}
function net(f,summon){
 const {self:s,t,targets,H,W}=f,{x,y}=s,hit=summon?.53:.29;
 let u=out(seg(t,hit,hit+.72)),a=pulse(t,0,.21,hit+.72,hit+1.38);
 f.dim(.67*a);f.floor(x,y+26,violet,a);
 if(u>0)f.fx('grid',W/2,H/2,W,H,a,u*1.51,2*y/H-1);
 if(!summon)f.actor(s);
 if(summon){
  f.fx('plasma',x,y*.5,195,y+194,pulse(t,0,.24,.52,.82));
  for(let i=0;i<7;i++){
   const ang=TAU*i/7+t*.68,r=191*(.3+out(seg(t,0,.57)));
   bolt(f,x,y-36,x+r*Math.cos(ang),y+r*Math.sin(ang),pulse(t,0,.22,.51,.92),137,i)
  }
  f.actor(s,x,y+(1-u)*15,1,seg(t,.27,.55));
 }
 let k=pulse(t,hit-.16,hit+.11,hit+.42,hit+.97);
 f.flare(x,y-39,273,0xe8aaff,k);f.warp(x,y-18,477,21*k);
 if(t>=hit)for(let i=0;i<targets.length;i++){
  const q=targets[i],v=out(seg(t,hit,hit+.4));
  bolt(f,x,y-41,mix(x,q.x,v),mix(y-41,q.y,v),k,125,i+4);
  clampTrap(f,q,a*seg(t,hit,hit+.26),i);
  f.flare(q.x,q.y,91,pink,k*v)
 }
 f.ring(x,y,711*u,912*u,violet,(1-u)*.98);
 f.burst(x,y-23,seg(t,hit,hit+1.29),91,embers,312,'line',63,153);
 f.shake(6*pulse(t,hit-.03,hit,hit+.03,hit+.22))
}
function negate(f){
 let {targets,t}=f,q=targets[0]||f.self,{x,y,w,h}=q;
 let k=out(seg(t,.01,.34))*(1-seg(t,.54,.82)),a=pulse(t,0,.16,.59,.91),short=pulse(t,.24,.32,.46,.7);
 let flip=1-k*.86,tx=x+Math.sin(t*123)*short*5,ty=y-k*14;
 f.dim(.62*a);f.floor(x,y+24,violet,a,206);
 f.draw(q.face||'plain',tx,ty,w*flip,h,1,0xffffff,k*.12,'normal');
 f.draw(q.reverse||'plain',tx+6,ty,w*.58,h,short*.94,0xffffff,-.09,'normal');
 clampTrap(f,q,a,1);
 f.draw('fault',tx,ty,112,131,short,0xffffff,0,'normal');
 f.fx('plasma',x,y-42,122,211,short);
 for(let i=0;i<6;i++)bolt(f,x,y-11,x+117*Math.cos(i*1.04),y+105*Math.sin(i*1.04),short,66,i);
 f.flare(x,y-24,155,pink,short);
 f.burst(x,y,seg(t,.34,.91),42,embers,132,'line',33,59);
 f.burst(x,y-28,seg(t,.4,.92),13,0x221b30,40,'cloud',107,0,.53,.83);
 f.shake(4*short)
}
function attack(f){
 const {self:s,t,targets}=f,q=targets[0]||s,a=pulse(t,.01,.22,.51,.98),u=out(seg(t,.1,.39)),{x,y}=q;
 f.dim(a*.68);f.floor(x,y+19,violet,a);
 f.beam('plasma',s.x,s.y-42,mix(s.x,x,u),mix(s.y-42,y,u),149,a);
 for(let i=0;i<4;i++)bolt(f,s.x,s.y-49,x+i*14-21,y-31,a*u,82+24*i,i);
 f.fx('plasma',x,y/2,148,y+149,pulse(t,.24,.34,.43,.74));
 for(let i=0;i<6;i++)f.draw('cloud',x+57*(R(i)-.5),y-(y/6)*i,132,161,a*.42,i%2?blue:violet,t+i);
 f.flare(x,y-33,212,blue,u*a);
 f.burst(x,y-24,seg(t,.35,.96),71,embers,155,'line',47,156,.7);
 f.shake(5*pulse(t,.32,.35,.41,.62))
}
F.register(2,{
 summon:{ms:2040,hit:530,pause:75,draw:f=>net(f,true),shots:[.18,.42,.75]},
 effect1:{ms:1740,hit:290,pause:58,draw:f=>net(f,false),shots:[.12,.37,.74]},
 aura:{ms:4000,draw:f=>f.targets.forEach((q,i)=>clampTrap(f,q,1,i,true)),shots:[.08,.23,.79]},
 negate:{ms:990,hit:340,pause:59,draw:negate,shots:[.19,.4,.76]},
 attack:{ms:1060,hit:350,pause:53,draw:attack,shots:[.17,.36,.64]}
})
})(FWCARDFX);