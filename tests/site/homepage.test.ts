import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'smol-toml';

const root = join(import.meta.dirname, '../..');
const read = (file: string) => readFileSync(join(root, file), 'utf8');
const settings = (dir: string) => parse(read(dir + '/config.toml')) as {
  navigation: { href: string; target: string }[];
  author: { name: string };
};

test('every navigation entry has a page in both languages', () => {
  const { navigation } = settings('content');
  for (const language of ['content', 'content_zh']) {
    const menu = settings(language).navigation;
    assert.deepEqual(menu.map(entry => entry.href), navigation.map(entry => entry.href));
    for (const { target } of menu) assert.ok(existsSync(join(root, language, target + '.toml')), target);
  }
});

test('all resource links have a counterpart in the other language', () => {
  const urls = (language: string) => [...read(language + '/resources.toml').matchAll(/url = "([^"]+)"/g)].map(match => match[1]).sort();
  const english = urls('content');
  assert.ok(english.length > 0);
  assert.deepEqual(urls('content_zh'), english);
});

test('all pages, assets and internal links resolve after a build', { skip: !existsSync(join(root, 'out/index.html')) }, () => {
  const base = 'https://njuzhangyan.github.io/';
  for (const locale of ['', 'zh/']) {
    const config = settings(locale ? 'content_zh' : 'content');
    for (const { href } of config.navigation) {
      const path = locale + (href === '/' ? '' : href.slice(1) + '/');
      const html = read('out/' + path + 'index.html');
      assert.ok(html.includes('<html lang="' + (locale ? 'zh' : 'en') + '"'));
      assert.ok(html.includes(config.author.name));
      for (const [, link] of html.matchAll(/<(?:a|img|script|link) [^>]*?\b(?:href|src)="([^"]+)"/g)) {
        const url = new URL(link, base + path);
        if (url.origin + '/' !== base) continue;
        const file = 'out' + url.pathname + (url.pathname.endsWith('/') ? 'index.html' : '');
        assert.ok(existsSync(join(root, file)), path + ' → ' + file);
        if (url.hash) assert.ok(read(file).includes('id="' + url.hash.slice(1) + '"'), file + url.hash);
      }
    }
  }
});

test('journal papers have matching detail pages and Chinese records use Chinese titles and author names', {
  skip: !existsSync(join(root, 'out/index.html')),
}, () => {
  const papers = (language: string) => new Map([...read(language + '/publications.bib')
    .matchAll(/@article\{([^,]+),([\s\S]*?)\n\}/g)].map(([, id, body]) => [
      id, Object.fromEntries([...body.matchAll(/(\w+)\s*=\s*\{((?:\\.|[^}\\])+)\}/g)].map(m => [m[1], m[2]])),
    ] as const));
  const en = papers('content');
  const zh = papers('content_zh');
  assert.deepEqual(new Set(en.keys()), new Set(zh.keys()));
  for (const [id, paper] of zh) {
    const english = en.get(id)!;
    assert.equal(english.year, paper.year);
    assert.equal(english.preview, paper.preview);
    assert.equal(english.figure, paper.figure);
    assert.ok(existsSync(join(root, 'out/papers', paper.preview)), id);
    assert.equal(paper.description.match(/[。？]/g)?.length, 2, id);
    assert.equal(english.description.match(/[.?](?: |$)/g)?.length, 2, id);
    assert.equal(english.doi ?? english.url, paper.doi ?? paper.url);
    // Chinese journals publish a separate English abstract for the English site.
    assert.match(english.abstract, /^[A-Z].+\.$/, id);
    if (paper.badges !== 'In Chinese') assert.equal(english.abstract, paper.abstract, id);
    assert.doesNotMatch(paper.abstract, /[\r\n]/, id);
    assert.match(paper.abstract, paper.badges === 'In Chinese' ? /^\p{Script=Han}.+。$/u : /^[A-Z].+\.$/, id);
    for (const prefix of ['', 'zh/']) {
      const file = 'out/' + prefix + 'publications/' + id + '/index.html';
      assert.ok(existsSync(join(root, file)), file);
      const markup = read(file);
      assert.ok(markup.includes('papers/' + paper.preview), file);
      assert.ok(markup.includes(prefix ? '查看大图' : 'View figure'), file);
      const citation = markup.match(/<pre[^>]*>([\s\S]*?)<\/pre>/)?.[1];
      assert.ok(citation, file);
      assert.doesNotMatch(citation, /(?:abstract|description|figure|preview)\s*=/);
      assert.ok(markup.includes('name="citation_title"'), file);
      assert.ok(markup.includes((prefix ? paper : english).abstract.slice(0, 24)), file);
      if (prefix && paper.badges === 'In Chinese') {
        for (const name of [paper.title, paper.journal, ...paper.author.split(' and ')]) {
          assert.match(name, /\p{Script=Han}/u);
          assert.ok(markup.includes(name), name);
        }
        assert.ok(!markup.includes(english.title));
      }
    }
  }
});
