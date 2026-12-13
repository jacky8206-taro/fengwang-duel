/* 既有場景的立體視角。取用主題已解析的原圖，沒有另一套主題或事件佇列。 */
window.FWHolo = (() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const game = $('game'), plane = $('plane'), stage = $('stage'), bg = $('bg');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const key = 'fwduel-camera';
  let mode = 1, running = false, raf = 0, updateStands, canPan;
  let x = 0, y = 0, tx = 0, ty = 0, last = 0, ready = false;
  try {
    const saved = localStorage.getItem(key);
    if (['0','1','2'].includes(saved)) mode = Number(saved);
  } catch {}
  const active = () => mode !== 0;
  const angle = (narrow,land) => mode === 2 ? (narrow && !land ? 20 : 29) : (narrow && !land ? 35 : 46);

  function layer(parent,cls) {
    const el=document.createElement('div');
    el.className=cls;
    el.setAttribute('aria-hidden','true');
    parent.appendChild(el);
    return el;
  }
  const room = layer(bg,'scene-room');
  bg.prepend(room);
  const world = layer(room,'scene-world');
  // 反投影背景到遠牆、地面、頂部和兩翼。每面共用原圖的 UV。
  // w 是相對於攝影機的逆距離，接縫兩端的 w 相同，移動視角時仍連續。
  const planes = [
    ['31% 31%,69% 31%,69% 69%,31% 69%',0,0],
    ['0 0,100% 0,69% 31%,31% 31%',0,-1],
    ['0 100%,31% 69%,69% 69%,100% 100%',0,1],
    ['0 0,31% 31%,31% 69%,0 100%',-1,0],
    ['100% 0,100% 100%,69% 69%,69% 31%',1,0]
  ].map(([clip,u,v])=>{
    const face = layer(world,'scene-face');
    face.style.clipPath='polygon('+clip+')';
    return {face,u,v};
  });
  function roomLayout(){
    const W=world.clientWidth, H=world.clientHeight;
    if(!W || !H) return;
    const f=Math.max(W,H)*1.2;
    room.style.perspective=f+'px';
    for(const {face,u,v} of planes){
      const a=u*2.05/W, b=v*2.05/H;
      const w=.69-(u||v ? .19*2.05 : 0);
      face.style.transform='matrix3d(1,0,'+f*a+','+a+',0,1,'+f*b+','+b+',0,0,1,0,0,0,'+f*(w-1)+','+w+')';
    }
  }
  // 牌台側壁與原盤面在同一個 preserve-3d 座標系中。
  const plinth=layer(plane,'scene-plinth');
  for(const face of ['front','back','left','right','bottom']) layer(plinth,'edge-'+face);
  function textures(){
    if(!active()) return;
    world.style.setProperty('--view-source',getComputedStyle(bg).backgroundImage);
    plinth.style.setProperty('--slab',getComputedStyle(plane).backgroundImage);
    const other=plane.querySelector('.oboard');
    plinth.style.setProperty('--other-slab',plane.hasAttribute('data-otheme') ? getComputedStyle(other).backgroundImage : 'var(--slab)');
    // 讀取原主題和對方半場的 CSS，保持兩邊的卡座各自獨立。
    for(const half of plane.querySelectorAll('.half')){
      for(const type of ['mz','sz']){
        const slot=half.querySelector('.zone.'+type);
        if(slot) half.style.setProperty('--pad-'+type,getComputedStyle(slot,'::before').backgroundImage);
      }
    }
  }
  function sync(){
    if(!active()) return;
    for(const slot of plane.querySelectorAll('.zone')){
      if(slot.querySelector('.pad-depth')) continue;
      if(slot.classList.contains('mz')) layer(slot,'scene-anchor');
      const foot=layer(slot,'pad-depth');
      layer(foot,'pad-slice');
    }
    for(const pile of plane.querySelectorAll('.pile:not(.empty)')){
      const count=Number(pile.querySelector('b')?.textContent)||0;
      pile.style.setProperty('--stack',Math.min(.32,count*.008).toFixed(3));
    }
    textures();
  }
  function resize(){
    if(!active() || !game.classList.contains('on')) return;
    roomLayout();
    sync();
    ready=true;
  }
  function draw(time){
    raf=0;
    if(!running || reduce.matches || document.hidden || !ready) return;
    if(time-last<30){raf=requestAnimationFrame(draw);return;}
    last=time;
    if(!canPan()) return;
    x+=(tx-x)*.18;y+=(ty-y)*.18;
    const finish=Math.abs(tx-x)+Math.abs(ty-y)<.005;
    if(finish){x=tx;y=ty;}
    // 場景背景以不同深度移動，玩家仍可直接點擊原生卡格。
    world.style.transform='translate3d('+(-x*13)+'px,'+(-y*8)+'px,0)';
    stage.style.setProperty('--eye-x',(50+x*13)+'%');
    stage.style.setProperty('--eye-y',(50+y*9)+'%');
    plane.style.setProperty('--yaw',(-x*3.4)+'deg');
    updateStands();
    if(!finish) raf=requestAnimationFrame(draw);
  }
  function aim(a,b){
    if(!running || reduce.matches || !canPan()) return;
    tx=a;ty=b;
    if(!raf) raf=requestAnimationFrame(draw);
  }
  function resetCamera(){
    cancelAnimationFrame(raf); raf=0;
    x=y=tx=ty=0;
    stage.style.removeProperty('--eye-x');
    stage.style.removeProperty('--eye-y');
    plane.style.removeProperty('--yaw');
    world.style.removeProperty('transform');
  }
  function init(layout,stands,canMove){
    updateStands=stands;canPan=canMove;
    const button=$('bHolo');
    function apply(){
      resetCamera();
      running=active() && game.classList.contains('on');
      ready=false;
      game.classList.toggle('depth-view',active());
      bg.classList.toggle('depth-view',running);
      button.textContent='視角：'+['原版','立體','俯視'][mode];
      if(running) resize();
    }
    button.onclick=()=>{
      mode=(mode+1)%3;
      try{localStorage.setItem(key,String(mode));}catch{}
      apply();layout();
    };
    new MutationObserver(()=>{
      if(running!==(active()&&game.classList.contains('on'))) apply();
    }).observe(game,{attributeFilter:['class']});
    new MutationObserver(textures).observe(plane,{attributeFilter:['data-otheme']});
    document.addEventListener('fwtheme',textures);
    game.addEventListener('pointermove',e=>{
      if(e.target.closest('button,.plate,.menu,.hand,#inspect,.ov,.sheetin,#logDrawer'))return;
      if(e.pointerType!=='mouse' && !e.buttons)return;
      aim(e.clientX/innerWidth*2-1,e.clientY/innerHeight*2-1);
    },{passive:true});
    game.addEventListener('pointerleave',()=>aim(0,0));
    game.addEventListener('pointerup',e=>{if(e.pointerType!=='mouse') aim(0,0);});
    reduce.addEventListener('change',()=>{resetCamera();layout();});
    apply();
  }
  return {active,angle,init,resize,sync};
})();
