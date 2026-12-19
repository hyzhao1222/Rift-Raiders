// Optional live deployment check. Exercises only the two seats it creates.
import assert from 'node:assert/strict';
import { setTimeout as delay } from 'node:timers/promises';
const url=new URL(process.argv[2]||'http://127.0.0.1:8080');
const post=async b=>{
 const r=await fetch(new URL('/api/room',url),{method:'POST',redirect:'error',headers:{'Content-Type':'application/json','Origin':url.origin},signal:AbortSignal.timeout(12000),body:JSON.stringify(b)});
 assert(r.ok,'HTTP '+r.status);
 return r.json()
};
const health=await (await fetch(new URL('/api/health',url),{signal:AbortSignal.timeout(12000)})).json();
assert.equal(health.game,'rift-10');
const h=await post({op:'create',mode:'coop',level:1});assert(h.key,h.error||'Create failed');
const sync=(r,n)=>post({op:'sync',seat:r.seat,code:r.code,key:r.key,n,data:[n]});
try{
 console.log('Room backend:',h.code.startsWith('S')?'shared':'local');
 let n=0;const first=Date.now();
 do{
  const res=await sync(h,++n);assert.equal(res.paired,false,res.error||'Unexpected guest');
  await delay(3000);
 }while(Date.now()-first<65000);
 const g=await post({op:'join',code:h.code});assert.equal(g.seat,1,g.error);
 const q=await sync(g,1);assert.equal(q.n,n);
 const v=await sync(h,++n);assert.equal(v.paired,true);assert.equal(v.n,1);
 assert.equal((await sync(g,2)).n,n);
 console.log('Passed 65 s lobby, late join and two-way HTTP sync.');
 if(h.localOnly)console.warn('Shared service unavailable. This room requires a single Node instance.');
}finally{await post({op:'leave',code:h.code,key:h.key,seat:0})}
