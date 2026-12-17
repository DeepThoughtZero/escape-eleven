// Orthographic skyline, illuminated by the saved missions.
export function city(wins,wire=false) {
  let blocks = '';
  const bodyFill = wire ? 'none' : '#071013';
  const bodyStroke = wire ? '#00f58a' : '#345055';
  const paneOn = wire ? '#00f58a' : 'var(--accent)';
  for (let layer = 0; layer < 3; layer++) {
    for (let i = 0; i < 21; i++) {
      const x = i * 42 - layer * 14;
      const h = 22 + (i*37 + layer*23)%74 + (2-layer)*34;
      let panes = '';
      for (let y = 10; y < h; y += 11) {
        for (let col = 0; col < 4; col++) {
          const lit = (i*17 + col*3 + y + layer)%19 < Math.min(18, wins+1);
          panes += `<rect x="${5+col*8}" y="${y}" width="4" height="5" fill="${lit?paneOn:wire?'#00f58a30':'#21353e'}"/>`;
        }
      }
      blocks += `<g transform="translate(${x} ${238-h})" opacity="${.38+layer*.3}">
        <path d="M22 0v-19" stroke="${wire?'#00f58a99':'#688787'}"/><circle cx="22" cy="-19" r="1.7" fill="${paneOn}"/>
        <rect width="38" height="${h}" fill="${bodyFill}" stroke="${bodyStroke}" stroke-width="${wire?1.4:1}"/>${panes}</g>`;
    }
  }
  return `<svg class="city${wire?' wire':''}" viewBox="0 0 840 280" preserveAspectRatio="none" aria-hidden="true">
    <g fill="none" stroke="${paneOn}" transform="translate(420 108)">
      <circle r="105" opacity=".17"/><circle r="89" stroke-width="8" stroke-dasharray="1 7" opacity=".4"/>
      <circle r="76" stroke-dasharray="60 10 5 10" class="spin"/>
      <path d="M-59 0Q0-60 59 0Q0 60-59 0Z" fill="#06090d" stroke-width="3"/>
      <circle r="23" fill="${paneOn}" class="glow"/><circle r="12" fill="#080b0e"/>
      <circle r="5" cx="-7" cy="-6" fill="white"/>
    </g>${blocks}
    <path d="M0 240H840M0 260H840" stroke="${wire?'#00f58a80':'#4a656b'}"/>
    <path class="train" d="M0 250h840" stroke="${paneOn}" stroke-width="4" stroke-dasharray="65 5 20 750"/>
  </svg>`;
}
