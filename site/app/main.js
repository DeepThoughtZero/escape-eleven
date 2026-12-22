import { project, caption, speaker, music, voice, silence, sfx } from './media.js';
import { session } from './runtime.js';
import { city } from './city.js';
import { openSlot, parse } from './profiles.js';
import { fresh, progress, tasks, settle, awards, week, weekDate, series, score, code, decode, describe, finale } from './campaign.js';
import { levels } from './register.js';
import { grid } from '../games/grid.js';
import { rotation } from './rotation.js';
import { exchange } from './dispatch.js';
import { lines, chiefLines } from '../content/lines.js';
import { film, swap, release, lowData, air, confetti, takeover, abort, rivals, buzz, heroes, calm } from './spectacle.js';

const BUILD = 'v26 · 2026-12-22 10:55';
const $ = s => document.querySelector(s);
const stage = $('#stage'), dialog = $('#modal');
const teams = [
  ['CODE RED','CR-01','#ff393f','Thermal-Visor'],
  ['SUBZERO','SZ-02','#00baff','Cryo-Spiegel'],
  ['MATRIX RUNNERS','MR-03','#00f58a','Matrix-Schieber']
];
const mottos = ['Volle Kraft. Kein Zurück.', 'Eiskalt. Glasklar.', 'Wir lesen den Code.'];
const ranks = ['Neuling', 'Kabelkenner', 'Lichtbringer', 'Codeknacker', 'Signaljäger', 'Nachtläufer',
  'Netzmeister', 'Sturmbrecher', 'Schattenprofi', 'Kernhacker', 'Eleven-Schreck', 'Stadtlegende'];
const symbols = ['⚡','◆','✦'];
const slots = symbols.map((_, i) => openSlot(i));
const radios = slots.map((_, i) => rotation(i));
const pick = id => radios[slot].pick(id);
let slot = 0;
try { slot = Number(localStorage.getItem('escape-eleven:active')) || 0; } catch {}
if (!slots[slot]) slot = 0;
let profile = slots[slot].profile, workshop = false, device = 'Touch';
const sessionLosses = Object.create(null);
const heard = new Set();

const pending = () => location.hash.slice(1);
function status() { $('#storage').textContent = slots[slot].status; }
function update(fn, replace = false) {
  Promise.resolve(slots[slot].update(fn, replace)).then(status);
  status();
}
function setting(key, value) { update(p => { p[key] = value; }); }
function toggleFx(key, optIn = false) {
  update(p => {
    const cur = optIn ? p.fx?.[key] === true : p.fx?.[key] !== false;
    p.fx = { ...(p.fx || {}), [key]: !cur };
  });
}
function activeFx() {
  const list = awards(profile);
  const on = (idx, key, optIn = false) => !!(list[idx]?.done && (optIn ? profile.fx?.[key] === true : profile.fx?.[key] !== false));
  return {
    comet: on(2, 'comet'),
    ice: on(3, 'ice'),
    wire: on(4, 'wire', true),
    torch: on(5, 'torch', true),
    chip: on(6, 'chip'),
    theme: on(7, 'theme'),
    stamp: on(8, 'stamp'),
    day: on(10, 'day')
  };
}

document.addEventListener('keydown', () => device = 'Tastatur', true);
document.addEventListener('pointerdown', e => device = e.pointerType === 'mouse' ? 'Maus' : 'Touch', true);

let current, game, context, roundSpoke = false, waitingWorker = null, updatingWorker = false, swReg = null;
function activateUpdate(worker) {
  if (!worker) return false;
  waitingWorker = worker;
  updatingWorker = true;
  worker.postMessage({ type: 'SKIP_WAITING' });
  return true;
}
function markUpdateReady() {
  const coverBtn = $('#check-update');
  if (coverBtn) {
    coverBtn.hidden = false;
    coverBtn.textContent = '↻ Neue Version laden';
    coverBtn.classList.add('update-ready');
  }
  const tag = $('.build-tag');
  if (tag) tag.textContent = 'Version ' + BUILD + ' · Neue Version verfügbar!';
}
function showUpdatePrompt() {
  if (!waitingWorker) return;
  markUpdateReady();
  if (game?.state === 'running' || $('#sw-update')) return;
  const b = document.createElement('button');
  b.id = 'sw-update';
  b.className = 'update-ready';
  b.textContent = '↻ Update';
  b.ariaLabel = 'Neue Version verfügbar – jetzt laden';
  b.title = 'Neue Version verfügbar – jetzt laden';
  b.onclick = () => activateUpdate(waitingWorker);
  $('#storage').after(b);
}
async function checkUpdate(btn, onStatus) {
  const report = msg => {
    if (btn) btn.textContent = msg;
    onStatus?.(msg);
  };
  if (waitingWorker) {
    report('Lade Update …');
    activateUpdate(waitingWorker);
    return;
  }
  if (!('serviceWorker' in navigator) || !location.protocol.startsWith('http')) {
    location.reload();
    return;
  }
  if (btn) btn.disabled = true;
  report('Prüfe …');
  try {
    const reg = swReg || await navigator.serviceWorker.getRegistration();
    if (!reg) { location.reload(); return; }
    swReg = reg;
    await reg.update();
    if (reg.waiting) {
      report('Lade Update …');
      activateUpdate(reg.waiting);
      return;
    }
    const inst = reg.installing;
    if (inst) {
      report('Lade Update …');
      inst.addEventListener('statechange', () => {
        if (inst.state === 'installed') activateUpdate(inst);
      });
      return;
    }
    report('✓ Bereits auf der neuesten Version.');
  } catch {
    report('Offline – Update-Prüfung nicht möglich.');
  }
  if (btn) {
    btn.disabled = false;
  }
}
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('./sw.js', { scope: './', updateViaCache: 'none' }).then(reg => {
    swReg = reg;
    if (reg.waiting) { waitingWorker = reg.waiting; showUpdatePrompt(); }
    reg.addEventListener('updatefound', () => {
      const next = reg.installing;
      next?.addEventListener('statechange', () => {
        if (next.state === 'installed' && navigator.serviceWorker.controller) {
          waitingWorker = next;
          showUpdatePrompt();
        }
      });
    });
  }).catch(() => {});
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (updatingWorker && game?.state !== 'running') { updatingWorker = false; location.reload(); }
  });
}
const voiceOn = () => profile.sound && profile.voice !== false;
const sfxOn = () => profile.sound && profile.sfx !== false;
function playSfx(name, param) { sfx(context, sfxOn(), name, param); }

function mix() {
  const enabled = profile.sound && profile.music !== false;
  $('#music').textContent = profile.music === false ? '♫ Aus' : '♫ Musik';
  $('#music').ariaPressed = String(profile.music !== false);
  const inFinal = $('.twelve') || $('.ending-hero') || current?.kind === 'final';
  const mode = enabled && game?.state !== 'paused'
    ? (inFinal ? 'final' : game?.state === 'running' ? (current.rows ? 'net' : 'game') : 'menu')
    : null;
  const voices = $('.twelve') || $('.ending-hero') ? 3 : current?.kind === 'final' ? (current.i + 1) : 3;
  music(context, mode, { team: profile.team ?? 0, voices, teamTheme: activeFx().theme });
}
$('#music').onclick = () => { setting('music', profile.music === false); mix(); };

function beep(f = 460, length = .1) {
  if (!sfxOn() || !context || document.hidden) return;
  const osc = context.createOscillator(), gain = context.createGain();
  osc.frequency.value = f;
  osc.connect(gain).connect(context.destination);
  gain.gain.setValueAtTime(.065, context.currentTime);
  gain.gain.exponentialRampToValueAtTime(.001, context.currentTime + length);
  osc.start(); osc.stop(context.currentTime + length);
}

function sound() {
  $('#sound').textContent = profile.sound ? '◖)) Ton an' : '◖× Ton aus';
  if (!profile.sound) { silence(); context?.suspend(); }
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
  setting('sound', !profile.sound);
  sound(); unlock(); playSfx('click');
};

const fsBtn = $('#fullscreen');
const fsSupported = () => !!(
  (document.fullscreenEnabled ?? document.webkitFullscreenEnabled) &&
  (document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen)
);
const fsActive = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
function renderFullscreen() {
  if (!fsBtn) return;
  const supported = fsSupported();
  fsBtn.hidden = !supported;
  if (!supported) return;
  const active = fsActive();
  fsBtn.classList.toggle('active', active);
  fsBtn.ariaPressed = String(active);
  fsBtn.ariaLabel = active ? 'Vollbild deaktivieren' : 'Vollbild aktivieren';
  fsBtn.title = fsBtn.ariaLabel;
  fsBtn.innerHTML = active ? '✕ <span>Vollbild aus</span>' : '⛶ <span>Vollbild</span>';
}
function enterFullscreen() {
  if (!fsSupported() || fsActive()) return;
  const el = document.documentElement;
  const req = el.requestFullscreen || el.webkitRequestFullscreen;
  try {
    const res = req.call(el);
    if (res && typeof res.catch === 'function') res.catch(() => {});
  } catch {}
}
function exitFullscreen() {
  if (!fsActive()) return;
  const exit = document.exitFullscreen || document.webkitExitFullscreen;
  if (!exit) return;
  try {
    const res = exit.call(document);
    if (res && typeof res.catch === 'function') res.catch(() => {});
  } catch {}
}
function toggleFullscreen() {
  if (fsActive()) exitFullscreen();
  else enterFullscreen();
}
if (fsBtn) {
  fsBtn.onclick = () => { toggleFullscreen(); playSfx('click'); };
  document.addEventListener('fullscreenchange', renderFullscreen);
  document.addEventListener('webkitfullscreenchange', renderFullscreen);
  renderFullscreen();
}

function buttons(parent, items) {
  for (const [label, action] of items) {
    const b = document.createElement('button');
    b.textContent = label;
    b.onclick = action;
    parent.append(b);
  }
}

function modal(title, text, items) {
  release(dialog);
  dialog.className = '';
  dialog.innerHTML = '<h2></h2><p></p><nav></nav>';
  dialog.querySelector('h2').textContent = title;
  const p = dialog.querySelector('p');
  p.textContent = text;
  p.hidden = !text;
  buttons(dialog.querySelector('nav'), items.map(([name, fn]) => [name, () => {
    const dispatch = dialog.querySelector('.dispatch');
    if (dispatch) {
      silence();
      dispatch.querySelector('video')?.pause();
      dispatch.remove();
    }
    release(dialog);
    dialog.close(); fn();
  }]));
  dialog.showModal();
}
dialog.oncancel = e => { e.preventDefault(); };

// The team hologram has its own column on large screens and floats over the skyline elsewhere.
const roomy = matchMedia('(min-width:1000px) and (min-height:600px)');
function seatAgent() {
  const agent = $('.hub .agent');
  if (!agent) return;
  const reel = agent.querySelector('video');
  (roomy.matches ? stage : $('.hub .sky')).prepend(agent);
  if (reel && !calm()) reel.play().catch(() => {});
}
roomy.addEventListener('change', seatAgent);

function hero(name, { once = false, poster = '' } = {}) {
  const box = document.createElement('div');
  box.className = 'hero' + (poster ? '' : ' art');
  if (poster) box.style.backgroundImage = `url('./assets/show/${poster}.webp')`;
  dialog.prepend(box);
  film(box, name, { once });
  return box;
}

function cleanup() {
  silence();
  abort();
  release();
  lowData(profile.lowData);
  game?.save(); game?.close(); game = null;
  dialog.close();
  mix();
  $('#pause').hidden = true;
  if (waitingWorker) showUpdatePrompt();
  stage.className = '';
  stage.replaceChildren();
}

function theme(i) {
  document.documentElement.style.setProperty('--accent', teams[i][2]);
}

function cover() {
  cleanup();
  const fx = activeFx();
  stage.className = 'cover panel' + (fx.day ? ' daylight' : '');
  const isNew = profile.team == null;
  theme(profile.team ?? 0);
  air(profile.team ?? 0);
  stage.innerHTML = `<div class="cinema"></div>${isNew ? '' : `<div class="holo"><img alt="" src="./assets/show/${heroes[profile.team]}.webp"></div>`}<div class="cover-title">
    <small>OPERATION // NACHSCHLAG${isNew ? ' · KUCHENVERLUST 12 %' : ''}</small>
    <h1>Escape <i data-text="Eleven">Eleven</i></h1><h2>Die Revanche</h2>
    <button id="enter">${isNew ? 'Funk starten' : 'Weiterspielen'} <span>▶</span></button>
    <div class="cover-actions">
      ${isNew && profile.sound ? '<button id="silent" class="ghost">Leise spielen</button>' : ''}
      <button id="slots">${symbols[slot]} Profil ${slot + 1} ⇄</button>
      <button id="check-update" class="update-ready" aria-label="Neue Version laden"${waitingWorker ? '' : ' hidden'}>↻ Neue Version laden</button>
    </div>
    <div class="build-tag">Version ${BUILD}${waitingWorker ? ' · Neue Version verfügbar!' : ''}</div></div>`;
  project($('.cinema'), { day: fx.day, lowData: !!profile.lowData });
  if (!isNew && roomy.matches) film($('.holo'), heroes[profile.team], { after: $('.holo img') });
  $('#slots').onclick = () => profiles(cover);
  $('#check-update').onclick = e => checkUpdate(e.currentTarget);
  const start = () => {
    if (profile.team == null) welcome();
    else {
      if (pending()) return guest(pending());
      const openBoardId = Object.keys(profile.boards)[0];
      const openTask = openBoardId && tasks.find(t => t.id === openBoardId && t.level <= progress(profile).level);
      hub({ returning: true });
      const id = pick(openTask ? 'resume' : 'back');
      const prefix = openTask ? openTask.name + ' · L' + openTask.level + ' · ' : '';
      announce(id, prefix);
    }
  };
  $('#enter').onclick = () => {
    enterFullscreen();
    start();
  };
  const silentBtn = $('#silent');
  if (silentBtn) {
    silentBtn.onclick = () => {
      setting('sound', false);
      sound();
      start();
    };
  }
}

function welcome() {
  cleanup(); theme(0);
  const hello = pick('hello');
  const chief = hello.replace('hello', 'chief');
  stage.className = 'welcome panel';
  stage.innerHTML = `<div class="sky"></div>
    <div class="brief"><small>FUNK // E.L.E.V.E.N.</small>
    <p data-clip="${hello}">${lines[hello]}</p>
    <strong data-clip="${chief}">${caption(chief)}</strong><h2>Wähle dein Team</h2></div><nav class="teams"></nav>`;
  project($('.sky'), { eye: true, lowData: !!profile.lowData });
  air(0);
  voice(voiceOn(), [hello, chief], {
    onLine(id) {
      stage.querySelectorAll('[data-clip]').forEach(el => el.classList.toggle('speaking', el.dataset.clip === id));
    },
    onDone() {
      stage.querySelectorAll('[data-clip]').forEach(el => el.classList.remove('speaking'));
    }
  });
  teams.forEach(([name, token, color, tool], i) => {
    const b = document.createElement('button');
    b.style.setProperty('--accent', color);
    b.innerHTML = `<img alt="" src="./assets/show/${['red','blue','green'][i]}.webp"><i class="scan"></i><small>${token}</small><b>${name}</b><span>${mottos[i]}</span><span class="tool">${tool}</span>`;
    b.style.setProperty('--i', i);
    b.onpointerenter = b.onfocus = () => air(i);
    b.onclick = () => {
      setting('team', i);
      theme(i);
      silence();
      playSfx('slam');
      buzz([30, 40, 90]);
      takeover({
        name: heroes[i] + '-go', poster: heroes[i], color, kicker: token + ' // Agent verbunden', title: name, line: mottos[i],
        done: () => pending() ? guest(pending()) : orders()
      });
    };
    $('.teams').append(b);
    film(b, heroes[i], { after: b.querySelector('img') });
  });
  $('.teams button').focus();
}

function teamBoards(level) {
  const boards = tasks.filter(t => t.level === level && t.rows);
  return [...boards.slice(profile.team), ...boards.slice(0, profile.team)];
}

function nextBoard(plans) {
  return plans.find(t => profile.boards[t.id]) || plans.find(t => !profile.wins[t.id]) || plans[0];
}

const shortRun = [
  () => teamBoards(1)[0],
  () => tasks.find(t => t.id === 'echo-1'),
  () => tasks.find(t => t.id === 'quick-1')
];
function shortStep(i) {
  workshop = false;
  setting('level', 1);
  current = { ...shortRun[i](), short: i + 1 };
  if (i === 0) launch();
  else explain();
}

function orders() {
  workshop = false;
  hub({ returning: true });
  const run = shortRun.map(task => task());
  const missing = run.findIndex(t => !profile.wins[t.id]);
  modal('Kurze Revanche', 'Bring das Mini-Netz zum Leuchten. Dann knacke das Code-Echo und besiege Eleven beim Schnellziehen.', [
    [missing > 0 ? 'Weiter mit ' + run[missing].name : 'Ersten Auftrag spielen', () => shortStep(Math.max(0, missing))],
    ['Alle Missionen', campaign]
  ]);
  dialog.className = 'orders';
}

function announce(id, prefix = '') {
  const note = document.createElement('aside');
  note.textContent = prefix + caption(id);
  $('.sky').append(note);
  voice(voiceOn(), id);
  setTimeout(() => note.remove(), 8500);
}

function hub({ returning = false } = {}) {
  cleanup();
  if (!teams[profile.team]) return welcome();
  theme(profile.team);
  const fx = activeFx();
  const stats = progress(profile);
  const ceiling = workshop ? stats.workshop : stats.level;
  const level = Math.min(profile.level, ceiling);
  const plans = teamBoards(level);
  const board = nextBoard(plans);
  const solved = plans.filter(t => profile.wins[t.id]).length;
  const n = workshop ? solved : stats.counts[level - 1];
  const title = workshop ? 'Werkstatt' : 'Level';
  const goal = workshop ? 2 : 7;
  const rank = n < goal ? n + '/' + goal + (workshop ? ' Netze' : ' Siege') :
    n + (workshop ? '/3 Netze' : '/11 Gold');
  stage.className = 'hub panel';
  stage.innerHTML = `<div class="sky${fx.torch ? ' torch-sky' : ''}">${city(stats.total, fx.wire)}
    ${fx.stamp ? '<span class="stamp" aria-label="Auszeichnung Schwerer als die Feier">SCHWERER ALS DIE FEIER</span>' : ''}
    <div class="meter">${workshop ? stats.nets + '/36 Netze' : stats.total + '/132 Siege · ' + stats.gold + ' Gold'}</div></div>
    <div class="row"><button id="team">${teams[profile.team][0]} ⇄</button>
    <button id="map">▦ Karte</button><button id="menu">☰ Menü</button></div>
    <div class="row"><h2>${title} ${level}</h2><span class="rank">${rank}</span></div>
    <div class="xp" aria-hidden="true">${Array.from({ length: workshop ? 3 : 11 }, (_, i) =>
      `<i class="${i < n ? 'on' : ''}${i === goal - 1 ? ' gate' : ''}" style="--i:${i}"></i>`).join('')}</div>
    <nav class="missions"></nav>`;
  const agent = document.createElement('div');
  agent.className = 'agent';
  agent.setAttribute('aria-hidden', 'true');
  agent.innerHTML = `<img alt="" src="./assets/show/${heroes[profile.team]}.webp"><div><small>${teams[profile.team][1]}</small>
    <b>${teams[profile.team][0]}</b><span>Rang: ${ranks[Math.min(12, stats.level) - 1]}</span></div>`;
  stage.prepend(agent);
  film(agent, heroes[profile.team], { after: agent.firstChild });
  air(profile.team);
  const skyEl = $('.sky');
  project(skyEl, { day: fx.day, lowData: !!profile.lowData });
  if (fx.torch) {
    const aim = e => {
      const r = skyEl.getBoundingClientRect();
      skyEl.style.setProperty('--tx', (e.clientX - r.left) + 'px');
      skyEl.style.setProperty('--ty', (e.clientY - r.top) + 'px');
    };
    skyEl.onpointermove = skyEl.onpointerdown = aim;
  }
  seatAgent();
  $('#team').onclick = welcome;
  $('#map').onclick = () => map();
  $('#menu').onclick = menu;
  const missions = workshop ? plans : [board, ...tasks.filter(t => t.level === level && !t.rows)];
  for (const t of missions) {
    const b = document.createElement('button');
    b.dataset.id = t.id;
    b.style.setProperty('--pos', (t.art % 3) * 50 + '% ' + Math.floor(t.art / 3) * 50 + '%');
    const won = profile.wins[t.id];
    const grouped = t.rows && !workshop;
    const label = grouped ? 'Schrauben&shy;brett' : t.name;
    const status = grouped ? solved + '/3' : won === 'help' ? '＋' : won ? '✓' : '›';
    if (grouped ? solved === plans.length : won) b.className = 'won';
    b.innerHTML = `<em aria-hidden="true" data-film="game${t.art}"></em>${label}<span>${profile.boards[t.id] ? '↻ ' : ''}${status}</span>`;
    if (grouped) {
      b.classList.add('team-board');
      const badge = document.createElement('small');
      badge.textContent = teams[profile.team][0];
      b.querySelector('span').before(badge);
    }
    b.onclick = () => choose(t);
    $('.missions').append(b);
  }
  const next = level < 12 && level + 1 <= ceiling;
  if (next) buttons($('.missions'), [['Weiter → ' + (level + 1), () => go(level + 1)]]);
  else if (workshop) buttons($('.missions'), [['Zur Kampagne', campaign]]);
  else if (stats.level > 12) buttons($('.missions'), [['ϟ Finale', endgame]]);

  spotlight();
  $('.missions button').focus({ preventScroll: true });

  // Chapter radio moment for Level 11 (once per session, never over existing voice)
  if (!returning && !workshop && level === 11 && !heard.has(slot)) {
    heard.add(slot);
    announce(pick('level11'));
  }
}

// One shared film visits the mission tiles in turn. Pointer and focus pick the tile directly.
function spotlight() {
  const tiles = [...stage.querySelectorAll('.missions em')];
  let i = 0, held = false;
  const reel = film(tiles[0], tiles[0].dataset.film);
  const show = n => {
    i = n;
    swap(reel, tiles[n].dataset.film, tiles[n]);
  };
  tiles.forEach((em, n) => {
    const b = em.parentNode;
    b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { held = true; show(n); } });
    b.addEventListener('pointerleave', () => { held = false; });
    b.addEventListener('focus', () => show(n));
  });
  const timer = setInterval(() => {
    if (!reel.isConnected) clearInterval(timer);
    else if (!held && !calm() && !document.hidden && !dialog.open) show((i + 1) % tiles.length);
  }, 3400);
}

function go(l) { setting('level', l); hub(); }
function campaign() {
  workshop = false;
  go(Math.min(progress(profile).level, 12));
}
function openWorkshop() { workshop = true; hub(); }
function choose(t) {
  current = { ...t };
  if (t.kind === 'final') theme(t.i);
  if (t.rows && (!t.kind || t.kind === 'final') && profile.boards[t.id]) return launch();
  explain();
}

function transmit(tracks) {
  const box = document.createElement('section');
  box.className = 'dispatch';
  box.innerHTML = `<div class="feed" aria-hidden="true">
    <svg viewBox="0 0 220 100" fill="currentColor">
      <path d="M5 26h60l6 10H16zm17 16h52l6 10H33zm17 16h44l6 10H50z
               M215 26h-60l-6 10h55zm-17 16h-52l-6 10h47zm-17 16h-44l-6 10h39z"/>
      <path d="M110 5l43 16-10 46-33 27-33-27-10-46Z" fill="#041a27" stroke="currentColor" stroke-width="4"/>
      <path d="M110 19l9 19 21 2-16 14 5 21-19-11-19 11 5-21-16-14 21-2z"/>
    </svg>
    <div class="signal">${'<i></i>'.repeat(13)}</div></div>`;
  const feed = box.firstElementChild;
  const rows = tracks.map(id => {
    const row = document.createElement('div');
    row.className = 'transmission' + (chiefLines.has(id) ? ' crew' : '');
    const name = document.createElement('strong');
    name.textContent = chiefLines.has(id) ? 'Crew-Chef' : speaker(id);
    row.append(name, ' ', lines[id]);
    box.append(row);
    return row;
  });
  dialog.querySelector('nav').before(box);
  function tune(id) {
    const flight = chiefLines.has(id);
    feed.classList.toggle('flight', flight);
    project(feed, { flight, eye: !flight, lowData: profile.lowData });
    rows.forEach((row, i) => row.classList.toggle('live', tracks[i] === id));
  }
  tune(tracks[0]);
  if (!voiceOn()) return;
  voice(true, tracks, {
    onLine(id) {
      if (id !== tracks[0]) tune(id);
      playSfx(chiefLines.has(id) ? 'uplink' : 'radio');
      box.classList.add('receiving');
    },
    onDone() { box.classList.remove('receiving'); }
  });
}

function explain() {
  const t = current;
  const prefix = t.short ? 'Kurze Revanche ' + t.short + '/3' : { guest: 'Gastprobe · ohne Wertung', master: 'Meisterserie', week: 'Wochenmission', final: 'Finale' }[t.kind] || 'Auftrag';
  const label = t.short ? prefix : prefix + ' · Level ' + t.level;
  modal(t.name, label + '\n' + t.help(t.level), [
    ['Start', () => launch()],
    ['Zurück', hub]
  ]);
  dialog.className = 'briefing';
  hero('game' + t.art);
  transmit([pick(t.clip)]);
  dialog.style.setProperty('--pos', (t.art % 3) * 50 + '% ' + Math.floor(t.art / 3) * 50 + '%');
}

function victoryPanel(t, stats, clean, detail) {
  const panel = document.createElement('section');
  panel.className = 'victory-panel';
  const add = (parent, tag, text) => {
    const el = document.createElement(tag);
    el.textContent = text;
    parent.append(el);
    return el;
  };
  if (!clean) add(dialog.querySelector('h2'), 'small', 'Mit Hilfe');
  add(panel, 'div', detail[1] || t.name).className = 'result-line';
  if (detail[2]?.startsWith('★')) add(panel, 'div', detail[2]).className = 'award-line';

  function bar(parent, label, value, max) {
    const row = add(parent, 'div', '');
    row.className = 'victory-meter';
    add(row, 'strong', label);
    add(row, 'b', value + '/' + max);
    const track = add(row, 'div', '');
    track.setAttribute('role', 'progressbar');
    track.setAttribute('aria-label', label);
    track.setAttribute('aria-valuenow', value);
    track.setAttribute('aria-valuemax', max);
    for (let i = 0; i < max; i++) {
      const segment = add(track, 'i', '');
      if (i < value) {
        segment.className = 'on';
        segment.style.animationDelay = i * 55 + 'ms';
      }
    }
  }

  if (t.short) {
    bar(panel, 'Kurze Revanche', t.short, shortRun.length);
  } else if (workshop) {
    const level = Math.min(12, stats.workshop);
    const won = tasks.filter(x => x.level === level && x.rows && profile.wins[x.id]).length;
    bar(panel, 'Werkstatt · L' + level, Math.min(2, won), 2);
    if (stats.workshop > 12) add(panel, 'span', 'Alle Netzstufen offen!');
  } else if (stats.level > 12) {
    bar(panel, 'Finale bereit!', 12, 12);
  } else {
    const level = stats.level;
    const target = level === 12 ? 'Finale' : 'Level ' + (level + 1);
    bar(panel, 'Level ' + level + ' → ' + target, stats.counts[level-1], 7);
  }

  const details = add(panel, 'details', '');
  add(details, 'summary', 'Ergebnisdetails');
  const text = dialog.querySelector('p');
  text.replaceWith(panel);
  if (!clean) text.prepend('Mit Hilfe · kein Rekord oder Vergleich\n');
  details.append(text);
}

function pause() {
  if (game?.state !== 'running') return;
  game.pause(); game.save(); silence(); mix();
  modal('Pause', current.help(current.level), [
    ['Weiter', () => { game.resume(); mix(); }], ['Neustart', () => restart()], ['Zentrale', hub]
  ]);
}

function restart() {
  cleanup();
  const { id, kind, rows } = current;
  if (rows && (!kind || kind === 'final')) update(p => { delete p.boards[id]; });
  launch();
}

function launch() {
  cleanup();
  roundSpoke = false;
  const { id, level, rows, name } = current;
  stage.className = 'play panel';
  stage.dataset.arena = rows ? 'net' : current.clip;
  stage.innerHTML = `<div class="row"><h2>${name}</h2><small>${current.short ? current.short + '/3' : 'LV ' + level}</small></div>
    <output id="hud"></output><div id="field"></div><nav id="controls"></nav><p id="radio" aria-live="polite"></p>`;
  $('#pause').hidden = false;
  const t = current, persist = rows && (!t.kind || t.kind === 'final');
  const checkpoint = persist ? profile.boards[id] : null;
  const ui = {
    field: $('#field'), controls: $('#controls'), hud: $('#hud'), buttons, beep, playSfx,
    fx: activeFx(),
    say: text => { $('#radio').textContent = text; },
    input: action => game?.input(action)
  };
  const seed = t.seed ?? (rows ? 0 : level * 101 + 11);
  game = session({
    create: ctx => (rows ? grid : current.create)({ ...ctx, ...ui, level, mission: current }),
    missionId: id, mode: t.kind === 'guest' ? 'guest' : 'regular', seed,
    attemptId: checkpoint?.attemptId || Array.from(crypto.getRandomValues(new Uint32Array(2))).join('-'),
    snapshot: checkpoint?.snapshot, elapsed: checkpoint?.elapsed,
    onEvent(e) {
      if (e.type === 'cue' && e.payload.name === 'island' && !roundSpoke) {
        roundSpoke = true;
        const line = pick('island');
        voice(voiceOn(), line);
        $('#radio').textContent = caption(line);
      }
      if (e.type === 'cue' && persist) game.save();
      if (e.type === 'checkpoint' && persist) {
        const copy = structuredClone({ attemptId: e.attemptId, snapshot: e.payload.snapshot, elapsed: e.elapsed });
        update(p => { if (!p.attempts.includes(e.attemptId)) p.boards[id] = copy; });
      }
      if (e.type !== 'result') return;
      const win = e.payload.outcome === 'win';
      const previous = awards(profile), before = progress(profile);
      if (t.kind !== 'guest') update(p => {
        if (persist) delete p.boards[id];
        settle(p, t, e);
      });
      const losses = sessionLosses[id] || 0;
      if (win) sessionLosses[id] = 0;
      else sessionLosses[id] = (sessionLosses[id] || 0) + 1;
      playSfx(win ? 'win' : 'loss');
      $('#pause').hidden = true;
      const stats = progress(profile);
      const tracks = exchange(t, { win, losses, before, stats, hits: e.payload.metrics.hits });
      mix();
      const earned = awards(profile).filter((a, i) => a.done && !previous[i].done);
      const detail = [t.name + ' · L' + level + ' · ' + device, e.payload.metrics.summary];
      if (earned.length) detail.push('★ ' + earned.map(a => a.name).join(' · '));
      const clean = win && !e.payload.aids.length;
      const share = clean && (!t.kind || t.kind === 'guest');
      const key = code(t, seed);
      if (share) {
        detail.push(describe(t, score(t, e.payload.metrics, e.elapsed)), key);
        if (!t.kind && profile.records[key]) detail.push('Bestwert · ' + describe(t, profile.records[key]));
      }
      const finishShort = win && t.short === shortRun.length;
      const moreShort = win && t.short && !finishShort;
      if (win && t.kind === 'week' && profile.weeks[t.round] === 7) detail.push('★ Wochenmedaille');
      const next = t.kind === 'master' ? master : t.kind === 'week' ? () => weekly(t.round) : t.kind === 'final' ? endgame : null;
      const goal = workshop ? stats.workshop : stats.level;
      const target = goal > 12 ? level : goal;
      const nextMission = !t.kind && win && !moreShort ?
        (workshop ? [] : tasks.filter(x => x.level === target && !x.rows))
          .concat(teamBoards(target)).find(x => !profile.wins[x.id]) : null;
      modal(finishShort ? 'Revanche gewonnen!' : win ? 'Sieg!' : 'Abgefangen', detail.filter(Boolean).join('\n'), [
        ...(moreShort ? [['Weiter → ' + shortRun[t.short]().name, () => shortStep(t.short)]] : []),
        ...(next ? [[t.kind === 'master' ? 'Serie' : 'Weiter', next]] : []),
        ...(!next || !win && t.kind !== 'master'
          ? [[win ? 'Zentrale' : 'Nochmal', win ? hub : restart],
             ...(nextMission ? [[target === level ? 'Nächster Auftrag' : 'Zu Level ' + target, () => { setting('level', target); choose(nextMission); }]] : []),
             [win ? 'Nochmal' : 'Zentrale', win ? restart : hub]]
          : [['Zentrale', hub]]),
        ...(share ? [['Link', () => link(key)]] : [])
      ]);
      dialog.className = win ? 'victory' : 'loss';
      if (win && t.kind && !clean) dialog.querySelector('p').prepend('Mit Hilfe · kein Rekord oder Vergleich\n');
      if (win && !t.kind) victoryPanel(t, stats, clean, detail);
      hero(win ? 'eye-win' : 'eye-loss', { once: true, poster: 'eye' });
      air(win ? profile.team ?? 0 : null);
      transmit((finishShort ? ['bravo', 'encore'] : tracks).map(pick));
      if (win && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        for (let i = 0; i < 32; i++) {
          const spark = document.createElement('i');
          spark.className = 'shard';
          spark.style.setProperty('--angle', i * 11.25 + 'deg');
          spark.style.setProperty('--range', (125 + i % 5 * 35) + 'px');
          dialog.append(spark);
          spark.onanimationend = () => spark.remove();
        }
      }
      if (!win) return;
      const color = teams[profile.team ?? 0][2];
      confetti([color, '#ffffff', '#ffdc55', color], stats.level > before.level ? 220 : 120);
      buzz([40, 50, 40, 50, 120]);
      if (stats.level > before.level && !t.kind && !workshop) {
        playSfx('slam');
        const name = heroes[profile.team ?? 0];
        takeover({
          host: dialog, name: name + '-go', poster: name, color, kicker: 'Bezirk ' + before.level + ' leuchtet wieder',
          title: stats.level > 12 ? 'Finale!' : 'Level ' + stats.level,
          line: stats.level > 12 ? 'Die ganze Stadt wartet auf euch' : 'Neuer Rang: ' + ranks[stats.level - 1]
        });
      }
    }
  });
  air(null);
  rivals(stage, $('#hud'), profile.team ?? 0);
  game.start(); mix();
  if (!rows) { stage.tabIndex = -1; stage.focus({ preventScroll: true }); }
}

$('#home').onclick = () => game?.state === 'running' ? pause() : hub();
$('#pause').onclick = pause;
window.addEventListener('blur', pause);
window.addEventListener('pagehide', pause);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause();
  else if (game?.state !== 'running') swReg?.update().catch(() => {});
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !dialog.open) pause();
});
// A mouse gently shifts the depth of the scene.
document.addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse' || calm() || game?.state === 'running') return;
  const root = document.documentElement.style;
  root.setProperty('--px', (e.clientX / innerWidth - .5).toFixed(3));
  root.setProperty('--py', (e.clientY / innerHeight - .5).toFixed(3));
}, { passive: true });
sound(); status(); cover();

function menu(note = '') {
  const stats = progress(profile);
  const statusNote = note || (waitingWorker ? 'Neue Version verfügbar!' : '');
  const info = stats.total + '/132 Siege · ' + stats.gold + ' Gold · ' + stats.nets + '/36 Netze\nVersion ' + BUILD + (statusNote ? ' · ' + statusNote : '');
  modal('Einsatzzentrale', info, [
    ['Kampagne', campaign],
    ['Werkstatt', openWorkshop],
    ['Woche', () => weekly()],
    ['Code eingeben', enterCode],
    ['Trophäen', trophies],
    ['Licht an!', endgame],
    ['Meisterserie', master],
    ['Funkarchiv', archive],
    ['Audio & Anzeige', audioMenu],
    ['Profile', () => profiles(hub)],
    ['Kurze Revanche', orders],
    [waitingWorker ? '↻ Neue Version laden' : '↻ Update prüfen', () => {
      menu('Prüfe …');
      checkUpdate(null, msg => {
        const p = dialog.querySelector('p');
        if (dialog.open && p) p.textContent = stats.total + '/132 Siege · ' + stats.gold + ' Gold · ' + stats.nets + '/36 Netze\nVersion ' + BUILD + ' · ' + msg;
      });
    }],
    ['Zurück', hub]
  ]);
}

function map(reveal = false) {
  const stats = progress(profile);
  const limit = workshop ? stats.workshop : stats.level;
  modal(reveal ? 'Licht an!' : workshop ? 'Netzwerkstatt' : 'Stadtplan',
    reveal ? caption('reveal') :
    workshop ? '2 Netze → nächste Werkbank' : '7 Siege → nächstes Level · 11 → Gold',
    [[reveal ? 'Funk empfangen' : 'Zurück', reveal ? ending : hub]]);
  dialog.className = 'atlas';
  const gridEl = document.createElement('div');
  gridEl.className = 'districts';
  dialog.querySelector('nav').before(gridEl);
  levels.forEach((l, i) => {
    const b = document.createElement('button');
    const n = stats.counts[i];
    b.disabled = reveal || l > limit;
    b.ariaLabel = 'Level ' + l + ' · ' + n + ' Siege';
    b.innerHTML = '<b>' + String(l).padStart(2, '0') + '</b><span>' + tasks.filter(t => t.level === l)
      .map(t => '<i class="' + (profile.wins[t.id] ? 'on' : '') + '"></i>').join('') + '</span>';
    if (!reveal && l === Math.min(limit, 12)) b.setAttribute('aria-current','step');
    b.className = n === 11 ? 'gold' : n >= 7 ? 'online' : '';
    b.style.setProperty('--i', String(i));
    b.onclick = () => { dialog.close(); go(l); };
    if (reveal) {
      const xy = [[1,2],[2,1],[2,2],[2,3],[2,4],[4,1],[5,1],[6,1],[6,2],[5,3],[4,4],[6,4]][i];
      b.style.gridArea = xy[1] + ' / ' + xy[0];
    }
    gridEl.append(b);
  });
  if (reveal) {
    gridEl.classList.add('twelve');
    playSfx('reveal');
    voice(voiceOn(), 'reveal');
  }
  mix();
}

const trophyRewards = [
  { desc: 'Titel Funkenjäger' },
  { desc: 'Toaster-Aufnahme im Funkarchiv', clip: ['toaster'] },
  { desc: 'Roter Kometenschweif im Pong', fx: 'comet' },
  { desc: 'Eiskristall-Kern in Datenjagd & Balance', fx: 'ice' },
  { desc: 'Grüne Drahtgitter-Stadt', fx: 'wire' },
  { desc: 'Taschenlampenansicht der Stadt', fx: 'torch' },
  { desc: 'Goldener Chip im Brokkoli-Alarm', fx: 'chip' },
  { desc: 'Dreistimmiges Teamthema', fx: 'theme' },
  { desc: 'Stempel „Schwerer als die Feier“', fx: 'stamp' },
  { desc: 'Werkstatt-Abspann im Funkarchiv', clip: ['workshop'] },
  { desc: 'Titelbild bei Tag & Meistermodus', fx: 'day' },
  { desc: 'Geheimer zweiter Schluss', secret: true }
];

function trophies() {
  const raw = awards(profile).map((a, idx) => ({ ...a, idx, ...trophyRewards[idx] }));
  const nextGoal = raw.filter(a => !a.done).sort((a, b) => (b.n / b.max) - (a.n / a.max))[0];
  modal('Trophäen · ' + raw.filter(a => a.done).length + '/12', '', [['Funkarchiv', archive], ['Zurück', menu]]);
  dialog.className = 'trophies';
  const box = document.createElement('div');
  box.className = 'trophy-list';
  if (nextGoal) {
    const nextCard = document.createElement('div');
    nextCard.className = 'trophy-next';
    nextCard.innerHTML = `<small>NÄCHSTES ZIEL</small><b>${nextGoal.name}</b>
      <span>${nextGoal.goal} (${nextGoal.n}/${nextGoal.max})</span>
      <progress value="${nextGoal.n}" max="${nextGoal.max}"></progress>`;
    box.append(nextCard);
  }
  const ordered = [...raw].sort((a, b) => Number(b.done) - Number(a.done));
  for (const a of ordered) {
    const row = document.createElement('div');
    row.className = 'trophy-item' + (a.done ? ' unlocked' : '');
    const info = document.createElement('div');
    info.innerHTML = `<b>${a.done ? '★ ' : '○ '}${a.name}</b><small>${a.goal} · ${a.n}/${a.max}</small><span>${a.desc}</span>`;
    row.append(info);
    if (a.done && a.fx) {
      const optIn = a.fx === 'wire' || a.fx === 'torch';
      const btn = document.createElement('button');
      const isOn = optIn ? profile.fx?.[a.fx] === true : profile.fx?.[a.fx] !== false;
      btn.className = 'chip-toggle' + (isOn ? ' on' : '');
      btn.textContent = isOn ? 'Aktiv' : 'Aus';
      btn.ariaPressed = String(isOn);
      btn.onclick = () => {
        toggleFx(a.fx, optIn);
        playSfx('click');
        mix();
        dialog.close();
        trophies();
      };
      row.append(btn);
    } else if (a.done && a.clip) {
      const btn = document.createElement('button');
      btn.className = 'chip-toggle on';
      btn.textContent = '▶ Funk';
      btn.onclick = () => {
        playSfx('radio');
        voice(voiceOn(), a.clip);
        dialog.querySelector('p').hidden = false;
        dialog.querySelector('p').textContent = caption(a.clip[0]);
      };
      row.append(btn);
    } else if (a.done && a.secret) {
      const btn = document.createElement('button');
      btn.className = 'chip-toggle on';
      btn.textContent = '▶ Schluss';
      btn.onclick = () => { dialog.close(); ending(); };
      row.append(btn);
    }
    box.append(row);
  }
  dialog.querySelector('nav').before(box);
}

function archive() {
  const stats = progress(profile);
  const earned = awards(profile);
  const entries = [
    { title: 'Begrüßung · Operation Nachschlag', unlocked: true, clips: ['hello', 'chief'] },
    { title: 'Erstes Licht brennt', unlocked: stats.total >= 1, hint: 'Erste Mission gewinnen', clips: ['first'] },
    { title: 'Toaster-Training (Geheimaufnahme)', unlocked: earned[1].done, hint: 'Trophäe Krümeljäger', clips: ['toaster'] },
    { title: 'Geburtstagsakte · Einsatzbericht', unlocked: stats.counts[3] >= 1, hint: 'Mission auf Level 4 gewinnen', clips: ['legend'] },
    { title: 'Level 11 · Heimvorteil', unlocked: stats.level >= 11, hint: 'Level 11 freischalten', clips: ['level11'] },
    { title: 'Verstecktes Viertel · Leitung 12', unlocked: stats.level >= 12, hint: 'Level 12 freischalten', clips: ['secret12'] },
    { title: 'Werkstatt-Abspann', unlocked: earned[9].done, hint: 'Alle 36 Netze lösen', clips: ['workshop'] },
    { title: 'Finale · Licht an!', unlocked: profile.stage === 3, hint: 'Finale abschließen', clips: ['reveal', 'outro', { sfx: 'toaster', delay: 550 }, 'encore'] },
    { title: 'Geheimer Schluss · Elevens Geständnis', unlocked: earned[11].done, hint: 'Alle 132 Missionen regulär gewinnen', clips: ['confess', 'keep'] }
  ];
  modal('Funkarchiv', 'Alle freigeschalteten Funksprüche mit vollständigem Text.', [
    ['■ Stopp', () => { silence(); archive(); }],
    ['Zurück', menu]
  ]);
  dialog.className = 'archive';
  const list = document.createElement('div');
  list.className = 'archive-list';
  for (const item of entries) {
    const card = document.createElement('div');
    card.className = 'archive-item' + (item.unlocked ? ' unlocked' : '');
    const textIds = item.clips.filter(c => typeof c === 'string');
    if (!item.unlocked) {
      card.innerHTML = `<b>🔒 ${item.title}</b><small>Freischaltung: ${item.hint}</small>`;
    } else {
      const head = document.createElement('div');
      head.className = 'archive-head';
      head.innerHTML = `<b>${item.title}</b>`;
      const playBtn = document.createElement('button');
      playBtn.className = 'chip-toggle on';
      playBtn.textContent = '▶ Abspielen';
      playBtn.onclick = () => {
        playSfx('radio');
        voice(voiceOn(), item.clips, {
          onCue: playSfx,
          onLine(id) {
            list.querySelectorAll('[data-line]').forEach(el => el.classList.toggle('speaking', el.dataset.line === id));
          },
          onDone() {
            list.querySelectorAll('[data-line]').forEach(el => el.classList.remove('speaking'));
          }
        });
      };
      head.append(playBtn);
      card.append(head);
      for (const id of textIds) {
        const line = document.createElement('span');
        line.dataset.line = id;
        line.className = speaker(id) === 'ZENTRALE' ? 'chief-line' : 'eleven-line';
        line.textContent = caption(id);
        card.append(line);
      }
    }
    list.append(card);
  }
  dialog.querySelector('nav').before(list);
}

function audioMenu() {
  const hasTheme = awards(profile)[7]?.done;
  const rows = [
    ['Gesamtton: ' + (profile.sound ? 'AN' : 'AUS'), () => { setting('sound', !profile.sound); sound(); unlock(); audioMenu(); }],
    ['Funk-Stimmen: ' + (profile.voice !== false ? 'AN' : 'AUS'), () => { setting('voice', profile.voice === false); if (profile.voice === false) silence(); audioMenu(); }],
    ['Musik: ' + (profile.music !== false ? 'AN' : 'AUS'), () => { setting('music', profile.music === false); mix(); audioMenu(); }],
    ['Effekte: ' + (profile.sfx !== false ? 'AN' : 'AUS'), () => { setting('sfx', profile.sfx === false); playSfx('click'); audioMenu(); }],
    ['Datenarmer Modus: ' + (profile.lowData ? 'AN (Standbild)' : 'AUS'), () => { setting('lowData', !profile.lowData); lowData(profile.lowData); audioMenu(); }],
    ...(hasTheme ? [['Teamthema (3-stimmig): ' + (profile.fx?.theme !== false ? 'AN' : 'AUS'), () => { toggleFx('theme'); mix(); audioMenu(); }]] : []),
    ['Zurück', menu]
  ];
  modal('Audio & Anzeige', 'Stimme, Musik und Effekte lassen sich getrennt steuern. Im datenarmen Modus bleiben Filme aus.', rows);
}

function weekly(n = week()) {
  const items = series(profile, n), mask = profile.weeks[n] || 0;
  modal('Wochenarchiv', Object.values(profile.weeks).filter(x => x === 7).length + ' Medaillen · Drei Siege ohne Hilfe\nLevel ' + items[0].level, [
    ...items.map(t => [(mask & (1 << t.i) ? '✓ ' : '') + t.name, () => choose(t)]), ['Zurück', menu]
  ]);
  const select = document.createElement('select');
  select.ariaLabel = 'Woche ab';
  for (let i = week(); i > 0; i--) select.add(new Option((profile.weeks[i] === 7 ? '★ ' : '') + 'Ab ' + weekDate(i), i, false, i === n));
  select.onchange = () => { dialog.close(); weekly(+select.value); };
  dialog.querySelector('nav').before(select);
}

function master() {
  if (profile.stage !== 3) return modal('Meisterserie', 'Schalte zuerst im Finale das Licht ein.', [['Zurück', menu]]);
  const trio = series(profile), t = trio[profile.step];
  modal('Serie ' + profile.series + ' · Rekord ' + profile.best,
    'Dreikampf ' + profile.round + ' · Klasse ' + t.level + '\n' + trio.map(x => (x.i < profile.step ? '✓ ' : x === t ? '▶ ' : '· ') + x.name).join('\n') +
    '\nOhne Hilfe. Eine Niederlage beendet die Serie.', [['Start', () => choose(t)], ['Zurück', menu]]);
}

function endgame() {
  const i = profile.stage;
  if (progress(profile).level <= 12) return modal('Licht an!', 'Gewinne auf jedem Level sieben Missionen.', [['Karte', () => map()]]);
  if (i === 3) { map(true); return; }
  const t = { ...finale[i], kind: 'final', i };
  theme(i);
  const clip = 'final' + (i + 1);
  voice(voiceOn(), clip);
  modal('Finale · ' + (i + 1) + '/3', teams[i][0] + ' // ' + lines[clip], [
    ['Weiter', () => choose(t)], ['Zurück', hub]
  ]);
}

function ending() {
  dialog.replaceChildren();
  const allRegular = awards(profile).at(-1).done;
  const seq = allRegular
    ? ['outro', { sfx: 'toaster', delay: 650 }, 'confess', 'keep']
    : ['outro', { sfx: 'toaster', delay: 650 }, 'encore'];
  modal('Die Zwölf · Licht an!', '', [['Meisterserie', master], ['Zentrale', hub]]);
  dialog.className = 'ending';
  const hero = document.createElement('div');
  hero.className = 'ending-hero';
  hero.innerHTML = `<img alt="Die erleuchtete Stadt bei Sonnenaufgang" src="./assets/show/day.webp">`;
  const transcript = document.createElement('div');
  transcript.className = 'transcript';
  const addLine = (id, cls) => {
    const p = document.createElement('p');
    p.dataset.line = id;
    p.className = cls;
    p.textContent = caption(id);
    transcript.append(p);
  };
  addLine('outro', 'chief-line');
  const stageCue = document.createElement('small');
  stageCue.className = 'stage-cue';
  stageCue.textContent = '— Der Funk klickt. Ein Toaster springt hoch. —';
  transcript.append(stageCue);
  if (allRegular) {
    addLine('confess', 'eleven-line');
    addLine('keep', 'chief-line');
  } else {
    addLine('encore', 'eleven-line');
  }
  dialog.querySelector('nav').before(hero, transcript);
  const sunrise = film(hero, 'dawn', { once: true });
  sunrise.onended = () => { sunrise.loop = true; swap(sunrise, 'day'); };
  confetti(teams.map(t => t[2]).concat('#ffdc55'), 220);
  mix();
  playSfx('radio');
  voice(voiceOn(), seq, {
    onCue: name => {
      playSfx(name);
      if (name === 'toaster') stageCue.classList.add('speaking');
    },
    onLine: id => {
      stageCue.classList.remove('speaking');
      transcript.querySelectorAll('[data-line]').forEach(el => el.classList.toggle('speaking', el.dataset.line === id));
    },
    onDone: () => {
      stageCue.classList.remove('speaking');
      transcript.querySelectorAll('[data-line]').forEach(el => el.classList.remove('speaking'));
    }
  });
}

function enterCode() {
  modal('Gastprobe', 'Ein Code enthält nur die Aufgabe. Gastspiele ändern die Karte nicht.', [
    ['Prüfen', () => guest(input.value)], ['Zurück', menu]
  ]);
  const input = document.createElement('input');
  input.ariaLabel = 'Vergleichscode';
  input.maxLength = 32;
  input.autocomplete = 'off';
  dialog.querySelector('nav').before(input);
  input.focus();
}

function guest(value) {
  history.replaceState(null, '', location.pathname);
  const t = decode(value);
  hub();
  if (t) choose(t);
  else modal('Code ungültig', 'Prüfe Regelversion und Prüfzeichen.', [['Neu eingeben', enterCode], ['Zurück', hub]]);
}

function link(key) {
  modal('Schaffst du meine Runde?', key, [['Kopieren', async () => {
    try { await navigator.clipboard.writeText(input.value); hub(); }
    catch { link(key); }
  }], ['Zentrale', hub]]);
  const input = document.createElement('input');
  input.value = location.origin + location.pathname + '#' + key;
  input.readOnly = true;
  input.ariaLabel = 'Link zur Gastprobe';
  dialog.querySelector('nav').before(input);
  input.select();
}

function profiles(back) {
  const again = () => profiles(back);
  function replace(data) {
    radios[slot].clear();
    heard.delete(slot);
    update(p => {
      for (const k of Object.keys(p)) delete p[k];
      Object.assign(p, structuredClone(data));
    }, true);
    workshop = false; sound(); cover();
  }
  modal('Profil ' + (slot + 1), 'Nur in diesem Browser gespeichert. Beim Löschen der Browserdaten geht dein Stand verloren.', [
    ...slots.map(({ profile: p }, i) => [symbols[i] + ' ' + (i + 1) + ' · ' + progress(p).total + '/132', () => {
      slot = i; profile = p; workshop = false;
      try { localStorage.setItem('escape-eleven:active', String(i)); } catch {}
      sound(); status(); cover();
    }]),
    ['Export', () => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([JSON.stringify(profile)], { type: 'application/json' }));
      a.download = 'eleven-' + (slot + 1) + '.json';
      a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); again();
    }],
    ['Import', () => {
      const input = document.createElement('input');
      input.type = 'file'; input.accept = '.json';
      input.oncancel = again;
      input.onchange = async () => {
        try {
          const file = input.files[0];
          if (file.size > 2000000) throw Error();
          const data = parse(await file.text());
          modal('Profil ' + (slot + 1) + ' ersetzen?', progress(data).total + ' Siege · ' + progress(data).gold + ' Gold · Finale ' + data.stage + '/3',
            [['Abbrechen', again], ['Ersetzen', () => replace(data)]]);
        } catch { modal('Import abgelehnt', 'Datei ungültig oder zu groß.', [['Zurück', again]]); }
      };
      input.click();
    }],
    ['Reset', () => modal('Profil ' + (slot + 1) + ' löschen?', 'Alle Siege und Sicherungen dieses Platzes gehen verloren.',
      [['Abbrechen', again], ['Löschen', () => replace(fresh())]])],
    ['Zurück', back]
  ]);
}
