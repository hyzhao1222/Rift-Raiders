'use strict';
const $=q=>document.querySelector(q), C=$('#game'), ctx=C.getContext('2d'), W=720,H=312;
let g=ctx,clock=0;
const round=Math.round, sin=Math.sin,clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),rnd=(n)=>{let a=sin(n*127.1+311.7)*43758.5453;return a-Math.floor(a)};
const box=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(round(x),round(y),round(w),round(h))};
function label(t,x,y,size,color='#fff',align='left',weight=800){g.fillStyle=color;g.textAlign=align;g.font=weight+' '+size+'px "Microsoft YaHei",system-ui,sans-serif';g.textBaseline='middle';g.fillText(t,x,y)}
function stamp(rows,pal,x=0,y=0,s=1){rows.forEach((r,j)=>{for(let i=0;i<r.length;i++)if(pal[r[i]])box(x+i*s,y+j*s,s,s,pal[r[i]])})}
function local(x,y,s,fn,dir=1){g.save();g.translate(round(x),round(y));g.scale(dir*s,s);fn();g.restore()}
function cut(x,y,w,h,c,r=2){box(x+r,y,w-r*2,h,c);box(x,y+r,w,h-r*2,c);if(r>=2)box(x+1,y+1,w-2,h-2,c)}
const ink='#10142c',gold='#ffca46',white='#f5fcff',cyan='#46e7ff';
const icons={
music:['...cccccccc','...cccccccc','...c......c','...c......c','...c......c','...c....ccc','...c...cccc','.ccc...cccc','cccc....cc.','cccc.......','.cc........'],
bulb:['..yyyyy..','.yy...yy.','yy.....yy','y..yyy..y','yy..y..yy','.yy.y.yy.','..yyyyy..','.........','..wwwww..','...www...'],
post:['....ww....','cccccccc..','c......cc.','c.......cc','ccccccccc.','....ww....','..yyyyyyyy','.yy......y','yyyyyyyyyy','....ww....','....ww....'],
logo:['.......yy.....','......ywy.....','.....ywy......','....yy....cc..','...yy....cwc..','..yy...ccwc...','.yy...ccwc....','yy..ccwwwcccc.','...ccwwwwwwc..','..cccccwwcc...','.....cwwcc....','....cwwc...yy.','...cwwc...yy..','..cwc....yy...','..cc....yy....'],
grid:['wwww..wwww','wwww..wwww','wwww..wwww','wwww..wwww','..........','..........','wwww..wwww','wwww..wwww','wwww..wwww','wwww..wwww'],
user:['...wwww...','..wwwwww..','..wwwwww..','..wwwwww..','...wwww...','..........','.wwwwwwww.','wwwwwwwwww','wwwwwwwwww','wwwwwwwwww'],
down:['w...w','.w.w.','..w..'],pause:['www..www','www..www','www..www','www..www','www..www','www..www','www..www','www..www'],
play:['ww......','wwww....','wwwwww..','wwwwwwww','wwwwwwww','wwwwww..','wwww....','ww......'],
link:['....cccccc....','..cc......cc..','.c..cccccc..c.','..cc......cc..','....cc..cc....','......cc......','..............','..wwww..yyyy..','.wwwwwwyyyyyy.','.ww..wwyy..yy.'],
full:['wwww..wwww','wwww..wwww','ww......ww','ww......ww','..........','..........','ww......ww','ww......ww','wwww..wwww','wwww..wwww'],
cup:['..yyyyyy..','yyyyyyyyyy','y.yywyoy.y','y.yywyoy.y','.yyyyyyyy.','...yyyy...','....yy....','....yy....','..yyyyyy..','..oooooo..'],
gun:['....wwwwwwww..','ww.wwwwwwwwwww','wwwwwwwwwwww..','ww..ww.ww.....','....ww..ww....','...ww...ww....']};
function icon(el,k){let rows=icons[k];el.width=rows[0].length*2;el.height=rows.length*2;g=el.getContext('2d');stamp(rows,{w:white,y:gold,o:'#ed9331',c:'#22bce4'},0,0,2);g=ctx}
document.querySelectorAll('[data-icon]').forEach(c=>icon(c,c.dataset.icon));
const guns=[
['脉冲手枪',cyan,Infinity,14,6.4,18,'稳定射击，无限弹药'],
['疾风冲锋枪','#72f0a2',90,5,7,10,'高速连射，压制近敌'],
['烈焰霰弹枪','#ff933b',25,27,6,13,'扇形散射，近距爆发'],
['裂隙火炮','#c192ff',15,37,3.7,50,'直线炮弹，范围爆炸'],
['极光狙击枪','#64caff',19,32,10,66,'高速穿透，贯穿敌群'],
['熔岩榴弹枪','#ffcf38',22,29,4,46,'抛物线弹道，落地爆炸'],
['霜晶步枪','#8dffff',48,11,5.8,17,'冰冻减速，限制行动'],
['雷鸣机枪','#ff738a',150,4,7.6,12,'大容量，持续扫射']
];
function gun(i,x,y,s=1,dir=1){let c=guns[i][1],steel='#7485a8',hi='#e5efff',dark='#303755';
local(x,y,s,()=>{let body=(x,y,w,h,col)=>{box(x-1,y-1,w+2,h+2,ink);box(x,y,w,h,col)};
body(-5,0,3,5,dark);box(-5,2,1,2,steel);if(i!==0){body(-11,-2,6,3,steel);box(-11,0,2,3,ink);box(-11,-2,4,1,hi)}
if(i===0){body(-6,0,4,6,dark);box(-6,2,2,3,steel);body(-7,-3,13,4,steel);box(-7,-3,12,1,hi);box(-6,-2,3,2,c);box(1,-2,5,1,c);box(5,-2,2,3,ink);box(-2,2,3,1,ink);box(-7,5,5,1,steel)}
if(i===1||i===6){body(5,-2,6,2,dark);body(-7,-3,14,4,steel);body(0,1,3,4,dark);box(-6,-3,11,1,hi);box(-3,-2,6,2,c);box(3,3,1,3,ink);box(9,-2,2,2,c);if(i===6){body(-4,-6,7,1,c);box(5,-3,2,4,c);box(7,-4,2,6,hi)}}
if(i===2||i===4){body(1,-2,13,2,steel);body(-7,-3,10,4,dark);box(-6,-3,8,1,hi);box(-10,-2,6,2,c);body(3,0,6,1,c);box(12,-3,2,4,ink);if(i===4){body(-4,-6,8,1,steel);box(3,-7,2,3,c);box(-1,-5,1,2,ink);box(0,-2,5,1,c)}}
if(i===3||i===5){body(-7,-4,16,6,steel);body(7,-5,4,8,dark);box(9,-4,2,5,c);box(-7,-4,13,1,hi);box(-6,-2,10,2,c);box(0,-3,2,5,dark);if(i===5){body(-3,-3,6,6,c);box(-2,-2,4,4,dark);box(0,-1,2,2,hi)}else body(-10,-5,3,7,dark)}
if(i===7){body(3,-3,11,5,dark);for(let j=-3;j<2;j+=2)box(5,j,9,1,hi);box(11,-4,2,7,ink);body(-7,-4,12,6,steel);body(-2,1,5,4,c);box(-6,-4,10,1,hi);box(-6,-2,8,2,c);box(-1,2,3,1,dark)}
},dir)}
const head=['.....kkk....kkkk....','....kwwkk..kwwwk....','...kkwwwkkkwwwwk....','..kwwwwwwwwwwwwwk...','.kwwwwwwwwwwwhhwwk..','.kwwwwwwwwwwwhhhwk..','kwhhhhcccccchhhhhhk.','khhcccttttttccchhhk.','khcctkkkkkkkkkktchk.','khctkdddddkkkkkkktk.','.khtkdddddkcckcckk..','.khhkdddddkwwkwwkk..','..khhkkkkkkkkkkkk...','...kkttccccccctk....','....ktttttttttk.....'];
function playerHead(id,x,y,s){stamp(head,{k:ink,w:'#fff9e9',h:'#9ba9ce',c:id?'#ffab49':'#53f9ff',t:id?'#c9503a':'#118bd3',d:'#222747'},x,y,s)}
function hero(p){
let move=!!p.vx&&p.ground,step=move?Math.floor(clock/6)%3:0;
local(p.x,p.y,1,()=>{let a=p.id?'#ff9f47':cyan,b=p.id?'#cd5345':'#1e86cb';
if(p.safe>0&&Math.floor(clock/4)%2)g.globalAlpha=.5;
for(let j=0;j<15;j++){let y=-12+round(sin(j*.39+clock*.14)*1.5)-(move?0:j*.28);box(-5-j,y,1,4,b);box(-5-j,y,1,2,a)}
for(let d of [-1,1]){let x=d*(step===1?7:4),y=(!p.ground&&d<0)||step===2&&d===1?-3:0;box(x-3,y-8,6,8,ink);box(x-2,y-5,4,2,'#475885');box(x-2,y-2,6,2,ink);box(x-2,y-3,5,1,'#b1c7ea')}
cut(-7,-14,14,10,ink);box(-6,-12,12,5,'#394767');box(-5,-11,4,3,'#839ac1');box(-5,-7,10,2,b);box(0,-7,3,2,'#ffcd56');
playerHead(p.id,-10,-26+(step===1?1:0),1);
gun(p.gun,10-(p.cd>guns[p.gun][3]-4?2:0),-10,.87);box(2,-11,4,4,ink);box(2,-11,3,3,'#fff0da')},p.dir);
if(p.y<69&&((p.x-cam<211)||(p.x-cam>508&&P.length>1)||(Math.abs(p.x-cam-360)<82)))return;let col=p.id?'#ffb353':'#54f7ff';cut(p.x-10,p.y-44,20,10,ink,2);label('P'+(p.id+1),p.x,p.y-39,7.4,col,'center',950);for(let i=0;i<3;i++)box(p.x-3+i,p.y-33+i,6-2*i,1,col)}
function beast(e){let s=e.boss?2.1:e.type===2?1.28:1,c=e.frost?'#76eafa':e.type===1?'#a580ff':e.type===2?'#fe8738':'#ff514e';
local(e.x,e.y,s,()=>{let k=ink,d=e.type===1?'#563590':'#9d2f49';let f=round(sin(clock*.14+e.x*.03));
box(-8,-5,16,4,k);box(-9,-3+f,6,3,k);box(3,-3-f,6,3,k);
cut(-10,-15+f,20,13,k,3);cut(-9,-14+f,18,10,d,3);cut(-8,-15+f,16,9,c,2);box(-6,-16+f,12,2,k);box(-5,-15+f,10,2,c);
for(let i of [-1,1]){let x=i*7;box(x-2,-19+f,5,7,k);box(x-1,-17+f,3,4,'#ffd068');box(x-1,-18+f,2,3,'#fff0bc');box(x-2,-12+f,4,2,c)}
cut(-6,-11+f,15,7,k);box(-3,-9+f,3,3,'#fff28a');box(4,-9+f,3,3,'#fff28a');box(-5,-11+f,3,2,c);box(6,-11+f,3,2,c);box(-3,-5+f,2,2,white);box(4,-5+f,2,2,white);if(e.type===1)gun(0,8,-5,.65);if(e.hit>0)cut(-9,-15,18,14,'#fff9',2)},e.dir);
if(e.hp<e.max&&!e.boss){box(e.x-10,e.y-24*s,20,3,ink);box(e.x-9,e.y-24*s+1,18*e.hp/e.max,1,c)}}
function coin(x,y,s=1,still=false){local(x,y,s,()=>{let w=still?5:[5,5,5,4,3,2,4,5][Math.floor((clock+x*.1)/8)%8];cut(-w-1,-7,2*w+2,14,'#9d4a18');cut(-w,-6,2*w,12,'#ff9818');cut(-w,-6,2*w-1,10,'#ffdf39');if(w>2){box(-w+2,-5,2,7,'#fff6a0');box(1,-3,2,6,'#ed8b13');box(-1,4,3,1,'#ffe984')}if(!still&&sin(clock*.068+x)>.84){box(3,-9,1,5,white);box(1,-7,5,1,white)}})}
function terrain(p,level){let {x,y,w}=p,h=p.floor?(p.bottom??(p.mine?caveFloor+110:H))-y:18;
let grass=[['#c7f770','#78ce49','#358552','#225251'],['#ffdc62','#ef9733','#b65945','#60304a'],['#b1f2ff','#63bee2','#357595','#2a446a'],['#ffa852','#e55142','#912e44','#452441'],['#e29cff','#a964ee','#774d9a','#453463']][level];
if(p.mine)grass=['#96f6ef','#409ba8','#355579','#272544'];
box(x,y+2,w,h-2,'#15172f');
for(let j=0;j<h-7;j+=10)for(let i=(j%20?-9:0);i<w;i+=20){let xx=x+Math.max(1,i+1),ww=Math.min(w-1,i+19)-Math.max(1,i+1),yy=y+7+j,hh=Math.min(9,h-8-j),n=rnd(x+i*11+j);if(ww<2||hh<2)continue;let b=['#383550','#3d3a58','#48425d','#312f4d'][Math.floor(n*4)];cut(xx,yy,ww,hh,b,1);box(xx+1,yy,ww-2,1,'#615470');box(xx,yy+2,1,hh-3,'#544963');box(xx+1,yy+hh-2,ww-2,2,'#282641');if(ww>9){box(xx+4,yy+2,4,1,'#514d6e');box(xx+ww-6,yy+4,3,2,'#2b2945')}}
for(let i=0;i<w;i+=3){let r=rnd(x+i),a=Math.min(3,w-i),l=4+Math.floor(r*5);box(x+i,y,a,l+2,grass[3]);box(x+i,y,a,l,grass[2]);box(x+i,y,a,2+round(r*2),grass[1]);box(x+i,y,a,1+round(r),grass[0]);if(r>.68){box(x+i,y-2,1,3,grass[1]);box(x+i+1,y-3,1,2,grass[0])}if(r<.08&&i>5){box(x+i,y-4,1,4,grass[2]);box(x+i-1,y-5,3,2,r<.04?'#fff192':'#ffa3b4')}}
for(let i=6;i<w;i+=13){let n=rnd(x+i+11);if(n<.47)continue;let l=round(5+n*14);box(x+i,y+5,1,l,grass[3]);for(let j=0;j<l;j+=4){box(x+i-(j%8?2:0),y+5+j,3,3,grass[2]);box(x+i-(j%8?2:0),y+5+j,2,1,grass[1])}}}
function tree(x,y,s,lv,dir=1){local(x,y,s,()=>{
let dark='#251d38',brown='#54314b',color=[['#902e5c','#c94976','#f7789c','#ffafbe','#ffd6cf'],['#842e42','#c44735','#ee712a','#ffa138','#ffdb75'],['#293666','#485797','#6578bb','#93b2ee','#aceaf9'],['#671b3a','#a52b3d','#d84332','#ef5e2f','#ff9e3c'],['#551958','#86276c','#b73f9a','#d77fe9','#ffbbfc']][lv];
function limb(ax,ay,bx,by,r,t){let n=Math.max(Math.abs(ax-bx),Math.abs(ay-by));for(let i=0;i<=n;i++){let f=i/n,sz=r+(t-r)*f,x=ax+(bx-ax)*f,y=ay+(by-ay)*f;box(x-sz,y-sz,sz*2,sz*2,dark);box(x+sz*.24,y-sz,sz*.62,sz*1.6,brown)}}
limb(0,0,14,-52,15,10);limb(14,-52,-5,-93,10,8);limb(-5,-93,20,-147,8,4);limb(8,-65,39,-85,7,4);limb(39,-85,66,-120,4,2);limb(42,-90,85,-101,3,1);limb(-2,-85,-43,-117,8,4);limb(-2,-4,38,0,7,2);limb(10,-116,47,-131,5,2);
for(let [ax,ay,r] of [[-25,-116,34],[8,-150,45],[43,-137,34],[71,-120,24],[92,-104,18],[48,-101,20],[-4,-99,18]]){for(let l=0;l<5;l++){for(let i=0;i<50;i++){let a=i*2.4,b=r*Math.sqrt(rnd(i+ax+l*17)),xx=ax+Math.cos(a)*b,yy=ay+sin(a)*b*.47-l*4;let w=3+round(rnd(i*5+l)*(l===4?5:13));if(l===4&&i%3)continue;box(xx,yy,w,3+i%5,color[l]);box(xx+2,yy-2,w*.5,3,color[l]);if(i%3===0)box(xx+4,yy+6,2,2,color[l])}}}
},dir)}
function sign(x,y,check=false,lit=false){box(x-2,y-25,5,25,'#342339');box(x-1,y-23,2,22,'#ad6341');if(check){box(x-2,y-43,4,44,ink);box(x-1,y-43,2,42,'#ffdc91');for(let j=0;j<19;j++)box(x+j,y-41+sin((clock+j*5)*.06),1,13-j*.3,lit?cyan:'#f65454');return}
cut(x-13,y-27,26,16,ink);cut(x-12,y-26,24,13,'#9b472d');box(x-11,y-25,22,2,'#e49650');box(x-10,y-21,18,2,'#b95b2e');box(x-7,y-21,13,3,'#ffe480');for(let j=0;j<5;j++)box(x+1+j,y-24+j,3,9-2*j,'#ffe480')}
function gate(x,y,closed){for(let j of [-28,28]){box(x+j-4,y-86,9,86,ink);box(x+j-3,y-83,6,74,'#b52d36');box(x+j-2,y-83,2,74,'#ff8051');box(x+j-6,y-10,13,10,'#2f2847')}box(x-39,y-70,78,5,'#91263b');box(x-43,y-86,86,9,ink);box(x-39,y-79,78,4,'#ff7541');box(x-47,y-89,94,4,'#29233f');box(x-10,y-78,20,15,ink);label(closed?'守':'终',x,y-70,9,gold,'center');if(closed)for(let i=0;i<4;i++)box(x-22+i*13,y-63,4,63,'#fc4f78ad');else{for(let j=0;j<22;j++)box(x-21+j,y-57+j,42-2*j,57-j,'#7efbff0d');for(let i=0;i<10;i++)box(x-20+rnd(i)*40,y-(clock*.4+i*11)%49,2,2,cyan)}}
function pickup(item){let x=item.x,y=item.y+sin(clock*.07+item.x)*2;if(item.type==='coin')return coin(x,y);let hp=item.type==='hp',c=hp?'#fa5374':guns[item.type][1];
for(let i=1;i<7;i++)box(x-17+i,y-7-i,34-i*2,16+i*2,c+'18');cut(x-17,y-10,34,21,ink);cut(x-16,y-9,32,19,c);cut(x-15,y-8,30,17,'#1d2945');if(hp){box(x-6,y-2,12,5,c);box(x-2,y-6,5,13,c)}else gun(item.type,x,y,1);
for(let i=0;i<3;i++)box(x-3+i,y+13+i,6-i*2,1,c)}
function panel(x,y,w,h){cut(x,y+1,w,h,'#0b0d22a8',4);cut(x,y,w,h,'#111226',4);cut(x+1,y+1,w-2,h-2,'#697297',3);cut(x+2,y+2,w-4,h-4,'#151b35',3)}
function hudPlayer(p,x){let y=10;panel(x,y,158,49);let c=p.id?'#ffa357':cyan;
cut(x+5,y+5,32,39,p.id?'#8b4942':'#224773');cut(x+6,y+6,30,37,p.id?'#512d39':'#183053');
playerHead(p.id,x+7,y+9,1.5);label('P'+(p.id+1),x+21,y+37,8,c,'center',950);
stamp(['.rr.rr.','rwwrrrr','rwrrrrr','.rrrrr.','..rrr..','...r...'],{r:'#ff4962',w:'#ffbcbb'},x+42,y+8,1.5);
let hp=Math.max(p.hp,0);box(x+55,y+7,63,11,'#080c20');for(let j=0;j<10;j++){let a=x+56+j*6;box(a,y+8,5,9,'#4f2d48');let fill=clamp((hp-10*j)/10,0,1)*5;box(a,y+8,fill,9,'#d92e55');box(a,y+8,fill,7,'#ff4c5c');box(a,y+8,fill,2,'#ff9389')}
label(hp,x+136,y+12.7,12,white,'center',950);box(x+41,y+23,110,1,'#343d5a');
let a=p.gun;gun(a,x+55,y+33,a===0?1.44:1.12);label(guns[a][0],x+73,y+34,8.3,white);for(let j=0;j<2;j++){box(x+117+j*4,y+31,3,7,gold);box(x+118+j*4,y+30,1,1,'#fff6a8');box(x+117+j*4,y+36,3,1,'#e58635')}
label(a?String(p.ammo[a]):'∞',x+138,y+34,a?12:17,'#ffda6b','center',950)}
function hud(){
hudPlayer(P[0],10);if(P.length>1)hudPlayer(P[1],432);
if(mode==='duel'){panel(250,10,100,30);label(wins.join('    :    '),300,25,15,gold,'center');return}
panel(238,10,124,32);label(levelPlus(),256,21,11,gold,'center',950);box(270,16,1,10,'#52607c');label(stages[lv][0],310,21,10.5,white,'center',850);
let n=clamp(Math.max(...P.map(p=>p.x-78))/(lengthX-150),0,1);box(248,31,101,3,'#3d4967');box(248,31,Math.max(3,100*n),3,cyan);box(248+100*n,30,3,5,white);box(349,28,1,8,white);box(350,28,5,4,gold);
let x=P.length>1?250:487,y=P.length>1?46:10;panel(x,y,103,26);coin(x+13,y+13,.85,true);label(String(count).padStart(2,'0'),x+24,y+13,11,'#ffdb68');box(x+44,y+6,1,14,'#465273');label(String(score).padStart(6,'0'),x+95,y+13,10.7,white,'right',900);
if(hasSecret()){let xx=P.length>1?363:526,yy=P.length>1?46:39;panel(xx,yy,64,20);for(let j=0;j<3;j++)crystal(xx+13+j*19,yy+10,.72,j<shards)}
let boss=E.find(e=>e.boss&&e.hp>0&&e.x<cam+W+10);if(boss){panel(204,266,192,24);label(guardians[lv],230,278,9,gold,'center');box(256,275,130,6,'#582036');box(256,275,130*boss.hp/boss.max,6,'#fe4964')}}
function crystal(x,y,s=1,lit=true){
 local(x,y,s,()=>{stamp(['.....kk.....','....kwwk....','...kwppvk...','..kwpppvvk..','.kwppppvvvk.','kwpppppvvvvk','kvvvvwwpppvk','.kvvvvvppvk.','..kvvvvpvk..','...kvvvvk...','....kvvk....','.....kk.....'],{k:lit?'#451068':'#434c71',w:lit?'#fff6ff':'#616586',p:lit?'#ffabff':'#242942',v:lit?'#a434f2':'#303b5b'},-6,-6);if(lit&&s===1){box(8,-8,1,5,white);box(6,-6,5,1,white);box(-9,3,2,2,'#ffbaed')}});
}
function trailTag(x,y,lane,name,post=true){
 const color=pathColors[lane],w=26+name.length*10;
 if(post){box(x-2,y,5,25,ink);box(x-1,y,2,25,'#c88646')}
 cut(x-w/2-1,y-10,w+2,22,ink,3);cut(x-w/2,y-9,w,19,color,2);cut(x-w/2+1,y-8,w-2,17,'#171a30',2);
 if(lane===2)crystal(x-w/2+10,y,.8);
 else local(x-w/2+10,y,1,()=>{for(let i=0;i<8;i++)box(i-4,(lane?i:7-i)-4,2,2,color);box(-1,lane?3:-4,6,2,color);box(3,lane?-1:-4,2,6,color)});
 label(name,x+7,y+1,9.8,white,'center',800);
}
function doorName(x,y,name,color){
 const w=name.length*12+20;
 cut(x-w/2,y-11,w,22,'#0d1128',4);
 box(x-w/2+4,y+9,w-8,2,color);
 for(const side of [-1,1])cut(x+side*(w/2-5)-2,y-2,4,4,color,1);
 label(name,x,y,11.5,white,'center',900);
}
function drawRoutes(visible){
 if(showSigns&&vault&&!vault.terminal&&visible(vault.start+134))trailTag(vault.start+134,220,2,'水晶秘窟');
 if(showSigns)for(const r of basements){
  for(const sx of r.openings)if(visible(sx)){
   trailTag(sx,caveFloor-26,1,'地下二层');
   trailTag(sx,bottomY-26,0,'返回上层');
   if(vault?.terminal&&r.exitDoor)trailTag(sx,219,1,'下行竖井');
  }
 }
 if(showSigns&&inMine()){
  if(visible(290))trailTag(290,345,0,'上层矿道');
  if(visible(arenaWall-60))trailTag(arenaWall-60,220,1,'巨灵巢穴');
 }
 if(showSigns)for(const c of caves){
  if(visible(c.start+48))trailTag(c.start+48,c.entryY-25,1,'下落入洞');
  const middle=(c.roofs[0].x+c.roofs[0].w+c.roofs[1].x)/2;
  if(visible(middle))trailTag(middle,344,0,'中途出口');
  if(visible(c.exit+52))trailTag(c.exit+52,403,0,inMine()?'返回上层':'跳回地面');
 }
 if(showSigns&&forkX&&visible(forkX+215,135)){
  trailTag(forkX+225,109,0,stages[routes[lv][0]][0]);
  trailTag(forkX+225,220,1,stages[routes[lv][1]][0]);
 }
 for(let d of doors){
  if(!visible(d.x,90))continue;
  const {x,y,lane,to}=d,col=pathColors[lane];
  if(to===null){gate(x,y,E.some(e=>e.boss&&e.hp>0));doorName(x,y-104,'关卡终点',gold);continue}
  doorName(x,y-81,stages[to][0],col);
  if(E.some(e=>e.boss&&e.hp>0)){
   cut(x-29,y-66,58,66,'#18192de6',5);
   box(x-28,y-65,56,3,col);
   for(let j=-2;j<=2;j++)box(x+j*10,y-62,3,62,'#de566c98');
   cut(x-24,y-42,48,19,ink);label('守卫封印',x,y-32,10,'#ffaf96','center');continue;
  }
  if(lane===2&&shards<3){
   for(const dx of [-24,24]){box(x+dx-2,y-59,5,59,ink);box(x+dx-1,y-58,3,55,'#726392')}
   cut(x-31,y-65,62,10,ink);box(x-29,y-64,58,2,col);
   cut(x-22,y-55,45,55,'#211e42db');
   label(shards+' / 3',x,y-37,11,col,'center');
   for(let i=0;i<3;i++)crystal(x-15+i*15,y-13,.9,i<shards);box(x-24,y-3,48,3,'#633d84');continue}
  for(let j=0;j<3;j++)cut(x-26+j*4,y-59+j*5,52-j*8,59-j*5,col+'3a',8);
  for(let j of [-1,1]){let dx=x+25*j;box(dx-4,y-60,8,60,ink);box(dx-3,y-58,6,54,'#4f3d58');box(dx-1,y-57,2,53,col);box(dx-6,y-10,12,10,ink);box(dx-5,y-8,10,2,col);box(dx-7,y-50,14,4,ink)}
  cut(x-37,y-65,74,10,ink);box(x-38,y-66,76,3,col);box(x-32,y-58,64,2,'#a54b42');
  for(let j=0;j<11;j++)box(x-19+rnd(j)*38,y-((clock*.5+7*j)%50),2,2,col);

 }
}

// The mine is a continuous cutaway, with timber supports and pools of lamplight.
function planks(p){
 const {x,y,w}=p;
 box(x,y+3,w,7,'#2c172a');box(x,y+5,w,2,'#995136');
 for(let i=0;i<w-2;i+=10){
  const width=Math.min(w-i-1,9);
  box(x+i,y,width,6,'#6b3434');box(x+i,y,width,4,'#c47a43');
  box(x+i+1,y,width-1,1,'#ffe193');box(x+i+3,y+2,2,2,'#563442');
 }
 for(const j of [x+4,x+w-10]){
  box(j,y-2,6,14,ink);box(j+1,y-1,4,12,'#cc7945');
  for(let k=0;k<3;k++)box(j,y+k*3,6,2,'#ffce71');
 }
}
function drawCave(c){
 const {start,end,roofs,exit,entryY,nextY}=c;
 if(!c.img){
  const im=document.createElement('canvas');
  im.width=end-start+320;im.height=366;
  g=im.getContext('2d');g.translate(160-start,-210);
  const tint=['#49f1d4','#ffc068','#68caff','#ff784b','#d88aff'][theme];
  box(start,roofBase,end-start,320,'#100e28');
  for(const [x,r,y] of [[start,roofs[0].x,entryY],[roofs[0].x+roofs[0].w,roofs[1].x,roofBase-12],[exit,end,nextY]]){
   box(x,y+5,r-x,roofBase-y+2,'#181b36');
   for(let i=0;i<9;i++)box(x+6+i*2,y+5,r-x-12-i*4,16+i*9,'#87deff09');
  }
  for(let j=0;j<2;j++){
   const x=j?end:start-160;
   box(x,298,160,285,'#15132b');
   for(let i=0;i<7;i++)box(x+(j?0:158)-i,312,2,170,i%2?'#4e3f62':'#332c50');
  }
  for(let i=start;i<end-12;i+=12){
   let n=rnd(i),h=18+round(n*51);
   box(i,270,12,h,'#1e1c3b');
   box(i,439-h,12,h,'#1c1c40');
   box(i+3,277,4,h*.6,'#272348');
   if(n<.32)for(let j=0;j<4;j++)box(i+j,277+j*7,8-j*2,9,'#312b56');
   if(n>.72)for(let j=0;j<3;j++){
    let a=i+j*4,b=434-round(rnd(i+j)*28);
    box(a,b,4,434-b,tint+'50');box(a,b,2,434-b,tint+'9c');
    box(a+1,b-2,2,3,tint);
   }
  }
  for(const t of roofs){
   for(const post of [t.x+15,t.x+t.w-22]){
    box(post-5,270,13,164,'#0e1028');box(post-3,270,9,164,'#483147');
    box(post-3,270,2,164,'#815056');
    for(const y of [276,327,405]){
     box(post-5,y,13,7,'#28223f');box(post-4,y+1,11,2,'#886067');
    }
    for(let k=0;k<30;k++)box(post+(post<t.x+30?k:-k)-2,302-k,7,6,'#614052');
   }
   box(t.x,270,t.w,7,'#412b42');box(t.x,271,t.w,2,'#94574e');
   for(let x=t.x+56;x<t.x+t.w-20;x+=t.w-112){
    box(x,277,2,18,'#986056');
    for(let j=0;j<7;j++)cut(x-46+j*6,298-46+j*6,92-j*12,92-j*12,'#ff993a0c',10);
    cut(x-6,290,13,17,'#352539');box(x-4,292,9,12,'#ff8636');
    box(x-2,293,5,10,'#fff595');box(x-6,289,13,3,'#ffc076');
    box(x-4,306,9,2,'#f56e38');
   }
  }
  c.img=im;g=ctx;
 }
 g.drawImage(c.img,start-160,210);
 for(let j=0;j<26;j++){
  let x=start+12+rnd(start+j)*(end-start-24),y=432-(clock*.24+j*61)%138;
  box(x+sin(clock*.022+j)*5,y,2,2,j%3?'#7ff6ea99':'#ffc464');
 }
}

// A cropped cavern panorama and a separate scrolling rock ceiling enclose S1.
function mineBackdrop(pic){
 box(0,0,600,300,'#11142e');
 if(pic.naturalWidth){
  let y=pic.naturalHeight*.36+clamp(depth,0,220)*.38;
  g.imageSmoothingEnabled=true;
  g.drawImage(pic,cam/lengthX*pic.naturalWidth*.45,y,pic.naturalWidth*.54,pic.naturalHeight*.49,0,0,600,300);
  g.imageSmoothingEnabled=false;
 }
 box(0,0,600,300,'#080c35a6');
 for(let j=0;j<2;j++){
  const dx=round(cam*(j?.28:.13));
  for(let i=Math.floor(dx/13);i<Math.ceil((600+dx)/13);i++){
   const x=i*13-dx;
   const h=round((j?12:31)+rnd(i+61*j)*(j?25:38)+sin(i*.36)*8);
   box(x,0,13,h,j?'#0d0d25':'#231d4d');
   for(let k=0;k<5;k++)box(x+k,h+k*3,13-2*k,4,j?'#0d0d25':'#231d4d');
   if(j&&i%4===0){
    for(let k=0;k<6;k++){
     box(x+k,h-6+k*4,11-2*k,5,'#504cac');
     box(x+k,h-6+k*4,5-k,4,'#78bcff');
    }
   }
  }
 }
}
function geode(x,y,s){
 local(x,y,s,()=>{
  for(const [offset,height,lean] of [[-14,29,-.39],[12,42,.32],[0,62,.08]]){
   for(let j=0;j<height;j+=2){
    const r=Math.min(8,1+Math.floor((height-j)/2));
    let cx=offset+lean*j;
    box(cx-r,-j,2*r,2,'#352379');box(cx-r+1,-j,r,2,'#7550de');
    box(cx,-j,r-1,2,'#4637ac');box(cx-r,-j,2,2,'#acbbff');
    if(j>height-14)box(cx,-j,r,2,'#82edff');
   }
  }
 });
}
function mineDetails(visible){
 for(const [x,y,s] of [[17,434,2],[172,434,.55],[439,245,1],[988,245,.72],[1553,245,.8],[2031,245,.65],[2760,245,1],[2986,434,1.4],[3655,434,1.27]]){
  if(visible(x,80))geode(x,y,s);
 }
 for(const x of [entryWall,arenaWall-124]){
  box(x,312,124,240,'#17142f');
  for(let j=0;j<12;j++){
   let w=124-j*5;
   box(x+(x===entryWall?0:124-w),312+j*12,w,12,'#2a2546');
  }
 }
}
function drawVault(x,w=310){
 box(x,270,w,260,'#171432');box(vault.roofs[1].x-94,249,94,22,'#201b42');
 for(let i=0;i<w;i+=11){
  const h=15+round(rnd(i+3)*57);
  box(x+i,270,Math.min(10,w-i),h,'#282253');
  box(x+i,270,Math.min(3,w-i),h-9,'#393571');
 }
 for(const dx of [7,w-14]){
  box(x+dx,270,7,164,'#57467f');box(x+dx,270,2,164,'#a390d6');
 }
 geode(x+50,434,1.25);geode(x+w-25,434,.65);
 for(let j=0;j<18;j++)box(x+18+rnd(j)*(w-40),423-(j*59+clock*.25)%142,2,2,'#c9b2ff');
}
