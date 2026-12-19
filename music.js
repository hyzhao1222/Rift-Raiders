'use strict';
// Original 16-bar chiptune. Schedule short phrases on the audio clock so the
// beat remains steady even when canvas frames are skipped.
const soundtrack=(()=>{
 let enabled=true,started=false,bus=null,beat=0,next=0,playing=false,stage=-1,noise;
 const motifs=[
  [0,2,4,7,6,4,2,4], [5,4,2,null,1,2,4,null],
  [3,5,7,9,7,5,4,2], [1,null,2,1,0,null,-1,null],
  [4,7,9,11,10,9,7,4], [5,7,8,7,5,null,4,2],
  [3,5,6,7,8,7,5,3], [4,null,2,1,0,null,null,null]
 ];
 const progression=[0,5,3,4,0,5,3,4,5,3,0,4,5,3,4,0];
 let volume=80;
 const amplitude=()=>volume/100*1.55;
 function setVolume(value){
  volume=clamp(Math.round(value),0,100);
  enabled=volume>0;
  $('#volume').value=volume;
  $('#loudness').textContent=volume+'%';
  $('#music').title='音乐音量 '+volume+'%';
  $('#music').setAttribute('aria-pressed',String(enabled));
  try{localStorage.setItem('riftVolume',String(volume))}catch{}
  if(playing)bus.gain.setTargetAtTime(amplitude(),audio.currentTime,.025);
 }
 function init(){
  try{
   const v=localStorage.getItem('riftVolume');
   if(v!==null&&Number.isFinite(+v))volume=+v;
   else if(localStorage.getItem('riftMusic')==='0')volume=0;
  }catch{}
  setVolume(volume);
  const box=$('#mix');
  const open=visible=>{box.hidden=!visible;$('#music').setAttribute('aria-expanded',String(visible))};
  $('#music').onclick=()=>open(box.hidden);
  function adjust(value){setVolume(value);if(enabled)start();update()}
  $('#volume').oninput=e=>adjust(+e.target.value);
  $('#quieter').onclick=()=>adjust(volume-10);
  $('#louder').onclick=()=>adjust(volume+10);
  addEventListener('pointerdown',e=>{if(!e.target.closest('#musicbox'))open(false)});
  addEventListener('keydown',e=>{
   if(e.key==='Escape'&&!box.hidden){e.stopImmediatePropagation();open(false);$('#music').focus()}
  },true);
 }
 function start(){
  started=true;
  if(!enabled)return;
  try{
   audio??=new AudioContext();
   if(audio.state==='suspended')audio.resume().catch(()=>{});
   if(!noise){
    noise=audio.createBuffer(1,Math.ceil(audio.sampleRate*.12),audio.sampleRate);
    const data=noise.getChannelData(0);
    for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1)*(1-i/data.length);
   }
  }catch{started=false}
 }
 function voice(time,freq,duration,gain,type,slide=0){
  const v=audio.createGain(),src=type==='noise'?audio.createBufferSource():audio.createOscillator();
  if(type==='noise')src.buffer=noise;
  else{
   src.type=type;src.frequency.setValueAtTime(freq,time);
   if(slide)src.frequency.exponentialRampToValueAtTime(slide,time+duration*.77);
  }
  v.gain.setValueAtTime(.00001,time);
  v.gain.linearRampToValueAtTime(gain,time+Math.min(.012,duration*.15));
  v.gain.exponentialRampToValueAtTime(.00001,time+duration);
  src.connect(v);v.connect(bus);src.start(time);src.stop(time+duration+.01);
 }
 function phrase(time,t,step){
  const b=Math.floor(t/8)%16,k=t%8,root=progression[b];
  const low=P.some(p=>!p.dead&&p.y>roofBase),boss=E.some(e=>e.boss&&e.hp>0&&e.x<cam+W);
  const scale=theme===0||theme===1?[0,2,4,5,7,9,11]:[0,2,3,5,7,8,10];
  const pitch=(d,oct=0)=>440*2**(([-9,-7,-12,-10,-14][theme]+scale[(d%7+7)%7]+12*(Math.floor(d/7)+oct))/12);
  const note=motifs[(b+(b>7?4:0))%8][k];
  if(note!==null){
   const f=pitch(note,low?0:1);
   voice(time,f,step*1.9,.042,low?'sine':'triangle');
   voice(time+step*1.5,f,step*1.65,.009,'sine');
  }
  if(k%2===0)voice(time,pitch(root+(k===6?4:0),-2),step*2.7,.059,'triangle');
  voice(time,pitch(root+[0,4,2,4,7,4,2,4][k]),step*1.68,low?.021:.013,'sine');
  if(k===0||k===4||boss&&k===3)voice(time,128,.16,.067,'sine',43);
  if(k===2||k===6)voice(time,0,.105,.015,'noise');
  else if(k%2===1)voice(time,0,.045,.005,'noise');
  if(boss)voice(time,pitch(root+(k%2?4:0),-1),step*.87,.011,'square');
 }
 function update(){
  const active=started&&enabled&&audio&&noise&&!document.hidden&&phase==='play';
  if(playing&&(!active||stage!==lv)){
   const old=bus;
   old.gain.setTargetAtTime(0,audio.currentTime,.025);
   setTimeout(()=>old.disconnect(),220);playing=false;
  }
  if(!active)return;
  const now=audio.currentTime;
  if(!playing){
   if(stage!==lv){stage=lv;beat=0}
   bus=audio.createGain();bus.gain.value=amplitude();bus.connect(audio.destination);
   playing=true;next=now+.03;
  }
  if(next<now-.12)next=now+.025;
  const step=30/(mode==='duel'?132:[110,116,102,128,108][theme]);
  while(next<now+.15){phrase(next,beat++,step);next+=step}
 }
 addEventListener('visibilitychange',update);
 return {init,start,update};
})();
