const fs=require('fs'),vm=require('vm'),assert=require('assert'),{once}=require('events');
const source=['art','layers','music','online','game'].map(f=>fs.readFileSync('public/'+f+'.js','utf8')).join('\n');
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const until=async (f)=>{for(let i=0;i<180;i++){if(f())return;await wait(30)}throw new Error('Timeout: '+f)};
function client(base,ws,post,clock){
 const g=new Proxy({},{get:()=>()=>{}});
 const el=()=>({dataset:{},classList:{toggle(){}},style:{},setAttribute(){},getContext(){return g},scrollIntoView(){},value:''});
 const els={},events={};
 let c=vm.createContext({console,location:new URL(base),history:{replaceState(){}},document:{querySelector:s=>els[s]??=el(),querySelectorAll:()=>[],createElement:el},Image:class{},addEventListener(k,fn){events[k]??=fn},requestAnimationFrame(){},setInterval:f=>{events.pump=f},clearInterval(){},performance:clock,AbortSignal,WebSocket:ws?WebSocket:null,fetch:(url,params)=>post(JSON.parse(params.body))});
 vm.runInContext(source+'\nmuted=true;draw=()=>{};',c);
 const ev=(k,down=true)=>events[down?'keydown':'keyup']({code:k,key:k,preventDefault(){},target:{closest(){}}});
 return {pump:()=>events.pump(),run:s=>vm.runInContext(s,c),ev,els}
}
(async()=>{
 let t=10000,fail=false,paired=false,peerSeq=0,closed=false,leave=0;
 const clock={now:()=>t};
 const post=async b=>{
  if(b.op==='leave')leave++;
  const result=b.op==='create'?{code:'SABCDE23',seat:0,key:'00000000-0000-0000-0000-000000000000',mode:'coop',level:1,ws:false}:
   closed?{error:'closed',ack:b.n}:fail?{error:'expired',ack:b.n}:{ack:b.n,paired,n:peerSeq,data:paired?[0,[0,0,0,0,0,0,0]]:null};
  return {ok:true,json:async()=>result};
 };
 const h=client('https://example.test/',false,post,clock);
 const tick=async seconds=>{for(let i=0;i<seconds;i++){t+=1000;h.pump();await new Promise(setImmediate)}};
 fail=true;await h.run("net.lobby();$('#roomCreate').onclick()");
 await tick(40);assert(h.run("net.active()"));assert.equal(leave,0);
 fail=false;await tick(1800);assert(h.run("net.active()"));
 paired=true;peerSeq++;await tick(2);assert(!h.els['#netStart'].hidden);h.run("$('#netStart').onclick()");
 await tick(60);assert.equal(h.run('phase'),'menu');assert(h.run("net.active()"));
 peerSeq++;await tick(2);assert(h.run("net.active()"));assert.equal(leave,0);
 h.run('pause()');assert.equal(h.run('phase'),'play');
 closed=true;await tick(2);assert(!h.run('net.active()'));assert.equal(leave,0);
 assert.match(h.els['#netError'].textContent,/已退出/);
 console.log('Client simulated 40 s false expiry, 30 min waiting, 60 s peer gap, resume and explicit exit passed');
})().catch(e=>{console.error(e);process.exit(1)})
