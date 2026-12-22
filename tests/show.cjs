// Stagecraft: moving avatars, skippable full-screen moments and quiet fallbacks.
const assert = require('node:assert/strict');
module.exports = async function(browser, url, dir) {
  const errors = [], missing = [];
  async function open(options = {}) {
    const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, serviceWorkers: 'block', ...options });
    const page = await context.newPage();
    page.setDefaultTimeout(8000);
    page.on('pageerror', e => errors.push(e.message));
    page.on('response', r => { if (r.status() === 404 && !r.url().endsWith('favicon.ico')) missing.push(r.url()); });
    await page.goto(url);
    return page;
  }
  const stats = (page, n) => page.evaluate(async n => {
    const { tasks, fresh } = await import('./app/campaign.js');
    const p = fresh();
    Object.assign(p, { team: 1, level: n, sound: false });
    for (const t of tasks.filter(t => t.level < n && t.art < 7)) p.wins[t.id] = 'regular';
    localStorage.setItem('escape-eleven:slot-0', JSON.stringify(p));
  }, n);

  const live = await open();
  await live.click('#silent');
  await live.waitForFunction(() => [...document.querySelectorAll('.teams .film.on')].filter(v => v.currentTime > 0).length === 3);
  await live.locator('.teams button').nth(2).click();
  await live.waitForFunction(() => document.querySelector('.takeover .film.on')?.currentTime > 0);
  assert.match(await live.textContent('.takeover'), /MATRIX RUNNERS/);
  await live.screenshot({ path: dir + '/show-takeover.png' });
  assert.equal(await live.locator('dialog[open]').count(), 0);
  await live.keyboard.press('Enter');
  await live.waitForSelector('dialog.orders[open]');
  assert.equal(await live.locator('.takeover').count(), 0);
  await live.click('.orders button:last-child');
  await live.waitForFunction(() => document.querySelector('.agent .film.on')?.currentTime > 0);
  // Every mission tile plays its own film when it receives focus.
  for (const tile of await live.locator('.missions button[data-id]').all()) {
    await tile.focus();
    const name = await tile.locator('em').getAttribute('data-film');
    await live.waitForFunction(n => {
      const v = document.querySelector('.missions .film.on');
      return v?.src.endsWith('/' + n + '.mp4') && v.currentTime > 0;
    }, name);
  }
  await live.click('[data-id="quick-1"]');
  await live.waitForFunction(() => document.querySelector('.briefing .hero .film.on'));
  await live.click('dialog nav button');
  assert.equal(await live.locator('#air').isVisible(), false, 'no particles during a duel');
  assert.equal(await live.locator('.agent').count(), 0);
  await live.context().close();

  // Reduced motion and low data keep every screen usable as a still picture.
  const quiet = await open({ reducedMotion: 'reduce' });
  await quiet.click('#silent');
  await quiet.locator('.teams button').first().click();
  assert.equal(await quiet.locator('.takeover').count(), 0);
  assert.equal(await quiet.locator('.film.on').count(), 0);
  assert.equal(await quiet.locator('#air').isVisible(), false);
  await quiet.context().close();

  const saver = await open();
  await stats(saver, 3);
  await saver.evaluate(() => {
    const k = 'escape-eleven:slot-0', p = JSON.parse(localStorage.getItem(k));
    p.lowData = true;
    localStorage.setItem(k, JSON.stringify(p));
  });
  const films = [];
  await saver.reload();
  saver.on('request', r => { if (r.url().endsWith('.mp4')) films.push(r.url()); });
  await saver.click('#enter');
  await saver.click('#team');
  await saver.waitForSelector('.teams button');
  await saver.waitForTimeout(400);
  assert.deepEqual(films, []);
  await saver.context().close();

  // Every duel gets its arena, a sharp canvas and a finale before the result appears.
  const arena = await browser.newContext({ viewport: { width: 1280, height: 800 }, serviceWorkers: 'block' });
  const duel = await arena.newPage();
  duel.on('pageerror', e => errors.push(e.message));
  duel.on('response', r => { if (r.status() >= 400) missing.push(r.url()); });
  await duel.route('**/games/arcade.js', async route => {
    const response = await route.fetch();
    await route.fulfill({ response, body: (await response.text()).replace('const game=factory(', 'const game=window.duelUnderTest=factory(') });
  });
  await duel.goto(url);
  await duel.evaluate(async () => {
    const { fresh } = await import('./app/campaign.js');
    localStorage.setItem('escape-eleven:slot-0', JSON.stringify({ ...fresh(), team: 1, sound: false }));
  });
  for (const id of ['pong', 'data', 'energy', 'quick', 'catch', 'balance']) {
    await duel.reload();
    await duel.click('#enter');
    await duel.click(`[data-id="${id}-1"]`);
    await duel.click('dialog nav button');
    await duel.waitForSelector('#field canvas');
    assert.equal(await duel.locator('#stage').getAttribute('data-arena'), id);
    const size = await duel.locator('#field canvas').evaluate(c => c.width / c.height);
    assert.ok(Math.abs(size - 12 / 7) < .01, id + ' keeps its shape');
    await duel.evaluate(() => { window.duelUnderTest.outcome = 'loss'; });
    await duel.waitForSelector('dialog.loss[open]', { state: 'attached' });
    assert.ok(await duel.locator('dialog').evaluate(d => Number(getComputedStyle(d).opacity)) < .5, id + ' shows its finale first');
    await duel.waitForFunction(() => getComputedStyle(document.querySelector('dialog')).opacity === '1');
  }
  await arena.close();
  assert.deepEqual(errors, []);
  assert.deepEqual(missing, []);
  console.log('Show checks passed: avatars, takeover, mission films, still and low-data fallbacks');
};
