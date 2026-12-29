// No personal session data. Both datasets pass through the normal parser.
// sample() simulates two quota windows. publicCase() recreates seven public
// observations, including the four consecutive RPC readings in issue #71487.
function sample() {
  const b = E.collect();
  const weekly = [
    96, 95, 94, 94, 92, 91, 91, 90, 89, 87, 86, 85, 84, 64, 63, 61, 61, 60, 59, 58, 57, 56, 54, 53,
    52, 52, 51, 50, 49, 49, 48, 48, 46, 45, 43, 42, 42, 42, 41, 40, 40, 39, 39, 38, 38, 37, 36, 35,
    34,
  ];
  const base = Date.parse('2026-12-28T01:00:00Z');
  weekly.forEach((r, i) => {
    const z = base + 5 * 86400000 + (i >= 27 && i < 30 ? 3600000 : 0);
    const five = i < 25 ? 95 - 2 * i : i === 25 ? 27 : Math.max(3, 27 - (i - 25));
    E.ingest(b, {
      timestamp: base + i * 300000,
      type: 'event_msg',
      payload: {
        type: 'token_count',
        rate_limits: {
          limit_id: 'codex',
          primary: {
            window_minutes: 300,
            used_percent: 100 - five,
            resets_at: (base + 5 * 3600000) / 1000,
          },
          secondary: { window_minutes: 10080, used_percent: 100 - r, resets_at: z / 1000 },
          credits: { balance: i >= 37 ? '840' : '960' },
        },
      },
    });
  });
  return E.finish(b);
}
function publicCase() {
  // Transcribed observations from github.com/openai/codex/issues/71487 (UTC).
  const b = E.collect();
  for (const [ts, u, z] of [
    ['26T21:04:01', 6, 1798845443],
    ['27T03:46:01', 50, 1798929234],
    ['27T23:58:46', 52, 1798929234],
    ['28T00:03:46', 0, 1799021026],
    ['28T00:08:46', 52, 1798929234],
    ['28T00:13:46', 0, 1799021514],
    ['28T16:58:09', 1, 1799021514],
  ]) {
    E.ingest(b, {
      timestamp: '2026-12-' + ts + 'Z',
      result: {
        rateLimits: {
          limitId: 'codex',
          primary: { windowDurationMins: 10080, usedPercent: u, resetsAt: z },
        },
      },
    });
  }
  b.data[0].source = 'log';
  return E.finish(b);
}
