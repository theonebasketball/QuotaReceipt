'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const Engine = require('../src/engine.js');

const read = (file) => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const context = vm.createContext({
  Engine,
  E: Engine,
  location: { hash: '' },
  navigator: { language: 'zh-CN' },
});
vm.runInContext(read('src/i18n.js'), context);
vm.runInContext(read('src/examples.js'), context);

test('Pages serves the same self-contained bundle as the offline build', () => {
  assert.equal(read('docs/index.html'), read('QuotaReceipt.html'));
  assert.match(read('docs/index.html'), /connect-src 'none'/);
  assert.doesNotMatch(
    read('docs/index.html'),
    /\b(?:localStorage|sessionStorage|indexedDB|fetch\(|XMLHttpRequest)\b/,
  );
});

test('Explicit language fragments take precedence over the browser language', () => {
  const { resolveLanguage } = context;
  assert.equal(resolveLanguage('#en', 'zh-CN'), 'en');
  assert.equal(resolveLanguage('#zh', 'en-US'), 'zh');
  assert.equal(resolveLanguage('', 'zh-Hant'), 'zh');
  assert.equal(resolveLanguage('#other', 'de'), 'en');
  assert.equal(resolveLanguage('', 'en'), 'en');
});

test('Both languages cover the template, dialogs, tooltips and every flag', () => {
  const keys = new Set();
  for (const [, key] of read('src/index.html').matchAll(/data-(?:i18n|aria|title)="([^"]+)"/g))
    keys.add(key);
  for (const file of ['app.js', 'chart.js', 'import.js']) {
    for (const [, key] of read('src/' + file).matchAll(/\bt\('(\w+)'\)/g)) keys.add(key);
  }
  for (const key of ['shortMeter', 'weekMeter', 'accountsError', 'limitError', 'plansError'])
    keys.add(key);
  assert.ok(keys.size > 130);
  for (const lang of ['zh', 'en']) {
    vm.runInContext("language = '" + lang + "'", context);
    for (const key of keys) {
      const value = context.t(key);
      assert.equal(typeof value, 'string', key);
      if (lang === 'en') assert.doesNotMatch(value, /[\u4e00-\u9fff]/);
    }
    for (const kind of Object.keys(Engine.titles)) {
      assert.ok(context.flagName(kind));
      assert.ok(context.flagAdvice(kind));
    }
  }
});

test('Localized reports preserve the same evidence, warnings and UTC timestamps', () => {
  const { data: points, stats } = context.publicCase();
  const manual = [{ timestamp: points.at(-1).timestamp, remaining: 6 }];
  const input = {
    points,
    stats,
    threshold: 15,
    minutes: 15,
    mode: 'case',
    result: Engine.analyze(points, 15, 15, manual),
  };
  const zh = Engine.report({ ...input, lang: 'zh' });
  const en = Engine.report({ ...input, lang: 'en' });
  assert.match(zh, /请勿提交/);
  assert.match(zh, /重置时间折返/);
  assert.match(zh, /手动录入的用量页读数/);
  assert.match(en, /DO NOT SUBMIT/);
  assert.match(en, /Previous reset time returned/);
  assert.doesNotMatch(en, /[\u4e00-\u9fff]/);
  const measurements = (s) =>
    s
      .split('\n')
      .filter((l) => /^\d{4}-/.test(l))
      .map((l) => l.split(' | ').slice(0, 5));
  assert.ok(measurements(en).length >= 4);
  assert.deepEqual(measurements(zh), measurements(en));
  assert.equal(Engine.report(input), en);
});

test('Both guides link directly to the Chinese and English Pages views', () => {
  for (const file of ['README.md', 'README.en.md']) {
    for (const lang of ['zh', 'en']) {
      assert.ok(read(file).includes('https://theonebasketball.github.io/QuotaReceipt/#' + lang));
    }
  }
});
