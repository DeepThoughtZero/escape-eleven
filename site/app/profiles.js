import {fresh,tasks,decode} from './campaign.js';
import {boards} from './register.js';

const number=n=>Number.isSafeInteger(n)&&n>=0;
const object=o=>!!o&&Object.getPrototypeOf(o)===Object.prototype;
const fields=(o,keys)=>object(o)&&Object.keys(o).every(k=>keys.includes(k));
const entries=(o,test)=>object(o)&&Object.entries(o).every(([k,v])=>test(k,v));
const attempt=s=>typeof s==='string'&&/^\d{1,10}-\d{1,10}$/.test(s);
const mission=id=>tasks.some(t=>t.id===id);
function checkpoint(id,c){
  const board=boards.find(b=>b.id===id);
  if(!board||!fields(c,['attemptId','elapsed','snapshot'])||!attempt(c.attemptId)||!number(c.elapsed))return false;
  // Older saves can still be waiting at the former flashlight screen.
  const s=c.snapshot;
  const valid=w=>Array.isArray(w)&&w.length===board.solution.length&&w.every(n=>[0,1,2].includes(n));
  return fields(s,['w','past','future','hints','failures','phase'])&&valid(s.w)&&
    [s.past,s.future].every(a=>Array.isArray(a)&&a.every(valid))&&
    number(s.hints)&&number(s.failures)&&['board','lock','torch'].includes(s.phase);
}
const fxKeys=['comet','ice','wire','torch','chip','theme','stamp','day'];
export function parse(raw,legacy=false){
  if(typeof raw!=='string'||raw.length>2000000)throw Error('Dateigröße');
  const data=JSON.parse(raw);
  const base=fresh();
  if(legacy&&(data.schema!==1||data.rules!==1||!fields(data,['schema','rules','team','level','sound','music','boards','wins'])))throw Error('Version');
  const upgraded=!legacy&&data.schema===base.schema&&data.rules>=2&&data.rules<base.rules;
  const p=legacy?{...base,...data,schema:base.schema,rules:base.rules}:upgraded?{...data,rules:base.rules,records:{}}:data;
  if(legacy&&p.wins?.final)delete p.wins.final;
  if(!fields(p,[...Object.keys(base),'chip','ice','comet','voice','sfx','lowData','fx'])||p.schema!==base.schema||p.rules!==base.rules||
    ![null,0,1,2].includes(p.team)||!number(p.level)||p.level<1||p.level>12||
    ![p.sound,p.music,p.voice??true,p.sfx??true,p.lowData??false,p.chip??false,p.ice??false,p.comet??false].every(v=>typeof v==='boolean')||
    (p.fx!==undefined&&(!fields(p.fx,fxKeys)||!entries(p.fx,(_,v)=>typeof v==='boolean')))||
    ![p.revision,p.stage,p.series,p.step,p.best,p.round].every(number)||p.stage>3||p.step>2||p.best<p.series||!p.round||
    !entries(p.wins,(k,v)=>mission(k)&&['regular','help'].includes(v))||
    !entries(p.colors,(k,v)=>mission(k)&&p.wins[k]&&[1,2,3,4,5,6,7].includes(v))||
    !entries(p.boards,checkpoint)||!Array.isArray(p.attempts)||!p.attempts.every(attempt)||
    !entries(p.weeks,(k,v)=>/^[1-9]\d{0,5}$/.test(k)&&number(v)&&v<=7)||
    !entries(p.records,(k,v)=>decode(k)&&Array.isArray(v)&&[1,2].includes(v.length)&&v.every(number)))
    throw Error('Ungültiger Spielstand');
  return p;
}

// Serialize changes per slot. Replay each operation against the latest revision.
export function openSlot(slot,storage=()=>localStorage,locks=globalThis.navigator?.locks){
  const key='escape-eleven:slot-'+slot,backup=key+'-backup';
  let local=true,restored=false;
  function read(){
    const db=storage(),raw=db.getItem(key);
    if(raw){
      try{return parse(raw);}
      catch(error){
        let version;
        try{version=JSON.parse(raw)?.schema;}catch{}
        if(version>fresh().schema)throw error;
        restored=true;
        return parse(db.getItem(backup));
      }
    }
    const pilot=slot===0&&db.getItem('escape-eleven:pilot');
    return pilot?parse(pilot,true):fresh();
  }
  let profile;
  try{profile=read();}catch{local=false;profile=fresh();}
  let queued=0;
  function update(change,replace=false){
    change(profile);
    profile.revision++;
    if(!local)return;
    queued++;
    function commit(){
      try{
        const latest=read(),db=storage();
        if(!replace)db.setItem(backup,JSON.stringify(latest));
        change(latest);
        latest.revision++;
        const raw=JSON.stringify(latest);
        parse(raw);
        db.setItem(key,raw);
        if(replace)db.removeItem(backup);
        if(slot===0)db.removeItem('escape-eleven:pilot');
        if(queued===1){
          for(const k of Object.keys(profile))delete profile[k];
          Object.assign(profile,latest);
        }
      }catch{local=false;}
      finally{queued--;}
    }
    if(locks)return locks.request(key,commit).catch(()=>{local=false;});
    commit();
  }
  return {profile,update,get status(){return !local?'Nur für diese Sitzung':restored?'Sicherung geladen':'';}};
}
