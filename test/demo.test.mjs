import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { buildDemo } from '../scripts/build-demo.mjs';
test('public preview includes only synthetic bilingual fixtures and disables direct AI requests', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'world-brief-demo-'));
  t.after(() => { if (root.startsWith(path.join(os.tmpdir(), 'world-brief-demo-'))) fs.rmSync(root, { recursive: true, force: true }); });
  buildDemo(root);
  assert.match(fs.readFileSync(path.join(root, 'index.html'), 'utf8'), /Fictional sample/);
  for (const locale of ['en', 'zh']) {
    const manifest = JSON.parse(fs.readFileSync(path.join(root, locale, 'latest.json'), 'utf8'));
    assert.equal(manifest.length, 2);
    for (const entry of manifest) {
      const html = fs.readFileSync(path.join(root, locale, entry.dir, 'index.html'), 'utf8');
      assert.match(html, /"mode":"static"/);
      assert.match(html, /data.mode !== 'static'/);
      assert.match(html, /https:\/\/example.org\//);
    }
  }
  assert.ok(!fs.existsSync(path.join(root, 'config.json')));
  const home = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const embedded = JSON.parse(home.match(/id="demo-links">(.*?)<\/script>/s)[1]);
  for (const locale of ['zh', 'en']) {
    const editions = ['concise', 'standard', 'detailed'].map(level => {
      const filename = path.join(root, embedded[locale][level].daily);
      const html = fs.readFileSync(filename, 'utf8');
      assert.match(html, /Fictional|虚构/);
      const issue = JSON.parse(fs.readFileSync(path.join(path.dirname(filename), 'brief.json'), 'utf8'));
      assert.equal(issue.locale, locale);
      return issue.sections.flatMap(section => section.items);
    });
    assert.deepEqual(editions.map(items => items.length), [2, 3, 4]);
    assert.equal(editions[0][0].headline, editions[2][0].headline);
    assert.equal(editions[0][0].why_it_matters, undefined);
    assert.ok(editions[1][0].why_it_matters);
    assert.ok(editions[2][0].summary.length > editions[1][0].summary.length);
    const voices = ['concise', 'standard', 'detailed'].map(level => {
      const filename = path.join(root, embedded[locale][level].weekly);
      return JSON.parse(fs.readFileSync(path.join(path.dirname(filename), 'brief.json'), 'utf8')).sections[0].items[0].voices.length;
    });
    assert.deepEqual(voices, [2, 3, 4]);
    assert.match(fs.readFileSync(path.join(root, `usage.${locale}.html`), 'utf8'), /--ollama-model MODEL/);
  }
});
