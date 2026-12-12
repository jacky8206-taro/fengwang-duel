/* 將既有按鈕移到分頁，保留登入、牌組、房間及回放原事件。 */
addEventListener('DOMContentLoaded',()=>{
 const $=s=>document.querySelector(s),lobby=$('#lobby'),home=$('#menuMain'),tools=$('#lobby > .ltools');
 const icon=(d)=>'<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+d+'"/></svg>';
 const paths={solo:'M12 2 20 5v6q0 6-8 11-8-5-8-11V5ZM12 6v11M9 12l3-4 3 4',online:'m3 3 4 1 13 16m-5-1 5-5M21 3l-4 1L4 20m0-6 5 5',deck:'M7 3h13v17H7zM4 6v16h12m-3-15 3 4-3 4-3-4z',etc:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',user:'M8 8a4 4 0 1 0 8 0 4 4 0 1 0-8 0M4 21q0-7 8-7t8 7',gear:'M3 6h7m4 0h7M3 18h3m4 0h11M3 12h12m4 0h2M10 4h4v4h-4zM6 16h4v4H6zM15 10h4v4h-4z'};
 const art=document.createElement('div');art.id='mural24';art.setAttribute('aria-hidden','true');
 art.innerHTML='<div class="aureole"></div><img src="ch_middle.webp" class="prince" alt=""><img src="ch_queen.webp" class="queen" alt=""><img src="ch_king.webp" class="king" alt=""><div class="falloff"></div>';
 lobby.prepend(art);
 const panel=document.createElement('div');panel.id='drawer24';panel.hidden=true;
 panel.innerHTML='<section role="dialog" aria-modal="true" aria-labelledby="topic24" class="sheet24"><header><h2 id="topic24"></h2><button class="exit24" aria-label="關閉">×</button></header><div id="inside24"></div></section>';
 lobby.append(panel);
 const pages={};
 function page(id,title,nodes){
   const box=document.createElement('div');box.className='page24';box.id=id+'24';box.hidden=true;
   for(const el of nodes)if(el)box.append(el);
   $('#inside24').append(box);pages[id]={title,box};
 }
 const solo=$('#menuMain .lsec'),net=$('#menuMain .lsec:last-child'),defaults=$('#menuMain .deckrow');
 const codes=$('#bDeckCode'),deck=$('#bDeck'),tutorial=$('#bTutor');
 const switcher=document.createElement('div');switcher.className='switch24';
 switcher.innerHTML='<button data-choice="ai" class="sel">電腦練習</button><button data-choice="fun">娛樂模式</button>';
 const fun=document.createElement('div');fun.id='fun24';fun.hidden=true;
 solo.append(solo.querySelector('.airow'));
 page('solo','單人決鬥',[switcher,solo,fun,tutorial]);
 page('online','連線對戰',[net]);
 page('etc','更多功能',[$('#bReplay'),$('#bRank'),$('#bGallery'),$('#bLook'),codes,$('#bHelp'),$('#lobbySet a')]);
 page('user','玩家資料',[$('#menuMain .fld'),$('#acct')]);
 deck.textContent='牌組工坊';defaults.querySelector('small').textContent='出戰牌組';
 const set=$('#bLSet');set.className='util24';set.innerHTML=icon(paths.gear)+'<span>設定</span>';set.title='設定';
 const more=document.createElement('button');more.innerHTML=icon(paths.etc)+'更多';more.className='util24';more.dataset.page='etc';
 tools.prepend(more);
 const user=document.createElement('button');user.className='identity24';user.dataset.page='user';user.innerHTML=icon(paths.user)+'<span></span> ﹥';lobby.append(user);
 const name=()=>user.querySelector('span').textContent=$('#nick').value.trim()||'決鬥者';name();$('#nick').addEventListener('input',name);
 const crest=$('#lobby .crest');crest.querySelector('.tag').textContent='P H O E N I X E S　 D U E L';
 home.className='home24';home.append(crest);
 const nav=document.createElement('nav');nav.id='acts24';home.append(nav);
 for(const [key,title] of [['solo','單人決鬥'],['online','連線對戰'],['deck','牌組工坊']]){
   const btn=key==='deck'?deck:document.createElement('button');btn.className='action24';
   if(key!=='deck')btn.dataset.page=key;
   btn.innerHTML=icon(paths[key])+'<span>'+title+'</span><i>›</i>';nav.append(btn);
 }
 home.append(defaults);
 let current,back;
 const close=()=>{panel.hidden=true;current=null;back?.focus({preventScroll:true});name()};
 function open(k,el){
   back=el;current=k;panel.hidden=false;
   for(const [key,p] of Object.entries(pages))p.box.hidden=k!==key;
   $('#topic24').textContent=pages[k].title;$('#inside24').scrollTop=0;
   $('.exit24').focus({preventScroll:true});
 }
 lobby.addEventListener('click',e=>{
   const btn=e.target.closest('[data-page]');if(btn)open(btn.dataset.page,btn);
   if(e.target===panel||e.target.closest('.exit24'))close();
   if(e.target.closest('#etc24 button,#etc24 a,#bAI,#bTutor,#bHost,#bJoin,#bPublic'))close();
   const tab=e.target.closest('[data-choice]');
   if(tab){const ai=tab.dataset.choice==='ai';solo.hidden=!ai;fun.hidden=ai;tutorial.hidden=!ai;
     for(const item of switcher.children)item.classList.toggle('sel',item===tab)}
 });
 document.addEventListener('keydown',e=>{
   if(!current||!lobby.classList.contains('on')||document.querySelector('.ov:not([hidden])'))return;
   if(e.key==='Escape'){e.preventDefault();close()}
   if(e.key==='Tab'){const list=[...panel.querySelectorAll('button,select,input,a')].filter(n=>n.offsetWidth&&!n.disabled);
     if(e.shiftKey&&document.activeElement===list[0]){e.preventDefault();list.at(-1).focus()}else if(!e.shiftKey&&document.activeElement===list.at(-1)){e.preventDefault();list[0].focus()}}
 });
 new MutationObserver(()=>{if(!lobby.classList.contains('on')||home.hidden){if(current)close()}else name()}).observe(lobby,{attributes:true,attributeFilter:['class']});
 new MutationObserver(()=>{if(home.hidden&&current)close()}).observe(home,{attributes:true,attributeFilter:['hidden']});
 window.Hall24={open,close};window.Arcade24?.mount(fun);
});
