import { session, storeFor } from './runtime.js';
import { city } from './city.js';
import { games, boards, levels } from './register.js';
import { grid } from '../games/grid.js';

const $ = s => document.querySelector(s);
const stage = $('#stage'), dialog = $('#modal');
const teams = [
  ['CODE RED','CR-01','#ff393f','ϟ','Thermal-Visor'],
  ['SUBZERO','SZ-02','#00baff','❄','Cryo-Spiegel'],
  ['MATRIX RUNNERS','MR-03','#00f58a','▦','Matrix-Schieber']
];
const store = storeFor(undefined, 'escape-eleven:pilot');
const saved = store.read();
const profile = { team: null, level: 1, sound: true, wins: {}, boards: {}, ...saved };
if (!levels.includes(profile.level)) profile.level = 1;
let current, game, context;
function save() {
  store.write(profile);
  $('#storage').textContent = store.local ? '' : 'Nur für diese Sitzung';
}
function beep(f = 460, length = .1) {
  if (!profile.sound || !context || document.hidden) return;
  const osc = context.createOscillator(), gain = context.createGain();
  osc.frequency.value = f;
  osc.connect(gain).connect(context.destination);
  gain.gain.setValueAtTime(.065, context.currentTime);
  gain.gain.exponentialRampToValueAtTime(.001, context.currentTime+length);
  osc.start(); osc.stop(context.currentTime+length);
}
function sound() {
  $('#sound').textContent = profile.sound ? '◖)) Ton an' : '◖× Ton aus';
  if (!profile.sound) context?.suspend();
}
document.addEventListener('pointerdown', unlock);
document.addEventListener('keydown', unlock);
function unlock() {
  if (!profile.sound || !window.AudioContext) return;
  context ??= new AudioContext();
  if (context.state === 'suspended') context.resume();
}
$('#sound').onclick = () => {
  profile.sound = !profile.sound;
  sound(); unlock(); beep(); save();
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
  game?.save(); game?.close(); game = null;
  dialog.close();
  $('#pause').hidden = true;
  stage.className = '';
  stage.replaceChildren();
}
function theme(i) {
  document.documentElement.style.setProperty('--accent', teams[i][2]);
}
function welcome() {
  cleanup(); theme(0);
  stage.className = 'welcome panel';
  stage.innerHTML = `<div class="sky">${city(0)}</div>
    <div class="brief"><small>FUNK // E.L.E.V.E.N.</small><h1>Die Revanche</h1>
    <p>Ihr habt die Zwölf gerettet. Aber nur, weil jemand Kuchen auf meine Tastatur gekrümelt hat. Nochmal?</p>
    <strong>ZENTRALE // Es war ihr eigener Kuchen.</strong><h2>Wähle dein Team</h2></div><nav class="teams"></nav>`;
  teams.forEach(([name, token, color, icon, tool], i) => {
    const b = document.createElement('button');
    b.style.setProperty('--accent',color);
    b.innerHTML = `<em>${icon}</em><small>${token}</small><b>${name}</b><span>${tool}</span>`;
    b.onclick = () => { profile.team = i; save(); beep(650); hub(); };
    $('.teams').append(b);
  });
}
function hub() {
  cleanup();
  if (!teams[profile.team]) return welcome();
  theme(profile.team);
  const level = profile.level, wins = Object.keys(profile.wins).length;
  stage.className = 'hub panel';
  stage.innerHTML = `<div class="sky">${city(wins)}</div>
    <div class="row"><button id="team">${teams[profile.team][0]} ⇄</button>
    <span class="rank">${wins ? '★ Funkenjäger · '+wins : 'Noch kein Sieg'}</span></div>
    <div class="row"><h2>${level === 4 ? 'Geburtstagsakte' : level===12?'Meisterklasse':'Neonviertel'}</h2>
    <select aria-label="Level">${levels.map(l=>`<option ${l===level?'selected':''} value="${l}">Level ${l}${l===4?' · Feier':''}</option>`).join('')}</select></div>
    <nav class="missions"></nav>`;
  $('#team').onclick = welcome;
  $('select').onchange = e => { profile.level = Number(e.target.value); save(); hub(); };
  for (const item of [...games, ...boards.filter(b=>b.level===level || b.demo)]) {
    const id = item.rows ? item.id : item.id+'-'+level;
    const b = document.createElement('button');
    const resumed = profile.boards[id];
    b.dataset.id = id;
    b.innerHTML = `<em>${item.icon}</em>${item.name}<span>${resumed?'↻':profile.wins[id]?'✓':'›'}</span>`;
    b.onclick = () => {
      current = {...item, id, level:item.level ?? level};
      if (item.rows && resumed) return launch();
      explain();
    };
    $('.missions').append(b);
  }
}
function explain() {
  modal(current.name, current.help(current.level), [
    ['Start',()=>launch()], ...(current.rows ? [] : [['Training',()=>launch(true)]]), ['Zurück',hub]
  ]);
}
function pause() {
  if (game?.state !== 'running') return;
  game.pause(); game.save();
  modal('Pause',current.help(current.level),[
    ['Weiter',()=>game.resume()], ['Neustart',()=>restart()], ['Zentrale',hub]
  ]);
}
function restart() {
  const training = current.training;
  cleanup();
  delete profile.boards[current.id]; save();
  launch(training);
}
function launch(training = false) {
  cleanup();
  current.training = training;
  const {id, level, rows, name} = current;
  stage.className = 'play panel';
  stage.innerHTML = `<div class="row"><h2>${name}</h2><small>${training?'TRAINING':'LV '+level}</small></div>
    <output id="hud"></output><div id="field"></div><nav id="controls"></nav><p id="radio" aria-live="polite"></p>`;
  $('#pause').hidden = false;
  const checkpoint = profile.boards[id];
  const ui = {
    field: $('#field'), controls: $('#controls'), hud: $('#hud'), buttons, beep,
    say: text => { $('#radio').textContent = text; },
    input: action => game?.input(action)
  };
  const seed = level * 101 + 11;
  game = session({
    create: ctx => (rows ? grid : current.create)({...ctx, ...ui, level, training, mission:current}),
    missionId:id, mode:training?'training':'regular', seed,
    attemptId:checkpoint?.attemptId || Array.from(crypto.getRandomValues(new Uint32Array(2))).join('-'),
    snapshot:checkpoint?.snapshot, elapsed:checkpoint?.elapsed,
    onEvent(e) {
      if (e.type==='cue' && rows) game.save();
      if (e.type==='checkpoint') {
        profile.boards[id] = { attemptId:e.attemptId, snapshot:e.payload.snapshot, elapsed:e.elapsed };
        save();
      }
      if (e.type!=='result') return;
      const win = e.payload.outcome === 'win';
      const first = win && !Object.keys(profile.wins).length;
      delete profile.boards[id];
      if (win) profile.wins[id] = profile.wins[id]==='regular' || (!training && !e.payload.aids.length) ? 'regular':'help';
      save(); beep(win?880:160,.35);
      $('#pause').hidden = true;
      const detail = e.payload.metrics.summary || '';
      const line = win ? (first?'★ Funkenjäger freigeschaltet! Zentrale an alle Teams. Das erste Licht brennt!':'E.L.E.V.E.N. // Mein Toaster wird mich auslachen!') :
        'E.L.E.V.E.N. // Noch eine Runde? Ich räume die Krümel weg.';
      modal(win?'Sieg!':'Abgefangen',detail+' '+line, [
        [win?'Zentrale':'Nochmal',win?hub:restart],
        [win?'Nochmal':'Zentrale',win?restart:hub],
        ...(!win && !training ? [['Training',()=>launch(true)]]:[])
      ]);
    }
  });
  game.start();
}
$('#home').onclick = () => game?.state==='running' ? pause() : hub();
$('#pause').onclick = pause;
window.addEventListener('blur',pause);
window.addEventListener('pagehide',pause);
document.addEventListener('visibilitychange',()=> { if(document.hidden) pause(); });
document.addEventListener('keydown',e=> {
  if (e.key==='Escape' && !dialog.open) pause();
});
sound(); save(); hub();
