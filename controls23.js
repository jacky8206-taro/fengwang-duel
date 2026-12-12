/* 拖曳只提交目前提示提供的選項。位置和攻擊對象交給後續提示再次驗證。 */
window.Control23=(()=>{
'use strict';
const $=s=>document.querySelector(s),game=$('#game'),gear=$('#gearMenu');
let api,drag=null,popup=null,pending=null,ignore=null,chain=0,enabled=true;
try{enabled=localStorage.getItem('fw23-drag')!=='off'}catch{}
const chainNames=['全部詢問','自動','略過本回合'];
function labels(){
 $('#aceMode23').textContent='王牌演出：'+Legend.mode();
 $('#chainMode23').textContent='連鎖回應：'+chainNames[chain];
 $('#dragMode23').textContent='拖曳操作：'+(enabled?'開':'關');
 game.classList.toggle('dragEnabled23',enabled);
}
$('#aceMode23').onclick=()=>{Legend.cycle();labels()};
$('#dragMode23').onclick=()=>{enabled=!enabled;try{localStorage.setItem('fw23-drag',enabled?'on':'off')}catch{}labels()};
$('#chainMode23').onclick=()=>{
 chain=(chain+1)%3;labels();
 api.toast(['每次可選連鎖皆詢問','略過空檔與自己的連鎖，保留對手行動回應','本回合略過可選連鎖，下回合恢復詢問'][chain]);
};
labels();
function endTurn(){if(chain===2){chain=0;labels()}pending=null}
function pass(r){
 return r.kind==='response'&&r.opts?.some(o=>o.id==='pass')&&
   (chain===2||chain===1&&(r.lastP===api.me()||r.lastP===-1&&r.ctx==='open'));
}
function next(r){
 if(!pending)return;
 const p=pending;
 if(r.kind==='idle'||r.kind==='response'){pending=null;return}
 if(r.kind==='zone'){
   pending=null;
   if(r.card===p.i&&r.loc===p.loc&&r.opts.some(o=>o.id===p.slot))return p.slot;
 }
 if(r.tag==='atktarget'){
   pending=null;
   if(r.atkU===p.uid&&r.opts.some(o=>o.id===p.target))return p.target;
 }
}
const center=el=>{const r=el.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}};
function dismiss(){popup?.remove();popup=null}
function cancel(){
 if(!drag)return;
 const d=drag;drag=null;
 if(d.el.hasPointerCapture?.(d.pid))d.el.releasePointerCapture(d.pid);
 d.fx?.remove();d.el.classList.remove('held23');
 for(const e of d.targets)e.classList.remove('legal23','chosen23');
}
function reset(){cancel();dismiss();pending=null;ignore=null;chain=0;labels();Legend.reset()}
function start(e){
 if(popup&&!popup.contains(e.target)){dismiss();return}
 if(!enabled||drag||!e.isPrimary||e.button!==0||!api)return;
 const el=e.target.closest('#h0 [data-hand],#m0 .card[data-u]'),prompt=api.prompt();
 if(!el||!prompt||prompt.kind!=='idle')return;
 const hand=!!el.dataset.hand,uid=+el.dataset.u,i=+el.dataset.i;
 const loc=FW.D[i]?.kind==='m'?'mz':'sz';
 const allowed=hand?(loc==='mz'?['ns','ts','ss','ssh','mset','tset']:['act','sset']):['atk'];
 const options=prompt.opts.filter(o=>o.u===uid&&allowed.includes(o.k));
 if(!options.length)return;
 let targets;
 if(hand)targets=[...document.querySelectorAll((loc==='mz'?'#m0':'#s0')+' .zone')].filter(z=>!z.querySelector('.card'));
 else{
   targets=[...document.querySelectorAll('#m1 .zone')].filter(z=>z.querySelector('.card'));
   if(!targets.length)targets=[$('#plate1')];
 }
 if(!targets.length)return;
 if(!hand&&targets.length>1){
   const filtered=targets.filter(t=>{const m=t.querySelector('.card');return m.classList.contains('fd')||FW.D[m.dataset.i]?.fx!=='commander'});
   if(filtered.length)targets=filtered;
 }
 drag={el,uid,i,hand,prompt,loc,targets,options,pid:e.pointerId,x:e.clientX,y:e.clientY,src:center(el)};
}
function move(e){
 const d=drag;if(!d||d.pid!==e.pointerId)return;
 if(!d.el.isConnected||api.prompt()!==d.prompt){cancel();return}
 if(!d.fx){
   if(Math.hypot(e.clientX-d.x,e.clientY-d.y)<(e.pointerType==='touch'?13:8))return;
   api.close();gear.hidden=true;
   d.el.setPointerCapture(e.pointerId);
   d.fx=document.createElement('div');d.fx.className='guide23';
   d.fx.innerHTML='<div class="wire23"></div><div class="ghost23"></div><span></span>';
   document.body.appendChild(d.fx);
   d.el.classList.add('held23');
   d.targets.forEach(t=>t.classList.add('legal23'));
   const ghost=d.fx.children[1];ghost.hidden=!d.hand;ghost.style.backgroundImage=d.el.style.backgroundImage;
 }
 e.preventDefault();
 const {x,y}=d.src,dx=e.clientX-x,dy=e.clientY-y;
 const target=d.targets.find(t=>{const r=t.getBoundingClientRect();return e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom});
 if(target!==d.target){d.target?.classList.remove('chosen23');target?.classList.add('chosen23');if(target)api.haptic(6);d.target=target}
 const [line,ghost,tip]=d.fx.children;
 Object.assign(line.style,{left:x+'px',top:y+'px',width:Math.hypot(dx,dy)+'px',transform:'rotate('+Math.atan2(dy,dx)+'rad)'});
 Object.assign(ghost.style,{left:e.clientX+'px',top:e.clientY+'px'});
 const label=d.hand?(d.loc==='mz'?'同仁區':'魔陷區'):d.targets[0].id==='plate1'?'對手生命值':'攻擊對象';
 tip.textContent=target?(d.hand?(d.options.length>1?'放開選擇操作':d.options[0].label):'放開攻擊'):'拖至'+label+'，區外放開取消';
 tip.style.top=(e.clientY>innerHeight/2?'14%':'78%');
}
function release(e){
 const d=drag;if(!d||d.pid!==e.pointerId)return;
 if(!d.fx){cancel();return}
 move(e);if(!drag)return;
 e.preventDefault();ignore={x:e.clientX,y:e.clientY,until:performance.now()+450};
 const t=d.target;cancel();
 if(!t||api.prompt()!==d.prompt)return;
 function submit(o){
   dismiss();
   if(api.prompt()!==d.prompt||!d.prompt.opts.includes(o))return;
   pending={uid:d.uid,i:d.i,loc:d.loc,slot:+t.dataset.zi,target:+t.querySelector('.card')?.dataset.u};
   api.choose(o.id,d.el);
 }
 if(d.options.length===1)return submit(d.options[0]);
 popup=document.createElement('div');popup.className='choice23';popup.setAttribute('role','dialog');popup.setAttribute('aria-label','選擇出牌方式');
 const h=document.createElement('b');h.textContent=FW.D[d.i].name;popup.append(h);
 for(const o of [...d.options,null]){
   const btn=document.createElement('button');btn.textContent=o?o.label:'取消';btn.onclick=()=>o?submit(o):dismiss();popup.append(btn);
 }
 document.body.append(popup);
 const a=center(t);
 popup.style.left=Math.max(8,Math.min(innerWidth-popup.offsetWidth-8,a.x-popup.offsetWidth/2))+'px';
 popup.style.top=Math.max(8,Math.min(innerHeight-popup.offsetHeight-8,a.y-popup.offsetHeight/2))+'px';
 popup.querySelector('button').focus({preventScroll:true});
}
window.addEventListener('click',e=>{
 if(ignore&&performance.now()<ignore.until&&Math.hypot(e.clientX-ignore.x,e.clientY-ignore.y)<8&&e.detail){e.stopImmediatePropagation();e.preventDefault()}
 ignore=null;
},true);
window.addEventListener('pointerdown',e=>{ignore=null;start(e)},true);
window.addEventListener('pointermove',move,{capture:true,passive:false});
window.addEventListener('pointerup',release,true);
window.addEventListener('pointercancel',cancel,true);
window.addEventListener('keydown',e=>{if(e.key==='Escape'){cancel();dismiss()}},true);
for(const ev of ['blur','resize','pagehide'])window.addEventListener(ev,()=>{cancel();dismiss()});
function decorate(el,e,mine){
 const s=document.createElement('span');s.className='chainName23';s.textContent=(mine?'我方':'對方')+' · '+(FW.D[e.i]?.name||'效果');el.append(s);
 el.dataset.order=e.n;
}
function resolving(n){
 for(const item of document.querySelectorAll('#chainStack .cl')){
   item.classList.toggle('solving23',Number(item.dataset.order)===n);
 }
}
return {bind:hooks=>{api=hooks},pass,next,reset,endTurn,decorate,resolving,dismiss};
})();
