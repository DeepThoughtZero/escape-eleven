const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const http = require('node:http');
const fs = require('node:fs');
const types = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.woff2':'font/woff2','.json':'application/json','.webp':'image/webp','.mp3':'audio/mpeg','.mp4':'video/mp4'};
const screenshots = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'eleven-probe-'));
const root = path.resolve(__dirname, '../site');
let swNext = false;
const server = http.createServer((req,res) => {
  const file = path.resolve(root, req.url.slice('/revanche/'.length) || 'index.html');
  if (!req.url.startsWith('/revanche/') || !file.startsWith(root + path.sep) || !fs.existsSync(file)) {
    res.writeHead(404).end(); return;
  }
  res.setHeader('Content-Type',types[path.extname(file)] || 'application/octet-stream');
  if (swNext && file.endsWith(path.sep + 'sw.js')) {
    res.end(fs.readFileSync(file, 'utf8').replace(/eleven-revanche-v\d+/, 'eleven-revanche-v999'));
    return;
  }
  fs.createReadStream(file).pipe(res);
});
async function check() {
  const options = process.env.ELEVEN_CHROME ? {executablePath:process.env.ELEVEN_CHROME} : {};
  const browser = await chromium.launch(options);
  try {
    const errors = [];
    // Optional part names (entry show play qa probe) let the parts run side by side.
    const only = process.argv.slice(2);
    const runs = part => !only.length || only.includes(part);
    if (runs('entry')) await require('./entry.cjs')(browser,'http://127.0.0.1:'+server.address().port+'/revanche/',screenshots);
    if (runs('show')) await require('./show.cjs')(browser,'http://127.0.0.1:'+server.address().port+'/revanche/',screenshots);
    if (runs('play')) await require('./play.cjs')(browser,'http://127.0.0.1:'+server.address().port+'/revanche/',screenshots);
    if (runs('qa')) await require('./qa.cjs')(browser,'http://127.0.0.1:'+server.address().port+'/revanche/',screenshots,{setSwNext:v=>{swNext=v;}});
    if (!runs('probe')) return;
    const page = await browser.newPage({reducedMotion:'reduce'});
    page.setDefaultTimeout(3000);
    page.on('pageerror', e => errors.push(e.message));
    page.on('response', r => { if (!r.ok()) errors.push(r.url()); });
    await page.goto('http://127.0.0.1:' + server.address().port + '/revanche/probe.html');
    await page.evaluate(() => document.fonts.ready);
    for (const [width,height] of [[360,640],[390,844],[768,1024],[844,390],[1280,720],[1920,1080]]) {
      await page.setViewportSize({width,height});
      await page.click('#run');
      const fit = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.scrollHeight]);
      console.log(width,height,fit);
      await page.screenshot({path:path.join(screenshots, width + '.png')});
      assert.deepEqual(fit,[width,height]);
      await page.click('.active');
      await page.click('#save');
      await page.reload();
      assert.equal(await page.textContent('#score'),'1 / 6');
      await page.click('#run');
      await page.click('#run');
      await page.keyboard.press('1');
      assert.equal(await page.textContent('#score'),'1 / 6');
      await page.click('#run');
      await page.keyboard.press('1');
      await page.click('#close');
      await page.click('#run');
      assert.equal(await page.textContent('#score'),'2 / 6');
      for (let i=0;i<4;i++) await page.click('.active');
      assert.equal(await page.textContent('#score'),'6 / 6');
      assert.equal(await page.textContent('#errors'),'0 Fehler');
      await page.click('#close');
    }
    assert.deepEqual(errors,[]);
  } finally { await browser.close(); }
}
server.listen(0,'127.0.0.1',()=>check().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>server.close()));
