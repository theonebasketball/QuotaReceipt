'use strict';
const E = Engine,
  $ = (id) => document.getElementById(id);
const icons = {
  shield: '<path d="M12 2 4 5v6c0 5 4 9 8 11 4-2 8-6 8-11V5z"/><path d="m8.5 11.5 2.5 2.4 4.5-5"/>',
  book: '<path d="M12 6c-3-2-6-2.5-10-2v15c4-.5 7 0 10 2 3-2 6-2.5 10-2V4c-4-.5-7 0-10 2v15"/>',
  upload: '<path d="M12 16V3M6.5 8.5 12 3l5.5 5.5M3 15v4a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-4"/>',
  download: '<path d="M12 3v13m-5.5-5.5L12 16l5.5-5.5M3 15v4a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-4"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18"/>',
  tune: '<path d="M3 7h4m4 0h10M3 17h10m4 0h4"/><circle cx="9" cy="7" r="2.25"/><circle cx="15" cy="17" r="2.25"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9v.2"/>',
  x: '<path d="m6 6 12 12M18 6 6 18"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  right: '<path d="m9 6 6 6-6 6"/>',
  left: '<path d="m15 6-6 6 6 6"/>',
  compare: '<rect x="4" y="3" width="14" height="18" rx="2"/><path d="M8 8h6m-6 4h3m2 4 3 3 6-7"/>',
  trend: '<path d="m2 6 8 8 4-4 8 8m0-7v7h-7"/>',
  reset: '<path d="M3 5v5h5m-5 0a9 9 0 1 1 2 8m7-11v6l4 2"/>',
  coins:
    '<ellipse cx="10" cy="6" rx="7" ry="3"/><path d="M3 6v5c0 2 3 3 7 3M3 11v5c0 2 3 3 6 3M17 6v3"/><circle cx="16.5" cy="16" r="5"/>',
  check: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
  file: '<path d="M5 3h9l5 5v13H5zM14 3v6h5M9 13h6m-6 4h4"/>',
  database:
    '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 4 16 4 16 0V5M4 12c0 4 16 4 16 0"/>',
};
function icon(k, n = 16) {
  return (
    '<i aria-hidden="true"><svg width="' +
    n +
    '" height="' +
    n +
    '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8">' +
    icons[k] +
    '</svg></i>'
  );
}
document.querySelectorAll('[data-icon]').forEach((i) => (i.outerHTML = icon(i.dataset.icon)));

const number = (n) => (n == null ? '—' : n.toLocaleString('en-US', { maximumFractionDigits: 6 }));
const pct = (n) => (n == null ? '—' : number(n) + '%');
let offset = 8;
const stamp = (t) => (t == null ? '' : new Date(t + offset * 3600000).toISOString());
const fmt = (t, from = 5, to = 16) =>
  t == null ? '—' : stamp(t).slice(from, to).replace('T', ' ');
const hm = (t) => fmt(t, 11, 16),
  zone = () => (offset ? 'UTC+8' : 'UTC');
const elapsed = (a, b) => {
  const s = Math.round((b.timestamp - a.timestamp) / 1000);
  return s < 60
    ? s + ' 秒'
    : s < 3600
      ? E.round(Math.round(s / 6) / 10) + ' 分钟'
      : Math.round(s / 360) / 10 + ' 小时';
};
const tone = (k) =>
  k === 'drop'
    ? ['coral', 'trend']
    : k === 'balance'
      ? ['amber', 'coins']
      : ['iris', k === 'compare' || k === 'conflict' ? 'compare' : 'reset'];
const glyph = (color, name) => '<span class="glyph ' + color + '">' + icon(name, 19) + '</span>';
// pack holds all imported readings. points and result only include the current
// window and time interval. Table filters and paging never affect the report.
let pack,
  mode,
  meter = 10080,
  points,
  result,
  threshold = 15,
  minutes = 15,
  manual = [],
  page = 0,
  reverse = true,
  toastTimer;
let flagPage = 0,
  bySample = false,
  range = null;
const pageSize = 10;
function toast(t) {
  $('toast').textContent = t;
  $('toast').hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => ($('toast').hidden = true), 4100);
}
function close() {
  $('modal').close();
}
function modal(title, html) {
  $('dialog-title').textContent = title;
  $('content').innerHTML = html;
  if (!$('modal').open) $('modal').showModal();
  $('modal').scrollTop = 0;
}
$('close').onclick = close;
$('modal').addEventListener('click', (e) => {
  if (e.target === $('modal')) {
    const b = e.target.getBoundingClientRect();
    if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom)
      close();
  }
});
// Replace the active dataset only after the entire batch has passed validation.
function loadData(next, kind) {
  pack = next;
  mode = kind;
  manual = [];
  range = null;
  const span = next.data.at(-1).timestamp - next.data[0].timestamp;
  bySample =
    span > 6 * 3600000 &&
    next.data.some((p, i) => i > 0 && p.timestamp - next.data[i - 1].timestamp > span / 5);
  meter = pack.data.some((p) => p.windowMinutes === 10080) ? 10080 : 300;
  reverse = true;
  $('filter').value = 'all';
  close();
  render();
}
/** Recompute the analysis when the window, selection, or rules change. */
function render() {
  page = 0;
  flagPage = 0;
  points = pack.data.filter(
    (p) =>
      p.windowMinutes === meter && (!range || (p.timestamp >= range[0] && p.timestamp <= range[1])),
  );
  result = E.analyze(
    points,
    threshold,
    minutes,
    manual.filter(
      (v) =>
        v.windowMinutes === meter &&
        (!range || (v.timestamp >= range[0] && v.timestamp <= range[1])),
    ),
  );
  const first = points[0],
    last = points.at(-1);
  $('source').innerHTML =
    (mode === 'sample'
      ? '示例数据'
      : mode === 'case'
        ? '公开案例'
        : mode === 'manual'
          ? '手动录入'
          : '已导入') + icon('down', 13);
  $('source').classList.toggle('live', mode === 'import' || mode === 'manual');
  $('period').innerHTML =
    icon('calendar', 15) +
    fmt(first.timestamp, 0) +
    ' – ' +
    (fmt(first.timestamp, 0, 10) === fmt(last.timestamp, 0, 10)
      ? hm(last.timestamp)
      : fmt(last.timestamp, 0)) +
    ' <button id="tz" title="切换 UTC 与北京时间">' +
    zone() +
    '</button> · ' +
    number(points.length) +
    ' 次采样 <button id="range">' +
    (range ? '已限定时段' : '限定时段') +
    '</button>';
  $('range').onclick = chooseRange;
  $('tz').onclick = () => {
    offset = offset ? 0 : 8;
    render();
  };
  $('notice').hidden = mode === 'sample';
  const s = pack.stats;
  $('notice').innerHTML =
    mode === 'case'
      ? '公开案例 · GitHub #71487 的 7 组读数。打开重置时间折返事件，核对四次相邻采样。<button id="clear">返回示例</button>'
      : (mode === 'manual' ? '手动记录共 ' : '本次导入共 ') +
        number(pack.data.length) +
        ' 条快照（所有窗口），已去重 ' +
        s.duplicate +
        ' 条。' +
        (s.invalid + s.skipped + s.badOptional > 0 ? '有无效或超长记录，请检查导入详情。' : '') +
        '<button id="details">导入详情</button><button id="clear">清除数据</button>';
  $('clear').onclick = () => loadData(sample(), 'sample');
  if ($('details')) {
    if (mode === 'manual') {
      $('details').textContent = '修改读数';
      $('details').onclick = () => pairDialog(true);
    } else $('details').onclick = importStats;
  }
  document.querySelectorAll('[data-meter]').forEach((btn) => {
    btn.disabled = !pack.data.some((p) => p.windowMinutes === +btn.dataset.meter);
    btn.setAttribute('aria-pressed', +btn.dataset.meter === meter);
    btn.onclick = () => {
      meter = +btn.dataset.meter;
      range = null;
      $('filter').value = 'all';
      render();
    };
  });
  function stat(name, value, unit = '') {
    return (
      '<div class="stat"><small>' +
      name +
      '</small><strong>' +
      value +
      '<span class="unit">' +
      unit +
      '</span></strong></div>'
    );
  }
  let max = null;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1],
      b = points[i];
    if (
      !a.ambiguous &&
      !b.ambiguous &&
      a.timestamp !== b.timestamp &&
      a.resetAt === b.resetAt &&
      b.timestamp - a.timestamp <= minutes * 60000 &&
      !(a.resetAt && a.timestamp < a.resetAt && b.timestamp >= a.resetAt)
    )
      max = Math.max(max ?? 0, E.round(a.remaining - b.remaining));
  }
  $('stats').innerHTML = [
    stat('末次剩余', last.ambiguous ? '冲突' : number(last.remaining), last.ambiguous ? '' : '%'),
    stat('最大相邻降幅', number(max), max == null ? '' : '百分点'),
    stat('末次点数余额', last.ambiguous ? '—' : number(last.balance)),
  ].join('<span class="sep"></span>');
  $('stats').children[2].title =
    '相邻采样间隔不超过 ' + minutes + ' 分钟，排除重置时间变化与跨周期';
  $('flag-count').textContent = number(result.flags.length);
  $('plot-note').innerHTML =
    points.length > 1
      ? '<button id="axis" title="切换实际时间与采样顺序。相邻间隔超 ' +
        minutes +
        ' 分钟断线">' +
        (bySample ? '等距采样' : '实际时间') +
        ' ⇄</button>'
      : '仅有一条读数';
  if ($('axis'))
    $('axis').onclick = () => {
      bySample = !bySample;
      render();
    };
  draw();
  renderFlags();
  renderChecks();
  renderTable();
}
function describe(f) {
  const { a, b, kind, manual } = f;
  if (kind === 'balance')
    return number(a.balance) + ' → ' + number(b.balance) + ' 点，额度仍有 ' + pct(b.remaining);
  if (kind === 'spent')
    return a.resetCount + ' → ' + b.resetCount + ' 次，剩余 ' + pct(b.remaining);
  if (kind === 'flip' || kind === 'back') return fmt(a.resetAt) + ' → ' + fmt(b.resetAt);
  if (kind === 'compare') return '页面 ' + pct(manual.remaining) + ' · 记录 ' + pct(b.remaining);
  if (kind === 'drop')
    return elapsed(a, b) + '内下降 ' + number(E.round(a.remaining - b.remaining)) + ' 个百分点';
  return pct(a.remaining) + ' → ' + pct(b.remaining);
}
function renderFlags() {
  const flags = result.flags;
  const items = flags.slice(flagPage * 25, flagPage * 25 + 25);
  const multi = fmt(points[0].timestamp, 0, 10) !== fmt(points.at(-1).timestamp, 0, 10);
  $('flags').innerHTML =
    items
      .map(
        (f, i) =>
          '<button class="flag" data-flag="' +
          (i + flagPage * 25) +
          '">' +
          glyph(...tone(f.kind)) +
          '<span class="text"><span class="spread"><strong>' +
          E.titles[f.kind] +
          '</strong><time>' +
          (multi ? fmt(f.b.timestamp) : hm(f.b.timestamp)) +
          '</time></span><span class="desc">' +
          describe(f) +
          '</span></span>' +
          icon('right', 15) +
          '</button>',
      )
      .join('') ||
    '<div class="empty">' +
      icon('check', 28) +
      '<strong>' +
      (points.length === 1 ? '需要更多读数' : '没有命中核查规则') +
      '</strong>' +
      (points.length === 1
        ? '再导入另一时间点的快照，才能比较变化。'
        : '当前采样无法覆盖所有使用和计费记录。') +
      '</div>';
  if (flags.length > 25) {
    $('flags').insertAdjacentHTML(
      'beforeend',
      '<div class="spread"><button id="fp">上一组</button>' +
        (flagPage + 1) +
        ' / ' +
        Math.ceil(flags.length / 25) +
        '<button id="fn">下一组</button></div>',
    );
    $('fp').disabled = !flagPage;
    $('fn').disabled = (flagPage + 1) * 25 >= flags.length;
    $('fp').onclick = () => {
      flagPage--;
      renderFlags();
    };
    $('fn').onclick = () => {
      flagPage++;
      renderFlags();
    };
  }
  $('flags').scrollTop = 0;
  document.querySelectorAll('[data-flag]').forEach((btn) => {
    const f = flags[+btn.dataset.flag];
    btn.onclick = () => detail(f.i, f);
    btn.onmouseenter = () => mark(f.i);
    btn.onmouseleave = unmark;
    btn.onfocus = () => mark(f.i);
    btn.onblur = unmark;
  });
}
function chooseRange() {
  const all = pack.data.filter((p) => p.windowMinutes === meter);
  modal(
    '限定分析时段',
    '<p>当前窗口有 ' +
      all.length +
      ' 条读数，时间为 ' +
      zone() +
      '。事件、列表和报告只包含所选时段。切换额度窗口将恢复全部时段。</p>' +
      '<form id="rangeForm"><label>起点<input id="minDate" type="datetime-local" step="0.001" value="' +
      stamp(points[0].timestamp).slice(0, 23) +
      '" required></label>' +
      '<label>终点<input id="maxDate" type="datetime-local" step="0.001" value="' +
      stamp(points.at(-1).timestamp).slice(0, 23) +
      '" required></label>' +
      '<p class="error" id="rangeError"></p><div class="actions"><button type="button" class="btn" id="allDates">全部时段</button><button class="btn primary">应用时段</button></div></form>',
  );
  $('allDates').onclick = () => {
    range = null;
    close();
    render();
  };
  $('rangeForm').onsubmit = (e) => {
    e.preventDefault();
    const tz = offset ? '+08:00' : 'Z';
    const lo = E.time($('minDate').value + tz),
      hi = E.time($('maxDate').value + tz);
    if (!lo || !hi || lo > hi || !all.some((p) => p.timestamp >= lo && p.timestamp <= hi)) {
      $('rangeError').textContent = '这段时间没有读数，请检查起止时间。';
      return;
    }
    range = [lo, hi];
    close();
    render();
  };
}
/** The visible rows link back to the original indices used by the chart. */
function renderTable() {
  const f = $('filter').value;
  const ids = points
    .map((p, i) => i)
    .filter((i) => {
      const a = points[i - 1],
        p = points[i];
      if (f === 'alert') return result.byIndex.has(i);
      if (f === 'credit')
        return a && a.balance != null && p.balance != null && a.balance !== p.balance;
      if (f === 'reset')
        return a && a.resetAt != null && p.resetAt != null && a.resetAt !== p.resetAt;
      return true;
    });
  if (reverse) ids.reverse();
  $('sort').textContent = '采样时间 ' + (reverse ? '↓' : '↑');
  const total = ids.length,
    pages = Math.max(1, Math.ceil(total / pageSize));
  page = Math.max(0, Math.min(page, pages - 1));
  const start = page * pageSize;
  $('records').innerHTML =
    ids
      .slice(start, start + pageSize)
      .map((i) => {
        const p = points[i],
          a = points[i - 1],
          flags = result.byIndex.get(i) || [];
        const crossing =
          a &&
          (a.resetAt !== p.resetAt ||
            (a.resetAt && a.timestamp < a.resetAt && p.timestamp >= a.resetAt));
        const d = a ? E.round(p.remaining - a.remaining) : 0;
        const delta =
          !a || a.ambiguous || p.ambiguous || a.timestamp === p.timestamp
            ? '—'
            : crossing
              ? '窗口变化'
              : p.timestamp - a.timestamp > minutes * 60000
                ? '采样间隔长'
                : d === 0
                  ? '持平'
                  : '<span class="' +
                    (d < 0 ? 'minus' : 'positive') +
                    '">' +
                    (d > 0 ? '+' : '') +
                    number(d) +
                    ' 个百分点</span>';
        const tag = flags.length
          ? '<span class="tag ' +
            tone(flags[0].kind)[0] +
            '">' +
            E.titles[flags[0].kind] +
            (flags.length > 1 ? ' +' + (flags.length - 1) : '') +
            '</span>'
          : '<span class="faint">—</span>';
        return (
          '<tr data-idx="' +
          i +
          '"><td><button title="查看这条读数">' +
          fmt(p.timestamp, 5, 19) +
          '</button></td><td><div class="measure"><span class="track"><b style="width:' +
          p.remaining +
          '%"></b></span>' +
          pct(p.remaining) +
          '</div></td><td class="muted">' +
          delta +
          '</td><td>' +
          fmt(p.resetAt) +
          '</td><td>' +
          number(p.balance) +
          '</td><td>' +
          tag +
          '</td><td>' +
          icon('right', 15) +
          '</td></tr>'
        );
      })
      .join('') || '<tr><td colspan="7" class="empty">此筛选条件下没有读数</td></tr>';
  $('row-count').textContent = number(total);
  $('position').textContent = total
    ? '显示 ' +
      (start + 1) +
      '–' +
      Math.min(start + pageSize, total) +
      ' 条，共 ' +
      number(total) +
      ' 条'
    : '共 0 条';
  $('pages').textContent = page + 1 + ' / ' + pages;
  $('prev').disabled = page === 0;
  $('next').disabled = page + 1 === pages;
  document
    .querySelectorAll('tr[data-idx]')
    .forEach((r) => (r.onclick = () => detail(+r.dataset.idx)));
}
$('sort').onclick = () => {
  reverse = !reverse;
  page = 0;
  renderTable();
};
$('filter').onchange = () => {
  page = 0;
  renderTable();
};
$('prev').onclick = () => {
  page--;
  renderTable();
};
$('next').onclick = () => {
  page++;
  renderTable();
};
function detail(i, choice) {
  const f = choice ?? result.byIndex.get(i)?.[0],
    p = points[i],
    a = f?.a ?? points[i - 1];
  const row = (name, l, r, head = '') =>
    '<div class="detail ' +
    head +
    '"><span>' +
    name +
    '</span><span>' +
    l +
    '</span><span>' +
    r +
    '</span></div>';
  const note = f
    ? '<div class="callout"><strong>' + describe(f) + '</strong><br>' + E.advice[f.kind] + '</div>'
    : '';
  const manualView = f?.manual;
  const left = manualView ?? a;
  const fields =
    row(
      '字段',
      manualView ? '用量页' : f?.kind === 'drop' ? '区间起点' : '上一条',
      '当前读数',
      'head',
    ) +
    row('采样时间', fmt(left?.timestamp, 5, 19), fmt(p.timestamp, 5, 19)) +
    row('剩余额度', pct(left?.remaining), pct(p.remaining)) +
    row('预计重置', fmt(left?.resetAt, 5, 19), fmt(p.resetAt, 5, 19)) +
    row('点数余额', number(left?.balance), number(p.balance)) +
    row('可用重置次数', number(left?.resetCount), number(p.resetCount));
  let extra = '';
  if (f?.kind === 'flip') {
    let j = i - 1;
    while (j > 0 && points[j - 1].resetAt === points[i - 1].resetAt) j--;
    const context = points.slice(Math.max(0, j - 1), Math.min(points.length, i + 2));
    extra =
      '<section><h3>相邻读数</h3>' +
      context
        .map((v) => row(fmt(v.timestamp, 5, 19), pct(v.remaining), '重置 ' + fmt(v.resetAt)))
        .join('') +
      '</section>';
  }
  modal(
    f ? E.titles[f.kind] : '读数详情',
    '<p>' +
      E.windowName(meter) +
      ' · ' +
      fmt(p.timestamp, 0, 10) +
      ' · ' +
      zone() +
      ' · ' +
      { log: '会话日志', snapshot: '额度快照', csv: 'CSV 记录', manual: '手动录入' }[p.source] +
      '</p>' +
      note +
      '<section>' +
      fields +
      '</section>' +
      extra +
      '<p>“—” 表示未记录。' +
      (f?.kind === 'drop' && p.resetAt == null ? '缺少重置时间，无法排除跨周期。' : '') +
      '预计重置时间由源数据提供。</p><div class="actions"><button class="btn" id="toCompare">核对用量页</button><button class="btn primary" id="toReport">预览报告</button></div>',
  );
  $('toReport').onclick = showReport;
  $('toCompare').onclick = () => compare(p.timestamp);
}
function renderChecks() {
  $('checks').innerHTML = result.comparisons
    .map(
      (v, i) =>
        '<div>' +
        fmt(v.pageReading.timestamp, 5, 19) +
        ' · 页面 ' +
        pct(v.pageReading.remaining) +
        ' · ' +
        (v.within
          ? '最近读数 ' + pct(v.p.remaining) + '，相差 ' + v.diff + ' 个百分点'
          : '附近没有无冲突的读数') +
        '<button data-del="' +
        i +
        '">移除</button></div>',
    )
    .join('');
  document.querySelectorAll('[data-del]').forEach(
    (btn) =>
      (btn.onclick = () => {
        const m = result.comparisons[+btn.dataset.del].pageReading;
        manual = manual.filter((x) => x !== m);
        render();
      }),
  );
}
function compare(t) {
  modal(
    '核对用量页',
    '<p>输入你在 Codex 用量页或截图中看到的<strong>' +
      E.windowName(meter) +
      '</strong>。工具只比对前后 2 分钟内最近的一条读数，相差至少 5 个百分点时标记。</p>' +
      '<form id="manual"><label>页面采样时间（' +
      zone() +
      '）<input id="mt" type="datetime-local" step="0.001" required value="' +
      stamp(t).slice(0, 23) +
      '"></label>' +
      '<label>页面剩余额度（%）<input id="mr" required type="number" step="any" min="0" max="100" placeholder="填写剩余百分比，如 48"></label><p>手填值单独列入当前报告，不改动原有曲线。' +
      (['case', 'sample'].includes(mode) ? '当前处于演示模式。' : '') +
      '</p><p class="error" id="me"></p><button class="btn primary full">添加对照读数</button></form>',
  );
  $('manual').onsubmit = (e) => {
    e.preventDefault();
    const ts = E.time($('mt').value + (offset ? '+08:00' : 'Z'));
    if (range && ts && (ts < range[0] || ts > range[1])) {
      $('me').textContent = '时间超出当前所选时段，请调整时段后重试。';
      return;
    }
    if (!ts) {
      $('me').textContent = '请输入有效的采样时间。';
      return;
    }
    const r = E.round(+$('mr').value);
    manual = manual.filter((p) => p.timestamp !== ts || p.windowMinutes !== meter);
    manual.push({ timestamp: ts, remaining: r, windowMinutes: meter });
    close();
    render();
    const v = result.comparisons.at(-1);
    toast(v.within ? '已比对，相差 ' + v.diff + ' 个百分点' : '附近没有无冲突的读数，已单独记录');
    $('checks').scrollIntoView({ block: 'nearest' });
  };
}
$('compare').onclick = () => compare(points.at(-1).timestamp);
$('rules').onclick = () => {
  modal(
    '核查规则',
    '<form id="rule-form"><label>快速下降阈值（百分点）<input type="number" min="1" max="100" required id="threshold" value="' +
      threshold +
      '"></label><label>最长观察间隔（分钟）<input type="number" required min="1" max="180" id="minutes" value="' +
      minutes +
      '"></label>' +
      '<p>连续不升的读数达到阈值时标记一次，重新开始累计。跨越已知重置点、重置时间改变或间隔过长时分段。相邻降幅指标只比较段内两条连续记录。</p>' +
      '<p>相邻读数在观察间隔内，若点数减少且两端仍有额度、可用重置次数减少但额度未升，或同一重置时间下额度回升至少 5 个百分点，也会标记。</p>' +
      '<p>单独检查同一时刻的冲突、重置时间提前、30 分钟内重置时间折返，以及手动输入的用量页差异。可疑读数可能来自共享使用或延迟同步。</p>' +
      '<div class="actions"><button type="button" id="defaults" class="btn">恢复默认</button><button class="btn primary">应用规则</button></div></form>',
  );
  $('defaults').onclick = () => {
    $('threshold').value = 15;
    $('minutes').value = 15;
  };
  $('rule-form').onsubmit = (e) => {
    e.preventDefault();
    threshold = +$('threshold').value;
    minutes = +$('minutes').value;
    close();
    render();
  };
};
function download(data, type, file) {
  const url = URL.createObjectURL(new Blob([data], { type: type + ';charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = file;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
/** Generate the preview and download from the same report string. */
function showReport() {
  const text = E.report({ points, result, threshold, minutes, mode, stats: pack.stats });
  const name =
    'QuotaReceipt-' + mode + '-' + meter + 'm-' + E.iso(points.at(-1).timestamp).slice(0, 10);
  modal(
    '导出核查报告',
    '<p>' +
      E.windowName(meter) +
      ' · ' +
      points.length +
      ' 条读数 · ' +
      result.flags.length +
      ' 个事件。英文工单包含首尾、事件读数和手动对照。CSV 只含此窗口的原始数字与时间。列表筛选不影响导出。</p>' +
      (['case', 'sample'].includes(mode)
        ? '<div class="callout">这是演示数据，请勿作为自己的工单提交。</div>'
        : '') +
      '<textarea aria-label="英文报告预览" readonly id="preview"></textarea><p>时间均为 UTC。已排除账号、路径、对话和代码，仍含用量与余额。分享前请复核。</p><div class="actions"><button class="btn" id="copy">复制工单</button><button class="btn" id="csv">读数 CSV</button><button class="btn primary" id="md">' +
      icon('download') +
      '报告 .md</button></div>',
  );
  $('preview').value = text;
  $('copy').onclick = async () => {
    try {
      await navigator.clipboard.writeText(text);
      $('copy').textContent = '已复制';
    } catch {
      $('preview').focus();
      $('preview').select();
      $('copy').textContent = document.execCommand('copy') ? '已复制' : '请手动复制';
    }
  };
  $('csv').onclick = () => download(E.csv(points), 'text/csv', name + '.csv');
  $('md').onclick = () => download(text, 'text/markdown', name + '.md');
}
$('export').onclick = showReport;
$('source').onclick = () => {
  modal(
    '选择数据来源',
    '<p>切换来源将替换当前数据和手填记录。用量文件只在此页面内处理。</p>' +
      '<button class="choice" id="demo">' +
      glyph('iris', 'trend') +
      '<div><h3>合成示例</h3><p>49 个时间点，含周额度与 5 小时额度。</p></div>' +
      icon('right') +
      '</button>' +
      '<button class="choice" id="caseload">' +
      glyph('amber', 'reset') +
      '<div><h3>公开案例 · GitHub #71487</h3><p>根据 openai/codex 问题单的 7 个读数重建，检查重置时间折返。</p></div>' +
      icon('right') +
      '</button>' +
      '<button class="choice" id="own">' +
      glyph('teal', 'upload') +
      '<div><h3>导入自己的读数</h3><p>选择本地 JSONL 日志、额度快照或 CSV。</p></div>' +
      icon('right') +
      '</button>',
  );
  $('caseload').onclick = () => loadData(publicCase(), 'case');
  $('demo').onclick = () => loadData(sample(), 'sample');
  $('own').onclick = importDialog;
};
function importStats() {
  const s = pack.stats;
  modal(
    '导入详情',
    '<section>' +
      [
        ['文件行数（非空）', s.lines],
        ['保留的额度快照', pack.data.length],
        ['重复快照', s.duplicate],
        ['忽略的无关事件或窗口', s.ignored],
        ['缺少额度快照', s.missing],
        ['无效行或窗口', s.invalid],
        ['已忽略的无效可选字段', s.badOptional],
        ['超过 4 MiB 的行', s.skipped],
        ['未明确标识额度池的记录', s.legacy],
      ]
        .map(
          (a) =>
            '<div class="spread" style="padding:5px 0"><span>' +
            a[0] +
            '</span><b>' +
            number(a[1]) +
            '</b></div>',
        )
        .join('') +
      '</section>' +
      '<p>一行可含两种窗口。时间、窗口、剩余比例、重置时间、余额和次数完全相同的快照只保留一条。无法识别账号或额度池的旧格式需自行确认来源一致。</p>',
  );
}
function guide() {
  modal(
    '使用指南',
    '<section><h3>1　先看示例，再导入</h3><p>点击标题旁的数据来源，可切换到 GitHub #71487 的公开读数。导入自己的记录时，只选同一账号、工作区和套餐的文件，避免混淆额度池。没有日志时，点“导入日志”里的手动录入按钮，可照着截图填入两个时间点的读数。刷新页面后数据清空。</p></section>' +
      '<section><h3>2　支持的输入</h3><p>UTF-8 JSONL，每行一个含时间戳的 Codex <code>event_msg → token_count → rate_limits</code>，或带 <code>timestamp</code> 的 <code>result.rateLimits</code> 快照。按窗口时长区分周额度（10080 分钟）和 5 小时（300 分钟）。没有快照的日志无法补算。</p></section>' +
      '<section><h3>3　也可手工整理 CSV</h3><p>按此顺序填写，前 3 列必填，其余可留空。剩余比例用 0 到 100 的数字。时间使用带时区的 ISO 格式或 Unix 秒数。</p><code>' +
      E.csvHead +
      '</code><br><code>2026-12-28T08:30:00+08:00,10080,48,,960,1</code></section>' +
      '<section><h3>4　看时间线，核对差异</h3><p>点事件或读数查看原始数值。点击图下的 ⇄ 可切换实际时间和等距采样。间隔超过观察时长时断线。限定时段后只分析和导出该区间，切换额度窗口会解除时段限制。用“核对用量页”输入截图上的剩余比例，手填记录只在报告中单列。点击调节图标可改变 15 分钟和 15 个百分点的默认规则。</p></section>' +
      '<section><h3>5　分享前复核</h3><p>导出当前窗口的英文工单或 CSV。仅凭本机数据无法区分其他设备、ChatGPT 共享用量和延迟同步，无法证明计费错误。需要时请通过官方支持渠道核实。</p></section>' +
      '<button class="btn primary" id="fromGuide">导入日志</button>',
  );
  $('fromGuide').onclick = importDialog;
}
$('guide').onclick = guide;
