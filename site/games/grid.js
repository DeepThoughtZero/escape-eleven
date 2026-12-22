export function topology(rows) {
  const size=rows.length, nodes=[], edges=[];
  rows.forEach((line,y)=>[...line].forEach((ch,x)=>{
    if (+ch) nodes.push({x,y,n:+ch});
  }));
  nodes.forEach((a,i)=>{
    for (const horizontal of [true,false]) {
      const j=nodes.findIndex((b,k)=>k>i && (horizontal?a.y===b.y:a.x===b.x));
      if(j>=0) edges.push({i,j,a,b:nodes[j],horizontal});
    }
  });
  return {nodes,edges,size};
}
function crosses(h,v) {
  if(h.horizontal===v.horizontal) return false;
  if(!h.horizontal) return crosses(v,h);
  return h.a.x<v.a.x && v.a.x<h.b.x && v.a.y<h.a.y && h.a.y<v.b.y;
}
export function component(edges,w,start) {
  const set=new Set([start]);
  for(const node of set) edges.forEach(({i,j},k)=>{
    if(w[k] && (node===i || node===j)) set.add(node===i?j:i);
  });
  return set;
}
export function grid({mission,field,controls,buttons,hud,say,beep,playSfx,event,finish,input,signal}) {
  const cue=(name,param)=>playSfx?playSfx(name,param):beep(name==='bad'?120:name==='lock'?800:name==='power'?740:380);
  const {rows,solution,id}=mission;
  const viewport=document.createElement('div');
  viewport.className='viewport';
  field.replaceWith(viewport);
  viewport.append(field);
  const zoom=document.createElement('button');
  zoom.textContent='Lupe +';
  zoom.onclick=()=>{
    const large=viewport.classList.toggle('zoom');
    zoom.textContent=large?'Lupe −':'Lupe +';
    if(large)say('Verschiebe das Brett zwischen den Schrauben. Verbinde die Zahlen durch Tippen.');
    else say('Übersicht aktiv.');
  };
  hud.parentNode.querySelector(".row").insertBefore(zoom,hud.parentNode.querySelector(".row small"));
  zoom.className='zoom-toggle';
  const {nodes,edges,size}=topology(rows);
  const original=mission.level===4;
  const team=+id.split('-').at(-1);
  const total=solution.reduce((a,b)=>a+b,0), doubles=solution.filter(n=>n===2).length;
  const code=String(total)+doubles;
  const hash=original?['GRID-84','GRID-62','GRID-48'][team]:'NETZ ONLINE';
  let w=solution.map(()=>0), past=[], future=[], selected=-1, lit, hints=0, hint=0, drag, skipClick=false;
  let phase='board', failures=0, remaining=false;
  const key=i=>String.fromCharCode(65+nodes[i].x)+(nodes[i].y+1);
  const complete=()=>w.every((v,k)=>solution[k]===v);
  const valid=a=>Array.isArray(a)&&a.length===w.length&&a.every(v=>[0,1,2].includes(v));
  const counts=()=>nodes.map((_,n)=>edges.reduce((s,e,k)=>s+((e.i===n||e.j===n)?w[k]:0),0));
  const snapshot=()=>({w,past,future,hints,phase,failures});
  const save=()=>event('board');
  function paint(changed) {
    const degree=counts();
    hud.textContent=`${degree.filter((v,i)=>nodes[i].n===v).length}/${nodes.length} versorgt · ${remaining?'Restbedarf':'Sollzahlen'}`;
    nodes.forEach((node,i)=>{
      const b=field.querySelector('[data-node="'+i+'"]');
      const left=node.n-degree[i];
      b.textContent=remaining?left:node.n;
      b.className=[i===selected?'pick':'',!left?'full':'',lit?(lit.has(i)?'powered':'island'):''].join(' ');
      b.classList.toggle('spark',!!mission.short && degree[i]>0);
      b.setAttribute('aria-label',key(i)+', Ziel '+node.n+', noch '+left);
    });
    let lines='';
    edges.forEach(({a,b,horizontal,i},k)=>{
      for(let n=0;n<w[k];n++){
        const d=w[k]===1?0:n?6:-6;
        const pos=p=>`${p.x*100+50+(horizontal?0:d)},${p.y*100+50+(horizontal?d:0)}`;
        lines+=`<path d="M${pos(a)} L${pos(b)}" class="${lit?.has(i)?'live':changed===k?'surge':''}"${changed===k?' pathLength="100"':''}/>`;
      }
    });
    field.querySelector('svg').innerHTML=lines;
    controls.children[0].disabled=!past.length;
    controls.children[1].disabled=!future.length;
    controls.querySelector('.rollback')?.remove();
  }
  function change(k,value) {
    past=[...past.slice(-249),w]; future=[]; w=w.slice(); w[k]=value;
    selected=-1; hint=0; lit=null;
    const edge=edges[k];
    cue('band',{len:Math.abs(edge.b.x-edge.a.x)+Math.abs(edge.b.y-edge.a.y),wires:value});
    paint(k); save();
    if(complete()) return lock();
    if(counts().every((n,i)=>n===nodes[i].n)) return test();
    say(mission.short ? team===2 && w[1]<2 ? 'Von der 3 nach unten brauchst du zwei Gummis. Verbinde die Zahlen dafür zweimal.' :
      'Grün heißt fertig. Jede Zahl braucht genau so viele Gummis, wie sie zeigt.' :
      'E.L.E.V.E.N. // Keine Leitung quer durch eine andere!');
  }
  function connect(n) {
    if(selected===-1 || n===selected) {
      selected=selected===n?-1:n; lit=null; paint();
      return say(selected<0?'Kontakt gelöst.':key(n)+' gewählt. Tippe auf die nächste Zahl in derselben Reihe oder Spalte.');
    }
    const k=edges.findIndex(({i,j})=>i===n&&j===selected||j===n&&i===selected);
    selected=-1; paint();
    if(k<0) return say('Nur bis zur nächsten Zahl und niemals schräg.');
    if(edges.some((e,j)=>w[j]&&crosses(edges[k],e))) return say('Diese Gummis würden sich kreuzen.');
    const degree=counts();
    const full=[edges[k].i,edges[k].j].some(i=>degree[i]>=nodes[i].n);
    if(full && !w[k]) return say('Einer der Kontakte ist bereits voll.');
    change(k,full?0:(w[k]+1)%3);
  }
  function test() {
    lit=component(edges,w,Math.max(selected,0));
    paint(); cue('power');
    if(lit.size<nodes.length){
      event('island');
      say(`Stromtest ab ${key(Math.max(selected,0))}: ${lit.size} von ${nodes.length} verbunden. Gestrichelt = isolierte Insel.`);
    } else {
      say(`Stromtest ab ${key(Math.max(selected,0))}: Alle ${nodes.length} verbunden – ein gemeinsames Netz!`);
    }
  }
  function tip() {
    if(["master","week","guest"].includes(mission.kind))return say("Im Vergleich gibt es keine Tipps. Übe in der Werkstatt.");
    const wrong=w.findIndex((v,i)=>v>solution[i]);
    const deduction=mission.trace.flatMap(([rule,changes])=>
      changes.map(([edge,min])=>({edge,min,rule}))).find(d=>d.min>w[d.edge]);
    const k=wrong>=0?wrong:deduction.edge;
    const reason=['','Eine Zahl braucht alle übrigen Leitungen.',
      'Die anderen Nachbarn reichen nicht aus.','Das Netz darf nicht in Inseln zerfallen.',
      'Mit weniger Leitungen entsteht später ein Widerspruch.'][deduction?.rule];
    const {i,j}=edges[k];
    hints++; hint++; save();
    if(hint===1){
      if(wrong>=0){
        const idx=past.findLastIndex(s=>s.every((v,m)=>v<=solution[m]));
        if(idx>=0&&!controls.querySelector('.rollback')){
          const rb=document.createElement('button');
          rb.className='rollback';
          rb.textContent='↶ Letzter lösbarer Stand';
          rb.onclick=()=>{
            future.push(w);w=past[idx].slice();past=past.slice(0,idx);
            selected=-1;lit=null;hint=0;cue('click');paint();save();
            say('Zurück beim letzten lösbaren Stand.');
          };
          controls.append(rb);
        }
      }
      return say(wrong>=0?'Eine Strecke hat zu viele Gummis. Noch ein Tipp zeigt sie – oder springe zum letzten lösbaren Stand.':'Suche Engstellen. Eine Insel darf nie allein bleiben. Noch ein Tipp markiert zwei Zahlen.');
    }
    selected=-1; lit=new Set([i,j]); paint();
    say(hint===2?`Prüfe ${key(i)} und ${key(j)}. Nochmal tippen für die Anzahl.`:
      wrong>=0?`${key(i)} ↔ ${key(j)}: Löse die Strecke. Ziel: ${solution[k]}.`:
      `${key(i)} ↔ ${key(j)}: mindestens ${deduction.min}. ${reason}`);
  }
  function undo(from,to) {
    if(!from.length)return;
    to.push(w); w=from.pop(); selected=-1; lit=null; hint=0;
    paint(); save(); say('Leitungen aktualisiert.');
  }
  function board() {
    phase='board'; field.className='grid'; field.style.setProperty('--n',size);
    field.dataset.top='OBEN';
    field.innerHTML=`<svg preserveAspectRatio="none" viewBox="0 0 ${size*100} ${size*100}"></svg>`;
    controls.replaceChildren();
    buttons(controls,[['↶',()=>undo(past,future)],['↷',()=>undo(future,past)],
      ['Strom',test],['Tipp',tip],['Zahl',()=>{remaining=!remaining;paint();}],
      ['Reset',()=>{if(confirm('Netz leeren?')){past.push(w);future=[];w=w.map(()=>0);selected=-1;lit=null;paint();save();}}]]);
    ['Rückgängig','Wiederholen','Stromtest','Tipp','Restbedarf umschalten','Netz zurücksetzen'].forEach((label,i)=>controls.children[i].ariaLabel=label);
    nodes.forEach(({x,y},i)=>{
      const b=document.createElement('button');
      b.style.gridArea=`${y+1} / ${x+1}`; b.dataset.node=i;
      b.onclick=e=>{if(!skipClick || !e.detail) input(i);skipClick=false;};
      b.onpointercancel=()=>{drag=null;};
      b.onpointerdown=e=>{
        if(!viewport.classList.contains('zoom')) b.setPointerCapture(e.pointerId);
        drag=viewport.classList.contains('zoom')?null:i;skipClick=false;};
      b.onpointerup=e=>{
        const target=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-node]');
        if(target && drag!=null && +target.dataset.node!==drag){
          selected=drag; input(+target.dataset.node); skipClick=true;
        } else if(target===b && drag!=null && e.pointerType==='touch'){
          // Browsers may suppress the click immediately after dragging.
          input(i); skipClick=true;
        }
        drag=null;
      };
      field.append(b);
    });
    paint();
    field.querySelector('[data-node]').focus({preventScroll:true});
    say(mission.short ? (w.some(Boolean) ? 'Die Zahl zeigt, wie viele Gummis hier enden sollen. Grün heißt fertig.' :
      team===2 ? 'Verbinde oben die 3 mit der 2 daneben. So fließt Strom!' :
      'Verbinde oben die 1 mit der 2 daneben. So fließt Strom!') :
      'Zwei Zahlen antippen oder ziehen. Nochmal verbinden für Doppel oder Entfernen.');
  }
  const done=()=>finish('win',{summary:hash+' · '+total+' Gummis',hints},hints||failures>=2?['tip']:[]);
  function lock() {
    phase='lock';zoom.hidden=true;viewport.classList.remove('zoom');save();cue('lock');
    controls.replaceChildren();
    hud.textContent='Stromkreis geschlossen';
    // Light races from the first screw through the whole finished net.
    field.classList.add('online');
    nodes.forEach(({x,y},i)=>field.querySelector('[data-node="'+i+'"]').style.setProperty('--wait',(x+y)*55+'ms'));
    if(!original) return done();
    field.inert=true;
    controls.className='lock';
    controls.innerHTML='<input aria-label="Schloss · Gummis und Doppelstrecken" maxlength="3" inputmode="numeric" autocomplete="off" placeholder="– – –">';
    const box=controls.querySelector('input');
    const reveal=()=>say(`Mit Hilfe · ${total} Gummis und ${doubles} Doppelstrecken. Tippe ${code}.`);
    const check=()=>{
      if(box.value.trim()===code) return done();
      failures++;save();cue('bad');box.select();
      if(failures>=2) reveal();
      else say('Doppelte zählen zweimal. Noch ein Fehler zeigt die Lösung und zählt als Hilfe.');
    };
    box.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();if(!e.repeat)check();}};
    buttons(controls,[['Öffnen',check],['Tipp',()=>{
      hints++;save();
      say(`Mit Hilfe · ${total-2*doubles} einzelne Gummis plus ${doubles} doppelte Strecken. Erst Gesamtzahl, dann Doppelstrecken.`);
    }]]);
    if(failures>=2) reveal();
    else say('Zähle alle Gummis. Hänge die Anzahl der Doppelstrecken an.');
    if(matchMedia('(pointer:fine)').matches)box.focus();
  }
  return {
    snapshot, input:n=>{if(phase==='board')connect(n);},
    start(s){
      if(valid(s?.w)){
        w=s.w; past=s.past?.filter(valid)??[]; future=s.future?.filter(valid)??[];
        hints=s.hints||0; failures=s.failures||0;
      }
      document.addEventListener('keydown',e=>{
        if(phase!=='board'||document.querySelector('dialog[open]'))return;
        const b=document.activeElement;
        if(!b?.hasAttribute('data-node'))return;
        const n=+b.dataset.node;
        const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
        if(!d)return;
        e.preventDefault();
        for(let i=1;i<size;i++){
          const k=nodes.findIndex(p=>p.x===nodes[n].x+i*d[0]&&p.y===nodes[n].y+i*d[1]);
          if(k>=0){field.querySelector('[data-node="'+k+'"]').focus();break;}
        }
      },{signal});
      // A saved flashlight screen means the lock was already opened.
      if(complete() && s?.phase==='torch')return done();
      board();
      if(complete())lock();
    },
    pause(){drag=null;},resume(){},destroy(){}
  };
}
