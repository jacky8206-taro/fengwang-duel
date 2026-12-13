/* 封王決鬥 | Three.js 發動演出 */
(() => {
'use strict';
const T=window.THREE, TAU=Math.PI*2, {sin,cos,pow}=Math;
const sat=x=>Math.min(1,Math.max(0,x)), ease=x=>1-pow(1-sat(x),3);
let renderer, active, failed=false;
const images=new Map(),decodeLog=[];
function recordDecode(id,start,status){
  decodeLog.push({id,status,ms:Math.round(performance.now()-start)});
  if(decodeLog.length>64)decodeLog.shift();
}
function prepare(id){
  const src=DuelProfiles[id]?.art;
  if(!src||!T||failed||images.has(src)) return;
  const img=new Image();
  img.src=window.LocalDuelArt?.[src]||src;
  const start=performance.now();
  const ready=img.decode().then(()=>{recordDecode(id,start,'ready');return true},()=>{
    recordDecode(id,start,'error');
    if(images.get(src)?.img===img)images.delete(src);
    return false;
  });
  images.set(src,{img,ready});
  if(images.size>10)images.delete(images.keys().next().value);
}
function stop(){active?.();}
function init(){
  if(!renderer){
    renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'});
    renderer.domElement.addEventListener('webglcontextlost',()=>{failed=true;stop()});
    renderer.domElement.addEventListener('webglcontextrestored',()=>{failed=false});
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5,Math.sqrt(1650000/(innerWidth*innerHeight))));
  renderer.setSize(innerWidth,innerHeight,false);
}
function stamp(a,b,n,halo=false){
  const cv=document.createElement('canvas');
  cv.width=cv.height=halo?128:1024;
  const c=cv.getContext('2d');
  if(halo){
    const g=c.createRadialGradient(64,64,0,64,64,64);
    ['#ffffffff',a+'af',a+'39',a+'00'].forEach((v,i)=>g.addColorStop([0,.09,.34,1][i],v));
    c.fillStyle=g;c.fillRect(0,0,128,128);
  }else{
    c.translate(512,512);
    function line(points,w=2,color='#fff5cf'){
      c.beginPath();for(const [x,y] of points)c.lineTo(x,y);
      c.strokeStyle=color;c.lineWidth=w;c.stroke();
    }
    for(const r of [246,255,365,378,451,461,486]){
      c.beginPath();c.arc(0,0,r,0,TAU);c.lineWidth=r===461?7:2;c.strokeStyle=r%2?b:'#ffffff';c.stroke();
    }
    for(let j=0;j<120;j++){
      c.rotate(TAU/120);line([[0,466],[0,j%5?474:494]],j%5?2:5,a);
    }
    for(let j=0;j<n;j++){
      c.rotate(TAU/n);
      const v=TAU*2/n;
      line([[365*cos(v),365*sin(v)],[365,0],[365*cos(v),-365*sin(v)]],3,a);
      line([[295,0],[365,21],[422,0],[365,-21],[295,0]],4);
    }
    for(let j=0;j<36;j++){
      c.rotate(TAU/36);
      line([[-13,425],[0,394],[13,420],[0,437],[0,403]],3,j%3?b:'white');
      if(j%2)line([[-14,409],[16,409]]);
    }
  }
  if(!halo){
    const glowLayer=document.createElement('canvas');
    glowLayer.width=glowLayer.height=1024;
    const g=glowLayer.getContext('2d');
    g.shadowColor=a;g.shadowBlur=8;g.drawImage(cv,0,0);
    c.resetTransform();c.clearRect(0,0,1024,1024);c.drawImage(glowLayer,0,0);
  }
  const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;return tex;
}
function form(type){
  const s=new T.Shape();
  function poly(pts,shape=s){pts.forEach(([x,y],i)=>i?shape.lineTo(x,y):shape.moveTo(x,y));shape.closePath()}
  function hole(r,x=0,y=0){let h=new T.Path();h.absarc(x,y,r,0,TAU,true);s.holes.push(h)}
  function radial(n,r){poly(Array.from({length:n},(_,i)=>[cos(i*TAU/n)*r(i),sin(i*TAU/n)*r(i)]))}
  switch(type){
    case 'gear':radial(44,i=>i%4<2?1:.76);hole(.38);break;
    case 'heart':poly(Array.from({length:64},(_,i)=>{let t=i*TAU/64;return [pow(sin(t),3),(13*cos(t)-5*cos(2*t)-2*cos(3*t)-cos(4*t))/16]}));break;
    case 'page':poly([[-.6,-.9],[.6,-.9],[.6,.6],[.3,.9],[-.6,.9]]);break;
    case 'coin':radial(32,()=>1);hole(.22);break;
    case 'hex':radial(6,()=>1);hole(.7);break;
    case 'clock':radial(40,()=>1);hole(.79);for(let i=0;i<12;i++)hole(.046,.9*cos(i*TAU/12),.9*sin(i*TAU/12));break;
    case 'stop':radial(8,()=>1);break;
    case 'star':radial(10,i=>i%2?.43:1);break;
    case 'hammer':poly([[-.12,-1],[.12,-1],[.12,.4],[.74,.4],[.74,1],[-.74,1],[-.74,.4],[-.12,.4]]);break;
    case 'wrench':poly([[-.15,-1],[.15,-1],[.15,.3],[.52,.58],[.48,1],[.23,.61],[-.23,.61],[-.48,1],[-.52,.58],[-.15,.3]]);break;
    case 'blade':poly([[0,1.6],[.19,.98],[.16,-.55],[.44,-.55],[.44,-.68],[.09,-.7],[.09,-1.1],[-.09,-1.1],[-.09,-.7],[-.44,-.68],[-.44,-.55],[-.16,-.55],[-.19,.98]]);break;
    case 'skull':radial(12,i=>i===9?.72:1);hole(.21,-.37,.14);hole(.21,.37,.14);break;
    case 'drop':s.moveTo(0,1.4);s.bezierCurveTo(-2,-1.5,2,-1.5,0,1.4);break;
    case 'shard':return new T.TetrahedronGeometry(1).scale(.45,1.8,.6);
    default:return new T.OctahedronGeometry(1);
  }
  return new T.ExtrudeGeometry(s,{depth:.14,bevelThickness:.04,bevelSize:.035,bevelSegments:1,curveSegments:12}).center();
}
function build(scene,p,img,opp){
  const {id,a,b,motion:m,prop}=p, monster=FW.D[id].kind==='m';
  let seed=id*193;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const glow=stamp(a,b,0,true),seal=stamp(a,b,6+id%5);
  const updates=[],add=(obj,fn)=>{scene.add(obj);if(fn)updates.push(fn);return obj};
  const light=new T.DirectionalLight(0xfff6de,2.5);light.position.set(-3,5,4);add(light);
  add(new T.HemisphereLight(0xfffaff,a,.85));
  const rim=new T.PointLight(b,34);rim.position.set(2,-2,2);add(rim);
  function plane(map,w,h,z,additive=true){
    const obj=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,blending:additive?T.AdditiveBlending:T.NormalBlending}));
    obj.position.z=z;obj.renderOrder=additive?(z>0?4:0):2;return add(obj);
  }
  const sun=plane(glow,14,14,-3),flash=plane(glow,16,16,2),flare=plane(glow,24,.48,2.1);
  const back=plane(seal,9,9,-2.2),floor=plane(seal,8.8,8.8,0);
  floor.rotation.x=-1.21;floor.position.y=-2.03;
  const tex=new T.Texture(img);tex.colorSpace=T.SRGBColorSpace;tex.needsUpdate=true;
  const h=monster?5.45:6.45;
  const hero=plane(tex,h*img.naturalWidth/img.naturalHeight,h,0,false);
  hero.material.alphaTest=.015;
  const wave=plane(seal,6,6,.6);wave.rotation.x=-1.12;wave.position.y=-1.7;
  // Curved trails have world-space width and depth. Separate strips trace the core and luminous rim.
  function ribbon(path,color,width,alpha,start=0,end=1){
    const pos=[],uv=[],idx=[],N=path.length-1;
    path.forEach(([x,y,z],i)=>{
      const [x1,y1]=path[Math.max(0,i-1)],[x2,y2]=path[Math.min(N,i+1)];
      const k=width*Math.sqrt(Math.max(0,sin(Math.PI*i/N)))/(Math.hypot(x2-x1,y2-y1)||1);
      for(let s of [-k,k])pos.push(x+s*(y2-y1),y-s*(x2-x1),z);
      uv.push(0,i/N,1,i/N);const j=i*2;if(i)idx.push(j-2,j-1,j,j-1,j,j+1);
    });
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    const mesh=new T.Mesh(g,new T.MeshBasicMaterial({color,blending:T.AdditiveBlending,transparent:true,side:T.DoubleSide,depthWrite:false,forceSinglePass:true}));
    mesh.material.onBeforeCompile=shader=>{
      shader.vertexShader='varying float edge;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nedge=uv.x;');
      shader.fragmentShader='varying float edge;\n'+shader.fragmentShader.replace('#include <opaque_fragment>', 'diffuseColor.a *= pow(max(0.,1.-abs(edge*2.-1.)),2.);\n#include <opaque_fragment>');
    };
    mesh.renderOrder=monster?1:3;
    add(mesh,(t,q)=>{
      const f=sat((t-start)/(end-start));
      g.setDrawRange(6*Math.floor(N*sat((f-.58)*2.38)),6*Math.floor(N*sat(f*3.5)));
      mesh.material.opacity=alpha*sat((1-f)*3);
      mesh.visible=f>0&&f<1;
    });
  }
  function beam(path,c,w=.035,s=.16,e=.83){
    ribbon(path,c,w*8,.32,s,e);ribbon(path,c,w*2.1,.84,s,e);ribbon(path,'#fffbea',w*.66,1,s,e);
  }
  const curve=fn=>Array.from({length:85},(_,i)=>fn(i/84));
  const dir=opp?-1:1;
  if(m==='storm'){
    for(let j=0;j<7;j++){
      const x=(j-3)*1.48,start=.12+rand()*.24;
      const branch=Array.from({length:24},(_,i)=>[x*(1-i/34)+(rand()-.5)*.85,6-i*.35,j%2?-.4:1]);
      beam(branch,j%2?a:b,.055,start,start+.37);
      beam(branch.slice(11).map(([u,v,z],i)=>[u+(j%2?1:-1)*i*.19,v+i*.13,z]),a,.018,start+.06,start+.31);
    }
  }else if(m==='bear'||m==='bull'){
    for(let j=-1;j<=1;j++)beam(Array.from({length:13},(_,i)=>[i-6,(m==='bear'?-1:1)*(i*.46-2.8+(i%2)*1.17)+j*.61,j*.7]),j?a:b,.065,.08+.06*(j+1),.88);
  }else if(['dash','sweep','slam','rise','rain','crown','burst'].includes(m)){
    for(let j=0;j<12;j++){
      const r=rand()*TAU,l=rand()*10-5;
      beam(curve(u=>{
        const v=u*14-7;
        if(m==='burst')return [u*9*cos(r),u*9*sin(r),u*3];
        if(m==='dash'||m==='sweep')return [v*dir,l*.62+v*(m==='dash'?.16:.52)+u*u*1.8-1,sin(r)*1.6];
        return [l+v*(m==='rain'?.25:0),v*(m==='rise'||m==='crown'?1:-1),sin(r)*1.6];
      }),j%2?a:b,j%3?.018:.073,.04+j*.024,.53+j*.024);
    }
  }else{
    for(let j=0;j<6;j++)beam(curve(u=>{
      let r=u*TAU*1.34+j*2.4,rad=2.2+j*.33;
      if(m==='tornado'||m==='steam'||m==='brew')return [cos(r)*(.7+u*3.9),u*7-3.4,sin(r)*2];
      if(m==='twin')return [(j%2?1:-1)*(2.25+cos(r)*2.1),sin(r)*2.7,sin(r)*1.8];
      if(m==='pit'||m==='vortex')rad*=1.55-1.4*u;
      return [cos(r)*rad,sin(r)*rad*(m==='tide'?.36:1),sin(r+j)*1.3];
    }),j%2?a:b,.035+j*.009,.03+j*.046,.66+j*.052);
  }
  // A single instanced draw for the flying objects, a second one for hot fragments.
  const dummy=new T.Object3D();
  function swarm(count,dust){
    const mesh=new T.InstancedMesh(dust?new T.OctahedronGeometry(1):form(prop),
      dust?new T.MeshBasicMaterial({transparent:true,blending:T.AdditiveBlending,depthWrite:false}):
      new T.MeshPhongMaterial({specular:0xfff6e4,shininess:18,emissive:a,emissiveIntensity:.19,transparent:true}),count);
    mesh.frustumCulled=false;mesh.renderOrder=dust?5:1;
    const list=Array.from({length:count},(_,i)=>{
      mesh.setColorAt(i,new T.Color(i%4===0?'#fff6d9':i%2?a:b));
      return [TAU*i/count,rand(),rand(),rand()];
    });
    add(mesh,(t,q)=>{
      mesh.material.opacity=sat(t*7)*sat((1-t)*5);
      list.forEach(([r,u,v,w],i)=>{
        let angle=r+dir*(t*1.8+q*.5),radius=2.45+u*1.95+q*.65;
        let x,y,z,size=.13+v*.34;
        if(dust){
          angle=r;radius=(1-sat(t/.32))*(3+u*8)+(.35+q*(3+u*10));
          x=radius*cos(r);y=radius*sin(r)-q*q*.8;z=w*5-2;
          size=.009+v*.035;
          dummy.rotation.set(0,0,r);
        }else{
          z=sin(angle*3)*1.7;
          if(m==='vortex'||m==='pit')radius*=1.6-1.32*t;
          if(m==='lock'||m==='ward'){radius=3.25-.62*q;angle=r+t*.37;z=.8}
          x=radius*cos(angle);y=radius*sin(angle)*.81;
          if(['rain','bear','rise','steam','bull','storm','slam'].includes(m)){
            x=(u-.5)*11;y=(((w+t*.91)%1)*10-5)*(['rise','bull','steam'].includes(m)?1:-1);
            if(m==='slam'&&i<2){x=(i?1:-1)*2.4;y=6-7.1*ease((t-.1)/.26);size=.98;z=1}
          }
          if(m==='dash'||m==='sweep'){x=dir*((u+t*1.4)%1-.5)*15;y=(w-.5)*6+x*.23}
          if(m==='burst'){x*=q*1.7;y*=q*1.7;z*=q*2}
          if(m==='crown'){angle=(i/count-.5)*3.6;x=3.35*sin(angle);y=3.35*cos(angle)-.3;z=-.7}
          dummy.rotation.set(sin(r+t*6)*.72,cos(t*5+r)*.9,prop==='gear'?r+t*(i%2?4:-4):m==='crown'?-angle:m==='slam'?Math.PI:r+t*3);
        }
        dummy.position.set(x,y,z);dummy.scale.set(size*(dust?2+5*u:1),size,size);
        dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);
      });mesh.instanceMatrix.needsUpdate=true;
    });
  }
  swarm(prop==='gear'?12:18,false);swarm(340,true);
  return (t,q,hit)=>{
    const enter=ease(t/.34);
    hero.scale.setScalar((.16+.84*enter)*(1+.07*hit-.06*q));
    hero.rotation.y=dir*((1-enter)*1.4+.13*sin(t*6));
    hero.position.y=(monster?.46:.15)-(1-enter)*1.3+.08*sin(t*8);
    hero.material.opacity=sat(t*6);hero.material.color.setScalar(1+hit*1.35);
    back.rotation.z=dir*(t*.55+q*.49);back.rotation.y=.32*sin(t*5);
    back.material.opacity=.37*enter;floor.material.opacity=.97;
    floor.rotation.z=-dir*(t*1.5+q);floor.scale.setScalar(.28+.72*ease(t*5));
    sun.material.opacity=.78;flare.material.opacity=flash.material.opacity=hit;
    wave.scale.setScalar(.2+q*2.6);wave.material.opacity=(t>.34?1-q:0);
    for(const fn of updates)fn(t,q);
  };
}
function play(id,{opp=false,who='',desc='',k='act',big=false,special=false,ms=1450,sound=()=>{},shake=()=>{}}={}){
  stop();
  const p=DuelProfiles[id],card=FW.D[id];
  if(!p||!T||failed)return Promise.resolve(false);
  prepare(id);
  const {img,ready}=images.get(p.art);
  return new Promise(resolve=>{
    const root=document.createElement('div'),scene=new T.Scene();
    const camera=new T.PerspectiveCamera(42,innerWidth/innerHeight,.1,90);
    let raf,ended=false,timer;
    function finish(ok=true){
      if(ended)return;ended=true;cancelAnimationFrame(raf);clearTimeout(timer);root.remove();
      scene.traverse(o=>{
        if(o.isInstancedMesh)o.dispose();
        o.geometry?.dispose();o.material?.map?.dispose();o.material?.dispose();
      });
      renderer?.renderLists.dispose();active=null;resolve(ok);
    }
    active=finish;
    function abort(e){console.warn('3D 演出已降級',e);finish(false)}
    function start(){
      if(ended)return;
      clearTimeout(timer);
      try{
        init();
        const draw=build(scene,p,img,opp),canvas=renderer.domElement;
        const showAce=k==='sum'&&big&&window.Legend?.aces.has(id);
        const entrance=showAce?Legend.arrival(scene,id,form):null;
        root.className='duelScene'+(showAce?' ace23':'');
        root.style.setProperty('--a',p.a);root.style.setProperty('--b',p.b);
        const label=k==='flip'?'反轉':k==='sum'?(special?'特殊出勤':'出勤'):({m:'同仁效果',t:'陷阱發動',s:'魔法發動'})[card.kind];
        root.innerHTML='<div class="duelCaption"><small></small><strong></strong><p></p></div>';
        root.querySelector('small').textContent=(who||(opp?'對手':'我方'))+'　◆　'+label;
        root.querySelector('strong').textContent=card.name;
        const dp=root.querySelector('p');
        if(desc){dp.textContent=desc.replace(/\n+/g,'　');}else{dp.remove();}
        if(showAce){
          const line=document.createElement('aside');line.className='aceLine';
          line.textContent='「'+Legend.skills[id].quote+'」';root.append(line);
          sound('summon_big',{rate:.9});
        }
        root.prepend(canvas);document.body.append(root);
        let origin,hitOnce=false;
        function frame(now){
          if(ended)return;
          try{
            origin??=now;
            const t=sat((now-origin)/ms);
            if(t>=1)return finish();
            if(t>=.34&&!hitOnce){
              hitOnce=true;
              sound(['ward','lock'].includes(p.motion)?'block':p.motion==='burst'?'destroy':'impact',{vol:big?.92:.66,rate:big?.76:.94});
              // Camera kick belongs only to this full-screen scene.
            }
            const phase=t<.34?t:t<.399?.34:.34+(t-.399)*.66/.601;
            const q=ease((phase-.34)/.59),hit=t<.34?0:Math.exp(-16*(t-.34));
            const kick=hit*(big?.26:.155);
            camera.position.set(sin(t*236)*kick,cos(t*177)*kick-.22,
              (12.6-2.05*ease(t/.34)+q*.95-hit*.92)*Math.max(1,.86/camera.aspect));
            camera.rotation.z=(opp?-1:1)*(.11*(1-ease(t/.34))+kick*.14*sin(t*138));
            root.style.opacity=Math.min(sat(t*10),sat((1-t)*6));
            root.querySelector('.duelCaption').style.opacity=sat((t-.22)*7);
            entrance?.(phase,hit);draw(phase,q,hit);renderer.render(scene,camera);
            raf=requestAnimationFrame(frame);
          }catch(e){abort(e)}
        }
        raf=requestAnimationFrame(frame);
        timer=setTimeout(finish,ms+1200);
      }catch(e){failed=true;abort(e)}
    }
    const waiting=performance.now();
    timer=setTimeout(()=>{recordDecode(id,waiting,'timeout');finish(false)},600);
    if(img.complete&&img.naturalWidth)start();
    else ready.then(ok=>{if(!ended){if(ok)start();else finish(false)}});
  });
}
/* 攻擊與終結共用發動演出的 WebGL context，落點由戰鬥動畫通知。 */
function attack(id,from,to,{av=0,blocked=false,final=false,ms=420,auto=false,sound=()=>{}}={}){
  if(!T||failed||!window.Legend||!Legend.skills[id])return null;
  stop();
  const root=document.createElement('div'),scene=new T.Scene();
  let raf,timeout,ended=false,impactAt=null,resolve;
  const done=new Promise(r=>resolve=r);
  function finish(){
    if(ended)return;
    ended=true;cancelAnimationFrame(raf);clearTimeout(timeout);root.remove();
    scene.traverse(o=>{if(o.isInstancedMesh)o.dispose();o.geometry?.dispose();o.material?.dispose()});
    renderer?.renderLists.dispose();active=null;resolve();
  }
  active=finish;
  try{
    init();
    const fx=Legend.strike(scene,from,to,id,av,form,blocked,final);
    const start=performance.now(),span=final?980:Math.max(310,ms*1.15);
    root.className='strike23'+(final?' terminal23':'');
    root.style.setProperty('--tone',DuelProfiles[id]?.a||'#ffb323');
    const title=document.createElement('div');title.className='strikeTitle';
    const main=document.createElement('strong'),note=document.createElement('small');
    note.textContent=final?'FINAL IMPACT':(FW.D[id]?.name||'')+'　／　ATK '+av;
    main.textContent=final?'決勝一擊':Legend.skills[id].name;
    title.append(note,main);root.append(renderer.domElement,title);document.body.append(root);
    function hit(){
      if(ended||impactAt!==null)return;
      impactAt=performance.now();if(auto)sound('impact');
    }
    function frame(now){
      if(ended)return;
      try{
        if(final||(auto&&now-start>=ms))hit();
        const q=impactAt===null?0:sat((now-impactAt)/span);
        if(q===1)return finish();
        const u=impactAt===null?sat((now-start)/ms):1;
        fx.draw(u,q);root.style.opacity=String(sat((1-q)*3));renderer.render(scene,fx.camera);
        raf=requestAnimationFrame(frame);
      }catch(err){console.warn('攻擊演出已略過',err);finish()}
    }
    if(auto)sound('dash');
    raf=requestAnimationFrame(frame);timeout=setTimeout(finish,ms+span+1500);
    return {hit,done,stop:finish};
  }catch(err){console.warn('攻擊演出降級',err);finish();return null}
}
window.Cinematic={prepare,play,stop,attack,decodeStats:()=>decodeLog.map(x=>({...x}))};
})();
