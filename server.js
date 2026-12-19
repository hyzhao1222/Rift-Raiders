// TRAE entry point. All replicas forward S rooms to this game's shared store.
// L rooms are strictly local, for standalone use and offline development.
import {fastRelay} from './live.js';
import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {relay,limit,memoryStore} from './relay.js';
const WS=await import('ws').catch(()=>null);
const mime={html:'text/html; charset=utf-8',png:'image/png',js:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8'};
const okOrigin=req=>{try{return !req.headers.origin||new URL(req.headers.origin).host===req.headers.host||new URL(req.headers.origin).host===req.headers['x-forwarded-host']}catch{return false}};
const sharedURL='https://rift-raiders-arcade.kelvinezhao.chatgpt.site/api/room';
async function forwardRoom(b){
 // Send only game protocol fields. Never forward visitor cookies or headers.
 const {op,mode,level,code,key,seat,n,data}=b;
 const r=await fetch(sharedURL,{method:'POST',redirect:'error',signal:AbortSignal.timeout(op==='create'?5500:3900),
  headers:{'Content-Type':'application/json'},body:JSON.stringify({op,mode,level,code,key,seat,n,data})});
 if(!r.ok)throw Error('upstream');
 const msg=await r.json();
 if(!msg||typeof msg!=='object'||(!msg.error&&
  (op==='create'||op==='join'? !/^S[A-HJ-NP-Z2-9]{7}$/.test(msg.code)||!msg.key :
   op==='sync'? msg.ack!==n : !msg.left)))throw Error('protocol');
 return msg;
}
export function makeServer({shared=false,forward=forwardRoom}={}){
 const store=memoryStore(),{dispatch,prune}=fastRelay(route);
 const timer=setInterval(()=>{store.purge(Date.now());prune(Date.now())},15000);
 timer.unref();
 async function route(b){
  if(!b||!['create','join','sync','leave'].includes(b.op))return {error:'invalid'};
  if(!shared||b.op!=='create'&&b.code?.[0]!=='S')return relay(store,b,!!WS);
  try{
   const result=await forward(b);
   if(result.key)return {...result,ws:!!WS};
   return result;
  }catch{
   // A temporary failure must never move an existing room to a new store.
   if(b.op==='create')return {...await relay(store,b,!!WS),localOnly:true};
   return {error:'retry',ack:b.n};
  }
 }
 const budgets=new Map();
 function allow(req){
  const ip=req.socket.remoteAddress,now=Date.now();
  if(budgets.size>5000)budgets.clear();
  let b=budgets.get(ip);
  if(!b||now-b.time>=30000)budgets.set(ip,b={time:now,n:0});
  return ++b.n<=90;
 }
 const server=http.createServer(async(req,res)=>{
  const path=req.url.split('?')[0];
  res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Cache-Control','no-store');
  const reply=v=>{res.setHeader('Content-Type','application/json');res.end(JSON.stringify(v))};
  try{
   if(req.method==='POST'&&path==='/api/room'){
    if(!okOrigin(req)||!req.headers['content-type']?.startsWith('application/json'))return reply({error:'invalid'});
    const chunks=[];let size=0;
    for await(const chunk of req){size+=chunk.length;if(size>limit)return reply({error:'invalid'});chunks.push(chunk)}
    const b=JSON.parse(Buffer.concat(chunks).toString());
    if(['create','join'].includes(b.op)&&!allow(req))return reply({error:'busy'});
    return reply(await dispatch(b));
   }
   if(path==='/api/health')return reply({game:'rift-10',fastRelay:true,ws:!!WS,rooms:shared?'shared-preferred':'local'});
   const file=path==='/'?'index.html':path.slice(1),type=mime[file.split('.').at(-1)];
   if(!['GET','HEAD'].includes(req.method)||!type||!/^[\w-]+\.(js|html|css|png)$/.test(file)){res.writeHead(404);return res.end()}
   const buf=await readFile(new URL('./public/'+file,import.meta.url));
   res.setHeader('Content-Type',type);res.end(buf);
  }catch{if(path==='/api/room')return reply({error:'invalid'});res.writeHead(404);res.end()}
 });
 server.on('close',()=>clearInterval(timer));
 if(WS){
  const sockets=new WS.WebSocketServer({noServer:true,maxPayload:limit,perMessageDeflate:false});
  server.on('upgrade',(req,socket,head)=>{
   if(req.url!=='/api/live'||!okOrigin(req))return socket.destroy();
   sockets.handleUpgrade(req,socket,head,client=>{
    client.on('error',()=>client.terminate());
    socket.setNoDelay(true);
    let last=Date.now(),burst=0,active=0,latest;
    async function send(b){
     if(client.readyState!==1)return;
     if(active>=3){latest=b;return}
     active++;
     try{
      const out=await dispatch(b,client);
      if(client.readyState===1&&client.bufferedAmount<16384)client.send(JSON.stringify(out));
     }catch{client.close()}
     finally{
      active--;
      if(latest){const next=latest;latest=null;void send(next)}
     }
    }
    client.on('message',async msg=>{
     try{
      if(Date.now()-last>1000){last=Date.now();burst=0}
      const b=JSON.parse(msg);
      if(b.op!=='sync'||++burst>90)return client.close();
      void send(b);
     }catch{client.close()}
    });
   });
  });
 }
 return server;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const port=Number(process.env.PORT||process.argv.find((x,i)=>process.argv[i-1]==='--port')||8080);
 makeServer({shared:process.env.ROOM_BACKEND!=='local'}).listen(port,'0.0.0.0',()=>console.log('Rift Raiders listening on '+port));
}
