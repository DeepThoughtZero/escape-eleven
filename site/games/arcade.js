import {joystick} from './stick.js';
// Fixed steps keep physics independent of the display refresh rate.
export const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
export function random(seed){
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
}
export function duel(factory) {
  return ctx=>{
    const {field,controls,clock,hud,level,seed,training,signal,finish,say,beep,input}=ctx;
    const canvas=document.createElement('canvas');
    canvas.width=720;canvas.height=420;
    const c=canvas.getContext('2d');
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
    let resetStick;
    let frame,last=0,credit=0,active=false,held=new Set(),cells=[];
    const dt=1/120;
    function draw(){
      if(game.outcome){
        active=false;
        return finish(game.outcome,{...game.metrics,summary:game.score()});
      }
      const line=game.score();
      if(hud.textContent!==line)hud.textContent=line;
      if(game.message!==undefined){say(game.message);delete game.message;}
      if(game.note){beep(game.note,.15);game.note=0;}
      if(game.cells) return game.render(cells);
      pen.rect(0,0,720,420,haze);
      for(let x=0;x<720;x+=40)pen.rect(x,0,1,420,'#38516a52');
      for(let y=10;y<420;y+=40)pen.rect(0,y,720,1,'#38516a52');
      game.render(pen);
      for(const x of [0,714])for(const y of [0,414]){
        pen.rect(x,y,6,6,accent);
      }
    }
    function loop(){
      if(!active)return;
      const now=clock();
      credit+=Math.min(.15,(now-last)/1000);
      last=now;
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
      pause:stop,
      resume(){game.rearm?.();last=clock();active=true;loop();},
      destroy:stop
    };
  };
}
