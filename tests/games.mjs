import assert from 'node:assert/strict';
import {random} from '../site/games/arcade.js';
import {pong,catcher,balance} from '../site/games/motion.js';
import {quick,reflex,energy} from '../site/games/signals.js';
import {maze} from '../site/games/maze.js';
import {games,levels,boards} from '../site/app/register.js';
import {topology,component} from '../site/games/grid.js';

assert.equal(games.length*levels.length,96);
assert.equal(boards.length,37);
for(const b of boards){
  const {nodes,edges}=topology(b.rows);
  assert.equal(edges.length,b.solution.length);
  assert.equal(component(edges,b.solution,0).size,nodes.length);
  for(const [index,n] of nodes.entries()){
    assert.equal(edges.reduce((sum,e,k)=>sum+([e.i,e.j].includes(index)?b.solution[k]:0),0),n.n);
  }
}
function route(g,avoid){
  const queue=[[g.pos,-1]],seen=new Set([g.pos]);
  while(queue.length){
    const [p,d]=queue.shift();
    if(g.items.has(p))return d;
    for(const n of g.options(p)){
      if(seen.has(n)||(avoid&&!g.power&&p===g.pos&&g.foes.some(f=>f===n||Math.abs(f%11-n%11)+Math.abs(Math.floor(f/11)-Math.floor(n/11))<=1)&&g.options(p).length>1))continue;
      seen.add(n);
      queue.push([n,d<0?[-1,1,-11,11].indexOf(n-p):d]);
    }
  }
  const exits=g.options(g.pos);
  return [-1,1,-11,11].indexOf(exits[0]-g.pos);
}
function play(type,l,win,avoid=true){
  const g=type(l,random(l*101+11));
  let old=-1;
  for(let i=0;!g.outcome&&i<120*220;i++){
    if(type===reflex && win && i%30===0)g.act(g.target,true);
    if(type===quick && (win?g.go:true))g.act(0,true);
    if(type===energy){g.act(0,true);if(win&&g.value>=g.zone-.002)g.act(0,false);}
    if(type===balance)g.pointer(win?360-2*g.x-1.6*g.v:0,0);
    if(type===pong)g.pointer(0,win?g.by+(Math.floor(i/240)%2?1:-1)*g.height*.48:(g.by>210?0:420));
    if(type===catcher){
      const o=g.items.filter(o=>o.y<396).sort((a,b)=>(375-a.y)/a.speed-(375-b.y)/b.speed)[0];
      if(o)g.pointer(win===o.bad?(o.landing>360?60:660):o.landing,0);
    }
    if(type===maze&&g.pos!==old){
      old=g.pos;
      g.act(win?route(g,avoid):1,true);
    }
    g.step(1/120);
  }
  return g;
}
let failures=0;
for(const type of [reflex,quick,energy,balance,pong,catcher,maze]){
  for(const level of levels)for(const win of [true,false]){
    let g=play(type,level,win);
    if(type===maze&&win&&g.outcome!=='win')g=play(type,level,win,false);
    if(g.outcome!==(win?'win':'loss')){
      failures++;
      console.log(type.name,level,win?'win':'loss',g.outcome,g.score());
    }
  }
}
assert.equal(failures,0);
console.log('84 arcade wins and losses, 37 boards connected');

// Feed keyboard-equivalent input from the illuminated pads, using a virtual frame clock.
const {echo,lengths}=await import('../site/games/echo.js');
let callback;
globalThis.document={
  createElement:()=>({style:{setProperty(){}},classList:{toggle(){}}}),
  addEventListener(){}
};
globalThis.requestAnimationFrame=fn=>{callback=fn;return 1;};
globalThis.cancelAnimationFrame=()=>{callback=null;};
for(const level of levels)for(const win of [true,false]){
  const visible=[],pads=[];
  let now=0,outcome,ready=false,round=0;
  const game=echo({
    level,seed:level*101+11,clock:()=>now,field:{append(b){pads.push(b);}},
    hud:{},say(line){if(line.startsWith('Jetzt'))ready=true;},beep(){},finish(result){outcome=result;}
  });
  game.start();
  for(const [j,pad] of pads.entries())pad.classList.toggle=(name,on)=>{
    if(on&&!ready)visible.push(j);
  };
  game.pause();assert.equal(callback,null);
  game.resume();
  for(let i=0;i<5000&&!outcome;i++){
    now+=40;callback();
    if(!ready)continue;
    assert.equal(visible.length,lengths[level-1][round]);
    if(level>=9 && round===lengths[level-1].length-1)visible.reverse();
    if(win){for(const key of visible)game.input(key);round++;}
    else game.input((visible[0]+1)%6);
    ready=false;visible.length=0;
  }
  assert.equal(outcome,win?'win':'loss');
  game.destroy();
}
console.log('12 echo wins and losses');

const {axes}=await import('../site/games/stick.js');
assert.deepEqual(axes(1,1,25),{x:0,y:0});
assert.deepEqual(axes(300,100,20,true),{x:0,y:1});
assert.ok(Math.abs(Math.hypot(...Object.values(axes(500,-500,20)))-1)<1e-6);
const paddle=pong(4,random(9));
assert.equal(paddle.sideRail,true,'pong exposes left side rail');
paddle.stick(0,.5);paddle.step(.1);
assert.ok(paddle.y>230&&paddle.y<240);
paddle.stick(0,0);
const center=paddle.y;
paddle.step(.1);assert.equal(paddle.y,center);
const runner=maze(4,random(9));
const initialFoes=[...runner.foes];
runner.stick(1,0);runner.step(.19);
assert.equal(runner.pos,1);
runner.stick(0,0);runner.step(.19);
assert.equal(runner.pos,1);
assert.notDeepEqual(runner.foes,initialFoes,'ghosts move even while player stands still');

// Eaten ghosts stay banished for several seconds before respawning.
const eater=maze(4,random(13));
for(let i=0;i<15;i++)eater.step(eater.tick); // clear initial shield
eater.power=30;
eater.foes[0]=eater.pos;
eater.step(eater.tick);
assert.equal(eater.foes[0],-1,'eaten ghost leaves the maze');
assert.ok(eater.respawn[0]>25,'eaten ghost has long respawn timer');
for(let s=0;s<5;s+=eater.tick)eater.step(eater.tick);
assert.equal(eater.foes[0],-1,'eaten ghost stays away for at least 5 seconds');
for(let s=0;s<8;s+=eater.tick)eater.step(eater.tick);
assert.ok(eater.foes[0]>=0,'eaten ghost eventually respawns');

// Quickdraw feedback: late press ms, early false start ms, decoy, and win margin.
const qSlow=quick(1,random(42));
while(!qSlow.ai)qSlow.step(1/120);
assert.match(qSlow.message,/Zu langsam! Eleven zog nach \d+ ms\./);
qSlow.step(.05);
qSlow.act(0,true);
assert.match(qSlow.message,/^\d+ ms zu langsam! \(Du \d+ ms · Eleven \d+ ms\)$/);
const lateLabels=[];
// A canvas that swallows every drawing call, so scenes can run without a browser.
const sink=()=>new Proxy(function(){},{get:(_,k)=>k===Symbol.toPrimitive?()=>1:sink(),set:()=>true,apply:()=>sink()});
const effects=()=>new Proxy({t:0,dt:1/60,still:false,quality:1,scale:1,lean:0,neonOn(c,path){path(c);},neon(path){path(sink());}},
  {get:(o,k)=>k in o?o[k]:()=>{}});
globalThis.document.createElement=()=>({getContext:()=>sink(),style:{}});
globalThis.Image=class{naturalWidth=1;complete=true;};
qSlow.render({c:sink(),v:effects(),label(text){lateLabels.push(text);}});
assert.ok(lateLabels.some(t=>/^\+\d+ ms$/.test(t)),'canvas shows late ms');
assert.equal(qSlow.ai,1,'late press does not award extra point');

const qEarly=quick(1,random(42));
qEarly.step(.1);
qEarly.act(0,true);
assert.match(qEarly.message,/Fehlstart! \d+ ms zu früh/);

const qWin=quick(1,random(42));
while(!qWin.go)qWin.step(1/120);
qWin.step(.12);
qWin.act(0,true);
assert.match(qWin.message,/Treffer! \d+ ms \(\d+ ms schneller als Eleven\)\./);

// Pong audio cues: serve, player hit, AI hit, wall bounce, and score/miss.
const pongWin=play(pong,4,true);
const pongLoss=play(pong,4,false);
const winNames=new Set((pongWin.sfx||[]).map(c=>c.name));
const lossNames=new Set((pongLoss.sfx||[]).map(c=>c.name));
for(const cue of ['pongServe','pongHit','pongAi','pongWall','pongScore'])assert.ok(winNames.has(cue),'missing '+cue);
assert.ok(lossNames.has('pongMiss'),'missing pongMiss');
const hitCues=pongWin.sfx.filter(c=>c.name==='pongHit');
assert.ok(hitCues.some(c=>typeof c.param?.rally==='number'&&c.param?.edge>=0&&c.param?.edge<=1));

// Reflex feedback cues: hit, empty tap, timeout miss, and virus error (no green decoy).
const rf=reflex(4,random(7));
assert.equal(rf.decoy,-1,'reflex never spawns a fake green decoy');
rf.act(rf.target,true);
assert.equal(rf.sfx.at(-1).name,'reflexHit');
assert.equal(rf.sfx.at(-1).param.streak,1);
const emptyIdx=Array.from({length:16},(_,i)=>i).find(i=>i!==rf.target&&i!==rf.virus);
rf.act(emptyIdx,true);
assert.equal(rf.sfx.at(-1).name,'reflexEmpty');
while(rf.virus<0)rf.act(rf.target,true);
rf.act(rf.virus,true);
assert.equal(rf.sfx.at(-1).name,'reflexError');
rf.step(3);
assert.equal(rf.sfx.at(-1).name,'reflexMiss');

// Drawing is decoration: with or without it, every duel ends exactly the same way.
for(const type of [quick,energy,balance,pong,catcher,maze])for(const level of [1,4,8,12])for(const still of [false,true]){
  const run=draw=>{
    const g=type(level,random(level*101+11)),v=effects();v.still=still;
    const pen={c:sink(),v,accent:'#00f58a',label(){}};
    for(let i=0;!g.outcome&&i<120*60;i++){
      if(i%90===0)g.act?.(i/90%2,i%180===0);
      if(i%37===0)g.pointer?.(i%720,i%420);
      g.step(1/120);
      if(draw&&i%2===0){v.t=i/120;g.render(pen,{comet:true,ice:true,chip:true});const [x,y]=g.focus();assert.ok(Number.isFinite(x+y));}
    }
    return JSON.stringify([g.outcome,g.score(),g.metrics]);
  };
  assert.equal(run(true),run(false),type.name+' '+level+' is not changed by drawing');
}
console.log('scenes draw without touching the rules');
