import {lines,chiefLines} from '../content/lines.js';

const path='./assets/show/';
const motion=matchMedia('(prefers-reduced-motion: reduce)');
let clip,timer,epoch=0,scene,beat=0,next=0,bus,filter,ctx,noiseBuf;
let musicOpts={team:0,voices:3,teamTheme:false};
let videoOpts={day:false,lowData:false};

const reel=document.createElement('video');
reel.playsInline=true;
reel.loop=true;
reel.muted=true;
reel.poster=path+'sky.webp';
reel.setAttribute('aria-hidden','true');

function syncVideo(){
  reel.poster=path+(videoOpts.day||videoOpts.flight?'day':videoOpts.eye?'eye':'sky')+'.webp';
  if(videoOpts.lowData || motion.matches || navigator.connection?.saveData || document.hidden || !reel.isConnected){
    reel.pause();
    reel.hidden=true;
    return;
  }
  reel.hidden=false;
  const src=path+(videoOpts.flight?'flight':videoOpts.day?'day':videoOpts.eye?'eye':'sky')+'.mp4';
  if(reel.getAttribute('src')!==src)reel.src=src;
  reel.play().catch(()=>{if(reel.error)reel.hidden=true;});
}
motion.addEventListener('change',syncVideo);
document.addEventListener('visibilitychange',()=>{
  syncVideo();
  if(document.hidden) silence();
});

export function project(node,opts={}){
  videoOpts={day:!!opts.day,lowData:!!opts.lowData,flight:!!opts.flight,eye:!!opts.eye};
  node.classList.toggle('daylight',videoOpts.day);
  if(reel.parentNode!==node)node.prepend(reel);
  syncVideo();
}

export function silence(){
  epoch++;
  document.querySelector('.dispatch.receiving')?.classList.remove('receiving');
  clearTimeout(timer);timer=null;
  if(clip){clip.onended=clip.onerror=null;clip.pause();clip.removeAttribute('src');clip.load();clip=null;}
}

export function speaker(id){
  return chiefLines.has(id)?'ZENTRALE':'E.L.E.V.E.N.';
}

export function caption(id){
  return lines[id]?speaker(id)+' // '+lines[id]:'';
}

export function voice(enabled,...rest){
  let opts={};
  if(rest.length&&typeof rest.at(-1)==='object'&&!Array.isArray(rest.at(-1))&&!('sfx' in rest.at(-1))){
    opts=rest.pop();
  }
  const queue=(Array.isArray(rest[0])?rest[0]:rest).slice();
  silence();
  const ticket=epoch;
  function step(){
    if(epoch!==ticket)return;
    const item=queue.shift();
    if(!item){clip=null;opts.onDone?.();return;}
    if(typeof item==='object'&&item.sfx){
      opts.onCue?.(item.sfx);
      timer=setTimeout(step,item.delay||450);
      return;
    }
    opts.onLine?.(item);
    if(!enabled || document.hidden || !lines[item]){
      if(queue.length&&opts.pace){timer=setTimeout(step,opts.pace);}
      else {clip=null;opts.onDone?.();}
      return;
    }
    const sound=clip=new Audio(path+item+'.mp3');
    let settled=false;
    const done=()=>{
      if(settled||ticket!==epoch)return;
      settled=true;
      timer=setTimeout(step,180);
    };
    sound.onended=done;
    sound.onerror=done;
    sound.play().catch(done);
  }
  step();
}

function getNoise(context){
  if(noiseBuf&&noiseBuf.sampleRate===context.sampleRate)return noiseBuf;
  const len=Math.floor(context.sampleRate*.25);
  noiseBuf=context.createBuffer(1,len,context.sampleRate);
  const data=noiseBuf.getChannelData(0);
  for(let i=0;i<len;i++)data[i]=Math.random()*2-1;
  return noiseBuf;
}

function tone(context,dest,freq,when,dur,level,wave='sine',end=freq,attack=.015){
  const osc=context.createOscillator(),gain=context.createGain();
  osc.type=wave;
  osc.frequency.setValueAtTime(Math.max(20,freq),when);
  if(end!==freq)osc.frequency.exponentialRampToValueAtTime(Math.max(20,end),when+dur);
  osc.connect(gain).connect(dest);
  gain.gain.setValueAtTime(.0001,when);
  gain.gain.exponentialRampToValueAtTime(Math.max(.0002,level),when+Math.min(attack,dur*.25));
  gain.gain.exponentialRampToValueAtTime(.0001,when+dur);
  osc.start(when);osc.stop(when+dur+.02);
}

function burstNoise(context,dest,when,dur,level,hz=1800,q=2){
  const src=context.createBufferSource(),bp=context.createBiquadFilter(),gain=context.createGain();
  src.buffer=getNoise(context);
  bp.type='bandpass';bp.frequency.setValueAtTime(hz,when);bp.Q.value=q;
  src.connect(bp).connect(gain).connect(dest);
  gain.gain.setValueAtTime(Math.max(.0002,level),when);
  gain.gain.exponentialRampToValueAtTime(.0001,when+dur);
  src.start(when);src.stop(when+dur+.01);
}

export function sfx(context,enabled,name,param){
  if(!enabled||!context||document.hidden||context.state!=='running')return;
  const t=context.currentTime,out=context.destination;
  switch(name){
    case 'click':
      tone(context,out,520,t,.055,.055,'triangle',680);
      break;
    case 'band':{
      const len=Math.max(1,Math.min(6,param?.len||1));
      const wires=param?.wires??1;
      const base=Math.max(150,520-len*46);
      if(!wires){
        tone(context,out,base*.85,t,.09,.065,'triangle',base*.55);
      }else{
        tone(context,out,base*.78,t,.18,.085,'triangle',base);
        if(wires===2)tone(context,out,base*1.5,t+.025,.2,.055,'sine',base*1.48);
      }
      break;
    }
    case 'power':
      tone(context,out,220,t,.28,.075,'sawtooth',880);
      tone(context,out,440,t+.06,.24,.05,'triangle',1320);
      break;
    case 'lock':
      burstNoise(context,out,t,.04,.06,2400,3);
      tone(context,out,587.3,t+.04,.14,.08,'triangle');
      tone(context,out,880,t+.13,.24,.09,'sine');
      break;
    case 'good':
      tone(context,out,620,t,.11,.075,'triangle',840);
      break;
    case 'gold':
      tone(context,out,880,t,.11,.075,'sine');
      tone(context,out,1318.5,t+.07,.19,.075,'triangle');
      break;
    case 'bad':
      tone(context,out,165,t,.2,.09,'sawtooth',92);
      break;
    case 'uplink':
      burstNoise(context,out,t,.32,.11,950,1);
      tone(context,out,98,t,.37,.09,'sine',392);
      tone(context,out,784,t+.09,.23,.05,'triangle',1175);
      break;
    case 'win':
      tone(context,out,146.8,t,.62,.16,'sine',49);
      burstNoise(context,out,t,.55,.09,4300,1);
      [1174.7,1760,2349.4].forEach((hz,i)=>tone(context,out,hz,t+.34+i*.09,.5,.035));
      [587.3,698.5,880,1174.7].forEach((hz,i)=>tone(context,out,hz,t+i*.095,.28,.075,'triangle'));
      break;
    case 'loss':
      [0,.12,.19].forEach(dt=>burstNoise(context,out,t+dt,.1,.11,840,1));
      [330,261.6,196].forEach((hz,i)=>tone(context,out,hz,t+i*.11,.24,.07,'sawtooth',hz*.88));
      break;
    case 'radio':
      burstNoise(context,out,t,.075,.07,2100,2.2);
      tone(context,out,1280,t+.01,.045,.035,'sine');
      break;
    case 'toaster':
      burstNoise(context,out,t,.05,.07,1500,1.5);
      tone(context,out,190,t,.12,.08,'triangle',420);
      tone(context,out,2380,t+.08,.65,.085,'sine');
      tone(context,out,4760,t+.08,.4,.035,'sine');
      break;
    case 'reveal':
      tone(context,out,73.4,t,.95,.11,'sawtooth',146.8);
      [293.7,349.2,440,587.3,880].forEach((hz,i)=>tone(context,out,hz,t+.15+i*.14,.65,.055,'triangle'));
      break;
    case 'slam':
      tone(context,out,110,t,.75,.2,'sine',34);
      burstNoise(context,out,t,.24,.16,620,.8);
      burstNoise(context,out,t+.05,.25,.06,5200,1);
      [220,330,440,660].forEach((hz,i)=>tone(context,out,hz,t+.12+i*.07,.55,.05,'sawtooth',hz*1.01));
      break;
    case 'countdown':
      tone(context,out,param===0?987.8:523.3,t,param===0?.18:.09,.07,'triangle');
      break;
    case 'pongHit':{
      const lift=1+Math.min(14,param?.rally||0)*.035;
      const edge=param?.edge||0;
      burstNoise(context,out,t,.042,.22,2800,1.6);
      tone(context,out,293.7*lift,t,.11,.3,'triangle',587.3*lift,.003);
      tone(context,out,587.3*lift,t,.2,.26,'sine',659.3*lift,.004);
      if(edge>.62)tone(context,out,1174.7*lift,t+.005,.19,.18,'sawtooth',1760*lift,.004);
      else tone(context,out,1174.7*lift,t+.006,.14,.11,'triangle',1174.7*lift,.004);
      break;
    }
    case 'pongAi':{
      const lift=1+Math.min(14,param?.rally||0)*.03;
      burstNoise(context,out,t,.038,.18,1450,2);
      tone(context,out,349.2*lift,t,.16,.27,'triangle',220*lift,.004);
      tone(context,out,440*lift,t,.13,.13,'sawtooth',293.7*lift,.004);
      break;
    }
    case 'pongWall':{
      const lift=1+Math.min(10,param?.rally||0)*.02;
      burstNoise(context,out,t,.024,.14,3600,2.8);
      tone(context,out,880*lift,t,.075,.21,'triangle',622*lift,.003);
      break;
    }
    case 'pongServe':
      tone(context,out,220,t,.13,.17,'triangle',587.3,.005);
      tone(context,out,440,t+.035,.12,.12,'sine',880,.005);
      break;
    case 'pongScore':
      burstNoise(context,out,t,.05,.12,3200,1.8);
      tone(context,out,587.3,t,.15,.24,'triangle',587.3,.004);
      tone(context,out,880,t+.06,.17,.25,'triangle',880,.004);
      tone(context,out,1174.7,t+.12,.28,.26,'sine',1174.7,.005);
      break;
    case 'pongMiss':
      burstNoise(context,out,t,.065,.16,860,1.4);
      tone(context,out,260,t,.15,.22,'sawtooth',165,.005);
      tone(context,out,175,t+.1,.24,.24,'sawtooth',88,.005);
      break;
    case 'reflexHit':{
      const lift=1+Math.min(10,param?.streak||0)*.045;
      burstNoise(context,out,t,.028,.15,3400,2);
      tone(context,out,587.3*lift,t,.09,.22,'triangle',880*lift,.003);
      tone(context,out,1174.7*lift,t+.025,.14,.18,'sine',1318.5*lift,.004);
      break;
    }
    case 'reflexMiss':
      tone(context,out,420,t,.14,.16,'triangle',210,.005);
      tone(context,out,280,t+.05,.14,.11,'sine',155,.005);
      break;
    case 'reflexEmpty':
      burstNoise(context,out,t,.02,.08,1200,3);
      tone(context,out,220,t,.055,.1,'triangle',165,.003);
      break;
    case 'reflexError':
      burstNoise(context,out,t,.09,.22,1100,1.3);
      tone(context,out,220,t,.15,.24,'sawtooth',98,.003);
      tone(context,out,155,t+.05,.2,.2,'square',73,.004);
      break;
    default:
      tone(context,out,typeof param==='number'?param:460,t,.1,.065,'sine');
  }
}

// Adaptive 4-bar sequencer built around the recognizable 3-note E.L.E.V.E.N. motif (D-F-A).
export function music(context,mode,opts){
  scene=mode;
  if(opts)musicOpts={...musicOpts,...opts};
  if(!context||bus)return;
  ctx=context;
  filter=ctx.createBiquadFilter();
  filter.type='lowpass';
  filter.frequency.value=2600;
  bus=ctx.createGain();
  bus.gain.value=0;
  filter.connect(bus).connect(ctx.destination);
  setInterval(schedule,55);
}

function schedule(){
  if(!ctx||ctx.state!=='running')return;
  const now=ctx.currentTime;
  const speaking=!!(clip&&!clip.paused);
  const level=(document.hidden||!scene)?0:speaking?.065:scene==='game'?.15:scene==='net'?.18:scene==='final'?.26:.24;
  bus.gain.setTargetAtTime(level,now,.09);
  const cutoff=scene==='net'?1750:scene==='game'?3400:scene==='final'?3800:2200;
  filter.frequency.setTargetAtTime(cutoff,now,.2);
  if(!level)return;
  if(next<now)next=now+.02;
  const teamWave=['sawtooth','sine','square'][musicOpts.team||0]||'triangle';
  const motif=[293.66,349.23,440]; // D4 - F4 - A4 three-note signature
  while(next<now+.17){
    const bar=Math.floor(beat/16)%4;
    const base=[73.42,58.27,65.41,55][bar]; // D2 - Bb1 - C2 - A1
    const sub=beat%16;
    if(scene==='final'){
      const voices=musicOpts.voices||3;
      // Voice 1 (Code Red): heroic pulsing bass & kick
      if(sub%4===0)tone(ctx,filter,140,next,.19,.24,'sine',40);
      if([0,3,6,8,11,14].includes(sub))tone(ctx,filter,base,next,.34,.17,'triangle');
      // Voice 2 (Subzero): 3-note motif soaring lead
      if(voices>=2&&[0,4,7,12].includes(sub)){
        const m=motif[[0,4,7,12].indexOf(sub)%3]*2;
        tone(ctx,filter,m,next,.55,.075,'sine');
      }
      // Voice 3 (Matrix Runners): sparkling upper harmony arpeggio
      if(voices>=3&&[2,6,10,14].includes(sub)){
        const m=motif[[2,6,10,14].indexOf(sub)%3]*3;
        tone(ctx,filter,m,next,.38,.045,'triangle');
        tone(ctx,filter,m*1.5,next+.07,.42,.025,'sine');
      }
      beat=(beat+1)%64;next+=.15;continue;
    }
    if(scene==='net'){
      // Plucked harmonic notes from the 3-note motif, zero percussion
      if([0,5,10,13].includes(sub)){
        const idx=[0,5,10,13].indexOf(sub);
        const hz=idx===3?base*8:motif[idx]*(bar%2?1:1.5);
        tone(ctx,filter,hz,next,.52,.065,'triangle');
        tone(ctx,filter,hz,next+.24,.45,.02,'sine');
      }
      if(sub===0)tone(ctx,filter,base*2,next,.85,.08,'sine');
      beat=(beat+1)%64;next+=.2;continue;
    }
    // Kick + crisp hi-hat in game mode
    if(sub%4===0)tone(ctx,filter,135,next,.18,.26,'sine',39);
    if(scene==='game'&&sub%2===1)burstNoise(ctx,filter,next,.032,sub%4===3?.045:.025,6200,2.5);
    // Bassline
    if([0,3,6,8,11,14].includes(sub))tone(ctx,filter,base,next,.28,.18,'triangle');
    // 3-note motif lead + optional unlocked 3-voice Team Theme harmony
    if([2,5,7,10,13,15].includes(sub)){
      const stepIdx=[2,5,7,10,13,15].indexOf(sub);
      const hz=motif[stepIdx%3]*(stepIdx>=3?2:1);
      tone(ctx,filter,hz,next,.32,.06,scene==='game'?teamWave:'sine');
      tone(ctx,filter,hz,next+.18,.38,.02,'sine');
      if(scene==='menu'&&musicOpts.teamTheme&&stepIdx%2===0){
        tone(ctx,filter,hz*1.25,next+.03,.42,.038,'triangle');
        tone(ctx,filter,hz*1.5,next+.06,.45,.028,'sine');
      }
    }
    beat=(beat+1)%64;
    next+=scene==='game'?.128:.158;
  }
}
