import {games,boards,levels} from './register.js';
import {RULES,SCHEMA} from './runtime.js';

export const tasks=levels.flatMap(level=>[
  ...games.map((g,art)=>({...g,art,level,clip:g.id,id:g.id+'-'+level})),
  ...boards.filter(b=>b.level===level&&b.id!=='final').map(b=>({...b,clip:'net',art:8}))
]);
export const finale=[tasks[37],tasks[36],{...boards.find(b=>b.id==='final'),clip:'net',art:8}];
export const fresh=()=>({schema:SCHEMA,rules:RULES,revision:0,team:null,level:1,sound:true,music:true,
  wins:{},boards:{},records:{},attempts:[],weeks:{},colors:{},stage:0,series:0,step:0,best:0,round:1});
export function progress(p){
  let level=1,workshop=1;
  const counts=levels.map(l=>{
    const won=tasks.filter(t=>t.level===l&&p.wins[t.id]);
    if(level===l&&won.length>=7)level++;
    if(workshop===l&&won.filter(t=>t.rows).length>=2)workshop++;
    return won.length;
  });
  return {counts,level,workshop,gold:counts.filter(n=>n===11).length,
    total:counts.reduce((a,b)=>a+b),nets:tasks.filter(t=>t.rows&&p.wins[t.id]).length};
}
export function awards(p){
  const {nets,total}=progress(p);
  const count=fn=>tasks.filter(t=>p.wins[t.id]&&fn(t)).length;
  const regular=t=>p.wins[t.id]==='regular';
  const colors=Object.entries(p.colors).flatMap(([id,mask])=>[0,1,2].filter(i=>mask&(1<<i)).map(i=>[id,i]));
  const trio=colors.some(([a,i])=>colors.some(([b,j])=>a!==b&&i!==j&&
    colors.some(([c,k])=>c!==a&&c!==b&&k!==i&&k!==j)));
  return [
    ['Funkenjäger','Erste Mission',Math.min(total,1)],
    ['Krümeljäger','Erstes Duell',Math.min(count(t=>!t.rows),1)],
    ['Komet','Pong ohne Gegentor',+!!p.comet],
    ['Eiskristall','Echo fehlerfrei ab 4',+!!p.ice],
    ['Drahtgitter','Originalnetz ohne Tipp',Math.min(count(t=>t.rows&&t.level===4&&regular(t)),1)],
    ['Sicherung sitzt','Originalnetze',count(t=>t.rows&&t.level===4),3],
    ['Gemüseverweigerer','Kein Brokkoli ab 4',+!!p.chip],
    ['Alle Frequenzen','Drei Teams, drei verschiedene Siege',trio?3:Math.min(2,new Set(colors.map(c=>c[1])).size),3],
    ['Überstunden','Level 5 regulär',count(t=>t.level===5&&regular(t)),11],
    ['Netzarchitekt','Alle Netze',nets,36],
    ['Die Zwölf','Finale',p.stage,3],
    ['Kein Fenster dunkel','Reguläre Siege',count(regular),132]
  ].map(([name,goal,n,max=1])=>({name,goal,n,max,done:n===max}));
}
const alphabet='0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
function checksum(s){
  let h=0;
  for(const c of s)h=(h*31+c.charCodeAt(0))%37;
  return (alphabet+'*')[h];
}
export function code(task,seed){
  const label=task.rows?'N'+task.id.at(-1):task.clip.toUpperCase();
  const body=['E'+RULES,String(task.level).padStart(2,'0'),label,(task.rows?0:seed).toString(36).toUpperCase()].join('-');
  return body+'-'+checksum(body);
}
export function decode(value){
  const s=value.trim().toUpperCase();
  const [,level,label,raw]=s.split('-');
  const seed=parseInt(raw,36);
  if(!(seed>=0&&seed<=0xffffffff))return null;
  const task=tasks.find(t=>t.level===+level&&code(t,seed)===s);
  return task&&label?{...task,seed,kind:'guest'}:null;
}
const epoch=Date.UTC(2025,11,29);
export const weekDate=n=>new Date(epoch+(n-1)*604800000).toLocaleDateString('de-DE',{timeZone:'UTC'});
export const week=(d=new Date())=>Math.max(1,1+Math.floor((Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())-epoch)/604800000));
export function series(p,n){
  const kind=n?'week':'master',round=n||p.round;
  const level=n?1+(n*7)%12:Math.min(12,p.series+1);
  const start=(level-1)*11;
  const index=(round*5+level)%8;
  return [index,(index+1+round%7)%8,8+round%3].map((k,i)=>({
    ...tasks[start+k],kind,round,i,seed:(Math.imul(round,2654435761)+i*1787+(n?0:101))>>>0
  }));
}
export function score(t,m,time){
  switch(t.clip){
    case 'pong':return [m.against];
    case 'data':return [3-m.lives,time];
    case 'reflex':return [m.errors,time];
    case 'echo':return [m.errors];
    case 'energy':return [Math.round(10000*m.deviation/m.tries)];
    case 'quick':return [m.falseStarts,Math.round(m.times.reduce((a,b)=>a+b,0)/m.times.length)];
    case 'catch':return [m.hits,time];
    case 'balance':return [m.falls,time];
    default:return [time];
  }
}
export function describe(t,[n,ms]){
  const time=x=>(x/1000).toFixed(2)+' s';
  const label={pong:n+' Gegentore',data:(3-n)+' Leben',reflex:n+' Fehler',echo:n+' Fehler',
    energy:(n/100).toFixed(2)+' % Abstand',quick:n+' Fehlstarts',catch:n+' Brokkoli',balance:n+' Abstürze',net:time(n)};
  return label[t.clip]+(ms==null?'':' · '+(t.clip==='quick'?ms+' ms':time(ms)));
}
export function settle(p,t,e){
  if(p.attempts.includes(e.attemptId))return;
  p.attempts.push(e.attemptId);
  const {metrics:m,aids,outcome}=e.payload;
  const clean=e.mode==='regular'&&!aids.length, win=outcome==='win';
  if(t.kind==='guest')return;
  if(t.kind==='master'){
    if(t.round!==p.round||t.i!==p.step)return;
    if(!win||!clean){p.series=p.step=0;p.round++;}
    else if(++p.step===3){p.step=0;p.round++;p.best=Math.max(p.best,++p.series);}
    return;
  }
  if(!win)return;
  if(t.kind==='week'){
    if(clean)p.weeks[t.round]=(p.weeks[t.round]||0)|(1<<t.i);
    return;
  }
  if(t.kind==='final'){
    if(t.i===p.stage)p.stage++;
    return;
  }
  if(p.wins[t.id]!=='regular')p.wins[t.id]=clean?'regular':'help';
  p.colors[t.id]=(p.colors[t.id]||0)|(1<<p.team);
  if(!clean)return;
  if(t.clip==='pong'&&!m.against)p.comet=true;
  if(t.clip==='echo'&&t.level>=4&&!m.errors)p.ice=true;
  if(t.clip==='catch'&&t.level>=4&&!m.hits)p.chip=true;
  const key=code(t,e.seed),old=p.records[key],value=score(t,m,e.elapsed);
  if(!old||value[0]<old[0]||(value[0]===old[0]&&value[1]<old[1]))p.records[key]=value;
}
