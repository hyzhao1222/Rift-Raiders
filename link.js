'use strict';
// Native WebRTC. PeerServer is only a rendezvous point for automatic pairing.
// Manual invites carry SDP in the fragment, which is never sent to Pages.
const RiftLink=(()=>{
 const chars='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
 const random=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),b=>chars[b%32]).join('');
 const iceServers=[
  {urls:['stun:stun.cloudflare.com:3478','stun:stun.l.google.com:19302']},
  // PeerJS public default relay configuration (peers/peerjs, v1.5.5, lib/util.ts).
  {urls:['turn:eu-0.turn.peerjs.com:3478','turn:us-0.turn.peerjs.com:3478'],username:'peerjs',credential:'peerjsp'}
 ];
 const address='wss://0.peerjs.com/peerjs?key=peerjs';
 const pack=description=>btoa(description.sdp).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
 function unpack(text,type){
  const code=text.trim().split('#rtc=').at(-1).replace(/\s/g,'');
  if(!code.startsWith(type==='offer'?'RR11.':'OK11.')||code.length>28000)throw Error('code');
  const sdp=atob(code.slice(5).replaceAll('-','+').replaceAll('_','/'));
  if(!/^v=0/.test(sdp)||!/^m=application /m.test(sdp)||/^m=(?!application )/m.test(sdp))throw Error('sdp');
  return {type,sdp};
 }
 function open({host,code,manual,signal,onCode,status,onOpen,onData,onDrop,onExit}){
  const id='rr11-'+(host?code:random(23)),token=random(24);
  let pc,ws,control,frames,peer=host?'':'rr11-'+code,connectionId;
  let stopped=false,connected=false,paired=false,answered=false,serial=Promise.resolve();
  let heartbeat,retry,timeout,deadline,pairTimer,buffer=[],recent=0;
  const later=(fn,ms)=>setTimeout(()=>{if(!stopped)fn()},ms);
  function post(type,data={}){
   if(ws?.readyState===1)ws.send(JSON.stringify({type,dst:peer,payload:{type:'data',connectionId,...data}}));
  }
  function endPeer(){
   const old=pc;
   pc=control=frames=null;
   clearTimeout(pairTimer);
   if(connected){connected=false;onDrop()}
   old?.close();
  }
  function lost(){
   if(stopped)return;
   endPeer();
   if(manual){status('连接中断，请重新交换邀请和回执。');return}
   if(host&&!paired)peer='';
   status('正在等待队友重新连接…');
   if(!host){clearTimeout(retry);retry=later(()=>{if(!pc&&ws?.readyState===1)offer()},1600)}
  }
  function attach(c,owner){
   if(c.label==='state')frames=c;
   else if(c.label==='control')control=c;
   else return c.close();
   c.onopen=()=>{
    if(pc!==owner||connected||frames?.readyState!=='open'||control?.readyState!=='open')return;
    paired=connected=true;clearTimeout(pairTimer);clearTimeout(deadline);
    onOpen();
   };
   c.onmessage=e=>{
    if(owner!==pc||typeof e.data!=='string'||e.data.length>25000)return;
    let m;try{m=JSON.parse(e.data)}catch{return}
    if(m?.kind==='exit')onExit();
    else if(m&&typeof m==='object')onData(m);
   };
   c.onclose=()=>{if(owner===pc)lost()};
  }
  function prepare(initiator){
   endPeer();buffer=[];answered=false;
   const p=pc=new RTCPeerConnection({iceServers});
   p.onconnectionstatechange=()=>{
    if(pc!==p)return;
    if(p.connectionState==='failed')lost();
    else if(p.connectionState==='disconnected'){
     status('网络波动，正在恢复…');
     if(!manual)later(()=>{if(pc===p&&p.connectionState==='disconnected')lost()},6500);
    }
   };
   p.addEventListener?.('icegatheringstatechange',()=>{
    if(p===pc&&p.iceGatheringState==='complete'&&!connected&&!/^a=candidate:/m.test(p.localDescription?.sdp||'')){
     status('浏览器未找到 WebRTC 可用的网络地址，请检查网络或浏览器限制。');
    }
   });
   if(!manual){
    p.onicecandidate=e=>{if(pc===p&&e.candidate)post('CANDIDATE',{candidate:e.candidate})};
    pairTimer=later(()=>{if(p===pc&&!connected)lost()},16000);
   }
   if(initiator){
    attach(p.createDataChannel('control'),p);
    attach(p.createDataChannel('state',{ordered:false,maxRetransmits:0}),p);
   }else p.ondatachannel=e=>{if(pc===p)attach(e.channel,p)};
   return p;
  }
  async function complete(p,prefix){
   if(p.iceGatheringState!=='complete')await new Promise(resolve=>{
    const t=setTimeout(resolve,5200);
    p.addEventListener('icegatheringstatechange',()=>{if(p.iceGatheringState==='complete'){clearTimeout(t);resolve()}});
   });
   if(pc!==p||stopped||connected)return;
   if(!/^a=candidate:/m.test(p.localDescription?.sdp||'')){
    status('此浏览器未找到可用的直连地址，手动交换也无法建立连接。请退出并尝试普通房间码。');return;
   }
   onCode(prefix+pack(p.localDescription));
  }
  async function offer(){
   if(stopped||connected||pc)return;
   connectionId='dc_'+random(20);
   const p=prepare(true);
   try{
    await p.setLocalDescription(await p.createOffer());
    if(p!==pc)return;
    if(manual)await complete(p,'RR11.');
    else post('OFFER',{sdp:p.localDescription,label:'control',reliable:true,serialization:'json'});
   }catch{if(p===pc)status('创建连接失败，请重试。')}
  }
  async function remote(p,sdp){
   if(!sdp||typeof sdp.sdp!=='string'||!/^m=application /m.test(sdp.sdp)||/^m=(?!application )/m.test(sdp.sdp))throw Error('data only');
   await p.setRemoteDescription(sdp);
   if(p!==pc)return;
   for(const candidate of buffer.splice(0))await p.addIceCandidate(candidate).catch(()=>{});
  }
  async function accept(sdp){
   const p=prepare(false);
   await remote(p,sdp);if(pc!==p)return;
   await p.setLocalDescription(await p.createAnswer());if(pc!==p)return;
   if(manual)await complete(p,'OK11.');
   else post('ANSWER',{sdp:p.localDescription});
  }
  async function handle(m){
   const {type,src,payload:d}=m;
   if(type==='OPEN'){
    clearTimeout(timeout);
    if(!connected){
     status(host?'房间就绪，请分享邀请链接或房间码。':'正在与房主建立连接…');
     if(!host)await offer();
    }
    return;
   }
   if(type==='ID-TAKEN'||type==='ERROR'||type==='INVALID-KEY'){
    if(!connected)status('配对服务暂不可用，请使用手动连接。');
    return;
   }
   if(type==='EXPIRE'&&!host&&!connected){status('未找到房主，请核对房间码或手动连接。');return}
   if(!d||typeof src!=='string'||!/^rr11-[A-HJ-NP-Z2-9]{8,23}$/.test(src)||typeof d.connectionId!=='string'||d.connectionId.length>80)return;
   if(host&&type==='OFFER'&&d.type==='data'&&d.sdp?.type==='offer'){
    if(peer&&peer!==src){
     if(ws?.readyState===1)ws.send(JSON.stringify({type:'ANSWER',dst:src,payload:{connectionId:d.connectionId,busy:true}}));
     return;
    }
    if(Date.now()-recent<750)return;
    recent=Date.now();peer=src;connectionId=d.connectionId;
    status('正在与队友建立连接…');
    await accept(d.sdp);return;
   }
   if(!pc||src!==peer||d.connectionId!==connectionId)return;
   if(type==='ANSWER'&&!host&&!answered){
    if(d.busy){clearTimeout(pairTimer);status('房间已满，请向房主要新的房间码。');return}
    if(d.sdp?.type==='answer'){await remote(pc,d.sdp);answered=true}
   }else if(type==='CANDIDATE'&&d.candidate){
    if(pc.remoteDescription)await pc.addIceCandidate(d.candidate).catch(()=>{});
    else if(buffer.length<64)buffer.push(d.candidate);
   }
  }
  function dial(){
   if(stopped||manual)return;
   const sock=ws=new WebSocket(address+'&id='+id+'&token='+token+'&version=1.5.5');
   clearTimeout(timeout);
   timeout=later(()=>{if(!connected)status('配对服务响应较慢，可改用手动连接。')},7000);
   sock.onmessage=e=>{
    if(ws!==sock||stopped||typeof e.data!=='string'||e.data.length>35000)return;
    serial=serial.then(()=>{if(ws===sock&&!stopped)return handle(JSON.parse(e.data))}).catch(()=>{
     if(!connected)status('配对失败，可改用手动连接。');
    });
   };
   sock.onclose=()=>{
    if(stopped||ws!==sock)return;
    if(!connected)status('自动配对暂不可用，正在重试。也可使用手动连接。');
    later(dial,4200);
   };
  }
  function start(){
   if(manual){
    if(host)offer();
    else accept(unpack(signal,'offer')).catch(()=>status('邀请无效或已过期，请向房主索取新邀请。'));
   }else{
    dial();
    heartbeat=setInterval(()=>{if(ws?.readyState===1)ws.send(JSON.stringify({type:'HEARTBEAT'}))},5000);
    if(!host)deadline=later(()=>{if(!connected)status('未能连接，请检查房间码或改用手动连接。')},12500);
   }
  }
  return {start,async answer(text){
   if(!pc||!manual||!host||answered)throw Error('state');
   await remote(pc,unpack(text,'answer'));answered=true;
   deadline=later(()=>{if(!connected)status('直连未成功，请退出后用普通房间码尝试自动中继。')},15000);
  },send(m,urgent=false){
   const c=urgent?control:frames;
   if(c?.readyState!=='open'||c.bufferedAmount>32768)return false;
   try{c.send(JSON.stringify(m));return true}catch{return false}
  },close(notify){
   if(notify)this.send({kind:'exit'},true);
   stopped=true;clearInterval(heartbeat);
   for(const t of [deadline,pairTimer,retry,timeout])clearTimeout(t);
   ws?.close();connected=false;endPeer();
  },get connected(){return connected}};
 }
 return {open,makeCode:()=>random(8)};
})();
