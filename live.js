// A room stays in the existing store. After it authenticates both seats, a
// single TRAE process can switch live traffic locally, independent of store RTT.
const seatTTL=30000;
const fresh=1250;
const valid=b=>typeof b.code==='string'&&/^[A-HJ-NP-Z2-9]{8}$/.test(b.code)&&
 typeof b.key==='string'&&b.key.length===36&&(b.seat===0||b.seat===1)&&
 Number.isSafeInteger(b.n)&&b.n>0&&Array.isArray(b.data)&&JSON.stringify(b.data).length<=(b.seat?512:17500);
function emit(ws,packet){
 if(ws?.readyState===1&&ws.bufferedAmount<16384)ws.send(JSON.stringify(packet));
}
export function fastRelay(route){
 const cache=new Map();
 function prune(now){for(const [code,r] of cache)if(r.expires<now)cache.delete(code)}
 function close(code,r){
  if(cache.get(code)!==r)return;
  for(const p of r.seats)if(p)emit(p.ws,{push:true,error:'closed'});
  cache.delete(code);
 }
 function record(p,b,ws,t){
  if(b.n<=p.n)return false;
  p.n=b.n;p.data=b.data;p.at=t;p.ws=ws;return true;
 }
 async function dispatch(b,ws=null){
  if(b?.op==='leave'){
   const r=cache.get(b.code);
   if(r&&[0,1].includes(b.seat)&&r.seats[b.seat]?.key===b.key)close(b.code,r);
   return route(b);
  }
  if(b?.op!=='sync'||b.v!==10)return route(b);
  if(!valid(b))return {ack:b.n,error:'invalid'};
  const {code,seat,key,n}=b;
  let r=cache.get(code),p=r?.seats[seat],other=r?.seats[1-seat];
  const t=Date.now();
  if(r&&r.expires<=t){cache.delete(code);r=p=other=undefined}
  if(p&&p.key!==key)return {ack:n,error:'missing'};
  if(r&&r.expires>t&&p&&other&&t-other.at<=fresh&&t-p.at<=fresh){
   r.expires=t+seatTTL;
   if(record(p,b,ws,t)){
    // Guests send key transitions immediately. Push to a socket without
    // waiting for a poll. A missed push is repaired by the next reply.
    emit(other.ws,{push:true,paired:true,n,data:b.data,fast:true});
    if(t-p.saved>=1000&&!p.writing){
     p.writing=true;p.saved=t;
     route(b).then(out=>{
      if(out.error==='closed')close(code,r);
      else if(out.error==='missing'&&cache.get(code)===r)cache.delete(code);
     }).catch(()=>{}).finally(()=>{p.writing=false});
    }
   }
   return {ack:n,paired:true,age:t-other.at,n:other.n,data:b.last===other.n?null:other.data,fast:true};
  }
  // Only a successful authenticated store sync may establish a cached seat.
  const out=await route(b);
  if(out.error){
   if(out.error==='closed'&&r)close(code,r);
   return out;
  }
  if(r&&cache.get(code)!==r)return out;
  r=cache.get(code);
  if(!r){
   if(cache.size>=1024)prune(t);
   if(cache.size>=1024)return out;
   r={seats:[null,null]};cache.set(code,r);
  }
  p=r.seats[seat]??={key,n:0,at:t,saved:t};
  if(p.key===key)record(p,b,ws,Date.now());
  r.expires=Date.now()+seatTTL;
  return out;
 }
 return {dispatch,prune};
}
