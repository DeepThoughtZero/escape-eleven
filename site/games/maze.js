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
const gates=[47,51];
const gateSet=new Set(gates);
const ghostColors=['#ff4fd8','#ff8a2b'];
const angles=[Math.PI,0,-Math.PI/2,Math.PI/2];
const eyeOffsets=[[-3,-8],[3,-8],[-8,-3],[8,3]];
const distance=(a,b)=>Math.abs(a%cols-b%cols)+Math.abs(Math.floor(a/cols)-Math.floor(b/cols));
const cx=i=>OX+(i%cols)*CW+CW/2;
const cy=i=>OY+Math.floor(i/cols)*CH+CH/2;
const lerp=(a,b,p)=>a+(b-a)*p;

export function maze(l,rng,training){
  const g={pos:0,foes:[98,54],lives:3,items:new Set(walkable.slice(1)),power:0,gate:0,
    keys:{arrowleft:0,a:0,arrowright:1,d:1,arrowup:2,w:2,arrowdown:3,s:3},
    labels:['←','→','↑','↓'],metrics:{},
    message:'Sammle alle Datenpunkte. Große Punkte machen die Geister kurz harmlos.'+(l>=4?' S-Feld betreten zum Umschalten. Taste S = abwärts.':'')};
  const tick=(.18-(l-1)*.005)*(training?1.38:1);
  let t=0,anim=0,steps=0,queued=-1,dir=-1,facing=1,shield=9;
  let prevPos=0,prevFoes=[98,54],foeDir=[[-1,0],[0,-1]];
  function isWall(x,y){
    if(x<0||x>=cols||y<0||y>=rows)return false;
    const i=y*cols+x;
    return !walkableSet.has(i)&&g.gate!==i;
  }
  function options(pos){
    return moves.map(d=>pos+d).filter(i=>distance(pos,i)===1&&(walkableSet.has(i)||i===g.gate&&l>=4));
  }
  function collide(){
    const k=g.foes.indexOf(g.pos);
    if(k<0||shield>0)return false;
    if(g.power){
      const home=g.pos<49?98:0;
      g.foes[k]=home;prevFoes[k]=home;
      g.note=940;
      return false;
    }
    g.note=115;g.lives--;
    if(!g.lives)g.outcome='loss';
    g.pos=prevPos=0;
    g.foes=g.foes.map((_,i)=>i?54:98);
    prevFoes=[...g.foes];
    foeDir=[[-1,0],[0,-1]];
    shield=12;dir=queued=-1;facing=1;
    return true;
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
    render({c,accent},fx){
      const still=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
      const pulse=still?0:anim;
      c.save();

      // Subtle arena backdrop & power tint
      c.fillStyle='rgba(4,9,13,0.68)';
      c.fillRect(OX,OY,cols*CW,rows*CH);
      if(g.power){
        c.fillStyle=`rgba(47,75,255,${.07+.04*Math.sin(pulse*8)})`;
        c.fillRect(OX,OY,cols*CW,rows*CH);
      }

      // Outer neon frame
      c.strokeStyle=accent;c.lineWidth=2.5;c.shadowColor=accent;c.shadowBlur=10;
      c.strokeRect(OX,OY,cols*CW,rows*CH);
      c.shadowBlur=0;

      // Labyrinth walls (dark fill + glowing outer edges facing walkable corridors)
      for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
        const i=y*cols+x,X=OX+x*CW,Y=OY+y*CH;
        if(l>=4&&gateSet.has(i)){
          if(g.gate===i){
            c.fillStyle='rgba(0,245,138,0.12)';
            c.fillRect(X+2,Y+2,CW-4,CH-4);
          }else{
            c.fillStyle='rgba(20,55,70,0.48)';
            c.fillRect(X+1,Y+1,CW-2,CH-2);
            c.save();
            c.strokeStyle='#00f58a88';c.lineWidth=2;c.setLineDash([6,4]);
            c.strokeRect(X+4,Y+4,CW-8,CH-8);
            c.restore();
          }
          continue;
        }
        if(!isWall(x,y))continue;
        c.fillStyle='rgba(26,66,104,0.44)';
        c.fillRect(X,Y,CW,CH);
      }
      c.strokeStyle=accent;c.lineWidth=2.5;c.shadowColor=accent;c.shadowBlur=10;c.lineCap='round';
      for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
        const i=y*cols+x;
        if(!isWall(x,y)||(l>=4&&gateSet.has(i)))continue;
        const X=OX+x*CW,Y=OY+y*CH;
        c.beginPath();
        if(!isWall(x,y-1)&&y>0){c.moveTo(X,Y);c.lineTo(X+CW,Y);}
        if(!isWall(x,y+1)&&y<rows-1){c.moveTo(X,Y+CH);c.lineTo(X+CW,Y+CH);}
        if(!isWall(x-1,y)&&x>0){c.moveTo(X,Y);c.lineTo(X,Y+CH);}
        if(!isWall(x+1,y)&&x<cols-1){c.moveTo(X+CW,Y);c.lineTo(X+CW,Y+CH);}
        c.stroke();
      }
      c.shadowBlur=0;

      // Switch pads (Level 4+) and data pellets / power orbs
      for(let i=0;i<cols*rows;i++){
        const col=i%cols,row=Math.floor(i/cols),x=cx(i),y=cy(i);
        if(l>=4&&flat[i]==='s'){
          c.strokeStyle='#00f58a';c.fillStyle='rgba(0,245,138,0.14)';c.lineWidth=2;
          c.shadowColor='#00f58a';c.shadowBlur=8;
          c.fillRect(x-14,y-14,28,28);c.strokeRect(x-14,y-14,28,28);
          c.shadowBlur=0;
          c.font='bold 22px Rajdhani,sans-serif';c.fillStyle='#00f58a';
          c.textAlign='center';c.textBaseline='middle';c.fillText('S',x,y+1);
          continue;
        }
        if(!g.items.has(i))continue;
        const big=powerSet.has(i);
        if(big){
          const r=7+2*Math.sin(pulse*7.5);
          c.fillStyle='#fff39a';c.shadowColor='#fff39a';c.shadowBlur=18;
          c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
          c.shadowBlur=0;c.fillStyle='#ffffff';
          c.beginPath();c.arc(x,y,2.8,0,Math.PI*2);c.fill();
        }else{
          c.globalAlpha=.65+.35*Math.sin(pulse*4.5+col*1.7+row);
          c.fillStyle='#bfeedd';
          c.beginPath();c.arc(x,y,3.8,0,Math.PI*2);c.fill();
          c.globalAlpha=1;
        }
      }

      // Smoothly interpolated ghosts (pink hunter & orange flanker)
      const gp=still?1:Math.min(1,((steps%2)*tick+t)/(tick*2));
      g.foes.forEach((pos,k)=>{
        const x=lerp(cx(prevFoes[k]),cx(pos),gp);
        const y=lerp(cy(prevFoes[k]),cy(pos),gp);
        const [dx,dy]=foeDir[k];
        const scared=g.power>0;
        const blink=scared&&g.power<=10&&!still&&Math.floor(pulse*8)%2===1;
        const body=scared?(blink?'#ffffff':'#2f4bff'):ghostColors[k%ghostColors.length];
        const wv=Math.sin(pulse*11+k*2)*3;

        c.fillStyle=body;c.shadowColor=body;c.shadowBlur=16;
        c.beginPath();
        c.arc(x,y-3,15,Math.PI,0);
        c.lineTo(x+15,y+13);
        for(let s=0;s<4;s++){
          c.lineTo(x+15-(s+.5)*7.5,y+8+(s%2?wv:-wv));
          c.lineTo(x+15-(s+1)*7.5,y+13);
        }
        c.closePath();c.fill();c.shadowBlur=0;

        if(scared){
          const fc=blink?'#ff4060':'#ffd0e0';
          c.fillStyle=fc;
          c.fillRect(x-6,y-6,4,4);c.fillRect(x+2,y-6,4,4);
          c.strokeStyle=fc;c.lineWidth=2;
          c.beginPath();
          for(let s=0;s<5;s++)c.lineTo(x-8+s*4,y+5+(s%2?-2:2));
          c.stroke();
        }else{
          for(const s of [-5.5,5.5]){
            c.fillStyle='#ffffff';
            c.beginPath();c.arc(x+s,y-4,4.8,0,Math.PI*2);c.fill();
            c.fillStyle='#1530ff';
            c.beginPath();c.arc(x+s+dx*2.2,y-4+dy*2.2,2.4,0,Math.PI*2);c.fill();
          }
        }
      });

      // Smoothly interpolated Pacman-style hero
      const pp=still?1:Math.min(1,t/tick);
      const px=lerp(cx(prevPos),cx(g.pos),pp);
      const py=lerp(cy(prevPos),cy(g.pos),pp);
      if(fx?.ice){
        c.fillStyle='#7ce8ff45';
        c.beginPath();c.arc(px,py,24,0,Math.PI*2);c.fill();
        c.strokeStyle='#7ce8ffaa';c.lineWidth=1.5;
        c.beginPath();c.arc(px,py,24,0,Math.PI*2);c.stroke();
      }
      if(shield>0){
        c.strokeStyle=accent;c.lineWidth=2;c.globalAlpha=.45+.35*Math.sin(pulse*12);
        c.beginPath();c.arc(px,py,21,0,Math.PI*2);c.stroke();
        c.globalAlpha=1;
      }
      const angle=angles[facing];
      const moving=prevPos!==g.pos||dir>=0;
      const mouth=moving&&!still?.08+.36*Math.abs(Math.sin(pulse*13)):.24;
      c.fillStyle='#ffe14a';c.shadowColor='#ffe14a';c.shadowBlur=18;
      c.beginPath();c.moveTo(px,py);c.arc(px,py,16,angle+mouth,angle+Math.PI*2-mouth);c.closePath();c.fill();
      c.shadowBlur=0;
      const [ex,ey]=eyeOffsets[facing];
      c.fillStyle='#ffffff';c.beginPath();c.arc(px+ex,py+ey,3.8,0,Math.PI*2);c.fill();
      c.fillStyle='#10131c';c.beginPath();c.arc(px+ex+Math.cos(angle)*1.4,py+ey+Math.sin(angle)*1.4,2,0,Math.PI*2);c.fill();

      c.restore();
    }
  });
}
