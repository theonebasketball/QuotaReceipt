'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const E = require('../src/engine.js');
const t = Date.parse('2026-12-28T01:00:00Z'),
  z = t + 86400000;
const point = (i, r, attrs = {}) => ({
  timestamp: t + i * 60000,
  windowMinutes: 10080,
  remaining: r,
  resetAt: z,
  balance: null,
  resetCount: null,
  source: 'log',
  ...attrs,
});
const flags = (p, ...opts) => E.analyze(p, ...opts).flags.map((f) => f.kind);
function read(file) {
  const b = E.collect();
  fs.readFileSync(__dirname + '/../examples/' + file, 'utf8')
    .split('\n')
    .forEach((l) => E.line(b, l, file.endsWith('csv')));
  return E.finish(b);
}
const input = (timestamp = t, used = 42) => ({
  timestamp,
  type: 'event_msg',
  payload: {
    type: 'token_count',
    rate_limits: {
      limit_id: 'codex',
      primary: { window_minutes: 10080, used_percent: used, resets_at: z / 1000 },
    },
  },
});
test('Public #71487 has a reversal, not 52 points of inferred consumption', () => {
  const { data, stats } = read('71487.jsonl');
  assert.deepEqual(
    data.map((p) => p.remaining),
    [94, 50, 48, 100, 48, 100, 99],
  );
  assert.deepEqual(flags(data), ['flip']);
  const report = E.report({
    points: data,
    result: E.analyze(data),
    mode: 'case',
    threshold: 15,
    minutes: 15,
    stats,
  });
  for (const p of data.slice(2, 6)) assert.ok(report.includes(E.iso(p.timestamp)));
  assert.match(report, /DO NOT SUBMIT/);
});
test('Cumulative drops and separate credit and reset changes', () => {
  assert.deepEqual(flags(read('synthetic.csv').data), ['drop', 'balance', 'spent']);
});
test('Weekly primary and 5-hour secondary, decimal percent, string balance', () => {
  const b = E.collect(),
    o = input(t, 12.5);
  o.payload.rate_limits.secondary = { window_minutes: 300, used_percent: 15 };
  o.payload.rate_limits.credits = { balance: '12.02' };
  E.line(b, JSON.stringify(o));
  assert.deepEqual(
    E.finish(b).data.map((p) => [p.windowMinutes, p.remaining, p.balance, p.resetAt]),
    [
      [10080, 87.5, 12.02, z],
      [300, 85, 12.02, null],
    ],
  );
});
test('5-hour primary, weekly secondary, nullable limits, other meters ignored', () => {
  const b = E.collect();
  E.ingest(b, {
    timestamp: t,
    result: {
      rateLimitsByLimitId: {
        codex: {
          primary: { usedPercent: 100, windowDurationMins: 300 },
          secondary: { usedPercent: 0, windowDurationMins: 10080 },
        },
      },
      rateLimitResetCredits: { availableCount: 2 },
    },
  });
  E.ingest(b, {
    timestamp: t,
    primary: { usedPercent: 50, windowDurationMins: 300 },
    limitId: 'review',
  });
  E.ingest(b, {
    timestamp: t,
    type: 'event_msg',
    payload: { type: 'token_count', rate_limits: null },
  });
  assert.deepEqual(
    E.finish(b).data.map((p) => [p.windowMinutes, p.remaining, p.resetCount]),
    [
      [300, 0, 2],
      [10080, 100, 2],
    ],
  );
});
test('The recorded reset boundary and timestamp changes break the comparison', () => {
  assert.deepEqual(flags([point(0, 97), point(2, 1, { resetAt: z + 1000 })]), []);
  assert.deepEqual(
    flags([point(0, 97, { resetAt: t + 60000 }), point(2, 1, { resetAt: t + 60000 })]),
    [],
  );
});
test('Ignores long gaps, recognizes a shorter rolling interval', () => {
  assert.deepEqual(flags([point(0, 100), point(50, 30)]), []);
  const p = [point(0, 100), point(10, 95), point(20, 85), point(21, 80)];
  assert.deepEqual(flags(p), ['drop']);
  assert.deepEqual(flags(p, 21, 15), []);
});
test('Unreadable, out-of-range or ambiguous time never becomes zero', () => {
  const b = E.collect();
  for (const s of [
    '{bad',
    'null',
    '{}',
    '[]',
    JSON.stringify(input('2026-12-01T12:30', 97)),
    JSON.stringify(input(t, 110)),
    JSON.stringify(input(t, null)),
    JSON.stringify(input(t, -1)),
  ])
    E.line(b, s);
  assert.equal(E.finish(b).data.length, 0);
  assert.equal(E.time('2026-02-31T09:00:00Z'), null);
  assert.equal(E.time('2026-12-28T09:00+08:00'), t);
});
test('Missing balances, stale 0 and unlimited values are not charged amounts', () => {
  const b = E.collect(),
    o = input();
  o.payload.rate_limits.credits = { balance: 1, unlimited: true };
  E.ingest(b, o);
  assert.equal(b.data[0].balance, null);
  assert.deepEqual(
    flags([point(0, 20, { balance: 45 }), point(1, 20), point(2, 20, { balance: 0 })]),
    [],
  );
});
test('CSV round trip retains the normalized numeric readings', () => {
  const p = read('synthetic.csv').data,
    b = E.collect();
  E.csv(p)
    .split('\n')
    .forEach((l) => E.line(b, l, true));
  assert.deepEqual(E.finish(b).data, p);
});
test('Ordering and duplicate input are stable', () => {
  const b = E.collect();
  for (const o of [input(t + 60000), input(t), input(t), input(t, 50)]) E.ingest(b, o);
  const { data, stats } = E.finish(b);
  assert.equal(stats.duplicate, 1);
  assert.equal(data[0].timestamp, t);
  assert.deepEqual(flags(data), ['conflict']);
});
test('Different reported accounts or plans cannot be combined', () => {
  const b = E.collect();
  for (const id of ['A', 'B']) E.ingest(b, { ...input(), accountId: id });
  assert.throws(() => E.finish(b), /账号/);
  const b2 = E.collect();
  for (const type of ['pro', 'plus']) {
    const o = input();
    o.payload.rate_limits.plan_type = type;
    E.ingest(b2, o);
  }
  assert.throws(() => E.finish(b2), /套餐/);
});
test('Manual comparison boundary and detached observations', () => {
  const p = [point(0, 80)];
  const m = [point(2, 75), point(3, 40), point(1, 76)];
  const a = E.analyze(p, 15, 15, m);
  assert.deepEqual(
    a.flags.map((f) => f.kind),
    ['compare'],
  );
  assert.equal(a.comparisons[1].within, false);
});
test('No text fields, credentials, paths, IDs, or formula payloads in exports', () => {
  const b = E.collect(),
    secret = 'private-DO-NOT-SHARE';
  const o = input();
  o.accountId = secret;
  o.path = secret;
  o.payload.prompt = secret;
  o.payload.rate_limits.credits = { balance: '=cmd(' + secret + ')' };
  E.line(b, JSON.stringify(o));
  const { data, stats } = E.finish(b);
  const out =
    E.report({
      points: data,
      result: E.analyze(data),
      threshold: 15,
      minutes: 15,
      mode: 'import',
      stats,
    }) +
    E.csv(data) +
    JSON.stringify(data);
  assert.ok(!out.includes(secret));
  assert.equal(stats.badOptional, 1);
});
test('Single reading and clock moving backwards', () => {
  assert.deepEqual(flags([point(0, 97)]), []);
  assert.deepEqual(flags([point(0, 97), point(2, 97, { resetAt: z - 120000 })]), ['back']);
  assert.deepEqual(flags([point(0, 70), point(2, 83)]), ['rebound']);
});
test('10,000 shuffled snapshots, repeated input and neutral trends', () => {
  const b = E.collect();
  for (let i = 9999; i >= 0; i--) {
    const o = input(t + i * 1000, 25);
    E.ingest(b, o);
    E.ingest(b, o);
  }
  const { data, stats } = E.finish(b);
  assert.equal(stats.duplicate, 10000);
  assert.equal(data.length, 10000);
  assert.deepEqual(flags(data), []);
});
