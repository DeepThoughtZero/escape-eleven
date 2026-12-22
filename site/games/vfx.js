// Decorative drawing only. Nothing in here may touch rules, physics or a game seed.
const TAU=Math.PI*2;
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const chance=Math.random;
const LIMIT=260;
// Darkness and drift of each arena picture behind the playfield.
const shade={pong:.38,data:.62,energy:.66,quick:.3,catch:.2,balance:.34};
const images=new Map();
export function picture(name){
  let img=images.get(name);
  if(!img){
    img=new Image();img.src='./assets/show/'+name+'.webp';
    images.set(name,img);
  }
  return img;
}
const glows=new Map();
function glowSprite(color){
  let s=glows.get(color);
  if(s)return s;
  s=document.createElement('canvas');s.width=s.height=64;
  const p=s.getContext('2d');
  // Mask the colour, so every CSS colour notation works.
  const mask=p.createRadialGradient(32,32,0,32,32,32);
  mask.addColorStop(0,'#fff');mask.addColorStop(.22,'#ffffff9c');
  mask.addColorStop(.55,'#ffffff30');mask.addColorStop(1,'#fff0');
  p.fillStyle=mask;p.fillRect(0,0,64,64);
  p.globalCompositeOperation='source-in';
  p.fillStyle=color;p.fillRect(0,0,64,64);
  glows.set(color,s);
  return s;
}

export function vfx({canvas,c,clip,still,accent}){
  const arena=picture('arena-'+clip);
  let bits=[],rings=[],pops=[],bolts=[];
  let t=0,dt=0,last=null,shake=0,kick=0,flash=null,banner=null,scale=1,quality=1,slow=0,frames=0;
  const v={
    t:0,dt:0,lean:0,tension:0,still:false,
    get quality(){return quality;},
    fit(){
      const width=canvas.clientWidth||720;
      const k=clamp(width*Math.min(devicePixelRatio||1,2)/720,1,2)*(quality<.5?.7:1);
      const next=Math.max(1,Math.round(k*4)/4);
      if(next===scale&&canvas.width===720*scale)return;
      scale=next;canvas.width=720*scale;canvas.height=420*scale;
    },
    get scale(){return scale;},
    begin(now){
      v.still=still.matches;
      dt=last===null?0:clamp(now-last,0,.05);
      // Weak devices: fewer particles first, then fewer pixels.
      if(last!==null&&now>last){
        slow+=now-last;
        if(++frames===45){
          if(slow/45>.025&&quality>.3){quality=quality>.7?.6:.3;v.fit();}
          slow=frames=0;
        }
      }
      last=now;t=v.t=now;v.dt=dt;
      c.setTransform(scale,0,0,scale,0,0);
      c.globalAlpha=1;c.globalCompositeOperation='source-over';
      c.fillStyle='#050b12';c.fillRect(0,0,720,420);
      if(!v.still&&(shake>.2||kick>.002)){
        const a=chance()*TAU,z=1+kick;
        c.translate(360+Math.cos(a)*shake,210+Math.sin(a)*shake);
        c.scale(z,z);c.translate(-360,-210);
        shake*=Math.exp(-dt*9);kick*=Math.exp(-dt*7);
      }
      if(arena.complete&&arena.naturalWidth){
        const drift=v.still?0:1;
        const x=(Math.sin(t*.21)*9-v.lean*16)*drift,y=Math.cos(t*.17)*5*drift;
        c.drawImage(arena,-32+x,-18+y,784,456);
      }
      c.globalAlpha=shade[clip]??.4;c.fillStyle='#030810';c.fillRect(-20,-20,760,460);
      c.globalAlpha=1;
    },
    glow(x,y,r,color,a=1){
      if(a<=0||r<=0)return;
      const mode=c.globalCompositeOperation,alpha=c.globalAlpha;
      c.globalCompositeOperation='lighter';c.globalAlpha=alpha*Math.min(1,a);
      c.drawImage(glowSprite(color),x-r,y-r,r*2,r*2);
      c.globalCompositeOperation=mode;c.globalAlpha=alpha;
    },
    // Neon tube: soft halo, coloured body, hot core. No shadowBlur, it stalls phones.
    neon(path,color,w=3,a=1){v.neonOn(c,path,color,w,a);},
    neonOn(c,path,color,w=3,a=1){
      const mode=c.globalCompositeOperation,alpha=c.globalAlpha;
      c.lineCap=c.lineJoin='round';
      c.beginPath();path(c);
      c.globalCompositeOperation='lighter';
      c.strokeStyle=color;
      c.globalAlpha=Math.max(0,alpha*a*.16);c.lineWidth=w*4.5;c.stroke();
      c.globalAlpha=Math.max(0,alpha*a*.3);c.lineWidth=w*2.4;c.stroke();
      c.globalCompositeOperation='source-over';
      c.globalAlpha=Math.max(0,alpha*a);c.lineWidth=w;c.stroke();
      c.strokeStyle='#fff';c.globalAlpha=Math.max(0,alpha*a*.6);c.lineWidth=w*.35;c.stroke();
      c.globalCompositeOperation=mode;c.globalAlpha=alpha;
    },
    box(x,y,w,h,r,fill){
      c.beginPath();
      if(c.roundRect)c.roundRect(x,y,w,h,r);else c.rect(x,y,w,h);
      c.fillStyle=fill;c.fill();
    },
    burst(x,y,color,n=18,o={}){
      if(v.still)return;
      const {speed=220,life=.6,size=3,gravity=260,angle=0,spread=TAU,streak=true}=o;
      n=Math.ceil(n*quality);
      for(let i=0;i<n;i++){
        const a=angle+(chance()-.5)*spread,s=speed*(.25+chance()*.9);
        bits.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,age:0,life:life*(.55+chance()*.7),
          size:size*(.6+chance()*.8),gravity,streak,color:Array.isArray(color)?color[i%color.length]:color});
      }
      if(bits.length>LIMIT)bits.splice(0,bits.length-LIMIT);
    },
    ring(x,y,color,to=120,life=.5,width=8,from=8){
      if(!v.still)rings.push({x,y,color,from,to,life,width,age:0});
    },
    pop(text,x,y,color='#fff',size=34,life=.9){
      if(!v.still)pops.push({text,x:clamp(x,60,660),y:clamp(y,40,390),color,size,life,age:0});
      if(pops.length>8)pops.shift();
    },
    bolt(x1,y1,x2,y2,color,life=.18,width=3,rough=.22){
      if(v.still)return;
      let line=[[x1,y1],[x2,y2]],off=Math.hypot(x2-x1,y2-y1)*rough;
      for(let n=0;n<4;n++){
        const next=[line[0]];
        for(let i=1;i<line.length;i++){
          const [ax,ay]=line[i-1],[bx,by]=line[i];
          next.push([(ax+bx)/2+(chance()-.5)*off,(ay+by)/2+(chance()-.5)*off],line[i]);
        }
        line=next;off*=.52;
      }
      bolts.push({line,color,life,width,age:0});
      if(bolts.length>14)bolts.shift();
    },
    shake(n){shake=Math.min(16,Math.max(shake,n));},
    kick(n){kick=Math.min(.09,Math.max(kick,n));},
    flash(color,a=.4,life=.3){if(!v.still)flash={color,a:Math.min(a,.5),life,age:0};},
    banner(text,color=accent,life=1.05,y=210){if(!v.still)banner={text,color,life,y,age:0};},
    // Impact that everyone in the room feels.
    blast(x,y,color,power=1){
      v.burst(x,y,[color,'#ffffff',color],34*power,{speed:330*power,life:.8,size:4});
      v.ring(x,y,color,170*power,.55,11);v.ring(x,y,'#ffffff',95*power,.35,5);
      v.shake(8*power);v.kick(.025*power);
    },
    effects(){
      c.save();
      c.globalCompositeOperation='lighter';c.lineCap='round';
      rings=rings.filter(r=>(r.age+=dt)<r.life);
      for(const r of rings){
        const u=r.age/r.life,e=1-(1-u)**3;
        c.globalAlpha=1-u;c.strokeStyle=r.color;c.lineWidth=1+r.width*(1-u);
        c.beginPath();c.arc(r.x,r.y,r.from+(r.to-r.from)*e,0,TAU);c.stroke();
      }
      bolts=bolts.filter(b=>(b.age+=dt)<b.life);
      for(const b of bolts){
        const a=1-b.age/b.life;
        c.beginPath();
        b.line.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
        c.strokeStyle=b.color;c.globalAlpha=a*.35;c.lineWidth=b.width*4;c.stroke();
        c.strokeStyle='#fff';c.globalAlpha=a;c.lineWidth=b.width*.7;c.stroke();
      }
      bits=bits.filter(p=>(p.age+=dt)<p.life);
      for(const p of bits){
        p.vy+=p.gravity*dt;
        const drag=Math.exp(-dt*2.2);p.vx*=drag;p.vy*=drag;
        p.x+=p.vx*dt;p.y+=p.vy*dt;
        const u=1-p.age/p.life;
        c.globalAlpha=u;
        if(p.streak){
          c.strokeStyle=p.color;c.lineWidth=p.size*u;
          c.beginPath();c.moveTo(p.x,p.y);c.lineTo(p.x-p.vx*.045,p.y-p.vy*.045);c.stroke();
        }else c.drawImage(glowSprite(p.color),p.x-p.size*3,p.y-p.size*3,p.size*6,p.size*6);
      }
      c.globalCompositeOperation='source-over';
      pops=pops.filter(p=>(p.age+=dt)<p.life);
      for(const p of pops){
        const u=p.age/p.life,z=u<.16?.4+u*5:1.2-Math.min(.2,(u-.16)*.6);
        c.save();
        c.translate(p.x,p.y-46*u);c.scale(z,z);
        c.globalAlpha=u>.6?(1-u)/.4:1;
        c.font=`bold ${p.size}px Rajdhani,sans-serif`;c.textAlign='center';c.textBaseline='middle';
        c.lineWidth=6;c.lineJoin='round';c.strokeStyle='#04070dcc';c.strokeText(p.text,0,0);
        c.fillStyle=p.color;c.fillText(p.text,0,0);
        c.restore();
      }
      if(v.tension&&!v.still){
        const beat=.35+.3*Math.sin(t*5.2);
        for(const [x,y] of [[0,210],[720,210],[360,0],[360,420]])
          v.glow(x,y,x===360?230:200,'#ffb52e',beat*.55*v.tension);
      }
      if(flash){
        flash.age+=dt;
        if(flash.age>=flash.life)flash=null;
        else{
          c.globalAlpha=flash.a*(1-flash.age/flash.life);
          c.fillStyle=flash.color;c.fillRect(-20,-20,760,460);
        }
      }
      if(banner){
        banner.age+=dt;
        const u=banner.age/banner.life;
        if(u>=1)banner=null;
        else{
          const enter=1-(1-clamp(u/.18,0,1))**3,leave=clamp((u-.75)/.25,0,1)**2;
          const x=(1-enter)*-620+leave*760;
          c.globalAlpha=.8*(1-leave);
          c.save();c.translate(360,banner.y);c.transform(1,0,-.16,1,0,0);
          c.fillStyle='#04070dd0';c.fillRect(-420,-38,840*enter,76);
          c.fillStyle=banner.color;c.fillRect(-420,-41,840*enter,4);c.fillRect(420-840*enter,37,840*enter,4);
          c.globalAlpha=1;c.translate(x,0);
          c.font='bold 62px Rajdhani,sans-serif';c.textAlign='center';c.textBaseline='middle';
          c.fillStyle=banner.color;c.fillText(banner.text,3,4);
          c.fillStyle='#fff';c.fillText(banner.text,0,0);
          c.restore();
        }
      }
      c.restore();
    },
    finale(win,x,y){
      const color=win?accent:'#ff3346';
      v.blast(x,y,color,1.7);
      v.flash(win?'#ffffff':'#ff2036',.45,.45);
      if(win)for(let i=0;i<7;i++)v.burst(60+i*100,430,[accent,'#ffd84a','#ffffff'],14,
        {speed:680,angle:-Math.PI/2,spread:.7,life:1.3,gravity:420,size:4});
      else for(let i=0;i<7;i++)v.bolt(x,y,x+Math.cos(i*.9)*460,y+Math.sin(i*.9)*460,'#ff3346',.9,3,.3);
      v.banner(win?'GEWONNEN!':'ABGEFANGEN',color,1.6);
    }
  };
  return v;
}
