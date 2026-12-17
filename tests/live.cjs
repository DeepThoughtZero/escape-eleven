const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const LIVE_URL = process.env.ELEVEN_LIVE_URL || 'https://deepthoughtzero.github.io/escape-eleven/';

async function main() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'eleven-live-'));
  const options = process.env.ELEVEN_CHROME ? { executablePath: process.env.ELEVEN_CHROME } : {};
  const browser = await chromium.launch(options);

  try {
    // 1. Fresh mobile visit -> first victory (141 / GRID-84) -> simulated QR re-scan -> offline reload
    const context = await browser.newContext({
      viewport: { width: 360, height: 640 },
      hasTouch: true,
      serviceWorkers: 'allow'
    });
    const page = await context.newPage();
    page.setDefaultTimeout(12000);
    const errors = [];
    const failed = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('response', r => {
      if (!r.ok() && !r.url().endsWith('/favicon.ico')) failed.push(`${r.status()} ${r.url()}`);
    });

    const res = await page.goto(LIVE_URL, { waitUntil: 'networkidle' });
    assert.equal(res.status(), 200, 'Live URL must return HTTP 200');
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ animations: 'disabled', path: path.join(dir, 'live-mobile-cover.png') });

    const overflow = await page.evaluate(() => [...document.querySelectorAll('body,main,button,nav')]
      .filter(e => e.scrollWidth > e.clientWidth + 2 || e.getBoundingClientRect().bottom > innerHeight + 1)
      .map(e => `${e.tagName}:${e.className}`));
    assert.deepEqual(overflow, [], `Cover overflow: ${JSON.stringify(overflow)}`);

    await page.locator('#silent').tap();
    await page.waitForSelector('.teams button');
    await page.locator('.teams button').first().tap();
    await page.waitForSelector('.missions button');

    await page.selectOption('select', '4');
    await page.locator('[data-id="net-4-0"]').tap();
    await page.locator('dialog button').first().tap();
    await page.waitForSelector('[data-node="0"]');

    const pairs = await page.evaluate(async () => {
      const { boards } = await import('./app/register.js');
      const { topology } = await import('./games/grid.js');
      const p = boards.find(b => b.id === 'net-4-0');
      return topology(p.rows).edges.flatMap(({ i, j }, k) => Array(p.solution[k]).fill([i, j]));
    });
    for (const pair of pairs) {
      for (const n of pair) await page.locator(`[data-node="${n}"]`).tap();
    }
    await page.fill('input', '141');
    await page.locator('#controls button').first().tap();
    await page.locator('#controls button').first().tap();
    assert.equal(await page.textContent('.torch b'), 'GRID-84');
    await page.locator('#controls button').first().tap();
    await page.waitForSelector('dialog[open]');
    const dialogText = await page.textContent('dialog');
    const codeMatch = dialogText.match(/E\d+-\d{2}-[A-Z0-9-]+/);
    assert.ok(codeMatch, `Challenge code missing in dialog: ${dialogText}`);
    const challengeCode = codeMatch[0];
    await page.locator('dialog button').first().tap();
    assert.match(await page.textContent('.meter'), /1\/132 Siege/);

    // Wait for Service Worker activation
    await page.evaluate(async () => {
      const reg = await navigator.serviceWorker.ready;
      if (!reg.active) throw new Error('Live SW not active');
    });

    // 2. Simulated QR re-scan in a fresh tab on the same device/browser
    const rescan = await context.newPage();
    rescan.setDefaultTimeout(12000);
    rescan.on('pageerror', e => errors.push(e.message));
    await rescan.goto(LIVE_URL, { waitUntil: 'networkidle' });
    await rescan.waitForFunction(() => !!navigator.serviceWorker.controller);
    assert.match(await rescan.textContent('#enter'), /Weiterspielen|Funk starten/);
    await rescan.locator('#enter').tap();
    await rescan.waitForSelector('.meter');
    assert.match(await rescan.textContent('.meter'), /1\/132 Siege/);

    // 3. Offline reload on the live origin
    await context.setOffline(true);
    await rescan.reload({ waitUntil: 'domcontentloaded' });
    await rescan.waitForSelector('#enter');
    await rescan.locator('#enter').tap();
    await rescan.waitForSelector('.meter');
    assert.match(await rescan.textContent('.meter'), /1\/132 Siege/);
    await context.setOffline(false);

    assert.deepEqual(errors, [], `Live page errors: ${JSON.stringify(errors)}`);
    assert.deepEqual(failed, [], `Live failed responses: ${JSON.stringify(failed)}`);
    await context.close();

    // 4. Desktop check + Guest Challenge-Code via URL fragment (#code) in a fresh context
    const guestCtx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    const guestPage = await guestCtx.newPage();
    guestPage.setDefaultTimeout(12000);
    const guestErrors = [];
    guestPage.on('pageerror', e => guestErrors.push(e.message));
    await guestPage.goto(`${LIVE_URL}#${challengeCode}`, { waitUntil: 'networkidle' });
    await guestPage.evaluate(() => document.fonts.ready);
    await guestPage.screenshot({ animations: 'disabled', path: path.join(dir, 'live-desktop-guest.png') });
    await guestPage.click('#silent');
    await guestPage.waitForSelector('.teams button');
    await guestPage.click('.teams button');
    await guestPage.waitForSelector('dialog button');
    assert.match(await guestPage.textContent('dialog'), /Gastprobe/);
    await guestPage.click('dialog button');
    await guestPage.waitForSelector('[data-node="0"]');
    assert.deepEqual(guestErrors, [], `Guest errors: ${JSON.stringify(guestErrors)}`);
    await guestCtx.close();

    console.log(`Live checks passed (${LIVE_URL}) · code=${challengeCode} · screenshots=${dir}`);
  } finally {
    await browser.close();
  }
}

main().catch(e => {
  console.error(e);
  process.exitCode = 1;
});
