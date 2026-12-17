import test from 'node:test';
import assert from 'node:assert/strict';
import {session, storeFor, RULES, SCHEMA} from '../site/app/runtime.js';
import {pulse, validSnapshot} from '../site/games/pulse.js';

const base = {missionId:'probe.pulse', attemptId:'test', seed:4};
test('Pause, Uhr, Wiederaufnahme und Abschluss genau einmal', () => {
  let t = 10, destroyed = 0, ctx;
  const events = [];
  const game = session({...base, now:()=>t, onEvent:e=>events.push(e), create(options) {
    ctx = options;
    return {...pulse(options), destroy(){ destroyed++; }};
  }});
  game.start();
  game.input(4);
  t += 300;
  game.pause();
  t += 810;
  game.input(0);
  game.save();
  assert.equal(events.at(-1).payload.snapshot.step,1);
  assert.equal(game.clock(),300);
  game.resume();
  t += 42;
  for (const i of [0,7,3,5,1]) game.input(i);
  ctx.finish('loss');
  game.close();
  game.close();
  assert.deepEqual(events.filter(e=>e.type==='result'),[
    {...base, mode:'regular', rules:RULES, elapsed:342, type:'result',
      payload:{outcome:'win',metrics:{step:6,errors:0},aids:[]}}
  ]);
  assert.equal(destroyed,1);
  assert.ok(ctx.signal.aborted);
});
test('Abbruch verwirft verzögertes Ergebnis', () => {
  const events = [];
  let end;
  const game = session({...base,onEvent:e=>events.push(e.type),create(ctx) {
    end = ctx.finish;
    return pulse(ctx);
  }});
  game.start();
  game.close();
  end('win');
  assert.deepEqual(events,['start','cue','close']);
  assert.throws(()=>session({...base, seed:-1}));
  assert.equal(validSnapshot({step:6,errors:-1}),false);
});
test('Speicherfehler und fremde Versionen', () => {
  const blocked = storeFor(()=>{throw Error('disabled')});
  blocked.write({step:2});
  assert.equal(blocked.local,false);
  assert.equal(blocked.read().step,2);
  const old = storeFor(()=>({getItem:()=>JSON.stringify({schema:SCHEMA+1,rules:RULES})}));
  assert.equal(old.read(),null);
  const broken = storeFor(()=>({getItem:()=>'{'}));
  assert.equal(broken.read(),null);
  assert.equal(broken.local,false);
});
