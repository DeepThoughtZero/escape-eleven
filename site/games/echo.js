export const lengths = [
  [3,4,4,5,6],[3,4,5,5,6],[4,4,5,5,6],[4,5,5,5,6],[4,5,5,6,6],[4,5,6,6,6],
  [4,5,6,6,7],[4,5,6,7,7],[4,5,5,6,6],[4,5,6,7,7],[5,6,6,7,8],[5,6,7,8,9]
];
export function echo({level,seed,field,hud,input,beep,say,signal,clock,finish}) {
  const rounds = lengths[level-1];
  let step = 0, at = 0, errors = 0, seq, frame, mark, start, reverse, ready;
  const colors = ['#ff5159','#ff9640','#ffe061','#00f58a','#00baff','#c884ff'];
  const pads = colors.map((color,i)=>{
    const b = document.createElement('button');
    b.style.setProperty('--pad',color);
    b.textContent = i+1;
    b.onclick = ()=>input(i);
    field.append(b);
    return b;
  });
  field.className='echo';
  const banner = document.createElement('div');
  banner.className = 'echo-result';
  banner.role = 'status';
  banner.hidden = true;
  field.append(banner);
  let retry, note;
  function intermission(failed) {
    ready = false;
    retry = failed;
    start = clock();
    note = 0;
    const next = failed ? step : step+1;
    const title = failed ? 'Falscher Kontakt' : `Runde ${step+1} geschafft!`;
    const direction = level>=9 && next===rounds.length-1 ? 'rückwärts' : 'vorwärts';
    const hint = failed ? 'Gleiche Folge noch einmal' : `Runde ${next+1} · ${rounds[next]} Signale · ${direction}`;
    banner.className = 'echo-result' + (failed ? ' retry' : '');
    banner.innerHTML = `<b>${failed?'×':'✓'}</b><strong>${title}</strong>
      <div>${rounds.map((_,i)=>`<i class="${i<next?'done':''}"></i>`).join('')}</div>
      <span>${hint}</span>`;
    banner.hidden = false;
    show();
    say(failed ? `Fehler ${errors} von 3 · Noch ein Versuch!` : `Alle ${seq.length} Kontakte richtig!`);
  }
  function light(index) {
    pads.forEach((b,i)=>b.classList.toggle('lit',i===index));
    if(index>=0) beep(290*2**(index/6),.25);
  }
  function show() {
    hud.textContent = `Runde ${step+1}/${rounds.length} · ${reverse?'Rückwärts':'Vorwärts'} · Fehler ${errors}/3`;
  }
  function prepare(retry=false) {
    if (!retry) seq = Array.from({length:rounds[step]},()=>{
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      return Math.floor(seed/4294967296*6);
    });
    reverse = level>=9 && step===rounds.length-1;
    ready=false; at=0; mark=-1; start=clock()+900;
    light(-1); show();
    say((retry?'Fehler. Gleiche Folge! ':'')+(reverse?'Merken und rückwärts tippen!':'Merke dir die Lichter.'));
  }
  function tick() {
    if (!banner.hidden) {
      const elapsed = clock()-start;
      if (elapsed >= 1800) {
        banner.hidden = true;
        if (!retry) step++;
        prepare(retry);
      } else if (!retry && note<3 && elapsed >= 180+note*135) {
        beep([660,830,990][note++],.2);
      }
      frame=requestAnimationFrame(tick);
      return;
    }
    const gap = ([1050,1000,960,920,880][step] - (level-1)*18);
    const t = clock()-start;
    if (!ready && t>=0) {
      const n = Math.floor(t/gap);
      const next = n>=seq.length || t%gap>gap*.7 ? -1:n;
      if (next!==mark) { mark=next; light(next<0?-1:seq[next]); }
      if(n>=seq.length) {
        ready=true;
        say(reverse?'Jetzt rückwärts!':'Jetzt du! '+seq.length+' Kontakte.');
      }
    } else if (ready && t>175 && mark>=0) { light(-1); mark=-1; }
    frame=requestAnimationFrame(tick);
  }
  return {
    start(){
      document.addEventListener('keydown',e=>{ if(!e.repeat && /^[1-6]$/.test(e.key)) input(+e.key-1); },{signal});
      prepare(); tick();
    },
    input(i){
      if(!ready) return;
      if(i!==seq[reverse?seq.length-1-at:at]){
        beep(110);
        if(++errors >= 3) return finish('loss',{errors});
        light(-1); intermission(true); return;
      }
      mark=i; light(i); start=clock();
      say(++at+' / '+seq.length+' richtig');
      if(at===seq.length){
        if(step+1===rounds.length) return finish('win',{errors,summary:errors+' Fehler.'});
        intermission(false);
      }
    },
    pause(){ cancelAnimationFrame(frame); },
    resume(){ tick(); },
    destroy(){ cancelAnimationFrame(frame); }
  };
}
