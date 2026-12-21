const assert = require('node:assert/strict');
module.exports = async function(browser, url, dir) {
  console.log(dir);
  const page=await browser.newPage({viewport:{width:360,height:640},hasTouch:true});
  page.setDefaultTimeout(3000);
  const errors=[];
  page.on('pageerror',e=>{errors.push(e.message);console.log(e.message);});
  const tap=selector=>page.locator(selector).first().tap();
  async function resize(size){
    await page.evaluate(()=>document.fullscreenElement && document.exitFullscreen());
    await page.setViewportSize(size);
  }
  async function shot(name){
    await page.screenshot({animations:'disabled',path:dir+'/'+name+'.png'});
    const overflow=await page.evaluate(()=>[...document.querySelectorAll('body,main,button,nav')].filter(e=>
      e.scrollWidth>e.clientWidth+2||e.getBoundingClientRect().bottom>innerHeight+1).map(e=>e.tagName+':'+e.className));
    assert.deepEqual(overflow,[],name+JSON.stringify(overflow));
  }
  await page.addInitScript(()=>{
    window.clips=[];
    document.addEventListener('playing',e=>{if(e.target instanceof HTMLVideoElement)window.movie=true;},true);
    const play=HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play=function(){
      if(this instanceof HTMLAudioElement)this.addEventListener('playing',()=>window.clips.push(this),{once:true});
      return play.call(this);
    };
  });
  await page.goto(url);
  await page.evaluate(()=>document.fonts.ready);
  await page.waitForFunction(()=>window.movie&&document.querySelector('video').currentTime>0);
  await shot('cover');
  await resize({width:1280,height:720});
  await shot('intro-wide');
  await resize({width:360,height:640});
  await tap('#enter');
  await page.waitForFunction(()=>window.clips.some(a=>a.src.endsWith('/hello.mp3')));
  await shot('welcome');
  await tap('#sound');
  assert.ok(await page.evaluate(()=>window.clips.every(a=>a.paused)));
  await tap('#sound');
  await page.emulateMedia({reducedMotion:'reduce'});
  await tap('.teams button');
  await page.click('.orders button:nth-child(2)');
  assert.equal(await page.textContent('.hub h2'),'Level 1');
  assert.equal(await page.locator('.missions [data-id^="net-"]').count(),1);
  await shot('hub');
  for(const width of [768,1920]){
    await resize({width,height:1080});
    await shot('board-count-'+width);
    const count=page.locator('.team-board span');
    assert.ok(await count.evaluate(el=>el.offsetHeight<=parseFloat(getComputedStyle(el).lineHeight)+1));
  }
  await resize({width:360,height:640});
  await tap('#map');await shot('atlas');
  assert.equal(await page.locator('.districts button:enabled').count(),1);
  assert.equal(await page.locator('.districts button:nth-child(4)').isDisabled(),true);
  await tap('dialog nav button');
  await tap('#menu');await tap('dialog button:nth-child(3)');await shot('week');
  await tap('dialog nav button:last-child');await tap('dialog button:last-child');
  assert.ok(await page.evaluate(()=>document.querySelector('video').paused));
  // Preload three cleared districts for the original lock and drag tests.
  await page.evaluate(async()=>{
    const {tasks}=await import('./app/campaign.js');
    const p=JSON.parse(localStorage.getItem('escape-eleven:slot-0'));
    for(const t of tasks.filter(t=>t.level<4 && t.art<7))p.wins[t.id]='regular';
    p.level=4;
    localStorage.setItem('escape-eleven:slot-0',JSON.stringify(p));
  });
  await page.reload();await tap('#enter');
  await tap('[data-id="net-4-0"]');
  await tap('dialog button');
  await shot('board');
  const pairs=await page.evaluate(async()=>{
    const {boards}=await import('./app/register.js');
    const {topology}=await import('./games/grid.js');
    const p=boards.find(b=>b.id==='net-4-0');
    return topology(p.rows).edges.flatMap(({i,j},k)=>Array(p.solution[k]).fill([i,j]));
  });
  // Drag the first band using a touch pointer, then finish by tapping.
  const touch=await page.context().newCDPSession(page);
  for(const [index,n] of pairs[0].entries()){
    const {x,y,width,height}=await page.locator('[data-node="'+n+'"]').boundingBox();
    await touch.send('Input.dispatchTouchEvent',{
      type:index?'touchMove':'touchStart',touchPoints:[{x:x+width/2,y:y+height/2}]
    });
  }
  await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await page.waitForSelector('.grid path',{state:'attached'});
  await touch.detach();
  for (const [k,pair] of pairs.entries()){
    if(!k)continue;
    if(k===6){
      await tap('#controls button:nth-child(3)');
      await page.reload();
      await tap('#enter');
      await tap('[data-id="net-4-0"]');
      await shot('resumed');
    }
    for(const n of pair) await tap('[data-node="'+n+'"]');
  }
  if(!await page.locator('input').count())console.log(errors,await page.textContent('main'));
  await page.fill('input','141');
  await tap('#controls button');
  await page.waitForSelector('dialog[open]');
  assert.match(await page.textContent('dialog'),/GRID-84/);
  await shot('win-mobile');
  await resize({width:1280,height:720});
  await shot('win-desktop');
  await tap('dialog button');
  await shot('desktop');
  await page.evaluate(async()=>{
    const {tasks,fresh}=await import("./app/campaign.js");
    const p=fresh();p.team=0;p.stage=2;
    for(const t of tasks)p.wins[t.id]="regular";
    localStorage.setItem("escape-eleven:slot-0",JSON.stringify(p));
  });
  await page.reload();await tap("#enter");
  for(const l of [4,12]){
    await tap('#map');
    await tap('.districts button:nth-child('+l+')');
    await tap('[data-id="echo-'+l+'"]');
    await tap('dialog button');
    await shot('echo'+l);
    await tap('#pause');
    await tap('dialog button:last-child');
  }
  await resize({width:360,height:640});
  await shot('master');
  for(const id of ['pong','data','reflex','echo','energy','quick','catch','balance']){
    await tap('[data-id="'+id+'-12"]');
    await tap('dialog button');
    await shot(id);
    if(id==='reflex'){
      assert.equal(await page.locator('#field.cells button.packet').count(),1,'only one green packet shown');
      const target=page.locator('#field.cells button.packet').first();
      const box=await target.boundingBox();
      const touch=await page.context().newCDPSession(page);
      await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:box.x+box.width/2,y:box.y+box.height/2}]});
      assert.match(await page.textContent('#hud'),/^Du 1 :/,'reflex hits immediately on touchStart');
      await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      await touch.detach();
    }
    await page.click('#pause');
    await page.click('dialog button:first-child');
    await tap('#pause');
    await tap('dialog button:nth-child(2)');
    await tap('#pause');
    await tap('dialog button:last-child');
    await tap('[data-id="'+id+'-12"]');
    assert.deepEqual(await page.locator('dialog nav button').allTextContents(),['Start','Zurück']);
    await tap('dialog button:last-child');
  }
  await tap('[data-id="net-12-0"]');
  await tap('dialog button');
  for(let i=0;i<3;i++)await tap('#controls button:nth-child(4)');
  await shot('tip');
  await tap('.zoom-toggle');
  assert.ok(await page.locator('.viewport').evaluate(v=>v.scrollWidth>v.clientWidth));
  await tap('.zoom-toggle');
  await tap('#pause');
  await tap('dialog button:last-child');
  await page.evaluate(async()=>{
    const {boards}=await import('./app/register.js');
    const {topology}=await import('./games/grid.js');
    const click=sel=>document.querySelector(sel).click();
    click('#menu');click('dialog button:nth-child(2)');
    for(const p of boards){
      click('#map');
      click('.districts button:nth-child('+p.level+')');
      if(p.id==="final"){click("#menu");click("dialog button:first-child");click("#menu");click("dialog button:nth-child(6)");click("dialog button");}
      else
      click('[data-id="'+p.id+'"]');
      if(document.querySelector('dialog').open)click('dialog button');
      for(const [k,{i,j}] of topology(p.rows).edges.entries()){
        for(let n=0;n<p.solution[k];n++){
          click('[data-node="'+i+'"]');click('[data-node="'+j+'"]');
        }
      }
      if(p.level===4){
        document.querySelector('input').value=['141','151','173'][+p.id.at(-1)];
        click('#controls button');
      }
      if(!document.querySelector('dialog').open)throw Error('missing victory '+p.id);
      click('dialog button');
    }
  });
  await shot('twelve');
  await tap('dialog nav button');await tap('dialog nav button:first-child');
  await shot('series');await tap('dialog button:last-child');await tap('dialog button:last-child');
  for(const [width,height] of [[844,390],[768,1024],[1280,720],[1920,1080]]){
    await resize({width,height});
    await shot('hub-'+width);
    await tap('[data-id="pong-12"]');
    await tap('dialog button');
    await shot('pong-'+width);
    await tap('#pause');
    await tap('dialog button:last-child');
  }
  await resize({width:360,height:640});
  for(const id of ['pong','data']){
    await page.click('[data-id="'+id+'-12"]');
    await page.click('dialog button');

      const touch=await page.context().newCDPSession(page);
      const box=await page.locator('.stick').boundingBox();
      const finger=(type,x=0,y=0)=>touch.send('Input.dispatchTouchEvent',{type,
        touchPoints:type==='touchEnd'||type==='touchCancel'?[]:
          [{x:box.x+box.width/2+x,y:box.y+box.height/2+y}]});
      await finger('touchStart');
      await finger('touchMove',id==='pong'?0:45,id==='pong'?-40:0);
      await page.waitForSelector('.stick.held');
      const offset=()=>page.locator('.stick b').evaluate(b=>b.style.transform);
      assert.ok((await offset()).includes('px'));
      await shot(id+'-stick');
      await finger(id==='pong'?'touchEnd':'touchCancel');
      await page.waitForSelector('.stick:not(.held)');
      assert.equal(await offset(),'');
      if(id==='pong'){
        const railBox=await page.locator('.paddle-rail').boundingBox();
        const canvasBox=await page.locator('#field canvas').boundingBox();
        assert.ok(railBox.x+railBox.width<=canvasBox.x+1,'paddle rail sits left of canvas');
        await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:railBox.x+railBox.width/2,y:railBox.y+railBox.height*.2}]});
        await page.waitForSelector('.paddle-rail.held');
        await touch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:railBox.x+railBox.width/2,y:railBox.y+railBox.height*.8}]});
        await shot('pong-rail');
        await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
        await page.waitForSelector('.paddle-rail:not(.held)');
      }
      await touch.detach();

    await page.click('#pause');
    await page.click('dialog button:last-child');
  }
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('escape-eleven:slot-0')).stage===3);
  assert.equal(await page.textContent('#storage'),'');
  await resize({width:1280,height:720});
  await tap('#map');await shot('map-wide');await tap('dialog nav button');
  const hash=await page.evaluate(async()=>{
    const {code,tasks}=await import('./app/campaign.js');
    return code(tasks[124],182);
  });
  const guest=await browser.newPage({reducedMotion:'reduce'});
  await guest.goto(url+'#'+hash);
  await guest.click('#enter');await guest.click('.teams button');
  assert.match(await guest.textContent('dialog'),/Gastprobe · ohne Wertung · Level 12/);
  await guest.click('dialog button:last-child');
  assert.equal(await guest.textContent('.hub h2'),'Level 1');
  await guest.click('#menu');
  await guest.getByText('Profile',{exact:true}).click();
  const file=guest.waitForEvent('download');
  await guest.getByText('Export',{exact:true}).click();
  const path=await (await file).path();
  await guest.click('dialog button:nth-child(2)');
  await guest.click('#slots');
  const picker=guest.waitForEvent('filechooser');
  await guest.getByText('Import',{exact:true}).click();
  await (await picker).setFiles(path);
  await guest.getByText('Ersetzen',{exact:true}).click();
  await guest.waitForFunction(()=>JSON.parse(localStorage.getItem('escape-eleven:slot-1'))?.team===0);
  await guest.click('#slots');
  await guest.getByText('Reset',{exact:true}).click();
  await guest.getByText('Löschen',{exact:true}).click();
  await guest.waitForFunction(()=>JSON.parse(localStorage.getItem('escape-eleven:slot-1')).team===null);
  assert.equal(await guest.evaluate(()=>JSON.parse(localStorage.getItem('escape-eleven:slot-0')).team),0);
  await guest.close();
  assert.deepEqual(errors,[]);
  await page.close();
};
