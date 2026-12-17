// Only the host owns time, persistence and result identity.
export const RULES = 4;
export const SCHEMA = 2;
export const KEY = 'eleven-revanche:probe';

export function storeFor(storage = () => window.localStorage, key = KEY) {
  let memory = null;
  let local = true;
  return {
    get local() { return local; },
    read() {
      if (local) {
        try {
          const raw = storage().getItem(key);
          if (!raw) return null;
          const data = JSON.parse(raw);
          if (data.schema !== SCHEMA || data.rules !== RULES) return null;
          memory = data;
        } catch { local = false; }
      }
      return memory;
    },
    write(data) {
      memory = { ...data, schema: SCHEMA, rules: RULES };
      if (local) {
        try { storage().setItem(key, JSON.stringify(memory)); }
        catch { local = false; }
      }
    }
  };
}

export function session({ create, missionId, seed, mode = 'regular', attemptId,
  now = () => performance.now(), elapsed = 0, audio = {}, onEvent, snapshot }) {
  if (!missionId || !attemptId || !Number.isInteger(seed) || seed < 0 ||
      seed > 0xffffffff || !['regular', 'training', 'guest'].includes(mode)) {
    throw new TypeError('Ungültiger Versuch');
  }
  const identity = Object.freeze({ missionId, attemptId, seed, mode, rules: RULES });
  const lifetime = new AbortController();
  let state = 'ready';
  let since;
  const clock = () => elapsed + (state === 'running' ? now() - since : 0);
  function emit(type, payload = {}) {
    onEvent({ ...identity, type, elapsed: Math.round(clock()), payload });
  }
  function finish(outcome, metrics = {}, aids = []) {
    if (state !== 'running') return;
    if (!['win', 'loss'].includes(outcome)) throw new TypeError('Ungültiges Ergebnis');
    elapsed = clock();
    state = 'finished';
    lifetime.abort();
    game.destroy();
    emit('result', { outcome, metrics, aids });
  }
  const game = create({
    ...identity, clock, audio, signal: lifetime.signal, finish,
    event(name, data) {
      if (state === 'running') emit('cue', { name, data });
    }
  });
  return {
    get state() { return state; },
    clock,
    start() {
      if (state !== 'ready') return;
      since = now();
      state = 'running';
      emit('start');
      game.start(snapshot);
    },
    input(action) {
      if (state === 'running') game.input(action);
    },
    save() {
      if (!['running', 'paused'].includes(state) || !game.snapshot) return;
      emit('checkpoint', { snapshot: game.snapshot() });
    },
    pause() {
      if (state !== 'running') return;
      elapsed = clock();
      state = 'paused';
      game.pause();
      emit('pause');
    },
    resume() {
      if (state !== 'paused') return;
      since = now();
      state = 'running';
      emit('resume');
      game.resume();
    },
    close() {
      if (state === 'closed') return;
      if (state === 'running') elapsed = clock();
      const finished = state === 'finished';
      state = 'closed';
      if (!finished) {
        lifetime.abort();
        game.destroy();
      }
      emit('close');
    }
  };
}
