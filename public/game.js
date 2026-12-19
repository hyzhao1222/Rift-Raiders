'use strict';
const stages=[
 ['晨曦山道','入门','dawn',4,40],
 ['红叶峡谷','简单','dawn',6,55],
 ['月影栈道','中等','night',7,74],
 ['熔火断桥','困难','lava',8,88],
 ['幽夜天守','极难','night',9,103],
 ['云海神社','中等','dawn',7,68],
 ['霜刃峰顶','困难','night',8,85],
 ['水晶秘窟','隐藏','crystal',6,70],
 ['星落幻境','隐藏','crystal',8,92]
];
const routes=[[1,2],[5,3,7],[6,4,8]], codes=['01','2A','2B','3B','3D','3A','3C','S1','S2'];
const guardians=['','','','赤焰鬼王','幽夜魔君','浮云山主','霜刃武者','晶岩巨灵','星陨幻魔'];
third.forEach((id,i)=>routes[id]=[9+2*i,10+2*i]);
finales.forEach(([name,img,palette,n,gap,boss],i)=>{
 stages.push([name,i%2?'极难':'困难',img,n,gap]);
 codes.push('4'+String.fromCharCode(65+i));guardians.push(boss);
});
const pathColors=['#ffcc59','#57f4e2','#dea0ff'];
let tier=0,theme=0,doors=[],shards=0,chosen=null,seen=[],forkX=0;
let vault=null,caves=[],showSigns=false,usedCaves=new Set(),depth=0,zoom=1;
const inMine=()=>lv===7&&mode!=='duel';
const hasSecret=()=>mode!=='duel'&&(lv===1||lv===2);
const visited=i=>seen.includes(i)||cleared.includes(i);
const available=i=>i>=0&&i<stages.length&&(i<7||visited(i)||i>=9&&cleared.includes(third[Math.floor((i-9)/2)]));
const images={};for(let n of ['dawn','night','lava','crystal']){let im=new Image;im.src=n+'.png';images[n]=im}
let mode='solo',lv=0,cam=0,lengthX,phase='ready',tick=0,P=[],E=[],T=[],pick=[],bullets=[],sparks=[],spikes=[],trees=[],checks=[],checkpoint=78,wins=[0,0],count=0,score=0,best=0,cleared=[],respawn,toast='',timer=0,shake=0,muted=false,audio;
const key={},press={},levelPlus=()=>codes[lv];
try{seen=JSON.parse(localStorage.getItem('riftPaths')||'[]');if(!Array.isArray(seen))seen=[]}catch{}
try{best=Number(localStorage.getItem('riftBest'))||0;cleared=JSON.parse(localStorage.getItem('riftClear')||'[]');}catch{}
function save(){best=Math.max(score,best);try{localStorage.setItem('riftPaths',JSON.stringify(seen));localStorage.setItem('riftBest',best);localStorage.setItem('riftClear',JSON.stringify(cleared))}catch{}$('#record span').textContent='最高分  '+String(best).padStart(6,'0')}
function fx(f=480,d=.09,t='square',end=f*.6){if(muted)return;try{audio??=new AudioContext;if(audio.state==='suspended')audio.resume();let o=audio.createOscillator(),v=audio.createGain(),a=audio.currentTime;o.type=t;o.frequency.setValueAtTime(f,a);o.frequency.exponentialRampToValueAtTime(end,a+d);v.gain.setValueAtTime(.035,a);v.gain.exponentialRampToValueAtTime(.0001,a+d);o.connect(v);v.connect(audio.destination);o.start();o.stop(a+d)}catch{}}
function msg(t){toast=t;timer=100}
function burst(x,y,c,n=9){for(let i=0;i<n;i++)sparks.push({x,y,vx:Math.random()*4-2,vy:Math.random()*-3,life:12+Math.random()*13,c})}
function player(id,x){return {id,x,y:245,vx:0,vy:0,dir:mode==='duel'&&id?-1:1,hp:100,safe:0,ground:true,jumps:0,drop:0,gun:mode==='duel'?0:1,ammo:[Infinity,mode==='duel'?0:90,0,0,0,0,0,0],cd:0,dead:0}}
function terrainAt(x,y,w,floor=false){let p={x,y,w,floor};T.push(p);return p}
function loot(x,y,type='coin'){pick.push({x,y,type})}
function arc(x,y,n,space=20,h=12){for(let i=0;i<n;i++)loot(x+space*i,y-h*sin(Math.PI*i/(n-1)))}
function enemy(p,x,type=0,boss=false){let hp=boss?(mode==='coop'?560:365):[32,41,72][type]+tier*5;E.push({x,y:p.y,home:x,p,dir:-1,type,hp,max:hp,boss,cd:60+round(rnd(x)*80),hit:0,frost:0})}
function makeMap(){
if(mode==='duel'){lengthX=W;terrainAt(0,245,W,true);for(let [x,y,w,a] of [[30,183,110,1],[580,183,110,1],[286,183,148,2],[156,120,90,4],[474,120,90,4],[316,84,88,3]]){terrainAt(x,y,w);loot(x+w/2,y-20,a)}trees=[[-12,245,.83,1],[732,245,.83,-1]];return}
if(inMine()){makeCrystalMine();return}
let gap=stages[lv][4];let base=terrainAt(0,245,380,true);
trees.push([0,245,1,1]);
let [ux,uy,uw,vx,vy,vw]=[[161,189,99,307,146,81],[140,177,84,249,119,93],[176,187,75,300,130,67],[146,174,97,305,193,79],[157,184,75,272,132,69]][tier];
terrainAt(ux,uy,uw);terrainAt(vx,vy,vw);
arc(ux+11,uy-22,4,(uw-22)/3,10);arc(103,mode==='coop'?187:204,3,16,10);loot(vx+vw/2,vy-22,2+tier);enemy(base,296,tier>=2?1:0);arc(378,211,5,25,16);
if(tier===1)terrainAt(343,184,58);
if(tier===2)enemy(T[1],ux+uw*.6,0);
if(tier>=3)spikes.push({x:210,y:245,w:36});
if(tier===4){terrainAt(366,176,77);enemy(T[3],400,1)}

// Two adjacent islands form the roof. The space between them is a third shaft.
const starts=lv>=3?[0,3]:[0],heights=[245,229,245,219,237];
let x=380+96,roofs=[];
for(let i=0;i<stages[lv][3];i++){
 let pattern=(i+2*lv)%5,width=[302,347,284,362,313][pattern],y=heights[pattern];
 let p=terrainAt(x,y,width,true),dy=tier>1?8:0;
 if(starts.includes(i))roofs=[p];
 else if(starts.includes(i-1))roofs.push(p);
 let h1=y-54-dy-(i%2)*6,h2=h1-42-(i%3)*5;
 
 let low=30,high=148;
 if(pattern===1){low=54;high=184;h2+=18}
 if(pattern===2){low=17;high=125;h1+=6;h2+=24}
 if(pattern===3){low=17;high=140;terrainAt(x+253,y-61,73)}
 if(pattern===4){low=40;high=183;h1-=8;h2+=8}
 if(tier>=2&&i%3===1){low=164;high=39;h2+=12}
 let u=terrainAt(x+low,h1,91-tier*5),v=terrainAt(x+high,h2,93-tier*4);
 if(i===0){enemy(u,u.x+u.w*.55);arc(v.x+8,h2-24,4,(v.w-16)/3);loot(x+177,y-24,tier===0?3:2);trees.push([x+208,y,.8,-1])}
 else{if(i%2===1)enemy(v,v.x+v.w/2,tier>0?1:0);else arc(v.x+v.w/2-20,h2-20,3);
 loot(u.x+u.w/2,h1-23,i%3===2?'hp':1+((i+lv+1)%7));if(i%3===1)trees.push([x+width-20,y,.65+tier*.04,-1])}
 if(i%2===0)arc(x+32,y-23,4,20,6);else arc(x+122,y-40,4,18,8);
 enemy(p,x+width-62,(i+tier)%4===2?2:tier>0&&i%2?1:0);
 if(tier>=1&&i%2===0||tier>=3)spikes.push({x:x+128,y,w:24+tier*4});
 if(tier>=2&&i>0&&i%2===0)enemy(u,u.x+u.w*.6,1);
 if(hasSecret()&&[0,2,4].includes(i)){
  const gemX=v.x+v.w/2;
  pick=pick.filter(a=>a.type!=='coin'||Math.abs(a.x-gemX)>20||Math.abs(a.y-h2)>32);
  loot(gemX,h2-22,'shard');
 }
 if(lv===5&&i%2===0){let sky=terrainAt(x+width-70,112,64);arc(sky.x+10,92,3,20,5)}
 if(lv===6&&i%2){v.moving=true;v.base=v.x;v.liftEnemy=true}
 if(lv===8){arc(x+width-91,y-54,4,19,17);if(i%2===0)loot(x+width-30,y-23,7)}
 if(i===2||i===5||i===8)checks.push({x:x+18,y});
 if(i===1||i===4||i===6)loot(x+width-25,y-26,(i===1?6:i===4?7:3));
 let nextGap=gap+(i%3)*6;
 if(starts.includes(i-1)||starts.includes(i+1)){
  nextGap=starts.includes(i-1)?104:96;
  arc(x+width-6,y-35,5,(nextGap+12)/4,16);
 }else if(tier>=2 && i%3===1){
  nextGap+=72;let mid=terrainAt(x+width+nextGap/2-29,y-30,58);
  mid.base=mid.x;mid.moving=true;arc(mid.x+6,mid.y-24,3,22,7);
 }else arc(x+width-8,y-34,4,(nextGap+14)/3,18);
 x+=width+nextGap;
 if(starts.includes(i-1))makeCave(roofs,x,heights[(pattern+1)%5]);
}

if(lv<3){makeFork(x);return}
let final=terrainAt(x,245,550,true);trees.push([x+548,245,.83,-1]);lengthX=x+550;
checks.push({x:x+15,y:245});loot(x+42,220,'hp');loot(x+84,220,7);
enemy(final,x+344,2,true);
const boss=E.at(-1);boss.max=boss.hp=round((mode==='coop'?535:340)*([1,1,1,1,1.2,.83,1.04,.96,1.3][lv]??(1.12+(lv%4)*.09)));
terrainAt(x+128,182,82);terrainAt(x+270,154,90);loot(x+165,160,4);
if(lv===8||lv===4)enemy(T.at(-1),x+318,1);
doors.push({x:x+485,y:245,to:null,lane:0});
}
const roofBase=270,headroom=26,caveFloor=434;
function makeCave(roofs,end,nextY){
 const [a,b]=roofs,start=a.x-96,exit=b.x+b.w;
 const entryY=caves.length?T.find(t=>t.floor&&t.x+t.w===start).y:245;
 const c={start,end,exit,roofs,entryY,nextY,index:caves.length};
 caves.push(c);
 for(const t of roofs)t.bottom=roofBase;
 // Slatted bridges can be dropped through. Keep a landing below each shaft.
 for(const [edge,width,y] of [[start,96,entryY],[exit,end-exit,nextY]]){
  const bridge=terrainAt(edge,y,width);bridge.bridge=true;
  const ledge=terrainAt(edge+15,306,width-30);ledge.bridge=true;
  const inward=edge===start?edge+38:edge-22;
  terrainAt(inward,370,78).mine=true;
  loot(edge+width/2,282);
  loot(inward+39,349);
 }
 const alternate=(lv+c.index)%2, deep=tier>=2||c.index;
 const pit=alternate?a.x+a.w*.56:b.x+b.w*.38;
 const gap=deep?62+tier*5:0;
 const floor=(x,w)=>{const t=terrainAt(x,caveFloor,w,true);t.mine=true;return t};
 const left=floor(start,pit-start),right=floor(pit+gap,end-pit-gap);
 const center=(a.x+a.w+b.x)/2;
 terrainAt(center-34,312,68).bridge=true;
 terrainAt(center+(alternate?-78:-12),369,90).mine=true;
 arc(center-23,291,3,23,7);
 for(const [j,t] of roofs.entries()){
  const mid=t.x+t.w*.5;
  const high=terrainAt(mid-48,350+j*8,96);high.mine=true;
  const overPit=(j===0)===!!alternate;
  if(deep&&overPit){high.moving=true;high.base=high.x}
  if(j===c.index)loot(mid,high.y-23,deep?7:6);
  else loot(mid,high.y-23,'hp');
  arc(mid-71,399,5,33,15);
  if(!overPit||!gap){
   const surface=j?right:left;
   enemy(surface,mid+63,deep&&j?1:0);
   if(deep)spikes.push({x:mid-67,y:caveFloor,w:32});
  }
 }
 if(gap)arc(pit-5,395,4,(gap+10)/3,15);
}
// S1 has a deep entry chamber, two split galleries and a lower boss arena.
const entryWall=410,arenaWall=2940;
function deepRoom(x){return inMine()&&(x<entryWall||x>arenaWall)}
function makeCrystalMine(){
 lengthX=3660;
 const stone=(x,y,w,floor=false)=>Object.assign(terrainAt(x,y,w,floor),{mine:true});
 const ledge=(x,y,w,moves=false)=>{
  const t=stone(x,y,w);
  if(moves)Object.assign(t,{moving:true,base:x});
  return t;
 };
 stone(0,caveFloor,entryWall,true);
 arc(115,406,5,18,15);loot(218,412,6);
 ledge(241,370,104);ledge(324,306,86);arc(280,345,3,21,9);loot(372,282);
 const landing=stone(entryWall,245,250,true);
 checks.push({x:442,y:245});enemy(landing,592);
 ledge(501,180,97);loot(546,158,4);
 // Each upper path crosses a break in the rock above a deeper mining tunnel.
 for(const [start,firstWidth,secondX,secondWidth] of [[660,288,1136,276],[1820,300,2296,300]]){
  const a=stone(start+96,245,firstWidth,true),b=stone(secondX,245,secondWidth,true);
  const end=b.x+b.w+104;
  makeCave([a,b],end,245);
  arc(start+7,211,5,20,15);
  ledge(a.x+26,184,85);arc(a.x+40,161,4,19,7);
  ledge(a.x+156,130,96,true);loot(a.x+205,107,7);
  enemy(a,a.x+185,2);spikes.push({x:a.x+84,y:245,w:30});
  arc(a.x+a.w-5,211,5,(b.x-a.x-a.w+10)/4,20);
  const perch=ledge(b.x+64,177,110);
  enemy(perch,b.x+118,1);enemy(b,b.x+b.w-45,0);
  loot(b.x+35,223,'hp');arc(b.x+80,220,4);
  stone(end,245,(end===1516?1820:arenaWall)-end,true);
  checks.push({x:end+18,y:245});
  loot(end+73,222,'hp');loot(end+136,222,6);
 }
 const shelf=ledge(1660,179,95);enemy(shelf,1702,1);
 ledge(arenaWall,306,96);ledge(arenaWall+68,370,94);
 arc(arenaWall+14,280,3,22,6);loot(arenaWall+124,348,7);
 const arena=stone(arenaWall,caveFloor,lengthX-arenaWall,true);
 checks.push({x:arenaWall+170,y:caveFloor});loot(arenaWall+195,411,'hp');
 ledge(arenaWall+254,364,92);ledge(arenaWall+412,328,101);
 ledge(arenaWall+436,254,108);
 enemy(arena,arenaWall+449,2,true);
 doors.push({x:lengthX-69,y:caveFloor,to:null,lane:0});
}
function makeVault(x){
 const a=terrainAt(x,245,86,true),b=terrainAt(x+182,245,128,true);
 a.bottom=b.bottom=roofBase;
 vault={start:x,end:x+310,entryY:245,nextY:245,roofs:[a,b]};
 terrainAt(x+86,245,96).bridge=true;
 terrainAt(x+101,306,66).bridge=true;
 terrainAt(x+82,370,82).mine=true;
 terrainAt(x,caveFloor,310,true).mine=true;
 loot(x+134,281);loot(x+123,348);
 doors.push({x:x+246,y:caveFloor,to:routes[lv][2],lane:2});
}
function underpass(x){
 if(vault&&x>=vault.start&&x<=vault.end)return vault;
 return caves.find(c=>x>=c.start&&x<=c.end);
}
function caveMotion(p,oldX,oldY,predicting=false){
 if(inMine()&&oldY>245){
  if(oldX<entryWall)p.x=Math.min(p.x,entryWall-5);
  if(oldX>arenaWall)p.x=Math.max(p.x,arenaWall+5);
 }
 const c=underpass(oldX);
 if(!c)return;
 if(oldY>c.entryY)p.x=Math.max(c.start+5,p.x);
 if(oldY>c.nextY)p.x=Math.min(c.end-5,p.x);
 for(const t of c.roofs){
  const over=x=>x>t.x-5&&x<t.x+t.w+5;
  if(!over(p.x))continue;
  if(oldY>=roofBase+headroom){
   if(p.y<roofBase+headroom){p.y=roofBase+headroom;p.vy=0}
  }else if(oldY>t.y&&p.y>t.y&&!over(oldX)){
   p.x=oldX;
  }
 }
 if(!predicting&&c!==vault&&p.y>roofBase+headroom&&p.x>c.roofs[0].x+40&&p.x<c.exit-40)
  usedCaves.add(c.index);
}
function makeFork(x){
 forkX=x;lengthX=x+1040;
 checks.push({x:x+18,y:245});
 if(lv===1)makeVault(x);else terrainAt(x,245,310,true);
 loot(x+50,222,'hp');
 terrainAt(x+58,186,87);arc(x+72,164,3,22,8);
 terrainAt(x+161,134,130);
 if(hasSecret()&&!vault){terrainAt(x-16,130,95);doors.push({x:x+28,y:130,to:routes[lv][2],lane:2})}
 // Upper trail crosses a broken ridge. The lower road is patrolled.
 let low=terrainAt(x+352,245,280,true);enemy(low,x+510,lv===2?2:0);
 arc(x+302,215,4,18,18);arc(x+370,217,4,19,4);
 if(lv)spikes.push({x:x+442,y:245,w:29});
 let ground=terrainAt(x+684,245,356,true);enemy(ground,x+801,lv===1?1:0);
 arc(x+621,208,4,23,14);loot(x+723,221,3);
 let ridge=terrainAt(x+353,111,103);arc(ridge.x+11,88,5,20,9);
 let upper=terrainAt(x+522,128,96);enemy(upper,x+568,lv===2?1:0);
 let step=terrainAt(x+681,109,81);if(lv){step.moving=true;step.base=step.x}
 arc(x+691,87,4,19,8);terrainAt(x+823,134,217);
 // Both roads remain reachable if the player drops down.
 terrainAt(x+745,185,61);
 doors.push({x:x+956,y:134,to:routes[lv][0],lane:0},{x:x+956,y:245,to:routes[lv][1],lane:1});
 trees.push([x+1044,245,.74,-1]);
}
function enterDoor(p){
 if(mode==='duel'||!p.ground||phase!=='play')return;
 let door=doors.find(d=>Math.abs(p.x-d.x)<=16&&Math.abs(p.y-d.y)<2);
 if(!door)return;
 if(door.lane===2&&shards<3){if(!timer)msg('碎片 '+shards+' / 3　探索高处的平台');return}
 if(E.some(e=>e.boss&&e.hp>0)){if(!timer)msg('先击败守卫，再进入传送门');return}
 chosen=door.to;
 score+=door.lane===2?1000:500;
 if(!cleared.includes(lv))cleared.push(lv);
 if(chosen!==null&&!visited(chosen))seen.push(chosen);
 finish(chosen===null?'已通关 · '+stages[lv][0]:door.lane===2?'发现隐藏关卡':floorName(door.y)+'通关','金币 '+count+'　 得分 '+score,true)
}
function reset(l=lv,m=mode){
if(l!==lv||m!==mode)showSigns=false;
vault=null;caves=[];usedCaves.clear();depth=0;zoom=1;
lv=l;mode=m;tier=[0,1,2,3,4,2,3,2,4][lv]??(3+(lv-9)%2);theme=[0,1,2,3,4,0,2,2,4][lv]??finales[lv-9][2];
doors=[];chosen=null;shards=0;forkX=0;
controls[0][4]=mode==='solo'?'space':'f';
C.setAttribute('aria-label',mode==='solo'?'单人闯关，空格射击，Q 换枪':'P1 按 F 或左 Shift 射击，P2 按 L 射击');
cam=0;tick=0;count=score=timer=shake=0;T=[];trees=[];E=[];checks=[];pick=[];bullets=[];sparks=[];spikes=[];wins=[0,0];checkpoint=78;respawn={x:78,y:245};makeMap();buildLayers();P=[player(0,78)];if(mode!=='solo')P.push(player(1,mode==='duel'?642:115));if(inMine()){
 respawn.y=caveFloor;depth=caveFloor-256;
 for(const p of P){p.y=caveFloor;p.onFloor=true}
}
clearKeys();phase='ready';$('#shade').hidden=true;$('#mode span').textContent=names[mode];$('#levels').hidden=mode==='duel';$('#guides').hidden=mode==='duel';syncSigns();icon($('#pause canvas'),'pause');hints();net.afterReset();draw()}
const names={solo:'单人闯关',coop:'双人合作',duel:'双人对决'};
function hit(p,d,owner){if(p.dead||p.safe)return;p.hp=Math.max(0,p.hp-d);p.safe=66;shake=4;fx(145,.19,'sawtooth',40);burst(p.x,p.y-14,'#ff514a');if(p.hp)return;
p.dead=105;if(mode==='duel'){wins[owner]++;if(wins[owner]>=5)finish('玩家 '+(owner+1)+' 获胜',wins.join('  :  '),false)}
else if(P.every(a=>a.dead))finish('挑战失败','第 '+levelPlus()+' 关 · '+stages[lv][0]+'　 得分 '+score,false)}
function hurt(e,d,i){if(e.hp<=0)return;e.hp-=d;e.hit=4;if(i===6)e.frost=120;burst(e.x,e.y-9,guns[i][1],4);if(e.hp<=0){score+=e.boss?1500:100+e.type*50;burst(e.x,e.y-12,'#ffbb54',18);if(e.boss){msg(routes[lv]?'守卫已击败，三层和地下二层的门已开启':'守卫已击败，前往'+floorName(doors[0].y)+'终点');shake=7;fx(160,.38,'triangle',900)}}}
function shoot(p){let i=p.gun,a=guns[i];p.cd=a[3];p.ammo[i]--;let y=p.y-11,x=p.x+14*p.dir;for(let k=i===2?-2:0;k<=(i===2?2:0);k++)bullets.push({x,y,vx:a[4]*p.dir,vy:i===5?-2.25:k*.75,i,d:a[5],owner:p.id,life:i===2?30:95,hits:new Set});
burst(x+4*p.dir,y,a[1],4);fx([360,270,150,110,790,130,640,190][i],i===3?.25:.1,i===0?'square':'sawtooth',70);
if(!p.ammo[i]){p.gun=0;msg('弹药耗尽，已切换手枪')}}
function change(p){for(let i=1;i<8;i++){let j=(p.gun+i)%8;if(p.ammo[j]){p.gun=j;fx(660);return}}msg('拾取发光武器后即可切换')}
function restore(p){let safe=respawn;if(mode==='coop'){let mate=P.find(a=>a!==p&&!a.dead&&a.ground);if(mate)safe=mate;else if(safe.x<cam+10){let ground=T.find(t=>t.floor&&t.x+t.w>cam+60&&t.x<cam+W-60);if(ground)safe={x:Math.max(ground.x+18,cam+25),y:ground.y}}}
p.x=safe.x;p.y=safe.y;p.vy=p.vx=0;p.jumps=0;p.safe=105;p.ground=true;p.drop=0;p.onFloor=!!safe.onFloor||safe===respawn;if(mode==='solo'){cam=clamp(p.x-160,0,lengthX-W);depth=Math.max(0,p.y-256)}}
const controls=[['a','d','w','s','space','q'],['arrowleft','arrowright','arrowup','arrowdown','l','k']];
// Shared by authoritative simulation and visual prediction on the guest.
function moveBody(p,dir,jump,fall,predicting){
if(dir)p.dir=dir;
p.vx=2.25*dir;
if(jump&&p.jumps<2){p.vy=p.jumps?-5.3:-6.15;p.jumps++;p.ground=false;if(!predicting){fx(330,.13,'triangle',710);burst(p.x,p.y-2,'#fff4be',4)}}
if(fall&&p.ground&&!p.onFloor){p.drop=10;p.y+=2}

const oldX=p.x;
p.x=clamp(p.x+p.vx,10,lengthX-10);if(mode==='coop')p.x=clamp(p.x,cam+11,cam+W-11);
let old=p.y;p.vy=Math.min(7,p.vy+.24);p.y+=p.vy;
if(caves.length||vault||inMine())caveMotion(p,oldX,old,predicting);
deepMotion(p,oldX,old);
const ceiling=layered()?-174:54;
if(p.y<ceiling){p.y=ceiling;p.vy=0}
p.ground=false;for(let t of T){if(p.x+5<t.x||p.x-5>t.x+t.w||p.vy<0||p.drop&&!t.floor||old>t.y+.01||p.y<t.y)continue;p.y=t.y;p.vy=0;p.ground=true;p.onFloor=t.floor;p.jumps=0;break}
}
function updatePlayer(p){if(p.dead){if(--p.dead<=0){Object.assign(p,player(p.id,p.id?642:78));if(mode==='coop')restore(p);p.safe=95}return}
let [left,right,up,down,fire,swap]=controls[p.id];
if(p.safe)p.safe--;if(p.cd)p.cd--;if(p.drop)p.drop--;
moveBody(p,Number(!!key[right])-Number(!!key[left]),press[up],press[down],false);
if(press[swap])change(p);
if(p.ground&&p.y<48&&layered())visitedSky=true;
if(p.ground&&p.y>deepCeiling)visitedDeep=true;
if(p.y>(deepAt(p.x)?bottomY+34:deepRoom(p.x)||underpass(p.x)?caveFloor+34:332)){p.safe=0;hit(p,25,1-p.id);if(!p.dead)restore(p);return}
if((key[fire]||press[fire]||(!p.id&&mode!=='solo'&&(key.shiftleft||press.shiftleft)))&&!p.cd)shoot(p);
for(let t of spikes)if(p.y>t.y-9&&p.y<t.y+4&&p.x>t.x-3&&p.x<t.x+t.w+3)hit(p,15+lv*2,1-p.id);
for(let a of pick){if(a.gone||Math.abs(a.x-p.x)>14||Math.abs(a.y-p.y+13)>20)continue;let i=a.type;if(i==='coin'){count++;score+=10;fx(920,.12,'sine',1460)}
else if(i==='shard'){shards++;score+=75;msg(shards===3?'碎片集齐！秘门已开启':'秘境碎片 '+shards+' / 3');fx(820,.35,'sine',2000)}
else if(i==='hp'){if(p.hp===100)continue;let heal=Math.min(100-p.hp,40);p.hp+=heal;msg('恢复生命 +'+heal);fx(610,.22,'triangle',1250)}
else{p.ammo[i]=Math.min(2*guns[i][2],p.ammo[i]+guns[i][2]);p.gun=i;msg(guns[i][0]+'  +'+guns[i][2]);fx(470,.22,'triangle',1300)}
a.gone=true;burst(a.x,a.y,gold);if(mode==='duel')a.returnAt=tick+390}
for(let a of checks)if(p.y<=a.y+6&&p.x>=a.x&&a.x>checkpoint){checkpoint=a.x;respawn=a;msg('已激活检查点');fx(600,.2,'sine',1200)}
enterDoor(p)}
function updateEnemy(e){
if(e.x<cam-50||e.x>cam+W+30||e.hp<=0)return;
let t=P.filter(p=>!p.dead&&(band(p.y)===band(e.y)||(deepRoom(e.x)&&deepRoom(p.x)&&p.y<=deepCeiling))).sort((a,b)=>Math.abs(a.x-e.x)-Math.abs(b.x-e.x))[0];if(!t)return;
let d=t.x-e.x,r=e.boss?133:48,pace=(e.boss?1.04:.39+tier*.085)*(e.frost?.23:1);
if(e.frost)e.frost--;if(e.hit)e.hit--;
if(Math.abs(d)<95&&Math.abs(t.y-e.y)<22&&e.type!==1)e.dir=Math.sign(d)||1;
let left=Math.max(e.p.x+12,e.home-r),right=Math.min(e.p.x+e.p.w-12,e.home+r);
e.x+=e.dir*pace;if(e.x<left||e.x>right){e.dir*=-1;e.x=clamp(e.x,left,right)}
if((e.type===1||e.boss)&&--e.cd<=0&&Math.abs(d)<310){e.cd=e.boss?75:146-tier*11;e.dir=Math.sign(d)||1;let speed=1.65+tier*.17;
for(let k=e.boss?-1:0;k<=(e.boss?1:0);k++){let angle=Math.atan2(t.y-12-(e.y-(e.boss?24:10)),d)+k*.22;bullets.push({x:e.x,y:e.y-(e.boss?24:10),vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,i:-1,d:e.boss?18:12,life:145,owner:-1,hits:new Set})}}
for(let p of P)if(!p.dead&&Math.abs(p.x-e.x)<(e.boss?24:15)&&p.y>e.y-(e.boss?38:18)&&p.y<e.y+22)hit(p,(e.boss?23:12)+tier*2,-1)}
function updateShot(b){b.life--;b.x+=b.vx;b.y+=b.vy;if(b.i===5)b.vy+=.125;let ai=b.owner===-1;
let targets=ai||mode==='duel'?P.filter(p=>p.id!==b.owner&&!p.dead):E.filter(e=>e.hp>0);
if(T.some(t=>b.x>t.x&&b.x<t.x+t.w&&(t.floor&&b.y>=t.y&&b.y<(t.bottom??Infinity) || b.i===5&&b.y>=t.y&&b.y-b.vy<t.y)))b.life=0;
for(let a of targets){if(b.hits.has(a)||Math.abs(b.x-a.x)>(a.boss?21:10)||b.y<a.y-(a.boss?42:ai||mode==='duel'?26:20)||b.y>a.y)continue;
if(b.i!==3&&b.i!==5){b.hits.add(a);if(a.id!=null)hit(a,b.d,b.owner);else hurt(a,b.d,b.i)}
if(b.i!==4){b.life=0;break}}
if(b.life<=0&&(b.i===3||b.i===5)){burst(b.x,b.y,guns[b.i][1],26);shake=3;fx(94,.21,'sawtooth',33);for(let a of targets)if(Math.hypot(a.x-b.x,a.y-10-b.y)<43){if(a.id!=null)hit(a,b.d,b.owner);else hurt(a,b.d,b.i)}}}
function step(){tick++;
for(let t of T)if(t.moving){let old=t.x;t.x=t.base+sin(tick*.034)*19;if(t.liftEnemy)for(let e of E)if(e.p===t){e.home+=t.x-old;e.x+=t.x-old}for(let p of P)if(p.ground&&p.y===t.y&&p.x>=old-5&&p.x<=old+t.w+5)p.x+=t.x-old}if(timer)timer--;if(shake)shake--;
for(let p of P){updatePlayer(p);if(phase!=='play')return}
let live=P.filter(p=>!p.dead);if(mode!=='duel'&&live.length){let xs=live.map(p=>p.x),goal=clamp(Math.max(...xs)-212,0,lengthX-W);if(live.length>1)goal=Math.min(goal,Math.min(...xs)-15);cam=clamp(cam+(goal-cam)*.13,0,lengthX-W);if(live.length>1&&Math.max(...xs)-Math.min(...xs)>W-65&&!timer)msg('靠近队友，一起前进')}
// Keep the two players in view even when one stays on the ridge.
if(live.length&&mode!=='duel')trackHeight(live);
for(let e of E)updateEnemy(e);for(let b of bullets){if(phase!=='play')break;updateShot(b)}bullets=bullets.filter(b=>b.life>0&&b.x>cam-70&&b.x<cam+W+70&&b.y<bottomY+10);
for(let a of pick)if(a.returnAt===tick)a.gone=false;
for(let a of sparks){a.x+=a.vx;a.y+=a.vy;a.vy+=.14;a.life--}sparks=sparks.filter(a=>a.life>0);
net.stepped();for(let k in press)delete press[k]}

const treeCache=new Map();
function cachedTree(x,y,s,lv,dir){
let img=treeCache.get(lv);
if(!img){img=document.createElement('canvas');img.width=230;img.height=207;g=img.getContext('2d');tree(96,202,1,lv,1);g=ctx;treeCache.set(lv,img)}
local(x,y,s,()=>g.drawImage(img,-96,-202),dir)}
function cachedPlatform(p){
if(p.bridge){planks(p);return}
if(p.island||p.summit)floatingRock(p);
if(!p.img){let img=document.createElement('canvas');img.width=p.w+4;img.height=(p.bottom??(p.mine?caveFloor+110:H))-p.y+8;g=img.getContext('2d');g.translate(-round(p.x)+2,-p.y+7);terrain(p,theme);g=ctx;p.img=img}g.drawImage(p.img,round(p.x)-2,p.y-7);if(p.moving){box(p.x+7,p.y+9,p.w-14,2,cyan);box(p.x+25,p.y+12,8,2,white)}}
function draw(){g=ctx;g.setTransform(2,0,0,2,0,0);g.imageSmoothingEnabled=false;let pic=images[stages[lv][2]];box(0,0,600,300,'#728dbc');
if(inMine())mineBackdrop(pic);else if(pic.naturalWidth){g.imageSmoothingEnabled=true;g.drawImage(pic,-(cam/lengthX)*48,-10,650,325);g.imageSmoothingEnabled=false}
if(lv===1)box(0,0,600,300,'#ff772e38');if(lv===4)box(0,0,600,300,'#ce1cff2a');
if(lv===6)box(0,0,600,300,'#4bd2ff33');if(lv===8)box(0,0,600,300,'#9c19ef35');
if(lv>=9)box(0,0,600,300,finales[lv-9][6]);
if(layered()&&depth<0)highAir();
g.save();g.scale(600/W,600/W);
g.translate(W*(1-zoom)/2,0);g.scale(zoom,zoom);g.translate(0,48/zoom-round(depth));g.translate(-round(cam)+(shake?round(sin(clock*3)*shake):0),shake?round(sin(clock)*shake*.5):0);
const extra=W*(1/zoom-1)/2;
let visible=(x,r=50)=>x+r>cam-extra&&x-r<cam+W+extra;
for(let [x,y,s,dir] of trees)if(visible(x,140))cachedTree(x,y,s,theme,dir);
for(let j=0;j<32;j++){let x=(j*143+clock*.29+sin(clock*.03+j)*6)%(W+30)+cam-15,y=(j*41+clock*(.22+rnd(j)*.22))%360-48;box(x,y,2+sin(clock*.08+j),1.5,lv>1?'#ffe980b8':'#ffd8e4');box(x+1,y-1,1,1,lv>1?'#ff6764':'#ff8faa')}
if((depth>0||zoom<1)&&(!inMine()||depth>180||zoom<.98)){
 const l=cam-extra-4,w=W+2*extra+8;
 box(l,312,w,1500,'#100e28');
 for(let i=0;i<10;i++)box(l,272+i*4,w,4,'#100e28'+(15+i*24).toString(16).padStart(2,'0'));
}
if(inMine())mineDetails(visible);
if(vault&&visible((vault.start+vault.end)/2,(vault.end-vault.start)/2))drawVault(vault.start,vault.end-vault.start);
for(const c of caves)if(visible((c.end+c.start)/2,(c.end-c.start)/2+150))drawCave(c);
for(const r of basements)if(visible((r.start+r.end)/2,(r.end-r.start)/2))drawDeep(r);
if(mode!=='duel'){if(showSigns&&cam<160)sign(133,245);for(let a of checks)if(visible(a.x))sign(a.x,a.y,true,checkpoint>=a.x);drawRoutes(visible)}
for(let p of T)if(p.x+p.w>cam-extra&&p.x<cam+W+extra)cachedPlatform(p);
for(let a of spikes)for(let x=a.x;x<a.x+a.w;x+=8)for(let j=0;j<10;j++){box(x+j*.4,a.y-j,8-j*.8,1,'#3c1931');if(j<9)box(x+j*.4+1,a.y-j,5-j*.5,1,j>6?'#ffdd87':'#ff4846')}
for(let a of pick)if(!a.gone&&visible(a.x))a.type==='shard'?crystal(a.x,a.y+sin(clock*.07)*2):pickup(a);
for(let e of E)if(e.hp>0&&visible(e.x))beast(e);
for(let p of P)if(!p.dead)hero(p);
for(let b of bullets){let c=b.i<0?'#ff4657':guns[b.i][1];box(b.x-b.vx,b.y,Math.abs(b.vx)*1.2,2,c+'77');let r=b.i===3||b.i===5||b.i===-1?4:2;cut(b.x-r,b.y-r,r*2,r*2,c,1);box(b.x-1,b.y-1,2,2,white)}
for(let a of sparks)box(a.x,a.y,2,2,a.c);g.restore();hud();if(layered())heightHud();
if(timer>0){let w=toast.length*9+22;cut(300-w/2,77,w,19,'#11152ae8');label(toast,300,87,9,'#ffe6aa','center')}
if(mode==='coop')for(let p of P)if(p.dead)label('P'+(p.id+1)+' 即将复活',p.id?510:90,70,9,'#fff','center')}
function hints(){let h=(k,t)=>'<span>'+k.split(' ').map(x=>'<kbd>'+x+'</kbd>').join('')+' '+t+'</span>';
$('#hints').innerHTML=mode==='solo'?h('A D','移动')+h('W','二段跳')+h('S','下落')+h('空格','射击')+h('Q','换枪'):h('A D W S F/左Shift Q','P1')+h('← → ↑ ↓ L K','P2');
$('#turn').textContent=mode==='solo'?'横屏游玩体验更佳':'双人模式请连接键盘'}
function clearKeys(){for(let d of [key,press])for(let k in d)delete d[k];document.querySelectorAll('#pad .active').forEach(e=>e.classList.remove('active'))}
let before='ready',dialog='';
function popup(title,html,id){if(net.active()&&phase==='menu'&&dialog==='online'&&id!=='online')return;if(phase!=='menu')before=phase;$('#shade').dataset.view=id;phase='menu';dialog=id;clearKeys();$('#shade').hidden=false;$('.close').hidden=id==='finish';$('.panel h2').textContent=title;$('#body').innerHTML=html;$('#shade').scrollTop=0;icon($('#pause canvas'),'play')}
function close(){if(net.active()&&dialog==='online')return;if(phase!=='menu'||dialog==='finish')return;if(before==='ended'){showResult();return}phase=before;$('#shade').hidden=true;dialog='';icon($('#pause canvas'),'pause')}
const btn=(action,name,css='alt')=>'<button class="'+css+'" data-act="'+action+'">'+name+'</button>';
function pause(){if(net.remotePause())return;if(phase==='menu')return close();popup('游戏暂停','<p>'+(mode==='duel'?'先得 5 分获胜':'第 '+levelPlus()+' 关 · '+stages[lv][0]+(lv<3?'　 寻找传送门':routes[lv]?'　 击败守卫，选择出口':'　 击败守卫，进入终点门'))+'</p><div class="opts">'+btn('close','继续游戏','go')+btn('retry','重新开始')+(net.active()?btn('exitNet','退出房间'):btn('modes','切换模式'))+'</div>','pause')}
function modes(){popup('选择模式','<div class="choices">'+Object.keys(names).map((m,i)=>btn(m,names[m]+'<small>'+['向右闯关，穿越终点门','同屏闯关，共用键盘','同屏竞技，先得 5 分'][i]+'</small>','choice '+(mode===m?'sel':''))).join('')+'</div><p>单人用空格射击，也可用方向键移动。双人键位如下<br>移动　跳跃　下落　射击　换枪<br>P1　A D　W　S　F 或左 Shift　Q<br>P2　← →　↑　↓　L　K</p>','modes')}
function arsenal(){popup('武器图鉴','<div class="arsenal">'+guns.map((a,i)=>'<div class="arm '+(P[0].gun===i?'sel':'')+'"><canvas width="90" height="48"></canvas><div>'+a[0]+'<small>'+a[6]+'</small></div></div>').join('')+'</div><p>靠近自动拾取，按 Q 切换武器，P2 按 K 切换。</p>','arsenal');document.querySelectorAll('.arm canvas').forEach((c,i)=>{g=c.getContext('2d');gun(i,42,25,i===0?4.4:3);g=ctx})}
let result;
function finish(title,txt,ok){if(phase!=='play')return;save();fx(ok?400:280,.5,'triangle',ok?1200:55);result={title,txt,ok};showResult()}
function signText(){return showSigns?'隐藏路牌':'展示路牌'}
function syncSigns(){
 $('#signs span').textContent=signText();
 $('#signs').setAttribute('aria-pressed',String(showSigns));
 const notice=$('#replaySigns');
 if(notice)notice.hidden=!showSigns;
 const button=$('[data-act="signs"]');
 if(button){button.textContent=signText();button.setAttribute('aria-pressed',String(showSigns))}
}
function toggleSigns(){
 showSigns=!showSigns;syncSigns();draw();
}
function clue(after){
 const x=Math.max(...P.filter(p=>!p.dead).map(p=>p.x));
 if(!lv)return '跳上高台可以走上路，留在地面可以走下路。站在木桥上按 S 或 ↓ 可逐层下落，穿过矿洞后沿竖井跳回地面。';
 const rise='沿石阶跳上二层浮岛，借短平台和二段跳登上三层。';
 const dive='在木桥上反复按 S 或 ↓，每次落稳后再按一次。沿竖井下到地下二层，也能沿原路跳回。';
 const special=lv===1?'收集第 1、3、5 座浮岛上的碎片，到最后一面旗帜右边的木桥下井，向右进入水晶秘窟。':
  lv===2?'收集第 1、3、5 座浮岛上的碎片，在最后一面旗帜附近登上三层，寻找星落幻境的紫门。':'';
 const goals=doors.filter(d=>!after||d.to!==chosen).map(d=>d.to===null?floorName(d.y)+'终点':floorName(d.y)+' · '+stages[d.to][0]).join('　');
 const tips=[];
 if(inMine()&&!after&&x<entryWall)tips.push('先沿洞底右侧的两级石台向上跳。');
 if(lv>=3&&!after&&E.some(e=>e.boss&&e.hp>0))tips.push('击败'+guardians[lv]+'后才能通过终点区域的门。'+(inMine()?'守卫在矿道尽头右下方。':'守卫在一层。'));
 if(!after||!visitedSky||doors.some(d=>d.to!==chosen&&d.y<48))tips.push(rise);
 if(lv>=2||chosen!==7)tips.push(dive);
 if(special&&(!after||chosen!==routes[lv][2]))tips.push(special);
 if(goals)tips.push(goals);
 return tips.join('<br>');
}
function showTip(){
 popup('本关提示','<div class="explore">'+clue(false)+'</div><div class="opts">'+btn('close','继续游戏','go')+btn('signs',signText())+'</div>','hint');syncSigns();
}
function exploration(){
 const other=doors.filter(d=>d.to!==chosen).map(d=>stages[d.to][0]);
 const paths=other.length?'换个出口，还能前往<strong>'+other.join('、')+'</strong>。':'不同路线在守卫所在的区域汇合。';
 const detour=!lv?'木桥下还有矿道，重玩时可以试试。':!visitedSky?'下次可以从二层浮岛登上三层。':
  !visitedDeep?'下次可以沿井底木桥继续下到地下二层。':'你已探索三层和地下二层，也可以试试二层的浮岛路线。';
 return '<div class="explore"><b>本关还有其他走法</b><br>'+detour+'<br>'+paths+
  '<div class="aids"><button class="aid" data-act="clue" aria-expanded="false" aria-controls="clue">提示</button>'+
  btn('signs',signText(),'aid')+'<span id="replaySigns" hidden>重玩本关时显示</span></div><div id="clue" hidden>'+clue(true)+'</div></div>';
}
function toggleClue(){
 const detail=$('#clue'),b=$('[data-act="clue"]');
 detail.hidden=!detail.hidden;b.setAttribute('aria-expanded',String(!detail.hidden));b.textContent=detail.hidden?'提示':'收起提示';
 if(!detail.hidden)detail.scrollIntoView({block:'nearest'});
}
function showResult(){let {title,txt,ok}=result;phase='ended';popup(title,'<p class="stats">'+txt+'</p>'+(ok?exploration():'')+'<div class="opts">'+(ok&&chosen!==null?btn('next','前往 '+stages[chosen][0],'go'):'')+btn('retry',mode==='duel'?'再战一局':'重玩本关',ok&&chosen!==null?'alt':'go')+btn(mode==='duel'?(net.active()?'exitNet':'modes'):'levels',mode==='duel'?(net.active()?'退出房间':'切换模式'):'选择关卡')+'</div>','finish');syncSigns()}
$('#body').onclick=e=>{let a=e.target.closest('[data-act]')?.dataset.act;if(!a)return;if(/^lv[0-9]+$/.test(a)&&available(+a.slice(2)))return reset(+a.slice(2),mode==='duel'?'solo':mode);if(names[a])return reset(a==='duel'?0:lv,a);({exitNet:()=>net.leave(),clue:toggleClue,signs:toggleSigns,retry:()=>reset(),next:()=>reset(chosen),modes,levels:stagesMenu,close})[a]()};
$('#tip').onclick=showTip;$('#signs').onclick=toggleSigns;
$('.close').onclick=close;$('#shade').onclick=e=>{if(e.target===$('#shade'))close()};$('#levels').onclick=stagesMenu;$('#mode').onclick=modes;$('#pause').onclick=pause;$('#guns').onclick=arsenal;
$('#full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await $('#app').requestFullscreen()}catch{msg('当前浏览器不支持全屏');if(phase==='ready')phase='play'}};
function down(k){if(net.input(k,true))return;if(phase==='menu')return;if(phase==='ready'){phase='play';soundtrack.start()}if(!key[k])press[k]=true;key[k]=true}
// Use physical QWERTY positions even when an IME changes event.key.
function actionKey(e){
 const code=e.code||'';
 if(code==='ShiftLeft')return net.active()?(net.guest()?'space':'f'):'shiftleft';
 if(code==='Space'||e.key===' '||e.key==='Spacebar')return net.active()&&!net.guest()?'f':'space';
 const k=/^Key[A-Z]$/.test(code)?code.slice(3).toLowerCase():(/^Arrow/.test(code)?code:e.key||'').toLowerCase();
 if(mode==='solo'||net.active()){
  if(net.active()&&['space','f','l','shiftleft'].includes(k))return net.guest()?'space':'f';
  if(net.active()&&k==='k')return 'q';
  const i=controls[1].indexOf(k);
  if(i>=0&&i<4)return controls[0][i];
 }
 return k;
}
addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey||e.target?.tagName==='INPUT'&&e.key!=='Escape')return;
 const k=actionKey(e);
 if(k==='escape'){e.preventDefault();if(!e.repeat)pause();return}
 if(phase==='menu'){
  if(k==='space'&&(e.repeat||!e.target.closest?.('#shade button')))e.preventDefault();
  return;
 }
 if(k==='space'&&mode!=='solo'&&!net.active()){e.preventDefault();return}
 if(net.guest()&&k==='space'){e.preventDefault();if(!e.repeat)down(k);return}
 if(!(k==='shiftleft'&&mode!=='solo')&&!controls[0].includes(k)&&(mode==='solo'||!controls[1].includes(k)))return;
 e.preventDefault();if(!e.repeat)down(k);
});
addEventListener('keyup',e=>{const k=actionKey(e);if(!net.input(k,false))key[k]=false});
addEventListener('blur',()=>{clearKeys();net.clearInput();if(phase==='play'&&!net.guest())pause()});
document.querySelectorAll('#pad button').forEach(b=>{const touchKey=()=>b.dataset.k==='space'&&!net.guest()?controls[0][4]:b.dataset.k;b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);b.classList.add('active');down(touchKey())};b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>{b.classList.remove('active');if(!net.input(touchKey(),false))key[touchKey()]=false}});
let last,acc=0;
function frame(t){soundtrack.update();acc+=Math.min(80,t-(last??t));last=t;while(acc>=1000/60){if(phase!=='menu')clock++;if(phase==='play'){if(net.guest())net.animate();else step()}acc-=1000/60}if(phase!=='menu')draw();requestAnimationFrame(frame)}
save();soundtrack.init();reset();net.init();requestAnimationFrame(frame);

function stagesMenu(){
 const col=arr=>'<div class="branch">'+arr.map(node).join('')+'</div>';
 function node(i){
  const [name,rank,img]=stages[i],open=available(i),secret=(i===7||i===8)&&!open;
  const parent=routes.findIndex(r=>r.includes(i)),lane=parent<0?-1:routes[parent].indexOf(i);
  const tag=i>=9?(lane?'地下二层':'三层'):i===7?'井底秘门':i===8?'空岛秘门':i<=2?rank:lane?i===3?'一层':'地下二层':'三层';
  const active=i===lv?'here':'',status=cleared.includes(i)?'✓':i===lv?'当前':'';
  return '<button class="node '+active+(open?'':' secret')+'" style="--trail:'+(pathColors[lane]||'#a8bcff')+'" '+
   (open?'data-act="lv'+i+'"':'disabled')+' title="'+(open?name+' · '+rank:secret?'收集三枚碎片开启秘门':'先通过'+stages[parent][0])+'">'+
   '<div class="thumb t'+i+'" style="background-image:url('+img+'.png)"></div>'+
   '<div><b>'+(secret?'未知秘境':name)+'</b><small>'+codes[i]+' · '+(open?tag:secret?'收集碎片':'待解锁')+'</small></div>'+
   (status?'<em>'+status+'</em>':'')+'</button>';
 }
 const wire=group=>'<div class="wire">'+group.map(i=>'<div class="spokes">'+routes[i].map((id,j)=>'<i style="--line:'+(visited(id)?pathColors[j]:'#536387')+'"></i>').join('')+'</div>').join('')+'</div>';
 const last='<div class="branch last">'+third.map(id=>'<div class="pair">'+routes[id].map(node).join('')+'</div>').join('')+'</div>';
 popup('关卡路线','<div class="route-head"><b>第一关</b><b>第二关</b><b>第三关</b><b>第四关 · 双分支</b></div>'+
 '<div class="route-map">'+col([0])+wire([0])+col([1,2])+wire([1,2])+col(third)+wire(third)+last+
 '</div><p class="route-help">第三关击败守卫后，从<strong>三层金门</strong>或<strong>地下二层青门</strong>进入第四关。通过该关后，两条分支均可重玩。</p>','tree');
}
