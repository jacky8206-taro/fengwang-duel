((F)=>{
'use strict';
const {register,art,path,circle,shader,R,seg,pulse,out,mix,TAU}=F;
const gold=0xffad39,cream=0xffedd0,light=[cream,0xffcf67,0xff8a25,0xffffff];
art('corona',512,512,g=>{
 const b='#ffac35',c='#fff7c2';
 for(const r of [119,127,140,169,174,185])circle(g,r,r===174?c:b,r===127?5:1.7);
 for(let i=0;i<96;i++){
  g.rotate(TAU/96);path(g,[0,-142,0,i%4?-148:-165],null,c,2);
  if(!(i%4)){
   let y=i%12?-218:-250;
   path(g,[0,-175,-7,-188,0,y,7,-188],'#ff9f3280',b,1.6);
   path(g,[0,-180,0,y,4,-190],c);
   path(g,[-6,-159,0,-166,6,-159,0,-152],c)
  }
  if(!(i%12)){
   path(g,[-34,-123,0,-102,34,-123],null,c,2.2);
   path(g,[-5,-119,0,-91,5,-119],b);
  }
 }
});
art('crown',288,140,g=>{
 const z=g.createLinearGradient(0,-54,0,47);['#fffdd5','#ffac28','#9c4006','#ffda58','#fff9b5'].forEach((c,i)=>z.addColorStop(i/4,c));
 path(g,[-98,36,-124,-31,-70,1,-55,-45,-31,-6,0,-64,31,-6,55,-45,70,1,124,-31,98,36,0,55],z,'#fff4b5',4);
 for(let i=-2;i<=2;i++){const x=i*40;path(g,[x,1,x-8,17,x,33,x+8,17],i?'#73300a':'#cd2e10','#ffed9f',2)}
 path(g,[-98,47,0,63,98,47],null,'#fffaba',6);
});
art('blade',156,512,g=>{
 path(g,[-6,236,-7,145,-60,126,-74,97,-19,114,-16,-142,0,-251,16,-142,19,114,74,97,60,126,7,145,6,236],'#f49a0c','#fff8b9',4);
 path(g,[0,-239,-15,-141,-17,115,0,147],'#fffddd');
 path(g,[0,-239,15,-141,17,115,0,147],'#ffc962');
 path(g,[0,82,14,113,0,147,-14,113],'#cc4307','#ffffce',3)
});
shader('sunshaft',`
 float u=y*.5+.5; vec2 q=vec2(x*10.,y*2.+T*4.);
 float h=fb(q),w=.16+.15*u+.24*h;float v=x+.07*sin(y*5.+T*7.);
 float f=fb(vec2(v*31.,y*3.-T*6.)),f2=n(vec2(x*96.,y-T*3.));
 float s=(.55+f2*.25+f)*pin(v,w*.74)+.46*pin(abs(v)-w,.045)+.3*pow(f,3.)*soft(.28,.94,x);
 vec3 c=fire(vec3(1.,.50,.065),s*1.82)+vec3(1.,.91,.63)*soft(.07,.34+f*.14,v)*.65;
 emit(c*soft(.72,1.,x)*smoothstep(-1.,-.94,y)*soft(.81,1.,y),0.);`);
shader('sunwind',`
 float spin=a+T*1.3;vec2 q=vec2(cos(spin),sin(spin));
 float h=fb(q*4.+r*5.-T),k=fb(q*25.+r*2.-T*4.);
 float blaze=pin(r-.51-.08*h,.026)+.68*pin(r-.56,.10)*h+pow(k,4.)*3.*soft(.0,.45,r-.53);
 float rays=pow(max(0.,cos(a*12.+T)),24.)+pow(max(0.,cos(a*27.+T)),16.)*.43;
 emit(fire(vec3(1.,.42,.05),blaze*1.6+.78*rays*h)*soft(.64,1.,r)*smoothstep(.08,.44,r),0.);`);
shader('royalArc',`
 float b=.196-a*.159155;float d=K-b;float ridge=.61+.06*sin(3.*a+T*5.);
 vec2 q=vec2(r*14.-T*1.4,a*1.9+T*9.);float h=fb(q+fb(q*2.)*2.7);
 float wisp=fb(q*vec2(2.7,1.33)+h*4.);
 float sparks=pow(sat(wisp*1.33),7.)*soft(.05,.25,r-ridge+.08*h);
 float f=pin(r-ridge+.19*(.55-h),.019+.22*abs(d));
 float flame=soft(.02,.15+h*.08,r-ridge+.13+.43*(h-.5))*pow(sat(h*1.44),2.)*(.34+1.43*wisp);
 float plume=smoothstep(.24,.73,wisp+.15*h)*soft(.09,.29,r-ridge+.19+.22*(h-.5));
 float edge=pin(r-ridge,.012)*1.9;
 vec3 c=mix(vec3(.97,.13,.015),vec3(1.,.78,.25),sat(1.-d*4.));
 float v=smoothstep(-.015,.02,d)*soft(.02,.48,d)*smoothstep(-.02,.03,b)*soft(.52,.651,b)*soft(.81,1.,r);
 emit(fire(c,(edge+f*(.18+1.92*h)*(.32+wisp)+sparks*.93)*v)+fire(vec3(.91,.16,.004),flame*v*1.5)+vec3(.32,.054,.006)*plume*v,0.);`);
function disc(f,x,y,w,a,rot){
 f.fx('sunwind',x,y,w,w,a*.91);
 f.draw('corona',x,y,w*.89,w*.89,a,0xffffff,rot);
 f.draw('corona',x,y,w*.61,w*.61,a*.58,cream,-rot*.73);
}
function seal(f,x,y,u,a){
 f.floor(x,y,gold,a);
 f.draw('corona',x,y,320*u,120*u,a,0xffe391);
 f.ring(x,y,366*u,137*u,gold,a*.76)
}
function sword(f,x,y,s,r,a){
 f.glow(x+Math.sin(r)*54*s,y-Math.cos(r)*54*s,25*s,176*s,gold,a,r);
 f.draw('blade',x+Math.sin(r)*45*s,y-Math.cos(r)*45*s,57*s,187*s,a,0xffffff,r);
 f.flare(x+Math.sin(r)*132*s,y-Math.cos(r)*132*s,70*s,cream,a)
}
function column(f,x,y,a,b){
 let top=-30+(y+30)*b;
 f.fx('sunshaft',x,(top-50)*.5,151,top+50,a);
 f.glow(x,top/2,238,top*1.6,gold,.32*a);
 f.flare(x,top-24,226,0xffd463,a);
 f.warp(x,y,321,14*a)
}
function summon(f){
 const {self:q,t,ctx}=f,{x,y}=q,G=ctx.gy||{x:f.W-32,y:f.H*.81};
 const b=seg(t,.84,1),rise=out(seg(t,1,1.44)),a=pulse(t,.01,.37,1.62,2.1);
 f.dim(a*.71);
 for(let j=0;j<2&&t<1;j++){
  let col=j?0x984aff:gold;
  function pos(u){
   let b=Math.sin(u*Math.PI),v=TAU*1.23*u+Math.PI*j;
   return [mix(G.x,x,u)+b*(123*Math.cos(v)-36),mix(G.y,y-75,u)+b*(58*Math.sin(v)-83)]
  }
  let u=seg(t,.02,.82),fade=1-seg(t,.81,.96),[px,py]=pos(u);
  const cost=ctx.costs?.[j];
  if(cost)f.draw(cost,G.x+(j?1:-1)*(10+u*101),G.y-81*u,27*(1-u),39*(1-u),1-seg(u,.05,.33),0xffffff,(j?1:-1)*.61,'normal');
  for(let i=1;i<=32;i++){
   let [xx,yy]=pos(Math.max(0,u-i*.012)),k=(1-i/33)*fade;
   f.glow(px,py,42*k,42*k,col,k*.34);
   f.line('glow',px,py,xx,yy,47*k,k*.77,col);
   f.line('white',px,py,xx,yy,11*k,k,j?0x190631:0xffbf31,j?'normal':'add');
   f.line('white',px,py-4*k,xx,yy-4*k,2.1*k,k,j?0xd8a6ff:cream);
   if(i%2||!f.lite)f.particle('dot',xx+38*(R(4*i)-.5),yy+38*(R(i)-.5),6,6,k,col);
   px=xx;py=yy
  }
  let [xx,yy]=pos(u);f.glow(xx,yy,100,100,col,fade);
  f.draw('dot',xx,yy,44,44,fade,j?0x23003f:cream,0,'normal');f.flare(xx,yy,62,col,fade)
 }
 f.flare(x,y-75,340,cream,pulse(t,.74,.82,.85,1));
 f.fx('sunwind',x,111,430,100,pulse(t,.76,.89,1.2,1.54));
 f.draw('corona',x,111,385*b,64*b,pulse(t,.8,.93,1.25,1.57));
 column(f,x,y+42,pulse(t,.84,.96,1.05,1.46),out(b));
 seal(f,x,y+37,rise,a);
 disc(f,x,y-82,306*rise,.88*a,t*1.1);
 f.actor(q,x,y-31*(1-rise),1+(1-rise)*.44+.23*rise*a,rise);
 f.draw('crown',x,y-131-rise*8,89*rise,44*rise,a,0xffffff,0,'normal');
 f.flare(x,y-157,80,cream,rise*a);
 f.burst(x,y-40,seg(t,.97,2.11),94,light,225,'line',57,110,.83);
 f.burst(x,y+38,seg(t,1,2.1),62,light,182,'flare',206,18,.42,.8);
 f.shake(7*pulse(t,.8,.82,.98,1.23))
}
function exile(f){
 const {self:s,targets,t}=f,q=targets[0]||s,{x,y}=q,a=pulse(t,0,.32,1.5,2.09);
 let lift=out(seg(t,0,.56)),er=seg(t,.86,1.38);
 f.dim(.75*a);f.actor(s);sword(f,s.x+24,s.y-31,.6+.4*lift,1.64*(1-lift)+.12,a);
 disc(f,x,113,201*lift,pulse(t,.12,.49,1.15,1.74),t*1.4);
 seal(f,x,y+32,lift,a);
 f.actor(q,x,y-95*er,1-er*.43,1-er);
 column(f,x,y+46,pulse(t,.52,.72,1.06,1.65),out(seg(t,.52,.75)));
 for(let i=0;i<f.n(149);i++){
  let u=seg(t,.73+R(i)*.54,1.65+R(i+3)*.47),v=(R(6*i)-.5)*63,l=3+R(i+1)*6;
  f.particle(i%7?'dot':'flare',x+v*(1+u*2)+15*Math.sin(10*u+i),y+20-102*R(i+4)-u*u*243,l,l*(1+u*3),Math.sin(Math.PI*u),light[i%4])
 }
 f.shake(4*pulse(t,.72,.74,.76,.94))
}
function encore(f){
 const {self:s,t}=f,{x,y}=s,a=pulse(t,0,.19,.88,1.24),u=out(seg(t,.3,.86)),r=t+8*t*t;
 f.dim(.61*a);seal(f,x,y+30,u,a);
 disc(f,x,y-67,172+100*u,a,r);
 f.draw('corona',x,y-67,240*u,240*u,a,cream,-r);
 for(let i=5;i>0;i--)f.actor(s,x-i*9*u,y+i*11*u,1,.3*a*(1-i/7),-.08,gold,true,'add');
 f.actor(s,x+u*8*a,y-u*18*a);sword(f,x+26,y-24,1,1.27-u*1.04,a);
 f.burst(x,y-60,seg(t,.3,1.23),51,light,203,'line',67,0,.68);
 f.shake(3*pulse(t,.29,.3,.33,.56))
}
function attack(f){
 const {self:s,targets,t}=f,q=targets[0]||s,{x,y}=q,a=pulse(t,.04,.24,.63,1.02),u=seg(t,.09,.61);
 f.dim(.56*a);f.actor(s);sword(f,s.x+21,s.y-45,.82,-1.5+u*2.51,a);
 const sweep=seg(t,.1,.61)*.71;
 for(let i=0;i<13;i++){
  const k=i/31,theta=1.36-k*TAU,age=seg(sweep,k,k+.38);
  f.draw('cloud',x-38+Math.cos(theta)*(90+11*R(i)),y+59+Math.sin(theta)*100-28*age,53+64*age,62+56*age,.74*Math.sin(Math.PI*age),0x7e2817,i+age,'normal')
 }
 f.fx('royalArc',x-38,y+59,415,381,a,sweep,0,.14);
 for(let i=0;i<f.n(89);i++){
  let j=i*7,v=R(j)*.44,p=seg(sweep,v,v+.18+.2*R(j+1));
  let theta=1.36-v*TAU-p*.64,rad=110+p*(R(j+2)*106-34);
  f.particle('line',x-38+Math.cos(theta)*rad,y+59+Math.sin(theta)*rad-27*p,5+12*R(j+3),1.6,Math.sin(p*Math.PI)*a,light[i%4],theta-1.22)
 }
 f.line('line',s.x,s.y-56,x+40,y-67,5,a*.63,gold);
 f.flare(x,y-21,207,cream,pulse(t,.34,.43,.49,.84),-.8);
 f.floor(x,y+18,gold,a);f.burst(x,y-26,seg(t,.43,1.03),77,light,161,'line',42,65);
 f.shake(6*pulse(t,.42,.43,.45,.63))
}
register(1,{
 summon:{ms:2200,hit:1000,pause:85,draw:summon,shots:[.24,.62,.83]},
 effect1:{ms:2220,hit:750,pause:75,draw:exile,shots:[.21,.47,.75]},
 effect2:{ms:1310,hit:310,pause:60,draw:encore,shots:[.18,.52,.79]},
 attack:{ms:1100,hit:430,pause:60,draw:attack,shots:[.24,.47,.65]}
})
})(FWCARDFX);
