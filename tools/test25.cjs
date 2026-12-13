// Presentation contracts. Run from the project root with node tools/test25.cjs
const assert=require('node:assert/strict');
const {Duel}=require('../engine.js');
function fixture(answer){
  const events=[];
  const d=new Duel({
    notify(p,m){if(p===0)events.push(...m.ev)},
    ask(p,q){return answer?.(p,q)??(q.kind==='response'?'pass':q.multi?q.opts.slice(0,q.min).map(x=>x.id):q.opts[0].id)}
  },{first:0,rng:()=>.42});
  d.turn=3;d.phase='main1';
  function card(i,p=0,loc='mz',z=2){
    const c=d.mk(i,p);c.loc='none';
    if(['mz','sz'].includes(loc)){d.place(c,p,loc,z);c.fu=loc==='mz'}
    else d.moveTo(c,loc);
    return c;
  }
  const list=t=>{d.sync();return events.filter(e=>e.t===t)};
  return {d,card,list,events};
}
(async()=>{
  const test=async(name,fn)=>{await fn();console.log('PASS',name)};
  await test('C1 same ID, different instances, shared presentation/link IDs',async()=>{
    const {d,card,list}=fixture();
    for(let n=0;n<2;n++)await d.chain({card:card(20,0,'hand'),p:0,targets:[],resolve:async()=>{}},{type:'open'});
    const shows=list('show'),links=list('link');
    assert.equal(shows.length,2);assert.notEqual(shows[0].u,shows[1].u);
    assert.notEqual(shows[0].actionId,shows[1].actionId);
    assert.deepEqual(links.map(e=>[e.u,e.chainId,e.actionId]),shows.map(e=>[e.u,e.chainId,e.actionId]));
  });
  await test('C2/C3 normal and special labels',async()=>{
    const {d,card,list}=fixture();
    await d.doAction(0,{k:'ns'},card(4,0,'hand'));
    const target=card(5,0,'gy');assert(d.ssFromGY(target,0,'def'));assert(d.view(0).pl[0].mz[target.seq].entering);
    await d.afterChain();
    assert.deepEqual(list('show').filter(e=>e.k==='sum').map(e=>e.sp),[0,1]);
    assert(!d.view(0).pl[0].mz[target.seq].entering);
  });
  await test('C4 董事會否決 cancels entry before arrival',async()=>{
    const {d,card,list}=fixture((p,q)=>q.kind==='response'?q.opts[0].id:undefined);
    const trap=card(61,1,'sz');trap.setTurn=1;
    const m=card(4);await d.summoned([m],'test',null,1,'ns',0);
    assert.equal(list('cancelEntry').length,1);assert.equal(list('show').filter(e=>e.k==='sum').length,0);
    assert.equal(m.loc,'gy');
  });
  await test('C5/C6 Kerry on either side flips, triggers once, reshuffles once',async()=>{
    for(const p of [0,1]){
      const {d,card,list}=fixture();const c=card(11,p);c.fu=false;c.pos='def';
      await d.doAction(p,{k:'flip'},c);
      const shows=list('show');assert.deepEqual(shows.map(e=>e.k),['flip','act']);
      assert.equal(shows[1].p,p);assert(shows[1].brief);assert.equal(list('reshuffle').length,1);
      assert.deepEqual(d.P.map(pl=>pl.hand.length),[5,5]);
    }
  });
  await test('C7 #134 places #136 without a second activation',async()=>{
    const {d,card,list}=fixture();card(136,0,'hand');
    await d.doAction(0,{k:'gyign'},card(134,0,'gy'));
    assert.deepEqual(list('show').map(e=>e.i),[134]);assert.equal(list('placeUp')[0].i,136);
    assert.equal(list('link').length,1);
  });
  await test('C8 only one arrival per resolving effect',async()=>{
    const {d,card,list}=fixture();
    for(const i of [4,5,6]){d.curLink={actionId:i===6?4:3};assert(d.ssFromGY(card(i,0,'gy'),0,'atk'))}
    d.curLink=null;await d.afterChain();
    assert.deepEqual(list('show').filter(x=>x.k==='sum').map(e=>e.batch.length),[2,1]);
  });
  await test('D1/D3 attack, counter damage, protection, direct hit, tie',async()=>{
    for(const [i,j,side] of [[1,2,1],[2,1,0],[1,0,1],[2,2,-1],[1,2,-1]]){
      const {d,card,list}=fixture(),a=card(i),b=j?card(j,1):null;
      if(i!==j&&side===-1)d.wab[1]=d.turn;
      await d.damageStep(0,a,b);
      const clash=list('clash')[0],damage=list('dmg');
      if(side<0){assert.equal(damage.length,0);assert.equal(list('boom').length,i===j?2:0)}
      else{assert.equal(damage[0].p,side);assert.equal(damage[0].hitId,clash.hitId);assert.equal(damage[0].source,side===1?i:j)}
    }
  });
  await test('D2 exits route without leaking face-down identity',async()=>{
    const {d,card,list}=fixture();const c=card(4);c.fu=false;d.banish(c);
    d.moveTo(card(5),'hand');d.moveToBottom(card(6));d.destroy(card(7));
    assert.deepEqual(list('leave').map(e=>e.to),['rm','hand','deck']);assert(!('i' in list('leave')[0]));
    assert.deepEqual(list('boom').map(e=>e.to),['gy']);
  });
  await test('D3 effect and overtime sources',async()=>{
    const {d,card,list}=fixture();d.curLink={card:card(20,0,'hand')};d.dmg(1,500,'效果');d.curLink=null;d.dmg(0,500,'加班');
    assert.deepEqual(list('dmg').map(e=>e.source),[20,undefined]);
  });
  await test('A #137 enters once on the opponent side, or is stopped by #61',async()=>{
    for(const counter of [false,true]){
      const {d,card,list}=fixture((p,q)=>q.kind==='response'&&q.ctx==='summoning'?q.opts[0].id:undefined);
      if(counter)card(61,1,'sz').setTurn=1;
      card(125,0,'deck');
      await d.doAction(0,{k:'act'},card(126,0,'hand'));
      const sums=list('show').filter(e=>e.k==='sum');
      assert.equal(list('attempt').length,1);
      assert.equal(list('cancelEntry').length,+counter);
      assert.equal(sums.length,+!counter);
      if(!counter){
        const [{u,i,p,z}]=sums[0].batch;
        assert.deepEqual([i,p,sums[0].p,sums[0].sp],[137,1,0,1]);
        assert.equal(d.P[1].mz[z].uid,u);
      }else assert.equal(d.mon(1).length,0);
    }
  });
  await test('B #2 suppresses traps only after successful entry',async()=>{
    for(const how of ['ns','ss','flip'])for(const established of [false,true]){
      const {d,card,list}=fixture((p,q)=>q.kind==='response'?q.opts[0].id:undefined);
      if(established)card(2,0,'mz',1);
      card(61,1,'sz').setTurn=1;
      const m=card(2);
      await d.summoned([m],'test',null,1,how,0);
      assert.equal(list('cancelEntry').length,+!established);
      assert.equal(d.jinzo(),established);
      assert.equal(d.confirming.size,0);
    }
  });
  await test('C #6 emits one cue for two cards and none when declined',async()=>{
    for(const choice of ['d','n']){
      const {d,card,list}=fixture(()=>choice);
      await d.battleTrig(card(6),1,true);
      assert.equal(list('effectCue').length,+(choice==='d'));
      assert.equal(list('link').length,0);
    }
  });
  await test('D #61 negates #22 exactly once after resolution begins',async()=>{
    const {d,card,list,events}=fixture((p,q)=>q.kind==='response'?q.opts[0].id:undefined);
    card(61,1,'sz').setTurn=1;
    await d.doAction(0,{k:'act'},card(22,0,'hand'));
    assert.deepEqual(list('negate').map(e=>e.i),[22]);
    assert.deepEqual(events.filter(e=>['res','negate','chainEnd'].includes(e.t)).map(e=>e.t),['res','res','negate','chainEnd']);
  });
  await test('AI #93 and #101 return a scalar for single picks and arrays for multiple picks',async()=>{
    const {d,card}=fixture(), ai=require('../ai').makeAI(require('../engine').D);
    const targets=[card(4,0),card(5,0,'mz',1)];
    for(const tag of ['droplet','evenly'])for(const multi of [false,true]){
      const opts=targets.map(c=>({id:c.uid,i:c.img,atk:c.d.atk,mine:tag==='evenly'}));
      const n=multi?2:1;
      const ans=ai({kind:'pick',tag,opts,min:n,max:n,multi},d.view(1));
      assert.equal(Array.isArray(ans),multi);
      assert.equal(new Set([].concat(ans)).size,n);
      assert([].concat(ans).every(id=>opts.some(o=>o.id===id)));
    }
  });
  await test('2.5.3 invalid AI output is repaired before engine retries',async()=>{
    const {safeDecision}=require('../ai');
    const opts=[{id:7},{id:8}],pick={kind:'pick',opts,min:1,max:1};
    assert.equal(safeDecision(pick,[8]),8);
    assert.equal(safeDecision({...pick,cancel:true},99),null);
    assert.deepEqual(safeDecision({...pick,multi:true,min:2,max:2},[7,7]),[7,8]);
    assert.deepEqual(safeDecision({...pick,multi:true},8),[8]);
    assert.equal(safeDecision({kind:'response',opts:[{id:'pass'},...opts]},99),'pass');
    assert.equal(safeDecision({kind:'idle',opts:[{id:6,k:'ep'},...opts]},99),6);
    let attempts=0;
    const {d}=fixture((p,q)=>{attempts++;return safeDecision(q,[8])});
    assert.equal(await d.ask(1,pick),8);assert.equal(attempts,1);
  });
})().catch(e=>{console.error(e);process.exitCode=1});
