// Both transports exchange the latest packet. Sequence numbers discard late
// responses. A player's seat token never appears in the invitation or peer data.
const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const invite=prefix=>prefix+Array.from(crypto.getRandomValues(new Uint8Array(7)),n=>alphabet[n%32]).join('');
export const limit=24576;
export async function relay(store,b,ws=false){
 const now=Date.now(),expires=now+30*60*1000;
 if(!b||typeof b!=='object')return {error:'invalid'};
 const {op,code,key,n,seat,data}=b;
 if(op==='create'){
  if(!['coop','duel'].includes(b.mode)||!Number.isInteger(b.level)||b.level<0||b.level>20)return {error:'invalid'};
  const room={code:invite(store.prefix||'L'),host:crypto.randomUUID(),mode:b.mode,level:b.mode==='duel'?0:b.level,ht:now,expires};
  if(!await store.create(room,now))return {error:'busy'};
  return {code:room.code,key:room.host,seat:0,mode:room.mode,level:room.level,ws};
 }
 if(typeof code!=='string'||!/^[A-HJ-NP-Z2-9]{8}$/.test(code))return {error:'invalid'};
 if(op==='join'){
  const token=crypto.randomUUID();
  const room=await store.join(code,token,now);
  return room?{code,seat:1,key:token,mode:room.mode,level:room.level,ws}:{error:'unavailable'};
 }
 if(typeof key!=='string'||key.length!==36||![0,1].includes(seat))return {error:'invalid'};
 if(op==='leave'){await store.leave(code,seat,key);return {left:true}}
 if(op!=='sync'||!Number.isSafeInteger(n)||n<1||!Array.isArray(data)||JSON.stringify(data).length>(seat?512:17500))return {error:'invalid'};
 const r=await store.sync(code,seat,key,n,JSON.stringify(data),now,expires);
 if(!r)return {error:'missing',ack:n};
 if(r.closed)return {error:'closed',ack:n};
 const peer=seat?'h':'g',age=now-r[peer+'t'];
 return {ack:n,paired:!!r.guest,age:r[peer+'t']?Math.max(age,0):null,n:r[peer+'n'],data:r[peer]?JSON.parse(r[peer]):null};
}
export function memoryStore(){
 const rooms=new Map();
 function purge(now){for(const [id,r] of rooms)if(r.expires<=now)rooms.delete(id)}
 return {
  purge,
  create(r,now){
   purge(now);
   if(rooms.size>=512||rooms.has(r.code))return false;
   rooms.set(r.code,{...r,hn:0,gn:0,gt:0});return true;
  },
  join(code,guest,now){
   const r=rooms.get(code);
   if(!r||r.closed||r.guest||r.expires<=now)return null;
   r.guest=guest;r.gt=now;r.expires=now+30*60*1000;return r;
  },
  leave(code,seat,key){
   const r=rooms.get(code);
   if(r&&r[seat?'guest':'host']===key&&!r.closed)
    Object.assign(r,{closed:true,h:null,g:null,expires:Date.now()+120000});
  },
  sync(code,seat,key,n,data,now,expires){
   const r=rooms.get(code),p=seat?'g':'h';
   if(!r||r.expires<=now||r[seat?'guest':'host']!==key)return null;
   if(r.closed)return {closed:true};
   if(n>r[p+'n']){r[p+'n']=n;r[p]=data;r[p+'t']=now;r.expires=expires}
   return r;
  }
 };
}
