const assert = require('node:assert/strict');

module.exports = async function(browser, url, dir) {
  const page = await browser.newPage({viewport:{width:320,height:568}, hasTouch:true, reducedMotion:'reduce'});
  page.setDefaultTimeout(4000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  const key = k => page.keyboard.press(k);
  const enter = () => key('Enter');
  const focus = selector => page.locator(selector+':focus').waitFor();
  const shot = name => page.screenshot({path:dir+'/'+name+'.png'});
  await page.goto(url);
  await page.evaluate(() => document.fonts.ready);
  await page.focus('#silent');
  await enter();
  await focus('.teams button');
  await key('Tab');
  await enter();
  await focus('.orders button:first-child');
  await shot('orders');
  await enter();
  await focus('[data-node="0"]');
  await enter();
  await key('ArrowRight');
  await enter();
  assert.equal(await page.locator('.spark').count(),2);
  await shot('first-light');
  for(const arrow of ['ArrowRight','ArrowDown','ArrowLeft']){
    await enter();
    await key(arrow);
    await enter();
  }
  assert.match(await page.textContent('dialog'),/1\/3[\s\S]*Weiter → Code-Echo/);
  await enter();
  // Skip only the waiting time between the visible echo signals.
  await page.evaluate(()=>{
    const real=performance.now.bind(performance);
    let offset=0;
    performance.now=()=>real()+offset;
    window.advance=ms=>new Promise(resolve=>{
      offset+=ms;
      requestAnimationFrame(()=>resolve(document.querySelector('.echo .lit')?.textContent));
    });
  });
  await enter();
  for(const [i,length] of [3,4,4,5,6].entries()){
    const advance=ms=>page.evaluate(ms=>window.advance(ms),ms);
    if(i){
      const result=page.locator('.echo-result');
      assert.match(await result.innerText(),new RegExp('Runde '+i+' geschafft','i'));
      assert.equal(await result.locator('.done').count(),i);
      if(i===1)await shot('echo-success');
      await key('1');
      await advance(1800);
      assert.equal(await result.isVisible(),false);
    }
    const gap=[1050,1000,960,920,880][i];
    const sequence=[await advance(950)];
    while(sequence.length<length)sequence.push(await advance(gap));
    await advance(gap);
    for(const n of sequence)await key(n);
  }
  assert.match(await page.textContent('dialog[open]'),/2\/3[\s\S]*Weiter → Schnellzieher/);
  await enter();
  await page.evaluate(()=>{
    const draw=CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText=function(text,...args){
      if(args[1]===190 || args[1]===172)window.fire=text==='FEUER';
      draw.call(this,text,...args);
    };
  });
  await enter();
  await shot('fire-pad');
  for(let i=0;i<3;i++){
    await page.waitForFunction(()=>window.fire,null,{timeout:8500});
    if(i===0)await page.locator('.fire-pad').tap({timeout:1500});
    else await key(i===1?'Enter':'Space');
    await page.waitForFunction(()=>!window.fire || document.querySelector('.victory'));
  }
  await page.waitForSelector('.victory');
  assert.match(await page.textContent('dialog[open]'),/Revanche gewonnen!.*3\/3/s);
  assert.equal(await page.locator('.transmission').count(),2);
  await shot('short-complete');
  await enter();
  await shot('tiny-hub');
  assert.ok(await page.evaluate(()=>{
    const panel=document.querySelector('.hub').getBoundingClientRect();
    return panel.bottom<=innerHeight && [...document.querySelectorAll('.missions button')].every(b=>{
      const r=b.getBoundingClientRect();
      return r.bottom<panel.bottom && r.right<panel.right && r.height>=48 && b.scrollWidth<=b.clientWidth;
    });
  }));
  await page.evaluate(async()=>{
    const {boards}=await import('./app/register.js');
    const {tasks}=await import('./app/campaign.js');
    const p=JSON.parse(localStorage.getItem('escape-eleven:slot-0'));
    p.level=4;
    for(const t of tasks.filter(t=>t.level<4 && t.art<7))p.wins[t.id]='regular';
    for(const id of ['pong','data','echo','quick','balance','catch'])p.wins[id+'-4']='regular';
    p.boards['net-4-0']={attemptId:'123-456',elapsed:500,snapshot:{
      w:boards.find(b=>b.id==='net-4-0').solution,past:[],future:[],phase:'lock',failures:0,hints:0
    }};
    localStorage.setItem('escape-eleven:slot-0',JSON.stringify(p));
  });
  const resume=async()=>{
    await page.reload();
    await page.click('#enter');
    await page.click('[data-id="net-4-0"]');
    await page.waitForSelector('.lock input');
    assert.equal(await page.locator('.grid[inert] path').count(),14);
  };
  await resume();
  await shot('tiny-lock');
  for(const value of ['000','111']){
    await page.fill('input',value);
    await enter();
  }
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('escape-eleven:slot-0')).boards['net-4-0'].snapshot.failures===2);
  await resume();
  assert.match(await page.textContent('#radio'),/141/);
  await page.fill('input','141');
  await enter();
  await page.waitForSelector('dialog[open].victory');
  await shot('tiny-assisted');
  assert.equal(await page.locator('.victory details').evaluate(el=>el.open),false);
  await page.click('.victory summary');
  assert.ok(await page.locator('.victory details p').isVisible());
  const result=await page.textContent('dialog');
  assert.match(result,/Mit Hilfe/);
  assert.match(result,/Level 5 → Level 6/);
  assert.doesNotMatch(result,/Bestwert|Drahtgitter|Link/);
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('escape-eleven:slot-0')).wins['net-4-0']==='help');
  assert.deepEqual(errors,[]);
  await page.close();
};
