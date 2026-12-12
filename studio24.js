window.Arcade24=(()=>{
 const {D,CARD_IDS:ids,validDeck}=FW;
 const mix=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const k=Math.floor(Math.random()*(i+1));[a[k],a[i]]=[a[i],a[k]]}return a};
 const low=i=>D[i].kind==='m'&&D[i].lvl<=4;
 const pct=n=>(100*n).toFixed(1)+'%';
 const $=s=>document.querySelector(s);
 const options=(el,list)=>el.replaceChildren(...list.map((t,k)=>new Option(t,k)));
 function pool(){
   return [...FW.AI_DECKS.map((cards,i)=>({name:FW.AI_DECK_NAMES[i],cards})),...FWDECK.list().filter(d=>validDeck(d.cards))];
 }
 function choices(deck,one=false,type=''){
   const count={};for(const i of deck)count[D[i].name]=(count[D[i].name]||0)+1;
   const legal=mix(ids.filter(i=>(count[D[i].name]||0)<(one?1:FW.maxCopies(i))));
   const slot=deck.length%10;
   const suit=i=>slot<4?low(i):slot===4?D[i].kind==='m'&&!low(i):D[i].kind===(slot<8?'s':'t');
   const rank=i=>(type&&slot<5&&D[i].type===type?4:0)+(suit(i)?2:0)+(slot<5&&D[i].kind==='m'?1:0);
   return legal.sort((a,b)=>rank(b)-rank(a)).slice(0,3);
 }
 function build(one,type,deck=[]){while(deck.length<40)deck.push(choices(deck,one,type)[0]);return deck}
 const modes=[
 ['random','隨機對決','雙方各抽一副新牌組，配置 20 同仁、12 魔法、8 陷阱。'],
 ['draft','三選一輪抽','每輪挑一張，組成 40 張牌挑戰隨機電腦。可隨時自動補齊。'],
 ['overtime','加班地獄','使用出戰牌組。雙方每回合抽 2 張，可通常出勤 2 次，回合結束時自己受到 500 傷害。'],
 ['mirror','鏡像對決','電腦複製你的出戰牌組，各自洗牌。'],
 ['faction','派系爭霸','優先加入指定派系的同仁，不足 20 位時由其他派系補齊。'],
 ['single','單卡限定','雙方各隨機組成 40 張牌，每個卡名限一張。'],
 ['raid','雙人討伐','兩人同機輪流出戰，A 使用出戰牌組，B 自選。手牌與牌庫獨立，場地、休假區與 8000 LP 共用。對手為 14000 LP 困難電腦。']
 ];
 function launch(fun){
   if(!validDeck(fun.player)||!validDeck(fun.enemy))return FWUI.toast('牌組不符合規則');
   Hall24.close();start24(fun);
 }
 function mount(root){
   root.innerHTML='<select aria-label="娛樂模式"></select><div></div><div class="grid24"></div><button class="btn big">開始挑戰</button><small>本機對戰，不計入戰績</small>';
   const [mode,desc,extra,go]=root.children;
   options(mode,modes.map(m=>m[1]));
   function setup(){
     const [kind,label,help]=modes[mode.value];desc.textContent=help;extra.replaceChildren();
     go.textContent=kind==='draft'?'開始選牌':'開始挑戰';go.hidden=false;
     const select=(title,list,n=0)=>{
       const row=document.createElement('label'),el=document.createElement('select');
       row.textContent=title;options(el,list);el.selectedIndex=n;row.append(el);extra.append(row);return el;
     };
     const decks=pool(),types=FW.TYPES.filter(t=>ids.some(i=>D[i].type===t));
     let a,b;
     if(kind==='faction'){a=select('我方',types);b=select('對手',types,1)}
     if(kind==='raid')b=select('搭檔 B',decks.map(d=>d.name),1);
     go.onclick=()=>{
       const active=FWDECK.active(),fun={kind,label,player:active,enemy:decks[0].cards};
       if(kind==='mirror')fun.enemy=active.slice();
       if(kind==='raid'){fun.partner=decks[b.value].cards;fun.enemy=FW.AI_DECKS[3];fun.first=0}
       if(['random','single','faction'].includes(kind)){
         fun.player=build(kind==='single',types[a?.value]);fun.enemy=build(kind==='single',types[b?.value]);
       }
       if(kind!=='draft')return launch(fun);
       go.hidden=true;fun.player=[];fun.enemy=build();
       function round(){
         const d=fun.player;
         desc.textContent='已選 '+d.length+' / 40　'+summary(d);
         extra.innerHTML='<div class="pick24"></div><button class="btn teal"></button><button class="btn dark">重新選牌</button>';
         const [grid,auto,restart]=extra.children;restart.onclick=setup;
         auto.textContent=d.length===40?'開始挑戰':'自動補滿 40 張';
         auto.onclick=()=>{if(d.length===40)return launch(fun);build(false,'',d);round()};
         if(d.length===40)return;
         for(const i of choices(d)){
           const btn=document.createElement('button');btn.innerHTML='<img alt="" src="'+FWUI.IMG(i)+'">'+D[i].name;
           btn.onclick=()=>{d.push(i);round()};grid.append(btn);
         }
       }
       round();
     };
   }
   mode.onchange=setup;setup();
   document.querySelector('[data-choice=fun]').addEventListener('click',()=>{if(!go.hidden)setup()});
 }
 function summary(deck){
   const n=deck.length,l=deck.filter(low).length;
   return '低星 '+l+' 張　起手有低星 '+pct(1-miss(n,l,5));
 }
 function miss(n,k,t){let r=1;for(let j=0;j<Math.min(t,n);j++)r*=Math.max(0,n-k-j)/(n-j);return r}
 function lab(deck,dirty,showHand){
   $('#lab24')?.remove();
   const box=document.createElement('div');box.id='lab24';$('#dkTestHand').after(box);
   box.innerHTML='<div class="row24"><select aria-label="試抽張數"></select><button class="btn xs teal">固定這手的牌</button></div><div class="row24 pins"></div><div class="row24 keys"><select aria-label="關鍵卡 A"></select><select aria-label="關鍵卡 B"></select></div><div></div><details><summary>牌組分布與建議</summary><div></div></details><div class="row24"><select aria-label="先後攻"></select><select aria-label="練習對手"></select><button class="btn xs">帶牌練習</button></div>';
   const [row,pins,keys,stat,detail,start]=box.children,[size,pin]=row.children,[a,b]=keys.children,[order,enemy,go]=start.children;
   const names=[...new Set(deck.map(i=>D[i].name))],decks=pool();
   options(size,['起手 5 張','含首抽 6 張']);options(a,names);options(b,names);b.selectedIndex=Math.min(1,names.length-1);
   options(order,['先攻','後攻']);options(enemy,decks.map(d=>d.name));
   const mons=deck.filter(i=>D[i].kind==='m');
   const group=fn=>Object.entries(mons.reduce((o,i)=>{const key=fn(D[i]);o[key]=(o[key]||0)+1;return o},{})).map(([t,n])=>t+' ×'+n).join('　');
   detail.lastChild.textContent=[group(c=>c.type),group(c=>c.attr),group(c=>'攻 '+(c.atk<1500?'低於 1500':c.atk<2000?'1500–1999':'2000+')),summary(deck),deck.filter(low).length<deck.length*.3?'低星偏少，可補入低星同仁或特殊出勤手段。':'可依關鍵卡同時上手率，調整檢索與重複張數。'].join('\n');
   let locks=[],hand=[],rest=[];
   const held=()=>locks.map(j=>hand[j]);
   const count=()=>5+Number(size.value);
   function calc(){
     const base=deck.slice();held().forEach(i=>base.splice(base.indexOf(i),1));
     const A=names[a.value],B=names[b.value],k=count()-locks.length;
     const absent=(...ns)=>{const hit=i=>ns.includes(D[i].name);return held().some(hit)?0:miss(base.length,base.filter(hit).length,k)};
     let no=0,heavy=0;
     for(let j=0;j<1000;j++){
       const sample=held().concat(mix(base).slice(0,k));
       no+=!sample.some(low);heavy+=sample.filter(i=>D[i].lvl>=5).length>=2;
     }
     stat.textContent='固定 '+locks.length+' 張後｜A '+pct(1-absent(A))+'　B '+pct(1-absent(B))+(A===B?'':'　同時上手 '+pct(1-absent(A)-absent(B)+absent(A,B)))+'\n模擬 1,000 手｜無低星 '+pct(no/1000)+'　至少兩張高星 '+pct(heavy/1000);
   }
   
   function render(){
     pins.replaceChildren();
     hand.slice(0,count()).forEach((i,j)=>{
       const btn=document.createElement('button');btn.textContent=(locks.includes(j)?'✓ ':'')+(j+1)+' 號';btn.className=locks.includes(j)?'sel':'';
       btn.title=D[i].name;btn.onclick=()=>{locks=locks.includes(j)?locks.filter(z=>z!==j):locks.concat(j);render()};pins.append(btn);
     });
     pin.textContent=locks.length?'全部解除':'固定整手';
     $('#dkRem').textContent='剩餘 '+rest.length+' 張';$('#dkDraw1').disabled=!rest.length||hand.length>=10;
     showHand(hand,rest);
     calc();
   }
   function draw(){
     locks=locks.filter(j=>j<count());rest=mix(deck);
     held().forEach(i=>rest.splice(rest.indexOf(i),1));
     hand=Array.from({length:Math.min(deck.length,count())},(_,j)=>locks.includes(j)?hand[j]:rest.shift());render();
   }
   pin.onclick=()=>{locks=locks.length?[]:hand.slice(0,count()).map((_,j)=>j);render()};
   size.onchange=draw;a.onchange=b.onchange=calc;
   $('#dkRedraw').textContent='重新試抽';$('#dkRedraw').onclick=draw;
   $('#dkDraw1').onclick=()=>{if(rest.length){hand.push(rest.shift());render()}};
   go.disabled=dirty||!validDeck(deck);if(go.disabled)go.textContent='請先儲存合法牌組';
   go.onclick=()=>{$('#dkTestModal').hidden=true;launch({kind:'lab',label:'試牌練習',player:deck,enemy:decks[enemy.value].cards,first:+order.value,hand:hand.slice(0,count())})};
   draw();
 }
 return {mount,lab,summary,build};
})();
