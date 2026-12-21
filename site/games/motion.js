import {clamp} from './arcade.js';
const purple='#c884ff', mint='#00f58a';
const sideways={arrowleft:0,a:0,arrowright:1,d:1};

function movement(g,vertical=false){
  const down=[false,false];
  return {
    labels:vertical?['▲ AUF','▼ AB']:['◀ LINKS','RECHTS ▶'],
    keys:vertical?{arrowup:0,w:0,arrowdown:1,s:1}:sideways,
    act(i,on){down[i]=on;g.direction=Number(down[1])-Number(down[0]);g.aim=null;},
    release(){down.fill(false);g.direction=0;g.aim=null;},
    pointer(x,y){g.aim=vertical?y:x;}
  };
}
export function pong(l,rng){
  const goal=l<7?5:7;
  const g={you:0,ai:0,direction:0,y:210,bot:210,metrics:{rally:0},
    height:(92-(l-1)*2.5),message:'E.L.E.V.E.N. // Mein Toaster hat meinen Schläger trainiert.'};
  let wait,elapsed,firstHit,rally=0;
  const tail=[];
  const cue=(name,param,freq)=>{(g.sfx??=[]).push({name,param,freq});};
  function serve(dir){
    firstHit=false;rally=0;
    g.x=360;g.by=210;g.dx=dir*(311+6.5*(l-1));
    g.dy=(rng()<.5?-1:1)*(70+rng()*70);
    elapsed=0;wait=.85;tail.length=0;
  }
  function bounce(left){
    const half=(left?g.height:92)/2;
    const dist=g.by-(left?g.y:g.bot);
    if(Math.abs(dist)>half+8)return;
    firstHit=true;
    g.x=left?44:676;
    g.dx=-g.dx;
    g.dy=clamp(dist*6.4+g.dy*.17,-340,340);
    g.note=left?620:320;
    cue(left?'pongHit':'pongAi',{rally,edge:clamp(Math.abs(dist)/half,0,1)},g.note);
    rally++;g.metrics.rally++;
  }
  serve(-1);
  return Object.assign(g,movement(g,true),{
    vertical:true,
    sideRail:true,
    stick(x,y){g.aim=null;g.direction=y;},
    score:()=>`Du ${g.you} : ${g.ai} KI · Ziel ${goal}`,
    step(dt){
      g.y=clamp(g.y+(g.aim!=null?clamp(g.aim-g.y,-600*dt,600*dt):g.direction*485*dt),g.height/2,420-g.height/2);
      const botSpeed=Math.min(152,115+(l-1)*3.4);
      if(wait>0){
        g.bot=clamp(g.bot+clamp(210-g.bot,-dt*botSpeed,dt*botSpeed),46,374);
        wait-=dt;
        if(wait<=0)cue('pongServe',null,440);
        return;
      }
      elapsed+=dt;
      const speed=Math.min(2.1,1+elapsed*.018);
      const target=g.dx>0?g.by+(l-1)*.0065*g.dy:210;
      g.bot=clamp(g.bot+clamp(target-g.bot,-dt*botSpeed,dt*botSpeed),46,374);
      const ramp=firstHit?1:.35+.65*clamp(Math.abs(g.x-360)/316,0,1);
      tail.unshift([g.x,g.by]);
      if(tail.length>15)tail.pop();
      g.x+=g.dx*speed*ramp*dt;g.by+=g.dy*speed*ramp*dt;
      if(g.by<8||g.by>412){g.dy=-g.dy;g.by=clamp(g.by,8,412);cue('pongWall',{rally},880);}
      if(g.x<=44&&g.x>=35&&g.dx<0)bounce(true);
      if(g.x>=676&&g.x<=685&&g.dx>0)bounce(false);
      if(g.x<-8||g.x>728){
        const point=g.x>0;
        if(point)g.you++;else g.ai++;
        g.note=point?930:135;
        cue(point?'pongScore':'pongMiss',null,g.note);
        if(g.you>=goal||g.ai>=goal)g.outcome=point?'win':'loss';
        serve(point?-1:1);
      }
    },
    render({rect,circle,label,accent},fx){
      for(let y=5;y<420;y+=28)rect(358,y,4,14,'#678491');
      label(g.you,275,55,72,accent);label(g.ai,445,55,72,purple);
      rect(22,g.y-g.height/2,14,g.height,accent);
      rect(684,g.bot-46,14,92,purple);
      if(!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
        tail.forEach(([x,y],i)=>circle(x,y,(fx?.comet?11:8)-i*.48,fx?.comet?(i<5?'#ff525885':'#ffae4240'):'#a4eeff30'));
      circle(g.x,g.by,fx?.comet?21:17,fx?.comet?'#ff505644':'#ffffff2a');circle(g.x,g.by,9,'white');
    }
  });
}

export function catcher(l,rng){
  const goal=[25,26,27,29,30,31,33,34,36,37,39,40][l-1];
  const g={x:360,direction:0,chips:0,hits:0,items:[],metrics:{gold:0},
    message:'Gold zählt doppelt. Lass den Brokkoli vorbeifliegen!'};
  let t=0,next=.2,lastBad=false;
  return Object.assign(g,movement(g),{
    score:()=>`Chips ${g.chips}/${goal} · Brokkoli ${g.hits}/3`,
    step(dt){
      t+=dt;
      g.x=clamp(g.x+(g.aim!=null?clamp(g.aim-g.x,-dt*730,dt*730):g.direction*590*dt),55,665);
      if(t>=next){
        const bad=!lastBad&&rng()<Math.min(.52,.3+t*.009);
        const wind=l>=7?(rng()<.5?-1:1)*(l-5)*10:0;
        const x=55+rng()*610;
        const speed=Math.min(365,130+t*6+rng()*80)*(1+(l-1)*.028);
        // Keep dangerous arrivals apart and leave space around collectible paths.
        const eta=398/speed;
        const landing=clamp(x+wind*eta,24,696);
        const safe=g.items.every(o=>o.bad===bad||Math.abs((378-o.y)/o.speed-eta)>.38||
          Math.abs(o.landing-landing)>155);
        if(safe){
          g.items.push({x,y:-20,speed,wind,bad,landing,gold:!bad&&rng()<.1});lastBad=bad;
        }
        next=t+(safe?Math.max(.40,.89-(l-1)*.023-t*.009):.12);
      }
      for(const o of g.items){
        o.y+=o.speed*dt;o.x=clamp(o.x+o.wind*dt,24,696);
        if(o.y>=365&&o.y<396&&Math.abs(o.x-g.x)<63){
          o.y=440;
          if(o.bad){g.hits++;g.note=135;}
          else{g.chips+=o.gold?2:1;g.note=o.gold?970:670;if(o.gold)g.metrics.gold++;}
          if(g.chips>=goal||g.hits>=3){g.outcome=g.hits>=3?'loss':'win';break;}
        }
      }
      g.items=g.items.filter(o=>o.y<435);
    },
    render({circle,rect,label,accent},fx){
      for(const {x,y,bad,gold,wind} of g.items){
        if(bad){
          rect(x-6,y,12,23,'#c3ee67');
          for(const d of [-13,0,13])circle(x+d,y-11+Math.abs(d)*.5,13,'#43bf58');
          label('×',x,y-6,29,'#142517');
        }else{
          rect(x-21,y-17,42,34,gold?'#ffcd42':'#38dafa');
          label(gold?'2':'1',x,y,30,'#091117');
        }
        if(wind)label(wind>0?'→':'←',x,y+32,26);
      }
      const tray=fx?.chip?'#ffcd42':accent;
      rect(g.x-55,376,110,16,tray);
      for(const d of [-55,45])rect(g.x+d,360,10,26,tray);
      if(fx?.chip)label('★',g.x,384,18,'#091117');
    }
  });
}

export function balance(l,rng){
  const zone=(72-(l-1)*2.9), duration=20+(l-1)*.55;
  let t=0,next=5,dir=1,until=0,cool=0;
  const g={x:(rng()-.5)*30,v:0,angle:0,direction:0,stable:0,falls:0,metrics:{},
    message:'E.L.E.V.E.N. // Ich puste nur ein kleines bisschen.'};
  return Object.assign(g,movement(g),{
    score:()=>`Stabil ${Math.floor(g.stable*100)} % · Abstürze ${g.falls}/3`,
    step(dt){
      if(cool>0){cool-=dt;return;}
      t+=dt;
      if(t>=next){
        dir=rng()>.5?1:-1;until=t+2+rng()*.8;next=until+4.46-(l-1)*.19;
        g.message=dir>0?'Wind von links! Gegensteuern.':'Wind von rechts! Gegensteuern.';
        g.note=250;
      }
      g.wind=t<until?dir:0;
      const gust=g.wind && next-t<=next-until+1.1?dir*(177+9.5*(l-1)+Math.min(t,30)*3):0;
      const target=g.aim!=null?clamp((g.aim-360)/205,-1,1):g.direction;
      g.angle+=(target*.34-g.angle)*dt*7;
      const gravity=1150+(l>=8?220*Math.sin(t*1.3):0);
      g.v+=((g.angle*gravity+gust)-g.v*1.15)*dt;
      g.x+=g.v*dt;
      g.stable=Math.max(0,g.stable+(Math.abs(g.x)<zone?1:-.35)*dt/duration);
      if(g.stable>=1){g.stable=1;g.outcome='win';}
      if(Math.abs(g.x)>270){
        g.falls++;g.stable=Math.max(0,g.stable-.12);g.note=140;
        g.x=g.v=g.angle=0;next=t+3.5;until=0;cool=.6;
        if(g.falls===3)g.outcome='loss';
      }
    },
    render({c,rect,circle,label,accent},fx){
      rect(70,36,580,14,'#314450');rect(70,36,580*g.stable,14,mint);
      if(g.wind)label(g.wind>0?'WIND →':'← WIND',360,109,45,'#ffd957');
      c.save();c.translate(360,260);c.rotate(g.angle);
      rect(-270,0,540,14,'#697d87');rect(-zone,0,zone*2,16,mint);
      if(fx?.ice){circle(g.x,-23,31,'#8eeaff3d');label('❄',g.x,-23,50,'#c6f7ff90');}
      circle(g.x,-23,23,accent);circle(g.x-7,-31,6,'white');c.restore();
      label('▲',360,304,70);
    }
  });
}
