// Six successive relays. No timer penalty, no campaign rewards.
export const target = (seed, step) => (seed + [0, 5, 3, 8, 1, 6][step]) % 9;
export function validSnapshot(s) {
  return Number.isInteger(s?.step) && s.step >= 0 && s.step < 6 &&
    Number.isSafeInteger(s.errors) && s.errors >= 0;
}

export function pulse({ seed, event, finish, audio }) {
  let step = 0, errors = 0;
  function show() { event('relay', { step, errors, active: target(seed, step) }); }
  return {
    start(saved) {
      if (validSnapshot(saved)) ({ step, errors } = saved);
      show();
    },
    input(index) {
      if (index !== target(seed, step)) {
        errors++;
        audio.play?.('miss');
      } else {
        step++;
        audio.play?.('pulse');
      }
      if (step === 6) finish('win', { step, errors });
      else show();
    },
    snapshot: () => ({ step, errors }),
    pause() {},
    resume: show,
    destroy() {}
  };
}
