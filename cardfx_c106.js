((F)=>{
'use strict';
const {art,path,circle,shader,seg,out,mix,pulse,TAU,R}=F;
const heat=0xff6918,brass=0xffb44c,sparks=[0xffc052,0xff5712,0xffdf99,0xfffced];
function alloy(g,x,w,iron=false){
 let z=g.createLinearGradient(x,0,x+w,0);
 (iron?['#181920','#696468','#c5ced2','#414354','#76717b','#2b252d','#131321']:['#472119','#c05b1c','#faad44','#fff3b8','#b15321','#662c19','#fcaa3b','#401310']).forEach((c,i,a)=>z.addColorStop(i/(a.length-1),c));
 return z
}
art('gear',512,512,g=>{
 let m=alloy(g,-244,488);
 g.fillStyle=m;g.strokeStyle='#ffe8a4';g.lineWidth=3;
 for(let i=0;i<24;i++){
  path(g,[-24,-206,-18,-243,18,-243,24,-206],alloy(g,-24,48),'#ffe19b',2);
  if(i%3===0)path(g,[-31,-40,-19,-181,19,-181,31,-40],alloy(g,-30,60,true),'#f89a31',4);
  g.rotate(TAU/24)
 }
 circle(g,191,m,54);circle(g,217,'#ffe296',5);circle(g,183,'#41201b',16);circle(g,164,'#ffb544',6);
 circle(g,50,m,30);circle(g,33,'#fff9ae',4);
 for(let i=0;i<82;i++){
  let r=186+R(i)*28,b=R(i+1)*TAU;
  circle(g,r,i%2?'#5121146b':'#fff9d97d',R(i+2)*2,b,b+R(i)*.47)
 }
 for(let i=0;i<32;i++){
  g.rotate(TAU/32);path(g,[-5,-203,5,-203,7,-192,-7,-192],'#30171b','#fbd57b',1);
  if(i%4===0)path(g,[-6,-148,6,-148,5,-78,-5,-78],'#ee631d','#ffcb51',2)
 }
});
art('ram',156,420,g=>{
 const bar=(x,y,w,h,i)=>{g.fillStyle=alloy(g,x,w,i);g.fillRect(x,y,w,h);g.lineWidth=3;g.strokeStyle='#170f18';g.strokeRect(x,y,w,h);g.fillStyle='#fdd19a';g.fillRect(x,y,w,2)};
 bar(-29,-142,58,278,true);
 for(let k=0;k<9;k++)bar(-44,-124+k*17,88,11,k%2);
 bar(-66,-201,132,59,true);bar(-74,-195,148,18);
 bar(-69,-156,138,19);bar(-56,33,112,171,true);bar(-69,57,138,35);
 for(let k=0;k<3;k++)bar(-69,142+k*21,138,16,k===1);
 for(let i=-1;i<=1;i++){g.fillStyle='#ff8217';g.fillRect(i*24-6,99,12,34);g.fillStyle='#fffda7';g.fillRect(i*24-2,101,4,30)}
});
art('chain',512,52,g=>{
 for(let i=-244;i<256;i+=54){
  for(let [w,c] of [[16,'#281315'],[11,'#c4722f'],[4,'#ffcf82']]){
   g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.ellipse(i,0,29,13,0,0,TAU);g.stroke()
  }
  g.fillStyle=alloy(g,i+12,34);g.fillRect(i+12,-8,34,16)
 }
});
art('bolt',64,64,g=>{
 let points=[];for(let i=0;i<6;i++)points.push(29*Math.cos(TAU*i/6),29*Math.sin(TAU*i/6));
 path(g,points,alloy(g,-25,50,true),'#f8c284',3);circle(g,13,'#2c191a',10)
});
art('lock',130,156,g=>{
 g.beginPath();g.roundRect(-34,-62,68,94,34);g.lineWidth=22;g.strokeStyle=alloy(g,-44,88,true);g.stroke();
 g.fillStyle=alloy(g,-60,120);g.fillRect(-60,-14,120,82);g.strokeStyle='#ffe897';g.lineWidth=4;g.strokeRect(-60,-14,120,82);
 path(g,[-8,17,-14,9,-5,0,6,0,14,9,7,17,13,48,-13,48],'#32141d');
});
art('fissure',640,380,g=>{
 for(let i=0;i<22;i++){
  g.save();g.scale(1,.59);g.rotate(i*TAU/22);
  let pts=[0,0],len=116+R(i)*203;
  for(let j=1;j<=8;j++)pts.push(len*j/8,(R(j+i*8)-.5)*44);
  path(g,pts,null,'#210f10',10);path(g,pts,null,'#e9490b',5);path(g,pts,null,'#fff3a7',2);
  path(g,[pts[8],pts[9],pts[8]+32,42,pts[8]+68,50],null,'#ff8d24',3);g.restore()
 }
});
shader('pressure',`
 float h=(y+1.)*.5;vec2 q=vec2(x*3.,y*4.+T*5.);
 float j=fb(q+fb(q*.8)*2.),k=fb(q*3.+j*3.);
 float s=(j-.25)*1.8+(.6-k)*.45;
 float width=.13+.55*(1.-h)+j*.26;
 float z=smoothstep(.0,.33,h)*soft(.0,width,x+(j-.5)*.31)*soft(.86,1.,y);
 vec3 c=mix(vec3(.23,.29,.44),vec3(.96,.94,.82),sat(j*1.8-.23))+vec3(1.,.38,.02)*pow(h,4.);
 emit(c*z*sat(s*1.65),z*sat(s*1.75));`);
shader('furnace',`
 float ang=a+T;vec2 q=vec2(cos(ang),sin(ang));
 float h=fb(q*4.+r*5.-T*3.);float g=n(q*24.+r*7.);
 float z=pin(r-.58,.09)*(.44+h*1.4)+pin(r-.51,.022)*2.;
 z+=pin(r-.75,.15)*pow(g,4.)*h*3.+pin(r-.37,.08)*pow(h,3.)*4.;
 emit(fire(vec3(1.,.22,.018),z)*soft(.74,1.,r),0.);`);
function engine(f,x,y,w,u,a){
 f.fx('furnace',x,y,w,w,a);
 f.draw('gear',x,y,w*.77,w*.77,a,0xffffff,u,'normal');
 f.draw('gear',x,y,w*.4,w*.4,a,0xffba60,-1.85*u,'normal');
 f.glow(x,y,w*.52,w*.53,heat,.32*a)
}
function smoke(f,x,y,u,sz){
 f.burst(x,y,u,18,[0xdbdae2,0xfce8de,0xb5b7c5],153*sz,'cloud',159*sz,0,.29,sz,66)
}
function summon(f){
 let {self:q,t}=f,{x,y}=q,a=pulse(t,.02,.32,1.57,2.05),v=out(seg(t,.46,.87)),r=out(seg(t,.61,1.1));
 f.dim(.72*a);let b=out(seg(t,0,.51));
 f.floor(x,y+37,heat,a);
 f.draw('fissure',x,y+39,438*b,162*b,a,0xffffff,0,'normal');
 f.glow(x,y+20,300,120,heat,a*.8);
 engine(f,x,y-114*v,343*v,t*1.8,a);
 for(let i of [-1,1]){
  let l=x+116*i,j=out(seg(t,.4,.62)),v=out(seg(t,.48,.9));
  f.draw('ram',l,y+25-j*94,62,186*j,a,0xffffff,.12*i,'normal');
  f.flare(l+i*11,y+28-183*j,98,brass,pulse(t,.42,.58,.71,.92));
  f.fx('pressure',l+i*33,y-122*v,146,309*v,a,.1,0,.15*i,'normal',t+3*i);
  smoke(f,l,y+30,seg(t,.58,1.93),1);
  f.draw('gear',x+i*73,y+24-42*v,103*v,103*v,a,0xffffff,-t*2.8,'normal');
 }
 f.actor(q,x,y+62*(1-r),r,r);
 f.burst(x,y+35,seg(t,.46,1.96),46,[0xffd594,0xe9a172,0xdfdfef],210,'bolt',320,435,.46,.9);
 f.burst(x,y+24,seg(t,.46,1.79),43,[0xd1a391,0x875344],208,'chip',207,379,.63,.83);
 f.burst(x,y+30,seg(t,.49,2.05),108,sparks,253,'line',177,181,.84);
 f.shake(a*(1.5+7*pulse(t,.41,.46,.56,.97))*b)
}
function locks(f){
 const {targets,t}=f,a=pulse(t,0,.31,1.41,1.92);
 f.dim(a*.62);
 const enter=out(seg(t,0,.39)),snap=out(seg(t,.25,.51)),release=seg(t,1.29,1.72);
 for(let i=0;i<targets.length;i++){
  const q=targets[i],{x,y}=q,s=(q.w||56)/56;
  f.floor(x,y+13,heat,a,122);
  for(let sign of [-1,1]){
   const h=(x+sign*(1-enter)*119+sign*release*101);
   f.draw('chain',h,y,118*s,14*s,a,0xffffff,sign*.88,'normal');
  }
  engine(f,x,y,97*s*snap*(1-.5*release),t*1.4,a);
  f.draw('lock',x,y-45*(1-snap)-release*30,32*s,39*s,snap*(1-release),0xffffff,release,'normal');
  f.flare(x,y+12,43,brass,pulse(t,.39,.49,.52,.8));
  f.fx('pressure',x,y-53,80,132,pulse(t,.46,.62,.66,1.04),0,0,0,'normal',t+i);
  f.burst(x,y,release,12,brass,70,'chip',34,83,1,.61,i*31);
  f.burst(x,y,seg(t,.46,.99),11,sparks,71,'line',15,43,.8,.7,i*13)
 }
 f.shake(4*pulse(t,.44,.46,.49,.71))
}
function ram(f,pierce){
 const {self:s,t,targets,ctx}=f,q=targets[0]||s,p=ctx.player||{x:q.x,y:48};
 const a=pulse(t,0,.22,pierce?1.1:.65,pierce?1.61:1.06),u=seg(t,.19,.49)**2;
 let x=mix(s.x,q.x,u),y=mix(s.y+20,q.y+23,u),v=out(seg(t,.49,1.01)),dx=mix(x,p.x,v),dy=mix(y,p.y,v);
 f.dim(.65*a);
 f.floor(q.x,q.y+21,heat,a);
 if(pierce&&v){
  for(let i=0;i<4;i++){
   let z=seg(v,i*.23,i*.23+.3);
   f.draw('fissure',mix(x,p.x,i*.25),mix(y,p.y,i*.25),148*z,117*z,a,0xffffff,i*1.6,'normal')
  }
  f.line('line',x,y,dx,dy,32,a,heat);f.line('line',x,y,dx,dy,9,a,0xfffadd);
  f.ring(dx,dy,175,63,brass,a);f.flare(dx,dy,167,brass,a);
  f.burst(p.x,p.y,seg(t,.87,1.59),63,sparks,156,'line',-41,45,.59);
  f.warp(dx,dy,204,a*28)
 }
 f.draw('ram',x,y+29,80,169,a*(1-v),0xffffff,0,'normal');
 engine(f,x,y,157,t*5,a*(1-v));f.ring(q.x,q.y,320*v,169*v,brass,(1-v));
 f.flare(q.x,q.y-17,266,0xffb343,pulse(t,.39,.49,.53,.76));
 f.burst(q.x,q.y,seg(t,.49,pierce?1.41:1.03),68,sparks,197,'line',70,128,.83);
 f.burst(q.x,q.y,seg(t,.49,1.04),23,0xdab997,141,'bolt',88,190,.7,.83);
 f.shake(8*pulse(t,.46,.49,.52,.79)+4*pulse(t,.88,.92,.96,1.2))
}
F.register(106,{
 summon:{ms:2160,hit:480,pause:90,draw:summon,shots:[.19,.5,.78]},
 effect1:{ms:2010,hit:460,pause:65,gate:1230,draw:locks,shots:[.1,.36,.79]},
 effect2:{ms:1720,hit:490,pause:80,draw:f=>ram(f,true),shots:[.19,.42,.7]},
 attack:{ms:1150,hit:490,pause:75,draw:f=>ram(f,false),shots:[.23,.48,.69]}
})
})(FWCARDFX);
