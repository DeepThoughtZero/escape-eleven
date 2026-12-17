import {clamp} from './arcade.js';
const action={' ':0};
const green='#00f58a', red='#ff4856';
const shapes=['▲','◆','●','✚'];

export function reflex(l,rng,training){
  const goal=[5,7,9,10,11,12,12,13,14,14,15,16][l-1];
  let charge=0,life,round=0;
  const g={cells:true,keys:{},you:0,ai:0,metrics:{errors:0}};
  const keys='1234qwerasdfyxcv';
  [...keys].forEach((key,i)=>g.keys[key]=i);
  function spawn(){
    const available=Array.from({length:16},(_,i)=>i);
    const pick=()=>available.splice(Math.floor(rng()*available.length),1)[0];
    g.target=pick();
    g.virus=rng()<Math.min(.55,.3+g.you*.03)?pick():-1;
    g.decoy=l>=6?pick():-1;
    g.symbol=shapes[round++%4];
    life=Math.max(.8,1.7-g.you*.09)*(1+(4-l)*.042)*(training?1.8:1);
    g.message=l>=6?'Nur '+g.symbol+' antippen! × kostet einen Punkt.':'Tippe das helle Paket an. Meide das violette ×.';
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
  let t,delay,deadline,wait=0,signal,decoy;
  const goal=l<3?2:l<=6?3:l<=9?4:5;
  const g={labels:['FEUER'],keys:action,you:0,ai:0,metrics:{falseStarts:0,times:[]}};
  function arm(){
    t=0;delay=2+rng()*2.8;
    deadline=([520,480,450,430,410][Math.min(4,g.you+g.ai)]+(4-l)*(l<4?85:12)+rng()*60)/1000*(training?1.7:1);
    signal=shapes[Math.floor(rng()*4)];
    decoy=l<3?0:l<6?Math.floor(rng()*3):2;
    g.go=false;
    g.message=l>=7?'Nur bei Grün mit '+signal+' und Freigabeton!':'Nur bei Grün mit FEUER drücken!';
  }
  function point(win){
    if(win){g.you++;g.metrics.times.push(Math.round(1000*(t-delay)));}
    else g.ai++;
    g.note=win?850:120;
    g.message=win?'Treffer! '+g.metrics.times.at(-1)+' ms':g.go?'Eleven war schneller.':'Fehlstart! Warte auf die Freigabe.';
    if(g.you>=goal||g.ai>=goal)g.outcome=win?'win':'loss';
    wait=.95;
  }
  arm();
  return Object.assign(g,{
    score:()=>`Du ${g.you} : ${g.ai} KI · Ziel ${goal}`,
    rearm(){if(!wait)arm();},
    act(i,down){if(!down||wait)return;if(!g.go)g.metrics.falseStarts++;point(g.go);},
    step(dt){
      if(wait){wait=Math.max(0,wait-dt);if(!wait)arm();return;}
      t+=dt;
      if(!g.go&&t>=delay){g.go=true;g.note=1040;}
      if(t>=delay+deadline)point(false);
    },
    render({circle,label}){
      const trick=!wait&&!g.go&&((decoy&&t/delay>.24&&t/delay<.38)||(decoy===2&&t/delay>.62&&t/delay<.76));
      const wrong=l>=7&&trick;
      const color=wait?'#637272':g.go||wrong?green:trick?'#ffcd49':red;
      circle(360,190,154,color+'27');circle(360,190,127,color);
      label(wait?'…':g.go?(l>=7?signal:'FEUER'):wrong?shapes[(shapes.indexOf(signal)+1)%4]:trick?'BUH!':'STOP',360,190,70,'#071219');
      label(l>=7?'ZIEL  '+signal:'NUR BEI GRÜN',360,375,38);
    }
  });
}

export function energy(l,rng,training){
  let attempt=0,phase,base,t=0,wait=0;
  const goal=l<4?l+1:l<8?5:l<11?6:7;
  const g={labels:['HALTEN → LOSLASSEN'],keys:action,you:0,errors:0,metrics:{deviation:0}};
  function reset(){
    g.value=0;g.hold=false;t=0;
    g.width=Math.max(.05,.15-attempt*.014)*(l<4?1+(4-l)*.24:1-(l-4)*.035)*(training?1.6:1);
    base=.42+g.width/2+rng()*(.48-g.width);phase=rng()*6;
    g.speed=(.36+attempt*.04)*(1+(l-4)*.035)*(training?.67:1);
    g.moving=attempt>=Math.max(0,6-l)?Math.min(.13,.05+attempt*.012):0;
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
      const angle=t*(l>=9?2.3:1.55)+phase;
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
