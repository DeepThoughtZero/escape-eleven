// Each group plays through its entire cast before starting another round.
const series = (id, count) => Array.from({length:count}, (_, i) => i ? id + (i + 1) : id);
export const groups = {
  hello: series('hello',5),
  back: [...series('back',16), 'home1','home2','home3','home4'],
  resume: series('resume',8),
  level11: ['level11','level11b','level11c'],
  net: series('net',5),
  dance: [...series('dance',5), 'lose','mouse'],
  cheer: [...series('cheer',6), 'again','steady'],
  bravo: [...series('bravo',6), 'powerup','toast'],
  salute: ['salute','clear','netwin1','netwin2','netwin3'],
  returnwin: series('returnwin',4)
};
for (const id of ['pong','data','reflex','echo','energy','quick','catch','balance',
  'island','wire','veggie','retry','perfect','lightup']) groups[id] = series(id,3);
for (const id of ['spin','crumb','blink','notes','socket','fast','soup','wind']) groups[id] = series(id,2);

// Keep cosmetic history separate from progress and its recovery copy.
export function rotation(slot, storage = () => localStorage) {
  const key = 'escape-eleven:radio-' + slot;
  let history = {};
  try {
    const saved = JSON.parse(storage().getItem(key));
    if (saved && typeof saved === 'object' && !Array.isArray(saved)) history = saved;
  } catch { /* Session only. */ }

  function pick(id) {
    const pool = groups[id];
    if (!pool) return id;
    const saved = history[id];
    const used = Array.isArray(saved) ? saved.filter(x => pool.includes(x)) : [];
    let choices = pool.filter(x => !used.includes(x));
    if (!choices.length) {
      choices = pool.filter(x => x !== used.at(-1));
      used.length = 0;
    } else if (!used.length && (id === 'back' || id === 'resume')) {
      // Returning players have already heard the original many times.
      choices = choices.slice(1);
    }
    const next = id === 'hello' && !saved ? id : choices[Math.floor(Math.random() * choices.length)];
    history[id] = [...used, next];
    try { storage().setItem(key, JSON.stringify(history)); } catch { /* Session only. */ }
    return next;
  }

  function clear() {
    history = {};
    try { storage().removeItem(key); } catch { /* Session only. */ }
  }
  return {pick, clear};
}
