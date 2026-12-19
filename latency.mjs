// Exercise only a room created by this test. No credentials are printed.
import {once} from 'node:events';
import {setTimeout as wait} from 'node:timers/promises';
import assert from 'node:assert/strict';
import {WebSocket} from 'ws';
import {makeServer} from './server.js';
import {relay,memoryStore} from './relay.js';
let app,base=process.argv[2];
const local=!base;
if(local){
 const shared=memoryStore();shared.prefix='S';
 app=makeServer({shared:true,forward:async b=>{await wait(80);return relay(shared,b)}});
 app.listen(0,'127.0.0.1');await once(app,'listening');
 base='http://127.0.0.1:'+app.address().port;
}
const origin=new URL(base).origin;
const request=async b=>{
 const res=await fetch(origin+(b?'/api/room':'/api/health'),{redirect:'error',signal:AbortSignal.timeout(12000),
  ...(b?{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify(b)}:{})});
 assert(res.ok,'HTTP '+res.status);return res.json();
};
const links=[];
async function link(){
 const ws=new WebSocket(origin.replace(/^http/,'ws')+'/api/live',{origin,handshakeTimeout:5000});
 links.push(ws);
 const inbox=new Map(),pushed=new Map();
 ws.on('error',()=>{});
 ws.on('message',raw=>{
  const m=JSON.parse(raw);
  if(m.push)pushed.set(m.n,m.data);
  else inbox.get(m.ack)?.(m);
 });
 await once(ws,'open');
 return {pushed,send:b=>new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>reject(Error('WS acknowledgement timeout')),8000);
  inbox.set(b.n,m=>{inbox.delete(b.n);clearTimeout(timer);resolve(m)});
  ws.send(JSON.stringify(b));
 })};
}
const stats=a=>{
 a.sort((a,b)=>a-b);
 const p=q=>a[Math.ceil(q*a.length)-1].toFixed(1);
 console.log('RTT samples='+a.length+' p50='+p(.5)+' ms p95='+p(.95)+' ms');
 return +p(.5);
};
let host;
try{
 const health=await request();console.log('Health',health);
 assert.equal(health.game,'rift-10');assert(health.fastRelay);
 host=await request({op:'create',level:1,mode:'coop'});assert(host.key,host.error);
 const guest=await request({op:'join',code:host.code});assert(guest.key,guest.error);
 const seats=[host,guest];
 let pair;
 try{pair=[await link(),await link()]}catch(e){
  if(local)throw e;
  links.forEach(ws=>ws.terminate());
  console.warn('WebSocket unavailable, checking HTTP instead:',e.message);
  pair=[{send:request},{send:request}];
 }
 const ws=!!pair[0].pushed;
 console.log(host.code[0]==='S'?'shared room':'local room',ws?'WS':'HTTP');
 let seq=0;
 const run=async(v,count)=>{
  const times=[];let fast=0,verified=0;
  for(let i=0;i<count;i++){
   const n=++seq;
   const replies=await Promise.all(seats.map(async({key,code,seat})=>{
    const packet={op:'sync',v,key,code,seat,n,data:[n,seat]};
    const start=performance.now();
    if(local)await wait(15+(n%6));
    const res=await pair[seat].send(packet);
    if(local)await wait(15+(n%6));
    assert.equal(res.ack,n);assert(!res.error,res.error);assert(res.paired);
    if(i>=2)times.push(performance.now()-start);
    return res;
   }));
   if(i>=2&&replies.every(r=>r.fast))fast++;
   if(i>=2&&replies.every((r,j)=>r.data?.[0]===r.n&&r.n>=n-1&&r.data[1]===1-j))verified++;
   await wait(32);
  }
  const pushes=ws?pair.map((p,j)=>[...p.pushed].filter(([n,d])=>d?.[0]===n&&d[1]===1-j).length):[];
  console.log('v'+v,'both seats fast',fast+'/'+(count-2),'two-way snapshots',verified+'/'+(count-2),'pushes received',pushes);
  if(v===10){
   if(!ws||fast<count-2||pushes.some(x=>x<count-2))console.warn('Fast WS not consistently active. Check Upgrade and single-instance routing.');
   if(local){assert.equal(fast,count-2);assert(pushes.every(x=>x>=count-2))}
   assert(verified>0,'two-way sync failed');
  }
  return stats(times);
 };
 if(local)console.log('Simulated 15–20 ms each way + 80 ms per shared-store exchange');
 const before=local?await run(9,27):0;
 const after=await run(10,27);
 if(local){
  assert(after<before-45);
  const packet={op:'sync',v:10,seat:0,key:host.key,code:host.code,n:++seq,data:[seq,0]};
  assert.equal((await request({...packet,key:guest.key})).error,'missing');
  await wait(1350);
  const fallback=await request(packet);
  assert(!fallback.fast&&fallback.paired&&!fallback.error);
  console.log('Seat isolation and fallback after inactivity passed');
 }
}finally{
 links.forEach(ws=>ws.terminate());
 try{if(host?.key)await request({op:'leave',code:host.code,seat:0,key:host.key})}
 finally{app?.close()}
}
