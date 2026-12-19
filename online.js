'use strict';
// Host owns simulation and room menus. Guests send inputs and interpolate
// compact snapshots using the same map seed. Never accept peer HTML or scripts.
const net=(()=>{
 let s=null,choice='coop';
 const valid=/^[A-HJ-NP-Z2-9]{8}$/;
 const localKeys=['a','d','w','s','space','q'];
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
  if(s)$('#netStats').textContent=s.link?.connected?(s.link.relayed?'中继':'WebRTC'):'连接中…';
  $('#app').classList.toggle('network',!!s);
  $('#app').classList.toggle('guest',guest());
  $('#online').classList.toggle('live',!!s);
  $('#online span').textContent=s?'P'+(s.seat+1)+' · 房间':'远程联机';
  $('#online').title=s?(s.manual?'手动房间':'房间 '+s.code)+' · '+names[s.mode]:'远程联机';
  if(s){
   $('#hints').innerHTML='<span><kbd>A</kbd><kbd>D</kbd> 移动</span><span><kbd>W</kbd> 二段跳</span><span><kbd>S</kbd> 下落</span><span><kbd>空格</kbd> 射击</span><span><kbd>Q</kbd> 换枪</span>';
   $('#turn').textContent='P'+(s.seat+1)+' · '+names[s.mode];
   C.setAttribute('aria-label','远程联机 P'+(s.seat+1)+'，WASD 移动，空格射击，Q 换枪');
  }
 }
 function choose(m){
  choice=m;
  for(const k of ['coop','duel'])$('#'+k+'Net').setAttribute('aria-pressed',String(m===k));
 }

 function lobby(code='',message=''){
  if(s)return room();
  popup('远程联机','<div class="roomTypes"><button id="coopNet">双人合作<small>'+stages[lv][0]+' · 一起闯关</small></button><button id="duelNet">双人对决<small>竞技场 · 先得 5 分</small></button></div>'+
   '<button class="go" id="roomCreate">创建房间</button><form class="invite"><input id="roomInput" aria-label="邀请链接或房间码" maxlength="30000" autocomplete="off" spellcheck="false" placeholder="输入 8 位房间码或粘贴邀请"><button class="alt">加入房间</button></form>'+
   '<p class="netInfo">每人使用 WASD、空格和 Q。仅与信任的队友交换邀请。<br>优先 WebRTC，直连可能向队友显示网络地址。<br>自动模式可用公共 MQTT 测试服务转发加密游戏数据。</p>'+
   '<button id="manual" class="textLink">自动配对失败？创建手动邀请</button><div id="netError" role="alert"></div>','online');
  choose(choice);$('#roomInput').value=code;$('#netError').textContent=message;
  $('#coopNet').onclick=()=>choose('coop');$('#duelNet').onclick=()=>choose('duel');
  $('#roomCreate').onclick=()=>connect(true,false);
  $('#manual').onclick=()=>connect(true,true);
  $('.invite').onsubmit=e=>{
   e.preventDefault();
   const raw=$('#roomInput').value.trim().split('#').at(-1).replace(/^(join|rtc)=/,'');
   if(raw.startsWith('RR11.'))return connect(false,true,raw);
   const key=raw.toUpperCase().replace(/[\s-]/g,'');
   if(!valid.test(key)){$('#netError').textContent='请核对 8 位房间码，或粘贴完整邀请链接。';return}
   connect(false,false,key);
  };
 }
 function connect(host,manual,code=''){
  if(manual&&!window.RTCPeerConnection){$('#netError').textContent='当前浏览器不支持 WebRTC，请使用新版 Chrome、Edge 或 Firefox。';return}
  soundtrack.start();
  const r=s={seat:host?0:1,code:host?RiftLink.makeCode():code,manual,level:lv,mode:choice,n:0,last:0,seen:now(),paired:false,running:false,held:0,taps:Array(7).fill(0),read:Array(7).fill(0),lastSend:-999,epoch:0,frame:0,history:[],edges:0,processed:0,revision:0,confirmed:0,pings:new Set(),lastPing:-999,
    status:manual?'正在生成连接信息…':'正在联系配对服务…'};
  history.replaceState(null,'',location.pathname+location.search);
  reset(r.level,r.mode);room();
  r.link=GameTransport.open({host,manual,code:r.code,signal:code,
   onCode:value=>{if(s!==r)return;r.ticket=value;r.status=host?'发送邀请链接后，在下方粘贴队友的回执。':'请将回执发给房主，保持此页面打开。';room()},
   status:text=>{if(r===s){r.status=text;roomStatus()}},
   onOpen:()=>{if(r!==s)return;r.seen=now();r.stalled=false;r.lastPing=-999;$('#netStats').textContent=r.link.relayed?'中继':'WebRTC';hello(r);pump(true)},
   onData:m=>{if(s===r)receive(r,m)},
   onExit:()=>{if(s===r)leave('队友已退出房间。',false)},
   onDrop:()=>{if(r===s&&r.paired)stall(r)}
  });
  try{r.link.start();r.timer=setInterval(pump,16)}
  catch{leave('无法建立连接，请检查邀请是否完整。',false)}
 }
 function room(){
  if(!s)return;
  if(!guest()&&s.running&&dialog==='finish'&&phase==='menu'){leavePrompt();$('#linkState').style.zIndex=s.confirm?'6':'';return}
  if(guest()&&s.running){leavePrompt();return}
  const r=s,host=!guest();
  const label=!host&&!r.paired?'加入房间':names[r.mode]+' · '+(host?'P1 房主':'P2');
  popup(label,(!r.manual?'<div class="roomCode"></div>':'')+'<p id="roomStatus" role="status"></p>'+
   '<div id="pairTools">'+(r.manual&&r.ticket?'<input id="shareText" aria-label="连接信息" readonly>':'')+
   (r.manual&&host&&r.ticket?'<form class="invite response"><input id="response" aria-label="队友回执" maxlength="28000" placeholder="粘贴队友回执" autocomplete="off"><button class="go">确认连接</button></form>':'')+
   '<div class="opts">'+(r.manual?r.ticket?'<button class="alt" id="copyRoom">'+(host?'复制邀请链接':'复制回执')+'</button>':'':host?'<button class="alt" id="copyRoom">复制邀请链接</button>':'')+
   (!r.manual?'<button id="fallback" class="alt">'+(host?'手动邀请':'手动加入')+'</button>':'')+'</div><div id="copyNote" role="status"></div></div>'+
   '<div class="opts">'+(host?'<button id="netStart" class="go">'+(r.running?'继续游戏':'开始游戏')+'</button>':'')+
   '<button class="alt" id="leaveRoom">退出房间</button></div>','online');
  $('.close').hidden=true;$('#leaveRoom').onclick=()=>leave();
  if(!r.manual){
   $('.roomCode').textContent=r.code;
   $('#fallback').onclick=()=>{leave();lobby('','请粘贴房主的完整手动邀请链接。');if(host)connect(true,true)};
  }
  const text=r.manual&&!host?r.ticket:location.origin+location.pathname+location.search+(r.manual?'#rtc='+r.ticket:'#join='+r.code);
  if($('#shareText')){$('#shareText').value=text;$('#shareText').onclick=e=>e.target.select()}
  if($('#copyRoom'))$('#copyRoom').onclick=async()=>{
   try{await navigator.clipboard.writeText(text);if(r===s&&$('#copyNote'))$('#copyNote').textContent=host?'邀请链接已复制':'回执已复制'}
   catch{if(r!==s||!$('#copyNote'))return;
    if(!$('#shareText'))$('#copyNote').innerHTML='<input id="shareText" readonly>';
    $('#shareText').value=text;$('#shareText').select()}
  };
  if($('.response'))$('.response').onsubmit=async e=>{
   e.preventDefault();
   try{await r.link.answer($('#response').value);r.status='回执已接收，正在建立连接…'}
   catch{r.status='回执无效，请核对后重新粘贴。'}
   if(s===r)roomStatus();
  };
  if(host)$('#netStart').onclick=()=>{
   if(!s?.paired||s.stalled||!s.link.connected)return;
   s.running=true;startRound();pump(true);
  };
  roomStatus();
 }
 function roomStatus(){
  if(dialog!=='online'||!$('#roomStatus')||!s)return;
  const status=s.stalled?'等待队友恢复连接…':!s.paired?s.status:
   guest()?'已加入，等待房主开始':s.running?'已暂停':'队友已加入 · '+(s.mode==='duel'?'竞技场':stages[lv][0]);
  if($('#roomStatus').textContent!==status)$('#roomStatus').textContent=status;
  $('#pairTools').hidden=s.paired;
  if($('#netStart'))$('#netStart').hidden=!s.paired||s.stalled;
 }
 function leavePrompt(){
  const box=$('#linkState');s.confirm=!s.confirm;clearInput();
  box.style.pointerEvents=s.confirm?'auto':'none';
  if(s.confirm){
   box.hidden=false;box.innerHTML='<div class="opts"><button class="alt" id="stay">返回游戏</button><button class="go" id="quit">退出房间</button></div>';
   $('#stay').onclick=leavePrompt;$('#quit').onclick=()=>leave();
  }else banner('');
 }
 function leave(message='',notify=true){
  if(!s)return;
  const r=s;s=null;clearInterval(r.timer);r.link?.close(notify);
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
  const historyLimit=clamp(Math.ceil((s.rtt||160)*.06)+6,14,72);
  s.history.push(h);if(s.history.length>historyLimit)s.history.splice(0,s.history.length-historyLimit);
  s.age++;
  const a=clamp(1.8/s.span,.26,.8);
  const [cx,dy,z]=s.camera;
  cam+=(cx-cam)*a;depth+=(dy-depth)*a;zoom+=(z-zoom)*a;
  const p=P[0],q=P[1],target=s.positions[0],lead=Math.min(s.age,4);
  p.x+=(target[0]+target[3]*lead-p.x)*a;
  p.y+=(target[1]+(target[4]?0:target[12]*lead)-p.y)*a;
  if(s.predicted&&!q.dead&&s.age<=Math.min(24,historyLimit)){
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

 function hello(r){
  r.link.send({kind:'hello',version:11,seat:r.seat,mode:r.mode,level:r.level},true);
 }
 function receive(r,m){
  const t=now();
  if(m.kind==='hello'){
   if(m.version!==11||m.seat!==1-r.seat||!['coop','duel'].includes(m.mode)||!Number.isInteger(m.level)||m.level<0||m.level>=stages.length)return;
   if(!r.paired){
    r.paired=true;
    if(guest()){r.mode=m.mode;r.level=m.level;reset(r.level,r.mode);room()}
    hello(r);
   }
   r.stalled=false;r.seen=t;roomStatus();if(!r.confirm)banner('');pump(true);return;
  }
  if(!r.paired)return;
  if(m.kind==='ping'){if(Number.isFinite(m.at))r.link.send({kind:'pong',at:m.at});return}
  if(m.kind==='pong'){
   const v=t-m.at;
   if(!r.pings.delete(m.at)||!Number.isFinite(v)||v<0||v>12000)return;
   r.rtt=r.rtt==null?v:r.rtt*.65+v*.35;
   $('#netStats').textContent=(r.link.relayed?'中继':'WebRTC')+' · '+Math.round(r.rtt)+' ms';
   $('#netStats').dataset.slow=String(r.rtt>120);return;
  }
  if(m.kind!=='frame'||!Number.isSafeInteger(m.n)||m.n<=r.last||!Array.isArray(m.data))return;
  r.seen=t;r.last=m.n;
  if(r.stalled){r.stalled=false;if(!r.confirm)banner('');roomStatus()}
  if(guest())applyState(m.data);else applyKeys(m.data);
 }
 function stall(r){
  if(r.stalled)return;
  r.stalled=true;clearKeys();clearInput();
  if(!guest()&&r.running&&phase==='play')pause();
  if(r.running&&!r.confirm)banner(r.manual?'等待连接恢复，若无法恢复请重新交换邀请。':'网络中断，正在等待队友恢复…');
  $('#netStats').textContent='连接中断';roomStatus();
 }
 function pump(urgent=false){
  const r=s;if(!r?.link)return;
  const t=now();
  if(r.paired&&t-r.seen>5000)stall(r);
  if(r.stalled&&t-r.seen>120000){leave('两分钟内未恢复连接，请重新建房。',false);return}
  if(!r.link.connected)return;
  if(!r.paired){if(t-r.lastSend>800){hello(r);r.lastSend=t}return}
  if(t-r.lastPing>950){r.lastPing=t;r.pings.add(t);if(r.pings.size>6)r.pings.delete(r.pings.values().next().value);r.link.send({kind:'ping',at:t})}
  const period=!r.running?650:r.link.relayed?(phase==='menu'?360:guest()&&!r.held?260:95):guest()?(r.held?45:95):phase==='menu'?100:28;
  if(!urgent&&t-r.lastSend<period)return;
  const data=guest()?[r.held,r.taps,r.frame,r.revision]:snapshot();
  if(r.link.send({kind:'frame',n:++r.n,data},urgent))r.lastSend=t;
 }
 function init(){
  $('#online').onclick=()=>lobby();
  const code=location.hash.match(/^#join=([A-HJ-NP-Z2-9]{8})$/i);
  if(code)lobby(code[1].toUpperCase());
  if(location.hash.startsWith('#rtc=RR11.'))lobby(location.hash.slice(5),'收到手动邀请，点击「加入房间」生成回执。');
  addEventListener('pagehide',e=>{if(s&&!e.persisted)s.link.close(true)});
  addEventListener('pageshow',e=>{if(s&&e.persisted)pump(true)});
  addEventListener('online',()=>pump(true));
 }
 return {init,guest,active,stepped,input,clearInput,afterReset,remotePause,animate,lobby,leave};
})();
