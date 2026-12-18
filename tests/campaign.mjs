import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,progress,tasks,settle,awards,series,week,code,decode,finale} from '../site/app/campaign.js';
import {parse,openSlot} from '../site/app/profiles.js';

let id=0;
const result=(mode='regular',outcome='win')=>({mode,attemptId:'0-'+ ++id,seed:42,elapsed:100,
  payload:{outcome,aids:[],metrics:{falseStarts:0,against:0,errors:0,tries:5,deviation:.1,times:[200],falls:0,lives:3,hits:0}}});
test('Sieben pro Level, drei Schlussaktionen und alle Fenster',()=>{
  const p=fresh();
  p.team=0;
  assert.equal(new Set(tasks.map(t=>t.id)).size,132);
  for(const t of tasks.filter(t=>t.art<7)){
    assert.equal(progress(p).level,t.level);
    settle(p,t,result());
  }
  assert.equal(progress(p).level,13);
  assert.equal(progress(p).workshop,1);
  assert.deepEqual(finale.map(t=>t.clip),['energy','echo','net']);
  finale.forEach((t,i)=>settle(p,{...t,i,kind:'final'},result()));
  tasks.forEach((t,i)=>{
    p.team=i%3;
    settle(p,t,result());
    if(t.rows){
      const assisted=result();
      assisted.payload.aids.push('tip');
      settle(p,t,assisted);
      assert.equal(p.wins[t.id],'regular');
    }
  });
  assert.equal(progress(p).gold,12);
  assert.equal(progress(p).nets,36);
  assert.ok(awards(p).every(a=>a.done));
  assert.deepEqual(parse(JSON.stringify(p)),p);
});
test('Freie Netze, Gast, Rekorde und Prüfzeichen',()=>{
  const p=fresh();
  for(const t of tasks){
    const s=code(t,4294967295),guest=decode(s);
    assert.equal(guest.id,t.id);
    assert.equal(guest.seed,t.rows?0:4294967295);
    assert.equal(decode(s+'A'),null);
    settle(p,guest,result('guest'));
  }
  assert.equal(progress(p).total,0);
  for(const t of tasks.slice(8,10))settle(p,t,result());
  assert.equal(progress(p).workshop,2);
  assert.equal(progress(p).level,1);
  const e=result();
  settle(p,tasks[0],e);
  e.payload.metrics.against=2;
  settle(p,tasks[0],{...e,attemptId:'1-1'});
  assert.deepEqual(p.records[code(tasks[0],42)],[0]);
});
test('Archiv, Meisterklassen, keine doppelten Belohnungen',()=>{
  const p=fresh();
  assert.equal(week(new Date(2026,0,5)),2);
  for(const t of series(p,2))settle(p,t,result());
  assert.equal(p.weeks[2],7);
  for(let n=1;n<=13;n++)for(const t of series(p)){
    assert.equal(t.level,Math.min(12,n));
    const e=result();
    settle(p,t,e);settle(p,t,e);
  }
  assert.equal(p.series,13);
  settle(p,series(p)[0],result('regular','loss'));
  assert.equal(p.series,0);
  assert.equal(p.best,13);
});
test('Migration, zwei Tabs, Sicherung und blockierter Speicher',()=>{
  const db=new Map([['escape-eleven:pilot',JSON.stringify({schema:1,rules:1,team:0,wins:{'echo-4':'regular',final:'help'}})]]);
  const storage=()=>({getItem:k=>db.get(k),setItem:(k,v)=>db.set(k,v),removeItem:k=>db.delete(k)});
  const open=()=>openSlot(0,storage,null);
  const a=open(),b=open();
  a.update(p=>p.sound=false);
  b.update(p=>p.level=4);
  assert.equal(open().profile.sound,false);
  assert.deepEqual(open().profile.wins,{'echo-4':'regular'});
  db.set('escape-eleven:slot-0','{');
  assert.equal(open().status,'Sicherung geladen');
  assert.equal(openSlot(0,()=>{throw Error()}).status,'Nur für diese Sitzung');
  for(const bad of [{team:9},{extra:1},{boards:{final:{}}},{wins:{final:'regular'}},{schema:3}])
    assert.throws(()=>parse(JSON.stringify({...fresh(),...bad})));
  const r2={...fresh(),rules:2,team:1,wins:{'pong-4':'regular'},records:{'E2-04-PONG-10-A':[0]}};
  const migrated=parse(JSON.stringify(r2));
  assert.equal(migrated.rules,fresh().rules);
  assert.deepEqual(migrated.wins,{'pong-4':'regular'});
  assert.deepEqual(migrated.records,{});
});
