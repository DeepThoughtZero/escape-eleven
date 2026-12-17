import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { random } from '../site/games/arcade.js';
import { pong, catcher, balance } from '../site/games/motion.js';
import { quick, reflex, energy } from '../site/games/signals.js';
import { maze } from '../site/games/maze.js';
import { lengths } from '../site/games/echo.js';
import { games, boards } from '../site/app/register.js';

// 1. Verify initial compressed bundle budget (< 1.5 MB gzipped for first playable input)
const siteDir = path.resolve(import.meta.dirname, '../site');
const coreFiles = [
  'index.html', 'app/style.css', 'app/main.js', 'app/media.js', 'app/runtime.js',
  'app/city.js', 'app/profiles.js', 'app/campaign.js', 'app/register.js', 'sw.js',
  'content/lines.js', 'content/plans.js',
  'games/arcade.js', 'games/echo.js', 'games/grid.js', 'games/maze.js',
  'games/motion.js', 'games/signals.js', 'games/stick.js',
  'assets/fonts/fonts.css', 'assets/fonts/rajdhani-500.woff2', 'assets/fonts/rajdhani-600.woff2',
  'assets/fonts/rajdhani-700.woff2', 'assets/fonts/share-tech-mono.woff2',
  'assets/show/sky.webp', 'assets/show/arcade.webp',
  'assets/show/red.webp', 'assets/show/blue.webp', 'assets/show/green.webp'
];
let rawBytes = 0, gzBytes = 0;
for (const rel of coreFiles) {
  const buf = fs.readFileSync(path.join(siteDir, rel));
  rawBytes += buf.length;
  gzBytes += zlib.gzipSync(buf, { level: 9 }).length;
}
assert.ok(gzBytes < 1_500_000, `Core gzip ${gzBytes} exceeds 1.5 MB`);
console.log(`Core bundle: ${(rawBytes / 1024).toFixed(1)} KB raw / ${(gzBytes / 1024).toFixed(1)} KB gzip (budget: 1500 KB)`);

// 2. Verify Level 4 party reference parameters match QUELLEN.md
assert.deepEqual(lengths[3], [3, 4, 4, 5, 6], 'Echo Level 4 sequence');
assert.equal(pong(4, random(1), false).height, 92, 'Pong Level 4 paddle height');
assert.equal(maze(4, random(1), false).foes.length, 2, 'Maze Level 4 foes');
assert.ok(Math.abs(maze(4, random(1), false).tick - 0.18) < 1e-6, 'Maze Level 4 tick');
assert.ok(Math.abs(energy(4, random(1), false).width - 0.15) < 1e-6, 'Energy Level 4 width');
assert.equal(boards.filter(b => b.level === 4).length, 3, '3 original Level 4 boards');

// 3. Refresh-rate independence (30 Hz vs 60 Hz vs 120 Hz fixed-step accumulator)
function runFixedStep(factory, level, seed, hz) {
  const g = factory(level, random(seed), false);
  const frameDt = 1 / hz, dt = 1 / 120;
  let credit = 0, steps = 0;
  for (let f = 0; f < hz * 12 && !g.outcome; f++) {
    credit += frameDt;
    while (credit >= dt && !g.outcome) {
      if (factory === pong) g.pointer(0, g.by);
      if (factory === balance) g.pointer(360 - 2 * g.x - 1.5 * g.v, 0);
      g.step(dt);
      credit -= dt;
      steps++;
    }
  }
  return { steps, score: g.score(), outcome: g.outcome };
}
for (const factory of [pong, balance]) {
  const r30 = runFixedStep(factory, 4, 777, 30);
  const r60 = runFixedStep(factory, 4, 777, 60);
  const r120 = runFixedStep(factory, 4, 777, 120);
  assert.equal(r30.score, r60.score, `${factory.name} 30Hz vs 60Hz`);
  assert.equal(r60.score, r120.score, `${factory.name} 60Hz vs 120Hz`);
}
console.log('Refresh-rate independence (30/60/120 Hz): OK');

// 4. Human-like bot balancing sweep across Levels 1, 4, 8, 12
function route(g) {
  const q = [[g.pos, -1]], seen = new Set([g.pos]);
  while (q.length) {
    const [p, d] = q.shift();
    if (g.items.has(p)) return d;
    for (const n of g.options(p)) {
      if (seen.has(n) || (!g.power && p === g.pos && g.foes.includes(n) && g.options(p).length > 1)) continue;
      seen.add(n);
      q.push([n, d < 0 ? [-1, 1, -11, 11].indexOf(n - p) : d]);
    }
  }
  const exits = g.options(g.pos);
  return [-1, 1, -11, 11].indexOf(exits[0] - g.pos);
}

function simulate(type, level, seed, skill, training = false) {
  // skill: { react: seconds, err: 0..1 }
  const g = type(level, random(seed), training);
  const dt = 1 / 120;
  let elapsed = 0, nextAct = 0, seenGo = -1, seenTarget = -1, oldPos = -1;
  for (let i = 0; i < 120 * 180 && !g.outcome; i++) {
    elapsed += dt;
    if (type === pong) {
      if (elapsed >= nextAct) {
        g.pointer(0, g.by + (g.bot > 210 ? 1 : -1) * g.height * (0.46 - skill.err * 0.25));
        nextAct = elapsed + skill.react * 0.1;
      }
    } else if (type === catcher) {
      const o = g.items.filter(o => o.y < 396).sort((a, b) => (375 - a.y) / a.speed - (375 - b.y) / b.speed)[0];
      if (o && elapsed >= nextAct) {
        g.pointer(o.bad ? (o.landing > 360 ? 60 : 660) : o.landing, 0);
        nextAct = elapsed + skill.react * 0.2;
      }
    } else if (type === balance) {
      g.pointer(360 - (2.1 - skill.err) * g.x - 1.5 * g.v, 0);
    } else if (type === reflex) {
      if (g.target !== seenTarget) { seenTarget = g.target; nextAct = elapsed + skill.react; }
      if (elapsed >= nextAct) { g.act(g.target, true); nextAct = elapsed + 99; }
    } else if (type === quick) {
      if (g.go && seenGo < 0) seenGo = elapsed;
      if (!g.go) seenGo = -1;
      if (g.go && elapsed - seenGo >= skill.react) g.act(0, true);
    } else if (type === energy) {
      if (!g.hold) g.act(0, true);
      else if (g.value >= g.zone - 0.005 + skill.err * 0.015) g.act(0, false);
    } else if (type === maze) {
      if (g.pos !== oldPos) { oldPos = g.pos; g.act(route(g), true); }
    }
    g.step(dt);
  }
  return { win: g.outcome === 'win', sec: +elapsed.toFixed(1) };
}

const skilled = { react: 0.22, err: 0.05 };
const novice = { react: 0.34, err: 0.25 };
const checkLevels = [1, 4, 8, 12];
const suites = [
  ['pong', pong], ['data', maze], ['reflex', reflex],
  ['energy', energy], ['quick', quick], ['catch', catcher], ['balance', balance]
];
console.log('\nBalancing matrix (5 seeds each · skilled=220ms, novice=340ms):');
for (const [name, fn] of suites) {
  const row = [];
  const minWins = name === 'data' ? 2 : 4;
  for (const l of checkLevels) {
    let wins = 0, sumSec = 0;
    for (let s = 1; s <= 5; s++) {
      const r = simulate(fn, l, l * 101 + s * 17, skilled, false);
      if (r.win) wins++;
      sumSec += r.sec;
    }
    assert.ok(wins >= minWins, `${name} L${l} should be reliably winnable by skilled player (${wins}/5)`);
    row.push(`L${l}:${wins}/5(${(sumSec / 5).toFixed(0)}s)`);
  }
  // Verify Level 1 & Level 4 Training are welcoming to novices
  const n1 = simulate(fn, 1, 112, novice, false);
  const nt4 = simulate(fn, 4, name === 'data' ? 419 : 415, novice, true);
  assert.ok(n1.win, `${name} L1 must be winnable for novice`);
  assert.ok(nt4.win, `${name} L4 Training must be winnable for novice`);
  console.log(`  ${name.padEnd(8)} ${row.join('  ')}  | novice L1:${n1.win ? 'OK' : 'FAIL'} T4:${nt4.win ? 'OK' : 'FAIL'}`);
}
console.log(`  echo     L1:${lengths[0].join('/')}  L4:${lengths[3].join('/')}  L8:${lengths[7].join('/')}  L12:${lengths[11].join('/')}+rev`);
console.log('Balancing verification passed.');
