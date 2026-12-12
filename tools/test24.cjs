const assert=require('node:assert/strict'),FW=require('../engine'),AI=require('../ai'),FWREPLAY=require('../replay');
const window={};Object.assign(global,{window,FW,FWREPLAY});require('../studio24');require('../review24');
(async()=>{
 const {build}=window.Arcade24;
 for(let k=0;k<20;k++){
   const deck=build(true);assert(FW.validDeck(deck));assert.equal(new Set(deck.map(i=>FW.D[i].name)).size,40);
   for(const type of FW.TYPES)assert(FW.validDeck(build(false,type)));
 }
 for(const kind of ['normal','raid','overtime','lab','single','draft','mirror','faction','random']){
   const seed=154,deck=['single','draft','random','faction'].includes(kind)?build(kind==='single',kind==='faction'?'蒸汽派':''):FW.DEFAULT_DECK;
   const rec={seed,names:['A','B'],first:0,lp:[8000,kind==='raid'?14000:8000],decks:[deck,kind==='mirror'?deck:FW.AI_DECKS[1]],arcade:{kind,partner:FW.AI_DECKS[2],hand:[3,4,5,6,7,8]},ans:[]};
   const ai=[0,1].map(p=>AI.makeAI(FW.D,{rng:FWREPLAY.rng(seed+p)})),views=[];
   const duel=new FW.Duel({notify(p,m){views[p]=m.view},ask(p,req){if(rec.ans.length>4000)throw Error('too long');const a=ai[p](req,views[p]);rec.ans.push(a);return a}},{...rec,rng:FWREPLAY.rng(seed)});
   await duel.run();rec.turns=duel.turn;rec.winner=duel.winner;
   const {frames,warning}=await window.Review24.reconstruct(JSON.parse(JSON.stringify(rec)));
   assert.equal(warning,'');assert.deepEqual(frames.at(-1).pair[0].view,views[0]);
   if(kind==='raid')assert(frames.some(f=>f.pair[0].view.names[0]==='搭檔 B'));
   if(kind==='lab')assert.deepEqual(frames[0].pair[0].view.pl[0].hand.map(c=>c.i),rec.arcade.hand);
   if(kind==='overtime'){assert.equal(frames[0].cards[0],7);assert(frames.some(f=>f.pair[0].ev.some(e=>e.t==='log'&&e.m.includes('加班'))))}
   console.log(kind,rec.turns,frames.length,'PASS');
   if(process.argv[2]&&kind==='overtime')require('fs').writeFileSync(process.argv[2],JSON.stringify(rec));
 }
})().catch(e=>{console.error(e);process.exitCode=1})
