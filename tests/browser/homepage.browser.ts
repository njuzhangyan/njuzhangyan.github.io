import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { after, before, test, type TestContext } from 'node:test';
import { chromium, type Browser, type Page } from 'playwright';
import { serve } from '../../engine/node/serve.ts';

let server: Awaited<ReturnType<typeof serve>>;
let browser: Browser;

before(async () => {
  const folder = path.resolve(import.meta.dirname, '../../out');
  assert.ok(existsSync(path.join(folder, 'index.html')), 'Run npm run build before the browser tests.');
  server = await serve({ folder, port: 0 });
  const executablePath = process.env.CHROMIUM_PATH ||
    (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined);
  browser = await chromium.launch({ executablePath });
});

after(async () => {
  await browser?.close();
  await server?.close();
});

async function visit(t: TestContext, mobile = false) {
  const page = await browser.newPage({
    viewport: { width: mobile ? 360 : 1280, height: 860 },
    hasTouch: mobile,
    locale: mobile ? 'zh-CN' : 'en-US',
    reducedMotion: 'reduce',
    colorScheme: 'light',
  });
  page.setDefaultTimeout(8000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('response', (response) => {
    if (response.status() >= 400) errors.push(response.status() + ' ' + response.url());
  });
  t.after(async () => {
    await page.close();
    assert.deepEqual(errors, []);
  });
  await page.goto(server.url);
  await page.waitForURL(server.url + (mobile ? 'zh/' : ''));
  await page.locator('nav button[aria-label]').waitFor();
  await page.locator('.profile h1').waitFor();
  await checkWidth(page);
  return page;
}

async function checkWidth(page: Page) {
  const overflow = await page.evaluate(async () => {
    await document.fonts.ready;
    return document.documentElement.scrollWidth - document.documentElement.clientWidth;
  });
  assert.equal(overflow, 0, 'Horizontal overflow on ' + page.url());
}

test('Desktop navigation, theme persistence and language switching', async (t) => {
  const page = await visit(t);
  const nav = page.locator('nav');
  const theme = nav.locator('button[aria-label]');
  await theme.click(); // System → light
  await theme.click(); // Light → dark
  await page.locator('html[data-theme="dark"]').waitFor();
  await page.reload();
  await page.locator('html[data-theme="dark"]').waitFor();
  await nav.getByRole('link', { name: 'Research', exact: true }).click();
  await page.waitForURL(server.url + 'research/');
  await nav.locator('summary[title="English"]').click();
  await nav.locator('a[hreflang="zh"]').click();
  await page.waitForURL(server.url + 'zh/research/');
  await page.getByRole('slider', { name: '查看每日指数' }).waitFor();
  await nav.getByRole('link', { name: '数据与代码', exact: true }).click();
  await page.waitForURL(server.url + 'zh/resources/');
  await page.locator('a[href$="real_links_2024.csv"]').waitFor();
  await checkWidth(page);
  await nav.getByRole('link', { name: '关于我', exact: true }).click();
  await page.waitForURL(server.url + 'zh/');
  await page.locator('.profile h1').waitFor();
});

test('Research link, pointer and keyboard selection, accessible values', async (t) => {
  const page = await visit(t);
  await page.locator('#featured a[href$="#daily"]').click();
  await page.waitForURL(server.url + 'research/#daily');
  const chart = page.getByRole('slider');
  await chart.click();
  assert.equal(await chart.getAttribute('aria-valuenow'), '13');
  await chart.press('Home');
  await chart.press('ArrowRight');
  assert.equal(await chart.getAttribute('aria-valuenow'), '9');
  await chart.press('End');
  await chart.press('ArrowLeft');
  assert.match(await chart.getAttribute('aria-valuetext') ?? '', /17 Sep.*115\.051.*124\.419/);
  await page.locator('#daily details summary').click();
  const rows = page.locator('#daily tbody tr');
  assert.equal(await rows.count(), 11);
  assert.deepEqual(await rows.nth(8).locator('td').allTextContents(), ['85.631', '102.709']);
});

test('Chinese mobile layout, menu and touch navigation', async (t) => {
  const page = await visit(t, true);
  const menu = page.locator('nav summary[aria-label]');
  await menu.tap();
  await page.locator('nav .menu-sheet').getByRole('link', { name: '研究项目' }).tap();
  await page.waitForURL(server.url + 'zh/research/');
  const chart = page.getByRole('slider');
  await chart.tap();
  assert.equal(await chart.getAttribute('aria-valuenow'), '13');
  await page.locator('#daily details summary').tap();
  await checkWidth(page);
  await menu.tap();
  await page.locator('nav .menu-sheet').getByRole('link', { name: '数据与代码' }).tap();
  await page.waitForURL(server.url + 'zh/resources/');
  await page.locator('a[href$="will_links_2024.csv"]').waitFor();
  await checkWidth(page);
});
