// Mock only the MQTT broker. Clients use real Web Crypto and MQTT wire frames.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const sockets=new Set();
class WS{
 constructor(url){
  this.url=url;this.readyState=1;this.bufferedAmount=0;sockets.add(this);
  setTimeout(()=>this.onopen(),5);
 }
 reply(buf){setTimeout(()=>this.onmessage({data:Uint8Array.from(buf).buffer}),this.url.includes('emqx')?8:125)}
 send(buf){
  let i=1;while(buf[i++]&128){}
  if(buf[0]===16)return this.reply([32,2,0,0]);
  if(buf[0]===130)i+=2;
  const n=buf[i]*256+buf[i+1];
  const topic=Buffer.from(buf.slice(i+2,i+2+n)).toString();
  if(buf[0]===130){this.topic=topic;return this.reply([144,3,0,1,0])}
  assert(!Buffer.from(buf).includes('RIFT-DATA'));
  for(const ws of sockets)if(ws.url===this.url&&ws.topic===topic)ws.reply(buf);
 }
 close(){sockets.delete(this);this.readyState=3;this.onclose?.()}
}
const env={window:{},console,TextEncoder,TextDecoder,WebSocket:WS,crypto,performance,Uint8Array,ArrayBuffer,setTimeout,clearTimeout,setInterval,clearInterval};
const {open}=vm.runInNewContext(fs.readFileSync(__dirname+'/../transport.js','utf8')+';GameTransport',env);
const until=async fn=>{for(let i=0;i<250;i++){if(fn())return;await new Promise(r=>setTimeout(r,30))}throw Error('Timeout '+fn)};
(async()=>{
 const inbox=[[],[]],pair=[0,1].map(i=>open({host:i===0,code:'C23JX23F',onOpen(){},onDrop(){},onExit(){inbox[i].push('exit')},onData:m=>inbox[i].push(m),status(){}}));
 try{
  pair.forEach(p=>p.start());await until(()=>pair.every(p=>p.connected&&p.relayed));
  assert([...sockets].every(s=>s.url.includes('emqx')),'lowest measured RTT wins');
  assert(pair[0].send({kind:'frame',data:'RIFT-DATA'.repeat(200)},false));assert(pair[1].send({kind:'frame',data:[13]},true));
  await until(()=>inbox.every(a=>a.length));assert.equal(inbox[1][0].data.length,1800);assert.equal(inbox[0][0].data[0],13);
  for(const p of [...sockets])p.close();
  await until(()=>pair.every(p=>p.connected));pair[1].close(true);
  await until(()=>inbox[0].includes('exit'));
  console.log('Encrypted transport, reconnect on another broker and exit passed');
 }finally{pair.forEach(p=>p.close(false))}
})().catch(e=>{console.error(e);process.exit(1)})
