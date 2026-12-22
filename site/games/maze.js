// Independent packet routing game. Gates only add shortcuts to the connected ring network.
const map=[
  'o.........o',
  '.##.#.#.##.',
  '...s...s...',
  '.#.###.#.#.',
  '...#...#...',
  '.#.#.###.#.',
  '...s...s...',
  '.##.#.#.##.',
  'o.........o'
];
const cols=11,rows=map.length,CW=60,CH=46,OX=30,OY=4;
const flat=map.join('');
const moves=[-1,1,-cols,cols];
const walkable=[...flat].flatMap((c,i)=>c==='#'?[]:[i]);
const walkableSet=new Set(walkable);
const powers=walkable.filter(i=>flat[i]==='o');
const powerSet=new Set(powers);
const corners=[0,cols-1,(rows-1)*cols,rows*cols-1];
const gates=[47,51];
const gateSet=new Set(gates);
const ghostColors=['#ff4fd8','#ff8a2b'];
const angles=[Math.PI,0,-Math.PI/2,Math.PI/2];
const eyeOffsets=[[-3,-8],[3,-8],[-8,-3],[8,3]];
const distance=(a,b)=>Math.abs(a%cols-b%cols)+Math.abs(Math.floor(a/cols)-Math.floor(b/cols));
const cx=i=>OX+(i%cols)*CW+CW/2;
const cy=i=>OY+Math.floor(i/cols)*CH+CH/2;
const lerp=(a,b,p)=>a+(b-a)*p;

export function maze(l,rng){
  const g={pos:0,foes:[98,54],respawn:[0,0],lives:3,items:new Set(walkable.slice(1)),power:0,gate:0,
    keys:{arrowleft:0,a:0,arrowright:1,d:1,arrowup:2,w:2,arrowdown:3,s:3},
    labels:['←','→','↑','↓'],metrics:{},
    message:'Sammle alle Datenpunkte. Große Punkte machen die Geister kurz harmlos.'+(l>=4?' S-Feld betreten zum Umschalten. Taste S = abwärts.':'')};
  const tick=(.18-(l-1)*.005);
  const respawnTicks=Math.round((10-(l-1)*.2)/tick);
  const warnTicks=Math.round(1.5/tick);
  let t=0,anim=0,steps=0,queued=-1,dir=-1,facing=1,shield=9;
  let prevPos=0,prevFoes=[98,54],spawnAt=[-1,-1],foeDir=[[-1,0],[0,-1]];
  function farthestCorner(from){
    let best=corners[0],bestDist=-1;
    for(const c of corners){
      const d=distance(c,from);
      if(d>bestDist){bestDist=d;best=c;}
    }
    return best;
  }
  function options(pos){
    return moves.map(d=>pos+d).filter(i=>distance(pos,i)===1&&(walkableSet.has(i)||i===g.gate&&l>=4));
  }
  function collide(){
    if(shield>0)return false;
    for(let k=0;k<g.foes.length;k++){
      if(g.foes[k]!==g.pos)continue;
      if(g.power){
        g.foes[k]=-1;prevFoes[k]=-1;
        g.respawn[k]=respawnTicks;spawnAt[k]=-1;
        g.note=940;
        continue;
      }
      g.note=115;g.lives--;
      if(!g.lives)g.outcome='loss';
      g.pos=prevPos=0;
      g.foes=g.foes.map((_,i)=>i?54:98);
      prevFoes=[...g.foes];
      g.respawn=[0,0];spawnAt=[-1,-1];
      foeDir=[[-1,0],[0,-1]];
      shield=12;dir=queued=-1;facing=1;
      return true;
    }
    return false;
  }
  const view={items:walkable.length-1,power:0,lives:3,foes:[98,54],gate:0,x:cx(0),y:cy(0),trail:[],layer:null,key:''};
  // The city blocks never move, so they are drawn once per size and gate position.
  function walls(target,v,accent){
    const key=v.scale+accent;
    if(view.key!==key){
      view.key=key;
      const layer=view.layer=document.createElement('canvas');
      layer.width=720*v.scale;layer.height=420*v.scale;
      const c=layer.getContext('2d');c.scale(v.scale,v.scale);
      const block=(x,y)=>x>=0&&y>=0&&x<cols&&y<rows&&flat[y*cols+x]==='#'&&!(l>=4&&gateSet.has(y*cols+x));
      c.fillStyle='#02070d8c';c.fillRect(OX,OY,cols*CW,rows*CH);
      c.fillStyle='#7fd7ff0d';
      for(let x=0;x<=cols;x++)c.fillRect(OX+x*CW,OY,1,rows*CH);
      for(let y=0;y<=rows;y++)c.fillRect(OX,OY+y*CH,cols*CW,1);
      const each=fn=>{for(let y=0;y<rows;y++)for(let x=0;x<cols;x++)if(block(x,y))fn(x,y,OX+x*CW,OY+y*CH);};
      // Front faces give the blocks height, roofs carry tiny windows.
      each((x,y,X,Y)=>{c.fillStyle='#000000a0';c.fillRect(X+5,Y+8,CW,CH);});
      each((x,y,X,Y)=>{
        const front=c.createLinearGradient(0,Y+CH-12,0,Y+CH);
        front.addColorStop(0,'#16384f');front.addColorStop(1,'#040b12');
        c.fillStyle=front;c.fillRect(X,Y,CW,CH);
        const roof=c.createLinearGradient(X,Y,X+CW,Y+CH);
        roof.addColorStop(0,'#28506e');roof.addColorStop(1,'#0d2233');
        c.fillStyle=roof;c.fillRect(X,Y,CW,block(x,y+1)?CH:CH-9);
        for(let n=0;n<6;n++){
          c.fillStyle=(x*7+y*5+n)%4?'#9fe4ff24':accent;c.globalAlpha=(x*7+y*5+n)%4?1:.75;
          c.fillRect(X+10+n%3*16,Y+9+(n>2?13:0),8,4);
        }
        c.globalAlpha=1;
      });
      v.neonOn(c,p=>{
        each((x,y,X,Y)=>{
          const low=block(x,y+1)?CH:CH-9;
          if(!block(x,y-1)){p.moveTo(X,Y);p.lineTo(X+CW,Y);}
          if(!block(x,y+1)){p.moveTo(X,Y+low);p.lineTo(X+CW,Y+low);}
          if(!block(x-1,y)){p.moveTo(X,Y);p.lineTo(X,Y+low);}
          if(!block(x+1,y)){p.moveTo(X+CW,Y);p.lineTo(X+CW,Y+low);}
        });
        p.rect(OX,OY,cols*CW,rows*CH);
      },accent,2.6);
    }
    target.drawImage(view.layer,0,0,720,420);
  }
  return Object.assign(g,{
    tick,options,
    stick(x,y){
      if(!x&&!y){dir=queued=-1;return;}
      queued=Math.abs(x)>Math.abs(y)?(x<0?0:1):(y<0?2:3);
    },
    release(){dir=queued=-1;},
    score:()=>`Rest ${g.items.size} · Leben ${g.lives} · Schutz ${Math.max(shield,g.power)}`,
    act(i,down){if(down)queued=i;},
    step(dt){
      anim+=dt;
      t+=dt;if(t<tick)return;t-=tick;
      steps++;shield=Math.max(0,shield-1);g.power=Math.max(0,g.power-1);
      for(let k=0;k<g.foes.length;k++){
        if(g.respawn[k]<=0)continue;
        g.respawn[k]--;
        if(g.respawn[k]===warnTicks)spawnAt[k]=farthestCorner(g.pos);
        if(g.respawn[k]===0){
          const home=spawnAt[k]>=0&&distance(spawnAt[k],g.pos)>1?spawnAt[k]:farthestCorner(g.pos);
          g.foes[k]=home;prevFoes[k]=home;spawnAt[k]=-1;
        }
      }
      const exits=options(g.pos);
      if(queued>=0&&exits.includes(g.pos+moves[queued])){dir=queued;queued=-1;}
      prevPos=g.pos;
      if(dir>=0){
        facing=dir;
        if(exits.includes(g.pos+moves[dir])){
          g.pos+=moves[dir];
          if(l>=4&&flat[g.pos]==='s')g.gate=g.gate===47?51:47;
        }
      }
      if(g.items.delete(g.pos)){
        g.note=540;
        if(powerSet.has(g.pos)){g.power=35-Math.round((l-1)*1.1);g.note=960;}
      }
      if(!g.items.size){g.outcome='win';return;}
      if(collide())return;
      if(steps%2===0){
        prevFoes=[...g.foes];
        g.foes=g.foes.map((pos,k)=>{
          if(pos<0)return -1;
          const list=options(pos);
          const aim=g.pos+(k===1&&l>=3&&dir>=0?moves[dir]*2:0);
          list.sort((a,b)=>distance(a,aim)-distance(b,aim));
          const next=g.power?list.at(-1):(rng()<.54+(l-1)*.022?list[0]:list[Math.floor(rng()*list.length)]);
          if(next!=null&&next!==pos){
            foeDir[k]=[next%cols-pos%cols,Math.floor(next/cols)-Math.floor(pos/cols)];
          }
          return next??pos;
        });
      }
      collide();
    },
    focus:()=>[cx(g.pos),cy(g.pos)],
    render({c,accent,v},fx){
      const still=v.still,pulse=still?0:anim,s=view;
      const pp=still?1:Math.min(1,t/tick);
      const px=lerp(cx(prevPos),cx(g.pos),pp),py=lerp(cy(prevPos),cy(g.pos),pp);
      const hue=g.power?'#4f7bff':accent;
      v.lean=(px-360)/360;

      // Everything that just happened becomes an effect.
      if(g.items.size<s.items){
        const big=g.power>s.power;
        v.burst(cx(g.pos),cy(g.pos),big?['#fff39a','#ffffff','#6f9bff']:['#bfeedd','#ffffff'],big?46:7,{speed:big?420:130,life:big?.9:.35,gravity:0});
        if(big){
          v.ring(cx(g.pos),cy(g.pos),'#fff39a',460,.8,14);v.ring(cx(g.pos),cy(g.pos),'#6f9bff',300,.6,9);
          v.flash('#6f9bff',.3,.4);v.shake(6);v.kick(.03);v.pop('JAGDMODUS!',360,150,'#fff39a',56,1);
        }
        if(g.items.size&&g.items.size%15===0)v.pop('NOCH '+g.items.size,360,380,'#9fe8ff',36,1);
      }
      g.foes.forEach((pos,k)=>{
        if(pos<0&&s.foes[k]>=0){
          v.blast(px,py,ghostColors[k],1.1);v.pop('GESCHNAPPT!',px,py-26,'#ffffff',38,.9);
          for(let i=0;i<4;i++)v.bolt(px,py,px+Math.cos(i*1.6)*110,py+Math.sin(i*1.6)*110,'#8fb0ff',.3,3);
        }
        if(pos>=0&&s.foes[k]<0)v.ring(cx(pos),cy(pos),ghostColors[k],70,.5,6);
      });
      if(g.lives<s.lives){
        v.blast(s.x,s.y,'#ff3346',1.5);v.flash('#ff2036',.42,.45);v.burst(s.x,s.y,['#ffe14a','#ff9a3c'],30,{speed:300,life:1});
        if(g.lives)v.pop(g.lives===1?'LETZTES LEBEN!':'ERWISCHT!',360,190,'#ff8490',54,1.1);
        s.trail.length=0;
      }
      if(g.gate!==s.gate){
        if(s.gate)for(const i of gates)v.ring(cx(i),cy(i),'#00f58a',90,.5,7);
        s.gate=g.gate;
      }
      s.items=g.items.size;s.power=g.power;s.lives=g.lives;s.foes=[...g.foes];s.x=px;s.y=py;

      c.save();
      // Light carried by the runner
      v.glow(px,py,g.power?230:170,hue,g.power?.5+.12*Math.sin(pulse*8):.34);
      walls(c,v,accent);
      if(g.power&&!still){
        c.save();c.globalCompositeOperation='lighter';c.globalAlpha=.28+.2*Math.sin(pulse*9);
        c.drawImage(s.layer,0,0,720,420);c.restore();
        if(Math.random()<v.dt*7){
          const a=Math.random()*7;v.bolt(px,py,px+Math.cos(a)*90,py+Math.sin(a)*90,'#8fb0ff',.14,2);
        }
      }

      if(l>=4)for(const i of gates){
        const X=cx(i),Y=cy(i),open=g.gate===i;
        if(open)v.glow(X,Y,44,'#00f58a',.35);
        else for(let n=0;n<4;n++)
          v.neon(p=>{const y=Y-17+n*11;p.moveTo(X-25,y);p.lineTo(X+25,y);},'#00f58a',2.4,.5+.4*Math.sin(pulse*7+n));
      }

      // Data points ripple through the city like a signal.
      for(let i=0;i<cols*rows;i++){
        const x=cx(i),y=cy(i);
        if(l>=4&&flat[i]==='s'){
          v.glow(x,y,32,'#00f58a',.5+.2*Math.sin(pulse*5));
          v.box(x-14,y-14,28,28,6,'#04251aee');
          v.neon(p=>p.rect(x-14,y-14,28,28),'#00f58a',2);
          c.font='bold 22px Rajdhani,sans-serif';c.fillStyle='#baffe0';
          c.textAlign='center';c.textBaseline='middle';c.fillText('S',x,y+1);
          continue;
        }
        if(!g.items.has(i))continue;
        if(powerSet.has(i)){
          const r=8+2*Math.sin(pulse*7.5);
          v.glow(x,y,38+r,'#fff39a',.8);
          c.save();c.translate(x,y);c.rotate(pulse*1.8);
          v.neon(p=>{for(let n=0;n<3;n++){p.moveTo(17*Math.cos(n*2.1),17*Math.sin(n*2.1));p.arc(0,0,17,n*2.1,n*2.1+1.2);}},'#ffd84a',2.4);
          c.restore();
          c.fillStyle='#ffffff';c.beginPath();c.arc(x,y,r*.7,0,Math.PI*2);c.fill();
        }else{
          const wave=still?.6:.5+.5*Math.sin(pulse*4.2-(x+y)*.021);
          v.glow(x,y,11+wave*6,'#8dffe0',.4+wave*.45);
          c.save();c.translate(x,y);c.rotate(Math.PI/4+(still?0:pulse*.9));
          c.fillStyle='#e2fff6';const q=3+wave*1.2;c.fillRect(-q,-q,q*2,q*2);c.restore();
        }
      }

      const gp=still?1:Math.min(1,((steps%2)*tick+t)/(tick*2));
      g.foes.forEach((pos,k)=>{
        const color=ghostColors[k%ghostColors.length];
        if(pos<0){
          if(g.respawn[k]>0&&g.respawn[k]<=warnTicks&&spawnAt[k]>=0){
            const x=cx(spawnAt[k]),y=cy(spawnAt[k]);
            v.glow(x,y,44,color,.35+.35*Math.abs(Math.sin(pulse*10)));
            c.save();c.translate(x,y);c.rotate(pulse*5);
            v.neon(p=>{p.arc(0,0,16,0,2);p.moveTo(-16,0);p.arc(0,0,16,Math.PI,Math.PI+2);},color,3);c.restore();
          }
          return;
        }
        const x=lerp(cx(prevFoes[k]),cx(pos),gp);
        const y=lerp(cy(prevFoes[k]),cy(pos),gp)+(still?0:Math.sin(pulse*5+k*2)*2);
        const [dx,dy]=foeDir[k];
        const scared=g.power>0;
        const blink=scared&&g.power<=10&&!still&&Math.floor(pulse*8)%2===1;
        const body=scared?(blink?'#ffffff':'#2f4bff'):color;
        const near=scared?0:Math.max(0,1-Math.hypot(x-px,y-py)/150);
        for(let n=1;n<5;n++)v.glow(x-dx*n*9,y-dy*n*8,24-n*3,body,.34-n*.06);
        v.glow(x,y,40+near*22,body,.65+near*.3);
        const shell=c.createRadialGradient(x-5,y-12,2,x,y,24);
        shell.addColorStop(0,'#ffffff');shell.addColorStop(.32,body);shell.addColorStop(1,scared?'#0b1670':k?'#7a2c00':'#6b0a56');
        const wv=still?2:Math.sin(pulse*11+k*2)*3;
        c.fillStyle=shell;c.beginPath();
        c.arc(x,y-3,16,Math.PI,0);c.lineTo(x+16,y+14);
        for(let n=0;n<4;n++){
          c.lineTo(x+16-(n+.5)*8,y+8+(n%2?wv:-wv));
          c.lineTo(x+16-(n+1)*8,y+14);
        }
        c.closePath();c.fill();
        if(scared){
          const face=blink?'#ff4060':'#ffd0e0';
          c.fillStyle=face;c.fillRect(x-7,y-7,4,4);c.fillRect(x+3,y-7,4,4);
          c.strokeStyle=face;c.lineWidth=2;c.beginPath();
          for(let n=0;n<5;n++)c.lineTo(x-8+n*4,y+5+(n%2?-2:2));
          c.stroke();
        }else{
          // Narrowed eyes and a grin when it gets close
          for(const e of [-6,6]){
            c.fillStyle='#ffffff';c.beginPath();c.arc(x+e,y-4,5,0,Math.PI*2);c.fill();
            c.fillStyle=near>.3?'#e00020':'#1530ff';c.beginPath();c.arc(x+e+dx*2.2,y-4+dy*2.2,2.6,0,Math.PI*2);c.fill();
          }
          c.strokeStyle='#14040f';c.lineWidth=2.4;c.lineCap='round';c.beginPath();
          c.moveTo(x-11,y-11);c.lineTo(x-2,y-7);c.moveTo(x+11,y-11);c.lineTo(x+2,y-7);
          if(near>.3){c.moveTo(x-7,y+5);for(let n=1;n<6;n++)c.lineTo(x-7+n*2.8,y+5+(n%2?3:0));}
          c.stroke();
        }
      });

      // Runner with a light trail
      if(!still){
        s.trail.unshift([px,py]);if(s.trail.length>16)s.trail.pop();
        s.trail.forEach(([x,y],i)=>i%2||v.glow(x,y,25-i*1.2,g.power?'#8fb0ff':'#ffd23a',.42*(1-i/16)));
      }
      if(fx?.ice){
        v.glow(px,py,46,'#7ce8ff',.6);
        v.neon(p=>p.arc(px,py,24,0,Math.PI*2),'#7ce8ff',2,.8);
      }
      if(shield>0){
        c.save();c.translate(px,py);c.rotate(pulse*3);
        v.neon(p=>{for(let n=0;n<=6;n++)p.lineTo(24*Math.cos(n*Math.PI/3),24*Math.sin(n*Math.PI/3));},accent,2.4,.6+.3*Math.sin(pulse*12));
        c.restore();
      }
      const angle=angles[facing];
      const moving=prevPos!==g.pos||dir>=0;
      const mouth=moving&&!still?.08+.36*Math.abs(Math.sin(pulse*13)):.24;
      v.glow(px,py,42,g.power?'#8fb0ff':'#ffe14a',.85);
      const gold=c.createRadialGradient(px-5,py-7,2,px,py,18);
      gold.addColorStop(0,'#ffffff');gold.addColorStop(.35,'#ffe14a');gold.addColorStop(1,'#e07b00');
      c.fillStyle=gold;
      c.beginPath();c.moveTo(px,py);c.arc(px,py,17,angle+mouth,angle+Math.PI*2-mouth);c.closePath();c.fill();
      const [ex,ey]=eyeOffsets[facing];
      c.fillStyle='#ffffff';c.beginPath();c.arc(px+ex,py+ey,3.8,0,Math.PI*2);c.fill();
      c.fillStyle='#10131c';c.beginPath();c.arc(px+ex+Math.cos(angle)*1.4,py+ey+Math.sin(angle)*1.4,2,0,Math.PI*2);c.fill();
      c.restore();
    }
  });
}
