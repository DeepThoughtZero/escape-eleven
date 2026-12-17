import {joystick} from './stick.js';
// Fixed steps keep physics independent of the display refresh rate.
export const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
export function random(seed){
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
}
export function duel(factory) {
  return ctx=>{
    const {field,controls,clock,hud,level,seed,training,signal,finish,say,beep,playSfx,input,fx}=ctx;
    const canvas=document.createElement('canvas');
    canvas.width=720;canvas.height=420;
    const c=canvas.getContext('2d');
    const still=matchMedia('(prefers-reduced-motion: reduce)');
    const art=new Image();
    art.src='./assets/show/arcade.webp';
    const sparks=[];
    let flashUntil=0, flashColor;
    const accent=getComputedStyle(document.documentElement).getPropertyValue('--accent');
    const haze=c.createRadialGradient(360,200,5,360,200,430);
    haze.addColorStop(0,'#14283a');haze.addColorStop(1,'#040a0f');
    const pen={
      c,accent,
      rect(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h);},
      circle(x,y,r,color){c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();},
      label(text,x,y,size,color='#e9f2ee'){
        c.font=`bold ${size}px Rajdhani,sans-serif`;c.fillStyle=color;
        c.textAlign='center';c.textBaseline='middle';c.fillText(text,x,y);
      }
    };
    const game=factory(level,random(seed),training);
    let resetStick,countdown=0,lastTick=0;
    let frame,last=0,credit=0,active=false,held=new Set(),cells=[];
    const dt=1/120;
    function effects(){
      if(still.matches)return;
      const t=clock();
      if(t<flashUntil){
        c.save();c.strokeStyle=flashColor;c.shadowColor=flashColor;c.shadowBlur=22;
        c.lineWidth=7;c.globalAlpha=(flashUntil-t)/270;c.strokeRect(1,1,718,418);c.restore();
      }
      while(sparks.length&&t-sparks[0].t>380)sparks.shift();
      for(const p of sparks){
        const age=(t-p.t)/380;
        pen.circle(p.x+p.vx*age,p.y+p.vy*age+36*age*age,3*(1-age),p.color);
      }
    }
    function burst(note){
      if(still.matches||game.cells)return;
      const t=clock();
      flashColor=note<180?'#ff5362':'#69f9ff';flashUntil=t+270;
      const id=ctx.mission.clip;
      const x=id==='pong'?game.x:id==='catch'?game.x:id==='data'?60+(game.pos%11)*60:360;
      const y=id==='pong'?game.by:id==='catch'?372:id==='data'?27+Math.floor(game.pos/11)*46:208;
      for(let j=0;j<12;j++){
        const angle=j*Math.PI/6;
        sparks.push({x,y,vx:Math.cos(angle)*(40+j*4),vy:Math.sin(angle)*63-19,t,color:flashColor});
      }
    }
    function draw(){
      if(game.outcome){
        active=false;
        return finish(game.outcome,{...game.metrics,summary:game.score(),against:game.ai,lives:game.lives,
          hits:game.hits,falls:game.falls,tries:game.you+game.errors});
      }
      const line=game.score();
      if(hud.textContent!==line)hud.textContent=line;
      if(game.message!==undefined){say(game.message);delete game.message;}
      if(game.note){
        burst(game.note);
        if(playSfx)playSfx(game.note<180?'bad':game.note>=940?'gold':'good',game.note);
        else beep(game.note,.15);
        game.note=0;
      }
      if(game.cells) return game.render(cells);
      pen.rect(0,0,720,420,haze);
      for(let x=0;x<720;x+=40)pen.rect(x,0,1,420,'#38516a52');
      for(let y=10;y<420;y+=40)pen.rect(0,y,720,1,'#38516a52');
      if(art.naturalWidth){
        const n=ctx.mission.art;
        c.save();c.globalAlpha=.115;
        c.drawImage(art,n%3*300+3,Math.floor(n/3)*300+65,294,171,0,0,720,420);
        c.restore();
      }
      game.render(pen,fx);
      effects();
      if(countdown>0){
        const n=Math.ceil(countdown/.38);
        pen.rect(0,0,720,420,'#040812aa');
        pen.label(String(n),360,210,120,accent);
      }
      for(const x of [0,714])for(const y of [0,414]){
        pen.rect(x,y,6,6,accent);
      }
    }
    function loop(){
      if(!active)return;
      const now=clock();
      const stepSec=Math.min(.15,(now-last)/1000);
      last=now;
      if(countdown>0){
        countdown=Math.max(0,countdown-stepSec);
        const tick=Math.ceil(countdown/.38);
        if(tick!==lastTick){lastTick=tick;playSfx?.('countdown',tick);}
        draw();
        if(active)frame=requestAnimationFrame(loop);
        return;
      }
      credit+=stepSec;
      while(credit>=dt&&!game.outcome){game.step(dt);credit-=dt;}
      draw();
      if(active)frame=requestAnimationFrame(loop);
    }
    function stop(){
      active=false;cancelAnimationFrame(frame);held.clear();
      resetStick?.();
      game.release?.();
    }
    function listen(el,name,fn){el.addEventListener(name,fn,{signal});}
    function press(i,down){
      if(down===held.has(i))return;
      if(down)held.add(i);else held.delete(i);
      input({i,down});
    }
    function bind(){
      if(game.cells){
        field.className='cells';
        cells=Array.from({length:16},(_,i)=>{
          const b=document.createElement('button');
          b.onclick=()=>input({i,down:true});
          field.append(b);return b;
        });
      }else{
        field.className='screen';
        field.dataset.game=ctx.mission.name;
        field.append(canvas);
        canvas.ariaLabel=ctx.mission.name;
        if(game.pointer){
          const point=e=>{
            const r=canvas.getBoundingClientRect();
            input({x:(e.clientX-r.left)*720/r.width,y:(e.clientY-r.top)*420/r.height});
          };
          listen(canvas,'pointerdown',point);
          listen(canvas,'pointermove',e=>{if(e.buttons||e.pointerType==='mouse')point(e);});
        }
      }
      if(game.stick){
        resetStick=joystick(controls,game.vertical,(x,y)=>input({stick:true,x,y}),signal);
      }else game.labels?.forEach((label,i)=>{
        const b=document.createElement('button');
        b.textContent=label;
        listen(b,'pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);press(i,true);});
        for(const name of ['pointerup','pointercancel','lostpointercapture'])listen(b,name,()=>press(i,false));
        listen(b,'keydown',e=>{if(e.key==='Enter'&&!e.repeat)press(i,true);});
        listen(b,'keyup',e=>{if(e.key==='Enter')press(i,false);});
        controls.append(b);
      });
      for(const type of ['keydown','keyup']) listen(document,type,e=>{
        if(!active || e.altKey || e.ctrlKey || e.metaKey)return;
        const i=game.keys?.[e.key.toLowerCase()];
        if(i===undefined)return;
        e.preventDefault();
        if(!e.repeat)press(i,type==='keydown');
      });
    }
    return {
      start(){bind();last=clock();active=true;loop();},
      input({i,down,x,y,stick}){
        if(!active)return;
        if(stick)game.stick(x,y);
        else if(x!=null)game.pointer(x,y);
        else game.act(i,down);
        draw();
      },
      pause(){countdown=0;stop();},
      resume(){
        game.rearm?.();
        countdown=still.matches||game.cells?0:1.14;
        lastTick=Math.ceil(countdown/.38);
        if(countdown)playSfx?.('countdown',lastTick);
        last=clock();active=true;loop();
      },
      destroy:stop
    };
  };
}
