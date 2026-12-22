import {clamp} from './arcade.js';
import {picture} from './vfx.js';
const purple='#c884ff', mint='#00f58a';
const sideways={arrowleft:0,a:0,arrowright:1,d:1};

const broccoli=()=>picture('broccoli');
// A rolling steel ball: the glowing seams turn with the distance travelled.
function orb(c,x,y,roll,color,v){
  c.save();c.translate(x,y);
  const steel=c.createRadialGradient(-8,-10,2,0,0,24);
  steel.addColorStop(0,'#ffffff');steel.addColorStop(.25,'#8fa6b8');steel.addColorStop(.7,'#1c2936');steel.addColorStop(1,'#05090e');
  c.fillStyle=steel;c.beginPath();c.arc(0,0,23,0,7);c.fill();
  c.save();c.rotate(roll);
  v.neon(p=>{
    p.moveTo(-21,0);p.quadraticCurveTo(0,-10,21,0);
    p.moveTo(-9,-19);p.quadraticCurveTo(6,0,-9,19);
    p.moveTo(9,-19);p.quadraticCurveTo(-1,0,9,19);
  },color,2.4);
  c.restore();
  c.fillStyle='#ffffffb0';c.beginPath();c.ellipse(-8,-11,7,4,-.6,0,7);c.fill();
  c.restore();
}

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
  const g={goal,you:0,ai:0,direction:0,y:210,bot:210,metrics:{rally:0},
    height:(92-(l-1)*2.5),message:'E.L.E.V.E.N. // Mein Toaster hat meinen Schläger trainiert.'};
  let wait,elapsed,firstHit,rally=0;
  const tail=[];
  const view={you:0,ai:0,hits:0,me:0,foe:0,big:0,bigAi:0,dy:0,by:210};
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
      if(tail.length>26)tail.pop();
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
    focus:()=>[g.x<360?30:690,clamp(g.by,30,390)],
    render({c,label,accent,v},fx){
      const t=v.t,s=view;
      // The net is a live energy curtain.
      for(let y=5;y<420;y+=28){
        const a=v.still?.7:.45+.35*Math.sin(t*5+y*.05);
        v.box(357,y,6,15,3,`rgba(170,225,255,${a})`);
      }
      v.glow(360,210,150,'#5fb8ff',.12);
      // Eleven watches every ball.
      const look=Math.atan2(g.by-210,g.x-540),far=Math.min(20,Math.hypot(g.by-210,g.x-540)*.1);
      c.save();c.globalAlpha=.2+.25*s.foe;
      v.neon(p=>{p.moveTo(420,210);p.quadraticCurveTo(540,95,660,210);p.quadraticCurveTo(540,325,420,210);},purple,2);
      v.neon(p=>p.arc(540+Math.cos(look)*far,210+Math.sin(look)*far,34,0,7),purple,3);
      c.restore();
      v.glow(540+Math.cos(look)*far,210+Math.sin(look)*far,36,purple,.35+s.foe*.5);
      if(g.you!==s.you||g.ai!==s.ai){
        const mine=g.you>s.you,color=mine?accent:purple,x=mine?712:8;
        if(!g.outcome){
          v.blast(x,s.by,color,1.35);v.flash(color,.3);
          v.pop(mine?'TREFFER!':'ELEVEN PUNKTET',mine?520:200,150,mine?'#ffffff':'#e6c7ff',mine?50:36,1);
          for(let i=0;i<4;i++)v.bolt(x,s.by,x+(mine?-1:1)*(120+i*50),s.by-120+i*80,color,.35,3);
        }
        s[mine?'big':'bigAi']=1;s.you=g.you;s.ai=g.ai;s.rally=0;
      }
      if(g.metrics.rally!==s.hits){
        const left=g.x<360,color=left?accent:purple;
        s.hits=g.metrics.rally;s.rally=rally;s[left?'me':'foe']=1;
        const heat=Math.min(1,rally/10);
        v.burst(g.x,g.by,[color,'#ffffff'],14+heat*18,{speed:260+heat*180,angle:left?0:Math.PI,spread:2.2,life:.5});
        v.ring(g.x,g.by,color,60+heat*50,.35,7);v.shake(2+heat*5);
        if(rally>=4&&rally%2===0)v.pop('RALLYE ×'+rally,360,350,rally>=8?'#ff9a3c':'#9fe8ff',30+heat*14,.8);
      }
      if(g.dy*s.dy<0&&(g.by<20||g.by>400)&&g.x!==360){
        v.burst(g.x,g.by<20?4:416,'#a9ecff',9,{speed:200,life:.35});
        v.ring(g.x,g.by<20?4:416,'#a9ecff',38,.3,4);
      }
      s.dy=g.dy;s.by=g.by;
      for(const key of ['me','foe','big','bigAi'])s[key]=Math.max(0,s[key]-v.dt*(key[0]==='b'?1.6:5));
      v.lean=(g.x-360)/360;
      const digit=(n,x,zoom,color)=>{
        c.save();c.translate(x,55);c.scale(1+zoom*1.1,1+zoom*1.1);
        v.glow(0,0,60,color,.35+zoom);
        label(n,2,3,72,color);label(n,0,0,72,'#ffffff');c.restore();
      };
      digit(g.you,275,s.big,accent);digit(g.ai,445,s.bigAi,purple);
      const paddle=(x,y,h,color,hit,side)=>{
        const back=-side*hit*9,X=x+back;
        v.glow(X+7,y,h*.85,color,.42+hit*.55);
        for(let i=0;i<3;i++){
          const f=v.still?6:6+5*Math.sin(t*31+i*2);
          v.glow(X+7-side*(12+f*.5),y-h*.3+i*h*.3,9+f,color,.6);
        }
        const metal=c.createLinearGradient(X,0,X+14,0);
        metal.addColorStop(0,side>0?color:'#ffffff');metal.addColorStop(.5,color);
        metal.addColorStop(1,side>0?'#ffffff':color);
        v.box(X,y-h/2,14,h,7,metal);
        v.box(X+5,y-h/2+9,4,h-18,2,'#ffffffb0');
      };
      paddle(22,g.y,g.height,accent,s.me,1);
      paddle(684,g.bot,92,purple,s.foe,-1);
      // Longer rallies heat the ball from ice to fire.
      const hot=fx?.comet||rally>=8,color=hot?'#ff6a2b':rally>=4?'#ffd04a':'#69e4ff';
      if(!v.still){
        c.save();c.globalCompositeOperation='lighter';
        for(let i=tail.length-1;i>0;i--){
          const u=1-i/tail.length;
          c.globalAlpha=u*.55;c.strokeStyle=hot&&i<8?'#ffd36b':color;c.lineWidth=(fx?.comet?24:17)*u;c.lineCap='round';
          c.beginPath();c.moveTo(...tail[i]);c.lineTo(...tail[i-1]);c.stroke();
        }
        c.restore();
        if(hot&&tail.length>3)v.burst(g.x,g.by,['#ff6a2b','#ffc14a'],1,{speed:70,life:.45,size:3,gravity:-60,streak:false});
      }
      v.glow(g.x,g.by,fx?.comet?54:44,color,.95);
      if(tail.length<2&&!v.still)v.neon(p=>p.arc(g.x,g.by,20+9*Math.sin(t*9),0,7),'#ffffff',2,.7);
      c.fillStyle='#ffffff';c.beginPath();c.arc(g.x,g.by,9,0,7);c.fill();
    }
  });
}

export function catcher(l,rng){
  const goal=[25,26,27,29,30,31,33,34,36,37,39,40][l-1];
  const g={x:360,direction:0,chips:0,hits:0,items:[],metrics:{gold:0},
    message:'Gold zählt doppelt. Lass den Brokkoli vorbeifliegen!'};
  let t=0,next=.2,lastBad=false;
  const view={x:360,tilt:0,chips:0,hits:0,combo:0,grab:0,hurt:0};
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
    focus:()=>[g.x,370],
    render({c,label,accent,v},fx){
      const time=v.t,s=view,gone=g.chips/goal;
      // Hyperspace: the closer to the goal, the faster the stars.
      if(!v.still){
        c.save();c.globalCompositeOperation='lighter';
        for(let i=0;i<46*v.quality;i++){
          const speed=90+i%7*46+gone*260,y=(i*97.3+time*speed)%470-25,x=(i*151.7)%720;
          c.globalAlpha=.16+i%5*.09;c.fillStyle=i%6?'#9fd8ff':'#e3a4ff';
          c.fillRect(x,y,i%7>4?2:1.3,5+speed*.05);
        }
        c.restore();
      }
      const speed=v.dt?(g.x-s.x)/v.dt:0;
      s.tilt+=(clamp(speed/2600,-.2,.2)-s.tilt)*Math.min(1,v.dt*12);
      s.x=g.x;v.lean=(g.x-360)/360;
      if(g.chips!==s.chips){
        const gold=g.chips-s.chips>1,color=gold?'#ffcd42':'#4be3ff';
        s.combo++;s.grab=1;s.chips=g.chips;
        v.burst(g.x,362,[color,'#ffffff'],gold?34:16,{speed:gold?360:240,angle:-Math.PI/2,spread:2.4,life:.6});
        v.ring(g.x,366,color,gold?120:70,.4,gold?9:6);
        v.pop(gold?'+2 GOLD!':'+1',g.x,328,color,gold?44:32,.7);
        if(gold){v.kick(.02);v.shake(3);}
        if(s.combo%6===0)v.pop('SERIE ×'+s.combo,360,130,'#ffffff',46,1);
      }
      if(g.hits!==s.hits){
        s.hits=g.hits;s.combo=0;s.hurt=1;
        v.blast(g.x,362,'#7bff4e',1.15);v.flash('#ff2c3f',.36);
        v.burst(g.x,356,['#43bf58','#b8f36a','#1f7a35'],30,{speed:330,angle:-Math.PI/2,spread:2.8,life:1,size:7});
        v.pop('IGITT!',g.x,310,'#b6ff6d',50,1);
      }
      s.grab=Math.max(0,s.grab-v.dt*4);s.hurt=Math.max(0,s.hurt-v.dt*1.4);
      for(const o of g.items){
        const {x,y,bad,gold,wind,landing}=o;
        const near=clamp((y-60)/300,0,1);
        if(bad){
          // Stink trail, angry face, warning light on the ground.
          for(let j=1;j<5;j++)v.glow(x-wind*j*.05+(v.still?0:Math.sin(time*7+j+landing)*5),y-14*j,20-j*2,'#5dff57',.3-j*.05);
          v.glow(x,y,46,'#ff3324',.32+.2*near);
          v.glow(landing,398,46*near,'#ff3324',.45*near);
          c.save();c.translate(x,y);c.rotate(v.still?0:Math.sin(time*6+landing)*.2);
          const z=1+(v.still?0:Math.sin(time*9+landing)*.05);c.scale(z,z);
          if(broccoli().naturalWidth)c.drawImage(broccoli(),-31,-38,62,73);
          else{c.fillStyle='#43bf58';c.beginPath();c.arc(0,-8,22,0,7);c.fill();label('×',0,-6,29,'#142517');}
          c.restore();
        }else{
          const color=gold?'#ffcd42':'#38dafa';
          for(let j=1;j<7;j++)v.glow(x-wind*j*.045,y-13*j,(gold?24:19)-j*2.2,color,.42-j*.055);
          v.glow(x,y,gold?66:44,color,.6);
          v.glow(landing,398,30*near,color,.4*near);
          c.save();c.translate(x,y);
          c.rotate(v.still?0:Math.sin(time*3+landing)*.22);
          c.scale(v.still?1:.86+.14*Math.cos(time*4+landing),1);
          for(let k=-1;k<2;k++)for(const e of [-1,1]){
            v.box(e*21-(e<0?6:0),k*10-2,6,4,1,'#d9f6ff');
          }
          const face=c.createLinearGradient(-20,-18,20,18);
          face.addColorStop(0,'#ffffff');face.addColorStop(.35,color);face.addColorStop(1,gold?'#b86b00':'#0873a8');
          v.box(-21,-18,42,36,7,face);v.box(-14,-12,28,24,4,'#06121ccc');
          label(gold?'2':'1',0,1,25,gold?'#ffe48a':'#a8f4ff');
          c.restore();
          if(gold&&!v.still)for(let j=0;j<4;j++){
            const a=time*4+j*Math.PI/2;
            v.glow(x+34*Math.cos(a),y+13*Math.sin(a),8,'#fff0a8',1);
          }
        }
        if(wind)label(wind>0?'→':'←',x,y+38,26);
      }
      const color=fx?.chip?'#ffcd42':accent;
      c.save();c.translate(g.x,384);c.rotate(s.tilt);c.translate(0,s.grab*5);
      if(s.hurt&&!v.still)c.translate(Math.sin(time*70)*s.hurt*6,0);
      for(const e of [-34,34]){
        const f=v.still?10:11+4*Math.sin(time*40+e);
        v.glow(e,18,f+8,color,.85);v.glow(e,24,f*.7,'#ffffff',.6);
      }
      v.glow(0,-4,86,s.hurt>.1?'#ff3140':color,.38+s.grab*.5);
      const hull=c.createLinearGradient(0,-10,0,12);
      hull.addColorStop(0,'#5a7084');hull.addColorStop(.4,'#1d2b3a');hull.addColorStop(1,'#070d14');
      c.fillStyle=hull;c.beginPath();
      c.moveTo(-55,-24);c.lineTo(-45,-22);c.lineTo(-40,-7);c.lineTo(40,-7);c.lineTo(45,-22);c.lineTo(55,-24);
      c.lineTo(50,6);c.lineTo(34,14);c.lineTo(-34,14);c.lineTo(-50,6);c.closePath();c.fill();
      v.neon(p=>{p.moveTo(-54,-24);p.lineTo(-44,-5);p.lineTo(44,-5);p.lineTo(54,-24);},color,4);
      if(fx?.chip)label('★',0,5,17,'#ffe48a');
      c.restore();
    }
  });
}

export function balance(l,rng){
  const zone=(72-(l-1)*2.9), duration=20+(l-1)*.55;
  let t=0,next=5,dir=1,until=0,cool=0;
  const view={x:0,v:0,angle:0,roll:0,falls:0,step:0,wind:0,storm:1.5,drop:null};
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
    focus:()=>[360+g.x,235],
    render({c,label,accent,v},fx){
      const time=v.t,s=view,inside=Math.abs(g.x)<zone;
      if(!v.still){
        // Rain follows the wind; now and then the storm answers.
        s.wind+=((g.wind||0)-s.wind)*Math.min(1,v.dt*4);
        c.save();c.globalCompositeOperation='lighter';c.strokeStyle='#9fe9ff';c.lineWidth=1.3;c.beginPath();
        for(let i=0;i<70*v.quality;i++){
          const fall=520+i%6*70;
          const y=(i*61.7+time*fall)%470-30;
          const x=((i*131.3+time*s.wind*620)%820+820)%820-50;
          c.moveTo(x,y);c.lineTo(x-s.wind*24,y-16);
        }
        c.globalAlpha=.3;c.stroke();
        if(Math.abs(s.wind)>.15)for(let i=0;i<22;i++){
          const x=((i*227+time*s.wind*(700+i*17))%960+960)%960-120;
          c.globalAlpha=.1+.22*Math.abs(s.wind)*(i%4)/3;c.fillStyle='#d8f7ff';
          c.fillRect(x,60+i*71%320,60+i%5*26,2);
        }
        c.restore();
        s.storm-=v.dt;
        if(s.storm<0){
          s.storm=2.6+Math.random()*3.5;
          const x=60+Math.random()*600;
          v.bolt(x,-10,x+(Math.random()-.5)*200,230,'#7df5ff',.35,4,.3);v.flash('#a8f4ff',.13,.4);
        }
      }
      v.lean=g.x/270;
      if(g.falls!==s.falls){
        s.falls=g.falls;s.drop={x:360+s.x,y:235+s.x*Math.sin(s.angle),vx:s.v,vy:-60,age:0};
        v.flash('#ff2c3f',.34);v.shake(10);v.pop('ABSTURZ!',360,205,'#ff7381',54,1);
      }
      s.x=g.x;s.v=g.v;s.angle=g.angle;
      s.roll+=g.v*v.dt/23;
      const step=Math.floor(g.stable*4);
      if(step>s.step&&step<4){v.pop(step*25+' %',360,190,mint,46,1);v.ring(360,44,mint,200,.5,6);}
      s.step=step;
      // Stability is a charging power line.
      v.box(68,34,584,18,9,'#0a141ce0');
      if(g.stable>0){
        const w=Math.max(14,580*g.stable);
        const fill=c.createLinearGradient(70,0,70+w,0);
        fill.addColorStop(0,'#00805a');fill.addColorStop(.8,mint);fill.addColorStop(1,'#ffffff');
        v.box(70,36,w,14,7,fill);v.glow(70+w,43,inside?34:20,mint,.9);
      }
      for(let q=1;q<4;q++)v.box(69+145*q,36,2,14,0,'#04070d');
      if(g.wind){
        const p=v.still?0:Math.sin(time*9)*8*g.wind;
        label(g.wind>0?'WIND →':'← WIND',360+p,109,45,'#ffd957');
      }
      // Tower and pivot
      const steel=c.createLinearGradient(310,0,410,0);
      steel.addColorStop(0,'#101a24');steel.addColorStop(.5,'#6b8494');steel.addColorStop(1,'#0c141c');
      c.fillStyle=steel;c.beginPath();c.moveTo(360,266);c.lineTo(410,430);c.lineTo(310,430);c.closePath();c.fill();
      v.neon(p=>{for(let y=300;y<430;y+=32){const w=(y-266)*.3;p.moveTo(360-w,y);p.lineTo(360+w,y+20);}},inside?mint:'#ff9a3c',2,.7);
      c.save();c.translate(360,260);c.rotate(g.angle);
      const danger=clamp((Math.abs(g.x)-zone)/(270-zone),0,1);
      v.glow(0,10,zone*1.7,mint,inside?.55:.2);
      const beam=c.createLinearGradient(0,0,0,15);
      beam.addColorStop(0,'#c3d7e2');beam.addColorStop(.35,'#5a6f7d');beam.addColorStop(1,'#16212b');
      v.box(-272,0,544,15,6,beam);
      v.box(-zone,-1,zone*2,16,3,inside?mint:'#0b8f5c');
      for(let x=-zone+8;x<zone-4;x+=16)v.box(x,2,6,10,1,'#04382688');
      for(const e of [-1,1]){
        const hot=danger*(g.x*e>0?1:0);
        v.glow(e*262,6,18+hot*40,hot?'#ff3140':'#ff9a3c',.5+hot*.5);
        v.box(e*262-4,-6,8,22,3,hot>.3?'#ff5564':'#ffb45e');
      }
      if(!s.drop){
        const X=g.x,Y=-23;
        if(fx?.ice){v.glow(X,Y,62,'#8eeaff',.8);label('❄',X,Y-1,50,'#c6f7ff90');}
        v.glow(X,Y,inside?58:44,inside?mint:'#ff9a3c',.55);
        if(inside&&!v.still&&Math.random()<v.dt*16)
          v.bolt(360+X,232+X*g.angle,360+X+(Math.random()-.5)*80,262+X*g.angle,mint,.14,1.6,.5);
        orb(c,X,Y,s.roll,accent,v);
      }
      c.restore();
      if(s.drop){
        const d=s.drop;d.age+=v.dt;
        d.vy+=1500*v.dt;d.x+=d.vx*v.dt;d.y+=d.vy*v.dt;
        v.glow(d.x,d.y,50,'#ff5a3c',.8);
        v.burst(d.x,d.y,['#ff7a3c','#ffd04a'],2,{speed:60,life:.4,streak:false});
        orb(c,d.x,d.y,s.roll+d.age*14,accent,v);
        if(d.age>.6||v.still){s.drop=null;if(!g.outcome)v.ring(360,237,accent,60,.4,6);}
      }
    }
  });
}
