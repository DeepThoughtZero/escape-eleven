const protests = {
  pong:'spin', data:'crumb', reflex:'blink', echo:'notes', energy:'socket',
  quick:'fast', catch:'soup', balance:'wind', net:'wire'
};

let wins = 0, defeats = 0;

export function exchange(t, { win, losses, offerHelp, before, stats, hits }) {
  if (!win) {
    const n = defeats++;
    const support = ['cheer','again','steady'][n % 3];
    // After two losses, let the crew take over.
    if (losses >= 2) return [support];
    return [offerHelp ? 'retry' : ['dance','mouse','lose'][n % 3], support];
  }

  const n = wins++;
  const chapter = stats.nets === 36 && before.nets < 36 ? 'workshop'
    : stats.level === 12 && before.level < 12 ? 'secret12'
    : !before.total && !t.kind ? 'first'
    : stats.gold > before.gold ? 'perfect'
    : stats.level > before.level && stats.level <= 12 ? 'lightup'
    : t.level === 4 && !t.kind && before.counts[3] === 0 ? 'legend'
    : null;
  const chief = chapter || (losses ? 'returnwin'
    : t.rows ? ['salute','clear'][n % 2]
    : ['powerup','bravo','toast'][n % 3]);
  const eleven = t.clip === 'catch' && !hits ? 'veggie' : protests[t.clip] || 'win';
  return [chief, eleven];
}
