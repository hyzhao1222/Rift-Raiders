// Browser-independent protocol and game integration test. Simulates signaling
// and delivery, not ICE, to exercise reordering and packet loss reproducibly.
const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const source=['art','layers','music','link','transport','online','game'].map(f=>fs.readFileSync(__dirname+'/../'+f+'.js','utf8')).join('\n');
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const until=async f=>{for(let i=0;i<200;i++){if(f())return;await wait(20)}throw Error('Timeout '+f)};
let peers=new Map(),sessions=new Map(),seq=0,frames=0;
class Signal{
 constructor(url){this.id=new URL(url).searchParams.get('id');peers.set(this.id,this);this.readyState=1;setTimeout(()=>this.onmessage({data:'{"type":"OPEN"}'}),2)}
 send(data){const m=JSON.parse(data),dest=peers.get(m.dst);if(dest)setTimeout(()=>dest.onmessage({data:JSON.stringify({...m,src:this.id})}),3)}
 close(){peers.delete(this.id)}
}
class Channel{
 constructor(label){this.label=label;this.readyState='connecting';this.bufferedAmount=0}
 send(data){
  const other=this.other;
  if(this.label==='state'&&++frames%8===0)return;
  setTimeout(()=>other.onmessage({data}),this.label==='control'?20:frames%3?16:68);
 }
}
class RTC{
 constructor(){this.iceGatheringState='complete';this.id=++seq;this.channels=[];sessions.set(this.id,this)}
 createDataChannel(label){const c=new Channel(label);this.channels.push(c);return c}
 async createOffer(){return {type:'offer',sdp:'v=0\r\nm=application '+this.id+'\r\na=candidate:test'}}
 async createAnswer(){return {...await this.createOffer(),type:'answer'}}
 async setLocalDescription(m){this.localDescription=m}
 async setRemoteDescription(m){
  this.remoteDescription=m;
  if(m.type==='answer'){
   const dest=sessions.get(+m.sdp.split(' ').at(-1).split('\r')[0]);
   for(const c of this.channels){
    const other=new Channel(c.label);dest.channels.push(other);dest.ondatachannel({channel:other});
    c.other=other;other.other=c;
    setTimeout(()=>{c.readyState=other.readyState='open';c.onopen();other.onopen()},5);
   }
  }
 }
 close(){}
}
function client(base){
 const g=new Proxy({},{get:()=>()=>{}});
 const el=()=>({dataset:{},classList:{toggle(){}},style:{},setAttribute(){},getContext(){return g},scrollIntoView(){},value:''});
 const els={},events={};
 const c=vm.createContext({console,location:new URL(base),history:{replaceState(){}},document:{querySelector:s=>els[s]??=el(),querySelectorAll:()=>[],createElement:el},Image:class{},addEventListener(k,fn){events[k]??=fn},requestAnimationFrame(){},setInterval,clearInterval,setTimeout,clearTimeout,performance,TextEncoder,TextDecoder,AbortSignal,WebSocket:Signal,RTCPeerConnection:RTC,window:{RTCPeerConnection:RTC},crypto,btoa,atob});
 vm.runInContext(source+'\nmuted=true;draw=()=>{};',c);
 const ev=(k,down=true)=>events[down?'keydown':'keyup']({code:k,key:k,preventDefault(){},target:{closest(){}}});
 return {run:s=>vm.runInContext(s,c),ev,els}
}
(async()=>{
 for(const manual of [false,true])for(const mode of ['coop','duel']){
 const base='https://example.org/Rift-Raiders/';
 const h=client(base);
 h.run("net.lobby();$('#"+mode+"Net').onclick();$('#"+(manual?'manual':'roomCreate')+"').onclick()");
 if(manual)await until(()=>h.els['#shareText'].value.includes('#rtc=RR11.'));
 const invite=manual?h.els['#shareText'].value:base+'#join='+h.els['.roomCode'].textContent;
 const g=client(invite);
 try{
 g.run("$('.invite').onsubmit({preventDefault(){}})");
 if(manual){
  await until(()=>g.els['#shareText'].value?.startsWith('OK11.'));
  h.run("$('#response')").value=g.els['#shareText'].value;
  await h.run("$('.response').onsubmit({preventDefault(){}})");
 }
 await until(()=>!h.els['#netStart'].hidden);h.run("$('#netStart').onclick()");
 await until(()=>g.run('phase==="play"'));assert.equal(g.run('mode'),mode);
 const [x,y]=g.run('[P[1].x,P[1].y]');
 h.ev('Space');g.ev('Space');g.ev('KeyW');g.ev('KeyD');g.run('net.animate()');
 assert(g.run('P[1].x')>x&&g.run('P[1].y')<y);assert(!h.run('press.arrowup'));
 await until(()=>h.run('press.l&&press.arrowup&&key.arrowright'));
 h.run('for(let i=0;i<8;i++)step()');
 await until(()=>g.run('tick===8'));g.run('for(let i=0;i<5;i++)net.animate()');
 assert(g.run('P[0].cd>0&&P[1].cd>0&&P[1].y<240'));
 g.ev('KeyD',false);g.ev('Space',false);g.ev('KeyW',false);h.ev('Space',false);
 g.ev('Escape');await until(()=>h.run('phase==="menu"'));await until(()=>g.run('phase==="menu"'));
 h.run('pause()');await until(()=>g.run('phase==="play"'));
 if(mode==='coop'){
  h.run("reset(7,'coop');P[1].y=626;P[0].y=-24;shards=3;score=345;E[0].hp=0;pick[0].gone=true");
  await until(()=>g.run('lv===7&&score===345'));assert(g.run('P[1].y===626&&P[0].y===-24&&shards===3&&!E[0].hp&&pick[0].gone'));
  h.run("reset(16,'coop')");await until(()=>g.run('lv===16'));
 }else{
  h.run('wins[0]=4;P[1].hp=5;hit(P[1],15,0)');await until(()=>g.run('wins[0]===5&&phase==="menu"'))
 }
 g.run('net.leave()');await until(()=>h.run('!net.active()'));
 console.log(mode,manual?'manual':'room code','passed');
 }finally{h.run('net.leave()');g.run('net.leave()')}
 }
})().catch(e=>{console.error(e);process.exit(1)})
