import assert from 'node:assert/strict';
import {once} from 'node:events';
import {relay,memoryStore} from './relay.js';
import {makeServer} from './server.js';
import {WebSocket} from 'ws';
const create={op:'create',mode:'coop',level:1};
const sync=(seat,n)=>({...seat,op:'sync',v:10,n,data:[n]});
const join=room=>({op:'join',code:room.code});
const now=Date.now;
try{
 let t=500000;Date.now=()=>t;
 const st=memoryStore(),h=await relay(st,create);
 t+=25*60000;
 const g=await relay(st,join(h));assert.equal(g.seat,1);
 t+=1000;assert((await relay(st,sync(h,1))).paired);
 t+=115000;assert.equal((await relay(st,sync(g,1))).n,1);
 t+=1800001;assert.equal((await relay(st,sync(g,2))).error,'missing');
 console.log('Simulated 25 min idle lobby, 115 s interruption and real expiry passed');
}finally{Date.now=now}
const st=memoryStore();st.prefix='S';let down=false;
const forward=async b=>{if(down)throw Error('offline');return relay(st,b)};
async function node(){
 const app=makeServer({shared:true,forward});app.listen(0,'127.0.0.1');await once(app,'listening');
 const base='http://127.0.0.1:'+app.address().port;
 return {app,base,post:async b=>(await fetch(base+'/api/room',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(b)})).json()};
}
const a=await node(),b=await node();
try{
 const h=await a.post(create);assert.equal(h.code[0],'S');
 const ws=new WebSocket(b.base.replace('http','ws')+'/api/live');await once(ws,'open');
 try{
  const probe=async n=>{ws.send(JSON.stringify(sync(h,n)));return JSON.parse((await once(ws,'message'))[0])};
  assert.equal((await probe(1)).paired,false);
  down=true;assert.equal((await probe(2)).error,'retry');
  const l=await b.post(create);assert.equal(l.code[0],'L');assert(l.localOnly);
  down=false;
  const g=await b.post(join(h));assert.equal(g.seat,1);
  await a.post(sync(g,1));assert.equal((await probe(3)).data[0],1);
  a.app.close();
  assert.equal((await b.post(sync(g,2))).n,3);
  await b.post({...g,op:'leave'});assert.equal((await probe(4)).error,'closed');
  console.log('Cross-instance HTTP/WS, temporary upstream failure, host node shutdown and explicit exit passed');
 }finally{ws.close()}
}finally{a.app.close();b.app.close()}
