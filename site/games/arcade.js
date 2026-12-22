import {joystick} from './stick.js';
import {vfx} from './vfx.js';
// Fixed steps keep physics independent of the display refresh rate.
export const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
export function random(seed){
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
}
export function duel(factory) {
  return ctx=>{
    const {field,controls,clock,hud,level,seed,signal,finish,say,beep,playSfx,input,fx}=ctx;
    const canvas=document.createElement('canvas');
    canvas.width=720;canvas.height=420;
    const c=canvas.getContext('2d');
    const still=matchMedia('(prefers-reduced-motion: reduce)');
    const accent=getComputedStyle(document.documentElement).getPropertyValue('--accent');
    const v=vfx({canvas,c,clip:ctx.mission.clip,still,accent});
    const pen={
      c,accent,v,
      rect(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h);},
      circle(x,y,r,color){c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();},
      label(text,x,y,size,color='#e9f2ee'){
        c.font=`bold ${size}px Rajdhani,sans-serif`;c.fillStyle=color;
        c.textAlign='center';c.textBaseline='middle';c.fillText(text,x,y);
      }
    };
    const game=factory(level,random(seed));
    let resetStick,resetRail,syncRail,countdown=0,lastTick=0;
    let frame,last=0,credit=0,active=false,held=new Set(),cells=[];
    const dt=1/120;
    // Only decorative motion uses the session clock. Never consume a game seed.
    let points=[0,0],pressure='';
    function mood(){
      if(!game.goal)return;
      const {you,ai,goal}=game;
      const now=you===goal-1?'you':ai===goal-1?'ai':'';
      v.tension=now?1:0;
      if((you!==points[0]||ai!==points[1])&&now&&now!==pressure&&!game.firePad&&!game.outcome)
        v.banner(now==='you'?'MATCHBALL!':'LETZTE CHANCE!',now==='you'?'#ffc933':'#ff4d5e',1.15);
      points=[you,ai];pressure=now;
    }
    // The last blow plays out behind the opening result. The result itself is already saved.
    function finale(){
      if(still.matches||game.cells)return;
      const [x,y]=game.focus?.()??[360,200];
      v.tension=0;v.finale(game.outcome==='win',x,y);
      const began=performance.now();
      let before=began/1000;
      const base=clock()/1000;
      const roll=()=>{
        const now=performance.now()/1000;
        if(!canvas.isConnected||now-began/1000>1.7)return;
        before=now;
        paint(base+before-began/1000);
        requestAnimationFrame(roll);
      };
      requestAnimationFrame(roll);
    }
    function paint(time){
      v.begin(time);
      game.render(pen,fx);
      v.effects();
      if(countdown>0){
        const left=countdown/.38,n=Math.ceil(left),u=n-left;
        c.save();
        c.fillStyle='#040812b0';c.fillRect(0,0,720,420);
        v.glow(360,210,210*(1-u*.4),accent,.6*(1-u));
        c.strokeStyle=accent;c.lineWidth=8;c.globalAlpha=1-u*.6;
        c.beginPath();c.arc(360,210,96+40*u,-Math.PI/2,-Math.PI/2+Math.PI*2*(1-u));c.stroke();
        c.globalAlpha=1;c.translate(360,210);
        const z=1+(1-Math.min(1,u*3.5))*1.3;c.scale(z,z);
        pen.label(String(n),0,0,130,'#ffffff');
        c.restore();
      }
    }
    function draw(){
      if(game.outcome){
        active=false;
        finale();
        return finish(game.outcome,{...game.metrics,summary:game.score(),against:game.ai,lives:game.lives,
          hits:game.hits,falls:game.falls,tries:game.you+game.errors});
      }
      const line=game.score();
      if(hud.textContent!==line)hud.textContent=line;
      if(game.message!==undefined){say(game.message);delete game.message;}
      const hadSfx=!!game.sfx;
      if(game.sfx){
        for(const cue of Array.isArray(game.sfx)?game.sfx:[game.sfx]){
          if(playSfx)playSfx(cue.name,cue.param);
          else beep(cue.freq||460,.15);
        }
        game.sfx=null;
      }
      if(game.note){
        if(!hadSfx){
          if(playSfx)playSfx(game.note<180?'bad':game.note>=940?'gold':'good',game.note);
          else beep(game.note,.15);
        }
        game.note=0;
      }
      if(game.cells) return game.render(cells);
      mood();
      paint(clock()/1000);
      syncRail?.();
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
      resetRail?.();
      game.release?.();
    }
    function listen(el,name,fn){el.addEventListener(name,fn,{signal});}
    function press(i,down){
      if(down===held.has(i))return;
      if(down)held.add(i);else held.delete(i);
      input({i,down});
    }
    function bindPress(b,i){
      listen(b,'pointerdown',e=>{
        if(!e.isPrimary||e.button!==0)return;
        e.preventDefault();b.setPointerCapture(e.pointerId);press(i,true);
      });
      for(const name of ['pointerup','pointercancel','lostpointercapture'])
        listen(b,name,e=>{if(e.isPrimary)press(i,false);});
    }
    function bind(){
      if(game.cells){
        field.className='cells';
        cells=Array.from({length:16},(_,i)=>{
          const b=document.createElement('button');
          listen(b,'pointerdown',e=>{
            if(e.pointerType==='mouse'&&e.button!==0)return;
            e.preventDefault();
            input({i,down:true});
          });
          // Keyboard and programmatic activation without a preceding pointerdown.
          listen(b,'click',e=>{if(!e.detail)input({i,down:true});});
          field.append(b);return b;
        });
      }else{
        field.className=game.firePad?'target-zone':game.sideRail?'screen has-rail':'screen';
        field.dataset.game=ctx.mission.name;
        if(game.firePad){
          const pad=document.createElement('button');
          pad.className='fire-pad';
          pad.ariaLabel='Feuer – bei Grün hier tippen';
          pad.setAttribute('aria-keyshortcuts','Space Enter');
          pad.append(canvas);
          field.append(pad);
          bindPress(pad,0);
          // Keyboard and assistive activation without a pointer event.
          listen(pad,'click',e=>{if(!e.detail&&!held.has(0)){press(0,true);press(0,false);}});
        }else if(game.sideRail){
          const stageRow=document.createElement('div');
          stageRow.className='rail-stage';
          const rail=document.createElement('div');
          rail.className='paddle-rail';
          rail.setAttribute('role','slider');
          rail.setAttribute('aria-label','Steuerpunkt links hoch und runter');
          rail.setAttribute('aria-orientation','vertical');
          rail.setAttribute('aria-valuemin','0');
          rail.setAttribute('aria-valuemax','100');
          rail.setAttribute('aria-valuenow','50');
          rail.innerHTML='<span class="rail-track"></span><b class="rail-knob"></b>';
          const knob=rail.querySelector('.rail-knob');
          let railOwner=null;
          const steerRail=e=>{
            if(e.pointerId!==railOwner)return;
            const r=rail.getBoundingClientRect();
            const ratio=clamp((e.clientY-r.top)/Math.max(r.height,1),0,1);
            input({x:0,y:ratio*420});
          };
          const releaseRail=e=>{
            if(railOwner===null||e?.pointerId!=null&&e.pointerId!==railOwner)return;
            const pointer=railOwner;
            railOwner=null;
            if(rail.hasPointerCapture(pointer))rail.releasePointerCapture(pointer);
            rail.classList.remove('held');
          };
          listen(rail,'pointerdown',e=>{
            if(railOwner!==null||e.button!==0)return;
            e.preventDefault();
            railOwner=e.pointerId;
            rail.setPointerCapture(railOwner);
            rail.classList.add('held');
            steerRail(e);
          });
          listen(rail,'pointermove',steerRail);
          for(const name of ['pointerup','pointercancel','lostpointercapture'])listen(rail,name,releaseRail);
          listen(rail,'contextmenu',e=>e.preventDefault());
          listen(window,'resize',releaseRail);
          listen(window,'blur',releaseRail);
          signal.addEventListener('abort',releaseRail,{once:true});
          resetRail=releaseRail;
          syncRail=()=>{
            const pct=clamp(game.y/420,0,1)*100;
            knob.style.top=pct.toFixed(2)+'%';
            rail.setAttribute('aria-valuenow',String(Math.round(100-pct)));
          };
          stageRow.append(rail,canvas);
          field.append(stageRow);
          syncRail();
        }else field.append(canvas);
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
        bindPress(b,i);
        listen(b,'keydown',e=>{if(e.key==='Enter'&&!e.repeat)press(i,true);});
        listen(b,'keyup',e=>{if(e.key==='Enter')press(i,false);});
        controls.append(b);
      });
      for(const type of ['keydown','keyup']) listen(document,type,e=>{
        if(!active || e.altKey || e.ctrlKey || e.metaKey)return;
        const i=game.firePad&&e.key==='Enter'&&[field.parentNode,field.firstChild].includes(e.target)
          ?0:game.keys?.[e.key.toLowerCase()];
        if(i===undefined)return;
        e.preventDefault();
        if(!e.repeat)press(i,type==='keydown');
      });
    }
    return {
      start(){
        bind();
        if(!game.cells){
          v.fit();
          const watch=new ResizeObserver(()=>v.fit());
          watch.observe(canvas);
          signal.addEventListener('abort',()=>watch.disconnect(),{once:true});
          if(!game.firePad)v.banner('LOS!',accent,.8);
        }
        last=clock();active=true;loop();
      },
      input({i,down,x,y,stick}){
        if(!active||countdown>0&&game.firePad)return;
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
