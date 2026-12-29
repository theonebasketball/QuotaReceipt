'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const Engine = require('../src/engine.js');

const read = (name) => fs.readFileSync(path.join(__dirname, '..', name), 'utf8');
const examples = vm.createContext({ E: Engine });
vm.runInContext(read('src/examples.js'), examples);

test('Standalone download has one syntactically valid script and no remote dependencies', () => {
  const page = read('QuotaReceipt.html');
  const scripts = [...page.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  assert.equal(scripts.length, 1);
  assert.doesNotThrow(() => new vm.Script(scripts[0][1]));
  assert.doesNotMatch(page, /\{\{(scripts|styles\.css)\}\}/);
  assert.doesNotMatch(page, /<(script|link|img|iframe)\b[^>]*(src|href)=["']https?:/i);
  assert.match(page, /connect-src 'none'/);
});

test('Built-in public example matches the downloadable fixture and Markdown report', () => {
  const readings = Engine.collect();
  for (const line of read('examples/71487.jsonl').split('\n')) Engine.line(readings, line);
  const { data: points, stats } = Engine.finish(readings);
  assert.deepEqual(examples.publicCase().data, points);
  const report = Engine.report({
    points,
    stats,
    result: Engine.analyze(points),
    mode: 'case',
    threshold: 15,
    minutes: 15,
  });
  assert.equal(report.trim(), read('examples/case-report.md').trim());
});

test('Synthetic preview shows two windows with separate trends', () => {
  const demo = examples.sample().data;
  const weekly = demo.filter((p) => p.windowMinutes === 10080);
  const short = demo.filter((p) => p.windowMinutes === 300);
  assert.equal(weekly.length, 49);
  assert.equal(short.length, 49);
  assert.deepEqual(
    Engine.analyze(weekly).flags.map((f) => f.kind),
    ['drop', 'flip', 'balance'],
  );
  assert.deepEqual(
    Engine.analyze(short).flags.map((f) => f.kind),
    ['drop', 'balance'],
  );
});

test('Page comparison is explicit in Markdown and leaves CSV measurements unchanged', () => {
  const batch = Engine.collect();
  read('examples/synthetic.csv')
    .split('\n')
    .forEach((line) => Engine.line(batch, line, true));
  const { data: points, stats } = Engine.finish(batch);
  const before = Engine.csv(points);
  const manual = [{ timestamp: points.at(-1).timestamp, remaining: 32 }];
  const result = Engine.analyze(points, 15, 15, manual);
  assert.equal(result.comparisons[0].diff, 34);
  const report = Engine.report({
    points,
    stats,
    result,
    mode: 'import',
    threshold: 15,
    minutes: 15,
  });
  assert.match(report, /UI 32% vs record 66%/);
  assert.match(report, /credit balance 420 → 370/);
  assert.match(report, /saved resets 2 → 1/);
  assert.equal(Engine.csv(points), before);
});

test('Browser import reassembles split UTF-8 and accepts an unterminated final line', async () => {
  // A minimal button stub accepts the import dialog's click handler.
  const imports = vm.createContext({
    E: Engine,
    TextDecoder,
    performance,
    setTimeout,
    $: () => ({}),
  });
  vm.runInContext(read('src/import.js'), imports);
  const first = '{"type":"session_meta","label":"测试"}\n';
  const bytes = new TextEncoder().encode(first + read('examples/71487.jsonl').trim());
  const stream = new ReadableStream({
    start(controller) {
      for (let i = 0; i < bytes.length; i += 11) controller.enqueue(bytes.slice(i, i + 11));
      controller.close();
    },
  });
  const batch = Engine.collect();
  await imports.stream(
    batch,
    { name: 'synthetic.jsonl', stream: () => stream },
    new AbortController().signal,
    () => {},
  );
  assert.equal(Engine.finish(batch).data.length, 7);
  assert.equal(batch.stats.ignored, 1);
  assert.equal(batch.stats.invalid, 0);
});
