import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { defaults, initConfig, loadConfig } from '../src/config.mjs';
import { generationRequest } from '../src/provider.mjs';
import { checkLocalAi, sourcePacket } from '../src/local-ai.mjs';
import { runBrief } from '../src/run.mjs';

const date = '2025-01-15';
const article = { url: 'https://example.org/fictional/test', title: 'Fixture', publisher: 'Example', published: date, excerpt: 'A hypothetical note.' };
const edition = url => ({
  kind: 'daily', date, title: 'Fixture', bluf: ['One fake story'],
  sections: [{ title: 'Science', items: [{ headline: 'One fake headline', summary: 'Synthetic', sources: [{ url }] }] }],
});

test('each detail level changes the generated request and only explicit configuration enables Ollama', t => {
  const args = { kind: 'daily', date, window: date };
  for (const [detail, cap] of [['concise', 4], ['detailed', 12]]) {
    const request = generationRequest(defaults(), { ...args, detail });
    assert.equal(request.detail, detail);
    assert.match(request.prompt, new RegExp('up to ' + cap + ' important items'));
  }
  const standard = generationRequest(defaults(), { ...args, kind: 'daily' }).prompt;
  for (const text of ['since the previous successful issue', '2–5 material items per configured topic', '3–7 day watchlist',
    'medium means one authoritative source', 'specific observed post URLs', 'Prefer informative maps, charts', 'observed during this run']) {
    assert.ok(standard.includes(text), text);
  }
  const weekly = generationRequest(defaults(), { ...args, kind: 'weekly' }).prompt;
  assert.match(weekly, /compare left, center, right and official\/non-Western perspectives; explain missing coverage/);
  assert.throws(() => generationRequest(defaults(), { ...args, detail: 'unavailable' }), /detail/);
});

test('local generation checks the model, bounds sources, keeps output local and rejects invented citations', async t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'world-brief-local-ai-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const file = path.join(root, 'cfg.json');
  initConfig(file, 'en', { detail: 'concise', ollamaModel: 'fixture:local' });
  const cfg = loadConfig(file);
  assert.equal(cfg.detail, 'concise');
  const sources = path.join(root, 'public.json');
  fs.writeFileSync(sources, JSON.stringify([article]));
  let output = article.url;
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    calls.push(url);
    assert.equal(new URL(url).origin, 'http://127.0.0.1:11434');
    assert.equal(options.redirect, 'error');
    if (url.endsWith('/tags')) return Response.json({ models: [{ name: 'fixture:local' }, { name: 'cloud:remote', remote_host: 'example.org' }] });
    const input = JSON.parse(options.body);
    assert.equal(input.format, 'json');
    assert.match(input.prompt, /Detail: detailed/);
    assert.match(input.prompt, /fictional\/test/);
    return Response.json({ response: JSON.stringify(edition(output)) });
  });
  const checked = await checkLocalAi(cfg.provider);
  assert.equal(checked.status, 'ready');
  assert.equal(calls.length, 1);
  await assert.rejects(runBrief(cfg, { date, detail: 'detailed' }), /requires --sources/);
  output = 'https://example.org/invented';
  await assert.rejects(runBrief(cfg, { date, detail: 'detailed', sources }), /not in the supplied sources/);
  assert.ok(!fs.existsSync(path.join(cfg.outRoot, date + '-daily')));
  output = article.url;
  const result = await runBrief(cfg, { date, detail: 'detailed', sources });
  assert.equal(result.detail, 'detailed');
  assert.ok(fs.existsSync(path.join(result.dir, 'index.html')));
  assert.throws(() => sourcePacket([{ ...article, published: '2025-01-16' }], date), /Invalid public source/);
});
