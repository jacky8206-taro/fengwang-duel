window.Review24=(()=>{
 const labels=['承受傷害','單次最高承傷','通常出勤','特殊出勤','發動次數','最長參與連鎖','場上被破壞'];
 async function reconstruct(rec){
   const frames=[],stats=[labels.map(()=>0),labels.map(()=>0)];
   let n=0,pair=[],chain=new Set();
   const io={
     ask(){if(n>=rec.ans.length||n>=20000)throw Error('回放指令不完整');return rec.ans[n++]},
     notify(p,m){
       pair[p]=m;if(!p)return;
       if(frames.length>=5000)throw Error('回放過長');
       const v=pair[0].view,ev=pair[0].ev;
       for(const e of ev){
         const row=stats[e.p];
         if(e.t==='dmg'){row[0]+=e.n;row[1]=Math.max(row[1],e.n)}
         if(e.t==='show'&&e.k==='sum')row[e.sp?3:2]+=e.batch?.length||1;
         if(e.t==='link'){row[4]++;chain.add(e.p);for(const q of chain)stats[q][5]=Math.max(stats[q][5],e.n)}
         if(e.t==='chainEnd')chain.clear();
         if(e.t==='boom'&&row)row[6]++;
       }

       const cards=v.pl.map(pl=>pl.hand.length+[...pl.mz,...pl.sz].filter(Boolean).length);
       const hot=v.over||ev.some(e=>e.t==='dmg'||e.t==='boom'||e.t==='link'&&e.n>=3||e.big);
       frames.push({pair,turn:v.turn,lp:v.pl.map(pl=>pl.lp),cards,hot});pair=[];
     }
   };
   let warning='';
   try{await new FW.Duel(io,{names:rec.names,decks:rec.decks,first:rec.first,lp:rec.lp,manualZone:rec.manualZone,arcade:rec.arcade,rng:FWREPLAY.rng(rec.seed)}).run()}
   catch(e){warning='只顯示能重建的片段。'+e.message}
   if(!frames.length)throw Error('無法重建這筆回放。');
   const end=frames.at(-1).pair[0].view;
   if(!warning&&(end.winner!==rec.winner||end.turn!==rec.turns))warning='重建結果與原紀錄不同，數據僅供參考。';
   return {frames,stats,warning};
 }
 const log=m=>m.ev.filter(e=>e.t==='log').map(e=>e.m).join('　')||({main1:'主要階段一',battle:'戰鬥階段',main2:'主要階段二',end:'結束階段',draw:'抽牌階段',standby:'準備階段'}[m.view.phase]||'準備');
 const colors=['#70e7fa','#ffb56f'];
 function graph(canvas,frames,index,field){
   const ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
   ctx.clearRect(0,0,w,h);const max=Math.max(1,...frames.flatMap(f=>f[field]));
   const x=i=>4+(w-8)*i/Math.max(1,frames.length-1);
   for(const p of [0,1]){
     ctx.beginPath();ctx.lineWidth=3;ctx.strokeStyle=colors[p];
     frames.forEach((f,i)=>ctx.lineTo(x(i),h-6-(h-12)*f[field][p]/max));ctx.stroke();
   }
   ctx.fillStyle='#fff';ctx.fillRect(x(index)-1,0,2,h);
 }
 function board(c,m){
   const v=m.view,me=v.me;
   c.fillStyle='#061524';c.fillRect(0,0,960,450);
   c.textAlign='center';c.font='bold 20px sans-serif';c.fillStyle='#f7db9f';c.fillText('封王決鬥    /    TURN '+v.turn,480,28);
   for(const p of [1-me,me]){
     const pl=v.pl[p],y=p===me?238:68;
     c.fillStyle=colors[p];c.font='bold 21px sans-serif';c.fillText(v.names[p],130,y+27,210);
     c.font='bold 32px sans-serif';c.fillText(pl.lp+' LP',130,y+70);
     c.font='17px sans-serif';c.fillText('手牌 '+pl.hand.length+'    牌庫 '+pl.deck,130,y+105);
     const list=[...pl.mz,...pl.sz];
     list.forEach((card,k)=>{
       const x=282+k%5*87,Y=y+Math.floor(k/5)*76;
       c.fillStyle=card?'#896535':'#152e42';c.fillRect(x,Y,53,72);
       if(card?.i){
         const img=art(card.i);if(img.naturalWidth)c.drawImage(img,x,Y,53,72);
       }else if(card){c.fillStyle='#fff0b3';c.fillText('蓋',x+26,Y+42)}
     });
     pl.hand.slice(0,10).forEach((card,k)=>{
       const x=738+k%5*39,Y=y+15+Math.floor(k/5)*57;
       c.fillStyle='#a67945';c.fillRect(x,Y,36,51);
       if(card.i){const img=art(card.i);if(img.naturalWidth)c.drawImage(img,x,Y,36,51)}
     });
   }
   c.font='20px sans-serif';c.fillStyle='#ffe7ac';c.fillText(log(m).slice(-50),480,426,890);
 }
 const cache=new Map();
 function art(i){
   if(!cache.has(i)){const img=new Image();const url=FWUI.IMG(i);img.src=window.FieldArt?.[url.split('?')[0]]||url;cache.set(i,img)}
   return cache.get(i);
 }
 async function video(frames,me,button){
   const cv=document.createElement('canvas');cv.width=960;cv.height=450;
   const stream=cv.captureStream(24);let rec;
   try{
     rec=new MediaRecorder(stream,{mimeType:'video/webm'});const data=[];
     rec.ondataavailable=e=>data.push(e.data);
     const stop=new Promise((ok,no)=>{rec.onstop=ok;rec.onerror=no});
     const hot=frames.filter(f=>f.hot).slice(-10);
     if(!hot.length)hot.push(frames.at(-1));
     const c=cv.getContext('2d');
     hot.forEach(f=>board(c,f.pair[me]));
     await Promise.allSettled([...cache.values()].map(img=>img.decode()));
     rec.start();
     for(const [i,f] of hot.entries()){
       if(!button.isConnected)break;
       button.textContent='錄製 '+(i+1)+' / '+hot.length;
       board(c,f.pair[me]);await new Promise(r=>setTimeout(r,1250));
     }
     if(rec.state!=='inactive')rec.stop();await stop;
     if(!button.isConnected)return;
     const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(data,{type:'video/webm'}));a.download='封王決鬥精華.webm';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
   }finally{stream.getTracks().forEach(t=>t.stop())}
 }
 async function open(rec){
   if(document.querySelector('#review24'))return;
   const dlg=document.createElement('dialog');dlg.id='review24';dlg.className='studio24';
   dlg.innerHTML='<header><h2>對戰分析</h2><button aria-label="關閉">×</button></header><div class="scroll24">重建對局中…</div>';
   document.body.append(dlg);dlg.showModal();
   let timer,index=0,me=rec.viewMe?1:0;
   dlg.onclose=()=>{clearInterval(timer);dlg.remove()};
   dlg.querySelector('button').onclick=()=>dlg.close();
   const box=dlg.lastChild;
   try{
     const {frames,stats,warning}=await reconstruct(rec);
     box.innerHTML='<div></div><canvas width="960" height="450"></canvas><div class="row24"><button>上一步</button><button>播放</button><button>下一步</button><select aria-label="跳回合"></select><button>切換視角</button><button>下個精彩點</button></div><input type="range" min="0" aria-label="時間軸"><div></div><div class="row24"><select aria-label="趨勢"><option value="lp">生命值</option><option value="cards">手牌＋場上張數</option></select><span></span></div><canvas width="900" height="94"></canvas><table></table><button>匯出精華影片</button><small>　目前視角最後 10 個精彩節點，無聲 WebM</small>';
     const [warn,cv,bar,range,caption,legend,chart,table,save]=box.children;
     warn.textContent=warning;
     const [prev,play,next,jump,flip,hot]=bar.children;
     const metric=legend.firstChild;
     const turns=new Map();frames.forEach((f,i)=>{if(!turns.has(f.turn)){turns.set(f.turn,i);jump.add(new Option('第 '+f.turn+' 回合',i))}});
     range.max=frames.length-1;
     function draw(){
       const f=frames[index],m=f.pair[me],q=f[metric.value];range.value=index;jump.value=turns.get(f.turn);
       prev.disabled=index===0;next.disabled=index===frames.length-1;
       board(cv.getContext('2d'),m);
       legend.lastChild.textContent='藍 '+q[0]+'　橙 '+q[1]+'　差距 '+Math.abs(q[0]-q[1]);
       graph(chart,frames,index,metric.value);
       caption.textContent=(index+1)+' / '+frames.length+'　'+m.view.names[me]+' 視角　'+log(m);
     }
     const stop=()=>{clearInterval(timer);timer=null;play.textContent='播放'};
     const seek=i=>{stop();index=Math.max(0,Math.min(frames.length-1,i));draw()};
     prev.onclick=()=>seek(index-1);next.onclick=()=>seek(index+1);
     flip.onclick=()=>{me=1-me;draw()};range.oninput=()=>seek(+range.value);jump.onchange=()=>seek(+jump.value);metric.onchange=draw;
     chart.onclick=e=>seek(Math.round(e.offsetX/chart.clientWidth*(frames.length-1)));
     hot.onclick=()=>{const i=frames.findIndex((f,j)=>j>index&&f.hot);seek(i<0?frames.findIndex(f=>f.hot):i)};
     play.onclick=()=>{if(timer)return stop();if(index===frames.length-1)seek(0);play.textContent='暫停';timer=setInterval(()=>{if(index>=frames.length-1)return stop();index++;draw()},850)};
     for(let i=-1;i<labels.length;i++){
       const row=table.insertRow();
       for(const text of i<0?['全場數據',...rec.names.slice(0,2)]:[labels[i],stats[0][i],stats[1][i]])row.insertCell().textContent=text;
     }
     save.onclick=async()=>{stop();save.disabled=true;try{await video(frames,me,save)}catch{warn.textContent='瀏覽器無法匯出 WebM。'}finally{save.disabled=false;save.textContent='匯出精華影片'}};
     draw();Promise.allSettled([...cache.values()].map(img=>img.decode())).then(draw);
     dlg.addEventListener('keydown',e=>{if(e.target.matches('input,select'))return;if(e.key==='ArrowLeft')seek(index-1);if(e.key==='ArrowRight')seek(index+1)});
     const loaded=()=>{for(const img of cache.values())if(!img.complete)img.onload=()=>{img.onload=null;if(dlg.open)draw()}};
     new MutationObserver(loaded).observe(caption,{childList:true});
   }catch(e){box.textContent=e.message}
 }
 function attach(el,rec){
   document.querySelector('#analyse24')?.remove();if(!rec)return;
   const btn=document.createElement('button');btn.id='analyse24';btn.className='btn teal';btn.textContent='數據分析';btn.onclick=()=>open(rec);el.after(btn);
 }
 return {open,attach,reconstruct};
})();
