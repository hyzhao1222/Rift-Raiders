'use strict';
// Host owns simulation and room menus. Guests send inputs and interpolate
// compact snapshots using the same map seed. Never accept peer HTML or scripts.
const net=(()=>{
 let s=null,pending=0,choice='coop';
 const valid=/^[A-HJ-NP-Z2-9]{8}$/;
 const localKeys=['a','d','w','s','space','q'];
 const errors={unavailable:'房间已满或已失效，请核对房间码。',invalid:'房间码无效，请输入 8 位字母或数字。',busy:'房间服务繁忙，请稍后再试。',retry:'共享服务暂时无法连接，请稍后重试。',network:'房间服务未连接。请使用已启动服务的联机版网址。'};
 const now=()=>performance.now();
 const projectileIDs=new WeakMap();let serial=0;
 function projectile(b){
  if(!projectileIDs.has(b))projectileIDs.set(b,++serial);
  return [round(b.x),round(b.y),+b.vx.toFixed(2),b.i,+b.vy.toFixed(2),projectileIDs.get(b)];
 }
 const guest=()=>s?.seat===1;
 const active=()=>!!s;
 function banner(text){
  const box=$('#linkState');box.hidden=!text;box.textContent=text;
 }
 function updateUI(){
  $('#netStats').hidden=!s;
  if(s)$('#netStats').textContent='连接中…';
  $('#app').classList.toggle('network',!!s);
  $('#app').classList.toggle('guest',guest());
  $('#online').classList.toggle('live',!!s);
  $('#online span').textContent=s?'P'+(s.seat+1)+' · 房间':'远程联机';
  $('#online').title=s?'房间 '+s.code+' · '+names[s.mode]:'远程联机';
  if(s){
   $('#hints').innerHTML='<span><kbd>A</kbd><kbd>D</kbd> 移动</span><span><kbd>W</kbd> 二段跳</span><span><kbd>S</kbd> 下落</span><span><kbd>空格</kbd> 射击</span><span><kbd>Q</kbd> 换枪</span>';
   $('#turn').textContent='P'+(s.seat+1)+' · '+names[s.mode];
   C.setAttribute('aria-label','远程联机 P'+(s.seat+1)+'，WASD 移动，空格射击，Q 换枪');
  }
 }
 async function api(body){
  const res=await fetch('/api/room',{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(body.op==='sync'?6000:11000)});
  if(!res.ok)throw Error('network');
  return res.json();
 }
 function choose(m){
  choice=m;
  for(const k of ['coop','duel'])$('#'+k+'Net').setAttribute('aria-pressed',String(m===k));
 }
 function lobby(code='',message=''){
  if(s)return room();
  pending++;
  popup('远程联机','<div class="roomTypes"><button id="coopNet">双人合作<small>'+stages[lv][0]+' · 一起闯关</small></button><button id="duelNet">双人对决<small>竞技场 · 先得 5 分</small></button></div>'+
   '<button class="go" id="roomCreate">创建房间</button><form class="invite"><input id="roomInput" aria-label="房间码" maxlength="12" autocomplete="off" spellcheck="false" placeholder="输入 8 位房间码"><button class="alt">加入房间</button></form>'+
   '<p class="netInfo">每台电脑各用 WASD、空格和 Q。房主可在「关卡路线」中选关。</p><div id="netError" role="alert"></div>','online');
  choose(choice);$('#roomInput').value=code;$('#netError').textContent=message;
  $('#coopNet').onclick=()=>choose('coop');$('#duelNet').onclick=()=>choose('duel');
  $('#roomCreate').onclick=()=>connect('create');
  $('.invite').onsubmit=e=>{e.preventDefault();connect('join')};
 }
 async function connect(op){
  const code=$('#roomInput').value.toUpperCase().replace(/[\s-]/g,'');
  if(op==='join'&&!valid.test(code)){$('#netError').textContent=errors.invalid;return}
  const id=++pending;
  $('#roomCreate').disabled=true;$('.invite button').disabled=true;
  $('#netError').textContent='正在连接…';
  soundtrack.start();
  try{
   const r=await api({op,level:lv,mode:choice,code});
   if(id!==pending||dialog!=='online'||phase!=='menu'){if(r.key)release(r);return}
   if(r.error||!valid.test(r.code)||!r.key){$('#netError').textContent=errors[r.error]||errors.network;return}
   s={...r,n:0,last:0,seen:now(),paired:false,running:false,held:0,taps:Array(7).fill(0),read:Array(7).fill(0),inflight:0,lastSend:-999,ack:0,reply:now(),lastPump:now(),troubleSince:null,missing:0,epoch:0,sent:new Map(),retryAt:0,frame:0,history:[],edges:0,processed:0,revision:0,confirmed:0};
   history.replaceState(null,'',location.pathname+location.search);
   reset(r.level,r.mode);room();
   if(r.ws)socket(s);
   s.timer=setInterval(pump,16);pump();
  }catch{if(id===pending&&$('#netError'))$('#netError').textContent=errors.network}
  finally{if(id===pending&&$('#roomCreate')){$('#roomCreate').disabled=false;$('.invite button').disabled=false}}
 }
 function room(){
  if(!s)return;
  if(!guest()&&s.running&&dialog==='finish'&&phase==='menu'){leavePrompt();$('#linkState').style.zIndex=s.confirm?'6':'';return}
  if(guest()&&s.running){leavePrompt();return}
  const waiting=!s.running;
  popup(names[s.mode]+' · '+(guest()?'P2':'P1 房主'),
   '<div class="roomCode">'+s.code+'</div><p id="roomStatus"></p><div class="opts">'+
   (guest()?'':'<button id="netStart" class="go">'+(waiting?'开始游戏':'继续游戏')+'</button><button class="alt" id="copyRoom">复制邀请链接</button>')+
   '<button class="alt" id="leaveRoom">退出房间</button></div><div id="copyNote" role="status"></div><p class="netInfo">仅限两人 · 每人用自己的键盘操作</p>','online');
  $('.close').hidden=true;$('#leaveRoom').onclick=()=>leave();
  if(!guest()){
   $('#copyRoom').onclick=async()=>{
    const url=location.origin+location.pathname+'#join='+s.code;
    try{await navigator.clipboard.writeText(url);$('#copyNote').textContent='邀请链接已复制'}
    catch{if(!$('#copyNote'))return;$('#copyNote').innerHTML='<input aria-label="邀请链接" id="shareText" readonly>';$('#shareText').value=url;$('#shareText').select()}
   };
   $('#netStart').onclick=()=>{
    if(!s?.paired||s.stalled)return;
    s.running=true;startRound();pump(true);
   };
  }
  roomStatus();
 }
 function roomStatus(){
  if(dialog!=='online'||!$('#roomStatus')||!s)return;
  const status=s.stalled?(s.connectionIssue?'正在重新连接房间，房间码保持不变…':'等待队友恢复连接…'):
   guest()?'已加入，等待房主开始':s.paired?'队友已加入 · '+(s.mode==='duel'?'竞技场':stages[lv][0]):'将房间码或邀请链接发给队友';
  if($('#roomStatus').textContent!==status)$('#roomStatus').textContent=status;
  if($('#netStart'))$('#netStart').hidden=!s.paired||s.stalled;
  if(s.localOnly&&$('#copyNote')&&!$('#copyNote').textContent)$('#copyNote').textContent='共享服务暂不可用，当前为单实例房间。';
 }
 function leavePrompt(){
  const box=$('#linkState');s.confirm=!s.confirm;clearInput();
  box.style.pointerEvents=s.confirm?'auto':'none';
  if(s.confirm){
   box.hidden=false;box.innerHTML='<div class="opts"><button class="alt" id="stay">返回游戏</button><button class="go" id="quit">退出房间</button></div>';
   $('#stay').onclick=leavePrompt;$('#quit').onclick=()=>leave();
  }else banner('');
 }
 function release(r){
  fetch('/api/room',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op:'leave',code:r.code,seat:r.seat,key:r.key}),keepalive:true}).catch(()=>{});
 }
 function leave(message='',notify=true){
  if(!s)return;
  const r=s;s=null;clearInterval(r.timer);r.socket?.close();if(notify)release(r);
  $('#linkState').style.pointerEvents='none';$('#linkState').style.zIndex='';banner('');updateUI();
  reset(r.mode==='coop'?lv:0,'solo');
  if(message)lobby('',message);
 }
 function startRound(){
  s.epoch++;s.confirm=false;$('#linkState').style.pointerEvents='none';clearKeys();phase='play';dialog='';$('#shade').hidden=true;
  icon($('#pause canvas'),'pause');soundtrack.start();updateUI();banner('');
 }
 function afterReset(){
  if(!s)return;
  updateUI();
  if(s.running&&!guest())startRound();
 }
 function clearInput(){
  if(!s)return;
  const releaseKeys=guest()&&s.held;
  s.held=s.edges=0;s.history=[];s.predicted=null;
  if(releaseKeys){s.revision++;pump(true)}
 }
 function stepped(){
  if(!s||guest())return;
  if(s.incoming!==undefined){s.processed=s.incoming+1;s.incoming=undefined}
  else s.processed++;
  if(s.nextRevision!==undefined)s.confirmed=s.nextRevision;
  if(s.immediate){s.immediate=false;pump(true)}
 }
 function input(k,down){
  if(!guest())return false;
  const i=localKeys.indexOf(k);
  if(i>=0){
   const previous=s.held;
   if(down&&s.running&&!s.confirm&&phase==='play'){
    if(!(s.held&(1<<i))){s.taps[i]++;s.edges|=1<<i}
    s.held|=1<<i;
   }else s.held&=~(1<<i);
   if(previous!==s.held){s.revision++;pump(true)}
  }
  return true;
 }
 function remotePause(){
  if(!s)return false;
  if(!s.running||phase==='menu'&&dialog==='online')return true;
  if(guest()){if(s.confirm)leavePrompt();else{s.taps[6]++;pump(true)}return true}
  return false;
 }
 function applyKeys(data){
  const [held,taps,frame,revision]=data;
  if(!Number.isInteger(held)||!Array.isArray(taps)||taps.length!==7||!taps.every(Number.isSafeInteger))return;
  if(Number.isSafeInteger(frame)&&frame>=0)s.incoming=frame;
  if(Number.isSafeInteger(revision))s.nextRevision=revision;
  if(held!==s.previousHeld||taps.some((v,i)=>v!==s.read[i]))s.immediate=true;
  s.previousHeld=held;
  if(s.running&&taps[6]>s.read[6]&&(phase==='play'||dialog==='pause'))pause();
  for(let i=0;i<6;i++){
   const k=controls[1][i];key[k]=phase==='play'&&!!(held&(1<<i));
   if(s.running&&phase==='play'&&taps[i]>s.read[i])press[k]=true;
  }
  s.read=taps;
 }
 function snapshot(){
  if(!s.running)return [];
  const pauseText=phase==='menu'?(dialog==='finish'?result.title+' · 得分 '+score+'\n等待房主继续':dialog==='pause'?'已暂停 · 按 Esc 继续':'房主正在操作菜单'):'';
  return [lv,s.epoch,tick,round(cam),round(depth),+zoom.toFixed(3),count,score,shards,checkpoint,wins,showSigns,pauseText,
   P.map(p=>[round(p.x),round(p.y),p.dir,p.vx,p.ground,p.safe,p.hp,p.gun,p.ammo[p.gun]||0,p.cd,p.dead,p.jumps,+p.vy.toFixed(2),p.drop,!!p.onFloor]),
   E.map(e=>[round(e.x),e.dir,e.hp,e.hit,e.frost]),
   pick.map(a=>a.gone?'1':'0').join(''),
   bullets.slice(-90).map(projectile),timer?toast:'',dialog==='finish'&&phase==='menu'&&result.ok?[chosen]:[],s.processed,s.confirmed];
 }
 function applyState(data){
  if(!data.length)return;
  const [level,epoch,time,cx,dy,z,coins,points,gem,flag,won,signs,paused,players,enemies,gone,shots,note,done,ackFrame,confirmed]=data;
  const finite=Number.isFinite,rows=(a,size,max)=>Array.isArray(a)&&a.length<=max&&a.every(r=>Array.isArray(r)&&r.length===size&&r.every(v=>typeof v==='boolean'||v===null||(finite(v)&&Math.abs(v)<1e7)));
  if(!Number.isInteger(level)||level<0||level>=stages.length||![epoch,time,cx,dy,z,coins,points,gem,flag].every(finite)||z<.2||z>1.01||
   !rows(players,15,2)||players.length!==2||players.some(p=>!Number.isInteger(p[7])||p[7]<0||p[7]>7)||
   !rows(enemies,5,200)||!rows(shots,6,90)||shots.some(b=>!Number.isInteger(b[3])||b[3]<-1||b[3]>7)||
   typeof gone!=='string'||typeof paused!=='string'||typeof note!=='string'||!Array.isArray(won)||!won.every(finite)||!Array.isArray(done))return;
  if(!s.running||s.epoch!==epoch||lv!==level){
   s.running=true;s.epoch=epoch;reset(level,s.mode);s.positions=null;s.saved=false;clearInput();
   dialog='';$('#shade').hidden=true;banner('');
  }
  const lastPhase=phase;
  phase=paused?'menu':'play';
  if(lastPhase!==phase){clearInput();icon($('#pause canvas'),paused?'play':'pause')}
  if(!s.confirm&&s.notice!==paused){banner(paused.slice(0,85));s.notice=paused}
  const snap=!s.positions||!!paused||lastPhase!==phase||Math.abs(cx-cam)>125||Math.abs(dy-depth)>140;
  const gap=clamp(time-tick,1,12);
  s.span=clamp((s.span||2)*.76+gap*.24,1,8);
  s.age=0;s.camera=[cx,dy,z];
  if(snap){cam=cx;depth=dy;zoom=z}
  tick=time;
  if(coins>count)fx(920,.12,'sine',1460);
  count=coins;score=points;shards=gem;checkpoint=flag;wins=won.slice(0,2);showSigns=!!signs;
  timer=note?1:0;toast=note.slice(0,60);
  for(let i=0;i<2;i++){
   const p=P[i],[x,y,dir,vx,ground,safe,hp,gun,ammo,cd,dead,jumps,vy,drop,onFloor]=players[i];
   if(cd>p.cd&&cd>0){fx([360,270,150,110,790,130,640,190][gun],.1,gun?'sawtooth':'square',70);burst(x+16*dir,y-11,guns[gun][1],4)}
   if(jumps>p.jumps)fx(330,.13,'triangle',710);
   if(hp<p.hp)burst(x,y-10,'#ff514a');
   if(snap||Math.hypot(x-p.x,y-p.y)>90||dead!==p.dead){p.x=x;p.y=y}
   Object.assign(p,{dir,vx,ground,safe,hp,gun,cd,dead,jumps,vy,drop,onFloor});p.ammo[gun]=gun?ammo:Infinity;
  }
  s.positions=players;
  for(const t of T)if(t.moving)t.x=t.base+sin(tick*.034)*19;
  // Replay unacknowledged movement only. Damage, pickups, doors and
  // weapon state always come from the host.
  const p2=P[1];
  if(Number.isSafeInteger(ackFrame))s.history=s.history.filter(h=>h.frame>ackFrame||h.revision>confirmed);
  if(snap||p2.dead)s.history=[];
  s.predicted={...p2,x:players[1][0],y:players[1][1]};
  for(const h of s.history)predict(h);
  for(let i=0;i<E.length;i++){
   const e=E[i],row=enemies[i];if(!row)continue;
   const [x,dir,hp,hit,frost]=row;
   e.speed=clamp((x-(e.targetX??x))/gap,-1.5,1.5);
   e.targetX=x;if(snap||Math.abs(x-e.x)>30)e.x=x;
   Object.assign(e,{dir,hp,hit,frost});
  }
  if(s.gone!==gone||snap){pick.forEach((p,i)=>p.gone=gone[i]==='1');s.gone=gone}
  const old=new Map(bullets.map(b=>[b.id,b]));
  bullets=shots.map(([x,y,vx,i,vy,id])=>{
   const prior=old.get(id);
   if(prior&&!snap&&Math.abs(prior.x-x)<48){x=x*.72+prior.x*.28;y=y*.72+prior.y*.28}
   return {x,y,vx,i,vy,id};
  });
  if(done.length&&!s.saved&&s.mode==='coop'&&(done[0]===null?!routes[lv]:routes[lv]?.includes(done[0]))){
   if(!cleared.includes(lv))cleared.push(lv);
   if(done[0]!==null&&!seen.includes(done[0]))seen.push(done[0]);
   save();s.saved=true;
  }
  if(paused)draw();
 }
 function predict(h){
  const p=s.predicted;if(!p||p.dead)return;
  if(p.drop>0)p.drop--;
  moveBody(p,Number(!!(h.held&2))-Number(!!(h.held&1)),h.edges&4,h.edges&8,true);
 }
 function animate(){
  if(!s?.positions)return;
  const h={frame:++s.frame,revision:s.revision,held:s.held,edges:s.edges};s.edges=0;
  s.history.push(h);if(s.history.length>14)s.history.shift();
  s.age++;
  const a=clamp(1.8/s.span,.26,.8);
  const [cx,dy,z]=s.camera;
  cam+=(cx-cam)*a;depth+=(dy-depth)*a;zoom+=(z-zoom)*a;
  const p=P[0],q=P[1],target=s.positions[0],lead=Math.min(s.age,4);
  p.x+=(target[0]+target[3]*lead-p.x)*a;
  p.y+=(target[1]+(target[4]?0:target[12]*lead)-p.y)*a;
  if(s.predicted&&!q.dead&&s.age<=14){
   const f=s.predicted,ox=f.x,oy=f.y;
   predict(h);
   q.x+=f.x-ox+(ox-q.x)*.27;q.y+=f.y-oy+(oy-q.y)*.27;
   q.vx=f.vx;q.dir=f.dir;q.ground=f.ground;
  }
  for(const e of E)if(e.targetX!=null)e.x+=(e.targetX+lead*e.speed-e.x)*a;
  if(s.age<=5){
   for(const b of bullets){b.x+=b.vx;b.y+=b.vy;if(b.i===5)b.vy+=.125}
   for(const t of T)if(t.moving)t.x=t.base+sin((tick+s.age)*.034)*19;
  }
  for(const a of sparks){a.x+=a.vx;a.y+=a.vy;a.vy+=.14;a.life--}
  sparks=sparks.filter(a=>a.life>0);
 }
 // A negative lookup is not an exit. Only a signed seat's explicit leave
 // sets a tombstone. A network timeout must never delete another player's room.
 function dropSocket(r){
  const old=r.socket;r.socket=null;r.retryAt=now()+8000;
  if(old){old.onmessage=null;old.close()}
 }
 function failure(r,n,reason){
  if(r!==s||n<=r.ack)return;
  if(reason==='missing'||reason==='expired')r.missing++;
  dropSocket(r);
  if(r.troubleSince===null)r.troubleSince=now();
 }
 function receive(r,msg,seq){
  if(r!==s)return;
  if(msg?.push){
   if(msg.error==='closed'){leave('对方已退出房间。',false);return}
   if(msg.fast&&Number.isSafeInteger(msg.n)&&msg.n>r.last){
    r.reply=now();deliver(r,msg,r.reply);
   }
   return;
  }
  const n=msg?.ack??seq;
  if(!Number.isSafeInteger(n)||n<=r.ack)return;
  if(msg.error==='closed'){leave('对方已退出房间。',false);return}
  if(msg.error||!Number.isFinite(msg.n)){failure(r,n,msg.error);return}
  const t=now();
  r.ack=n;r.reply=t;r.troubleSince=null;r.missing=0;
  const sent=r.sent.get(n);
  r.sent.delete(n);
  const path=msg.fast?(sent?.ws?'快速 WS':'快速 HTTP'):(r.code[0]==='S'?'共享中继':'本机中继');
  r.fast=!!msg.fast;
  if(sent){
   const sample=t-sent.t;
   r.rtt=r.path===path?r.rtt*.78+sample*.22:sample;
   if(r.path!==path||t-r.statsAt>=500){
    r.path=path;r.statsAt=t;
    $('#netStats').textContent=path+' · '+Math.round(r.rtt)+' ms';
    $('#netStats').dataset.slow=String(r.rtt>120);
   }
  }
  deliver(r,msg,t);
 }
 function deliver(r,msg,t){
  if(!r.paired&&msg.paired){r.paired=true;r.seen=t;roomStatus()}
  const fresh=msg.n>r.last&&Array.isArray(msg.data);
  if(fresh){r.last=msg.n;r.seen=t}
  if(r.stalled&&(!r.paired||fresh)){
   r.stalled=false;r.stallAt=null;r.connectionIssue=false;
   if(!r.confirm)banner('');
   roomStatus();
  }
  if(!fresh)return;
  if(guest())applyState(msg.data);else applyKeys(msg.data);
 }
 function socket(r){
  try{
   const ws=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/api/live');
   r.socket=ws;
   ws.onmessage=e=>{
    if(s!==r||ws!==r.socket)return;
    try{const msg=JSON.parse(e.data);if(!msg.ack&&!msg.push){dropSocket(r);return}receive(r,msg,msg.ack)}
    catch{dropSocket(r)}
   };
   ws.onclose=()=>{if(r.socket===ws){r.socket=null;r.retryAt=now()+8000}};ws.onerror=()=>ws.close();
  }catch{r.socket=null;r.retryAt=now()+8000}
 }
 function pump(urgent=false){
  const r=s;if(!r)return;
  const t=now();
  // Recheck the service on waking a suspended laptop before applying deadlines.
  if(t-r.lastPump>10000){
   r.reply=t;r.seen=t;r.stallAt=t;r.troubleSince=null;r.lastSend=-999;
   dropSocket(r);
  }
  r.lastPump=t;
  const pending=t-r.reply>5000,quiet=r.paired&&t-r.seen>5000;
  if(pending||quiet){
   if(!r.stalled){
    r.stalled=true;r.stallAt=t;clearKeys();clearInput();
    if(!guest()&&r.running&&phase==='play')pause();
    dropSocket(r);
   }
   r.connectionIssue=pending;
   if(!r.confirm&&r.running)banner(pending?'正在重新连接房间…':'等待队友恢复连接…');
   roomStatus();
  }
  if(pending&&t-r.reply>120000){
   leave(r.missing>=3?'服务器持续找不到这个房间，请重新建房。':'房间服务连接中断，请检查网络后重试。',false);return;
  }
  if(!pending&&quiet&&r.stalled&&t-r.stallAt>120000){
   leave('两分钟内未收到队友回应，请重新建房。',false);return;
  }
  if(r.ws&&typeof WebSocket==='function'&&!r.socket&&!r.stalled&&t>=r.retryAt)socket(r);
  const ws=r.socket?.readyState===1&&t-r.reply<3500;
  const period=r.stalled?1200:!r.running?(r.paired?310:900):
   r.fast?(ws&&guest()?(r.held?46:180):30):ws?48:65;
  if(t-r.lastSend<(urgent?0:period)||(!ws&&r.inflight>=2)||(ws&&r.socket.bufferedAmount>=16384))return;
  const b={op:'sync',v:10,last:r.last,code:r.code,key:r.key,seat:r.seat,n:++r.n,data:guest()?[r.held,r.taps,r.frame,r.revision]:snapshot()};
  r.lastSend=t;r.sent.set(b.n,{t,ws});
  if(r.sent.size>128)r.sent.delete(r.sent.keys().next().value);
  if(ws){
   try{r.socket.send(JSON.stringify(b))}catch{dropSocket(r)}
   return;
  }
  r.inflight++;
  api(b).then(m=>receive(r,m,b.n)).catch(()=>failure(r,b.n,'network')).finally(()=>r.inflight--);
 }
 function init(){
  $('#online').onclick=()=>lobby();
  const code=location.hash.match(/^#join=([A-HJ-NP-Z2-9]{8})$/i);
  if(code)lobby(code[1].toUpperCase());
  addEventListener('pagehide',e=>{if(s&&!e.persisted)release(s)});
  addEventListener('pageshow',e=>{if(s&&e.persisted)pump(true)});
  addEventListener('online',()=>pump(true));
 }
 return {init,guest,active,stepped,input,clearInput,afterReset,remotePause,animate,lobby,leave};
})();
