const assert = require('node:assert/strict');
module.exports = async function(browser, url, dir) {
  console.log(dir);
  const page=await browser.newPage({viewport:{width:360,height:640},hasTouch:true});
  page.setDefaultTimeout(3000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const tap=selector=>page.locator(selector).first().tap();
  async function shot(name){
    await page.screenshot({path:dir+'/'+name+'.png'});
    const overflow=await page.evaluate(()=>[...document.querySelectorAll('body,main,button,nav')].filter(e=>
      e.scrollWidth>e.clientWidth+2||e.getBoundingClientRect().bottom>innerHeight+1).map(e=>e.tagName+':'+e.className));
    assert.deepEqual(overflow,[],name+JSON.stringify(overflow));
  }
  await page.goto(url);
  await page.evaluate(()=>document.fonts.ready);
  await shot('welcome');
  await tap('.teams button');
  await shot('hub');
  await tap('[data-id="net-4-0"]');
  await tap('dialog button');
  await shot('board');
  const pairs=await page.evaluate(async()=>{
    const {boards}=await import('./app/register.js');
    const {topology}=await import('./games/grid.js');
    const p=boards.find(b=>b.id==='net-4-0');
    return topology(p.rows).edges.flatMap(({i,j},k)=>Array(p.solution[k]).fill([i,j]));
  });
  for (const [k,pair] of pairs.entries()){
    if(k===6){
      await tap('#controls button:nth-child(3)');
      await page.reload();
      await tap('[data-id="net-4-0"]');
      await shot('resumed');
    }
    for(const n of pair) await tap('[data-node="'+n+'"]');
  }
  await page.fill('input','141');
  await tap('#controls button');
  await tap('#controls button');
  assert.equal(await page.textContent('.torch b'),'GRID-84');
  await tap('#controls button');
  await tap('dialog button');
  await page.setViewportSize({width:1280,height:720});
  await shot('desktop');
  for(const l of [4,12]){
    await page.selectOption('select',String(l));
    await tap('[data-id="echo-'+l+'"]');
    await tap('dialog button');
    await shot('echo'+l);
    await tap('#pause');
    await tap('dialog button:last-child');
  }
  assert.deepEqual(errors,[]);
  await page.close();
};
