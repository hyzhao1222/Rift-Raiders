import assert from 'node:assert/strict';
import {makeServer} from './server.js';
import {WebSocket} from 'ws';
import {once} from 'node:events';

const server=makeServer();
server.listen(0,'127.0.0.1');await once(server,'listening');
const base='http://127.0.0.1:'+server.address().port;
const send=b=>fetch(base+'/api/room',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)}).then(r=>r.json());
async function check(post,mode){
 const h=await post({op:'create',mode,level:16});
 assert.match(h.code,/^[A-HJ-NP-Z2-9]{8}$/);
 const g=await post({op:'join',code:h.code});assert.equal(g.seat,1);assert.equal(g.level,mode==='duel'?0:16);
 assert.notEqual(h.key,g.key);
 assert.equal((await post({op:'join',code:h.code})).error,'unavailable');
 const host={...h,op:'sync',n:3,data:[80]},guest={...g,op:'sync',n:2,data:[12]};
 assert.equal((await post({...host,key:g.key})).error,'missing');
 assert((await post(host)).paired);
 assert.deepEqual((await post(guest)).data,[80]);
 assert.deepEqual((await post({...host,n:1,data:[40]})).data,[12]);
 assert.deepEqual((await post({...guest,n:3})).data,[80]);
 await post({...guest,op:'leave'});assert.equal((await post(host)).error,'closed');
}
try{
 for(const mode of ['coop','duel'])await check(send,mode);
 const h=await send({op:'create',mode:'coop',level:1}),g=await send({op:'join',code:h.code});
 const [x,y]=await Promise.all([1,2].map(async()=>{const socket=new WebSocket(base.replace('http','ws')+'/api/live');await once(socket,'open');return socket}));
 const ws=async (socket,r,n,data)=>{socket.send(JSON.stringify({...r,op:'sync',n,data}));return JSON.parse((await once(socket,'message'))[0])};
 try{
  for(let i=1;i<=80;i++){
   const a=await ws(x,h,i,[i,200]);if(i>1)assert.equal(a.data[0],i-1);
   const b=await ws(y,g,i,[i,100]);assert.equal(b.data[0],i)
  }
 }finally{x.close();y.close()}
 console.log('HTTP and WebSocket rooms passed');
}finally{server.close()}
