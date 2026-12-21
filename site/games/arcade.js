import {joystick} from './stick.js';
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
    const art=new Image();
    art.src='./assets/show/arcade.webp';
    const sparks=[],waves=[];
    let flashUntil=0, flashColor;
    const accent=getComputedStyle(document.documentElement).getPropertyValue('--accent');
    const haze=c.createRadialGradient(360,200,5,360,200,430);
    haze.addColorStop(0,'#14283a');haze.addColorStop(1,'#040a0f');
    const pen={
      c,accent,
      reactor(color){
        c.save();
        c.translate(360,190);
        c.strokeStyle=color;
        c.shadowColor=color;c.shadowBlur=14;
        c.lineWidth=4;
        c.beginPath();c.arc(0,0,140,0,Math.PI*2);c.stroke();
        c.shadowBlur=0;
        c.rotate(still.matches?0:clock()*.0006);
        for(let i=0;i<48;i++){
          pen.rect(152,-2,i%4?7:19,4,color);
          c.rotate(Math.PI/24);
        }
        c.restore();
        for(const side of [-1,1]){
          c.save();c.translate(360,190);c.scale(side,1);
          for(let i=0;i<3;i++){
            const x=185+i*39;
            c.globalAlpha=still.matches?.8:.6+.4*Math.cos(clock()*.005+i);
            c.beginPath();c.moveTo(x+28,-45);c.lineTo(x,0);c.lineTo(x+28,45);
            c.lineWidth=10;c.strokeStyle=color;c.stroke();
          }
          c.restore();
        }
      },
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
    function backdrop(){
      if(still.matches)return;
      const t=clock()/1000;
      c.save();
      switch(ctx.mission.clip){
        case 'pong':
          // Two banks of moving floor lights converge at the net.
          for(const side of [-1,1]){
            for(let i=0;i<12;i++){
              const u=(i+t*2)%12/12;
              c.globalAlpha=.32*(1-u);
              for(const y of [5,408])pen.rect(360+side*360*(1-u),y,side*19,7,side<0?accent:'#da84ff');
            }
          }
          break;
        case 'balance':
          if(!game.wind)break;
          for(let i=0;i<32;i++){
            const x=(t*(440+i*11)+i*227)%900-90;
            const y=70+i*73%340;
            c.globalAlpha=.13+i%5*.055;
            pen.rect(game.wind>0?x:720-x,y,game.wind*(24+i%6*11),2,'#b4efff');
          }
          break;
        case 'catch':
          for(const item of game.items){
            if(item.bad)continue;
            const color=item.gold?'#ffcd42':'#38dafa';
            for(let j=1;j<=6;j++){
              c.globalAlpha=.32*(1-j/7);
              const w=20-2*j;
              pen.rect(item.x-item.wind*j*.04-w,item.y-16-j*8,w*2,5,color);
            }
            if(item.gold){
              c.globalAlpha=.85;
              for(let j=0;j<4;j++){
                const a=t*3+j*Math.PI/2;
                pen.circle(item.x+31*Math.cos(a),item.y+26*Math.sin(a),3,color);
              }
            }
          }
          break;
        case 'energy':
          if(!game.hold)break;
          for(const side of [-1,1]){
            c.beginPath();
            for(let j=0;j<=42;j++){
              const x=45+game.value*630*j/42;
              const ripple=Math.sin(j*2.7+t*23)*Math.sin(j*.63-t*14);
              c.lineTo(x,210+side*(72+ripple*game.value*30));
            }
            c.strokeStyle='#87efff';c.shadowColor='#16bbff';c.shadowBlur=10;c.lineWidth=3;c.stroke();
          }
          break;
      }
      while(waves.length&&t-waves[0].start>.55)waves.shift();
      for(const wave of waves){
        const u=(t-wave.start)/.55;
        c.globalAlpha=(1-u)*.85;c.strokeStyle=wave.color;c.lineWidth=2+6*(1-u);
        c.beginPath();c.arc(wave.x,wave.y,wave.radius+180*u*(2-u),0,Math.PI*2);c.stroke();
      }
      c.restore();
    }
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
      if(still.matches||game.cells||game.firePad&&note===1040)return;
      const t=clock();
      flashColor=note<180?'#ff5362':'#69f9ff';flashUntil=t+270;
      const id=ctx.mission.clip;
      const x=id==='pong'||id==='catch'?game.x:id==='data'?60+(game.pos%11)*60:id==='energy'?45+630*game.value:360;
      const y=id==='pong'?game.by:id==='catch'?372:id==='data'?27+Math.floor(game.pos/11)*46:game.firePad?190:208;
      if(note!==540)waves.push({x,y,start:t/1000,radius:game.firePad?140:12,color:flashColor});
      if(game.firePad)return;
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
      const hadSfx=!!game.sfx;
      if(game.sfx){
        for(const cue of Array.isArray(game.sfx)?game.sfx:[game.sfx]){
          if(playSfx)playSfx(cue.name,cue.param);
          else beep(cue.freq||460,.15);
        }
        game.sfx=null;
      }
      if(game.note){
        burst(game.note);
        if(!hadSfx){
          if(playSfx)playSfx(game.note<180?'bad':game.note>=940?'gold':'good',game.note);
          else beep(game.note,.15);
        }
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
      backdrop();
      game.render(pen,fx);
      syncRail?.();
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
      start(){bind();last=clock();active=true;loop();},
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
