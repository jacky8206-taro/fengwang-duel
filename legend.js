/* 封王決鬥 2.3 — 依同仁編號指定招式。動作與台詞只在客戶端顯示。 */
window.Legend=(()=>{
'use strict';
const skills={},seen=new Set();
for(const line of `
1 blade 天地開闢 這一劍，開出新的局面！
2 bolt 靜默電網 這次，聽我說完。
3 steam 超壓蒸汽 蒸汽全開，準備突破！
4 market 紅盤突破 這波，我看漲！
5 paper 決算封印 每一筆都算清楚了。
6 paper 追帳風暴 該結帳了！
7 gem 鍊金共鳴 配方完成！
8 blade 全場焦點 看我這邊！
9 bolt 意外連發 好像又出事了……
10 paper 善後清單 這裡交給我。
11 star 西趴音浪 音量開到最大！
12 blade 前線突破 第一隊，突入！
13 blade 交叉突擊 第二隊，接上！
14 blade 終線衝鋒 全員向前！
15 wave 逆流歸隊 我找到回來的路了。
16 gem 北境不滅 我還沒下班。
17 gem 中部制霸 中路交給我！
18 blade 南境烈焰 南方的火，燒起來了！
19 crown 女王敕令 現在，輪到我了。
41 star 蜜糖彈跳 一起跳！
42 wave 藍莓浪花 接住我！
43 star 莓果心跳 再來一次！
44 gem 青蘋果爆裂 出發囉！
45 paper 情報飛頁 資料到手。
46 gem 混沌雙星 光與闇，都在計畫之中。
47 star 番茄加班 夜班才剛開始。
48 wave 破罐洪流 哎，打翻了！
49 bolt 滿載雷擊 電量百分百！
50 paper 資歷典藏 這題我遇過。
51 paper 年終裁定 考核結果，現在公布。
52 market 業績衝頂 這張訂單我拿下了！
65 steam 鍋爐加壓 壓力正好！
66 train 特快直達 下一站，終點！
67 market 盤中急拉 看準這一秒！
69 gem 試劑連鎖 成功了！
71 star 派對重拍 跟上節奏！
73 paper 新人號令 跟我一起上！
75 star 新手反擊 別再拍了！
76 crown 繼位聖光 王座，由我接下。
78 gear 除錯旋輪 問題找到了。
79 blade 前線總攻 全線出擊！
80 bolt 緊急應變 啟動備案！
81 gem 紫晶調配 最後一滴。
85 paper 已讀回執 收到。
86 star 流言擴散 你也聽說了嗎？
87 wave 消音結界 安靜一下。
88 paper 突擊稽核 現在開始檢查。
89 wave 時空掃除 清空這個時空！
90 slam 空降裁決 臨時會議，現在開始！
105 star 午夜狂歡 今晚不散場！
106 slam 祖傳重壓 這台機器，還能再戰十年！
107 gear 暗黑傳動 黑暗中，齒輪仍在轉動。
108 gear 小齒輪連轉 咬合完成！
109 gear 操作連擊 啟動！
110 bolt 調度脈衝 各線就位！
111 train 搬運快線 重貨進場！
112 gear 扳手迴旋 修好了，上工！
113 blade 警戒追擊 鎖定目標！
114 train 蒸汽龍轟鳴 巨龍號，全速出發！
115 gear 猛獸鋼牙 鋼鐵也有獠牙！
123 ball 超時灌籃 終場前，這一球算我的！
124 gear 鎮國鐵輪 老將還在。
129 paper 茶間風訊 風裡有新消息。
130 wave 水色耳語 消息傳開了。
131 gem 幽影迴圈 你看見我了嗎？
132 gem 萌芽脈動 再長一次！
133 paper 流程重排 版本又更新了！
134 slam 拍桌定案 就這麼決定！
137 train 末班特急 最後一班，準時抵達！
`.trim().split('\n')){
 const [id,kind,name,quote]=line.split(' ');skills[id]={kind,name,quote};
}
const T=window.THREE,pi=Math.PI,tau=pi*2,sat=x=>Math.min(1,Math.max(0,x));
const aces=new Set([1,2,3,19,46,49,51,52,66,76,90,106,107,114,115,123,137]);
let style=0,chain=0;
try{style=[0,1,2].includes(+localStorage.getItem('fw23-scenes'))?+localStorage.getItem('fw23-scenes'):0}catch{}
const mode=()=>['首次完整版','每次完整版','精簡'][style];
function cycle(){style=(style+1)%3;try{localStorage.setItem('fw23-scenes',style)}catch{}return mode()}
function summon(id,p){
 if(!aces.has(id)||style===2)return 0;
 const key=p+'/'+id,first=!seen.has(key);seen.add(key);
 return first||style===1?(FW.D[id].lvl>=7?3050:2350):920;
}
function prop(kind,make){
 if(kind==='ball'){
   const geo=new T.SphereGeometry(1,24,16);
   return geo;
 }
 if(kind==='train'||kind==='slam')return new T.BoxGeometry(1.4,1.65,1.1);
 return make(({paper:'page',blade:'blade',crown:'blade',steam:'gear',wave:'drop',market:'coin',gear:'gear',star:'star',gem:'gem',bolt:'shard'})[kind]||'gem');
}
function mesh(parent,geo,color,glow=.25){
 const m=new T.Mesh(geo,new T.MeshPhongMaterial({color,emissive:color,emissiveIntensity:glow,shininess:65,specular:0xffedbc,flatShading:true}));
 parent.add(m);return m;
}
// 王牌入場：分段收攏的冠冕、機台活塞、車列或雙星。
function arrival(scene,id,make){
 const skill=skills[id],p=DuelProfiles[id];if(!skill)return;
 const kind=skill.kind,metal=['gear','steam','slam','train'].includes(kind);
 const parts=[],N=kind==='ball'?3:metal?6:kind==='gem'?2:9;
 for(let j=0;j<N;j++){
   const heavy=kind==='slam'||kind==='train';
   const o=mesh(scene,prop(kind,make),heavy?0x232332:j%2?p.b:p.a,heavy?.045:.25);
   if(heavy){
     const face=mesh(o,make('gear'),0xc28741,.11);face.position.z=.64;face.scale.setScalar(.57);
     const seal=mesh(o,new T.CylinderGeometry(.19,.19,.25,10),p.a,.75);seal.rotation.x=pi/2;seal.position.z=.70;
     for(let sign of [-1,1]){
       const band=mesh(o,new T.BoxGeometry(1.52,.13,1.16),0xdda65a,.08);band.position.y=sign*.71;
       const rod=mesh(o,new T.CylinderGeometry(.082,.082,1.39,8),0x8296a4,.08);rod.position.set(sign*.64,0,.48);
     }
   }
   if(kind==='ball'||metal&&!heavy){
     const rim=mesh(o,new T.TorusGeometry(1.015,.043,5,32),kind==='ball'?0x251323:0xffd188);
     rim.rotation.x=pi/2;
     if(kind==='ball')mesh(o,new T.TorusGeometry(1.015,.04,5,32),0x251323).rotation.y=pi/2;
   }
   parts.push(o);
 }
 return (t,h)=>{
   parts.forEach((o,j)=>{
     const dir=j%2?1:-1,u=sat((t-j*.009)*3.9),v=1-(1-u)**3,a=(j/(N-1)-.5)*3.55;
     const x=dir*(2.15+.61*Math.floor(j/2)),y=2.45-Math.floor(j/2)*2.08;
     let size=.48;
     if(metal){
       o.position.set(x+dir*(1-v)*4,y+(kind==='slam'?5*(1-v):Math.sin(t*8+j)*.25),-1+.64*h);
       o.rotation.set(.22,.39*dir,kind==='gear'||kind==='steam'?dir*t*5:.13*dir);
       if(kind==='slam'||kind==='train')o.children[0].rotation.z=t*dir*6;
       size=kind==='slam'?.82:.74;
     }else if(kind==='gem'||kind==='ball'){
       const r=t*tau+j*tau/N;
       o.position.set(Math.cos(r)*3,Math.sin(r)*2.6,-1+Math.sin(r)*.8);
       o.rotation.set(t*8,r,r);size=.65;
     }else{
       const r=3.45+(1-v)*5;
       o.position.set(Math.sin(a)*r,Math.cos(a)*r-.15,-1.35+Math.cos(a)*.62);
       o.rotation.set(.24,t*4,-a);size=.58;
     }
     o.scale.setScalar(size*v*(1+h*.17)*sat((1-t)*5));
   });
 };
}
// 以透視攝影機的 z=0 平面對應螢幕座標，所有飛行物沿攻擊軸移動。
function strike(scene,from,to,id,attack,make,blocked,finish=false){
 const p=DuelProfiles[id]||{a:'#ffb323',b:'#fff1a0'},kind=skills[id]?.kind||'star';
 const W=innerWidth,H=innerHeight,D=H*1.42;
 const camera=new T.PerspectiveCamera(2*Math.atan(H/(2*D))*180/pi,W/H,1,D*4);camera.position.z=D;
 const dx=to.x-from.x,dy=from.y-to.y,L=Math.max(1,Math.hypot(dx,dy)),angle=Math.atan2(dy,dx);
 const tier=attack>=3000?3:attack>=2000?2:attack>=1000?1:0;
 const S=Math.max(22,Math.min(W,H)*(.048+tier*.011))*(finish?1.8:1);
 const root=new T.Group();root.position.set(from.x-W/2,H/2-from.y,0);root.rotation.z=angle;scene.add(root);
 const light=new T.DirectionalLight(0xfff6dc,2.8);light.position.set(-1,2,3);scene.add(light,new T.AmbientLight(0xffffff,1.15));
 const tint=blocked?'#54dfff':p.a;
 const styles={blade:3,bolt:4,market:6,steam:6,paper:8,star:7,crown:5,gem:4,wave:5,slam:1,gear:4,train:5,ball:1};
 const N=styles[kind]||4,objects=[],trails=[];
 for(let j=0;j<N;j++){
   const m=mesh(root,prop(kind,make),j%2?p.b:p.a,.38);
   if(kind==='ball'){
     for(let k=0;k<3;k++){const r=mesh(m,new T.TorusGeometry(1,.038,5,36),0x30131a);r.rotation.set(k===1?pi/2:0,k===2?pi/2:0,0)}
   }
   if(kind==='train'||kind==='slam'){
     const wheel=mesh(m,make('gear'),p.b);wheel.position.z=.62;wheel.scale.setScalar(.56);
   }
   objects.push(m);
 }
 function path(n,u){
   const phi=n*tau/N+id*.31,edge=Math.sin(u*pi);
   let y=Math.sin(phi+u*6)*S*.85*edge,z=Math.cos(phi+u*6)*S*edge;
   if(kind==='bolt')y=S*edge*(Math.sin(u*111+n*7)*.43+Math.sin(u*29+n)*.55);
   if(kind==='market')y=S*edge*((u*6%1)*1.8-1+n*.24);
   if(kind==='blade'||kind==='crown')y=S*(n-(N-1)*.5)*edge;
   if(kind==='ball'||kind==='slam')y=edge*S*2.35*Math.sign(dx||1);
   if(kind==='train')y=0;
   if(kind==='wave')y=S*Math.sin(u*10+n)*edge;
   return [u*L,y,z];
 }
 for(let n=0;n<Math.min(5,N);n++){
   for(const [weight,opacity] of [[.18,.26],[.048,1]]){
     const g=new T.BufferGeometry(),xyz=[],idx=[];
     for(let i=0;i<=64;i++){
       const u=i/64,[x,y,z]=path(n,u),w=S*weight*(.18+Math.sin(pi*u));
       xyz.push(x,y+w,z,x,y-w,z);const k=i*2;if(i)idx.push(k-2,k-1,k,k-1,k,k+1);
     }
     g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setIndex(idx);
     const m=new T.Mesh(g,new T.MeshBasicMaterial({color:weight>.1?p.a:n%2?p.b:'#fff9df',transparent:true,opacity,side:T.DoubleSide,blending:T.AdditiveBlending,depthWrite:false}));
     root.add(m);trails.push(m);
   }
 }
 const shards=new T.InstancedMesh(new T.TetrahedronGeometry(1),new T.MeshPhongMaterial({color:tint,emissive:tint,emissiveIntensity:.37}),finish?120:22+tier*14);
 shards.frustumCulled=false;root.add(shards);
 const dummy=new T.Object3D();
 const rings=[0,1,2].map(j=>{
   const o=new T.Mesh(new T.RingGeometry(.97,1,64),new T.MeshBasicMaterial({color:j===1?p.b:tint,side:T.DoubleSide,blending:T.AdditiveBlending,transparent:true,depthWrite:false}));
   root.add(o);o.position.x=L;o.rotation.x=j*.48;return o;
 });
 return {camera,draw(u,q){
   objects.forEach((m,j)=>{
     const a=sat(u*(kind==='train'?1.5:1.15)-j/(N*6)),[x,y,z]=path(j,a);
     m.position.set(x-(kind==='train'?j*S*.65:0),y,z);
     m.rotation.set(.34,Math.sin(u*7+j)*.5,kind==='blade'||kind==='crown'?-pi/2:kind==='train'?0:u*9+j);
     m.scale.setScalar(S*(N===1?.83:kind==='blade'?.56:.32)*Math.sin(pi*.85*a+.18));
     m.visible=!finish&&q===0&&u>0;
   });
   for(const m of trails){
     const begin=Math.floor(64*sat(u-.68+q*1.9));
     m.geometry.setDrawRange(begin*6,Math.max(0,Math.floor(64*u)-begin)*6);m.visible=!finish;
   }
   rings.forEach((m,j)=>{const v=sat(q*1.45-.12*j);m.scale.setScalar(S*(.6+v*3.9));m.material.opacity=v>0?(1-v)*.96:0});
   shards.visible=q>0;
   for(let j=0;j<shards.count&&q>0;j++){
     const r=j*2.39996,v=S*(1.3+(j*37%17)*.3)*q;
     dummy.position.set(L+v*Math.cos(r)-S*q*q*2*Math.sin(angle),v*Math.sin(r)-S*q*q*2*Math.cos(angle),S*Math.sin(pi*q)*(j%6));
     dummy.rotation.set(j+q*8,r+q*7,r);dummy.scale.set(S*.22*(1-q),S*.064*(1-q),S*.12*(1-q));
     dummy.updateMatrix();shards.setMatrixAt(j,dummy.matrix);
   }
   shards.instanceMatrix.needsUpdate=true;
 }};
}
return {skills,aces,arrival,strike,mode,cycle,summon,reset:()=>seen.clear()};
})();
