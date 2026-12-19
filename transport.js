'use strict';
// Lightweight fallback for classroom demos. No retained messages, no lobby
// listing. Only encrypted game packets go to the public MQTT test brokers.
const GameTransport=(()=>{
 const encode=s=>new TextEncoder().encode(s);
 const decode=b=>new TextDecoder().decode(b);
 const bytes=(...parts)=>{
  const b=new Uint8Array(parts.reduce((n,a)=>n+a.length,0));
  let offset=0;for(const a of parts){b.set(a,offset);offset+=a.length}return b;
 };
 const word=n=>[n>>8,n&255];
 const field=s=>{const b=encode(s);return bytes(word(b.length),b)};
 function packet(type,...parts){
  const body=bytes(...parts),header=[type];let n=body.length;
  do{const digit=n%128;n=Math.floor(n/128);header.push(digit+(n?128:0))}while(n);
  return bytes(header,body);
 }
 const hex=b=>Array.from(b,n=>n.toString(16).padStart(2,'0')).join('');
 const nonce=()=>hex(crypto.getRandomValues(new Uint8Array(10)));
 async function roomKey(code){
  const base=await crypto.subtle.importKey('raw',encode(code),'PBKDF2',false,['deriveBits']);
  const bits=await crypto.subtle.deriveBits({name:'PBKDF2',salt:encode('RiftRaiders/v11/rooms'),hash:'SHA-256',iterations:160000},base,512);
  const key=await crypto.subtle.importKey('raw',bits.slice(0,32),'AES-GCM',false,['encrypt','decrypt']);
  return {key,topic:'rift11/'+hex(new Uint8Array(bits,32,20))};
 }
 function broker(url,topic,role,onPacket,onLost){
  const socket=new WebSocket(url,'mqtt');
  socket.binaryType='arraybuffer';
  let ready=false,tail=new Uint8Array();
  const incoming=topic+'/'+(1-role),outgoing=field(topic+'/'+role);
  socket.onopen=()=>socket.send(packet(16,field('MQTT'),[4,2,0,45],field('rr'+nonce())));
  function read(type,b){
   if(type===32&&b[1]===0)socket.send(packet(130,[0,1],field(incoming),[0]));
   if(type===144&&b[2]===0)ready=true;
   if(type===48&&ready){
    const end=2+(b[0]<<8)+b[1];
    if(end<b.length&&decode(b.slice(2,end))===incoming)onPacket(b.slice(end));
   }
  }
  socket.onmessage=e=>{
   if(!(e.data instanceof ArrayBuffer)||e.data.byteLength>98304)return;
   tail=bytes(tail,new Uint8Array(e.data));
   while(tail.length>1){
    let end=1,mul=1,n=0,v;
    do{
     if(end===tail.length)return;
     if(end>4){socket.close();return}
     v=tail[end++];n+=(v&127)*mul;mul*=128;
    }while(v&128);
    if(n>50000){socket.close();return}
    if(tail.length<end+n)return;
    read(tail[0],tail.slice(end,end+n));tail=tail.slice(end+n);
   }
  };
  socket.onclose=()=>{ready=false;onLost()};
  return {send(body){
   if(!ready||socket.readyState!==1||socket.bufferedAmount>16000)return false;
   socket.send(packet(48,outgoing,body));return true;
  },close(){socket.onclose=null;socket.close()},get ready(){return ready}};
 }
 function fallback(opt,established){
  let active,closed=false,key,topic,seq=0,peer='',last=0,timer,lastHeard=0;
  const role=opt.host?0:1,me=nonce(),paths=new Map(),backoff=new Map();
  const urls=['wss://mqtt.eclipseprojects.io/mqtt','wss://broker.emqx.io:8084/mqtt','wss://broker.hivemq.com:8884/mqtt'];
  function send(m,path=active){
   if(!path?.ready||closed)return false;
   const iv=crypto.getRandomValues(new Uint8Array(12));
   const plain=encode(JSON.stringify([role,me,peer,++seq,m]));
   crypto.subtle.encrypt({name:'AES-GCM',iv},key,plain).then(cipher=>{
    if(!closed)path.send(bytes(iv,new Uint8Array(cipher)));
   }).catch(()=>{});
   return true;
  }
  // The guest measures a round trip through both players on every reachable
  // broker. Only the selected broker carries gameplay.
  const scores=new Map();
  let selected=null,decideAt=0;
  function choose(){
   if(active||closed||opt.host)return;
   const candidates=[...scores].filter(([p])=>p.ready).sort((a,b)=>a[1]-b[1]);
   selected=candidates[0]?.[0]||null;
   if(selected)send({kind:'seek'},selected);
   else decideAt=0;
  }
  async function receive(path,b){
   if(closed||b.length<30||b.length>24576||active&&path!==active)return;
   try{
    const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:b.slice(0,12)},key,b.slice(12));
    const [from,sender,target,n,m]=JSON.parse(decode(plain));
    if(closed||active&&path!==active||from!==1-role||!/^([a-f0-9]{20})$/.test(sender)||peer&&peer!==sender||
      target&&target!==me||!Number.isSafeInteger(n)||n<=last||!m||typeof m!=='object')return;
    if(!active){
     if(m.kind==='probe'&&opt.host&&Number.isFinite(m.at)){
      send({kind:'echo',at:m.at,for:sender},path);return;
     }
     if(m.kind==='echo'&&!opt.host&&m.for===me&&Number.isFinite(m.at)){
      const elapsed=performance.now()-m.at;
      if(elapsed<0||elapsed>10000||selected)return;
      scores.set(path,Math.min(scores.get(path)??Infinity,elapsed));
      if(!decideAt){
       opt.status('已找到房主，正在比较中继延迟…');
       decideAt=setTimeout(choose,1600);
      }
      return;
     }
     if(m.kind!=='seek'&&m.kind!=='found')return;
     if(!opt.host&&!(target===me&&m.kind==='found'))return;
     if(opt.host&&m.kind!=='seek')return;
     peer=sender;active=path;clearTimeout(decideAt);scores.clear();selected=null;decideAt=0;
     for(const [url,p] of paths)if(p!==active){p.close();paths.delete(url)}
     if(opt.host)send({kind:'found'});
     established();
    }
    last=n;lastHeard=performance.now();
    if(m.kind==='seek'){if(opt.host)send({kind:'found'});return}
    if(m.kind==='found')return;
    if(target!==me)return;
    if(m.kind==='exit')opt.onExit();else opt.onData(m);
   }catch{/* Ignore unauthenticated or malformed packets. */}
  }
  function drop(path){
   if(closed||path!==active)return;
   active=null;opt.onDrop();
  }
  let tries=0;
  function poll(){
   if(closed)return;
   if(active){
    if(performance.now()-lastHeard<7000)return;
    const old=active;drop(old);old.close();paths.clear();
   }
   tries++;
   for(const endpoint of urls){
    if(!paths.has(endpoint)&&(backoff.get(endpoint)||0)<performance.now()){
     const p=broker(endpoint,topic,role,b=>receive(p,b),()=>{
      if(paths.get(endpoint)!==p)return;
      paths.delete(endpoint);scores.delete(p);if(selected===p){selected=null;decideAt=0}
      backoff.set(endpoint,performance.now()+16000);drop(p);
     });
     paths.set(endpoint,p);
    }
    const p=paths.get(endpoint);
    if(p?.ready&&!opt.host){
     if(!selected)send({kind:'probe',at:performance.now()},p);
     else if(p===selected)send({kind:'seek'},p);
    }
    if(p?.ready&&opt.host&&tries%14===0)send({kind:'waiting'},p);
   }
   if(tries===5&&!opt.host)opt.status('正在尝试备用通道，请确认房主仍在房间中。');
   if(tries===10&&![...paths.values()].some(p=>p.ready))opt.status('当前网络无法连接备用服务，可尝试手动连接或更换网络。');
  }
  return {
   async start(){
    ({key,topic}=await roomKey(opt.code));
    if(closed)return;
    poll();timer=setInterval(poll,1450);
   },
   send,
   close(notify){
    clearInterval(timer);clearTimeout(decideAt);
    if(notify&&active)send({kind:'exit'});
    const done=()=>{closed=true;for(const p of paths.values())p.close();paths.clear();active=null};
    if(notify&&active)setTimeout(done,200);else done();
   },
   get connected(){return !!active}
  };
 }
 function open(opt){
  let rtc,backup,chosen,alarm,closed=false;
  const select=link=>{
   if(closed||chosen&&chosen!==link)return;
   chosen=link;clearTimeout(alarm);
   if(link===rtc)backup?.close(false);
   else rtc?.close(false);
   opt.onOpen();
  };
  const startBackup=()=>{
   if(closed||chosen||opt.manual||backup)return;
   backup=fallback(opt,()=>select(backup));
   backup.start().catch(()=>opt.status('备用连接不可用，请使用 HTTPS 打开网站。'));
  };
  return {
   start(){
    if(window.RTCPeerConnection){
     rtc=RiftLink.open({...opt,status:msg=>{
       if(!opt.manual&&msg.includes('未找到 WebRTC'))opt.status('直连地址不可用，等待加密中继配对。可继续使用此房间码。');
       else opt.status(msg);
      },onOpen:()=>select(rtc),
      onExit:()=>{if(chosen===rtc)opt.onExit()},
      onDrop:()=>{if(chosen===rtc)opt.onDrop()},
      onData:m=>{if(chosen===rtc)opt.onData(m)}});
     try{rtc.start()}catch(e){if(opt.manual)throw e;startBackup()}
    }
    if(!opt.manual)alarm=setTimeout(startBackup,rtc?4800:0);
   },
   answer:text=>rtc.answer(text),
   send:(m,urgent)=>!chosen?false:chosen===rtc?rtc.send(m,urgent):backup.send(m),
   close(notify){closed=true;clearTimeout(alarm);rtc?.close(notify&&chosen===rtc);backup?.close(notify&&chosen===backup)},
   get connected(){return !!chosen?.connected},
   get relayed(){return !!chosen&&chosen===backup}
  };
 }
 return {open};
})();
