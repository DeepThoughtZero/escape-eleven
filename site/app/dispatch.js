const protests = {
  pong:'spin', data:'crumb', reflex:'blink', echo:'notes', energy:'socket',
  quick:'fast', catch:'soup', balance:'wind', net:'wire'
};

export function exchange(t, { win, losses, offerHelp, before, stats, hits }) {
  if (!win) {
    const support = 'cheer';
    // After two losses, let the crew take over.
    if (losses >= 2) return [support];
    return [offerHelp ? 'retry' : 'dance', support];
  }

  const chapter = stats.nets === 36 && before.nets < 36 ? 'workshop'
    : stats.level === 12 && before.level < 12 ? 'secret12'
    : !before.total && !t.kind ? 'first'
    : stats.gold > before.gold ? 'perfect'
    : stats.level > before.level && stats.level <= 12 ? 'lightup'
    : t.level === 4 && !t.kind && before.counts[3] === 0 ? 'legend'
    : null;
  const chief = chapter || (losses ? 'returnwin'
    : t.rows ? 'salute'
    : 'bravo');
  const eleven = t.clip === 'catch' && !hits ? 'veggie' : protests[t.clip] || 'win';
  return [chief, eleven];
}
