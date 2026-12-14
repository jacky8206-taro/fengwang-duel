((F)=>{
'use strict';
const {art,shader,circle,path,seg,pulse,out,mix,TAU,R}=F;
const teal=0x0ce1b1,ice=0x99fff6,gem=[0xbbffff,0xfcf9ce,0x4dfcd8,0x92e1fc];
art('zodiac',768,768,g=>{
 const l='#bffff7',z='#27e4cc';
 for(let i of [269,278,312,317,332,339])circle(g,i,i===312?l:z,i===332?4:2);
 for(let i=0;i<72;i++){
  g.rotate(TAU/72);path(g,[0,-318,0,-330],null,l,2);
  g.save();g.translate(0,-296);
  let n=i%7;
  path(g,[-7,9,0,-10,7,n%2?9:1,0,n<3?0:4,-6,-6],null,l,2);
  if(n%2)path(g,[-7,-10,7,8],null,l,2);
  if(n>3)path(g,[-10,4,10,4],null,l,2);g.restore();
  if(i%6===0){
   path(g,[0,-381,10,-338,0,-323,-10,-338],'#05505c','#ffedb1',3);
   path(g,[0,-372,5,-337,0,-331,-5,-337],l);
   circle(g,351,z,2,.035,.49)
  }
 }
});
art('transmute',640,640,g=>{
 let c='#49eed6',v='#fff4c9';
 for(let i=0;i<6;i++){
  g.rotate(TAU/6);
  path(g,[0,-292,-251,145,251,145,0,-292],null,i%2?c:v,1.8);
  g.save();g.translate(0,-254);circle(g,39,c,3);circle(g,34,v,2);
  path(g,[0,-27,-21,14,21,14,0,-27],null,v,3);
  if(i%2)path(g,[-22,1,22,1],null,c,3);
  g.restore();circle(g,198,c,5,.14,.86)
 }
 circle(g,248,c,2);circle(g,143,v,3);circle(g,133,c,2);
 for(let i=0;i<36;i++){g.rotate(TAU/36);path(g,[0,115,0,132],null,c,3)}
});
art('glass',70,108,g=>{
 let grad=g.createLinearGradient(-18,-34,23,33);
 ['#cce8ef','#1e697d','#e0fffe','#469999','#83cbc1'].forEach((c,i)=>grad.addColorStop(i*.25,c));
 path(g,[-32,-15,15,-52,28,0,-19,50],grad,'#f4ffe9',2.1);
 path(g,[-32,-15,15,-52,0,4],'#f9ffffb0','#f2ffff',1.6);
 path(g,[0,4,28,0,-19,50],'#1f5669ad','#cff8fe',1.2)
});
const labels=new Map();
function label(text){
 if(labels.has(text))return labels.get(text);
 if(labels.size>=24){let key=labels.keys().next().value;labels.get(key).destroy(true);labels.delete(key)}
 let v=art('currentLabel',448,132,g=>{
  g.textAlign='center';g.textBaseline='middle';g.font='900 86px "Microsoft JhengHei",sans-serif';
  g.shadowColor='#00ffb7';g.shadowBlur=16;
  g.lineWidth=11;g.strokeStyle='#033027';g.strokeText(text,0,2,409);
  g.fillStyle='#fff4b5';g.fillText(text,0,2,409)
 });
 labels.set(text,v);return v
}
shader('mercury',`
 float k=y*.5+.5;
 float dx=x+.36*sin(y*4.-T*8.)+.14*sin(y*7.+T*5.);
 vec2 q=vec2(x*5.,y*5.-T*11.);
 float h=fb(q),d=abs(dx+.32*(h-.5));
 float z=soft(.12,.18,d),rim=pin(d-.15,.024);
 float spec=pow(.5+.5*sin(23.*d+13.*h),4.);
 vec3 c=mix(vec3(.02,.23,.24),vec3(.84,1.,.89),spec)+vec3(.25,.97,.79)*rim;
 emit((z*c+vec3(.35,.99,.72)*rim)*soft(.91,1.,y),z);`);
shader('aether',`
 float ang=a+T*1.9-4.*r;vec2 q=vec2(cos(ang),sin(ang));
 float h=fb(q*6.+r*13.-T);float m=fb(q*33.+r*4.);
 float k=pin(r-.68-.12*(h-.5),.069)*(.13+1.2*m);
 float beams=pin(r-.54,.16)*pow(.5+.5*cos(a*12.+T*4.),14.);
 float dust=pow(h,4.)*.91+pin(r-.84,.011)*h;
 vec3 c=fire(vec3(.01,.85,.66),k+beams*.7+dust);
 emit(c*soft(.79,.98,r),pin(r,.57)*.8*soft(.67,.9,r));`);
shader('ray',`
 float g=n(vec2(x*16.,y*4.-T*17.));
 float l=x+.13*sin(y*11.-T*8.);
 float v=pin(x,.049)*1.8+pin(l,.022)*.72+pin(x,.24)*g*.79;
 emit(fire(vec3(.12,.98,.79),v),0.);`);
shader('crystal',`
 vec2 v=p*vec2(3.,4.);
 vec2 h=floor(v);float best=9.,next=9.;vec2 q;
 for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
  vec2 f=h+vec2(float(i),float(j));
  vec2 d=f+.09+.82*fract(sin(vec2(dot(f,vec2(13.5,32.7)),dot(f,vec2(34.1,16.3)))+J+.65)*2713.231)-v;
  float l=dot(d,d);if(l<best){next=best;best=l;q=d;}else next=min(next,l);
 }
 float m=soft(.72,.78,abs(x)+abs(y)*.37)*soft(.78,.99,y);
 float s=sat(.47+q.x*.54+q.y*.33);float b=pin(best-next,.044);
 vec3 c=mix(vec3(.0,.16,.24),vec3(.49,1.,.98),s)+vec3(.84,1.,.92)*(b+pin(q.x+q.y+.18,.07));
 emit(c*m*.81,m*.83);`);
function glyph(f,x,y,w,a,txt){
 let r=f.t;
 f.fx('aether',x,y,w*1.17,w*1.17,a*.93,0,0,0,'normal');
 f.draw('zodiac',x,y,w,w,a,0xffffff,r*.62);
 f.draw('transmute',x,y,w*.75,w*.75,a,0xffffff,-r*1.36);
 f.draw('zodiac',x,y,w*.38,w*.38,a*.82,0xffdda3,r*2.1);
 if(txt){
  f.draw('glow',x,y,194,95,a,0x021520,0,'normal');
  f.draw(label(txt),x,y,151,46,a,0xffffff,0,'normal');
 }
}
function reaction(f){
 let {targets,t,ctx,W,H}=f,x=W/2,y=H/2,p=ctx.from||{x:W*.21,y:H*.94};
 let v=out(seg(t,.12,.72)),a=pulse(t,0,.32,1.65,2.35),m=out(seg(t,.42,1.01)),b=pulse(t,.51,.75,1.56,2.08);
 f.dim(.73*a);
 const cash=seg(t,.16,.51);
 f.draw(ctx.discard||'plain',p.x+v*15,p.y-74*v,30*(1-cash)+18*Math.sin(cash*3.14),42*(1-cash)+21*Math.sin(cash*3.14),1-cash,0xffffff,-.18+v,'normal');
 f.beam('mercury',p.x+v*15,p.y-74*v,mix(p.x,x,v),mix(p.y,y,v),97,pulse(t,.04,.23,.52,.89),0,0,'normal');
 for(let i=0;i<f.n(37);i++){
  let u=seg(t,.08+R(i)*.31,.72+R(i)*.23),d=R(i+4)*11+2;
  f.particle('dot',mix(p.x,x,u)+Math.sin(9*u+i)*21,mix(p.y,y,u),d,d*1.6,Math.sin(Math.PI*u),gem[i%4],.29)
 }
 f.floor(x,y,teal,a*m);
 glyph(f,x,y,342*m,b,t>.85?ctx.faction||'行動派':'');
 let l=out(seg(t,1.11,1.34)),cast=pulse(t,1.08,1.22,1.46,1.69),cr=pulse(t,1.32,1.5,1.61,1.74);
 if(!targets.length){
  f.ring(x,y,390*l,390*l,teal,(1-l)*m);
  f.burst(x,y,seg(t,1.44,2.33),49,gem,122,'dot',77,3);return
 }
 for(let i=0;i<targets.length;i++){
  let q=targets[i],xx=q.x,yy=q.y-13;
  let v=seg(t,1.59,2.34),num=Math.min(24,Math.floor(137/targets.length));
  f.actor(q,xx,q.y,1,1-seg(t,1.45,1.63),0,t>1.36?0x7ae9d5:0xffffff);
  f.floor(xx,yy+39,teal,cast,124);
  f.fx('crystal',xx,yy,97,149,cr,0,3*i,0,'normal');
  const d=Math.max(1,Math.hypot(xx-x,yy-y)),rr=Math.min(42,d*.67);
  f.beam('ray',x+rr*(xx-x)/d,y+rr*(yy-y)/d,mix(x,xx,l),mix(y,yy,l),51,cast*l);
  f.flare(xx,yy,112,ice,pulse(t,1.29,1.34,1.41,1.56)+pulse(t,1.56,1.61,1.64,1.82));
  f.burst(xx,yy,v,num,gem,104,'glass',109,208,.78,1.32,37*i);
  f.burst(xx,yy,v,num,gem,124,'line',27,85,.86,.63,23*i);
  f.ring(xx,yy,156*out(v),136*out(v),ice,(1-v)**3)
 }
 f.warp(x,y,337,cast*16);f.shake(5*pulse(t,1.31,1.34,1.38,1.53)+3*pulse(t,1.59,1.62,1.64,1.8))
}
function summon(f){
 let {self:q,t}=f,{x,y}=q,u=out(seg(t,.06,.77)),a=pulse(t,.01,.32,1.12,1.67),r=out(seg(t,.59,.99));
 f.dim(.67*a);f.floor(x,y+33,teal,a);
 glyph(f,x,y-63,282*u,a);
 f.draw('transmute',x,y+27,324*u,127*u,a);
 f.actor(q,x,y+44*(1-r),r,r);
 for(let i=0;i<6;i++){
  const h=i*TAU/6+t*2.61;
  f.draw('glass',x+Math.cos(h)*122*u,y-59+Math.sin(h)*117*u,19,42,a,0xffffff,h,'normal')
 }
 f.flare(x-27,y-51,115,ice,a*r);f.burst(x,y+23,seg(t,.6,1.68),86,gem,184,'dot',191,12,.5,1.42);
 f.shake(4*pulse(t,.54,.6,.64,.78))
}
function attack(f){
 let {self:s,t,targets}=f,q=targets[0]||s,{x,y}=q,a=pulse(t,0,.18,.61,1.02),b=out(seg(t,.19,.49));
 f.dim(.59*a);glyph(f,s.x,s.y-57,172,a);
 f.beam('ray',s.x,s.y-57,mix(s.x,x,b),mix(s.y-57,y,b),81,a);
 f.fx('crystal',x,y,114,163,pulse(t,.29,.42,.5,.59),0,0,0,'normal');
 f.flare(x,y-25,162,ice,b*a);f.burst(x,y,seg(t,.49,1.04),36,gem,144,'glass',93,178);
 f.floor(x,y+22,teal,a);f.shake(4*pulse(t,.44,.48,.5,.69))
}
F.register(7,{
 summon:{ms:1760,hit:600,pause:65,draw:summon,shots:[.22,.51,.78]},
 effect1:{ms:2450,hit:1340,pause:80,draw:reaction,shots:[.24,.64,.76]},
 attack:{ms:1130,hit:490,pause:70,draw:attack,shots:[.21,.47,.69]}
})
})(FWCARDFX);