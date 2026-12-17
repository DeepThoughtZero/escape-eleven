import {clamp} from './arcade.js';
const action={' ':0};
const green='#00f58a', red='#ff4856';
const shapes=['▲','◆','●','✚'];

export function reflex(l,rng,training){
  const goal=[10,10,11,11,12,12,13,13,14,15,15,16][l-1];
  let charge=0,life,round=0;
  const g={cells:true,keys:{},you:0,ai:0,metrics:{errors:0}};
  const keys='1234qwerasdfyxcv';
  [...keys].forEach((key,i)=>g.keys[key]=i);
  function spawn(){
    const available=Array.from({length:16},(_,i)=>i);
    const pick=()=>available.splice(Math.floor(rng()*available.length),1)[0];
    g.target=pick();
    g.virus=rng()<Math.min(.55,.3+g.you*.03)?pick():-1;
    g.decoy=l>=4?pick():-1;
    g.symbol=shapes[round++%4];
    life=Math.max(.8,1.7-g.you*.09)*(1-(l-1)*.03)*(training?1.8:1);
    g.message=l>=4?'Nur '+g.symbol+' antippen! × kostet einen Punkt.':'Tippe das helle Paket an. Meide das violette ×.';
  }
  spawn();
  return Object.assign(g,{
    score:()=>`Du ${g.you} : ${g.ai} KI · Ziel ${goal} · ${g.symbol}`,
    act(i,down){
      if(!down)return;
      if(i===g.target){g.you++;g.note=740;if(g.you===goal)g.outcome='win';spawn();}
      else if(i===g.virus||i===g.decoy){g.metrics.errors++;g.you=Math.max(0,g.you-1);g.note=140;spawn();}
    },
    step(dt){
      life-=dt;
      charge+=dt/Math.max(1.6,2.6-(g.you+g.ai)*.05)/(training?1.7:1);
      if(charge>=1){charge=0;g.ai++;if(g.ai===goal)g.outcome='loss';}
      if(life<=0)spawn();
    },
    render(cells){
      cells.forEach((b,i)=>{
        const text=i===g.target?g.symbol:i===g.virus?'×':i===g.decoy?shapes[round%4]:keys[i].toUpperCase();
        if(b.dataset.value===text)return;
        b.dataset.value=text;
        b.textContent=text;
        b.className=i===g.target||i===g.decoy?'packet':i===g.virus?'virus':'';
        if(b.className){
          const key=document.createElement('small');
          key.textContent=keys[i].toUpperCase();
          b.append(key);
        }
        b.ariaLabel=keys[i]+' '+text;
      });
    }
  });
}

export function quick(l,rng,training){
  let t,delay,deadline,wait=0,signal,decoy,last=null;
  const goal=l<=4?3:l<=8?4:5;
  const g={labels:['FEUER'],keys:action,you:0,ai:0,metrics:{falseStarts:0,times:[]}};
  const isTrick=()=>!wait&&!g.go&&((decoy&&t/delay>.24&&t/delay<.38)||(decoy===2&&t/delay>.62&&t/delay<.76));
  const wrongSymbol=()=>shapes[(shapes.indexOf(signal)+1)%4];
  function arm(){
    t=0;delay=2+rng()*2.8;
    deadline=([520,480,450,430,410][Math.min(4,g.you+g.ai)]-(l-1)*9+rng()*60)/1000*(training?1.7:1);
    signal=shapes[Math.floor(rng()*4)];
    decoy=l<5?Math.floor(rng()*3):2;
    g.go=false;last=null;
    g.message=l>=7?'Nur bei Grün mit '+signal+' und Freigabeton!':'Nur bei Grün mit FEUER drücken!';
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
    render({circle,label}){
      if(wait&&last){
        const color=last.kind==='win'?green:last.kind==='slow'?'#f29f38':red;
        circle(360,190,154,color+'27');circle(360,190,127,color);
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
      const color=wait?'#637272':g.go||wrong?green:trick?'#ffcd49':red;
      circle(360,190,154,color+'27');circle(360,190,127,color);
      label(wait?'…':g.go?(l>=7?signal:'FEUER'):wrong?wrongSymbol():trick?'BUH!':'STOP',360,190,70,'#071219');
      label(l>=7?'ZIEL  '+signal:'NUR BEI GRÜN',360,375,38);
    }
  });
}

export function energy(l,rng,training){
  let attempt=0,phase,base,t=0,wait=0;
  const goal=l<6?5:l<10?6:7;
  const g={labels:['HALTEN → LOSLASSEN'],keys:action,you:0,errors:0,metrics:{deviation:0}};
  function reset(){
    g.value=0;g.hold=false;t=0;
    g.width=Math.max(.05,.15-attempt*.014)*(1-(l-1)*.025)*(training?1.6:1);
    base=.42+g.width/2+rng()*(.48-g.width);phase=rng()*6;
    g.speed=(.36+attempt*.04)*(1+(l-1)*.025)*(training?.67:1);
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
