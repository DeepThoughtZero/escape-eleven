import {clamp} from './arcade.js';
const action={' ':0};
const green='#00f58a', red='#ff4856';
const shapes=['▲','◆','●','✚'];

export function reflex(l,rng){
  const goal=[10,10,11,11,12,12,13,13,14,15,15,16][l-1];
  let charge=0,life,maxLife=1,round=0,streak=0,fxLayer=null,boardTimer=null;
  const events=[];
  const g={cells:true,keys:{},you:0,ai:0,metrics:{errors:0}};
  const keys='1234qwerasdfyxcv';
  [...keys].forEach((key,i)=>g.keys[key]=i);
  const cue=(name,param,freq)=>{(g.sfx??=[]).push({name,param,freq});};
  function pushFx(kind,cell,symbol,label){
    events.push({kind,cell,symbol,label,streak});
    if(events.length>10)events.shift();
  }
  function pulseBoard(board,cls){
    board.classList.remove('fx-hit','fx-miss','fx-error','fx-empty','fx-ai');
    void board.offsetWidth;
    board.classList.add(cls);
    clearTimeout(boardTimer);
    boardTimer=setTimeout(()=>board.classList.remove(cls),380);
  }
  function spawnFx(layer,cell,ev){
    if(!cell)return;
    const col=ev.cell%4;
    const node=document.createElement('div');
    node.className='rfx rfx-'+ev.kind+(ev.streak>=3?' rfx-hot':'')+(ev.cell<4?' rfx-top':'')+(col===0?' rfx-left':col===3?' rfx-right':'');
    node.style.left=(cell.offsetLeft+cell.offsetWidth/2)+'px';
    node.style.top=(cell.offsetTop+cell.offsetHeight/2)+'px';
    const count=ev.kind==='error'?12:ev.kind==='hit'?10:ev.kind==='miss'?6:0;
    const parts=['<i class="rfx-ring"></i>'];
    if(ev.kind==='error')parts.push('<i class="rfx-ring rfx-ring2"></i><b class="rfx-slash"></b>');
    if(ev.symbol&&ev.kind!=='empty')parts.push(`<em class="rfx-ghost">${ev.symbol}</em>`);
    for(let k=0;k<count;k++){
      const a=Math.round(k*(360/count)+(ev.kind==='error'?15:0));
      const d=ev.kind==='miss'?34+(k%2)*14:46+(k%3)*18;
      parts.push(`<s class="rfx-spark" style="--a:${a}deg;--d:${d}px"></s>`);
    }
    if(ev.label)parts.push(`<span class="rfx-pop">${ev.label}</span>`);
    node.innerHTML=parts.join('');
    layer.append(node);
    setTimeout(()=>node.remove(),650);
  }
  function spawn(){
    const available=Array.from({length:16},(_,i)=>i);
    const pick=()=>available.splice(Math.floor(rng()*available.length),1)[0];
    g.target=pick();
    g.virus=rng()<Math.min(.55,.3+g.you*.03)?pick():-1;
    g.decoy=l>=4?pick():-1;
    g.symbol=shapes[round++%4];
    maxLife=life=Math.max(.8,1.7-g.you*.09)*(1-(l-1)*.03);
    g.message=l>=4?'Nur '+g.symbol+' antippen! × kostet einen Punkt.':'Tippe das helle Paket an. Meide das violette ×.';
  }
  spawn();
  return Object.assign(g,{
    score:()=>`Du ${g.you} : ${g.ai} KI · Ziel ${goal} · ${g.symbol}`,
    release(){clearTimeout(boardTimer);},
    act(i,down){
      if(!down)return;
      if(i===g.target){
        streak++;g.you++;g.note=740;
        pushFx('hit',i,g.symbol,streak>=3?`+1 · ×${streak}`:'+1');
        cue('reflexHit',{streak},740);
        if(g.you===goal)g.outcome='win';
        spawn();
      }else if(i===g.virus||i===g.decoy){
        const isVirus=i===g.virus;
        const wrongSym=isVirus?'×':shapes[round%4];
        streak=0;g.metrics.errors++;g.you=Math.max(0,g.you-1);g.note=140;
        pushFx('error',i,wrongSym,isVirus?'VIRUS -1':'FALSCH -1');
        cue('reflexError',{virus:isVirus},140);
        spawn();
      }else{
        streak=0;
        pushFx('empty',i,'','DANEBEN');
        cue('reflexEmpty',null,220);
      }
    },
    step(dt){
      life-=dt;
      charge+=dt/Math.max(1.6,2.6-(g.you+g.ai)*.05);
      if(charge>=1){charge=0;g.ai++;pushFx('ai',-1,'','');if(g.ai===goal)g.outcome='loss';}
      if(life<=0){
        streak=0;
        pushFx('miss',g.target,g.symbol,'VERPASST');
        cue('reflexMiss',null,310);
        spawn();
      }
    },
    render(cells){
      const board=cells[0]?.parentElement;
      if(board&&(!fxLayer||fxLayer.parentElement!==board)){
        fxLayer=document.createElement('div');
        fxLayer.className='cells-fx';
        fxLayer.setAttribute('aria-hidden','true');
        board.append(fxLayer);
      }
      while(events.length){
        const ev=events.shift();
        if(!board||!fxLayer)continue;
        if(ev.kind==='ai'){pulseBoard(board,'fx-ai');continue;}
        pulseBoard(board,'fx-'+ev.kind);
        spawnFx(fxLayer,cells[ev.cell],ev);
      }
      const ratio=clamp(life/maxLife,0,1);
      cells.forEach((b,i)=>{
        const isPacket=i===g.target||i===g.decoy;
        const isVirus=i===g.virus;
        const text=i===g.target?g.symbol:isVirus?'×':i===g.decoy?shapes[round%4]:keys[i].toUpperCase();
        const sig=text+':'+(isPacket?1:isVirus?2:0)+':'+round;
        if(b.dataset.value!==sig){
          b.dataset.value=sig;
          b.textContent=text;
          b.className=isPacket?'packet':isVirus?'virus':'';
          if(b.className){
            const key=document.createElement('small');
            key.textContent=keys[i].toUpperCase();
            b.append(key);
          }
          b.ariaLabel=keys[i]+' '+text;
        }
        if(isPacket){
          b.style.setProperty('--life',ratio.toFixed(3));
          b.classList.toggle('urgent',ratio<.32);
        }else if(b.style.getPropertyValue('--life')){
          b.style.removeProperty('--life');
          b.classList.remove('urgent');
        }
      });
    }
  });
}

export function quick(l,rng){
  let t,delay,deadline,wait=0,signal,decoy,last=null;
  const goal=l<=4?3:l<=8?4:5;
  const g={firePad:true,keys:action,you:0,ai:0,metrics:{falseStarts:0,times:[]}};
  const isTrick=()=>!wait&&!g.go&&((decoy&&t/delay>.24&&t/delay<.38)||(decoy===2&&t/delay>.62&&t/delay<.76));
  const wrongSymbol=()=>shapes[(shapes.indexOf(signal)+1)%4];
  function arm(){
    t=0;delay=2+rng()*2.8;
    deadline=([520,480,450,430,410][Math.min(4,g.you+g.ai)]-(l-1)*9+rng()*60)/1000;
    signal=shapes[Math.floor(rng()*4)];
    decoy=l<5?Math.floor(rng()*3):2;
    g.go=false;last=null;
    g.message='Bei Grün'+(l>=7?' mit '+signal:'')+' auf den Kreis tippen oder Leertaste drücken.';
  }
  function point(win){
    const limit=Math.round(1000*deadline);
    if(win){
      const ms=Math.max(0,Math.round(1000*(t-delay)));
      const margin=Math.max(0,limit-ms);
      g.you++;g.metrics.times.push(ms);
      last={kind:'win',ms,limit,margin,summary:`Letzter Treffer: ${ms} ms`};
      g.message=`Treffer! ${ms} ms`+(margin?` (${margin} ms schneller als Eleven).`:' – knapp vor Eleven!');
    }else if(g.go){
      g.ai++;
      last={kind:'slow',limit,lateMs:0,summary:`Zu langsam (Eleven: ${limit} ms)`};
      g.message=`Zu langsam! Eleven zog nach ${limit} ms.`;
    }else{
      g.ai++;
      if(isTrick()){
        const shown=wrongSymbol();
        last={kind:'trick',target:signal,shown,summary:l>=7?`Täuschung: ${shown} statt ${signal}`:'Auf BUH! reingefallen'};
        g.message=l>=7?`Täuschung! Falsches Symbol (${shown}) – nur bei Grün mit ${signal} drücken.`:'Täuschung! Nicht bei BUH! drücken – warte auf Grün.';
      }else{
        const earlyMs=Math.max(1,Math.round(1000*(delay-t)));
        last={kind:'early',earlyMs,summary:`Fehlstart (${earlyMs} ms zu früh)`};
        g.message=`Fehlstart! ${earlyMs} ms zu früh – warte auf Grün`+(l>=7?' mit '+signal:'')+'.';
      }
    }
    g.note=win?850:120;
    if(g.you>=goal||g.ai>=goal)g.outcome=win?'win':'loss';
    wait=1.35;
  }
  arm();
  return Object.assign(g,{
    score:()=>`Du ${g.you} : ${g.ai} KI · Ziel ${goal}`+(g.outcome&&last?' · '+last.summary:''),
    rearm(){if(!wait)arm();},
    act(i,down){
      if(!down)return;
      if(wait){
        if(last?.kind==='slow'&&!last.lateMs){
          const lateMs=Math.max(1,Math.round(1000*(t-delay-deadline)));
          const yourMs=last.limit+lateMs;
          last.lateMs=lateMs;
          last.summary=`${lateMs} ms zu langsam (Du ${yourMs} ms · Eleven ${last.limit} ms)`;
          g.message=`${lateMs} ms zu langsam! (Du ${yourMs} ms · Eleven ${last.limit} ms)`;
          wait=Math.max(wait,.85);
        }
        return;
      }
      if(!g.go)g.metrics.falseStarts++;
      point(g.go);
    },
    step(dt){
      if(wait){
        t+=dt;
        wait=Math.max(0,wait-dt);
        if(!wait)arm();
        return;
      }
      t+=dt;
      if(!g.go&&t>=delay){g.go=true;g.note=1040;}
      if(t>=delay+deadline)point(false);
    },
    render({circle,label,reactor}){
      if(wait&&last){
        const color=last.kind==='win'?green:last.kind==='slow'?'#f29f38':red;
        reactor?.(color);
        circle(360,190,132,color);
        if(last.kind==='win'){
          label(last.ms+' ms',360,172,58,'#071219');
          label('TREFFER!',360,224,28,'#071219');
          label(last.margin?`${last.margin} ms SCHNELLER ALS ELEVEN`:'KNAPP VOR ELEVEN!',360,375,32,green);
        }else if(last.kind==='slow'){
          label(last.lateMs?`+${last.lateMs} ms`:'ZU LANGSAM',360,172,last.lateMs?56:44,'#071219');
          label(last.lateMs?'ZU LANGSAM':`KI: ${last.limit} ms`,360,224,28,'#071219');
          label(last.lateMs?`DU ${last.limit+last.lateMs} ms · ELEVEN ${last.limit} ms`:`ELEVEN ZOG NACH ${last.limit} ms`,360,375,32,'#ffcd49');
        }else if(last.kind==='trick'){
          label('TÄUSCHUNG!',360,172,42,'#071219');
          label(l>=7?'ZIEL  '+last.target:'NICHT BEI BUH!',360,224,28,'#071219');
          label(l>=7?`FALSCHES SYMBOL (${last.shown})`:'AUF BUH! REINGEFALLEN',360,375,32,'#ff7a84');
        }else{
          label('ZU FRÜH!',360,172,48,'#071219');
          label(`-${last.earlyMs} ms`,360,224,30,'#071219');
          label(`FEHLSTART · ${last.earlyMs} ms VOR GRÜN`,360,375,32,'#ff7a84');
        }
        return;
      }
      const trick=isTrick();
      const wrong=l>=7&&trick;
      const color=g.go||wrong?green:trick?'#ffcd49':red;
      reactor?.(color);
      circle(360,190,132,color);
      label(g.go?(l>=7?signal:'FEUER'):wrong?wrongSymbol():trick?'BUH!':'STOP',360,190,72,'#071219');
      label(l>=7?'NUR BEI GRÜN MIT  '+signal:'BEI GRÜN HIER TIPPEN',360,382,40);
    }
  });
}

export function energy(l,rng){
  let attempt=0,phase,base,t=0,wait=0;
  const goal=l<6?5:l<10?6:7;
  const g={labels:['HALTEN → LOSLASSEN'],keys:action,you:0,errors:0,metrics:{deviation:0}};
  function reset(){
    g.value=0;g.hold=false;t=0;
    g.width=Math.max(.05,.15-attempt*.014)*(1-(l-1)*.025);
    base=.42+g.width/2+rng()*(.48-g.width);phase=rng()*6;
    g.speed=(.36+attempt*.04)*(1+(l-1)*.025);
    g.moving=attempt>=Math.max(0,3-l)?Math.min(.13,.05+attempt*.012):0;
    g.zone=base;
    g.message='Halte die Taste und lasse im gestreiften Feld los.';
  }
  function judge(){
    g.hold=false;
    const error=Math.abs(g.value-g.zone);
    g.metrics.deviation+=error;
    if(error<=g.width/2){g.you++;g.note=760;g.message='Volltreffer!';}
    else {g.errors++;g.note=120;g.message=g.value<g.zone?'Zu früh!':'Überladung!';}
    if(g.you>=goal||g.errors>=3)g.outcome=g.you>=goal?'win':'loss';
    wait=.75;attempt++;
  }
  reset();
  return Object.assign(g,{
    score:()=>`Treffer ${g.you}/${goal} · Fehler ${g.errors}/3`,
    release(){if(g.hold)reset();},
    act(i,down){if(wait)return;if(down)g.hold=true;else if(g.hold)judge();},
    step(dt){
      if(wait){wait=Math.max(0,wait-dt);if(!wait)reset();return;}
      t+=dt;
      const angle=t*(l>=8?2.3:1.55)+phase;
      g.zone=clamp(base+Math.sin(angle)*g.moving,g.width/2,.98-g.width/2);
      g.dir=Math.cos(angle);
      if(g.hold){
        g.value+=Math.max(.08,g.speed*(1+.55*Math.sin(t*(2.6+attempt*.15)+phase)))*dt;
        if(g.value>=1)judge();
      }
    },
    render({rect,label,accent}){
      const x=45+g.zone*630;
      rect(45,150,630,120,'#253642');
      rect(45,160,630*g.value,100,accent);
      rect(x-315*g.width,138,630*g.width,144,green);
      for(let j=4;j<630*g.width;j+=9)rect(x-315*g.width+j,145,3,130,'#05724f');
      rect(42+630*g.value,122,6,176,'#ffffff');
      label(g.moving?(Math.abs(g.dir)<.3?'↔':g.dir>0?'→':'←'):'ZIEL',x,78,44);
      label(Math.round(g.value*100)+' %',360,354,56);
    }
  });
}
