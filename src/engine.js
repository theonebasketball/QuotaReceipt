/* QuotaReceipt — strict field projection. No raw event or free text is retained. */
const Engine = (() => {
  'use strict';
  /**
   * Snapshot fields are the only input-derived fields available to exports.
   * Times use epoch milliseconds. Percentages always mean remaining allowance.
   * @typedef {Object} Snapshot
   * @property {number} timestamp
   * @property {300|10080} windowMinutes
   * @property {number} remaining
   * @property {number|null} resetAt
   * @property {number|null} balance
   * @property {number|null} resetCount
   * @property {'log'|'snapshot'|'csv'|'manual'} source
   * @property {boolean} [ambiguous] Same time and window, conflicting readings.
   */
  // A stable code lets the UI translate a known validation failure without
  // displaying arbitrary parser errors or file contents.
  class InputError extends Error {
    constructor(code, message) {
      super(message);
      this.code = code;
    }
  }
  const MINUTE_MS = 60000;
  const RAPID_RESET_MS = 30 * MINUTE_MS;
  const PAGE_TOLERANCE_MS = 2 * MINUTE_MS;
  const MAX_READINGS = 200000;
  const round = (n) => Math.round(n * 1e6) / 1e6;
  const num = (n) =>
    typeof n === 'number'
      ? Number.isFinite(n)
        ? n
        : null
      : typeof n === 'string' && /^\d+(\.\d+)?$/.test(n.trim()) && Number.isFinite(+n)
        ? +n
        : null;
  function time(v) {
    let n = num(v);
    if (n != null) n = n < 1e11 ? n * 1000 : n;
    else if (
      typeof v === 'string' &&
      /^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d(\.\d+)?)?(Z|[+-]\d\d:\d\d)$/i.test(v)
    ) {
      n = Date.parse(v);
      const date = new Date(v.slice(0, 10) + 'T00:00:00Z');
      if (
        !Number.isFinite(n) ||
        !Number.isFinite(date.getTime()) ||
        date.toISOString().slice(0, 10) !== v.slice(0, 10)
      )
        return null;
    } else return null;
    return n >= Date.UTC(2020, 0, 1) && n < Date.UTC(2100, 0, 1) ? Math.round(n) : null;
  }
  const iso = (t) => (t == null ? '' : new Date(t).toISOString());
  const stats = () => ({
    lines: 0,
    invalid: 0,
    ignored: 0,
    duplicate: 0,
    missing: 0,
    badOptional: 0,
    legacy: 0,
    skipped: 0,
  });
  const csvHead = 'timestamp,window_minutes,remaining_percent,resets_at,balance,reset_count';
  const collect = () => ({ data: [], stats: stats(), accounts: new Set(), plans: new Set() });
  // Never turn unavailable telemetry into a zero balance. Optional fields
  // are independently validated so one malformed value cannot erase a sample.
  function store(b, t, m, r, z, c, k, source) {
    m = num(m);
    r = num(r);
    if (![10080, 300].includes(m) || t == null || r == null || r < 0 || r > 100) {
      b.stats.invalid++;
      return;
    }
    const reset = time(z);
    let balance = num(c),
      count = num(k);
    if (balance != null && (balance < 0 || balance > 1e12)) balance = null;
    if (count != null && (!Number.isSafeInteger(count) || count < 0)) count = null;
    for (const [orig, parsed] of [
      [z, reset],
      [c, balance],
      [k, count],
    ]) {
      if (orig != null && orig !== '' && parsed == null) b.stats.badOptional++;
    }
    if (b.data.length >= MAX_READINGS)
      throw new InputError('limitError', '一次最多读取 20 万条额度快照，请按日期分批导入。');
    b.data.push({
      timestamp: t,
      windowMinutes: m,
      remaining: round(r),
      resetAt: reset,
      balance: balance == null ? null : round(balance),
      resetCount: count,
      source,
    });
  }
  /** Normalize CLI token_count events and timestamped account RPC results. */
  function ingest(b, o) {
    if (!o || typeof o !== 'object' || Array.isArray(o)) {
      b.stats.invalid++;
      return;
    }
    const t = time(o.timestamp ?? o.observed_at ?? o.observedAt);
    const isLog = o.type === 'event_msg' && o.payload?.type === 'token_count';
    if (o.type && !isLog && o.type !== 'token_count') {
      b.stats.ignored++;
      return;
    }
    const base = isLog ? o.payload : (o.result ?? o.params ?? o);
    const byId = base.rateLimitsByLimitId ?? base.rate_limits_by_limit_id;
    const a =
      byId?.codex ??
      base.rate_limits ??
      base.rateLimits ??
      (base.primary || base.secondary ? base : null);
    if (!a) {
      b.stats.missing++;
      return;
    }
    const id = a.limit_id ?? a.limitId;
    if (id != null && id !== 'codex') {
      b.stats.ignored++;
      return;
    }
    if (!t || !(a.primary || a.secondary)) {
      b.stats.invalid++;
      return;
    }
    if (id == null && byId?.codex == null) b.stats.legacy++;
    const account =
      base.accountId ??
      base.account_id ??
      a.accountId ??
      a.account_id ??
      o.accountId ??
      o.account_id;
    // IDs are used only for a local mixed-account check and discarded on commit.
    if (typeof account === 'string' && account) b.accounts.add(account);
    const plan = a.planType ?? a.plan_type;
    if (typeof plan === 'string' && plan) b.plans.add(plan);
    const credits = a.credits?.unlimited === true ? null : a.credits?.balance;
    const count =
      base.rateLimitResetCredits?.availableCount ??
      base.rate_limit_reset_credits?.available_count ??
      a.rateLimitResetCredits?.availableCount ??
      a.rate_limit_reset_credits?.available_count;
    // The weekly window can appear in either position, depending on the plan.
    for (const w of [a.primary, a.secondary])
      if (w) {
        const used = num(w.used_percent ?? w.usedPercent);
        const m = num(w.window_minutes ?? w.windowDurationMins);
        if (m && ![300, 10080].includes(m)) {
          b.stats.ignored++;
          continue;
        }
        store(
          b,
          t,
          m,
          used == null ? null : 100 - used,
          w.resets_at ?? w.resetsAt,
          credits,
          count,
          isLog ? 'log' : 'snapshot',
        );
      }
  }
  function line(b, raw, csv = false) {
    const l = raw.trim();
    if (!l) return;
    b.stats.lines++;
    if (csv) {
      if (l === csvHead) return;
      const cells = l.split(',').map((x) => x.trim().replace(/^"(.*)"$/, '$1'));
      if (cells.length < 3 || cells.length > 6) {
        b.stats.invalid++;
        return;
      }
      const [ts, m, r, z, c, k] = cells;
      store(b, time(ts), m, r, z, c, k, 'csv');
      return;
    }
    let obj;
    try {
      obj = JSON.parse(l);
    } catch {
      b.stats.invalid++;
      return;
    }
    ingest(b, obj);
  }
  /** Sort before collapsing duplicates. An exact repeat is harmless, but
   * two values at one timestamp are kept and excluded from trend comparisons.
   */
  function finish(b) {
    if (b.accounts.size > 1)
      throw new InputError(
        'accountsError',
        '检测到多个账号。请分别导入同一账号、同一工作区的记录。',
      );
    if (b.plans.size > 1)
      throw new InputError(
        'plansError',
        '检测到不同套餐。请按套餐分批导入，以免把换档误判为额度变化。',
      );
    const data = [],
      seen = new Set();
    for (const p of b.data.sort((a, b) => a.timestamp - b.timestamp)) {
      const key = [
        p.timestamp,
        p.windowMinutes,
        p.remaining,
        p.resetAt,
        p.balance,
        p.resetCount,
      ].join('/');
      if (seen.has(key)) {
        b.stats.duplicate++;
        continue;
      }
      seen.add(key);
      data.push(p);
    }
    const prev = new Map();
    for (const p of data) {
      const a = prev.get(p.windowMinutes);
      if (a && a.timestamp === p.timestamp) {
        a.ambiguous = true;
        p.ambiguous = true;
      }
      prev.set(p.windowMinutes, p);
    }
    return { data, stats: b.stats };
  }
  const titles = {
    drop: '额度快速下降',
    flip: '重置时间折返',
    back: '重置时间提前',
    rebound: '窗口内额度回升',
    balance: '额度尚余，点数减少',
    spent: '重置次数减少，额度未回升',
    conflict: '同一时刻读数不一致',
    compare: '页面与日志有差异',
  };
  const english = {
    drop: 'Rapid decrease',
    flip: 'Previous reset time returned',
    back: 'Reset time moved earlier',
    rebound: 'Remaining allowance rose in the same window',
    balance: 'Credit balance fell with allowance still showing',
    spent: 'Fewer saved resets without visible recovery',
    conflict: 'Conflicting readings at the same timestamp',
    compare: 'UI and nearby log differ',
  };
  const advice = {
    drop: '请对照这段时间的长任务、并发会话和 ChatGPT 共享用量。仅凭读数无法归因到单个请求。',
    flip: '此前的重置时间再次出现。请刷新用量页，核对工作区、重置历史和读数是否稳定。',
    back: '预计重置时间向前移动。建议核对是否切换过工作区、套餐或用过重置。',
    rebound: '同一重置时间下，可用比例回升。请检查延迟更新、补发额度或跨设备同步。',
    balance:
      '检查另一额度窗口是否耗尽，以及共享用量、模型和点数明细。这里只记录同时出现的两个变化。',
    spent: '请对照重置历史中的使用与到期时间。两次采样之间可能发生过重置后再次消耗。',
    conflict: '同一时间出现多组读数。请确认账号和工作区，并检查多个客户端是否同时写入。',
    compare: '页面值由你手动输入。请核对两个时间点之间的活动和页面刷新延迟。',
  };
  /**
   * Analyze one meter at a time, in chronological order.
   * @param {Snapshot[]} points
   * @param {number} threshold Percentage points lost before flagging a run.
   * @param {number} minutes Maximum duration of one run or adjacent comparison.
   * @param {Array<{timestamp:number,remaining:number}>} manual UI readings.
   */
  function analyze(points, threshold = 15, minutes = 15, manual = []) {
    const flags = [],
      byIndex = new Map(),
      period = minutes * MINUTE_MS;
    let start = 0,
      lastReset = null,
      older = null,
      previousChange = -Infinity;
    const push = (kind, i, j = i - 1, extra = {}) => {
      const v = { kind, i, j, a: points[j], b: points[i], ...extra };
      flags.push(v);
      if (!byIndex.has(i)) byIndex.set(i, []);
      byIndex.get(i).push(v);
    };
    for (let i = 0; i < points.length; i++) {
      const p = points[i],
        a = points[i - 1];
      if (!a) {
        lastReset = p.resetAt;
        continue;
      }
      if (p.timestamp === a.timestamp) {
        push('conflict', i);
        start = i;
        lastReset = p.resetAt;
        older = null;
        continue;
      }
      if (
        p.ambiguous ||
        a.ambiguous ||
        points[i + 1]?.timestamp === p.timestamp ||
        points[i - 2]?.timestamp === a.timestamp
      ) {
        start = i;
        lastReset = p.resetAt;
        older = null;
        continue;
      }
      const changed = a.resetAt !== p.resetAt;
      const crossing = a.resetAt != null && a.timestamp < a.resetAt && p.timestamp >= a.resetAt;
      // A → B → A is a clock reversal. Don't add its apparent drop to usage.
      if (changed && p.resetAt != null && lastReset != null) {
        if (p.resetAt === older && p.timestamp - previousChange <= RAPID_RESET_MS) push('flip', i);
        else if (p.resetAt < lastReset && !crossing) push('back', i);
        older = lastReset;
        previousChange = p.timestamp;
      }
      lastReset = p.resetAt;
      if (p.resetAt == null) older = null;
      const close = p.timestamp - a.timestamp <= period;
      if (
        close &&
        p.resetCount != null &&
        a.resetCount != null &&
        p.resetCount < a.resetCount &&
        p.remaining <= a.remaining
      )
        push('spent', i);
      if (
        !crossing &&
        !changed &&
        close &&
        a.balance != null &&
        p.balance != null &&
        p.balance < a.balance &&
        Math.min(a.remaining, p.remaining) > 0
      )
        push('balance', i);
      if (!changed && !crossing && p.resetAt != null && close && p.remaining - a.remaining >= 5)
        push('rebound', i);
      if (crossing || changed || !close || p.remaining > a.remaining) {
        start = i;
        continue;
      }
      // A non-increasing run has its largest value at the left edge.
      // Slide this edge forward, then restart after each threshold crossing.
      while (start < i && p.timestamp - points[start].timestamp > period) start++;
      if (round(points[start].remaining - p.remaining) >= threshold) {
        push('drop', i, start);
        start = i;
      }
    }
    const comparisons = [];
    for (const m of manual) {
      if (!points.length) continue;
      let i = 0;
      for (let j = 1; j < points.length; j++)
        if (
          Math.abs(m.timestamp - points[j].timestamp) < Math.abs(m.timestamp - points[i].timestamp)
        )
          i = j;
      const p = points[i],
        within = !p.ambiguous && Math.abs(m.timestamp - p.timestamp) <= PAGE_TOLERANCE_MS;
      const diff = round(Math.abs(m.remaining - p.remaining));
      comparisons.push({ i, p, pageReading: m, within, diff });
      if (within && diff >= 5) push('compare', i, i, { manual: m });
    }
    return { flags: flags.sort((a, b) => a.i - b.i), byIndex, comparisons };
  }
  function csv(points) {
    return (
      [
        csvHead,
        ...points.map((p) =>
          [
            iso(p.timestamp),
            p.windowMinutes,
            p.remaining,
            iso(p.resetAt),
            p.balance,
            p.resetCount,
          ].join(','),
        ),
      ].join('\r\n') + '\r\n'
    );
  }
  const windowName = (m) => (m === 10080 ? '周额度' : '5 小时额度');
  /** Emit observations with supporting readings in UTC. The export does not
   * interpolate any original JSON, filename, account identifier, or prompt.
   */
  function report({ points, result, threshold, minutes, mode, stats, lang = 'en' }) {
    if (!points.length) return '';
    const zh = lang === 'zh';
    const label = zh
      ? {
          manual: '手动录入的用量页读数（无本地日志）',
          sample: '合成示例，请勿提交',
          case: '公开案例 #71487，请勿提交',
        }[mode] || '用户提供的读数'
      : mode === 'manual'
        ? 'Manually entered UI readings (no local logs)'
        : mode === 'sample'
          ? 'SYNTHETIC DEMO — DO NOT SUBMIT'
          : mode === 'case'
            ? 'PUBLIC EXAMPLE #71487 — DO NOT SUBMIT'
            : 'User-supplied observations';
    const row = (p) =>
      [
        iso(p.timestamp),
        p.remaining + '%',
        iso(p.resetAt) || '—',
        p.balance ?? '—',
        p.resetCount ?? '—',
        zh
          ? { log: '会话日志', csv: 'CSV', manual: '手动录入', snapshot: '额度快照' }[p.source]
          : p.source,
      ].join(' | ');
    const lines = zh
      ? [
          '# Codex 额度复盘 · ' + label,
          '',
          '请帮我核对下列时段的额度窗口、重置历史和点数明细，并确认这些读数是否受共享用量、更新延迟或套餐权益变化影响。',
          '',
          '- 额度窗口为 Codex ' + points[0].windowMinutes + ' 分钟，所有时间均为 UTC。',
          '- 时间范围为 ' +
            iso(points[0].timestamp) +
            ' 至 ' +
            iso(points.at(-1).timestamp) +
            '，共 ' +
            points.length +
            ' 条读数。',
          '- 共 ' +
            result.flags.length +
            ' 个待核查事件。快速下降阈值为 ' +
            minutes +
            ' 分钟内下降 ' +
            threshold +
            ' 个百分点。',
          '- 所有窗口的导入统计包含 ' +
            stats.duplicate +
            ' 条重复读数、' +
            stats.invalid +
            ' 个无效行或窗口、' +
            stats.badOptional +
            ' 个无效可选字段、' +
            stats.skipped +
            ' 行超长记录、' +
            stats.legacy +
            ' 条未标明额度池的记录、' +
            stats.missing +
            ' 条缺少快照的记录。',
          '- 缺失值表示未知。采样记录无法覆盖所有用量，不能证明扣费有误，也无法将用量归因到特定任务。',
          '',
          '## 核查事件',
          '',
        ]
      : [
          '# Codex allowance review · ' + label,
          '',
          'Could you verify the applicable window, reset history and credit ledger at the times below? Please check whether these values reflect shared usage, delayed updates or a change in entitlement.',
          '',
          '- Meter: Codex · ' + points[0].windowMinutes + ' min · all timestamps UTC',
          '- Scope: ' +
            iso(points[0].timestamp) +
            ' to ' +
            iso(points.at(-1).timestamp) +
            ' · ' +
            points.length +
            ' readings',
          '- Review flags: ' +
            result.flags.length +
            ' · rapid drop threshold: ' +
            threshold +
            ' percentage points in ' +
            minutes +
            ' minutes',
          '- Import (all windows): ' +
            stats.duplicate +
            ' duplicate readings, ' +
            stats.invalid +
            ' invalid rows/windows, ' +
            stats.badOptional +
            ' invalid optional fields, ' +
            stats.skipped +
            ' oversized lines, ' +
            stats.legacy +
            ' entries without an explicit meter ID, ' +
            stats.missing +
            ' missing snapshots.',
          '- Missing values are unknown. These are sampled observations, not a full ledger. They cannot prove an incorrect debit or attribute activity to a particular task.',
          '',
          '## Observations',
          '',
        ];
    const ids = new Set([0, points.length - 1]);
    for (const f of result.flags) {
      ids.add(f.i);
      ids.add(f.j);
      if (f.kind === 'flip') {
        let j = f.j;
        while (j > 0 && points[j - 1].resetAt === f.a.resetAt) j--;
        if (j > 0) ids.add(j - 1);
        if (f.i + 1 < points.length) ids.add(f.i + 1);
      }
      const addendum =
        f.kind === 'spent'
          ? (zh ? ' · 可用重置次数 ' : ' · saved resets ') + f.a.resetCount + ' → ' + f.b.resetCount
          : f.kind === 'balance'
            ? (zh ? ' · 点数余额 ' : ' · credit balance ') + f.a.balance + ' → ' + f.b.balance
            : f.kind === 'flip' || f.kind === 'back'
              ? (zh ? ' · 预计重置时间 ' : ' · next reset ') +
                iso(f.a.resetAt) +
                ' → ' +
                iso(f.b.resetAt)
              : '';
      lines.push(
        '- ' +
          iso(f.b.timestamp) +
          ' · ' +
          (zh ? titles : english)[f.kind] +
          ' · ' +
          (f.manual
            ? (zh ? '页面 ' : 'UI ') +
              f.manual.remaining +
              (zh ? '% 与记录 ' : '% vs record ') +
              f.b.remaining +
              '%'
            : f.a.remaining +
              '% → ' +
              f.b.remaining +
              (zh ? '% · 起点 ' : '% from ') +
              iso(f.a.timestamp)) +
          addendum,
      );
    }
    if (!result.flags.length)
      lines.push(
        zh
          ? '当前规则未标出事件。仅凭这些读数无法确认计费是否正确。'
          : 'No matching flags under the selected rules. This does not verify the billing outcome.',
      );
    if (result.comparisons.length)
      lines.push(
        '',
        zh ? '## 手动录入的用量页读数' : '## Manually entered page readings',
        '',
        ...result.comparisons.map((v) => {
          if (v.within) ids.add(v.i);
          return (
            '- ' +
            iso(v.pageReading.timestamp) +
            ' · ' +
            v.pageReading.remaining +
            '% · ' +
            (v.within
              ? (zh ? '最近读数 ' : 'nearest record ') +
                iso(v.p.timestamp) +
                ' (' +
                v.p.remaining +
                '%)'
              : zh
                ? '两分钟内没有无冲突的读数'
                : 'no unambiguous record within two minutes')
          );
        }),
      );
    lines.push(
      '',
      zh ? '## 相关读数' : '## Supporting readings',
      '',
      zh
        ? 'UTC | 剩余额度 | 预计重置时间 UTC | 点数余额 | 可用重置次数 | 来源'
        : 'UTC | Remaining | Next reset UTC | Credit balance | Saved resets | Source',
      '---|---:|---|---:|---:|---',
    );
    // Avoid exceeding the browser's function argument limit on large imports.
    for (const i of [...ids].sort((a, b) => a - b)) lines.push(row(points[i]));
    lines.push(
      '',
      zh
        ? '由 QuotaReceipt 在本机生成。分享前请另行核对账号和工作区。'
        : 'Generated locally with QuotaReceipt. Check the account and workspace separately before sharing.',
    );
    return lines.join('\n');
  }
  return {
    InputError,
    round,
    time,
    iso,
    stats,
    collect,
    line,
    ingest,
    finish,
    analyze,
    csv,
    report,
    titles,
    english,
    advice,
    windowName,
    csvHead,
  };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = Engine;
