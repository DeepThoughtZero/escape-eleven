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
const cols=11;
const moves=[-1,1,-cols,cols];
const walkable=[...map.join('')].flatMap((c,i)=>c==='#'?[]:[i]);
const powers=walkable.filter(i=>map.join('')[i]==='o');
const gates=[47,51];
const distance=(a,b)=>Math.abs(a%cols-b%cols)+Math.abs(Math.floor(a/cols)-Math.floor(b/cols));
export function maze(l,rng,training){
  const g={pos:0,foes:[98,54],lives:3,items:new Set(walkable.slice(1)),power:0,gate:0,
    keys:{arrowleft:0,a:0,arrowright:1,d:1,arrowup:2,w:2,arrowdown:3,s:3},
    labels:['←','→','↑','↓'],metrics:{},
    message:'Sammle alle Pakete. Rauten schützen dich.'+(l>=6?' S schaltet Abkürzungen.':'')};
  const tick=(.18+(4-l)*.007)*(training?1.38:1);
  let t=0,steps=0,queued=-1,dir=-1,shield=9;
  if(l<4)g.foes.pop();
  if(l===1)g.items=new Set(walkable.filter(i=>i>0&&(i<11||i%11===10)));
  if(l===2)g.items=new Set(walkable.filter(i=>i>0&&(i<11||i%11===10||i>=88)));
  function options(pos){
    return moves.map(d=>pos+d).filter(i=>distance(pos,i)===1&&(walkable.includes(i)||i===g.gate&&l>=6));
  }
  function collide(){
    const k=g.foes.indexOf(g.pos);
    if(k<0||shield>0)return false;
    if(g.power){g.foes[k]=g.pos<49?98:0;g.note=940;return false;}
    g.note=115;g.lives--;
    if(!g.lives)g.outcome='loss';
    g.pos=0;g.foes=g.foes.map((_,i)=>i?54:98);shield=12;
    dir=queued=-1;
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
      t+=dt;if(t<tick)return;t-=tick;
      if(queued<0&&dir<0)return;
      steps++;shield=Math.max(0,shield-1);g.power=Math.max(0,g.power-1);
      const exits=options(g.pos);
      if(exits.includes(g.pos+moves[queued])){dir=queued;queued=-1;}
      if(exits.includes(g.pos+moves[dir])){
        g.pos+=moves[dir];
        if(l>=6&&map.join('')[g.pos]==='s')g.gate=g.gate===47?51:47;
      }
      if(g.items.delete(g.pos)){
        g.note=540;
        if(powers.includes(g.pos)){g.power=35+(4-l)*2;g.note=960;}
      }
      if(!g.items.size){g.outcome='win';return;}
      if(collide())return;
      if(steps%(l<=2?3:2)===0)g.foes=g.foes.map((pos,k)=>{
        const list=options(pos);
        const aim=g.pos+(k===1&&l>=5?(moves[dir]||0)*2:0);
        list.sort((a,b)=>distance(a,aim)-distance(b,aim));
        if(g.power)return list.at(-1);
        return rng()<.42+l*.04?list[0]:list[Math.floor(rng()*list.length)];
      });
      collide();
    },
    render({rect,label,circle,accent},fx){
      for(let i=0;i<99;i++){
        const x=60+i%11*60,y=27+Math.floor(i/11)*46;
        if(!walkable.includes(i)&&g.gate!==i)rect(x-29,y-22,58,44,'#293f52');
        if(l>=6&&map.join('')[i]==='s')label('S',x,y,34,'#00f58a');
        else if(g.items.has(i)){
          if(powers.includes(i))label('◆',x,y,36,'#ffec69');
          else rect(x-5,y-5,10,10,'#b6e4f2');
        }
        if(g.foes.includes(i))label('✖',x,y,44,g.power?'#6c87a9':'#da7aff');
        if(g.pos===i){
          if(fx?.ice)circle(x,y,26,'#7ce8ff45');
          circle(x,y,20,accent);label('⬡',x,y,32,'#06151b');
        }
      }
    }
  });
}
