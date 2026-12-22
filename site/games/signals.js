import {clamp} from './arcade.js';
const action={' ':0};
const green='#00f58a', red='#ff4856';
const shapes=['▲','◆','●','✚'];

export function reflex(l,rng){
  const goal=[10,10,11,11,12,12,13,13,14,15,15,16][l-1];
  let charge=0,life,maxLife=1,round=0,streak=0,fxLayer=null,boardTimer=null;
  const events=[];
  const g={goal,cells:true,keys:{},you:0,ai:0,metrics:{errors:0}};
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
    g.decoy=-1;
    g.symbol=shapes[round++%4];
    maxLife=life=Math.max(.8,1.7-g.you*.09)*(1-(l-1)*.03);
    g.message='Tippe das grüne Paket an. Meide das violette ×.';
  }
  spawn();
  return Object.assign(g,{
    score:()=>`Du ${g.you} : ${g.ai} KI · Ziel ${goal}`,
    release(){clearTimeout(boardTimer);},
    act(i,down){
      if(!down)return;
      if(i===g.target){
        streak++;g.you++;g.note=740;
        pushFx('hit',i,g.symbol,streak>=3?`+1 · ×${streak}`:'+1');
        cue('reflexHit',{streak},740);
        if(g.you===goal)g.outcome='win';
        spawn();
      }else if(i===g.virus){
        streak=0;g.metrics.errors++;g.you=Math.max(0,g.you-1);g.note=140;
        pushFx('error',i,'×','VIRUS -1');
        cue('reflexError',{virus:true},140);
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
      if(board&&board.dataset.heat!==String(Math.min(4,streak>>1)))board.dataset.heat=Math.min(4,streak>>1);
      cells.forEach((b,i)=>{
        const isPacket=i===g.target;
        const isVirus=i===g.virus;
        const text=isPacket?g.symbol:isVirus?'×':keys[i].toUpperCase();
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
  const g={goal,firePad:true,keys:action,you:0,ai:0,metrics:{falseStarts:0,times:[]}};
  const view={state:'',hit:0,cracks:null};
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
    focus:()=>[360,190],
    render({c,label,v}){
      const time=v.t,s=view;
      const verdict=wait&&last,trick=!verdict&&isTrick(),wrong=l>=7&&trick;
      const color=verdict?(last.kind==='win'?green:last.kind==='slow'?'#f29f38':red)
        :g.go||wrong?green:trick?'#ffcd49':red;
      const state=verdict?last.kind:g.go?'go':wrong?'wrong':trick?'trick':'stop';
      if(state!==s.state){
        s.state=state;s.hit=1;
        if(state==='go'){v.ring(360,190,green,420,.5,16,120);v.kick(.035);}
        if(state==='trick'||state==='wrong')v.ring(360,190,color,260,.4,10,120);
        if(state==='win'){
          v.blast(360,190,green,1.5);v.flash('#eafff4',.42,.25);
          for(let i=0;i<6;i++)v.bolt(360,190,360+Math.cos(i*1.05+.3)*420,190+Math.sin(i*1.05+.3)*300,'#8affc9',.35,4);
        }
        if(verdict&&state!=='win'){
          v.shake(12);v.flash('#ff2c3f',.32);
          for(let i=0;i<8;i++)v.burst(360+136*Math.cos(i*.785),190+136*Math.sin(i*.785),[color,'#ffffff'],5,{speed:380,life:.7,angle:i*.785,spread:.8});
          s.cracks=Array.from({length:9},(_,i)=>{
            const a=i*.7+Math.random()*.4;
            return [0,1,2,3].map(n=>{
              const r=138+n*(60+Math.random()*50),b=a+(Math.random()-.5)*.25*n;
              return [360+Math.cos(b)*r,190+Math.sin(b)*r];
            });
          });
        }
      }
      s.hit=Math.max(0,s.hit-v.dt*3.5);
      // The whole street takes the colour of the signal.
      v.glow(360,190,430,color,.34+s.hit*.3);
      if(!v.still&&(state==='go'||state==='win')){
        c.save();c.translate(360,190);c.rotate(time*.5);c.globalCompositeOperation='lighter';c.fillStyle=color;
        for(let i=0;i<14;i++){
          c.rotate(Math.PI/7);c.globalAlpha=.1+.07*Math.sin(time*9+i);
          c.beginPath();c.moveTo(120,-9);c.lineTo(640,-46);c.lineTo(640,46);c.lineTo(120,9);c.fill();
        }
        c.restore();
      }
      if(verdict&&state!=='win'&&s.cracks&&!v.still)
        for(const line of s.cracks)v.neon(p=>line.forEach(([x,y],i)=>i?p.lineTo(x,y):p.moveTo(x,y)),color,1.6,.75);
      // Nervous crosshair. Its rhythm is constant and never hints at the signal.
      const beat=v.still?0:(time*.95)%1;
      if(state==='stop')v.neon(p=>p.arc(360,190,142+(1-beat)*74,0,7),red,3,beat*.6);
      c.save();c.translate(360,190);
      for(const [r,n,way,len] of [[152,40,.35,8],[172,20,-.22,15]]){
        c.save();c.rotate(v.still?0:time*way);c.fillStyle=color;c.globalAlpha=.75;
        for(let i=0;i<n;i++){c.fillRect(r,-2,i%5?len:len+7,4);c.rotate(Math.PI*2/n);}
        c.restore();
      }
      c.restore();
      for(const side of [-1,1])for(let i=0;i<3;i++){
        const near=v.still?.8:.4+.6*Math.max(0,Math.sin(time*5-(2-i)*.9+Math.PI));
        const x=360+side*(214+i*40);
        v.neon(p=>{p.moveTo(x+side*22,150);p.lineTo(x,190);p.lineTo(x+side*22,230);},color,7,near);
      }
      const z=v.still?1:1+s.hit*(state==='go'||state==='win'?.09:.04);
      c.save();c.translate(360,190);c.scale(z,z);
      v.glow(0,0,215,color,.6);
      c.fillStyle='#0a1118';c.beginPath();c.arc(0,0,139,0,7);c.fill();
      const lens=c.createRadialGradient(-38,-52,8,0,0,134);
      lens.addColorStop(0,'#ffffff');lens.addColorStop(.3,color);lens.addColorStop(.86,color);lens.addColorStop(1,'#00000066');
      c.fillStyle=color;c.beginPath();c.arc(0,0,130,0,7);c.fill();
      c.fillStyle=lens;c.beginPath();c.arc(0,0,130,0,7);c.fill();
      v.neon(p=>p.arc(0,0,134,0,7),color,3);
      c.fillStyle='#ffffff4a';c.beginPath();c.ellipse(0,-88,72,22,0,0,7);c.fill();
      c.restore();
      const foot=(text,y,size,tone)=>{
        c.font=`bold ${size}px Rajdhani,sans-serif`;
        const w=Math.min(700,c.measureText(text).width+44);
        v.box(360-w/2,y-size*.62,w,size*1.2,10,'#04080ec8');
        label(text,360,y,size,tone);
      };
      if(verdict){
        const ink='#071219';
        if(last.kind==='win'){
          label(last.ms+' ms',360,172,58,ink);
          label('TREFFER!',360,224,28,ink);
          foot(last.margin?`${last.margin} ms SCHNELLER ALS ELEVEN`:'KNAPP VOR ELEVEN!',375,32,green);
        }else if(last.kind==='slow'){
          label(last.lateMs?`+${last.lateMs} ms`:'ZU LANGSAM',360,172,last.lateMs?56:44,ink);
          label(last.lateMs?'ZU LANGSAM':`KI: ${last.limit} ms`,360,224,28,ink);
          foot(last.lateMs?`DU ${last.limit+last.lateMs} ms · ELEVEN ${last.limit} ms`:`ELEVEN ZOG NACH ${last.limit} ms`,375,32,'#ffcd49');
        }else if(last.kind==='trick'){
          label('TÄUSCHUNG!',360,172,42,ink);
          label(l>=7?'ZIEL  '+last.target:'NICHT BEI BUH!',360,224,28,ink);
          foot(l>=7?`FALSCHES SYMBOL (${last.shown})`:'AUF BUH! REINGEFALLEN',375,32,'#ff7a84');
        }else{
          label('ZU FRÜH!',360,172,48,ink);
          label(`-${last.earlyMs} ms`,360,224,30,ink);
          foot(`FEHLSTART · ${last.earlyMs} ms VOR GRÜN`,375,32,'#ff7a84');
        }
        return;
      }
      label(g.go?(l>=7?signal:'FEUER'):wrong?wrongSymbol():trick?'BUH!':'STOP',360,190,72,'#071219');
      foot(l>=7?'NUR BEI GRÜN MIT  '+signal:'BEI GRÜN HIER TIPPEN',382,38,'#e9f2ee');
    }
  });
}

export function energy(l,rng){
  let attempt=0,phase,base,t=0,wait=0;
  const goal=l<6?5:l<10?6:7;
  const g={labels:['HALTEN → LOSLASSEN'],keys:action,you:0,errors:0,metrics:{deviation:0}};
  const view={you:0,errors:0,show:0,good:false};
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
    focus:()=>[45+630*clamp(g.value,0,1),210],
    render({c,label,accent,v}){
      const time=v.t,s=view,tip=45+630*clamp(g.value,0,1);
      const x=45+g.zone*630,w=630*g.width,left=x-w/2;
      const over=g.value>g.zone+g.width/2,inside=!over&&g.value>=g.zone-g.width/2;
      const plasma=over?'#ff5a3c':inside?'#8affc9':accent;
      if(g.you!==s.you||g.errors!==s.errors){
        const good=g.you>s.you;s.you=g.you;s.errors=g.errors;s.good=good;s.show=1;
        if(good){
          const perfect=Math.abs(g.value-g.zone)<g.width*.12;
          v.blast(tip,210,green,1.2);v.flash('#d9ffee',.3,.25);
          v.pop(perfect?'PERFEKT!':'VOLLTREFFER!',360,70,perfect?'#ffd84a':'#ffffff',58,.8);
          for(let i=0;i<5;i++)v.bolt(tip,210,tip+(i-2)*120,i%2?10:410,'#8affc9',.4,4);
        }else{
          v.blast(tip,210,'#ff4a35',1.3);v.flash('#ff2c3f',.36);v.shake(13);
          v.pop(g.value<g.zone?'ZU FRÜH!':'ÜBERLADUNG!',360,70,'#ff8a7a',54,.8);
          for(let i=0;i<4;i++)v.bolt(tip,210,Math.random()*720,Math.random()*420,'#ff6a4a',.5,3,.35);
        }
      }
      s.show=Math.max(0,s.show-v.dt*1.3);
      v.lean=g.value-.5;
      v.glow(360,210,330,plasma,.1+g.value*.38);
      if(g.hold){
        v.shake(g.value*3.4);
        if(!v.still){
          v.burst(tip,150+Math.random()*120,[plasma,'#ffffff'],1+g.value*2,{speed:170+g.value*260,angle:Math.PI,spread:2,life:.4,gravity:0});
          if(Math.random()<v.dt*(5+g.value*22))v.bolt(tip,210,tip-40-Math.random()*150,Math.random()<.5?138:282,plasma,.13,2,.4);
        }
      }
      // Glass tube with brackets
      v.box(33,140,654,140,20,'#02060ae6');
      const glass=c.createLinearGradient(0,146,0,274);
      glass.addColorStop(0,'#27404f');glass.addColorStop(.2,'#0b1720');glass.addColorStop(.85,'#0a141c');glass.addColorStop(1,'#1d3341');
      v.box(39,146,642,128,16,glass);
      for(let i=0;i<=10;i++)v.box(44+63*i,282,2,i%5?8:15,0,'#8fb3c288');
      if(g.value>.004){
        c.save();c.beginPath();
        if(c.roundRect)c.roundRect(45,152,630,116,12);else c.rect(45,152,630,116);
        c.clip();
        const body=c.createLinearGradient(45,0,tip,0);
        body.addColorStop(0,'#0a1a2a');body.addColorStop(.55,plasma);body.addColorStop(1,'#ffffff');
        c.fillStyle=body;c.fillRect(45,152,tip-45,116);
        c.globalCompositeOperation='lighter';
        for(let n=0;n<4;n++){
          c.beginPath();
          for(let j=0;j<=30;j++){
            const q=45+(tip-45)*j/30;
            const y=210+Math.sin(j*.7+(v.still?0:time*(9+n*3))+n*1.7)*(14+n*11)*(.4+g.value);
            j?c.lineTo(q,y):c.moveTo(q,y);
          }
          c.strokeStyle='#ffffff';c.globalAlpha=.3;c.lineWidth=3;c.stroke();
        }
        c.restore();
        v.glow(tip,210,90+(v.still?0:Math.sin(time*40)*8),plasma,.95);
      }
      // Striped target with locking brackets
      const pulse=v.still?.5:.5+.5*Math.sin(time*7);
      c.save();c.globalAlpha=inside?.55:.3;v.box(left,146,w,128,4,green);c.restore();
      c.save();c.beginPath();c.rect(left,146,w,128);c.clip();c.strokeStyle='#b9ffe0';c.lineWidth=4;c.globalAlpha=.65;
      c.beginPath();const run=v.still?0:time*26%18;
      for(let j=-140;j<w+20;j+=18){c.moveTo(left+j+run,276);c.lineTo(left+j+run+70,144);}
      c.stroke();c.restore();
      v.glow(x,210,w*.9+40,green,.3+pulse*.2+(inside?.35:0));
      const grip=10+pulse*4;
      v.neon(p=>{
        for(const [e,q] of [[1,left],[-1,left+w]]){
          p.moveTo(q+e*13,138-grip);p.lineTo(q,138-grip);p.lineTo(q,282+grip);p.lineTo(q+e*13,282+grip);
        }
      },green,4);
      v.neon(p=>{p.moveTo(tip,128);p.lineTo(tip,292);},'#ffffff',4);
      if(!s.show)label(g.moving?(Math.abs(g.dir)<.3?'↔':g.dir>0?'→':'←'):'ZIEL',x,92,44,green);
      const z=v.still?1:1+g.value*.35+s.show*.15;
      c.save();c.translate(360,356);c.scale(z,z);
      v.glow(0,0,90,plasma,.3+g.value*.5);
      label(Math.round(g.value*100)+' %',0,0,54,s.show?(s.good?green:'#ff8a7a'):'#ffffff');
      c.restore();
    }
  });
}
