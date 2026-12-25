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
