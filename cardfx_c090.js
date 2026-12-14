((F)=>{
'use strict';
const {shader,seg,out,pulse,TAU,R,mix}=F;
const sea=0x16cde8,foam=0xbfffff,spray=[0xebffff,0x86edff,0x3fb7ff,0xd3ffff];
shader('maelstrom',`
 float angle=a+T*4./(.26+r)+r*4.;
 vec2 q=vec2(cos(angle),sin(angle));float w=fb(q*3.+r*8.);
 float b=fb(q*9.+r*19.+w*2.);float crest=pin(r-.65-(w-.5)*.26,.032);
 float e=smoothstep(.46,.74,b)*.91+crest*(.4+w)+pin(r-.3,.027)*.54;
 float m=soft(.6,.97,r)*smoothstep(.08,.42,r);
 vec3 c=mix(vec3(.005,.018,.07),vec3(.01,.57,.72),m*sat(w+.22));
 c+=vec3(.69,1.,1.)*m*e;
 emit(c*soft(.75,1.,r),soft(.64,.92,r)*.97);`);
shader('cascade',`
 float h=.5+y*.5;float width=.44+.45*pow(h,5.);
 vec2 q=vec2(16.*x/(width+.12),y*2.6-T*9.);
 float b=fb(q*.57),f=fb(q+1.73*b),v=fb(q*vec2(2.6,1.9)+f*.96);
 float m=soft(.02,.34,abs(x+.11*(b-.5))-width-.26*(f-.6));
 float e=pin(x,width*.69)+.66*m;float silk=pow(sat(f*.64+v*.73),3.);
 float z=(.44+silk)*soft(width*.68,width+.11,x+(b-.5)*.25);
 vec3 c=mix(vec3(.0,.105,.35),vec3(.11,.85,.98),e*sat(b+.1));
 c+=vec3(.9,1.,1.)*(silk*.84+smoothstep(.6,.81,v)*.67+m*.51);
 emit((c*z+vec3(.44,.86,.99)*m*.56)*soft(.8,1.,y),sat(z+m)*soft(.87,1.,y));`);
/* Front and back lips are separate, so the standing figure actually occludes the far lip. */
shader('breaker',`
 float k=sqrt(max(.0,1.-x*x));float l=abs(x);
 float base=.15+.63*k*J;
 vec2 q=vec2(x*7.-sign(x)*T*1.8,y*3.+T*3.);
 float h=fb(q),b=fb(q*2.31+2.9*h),v=fb(q*5.67+2.1*b);
 float ht=(.21+.75*l*l+.43*pow(abs(sin(x*8.+K*4.)),3.))*(.66+.76*h)*K;
 float lip=base-ht+.22*(h-.5)+.19*(b-.5)+.08*(v-.5);
 float mask=smoothstep(lip-.04,lip+.05,y)*soft(.04,.22,max(0.,y-base));
 float foam=pin(y-lip,.026+.12*b)*(.49+v);
 float ribs=pin(y-lip-.14-.18*h,.025)*smoothstep(.34,.71,v);
 float froth=smoothstep(.42,.8,v)*pin(y-lip+.06,.15);
 vec3 c=mix(vec3(.0,.15,.36),vec3(.01,.83,.9),sat((base-y)*1.2+b*.58));
 float be=soft(.86,1.,x)*soft(.84,1.,y);
 emit((c*mask*(.41+h*.49)+vec3(.88,1.,1.)*(foam+ribs*.6+froth))*be,(mask*.87+foam)*be);`);
F.art('drop',48,86,g=>{
 let z=g.createLinearGradient(-8,0,12,0);z.addColorStop(0,'#27bfea');z.addColorStop(.5,'#95faff');z.addColorStop(1,'#fff');
 g.fillStyle=z;g.beginPath();g.moveTo(0,-41);g.bezierCurveTo(-44,29,-10,45,6,38);g.quadraticCurveTo(34,29,0,-41);g.fill();g.fillStyle='white';g.beginPath();g.ellipse(6,18,4,10,.4,0,TAU);g.fill()
});
function whirl(f,q,u,a){
 let {x,y}=q,b=out(seg(u,0,.32)),k=seg(u,.21,.91)**2;
 f.floor(x,y+28,sea,a);
 f.fx('maelstrom',x,y+29,328*b,135*b,a,0,0,-.06,'normal');
 f.warp(x,y+29,301,a*44);
 f.actor(q,x+Math.sin(k*8)*32,y+39*k,1-k*.94,1-k,-k*4);
 f.fx('breaker',x,y+34,276*b,78,a*.91,.53,1,0,'normal');
 for(let i=0;i<f.n(58);i++){
  let v=(R(i)+u*1.37)%1,t=i*2+u*10+v,r=(1-v)*137,l=R(i+1)*3+1;
  f.particle('dot',x+Math.cos(t)*r,y+28+Math.sin(t)*r*.35-32*v,l,l,a*(1-v),spray[i%4])
 }
}
function drop(f,big){
 const {self:s,targets,t,ctx}=f,q=big?(targets[0]||s):s,{x,y}=q,Y=y+33,hit=big?1.18:.64;
 const z=t-hit,u=seg(z,0,big?1.16:.91),a=pulse(z,-.54,-.35,.42,big?1.16:.91),d=seg(z,-.5,0)**2,v=out(seg(z,0,.71));
 f.dim(.67*Math.max(a,big?pulse(t,0,.21,.59,.99):0));
 if(big&&t<.89)whirl(f,q,seg(t,0,.82),pulse(t,0,.23,.57,.87));
 const sky=110,h=Y-sky,fall=sky+h*d;
 const c=pulse(z,-.63,-.38,.02,.32);
 if(big){
  for(let i=-1;i<=1;i+=2)for(let j=0;j<5;j++){
   f.draw('cloud',x+i*(j*34+d*76),sky-36+R(j)*33,186,130,c,0x8cbddd,i*1.8+j+t*.5,'normal')
  }
  f.fx('maelstrom',x,sky,381,103,c,0,0,0,'normal');
  f.fx('cascade',x,sky+(fall-sky)*.5,191,h*d+93,c,0,0,0,'normal');
  f.glow(x,sky,286,71,foam,c*.82);
  f.flare(x,sky,192,foam,c);
 }
 f.floor(x,Y,sea,a);
 if(z<0){
  f.fx('cascade',x,fall-103,big?124:103,253,c,0,0,0,'normal');
  for(let j=0;j<f.n(47);j++){
   const b=(R(j)+t*2.1)%1,xx=x+(R(j+4)-.5)*134;
   f.particle('line',xx,fall-249*b,19+R(j)*59,1.8,c*(1-b),foam,Math.PI/2)
  }
 }
 if(big&&z>=0)for(const other of ctx.neighbors||[]){
  let age=z-Math.abs(x-other.x)*.0012;
  let k=pulse(age,0,.06,.08,.37)*Math.sin(age*41);
  f.actor(other,other.x+k*5,other.y-Math.abs(k)*8,1,1,k*.127,0x8393a7)
 }
 const w=(big?509:312)*(.24+.76*v),height=(big?229:147),m=1-.95*seg(z,.17,.85);
 if(z>=0){
  f.warp(x,Y,w,a*26);
  f.ring(x,Y,w*1.33,w*.44,sea,a*.52);
  f.fx('breaker',x,Y-17,w,height,a,m,-.73,0,'normal');
  for(let i of [-1,1]){
   f.draw('cloud',x+i*119*v,Y-66*v,219,121,a*.69,0xc1f7ff,i*t,'normal')
  }
 }
 f.actor(s,x,fall-33,1+.34*(1-d)+.24*a*d,seg(z,-.48,-.31),.17*(1-d));
 if(z>=0){
  f.fx('breaker',x,Y-11,w,height*.83,a,m,.77,0,'normal');
  f.flare(x,Y,309,foam,(1-v)**2);
  for(let i=0;i<f.n(big?185:85);i++){
   let v=u*(1+R(i+11)*1.26);if(v>=1)continue;
   let l=R(2*i)*.75+.33,b=R(i+1),sign=i%2?1:-1;
   const bx=sign*(big?1:.68)*(24+v*(160+b*227)),by=-v*(1-v)*(93+R(i+6)*610)+34*Math.cos(i);
   let mist=i%3,k=mist?4:7;
   f.particle(mist?'dot':'drop',x+bx,Y+by,l*k,l*k*(mist?1:1.74),(1-v*v)*a,spray[i%4],sign*(.34+v*2.42),mist?'add':'normal')
  }
  f.burst(x,Y,u,24,0xcfefff,189,'cloud',71,44,.28,.62,56);

 }
 f.shake((big?8:4)*pulse(z,-.01,0,.03,.29))
}
function attack(f){
 let {self:s,targets,t}=f,q=targets[0]||s,{x,y}=q,u=out(seg(t,.09,.67)),a=pulse(t,0,.18,.7,1.09);
 f.dim(.55*a);f.floor(x,y+30,sea,a);
 let xx=mix(s.x,x,u),yy=mix(s.y,y,u);
 f.fx('maelstrom',s.x,s.y+25,226,92,a*(1-u),0,0,0,'normal');
 f.beam('cascade',s.x,s.y,xx,yy,124,a*.91,0,0,'normal');
 f.fx('breaker',xx,yy,171+u*144,152,a,1,0,0,'normal');
 f.burst(x,y,seg(t,.47,1.08),93,spray,195,'drop',142,198,.44,.49);
 f.flare(x,y,193,foam,pulse(t,.34,.47,.53,.77));f.shake(4*pulse(t,.42,.47,.53,.72))
}
F.register(90,{
 summon:{ms:1640,hit:640,pause:68,draw:f=>drop(f,false),shots:[.26,.54,.75]},
 effect1:{ms:2470,hit:1180,pause:85,draw:f=>drop(f,true),shots:[.2,.6,.82]},
 attack:{ms:1160,hit:470,pause:60,draw:attack,shots:[.18,.47,.69]}
})
})(FWCARDFX);