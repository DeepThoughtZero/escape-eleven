// Screen coordinates. Positive Y points down. Only the owning pointer can steer.
export function axes(dx,dy,radius,vertical=false) {
  const x=vertical?0:dx;
  const length=Math.hypot(x,dy);
  const reach=Math.min(1,length/Math.max(radius,1));
  const strength=Math.max(0,(reach-.14)/.86);
  return {x:x/(length||1)*strength,y:dy/(length||1)*strength};
}

export function joystick(parent,vertical,move,signal) {
  const pad=document.createElement('div');
  pad.className='stick'+(vertical?' vertical':'');
  pad.role='group';
  pad.ariaLabel=vertical?'Spielknüppel nach oben und unten':'Spielknüppel für vier Richtungen';
  pad.innerHTML='<i></i><b></b>';
  const thumb=pad.querySelector('b');
  let owner=null;
  function steer(e){
    if(e.pointerId!==owner)return;
    const rect=pad.getBoundingClientRect();
    const radius=rect.width*.266;
    const {x,y}=axes(e.clientX-rect.left-rect.width/2,e.clientY-rect.top-rect.height/2,radius,vertical);
    thumb.style.transform=`translate(${x*radius}px,${y*radius}px)`;
    move(x,y);
  }
  function release(e){
    if(owner===null || e?.pointerId!=null&&e.pointerId!==owner)return;
    const pointer=owner;
    owner=null;
    if(pad.hasPointerCapture(pointer))pad.releasePointerCapture(pointer);
    thumb.style.transform='';
    pad.classList.remove('held');
    move(0,0);
  }
  pad.addEventListener('pointerdown',e=>{
    if(owner!==null||e.button!==0)return;
    e.preventDefault();
    owner=e.pointerId;
    pad.setPointerCapture(owner);pad.classList.add('held');steer(e);
  },{signal});
  pad.addEventListener('pointermove',steer,{signal});
  for(const name of ['pointerup','pointercancel','lostpointercapture'])pad.addEventListener(name,release,{signal});
  pad.addEventListener('contextmenu',e=>e.preventDefault(),{signal});
  window.addEventListener('resize',release,{signal});
  window.addEventListener('blur',release,{signal});
  signal.addEventListener('abort',release,{once:true});
  parent.classList.add('steer');
  parent.append(pad);
  return release;
}
