'use strict';
// The array order preserves previously saved stage IDs.
const third=[5,3,7,6,4,8];
const finales=[
 ['天风回廊','dawn',0,8,82,'风铃武卫','#ffbd5d23'],
 ['沉钟石殿','night',2,9,89,'沉钟石像','#04afad30'],
 ['赤霞火塔','lava',3,9,88,'炎翼赤龙','#ff5d2236'],
 ['黑曜地炉','lava',4,10,98,'黑曜魔像','#54127546'],
 ['晶羽王庭','crystal',2,8,86,'晶羽女王','#1dbde02b'],
 ['幽蓝矿心','crystal',4,9,94,'深渊晶兽','#12246d55'],
 ['极光云巅','night',2,9,93,'极光剑客','#45ffd343'],
 ['冰封暗河','crystal',2,10,90,'冰河巨灵','#578bff44'],
 ['残月孤城','night',4,10,97,'残月影将','#b452dc35'],
 ['无明深渊','lava',4,10,102,'暗夜领主','#24093a62'],
 ['星辉轨道','crystal',4,9,95,'星辉猎手','#ed52ff38'],
 ['永夜星核','night',3,10,101,'星核之主','#4936fb47']
];
const skyY=-24,bottomY=626,deepCeiling=458;
let basements=[],summits=[],visitedSky=false,visitedDeep=false;
const layered=()=>lv>=1&&mode!=='duel';
const deepAt=x=>basements.find(r=>x>=r.start&&x<=r.end);
const band=y=>y>deepCeiling?2:y>roofBase?1:0;
function floorName(y){
 if(y>deepCeiling)return '地下二层';
 if(y>roofBase)return '地下一层';
 if(y<48&&layered())return '三层';
 if(y<174)return '二层';
 return '一层';
}
function plank(x,y,w){return Object.assign(terrainAt(x,y,w),{bridge:true})}
function rack(x,y,w){return Object.assign(terrainAt(x,y,w),{mine:true,bottom:y+22})}
function shaft(x,y){
 plank(x-47,y,94);plank(x-37,y+64,74);rack(x-36,y+128,72);
 loot(x,y+41);loot(x,y+104);
}
// Cut a vertical shaft out of a solid slab. Retain the patrol's original object.
function cutShaft(t,x){
 const end=t.x+t.w;
 t.w=x-47-t.x;
 if(end>x+47)Object.assign(terrainAt(x+47,t.y,end-x-47,true),{bottom:t.bottom,mine:t.mine});
 shaft(x,t.y);
}
function excavate(start,end,openings,exitDoor=false){
 const room={start,end,openings,exitDoor};
 basements.push(room);
 const slabs=T.filter(t=>t.floor&&t.y===caveFloor&&t.x>=start&&t.x+t.w<=end+.01);
 for(const t of slabs)t.bottom=deepCeiling;
 for(const x of openings){
  const t=T.find(t=>t.floor&&t.y===caveFloor&&t.x<=x-47&&t.x+t.w>=x+47);
  cutShaft(t,x);
 }
 room.roofs=T.filter(t=>t.floor&&t.y===caveFloor&&t.x>=start&&t.x+t.w<=end+.01);
 const base=Object.assign(terrainAt(start,bottomY,end-start,true),{bottom:bottomY+95,mine:true});
 if(exitDoor)return;
 const mid=(start+end)/2;
 for(const side of [-1,1]){
  const dx=mid+side*151;
  const ra=rack(dx-51,548,102);
  if(side===1){ra.moving=true;ra.base=ra.x}
  loot(dx,523,side>0?7:'hp');
  arc(dx-44,601,5,22,11);
 }
 enemy(base,mid,lv%2?2:1);
 spikes.push({x:mid-80,y:bottomY,w:32});
 if(lv>=9)spikes.push({x:mid+60,y:bottomY,w:28});
 arc(mid-38,570,5,19,14);
}
function portalRoom(){
 if(vault)excavate(vault.start,vault.end,[vault.start+134],true);
 if(lv<2)return;
 const end=lengthX,start=inMine()?arenaWall:lv===2?end-356:end-550;
 const x=end-(inMine()?128:lv===2?112:92);
 if(!inMine()){
  const ground=T.find(t=>t.floor&&t.x===start&&t.y===245);
  ground.bottom=roofBase;
  cutShaft(ground,x);
  const roofs=T.filter(t=>t.floor&&t.x>=start&&t.y===245);
  vault={start,end,roofs,entryY:245,nextY:245,terminal:true};
  Object.assign(terrainAt(start,caveFloor,end-start,true),{mine:true,bottom:deepCeiling});
  arc(start+66,403,4,24,13);
  loot(start+35,410,7);
 }
 excavate(start,end,[x],true);
 const exitX=start+(end-start)*.31;
 const lower=doors.find(d=>d.lane===1||d.to===null);
 if(lower){lower.x=round(exitX);lower.y=bottomY;lower.lane=1}
}
function makeSky(){
 // Retain existing shard and weapon positions on the new floating islands.
 for(const t of T)if(!t.floor&&!t.bridge&&t.y<=163)t.island=true;
 const left=inMine()?520:169,end=lengthX-85;
 const n=Math.ceil((end-left)/207);
 for(let k=0;k<=n;k++){
  const cx=round(left+(end-left)*k/n),w=k===n?168:124+round(rnd(lv*47+k)*24);
  const y=k===n?skyY:skyY+round(16*sin(k*1.6+lv));
  const t=terrainAt(cx-w/2,y,w);t.summit=true;summits.push(t);
  if(k===n)continue;
  if(k%3===1)enemy(t,cx,(k+lv)%3);
  else if(k%5===3)loot(cx,y-23,3+(lv+k)%5);
  else arc(cx-36,y-21,5,18,11);
  if(k%3===2&&tier>=3){t.moving=true;t.base=t.x;t.liftEnemy=true}
 }
 // Access columns fill gaps in the second tier without flattening the islands.
 const climb=(x)=>{
  let island=T.filter(t=>t.island&&Math.abs(t.x+t.w/2-x)<105).sort((a,b)=>Math.abs(a.x+a.w/2-x)-Math.abs(b.x+b.w/2-x))[0];
  if(!island){island=terrainAt(x-49,127,98);island.island=true}
  const cx=round(island.x+island.w/2);
  if(!T.some(t=>t.y>164&&t.y<209&&Math.abs(t.x+t.w/2-cx)<110))terrainAt(cx-82,187,68);
  if(T.some(t=>t.rung&&t.x===cx-20))return;
  const step=terrainAt(cx-20,round((island.y+skyY)/2),76);
  step.rung=true;loot(cx+15,step.y-22);
 };
 for(let k=0;k<n;k+=2)climb(summits[k].x+summits[k].w/2);
 climb(end-85);
 if(lv===2){
  const secret=doors.find(d=>d.lane===2);
  const t=summits.reduce((a,b)=>Math.abs(a.x+a.w/2-secret.x)<Math.abs(b.x+b.w/2-secret.x)?a:b);
  t.moving=false;
  pick=pick.filter(a=>Math.abs(a.x-t.x-t.w/2)>85||a.y>30);
  E=E.filter(e=>e.p!==t);
  secret.x=t.x+t.w/2;secret.y=t.y;
 }
}
function buildLayers(){
 basements=[];summits=[];visitedSky=visitedDeep=false;
 if(!layered())return;
 if(lv>=2)for(const c of caves)excavate(c.start,c.end,[c.start+60,c.end-60]);
 if(lv>=3){
  const next=routes[lv];
  doors=next?[{x:lengthX-85,y:skyY,to:next[0],lane:0},{to:next[1],lane:1}]:
    [{x:lengthX-85,y:skyY,to:null,lane:(lv-9)%2}];
 }
 if(lv===1)doors.find(d=>d.lane===2).y=bottomY;
 if(lv<3)doors.find(d=>d.lane===0).y=skyY;
 portalRoom();
 if(lv>=9&&(lv-9)%2===0)Object.assign(doors[0],{x:lengthX-85,y:skyY,lane:0});
 makeSky();
}
function deepMotion(p,oldX,oldY){
 const r=deepAt(oldX);
 if(!r||oldY<=caveFloor)return;
 p.x=clamp(p.x,r.start+6,r.end-6);
 for(const t of r.roofs){
  const over=x=>x>t.x-5&&x<t.x+t.w+5;
  if(!over(p.x))continue;
  if(oldY>=deepCeiling+headroom){
   if(p.y<deepCeiling+headroom){p.y=deepCeiling+headroom;p.vy=0}
  }else if(p.y>caveFloor&&!over(oldX))p.x=oldX;
 }
}
function trackHeight(live){
 const top=Math.min(...live.map(p=>p.y));
 const bottom=Math.max(...live.map(p=>{
  const r=deepAt(p.x);
  if(p.y>=deepCeiling+headroom&&r&&!r.openings.some(x=>Math.abs(x-p.x)<48))return bottomY;
  if(p.y>=roofBase+headroom&&p.y<=caveFloor&&
     (underpass(p.x)?.roofs.some(t=>p.x>=t.x&&p.x<=t.x+t.w)||inMine()&&(p.x<240||p.x>arenaWall+165)))return caveFloor;
  return Math.min(p.y,bottomY);
 }));
 const fit=live.length>1?clamp(235/(bottom-top+36),.245,1):1;
 zoom+=(fit-zoom)*.23;
 // Give entrance labels headroom below the score and shard panels.
 const highGate=doors.find(d=>d.y<48&&live.some(p=>Math.abs(p.x-d.x)<340));
 const head=highGate?Math.min(top-101/zoom,highGate.y-(highGate.to===null?184:161)/zoom):top-110/zoom;
 const focus=highGate?clamp((155-top)/100,0,1):0;
 const minY=bottom-254/zoom,maxY=(top-101/zoom)*(1-focus)+head*focus;
 const goal=layered()?Math.max(minY,Math.min(0,maxY)):Math.max(0,minY);
 depth+=(goal-depth)*.19;
 if(Math.abs(depth)<.05)depth=0;
}

// Cached island silhouettes leave the sides open for jumping through.
function floatingRock(p){
 if(!p.rock){
  const im=document.createElement('canvas'),w=round(p.w),h=p.summit?32:43;
  im.width=w+8;im.height=h+34;
  g=im.getContext('2d');
  const colors=[['#244453','#397575','#97efac'],['#50324c','#925044','#ffac4e'],['#233765','#40629b','#8bedff'],['#482338','#933544','#ff9b54'],['#372653','#654398','#d89dff']][theme];
  for(let i=0;i<w;i+=4){
   const f=1-Math.abs(i*2/w-1),y=round((.4+.6*rnd(i+p.x))*h*Math.sqrt(Math.max(0,f)));
   const x=4+i;
   box(x,3,4,y+10,ink);box(x,5,4,y+6,colors[0]);
   box(x,7,3,y*.68,colors[1]);
   if(rnd(i*9+p.x)<.19){
    box(x,15,1,y+11,colors[1]);
    for(let a=16;a<y+24;a+=5)box(x-1,a,3,2,colors[2]);
   }
  }
  p.rock=im;g=ctx;
 }
 g.drawImage(p.rock,round(p.x)-4,p.y);
}
function highAir(){
 const v=clamp(-depth/152,0,1);
 g.save();g.globalAlpha=v;
 box(0,0,600,300,inMine()?'#1b15473c':'#5b9bff24');
 for(let j=0;j<16;j++){
  const x=((j*173+clock*.08-cam*.19)%780+780)%780-95;
  const y=195+round(91*rnd(j))+round(sin(j+clock*.018)*4);
  cut(x,y,42+j%4*12,4,'#b9dcff4a');
  cut(x+14,y-5,28+j%3*8,7,'#cbdfff3b');
  box(x-24,y+4,90,1,'#d0ebff7d');
 }
 g.restore();
}
function drawDeep(r){
 if(!r.img){
  const im=document.createElement('canvas'),w=round(r.end-r.start);
  im.width=w;im.height=254;
  g=im.getContext('2d');
  const color=['#5fe8b5','#ffa76f','#72dfff','#ff735a','#d2a3ff'][theme];
  box(0,0,w,254,'#12102d');
  for(let j=0;j<14;j++)box(0,33+j*10,w,10,j<5?'#171438':j<10?'#201945':'#292154');
  for(let x=0;x<w;x+=9){
   let h=round(54*rnd(x+lv))+15;
   box(x,22,9,h,'#201941');
   box(x,22,4,h*.72,'#302954');
   if(rnd(73+x)>.57){
    box(x,21,7,h*.58,'#0e1029');
    box(x+2,21,3,h*.74,'#0e1029');
   }
   for(let j=0;j<3;j++){
    let size=round(rnd(x*4+j)*45);
    box(x+3*j,192-size,3,size,'#0c1028');
   }
  }
  for(let x=28;x<w;x+=116){
   box(x,23,6,168,'#11112e');
   box(x+2,24,3,161,color+'33');
   for(let j=0;j<5;j++)cut(x-30+j*5,83-j*2+j*7,66-j*10,66-j*10,color+'08',11);
   for(let j=0;j<15;j++){
    const b=round(7*(1-Math.abs(j-7)/8));
    box(x+3-b,91+j*2,b*2,2,color);box(x+3,91+j*2,b,2,'#ffffff85');
   }
   for(let j=0;j<4;j++){
    const size=15+round(rnd(j+x)*38);
    box(x+j*5-8,192-size,4,size,color+'73');
    box(x+j*5-8,192-size,1,size,color);
   }
  }
  for(const shaftX of r.openings){
   const dx=shaftX-r.start;
   for(let j=0;j<8;j++)box(dx-46+j*4,2,92-8*j,146-j*12,color+'0c');
   for(const d of [-1,1]){
    box(dx+d*44,0,3,190,'#655269');
    for(let k=4;k<183;k+=12)box(dx+d*44-1,k,5,3,'#a17e71');
   }
  }
  r.img=im;g=ctx;
 }
 g.drawImage(r.img,r.start,caveFloor);
 for(let j=0;j<19;j++)box(r.start+10+rnd(j)*(r.end-r.start-20),bottomY-(j*77+clock*.25)%145,2,2,'#ffe192ae');
}
function heightHud(){
 for(const p of P){
  const x=p.id?434:12;
  const tag=floorName(p.y);
  cut(x,60,52,15,'#0d132ddd',3);
  label(tag,x+26,68,9,p.y<48?gold:p.y>roofBase?'#83fff2':white,'center');
 }
}
