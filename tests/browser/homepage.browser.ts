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
  const name = mobile ? '张岩' : 'Yan Zhang';
  const practice = await page.locator('#about p').nth(2).innerText();
  assert.ok(practice.includes(mobile ? '国家注册城乡规划师' : 'nationally registered urban and rural planner'));
  assert.equal(await page.title(), name);
  assert.equal(await page.locator('.profile h1').innerText(), name);
  await page.locator('nav').getByRole('link', { name, exact: true }).waitFor();
  assert.ok((await page.locator('footer').innerText()).includes('© ' + name));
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

async function checkActivities(page: Page, mobile: boolean) {
  const icpg = page.locator('#presentations .card').filter({ hasText: 'ICPG 2026 Nanjing' });
  const icpgTitle = new URL(page.url()).pathname.startsWith('/zh/')
    ? '极端灾害情景下的通勤者滞留与避难场所配置——以北京都市圈为例'
    : 'Stranded Commuters and Shelter Allocation under Extreme Disaster Scenario: Evidence from the Beijing Metropolitan Region';
  assert.equal(await icpg.locator('h3').innerText(), icpgTitle);
  assert.match(await icpg.innerText(), /31 · Human Mobility in Response to Natural Hazards/);
  for (const section of ['lectures', 'papers']) {
    const jump = page.locator(`#activity-index a[href="#${section}"]`);
    if (mobile) await jump.tap();
    else await jump.click();
    await page.waitForURL(`**/activities/#${section}`);
    await page.locator(`#${section} h2`).waitFor();
  }
  const lecture = await page.locator('#lectures').innerText();
  assert.ok(lecture.includes(mobile ? '因果涌现在复杂系统韧性测度中的实际应用' : 'Applying Causal Emergence'));
  assert.ok(lecture.includes(mobile ? '2026.05.24' : '24 May 2026'));
  assert.equal(await page.locator('a[href*="mp.weixin.qq.com"]').count(), 0);
  assert.equal(await page.locator('#service, #activity-index a[href="#service"]').count(), 0);
  await checkWidth(page);
}

async function checkAwards(page: Page, zh: boolean) {
  const honours = page.locator('#honours');
  await honours.getByText(zh ? '研究生国家奖学金' : 'National Scholarship for Graduate Students', { exact: true }).waitFor();
  assert.equal(await page.locator('main h1').innerText(), zh ? '奖项' : 'Awards');
  assert.equal(await page.locator('main header p').innerText(),
    zh ? '荣誉、资助与学术服务。' : 'Honours, grants and work for the community.');
  const cards = honours.locator('.card');
  assert.equal(await cards.count(), 11);
  assert.equal(await cards.locator('h2 svg').count(), 11);
  assert.equal(await cards.locator('.markdown p').count(), 11);
  const [first, second] = await cards.evaluateAll(items => items.slice(0, 2).map(i => i.getBoundingClientRect().top));
  assert.equal(first === second, page.viewportSize()!.width >= 768);

  const service = page.locator('#service');
  assert.equal(await page.locator('#honours ~ #service h2').innerText(), zh ? '学术服务' : 'Services');
  assert.equal(await service.locator('h3').innerText(), zh ? '期刊审稿人' : 'Journal Reviewer');
  assert.equal(await service.locator('li').count(), 6);
  assert.match(await service.innerText(), /Habitat International/);
  await checkWidth(page);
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
  assert.deepEqual(await nav.locator('[data-nav-href]').allTextContents(),
    ['About', 'Publications', 'Projects', 'Academic Activities', 'Awards', 'CV']);
  await page.locator('#news').getByText('National Scholarship for Graduate Students', { exact: true }).waitFor();
  assert.match(await page.locator('#news').innerText(), /qualifying examination.*Excellent/);
  await page.locator('#about a[href$="projects/#lead"]').click();
  await page.waitForURL(server.url + 'projects/#lead');
  assert.equal(await page.locator('#lead .card').count(), 2);
  assert.match(await page.locator('#lead .card').first().innerText(), /26CXJH0409/);
  await nav.getByRole('link', { name: 'Academic Activities', exact: true }).click();
  await page.waitForURL(server.url + 'activities/');
  await page.getByRole('heading', { name: 'Presentations', exact: true }).waitFor();
  await page.getByRole('heading', { name: 'Conference Papers' }).waitFor();
  const oxford = await page.locator('#presentations .card').filter({ hasText: 'City+2025@Oxford' }).innerText();
  assert.match(oxford, /Graduate School of Nanjing University/);
  assert.match(oxford, /Travel Grant/);
  assert.match(oxford, /Sep 2025/);
  const presentations = page.locator('#presentations');
  assert.match(await presentations.innerText(), /ICPG 2026/);
  assert.match(await presentations.innerText(), /Session 31 · Human Mobility in Response to Natural Hazards/);
  for (const location of ['Shaanxi · Xi’an', 'Jiangsu · Nanjing', 'Hunan · Changsha', 'UK · Oxford']) {
    assert.ok((await presentations.locator('.card p.text-accent').allTextContents()).some(line => line.endsWith(', ' + location)));
  }
  await checkActivities(page, false);
  await nav.getByRole('link', { name: 'Awards', exact: true }).click();
  await page.waitForURL(server.url + 'awards/');
  await checkAwards(page, false);
  await nav.getByRole('link', { name: 'Publications', exact: true }).click();
  await page.waitForURL(server.url + 'publications/');
  await nav.locator('summary[title="English"]').click();
  await nav.locator('a[hreflang="zh"]').click();
  await page.waitForURL(server.url + 'zh/publications/');
  await nav.getByRole('link', { name: '奖项', exact: true }).click();
  await page.waitForURL(server.url + 'zh/awards/');
  await checkAwards(page, true);
  await nav.getByRole('link', { name: '简历', exact: true }).click();
  await page.waitForURL(server.url + 'zh/cv/');
  const cv = page.locator('a[href$="Yan-Zhang-CV.pdf"]');
  await cv.waitFor();
  const pdf = await page.request.get(await cv.evaluate((a: HTMLAnchorElement) => a.href));
  assert.equal(pdf.status(), 200);
  assert.equal((await pdf.body()).subarray(0, 5).toString(), '%PDF-');
  await nav.getByRole('link', { name: '关于我', exact: true }).click();
  await page.waitForURL(server.url + 'zh/');
  await page.locator('.profile h1').waitFor();
});

test('Mobility study, pointer and keyboard selection, accessible values', async (t) => {
  const page = await visit(t);
  await page.goto(server.url + 'research/');
  await page.locator('nav button[aria-label]').waitFor();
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
  const profile = page.locator('.profile');
  assert.equal(await profile.locator('a[title="LinkedIn"]').getAttribute('href'),
    'https://www.linkedin.com/in/yan-zhang-524597440/?locale=zh');
  assert.equal(await profile.locator('a[title="Google Scholar"]').getAttribute('href'),
    'https://scholar.google.com/citations?user=4apPjr0AAAAJ&hl=zh-CN');
  assert.equal(await profile.locator('a[title="ResearchGate"]').getAttribute('href'),
    'https://www.researchgate.net/profile/Yan-Zhang-605');
  const sheet = page.locator('nav .menu-sheet');
  await menu.tap();
  assert.deepEqual(await sheet.getByRole('link').allTextContents(),
    ['关于我', '论文', '项目', '学术活动', '奖项', '简历']);
  await sheet.getByRole('link', { name: '项目' }).tap();
  await page.waitForURL(server.url + 'zh/projects/');
  const projects = page.locator('#lead .card');
  assert.equal(await projects.count(), 2);
  assert.match(await projects.first().innerText(), /不同空间尺度/);
  assert.match(await projects.first().innerText(), /项目编号 26CXJH0409/);
  assert.match(await projects.last().innerText(), /启东市中心城区社区生活圈规划/);
  await checkWidth(page);
  assert.equal(await page.locator('#data, main a[href$="research/"]').count(), 0);
  await menu.tap();
  await sheet.getByRole('link', { name: '学术活动' }).tap();
  await page.waitForURL(server.url + 'zh/activities/');
  const conferences = await page.locator('#presentations').innerText();
  assert.doesNotMatch(conferences, /陕西师范大学|南京大学（|中国南京/);
  const places = await page.locator('#presentations .card p.text-accent').allTextContents();
  assert.deepEqual(places.map(line => line.split('，').at(-1)),
    ['陕西·西安', '江苏·南京', '湖南·长沙', '英国·牛津', '江苏·南京']);
  assert.match(conferences, /2025\.09/);
  assert.match(conferences, /专题 25/);
  assert.match(conferences, /分会场 31/);
  assert.match(conferences, /湖南省工程技术研究中心年会/);
  await checkActivities(page, true);
  await menu.tap();
  await sheet.getByRole('link', { name: '奖项', exact: true }).tap();
  await page.waitForURL(server.url + 'zh/awards/');
  await checkAwards(page, true);
  await page.goto(server.url + 'zh/research/');
  await page.waitForURL(server.url + 'zh/research/');
  const chart = page.getByRole('slider');
  await chart.tap();
  assert.equal(await chart.getAttribute('aria-valuenow'), '13');
  await page.locator('#daily details summary').tap();
  await checkWidth(page);
  await menu.tap();
  await sheet.getByRole('link', { name: '论文' }).tap();
  await page.waitForURL(server.url + 'zh/publications/');
  await page.getByPlaceholder('搜索论文...').fill('贝碧嘉');
  await page.locator('h3 a[href$="zhang2026shanghai/"]').waitFor();
  // The second match mentions the typhoon in its Chinese overview only.
  await page.locator('h3 a[href$="zhang2025multiphase/"]').waitFor();
  await page.locator('h3 a[href$="zhang2025climate/"]').waitFor({ state: 'hidden' });
  assert.equal(await page.locator('h3 a').count(), 2);
  await checkWidth(page);
  await page.locator('h3 a[href$="zhang2026shanghai/"]').tap();
  await page.waitForURL(server.url + 'zh/publications/zhang2026shanghai/');
  await page.locator('article img[src$="zhang2026shanghai.png"]').evaluate((image: HTMLImageElement) => image.decode());
  assert.match(await page.locator('article section').first().innerText(), /中心城区和远郊/);
  await checkWidth(page);
});

for (const zh of [false, true]) {
  test(`Abstracts expand in place and collapse independently (${zh ? 'zh' : 'en'})`, async (t) => {
    const page = await visit(t, zh);
    const base = server.url + (zh ? 'zh/' : '');
    const name = zh ? '摘要' : 'Abstract';
    assert.equal(await page.locator('#featured h2').innerText(), zh ? '精选论文' : 'Selected Publications');
    assert.equal(await page.locator('#news h2').innerText(), zh ? '动态' : 'News');
    const featured = page.locator('#featured .card');
    assert.equal(await featured.count(), 3);
    assert.equal(await featured.locator('h3 a').count(), 3);
    assert.equal(await featured.locator('img, button, details').count(), 0);
    for (const card of await featured.all()) {
      const lines = card.locator('p');
      assert.equal(await lines.count(), 3);
      assert.match(await lines.first().innerText(), /Yan Zhang|张岩/);
      assert.ok((await lines.nth(1).innerText()).trim().length > 0);
      assert.ok(await lines.last().evaluate(p => p.scrollHeight <= p.clientHeight + 1));
    }
    const toggles = page.getByRole('button', { name, exact: true });
    await page.locator('#featured a[href$="/publications/"]').click();
    await page.waitForURL(base + 'publications/');
    assert.equal(await page.locator('main header p').innerText(),
      zh ? '这里收录了我的研究成果。' : 'A collection of my research work.');
    const cards = page.locator('main .card');
    assert.equal(await cards.locator('img').count(), 11);
    assert.equal(await toggles.count(), await cards.count());
    const first = toggles.first();
    const second = toggles.nth(1);
    const panel = cards.first().locator('.overflow-hidden p');
    assert.equal(await first.getAttribute('aria-expanded'), 'false');
    if (zh) await first.tap();
    else await first.click();
    await panel.waitFor();
    assert.equal(await first.getAttribute('aria-expanded'), 'true');
    assert.equal(await second.getAttribute('aria-expanded'), 'false');
    assert.ok((await panel.innerText()).length > 50);
    await checkWidth(page);
    await first.press('Enter');
    await panel.waitFor({ state: 'detached' });
    assert.equal(page.url(), base + 'publications/');
    await page.goto(base + 'activities/#papers');
    const papers = page.locator('#papers .card');
    assert.equal(await papers.locator('summary').count(), await papers.count());
    for (const item of await papers.all()) {
      const summary = item.locator('summary');
      assert.equal(await summary.innerText(), name);
      await summary.click();
      await item.locator('details[open] p').waitFor();
      assert.match(await item.locator('details[open] p').innerText(), /^\p{Script=Han}/u);
      await checkWidth(page);
      await summary.click();
      assert.equal(await item.locator('details[open]').count(), 0);
    }
  });

  test(`Authorship filter with year, search and shared URLs (${zh ? 'zh' : 'en'})`, async (t) => {
    const page = await visit(t, zh);
    const url = server.url + (zh ? 'zh/' : '') + 'publications/';
    await page.goto(url);
    const filters = page.getByRole('button', { name: zh ? '筛选' : 'Filters', exact: true });
    const group = page.getByRole('group', { name: zh ? '作者身份' : 'Authorship' });
    const years = page.getByRole('group', { name: zh ? '年份' : 'Year' });
    const first = group.getByRole('button', { name: zh ? '第一作者' : 'First author' });
    const other = group.getByRole('button', { name: zh ? '其他作者' : 'Co-author' });
    const all = zh ? '全部' : 'All';
    const titles = page.locator('main .card h3 a');
    const links = () => titles.evaluateAll(nodes => nodes.map(node => node.getAttribute('href')));
    // Read the bylines before applying a filter, including English papers on the Chinese page.
    const bylines = await page.locator('main .card').evaluateAll(cards => cards.map(card => ({
      link: card.querySelector('h3 a')!.getAttribute('href'),
      first: /^(Yan Zhang|张岩)(,|$)/.test(card.querySelector('p')!.textContent!),
    })));
    assert.ok(bylines.some(p => p.first) && bylines.some(p => !p.first));
    await filters.click();
    await first.click();
    assert.deepEqual(await links(), bylines.filter(p => p.first).map(p => p.link));
    await page.waitForURL(url + '?authorship=first');
    await page.reload();
    await group.getByRole('button', { name: zh ? '第一作者' : 'First author', pressed: true }).waitFor();
    await other.click();
    assert.deepEqual(await links(), bylines.filter(p => !p.first).map(p => p.link));
    await years.getByRole('button', { name: '2025' }).click();
    const search = page.getByRole('textbox', { name: zh ? '搜索论文...' : 'Search publications...' });
    await search.fill(zh ? '京津冀' : 'Tianjin');
    assert.equal(await titles.count(), 1);
    assert.match((await titles.getAttribute('href'))!, /zhao2025population\/$/);
    await group.getByRole('button', { name: all }).click();
    assert.equal(await titles.count(), 2);
    await search.fill('');
    await years.getByRole('button', { name: all }).click();
    await page.waitForURL(url);
    assert.deepEqual(await links(), bylines.map(p => p.link));
    await checkWidth(page);
  });
}
