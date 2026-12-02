'use strict';

// Run in GitHub Actions against a checkout, never an existing user's browser.
const { chromium, webkit } = require('playwright');
const assert = require('node:assert/strict');
const http = require('node:http');
const path = require('node:path');
const { readFile, stat, mkdir } = require('node:fs/promises');

const browserName = process.env.BROWSER || 'chromium';
const browserType = {chromium, webkit}[browserName];
if (!browserType) throw Error('BROWSER must be chromium or webkit');
const root = process.cwd();
const mime = {'.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png'};
const server = http.createServer(async (request, response) => {
  try {
    const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    let file = path.resolve(root, '.' + pathname);
    if (file !== root && !file.startsWith(root + path.sep)) throw Error('Outside checkout');
    if ((await stat(file)).isDirectory()) file = path.join(file, 'index.html');
    const content = await readFile(file);
    response.writeHead(200, {'Content-Type': mime[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache'});
    response.end(content);
  } catch { response.writeHead(404, {'Content-Type': 'text/plain'}); response.end('Not found'); }
});

async function contains(page, selector, text) {
  await page.waitForFunction(({selector, text}) => document.querySelector(selector)?.textContent.includes(text), {selector, text});
}
async function exactText(page, selector, text) {
  await page.waitForFunction(({selector, text}) => document.querySelector(selector)?.textContent.trim() === text, {selector, text});
}
async function noOverflow(page, label) {
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), label + ' has page-wide horizontal overflow');
}
async function open(page, origin, route) {
  const response = await page.goto(origin + route, {waitUntil: 'domcontentloaded'});
  assert.ok(response?.ok(), 'Page did not load: ' + route);
}
async function waitForWorker(page, origin, route) {
  await page.waitForFunction(() => Boolean(navigator.serviceWorker?.controller), undefined, {timeout: 30000});
  const registration = await page.evaluate(async () => {
    const registration = await navigator.serviceWorker.getRegistration(location.href);
    return {scope: registration.scope, script: navigator.serviceWorker.controller.scriptURL};
  });
  assert.equal(registration.scope, origin + route, 'Service worker escaped its app scope');
  assert.equal(registration.script, origin + route + 'sw.js');
}
async function downloadJSON(page, click) {
  const pending = page.waitForEvent('download');
  await click();
  const download = await pending;
  assert.equal(await download.failure(), null, 'Backup download failed');
  return JSON.parse(await readFile(await download.path(), 'utf8'));
}
function recordErrors(page, errors) {
  page.on('pageerror', error => errors.push({url: page.url(), message: error.message}));
}

async function recall(page, context, origin, screenshotDir) {
  const route = '/apps/recall/';
  await open(page, origin, route);
  await page.locator('#today-decks .deck-tile').first().waitFor();
  assert.equal(await page.locator('#storage-error').isVisible(), false);
  const originalCards = Number.parseInt(await page.locator('#stat-cards').textContent(), 10);
  const deckName = 'Browser test collection';
  const question = 'What is two plus two?';

  await page.locator('#view-today [data-new-deck]').click();
  await page.locator('#deck-name').fill(deckName);
  await page.locator('#deck-form button[type=submit]').click();
  await page.locator('#deck-dialog').waitFor({state: 'hidden'});
  await contains(page, '#today-decks', deckName);
  await page.locator('.bottom-nav [data-view=library]').click();
  await page.locator('#new-card').click();
  await page.locator('#card-deck').selectOption({label: deckName});
  await page.locator('#card-front').fill(question);
  await page.locator('#card-back').fill('Four.');
  await page.locator('#card-form button[type=submit]').click();
  await page.locator('#card-dialog').waitFor({state: 'hidden'});
  await contains(page, '#library-cards', question);
  await exactText(page, '#stat-cards', `${originalCards + 1} cards`);
  await noOverflow(page, 'Recall library');

  await page.locator('.bottom-nav [data-view=review]').click();
  await page.locator('#review-deck').selectOption({label: deckName});
  await exactText(page, '#review-front', question);
  await page.locator('#reveal').click();
  assert.equal(await page.locator('#answer-panel').isVisible(), true);
  await exactText(page, '#review-back', 'Four.');
  await page.screenshot({path: path.join(screenshotDir, 'recall-review.png'), fullPage: true});
  await page.locator('[data-rating=good]').click();
  await page.locator('#review-empty').waitFor({state: 'visible'});
  await exactText(page, '#stat-reviews', '1 review');
  await page.reload({waitUntil: 'domcontentloaded'});
  await page.locator('#today-decks .deck-tile').first().waitFor({state: 'attached'});
  await exactText(page, '#stat-reviews', '1 review');
  await page.locator('.bottom-nav [data-view=library]').click();
  await page.locator('#search').fill(question);
  await contains(page, '#library-cards', question);

  await page.locator('#open-settings').click();
  const backup = await downloadJSON(page, () => page.locator('#settings-dialog [data-export]').click());
  assert.equal(backup.format, 'recall-studio');
  assert.equal(backup.library.cards.length, originalCards + 1);
  const savedCard = backup.library.cards.find(card => card.front === question);
  assert.equal(savedCard.reviews, 1);
  assert.ok(Date.parse(savedCard.dueAt) > Date.now(), 'Good review did not schedule a future review');
  await page.locator('#import-file').setInputFiles({name: 'invalid.json', mimeType: 'application/json', buffer: Buffer.from('invalid JSON')});
  await contains(page, '#toast', 'not valid JSON');
  assert.equal(await page.locator('#import-dialog').isVisible(), false);
  const afterInvalid = await downloadJSON(page, () => page.locator('#settings-dialog [data-export]').click());
  assert.deepEqual(afterInvalid.library, backup.library, 'Invalid import changed the library');
  await page.locator('#import-file').setInputFiles({name: 'recall-backup.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(backup))});
  await page.locator('#import-merge').click();
  await page.locator('#import-dialog').waitFor({state: 'hidden'});
  await exactText(page, '#stat-cards', `${originalCards + 1} cards`);
  await exactText(page, '#stat-reviews', '1 review');

  await waitForWorker(page, origin, route);
  await context.setOffline(true);
  await page.reload({waitUntil: 'domcontentloaded'});
  await page.locator('#today-decks .deck-tile').first().waitFor({state: 'attached'});
  await contains(page, '#connection', 'Offline');
  await exactText(page, '#stat-reviews', '1 review');
  await page.locator('.bottom-nav [data-view=library]').click();
  await page.locator('#new-card').click();
  await page.locator('#card-deck').selectOption({label: deckName});
  await page.locator('#card-front').fill('Created while offline');
  await page.locator('#card-back').fill('This answer was saved without a connection.');
  await page.locator('#card-form button[type=submit]').click();
  await page.locator('#card-dialog').waitFor({state: 'hidden'});
  await page.reload({waitUntil: 'domcontentloaded'});
  await contains(page, '#library-cards', 'Created while offline');
  await exactText(page, '#stat-cards', `${originalCards + 2} cards`);
  await page.locator('.bottom-nav [data-view=today]').click();
  await noOverflow(page, 'Recall offline home');
  await page.screenshot({path: path.join(screenshotDir, 'recall-offline.png'), fullPage: true});
  await context.setOffline(false);
  return originalCards + 2;
}

async function ledger(page, context, origin, screenshotDir) {
  const route = '/apps/ledger/';
  await open(page, origin, route);
  await contains(page, '#save-state', 'Saved on this device');
  assert.equal(await page.locator('#persistent-error').isVisible(), false);
  await exactText(page, '#balance', '€0.00');

  const add = async (type, amount, note) => {
    await page.locator('[data-add]:visible').first().click();
    await page.locator(`[data-type=${type}]`).click();
    await page.locator('#entry-amount').fill(amount);
    await page.locator('#entry-category').selectOption(type === 'income' ? 'Other' : 'Food');
    await page.locator('#entry-note').fill(note);
    await page.locator('#save-entry').click();
    await page.locator('#entry-dialog').waitFor({state: 'hidden'});
  };
  await add('income', '100.00', 'Browser test allowance');
  await add('expense', '12.10', 'Browser test lunch');
  await add('expense', '7.20', 'Browser test groceries');
  await exactText(page, '#income', '€100.00');
  await exactText(page, '#expenses', '€19.30');
  await exactText(page, '#balance', '€80.70');
  await page.locator('.view-nav [data-view=budgets]').click();
  await page.locator('#budget-category').selectOption('Food');
  await page.locator('#budget-amount').fill('25.00');
  await page.locator('#budget-form button[type=submit]').click();
  await contains(page, '#budget-list', '€5.70 remaining');
  await noOverflow(page, 'Ledger budgets');
  await page.screenshot({path: path.join(screenshotDir, 'ledger-budgets.png'), fullPage: true});
  await page.reload({waitUntil: 'domcontentloaded'});
  await contains(page, '#save-state', 'Saved on this device');
  await exactText(page, '#balance', '€80.70');
  await page.locator('.view-nav [data-view=budgets]').click();
  await contains(page, '#budget-list', '€5.70 remaining');

  await page.locator('.view-nav [data-view=data]').click();
  const backup = await downloadJSON(page, () => page.locator('#export-json').click());
  assert.equal(backup.currency, 'EUR');
  assert.equal(backup.transactions.length, 3);
  assert.equal(backup.transactions.filter(item => item.type === 'expense').reduce((total, item) => total + item.amountMinor, 0), 1930);
  assert.equal(backup.budgets[0].amountMinor, 2500);
  await page.locator('#import-file').setInputFiles({name: 'invalid.json', mimeType: 'application/json', buffer: Buffer.from('invalid JSON')});
  await contains(page, '#toast-message', 'Nothing was imported.');
  assert.equal(await page.locator('#confirm-dialog').isVisible(), false);
  const afterInvalid = await downloadJSON(page, () => page.locator('#export-json').click());
  assert.deepEqual(afterInvalid, backup, 'Invalid import changed the ledger');
  await page.locator('#import-file').setInputFiles({name: 'ledger-backup.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(backup))});
  await page.locator('#confirm-accept').click();
  await page.locator('#confirm-dialog').waitFor({state: 'hidden'});
  await contains(page, '#toast-message', 'Backup restored');
  await page.locator('.view-nav [data-view=overview]').click();
  await exactText(page, '#balance', '€80.70');

  await waitForWorker(page, origin, route);
  await context.setOffline(true);
  await page.reload({waitUntil: 'domcontentloaded'});
  await contains(page, '#save-state', 'Saved on this device');
  await contains(page, '#connection', 'Offline');
  await exactText(page, '#balance', '€80.70');
  await add('expense', '0.20', 'Created while offline');
  await page.reload({waitUntil: 'domcontentloaded'});
  await contains(page, '#save-state', 'Saved on this device');
  await exactText(page, '#expenses', '€19.50');
  await exactText(page, '#balance', '€80.50');
  await contains(page, '#recent-list', 'Created while offline');
  await page.locator('.view-nav [data-view=budgets]').click();
  await contains(page, '#budget-list', '€5.50 remaining');
  await page.locator('.view-nav [data-view=overview]').click();
  await noOverflow(page, 'Ledger offline overview');
  await page.screenshot({path: path.join(screenshotDir, 'ledger-offline.png'), fullPage: true});
  // Leave offline to verify the other app's cache survived this app's activation.
}

async function main() {
  await new Promise((resolve, reject) => {server.once('error', reject); server.listen(0, '127.0.0.1', resolve);});
  const origin = `http://127.0.0.1:${server.address().port}`;
  let browser;
  try {
    browser = await browserType.launch({headless: true});
    for (const mode of ['desktop', 'mobile']) {
      const screenshotDir = path.join('screenshots', 'mobile-apps', browserName, mode);
      await mkdir(screenshotDir, {recursive: true});
      const mobile = mode === 'mobile';
      const context = await browser.newContext({viewport: mobile ? {width: 360, height: 800} : {width: 1365, height: 900}, hasTouch: mobile, isMobile: mobile, locale: 'en-GB', timezoneId: 'Europe/Istanbul', acceptDownloads: true});
      const errors = [];
      const page = await context.newPage();
      page.setDefaultTimeout(15000);
      recordErrors(page, errors);
      try {
        const cards = await recall(page, context, origin, screenshotDir);
        await ledger(page, context, origin, screenshotDir);
        // Same origin, two separate SW scopes: neither app may clear the other's cache.
        await open(page, origin, '/apps/recall/');
        await exactText(page, '#stat-cards', `${cards} cards`);
        await exactText(page, '#stat-reviews', '1 review');
        await contains(page, '#connection', 'Offline');
        assert.deepEqual(errors, [], 'Unexpected browser errors');
        console.log(`${browserName} ${mode}: both apps passed create, persistence, backup validation, and offline read/write checks.`);
      } catch (error) {
        await page.screenshot({path: path.join(screenshotDir, 'failure.png'), fullPage: true}).catch(() => {});
        throw error;
      } finally { await context.close(); }
    }
  } finally {
    if (browser) await browser.close();
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
  }
}
main().catch(error => {console.error(error); process.exitCode = 1;});
