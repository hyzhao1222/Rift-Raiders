const fs=require('fs'),vm=require('vm'),assert=require('assert'),{once}=require('events');
const source=['art','layers','music','online','game'].map(f=>fs.readFileSync('public/'+f+'.js','utf8')).join('\n');
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const until=async (f)=>{for(let i=0;i<180;i++){if(f())return;await wait(30)}throw new Error('Timeout: '+f)};
function client(base,ws){
 const sockets=[];
 class TestSocket extends require("ws").WebSocket{constructor(...args){super(...args);sockets.push(this)}}
 const g=new Proxy({},{get:()=>()=>{}});
 const el=()=>({dataset:{},classList:{toggle(){}},style:{},setAttribute(){},getContext(){return g},scrollIntoView(){},value:''});
 const els={},events={};
 let c=vm.createContext({console,location:new URL(base),history:{replaceState(){}},document:{querySelector:s=>els[s]??=el(),querySelectorAll:()=>[],createElement:el},Image:class{},addEventListener(k,fn){events[k]??=fn},requestAnimationFrame(){},setInterval,clearInterval,performance,AbortSignal,WebSocket:ws?TestSocket:null,fetch:async(url,params)=>{if(!ws)await wait(35);const res=await fetch(base+url,params);if(!ws)await wait(35);return res}});
 vm.runInContext(source+'\nmuted=true;draw=()=>{};',c);
 const ev=(k,down=true)=>events[down?'keydown':'keyup']({code:k,key:k,preventDefault(){},target:{closest(){}}});
 return {run:s=>vm.runInContext(s,c),ev,els,sockets}
}
(async()=>{
 const {makeServer}=await import(process.cwd()+'/server.js');
 const srv=makeServer();srv.listen(0,'127.0.0.1');await once(srv,'listening');
 const base='http://127.0.0.1:'+srv.address().port;
 for(let ws of [false,true])for(let mode of ['coop','duel']){
 const h=client(base,ws),g=client(base,ws);
 try{
 await h.run("net.lobby();$('#"+mode+"Net').onclick();$('#roomCreate').onclick()");
 const code=h.els['.roomCode']?.textContent||h.els['#body'].innerHTML.match(/roomCode">([A-Z2-9]+)/)[1];
 await g.run("net.lobby('"+code+"');$('.invite').onsubmit({preventDefault(){}})");
 await until(()=>!h.els['#netStart'].hidden);h.run("$('#netStart').onclick()");
 await until(()=>g.run('phase==="play"'));assert.equal(h.run('mode'),mode);
 await until(()=>g.els['#netStats'].textContent.includes(ws?'快速 WS':'快速 HTTP'));
 const [x,y]=g.run('[P[1].x,P[1].y]');
 h.ev('Space');g.ev('Space');g.ev('KeyW');g.ev('KeyD');
 g.run('net.animate()');
 assert(g.run('P[1].x')>x&&g.run('P[1].y')<y,'local prediction on first tick');
 assert(!h.run('press.arrowup'),'host has not received input yet');
 await until(()=>h.run('press.l && press.arrowup && key.arrowright'));
 h.run('for(let i=0;i<8;i++)step()');
 await until(()=>g.run('tick===8'));
 g.run('for(let i=0;i<12;i++)net.animate()');
 assert(h.run('P[0].cd>0&&P[1].cd>0&&P[1].y<240'));assert(g.run('P[0].cd>0&&P[1].cd>0&&P[1].y<240'));
 g.ev('KeyD',false);g.ev('Space',false);g.ev('KeyW',false);h.ev('Space',false);
 g.ev('Escape');await until(()=>h.run('phase==="menu"'));await until(()=>g.run('phase==="menu"'));
 h.run('pause()');await until(()=>g.run('phase==="play"'));
 if(mode==='coop'){
  if(ws){
   g.sockets.at(-1).terminate();
   await until(()=>g.els['#netStats'].textContent.includes('快速 HTTP'));
  }
  h.run("reset(0,'coop')");await until(()=>g.run('lv===0&&tick===0'));
  g.ev('KeyD');
  const advance=async frames=>{
   for(let i=0;i<frames;i++){
    h.run('step()');g.run('net.animate()');await wait(16);
   }
  };
  await advance(25);g.ev('KeyD',false);await advance(32);
  assert(h.run('P[1].x')>130);
  assert(Math.abs(h.run('P[1].x')-g.run('P[1].x'))<1.5,'prediction converges after release');
  console.log('Prediction converged',ws?'after WS loss':'with 70 ms HTTP delay');
  h.run("reset(7,'coop');P[1].y=626;P[0].y=-24;shards=3;score=345;E[0].hp=0;pick[0].gone=true");
  await until(()=>g.run('lv===7&&score===345'));assert(g.run('P[1].y===626&&P[0].y===-24&&shards===3&&!E[0].hp&&pick[0].gone'));
  h.run("reset(16,'coop')");await until(()=>g.run('lv===16'));
 }else{
  h.run('wins[0]=4;P[1].hp=5;hit(P[1],15,0)');await until(()=>g.run('wins[0]===5&&phase==="menu"'))
 }
 g.run('net.leave()');await until(()=>h.run('!net.active()'));
 console.log(mode,ws?'WebSocket':'HTTP','both clients passed');
 }finally{h.run('net.leave()');g.run('net.leave()')}
 }
 srv.close()
})().catch(e=>{console.error(e);process.exit(1)})
