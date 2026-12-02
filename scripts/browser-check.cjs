const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { mkdir } = require('node:fs/promises');

// Uses a local checkout and disposable storage; never the owner's live records.
const origin = 'http://127.0.0.1:8765';
const server = spawn('python', ['-m', 'http.server', '8765', '--bind', '127.0.0.1'], {stdio: 'ignore'});
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

async function main() {
  await mkdir('screenshots', {recursive: true});
  for (let attempt = 0; attempt < 50; attempt++) {
    try { if ((await fetch(origin)).ok) break; } catch {}
    if (attempt === 49) throw Error('Local server unavailable');
    await sleep(200);
  }
  const browser = await chromium.launch({headless: true});
  try {
    const page = await browser.newPage({viewport: {width: 1365, height: 900}});
    page.setDefaultTimeout(15000);
    const errors = [];
    page.on('pageerror', error => errors.push({url: page.url(), message: error.message}));
    const open = async path => {
      const response = await page.goto(origin + path);
      assert.ok(response?.ok(), 'Page did not load: ' + path);
    };
    const shot = name => page.screenshot({path: 'screenshots/' + name + '.png', fullPage: true, animations: 'disabled'});
    const contains = async (selector, text) => page.waitForFunction(
      ({selector, text}) => document.querySelector(selector)?.textContent.includes(text), {selector, text}
    );
    const noOverflow = async path => assert.ok(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1),
      'Page-wide horizontal overflow: ' + path
    );
    await open('/');
    await shot('home');
    await page.locator('a[href="projects.html"]').first().click();
    const total = await page.locator('[data-field]').count();
    assert.ok(total >= 9, 'Expected the original project catalog to remain present');
    await contains('#project-count', total + ' of ' + total);
    await page.locator('#project-search').fill('huffman');
    await contains('#project-count', '1 of ' + total);
    await page.locator('#filter').selectOption('Networking');
    await contains('#project-count', '0 of ' + total);
    assert.equal(await page.locator('#empty-results').isVisible(), true);
    await page.locator('#clear-filter').click();
    await contains('#project-count', total + ' of ' + total);
    await shot('projects');

    await open('/labs/applications/');
    await page.locator('#university').fill('Example University');
    await page.locator('#program').fill('Computer Science');
    await page.locator('#country').fill('Hungary');
    await page.locator('#deadline').fill('2027-09-01');
    await page.getByRole('button', {name: 'Add application'}).click();
    await contains('#list', 'Example University');
    await page.getByLabel('Transcript', {exact: true}).check();
    await page.reload();
    await contains('#list', 'Example University');
    assert.equal(await page.getByLabel('Transcript', {exact: true}).isChecked(), true, 'Checklist did not persist');
    await page.locator('#import').setInputFiles({name: 'invalid.json', mimeType: 'application/json', buffer: Buffer.from('[{"id":"bad"}]')});
    await contains('#storage-message', 'Import failed:');
    await contains('#list', 'Example University');
    const backup = await page.evaluate(() => localStorage.getItem('ahmttyrlmz-applications-v1'));
    await page.evaluate(() => localStorage.setItem('ahmttyrlmz-applications-v1', 'broken saved data'));
    await page.reload();
    await contains('#storage-message', 'They have not been changed');
    assert.equal(await page.evaluate(() => localStorage.getItem('ahmttyrlmz-applications-v1')), 'broken saved data');
    assert.equal(await page.locator('#university').isDisabled(), true, 'Unreadable data must not be silently overwritten');
    await page.evaluate(raw => localStorage.setItem('ahmttyrlmz-applications-v1', raw), backup);
    await page.reload();
    await contains('#list', 'Example University');
    await shot('applications');

    await open('/labs/algorithms/');
    await page.locator('#run').click();
    await contains('#result', 'Path length:');
    await page.locator('#grid button').nth(21).focus();
    await page.keyboard.press('ArrowRight');
    assert.equal(await page.locator('#grid button').nth(22).evaluate(button => button === document.activeElement), true, 'Grid keyboard movement failed');
    await shot('algorithms');
    await open('/labs/search/');
    await page.locator('#q').fill('huffman');
    await contains('#results', 'Lossless compression');
    await shot('search');
    await open('/labs/compression/');
    await contains('#results', 'Verified');
    await page.locator('#input').fill('Türkçe 🌹 unicode');
    await page.locator('#run').click();
    assert.equal(await page.locator('#results tr').count(), 2);
    assert.equal(await page.locator('#results').getByText('Verified', {exact: true}).count(), 2, 'Both codecs must preserve UTF-8 data');
    await shot('compression');
    await open('/labs/proverbs/');
    await page.locator('#q').fill('sukut');
    await contains('#results', 'sükût');
    await shot('proverbs');
    await open('/labs/proverbs/api.html');
    await page.locator('#send').click();
    await contains('#status', 'Simulated HTTP 200');
    await page.locator('#request').fill('/proverbs?limit=101');
    await page.locator('#send').click();
    await contains('#status', 'Simulated HTTP 422');
    await shot('api');
    await open('/labs/network/');
    await page.locator('#probe').click();
    await contains('#probe-result', 'HTTP 200');
    await page.locator('#scenario').selectOption('tls');
    await contains('#report', 'false');
    await shot('network');
    await open('/labs/morphology/');
    await page.waitForFunction(() => !document.getElementById('run').disabled, undefined, {timeout: 90000});
    await page.locator('#run').click();
    await contains('#result', 'kitaplarda');
    await shot('morphology');

    await page.setViewportSize({width: 360, height: 800});
    const mobilePages = [
      ['/', 'home'], ['/projects.html', 'projects'],
      ['/labs/applications/', 'applications'], ['/labs/algorithms/', 'algorithms'],
      ['/labs/search/', 'search'], ['/labs/compression/', 'compression'],
      ['/labs/proverbs/', 'proverbs'], ['/labs/proverbs/api.html', 'api'],
      ['/labs/network/', 'network'], ['/labs/morphology/', 'morphology']
    ];
    for (const [path, name] of mobilePages) {
      await open(path);
      await noOverflow(path);
      if (name === 'algorithms') {
        const dimensions = await page.locator('#grid button').first().boundingBox();
        assert.ok(dimensions.width >= 44 && dimensions.height >= 44, 'Pathfinding cells are too small for touch');
      }
      await shot('mobile-' + name);
    }
    assert.deepEqual(errors, [], 'Unexpected browser errors');
    console.log('All desktop, persistence, recovery, API, and mobile browser checks passed.');
  } finally { await browser.close(); }
}
main().catch(error => {console.error(error); process.exitCode = 1;}).finally(() => server.kill());
