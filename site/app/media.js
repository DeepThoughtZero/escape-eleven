import {lines} from '../content/lines.js';

const path='./assets/show/';
const motion=matchMedia('(prefers-reduced-motion: reduce)');
let clip,epoch=0,scene,beat=0,next=0,bus,ctx;
const reel=document.createElement('video');
reel.playsInline=true;
reel.loop=true;
reel.muted=true;
reel.poster=path+'sky.webp';
reel.setAttribute('aria-hidden','true');
function syncVideo(){
  if(motion.matches || navigator.connection?.saveData || document.hidden || !reel.isConnected){
    reel.pause();
    return;
  }
  if(!reel.hasAttribute('src'))reel.src=path+'sky.mp4';
  reel.play().catch(()=>{});
}
motion.addEventListener('change',syncVideo);
document.addEventListener('visibilitychange',()=>{
  syncVideo();
  if(document.hidden) silence();
});
export function project(node) {
  node.prepend(reel);syncVideo();
}
export function silence(){
  epoch++;
  if(clip){clip.pause();clip.removeAttribute('src');clip.load();clip=null;}
}
export function voice(enabled,...ids){
  silence();
  const ticket=epoch;
  function play(){
    if(!enabled || document.hidden || epoch!==ticket)return;
    const id=ids.shift();
    if(!id){clip=null;return;}
    const sound=clip=new Audio(path+id+'.mp3');
    sound.onended=play;
    sound.play().catch(()=>{
      if(ticket!==epoch)return;
      clip=null;
    });
  }
  play();
}
export function caption(id){
  return (['chief','first','clear','legend'].includes(id)?'ZENTRALE':'E.L.E.V.E.N.')+' // '+lines[id];
}

// A four-bar sequencer. Sound cues always have the foreground.
export function music(context,mode){
  scene=mode;
  if(!context||bus)return;
  ctx=context;bus=ctx.createGain();bus.gain.value=0;bus.connect(ctx.destination);
  setInterval(schedule,55);
}
function note(hz,when,length,level,wave='sine',end=hz){
  const tone=ctx.createOscillator(), gain=ctx.createGain();
  tone.type=wave;
  tone.frequency.setValueAtTime(hz,when);
  tone.frequency.exponentialRampToValueAtTime(end,when+length);
  tone.connect(gain).connect(bus);
  gain.gain.setValueAtTime(.0001,when);
  gain.gain.exponentialRampToValueAtTime(level,when+.014);
  gain.gain.exponentialRampToValueAtTime(.0001,when+length);
  tone.start(when);tone.stop(when+length+.01);
}
function schedule(){
  if(ctx.state!=='running')return;
  const now=ctx.currentTime;
  const level=(document.hidden||!scene) ? 0 : clip && !clip.paused ? .07 : scene==='game' ? .12 : .29;
  bus.gain.setTargetAtTime(level,now,.08);
  if(!level)return;
  if(next<now)next=now+.02;
  while(next<now+.17){
    const base=[73.42,55,65.41,49][Math.floor(beat/16)%4];
    const sub=beat%16;
    if(scene==='final'&&[0,3,6,12].includes(sub)){
      const root=base*[4,6,8,12][[0,3,6,12].indexOf(sub)];
      note(root,next,.79,.11,'triangle');
      note(root*1.5,next+.045,.85,.06);
      note(root*2,next+.09,.92,.035);
    }
    if(scene==='net'){
      if([0,5,10].includes(sub))note(base*[4,6,8][sub/5],next,.55,.055,'triangle');
      beat=(beat+1)%64;next+=.21;continue;
    }
    if(sub%4===0)note(135,next,.19,.28,'sine',39);
    if([0,3,6,8,11,14].includes(sub))note(base,next,.29,.19,'triangle');
    if([2,5,7,10,13,15].includes(sub)){
      const freq=base*[4,6,8,12,8,6][[2,5,7,10,13,15].indexOf(sub)];
      note(freq,next,.34,.075);
      note(freq,next+.19,.42,.023);
    }
    beat=(beat+1)%64;
    next+=scene==='game'?.133:.16;
  }
}
