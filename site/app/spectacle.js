// Decorative stagecraft only: films, particles, confetti and full-screen moments.
// Nothing here owns rules, saves or focus order. Every effect has a still fallback.
const path = './assets/show/';
const still = matchMedia('(prefers-reduced-motion: reduce)');
export const heroes = ['red', 'blue', 'green'];
let low = false;

export const calm = () => still.matches;
const filmsOff = () => low || still.matches || document.hidden || !!navigator.connection?.saveData;

const reels = new Set();
function sync(reel) {
  if (!reel.isConnected && reel.dataset.seen) { reel.pause(); reels.delete(reel); return; }
  if (filmsOff()) {
    reel.pause();
    if (!document.hidden) reel.classList.remove('on');
    return;
  }
  if (reel.ended) return;
  if (!reel.getAttribute('src')) reel.src = path + reel.dataset.film + '.mp4';
  reel.play().catch(() => {});
}
function syncAll() { for (const reel of [...reels]) sync(reel); }
still.addEventListener('change', () => { syncAll(); air(); });
document.addEventListener('visibilitychange', () => { syncAll(); air(); });

export function lowData(value) {
  low = !!value;
  syncAll();
  air();
}

// A film stays invisible until its first real frame, so the poster below never flickers.
export function film(host, name, { once = false, after = null } = {}) {
  const reel = document.createElement('video');
  reel.className = 'film';
  reel.dataset.film = name;
  reel.muted = reel.playsInline = true;
  reel.loop = !once;
  reel.tabIndex = -1;
  reel.disablePictureInPicture = true;
  reel.setAttribute('aria-hidden', 'true');
  reel.addEventListener('playing', () => reel.classList.add('on'));
  reel.addEventListener('error', () => reel.classList.remove('on'));
  if (after) after.after(reel);
  else host.append(reel);
  reel.dataset.seen = '1';
  reels.add(reel);
  sync(reel);
  return reel;
}

export function release(root) {
  for (const reel of [...reels]) {
    if (root && !root.contains(reel)) continue;
    reel.pause();
    reel.removeAttribute('src');
    reel.load();
    reel.remove();
    reels.delete(reel);
  }
}

export function swap(reel, name, host) {
  if (host && reel.parentNode !== host) host.append(reel);
  else if (reel.dataset.film === name) return;
  reel.dataset.film = name;
  reel.classList.remove('on');
  reel.removeAttribute('src');
  sync(reel);
}

// Team weather: embers, snow or falling code around the menu panels.
const sky = document.createElement('canvas');
sky.id = 'air';
sky.setAttribute('aria-hidden', 'true');
document.body.append(sky);
const pen = sky.getContext('2d');
let weather = null, flakes = [], tick = 0, lastDraw = 0;
const hues = ['255,92,70', '130,220,255', '0,245,138'];

function seed(flake, anywhere) {
  const depth = .35 + Math.random() * .65;
  return Object.assign(flake, {
    x: Math.random() * innerWidth,
    y: anywhere ? Math.random() * innerHeight : weather === 0 ? innerHeight + 12 : -14,
    depth, turn: Math.random() * 6.3, glyph: Math.random() < .5 ? '0' : '1'
  });
}

function drift(now) {
  tick = requestAnimationFrame(drift);
  if (now - lastDraw < 32) return;
  const dt = Math.min(.1, (now - lastDraw) / 1000);
  lastDraw = now;
  pen.clearRect(0, 0, sky.width, sky.height);
  for (const f of flakes) {
    f.turn += dt * (1 + f.depth);
    const alpha = f.depth * (.45 + .3 * Math.sin(f.turn * 2));
    pen.fillStyle = `rgba(${hues[weather]},${alpha})`;
    if (weather === 0) {
      f.y -= dt * 85 * f.depth;
      f.x += Math.sin(f.turn) * dt * 26;
      pen.fillRect(f.x, f.y, 1.5 + f.depth * 2, 2 + f.depth * 4);
    } else if (weather === 1) {
      f.y += dt * 46 * f.depth;
      f.x += Math.sin(f.turn * .6) * dt * 30;
      pen.save();
      pen.translate(f.x, f.y);
      pen.rotate(f.turn);
      const r = 1.5 + f.depth * 3;
      pen.beginPath();
      pen.moveTo(0, -r * 1.6); pen.lineTo(r, 0); pen.lineTo(0, r * 1.6); pen.lineTo(-r, 0);
      pen.fill();
      pen.restore();
    } else {
      f.y += dt * 130 * f.depth;
      pen.font = Math.round(9 + f.depth * 9) + 'px Share Tech Mono,monospace';
      for (let i = 0; i < 4; i++) {
        pen.globalAlpha = 1 - i * .26;
        pen.fillText(i % 2 ? f.glyph : '1', f.x, f.y - i * 15);
      }
      pen.globalAlpha = 1;
    }
    if (f.y < -20 || f.y > innerHeight + 70) seed(f, false);
  }
}

export function air(team = weather) {
  weather = team;
  cancelAnimationFrame(tick);
  const active = weather != null && !still.matches && !low && !document.hidden;
  sky.hidden = !active;
  if (!active) return;
  sky.width = innerWidth;
  sky.height = innerHeight;
  const count = Math.min(70, Math.round(innerWidth / 18));
  flakes = Array.from({ length: count }, () => seed({}, true));
  lastDraw = performance.now();
  tick = requestAnimationFrame(drift);
}
addEventListener('resize', () => { if (!sky.hidden) { sky.width = innerWidth; sky.height = innerHeight; } });

// Show an element above open dialogs without taking part in their layout.
function raise(el, host = document.body) {
  if (el.showPopover) el.popover = 'manual';
  host.append(el);
  try { el.showPopover?.(); } catch {}
}

export function confetti(colors, amount = 130) {
  if (still.matches || document.hidden) return;
  const sheet = document.createElement('canvas');
  sheet.className = 'confetti';
  sheet.setAttribute('aria-hidden', 'true');
  raise(sheet);
  sheet.width = innerWidth;
  sheet.height = innerHeight;
  const c = sheet.getContext('2d');
  const force = Math.min(innerWidth, 900);
  const bits = Array.from({ length: amount }, (_, i) => {
    const side = i % 2 ? 1 : -1;
    return {
      x: side < 0 ? -8 : innerWidth + 8, y: innerHeight * .78,
      vx: -side * (.25 + Math.random() * .95) * force, vy: -(.55 + Math.random() * .8) * innerHeight,
      size: 5 + Math.random() * 8, turn: Math.random() * 6, spin: (Math.random() - .5) * 14,
      color: colors[i % colors.length]
    };
  });
  let last = performance.now();
  const start = last;
  function step(now) {
    const dt = Math.min(.05, (now - last) / 1000);
    last = now;
    c.clearRect(0, 0, sheet.width, sheet.height);
    c.globalAlpha = Math.max(0, Math.min(1, (3000 - (now - start)) / 700));
    for (const b of bits) {
      b.vy += 1150 * dt;
      b.vx *= 1 - .9 * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.turn += b.spin * dt;
      c.save();
      c.translate(b.x, b.y);
      c.rotate(b.turn);
      c.scale(1, Math.cos(b.turn * 1.7));
      c.fillStyle = b.color;
      c.fillRect(-b.size / 2, -b.size / 4, b.size, b.size / 2);
      c.restore();
    }
    if (now - start < 3000 && sheet.isConnected) requestAnimationFrame(step);
    else sheet.remove();
  }
  requestAnimationFrame(step);
}

// Full-screen moment. Any key or tap skips it; with reduced motion it never appears.
let running = null;
export function takeover({ host = document.body, name, poster, color, kicker, title, line, time = 2600, done = () => {} }) {
  abort();
  if (still.matches || document.hidden) { done(); return; }
  const box = document.createElement('button');
  box.className = 'takeover';
  box.ariaLabel = title + '. Weiter';
  box.style.setProperty('--accent', color);
  box.innerHTML = '<span class="reel"><i class="beam"></i><img alt=""></span><span class="slam"><small></small><b></b><em></em></span><span class="skip">Tippen: weiter</span>';
  box.querySelector('img').src = path + poster + '.webp';
  box.querySelector('small').textContent = kicker;
  box.querySelector('b').textContent = title;
  box.style.setProperty('--len', title.length);
  box.querySelector('em').textContent = line;
  raise(box, host);
  film(box.querySelector('.reel'), name, { once: true, after: box.querySelector('img') });
  const back = document.activeElement;
  box.focus({ preventScroll: true });
  let timer;
  const close = () => {
    if (running !== close) return;
    running = null;
    clearTimeout(timer);
    release(box);
    box.remove();
    if (back?.isConnected) back.focus({ preventScroll: true });
    done();
  };
  running = close;
  timer = setTimeout(close, time);
  box.onclick = e => { e.stopPropagation(); close(); };
  box.onkeydown = e => {
    if (['Tab', 'Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) return;
    e.preventDefault();
    e.stopPropagation();
    if (!e.repeat) close();
  };
}
// Leave the current moment without running its follow-up.
export function abort() {
  const box = document.querySelector('.takeover');
  running = null;
  if (box) { release(box); box.remove(); }
}

// Avatar and opponent beside a duel. They only read the visible score line.
export function rivals(stage, hud, team) {
  if (innerWidth < 1240 || innerHeight < 600) return;
  const make = (side, name, poster, label) => {
    const box = document.createElement('figure');
    box.className = 'rival ' + side;
    box.setAttribute('aria-hidden', 'true');
    box.innerHTML = `<img alt="" src="${path + poster}.webp"><figcaption>${label}</figcaption>`;
    stage.append(box);
    film(box, name, { after: box.firstChild });
    return box;
  };
  const you = make('you', heroes[team], heroes[team], 'Du');
  const foe = make('foe', 'eye', 'eye', 'E.L.E.V.E.N.');
  let before = null;
  const cheer = box => {
    box.classList.remove('scored');
    void box.offsetWidth;
    box.classList.add('scored');
  };
  new MutationObserver(() => {
    const m = /Du (\d+) : (\d+)/.exec(hud.textContent);
    if (!m) return;
    const now = [Number(m[1]), Number(m[2])];
    if (before) {
      if (now[0] > before[0]) cheer(you);
      if (now[1] > before[1]) cheer(foe);
    }
    before = now;
  }).observe(hud, { childList: true, characterData: true, subtree: true });
}

export function buzz(pattern) {
  if (still.matches) return;
  try { navigator.vibrate?.(pattern); } catch {}
}
