const assert = require('node:assert/strict');

module.exports = async function(browser, url, dir, hooks = {}) {
  const checkTouchTargets = async (page, label) => {
    const small = await page.evaluate(() => [...document.querySelectorAll('button')]
      .filter(b => b.offsetParent !== null && !b.hidden)
      .map(b => ({ text: b.textContent.trim().slice(0, 24), h: b.getBoundingClientRect().height }))
      .filter(b => b.h > 0 && b.h < 47.5));
    assert.deepEqual(small, [], `${label} touch targets < 48px: ${JSON.stringify(small)}`);
  };

  // On each return the actual audio, caption and saved rotation must agree.
  {
    const page = await browser.newPage({ viewport: { width: 360, height: 640 }, reducedMotion: 'reduce' });
    page.setDefaultTimeout(5000);
    await page.addInitScript(() => {
      const play = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function() {
        if (this instanceof HTMLAudioElement) {
          this.addEventListener('playing', () => { window.currentClip = this.src.split('/').pop().split('.')[0]; }, {once:true});
        }
        return play.call(this);
      };
    });
    await page.goto(url);
    await page.evaluate(async () => {
      const { fresh } = await import('./app/campaign.js');
      localStorage.setItem('escape-eleven:slot-0', JSON.stringify({...fresh(), team:1}));
    });
    const greetings = new Set();
    for (let i = 0; i < 4; i++) {
      await page.reload();
      await page.click('#enter');
      await page.waitForFunction(() => !!window.currentClip);
      const id = await page.evaluate(() => window.currentClip);
      const text = await page.evaluate(async () => (await import('./app/media.js')).caption(window.currentClip));
      const note = page.locator('.sky aside');
      assert.ok(await note.isVisible());
      assert.equal(await note.textContent(), text);
      if (!i) {
        assert.notEqual(id, 'back');
        await page.screenshot({path:dir+'/greeting.png'});
      }
      greetings.add(id);
    }
    assert.equal(greetings.size, 4);
    await page.close();
  }

  // Resume a solved lock saved before the flashlight step was removed.
  {
    const page = await browser.newPage({ reducedMotion: 'reduce' });
    await page.goto(url);
    await page.evaluate(async () => {
      const { fresh, tasks } = await import('./app/campaign.js');
      const p = fresh();
      p.team = 0;
      p.level = 4;
      for(const t of tasks.filter(t=>t.level<4 && t.art<7))p.wins[t.id]='regular';
      p.sound = false;
      const board = tasks.find(t => t.id === 'net-4-0');
      p.boards[board.id] = {
        attemptId: '4-1', elapsed: 1500,
        snapshot: { w: board.solution, past: [], future: [], hints: 0, failures: 0, phase: 'torch' }
      };
      localStorage.setItem('escape-eleven:slot-0', JSON.stringify(p));
    });
    await page.reload();
    await page.click('#enter');
    await page.click('[data-id="net-4-0"]');
    assert.match(await page.textContent('dialog.victory', { timeout: 3000 }), /GRID-84/);
    await page.click('dialog button');
    await page.waitForSelector('[data-id="net-4-1"]');
    assert.match(await page.textContent('.team-board'),/1\/3/);
    await page.close();
  }

  // Trigger three false starts and wait for the hand-off to the crew.
  {
    const page = await browser.newPage({ viewport: { width: 360, height: 640 } });
    page.setDefaultTimeout(9000);
    await page.goto(url);
    await page.click('#enter');
    await page.click('.teams button');
    await page.click('.orders button:last-child');
    await page.click('[data-id="quick-1"]');
    await page.waitForFunction(() => document.querySelector('.feed video')?.currentTime > 0);
    await page.screenshot({animations:'disabled',path:dir+'/dispatch.png'});
    await page.click('dialog button');
    for (let i = 0; i < 3; i++) {
      if (i) await page.waitForTimeout(1650);
      await page.keyboard.press('Space');
    }
    await page.waitForSelector('.loss .transmission.live:not(.crew)');
    assert.deepEqual(await page.locator('.loss nav button').allTextContents(),['Nochmal','Zentrale']);
    await page.waitForFunction(() => {
      const film = document.querySelector('.flight video');
      return film?.currentSrc.endsWith('flight.mp4') && film.currentTime > 0 && !film.paused;
    });
    assert.match(await page.textContent('.transmission.live'), /Crew-Chef/);
    await page.screenshot({animations:'disabled',path:dir+'/crew.png'});
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.waitForFunction(() => document.querySelector('.feed video').paused);
    await page.click('dialog button');
    assert.equal(await page.locator('.dispatch').count(), 0);
    await page.close();
  }

  // 1. Muted playthrough ("Leise spielen") + blocked media resilience (404/aborted .mp3 & .mp4)
  {
    const context = await browser.newContext({ viewport: { width: 360, height: 640 }, hasTouch: true });
    const page = await context.newPage();
    page.setDefaultTimeout(5000);
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.route(/\.(mp3|mp4)$/, r => r.abort());
    await page.goto(url);
    await page.evaluate(() => document.fonts.ready);
    await checkTouchTargets(page, 'cover-mobile');
    await page.locator('#silent').tap();
    await page.waitForSelector('.teams button');
    assert.match(await page.textContent('#sound'), /Ton aus/);
    assert.match(await page.textContent('.brief'), /Kuchen auf meine Tastatur/);
    await checkTouchTargets(page, 'welcome-mobile');
    await page.locator('.teams button').first().tap();
    await page.click('.orders button:last-child');
    await page.waitForSelector('.missions button');
    await checkTouchTargets(page, 'hub-mobile');
    for (const i of [0,1,2]) {
      if (i) {
        await page.click('#team');
        await page.locator('.teams button').nth(i).tap();
        await page.click('.orders button:last-child');
      }
      assert.equal(await page.locator('.team-board').getAttribute('data-id'),'net-1-'+i);
      assert.equal(await page.locator('.missions [data-id^="net-"]').count(),1);
    }
    assert.deepEqual(errors, []);
    await context.close();
  }

  // 2. Full sound-on Wave 4 staging check: Trophies, Funkarchiv, Audio/LowData, Finale & Secret Ending (zero overlapping voices)
  {
    const context = await browser.newContext({ viewport: { width: 360, height: 640 }, hasTouch: true });
    const page = await context.newPage();
    page.setDefaultTimeout(5000);
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => {
      window.activeAudio = new Set();
      window.maxOverlap = 0;
      const play = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function() {
        if (this instanceof HTMLAudioElement) {
          window.activeAudio.add(this);
          window.maxOverlap = Math.max(window.maxOverlap, [...window.activeAudio].filter(a => !a.paused).length);
          const clean = () => window.activeAudio.delete(this);
          this.addEventListener('pause', clean, { once: true });
          this.addEventListener('ended', clean, { once: true });
        }
        return play.call(this);
      };
    });
    await page.goto(url);
    await page.evaluate(async () => {
      const { tasks, fresh } = await import('./app/campaign.js');
      const p = fresh();
      p.team = 0;
      p.stage = 3;
      p.comet = p.ice = p.chip = true;
      for (const t of tasks) {
        p.wins[t.id] = 'regular';
        p.colors[t.id] = 7;
      }
      localStorage.setItem('escape-eleven:slot-0', JSON.stringify(p));
    });
    await page.reload();
    await page.waitForSelector('.cover.daylight');
    await page.screenshot({ animations: 'disabled', path: dir + '/cover-day.png' });
    await page.locator('#enter').tap();
    await page.waitForSelector('.stamp');

    // Trophäenfach & interactive toggles
    await page.locator('#menu').tap();
    await page.getByText('Trophäen', { exact: true }).tap();
    await page.waitForSelector('.trophy-list');
    await checkTouchTargets(page, 'trophies-mobile');
    await page.screenshot({ animations: 'disabled', path: dir + '/trophies-mobile.png' });
    // Toggle Drahtgitter (opt-in) on
    const wireBtn = page.locator('.trophy-item', { hasText: 'Drahtgitter' }).locator('button');
    assert.equal(await wireBtn.textContent(), 'Aus');
    await wireBtn.tap();
    assert.equal(await page.locator('.trophy-item', { hasText: 'Drahtgitter' }).locator('button').textContent(), 'Aktiv');
    await page.getByText('Funkarchiv', { exact: true }).tap();

    // Funkarchiv
    await page.waitForSelector('.archive-list');
    await checkTouchTargets(page, 'archive-mobile');
    await page.screenshot({ animations: 'disabled', path: dir + '/archive-mobile.png' });
    assert.equal(await page.locator('.archive-item.unlocked').count(), 9);
    await page.locator('.archive-item', { hasText: 'Toaster-Training' }).locator('button').tap();
    await page.waitForTimeout(120);
    await page.locator('.archive-item', { hasText: 'Geheimer Schluss' }).locator('button').tap();
    await page.waitForTimeout(120);
    assert.ok(await page.evaluate(() => window.maxOverlap <= 1), 'No overlapping audio clips');
    await page.getByText('Zurück', { exact: true }).tap();

    // Audio & Anzeige + LowData
    await page.getByText('Audio & Anzeige', { exact: true }).tap();
    await checkTouchTargets(page, 'audio-mobile');
    await page.getByText('Datenarmer Modus: AUS').tap();
    assert.ok(await page.getByText('Datenarmer Modus: AN (Standbild)').isVisible());
    await page.getByText('Zurück', { exact: true }).tap();

    // Finale reveal & daylight Secret Ending (mobile + desktop screenshots)
    await page.getByText('Licht an!', { exact: true }).tap();
    await page.waitForSelector('.twelve');
    await page.getByText('Funk empfangen', { exact: true }).tap();
    await page.waitForSelector('.ending-hero img');
    assert.match(await page.textContent('.transcript'), /zwölfte Platine selbst eingebaut/);
    assert.match(await page.textContent('.transcript'), /lassen wir das Licht für dich an/);
    await page.screenshot({ animations: 'disabled', path: dir + '/ending-mobile.png' });
    await page.evaluate(()=>document.fullscreenElement && document.exitFullscreen());
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.screenshot({ animations: 'disabled', path: dir + '/ending-desktop.png' });
    await page.getByText('Zentrale', { exact: true }).tap();
    await page.waitForSelector('.city.wire');
    assert.deepEqual(errors, []);
    await context.close();
  }

  // 3. Corrupted localStorage -> backup restore + Blocked localStorage -> "Nur für diese Sitzung"
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await context.newPage();
    page.setDefaultTimeout(5000);
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(url);
    await page.evaluate(async () => {
      const { fresh } = await import('./app/campaign.js');
      const good = fresh();
      good.team = 1;
      good.wins['pong-4'] = 'regular';
      localStorage.setItem('escape-eleven:slot-0-backup', JSON.stringify(good));
      localStorage.setItem('escape-eleven:slot-0', '{broken json');
    });
    await page.reload();
    assert.equal(await page.textContent('#storage'), 'Sicherung geladen');
    await page.click('#enter');
    assert.match(await page.textContent('.meter'), /1\/132 Siege/);
    assert.deepEqual(errors, []);
    await context.close();

    const blockedCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const blockedPage = await blockedCtx.newPage();
    const blockedErrors = [];
    blockedPage.on('pageerror', e => blockedErrors.push(e.message));
    await blockedPage.addInitScript(() => {
      Object.defineProperty(window, 'localStorage', {
        get() { throw new DOMException('Blocked', 'SecurityError'); }
      });
    });
    await blockedPage.goto(url);
    assert.equal(await blockedPage.textContent('#storage'), 'Nur für diese Sitzung');
    await blockedPage.click('#enter');
    await blockedPage.click('.teams button');
    await blockedPage.click('.orders button:last-child');
    await blockedPage.waitForSelector('.missions button');
    assert.deepEqual(blockedErrors, []);
    await blockedCtx.close();
  }

  // 4. Offline Service Worker verification under project subpath (/revanche/)
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'allow' });
    const page = await context.newPage();
    page.setDefaultTimeout(8000);
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(url);
    await page.evaluate(async () => {
      const reg = await navigator.serviceWorker.ready;
      if (!reg.active) throw new Error('SW not active');
    });
    // Reload once so the active Service Worker controls the page
    await page.reload();
    await page.waitForFunction(() => !!navigator.serviceWorker.controller);
    // Switch browser completely offline and verify reload + gameplay
    await context.setOffline(true);
    await page.reload();
    await page.waitForSelector('#enter');
    await page.click('#enter');
    await page.click('.teams button');
    await page.click('.orders button:last-child');
    assert.equal(await page.locator('.hub select').count(),0);
    await page.click('[data-id="net-1-0"]');
    await page.click('dialog button');
    await page.waitForSelector('[data-node="0"]');
    await page.click('[data-node="0"]');
    await page.click('[data-node="1"]');
    assert.match(await page.textContent('#hud'), /versorgt/);
    await context.setOffline(false);
    assert.deepEqual(errors, []);
    await context.close();
  }

  // 5. Service Worker update between matches preserves localStorage savegame
  if (hooks.setSwNext) {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'allow' });
    const page = await context.newPage();
    page.setDefaultTimeout(8000);
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    try {
      await page.goto(url);
      await page.evaluate(async () => {
        const reg = await navigator.serviceWorker.ready;
        if (!reg.active) throw new Error('SW not active');
        const { fresh } = await import('./app/campaign.js');
        const p = fresh();
        p.team = 2;
        p.level = 4; // Older profile with a win from the former shortcut.
        p.wins['net-4-0'] = 'regular';
        localStorage.setItem('escape-eleven:slot-0', JSON.stringify(p));
      });
      await page.reload();
      await page.waitForFunction(() => !!navigator.serviceWorker.controller);
      assert.match(await page.textContent('.build-tag'), /Version v\d+ · \d{4}-\d{2}-\d{2} \d{2}:\d{2}/);
      assert.equal(await page.locator('#check-update').isVisible(), false);
      assert.equal(await page.locator('#sw-update').count(), 0);
      await page.click('#enter');
      assert.match(await page.textContent('.meter'), /1\/132 Siege/);

      assert.equal(await page.textContent('.hub h2'),'Level 1');
      assert.equal(await page.getAttribute('.team-board','data-id'),'net-1-2');
      // Serve bumped SW version and verify "↻ Update" reloads with savegame intact
      hooks.setSwNext(true);
      await page.evaluate(async () => {
        const reg = await navigator.serviceWorker.getRegistration();
        await reg.update();
      });
      await page.waitForSelector('#sw-update.update-ready');
      await Promise.all([
        page.waitForNavigation(),
        page.click('#sw-update')
      ]);
      await page.waitForSelector('#enter');
      await page.click('#enter');
      assert.match(await page.textContent('.meter'), /1\/132 Siege/);
      const cacheNames = await page.evaluate(() => caches.keys());
      assert.ok(cacheNames.some(k => k.startsWith('eleven-revanche-v999:')), 'New SW cache active');
      assert.deepEqual(errors, []);
    } finally {
      hooks.setSwNext(false);
      await context.close();
    }
  }

  // 6. Fullscreen toggle button + automatic fullscreen on "Funk starten" and "Weiterspielen"
  {
    const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    const page = await context.newPage();
    page.setDefaultTimeout(5000);
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => {
      let fsEl = null;
      Object.defineProperty(document, 'fullscreenEnabled', { configurable: true, get: () => true });
      Object.defineProperty(document, 'fullscreenElement', { configurable: true, get: () => fsEl });
      Element.prototype.requestFullscreen = function() {
        fsEl = this;
        document.dispatchEvent(new Event('fullscreenchange'));
        return Promise.resolve();
      };
      document.exitFullscreen = function() {
        fsEl = null;
        document.dispatchEvent(new Event('fullscreenchange'));
        return Promise.resolve();
      };
    });
    await page.goto(url);
    await page.evaluate(() => document.fonts.ready);
    await checkTouchTargets(page, 'fullscreen-desktop');
    const fsBtn = page.locator('#fullscreen');
    assert.ok(await fsBtn.isVisible(), 'Fullscreen button visible');
    assert.equal(await page.evaluate(() => document.querySelector('header').lastElementChild.id), 'fullscreen');
    assert.equal(await fsBtn.getAttribute('aria-pressed'), 'false');
    assert.match(await fsBtn.textContent(), /Vollbild/);

    // Toggle on and off via header button
    await fsBtn.click();
    assert.equal(await fsBtn.getAttribute('aria-pressed'), 'true');
    assert.equal(await fsBtn.getAttribute('aria-label'), 'Vollbild deaktivieren');
    assert.match(await fsBtn.textContent(), /Vollbild aus/);
    await fsBtn.click();
    assert.equal(await fsBtn.getAttribute('aria-pressed'), 'false');
    assert.equal(await fsBtn.getAttribute('aria-label'), 'Vollbild aktivieren');

    // "Funk starten" enters fullscreen automatically
    assert.match(await page.textContent('#enter'), /Funk starten/);
    await page.click('#enter');
    assert.equal(await fsBtn.getAttribute('aria-pressed'), 'true');
    await fsBtn.click();
    assert.equal(await fsBtn.getAttribute('aria-pressed'), 'false');

    // "Weiterspielen" enters fullscreen automatically
    await page.locator('.teams button').first().click();
    await page.click('.orders button:last-child');
    await page.reload();
    assert.match(await page.textContent('#enter'), /Weiterspielen/);
    assert.equal(await fsBtn.getAttribute('aria-pressed'), 'false');
    await page.click('#enter');
    assert.equal(await fsBtn.getAttribute('aria-pressed'), 'true');

    assert.deepEqual(errors, []);
    await context.close();
  }

  console.log('QA checks passed: muted, blocked-media, trophies, archive, finale, storage-recovery, offline-SW, sw-update, fullscreen, touch-targets');
};
