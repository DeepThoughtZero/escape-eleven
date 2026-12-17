import { session, storeFor } from './runtime.js';
import { pulse, validSnapshot } from '../games/pulse.js';

const byId = id => document.getElementById(id);
const run = byId('run'), save = byId('save'), close = byId('close');
const store = storeFor();
const missionId = 'probe.pulse';
const seed = 4;
const saved = store.read();
let checkpoint = saved?.missionId === missionId && saved.seed === seed &&
  typeof saved.attemptId === 'string' && saved.attemptId && saved.mode === 'regular' &&
  Number.isSafeInteger(saved.elapsed) && saved.elapsed >= 0 &&
  validSnapshot(saved.payload?.snapshot) ? saved : null;
let game;
const pads = Array.from({length:9}, (_, index) => {
  const button = document.createElement('button');
  button.textContent = index + 1;
  button.addEventListener('click', () => game?.input(index));
  byId('board').append(button);
  return button;
});
const lights = Array.from({length:6}, () => byId('meter').appendChild(document.createElement('i')));
function draw({ step = 0, errors = 0, active } = {}) {
  lights.forEach((light, i) => light.classList.toggle('on', i < step));
  pads.forEach((pad, i) => {
    pad.classList.toggle('active', i === active);
    pad.setAttribute('aria-label', 'Kontakt ' + (i + 1) + (i === active ? ' aktiv' : ''));
  });
  byId('score').textContent = step + ' / 6';
  byId('errors').textContent = errors + ' Fehler';
}
function time(ms) { byId('time').textContent = (ms / 1000).toFixed(1).replace('.', ',') + ' s'; }
function status(text) {
  byId('status').textContent = store.local ? text : 'Nur für diese Sitzung';
}
function controls() {
  const state = game?.state;
  const running = state === 'running';
  run.textContent = running ? 'Pause' : state === 'paused' ? 'Weiter' :
    checkpoint ? 'Laden' : state === 'finished' ? 'Nochmal' : 'Start';
  save.disabled = !running && state !== 'paused';
  close.disabled = !game;
  pads.forEach(pad => pad.disabled = !running);
}
function report(event) {
  const {type, payload} = event;
  if (type === 'cue') {
    draw(payload.data);
    byId('message').textContent = 'Tippe auf Kontakt ' + (payload.data.active + 1) + ' oder drücke die passende Zahl.';
  }
  if (type === 'pause') byId('message').textContent = 'Pause. Deine Zeit steht still.';
  if (type === 'checkpoint') {
    checkpoint = event;
    store.write(event);
    status('Gespeichert · ' + payload.snapshot.step + ' / 6');
  }
  if (type === 'result') {
    checkpoint = null;
    store.write(event);
    draw(payload.metrics);
    byId('message').textContent = 'Signal stabil. Alle sechs Kontakte sind online!';
    status('Ergebnis gespeichert');
    run.focus();
  }
  time(event.elapsed);
  controls();
}
function pause() {
  if (game?.state === 'running') {
    game.pause();
    game.save();
  }
}
run.onclick = () => {
  if (game?.state === 'running') return pause();
  if (game?.state === 'paused') return game.resume();
  game?.close();
  game = session({ create: pulse, missionId, seed, onEvent: report,
    attemptId: checkpoint?.attemptId ?? crypto.randomUUID(),
    snapshot: checkpoint?.payload.snapshot, elapsed: checkpoint?.elapsed });
  game.start();
  game.save();
};
save.onclick = () => game.save();
close.onclick = () => {
  game.save();
  game.close();
  game = null;
  draw(checkpoint?.payload.snapshot);
  time(checkpoint?.elapsed ?? 0);
  byId('message').textContent = checkpoint ? 'Test geschlossen. Lade den letzten Stand.' : 'Bereit für einen neuen Test.';
  controls();
  run.focus();
};
document.addEventListener('keydown', e => {
  if (e.repeat || e.altKey || e.ctrlKey || e.metaKey) return;
  if (/^[1-9]$/.test(e.key)) game?.input(Number(e.key) - 1);
  if (e.key === 'Escape') pause();
});
window.addEventListener('blur', pause);
window.addEventListener('pagehide', pause);
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
setInterval(() => { if (game?.state === 'running') time(game.clock()); }, 100);
draw(checkpoint?.payload.snapshot);
time(checkpoint?.elapsed ?? 0);
status(checkpoint ? 'Spielstand gefunden' : 'Test bereit');
controls();
