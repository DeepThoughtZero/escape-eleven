import { project, caption, music, voice, silence, sfx, rememberLine } from './media.js';
import { session } from './runtime.js';
import { city } from './city.js';
import {openSlot,parse} from './profiles.js';
import {fresh,progress,tasks,settle,awards,week,weekDate,series,score,code,decode,describe,finale} from './campaign.js';
import { levels } from './register.js';
import { grid } from '../games/grid.js';

const $ = s => document.querySelector(s);
const stage = $('#stage'), dialog = $('#modal');
const teams = [
  ['CODE RED','CR-01','#ff393f','Thermal-Visor'],
  ['SUBZERO','SZ-02','#00baff','Cryo-Spiegel'],
  ['MATRIX RUNNERS','MR-03','#00f58a','Matrix-Schieber']
];
const symbols=['⚡','◆','✦'];
const slots=symbols.map((_,i)=>openSlot(i));
let slot=0;
try{slot=Number(localStorage.getItem('escape-eleven:active'))||0;}catch{}
if(!slots[slot])slot=0;
let profile=slots[slot].profile, workshop=false, device='Touch';
const pending=()=>location.hash.slice(1);
function status(){$('#storage').textContent=slots[slot].status;}
function update(fn,replace=false){
  Promise.resolve(slots[slot].update(fn,replace)).then(status);
  status();
}
function setting(key,value){update(p=>p[key]=value);}
document.addEventListener('keydown',()=>device='Tastatur',true);
document.addEventListener('pointerdown',e=>device=e.pointerType==='mouse'?'Maus':'Touch',true);
let current, game, context, roundSpoke=false;
const voiceOn=()=>profile.sound && profile.voice!==false;
const sfxOn=()=>profile.sound && profile.sfx!==false;
function playSfx(name,param){sfx(context,sfxOn(),name,param);}
function mix(){
  const enabled=profile.sound && profile.music!==false;
  $('#music').textContent=profile.music===false?'♫ Aus':'♫ Musik';
  $('#music').ariaPressed=String(profile.music!==false);
  const mode=enabled && game?.state!=='paused'
    ? ($('.twelve')||current?.kind==='final'?'final':game?.state==='running'?(current.rows?'net':'game'):'menu')
    : null;
  const voices=$('.twelve')?3:current?.kind==='final'?(current.i+1):3;
  const unlockedTheme=awards(profile)[7]?.done && profile.fx?.theme!==false;
  music(context,mode,{team:profile.team??0,voices,teamTheme:unlockedTheme});
}
$('#music').onclick=()=>{setting('music',!profile.music);mix();};
function beep(f = 460, length = .1) {
  if (!sfxOn() || !context || document.hidden) return;
  const osc = context.createOscillator(), gain = context.createGain();
  osc.frequency.value = f;
  osc.connect(gain).connect(context.destination);
  gain.gain.setValueAtTime(.065, context.currentTime);
  gain.gain.exponentialRampToValueAtTime(.001, context.currentTime+length);
  osc.start(); osc.stop(context.currentTime+length);
}
function sound() {
  $('#sound').textContent = profile.sound ? '◖)) Ton an' : '◖× Ton aus';
  if (!profile.sound){silence();context?.suspend();}
  mix();
}
document.addEventListener('pointerdown', unlock);
document.addEventListener('keydown', unlock);
function unlock() {
  if (!profile.sound || !window.AudioContext) return;
  context ??= new AudioContext();
  if (context.state === 'suspended') context.resume();
  mix();
}
$('#sound').onclick = () => {
  setting('sound',!profile.sound);
  sound(); unlock(); beep();
};
function buttons(parent, items) {
  for (const [label, action] of items) {
    const b = document.createElement('button');
    b.textContent = label;
    b.onclick = action;
    parent.append(b);
  }
}
function modal(title, text, items) {
  dialog.className='';
  dialog.innerHTML = '<h2></h2><p></p><nav></nav>';
  dialog.querySelector('h2').textContent = title;
  dialog.querySelector('p').textContent = text;
  buttons(dialog.querySelector('nav'), items.map(([name, fn]) => [name, () => {
    dialog.close(); fn();
  }]));
  dialog.showModal();
}
dialog.oncancel = e => { e.preventDefault(); };
function cleanup() {
  silence();
  game?.save(); game?.close(); game = null;
  dialog.close();
  mix();
  $('#pause').hidden = true;
  stage.className = '';
  stage.replaceChildren();
}
function theme(i) {
  document.documentElement.style.setProperty('--accent', teams[i][2]);
}
function cover(){
  cleanup();
  stage.className='cover panel';
  stage.innerHTML=`<div class="cinema"></div><div class="cover-title">
    <small>OPERATION // NACHSCHLAG</small>
    <h1>Escape <i>Eleven</i></h1><h2>Die Revanche</h2>
    <button id="enter">${profile.team==null?'Funk starten':'Weiterspielen'} <span>▶</span></button><button id="slots">${symbols[slot]} Profil ${slot+1} ⇄</button></div>`;
  project($('.cinema'));
  $('#slots').onclick=()=>profiles(cover);
  $('#enter').onclick=()=>{
    if(profile.team==null)welcome();
    else {
      if(pending())return guest(pending());
      hub();
      voice(profile.sound,'back');
      $('.sky').insertAdjacentHTML('beforeend',`<aside>${caption('back')}</aside>`);
    }
  };
}
function welcome() {
  cleanup(); theme(0);
  stage.className = 'welcome panel';
  stage.innerHTML = `<div class="sky"></div>
    <div class="brief"><small>FUNK // E.L.E.V.E.N.</small>
    <p>${caption('hello').split('// ')[1]}</p>
    <strong>${caption('chief')}</strong><h2>Wähle dein Team</h2></div><nav class="teams"></nav>`;
  project($('.sky'));
  voice(profile.sound,'hello','chief');
  teams.forEach(([name, token, color, tool], i) => {
    const b = document.createElement('button');
    b.style.setProperty('--accent',color);
    b.innerHTML = `<img alt="" src="./assets/show/${['red','blue','green'][i]}.webp"><small>${token}</small><b>${name}</b><span>${tool}</span>`;
    b.onclick = () => { setting('team',i); beep(650); pending()?guest(pending()):hub(); };
    $('.teams').append(b);
  });
}
function hub() {
  cleanup();
  if (!teams[profile.team]) return welcome();
  theme(profile.team);
  const stats=progress(profile);
  const ceiling=workshop?stats.workshop:stats.level;
  const open=levels.filter(l=>l<=ceiling||l===4);
  const level=open.includes(profile.level)?profile.level:Math.min(12,ceiling);
  const n=stats.counts[level-1];
  const heading=workshop?'Netzwerkstatt':level===4?'Geburtstagsakte':level<4?'Krümelspur':
    level<8?'Eleven trainiert':level<11?'Gegenoffensive':level===11?'Heimvorteil':'Stockwerk 12';
  stage.className='hub panel';
  stage.innerHTML=`<div class="sky">${city(stats.total)}
    <div class="meter">${workshop?stats.nets+'/36 Netze':stats.total+'/132 Siege · '+stats.gold+' Gold'}</div></div>
    <div class="row"><button id="team">${teams[profile.team][0]} ⇄</button>
    <button id="map">▦ Karte</button><button id="menu">☰ Menü</button></div>
    <div class="row"><h2>${heading}</h2><span class="rank">${n}/11</span>
    <select aria-label="Level">${open.map(l=>`<option ${l===level?'selected':''} value="${l}">Level ${l}</option>`).join('')}</select></div>
    <nav class="missions"></nav>`;
  project($('.sky'));
  $('#team').onclick=welcome;
  $('#map').onclick=()=>map();
  $('#menu').onclick=menu;
  $('select').onchange=e=>go(+e.target.value);
  for(const t of tasks.filter(t=>t.level===level&&(!workshop||t.rows))){
    const b=document.createElement('button');
    b.dataset.id=t.id;
    b.style.setProperty('--pos',(t.art%3)*50+'% '+Math.floor(t.art/3)*50+'%');
    const won=profile.wins[t.id];
    if(won)b.className='won';
    b.innerHTML=`<em aria-hidden="true"></em>${t.name}<span>${profile.boards[t.id]?'↻':won==='help'?'＋':won?'✓':'›'}</span>`;
    b.onclick=()=>choose(t);
    $('.missions').append(b);
  }
  const next=level<12&&level+1<=ceiling;
  buttons($('.missions'),[[next?'Weiter → '+(level+1):stats.level>12?'ϟ Finale':workshop?'Zur Kampagne':'◇ Woche',
    next?()=>go(level+1):stats.level>12?endgame:workshop?()=>toggle(false):()=>weekly()]]);
}
function go(l){setting('level',l);hub();}
function toggle(on){workshop=on;hub();}
function choose(t){
  current={...t};
  if(t.kind==='final')theme(t.i);
  if(t.rows&&(!t.kind||t.kind==='final')&&profile.boards[t.id])return launch();
  explain();
}
function explain(){
  voice(profile.sound,current.clip);
  const t=current;
  const prefix={guest:'Gastprobe · ohne Wertung',master:'Meisterserie',week:'Wochenmission',final:'Finale'}[t.kind]||'Auftrag';
  modal(t.name,prefix+' · Level '+t.level+'\n'+t.help(t.level)+'\n\n'+caption(t.clip),[
    ['Start',()=>launch()], ...(t.rows||t.kind&&t.kind!=='final'?[]:[['Training',()=>launch(true)]]),['Zurück',hub]
  ]);
  dialog.className='briefing';
  dialog.style.setProperty('--pos',(t.art%3)*50+'% '+Math.floor(t.art/3)*50+'%');
}
function pause() {
  if (game?.state !== 'running') return;
  game.pause(); game.save(); silence(); mix();
  modal('Pause',current.help(current.level),[
    ['Weiter',()=>{game.resume();mix();}], ['Neustart',()=>restart()], ['Zentrale',hub]
  ]);
}
function restart() {
  const training = current.training;
  cleanup();
  const {id,kind,rows}=current;
  if(rows&&(!kind||kind==='final'))update(p=>delete p.boards[id]);
  launch(training);
}
function launch(training = false) {
  cleanup();
  current.training = training;
  roundSpoke = false;
  const {id, level, rows, name} = current;
  stage.className = 'play panel';
  stage.innerHTML = `<div class="row"><h2>${name}</h2><small>${training?'TRAINING':'LV '+level}</small></div>
    <output id="hud"></output><div id="field"></div><nav id="controls"></nav><p id="radio" aria-live="polite"></p>`;
  $('#pause').hidden = false;
  const t=current, persist=rows&&(!t.kind||t.kind==='final');
  const checkpoint=persist?profile.boards[id]:null;
  const ui = {
    field: $('#field'), controls: $('#controls'), hud: $('#hud'), buttons, beep, playSfx,
    say: text => { $('#radio').textContent = text; },
    input: action => game?.input(action)
  };
  const seed=t.seed??(rows?0:level*101+11);
  game = session({
    create: ctx => (rows ? grid : current.create)({...ctx, ...ui, level, training, mission:current}),
    missionId:id, mode:t.kind==='guest'?'guest':training?'training':'regular', seed,
    attemptId:checkpoint?.attemptId || Array.from(crypto.getRandomValues(new Uint32Array(2))).join('-'),
    snapshot:checkpoint?.snapshot, elapsed:checkpoint?.elapsed,
    onEvent(e) {
      if(e.type==='cue'&&e.payload.name==='island'&&!roundSpoke){
        roundSpoke=true;
        if(rememberLine('island')){
          voice(voiceOn(),'island');
          $('#radio').textContent=caption('island');
        }
      }
      if(e.type==='cue'&&persist)game.save();
      if(e.type==='checkpoint'&&persist){
        const copy=structuredClone({attemptId:e.attemptId,snapshot:e.payload.snapshot,elapsed:e.elapsed});
        update(p=>{if(!p.attempts.includes(e.attemptId))p.boards[id]=copy;});
      }
      if(e.type!=='result')return;
      const win=e.payload.outcome==='win';
      const previous=awards(profile),before=progress(profile);
      if(t.kind!=='guest')update(p=>{
        if(persist)delete p.boards[id];
        settle(p,t,e);
      });
      playSfx(win?'win':'loss');
      $('#pause').hidden=true;
      const stats=progress(profile);
      const track=!win?'lose'
        :stats.nets===36&&before.nets<36?'workshop'
        :!before.total&&!t.kind?'first'
        :t.clip==='catch'&&level>=4&&!e.payload.metrics.hits?'veggie'
        :rows?'clear'
        :level===4&&before.counts[3]===0?'legend'
        :'win';
      mix(); voice(voiceOn(),track);
      const earned=awards(profile).filter((a,i)=>a.done&&!previous[i].done);
      const detail=[t.name+' · L'+level+' · '+device,e.payload.metrics.summary,caption(track)];
      if(earned.length)detail.push('★ '+earned.map(a=>a.name).join(' · '));
      const clean=win&&!training&&!e.payload.aids.length;
      const share=clean&&(!t.kind||t.kind==='guest');
      const key=code(t,seed);
      if(share){
        detail.push(describe(t,score(t,e.payload.metrics,e.elapsed)),key);
        if(!t.kind&&profile.records[key])detail.push('Bestwert · '+describe(t,profile.records[key]));
      }
      if(!t.kind&&win){
        const left=7-stats.counts[level-1];
        detail.push(left>0?'Noch '+left+' Siege auf Level '+level:stats.level>12?'Finale bereit!':'Level '+stats.level+' offen');
        if(stats.nets===36&&before.nets<36)detail.push('ZENTRALE // Alle 36 Netze unter Strom. Die Werkstatt gehört dir!');
      }
      if(win&&t.kind==='week'&&profile.weeks[t.round]===7)detail.push('★ Wochenmedaille');
      const next=t.kind==='master'?master:t.kind==='week'?()=>weekly(t.round):t.kind==='final'?endgame:null;
      modal(win?'Sieg!':'Abgefangen',detail.filter(Boolean).join('\n'),[
        ...(next?[[t.kind==='master'?'Serie':'Weiter',next]]:[]),
        ...(!next||!win&&t.kind!=='master'?[[win?'Zentrale':'Nochmal',win?hub:restart],[win?'Nochmal':'Zentrale',win?restart:hub]]:[['Zentrale',hub]]),
        ...(!win&&!training&&(!t.kind||t.kind==='final')?[['Training',()=>launch(true)]]:[]),
        ...(share?[['Link',()=>link(key)]]:[])
      ]);
      dialog.className=win?'victory':'loss';
      if(win&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
        for(let i=0;i<32;i++){
          const spark=document.createElement('i');
          spark.className='shard';
          spark.style.setProperty('--angle',i*11.25+'deg');
          spark.style.setProperty('--range',(125+i%5*35)+'px');
          dialog.append(spark);
          spark.onanimationend=()=>spark.remove();
        }
      }
    }
  });
  game.start(); mix();
}
$('#home').onclick = () => game?.state==='running' ? pause() : hub();
$('#pause').onclick = pause;
window.addEventListener('blur',pause);
window.addEventListener('pagehide',pause);
document.addEventListener('visibilitychange',()=> { if(document.hidden) pause(); });
document.addEventListener('keydown',e=> {
  if (e.key==='Escape' && !dialog.open) pause();
});
sound(); status(); cover();

function menu(){
  const stats=progress(profile);
  modal('Einsatzzentrale',stats.total+'/132 Siege · '+stats.gold+' Gold · '+stats.nets+'/36 Netze',[
    ['Kampagne',()=>toggle(false)],['Werkstatt',()=>toggle(true)],['Geburtstagsakte',()=>{workshop=false;go(4);}],
    ['Woche',()=>weekly()],['Code eingeben',enterCode],['Trophäen',trophies],
    ['Licht an!',endgame],['Meisterserie',master],['Profile',()=>profiles(hub)],['Zurück',hub]
  ]);
}
function map(reveal=false){
  const stats=progress(profile);
  const limit=workshop?stats.workshop:stats.level;
  modal(reveal?'Licht an!':workshop?'Netzwerkstatt':'Stadtplan',
    reveal?'ELEVEN // Moment. Ich habe das dreimal nachgezählt. Das ist schon wieder eine Zwölf!':
    workshop?'Zwei Netze pro Level öffnen die nächste Werkbank.':'Sieben Siege öffnen das nächste Level. Elf bringen Gold. Level 4 ist immer frei.',
    [[reveal?'Funk empfangen':'Zurück',reveal?ending:hub]]);
  dialog.className='atlas';
  const grid=document.createElement('div');
  grid.className='districts';
  dialog.querySelector('nav').before(grid);
  levels.forEach((l,i)=>{
    const b=document.createElement('button');
    const n=stats.counts[i];
    b.disabled=reveal||l>limit&&l!==4;
    b.ariaLabel='Level '+l+' · '+n+' Siege';
    b.innerHTML='<b>'+String(l).padStart(2,'0')+'</b><span>'+tasks.filter(t=>t.level===l)
      .map(t=>'<i class="'+(profile.wins[t.id]?'on':'')+'"></i>').join('')+'</span>';
    b.className=n===11?'gold':n>=7?'online':'';
    b.onclick=()=>{dialog.close();go(l);};
    if(reveal){
      const xy=[[1,2],[2,1],[2,2],[2,3],[2,4],[4,1],[5,1],[6,1],[6,2],[5,3],[4,4],[6,4]][i];
      b.style.gridArea=xy[1]+' / '+xy[0];
    }
    grid.append(b);
  });
  if(reveal){grid.classList.add("twelve");silence();}
  mix();
}
function trophies(){
  const list=awards(profile).sort((a,b)=>a.done-b.done);
  modal('Trophäen · '+list.filter(a=>a.done).length+'/12',
    list.map(a=>(a.done?'★ ':a.n+'/'+a.max+' ')+a.name+' · '+a.goal).join('\n'),[['Zurück',menu]]);
}
function weekly(n=week()){
  const items=series(profile,n),mask=profile.weeks[n]||0;
  modal('Wochenarchiv',Object.values(profile.weeks).filter(x=>x===7).length+' Medaillen · Drei Siege ohne Hilfe\nLevel '+items[0].level,[
    ...items.map(t=>[(mask&(1<<t.i)?'✓ ':'')+t.name,()=>choose(t)]),['Zurück',menu]
  ]);
  const select=document.createElement('select');
  select.ariaLabel='Woche ab';
  for(let i=week();i>0;i--)select.add(new Option((profile.weeks[i]===7?'★ ':'')+'Ab '+weekDate(i),i,false,i===n));
  select.onchange=()=>{dialog.close();weekly(+select.value);};
  dialog.querySelector('nav').before(select);
}
function master(){
  if(profile.stage!==3)return modal('Meisterserie','Schalte zuerst im Finale das Licht ein.',[['Zurück',menu]]);
  const trio=series(profile),t=trio[profile.step];
  modal('Serie '+profile.series+' · Rekord '+profile.best,
    'Dreikampf '+profile.round+' · Klasse '+t.level+'\n'+trio.map(x=>(x.i<profile.step?'✓ ':x===t?'▶ ':'· ')+x.name).join('\n')+
    '\nOhne Hilfe. Eine Niederlage beendet die Serie.',[['Start',()=>choose(t)],['Zurück',menu]]);
}
function endgame(){
  const i=profile.stage;
  if(progress(profile).level<=12)return modal('Licht an!','Gewinne auf jedem Level sieben Missionen.',[['Karte',()=>map()]]);
  if(i===3){map(true);return;}
  const t={...finale[i],kind:'final',i};
  theme(i);
  modal('Finale · '+(i+1)+'/3',teams[i][0]+' // '+[
    'Generator laden. Triff den Energiekern!',
    'Übertrage die Startfolge. Eleven hört mit.',
    'Schließe den Stromkreis. Schau danach aus der Luft auf die Stadt.'
  ][i],[['Weiter',()=>choose(t)],['Zurück',hub]]);
}
function ending(){
  dialog.replaceChildren();mix();
  const allRegular=awards(profile).at(-1).done;
  modal('Die Zwölf','ZENTRALE // Schau aus dem Fenster. Die ganze Stadt leuchtet. Den letzten Draht hast du selbst gespannt. Gut gemacht!\n\n'+
    (allRegular?'ELEVEN // Ich habe die Zwölf selbst eingebaut. Ich wollte noch mal mit euch spielen.\nZENTRALE // Dann lassen wir das Licht für dich an, Eleven.':
    'ELEVEN // Noch eine Runde? Ich habe diesmal den Kuchen abgedeckt.'),[['Meisterserie',master],['Zentrale',hub]]);
}
function enterCode(){
  modal('Gastprobe','Ein Code enthält nur die Aufgabe. Gastspiele ändern die Karte nicht.',[
    ['Prüfen',()=>guest(input.value)],['Zurück',menu]]);
  const input=document.createElement('input');
  input.ariaLabel='Vergleichscode';
  input.maxLength=32;
  input.autocomplete='off';
  dialog.querySelector('nav').before(input);
  input.focus();
}
function guest(value){
  history.replaceState(null,'',location.pathname);
  const t=decode(value);
  hub();
  if(t)choose(t);
  else modal('Code ungültig','Prüfe Regelversion und Prüfzeichen.',[['Neu eingeben',enterCode],['Zurück',hub]]);
}
function link(key){
  modal('Schaffst du meine Runde?',key,[['Kopieren',async()=>{
    try{await navigator.clipboard.writeText(input.value);hub();}
    catch{link(key);}
  }],['Zentrale',hub]]);
  const input=document.createElement('input');
  input.value=location.origin+location.pathname+'#'+key;
  input.readOnly=true;
  input.ariaLabel='Link zur Gastprobe';
  dialog.querySelector('nav').before(input);
  input.select();
}
function profiles(back){
  const again=()=>profiles(back);
  function replace(data){
    update(p=>{
      for(const k of Object.keys(p))delete p[k];
      Object.assign(p,structuredClone(data));
    },true);
    workshop=false;sound();cover();
  }
  modal('Profil '+(slot+1),'Nur in diesem Browser gespeichert. Beim Löschen der Browserdaten geht dein Stand verloren.',[
    ...slots.map(({profile:p},i)=>[symbols[i]+' '+(i+1)+' · '+progress(p).total+'/132',()=>{
      slot=i;profile=p;workshop=false;
      try{localStorage.setItem('escape-eleven:active',String(i));}catch{}
      sound();status();cover();
    }]),
    ['Export',()=>{
      const a=document.createElement('a');
      a.href=URL.createObjectURL(new Blob([JSON.stringify(profile)],{type:'application/json'}));
      a.download='eleven-'+(slot+1)+'.json';
      a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);again();
    }],
    ['Import',()=>{
      const input=document.createElement('input');
      input.type='file';input.accept='.json';
      input.oncancel=again;
      input.onchange=async()=>{
        try{
          const file=input.files[0];
          if(file.size>2000000)throw Error();
          const data=parse(await file.text());
          modal('Profil '+(slot+1)+' ersetzen?',progress(data).total+' Siege · '+progress(data).gold+' Gold · Finale '+data.stage+'/3',
            [['Abbrechen',again],['Ersetzen',()=>replace(data)]]);
        }catch{modal('Import abgelehnt','Datei ungültig oder zu groß.',[['Zurück',again]]);}
      };
      input.click();
    }],
    ['Reset',()=>modal('Profil '+(slot+1)+' löschen?','Alle Siege und Sicherungen dieses Platzes gehen verloren.',
      [['Abbrechen',again],['Löschen',()=>replace(fresh())]])],['Zurück',back]
  ]);
}
